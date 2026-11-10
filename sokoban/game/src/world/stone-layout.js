/**
 * @file The numbers and the pure math of Menara Hening and the young towers
 * (Menara Benih, Menara Tunas) — cairns of floating stones (ART-DIRECTION
 * §13.2–§13.5, §13.12, §13.13). Rendering and screens import this module so the
 * stone profiles, the niches, the courtyard, the bridges and the ride cannot drift apart.
 *
 * Angles. Spec angles are degrees measured from the default camera's front,
 * turning the way `view.azimuth` increases. A spec angle φ is the world
 * direction (sin α, cos α) with α = π/4 + φ·π/180. So the camera at azimuth α
 * faces whatever stands at spec angle φ on a rim: φ = 0 is the near edge at
 * the default camera, φ = 180 the far edge, and nicheAzimuth(i) is the orbit
 * step that brings niche i to the front.
 *
 * Units. World distances are the game's tiles. `breathe` returns radians for
 * its two rotations; `settle` returns degrees for its turn and world units for
 * its dip. A niche's `angle` follows nicheAngle (degrees); everything called
 * `azimuth` is radians.
 */

import { clamp, easeInOutSine } from '../render/math.js';

const DEG = Math.PI / 180;
const DEFAULT_AZIMUTH = Math.PI / 4;

/** Vertical distance between one stone's top and the next in Menara Hening (ART-DIRECTION §13.2). */
export const AXIS_STEP = 2.4;

/**
 * The accordion (§13.2): every stone above the active one is lifted by GAP, so
 * one tall opening of sky stands over the stone the player walks on. 6.4, not
 * the spec's starting 4.6: at the rooms' camera Lantai I's underside must clear
 * the courtyard's far rim and the stele's head (with a crow on it), which needs
 * at least 6.0; see NOTES → Accordion.
 */
export const GAP = 6.4;

/**
 * Portrait phones fit the stone's width, so a world unit is about a third as
 * tall on screen: the opening must be taller for the stone above to stay at
 * the top edge while the active stone sits near the middle of the screen.
 */
export const GAP_PORTRAIT = 16.5;

/**
 * How much less the capstone opens above Lantai V. It stands 2.3 behind the
 * axis and is small, so from the rooms' camera its underside shows 2.8 higher
 * than a floor stone's would at the same height; lifted this much less, it
 * sits at the top of Lantai V's screen where every other stone above sits
 * (NOTES → Accordion).
 */
export const CAPSTONE_DROP = 2.8;

/**
 * Normalizes tower name to canonical key ('hening' | 'benih' | 'tunas').
 * Defaults to 'hening' when missing or unknown.
 */
export function normalizeTower(tower) {
  if (!tower || typeof tower !== 'string') return 'hening';
  const t = tower.trim().toLowerCase();
  if (t === 'benih' || t === 'microban' || t === 'menara benih') return 'benih';
  if (t === 'tunas' || t === 'mas-microban' || t === 'mas_microban' || t === 'mas microban' || t === 'menara tunas') return 'tunas';
  return 'hening';
}

/**
 * Stone `k`'s lift, as a fraction of `gap`, while stone `active` is the one
 * walked on (0 the courtyard/base stone, 1..N a floor, capstone or null the even stack).
 */
function restingLift(k, active, gap, tower = 'hening') {
  if (active == null || k <= active) return 0;
  const t = normalizeTower(tower);
  if (t === 'hening') {
    if (k === 6 && active === 5) return 1 - CAPSTONE_DROP / gap;
    return 1;
  }
  const spec = TOWERS[t];
  const capstoneIdx = spec.totalStones - 1;
  const topFloorIdx = spec.stoneCount;
  if (k === capstoneIdx && active === topFloorIdx) {
    return 1 - (spec.capstoneDrop ?? 1.4) / gap;
  }
  return 1;
}

/**
 * Height of stone `index` given which stone is `active` (§13.2, §13.13). Reads
 * the stone's own resting top from its table — the young towers' pitch is not
 * uniform: their base stone sits 1.8 below the Halaman, a 2.4 pitch up to the
 * first floor stone, then 1.2 between floors (06d fix 3).
 */
export function stoneTopY(index, active, gap = GAP, tower = 'hening') {
  const t = normalizeTower(tower);
  return floorStone(index, t).topY + gap * restingLift(index, active, gap, t);
}

/**
 * The world height of a (possibly fractional) level of `tower`: level 0 is the
 * courtyard/base stone's top, 1 the first floor stone's, and so on, easing
 * along the stones' own resting tops between them.
 */
export function stoneLevelY(level, tower = 'hening') {
  const t = normalizeTower(tower);
  const stones = (TOWERS[t] ?? TOWERS.hening).stones;
  const L = clamp(level, 0, stones.length - 1);
  const below = Math.floor(L);
  const frac = L - below;
  const a = stones[below].topY;
  const b = stones[Math.min(below + 1, stones.length - 1)].topY;
  return a + (b - a) * frac;
}

/** The inverse of stoneLevelY: which (fractional) level world height `y` is at rest. */
export function levelAtY(y, tower = 'hening') {
  const t = normalizeTower(tower);
  const stones = (TOWERS[t] ?? TOWERS.hening).stones;
  if (y <= stones[0].topY) return 0;
  for (let k = 1; k < stones.length; k++) {
    if (y <= stones[k].topY) {
      const span = stones[k].topY - stones[k - 1].topY;
      return k - 1 + (span > 0 ? (y - stones[k - 1].topY) / span : 0);
    }
  }
  return stones.length - 1;
}

/** The courtyard stone's shallow seat for the platform (r, depth). */
const RECESS = { r: 1.2, depth: 0.15 };
const YOUNG_RECESS = { r: 1.0, depth: 0.12 };

/** Profile of every non-capstone: flat top down to the rounded underside. */
const PROFILE_THICKNESS = 1.0;
/** The capstone is the same profile without an opening, and slimmer. */
const CAPSTONE_THICKNESS = 0.7;

/** One stone: its place in the stack, its numbers, and where its centre lies. */
function makeStone(spec) {
  const dir = specDirection(spec.offsetAngleDeg);
  return {
    ...spec,
    recess: spec.recess ?? null,
    centre: { x: dir.x * spec.offset, z: dir.z * spec.offset },
  };
}

/**
 * Seven stones, bottom to top: index 0 the courtyard, 1–5 Lantai I–V, 6 the
 * capstone. Radii, openings, tops and offsets are copied from §13.2.
 */
export const STONES = deepFreeze([
  makeStone({
    index: 0, name: 'Halaman', R: 5.0, opening: 0, recess: RECESS,
    topY: 0, thickness: PROFILE_THICKNESS, offset: 0, offsetAngleDeg: 0, breathScale: 1,
  }),
  makeStone({
    index: 1, name: 'Lantai I', R: 4.4, opening: 1.45,
    topY: 2.4, thickness: PROFILE_THICKNESS, offset: 0.42, offsetAngleDeg: 0, breathScale: 1,
  }),
  makeStone({
    index: 2, name: 'Lantai II', R: 4.0, opening: 1.45,
    topY: 4.8, thickness: PROFILE_THICKNESS, offset: 0.42, offsetAngleDeg: 36, breathScale: 1,
  }),
  makeStone({
    index: 3, name: 'Lantai III', R: 3.6, opening: 1.45,
    topY: 7.2, thickness: PROFILE_THICKNESS, offset: 0.42, offsetAngleDeg: 72, breathScale: 1,
  }),
  makeStone({
    index: 4, name: 'Lantai IV', R: 3.2, opening: 1.45,
    topY: 9.6, thickness: PROFILE_THICKNESS, offset: 0.42, offsetAngleDeg: 108, breathScale: 1,
  }),
  makeStone({
    index: 5, name: 'Lantai V', R: 2.8, opening: 1.3,
    topY: 12.0, thickness: PROFILE_THICKNESS, offset: 0.3, offsetAngleDeg: 144, breathScale: 1,
  }),
  makeStone({
    index: 6, name: 'Capstone', R: 1.4, opening: 0,
    topY: 14.4, thickness: CAPSTONE_THICKNESS, offset: 2.3, offsetAngleDeg: 180, breathScale: 0.5,
  }),
]);

/**
 * Menara Benih stones: 11 floor stones (10 x 15 rooms, 1 x 5 = 155 rooms, morning moods).
 * Outer radius 3.6 at bottom stone, 0.10 less per stone (top floor 11 is 2.60).
 * Axis step 1.2 top to top between floor stones. Opening 1.3.
 * Base stone top at y -1.8 (06d fix 3, §13.13 Resting pitch: 1.8 below the
 * Halaman, so the ride from the base stone to the first floor is one pitch of
 * 2.4 and 1.95 of headroom under the first floor stone — the torii no longer
 * pierces it seen from the Halaman). The floor stones and the capstone keep
 * their heights (first floor top y 0.6, capstone 13.8), so the floor tops below
 * are NOT baseY + k * 1.2: they read -0.6 + k * 1.2.
 * Floor stones 0.45 thick at the rim (06d fix 2, §13.13: at pitch 1.2 that leaves
 * 0.75 of sky between stones, so the resting stack reads as floating stones, not
 * a solid column); the base stone stays 0.6, the capstone 0.45.
 * Every stone's offset is 0 (06d fix 1, owner): the young towers stand straight on
 * their axis, one clean cone narrowing evenly, not a leaning column.
 */
const BENIH_STONES = deepFreeze([
  makeStone({
    index: 0, name: 'Batu Dasar Benih', R: 3.8, opening: 0, recess: YOUNG_RECESS,
    topY: -1.8, thickness: 0.6, offset: 0, offsetAngleDeg: 0, breathScale: 1,
  }),
  ...Array.from({ length: 11 }, (_, i) => {
    const k = i + 1;
    const r = +(3.6 - (k - 1) * 0.1).toFixed(4);
    return makeStone({
      index: k,
      name: `Batu ${String(k).padStart(2, '0')}`,
      R: r,
      opening: 1.3,
      topY: +(-0.6 + k * 1.2).toFixed(4),
      thickness: 0.45,
      offset: 0,
      offsetAngleDeg: 0,
      breathScale: 1,
    });
  }),
  makeStone({
    index: 12, name: 'Puncak Benih', R: 1.2, opening: 0,
    topY: 13.8, thickness: 0.45, offset: 0, offsetAngleDeg: 0, breathScale: 0.5,
  }),
]);

/**
 * Menara Tunas stones: 9 floor stones (9 x 15 rooms = 135 rooms, evening moods).
 * Outer radius 3.6 at bottom stone, 0.125 less per stone (top floor 9 is 2.60).
 * Axis step 1.2 top to top between floor stones. Opening 1.3.
 * Base stone top at y -1.8 (06d fix 3, see Menara Benih above); the floor
 * stones keep their heights (first floor top y 0.6), the capstone 11.4.
 * Floor stones 0.45 thick at the rim (06d fix 2, see Menara Benih above); the base
 * stone stays 0.6, the capstone 0.45.
 * Every stone's offset is 0 (06d fix 1, owner): the young towers stand straight on
 * their axis, one clean cone narrowing evenly, not a leaning column.
 */
const TUNAS_STONES = deepFreeze([
  makeStone({
    index: 0, name: 'Batu Dasar Tunas', R: 3.8, opening: 0, recess: YOUNG_RECESS,
    topY: -1.8, thickness: 0.6, offset: 0, offsetAngleDeg: 0, breathScale: 1,
  }),
  ...Array.from({ length: 9 }, (_, i) => {
    const k = i + 1;
    const r = +(3.6 - (k - 1) * 0.125).toFixed(4);
    return makeStone({
      index: k,
      name: `Batu ${String(k).padStart(2, '0')}`,
      R: r,
      opening: 1.3,
      topY: +(-0.6 + k * 1.2).toFixed(4),
      thickness: 0.45,
      offset: 0,
      offsetAngleDeg: 0,
      breathScale: 1,
    });
  }),
  makeStone({
    index: 10, name: 'Puncak Tunas', R: 1.2, opening: 0,
    topY: 11.4, thickness: 0.45, offset: 0, offsetAngleDeg: 0, breathScale: 0.5,
  }),
]);

/**
 * The TOWERS table parameterising all three towers (ART-DIRECTION §13.13, §13.2).
 */
export const TOWERS = deepFreeze({
  hening: {
    id: 'hening',
    name: 'Menara Hening',
    stoneCount: 5,
    totalStones: 7,
    axisStep: 2.4,
    gap: 6.4,
    gapPortrait: 16.5,
    capstoneDrop: 2.8,
    objectScale: 1.0,
    nicheCount: () => 10,
    nicheAngleStep: 36,
    nicheRadii: { targetInset: 0.45, objectInset: 0.9, backInset: 1.3 },
    moodRange: [0, 3],
    baseStone: {
      R: 5.0,
      position: { x: 0, y: 0, z: 0 },
    },
    creditLines: null,
    stones: STONES,
  },
  benih: {
    id: 'benih',
    name: 'Menara Benih',
    subtitle: 'Microban · David W. Skinner',
    stoneCount: 11,
    totalStones: 13,
    axisStep: 1.2,
    gap: 7.2,
    gapPortrait: 15.4,
    capstoneDrop: 1.4,
    objectScale: 0.6,
    nicheCount: (floor) => (floor === 11 ? 5 : 15),
    nicheAngleStep: 24,
    nicheRadii: { targetInset: 0.35, objectInset: 0.7, backInset: 1.0 },
    moodRange: [0, 1.5], // morning: Fajar -> Siang across rooms
    baseStone: {
      R: 3.8,
      position: { x: -11.0, y: -1.8, z: -13.0 }, // behind Halaman, back-left, 1.8 below it (06d fix 3)
    },
    creditLines: [
      'Microban · David W. Skinner',
      'dari karya beliau, dengan izin untuk dibagikan',
    ],
    stones: BENIH_STONES,
  },
  tunas: {
    id: 'tunas',
    name: 'Menara Tunas',
    subtitle: 'Mas Microban · David W. Skinner',
    stoneCount: 9,
    totalStones: 11,
    axisStep: 1.2,
    gap: 7.2,
    gapPortrait: 15.4,
    capstoneDrop: 1.4,
    objectScale: 0.6,
    nicheCount: () => 15,
    nicheAngleStep: 24,
    nicheRadii: { targetInset: 0.35, objectInset: 0.7, backInset: 1.0 },
    moodRange: [2, 3], // evening: Senja -> Malam
    baseStone: {
      R: 3.8,
      position: { x: 11.0, y: -1.8, z: -13.0 }, // behind Halaman, back-right, 1.8 below it (06d fix 3)
    },
    creditLines: [
      'Mas Microban · David W. Skinner',
      'dari karya beliau, dengan izin untuk dibagikan',
    ],
    stones: TUNAS_STONES,
  },
});

/** One floor stone by its number and tower. */
export function floorStone(floor, tower = 'hening') {
  const t = normalizeTower(tower);
  const stoneList = TOWERS[t]?.stones ?? STONES;
  const stone = stoneList[floor];
  if (!stone) throw new RangeError(`No tower stone at index ${floor} for tower ${t}`);
  return stone;
}

// --- breathing -----------------------------------------------------------------

const BREATH_PERIOD = 8; // seconds for one full bob
const BREATH_BOB = 0.025; // ± world units
const BREATH_TILT = 0.4 * DEG; // ± radians in each axis
const BREATH_PHASE = 0.7; // seconds of delay per stone
/** The breathing lean is halved on the young towers (06d fix 1, owner): the bob
 *  stays, but the silhouette of the straight cone never wobbles. */
const YOUNG_TILT_SCALE = 0.5;

/**
 * The stone's float at time `t`: a vertical bob and a slow conical lean.
 * @returns {{ dy: number, tiltX: number, tiltZ: number }} rotations in radians
 */
export function breathe(index, t, reducedMotion = false, tower = 'hening') {
  const tt = normalizeTower(tower);
  const scale = floorStone(index, tt).breathScale;
  if (reducedMotion) return { dy: 0, tiltX: 0, tiltZ: 0 };
  const lean = tt === 'hening' ? 1 : YOUNG_TILT_SCALE;
  const omega = (Math.PI * 2) / BREATH_PERIOD;
  const wave = omega * (t + BREATH_PHASE * index);
  return {
    dy: BREATH_BOB * scale * Math.sin(wave),
    tiltX: BREATH_TILT * scale * lean * Math.sin(wave),
    tiltZ: BREATH_TILT * scale * lean * Math.cos(wave),
  };
}

// --- settling ------------------------------------------------------------------

const SETTLE_SECONDS = 1.6;
const SETTLE_TURN = 4; // degrees about the axis
const SETTLE_DIP = 0.03; // world units
const SETTLE_PEAK = 0.6100285088526917;

/**
 * How a stone reacts to the platform passing it `sinceS` seconds ago.
 * @returns {{ turnDeg: number, dip: number }}
 */
export function settle(sinceS) {
  if (!(sinceS > 0 && sinceS < SETTLE_SECONDS)) return { turnDeg: 0, dip: 0 };
  const u = sinceS / SETTLE_SECONDS;
  const pulse = (Math.sin(Math.PI * 2 * u) * (1 - u) * (1 - u)) / SETTLE_PEAK;
  return { turnDeg: SETTLE_TURN * pulse, dip: SETTLE_DIP * pulse };
}

// --- niches --------------------------------------------------------------------

/** Ten niches per floor stone in Menara Hening, 15 in young towers (except Benih stone 11). */
export const NICHE_COUNT = 10;
const NICHE_STEP = 360 / NICHE_COUNT;

export function nicheCount(floor, tower = 'hening') {
  const t = normalizeTower(tower);
  return TOWERS[t]?.nicheCount(floor) ?? 10;
}

/** Spec angle of niche i in degrees. */
export function nicheAngle(i, tower = 'hening') {
  const t = normalizeTower(tower);
  const step = TOWERS[t]?.nicheAngleStep ?? NICHE_STEP;
  return step * i;
}

/** The camera azimuth (radians) that faces niche i. */
export function nicheAzimuth(i, tower = 'hening') {
  return DEFAULT_AZIMUTH + nicheAngle(i, tower) * DEG;
}

/** How far inside the stone's rim each part of a niche sits (Hening defaults). */
const TARGET_INSET = 0.45;
const OBJECT_INSET = 0.9;
const BACK_INSET = 1.3;

/**
 * One niche on floor `floor` of `tower`: target, object and back stone.
 */
export function niche(floor, i, tower = 'hening') {
  const t = normalizeTower(tower);
  const stone = floorStone(floor, t);
  if (!stone.opening) throw new RangeError(`Floor ${floor} of ${t} has no niches`);
  const angle = nicheAngle(i, t);
  const insets = TOWERS[t]?.nicheRadii ?? { targetInset: TARGET_INSET, objectInset: OBJECT_INSET, backInset: BACK_INSET };
  return {
    target: atSpec(stone.centre, stone.R - insets.targetInset, angle),
    object: atSpec(stone.centre, stone.R - insets.objectInset, angle),
    back: atSpec(stone.centre, stone.R - insets.backInset, angle),
    angle,
    azimuth: nicheAzimuth(i, t),
  };
}

/** The centreline of the low rim caps: half of the 0.25-wide flat top ledge. */
const RIM_CAP_INSET = 0.125;

/** Finial positions on floor `floor`. */
export function finials(floor, tower = 'hening') {
  const t = normalizeTower(tower);
  const stone = floorStone(floor, t);
  if (!stone.opening) throw new RangeError(`Floor ${floor} of ${t} has no finials`);
  const count = nicheCount(floor, t);
  const step = 360 / count;
  return Array.from({ length: count }, (_, i) => {
    const angle = step / 2 + step * i;
    return { ...atSpec(stone.centre, stone.R - RIM_CAP_INSET, angle), angle };
  });
}

// --- the courtyard -------------------------------------------------------------

/**
 * The courtyard's places (ART-DIRECTION §13.3, §13.13) and stepping stones.
 * Keys 1–5: Gerbang, Paviliun, Batu, Kolam, Jalan.
 * Keys 6–7: Jembatan Benih, Jembatan Tunas on the back rim.
 *
 * Two owner rules (2026-11-08, §13.3):
 * - *Bridges start at the rim*: a bridge's activation tile is the walkable rim
 *   cell nearest its first stepping stone, and arriving over a bridge ends on
 *   that same cell. Bridges have no `cells` — nothing stands on the plate for
 *   them, so their rim cell stays walkable. (Was: the rim cell was the place's
 *   blocked cell and the wanderer stood one tile in from the edge.)
 * - *Places you can walk around*: Kolam and Batu Catatan have no single front
 *   tile (`walkAround`): every walkable side-neighbour of the place's cells is
 *   an activation tile (`activationCells`, filled in below once `isWalkable`
 *   exists); `activation` stays the canonical one.
 */
const COURTYARD_RAW = {
  size: 9,
  places: [
    {
      id: 'gerbang', name: 'Gerbang Menara',
      cells: [[5, 4]], activation: { r: 6, c: 4 },
    },
    {
      id: 'paviliun', name: 'Paviliun Taman',
      cells: [[1, 6], [1, 7], [2, 6], [2, 7]], activation: { r: 3, c: 6 },
    },
    {
      id: 'batu', name: 'Batu Catatan',
      cells: [[2, 1]], activation: { r: 3, c: 1 }, walkAround: true,
    },
    {
      id: 'kolam', name: 'Kolam',
      cells: [[6, 6], [6, 7], [7, 6], [7, 7]], activation: { r: 5, c: 6 }, walkAround: true,
    },
    {
      id: 'jalan', name: 'Jalan Setapak',
      cells: [], activation: { r: 5, c: 0 },
    },
    {
      id: 'jembatan-benih', name: 'Jembatan Benih',
      cells: [], activation: { r: 0, c: 3 },
    },
    {
      id: 'jembatan-tunas', name: 'Jembatan Tunas',
      cells: [], activation: { r: 0, c: 5 },
    },
  ],
  // Five free-floating stones stepping down and away from the west rim at (5, 0).
  steppingStones: Array.from({ length: 5 }, (_, i) => ({
    x: -5.65 - i * 0.82,
    z: 1 + (i % 2 === 0 ? -0.04 : 0.04),
    topY: -0.28 - i * 0.34,
    size: 0.64 - i * 0.08,
  })),
  // Seven free-floating stepping stones from the Halaman's back rim at (0, 3) to
  // Menara Benih's base-stone rim: one continuous chain (06d fix 1), the first
  // stone against the Halaman's rim, the last against the base stone's rim,
  // descending the 1.8 the base stone sits below the Halaman (06d fix 3).
  steppingStonesBenih: bridgeStones({ r: 0, c: 3 }, 'benih'),
  // The same from the Halaman's back rim at (0, 5) to Menara Tunas's base stone.
  steppingStonesTunas: bridgeStones({ r: 0, c: 5 }, 'tunas'),
};

/**
 * One bridge (§13.13, 06d fix 1): seven stones laid evenly from the point where
 * the path out of cell `fromCell` meets the Halaman's rim to where it meets the
 * young tower's base-stone rim. The stones are wide enough (⌀ 1.0) that no
 * edge-to-edge gap is wider than Jalan Setapak's widest, so the path reads as
 * one continuous line of stones across the sky.
 */
function bridgeStones(fromCell, toTower) {
  const bp = TOWERS[toTower].baseStone.position;
  const s = { x: fromCell.c - 4, z: fromCell.r - 4 }; // the departure cell's centre
  const dx = bp.x - s.x;
  const dz = bp.z - s.z;
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  // Where the path out of the departure cell crosses the Halaman's rim (R 5.0).
  const along = s.x * ux + s.z * uz;
  const uRim = -along + Math.sqrt(along * along - (s.x * s.x + s.z * s.z - STONES[0].R * STONES[0].R));
  const ax = s.x + ux * uRim;
  const az = s.z + uz * uRim;
  // Where it meets the base stone's rim.
  const bx = bp.x - ux * TOWERS[toTower].baseStone.R;
  const bz = bp.z - uz * TOWERS[toTower].baseStone.R;
  const drop = bp.y ?? 0; // the Halaman's top is y 0
  return Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return {
      x: +(ax + (bx - ax) * t).toFixed(4),
      z: +(az + (bz - az) * t).toFixed(4),
      topY: +(drop * t).toFixed(4),
      size: 1.0,
    };
  });
}

const HALF = (COURTYARD_RAW.size - 1) / 2; // a 9 × 9 board centred on the axis
const WALK_RADIUS = 4.2;

/** A courtyard cell in world space: the board convention for a 9 × 9 board. */
export function courtyardCell(r, c) {
  return { x: c - HALF, z: r - HALF };
}

/** The platform's seat: the centre cell and its four neighbours, in grid steps. */
const OPENING_CELLS = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];

/**
 * Whether the wanderer may stand on cell (r, c): inside the 9 × 9 grid, its
 * centre within 4.2 of the axis, and not one of the opening's five cells.
 */
export function isWalkable(r, c) {
  if (r < 0 || r >= COURTYARD_RAW.size || c < 0 || c >= COURTYARD_RAW.size) return false;
  if (OPENING_CELLS.some(([dr, dc]) => r - HALF === dr && c - HALF === dc)) return false;
  const { x, z } = courtyardCell(r, c);
  return x * x + z * z <= WALK_RADIUS * WALK_RADIUS;
}

// The walk-around places' activation tiles: every walkable side-neighbour of
// the place's cells (§13.3 *Places you can walk around*). Every other place
// keeps its one activation tile. Runs here because it needs `isWalkable`.
for (const p of COURTYARD_RAW.places) {
  const own = new Set(p.cells.map(([r, c]) => `${r},${c}`));
  const around = [];
  for (const [r, c] of p.cells) {
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      if (!own.has(`${r + dr},${c + dc}`) && !around.some(([ar, ac]) => ar === r + dr && ac === c + dc)) {
        around.push([r + dr, c + dc]);
      }
    }
  }
  p.activationCells = p.walkAround
    ? around.filter(([r, c]) => isWalkable(r, c)).map(([r, c]) => ({ r, c }))
    : [p.activation];
}

export const COURTYARD = deepFreeze(COURTYARD_RAW);

// --- the young towers' torii ---------------------------------------------------

/** Top of the wanderer's caping hat in world units (ART-DIRECTION §8.1: head
 *  pivot 0.73 + hat knob at 0.148 + its r 0.02, drawn at WANDERER_SCALE 1.4). */
export const WANDERER_HAT_TOP = (0.73 + 0.148 + 0.02) * 1.4;

/**
 * The young towers' torii on the base stones (§13.13, §13.14), at 1.8 × the
 * rooms' torii (06d fix 1, owner: under the old 0.96 × gate the wanderer's hat
 * was cut off). The Halaman's torii (1.2 ×, 1.31 tall) is the model; a young
 * torii may be slimmer, but never lower than the wanderer, and its lintel
 * clears the hat by at least 0.15.
 */
export const YOUNG_TORII_SCALE = 1.8;
/** Underside of the nuki, the lowest beam over the passage: (0.82 − 0.025) × scale. */
export const YOUNG_TORII_LINTEL_UNDER = (0.82 - 0.025) * YOUNG_TORII_SCALE;

// --- capstone and the ride -----------------------------------------------------

/** The capstone's seat at the top. */
export function capstone(tower = 'hening') {
  const t = normalizeTower(tower);
  const spec = TOWERS[t] ?? TOWERS.hening;
  const stone = spec.stones[spec.totalStones - 1];
  return {
    centre: { x: stone.centre.x, z: stone.centre.z },
    topY: stone.topY,
    R: stone.R,
  };
}

/** The platform's height partway through a ride, from floor 0 to top floor. */
export function platformY(fromFloor, toFloor, p, tower = 'hening') {
  const from = floorStone(fromFloor, tower).topY;
  const to = floorStone(toFloor, tower).topY;
  return from + (to - from) * easeInOutSine(clamp(p, 0, 1));
}

/**
 * Stone `k`'s lift (a fraction of `gap`) with the platform at height `curY` (§13.4).
 */
export function rideLift(curY, k, gap = GAP, tower = 'hening') {
  const t = normalizeTower(tower);
  const spec = TOWERS[t] ?? TOWERS.hening;
  const maxFloor = spec.stoneCount;
  const s = clamp(levelAtY(curY, t), 0, spec.totalStones - 1);
  const below = Math.min(maxFloor, Math.floor(s));
  const from = restingLift(k, below, gap, t);
  const to = restingLift(k, below + 1, gap, t);
  return from + (to - from) * easeInOutSine(s - below);
}

/** The lifts of all stones with the platform at height `curY`. */
export function rideLifts(curY, gap = GAP, tower = 'hening') {
  const t = normalizeTower(tower);
  const count = TOWERS[t]?.totalStones ?? 7;
  return Array.from({ length: count }, (_, k) => rideLift(curY, k, gap, t));
}

const SECONDS_PER_FLOOR = 3.2;

/** How long a ride takes: 3.2 s for every floor travelled, either way. */
export function rideSeconds(fromFloor, toFloor, tower = 'hening') {
  return SECONDS_PER_FLOOR * Math.abs(toFloor - fromFloor);
}

const PLATFORM_RADIUS = 0.8;

/**
 * The worst radial gap between the platform and floor `floor`'s opening.
 */
export function clearance(floor, t, sinceSettle, tower = 'hening') {
  const stone = floorStone(floor, tower);
  if (!stone.opening) return Infinity;
  const { tiltX, tiltZ } = breathe(floor, t, false, tower);
  const lateral = Math.sin(Math.hypot(tiltX, tiltZ)) * (stone.thickness / 2);
  const platformR = tower === 'hening' ? PLATFORM_RADIUS : 0.6;
  return stone.opening - stone.offset - lateral - platformR;
}

/**
 * Array of room numbers on stone `stone` (1-based) of `tower`.
 */
export function roomsOnStone(tower, stone) {
  const t = normalizeTower(tower);
  if (t === 'hening') {
    const first = (stone - 1) * 10 + 1;
    return Array.from({ length: 10 }, (_, i) => first + i);
  }
  if (t === 'benih' && stone === 11) {
    return [151, 152, 153, 154, 155];
  }
  const first = (stone - 1) * 15 + 1;
  return Array.from({ length: 15 }, (_, i) => first + i);
}

// --- helpers -------------------------------------------------------------------

/** The world direction (sin α, cos α) of a spec angle in degrees. */
function specDirection(angleDeg) {
  const a = DEFAULT_AZIMUTH + angleDeg * DEG;
  return { x: Math.sin(a), z: Math.cos(a) };
}

/** A point `radius` from `centre` toward a spec angle. */
function atSpec(centre, radius, angleDeg) {
  const dir = specDirection(angleDeg);
  return { x: centre.x + dir.x * radius, z: centre.z + dir.z * radius };
}

/** Freezes a tree of plain objects and arrays; the tables here never change. */
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}
