/**
 * @file Accordion check (prompt 05b §4).
 *
 * Verifies that:
 * 1. For the courtyard and each floor at 1440 × 900, 390 × 844 and 844 × 390:
 *    - The active stone and everything standing on it (places, torii, pavilion,
 *      niches, theme objects, targets, finials, captions) are fully inside the screen.
 *    - The stone above peeks across at least the top 5% and at most the top 15% of the screen.
 *    - The stone above hides nothing on the active stone (its lowest point on
 *      screen is above the highest point of the active stone's contents).
 * 2. Mid-ride frames at 25%, 50%, and 75% of a 1 → 3 ride, read from the scene:
 *    - No stone intersects another (top-to-next-top distance >= 2.4, less the breathing).
 *    - No stone intersects the platform (it is inside an opening, or between stones
 *      with room for its thickness and the wanderer).
 *
 * Usage:
 *   node tools/accordion-check.mjs [--url <override>]
 */

import {
  resolveTarget,
  launchBrowser,
  collectConsoleErrors,
  waitForHening,
  withParams,
  parseFlags,
  GAME_DIR,
} from './lib/harness.mjs';

const VIEWPORTS = [
  { id: 'desktop', name: 'Desktop (1440 × 900)', width: 1440, height: 900 },
  { id: 'phone-portrait', name: 'Phone Portrait (390 × 844)', width: 390, height: 844 },
  { id: 'phone-landscape', name: 'Phone Landscape (844 × 390)', width: 844, height: 390 },
];

const flags = parseFlags(process.argv.slice(2));
const target = await resolveTarget(flags.url);
const browser = await launchBrowser();

const results = [];
let allPassed = true;

try {
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
    const errors = collectConsoleErrors(page);
    await page.goto(withParams(target.url, { qa: 1, seed: 7 }), { waitUntil: 'load', timeout: 30000 });

    if (!(await waitForHening(page))) {
      console.error(`Error: window.hening did not appear for ${vp.name}`);
      allPassed = false;
      await page.close();
      continue;
    }

    // 1. Check Menara Hening: Courtyard (Halaman, stone 0)
    await page.evaluate(async () => {
      const h = window.hening;
      await h.progress({ solvedUpTo: 0 });
      await h.screen('courtyard');
    });
    await page.waitForTimeout(400);

    const cyRes = await page.evaluate(() => window.hening.measureAccordion());
    const cyPass = cyRes.actInside && cyRes.peekOk && cyRes.clear;
    if (!cyPass) allPassed = false;
    results.push({
      vp: vp.id,
      vpName: vp.name,
      screen: 'Halaman',
      peek: cyRes.peek,
      actTop: [cyRes.actBounds.minY, cyRes.actBounds.maxY],
      actLeft: [cyRes.actBounds.minX, cyRes.actBounds.maxX],
      actInside: cyRes.actInside,
      peekOk: cyRes.peekOk,
      clear: cyRes.clear,
      pass: cyPass,
    });

    // 2. Check Menara Hening Floors 1..5
    for (let f = 1; f <= 5; f++) {
      await page.evaluate(async (floorNum) => {
        const h = window.hening;
        await h.screen('floor', { floor: floorNum });
      }, f);
      await page.waitForTimeout(300);

      const flRes = await page.evaluate(() => window.hening.measureAccordion());
      const flPass = flRes.actInside && flRes.peekOk && flRes.clear;
      if (!flPass) allPassed = false;
      results.push({
        vp: vp.id,
        vpName: vp.name,
        screen: `Lantai ${['I', 'II', 'III', 'IV', 'V'][f - 1]}`,
        peek: flRes.peek,
        actTop: [flRes.actBounds.minY, flRes.actBounds.maxY],
        actLeft: [flRes.actBounds.minX, flRes.actBounds.maxX],
        actInside: flRes.actInside,
        peekOk: flRes.peekOk,
        clear: flRes.clear,
        pass: flPass,
      });
    }

    // 3. Menara Hening Mid-ride frames at 25%, 50%, 75% of a 1 → 3 ride
    for (const p of [0.25, 0.50, 0.75]) {
      await page.evaluate(async (fraction) => {
        const h = window.hening;
        await h.screen('elevator', { from: 1, to: 3, p: fraction });
      }, p);
      await page.waitForTimeout(200);

      const rideCheck = await page.evaluate(() => {
        const h = window.hening;
        const m = h.measureAccordion();
        return { phase: h.screenInfo()?.phase, stoneY: m.stoneY, platformY: m.platformY };
      });
      const BREATH = 0.06;
      let clearancePass = true;
      for (let k = 1; k < rideCheck.stoneY.length; k++) {
        if (rideCheck.stoneY[k] - rideCheck.stoneY[k - 1] < 2.4 - BREATH) clearancePass = false;
      }
      if (rideCheck.platformY < rideCheck.stoneY[0] - 0.2) clearancePass = false;
      const ridePass = clearancePass && rideCheck.phase === 'held';
      if (!ridePass) allPassed = false;
      results.push({
        vp: vp.id,
        vpName: vp.name,
        screen: `Hening Naik 1→3 (${(p * 100).toFixed(0)}%)`,
        peek: null,
        actTop: null,
        actLeft: null,
        actInside: true,
        peekOk: true,
        pass: ridePass,
      });
    }

    // 4. Check Menara Benih: Base Stone (0) + Stones 1..11
    for (let s = 0; s <= 11; s++) {
      if (s === 0) {
        await page.evaluate(async () => {
          await window.hening.screen('courtyard', { tower: 'benih' });
        });
      } else {
        await page.evaluate(async (floor) => {
          await window.hening.screen('floor', { tower: 'benih', floor });
        }, s);
      }
      await page.waitForTimeout(200);

      const bRes = await page.evaluate(() => window.hening.measureAccordion('benih'));
      const bPass = bRes.actInside && (bRes.peek < 0 || (bRes.peekOk && bRes.clear));
      if (!bPass) allPassed = false;
      results.push({
        vp: vp.id,
        vpName: vp.name,
        screen: s === 0 ? 'Benih Batu Dasar' : `Benih Batu ${String(s).padStart(2, '0')}`,
        peek: bRes.peek >= 0 ? bRes.peek : null,
        actTop: [bRes.actBounds.minY, bRes.actBounds.maxY],
        actLeft: [bRes.actBounds.minX, bRes.actBounds.maxX],
        actInside: bRes.actInside,
        peekOk: bRes.peekOk,
        clear: bRes.clear,
        pass: bPass,
      });
    }

    // 5. Menara Benih Mid-ride frames at 25%, 50%, 75% of a 1 → 3 ride
    for (const p of [0.25, 0.50, 0.75]) {
      await page.evaluate(async (fraction) => {
        const h = window.hening;
        await h.screen('elevator', { tower: 'benih', from: 1, to: 3, p: fraction });
      }, p);
      await page.waitForTimeout(200);

      const rideCheck = await page.evaluate(() => {
        const h = window.hening;
        const m = h.measureAccordion('benih');
        return { phase: h.screenInfo()?.phase, stoneY: m.stoneY, platformY: m.platformY };
      });
      const BREATH = 0.06;
      let clearancePass = true;
      for (let k = 1; k < rideCheck.stoneY.length; k++) {
        if (rideCheck.stoneY[k] - rideCheck.stoneY[k - 1] < 1.2 - BREATH) clearancePass = false;
      }
      if (rideCheck.platformY < rideCheck.stoneY[0] - 0.2) clearancePass = false;
      const ridePass = clearancePass && rideCheck.phase === 'held';
      if (!ridePass) allPassed = false;
      results.push({
        vp: vp.id,
        vpName: vp.name,
        screen: `Benih Naik 1→3 (${(p * 100).toFixed(0)}%)`,
        peek: null,
        actTop: null,
        actLeft: null,
        actInside: true,
        peekOk: true,
        pass: ridePass,
      });
    }

    // 6. Check Menara Tunas: Base Stone (0) + Stones 1..9
    for (let s = 0; s <= 9; s++) {
      if (s === 0) {
        await page.evaluate(async () => {
          await window.hening.screen('courtyard', { tower: 'tunas' });
        });
      } else {
        await page.evaluate(async (floor) => {
          await window.hening.screen('floor', { tower: 'tunas', floor });
        }, s);
      }
      await page.waitForTimeout(200);

      const tuRes = await page.evaluate(() => window.hening.measureAccordion('tunas'));
      const tuPass = tuRes.actInside && (tuRes.peek < 0 || (tuRes.peekOk && tuRes.clear));
      if (!tuPass) allPassed = false;
      results.push({
        vp: vp.id,
        vpName: vp.name,
        screen: s === 0 ? 'Tunas Batu Dasar' : `Tunas Batu ${String(s).padStart(2, '0')}`,
        peek: tuRes.peek >= 0 ? tuRes.peek : null,
        actTop: [tuRes.actBounds.minY, tuRes.actBounds.maxY],
        actLeft: [tuRes.actBounds.minX, tuRes.actBounds.maxX],
        actInside: tuRes.actInside,
        peekOk: tuRes.peekOk,
        clear: tuRes.clear,
        pass: tuPass,
      });
    }

    // 7. Menara Tunas Mid-ride frames at 25%, 50%, 75% of a 1 → 3 ride
    for (const p of [0.25, 0.50, 0.75]) {
      await page.evaluate(async (fraction) => {
        const h = window.hening;
        await h.screen('elevator', { tower: 'tunas', from: 1, to: 3, p: fraction });
      }, p);
      await page.waitForTimeout(200);

      const rideCheck = await page.evaluate(() => {
        const h = window.hening;
        const m = h.measureAccordion('tunas');
        return { phase: h.screenInfo()?.phase, stoneY: m.stoneY, platformY: m.platformY };
      });
      const BREATH = 0.06;
      let clearancePass = true;
      for (let k = 1; k < rideCheck.stoneY.length; k++) {
        if (rideCheck.stoneY[k] - rideCheck.stoneY[k - 1] < 1.2 - BREATH) clearancePass = false;
      }
      if (rideCheck.platformY < rideCheck.stoneY[0] - 0.2) clearancePass = false;
      const ridePass = clearancePass && rideCheck.phase === 'held';
      if (!ridePass) allPassed = false;
      results.push({
        vp: vp.id,
        vpName: vp.name,
        screen: `Tunas Naik 1→3 (${(p * 100).toFixed(0)}%)`,
        peek: null,
        actTop: null,
        actLeft: null,
        actInside: true,
        peekOk: true,
        pass: ridePass,
      });
    }

    if (errors.length) {
      console.warn(`[WARN] ${vp.name} console errors:`, errors.slice(0, 3));
    }
    await page.close();
  }
} finally {
  await browser.close();
  await target.close();
}

// Print results table
console.log('\n========================================================================');
console.log(' ACCORDION CHECK (Prompt 05b §4)');
console.log('========================================================================');
console.log('| Viewport | Screen | Peek Top % | Active Bounds Y | Active Bounds X | Clear | Status |');
console.log('|---|---|---|---|---|---|---|');
for (const r of results) {
  if (r.peek != null) {
    const peekStr = `${(r.peek * 100).toFixed(1)}%`;
    const yStr = `[${r.actTop[0].toFixed(2)}..${r.actTop[1].toFixed(2)}]`;
    const xStr = `[${r.actLeft[0].toFixed(2)}..${r.actLeft[1].toFixed(2)}]`;
    const status = r.pass ? 'PASS' : 'FAIL';
    console.log(`| ${r.vp} | ${r.screen} | ${peekStr} | ${yStr} | ${xStr} | ${r.clear ? 'yes' : 'NO'} | ${status} |`);
  } else {
    const status = r.pass ? 'PASS (no collisions)' : 'FAIL';
    console.log(`| ${r.vp} | ${r.screen} | — | — | — | — | ${status} |`);
  }
}
console.log('========================================================================');
if (allPassed) {
  console.log('ALL ACCORDION CHECKS PASSED.');
  process.exit(0);
} else {
  console.error('SOME ACCORDION CHECKS FAILED.');
  process.exit(1);
}
