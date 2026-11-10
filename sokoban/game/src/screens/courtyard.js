/**
 * @file Halaman — the courtyard lobby and young tower base stones (ART-DIRECTION §13.3, §13.13, §13.14, GAME-DESIGN
 * §7.2, §4.3). There is no menu: the wanderer walks, exactly as in a room, and
 * each place is used by standing in front of it.
 * Reuses the courtyard walk, caption, and card code across all three towers.
 */

import * as THREE from 'three';
import { createGame } from '../core/game.js';
import { findPath } from '../core/path.js';
import { DIR_NAMES } from '../core/level.js';
import { screenToGrid } from '../render/camera.js';
import { cellX, cellZ } from '../render/board.js';
import { setMoodPosition } from '../render/moods.js';
import { getProgress, nextRoom, floorOf, stoneOf, getDailyRoom } from '../state/progress.js';
import { getTowerWorld } from '../world/tower-world.js';
import { courtyardView, accordionGap, levelView, two } from '../world/tower-views.js';
import { courtyardLevel, PLACES, COURTYARD_START, TOWER_Z } from '../world/places.js';
import {
  baseStonePlaces,
  baseStoneLevel,
  baseStoneCellPoint,
  BENIH_BASE_PLACES,
  TUNAS_BASE_PLACES,
} from '../world/base-stone.js';
import { COURTYARD, TOWERS, normalizeTower } from '../world/stone-layout.js';
import { createCaption } from '../ui/veil.js';
import { showWholeTower } from './title.js';
import { getSolution } from '../data/solutions.js';
import { resetSessionMode, setSessionMode } from '../state/mode.js';
import { reducedMotion } from '../state/settings.js';
import { easeInOutSine } from '../render/math.js';

const STEP = { walk: 0.24, run: 0.15 };
const ISO = Math.PI / 4;

let ctx = null;
let world = null;
let game = null;
let caption = null;
/** Buffered steps: one key press, or a tapped path. */
let queue = [];
let stepping = false;
let arriving = false;
/** The place used last: the wanderer comes back to it (§13.3). */
let lastPlace = null;
let leaving = false;
/** Set while the wanderer waits on a young tower's platform for the mode
 *  choice: the Gerbang cell he walked in from, to walk back to on Esc (§13.14). */
let gateReturn = null;
/** True while the wanderer walks between the Gerbang cell and the platform on
 *  a young base stone (a key then only finishes the walk — it is not a use). */
let gateWalking = false;
let idleTimer = 0;
/** Seconds left of the title's descent, while the stack opens above the courtyard. */
let descendTimer = 0;
const DESCEND = 2.4;

let currentArea = 'halaman'; // 'halaman' | 'benih' | 'tunas'

function activePlaces() {
  if (currentArea === 'benih' || currentArea === 'tunas') {
    return baseStonePlaces(currentArea);
  }
  return PLACES;
}

const cellPoint = ({ r, c }) => {
  if (currentArea === 'benih' || currentArea === 'tunas') {
    return baseStoneCellPoint(r, c, currentArea);
  }
  return new THREE.Vector3(cellX(c), 0, cellZ(r));
};

const placeAt = (r, c) => activePlaces().find((p) => p.cells.some(([pr, pc]) => pr === r && pc === c));

/** Every cell a place answers from: one for passages, several for places you can walk around (§13.3). */
const placeCells0 = (p) => p.activationCells ?? (p.activation ? [p.activation] : p.tile ? [p.tile] : []);
const placeOnTile = ({ r, c }) => activePlaces().find((p) => placeCells0(p).some((a) => a.r === r && a.c === c));

/** The activation cell of `place` nearest the wanderer (§13.3: a key or a tap walks to the nearest one). */
function nearestActivationCell(place) {
  const cells = placeCells0(place);
  const me = game?.state.player;
  if (!me || cells.length < 2) return cells[0];
  let best = cells[0];
  let bestD = Infinity;
  for (const a of cells) {
    const d = Math.abs(a.r - me.r) + Math.abs(a.c - me.c);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return best;
}

function placeCentre(p) {
  if (!p.cells.length) return cellPoint(p.activation ?? p.tile);
  const n = p.cells.length;
  const r = p.cells.reduce((s, [a]) => s + a, 0) / n;
  const c = p.cells.reduce((s, [, b]) => s + b, 0) / n;
  return cellPoint({ r, c });
}

function placeTop(p) {
  if (currentArea === 'halaman') {
    return new THREE.Vector3(...p.top);
  }
  // placeCentre's point stands on the base stone's top (y −1.8); the caption's
  // height is above *that*, the same as on the Halaman. (06d fix 4: these were
  // absolute Halaman heights, so every base-stone caption floated 1.8 too high —
  // in the iso view that lands further back on screen, away from its place.)
  const pt = placeCentre(p);
  if (p.id === 'gerbang') pt.y += 1.4;
  else if (p.id === 'ruang-hari-ini') pt.y += 1.1;
  else if (p.id === 'prasasti') pt.y += 1.1;
  else pt.y += 0.55;
  return pt;
}

/**
 * @param {{ descend?: boolean, at?: string, fromElevator?: boolean, tower?: string, atPlayer?: {r:number, c:number}, yaw?: number }} params
 */
export function enter(c, params = {}) {
  ctx = c;
  leaving = false;
  gateReturn = null;
  gateWalking = false;
  queue = [];
  stepping = false;
  arriving = false;
  idleTimer = 0;
  resetSessionMode();
  world = getTowerWorld(ctx.canvas);
  world.setProgress(getProgress());
  showWholeTower(world);
  world.courtyard?.setTitleMode?.(false);
  setMoodPosition(0, (!params.descend && !params.fromElevator) || reducedMotion());

  const requestedTower = params.tower ? normalizeTower(params.tower) : null;
  if (requestedTower && requestedTower !== 'hening') {
    currentArea = requestedTower;
  } else {
    currentArea = 'halaman';
  }

  const places = activePlaces();
  const placeId = params.at ?? lastPlace;
  const place = places.find((p) => p.id === placeId);

  let defaultStart;
  if (currentArea === 'halaman') {
    defaultStart = COURTYARD_START;
  } else {
    defaultStart = params.fromElevator ? { r: 5, c: 3 } : (currentArea === 'benih' ? { r: 5, c: 5 } : { r: 5, c: 1 });
  }

  const tileOfPlace = place ? (place.activation ?? place.tile) : null;
  const start = params.atPlayer ? params.atPlayer : (params.descend || !tileOfPlace ? defaultStart : tileOfPlace);

  const level = currentArea === 'halaman' ? courtyardLevel() : baseStoneLevel(currentArea, start);
  level.start = { ...start };
  game = createGame(level);

  // Finish any walk first
  world.snapWalk();
  const w = world.wanderer;
  w.cancelAction();
  w.setOpacity(1);
  w.fadeTo = 1;

  if (currentArea !== 'halaman') {
    const t = world.getTower(currentArea);
    t.setActiveStone(0, accordionGap(currentArea));
    world.setView(levelView(0, ISO, currentArea));
    if (params.fromElevator && !reducedMotion()) {
      // §13.14 row 1 (06d fix 3): coming down to the base stone, the wanderer
      // walks off the platform out through the torii and stops on the Gerbang
      // cell — the same arrival walk Menara Hening uses into the Halaman; he
      // never jumps or snaps off the platform. Any key snaps it to the end.
      const bp = (TOWERS[currentArea] || TOWERS.benih).baseStone.position;
      const by = bp.y ?? 0;
      const passage = new THREE.Vector3(bp.x, by, bp.z + 1.08);
      arriving = true;
      w.root.position.set(bp.x, by, bp.z);
      w.yaw = w.shownYaw = Math.atan2(passage.x - bp.x, passage.z - bp.z);
      world.walkPath([passage, cellPoint(start)], {
        pace: 0.36,
        onDone: () => {
          arriving = false;
          world.faceToward(passage);
        },
      });
    } else {
      w.root.position.copy(cellPoint(start));
      if (params.yaw != null) {
        w.yaw = w.shownYaw = params.yaw;
      } else if (place) {
        world.faceToward(placeCentre(place));
      } else {
        world.faceCamera();
      }
      w.shownYaw = w.yaw;
    }
    w.idle = 0;

    caption = createCaption();
    ctx.hud.setPlace(currentArea === 'benih' ? 'Menara Benih' : 'Menara Tunas');
    ctx.hud.setVisible({ title: true, tools: false, counters: false, hint: false });
    world.courtyard?.syncGardens?.(getProgress(), true);
    return;
  }

  const arrivingFromElevator = params.fromElevator && !reducedMotion();
  if (arrivingFromElevator) {
    arriving = true;
    w.root.position.set(0, 0, 0);
    world.faceToward(new THREE.Vector3(0, 0, 1));
    w.shownYaw = w.yaw;
    walkOffPlatform(start);
  } else if (!params.descend || reducedMotion()) {
    w.root.position.copy(cellPoint(start));
    if (params.yaw != null) {
      w.yaw = w.shownYaw = params.yaw;
    } else if (place) {
      world.faceToward(params.at === 'gerbang' ? cellPoint({ r: 5, c: 4 }) : placeCentre(place));
    } else {
      world.faceCamera();
    }
    w.shownYaw = w.yaw;
  }
  w.idle = 0;

  if (params.descend && !reducedMotion()) {
    descendTimer = DESCEND;
    world.tower.setActiveStone(null, accordionGap());
    world.moveView(courtyardView(), DESCEND);
  } else {
    descendTimer = 0;
    world.tower.setActiveStone(0, accordionGap());
    if (params.descend || (params.fromElevator && reducedMotion())) world.moveView(courtyardView(), 0.3);
    else world.setView(courtyardView());
  }

  caption = createCaption();
  ctx.hud.setPlace('Halaman');
  ctx.hud.setVisible({ title: true, tools: false, counters: false, hint: false });
  world.courtyard?.syncGardens?.(getProgress(), true);
}

export function exit() {
  arriving = false;
  caption?.dispose();
  caption = null;
  ctx = null;
  world = null;
}

function walkOffPlatform(destination) {
  world.walkPath([new THREE.Vector3(0, 0, 1), cellPoint(destination)], {
    pace: 0.36,
    onDone: () => {
      arriving = false;
      world.faceToward(cellPoint({ r: 5, c: 4 }));
    },
  });
}

export function inspect() {
  if (!world) return null;
  const pl = standingAt();
  let captionText = null;
  if (caption?.visible && pl) {
    if (pl.id === 'ruang-hari-ini') {
      const daily = getDailyRoom(getProgress(), currentArea);
      captionText = daily != null
        ? `ruang hari ini · batu ${two(stoneOf(daily, currentArea))} · ruang ${String(daily).padStart(3, '0')}`
        : 'semua ruang terbuka sudah selesai';
    } else {
      captionText = pl.name;
    }
  }

  // Alias id for compatibility with 06b checks
  let placeAlias = pl?.id ?? null;
  if (currentArea !== 'halaman') {
    if (pl?.id === 'gerbang') placeAlias = 'gerbang';
    else if (pl?.id === 'jembatan') placeAlias = 'bridge';
  }

  return {
    area: currentArea,
    tower: currentArea,
    cell: game ? { ...game.state.player } : null,
    pos: { x: world.wanderer.root.position.x, y: world.wanderer.root.position.y, z: world.wanderer.root.position.z },
    azimuth: world.view.azimuth,
    walking: stepping || world.walking || arriving,
    arriving,
    place: placeAlias,
    caption: captionText,
    // Every active place's caption anchor in screen pixels, plus its raw
    // world height (06d fix 4: the text-overlap check measures the
    // caption's box against the screen position, and — independently of
    // that, since both come from `caption.place` and here alike — checks
    // `worldY` is below the Halaman's ground on a base stone, catching the
    // fixed bug (the anchor at the Halaman's absolute height) even though
    // the screen-pixel comparison above cannot).
    placeAnchors: activePlaces().map((p) => {
      const top = placeTop(p);
      const s = world.toScreen(top);
      return { id: p.id, x: s.x, y: s.y, worldY: top.y };
    }),
    engravings: (world.progress.floorsLit ?? []).length,
    idle: idleTimer,
  };
}

export function resize() {
  if (world) {
    if (currentArea && currentArea !== 'halaman') {
      const t = world.getTower(currentArea);
      t.setActiveStone(0, accordionGap(currentArea));
      world.setView(levelView(0, ISO, currentArea));
    } else {
      world.tower.setActiveStone(0, accordionGap());
      world.setView(courtyardView());
    }
  }
}

/** QA hook: screen pixels of a walk-grid cell's centre in the active area (for flow taps). */
export function cellScreen(r, c) {
  if (!world) return null;
  return world.toScreen(cellPoint({ r, c }));
}

// --- walking --------------------------------------------------------------------------

function tryStep(dir, kind = 'walk') {
  if (!game) return false;
  const result = game.move(dir);
  const w = world.wanderer;
  if (result.kind === 'blocked-wall') {
    const [dr, dc] = dir;
    w.faceDir(dr, dc);
    w.perform('bump');
    ctx.sound.thump(110, 0.05);
    queue = [];
    return false;
  }
  w.cancelAction();
  stepping = true;
  ctx.sound.step();
  world.walkPath([cellPoint(result.to)], {
    pace: STEP[kind],
    kind,
    onDone: () => {
      stepping = false;
      const next = queue.shift();
      if (next) tryStep(next.dir, next.kind);
      else arrived();
    },
  });
  return true;
}

function walkTo(cell) {
  if (!game) return false;
  const dirs = findPath(game, cell);
  if (!dirs) return false;
  if (!dirs.length) {
    arrived();
    return true;
  }
  const kind = dirs.length > 2 ? 'run' : 'walk';
  queue = dirs.map((name) => ({ dir: DIR_NAMES[name], kind }));
  if (!stepping) {
    const next = queue.shift();
    tryStep(next.dir, next.kind);
  }
  return true;
}

function arrived() {
  const place = placeOnTile(game.state.player);
  if (place) world.faceToward(placeCentre(place));
}

const standingAt = () => (stepping || arriving || !game ? null : placeOnTile(game.state.player));

// --- using a place ----------------------------------------------------------------------

function use(place) {
  if (leaving) return;
  idleTimer = 0;
  lastPlace = place.id;
  world.faceToward(placeCentre(place));

  if (currentArea !== 'halaman') {
    if (place.id === 'gerbang') {
      // §13.14 row 1 (06d fix 3): through the torii onto the platform first,
      // then the mode choice, then the ride. Esc walks him back out.
      const t = currentArea;
      const w = world.wanderer;
      const bp = (TOWERS[t] || TOWERS.benih).baseStone.position;
      const by = bp.y ?? 0;
      const passage = new THREE.Vector3(bp.x, by, bp.z + 1.08);
      gateWalking = true;
      world.walkPath([passage, new THREE.Vector3(bp.x, by, bp.z)], {
        pace: 0.36,
        onDone: () => {
          gateWalking = false;
          gateReturn = { ...place.activation };
          ctx.onGateChoice = (chosenMode) => {
            gateReturn = null;
            setSessionMode(chosenMode);
            leaving = true;
            setTimeout(() => { if (ctx) w.fadeTo = 0; }, 450);
            const floor = stoneOf(nextRoom(getProgress(), t), t);
            ctx.router.goto('elevator', { tower: t, from: 0, to: floor, then: 'floor' });
          };
          ctx.router.open('gate-choice');
        },
      });
    } else if (place.id === 'kolam') {
      ctx.router.open('settings');
    } else if (place.id === 'kebun') {
      ctx.router.open('kebun-card', { tower: currentArea });
    } else if (place.id === 'ruang-hari-ini') {
      const daily = getDailyRoom(getProgress(), currentArea);
      if (daily != null) {
        ctx.onGateChoice = (chosenMode) => {
          setSessionMode(chosenMode);
          leaving = true;
          const t = currentArea;
          const w = world.wanderer;
          const bp = (TOWERS[t] || TOWERS.benih).baseStone.position;
          const targetPos = new THREE.Vector3(bp.x, bp.y ?? 0, bp.z);
          world.walkPath([targetPos], { pace: 0.36, onDone: () => { if (ctx) w.fadeTo = 0; } });
          setTimeout(() => { if (ctx) w.fadeTo = 0; }, 450);
          const floor = stoneOf(daily, t);
          ctx.router.goto('elevator', { tower: t, from: 0, to: floor, room: daily, then: 'floor' });
        };
        ctx.router.open('gate-choice');
      } else {
        world.wanderer.perform('shrug');
      }
    } else if (place.id === 'prasasti') {
      ctx.router.open('records', { tower: currentArea });
    } else if (place.id === 'jembatan') {
      walkBackToHalaman();
    }
    return;
  }

  // On Halaman
  if (place.id === 'gerbang') {
    ctx.onGateChoice = (chosenMode) => {
      setSessionMode(chosenMode);
      leaving = true;
      const w = world.wanderer;
      world.walkPath(
        [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 0)],
        { pace: 0.36, onDone: () => { if (ctx) w.fadeTo = 0; } },
      );
      setTimeout(() => { if (ctx) w.fadeTo = 0; }, 450);
      const floor = floorOf(nextRoom(getProgress()));
      ctx.router.goto('elevator', { from: 0, to: floor, then: 'floor' });
    };
    ctx.router.open('gate-choice');
  } else if (place.id === 'batu') {
    ctx.router.open('records');
  } else if (place.id === 'kolam') {
    ctx.router.open('settings');
  } else if (place.id === 'paviliun') {
    ctx.router.goto('garden');
  } else if (place.id === 'jalan') {
    leaving = true;
    const w = world.wanderer;
    // The wanderer stands on the rim cell (5, 0) itself (§13.3 *Bridges start
    // at the rim*), so the walk starts straight onto the stones.
    world.walkPath([new THREE.Vector3(-4.85, -0.14, 1), new THREE.Vector3(-5.65, -0.28, 1)], {
      pace: 0.36,
      onDone: () => { if (ctx) w.fadeTo = 0; },
    });
    lastPlace = null;
    ctx.router.goto('title');
  } else if (place.id === 'jembatan-benih' || place.id === 'jembatan-tunas') {
    const tower = place.id === 'jembatan-benih' ? 'benih' : 'tunas';
    const steppingStones = tower === 'benih' ? COURTYARD.steppingStonesBenih : COURTYARD.steppingStonesTunas;
    // The arrival ends on the base stone's own rim cell: the Jembatan's
    // activation tile (§13.3 *Bridges start at the rim*).
    const destCell = { ...baseStonePlaces(tower).find((p) => p.id === 'jembatan').activation };
    const destPoint = baseStoneCellPoint(destCell.r, destCell.c, tower);
    const path = [
      ...steppingStones.map((s) => new THREE.Vector3(s.x, s.topY, s.z)),
      destPoint,
    ];

    stepping = true;
    world.moveView(levelView(0, ISO, tower), 2.4);
    world.walkPath(path, {
      pace: 0.36, // Jalan Setapak's pace; the steeper descent may take a little longer
      onDone: () => {
        stepping = false;
        currentArea = tower;
        lastPlace = null;
        const t = world.getTower(tower);
        t.setActiveStone(0, accordionGap(tower));
        ctx.hud.setPlace(tower === 'benih' ? 'Menara Benih' : 'Menara Tunas');

        const baseLvl = baseStoneLevel(tower, destCell);
        baseLvl.start = { ...destCell };
        game = createGame(baseLvl);
        world.wanderer.root.position.copy(destPoint);
        const gerbangPl = baseStonePlaces(tower).find((p) => p.id === 'gerbang');
        if (gerbangPl) world.faceToward(placeCentre(gerbangPl));
        world.courtyard?.syncGardens?.(getProgress(), true);
      },
    });
  }
}

function walkBackToHalaman() {
  if (stepping || leaving) return;
  const tower = currentArea;
  const steppingStones = tower === 'benih' ? COURTYARD.steppingStonesBenih : COURTYARD.steppingStonesTunas;
  // The arrival ends on the Halaman's rim cell: the bridge's activation tile
  // (§13.3 *Bridges start at the rim*).
  const tile = tower === 'benih' ? { r: 0, c: 3 } : { r: 0, c: 5 };
  const pTile = new THREE.Vector3(cellX(tile.c), 0, cellZ(tile.r));
  const path = [...steppingStones].reverse().map((s) => new THREE.Vector3(s.x, s.topY, s.z));
  path.push(pTile);

  stepping = true;
  world.moveView(courtyardView(), 2.4);
  world.walkPath(path, {
    pace: 0.36, // Jalan Setapak's pace; the steeper climb may take a little longer
    onDone: () => {
      stepping = false;
      currentArea = 'halaman';
      lastPlace = null;
      const lvl = courtyardLevel();
      lvl.start = { ...tile };
      game = createGame(lvl);
      world.wanderer.root.position.copy(pTile);
      ctx.hud.setPlace('Halaman');
      world.tower.setActiveStone(0, accordionGap());
      // Face the way he came: the bridge's first stepping stone, out over the rim.
      world.faceToward(new THREE.Vector3(steppingStones[0].x, 0, steppingStones[0].z));
    },
  });
}

export function startDream() {
  if (leaving || !ctx) return;
  const p = getProgress();
  const pool = [];

  const heningOpen = Math.min(50, Math.max(1, p.open || 1));
  for (let n = 1; n <= heningOpen; n++) {
    if (getSolution(n, 'hening')) pool.push({ tower: 'hening', room: n });
  }

  const benihData = p.towers?.benih;
  const benihMax = Math.min(155, Math.max(1, benihData?.open || 1));
  for (let n = 1; n <= benihMax; n++) {
    if (getSolution(n, 'benih')) pool.push({ tower: 'benih', room: n });
  }

  const tunasData = p.towers?.tunas;
  const tunasMax = Math.min(135, Math.max(1, tunasData?.open || 1));
  for (let n = 1; n <= tunasMax; n++) {
    if (getSolution(n, 'tunas')) pool.push({ tower: 'tunas', room: n });
  }

  const chosen = pool.length > 0
    ? pool[Math.floor(Math.random() * pool.length)]
    : { tower: 'hening', room: 1 };

  ctx.router.goto('dream', {
    tower: chosen.tower,
    room: chosen.room,
    courtyardState: { player: { ...game.state.player }, yaw: world.wanderer.yaw },
  }, { crossfade: 1.2 });
}

// --- input ------------------------------------------------------------------------------

/** The walk-grid cell under a screen point: the courtyard's 9 × 9 board on the
 *  Halaman, or the base stone's own 7 × 7 grid at its height (06d fix 1: a tap
 *  on a base stone used to land on the Halaman's board and never found a place). */
function pointerCell(x, y) {
  if (currentArea === 'halaman') return world.cellUnderPointer(x, y);
  const bp = (TOWERS[currentArea] || TOWERS.benih).baseStone.position;
  const p = world.pointerOnPlane(x, y, bp.y ?? 0);
  if (!p) return null;
  return { r: Math.round(p.z - bp.z) + 3, c: Math.round(p.x - bp.x) + 3 };
}

export const input = {
  onDirection(screenDir) {
    if (gateWalking) { world.snapWalk(); return; }
    if (arriving) world.snapWalk();
    if (leaving) return;
    idleTimer = 0;
    const dir = screenToGrid(screenDir);
    if (stepping) queue = [{ dir, kind: 'walk' }];
    else tryStep(dir);
  },
  onConfirm() {
    // A key while the wanderer walks between the Gerbang cell and the platform
    // only finishes the walk (06d fix 3) — it is not a use.
    if (gateWalking) { world.snapWalk(); return; }
    if (arriving) world.snapWalk();
    if (leaving) return;
    idleTimer = 0;
    const place = standingAt();
    if (place) use(place);
  },
  onSkip() {
    if (gateWalking) { world.snapWalk(); return; }
    if (arriving) world.snapWalk();
    if (leaving) return;
    idleTimer = 0;
    const place = standingAt();
    if (place) use(place);
  },
  onDigit(n) {
    if (gateWalking) { world.snapWalk(); return; }
    if (arriving) world.snapWalk();
    if (leaving) return;
    idleTimer = 0;
    const places = activePlaces();
    const place = places[n - 1];
    if (!place || leaving) return;
    const tile = nearestActivationCell(place);
    if (tile) walkTo(tile);
  },
  onPointerDown(x, y) {
    if (gateWalking) { world.snapWalk(); return; }
    if (arriving) world.snapWalk();
    if (leaving) return;
    idleTimer = 0;
    const cell = pointerCell(x, y);
    if (!cell) return;
    const here = standingAt();
    const place = placeAt(cell.r, cell.c) ?? placeOnTile(cell);
    if (place && here === place) {
      use(place);
      return;
    }
    const goal = place ? nearestActivationCell(place) : cell;
    if (walkTo(goal)) {
      const pt = cellPoint(goal);
      world.fx.ripple(pt.x, pt.z, '#ffffff', 0.8, 0.5, pt.y + 0.02);
    }
  },
};

// --- frame ------------------------------------------------------------------------------

export function update(dt, t) {
  // The mode choice was cancelled (Esc) while the wanderer waited on a young
  // tower's platform: he walks back out through the torii to the Gerbang cell.
  if (gateReturn && !gateWalking && !arriving && !stepping && !leaving && ctx?.router?.top?.() === 'courtyard') {
    const back = gateReturn;
    gateReturn = null;
    const bp = (TOWERS[currentArea] || TOWERS.benih).baseStone.position;
    const by = bp.y ?? 0;
    const passage = new THREE.Vector3(bp.x, by, bp.z + 1.08);
    gateWalking = true;
    world.walkPath([passage, cellPoint(back)], {
      pace: 0.36,
      onDone: () => {
        gateWalking = false;
        world.faceToward(passage);
      },
    });
  }

  if (descendTimer > 0) {
    descendTimer = Math.max(0, descendTimer - dt);
    const open = easeInOutSine(1 - descendTimer / DESCEND);
    world.tower.setLifts([0, open, open, open, open, open, open], accordionGap());
    if (descendTimer === 0) world.tower.setActiveStone(0, accordionGap());
  }

  world.update(dt, t);

  if (!leaving && !stepping && !arriving && queue.length === 0 && ctx?.router?.top() === 'courtyard') {
    idleTimer += dt;
    if (idleTimer >= 20) {
      idleTimer = 0;
      startDream();
    }
  } else {
    idleTimer = 0;
  }

  const place = leaving ? null : standingAt();
  if (place) {
    let title = place.name;
    let subtitle = place.sub ?? '';
    if (place.id === 'ruang-hari-ini') {
      const daily = getDailyRoom(getProgress(), currentArea);
      if (daily != null) {
        title = `ruang hari ini · batu ${two(stoneOf(daily, currentArea))} · ruang ${String(daily).padStart(3, '0')}`;
      } else {
        title = 'semua ruang terbuka sudah selesai';
      }
    }
    const p = world.toScreen(placeTop(place));
    caption.place(p.x, p.y);
    caption.show(title, subtitle);
  } else {
    caption.hide();
  }

  world.render();
}
