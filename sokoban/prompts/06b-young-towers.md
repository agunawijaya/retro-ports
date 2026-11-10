# Prompt 06b — Menara Benih and Menara Tunas

You are extending the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 06a is approved (290 of 290 rooms verified).** Follow it literally. When something is unclear, choose what keeps the approved look of Menara Hening and the rooms, and write the decision in `game/NOTES.md` → *Young towers*.

## Why this prompt exists

Two young towers for David W. Skinner's beginner sets, beside Menara Hening, reached from the Halaman over bridges: Menara Benih (Microban, 155 rooms, morning) and Menara Tunas (Mas Microban, 135 rooms, evening). Spec: `docs/ART-DIRECTION.md` **§13.13** (and §13.2 for the stone profile and the accordion, §13.3 for the courtyard), `docs/GAME-DESIGN.md` **§4.3**, `docs/ARCHITECTURE.md` **§4.5**.

## Read first

1. `docs/ART-DIRECTION.md` §3, §5, §9, §13 (all), §14, §15.
2. `docs/GAME-DESIGN.md` §4, §5, §7.
3. `docs/ARCHITECTURE.md` §4.5, §7, §8, §10, §14.
4. `review/prompts/06a-sets-import/summary.md` (the rooms flagged by the fit check), `game/NOTES.md` (04b, 05, 05b, 05c, 05d sections), `world/stone-layout.js`, `render/tower.js`, `world/places.js`, `screens/courtyard.js`, `floor.js`, `elevator.js`, `records.js`.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`, `src/core/`.
- **Reuse, do not fork:** the young towers are built from the same stone, niche, platform, accordion, ride and floor code as Menara Hening, parameterised by tower (a `TOWERS` table in `stone-layout.js`: Hening, Benih, Tunas). No copied screen modules.
- Menara Hening, its 50 rooms, its progress and its ending behave exactly as now: `flow.mjs`, `playthrough.mjs`, `accordion-check.mjs` pass unchanged.
- Zero raster; no new fonts; Indonesian copy exactly as in the docs; humanized code; no git commits.

## [LOGIC] 1. Towers as data — `world/stone-layout.js`, `state/progress.js`

- `TOWERS.hening` (today's numbers), `TOWERS.benih`, `TOWERS.tunas` with every number of §13.13: stone count, niches per stone, radii, opening, offset, thickness, pitch, niche radii, object scale, `GAP`, mood range, base-stone position relative to the Halaman.
- Room addressing `{ tower, n }` everywhere a room is identified (room screen, results, records, helper, Mimpi, QA hooks); `tower: 'hening'` is the default so all existing calls keep working.
- Progress (§4.5): `towers.benih / towers.tunas` with solved records per mode, `stonesLit`, `top`; open rule of `GAME-DESIGN.md` §4.3 (in order within a stone; next stone at 10 of 15; both towers open from the start). Migrate the current progress object without loss; tests for the open rule, the migration and storage disabled.

## [ART] 2. The young towers and their base stones

§13.13 exactly: the scaled lathe stones, 15 niches at 24° with the 0.6 × theme objects, the lean, breathing, rims of light, the small capstones with the lotus bud (Benih) and the young pine (Tunas) and how each lights when its set is complete; the base stones with torii, credit stele (its two engraved lines) and the bridge. Benih in morning moods, Tunas in evening moods. Judge at floor distance and from the courtyard: younger and smaller than Menara Hening, unmistakably the same family, never taller.

## [ART] + [LOGIC] 3. Bridges and the Halaman

- Two places on the Halaman's back rim, **Jembatan Benih** (left) and **Jembatan Tunas** (right) — choose cells that do not collide with the existing places and record them; keys `6` / `7`; captions as for the other places.
- Walking across: seven level, free-floating stepping stones; Enter on the activation tile walks the wanderer over in 2.4 s (skippable), the camera following, into the base stone's small courtyard. Walking back the same way.
- The Halaman's faint grid (§13.3) and the accordion check still pass; the courtyard must not get crowded — if the two bridges and three towers make it so, say what you changed in NOTES.

## [ART] + [LOGIC] 4. Floors, ride, records, results

- Floor screen and ride for the young towers through the same modules: 24° orbit steps, the closer camera, their own `GAP` measured by the accordion rule (extend `accordion-check.mjs` to both young towers at the three sizes).
- Completing a set: the top lights as §13.13 says (no cut-scene).
- HUD place line `BENIH · BATU 03 · RUANG 037`; results as now (the next room or the floor).
- Batu Catatan: tabs **Hening · Benih · Tunas** (← → or tap), each with its stones as pages.
- Mimpi may pick any room the player has seen in any tower; the helper works in the young towers' rooms.
- The rooms flagged by 06a's fit check: fix their framing or gate fallback in the room screen in a way that keeps Menara Hening's rooms identical (prove it: `rooms-check.mjs` unchanged on the 50).

## [ART] 5. The title

The three towers in one composition (§13.13): Menara Hening in front and centre, Benih back-left and Tunas back-right, smaller and paler in the mist, rims of light showing progress in all three. Re-frame only as much as needed; the title must still read as calm.

## [LOGIC] 6. Checks

- `tools/flow.mjs`: add — Halaman → `6` → Jembatan Benih → across → torii → platform → Benih stone 1 → room 1 → `solve()` → results → next room; solve 10 rooms of stone 1 by script → stone 2 opens; Batu Catatan Benih tab shows them; back across the bridge → `7` → Tunas the same with 2 rooms; reload keeps all; storage disabled plays and forgets.
- `tools/playthrough.mjs --tower benih` and `--tower tunas`: every room in order through the real input path from the built file, `solve()` each, until the top lights; zero network requests, zero console errors. Report per room.
- `tools/perf.mjs`: the title (three towers, all lit), the Halaman, a Benih floor, a Tunas floor, a ride — draw calls ≤ 150, frame time within §14.
- `tools/memory-check.mjs`: add 20 changes between young-tower rooms and back; no growth.
- `npm test` passes; `npm run build` single file ≤ 3 MB and opens from disk.

## [ART] 7. Critique — at least 3 rounds

Title, Halaman with both bridges, Benih and Tunas base stones with their steles, a Benih floor (morning), a Tunas floor (evening), both tops lit, one small room of each set, phone courtyard and phone floor. Per round: same palette and kit, nothing taller or louder than Menara Hening, the bridges inviting, the credits legible. Five gaps per round in NOTES, fixed, re-rendered.

Keep the latest frames in `review/current/young/`: `title-three-towers`, `halaman-bridges`, `benih-base`, `tunas-base`, `benih-stele`, `benih-floor`, `tunas-floor`, `benih-top-lit`, `tunas-top-lit`, `benih-room001`, `tunas-room001`, `phone-halaman`, `phone-benih-floor`.

## Done when

- Both playthroughs pass (155 / 155 and 135 / 135), flow passes with the new steps and with storage disabled, Menara Hening's checks pass unchanged.
- Perf and memory within budget; build ≤ 3 MB from disk.
- 3 critique rounds documented; credits visible in the game, README and `CREDITS.md`.
- `node tools/review.mjs audit` prints nothing; `.scratch/` emptied.

## Deliverable — then STOP

1. `review/prompts/06b-young-towers/sheet.jpg`, twelve cells: `judul · tiga menara`, `halaman · dua jembatan`, `batu dasar benih`, `prasasti · microban`, `batu dasar tunas`, `prasasti · mas microban`, `benih · lantai (pagi)`, `tunas · lantai (sore)`, `benih · puncak menyala`, `tunas · puncak menyala`, `ruang benih 001`, `ponsel · halaman`.
2. `review/prompts/06b-young-towers/summary.md`: the `TOWERS` table as built (any deviation from §13.13 with the reason), the bridge cells, the open rule as implemented, the flow and both playthrough tables, perf and memory, the critique per round, test counts, build size, audit result.
3. `node tools/review.mjs gallery`.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-06)

Model policy in `prompts/CLAUDE-CODE.md`. Argon's quota should be back (it was out until about 2026-11-04 22:00).

| Order | Who | Does in 06b |
|---|---|---|
| 1 | **Flash** (agy, `-Model gemini-3.8-flash-high -Scope logic`) | Every [LOGIC]: §1, the logic of §3 and §4 (places, keys, the walk across, the young towers' floors and rides through the same modules, records tabs, room addressing, Mimpi and the helper, the flagged rooms' framing), §6 whole. Every [ART] item as a labelled blockout at the §13.13 numbers. |
| 2 | **Argon** (agy, `-Scope art`) | Every [ART]: §2, the look of §3 and §4, §5, §7 (the three critique rounds, the frames, the sheet), on the [LOGIC] code as it is. |
| — | **Opus** | One review at the end; builds the [ART] if Argon is out of quota (the policy's fallback). |
| — | **Kimi**, then **Sonnet** (`engineer`) | Backup [LOGIC] if the Flash run fails once. |
| — | **Haiku** (`qa-scout`) | Runs both, one after the other, with one background wait each; reads the done markers; the gallery at the end. |

**Rules:** Flash writes no frame into `review/current/` and makes no sheet. Notes: `game/NOTES.md` → *Young towers* (logic) is Flash's; *Young towers critique* is Argon's. Scratch: `.scratch/06b-logic-*` (Flash), `.scratch/06b-art-*` (Argon); delete only your own.
