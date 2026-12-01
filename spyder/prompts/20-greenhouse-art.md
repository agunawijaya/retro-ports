# Prompt 20 art — paint the Greenhouse

(Written by Claude Code, the follow-up to `prompts/20-greenhouse.md`.) Prompt 20's [LOGIC] is built and reviewed: Codex built it with blockouts. **You do only its [ART] (A1).** Do not change gameplay, platforms, spawns, the camera, QA states, ids or checks.

## Read first

`prompts/20-greenhouse.md` (A1 and the deliverable), `review/prompts/20-greenhouse/summary.md` ("Left for ART": every blockout to replace), `STORY.md` (row 14), `ART-DIRECTION.md` (all; room bible row 14, §3 lighting, §15 incl. "Where images go"). Then the blockouts: `game/rooms/greenhouse/art.js` (every `// ART: blockout` function) and the greenhouse slot in `game/lib/house-map.js`. Use `game/rooms/attic/art.js` and `game/rooms/basement/art.js` as the approved painting pattern. Look at `reference/screens/` and `review/current/` for the bar.

## Running alongside you — stay out of these

- Another Argon run is painting The Wall: `game/rooms/the-wall/`, `game/lib/bosses/old-grey.js`, and the the-wall slot plus the map's dawn wash in `game/lib/house-map.js`. **Do not edit them.**
- `house-map.js` is shared: re-read it right before each edit, touch only the greenhouse slot, keep each edit small (nothing over about 150 lines), save as you go.
- Delete nothing you did not create. Temporary images only in `.scratch/20-art/`; empty only that folder at the end. Write text files in UTF-8.

## A1 [ART] — what to paint (`game/rooms/greenhouse/art.js`)

Exactly prompt 20's A1. The points that matter most:

1. **Day, not night.** The only room lit by daylight: overcast grey-white through grimy glass when dirty, clear blue-white morning when clean. Paint each state **once** and cache it in tall strips (the world is 1920 × 2160; the camera scrolls vertically only). Per frame, only blit the strips and draw what moves.
2. **The structure:** white-painted iron glazing bars in a lean-to pitch against the house's brick wall on the left; the back wall shows the house's own brickwork and a kitchen window; a brick path floor; the staging tiers, the potting bench, the iron walkway, the hanging planters, the upper galleries, the trellis rungs, the roof catwalk and the ridge vent ledge, all at the exact platform positions in `room.js` (the hero must stand visibly on each).
3. **Plants, dirty:** brown tomato vines, a fig gone wild up the trellis, a dried sunflower head two storeys tall bending over the roof catwalk, terracotta pots in many sizes. One grow lamp (green enamel shade) over the potting bench, with a warm pool.
4. **Webs are the stars:** big sheets across glass panes, silver when backlit by the day.
5. **The six falling pots** (wobble, fall, break) and **the three marked sacs:** a pale silk sac, a faded red ribbon tied in a bow, a small cream tag with "Sleeping. Leave them be? — A." in blue-black ink (Caveat), readable at 1920 × 1080 when the camera is up there. During the makeover and in the clean state, spared sacs stay on the wall and their ribbons catch the light.
6. **Makeover, "Plants unfurl":** the sunflower lifts its head, leaves open in a wave up the trellis, the glass clears pane by pane from the bottom up, the light warms.
7. **Map:** the glass lean-to in the map's ink, tiny pane lines and a pot.

## Rules

- Palette only; saturation only from light; no per-frame blur.
- `innerShadow: 0, rim: 0` on large flat shapes (glass, walls, path, long platforms); draw a lit edge as a line. A 2160 px tall room makes the first-frame GPU stall worse.
- Humanized code. Plain scripts, global `Spyder`, opens from disk.
- Run `node checks.mjs`, `node regress.mjs` (no positional argument) and `node review.mjs audit`. **Do not run `flowtest.mjs` or `perf.mjs`:** Claude Code runs them alone afterwards.
- At least two critique rounds against `reference/screens/` before the sheet.

## Deliverable — then STOP

1. `makeSheet('20-greenhouse', …)`, the six cells from prompt 20: dirty at floor level; dirty at the upper gallery with the three marked sacs (plus one close crop of a tag); action with a falling pot; makeover (plants unfurling); clean, camera at mid height; the results card with "Thank you." For headless shots, add `page.addStyleTag({content:'*{transition:none!important}'})` and take a small warm-up shot first.
2. **Append** a section `## Argon art pass` to `review/prompts/20-greenhouse/summary.md`: what you painted, the critique rounds, the check counts as printed. Do not rewrite the sections above it.
3. `node review.mjs gallery`. Then stop.
