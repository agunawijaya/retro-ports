# Brief 27 — Endgame proof

## Pembagian kerja

- **Opus itself:** the division, the review of R1's table and any R2 move (a platform moved ≤ 40 px is a gameplay decision: Opus approves it), the verdict, the report.
- **DeepSeek v4 Pro** (`run-opencode.ps1 -Prompt 27-endgame-proof`, scope logic): R1–R4 as the prompt says. Balance smoke-tested 2026-12-02 ("OK").
- **Fallback:** `engineer` (Sonnet) in two briefs (R1+R2, R3+R4). Not Codex (its last run ended on a policy refusal).
- **qa-scout** (general-purpose, haiku): the final suites under Windows node, one at a time.
- **[ART]:** none expected. If R2 moves something visible, it is noted for Neon, not painted by the runner.

## Run log

- **05:18.** DeepSeek v4 Pro started on the whole prompt (scope logic) with notes/27-endgame-proof.txt.
- **06:07.** DeepSeek's run (48 min) proved all platforms reachable but 9 Greenhouse targets unhittable: the dart cull is hard-coded at stage height (vacuum.js:89, web-cutter.js:88; Opus confirmed). A game blocker that checks/flowtest never caught. Follow-up 1 to DeepSeek: briefs/27-fix-1-dart-cull.md (fix, re-prove, then R3 and Firefox).
- **06:08.** Started with both -Prompt and -Brief, so the runner named it 27-endgame-proof.dspro and overwrote the first run's log (its result is in the summary). The task text is the brief.
- **08:09.** Fix 1 (DeepSeek, 122 min): dart cull fixed, reach 100 % in all 15 rooms, route 3 (Free Play/Daily/Workshop) passes; routes 1–2 stop on a second game defect: the Greenhouse director stops after its 17-entry plan, so an escaped String Spider (and any Hard quota of 21) leaves the room unclearable. Opus confirmed it in room.js. Follow-up 2 (last) to engineer: briefs/27-fix-2-greenhouse-spawns.md.
- **09:01.** Fix 2 (engineer): director wraps; 299/0, 125/0, regress identical. Routes 1–2 still fail on the bot popping marked sacs. Two follow-ups used; verdict written, reported to owner.
