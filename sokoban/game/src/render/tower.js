/**
 * @file Menara Hening — seven floating stones on one vertical axis (ART-DIRECTION
 * §13.2–§13.5, §13.12, GAME-DESIGN §4.2, §7.3, §7.4, §8): the courtyard stone,
 * five ring-stones (one per floor, each with an opening the platform rises through),
 * and a capstone where the journey ends.
 *
 * All numbers and pure math come from `src/world/stone-layout.js`.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pastel, pastelRoles, ROLE_INDEX } from './pastel.js';
import { textures } from './textures.js';
import { clamp, damp } from './math.js';
import { reducedMotion } from '../state/settings.js';
import {
  AXIS_STEP,
  GAP,
  stoneTopY,
  stoneLevelY,
  levelAtY,
  STONES,
  floorStone,
  breathe,
  settle,
  NICHE_COUNT,
  nicheAngle,
  nicheAzimuth,
  niche,
  finials,
  capstone,
  COURTYARD,
  courtyardCell,
  isWalkable,
  TOWERS,
  normalizeTower,
  roomsOnStone,
} from '../world/stone-layout.js';
import { isRoomOpen, isStoneLit } from '../state/progress.js';

export const FLOOR_H = AXIS_STEP;
export const ROOF = 6;
export const SHAFT = 1.2;
export const STAND_Z = 2.15;

const DEG = Math.PI / 180;

/** Niche angle in radians, for compatibility. */
export const alcoveAngle = (i) => nicheAngle(i) * DEG;

/** Niche metadata for slot i, for backwards compatibility. */
export function alcove(i) {
  const angle = nicheAngle(i);
  return {
    index: i,
    angle: angle * DEG,
    azimuth: nicheAzimuth(i),
    phi: (angle + 45) * DEG,
    stand: { x: 0, z: 0 },
    front: { x: 0, z: 0 },
    niche: { x: 0, z: 0 },
  };
}

export const ALCOVES = Array.from({ length: NICHE_COUNT }, (_, i) => alcove(i));
export { niche } from '../world/stone-layout.js';

/** 'locked' | 'open' | 'solved' for a room, from the progress object. */
export function roomState(progress, room, tower = 'hening') {
  const t = normalizeTower(tower);
  if (t === 'hening') {
    if (progress.solved?.[room] || progress.solved?.[String(room)]) return 'solved';
    return room <= progress.open ? 'open' : 'locked';
  }
  const tData = progress.towers?.[t];
  if (tData?.solved?.[String(room)]) return 'solved';
  return isRoomOpen(progress, { tower: t, n: room }) ? 'open' : 'locked';
}

/** Legacy stub for stair exit calculation. */
export function shaftExit() {
  return { side: 0, x: 0 };
}

// --- the kit: role-tagged parts merged into one mesh ----------------------------

const m4 = new THREE.Matrix4();
const rot = new THREE.Matrix4();

/**
 * Collects role-tagged geometry for one stone and merges it into one mesh.
 * Every part also carries `aFogMix` (0 unless the part asks for a fade), so
 * a stone's underside can dissolve into cloud however high it floats.
 */
class Kit {
  constructor() {
    this.parts = [];
  }

  /**
   * @param {THREE.BufferGeometry} geo
   * @param {string} role
   * @param {THREE.Matrix4} [matrix]
   * @param {{ flat?: boolean, fog?: (x: number, y: number, z: number) => number }} [opts]
   */
  add(geo, role, matrix, { flat = false, fog = null } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (matrix) g.applyMatrix4(matrix);
    if (flat) g.computeVertexNormals(); // non-indexed: one normal per facet
    g.deleteAttribute('uv');
    const pos = g.attributes.position;
    const n = pos.count;
    g.setAttribute('role', new THREE.Float32BufferAttribute(new Float32Array(n).fill(ROLE_INDEX[role]), 1));
    const mix = new Float32Array(n);
    if (fog) for (let i = 0; i < n; i++) mix[i] = fog(pos.getX(i), pos.getY(i), pos.getZ(i));
    g.setAttribute('aFogMix', new THREE.Float32BufferAttribute(mix, 1));
    this.parts.push(g);
  }

  cylinder(rt, rb, h, segs, x, y, z, role, phi = 0) {
    this.add(new THREE.CylinderGeometry(rt, rb, h, segs), role, rot.makeRotationY(phi).multiply(m4.makeTranslation(x, y, z)).clone());
  }

  sphere(r, ws, hs, x, y, z, role) {
    this.add(new THREE.SphereGeometry(r, ws, hs), role, m4.makeTranslation(x, y, z).clone());
  }

  at(geo, x, y, z, role, phi = 0, opts) {
    this.add(geo, role, rot.makeRotationY(phi).multiply(m4.makeTranslation(x, y, z)).clone(), opts);
  }

  build(material) {
    if (!this.parts.length) return null;
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return new THREE.Mesh(merged, material);
  }
}

// --- the stones (ART-DIRECTION §13.2) --------------------------------------------
//
// One river-stone profile for every stone, turned on a lathe (40 facets, flat
// shaded so the three pastel tones fall across them like the lantern's hex
// faces): a flat walkable top with four faint raked rings, a worn rounded rim
// (a quarter ellipse 0.45 out and 0.5 down: a lens from the side, not a disc),
// and a soft dome underneath that
// fades into the cloud toward its middle, the way a room's plinth does.

const SEGS = 40;
const RIM_OUT = 0.45; // 05: from 0.25
const RIM_DOWN = 0.5; // 05: from 0.35
const DEEP = -1.15; // the underside's lowest point, at R − 0.4 (05: 0.15 deeper)
const CAP_DEEP = -0.75; // the capstone is slimmer
const LIP = 0.06;
const lathe = (points) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), SEGS);
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * The two rings of stone `k` that hang lowest, as [radius, y] from its top
 * centre: the rim's widest point and the bottom of the underside. The views
 * use them to know how far a stone above reaches down the screen.
 */
export function lowestRings(k, tower = 'hening') {
  const t = normalizeTower(tower);
  if (t === 'hening') {
    const { R } = STONES[k];
    return [[R, -RIM_DOWN], [R - 0.4, k === ROOF ? CAP_DEEP : DEEP]];
  }
  const spec = TOWERS[t];
  const stone = spec.stones[k];
  const isCap = k === spec.totalStones - 1;
  const deep = isCap ? -0.45 : -0.6;
  const rimDown = isCap ? -0.2 : -0.3;
  return [[stone.R, rimDown], [stone.R - 0.3, deep]];
}

/** The rim's quarter ellipse, from the widest point up to the edge of the top. */
function rimPoints(R) {
  const pts = [];
  for (let k = 8; k >= 0; k--) {
    const th = (k / 8) * (Math.PI / 2);
    pts.push([R - RIM_OUT + RIM_OUT * Math.sin(th), -RIM_DOWN + RIM_DOWN * Math.cos(th)]);
  }
  return pts;
}

/**
 * The underside, from the rim's widest point round to the stone's bottom
 * (y `deep` at R − 0.4) and up as a soft dome to `inner` at height `high`.
 */
function undersidePoints(R, inner, deep, high) {
  const pts = [];
  for (let k = 0; k <= 6; k++) {
    const ph = (k / 6) * (Math.PI / 2);
    pts.push([R - 0.4 * (1 - Math.cos(ph)), -RIM_DOWN + (deep + RIM_DOWN) * Math.sin(ph)]);
  }
  const span = R - 0.4 - inner;
  for (let k = 1; k <= 8; k++) {
    const t = k / 8;
    const d = Math.sin((t * Math.PI) / 2); // a dome: steep near the bottom, flat toward the middle
    pts.push([R - 0.4 - span * t, deep + (high - deep) * d]);
  }
  return pts;
}

/** Fog along the underside: none at the rim, most of the way into cloud by its middle. */
function undersideFog(R, inner, keep = 0.82) {
  const mid = R - 0.4 - (R - 0.4 - inner) * 0.45;
  return (x, y, z) => keep * smooth(R - 0.3, mid, Math.hypot(x, z)) * smooth(-0.3, -0.7, y);
}

/** Four faint raked rings between `inner` and `outer`: the zen-garden version of tiles. */
function rakedRings(kit, inner, outer) {
  for (let k = 1; k <= 4; k++) {
    const r = inner + ((outer - inner) * k) / 5;
    const ring = new THREE.RingGeometry(r - 0.012, r + 0.012, SEGS * 2, 1).rotateX(-Math.PI / 2);
    kit.at(ring, 0, 0.003, 0, 'floorB');
  }
}

/** The rounded lip where a top meets an opening or a recess, running down to `bottom`. */
function lipPoints(r, bottom) {
  const pts = [[r, bottom], [r, -LIP]];
  for (let k = 1; k <= 4; k++) {
    const th = (k / 4) * (Math.PI / 2);
    pts.push([r + LIP - LIP * Math.cos(th), -LIP + LIP * Math.sin(th)]);
  }
  return pts;
}

/** A floor stone: the profile with an opening, its wall and its rounded lip. */
function buildRingStone(kit, stone) {
  const { R, opening } = stone;
  kit.add(new THREE.RingGeometry(opening + LIP, R - RIM_OUT, SEGS, 2).rotateX(-Math.PI / 2), 'floorA', null, { flat: true });
  kit.add(lathe(rimPoints(R)), 'cap', null, { flat: true });
  kit.add(lathe(undersidePoints(R, opening, DEEP, -0.6).reverse()), 'stone', null, { flat: true, fog: undersideFog(R, opening) });
  kit.add(lathe(lipPoints(opening, -0.6).reverse()), 'cap', null, { flat: true });
  rakedRings(kit, opening + LIP, R - RIM_OUT);
}

/** The courtyard stone: the same profile with a shallow recess for the platform. */
function buildCourtyardStone(kit, stone) {
  const { R } = stone;
  const { r, depth } = stone.recess;
  kit.add(new THREE.RingGeometry(r + LIP, R - RIM_OUT, SEGS, 2).rotateX(-Math.PI / 2), 'floorA', null, { flat: true });
  kit.add(lathe(rimPoints(R)), 'cap', null, { flat: true });
  kit.add(lathe(undersidePoints(R, 0.001, DEEP, -0.6).reverse()), 'stone', null, { flat: true, fog: undersideFog(R, 0) });
  kit.add(lathe(lipPoints(r, -depth).reverse()), 'cap', null, { flat: true });
  kit.add(new THREE.CircleGeometry(r, SEGS).rotateX(-Math.PI / 2).translate(0, -depth, 0), 'floorB', null, { flat: true });
  rakedRings(kit, r + LIP + 0.4, R - RIM_OUT);
  courtyardGrid(kit, r + LIP + 0.08, R - RIM_OUT - 0.06);
  buildCourtyardPlinth(kit, R);
}

/**
 * A very faint grid on the cells the wanderer can stand on (owner,
 * 2026-11-05): the courtyard is walked cell by cell, so the stone shows the
 * cells, no stronger than its raked rings. Each cell edge is drawn once, and
 * only between radii `inner` and `outer`, so no line hangs over the recess
 * or runs off the flat top onto the rim.
 */
function courtyardGrid(kit, inner, outer) {
  const WIDTH = 0.014;
  const PIECES = 10; // each edge is laid in tenths, and a tenth outside the annulus is left out
  const drawn = new Set();
  const lay = (x0, z0, x1, z1) => {
    const key = `${(x0 + x1).toFixed(2)},${(z0 + z1).toFixed(2)}`;
    if (drawn.has(key)) return;
    drawn.add(key);
    let run = null;
    const flush = () => {
      if (!run) return;
      const [a, b] = run;
      const ax = x0 + (x1 - x0) * a;
      const az = z0 + (z1 - z0) * a;
      const len = (b - a) * Math.hypot(x1 - x0, z1 - z0);
      const along = x1 !== x0;
      const strip = new THREE.PlaneGeometry(along ? len : WIDTH, along ? WIDTH : len).rotateX(-Math.PI / 2);
      strip.translate(ax + (along ? len / 2 : 0), 0.002, az + (along ? 0 : len / 2));
      kit.add(strip, 'floorB');
      run = null;
    };
    for (let k = 0; k < PIECES; k++) {
      const u = (k + 0.5) / PIECES;
      const d = Math.hypot(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u);
      if (d >= inner && d <= outer) run = run ? [run[0], (k + 1) / PIECES] : [k / PIECES, (k + 1) / PIECES];
      else flush();
    }
    flush();
  };
  for (let r = 0; r < COURTYARD.size; r++) {
    for (let c = 0; c < COURTYARD.size; c++) {
      if (!isWalkable(r, c)) continue;
      const { x, z } = courtyardCell(r, c);
      lay(x - 0.5, z - 0.5, x + 0.5, z - 0.5);
      lay(x - 0.5, z + 0.5, x + 0.5, z + 0.5);
      lay(x - 0.5, z - 0.5, x - 0.5, z + 0.5);
      lay(x + 0.5, z - 0.5, x + 0.5, z + 0.5);
    }
  }
}

/** Below the courtyard, the room's three plinth tiers, round here, into cloud. */
function buildCourtyardPlinth(kit, R) {
  const tiers = [[R - 0.9, -0.95, 0.9], [R - 1.7, -1.85, 1.1], [R - 2.6, -2.95, 1.6]];
  tiers.forEach(([r, top, h], i) => {
    const profile = [[r - 0.12, top - h], [r, top - 0.08], [r + 0.08, top]];
    const fog = (x, y) => clamp(0.25 + i * 0.25 + smooth(top, top - h, y) * 0.25, 0, 0.95);
    kit.add(lathe(profile), 'stone', null, { flat: true, fog });
  });
}

/** The capstone: the same profile, no opening, 0.7 thick. */
function buildCapstone(kit, stone) {
  const { R } = stone;
  kit.add(new THREE.CircleGeometry(R - RIM_OUT, SEGS).rotateX(-Math.PI / 2), 'floorA', null, { flat: true });
  kit.add(lathe(rimPoints(R)), 'cap', null, { flat: true });
  kit.add(lathe(undersidePoints(R, 0.001, CAP_DEEP, -0.5).reverse()), 'stone', null, { flat: true, fog: undersideFog(R, 0, 0.7) });
  rakedRings(kit, 0.32, R - RIM_OUT);
}

// --- niches (ART-DIRECTION §13.5) --------------------------------------------------

/**
 * An arc of stone standing on the top, centred on spec angle `angleDeg`:
 * `arcDeg` wide, at radius `r` from the stone's centre, `thick` deep and `h`
 * tall, its top edges rounded. The shape is an annular sector, extruded up.
 */
function arcStone(r, angleDeg, arcDeg, thick, h, round) {
  const a0 = Math.PI / 4 + (angleDeg - arcDeg / 2) * DEG;
  const a1 = Math.PI / 4 + (angleDeg + arcDeg / 2) * DEG;
  const shape = new THREE.Shape();
  const steps = Math.max(4, Math.round(arcDeg / 3));
  const pt = (rad, ang) => [rad * Math.sin(ang), -rad * Math.cos(ang)]; // shape y becomes world −z
  shape.moveTo(...pt(r - thick / 2, a0));
  for (let k = 0; k <= steps; k++) shape.lineTo(...pt(r + thick / 2, a0 + ((a1 - a0) * k) / steps));
  for (let k = steps; k >= 0; k--) shape.lineTo(...pt(r - thick / 2, a0 + ((a1 - a0) * k) / steps));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h - 2 * round,
    bevelEnabled: true,
    bevelThickness: round,
    bevelSize: Math.min(round, thick / 2 - 0.01),
    bevelSegments: 3,
    curveSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, round, 0);
  return geo;
}

/**
 * The niche's back stone: a curved slab, 14° of arc, 0.16 thick, 0.3 tall,
 * rounded on top, just behind the object's foot (05: lower and narrower, so the
 * rim reads open and sky shows between the niches).
 */
function buildBackStone(kit, floor, i) {
  const n = niche(floor, i);
  const stone = floorStone(floor);
  const r = Math.hypot(n.back.x - stone.centre.x, n.back.z - stone.centre.z);
  kit.add(arcStone(r, nicheAngle(i), 14, 0.16, 0.3, 0.06), 'cap', null, { flat: true });
}

/**
 * Between the niches: low cap stones along the rim, with a finial on each,
 * 18° from the niches, like a room's wall caps. The 12° around each niche stays
 * open, so a niche reads as a place on the rim.
 */
function buildFinials(kit, floor) {
  const stone = floorStone(floor);
  const capR = stone.R - RIM_OUT - 0.08;
  for (let i = 0; i < NICHE_COUNT; i++) {
    kit.add(arcStone(capR, nicheAngle(i) + 18, 24, 0.16, 0.1, 0.035), 'cap', null, { flat: true });
  }
  for (const post of finials(floor)) {
    const lx = post.x - stone.centre.x;
    const lz = post.z - stone.centre.z;
    const d = Math.hypot(lx, lz) || 1;
    const fx = (lx / d) * capR;
    const fz = (lz / d) * capR;
    kit.cylinder(0.045, 0.06, 0.12, 6, fx, 0.16, fz, 'cap');
    kit.sphere(0.055, 10, 8, fx, 0.27, fz, 'cap');
  }
}

/** A locked niche: a low upright slab where the object would stand, rounded on top. */
function buildLockedSlab(kit, floor, i) {
  const n = niche(floor, i);
  const stone = floorStone(floor);
  const r = Math.hypot(n.object.x - stone.centre.x, n.object.z - stone.centre.z);
  kit.add(arcStone(r, nicheAngle(i), 16, 0.12, 0.5, 0.06), 'wall', null, { flat: true });
}

const YOUNG_RIM_OUT = 0.3;
const YOUNG_RIM_DOWN = 0.35;
const YOUNG_DEEP = -0.6;
const YOUNG_INNER_HIGH = -0.4;
// 06d fix 2 (§13.13, Thickness): young floor stones are 0.45 thick at the rim
// (rim rounding 0.25 out × 0.25 down), so 0.75 of sky shows between the resting
// stones and the stack reads as floating stones, not a solid column. The base
// stone keeps 0.6 (the constants above), the capstone its own profile.
const YOUNG_FLOOR_RIM = 0.25;
const YOUNG_FLOOR_DEEP = -0.45;
const YOUNG_FLOOR_INNER_HIGH = -0.3;
const YOUNG_CAP_RIM_OUT = 0.22;
const YOUNG_CAP_RIM_DOWN = 0.2;
const YOUNG_CAP_DEEP = -0.45;

function youngRimPoints(R, rimOut = YOUNG_RIM_OUT, rimDown = YOUNG_RIM_DOWN) {
  const pts = [];
  for (let k = 8; k >= 0; k--) {
    const th = (k / 8) * (Math.PI / 2);
    pts.push([R - rimOut + rimOut * Math.sin(th), -rimDown + rimDown * Math.cos(th)]);
  }
  return pts;
}

function youngUndersidePoints(R, inner, deep = YOUNG_DEEP, high = YOUNG_INNER_HIGH, rimDown = YOUNG_RIM_DOWN) {
  const pts = [];
  for (let k = 0; k <= 6; k++) {
    const ph = (k / 6) * (Math.PI / 2);
    pts.push([R - 0.3 * (1 - Math.cos(ph)), -rimDown + (deep + rimDown) * Math.sin(ph)]);
  }
  const span = R - 0.3 - inner;
  for (let k = 1; k <= 8; k++) {
    const t = k / 8;
    const d = Math.sin((t * Math.PI) / 2);
    pts.push([R - 0.3 - span * t, deep + (high - deep) * d]);
  }
  return pts;
}

function youngUndersideFog(R, inner, keep = 0.82) {
  const mid = R - 0.3 - (R - 0.3 - inner) * 0.45;
  return (x, y, z) => keep * smooth(R - 0.22, mid, Math.hypot(x, z)) * smooth(-0.2, -0.52, y);
}

/** A young tower floor stone (§13.13, 06d fix 2): 0.45 thick at the rim (rim rounding 0.25 × 0.25), r 1.3 opening. */
function buildYoungRingStone(kit, stone) {
  const { R, opening } = stone;
  kit.add(new THREE.RingGeometry(opening + LIP, R - YOUNG_FLOOR_RIM, SEGS, 2).rotateX(-Math.PI / 2), 'floorA', null, { flat: true });
  kit.add(lathe(youngRimPoints(R, YOUNG_FLOOR_RIM, YOUNG_FLOOR_RIM)), 'cap', null, { flat: true });
  kit.add(
    lathe(youngUndersidePoints(R, opening, YOUNG_FLOOR_DEEP, YOUNG_FLOOR_INNER_HIGH, YOUNG_FLOOR_RIM).reverse()),
    'stone',
    null,
    { flat: true, fog: youngUndersideFog(R, opening) },
  );
  kit.add(lathe(lipPoints(opening, YOUNG_FLOOR_INNER_HIGH).reverse()), 'cap', null, { flat: true });
  rakedRings(kit, opening + LIP, R - YOUNG_FLOOR_RIM);
}

/** Below a young tower's base stone, three scaled round plinth tiers fading into cloud. */
function buildYoungPlinth(kit, R) {
  const tiers = [[R - 0.68, -0.58, 0.65], [R - 1.28, -1.22, 0.82], [R - 1.96, -2.02, 1.18]];
  tiers.forEach(([r, top, h], i) => {
    const profile = [[r - 0.1, top - h], [r, top - 0.06], [r + 0.06, top]];
    const fog = (x, y) => clamp(0.25 + i * 0.25 + smooth(top, top - h, y) * 0.25, 0, 0.95);
    kit.add(lathe(profile), 'stone', null, { flat: true, fog });
  });
}

/** A young tower's base stone (R 3.8): courtyard profile with shallow platform recess and plinth. */
function buildYoungBaseStone(kit, stone) {
  const { R } = stone;
  const r = stone.recess?.r ?? 1.0;
  const depth = stone.recess?.depth ?? 0.12;
  kit.add(new THREE.RingGeometry(r + LIP, R - YOUNG_RIM_OUT, SEGS, 2).rotateX(-Math.PI / 2), 'floorA', null, { flat: true });
  kit.add(lathe(youngRimPoints(R)), 'cap', null, { flat: true });
  kit.add(
    lathe(youngUndersidePoints(R, 0.001, YOUNG_DEEP, YOUNG_INNER_HIGH).reverse()),
    'stone',
    null,
    { flat: true, fog: youngUndersideFog(R, 0) },
  );
  kit.add(lathe(lipPoints(r, -depth).reverse()), 'cap', null, { flat: true });
  kit.add(new THREE.CircleGeometry(r, SEGS).rotateX(-Math.PI / 2).translate(0, -depth, 0), 'floorB', null, { flat: true });
  rakedRings(kit, r + LIP + 0.24, R - YOUNG_RIM_OUT);
  buildYoungPlinth(kit, R);
}

/** A young tower's capstone (R 1.2): scaled lens profile with no opening. */
function buildYoungCapstone(kit, stone) {
  const { R } = stone;
  kit.add(new THREE.CircleGeometry(R - YOUNG_CAP_RIM_OUT, SEGS).rotateX(-Math.PI / 2), 'floorA', null, { flat: true });
  kit.add(lathe(youngRimPoints(R, YOUNG_CAP_RIM_OUT, YOUNG_CAP_RIM_DOWN)), 'cap', null, { flat: true });
  kit.add(
    lathe(youngUndersidePoints(R, 0.001, YOUNG_CAP_DEEP, -0.32, YOUNG_CAP_RIM_DOWN).reverse()),
    'stone',
    null,
    { flat: true, fog: youngUndersideFog(R, 0, 0.7) },
  );
  for (let k = 1; k <= 2; k++) {
    const r = 0.34 + ((R - YOUNG_CAP_RIM_OUT - 0.34) * k) / 3;
    const ring = new THREE.RingGeometry(r - 0.01, r + 0.01, SEGS * 2, 1).rotateX(-Math.PI / 2);
    kit.at(ring, 0, 0.003, 0, 'floorB');
  }
}

/**
 * Niches and low rim finials on a young tower stone (§13.13): 15 niches at 24°
 * (5 on Benih's top stone), back stone (10° arc, h 0.22) at R − 1.0, locked slab
 * at R − 0.7, and low cap stones with small finials between niches.
 */
function buildYoungTowerNiches(kit, floor, towerKey, current) {
  const towerDef = TOWERS[towerKey];
  const count = towerDef.nicheCount(floor);
  const rooms = roomsOnStone(towerKey, floor);
  const stone = floorStone(floor, towerKey);
  const capR = stone.R - YOUNG_RIM_OUT - 0.05;
  const stepDeg = 360 / count;
  const capArc = Math.min(18, stepDeg * 0.46);

  for (let i = 0; i < count; i++) {
    const room = rooms[i];
    const n = niche(floor, i, towerKey);
    const state = roomState(current, room, towerKey);
    const ang = nicheAngle(i, towerKey);

    // Low cap stone along the outer rim between niches
    kit.add(arcStone(capR, ang + stepDeg * 0.5, capArc, 0.11, 0.068, 0.024), 'cap', null, { flat: true });

    // Back stone: 10° of arc, h 0.22, at R - 1.0 (ART-DIRECTION §13.13)
    const br = Math.hypot(n.back.x - stone.centre.x, n.back.z - stone.centre.z);
    kit.add(arcStone(br, ang, 10, 0.12, 0.22, 0.04), 'cap', null, { flat: true });

    // Locked slab at R - 0.7 if locked
    if (state === 'locked') {
      const or = Math.hypot(n.object.x - stone.centre.x, n.object.z - stone.centre.z);
      kit.add(arcStone(or, ang, 12, 0.1, 0.36, 0.04), 'wall', null, { flat: true });
      kit.add(arcStone(or, ang, 8, 0.115, 0.05, 0.018).translate(0, 0.34, 0), 'cap', null, { flat: true });
    }
  }

  const posts = finials(floor, towerKey);
  for (let i = 0; i < count; i++) {
    const post = posts[i];
    if (!post) continue;
    const lx = post.x - stone.centre.x;
    const lz = post.z - stone.centre.z;
    const d = Math.hypot(lx, lz) || 1;
    const fx = (lx / d) * capR;
    const fz = (lz / d) * capR;
    kit.cylinder(0.032, 0.044, 0.08, 6, fx, 0.105, fz, 'cap');
    kit.sphere(0.038, 8, 6, fx, 0.175, fz, 'cap');
  }
}

function stampColor(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(arr, 3));
  return g;
}

/**
 * Sculpted pointed lotus petal geometry in local space (base at origin, curving up +y and out +z).
 */
function makeLotusPetalGeo(w, h, curveOut, tipIn) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(w * 0.62, h * 0.28, w * 0.48, h * 0.62);
  shape.quadraticCurveTo(w * 0.26, h * 0.88, 0, h);
  shape.quadraticCurveTo(-w * 0.26, h * 0.88, -w * 0.48, h * 0.62);
  shape.quadraticCurveTo(-w * 0.62, h * 0.28, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 6,
  });
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const z = pos.getZ(i) - 0.014;
    const u = clamp(y / h, 0, 1);
    const cup = (x * x) / (w * w + 1e-4) * 0.045 * Math.sin(u * Math.PI);
    const arch = Math.sin(u * Math.PI * 0.82) * curveOut - Math.pow(u, 2.4) * tipIn;
    pos.setZ(i, z + arch - cup);
  }
  const nonIdx = geo.index ? geo.toNonIndexed() : geo;
  if (nonIdx !== geo) geo.dispose();
  nonIdx.computeVertexNormals();
  nonIdx.deleteAttribute('uv');
  return nonIdx;
}

/**
 * Menara Benih capstone (§13.13): a sculpted padma lotus bud on a fluted octagonal
 * stone seat with sage calyx sepals, two rings of pointed petals, and a golden heart.
 * Closed when unlit; opens and glows when all 155 rooms of Microban are solved.
 */
function buildCapstoneBenihBud(levelGroup, isLit) {
  const budGroup = new THREE.Group();
  budGroup.position.set(0, 0, 0);

  // 1. Stone lotus seat + 8 sage calyx sepals merged into 1 draw call
  const baseParts = [];
  const p1 = new THREE.CylinderGeometry(0.28, 0.34, 0.07, 8);
  p1.translate(0, 0.035, 0);
  baseParts.push(stampColor(p1, '#cdbfb3'));

  const p2 = new THREE.CylinderGeometry(0.22, 0.27, 0.055, 8);
  p2.rotateY(Math.PI / 8);
  p2.translate(0, 0.095, 0);
  baseParts.push(stampColor(p2, '#e6dcd0'));

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sepal = makeLotusPetalGeo(0.12, 0.2, 0.06, 0.01);
    const mat = new THREE.Matrix4()
      .makeRotationX(0.92)
      .premultiply(new THREE.Matrix4().makeTranslation(0, 0.11, 0.16))
      .premultiply(new THREE.Matrix4().makeRotationY(a));
    sepal.applyMatrix4(mat);
    baseParts.push(stampColor(sepal, '#9db892'));
  }
  const baseMesh = new THREE.Mesh(
    mergeGeometries(baseParts),
    pastel('#ffffff', { instancedColor: true }),
  );
  baseParts.forEach((g) => g.dispose());
  budGroup.add(baseMesh);

  // 2. Central golden lotus heart / seed pod (1 draw call)
  const coreProfile = [
    [0.001, 0.11],
    [0.13, 0.14],
    [0.17, 0.28],
    [0.15, 0.42],
    [0.07, 0.52],
    [0.001, 0.56],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const coreGeo = new THREE.LatheGeometry(coreProfile, 16);
  const coreNonIdx = coreGeo.index ? coreGeo.toNonIndexed() : coreGeo;
  if (coreNonIdx !== coreGeo) coreGeo.dispose();
  coreNonIdx.computeVertexNormals();
  const coreMat = pastel('#fff3df', { glow: '#ffd9a0' });
  coreMat.uniforms.uGlowAmt.value = isLit ? 0.95 : 0.08;
  const coreMesh = new THREE.Mesh(coreNonIdx, coreMat);
  budGroup.add(coreMesh);

  // 3. Two concentric rings of pointed lotus petals merged into 1 draw call
  // We store both closed and open vertex positions so `setLit` / `update` can unfurl the bud in 1 draw call.
  const petalTemplateOuter = makeLotusPetalGeo(0.18, 0.48, 0.12, 0.11);
  const petalTemplateInner = makeLotusPetalGeo(0.15, 0.44, 0.1, 0.11);
  const closedGeos = [];
  const openGeos = [];
  const buildRing = (tmpl, count, rBase, yBase, tiltClosed, tiltOpen, yawOffset, hex) => {
    for (let i = 0; i < count; i++) {
      const a = yawOffset + (i / count) * Math.PI * 2;
      const gClosed = stampColor(tmpl.clone(), hex);
      const mClosed = new THREE.Matrix4()
        .makeRotationX(tiltClosed)
        .premultiply(new THREE.Matrix4().makeTranslation(0, yBase, rBase))
        .premultiply(new THREE.Matrix4().makeRotationY(a));
      gClosed.applyMatrix4(mClosed);
      closedGeos.push(gClosed);

      const gOpen = stampColor(tmpl.clone(), hex);
      const mOpen = new THREE.Matrix4()
        .makeRotationX(tiltOpen)
        .premultiply(new THREE.Matrix4().makeTranslation(0, yBase, rBase + 0.03))
        .premultiply(new THREE.Matrix4().makeRotationY(a));
      gOpen.applyMatrix4(mOpen);
      openGeos.push(gOpen);
    }
  };
  buildRing(petalTemplateOuter, 8, 0.12, 0.12, 0.08, 0.66, 0, '#f0bac8');
  buildRing(petalTemplateInner, 8, 0.09, 0.14, -0.02, 0.34, Math.PI / 8, '#f8dce4');
  petalTemplateOuter.dispose();
  petalTemplateInner.dispose();

  const mergedClosed = mergeGeometries(closedGeos);
  const mergedOpen = mergeGeometries(openGeos);
  closedGeos.forEach((g) => g.dispose());
  openGeos.forEach((g) => g.dispose());

  const closedPos = new Float32Array(mergedClosed.attributes.position.array);
  const openPos = new Float32Array(mergedOpen.attributes.position.array);
  mergedOpen.dispose();

  const petalGeo = mergedClosed;
  const petalMat = pastel('#ffffff', { glow: '#ffd9a0', instancedColor: true });
  const petalMesh = new THREE.Mesh(petalGeo, petalMat);
  budGroup.add(petalMesh);

  // Additive halo point when lit
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.38, 0], 3));
  const haloMat = new THREE.PointsMaterial({
    size: 42,
    sizeAttenuation: false,
    map: textures().glow,
    color: '#ffd9a0',
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Points(haloGeo, haloMat);
  halo.frustumCulled = false;
  halo.visible = !!isLit;
  budGroup.add(halo);

  let openAmt = isLit ? 1 : 0;
  let openTarget = isLit ? 1 : 0;

  function applyPose(k) {
    const pos = petalGeo.attributes.position;
    const arr = pos.array;
    for (let i = 0; i < arr.length; i++) {
      arr[i] = closedPos[i] + (openPos[i] - closedPos[i]) * k;
    }
    pos.needsUpdate = true;
    petalGeo.computeVertexNormals();
    petalMat.uniforms.uGlowAmt.value = k * 0.48;
    coreMat.uniforms.uGlowAmt.value = 0.08 + k * 0.87;
    halo.visible = k > 0.05;
    haloMat.opacity = 0.62 * k;
  }

  applyPose(openAmt);
  levelGroup.add(budGroup);

  return {
    group: budGroup,
    material: coreMat,
    setLit: (lit) => {
      openTarget = lit ? 1 : 0;
      openAmt = openTarget;
      applyPose(openAmt);
    },
    update: (dt, t, glow) => {
      if (Math.abs(openAmt - openTarget) > 0.002) {
        openAmt = damp(openAmt, openTarget, 2.6, dt);
        applyPose(openAmt);
      }
      if (glow) {
        coreMat.uniforms.uGlow.value.copy(glow);
        petalMat.uniforms.uGlow.value.copy(glow);
        haloMat.color.copy(glow);
      }
    },
  };
}

/**
 * Menara Tunas capstone (§13.13): a sculpted young pine of five stacked faceted
 * cone-tiers on a mossy stone mound, merged to 2 draw calls (+ 1 halo when lit).
 */
function buildCapstoneTunasPine(levelGroup, isLit) {
  const pineGroup = new THREE.Group();
  pineGroup.position.set(0, 0, 0);

  // 1. Stone ring + mossy root mound + tapered bark trunk merged into 1 draw call
  const baseParts = [];
  const ring = new THREE.CylinderGeometry(0.3, 0.35, 0.055, 8);
  ring.translate(0, 0.0275, 0);
  baseParts.push(stampColor(ring, '#cdbfb3'));

  const moss = new THREE.CylinderGeometry(0.2, 0.27, 0.055, 8);
  moss.rotateY(Math.PI / 8);
  moss.translate(0, 0.07, 0);
  baseParts.push(stampColor(moss, '#b8c4a8'));

  const trunk = new THREE.CylinderGeometry(0.065, 0.11, 0.22, 8);
  trunk.translate(0, 0.17, 0);
  baseParts.push(stampColor(trunk, '#4d4552'));

  const baseMesh = new THREE.Mesh(
    mergeGeometries(baseParts),
    pastel('#ffffff', { instancedColor: true }),
  );
  baseParts.forEach((g) => g.dispose());
  pineGroup.add(baseMesh);

  // 2. Five stacked flat-shaded 10-sided pagoda pine tiers + under-eave shadow steps + young candle-shoots (tunas)
  const tiers = [
    { r: 0.45, h: 0.16, y: 0.25, hex: '#587e67', litHex: '#7aa688', glowW: 0.22 },
    { r: 0.37, h: 0.15, y: 0.41, hex: '#638972', litHex: '#86b294', glowW: 0.26 },
    { r: 0.30, h: 0.14, y: 0.56, hex: '#6e947d', litHex: '#92be9f', glowW: 0.30 },
    { r: 0.23, h: 0.13, y: 0.70, hex: '#799f88', litHex: '#9ec9ab', glowW: 0.34 },
    { r: 0.15, h: 0.13, y: 0.83, hex: '#86ac95', litHex: '#add6ba', glowW: 0.38 },
  ];
  const crownGeos = [];
  const pushWithGlow = (geo, hex, glowVal) => {
    const g = stampColor(geo, hex);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n).fill(glowVal);
    g.setAttribute('aGlowAmt', new THREE.Float32BufferAttribute(arr, 1));
    crownGeos.push(g);
  };

  tiers.forEach((t, idx) => {
    // Dark shadow collar under each tier so all 5 stacked cone-tiers read clearly from 35°
    const collar = new THREE.CylinderGeometry(t.r * 0.52, t.r * 0.78, 0.036, 10);
    collar.rotateY((idx * Math.PI) / 10);
    collar.translate(0, t.y - t.h * 0.5 + 0.012, 0);
    pushWithGlow(collar, '#3e5447', 0.04);

    // Main faceted cone tier
    const cone = new THREE.ConeGeometry(t.r, t.h, 10);
    cone.rotateY((idx * Math.PI) / 10);
    cone.translate(0, t.y, 0);
    const g = stampColor(cone, isLit ? t.litHex : t.hex);
    const n = g.attributes.position.count;
    const glowArr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const py = g.attributes.position.getY(i);
      const tipFactor = clamp((py - (t.y - t.h / 2)) / t.h, 0, 1);
      glowArr[i] = t.glowW * (0.35 + 0.65 * (1 - tipFactor));
    }
    g.setAttribute('aGlowAmt', new THREE.Float32BufferAttribute(glowArr, 1));
    crownGeos.push(g);

    // Five small golden pine candle-shoots (tunas) around the eave tips of each tier
    const shootCount = 5;
    for (let s = 0; s < shootCount; s++) {
      const ang = (idx * Math.PI) / 10 + (s / shootCount) * Math.PI * 2;
      const sr = t.r * 0.88;
      const candle = new THREE.ConeGeometry(0.022, 0.058, 5);
      candle.translate(Math.sin(ang) * sr, t.y - t.h * 0.36, Math.cos(ang) * sr);
      pushWithGlow(candle, isLit ? '#fff2d2' : '#adc69e', 0.92);
    }
  });

  // Glowing golden apical shoot (puncak tunas) at the crown of the 5th tier
  const shoot = new THREE.ConeGeometry(0.046, 0.11, 6);
  shoot.translate(0, 0.94, 0);
  pushWithGlow(shoot, isLit ? '#fff6e0' : '#b4cc9e', 0.96);

  const pineGeo = mergeGeometries(crownGeos);
  crownGeos.forEach((g) => g.dispose());
  const litGlowValues = new Float32Array(pineGeo.attributes.aGlowAmt.array);
  if (!isLit) {
    pineGeo.attributes.aGlowAmt.array.fill(0);
    pineGeo.attributes.aGlowAmt.needsUpdate = true;
  }
  const pineMat = pastel('#ffffff', { glow: '#ffd9a0', instancedColor: true, instancedGlow: true });
  pineMat.uniforms.uGlowAmt.value = isLit ? 1 : 0;
  const pineMesh = new THREE.Mesh(pineGeo, pineMat);
  pineGroup.add(pineMesh);

  // Additive halo point when lit
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.56, 0], 3));
  const haloMat = new THREE.PointsMaterial({
    size: 46,
    sizeAttenuation: false,
    map: textures().glow,
    color: '#ffd9a0',
    transparent: true,
    opacity: isLit ? 0.62 : 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Points(haloGeo, haloMat);
  halo.frustumCulled = false;
  halo.visible = !!isLit;
  pineGroup.add(halo);

  function applyLit(lit) {
    pineMat.uniforms.uGlowAmt.value = lit ? 1 : 0;
    const glowAttr = pineGeo.attributes.aGlowAmt;
    if (glowAttr) {
      const arr = glowAttr.array;
      for (let i = 0; i < arr.length; i++) {
        arr[i] = lit ? litGlowValues[i] : 0;
      }
      glowAttr.needsUpdate = true;
    }
    halo.visible = !!lit;
    haloMat.opacity = lit ? 0.62 : 0;
  }

  levelGroup.add(pineGroup);
  return {
    group: pineGroup,
    material: pineMat,
    setLit: applyLit,
    update: (dt, t, glow) => {
      if (glow) {
        pineMat.uniforms.uGlow.value.copy(glow);
        haloMat.color.copy(glow);
      }
    },
  };
}

/**
 * The platform batu: a round stone, its rim softened, one inset ring on top.
 * Scaled slightly smaller on young towers so it sits cleanly inside their r 1.0 recess.
 */
function buildPlatform(isHening = true) {
  const group = new THREE.Group();
  const pKit = new Kit();
  const r = isHening ? 0.8 : 0.72;
  const d = isHening ? 0.15 : 0.12;
  const profile = [
    [0.001, -d],
    [r - 0.04, -d],
    [r, -d + 0.04],
    [r, -0.04],
    [r - 0.06, 0],
    [0.001, 0],
  ];
  pKit.add(lathe(profile), 'cap', null, { flat: true });
  group.add(pKit.build(pastelRoles()));
  const ringMaterial = pastel('#e8c59a', { glow: '#ffd9a0' });
  ringMaterial.uniforms.uGlowAmt.value = 0;
  const ringInner = isHening ? 0.58 : 0.5;
  const ringOuter = isHening ? 0.62 : 0.54;
  group.add(new THREE.Mesh(new THREE.RingGeometry(ringInner, ringOuter, SEGS).rotateX(-Math.PI / 2).translate(0, 0.002, 0), ringMaterial));
  return { group, ringMaterial };
}

/** A fully solved floor's rim of light: a thin ring just under the rim's widest point. */
function createRimOfLight(stone, isHening = true) {
  const rimDown = isHening ? RIM_DOWN : YOUNG_RIM_DOWN;
  const tube = isHening ? 0.03 : 0.024;
  const geo = new THREE.TorusGeometry(stone.R + 0.005, tube, 8, 64);
  geo.rotateX(Math.PI / 2);
  const mat = pastel('#ffe2b8', { glow: '#ffd9a0' });
  mat.uniforms.uGlowAmt.value = 0;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -rimDown - (isHening ? 0.03 : 0.02);
  mesh.visible = false;
  return { mesh, material: mat };
}

/**
 * Creates tower scene graph and animation controllers.
 * @param {{ theme: object, progress: object, tower?: string }} options
 */
export function createTower({ theme: initialTheme, progress, tower = 'hening' }) {
  const group = new THREE.Group();
  const levels = [];
  const bands = [];

  const towerKey = normalizeTower(tower) || 'hening';
  const towerDef = TOWERS[towerKey] || TOWERS.hening;
  const numStones = towerDef.totalStones;
  const floorCount = towerDef.stoneCount;
  const roofIndex = numStones - 1;
  const objectScale = towerDef.objectScale;
  const defaultGap = towerDef.gap;
  const isHening = towerKey === 'hening';

  const baseY = towerDef.baseStone?.position?.y ?? 0;
  const settleTimes = new Array(numStones).fill(null);
  let current = progress;
  let theme = initialTheme;
  let focus = null;
  let clockTime = 0;
  let platformYPos = baseY;
  let activeStone = null;
  let currentGap = defaultGap;
  const lifts = new Float32Array(numStones).fill(0);

  let titleMode = false;

  // Platform batu
  const { group: platform, ringMaterial } = buildPlatform(isHening);
  platform.position.set(0, platformYPos, 0);
  group.add(platform);
  // The ring's glow, eased toward 1 while the wanderer stands on the platform.
  let platformLit = 0;
  let platformLitTarget = 0;

  // Shared multi-tone + per-vertex-glow material for merged distant niche objects on young towers
  const farObjectMat = isHening
    ? null
    : pastel('#ffffff', { glow: '#ffd9a0', instancedColor: true, instancedGlow: true });

  // Template objects for far views
  let litTemplate = null;
  let darkTemplate = null;

  function makeTemplates() {
    litTemplate = theme.createObject();
    darkTemplate = theme.createObject();
    litTemplate.setLit(true);
    litTemplate.update(10, 0, new THREE.Color('#ffb470'));
    darkTemplate.update(10, 0, new THREE.Color('#ffb470'));
  }

  function disposeTemplates() {
    for (const t of [litTemplate, darkTemplate]) {
      t?.group?.traverse((o) => {
        o.geometry?.dispose?.();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material?.dispose?.();
      });
    }
  }

  makeTemplates();

  const haloTexture = textures().glow;

  function farObjects(levelGroup, floor) {
    const lit = [];
    const dark = [];
    const stone = floorStone(floor, towerKey);
    const rooms = roomsOnStone(towerKey, floor);
    for (let i = 0; i < rooms.length; i++) {
      const room = rooms[i];
      const state = roomState(current, room, towerKey);
      if (state === 'locked') continue;
      const n = niche(floor, i, towerKey);
      const angleRad = (n.angle + 45) * DEG;
      const phi = -angleRad + Math.PI / 2;
      const place = new THREE.Matrix4()
        .makeScale(objectScale, objectScale, objectScale)
        .premultiply(new THREE.Matrix4().makeRotationY(phi))
        .premultiply(
          new THREE.Matrix4().makeTranslation(n.object.x - stone.centre.x, 0, n.object.z - stone.centre.z),
        );
      (state === 'solved' ? lit : dark).push(place);
    }

    const meshes = [];
    if (!isHening) {
      // Young tower distant niche objects merged into 1 draw call per floor with per-vertex colour and glow
      const geos = [];
      for (const [template, places, isSolved] of [[litTemplate, lit, true], [darkTemplate, dark, false]]) {
        if (!places.length) continue;
        template.group.updateMatrixWorld(true);
        template.body.traverse((o) => {
          if (!o.isMesh) return;
          const col = o.material?.uniforms?.uColor?.value ?? new THREE.Color('#e8ddd0');
          const glowVal = isSolved ? (o.material?.uniforms?.uGlowAmt?.value ?? 0) : 0;
          for (const p of places) {
            const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
            g.applyMatrix4(p.clone().multiply(o.matrixWorld));
            g.computeVertexNormals();
            g.deleteAttribute('uv');
            const cnt = g.attributes.position.count;
            const cArr = new Float32Array(cnt * 3);
            const gArr = new Float32Array(cnt);
            for (let vIdx = 0; vIdx < cnt; vIdx++) {
              cArr[vIdx * 3] = col.r;
              cArr[vIdx * 3 + 1] = col.g;
              cArr[vIdx * 3 + 2] = col.b;
              gArr[vIdx] = glowVal;
            }
            g.setAttribute('aColor', new THREE.Float32BufferAttribute(cArr, 3));
            g.setAttribute('aGlowAmt', new THREE.Float32BufferAttribute(gArr, 1));
            geos.push(g);
          }
        });
      }
      if (geos.length) {
        const mesh = new THREE.Mesh(mergeGeometries(geos), farObjectMat);
        geos.forEach((g) => g.dispose());
        levelGroup.add(mesh);
        meshes.push(mesh);
      }
    } else {
      for (const [template, places] of [[litTemplate, lit], [darkTemplate, dark]]) {
        if (!places.length) continue;
        template.group.updateMatrixWorld(true);
        template.body.traverse((o) => {
          if (!o.isMesh) return;
          const geos = places.map((p) => {
            const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
            return g.applyMatrix4(p.clone().multiply(o.matrixWorld));
          });
          const mesh = new THREE.Mesh(mergeGeometries(geos), o.material);
          geos.forEach((g) => g.dispose());
          levelGroup.add(mesh);
          meshes.push(mesh);
        });
      }
    }

    let halos = null;
    if (lit.length) {
      const pts = [];
      const v = new THREE.Vector3();
      for (const p of lit) {
        // The fire-box's height on an unscaled lantern; `p` already scales it.
        v.set(0, 0.52, 0).applyMatrix4(p);
        pts.push(v.x, v.y, v.z);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const mat = new THREE.PointsMaterial({
        size: 30 * objectScale,
        sizeAttenuation: false,
        map: haloTexture,
        color: '#ffd9a0',
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      halos = new THREE.Points(geo, mat);
      halos.frustumCulled = false;
      levelGroup.add(halos);
    }
    return { meshes, halos };
  }

  let capstoneObject = null;

  function buildLevels() {
    for (const l of levels) {
      group.remove(l.group);
      l.group.traverse((o) => {
        if (o.material === farObjectMat) {
          o.geometry?.dispose();
          return;
        }
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material?.dispose();
      });
    }
    levels.length = 0;
    bands.length = 0;

    for (let k = 0; k <= roofIndex; k++) {
      const stone = towerDef.stones[k];
      const kit = new Kit();
      const levelGroup = new THREE.Group();
      const lift = lifts[k] ?? 0;
      levelGroup.position.set(stone.centre.x, stone.topY + lift * currentGap, stone.centre.z);

      let rim = null;
      let far = null;

      if (k === 0) {
        if (isHening) buildCourtyardStone(kit, stone);
        else buildYoungBaseStone(kit, stone);
      } else if (k <= floorCount) {
        if (isHening) {
          buildRingStone(kit, stone);
          buildFinials(kit, k);
          for (let i = 0; i < NICHE_COUNT; i++) {
            buildBackStone(kit, k, i);
            const room = (k - 1) * 10 + i + 1;
            if (roomState(current, room, towerKey) === 'locked') {
              buildLockedSlab(kit, k, i);
            }
          }
        } else {
          buildYoungRingStone(kit, stone);
          buildYoungTowerNiches(kit, k, towerKey, current);
        }
        far = farObjects(levelGroup, k);
        rim = createRimOfLight(stone, isHening);
        levelGroup.add(rim.mesh);
      } else if (k === roofIndex) {
        if (isHening) {
          buildCapstone(kit, stone);
          // Lone theme object at capstone center
          capstoneObject = theme.createObject();
          capstoneObject.group.position.set(0, 0, 0);
          capstoneObject.setLit(false);
          levelGroup.add(capstoneObject.group);
        } else if (towerKey === 'benih') {
          buildYoungCapstone(kit, stone);
          const isTopLit = !!current?.towers?.benih?.top;
          capstoneObject = buildCapstoneBenihBud(levelGroup, isTopLit);
        } else if (towerKey === 'tunas') {
          buildYoungCapstone(kit, stone);
          const isTopLit = !!current?.towers?.tunas?.top;
          capstoneObject = buildCapstoneTunasPine(levelGroup, isTopLit);
        }
      }

      const mesh = kit.build(pastelRoles({ fogMix: true }));
      if (mesh) levelGroup.add(mesh);

      group.add(levelGroup);
      levels.push({ group: levelGroup, mesh, far, stone, presence: 1 });

      const isLit = k >= 1 && k <= floorCount && isStoneLit(current, k, towerKey);
      bands.push({
        litTarget: isLit ? 1 : 0,
        lit: isLit ? 1 : 0,
        mesh: rim?.mesh ?? null,
        material: rim?.material ?? null,
        sides: [],
      });
    }
  }

  // Focus floor management
  function clearFocus() {
    if (!focus) return;
    for (const item of focus.items) {
      if (item.object) {
        item.object.group.traverse((o) => {
          o.geometry?.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material?.dispose();
        });
        item.object.group.removeFromParent();
      }
      if (item.target) {
        item.target.group.traverse((o) => {
          o.geometry?.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material?.dispose();
        });
        item.target.group.removeFromParent();
      }
    }
    levels[focus.floor]?.far?.meshes?.forEach((m) => { m.visible = true; });
    if (levels[focus.floor]?.far?.halos) levels[focus.floor].far.halos.visible = true;
    focus = null;
  }

  function setFocusFloor(n) {
    clearFocus();
    if (!n || n < 1 || n > floorCount) return null;
    const level = levels[n];
    level.far?.meshes?.forEach((m) => { m.visible = false; });
    if (level.far?.halos) level.far.halos.visible = false;

    const stone = floorStone(n, towerKey);
    const rooms = roomsOnStone(towerKey, n);
    const items = Array.from({ length: rooms.length }, (_, i) => {
      const room = rooms[i];
      const state = roomState(current, room, towerKey);
      const a = niche(n, i, towerKey);
      const nicheWithCompat = { ...a, niche: a.object, front: a.target, stand: a.target };
      const item = { alcove: nicheWithCompat, room, state, object: null, target: null, rise: 0 };
      const lx = a.object.x - stone.centre.x;
      const lz = a.object.z - stone.centre.z;
      const tx = a.target.x - stone.centre.x;
      const tz = a.target.z - stone.centre.z;
      const angleRad = (a.angle + 45) * DEG;
      const phi = -angleRad + Math.PI / 2;

      if (state !== 'locked') {
        item.object = theme.createObject();
        item.object.group.position.set(lx, 0, lz);
        item.object.group.rotation.y = phi;
        if (objectScale !== 1) item.object.group.scale.setScalar(objectScale);
        item.object.setLit(state === 'solved');
        item.object.lit = state === 'solved' ? 1 : 0;
        item.object.flash = 0;
        level.group.add(item.object.group);
      }
      if (state === 'open') {
        item.target = theme.createTarget();
        item.target.group.position.set(tx, 0, tz);
        if (objectScale !== 1) item.target.group.scale.setScalar(objectScale);
        item.target.group.userData.col = i;
        level.group.add(item.target.group);
      }
      return item;
    });

    focus = { floor: n, items };
    return focus;
  }

  function setProgress(p) {
    const focusFloor = focus?.floor ?? null;
    clearFocus();
    current = p;
    buildLevels();
    for (let k = 1; k <= floorCount; k++) {
      const lit = isStoneLit(p, k, towerKey) ? 1 : 0;
      bands[k].litTarget = lit;
      bands[k].lit = lit;
    }
    if (capstoneObject?.setLit) {
      const topLit = !isHening && !!current?.towers?.[towerKey]?.top;
      capstoneObject.setLit(topLit);
    }
    if (focusFloor) setFocusFloor(focusFloor);
  }

  function setTheme(next) {
    if (!next || next.id === theme.id) return;
    theme = next;
    const focusFloor = focus?.floor ?? null;
    clearFocus();
    disposeTemplates();
    makeTemplates();
    buildLevels();
    if (focusFloor) setFocusFloor(focusFloor);
  }

  /** The platform's ring glows while the wanderer stands on it (05c); `instant` skips the fade. */
  function setPlatformLit(lit, instant = false) {
    platformLitTarget = lit ? 1 : 0;
    if (instant) platformLit = platformLitTarget;
  }

  function setPlatformLevel(level, bump = 0) {
    platformYPos = stoneLevelY(level, towerKey) + bump;
    platform.position.set(0, platformYPos, 0);
  }

  function setPlatformY(y, bump = 0) {
    platformYPos = y + bump;
    platform.position.set(0, platformYPos, 0);
  }

  function setLevelPresence(k, p) {
    const l = levels[k];
    if (!l) return;
    l.presence = p;
    if (l.mesh?.material?.uniforms?.uOpacity) {
      l.mesh.material.uniforms.uOpacity.value = p;
    }
    for (const mesh of l.far?.meshes ?? []) {
      mesh.visible = p > 0.85 && !(focus && focus.floor === k);
    }
  }

  function setBandLit(k, on, instant = false) {
    const b = bands[k];
    if (!b) return;
    b.litTarget = on ? 1 : 0;
    if (instant) b.lit = b.litTarget;
  }

  function setBandFold() {}

  function setStair() {}

  function triggerSettle(k) {
    if (k >= 0 && k <= roofIndex) {
      settleTimes[k] = clockTime;
    }
  }

  function applyTitlePlacement() {
    if (isHening) return;
    if (titleMode && activeStone === null) {
      if (towerKey === 'benih') {
        group.position.set(-14.25, -1.18, -4.45);
      } else {
        group.position.set(-4.25, -1.18, -14.05);
      }
      group.scale.setScalar(0.52);
    } else {
      const bp = towerDef.baseStone.position;
      group.position.set(bp.x, 0, bp.z);
      group.scale.setScalar(1);
    }
  }

  function setTitleMode(on) {
    titleMode = !!on;
    applyTitlePlacement();
  }

  /**
   * The accordion at rest (§13.2): every stone above `active` lifted by `gap`.
   * `active` is 0 for the courtyard, 1–N for a floor, null for the even stack.
   */
  function setActiveStone(active, gap = null) {
    activeStone = active;
    if (active !== null) titleMode = false;
    if (gap != null) currentGap = gap;
    for (let k = 0; k <= roofIndex; k++) {
      lifts[k] = (stoneTopY(k, active, currentGap, towerKey) - towerDef.stones[k].topY) / currentGap;
    }
    applyTitlePlacement();
  }

  /** The accordion in motion: each stone's lift, 0 (resting) to 1 (a whole gap up). */
  function setLifts(newLifts, gap = null) {
    titleMode = false;
    applyTitlePlacement();
    if (gap != null) currentGap = gap;
    for (let k = 0; k <= roofIndex; k++) {
      if (newLifts && k < newLifts.length) lifts[k] = newLifts[k];
    }
  }

  setProgress(progress);

  // Per-frame animation update
  function update(dt, t, glow, pxPerUnit, mistY = -Infinity) {
    clockTime = t;
    const isReduced = reducedMotion();
    const anchorX = group.parent ? -group.parent.position.x : 0;
    const anchorY = group.parent ? -group.parent.position.y : 0;
    const anchorZ = group.parent ? -group.parent.position.z : 0;
    const atHening = Math.hypot(anchorX, anchorZ) < 5;

    if (!isHening) {
      const bp = towerDef.baseStone.position;
      const distToSelf = Math.hypot(anchorX - bp.x, anchorZ - bp.z);
      // Visible on Title (`titleMode`), on Halaman (`atHening && anchorY < 0.8`), or when camera is near this tower
      group.visible = titleMode || (atHening && anchorY < 0.8) || distToSelf < 13.5;
    }

    const capRide = !isHening && activeStone === null && platformYPos > baseY
      ? clamp(levelAtY(platformYPos, towerKey) - floorCount, 0, 1)
      : 0;

    levels.forEach((l, k) => {
      const stone = l.stone;
      const shown = l.presence;
      if (l.mesh?.material?.uniforms?.uOpacity) l.mesh.material.uniforms.uOpacity.value = shown;
      for (const m of l.far?.meshes ?? []) m.visible = shown > 0.85 && !(focus && focus.floor === k);
      if (l.far?.halos) l.far.halos.visible = shown > 0.85 && !(focus && focus.floor === k);
      if (bands[k]?.mesh) bands[k].mesh.visible = bands[k].lit > 0.01 && shown > 0.5;
      const currentLift = lifts[k] ?? 0;
      const baseTopY = stone.topY;
      const currentTopY = baseTopY + currentLift * currentGap;
      const hideForegroundHening = isHening && !atHening && (k >= 1 || anchorY > 0.8);
      const hideYoungStackFromHalaman = !isHening && atHening && !titleMode && k >= 1;
      l.group.visible = !hideForegroundHening && !hideYoungStackFromHalaman && shown > 0.01 && currentTopY + 1.6 > mistY;

      // Breathing bob & conical lean
      const { dy, tiltX, tiltZ } = breathe(k, t, isReduced, towerKey);

      // Settling reaction
      let turnDeg = 0;
      let dip = 0;
      if (settleTimes[k] != null && isReduced) settleTimes[k] = null; // no settling with reduced motion (§9)
      if (settleTimes[k] != null) {
        const since = t - settleTimes[k];
        if (since > 0 && since < 1.6) {
          const s = settle(since);
          turnDeg = s.turnDeg;
          dip = s.dip;
        } else if (since >= 1.6) {
          settleTimes[k] = null;
        }
      }

      if (k === roofIndex && capRide > 0) {
        const cx = stone.centre.x * (1 - capRide) + (-1.25) * capRide;
        const cz = stone.centre.z * (1 - capRide) + (-1.25) * capRide;
        const cy = currentTopY + 0.55 * capRide;
        l.group.position.set(cx, cy + dy - dip, cz);
      } else {
        l.group.position.set(stone.centre.x, currentTopY + dy - dip, stone.centre.z);
      }
      l.group.rotation.set(tiltX, turnDeg * DEG, tiltZ);
    });

    litTemplate.update(dt, t, glow);
    darkTemplate.update(dt, t, glow);
    if (farObjectMat) {
      farObjectMat.uniforms.uGlow.value.copy(glow);
    }

    const flicker = isReduced ? 1 : 1 + Math.sin(t * 7.3) * 0.03 + Math.sin(t * 13.1) * 0.02;
    // A halo is 1.5 world units across on a lantern of scale 1. Points are
    // sized in pixels, so the lanterns' scale (0.6 on the young towers) and the
    // tower's own (0.52 on the title) are applied here: at full size a young
    // tower's halos were wider than its 1.2 pitch and the stone above cut them
    // off square (owner, 2026-11-10).
    const haloPx = 1.5 * objectScale * group.scale.x * pxPerUnit;
    for (const l of levels) {
      const h = l.far?.halos;
      if (!h) continue;
      h.material.color.copy(glow);
      h.material.size = haloPx * flicker;
      h.material.opacity = 0.55 * clamp((l.presence - 0.85) / 0.15, 0, 1);
    }

    for (let k = 1; k <= floorCount; k++) {
      const b = bands[k];
      if (!b || !b.material) continue;
      b.lit = isReduced ? b.litTarget : damp(b.lit, b.litTarget, 1.4, dt);
      b.material.uniforms.uGlow.value.copy(glow);
      b.material.uniforms.uGlowAmt.value = b.lit * 0.6;
      if (b.mesh) b.mesh.visible = b.lit > 0.01 && levels[k].presence > 0.5;
    }

    // The platform's ring breathes in the mood's glow, as the hover tile does.
    platformLit = isReduced ? platformLitTarget : damp(platformLit, platformLitTarget, 4, dt);
    ringMaterial.uniforms.uGlow.value.copy(glow);
    ringMaterial.uniforms.uGlowAmt.value = platformLit * (isReduced ? 0.7 : 0.7 + Math.sin(t * 3) * 0.12);

    if (focus) {
      for (const item of focus.items) {
        item.object?.update(dt, t, glow);
        item.target?.update(dt, t, glow, false);
        if (item.object) item.object.group.position.y = item.rise;
      }
    }

    if (capstoneObject) {
      capstoneObject.update(dt, t, glow);
    }
  }

  function dispose() {
    clearFocus();
    disposeTemplates();
    farObjectMat?.dispose?.();
    group.traverse((o) => {
      o.geometry?.dispose?.();
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
      else o.material?.dispose?.();
    });
  }

  return {
    group,
    levels,
    bands,
    platform,
    tower: towerKey,
    towerDef,
    floorCount,
    roofIndex,
    get focus() {
      return focus;
    },
    get progress() {
      return current;
    },
    get capstoneObject() {
      return capstoneObject;
    },
    get activeStone() {
      return activeStone;
    },
    get gap() {
      return currentGap;
    },
    get lifts() {
      return lifts;
    },
    setActiveStone,
    setTitleMode,
    setLifts,
    setProgress,
    setTheme,
    setFocusFloor,
    setLevelPresence,
    setBandFold,
    setBandLit,
    setPlatformLit,
    setPlatformLevel,
    setPlatformY,
    setStair,
    triggerSettle,
    update,
    dispose,
  };
}
