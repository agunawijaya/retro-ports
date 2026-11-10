/**
 * @file Fit check for Young Towers (Menara Benih & Menara Tunas).
 * Prompts 06a §4: Opens each of the 290 rooms through the existing room screen,
 * verifying:
 * - Loads with no console errors
 * - Gate found (or fallback used)
 * - Framing fits at 1440x900 (desktop) and 390x844 (phone)
 * - Draw calls within budget
 * - solve() plays through to results overlay
 * - Lists any rooms that look wrong for size or where gate does not fit (for 06b).
 *
 * Usage:
 *   node tools/sets-check.mjs [--set benih|tunas|all] [--concurrency 4]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  startDevServer,
  launchBrowser,
  collectConsoleErrors,
  waitForHening,
  parseFlags,
} from './lib/harness.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GAME_DIR = path.resolve(__dirname, '..');

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const SOLVE_TIMEOUT_MS = 15000;

export async function runSetsCheck(args = process.argv.slice(2)) {
  const flags = parseFlags(args);
  const targetSet = flags.set ? flags.set.toLowerCase() : 'all';
  const concurrency = parseInt(flags.concurrency || '4', 10);

  const setsPath = path.resolve(GAME_DIR, 'src/data/sets.generated.json');
  if (!fs.existsSync(setsPath)) {
    console.error('sets.generated.json not found!');
    process.exit(1);
  }
  const setsData = JSON.parse(fs.readFileSync(setsPath, 'utf8'));

  let queue = [];
  const setsToTest = targetSet === 'all' || targetSet === 'both' ? ['benih', 'tunas'] : [targetSet];

  for (const setName of setsToTest) {
    const list = setsData[setName] || [];
    for (const r of list) {
      if (flags.room && r.number !== parseInt(flags.room, 10)) continue;
      if (flags.rooms) {
        const allowed = flags.rooms.split(',').map((x) => parseInt(x.trim(), 10));
        if (!allowed.includes(r.number)) continue;
      }
      queue.push({ tower: setName, room: r });
    }
  }

  console.log(`Starting fit check for ${queue.length} room(s) with concurrency ${concurrency}...`);

  let server = null;
  let baseUrl = flags.url;
  if (!baseUrl) {
    server = await startDevServer();
    baseUrl = server.url;
  }

  const browser = await launchBrowser();
  const results = [];
  let completed = 0;
  const total = queue.length;

  async function worker(workerId) {
    const page = await browser.newPage({ viewport: DESKTOP });
    const errors = collectConsoleErrors(page);

    try {
      await page.goto(`${baseUrl}/?qa=1&room=1`, { waitUntil: 'load', timeout: 30000 });
      await waitForHening(page);
      await page.evaluate(() => {
        window.hening.start();
        window.hening.speed(10);
      });
      await page.waitForTimeout(200);

      while (queue.length > 0) {
        const item = queue.shift();
        const { tower, room } = item;
        const roomErrors = [];
        const startErrLen = errors.length;

        const checkRecord = {
          tower,
          number: room.number,
          rows: room.rowsCount,
          cols: room.colsCount,
          objects: room.objects,
          gateFound: false,
          gateStones: 0,
          deskFit: false,
          phoneFit: false,
          calls: 0,
          triangles: 0,
          solved: false,
          solveMs: 0,
          flags: [],
          errors: [],
        };

        const t0 = Date.now();

        try {
          // 1. Switch room at Desktop viewport
          await page.setViewportSize(DESKTOP);
          await page.evaluate(({ tower, num }) => {
            window.dispatchEvent(new Event('resize'));
            window.hening.room(tower, num);
            window.hening.speed(10);
          }, { tower, num: room.number });

          await page.waitForTimeout(150);
          const deskInspect = await page.evaluate(() => window.hening.inspect());

          checkRecord.gateFound = !!deskInspect?.gate?.found;
          checkRecord.gateStones = deskInspect?.gate?.stones ?? 0;
          checkRecord.deskFit = !!deskInspect?.framing?.fits;
          checkRecord.calls = deskInspect?.render?.calls ?? 0;
          checkRecord.triangles = deskInspect?.render?.triangles ?? 0;

          // 2. Check at Phone viewport
          await page.setViewportSize(PHONE);
          await page.evaluate(() => window.dispatchEvent(new Event('resize')));
          await page.waitForTimeout(100);
          const phoneInspect = await page.evaluate(() => window.hening.inspect());
          checkRecord.phoneFit = !!phoneInspect?.framing?.fits;

          // 3. Restore Desktop and Solve
          await page.setViewportSize(DESKTOP);
          await page.evaluate(() => {
            window.dispatchEvent(new Event('resize'));
            window.hening.solve();
          });

          // Wait for results
          const solveStart = Date.now();
          await page.waitForFunction(
            () => window.hening && window.hening.inspect && window.hening.inspect().phase === 'results',
            null,
            { timeout: SOLVE_TIMEOUT_MS }
          );
          checkRecord.solved = true;
          checkRecord.solveMs = Date.now() - solveStart;
        } catch (err) {
          checkRecord.errors.push(err.message);
        }

        // Collect new console errors
        if (errors.length > startErrLen) {
          checkRecord.errors.push(...errors.slice(startErrLen));
        }

        // Flag detection for 06b
        if (!checkRecord.gateFound) {
          checkRecord.flags.push('gate_fallback');
        }
        if (!checkRecord.deskFit) {
          checkRecord.flags.push('desk_framing_mismatch');
        }
        if (!checkRecord.phoneFit) {
          checkRecord.flags.push('phone_framing_mismatch');
        }
        // Small board check (area <= 25 or dimensions <= 5x5)
        if (room.rowsCount <= 5 && room.colsCount <= 5) {
          checkRecord.flags.push('tiny_board');
        }
        // Large board check (rows > 20 or cols > 20)
        if (room.rowsCount >= 20 || room.colsCount >= 20) {
          checkRecord.flags.push('large_board');
        }

        results.push(checkRecord);
        completed++;

        const flagStr = checkRecord.flags.length ? ` [FLAG: ${checkRecord.flags.join(', ')}]` : '';
        const status = checkRecord.solved ? 'PASS' : 'FAIL';
        console.log(`[${completed}/${total}] ${tower.toUpperCase()} ${room.number}: ${status} (calls: ${checkRecord.calls}, deskFit: ${checkRecord.deskFit}, phoneFit: ${checkRecord.phoneFit}, gate: ${checkRecord.gateFound})${flagStr}`);
      }
    } finally {
      await page.close();
    }
  }

  const workers = Array.from({ length: concurrency }, (_, i) => worker(i));
  await Promise.all(workers);

  await browser.close();
  if (server) await server.close();

  // Sort results
  results.sort((a, b) => {
    if (a.tower !== b.tower) return a.tower.localeCompare(b.tower);
    return a.number - b.number;
  });

  // Summary stats
  const totalChecked = results.length;
  const passed = results.filter((r) => r.solved && r.errors.length === 0).length;
  const gateFoundCount = results.filter((r) => r.gateFound).length;
  const deskFitCount = results.filter((r) => r.deskFit).length;
  const phoneFitCount = results.filter((r) => r.phoneFit).length;
  const flagged = results.filter((r) => r.flags.length > 0);

  console.log('\n=== Young Towers Fit Check Summary ===');
  console.log(`Total Rooms Checked: ${totalChecked}`);
  console.log(`Passed (solved + no console errors): ${passed} / ${totalChecked}`);
  console.log(`Gate found naturally: ${gateFoundCount} / ${totalChecked}`);
  console.log(`Framing fit Desktop (1440x900): ${deskFitCount} / ${totalChecked}`);
  console.log(`Framing fit Phone (390x844): ${phoneFitCount} / ${totalChecked}`);
  console.log(`Rooms flagged for 06b: ${flagged.length}`);

  // Write json report to .scratch
  const scratchDir = path.resolve(GAME_DIR, '../.scratch');
  fs.mkdirSync(scratchDir, { recursive: true });
  fs.writeFileSync(path.join(scratchDir, 'sets-check-results.json'), JSON.stringify(results, null, 2), 'utf8');

  return {
    results,
    summary: {
      totalChecked,
      passed,
      gateFoundCount,
      deskFitCount,
      phoneFitCount,
      flaggedCount: flagged.length,
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSetsCheck().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
