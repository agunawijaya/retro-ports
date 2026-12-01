# Brief 20 fix — the painted Greenhouse is over its frame budget

`perf.mjs --room=greenhouse` (Windows node, CPU 17 %): **action mean 10.57 ms, p95 18.80 ms**; makeover mean 5.56, p95 12.40. With blockout art it was mean 2.98, p95 8.0. Budget (ART-DIRECTION §13): ≤ 8 ms per frame. The look is approved; **this is a caching job, not a repaint. The frames must look the same.** Only `game/rooms/greenhouse/art.js` (and, for item 3, the one `sac.draw` line in `game/rooms/greenhouse/room.js`).

## Why it is slow

`drawOnFurniture(g, live, t, mk)` (around line 1628) runs every frame and draws, as vectors, the tomato vines, bench seedlings, hanging-planter foliage, the trellis fig and the two-storey sunflower (two heads, ~40 petals each with its own `createLinearGradient`, 28 stipple rings, a radial disc gradient), over the whole 1920 × 2160 world, not only the camera's 1080 px. The three marked sacs are drawn twice per frame (their entity `sac.draw` set in `room.js`, and again at the end of `drawOnFurniture`), each with a radial gradient and two `fillText` calls.

## What to do (decided)

1. **Cache the plants outside the makeover.** When `plantGrowthOf(mk)` is exactly 0 (dirty) or exactly 1 (clean), and the makeover is not running, draw the plant layer (vines, seedlings, planter foliage, fig, sunflower) **once** into a full-world offscreen canvas (`S.makeCanvas(1920, 2160)`) keyed by growth (0 or 1), with `t = 0`, and per frame only `drawImage` it. Decided: the plants do not sway outside the makeover (indoors, no wind). During the makeover (growth strictly between 0 and 1), keep drawing them live as now.
   - Better still, `drawImage` only the camera's visible band of the cached canvas if the context's transform makes that easy; if it does not, the whole image is fine.
2. **Cache each marked sac + tag as a sprite**, one per sac and per clean/dirty look (the ribbons catch the light in the clean state), and blit it. Keep `drawMarkedSac(g, sac)`'s signature; it now draws from the sprite cache.
3. **Draw the marked sacs once per frame.** The furniture pass re-draws them on top of the trellis on purpose (they must not be hidden). Make the entity draw a no-op for marked sacs (`sac.draw = () => {}` in `room.js`, with a comment saying the furniture pass draws them). Check that popping a marked sac still shows its burst and that it disappears (the furniture pass already skips `alive === false`).
4. Leave `drawFallingPots`, `drawGrowLampBulb`, `drawProps` and the lights as they are, unless the measurement below shows they still matter.

## Prove it

From WSL, one at a time, with Windows node:
`/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe -NoProfile -Command "cd E:\Projects\retro-ports\spyder\game\tools; node perf.mjs --room=greenhouse"` before and after (report both `greenhouse-action` and `greenhouse-makeover` lines); then `node checks.mjs`, `node regress.mjs` (no positional argument), `node review.mjs audit`. Target: action and makeover p95 ≤ 8 ms on blockout's machine terms; report the numbers whatever they are.

Then re-make the sheet the same way Argon did, so the frames can be compared: read `game/tools/review.mjs` (`makeSheet`) and the "Argon art pass" section of `review/prompts/20-greenhouse/summary.md` for how the six cells were staged, and write it to `review/prompts/20-greenhouse/sheet.jpg`. If re-making it needs anything you cannot find, skip it and say so.

Images only in `.scratch/`; empty it at the end. No git commits. Append a dated entry to the Run log of `briefs/20-greenhouse.md`.
