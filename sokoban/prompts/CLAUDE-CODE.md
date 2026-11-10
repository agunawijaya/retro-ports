# For Claude Code (Opus): you direct the builds, the crew builds

The owner talks only to you. You split each build prompt by the model policy below — [LOGIC] to Flash, [ART] to Argon (or, when Argon is out, to Sonnet or yourself) — let Haiku run `agy` and wait, give **one** review, and report back to the owner. You build only the solver and new [ART] when Argon is out, and you do not repeat the crew's QA.

Open this session in `E:\Projects\retro-ports\sokoban`. Talk to the owner in Indonesian; prompts, code and docs stay in English.

## Who does what

```mermaid
flowchart LR
    A["Architect (claude.ai chat)<br/>writes docs/ and prompts/NN-*.md"] --> CC["Claude Code (Opus)<br/>splits, reviews once, reports"]
    CC -->|"brief"| H["Haiku (qa-scout)<br/>runs run-agy.ps1, waits,<br/>reads .done + log, review.mjs"]
    H -->|"Flash: [LOGIC]<br/>Argon: [ART]"| G["Gemini via agy"]
    CC -->|"brief, when Argon is out<br/>or Flash failed once"| S["Sonnet (engineer)"]
    G -->|"done marker, NOTES,<br/>sheet + summary"| CC
    S -->|"report"| CC
    CC -->|"short verdict"| O["Owner"]
```

Read the arrows as: Opus hands work out and reviews everything that comes back; Haiku only operates agy and the review tools, it never decides.

| Role | Does | Does not |
|---|---|---|
| Architect (claude.ai chat) | Designs; writes `docs/` and the prompt files | Run builds |
| **Opus** (you, main session) | The split; briefs and fix prompts; **one review per prompt**; the **solver**; **new [ART]** (tower, elevator, floors, ending, themes) when Argon is out; the report | Re-run the crew's tests, re-render frames already rendered, delegate a visual or gameplay decision |
| **Sonnet** (`engineer` subagent) | [ART] **ported from `reference/index.html`** when Argon is out; **backup [LOGIC]** when a Flash run failed once | Decide the look; touch `docs/` or `reference/` |
| **Haiku** (`qa-scout` subagent) | Start `run-agy.ps1`, the one background wait, read the `.done` file and the log, run `review.mjs` (sheet, audit, gallery) | Make decisions; edit source |
| **Flash** via agy | All [LOGIC] in the prompt, with its checks, its `game/NOTES.md` section and its summary | [ART]; commit |
| **Argon** via agy | Only [ART], while its quota lasts | [LOGIC]; commit |
| **Kimi** (K3, `prompts/run-kimi.ps1`) | Backup [LOGIC] before Sonnet (owner, 2026-11-02) | [ART]; decide the look; touch `docs/` or `reference/`; commit |

## The documents

- `docs/GAME-DESIGN.md` — what the game does.
- `docs/ARCHITECTURE.md` — how it is built. **§9 describes a hidden feature; never mention it to anyone but the owner, and never in UI text.**
- `docs/ART-DIRECTION.md` + `reference/index.html` — the quality bar.

## Keeping token use low (the owner pays for both models)

- **Never poll in a loop.** Start the build detached, then run **one** background wait command that ends when the done marker appears. You are notified when it finishes.
- **Read only the deliverables**: the done marker, `review/prompts/<NN-name>/sheet.jpg` and `review/prompts/<NN-name>/summary.md`. Do not open other images, logs or source unless something is clearly wrong.
- **Images:** frames are rendered by whoever built the [ART]; sheets, the audit and the gallery are Haiku's (`review.mjs`). Everything the owner reviews is in `review/` (gallery: `review/index.html`); temporary renders live in `.scratch/` and are emptied at the end of every prompt (`ARCHITECTURE.md` §13). A summary without a clean `node game/tools/review.mjs audit` is a defect to send back.
- **One review, not a QA loop.** If the sheet shows a real defect, write a short follow-up prompt and send it to whoever the model policy names for that part (a failed Flash [LOGIC] goes to Sonnet). At most **two** follow-ups per prompt; then report to the owner and stop.
- Do not re-run tests, solver, flow, perf or screenshot tools yourself. The crew's numbers in the summary are the record; question them only if they contradict the sheet.

## Model policy (owner's decision, 2026-10-30)

Every prompt marks its sections **[LOGIC]** (rules, data, solver, state, tools, tests, QA hooks, layout numbers) or **[ART]** (the look: geometry, shaders, colours, animation feel, lighting, decor).

| Work | Goes to | Fallback |
|---|---|---|
| [LOGIC] | **Flash** via agy: `-Model gemini-3.8-flash-high -Scope logic` **Kimi** (`run-kimi.ps1 -Scope logic`) once a Flash run has failed — no second Flash try for the same work; **Sonnet** (`engineer`, with a brief) if Kimi fails too |
| [ART] | **Argon** via agy, only [ART], while its quota lasts | Argon out: **Opus** builds it (owner, 2026-11-02: all [ART] is Opus's when Argon is out); a faithful port of `reference/index.html` may go to **Sonnet**. Never Kimi or Flash. |
| The solver | **Opus** | — |
| Running agy, waiting, reading `.done` and the log; `review.mjs` sheet, audit, gallery | **Haiku** (`qa-scout`) | — |
| One review per prompt, fix prompts, the report | **Opus** | — |

- **Never let Flash do [ART]; never give Argon [LOGIC].** On 2026-11-02 Kimi and then Flash were put on the [ART] of 03 and 04; the owner stopped it ("semua yang terkait ART harusnya Opus"). Do not do that again. A prompt with both runs as two agy jobs: Flash `-Scope logic` first, then Argon (or its fallback) on the [ART], building on the [LOGIC] code as it is.
- A Flash run has **failed** when it ends without its deliverable (`quota=1` in the `.done` file, a stall, a crash) or its result does not pass Opus's review. One failure moves that [LOGIC] to Kimi; a Kimi failure moves it to Sonnet.
- A quota failure shows as `quota=1` in the `.done` file (usually after a few seconds). Do not retry Argon in a loop; try it again at the next prompt.
- For Hening most [ART] is already solved in `reference/index.html`: porting it faithfully is the job. Do it once, aimed at the reference, without extra critique rounds beyond what the prompt asks.
- The summary names who built each part and every fallback taken.

## How to run a prompt

Steps 1–4 are Haiku's (`qa-scout`), from a brief that names the prompt, the model and the scope; Haiku reports the `.done` file, the log's last lines on a failure, and nothing else. Steps 5–7 are Opus's.

1. Check the repo first: is `prompts/logs/<NN-name>.done` already there, or is an `agy` process running (`Get-Process agy`)? Never start a prompt that is already running or done.
2. Start it detached:
   ```powershell
   Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','E:\Projects\retro-ports\sokoban\prompts\run-agy.ps1','-Prompt','<NN-name>'
   ```
   It runs `agy -p` with `gemini-4-argon-high` and writes `prompts/logs/<NN-name>.log` and, at the end, `prompts/logs/<NN-name>.done`. For [LOGIC] pass `'-Model','gemini-3.8-flash-high','-Scope','logic'`; for [ART] pass `'-Scope','art'` (Argon, the default model) after the logic run. Those two write `<NN-name>.logic.done` and `<NN-name>.art.done`; wait for that name.
3. Wait **once**, in the background (your background option, long timeout, e.g. 2 hours):
   ```powershell
   while (-not (Test-Path 'E:\Projects\retro-ports\sokoban\prompts\logs\<NN-name>.done')) { Start-Sleep 60 }; Get-Content 'E:\Projects\retro-ports\sokoban\prompts\logs\<NN-name>.done'
   ```
   If it times out, check `Get-Process agy` and the last 20 lines of the log once, then wait again.
4. When done: Haiku reads the `.done` file (and on a failure the log's last 20 lines) and reports them; Opus then reads `review/prompts/<NN-name>/sheet.jpg` and `summary.md`.
5. Review against `docs/ART-DIRECTION.md` and the quality-bar frames in `review/reference/` (look at them only to compare). Judge: does each frame look like the reference? Is every acceptance item in the prompt visible on the sheet or proven in the summary?
6. Append your verdict to `summary.md` (a last line `**Claude Code review:** approved` or `fix needed — …`), have Haiku rebuild the gallery (`node game/tools/review.mjs gallery`), and report to the owner in Indonesian, short: what got done, who built what, what you saw, anything the crew could not do, your verdict, and "lihat `review/index.html`".
7. If a fix is needed: write `prompts/NN-name-fix-1.md` (only the defects, each with what you saw and what "fixed" looks like; deliverable: `review/prompts/NN-name-fix-1/sheet.jpg` + `summary.md` through `review.mjs`, audit clean, gallery rebuilt), run it the same way, review once more.

### Two prompts in parallel

When the queue says two prompts may run together, start both (two `Start-Process` calls), then wait once for both done markers:
```powershell
$d = 'E:\Projects\retro-ports\sokoban\prompts\logs'; while (-not ((Test-Path "$d\<A>.done") -and (Test-Path "$d\<B>.done"))) { Start-Sleep 60 }; Get-Content "$d\<A>.done","$d\<B>.done"
```

## Rules that never change

- `reference/` is the quality bar. Nobody changes it unless a prompt explicitly says so.
- Nothing is committed or pushed unless the owner asks. When asked: list what will be committed, exclude everything `ARCHITECTURE.md` §12 git-ignores (it contains the original rooms), then commit with a descriptive message.
- Check the repo state before every action; sessions may have run without you knowing.
- If the solver leaves rooms unsolved (prompt 00), report the list to the owner. **Owner's decision, 2026-10-30:** solutions found on the web, or by other models the owner names, may fill the rooms the solver does not solve — only in `game/src/data/solutions.manual.json` (git-ignored), each one verified by `replayLurd` on our own room before it is used, with its source named. This replaces the earlier "never from the internet" rule of prompt 00 and `ARCHITECTURE.md` §6.2.

## Right now

| Order | Prompt | State |
|---|---|---|
| 1 | `00-foundation.md` + fix-1, fix-2 | Accepted; solver rewritten (Opus) + web/model solutions fill the rest. **All 50 of 50 rooms have a verified solution** (2026-10-30). |
| 2 | `01-room.md` | Approved (Opus [ART] + engineer [LOGIC], Argon out). |
| 3 | `02-tower.md` | Approved (owner + architect, 2026-10-30). |
| 4a | `03-modes-garden.md` | **Approved by Claude Code, waiting for the owner** (2026-11-02). [LOGIC] Flash; [ART] fix by Opus (`03-modes-garden-fix-1`). |
| 4b | `04-themes.md` | **Approved by Claude Code, waiting for the owner** (2026-11-02). [LOGIC] Flash + fix-1 (Kimi) + fix-2 (Sonnet); [ART] fix by Opus (`04-themes-fix-3`). |
| 4c | `04b-floating-stones.md` | **Approved by Claude Code, waiting for the owner** (2026-11-03). Layout DeepSeek Flash, [LOGIC] Flash, [ART] Opus; Haiku runs and checks. |
| 5 | `05-polish.md` + fix-1 | **Approved by Claude Code and the architect** (2026-11-03); the owner's own play-through (sound by ear, feel in a visible window) is the last open item. [ART] Opus; [LOGIC] Flash; DeepSeek copy + playthrough; Sonnet build fixes + GPU tool; Kimi phone check (fix-1, after Flash's matrix was rejected); Haiku runs and checks. The last prompt — Hening is done. |
| 6 | `05b-accordion.md` | **Approved by Claude Code, waiting for the owner** (2026-11-04). [LOGIC] Flash; [ART] and review fixes Opus; Haiku runs and checks. `GAP` 6.4 / portrait 16.5; the capstone opens 2.8 less above Lantai V (deviation from ART-DIRECTION §13.4, for the architect). |
| 7 | `05c-floor-platform.md` | **Approved by Claude Code, waiting for the owner** (2026-11-04). [LOGIC] Flash; [ART] and review fixes Opus; Haiku runs and checks. The owner's request after playing 05b (not the architect's): the wanderer walks to the platform in the middle of a floor and chooses up or down there, so the elevator down is always reachable, by key and by tap. Changes GAME-DESIGN §7.4, recorded for the architect. [LOGIC] Flash; [ART] Opus. |
| 8 | `05d-owner-fixes.md` | **Done (2026-11-05); the owner stopped the Flash run as too long, Opus finished it.** Four bugs from the owner's play (not the architect's): the courtyard grid after Mimpi, the jump back to the start when leaving a solved room, the blink riding down to the courtyard, the basin's drip on a fixed 1.8 s clock (and its voice). [LOGIC] Flash; [ART] (the drip's voice, the ride's turn) Opus in parallel. |
| 9 | `06a-sets-import.md` | **Approved by Claude Code (2026-11-06).** Flash, full scope (no [ART]); 290/290 solutions verified (287 solver, 3 fallback, source unconfirmed). Opus checked. Microban + Mas Microban: download, import, credits, prove 290 of 290 solutions, fit check. All [LOGIC]. Answers `briefs/architect-microban-towers.md`. |
| 10 | `06b-young-towers.md` | **Approved by Claude Code (2026-11-06), waiting for the owner.** Flash [LOGIC] 160 min, Argon [ART] 74 min, no fallback. Title: the young stacks read dense (owner to judge). Menara Benih and Menara Tunas (ART-DIRECTION §13.13, GAME-DESIGN §4.3), bridges from the Halaman, credits, records, title with three towers. |
| 11 | `06c-base-stones.md` | **Approved by Claude Code (2026-11-06), waiting for the owner.** Flash [LOGIC] 79 min, Argon [ART] 61 min; Opus fixed the young playthroughs' renamed-place selector. The owner's requests after playing 06b: the young towers taper clearly (3.6 → 2.6); each base stone gets Kolam kecil, Kebun with jejak emas, Ruang hari ini and the Prasasti opening its records; a room-layout preview on the floors of all three towers (setting *Pratinjau ruang*). |
| 12 | `06d-young-heights.md` | **Approved by Claude Code (2026-11-06), waiting for the owner.** Flash 138 min, Argon 98 min; tops Benih 13.8, Tunas 11.4 < Hening 14.4. The summary's quoted tool lines were invented; Opus re-ran every check (all pass). Answers Claude Code's 06c finding: young towers were taller than Menara Hening (spec miscounted the capstone). Resting pitch 1.2, base stones 0.6 lower, title squeeze removed, `GAP` +0.4, bridges descend. Small. |
| 12a | `06d-young-heights-fix-1.md` | **Approved by Claude Code (2026-11-07), waiting for the owner.** [LOGIC] Kimi (93 min); Argon out of quota (≈143 h), so [ART] Opus. All checks pass (flow flaked once, then 25/25). Five defects the owner found in the young towers (no way back to the Halaman, the stone path cut, low torii, the body cut on the platform, warped stacks). [LOGIC] Kimi (Flash's results rejected), [ART] Argon. |
| 12b | `06d-young-heights-fix-2.md` | **Approved by Claude Code (2026-11-07), waiting for the owner.** [LOGIC] Kimi (120 min), [ART] Opus (Argon out). Text overlaps gone, way home in view, slim torii, moss beds, 0.45 stones. From the architect, 2026-11-07, the owner asked for it. From the fix-1 sheet: overlapping texts on the young floors, the way home out of view on the base stone, a heavy torii hiding the Prasasti, the Kebun as beds per stone (§13.14 rewritten), thinner young stones (0.45) so the stacks read as floating stones. |
| 12c | `06d-young-heights-fix-3.md` | **Approved by Claude Code (2026-11-08), waiting for the owner.** [LOGIC] Kimi (148 min), [ART] Opus. Every check re-run: 283 tests, flow 27/27, platform, playthroughs 50/155/135. Owner's play, confirmed with the architect, 2026-11-08. Elevator through the torii, not the lantern; base stones lowered to y −1.8 so the torii no longer pierces the first floor seen from the Halaman; bridges start and end at the rim; Kolam and stele approachable from any side (Halaman too); walking out through the torii after the ride down. |
| 12d | `06d-young-heights-fix-4.md` | **Approved by Claude Code (2026-11-08), waiting for the owner.** §1 [LOGIC]: Kimi stopped on its 5-hour limit, Sonnet finished it (and made the caption check able to fail); §0 and the frames Opus. Architect, 2026-11-08. First finish 12c's review (its summary has no ART section and no Claude Code check; add a real Halaman frame). Then: the place captions on the base stones float far from their places (likely projected at y 0 instead of the stone's −1.8). Small. |
| 12e | `06f-owner-fixes.md` | **Approved by Claude Code (2026-11-10), waiting for the owner.** Owner's play, not the architect's: the young towers' ride jerked near the base stone, solved floors' halos cut off on the young towers, undo left a lantern lit (every tower, since 05). [ART] Opus (Argon out), [LOGIC] Flash 85 min; Haiku ran it. |
| 13 | `06e-loose-ends.md` | **After 12d.** No visual change. Real perf + phone-check (06d left them unrun; Tunas Floor II showed over budget), fix the cause if real; confirm or replace the three 06a fallback solutions' source. Small. |

Do not invent prompts. They run by the model policy above.
