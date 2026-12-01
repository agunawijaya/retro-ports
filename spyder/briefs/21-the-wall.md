# Brief 21 — The Wall (the heart of the colony, final boss)

The prompt is `prompts/21-the-wall.md` (the architect's). This brief says only who does what, and how it runs. The specification is the prompt, `STORY.md` (all; row 15, "The Wall is not a villain's lair"), `DESIGN.md` §5.2, §6 and `ART-DIRECTION.md` (room bible row 15, §3, §15).

## How it runs

- **In parallel with 20.** 21 owns `game/rooms/the-wall/`, `game/lib/bosses/old-grey.js` and additive hooks in `boss.js`. Shared with 20: `index.html`, `house-map.js` (own slot), `checks.mjs` (own section). Never `room-runtime.js` or `progress.js` while 20 runs.
- Note file: `prompts/notes/21-the-wall.txt`.
- **[LOGIC] trial: DeepSeek v4 Pro** (`run-opencode.ps1 -Scope logic`), L1 + L2 with blockouts marked `// ART: blockout`. Done marker: `prompts/logs/21-the-wall.dspro.done`.
- **[ART]:** `prompts/21-the-wall-art.md` on Argon (A1 + "Left for ART"), written after the logic review.
- **Fallback for [LOGIC]:** Agy Flash, then `engineer` (say so).

## Pembagian kerja

### DeepSeek v4 Pro (trial) — [LOGIC]
L1 (the chimney hollow, platforms, six pods, webs, rules, the work order, the whistle trigger), L2 (Old Grey's three phases, the defeat stream, the eight QA states, `bossTo`), perf per phase, blockout art.

### Argon — [ART]
A1: soot brick in Flemish bond, the fireback, the cliff of silk, glowing pods, Old Grey old and tired (not monstrous), dawn shafts, the makeover with the family portrait, the house-wide dawn on the map. Opus paints only if Argon refuses or fails review twice.

### Opus (Claude Code)
The review of the logic (summary vs code, jumps proved by play, every QA state stages what it says, Old Grey never reads as a villain), boss tuning judgement, the -art prompt, the art review, "DeepSeek vs Flash", the verdict and the report.

### qa-scout (haiku)
The `.done` file, the log tail, "Left for ART"; then one at a time on an idle machine: `checks`, `flowtest`, `regress`, `perf` on this room, `audit`, console errors; the eight-cell sheet if needed.

### engineer (sonnet)
Only small fixes found in review.

## Run log

- **2026-11-30 ~21:00.** No 21 logs, no Spyder build running. DeepSeek v4 Pro `-Scope logic` started with the note file, in parallel with 20 on Codex.
- **21:39.** DeepSeek done: `exit=0 quota=0`, 41 min. Checks run (21 prompt-21 checks); regress, flowtest and perf blocked by Codex's half-written `screens.js` at the time. No `boss.js` hook needed.
- **Opus review of the logic.** Phase multipliers (×0.25 / ×2 settle / ×1), flue slide-back, 4 hatchlings every 10 s, defeat as a climb with followers, the whistle once at defeat (phase 3 end): all in `old-grey.js`. Uses `Math.random()` for spawn positions and bricks, the same as `spider-queen.js` (not seedable; existing habit). Two extra lines for the architect: "It wakes.", "The light breaks through."
- **QA (Windows node).** checks 190 pass (21 prompt-21), flowtest 125 pass, regress canvas identical.
- **DeepSeek vs Flash: better** — fast (41 min), additive only, reported the other run's breakage honestly instead of touching it, found and fixed its own defeat bug through a check.
- **2026-12-01 01:48.** Perf on blockouts: nests/wake/settle/light/leaving p95 4.1–4.7 ms, makeover p95 8.1 ms. `21-the-wall-art.md` started on Argon `-Scope full`, in parallel with 20's art run.
- **2026-12-01 02:35–03:30.** Argon art done (46 min). Opus review: approved. Map label fix (greenhouse) and new label-inside-room check by engineer. Final: checks 191, flowtest 125, regress identical, perf p95 ≤ 8.5 ms every phase, audit clean. **Verdict: approved.**
