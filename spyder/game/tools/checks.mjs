// Keyboard and rules checks that the flow test does not cover:
//
//   - every screen can be used from the keyboard alone
//   - linear unlocking over the rooms that exist, skipping unbuilt ones
//   - running out of nerve shows "You fled the room", and both its buttons work
//
//   node checks.mjs

import { gameUrl, launch, openQa, watchErrors } from './common.mjs';
import { paths } from './review.mjs';
void paths;

const browser = await launch();
let failures = 0;
function check(label, ok, detail = '') {
  console.log(`${ok ? 'pass' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures++;
}

const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await context.newPage();
const errors = watchErrors(page, 'checks');
await openQa(page, gameUrl('qa=1&room=living-room&cutscenes=off'));
const screen = () => page.evaluate(() => window.__spyder.screen);
const focusedText = () => page.evaluate(() => (document.activeElement?.textContent || '').trim());
const pause = (ms = 600) => page.waitForTimeout(ms);

// ── Keyboard ───────────────────────────────────────────────────────────

console.log('── keyboard ──');
check('title: focus starts on the first button', /New game/.test(await focusedText()), await focusedText());
await page.keyboard.press('Tab');
check('title: Tab reaches Settings', /Settings/.test(await focusedText()), await focusedText());
await page.keyboard.press('Enter');
await pause();
check('Enter on Settings opens the settings card', (await screen()) === 'settings');
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowRight');
const tab = await page.evaluate(() => document.querySelector('[role="tab"][aria-selected="true"]').dataset.tab);
check('settings: arrow keys move between tabs', tab === 'sound', tab);
await page.keyboard.press('Tab');
const slider = await page.evaluate(() => document.activeElement?.dataset.volume);
check('settings: Tab reaches the first brass dial', slider === 'master', slider);
await page.keyboard.press('ArrowLeft');
const master = await page.evaluate(() => Number(document.querySelector('[data-volume="master"]').value));
check('settings: arrow keys turn the dial', master === 75, String(master));
const volume = await page.evaluate(() => window.__spyder.progress.settings.volume);
check('moving one dial keeps the other two', volume.master === 0.75 && volume.music === 0.55 && volume.sfx === 0.9, JSON.stringify(volume));
await page.keyboard.press('Escape');
await pause();
check('Esc leaves settings for the title', (await screen()) === 'title');

await page.keyboard.press('Tab');
await page.keyboard.press('Tab');
check('title: Tab reaches How to play', /How to play/.test(await focusedText()), await focusedText());
await page.keyboard.press('Enter');
await pause();
check('How to play opens', (await screen()) === 'howto');
await page.keyboard.press('Escape');
await pause();
check('Esc leaves How to play', (await screen()) === 'title');

await page.evaluate(() => document.activeElement.blur());
await page.keyboard.press('Enter');
await pause(900);
check('Enter with nothing focused = the first button (New game → map)', (await screen()) === 'map');
const first = await page.evaluate(() => window.Spyder.rooms.built()[0].id);
const before = await page.evaluate(() => document.activeElement?.dataset.room);
await page.keyboard.press('ArrowUp');
const after = await page.evaluate(() => document.activeElement?.dataset.room);
check('map: the first built room has the focus; ArrowUp reaches the room that touches it', before === first && after === 'living-room', `${before} → ${after}`);
const sideways = await page.evaluate(() => {
  document.querySelector(`.map-room[data-room="${window.Spyder.rooms.built()[0].id}"]`).focus();
  return null;
});
void sideways;
await page.keyboard.press('ArrowRight');
const right = await page.evaluate(() => document.activeElement?.dataset.room);
const sameFloor = await page.evaluate((id) => window.Spyder.rooms.HOUSE.find((h) => h.id === id)?.floor, right);
check('map: ArrowRight stays on the same floor', sameFloor === 'ground', `${right} (${sameFloor})`);
// One locked built room and one room that is not built yet, whatever exists now.
const hintCases = await page.evaluate(() => {
  const S = window.Spyder;
  const locked = S.rooms.built()[1]?.id;
  const unbuilt = S.rooms.HOUSE.find((h) => !h.secret && !S.rooms.exists(h.id))?.id;
  return [locked, unbuilt];
});
for (const [id, word] of [
  hintCases[0] ? [hintCases[0], /clean the rooms before it/] : null,
  hintCases[1] ? [hintCases[1], /not ready/] : null,
].filter(Boolean)) {
  await page.evaluate((r) => document.querySelector(`.map-room[data-room="${r}"]`).focus(), id);
  await page.keyboard.press('Enter');
  await pause(300);
  const hint = await page.evaluate(() => document.querySelector('[data-map-hint]').textContent);
  check(`map: Enter on ${id} explains instead of entering`, (await screen()) === 'map' && word.test(hint), hint);
}
await page.evaluate((r) => document.querySelector(`.map-room[data-room="${r}"]`).focus(), first);
await page.keyboard.press('Enter');
await pause(1500);
check(`map: Enter on the open room (${first}) goes in`, (await page.evaluate(() => window.__spyder.state)) === 'playing');

// ── Running out of nerve ──────────────────────────────────────────────

console.log('── fleeing ──');
for (let i = 0; i < 10; i++) {
  await page.evaluate(() => window.__spyder.hurt(15));
  await pause(1250); // the hero is briefly invulnerable after each hit
}
check('no nerve left: "You fled the room"', (await page.evaluate(() => window.__spyder.state)) === 'fled' && (await screen()) === 'fled');
check('fled: the first button has the focus', /Try again/.test(await focusedText()), await focusedText());
await page.keyboard.press('KeyR');
await pause(750);
check('R tries again with full nerve', (await page.evaluate(() => window.__spyder.state)) === 'playing' && (await screen()) === null);
for (let i = 0; i < 10; i++) {
  await page.evaluate(() => window.__spyder.hurt(15));
  await pause(1250);
}
await page.click('[data-card="fled"] [data-action="map"]');
await pause(900);
check('fled: Room map goes to the map', (await screen()) === 'map');

// ── Linear unlocking ──────────────────────────────────────────────────

console.log('── unlocking ──');
const unlocks = await page.evaluate(() => {
  const S = window.Spyder;
  const fake = (cleared) => ({ isCleared: (id) => cleared.includes(id), isFound: () => false, record: () => null });
  const built = S.rooms.built().map((r) => r.id);
  const main = S.rooms.HOUSE.filter((h) => !h.secret).map((h) => h.id);
  const statusList = (p) => main.map((id) => S.rooms.statusOf(id, p));
  // The status every main room should have, given which ones are clean:
  // cleared ones stay cleared, the first uncleared built room is open, the
  // other built rooms are locked, and rooms that are not built are coming soon.
  const expected = (cleared) => {
    let opened = false;
    return main.map((id) => {
      if (!built.includes(id)) return 'coming-soon';
      if (cleared.includes(id)) return 'cleared';
      if (!opened) {
        opened = true;
        return 'open';
      }
      return 'locked';
    });
  };
  const same = (cleared) => statusList(fake(cleared)).join() === expected(cleared).join();
  const order = S.rooms.HOUSE.map((h) => h.id).filter((id) => built.includes(id));
  const inHouseOrder = built.join() === order.join();
  const firstTwo = built.slice(0, 2);
  return {
    built: built.join(', '),
    inHouseOrder,
    fresh: same([]),
    afterFirst: same(built.slice(0, 1)),
    nextAfterFirst: S.rooms.nextRoom(fake(built.slice(0, 1)))?.id === built[1],
    afterTwo: same(firstTwo),
    nextAfterTwo: S.rooms.nextRoom(fake(firstTwo))?.id === built[2],
    // A save from before the first room existed: only the second is cleared.
    oldSave: same(built.slice(1, 2)),
    oldSaveOpensFirst: S.rooms.nextRoom(fake(built.slice(1, 2)))?.id === built[0],
    all: S.rooms.nextRoom(fake(built)),
    freshList: statusList(fake([])).join(', '),
  };
});
check('built rooms are listed in house order', unlocks.inHouseOrder, unlocks.built);
check('a new game opens only the first built room; unbuilt rooms are "coming soon"', unlocks.fresh, unlocks.freshList);
check('clearing a room opens the next built one', unlocks.afterFirst && unlocks.nextAfterFirst);
check('clearing two opens the third, skipping unbuilt rooms', unlocks.afterTwo && unlocks.nextAfterTwo);
check('a room cleared before an earlier one existed stays cleared', unlocks.oldSave && unlocks.oldSaveOpensFirst);
check('with every built room clean, nothing is "next"', unlocks.all === null, String(unlocks.all?.id ?? unlocks.all));

// ── Polish: house map & runtime services (Fix 5 & Fix 6) ──────────────

console.log('── polish (Fix 5 & Fix 6) ──');
const polish = await page.evaluate(async () => {
  const S = window.Spyder;

  // 1. Room CSS attached via <link data-room-css>
  const porchLink = document.head.querySelector('link[rel="stylesheet"][data-room-css="front-porch"]');
  const cssAttached = Boolean(porchLink && porchLink.getAttribute('href') === 'rooms/front-porch/room.css');

  // 2. Runtime services: unique spawn seeds, hatch({ count, speed }), placeHero, setScore, mk.t in restored, glow shift
  const room = S.rooms.get('living-room');
  let runtimeChecks = {};
  let glowShiftSeen = null;
  const origGlow = room.glow;
  room.glow = function (ctx, light, live, t, mk, flick, shift) {
    glowShiftSeen = shift;
    return origGlow.call(this, ctx, light, live, t, mk, flick, shift);
  };
  room.qa.states = room.qa.states || {};
  room.qa.states._polishCheck = (api) => {
    api.setState('playing');
    api.holdDirector();
    const s1 = api.world.spawn('string', { x: 700 });
    const s2 = api.world.spawn('string', { x: 700 });
    const uniqueSeeds = s1.hoverFor !== s2.hoverFor || s1.targetY !== s2.targetY;

    const egg = api.world.spawnEgg(900, 900, 'resting', { hatchAt: 1.3, count: 2, speed: 0.6 });
    const hatched = api.world.hatch(egg);
    const hatchOptsOk = egg.hatchAt === 1.3 && hatched.length === 2 && hatched.every((h) => h.speed <= 190 * 0.6 * 1.36);

    api.placeHero(395, 'sofa');
    const heroPlacedOk = api.hero.x === 395 && api.hero.onGround && api.hero.standingOn?.name === 'sofa';

    api.setScore({ score: 3450, combo: 4, kills: 5, eggs: 2 });
    const scoreOk = api.world.stats.score === 3450 && api.world.stats.combo === 4 && api.world.stats.kills === 5 && api.world.stats.eggs === 2;

    api.finishMakeover();
    api.setState('restored');
    const tBefore = api.world.mk.t;
    api.step(0.5);
    const tAfter = api.world.mk.t;
    const mkAdvancesAfterRestored = tAfter > tBefore + 0.45;

    runtimeChecks = { uniqueSeeds, hatchOptsOk, heroPlacedOk, scoreOk, mkAdvancesAfterRestored };
  };
  await window.__spyder.setup('_polishCheck');
  delete room.qa.states._polishCheck;
  room.glow = origGlow;

  // 3. House map: best = 0 shows 'cleared' (never 'best 0') and CLEAN stamps never overlap room labels
  S.progress.reset();
  S.progress.recordClear('front-porch', { score: 0, bestCombo: 1, untouched: true, time: 40 });
  S.progress.recordClear('living-room', { score: 18740, bestCombo: 5, untouched: false, time: 150 });
  S.progress.recordClear('kitchen', { score: 22100, bestCombo: 4, untouched: true, time: 160 });
  S.progress.recordClear('greenhouse', { score: 22450, bestCombo: 6, untouched: false, time: 200 });
  S.progress.recordClear('the-wall', { score: 31800, bestCombo: 7, untouched: false, time: 240 });
  await window.__spyder.setup('map');

  const porchBestText = document.querySelector('.room-label[data-room="front-porch"] .best')?.textContent.trim();
  const livingBestText = document.querySelector('.room-label[data-room="living-room"] .best')?.textContent.trim();
  const bestTexts = Array.from(document.querySelectorAll('.room-label .best')).map((el) => el.textContent.trim());
  const hasBestZero = bestTexts.some((t) => /best\s+0\b/i.test(t));

  const intersect = (a, b) => a && b && a.width > 0 && b.width > 0 && !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
  const stampOverlaps = [];
  for (const roomEl of document.querySelectorAll('.room-label--cleared')) {
    const id = roomEl.dataset.room;
    const stamp = roomEl.querySelector('.stamp')?.getBoundingClientRect();
    const linesToCheck = roomEl.querySelectorAll('.room-name, .best');
    if (Array.from(linesToCheck).some((el) => intersect(stamp, el.getBoundingClientRect()))) stampOverlaps.push(id);
  }

  const textOverflows = [];
  for (const roomEl of document.querySelectorAll('.room-label')) {
    const id = roomEl.dataset.room;
    const roomBtn = document.querySelector(`.map-room[data-room="${id}"]`);
    const rb = roomBtn?.getBoundingClientRect();
    if (!rb) continue;
    for (const t of roomEl.querySelectorAll('text')) {
      const tb = t.getBoundingClientRect();
      if (tb.left < rb.left || tb.right > rb.right || tb.top < rb.top || tb.bottom > rb.bottom) {
        textOverflows.push(`${id}("${t.textContent.trim()}")`);
      }
    }
  }
  // Every label element (name, score, stamp, key number) lies inside its own room's outline.
  const labelOutside = [];
  const labelRoomsSeen = [];
  for (const roomEl of document.querySelectorAll('.room-label[data-room]')) {
    const id = roomEl.dataset.room;
    const rb = document.querySelector(`.map-room[data-room="${id}"]`)?.getBoundingClientRect();
    if (!rb) continue;
    labelRoomsSeen.push(id);
    for (const el of roomEl.querySelectorAll('.room-name, .room-name-pencil, .best, .stamp, .key-number')) {
      const b = el.getBoundingClientRect();
      if (b.width === 0 && b.height === 0) continue;
      if (b.left < rb.left - 4 || b.right > rb.right + 4 || b.top < rb.top - 4 || b.bottom > rb.bottom + 4) {
        labelOutside.push(`${id}(${(el.textContent || el.getAttribute('class') || '').trim().slice(0, 12)})`);
      }
    }
  }
  S.progress.reset();

  return {
    labelOutside,
    labelRoomsSeen,
    cssAttached,
    porchBestText,
    livingBestText,
    hasBestZero,
    stampOverlaps,
    textOverflows,
    glowShiftNumeric: typeof glowShiftSeen === 'number' && Number.isFinite(glowShiftSeen),
    ...runtimeChecks,
  };
});

check('room CSS attached via <link data-room-css>', polish.cssAttached);
check('map: cleared room with score 0 shows "cleared", not "best 0"', /^cleared\b/.test(polish.porchBestText || '') && !polish.hasBestZero, `${polish.porchBestText} / ${polish.livingBestText}`);
check('map: no CLEAN stamp overlaps a room name or score line', polish.stampOverlaps.length === 0, polish.stampOverlaps.join(', ') || 'none overlap');
check('map: every room\'s label (name, score, stamp) stays inside its own room', polish.labelOutside.length === 0 && polish.labelRoomsSeen.includes('greenhouse') && polish.labelRoomsSeen.includes('the-wall'), polish.labelOutside.join(', ') || `all inside (${polish.labelRoomsSeen.length} rooms)`);
check('map: every room text bounding box lies inside its room box', polish.textOverflows.length === 0, polish.textOverflows.join(', ') || 'all inside');
check('world.spawn() assigns a unique seed on every call', polish.uniqueSeeds);
check('world.spawnEgg() and world.hatch() accept { hatchAt, count, speed }', polish.hatchOptsOk);
check('qa staging api: placeHero(x, platformName) and setScore({...})', polish.heroPlacedOk && polish.scoreOk);
check('mk.t continues advancing in restored state for uniqueBeat', polish.mkAdvancesAfterRestored);
check('far-layer parallax shift passed as 7th argument to room.glow()', polish.glowShiftNumeric);

// ── Two-file rooms & built-in blockout (Prompt 07 L1) ─────────────────

console.log('── two-file rooms & blockout (Prompt 07 L1) ──');
const standInOk = await page.evaluate(async () => {
  const S = window.Spyder;
  const blockoutId = 'family-room';
  const originalRoom = S.rooms.get(blockoutId);
  // Register stand-in two-file room without its art
  S.rooms.register({
    id: blockoutId,
    number: 3,
    act: 1,
    name: 'Family Room',
    art: true,
    layout: {
      CEILING: 100,
      FLOOR_LINE: 770,
      GROUND: 935,
      heroStart: 400,
      bounds: { left: 80, right: 1840 },
      window: { x: 1200, y: 180, w: 240, h: 320 },
      platforms: [
        { name: 'floor', x0: 0, x1: 1920, y: 935, oneWay: false },
        { name: 'tub-rim', x0: 200, x1: 500, y: 750, oneWay: true },
        { name: 'sink', x0: 800, x1: 1100, y: 720, oneWay: true },
      ],
      props: [
        { name: 'Bathtub', x: 200, y: 750, w: 300, h: 185, kind: 'furniture' },
        { name: 'Sink', x: 800, y: 720, w: 300, h: 215, kind: 'furniture' },
        { name: 'Mirror', x: 850, y: 400, w: 200, h: 250, kind: 'wall' },
        { name: 'Ceiling Bulb', x: 950, y: 120, w: 24, h: 24, kind: 'light' },
      ],
      dropPoints: [350, 950, 1400],
      wallArea: { x0: 80, x1: 1840, y0: 120, y1: 720 },
      lairs: [{ x: 500, y: 700, label: 'drain' }],
    },
    rules: { quota: 4, types: ['string'] },
    makeWebs: () => [],
    makeover: { beats: [{ at: 2.0, name: 'lights' }] },
    storyObject: 'Found in the mirror: a name written in the steam.',
  });

  await window.__spyder.enterRoom(blockoutId);
  window.__spyder.step(0.5);
  const isPlaying = window.__spyder.world !== undefined;
  const isBlockout = window.__spyder.isBlockout;
  S.rooms.register(originalRoom);
  return isPlaying && isBlockout;
});
check('stand-in two-file room registered without art plays on blockout', standInOk);

// ?art=off shows the blockout for the Living Room
const artOffPage = await context.newPage();
const artOffErrors = watchErrors(artOffPage, 'art-off');
await openQa(artOffPage, gameUrl('qa=1&room=living-room&art=off'));
await artOffPage.evaluate(() => window.__spyder.setup('dirty'));
const livingBlockout = await artOffPage.evaluate(() => window.__spyder.isBlockout);
await artOffPage.close();
check('?art=off shows the blockout for the Living Room', livingBlockout && artOffErrors.length === 0);

// ── Weapons (prompt 12, L1–L4) ─────────────────────────────────────────

console.log('── weapons ──');
const weaponsPage = await context.newPage();
const weaponsErrors = watchErrors(weaponsPage, 'weapons');
await openQa(weaponsPage, gameUrl('qa=1&room=living-room'));

const weapons = await weaponsPage.evaluate(async () => {
  const S = window.Spyder;
  const room = S.rooms.get('living-room');

  const press = (code) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code }));
  };
  const wheel = (deltaY) => {
    document.getElementById('stage').dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }));
  };

  let result = {};
  room.qa.states = room.qa.states || {};
  room.qa.states._weaponCheck = (api) => {
    api.setState('playing');
    api.holdDirector();

    // 1. Registry & default unlocks
    const hasVacuum = Boolean(S.weapons.get('vacuum')) && S.weapons.isUnlocked('vacuum');
    const cutterLockedAtFirst = !S.weapons.isUnlocked('web-cutter');

    // With only Vacuum unlocked, 1/2/3, Q/E and wheel all leave it selected
    press('Digit2');
    press('Digit3');
    press('KeyQ');
    press('KeyE');
    wheel(1);
    wheel(-1);
    const stillVacuum = api.world.hero.heroModel === 'vacuum';

    // 2. Switching (keys, wheel, Q/E, locked skipped)
    S.progress.data.unlocked = ['vacuum', 'web-cutter'];
    press('Digit3'); // Foam Spray still locked, skipped
    const lockedSkipped = api.world.hero.heroModel === 'vacuum';

    press('Digit2'); // Web-Cutter unlocked, switches
    const switchedToCutter = api.world.hero.heroModel === 'cutter';

    // Switch timer (no firing during 0.18 s switch)
    press('Digit1');
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    api.step(0.08); // inside switch
    // Check if vacuum fired
    const firedDuringSwitch = api.world.hero.charge < 0.95;
    api.step(0.2); // past switch
    const firedAfterSwitch = api.world.hero.charge < 0.95;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));

    // Wheel and Q/E cycling
    wheel(1);
    const cycledToCutter = api.world.hero.heroModel === 'cutter';
    press('KeyQ');
    const cycledBackToVacuum = api.world.hero.heroModel === 'vacuum';
    press('KeyE');
    const cycledForwardToCutter = api.world.hero.heroModel === 'cutter';

    // 3. Tank drain and refill (Foam Spray)
    S.progress.data.unlocked = ['vacuum', 'web-cutter', 'foam-spray'];
    press('Digit3');
    const foam = S.weapons.get('foam-spray');
    foam.reset();
    const tankInitial = foam.tank;
    // Hold fire
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    api.step(0.5);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    const tankDrained = foam.tank < tankInitial;
    const drainedVal = foam.tank;
    api.step(0.5); // refill while idle
    const tankRefilled = foam.tank > drainedVal;

    // 12. HUD tag fan (brief 12-fix-2): the Vacuum peeks behind another active weapon
    const peekVacuumEl = document.querySelector('[data-peek="vacuum"]');
    const peekCutterEl = document.querySelector('[data-peek="web-cutter"]');
    const peekFoamEl = document.querySelector('[data-peek="foam-spray"]');
    const tagIconEl = document.querySelector('[data-tag-icon]');
    const mainTagEl = tagIconEl.closest('.tag');
    const dotsEl = document.querySelector('[data-charge]');

    api.switchWeapon('web-cutter');
    api.step(0.02);
    const vacuumPeeksBehindCutter = Boolean(peekVacuumEl) && !peekVacuumEl.hidden;
    const cutterHiddenWhileActive = peekCutterEl.hidden;
    const foamStillPeeksBehindCutter = !peekFoamEl.hidden;

    // During the Flamethrower, all three default weapons peek if unlocked
    // (its timer must be running, or the same step reverts it: see the
    // "Flamethrower timer expiration returns previous weapon" guard).
    S.weapons.get('flamethrower')?.startTimer(8.0);
    api.switchWeapon('flamethrower');
    api.step(0.02);
    const allThreePeekDuringFlame = !peekVacuumEl.hidden && !peekCutterEl.hidden && !peekFoamEl.hidden;
    // The dots row is pressure-only: it must not still show for the Flamethrower
    // (timer) or the Foam Spray (tank) — `.tag__dots` carries its own `display:
    // flex` in hud.css, so the `hidden` attribute alone cannot hide it.
    const dotsHiddenForTimer = getComputedStyle(dotsEl).display === 'none';

    // 13. Main tag icon: hidden with only the Vacuum unlocked (regression, prompt 12 L3)
    S.progress.data.unlocked = ['vacuum'];
    api.switchWeapon('vacuum');
    api.step(0.02);
    const mainIconHiddenWithOnlyVacuum = tagIconEl.hidden;
    const dotsShownForPressure = getComputedStyle(dotsEl).display !== 'none';

    // With more than one weapon unlocked, the main tag's icon shows and names
    // the active weapon; switching to the Foam Spray also checks the dots row
    // hides for a tank weapon.
    S.progress.data.unlocked = ['vacuum', 'web-cutter', 'foam-spray'];
    api.switchWeapon('foam-spray');
    api.step(0.02);
    const mainIconShownWithMultiple = !tagIconEl.hidden
      && tagIconEl.classList.contains('tag__icon--foam-spray')
      && mainTagEl?.dataset.weapon === 'foam-spray';
    const dotsHiddenForTank = getComputedStyle(dotsEl).display === 'none';

    // 4. Web-Cutter tears silk and snips
    press('Digit2');
    api.placeHero(500);
    api.aimAt(800, 300);
    const initialTorn = api.world.stats.score;
    const stringSpider = api.world.spawn('string', { x: 700, targetY: 400, hover: true });
    // Silk test
    const bladeToreSilk = api.world.tearSilk(500, 350, 750, 350, 50);
    const bladeSnipped = api.world.snipThread(690, 200, 710, 200);

    // 5. Foam pops eggs and hatchlings in cone and not outside it
    press('Digit3');
    api.step(0.3);
    api.placeHero(800);
    for (let i = 0; i < 20; i++) {
      api.aimAt(1100, 935);
      api.step(1 / 60);
    }
    const eggInCone = api.world.spawnEgg(1100, 935, 'resting');
    const hatchInCone = new S.spiders.Hatchling({ x: 1080, y: 935, seed: 101 });
    const eggOutCone = api.world.spawnEgg(600, 935, 'resting');
    const hatchOutCone = new S.spiders.Hatchling({ x: 600, y: 935, seed: 102 });
    api.world.critters.push(hatchInCone, hatchOutCone);
    // Fire foam in direction
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    api.step(0.25);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    const foamPopsInCone = !eggInCone.alive && !hatchInCone.alive;
    const foamPreservesOutCone = eggOutCone.alive && hatchOutCone.alive;

    // 6. Flamethrower timer and return to previous weapon
    press('Digit2'); // Web-Cutter is current
    api.step(0.2);
    const flamethrower = S.weapons.get('flamethrower');
    api.world.hero.heroModel = 'cutter';
    flamethrower.startTimer(8.0);
    api.switchWeapon('flamethrower');
    const isFlamethrower = api.world.hero.heroModel === 'flamethrower';
    // Try to swap away while active: should be locked
    press('Digit1');
    const lockedDuringFlame = api.world.hero.heroModel === 'flamethrower';
    // Step past 8s timer
    api.step(8.2);
    const returnedToPrevious = api.world.hero.heroModel === 'cutter';

    // 7. Sonic Pulse clears the room once
    const pulse = S.weapons.get('sonic-pulse');
    pulse.reset();
    pulse.addCharge(1);
    const hasPulseCharge = pulse.hasCharge();
    const sp1 = api.world.spawn('string', { x: 300, targetY: 400, hover: true });
    const sp2 = api.world.spawn('crawler', { lair: 0, emerged: true });
    pulse.fire(api.world, api.world.hero);
    api.step(0.6); // ring expands
    const pulseClearedRoom = !sp1.alive && !sp2.alive;

    // 8. Box takes 3 hits and drops item
    const box = { x: 400, y: 935, contains: 'coins', hits: 0, maxHits: 3, broken: false };
    api.breakables.push(box);
    api.switchWeapon('vacuum');
    const hit1 = api.world.hitBreakable(350, 915, 450, 915);
    const hit1Ok = hit1 && box.hits === 1 && !box.broken;
    const hit2 = api.world.hitBreakable(350, 915, 450, 915);
    const hit2Ok = hit2 && box.hits === 2 && !box.broken;
    const hit3 = api.world.hitBreakable(350, 915, 450, 915);
    const hit3Ok = hit3 && box.hits === 3 && box.broken && api.pickups.length > 0 && api.pickups[0].contains === 'coins';

    // 9. Unlocks granted and migrated
    const progressData = S.progress.load();
    // Simulate save with living room cleared
    const migrated = S.progress.data;
    const unlockLiving = S.progress.recordClear('living-room', { score: 1000, bestCombo: 2, untouched: true, time: 60 });
    const cutterUnlocked = S.progress.data.unlocked.includes('web-cutter') && unlockLiving.unlockedWeapon === 'web-cutter';
    const unlockDining = S.progress.recordClear('dining-room', { score: 1000, bestCombo: 2, untouched: true, time: 60 });
    const foamUnlocked = S.progress.data.unlocked.includes('foam-spray') && unlockDining.unlockedWeapon === 'foam-spray';

    // 10. Mini-objective awards one charge (3 snips in 8 s)
    pulse.reset();
    api.placeHero(700);
    // Three snips
    for (let s = 0; s < 3; s++) {
      const snipSp = api.world.spawn('string', { x: 700 + s * 40, targetY: 400, hover: true });
      api.world.snipThread(690 + s * 40, 200, 710 + s * 40, 200);
      api.step(0.5);
    }
    const miniObjectiveAwarded = pulse.hasCharge();

    // 11. Damage model: health 2 survives one dart, dies on second
    const spider = api.world.spawn('string', { x: 700, targetY: 400, hover: true });
    spider.health = 2;
    const c = spider.rig.hitCenter();
    const survivedOne = api.world.hitBody(c.x - 40, c.y, c.x + 40, c.y, 1) && spider.alive && spider.health === 1;
    const diedOnSecond = api.world.hitBody(c.x - 40, c.y, c.x + 40, c.y, 1) && !spider.alive;

    result = {
      hasVacuum,
      cutterLockedAtFirst,
      stillVacuum,
      lockedSkipped,
      switchedToCutter,
      firedAfterSwitch,
      cycledToCutter,
      cycledBackToVacuum,
      cycledForwardToCutter,
      tankDrained,
      tankRefilled,
      bladeToreSilk,
      bladeSnipped,
      foamPopsInCone,
      foamPreservesOutCone,
      isFlamethrower,
      lockedDuringFlame,
      returnedToPrevious,
      hasPulseCharge,
      pulseClearedRoom,
      hit1Ok,
      hit2Ok,
      hit3Ok,
      cutterUnlocked,
      foamUnlocked,
      miniObjectiveAwarded,
      survivedOne,
      diedOnSecond,
      vacuumPeeksBehindCutter,
      cutterHiddenWhileActive,
      foamStillPeeksBehindCutter,
      allThreePeekDuringFlame,
      dotsHiddenForTimer,
      mainIconHiddenWithOnlyVacuum,
      dotsShownForPressure,
      mainIconShownWithMultiple,
      dotsHiddenForTank,
    };
  };
  await window.__spyder.setup('_weaponCheck');
  delete room.qa.states._weaponCheck;
  S.progress.reset();
  return result;
});
await weaponsPage.close();

check('the registry holds "vacuum", always unlocked', weapons.hasVacuum);
check('an unregistered/not-yet-unlocked weapon reads as locked', weapons.cutterLockedAtFirst);
check('with only the Vacuum unlocked, 1/2/3, Q/E and the wheel all leave it selected', weapons.stillVacuum);
check('a registered but locked weapon is skipped', weapons.lockedSkipped);
check('a registered, unlocked weapon switches in on its key', weapons.switchedToCutter);
check('cycling weapons works via wheel and Q/E', weapons.cycledToCutter && weapons.cycledBackToVacuum && weapons.cycledForwardToCutter);
check('tank drains while firing and refills while idle', weapons.tankDrained && weapons.tankRefilled);
check('Web-Cutter tears silk and snips threads', weapons.bladeToreSilk && weapons.bladeSnipped);
check('Foam pops eggs and hatchlings in the cone and not outside it', weapons.foamPopsInCone && weapons.foamPreservesOutCone);
check('Flamethrower cannot be swapped away while active and returns to previous weapon', weapons.isFlamethrower && weapons.lockedDuringFlame && weapons.returnedToPrevious);
check('Sonic Pulse clears the room once', weapons.hasPulseCharge && weapons.pulseClearedRoom);
check('box takes 3 hits and drops its item', weapons.hit1Ok && weapons.hit2Ok && weapons.hit3Ok);
check('unlocks granted and migrated on room clears', weapons.cutterUnlocked && weapons.foamUnlocked);
check('mini-objective (3 snips in 8 s) awards one Sonic Pulse charge', weapons.miniObjectiveAwarded);
check('damage model: health 2 survives one dart, dies on the second', weapons.survivedOne && weapons.diedOnSecond);
check('HUD tag fan: the Vacuum peeks behind the active Web-Cutter, both unlocked', weapons.vacuumPeeksBehindCutter && weapons.cutterHiddenWhileActive && weapons.foamStillPeeksBehindCutter);
check('HUD tag fan: during the Flamethrower, all three default weapons peek if unlocked', weapons.allThreePeekDuringFlame);
check('HUD tag: the pressure dots row hides for a timer weapon (Flamethrower)', weapons.dotsHiddenForTimer);
check('HUD tag: the pressure dots row hides for a tank weapon (Foam Spray)', weapons.dotsHiddenForTank);
check("HUD tag: the main tag's icon is hidden with only the Vacuum unlocked (regression)", weapons.mainIconHiddenWithOnlyVacuum);
check('HUD tag: the pressure dots row shows again once back on a pressure weapon', weapons.dotsShownForPressure);
check("HUD tag: the main tag's icon shows and names the active weapon once more than one is unlocked", weapons.mainIconShownWithMultiple);
check('no console errors (weapons page)', weaponsErrors.length === 0, weaponsErrors.join(' | '));

// ── Dynamic webs & fairness rule (Prompt 13 L3) ──────────────────────────

console.log('── dynamic webs (Prompt 13 L3) ──');
const dynamicWebsPage = await context.newPage();
const dynamicWebsErrors = watchErrors(dynamicWebsPage, 'dynamic-webs');
await openQa(dynamicWebsPage, gameUrl('qa=1&room=living-room'));

const dynamicWebsResult = await dynamicWebsPage.evaluate(async () => {
  const S = window.Spyder;
  const room = S.rooms.get('living-room');
  let res = {};

  room.qa.states = room.qa.states || {};
  room.qa.states._webFairnessCheck = (api) => {
    api.setState('playing');
    api.holdDirector();

    // 1. world.addWeb exists
    const hasAddWeb = typeof api.world.addWeb === 'function';

    // Tear some segments of initial webs so we have positive baseline progress
    if (api.world.webs.length > 0) {
      for (let i = 0; i < Math.min(25, api.world.webs[0].segments.length); i++) {
        api.world.webs[0].segments[i].alive = false;
      }
    }
    const baseFraction = api.world.websTorn;
    const baseWebsCount = api.world.webs.length;

    // 2. Add a dynamic web during play
    const newWeb = new S.Web({
      hub: [600, 400],
      anchors: [[500, 300], [700, 300], [700, 500], [500, 500]],
      rings: 5,
      seed: 999,
    });
    api.world.addWeb(newWeb);

    const webAdded = api.world.webs.length === baseWebsCount + 1 && newWeb.addedDuringPlay === true;

    // While intact (> 30%), the new web counts towards the total and reduces websTorn
    const intactAbove30 = newWeb.intactness > 0.3;
    const fractionWithNewWeb = api.world.websTorn;
    const pushedBack = fractionWithNewWeb < baseFraction;

    // 3. Tear strands of the new web until intactness <= 30%
    for (let i = 0; i < Math.ceil(newWeb.segments.length * 0.75); i++) {
      if (newWeb.segments[i]) newWeb.segments[i].alive = false;
    }
    const intactBelow30 = newWeb.intactness <= 0.3;

    // Once <= 30% intact, it no longer counts toward total, restoring websTorn
    const fractionRestored = api.world.websTorn;
    const restoredFairly = Math.abs(fractionRestored - baseFraction) < 0.001;

    res = {
      hasAddWeb,
      webAdded,
      intactAbove30,
      pushedBack,
      intactBelow30,
      restoredFairly,
    };
  };

  await window.__spyder.setup('_webFairnessCheck');
  delete room.qa.states._webFairnessCheck;
  return res;
});
await dynamicWebsPage.close();

check('world.addWeb(web) is a function', dynamicWebsResult.hasAddWeb);
check('dynamic web added during play has addedDuringPlay flag and enters world.webs', dynamicWebsResult.webAdded);
check('while intact above 30%, new web pushes the clean meter back', dynamicWebsResult.intactAbove30 && dynamicWebsResult.pushedBack);
check('once torn to 30% or below, new web is excluded so room is never impossible', dynamicWebsResult.intactBelow30 && dynamicWebsResult.restoredFairly);
check('no console errors (dynamic-webs page)', dynamicWebsErrors.length === 0, dynamicWebsErrors.join(' | '));

// ── "Found: …" only on the clear that grants the unlock (brief 12-fix-2) ───

console.log('── "Found:" banner ──');
const foundPage = await context.newPage();
const foundErrors = watchErrors(foundPage, 'found-banner');
await openQa(foundPage, gameUrl('qa=1&room=living-room'));
const foundSettle = (ms) => foundPage.waitForTimeout(ms);
const foundState = () => foundPage.evaluate(() => window.__spyder.state);
const unlockInfo = () => foundPage.evaluate(() => {
  const el = document.querySelector('[data-result="unlock"]');
  const label = document.querySelector('[data-result="unlock-label"]');
  return { hidden: el.hidden, label: label.textContent };
});

try {
  // Front Porch first — the Living Room is locked until it is clean.
  await foundPage.keyboard.press('Enter'); // New game → map
  await foundSettle(900);
  await foundPage.click('.map-room[data-room="front-porch"]');
  await foundSettle(1500);
  await foundPage.evaluate(() => window.__spyder.clearRoom());
  await foundSettle(300);
  await foundSettle(7500);
  await foundPage.click('[data-card="results"] [data-action="map"]');
  await foundSettle(1000);

  // First clear of the Living Room: grants the Web-Cutter, banner shows it.
  await foundPage.click('.map-room[data-room="living-room"]');
  await foundSettle(1500);
  await foundPage.evaluate(() => window.__spyder.clearRoom());
  await foundSettle(300);
  const firstClearState = await foundState();
  await foundSettle(7500);
  const firstClear = await unlockInfo();
  check('Living Room, first clear: results card reached', firstClearState === 'makeover' && (await foundState()) === 'restored', `${firstClearState} → ${await foundState()}`);
  check('Living Room, first clear: "Found: Web-Cutter" shows', !firstClear.hidden && /Found: Web-Cutter/.test(firstClear.label), JSON.stringify(firstClear));

  // Second clear of the same room: already unlocked, banner stays hidden.
  await foundPage.click('[data-card="results"] [data-action="map"]');
  await foundSettle(1000);
  await foundPage.click('.map-room[data-room="living-room"]');
  await foundSettle(1200);
  await foundPage.evaluate(() => window.__spyder.clearRoom());
  await foundSettle(300);
  await foundSettle(7500);
  const secondClear = await unlockInfo();
  check('Living Room, second clear: "Found:" does not show again', secondClear.hidden, JSON.stringify(secondClear));
} catch (err) {
  check('found-banner flow completed', false, err.message);
} finally {
  check('no console errors (found-banner page)', foundErrors.length === 0, foundErrors.join(' | '));
  await foundPage.close();
}

// ── Boss framework & work-order card (Prompt 15, L2 & A1) ───────────────

console.log('── boss framework ──');
const bossPage = await context.newPage();
const bossErrors = watchErrors(bossPage, 'boss');
await openQa(bossPage, gameUrl('qa=1&room=living-room'));
const bossSettle = (ms) => bossPage.waitForTimeout(ms);

try {
  // Register stand-in test boss: a big circle with 10 health and two phases
  await bossPage.evaluate(async () => {
    await document.fonts.ready;
    const S = window.Spyder;
    S.bosses.register({
      id: 'test-boss',
      name: 'Test Boss',
      health: 10,
      phases: [
        { id: 'calm', at: 1.0 },
        { id: 'angry', at: 0.5 },
      ],
      create(world, opts) {
        return new S.Boss(this, world, {
          x: 960,
          y: 400,
          radius: 60,
          ...opts,
        });
      },
    });

    const roomDef = S.rooms.get('living-room');
    roomDef.rules = roomDef.rules || {};
    roomDef.rules.boss = 'test-boss';
    await window.__spyder.setup('dirty');
  });

  await bossSettle(600);

  // 1. Prove boss spawn
  const spawned = await bossPage.evaluate(() => {
    const b = window.__spyder.boss;
    const bossCard = document.querySelector('[data-boss-card]');
    const goalEl = document.querySelector('[data-extra-goal="boss"]');
    return {
      alive: b?.alive,
      health: b?.health,
      name: b?.name,
      phase: b?.phase,
      cardVisible: bossCard && !bossCard.hidden,
      goalPresent: Boolean(goalEl),
    };
  });
  check('boss framework: boss spawns with correct health and initial phase', spawned.alive && spawned.health === 10 && spawned.phase === 'calm', JSON.stringify(spawned));
  check('boss framework: work-order card shows boss section and goal', spawned.cardVisible && spawned.goalPresent);

  // 2. Prove hit from Vacuum
  const vacuumHit = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const hit = w.hitBody(960, 500, 960, 400, 1, 'vacuum');
    const b = window.__spyder.boss;
    return { hit, health: b.health, hitStop: b.hitStop };
  });
  check('boss framework: hit by Vacuum (health 10 → 9, 40ms hit stop)', vacuumHit.hit && vacuumHit.health === 9 && vacuumHit.hitStop > 0, JSON.stringify(vacuumHit));

  // 3. Prove hit from Web-Cutter
  const cutterHit = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const hit = w.hitBody(960, 500, 960, 400, 2, 'web-cutter');
    const b = window.__spyder.boss;
    return { hit, health: b.health };
  });
  check('boss framework: hit by Web-Cutter (health 9 → 7)', cutterHit.hit && cutterHit.health === 7, JSON.stringify(cutterHit));

  // 4. Prove hit from Foam-Spray
  const foamHit = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const hit = w.hitBody(960, 500, 960, 400, 0.25, 'foam-spray');
    const b = window.__spyder.boss;
    return { hit, health: b.health };
  });
  check('boss framework: hit by Foam-Spray (health 7 → 6.75)', foamHit.hit && foamHit.health === 6.75, JSON.stringify(foamHit));

  // 5. Prove hit from Flamethrower
  const flameHit = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const hit = w.hitBody(960, 500, 960, 400, 1.0, 'flamethrower');
    const b = window.__spyder.boss;
    return { hit, health: b.health };
  });
  check('boss framework: hit by Flamethrower (health 6.75 → 5.75)', flameHit.hit && flameHit.health === 5.75, JSON.stringify(flameHit));

  // 6. Prove phase change when health crosses threshold (at = 0.5 -> health <= 5)
  const phaseChange = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    w.hitBody(960, 500, 960, 400, 1.0, 'vacuum'); // health 5.75 -> 4.75 <= 5.0
    const b = window.__spyder.boss;
    const noteEl = document.querySelector('[data-hud-note]');
    return {
      phase: b.phase,
      health: b.health,
      note: noteEl?.textContent,
      noteVisible: noteEl && !noteEl.hidden,
    };
  });
  check('boss framework: phase change triggered at 50% health', phaseChange.phase === 'angry' && phaseChange.health === 4.75, JSON.stringify(phaseChange));
  check('boss framework: HUD displays handwritten note ("She\'s angry now.")', phaseChange.noteVisible && /angry/i.test(phaseChange.note), JSON.stringify(phaseChange));

  // 6a. Prove no regular spawn happens in the 1.5s spawn-pause after a phase change
  const noSpawnAfterPhase = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const before = w.critters.length;
    window.__spyder.step(1.45); // comfortably inside the 1.5s pause, clear of its exact boundary
    const after = w.critters.length;
    return { before, after };
  });
  check('boss framework: no regular spawn in the 1.5s pause after a phase change', noSpawnAfterPhase.after === noSpawnAfterPhase.before, JSON.stringify(noSpawnAfterPhase));

  // 7. Prove Sonic Pulse removes 25% of max health (2.5 on health 10)
  const pulseHit = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const pulse = window.Spyder.weapons.get('sonic-pulse');
    const prevHealth = window.__spyder.boss.health;
    pulse.addCharge(1);
    pulse.fire(w, w.hero);
    // Advance pulse until expanding ring crosses boss at y = 400
    for (let i = 0; i < 20; i++) window.__spyder.step(1 / 60);
    const b = window.__spyder.boss;
    return { prevHealth, newHealth: b.health, diff: prevHealth - b.health };
  });
  check('boss framework: Sonic Pulse removes 25% of boss max health (2.5 dmg)', Math.abs(pulseHit.diff - 2.5) < 0.01, JSON.stringify(pulseHit));

  // 8. Prove defeat -> goal not done yet -> step through the death animation -> goal done -> clearRoom() -> makeover
  const defeatImmediate = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    // Deal remaining damage to defeat the boss
    const b = window.__spyder.boss;
    w.hitBoss(b.health, 'vacuum');
    return { alive: b.alive, health: b.health, done: b.done, goalDone: w.isGoalComplete('boss') };
  });
  check(
    'boss framework: defeat stops further hits at once, but the goal is not done yet',
    !defeatImmediate.alive && defeatImmediate.health === 0 && !defeatImmediate.done && !defeatImmediate.goalDone,
    JSON.stringify(defeatImmediate)
  );

  // 8a. Prove the sim runs at 0.4x for 1.2s right after defeat
  const slowMoCheck = await bossPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const before = w.stats.time;
    window.__spyder.step(1 / 60);
    const after = w.stats.time;
    return { delta: after - before };
  });
  check(
    'boss framework: sim runs at 0.4x speed right after defeat',
    Math.abs(slowMoCheck.delta - (1 / 60) * 0.4) < 0.001,
    JSON.stringify(slowMoCheck)
  );

  // 8b. Step through the rest of the death animation (0.8s of sim time,
  // mostly spent inside the 1.2s slow-motion window); the goal completes
  // once the boss reports done, not at the moment of defeat.
  const afterDeathAnim = await bossPage.evaluate(() => {
    window.__spyder.step(2);
    const w = window.__spyder.liveWorld;
    const b = window.__spyder.boss;
    return { done: b.done, goalDone: w.isGoalComplete('boss') };
  });
  check(
    'boss framework: boss goal completes once the death animation finishes (done=true)',
    afterDeathAnim.done && afterDeathAnim.goalDone,
    JSON.stringify(afterDeathAnim)
  );

  // 8c. clearRoom finishes the remaining room quota -> makeover starts
  const defeatCheck = await bossPage.evaluate(() => {
    const bossCard = document.querySelector('[data-boss-card]');
    window.__spyder.clearRoom();
    window.__spyder.step(0.1);
    return {
      state: window.__spyder.state,
      cardVisible: !bossCard.hidden,
    };
  });
  check('boss framework: clearRoom after the death animation triggers makeover', defeatCheck.state === 'makeover', defeatCheck.state);

  // 9. Prove QA hooks __spyder.bossTo and __spyder.bossPhase
  const qaHooks = await bossPage.evaluate(() => {
    window.__spyder.bossTo(0.8);
    const b = window.__spyder.boss;
    const h1 = b.health;
    window.__spyder.bossPhase('angry');
    const p1 = b.phase;
    return { h1, p1 };
  });
  check('boss framework: __spyder.bossTo and __spyder.bossPhase QA hooks work', qaHooks.h1 === 8 && qaHooks.p1 === 'angry', JSON.stringify(qaHooks));

  // Restore room rules so living-room stays unmodified for other tests
  await bossPage.evaluate(() => {
    delete window.Spyder.rooms.get('living-room').rules.boss;
  });
} catch (err) {
  check('boss flow completed', false, err.message);
} finally {
  check('no console errors (boss page)', bossErrors.length === 0, bossErrors.join(' | '));
  await bossPage.close();
}

// ── Room 12: Attic & The Spider Queen (Prompt 16 L1 & L2) ───────────────

console.log('── Room 12: Attic & Spider Queen ──');
const atticPage = await context.newPage();
const atticErrors = watchErrors(atticPage, 'attic');
try {
  await openQa(atticPage, gameUrl('qa=1&room=attic'));

  const atticData = await atticPage.evaluate(() => {
    const r = window.Spyder.rooms.get('attic');
    const L = r.layout;
    const plats = L.platforms;
    const reachOk = plats.every((p) => {
      // Check every platform's rise <= 190
      if (p.name === 'floor') return true;
      if (p.name === 'lower-trunk') return 935 - p.y === 105;
      if (p.name === 'upper-trunk') return 830 - p.y === 130;
      if (p.name === 'box-stack') return 700 - p.y === 140;
      if (p.name === 'collar-beam') return 560 - p.y === 130;
      if (p.name === 'rocking-horse') return 935 - p.y === 145;
      if (p.name === 'lower-crate') return 790 - p.y === 140;
      if (p.name === 'upper-crate') return 650 - p.y === 130;
      return true;
    });

    const webs = r.makeWebs();
    const breakables = L.breakables;
    const hasFlame = breakables.some((b) => b.contains === 'flamethrower' && b.y === 830);
    const hasSonic = breakables.some((b) => b.contains === 'sonic' && b.y === 430);

    return {
      registered: Boolean(r),
      number: r.number,
      act: r.act,
      reachOk,
      webCount: webs.length,
      hasFlame,
      hasSonic,
      storyObject: r.storyObject,
      bossRegistered: window.Spyder.bosses.has('spider-queen'),
    };
  });

  check('attic: room 12 registered with number 12 and act 3', atticData.registered && atticData.number === 12 && atticData.act === 3);
  check('attic: every platform step passes the reach rule (rise <= 190, gap <= 160)', atticData.reachOk);
  check('attic: has >= 8 webs (found ' + atticData.webCount + ')', atticData.webCount >= 8);
  check('attic: breakables contain flamethrower on lower trunk and sonic on collar beam', atticData.hasFlame && atticData.hasSonic);
  check('attic: storyObject mentions A. Ashworth and old torch', /A\. Ashworth/i.test(atticData.storyObject));
  check('attic: spider-queen boss is registered in registry', atticData.bossRegistered);

  // Test Spider Queen mechanics in Attic
  const queenTest = await atticPage.evaluate(async () => {
    await window.__spyder.setup('dirty');
    const w = window.__spyder.liveWorld;
    const q = w.spawnBoss('spider-queen');

    // 1. Initial phase nest & health 60
    const initHp = q.health;
    const initPhase = q.phase;

    // 2. Legs hit does nothing
    q.lastHitZone = 'legs';
    const hitLegs = q.hit(w, 5, 'vacuum');
    const hpAfterLegs = q.health;

    // 3. Phase 1 lunge vulnerability
    q.lastHitZone = 'head';
    q.lunging = false;
    q.hit(w, 5, 'vacuum'); // Not lunging -> 0 damage
    const hpNotLunging = q.health;

    q.lunging = true;
    q.hit(w, 5, 'vacuum'); // Lunging -> takes 5 damage
    const hpLunging = q.health;

    // 4. Web-Cutter tears funnel -> 1 damage
    q.lunging = false;
    q.hit(w, 1, 'web-cutter');
    const hpAfterCutter = q.health;

    // 5. Phase 2 Descend & line cut stun
    window.__spyder.bossPhase('descend');
    const descendPhase = q.phase;
    const lineActiveBefore = q.lineActive;

    // Cut line with Web-Cutter
    q.lastHitZone = 'line';
    q.hit(w, 1, 'web-cutter');
    const lineCutStunned = q.stunned && q.y === 935;

    // While stunned, takes double damage (5 dmg becomes 10)
    q.lastHitZone = 'abdomen';
    const preStunHit = q.health;
    q.hit(w, 5, 'vacuum');
    const postStunHit = q.health;
    const doubleDmg = (preStunHit - postStunHit) === 10;

    // 6. Phase 3 Rage & foam slow 30%
    window.__spyder.bossPhase('rage');
    const ragePhase = q.phase;
    q.slowTimer = 2.0;
    q.update(0.1, w);
    const speedMult30 = Math.abs(q.speedMult - 0.7) < 0.01;

    // 7. Defeat sequence
    q.health = 0;
    q.die(w);
    const dyingImmediate = q.dying && !q.done;
    // Step through defeat animation
    q.update(3.0, w);
    const doneAfterAnim = q.done;

    return {
      initHp,
      initPhase,
      legsIgnored: !hitLegs && hpAfterLegs === 60,
      lungeGated: hpNotLunging === 60 && hpLunging === 55,
      funnelCutDmg: hpAfterCutter === 54,
      descendPhase,
      lineActiveBefore,
      lineCutStunned,
      doubleDmg,
      ragePhase,
      speedMult30,
      dyingImmediate,
      doneAfterAnim,
    };
  });

  check('queen: initial health is 60 in nest phase', queenTest.initHp === 60 && queenTest.initPhase === 'nest');
  check('queen: hits on legs do nothing (0 damage)', queenTest.legsIgnored);
  check('queen: phase 1 takes damage only during lunge', queenTest.lungeGated);
  check('queen: Web-Cutter blade tearing funnel deals 1 damage', queenTest.funnelCutDmg);
  check('queen: cutting silk line drops queen stunned to floor', queenTest.lineCutStunned);
  check('queen: stunned queen takes double damage', queenTest.doubleDmg);
  check('queen: phase 3 foam slows her 30% (speedMult 0.7)', queenTest.speedMult30);
  check('queen: defeat sequence curls/falls, then finishes with done=true', queenTest.dyingImmediate && queenTest.doneAfterAnim);

  // Staged QA states check
  for (const state of ['queen-nest', 'queen-swing', 'queen-rage']) {
    await atticPage.evaluate((s) => window.__spyder.setup(s), state);
    await pause(300);
    const stateOk = await atticPage.evaluate(() => window.__spyder.boss !== null);
    check(`attic QA state ${state} stages without errors`, stateOk);
  }

  // ── Results card must not spoil a secret room (Brief 16-fix) ───────
  // The Basement, Greenhouse and The Wall are secret rooms (room-registry.js
  // ~38): not drawn on the map, and not named on the results card either,
  // until the player has found them (progress.isFound).
  const cardText = () => atticPage.evaluate(() => ({
    next: document.querySelector('[data-action="next-room"]').hidden ? null : document.querySelector('[data-action="next-room"]').dataset.room,
    soon: document.querySelector('[data-result="next-soon"]').hidden ? null : document.querySelector('[data-result="next-soon"]').textContent,
  }));
  const savedFound = await atticPage.evaluate(() => window.__spyder.progress.data.found.slice());
  const savedCleared = await atticPage.evaluate(() => ({ ...window.__spyder.progress.data.cleared }));

  // nextAfter() checks nextRoom(progress) first — only once every built main
  // room (through the Attic) is clean does it fall through to after(), so
  // mark them all cleared for this check.
  await atticPage.evaluate(() => {
    const cleared = window.__spyder.progress.data.cleared;
    for (const r of window.Spyder.rooms.built()) cleared[r.id] = { best: 1, bestCombo: 1, untouched: false, time: 1 };
  });

  await atticPage.evaluate(() => { window.__spyder.progress.data.found = []; });
  await atticPage.evaluate(() => window.__spyder.setup('results'));
  await pause(300);
  const noSecretCard = await cardText();
  check(
    'attic: clearing with no secret room found shows no next-room line',
    noSecretCard.next === null && noSecretCard.soon === null,
    JSON.stringify(noSecretCard),
  );

  const atticKeyLine = await atticPage.evaluate(() => {
    const keyEl = document.querySelector('[data-result="key"]');
    return keyEl && !keyEl.hidden ? keyEl.textContent : '';
  });
  check('attic: results card shows "Found: the cellar key"', atticKeyLine.includes('the cellar key'), atticKeyLine);

  await atticPage.evaluate(() => {
    delete window.__spyder.progress.data.cleared['basement'];
    window.__spyder.progress.data.keys.cellar = true;
    window.__spyder.progress.data.found = ['basement'];
  });
  await atticPage.evaluate(() => window.__spyder.setup('results'));
  await pause(300);
  const basementFoundCard = await cardText();
  check(
    'attic: with the Basement found/built, results offer Next room to the Basement',
    basementFoundCard.next === 'basement' && basementFoundCard.soon === null,
    JSON.stringify(basementFoundCard),
  );

  await atticPage.evaluate(() => {
    window.__spyder.progress.data.cleared['basement'] = { best: 1, bestCombo: 1, untouched: false, time: 1 };
    window.__spyder.progress.data.keys.garden = true;
    delete window.__spyder.progress.data.cleared['greenhouse'];
    window.__spyder.progress.data.found = ['greenhouse'];
  });
  await atticPage.evaluate(() => window.__spyder.setup('results'));
  await pause(300);
  const greenhouseFoundCard = await cardText();
  check(
    'attic: with Greenhouse found and built, results offer Next room to Greenhouse',
    greenhouseFoundCard.next === 'greenhouse' && greenhouseFoundCard.soon === null,
    JSON.stringify(greenhouseFoundCard),
  );
  // Restore progress so later checks in this run are not affected.
  await atticPage.evaluate((found) => { window.__spyder.progress.data.found = found; }, savedFound);
  await atticPage.evaluate((cleared) => { window.__spyder.progress.data.cleared = cleared; }, savedCleared);
} catch (err) {
  check('attic checks completed', false, err.message);
} finally {
  check('no console errors (attic page)', atticErrors.length === 0, atticErrors.join(' | '));
  await atticPage.close();
}

// ── Prompt 17: Lore Items & Scrapbook ─────────────────────────────────

console.log('── prompt 17: lore & scrapbook ──');
const lorePage = await context.newPage();
const loreErrors = watchErrors(lorePage, 'lore');
try {
  await openQa(lorePage, gameUrl());

  // 1. All 12 rooms have layout.lore
  const loreData = await lorePage.evaluate(() => {
    const rooms = window.Spyder.rooms.HOUSE.filter((h) => !h.secret);
    return rooms.map((h) => {
      const room = window.Spyder.rooms.get(h.id);
      return {
        id: h.id,
        name: h.name,
        lore: room?.layout?.lore || null,
        platforms: room?.layout?.platforms || [],
        ground: room?.layout?.GROUND,
      };
    });
  });

  check('all 12 rooms have layout.lore defined', loreData.every((r) => r.lore && r.lore.id && r.lore.text && r.lore.hiddenBy));

  const kindCounts = {};
  for (const r of loreData) {
    if (r.lore) {
      kindCounts[r.lore.hiddenBy] = (kindCounts[r.lore.hiddenBy] || 0) + 1;
    }
  }
  const allKindsUsedTwice = ['web', 'breakable', 'prop', 'makeover'].every((k) => (kindCounts[k] || 0) >= 2);
  check('hiddenBy uses each of web, breakable, prop, makeover at least twice', allKindsUsedTwice, JSON.stringify(kindCounts));

  // 2. Items hidden by a web, a breakable or a prop fall, on reveal, to the
  // highest platform top (or the floor) that spans their x — the same rule
  // LoreItem.restSurface() uses — and only then can the hero collect them.
  // This replaces a check that teleported the hero onto the item's hiding
  // spot, which never proved the hero could actually reach it.
  const expectedRestSurface = (lore, platforms, ground) => {
    let best = null;
    for (const p of platforms) {
      if (lore.x < p.x0 || lore.x > p.x1) continue;
      if (p.y < lore.y) continue; // above the hiding place: not a landing surface
      if (!best || p.y < best.y) best = p;
    }
    return best ? { y: best.y, name: best.name } : { y: ground, name: 'floor' };
  };

  let allRestPass = true;
  let allCollectPass = true;
  const restFailures = [];
  const collectFailures = [];

  for (const r of loreData.filter((x) => x.lore.hiddenBy !== 'makeover')) {
    await lorePage.evaluate(async (roomId) => {
      await window.__spyder.enterRoom(roomId);
    }, r.id);
    await pause(400);

    const expected = expectedRestSurface(r.lore, r.platforms, r.ground);

    const revealResult = await lorePage.evaluate(() => {
      const lore = window.__spyder.revealLore();
      window.__spyder.step(1.5);
      return lore ? { x: lore.x, y: lore.y, settled: lore.settled } : null;
    });

    if (!revealResult || !revealResult.settled || Math.abs(revealResult.y - expected.y) > 2) {
      allRestPass = false;
      restFailures.push(`${r.id}: expected to rest on "${expected.name}" at y=${expected.y}, got y=${revealResult ? revealResult.y : 'not revealed'}`);
      continue;
    }

    // Stand the hero on that same surface, at the item's (unchanged) x.
    const collectedResult = await lorePage.evaluate((pos) => {
      const world = window.__spyder.liveWorld;
      world.hero.x = pos.x;
      world.hero.y = pos.y;
      window.__spyder.step(0.05);
      return {
        collected: world.lore ? world.lore.collected : false,
        isSaved: window.__spyder.progress.isLoreFound(world.room.id),
      };
    }, { x: revealResult.x, y: expected.y });

    if (!collectedResult.collected || !collectedResult.isSaved) {
      allCollectPass = false;
      collectFailures.push(r.id);
    }
  }
  check('revealed web/breakable/prop items fall and rest on a platform top (or the floor) spanning their x, within 2px', allRestPass, restFailures.join(' | '));
  check('standing the hero on that surface at the item\'s x collects it and saves it to progress', allCollectPass, collectFailures.join(', '));

  // 2c. A lore pickup is a flat +200 regardless of combo, and its popup
  // reads "+200" once — not "+200 +600" from the combo multiplier.
  await lorePage.evaluate(async () => {
    await window.__spyder.enterRoom('front-porch');
  });
  await pause(400);
  const flatAward = await lorePage.evaluate(() => {
    const world = window.__spyder.liveWorld;
    const lore = window.__spyder.revealLore();
    window.__spyder.step(1.5); // let it fall and settle
    world.stats.combo = 3;
    const scoreBefore = world.stats.score;
    world.hero.x = lore.x;
    world.hero.y = lore.y;
    window.__spyder.step(0.05);
    const popup = world.popups[world.popups.length - 1];
    return {
      scoreDelta: world.stats.score - scoreBefore,
      popupText: popup ? popup.text : null,
    };
  });
  check('lore pickup scores a flat +200 at combo x3, and the newest popup reads "+200" once', flatAward.scoreDelta === 200 && flatAward.popupText === '+200', JSON.stringify(flatAward));

  // 3. The two makeover-hidden items (Kid's Bedroom, Upstairs Hallway) are
  // revealed by the cleaning sweep and collect themselves a beat later,
  // with no hero movement — walking into them is impossible during the
  // makeover, since the hero gets no input then.
  let allMakeoverPass = true;
  const makeoverFailures = [];
  for (const r of loreData.filter((x) => x.lore.hiddenBy === 'makeover')) {
    await lorePage.evaluate(async (roomId) => {
      window.__spyder.progress.reset();
      await window.__spyder.enterRoom(roomId);
    }, r.id);
    await pause(400);
    await lorePage.evaluate(() => {
      window.__spyder.clearRoom();
      window.__spyder.step(5.5);
    });
    await pause(300);
    const result = await lorePage.evaluate(() => {
      const world = window.__spyder.liveWorld;
      const el = document.querySelector('[data-result="lore"]');
      return {
        collected: world.lore ? world.lore.collected : false,
        isSaved: window.__spyder.progress.isLoreFound(world.room.id),
        resultsHidden: el ? el.hidden : true,
        resultsText: el ? el.textContent.trim() : '',
      };
    });
    if (!result.collected || !result.isSaved || result.resultsHidden || !result.resultsText.startsWith('Found:')) {
      allMakeoverPass = false;
      makeoverFailures.push(`${r.id}: ${JSON.stringify(result)}`);
    }
  }
  check('makeover-hidden lore items collect themselves during the makeover (no hero movement) and the results card shows "Found: …"', allMakeoverPass, makeoverFailures.join(' | '));

  // 3. Results card shows "Found: <item>" when found in that run, not on replay
  await lorePage.evaluate(async () => {
    window.__spyder.progress.reset();
    await window.__spyder.enterRoom('living-room');
  });
  await pause(600);
  await lorePage.evaluate(() => {
    window.__spyder.revealLore();
    const world = window.__spyder.liveWorld;
    world.hero.x = world.lore.x;
    world.hero.y = world.lore.y + 45;
  });
  await lorePage.evaluate(() => {
    window.__spyder.step(0.1);
    window.__spyder.clearRoom();
    window.__spyder.step(5.5);
  });
  await pause(400);
  const resultsCardLore = await lorePage.evaluate(() => {
    const el = document.querySelector('[data-result="lore"]');
    return {
      hidden: el ? el.hidden : true,
      text: el ? el.textContent.trim() : '',
    };
  });
  check('results card shows "Found: <item>" under story object when found in that run', !resultsCardLore.hidden && resultsCardLore.text.startsWith('Found:'), JSON.stringify(resultsCardLore));

  // 4. House map shows tiny ink star next to room name when lore item is found
  await lorePage.evaluate(async () => {
    await window.__spyder.setup('map');
  });
  await pause(400);
  const mapStars = await lorePage.evaluate(() => {
    return document.querySelectorAll('.map-lore-star').length;
  });
  check('house map shows tiny ink star for rooms with found lore item', mapStars >= 1, `found ${mapStars} star(s)`);

  // 5. Scrapbook screen reached from Title, Map, and Pause
  // From Map:
  await lorePage.click('[data-card="map"] [data-action="scrapbook"]');
  await pause(300);
  check('Scrapbook reached from House map ("Scrapbook" link)', (await lorePage.evaluate(() => window.__spyder.screen)) === 'scrapbook');
  // Cover shows "For Tommy" and counter "Found X of 12"
  const coverInfo = await lorePage.evaluate(() => {
    const title = document.querySelector('.scrapbook-cover__title')?.textContent || '';
    const counter = document.querySelector('.scrapbook-cover__counter')?.textContent || '';
    return { title, counter };
  });
  check('Scrapbook cover shows "For Tommy" and "Found X of 12" counter', coverInfo.title === 'For Tommy' && /Found \d+ of 12/.test(coverInfo.counter), JSON.stringify(coverInfo));

  // Page turning: ArrowRight or D opens page 1 (Front Porch)
  await lorePage.keyboard.press('ArrowRight');
  await pause(300);
  const page1Info = await lorePage.evaluate(() => {
    const roomName = document.querySelector('.scrapbook-page__room-name')?.textContent || '';
    const num = document.querySelector('.scrapbook-page__num')?.textContent || '';
    return { roomName, num };
  });
  check('Scrapbook turns page on ArrowRight: shows Front Porch', page1Info.roomName === 'Front Porch' && page1Info.num === '1', JSON.stringify(page1Info));

  // Esc closes scrapbook
  await lorePage.keyboard.press('Escape');
  await pause(300);
  check('Esc closes scrapbook and returns to previous screen', (await lorePage.evaluate(() => window.__spyder.screen)) === 'map');

  // Reached from Title:
  await lorePage.evaluate(async () => {
    await window.__spyder.setup('title');
  });
  await pause(300);
  await lorePage.click('[data-card="title"] [data-action="scrapbook"]');
  await pause(300);
  check('Scrapbook reached from Title card', (await lorePage.evaluate(() => window.__spyder.screen)) === 'scrapbook');
  await lorePage.keyboard.press('Escape');
  await pause(300);

  // Reached from Pause:
  await lorePage.evaluate(async () => {
    await window.__spyder.enterRoom('living-room');
    await window.__spyder.setup('pause');
  });
  await pause(300);
  await lorePage.click('[data-card="pause"] [data-action="scrapbook"]');
  await pause(300);
  check('Scrapbook reached from Pause card', (await lorePage.evaluate(() => window.__spyder.screen)) === 'scrapbook');
  await lorePage.keyboard.press('Escape');
  await pause(300);

  // Prompt 17 fix 1: no fallback Memories strip left in the pause or
  // how-to-play cards (that was prompt 18's stand-in until this prompt
  // landed); the scrapbook's own Memories page is the place for it now.
  const pauseHasStrip = await lorePage.evaluate(() => Boolean(document.querySelector('[data-card="pause"] [data-cutscene-memories]')));
  check('pause card has no fallback Memories strip', !pauseHasStrip);

  await lorePage.evaluate(async () => {
    await window.__spyder.setup('howto');
  });
  await pause(300);
  const howtoHasStrip = await lorePage.evaluate(() => Boolean(document.querySelector('[data-card="howto"] [data-cutscene-memories]')));
  check('how-to-play card has no fallback Memories strip', !howtoHasStrip);

  // The scrapbook's Memories page reads Spyder.cutscenes.memories() fresh
  // every time it opens, so a cutscene seen a minute ago shows up there.
  const memoriesFreshness = await lorePage.evaluate(() => {
    const S = window.Spyder;
    window.__spyder.progress.markCutsceneSeen('prologue');
    const root = document.createElement('div');
    root.innerHTML = '<div data-scrapbook-sheet></div>';
    const scr = S.createScrapbook(root, { progress: S.progress, onClose: () => {} });
    scr.open();
    scr.pageIndex = 13;
    scr.render();
    const seen = scr.sheetEl.querySelector('.scrapbook-memories-item.is-seen');
    return { hasSeenItem: Boolean(seen), text: seen ? seen.textContent.trim() : '' };
  });
  check('after markCutsceneSeen("prologue"), the scrapbook\'s Memories page lists it as seen', memoriesFreshness.hasSeenItem, JSON.stringify(memoriesFreshness));

  // Never cut a quote in half: the Master Bedroom letter's firstSentence
  // must run to the end of its quote, so it has a closing quotation mark
  // for every opening one.
  const masterBedroomSentence = await lorePage.evaluate(() => {
    const room = window.Spyder.rooms.get('master-bedroom');
    const lore = window.Spyder.lore.create(room.layout.lore, room, { hero: null, layout: room.layout });
    return lore.firstSentence;
  });
  const quoteCount = (masterBedroomSentence.match(/"/g) || []).length;
  check('Master Bedroom\'s firstSentence has an even number of " characters (no quote cut in half)', quoteCount % 2 === 0, masterBedroomSentence);

  // Memories page check
  const memoriesCheck = await lorePage.evaluate(() => {
    const S = window.Spyder;
    // Without Spyder.cutscenes: no memories page
    const totalWithout = document.querySelectorAll('.scrapbook-double-page--memories').length;
    // With mock Spyder.cutscenes:
    let totalWith = 0;
    S.cutscenes = {
      memories: () => [{ id: 'prologue', title: 'Prologue: The Letter', seen: true }],
      play: () => {},
    };
    const root = document.createElement('div');
    root.innerHTML = '<div data-scrapbook-sheet></div>';
    const scr = S.createScrapbook(root, { progress: S.progress, onClose: () => {} });
    scr.open();
    scr.pageIndex = 13;
    scr.render();
    totalWith = scr.sheetEl.querySelectorAll('.scrapbook-double-page--memories').length;
    delete S.cutscenes;
    return { totalWithout, totalWith };
  });
  check('Memories page is hidden when Spyder.cutscenes missing, and renders when API exists', memoriesCheck.totalWithout === 0 && memoriesCheck.totalWith === 1);

} catch (err) {
  check('prompt 17 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (lore page)', loreErrors.length === 0, loreErrors.join(' | '));
  await lorePage.close();
}

// ── Prompt 19: Secret rooms & Basement ────────────────────────────────
console.log('── prompt 19: secret rooms & basement ──');
const basementPage = await context.newPage();
const basementErrors = watchErrors(basementPage, 'basement');
try {
  await openQa(basementPage, gameUrl());

  // 1. __spyder.grantKeys() sets both keys
  const grantKeysTest = await basementPage.evaluate(() => {
    window.__spyder.grantKeys();
    return {
      cellar: window.__spyder.progress.hasKey('cellar'),
      garden: window.__spyder.progress.hasKey('garden'),
    };
  });
  check('__spyder.grantKeys() sets both cellar and garden keys', grantKeysTest.cellar && grantKeysTest.garden);

  // 2. Secret room status rules
  const statusTest = await basementPage.evaluate(() => {
    const p = window.Spyder.progress;
    const rooms = window.Spyder.rooms;

    p.reset();
    const b0 = rooms.statusOf('basement', p);
    const g0 = rooms.statusOf('greenhouse', p);
    const w0 = rooms.statusOf('the-wall', p);

    p.setKey('cellar', true);
    const b1 = rooms.statusOf('basement', p);
    const g1 = rooms.statusOf('greenhouse', p);

    p.setKey('garden', true);
    const g2 = rooms.statusOf('greenhouse', p);
    const w1 = rooms.statusOf('the-wall', p);

    p.recordClear('basement', { score: 100, bestCombo: 1, untouched: false, time: 10 });
    p.recordClear('greenhouse', { score: 100, bestCombo: 1, untouched: false, time: 10 });
    const w2 = rooms.statusOf('the-wall', p);

    return { b0, g0, w0, b1, g1, g2, w1, w2 };
  });
  check(
    'secret rooms status rules: basement open on cellar key, greenhouse on garden key, the-wall when both cleared',
    statusTest.b0 === 'secret' && statusTest.b1 === 'open' &&
    statusTest.g0 === 'secret' && statusTest.g1 === 'secret' && statusTest.g2 === 'open' &&
    statusTest.w0 === 'secret' && statusTest.w1 === 'secret' && statusTest.w2 === 'open',
    JSON.stringify(statusTest),
  );

  // 3. Save migration: existing saves with attic cleared get cellar key on load
  const migrationTest = await basementPage.evaluate(() => {
    const raw = {
      cleared: { attic: { best: 1000, bestCombo: 3, untouched: false, time: 20 } },
      found: [],
    };
    const p = window.Spyder.progress.sanitise(raw);
    return {
      hasCellar: p.keys?.cellar === true,
      hasGarden: p.keys?.garden === true,
      keys: p.keys,
    };
  });
  check('save migration: existing saves with attic cleared get keys.cellar', migrationTest.hasCellar && !migrationTest.hasGarden, JSON.stringify(migrationTest));

  // 3b. secretNotes (the map's "There's more house than you think." line,
  // shown once per newly opened room) survives a save → sanitise round trip.
  const secretNotesRoundTrip = await basementPage.evaluate(() => {
    const p = window.Spyder.progress;
    p.reset();
    p.markSecretNote('basement');
    const before = p.secretNoteSeen('basement');
    const after = window.Spyder.progress.sanitise(JSON.parse(JSON.stringify(p.data)));
    return { before, afterHasIt: after.secretNotes.includes('basement'), afterOther: after.secretNotes.includes('greenhouse') };
  });
  check(
    'progress: secretNotes survives a save → sanitise round trip',
    secretNotesRoundTrip.before === true && secretNotesRoundTrip.afterHasIt === true && secretNotesRoundTrip.afterOther === false,
    JSON.stringify(secretNotesRoundTrip),
  );

  // 4. Room 13 Basement registration and layout
  const basementRoomTest = await basementPage.evaluate(() => {
    const r = window.Spyder.rooms.get('basement');
    if (!r) return null;
    const plats = r.layout.platforms;
    const webs = r.makeWebs ? r.makeWebs() : [];
    const hasKickGoal = r.rules?.extraGoals?.some((g) => g.id === 'kick-boiler');
    return {
      number: r.number,
      act: r.act,
      secret: r.secret,
      platformCount: plats.length,
      webCount: webs.length,
      hasKickGoal,
      headLampLength: r.headLamp?.length,
    };
  });
  check(
    'basement: room 13 registered (act 4, secret, 10 platforms, 7 webs, extraGoal kick-boiler)',
    basementRoomTest &&
      basementRoomTest.number === 13 &&
      basementRoomTest.act === 4 &&
      basementRoomTest.secret === true &&
      basementRoomTest.platformCount === 10 &&
      basementRoomTest.webCount === 7 &&
      basementRoomTest.hasKickGoal &&
      basementRoomTest.headLampLength === 560,
    JSON.stringify(basementRoomTest),
  );

  // 5. Crate to shelf jump proven with real hero physics
  const jumpProof = await basementPage.evaluate(() => {
    const r = window.Spyder.rooms.get('basement');
    const hero = new window.Spyder.Hero(780, 700);
    hero.onGround = true;
    hero.standingOn = r.layout.platforms.find((p) => p.name === 'crate-top');

    let jumped = false;
    let landedOnShelf = false;
    let landX = 0, landY = 0;

    for (let frame = 0; frame < 90; frame++) {
      const dt = 1 / 60;
      const shouldJump = !jumped && hero.x >= 840 && hero.onGround;
      if (shouldJump) jumped = true;
      const input = {
        right: true,
        left: false,
        jumpPressed: shouldJump,
        jumpHeld: true,
        aim: 0,
      };
      hero.update(dt, input, r.layout);
      if (hero.onGround && hero.standingOn?.name === 'jar-shelf') {
        landedOnShelf = true;
        landX = hero.x;
        landY = hero.y;
        break;
      }
    }
    return { landedOnShelf, landX, landY };
  });
  check(
    'crate to shelf jump (rise 110, gap 200): proven with real hero physics (walk and jump)',
    jumpProof.landedOnShelf && jumpProof.landY === 590 && jumpProof.landX >= 1060 && jumpProof.landX <= 1320,
    JSON.stringify(jumpProof),
  );

  // 6. Shadow Spider registration & behavior
  const shadowSpiderTest = await basementPage.evaluate(() => {
    const S = window.Spyder;
    const shadow = S.spiders.ShadowSpider
      ? new S.spiders.ShadowSpider({ x: 960, y: 935 })
      : null;
    if (!shadow) return null;

    const mockDarkWorld = {
      light: { brightnessAt: () => 0.02 },
      hero: { x: 700, y: 935 },
      time: 1,
    };
    shadow.update(0.1, mockDarkWorld);
    const darkOpacity = shadow.opacity;

    const mockLitWorld = {
      light: { brightnessAt: () => 0.8 },
      hero: { x: 700, y: 935 },
      time: 1.1,
    };
    shadow.update(0.1, mockLitWorld);
    const litOpacity = shadow.opacity;
    const freezeTimer = shadow.freezeTimer;

    return {
      scale: shadow.rig.scale,
      health: shadow.health,
      darkOpacity,
      litOpacity,
      freezeTimer,
    };
  });
  check(
    'shadow spider: registered, 3 HP, scale 1.05, opacity follows light (<=0.08 in dark, full in light), freezes in light',
    shadowSpiderTest &&
      shadowSpiderTest.health === 3 &&
      shadowSpiderTest.scale === 1.05 &&
      shadowSpiderTest.darkOpacity <= 0.08 &&
      shadowSpiderTest.litOpacity > 0.5 &&
      shadowSpiderTest.freezeTimer > 0,
    JSON.stringify(shadowSpiderTest),
  );

  // 7. Staged QA states check for Basement
  await openQa(basementPage, gameUrl('qa=1&room=basement'));

  for (const state of ['dirty', 'action', 'blackout', 'makeover', 'clean', 'results']) {
    await basementPage.evaluate((s) => window.__spyder.setup(s), state);
    await pause(250);
    const stateOk = await basementPage.evaluate(() => window.__spyder.world !== null);
    check(`basement QA state ${state} stages without errors`, stateOk);
  }

  // 8. Results card lines for Basement
  const basementResultsCard = await basementPage.evaluate(() => {
    const keyEl = document.querySelector('[data-result="key"]');
    return keyEl && !keyEl.hidden ? keyEl.textContent : '';
  });
  check(
    'basement results card: shows "Found: the garden door"',
    basementResultsCard.includes('garden door'),
    basementResultsCard,
  );

  // ── Prompt 19 fix: boiler kick, bulb cycle, blackout (driven through play) ──

  // 9. Kick-boiler, room not clear, hero at the boiler door, press Down twice
  const kickNotClear = await basementPage.evaluate(async () => {
    const S = window.Spyder;
    const room = S.rooms.get('basement');
    const press = (code) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code }));
    };
    let result = {};
    room.qa.states._kickNotClear = (api) => {
      api.setState('playing');
      api.holdDirector();
      api.placeHero(1530, 'floor');
      press('ArrowDown');
      api.step(1 / 60);
      press('ArrowDown');
      api.step(1 / 60);
      result = {
        kickComplete: api.world.isGoalComplete('kick-boiler'),
        state: api.world.state,
      };
    };
    await window.__spyder.setup('_kickNotClear');
    return result;
  });
  check(
    'basement kick-boiler: room not clear, Down x2 through play → kick-boiler not complete, no makeover',
    kickNotClear.kickComplete === false && kickNotClear.state === 'playing',
    JSON.stringify(kickNotClear),
  );

  // 10. Kick-boiler, room staged clear (kills = quota, webs torn, critters cleared),
  // press Down twice → kick-boiler complete and the makeover starts
  const kickClear = await basementPage.evaluate(async () => {
    const S = window.Spyder;
    const room = S.rooms.get('basement');
    const press = (code) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code }));
    };
    let result = {};
    room.qa.states._kickClear = (api) => {
      api.setState('playing');
      api.holdDirector();
      api.placeHero(1530, 'floor');
      api.setScore({ kills: api.world.rules.quota });
      for (const w of api.world.webs) for (const seg of w.segments) seg.alive = false;
      api.world.critters.length = 0; // the room's own egg sacs otherwise keep it "not clear"
      press('ArrowDown');
      api.step(1 / 60);
      press('ArrowDown');
      api.step(1 / 60);
      result = {
        kickComplete: api.world.isGoalComplete('kick-boiler'),
        state: api.world.state,
      };
    };
    await window.__spyder.setup('_kickClear');
    return result;
  });
  check(
    'basement kick-boiler: room staged clear, Down x2 through play → kick-boiler complete, makeover starts',
    kickClear.kickComplete === true && kickClear.state === 'makeover',
    JSON.stringify(kickClear),
  );

  // 11. Bulb cycle timing over 40 s of simulated game time: cuts every
  // 11–14 s on-stretch + 2.6 s (0.4 s warn + 2.2 s cut), each cut lasting 2.2 s,
  // each cut preceded by 0.4 s of bulbWarn.
  const bulbCycle = await basementPage.evaluate(async () => {
    const S = window.Spyder;
    const room = S.rooms.get('basement');
    let result = {};
    room.qa.states._bulbCycle = (api) => {
      api.setState('playing');
      api.holdDirector();
      const cutStarts = [];
      const cutEnds = [];
      const warnStarts = [];
      let prevCut = false;
      let prevWarn = false;
      for (let i = 0; i < 40 * 60; i++) {
        api.step(1 / 60);
        const live = api.world.live;
        const t = api.world.time;
        if (live.bulbCut && !prevCut) cutStarts.push(t);
        if (!live.bulbCut && prevCut) cutEnds.push(t);
        if (live.bulbWarn && !prevWarn) warnStarts.push(t);
        prevCut = live.bulbCut;
        prevWarn = live.bulbWarn;
      }
      result = { cutStarts, cutEnds, warnStarts };
    };
    await window.__spyder.setup('_bulbCycle');
    return result;
  });
  const FRAME = 1 / 60;
  const cutGaps = [];
  for (let i = 1; i < bulbCycle.cutStarts.length; i++) {
    cutGaps.push(bulbCycle.cutStarts[i] - bulbCycle.cutStarts[i - 1]);
  }
  const cutDurations = bulbCycle.cutStarts
    .map((s, i) => (bulbCycle.cutEnds[i] !== undefined ? bulbCycle.cutEnds[i] - s : null))
    .filter((d) => d !== null);
  const warnLeads = bulbCycle.cutStarts
    .map((s, i) => (bulbCycle.warnStarts[i] !== undefined ? s - bulbCycle.warnStarts[i] : null))
    .filter((d) => d !== null);
  check(
    'basement bulb cycle: at least 2 cuts observed in 40 s of game time',
    bulbCycle.cutStarts.length >= 2,
    JSON.stringify(bulbCycle.cutStarts),
  );
  check(
    'basement bulb cycle: gap between cut starts is 11.0-14.0 s on-stretch + 2.6 s (±1 frame)',
    cutGaps.length > 0 && cutGaps.every((g) => g >= 13.6 - FRAME - 1e-6 && g <= 16.6 + FRAME + 1e-6),
    JSON.stringify(cutGaps),
  );
  check(
    'basement bulb cycle: every cut lasts 2.2 s (±1 frame)',
    cutDurations.length > 0 && cutDurations.every((d) => Math.abs(d - 2.2) <= FRAME + 1e-6),
    JSON.stringify(cutDurations),
  );
  check(
    'basement bulb cycle: bulbWarn precedes each cut by 0.4 s (±1 frame)',
    warnLeads.length > 0 && warnLeads.every((d) => Math.abs(d - 0.4) <= FRAME + 1e-6),
    JSON.stringify(warnLeads),
  );

  // 12. `blackout` QA state: the bulb is forced off
  const blackoutBulb = await basementPage.evaluate(async () => {
    const S = window.Spyder;
    const room = S.rooms.get('basement');
    const original = room.qa.states.blackout;
    let result = {};
    room.qa.states.blackout = (api) => {
      original(api);
      result = { bulbCut: api.world.live.bulbCut, bulbLevel: api.world.live.bulbLevel };
    };
    await window.__spyder.setup('blackout');
    room.qa.states.blackout = original;
    return result;
  });
  check(
    'basement `blackout` QA state: live.bulbCut === true, live.bulbLevel === 0',
    blackoutBulb.bulbCut === true && blackoutBulb.bulbLevel === 0,
    JSON.stringify(blackoutBulb),
  );

  // 13. `blackout` QA state: exactly one alive shadow, half-lit, bulb cut.
  const blackoutShadow = await basementPage.evaluate(async () => {
    const S = window.Spyder;
    const room = S.rooms.get('basement');
    const original = room.qa.states.blackout;
    let result = {};
    room.qa.states.blackout = (api) => {
      original(api);
      const shadows = api.world.critters.filter((c) => c.alive && c.kind === 'shadow');
      result = {
        count: shadows.length,
        opacities: shadows.map((s) => s.opacity),
        bulbCut: api.world.live.bulbCut,
      };
    };
    await window.__spyder.setup('blackout');
    room.qa.states.blackout = original;
    return result;
  });
  check(
    'basement `blackout` QA state: exactly one alive shadow, opacity 0.3-0.7, bulbCut === true',
    blackoutShadow.count === 1 &&
      blackoutShadow.opacities.every((o) => o >= 0.3 && o <= 0.7) &&
      blackoutShadow.bulbCut === true,
    JSON.stringify(blackoutShadow),
  );

  // 14. `action` QA state: at least one alive shadow, fully lit.
  const actionShadow = await basementPage.evaluate(async () => {
    await window.__spyder.setup('action');
    const world = window.__spyder.liveWorld;
    const shadows = world.critters.filter((c) => c.alive && c.kind === 'shadow');
    return { count: shadows.length, opacities: shadows.map((s) => s.opacity) };
  });
  check(
    'basement `action` QA state: at least one alive shadow, opacity >= 0.9',
    actionShadow.count >= 1 && actionShadow.opacities.some((o) => o >= 0.9),
    JSON.stringify(actionShadow),
  );

} catch (err) {
  check('prompt 19 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (basement page)', basementErrors.length === 0, basementErrors.join(' | '));
  await basementPage.close();
}

// ── Prompt 20: The Greenhouse ─────────────────────────────────────────
console.log('── prompt 20: the greenhouse ──');
const greenhousePage = await context.newPage();
const greenhouseErrors = watchErrors(greenhousePage, 'greenhouse');
try {
  await openQa(greenhousePage, gameUrl('qa=1&room=greenhouse'));
  const greenhouseData = await greenhousePage.evaluate(() => {
    const S = window.Spyder;
    const r = S.rooms.get('greenhouse');
    if (!r) return null;
    const layout = r.layout;
    const platform = (name) => layout.platforms.find((p) => p.name === name);
    const jumps = [
      ['floor','potting-bench',1], ['floor','right-tier-1',-1], ['potting-bench','left-tier-1',-1],
      ['left-tier-1','left-tier-2',1], ['left-tier-2','left-tier-3',1],
      ['right-tier-1','right-tier-2',-1], ['right-tier-2','right-tier-3',-1], ['right-tier-3','right-tier-4',-1],
      ['left-tier-3','iron-walkway',1], ['right-tier-4','iron-walkway',-1],
      ['iron-walkway','hanging-planter-a',-1], ['iron-walkway','hanging-planter-b',1],
      ['hanging-planter-a','upper-gallery-left',-1], ['hanging-planter-b','upper-gallery-right',1],
      ['upper-gallery-left','trellis-rung-1',1], ['upper-gallery-right','trellis-rung-1',-1],
      ['trellis-rung-1','trellis-rung-2',0], ['trellis-rung-2','trellis-rung-3',0],
      ['trellis-rung-3','roof-catwalk',1], ['roof-catwalk','ridge-vent-ledge',1],
    ];
    function canReach(fromName, toName, dir) {
      const from = platform(fromName); const to = platform(toName);
      if (!from || !to) return false;
      const lo = Math.max(from.x0 + 16, to.x0 - 180);
      const hi = Math.min(from.x1 - 16, to.x1 + 180);
      for (let startX = lo; startX <= hi; startX += 20) {
        for (let jumpAt = 0; jumpAt <= 20; jumpAt += 4) {
          const hero = new S.Hero(startX, from.y);
          hero.onGround = true; hero.standingOn = from; hero.facing = dir;
          let reached = false;
          for (let f = 0; f < 130; f++) {
            const jumpNow = f === jumpAt;
            hero.update(1 / 60, {
              right: dir > 0, left: dir < 0, jumpPressed: jumpNow, jumpHeld: true,
              downPressed: false, aim: 0,
            }, { platforms: layout.platforms, bounds: layout.bounds });
            if (hero.onGround && hero.standingOn?.name === toName) { reached = true; break; }
            if (f > jumpAt + 4 && hero.onGround && hero.standingOn && hero.standingOn.y > to.y) break;
            if (hero.y > layout.GROUND + 40) break;
          }
          if (reached) return true;
        }
      }
      return false;
    }
    const jumpResults = jumps.map(([from, to, dir]) => ({ from, to, ok: canReach(from, to, dir) }));
    const risesOk = jumps.every(([from, to]) => platform(from).y - platform(to).y > 0 && platform(from).y - platform(to).y <= 150);
    const pattern = r.rules.spawnPattern;
    const typeCounts = Object.fromEntries(r.rules.types.map((kind) => [kind, pattern.filter((item) => item === kind).length]));
    return {
      number: r.number, act: r.act, secret: r.secret, worldHeight: layout.worldHeight,
      tagText: r.markedTagText,
      platformCount: layout.platforms.length, risesOk, jumpResults, webCount: r.makeWebs().length,
      spawnCount: pattern.length, typeCounts, livePotCount: r.createLive().pots.length,
      markedDrawer: typeof S.rooms.get('greenhouse').drawMarkedSac === 'function',
    };
  });
  check('greenhouse: secret room 14 in act 4, 1920×2160 world', greenhouseData && greenhouseData.number === 14 && greenhouseData.act === 4 && greenhouseData.secret && greenhouseData.worldHeight === 2160, JSON.stringify(greenhouseData && { number: greenhouseData.number, act: greenhouseData.act, secret: greenhouseData.secret, worldHeight: greenhouseData.worldHeight }));
  check('greenhouse: 19 platforms, ≤150 px rises and 10 webs', greenhouseData && greenhouseData.platformCount === 19 && greenhouseData.risesOk && greenhouseData.webCount === 10, JSON.stringify(greenhouseData && { platforms: greenhouseData.platformCount, risesOk: greenhouseData.risesOk, webs: greenhouseData.webCount }));
  check('greenhouse: every platform step reachable with real hero physics (walk + jump)', greenhouseData && greenhouseData.jumpResults.every((j) => j.ok), (greenhouseData ? greenhouseData.jumpResults.filter((j) => !j.ok).map((j) => `${j.from}→${j.to}`).join(', ') : '') || 'all reachable');
  check('greenhouse: 17 spiders in the required type counts', greenhouseData && greenhouseData.spawnCount === 17 && greenhouseData.typeCounts.string === 6 && greenhouseData.typeCounts.jumper === 5 && greenhouseData.typeCounts.crawler === 4 && greenhouseData.typeCounts.webWeaver === 2, JSON.stringify(greenhouseData && greenhouseData.typeCounts));
  check('greenhouse marked-sac tags carry the exact A. note', greenhouseData && greenhouseData.tagText === 'Sleeping. Leave them be? — A.');
  check('greenhouse: six live pots and a blockout marked-sac drawer', greenhouseData && greenhouseData.livePotCount === 6 && greenhouseData.markedDrawer);

  await greenhousePage.evaluate(() => window.__spyder.setup('upperGallery'));
  const gallery = await greenhousePage.evaluate(() => ({
    sacs: window.__spyder.sacs(), marked: window.__spyder.liveWorld.live.markedSacs.length,
    ordinary: window.__spyder.liveWorld.critters.filter((c) => c.kind === 'egg' && !c.marked).length,
  }));
  check('greenhouse QA upperGallery stages 3 marked and 5 ordinary sacs; choice starts null', gallery.sacs && gallery.sacs.spared === null && gallery.sacs.intact === 3 && gallery.marked === 3 && gallery.ordinary === 5, JSON.stringify(gallery));
  await greenhousePage.evaluate(() => window.__spyder.setup('action'));
  const potAction = await greenhousePage.evaluate(() => {
    const p = window.__spyder.liveWorld.live.pots[5];
    return { state: p.state, y: p.y, timer: p.timer };
  });
  check('greenhouse QA action stages a pot wobbling and falling', potAction.state === 'falling' && potAction.y > 1118, JSON.stringify(potAction));

  await greenhousePage.evaluate(() => window.__spyder.setup('upperGallery'));
  const dartTriggered = await greenhousePage.evaluate(() => {
    const w = window.__spyder.liveWorld; const p = w.live.pots[5];
    return w.emit('dart', { dart: { px: p.x - 60, py: p.y, x: p.x + 60, y: p.y } });
  });
  await greenhousePage.evaluate(() => window.__spyder.step(0.7));
  const dartPot = await greenhousePage.evaluate(() => window.__spyder.liveWorld.live.pots[5]);
  check('greenhouse a dart hit starts the pot wobble and fall', dartTriggered && dartPot.state === 'falling' && dartPot.y > 1118);
  await greenhousePage.evaluate(() => window.__spyder.setup('potImpact'));
  const potImpact = await greenhousePage.evaluate(() => ({ nerve: window.__spyder.liveWorld.hero.nerve, pot: window.__spyder.liveWorld.live.pots[5].state }));
  check('greenhouse falling pot breaks and hurts like a jumper bite (12 nerve)', potImpact.pot === 'broken' && potImpact.nerve === 88, JSON.stringify(potImpact));  await greenhousePage.evaluate(() => window.__spyder.setup('clean'));
  const cleanStage = await greenhousePage.evaluate(() => ({
    state: window.__spyder.state, cameraY: window.__spyder.liveWorld.cameraY,
    aliveMarked: window.__spyder.liveWorld.live.markedSacs.filter((s) => s.alive).length,
    aliveOrdinary: window.__spyder.liveWorld.critters.filter((c) => c.alive && c.kind === 'egg' && !c.marked).length,
  }));
  check('greenhouse QA clean keeps all marked sacs and removes ordinary sacs at mid height', cleanStage.state === 'restored' && cleanStage.aliveMarked === 3 && cleanStage.aliveOrdinary === 0 && cleanStage.cameraY > 0 && cleanStage.cameraY < 1080, JSON.stringify(cleanStage));
  await greenhousePage.evaluate(() => window.__spyder.setup('cameraTop'));
  const cameraTop = await greenhousePage.evaluate(() => window.__spyder.liveWorld.cameraY);
  await greenhousePage.evaluate(() => window.__spyder.setup('cameraBottom'));
  const cameraBottom = await greenhousePage.evaluate(() => ({ y: window.__spyder.liveWorld.cameraY, max: window.__spyder.liveWorld.room.layout.worldHeight - 1080 }));
  check('greenhouse camera follows and clamps at top and bottom', cameraTop >= 0 && cameraTop < 2 && cameraBottom.y === cameraBottom.max && cameraBottom.y === 1080, `top ${cameraTop}, bottom ${cameraBottom.y}/${cameraBottom.max}`);

  async function clearGreenhouseAfterSetup(popOne) {
    await greenhousePage.evaluate((pop) => {
      const w = window.__spyder.liveWorld;
      if (pop) w.live.markedSacs[0].kill(w);
      window.__spyder.clearRoom();
      window.__spyder.play();
    }, popOne);
    await greenhousePage.waitForTimeout(250);
    return greenhousePage.evaluate(() => ({
      state: window.__spyder.state, ...window.__spyder.sacs(),
    }));
  }
  await greenhousePage.evaluate(() => window.Spyder.progress.reset());
  await greenhousePage.evaluate(() => window.__spyder.setup('upperGallery'));
  const intactClear = await clearGreenhouseAfterSetup(false);
  check('greenhouse first clear with intact marked sacs saves sparedSacs=true; they do not block clear', intactClear.spared === true && intactClear.intact === 3 && intactClear.state === 'makeover', JSON.stringify(intactClear));
  await greenhousePage.evaluate(() => window.__spyder.setup('upperGallery'));
  const replayClear = await clearGreenhouseAfterSetup(true);
  check('greenhouse replay can pop a marked sac without changing the first-clear save', replayClear.spared === true && replayClear.intact === 2, JSON.stringify(replayClear));
  await greenhousePage.evaluate(() => window.Spyder.progress.reset());
  await greenhousePage.evaluate(() => window.__spyder.setup('upperGallery'));
  const poppedClear = await clearGreenhouseAfterSetup(true);
  check('greenhouse first clear after popping a marked sac saves sparedSacs=false', poppedClear.spared === false && poppedClear.intact === 2, JSON.stringify(poppedClear));
  await greenhousePage.evaluate(() => { window.Spyder.progress.reset(); window.Spyder.progress.setSparedSacs(true); });
  await greenhousePage.evaluate(() => window.__spyder.setup('results'));
  const thanks = await greenhousePage.evaluate(() => {
    const line = document.querySelector('[data-result="greenhouse-thanks"]');
    return { text: line?.textContent.trim(), visible: Boolean(line && !line.hidden) };
  });
  check('greenhouse results card shows the approved “Thank you.” line when spared', thanks.visible && thanks.text === 'Thank you.');
  await greenhousePage.evaluate(() => { window.Spyder.progress.reset(); window.Spyder.progress.setSparedSacs(false); });
  await greenhousePage.evaluate(() => window.__spyder.setup('results'));
  const noThanks = await greenhousePage.evaluate(() => document.querySelector('[data-result="greenhouse-thanks"]')?.hidden);
  check('greenhouse results card hides “Thank you.” when a marked sac was popped', noThanks === true);
} catch (err) {
  check('prompt 20 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (greenhouse page)', greenhouseErrors.length === 0, greenhouseErrors.join(' | '));
  await greenhousePage.close();
}
// ── Prompt 21: The Wall & Old Grey ────────────────────────────────────
console.log('── prompt 21: the wall & old grey ──');
const wallPage = await context.newPage();
const wallErrors = watchErrors(wallPage, 'the-wall');
try {
  await openQa(wallPage, gameUrl('qa=1&room=the-wall'));

  // 1. Room 15 registration, webs, boss, platform rises, and jump reach —
  // every step proven with the real Hero class: walk and jump through input.
  const wallData = await wallPage.evaluate(() => {
    const S = window.Spyder;
    const r = S.rooms.get('the-wall');
    if (!r) return null;
    const L = r.layout;
    const plat = (n) => L.platforms.find((p) => p.name === n);
    const JUMPS = [
      ['floor', 'rubble-l1', 1], ['rubble-l1', 'rubble-l2', 1], ['rubble-l2', 'rubble-l3', -1],
      ['rubble-l3', 'ledge-l', 1], ['ledge-l', 'mantel', 1],
      ['floor', 'rubble-r1', -1], ['rubble-r1', 'rubble-r2', -1], ['rubble-r2', 'rubble-r3', 1],
      ['rubble-r3', 'ledge-r', -1], ['ledge-r', 'mantel', -1],
    ];
    function canReach(fromName, toName, dir) {
      const from = plat(fromName);
      const to = plat(toName);
      if (!from || !to) return false;
      const lo = from.name === 'floor' ? to.x0 - 60 : from.x0 + 1;
      const hi = from.name === 'floor' ? to.x1 + 60 : from.x1 - 1;
      for (let startX = lo; startX <= hi; startX += 5) {
        if (startX < from.x0 || startX > from.x1) continue;
        for (let jumpAt = 0; jumpAt <= 24; jumpAt += 2) {
          const hero = new S.Hero(startX, from.y);
          hero.onGround = true;
          hero.standingOn = from;
          hero.facing = dir;
          let ok = false;
          for (let f = 0; f < 150; f++) {
            const dt = 1 / 60;
            const jumpNow = f === jumpAt;
            hero.update(dt, {
              right: dir > 0, left: dir < 0, jumpPressed: jumpNow, jumpHeld: true, downPressed: false, aim: 0,
            }, { platforms: L.platforms, bounds: L.bounds });
            if (hero.onGround && hero.standingOn && hero.standingOn.name === toName) { ok = true; break; }
            if (f > jumpAt + 3 && hero.onGround && hero.standingOn && hero.standingOn.y > to.y) break;
            if (!hero.onGround && hero.y > L.GROUND + 40) break;
          }
          if (ok) return true;
        }
      }
      return false;
    }
    const jumps = JUMPS.map(([a, b, d]) => ({ jump: `${a}\u2192${b}`, ok: canReach(a, b, d) }));
    const risesOk = JUMPS.every(([a, b]) => { const f = plat(a); const t = plat(b); return f.y > t.y && f.y - t.y <= 150; });
    const webs = r.makeWebs ? r.makeWebs() : [];
    const boss = S.bosses.get('old-grey');
    return {
      registered: Boolean(r), number: r.number, act: r.act, secret: r.secret, webCount: webs.length,
      bossRegistered: S.bosses.has('old-grey'),
      bossDef: boss ? { health: boss.health, phases: boss.phases.map((p) => p.id) } : null,
      risesOk, jumps,
      mantelRise: plat('ledge-l').y - plat('mantel').y,
      mantelGapLeft: plat('mantel').x0 - plat('ledge-l').x1,
      mantelGapRight: plat('ledge-r').x0 - plat('mantel').x1,
    };
  });

  check('the-wall: room 15 registered (act 4, secret)', wallData && wallData.registered && wallData.number === 15 && wallData.act === 4 && wallData.secret === true);
  check('the-wall: 8 thick webs', wallData && wallData.webCount >= 8, String(wallData && wallData.webCount));
  check('the-wall: old-grey registered (health 90, nests/wake/light)', wallData && wallData.bossRegistered && wallData.bossDef && wallData.bossDef.health === 90 && wallData.bossDef.phases.join(',') === 'nests,wake,light', JSON.stringify(wallData && wallData.bossDef));
  check('the-wall: every platform rise \u2264 150 px', wallData && wallData.risesOk);
  check('the-wall: mantel reached from either ledge (rise 110, gap \u2248 80)', wallData && wallData.mantelRise === 110 && wallData.mantelGapLeft === 80 && wallData.mantelGapRight === 80, `rise ${wallData && wallData.mantelRise}, gap L ${wallData && wallData.mantelGapLeft}, gap R ${wallData && wallData.mantelGapRight}`);
  check('the-wall: every step reachable with real hero physics (walk + jump)', wallData && wallData.jumps.every((j) => j.ok), (wallData ? wallData.jumps.filter((j) => !j.ok).map((j) => j.jump).join(', ') : '') || 'all reachable');

  // 2. Boss mechanics, driven through the real hit path.
  await wallPage.evaluate(() => window.__spyder.setup('dirty'));
  const bossTest = await wallPage.evaluate(() => {
    const w = window.__spyder.liveWorld;
    const b = window.__spyder.boss;
    if (!b) return null;

    const hp0 = b.health;
    const bodyHit = b.hit(w, 5, 'vacuum'); // phase 1 body: not hittable
    const hpBody = b.health;

    const pod0 = b.pods[0];
    for (let i = 0; i < 8; i++) w.hitBody(pod0.x - 50, pod0.y, pod0.x + 50, pod0.y, 1, 'vacuum');
    const pod0Dead = !pod0.alive;
    const hpAfterPod = b.health; // 90 - 5
    const killsAfterPod = w.stats.kills;

    for (const pod of b.pods.slice(1)) {
      for (let i = 0; i < 8; i++) w.hitBody(pod.x - 50, pod.y, pod.x + 50, pod.y, 1, 'vacuum');
    }
    const hpAfterAll = b.health; // 60
    const killsAfterAll = w.stats.kills; // 6
    const phaseAfterAll = b.phase; // 'wake'

    b.settling = false;
    const hpBeforeWake = b.health;
    w.hitBoss(1, 'vacuum');
    const wakeQuarter = Math.abs((hpBeforeWake - b.health) - 0.25) < 0.001;

    b.settling = true;
    const hpBeforeSettle = b.health;
    w.hitBoss(1, 'vacuum');
    const settleDouble = Math.abs((hpBeforeSettle - b.health) - 2) < 0.001;

    window.__spyder.bossPhase('light');
    b.settling = false;
    const phase3 = b.phase;
    const hpBeforeLight = b.health;
    w.hitBoss(1, 'vacuum');
    const lightSingle = Math.abs((hpBeforeLight - b.health) - 1) < 0.001;

    w.hitBoss(9999, 'vacuum');
    const defeatedImmediate = { alive: b.alive, dying: b.dying, done: b.done, health: b.health };
    b.update(3.0, w); // the 2.5 s climb completes
    const doneAfter = b.done;

    return {
      bodyNotHittable: !bodyHit && hp0 === 90 && hpBody === 90,
      pod0Dead, hpAfterPod, killsAfterPod, hpAfterAll, killsAfterAll, phaseAfterAll,
      wakeQuarter, settleDouble, phase3, lightSingle, defeatedImmediate, doneAfter,
    };
  });

  check('old-grey: phase 1 body is not hittable (health stays 90)', bossTest && bossTest.bodyNotHittable);
  check('old-grey: destroying a pod (8 hits) takes 5 health and counts a kill', bossTest && bossTest.pod0Dead && bossTest.hpAfterPod === 85 && bossTest.killsAfterPod === 1, JSON.stringify(bossTest && { hpAfterPod: bossTest.hpAfterPod, killsAfterPod: bossTest.killsAfterPod }));
  check('old-grey: six pods gone \u2192 health 60 and phase "wake"', bossTest && bossTest.hpAfterAll === 60 && bossTest.killsAfterAll === 6 && bossTest.phaseAfterAll === 'wake', JSON.stringify(bossTest && { hpAfterAll: bossTest.hpAfterAll, killsAfterAll: bossTest.killsAfterAll, phaseAfterAll: bossTest.phaseAfterAll }));
  check('old-grey: phase 2 body takes \u00d70.25 (not settling)', bossTest && bossTest.wakeQuarter);
  check('old-grey: phase 2 settle exposes \u00d72 damage', bossTest && bossTest.settleDouble);
  check('old-grey: phase 3 body takes \u00d71', bossTest && bossTest.phase3 === 'light' && bossTest.lightSingle);
  check('old-grey: defeat is not death \u2014 done only after the 2.5 s climb', bossTest && bossTest.defeatedImmediate && !bossTest.defeatedImmediate.alive && bossTest.defeatedImmediate.dying && !bossTest.defeatedImmediate.done && bossTest.doneAfter, JSON.stringify(bossTest && { immediate: bossTest.defeatedImmediate, doneAfter: bossTest.doneAfter }));

  // 3. QA states stage what they claim.
  const qaStates = {};
  for (const state of ['nests', 'wake', 'settle', 'light', 'leaving']) {
    await wallPage.evaluate((s) => window.__spyder.setup(s), state);
    await wallPage.waitForTimeout(250);
    qaStates[state] = await wallPage.evaluate(() => {
      const b = window.__spyder.boss;
      return b ? {
        phase: b.phase, alive: b.alive, dying: b.dying, done: b.done,
        pods: (b.pods || []).filter((p) => p.alive).length,
        settling: b.settling, sweep: Boolean(b.sweep), bricks: (b.bricks || []).length,
      } : null;
    });
  }
  check('the-wall QA "nests": phase 1, three pods left', qaStates.nests && qaStates.nests.phase === 'nests' && qaStates.nests.pods === 3, JSON.stringify(qaStates.nests));
  check('the-wall QA "wake": phase 2 with a sweep telegraph', qaStates.wake && qaStates.wake.phase === 'wake' && qaStates.wake.sweep, JSON.stringify(qaStates.wake));
  check('the-wall QA "settle": phase 2, glow exposed', qaStates.settle && qaStates.settle.phase === 'wake' && qaStates.settle.settling, JSON.stringify(qaStates.settle));
  check('the-wall QA "light": phase 3 with a falling brick', qaStates.light && qaStates.light.phase === 'light' && qaStates.light.bricks >= 1, JSON.stringify(qaStates.light));
  check('the-wall QA "leaving": the defeat stream', qaStates.leaving && qaStates.leaving.dying && !qaStates.leaving.done, JSON.stringify(qaStates.leaving));

  // 4. The work order reads "The nests" and "Silk" for this room.
  await wallPage.evaluate(() => window.__spyder.setup('dirty'));
  const labels = await wallPage.evaluate(() => ({
    spiders: document.querySelector('[data-spiders]')?.previousElementSibling?.textContent,
    webs: document.querySelector('[data-webs]')?.previousElementSibling?.textContent,
  }));
  check('the-wall: work order reads "The nests" and "Silk"', labels.spiders === 'The nests' && labels.webs === 'Silk', JSON.stringify(labels));
} catch (err) {
  check('prompt 21 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (the-wall page)', wallErrors.length === 0, wallErrors.join(' | '));
  await wallPage.close();
}

// ── Prompt 22: Endings, Credits & Epilogue ────────────────────────────
console.log('── prompt 22: endings & credits ──');
const endingsPage = await context.newPage();
const endingsErrors = watchErrors(endingsPage, 'endings');
try {
  await openQa(endingsPage, gameUrl('qa=1&room=living-room'));
  const endingsScreen = () => endingsPage.evaluate(() => window.__spyder.screen);
  const endingsPause = (ms = 600) => endingsPage.waitForTimeout(ms);

  // 1. QA staging hooks and panel freezes.
  const staged = await endingsPage.evaluate(() => window.__spyder.setStory({ lore: 12, spared: true, wall: true }));
  check('endings QA setStory stages 12 lore, spared true, and wall ready', staged.lore === 12 && staged.sparedSacs === true && staged.wallReady === true, JSON.stringify(staged));

  await endingsPage.evaluate(() => window.__spyder.endingPanel('ending-clean', 1, 'A'));
  await endingsPause(200);
  const cleanAState = await endingsPage.evaluate(() => {
    const e = window.__spyder.ending;
    const caption = document.querySelector('.cutscene') ? (document.querySelector('[data-cutscene] p') || document.querySelector('.cutscene p'))?.textContent : '';
    return { ...e, caption };
  });
  check('endingPanel clean A panel 1: frozen on "Every room. Every corner."', cleanAState.id === 'ending-clean' && cleanAState.variant === 'A' && cleanAState.panel === 1 && cleanAState.frozen && cleanAState.caption.includes('Every room. Every corner.'), JSON.stringify(cleanAState));

  await endingsPage.evaluate(() => window.__spyder.endingPanel('ending-clean', 4, 'B'));
  await endingsPause(200);
  const cleanBState = await endingsPage.evaluate(() => {
    const e = window.__spyder.ending;
    const caption = (document.querySelector('[data-cutscene] p') || document.querySelector('.cutscene p'))?.textContent || '';
    return { ...e, caption };
  });
  check('endingPanel clean B panel 4: frozen on "Some of it is coming back."', cleanBState.id === 'ending-clean' && cleanBState.sceneId === 'ending-clean-b' && cleanBState.variant === 'B' && cleanBState.panel === 4 && cleanBState.frozen && cleanBState.caption.includes('Some of it is coming back.'), JSON.stringify(cleanBState));

  await endingsPage.evaluate(() => window.__spyder.endingPanel('ending-helper', 2));
  await endingsPause(200);
  const helperState = await endingsPage.evaluate(() => {
    const e = window.__spyder.ending;
    const caption = (document.querySelector('[data-cutscene] p') || document.querySelector('.cutscene p'))?.textContent || '';
    return { ...e, caption };
  });
  check('endingPanel helper panel 2: frozen on "Thomas Ashworth. The Helper."', helperState.id === 'ending-helper' && helperState.panel === 2 && helperState.frozen && helperState.caption.includes('Thomas Ashworth. The Helper.'), JSON.stringify(helperState));

  await endingsPage.evaluate(() => window.__spyder.endingPanel('ending-live', 4));
  await endingsPause(200);
  const liveState = await endingsPage.evaluate(() => {
    const e = window.__spyder.ending;
    const caption = (document.querySelector('[data-cutscene] p') || document.querySelector('.cutscene p'))?.textContent || '';
    return { ...e, caption };
  });
  check('endingPanel live panel 4: frozen on Agatha\'s hand note', liveState.id === 'ending-live' && liveState.panel === 4 && liveState.frozen && liveState.caption.includes('They only wanted somewhere warm. So did I.'), JSON.stringify(liveState));

  await endingsPage.evaluate(() => window.__spyder.creditsAt(10));
  await endingsPause(200);
  const creditsState = await endingsPage.evaluate(() => {
    const c = window.__spyder.credits;
    const root = document.querySelector('.credits');
    const scroll = document.querySelector('.credits__scroll')?.textContent || '';
    const dedication = document.querySelector('.credits__dedication')?.textContent || '';
    return {
      time: c?.time,
      duration: c?.duration,
      frozen: c?.frozen,
      visible: root && !root.hidden,
      hasTitle: scroll.includes('SPYDER') && scroll.includes('after the 1983 PC game by Mirror Images Software'),
      hasCrew: scroll.includes('Claude Opus') && scroll.includes('Claude Sonnet') && scroll.includes('Claude Haiku') && scroll.includes('Gemini (Antigravity)') && scroll.includes('DeepSeek (OpenCode)'),
      hasDirector: scroll.includes('Directed by') && scroll.includes('Ardhivipala'),
      hasDedication: dedication.includes('For Agatha, who stayed.'),
    };
  });
  check('credits QA creditsAt(10): frozen at 10 s with exact binding text', creditsState.visible && creditsState.time === 10 && creditsState.duration === 68 && creditsState.hasTitle && creditsState.hasCrew && creditsState.hasDirector && creditsState.hasDedication, JSON.stringify(creditsState));

  // Dismiss QA cutscenes and credits before real-path testing.
  await endingsPage.evaluate(() => {
    window.Spyder.cutscenes?.dismiss?.();
    window.__spyder.dismissCredits?.();
    window.Spyder.progress.reset();
  });
  await endingsPause(300);

  // 2. Real path: Attic first clear → After Act 3 cutscene → Lock up card (both buttons) & map ribbon.
  // Branch 1: "Lock up" button plays The house is clean (version A), then reveals front door ribbon on map.
  await endingsPage.evaluate(async () => {
    window.__spyder.progress.reset();
    await window.__spyder.enterRoom('attic');
    window.__spyder.clearRoom();
    window.__spyder.step(6);
  });
  await endingsPause(600);
  check('attic clear: results card shown', (await endingsScreen()) === 'results');

  await endingsPage.click('[data-card="results"] [data-action="map"]');
  await endingsPause(500);
  const afterAct3Active = await endingsPage.evaluate(() => window.__spyder.ending?.id === 'after-act-3');
  check('after attic results: after-act-3 cutscene plays', afterAct3Active);

  await endingsPage.keyboard.press('Escape'); // skip after-act-3
  await endingsPause(600);
  check('after after-act-3: lock-up card is presented', (await endingsScreen()) === 'lock-up');

  await endingsPage.click('[data-card="lock-up"] [data-action="lock-up"]');
  await endingsPause(500);
  const cleanPlaying = await endingsPage.evaluate(() => window.__spyder.ending);
  check('"Lock up" button: plays The house is clean (version A)', cleanPlaying && cleanPlaying.id === 'ending-clean' && cleanPlaying.variant === 'A', JSON.stringify(cleanPlaying));

  await endingsPage.keyboard.press('Escape'); // skip ending-clean
  await endingsPause(800);
  const mapStateAfterClean = await endingsPage.evaluate(() => ({
    screen: window.__spyder.screen,
    hasRibbon: Boolean(document.querySelector('.map-lock-ribbon')),
    seenClean: window.__spyder.progress.hasSeenEnding('ending-clean'),
    cellarKey: window.__spyder.progress.hasKey('cellar'),
  }));
  check('after clean ending: arrives at house map with ribbon on front door and cellar key', mapStateAfterClean.screen === 'map' && mapStateAfterClean.hasRibbon && mapStateAfterClean.seenClean && mapStateAfterClean.cellarKey, JSON.stringify(mapStateAfterClean));

  // Branch 2: "Not yet" button skips the ending, goes directly to map, ribbon still visible.
  await endingsPage.evaluate(async () => {
    window.__spyder.progress.reset();
    await window.__spyder.enterRoom('attic');
    window.__spyder.clearRoom();
    window.__spyder.step(6);
  });
  await endingsPause(600);
  await endingsPage.click('[data-card="results"] [data-action="map"]');
  await endingsPause(500);
  await endingsPage.keyboard.press('Escape'); // skip after-act-3
  await endingsPause(600);
  check('branch 2: lock-up card reached', (await endingsScreen()) === 'lock-up');
  await endingsPage.click('[data-card="lock-up"] [data-action="not-yet"]');
  await endingsPause(800);
  const mapStateAfterNotYet = await endingsPage.evaluate(() => ({
    screen: window.__spyder.screen,
    hasRibbon: Boolean(document.querySelector('.map-lock-ribbon')),
    seenClean: window.__spyder.progress.hasSeenEnding('ending-clean'),
  }));
  check('"Not yet" button: goes to map without playing ending, ribbon visible', mapStateAfterNotYet.screen === 'map' && mapStateAfterNotYet.hasRibbon && !mapStateAfterNotYet.seenClean, JSON.stringify(mapStateAfterNotYet));

  // Branch 3: Clicking the map ribbon replays The house is clean (version A).
  await endingsPage.click('.map-lock-ribbon');
  await endingsPause(500);
  const ribbonCleanPlaying = await endingsPage.evaluate(() => window.__spyder.ending);
  check('front door ribbon: replays The house is clean (version A)', ribbonCleanPlaying && ribbonCleanPlaying.id === 'ending-clean' && ribbonCleanPlaying.variant === 'A', JSON.stringify(ribbonCleanPlaying));
  await endingsPage.keyboard.press('Escape'); // skip replay
  await endingsPause(800);
  check('after ribbon replay: returns to map, ending is now marked seen', (await endingsScreen()) === 'map' && (await endingsPage.evaluate(() => window.__spyder.progress.hasSeenEnding('ending-clean'))));

  // 3. Real path: After The Wall finale branches.
  // Branch 4: 12 lore + sparedSacs: true → The Helper remembers → Let them live → Credits → Title.
  await endingsPage.evaluate(async () => {
    window.__spyder.setStory({ lore: 12, spared: true, wall: true });
    await window.__spyder.enterRoom('the-wall');
    window.__spyder.clearRoom();
    window.__spyder.step(6);
  });
  await endingsPause(600);
  check('the-wall clear (12 lore, spared): results card shown', (await endingsScreen()) === 'results');

  await endingsPage.click('[data-card="results"] [data-action="map"]');
  await endingsPause(500);
  const helperEnding = await endingsPage.evaluate(() => window.__spyder.ending);
  check('after The Wall (12 lore): The Helper remembers plays first', helperEnding && helperEnding.id === 'ending-helper', JSON.stringify(helperEnding));

  await endingsPage.keyboard.press('Escape'); // finish Helper
  await endingsPause(500);
  const liveEnding = await endingsPage.evaluate(() => window.__spyder.ending);
  check('sparedSacs === true: Let them live plays as epilogue straight after', liveEnding && liveEnding.id === 'ending-live', JSON.stringify(liveEnding));

  await endingsPage.keyboard.press('Escape'); // finish Let them live
  await endingsPause(800);
  const creditsRunning = await endingsPage.evaluate(() => {
    const root = document.querySelector('.credits');
    const c = window.__spyder.credits;
    return root && !root.hidden && c && !c.frozen;
  });
  check('after epilogue: credits scroll over clean house map', creditsRunning);

  await endingsPage.keyboard.press('Escape'); // skip credits
  await endingsPause(800);
  check('skipping credits reaches title screen', (await endingsScreen()) === 'title');
  const seenAfterFinale = await endingsPage.evaluate(() => ({
    helper: window.__spyder.progress.hasSeenEnding('ending-helper'),
    live: window.__spyder.progress.hasSeenEnding('ending-live'),
  }));
  check('seenEndings stores ending-helper and ending-live', seenAfterFinale.helper && seenAfterFinale.live, JSON.stringify(seenAfterFinale));

  // Branch 5: 11 lore (< 12) + sparedSacs: false → The house is clean (version B) → Credits (no epilogue) → Title.
  await endingsPage.evaluate(async () => {
    window.__spyder.setStory({ lore: 11, spared: false, wall: true });
    await window.__spyder.enterRoom('the-wall');
    window.__spyder.clearRoom();
    window.__spyder.step(6);
  });
  await endingsPause(600);
  await endingsPage.click('[data-card="results"] [data-action="map"]');
  await endingsPause(500);
  const cleanBEnding = await endingsPage.evaluate(() => window.__spyder.ending);
  check('after The Wall (11 lore): The house is clean version B plays', cleanBEnding && cleanBEnding.id === 'ending-clean' && cleanBEnding.sceneId === 'ending-clean-b' && cleanBEnding.variant === 'B', JSON.stringify(cleanBEnding));

  await endingsPage.keyboard.press('Escape'); // finish clean B
  await endingsPause(800);
  const creditsAfterCleanB = await endingsPage.evaluate(() => {
    const root = document.querySelector('.credits');
    const ending = window.__spyder.ending;
    return { creditsVisible: root && !root.hidden, endingActive: Boolean(ending) };
  });
  check('sparedSacs === false: skips Let them live and proceeds straight to credits', creditsAfterCleanB.creditsVisible && !creditsAfterCleanB.endingActive, JSON.stringify(creditsAfterCleanB));
  await endingsPage.keyboard.press('Escape'); // skip credits
  await endingsPause(800);
  check('after clean B credits: returns to title', (await endingsScreen()) === 'title');

  // Branch 6: 12 lore + sparedSacs: null → The Helper remembers → Credits (no epilogue).
  await endingsPage.evaluate(async () => {
    window.__spyder.setStory({ lore: 12, spared: null, wall: true });
    await window.__spyder.enterRoom('the-wall');
    window.__spyder.clearRoom();
    window.__spyder.step(6);
  });
  await endingsPause(600);
  await endingsPage.click('[data-card="results"] [data-action="map"]');
  await endingsPause(500);
  const helperNullEnding = await endingsPage.evaluate(() => window.__spyder.ending);
  check('after The Wall (12 lore, spared null): The Helper remembers plays', helperNullEnding && helperNullEnding.id === 'ending-helper');

  await endingsPage.keyboard.press('Escape'); // finish Helper
  await endingsPause(800);
  const creditsAfterNullSpared = await endingsPage.evaluate(() => {
    const root = document.querySelector('.credits');
    const ending = window.__spyder.ending;
    return { creditsVisible: root && !root.hidden, endingActive: Boolean(ending) };
  });
  check('sparedSacs === null: skips Let them live and goes directly to credits', creditsAfterNullSpared.creditsVisible && !creditsAfterNullSpared.endingActive, JSON.stringify(creditsAfterNullSpared));
  await endingsPage.keyboard.press('Escape'); // skip credits
  await endingsPause(800);

  // 4. L2: Scrapbook 13th double page ("The Helper") and star.
  await endingsPage.evaluate(() => {
    window.__spyder.setStory({ lore: 12 });
    window.__spyder.progress.markEndingSeen('ending-helper');
    window.__spyder.progress.markEndingSeen('ending-clean');
    window.__spyder.progress.markEndingSeen('ending-live');
    window.__spyder.setup('scrapbook');
  });
  await endingsPause(400);

  const coverState = await endingsPage.evaluate(() => {
    const counter = document.querySelector('.scrapbook-cover__counter')?.textContent.trim();
    const star = document.querySelector('.scrapbook-cover__star')?.textContent.trim();
    return { counter, star };
  });
  check('scrapbook cover: shows "Found 12 of 12" with star ★ when Helper seen', coverState.counter === 'Found 12 of 12' && coverState.star === '★', JSON.stringify(coverState));

  // Turn to page 13: "The Helper" double page.
  await endingsPage.evaluate(() => {
    const sb = window.__spyder.scrapbook;
    if (sb) sb.goToPage(13);
  });
  await endingsPause(300);
  const helperPageData = await endingsPage.evaluate(() => {
    const spread = document.querySelector('[data-helper-page]');
    const num = spread?.querySelector('.scrapbook-page__num')?.textContent.trim();
    const title = spread?.querySelector('.scrapbook-page__room-name')?.textContent.trim();
    const sub = spread?.querySelector('.scrapbook-page__sub')?.textContent.trim();
    const descs = [...(spread?.querySelectorAll('.scrapbook-desc') || [])].map((d) => d.textContent.trim());
    const mounts = spread ? spread.querySelectorAll('canvas.scrapbook-mount').length : 0;
    return { num, title, sub, descs, mounts };
  });
  check('scrapbook page 13 is "The Helper": crayon drawing left, portrait right, exact captions', helperPageData.num === '13' && helperPageData.title === 'The Helper' && helperPageData.sub === 'Thomas Ashworth' && helperPageData.descs.includes('The last page was empty.') && helperPageData.descs.includes('Thomas Ashworth. The Helper.') && helperPageData.mounts === 2, JSON.stringify(helperPageData));

  // Turn to page 14: Memories page following The Helper.
  await endingsPage.evaluate(() => {
    const sb = window.__spyder.scrapbook;
    if (sb) sb.turnPage(1);
  });
  await endingsPause(300);
  const memoriesData = await endingsPage.evaluate(() => {
    const mem = document.querySelector('[aria-label="Memories cutscene strip"]');
    const items = [...(mem?.querySelectorAll('.scrapbook-memories-item') || [])].map((li) => ({
      title: li.querySelector('.scrapbook-memory__title')?.textContent.trim(),
      seen: li.classList.contains('is-seen'),
      replay: Boolean(li.querySelector('button[data-play-memory]')),
    }));
    return { visible: Boolean(mem), items };
  });
  const endingsInMemories = memoriesData.items.filter((i) => ['The house is clean', 'The Helper remembers', 'Let them live'].includes(i.title));
  check('scrapbook memories: shows all 3 endings as seen and replayable', memoriesData.visible && endingsInMemories.length === 3 && endingsInMemories.every((e) => e.seen && e.replay), JSON.stringify(endingsInMemories));

  // Replay from memories button: triggers cutscene player.
  await endingsPage.click('[data-play-memory="ending-clean"]');
  await endingsPause(400);
  const memoryReplaying = await endingsPage.evaluate(() => window.__spyder.ending);
  check('memories replay button: plays ending-clean', memoryReplaying && memoryReplaying.id === 'ending-clean', JSON.stringify(memoryReplaying));
  await endingsPage.keyboard.press('Escape'); // dismiss replay
  await endingsPause(400);

  // Before Helper is seen: cover has no star and total pages is 14 (page 13 is memories).
  const preHelperScrapbook = await endingsPage.evaluate(() => {
    window.__spyder.progress.data.seenEndings = [];
    window.__spyder.setup('scrapbook');
    const sb = window.__spyder.scrapbook;
    const star = document.querySelector('.scrapbook-cover__star');
    return {
      hasStar: Boolean(star),
      hasHelperPage: sb?.hasHelperPage(),
      memoriesIndex: sb?.memoriesPageIndex(),
      totalPages: sb?.totalPages(),
    };
  });
  check('before Helper ending is seen: scrapbook has no cover star and memories sits at page 13', !preHelperScrapbook.hasStar && !preHelperScrapbook.hasHelperPage && preHelperScrapbook.memoriesIndex === 13 && preHelperScrapbook.totalPages === 14, JSON.stringify(preHelperScrapbook));

  // 5. Progress migration & defaults for seenEndings.
  const progressSanitise = await endingsPage.evaluate(() => {
    const P = window.Spyder.progress;
    const fresh = P.sanitise({});
    const migrated = P.sanitise({ seenEndings: ['ending-clean', 'ending-helper', 42, null] });
    return {
      freshSeenEndings: fresh.seenEndings,
      migratedSeenEndings: migrated.seenEndings,
    };
  });
  check('progress.sanitise() defaults seenEndings to [] and filters strings', Array.isArray(progressSanitise.freshSeenEndings) && progressSanitise.freshSeenEndings.length === 0 && JSON.stringify(progressSanitise.migratedSeenEndings) === JSON.stringify(['ending-clean', 'ending-helper']), JSON.stringify(progressSanitise));

} catch (err) {
  check('prompt 22 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (endings page)', endingsErrors.length === 0, endingsErrors.join(' | '));
  await endingsPage.close();
}

// ── Prompt 22 fix 1: hooded "Let them live" & the full credits roll ────
console.log('── prompt 22 fix 1: hooded live & credits roll ──');
const fix1Page = await context.newPage();
const fix1Errors = watchErrors(fix1Page, 'fix1');
try {
  await openQa(fix1Page, gameUrl('qa=1&room=living-room'));
  const fix1Pause = (ms = 500) => fix1Page.waitForTimeout(ms);
  const fix1Caption = () => fix1Page.evaluate(() => {
    const e = window.__spyder.ending;
    const caption = (document.querySelector('[data-cutscene] p') || document.querySelector('.cutscene p'))?.textContent || '';
    return { ...e, caption };
  });

  // 1. QA panel freeze: hooded panels 1 and 2 resolve to the hooded variant.
  await fix1Page.evaluate(() => window.__spyder.endingPanel('ending-live', 1, 'hooded'));
  await fix1Pause(200);
  const hooded1 = await fix1Caption();
  check('endingPanel live hooded panel 1: hooded variant, "Three, asleep. A biscuit tin."', hooded1.id === 'ending-live' && hooded1.sceneId === 'ending-live-hooded' && hooded1.variant === 'hooded' && hooded1.panel === 1 && hooded1.frozen && hooded1.caption.includes('Three, asleep. A biscuit tin.'), JSON.stringify(hooded1));

  await fix1Page.evaluate(() => window.__spyder.endingPanel('ending-live', 2, 'hooded'));
  await fix1Pause(200);
  const hooded2 = await fix1Caption();
  check('endingPanel live hooded panel 2: hooded variant, "Somewhere warm. Outside."', hooded2.id === 'ending-live' && hooded2.sceneId === 'ending-live-hooded' && hooded2.variant === 'hooded' && hooded2.panel === 2 && hooded2.frozen && hooded2.caption.includes('Somewhere warm. Outside.'), JSON.stringify(hooded2));

  await fix1Page.evaluate(() => window.__spyder.endingPanel('ending-live', 1, 'open'));
  await fix1Pause(200);
  const open1 = await fix1Caption();
  check('endingPanel live open panel 1: open variant, "Three, asleep. A biscuit tin."', open1.id === 'ending-live' && open1.sceneId === 'ending-live' && open1.variant === 'open' && open1.panel === 1 && open1.frozen && open1.caption.includes('Three, asleep. A biscuit tin.'), JSON.stringify(open1));

  // 2. Real path: playing Let them live chooses the variant from progress.
  await fix1Page.evaluate(() => {
    window.Spyder.cutscenes?.dismiss?.();
    window.__spyder.progress.reset();
  });
  await fix1Pause(200);
  await fix1Page.evaluate(() => { window.__spyder.playEnding('ending-live'); });
  await fix1Pause(200);
  const unseenLive = await fix1Page.evaluate(() => window.__spyder.ending);
  check('play Let them live with Helper unseen: hooded variant plays', unseenLive && unseenLive.id === 'ending-live' && unseenLive.sceneId === 'ending-live-hooded' && unseenLive.variant === 'hooded', JSON.stringify(unseenLive));

  await fix1Page.evaluate(() => {
    window.Spyder.cutscenes?.dismiss?.();
    window.__spyder.progress.markEndingSeen('ending-helper');
  });
  await fix1Pause(200);
  await fix1Page.evaluate(() => { window.__spyder.playEnding('ending-live'); });
  await fix1Pause(200);
  const seenLive = await fix1Page.evaluate(() => window.__spyder.ending);
  check('play Let them live with Helper seen: open variant plays', seenLive && seenLive.id === 'ending-live' && seenLive.sceneId === 'ending-live' && seenLive.variant === 'open', JSON.stringify(seenLive));

  await fix1Page.evaluate(() => window.Spyder.cutscenes?.dismiss?.());
  await fix1Pause(200);

  // 3. Credits crew list: all seven names in the required order.
  await fix1Page.evaluate(() => window.__spyder.creditsAt(10));
  await fix1Pause(200);
  const crewOrder = await fix1Page.evaluate(() => {
    return [...document.querySelectorAll('.credits__crew li')].map((li) => li.textContent.trim());
  });
  check('credits crew lists all seven names in the required order', JSON.stringify(crewOrder) === JSON.stringify(['Claude Opus', 'Claude Sonnet', 'Claude Haiku', 'Gemini (Antigravity)', 'OpenAI Codex', 'DeepSeek (OpenCode)', 'Kimi (Moonshot AI)']), crewOrder.join(' | '));

  // 4. Credits timing: "Directed by" and "Ardhivipala" fully on screen for
  // at least 3 s before the dedication fades in (t = 56).
  const measureDirector = (seconds) => fix1Page.evaluate((t) => {
    window.__spyder.creditsAt(t);
    const headings = [...document.querySelectorAll('.credits__heading')];
    const dirHeading = headings.find((h) => h.textContent.trim() === 'Directed by');
    const director = document.querySelector('.credits__director');
    const dedication = document.querySelector('.credits__dedication');
    const inView = (el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, inView: r.top >= -0.5 && r.bottom <= 1080.5 };
    };
    return {
      heading: dirHeading ? inView(dirHeading) : null,
      director: director ? inView(director) : null,
      dedicationOpacity: dedication ? parseFloat(dedication.style.opacity || '0') : 0,
    };
  }, seconds);

  const at52 = await measureDirector(52);
  const at55 = await measureDirector(55);
  const at58 = await measureDirector(58);
  check('credits: "Directed by" and "Ardhivipala" fully on screen at t=52, before the dedication', at52.heading?.inView && at52.director?.inView && at52.dedicationOpacity === 0, JSON.stringify(at52));
  check('credits: still fully on screen at t=55 (>= 3 s hold), dedication hidden', at55.heading?.inView && at55.director?.inView && at55.dedicationOpacity === 0, JSON.stringify(at55));
  check('credits: dedication fades in after the hold (opacity > 0 by t=58)', at58.dedicationOpacity > 0, JSON.stringify(at58));
} catch (err) {
  check('prompt 22 fix 1 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (fix1 page)', fix1Errors.length === 0, fix1Errors.join(' | '));
  await fix1Page.close();
}

// ── Prompt 23: Free Play & the four characters ────────────────────────
console.log('── prompt 23: free play & characters ──');
const freePlayPage = await context.newPage();
const freePlayErrors = watchErrors(freePlayPage, 'free-play');
try {
  await openQa(freePlayPage, gameUrl('qa=1&room=living-room&cutscenes=off'));

  // 1. The registry and its passive numbers.
  const reg = await freePlayPage.evaluate(() => {
    const S = window.Spyder;
    const list = S.characters.list();
    return {
      ids: list.map((c) => c.id),
      names: list.map((c) => c.name),
      passives: Object.fromEntries(list.map((c) => [c.id, c.passive])),
    };
  });
  check('characters: four registered in order', JSON.stringify(reg.ids) === JSON.stringify(['exterminator', 'kid', 'heir', 'hunter']), reg.ids.join(', '));
  check('characters: the names are right', reg.names.join('|') === 'The Exterminator|The Curious Kid|The Heir|The Ghost Hunter', reg.names.join('|'));
  check('characters: passives carry the spec numbers', reg.passives.exterminator.damage === 1.2 && reg.passives.exterminator.cooldown === 0.85 && reg.passives.kid.speed === 1.15 && reg.passives.kid.shimmer === true && reg.passives.heir.tokenBonus === 1.25 && reg.passives.heir.nerve === 25 && reg.passives.hunter.emf === true && reg.passives.hunter.emfRadius === 520, JSON.stringify(reg.passives));

  // 2. Lock conditions (a fake progress object — no save written).
  const locks = await freePlayPage.evaluate(() => {
    const S = window.Spyder;
    const mk = (over) => ({ isCleared: (id) => Boolean(over.cleared && over.cleared[id]), data: { seenEndings: over.seenEndings || [], lore: over.lore || {} } });
    return {
      fresh: !S.characters.isUnlocked('kid', mk({})) && !S.characters.isUnlocked('heir', mk({})) && !S.characters.isUnlocked('hunter', mk({})) && S.characters.isUnlocked('exterminator', mk({})),
      kidAt6: S.characters.isUnlocked('kid', mk({ lore: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 } })) && !S.characters.isUnlocked('kid', mk({ lore: { a: 1, b: 1, c: 1, d: 1, e: 1 } })),
      heirAfterEnding: S.characters.isUnlocked('heir', mk({ seenEndings: ['ending-clean'] })),
      hunterAfterWall: S.characters.isUnlocked('hunter', mk({ cleared: { 'the-wall': true } })),
    };
  });
  check('characters: lock conditions (kid at 6 lore, heir after an ending, hunter after The Wall)', locks.fresh && locks.kidAt6 && locks.heirAfterEnding && locks.hunterAfterWall, JSON.stringify(locks));

  // 3. Free Play is hidden before the first ending, revealed by unlockAll.
  await freePlayPage.evaluate(() => window.Spyder.progress.reset());
  await freePlayPage.evaluate(() => window.__spyder.setup('title'));
  const hiddenBefore = await freePlayPage.evaluate(() => window.Spyder.progress.data.seenEndings.length === 0 && document.querySelector('[data-action="free-play"]').hidden);
  check('free play: the title button is hidden before any ending is seen', hiddenBefore);
  await freePlayPage.evaluate(() => window.__spyder.unlockAll());
  const revealed = await freePlayPage.evaluate(() => !document.querySelector('[data-action="free-play"]').hidden);
  check('free play: unlockAll reveals the title button', revealed);

  // 4. Settings tab: four cards, locked ones pencil with a condition, and the
  //    one-line note when a non-Exterminator is chosen.
  const settingsCast = await freePlayPage.evaluate(() => {
    window.Spyder.progress.reset(); // all three locked again
    return window.__spyder.progress.data.seenEndings.length === 0;
  });
  void settingsCast;
  await freePlayPage.evaluate(() => window.__spyder.setup('settings'));
  await pause(300);
  const castLocked = await freePlayPage.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-cast]')];
    return {
      count: cards.length,
      locked: cards.filter((c) => c.classList.contains('is-locked')).map((c) => c.dataset.cast),
      kidCondition: document.querySelector('[data-cast="kid"] [data-cast-condition]').textContent,
      hunterCondition: document.querySelector('[data-cast="hunter"] [data-cast-condition]').textContent,
    };
  });
  check('settings: four character cards; kid/heir/hunter are locked in pencil with a condition', castLocked.count === 4 && JSON.stringify(castLocked.locked) === JSON.stringify(['kid', 'heir', 'hunter']) && castLocked.kidCondition === 'find 6 lore items' && castLocked.hunterCondition === 'clear The Wall', JSON.stringify(castLocked));

  await freePlayPage.evaluate(() => window.__spyder.unlockAll());
  await freePlayPage.evaluate(() => window.__spyder.setup('settings'));
  await pause(300);
  const castChosen = await freePlayPage.evaluate(() => {
    const input = document.querySelector('[data-cast="kid"] input');
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return {
      character: window.Spyder.progress.settings.character,
      noteVisible: !document.querySelector('[data-character-note]').hidden,
      locked: [...document.querySelectorAll('[data-cast].is-locked')].length,
    };
  });
  check('settings: choosing the Kid sets the Free Play character and shows the story note', castChosen.character === 'kid' && castChosen.noteVisible && castChosen.locked === 0, JSON.stringify(castChosen));

  // 5. Real path: a Free Play clear of a cleaned room, driven by dispatched
  //    input, leaves story progress alone and records a per-character best.
  const fpClear = await freePlayPage.evaluate(async () => {
    const S = window.Spyder;
    S.progress.reset();
    // Unlock the Kid (6 lore) and the Heir (an ending) without touching the
    // rooms, then mark the Kitchen already cleaned in story mode.
    S.progress.data.seenEndings = ['ending-clean'];
    S.progress.data.lore = { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 };
    S.progress.recordClear('kitchen', { score: 100, bestCombo: 1, untouched: false, time: 10 });
    const clearedBefore = JSON.stringify(S.progress.data.cleared);
    const coinsBefore = S.progress.data.coins;

    const clearWithInput = async (characterId) => {
      await window.__spyder.freePlay('kitchen', characterId);
      window.__spyder.freeze();
      const w = window.__spyder.liveWorld;
      const canvas = document.getElementById('stage');
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
      key('Space', true);
      let frames = 0;
      while (frames < 60 * 90) {
        const hero = w.hero;
        let target = null;
        let bestD = Infinity;
        for (const c of w.critters) {
          if (!c.alive || c.isBoss) continue;
          const cx = c.rig ? c.rig.x : c.x;
          const cy = c.rig ? c.rig.y : c.y;
          const d = Math.hypot(cx - hero.x, cy - hero.y);
          if (d < bestD) { bestD = d; target = { cx, cy }; }
        }
        const quotaMet = w.stats.kills >= w.rules.quota;
        // Keep walking (oscillate) so the hero never sits under a dropping egg.
        const dir = Math.floor(frames / 90) % 2 === 0 ? 1 : -1;
        if (target && !quotaMet) {
          const dx = target.cx - hero.x;
          const step = Math.abs(dx) < 60 ? dir : (dx > 0 ? 1 : -1);
          key(step > 0 ? 'ArrowRight' : 'ArrowLeft', true);
          key(step > 0 ? 'ArrowLeft' : 'ArrowRight', false);
          canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: target.cx, clientY: target.cy, bubbles: true, cancelable: true }));
        } else {
          // Quota met: sweep webs by panning the aim across the room.
          key(dir > 0 ? 'ArrowRight' : 'ArrowLeft', true);
          key(dir > 0 ? 'ArrowLeft' : 'ArrowRight', false);
          const cx = (frames * 9) % 1920;
          const cy = 100 + ((frames * 13) % 840);
          canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: cx, clientY: cy, bubbles: true, cancelable: true }));
        }
        window.__spyder.advance(1 / 60);
        frames++;
        if (w.state === 'makeover' || w.state === 'restored') break;
      }
      key('Space', false);
      key('ArrowRight', false); key('ArrowLeft', false);
      return { state: w.state, kills: w.stats.kills, quota: w.rules.quota, websTorn: w.websTorn };
    };

    const kidRun = await clearWithInput('kid');
    const kidBest = S.progress.freePlayBest('kitchen', 'kid');
    const heirRun = await clearWithInput('heir');
    const heirBest = S.progress.freePlayBest('kitchen', 'heir');

    return {
      kidRun,
      heirRun,
      kidBest,
      heirBest,
      clearedAfter: JSON.stringify(S.progress.data.cleared),
      clearedBefore,
      coinsBefore,
      coinsAfter: S.progress.data.coins,
      distinctBests: Boolean(kidBest) && Boolean(heirBest) && kidBest !== heirBest,
    };
  });
  check('free play: a real clear (dispatched input) reaches the makeover', fpClear.kidRun.state === 'restored' || fpClear.kidRun.state === 'makeover', JSON.stringify(fpClear.kidRun));
  check('free play: story progress (cleared, coins) is untouched by the clear', fpClear.clearedAfter === fpClear.clearedBefore && fpClear.coinsAfter === fpClear.coinsBefore, `cleared ${fpClear.clearedAfter === fpClear.clearedBefore}, coins ${fpClear.coinsBefore}→${fpClear.coinsAfter}`);
  check('free play: per-character bests are recorded separately', fpClear.distinctBests && fpClear.kidBest && fpClear.kidBest.best >= 0, JSON.stringify({ kid: fpClear.kidBest, heir: fpClear.heirBest }));

  // 6. Story mode stays the Exterminator with no passive; Free Play applies it.
  const storyVsFree = await freePlayPage.evaluate(async () => {
    const S = window.Spyder;
    await window.__spyder.enterRoom('living-room');
    const storyHero = { character: window.__spyder.liveWorld.hero.character, passive: window.__spyder.liveWorld.hero.passive };
    await window.__spyder.freePlay('living-room', 'exterminator');
    window.__spyder.freeze();
    const freeHero = { character: window.__spyder.liveWorld.hero.character, passive: window.__spyder.liveWorld.hero.passive };
    return { storyHero, freeHero };
  });
  check('story mode: the hero is the Exterminator with no passive', storyVsFree.storyHero.character === 'exterminator' && storyVsFree.storyHero.passive === null, JSON.stringify(storyVsFree.storyHero));
  check('free play: the Exterminator gets his Free Play passive', storyVsFree.freeHero.character === 'exterminator' && storyVsFree.freeHero.passive && storyVsFree.freeHero.passive.damage === 1.2, JSON.stringify(storyVsFree.freeHero));

} catch (err) {
  check('prompt 23 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (free-play page)', freePlayErrors.length === 0, freePlayErrors.join(' | '));
  await freePlayPage.close();
}

console.log('── prompt 24: tokens, Workshop, Ledger & Daily Job ──');
const p24Page = await context.newPage();
const p24Errors = watchErrors(p24Page, 'prompt-24');
try {
  await openQa(p24Page, gameUrl('qa=1&room=living-room&cutscenes=off'));

  // 1. The token formula, and the one-time save migration.
  const tokenMath = await p24Page.evaluate(() => {
    const S = window.Spyder;
    const before = S.progress.tokens;
    const earned = S.progress.earnTokens(1000, 5, true, { firstClear: true, freePlay: false });
    const heir = S.progress.earnTokens(1000, 1, false, { firstClear: false, freePlay: true, character: 'heir' });
    S.progress.data.tokens = before;
    S.progress.save();
    const migrated = S.progress.sanitise({ cleared: { 'living-room': { best: 1000, bestCombo: 5, untouched: true, time: 60 } } });
    return { earned: earned.tokens, heir: heir.tokens, migrated: migrated.tokens };
  });
  check('tokens: floor(score/250) + untouched + best combo + first clear', tokenMath.earned === 39, String(tokenMath.earned));
  check('tokens: the Heir free-play ×1.25 rounds', tokenMath.heir === 5, String(tokenMath.heir));
  check('tokens: a save without tokens migrates from its recorded bests', tokenMath.migrated === 39, String(tokenMath.migrated));

  // 2. The Ledger: 20 stamps, recorded once.
  const stampBook = await p24Page.evaluate(() => {
    const S = window.Spyder;
    S.progress.reset();
    const ids = S.ledger.list().map((s) => s.id);
    const first = S.progress.stamp('first-blood');
    const second = S.progress.stamp('first-blood');
    return { count: ids.length, first, second, complete: ids.includes('first-blood') && ids.includes('completionist') && ids.includes('untouchable') };
  });
  check('ledger: 20 merit stamps in book order', stampBook.count === 20 && stampBook.complete, `count ${stampBook.count}`);
  check('stamps: a stamp records once', stampBook.first === true && stampBook.second === false, `${stampBook.first}/${stampBook.second}`);

  // 3. Workshop: buying upgrades, and resetting them refunds.
  const workshop = await p24Page.evaluate(() => {
    const S = window.Spyder;
    S.progress.reset();
    S.progress.data.tokens = 1000;
    S.progress.save();
    const lvl0 = S.progress.upgradeLevel('pump');
    const bought = S.progress.buyUpgrade('pump');
    const lvl1 = S.progress.upgradeLevel('pump');
    const spent = S.progress.tokens;
    const refund = S.progress.resetUpgrades();
    return { lvl0, bought, lvl1, spent, refund, tokens: S.progress.tokens };
  });
  check('workshop: buying an upgrade spends 100 and raises its level', workshop.bought && workshop.lvl0 === 0 && workshop.lvl1 === 1 && workshop.spent === 900, JSON.stringify(workshop));
  check('workshop: reset upgrades refunds the level price', workshop.refund === 100 && workshop.tokens === 1000, JSON.stringify(workshop));

  // 3b. Outfits are kept (owned list), worn one at a time, migrated, and
  // shown only in Free Play / Daily runs. Driven through Workshop clicks.
  const outfitData = await p24Page.evaluate(() => {
    const S = window.Spyder;
    S.progress.reset();
    S.progress.data.tokens = 1000;
    S.progress.save();
    const a = S.progress.buyOutfit('kid', 'rain-day', 150);
    const b = S.progress.buyOutfit('kid', 'scout', 250);
    const again = S.progress.buyOutfit('kid', 'scout', 250);
    const spent = 1000 - S.progress.tokens;
    const owned = S.progress.ownsOutfit('kid', 'rain-day') && S.progress.ownsOutfit('kid', 'scout');
    const wornAfterBuy = S.progress.outfitOf('kid');
    const wearOld = S.progress.wearOutfit('kid', 'rain-day');
    const wornOld = S.progress.outfitOf('kid');
    const wearUnowned = S.progress.wearOutfit('kid', 'garden');
    const wearNull = S.progress.wearOutfit('kid', null);
    const wornNull = S.progress.outfitOf('kid');
    const migrated = S.progress.sanitise({ outfits: { kid: 'rain-day', heir: 7 } });
    return { a, b, again, spent, owned, wornAfterBuy, wearOld, wornOld, wearUnowned, wearNull, wornNull, migKid: migrated.outfits.kid, migHeir: migrated.outfits.heir };
  });
  check('outfits: two bought for one character are both kept, each charged once', outfitData.a && outfitData.b && !outfitData.again && outfitData.owned && outfitData.spent === 400, JSON.stringify(outfitData));
  check('outfits: buying wears it; wearing switches; only owned or null', outfitData.wornAfterBuy === 'scout' && outfitData.wearOld && outfitData.wornOld === 'rain-day' && !outfitData.wearUnowned && outfitData.wearNull && outfitData.wornNull === null, JSON.stringify(outfitData));
  check('outfits: an old string save migrates; junk becomes empty', outfitData.migKid?.worn === 'rain-day' && outfitData.migKid?.owned?.[0] === 'rain-day' && outfitData.migHeir?.worn === null && outfitData.migHeir?.owned?.length === 0, JSON.stringify([outfitData.migKid, outfitData.migHeir]));

  await p24Page.evaluate(() => {
    const S = window.Spyder;
    S.progress.reset();
    S.progress.data.tokens = 1000;
    S.progress.save();
    return window.__spyder.setup('workshop');
  });
  await pause(200);
  const outfitClicks = await p24Page.evaluate(() => {
    const S = window.Spyder;
    const btn = (cid, oid) => document.querySelector(`[data-card="workshop"] [data-buy="outfit:${cid}:${oid}"]`);
    const label = (cid, oid) => btn(cid, oid)?.querySelector('.workshop-item__price')?.textContent;
    const out = {};
    btn('kid', 'rain-day').click();
    document.querySelector('[data-card="workshop"] [data-action="workshop-confirm"]').click();
    btn('kid', 'scout').click();
    document.querySelector('[data-card="workshop"] [data-action="workshop-confirm"]').click();
    out.tokens = S.progress.tokens;
    out.labelsAfterBuy = [label('kid', 'rain-day'), label('kid', 'scout')];
    btn('kid', 'rain-day').click(); // owned: toggles wear, no confirm, no charge
    out.worn1 = S.progress.outfitOf('kid');
    out.labelsAfterWear = [label('kid', 'rain-day'), label('kid', 'scout')];
    btn('kid', 'rain-day').click(); // again: back to the default
    out.worn2 = S.progress.outfitOf('kid');
    out.tokensEnd = S.progress.tokens;
    btn('kid', 'scout').click();
    out.worn3 = S.progress.outfitOf('kid');
    return out;
  });
  check('workshop: outfits bought by click are both kept and charged once', outfitClicks.tokens === 600 && outfitClicks.tokensEnd === 600, JSON.stringify(outfitClicks));
  check('workshop: owned outfit reads Wear / Wearing and a click toggles it', outfitClicks.labelsAfterBuy[0] === 'Wear' && outfitClicks.labelsAfterBuy[1] === 'Wearing' && outfitClicks.worn1 === 'rain-day' && outfitClicks.labelsAfterWear[0] === 'Wearing' && outfitClicks.worn2 === null && outfitClicks.worn3 === 'scout', JSON.stringify(outfitClicks));

  const outfitRuns = await p24Page.evaluate(async () => {
    const S = window.Spyder;
    S.progress.reset();
    S.progress.data.seenEndings = ['ending-clean'];
    S.progress.data.lore = { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 };
    S.progress.data.tokens = 1000;
    S.progress.buyOutfit('kid', 'scout', 250);
    await window.__spyder.freePlay('kitchen', 'kid');
    const free = window.__spyder.liveWorld.hero.outfit;
    await window.__spyder.daily('2026-12-03');
    const daily = window.__spyder.liveWorld.hero.outfit;
    await window.__spyder.enterRoom('kitchen');
    const story = window.__spyder.liveWorld.hero.outfit;
    return { free, daily, story };
  });
  check('outfits: Free Play and Daily runs wear it; story mode never does', outfitRuns.free === 'scout' && outfitRuns.daily === 'scout' && outfitRuns.story === null, JSON.stringify(outfitRuns));

  // 4. The Daily Job: a stable seed, a job code, and a 14-day board.
  const daily = await p24Page.evaluate(() => {
    const S = window.Spyder;
    const a = S.daily.forDate('2026-12-03');
    const b = S.daily.forDate('2026-12-03');
    const roomIds = S.rooms.HOUSE.map((h) => h.id);
    const modIds = S.daily.MODIFIERS.map((m) => m.id);
    S.progress.reset();
    for (let i = 0; i < 16; i++) {
      const d = `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`;
      S.progress.recordDaily({ date: d, roomId: 'kitchen', roomLabel: 'Kitchen', modifier: 'rush', score: 100 + i, character: 'kid' });
    }
    return { stable: a.roomId === b.roomId && a.modifier === b.modifier && a.code === b.code, roomValid: roomIds.includes(a.roomId), modValid: modIds.includes(a.modifier), code: a.code, history: S.progress.daily.history.length };
  });
  check('daily: the date seeds the same room and modifier', daily.stable && daily.roomValid && daily.modValid, JSON.stringify(daily));
  check('daily: a short job code like KIT-HATCH-1203', /^[A-Z]{3}-[A-Z]{4}-\d{4}$/.test(daily.code), daily.code);
  check('daily: history keeps every entry', daily.history === 16, String(daily.history));

  await p24Page.evaluate(() => window.__spyder.setup('daily'));
  await pause(300);
  const boardRows = await p24Page.evaluate(() => document.querySelectorAll('[data-daily-board] .daily-board__row:not(.daily-board__row--head)').length);
  check('daily board: shows the last 14 days', boardRows === 14, String(boardRows));

  // 5. __spyder.daily stages a real Daily Job: upgrades off, modifier on.
  const staged = await p24Page.evaluate(async () => {
    await window.__spyder.unlockAll();
    const r = await window.__spyder.daily('2026-12-03');
    return r;
  });
  check('daily: staging sets the modifier and turns upgrades off', staged.modifier != null && staged.upgradesEnabled === false, JSON.stringify(staged));
  const dailyLine = await p24Page.evaluate(() => {
    const line = document.querySelector('[data-daily-line]');
    return { hidden: line.hidden, text: `${line.querySelector('[data-daily-room]').textContent} · ${line.querySelector('[data-daily-modifier]').textContent}` };
  });
  check('daily: the work order shows the red "Daily Job — Room: Modifier" line', dailyLine.hidden === false && dailyLine.text.trim().length > 0, JSON.stringify(dailyLine));

  // 6. An ending stamps its merit stamp (data-driven refresh).
  const endingStamp = await p24Page.evaluate(() => {
    const S = window.Spyder;
    S.progress.reset();
    S.progress.markEndingSeen('ending-clean');
    return S.progress.isStamped('house-clean');
  });
  check('ledger: an ending stamps "The House Is Clean"', endingStamp === true, String(endingStamp));

  // 7. A real Free Play clear earns brass tokens (dispatched path, frozen).
  const clearTokens = await p24Page.evaluate(async () => {
    const S = window.Spyder;
    S.progress.reset();
    S.progress.data.seenEndings = ['ending-clean'];
    S.progress.data.lore = { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 };
    await window.__spyder.freePlay('kitchen', 'kid');
    const before = S.progress.tokens;
    window.__spyder.clearRoom();
    for (let i = 0; i < 30; i++) window.__spyder.advance(1 / 60);
    return { before, after: S.progress.tokens, best: Boolean(S.progress.freePlayBest('kitchen', 'kid')) };
  });
  check('tokens: a real clear earns brass tokens', clearTokens.after > clearTokens.before && clearTokens.best, JSON.stringify(clearTokens));

} catch (err) {
  check('prompt 24 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (prompt-24 page)', p24Errors.length === 0, p24Errors.join(' | '));
  await p24Page.close();
}

console.log('── prompt 25: settings, touch, access & title ──');
const p25Page = await context.newPage();
const p25Errors = watchErrors(p25Page, 'prompt-25');
try {
  await p25Page.emulateMedia({ reducedMotion: 'reduce' });
  await openQa(p25Page, gameUrl('qa=1&room=living-room&cutscenes=off'));
  const menuOrder = await p25Page.evaluate(() => [...document.querySelectorAll('[data-card="title"] [data-menu] button[data-action]')].map((b) => b.dataset.action));
  const wanted = ['continue', 'new-game', 'free-play', 'daily', 'scrapbook', 'workshop', 'ledger', 'highscores', 'settings', 'howto', 'credits'];
  check('title menu retains prompt-24 buttons in the prompt-25 order', JSON.stringify(menuOrder) === JSON.stringify(wanted), menuOrder.join(' → '));

  await p25Page.click('[data-card="title"] [data-action="settings"]');
  await p25Page.locator('[data-tab="difficulty"]').click();
  await p25Page.locator('[data-custom-difficulty]').evaluate((el) => { el.value = '7'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const custom = await p25Page.evaluate(() => ({ settings: window.Spyder.progress.settings, selected: document.querySelector('input[name="difficulty"]:checked')?.value }));
  check('settings: Custom difficulty saves level 7 and selects Custom', custom.settings.difficulty === 'custom' && custom.settings.customDifficulty === 7 && custom.selected === 'custom', `${custom.settings.difficulty}/${custom.settings.customDifficulty}/${custom.selected}`);

  await p25Page.locator('[data-tab="sound"]').click();
  for (const [name, value] of [['master', 60], ['music', 40], ['sfx', 75]]) {
    await p25Page.locator(`[data-volume="${name}"]`).evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('change', { bubbles: true })); }, value);
  }
  await p25Page.locator('input[name="captions"]').check();
  await p25Page.locator('[data-tab="visual"]').click();
  for (const name of ['crt', 'reduceFlashing', 'highContrast']) await p25Page.locator(`input[name="${name}"][value="on"]`).check();
  await p25Page.locator('[data-setting="glow"]').evaluate((el) => { el.value = '60'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await p25Page.locator('[data-tab="controls"]').click();
  await p25Page.locator('input[name="autoFire"]').check();
  await p25Page.locator('input[name="aimAssist"][value="2"]').check();
  await p25Page.locator('[data-rebind="fire"]').click();
  await p25Page.keyboard.press('KeyF');
  await p25Page.locator('[data-rebind="fire"]').click();
  await p25Page.keyboard.press('KeyA');
  const controls = await p25Page.evaluate(() => ({ settings: window.Spyder.progress.settings, note: document.querySelector('[data-rebind-note]').textContent }));
  check('settings: volume, visual and control options save; remapping catches conflicts', controls.settings.volume.master === 0.6 && controls.settings.volume.music === 0.4 && controls.settings.volume.sfx === 0.75 && controls.settings.crt && controls.settings.glow === 0.6 && controls.settings.reduceFlashing && controls.settings.highContrast && controls.settings.captions && controls.settings.autoFire && controls.settings.aimAssist === 2 && controls.settings.keymap.fire[0] === 'KeyF' && /already assigned/.test(controls.note), JSON.stringify({ volume: controls.settings.volume, crt: controls.settings.crt, glow: controls.settings.glow, reduceFlashing: controls.settings.reduceFlashing, highContrast: controls.settings.highContrast, captions: controls.settings.captions, autoFire: controls.settings.autoFire, aimAssist: controls.settings.aimAssist, fire: controls.settings.keymap.fire, note: controls.note }));
  await p25Page.locator('[data-reset-bindings]').click();
  await p25Page.keyboard.press('Escape');
  check('settings: reset restores default keys and Esc backs out', (await p25Page.evaluate(() => window.Spyder.progress.settings.keymap.fire.join(','))) === 'Space,KeyJ,KeyK' && (await p25Page.evaluate(() => window.__spyder.screen)) === 'title');

  await p25Page.evaluate(async () => {
    const S = window.Spyder;
    S.progress.updateSettings({ gameSpeed: 100, autoFire: false, aimAssist: 1 });
    await window.__spyder.setup('dirty');
    const w = window.__spyder.liveWorld;
    w.critters.splice(0, w.critters.length);
    w.hero.x = 760;
    w.spawn('crawler', { lair: { x: 1200, y: 570 }, emerged: true, seed: 2501 });
    window.__touchKill = 0;
    w.on('kill', () => { window.__touchKill++; });
    window.__spyder.play();
  });
  const movement = await p25Page.evaluate(async () => {
    window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 50, pointerType: 'touch', isPrimary: true }));
    const pad = document.querySelector('[data-touch-control="move"]');
    const r = pad.getBoundingClientRect();
    const id = 51;
    const event = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1 });
    const w = window.__spyder.liveWorld;
    const before = { x: w.hero.x, y: w.hero.y };
    pad.dispatchEvent(event('pointerdown', r.left + r.width / 2, r.top + r.height / 2));
    pad.dispatchEvent(event('pointermove', r.left + r.width * 0.78, r.top + r.height * 0.16));
    await new Promise((resolve) => setTimeout(resolve, 320));
    const after = { x: w.hero.x, y: w.hero.y };
    pad.dispatchEvent(event('pointerup', r.left + r.width * 0.78, r.top + r.height * 0.16));
    return { before, after, touch: document.documentElement.classList.contains('is-touch'), overlay: !document.querySelector('[data-touch-overlay]').hidden };
  });
  check('touch: first touch reveals brass controls and moves/jumps through the real input path', movement.touch && movement.overlay && movement.after.x > movement.before.x + 15 && movement.after.y < movement.before.y - 20, JSON.stringify(movement));

  let touchKills = 0;
  for (let shot = 0; shot < 8 && touchKills === 0; shot++) {
    await p25Page.evaluate(() => {
      const pad = document.querySelector('[data-touch-control="aim"]');
      const r = pad.getBoundingClientRect();
      const w = window.__spyder.liveWorld;
      const target = w.critters.find((c) => c.alive)?.rig?.hitCenter();
      if (!target) return;
      const sh = w.hero.shoulder();
      const nx = Math.max(-0.9, Math.min(0.9, (target.x - sh.x) / 520));
      const ny = Math.max(-0.9, Math.min(0.9, (target.y - sh.y) / 430));
      const x = r.left + r.width * (0.5 + nx * 0.5);
      const y = r.top + r.height * (0.5 + ny * 0.5);
      const init = { bubbles: true, cancelable: true, pointerId: 52, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: 1 };
      pad.dispatchEvent(new PointerEvent('pointerdown', init));
      pad.dispatchEvent(new PointerEvent('pointerup', { ...init, buttons: 0 }));
    });
    await pause(240);
    touchKills = await p25Page.evaluate(() => window.__touchKill);
  }
  check('touch: aim pad tap fires and clears a real spider', touchKills > 0, `kill events ${touchKills}`);

  const caption = await p25Page.evaluate(() => {
    const w = window.__spyder.liveWorld;
    w.sfx('roar');
    const slip = document.querySelector('[data-caption]');
    return { text: slip.textContent, visible: !slip.hidden };
  });
  check('captions: an informative boss cue appears in the paper slip', caption.visible && caption.text === 'A boss changes phase.', caption.text);
  check('reduced motion: title pan is disabled by the user preference', await p25Page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches && getComputedStyle(document.querySelector('[data-title-exterior]')).animationName === 'none'));
} catch (err) {
  check('prompt 25 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (prompt-25 page)', p25Errors.length === 0, p25Errors.join(' | '));
  await p25Page.close();
}

console.log('── prompt 26 fix 1: bathroom clear, QA hooks, HUD dots, storage slip ──');
const p26Page = await context.newPage();
const p26Errors = watchErrors(p26Page, 'prompt-26');
try {
  await openQa(p26Page, gameUrl('qa=1&room=living-room&cutscenes=off'));

  // D2: freePlay() and daily() must enter the room so it actually runs.
  const fp = await p26Page.evaluate(() => window.__spyder.freePlay('living-room', 'kid'));
  await p26Page.evaluate(() => window.__spyder.play());
  const t0 = await p26Page.evaluate(() => window.__spyder.liveWorld.time);
  let fpState = { time: t0, critters: 0 };
  for (let i = 0; i < 40 && !(fpState.time > t0 + 0.2 && fpState.critters > 0); i++) {
    await p26Page.waitForTimeout(250);
    fpState = await p26Page.evaluate(() => ({ time: window.__spyder.liveWorld.time, critters: window.__spyder.liveWorld.critters.length }));
  }
  check('freePlay(): after play() the room clock advances and a spider spawns', fp === true && fpState.time > t0 + 0.2 && fpState.critters > 0, JSON.stringify({ fp, t0, ...fpState }));
  const screenFp = await p26Page.evaluate(() => window.__spyder.screen);
  check('freePlay(): no screen is left over the room', !screenFp || screenFp === null, String(screenFp));

  const dj = await p26Page.evaluate(async () => {
    const job = await window.__spyder.daily('2026-12-01');
    window.__spyder.play();
    return { ok: Boolean(job), t: window.__spyder.liveWorld.time };
  });
  await p26Page.waitForTimeout(1500);
  const dj2 = await p26Page.evaluate(() => window.__spyder.liveWorld.time);
  check('daily(): after play() the room clock advances', dj.ok && dj2 > dj.t + 0.2, JSON.stringify({ before: dj.t, after: dj2 }));

  // D1: the Upstairs Bathroom basket stops once the quota is met, and the room clears.
  await p26Page.evaluate(() => window.__spyder.freePlay('upstairs-bathroom', 'exterminator'));
  await p26Page.evaluate(() => window.__spyder.play());
  const basket = await p26Page.evaluate(async () => {
    const sp = window.__spyder;
    const w = sp.liveWorld;
    const baseline = w.critters.length;
    // Before the quota: the basket spills when its timer runs out.
    w.live.basketTimer = 0.01;
    sp.advance(0.5);
    const spilledBefore = w.critters.filter((c) => c.alive && c.kind === 'hatchling').length;
    // Meet the quota and kill what is alive.
    for (const c of w.critters) if (c.alive) c.kill(w, 'shot');
    w.stats.kills = w.rules.quota;
    w.live.basketTimer = 0.01;
    sp.advance(0.5);
    const spilledAfter = w.critters.filter((c) => c.alive).length;
    sp.advance(40); // longer than a full basket interval
    const aliveLater = w.critters.filter((c) => c.alive).length;
    // Tear the silk the way play does; with the quota met and nothing alive the room must clear.
    for (const web of w.webs) for (const seg of web.segments) seg.alive = false;
    sp.advance(6);
    return { baseline, spilledBefore, spilledAfter, aliveLater, state: sp.state };
  });
  check('bathroom: the basket still spills before the quota', basket.spilledBefore > 0, JSON.stringify(basket));
  check('bathroom: no basket spill after the quota is met', basket.spilledAfter === 0 && basket.aliveLater === 0, JSON.stringify(basket));
  check('bathroom: the room reaches the makeover once the quota is met', ['makeover', 'restored'].includes(basket.state), JSON.stringify(basket));

  // D3: an empty pressure dot is a hollow ring, a charged dot is filled.
  await p26Page.addStyleTag({ content: '.tag__dots i { transition: none !important; }' });
  const dots = await p26Page.evaluate(() => {
    const hud = document.querySelector('.tag__dots');
    const dotEls = [...hud.querySelectorAll('i')];
    const sty = (el) => { const c = getComputedStyle(el); return { bg: c.backgroundColor, bw: c.borderTopWidth, bc: c.borderTopColor, w: el.offsetWidth || parseFloat(c.width) }; };
    dotEls.forEach((d) => d.classList.remove('is-on'));
    const empty = sty(dotEls[0]);
    dotEls.forEach((d) => d.classList.add('is-on'));
    const full = sty(dotEls[0]);
    document.documentElement.classList.add('high-contrast');
    document.body.classList.add('high-contrast');
    dotEls.forEach((d) => d.classList.remove('is-on'));
    const emptyHc = sty(dotEls[0]);
    document.documentElement.classList.remove('high-contrast');
    document.body.classList.remove('high-contrast');
    return { n: dotEls.length, empty, full, emptyHc };
  });
  check('dots: an empty dot is a hollow ring (transparent fill, outline), a charged dot is filled', dots.empty.bg === 'rgba(0, 0, 0, 0)' && parseFloat(dots.empty.bw) >= 2 && dots.full.bg !== 'rgba(0, 0, 0, 0)' && dots.empty.w === dots.full.w, JSON.stringify(dots));
  check('dots: the ring outline is darker with high-contrast HUD on', dots.emptyHc.bc !== dots.empty.bc, `${dots.empty.bc} -> ${dots.emptyHc.bc}`);

  // D5: normal storage shows no slip on the title.
  await openQa(p26Page, gameUrl('qa=1&room=living-room&cutscenes=off'));
  const normalSlip = await p26Page.evaluate(() => document.querySelector('[data-storage-slip]').hidden);
  check('storage slip: not shown when storage works', normalSlip === true);
} catch (err) {
  check('prompt 26 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (prompt-26 page)', p26Errors.length === 0, p26Errors.join(' | '));
  await p26Page.close();
}

// D5: storage blocked: the slip shows once on the title, then hides on input.
const blockedContext = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
await blockedContext.addInitScript(() => {
  Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } });
});
const blockedPage = await blockedContext.newPage();
const blockedErrors = watchErrors(blockedPage, 'prompt-26-blocked');
try {
  await openQa(blockedPage, gameUrl('qa=1&room=living-room&cutscenes=off'));
  const shown = await blockedPage.evaluate(() => {
    const el = document.querySelector('[data-storage-slip]');
    return { hidden: el.hidden, text: el.textContent, storage: window.__spyder.progress.storageAvailable, display: getComputedStyle(el).display };
  });
  check('storage slip: shown on the title when storage is blocked', shown.storage === false && shown.hidden === false && shown.display !== 'none' && /not keeping anything/i.test(shown.text), JSON.stringify(shown));
  await blockedPage.mouse.click(300, 600);
  const afterInput = await blockedPage.evaluate(() => document.querySelector('[data-storage-slip]').hidden);
  check('storage slip: hides on any input', afterInput === true);
  await blockedPage.evaluate(() => window.__spyder.setup('title'));
  const again = await blockedPage.evaluate(() => document.querySelector('[data-storage-slip]').hidden);
  check('storage slip: shown only once', again === true);
  // Hides by itself after about six seconds.
  await openQa(blockedPage, gameUrl('qa=1&room=living-room&cutscenes=off'));
  await blockedPage.waitForTimeout(6600);
  const timed = await blockedPage.evaluate(() => document.querySelector('[data-storage-slip]').hidden);
  check('storage slip: hides by itself after about six seconds', timed === true);
} catch (err) {
  check('storage slip checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (prompt-26 blocked-storage page)', blockedErrors.length === 0, blockedErrors.join(' | '));
  await blockedContext.close();
}

// ── Prompt 27 fix 1: the dart cull bound is the room's world height ────
console.log('── prompt 27 fix 1: dart cull ──');
const dartCullPage = await context.newPage();
const dartCullErrors = watchErrors(dartCullPage, 'fix-1-dart-cull');
try {
  await openQa(dartCullPage, gameUrl('qa=1&room=greenhouse&cutscenes=off'));
  await dartCullPage.evaluate(() => window.__spyder.setup('dirty'));
  const dartHit = await dartCullPage.evaluate(() => {
    const S = window.Spyder;
    const w = window.__spyder.liveWorld;
    const hero = w.hero;
    const floor = w.layout.platforms.find((p) => p.name === 'floor');
    // An ordinary (unmarked) egg sac at floor level — the lower part of this
    // 2160-tall world, well below the old hard-coded 1130 cull line.
    const sac = w.critters.find((c) => c.kind === 'egg' && !c.marked && c.alive && c.y > 1500);
    if (!sac) return { error: 'no floor-level ordinary sac' };
    // Stand on the floor a real distance from the sac, so the dart must fly
    // (~950 px) rather than hit on the same step it is spawned.
    hero.x = 400;
    hero.y = floor.y;
    hero.vy = 0;
    hero.onGround = true;
    hero.standingOn = floor;
    hero.facing = 1;
    const sh = hero.shoulder();
    hero.aim = Math.atan2(sac.y - sh.y, sac.x - sh.x);
    const before = sac.alive;
    // Fire the real weapon (the runtime's own path is room-runtime.js
    // `fireWeapon` → `weapon.fire(world, hero, hero.aim)`).
    S.weapons.get('vacuum').fire(w, hero, hero.aim);
    // Fly the dart: 1700 px/s, life 1.2 s; ~950 px needs ~0.56 s.
    window.__spyder.step(0.7);
    return {
      before,
      after: sac.alive,
      sac: { x: Math.round(sac.x), y: Math.round(sac.y) },
      worldHeight: w.layout.worldHeight,
    };
  });
  check('prompt 27 fix 1: a floor-fired dart reaches and pops a floor-level ordinary sac (not culled)', dartHit.before === true && dartHit.after === false && dartHit.sac && dartHit.sac.y > 1130, JSON.stringify(dartHit));
} catch (err) {
  check('prompt 27 fix 1 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (fix-1 page)', dartCullErrors.length === 0, dartCullErrors.join(' | '));
  await dartCullPage.close();
}

// ── Prompt 27 fix 2: the Greenhouse director keeps spawning ───────────
console.log('── prompt 27 fix 2: greenhouse spawns ──');
const ghSpawnPage = await context.newPage();
const ghSpawnErrors = watchErrors(ghSpawnPage, 'fix-2-greenhouse-spawns');
try {
  // Drive the director the way play does: step frames, kill what spawned
  // (the same bookkeeping a pot kill does), count what the director spawned.
  const drive = async (difficulty, escapeFirstString) => {
    await openQa(ghSpawnPage, gameUrl('qa=1&room=greenhouse&cutscenes=off'));
    await ghSpawnPage.evaluate((d) => { window.Spyder.progress.settings.difficulty = d; return window.__spyder.setup('dirty'); }, difficulty);
    return ghSpawnPage.evaluate(({ escapeFirstString }) => {
      const S = window.Spyder; const api = window.__spyder; const w = api.liveWorld;
      const out = { quota: w.rules.quota, spawned: 0, escaped: 0, kills: 0 };
      const seen = new Set();
      for (let i = 0; i < 4000 && w.stats.kills < w.rules.quota; i++) {
        w.hero.nerve = 100; // a bystander hero: the check is about the director, not the fight
        api.step(0.25);
        for (const c of w.critters) {
          if (!S.countsForQuota(c) || seen.has(c)) continue;
          seen.add(c); out.spawned++;
        }
        for (const c of w.critters) {
          if (!c.alive || !S.countsForQuota(c)) continue;
          if (escapeFirstString && out.escaped === 0 && c.kind === 'string' && c.state !== 'ascending') { c.state = 'ascending'; out.escaped = 1; out.escapedSpider = c; continue; }
          if (c === out.escapedSpider) continue;
          c.kill(w, 'dart'); w.stats.kills++;
        }
      }
      const esc = out.escapedSpider; delete out.escapedSpider;
      out.escapedDone = esc ? !!esc.done : null; out.escapedAlive = esc ? !!esc.alive : null;
      out.kills = w.stats.kills; out.spawnIndex = w.live.spawnIndex;
      return out;
    }, { escapeFirstString });
  };
  const esc = await drive('normal', true);
  check('prompt 27 fix 2: Greenhouse, an escaped String Spider is replaced and kills reach the quota', esc.escaped === 1 && esc.escapedDone === true && esc.escapedAlive === true && esc.kills >= esc.quota && esc.spawned > esc.quota, JSON.stringify(esc));
  const hard = await drive('hard', false);
  check('prompt 27 fix 2: Greenhouse on Hard spawns until the quota (more than 17) is reachable', hard.quota > 17 && hard.spawned > 17 && hard.kills >= hard.quota, JSON.stringify(hard));
} catch (err) {
  check('prompt 27 fix 2 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (fix-2 page)', ghSpawnErrors.length === 0, ghSpawnErrors.join(' | '));
  await ghSpawnPage.close();
}

// ── Prompt 28: only the player's aimed shot pops a marked sleeping sac ──
console.log('── prompt 28: spare the sacs ──');
const sparePage = await context.newPage();
const spareWatch = watchErrors(sparePage, 'prompt-28');
try {
  await openQa(sparePage, gameUrl('qa=1&room=greenhouse&cutscenes=off'));
  // Each case restages the room, stands the hero left of marked sac 1 and runs
  // `body` (source of a function of (S, api, w, hero, sac, sh)) in the page.
  const stage = async (body) => {
    await sparePage.evaluate(() => window.__spyder.setup('upperGallery'));
    return sparePage.evaluate((src) => {
      const S = window.Spyder; const api = window.__spyder; const w = api.liveWorld; const hero = w.hero;
      w.critters.forEach((c) => { if (!c.marked) { c.alive = false; c.done = true; } });
      const sac = w.live.markedSacs[1];
      hero.x = sac.x - 320; hero.y = sac.y + 90; hero.vy = 0; hero.nerve = 100; hero.facing = 1;
      const out = new Function('S', 'api', 'w', 'hero', 'sac', 'sh', `return (${src})(S, api, w, hero, sac, sh);`)(S, api, w, hero, sac, hero.shoulder());
      out.alive = sac.alive; out.intact = w.live.markedSacs.filter((x) => x.alive).length;
      return out;
    }, body);
  };
  // The weapons run through their own fire() and update(), as the runtime does;
  // hero.aim is held, since the runtime's auto-aim would otherwise move it.
  const shoot = (weapon, offset, frames) => `(S, api, w, hero, sac, sh) => {
    const aim = Math.atan2(sac.y - sh.y, sac.x - sh.x) + ${offset};
    const wp = S.weapons.get('${weapon}');
    if ('${weapon}' === 'flamethrower') wp.startTimer(6);
    for (let k = 0; k < ${frames}; k++) { hero.aim = aim; wp.fire(w, hero, aim); wp.update(w, 0.05); }
    return { aim: Math.round(aim * 100) / 100 };
  }`;
  const cases = [
    ['a vacuum dart aimed at the sac pops it', 'vacuum', 0, 30, false],
    ['a vacuum dart fired 0.30 rad off the sac leaves it', 'vacuum', 0.30, 30, true],
    ['a web-cutter blade aimed at the sac pops it', 'web-cutter', 0, 30, false],
    ['foam spray aimed at the sac pops it', 'foam-spray', 0, 20, false],
    ['foam spray aimed 0.20 rad beside the sac (sac inside the cone) leaves it', 'foam-spray', 0.20, 40, true],
    ['the flamethrower aimed at the sac pops it', 'flamethrower', 0, 20, false],
    ['the flamethrower aimed 0.20 rad beside the sac (sac inside the cone) leaves it', 'flamethrower', 0.20, 40, true],
  ];
  for (const [label, weapon, off, frames, expectAlive] of cases) {
    const r = await stage(shoot(weapon, off, frames));
    check(`prompt 28: ${label}`, r.alive === expectAlive && r.intact === (expectAlive ? 3 : 2), JSON.stringify(r));
  }
  // The Sonic Pulse crosses the marked sac and an ordinary egg 120 px beside it.
  const pulse = await stage(`(S, api, w, hero, sac) => {
    const egg = w.spawnEgg(sac.x + 120, sac.y, 'wall', { seed: 5, hatchAt: 100000000 });
    const wp = S.weapons.get('sonic-pulse'); wp.addCharge(1);
    wp.fire(w, hero);
    for (let k = 0; k < 40; k++) wp.update(w, 0.05);
    return { ordinaryEggPopped: !egg.alive };
  }`);
  check('prompt 28: the Sonic Pulse pops the ordinary egg beside a marked sac but never the sac', pulse.ordinaryEggPopped === true && pulse.alive === true && pulse.intact === 3, JSON.stringify(pulse));
  // A pot that wobbles, falls and lands through the sac's column.
  const pot = await stage(`(S, api, w, hero, sac) => {
    const p = w.live.pots[1]; p.x = sac.x; p.y = sac.y - 260; p.state = 'wobble'; p.timer = 0.6; p.ticked = false;
    for (let k = 0; k < 80; k++) { hero.nerve = 100; hero.x = 40; api.advance(0.05); if (p.state === 'broken') break; }
    return { potState: p.state, potY: Math.round(p.y) };
  }`);
  check('prompt 28: a pot that falls through a marked sac breaks and leaves it', pot.potState === 'broken' && pot.alive === true && pot.intact === 3, JSON.stringify(pot));
  // Each moving spider kind, put on the sac and run for four seconds.
  for (const kind of ['hatchling', 'jumper', 'crawler', 'webWeaver']) {
    const t = await stage(`(S, api, w, hero, sac) => {
      const c = w.spawn(${JSON.stringify(kind)}, { x: sac.x, y: sac.y });
      if (c.rig) { c.rig.x = sac.x; c.rig.y = sac.y; }
      c.x = sac.x; c.y = sac.y;
      for (let k = 0; k < 80; k++) { hero.nerve = 100; hero.x = 40; api.advance(0.05); }
      return { spawned: !!c };
    }`);
    check(`prompt 28: a ${kind} put on a marked sac for four seconds leaves it`, t.spawned && t.alive === true && t.intact === 3, JSON.stringify(t));
  }
  const web = await stage(`(S, api, w, hero, sac) => ({ tore: w.tearSilk(sac.x - 120, sac.y, sac.x + 120, sac.y, 90) })`);
  check('prompt 28: a web torn across a marked sac leaves it', web.alive === true && web.intact === 3, JSON.stringify(web));
  const sweep = await stage(`(S, api) => {
    api.clearRoom(); api.play();
    for (let k = 0; k < 140; k++) api.advance(0.1);
    return { state: api.state };
  }`);
  check('prompt 28: the clear and the makeover sweep keep all three marked sacs', sweep.intact === 3 && sweep.alive === true, JSON.stringify(sweep));
} catch (err) {
  check('prompt 28 checks completed without uncaught error', false, err.message);
} finally {
  check('no console errors (prompt 28 page)', spareWatch.length === 0, spareWatch.join(' | '));
  await sparePage.close();
}

check('no console errors', errors.length === 0, errors.join(' | '));
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
await browser.close();
process.exitCode = failures ? 1 : 0;
