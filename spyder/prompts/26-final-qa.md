# Prompt 26 — Final QA: the whole game, start to every ending

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs alone, after 24 and 25 are approved.** This prompt builds no new features. It proves the game works as one piece and fixes what breaks. Sections are tagged **[LOGIC]** or **[ART]** (art only where a defect is visual).

## Read first

Everything in `CLAUDE.md` "Traps"; `ART-DIRECTION.md` §13 (performance), §15–§16 (QA loop, acceptance checklist); `STORY.md`; every `review/prompts/*/summary.md` "For the architect" and open notes; `game/NOTES.md`; `game/tools/*.mjs`.

## Rules

No new features, no new text (a missing line is reported, not written). Every fix is the smallest that works and is listed. Images only via `review.mjs`/`.scratch/`; audit clean. No git commits. Run browser suites **one at a time** (CLAUDE.md trap).

## Q1 [LOGIC] — The long play-through test (`game/tools/playthrough.mjs`)

A headless run driven by **real input** (keyboard events, not teleports; the QA hooks only to skip waiting where a check says so), from a **fresh save** to each ending:

1. **Speed route:** new game → Prologue → the 12 rooms in map order → After Act 1/2/3 → "Lock up" → The house is clean (A).
2. **Completionist route:** continue from 1 → find all 12 lore items (Free Play is not used) → Basement → Greenhouse **sparing** the three sacs → The Wall → The Helper remembers → Let them live (`open`) → credits → title.
3. **Other branch:** a second fresh save → … → Greenhouse **popping** a sac → The Wall with 11 lore items → The house is clean (B) → no epilogue; then find the 12th item and clear The Wall again → The Helper remembers (the replay rule).
4. **Free Play / Daily:** after 2: one room with each character, one Daily Job, buy one item in the Workshop, check stamps and High Scores updated.

It may use a cheat **only** to win fights faster (a QA damage multiplier), never to skip a room, a trigger or a cutscene; it says so in its output. Print a step list with pass/fail and the time each step took.

## Q2 [LOGIC] — Save and load

- Reload the page at 10 points along route 2 (mid-room, on the map, mid-cutscene, on the results card…): the game resumes sensibly and nothing is lost or doubled (tokens, stamps, lore).
- Old saves: load a save shaped as at prompts 14, 17, 19 and 22 (build them from the migration code's knowledge) — each migrates without errors and keeps its progress.
- Storage blocked or full: the game plays and says once, in the HUD style, that progress will not be kept.

## Q3 [LOGIC] — Performance and memory

- `perf.mjs` on every one of the 15 rooms in `action`, `makeover` and each boss phase: report mean and p95 per state on this machine; anything above 16 ms p95 is a defect to fix; anything above the 8 ms budget is listed with the reason (as 20 did).
- Memory: play the 15 rooms back to back (route 2) and sample the JS heap after each room; it must not grow by more than 15 % from room 3 to room 15. Report the curve.
- Load: cold start to the title card from `file://` on this machine, in ms.

## Q4 [LOGIC] — Offline and portable

- No network request of any kind during a full play (log every request; there must be none beyond `file://`).
- Works in Edge, Chrome and Firefox (Playwright's `firefox` if available; say if not). Any console error or warning is a defect.

## Q5 [LOGIC] + [ART] — Defect sweep

- Walk the **acceptance checklist** (ART-DIRECTION §16) for all 15 rooms with `qa-scout`'s renders (`review/current/<room>/` refreshed by `review.mjs`), and every card and screen.
- Collect every defect from Q1–Q5 in one table (where, what, severity: blocker / visible / minor), fix the blockers and the visible ones (the right crew member for each: core → Codex, room logic → DeepSeek, art → Neon/Opus, small → `engineer`), and leave minors listed for the owner.

## Q6 — Player README

`game/README.md` for players, short: how to open the game (double-click `index.html`), controls (keyboard, mouse, touch, gamepad), what Free Play / Daily / Workshop are, how saves work (per browser), credits. No spoilers about Thomas.

## Deliverable — then STOP

1. `makeSheet('26-final-qa', …)`: one cell per room's clean state (15) and one of each ending's last panel (3) — the contact sheet of the finished game.
2. `writeSummary('26-final-qa', …)`: the play-through step list, save/load results, the perf and memory tables, the browser table, the defect table (fixed / left), who fixed what.
3. `node review.mjs gallery`. Then stop and report to the owner that the game is ready for his decision on committing and publishing (nothing is committed or pushed without him).
