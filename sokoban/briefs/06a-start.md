# Brief: start 06a's run on Flash, and wait for it (qa-scout)

## Pembagian kerja

- **Haiku (you):** start the run, wait once in the background, report the done marker. Nothing else.
- **Flash** (agy): the whole of `prompts/06a-sets-import.md` (its *Pembagian kerja*, step 1).
- **Opus:** waits, then reviews.

## Steps (PowerShell)

1. Check: no `agy` process is running (`Get-Process agy -ErrorAction SilentlyContinue`), and `E:\Projects\retro-ports\sokoban\prompts\logs\06a-sets-import.done` does not exist. If either is not true, stop and report.
2. Start it, detached:
   ```powershell
   Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\sokoban\prompts\run-agy.ps1','-Prompt','06a-sets-import','-Model','gemini-3.8-flash-high','-Scope','full'
   ```
3. Wait **once**, as one background command with a long timeout (2 hours); never a polling loop of your own:
   ```powershell
   while (-not (Test-Path 'E:\Projects\retro-ports\sokoban\prompts\logs\06a-sets-import.done')) { Start-Sleep 60 }; Get-Content 'E:\Projects\retro-ports\sokoban\prompts\logs\06a-sets-import.done'
   ```
   If it times out: check `Get-Process agy` and the last 20 lines of `prompts\logs\06a-sets-import.log` once, then wait again the same way.
4. When the `.done` file is there: report its line. If it says `quota=1` or a non-zero exit, also report the log's last 20 lines (read the log with NUL bytes removed: `((Get-Content <log> -Raw) -replace "`0", '') -split "`n" | Select-Object -Last 20`).
5. Report in at most six lines.

Do not edit any file, and do not open the summary, the sheet or the source.
