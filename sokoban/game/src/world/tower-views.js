/**
 * @file Where the camera stands for each screen around the tower, and which
 * mood each place wears. Views are in world coordinates (centred on the
 * vertical axis at 0, 0); the anchor is the point the mist is measured from.
 */

import * as THREE from 'three';
import { frameView, fitAround, ELEVATION } from '../render/camera.js';
import { clamp } from '../render/math.js';
import { lowestRings } from '../render/tower.js';
import { capstone, AXIS_STEP, STONES, GAP, GAP_PORTRAIT, stoneTopY, stoneLevelY, TOWERS, normalizeTower, COURTYARD as LAYOUT } from './stone-layout.js';

const ISO = Math.PI / 4;

// The stack is read from below: at the room's isometric 35° the floating
// stones overlap on screen (sky can only show between stones narrower than
// 1.4 / tan 35° ≈ 2.0), so the views that show the whole Menara look up at it.
const LOOK_UP = 8 * (Math.PI / 180); // 05: from 13°, the deeper lens-shaped stones need it
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const portrait = () => (typeof window !== 'undefined' ? window.innerWidth / window.innerHeight < 0.9 : false);

function box(x0, x1, y0, y1, z0, z1) {
  const pts = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) pts.push(v(x, y, z));
  return pts;
}

const COURTYARD = box(-5.2, 5.2, -0.5, 0.5, -5.2, 5.2);

/** The accordion's opening for this screen's shape (§13.2): taller on a portrait phone. */
export const accordionGap = (tower = 'hening') => {
  const t = normalizeTower(tower);
  const spec = TOWERS[t] ?? TOWERS.hening;
  return portrait() ? (spec.gapPortrait ?? GAP_PORTRAIT) : (spec.gap ?? GAP);
};

/** Title (§13.1, §13.13): Menara Hening front and centre, Benih and Tunas behind in the mist, sky left for the word. */
export function titleView() {
  const cap = capstone();
  const pts = [
    ...COURTYARD,
    ...box(-4.6, 4.6, 2.0, 12.5, -4.6, 4.6),
    ...box(cap.centre.x - cap.R, cap.centre.x + cap.R, cap.topY, cap.topY + 1.2, cap.centre.z - cap.R, cap.centre.z + cap.R),
    v(-12.2, -2.0, 2.2),
    // Young towers flanking back-left (Benih) and back-right (Tunas) in the mist
    v(-15.4, -0.5, -3.0),
    v(-11.4, 9.6, -7.0),
    v(-2.6, -0.5, -15.4),
    v(-6.8, 8.2, -11.4),
  ];
  const framed = portrait()
    ? frameView(pts, ISO, 1.04, { lift: -0.1, elevation: LOOK_UP })
    : frameView(pts, ISO, 1.08, { shift: 0.34, elevation: LOOK_UP });
  return { ...framed, azimuth: ISO, anchor: v(0, 0, 0), fogDepth: 4.2, elevation: LOOK_UP };
}

/** Courtyard (§13.3): the island to walk on, at the rooms' camera, like a floor. */
export function courtyardView() {
  return levelView(0, ISO);
}

/**
 * How much of the screen's height the stone above the active one shows, from
 * the top edge (§13.2: 10–15 % asked, 5–15 % checked). A little under the
 * spec's 10 %: the stone above then shows its underside and rim, not its top.
 */
const PEEK = { landscape: 0.075, portrait: 0.06 };

/**
 * How far below its own top centre stone `k`'s lowest point appears on
 * screen at the default camera: the stones lean off the axis and differ in
 * size, so Lantai I hangs 3.5 units down and the capstone, small and behind
 * the axis, rises above its own top.
 */
function hang(k, tower = 'hening') {
  const t = normalizeTower(tower);
  const spec = TOWERS[t] ?? TOWERS.hening;
  const s = spec.stones[k];
  const toward = (s.centre.x + s.centre.z) / Math.SQRT2; // the centre's offset toward the camera
  return Math.max(...lowestRings(k, t).map(([r, y]) => -y * Math.cos(ELEVATION) + (toward + r) * Math.sin(ELEVATION)));
}

/**
 * The camera's height over the active stone's top so that the stone above
 * shows exactly PEEK of the screen. Framed at the default azimuth whatever the
 * orbit, so a floor does not bob as the camera turns to a niche.
 */
function lookHeight(active, halfHeight, peek, tower = 'hening') {
  const t = normalizeTower(tower);
  const gap = accordionGap(t);
  const opening = stoneTopY(active + 1, active, gap, t) - stoneTopY(active, active, gap, t);
  const above = opening * Math.cos(ELEVATION) - hang(active + 1, t);
  return (above + halfHeight * (2 * peek - 1)) / Math.cos(ELEVATION);
}

/** The shaft at a (possibly fractional) level: the courtyard, the ride and the floor stones. */
export function levelView(level, azimuth = ISO, tower = 'hening') {
  const t = normalizeTower(tower);
  if (t === 'hening') {
    const y = level * AXIS_STEP;
    const anchor = v(0, y, 0);
    const L = clamp(level, 0, 5);
    const below = Math.floor(L);
    const frac = L - below;

    // The courtyard stone is wider; ease the framing across the first ride up.
    const reach = 4.8 + 0.4 * clamp(1 - L, 0, 1);
    const terrace = box(-reach, reach, -0.6, 0.6, -reach, reach);
    const margin = portrait() ? 0.98 : 1.16;
    const halfHeight = Math.max(fitAround(terrace, v(0, 0, 0), ISO, margin), fitAround(terrace, v(0, 0, 0), 0, margin));

    // Between floors the camera's height eases from one floor's framing to the next.
    const peek = portrait() ? PEEK.portrait : PEEK.landscape;
    const lift = lookHeight(below, halfHeight, peek, t) * (1 - frac) + lookHeight(Math.min(5, below + 1), halfHeight, peek, t) * frac;
    const target = anchor.clone().add(v(0, lift, 0));
    return { target, azimuth, halfHeight, anchor, fogDepth: 3.2 };
  }

  const spec = TOWERS[t];
  const bx = spec.baseStone.position.x;
  const bz = spec.baseStone.position.z;
  // The young towers' pitch is not uniform: the base stone sits 1.8 below the
  // Halaman (a 2.4 pitch up to the first floor stone, 06d fix 3), then 1.2
  // between floors — so level heights come from the stones' own resting tops.
  const y = stoneLevelY(level, t);
  const anchor = v(bx, y, bz);
  const L = clamp(level, 0, spec.stoneCount);
  const below = Math.floor(L);
  const frac = L - below;

  // Young towers: closer camera (smaller stone, R <= 3.4 vs 5.0)
  const margin = portrait() ? 0.98 : 1.15;
  const fit = (reach) => {
    const terrace = box(bx - reach, bx + reach, y - 0.5, y + 0.5, bz - reach, bz + reach);
    return Math.max(fitAround(terrace, anchor, ISO, margin), fitAround(terrace, anchor, 0, margin));
  };
  const baseHalfH = fit(3.6 + 0.5 * clamp(1 - L, 0, 1));

  const peek = portrait() ? PEEK.portrait : PEEK.landscape;
  // On the base stone the way home must show (§13.13 *Base stone camera*): the
  // frame widens until the bridge's first three stones are on screen. It eases
  // back to the floors' framing over the first pitch of a ride. The widening is
  // measured once, at the base stone itself: measured from the moving platform,
  // its 4 % search steps made the zoom jump during the ride (owner, 2026-11-10).
  const baseAnchor = v(bx, stoneLevelY(0, t), bz);
  const homeHalfH = homeFraming(t, baseAnchor, fit(3.6 + 0.5), peek);
  const startHalfH = baseHalfH + (homeHalfH - baseHalfH) * clamp(1 - L, 0, 1);
  const floorLift = lookHeight(below, below === 0 ? startHalfH : baseHalfH, peek, t) * (1 - frac) + lookHeight(Math.min(spec.stoneCount, below + 1), baseHalfH, peek, t) * frac;

  // Above the top floor stone (riding up to the capstone, §13.13), ease into a close framing of the capstone.
  const capFrac = clamp(level - spec.stoneCount, 0, 1);
  const halfHeight = (below === 0 ? startHalfH : baseHalfH) * (1 - capFrac) + (portrait() ? 3.2 : 2.85) * capFrac;
  const lift = floorLift * (1 - capFrac) + 0.35 * capFrac;
  const target = anchor.clone().add(v(-0.45 * capFrac, lift, -0.45 * capFrac));
  return { target, azimuth, halfHeight, anchor, fogDepth: 3.2 + capFrac * 4.8 };
}

/**
 * The base stone's half-height that brings the first three stones of the
 * bridge home into view, at least 6 % above the bottom edge and inside the
 * sides, with the stone
 * above still peeking as the floors frame it. Starts from the floors' framing
 * and widens in 4 % steps.
 */
function homeFraming(tower, anchor, halfHeight, peek) {
  const chain = tower === 'tunas' ? LAYOUT.steppingStonesTunas : LAYOUT.steppingStonesBenih;
  const home = chain.slice(-3); // the stones nearest the base stone
  const cos = Math.cos(ELEVATION);
  const sin = Math.sin(ELEVATION);
  let h = halfHeight;
  for (let k = 0; k < 20; k++) {
    const lift = lookHeight(0, h, peek, tower);
    const lowest = Math.min(...home.map((s) => {
      const toward = (s.x - anchor.x + (s.z - anchor.z)) / Math.SQRT2 + s.size / 2;
      return (s.topY - 0.2 - anchor.y - lift) * cos - toward * sin; // its nearest, lowest edge, on screen
    }));
    // …and inside the sides: a portrait phone is narrower than the bridge.
    const aspect = typeof window !== 'undefined' ? window.innerWidth / window.innerHeight : 1.6;
    const widest = Math.max(...home.map((s) => Math.abs((s.x - anchor.x - (s.z - anchor.z)) / Math.SQRT2) + s.size / 2));
    if (lowest + h >= 0.12 * h && widest <= 0.94 * h * aspect) return h;
    h *= 1.04;
  }
  return h;
}

/** The ending (§8, §13.12): the capstone, platform and the stranger on the edge. */
export function endingView() {
  const cap = capstone();
  const anchor = v(0, cap.topY, 0);
  const pts = [
    ...box(-1.0, 1.0, cap.topY - 0.2, cap.topY + 0.6, -1.0, 1.0),
    ...box(cap.centre.x - cap.R - 0.2, cap.centre.x + cap.R + 0.2, cap.topY - 0.2, cap.topY + 0.8, cap.centre.z - cap.R - 0.2, cap.centre.z + cap.R + 0.2),
  ];
  const framed = frameView(pts, ISO, portrait() ? 1.04 : 1.02, { shift: portrait() ? 0.15 : 0.1 });
  return { ...framed, azimuth: ISO, anchor, fogDepth: 16 };
}

/**
 * A floor's mood is the mood of its next unsolved room (ART-DIRECTION
 * §13.5, §5.3); a floor with every room solved is night, every alcove lit.
 */
export function floorMood(progress, floor, tower = 'hening') {
  const t = normalizeTower(tower);
  if (t === 'hening') {
    for (let i = 1; i <= 10; i++) {
      if (!progress.solved?.[(floor - 1) * 10 + i]) return (i - 1) / 3;
    }
    return 3;
  }
  const spec = TOWERS[t];
  const [minMood, maxMood] = spec.moodRange;
  const count = spec.nicheCount(floor);
  const tData = progress.towers?.[t];
  const startRoom = (floor - 1) * 15 + 1;
  for (let i = 0; i < count; i++) {
    const r = startRoom + i;
    if (!tData?.solved?.[String(r)]) {
      return minMood + ((maxMood - minMood) * i) / count;
    }
  }
  return maxMood;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
export const roman = (n) => ROMAN[n - 1] ?? String(n);
export const two = (n) => String(n).padStart(2, '0');
