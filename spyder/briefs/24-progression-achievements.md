# Brief 24 — brass tokens, the Workshop, merit stamps, the Daily Job, High Scores

The prompt is `prompts/24-progression-achievements.md`. This brief says only who does what.

## How it runs
- **In parallel with 25.** Note file `prompts/notes/24-progression-achievements.txt` (file ownership, the title-card `data-action` contract with 25, no `git stash`).
- **[LOGIC]+[TEXT]: DeepSeek v4 Pro** (`run-opencode.ps1 -Scope logic`). Done marker `prompts/logs/24-progression-achievements.dspro.done`.
- **[ART]: Neon XHigh**, `prompts/24-progression-achievements-art.md`, after the logic review.
- Fallback for [LOGIC]: `engineer` (Agy Flash no longer exists).

## Pembagian kerja
- **DeepSeek:** L1–L5, blockouts, the token economy numbers.
- **Neon:** A1 (Workshop, Ledger, stamps, finishes, six outfits, Daily board).
- **Opus:** review (story balance unchanged; upgrades Free Play only; Daily seed stable; migration once), the -art prompt, the art review, verdict, report.
- **qa-scout (haiku runner) / Opus:** checks, flowtest, regress, audit, Windows node, one at a time.
- **engineer:** small fixes from review.

## Run log
- **2026-12-01 11:42.** No 24 logs, no build running. DeepSeek v4 Pro `-Scope logic` started with the note file, in parallel with 25 on Codex.
- **12:48.** DeepSeek done: `exit=0 quota=0`, 65.9 min. L1–L5 built; story paths gated off. Its regress/keyboard failures were 25 mid-run. Opus combined check (13:20, Windows node): checks 273 pass, regress identical, flowtest 125, audit clean.
- **Opus review:** outfits are bought but never kept or worn — `outfits[char] = id` overwrites a paid outfit, and `hero.js` never reads it. Decided: owned list + worn, Wear/Wearing in the Workshop, worn in Free Play and Daily, never story. **13:26** `engineer` (sonnet) on `briefs/24-fix-outfits.md`; Neon's 24 art waits for it (it paints the outfits on the worn id).
- **2026-12-01 (engineer, fix-outfits).** Done per `briefs/24-fix-outfits.md`: progress.js (owned+worn, migration, ownsOutfit/wearOutfit), workshop.js (Wear/Wearing toggle), hero.js (applyCharacter 3rd arg -> hero.outfit), room-runtime.js resetRoom (worn id in Free Play/Daily, null in story), 8 new checks in checks.mjs. checks: all checks passed; regress: canvas identical in every state; audit: exit 0, no output.
- **13:39.** Outfit fix approved (6 checks, regress identical). `24-progression-achievements-art.md` on Neon XHigh, alongside 25's art run.
- **15:17.** Neon art done (54.4 min). Art approved. Final run: checks 279, regress identical, **flowtest crashed at 104** (the grain click, see 25), perf A/B Kitchen +1.45 ms p95. `engineer` on `briefs/24-25-fix-review.md` (follow-up 1).
