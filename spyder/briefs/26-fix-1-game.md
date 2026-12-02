# Brief 26 fix 1 — game defects from final QA

From Claude Code's triage of `review/prompts/26-final-qa/summary.md` (defect table). Small, decided. Touch only what each item names. No new text except where an item says to reuse existing text. If something does not fit, stop and report.

## D1 (blocker) — the Upstairs Bathroom cannot reliably clear
`game/rooms/upstairs-bathroom/room.js`, `updateChuteAndBasket()`: the laundry basket spawns 2–3 hatchlings every 22–32 s forever, and the room only clears when no critter is alive, so it clears only in the gap between spawns (failed in one of three full playthroughs; the hero's nerve drained and the room reset).
**Decided:** the basket stops spawning once the room's spider quota is met (`world.stats.kills >= world.rules.quota`, or however the room already reads its quota). Hatchlings already out still have to be dealt with as now. Add a check (prompt-26 section of `checks.mjs`) that drives the room to its quota and proves no new basket spawn follows and the room reaches the makeover.

## D2 (QA hook) — `__spyder.freePlay()` and `__spyder.daily()` leave the room frozen
`game/main.js`: unlike `setup()`, these hooks never set the scene to the room, so the main loop keeps running the map and the room never updates even after `play()`. Make them enter the room the same way `setup()` does. The real player path (`enterRoom`) is fine and must stay as it is. Add a check: after `freePlay('living-room','kid')` and `play()` plus a few frames, the room's time advances and a spider spawns.

## D3 (visible, accessibility) — pressure dots are colour-only
`game/lib/hud.js` `setCharge` and `.tag__dots` in `game/css/hud.css`.
**Decided:** an empty dot is drawn as a hollow ring (outline only, the same size), a charged dot is filled, as now. Keep the colours. With high-contrast HUD on, the ring outline is darker. Check the HUD's look stays the same when all dots are charged.

## D5 (Q2 requirement) — the storage warning shows only inside Settings
`[data-storage-note]`: when storage is unavailable, the game must say **once, in the HUD style**, that progress will not be kept. **Decided:** reuse the existing note's text as a paper slip (the caption slip's style from prompt 25) shown once on the title card when storage is unavailable, hiding after ~6 s or on any input. Keep the Settings note as it is. Add a check with storage blocked.

## D4 (measure only) — heap growth across the house
`game/tools/memtest.mjs` reports the heap growing 61.6 % from room 3 to room 15 (4.3 → 8.4 MB). Extend it to play a **second lap** of the 15 rooms in the same page and print both laps. If lap 2 stays within 15 % of lap 1's end, the growth is first-visit caching, not a leak: report the numbers and change nothing. If lap 2 keeps growing, stop and report which rooms grow (do not guess a fix).

## Rules
Windows node from WSL: `/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe -NoProfile -Command "cd E:\Projects\retro-ports\spyder\game\tools; node <tool>"`. One browser job at a time. `regress.mjs` (no positional argument) identical — except D3 if the action state shows uncharged dots on canvas, which it should not (the dots are DOM); report if it differs. `checks.mjs`, `flowtest.mjs` pass; `review.mjs audit` clean. Never `git stash`/`checkout`/`reset`. Small edits; re-read before each. Images only in `.scratch/`. No git commits. Append a dated Run-log entry to `briefs/26-final-qa.md`.
