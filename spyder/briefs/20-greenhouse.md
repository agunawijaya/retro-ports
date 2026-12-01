# Brief 20 — the Greenhouse (vertical room, the sleeping sacs)

The prompt is `prompts/20-greenhouse.md` (the architect's). This brief says only who does what, and how it runs. The specification is the prompt, `STORY.md` (row 14, "Endings"), `DESIGN.md` §5.2–5.3, §6.2 and `ART-DIRECTION.md` (room bible row 14, §3, §15).

## How it runs

- **In parallel with 21.** 20 alone may change `room-runtime.js` (the vertical camera) and `progress.js` (`sparedSacs`). Shared with 21: `index.html`, `house-map.js` (own slot), `checks.mjs` (own section).
- Note file: `prompts/notes/20-greenhouse.txt`.
- **[LOGIC] trial: Codex** (`run-agent.ps1 -Agent codex -Scope logic`), L1 + L2 with blockouts marked `// ART: blockout`. Done marker: `prompts/logs/20-greenhouse.codex.done`.
- **[ART]:** `prompts/20-greenhouse-art.md` on Argon (A1 + "Left for ART"), written after the logic review.
- **Fallback for [LOGIC]:** Agy Flash, then `engineer` (say so).

## Pembagian kerja

### Codex (trial) — [LOGIC]
L1 (the 1920 × 2160 room, the vertical camera in `room-runtime.js` with regress identical, platforms, 22 spawns, the falling pots, rules), L2 (the three marked sacs, `progress.sparedSacs`, the "Thank you." line, `__spyder.sacs()`, the checks), blockout art.

### Argon — [ART]
A1: daylight through glass in tall cached strips, the iron glazing, the brick wall, pots and dead plants, the grow lamp, the webs as backlit sheets, the three marked sacs, "Plants unfurl", the map lean-to. Opus paints only if Argon refuses or fails review twice.

### Opus (Claude Code)
The review of the logic (does the summary match the code, are jumps proved by play, are blockouts marked, does the camera feel right), the -art prompt, the art review, "Codex vs Flash", the verdict and the report.

### qa-scout (haiku)
The `.done` file, the log tail, "Left for ART"; then one at a time on an idle machine: `checks`, `flowtest`, `regress`, `audit`, console errors; the six-cell sheet if needed.

### engineer (sonnet)
Only small fixes found in review (QA hooks that do not stage, a check that teleports).

## Run log

- **2026-11-30 ~21:00.** No 20 logs, no Spyder build running (the Codex/OpenCode processes on the machine are the desktop app and a service). CPU 24 %. Codex `-Scope logic` started with the note file, in parallel with 21 on DeepSeek.
- **22:29.** Codex done: `exit=0 quota=0`, 91.3 min. Summary claims checks, flowtest, regress, audit all pass; 18 prompt-20 checks.
- **Opus review of the logic.** Pots tip on darts and on a jumper landing near them; "Pot luck!" +150 on a spider; marked sacs `nonBlocking`, never hatch; "Thank you." line in `screens.js`. No platform moved; both tier-to-walkway gaps 140 px, rises 100/90, proved with `Hero.update()` and input. 14 blockout markers in `art.js`; the map slot is not marked (minor, in the -art prompt anyway).
- **QA (haiku runner, `qa-scout` not registered in WSL).** Under WSL node: checks 188/2 fail (fleeing timing), flowtest 49 fail (results cards late). Under **Windows node, CPU 0 %: checks 190 pass, flowtest 125 pass**, regress canvas identical in every state (screen layer differs in `dirty` HUD and `results` card, not counted by the tool). Trap added to CLAUDE.md.
- **Codex vs Flash: better** — matched the prompt with no placeholder hooks, proved jumps through input, fixed its own mid-run `screens.js` break; but slow (91 min) and it edited `screens.js`, outside the files the prompt allowed (needed for "Thank you.").
- **2026-12-01 01:48.** Perf on blockouts (Windows node): every phase p95 ≤ 8.1 ms (makeover), others ~4.5 ms. Audit clean. `.scratch/` emptied. `20-greenhouse-art.md` started on Argon `-Scope full`, in parallel with 21's art run.

- 2026-12-01 (engineer, brief 20-21-fix-review): `game/lib/house-map.js` factored the-wall's label block into `narrowLabelSvg(r, nameLines)`, used for the-wall (output unchanged) and the greenhouse ('Green' / 'house'), so its name, score and CLEAN stamp now stay inside the 76 px slot. `game/tools/checks.mjs` gained "map: every room's label (name, score, stamp) stays inside its own room" (greenhouse and the-wall staged cleared); it failed on the old layout (greenhouse name, best, CLEAN) and passes now. `game/rooms/greenhouse/art.js`: the EggSac draw patch now applies only while the Greenhouse's own drawProps ran within the last 100 ms (`cache.propsAt`), so other rooms draw egg sacs as before.
- 2026-12-01 (engineer, brief 20-fix-perf): `art.js` caches the plant layer (vines, seedlings, planter foliage, fig, sunflower) in a 1920 x 2160 canvas per growth 0 and 1 (`drawPlantLayer`, `cache.plantLayers`); live drawing only while growth is strictly between. Marked sacs + tags are a per-position sprite (`drawMarkedSac` blits, `paintMarkedSac` paints); `room.js` `sac.draw` is a no-op, the furniture pass draws them once. Perf (Windows node): action before mean 12.94 / p95 18.40, after mean 4.93 / p95 10.90; makeover before mean 4.94 / p95 12.00, after mean 4.64 / p95 12.30 (live plants, unchanged by design). checks pass, regress canvas identical, audit exit 0. Sheet not re-made (Argon's six-cell staging script is not in the repo).
- **2026-12-01 ~03:45 (Opus).** Replaced the engineer's timing-based egg-sac guard with a `greenhouse` tag on the room's own ordinary sacs. Perf comparison on the same machine: Greenhouse action p95 12.4 vs Kitchen 13.6, Basement 10.3, Attic 8.6 — in line. Fresh hero shots match the sheet. Final: checks 191, flowtest 125, regress identical, audit clean. **Verdict: approved.**
