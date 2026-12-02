# Prompt 28 - Spare the sacs

Built by engineer (Sonnet): S1 and S2. S3 (the long routes) was not run: the Greenhouse run does not clear (see S2).

## S1 - what can pop a marked sac

Rule: only a dart, blade, foam, flame or sonic hit the player aimed at the sac may pop it.

| Path | Popped before? | Popped after? | Change |
|---|---|---|---|
| Dart / blade aimed at the sac | yes | yes (control) | none |
| Dart fired 0.30 rad off the sac | no | no | none |
| Foam aimed at the sac | yes | yes (control) | none |
| Foam aimed 0.20 rad beside it (sac inside the cone) | yes (bug) | no | `aimedAt` guard, foam-spray.js:49, :113 |
| Flame aimed at the sac | yes | yes (control) | none |
| Flame aimed 0.20 rad beside it | yes (bug) | no | `aimedAt` guard, flamethrower.js:56, :92 |
| Foam/flame on a spider next to a sac (`hitBody` picked the sac) | yes (bug) | no | room-runtime.js:855, :877 (`includeMarked`) |
| Sonic Pulse (popped every egg on screen) | yes (bug) | no; an ordinary egg beside it still pops | sonic-pulse.js (skip `c.marked`) |
| Pot falling through the sac's column | no | no | none (pots kill quota spiders only) |
| Hatchling, Jumper, Crawler, Web Weaver put on the sac for 4 s | no | no | none |
| Web torn across the sac | no | no | none (weak check: no web was at that spot, `tore:false`) |
| Clear + makeover sweep to `restored` | no | no | none |
| Boss / room effect | n/a | n/a | the Greenhouse has none |

Checks: `game/tools/checks.mjs`, section "prompt 28" (15 checks, each driving the real weapon, pot, spider or clear path).

## S2 - the bot

`game/tools/playthrough.mjs`: shot safety is 40 px, tested on the ray up to the target distance + 60 px; a fire-time guard on `vacuum.fire` refuses a dart whose line passes within 40 px of a live marked sac (same range); when blocked the hero steps about 100 px sideways (alternating, inside the platform bounds) and re-aims; ordinary eggs are shot first; "pop one" picks a sac whose line crosses no other sac and lifts the guard for that shot only; a `MARKED SAC KILLED` diagnostic logs who killed a sac.

Final guard (coordinator's last follow-up): the fire-time guard checks the whole ray to the dart's real range (1700 x 1.2 = 2040 px, clipped to the world bounds), 40 px clearance, then steps sideways and re-aims.

Results, one run at a time (logs not kept in the repo):

- `--route=greenhouse --sacs=spared`, try 1: **no sac was popped** (`intact 3`, no `MARKED SAC KILLED`), but the room was not cleared: `timeout`, one flee. At 300 s the bot sat on right-tier-1 for about 40 s with 7/17 kills, shooting at hatchlings directly below the tier, where the blaster cannot point (20 degrees below level at most).
- same, try 2: `climb-failed`, two flees, `intact 3`. Failed steps: held jump across to the iron walkway, held jump from floor onto the potting bench (three times), drop through the potting bench, held jump to left tier 1.
- `--route=greenhouse --sacs=popped`, one try: `climb-failed`, two flees before the pop was reached (failed steps: held jump across to the iron walkway, held jump to left tier 1).
- S3 `--route=fix1` was **not run**, because spared did not clear.

Why: the 40 px / whole-ray rule now spares every sac, but the bot loses nerve to the floor and tier swarms and fails its jumps, so it cannot finish the room. The popped run fails the same way at the start, so this is not specific to sparing. I did not tell whether the new egg-first priority and the sideways steps made the climb worse than the earlier runs (which reached the end of the climb), because each run is a different random fight. Cause: bot (navigation and the swarm below its reach), not a game rule. No timings were tuned.

## Suites (as printed, after the last change)

- checks.mjs (re-run after the last change): 315 pass, "all checks passed"
- regress.mjs (not re-run after the last playthrough.mjs-only change): "REGRESSION: canvas identical to the reference in every state"
- flowtest.mjs (same): 125 pass, "all checks passed"
- review.mjs audit: no output, exit 0

## Claude Code review

**Approved for S1; S3 not proved.**

- S1 found and fixed three real breaks of the story's rule that sparing is the player's choice: foam and flame popped a marked sac inside the cone when aimed beside it; an area hit on a spider could take the sac next to it (`hitBody`); the Sonic Pulse popped every egg, marked ones included. 15 checks drive each path for real. checks 315/0, regress identical, flowtest 125/0, audit clean.
- S2: the bot now never pops a marked sac (the fire-time guard covers the dart's full range at the prompt's 40 px), and "pop one" aims at exactly one. Claude Code's first guard spec (+60 px past the target) was too short and cost one round.
- S3: the bot still cannot clear the Greenhouse; it loses nerve to the floor and tier swarms and misses its climbing jumps, in the popped run as much as the spared one. That is bot navigation, not a game rule. The Wall, The Helper remembers and Let them live remain unplayed end to end by the bot. Two follow-ups are used; this goes to the owner.
