/**
 * @file Renders every screen around the rooms (prompt 02 §11): the frames the
 * critique rounds look at, and — with `--save` — the latest ones into
 * `review/current/tower/` through `saveCurrent`.
 *
 * Usage:
 *   node tools/shoot-tower.mjs [--round 1] [--only title,floor1] [--wait ms] [--save] [--url <game url>]
 *   node tools/shoot-tower.mjs --sheet      compose review/prompts/02-tower/sheet.jpg
 *
 * Frames go to `.scratch/tower/round-<n>/`; `--save` also keeps them in
 * `review/current/tower/`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { resolveTarget, launchBrowser, collectConsoleErrors, waitForHening, withParams, parseFlags, GAME_DIR } from './lib/harness.mjs';
import { scratchDir, saveCurrent } from './review.mjs';

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

/** A room with every lantern lit behind the card (the bow is still playing). */
const litRoom = (n) => [`h.screen('room', { room: ${n} })`, `h.skipIntro()`, `h.arrange()`];

/** Each frame: how to reach it, then how long to let it settle. */
const FRAMES = [
  { name: 'title', steps: [`h.progress({ solvedUpTo: 0 })`, `h.screen('title')`], wait: 1500 },
  { name: 'courtyard', steps: [`h.progress({ solvedUpTo: 0 })`, `h.screen('courtyard')`], wait: 1500 },
  { name: 'courtyard-caption', steps: [`h.progress({ solvedUpTo: 0 })`, `h.screen('courtyard', { at: 'batu' })`], wait: 1500 },
  { name: 'elevator', steps: [`h.progress({ solvedUpTo: 12 })`, `h.screen('elevator', { from: 0, to: 2, then: 'floor' })`], wait: 5600 },
  { name: 'floor1', steps: [`h.progress({ solvedUpTo: 4 })`, `h.screen('floor', { floor: 1 })`], wait: 1800 },
  { name: 'floor2-progress23', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('floor', { floor: 2, room: 14 })`], wait: 1800 },
  { name: 'tower-from-courtyard-progress23', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('courtyard', { at: 'gerbang' })`], wait: 2500 },
  { name: 'results', steps: [...litRoom(7), `h.screen('results', { room: 7, steps: 128, pushes: 41, isRecord: false, solvedLine: 'Semua lentera menyala' })`], wait: 1400 },
  { name: 'results-record', steps: [...litRoom(7), `h.screen('results', { room: 7, steps: 96, pushes: 31, isRecord: true, solvedLine: 'Semua lentera menyala' })`], wait: 1400 },
  { name: 'pause', steps: [`h.screen('room', { room: 6 })`, `h.skipIntro()`, `h.arrange(4)`, `h.screen('pause', { room: 6 })`], wait: 2400 },
  { name: 'records', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('records')`], wait: 1200 },
  { name: 'settings', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('settings')`], wait: 1200 },
  { name: 'ending', steps: [`h.progress({ solvedUpTo: 50 })`, `h.screen('ending')`], wait: 6500 },
  // 04b: a stone mid-settle as the platform passes through it (Lantai I is passed at 3.2 s of a two-floor ride).
  { name: 'elevator-settle', steps: [`h.progress({ solvedUpTo: 12 })`, `h.screen('elevator', { from: 0, to: 2, then: 'floor' })`], wait: 3700 },
  { name: 'floor5', steps: [`h.progress({ solvedUpTo: 46 })`, `h.screen('floor', { floor: 5 })`], wait: 1800 },
  { name: 'phone-courtyard', viewport: PHONE, steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('courtyard', { at: 'gerbang' })`], wait: 1800 },
  { name: 'phone-floor', viewport: PHONE, steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('floor', { floor: 3 })`], wait: 1800 },
  // 05b: a 1 → 3 ride held at 25 / 50 / 75 % (long enough for the title's veil to lift).
  { name: 'ride-accordion-25', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('elevator', { from: 1, to: 3, p: 0.25 })`], wait: 2400 },
  { name: 'ride-accordion-50', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('elevator', { from: 1, to: 3, p: 0.50 })`], wait: 2400 },
  { name: 'ride-accordion-75', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('elevator', { from: 1, to: 3, p: 0.75 })`], wait: 2400 },
  // 05c: the floor's hint line, the wanderer on the platform with its rides, and the ride down.
  { name: 'floor1-hint', steps: [`h.progress({ solvedUpTo: 1 })`, `h.screen('floor', { floor: 1 })`], wait: 2400 },
  { name: 'floor1-platform', steps: [`h.progress({ solvedUpTo: 1 })`, `h.screen('floor', { floor: 1 })`, `h.toPlatform()`], wait: 3000 },
  { name: 'floor3-platform', steps: [`h.progress({ solvedUpTo: 30 })`, `h.screen('floor', { floor: 3 })`, `h.toPlatform()`], wait: 3000 },
  { name: 'phone-floor-platform', viewport: PHONE, steps: [`h.progress({ solvedUpTo: 1 })`, `h.screen('floor', { floor: 1 })`, `h.toPlatform()`], wait: 3000 },
  // 06d fix 1: the young towers' defects, saved under review/current/young/.
  { name: 'title-three-towers', section: 'young', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('title')`], wait: 2400 },
  { name: 'halaman-path-benih', section: 'young', steps: [`h.progress({ solvedUpTo: 1 })`, `h.screen('courtyard', { at: 'jembatan-benih' })`], wait: 2400 },
  { name: 'halaman-path-tunas', section: 'young', steps: [`h.progress({ solvedUpTo: 1 })`, `h.screen('courtyard', { at: 'jembatan-tunas' })`], wait: 2400 },
  { name: 'benih-torii', section: 'young', steps: [`h.progress({ tower: 'benih', solvedUpTo: 5 })`, `h.screen('courtyard', { tower: 'benih', at: 'gerbang' })`], wait: 2400 },
  { name: 'tunas-platform', section: 'young', steps: [`h.progress({ tower: 'tunas', solvedUpTo: 20 })`, `h.screen('floor', { tower: 'tunas', floor: 2 })`, `h.toPlatform()`], wait: 3000 },
  { name: 'benih-bridge-back', section: 'young', steps: [`h.progress({ tower: 'benih', solvedUpTo: 5 })`, `h.screen('courtyard', { tower: 'benih', at: 'jembatan' })`], wait: 2400 },
  // 06d fix 2.
  { name: 'tunas-floor-text', section: 'young', steps: [`h.progress({ tower: 'tunas', solvedUpTo: 20 })`, `h.screen('floor', { tower: 'tunas', floor: 2 })`], wait: 2600 },
  { name: 'phone-tunas-floor-text', section: 'young', viewport: PHONE, steps: [`h.progress({ tower: 'tunas', solvedUpTo: 20 })`, `h.screen('floor', { tower: 'tunas', floor: 2 })`], wait: 2600 },
  { name: 'tunas-torii', section: 'young', steps: [`h.progress({ tower: 'tunas', solvedUpTo: 5 })`, `h.screen('courtyard', { tower: 'tunas', at: 'gerbang' })`], wait: 2400 },
  { name: 'benih-kebun', section: 'young', steps: [`h.progress({ tower: 'benih', solvedUpTo: 70 })`, `h.screen('courtyard', { tower: 'benih', at: 'kebun' })`], wait: 2600 },
  // 06d fix 3.
  { name: 'halaman-young', section: 'young', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('courtyard', { at: 'jembatan-tunas' })`], wait: 2400 },
  { name: 'tunas-arrive-walk', section: 'young', steps: [`h.progress({ tower: 'tunas', solvedUpTo: 20 })`, `h.screen('elevator', { tower: 'tunas', from: 1, to: 0, then: 'courtyard' })`, `new Promise((r) => setTimeout(r, 4100))`], wait: 350 },
  { name: 'halaman-kolam-back', section: 'young', steps: [`h.progress({ solvedUpTo: 23 })`, `h.screen('courtyard', { atPlayer: { r: 7, c: 5 } })`], wait: 2400 },
  // 06d fix 4: the Halaman's iso camera, framed wider so both young base stones and their first floors show.
  {
    name: 'halaman-young-bases',
    section: 'young',
    steps: [
      `h.progress({ solvedUpTo: 23 })`,
      // The title's scene: all three towers at rest (the Halaman's own screen hides the young stacks).
      `h.screen('title')`,
      `(() => { const v = document.getElementById('start'); if (v) v.style.display = 'none'; })()`,
      `(async () => {
        const { getTowerWorld } = await import('/src/world/tower-world.js');
        const { frameView } = await import('/src/render/camera.js');
        const w = getTowerWorld();
        const at = (x, y, z) => w.wanderer.root.position.clone().set(x, y, z);
        const pts = [at(-5, 0, -5), at(5, 0, 5), at(-15, -2.4, -17), at(15, -2.4, -17), at(-15, -2.4, -9), at(15, -2.4, -9), at(-11, 4.2, -13), at(11, 4.2, -13)];
        w.setView({ ...frameView(pts, Math.PI / 4, 1.06), azimuth: Math.PI / 4, anchor: at(0, 0, 0) });
      })()`,
    ],
    wait: 2400,
  },
  { name: 'ride-down-courtyard', steps: [`h.progress({ solvedUpTo: 1 })`, `h.screen('elevator', { from: 1, to: 0, p: 0.75 })`], wait: 2400 },
];

/** The prompt's deliverable: twelve cells, in its order, captioned in its words. */
const SHEET = [
  ['title', 'judul'],
  ['courtyard', 'halaman'],
  ['courtyard-caption', 'halaman · keterangan tempat'],
  ['elevator', 'elevator'],
  ['floor1', 'lantai I'],
  ['floor2-progress23', 'lantai II (23 ruang selesai)'],
  ['tower-from-courtyard-progress23', 'menara dari halaman (23 ruang selesai)'],
  ['results-record', 'selesai · rekor baru'],
  ['pause', 'jeda'],
  ['records', 'batu catatan'],
  ['settings', 'kolam'],
  ['ending', 'akhir'],
];

/** 04b's deliverable: 02's frame left, the stones right, where they pair (prompt 04b §Deliverable). */
const OLD = (name) => path.join(GAME_DIR, '..', '.scratch', '04b-02-tower', `${name}.jpg`);
const BEFORE = (name) => path.join(GAME_DIR, '..', '.scratch', '05b-before', `${name}.jpg`);
const SHEET_04B = [
  [OLD('title'), '02 · judul'], ['title', 'batu · judul'],
  [OLD('courtyard'), '02 · halaman'], ['courtyard', 'batu · halaman'],
  [OLD('elevator'), '02 · elevator'], ['elevator-settle', 'batu · elevator (batu menetap)'],
  [OLD('floor2-progress23'), '02 · lantai II (23 ruang)'], ['floor2-progress23', 'batu · lantai II (23 ruang)'],
  ['floor5', 'batu · lantai V'], ['tower-from-courtyard-progress23', 'batu · menara dari halaman (23 ruang)'],
  [OLD('ending'), '02 · akhir'], ['ending', 'batu · akhir'],
];

/** 05b deliverable: ten cells, before left and accordion right where paired. */
const SHEET_05B = [
  [BEFORE('courtyard'), 'sebelum · halaman'],
  ['courtyard', 'akordeon · halaman'],
  [BEFORE('floor1'), 'sebelum · lantai I'],
  ['floor1', 'akordeon · lantai I'],
  ['floor5', 'akordeon · lantai V'],
  ['ride-accordion-25', 'akordeon · naik 25 %'],
  ['ride-accordion-50', 'akordeon · naik 50 %'],
  ['ride-accordion-75', 'akordeon · naik 75 %'],
  ['phone-courtyard', 'akordeon · ponsel halaman'],
  ['title', 'judul (tetap rata)'],
];

/** 05c's deliverable: six cells (prompt 05c §Deliverable); the before frame is 05b's floor1. */
const BEFORE_05C = path.join(GAME_DIR, '..', '.scratch', '05c-before', 'floor1.jpg');
const SHEET_05C = [
  [BEFORE_05C, 'sebelum · lantai I'],
  ['floor1-hint', 'lantai I · di ceruk (petunjuk)'],
  ['floor1-platform', 'lantai I · di platform'],
  ['floor3-platform', 'lantai III · di platform (naik / turun)'],
  ['phone-floor-platform', 'ponsel · di platform'],
  ['ride-down-courtyard', 'turun ke halaman · di jalan'],
];

/** 06d fix 1's deliverable: six cells (prompt 06d-young-heights-fix-1 §Deliverable). */
const YOUNG = (name) => path.join(GAME_DIR, '..', 'review', 'current', 'young', `${name}.jpg`);
const SHEET_06DFIX = [
  [YOUNG('title-three-towers'), 'judul · kerucut lurus'],
  [YOUNG('halaman-path-benih'), 'halaman · jalur batu benih'],
  [YOUNG('halaman-path-tunas'), 'halaman · jalur batu tunas'],
  [YOUNG('benih-torii'), 'gapura benih · topi tidak terpotong'],
  [YOUNG('tunas-platform'), 'tunas · kembali di platform'],
  [YOUNG('benih-bridge-back'), 'batu dasar benih · jembatan kembali'],
];

/** 06d fix 2's deliverable: six cells (prompt 06d-young-heights-fix-2 §Deliverable). */
const SHEET_06DFIX2 = [
  [YOUNG('title-three-towers'), 'judul · batu melayang'],
  [YOUNG('tunas-floor-text'), 'tunas · teks tidak bertumpuk'],
  [YOUNG('phone-tunas-floor-text'), 'tunas ponsel · teks tidak bertumpuk'],
  [YOUNG('benih-bridge-back'), 'batu dasar benih · jalan pulang terlihat'],
  [YOUNG('benih-torii'), 'batu dasar benih · gapura ramping'],
  [YOUNG('benih-kebun'), 'kebun benih · bedeng per batu'],
];

/** 06d fix 3's deliverable: six cells (prompt 06d-young-heights-fix-3 §Deliverable). */
const SHEET_06DFIX3 = [
  // The Halaman's camera does not reach the young towers; this cell is cut from the title frame (06d fix 3).
  [YOUNG('young-bases-from-title'), 'halaman · benih dan tunas tanpa tembus (potongan judul)'],
  [YOUNG('title-three-towers'), 'judul · tiga menara'],
  [YOUNG('benih-torii'), 'batu dasar benih · masuk lewat gapura'],
  [YOUNG('tunas-arrive-walk'), 'batu dasar tunas · turun keluar lewat gapura'],
  [YOUNG('benih-bridge-back'), 'batu dasar benih · siap pulang di tepi'],
  [YOUNG('halaman-kolam-back'), 'halaman · kolam dari belakang'],
];

/** 06d fix 4's deliverable: four cells (prompt 06d-young-heights-fix-4 §Deliverable). */
const SHEET_06DFIX4 = [
  [YOUNG('halaman-young-bases'), 'halaman · batu dasar benih di bawah lantai I (kamera iso)'],
  [YOUNG('benih-torii'), 'batu dasar benih · label gerbang di atas gapura'],
  [YOUNG('tunas-torii'), 'batu dasar tunas · label gerbang di atas gapura'],
  [YOUNG('benih-bridge-back'), 'batu dasar benih · label jembatan di tepi'],
];

const flags = parseFlags(process.argv.slice(2));

if (flags.sheet06dfix4) {
  const { makeSheet } = await import('./review.mjs');
  await makeSheet('06d-young-heights-fix-4', SHEET_06DFIX4.map(([src, label]) => ({ src, label })));
  process.exit(0);
}

if (flags.sheet06dfix3) {
  const { makeSheet } = await import('./review.mjs');
  await makeSheet('06d-young-heights-fix-3', SHEET_06DFIX3.map(([src, label]) => ({ src, label })));
  process.exit(0);
}

if (flags.sheet06dfix2) {
  const { makeSheet } = await import('./review.mjs');
  await makeSheet('06d-young-heights-fix-2', SHEET_06DFIX2.map(([src, label]) => ({ src, label })));
  process.exit(0);
}

if (flags.sheet06dfix) {
  const { makeSheet } = await import('./review.mjs');
  await makeSheet('06d-young-heights-fix-1', SHEET_06DFIX.map(([src, label]) => ({ src, label })));
  process.exit(0);
}

if (flags.sheet05c) {
  const { makeSheet, paths } = await import('./review.mjs');
  await makeSheet('05c-floor-platform', SHEET_05C.map(([name, label]) => ({
    src: name.includes(path.sep) || name.includes('/') ? name : path.join(paths.review, 'current', 'tower', `${name}.jpg`),
    label,
  })));
  process.exit(0);
}

if (flags.sheet05b) {
  const { makeSheet, paths } = await import('./review.mjs');
  await makeSheet('05b-accordion', SHEET_05B.map(([name, label]) => ({
    src: name.includes(path.sep) || name.includes('/') ? name : path.join(paths.review, 'current', 'tower', `${name}.jpg`),
    label,
  })));
  process.exit(0);
}

if (flags.sheet04b) {
  const { makeSheet, paths } = await import('./review.mjs');
  await makeSheet('04b-floating-stones', SHEET_04B.map(([name, label]) => ({
    src: name.includes(path.sep) || name.includes('/') ? name : path.join(paths.review, 'current', 'tower', `${name}.jpg`),
    label,
  })));
  process.exit(0);
}

if (flags.sheet) {
  const { makeSheet, paths } = await import('./review.mjs');
  await makeSheet('02-tower', SHEET.map(([name, label]) => ({
    src: path.join(paths.review, 'current', 'tower', `${name}.jpg`),
    label,
  })));
  process.exit(0);
}

const only = flags.only ? String(flags.only).split(',') : null;
const round = flags.round ?? '1';
const outDir = scratchDir(path.join('tower', `round-${round}`));

const target = await resolveTarget(flags.url);
const browser = await launchBrowser();
const problems = [];

for (const frame of FRAMES) {
  if (only && !only.includes(frame.name)) continue;
  const page = await browser.newPage({ viewport: frame.viewport ?? DESKTOP, deviceScaleFactor: 1 });
  const errors = collectConsoleErrors(page);
  await page.goto(withParams(target.url, { qa: 1, seed: 7 }), { waitUntil: 'load', timeout: 30000 });
  if (!(await waitForHening(page))) {
    problems.push(`${frame.name}: window.hening never appeared`);
    await page.close();
    continue;
  }
  for (const body of frame.steps) {
    await page.evaluate(`(async () => { const h = window.hening; await (${body}); })()`).catch((e) => {
      problems.push(`${frame.name}: ${body} → ${e.message}`);
    });
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(flags.wait ? Number(flags.wait) : frame.wait);
  const file = path.join(outDir, `${frame.name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  if (flags.save) await saveCurrent(page, frame.section ?? 'tower', frame.name);
  if (errors.length) problems.push(`${frame.name}: ${errors.slice(0, 3).join(' | ')}`);
  console.log(`${frame.name} → ${path.relative(process.cwd(), file)}`);
  await page.close();
}

await browser.close();
await target.close();
if (problems.length) {
  console.log('\nProblems:');
  for (const p of problems) console.log('  ' + p);
  fs.writeFileSync(path.join(outDir, 'problems.txt'), problems.join('\n'));
}
