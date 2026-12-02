# Brief 26 fix 2 — make the play-through prove routes 2, 3 and 4

For **Codex**. Final QA (`prompts/26-final-qa.md`, Q1) asks for four routes driven by real input from fresh saves. DeepSeek built `game/tools/playthrough.mjs` and proved route 1 end to end (twice), but its balance ran out before routes 2–4 passed. Read `review/prompts/26-final-qa/summary.md` (Q1 and the defect table) and `.scratch/26/playthrough-all*.log` first. The game defects it found (the Upstairs Bathroom basket, the `freePlay()`/`daily()` hooks, the pressure dots, the storage slip) have been fixed by `engineer` (`briefs/26-fix-1-game.md`) — re-read those files; do not change game code.

## What to fix — in the tools only
- **Route 2 / the Greenhouse:** the generic `clearRoom` cannot clear the vertical room (the hero stays at y≈2015, aim misses, kills 0, critters reach 48). Give the Greenhouse its own handling: climb the tiers and the walkway with held jumps (the prompt-20 checks prove every jump with real input), fight at each level, and **spare** the three marked sacs. Assert `__spyder.sacs()` reports `{ spared: true }` after the first clear.
- **Route 3 / lore loop:** the lore-first loop retries `collectLoreIfAny` every frame and starves the fight when the lore sits behind a breakable the swarm guards (Family Room). Fight first when critters are near or the attempt fails; retry lore after.
- **Route 3 branch:** pop a marked sac in the Greenhouse; reach The Wall with 11 lore → The house is clean (B), no epilogue; find the 12th; clear The Wall again → The Helper remembers (the replay rule).
- **Route 4:** with the hooks fixed, one room with each of the four characters, one Daily Job finished and recorded, one Workshop purchase — give the save enough tokens **through play** (more clears), not by editing progress; if that is impractical, say so and use one Free Play clear per needed token amount.
- **`saveload.mjs` baseline:** its assertion expects 1000 tokens from `earnTokens(1000, …)`; the formula gives `floor(score/250)` + bonuses. Correct the expectation, not the game.

## Rules
- Real input only, as the prompt says; the QA damage multiplier and the Queen's leg-hit-as-body-hit are allowed and printed. A step that cannot be driven by input is reported as a defect, not bypassed.
- Run with Windows node (`node playthrough.mjs --route=all`), the machine otherwise idle, one browser job at a time. **Wait for every run to finish before you end; never leave a background process.** Save logs under `.scratch/26/` (`playthrough-final.log`).
- Never `git stash`/`checkout`/`reset`. No git commits. If headless Chrome cannot start in your sandbox, say so and stop.
- When done, **append** to `review/prompts/26-final-qa/summary.md` a section `## Codex: routes 2–4` with the step list (pass/fail, time per step) of the final full run, and append a Run-log line to `briefs/26-final-qa.md`.
