# Brief 25 — settings, touch and gamepad, accessibility, the title screen

The prompt is `prompts/25-settings-touch-access.md`. This brief says only who does what.

## How it runs
- **In parallel with 24.** Note file `prompts/notes/25-settings-touch-access.txt` (file ownership, the title-card `data-action` contract with 24, no `git stash`).
- **[LOGIC]: Codex** (`run-agent.ps1 -Agent codex -Scope logic`): input and touch are core. Its sandbox was smoke-tested at 11:40 (a shell command ran). Done marker `prompts/logs/25-settings-touch-access.codex.done`. Read its log, not only the `.done` (CLAUDE.md, Traps).
- **[ART]: Neon XHigh**, `prompts/25-settings-touch-access-art.md`, after the logic review.
- Fallback for [LOGIC]: DeepSeek after 24 finishes, then `engineer`.

## Pembagian kerja
- **Codex:** L1–L5 logic, the accessibility audit table, blockouts.
- **Neon:** A1 and L5's look (touch controls, the folder's faders and switches, caption slips, portrait card, the dusk house pan and the logo's silk strand).
- **Opus:** review (defaults keep today's behaviour; regress identical; touch check clears a spider through real touch events), the -art prompt, the art review, verdict, report.
- **qa-scout (haiku runner) / Opus:** checks, flowtest, regress, perf, audit, Windows node, one at a time.
- **engineer:** small fixes from review.

## Run log
- **2026-12-01 11:42.** No 25 logs, no build running. Codex sandbox smoke-tested OK. Codex `-Scope logic` started with the note file, in parallel with 24 on DeepSeek.
- **13:17.** Codex done: `exit=0 quota=0`, 95.3 min; its shell worked throughout. Defaults keep today's behaviour (game speed 100, reduce flashing off). Opus combined check: checks 273 pass, regress identical, flowtest 125, audit clean. The accessibility table is thinner than L4 asks (the Nerve gauge, pressure dots, progress and Daily modifiers are not each named) — noted, not blocking. **Logic approved.**
- **13:26.** `25-settings-touch-access-art.md` on Neon XHigh, alongside the 24 outfit fix (engineer).
- **15:17.** Neon art done (52 min). Art approved (caption slip sits at the frame's bottom edge in the sheet; minor). Final run: checks 279, regress identical; **flowtest crashed at 104**: the grain radio now covers its span, so `flowtest.mjs:189`'s span click times out. Perf A/B vs `a8db726`: Kitchen +1.45 ms p95, Attic +0.65. `engineer` on `briefs/24-25-fix-review.md` (follow-up 1).
- **2026-12-01 (engineer, follow-up 1).** `flowtest.mjs:189` now clicks `input[name="grain"][value="off"]` (no other `+ span` click exists in flowtest/checks). Perf: could not reproduce the +1.45 ms. Alternating A/B against an export of `a8db726`, Windows node, ~16 Kitchen pairs (4 s and 12 s runs), p95 average new 12.9 vs old 12.7 ms; Attic and Living Room within noise (run-to-run spread is 11-14 ms p95 on both trees). Microbench of the suspects: `getGamepads()`+spread 1.0 us, `finishOf` 0.02 us, save/globalAlpha/restore 0.24 us, so none can cost a millisecond. One cheap guard added: `input.js` `pollGamepad` returns at once until a `gamepadconnected` event has fired. Final: checks all passed, regress canvas identical in every state, flowtest 125 pass, audit clean (exit 0, no output).
- **15:43 (Opus).** Engineer follow-up accepted: flowtest's click fixed (125 pass); the Kitchen +1.45 ms did not reproduce over ~16 alternating pairs (+0.2 ms, spread 11–14 ms) — two rounds were too few; gamepad polling now waits for `gamepadconnected`. checks, regress, flowtest, audit pass.
