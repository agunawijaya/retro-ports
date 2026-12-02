// Q3 — Memory: cycle all 15 rooms and sample the JS heap after each.
//   node memtest.mjs
// Reports the heap curve; from room 3 to room 15 it must not grow > 15 %.
// Then a second lap of the same rooms (D4, prompt 26 fix 1) to tell caching from a leak.
import { chromium } from 'playwright-core';
import { gameUrl } from './common.mjs';
import { scratchDir } from './review.mjs';
import { writeFileSync } from 'node:fs';

const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-precise-memory-info'] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const cdp = await context.newCDPSession(page);
await cdp.send('HeapProfiler.enable');

async function sample() {
  await cdp.send('HeapProfiler.collectGarbage');
  await page.waitForTimeout(150);
  await cdp.send('HeapProfiler.collectGarbage');
  const { usedSize } = await cdp.send('Runtime.getHeapUsage');
  const pm = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null);
  return { usedSize, pm };
}

const ROOMS = [
  'front-porch', 'living-room', 'family-room', 'kitchen', 'dining-room',
  'downstairs-bathroom', 'upstairs-hallway', 'master-bedroom', 'kids-bedroom',
  'study', 'upstairs-bathroom', 'attic', 'basement', 'greenhouse', 'the-wall',
];

await page.goto(gameUrl('qa=1&cutscenes=off'));
await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
await page.evaluate(() => window.__spyder.progress.reset());
await page.evaluate(() => { window.__spyder.progress.grantKeys(); window.__spyder.unlockAll(); });

const curve = [];
const lines = [];
for (const [i, room] of ROOMS.entries()) {
  await page.evaluate((r) => window.__spyder.enterRoom(r), room);
  await page.waitForTimeout(800);
  // Let the room's own art load and paint, then clear via the QA shortcut
  // (same as flowtest) so every room is visited exactly once.
  await page.evaluate(() => window.__spyder.clearRoom());
  await page.waitForTimeout(1200);
  const s = await sample();
  const mb = (s.usedSize / 1048576).toFixed(1);
  curve.push({ room, usedSize: s.usedSize, pm: s.pm });
  lines.push(`${String(i + 1).padStart(2)}. ${room.padEnd(20)} ${mb} MB`);
  console.log(`${String(i + 1).padStart(2)}. ${room.padEnd(20)} ${mb} MB`);
}

// D4 (prompt 26 fix 1): a second lap of the same 15 rooms in the same page.
// If lap 2 stays within 15% of lap 1's end the growth is first-visit caching.
const lap2 = [];
console.log('\n-- lap 2 --');
for (const [i, room] of ROOMS.entries()) {
  await page.evaluate((r) => window.__spyder.enterRoom(r), room);
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__spyder.clearRoom());
  await page.waitForTimeout(1200);
  const s = await sample();
  lap2.push({ room, usedSize: s.usedSize });
  const line = `L2 ${String(i + 1).padStart(2)}. ${room.padEnd(20)} ${(s.usedSize / 1048576).toFixed(1)} MB  (lap 1: ${(curve[i].usedSize / 1048576).toFixed(1)} MB)`;
  lines.push(line);
  console.log(line);
}
const lap1End = curve[curve.length - 1].usedSize;
const lap2End = lap2[lap2.length - 1].usedSize;
const lap2Growth = ((lap2End - lap1End) / lap1End) * 100;
const lap2Verdict = `lap 2 end vs lap 1 end: ${(lap1End / 1048576).toFixed(1)} -> ${(lap2End / 1048576).toFixed(1)} MB, ${lap2Growth.toFixed(1)}% ${lap2Growth > 15 ? '(KEEPS GROWING: > 15%)' : '(within 15%: first-visit caching)'}`;
lines.push(lap2Verdict);
console.log(lap2Verdict);

const base = curve[2].usedSize; // room 3
const last = curve[curve.length - 1].usedSize;
const growth = ((last - base) / base) * 100;
lines.push('');
lines.push(`room 3 (${ROOMS[2]}): ${(base / 1048576).toFixed(1)} MB`);
lines.push(`room 15 (${ROOMS[14]}): ${(last / 1048576).toFixed(1)} MB`);
lines.push(`growth room 3 -> 15: ${growth.toFixed(1)}% ${growth > 15 ? '(DEFECT: > 15%)' : '(ok)'}`);
console.log(`\ngrowth room 3 -> 15: ${growth.toFixed(1)}% ${growth > 15 ? '(DEFECT)' : '(ok)'}`);

lines.push('');
lines.push('Console/page errors:');
lines.push(...(errors.length ? errors : ['none']));
writeFileSync(`${scratchDir('26')}/memtest.log`, lines.join('\n'), 'utf8');
await browser.close();
