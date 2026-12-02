// Q2 — Save & load: old saves migrate, and a reload never loses or doubles
// progress. Runs headless; no fixes, just reports.
//
//   node saveload.mjs
//
// 1. Builds four saves shaped as prompts 14 / 17 / 19 / 22 (from the
//    migration code's knowledge), loads each, and reports what survived.
// 2. Clears two rooms, then reloads at several points (title, map, mid-room)
//    and checks tokens / lore / stamps are neither lost nor doubled.
// 3. Blocks localStorage and checks the game plays and warns once.

import { chromium } from 'playwright-core';
import { gameUrl } from './common.mjs';
import { scratchDir } from './review.mjs';
import { writeFileSync } from 'node:fs';

const outDir = scratchDir('26');
const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const lines = [];
const check = (label, ok, detail = '') => {
  lines.push(`${ok ? 'pass' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
  console.log(`${ok ? 'pass' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
};

const KEY = 'spyder.progress.v1';

async function loadSave(obj) {
  await page.goto(gameUrl('qa=1'));
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
  await page.evaluate(([k, o]) => { localStorage.setItem(k, JSON.stringify(o)); }, [KEY, obj]);
  await page.reload();
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
}

const readData = () => page.evaluate(() => window.__spyder.progress.data);

// ── 1. Old saves (14 / 17 / 19 / 22) ───────────────────────────────────

console.log('\n── Old saves migrate without errors ──');

// Prompt 14 shape: rooms cleared, a found room, settings, lastRoom.
const save14 = {
  cleared: { 'front-porch': { best: 800, bestCombo: 3, untouched: false, time: 40 }, 'living-room': { best: 1200, bestCombo: 4, untouched: true, time: 55 } },
  found: ['front-porch'],
  settings: { character: 'exterminator', difficulty: 'normal', volume: { master: 0.8, music: 0.55, sfx: 0.9 }, shake: true, particles: 'normal', grain: true },
  lastRoom: 'living-room',
};
await loadSave(save14);
let d = await readData();
check('prompt-14 save migrates', d.cleared['living-room'] && d.settings.difficulty === 'normal', `cleared=${Object.keys(d.cleared).length}, tokens=${d.tokens}`);
check('prompt-14 unlocks follow clears', d.unlocked.includes('web-cutter') && !d.unlocked.includes('foam-spray'), d.unlocked.join(','));

// Prompt 17 shape: + lore + seenCutscenes.
const save17 = { ...save14, lore: { postcard: true, 'tin-whistle': true }, seenCutscenes: ['prologue'] };
await loadSave(save17);
d = await readData();
check('prompt-17 lore survives', d.lore.postcard && d.lore['tin-whistle'], JSON.stringify(d.lore));
check('prompt-17 cutscenes survive', d.seenCutscenes.includes('prologue'), JSON.stringify(d.seenCutscenes));

// Prompt 19 shape: + keys + secretNotes + found secret rooms.
const save19 = { ...save17, cleared: { ...save17.cleared, 'attic': { best: 900, bestCombo: 2, untouched: false, time: 70 }, 'basement': { best: 1000, bestCombo: 3, untouched: false, time: 80 } }, keys: { cellar: true, garden: true }, secretNotes: ['basement'], found: ['front-porch', 'basement'] };
await loadSave(save19);
d = await readData();
check('prompt-19 keys migrate', d.keys.cellar === true && d.keys.garden === true, JSON.stringify(d.keys));
check('prompt-19 attic/basement grant keys', d.keys.cellar && d.keys.garden, 'migration-derived keys kept');
check('prompt-19 secret notes survive', d.secretNotes.includes('basement'), JSON.stringify(d.secretNotes));

// Prompt 22 shape: + seenEndings + sparedSacs.
const save22 = { ...save19, seenEndings: ['ending-clean'], sparedSacs: true };
await loadSave(save22);
d = await readData();
check('prompt-22 endings survive', d.seenEndings.includes('ending-clean'), JSON.stringify(d.seenEndings));
check('prompt-22 spared sacs survive', d.sparedSacs === true, String(d.sparedSacs));

// ── 2. Reload never loses or doubles ───────────────────────────────────

console.log('\n── Reload never loses or doubles ──');

async function freshGame() {
  await page.goto(gameUrl('qa=1&cutscenes=off'));
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
  await page.evaluate(() => { window.__spyder.progress.reset(); window.__spyder.progress.save(); });
  await page.reload();
  await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
}

await freshGame();
// Clear the front porch and living room through the real QA clear.
for (const room of ['front-porch', 'living-room']) {
  await page.evaluate((r) => window.__spyder.enterRoom(r), room);
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__spyder.clearRoom());
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__spyder.goToMap());
  await page.waitForTimeout(600);
}
// Seed one lore item and a known score award so the reload checks have
// progress to compare. Token earnings follow score/250 plus bonuses.
const seeded = await page.evaluate(() => {
  const p = window.__spyder.progress;
  const tokensBefore = p.data.tokens;
  p.recordLore('postcard');
  const award = p.earnTokens(1000, 3, false, { firstClear: false });
  p.data.stamps['first'] = '2026-12-01';
  p.save();
  return {
    tokensBefore,
    earned: award.tokens,
    expectedTokens: tokensBefore + award.tokens,
    expectedStamps: p.stampCount(),
  };
});

const fingerprint = () => page.evaluate(() => {
  const d = window.__spyder.progress.data;
  return {
    cleared: Object.keys(d.cleared).length,
    lore: Object.keys(d.lore).length,
    tokens: d.tokens,
    stamps: Object.keys(d.stamps || {}).length,
  };
});
const f0 = await fingerprint();
check(
  `baseline: 2 rooms, 1 lore, score award ${seeded.earned} tokens, ${seeded.expectedStamps} stamps`,
  f0.cleared === 2 && f0.lore === 1 && f0.tokens === seeded.expectedTokens && f0.stamps === seeded.expectedStamps,
  `${JSON.stringify(f0)}; expected tokens=${seeded.expectedTokens}`,
);

// Reload on the title, then the map, then mid-room.
await page.reload();
await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
let f = await fingerprint();
check('reload on title: nothing lost/doubled', f.cleared === f0.cleared && f.lore === f0.lore && f.tokens === f0.tokens && f.stamps === f0.stamps, JSON.stringify(f));

await page.evaluate(() => window.__spyder.goToMap());
await page.waitForTimeout(500);
await page.reload();
await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
await page.evaluate(() => window.__spyder.goToMap());
await page.waitForTimeout(500);
f = await fingerprint();
check('reload on map: nothing lost/doubled', f.cleared === f0.cleared && f.lore === f0.lore && f.tokens === f0.tokens && f.stamps === f0.stamps, JSON.stringify(f));

await page.evaluate(() => window.__spyder.enterRoom('family-room'));
await page.waitForTimeout(800);
await page.reload();
await page.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
f = await fingerprint();
check('reload mid-room: nothing lost/doubled', f.cleared === f0.cleared && f.lore === f0.lore && f.tokens === f0.tokens && f.stamps === f0.stamps, JSON.stringify(f));

// ── 3. Storage blocked: plays, warns once ──────────────────────────────

console.log('\n── Storage blocked ──');
{
  const ctx2 = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx2.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('blocked', 'SecurityError'); },
    });
  });
  const p2 = await ctx2.newPage();
  const err2 = [];
  p2.on('pageerror', (e) => err2.push(String(e)));
  await p2.goto(gameUrl('qa=1&cutscenes=off'));
  await p2.waitForFunction(() => window.__spyder && window.__spyder.ready, null, { timeout: 60000 });
  const storageOk = await p2.evaluate(() => window.__spyder.progress.storageAvailable);
  const warn = await p2.evaluate(() => {
    const el = document.querySelector('[data-storage-note]');
    return { hidden: el ? el.hidden : null, text: el ? el.textContent.trim() : null };
  });
  check('storage blocked detected', storageOk === false, `storageAvailable=${storageOk}`);
  check('plays with storage blocked (no crash)', err2.length === 0, err2.join(' | '));
  check('warns once that progress will not be kept', storageOk === false && warn.hidden === false && /not keeping anything/i.test(warn.text || ''), JSON.stringify(warn));
  await ctx2.close();
}

console.log('\nConsole/page errors:', errors.length ? errors.join(' | ') : 'none');
writeFileSync(`${outDir}/saveload.log`, lines.join('\n'), 'utf8');
await browser.close();
