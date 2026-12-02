# Prompt 27 — Prove the Greenhouse can be finished, then prove the endgame by play

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs alone.** Prompt 26's play-through stopped in the Greenhouse (the bot could not get from the roof catwalk to the end), so The Wall, both later endings, the replay rule and Free Play / Daily / Workshop were never reached in one played run. This prompt closes exactly that gap. Sections are tagged **[LOGIC]**.

## Read first

`review/prompts/26-final-qa/summary.md` (the defect table and "Codex: routes 2–4"), `review/prompts/26-final-qa/playthrough-final.log`, `prompts/20-greenhouse.md` (the platform table), `game/rooms/greenhouse/room.js`, `game/lib/hero.js` (`PHYS`), `game/tools/playthrough.mjs`.

## Rules

No new features, no new text, no [ART]. Images only via `review.mjs`/`.scratch/`; audit clean. No git commits. Browser suites one at a time.

## R1 — Is every Greenhouse platform reachable by a player? (`game/tools/reach.mjs`)

- Build a reachability graph from the room's **real** `platforms` and the hero's **real** `PHYS` (run speed, jump speed, gravity, coyote time; short hops allowed): an edge A → B exists if a jump (or a drop) from somewhere on A lands on B without passing through a solid. Simulate it with the hero's own update step, not a formula.
- Start from the floor. Report every platform that is **not** reachable, and every marked sac / ordinary sac / web / spider spawn that cannot be hit from any reachable place (the dart's real range and the aim limits).
- Run it on **all 15 rooms** (cheap once written) — the Greenhouse is the one we suspect, but prove the rest too. Print a table: room, platforms reachable / total, targets hittable / total.

## R2 — Fix only what R1 proves

- If a Greenhouse platform or target is unreachable: move the smallest thing (a platform by ≤ 40 px, or one extra rung/ledge drawn as part of the existing trellis or shelving) and list it. Re-run R1 until every room is 100 % / 100 %. If art must move, note it for Neon in the summary instead of painting.
- If everything is reachable: the defect is the bot's. Fix the bot's Greenhouse stretch with the route R1 found (follow the graph's path, not hand-tuned timings).

## R3 — The endgame, played

Add a **save fixture** (`game/tools/fixtures/after-basement.json`): a save at the moment the Basement is clean on route 2 (12/12 lore, garden door open). From it, by **real input** only (the QA damage multiplier allowed, as in 26):

1. Greenhouse, sparing the three sacs → The Wall → The Helper remembers → Let them live (`open`) → credits → title.
2. Same fixture but 11 lore and a popped sac → Greenhouse → The Wall → The house is clean (B), no epilogue → find the 12th lore item → clear The Wall again → The Helper remembers (the replay rule).
3. After 1: Free Play one room with each character, one Daily Job recorded, one Workshop purchase (give the fixture enough tokens to buy one finish), the Ledger and High Scores updated.

Print the step list with pass/fail and times, as 26 did.

## R4 — Firefox, if it can be installed

Try `npx playwright install firefox` once (it downloads the browser). If it installs, run `checks.mjs` and route 3 of R3 in Firefox and report; if not, say why and leave it.

## Deliverable — then STOP

1. No sheet unless R2 moved something visible (then `makeSheet('27-endgame-proof', …)` with before/after of that spot).
2. `writeSummary('27-endgame-proof', …)`: the R1 table for 15 rooms, what R2 changed (or "nothing — the bot"), the R3 step lists, R4, final `checks.mjs` / `regress.mjs` / `flowtest.mjs` / audit counts as printed, who did what.
3. `node review.mjs gallery`. Then stop and report to the owner.

## Crew

[LOGIC]: **DeepSeek v4 Pro** if its balance holds (it ran out twice during 26 — check first with a one-line smoke test); otherwise **`engineer`** (Sonnet), split into R1+R2 and R3+R4 briefs. Not Codex: its last run ended on a policy refusal. `qa-scout` runs the suites.
