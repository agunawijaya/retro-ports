# Brief 22 fix 1 — the hooded "Let them live", the whole crew in the credits

The prompt is `prompts/22-endings-fix-1.md` (the architect's). This brief says only who does what.

## How it runs
- **In parallel with 23.** Only `game/cutscenes/` plus its own section of `checks.mjs`. Note file: `prompts/notes/22-endings-fix-1.txt`.
- **[LOGIC]: DeepSeek v4 Pro** (`run-opencode.ps1 -Scope logic`), F1's variant and checks, F2 the credits; the two hooded panels as blockouts. Done marker: `prompts/logs/22-endings-fix-1.dspro.done`.
- **[ART]: Neon** (`gemini-4-neon-xhigh`), `prompts/22-endings-fix-1-art.md`: the two hooded panels in `endings-art.js`, written after the logic review.
- Fallback for [LOGIC]: Agy Flash, then `engineer`.

## Pembagian kerja
- **DeepSeek:** F1 (variant chosen from progress at play time, Memories replay uses current state, QA hook, checks in both orders), F2 (crew list, the roll's timing so "Directed by — Ardhivipala" holds ≥ 3 s), blockouts.
- **Neon:** `live1`/`live2` hooded, same composition, the tin and sacs the focus, face hidden.
- **Opus:** review, the -art prompt, the verdict, the report.
- **qa-scout (haiku runner):** checks, flowtest, regress, audit, Windows node, one at a time.
- **engineer:** only small fixes from review.

## Run log
- **2026-12-01 08:17.** No 22-fix-1 logs, no build running. CPU 73 % (another project). DeepSeek v4 Pro `-Scope logic` started with the note file, in parallel with 23 on Codex.
- **08:56.** DeepSeek done: `exit=0 quota=0`, 39.1 min. Variant chosen in `S.endings.play` from progress; Memories replay resolves the same way; 9 checks incl. both orders and the ≥ 3 s hold (4 s built). Reported checks pass, flowtest 125, regress identical, audit clean. Opus: logic approved.
- **08:59.** `22-endings-fix-1-art.md` on **Neon XHigh**, in parallel with 23's Flash logic run.
- **09:16.** Neon done: `exit=0 quota=0`, 18.7 min. `live1Hooded`/`live2Hooded` reuse the open panels' painting; face in hood shadow. Credits: seven names; "Directed by — Ardhivipala" fully on screen. Checks 248 pass (with 23), flowtest 125, regress identical, audit clean. **Verdict: approved.**
