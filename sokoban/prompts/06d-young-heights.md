# Prompt 06d — The young towers never stand taller than Menara Hening

You are fixing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 06c. Small and focused.** Decisions go to `game/NOTES.md` → *Young towers*.

## Why this prompt exists

Claude Code's review of 06c found it: at rest, Menara Benih stands at y 19.2 and Menara Tunas at 16.0, both taller than Menara Hening's capstone (14.4). The spec (`ART-DIRECTION.md` §13.13) says the young towers are never taller. The architect's spec miscounted the capstone; the title hides it today by squeezing the young stacks ad hoc. The spec is now corrected: **resting pitch 1.2** for the young towers and their **base stones 0.6 below** the Halaman, so the resting tops are Benih 13.8 and Tunas 11.4. In play, the accordion opens the stack as before.

## Read first

`docs/ART-DIRECTION.md` §13.2 (*The accordion*), §13.13 (the *Resting pitch* row), §13.14 · `review/prompts/06c-base-stones/summary.md` · `world/stone-layout.js` (`TOWERS`, `stoneTopY`), `world/tower-views.js` (the title's young-stack squeeze), `world/places.js` (the bridges).

## Hard rules

Do not modify `reference/`, `docs/`, `original/`, `src/core/`. Menara Hening unchanged. All existing checks pass unchanged. Humanized code; no git commits.

## [LOGIC] + [ART] 1. The numbers

- `TOWERS.benih` and `TOWERS.tunas`: resting pitch 1.2; base stone top at y −0.6 (relative to the Halaman), so every stone, niche, capstone and the bridge's far end follow.
- Remove the title's ad-hoc squeeze of the young stacks: the title now shows the true resting stack.
- The accordion `GAP` of both young towers grows by 0.4 (desktop and portrait), so the open floors look as in 06c; confirm with `accordion-check.mjs` and record the values.
- **Bridges:** the seven stepping stones now descend gently from the Halaman's rim to the base stone (0.6 over seven stones); the walk across stays 2.4 s.
- At rest, nothing touches: add a test that, for every young-tower stone at rest, the highest point of its niches (object at 0.6 ×, back stone, rim caps) stays below the underside of the stone above at that radius.

## [LOGIC] 2. Checks

- New in `tests/stones.test.js`: resting top of each tower's capstone; Benih and Tunas below Hening's.
- `flow.mjs`, both young-tower playthroughs, `accordion-check.mjs`, `phone-check`, `perf.mjs`: pass.

## [ART] 3. One look

Title, Halaman with both bridges, Benih base stone, a Benih floor. Question: *Menara Hening is clearly the tallest; the young towers are younger and lower, still the same family.* Note what you changed.

## Deliverable — then STOP

1. `review/prompts/06d-young-heights/sheet.jpg`, six cells: `06c · judul`, `06d · judul`, `06c · halaman`, `06d · halaman (jembatan menurun)`, `06d · batu dasar benih`, `06d · lantai benih`.
2. `review/prompts/06d-young-heights/summary.md`: the resting tops as built, the new `GAP` values, check results, audit result.
3. `node tools/review.mjs gallery`.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-06)

Model policy in `prompts/CLAUDE-CODE.md`; as in 06b and 06c.

| Order | Who | Does in 06d |
|---|---|---|
| 1 | **Flash** (agy, `-Model gemini-3.8-flash-high -Scope logic`) | §1's numbers (pitch, base height, the squeeze removed, `GAP` +0.4, the descending stepping stones, the at-rest clearance test) and §2. |
| 2 | **Argon** (agy, `-Scope art`) | §3: the one look, any small fix it needs, the frames and the sheet. |
| — | **Opus** | One review; the [ART] if Argon is out of quota. |
| — | **Kimi**, then **Sonnet** (`engineer`) | Backup [LOGIC]. |
| — | **Haiku** (`qa-scout`) | Runs both, one after the other. |

**Rules:**
- **Run every check yourself and report each result in the summary with the tool's own line.** That means §2's list **and** `playthrough.mjs` for Hening, `--tower benih` and `--tower tunas`. In 06b and 06c the young playthroughs were reported but not run.
- The sheet's `06c · …` cells are in `.scratch/06d-before/` (`title-three-towers.jpg`, `halaman-bridges.jpg`); do not delete that folder.
- Flash writes no frame into `review/current/` and makes no sheet.
