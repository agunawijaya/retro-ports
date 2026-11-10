/**
 * @file `window.hening` — the QA handle, enabled by `?qa=1`.
 *
 * A superset of the reference's `window.hening` (reference section 18) plus
 * the additions `ARCHITECTURE.md` §10 lists: `room(n)`, `level(0..2)`,
 * `theme(id)`, `freezeTime(on)`, `solve()`, `inspect()`, `frameStats(ms)`,
 * and `screen()` / `progress()`. Prompt 02 §10 adds `current()`,
 * `screenInfo()`, `renderStats()` and `settings()`, for `tools/flow.mjs` and
 * `tools/perf.mjs` to poll the tower screens the same way. Everything else
 * forwards straight to the room screen's exported functions — this file does
 * not re-implement any rule or animation itself.
 */

import * as room from '../screens/room.js';
import * as courtyard from '../screens/courtyard.js';
import * as floorScreen from '../screens/floor.js';
import * as elevator from '../screens/elevator.js';
import * as gardenScreen from '../screens/garden.js';
import * as gardenEditor from '../screens/garden-editor.js';
import * as progressState from '../state/progress.js';
import * as gardenState from '../state/garden.js';
import { setSessionMode } from '../state/mode.js';
import { getSettings, updateSettings } from '../state/settings.js';
import { getSolution } from '../data/solutions.js';
import { getRenderer } from '../render/renderer.js';
import * as THREE from 'three';
import { getTowerWorld } from '../world/tower-world.js';
import { STONES, NICHE_COUNT, niche, nicheAngle, TOWERS, normalizeTower, levelAtY } from '../world/stone-layout.js';

/** Base screens that export their own `inspect()` (prompt 02 §10's `screenInfo()`). */
const SCREEN_INSPECTORS = { courtyard, floor: floorScreen, elevator, garden: gardenScreen, 'garden-editor': gardenEditor };

/** Overlay screens, and the base screen each one needs active underneath it. */
const OVERLAY_BASE = {
  results: 'room',
  pause: 'room',
  records: 'courtyard',
  settings: 'courtyard',
  notice: 'courtyard',
  'gate-choice': 'courtyard',
  'kebun-card': 'courtyard',
};

const BASE_NAMES = new Set(['title', 'courtyard', 'elevator', 'floor', 'room', 'ending', 'dream', 'garden', 'garden-editor']);

/** `screen('results')` with no stats of its own gets these, for test determinism. */
const PLACEHOLDER_RESULTS = { steps: 128, pushes: 41, isRecord: false, solvedLine: 'Semua lentera menyala' };

/**
 * @param {{ sound: object, startGame: () => void, router: { goto: Function, open: Function, close: Function, top: Function, baseName: Function } }} controller
 *   The pieces `main.js` owns that qa.js does not: the shared audio engine,
 *   the exact function the start-veil tap runs (`hening.start()` must do
 *   the same thing — `room.start()`, hide the veil, focus the canvas — not
 *   a duplicate of it), and the router.
 */
export function install(controller = {}) {
  const hening = {
    start: () => controller.startGame?.(),
    setMood: (i) => room.setMood(i, true),
    rotate: (delta) => room.rotate(delta),
    closeUp: (z) => room.closeUp(z),
    focus: (x, z, zoom) => room.focus(x, z, zoom),
    face: (d) => room.face(d),
    scrub: (name, t, step) => room.scrub(name, t, step),
    arrange: (n) => room.arrange(n),
    skipIntro: () => room.skipIntro(),
    where: () => room.where(),
    undo: () => room.undo(),
    play: (name) => room.play(name),
    solve: () => room.solve(),
    getSolution: (n, tower) => getSolution(n, tower),
    speed: (m) => room.setSpeed(m),
    freezeTime: (on) => room.freezeTime(on),
    theme: (id) => room.setTheme(id),

    mode: (m) => {
      setSessionMode(m);
      room.setRoomMode(m);
    },
    dupaLeft: (ms) => room.setDupaLeft(ms),
    garden: (json) => {
      if (json) gardenState.setGarden(json);
      return JSON.parse(JSON.stringify(gardenState.getGarden()));
    },
    idle: () => courtyard.startDream(),
    helper: () => room.triggerHelper(),

    holdRide: (p) => elevator.holdRide(p),
    toPlatform: () => floorScreen.toPlatform(),
    // Screen pixels of a courtyard/base-stone cell's centre (for tap-driving checks).
    cellScreen: (r, c) => courtyard.cellScreen?.(r, c),

    // Open a room directly, or reference-compatible level(0..2) -> rooms 5-7.
    room: (towerOrNum, nOrOpts, maybeOpts) => room.room(towerOrNum, nOrOpts, maybeOpts),
    level: (i) => room.room(5 + i, { intro: false }),

    /**
     * Arrives at a screen directly, for test scripts. Base screens go
     * through the router's `goto(name, params, { instant: true })`.
     * Overlay screens first bring up the base they need (instantly) if it
     * isn't already active, then `open(name, params)`. Never animated —
     * instant, for test determinism.
     * @param {string} name
     * @param {object} [params]
     */
    screen: async (name, params = {}) => {
      const router = controller.router;
      if (!router) return;
      if (BASE_NAMES.has(name)) {
        await router.goto(name, params, { instant: true });
        if (name === 'elevator' && (params.p != null || params.hold != null)) {
          elevator.holdRide(params.p ?? params.hold);
        }
        return;
      }
      const neededBase = OVERLAY_BASE[name];
      if (neededBase && router.baseName() !== neededBase) {
        // goto() closes every overlay when it runs, so wait for it before opening.
        await router.goto(neededBase, neededBase === 'room' ? { room: params.room ?? 1 } : {}, { instant: true });
      }
      let overlayParams = params;
      if (name === 'results' && !('steps' in params)) {
        overlayParams = { room: params.room ?? 1, ...PLACEHOLDER_RESULTS, ...params };
      }
      router.open(name, overlayParams);
    },

    /**
     * With `{ solvedUpTo }`: fakes a mid-game save — rooms 1..solvedUpTo
     * solved in `bebas` mode with varied, deterministic placeholder records
     * (the solver is not run), `open` set to solvedUpTo + 1, and every
     * fully-covered floor lit. Saved via `state/progress.js`'s in-memory
     * store, so the running game sees it immediately. Does not navigate
     * anywhere itself.
     *
     * With no argument: returns a copy of the current in-memory progress.
     * @param {{ solvedUpTo: number }} [json]
     */
    progress: (json) => {
      if (!json) return JSON.parse(JSON.stringify(progressState.getProgress()));
      if (json.towers || (json.solved && typeof json.solved === 'object')) {
        progressState.setProgress(json);
        progressState.save(json);
        return undefined;
      }
      const { solvedUpTo = 0, tower = 'hening' } = json;
      const t = normalizeTower(tower);
      const p = JSON.parse(JSON.stringify(progressState.getProgress()));
      if (t === 'hening') {
        for (let n = 1; n <= solvedUpTo; n++) {
          const pushes = 18 + ((n * 7) % 23);
          const steps = pushes * 3 + ((n * 13) % 40);
          progressState.recordSolve(p, n, 'bebas', { steps, pushes });
        }
        progressState.openRoom(p, solvedUpTo);
        for (let floorNum = 1; floorNum <= 5; floorNum++) {
          if (progressState.isFloorLit(p, floorNum)) progressState.markFloorLit(p, floorNum);
        }
      } else {
        for (let n = 1; n <= solvedUpTo; n++) {
          const pushes = 18 + ((n * 7) % 23);
          const steps = pushes * 3 + ((n * 13) % 40);
          progressState.recordSolve(p, { tower: t, n }, 'bebas', { steps, pushes });
          progressState.openRoom(p, { tower: t, n });
        }
        const maxStones = progressState.totalStones(t);
        for (let s = 1; s <= maxStones; s++) {
          if (progressState.isStoneLit(p, s, t)) progressState.markStoneLit(p, s, t);
        }
      }
      progressState.setProgress(p);
      progressState.save(p);
      return undefined;
    },

    /** The router's own names, for test scripts polling a state change. */
    current: () => ({ base: controller.router?.baseName() ?? null, top: controller.router?.top() ?? null }),

    /**
     * The current base screen's own `inspect()`, for the base screens that
     * have one (`courtyard`, `floor`, `elevator`) — `null` for every other
     * base, including `room` (which keeps its own `hening.inspect()`).
     */
    screenInfo: () => {
      const name = controller.router?.baseName();
      const mod = name ? SCREEN_INSPECTORS[name] : null;
      return mod?.inspect ? mod.inspect() : null;
    },

    /** The one shared renderer's per-frame draw-call and triangle counts. */
    renderStats: () => {
      const shared = getRenderer();
      if (!shared) return null;
      const r = shared.renderer.info.render;
      return { calls: r.calls, triangles: r.triangles };
    },

    /** Three.js memory counts (geometries, textures, programs). */
    memoryInfo: () => {
      const shared = getRenderer();
      if (!shared) return null;
      const info = shared.renderer.info;
      return {
        geometries: info.memory.geometries,
        textures: info.memory.textures,
        programs: info.programs ? info.programs.length : 0,
      };
    },

    /** A copy of the current settings (theme, volume, reduced motion, hints, roomPreview). With patch: updates settings. */
    settings: (patch) => {
      if (patch) updateSettings(patch);
      return JSON.parse(JSON.stringify(getSettings()));
    },

    get decor() {
      return room.getDecor();
    },
    get state() {
      return room.getState();
    },

    inspect: () => room.inspect(),

    /**
     * Measures the on-screen bounds of the active stone and the peek of the stone above
     * for prompt 05b's accordion check.
     */
    measureAccordion: (optTower = null) => {
      const world = getTowerWorld();
      const pair = getRenderer();
      if (!world || !pair) return null;
      const camera = pair.camera;
      const screenInfo = SCREEN_INSPECTORS[controller.router?.baseName()]?.inspect?.() ?? {};
      const tKey = optTower ? normalizeTower(optTower) : normalizeTower(screenInfo.tower ?? 'hening');
      const towerSpec = TOWERS[tKey] ?? TOWERS.hening;
      const t = world.getTower ? world.getTower(tKey) : world.tower;
      const active = t.activeStone ?? levelAtY(world.view.anchor.y, tKey);
      const activeIdx = Math.round(active);
      const anchor = world.view.anchor;
      const v = new THREE.Vector3();

      function project(x, y, z) {
        v.set(x - anchor.x, y - anchor.y, z - anchor.z).project(camera);
        return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
      }

      const baseX = towerSpec.baseStone?.position?.x ?? 0;
      const baseZ = towerSpec.baseStone?.position?.z ?? 0;
      const stoneList = towerSpec.stones ?? STONES;
      const stone = stoneList[activeIdx];
      // The stone's own resting top (06d fix 3: the young towers' pitch is not
      // uniform — their base stone sits 1.8 below the Halaman, so no
      // baseY + k * step formula holds).
      const activeTopY = stone ? stone.topY : 0;
      let minX = 1, maxX = 0, minY = 1, maxY = 0;

      function include(x, y, z) {
        const p = project(x, y, z);
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      }

      if (stone) {
        const isH = tKey === 'hening';
        // Young floor stones are 0.45 thick at the rim (06d fix 2); young base stones keep 0.6.
        const isYoungFloor = !isH && activeIdx >= 1;
        const rimDown = isH ? 0.5 : (isYoungFloor ? 0.25 : 0.3);
        const deep = isH ? -1.15 : (isYoungFloor ? -0.45 : -0.6);
        for (let a = 0; a < 360; a += 15) {
          const rad = (a * Math.PI) / 180;
          include(baseX + stone.centre.x + Math.cos(rad) * stone.R, activeTopY - rimDown, baseZ + stone.centre.z + Math.sin(rad) * stone.R);
          include(baseX + stone.centre.x + Math.cos(rad) * (stone.R - 0.45), activeTopY, baseZ + stone.centre.z + Math.sin(rad) * (stone.R - 0.45));
          include(baseX + stone.centre.x + Math.cos(rad) * (stone.R - 0.4), activeTopY + deep, baseZ + stone.centre.z + Math.sin(rad) * (stone.R - 0.4));
        }

        if (activeIdx === 0) {
          if (tKey === 'hening') {
            include(-0.7, 1.4, 1.2);
            include(0.7, 1.4, 1.2);
            include(0, -0.2, 2.2);
            include(2.5, 1.5, -2.5);
            include(-3, 1.7, -2); // the stele's head, with a crow perched on it
            include(2.5, 0, 2.5);
            include(-3.5, 0, 1);
          } else {
            const sign = tKey === 'benih' ? -1 : 1;
            // The young torii's kasagi ends (1.8 × the rooms' torii), the
            // stele's head with a crow, the wanderer's hat on the pond's rim.
            include(baseX, activeTopY + 2.05, baseZ + 1.2);
            include(baseX + sign * 2.5, activeTopY + 1.0, baseZ - 0.8);
            include(baseX + sign * 0.5, activeTopY + 1.3, baseZ + 0.5);
          }
        } else {
          const count = typeof towerSpec.nicheCount === 'function' ? towerSpec.nicheCount(activeIdx) : (towerSpec.nichesPerStone ?? NICHE_COUNT);
          for (let i = 0; i < count; i++) {
            const n = niche(activeIdx, i, tKey);
            include(baseX + n.back.x, activeTopY + 0.35, baseZ + n.back.z);
            include(baseX + n.object.x, activeTopY + 0.65, baseZ + n.object.z);
            include(baseX + n.target.x, activeTopY, baseZ + n.target.z);
            const ang = (nicheAngle(i, tKey) + 45) * (Math.PI / 180);
            include(baseX + stone.centre.x + Math.sin(ang) * (stone.R - 0.125), activeTopY + 0.25, baseZ + stone.centre.z + Math.cos(ang) * (stone.R - 0.125));
          }
        }
      }

      let peek = -1;
      const aboveIdx = activeIdx + 1;
      if (aboveIdx < stoneList.length && t.levels[aboveIdx]) {
        const sAbove = stoneList[aboveIdx];
        const sAboveTopY = t.levels[aboveIdx].group.position.y;
        const capIdx = stoneList.length - 1;
        const isCap = aboveIdx === capIdx;
        const isH = tKey === 'hening';
        const rimDown = isH ? 0.5 : (isCap ? 0.2 : 0.25);
        const deep = isH ? (isCap ? -0.75 : -1.15) : -0.45;
        const innerLip = isH ? -0.6 : -0.3;
        for (let a = 0; a < 360; a += 5) {
          const rad = (a * Math.PI) / 180;
          const p1 = project(baseX + sAbove.centre.x + Math.cos(rad) * sAbove.R, sAboveTopY - rimDown, baseZ + sAbove.centre.z + Math.sin(rad) * sAbove.R);
          const p2 = project(baseX + sAbove.centre.x + Math.cos(rad) * (sAbove.R - 0.4), sAboveTopY + deep, baseZ + sAbove.centre.z + Math.sin(rad) * (sAbove.R - 0.4));
          const p3 = project(baseX + sAbove.centre.x + Math.cos(rad) * (sAbove.opening || 0), sAboveTopY + innerLip, baseZ + sAbove.centre.z + Math.sin(rad) * (sAbove.opening || 0));
          peek = Math.max(peek, p1.y, p2.y, p3.y);
        }
      }

      return {
        active: activeIdx,
        tower: tKey,
        actBounds: { minX, maxX, minY, maxY },
        peek,
        actInside: minX >= 0 && maxX <= 1 && minY >= 0 && maxY <= 1,
        peekOk: peek >= 0.05 && peek <= 0.15,
        // Nothing on the active stone is hidden behind the stone above.
        clear: peek < minY,
        // For the ride check: where every stone and the platform stand now.
        stoneY: t.levels.map((l) => l.group.position.y),
        platformY: t.platform.position.y,
      };
    },

    /**
     * Measures frame pacing for `ms` milliseconds using `requestAnimationFrame`.
     * @param {number} ms
     * @returns {Promise<{ frames: number, avgMs: number, p95Ms: number }>}
     */
    frameStats(ms) {
      return new Promise((resolve) => {
        const samples = [];
        let last = performance.now();
        const start = last;
        function tick(now) {
          samples.push(now - last);
          last = now;
          if (now - start < ms) {
            requestAnimationFrame(tick);
            return;
          }
          const frames = samples.length;
          const avgMs = samples.reduce((a, b) => a + b, 0) / Math.max(1, frames);
          const sorted = [...samples].sort((a, b) => a - b);
          const p95Ms = sorted[Math.floor(sorted.length * 0.95)] ?? avgMs;
          resolve({ frames, avgMs, p95Ms });
        }
        requestAnimationFrame(tick);
      });
    },
  };

  window.hening = hening;
  return hening;
}
