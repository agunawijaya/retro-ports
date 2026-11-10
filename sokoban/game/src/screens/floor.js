/**
 * @file Lantai — a floor of the tower, where the player picks a room
 * (ART-DIRECTION §13.5, GAME-DESIGN §7.4). Ten niches stand on the rim
 * at 36° intervals; the camera orbits the axis in 36° steps so one faces
 * the player at a time, and the wanderer walks along the rim to stand on
 * the current niche's target, or steps to the central platform to choose
 * elevator rides.
 */

import * as THREE from 'three';
import { setMoodPosition } from '../render/moods.js';
import { easeInOutSine } from '../render/math.js';
import { ROOF, roomState } from '../render/tower.js';
import { getProgress, openFloors, stoneOf } from '../state/progress.js';
import { reducedMotion, getSettings } from '../state/settings.js';
import { getSessionMode } from '../state/mode.js';
import { getTowerWorld } from '../world/tower-world.js';
import { levelView, floorMood, roman, two, accordionGap } from '../world/tower-views.js';
import { createCaption, createChoiceCaption } from '../ui/veil.js';
import { niche, nicheAzimuth, floorStone, NICHE_COUNT, TOWERS, normalizeTower, roomsOnStone } from '../world/stone-layout.js';
import { createRoomPreview } from '../ui/room-preview.js';

let ctx = null;
let world = null;
let floor = 1;
let index = 0;
let currentTower = 'hening';
/** The camera's azimuth goal, kept continuous so it never spins the long way round. */
let azimuth = 0;
let caption = null;
let platformCaption = null;
let preview = null;
let entering = null;
/** Where the wanderer stands (05c): at the current niche on the rim, or on the platform. */
let at = 'niche';

const HINT_NICHE = '← → ceruk · ↑ platform · enter masuk · esc halaman';
const HINT_PLATFORM = '↑ ↓ naik / turun · ← → kembali ke ceruk';
const HEAD = new THREE.Vector3();

const roomOf = (i) => {
  if (currentTower === 'hening') return (floor - 1) * 10 + i + 1;
  const rooms = roomsOnStone(currentTower, floor);
  return rooms[i] ?? (floor - 1) * 15 + i + 1;
};

/** Base position of the current tower in world space. */
const towerBase = () => (TOWERS[currentTower] || TOWERS.hening).baseStone.position;

/** The wanderer waits on the current niche's target on the rim (§13.5). */
const standPoint = (i) => {
  const bp = towerBase();
  const n = niche(floor, i, currentTower);
  return new THREE.Vector3(bp.x + n.target.x, floorStone(floor, currentTower).topY, bp.z + n.target.z);
};

/** Platform center at this floor's top surface. */
const platformPoint = () => {
  const bp = towerBase();
  const stone = floorStone(floor, currentTower);
  return new THREE.Vector3(bp.x + stone.centre.x, stone.topY, bp.z + stone.centre.z);
};

/** The azimuth equivalent to `a` that is nearest to `near`. */
function nearest(a, near) {
  return a + Math.round((near - a) / (Math.PI * 2)) * Math.PI * 2;
}

/** The floor above is open (Lantai V's way up is the ending's, from the results card). */
const canRideUp = () => {
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  return floor < Math.min(towerDef.stoneCount, openFloors(getProgress(), currentTower));
};

/** The platform's rides from this floor, as its caption lists them (05c). */
function rides() {
  const list = [];
  const isH = currentTower === 'hening';
  if (canRideUp()) {
    list.push({ id: 'up', label: isH ? `↑ naik ke Lantai ${roman(floor + 1)}` : `↑ naik ke Batu ${two(floor + 1)}` });
  }
  list.push({ id: 'down', label: floor === 1 ? '↓ turun ke halaman' : (isH ? `↓ turun ke Lantai ${roman(floor - 1)}` : `↓ turun ke Batu ${two(floor - 1)}`) });
  return list;
}

/** A ride chosen on the platform; up to a floor still closed, the wanderer shrugs. */
function choose(id) {
  if (id === 'down') ride(floor - 1);
  else if (canRideUp()) ride(floor + 1);
  else world.wanderer.perform('shrug');
}

/**
 * @param {{ floor: number, room?: number, fromElevator?: boolean, azimuth?: number, tower?: string }} params
 */
export function enter(c, params) {
  ctx = c;
  entering = null;
  at = 'niche';
  currentTower = normalizeTower(params.tower) || 'hening';
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  floor = params.floor ?? 1;
  world = getTowerWorld(ctx.canvas);
  const progress = getProgress();
  if (world.progress !== progress) world.setProgress(progress);

  const t = world.getTower(currentTower);
  t.setActiveStone(floor, accordionGap(currentTower));
  for (let k = 0; k <= towerDef.totalStones - 1; k++) t.setLevelPresence(k, 1);
  t.setPlatformLevel(floor);
  t.setFocusFloor(floor);
  t.setPlatformLit(false, true);

  const rooms = roomsOnStone(currentTower, floor);
  const nicheCount = towerDef.nicheCount(floor);
  const asked = params.room && stoneOf(params.room, currentTower) === floor ? rooms.indexOf(params.room) : null;
  let firstOpen = -1;
  for (let i = 0; i < nicheCount; i++) {
    if (roomState(progress, roomOf(i), currentTower) === 'open') {
      firstOpen = i;
      break;
    }
  }
  index = (asked != null && asked >= 0) ? asked : (firstOpen >= 0 ? firstOpen : 0);

  setMoodPosition(floorMood(progress, floor, currentTower), !params.fromElevator);
  const from = params.azimuth ?? world.view.azimuth;
  azimuth = nearest(nicheAzimuth(index, currentTower), from);
  const view = levelView(floor, azimuth, currentTower);
  if (params.fromElevator) world.moveView(view, null, reducedMotion() ? 60 : 3);
  else world.setView(view);

  world.snapWalk();
  const w = world.wanderer;
  w.setOpacity(1);
  w.fadeTo = 1;
  w.cancelAction();
  w.idle = 0;

  if (params.fromElevator && !reducedMotion()) {
    // Off the platform, across the stone surface onto the target on the rim.
    w.root.position.copy(platformPoint());
    const goal = standPoint(index);
    world.walkPath([goal], {
      pace: 0.3,
      onDone: faceAlcove,
    });
  } else {
    w.root.position.copy(standPoint(index));
    faceAlcove();
    w.shownYaw = w.yaw;
  }

  caption = createCaption({ below: true });
  platformCaption = createChoiceCaption('platform batu', choose);
  preview = createRoomPreview();

  ctx.hud.setHint(HINT_NICHE);
  ctx.hud.setVisible({ title: true, tools: false, counters: false, hint: getSettings().hints });
  showCurrent();
}

export function exit() {
  // Finish any walk before teardown: its onDone (faceAlcove, faceCamera) reads
  // this screen's world, and the next screen's enter() snaps walks (06d fix 3).
  world?.snapWalk?.();
  const t = world?.getTower?.(currentTower) ?? world?.tower;
  t?.setFocusFloor(null);
  t?.setPlatformLit(false, true);
  if (world?.hover) world.hover.visible = false;
  caption?.dispose();
  caption = null;
  platformCaption?.dispose();
  platformCaption = null;
  preview?.dispose();
  preview = null;
  ctx?.hud?.setVisible({ hint: false });
  ctx?.hud?.setHint();
  ctx = null;
  world = null;
}

/** For QA: the floor in view, the niche in focus, and every niche's state. */
export function inspect() {
  if (!world) return null;
  const t = world.getTower(currentTower);
  const items = t.focus?.items ?? [];
  const pScreen = world.toScreen(platformPoint());
  const bp = towerBase();
  const plat = platformPoint();
  return {
    tower: currentTower,
    floor,
    index,
    room: roomOf(index),
    alcoves: items.map((it) => ({ room: it.room, state: it.state, lit: !!it.object?.isLit })),
    ringsLit: t.bands.map((b, k) => (k >= 1 && b.litTarget > 0 ? k : null)).filter(Boolean),
    walking: world.walking,
    at,
    choices: rides().map((r) => r.id),
    platformScreen: { x: Math.round(pScreen.x), y: Math.round(pScreen.y) },
    preview: preview?.isVisible() ?? false,
    // Where the wanderer stands, where the platform's top is, and where the
    // tower's axis runs (06d fix 1: the three must agree, on every tower).
    pos: { x: world.wanderer.root.position.x, y: world.wanderer.root.position.y, z: world.wanderer.root.position.z },
    platform: { x: plat.x, y: plat.y, z: plat.z },
    axis: { x: bp.x, z: bp.z },
  };
}

export function resize() {
  if (world) {
    const t = world.getTower(currentTower);
    t.setActiveStone(floor, accordionGap(currentTower));
    world.setView(levelView(floor, azimuth, currentTower));
  }
}

function faceAlcove() {
  const bp = towerBase();
  const n = niche(floor, index, currentTower);
  world.faceToward(new THREE.Vector3(bp.x + n.object.x, floorStone(floor, currentTower).topY, bp.z + n.object.z));
}

function showCurrent() {
  const bp = towerBase();
  const n = niche(floor, index, currentTower);
  if (currentTower === 'hening') {
    ctx.hud.setPlace(`Lantai ${roman(floor)} · Ruang ${two(roomOf(index))}`);
  } else {
    const towerName = currentTower.toUpperCase();
    ctx.hud.setPlace(`${towerName} · BATU ${two(floor)} · RUANG ${String(roomOf(index)).padStart(3, '0')}`);
  }
  const hover = world.hover;
  hover.visible = at === 'niche';
  hover.position.set(bp.x + n.target.x, floorStone(floor, currentTower).topY + 0.008, bp.z + n.target.z);
}

/** The caption under the niche: its number, and its records once solved. */
function captionText() {
  const room = roomOf(index);
  const mode = getSessionMode();
  const p = getProgress();
  const rec = currentTower === 'hening'
    ? p.solved?.[room]?.[mode]
    : p.towers?.[currentTower]?.solved?.[String(room)]?.[mode];
  const name = currentTower === 'hening'
    ? `ruang ${two(room)}`
    : `ruang ${String(room).padStart(3, '0')}`;
  return { name, detail: rec ? `${rec.steps} langkah · ${rec.pushes} dorongan` : '' };
}

// --- the rim and the platform ------------------------------------------------------

/** Off the rim to the platform in the middle, where the rides are chosen (05c). */
function walkToPlatform() {
  if (entering || at === 'platform') return;
  at = 'platform';
  world.hover.visible = false;
  world.getTower(currentTower).setPlatformLit(true);
  ctx.hud.setHint(HINT_PLATFORM);
  world.wanderer.cancelAction();
  world.walkPath([platformPoint()], { pace: 0.3, onDone: () => world.faceCamera() });
}

/** For QA: the wanderer on the platform (at once with reduced motion). */
export function toPlatform() {
  walkToPlatform();
  if (reducedMotion()) world.snapWalk();
}

function leavePlatform() {
  at = 'niche';
  world.getTower(currentTower).setPlatformLit(false);
  ctx.hud.setHint(HINT_NICHE);
}

/** Walks `path` to niche `i`, the camera turning to face it. */
function walkToNiche(i, path) {
  index = i;
  azimuth = nearest(nicheAzimuth(index, currentTower), world.view.azimuth);
  world.moveView({ azimuth }, null, reducedMotion() ? 60 : 5.5);
  world.wanderer.cancelAction();
  world.walkPath(path, { pace: 0.3, onDone: faceAlcove });
  showCurrent();
}

/** Steps `delta` niches round the rim (→ is +1); from the platform, by way of the current niche. */
function select(delta) {
  if (entering || !delta) return;
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  const nicheCount = towerDef.nicheCount(floor);
  const path = [];
  if (at === 'platform') {
    leavePlatform();
    path.push(standPoint(index));
  }
  let i = index;
  for (let k = 0; k < Math.abs(delta); k++) {
    i = (i + Math.sign(delta) + nicheCount) % nicheCount;
    path.push(standPoint(i));
  }
  walkToNiche(i, path);
}

/** Rides to floor `to` (0 is the courtyard), walking to the platform first if need be. */
function ride(to) {
  if (entering) return;
  const go = () => ctx.router.goto('elevator', { tower: currentTower, from: floor, to, then: to === 0 ? 'courtyard' : 'floor', azimuth }, { instant: true });
  if (at === 'platform' && !world.walking) {
    go();
    return;
  }
  walkToPlatform();
  world.walkPath([platformPoint()], { pace: 0.3, onDone: go });
}

/** Enter the niche's room: its object rises, then the room fades in. */
function enterRoom() {
  if (entering) return;
  const room = roomOf(index);
  const state = roomState(getProgress(), room, currentTower);
  if (state === 'locked') {
    world.wanderer.perform('shrug');
    return;
  }
  world.snapWalk();
  faceAlcove();
  const t = world.getTower(currentTower);
  const item = t.focus?.items[index];
  entering = { item, t: 0, room };
  if (reducedMotion()) go();
}

function go() {
  const { room } = entering;
  entering.t = Infinity;
  ctx.router.goto('room', { tower: currentTower, room }, { crossfade: 0.8 });
}

/** The niche whose object is nearest a screen point, within 90 px, or -1. */
function nicheAt(x, y) {
  let best = -1;
  let bestD = 90;
  const bp = towerBase();
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  const nicheCount = towerDef.nicheCount(floor);
  for (let i = 0; i < nicheCount; i++) {
    const n = niche(floor, i, currentTower);
    const p = world.toScreen(new THREE.Vector3(bp.x + n.object.x, floorStone(floor, currentTower).topY + 0.5, bp.z + n.object.z));
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/** Whether a screen point lands on the platform (r 0.8 at the stone's top). */
function onPlatform(x, y) {
  const bp = towerBase();
  const stone = floorStone(floor, currentTower);
  const hit = world.pointerOnPlane(x, y, stone.topY);
  return !!hit && Math.hypot(hit.x - (bp.x + stone.centre.x), hit.z - (bp.z + stone.centre.z)) <= 0.8;
}

export const input = {
  onDirection(d) {
    if (d === 1) select(1);
    else if (d === 3) select(-1);
    else if (at === 'niche') {
      if (d === 0) walkToPlatform();
    } else if (!world.walking) {
      if (d === 0) choose('up');
      else if (d === 2) choose('down');
    }
  },
  onConfirm() {
    if (at === 'niche') enterRoom();
  },
  onSkip() {
    if (world.walking) world.snapWalk();
    else if (at === 'niche') enterRoom();
  },
  onBack() {
    ride(0);
  },
  // A tap on the platform walks there; on the platform its rides are the
  // caption's choices, and a tap on a niche walks back to the rim.
  onPointerDown(x, y) {
    if (entering) return;
    if (onPlatform(x, y)) {
      walkToPlatform();
      return;
    }
    const best = nicheAt(x, y);
    if (best < 0) return;
    if (at === 'platform') {
      leavePlatform();
      walkToNiche(best, [standPoint(best)]);
    } else if (best === index) {
      enterRoom();
    } else {
      let delta = (best - index + NICHE_COUNT) % NICHE_COUNT;
      if (delta > 5) delta -= NICHE_COUNT;
      select(delta);
    }
  },
};

// --- frame ------------------------------------------------------------------------------

export function update(dt, t) {
  if (entering && entering.t !== Infinity) {
    entering.t += dt;
    if (entering.item) entering.item.rise = easeInOutSine(Math.min(1, entering.t / 0.6)) * 0.45;
    if (entering.t >= 0.6) go();
  }
  world.update(dt, t);

  const p = world.toScreen(standPoint(index));
  const { name, detail } = captionText();
  const hasDesktopHint = currentTower !== 'hening' && window.innerWidth > 720 && window.innerHeight > 480 && getSettings().hints;
  const idle = !world.walking && !entering && at !== 'platform';
  // Set the content before measuring, so the clamp below uses its real height.
  if (idle) caption.show(name, detail);
  // The caption hangs below its anchor; with the desktop hint line at the
  // bottom of the screen the two must never overlap (06d fix 2, defect 1):
  // the caption's bottom edge stays above the hint's top, at any height.
  const captionY = hasDesktopHint
    ? Math.min(p.y + 8, ctx.hud.hintTop() - caption.root.offsetHeight - 8)
    : p.y + 14;
  caption.place(p.x, captionY);
  if (!idle) {
    caption.hide();
    preview?.hide();
  } else {
    const room = roomOf(index);
    const st = roomState(getProgress(), room, currentTower);
    const mood = floorMood(getProgress(), floor, currentTower);
    preview?.update({
      tower: currentTower,
      room,
      state: st,
      moodIdx: mood,
      captionPos: { x: p.x, y: captionY },
    });
  }

  // The platform's caption stands over the wanderer's head while they wait there.
  const stone = floorStone(floor, currentTower);
  const towerDef = TOWERS[currentTower] || TOWERS.hening;
  const bp = towerDef.baseStone.position;
  const head = world.toScreen(HEAD.set(bp.x + stone.centre.x, stone.topY + 1.35, bp.z + stone.centre.z));
  platformCaption.place(head.x, head.y);
  if (world.walking || entering || at !== 'platform') platformCaption.hide();
  else platformCaption.show(rides());

  world.render();
}
