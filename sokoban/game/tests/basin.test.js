/**
 * @file Unit tests for basin drop timing (prompt 05d §4, §6).
 * Tests bounds (uniform 4–12 s main, 0.35–0.6 s double), double drop rate over
 * 2,000 drops (~1-in-5 chance), and determinism with a seeded PRNG without DOM.
 */

import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../src/render/math.js';
import {
  BasinDropSchedule,
  drawDropInterval,
  computeDropVisual,
  MAIN_MIN,
  MAIN_MAX,
  DOUBLE_MIN,
  DOUBLE_MAX,
} from '../src/world/decor/basin-timing.js';

describe('Basin drop interval drawing', () => {
  it('respects bounds for both main and double drops', () => {
    const rand = mulberry32(1984);
    const schedule = new BasinDropSchedule(rand);

    for (let i = 0; i < 500; i++) {
      const drop = schedule.next();
      if (drop.isDouble) {
        expect(drop.interval).toBeGreaterThanOrEqual(DOUBLE_MIN);
        expect(drop.interval).toBeLessThanOrEqual(DOUBLE_MAX);
      } else {
        expect(drop.interval).toBeGreaterThanOrEqual(MAIN_MIN);
        expect(drop.interval).toBeLessThanOrEqual(MAIN_MAX);
      }
    }
  });

  it('draws quick second drops at approximately a 1-in-5 rate over 2,000 drops', () => {
    const rand = mulberry32(42);
    const schedule = new BasinDropSchedule(rand);

    let doubleDrops = 0;
    let mainDrops = 0;
    const totalDrops = 2000;

    for (let i = 0; i < totalDrops; i++) {
      const drop = schedule.next();
      if (drop.isDouble) {
        doubleDrops++;
      } else {
        mainDrops++;
      }
    }

    // Each main drop has a 1-in-5 (20%) chance of a following quick second drop.
    // Over ~1667 main drops, expected double drops = ~333 (approx 20% of main drops).
    const doubleRateAgainstMain = doubleDrops / mainDrops;
    expect(doubleRateAgainstMain).toBeGreaterThan(0.16);
    expect(doubleRateAgainstMain).toBeLessThan(0.24);

    // As a fraction of total drops (main + double), 0.2 / 1.2 = ~16.7%.
    const doubleFractionOfTotal = doubleDrops / totalDrops;
    expect(doubleFractionOfTotal).toBeGreaterThan(0.13);
    expect(doubleFractionOfTotal).toBeLessThan(0.20);
  });

  it('is completely deterministic when seeded', () => {
    const randA = mulberry32(12345);
    const scheduleA = new BasinDropSchedule(randA);
    const sequenceA = [];
    for (let i = 0; i < 200; i++) {
      sequenceA.push(scheduleA.next());
    }

    const randB = mulberry32(12345);
    const scheduleB = new BasinDropSchedule(randB);
    const sequenceB = [];
    for (let i = 0; i < 200; i++) {
      sequenceB.push(scheduleB.next());
    }

    expect(sequenceA).toEqual(sequenceB);
  });

  it('computes visual stages: dry between drops, forms at spout, falls to water', () => {
    const tipY = 0.4;
    const waterY = 0.3;
    const interval = 8.0;

    // Between drops (remaining > 1.65s): spout is dry
    const dry = computeDropVisual(5.0, interval, tipY, waterY);
    expect(dry.opacity).toBe(0);
    expect(dry.landing).toBe(false);

    // Forming at spout (1.65s >= remaining > 0.45s)
    const forming = computeDropVisual(1.0, interval, tipY, waterY);
    expect(forming.opacity).toBe(0.9);
    expect(forming.y).toBe(tipY);
    expect(forming.landing).toBe(false);

    // Falling (0.45s >= remaining > 0)
    const falling = computeDropVisual(0.225, interval, tipY, waterY);
    expect(falling.opacity).toBe(0.9);
    expect(falling.y).toBeLessThan(tipY);
    expect(falling.y).toBeGreaterThan(waterY);
    expect(falling.landing).toBe(false);

    // Landing (remaining <= 0)
    const landing = computeDropVisual(0, interval, tipY, waterY);
    expect(landing.opacity).toBe(0.9);
    expect(landing.y).toBe(waterY);
    expect(landing.landing).toBe(true);
  });
});
