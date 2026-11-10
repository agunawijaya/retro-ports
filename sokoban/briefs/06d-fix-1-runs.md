# Brief: run 06d fix 1, Kimi then Argon (qa-scout)

## Pembagian kerja

- **Haiku (you):** start the Kimi [LOGIC] run, wait once; if it succeeded, start the Argon [ART] run, wait once; report. Edit nothing.
- **Kimi**: the [LOGIC] of `prompts/06d-young-heights-fix-1.md`. **Argon** (agy): its [ART], after Kimi. **Opus:** reviews.

## Steps (PowerShell, in `E:\Projects\retro-ports\sokoban`)

1. Check: no `agy` or `kimi` process; `prompts\logs\06d-young-heights-fix-1.logic.kimi.done` and `06d-young-heights-fix-1.art.done` absent. If not, stop and report.
2. Start Kimi, detached:
   ```powershell
   Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\sokoban\prompts\run-kimi.ps1','-Prompt','06d-young-heights-fix-1','-Scope','logic'
   ```
3. Wait **once** (one background command, timeout 3 hours, no loop of your own) for `prompts\logs\06d-young-heights-fix-1.logic.kimi.done`, then print it.
4. If it shows `exit=0` and `quota=0`, start Argon, detached:
   ```powershell
   Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\sokoban\prompts\run-agy.ps1','-Prompt','06d-young-heights-fix-1','-Scope','art'
   ```
   and wait once the same way for `prompts\logs\06d-young-heights-fix-1.art.done`. Otherwise do not start Argon.
5. Report in at most eight lines: each `.done` line; for `quota=1` or a non-zero exit, that log's last 20 lines (NUL bytes removed).
