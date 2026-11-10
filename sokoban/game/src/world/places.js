/**
 * @file The courtyard (Halaman) and its five places (ART-DIRECTION §13.3,
 * GAME-DESIGN §7.2): the top of the courtyard stone (stone 0 of Menara Hening)
 * on a 9 × 9 walk grid centred on the vertical axis (0, 0). The wanderer walks
 * instead of reading a menu.
 */

import * as THREE from 'three';
import { parseLevel } from '../core/level.js';
import { pastel, roles } from '../render/pastel.js';
import { mergeStatic } from '../render/merge.js';
import { cellX, cellZ } from '../render/board.js';
import { COURTYARD, courtyardCell, isWalkable, TOWERS, YOUNG_TORII_SCALE } from './stone-layout.js';
import { Pond } from './decor/ponds.js';
import {
  buildKolamKecil,
  buildRuangHariIniLantern,
  buildBaseGarden,
  baseStonePlaces,
  baseStoneLevel,
  baseStoneCellPoint,
  BENIH_BASE_PLACES,
  TUNAS_BASE_PLACES,
} from './base-stone.js';
import { getDailyRoom } from '../state/progress.js';

export {
  baseStonePlaces,
  baseStoneLevel,
  baseStoneCellPoint,
  BENIH_BASE_PLACES,
  TUNAS_BASE_PLACES,
};

const VERMILION = '#e88f78';
const DARK = '#4d4552';
const STONE = '#ece2d6';
const STONE_DARK = '#cdbfb3';
const STELE = '#e8ddd0';
const ENGRAVING = '#a8988c';

export const COURTYARD_START = { r: 6, c: 4 };

/** The tower axis is at (0, 0) — Menara Hening's floating stones share this vertical axis. */
export const TOWER_Z = 0;

/**
 * Where the caption for each place hovers in 3D world space. Read from the
 * layout's own 9 × 9 grid: PLACES is built when this module loads, before the
 * tower world has set the board to 9 × 9, so `cellX` / `cellZ` would still
 * answer for the previous board (05b: Batu Catatan's caption sat 300 px
 * below the stele at 1440 × 900).
 */
function placeTop(id) {
  const at = (r, c, y) => {
    const { x, z } = courtyardCell(r, c);
    return [x, y, z];
  };
  switch (id) {
    case 'gerbang':
      return at(5, 4, 1.8);
    case 'paviliun':
      return at(1.5, 6.5, 2.5);
    case 'batu':
      return at(2, 1, 1.45);
    case 'kolam':
      return at(6.5, 6.5, 0.6);
    case 'jalan':
      return at(5, 0, 0.55);
    case 'jembatan-benih':
      return at(0, 3, 0.6);
    case 'jembatan-tunas':
      return at(0, 5, 0.6);
    default:
      return [0, 1, 0];
  }
}

/** The five places, in key order 1–5 (GAME-DESIGN §7.2, ART-DIRECTION §13.3). */
export const PLACES = COURTYARD.places.map((p) => ({
  id: p.id,
  name: p.name,
  tile: { r: p.activation.r, c: p.activation.c },
  activationCells: p.activationCells,
  cells: p.cells,
  top: placeTop(p.id),
}));

/** The walkable grid, for core/game.js and core/path.js. */
export function courtyardLevel() {
  const placeCells = new Set();
  for (const p of COURTYARD.places) {
    for (const [r, c] of p.cells) {
      placeCells.add(`${r},${c}`);
    }
  }

  const rows = [];
  for (let r = 0; r < COURTYARD.size; r++) {
    let row = '';
    for (let c = 0; c < COURTYARD.size; c++) {
      if (r === COURTYARD_START.r && c === COURTYARD_START.c) {
        row += '@';
      } else if (!isWalkable(r, c) || placeCells.has(`${r},${c}`)) {
        row += '#';
      } else {
        row += ' ';
      }
    }
    rows.push(row);
  }
  return parseLevel(rows);
}

/**
 * The rooms' torii (gate.js), as a group standing at its own origin with its
 * passage along z: `wide` scales it across, `tall` up. Every torii around the
 * towers is this one, so they stay one family.
 */
function torii(red, dark, wide, tall) {
  const group = new THREE.Group();
  const at = (geo, mat, x, y, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x * wide, y * tall, 0);
    m.rotation.z = rz;
    group.add(m);
  };
  for (const x of [-0.4, 0.4]) {
    at(new THREE.CylinderGeometry(0.1 * wide, 0.11 * wide, 0.09 * tall, 16), dark, x, 0.045);
    at(new THREE.CylinderGeometry(0.052 * wide, 0.06 * wide, 1.06 * tall, 16), red, x, 0.53);
  }
  at(new THREE.BoxGeometry(1.0 * wide, 0.05 * tall, 0.08 * wide), red, 0, 0.82); // nuki
  at(new THREE.BoxGeometry(0.06 * wide, 0.14 * tall, 0.06 * wide), red, 0, 0.92); // gakuzuka
  at(new THREE.BoxGeometry(1.16 * wide, 0.05 * tall, 0.12 * wide), red, 0, 1.015); // shimaki
  at(new THREE.BoxGeometry(1.12 * wide, 0.07 * tall, 0.15 * wide), dark, 0, 1.07); // kasagi
  for (const sgn of [-1, 1]) at(new THREE.BoxGeometry(0.16 * wide, 0.07 * tall, 0.15 * wide), dark, sgn * 0.62, 1.09, sgn * 0.28);
  return group;
}

// Gerbang Menara: the rooms' torii at 1.2 × its size, standing on the
// recess's front lip so its passage leads onto the platform. At 1.3 tall it
// clears the underside of Lantai I above the opening (y 1.8).
function buildGerbang(parts, red, dark) {
  const gate = torii(red, dark, 1.2, 1.2);
  gate.position.set(0, 0, 1.32); // the front lip of the r 1.2 recess
  parts.add(gate);
}

function buildBatu(parts, steleMat, cap) {
  const bx = cellX(1);
  const bz = cellZ(2);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.36), cap);
  base.position.set(bx, 0.05, bz);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 0.16), steleMat);
  body.position.set(bx, 0.6, bz);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 24, 1, false, -Math.PI / 2, Math.PI), steleMat);
  head.rotation.x = -Math.PI / 2;
  head.position.set(bx, 1.1, bz);
  parts.add(base, body, head);
}

// Paviliun Taman: four posts and a hex roof like the lantern's, 2.2 wide. It
// stands under the rim of Lantai I (whose underside is near y 1.45 here), so
// it is a low garden pavilion: everything stays under 1.35.
function buildPaviliun(parts, stoneDark, stone, cap) {
  const px = cellX(6.5);
  const pz = cellZ(1.5);
  const k = 3.24;
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.06, 0.08, 6), cap);
  dais.position.set(px, 0.04, pz);
  dais.rotation.y = Math.PI / 6;
  parts.add(dais);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.84, 8), stoneDark);
    col.position.set(px + Math.cos(a) * 0.72, 0.5, pz + Math.sin(a) * 0.72);
    parts.add(col);
  }
  const roofRim = new THREE.Mesh(new THREE.CylinderGeometry(0.31 * k, 0.33 * k, 0.06, 6), stoneDark);
  roofRim.position.set(px, 0.95, pz);
  roofRim.rotation.y = Math.PI / 6;
  const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * k, 0.34 * k, 0.26, 6), stone);
  roofCap.position.set(px, 1.11, pz);
  roofCap.rotation.y = Math.PI / 6;
  const roofFinial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), stone);
  roofFinial.position.set(px, 1.28, pz);
  parts.add(roofRim, roofCap, roofFinial);
}

/** A small river stone floating free: the big stones' rounded profile, `s.size` across, its top at `s.topY`. */
function riverStone(s, cap) {
  const r = s.size / 2;
  const profile = [[0.001, -0.22], [r * 0.7, -0.2], [r, -0.08], [r * 0.96, -0.02], [r * 0.82, 0], [0.001, 0]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const step = new THREE.Mesh(new THREE.LatheGeometry(profile, 16), cap);
  step.position.set(s.x, s.topY, s.z);
  return step;
}

// Jalan Setapak: five small river stones floating free off the west rim, each
// smaller and lower than the last, the same rounded profile as the big stones.
function buildJalan(parts, cap) {
  for (const s of COURTYARD.steppingStones) parts.add(riverStone(s, cap));
}

/**
 * Jembatan Benih & Jembatan Tunas (§13.13): the same river stones as Jalan
 * Setapak, along the layout's chain (`COURTYARD.steppingStonesBenih / …Tunas`
 * in `world/stone-layout.js`), the one the wanderer walks: a continuous path
 * from the Halaman's rim down to the base stone's rim (06d fix 1, defect 2).
 */
function buildBridgeSteppingStones(baseStatic, cap) {
  for (const stones of [COURTYARD.steppingStonesBenih, COURTYARD.steppingStonesTunas]) {
    for (const s of stones) baseStatic.add(riverStone(s, cap));
  }
}

/**
 * Prasasti — the credit stele on each young tower's base stone (§13.13):
 * an upright stone like Batu Catatan but lower (0.45 × 0.8 × 0.14), with a
 * stepped plinth, semicircular crown, and two rows of serif-proportioned engravings.
 */
function buildCreditStele(parts, steleMat, cap, stoneDark, engraveMat, x, y, z, yaw) {
  const steleGroup = new THREE.Group();
  steleGroup.position.set(x, y, z);
  steleGroup.rotation.y = yaw;

  const plinthLower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.28), cap);
  plinthLower.position.set(0, 0.03, 0);
  const plinthUpper = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.2), stoneDark);
  plinthUpper.position.set(0, 0.085, 0);

  // Tablet body + rounded semicircular head = 0.45 wide × 0.80 tall × 0.14 deep above plinth
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.58, 0.14), steleMat);
  body.position.set(0, 0.4, 0);

  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.225, 0.225, 0.14, 24, 1, false, -Math.PI / 2, Math.PI),
    steleMat,
  );
  head.rotation.x = -Math.PI / 2;
  head.position.set(0, 0.69, 0);

  // Recessed face panel on the front (+z)
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.48, 0.01), stoneDark);
  panel.position.set(0, 0.43, 0.068);

  // Small carved crest medallion in the arch
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 12), engraveMat);
  crest.rotation.x = Math.PI / 2;
  crest.position.set(0, 0.73, 0.072);

  // First engraved row: Set Name · Author ("Microban · David W. Skinner")
  const titleLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.014), engraveMat);
  titleLeft.position.set(-0.095, 0.58, 0.074);
  const titleDot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.014), engraveMat);
  titleDot.position.set(-0.018, 0.58, 0.074);
  const titleRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.014), engraveMat);
  titleRight.position.set(0.075, 0.58, 0.074);

  // Second engraved row (two delicate lines for the permission subtitle)
  const subLine1 = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.022, 0.014), engraveMat);
  subLine1.position.set(0, 0.47, 0.074);
  const subLine2 = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.022, 0.014), engraveMat);
  subLine2.position.set(0, 0.39, 0.074);

  steleGroup.add(
    plinthLower,
    plinthUpper,
    body,
    head,
    panel,
    crest,
    titleLeft,
    titleDot,
    titleRight,
    subLine1,
    subLine2,
  );
  parts.add(steleGroup);
}

/**
 * The slim proportions of the young torii (§13.13, 06d fix 2, defect 3): as
 * tall as fix 1 set it (YOUNG_TORII_SCALE, the tested hat clearance does not
 * move), but pillars and beams 0.75 × the Halaman torii's thickness and the
 * kasagi overhang 0.8 ×, so it reads light on the small stone. The Halaman
 * torii is the rooms' torii (§10b.2) at 1.2 ×: pillar foot r 0.06 × 1.2 = 0.072,
 * beam thickness 0.05 × 1.2 = 0.06, kasagi overhang (0.62 + 0.08 − 0.4) × 1.2 = 0.36.
 * The pillars keep the 1.3 × passage (±0.52), so the kasagi reaches ±0.808.
 */
export const YOUNG_TORII_SLIM = {
  pillarR: 0.75 * 0.072, // 0.054
  beamT: 0.75 * 0.06, // 0.045
  overhang: 0.8 * 0.36, // 0.288
  pillarX: 0.4 * 1.3, // ±0.52, the passage as fix 1 left it
  kasagiReach: 0.4 * 1.3 + 0.8 * 0.36, // 0.808
};

// The young torii (06d fix 2, defect 3): the Halaman's gate, its parts in the
// YOUNG_TORII_SLIM proportions and YOUNG_TORII_SCALE tall, so it reads light on
// the small stone and the lintel keeps its tested clearance over the hat.
function buildBaseTorii(parts, red, dark, x, y, z, yaw = 0) {
  const k = YOUNG_TORII_SCALE;
  const s = YOUNG_TORII_SLIM;
  const gate = new THREE.Group();
  const at = (mesh, mx, my, rz = 0) => {
    mesh.position.set(mx, my, 0);
    mesh.rotation.z = rz;
    gate.add(mesh);
  };
  for (const px of [-s.pillarX, s.pillarX]) {
    at(new THREE.Mesh(new THREE.CylinderGeometry(0.75 * 0.1 * 1.2, 0.75 * 0.11 * 1.2, 0.09 * k, 12), dark), px, 0.045 * k);
    at(new THREE.Mesh(new THREE.CylinderGeometry(0.75 * 0.052 * 1.2, s.pillarR, 1.06 * k, 12), red), px, 0.53 * k);
  }
  // Nuki: its underside stays at (0.82 − 0.025) × k, the tested hat clearance.
  at(new THREE.Mesh(new THREE.BoxGeometry(2 * s.pillarX + 2 * 0.8 * 0.12, s.beamT, 0.75 * 0.08 * 1.2), red), 0, 0.82 * k);
  at(new THREE.Mesh(new THREE.BoxGeometry(0.75 * 0.06 * 1.2, 0.14 * k, 0.75 * 0.06 * 1.2), red), 0, 0.92 * k); // gakuzuka
  at(new THREE.Mesh(new THREE.BoxGeometry(2 * s.kasagiReach * (1.16 / 1.4), s.beamT, 0.75 * 0.12 * 1.2), red), 0, 1.015 * k); // shimaki
  at(new THREE.Mesh(new THREE.BoxGeometry(2 * s.kasagiReach * (1.12 / 1.4), 0.75 * 0.07 * 1.2, 0.75 * 0.15 * 1.2), dark), 0, 1.07 * k); // kasagi
  for (const sgn of [-1, 1]) {
    at(
      new THREE.Mesh(new THREE.BoxGeometry(0.75 * 0.16 * 1.2, 0.75 * 0.07 * 1.2, 0.75 * 0.15 * 1.2), dark),
      sgn * (s.kasagiReach - (0.75 * 0.16 * 1.2) / 2),
      1.09 * k,
      sgn * 0.28,
    );
  }
  gate.position.set(x, y, z);
  gate.rotation.y = yaw;
  parts.add(gate);
}

/**
 * Places on each young tower's base stone (§13.13, §13.14): the torii gate on the front
 * lip of the platform recess, the credit stele (Prasasti), Kolam kecil,
 * Ruang hari ini lantern, and the instanced garden (Kebun).
 */
function buildBaseStoneCourtyards(baseStatic, cap, stoneDark, steleMat, engraveMat, red, dark, detailsGroup) {
  // Menara Benih at (-11, -1.8, -13)
  const bb = TOWERS.benih.baseStone.position;
  buildBaseTorii(baseStatic, red, dark, bb.x, bb.y, bb.z + 1.08, 0);
  buildCreditStele(baseStatic, steleMat, cap, stoneDark, engraveMat, bb.x - 3.1, bb.y, bb.z - 0.9, Math.PI / 7);
  const benihKolam = buildKolamKecil(detailsGroup, bb.x - 2.45, bb.z + 1.0, cap, stoneDark); // left in its cell, clear of the torii from the camera
  const benihLantern = buildRuangHariIniLantern(detailsGroup, bb.x + 1.0, bb.z - 2.0, cap, stoneDark);
  const benihGarden = buildBaseGarden('benih', bb, detailsGroup);

  // Menara Tunas at (11, -1.8, -13)
  const tb = TOWERS.tunas.baseStone.position;
  buildBaseTorii(baseStatic, red, dark, tb.x, tb.y, tb.z + 1.08, 0);
  buildCreditStele(baseStatic, steleMat, cap, stoneDark, engraveMat, tb.x + 2.38, tb.y, tb.z - 0.72, Math.PI / 8);
  const tunasKolam = buildKolamKecil(detailsGroup, tb.x + 2.0, tb.z + 2.0, cap, stoneDark);
  const tunasLantern = buildRuangHariIniLantern(detailsGroup, tb.x - 1.0, tb.z - 2.0, cap, stoneDark);
  const tunasGarden = buildBaseGarden('tunas', tb, detailsGroup);

  return {
    benihKolam,
    benihLantern,
    benihGarden,
    tunasKolam,
    tunasLantern,
    tunasGarden,
  };
}

/**
 * Builds the courtyard's places into `group`.
 * @param {THREE.Group} group courtyard space (board 9 × 9, centred on the vertical axis)
 * @returns {{ pond: Pond, perches: {pos: THREE.Vector3, taken: null}[], setEngravings(n: number): void, update(dt, t): void, syncGardens(progress, animate): void, setTitleMode(isTitle: boolean): void }}
 */
export function buildCourtyard(group) {
  const parts = new THREE.Group();
  group.add(parts);

  const baseDetails = new THREE.Group();
  group.add(baseDetails);
  const baseStatic = new THREE.Group();
  baseDetails.add(baseStatic);

  const red = pastel(VERMILION);
  const dark = pastel(DARK);
  const cap = pastel(null, { roleColor: roles.cap });
  const stone = pastel(STONE);
  const stoneDark = pastel(STONE_DARK);
  const steleMat = pastel(STELE);
  const engraveMat = pastel(ENGRAVING);

  buildGerbang(parts, red, dark);
  buildBatu(parts, steleMat, cap);
  buildPaviliun(parts, stoneDark, stone, cap);
  buildJalan(parts, cap);
  buildBridgeSteppingStones(baseStatic, cap);
  const baseParts = buildBaseStoneCourtyards(baseStatic, cap, stoneDark, steleMat, engraveMat, red, dark, baseDetails);

  const courtyardMeshes = [];
  parts.traverse((o) => {
    if (o.isMesh) courtyardMeshes.push(o);
  });
  mergeStatic(parts, courtyardMeshes);

  const baseStaticMeshes = [];
  baseStatic.traverse((o) => {
    if (o.isMesh) baseStaticMeshes.push(o);
  });
  mergeStatic(baseStatic, baseStaticMeshes);

  // Engravings: one fixed pair at top, then one line per lit floor.
  const bx = cellX(1);
  const bz = cellZ(2);
  let engravings = null;

  function setEngravings(lit) {
    if (engravings) {
      group.remove(engravings);
      engravings.children.forEach((m) => m.geometry.dispose());
    }
    engravings = new THREE.Group();
    const lines = [[0.3, 0.98, 0.04], [0.16, 0.9, 0.03]];
    for (let i = 0; i < Math.min(5, lit); i++) {
      lines.push([0.34, 0.76 - i * 0.12, 0.045]);
    }
    for (const [w, y, h] of lines) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.014), engraveMat);
      m.position.set(bx, y, bz + 0.085);
      engravings.add(m);
    }
    group.add(engravings);
    mergeStatic(engravings);
  }

  setEngravings(0);

  // Kolam: pond at (6, 6)–(7, 7).
  const kolamCells = COURTYARD.places.find((p) => p.id === 'kolam').cells.map(([r, c]) => ({ r, c }));
  const pond = new Pond(kolamCells, group, { fountain: false, koi: 2, pads: 1 });

  // Perches for crows: torii, stele, pavilion roof.
  const gx = cellX(4);
  const gz = cellZ(5);
  const px = cellX(6.5);
  const pz = cellZ(1.5);
  const k = 3.24;

  const perches = [
    // The torii's upturned kasagi ends (1.2 × the room torii), the stele's
    // round head, the pavilion's finial.
    { pos: new THREE.Vector3(-0.72, 1.36, 1.32), taken: null },
    { pos: new THREE.Vector3(0.72, 1.36, 1.32), taken: null },
    { pos: new THREE.Vector3(bx, 1.36, bz), taken: null },
    { pos: new THREE.Vector3(px, 1.36, pz), taken: null },
  ];

  return {
    pond,
    perches,
    setEngravings,
    ...baseParts,
    update(dt, t) {
      pond.update(dt, t);
      baseParts.benihKolam.update(dt, t);
      baseParts.tunasKolam.update(dt, t);
      baseParts.benihGarden.update(dt);
      baseParts.tunasGarden.update(dt);
    },
    syncGardens(prog, animate = false) {
      baseParts.benihGarden.sync(prog, animate);
      baseParts.tunasGarden.sync(prog, animate);
      const benihDaily = getDailyRoom(prog, 'benih');
      baseParts.benihLantern.setLit(benihDaily != null);
      const tunasDaily = getDailyRoom(prog, 'tunas');
      baseParts.tunasLantern.setLit(tunasDaily != null);
    },
    setTitleMode(isTitle) {
      baseDetails.visible = !isTitle;
    },
  };
}
