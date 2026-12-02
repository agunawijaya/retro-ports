# Spyder: working in this folder

Open every session at `E:\Projects\retro-ports\spyder` (not `...\spyder\web` — that folder is an empty leftover from the repo's standard game shape; Spyder's actual port lives in `game/`). Talk to the owner in Indonesian; prompts and code stay in English.

This file is now the **single, self-contained** reference for how Spyder is built: who does the work, how a prompt runs, and the traps that have already cost a session. It used to split this across the global `~/.claude/CLAUDE.md` and `prompts/CLAUDE-CODE.md`; the crew rules ("Aturan Kru") moved out of the global file on 2026-10-30 to scope to a different project, so everything Spyder needs is inlined here instead. `prompts/CLAUDE-CODE.md` still exists as a short pointer to this file, kept for the trigger phrase "Read prompts/CLAUDE-CODE.md and follow it."

The subagents `engineer` (sonnet) and `qa-scout` (haiku) are global (`~/.claude/agents/engineer.md`, `qa-scout.md`) and available in every session regardless of this file.

## What Spyder is

A 2D house-cleaning game (DESIGN.md, ART-DIRECTION.md) built as a web port. The architect (a separate claude.ai chat) designs rooms and mechanics and writes build prompts into `prompts/NN-name.md`. Claude Code (this session) does not write game code itself — it hands each prompt to Gemini through the Antigravity CLI (`agy`), reviews the result once, paints whatever Gemini could not, and reports back.

```mermaid
flowchart LR
    A["Architect (claude.ai chat)<br/>writes prompts/NN-*.md"] --> CC["Claude Code (you)<br/>divides the work, reviews, reports"]
    CC -->|"run-agy.ps1"| G["Gemini via agy<br/>builds the bulk of each prompt"]
    CC -->|"briefs/*.md"| E["engineer (sonnet)<br/>small mechanical fixes"]
    CC -->|"briefs/*.md"| Q["qa-scout (haiku)<br/>renders, runs checks"]
    G -->|"done marker, NOTES.md,<br/>Left for ART"| CC
    CC -->|"paints [ART]"| CC
    CC -->|"short verdict, Indonesian"| O["Owner"]
```

## Who divides the work

The architect's prompts do not say who does what. **Claude Code (Opus) divides every prompt itself**, before starting anything, and writes the division into `briefs/NN-name.md` under a heading **Pembagian kerja**, with three parts:

- **Opus itself:** every visual and gameplay decision, all [ART] that Argon does not paint, the critique rounds, the review and approval of every result, and the report to the owner.
- **Delegated:** `engineer` gets mechanical [LOGIC] from a written brief. `qa-scout` gets running, rendering and checking.
- **Agy:** the prompt as a whole (Argon, `-Scope full`), or only its [LOGIC] (Flash, `-Scope logic`) when Argon is out of quota.

The brief refers to `DESIGN.md` and `ART-DIRECTION.md` rather than repeating them.

### Default split for a room prompt

| Work | Goes to |
|---|---|
| The whole prompt, Argon available | Agy (Argon, `-Scope full`), then Opus reviews |
| [LOGIC] when Argon is out of quota | Agy (Flash, `-Scope logic`) |
| [ART]: painting, light, glow, props, the look | Opus; never Flash, never a subagent |
| Small [LOGIC] fixes found in review (wiring state the art needs, QA states, guards in `game/lib/`) | `engineer`, with a brief that names the files and the expected behaviour |
| Hero shots (`shoot.mjs`), `regress`, `checks`, `flowtest`, `perf`, `audit`, console errors, headless play-throughs, reading Agy's log and its "Left for ART" | `qa-scout`, reporting the exact output |
| Judging the renders, the critique rounds, the verdict | Opus |

This is the default. When a prompt calls for something else, the brief says so and gives the reason.

### Deciding, in this order

1. Is it [ART], or a visual or gameplay decision? Then it goes to Opus (or to Argon, if Argon is painting the whole prompt).
2. Is it a whole prompt, or a whole [LOGIC] section with a full specification that can run on its own? Then it goes to **Agy**. Every room prompt from the architect starts here.
3. Is it running, rendering, checking or reading, with no decision in it? Then it goes to `qa-scout`.
4. What is left is small, mechanical code work that turned up during review, or the glue between Agy's logic and Opus's art. That goes to `engineer`.

**`engineer` never takes a whole prompt or a whole [LOGIC] section while Agy can run it.** It does so only when Argon and Flash have both failed (`quota=1` or an error in the `.done` file). The brief and the report then say so.

**Visual and gameplay decisions are never delegated**, to `engineer`, `qa-scout`, or Flash. `engineer`'s own role file refuses them too (it is told to stop and report the question instead).

## The crew (from 2026-11-30)

Nine members. External runners each have their own account, so any two can run at once when their files do not overlap.

| Crew member | How it is called | Use it for | Never |
|---|---|---|---|
| **Opus 5.5** (you) | - | Dividing the work, every visual/gameplay decision, [ART] only when Argon refuses, the one review, the report | Mechanical work another member can do |
| **Sonnet** | `engineer` subagent | Small [LOGIC] fixes and glue found in review, from a brief | Whole prompts while a runner can take them; any visual decision |
| **Haiku** | `qa-scout` subagent | Running tools, renders, reading logs and "Left for ART", reporting exact output | Decisions, code |
| **Agy Neon** (`gemini-4-neon-xhigh`; Argon's model is gone since 2026-12-01) | `run-agy.ps1 -Model gemini-4-neon-xhigh` | **The painter.** An "-art" run after a logic run (as `17-lore-scrapbook-art.md` did), or a whole prompt | - |
| **Codex** (`gpt-6-luna`, xhigh) | `run-agent.ps1 -Agent codex` | [LOGIC] that changes the core: `room-runtime.js`, the boss framework, save migration, cameras. Strong but slow and costly: one run at a time | Painting |
| **DeepSeek v4 Pro** (`deepseek/deepseek-v4-pro`) | `run-opencode.ps1` | [LOGIC] of a room prompt (layout, spawns, rules, QA states, checks) | Painting |
| **Kimi** (`kimi-code/k3.1-pro`) | `run-agent.ps1 -Agent kimi` | [LOGIC] + [TEXT] of flow and UI prompts (screens, triggers, progress, menus) | Painting. Kimi's own first Spyder build is the "EGA" one the owner rejected |
| **Agy Flash** (`gemini-3.8-flash-high`) | `run-agy.ps1 -Model gemini-3.8-flash-high -Scope logic` | [LOGIC] fallback when the assigned runner fails or is out of quota | Painting |
| **Small briefs**: DeepSeek v4.1 Flash (`opencode/deepseek-v4.1-flash-free`, free) or Kimi highspeed (`kimi-code/kimi-for-coding-highspeed`) | `run-opencode.ps1 -Model ... -Brief` / `run-agent.ps1 -Agent kimi -Model ... -Brief` | Mechanical briefs with a full spec: a check, a data table, docs, NOTES.md, QA hooks | Painting, judgement, shared `game/lib/` core |

### The standard split for a prompt (from 20 on)

1. **[LOGIC] (and [TEXT])** goes to the runner the queue names, `-Scope logic`: blockouts marked `// ART: blockout`.
2. **[ART]** goes to **Argon** in a second run: write `prompts/NN-name-art.md` (the prompt's [ART] sections plus the "Left for ART" list; the logic code stays as it is), run it with `run-agy.ps1 -Prompt NN-name-art`.
3. **Opus paints** only if Argon refuses (`quota=1`) or its art fails review twice.
4. Review once, as always.

This keeps Argon's quota for painting, the one thing only Argon and Opus may do.

**[LOGIC] fallback:** the assigned runner, then Agy Flash, then `engineer` (say so).
**[ART] is only ever Argon or Opus.** No other member paints, not even a "small" prop.

### The trials (20, 21, 22)

Codex, DeepSeek v4 Pro and Kimi have never built a Spyder prompt. Each gets one:

| Prompt | [LOGIC] runner on trial | Why this one |
|---|---|---|
| 20 Greenhouse | Codex | Adds a vertical camera to `room-runtime.js`: core work |
| 21 The Wall | DeepSeek v4 Pro | A room plus a boss on the existing framework |
| 22 Endings | Kimi | Flow: triggers, branches, scrapbook page, credits |

Review each exactly as Flash's: checks, regression, does the summary match the code (Flash's did not at 17 and 19), are blockouts marked. Add one line to the summary: **"<runner> vs Flash: better / same / worse - why"**. After the three, rank them in this file and set the default runner per kind of work.

### Runners

```powershell
# Agy (Argon / Flash)
Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\spyder\prompts\run-agy.ps1','-Prompt','<NN-name>'
# DeepSeek (OpenCode)
Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\spyder\prompts\run-opencode.ps1','-Prompt','<NN-name>'
# Codex or Kimi
Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\spyder\prompts\run-agent.ps1','-Agent','codex','-Prompt','<NN-name>'
# common options: -Scope logic|full (default logic for opencode/agent)  -Brief briefs\<file>.md  -NoteFile <path>  -Model <id>
```

Every runner writes `prompts/logs/<name>.<tag>.log` and a `.done` marker in the same `exit= quota= scope= model= minutes=` format, so one background wait works for all. All of them pipe in an empty stdin (with an open console stdin, `opencode` and others wait forever). Codex runs in its `workspace-write` sandbox; if its headless-browser checks fail there, it says so in the summary and `qa-scout` runs them instead (do not widen the sandbox on your own).

Smoke-tested 2026-11-30: Codex, DeepSeek v4 Pro (balance topped up), Kimi k3.1-pro each answered and wrote a file.

## Model policy (decided by the owner, 2026-10-29; extended 2026-10-30 with DeepSeek, see "The crew")

Every prompt marks its sections **[LOGIC]** (data, layout numbers, gameplay, spawns, rules, QA hooks, tests, tools) or **[ART]** (painting, lighting, glow, props, the look).

| Situation | [LOGIC] | [ART] |
|---|---|---|
| Gemini 4 Argon available | Argon (`-Scope full`) | Argon, same run |
| Argon quota used up | The runner the queue names (`-Scope logic`), then Agy Flash, then `engineer` | Argon in an "-art" run when it is back; **Opus** paints only if Argon refuses |

- **Never let Flash paint.** Its painting was rejected early on and had to be redone — the double cost the owner wants to avoid.
- A quota failure shows as `quota=1` in the `.done` file (usually after a few seconds). Move on in the fallback order; do not retry the same runner in a loop. Try Argon again only at the next prompt.
- After any `logic` run: read its `summary.md` section "Left for ART" and check it against the code, then hand the [ART] to Argon (an "-art" prompt) or, if Argon refuses, paint it yourself in the files the prompt names (keep the [LOGIC] code as it is). Run only the checks the prompt lists, make the sheet and finish the summary with `review.mjs`. Note who built and who painted.
- Painting yourself is the expensive path: do it once, aimed at the reference, without extra critique rounds beyond what the prompt asks.

## How to run a prompt

1. Check the repo first: is `prompts/logs/<NN-name>.done` already there, or is an `agy` process running (`Get-CimInstance Win32_Process -Filter "Name='agy.exe'" | Where-Object { $_.CommandLine -match 'retro-ports\\spyder' }`)? Never start a prompt that is already running or done.
2. Start it detached:
   ```powershell
   Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\spyder\prompts\run-agy.ps1','-Prompt','<NN-name>'
   ```
   It runs `agy -p` with `gemini-4-argon-high` by default (pass `-Model` to change, `-Scope logic` for a Flash logic-only run, `-NoteFile <path>` to append a short note to the task — e.g. what else is running in parallel and which files to stay out of). It writes `prompts/logs/<NN-name>.log` (or `<NN-name>.logic.log` for a logic run) and, at the end, `prompts/logs/<NN-name>.done` (`exit=… quota=0|1 scope=… model=… minutes=…`). This account does not support `--mode auto`; the script uses the default mode with auto-approved permissions, and that warning in the log is harmless.
3. Wait **once**, in the background (a single background command with a long timeout), rather than polling in a loop.
4. On `quota=1`: rename the log/done files to `*.argon-quota.*` (or `*.dspro-quota.*`, `*.flash-quota.*`), start the next [LOGIC] runner in the fallback order (DeepSeek v4 Pro, then Agy Flash), and wait again.
5. When done: read the `.done` file, `review/prompts/<NN-name>/summary.md`, and (if Agy made one) the sheet.
6. Review against `ART-DIRECTION.md` and `reference/screens/`. Judge: does each frame look like the same game as the reference? Is every fix in the prompt visible on the sheet?
7. Append the verdict to `summary.md` (`**Claude Code review:** approved` or `fix needed — …`) and rebuild the gallery (`node game/tools/review.mjs gallery`). Report to the owner in Indonesian, short: what got done, what parts went to Agy/engineer/qa-scout, your verdict, and that the gallery is at `review/index.html`.
8. If a fix is needed: write a short follow-up (either a `prompts/NN-name-fix-1.md` for Agy, or a `briefs/` for `engineer`), run it the same way, review once more. At most two follow-ups per prompt before reporting the remainder to the owner.

### Two prompts in parallel

When the queue allows two prompts to run together, start both with `run-agy.ps1` (two `Start-Process` calls), then wait once for **both** done markers. If one prompt's Agy run depends on another finishing first (e.g. both touch `game/lib/`), chain it: wait for the first `.done`, then start the second — see `briefs/13-study.md` for a worked example (it started automatically once `12-weapons-rest`'s logic run finished, via a background shell script).

## Keeping token use low (the owner pays for every model)

- **Never poll in a loop.** Start the build detached, then run one background wait that ends when the done marker appears.
- **Read only what a prompt's deliverable names**: the done marker, `review/prompts/<NN-name>/summary.md`, and a sheet if Agy made one. Delegate wider reading (logs, "Left for ART", file diffs) to `qa-scout`.
- **Images:** never write them anywhere but `review/` (via `review.mjs`) or `.scratch/`/the session scratchpad; empty `.scratch/` at the end of every prompt (ART-DIRECTION §15, "Where images go").
- **One review, not a QA loop.** At most two follow-ups per prompt.
- Delegate re-running regression/flow/perf/screenshot tools to `qa-scout` rather than doing it inline yourself.

## Traps

- **`gemini-4-argon-high` no longer exists in Agy (2026-12-01).** `run-agy.ps1`'s default model now fails in 4 s with "is not recognized as a known model". Agy lists Neon, Carbon, Hydrogen and `gemini-pro-orchestrator-argon` (`agy models` prints the ids). The owner chose **`gemini-4-neon-xhigh`** to paint prompt 22's art; pass `-Model gemini-4-neon-xhigh` until the owner decides the new default. **`gemini-3.8-flash-high` is gone too** (same error, 2026-12-01), so the [LOGIC] fallback "Agy Flash" no longer exists; for 23 the owner chose DeepSeek v4 Pro instead. **Codex's sandbox can lock out:** on 2026-12-01 every shell it started failed `CreateProcessWithLogonW failed: 1909` (the sandbox's Windows account locked) and it ended `exit=0` having changed nothing — read its log, not only the `.done`. The owner unlocks it; do not widen the sandbox.
- **Run the browser tools with Windows node, not WSL node.** On 2026-11-30 a session in WSL ran `checks.mjs` (2 fail, the fleeing timing) and `flowtest.mjs` (49 fail, every results card late or stale) under WSL's node; the same tree under Windows node (`powershell.exe -NoProfile -Command "cd E:\Projects\retro-ports\spyder\game\tools; node flowtest.mjs"`) passed 190/190 and 125/125. From WSL, call `/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe`; `powershell.exe` is not on WSL's PATH. The global `qa-scout`/`engineer` agents are not registered in a WSL session either: use a general-purpose agent with `model: haiku`/`sonnet` and the same brief.
- **The fleeing check is flaky even on Windows node.** `no nerve left: "You fled the room"` and `fled: the first button has the focus` failed once at CPU 5 % (2026-12-01) and passed on the next run. Re-run before blaming new code.
- **A runner may `git stash` to measure a baseline.** DeepSeek did on 23 (`git stash push -- <its own files>`, then `pop`). With two builds sharing the tree that can take the other build's work with it. After any run, check `git stash list` is empty; the note files now forbid it.
- **Two rounds of A/B perf are not enough for a heavy room.** On 2026-12-01 two alternating rounds showed the Kitchen +1.45 ms p95 after 24/25; ~16 alternating pairs showed +0.2 ms inside an 11–14 ms run-to-run spread. Take at least 8 pairs before calling a regression.
- **An OpenCode (DeepSeek) session can outlive its run.** `run-opencode.ps1` talks to the background `opencode.exe serve --service` (shared with other projects). On 2026-12-01 the `.done` file said the run had ended on "Insufficient Balance", yet the service kept the session going: at 21:20–21:39 it started `playthrough.mjs --route=all` in Spyder twice, colliding with the next runner. After every DeepSeek run, list the service's children (`Get-CimInstance Win32_Process` with `ParentProcessId` = the `opencode.exe serve` pid, and their children) and stop any that run in `spyder`. Do not restart the service itself. To end such a session: `opencode session list` (in the spyder folder), then `opencode session delete <id>` for the run's sessions — there is no abort; the transcript is already in `prompts/logs/`.
- **Run the browser test suites one at a time.** `flowtest.mjs` failed once on the Dining Room's real-time spawn check while two other headless jobs ran alongside it. Run alone, it passed.
- **Do not pass a positional argument to `regress.mjs`.** `node regress.mjs living-room` treats it as the output folder and writes `*-compare.png` into `game/tools/living-room/`, outside `.scratch/`.
- **An author `display:` beats the `hidden` attribute.** Any element that script shows and hides with `hidden` needs a `[hidden] { display: none }` rule if its class also sets `display`. `.tag__dots` and `.card__unlock` both shipped visible because of this.
- **Never use a negative `z-index` on HUD pieces.** It puts them behind the game canvas.
- **Never let two jobs write the same room's `art.js`.** While Agy is running, Opus paints in the scratchpad and installs the file only after the `.done` file appears.
- **A hand-placed QA critter that starts too close to the hero can bite it during the staging step**, leaving `hero.invulnerable` high enough to trigger the runtime's red "hurt pulse" over the whole frame. Give it the same stand-off distance the type's own default spawn uses (seen in the Study and the Upstairs Bathroom, both ~400+ px).
- **Headless shots of the HUD catch it invisible.** `#hud` fades in with a CSS transition, and headless Chrome advances transitions only when a frame is captured, so the first screenshot shows opacity 0. Add `#hud { transition: none !important; }` with `page.addStyleTag` and take a 10×10 warm-up shot first. Timed HUD pieces (the 2 s boss phase note) can expire inside one screenshot when the machine is loaded; trigger them through the real path and hold their hide timer for the shot (see `review/prompts/15-boss-system/summary.md`).
- **Check the machine is idle before trusting `flowtest`'s real-time checks.** Other projects run heavy jobs here (e.g. a 24-thread `solve.mjs`); under that load "runs in real time and spiders come" fails with one critter at 2.5 s.
- **`paintShape`'s inner shadow and rim are blur filters, and the GPU pays for them on the room's first frames, not when you paint.** On huge shapes (rafters ~1500 px long, full-height boards) that stall ran past `flowtest`'s settle time and failed "runs in real time" in the Attic three times. Use `innerShadow: 0, rim: 0` on large flat shapes and draw the lit/shadowed edge as a line.
- **Do not measure frame cost with a synchronous loop of `step()` calls.** Without yielding, the GPU queue fills and you get 1–2 s "frames" in any heavy room (the approved Kitchen too). Await `requestAnimationFrame` between frames, as `perf.mjs` does.
- **Before blaming new code for a flowtest "runs in real time" failure, run the baseline.** On 2026-11-07 it failed in 3–5 rooms (the Attic at t 0.1–0.9 s) with the CPU at 10–20 %. A git worktree of the previous commit, put in the scratchpad (outside the repo), failed the same way twice. So it was the machine, not prompts 17/18. Every other flowtest check passed.
  - **If the worktree borrows `node_modules` through a junction, delete the junction first** (`cmd /c rmdir <wt>\game\tools\node_modules`) and only then `git worktree remove`. `--force` followed the junction and emptied the real `game/tools/node_modules`; `npm ci` in `game/tools` put it back.
- **Agy dies on a large edit to a large file.** Prompt 18's fix ran twice for about 1 h each and ended on `stream idle timeout (5m0s)` (exit 3, retryable, not quota), having written nothing to the 80 KB `scenes.js`. The third run, told to edit one panel at a time (nothing over about 150 lines per edit, saving as it goes), finished in 27 min.
- **A logic run's done marker is `<NN-name>.logic.done`, not `<NN-name>.done`.** Wait on the right file.
- **Agy can hang for hours on its own `rg` with no path.** Prompt 19's Flash run sat idle from 18:14 to 20:23: "root agent idle; waiting for 2 background task(s)". The task was `rg "not built yet"` with no path, which on Windows reads stdin forever. If a run's log stops growing, list the children of `agy.exe` (`Get-CimInstance Win32_Process -Filter "ParentProcessId=<pid>"`). Killing the stuck `rg.exe` lets it carry on.
- **Check every QA state renders what it claims.** Prompt 19's `blackout` and `action` states called staging hooks that do not exist (`world.spawnCritter?.()`, `action.shadows`). The optional chaining kept them silent, and the frames had no Shadow Spider. Look at the shot before trusting a check that only says "stages without errors".
- **No double quotes in a `-NoteFile` for `run-agy.ps1`.** Windows PowerShell does not escape them inside a native argument, so the task split and `agy` refused it (exit 2). The runner now turns `"` into `'`; keep notes plain anyway.
- **A check that sets `hero.x/y` proves nothing about reach.** Prompt 17's lore check teleported the hero onto each item, so it passed while two items were uncollectable (the hero has no input during the makeover). Make a check walk, fall, or settle the way play does.
- **A `hover: true` string spider needs its feet replanted** (`rig.plantAll()`) after its `y` is force-set, or its legs render stretched to the ceiling in any QA state that doesn't step a frame afterward. Fixed at the source in `lib/spider-types/string.js`.

## Rules that never change

- `reference/` is the quality bar. It is changed only where a prompt explicitly says so.
- Nothing is committed or pushed unless the owner asks. When asked: list what will be committed, exclude `.scratch/`, `node_modules/`, logs and anything a running `agy` session is still writing, then commit with a descriptive message.
- Check the repo state before every action; sessions may have run without you knowing.

## Reporting

The report to the owner is in Indonesian. For each prompt it says which parts Opus did itself, which went to `engineer` or `qa-scout`, and which went to Agy (and which model). The summary in `review/prompts/<NN-name>/summary.md` records the same thing, and the brief in `briefs/NN-name.md` keeps a running "Run log" of what was tried and when.

## Right now

Prompts 00–22 are done and approved (00–19 on 2026-11-07, 20–22 on 2026-12-01; `review/index.html` has every sheet). 19 (the Basement) was built by Flash ([LOGIC]), two `engineer` fixes and Opus ([ART]), because Argon was out of quota until about 2026-11-14 (163 h from 17:21 on 11-07). The architect approved 16's phase notes, 17's scrapbook lines (the cover hint becomes "→ to open", done in 19 H1) and all of 18's captions; they are in `STORY.md` → "Approved extra lines".

20 (the Greenhouse) and 21 (The Wall) ran in parallel: [LOGIC] by Codex (20, 91 min) and DeepSeek v4 Pro (21, 41 min), [ART] by Argon in two parallel "-art" runs (~47 min each), then two `engineer` fixes on 20 (the map label in its narrow slot plus a new "label stays inside its room" check; caching the painted plants for frame time). Trial verdicts so far: **Codex better than Flash** (exact, proved jumps by input, but slow and it strayed into `screens.js`); **DeepSeek v4 Pro better than Flash** (fast, additive, honest about the other run). **Trial ranking (after 20–22):** 1. **DeepSeek v4 Pro** — fast (41 min), additive, exact, honest; 2. **Codex** — just as exact but slow (91 min) and it strayed outside its files; 3. **Kimi** — its CLI failed twice on 22 ("Prompt turn ended with reason: failed") and never reported; Flash finished it. **Defaults from 23 on:** room and flow/UI [LOGIC] → DeepSeek v4 Pro; core [LOGIC] (`room-runtime.js`, save, cameras, boss framework) → Codex; fallback Agy Flash, then `engineer`. Kimi only for small briefs, if at all. [ART] → `gemini-4-neon-xhigh` until the owner names a new painter (Argon's model is gone; see Traps). Open for the architect: 21's phase notes "It wakes." and "The light breaks through."; 20's sunflower stake "TOMMY". The Greenhouse runs at p95 ~11–12 ms in `perf.mjs`, over the 8 ms budget but in line with the approved Kitchen and Basement on this machine.

The queue — the secret rooms and the endings:

| Order | Prompt | How |
|---|---|---|
| ~~1~~ | ~~`prompts/19-basement.md`~~ | Done, approved 2026-11-07. |
| ~~2~~ | ~~`prompts/20-greenhouse.md` + `prompts/21-the-wall.md`~~ | Done, approved 2026-12-01. Was: **in parallel**. 20: [LOGIC] **Codex** (trial), then `20-greenhouse-art.md` on Argon. 21: [LOGIC] **DeepSeek v4 Pro** (trial), then `21-the-wall-art.md` on Argon. 20 alone may add a vertical camera to `room-runtime.js`; 21 adds `old-grey.js` and only additive `boss.js` hooks. Give each a `-NoteFile` naming the other's files. The two Argon art runs may also go in parallel. |
| ~~3~~ | ~~`prompts/22-endings.md`~~ | Done, approved 2026-12-01: Kimi then Flash ([LOGIC]), Neon XHigh ([ART]). Was: **alone**. [LOGIC]+[TEXT] **Kimi** (trial), then `22-endings-art.md` on Argon (the twelve panels and the reveal portrait). The reveal (the hero is Thomas) is allowed only here. |
| ~~4~~ | ~~`prompts/22-endings-fix-1.md` + `prompts/23-characters-free-play.md`~~ | Done, approved 2026-12-01: fix-1 DeepSeek + Neon; 23 DeepSeek (Codex's sandbox locked, Flash gone) + Neon. Was: **in parallel**. Fix 1: [LOGIC] **DeepSeek v4 Pro**, [ART] (two hooded panels) **Neon**. 23: [LOGIC]+[TEXT] **Codex** (it changes `hero.js` and adds Free Play to the core), then `23-characters-free-play-art.md` on **Neon** (three new looks on the same rig, four portraits). The Exterminator in story mode must regress identically. |
| 5 | `prompts/24-progression-achievements.md` + `prompts/25-settings-touch-access.md` | Done, approved 2026-12-01 by the architect from both sheets (Claude Code's review lines were missing; see the summaries). Was: **in parallel**. 24: [LOGIC]+[TEXT] **DeepSeek v4 Pro**; 25: [LOGIC] **Codex** (input and touch are core). Then one Neon "-art" run each. Both add to the title card: give each a `-NoteFile` saying so. |
| 6 | `prompts/26-final-qa.md` | Done 2026-12-02, approved with one gap: the play-through bot stops in the Greenhouse (routes 2–4 proved by checks/flowtest, not one continuous run). Was: **Alone**, after 24 and 25. No new features. `qa-scout` drives the long runs one at a time; fixes go to the member the prompt names per kind of defect. Ends with the report to the owner: ready for his decision on commit and publish. |

The architect approved 20's "TOMMY", 21's two phase notes, 22's "17 Ashworth Lane", "THE HELPER!" and the Helper replay rule (all in `STORY.md`). `STORY.md` now also has **"Story mode and Free Play"**: the story is always the Exterminator (Thomas) with no bonus; the three other characters are hired help for Free Play only.
**DeepSeek v4 Pro is topped up** (owner, 2026-11-30). See "The crew" for who builds what from 20 on.

| Next | Prompt | How |
|---|---|---|
| 7 | `prompts/27-endgame-proof.md` | Done 2026-12-02: two game blockers fixed (dart cull in tall rooms; Greenhouse spawns run out). Routes 1–2 still unproved (the bot pops the marked sacs); owner decides. Was: **Alone.** Closes 26's gap: prove every platform and target is reachable with real physics (all 15 rooms), fix only what that proves, then play the endgame by input from a save fixture (Greenhouse, The Wall, both later endings, the replay rule, Free Play / Daily / Workshop). Crew as the prompt says (DeepSeek if its balance holds, else `engineer`; not Codex). |
| 8 | `prompts/28-spare-the-sacs.md` | Done 2026-12-02: three marked-sac rule breaks fixed (foam/flame cone, area hits, Sonic Pulse); the bot spares on purpose but still cannot clear the Greenhouse, so the endgame is not bot-played end to end. Owner decides. Was: **Alone. The last prompt.** 27 is done and approved for its two blocker fixes (dart cull in tall rooms, Greenhouse spider director). 28: prove only the player's own shot can pop a marked sac (Sonic Pulse included), make the bot spare/pop on purpose, then play routes 1 and 2 of 27's fixture to the end. `engineer` + `qa-scout`; no external runner. |

After 28 the game is complete; the next step is the owner's decision (commit, publish, or more). Do not invent new rooms or mechanics while waiting.

`STORY.md` is the story bible: every text in the game comes from it. If a prompt needs a line it does not have, write it in A.'s voice and list it in the summary for the architect.

What 19 left that 20 and 21 must know:
- **The window well and the garden door are not where prompt 19 put them** (the HUD card covered them): the window is at x 1290–1410, the door at y 360–520. The Greenhouse (20) starts behind that door.
- **New runtime hooks:**
  - `art.ambient(mk, live, t)` lets a room set its own ambient;
  - `critter.drawGlow(ctx, light)` replaces the default eye glint after the lighting pass;
  - `qa.action.shadows` stages Shadow Spiders.
- **On the plan,** the cellar is its own small plan at x 696–910, y 676–836; the Greenhouse's and The Wall's reserved boxes are unchanged. A secret room's doors and windows are hidden while it is secret, and the slip shows once per room (`progress.secretNotes`).
- `game/rooms/basement/NOTES.md` has the decisions and traps.

What 17 and 18 left that the next prompt must know:
- **Lore items** live in `game/lib/lore.js` (logic) and `game/lib/lore-art.js` (painted; it replaces `S.lore.DRAW_FNS`, `drawGlint` and `drawFlip`).
- A revealed item falls to the surface below it. A `makeover` item is revealed by the sweep and collects itself, because the hero has no input during the makeover.
- A lore pickup is a flat +200: `award(…, { flat: true })`.
- **Cutscenes** live in `game/cutscenes/` and are replayed from the scrapbook's Memories page. Use `?cutscenes=off` for any headless test that starts a new game.
