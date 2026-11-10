# Prompt 06a — Microban and Mas Microban: import and prove every room

You are extending the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, first of the young-towers work. Everything here is [LOGIC]; no visual work.** Follow it literally; write decisions in `game/NOTES.md` → *Sets*.

## Why this prompt exists

The owner adds David W. Skinner's **Microban (155)** and **Mas Microban (135)** as two young towers, Menara Benih and Menara Tunas (`docs/GAME-DESIGN.md` §4.3, `docs/ART-DIRECTION.md` §13.13). The helper and Mimpi need a stored, verified solution for every room, and the tower design depends on that. This prompt brings the 290 rooms in and proves each one; prompt 06b builds the towers only after that.

## Read first

1. `docs/ARCHITECTURE.md` §4 (all, including the new §4.5), §5, §6, §8, §11, §12.
2. `docs/GAME-DESIGN.md` §4.3.
3. `game/NOTES.md` → *Solver* (the 2026-10-30 rewrite and its numbers), `tools/import-rooms.mjs`, `tools/solve.mjs`, `src/data/solutions.js`.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`. `src/core/` only for a proven bug, with a test.
- The 1984 rooms stay git-ignored. The two sets, their source note and `CREDITS.md` are **meant to be committed** (§4.5): do not put them under any git-ignored path.
- Never alter a level's layout. If a downloaded level fails validation, report it with the reason; do not "fix" it.
- Humanized code. No git commits.

## [LOGIC] 1. Get the sets — `game/src/data/sets/`

- Download both sets from the source in `ARCHITECTURE.md` §4.5 (or Skinner's own pages if that one is unreachable). Keep the files exactly as downloaded (`microban.xsb`, `mas-microban.xsb`; if the source gives another format, keep it and also write the `.xsb`).
- `SOURCE.md`: URL(s), date, SHA-256 of each file as downloaded, the author's terms quoted, and the level count found.
- `game/CREDITS.md`: the 1984 game (Thinking Rabbit / Spectrum HoloByte, the owner's own copy, personal use), **Microban and Mas Microban © David W. Skinner**, with the terms and the URL, the fonts (SIL OFL), Three.js (MIT). Link it from `game/README.md`.
- If the network is unreachable from the build machine, stop and ask the owner to place the two files there; do not type levels from memory.

## [LOGIC] 2. Import — `tools/import-sets.mjs`

- Parse XSB (`#` wall, ` `/`-`/`_` floor, `.` target, `$` object, `*` object on target, `@` start, `+` start on target; titles and comments ignored; blank-line separated). Trim as `import-rooms.mjs` does.
- Validate each with `validateLevel`; assert **155** and **135**; write `src/data/sets.generated.json` `{ benih: [...], tunas: [...] }` (committed — it holds only Skinner's levels).
- `src/data/sets.js`: loads it, exposes `room(tower, n)` with the original numbering (1-based, the author's order).
- Report per set: count, the largest board (rows × cols), objects per room (min / median / max), any level that failed and why.
- Tests: the parser on a hand-written XSB covering every symbol; the counts; every room has objects = targets.

## [LOGIC] 3. Solve and verify — `tools/solve.mjs --set benih|tunas`

- Same solver, same §6.2 budgets, all cores. Verify every solution with `replayLurd` before writing `src/data/sets-solutions.json` `{ benih: { "1": { lurd, steps, pushes, weight, ms } … }, tunas: { … } }` (committed).
- For rooms the solver does not solve: a solution from the author's published solutions or another source the owner names, verified the same way and stored with `source`. List every such room.
- `src/data/solutions.js` reads these too, so the helper and Mimpi need no change beyond knowing the tower.
- **Done means 290 of 290 verified.** If any remain unsolved after the budgets and the fallback, stop and report the list to the owner; 06b does not start until they are settled.

## [LOGIC] 4. Fit check — `tools/sets-check.mjs` (Playwright, `?qa=1`)

Before any tower exists, open each of the 290 rooms through the existing room screen (a QA hook `room('benih', n)` / `room('tunas', n)` is enough) and record: loads with no console errors, gate found (or the fallback used), framing fits at 1440 × 900 and 390 × 844, draw calls, `solve()` plays to the results. Rooms that look wrong for their size (too small in the frame, a gate that does not fit) are listed for 06b; do not change the room screen here.

## Done when

- 155 + 135 imported, validated, tested; 290 of 290 solutions verified (sources listed for any not from the solver).
- The fit check has run on all 290; its table is in the summary.
- `CREDITS.md`, `SOURCE.md`, README link in place.
- `npm test` passes; existing `flow.mjs` and `playthrough.mjs` still pass; `node tools/review.mjs audit` prints nothing; `.scratch/` emptied.

## Deliverable — then STOP

1. `review/prompts/06a-sets-import/sheet.jpg`, four cells: `Microban 1–155` and `Mas Microban 1–135` as 2D schematic grids (as in prompt 00: walls `#8f8ab8`, floor `#f2ece4`, targets rings, objects hexagons, start dot; each labelled with its number and `langkah/dorongan`), split over the four cells as needed (e.g. 1–80, 81–155, 1–70, 71–135).
2. `review/prompts/06a-sets-import/summary.md`: source and checksums, counts, board-size statistics, the solve table (per set: solved by solver, by fallback with source, time), the fit-check table with the rooms flagged for 06b, test counts, audit result.
3. `node tools/review.mjs gallery`.

Then stop. Do not start 06b.

## Pembagian kerja (Claude Code, 2026-11-05)

All of 06a is [LOGIC]; the sheet is a 2D schematic of data, not art.

| Who | Does in 06a |
|---|---|
| **Flash** (agy, `-Model gemini-3.8-flash-high -Scope full`: the whole prompt, because nothing in it is [ART]) | §1–§4 and the deliverable, including the schematic sheet through `review.mjs`. |
| **Opus** | The review. Also the solver itself, if §3 leaves rooms unsolved and the solver needs work (the solver is Opus's by the model policy). |
| **Kimi**, then **Sonnet** (`engineer`) | Backup if the Flash run fails once. |
| **Haiku** (`qa-scout`) | Starts the run, the one background wait, reads the done marker; at the end the gallery. |

Rules: write nothing into `review/current/`; scratch `.scratch/06a-*` only; `src/core/` only with a test, as above.
