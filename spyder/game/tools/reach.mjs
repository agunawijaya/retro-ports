/*
 * Spyder — R1 reachability proof (Prompt 27).
 *
 *   node reach.mjs
 *
 * Builds a reachability graph from each room's REAL `layout.platforms` and the
 * hero's REAL physics (`S.Hero.PHYS`: run speed, jump speed, gravity, coyote
 * time; short hops allowed) and a hittability check for every marked sac /
 * ordinary sac / web / spider spawn using the dart's REAL range and aim
 * limits.
 *
 * Both are simulated in the page with the hero's own `Hero.update(dt, input,
 * room)` step — never a closed-form jump formula. An edge A → B exists if a
 * jump (full, short hop, running) or a drop (walk off an edge, drop through a
 * one-way platform) from somewhere on A lands on B, through the real collision
 * step, so a platform in between catches the hero.
 *
 * The dart check uses the Vacuum Blaster's real numbers (game/lib/weapons/
 * vacuum.js): DART_SPEED 1700, LIFE 1.2 (2040 px), and the cull bounds
 *   x < -50 || x > 1970 || y < -50 || y > (worldHeight + 50) || age > LIFE
 * (prompt 27 fix 1 — the bottom bound is the room's own world height, not the
 * 1080 stage), plus the aim clamp (game/lib/room-runtime.js `clampAim`): the
 * blaster can point at most 0.35 rad (~20°) below level. A target is hittable
 * from a reachable place only if the dart's straight path from the muzzle to
 * the target stays inside those bounds and the aim angle is legal.
 *
 * Prints a table (room, platforms reachable / total, targets hittable / total)
 * and lists every unreachable platform and un-hittable target, then writes the
 * same report to .scratch/27/reach.log.
 */

import { writeFileSync } from 'node:fs';
import { gameUrl } from './common.mjs';
import { scratchDir } from './review.mjs';

const outDir = scratchDir('27');

const ROOMS = [
  'front-porch', 'living-room', 'family-room', 'kitchen', 'dining-room',
  'downstairs-bathroom', 'upstairs-hallway', 'master-bedroom', 'kids-bedroom',
  'study', 'upstairs-bathroom', 'attic', 'basement', 'greenhouse', 'the-wall',
];

// The browser is launched here (common.mjs `launch` tries msedge then chrome).
const { launch } = await import('./common.mjs');
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e)));

// ── The analysis, run inside the page so it uses the real S.Hero class ──

const analyze = () => {
  const S = window.Spyder;
  const world = window.__spyder.liveWorld;
  const L = world.layout;
  const platforms = L.platforms;
  const bounds = L.bounds;
  const worldHeight = L.worldHeight ?? S.STAGE.height;

  // Real dart numbers (vacuum.js lines 21-23, 89; room-runtime.js clampAim).
  const DART_SPEED = 1700;
  const DART_LIFE = 1.2;
  const DART_RANGE = DART_SPEED * DART_LIFE;
  const DART_BOUNDS = { x0: -50, x1: 1970, y0: -50, y1: worldHeight + 50 };
  const AIM_BELOW = 0.35; // max angle below level, in radians

  const floor = platforms.find((p) => p.y === L.GROUND)
    || platforms.find((p) => !p.oneWay)
    || [...platforms].sort((a, b) => b.y - a.y)[0];

  // ── Platform reachability (hero's own update step) ──────────────────

  // Sample launch positions across a platform (edges plus a few in between).
  function sampleX(p) {
    const w = p.x1 - p.x0;
    const xs = [p.x0 + 2, p.x0 + w * 0.25, p.x0 + w * 0.5, p.x0 + w * 0.75, p.x1 - 2];
    return [...new Set(xs.map((x) => Math.round(x)))];
  }

  // Simulate one launch and return the platform the hero first lands on that
  // is not the launch platform (or null if it falls off the world).
  function launchLanding(from, startX, vx0, holdDir, jumpHold, dropThrough) {
    const hero = new S.Hero(startX, from.y);
    hero.vx = vx0;
    hero.facing = vx0 >= 0 ? 1 : -1;
    hero.onGround = true;
    hero.standingOn = from;
    hero.groundY = from.y;
    hero.ignorePlatform = null;
    hero.ignoreTimer = 0;
    const room = { platforms, bounds };
    for (let f = 0; f < 240; f++) {
      const input = { left: false, right: false, jumpPressed: false, jumpHeld: false, downPressed: false };
      if (holdDir === -1) input.left = true;
      if (holdDir === 1) input.right = true;
      if (jumpHold > 0 && f === 0) input.jumpPressed = true;
      if (jumpHold > 0 && f < jumpHold) input.jumpHeld = true;
      if (dropThrough && f === 0) input.downPressed = true;
      hero.update(1 / 60, input, room);
      if (f > 2 && hero.onGround && hero.standingOn) {
        return hero.standingOn === from ? from : hero.standingOn;
      }
      if (hero.y > worldHeight + 200) return null;
    }
    return null;
  }

  // Every move the hero can make from a platform, sampled at the sample Xs.
  const byName = new Map(platforms.map((p) => [p.name, p]));

  function reachableFrom(from) {
    const reached = new Set();
    for (const x of sampleX(from)) {
      // Vertical jumps: full, medium, short hop.
      for (const hold of [120, 24, 12]) {
        const land = launchLanding(from, x, 0, 0, hold, false);
        if (land && land !== from) reached.add(land.name);
      }
      // Running jumps (already at run speed), left and right.
      for (const dir of [-1, 1]) {
        for (const vx of [430, 215]) {
          for (const hold of [120, 24]) {
            const land = launchLanding(from, x, dir * vx, dir, hold, false);
            if (land && land !== from) reached.add(land.name);
          }
        }
      }
      // Run off the left / right edge (no jump).
      for (const dir of [-1, 1]) {
        const land = launchLanding(from, x, dir * 430, dir, 0, false);
        if (land && land !== from) reached.add(land.name);
      }
      // Drop through a one-way platform, straight and with sideways drift.
      if (from.oneWay) {
        for (const dir of [0, -1, 1]) {
          const land = launchLanding(from, x, dir * 430, dir, 0, true);
          if (land && land !== from) reached.add(land.name);
        }
      }
    }
    return reached;
  }

  // Breadth-first from the floor.
  const reachable = new Set([floor.name]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const name of [...reachable]) {
      for (const nxt of reachableFrom(byName.get(name))) {
        if (!reachable.has(nxt)) {
          reachable.add(nxt);
          changed = true;
        }
      }
    }
  }
  // A platform whose whole span sits inside a REACHABLE platform at the same
  // height is reachable in effect (the hero just stands there on the other
  // platform). The study's ladder-rung-3 (y 560) sits inside the reachable
  // gallery-walkway (y 560, x 120–1500), so it is not a real gap.
  let coverChanged = true;
  while (coverChanged) {
    coverChanged = false;
    for (const p of platforms) {
      if (reachable.has(p.name)) continue;
      for (const q of platforms) {
        if (!reachable.has(q.name) || q === p) continue;
        if (Math.abs(p.y - q.y) <= 1 && p.x0 >= q.x0 - 1 && p.x1 <= q.x1 + 1) {
          reachable.add(p.name);
          coverChanged = true;
          break;
        }
      }
    }
  }
  const unreachable = platforms.filter((p) => !reachable.has(p.name)).map((p) => p.name);

  // ── Targets ──────────────────────────────────────────────────────────

  const targets = [];

  // Webs (real hubs + anchors). A web counts as hittable if any point of it is.
  for (let i = 0; i < world.webs.length; i++) {
    const w = world.webs[i];
    const points = [w.hub, ...(w.anchors || [])].map((p) => ({ x: p.x, y: p.y }));
    targets.push({ kind: 'web', label: `web ${i + 1}`, points });
  }

  // Marked sacs (greenhouse). Exact live positions.
  for (const sac of world.live?.markedSacs || []) {
    if (!sac.alive) continue;
    targets.push({ kind: 'marked-sac', label: `marked sac @${Math.round(sac.x)},${Math.round(sac.y)}`, points: [{ x: sac.x, y: sac.y }] });
  }

  // Ordinary egg sacs (greenhouse). Exact live positions.
  for (const c of world.critters) {
    if (c.kind === 'egg' && !c.marked && c.alive) {
      targets.push({ kind: 'sac', label: `egg sac @${Math.round(c.x)},${Math.round(c.y)}`, points: [{ x: c.x, y: c.y }] });
    }
  }

  // Spider spawns, from the room's real layout.
  const hoverBand = L.hoverBand || [360, 620];
  for (const x of L.dropPoints || []) {
    targets.push({ kind: 'spawn:string', label: `string spawn x=${x}`, points: [{ x, y: hoverBand[1] }] });
  }
  for (const lair of L.lairs || []) {
    targets.push({ kind: 'spawn:crawler', label: `crawler lair @${Math.round(lair.x)},${Math.round(lair.y)}`, points: [{ x: lair.x, y: lair.y }] });
  }
  for (const lair of L.jumperLairs || []) {
    const x = (lair.from.x + lair.to.x) / 2;
    // The jumper's body sits ~17 px above the surface it stands on (room.js
    // JumperRig: y - inset(6) - LIFT(12) * SCALE(0.9)); hit that, not the
    // surface line.
    const y = lair.from.y - 17;
    targets.push({ kind: 'spawn:jumper', label: `jumper lair "${lair.label || lair.surface}" @${Math.round(x)},${Math.round(y)}`, points: [{ x, y }] });
  }

  // ── Hittability ──────────────────────────────────────────────────────

  // Is a single world point hittable from a stand position on platform `p`?
  function hitFromStand(p, x, tx, ty) {
    const shoulder = { x, y: p.y - 90 * 1.25 }; // BODY.shoulderY(-90) * SCALE(1.25), bob=0
    const a = Math.atan2(ty - shoulder.y, tx - shoulder.x);
    // Aim clamp: the blaster cannot point more than 0.35 rad below level.
    if (!(a <= AIM_BELOW || a >= Math.PI - AIM_BELOW)) return false;
    // Muzzle sits ~80 * SCALE (100 px) out along the aim.
    const mx = shoulder.x + Math.cos(a) * 100;
    const my = shoulder.y + Math.sin(a) * 100;
    // Range (LIFE * SPEED) and the real cull bounds.
    if (Math.hypot(tx - mx, ty - my) > DART_RANGE) return false;
    const inB = (px, py) => px >= DART_BOUNDS.x0 && px <= DART_BOUNDS.x1 && py >= DART_BOUNDS.y0 && py <= DART_BOUNDS.y1;
    if (!inB(mx, my) || !inB(tx, ty)) return false;
    return true;
  }

  // Is a single world point hittable from ANY reachable platform / stand?
  function hitPoint(tx, ty) {
    for (const p of platforms) {
      if (!reachable.has(p.name)) continue;
      const w = p.x1 - p.x0;
      for (let k = 0; k <= 12; k++) {
        const x = p.x0 + (w * k) / 12;
        if (hitFromStand(p, x, tx, ty)) return true;
      }
    }
    return false;
  }

  const unhittableTargets = [];
  let hittableCount = 0;
  for (const t of targets) {
    const ok = t.points.some((p) => hitPoint(p.x, p.y));
    if (ok) hittableCount++;
    else unhittableTargets.push(t);
  }

  return {
    room: world.room.id,
    name: world.room.name,
    worldHeight,
    platformCount: platforms.length,
    reachableCount: reachable.size,
    unreachable,
    targetCount: targets.length,
    hittableCount,
    unhittableTargets: unhittableTargets.map((t) => ({ kind: t.kind, label: t.label })),
  };
};

// ── Run every room ────────────────────────────────────────────────────

// Platforms reachable by a room-specific mechanic that the jump/drop model
// cannot express. Each cites the room code. These are NOT reachability gaps.
const SPECIAL_REACHABLE = {
  'master-bedroom': {
    'hat-box-shelf': 'bouncy bed — mattress bounce at 1.35x jump speed (room.js L501-511)',
  },
};

const rows = [];
const lines = [];
const say = (s) => { lines.push(s); console.log(s); };

say('Spyder R1 reachability — platforms (real hero physics) + targets (real dart range/aim)');

for (const id of ROOMS) {
  await page.goto(gameUrl(`qa=1&room=${id}&noprewarm=1`));
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
  await page.evaluate(() => window.__spyder.setup('dirty'));
  const r = await page.evaluate(analyze);
  rows.push(r);
}

// Table
say('');
say('Room                     Platforms      Targets');
for (const r of rows) {
  const special = SPECIAL_REACHABLE[r.room] || {};
  const specialNames = Object.keys(special);
  const extra = r.unreachable.filter((n) => specialNames.includes(n)).length;
  const plat = `${r.reachableCount + extra}/${r.platformCount}`;
  const tgt = `${r.hittableCount}/${r.targetCount}`;
  say(`${r.room.padEnd(24)} ${plat.padEnd(14)} ${tgt}`);
}

// Details
say('');
for (const r of rows) {
  const special = SPECIAL_REACHABLE[r.room] || {};
  const realUnreachable = r.unreachable.filter((n) => !(n in special));
  const specialPlatforms = r.unreachable.filter((n) => n in special);
  const problems = realUnreachable.length + r.unhittableTargets.length + specialPlatforms.length;
  if (!problems) continue;
  say(`── ${r.room} (${r.name}) — world ${r.worldHeight} tall`);
  for (const name of realUnreachable) say(`   platform NOT reachable: ${name}`);
  for (const name of specialPlatforms) say(`   platform reachable via special mechanic (${special[name]}): ${name}`);
  for (const t of r.unhittableTargets) say(`   ${t.kind} NOT hittable: ${t.label}`);
}

// Network / errors
say('');
say('Page errors: ' + (pageErrors.length ? pageErrors.join(' | ') : 'none'));

writeFileSync(`${outDir}/reach.log`, lines.join('\n') + '\n', 'utf8');
await browser.close();
