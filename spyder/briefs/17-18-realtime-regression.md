# Brief — flowtest "runs in real time" regression after 17 + 18 (engineer)

## The symptom

Run alone, on an idle machine (CPU about 20 %), `node flowtest.mjs` now fails "runs in real time and spiders come" in five rooms:

```
FAIL  family-room: runs in real time and spiders come  (t 2.1 s, 1 critters)
FAIL  kitchen: runs in real time and spiders come  (t 2.5 s, 1 critters)
FAIL  dining-room: runs in real time and spiders come  (t 1.9 s, 1 critters)
FAIL  kids-bedroom: runs in real time and spiders come  (t 2.1 s, 1 critters)
FAIL  attic: runs in real time and spiders come  (t 0.9 s, 0 critters)
```

Two earlier runs failed in other rooms (front-porch; family-room and dining-room), so which rooms fail varies. At commit `690ca7e` (through prompt 16), flowtest passed twice in a row on this machine; the Attic reached t 3.2 s and 3.3 s. Since then, prompts 17 (lore items, `lib/lore.js`, `lib/lore-art.js`, `lib/scrapbook.js`, edits to `room-runtime.js`, `progress.js`, `screens.js`, `house-map.js`, `hud.css`, `index.html`, every room's `layout.lore`) and 18 (`cutscenes/player.js`, `cutscenes/scenes.js`, `main.js`, `index.html`) landed. Something in them stalls the first seconds of a room. Find it, measure it, and fix it if the fix does not change how anything looks.

## Method

1. **Baseline first.** Make a git worktree of `HEAD` (`690ca7e`) **outside the Spyder folder**, in this session's scratchpad: `C:\Users\aguna\AppData\Local\Temp\claude\E--Projects-retro-ports-spyder\e70df73a-0b36-46b2-b64d-9e0bfb39703f\scratchpad\wt-head`.
   - Run that tree's flowtest. Reuse the main tree's `game/tools/node_modules`, through a junction or `NODE_PATH`; do not `npm install` into the repo.
   - Do it twice. If the baseline fails too, stop and report: then it is the machine, not the code.
2. **Measure, do not guess.** Write a small throwaway Playwright script in the scratchpad. It opens the game with `?qa=1&cutscenes=off`, enters each failing room the way flowtest does (from the map), and records per-frame wall time over the first 4 s, awaiting `requestAnimationFrame` between frames. It reports the long frames (> 50 ms): when they happen, and how long.
3. **Bisect.** In a copy of the current tree, again in the scratchpad, never in the repo, switch things off one at a time:
   - the `cutscenes/*.js` script tags;
   - `lib/lore-art.js`;
   - `layout.lore` (or `S.lore`);
   - the scrapbook;
   - anything else 17/18 run on room entry, results, or the map.

   Find the change that brings the long frames back to baseline.
4. **Fix it in the real tree, if the fix is mechanical and invisible.** For example: work moved off the room's first frames, a cache built once instead of on every entry, a blur dropped from a shape nobody sees. If the only fix would change how something looks (a painted item, a panel, the scrapbook), do not make it: report the cause and the measurement, and Claude Code decides.
5. Then, in the real tree, one at a time: `node checks.mjs`, `node flowtest.mjs` **twice**, and `node regress.mjs` (no positional argument).

## Rules

- Delete nothing in the repo you did not create.
- Remove the worktree (`git worktree remove`) and your scratch copies when done.
- No images outside `.scratch/` or the scratchpad.
- UTF-8.
- Nothing else is running now: no Agy job, no other agent.

## Report

- The baseline flowtest results (both runs).
- The long-frame measurements before and after.
- What the cause was: file, function, why.
- What you changed, and the exact FAIL/pass totals of `checks`, both `flowtest` runs, and the `regress` verdict line, copied as printed.
