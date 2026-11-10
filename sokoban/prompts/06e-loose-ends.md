# Prompt 06e — Loose ends before the owner's final play

You are finishing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 06d fix 3. Small; no visual change.** Decisions go to `game/NOTES.md` → *Loose ends*.

## Why this prompt exists

Claude Code's review of 06d left two checks unrun (phone-check, perf), and the crew's perf table shows *Tunas Floor II* over budget. 06a left three fallback solutions with no confirmed source. These are the last open items before the owner plays the whole game.

## Read first

`docs/ARCHITECTURE.md` §6.2, §14 · `review/prompts/06d-young-heights/summary.md` (the *Claude Code's check* section) · `review/prompts/06a-sets-import/summary.md` · `tools/perf.mjs`, `tools/phone-check.mjs`.

## Hard rules

Do not modify `reference/`, `docs/`, `original/`, `src/core/`. Nothing on screen changes: same geometry, same colours, same timings. All existing checks pass unchanged. Humanized code; no git commits.

**Quote only real output.** Every tool line in the summary is copied from the terminal, not written. Claude Code checks this against the tools.

## [LOGIC] 1. Perf, measured honestly

- Run `perf.mjs` and `phone-check` as they are. Paste their real output.
- If any scene is over the §14 budget (frame time or draw calls), find why. Likely suspects: young-tower stones or niches not instanced, the room preview card redrawn every frame, the Kebun plants or base-stone objects built per frame, geometry not disposed on tower change (§14 *Memory*).
- Fix the cause without changing what the player sees. Re-run and paste the before / after rows.
- If the numbers come from a software renderer and the cause is the renderer, not the scene, say so with the evidence (`--gpu` run if the tool has one) and leave the scene as it is.
- Add the young towers' busiest floors (Benih and Tunas, all stones lit, preview on) to `perf.mjs` if they are not there yet.

## [LOGIC] 2. The three fallback solutions

- For the three 06a rooms whose solution came from a fallback: look for the source in David W. Skinner's published Microban / Mas Microban solutions, or another named public source.
- If found: record the source next to the solution (§6.2) and re-verify with `replayLurd`.
- If not found: try the solver once more with the §6.2 retry weights; a solver solution replaces the fallback. If neither works, keep the verified solution and mark its source *"unconfirmed, verified by replayLurd"*.

## 3. Checks

`npm test`, `flow.mjs`, `accordion-check.mjs`, the three playthroughs (Hening, `--tower benih`, `--tower tunas`), `phone-check`, `perf.mjs`: all pass, real output in `review/prompts/06e-loose-ends/summary.md`. No `sheet.jpg` needed (no visual change); one title screenshot to prove nothing moved.
