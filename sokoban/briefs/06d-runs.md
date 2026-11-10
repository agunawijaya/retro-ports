# Brief: run 06d's two jobs, Flash then Argon (qa-scout)

## Pembagian kerja

- **Haiku (you):** start the Flash [LOGIC] run, wait for it once; if it succeeded, start the Argon [ART] run, wait for it once; report. Edit nothing.
- **Flash** (agy): the [LOGIC] of `prompts/06d-young-heights.md`.
- **Argon** (agy): the [ART] of the same prompt, after Flash.
- **Opus:** reviews once at the end.

## Steps (PowerShell, in `E:\Projects\retro-ports\sokoban`)

1. Check: no `agy` process (`Get-Process agy -ErrorAction SilentlyContinue`); `prompts\logs\06d-young-heights.logic.done` and `.art.done` absent. If not, stop and report.
2. Start Flash, detached:
   ```powershell
   Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\sokoban\prompts\run-agy.ps1','-Prompt','06d-young-heights','-Model','gemini-3.8-flash-high','-Scope','logic'
   ```
3. Wait **once** (one background command, timeout 3 hours, no polling loop of your own):
   ```powershell
   while (-not (Test-Path 'E:\Projects\retro-ports\sokoban\prompts\logs\06d-young-heights.logic.done')) { Start-Sleep 60 }; Get-Content 'E:\Projects\retro-ports\sokoban\prompts\logs\06d-young-heights.logic.done'
   ```
4. If that line shows `exit=0` and `quota=0`: start Argon, detached:
   ```powershell
   Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\sokoban\prompts\run-agy.ps1','-Prompt','06d-young-heights','-Scope','art'
   ```
   and wait once the same way for `prompts\logs\06d-young-heights.art.done`. If the Flash line shows anything else, do **not** start Argon; go to step 5.
5. Report in at most eight lines: each `.done` line; for any `quota=1` or non-zero exit, the last 20 lines of that log (NUL bytes removed: `((Get-Content <log> -Raw) -replace "`0", '') -split "`n" | Select-Object -Last 20`).
