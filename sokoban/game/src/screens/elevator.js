/**
 * @file The elevator — platform batu (ART-DIRECTION §13.4, GAME-DESIGN
 * §7.3). A round stone platform rises along the axis of the floating stones,
 * through their openings, 3.2 s per floor (easeInOutSine); the camera rides
 * with it. As the platform passes each stone, that stone settles (4° turn, 3 cm
 * dip, back over 1.6 s with a soft overshoot) with a quiet stone knock.
 * The opening of the accordion travels with it: going up, each stone above
 * comes down onto the stack as the platform reaches it, so the knock is the
 * stone landing; going down, each stone rises as the platform leaves it.
 * Arrival settles with a 2 cm spring and a quiet D3 bell. Any key skips to arrival.
 */

import * as THREE from 'three';
import { setMoodPosition } from '../render/moods.js';
import { clamp, easeInOutSine } from '../render/math.js';
import { ROOF, shaftExit } from '../render/tower.js';
import { getProgress } from '../state/progress.js';
import { getTowerWorld, towerPoint } from '../world/tower-world.js';
import { levelView, floorMood, roman, two, accordionGap } from '../world/tower-views.js';
import { platformY, rideSeconds, floorStone, stoneLevelY, levelAtY, rideLifts, TOWERS, normalizeTower } from '../world/stone-layout.js';
import { reducedMotion } from '../state/settings.js';

const SETTLE = 0.5;

let ctx = null;
let world = null;
let ride = null;
let currentTower = 'hening';

/**
 * A ride to the courtyard turns the camera to its default azimuth on the way,
 * the short way round, so it arrives facing as the courtyard does (05d).
 */
function calcAzimuthDelta(startAzimuth, to) {
  if (to !== 0) return 0;
  let delta = (Math.PI / 4 - startAzimuth) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

/** The camera's azimuth now: eased with the platform on a ride to the courtyard. */
function azimuthNow() {
  if (!ride) return Math.PI / 4;
  if (reducedMotion() || ride.to !== 0) return ride.azimuth;
  const p = clamp(ride.t / ride.seconds, 0, 1);
  return ride.azimuth + ride.azimuthDelta * easeInOutSine(p);
}

/** World-space position of the platform's top at level L. */
const platformTop = (L) => {
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  const bp = towerDef.baseStone.position;
  return new THREE.Vector3(bp.x, stoneLevelY(L, currentTower), bp.z);
};

/**
 * @param {{ from: number, to: number, then?: 'floor'|'courtyard'|'ending',
 *   room?: number, litFloor?: number, azimuth?: number, walkToPlatform?: boolean, tower?: string }} params
 */
export function enter(c, params) {
  ctx = c;
  currentTower = normalizeTower(params.tower) || 'hening';
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  const roofIdx = towerDef.totalStones - 1;
  world = getTowerWorld(ctx.canvas);
  const progress = getProgress();
  if (world.progress !== progress) world.setProgress(progress);
  world.hover.visible = false;
  const t = world.getTower(currentTower);
  t.setFocusFloor(null);

  const from = params.from ?? 0;
  const to = params.to ?? 1;
  const azimuth = params.azimuth ?? Math.PI / 4;
  const totalSeconds = Math.max(0.1, rideSeconds(from, to, currentTower));
  const azimuthDelta = calcAzimuthDelta(azimuth, to);

  ride = {
    tower: currentTower,
    from,
    to,
    then: params.then ?? (to === 0 ? 'courtyard' : 'floor'),
    room: params.room ?? null,
    litFloor: params.litFloor ?? null,
    azimuth,
    azimuthDelta,
    t: 0,
    seconds: totalSeconds,
    phase: params.walkToPlatform ? 'boarding' : 'riding',
    settle: 0,
    settled: new Set(),
    lit: false,
  };

  for (let k = 0; k <= roofIdx; k++) t.setLevelPresence(k, 1);
  t.setPlatformLevel(from);
  liftStones(stoneLevelY(from, currentTower));

  const isH = currentTower === 'hening';
  const topMood = currentTower === 'benih' ? 1.15 : currentTower === 'tunas' ? 2.65 : 3;
  const target = to === 0 ? 0 : to >= roofIdx ? topMood : floorMood(progress, to, currentTower);
  setMoodPosition(target, !isH && to >= roofIdx);
  if (!isH && to >= roofIdx) t.setPlatformLit(true, true);

  const view = levelView(from, azimuth, currentTower);
  if (params.walkToPlatform) world.moveView(view);
  else world.setView(view);

  // Finish any walk first: its end may fade the wanderer, and the ride shows them.
  world.snapWalk();
  const w = world.wanderer;
  w.setOpacity(1);
  w.fadeTo = 1;
  w.cancelAction();
  w.idle = 0;

  if (params.walkToPlatform) {
    world.walkPath([platformTop(from)], {
      pace: 0.3,
      onDone: () => {
        world.faceCamera();
        ride.phase = 'riding';
      },
    });
  } else {
    w.root.position.copy(platformTop(from));
    world.faceCamera();
    w.shownYaw = w.yaw;
  }

  if (params.p != null || params.hold != null) {
    holdRide(params.p ?? params.hold);
  }

  ctx.hud.setPlace(
    to === 0
      ? (isH ? 'Halaman' : (currentTower === 'benih' ? 'Menara Benih' : 'Menara Tunas'))
      : to >= roofIdx
        ? (isH ? '' : `${currentTower.toUpperCase()} · PUNCAK`)
        : (isH ? `Lantai ${roman(to)}` : `${currentTower.toUpperCase()} · BATU ${two(to)}`),
  );
  ctx.hud.setVisible({ title: !isH || to < roofIdx, tools: false, counters: false, hint: false });
}

export function exit() {
  ctx = null;
  world = null;
  ride = null;
}

/** For QA: the ride in progress. */
export function inspect() {
  if (!ride) return null;
  return {
    tower: currentTower,
    from: ride.from,
    to: ride.to,
    then: ride.then,
    phase: ride.phase,
    level: ride.phase === 'boarding' ? ride.from : levelNow(),
    azimuth: azimuthNow(),
  };
}

export function resize() {
  if (world && ride) world.setView(levelView(levelNow(), azimuthNow(), currentTower));
}

/** QA hook: hold the ride at fraction p of its travel (for checks and screenshots). */
export function holdRide(p) {
  if (!ride) return;
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  const tTower = world.getTower(currentTower);
  const bp = towerDef.baseStone.position;
  ride.phase = 'held';
  const clampedP = clamp(p, 0, 1);
  ride.t = ride.seconds * clampedP;
  const curY = platformY(ride.from, ride.to, clampedP, currentTower);
  const curLevel = levelAtY(curY, currentTower);
  liftStones(curY);
  tTower.setPlatformY(curY);
  world.wanderer.root.position.set(bp.x, curY, bp.z);
  world.setView(levelView(curLevel, azimuthNow(), currentTower));
}

/**
 * The gap travels with the platform (§13.4): the stone above comes down to
 * meet it as it rises, and the stone it leaves rises as it goes down. With
 * reduced motion the stack is already as it will be on arrival.
 */
function liftStones(curY) {
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  const tTower = world.getTower(currentTower);
  const y = reducedMotion() ? floorStone(ride.to, currentTower).topY : curY;
  const gap = accordionGap(currentTower);
  tTower.setLifts(rideLifts(y, gap, currentTower), gap);
}

function yNow() {
  const p = clamp(ride.t / ride.seconds, 0, 1);
  return platformY(ride.from, ride.to, p, currentTower);
}

function levelNow() {
  return levelAtY(yNow(), currentTower);
}

function lightRing() {
  if (ride.lit || !ride.litFloor) return;
  ride.lit = true;
  world.getTower(currentTower).setBandLit(ride.litFloor, true);
  ctx.sound.bell(73.42, 0.09);
}

function arrive() {
  ride.phase = 'settling';
  ride.t = ride.seconds;
  ride.settle = 0;
  lightRing();
  // Temple bell on D3 (146.83 Hz), quiet
  ctx.sound.bell(146.83, 0.07);
  if (reducedMotion()) {
    depart();
  }
}

/** Every piece in its final place at once (a skip). */
function finishNow() {
  if (ride.phase === 'boarding') world.snapWalk();
  ride.t = ride.seconds;
  liftStones(stoneLevelY(ride.to, currentTower));
  if (ride.litFloor) {
    world.getTower(currentTower).setBandLit(ride.litFloor, true, true);
    if (!ride.lit) {
      ride.lit = true;
      ctx.sound.bell(73.42, 0.09);
    }
  }
  depart();
}

function depart() {
  const { then, to, room } = ride;
  const finalAzimuth = azimuthNow();
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  const roofIdx = towerDef.totalStones - 1;
  const tTower = world.getTower(currentTower);
  ride.phase = 'done';
  tTower.setActiveStone(to < roofIdx ? to : null, accordionGap(currentTower));
  tTower.setPlatformLevel(to);
  world.wanderer.root.position.copy(platformTop(to));
  if (then === 'floor') ctx.router.goto('floor', { tower: currentTower, floor: to, room, fromElevator: true, azimuth: finalAzimuth }, { instant: true });
  else if (then === 'ending') ctx.router.goto('ending', { tower: currentTower }, { instant: true });
  else ctx.router.goto('courtyard', { tower: currentTower, at: 'gerbang', fromElevator: true }, { instant: true });
}

export function update(dt, t) {
  if (ride.phase === 'riding') {
    const towerDef = TOWERS[currentTower] || TOWERS.hening;
    const tTower = world.getTower(currentTower);
    const bp = towerDef.baseStone.position;
    ride.t = Math.min(ride.seconds, ride.t + dt);
    const curY = yNow();
    const curLevel = levelAtY(curY, currentTower);
    liftStones(curY);

    // Check stones passed to trigger settling and quiet knock
    const maxK = Math.min(towerDef.stoneCount, ride.to);
    if (ride.to > ride.from) {
      for (let k = 1; k <= maxK; k++) {
        if (!ride.settled.has(k) && curY >= floorStone(k, currentTower).topY - 0.2) {
          ride.settled.add(k);
          if (!reducedMotion()) {
            tTower.triggerSettle(k);
            ctx.sound.stoneKnock?.();
          }
        }
      }
    } else {
      for (let k = towerDef.stoneCount; k >= Math.max(1, ride.to); k--) {
        if (!ride.settled.has(k) && curY <= floorStone(k, currentTower).topY + 0.2) {
          ride.settled.add(k);
          if (!reducedMotion()) {
            tTower.triggerSettle(k);
            ctx.sound.stoneKnock?.();
          }
        }
      }
    }

    if (ride.litFloor && curY >= floorStone(ride.litFloor, currentTower).topY + 0.5) lightRing();

    tTower.setPlatformY(curY);
    world.wanderer.root.position.set(bp.x, curY, bp.z);
    world.setView(levelView(curLevel, azimuthNow(), currentTower));

    if (ride.t >= ride.seconds) arrive();
  } else if (ride.phase === 'settling') {
    if (reducedMotion()) {
      depart();
      return;
    }
    const towerDef = TOWERS[currentTower] || TOWERS.hening;
    const tTower = world.getTower(currentTower);
    const bp = towerDef.baseStone.position;
    ride.settle += dt;
    // 2 cm overshoot, then rest: damped spring
    const s = ride.settle;
    const bump = 0.02 * Math.exp(-6 * s) * Math.sin(10 * s);
    const targetY = floorStone(ride.to, currentTower).topY;
    tTower.setPlatformY(targetY, bump);
    world.wanderer.root.position.set(bp.x, targetY + bump, bp.z);
    world.setView(levelView(levelNow(), azimuthNow(), currentTower));
    if (ride.settle >= SETTLE) depart();
  }

  if (world) {
    world.update(dt, t);
    world.render();
  }
}

export const input = {
  onAnyKey() {
    if (ride && ride.phase !== 'done') finishNow();
  },
  onPointerDown() {
    if (ride && ride.phase !== 'done') finishNow();
  },
};
