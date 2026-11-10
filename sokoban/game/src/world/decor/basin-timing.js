/**
 * @file Basin drop interval and timing logic (prompt 05d §4, ART-DIRECTION §10b.1).
 *
 * Each basin waits a random interval between drops, from env.rand (seeded,
 * so a room replays the same). Uniform between 4 and 12 s, with a one-in-five
 * chance of a quick second drop 0.35–0.6 s after the first.
 * The visible drop forms at the spout over the last 1.2 s before it falls,
 * falls for the last 0.45 s, and the ripple and sound.drip() come at the moment
 * it reaches the water. Between drops the spout is dry.
 */

import { clamp, lerp } from '../../render/math.js';

export const MAIN_MIN = 4.0;
export const MAIN_MAX = 12.0;
export const DOUBLE_MIN = 0.35;
export const DOUBLE_MAX = 0.6;
export const FALL_DURATION = 0.45;
export const FORM_DURATION = 1.2;

/**
 * Draws the next drop interval.
 * @param {{ pendingDouble?: boolean }} [state]
 * @param {() => number} rand PRNG returning [0, 1)
 * @returns {{ interval: number, isDouble: boolean }}
 */
export function drawDropInterval(state, rand) {
  if (state?.pendingDouble) {
    state.pendingDouble = false;
    const interval = DOUBLE_MIN + rand() * (DOUBLE_MAX - DOUBLE_MIN);
    return { interval, isDouble: true };
  }
  const interval = MAIN_MIN + rand() * (MAIN_MAX - MAIN_MIN);
  const isDouble = rand() < 0.2;
  if (state) state.pendingDouble = isDouble;
  return { interval, isDouble: false };
}

/**
 * Stateful drop interval schedule for a single basin.
 */
export class BasinDropSchedule {
  /**
   * @param {() => number} [rand]
   */
  constructor(rand = Math.random) {
    this.rand = rand;
    this.state = { pendingDouble: false };
  }

  next() {
    return drawDropInterval(this.state, this.rand);
  }
}

/**
 * Computes the vertical drop position and opacity given time remaining until landing.
 * @param {number} remaining Time remaining in seconds until water impact
 * @param {number} interval Total duration of this drop interval
 * @param {number} tipY Spout tip Y coordinate
 * @param {number} waterY Water surface Y coordinate (default 0.3)
 * @returns {{ y: number, opacity: number, landing: boolean }}
 */
export function computeDropVisual(remaining, interval, tipY, waterY = 0.3) {
  if (remaining <= 0) {
    return { y: waterY, opacity: 0.9, landing: true };
  }
  const tFall = Math.min(FALL_DURATION, interval);
  const tForm = Math.min(FORM_DURATION, Math.max(0, interval - tFall));
  const tVisible = tFall + tForm;

  if (remaining <= tFall) {
    const p = clamp(1 - remaining / tFall, 0, 1);
    const y = lerp(tipY, waterY, p * p);
    return { y, opacity: 0.9, landing: false };
  }
  if (remaining <= tVisible) {
    return { y: tipY, opacity: 0.9, landing: false };
  }
  return { y: tipY, opacity: 0, landing: false };
}
