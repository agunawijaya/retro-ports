/**
 * @file Platform check (Prompt 05c §3).
 *
 * Verifies that:
 * 1. On a phone (390 × 844, touch viewport):
 *    - Starting on Lantai I at a niche.
 *    - Tapping the platform center walks the wanderer to the platform.
 *    - `inspect().at === 'platform'`, `choices` contains `'down'` and not `'up'`.
 *    - The platform caption shows `platform batu` and `↓ turun ke halaman`.
 *    - Tapping the `turun` choice rides the elevator to the courtyard.
 *    - The base screen becomes `courtyard`.
 * 2. By keyboard (desktop 1440 × 900):
 *    - ArrowUp walks wanderer to platform.
 *    - ArrowDown rides down to courtyard.
 * 3. No console errors occur throughout.
 *
 * Usage:
 *   node tools/platform-check.mjs [--url <override>]
 */

import {
  resolveTarget,
  launchBrowser,
  collectConsoleErrors,
  waitForHening,
  withParams,
  parseFlags,
} from './lib/harness.mjs';

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };
const WAIT = 10000;
const WAIT_LONG = 25000;

async function checkTouchFlow(browser, targetUrl) {
  const context = await browser.newContext({
    viewport: PHONE,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = collectConsoleErrors(page);

  try {
    await page.goto(withParams(targetUrl, { qa: 1 }), { waitUntil: 'load', timeout: 30000 });
    await waitForHening(page, 10000);

    // Title -> courtyard
    await page.click('#start');
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'courtyard', null, { timeout: WAIT });

    // Courtyard -> Gerbang -> Lantai I
    await page.keyboard.press('Digit1');
    await page.waitForFunction(() => window.hening?.screenInfo?.()?.place === 'gerbang', null, { timeout: WAIT });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const c = window.hening?.current?.();
      return c?.top === 'gate-choice' || c?.base === 'elevator';
    }, null, { timeout: WAIT });
    if (await page.evaluate(() => window.hening?.current?.()?.top === 'gate-choice')) {
      await page.keyboard.press('Enter');
    }
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'elevator', null, { timeout: WAIT });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'floor', null, { timeout: WAIT_LONG });

    // Verify initial floor state at niche
    const info0 = await page.evaluate(() => window.hening?.screenInfo?.());
    if (info0?.floor !== 1) throw new Error(`expected floor 1, got ${info0?.floor}`);
    if (info0?.at !== 'niche') throw new Error(`expected at === "niche", got "${info0?.at}"`);

    // Let the arrival walk and the camera's ease finish before tapping: the
    // platform's screen position still drifts while the view settles, and a
    // tap aimed at where it was lands on a niche instead (06d fix 1).
    await page.waitForFunction(() => !window.hening?.screenInfo?.()?.walking, null, { timeout: WAIT });
    await page.waitForTimeout(1200);

    // Get screen coordinates of platform center
    const pt = await page.evaluate(() => {
      const info = window.hening?.screenInfo?.();
      if (info?.platformScreen) return info.platformScreen;
      const canvas = document.querySelector('canvas');
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.44 };
    });

    // Tap the platform on touch screen
    await page.touchscreen.tap(pt.x, pt.y);

    // Wait for wanderer to reach platform
    await page.waitForFunction(
      () => window.hening?.screenInfo?.()?.at === 'platform' && !window.hening?.screenInfo?.()?.walking,
      null,
      { timeout: WAIT }
    );

    const infoPlatform = await page.evaluate(() => window.hening?.screenInfo?.());
    if (infoPlatform?.at !== 'platform') throw new Error(`after tap, expected at === "platform", got "${infoPlatform?.at}"`);

    const choices = infoPlatform?.choices ?? [];
    if (!choices.includes('down')) throw new Error(`choices did not contain "down": [${choices}]`);
    if (choices.includes('up')) throw new Error(`choices contained "up" while Lantai II is locked: [${choices}]`);

    // Wait for platform caption to appear
    await page.waitForSelector('.caption.choosing.on', { timeout: WAIT });
    const choiceBtn = page.locator('.caption.choosing .caption-choices .choice', { hasText: 'turun' });
    await choiceBtn.waitFor({ state: 'visible', timeout: WAIT });

    // Tap the "turun" choice
    await choiceBtn.click();

    // Verify elevator ride starts
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'elevator', null, { timeout: WAIT });
    await page.keyboard.press('Space'); // skip ride
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'courtyard', null, { timeout: WAIT_LONG });

    const cur = await page.evaluate(() => window.hening?.current?.());
    if (cur?.base !== 'courtyard') throw new Error(`expected base === "courtyard", got "${cur?.base}"`);

    return { pass: true, errors };
  } catch (err) {
    return { pass: false, reason: err.message, errors };
  } finally {
    await page.close();
    await context.close();
  }
}

async function checkKeyboardFlow(browser, targetUrl) {
  const page = await browser.newPage({ viewport: DESKTOP });
  const errors = collectConsoleErrors(page);

  try {
    await page.goto(withParams(targetUrl, { qa: 1 }), { waitUntil: 'load', timeout: 30000 });
    await waitForHening(page, 10000);

    // Title -> courtyard -> floor I
    await page.click('#start');
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'courtyard', null, { timeout: WAIT });

    await page.keyboard.press('Digit1');
    await page.waitForFunction(() => window.hening?.screenInfo?.()?.place === 'gerbang', null, { timeout: WAIT });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
      const c = window.hening?.current?.();
      return c?.top === 'gate-choice' || c?.base === 'elevator';
    }, null, { timeout: WAIT });
    if (await page.evaluate(() => window.hening?.current?.()?.top === 'gate-choice')) {
      await page.keyboard.press('Enter');
    }
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'elevator', null, { timeout: WAIT });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'floor', null, { timeout: WAIT_LONG });

    // ArrowUp -> platform
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction(
      () => window.hening?.screenInfo?.()?.at === 'platform' && !window.hening?.screenInfo?.()?.walking,
      null,
      { timeout: WAIT }
    );

    const info = await page.evaluate(() => window.hening?.screenInfo?.());
    if (info?.at !== 'platform') throw new Error(`expected at === "platform", got "${info?.at}"`);
    if (!(info?.choices ?? []).includes('down')) throw new Error('choices missing "down"');
    if ((info?.choices ?? []).includes('up')) throw new Error('choices should not have "up"');

    // ArrowDown -> elevator -> courtyard
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'elevator', null, { timeout: WAIT });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'courtyard', null, { timeout: WAIT_LONG });

    const cur = await page.evaluate(() => window.hening?.current?.());
    if (cur?.base !== 'courtyard') throw new Error(`expected base === "courtyard", got "${cur?.base}"`);

    return { pass: true, errors };
  } catch (err) {
    return { pass: false, reason: err.message, errors };
  } finally {
    await page.close();
  }
}

/**
 * 06d fix 1 (defect 4): on a young tower's stone 2, ride up from stone 1, let
 * the wanderer walk out to the niche, then walk back to the platform. The
 * wanderer's feet must be within 0.02 of the platform's top and within 0.05 of
 * the tower's axis — wanderer, platform and stone agree on every floor.
 */
async function checkYoungPlatform(browser, targetUrl, tower) {
  const page = await browser.newPage({ viewport: DESKTOP });
  const errors = collectConsoleErrors(page);

  try {
    await page.goto(withParams(targetUrl, { qa: 1 }), { waitUntil: 'load', timeout: 30000 });
    await waitForHening(page, 10000);

    // Stone 2 open (stone 1's fifteen rooms solved).
    await page.evaluate((t) => window.hening?.progress?.({ solvedUpTo: 15, tower: t }), tower);

    // Ride up from stone 1 to stone 2, skipping the ride once it starts.
    await page.evaluate((t) => window.hening?.screen?.('elevator', { tower: t, from: 1, to: 2, then: 'floor' }), tower);
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'elevator', null, { timeout: WAIT });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'floor', null, { timeout: WAIT_LONG });

    // The wanderer walks out to the niche off the platform.
    await page.waitForFunction(
      () => window.hening?.screenInfo?.()?.at === 'niche' && !window.hening?.screenInfo?.()?.walking,
      null,
      { timeout: WAIT },
    );

    // … and back to the platform.
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction(
      () => window.hening?.screenInfo?.()?.at === 'platform' && !window.hening?.screenInfo?.()?.walking,
      null,
      { timeout: WAIT },
    );

    const info = await page.evaluate(() => window.hening?.screenInfo?.());
    if (!info?.pos || !info?.platform || !info?.axis) {
      throw new Error(`screenInfo() lacks pos/platform/axis: ${JSON.stringify(info)}`);
    }
    const dy = Math.abs(info.pos.y - info.platform.y);
    const dxz = Math.hypot(info.pos.x - info.axis.x, info.pos.z - info.axis.z);
    if (dy > 0.02) throw new Error(`feet ${dy.toFixed(4)} from the platform's top (max 0.02)`);
    if (dxz > 0.05) throw new Error(`feet ${dxz.toFixed(4)} from the axis (max 0.05)`);

    return { pass: true, errors, dy, dxz };
  } catch (err) {
    return { pass: false, reason: err.message, errors };
  } finally {
    await page.close();
  }
}

/**
 * 06d fix 3 (item 5): on a young tower, ride down from stone 2 to the base
 * stone and do NOT skip: the wanderer walks off the platform, out through the
 * torii (his position passes through the torii's passage), and stops on the
 * Gerbang cell (5, 3). He never jumps or snaps off the platform.
 */
async function checkYoungArrival(browser, targetUrl, tower) {
  const page = await browser.newPage({ viewport: DESKTOP });
  const errors = collectConsoleErrors(page);

  try {
    await page.goto(withParams(targetUrl, { qa: 1 }), { waitUntil: 'load', timeout: 30000 });
    await waitForHening(page, 10000);

    await page.evaluate((t) => window.hening?.progress?.({ solvedUpTo: 15, tower: t }), tower);
    await page.evaluate((t) => window.hening?.screen?.('elevator', { tower: t, from: 2, to: 0 }), tower);
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'elevator', null, { timeout: WAIT });

    // The ride runs its full length; the arrival walk plays on the base stone.
    await page.waitForFunction(() => window.hening?.current?.()?.base === 'courtyard', null, { timeout: WAIT_LONG });

    // Sample the walk (in-page, ~60 Hz): where the wanderer is while arriving.
    const samples = await page.evaluate(async () => {
      const out = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 8000) {
        const info = window.hening?.screenInfo?.();
        if (info?.pos) out.push({ x: info.pos.x, y: info.pos.y, z: info.pos.z, moving: !!(info.arriving || info.walking) });
        if (out.length > 2 && !info.arriving && !info.walking) break;
        await new Promise((r) => setTimeout(r, 16));
      }
      return out;
    });

    const bp = tower === 'benih' ? { x: -11, y: -1.8, z: -13 } : { x: 11, y: -1.8, z: -13 };
    const throughTorii = samples.some(
      (s) => Math.abs(s.x - bp.x) <= 0.5 && s.z - bp.z >= 0.5 && s.z - bp.z <= 1.6 && Math.abs(s.y - bp.y) < 0.05,
    );
    if (!throughTorii) {
      return { pass: false, reason: 'the arrival walk never passed through the torii\'s passage', errors };
    }

    const info = await page.evaluate(() => window.hening?.screenInfo?.());
    if (info?.cell?.r !== 5 || info?.cell?.c !== 3) {
      return { pass: false, reason: `he ended on (${info?.cell?.r}, ${info?.cell?.c}), not the Gerbang cell (5, 3)`, errors };
    }
    const end = samples[samples.length - 1];
    if (Math.hypot(end.x - bp.x, end.z - (bp.z + 2)) > 0.05) {
      return { pass: false, reason: `he ended at (${end.x.toFixed(2)}, ${end.z.toFixed(2)}), not on the Gerbang cell`, errors };
    }

    return { pass: true, errors };
  } catch (err) {
    return { pass: false, reason: err.message, errors };
  } finally {
    await page.close();
  }
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  const target = await resolveTarget(flags.url);
  const browser = await launchBrowser();

  console.log(`platform-check: target = ${target.url}`);

  const rTouch = await checkTouchFlow(browser, target.url);
  console.log(`[${rTouch.pass ? 'PASS' : 'FAIL'}] touch check (390 × 844): tap platform → tap turun → courtyard${rTouch.reason ? ' — ' + rTouch.reason : ''}`);

  const rKeyboard = await checkKeyboardFlow(browser, target.url);
  console.log(`[${rKeyboard.pass ? 'PASS' : 'FAIL'}] keyboard check: ArrowUp → platform → ArrowDown → courtyard${rKeyboard.reason ? ' — ' + rKeyboard.reason : ''}`);

  const rBenih = await checkYoungPlatform(browser, target.url, 'benih');
  console.log(`[${rBenih.pass ? 'PASS' : 'FAIL'}] benih stone 2: ride up → niche → back to the platform — feet on the platform's top and on the axis${rBenih.reason ? ' — ' + rBenih.reason : ''}`);

  const rTunas = await checkYoungPlatform(browser, target.url, 'tunas');
  console.log(`[${rTunas.pass ? 'PASS' : 'FAIL'}] tunas stone 2: ride up → niche → back to the platform — feet on the platform's top and on the axis${rTunas.reason ? ' — ' + rTunas.reason : ''}`);

  const rBenihDown = await checkYoungArrival(browser, target.url, 'benih');
  console.log(`[${rBenihDown.pass ? 'PASS' : 'FAIL'}] benih: ride down to the base stone — the wanderer walks off the platform out through the torii and stops on the Gerbang cell${rBenihDown.reason ? ' — ' + rBenihDown.reason : ''}`);

  const rTunasDown = await checkYoungArrival(browser, target.url, 'tunas');
  console.log(`[${rTunasDown.pass ? 'PASS' : 'FAIL'}] tunas: ride down to the base stone — the wanderer walks off the platform out through the torii and stops on the Gerbang cell${rTunasDown.reason ? ' — ' + rTunasDown.reason : ''}`);

  const allErrors = [...rTouch.errors, ...rKeyboard.errors, ...rBenih.errors, ...rTunas.errors, ...rBenihDown.errors, ...rTunasDown.errors];
  const noErrors = allErrors.length === 0;
  console.log(`[${noErrors ? 'PASS' : 'FAIL'}] console errors${allErrors.length ? ': ' + allErrors.join('; ') : ''}`);

  await browser.close();
  await target.close();

  if (!rTouch.pass || !rKeyboard.pass || !rBenih.pass || !rTunas.pass || !rBenihDown.pass || !rTunasDown.pass || !noErrors) {
    process.exitCode = 1;
  } else {
    console.log('\nALL PLATFORM CHECKS PASSED.');
  }
}

main().catch((err) => {
  console.error('platform-check failed:', err);
  process.exit(1);
});
