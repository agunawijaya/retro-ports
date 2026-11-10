/**
 * @file Unit tests for the floating stones' layout (ART-DIRECTION §13.2–§13.5,
 * §13.12): the stone table, the ride's clearances, the courtyard grid, the
 * niches, and the two small motions that keep the stones alive.
 */

import { describe, it, expect } from 'vitest';
import {
  AXIS_STEP,
  GAP,
  GAP_PORTRAIT,
  CAPSTONE_DROP,
  stoneTopY,
  rideLift,
  rideLifts,
  STONES,
  floorStone,
  breathe,
  settle,
  NICHE_COUNT,
  nicheAngle,
  nicheAzimuth,
  niche,
  finials,
  COURTYARD,
  courtyardCell,
  isWalkable,
  capstone,
  platformY,
  rideSeconds,
  clearance,
  TOWERS,
  WANDERER_HAT_TOP,
  YOUNG_TORII_SCALE,
  YOUNG_TORII_LINTEL_UNDER,
} from '../src/world/stone-layout.js';
import { YOUNG_TORII_SLIM } from '../src/world/places.js';
import { gardenBeds } from '../src/world/base-stone.js';

const DEG = Math.PI / 180;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('the seven stones', () => {
  const table = [
    { name: 'Halaman', R: 5.0, opening: 0, topY: 0, offset: 0, offsetAngleDeg: 0 },
    { name: 'Lantai I', R: 4.4, opening: 1.45, topY: 2.4, offset: 0.42, offsetAngleDeg: 0 },
    { name: 'Lantai II', R: 4.0, opening: 1.45, topY: 4.8, offset: 0.42, offsetAngleDeg: 36 },
    { name: 'Lantai III', R: 3.6, opening: 1.45, topY: 7.2, offset: 0.42, offsetAngleDeg: 72 },
    { name: 'Lantai IV', R: 3.2, opening: 1.45, topY: 9.6, offset: 0.42, offsetAngleDeg: 108 },
    { name: 'Lantai V', R: 2.8, opening: 1.3, topY: 12.0, offset: 0.3, offsetAngleDeg: 144 },
    { name: 'Capstone', R: 1.4, opening: 0, topY: 14.4, offset: 2.3, offsetAngleDeg: 180 },
  ];

  it('has seven stones matching the §13.2 table', () => {
    expect(STONES).toHaveLength(7);
    table.forEach((expected, i) => {
      expect(STONES[i]).toMatchObject(expected);
      expect(STONES[i].index).toBe(i);
    });
  });

  it('puts every top on the 2.4 floor pitch', () => {
    expect(AXIS_STEP).toBe(2.4);
    STONES.forEach((stone, i) => expect(stone.topY).toBeCloseTo(i * AXIS_STEP, 10));
  });

  it('has a recess only on the courtyard and an opening only on Lantai I–V', () => {
    expect(STONES[0].recess).toEqual({ r: 1.2, depth: 0.15 });
    for (let i = 1; i < STONES.length; i++) expect(STONES[i].recess).toBeNull();
    for (let i = 1; i <= 4; i++) expect(STONES[i].opening).toBe(1.45);
    expect(STONES[5].opening).toBe(1.3);
    expect(STONES[0].opening).toBe(0);
    expect(STONES[6].opening).toBe(0);
  });

  it('uses the profile thickness, with the capstone at 0.7', () => {
    for (let i = 0; i <= 5; i++) expect(STONES[i].thickness).toBe(1.0);
    expect(STONES[6].thickness).toBe(0.7);
  });

  it('places each centre 0.42 (Lantai V 0.3, capstone 2.3) from the axis at its own angle', () => {
    for (const stone of STONES) {
      const d = Math.hypot(stone.centre.x, stone.centre.z);
      expect(d).toBeCloseTo(stone.offset, 10);
      const a = Math.PI / 4 + stone.offsetAngleDeg * DEG;
      expect(stone.centre.x).toBeCloseTo(Math.sin(a) * stone.offset, 10);
      expect(stone.centre.z).toBeCloseTo(Math.cos(a) * stone.offset, 10);
    }
  });

  it('breathes at full scale except the capstone, which is half', () => {
    for (let i = 0; i <= 5; i++) expect(STONES[i].breathScale).toBe(1);
    expect(STONES[6].breathScale).toBe(0.5);
  });

  it('is frozen all the way down', () => {
    expect(Object.isFrozen(STONES)).toBe(true);
    for (const stone of STONES) {
      expect(Object.isFrozen(stone)).toBe(true);
      expect(Object.isFrozen(stone.centre)).toBe(true);
    }
    expect(Object.isFrozen(STONES[0].recess)).toBe(true);
  });

  it('looks a stone up by floor and rejects a floor that does not exist', () => {
    expect(floorStone(1)).toBe(STONES[1]);
    expect(floorStone(5)).toBe(STONES[5]);
    expect(() => floorStone(7)).toThrow(RangeError);
    expect(() => floorStone(-1)).toThrow(RangeError);
  });
});

describe('openings clear the platform', () => {
  it('keeps a positive gap on every floor over breathing and settling', () => {
    // Two 8 s breath periods, and the whole 1.6 s settle plus a margin.
    for (let floor = 1; floor <= 5; floor++) {
      let worst = Infinity;
      for (let t = 0; t <= 16; t += 0.01) {
        for (let s = -0.2; s <= 1.8; s += 0.02) {
          worst = Math.min(worst, clearance(floor, t, s));
        }
      }
      expect(worst, `Lantai ${floor}`).toBeGreaterThan(0.05);
    }
  });

  it('leaves 1.45 − 0.42 − lean − 0.8, i.e. about 22.6 cm at rest', () => {
    const lean = Math.sin(0.4 * DEG) * (1.0 / 2);
    expect(clearance(1, 0, 0)).toBeCloseTo(1.45 - 0.42 - lean - 0.8, 12);
  });

  it('reports no opening as no constraint', () => {
    expect(clearance(0, 0, 0)).toBe(Infinity);
    expect(clearance(6, 0, 0)).toBe(Infinity);
  });
});

describe('the courtyard grid', () => {
  it('is a 9 × 9 board centred on the axis', () => {
    expect(COURTYARD.size).toBe(9);
    expect(courtyardCell(0, 0)).toEqual({ x: -4, z: -4 });
    expect(courtyardCell(4, 4)).toEqual({ x: 0, z: 0 });
    expect(courtyardCell(8, 8)).toEqual({ x: 4, z: 4 });
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        expect(courtyardCell(r, c)).toEqual({ x: c - 4, z: r - 4 });
      }
    }
  });

  it('removes the opening: the centre cell and its four neighbours', () => {
    for (const [r, c] of [[4, 4], [3, 4], [5, 4], [4, 3], [4, 5]]) {
      expect(isWalkable(r, c), `opening cell ${r},${c}`).toBe(false);
    }
    // The diagonal corners of the 3 × 3 centre are not part of the opening.
    expect(isWalkable(3, 3)).toBe(true);
    expect(isWalkable(5, 5)).toBe(true);
  });

  it('keeps every place activation cell walkable', () => {
    for (const place of COURTYARD.places) {
      const { r, c } = place.activation;
      expect(isWalkable(r, c), `${place.id} activation ${r},${c}`).toBe(true);
    }
  });

  it('counts 52 walkable cells: 57 within 4.2, minus the opening', () => {
    let count = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) if (isWalkable(r, c)) count++;
    }
    expect(count).toBe(52);
  });

  it('rejects cells outside the grid and beyond the 4.2 rim', () => {
    expect(isWalkable(-1, 4)).toBe(false);
    expect(isWalkable(9, 4)).toBe(false);
    expect(isWalkable(4, -1)).toBe(false);
    expect(isWalkable(0, 0)).toBe(false); // radius 5.657
    expect(isWalkable(0, 2)).toBe(false); // radius 4.472
    expect(isWalkable(0, 3)).toBe(true); // radius 4.123
  });

  it('holds the courtyard places at §13.3 and §13.13 cells', () => {
    const byId = Object.fromEntries(COURTYARD.places.map((p) => [p.id, p]));
    expect(COURTYARD.places).toHaveLength(7);
    expect(byId.gerbang.cells).toEqual([[5, 4]]);
    expect(byId.gerbang.activation).toEqual({ r: 6, c: 4 });
    expect(byId.paviliun.cells).toEqual([[1, 6], [1, 7], [2, 6], [2, 7]]);
    expect(byId.batu.cells).toEqual([[2, 1]]);
    expect(byId.kolam.cells).toEqual([[6, 6], [6, 7], [7, 6], [7, 7]]);
    // 06d fix 3 (§13.3 *Bridges start at the rim*): the bridges keep no
    // blocked cell; their activation is the rim cell nearest the first stone.
    expect(byId.jalan.cells).toEqual([]);
    expect(byId.jalan.activation).toEqual({ r: 5, c: 0 });
    expect(byId['jembatan-benih'].cells).toEqual([]);
    expect(byId['jembatan-benih'].activation).toEqual({ r: 0, c: 3 });
    expect(byId['jembatan-tunas'].cells).toEqual([]);
    expect(byId['jembatan-tunas'].activation).toEqual({ r: 0, c: 5 });
  });

  it('leaves by five free-floating stones off the west rim, smaller as they go', () => {
    const steps = COURTYARD.steppingStones;
    expect(steps).toHaveLength(5);
    for (let i = 0; i < steps.length; i++) {
      // West is −x; every stone is beyond the courtyard's r 5 edge.
      expect(steps[i].x).toBeLessThan(-5);
      if (i > 0) {
        expect(steps[i].x).toBeLessThan(steps[i - 1].x);
        expect(steps[i].topY).toBeLessThan(steps[i - 1].topY);
        expect(steps[i].size).toBeLessThan(steps[i - 1].size);
        const gap = Math.hypot(steps[i].x - steps[i - 1].x, steps[i].z - steps[i - 1].z)
          - (steps[i].size + steps[i - 1].size) / 2;
        expect(gap, `gap after stone ${i}`).toBeGreaterThan(0);
      }
    }
  });

  it('is frozen', () => {
    expect(Object.isFrozen(COURTYARD)).toBe(true);
    expect(Object.isFrozen(COURTYARD.places)).toBe(true);
    expect(Object.isFrozen(COURTYARD.places[0].cells)).toBe(true);
    expect(Object.isFrozen(COURTYARD.steppingStones)).toBe(true);
  });
});

describe('niches', () => {
  it('spaces ten niches 36° apart, niche 0 at the front', () => {
    expect(NICHE_COUNT).toBe(10);
    expect(nicheAngle(0)).toBe(0);
    expect(nicheAngle(3)).toBe(108);
    expect(nicheAzimuth(0)).toBeCloseTo(Math.PI / 4, 12);
    expect(nicheAzimuth(9)).toBeCloseTo(Math.PI / 4 + 9 * 36 * DEG, 12);

    for (let floor = 1; floor <= 5; floor++) {
      const stone = floorStone(floor);
      const first = niche(floor, 0);
      const dx = first.target.x - stone.centre.x;
      const dz = first.target.z - stone.centre.z;
      // The default camera sits toward +x +z, so niche 0's target is too.
      expect(dx).toBeGreaterThan(0);
      expect(dz).toBeGreaterThan(0);
      expect(dx).toBeCloseTo(dz, 10);

      const angles = [];
      for (let i = 0; i < NICHE_COUNT; i++) {
        const n = niche(floor, i);
        angles.push(n.angle);
        const expected = nicheAngle(i);
        expect(n.angle).toBe(expected);
        expect(n.azimuth).toBeCloseTo(Math.PI / 4 + expected * DEG, 12);
        expect(dist(n.target, stone.centre)).toBeCloseTo(stone.R - 0.45, 10);
        expect(dist(n.object, stone.centre)).toBeCloseTo(stone.R - 0.9, 10);
        expect(dist(n.back, stone.centre)).toBeCloseTo(stone.R - 1.3, 10);
      }
      expect(new Set(angles).size).toBe(10);
      for (let i = 1; i < angles.length; i++) expect(angles[i] - angles[i - 1]).toBeCloseTo(36, 12);
    }
  });

  it('keeps Lantai V back stones outside opening + 0.15', () => {
    const stone = floorStone(5);
    const limit = stone.opening + 0.15; // 1.45 from the stone's centre; the back stone is at 1.5
    for (let i = 0; i < NICHE_COUNT; i++) {
      expect(dist(niche(5, i).back, stone.centre)).toBeGreaterThan(limit);
    }
  });

  it('puts the ten finials 18° from the niches, on the rim caps', () => {
    for (let floor = 1; floor <= 5; floor++) {
      const stone = floorStone(floor);
      const posts = finials(floor);
      expect(posts).toHaveLength(10);
      posts.forEach((post, i) => {
        expect(post.angle).toBeCloseTo(18 + 36 * i, 12);
        const d = dist(post, stone.centre);
        expect(d).toBeCloseTo(stone.R - 0.125, 10);
        expect(d).toBeLessThan(stone.R);
      });
    }
  });

  it('has no niches or finials on the courtyard or the capstone', () => {
    expect(() => niche(0, 0)).toThrow(RangeError);
    expect(() => niche(6, 0)).toThrow(RangeError);
    expect(() => finials(0)).toThrow(RangeError);
    expect(() => finials(6)).toThrow(RangeError);
  });
});

describe('settling', () => {
  it('is zero before the pass, at 0 s, and from 1.6 s on', () => {
    expect(settle(-1)).toEqual({ turnDeg: 0, dip: 0 });
    expect(settle(-0.001)).toEqual({ turnDeg: 0, dip: 0 });
    expect(settle(0)).toEqual({ turnDeg: 0, dip: 0 });
    expect(settle(1.6)).toEqual({ turnDeg: 0, dip: 0 });
    expect(settle(1.601)).toEqual({ turnDeg: 0, dip: 0 });
    expect(settle(10)).toEqual({ turnDeg: 0, dip: 0 });
  });

  it('peaks at 4° and 0.03, with one soft overshoot, all in 1.6 s', () => {
    let maxTurn = 0;
    let maxDip = 0;
    let minTurn = 0;
    let negativeRuns = 0;
    let inNegativeRun = false;

    for (let t = 0; t <= 1.6; t += 0.001) {
      const s = settle(t);
      expect(s.dip).toBeCloseTo(s.turnDeg * (0.03 / 4), 12);
      maxTurn = Math.max(maxTurn, s.turnDeg);
      maxDip = Math.max(maxDip, s.dip);
      minTurn = Math.min(minTurn, s.turnDeg);
      if (s.turnDeg < 0 && !inNegativeRun) {
        negativeRuns++;
        inNegativeRun = true;
      }
      if (s.turnDeg >= 0) inNegativeRun = false;
    }

    expect(maxTurn).toBeCloseTo(4, 2);
    expect(maxDip).toBeCloseTo(0.03, 3);
    expect(minTurn).toBeLessThan(0); // it comes back past rest once …
    expect(negativeRuns).toBe(1); // … and only once
    expect(Math.abs(minTurn)).toBeLessThan(1); // a soft overshoot, not a bounce
  });
});

describe('breathing', () => {
  const amplitude = (index) => {
    let dy = 0;
    let tilt = 0;
    for (let t = 0; t < 8; t += 0.001) {
      const b = breathe(index, t, false);
      dy = Math.max(dy, Math.abs(b.dy));
      tilt = Math.max(tilt, Math.abs(b.tiltX), Math.abs(b.tiltZ));
    }
    return { dy, tilt };
  };

  it('is exactly still with reduced motion', () => {
    for (let i = 0; i <= 6; i++) {
      expect(breathe(i, 1.23, true)).toEqual({ dy: 0, tiltX: 0, tiltZ: 0 });
    }
  });

  it('rejects a stone that does not exist', () => {
    expect(() => breathe(7, 0, false)).toThrow(RangeError);
    expect(() => breathe(-1, 0, true)).toThrow(RangeError);
  });

  it('bobs ±0.025 and tilts ±0.4° over 8 s', () => {
    const a = amplitude(1);
    expect(a.dy).toBeCloseTo(0.025, 3);
    expect(a.tilt).toBeCloseTo(0.4 * DEG, 3);
  });

  it('gives the capstone half of a floor stone', () => {
    const floor = amplitude(1);
    const cap = amplitude(6);
    expect(cap.dy).toBeCloseTo(floor.dy / 2, 6);
    expect(cap.tilt).toBeCloseTo(floor.tilt / 2, 6);
  });

  it('delays each floor by 0.7 s × index', () => {
    for (let index = 1; index <= 5; index++) {
      for (const t of [0, 0.37, 1.9, 4.2, 7.7]) {
        const now = breathe(index, t, false);
        const shifted = breathe(0, t + 0.7 * index, false);
        expect(now.dy).toBeCloseTo(shifted.dy, 12);
        expect(now.tiltX).toBeCloseTo(shifted.tiltX, 12);
        expect(now.tiltZ).toBeCloseTo(shifted.tiltZ, 12);
      }
    }
  });

  it('repeats every 8 s', () => {
    const a = breathe(2, 1.234, false);
    const b = breathe(2, 9.234, false);
    expect(a.dy).toBeCloseTo(b.dy, 12);
    expect(a.tiltX).toBeCloseTo(b.tiltX, 12);
    expect(a.tiltZ).toBeCloseTo(b.tiltZ, 12);
  });
});

describe('the capstone and the ride', () => {
  it('puts the capstone 2.3 toward 180°, level with Lantai V + 2.4', () => {
    const cap = capstone();
    expect(cap.R).toBe(1.4);
    expect(cap.topY).toBe(14.4);
    expect(Math.hypot(cap.centre.x, cap.centre.z)).toBeCloseTo(2.3, 10);
    expect(cap.centre.x).toBeLessThan(0);
    expect(cap.centre.z).toBeLessThan(0);
    expect(cap.centre.x).toBeCloseTo(-2.3 * Math.SQRT1_2, 10);
    expect(cap.centre.z).toBeCloseTo(-2.3 * Math.SQRT1_2, 10);
    // The platform (r 0.8) stops with a 0.1 gap beside it.
    expect(Math.hypot(cap.centre.x, cap.centre.z) - cap.R - 0.8).toBeCloseTo(0.1, 10);
  });

  it('rides from top to top with easeInOutSine, clamped to the ride', () => {
    expect(platformY(0, 6, 0)).toBe(0);
    expect(platformY(0, 6, 1)).toBe(14.4);
    expect(platformY(5, 0, 0)).toBe(12);
    expect(platformY(5, 0, 1)).toBe(0);
    expect(platformY(0, 6, 0.5)).toBeCloseTo(7.2, 10);
    expect(platformY(0, 1, -1)).toBe(0);
    expect(platformY(0, 1, 2)).toBe(2.4);
    // Eased, not linear: a quarter of the time covers much less than a quarter.
    expect(platformY(0, 1, 0.25)).toBeLessThan(0.6);
    // And monotonic on the way up.
    let last = -Infinity;
    for (let p = 0; p <= 1; p += 0.01) {
      const y = platformY(1, 5, p);
      expect(y).toBeGreaterThanOrEqual(last);
      last = y;
    }
  });

  it('takes 3.2 s per floor, either direction', () => {
    expect(rideSeconds(1, 5)).toBeCloseTo(12.8, 10);
    expect(rideSeconds(5, 1)).toBeCloseTo(12.8, 10);
    expect(rideSeconds(0, 6)).toBeCloseTo(19.2, 10);
    expect(rideSeconds(3, 3)).toBe(0);
  });
});

describe('the accordion (§13.2, §13.4)', () => {
  it('exports GAP and GAP_PORTRAIT constants', () => {
    expect(GAP).toBeGreaterThanOrEqual(4.6);
    expect(GAP_PORTRAIT).toBeGreaterThan(GAP);
  });

  it('keeps the resting pitch 2.4 when active is null (title, ending)', () => {
    for (let i = 0; i < STONES.length; i++) {
      expect(stoneTopY(i, null)).toBeCloseTo(i * AXIS_STEP, 10);
      if (i > 0) {
        expect(stoneTopY(i, null) - stoneTopY(i - 1, null)).toBeCloseTo(AXIS_STEP, 10);
      }
    }
  });

  it('opens a GAP above the active stone, with all other pitches at 2.4', () => {
    for (let active = 0; active <= 4; active++) {
      for (let i = 0; i <= active; i++) {
        expect(stoneTopY(i, active)).toBeCloseTo(i * AXIS_STEP, 10);
      }
      for (let i = active + 1; i < STONES.length; i++) {
        expect(stoneTopY(i, active)).toBeCloseTo(i * AXIS_STEP + GAP, 10);
      }
      expect(stoneTopY(active + 1, active) - stoneTopY(active, active)).toBeCloseTo(AXIS_STEP + GAP, 10);
      for (let i = 1; i < STONES.length; i++) {
        if (i === active + 1) continue;
        expect(stoneTopY(i, active) - stoneTopY(i - 1, active)).toBeCloseTo(AXIS_STEP, 10);
      }
    }
  });

  it('opens less above Lantai V, where the stone above is the small capstone beside the axis', () => {
    for (const gap of [GAP, GAP_PORTRAIT]) {
      for (let i = 0; i <= 5; i++) expect(stoneTopY(i, 5, gap)).toBeCloseTo(i * AXIS_STEP, 10);
      expect(stoneTopY(6, 5, gap) - stoneTopY(5, 5, gap)).toBeCloseTo(AXIS_STEP + gap - CAPSTONE_DROP, 10);
      expect(gap - CAPSTONE_DROP).toBeGreaterThan(2);
    }
  });

  it('supports custom gap values such as GAP_PORTRAIT', () => {
    expect(stoneTopY(2, 1, GAP_PORTRAIT)).toBeCloseTo(2 * AXIS_STEP + GAP_PORTRAIT, 10);
  });

  it('brings each stone down to meet the platform going up, and lifts it going down', () => {
    // At a floor the stack is that floor's accordion at rest.
    for (let floor = 0; floor <= 6; floor++) {
      const lifts = rideLifts(floor * AXIS_STEP);
      lifts.forEach((l, k) => expect(l * GAP).toBeCloseTo(stoneTopY(k, floor) - k * AXIS_STEP, 10));
    }
    // Halfway across the pitch from 1 to 2, Lantai II is halfway down; the rest wait.
    const mid = rideLifts(1.5 * AXIS_STEP);
    expect(mid[1]).toBe(0);
    expect(mid[2]).toBeCloseTo(0.5, 5);
    expect(mid[3]).toBe(1);
    // A quarter of the way, easeInOutSine has moved it less than a quarter.
    expect(rideLift(1.25 * AXIS_STEP, 2)).toBeGreaterThan(0.75);
  });

  it('lowers the capstone on a 5 -> 6 ride so the ending stands on the resting stack', () => {
    expect(rideLift(5 * AXIS_STEP, 6)).toBeCloseTo(1 - CAPSTONE_DROP / GAP, 10);
    expect(rideLift(5.5 * AXIS_STEP, 6)).toBeCloseTo((1 - CAPSTONE_DROP / GAP) / 2, 5);
    expect(rideLifts(6 * AXIS_STEP).every((l) => l === 0)).toBe(true);
  });

  it('prevents stone collision at all points of any ride', () => {
    // Pitch between adjacent stones must remain >= AXIS_STEP (2.4) throughout
    const rides = [
      [0, 1], [1, 0], [1, 3], [3, 1], [0, 5], [5, 0], [5, 6], [0, 6], [4, 5], [5, 4],
    ];
    for (const gap of [GAP, GAP_PORTRAIT]) {
      for (const [from, to] of rides) {
        for (let p = 0; p <= 1; p += 0.02) {
          const lifts = rideLifts(platformY(from, to, p), gap);
          for (let k = 1; k <= 6; k++) {
            const yPrev = (k - 1) * AXIS_STEP + gap * lifts[k - 1];
            const yCur = k * AXIS_STEP + gap * lifts[k];
            expect(yCur - yPrev).toBeGreaterThanOrEqual(AXIS_STEP - 1e-6);
          }
        }
      }
    }
  });

  it('preserves platform radial clearance at all points of a ride', () => {
    for (let floor = 1; floor <= 5; floor++) {
      for (let t = 0; t < 8; t += 0.5) {
        const c = clearance(floor, t, 0);
        expect(c).toBeGreaterThan(0.15);
      }
    }
  });
});

describe('young towers data (§13.13)', () => {
  it('defines TOWERS table for hening, benih, tunas', () => {
    expect(TOWERS.hening).toBeDefined();
    expect(TOWERS.benih).toBeDefined();
    expect(TOWERS.tunas).toBeDefined();
  });

  it('Menara Benih matches §13.13 spec', () => {
    const b = TOWERS.benih;
    expect(b.stoneCount).toBe(11);
    expect(b.totalStones).toBe(13); // base + 11 floor stones + capstone
    expect(b.axisStep).toBe(1.2);
    expect(b.gap).toBe(7.2);
    expect(b.gapPortrait).toBe(15.4);
    expect(b.objectScale).toBe(0.6);
    expect(b.nicheAngleStep).toBe(24);
    expect(b.nicheRadii).toEqual({ targetInset: 0.35, objectInset: 0.7, backInset: 1.0 });

    // Base stone sits 1.8 below Halaman (06d fix 3, §13.13 Resting pitch)
    expect(b.baseStone.position.y).toBeCloseTo(-1.8, 2);
    expect(b.stones[0].topY).toBeCloseTo(-1.8, 2);
    // …but the floor stones keep their heights: the first floor's top is y 0.6,
    // so the ride from the base stone is one pitch of 2.4, then 1.2 between floors.
    expect(b.stones[1].topY).toBeCloseTo(0.6, 2);
    expect(b.stones[2].topY).toBeCloseTo(1.8, 2);

    // 11 floor stones: 3.6 at bottom down to 2.6 at top (prompt 06c)
    expect(b.stones[1].R).toBeCloseTo(3.6, 2);
    expect(b.stones[11].R).toBeCloseTo(2.6, 2);
    expect(b.stones[11].topY).toBeCloseTo(12.6, 2);
    expect(b.stones[12].topY).toBeCloseTo(13.8, 2);

    // Niches: 15 on stones 1..10, 5 on stone 11
    expect(b.nicheCount(1)).toBe(15);
    expect(b.nicheCount(10)).toBe(15);
    expect(b.nicheCount(11)).toBe(5);

    // Position behind Halaman, back-left
    expect(b.baseStone.position.x).toBeLessThan(0);
    expect(b.baseStone.position.z).toBeLessThan(0);
  });

  it('Menara Tunas matches §13.13 spec', () => {
    const tu = TOWERS.tunas;
    expect(tu.stoneCount).toBe(9);
    expect(tu.totalStones).toBe(11); // base + 9 floor stones + capstone
    expect(tu.axisStep).toBe(1.2);
    expect(tu.gap).toBe(7.2);
    expect(tu.gapPortrait).toBe(15.4);
    expect(tu.objectScale).toBe(0.6);
    expect(tu.nicheAngleStep).toBe(24);
    expect(tu.nicheRadii).toEqual({ targetInset: 0.35, objectInset: 0.7, backInset: 1.0 });

    // Base stone sits 1.8 below Halaman (06d fix 3, §13.13 Resting pitch)
    expect(tu.baseStone.position.y).toBeCloseTo(-1.8, 2);
    expect(tu.stones[0].topY).toBeCloseTo(-1.8, 2);
    // …but the floor stones keep their heights: the first floor's top is y 0.6.
    expect(tu.stones[1].topY).toBeCloseTo(0.6, 2);
    expect(tu.stones[2].topY).toBeCloseTo(1.8, 2);

    // 9 floor stones: 3.6 at bottom down to 2.6 at top (prompt 06c)
    expect(tu.stones[1].R).toBeCloseTo(3.6, 2);
    expect(tu.stones[9].R).toBeCloseTo(2.6, 2);
    expect(tu.stones[9].topY).toBeCloseTo(10.2, 2);
    expect(tu.stones[10].topY).toBeCloseTo(11.4, 2);

    // 15 niches on all 9 stones
    for (let s = 1; s <= 9; s++) {
      expect(tu.nicheCount(s)).toBe(15);
    }

    // Position behind Halaman, back-right
    expect(tu.baseStone.position.x).toBeGreaterThan(0);
    expect(tu.baseStone.position.z).toBeLessThan(0);
  });

  it('stepping stones descend the 1.8 from the Halaman rim (y 0) to the base stones (y -1.8), evenly (06d fix 3)', () => {
    expect(COURTYARD.steppingStonesBenih).toHaveLength(7);
    expect(COURTYARD.steppingStonesTunas).toHaveLength(7);
    for (let i = 0; i < 7; i++) {
      const expectedY = -(i / 6) * 1.8;
      expect(COURTYARD.steppingStonesBenih[i].topY).toBeCloseTo(expectedY, 4);
      expect(COURTYARD.steppingStonesTunas[i].topY).toBeCloseTo(expectedY, 4);
      if (i > 0) {
        expect(COURTYARD.steppingStonesBenih[i].topY).toBeLessThan(COURTYARD.steppingStonesBenih[i - 1].topY);
        expect(COURTYARD.steppingStonesTunas[i].topY).toBeLessThan(COURTYARD.steppingStonesTunas[i - 1].topY);
      }
    }
    // The first stone is level with the Halaman, the last with the base stone (-1.8).
    expect(COURTYARD.steppingStonesBenih[0].topY).toBe(0);
    expect(COURTYARD.steppingStonesTunas[0].topY).toBe(0);
    expect(COURTYARD.steppingStonesBenih[6].topY).toBeCloseTo(-1.8, 4);
    expect(COURTYARD.steppingStonesTunas[6].topY).toBeCloseTo(-1.8, 4);
  });

  it('resting top of each tower capstone: Benih and Tunas stand below Hening (prompt 06d §1, §2)', () => {
    const heningCap = capstone('hening');
    const benihCap = capstone('benih');
    const tunasCap = capstone('tunas');

    // Menara Hening capstone rests at y 14.4
    expect(heningCap.topY).toBeCloseTo(14.4, 4);
    expect(stoneTopY(6, null, GAP, 'hening')).toBeCloseTo(14.4, 4);

    // Menara Benih resting top is 13.8 (pitch 1.2 between floor stones, base -1.8: floors kept their heights)
    expect(benihCap.topY).toBeCloseTo(13.8, 4);
    expect(stoneTopY(12, null, TOWERS.benih.gap, 'benih')).toBeCloseTo(13.8, 4);

    // Menara Tunas resting top is 11.4 (pitch 1.2 between floor stones, base -1.8)
    expect(tunasCap.topY).toBeCloseTo(11.4, 4);
    expect(stoneTopY(10, null, TOWERS.tunas.gap, 'tunas')).toBeCloseTo(11.4, 4);

    // Both young towers stand strictly below Menara Hening
    expect(benihCap.topY).toBeLessThan(heningCap.topY);
    expect(tunasCap.topY).toBeLessThan(heningCap.topY);
    expect(heningCap.topY - benihCap.topY).toBeCloseTo(0.6, 4);
    expect(heningCap.topY - tunasCap.topY).toBeCloseTo(3.0, 4);
  });

  it('at rest, nothing touches: young-tower niche objects, back stones, and rim caps stay below underside of stone above (prompt 06d §1, 06d fix 2)', () => {
    for (const towerKey of ['benih', 'tunas']) {
      const spec = TOWERS[towerKey];
      const gap = spec.gap;
      const objectMaxHeight = 0.51; // Theme object at 0.6x scale is <= 0.51 (§13.13)
      const backStoneHeight = 0.22; // Back stone h 0.22 (§13.13)
      const rimCapHeight = 0.213;   // Finials / rim caps height <= 0.213 (§13.13)
      const lockedSlabHeight = 0.39; // Locked niche slab h 0.39

      for (let k = 1; k <= spec.stoneCount; k++) {
        const stoneTop = stoneTopY(k, null, gap, towerKey);
        const stoneAboveTop = stoneTopY(k + 1, null, gap, towerKey);
        const stoneAboveThickness = spec.stones[k + 1].thickness; // 0.45 for floors and the capstone (06d fix 2)
        const undersideY = stoneAboveTop - stoneAboveThickness;
        const skyClearance = undersideY - stoneTop;

        // Pitch is 1.2; floor stones 0.45 thick leave 0.75 of sky between stones
        // (§13.13, 06d fix 2: the resting stack reads as floating stones).
        expect(spec.stones[k].thickness, `${towerKey} stone ${k} is a 0.45 floor stone`).toBe(0.45);
        expect(skyClearance).toBeGreaterThanOrEqual(1.2 - 0.45 - 1e-6);

        // Clearance above highest point of contents on stone k
        expect(stoneTop + objectMaxHeight).toBeLessThan(undersideY);
        expect(undersideY - (stoneTop + objectMaxHeight)).toBeGreaterThanOrEqual(0.09 - 1e-6);

        expect(stoneTop + backStoneHeight).toBeLessThan(undersideY);
        expect(stoneTop + rimCapHeight).toBeLessThan(undersideY);
        expect(stoneTop + lockedSlabHeight).toBeLessThan(undersideY);
      }
    }
  });

  it('keeps the young base stones at 0.6 and the capstones at 0.45, resting tops unchanged (06d fix 2)', () => {
    expect(TOWERS.benih.stones[0].thickness).toBe(0.6);
    expect(TOWERS.tunas.stones[0].thickness).toBe(0.6);
    expect(TOWERS.benih.stones[12].thickness).toBe(0.45);
    expect(TOWERS.tunas.stones[10].thickness).toBe(0.45);
    expect(stoneTopY(12, null, TOWERS.benih.gap, 'benih')).toBeCloseTo(13.8, 4);
    expect(stoneTopY(10, null, TOWERS.tunas.gap, 'tunas')).toBeCloseTo(11.4, 4);
  });
});

describe('the young tower bridges (06d fix 1, defect 2)', () => {
  /** The widest edge-to-edge gap between the Halaman's own Jalan Setapak stones. */
  const jalanMaxGap = () => {
    const steps = COURTYARD.steppingStones;
    let max = 0;
    for (let i = 1; i < steps.length; i++) {
      const gap = Math.hypot(steps[i].x - steps[i - 1].x, steps[i].z - steps[i - 1].z)
        - (steps[i].size + steps[i - 1].size) / 2;
      max = Math.max(max, gap);
    }
    return max;
  };

  for (const [tower, key] of [['benih', 'steppingStonesBenih'], ['tunas', 'steppingStonesTunas']]) {
    it(`${tower}: seven stones in one continuous chain, descending the 1.8 rim to rim`, () => {
      const stones = COURTYARD[key];
      expect(stones).toHaveLength(7);
      const bp = TOWERS[tower].baseStone.position;
      const maxGap = jalanMaxGap();

      // The first stone sits against the Halaman's rim, level with its top.
      expect(Math.hypot(stones[0].x, stones[0].z)).toBeCloseTo(STONES[0].R, 2);
      expect(stones[0].topY).toBeCloseTo(0, 4);
      // The last stone sits against the base stone's rim, level with its top (-1.8, 06d fix 3).
      expect(Math.hypot(stones[6].x - bp.x, stones[6].z - bp.z)).toBeCloseTo(TOWERS[tower].baseStone.R, 2);
      expect(stones[6].topY).toBeCloseTo(-1.8, 4);

      let lastY = Infinity;
      for (let i = 0; i < stones.length; i++) {
        expect(stones[i].topY, `stone ${i} descends`).toBeLessThan(lastY);
        lastY = stones[i].topY;
        if (i > 0) {
          const gap = Math.hypot(stones[i].x - stones[i - 1].x, stones[i].z - stones[i - 1].z)
            - (stones[i].size + stones[i - 1].size) / 2;
          expect(gap, `gap after stone ${i}`).toBeGreaterThan(0);
          expect(gap, `gap after stone ${i} no wider than Jalan Setapak's widest`).toBeLessThanOrEqual(maxGap + 1e-9);
        }
      }
    });
  }
});

describe('the young torii (06d fix 1, defect 3)', () => {
  it('clears the wanderer\'s hat by at least 0.15 under the lintel', () => {
    expect(YOUNG_TORII_LINTEL_UNDER - WANDERER_HAT_TOP).toBeGreaterThanOrEqual(0.15);
  });

  it('is not lower than the wanderer', () => {
    const kasagiTop = (1.07 + 0.035) * YOUNG_TORII_SCALE;
    expect(kasagiTop).toBeGreaterThan(WANDERER_HAT_TOP);
  });

  it('is slim: pillars and beams 0.75 × the Halaman torii\'s thickness, kasagi overhang 0.8 × (06d fix 2)', () => {
    // The Halaman's torii is the rooms' torii (§10b.2) at 1.2 ×.
    const halamanPillarR = 0.06 * 1.2;
    const halamanBeamT = 0.05 * 1.2;
    const halamanOverhang = (0.62 + 0.08 - 0.4) * 1.2;
    expect(YOUNG_TORII_SLIM.pillarR / halamanPillarR).toBeCloseTo(0.75, 10);
    expect(YOUNG_TORII_SLIM.beamT / halamanBeamT).toBeCloseTo(0.75, 10);
    expect(YOUNG_TORII_SLIM.overhang / halamanOverhang).toBeCloseTo(0.8, 10);
    expect(YOUNG_TORII_SLIM.kasagiReach).toBeCloseTo(YOUNG_TORII_SLIM.pillarX + YOUNG_TORII_SLIM.overhang, 10);
    // The height does not move: the lintel keeps fix 1's tested clearance.
    expect(YOUNG_TORII_LINTEL_UNDER).toBeCloseTo((0.82 - 0.025) * YOUNG_TORII_SCALE, 10);
  });
});

describe('the young towers\' straight cone (06d fix 1, defect 5)', () => {
  it('every young stone\'s offset is 0: the stack stands straight on its axis', () => {
    for (const t of ['benih', 'tunas']) {
      for (const stone of TOWERS[t].stones) {
        expect(stone.offset, `${t} stone ${stone.index}`).toBe(0);
        expect(Math.hypot(stone.centre.x, stone.centre.z), `${t} stone ${stone.index} centre`).toBeCloseTo(0, 10);
      }
    }
  });

  it('the cone narrows evenly: each floor stone is the same 0.1 / 0.125 slimmer than the one below', () => {
    for (const [t, step] of [['benih', 0.1], ['tunas', 0.125]]) {
      const stones = TOWERS[t].stones;
      for (let k = 2; k <= TOWERS[t].stoneCount; k++) {
        expect(stones[k - 1].R - stones[k].R, `${t} stone ${k}`).toBeCloseTo(step, 4);
      }
      expect(stones[1].R).toBeCloseTo(3.6, 4);
      expect(stones[TOWERS[t].stoneCount].R).toBeCloseTo(2.6, 4);
    }
  });

  it('halves the breathing lean on the young stones but keeps the bob', () => {
    const amplitude = (tower, index) => {
      let dy = 0;
      let tilt = 0;
      for (let t = 0; t < 8; t += 0.005) {
        const b = breathe(index, t, false, tower);
        dy = Math.max(dy, Math.abs(b.dy));
        tilt = Math.max(tilt, Math.abs(b.tiltX), Math.abs(b.tiltZ));
      }
      return { dy, tilt };
    };
    const young = amplitude('benih', 1);
    const old = amplitude('hening', 1);
    expect(young.tilt).toBeCloseTo(old.tilt / 2, 6);
    expect(young.dy).toBeCloseTo(old.dy, 6);
  });
});

describe('the young base stones\' headroom (06d fix 3, defect 2)', () => {
  // The first floor stone keeps its height: top y 0.6, R 3.6, opening r 1.3,
  // underside as render/tower.js builds it (rim 0.25 down, dome to -0.45 at
  // R - 0.3, -0.3 at the opening's lip). The base stone's top is y -1.8, so the
  // headroom under the dome's deepest point is 1.95 (§13.13 Resting pitch).
  const FIRST_FLOOR_TOP = 0.6;
  const undersideAt = (r) => {
    if (r < 1.3) return Infinity; // inside the opening there is open sky
    if (r <= 3.3) {
      const t = (3.3 - r) / 2.0; // the dome, from its deep point up to the lip
      return FIRST_FLOOR_TOP - 0.45 + 0.15 * Math.sin((t * Math.PI) / 2);
    }
    const sin = Math.sqrt(Math.max(0, 1 - (1 - (3.6 - r) / 0.3) ** 2)); // the rim's underside curve
    return FIRST_FLOOR_TOP - 0.25 - 0.2 * sin;
  };

  it('lowers each base stone to y -1.8: a 2.4 pitch to the first floor, 1.95 of headroom', () => {
    for (const t of ['benih', 'tunas']) {
      const stones = TOWERS[t].stones;
      expect(stones[0].topY).toBeCloseTo(-1.8, 10);
      expect(stones[1].topY).toBeCloseTo(0.6, 10);
      expect(stones[1].topY - stones[0].topY).toBeCloseTo(2.4, 10);
      // Floor-to-floor pitches stay 1.2 and the resting tops are unchanged.
      for (let k = 2; k <= TOWERS[t].stoneCount; k++) {
        expect(stones[k].topY - stones[k - 1].topY).toBeCloseTo(1.2, 10);
      }
      expect(FIRST_FLOOR_TOP - 0.45 - stones[0].topY).toBeCloseTo(1.95, 10);
    }
  });

  it('at rest, the highest point of everything on each base stone stays below the underside of the first floor stone', () => {
    // The young torii's kasagi end piece, its highest point, computed from the
    // tested proportions (YOUNG_TORII_SLIM × YOUNG_TORII_SCALE).
    const k = YOUNG_TORII_SCALE;
    const endLen = 0.75 * 0.16 * 1.2;
    const beamH = 0.75 * 0.07 * 1.2;
    const toriiTop = 1.09 * k + (beamH / 2) * Math.cos(0.28) + (endLen / 2) * Math.sin(0.28);
    const toriiX = YOUNG_TORII_SLIM.kasagiReach - endLen / 2;

    for (const tower of ['benih', 'tunas']) {
      const m = tower === 'benih' ? -1 : 1; // Benih builds at -x
      const baseTop = TOWERS[tower].stones[0].topY;
      const features = [
        ['the torii (kasagi end)', toriiX, 1.08, toriiTop],
        ['the torii (centre of the kasagi)', 0, 1.08, (1.07 + 0.07 / 2) * k],
        ['the Prasasti stele', 2.38 * m, -0.72, 0.92],
        ['the Ruang hari ini lantern', -1.0 * m, -2.0, 0.85],
        ['the Kolam kecil', -2.0 * m, 1.0, 0.25],
      ];
      // The garden: its farthest bed's outer edge, plants no taller than 0.25.
      const farthestBed = Math.max(...gardenBeds(tower).map((b) => Math.hypot(b.x, b.z) + b.r));
      features.push(['the Kebun\'s farthest plant', farthestBed, 0, 0.25]);
      // The wanderer standing anywhere walkable (the walk radius is 3.25).
      for (const a of [0, 45, 120, 210, 300]) {
        features.push([`the wanderer at ${a}°`, 3.25 * Math.sin(a * DEG), 3.25 * Math.cos(a * DEG), WANDERER_HAT_TOP]);
      }
      for (const [name, x, z, top] of features) {
        const r = Math.hypot(x, z);
        const limit = undersideAt(r);
        expect(baseTop + top, `${tower}: ${name} (top ${(baseTop + top).toFixed(3)} at r ${r.toFixed(2)}, underside ${limit === Infinity ? 'open sky' : limit.toFixed(3)})`)
          .toBeLessThan(limit);
      }
    }
  });
});

describe('bridges start at the rim (06d fix 3, §13.3)', () => {
  // A walkable cell is on the outer ring when a 4-neighbour is unwalkable or off the grid.
  const onRim = (r, c) =>
    [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => !isWalkable(r + dr, c + dc));

  const nearestWalkable = (x, z) => {
    let best = null;
    let bestD = Infinity;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (!isWalkable(r, c)) continue;
        const cell = courtyardCell(r, c);
        const d = Math.hypot(cell.x - x, cell.z - z);
        if (d < bestD) {
          bestD = d;
          best = { r, c };
        }
      }
    }
    return best;
  };

  const halaman = Object.fromEntries(COURTYARD.places.map((p) => [p.id, p]));
  it.each([
    ['jalan', () => COURTYARD.steppingStones[0]],
    ['jembatan-benih', () => COURTYARD.steppingStonesBenih[0]],
    ['jembatan-tunas', () => COURTYARD.steppingStonesTunas[0]],
  ])('%s: the activation tile is the walkable rim cell nearest the bridge\'s first stepping stone', (id, firstStone) => {
    const a = halaman[id].activation;
    const s = firstStone();
    expect(isWalkable(a.r, a.c), `${id} activation (${a.r}, ${a.c}) is walkable`).toBe(true);
    expect(onRim(a.r, a.c), `${id} activation (${a.r}, ${a.c}) is on the outer ring`).toBe(true);
    expect(a, `${id} activation is the nearest walkable cell to the first stone`).toEqual(nearestWalkable(s.x, s.z));
    // …and nothing blocks it: the bridge keeps no place cells on the plate.
    expect(halaman[id].cells).toEqual([]);
  });
});

describe('places you can walk around (06d fix 3, §13.3)', () => {
  const sideNeighbours = (cells) => {
    const own = new Set(cells.map(([r, c]) => `${r},${c}`));
    const out = [];
    for (const [r, c] of cells) {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const key = `${r + dr},${c + dc}`;
        if (!own.has(key) && !out.some(([ar, ac]) => ar === r + dr && ac === c + dc)) out.push([r + dr, c + dc]);
      }
    }
    return out;
  };

  it.each(['kolam', 'batu'])('Halaman %s: every walkable side-neighbour is an activation tile', (id) => {
    const place = COURTYARD.places.find((p) => p.id === id);
    const expected = sideNeighbours(place.cells).filter(([r, c]) => isWalkable(r, c));
    expect(place.activationCells.length, `${id} has more than one activation cell`).toBeGreaterThan(1);
    expect(place.activationCells.map((a) => [a.r, a.c])).toEqual(expected);
    for (const a of place.activationCells) {
      expect(isWalkable(a.r, a.c), `${id} activation (${a.r}, ${a.c}) walkable`).toBe(true);
    }
    // The canonical activation is one of them (the old front cell).
    expect(place.activationCells).toContainEqual(place.activation);
  });
});
