# Brief 22 — the three endings and the credits

The prompt is `prompts/22-endings.md` (the architect's). This brief says only who does what, and how it runs. The specification is the prompt, `STORY.md` (all; "Endings", "When they play", the writing rules) and `ART-DIRECTION.md` §2–§4, §6, §11, §15.

## How it runs

- **Alone**, after 20 and 21 (approved 2026-12-01).
- Note file: `prompts/notes/22-endings.txt`.
- **[LOGIC] + [TEXT] trial: Kimi** (`run-agent.ps1 -Agent kimi -Scope logic`): L1, T1, L2, L3's logic, with every panel and the credits' look as blockouts marked `// ART: blockout`. Done marker: `prompts/logs/22-endings.kimi.done`.
- **[ART]:** `prompts/22-endings-art.md` on Argon (the twelve panels, the reveal portrait, the credits' look), written after the logic review.
- **Fallback for [LOGIC]:** Agy Flash, then `engineer` (say so).

## Pembagian kerja

### Kimi (trial) — [LOGIC] + [TEXT]
The branch logic (lock-up card, after-Wall choice, the epilogue, credits, title), `seenEndings` and its Memories entries, the 13th scrapbook page, the credits scroll and its timing and skip, the radio waltz, QA hooks and checks for every branch, the binding captions placed exactly.

### Argon — [ART]
The twelve panels (dawn amber-gold, every window warm, spring green-gold), the reveal portrait in Helper panel 2 (the only place the face shows), the 13th page's art, the credits' dust parallax over the warm map. Opus paints only if Argon refuses or fails review twice.

### Opus (Claude Code)
The review of the logic (does each branch play as `STORY.md` says, are captions exact, does a check drive each branch), the -art prompt, the art review (is the reveal earned, is the face the same chibi hero), "Kimi vs Flash", the trial ranking in CLAUDE.md, the verdict and the report.

### qa-scout (haiku)
`checks`, `flowtest`, `regress`, `audit`, one at a time, with Windows node.

### engineer (sonnet)
Only small fixes found in review.

### For the architect
The binding credits list (Opus, Sonnet, Haiku, Gemini, DeepSeek) leaves out **Codex** (built 20's logic) and **Kimi** (builds 22's). Built as written; the architect decides.

## Run log

- **2026-12-01 03:02.** No 22 logs, no build running, CPU 5 %. Kimi `-Scope logic` started with the note file. It ended in 9 s: `exit=1`, "Prompt turn ended with reason: failed", nothing useful in `kimi-code.log`. Files kept as `22-endings.kimi.failed.*`.
- **03:05.** A one-line smoke prompt to Kimi answered OK, so the failure was transient, not the account. Retried once; this time it is working (reading the scrapbook and lore code after 90 s). If it fails again: Agy Flash.
- **03:24.** The Kimi retry ended `exit=1` after 20.9 min, same "Prompt turn ended with reason: failed". It left endings.js (19 blockout markers), credits.js and edits to player.js/scenes.js; its last smoke test drove the lock-up card, ending-clean A and the map ribbon with no errors; no checks, no summary. **Kimi vs Flash: worse — the CLI failed twice; the code it left looked sound.** Fallback: Agy Flash `-Scope logic`, told to continue Kimi's work (`prompts/notes/22-endings-flash.txt`).
- **04:00.** Flash done: `exit=0 quota=0`, 34.5 min. It kept Kimi's work and finished it: 32 prompt-22 checks driving every branch through real input; captions exact. One addition beyond the prompt: the Helper ending also plays on a later Wall clear if it was never seen and all 12 lore are now found. **Kept** (Opus): otherwise a player who missed one lore item at the first clear could never reach the completionist ending; listed for the architect.
- **Opus check (Windows node, CPU 6 %):** checks 224 pass; regress canvas identical; audit clean; flowtest 124/1 — "after reload: the stamps are still on the map (0)", the 19 timing flake; alone at CPU 0 %: **125 pass**.
- **Flash (after Kimi) vs plain Flash: same quality as before; Kimi's own share looked sound but its CLI failed twice.**
- **04:10.** `22-endings-art.md` on Argon `-Scope full`.
- **04:18.** Argon `quota=1` after 7.7 min (`RESOURCE_EXHAUSTED … Resets in 2h29m58s`), nothing written. Files renamed `22-endings-art.argon-quota.*`. Decided: wait for the reset rather than Opus painting twelve panels; the run restarts by itself at ~06:55.
- **06:49.** Retry at reset: `exit=1` in 4 s, `model gemini-4-argon-high is not recognized`. Agy's model list changed (Neon, Carbon, Hydrogen; Argon only as `gemini-pro-orchestrator-argon`). Files kept as `22-endings-art.badmodel.*`. **Owner chose Gemini 4 Neon (XHigh)** (`gemini-4-neon-xhigh`) to paint. First Spyder run for Neon: review strictly.
- **07:28.** Neon XHigh done: `exit=0 quota=0`, 35.5 min. Face rule kept; reveal reads as the same hero, greying, tired. flowtest 125 pass, audit clean. **Verdict: approved.**
