# Brief 23 — Free Play and the four characters

The prompt is `prompts/23-characters-free-play.md` (the architect's). This brief says only who does what. Spec: the prompt, `STORY.md` "Story mode and Free Play", `DESIGN.md` §4, §8.3, §9.1–9.2, `ART-DIRECTION.md` §8, §11, §15.

## How it runs
- **In parallel with 22-fix-1** (which stays in `game/cutscenes/`). Note file: `prompts/notes/23-characters-free-play.txt`.
- **[LOGIC]+[TEXT]: Codex** (`run-agent.ps1 -Agent codex -Scope logic`): it changes `hero.js` and adds Free Play to the core. Done marker: `prompts/logs/23-characters-free-play.codex.done`.
- **[ART]: Neon** (`gemini-4-neon-xhigh`), `prompts/23-characters-free-play-art.md`: three looks on the same rig, four portraits, the FREE PLAY stamp, the three hands; written after the logic review.
- Fallback for [LOGIC]: Agy Flash, then `engineer`.

## Pembagian kerja
- **Codex:** L1 (unlock, title button, map ribbon, free-play map mode and strip, per-character bests, Free Play results, story locked to the Exterminator, the Settings note), L2 (`S.characters`, passives, balance run with numbers), T1 (quips placed exactly, seeded pick), QA hooks and checks, perf before/after, blockout looks.
- **Neon:** A1.
- **Opus:** review (is story mode untouched, do checks drive play, is balance measured not asserted, is the Heir never Agatha's look), the -art prompt, the art review, the verdict, the report.
- **qa-scout (haiku runner):** checks, flowtest, regress, perf, audit, Windows node, one at a time.
- **engineer:** only small fixes from review.

## Run log
- **2026-12-01 08:17.** No 23 logs, no build running. CPU 73 % (another project; perf before/after must be measured idle). Codex `-Scope logic` started with the note file, in parallel with 22-fix-1 on DeepSeek.
- **08:30.** Codex ended `exit=0` after 12.8 min having changed nothing: after its baseline perf, every shell launch failed `CreateProcessWithLogonW failed: 1909` (the sandbox's Windows account is locked out). Files kept as `23-characters-free-play.codex.sandbox-fail.*`. Its baseline was taken while DeepSeek ran: not trusted. Sandbox not widened (CLAUDE.md); the owner needs to unlock the account.
- **08:59.** Fallback: **Agy Flash** `-Scope logic`, note updated (clean tree, measure its own baseline alone).
- **08:58.** Agy Flash `exit=1` in 4 s: `gemini-3.8-flash-high is not recognized` — gone from Agy like Argon. Files kept as `*.logic.badmodel.*`. **Owner chose DeepSeek v4 Pro** for 23's [LOGIC]+[TEXT].
- **09:03.** DeepSeek v4 Pro `-Scope logic` started (note updated: clean tree, own baseline, Neon painting in `game/cutscenes/` alongside).
- **10:14.** DeepSeek done: `exit=0 quota=0`, 74.6 min. L1/L2/T1 built; story path gated by `passive = null`; 14 prompt-23 checks incl. a real Free Play clear. Fixed a pre-existing Spider Queen crash (`gooBurst`/`spawnEgg` call shapes) to finish its Attic run — kept. Used `git stash push -- <its own files>` to measure "before" perf; checked afterwards: stash list empty, other projects' changes and Neon's 22-fix art intact.
- **Balance:** Kitchen 35.1 s for all four — a tie because every spider has 1 HP and the director's spawn cadence paces the clear; the Attic bot could not reach the upper spiders. The target holds only trivially; noted for the architect.
- **Opus check (Windows node, CPU 5 %):** checks 246/2 (the fleeing pair), re-run 248/0 — the fleeing check is flaky; regress identical; flowtest 125; audit clean. **Logic approved.**
- **10:35.** `23-characters-free-play-art.md` on Neon XHigh.
- **11:27.** Neon done: `exit=0 quota=0`, 60.2 min. Art approved. Perf A/B against a worktree of `a8db726`: every room within ±0.5 ms p95. flowtest 125, regress identical, audit clean. Worktree removed (junction first); `node_modules` intact. **Verdict: approved.**
