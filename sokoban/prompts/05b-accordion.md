# Prompt 05b — The accordion: room to see the active stone

You are changing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 05.** One focused change, asked for by the owner after playing the finished game. Follow it literally; write decisions in `game/NOTES.md` → *Accordion*.

## Why this prompt exists

The owner, playing the build: **the floors are too close together to navigate.** Even in the courtyard the stone above (Lantai I) covers the ground, so he cannot see where to walk. The resting pitch of 2.4 is right for the tower as one shape (title, ending), wrong for a place you walk in.

The owner's decision (confirmed 2026-11-03): **an accordion.** Above the active stone there is one tall opening of sky; the other stones stay compact. When the platform moves to another floor, the opening travels with it: the floor left behind closes up under the one above, the floor arrived at opens. Title and ending keep the even resting stack. Spec: `docs/ART-DIRECTION.md` §13.2 *The accordion* and §13.4 *The gap travels with the platform*.

## Read first

1. `docs/ART-DIRECTION.md` §3, §9, §13.1–§13.5, §13.12.
2. `game/NOTES.md` → the 04b and 05 sections (*Stones critique*, the 04b camera deviation, "a floor at rest shows only its own stone").
3. `world/stone-layout.js`, `render/tower.js`, `world/tower-views.js`, `screens/courtyard.js`, `screens/floor.js`, `screens/elevator.js`, `screens/title.js`, `screens/ending.js`, `tests/stones.test.js`.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`, `game/src/core/`.
- Change nothing else: radii, openings, offsets, breathing, settle, rims of light, niches, places, flow, input. Every existing check must still pass unchanged (`flow.mjs`, `playthrough.mjs`, `rooms-check.mjs`, `themes-check.mjs`, `npm test`).
- Zero raster. Humanized code. No git commits.

## [LOGIC] 1. One function for every stone's height — `world/stone-layout.js`

- `stoneTopY(index, active, gap)`: resting `2.4 × index` (capstone 14.4) plus `gap` for every stone with `index > active`. `active` is 0 for the courtyard, 1–5 for the floors; `active = null` means the resting stack (title, ending).
- `GAP` as one exported constant (start 4.6), plus a portrait value if section 3 shows phones need more.
- During a ride, each stone's lift is a value between 0 and 1 (`lift[i]`), so the height is `resting + gap × lift[i]`; the ride animates the `lift` values (section 2). Everything that stands on a stone (niches, objects, targets, the wanderer, the capstone's figure, crows perched there) follows it.
- Tests: for every active stone, its top-to-next-top distance is `2.4 + GAP` and every other pitch is 2.4; with `active = null` all pitches are 2.4; the platform's clearance test still passes at every point of a ride.

## [ART] + [LOGIC] 2. The ride — `screens/elevator.js`

§13.4. The platform rides the resting distances, 3.2 s per floor. Going **up** from *a* to *b*: the stone above the platform (lifted) **comes down to meet it**, so the platform passes through its opening as it lands on the stack — the stone's `lift` goes 1 → 0 over the time the platform takes to cross that pitch, `easeInOutSine`, with its settle and knock as now; then the next stone, and so on up to *b*. Stones above *b* stay lifted. Going **down**: each stone the platform leaves rises (`lift` 0 → 1) as the platform drops out of its opening. A ride over several floors must read as **one smooth accordion movement**, not a sequence of stops. Skip (any key) jumps every `lift` to its final value.

## [ART] + [LOGIC] 3. Cameras — `world/tower-views.js`, courtyard, floors

- **Courtyard and floors:** the rooms' isometric camera (§3), framed on the active stone, the same as a floor screen now. Drop 04b's raised 20° courtyard camera: with the opening of sky above, it is no longer needed. Stop hiding the other stones: the stones below show (mostly below the frame), and the stone above **peeks across the top 10–15 % of the screen** — the owner confirmed exactly this.
- **Tune `GAP`** against that rule at 1440 × 900, 390 × 844 and 844 × 390: the whole active stone and everything on it (niches, places, the torii, the pavilion roof, captions) visible, no part of the stone above crossing below 15 % of the screen height. Record the numbers in NOTES.
- **Title and ending:** unchanged — resting stack (`active = null`), their 13° cameras. The ending's ride past Lantai V to the capstone closes the stack back to rest during the pull-back.
- Reduced motion: no animated lift; cut with the 0.3 s veil to the final stack.

## [LOGIC] 4. Checks

- `tools/flow.mjs` and `tools/playthrough.mjs` unchanged and passing.
- New `tools/accordion-check.mjs`: for the courtyard and each floor at the three sizes, render and measure from the scene (project the bounds to screen): the active stone's bounds and everything on it are inside the screen, and the stone above occupies no more than the top 15 % and at least the top 5 % (it must peek). Also mid-ride frames at 25 / 50 / 75 % of a 1 → 3 ride: no stone intersects another or the platform.
- `tools/perf.mjs`: courtyard, floor II, a ride — still within `ARCHITECTURE.md` §14.

## [ART] 5. One critique round

Courtyard, Lantai I, Lantai V, a ride mid-way, the title. Question per frame: *can I see where to walk, and do I still feel the tower above me?* Five gaps, fixed, in NOTES.

Replace `review/current/tower/` `courtyard`, `courtyard-caption`, `floor1`, `floor2-progress23`, `floor5`, `elevator`, `elevator-settle`, `phone-courtyard`, `phone-floor`; add `ride-accordion-25`, `ride-accordion-50`, `ride-accordion-75`.

## Done when

- The accordion check passes at all three sizes; flow and playthrough pass unchanged; perf within budget.
- `node tools/review.mjs audit` prints nothing; `.scratch/` emptied.

## Deliverable — then STOP

1. `review/prompts/05b-accordion/sheet.jpg`, ten cells (left = before, right = after where paired): `sebelum · halaman`, `akordeon · halaman`, `sebelum · lantai I`, `akordeon · lantai I`, `akordeon · lantai V`, `akordeon · naik 25 %`, `akordeon · naik 50 %`, `akordeon · naik 75 %`, `akordeon · ponsel halaman`, `judul (tetap rata)`.
2. `review/prompts/05b-accordion/summary.md`: the `GAP` values chosen and why, the accordion check table, flow/playthrough/perf results, the critique, audit result.
3. `node tools/review.mjs gallery`.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-03)

Model policy in `prompts/CLAUDE-CODE.md`. Argon's quota is out until about 2026-11-04 22:00, so every [ART] is Opus's. Runs alone; nothing in parallel.

| Order | Who | Does in 05b |
|---|---|---|
| 1 | **Flash** (agy, `-Scope logic`) | **§1** whole: `stoneTopY`, `GAP` (and its portrait value), per-stone `lift[]` in `render/tower.js`, everything standing on a stone follows it (niches, objects, targets, far objects, halos, rims, the capstone's object, **the figure in black on the capstone**, motes), tests. **§2's [LOGIC]:** the lift schedule driven by the platform's height (up: stone *k*'s lift 1 → 0 while the platform crosses rest(*k*−1) → rest(*k*), `easeInOutSine`; down: the mirror), settle and knock as now, skip snaps every lift, the 5 → 6 ride lowers the capstone so the ending stands on the resting stack; a QA hook that holds a ride at a fraction *p* (the check and the frames need 25 / 50 / 75 %). **§3's [LOGIC]:** the courtyard on the rooms' isometric camera framed on stone 0 like a floor (drop the 20° courtyard elevation), remove the `ceilY` hiding, title and ending at `active = null`, the stack opening and closing with the camera on title → courtyard and ending → courtyard, reduced motion cutting with the 0.3 s veil; **`GAP` tuned by measurement** with the new check at the three sizes, not by eye. **§4** whole: `tools/accordion-check.mjs`, flow, playthrough, rooms, themes, perf, `npm test`. |
| 2 | **Opus** | Every [ART]: the ride's feel (one accordion movement, not a row of stops — the easing shape and any overlap), the final `GAP` values judged on the frames, the courtyard's composition at the isometric camera (torii, pavilion roof, captions), **§5** (critique, the frames into `review/current/tower/`, the ride frames), the sheet's frames, the review. |
| — | **Kimi**, then **Sonnet** (`engineer`) | Backup [LOGIC] if the Flash run fails once (no second Flash try), and small [LOGIC] fixes the [ART] needs. |
| — | **Haiku** (`qa-scout`) | Starts the run, the one background wait, reads the done marker; at the end runs flow, playthrough, rooms, themes, perf, tests, build, the accordion check, the audit, the sheet and the gallery. |

**Rules for the [LOGIC] run (step 1):**

- Flash may edit `world/stone-layout.js`, `tests/stones.test.js`, `render/tower.js`, `world/tower-views.js` and the five screens named in *Read first*; nothing else under `src/` except `dev/qa.js` for the ride hook.
- Do not write any frame into `review/current/` (no `--save`, no `saveCurrent`). The *before* frames for the sheet are in `.scratch/05b-before/` — do not delete that folder. Flash's own scratch is `.scratch/05b-*` apart from that one.
- Add the three ride frames (`ride-accordion-25/50/75`, a 1 → 3 ride held at that fraction) to `tools/shoot-tower.mjs` and a `--sheet05b` that composes the ten cells of *Deliverable 1* (the *sebelum* cells from `.scratch/05b-before/`). Do not run them with `--save` and do not make the sheet.
- Notes: `game/NOTES.md` → *Accordion* (logic decisions, the `GAP` measurements table). *Accordion critique* is Opus's.
- Summary: `review/prompts/05b-accordion/summary.md` with the accordion check table, the flow / playthrough / rooms / themes / perf / test results, the audit result, and a *Left for ART* section.
