# Brief 28 — Spare the sacs

## Pembagian kerja

- **Opus itself:** the division, the S1 rule decisions (only the player's aimed hit pops a marked sac; Sonic Pulse never does — the prompt fixes this, so no new decision), the review, the verdict, the report.
- **engineer (Sonnet):** S1 (audit every path, one `checks.mjs` check per path, smallest fix) + S2 (bot target picker and aim-line clearance in `playthrough.mjs`), then the four suites.
- **qa-scout (Haiku):** S3, `playthrough.mjs --route=fix1` routes 1 and 2 to the end, one run at a time, exact step list.
- No external runner, no [ART].

## For the engineer

Read `prompts/28-spare-the-sacs.md` and the files it lists. Files you may write: `game/rooms/greenhouse/room.js`, the weapon files in `game/lib/weapons/` and `game/lib/spiders.js`/`spider-types/` only where S1 proves a path breaks the rule, `game/tools/checks.mjs` ("prompt 28" section), `game/tools/playthrough.mjs`. Each check drives the real path (a real pot fall, a real foam cone aimed beside the sac, a real critter walk, a real pulse), not a flag flip. Normal play elsewhere must not change: `regress.mjs` identical. Write the S1 table (path → popped before? → popped after? → change) into `review/prompts/28-spare-the-sacs/summary.md` (create via `writeSummary` or append if it exists).

## Run log

- **10:19.** engineer started on S1+S2.
- **11:21.** S1 done (engineer): three real paths broke the rule and are fixed — foam and flame popped marked sacs inside the cone when aimed beside them, area hits could pick a sac next to a spider, and the Sonic Pulse popped every egg. 15 new checks; 315 pass, regress identical, flowtest 125. S2: with the fire guard the bot spares all three but flees under the hatchlings. Follow-up 1 (same engineer): the prompt's 40 px, step sideways and re-aim, eggs first; then S3.
- **11:35.** Follow-up 1 result: spared run timed out with one sac popped by a missed dart overshooting its target (Opus's +60 px guard range was too short). Follow-up 2 (last): guard over the dart's full range, then S3.
- **11:55.** Follow-up 2: guard over full range, sacs intact 3 in every run, but the bot fails the Greenhouse fight and climb (nerve, jumps) spared or popped. Two follow-ups used; verdict written, reported to owner.
