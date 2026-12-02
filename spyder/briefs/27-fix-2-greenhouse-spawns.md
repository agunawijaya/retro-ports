# 27 fix 2 — the Greenhouse runs out of spiders

Opus confirmed in `game/rooms/greenhouse/room.js` `direct()` (line ~150): the director spawns from `spiderPlan` (17 entries) and stops for good at `live.spawnIndex >= spiderPlan.length`. Two ways the room can then never clear:

1. A String Spider that ascends off the top sets `done` uncounted (`lib/spiders.js` 'ascending': "escaped, comes back later"), but nothing brings it back here, so `stats.kills` stays below the quota.
2. On Hard (or Custom above Normal) `rules.quota` is above 17 (17 × 1.25 = 21), more than the plan holds, so the room cannot clear even with no escapes.

## Fix (smallest that works; room logic only)

In `direct()`: stop on `pending >= world.rules.quota` only, not on the plan's end; when `spawnIndex` passes the end, keep going around the plan (`spiderPlan[live.spawnIndex % spiderPlan.length]`, the seed can keep using `spawnIndex`). Keep the 2.8 s interval, the maxAlive and `canSpawn` guards exactly as they are. The QA hold at line ~194 must still hold (check it does: kills = quota makes pending ≥ quota). Normal-difficulty play with no escapes must spawn exactly as today.

Add two checks to `checks.mjs` under a "prompt 27 fix 2" heading: (a) Greenhouse, a String Spider that escapes is replaced, and kills can still reach the quota; (b) on Hard the Greenhouse director spawns until `rules.quota` is reachable (more than 17 spawned). Drive them the way play does (step frames), no teleport of kills.

## Then

Under Windows node (`/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe -NoProfile -Command "cd E:\Projects\retro-ports\spyder\game\tools; node <tool>"`), one at a time: `checks.mjs`, `regress.mjs` (no positional argument), `flowtest.mjs`, `review.mjs audit`, then `node playthrough.mjs --route=fix1` (read the file first for the exact flag that runs prompt 27's fixture routes 1–3), timeout up to 60 min. If a playthrough step fails because of the bot (not the game), you may fix the bot in `playthrough.mjs` once; say so. Write output under `.scratch/27/`.

Append "## 27 fix 2" to `review/prompts/27-endgame-proof/summary.md`: the change with file:line, the two checks, the suite counts as printed, the full route 1–3 step list, who did it (engineer, Sonnet). Then `node review.mjs gallery`.

Files you may write: `game/rooms/greenhouse/room.js` (`direct()` only), `game/tools/checks.mjs`, `game/tools/playthrough.mjs`, the summary. No git stash/commit. Leave no process running.
