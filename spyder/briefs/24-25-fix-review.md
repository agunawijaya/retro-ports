# Brief 24/25 fix — flowtest stops at the grain toggle; the Kitchen is ~1.4 ms slower

From Claude Code's review after both Neon art passes. Two items. Follow-up 1 of 2 for these prompts.

## 1. flowtest crashes in Settings (test only)
`game/tools/flowtest.mjs:189` clicks `input[name="grain"][value="off"] + span`. Since prompt 25's art pass the radio input sits over its label span on purpose (so the input itself takes the click; `checks.mjs` relies on that), and Playwright times out: "<input value="off" type="radio" name="grain"/> intercepts pointer events". flowtest then dies at check 104 of 125.
**Decided:** a player's click lands on the same radio, so behaviour is right; change the test to click what a player's pointer actually hits — the input (`input[name="grain"][value="off"]`), not `force: true`. Look for any other `+ span` click in `flowtest.mjs` and `checks.mjs` and do the same. Do not change the CSS.

## 2. A per-frame cost in story mode
A/B against a worktree of the last commit (`a8db726`), Windows node, CPU 1 %, two rounds each, p95 of the `action` state:
Kitchen 12.6/12.4 → 14.1/13.8 (+1.45 ms), Attic 9.2/9.1 → 9.7/9.9 (+0.65), Living Room 9.8/10.7 → 10.3/10.8 (+0.3), Greenhouse 12.4/11.6 → 12.2/10.6 (no change).
Prompts 24 and 25 (and their art) added per-frame code: the CRT block (~`room-runtime.js:175`, should be skipped entirely when off), captions, the stamp tag, the token/daily HUD, the finish re-tint in `hero.js` (`finishTint`), the input layer (`game/lib/input.js`: touch overlay drawing, gamepad polling each frame), outfit branches.
**Find it by measuring, not by reading:** disable one candidate at a time (temporarily, in your working copy) and re-run `node perf.mjs --room=kitchen` until the Kitchen is back within 0.5 ms p95 of 12.5. Then fix the cause so the default story path does no extra per-frame work (skip when off/absent, cache what does not change, poll the gamepad only after a `gamepadconnected` event, never allocate per frame). **The look must not change:** `regress.mjs` canvas identical.
Report the before/after numbers for Kitchen, Attic and Living Room (two rounds each, alternating if you can), and what the cause was.

## Rules
Windows node from WSL: `/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe -NoProfile -Command "cd E:\Projects\retro-ports\spyder\game\tools; node <tool>"`. One browser job at a time; machine otherwise idle. Then `node checks.mjs`, `node regress.mjs` (no positional argument), `node flowtest.mjs` (must reach the end: 125 or more pass), `node review.mjs audit`. Never `git stash`/`checkout`/`reset`. Small edits; re-read before each. Images only in `.scratch/`; empty it. No git commits. Append a dated Run-log entry to `briefs/25-settings-touch-access.md` (and one line to `briefs/24-progression-achievements.md` if the cause is in 24's code).
