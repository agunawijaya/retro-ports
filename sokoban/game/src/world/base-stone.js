/**
 * @file Base stones for the young towers (Menara Benih & Menara Tunas)
 * (ART-DIRECTION §13.13, §13.14, GAME-DESIGN §4.3).
 *
 * Each base stone has its own walk grid and five places (keys 1–5):
 * 1. Gerbang (torii gate at opening)
 * 2. Kolam kecil (1.5 × 1.5 pond; preferences card)
 * 3. Kebun (the garden: one moss bed per tower stone; counts card)
 * 4. Ruang hari ini (stone lantern; deterministic daily room)
 * 5. Prasasti (credit stele; Batu Catatan on tower's tab)
 * plus the Jembatan (bridge back to Halaman).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { parseLevel } from '../core/level.js';
import { pastel, roles } from '../render/pastel.js';
import { waterMaterial, pondDeep } from '../render/water.js';
import { textures } from '../render/textures.js';
import { mergeStatic } from '../render/merge.js';
import { TOWERS, normalizeTower, breathe, roomsOnStone } from './stone-layout.js';
import { getProgress, isRoomSolved, isRoomOpen, isGolden, getDailyRoom } from '../state/progress.js';
import { reducedMotion } from '../state/settings.js';
import { easeOutBack } from '../render/math.js';
import { sound } from '../audio/sound.js';

export const BASE_STONE_GRID_SIZE = 7;
const HALF = 3;

/**
 * Places on Menara Benih base stone (keys 1–5 plus bridge).
 *
 * 06d fix 3 (§13.14 row 1, §13.3):
 * - Gerbang's place cell is the torii's own cell (4, 3), its activation the
 *   cell in front of the torii (5, 3) — exactly like Gerbang Menara. (Fix 1
 *   moved the activation out to (5, 3) but left the place's cell on the
 *   platform recess (3, 3), so a tap on the torii found no place at all and
 *   the lantern (4) looked like the only way onto the elevator.)
 * - The Jembatan keeps no blocked cell: its activation is the walkable rim
 *   cell nearest the bridge's last stepping stone (local (2.82, 2.54)), and
 *   arriving over the bridge ends there (§13.3 *Bridges start at the rim*).
 * - Kolam kecil and the Prasasti are places you can walk around (§13.3):
 *   `activationCells` (filled in below) is every walkable side-neighbour.
 */
const BENIH_BASE_PLACES_RAW = [
  {
    id: 'gerbang',
    name: 'Gerbang Menara Benih',
    cells: [[4, 3]],
    activation: { r: 5, c: 3 },
  },
  {
    id: 'kolam',
    name: 'Kolam kecil',
    cells: [[4, 1]],
    activation: { r: 4, c: 2 },
    walkAround: true,
  },
  {
    id: 'kebun',
    name: 'Kebun Benih',
    cells: [[0, 2]],
    activation: { r: 1, c: 2 },
  },
  {
    id: 'ruang-hari-ini',
    name: 'Ruang hari ini',
    cells: [[1, 4]],
    activation: { r: 2, c: 4 },
  },
  {
    id: 'prasasti',
    name: 'Prasasti',
    sub: 'Microban · David W. Skinner',
    cells: [[2, 0]],
    activation: { r: 2, c: 1 },
    walkAround: true,
  },
  {
    id: 'jembatan',
    name: 'Jembatan ke Halaman',
    cells: [],
    activation: { r: 5, c: 5 },
  },
];

/**
 * Places on Menara Tunas base stone (keys 1–5 plus bridge). Same 06d fix 3
 * rules as Benih above; the bridge's last stepping stone sits at local
 * (−2.82, 2.54), so its rim cell is (5, 1).
 */
const TUNAS_BASE_PLACES_RAW = [
  {
    id: 'gerbang',
    name: 'Gerbang Menara Tunas',
    cells: [[4, 3]],
    activation: { r: 5, c: 3 },
  },
  {
    id: 'kolam',
    name: 'Kolam kecil',
    cells: [[5, 5]],
    activation: { r: 4, c: 5 },
    walkAround: true,
  },
  {
    id: 'kebun',
    name: 'Kebun Tunas',
    cells: [[0, 4]],
    activation: { r: 1, c: 4 },
  },
  {
    id: 'ruang-hari-ini',
    name: 'Ruang hari ini',
    cells: [[1, 2]],
    activation: { r: 2, c: 2 },
  },
  {
    id: 'prasasti',
    name: 'Prasasti',
    sub: 'Mas Microban · David W. Skinner',
    cells: [[2, 5]],
    activation: { r: 3, c: 5 },
    walkAround: true,
  },
  {
    id: 'jembatan',
    name: 'Jembatan ke Halaman',
    cells: [],
    activation: { r: 5, c: 1 },
  },
];

/**
 * Whether cell (r, c) of a base stone's 7 × 7 grid can be stood on, before any
 * place cells are taken out: within 3.25 of the centre, except the platform
 * recess at the centre (the rule `baseStoneLevel` builds the grid with).
 */
function baseStoneOpenCell(r, c) {
  if (r < 0 || r >= BASE_STONE_GRID_SIZE || c < 0 || c >= BASE_STONE_GRID_SIZE) return false;
  if (r === HALF && c === HALF) return false;
  return Math.hypot(c - HALF, r - HALF) <= 3.25;
}

/** Fills in every place's `activationCells` (§13.3 *Places you can walk around*). */
function computeActivationCells(places) {
  const placeCells = new Set();
  for (const p of places) for (const [r, c] of p.cells) placeCells.add(`${r},${c}`);
  for (const p of places) {
    if (!p.walkAround) {
      p.activationCells = [p.activation];
      continue;
    }
    const own = new Set(p.cells.map(([r, c]) => `${r},${c}`));
    const cells = [];
    for (const [r, c] of p.cells) {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const key = `${r + dr},${c + dc}`;
        if (own.has(key) || placeCells.has(key) || cells.some((a) => a.r === r + dr && a.c === c + dc)) continue;
        if (baseStoneOpenCell(r + dr, c + dc)) cells.push({ r: r + dr, c: c + dc });
      }
    }
    p.activationCells = cells;
  }
}

computeActivationCells(BENIH_BASE_PLACES_RAW);
computeActivationCells(TUNAS_BASE_PLACES_RAW);

export const BENIH_BASE_PLACES = deepFreeze(BENIH_BASE_PLACES_RAW);
export const TUNAS_BASE_PLACES = deepFreeze(TUNAS_BASE_PLACES_RAW);

export function baseStonePlaces(tower) {
  const t = normalizeTower(tower);
  return t === 'tunas' ? TUNAS_BASE_PLACES : BENIH_BASE_PLACES;
}

/**
 * Converts local grid cell (r, c) on a base stone to world space.
 */
export function baseStoneCellPoint(r, c, tower) {
  const t = normalizeTower(tower);
  const bp = (TOWERS[t] || TOWERS.benih).baseStone.position;
  return new THREE.Vector3(bp.x + (c - HALF), bp.y ?? 0, bp.z + (r - HALF));
}

/**
 * Generates the 7 × 7 walkable level grid for a young tower base stone.
 * Walkable: within 3.25 of the axis, except the place cells and the platform
 * recess at the centre (06d fix 1: only the centre cell — the r 1.0 recess
 * covers no other cell, and excluding the four neighbours would cut the
 * Kebun corner off from the rest of the stone).
 */
export function baseStoneLevel(tower, start = null) {
  const t = normalizeTower(tower);
  // The bridge landing: the Jembatan's rim cell (§13.3 *Bridges start at the rim*).
  const defaultStart = t === 'benih' ? { r: 5, c: 5 } : { r: 5, c: 1 };
  const st = start ?? defaultStart;
  const places = baseStonePlaces(tower);
  const placeCells = new Set();
  for (const p of places) {
    for (const [r, c] of p.cells) {
      placeCells.add(`${r},${c}`);
    }
  }

  const rows = [];
  for (let r = 0; r < BASE_STONE_GRID_SIZE; r++) {
    let row = '';
    for (let c = 0; c < BASE_STONE_GRID_SIZE; c++) {
      if (r === st.r && c === st.c) {
        row += '@';
      } else {
        const dx = c - HALF;
        const dz = r - HALF;
        const dist = Math.hypot(dx, dz);
        const isOpening = r === HALF && c === HALF;
        if (!isOpening && dist <= 3.25 && !placeCells.has(`${r},${c}`)) {
          row += ' ';
        } else {
          row += '#';
        }
      }
    }
    rows.push(row);
  }
  return parseLevel(rows);
}

/**
 * Kebun (§13.14, rewritten 2026-11-07; 06d fix 2, defect 4): one small moss
 * bed per tower stone (11 on Benih, 9 on Tunas), set in an arc along the base
 * stone's outer ring between the places, each bed holding its stone's planting
 * spots in a tight cluster (spacing about 0.13). The stone's centre and the
 * paths between the places stay bare. (The first spec laid all 155 spots in
 * one spiral over the whole stone; with many rooms solved it read as a scatter
 * of dots, not a garden.)
 */

/** A bed is a low moss patch, r 0.32 (§13.14); its centre rides the outer ring. */
export const GARDEN_BED_RADIUS = 0.32;
const GARDEN_BED_RING = 3.0;

/**
 * The planting spots of one bed: a tight hex cluster (centre, ring of six at
 * 0.13, ring of eight at 0.26), so 15 spots sit inside the bed's 0.32 and a
 * 5-spot bed (Benih's stone 11) stays a cluster too.
 */
function bedCluster(count) {
  const pts = [[0, 0]];
  for (let i = 0; i < 6 && pts.length < count; i++) {
    const a = (i / 6) * Math.PI * 2;
    pts.push([Math.sin(a) * 0.13, Math.cos(a) * 0.13]);
  }
  for (let i = 0; i < 8 && pts.length < count; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    pts.push([Math.sin(a) * 0.26, Math.cos(a) * 0.26]);
  }
  return pts;
}

/**
 * What the beds must keep clear of, in base-stone-local units (the grid's
 * centre cell at 0, 0): the places' cells and activation cells, the platform
 * recess, the place models, and the bridge's walk corridor and landing stone.
 */
function gardenExclusions(tower) {
  const m = TOWERS[tower].baseStone.position.x < 0 ? -1 : 1; // Benih builds at −x
  const squares = []; // { x, z, hx, hz }
  const circles = []; // { x, z, r }
  for (const p of baseStonePlaces(tower)) {
    for (const [r, c] of p.cells) squares.push({ x: c - HALF, z: r - HALF, hx: 0.5, hz: 0.5 });
    // Activation tiles keep only the wanderer's feet clear (06d fix 3: the
    // walk-around places have several; whole squares for all of them would
    // leave no room on the ring for the beds).
    for (const a of p.activationCells ?? [p.activation]) {
      circles.push({ x: a.c - HALF, z: a.r - HALF, r: 0.12 });
    }
  }
  // The platform recess: the stone's centre stays bare.
  circles.push({ x: 0, z: 0, r: 1.28 });
  // The torii (§13.13) and the front walk to it.
  squares.push({ x: 0, z: 1.08, hx: 1.0, hz: 0.62 });
  // The place models where they actually stand (06d fix 3: these follow the
  // build calls in world/places.js, after fix 2's art moved the places — the
  // towers are not exact mirrors of each other):
  // the Prasasti stele, the Ruang hari ini lantern, the Kolam kecil and its rim.
  if (m < 0) {
    circles.push({ x: -3.1, z: -0.9, r: 0.6 }); // Benih's stele
    squares.push({ x: -2.45, z: 1.0, hx: 0.95, hz: 0.95 }); // Benih's pond (its model sits left in the cell)
  } else {
    circles.push({ x: 2.38, z: -0.72, r: 0.6 }); // Tunas's stele
    squares.push({ x: 2.0, z: 2.0, hx: 0.95, hz: 0.95 }); // Tunas's pond
  }
  circles.push({ x: 1.0 * m, z: -2.0, r: 0.5 }); // the lantern
  // The bridge's walk corridor and its landing stone on the rim (06d fix 1).
  circles.push({ x: -0.65 * m, z: 1.85, r: 0.44 });
  circles.push({ x: -1.7 * m, z: 2.28, r: 0.5 });
  circles.push({ x: -2.82 * m, z: 2.54, r: 0.62 });
  return { squares, circles };
}

/** Whether a bed (circle of GARDEN_BED_RADIUS) centred at (x, z) stays clear of every exclusion. */
function bedIsClear(x, z, { squares, circles }) {
  for (const s of squares) {
    const d = Math.hypot(Math.max(Math.abs(x - s.x) - s.hx, 0), Math.max(Math.abs(z - s.z) - s.hz, 0));
    if (d < GARDEN_BED_RADIUS - 1e-9) return false;
  }
  for (const c of circles) {
    if (Math.hypot(x - c.x, z - c.z) < c.r + GARDEN_BED_RADIUS - 1e-9) return false;
  }
  return true;
}

/**
 * The garden's beds for one tower: one per tower stone, spread along the free
 * arcs of the outer ring, in angle order, each with its stone's spots.
 * @returns {{ stone: number, x: number, z: number, r: number, spots: { room: number, x: number, z: number }[] }[]}
 */
export function gardenBeds(tower) {
  const t = normalizeTower(tower);
  const spec = TOWERS[t];
  const stoneCount = spec.stoneCount; // 11 on Benih, 9 on Tunas
  const exclusions = gardenExclusions(t);

  // Scan the ring at 0.25° steps and keep the free arcs (circularly).
  const DEG_STEP = 0.25;
  const steps = Math.round(360 / DEG_STEP);
  const freeAt = new Array(steps);
  for (let i = 0; i < steps; i++) {
    const th = (i / steps) * Math.PI * 2;
    freeAt[i] = bedIsClear(Math.sin(th) * GARDEN_BED_RING, Math.cos(th) * GARDEN_BED_RING, exclusions);
  }
  const blocked = freeAt.findIndex((f) => !f);
  if (blocked === -1) throw new Error(`gardenBeds(${t}): the whole outer ring is free — no arc to find`);
  const rot = [...freeAt.slice(blocked + 1), ...freeAt.slice(0, blocked + 1)];
  const runs = [];
  for (let i = 0; i < steps; i++) {
    if (!rot[i]) continue;
    let len = 0;
    while (i + len < steps && rot[i + len]) len++;
    runs.push({ start: (blocked + 1 + i) % steps, len });
    i += len - 1;
  }

  // A bed spans 2·asin(0.32 / 3.0) ≈ 12.25° of the ring; that many fit per arc.
  const bedSpan = 2 * Math.asin(GARDEN_BED_RADIUS / GARDEN_BED_RING);
  const bedSteps = Math.ceil(bedSpan / ((DEG_STEP * Math.PI) / 180));
  const capacity = runs.map((r) => Math.floor((r.len + 1) / bedSteps));
  const totalCapacity = capacity.reduce((a, b) => a + b, 0);
  if (totalCapacity < stoneCount) {
    throw new Error(`gardenBeds(${t}): the free arcs hold ${totalCapacity} beds, ${stoneCount} needed`);
  }

  // Spread the beds over the arcs in proportion to their capacity (largest first).
  const counts = runs.map(() => 0);
  let remaining = stoneCount;
  runs.forEach((r, i) => {
    counts[i] = Math.min(capacity[i], Math.floor((capacity[i] / totalCapacity) * stoneCount));
    remaining -= counts[i];
  });
  const order = runs.map((_, i) => i).sort((a, b) => capacity[b] - capacity[a]);
  for (const i of order) {
    while (remaining > 0 && counts[i] < capacity[i]) {
      counts[i]++;
      remaining--;
    }
  }

  // Evenly within each arc, then in angle order: bed k belongs to stone k + 1.
  const beds = [];
  runs.forEach((run, i) => {
    for (let j = 0; j < counts[i]; j++) {
      const u = (run.start + ((j + 0.5) * (run.len + 1)) / counts[i]) % steps;
      const th = u * ((DEG_STEP * Math.PI) / 180);
      beds.push({ x: Math.sin(th) * GARDEN_BED_RING, z: Math.cos(th) * GARDEN_BED_RING, angle: th });
    }
  });
  beds.sort((a, b) => a.angle - b.angle);
  return beds.map((bed, k) => {
    const stone = k + 1;
    const rooms = roomsOnStone(t, stone);
    const cluster = bedCluster(rooms.length);
    return {
      stone,
      x: bed.x,
      z: bed.z,
      r: GARDEN_BED_RADIUS,
      spots: rooms.map((room, i) => ({ room, x: bed.x + cluster[i][0], z: bed.z + cluster[i][1] })),
    };
  });
}

/**
 * The stone whose bed wears the rim of light (§13.14): the stone of the first
 * open, unsolved room — the one the player is growing now. Null when every
 * open room is solved.
 */
export function gardenOpenStone(progress, tower) {
  const t = normalizeTower(tower);
  const spec = TOWERS[t];
  for (let stone = 1; stone <= spec.stoneCount; stone++) {
    for (const room of roomsOnStone(t, stone)) {
      if (isRoomOpen(progress, { tower: t, n: room }) && !isRoomSolved(progress, { tower: t, n: room })) {
        return stone;
      }
    }
  }
  return null;
}

/** Stamps a flat vertex colour onto a non-indexed BufferGeometry for pastel instancedColor. */
function stampVertexColor(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const col = new THREE.Color(hex);
  const vCount = g.attributes.position.count;
  const arr = new Float32Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  g.setAttribute('aColor', new THREE.BufferAttribute(arr, 3));
  return g;
}

let kolamMats = null;
function getKolamMats() {
  if (!kolamMats) {
    kolamMats = {
      deep: pastel('#3a5464'),
      rock: pastel('#9d948b'),
      moss: pastel('#73936e'),
      pad: pastel('#62946e'),
      petalOuter: pastel('#f4bfd0'),
      petalInner: pastel('#fae0e8'),
      heart: pastel('#f6d992'),
      koiBody: pastel('#eb6d4b'),
      koiBack: pastel('#fbf5ec'),
    };
  }
  return kolamMats;
}

let lanternMats = null;
function getLanternMats() {
  if (!lanternMats) {
    lanternMats = {
      foot: pastel('#e6dcd0'),
      body: pastel('#cdbfb3'),
      roof: pastel('#ece2d6'),
      core: pastel('#a99d94', { glow: '#ffb470' }),
    };
  }
  return lanternMats;
}

/**
 * Tracks base-stone furniture and garden groups per young tower so they breathe
 * (bob + conical tilt) in exact lockstep with `tower.levels[0].group`.
 */
const baseStoneFollowers = { benih: [], tunas: [] };
const rotEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const localVec = new THREE.Vector3();

function registerFollower(tower, group, basePos, dx, dz) {
  baseStoneFollowers[tower].push({ group, basePos, dx, dz });
}

function syncBaseStoneFollowers(tower, t) {
  const { dy, tiltX, tiltZ } = breathe(0, t, reducedMotion(), tower);
  rotEuler.set(tiltX, 0, tiltZ, 'XYZ');
  for (const item of baseStoneFollowers[tower]) {
    if (!item.group.parent) continue;
    localVec.set(item.dx, 0, item.dz).applyEuler(rotEuler);
    item.group.position.set(
      item.basePos.x + localVec.x,
      item.basePos.y + dy + localVec.y,
      item.basePos.z + localVec.z,
    );
    item.group.rotation.set(tiltX, 0, tiltZ);
  }
}

/**
 * Builds the 1.5 × 1.5 Kolam kecil on the base stone (§13.14, §10b.1):
 * carved stone rim around a dark basin with animated water shader, one notched
 * lily pad and multi-petal lotus flower, a mossy rim rock, and one sculpted koi
 * with wagging tail.
 */
export function buildKolamKecil(parts, x, z, capMat, darkMat) {
  const tower = x < 0 ? 'benih' : 'tunas';
  const bp = TOWERS[tower].baseStone.position;
  baseStoneFollowers[tower] = [];

  const group = new THREE.Group();
  group.position.set(x, bp.y ?? 0, z);
  registerFollower(tower, group, bp, x - bp.x, z - bp.z);
  const km = getKolamMats();

  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  // Dark recessed basin floor just above the stone surface to prevent z-fighting
  const bedGeo = new THREE.PlaneGeometry(1.30, 1.30);
  bedGeo.rotateX(-Math.PI / 2);
  const bed = new THREE.Mesh(bedGeo, km.deep);
  bed.position.set(0, 0.014, 0);
  staticGroup.add(bed);

  // Carved stone rim perimeter (1.5 × 1.5 outer footprint, 0.14 wall thickness, 0.16 height)
  const rimH = 0.15;
  const rimW = 0.14;
  const outer = 1.5;
  const half = outer / 2 - rimW / 2;

  // North & South curbs
  for (const sz of [-half, half]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(outer, rimH + 0.03, rimW), darkMat);
    wall.position.set(0, (rimH - 0.03) / 2, sz);
    staticGroup.add(wall);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(outer + 0.03, 0.035, rimW + 0.025), capMat);
    lip.position.set(0, rimH + 0.015, sz);
    staticGroup.add(lip);
  }
  // East & West curbs
  const innerSpan = outer - rimW * 2;
  for (const sx of [-half, half]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(rimW, rimH + 0.03, innerSpan), darkMat);
    wall.position.set(sx, (rimH - 0.03) / 2, 0);
    staticGroup.add(wall);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(rimW + 0.025, 0.035, innerSpan + 0.02), capMat);
    lip.position.set(sx, rimH + 0.015, 0);
    staticGroup.add(lip);
  }

  // Corner cap blocks and a mossy pond rock on the back-outer corner (§13.14 Life)
  for (const [cx, cz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.18), capMat);
    post.position.set(cx, rimH + 0.024, cz);
    staticGroup.add(post);
  }
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.135, 0), km.rock);
  rock.scale.set(1.18, 0.80, 0.96);
  rock.position.set(x < 0 ? -0.58 : 0.58, rimH + 0.052, -0.56);
  rock.rotation.set(0.2, 0.5, -0.15);
  staticGroup.add(rock);

  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.088, 7, 5), km.moss);
  moss.scale.set(1.22, 0.36, 1.02);
  moss.position.set(x < 0 ? -0.56 : 0.56, rimH + 0.112, -0.55);
  staticGroup.add(moss);

  mergeStatic(staticGroup);

  // Animated water surface inside the rim
  const waterGeo = new THREE.PlaneGeometry(1.26, 1.26);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, waterMaterial(0.58));
  water.position.set(0, 0.115, 0);
  water.renderOrder = 2;
  group.add(water);

  // Floating notched lily pad + multi-petal lotus bloom + small companion leaf
  const padGroup = new THREE.Group();
  padGroup.position.set(-0.22, 0.122, -0.18);
  const padGeo = new THREE.CircleGeometry(0.155, 18, 0.42, Math.PI * 2 - 0.42);
  padGeo.rotateX(-Math.PI / 2);
  padGroup.add(new THREE.Mesh(padGeo, km.pad));

  const subPadGeo = new THREE.CircleGeometry(0.082, 14, 0.5, Math.PI * 2 - 0.5);
  subPadGeo.rotateX(-Math.PI / 2);
  subPadGeo.rotateY(2.1);
  subPadGeo.translate(0.16, -0.001, 0.11);
  padGroup.add(new THREE.Mesh(subPadGeo, km.pad));

  const lotusParts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p1 = new THREE.ConeGeometry(0.032, 0.082, 5);
    p1.scale(1, 1, 0.54);
    p1.rotateX(0.64);
    p1.rotateY(a);
    p1.translate(Math.sin(a) * 0.032, 0.026, Math.cos(a) * 0.032);
    lotusParts.push(stampVertexColor(p1, '#f4b5c9'));

    const b = a + Math.PI / 6;
    const p2 = new THREE.ConeGeometry(0.026, 0.068, 5);
    p2.scale(1, 1, 0.54);
    p2.rotateX(0.32);
    p2.rotateY(b);
    p2.translate(Math.sin(b) * 0.018, 0.034, Math.cos(b) * 0.018);
    lotusParts.push(stampVertexColor(p2, '#fce2ea'));
  }
  const heartGeo = new THREE.SphereGeometry(0.024, 7, 5);
  heartGeo.scale(1, 0.72, 1);
  heartGeo.translate(0, 0.028, 0);
  lotusParts.push(stampVertexColor(heartGeo, '#f6d992'));

  const lotusMesh = new THREE.Mesh(
    mergeGeometries(lotusParts, false),
    pastel('#ffffff', { instancedColor: true }),
  );
  padGroup.add(lotusMesh);
  group.add(padGroup);

  // Sculpted koi with dorsal marking and wagging tail fin
  const koi = new THREE.Group();
  koi.position.set(0.22, 0.076, 0.14);
  const bodyGeo = new THREE.SphereGeometry(1, 10, 8);
  bodyGeo.scale(0.056, 0.032, 0.145);
  koi.add(new THREE.Mesh(bodyGeo, km.koiBody));

  const patchGeo = new THREE.SphereGeometry(1, 8, 6);
  patchGeo.scale(0.036, 0.018, 0.082);
  patchGeo.translate(0, 0.018, 0.014);
  koi.add(new THREE.Mesh(patchGeo, km.koiBack));

  const tailGeo = new THREE.ConeGeometry(0.062, 0.11, 4);
  tailGeo.rotateX(-Math.PI / 2);
  tailGeo.scale(0.38, 1, 1);
  const tail = new THREE.Mesh(tailGeo, km.koiBody);
  tail.position.z = -0.145;
  koi.add(tail);
  group.add(koi);

  parts.add(group);

  let phase = x < 0 ? 0.4 : 2.1;

  return {
    group,
    update(dt, t) {
      syncBaseStoneFollowers(tower, t);
      if (reducedMotion()) return;
      padGroup.rotation.y += 0.03 * dt;
      phase += 0.62 * dt;
      const rx = Math.cos(phase) * 0.29 + Math.cos(phase * 2) * 0.04;
      const rz = Math.sin(phase) * 0.27;
      const vx = -Math.sin(phase) * 0.29 - Math.sin(phase * 2) * 0.08;
      const vz = Math.cos(phase) * 0.27;
      koi.position.x = rx;
      koi.position.z = rz;
      koi.rotation.y = Math.atan2(vx, vz);
      tail.rotation.y = Math.sin(t * 7.5) * 0.26;
    },
  };
}

/**
 * Builds the small hexagonal stone lantern on a low stepped plinth for Ruang hari ini (§13.14, §7.1).
 * Lit with a warm glowing core and soft halo when a daily room is open and unsolved; unlit otherwise.
 */
export function buildRuangHariIniLantern(parts, x, z, capMat, stoneMat) {
  const tower = x < 0 ? 'benih' : 'tunas';
  const bp = TOWERS[tower].baseStone.position;

  const group = new THREE.Group();
  group.position.set(x, bp.y ?? 0, z);
  registerFollower(tower, group, bp, x - bp.x, z - bp.z);
  const lm = getLanternMats();

  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const addPart = (geo, mat, y, px = 0, pz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, y, pz);
    staticGroup.add(m);
  };

  // Stepped low stone plinth
  addPart(new THREE.BoxGeometry(0.52, 0.065, 0.52), capMat, 0.0225);
  addPart(new THREE.BoxGeometry(0.40, 0.045, 0.40), stoneMat, 0.0775);

  // Hexagonal stone lantern base, post, and fire-box platform (§7.1)
  addPart(new THREE.CylinderGeometry(0.17, 0.21, 0.055, 6), lm.foot, 0.1275);
  addPart(new THREE.CylinderGeometry(0.082, 0.098, 0.22, 6), lm.body, 0.265);
  addPart(new THREE.CylinderGeometry(0.20, 0.135, 0.05, 6), lm.foot, 0.40);

  // Four corner struts framing the open fire-box
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    addPart(
      new THREE.BoxGeometry(0.028, 0.165, 0.028),
      lm.body,
      0.505,
      Math.cos(a) * 0.118,
      Math.sin(a) * 0.118,
    );
  }

  // Hexagonal roof collar, broad pagoda eave, and lotus finial
  addPart(new THREE.CylinderGeometry(0.175, 0.195, 0.036, 6), lm.body, 0.605);
  addPart(new THREE.CylinderGeometry(0.055, 0.31, 0.135, 6), lm.roof, 0.69);
  const finialGeo = new THREE.SphereGeometry(0.046, 8, 6);
  finialGeo.scale(1, 1.35, 1);
  addPart(finialGeo, lm.body, 0.785);

  mergeStatic(staticGroup);

  // Inner fire core with independent material so Benih and Tunas can light separately
  const coreMat = lm.core.clone();
  coreMat.uniforms = THREE.UniformsUtils.clone(lm.core.uniforms);
  for (const k of Object.keys(lm.core.uniforms)) {
    if (k !== 'uColor' && k !== 'uGlow' && k !== 'uGlowAmt' && k !== 'uOpacity') {
      coreMat.uniforms[k] = lm.core.uniforms[k];
    }
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.15, 8), coreMat);
  core.position.set(0, 0.505, 0);
  group.add(core);

  // Warm additive halo sprite and subtle floor pool when lit
  const haloMat = new THREE.SpriteMaterial({
    map: textures().glow,
    color: '#ffcf8c',
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(0.95, 0.95, 1);
  halo.position.set(0, 0.51, 0);
  group.add(halo);

  const poolGeo = new THREE.PlaneGeometry(0.92, 0.92);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.MeshBasicMaterial({
    map: textures().glow,
    color: '#ffcf8c',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pool = new THREE.Mesh(poolGeo, poolMat);
  pool.position.set(0, 0.015, 0);
  group.add(pool);

  parts.add(group);

  function setLit(isLit) {
    coreMat.uniforms.uGlowAmt.value = isLit ? 0.95 : 0;
    coreMat.uniforms.uColor.value.set(isLit ? '#fff2cf' : '#9c9288');
    halo.visible = !!isLit;
    pool.visible = !!isLit;
  }
  setLit(true);

  return {
    group,
    setLit,
  };
}

/**
 * Builds the merged geometry for one planting spot base (stone collar + mossy soil + dormant bud).
 */
function createSpotGeometry(tower) {
  const parts = [];
  const ring = new THREE.CylinderGeometry(0.066, 0.074, 0.022, 6);
  ring.translate(0, 0.011, 0);
  parts.push(stampVertexColor(ring, '#d8cdc2'));

  const soil = new THREE.CylinderGeometry(0.050, 0.052, 0.026, 6);
  soil.translate(0, 0.013, 0);
  parts.push(stampVertexColor(soil, '#748a6d'));

  if (tower === 'benih') {
    // Closed dormant lotus bud on a tiny stem before the room is solved (§13.14)
    const tip = new THREE.ConeGeometry(0.022, 0.044, 5);
    tip.translate(0, 0.042, 0);
    parts.push(stampVertexColor(tip, '#d6aeb9'));
  } else {
    // Tiny pine sprout needle tip
    const tip = new THREE.ConeGeometry(0.020, 0.042, 5);
    tip.translate(0, 0.040, 0);
    parts.push(stampVertexColor(tip, '#6a908a'));
  }
  return mergeGeometries(parts, false);
}

/**
 * Builds the merged multi-part geometry for a grown plant (§13.14):
 * - Benih: short stem (h 0.12) with basal leaf and open small pale-pink lotus bloom.
 * - Tunas: tiny pine of three stacked faceted cone tiers (h 0.14) in pale green-blue.
 */
function createPlantGeometry(tower, isGoldenPlant = false) {
  const parts = [];
  if (tower === 'benih') {
    const stemCol = isGoldenPlant ? '#c89b42' : '#5b8459';
    const padCol = isGoldenPlant ? '#d8ad52' : '#6c9a69';
    const outerCol = isGoldenPlant ? '#eec468' : '#f2b4c5';
    const innerCol = isGoldenPlant ? '#fae298' : '#fce0e8';
    const heartCol = isGoldenPlant ? '#fff7d6' : '#f6d88e';

    // Short stem
    const stem = new THREE.CylinderGeometry(0.016, 0.020, 0.075, 5);
    stem.translate(0, 0.042, 0);
    parts.push(stampVertexColor(stem, stemCol));

    // Basal lotus leaf collar
    const pad = new THREE.CylinderGeometry(0.068, 0.058, 0.015, 6);
    pad.translate(0, 0.026, 0);
    parts.push(stampVertexColor(pad, padCol));

    // Outer ring of 6 open lotus petals
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.ConeGeometry(0.035, 0.088, 4);
      p.scale(1, 1, 0.54);
      p.rotateX(0.68);
      p.rotateY(a);
      p.translate(Math.sin(a) * 0.036, 0.092, Math.cos(a) * 0.036);
      parts.push(stampVertexColor(p, outerCol));
    }

    // Inner ring of 6 steeper lotus petals
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * Math.PI * 2;
      const p = new THREE.ConeGeometry(0.029, 0.078, 4);
      p.scale(1, 1, 0.54);
      p.rotateX(0.36);
      p.rotateY(a);
      p.translate(Math.sin(a) * 0.020, 0.108, Math.cos(a) * 0.020);
      parts.push(stampVertexColor(p, innerCol));
    }

    // Golden receptacle heart
    const heart = new THREE.SphereGeometry(0.026, 5, 4);
    heart.scale(1, 0.76, 1);
    heart.translate(0, 0.11, 0);
    parts.push(stampVertexColor(heart, heartCol));
  } else {
    // Tunas: tiny pine of three distinct cone tiers
    const trunkCol = isGoldenPlant ? '#b88c3e' : '#6d5848';
    const shadowCol = isGoldenPlant ? '#c89b46' : '#456761';
    const tier1Col = isGoldenPlant ? '#e5ba5c' : '#5b8680';
    const tier2Col = isGoldenPlant ? '#f2d078' : '#709e97';
    const tier3Col = isGoldenPlant ? '#fce69e' : '#88b8b0';

    const trunk = new THREE.CylinderGeometry(0.018, 0.025, 0.054, 5);
    trunk.translate(0, 0.032, 0);
    parts.push(stampVertexColor(trunk, trunkCol));

    // Tier 1 (bottom)
    const s1 = new THREE.CylinderGeometry(0.078, 0.086, 0.014, 6);
    s1.translate(0, 0.052, 0);
    parts.push(stampVertexColor(s1, shadowCol));
    const t1 = new THREE.ConeGeometry(0.092, 0.072, 6);
    t1.translate(0, 0.086, 0);
    parts.push(stampVertexColor(t1, tier1Col));

    // Tier 2 (middle)
    const s2 = new THREE.CylinderGeometry(0.060, 0.068, 0.012, 6);
    s2.translate(0, 0.104, 0);
    parts.push(stampVertexColor(s2, shadowCol));
    const t2 = new THREE.ConeGeometry(0.074, 0.065, 6);
    t2.rotateY(Math.PI / 6);
    t2.translate(0, 0.134, 0);
    parts.push(stampVertexColor(t2, tier2Col));

    // Tier 3 (top peak)
    const s3 = new THREE.CylinderGeometry(0.042, 0.048, 0.010, 6);
    s3.translate(0, 0.148, 0);
    parts.push(stampVertexColor(s3, shadowCol));
    const t3 = new THREE.ConeGeometry(0.054, 0.060, 6);
    t3.translate(0, 0.176, 0);
    parts.push(stampVertexColor(t3, tier3Col));
  }
  return mergeGeometries(parts, false);
}

/**
 * Builds the instanced garden of 155 (Benih) or 135 (Tunas) spots (§13.14).
 * Uses 4 instanced meshes (spot collars, normal grown plants, golden jejak emas plants,
 * and faint golden halos), respecting the ≤ 4 draw calls budget.
 */
export function buildBaseGarden(tower, basePos, group) {
  const t = normalizeTower(tower);
  const beds = gardenBeds(t);
  const count = t === 'benih' ? 155 : 135;
  const spots = beds.flatMap((b) => b.spots);

  const spotGeo = createSpotGeometry(t);
  const plantGeo = createPlantGeometry(t, false);
  const goldGeo = createPlantGeometry(t, true);

  const spotMat = pastel('#ffffff', { instancedColor: true });
  const plantMat = pastel('#ffffff', { instancedColor: true, glow: t === 'benih' ? '#ffd9b8' : '#bde0dc' });
  plantMat.uniforms.uGlowAmt.value = 0.08;

  // Jejak emas: mood glow mixed 60% with #f2d48a, luminous golden finish + faint halo
  const goldMat = pastel('#ffffff', { instancedColor: true, glow: '#f2d48a' });
  goldMat.uniforms.uGlowAmt.value = 0.48;

  const haloGeo = new THREE.PlaneGeometry(0.28, 0.28);
  haloGeo.rotateX(-Math.PI / 2);
  haloGeo.translate(0, 0.020, 0);
  const haloMat = new THREE.MeshBasicMaterial({
    map: textures().glow,
    color: '#f2d48a',
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // 4 instanced meshes total (≤ 4 draw calls per garden)
  const spotMesh = new THREE.InstancedMesh(spotGeo, spotMat, count);
  const plantMesh = new THREE.InstancedMesh(plantGeo, plantMat, count);
  const goldMesh = new THREE.InstancedMesh(goldGeo, goldMat, count);
  const haloMesh = new THREE.InstancedMesh(haloGeo, haloMat, count);

  const gardenBounds = new THREE.Sphere(new THREE.Vector3(0, 0.1, 0), 3.8);
  for (const m of [spotMesh, plantMesh, goldMesh, haloMesh]) {
    m.boundingSphere = gardenBounds;
    m.frustumCulled = true;
  }

  const dummy = new THREE.Object3D();

  // Place all spiral planting spot bases in local gardenGroup space (relative to basePos)
  for (let i = 0; i < count; i++) {
    const sp = spots[i];
    dummy.position.set(sp.x, 0, sp.z);
    dummy.rotation.set(0, i * 2.39996, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    spotMesh.setMatrixAt(i, dummy.matrix);
  }
  spotMesh.instanceMatrix.needsUpdate = true;
  plantMesh.count = 0;
  plantMesh.visible = false;
  goldMesh.count = 0;
  goldMesh.visible = false;
  haloMesh.count = 0;
  haloMesh.visible = false;

  // State of growth per spot
  const growth = spots.map(() => ({ currentScale: 0, targetScale: 0, animTime: 0, isGold: false, chimed: false }));

  const gardenGroup = new THREE.Group();
  gardenGroup.position.set(basePos.x, basePos.y ?? 0, basePos.z);
  registerFollower(t, gardenGroup, { x: basePos.x, y: basePos.y ?? 0, z: basePos.z }, 0, 0);
  gardenGroup.add(spotMesh, plantMesh, goldMesh, haloMesh);
  group.add(gardenGroup);

  // The moss beds (§13.14, 06d fix 2): one soft, low mound of moss per tower
  // stone, its edge rounded down into the stone, all merged into one mesh so
  // the beds cost one draw call and breathe in lockstep with the spots.
  const mound = (r) => new THREE.LatheGeometry(
    [[0.001, 0.035], [r * 0.55, 0.032], [r * 0.85, 0.022], [r, 0.006], [r * 1.04, 0]].map(([x, y]) => new THREE.Vector2(x, y)),
    18,
  );
  const bedGeos = beds.map((b) => mound(b.r).translate(b.x, 0, b.z));
  const bedMesh = new THREE.Mesh(mergeGeometries(bedGeos, false), getKolamMats().moss);
  gardenGroup.add(bedMesh);

  // The open stone's bed wears a faint rim of light (§13.14), like a solved
  // floor's rim: a thin ring in the mood glow, moved by sync().
  const rimMat = pastel('#ffe2b8', { glow: '#ffd9a0' });
  rimMat.uniforms.uGlowAmt.value = 0.6;
  const rimMesh = new THREE.Mesh(
    new THREE.TorusGeometry(GARDEN_BED_RADIUS + 0.02, 0.018, 8, 40).rotateX(Math.PI / 2),
    rimMat,
  );
  rimMesh.position.y = 0.022;
  rimMesh.visible = false;
  gardenGroup.add(rimMesh);

  let animating = false;

  function setInstanceMatrices() {
    let nPlant = 0;
    let nGold = 0;
    for (let i = 0; i < count; i++) {
      const sp = spots[i];
      const g = growth[i];
      const s = g.currentScale;

      if (s > 0.001) {
        dummy.position.set(sp.x, 0, sp.z);
        dummy.rotation.set(0, i * 2.39996, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();

        if (g.isGold) {
          goldMesh.setMatrixAt(nGold, dummy.matrix);
          haloMesh.setMatrixAt(nGold, dummy.matrix);
          nGold++;
        } else {
          plantMesh.setMatrixAt(nPlant, dummy.matrix);
          nPlant++;
        }
      }
    }
    plantMesh.count = nPlant;
    plantMesh.visible = nPlant > 0;
    goldMesh.count = nGold;
    goldMesh.visible = nGold > 0;
    haloMesh.count = nGold;
    haloMesh.visible = nGold > 0;
    if (nPlant > 0) plantMesh.instanceMatrix.needsUpdate = true;
    if (nGold > 0) {
      goldMesh.instanceMatrix.needsUpdate = true;
      haloMesh.instanceMatrix.needsUpdate = true;
    }
  }

  function sync(progress, animate = false) {
    let hasNewToAnimate = false;
    let newGrowCount = 0;
    let upgradedToGold = false;

    for (let i = 0; i < count; i++) {
      const roomNum = spots[i].room;
      const solved = isRoomSolved(progress, { tower: t, n: roomNum });
      const gold = isGolden(progress, { tower: t, n: roomNum });
      const g = growth[i];
      const wasGold = g.isGold;
      g.isGold = gold;

      if (solved) {
        if (animate && g.currentScale === 0 && !reducedMotion()) {
          g.targetScale = 1;
          g.animTime = -newGrowCount * 0.06; // stagger 60ms across newly grown plants
          g.chimed = false;
          newGrowCount++;
          hasNewToAnimate = true;
        } else {
          if (animate && gold && !wasGold && g.currentScale > 0) {
            upgradedToGold = true;
          }
          g.currentScale = 1;
          g.targetScale = 1;
        }
      } else {
        g.currentScale = 0;
        g.targetScale = 0;
      }
    }
    if (upgradedToGold) {
      sound.chime(587.33, 0.05, 0.11);
    }
    // The open stone's bed wears the rim of light (§13.14).
    const openStone = gardenOpenStone(progress, t);
    rimMesh.visible = openStone != null;
    if (openStone != null) {
      const bed = beds[openStone - 1];
      rimMesh.position.set(bed.x, 0.022, bed.z);
    }
    animating = hasNewToAnimate;
    setInstanceMatrices();
  }

  const PLUCK_NOTES = [293.66, 329.63, 392.0, 440.0, 523.25];

  function update(dt) {
    if (!animating) return;
    let anyActive = false;
    for (let i = 0; i < count; i++) {
      const g = growth[i];
      if (g.targetScale > 0 && g.currentScale < 1) {
        g.animTime += dt;
        if (g.animTime > 0) {
          if (!g.chimed) {
            g.chimed = true;
            sound.chime(PLUCK_NOTES[i % PLUCK_NOTES.length], 0, g.isGold ? 0.1 : 0.06);
          }
          const u = Math.min(1, g.animTime / 0.5);
          g.currentScale = Math.max(0.002, easeOutBack(u));
          if (u < 1) anyActive = true;
          else g.currentScale = 1;
        } else {
          anyActive = true;
        }
      }
    }
    setInstanceMatrices();
    if (!anyActive) animating = false;
  }

  return {
    group: gardenGroup,
    spots,
    sync,
    update,
  };
}

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    for (const v of Object.values(obj)) deepFreeze(v);
    Object.freeze(obj);
  }
  return obj;
}
