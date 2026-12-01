# Brief 17 fix 1 — lore items the hero can actually reach (engineer)

Prompt 17's [LOGIC] was built by Agy Flash. The review found three bugs the checks did not catch, because the check teleports the hero onto the item. Fix them, and make the check prove reachability instead.

Read first: `prompts/17-lore-scrapbook.md` (L1), `game/lib/lore.js` (the `LoreItem` class), `game/lib/room-runtime.js` (search `currentLore`, `startMakeover`, `updateMakeover`), `game/tools/checks.mjs` (section "Prompt 17"), each room's `layout.lore`, `layout.platforms` and `layout.bounds`.

## Running alongside you — stay out of these

- Agy (Argon) is painting 17's art: it creates `game/lib/lore-art.js` and edits `game/lib/scrapbook.js`, `game/lib/house-map.js`, the scrapbook/results styles in `game/css/hud.css`, and `game/index.html`. **Do not edit any of those.**
- A second Agy run is editing `game/cutscenes/scenes.js`. **Do not edit it.**
- In `lore.js`, edit only the `LoreItem` class and the public `S.lore` object, not the blockout draw functions.
- Delete nothing you did not create (except the fallback strip in task 4). Text files in UTF-8. Temporary images only in `.scratch/17-fix/`, and empty only that folder at the end.

## Tasks

1. **The makeover hands over its item.** During the makeover the hero gets no input (`hero.update(dt, {}, …)`, `room-runtime.js` ~1221), so a `hiddenBy: 'makeover'` item (Upstairs Hallway, Kid's Bedroom) can never be walked into. That is a gameplay decision already made: reveal the item when the makeover's sweep passes its x (`mk.sweepX >= item.x`). About 1.0 s later, collect it the same way a pickup does (`collect()`: chime, +200, the 3 s line, the flip to the HUD), with no hero movement. It must be collected before the results cue (5.2 s), so the results card shows "Found: …". The other three kinds keep "walk into it".
2. **Revealed items fall to where the hero can stand.** For `web`, `breakable` and `prop`, the item starts at `layout.lore.x/y`, which is its hiding place (the drawer, the cushion, the web). On reveal it drops under gravity (about 2400 px/s², one small bounce, settled within about 0.6 s). It comes to rest on the highest surface below it that spans its x: a top in `layout.platforms`, or the floor the hero walks on. Collection then works with the existing 45 px radius when the hero stands on that surface at the item's x. Check what `hero.y` is when standing (feet or not) and make the rest point agree with it.
3. **Never cut a quote in half.** `firstSentence` splits on `[.?!]` followed by whitespace, so the Master Bedroom letter shows `A thin letter, 1984: "We can't come this year either.` with an open quote; the Front Porch postcard, the Living Room whistle and the Upstairs Bathroom hairbrush break the same way. Split only outside quotation marks. A sentence that contains a quote runs to the end of the quote.
4. **Remove 18's fallback Memories strip.** Prompt 18 put a replay strip in the pause card and the How-to-play card, because 17 had not landed. 17 has landed, and its scrapbook Memories page is the place prompt 18 names. Remove the strip's DOM and its JS (in `game/cutscenes/player.js` and `game/main.js`; not `scenes.js`). Keep `Spyder.cutscenes.memories()` and `play()`. If the strip's CSS is in `hud.css`, leave it and list the selectors in your report. Make sure the scrapbook's Memories page reads `memories()` each time the scrapbook opens, so a cutscene seen a minute ago shows up.
5. **Route the art through hooks.** `LoreItem.draw` should call `S.lore.DRAW_FNS[this.id]`, `S.lore.drawGlint(ctx, x, y, size)` and a new `S.lore.drawFlip(ctx, x, y, progress, id)`. The current bone rectangle moves into the default `drawFlip`. Then `lore-art.js` can replace all three without touching `lore.js`.
6. **Checks** (replace the teleport check in `checks.mjs`):
   - For each of the 12 rooms, reveal the item (`__spyder.revealLore()`), step about 1.5 s of sim, and assert it rests on the floor or on a platform top that spans its x (within 2 px). Name any room that fails and the surface it should have reached.
   - Then stand the hero on that surface at the item's x, step 0.05 s, and assert it is collected and saved.
   - For the two makeover rooms: `clearRoom()`, step 5.5 s with no input, and assert the item is collected and the results card shows "Found: …".
   - The Master Bedroom's `firstSentence` has an even number of `"` characters.
   - The pause and How-to-play cards contain no Memories strip. After `progress.markCutsceneSeen('prologue')`, the scrapbook's Memories page lists the prologue as seen.
7. Run `node checks.mjs` and `node regress.mjs` (no positional argument). The Living Room must stay identical. **Do not run `flowtest.mjs`:** two Agy jobs are rendering on this machine, and Claude Code will run it alone once every job is done.

## Report

Files changed. Where each of the 12 items now comes to rest: room, surface, rest x/y. The check totals and the regress verdict line, exactly as printed. Anything you could not do, and why.
