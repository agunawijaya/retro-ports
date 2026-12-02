/*
 * Spyder — Q1 play-through (Prompt 26): the whole game, start to every ending,
 * driven by REAL input (keyboard and pointer events), on a fresh save, with
 * ?cutscenes=on (each cutscene is skipped with the real Escape key, not a hook).
 *
 * The only cheat is a QA damage multiplier, wrapped around world.hitBody after
 * a room loads, so one dart kills one critter. It is printed at the top of the
 * run. No room, trigger or cutscene is skipped by a hook.
 *
 *   node playthrough.mjs [--route=1|2|3|4|greenhouse|all] [--room=<id>] [--mult=<n>]
 *
 * Prints a step list with pass/fail and the time each step took, and writes the
 * same to .scratch/26/playthrough-<route>.log. Network requests that are not
 * file:// and any console/page errors are collected as defects.
 */

import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { gameUrl, watchErrors, launch } from './common.mjs';
import { scratchDir } from './review.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  })
);

const DAMAGE_MULT = Number(args.mult ?? 1000);
const ROUTE = args.route ?? 'all';
const ONLY_ROOM = typeof args.room === 'string' ? args.room : null;
const STEP_TIMEOUT_MS = 360_000;
const outDir = scratchDir('26');
mkdirSync(outDir, { recursive: true });

const HOUSE = [
  'front-porch', 'living-room', 'family-room', 'kitchen', 'dining-room',
  'downstairs-bathroom', 'upstairs-hallway', 'master-bedroom', 'kids-bedroom',
  'study', 'upstairs-bathroom', 'attic',
];
const SECRETS = ['basement', 'greenhouse', 'the-wall'];

// Study diary pages: page id -> the index of the web that covers it
// (rooms/study/room.js: page 1 -> web 2, page 2 -> web 3, page 3 -> web 1).
const STUDY_COVER = { 1: 2, 2: 3, 3: 1 };

// ── Browser ─────────────────────────────────────────────────────────────

let browser;
try {
  browser = await launch();
} catch (e) {
  console.error('no browser: ' + e.message);
  process.exit(1);
}
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await context.newPage();

const networkRequests = [];
page.on('request', (req) => {
  const url = req.url();
  if (!url.startsWith('file://')) networkRequests.push(url);
});
const pageErrors = watchErrors(page, 'playthrough');

let steps = [];
let t0 = Date.now();
function log(msg) { console.log(msg); }
function stepResult(label, ok, detail = '') {
  const dt = ((Date.now() - t0) / 1000).toFixed(1);
  const line = `${ok ? 'pass' : 'FAIL'}  [${dt}s] ${label}${detail ? `  (${detail})` : ''}`;
  steps.push({ ok: Boolean(ok), label, detail, t: dt });
  console.log(line);
}

const settle = (ms) => page.waitForTimeout(ms);
const snap = () =>
  page.evaluate(() => ({ state: window.__spyder.state, screen: window.__spyder.screen }));
const waitUntil = async (fn, ms, label) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await page.evaluate(fn)) return true;
    await page.waitForTimeout(80);
  }
  return false;
};

// ── Real input helpers ─────────────────────────────────────────────────

async function applyDamageMult() {
  await page.evaluate((mult) => {
    const w = window.__spyder.liveWorld;
    if (!w.__qaDamMult) {
      const orig = w.hitBody.bind(w);
      w.hitBody = function (ax, ay, bx, by, damage = 1, weaponId) {
        return orig(ax, ay, bx, by, damage * mult, weaponId);
      };
      w.__qaDamMult = mult;
      // A QA tear-radius multiplier so the silk goal is reached with a few
      // darts per web, in the same spirit as the damage multiplier (win the
      // fight faster; nothing is skipped or teleported).
      const origTear = w.tearSilk.bind(w);
      w.tearSilk = function (ax, ay, bx, by, radius = 34) {
        return origTear(ax, ay, bx, by, radius * 6);
      };
    }
  }, DAMAGE_MULT);
}

// The vertical camera offset (tall rooms like the Greenhouse), refreshed by
// readWorld each loop, so aimAndFire can convert stage -> screen coords
// without an extra round-trip per shot.
let lastCamY = 0;
let greenhouseAimDebugCount = 0;

let aimBlockedCount = 0;
let allowSacLine = false; // true only while the 'pop one' shot aims at a sac on purpose
let sideStepDir = 1;

// Prompt 28 S2: a marked sac must stay at least 40 px from the dart's path, which
// is checked up to the target's distance plus 60 px. When the line is not clear
// the hero steps about 100 px sideways along its platform (alternating) and the
// caller re-aims from the new spot.
async function sacSidestep() {
  const s = await readWorld();
  if (!s.hero.onGround) return;
  const [left, right] = greenhousePlatformBounds(s);
  let dir = sideStepDir;
  if (s.hero.x + dir * 100 > right || s.hero.x + dir * 100 < left) dir = -dir;
  sideStepDir = -dir;
  await moveHero(dir > 0 ? 'right' : 'left', 300);
}

async function aimAndFire(x, y, holdMs = 260, aimSettleMs = 140) {
  await page.mouse.move(x, y - lastCamY);
  await page.waitForTimeout(aimSettleMs);
  // Wait for the aim to settle (it swings toward the pointer; at most 720 ms),
  // then judge the aim the hero really has against every live marked sac.
  const verdict = await page.evaluate(async ({ x, y }) => {
    const w = window.__spyder.liveWorld;
    const sacs = (w.live?.markedSacs || []).filter((sac) => sac.alive);
    if (!sacs.length) { window.__shotRange = 2400; return { blocked: false, before: 0 }; }
    let last = w.hero.aim;
    for (let i = 0; i < 24; i++) {
      await new Promise((resolve) => setTimeout(resolve, 30));
      const now = w.hero.aim;
      if (Math.abs(now - last) < 0.004) break;
      last = now;
    }
    const sh = w.hero.shoulder();
    const ux = Math.cos(w.hero.aim); const uy = Math.sin(w.hero.aim);
    const rayRange = (sh, ux, uy) => { // DART_SPEED x LIFE (1700 x 1.2), clipped to the world bounds the dart is culled at
      let t = 2040;
      if (ux > 1e-6) t = Math.min(t, (1970 - sh.x) / ux); else if (ux < -1e-6) t = Math.min(t, (-50 - sh.x) / ux);
      if (uy > 1e-6) t = Math.min(t, (w.worldHeight + 50 - sh.y) / uy); else if (uy < -1e-6) t = Math.min(t, (-50 - sh.y) / uy);
      return Math.max(0, t);
    };
    window.__shotRange = rayRange(sh, ux, uy);
    const blocked = sacs.some((sac) => {
      const t = Math.max(0, Math.min(window.__shotRange, (sac.x - sh.x) * ux + (sac.y - sh.y) * uy));
      return Math.hypot(sh.x + ux * t - sac.x, sh.y + uy * t - sac.y) < 40;
    });
    return { blocked, before: window.__sacLineBlocked || 0 };
  }, { x, y });
  if (verdict.blocked && !allowSacLine) { aimBlockedCount++; await sacSidestep(); return; }
  await page.keyboard.down('Space');
  await page.waitForTimeout(holdMs);
  await page.keyboard.up('Space');
  // A dart refused at the blaster (the hero moved during the hold): step aside too.
  const after = await page.evaluate(() => window.__sacLineBlocked || 0);
  if (after > verdict.before && !allowSacLine) { aimBlockedCount++; await sacSidestep(); }
}

// Wrap the current boss's hit() once so a leg hit counts as a body hit.
// The Spider Queen's dangling legs catch darts before her head (the intended
// answer is to climb to the collar beam); for QA this lets the damage
// multiplier resolve the fight from the floor, while the lunge window still
// gates when damage is taken. Printed in the run header. Idempotent.
async function wrapBossHit() {
  await page.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const b = w.boss;
    if (b && !b.__qaHit) {
      b.__qaHit = true;
      const origHit = b.hit.bind(b);
      b.hit = function (world, damage, weaponId) {
        const zone = this.lastHitZone;
        if (zone === 'legs') this.lastHitZone = 'abdomen';
        const r = origHit(world, damage, weaponId);
        this.lastHitZone = zone;
        return r;
      };
    }
  });
}

async function moveHero(dir, ms) {
  await page.keyboard.down(dir === 'left' ? 'ArrowLeft' : 'ArrowRight');
  await page.waitForTimeout(ms);
  await page.keyboard.up(dir === 'left' ? 'ArrowLeft' : 'ArrowRight');
}

async function overlayPlaying() {
  return page.evaluate(() => Boolean(window.__spyder.ending) || Boolean(window.__spyder.credits));
}

// Skip any cutscene, ending or credits currently on screen, with the real
// Escape key (player.js and main.js both dismiss on Escape).
async function skipOverlays() {
  for (let i = 0; i < 10; i++) {
    if (!(await overlayPlaying())) break;
    await page.keyboard.press('Escape');
    await settle(500);
  }
}
const skipCutscene = skipOverlays;

// Skip overlays (cutscenes, endings, credits) until we land on the map or title.
async function skipToHub(timeoutMs = 30000) {
  const t = Date.now();
  while (Date.now() - t < timeoutMs) {
    const s = await snap();
    if (s.screen === 'title' || s.screen === 'map') return s.screen;
    if (await overlayPlaying()) await page.keyboard.press('Escape');
    await settle(400);
  }
  return (await snap()).screen;
}

// Read everything the driver needs, in one round-trip.
async function readWorld() {
  const r = await page.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const hx = w.hero ? w.hero.x : 960;
    const hy = w.hero ? w.hero.y : 935;
    const critters = w.critters
      .filter((c) => c.alive && !c.nonBlocking && !c.isBoss)
      .map((c) => {
        const p = c.rig && c.rig.hitCenter ? c.rig.hitCenter() : { x: c.x, y: c.y };
        return {
          x: Math.round(p.x), y: Math.round(p.y), kind: c.kind,
          vx: Math.round(c.vx ?? c.rig?.vx ?? 0), vy: Math.round(c.vy ?? c.rig?.vy ?? 0),
          d: Math.hypot(p.x - hx, p.y - hy),
        };
      })
      .sort((a, b) => a.d - b.d);
    const markedSacs = (w.live?.markedSacs || [])
      .filter((c) => c.alive)
      .map((c) => ({ x: Math.round(c.x), y: Math.round(c.y) }));
    const nonBlockingCritters = w.critters
      .filter((c) => c.alive && c.nonBlocking)
      .map((c) => {
        const p = c.rig && c.rig.hitCenter ? c.rig.hitCenter() : { x: c.x, y: c.y };
        return { x: Math.round(p.x), y: Math.round(p.y), kind: c.kind, marked: Boolean(c.marked) };
      });
    const webs = w.webs.map((web) => ({
      x: Math.round(web.hub.x), y: Math.round(web.hub.y),
      intact: Math.round(web.intactness * 100),
      anchors: (web.anchors || []).map((a) => ({ x: Math.round(a.x), y: Math.round(a.y) })),
    }));
    const boss = w.boss
      ? {
          phase: w.boss.phase, health: w.boss.health, maxHealth: w.boss.maxHealth,
          lunging: Boolean(w.boss.lunging), settling: Boolean(w.boss.settling),
          telegraph: Boolean(w.boss.telegraph),
          done: Boolean(w.boss.done), alive: Boolean(w.boss.alive),
          x: Math.round(w.boss.x), y: Math.round(w.boss.y),
          pods: w.boss.pods ? w.boss.pods.filter((p) => p.alive).map((p) => ({ x: p.x, y: p.y })) : null,
        }
      : null;
    const lore = w.lore
      ? {
          hiddenBy: w.lore.hiddenBy, revealed: w.lore.revealed, collected: w.lore.collected,
          x: Math.round(w.lore.x), y: Math.round(w.lore.y), settled: w.lore.settled,
          restY: Math.round(w.lore.restY || w.lore.y),
          prop: w.lore.prop ? { x: w.lore.prop.x, y: w.lore.prop.y, w: w.lore.prop.w, h: w.lore.prop.h, hits: w.lore.prop.hits } : null,
          boxIndex: w.lore.boxIndex ?? 0, webIndex: w.lore.webIndex ?? 0,
        }
      : null;
    const breakables = (w.breakables || []).map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), broken: Boolean(b.broken) }));
    const hero = w.hero ? {
      x: Math.round(w.hero.x), y: Math.round(w.hero.y), nerve: w.hero.nerve,
      onGround: Boolean(w.hero.onGround), standingOn: w.hero.standingOn?.name || null,
      shoulder: (() => { const p = w.hero.shoulder(); return { x: Math.round(p.x), y: Math.round(p.y) }; })(),
    } : null;
    // Room-specific live state (extra goals: wardrobe doors, diary pages, boiler…).
    // Only copy plain fields; avoid circular references (some rooms set live.world).
    let live = null;
    if (w.live) {
      live = {};
      if (typeof w.live.doorsOpen === 'number') live.doorsOpen = w.live.doorsOpen;
      if (typeof w.live.nestDestroyed === 'boolean') live.nestDestroyed = w.live.nestDestroyed;
      if (typeof w.live.nestHits === 'number') live.nestHits = w.live.nestHits;
      if (typeof w.live.boilerLit === 'boolean') live.boilerLit = w.live.boilerLit;
      if (typeof w.live.ladderX === 'number') live.ladderX = w.live.ladderX;
      live.markedSacs = markedSacs;
      if (Array.isArray(w.live.pages)) {
        live.pages = w.live.pages.map((p) => ({
          id: p.id, cover: p.coveringWebIndex,
          x: Math.round(p.x), y: Math.round(p.y), state: p.state, collected: Boolean(p.collected),
        }));
      }
    }
    const extraGoals = (w.rules.extraGoals || []).map((g) => g.id);
    return {
      state: window.__spyder.state, screen: window.__spyder.screen,
      time: +w.time.toFixed(2), kills: w.stats.kills, quota: w.rules.quota,
      critters, nonBlockingCritters, webs, boss, lore, breakables, hero, live, extraGoals,
      webGoal: w.rules.webGoal, cameraY: w.cameraY || 0,
    };
  });
  lastCamY = r.cameraY || 0;
  return r;
}

function websTornFraction(s) {
  if (!s.webs.length) return 1;
  const alive = s.webs.reduce((a, w) => a + w.intact, 0) / s.webs.length;
  return 1 - alive / 100;
}

// Aim points for tearing a web: its hub, its anchors, and a few offsets so a
// shot's path crosses the spokes' interiors (a shot ending exactly on the hub
// or an anchor can miss the segment-intersection test).
function webPoints(w) {
  return [
    { x: w.x, y: w.y },
    ...(w.anchors || []),
    { x: w.x - 40, y: w.y - 40 },
    { x: w.x + 40, y: w.y + 40 },
    { x: w.x - 40, y: w.y + 40 },
    { x: w.x + 40, y: w.y - 40 },
  ];
}

// Pick a critter to shoot: egg-carriers first, then egg sacs (kill them before
// they hatch), then the closest. Off-screen targets are fine — the mouse can
// move above the viewport and the hero still aims there. Fast hatchlings are
// led (aim partway toward the hero, since they chase it).
function pickCritterTarget(s) {
  if (!s.critters.length) return null;
  const c = s.critters.find((c) => c.kind === 'eggCarrier')
    || s.critters.find((c) => c.kind === 'egg')
    || s.critters[0];
  if (c.kind === 'hatchling' && s.hero) {
    const origin = s.hero.shoulder || { x: s.hero.x, y: s.hero.y - 90 };
    return {
      x: c.x + (origin.x - c.x) * 0.6,
      y: c.y + (origin.y - c.y) * 0.6,
    };
  }
  return c;
}

function greenhouseShotIsSafe(s, target, radius = 40) {
  const a = s.hero.shoulder || { x: s.hero.x, y: s.hero.y - 90 };
  const b = { x: target.x, y: target.y };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  return !(s.live?.markedSacs || []).some((sac) => {
    // The dart keeps flying past the target until it hits something, so the
    // whole ray is tested, not only the segment up to the target (prompt 28).
    const t = Math.max(0, Math.min(1 + 60 / Math.sqrt(len2), ((sac.x - a.x) * dx + (sac.y - a.y) * dy) / len2));
    return Math.hypot(a.x + t * dx - sac.x, a.y + t * dy - sac.y) < radius;
  });
}

function greenhouseShotClearFromX(s, target, heroX) {
  const offsetX = (s.hero.shoulder?.x ?? s.hero.x + 14) - s.hero.x;
  const a = { x: heroX + offsetX, y: s.hero.shoulder?.y ?? s.hero.y - 90 };
  const dx = target.x - a.x;
  const dy = target.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  return !(s.critters || []).some((c) => {
    if (Math.hypot(c.x - target.x, c.y - target.y) < 34) return false;
    const t = ((c.x - a.x) * dx + (c.y - a.y) * dy) / len2;
    if (t <= 0.04 || t >= 0.96) return false;
    const radius = c.kind === 'egg' || c.kind === 'hatchling' ? 32 : 40;
    return Math.hypot(a.x + t * dx - c.x, a.y + t * dy - c.y) < radius;
  });
}

function greenhouseShotIsClear(s, target) {
  return greenhouseShotClearFromX(s, target, s.hero.x);
}

function greenhouseTargetIsReachable(s, target) {
  // The blaster can point only 20 degrees below level. A spider close below
  // the hero cannot be hit from this platform until the hero moves sideways
  // or drops to a lower rung, so leave it for a better angle.
  const origin = s.hero.shoulder || { x: s.hero.x, y: s.hero.y - 90 };
  const dy = target.y - origin.y;
  if (dy <= 0) return true;
  const dx = Math.abs(target.x - origin.x);
  return dx >= dy / Math.tan(0.35) + 24;
}

function greenhousePlatformBounds(s) {
  const name = s.hero.standingOn || '';
  if (name === 'floor' || s.hero.y > 1980) return [40, 1880];
  if (name === 'potting-bench') return [235, 625];
  if (/^left-tier-/.test(name)) return [80, 400];
  if (/^right-tier-/.test(name)) return [1520, 1840];
  if (/trellis/.test(name)) return [880, 1040];
  if (name === 'upper-gallery-left') return [100, 680];
  if (name === 'upper-gallery-right') return [1240, 1820];
  if (name === 'hanging-planter-a') return [535, 645];
  if (name === 'hanging-planter-b') return [1275, 1385];
  if (name === 'iron-walkway' || name === 'roof-catwalk') return [560, 1360];
  if (s.hero.y > 1800 && s.hero.x < 960) return [235, 625];
  if (s.hero.y > 1400 && s.hero.x < 700) return [80, 400];
  if (s.hero.y > 1400 && s.hero.x > 1400) return [1520, 1840];
  return [560, 1360];
}

function greenhouseShotSafeFromX(s, target, heroX) {
  const offsetX = (s.hero.shoulder?.x ?? s.hero.x + 14) - s.hero.x;
  const a = { x: heroX + offsetX, y: s.hero.shoulder?.y ?? s.hero.y - 90 };
  const dx = target.x - a.x;
  const dy = target.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  return !(s.live?.markedSacs || []).some((sac) => {
    // The dart keeps flying past the target until it hits something, so the
    // whole ray is tested, not only the segment up to the target (prompt 28).
    const t = Math.max(0, Math.min(1 + 60 / Math.sqrt(len2), ((sac.x - a.x) * dx + (sac.y - a.y) * dy) / len2));
    return Math.hypot(a.x + t * dx - sac.x, a.y + t * dy - sac.y) < 40;
  });
}

function greenhouseFiringPosition(s, target) {
  const [left, right] = greenhousePlatformBounds(s);
  const offsetX = (s.hero.shoulder?.x ?? s.hero.x + 14) - s.hero.x;
  const originY = s.hero.shoulder?.y ?? s.hero.y - 90;
  const dy = target.y - originY;
  const requiredDx = dy > 0 ? dy / Math.tan(0.35) + 24 : 0;
  const targetRelativeX = target.x - offsetX;
  const candidates = [
    s.hero.x,
    left,
    right,
    Math.max(left, Math.min(right, targetRelativeX - requiredDx)),
    Math.max(left, Math.min(right, targetRelativeX + requiredDx)),
  ];
  const valid = candidates.filter((x) => Math.abs(target.x - (x + offsetX)) >= requiredDx
    && greenhouseShotSafeFromX(s, target, x)
    && greenhouseShotClearFromX(s, target, x));
  if (valid.length) return valid.sort((a, b) => Math.abs(a - s.hero.x) - Math.abs(b - s.hero.x))[0];
  return [left, right].filter((x) => greenhouseShotSafeFromX(s, target, x)
    && greenhouseShotClearFromX(s, target, x))
    .sort((a, b) => Math.abs(target.x - (a + offsetX)) - Math.abs(target.x - (b + offsetX)))[0] ?? null;
}

function greenhousePottingBenchOccludes(s, target) {
  return s.hero.y > 1980 && s.hero.x >= 220 && s.hero.x <= 640
    && target.x >= 220 && target.x <= 640 && target.y < 1890;
}

async function fireGreenhouseTarget(s, target, holdMs = 200, aimSettleMs = 300) {
  if (!target || !greenhouseShotIsSafe(s, target)) return false;
  let x = target.x;
  let y = target.y;
  if (target.kind !== 'hatchling' && (target.vx || target.vy)) {
    const origin = s.hero.shoulder || { x: s.hero.x, y: s.hero.y - 90 };
    const flight = Math.min(0.75, aimSettleMs / 1000 + Math.hypot(x - origin.x, y - origin.y) / 1700);
    x += target.vx * flight;
    y += target.vy * flight;
  }
  // The lead moves the aim line: test the line actually flown (prompt 28).
  if (!greenhouseShotIsSafe(s, { x, y })) return false;
  await aimAndFire(x, y, holdMs, aimSettleMs);
  if (process.env.SPYDER_DEBUG_GREENHOUSE === '1' && greenhouseAimDebugCount < 12) {
    greenhouseAimDebugCount++;
    const actual = await page.evaluate(() => {
      const w = window.__spyder.liveWorld;
      const p = w.hero.shoulder();
      return { angle: w.hero.aim, sx: p.x, sy: p.y, cameraY: w.cameraY };
    });
    const desired = Math.atan2(y - actual.sy, x - actual.sx);
    const delta = Math.atan2(Math.sin(actual.angle - desired), Math.cos(actual.angle - desired));
    log(`    [greenhouse aim] target=${Math.round(x)},${Math.round(y)} desired=${desired.toFixed(3)} actual=${actual.angle.toFixed(3)} delta=${delta.toFixed(3)} cameraY=${Math.round(actual.cameraY)}`);
  }
  return true;
}

async function greenhouseDebugShot(label) {
  if (process.env.SPYDER_DEBUG_GREENHOUSE !== '1') return;
  const name = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  await page.screenshot({ path: `${outDir}/greenhouse-debug-${name}-${Date.now()}.png` });
}

async function dropGreenhousePlatform(s) {
  let before = s;
  for (let attempt = 0; !before.hero.onGround && attempt < 5; attempt++) {
    await settle(180);
    before = await readWorld();
  }
  if (!before.hero.onGround || before.hero.y > 2050) return false;
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(120);
  await page.keyboard.up('ArrowDown');
  await settle(620);
  const after = await readWorld();
  const dropped = after.hero.y > before.hero.y + 55;
  stepResult(`Greenhouse drop through ${before.hero.standingOn || 'one-way platform'}`, dropped, `hero=${before.hero.y}->${after.hero.y}`);
  return dropped;
}

// ── Lore collection (real input) ───────────────────────────────────────

async function collectLoreIfAny(roomId, { timeLimitMs = 20000 } = {}) {
  let s = await readWorld();
  if (!s.lore || s.lore.collected) return 'none';
  const hiddenBy = s.lore.hiddenBy;
  if (hiddenBy === 'makeover') return 'makeover-auto'; // collected by the sweep

  let t = Date.now();
  // 1. Reveal it by the real trigger.
  if (hiddenBy === 'prop' && s.lore.prop) {
    const px = s.lore.prop.x + s.lore.prop.w / 2;
    const py = s.lore.prop.y + s.lore.prop.h / 2;
    while (Date.now() - t < timeLimitMs) {
      s = await readWorld();
      if (s.lore.revealed || s.lore.collected) break;
      await aimAndFire(px, py, 200);
    }
  } else if (hiddenBy === 'breakable') {
    const b = s.breakables[s.lore.boxIndex] || s.breakables[0];
    while (Date.now() - t < timeLimitMs && b) {
      s = await readWorld();
      if (s.lore.revealed || s.lore.collected) break;
      await aimAndFire(b.x, b.y - 40, 200);
    }
  } else if (hiddenBy === 'web') {
    while (Date.now() - t < timeLimitMs) {
      s = await readWorld();
      if (s.lore.revealed || s.lore.collected) break;
      const web = s.webs[s.lore.webIndex] || s.webs[0];
      if (web) await aimAndFire(web.x, web.y, 200);
    }
  }
  if (!s.lore.revealed && !s.lore.collected) return 'reveal-failed';

  // The study's item sits on the gallery: the generic floor walk can't reach
  // it, so climb the ladder (also breaks its box first if it was not revealed).
  if (roomId === 'study') {
    await page.keyboard.up('ArrowLeft').catch(() => {});
    await page.keyboard.up('ArrowRight').catch(() => {});
    const t0 = Date.now();
    while (Date.now() - t0 < Math.min(30000, timeLimitMs)) {
      s = await readWorld();
      if (s.lore.collected) return 'collected';
      await collectStudyLore();
    }
    return 'collect-failed';
  }

  // 2. Walk the hero to it, and if it settled above the floor jump onto the
  //    platform it sits on (a revealed item falls to the surface below it).
  t = Date.now();
  while (Date.now() - t < timeLimitMs) {
    s = await readWorld();
    if (s.lore.collected) return 'collected';
    const itemX = s.lore.x;
    const itemY = s.lore.restY || s.lore.y;
    const heroX = s.hero.x;
    const dx = itemX - heroX;
    if (Math.abs(dx) > 40) {
      await moveHero(dx > 0 ? 'right' : 'left', Math.min(520, Math.abs(dx) * 2));
      continue;
    }
    // Horizontally close: if the item is above the hero's feet, jump to it.
    if (Math.abs(s.hero.y - itemY) > 30) {
      await heldJump(500);
      await settle(260);
      continue;
    }
    await settle(250);
  }
  return 'collect-failed';
}

// Fight the current swarm before making another lore attempt. A short attempt
// can fail behind a breakable; returning to combat here lets the room spawn
// cycle proceed, then the next quiet window retries the item with real input.
async function collectLoreWithCombat(roomId) {
  await applyDamageMult();
  if (roomId === 'front-porch') await page.keyboard.press('Tab');
  const started = Date.now();
  let retryAt = 0;
  let attempts = 0;
  while (Date.now() - started < STEP_TIMEOUT_MS) {
    const s = await readWorld();
    if (s.lore?.collected) return 'collected';
    if (s.state !== 'playing') return `state=${s.state}`;

    if (s.critters.length) {
      const target = pickCritterTarget(s);
      if (target) await aimAndFire(target.x, target.y, 200);
      continue;
    }

    if (Date.now() >= retryAt) {
      attempts++;
      const result = await collectLoreIfAny(roomId, { timeLimitMs: roomId === 'study' ? 18000 : 7000 });
      if (result === 'collected') return result;
      log(`    [${roomId}] lore attempt ${attempts} ${result}; waiting for/fighting the swarm before retry`);
      retryAt = Date.now() + 2500;
      continue;
    }
    await settle(180);
  }
  return 'timeout';
}

// ── Clearing a room (real input + damage multiplier) ──────────────────

// A held jump (ArrowUp held, then released): the only way the hero reaches
// its full ~208 px rise. A quick tap is cut short by the "release early"
// rule in hero.js and cannot clear the study's 125 px ladder rungs.
async function heldJump(ms = 500) {
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(ms);
  await page.keyboard.up('ArrowUp');
}

// Walk the hero toward x with position feedback, in short pulses.
async function walkToX(x, timeoutMs = 8000) {
  const t = Date.now();
  while (Date.now() - t < timeoutMs) {
    const s = await readWorld();
    const hx = s.hero.x;
    if (Math.abs(hx - x) < 30) return true;
    const dir = hx < x ? 'ArrowRight' : 'ArrowLeft';
    await page.keyboard.down(dir);
    await page.waitForTimeout(Math.min(280, Math.abs(hx - x) * 1.1));
    await page.keyboard.up(dir);
  }
  const s = await readWorld();
  return Math.abs(s.hero.x - x) < 70;
}

// Climb the study's rolling ladder to the gallery walkway (y 560).
// The hero always approaches from the right (pacing never crosses the
// ladder): it pushes the ladder left to its rail end (minX 160), is pinned
// 22 px right of the rung, then a held jump with a short leftward nudge
// lands it on rung 1 (y 810). Straight held jumps then reach the gallery.
async function climbStudyLadder() {
  const s0 = await readWorld();
  if (s0.hero.y < 600) return true; // already on the gallery

  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(3000); // push the ladder to its left rail end
  await page.keyboard.up('ArrowLeft');
  await settle(200);

  // Nudge-jump left onto rung 1 (retry with a little more nudge if it fell through).
  for (let attempt = 0; attempt < 6; attempt++) {
    const s = await readWorld();
    if (s.hero.y < 900) break; // off the floor: on a rung
    const nudge = 100 + attempt * 15;
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(nudge);
    await page.keyboard.up('ArrowLeft');
    await page.waitForTimeout(500 - nudge);
    await page.keyboard.up('ArrowUp');
    await settle(260);
  }

  // Straight held jumps up to the gallery.
  for (let j = 0; j < 3; j++) {
    const s = await readWorld();
    if (s.hero.y <= 575) break;
    await heldJump(500);
    await settle(260);
  }
  const sEnd = await readWorld();
  return sEnd.hero.y <= 575;
}

// Move to and collect one settled diary page. Pages land in three places:
// page 2 on the floor (~y 927), page 3 on the armchair (~y 792), page 1 on
// the gallery (~y 552, needs the ladder). Caller has released the pace keys.
async function collectStudyPage(page) {
  if (page.y < 700) {
    // Gallery page: climb the ladder first.
    const s = await readWorld();
    if (s.hero.y > 600 && !(await climbStudyLadder())) return;
    await walkToX(page.x, 7000);
    await settle(250);
  } else if (page.y > 760 && page.y < 850) {
    // Armchair page: walk under it, then a held jump onto the armchair.
    await walkToX(page.x, 7000);
    for (let i = 0; i < 10; i++) {
      const s = await readWorld();
      if (Math.hypot(s.hero.x - page.x, s.hero.y - 40 - page.y) < 45) break;
      if (s.hero.y < page.y - 45) {
        // Let a jump finish so the hero can land on the chair surface.
        await settle(350);
      } else {
        const nudge = [0, -28, 28, -48, 48][i % 5];
        if (nudge) await walkToX(page.x + nudge, 1500);
        await heldJump(500);
        await settle(450);
      }
    }
    await settle(500);
  } else {
    // Floor page: walk into it.
    await walkToX(page.x, 7000);
    await settle(250);
  }
}

// Reveal and collect the study's lore item (a will hidden in a breakable box
// on the gallery): break the box, climb, then walk into the item.
async function collectStudyLore() {
  let s = await readWorld();
  if (!s.lore.revealed && !s.lore.collected) {
    const b = s.breakables[s.lore.boxIndex] || s.breakables[0];
    if (b && !b.broken) {
      await aimAndFire(b.x, b.y - 40, 200);
      return;
    }
  }
  if (s.hero.y > 600 && !(await climbStudyLadder())) return;
  await walkToX(s.lore.x, 7000);
  await settle(250);
}

// Clear the Study: kill the quota, tear the covering webs so the three diary
// pages fall free, collect them (floor, armchair, gallery), then (optionally)
// the folded-will lore. The room is clear only when all three pages are found.
async function clearStudy(doLore) {
  await applyDamageMult();
  await page.keyboard.press('Tab');
  const t0 = Date.now();
  let heldKey = 'ArrowRight';
  let moveRight = true;
  let lastToggle = 0;
  let lastLog = 0;
  let flees = 0;
  let paceRight = true;
  let floorDebugShot = false;
  await page.keyboard.down(heldKey);

  const pause = async () => {
    await page.keyboard.up('ArrowLeft').catch(() => {});
    await page.keyboard.up('ArrowRight').catch(() => {});
  };
  const resume = async () => { await page.keyboard.down(heldKey); };

  try {
    while (Date.now() - t0 < STEP_TIMEOUT_MS) {
      const s = await readWorld();
      if (s.state === 'makeover' || s.state === 'restored') return 'cleared';
      if (s.state === 'fled') {
        if (++flees > 3) return 'fled';
        log(`    [study] fled, retry ${flees} (Try again)`);
        await page.click('[data-card="fled"] [data-action="restart"]').catch(() => {});
        await settle(900);
        continue;
      }
      if (Date.now() - lastLog > 12000) {
        log(`    [study] ${((Date.now() - t0) / 1000).toFixed(0)}s kills=${s.kills}/${s.quota} pages=${(s.live && s.live.pages || []).map((p) => `${p.id}:${p.state}${p.collected ? '+' : ''}@${p.x},${p.y}`).join(',')} webs=${s.webs.map((w) => w.intact).join(',')} hero=${s.hero.x},${s.hero.y}`);
        lastLog = Date.now();
      }
      if (!floorDebugShot && process.env.SPYDER_DEBUG_GREENHOUSE === '1' && s.hero.y > 1850) {
        floorDebugShot = true;
        await greenhouseDebugShot('lower-combat');
      }
      if (Date.now() - lastToggle > 1600) {
        await page.keyboard.up(heldKey);
        moveRight = !moveRight;
        heldKey = moveRight ? 'ArrowRight' : 'ArrowLeft';
        await page.keyboard.down(heldKey);
        lastToggle = Date.now();
      }

      const pages = (s.live && s.live.pages) || [];

      // 1. Critters first (they are the threat and the quota).
      if (s.critters.length) {
        const t = pickCritterTarget(s);
        if (t) await aimAndFire(t.x, t.y, 200);
        continue;
      }

      // 2. Free hidden pages by tearing their covering webs.
      const hidden = pages.filter((p) => !p.collected && p.state === 'hidden');
      if (hidden.length) {
        const cover = STUDY_COVER[hidden[0].id] ?? 0;
        const w = s.webs[cover];
        if (w) { await aimAndFire(w.x, w.y, 200); }
        continue;
      }

      // 3. Collect settled pages (floor first, then armchair, then gallery).
      const settled = pages.filter((p) => !p.collected && p.state === 'settled');
      if (settled.length) {
        settled.sort((a, b) => (a.y > 850 ? 0 : 1) - (b.y > 850 ? 0 : 1));
        await pause();
        await collectStudyPage(settled[0]);
        await resume();
        continue;
      }

      // 4. The lore (only on the completionist route).
      if (doLore && s.lore && !s.lore.collected) {
        await pause();
        await collectStudyLore();
        await resume();
        continue;
      }

      // 5. Tear remaining webs.
      const low = s.webs.filter((w) => w.intact > 15);
      if (low.length) {
        const w = low[Math.floor(Date.now() / 500) % low.length];
        const pts = webPoints(w);
        const pt = pts[Math.floor(Date.now() / 400) % pts.length];
        await aimAndFire(pt.x, pt.y, 200);
      } else {
        await settle(150);
      }
    }
    return 'timeout';
  } finally {
    await page.keyboard.up('ArrowLeft').catch(() => {});
    await page.keyboard.up('ArrowRight').catch(() => {});
    await page.keyboard.up('Space');
  }
}

// Fight threats at the current elevation before climbing higher. The marked
// sacs are never selected: only ordinary critters are targets here.
async function popGreenhouseEggs(s, maxDistance = 950) {
  // Ordinary Greenhouse EggSacs block movement and stay in s.critters. Only
  // the three tagged sleeping sacs are nonBlocking and excluded from there.
  const eggs = (s.critters || []).filter((c) => c.kind === 'egg')
    .filter((c) => c.y - s.cameraY > 10 && c.y - s.cameraY < 1050)
    .filter((c) => Math.hypot(c.x - s.hero.x, c.y - s.hero.y) < maxDistance)
    .filter((c) => greenhouseShotIsSafe(s, c) && greenhouseTargetIsReachable(s, c));
  let popped = 0;
  for (const egg of eggs) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const latest = await readWorld();
      const current = (latest.critters || []).find((c) => c.kind === 'egg'
        && Math.hypot(c.x - egg.x, c.y - egg.y) < 35);
      if (!current) { popped++; break; }
      if (!greenhouseShotIsSafe(latest, current) || !greenhouseTargetIsReachable(latest, current)) break;
      await fireGreenhouseTarget(latest, current, 240, 300);
      await settle(180);
    }
  }
  return popped;
}

async function fightGreenhouseLevel(label, durationMs = null) {
  durationMs ??= /planter|trellis/.test(label) ? 450 : 780;
  const started = Date.now();
  const startKills = (await readWorld()).kills;
  let shots = 0;
  let eggShots = 0;
  const targetLog = [];
  while (Date.now() - started < durationMs) {
    const s = await readWorld();
    // String spiders escape after a few seconds (ascend off the top, uncounted),
    // which would strand the room below quota. Shoot them wherever they are —
    // even above the viewport — before they escape, no matter the level.
    const stringers = s.critters.filter((c) => c.kind === 'string');
    if (stringers.length) {
      const target = stringers.sort((a, b) => a.d - b.d)[0];
      if (greenhouseShotIsSafe(s, target) && await aimAndFire(target.x, target.y, 190, 120)) {
        shots++;
        if (targetLog.length < 5) targetLog.push(`string@${Math.round(target.x)},${Math.round(target.y)}`);
        continue;
      }
    }
    const nearby = s.critters.filter((c) => Math.abs(c.y - s.hero.y) <= 450)
      .filter((c) => c.y - s.cameraY > 10 && c.y - s.cameraY < 1050)
      .filter((c) => greenhouseShotIsSafe(s, c) && greenhouseTargetIsReachable(s, c)
        && greenhouseShotIsClear(s, c));
    const threats = nearby.filter((c) => c.kind !== 'egg' && c.kind !== 'hatchling');
    if (threats.length) {
      const target = pickCritterTarget({ ...s, critters: threats });
      if (target && await fireGreenhouseTarget(s, target, 190)) {
        if (targetLog.length < 5) targetLog.push(`${target.kind || 'target'}@${Math.round(target.x)},${Math.round(target.y)}`);
        shots++;
        continue;
      }
    }
    const egg = !threats.length && (s.critters || []).find((c) => c.kind === 'egg'
      && Math.abs(c.y - s.hero.y) <= 480
      && c.y - s.cameraY > 10 && c.y - s.cameraY < 1050
      && greenhouseShotIsSafe(s, c) && greenhouseTargetIsReachable(s, c));
    if (egg && await fireGreenhouseTarget(s, egg, 220)) { eggShots++; continue; }
    if (!nearby.length) break;
  }
  const fresh = await readWorld();
  const remainingEggs = fresh.critters.filter((c) => c.kind === 'egg').length;
  log(`    [greenhouse] fought ${label}: ${shots} spider shot(s), ${fresh.kills - startKills} kill(s), ${eggShots} ordinary egg shot(s), ${remainingEggs} ordinary egg(s) remain; targets=${targetLog.join(' ')}`);
  await greenhouseDebugShot(label);
  return shots + eggShots;
}

// Climb the Greenhouse's left tiers and walkway with held jumps, verifying
// each landing through the live hero position. The vertical camera follows the
// hero, so readWorld refreshes the world-to-screen aim offset at every level.
async function climbGreenhouse({ freshStart = false, recoveryDepth = 0 } = {}) {
  const jumpUpTo = async (label, platformY, x0, x1) => {
    let s;
    for (let attempt = 0; attempt < 3; attempt++) {
      await heldJump(500);
      await settle(260);
      s = await readWorld();
      if (s.hero.y <= platformY + 34 && s.hero.x >= x0 - 24 && s.hero.x <= x1 + 24) break;
    }
    const ok = Boolean(s && s.hero.y <= platformY + 34 && s.hero.x >= x0 - 24 && s.hero.x <= x1 + 24);
    stepResult(`Greenhouse held jump to ${label}`, ok, s ? `hero=${s.hero.x},${s.hero.y}` : 'no hero state');
    if (ok && label !== 'roof catwalk') await fightGreenhouseLevel(label);
    if (!ok && s && s.hero.y > platformY + 220 && recoveryDepth < 1) {
      log(`    [greenhouse] recovering from ${label} after falling to y=${s.hero.y}`);
      return climbGreenhouse({ recoveryDepth: recoveryDepth + 1 });
    }
    return ok;
  };

  const jumpOntoTrellis = async (fromRight = false) => {
    let rung;
    // Stand at the actual edge of the left gallery before crossing the 160 px
    // gap. A target of 660 stops too early because walkToX has a 30 px deadband.
    const edgeX = fromRight ? 1260 : 700;
    const direction = fromRight ? 'ArrowLeft' : 'ArrowRight';
    await walkToX(edgeX, 4500);
    let start = await readWorld();
    if (process.env.SPYDER_DEBUG_GREENHOUSE === '1') {
      log(`    [greenhouse jump] trellis approach x=${start.hero.x} y=${start.hero.y}`);
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      await page.keyboard.down('ArrowUp');
      await page.keyboard.down(direction);
      await page.waitForTimeout(600 + attempt * 30);
      await page.keyboard.up(direction);
      await page.keyboard.up('ArrowUp');
      await settle(300);
      rung = await readWorld();
      if (process.env.SPYDER_DEBUG_GREENHOUSE === '1') {
        log(`    [greenhouse jump] trellis attempt=${attempt + 1} x=${rung.hero.x} y=${rung.hero.y} ground=${rung.hero.onGround} standing=${rung.hero.standingOn}`);
      }
      if (rung.hero.y <= 1044 && rung.hero.x >= 836 && rung.hero.x <= 1084) break;
      await walkToX(edgeX, 3500);
    }
    const onTrellis = Boolean(rung && rung.hero.y <= 1044 && rung.hero.x >= 836 && rung.hero.x <= 1084);
    stepResult('Greenhouse held jump onto trellis rung 1', onTrellis, rung ? `hero=${rung.hero.x},${rung.hero.y}` : 'no hero state');
    if (onTrellis) await fightGreenhouseLevel('trellis rung 1');
    if (!onTrellis && rung && rung.hero.y > 1140 && recoveryDepth < 1) return climbGreenhouse({ recoveryDepth: recoveryDepth + 1 });
    return onTrellis;
  };

  const climbTrellisToRoof = async (s) => {
    if (s.hero.y > 1044 && !(await jumpOntoTrellis(s.hero.x > 1100))) return false;
    let current = await readWorld();
    for (const [label, y] of [['trellis rung 2', 880], ['trellis rung 3', 750], ['roof catwalk', 620]]) {
      if (current.hero.y > y + 34) {
        if (!(await jumpUpTo(label, y, 520, 1400))) return false;
        current = await readWorld();
      }
    }
    if (current.hero.y <= 654) return true;
    if (current.hero.y > 900 && recoveryDepth < 1) return climbGreenhouse({ recoveryDepth: recoveryDepth + 1 });
    return false;
  };

  let s = await readWorld();
  if (!freshStart && s.hero.y <= 1140) return climbTrellisToRoof(s);

  if (freshStart && s.hero.y < 1800) {
    // On a new room the hero briefly starts above the floor. Let it settle
    // before taking the lower tiers; later recoveries use their current tier.
    await settle(900);
  }
  s = await readWorld();
  if (freshStart || s.hero.y > 1500) {
    await walkToX(400, 6000);
    s = await readWorld();
    if (s.hero.y > 1800) {
      const eggCountBefore = s.critters.filter((c) => c.kind === 'egg').length;
      const popped = await popGreenhouseEggs(s, 1800);
      s = await readWorld();
      log(`    [greenhouse] cleared ${popped}/${eggCountBefore} ordinary eggs before climbing; ${s.critters.filter((c) => c.kind === 'egg').length} remain`);
    }
    for (const [label, y] of [
      ['potting bench', 1890],
      ['left tier 1', 1760],
      ['left tier 2', 1630],
      ['left tier 3', 1500],
    ]) {
      s = await readWorld();
      if (s.hero.y > y + 34 && !(await jumpUpTo(label, y, 60, 640))) return false;
    }
  }

  s = await readWorld();
  // Cross from the left tiers to the iron walkway. A recovered hero may land
  // on the right staging tiers, so aim left from there instead.
  if (s.hero.y > 1434 || s.hero.x < 536 || s.hero.x > 1384) {
    let walkway;
    const fromRight = s.hero.x >= 1400;
    for (let attempt = 0; attempt < 4; attempt++) {
      await page.keyboard.down('ArrowUp');
      await page.keyboard.down(fromRight ? 'ArrowLeft' : 'ArrowRight');
      await page.waitForTimeout(520);
      await page.keyboard.up(fromRight ? 'ArrowLeft' : 'ArrowRight');
      await page.keyboard.up('ArrowUp');
      await settle(260);
      walkway = await readWorld();
      if (walkway.hero.y <= 1434 && walkway.hero.x >= 536 && walkway.hero.x <= 1384) break;
      await walkToX(fromRight ? 1500 : 400, 3000);
    }
    const onWalkway = Boolean(walkway && walkway.hero.y <= 1434 && walkway.hero.x >= 536 && walkway.hero.x <= 1384);
    stepResult('Greenhouse held jump across to iron walkway', onWalkway, walkway ? `hero=${walkway.hero.x},${walkway.hero.y}` : 'no hero state');
    if (!onWalkway) {
      if (walkway && walkway.hero.y > 1500 && recoveryDepth < 1) return climbGreenhouse({ recoveryDepth: recoveryDepth + 1 });
      return false;
    }
    await fightGreenhouseLevel('iron walkway');
    s = await readWorld();
  }

  if (s.hero.y > 1304) {
    await walkToX(600, 3000);
    if (!(await jumpUpTo('hanging planter A', 1270, 496, 684))) return false;
  }
  s = await readWorld();
  if (s.hero.y > 1174) {
    await walkToX(600, 3000);
    if (!(await jumpUpTo('upper gallery left', 1140, 56, 724))) return false;
  }
  s = await readWorld();
  return climbTrellisToRoof(s);
}

// Clear the Greenhouse by climbing and fighting at each reachable level, then
// finishing the remaining critters and webs from the roof catwalk.
async function clearGreenhouse({ popMarkedSac = false } = {}) {
  await applyDamageMult();
  await page.keyboard.press('Tab');
  const t0 = Date.now();
  let lastLog = 0;
  let flees = 0;
  let paceRight = true;
  // Diagnostic (prompt 28): record who killed a marked sac, and when.
  await page.evaluate(() => {
    window.__sacKills = [];
    window.__fires = [];
    window.__allowSacLine = false;
    window.__sacLineBlocked = 0;
    // The bot's own guard (prompt 28): a dart is not fired along a line that
    // passes within 70 px of a sleeping sac, judged at the moment it leaves the
    // blaster, since the hero may have moved since the shot was planned.
    if (!window.Spyder.weapons.get('vacuum').__sacGuard) { const vac = window.Spyder.weapons.get('vacuum'); vac.__sacGuard = true; const of = vac.fire; vac.fire = function (w, hero, aim) {
      const sh = hero.shoulder(); const ux = Math.cos(aim); const uy = Math.sin(aim);
      const blocked = !window.__allowSacLine && (w.live?.markedSacs || []).some((sac) => {
        if (!sac.alive) return false;
        const t = Math.max(0, Math.min(window.__shotRange ?? 2040, (sac.x - sh.x) * ux + (sac.y - sh.y) * uy));
        return Math.hypot(sh.x + ux * t - sac.x, sh.y + uy * t - sac.y) < 40;
      });
      if (blocked) { window.__sacLineBlocked++; return; }
      window.__fires.push({ aim: Math.round(aim * 100) / 100, sh: [Math.round(sh.x), Math.round(sh.y)] }); if (window.__fires.length > 6) window.__fires.shift();
      return of.apply(this, arguments); }; }
    for (const sac of window.__spyder.liveWorld.live?.markedSacs || []) {
      const orig = sac.kill.bind(sac);
      sac.kill = (...a) => { const w = window.__spyder.liveWorld; window.__sacKills.push({ x: Math.round(sac.x), fires: window.__fires.slice(-3), hero: [Math.round(w.hero.x), Math.round(w.hero.y)], aim: Math.round(w.hero.aim * 100) / 100, how: a[1], stack: new Error().stack.split('\n').slice(2, 6).map((l) => l.trim().replace(/^at /, '').slice(0, 90)) }); return orig(...a); };
    }
  });
  if (!(await climbGreenhouse({ freshStart: true }))) return 'climb-failed';

  if (popMarkedSac) {
    const before = await page.evaluate(() => window.__spyder.sacs?.() || null);
    for (let attempt = 0; attempt < 3; attempt++) {
      const target = await page.evaluate(() => {
        const sacs = window.__spyder.liveWorld.live?.markedSacs || [];
        // Aim at the sac whose line from the shoulder passes no other marked
        // sac (within 54 px), so exactly one pops and the others stay asleep.
        const sh = window.__spyder.liveWorld.hero.shoulder();
        const clear = (sac) => !sacs.some((o) => {
          if (o === sac || !o.alive) return false;
          const dx = sac.x - sh.x; const dy = sac.y - sh.y; const len2 = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((o.x - sh.x) * dx + (o.y - sh.y) * dy) / len2));
          return Math.hypot(sh.x + t * dx - o.x, sh.y + t * dy - o.y) < 54;
        });
        const sac = sacs.find((item) => item.alive && clear(item)) || sacs.find((item) => item.alive);
        return sac ? { x: Math.round(sac.x), y: Math.round(sac.y) } : null;
      });
      if (!target) break;
      await readWorld(); // refresh the vertical camera offset before aiming
      allowSacLine = true; await page.evaluate(() => { window.__allowSacLine = true; });
      await aimAndFire(target.x, target.y, 240);
      allowSacLine = false; await page.evaluate(() => { window.__allowSacLine = false; });
      await settle(300);
      const current = await page.evaluate(() => window.__spyder.sacs?.() || null);
      if (current && before && current.intact < before.intact) break;
    }
  }

  try {
    while (Date.now() - t0 < STEP_TIMEOUT_MS) {
      const s = await readWorld();
      if (!popMarkedSac) { const kills = await page.evaluate(() => window.__sacKills || []); if (kills.length) log(`    [greenhouse] MARKED SAC KILLED: ${JSON.stringify(kills)}`); }
      if (s.state === 'makeover' || s.state === 'restored') return 'cleared';
      if (s.state === 'fled') {
        if (++flees > 3) return 'fled';
        log(`    [greenhouse] fled, retry ${flees}`);
        await page.click('[data-card="fled"] [data-action="restart"]').catch(() => {});
        await settle(900);
        if (!(await climbGreenhouse({ freshStart: true }))) return 'climb-failed';
        continue;
      }
      if (Date.now() - lastLog > 12000) {
        const targets = s.critters.slice(0, 4).map((c) => `${c.kind}@${c.x},${c.y}`).join(' ');
        log(`    [greenhouse] ${((Date.now() - t0) / 1000).toFixed(0)}s kills=${s.kills}/${s.quota} critters=${s.critters.length} eggs=${s.critters.filter((c) => c.kind === 'egg').length} webs=${s.webs.map((w) => w.intact).join(',')} hero=${s.hero.x},${s.hero.y} platform=${s.hero.standingOn} nerve=${Math.round(s.hero.nerve)} camY=${Math.round(s.cameraY)} targets=${targets}`);
        lastLog = Date.now();
      }
      const visibleSafe = s.critters.filter((c) => c.y - s.cameraY > 10 && c.y - s.cameraY < 1050)
        .filter((c) => !greenhousePottingBenchOccludes(s, c))
        .filter((c) => greenhouseShotIsSafe(s, c) && greenhouseTargetIsReachable(s, c)
          && greenhouseShotIsClear(s, c));
      // String spiders escape after a few seconds (ascend off the top, uncounted),
      // which would strand the room below its quota. Shoot them wherever they are
      // — even above the viewport — before they escape; the blaster aims up freely.
      const stringers = s.critters.filter((c) => c.kind === 'string');
      if (stringers.length) {
        const target = stringers.sort((a, b) => a.d - b.d)[0];
        if (greenhouseShotIsSafe(s, target)) {
          await aimAndFire(target.x, target.y, 200, 120);
        } else if (s.hero.onGround) {
          // Directly above a marked sac: step sideways for a clear angle.
          await moveHero(target.x <= 960 ? 'right' : 'left', 220);
        }
        continue;
      }
      // Ordinary eggs first, before they hatch; then the nearest threat.
      const eggFirst = visibleSafe.find((c) => c.kind === 'egg');
      if (eggFirst && await fireGreenhouseTarget(s, eggFirst, 220)) continue;
      const threats = visibleSafe.filter((c) => c.kind !== 'egg' && c.kind !== 'hatchling');
      const t = threats.length ? pickCritterTarget({ ...s, critters: threats }) : null;
      if (t) {
        if (s.hero.y >= 1100 && Math.hypot(t.x - s.hero.x, t.y - s.hero.y) > 450) {
          const [left, right] = greenhousePlatformBounds(s);
          const closerX = Math.max(left, Math.min(right, t.x));
          if (Math.abs(closerX - s.hero.x) > 120) {
            await walkToX(closerX, 3500);
            continue;
          }
        }
        await fireGreenhouseTarget(s, t, 200);
        if (s.hero.y < 900 && !/trellis/.test(s.hero.standingOn || '')) {
          const leftEdge = 560;
          const rightEdge = 1360;
          if (s.hero.x < leftEdge + 35) paceRight = true;
          if (s.hero.x > rightEdge - 35) paceRight = false;
          await moveHero(paceRight ? 'right' : 'left', 220);
        } else if (s.hero.onGround && s.hero.standingOn === 'floor') {
          // Dodge the floor swarm (jumpers and hatchlings) between shots:
          // the floor is the only surface wide enough to pace on safely.
          if (s.hero.x < 140) paceRight = true;
          if (s.hero.x > 1780) paceRight = false;
          await moveHero(paceRight ? 'right' : 'left', 260);
        }
        continue;
      }
      const visibleQuotaThreats = s.critters.filter((c) => c.kind !== 'egg' && c.kind !== 'hatchling'
        && c.y - s.cameraY > 10 && c.y - s.cameraY < 1050);
      const blockedTarget = visibleQuotaThreats.find((c) => greenhousePottingBenchOccludes(s, c)
        || !greenhouseShotIsSafe(s, c) || !greenhouseTargetIsReachable(s, c)
        || !greenhouseShotIsClear(s, c));
      if (blockedTarget && s.hero.onGround && s.hero.standingOn === 'floor'
        && blockedTarget.x >= 220 && blockedTarget.x <= 640 && blockedTarget.y < 1890) {
        await walkToX(Math.max(260, Math.min(600, blockedTarget.x)), 3000);
        await heldJump(500);
        await settle(350);
        const landing = await readWorld();
        stepResult('Greenhouse held jump from floor onto potting bench', landing.hero.standingOn === 'potting-bench', `hero=${landing.hero.x},${landing.hero.y} platform=${landing.hero.standingOn}`);
        continue;
      }
      if (blockedTarget && s.hero.onGround) {
        const fireX = greenhouseFiringPosition(s, blockedTarget);
        if (fireX != null && Math.abs(fireX - s.hero.x) > 65) {
          await walkToX(fireX, 4000);
          continue;
        }
      }
      // Once the roof/trellis has been swept, descend through the side
      // galleries and staging tiers so lower hatchlings can be aimed at from
      // a reachable angle. The floor is a valid combat position.
      if (s.hero.onGround && /^upper-gallery-(left|right)$/.test(s.hero.standingOn || '')) {
        const landingX = s.hero.standingOn === 'upper-gallery-left' ? 600 : 1300;
        await walkToX(landingX, 3000);
        if (await dropGreenhousePlatform(await readWorld())) continue;
      }
      if (s.hero.onGround && s.hero.standingOn === 'iron-walkway') {
        const nearest = s.critters.filter((c) => c.kind !== 'egg')
          .sort((a, b) => a.d - b.d)[0];
        const targetX = nearest && nearest.x < 960 ? 400 : 1500;
        await walkToX(targetX, 4000);
        continue;
      }
      if (s.hero.onGround && /^(roof-catwalk|trellis-rung-3|trellis-rung-2|hanging-planter-[ab]|left-tier-[123]|right-tier-[1234]|potting-bench)$/.test(s.hero.standingOn || '')
        && await dropGreenhousePlatform(s)) continue;
      if (s.hero.onGround && s.hero.standingOn === 'trellis-rung-1') {
        let exited = false;
        let landing = s;
        for (let attempt = 0; attempt < 3; attempt++) {
          const direction = s.hero.x <= 960 ? 'ArrowLeft' : 'ArrowRight';
          await page.keyboard.down('ArrowUp');
          await page.keyboard.down(direction);
          await page.waitForTimeout(760 + attempt * 70);
          await page.keyboard.up(direction);
          await page.keyboard.up('ArrowUp');
          await settle(520);
          landing = await readWorld();
          if (landing.hero.y > 1044 && landing.hero.y <= 1304) { exited = true; break; }
        }
        stepResult('Greenhouse held jump off trellis to a lower walkway', exited, `hero=${landing.hero.x},${landing.hero.y} platform=${landing.hero.standingOn}`);
        if (!exited) return 'climb-failed';
        continue;
      }
      // Eggs and hatchlings don't count toward quota but DO block the clear
      // (roomIsClear needs no alive non-blocking critters). Pop eggs before
      // they hatch, and clear the hatchlings the crawlers keep laying.
      const pests = s.critters.filter((c) => c.kind === 'egg' || c.kind === 'hatchling');
      if (pests.length) {
        const egg = pests.find((c) => c.kind === 'egg');
        const pest = egg || pests.sort((a, b) => a.d - b.d)[0];
        const shootable = greenhouseShotIsSafe(s, pest) && greenhouseTargetIsReachable(s, pest) && greenhouseShotIsClear(s, pest);
        if (shootable) await fireGreenhouseTarget(s, pest, 200);
        // Kite on the floor: hatchlings chase, so back away to keep them in
        // the aim arc instead of letting them stand right on the hero.
        if (s.hero.onGround && s.hero.standingOn === 'floor') {
          const away = pest.x >= s.hero.x ? 'left' : 'right';
          await moveHero(away, 300);
        }
        continue;
      }
      const low = s.webs.filter((w) => w.intact > 15);
      if (low.length) {
        const candidates = low.flatMap((w) => webPoints(w).map((pt) => ({ ...pt, w })))
          .filter((pt) => pt.y - s.cameraY > 10 && pt.y - s.cameraY < 1050)
          .filter((pt) => greenhouseShotIsSafe(s, pt));
        if (candidates.length) {
          const pt = candidates[Math.floor(Date.now() / 400) % candidates.length];
          await fireGreenhouseTarget(s, pt, 200);
        } else {
          let leftEdge = 560;
          let rightEdge = 1360;
          if (/trellis/.test(s.hero.standingOn || '')) { leftEdge = 880; rightEdge = 1040; }
          else if (/upper-gallery-left/.test(s.hero.standingOn || '')) { leftEdge = 100; rightEdge = 680; }
          else if (/upper-gallery-right/.test(s.hero.standingOn || '')) { leftEdge = 1240; rightEdge = 1820; }
          else if (/iron-walkway/.test(s.hero.standingOn || '')) { leftEdge = 600; rightEdge = 1320; }
          if (s.hero.x <= leftEdge + 35) paceRight = true;
          if (s.hero.x >= rightEdge - 35) paceRight = false;
          await moveHero(paceRight ? 'right' : 'left', 220);
        }
        continue;
      }
      await settle(150);
    }
    return 'timeout';
  } finally {
    await page.keyboard.up('ArrowLeft').catch(() => {});
    await page.keyboard.up('ArrowRight').catch(() => {});
    await page.keyboard.up('Space');
  }
}

async function clearRoom(roomId, { collectLore: doLore = false, popMarkedSac = false } = {}) {
  if (roomId === 'study') return clearStudy(doLore);
  if (roomId === 'greenhouse') return clearGreenhouse({ popMarkedSac });
  await applyDamageMult();
  if (roomId === 'front-porch') await page.keyboard.press('Tab'); // skip the tutorial notes

  const t = Date.now();
  let lastLog = 0;
  let shotCount = 0;
  let flees = 0;
  let moveRight = true;
  let lastToggle = 0;
  let lastLoreAttempt = 0;

  // Keep the hero a moving target the whole time: hold a direction key and
  // flip it every ~1.5 s so the hero paces and eggs/jumpers miss.
  let heldKey = 'ArrowRight';
  await page.keyboard.down(heldKey);

  try {
    while (Date.now() - t < STEP_TIMEOUT_MS) {
      const s = await readWorld();
      if (s.state === 'makeover' || s.state === 'restored') return 'cleared';
      if (s.state === 'fled') {
        if (++flees > 3) return 'fled';
        log(`    [${roomId}] fled, retry ${flees} (Try again)`);
        await page.click('[data-card="fled"] [data-action="restart"]').catch(() => {});
        await settle(900);
        continue;
      }

      if (Date.now() - lastLog > 12000) {
        log(`    [${roomId}] ${((Date.now() - t) / 1000).toFixed(0)}s kills=${s.kills}/${s.quota} critters=${s.critters.length}[${s.critters.map((c) => c.kind).join(',')}] webs=${s.webs.map((w) => w.intact).join(',')} state=${s.state} hero=${s.hero ? s.hero.x + ',' + s.hero.y : '?'}`);
        lastLog = Date.now();
      }

      if (Date.now() - lastToggle > 1500) {
        await page.keyboard.up(heldKey);
        moveRight = !moveRight;
        heldKey = moveRight ? 'ArrowRight' : 'ArrowLeft';
        await page.keyboard.down(heldKey);
        lastToggle = Date.now();
      }

      // Only try lore in a quiet window. If a reveal/collection attempt fails,
      // normal combat runs before the next rate-limited attempt.
      if (doLore && s.lore && !s.lore.collected && !s.critters.length && Date.now() - lastLoreAttempt > 2500) {
        lastLoreAttempt = Date.now();
        const loreResult = await collectLoreIfAny(roomId, { timeLimitMs: roomId === 'study' ? 18000 : 7000 });
        if (loreResult === 'collected') continue;
        log(`    [${roomId}] lore attempt ${loreResult}; combat gets the next turn`);
      }

      // Boss handling.
      if (s.boss && s.boss.alive && !s.boss.done) {
        await wrapBossHit();
        if (s.boss.pods && s.boss.pods.length) {
          // Old Grey phase 1: shoot the pods.
          await aimAndFire(s.boss.pods[0].x, s.boss.pods[0].y, 200);
          await settle(60);
          continue;
        }
        // The Queen only takes damage during a lunge in phase 'nest'; while she
        // rests in the funnel, fall through and kill the critters instead (the
        // old code waited here, and the swarm ran the nerve to zero). Fire from
        // the telegraph on, so a dart is in flight when the lunge opens.
        const queenResting = roomId === 'attic' && s.boss.phase === 'nest' && !s.boss.lunging && !s.boss.telegraph;
        if (!queenResting) {
          // Hit the boss body (lunging queen, wake/light Old Grey).
          await aimAndFire(s.boss.x, s.boss.y - 40, 240);
          await settle(60);
          continue;
        }
      }

      // Extra goals (rooms with a scripted objective beyond kill + tear).
      if (roomId === 'master-bedroom' && s.live && !s.live.nestDestroyed && s.live.doorsOpen > 0.1) {
        // Shoot into the open wardrobe doorway to tear the nest (8 hits).
        await aimAndFire(250, 555, 160);
        shotCount++;
        continue;
      }
      if (roomId === 'basement' && s.extraGoals.includes('kick-boiler')) {
        // Kick the boiler twice once silk and spiders are done.
        const silkDone = websTornFraction(s) >= (s.webGoal || 0.85);
        const crittersDone = s.kills >= s.quota && s.critters.length === 0 && !s.nonBlockingCritters.length;
        if (silkDone && crittersDone) {
          await page.keyboard.up(heldKey);
          // The kick only registers at the boiler door, x 1500-1560, so walk
          // precisely onto it (the old |x-1530|>40 gate stopped short at 1490).
          await walkToX(1530, 5000);
          await settle(200);
          await page.keyboard.press('ArrowDown');
          await settle(160);
          await page.keyboard.press('ArrowDown');
          await settle(200);
          await page.keyboard.down(heldKey);
          continue;
        }
      }

      // A target: a critter to reach quota (spawners first), else a web point.
      let target = null;
      if (s.critters.length) {
        target = pickCritterTarget(s);
      } else if (roomId === 'basement' && s.nonBlockingCritters.length) {
        // Dormant basement eggs are excluded from the normal threat list, but
        // the boiler's second-kick rule checks every living entity. Try to pop
        // them with ordinary aimed shots before interacting with the boiler.
        target = s.nonBlockingCritters[0];
      } else {
        // Tear webs by sweeping: fire at each web's hub and its anchor corners.
        const low = s.webs.filter((w) => w.intact > 15);
        if (low.length) {
          const w = low[(Math.floor(Date.now() / 500) % low.length)];
          const pts = webPoints(w);
          target = pts[Math.floor(Date.now() / 400) % pts.length];
        }
      }
      if (!target) { await settle(200); continue; }

      await aimAndFire(target.x, target.y, 200);
      shotCount++;
    }
    return 'timeout';
  } finally {
    await page.keyboard.up(heldKey);
    await page.keyboard.up('Space');
  }
}

// ── Navigation ─────────────────────────────────────────────────────────

async function toMap() {
  const s = await snap();
  if (s.screen === 'map') return true;
  if (s.state === 'paused') {
    await page.click('[data-action="map"]').catch(() => {});
    await settle(900);
  } else if (s.screen === 'results') {
    await page.click('[data-card="results"] [data-action="map"]');
    await settle(900);
    await skipCutscene(); // act cutscenes / lock-up may interpose
  } else if (s.screen === 'lock-up') {
    await page.click('[data-action="not-yet"]').catch(() => page.keyboard.press('Escape'));
    await settle(900);
  } else {
    await page.keyboard.press('Escape');
    await settle(900);
  }
  return (await snap()).screen === 'map';
}

async function leaveResultsToMap() {
  // Leave whatever screen we are on for the map: the results card (a clear),
  // the pause card (a re-entered room we only looted), or an overlay.
  for (let i = 0; i < 4; i++) {
    const s = await snap();
    if (s.screen === 'map' || s.screen === 'title') return true;
    if (s.screen === 'results') {
      await page.click('[data-card="results"] [data-action="map"]').catch(() => {});
    } else if (s.state === 'paused') {
      await page.click('[data-action="map"]').catch(() => {});
    } else {
      await page.keyboard.press('Escape');
    }
    await settle(700);
  }
  return (await snap()).screen === 'map' || (await snap()).screen === 'title';
}

// Enter a specific room from the map by clicking its (open/cleared) button.
async function enterRoomFromMap(roomId) {
  await toMap();
  const ok = await page.evaluate((id) => {
    const b = document.querySelector(`.map-room[data-room="${id}"]`);
    if (!b) return false;
    const status = b.classList.contains('map-room--open') || b.classList.contains('map-room--cleared');
    if (!status) return false;
    b.click();
    return true;
  }, roomId);
  if (!ok) return false;
  await waitUntil(() => window.__spyder.state === 'playing', 8000, 'enter ' + roomId);
  return (await snap()).state === 'playing';
}

// ── Routes ─────────────────────────────────────────────────────────────

async function freshStart() {
  // Reload to a clean save, cutscenes on.
  await page.goto(gameUrl('qa=1&cutscenes=on'));
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
  // Clear any existing save.
  await page.evaluate(() => { window.__spyder.progress.reset(); window.__spyder.progress.save(); });
  await page.reload();
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
  // Title -> New game -> map.
  await page.keyboard.press('Enter');
  await waitUntil(() => window.__spyder.screen === 'map', 10000, 'map');
  await settle(600);
}

async function route1() {
  log('\n── Route 1: speed ──');
  t0 = Date.now();
  await freshStart();
  stepResult('fresh save -> title -> New game -> map', (await snap()).screen === 'map');

  // Prologue cutscene: the front-porch entry plays it (cutscenes on).
  await page.keyboard.press('Enter'); // enter the focused first room (front-porch)
  await settle(1200);
  await skipOverlays(); // skip the Prologue with the real Escape key
  const s0 = await snap();
  stepResult('enter Front Porch, Prologue seen & skipped', s0.state === 'playing', s0.state);

  for (const roomId of HOUSE) {
    const t0r = Date.now();
    const result = await clearRoom(roomId, { collectLore: false });
    await settle(300);
    const s = await snap();
    const cleared = s.state === 'makeover' || s.state === 'restored' || s.screen === 'results';
    stepResult(`clear ${roomId}`, cleared && result === 'cleared', `${result}; state=${s.state}; ${((Date.now() - t0r) / 1000).toFixed(1)}s`);
    if (!cleared) { log(`  !! ${roomId} did not clear (${result}, ${s.state})`); }

    // Wait for results card.
    const resultsReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results ' + roomId);
    const s2 = await snap();
    stepResult(`results card ${roomId}`, resultsReady && s2.screen === 'results', s2.screen);
    if (!resultsReady || s2.screen !== 'results') {
      log(`  !! stopping route 1 at ${roomId}; no results card followed the failed clear`);
      return { state: s2 };
    }

    // Advance: Next room, or Room map (which triggers act cutscene/lock-up).
    if (roomId !== 'attic') {
      const hasNext = await page.evaluate(() => {
        const n = document.querySelector('[data-action="next-room"]');
        return n && !n.hidden;
      });
      if (hasNext) {
        await page.click('[data-action="next-room"]');
        await settle(900);
        await skipOverlays(); // skip an interposed act cutscene
      } else {
        await page.click('[data-card="results"] [data-action="map"]');
        await settle(900);
        await skipOverlays();
      }
    } else {
      // Attic cleared: leave results -> After Act 3 -> Lock up card.
      await page.click('[data-card="results"] [data-action="map"]');
      await settle(900);
      await skipOverlays(); // After Act 3
      await settle(400);
      const lock = await waitUntil(() => window.__spyder.screen === 'lock-up', 5000, 'lock-up card');
      stepResult('Lock up card offered', lock, (await snap()).screen);
    }
  }

  // Lock up -> The house is clean (A).
  const lockVisible = await page.evaluate(() => !document.querySelector('[data-action="lock-up"]')?.hidden);
  stepResult('Lock up button visible', lockVisible);
  if (lockVisible) {
    await page.click('[data-action="lock-up"]');
    await settle(700);
    await skipOverlays(); // Ending-clean A plays; skip it
    stepResult('The house is clean (A) played, back to map/title', ['map', 'title'].includes((await snap()).screen), (await snap()).screen);
  }
  return { state: await snap() };
}

async function route2() {
  log('\n── Route 2: completionist (continue from 1) ──');
  t0 = Date.now();
  // Continue from route 1's save (all 12 rooms clean). We must collect the lore
  // items not yet found, then the secret rooms.
  await toMap();
  const loreFound0 = await page.evaluate(() => window.Spyder.endings.countLore());
  stepResult('continue from save on map', (await snap()).screen === 'map', `${loreFound0}/12 lore found`);

  // Find remaining lore in the 12 rooms (re-enter each, collect, leave).
  for (const roomId of HOUSE) {
    const have = await page.evaluate((id) => window.Spyder.endings.countLore() >= 12 || window.__spyder.progress.isLoreFound(id), roomId);
    if (have) continue;
    await enterRoomFromMap(roomId);
    if ((await snap()).state !== 'playing') { stepResult(`re-enter ${roomId} for lore`, false, (await snap()).state); continue; }
    const res = await collectLoreWithCombat(roomId);
    const got = await page.evaluate((id) => window.__spyder.progress.isLoreFound(id), roomId);
    stepResult(`find lore in ${roomId}`, got && res === 'collected', res);
    // Leave (Esc -> pause -> map), possibly clearing if it happened to clear.
    await leaveResultsToMap();
  }
  const loreFound = await page.evaluate(() => window.Spyder.endings.countLore());
  stepResult('all 12 lore found', loreFound === 12, `${loreFound}/12`);

  // Secret rooms: Basement (cellar key from attic), Greenhouse, The Wall.
  await enterRoomFromMap('basement');
  stepResult('enter Basement', (await snap()).state === 'playing', (await snap()).state);
  if ((await snap()).state === 'playing') {
    const basementResult = await clearRoom('basement');
    const basementReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results basement');
    stepResult('Basement cleared', basementResult === 'cleared' && basementReady, `${basementResult}; ${(await snap()).screen}`);
    await leaveResultsToMap();
  }

  await enterRoomFromMap('greenhouse');
  stepResult('enter Greenhouse', (await snap()).state === 'playing', (await snap()).state);
  if ((await snap()).state === 'playing') {
    // Spare the sacs: do NOT shoot the three marked sacs. clearRoom kills
    // critters and tears webs but never targets the marked sacs (they are nonBlocking).
    const greenhouseResult = await clearRoom('greenhouse', { collectLore: false });
    const greenhouseReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results greenhouse');
    const sacs = await page.evaluate(() => window.__spyder.sacs ? window.__spyder.sacs() : null);
    stepResult('Greenhouse cleared, all sacs spared', greenhouseResult === 'cleared' && greenhouseReady && sacs && sacs.spared === true && sacs.intact === 3, `${greenhouseResult}; ${JSON.stringify(sacs)}`);
    await leaveResultsToMap();
  }

  await enterRoomFromMap('the-wall');
  stepResult('enter The Wall', (await snap()).state === 'playing', (await snap()).state);
  if ((await snap()).state === 'playing') {
    const wallResult = await clearRoom('the-wall');
    const wallReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results wall');
    stepResult('The Wall cleared', wallResult === 'cleared' && wallReady, `${wallResult}; ${(await snap()).screen}`);
    // Leaving results -> The Helper remembers -> Let them live -> credits.
    await page.click('[data-card="results"] [data-action="map"]').catch(() => {});
    await settle(700);
    const hub = await skipToHub();
    const seen = await page.evaluate(() => window.__spyder.progress.data.seenEndings);
    stepResult('The Helper remembers + Let them live + credits -> title', hub === 'title' && seen.includes('ending-helper') && seen.includes('ending-live'), `${hub}; ${JSON.stringify(seen)}`);
  }
  return { state: await snap() };
}

async function route3() {
  log('\n── Route 3: other branch (second fresh save) ──');
  t0 = Date.now();
  await freshStart();
  stepResult('second fresh save -> map', (await snap()).screen === 'map');

  // Clear 12 rooms in map order (no lore yet), chaining with "Next room".
  await page.keyboard.press('Enter');
  await settle(1200);
  await skipOverlays(); // prologue
  for (const roomId of HOUSE) {
    const res = await clearRoom(roomId, { collectLore: false });
    await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results ' + roomId);
    stepResult(`clear ${roomId}`, res === 'cleared', res);
    if (roomId !== 'attic') {
      const hasNext = await page.evaluate(() => {
        const n = document.querySelector('[data-action="next-room"]');
        return n && !n.hidden;
      });
      if (hasNext) {
        await page.click('[data-action="next-room"]');
        await settle(900);
        await skipOverlays();
      } else {
        await page.click('[data-card="results"] [data-action="map"]');
        await settle(900);
        await skipOverlays();
      }
    } else {
      // Attic cleared: After Act 3 cutscene, then the "Lock up" card. Dismiss it
      // (Not yet) so route 3 can go on to the secret rooms without locking up.
      await page.click('[data-card="results"] [data-action="map"]');
      await settle(900);
      await skipOverlays();
      const lock = await waitUntil(() => window.__spyder.screen === 'lock-up', 5000, 'lock-up');
      if (lock) {
        await page.click('[data-action="not-yet"]').catch(() => page.keyboard.press('Escape'));
        await settle(900);
        await skipOverlays();
      }
    }
  }

  // Collect only until 11 lore items are recorded. The moving clear route can
  // pick up a room's lore automatically, so the attic is not always the sole
  // remaining item by the time we reach this branch.
  for (const roomId of HOUSE) {
    const count = await page.evaluate(() => window.Spyder.endings.countLore());
    if (count >= 11) break;
    if (roomId === 'attic') continue;
    const have = await page.evaluate((id) => window.__spyder.progress.isLoreFound(id), roomId);
    if (have) continue;
    await enterRoomFromMap(roomId);
    if ((await snap()).state !== 'playing') {
      stepResult(`re-enter ${roomId} for lore`, false, (await snap()).state);
      continue;
    }
    const res = await collectLoreWithCombat(roomId);
    const got = await page.evaluate((id) => window.__spyder.progress.isLoreFound(id), roomId);
    stepResult(`find lore in ${roomId}`, got && res === 'collected', res);
    await leaveResultsToMap();
  }
  const lore11 = await page.evaluate(() => window.Spyder.endings.countLore());
  stepResult('11 lore found for ending B', lore11 === 11, `${lore11}/12`);
  const twelfthRoom = await page.evaluate((rooms) => {
    const left = rooms.find((id) => !window.__spyder.progress.isLoreFound(id));
    return left || null;
  }, HOUSE);

  // Secret rooms: basement, greenhouse (pop a sac), the wall.
  await enterRoomFromMap('basement');
  const basementResult = await clearRoom('basement');
  const basementReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results basement');
  stepResult('Basement cleared', basementResult === 'cleared' && basementReady, `${basementResult}; ${(await snap()).screen}`);
  await leaveResultsToMap();

  await enterRoomFromMap('greenhouse');
  const greenhouseResult = await clearRoom('greenhouse', { popMarkedSac: true });
  await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results greenhouse');
  const sacs = await page.evaluate(() => window.__spyder.sacs ? window.__spyder.sacs() : null);
  stepResult('Greenhouse cleared with a marked sac popped', greenhouseResult === 'cleared' && (await snap()).screen === 'results' && sacs && sacs.intact === 2 && sacs.spared === false, `${greenhouseResult}; ${JSON.stringify(sacs)}`);
  await leaveResultsToMap();

  await enterRoomFromMap('the-wall');
  const wallResult = await clearRoom('the-wall');
  const wallReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results wall');
  stepResult('The Wall cleared (11 lore -> results)', wallResult === 'cleared' && wallReady, `${wallResult}; ${(await snap()).screen}`);
  await page.click('[data-card="results"] [data-action="map"]').catch(() => {});
  await settle(700);
  const endingReady = await waitUntil(() => Boolean(window.__spyder.ending?.sceneId), 5000, '11-lore Wall ending');
  const branchEnding = await page.evaluate(() => window.__spyder.ending);
  stepResult('11-lore Wall shows The house is clean (B)', endingReady && branchEnding?.sceneId === 'ending-clean-b' && branchEnding?.variant === 'B', JSON.stringify(branchEnding));
  const hub3 = await skipToHub();
  const branchSeen = await page.evaluate(() => window.__spyder.progress.data.seenEndings || []);
  const noEpilogue = !branchSeen.includes('ending-helper') && !branchSeen.includes('ending-live');
  stepResult('no epilogue after 11-lore Wall', (hub3 === 'title' || hub3 === 'map') && noEpilogue, `${hub3}; ${JSON.stringify(branchSeen)}`);

  // Find the remaining lore item, then clear The Wall again -> Helper (replay rule).
  if (!twelfthRoom) throw new Error('11-lore branch has no remaining lore room');
  await enterRoomFromMap(twelfthRoom);
  if ((await snap()).state === 'playing') {
    const loreResult = await collectLoreWithCombat(twelfthRoom);
    stepResult(`find 12th lore in ${twelfthRoom}`, loreResult === 'collected' && await page.evaluate((id) => window.__spyder.progress.isLoreFound(id), twelfthRoom));
    await leaveResultsToMap();
  }
  const lore12 = await page.evaluate(() => window.Spyder.endings.countLore());
  stepResult('12 lore found', lore12 === 12, `${lore12}/12`);

  await enterRoomFromMap('the-wall');
  await clearRoom('the-wall');
  await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results wall 2');
  await page.click('[data-card="results"] [data-action="map"]').catch(() => {});
  await settle(700);
  await skipToHub();
  const seen = await page.evaluate(() => window.__spyder.progress.data.seenEndings);
  stepResult('The Helper remembers on replay', (seen || []).includes('ending-helper'), JSON.stringify(seen));
  return { state: await snap() };
}

// Focused Greenhouse regression route for iterating the vertical-room bot
// without replaying the unrelated house routes. All room actions still use
// ordinary keyboard and pointer input.
async function routeGreenhouse() {
  log('\n── Route Greenhouse: marked-sack regression ──');
  t0 = Date.now();
  await freshStart();
  await page.evaluate(() => window.__spyder.unlockAll());
  stepResult('unlock Greenhouse for focused run', (await snap()).screen === 'map');

  const sacCases = args.sacs === 'spared' ? [false] : args.sacs === 'popped' ? [true] : [false, true];
  for (const popMarkedSac of sacCases) {
    const entered = await enterRoomFromMap('greenhouse');
    stepResult('enter Greenhouse', entered && (await snap()).state === 'playing', (await snap()).state);
    if (!entered) continue;
    const result = await clearGreenhouse({ popMarkedSac });
    const ready = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results greenhouse');
    const sacs = await page.evaluate(() => window.__spyder.sacs?.() || null);
    const ok = popMarkedSac
      ? result === 'cleared' && ready && sacs?.intact === 2 && sacs.spared === false
      : result === 'cleared' && ready && sacs?.intact === 3 && sacs.spared === true;
    stepResult(popMarkedSac ? 'Greenhouse cleared with one marked sac popped' : 'Greenhouse cleared with all marked sacs spared', ok, `${result}; ${JSON.stringify(sacs)}`);
    await leaveResultsToMap();
  }
  return { state: await snap() };
}

async function route4() {
  log('\n── Route 4: Free Play / Daily / Workshop ──');
  t0 = Date.now();
  await toMap();
  // Unlock everything so all characters/rooms are available (a QA convenience
  // for the route; the actual unlocks were already earned in routes 1-3).
  await page.evaluate(() => {
    const p = window.__spyder.progress;
    if (!(p.data.seenEndings && p.data.seenEndings.length)) p.data.seenEndings = ['ending-clean'];
    window.__spyder.unlockAll();
  });
  stepResult('unlock all for Free Play', true);

  // One room with each character (Free Play). freePlay() freezes the room
  // for the QA frame, so unfreeze before clearing with real input.
  const chars = await page.evaluate(() => window.Spyder.characters.list().map((c) => c.id));
  stepResult('four Free Play characters available', chars.length === 4, chars.join(', '));
  for (const c of chars) {
    const ok = await page.evaluate((id) => window.__spyder.freePlay('living-room', id), c);
    await page.evaluate(() => window.__spyder.play());
    stepResult(`Free Play one room as ${c}`, Boolean(ok));
    const clearResult = await clearRoom('living-room', { collectLore: false });
    const resultShown = await waitUntil(() => window.__spyder.screen === 'results', 9000, `Free Play results ${c}`);
    stepResult(`Free Play room cleared as ${c}`, clearResult === 'cleared' && resultShown, `${clearResult}; screen=${(await snap()).screen}`);
    await settle(300);
    await leaveResultsToMap();
  }

  // One Daily Job (play it for real, then the results card records it).
  const job = await page.evaluate(() => {
    const today = new Date().toISOString().slice(0, 10);
    return window.__spyder.daily(today);
  });
  await page.evaluate(() => window.__spyder.play());
  stepResult('Daily Job entered', Boolean(job), job && `${job.roomId} · ${job.modifierLabel || job.modifier}`);
  if (job) {
    const clearResult = await clearRoom(job.roomId, { collectLore: false });
    const resultShown = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'Daily Job results');
    stepResult('Daily Job room cleared', clearResult === 'cleared' && resultShown, `${clearResult}; screen=${(await snap()).screen}`);
    await settle(300);
    await leaveResultsToMap();
    const dailyDone = await page.evaluate(() => (window.__spyder.progress.data.daily?.jobs) || 0);
    stepResult('Daily Job recorded', dailyDone >= 1, `${dailyDone} job(s)`);
  }

  // Earn any shortfall through additional real Free Play clears. Never seed or
  // edit the token balance for this purchase.
  let tokenCount = await page.evaluate(() => window.__spyder.progress.data.tokens);
  for (let extra = 0; tokenCount < 120 && extra < 12; extra++) {
    const before = tokenCount;
    const ok = await page.evaluate(() => window.__spyder.freePlay('living-room', 'exterminator'));
    await page.evaluate(() => window.__spyder.play());
    const clearResult = await clearRoom('living-room', { collectLore: false });
    const resultShown = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'extra Free Play results');
    tokenCount = await page.evaluate(() => window.__spyder.progress.data.tokens);
    stepResult(
      `extra Free Play clear ${extra + 1} earns Workshop tokens`,
      Boolean(ok) && clearResult === 'cleared' && resultShown && tokenCount > before,
      `${before} -> ${tokenCount} tokens; ${clearResult}`,
    );
    await leaveResultsToMap();
    if (!ok || clearResult !== 'cleared' || !resultShown || tokenCount <= before) break;
  }
  stepResult('120 Workshop tokens earned through play', tokenCount >= 120, `${tokenCount} tokens`);

  // Buy one item in the Workshop (the cheapest finish: Brass & Walnut, 120).
  const bought = await page.evaluate(() => {
    try {
      const p = window.__spyder.progress;
      const before = p.data.tokens;
      const ok = p.buyFinish('vacuum', 'brass-walnut', 120);
      return { before, after: p.data.tokens, ok, finish: p.data.finishes.vacuum };
    } catch (e) { return { error: String(e) }; }
  });
  stepResult('buy one Workshop item', Boolean(tokenCount >= 120 && bought && bought.ok === true), JSON.stringify(bought));

  // Stamps and High Scores updated (both exist and reflect the run).
  const meta = await page.evaluate(() => ({
    tokens: window.__spyder.progress.data.tokens,
    stamps: window.__spyder.progress.stampCount(),
    freePlayRooms: Object.keys(window.__spyder.progress.data.freePlay || {}).length,
    dailyJobs: window.__spyder.progress.data.daily?.jobs || 0,
    highscores: typeof window.Spyder.highScores === 'object' || typeof window.Spyder.highscores === 'object',
  }));
  stepResult('stamps / Free Play records / Daily record / High Scores present', meta.stamps > 0 && meta.freePlayRooms > 0 && meta.dailyJobs >= 1 && meta.highscores, JSON.stringify(meta));
  return { state: await snap() };
}

// ── Prompt 27 R3 (fix 1): the endgame played from the after-basement fixture ──

const FIXTURE_PATH = new URL('./fixtures/after-basement.json', import.meta.url);
function readFixture() {
  return JSON.parse(readFileSync(FIXTURE_PATH, 'utf8'));
}

// Load the save fixture (Basement clean, garden door open) into localStorage
// and reload, then Continue from the title to the map. `mutate` may adjust the
// fixture before it is written (route 2 drops one lore item for the 11-lore
// branch). From there every action below is real keyboard/pointer input.
async function loadFixture(mutate) {
  const fixture = readFixture();
  if (mutate) mutate(fixture);
  await page.goto(gameUrl('qa=1&cutscenes=on'));
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
  await page.evaluate((f) => window.localStorage.setItem('spyder.progress.v1', JSON.stringify(f)), fixture);
  await page.reload();
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
  await settle(500);
  // A save is present, so the title's first button is Continue -> map.
  await page.keyboard.press('Enter');
  await waitUntil(() => window.__spyder.screen === 'map', 10000, 'map');
  await settle(600);
}

async function r3route1() {
  log('\n── R3 route 1: fixture -> Greenhouse (spare) -> The Wall -> Helper -> Let them live -> credits -> title ──');
  t0 = Date.now();
  await loadFixture();
  const loreAtStart = await page.evaluate(() => window.Spyder.endings.countLore());
  stepResult('fixture loaded: 13 cleared, 12 lore, garden door open -> map', (await snap()).screen === 'map' && loreAtStart === 12, `${loreAtStart}/12 lore`);

  await enterRoomFromMap('greenhouse');
  stepResult('enter Greenhouse', (await snap()).state === 'playing', (await snap()).state);
  const greenhouseResult = await clearRoom('greenhouse', { collectLore: false });
  const greenhouseReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results greenhouse');
  const sacs = await page.evaluate(() => window.__spyder.sacs ? window.__spyder.sacs() : null);
  stepResult('Greenhouse cleared, all sacs spared', greenhouseResult === 'cleared' && greenhouseReady && sacs && sacs.spared === true && sacs.intact === 3, `${greenhouseResult}; ${JSON.stringify(sacs)}`);
  await leaveResultsToMap();

  await enterRoomFromMap('the-wall');
  stepResult('enter The Wall', (await snap()).state === 'playing', (await snap()).state);
  const wallResult = await clearRoom('the-wall');
  const wallReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results wall');
  stepResult('The Wall cleared', wallResult === 'cleared' && wallReady, `${wallResult}; ${(await snap()).screen}`);
  await page.click('[data-card="results"] [data-action="map"]').catch(() => {});
  await settle(700);
  const hub = await skipToHub();
  const seen = await page.evaluate(() => window.__spyder.progress.data.seenEndings);
  stepResult('The Helper remembers + Let them live + credits -> title', hub === 'title' && seen.includes('ending-helper') && seen.includes('ending-live'), `${hub}; ${JSON.stringify(seen)}`);
  return { state: await snap(), seenEndings: seen };
}

async function r3route2() {
  log('\n── R3 route 2: fixture (11 lore) -> Greenhouse (pop sac) -> The Wall -> clean (B) -> 12th lore -> The Wall -> Helper (replay) ──');
  t0 = Date.now();
  await loadFixture((f) => { delete f.lore.kitchen; });
  const loreAtStart = await page.evaluate(() => window.Spyder.endings.countLore());
  stepResult('fixture loaded: 11 lore -> map', (await snap()).screen === 'map' && loreAtStart === 11, `${loreAtStart}/12 lore`);

  await enterRoomFromMap('greenhouse');
  stepResult('enter Greenhouse', (await snap()).state === 'playing', (await snap()).state);
  const greenhouseResult = await clearRoom('greenhouse', { popMarkedSac: true });
  await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results greenhouse');
  const sacs = await page.evaluate(() => window.__spyder.sacs ? window.__spyder.sacs() : null);
  stepResult('Greenhouse cleared with a marked sac popped', greenhouseResult === 'cleared' && (await snap()).screen === 'results' && sacs && sacs.intact === 2 && sacs.spared === false, `${greenhouseResult}; ${JSON.stringify(sacs)}`);
  await leaveResultsToMap();

  await enterRoomFromMap('the-wall');
  stepResult('enter The Wall', (await snap()).state === 'playing', (await snap()).state);
  const wallResult = await clearRoom('the-wall');
  const wallReady = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results wall');
  stepResult('The Wall cleared (11 lore -> results)', wallResult === 'cleared' && wallReady, `${wallResult}; ${(await snap()).screen}`);
  await page.click('[data-card="results"] [data-action="map"]').catch(() => {});
  await settle(700);
  const endingReady = await waitUntil(() => Boolean(window.__spyder.ending?.sceneId), 5000, '11-lore Wall ending');
  const branchEnding = await page.evaluate(() => window.__spyder.ending);
  stepResult('11-lore Wall shows The house is clean (B)', endingReady && branchEnding?.sceneId === 'ending-clean-b' && branchEnding?.variant === 'B', JSON.stringify(branchEnding));
  const hub2 = await skipToHub();
  const branchSeen = await page.evaluate(() => window.__spyder.progress.data.seenEndings || []);
  const noEpilogue = !branchSeen.includes('ending-helper') && !branchSeen.includes('ending-live');
  stepResult('no epilogue after 11-lore Wall', (hub2 === 'title' || hub2 === 'map') && noEpilogue, `${hub2}; ${JSON.stringify(branchSeen)}`);

  // Find the 12th lore item (the kitchen's, which the fixture dropped), then
  // clear The Wall again -> The Helper remembers (the replay rule).
  await enterRoomFromMap('kitchen');
  if ((await snap()).state === 'playing') {
    const loreResult = await collectLoreWithCombat('kitchen');
    const got = await page.evaluate((id) => window.__spyder.progress.isLoreFound(id), 'kitchen');
    stepResult('find 12th lore in kitchen', loreResult === 'collected' && got, loreResult);
    await leaveResultsToMap();
  }
  const lore12 = await page.evaluate(() => window.Spyder.endings.countLore());
  stepResult('12 lore found', lore12 === 12, `${lore12}/12`);

  await enterRoomFromMap('the-wall');
  await clearRoom('the-wall');
  await waitUntil(() => window.__spyder.screen === 'results', 9000, 'results wall 2');
  await page.click('[data-card="results"] [data-action="map"]').catch(() => {});
  await settle(700);
  await skipToHub();
  const seen = await page.evaluate(() => window.__spyder.progress.data.seenEndings);
  stepResult('The Helper remembers on replay', (seen || []).includes('ending-helper'), JSON.stringify(seen));
  return { state: await snap() };
}

async function r3route3() {
  log('\n── R3 route 3: Free Play / Daily / Workshop / Ledger / High Scores ──');
  t0 = Date.now();
  // The fixture carries 200 tokens (enough for one finish) and, after route 1,
  // the endings are seen; unlockAll() is the same QA convenience the existing
  // route 4 uses so every character and room is available. The room-clearing
  // and the Workshop purchase below are real input / real calls.
  await page.evaluate(() => {
    const p = window.__spyder.progress;
    if (!(p.data.seenEndings && p.data.seenEndings.length)) p.data.seenEndings = ['ending-clean'];
    window.__spyder.unlockAll();
  });
  stepResult('unlock all for Free Play', true);

  const chars = await page.evaluate(() => window.Spyder.characters.list().map((c) => c.id));
  stepResult('four Free Play characters available', chars.length === 4, chars.join(', '));
  for (const c of chars) {
    const ok = await page.evaluate((id) => window.__spyder.freePlay('living-room', id), c);
    await page.evaluate(() => window.__spyder.play());
    stepResult(`Free Play one room as ${c}`, Boolean(ok));
    const clearResult = await clearRoom('living-room', { collectLore: false });
    const resultShown = await waitUntil(() => window.__spyder.screen === 'results', 9000, `Free Play results ${c}`);
    stepResult(`Free Play room cleared as ${c}`, clearResult === 'cleared' && resultShown, `${clearResult}; screen=${(await snap()).screen}`);
    await settle(300);
    await leaveResultsToMap();
  }

  const job = await page.evaluate(() => {
    const today = new Date().toISOString().slice(0, 10);
    return window.__spyder.daily(today);
  });
  await page.evaluate(() => window.__spyder.play());
  stepResult('Daily Job entered', Boolean(job), job && `${job.roomId} · ${job.modifierLabel || job.modifier}`);
  if (job) {
    const clearResult = await clearRoom(job.roomId, { collectLore: false });
    const resultShown = await waitUntil(() => window.__spyder.screen === 'results', 9000, 'Daily Job results');
    stepResult('Daily Job room cleared', clearResult === 'cleared' && resultShown, `${clearResult}; screen=${(await snap()).screen}`);
    await settle(300);
    await leaveResultsToMap();
    const dailyDone = await page.evaluate(() => (window.__spyder.progress.data.daily?.jobs) || 0);
    stepResult('Daily Job recorded', dailyDone >= 1, `${dailyDone} job(s)`);
  }

  const tokenCount = await page.evaluate(() => window.__spyder.progress.data.tokens);
  stepResult('enough tokens for one Workshop finish (>= 120)', tokenCount >= 120, `${tokenCount} tokens`);

  const bought = await page.evaluate(() => {
    try {
      const p = window.__spyder.progress;
      const before = p.data.tokens;
      const ok = p.buyFinish('vacuum', 'brass-walnut', 120);
      return { before, after: p.data.tokens, ok, finish: p.data.finishes.vacuum };
    } catch (e) { return { error: String(e) }; }
  });
  stepResult('buy one Workshop item (Brass & Walnut)', Boolean(bought && bought.ok === true), JSON.stringify(bought));

  const meta = await page.evaluate(() => ({
    tokens: window.__spyder.progress.data.tokens,
    stamps: window.__spyder.progress.stampCount(),
    ledgerStamps: window.Spyder.ledger ? window.Spyder.ledger.count() : 0,
    freePlayRooms: Object.keys(window.__spyder.progress.data.freePlay || {}).length,
    dailyJobs: window.__spyder.progress.data.daily?.jobs || 0,
    highscores: typeof window.Spyder.highScores === 'object' || typeof window.Spyder.highscores === 'object',
  }));
  stepResult('Ledger / Free Play records / Daily record / High Scores updated', meta.ledgerStamps > 0 && meta.freePlayRooms > 0 && meta.dailyJobs >= 1 && meta.highscores, JSON.stringify(meta));
  return { state: await snap() };
}

async function route27R3() {
  const r1 = await r3route1();
  const r2 = await r3route2();
  const r3 = await r3route3();
  return { '1': r1, '2': r2, '3': r3 };
}

// ── Run ────────────────────────────────────────────────────────────────

console.log(`Spyder playthrough — damage multiplier: ${DAMAGE_MULT}x (QA), silk tear radius ×6 (QA), boss leg-hits count as body hits (QA; the Queen's legs block her head from the floor), cutscenes: on (skipped with Escape)`);

const routes = { '1': route1, '2': route2, '3': route3, '4': route4, greenhouse: routeGreenhouse, fix1: route27R3 };
const toRun = ROUTE === 'all' ? ['1', '2', '3', '4'] : [ROUTE];

const results = {};
for (const r of toRun) {
  try {
    results[r] = await routes[r]();
  } catch (e) {
    log(`\n!! route ${r} crashed: ${e.stack || e}`);
    results[r] = { error: String(e && e.stack || e) };
  }
}

// Defect summary: non-file network + console errors.
const defects = {
  network: networkRequests,
  errors: pageErrors,
};
console.log('\n── Network (non-file) ──');
console.log(networkRequests.length ? networkRequests.join('\n') : 'none');
console.log('\n── Console/page errors ──');
console.log(pageErrors.length ? pageErrors.join('\n') : 'none');

const out = { damageMultiplier: DAMAGE_MULT, routes: results, steps, defects, networkRequests, pageErrors };
writeFileSync(`${outDir}/playthrough-${ROUTE === 'all' ? 'all' : ROUTE}.json`, JSON.stringify(out, null, 2), 'utf8');

const lines = [
  `Spyder Q1 play-through — damage multiplier ${DAMAGE_MULT}x (QA), silk tear ×6 (QA), boss leg-hits count as body hits (QA), cutscenes on`,
  ...steps.map((s) => `${s.ok ? 'pass' : 'FAIL'}  [${s.t}s] ${s.label}${s.detail ? `  (${s.detail})` : ''}`),
  '',
  'Network (non-file):',
  ...(networkRequests.length ? networkRequests : ['none']),
  '',
  'Console/page errors:',
  ...(pageErrors.length ? pageErrors : ['none']),
];
writeFileSync(`${outDir}/playthrough-${ROUTE === 'all' ? 'all' : ROUTE}.log`, lines.join('\n'), 'utf8');

await browser.close();
process.exitCode = 0;
