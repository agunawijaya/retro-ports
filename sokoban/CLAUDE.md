# Hening (sokoban) — working notes for Claude Code

Hening is a new web game built on the 50 rooms of the 1984 Sokoban. It is built
from an architect's design rather than reconstructed, so the decompilation
conventions in `../CLAUDE.md` apply only where they make sense here (evidence,
copyright, tone). Talk to the owner in Indonesian; prompts, code and docs stay in
English.

## Who decides who builds what

The architect (claude.ai chat) writes `docs/` and `prompts/NN-*.md`: **what** to
build. **Claude Code decides who builds it**, by the model policy below. The
architect does not assign work to models.

Hening's crew rules live here and in `prompts/CLAUDE-CODE.md`, which carries the
same policy and the mechanics of running agy (`run-agy.ps1`, done markers, one
background wait, no polling, at most two follow-ups, the sheet, summary and
gallery, reporting, commits). The global "Aturan Kru" moved out of
`~/.claude/CLAUDE.md` on 2026-10-30; the `engineer` (Sonnet) and `qa-scout`
(Haiku) agents themselves stay global.

### Model policy (owner's decision, 2026-10-30)

| Who | Takes | Never |
|---|---|---|
| **Opus** (main session) | Director: the split, briefs and fix prompts, **one review per prompt**, the **solver**, and **new [ART]** — art the reference does not have (tower, elevator, floors, ending, themes) — when Argon is out | Delegate a visual or gameplay decision |
| **Sonnet** (`engineer` subagent) | **[ART] ported from `reference/index.html`** when Argon is out; **backup [LOGIC]** when a Flash run has failed once | Decide the look; touch `docs/` or `reference/` |
| **Haiku** (`qa-scout` subagent) | Running `run-agy.ps1`, the one background wait, reading the `.done` file and the log; running `review.mjs` (sheet, audit, gallery) | Make decisions; edit source |
| **Flash** via agy | **All [LOGIC]**: `-Model gemini-3.8-flash-high -Scope logic` | [ART] |
| **Argon** via agy | **Only [ART]**, while its quota lasts | [LOGIC] |
| **Kimi** (K3 via `prompts/run-kimi.ps1`) | **Backup [LOGIC]** before Sonnet once a Flash run has failed (owner, 2026-11-02) | [ART]; decide the look; touch `docs/` or `reference/`; commit |

- **[LOGIC] always starts on Flash.** If a Flash run fails once (a quota
  failure, a stall, or a result Opus's review rejects), that [LOGIC] goes to
  Kimi, then to Sonnet with a brief if Kimi fails too — no second Flash try for
  the same work.
- **[ART] goes to Argon while it has quota; when Argon is out, Opus builds it**
  (owner, 2026-11-02: "semua yang terkait ART harusnya Opus"). Kimi and Flash
  never take [ART] — both were tried on 03/04 on 2026-11-02 and the owner
  stopped it. A faithful port of `reference/index.html` may still go to Sonnet.
- Every result is reviewed once by Opus before it is accepted. The report to
  the owner names who built what and every fallback taken (Flash → Kimi → Sonnet,
  Argon → Sonnet or Opus).

### "Pembagian kerja" in every prompt and brief

Every prompt or brief Claude Code writes carries a section headed
**Pembagian kerja**: what goes to Flash, Argon, Sonnet and Haiku, and what Opus
does itself. That includes the split of an architect prompt, fix prompts and
crew briefs. When an architect prompt arrives, write the split before starting
anything.

### Where files go

- **Agy prompts:** `prompts/<NN-name>.md`; fix prompts `prompts/<NN-name>-fix-N.md`.
  `run-agy.ps1` reads only from `prompts/`.
- **Crew briefs:** `briefs/<task>.md`. This project has no `DESIGN.md`; briefs
  refer to `docs/GAME-DESIGN.md`, `docs/ARCHITECTURE.md` and
  `docs/ART-DIRECTION.md` instead. `docs/` and `reference/` play the role
  `DESIGN.md` plays in the crew definitions: the crew never edits them.

## Traps

- `docs/ARCHITECTURE.md` §9 describes a hidden feature. Never mention it to
  anyone but the owner, and never in UI text. A brief may cite the section number.
- Do not use `src-game/assets/levels/*.xsb` or `all_*_levels.txt`: wrong names,
  rooms 1–4 missing. The importer reads `original/` (`ARCHITECTURE.md` §4).
- `rooms.generated.json`, `solutions.generated.json` and all of `review/` hold the
  original rooms and are git-ignored (`ARCHITECTURE.md` §12). Check before any
  commit; commit only when the owner asks.
- Quota: Argon (`gemini-4-argon-high`) ran out again on 2026-11-07 (reset in
  about 143 h, around 2026-11-13); it was also out 2026-10-29 to 2026-11-04. Flash shares its quota with other projects that run `agy` on
  this machine.

## State (2026-11-04, after prompt 05b; update when it changes)

- **Prompt 00 (foundation):** accepted except the solver. Fix 2 made every
  pruning rule sound; the solver solved 1 of 50.
- **Solver (Opus, 2026-10-30, owner's order):** rewritten — typed-array nodes,
  incremental hashing and matching, bucket open list, PI-corral pruning, corral
  deadlocks, goal-room macros (w ≥ 2 only, so w = 1 stays exact). Push-optimal
  at w = 1 (room 1: 97, the known optimum; the old search gave 123). The §6.2
  run solves **8 of 50** (1, 2, 3, 6, 7, 17, 26, 38). **Owner's decision:** web
  solutions fill the rest — 48 verified from StrategyWiki's walkthrough in
  `solutions.manual.json`; rooms **11 and 42** differ from that source's
  layouts. Given to Codex, Gemini Flash and DeepSeek (owner's order): Codex
  solved room 11 (verified, stored). Room 42 was then found to be the
  historically shipped-broken Original level 42 — a first fix (misread from a
  secondary source) was wrong, caught by the owner asking why a documented fix
  wouldn't have a documented solution too; the real fix, diffed against
  XSokoban's own level file, is one box up one row, not left one column.
  **All 50 of 50 rooms now have a verified solution.** `game/NOTES.md` →
  *Solver*.
- **Prompt 01 (room): approved, one item for the architect.** All 50 rooms work
  and match the reference over three regression rounds; 95 tests; build 597 kB;
  room 6 all lit 5.4 ms/frame on integrated graphics. **Draw calls over the 150
  budget** (room 6: 174–191, room 10: 420–429): needs instanced theme objects,
  a theme-interface change (ARCHITECTURE §7.2). Built by Opus ([ART]) and
  engineer ([LOGIC], moved from Agy because of the quota); Flash stopped after 7
  min. `review/prompts/01-room/summary.md`, `game/NOTES.md`.
- **Prompt 02 (tower): built and approved by Claude Code (2026-10-30), waiting
  for the owner.** Title, courtyard, elevator, five floors, results, pause,
  Batu Catatan, Kolam, ending. Flow check 13/13 with and without storage; 141
  tests; build 656,716 bytes; title 127 / Lantai II 116 draw calls; GPU frame
  ≤ 7.8 ms median. No Agy (Argon quota): Opus built every [ART] part, engineer
  the [LOGIC] (router, stores, sound buses, room hooks, flow/perf checks),
  qa-scout surveyed and re-ran checks. `review/prompts/02-tower/summary.md`;
  decisions and three critique rounds in `game/NOTES.md`. Re-render the tower
  frames with `node tools/shoot-tower.mjs --save`, the sheet with `--sheet`.
- **Prompts 03 and 04: built, approved by Claude Code (2026-11-02), waiting for
  the owner.** [LOGIC] by Flash (03 accepted; 04 rejected, then fixed by
  `04-themes-fix-1` on Kimi and `04-themes-fix-2` on Sonnet). [ART]: Kimi
  (stopped by its quota) and Flash produced sheets that failed review; the
  owner then ruled all [ART] is Opus's, and Opus built `03-modes-garden-fix-1`
  and `04-themes-fix-3`. Checks: 169 tests, flow 18/18, all 50 rooms × 5
  themes ≤ 97 draw calls (worst: Mata Air, room 39), build 865,488 bytes,
  audit clean. Frames: `node tools/shoot-modes.mjs --save` and
  `node tools/shoot-themes.mjs --save` (`--sheet --prompt <name>` for sheets).
  Notes merged into `game/NOTES.md`. **Open:** frame time per theme is only
  measured under SwiftShader; `tools/perf.mjs` has no per-theme GPU cases yet.
- **Prompt 04b (floating stones): built, approved by Claude Code (2026-11-03),
  waiting for the owner.** The tower is seven floating stones on one axis
  (`world/stone-layout.js`, DeepSeek; [LOGIC] Flash; [ART] Opus). Overview
  views look up at the stack (title / ending 13°, courtyard 20°) because at
  35° the stones overlap; floors show one stone at rest. Flow 18/18, 203
  tests, title 104 / Lantai II 106 draw calls, build 873,572 bytes. Re-render:
  `node tools/shoot-tower.mjs --save`, sheet `--sheet04b`.
- **Prompt 05 (polish): built, approved by Claude Code (2026-11-03), waiting
  for the owner. Hening is done.** §1 stones and §8 acceptance by Opus; [LOGIC]
  Flash (reduced motion, leaks, limiter + gains); copy/secret/README and
  `tools/playthrough.mjs` DeepSeek; single-file build + copy fixes and
  `tools/gpu-frames.mjs` Sonnet; `tools/phone-check.mjs` Kimi (Flash's phone
  matrix had no tool). Review found and fixed: Mimpi froze the game at its
  first lantern (`playNote`, since 03), the frame loop died on any throw, the
  build was three files, phone layout lost two theme options. Checks: 203
  tests, flow 19/19, themes 250/250, rooms 50/50, playthrough 50/50 from disk
  (0 requests, 0 errors), phone 46/46, GPU worst median 1.1 ms, load median
  938 ms, build 1,091,897 bytes, audit clean. Final frames:
  `node tools/shoot-final.mjs --save` (`--sheet` for the 05 sheet).
  `review/prompts/05-polish/summary.md` has the §15 table and what stays open
  (GPU numbers vs 02's hand measurement, first-appearance stalls on the GPU,
  sound by ear, feel in a visible window).
- **Prompt 05b (accordion): built, approved by Claude Code (2026-11-04), waiting
  for the owner.** The owner found the floors too close to walk in; the stack
  now opens above the active stone (`GAP` 6.4, portrait 16.5; the capstone
  opens 2.8 less above Lantai V, a deviation from ART-DIRECTION §13.4 recorded
  for the architect), and the opening travels with the platform. [LOGIC] Flash;
  [ART] and the review fixes Opus (the stranger no longer parented to the
  capstone, the courtyard captions' old anchor bug, the camera framed from the
  stone profile); Haiku ran and checked. Accordion check 27/27 with a new
  `Clear` test, flow 19/19, playthrough 50/50, 212 tests, build 1,095,250
  bytes, audit clean. Frames: `node tools/shoot-tower.mjs --save`, sheet
  `--sheet05b`. `review/prompts/05b-accordion/summary.md`, NOTES → *Accordion*.
- **Prompt 05c (floor platform): built, approved by Claude Code (2026-11-04),
  waiting for the owner.** The owner's request (not the architect's): on a
  floor the wanderer walks to the platform in the middle (↑ or a tap) and
  rides up or down there, so the courtyard is always reachable, also by touch.
  Changes GAME-DESIGN §7.4, recorded for the architect. [LOGIC] Flash; [ART]
  and the review fixes Opus (hidden ride buttons caught taps; the rides
  caption is `createChoiceCaption` in `ui/veil.js`). Flow 20/20,
  `tools/platform-check.mjs` pass, playthrough 50/50, build 1,098,017 bytes.
  Sheet: `node tools/shoot-tower.mjs --sheet05c`.
- **Next:** nothing from the architect; the owner reviews 03–05c (the ride's
  feel, and two presses of ↑ to go up a floor, are for play, not tools).
- **Prompt 06a (sets import): approved by Claude Code (2026-11-06).** Microban
  (155) and Mas Microban (135) in `game/src/data/sets/` (committed, with
  `SOURCE.md` and `game/CREDITS.md`); 290/290 solutions verified (287 solver, 3
  fallback whose web source is unconfirmed). Flash also fixed two `src/core/`
  bugs (enclosed alcoves in `parseLevel`, Uint16 solver indices). Flow 20/20,
  playthrough 50/50, 222 tests.
- **Prompt 06b (young towers): approved by Claude Code (2026-11-06), waiting
  for the owner.** Menara Benih (Microban, 11 stones) and Menara Tunas (Mas
  Microban, 9 stones) beside Menara Hening, bridges from the Halaman (keys 6 /
  7), credit steles, three-tower title. [LOGIC] Flash, [ART] Argon (its first
  run here), Opus reviewed. Flow 22/22, playthroughs Hening 50/50, Benih
  155/155, Tunas 135/135, 233 tests, title 143 draw calls, build ~1.26 MB.
  The run's TOWERS table misstates Hening's numbers (the code is unchanged).
  Open: the title's young stacks read dense.
- **Prompt 06c (base stones): approved by Claude Code (2026-11-06), waiting
  for the owner.** Young towers taper 3.6 → 2.6; each base stone has Kolam
  kecil, the Kebun with jejak emas, Ruang hari ini and the Prasasti; a room
  preview on every floor (setting *Pratinjau ruang*). [LOGIC] Flash, [ART]
  Argon; Opus fixed `playthrough.mjs` for the renamed base-stone place
  (`gerbang`). Playthroughs Hening 50/50, Benih 155/155, Tunas 135/135; 241
  tests; build 1,283,263 bytes. Open for the architect: Benih's resting stack
  (11 × 1.6) is taller than Menara Hening off the title.
- **Prompt 06d (young heights): approved by Claude Code (2026-11-06), waiting
  for the owner.** Young pitch 1.2, base stones 0.6 lower: resting tops Benih
  13.8, Tunas 11.4, under Hening's 14.4; `GAP` 7.2 / 15.4; bridges descend.
  Re-run by Opus: 243 tests, accordion pass, flow 24/24, playthroughs 50/50,
  155/155, 135/135. **Trap:** this run's summary quoted "tool output" no tool
  prints; read the tools' own lines, never a crew summary's quotes.
- **06d fix 1 (five young-tower defects): approved by Claude Code (2026-11-07),
  waiting for the owner.** Bridge back to the Halaman reachable, continuous
  stone paths, taller young torii, the wanderer on the platform's axis, straight
  young cones (offsets 0). [LOGIC] Kimi; Argon out of quota until about
  2026-11-13, so [ART] Opus. All checks pass. **Trap:** `run-kimi.ps1` /
  `run-agy.ps1` mark `quota=1` on any "quota" in the log, even "no quota
  failure"; read the log before believing it.
- **06d fix 2 (architect's five from the fix-1 sheet): approved by Claude Code
  (2026-11-07), waiting for the owner.** No overlapping texts
  (`tools/text-overlap.mjs`), the base camera shows the way home
  (`homeFraming`), slim young torii with places moved, the Kebun as one moss
  bed per stone, young stones 0.45. [LOGIC] Kimi, [ART] Opus. 270 tests, flow
  25/25. The tool's place-box `[REPORT]` lines are bounding-box false alarms.
- **06d fix 3 (owner's play of the base stones): approved by Claude Code
  (2026-11-08), waiting for the owner.** The elevator through the torii (not
  the lantern), base stones at y −1.8 (the torii clears the first floor),
  bridges start at the rim, Kolam / Batu Catatan / Prasasti from any side,
  walking out through the torii on arrival. [LOGIC] Kimi, [ART] Opus. 283
  tests, flow 27/27, playthroughs 50 / 155 / 135.
- **06d fix 4 (base-stone captions): approved by Claude Code (2026-11-08),
  waiting for the owner.** Captions were anchored at the Halaman's height, 1.8
  too high on the base stones (`courtyard.js` `placeTop`). Kimi stopped on its
  5-hour limit; Sonnet finished it and found Kimi's caption check could never
  fail (it compared against the same function), then made it independent.
- **06f owner fixes (owner's play, 2026-11-10): approved by Claude Code,
  waiting for the owner.** (1) The young towers' ride jerked between the base
  stone and stone 01: `homeFraming` re-ran each frame from the moving anchor
  in 4 % steps (16 zoom reversals on Benih 0 → 5; now 0). (2) Solved floors'
  far halos on the young towers were Hening-sized around 0.6 lanterns and cut
  square by the stone above; now scaled. (3) Undo never put a lantern out (or
  relit one), since prompt 05, every tower. (1)(2) [ART] Opus (Argon out);
  (3) [LOGIC] Flash, 85 min. 285 tests, flow 27/27, playthroughs 50 / 155 /
  135, accordion pass. NOTES → *Owner fixes (06f)*.
- How the room is built: `briefs/01-room-contract.md` (the look ↔ glue
  interface); the reference-section map is in `briefs/01-room.md`.
- The record of each round: `review/prompts/<NN-name>/summary.md`, each ending in
  a `**Claude Code review:**` line.
