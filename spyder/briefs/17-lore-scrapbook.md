# Brief 17 — lore items and the scrapbook

The prompt is `prompts/17-lore-scrapbook.md` (the architect's). This brief says only who does what, and how it runs. The specification is the prompt, `STORY.md` (the lore table and the writing rules), `DESIGN.md` §3 and `ART-DIRECTION.md` §3, §4, §11, §15.

## How it runs

- **In parallel with 18.** 18 owns `game/cutscenes/`; 17 owns the rooms' `layout.lore`, `game/lib/lore.js`, the scrapbook, the map marks. Both touch `index.html`, `progress.js`, `screens.js` and the cards, additively. Each runner is told so in its note file, and each has its own scratch folder (`.scratch/17/`, `.scratch/18/`), with "delete nothing you did not create".
- **[LOGIC] goes to DeepSeek v4 Pro** (`run-opencode.ps1 -Scope logic`), the trial `CLAUDE.md` names. Argon is not tried for 17: the queue gives it to 18, which has the sixteen panels.
- Note file: `prompts/notes/17-lore-scrapbook.txt` (the parallel rules, lore drawn from one `lib/lore.js` rather than twelve `art.js` files, the Memories API from 18, text drafts marked).

## Pembagian kerja

### DeepSeek v4 Pro (OpenCode) — all of [LOGIC]

- L1: `layout.lore` in all twelve rooms, the four `hiddenBy` kinds (each used at least twice), reveal, glint, pickup, +200, the 3 s handwritten line, `progress.lore`, "Found: …" on the results card, the map mark, `__spyder.revealLore()` and the check.
- L2: the Scrapbook screen and its three entrances (title, map, pause), twelve double pages, page turning, the counter, real DOM text, the Memories page fed by `Spyder.cutscenes.memories()`.
- Item and story-object texts copied verbatim from `STORY.md`; extra lines drafted and marked.
- Blockouts for A1, each marked `// ART: blockout`.
- **If it fails or runs out of quota:** Agy Flash `-Scope logic`. `engineer` only if both fail.

### Opus (Claude Code) — decisions, art, text and review

- Reviewing where each item hides (a gameplay choice the prompt leaves to the builder).
- **T1:** every extra line rewritten in A.'s voice and listed for the architect.
- **A1, all of it:** the twelve painted lore items with contact shadow and glint, the scrapbook (cloth cover with "For Tommy", cream deckled pages, photo corners, glued items, Caveat and Special Elite, ribbon, the 0.4 s curl), the inked map stars. Painted once, aimed at the reference.
- The verdict, the "DeepSeek Pro vs Flash" line, and the report in Indonesian.

### qa-scout (haiku) — running and checking

- The `.done` file, the log tail, "Left for ART".
- After the art, one at a time on an idle machine: `checks`, `flowtest`, `regress` (Living Room identical), console errors, `audit`.
- The six hero shots and the sheet.

### engineer (sonnet) — only glue and small fixes found in review

- Wiring the Memories page to 18's API if the names do not meet, broken QA staging, a guard in `game/lib/`.

## Run log

- **2026-11-07 12:33.** DeepSeek v4 Pro refused after 12 s: `Error: Insufficient Balance` (`quota=1`). The trial did not happen; the OpenCode account needs topping up before it can be tried again.
- **12:34.** Fallback to Agy Flash `-Scope logic`, in parallel with 18's Argon run. The note file is unchanged (it already said the other job is an Agy session).
- **13:15.** Flash finished: exit 0, 40 min, its checks passing by its own account. **Its summary's hiding table is wrong**: it describes items and texts that are not in the code (and swaps rooms 1 and 2). The code's `layout.lore` texts are verbatim `STORY.md`. The table will be rewritten from the code.
- **Opus review, gameplay:** three bugs the checks missed, because the check teleports the hero onto the item:
  - a `makeover` item can never be collected, since the hero has no input during the makeover;
  - items revealed at drawer or web height float where the hero may not reach;
  - the 3 s line cuts four quotes in half.

  Decision: the makeover hands its item over by itself (revealed as the sweep passes, collected 1 s later), and revealed items fall to the floor or a platform. Also, 18's fallback Memories strip in the pause card goes, now that the scrapbook has one. → **`engineer`**, `briefs/17-lore-fix-1.md`.
- **Argon is available** (18 ran on it for 58 min), so 17's [ART] goes to Argon rather than Opus: `prompts/17-lore-scrapbook-art.md` (items in a new `lib/lore-art.js` through `S.lore` hooks the engineer adds; the scrapbook; the star; four draft lines replaced by Opus's wording). Started 13:38, in parallel with the engineer and 18's fix.
- **`engineer`, fix 1** (`briefs/17-lore-fix-1.md`):
  - Revealed items fall to a surface; rest points are in the summary's table, now rewritten from the code.
  - Makeover items are revealed by the sweep and collect themselves.
  - The 3 s line splits outside quotes.
  - 18's fallback Memories strip is gone from the pause and How-to-play cards.
  - `LoreItem.draw` uses the `S.lore` hooks.
  - The checks prove each item reaches a surface instead of teleporting the hero.
- **14:28.** Argon's art pass finished: 50 min, exit 0.
  - `lib/lore-art.js` (twelve painted items, glint, flip), the scrapbook (cloth cover, cream pages, photo corners, ribbon, curl, twelve painted story objects), the inked map star, the handwritten "Found:" line, the four lines of Opus's wording.
  - Opus on the sheet: it reads as the same game. The in-room items are small but readable.
- **Opus review:** the sheet showed "+200 +200". `award()` appends the value to the label and multiplies by the combo. Decision: lore is a flat +200, shown once. **`engineer`** added `award(…, { flat: true })` and a check.
  - `checks.mjs`: 126 pass, 0 fail.
  - The two earlier failures were `lore-art.js` mid-edit by Argon.
  - `regress`: identical.
- **DeepSeek Pro vs Flash:** not measured. DeepSeek had no balance, so the trial has not happened yet; it should be tried again at the next [LOGIC] run once the OpenCode account is topped up.
- **Final verification by Opus** (`qa-scout`'s counts did not add up: "128", and flowtest totals of 35 and 25 when the suite has 107 checks):
  - `checks` 126/0;
  - `regress` identical, 0 px;
  - `audit` clean;
  - `flowtest` 102 pass, 5 FAIL, all "runs in real time".
- **`engineer`, bisect** (`briefs/17-18-realtime-regression.md`): a baseline worktree at `690ca7e` fails the same check twice (3 and 2 FAILs, the Attic at t 0.5 s and 0.1 s). So it is the machine, not 17/18; no bisect was needed.
  - **Its cleanup (`git worktree remove --force`) followed a `node_modules` junction and emptied `game/tools/node_modules`.** `npm ci` restored it; no tracked file was lost. Trap recorded in `CLAUDE.md`.
- **Verdict:** approved.
