# 27 fix 1 — the dart cull, then the endgame played

Prompt 27's R1 (`game/tools/reach.mjs`) proved every platform in all 15 rooms reachable, and proved a **game defect**: in the Greenhouse (world 2160 px tall) the darts are removed below world y 1130/1140, so 9 targets in its lower part cannot be hit and the room cannot be cleared by a player. Opus checked the lines:

- `game/lib/weapons/vacuum.js:89` — `d.y > 1130`
- `game/lib/weapons/web-cutter.js:88` — `b.y > 1140`

## F1 — the fix (smallest that works)

Make both bounds use the room's world height (`L.worldHeight ?? S.STAGE.height`, the same expression `room-runtime.js` uses at 274/1604) + the same margin each has today (50 / 60). Expose it to the weapons through whatever the weapon already receives (`world`): add one small accessor in `room-runtime.js` if none exists. In 1080-tall rooms the numbers must stay exactly 1130 / 1140, so `regress.mjs` stays identical. Check `foam-spray.js` and any other projectile for the same hard-coded stage bound and fix it the same way if it has one; list what you checked.

Add one check in `checks.mjs` (a "prompt 27 fix 1" section): in the Greenhouse, a dart fired by the real weapon from the floor hits an ordinary sac at the floor level (not culled).

## F2 — prove it

Re-run `reach.mjs`: every room must be platforms 100 % and targets 100 %. Print the table.

## F3 — prompt 27 R3, now unblocked

Do R3 exactly as `prompts/27-endgame-proof.md` says, from `game/tools/fixtures/after-basement.json`, by real input (the QA damage multiplier allowed): routes 1, 2, 3, with the step list, pass/fail and times. Follow `reach.mjs`'s graph for the Greenhouse climb, not hand-tuned timings.

## F4 — Firefox

Firefox 159 is installed. If `common.mjs` can take an opt-in browser choice (e.g. `SPYDER_BROWSER=firefox`, default chromium, nothing else changes), run `checks.mjs` and R3 route 2 in Firefox and report. If playwright-core 1.56 cannot drive that build, say so and stop there.

## Then

Final `checks.mjs` / `regress.mjs` / `flowtest.mjs` / `review.mjs audit` under Windows node, one at a time, counts as printed. Append a section "## 27 fix 1" to `review/prompts/27-endgame-proof/summary.md` (what changed, file:line, the new R1 table, the R3 step lists, Firefox). `node review.mjs gallery`. Stop.

Files you may write: the two weapon files (and another projectile only if it has the same bug), one accessor in `room-runtime.js`, `game/tools/checks.mjs`, `reach.mjs`, `playthrough.mjs`, `common.mjs` (opt-in browser only), `fixtures/`, the summary. Nothing else. No git stash/commit. Leave no process running when you finish.
