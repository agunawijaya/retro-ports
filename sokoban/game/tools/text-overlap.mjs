/**
 * @file Text overlap check (prompt 06d fix 2, defect 1): on the Halaman, a
 * base stone, a floor of each tower (in a niche and on the platform) and a
 * room, the bounding boxes of every visible text element must not intersect —
 * at 1440 × 900, 390 × 844 and 844 × 390.
 *
 * The same visits also run the two checks the art pass will close (06d fix 2,
 * defects 2 and 3), reporting what they find even before the art makes them
 * pass:
 *
 *   - defect 2: from the base stone's camera, the first three stepping stones
 *     of the bridge back are inside the viewport (1440 × 900 and 390 × 844);
 *   - defect 3: from the base stone's camera, the screen boxes of the places'
 *     models (torii, Prasasti, Kolam kecil, Ruang hari ini) do not overlap.
 *
 * Text overlaps and console errors fail the run (exit 1); the two art checks
 * print [REPORT] lines until the art pass closes them.
 *
 * 06d fix 4 adds the caption check: on the Halaman and both base stones, each
 * place's caption is shown (the wanderer is put on its activation tile) and its
 * screen box must sit horizontally within 40 px of the place's anchor's
 * projected x, and above it — at 1440 × 900 and 390 × 844. On a base stone
 * the anchor's own world height must also sit below the Halaman's ground
 * (the fixed bug put it at the Halaman's absolute height instead) — the one
 * part of the check that is independent of `courtyard.js`'s own idea of
 * where the caption goes, since the screen-pixel comparison alone cannot
 * fail from a height bug that both sides of it share.
 *
 * Usage:
 *   node tools/text-overlap.mjs [--url <game url>]
 */

import {
  resolveTarget,
  launchBrowser,
  collectConsoleErrors,
  waitForHening,
  withParams,
  parseFlags,
} from './lib/harness.mjs';

const SIZES = [
  { id: 'desktop', label: '1440 × 900', width: 1440, height: 900, dpr: 1, phone: false },
  { id: 'phone-portrait', label: '390 × 844', width: 390, height: 844, dpr: 2, phone: true },
  { id: 'phone-landscape', label: '844 × 390', width: 844, height: 390, dpr: 2, phone: true },
];

const room6 = [`h.progress({ solvedUpTo: 5 })`, `h.screen('room', { room: 6 })`, `h.skipIntro()`];

/** Each visit: storage/state first, then the QA navigation, then the settle wait. */
const SCREENS = [
  { id: 'halaman', steps: [`h.progress({ solvedUpTo: 0 })`, `h.screen('courtyard', { at: 'batu' })`], wait: 1800, captionPlaces: true },
  { id: 'benih-base', steps: [`h.progress({ tower: 'benih', solvedUpTo: 5 })`, `h.screen('courtyard', { tower: 'benih', at: 'kolam' })`], wait: 2000, baseStone: 'benih', captionPlaces: true },
  { id: 'tunas-base', steps: [`h.progress({ tower: 'tunas', solvedUpTo: 5 })`, `h.screen('courtyard', { tower: 'tunas', at: 'kolam' })`], wait: 2000, baseStone: 'tunas', captionPlaces: true },
  { id: 'hening-floor-niche', steps: [`h.progress({ solvedUpTo: 5 })`, `h.screen('floor', { floor: 1, room: 3 })`], wait: 2000 },
  { id: 'hening-floor-platform', steps: [`h.progress({ solvedUpTo: 5 })`, `h.screen('floor', { floor: 1, room: 3 })`, `h.toPlatform()`], wait: 3000 },
  { id: 'benih-floor-niche', steps: [`h.progress({ tower: 'benih', solvedUpTo: 5 })`, `h.screen('floor', { tower: 'benih', floor: 1, room: 3 })`], wait: 2000 },
  { id: 'benih-floor-platform', steps: [`h.progress({ tower: 'benih', solvedUpTo: 5 })`, `h.screen('floor', { tower: 'benih', floor: 1, room: 3 })`, `h.toPlatform()`], wait: 3000 },
  { id: 'tunas-floor-niche', steps: [`h.progress({ tower: 'tunas', solvedUpTo: 5 })`, `h.screen('floor', { tower: 'tunas', floor: 1, room: 3 })`], wait: 2000 },
  { id: 'tunas-floor-platform', steps: [`h.progress({ tower: 'tunas', solvedUpTo: 5 })`, `h.screen('floor', { tower: 'tunas', floor: 1, room: 3 })`, `h.toPlatform()`], wait: 3000 },
  { id: 'room6', steps: room6, wait: 1800 },
];

// --- the in-page checks ---------------------------------------------------------

/** Every visible text element's bounding box, and every intersecting pair. */
function collectTextOverlaps() {
  const effectiveOpacity = (el) => {
    let o = 1;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      o *= Number(getComputedStyle(n).opacity);
      if (o <= 0.05) break;
    }
    return o;
  };
  const sel = (el) => (el.id
    ? `#${el.id}`
    : `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\s+/).join('.')
      : ''}`);
  const visible = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!(el instanceof HTMLElement)) continue;
    const text = (el.innerText || '').trim();
    if (!text) continue;
    if (el.offsetParent === null) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.visibility === 'collapse') continue;
    if (effectiveOpacity(el) <= 0.05) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    visible.push({ el, sel: sel(el), text: text.slice(0, 48), rect: { l: r.left, t: r.top, r: r.right, b: r.bottom } });
  }
  const overlaps = [];
  outer: for (let i = 0; i < visible.length; i++) {
    for (let j = i + 1; j < visible.length; j++) {
      const a = visible[i];
      const b = visible[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ox = Math.min(a.rect.r, b.rect.r) - Math.max(a.rect.l, b.rect.l);
      const oy = Math.min(a.rect.b, b.rect.b) - Math.max(a.rect.t, b.rect.t);
      if (ox > 2 && oy > 2) {
        overlaps.push(`${a.sel} "${a.text}" × ${b.sel} "${b.text}" overlap ${ox.toFixed(1)}×${oy.toFixed(1)} px`);
        if (overlaps.length >= 6) break outer;
      }
    }
  }
  return overlaps;
}

/** Defect 2: screen positions of the bridge back's first three stepping stones. */
async function bridgeStonesInView(tower) {
  const { COURTYARD } = await import('/src/world/stone-layout.js');
  const { getTowerWorld } = await import('/src/world/tower-world.js');
  const world = getTowerWorld(document.querySelector('canvas'));
  const key = tower === 'tunas' ? 'steppingStonesTunas' : 'steppingStonesBenih';
  // Walking back from the base stone, the first three stones are the chain's last three.
  const stones = COURTYARD[key].slice(4).reverse();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return stones.map((s, i) => {
    const p = world.toScreen({ x: s.x, y: s.topY, z: s.z });
    return {
      n: i + 1,
      x: Math.round(p.x),
      y: Math.round(p.y),
      inside: p.x >= 0 && p.x <= vw && p.y >= 0 && p.y <= vh,
    };
  });
}

/** Defect 3: the places' model boxes on screen, and any pair that overlaps. */
async function placeBoxesOverlap(tower) {
  const { TOWERS } = await import('/src/world/stone-layout.js');
  const { YOUNG_TORII_SLIM } = await import('/src/world/places.js');
  const { getTowerWorld } = await import('/src/world/tower-world.js');
  const world = getTowerWorld(document.querySelector('canvas'));
  const bp = TOWERS[tower].baseStone.position;
  const m = bp.x < 0 ? -1 : 1;
  const models = [
    { id: 'gerbang (torii)', cx: 0, cz: 1.08, hx: YOUNG_TORII_SLIM.kasagiReach, y0: 0, y1: 1.14 * 1.8, hz: 0.14 },
    { id: 'prasasti', cx: 2.38 * m, cz: -0.72, hx: 0.32, y0: 0, y1: 0.92, hz: 0.16 },
    { id: 'kolam kecil', cx: -2 * m, cz: 1, hx: 0.77, y0: 0, y1: 0.24, hz: 0.77 },
    { id: 'ruang hari ini', cx: -1 * m, cz: -2, hx: 0.31, y0: 0, y1: 0.85, hz: 0.31 },
  ];
  const rects = models.map((md) => {
    let l = Infinity;
    let t = Infinity;
    let r = -Infinity;
    let b = -Infinity;
    for (const dx of [-md.hx, md.hx]) {
      for (const dy of [md.y0, md.y1]) {
        for (const dz of [-md.hz, md.hz]) {
          const p = world.toScreen({ x: bp.x + md.cx + dx, y: bp.y + dy, z: bp.z + md.cz + dz });
          l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.min(t, p.y); b = Math.max(b, p.y);
        }
      }
    }
    return { id: md.id, l, t, r, b };
  });
  const overlaps = [];
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (ox > 2 && oy > 2) overlaps.push(`${a.id} × ${b.id} (${Math.round(ox)}×${Math.round(oy)} px)`);
    }
  }
  return overlaps;
}

/**
 * 06d fix 4: for each place of the stone this visit is on, show its caption
 * (the wanderer is put on its activation tile) and check two things:
 *
 *  - the DOM caption's screen box sits within 40 px (horizontally) of, and
 *    above, the anchor `courtyard.js#inspect()` reports for that same
 *    place (`placeAnchors` — the same world point `caption.place` uses).
 *    This alone cannot catch a height bug in `placeTop`, since both sides
 *    call it — it only catches the caption failing to show, or the
 *    horizontal clamp (`veil.js#place`) pushing it off the anchor on a
 *    narrow screen.
 *  - on a base stone, the anchor's own *world* height (now also returned
 *    by `inspect()` as `worldY`) is below the Halaman's ground plane
 *    (`< 0`). This is the independent half of the check: the bug this fix
 *    closes placed the anchor at the Halaman's absolute height (0 plus the
 *    place's height there, i.e. 0.5–2.5) instead of above the base stone's
 *    own top (−1.8 plus a small clearance, i.e. roughly −1.3 to −0.4) — a
 *    plain sign check on a number `courtyard.js` reports, not a comparison
 *    against anything `courtyard.js` itself computed for this check.
 */
async function captionChecks(page, screen) {
  const towerParam = screen.baseStone ? `tower: '${screen.baseStone}', ` : '';
  const ids = await page.evaluate(() => window.hening.screenInfo()?.placeAnchors?.map((a) => a.id) ?? []);
  const out = [];
  for (const id of ids) {
    await page.evaluate(`(async () => { const h = window.hening; await h.screen('courtyard', { ${towerParam}at: '${id}' }); })()`);
    try {
      await page.waitForFunction(() => {
        const c = document.querySelector('.caption.on');
        return c && c.getBoundingClientRect().width > 0;
      }, null, { timeout: 4000 });
    } catch {
      // measured as null below
    }
    const m = await page.evaluate((pid) => {
      const c = document.querySelector('.caption.on');
      const anchor = window.hening.screenInfo()?.placeAnchors?.find((a) => a.id === pid);
      if (!c || !anchor) return null;
      const r = c.getBoundingClientRect();
      if (!r.width) return null;
      return { cx: r.left + r.width / 2, bottom: r.bottom, ax: anchor.x, ay: anchor.y, worldY: anchor.worldY };
    }, id);
    out.push({ id, m, onBaseStone: Boolean(screen.baseStone) });
  }
  return out;
}

// --- one visit -------------------------------------------------------------------

async function visit(context, targetUrl, size, screen) {
  const page = await context.newPage();
  const errors = collectConsoleErrors(page);
  const result = { overlaps: [], errors: [], stones: null, placeBoxes: null, captions: null };
  try {
    await page.goto(withParams(targetUrl, { qa: 1, seed: 7 }), { waitUntil: 'load', timeout: 30000 });
    if (!(await waitForHening(page))) {
      result.errors.push('window.hening never appeared');
      return result;
    }
    for (const body of screen.steps) {
      await page.evaluate(`(async () => { const h = window.hening; await (${body}); })()`).catch((e) => {
        result.errors.push(`nav ${body.slice(0, 60)} → ${e.message}`);
      });
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(screen.wait);
    result.overlaps = await page.evaluate(collectTextOverlaps);
    if (screen.baseStone) {
      result.stones = await page.evaluate(bridgeStonesInView, screen.baseStone);
      result.placeBoxes = await page.evaluate(placeBoxesOverlap, screen.baseStone);
    }
    // 06d fix 4: the prompt asks for 1440 × 900 and 390 × 844 only. Runs last —
    // it re-enters the screen once per place.
    if (screen.captionPlaces && size.id !== 'phone-landscape') {
      result.captions = await captionChecks(page, screen);
    }
    if (errors.length) result.errors.push(...errors.slice(0, 3));
  } catch (err) {
    result.errors.push(String(err && err.message ? err.message : err));
  } finally {
    await page.close();
  }
  return result;
}

// --- main --------------------------------------------------------------------------

const flags = parseFlags(process.argv.slice(2));
const target = await resolveTarget(typeof flags.url === 'string' ? flags.url : undefined);
console.log(`text-overlap: target = ${target.url}`);

const browser = await launchBrowser();
let failures = 0;

for (const size of SIZES) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.dpr,
    hasTouch: size.phone,
    isMobile: size.phone,
  });
  for (const screen of SCREENS) {
    const r = await visit(context, target.url, size, screen);
    const cell = `${size.label} · ${screen.id}`;
    if (r.overlaps.length) {
      failures++;
      console.log(`[FAIL] ${cell}: ${r.overlaps[0]}${r.overlaps.length > 1 ? ` (+${r.overlaps.length - 1} more)` : ''}`);
    } else {
      console.log(`[PASS] ${cell}: no two visible texts overlap`);
    }
    for (const e of r.errors) {
      failures++;
      console.log(`[FAIL] ${cell}: ${e}`);
    }
    if (r.stones) {
      const out = r.stones.filter((s) => !s.inside);
      if (out.length) {
        console.log(`[REPORT] ${cell}: bridge back — ${out.map((s) => `stone ${s.n} at (${s.x}, ${s.y})`).join(', ')} outside the viewport (defect 2, ART: the base stone camera)`);
      } else {
        console.log(`[PASS] ${cell}: the bridge back's first three stones are in view (${r.stones.map((s) => `(${s.x}, ${s.y})`).join(' ')})`);
      }
    }
    if (r.placeBoxes) {
      if (r.placeBoxes.length) {
        console.log(`[REPORT] ${cell}: place models overlap — ${r.placeBoxes.join('; ')} (defect 3, ART: move the places)`);
      } else {
        console.log(`[PASS] ${cell}: no place's model box covers another`);
      }
    }
    if (r.captions) {
      for (const c of r.captions) {
        if (!c.m) {
          failures++;
          console.log(`[FAIL] ${cell}: caption "${c.id}" never showed`);
          continue;
        }
        const dx = Math.abs(c.m.cx - c.m.ax);
        const above = c.m.bottom <= c.m.ay + 2;
        // Independent of the pixel comparison above (06d fix 4): on a base
        // stone the anchor's own world height must be below the Halaman's
        // ground plane (y 0) — the bug this fix closes put it at the
        // Halaman's absolute height instead, which this would have caught
        // regardless of how the DOM caption happened to land on screen.
        const belowGround = !c.onBaseStone || c.m.worldY < 0;
        if (dx <= 40 && above && belowGround) {
          console.log(`[PASS] ${cell}: caption "${c.id}" sits over its place (${Math.round(dx)} px off its anchor, above it)`);
        } else {
          failures++;
          const why = [
            dx > 40 ? `${Math.round(dx)} px off its place's anchor horizontally` : null,
            !above ? 'not above it' : null,
            !belowGround ? `its anchor's world height (${c.m.worldY.toFixed(2)}) is at or above the Halaman's ground, not the base stone's own top` : null,
          ].filter(Boolean).join('; ');
          console.log(`[FAIL] ${cell}: caption "${c.id}" is ${why} (box centre (${Math.round(c.m.cx)}, ${Math.round(c.m.bottom)}) vs anchor (${Math.round(c.m.ax)}, ${Math.round(c.m.ay)}))`);
        }
      }
    }
  }
  await context.close();
}

await browser.close();
await target.close();

if (failures) {
  console.log(`\n${failures} failure(s).`);
  process.exitCode = 1;
} else {
  console.log('\nALL TEXT OVERLAP CHECKS PASSED.');
}
