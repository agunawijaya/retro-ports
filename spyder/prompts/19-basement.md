# Prompt 19 — Secret rooms framework and the Basement (Shadow Spider)

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs alone** (it changes the house map, progress and the Attic's results). Sections are tagged **[LOGIC]**, **[ART]** or **[TEXT]**.

## Read first

`STORY.md` (binding: "The secret rooms", the dates, the writing rules), `DESIGN.md` §5.2, §6, `ART-DIRECTION.md` (all, especially the room bible row 13, §3 lighting, §15 incl. "Where images go"); `game/NOTES.md`; `game/lib/house-map.js` (`statusOf` already knows `'secret'`), `game/lib/progress.js`, `game/lib/room-runtime.js`, `game/lib/lighting.js`, `game/lib/hero.js` (`headLamp()`), `game/lib/lore.js`, `game/lib/scrapbook.js`; `game/rooms/attic/` and one finished two-file room (`game/rooms/study/`) as the template.

## Rules

Plain scripts, global `Spyder`, opens from disk. No per-frame blur. Palette only; saturation only from light. Humanized code. Images only through `review.mjs` or `.scratch/`; `audit` clean; `.scratch/` emptied. No git commits. `regress.mjs` identical for the Living Room. `checks.mjs` and `flowtest.mjs` pass (see H1 for the real-time check). Every platform rise ≤ 150 px (the rocking horse in the Attic, 145 px, is the highest proven).

## H1 [LOGIC] — Housekeeping from 17 and 18

1. **flowtest "runs in real time and spiders come"** fails on a busy machine (it failed at commit `690ca7e` too). Make it robust without weakening it: wait until the room's own clock reaches 2.0 s game time (cap 12 s wall clock), then assert the clock is advancing at ≥ 0.5× real time over the next second and that at least one critter exists. Report the before/after on an idle run.
2. **Scrapbook story objects** show the short labels from `STORY.md`'s table ("Family photo stands up"). Show each room's real `storyObject` text from its `room.js` instead (the results-card sentence). Keep the photo-mount art.
3. **Scrapbook cover hint:** "→ to open" (approved line, `STORY.md`).

## L1 [LOGIC] — Secret rooms in the house

- Progress gains `keys: { cellar, garden }` and the house map gains three secret rooms: `basement`, `greenhouse`, `the-wall`. Status rules:
  - `basement`: `'secret'` (not drawn at all) until `keys.cellar`; then `'open'`.
  - `greenhouse`: `'secret'` until `keys.garden`; then `'open'`.
  - `the-wall`: `'secret'` until both are cleared; then `'open'`.
- **The cellar key:** when the Attic's makeover finishes (first time), set `keys.cellar` and add "Found: the cellar key" to the Attic's results card (under the story object, the same style as "Found: <lore item>"). Existing saves with the Attic already cleared get the key on load.
- **The garden door:** the same, from the Basement's makeover: "Found: the garden door".
- **The map, drawn the same ink way:** the Basement as a cellar under the ground floor, reached by a dotted stair from the hall, with a pencil note "the key is on the hook" until cleared. Space for the Greenhouse (a glass lean-to on the garden side of the ground floor) and The Wall (the chimney breast, a narrow column through both floors behind the Living Room fireplace) is reserved and drawn by prompts 20/21 — **here, only draw them when their status is not `'secret'`**, as plain pencil outlines with names; 20 and 21 add their furniture. A newly opened room gets a short note slip on the map, A.'s hand: "There's more house than you think." (once).
- Room order for "Next room" after the Attic: Basement → Greenhouse → The Wall, when open.
- The scrapbook stays 12 rooms (no lore in secret rooms, `STORY.md`).
- QA: `__spyder.grantKeys()` sets both keys; a check proves each status rule, the results-card lines, and the save migration.

## L2 [LOGIC] — The Basement room (`game/rooms/basement/room.js`)

Layout, 1920 × 1080, floor `y = 935`:

| Platform | x | y (top) | Note |
|---|---|---|---|
| Floor | 0–1920 | 935 | Stone, puddles |
| Stair tread 1 | 300–420 | 860 | The cellar stairs come down from top left (the door at the top is the entrance, x 120–240, y 300) |
| Stair tread 2 | 240–360 | 790 | |
| Stair tread 3 | 180–300 | 720 | |
| Stair landing | 60–240 | 650 | |
| Crate stack | 700–860 | 820 | |
| Crate on top | 760–860 | 700 | |
| Jar shelf | 1060–1320 | 590 | A plank shelf; reached from the top crate (rise 110, gap 200) |
| Boiler top | 1460–1700 | 660 | Climbable only while the boiler is cold (dirty state); hot after the makeover |
| Coal heap | 1740–1900 | 860 | |

- **Light** is the mechanic. The only room lights: one caged bulb at (960, 150) whose pool covers x 700–1220 on the floor, the boiler's door glow (dim, red) and the hero's **head lamp**, which in this room becomes a real light: a 34° cone, 560 px long, from `hero.headLamp()` along the aim, added to the LightMap each frame (no blur: the stacked-cone method). The bulb **cuts out** every 11–14 s for 2.2 s (a click and a fizzle; a 0.4 s warning flicker before). During a cut, only the head lamp and the boiler light the room.
- **Shadow Spider** (`game/lib/spider-types/shadow.js`, registered like the others): a crawler-sized spider (scale 1.05) whose body opacity follows the light at its position: ≤ 0.08 in darkness, full in any light (sample the LightMap or test against the light shapes, cheap). Its two eyes always show as dim red points (so it is fair). In darkness it moves fast (speed ×1.4) and stalks toward the hero; in light it **freezes for 0.5 s**, then flees toward the nearest dark area. It can always be hit, lit or not. 3 HP. Bite like a crawler.
- Spawns (18 total): 6 Shadow, 4 Wall Crawlers, 4 String Spiders (from the joists), 3 egg sacs (hatchlings) on the boiler pipes and under the stairs, plus the Weaver-made webs from prompt 13 are **not** used here. 7 webs: across the stair rail, between the joists (2), the shelf corner, the boiler pipes, the coal chute, the window well (a tiny high window at x 1500–1620, y 220–300, grey-blue night).
- **Rules:** clean threshold 85 % silk. Extra goal on the work order: "Kick the boiler — twice" (the chalk line from `STORY.md`): the hero stands at the boiler door (x 1500–1560) and presses Down twice; the second kick lights it **only if** the room is clear; before that, a cough of soot and a clang. This kick starts the makeover. Until then the clean state is not reached even at 100 %.
- **Makeover beats:** the boiler roars to life (orange light swells from its door, pipes tick), the caged bulb steadies and warms, the window well clears, the stairs' webs fall, and the garden door at the top of the outside steps (x 1640–1800, y 260–420, reached by an outside stair seen through a low arch) unbolts with a heavy thunk.
- Story object and lines: from `STORY.md`, row 13. The chalk line is on the boiler door, readable in the dirty state.
- QA states: `dirty`, `action`, `blackout` (bulb cut, a Shadow Spider caught half in the head-lamp cone), `makeover`, `clean`, `results`.

## A1 [ART] — The Basement (`game/rooms/basement/art.js`)

Follow the room bible: "Single caged bulb, boiler glow; crates, boiler, stairs." Damp, low, close: the ceiling joists sit at y 120–170 and the room should feel lower than any other. Stone floor with flag joints and two puddles that catch the bulb; whitewashed brick walls gone grey-green with damp and a tide line; wooden stairs with a worn rail; a cast-iron boiler with riveted plates, a round door with a mica window, pipes running up into the joists; crates stencilled "ASHWORTH — FRAGILE"; a shelf of jars (one labelled in A.'s hand "plums 1979"); coal heap under a chute; the empty key hook with its "CELLAR" label beside the boiler. Clean state: the boiler glowing warm, dry bricks, the stairs' worn treads lit. Darkness must be **deep but readable** (value 8–12 % in the corners, never pure black; ART-DIRECTION §3).
- The Shadow Spider: the standard rig, body painted in near-black plum with a faint oily sheen that only shows in light, chevrons in deep oxblood; the eyes two small dim red points with a 1 px warm halo.
- The head-lamp cone: warm white, soft edge from stacked cones, a small bright disc where it hits a wall, dust in the beam.
- Map: the cellar drawn in the map's ink with the dotted stair and the pencil note.

## Deliverable — then STOP

1. `makeSheet('19-basement', …)`, six cells: Basement dirty; action with the head lamp and a lit Shadow Spider; `blackout`; makeover (boiler roaring); clean; the house map with the cellar open (and the Attic results card with "Found: the cellar key" as an inset or a seventh cell).
2. `writeSummary('19-basement', …)`: the H1 before/after, any platform adjusted (≤ 40 px, with reason; test every jump with the real hero physics — the crate → shelf gap is the one to watch), check counts as printed, regression, flowtest, audit, who did [LOGIC], [ART], [TEXT]; any extra line written (for the architect).
3. `node review.mjs gallery`. Then stop.
