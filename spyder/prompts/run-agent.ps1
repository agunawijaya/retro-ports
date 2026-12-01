# Runs one task with Codex or Kimi in the Spyder folder, detached from the
# caller, and leaves a log plus a done-marker behind. The twin of run-agy.ps1
# and run-opencode.ps1, with the same .done format so one background wait works.
#
#   powershell -File prompts\run-agent.ps1 -Agent codex -Prompt 20-greenhouse
#   powershell -File prompts\run-agent.ps1 -Agent kimi  -Brief briefs\22-checks.md
#
# -Agent  codex | kimi
# -Prompt <NN-name>  a prompt in prompts/ ; -Scope logic (default) or full
# -Brief  <path>     a smaller written brief (from Claude Code) instead of a prompt
# -Model             codex: gpt-6-luna (config default) ; kimi: kimi-code/k3.1-pro (default here)
# -NoteFile <path>   extra note appended to the task (what runs in parallel, files to avoid)
#
# The .done file reads:  exit=<code> quota=<0|1> scope=<...> model=<id> minutes=<n>
param(
  [Parameter(Mandatory)][ValidateSet('codex', 'kimi')][string]$Agent,
  [string]$Prompt,
  [string]$Brief,
  [string]$Model,
  [ValidateSet('full', 'logic')][string]$Scope = 'logic',
  [string]$NoteFile
)

if (-not $Prompt -and -not $Brief) { throw 'Pass -Prompt or -Brief.' }
if (-not $Model) { $Model = if ($Agent -eq 'kimi') { 'kimi-code/k3.1-pro' } else { 'gpt-6-luna' } }

$root = 'E:\Projects\retro-ports\spyder'
$logs = Join-Path $root 'prompts\logs'
New-Item -ItemType Directory -Force -Path $logs | Out-Null

$name = if ($Prompt) { $Prompt } else { [IO.Path]::GetFileNameWithoutExtension($Brief) }
$tag  = "$name.$Agent"
$log  = Join-Path $logs "$tag.log"
$done = Join-Path $logs "$tag.done"
Remove-Item $done -ErrorAction SilentlyContinue

# Same task text as the other runners, so every agent gets the same contract.
if ($Brief) {
  $task = "Read $Brief and carry it out completely. Work in $root. Follow CLAUDE.md's rules on images and git."
} elseif ($Scope -eq 'logic') {
  $task = "Read prompts/$Prompt.md. Do ONLY the sections marked [LOGIC] (and [TEXT] if any). For every [ART] item, build a clear blockout " +
          "instead of painting: simple shapes in the palette at the exact positions and sizes the prompt gives, each " +
          "drawing function marked with a comment '// ART: blockout - <item>'. Do not try to make the art look finished. " +
          "Run every check the prompt asks for. Write review/prompts/$Prompt/summary.md with a section 'Left for ART' " +
          "listing every blockout, and a line saying it was built by $Agent ($Model). Do not make the review sheet. Work in $root."
} else {
  $task = "Read prompts/$Prompt.md and carry it out completely. Work in $root."
}
$task += " Never run a search tool (rg, grep, findstr) without a path: on Windows it waits on stdin forever. No git commits."
if ($NoteFile -and (Test-Path $NoteFile)) { $task += "`n`nNote from Claude Code:`n" + (Get-Content $NoteFile -Raw) }

Set-Location $root
$started = Get-Date
"[$started] $Agent $Model scope=$Scope :: $name" | Out-File $log -Encoding utf8

# Pipe in nothing: with an open console stdin, these CLIs can sit waiting for input.
if ($Agent -eq 'codex') {
  # workspace-write keeps its writes inside the repo; exec mode never stops to ask.
  # If the headless-browser checks fail inside the sandbox, the summary says so and
  # Claude Code runs them through qa-scout instead (do not widen the sandbox on its own).
  $null | & codex exec -m $Model -s workspace-write --skip-git-repo-check -C $root $task 2>&1 | Out-File $log -Append -Encoding utf8
} else {
  # kimi's -p mode cannot take --auto; it runs routine edits and commands on its own.
  $null | & kimi -m $Model -p $task 2>&1 | Out-File $log -Append -Encoding utf8
}
$code = $LASTEXITCODE

# Narrow on purpose: the log also holds code the model wrote.
$quotaPattern = 'rate.?limit(ed)?|\b429\b.*(too many|limit)|insufficient.?(balance|quota|credit)|quota.?(exceeded|exhausted)|usage limit|RESOURCE_EXHAUSTED'
$quota = if (Select-String -Path $log -Pattern $quotaPattern -Quiet) { 1 } else { 0 }
$finished = Get-Date
"exit=$code quota=$quota scope=$Scope model=$Model started=$started finished=$finished minutes=$([math]::Round(($finished - $started).TotalMinutes, 1))" |
  Out-File $done -Encoding utf8
