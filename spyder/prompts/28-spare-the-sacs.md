# Prompt 28 — The sleeping sacs are the player's choice only; then the endgame, played

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs alone. The last prompt.** Prompt 27 fixed two real blockers in the Greenhouse, but its play-through bot shoots everything, so it pops the three marked sacs it should spare, and The Wall → The Helper remembers → Let them live was never played end to end. Sections are tagged **[LOGIC]**.

## Read first

`review/prompts/27-endgame-proof/summary.md` (all, especially "27 fix 2" and the review), `prompts/20-greenhouse.md` L2, `game/rooms/greenhouse/room.js`, `game/tools/playthrough.mjs` (route `fix1`), `game/tools/fixtures/after-basement.json`, the weapons in `game/lib/weapons/`.

## Rules

No new features, no new text, no [ART]. Images only via `.scratch/`; audit clean. No git commits. Browser suites one at a time.

## S1 — Only the player's own shot pops a marked sac (game rule, prove it)

`STORY.md`: sparing them is a **choice**. Nothing else may take it away. Check every way a marked sac can be destroyed and add a `checks.mjs` check for each:
- a falling pot landing on it; a pot's soil burst; foam spray's cone **when aimed at something else** next to it (the foam area must not reach a marked sac unless the cone is aimed at it); a hatchling, Jumper, Crawler or Web Weaver touching it; a web torn beside it; the makeover sweep; a boss or room effect.
- Expected: **only a dart/blade/foam/flame/sonic hit the player aimed at the sac pops it.** The Sonic Pulse clears spiders on screen; it must **not** pop marked sacs (they are asleep, not spiders) — if it does today, change that and say so.
- Fix any path that breaks the rule with the smallest change.

## S2 — The bot spares (or pops one) on purpose

In `playthrough.mjs`, the bot's target picker skips the three marked sacs (`__spyder.sacs()` gives their positions) unless the route says "pop one", in which case it aims at exactly one, once. It also keeps its aim line clear of them (do not fire if the dart's path passes within 40 px of a marked sac; step sideways and re-aim).

## S3 — The endgame, played (from 27's fixture)

Run route `fix1` as written in prompt 27 R3, **routes 1 and 2 to the end**:
1. spare the sacs → Greenhouse clean → The Wall → The Helper remembers → Let them live (`open`) → credits → title;
2. 11 lore, pop one sac → Greenhouse → The Wall → The house is clean (B), no epilogue → find the 12th lore → The Wall again → The Helper remembers.

Print the step list with pass/fail and times. If a step still fails, stop at that step, report exactly why (game or bot), and do not tune timings to force it.

## Deliverable — then STOP

`writeSummary('28-spare-the-sacs', …)`: the S1 table (path → popped before? → popped after?), what changed, the S3 step lists, final `checks.mjs` / `regress.mjs` / `flowtest.mjs` / audit as printed, who did what. `node review.mjs gallery`. Then report to the owner: the game is finished and ready for his decision on commit and publish.

## Crew

`engineer` (Sonnet) for S1 + S2, `qa-scout` (Haiku) for the runs. Small and exact; no external runner needed. Opus reviews once.
