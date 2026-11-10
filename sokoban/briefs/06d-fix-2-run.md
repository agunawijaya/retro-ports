# Brief: run 06d fix 2's [LOGIC] on Kimi (qa-scout)

## Pembagian kerja

- **Haiku (you):** start Kimi, wait once, report. Edit nothing.
- **Kimi:** the [LOGIC] of `prompts/06d-young-heights-fix-2.md`. **Opus:** the [ART] after, and the review.

## Steps (PowerShell, in `E:\Projects\retro-ports\sokoban`)

1. Check: no `agy` process; no `kimi` **CLI** run (the owner's Kimi desktop app, `E:\Applications\Kimi\Kimi.exe`, is not a run and does not block); `prompts\logs\06d-young-heights-fix-2.logic.kimi.done` absent.
2. Start, detached:
   ```powershell
   Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\sokoban\prompts\run-kimi.ps1','-Prompt','06d-young-heights-fix-2','-Scope','logic'
   ```
3. Wait **once** (one background command, timeout 3 hours, no loop of your own) for `prompts\logs\06d-young-heights-fix-2.logic.kimi.done`; print it.
4. Report in at most six lines: the `.done` line. If it says `quota=1`, search the log (NUL bytes removed) for `quota|rate.?limit|429|exhausted` and report the matching lines. A match inside a quoted summary is not a refusal.
