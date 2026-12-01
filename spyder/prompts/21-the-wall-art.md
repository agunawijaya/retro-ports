# Prompt 21 art — paint The Wall and Old Grey

(Written by Claude Code, the follow-up to `prompts/21-the-wall.md`.) Prompt 21's [LOGIC] is built and reviewed: DeepSeek built it with blockouts. **You do only its [ART] (A1).** Do not change gameplay, the boss's phases, timers, damage, spawns, QA states, ids or checks.

## Read first

`prompts/21-the-wall.md` (A1 and the deliverable), `review/prompts/21-the-wall/summary.md` ("Left for ART": twelve blockouts to replace), `STORY.md` (all; row 15 and "The Wall is not a villain's lair"), `ART-DIRECTION.md` (all; room bible row 15, §3, §7, §15 incl. "Where images go"). Then the blockouts: `game/rooms/the-wall/art.js`, the drawing functions in `game/lib/bosses/old-grey.js` (every `// ART: blockout`), and the the-wall slot in `game/lib/house-map.js`. Use `game/lib/bosses/spider-queen.js` and `game/rooms/attic/art.js` as the approved painting pattern. Look at `reference/screens/` and `review/current/` for the bar.

## Running alongside you — stay out of these

- Another Argon run is painting the Greenhouse: `game/rooms/greenhouse/` and the greenhouse slot in `game/lib/house-map.js`. **Do not edit them.**
- In `old-grey.js`, edit **only drawing code**. Leave its update, damage, phase and spawn logic exactly as it is.
- `house-map.js` is shared: re-read it right before each edit, touch only the the-wall slot and the house-wide dawn wash, keep each edit small (nothing over about 150 lines), save as you go.
- Delete nothing you did not create. Temporary images only in `.scratch/21-art/`; empty only that folder at the end. Write text files in UTF-8.

## A1 [ART] — what to paint

Exactly prompt 21's A1. The points that matter most:

1. **The room (`art.js`, painted once and cached):** inside the chimney breast. Soot-black bricks in Flemish bond, old plaster where the Living Room side shows through, the back of the iron fireback with a cast relief of a tree, the flue rising out of frame into darkness. The hearth floor, the rubble steps, the ledges and the mantel beam at the exact platform positions in `room.js`.
2. **The cliff of silk:** the back wall as layered sheets and tubes, grey and cream, ancient, catching the low amber glow from the hearth. The silk curtain over the sleeping boss in phase 1.
3. **The six pods:** round silk chambers the size of an armchair, each with a faint warm glow inside (the Queen's glow), going dark when destroyed.
4. **Old Grey:** the standard rig at scale, a dusty grey-brown body like an old coat, chevrons faded almost white, thick slow legs, clouded pale eyes (half-blind). **Old and tired, not monstrous:** soft edges, no fangs bared, a slow breath in the abdomen. The dim amber under-glow when it settles. The sweep telegraph as a soft shadow on the platform.
5. **Phase 3 and dawn:** cracks of warm white-gold light through the bricks, dust in the shafts, the dust trickle before each falling brick and the brick itself.
6. **The leaving and the makeover:** Old Grey lifting its head toward the light and climbing up the flue, the stream of spiders following it. Then the light grows until the whole hollow is lit, the silk falls away in sheets, and the family portrait shows: four figures, a tall man, a woman, a boy of about eight holding the hand of a smiling woman in a cardigan, painterly, no detailed faces.
7. **Map:** the chimney column through both floors, inked, with a tiny crack line; after The Wall is cleared, every room's wash warms at once ("house-wide dawn").

## Rules

- Palette only; saturation only from light; no per-frame blur. The dawn shafts are stacked translucent shapes, not filters.
- `innerShadow: 0, rim: 0` on large flat shapes (walls, silk sheets, floor, beam); draw a lit edge as a line.
- `perf.mjs`: no frame above 16 ms in any phase. Cache what does not move.
- Humanized code. Plain scripts, global `Spyder`, opens from disk.
- Run `node checks.mjs`, `node regress.mjs` (no positional argument) and `node review.mjs audit`. **Do not run `flowtest.mjs` or `perf.mjs`:** Claude Code runs them alone afterwards.
- At least two critique rounds against `reference/screens/` before the sheet.

## Deliverable — then STOP

1. `makeSheet('21-the-wall', …)`, the eight cells from prompt 21: dirty; `nests`; `wake`; `settle`; `light`; `leaving`; clean with the portrait; the house map with every room warm. For headless shots, add `page.addStyleTag({content:'*{transition:none!important}'})` and take a small warm-up shot first; hold the boss phase note's hide timer for its shot.
2. **Append** a section `## Argon art pass` to `review/prompts/21-the-wall/summary.md`: what you painted, the critique rounds, the check counts as printed. Do not rewrite the sections above it.
3. `node review.mjs gallery`. Then stop.
