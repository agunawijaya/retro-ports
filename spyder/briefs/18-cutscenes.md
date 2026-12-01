# Brief 18 — comic-panel cutscenes

The prompt is `prompts/18-cutscenes.md` (the architect's). This brief says only who does what, and how it runs. The specification is the prompt, `STORY.md` ("Acts and cutscenes" and the writing rules), `DESIGN.md` §3.2, §9.4 and `ART-DIRECTION.md` §2–§4, §6, §11, §15.

## How it runs

- **In parallel with 17** (see `briefs/17-lore-scrapbook.md`). 18 creates files only under `game/cutscenes/`, plus its `<script>` lines, the seen-cutscenes field in progress, the L2 triggers and the `?cutscenes=off` flag in `flowtest.mjs`. Its own scratch folder is `.scratch/18/`.
- Note file: `prompts/notes/18-cutscenes.txt` (the parallel rules, the `memories()` / `play()` API the scrapbook will call, the GPU and headless traps).
- **First, Argon** (`-Scope full`): the whole prompt, the sixteen panels included.
- **If `quota=1`, Agy Flash** (`-Scope logic`): L1 and L2, with blockout panels. DeepSeek Pro is not the fallback here, because it is busy with 17.

## Pembagian kerja

### Agy (Gemini) — the bulk of the work

- **Argon:** L1 (the player, captions, audio, reduced motion), L2 (the four triggers, seen state, replay, QA hooks) and A1 (the sixteen panels).
- **Flash, if Argon is out:** L1 and L2, and a blockout per panel at the right size and layout, each marked `// ART: blockout`.

### Opus (Claude Code) — decisions, art and review

- **If Flash built it:** all sixteen panels, painted once, aimed at `STORY.md`'s panel notes: one focal point each, hero's face in shadow or turned away, the porch palette at dusk for Prologue 4, the black final panel.
- **If Argon painted:** the review of every panel against `STORY.md` and the reference.
- Any caption that has to differ from `STORY.md`, listed for the architect; the verdict; the report in Indonesian.

### qa-scout (haiku) — running and checking

- The `.done` file, the log tail, "Left for ART".
- After the art, one at a time on an idle machine: `checks`, `flowtest`, console errors, `audit`.
- The four-cell sheet (each cutscene's full page).

### engineer (sonnet) — only glue and small fixes found in review

- The Memories strip in the scrapbook if 17 and 18 do not meet, the prologue replay from the scrapbook, broken QA hooks.

## Run log

- **2026-11-07 12:33.** Argon did not start: `agy` exit 2, "unexpected argument". The note file held double quotes, and Windows PowerShell does not escape them inside a native argument, so the task split in two. `run-agy.ps1` now turns `"` into `'` in the note before passing it. The note was also updated: 17 is now built by a second Agy session (Flash), because DeepSeek had no balance.
- **12:34.** Argon `-Scope full` started again, in parallel with 17 on Flash.
- **13:33.** Argon finished: exit 0, 58 min, the whole prompt with its sixteen panels.
  - **Logic is sound:** the four triggers, the seen state, the `memories()` / `play()` API (17's scrapbook already calls it), the QA hooks, `?cutscenes=off`.
  - **Its flowtest:** 94/97, with three failures under the load of three parallel jobs (two "runs in real time", plus "attic: clearing starts the makeover"). To re-run alone.
- **Opus review: fix needed.**
  - The hero is an orange ball with a band, not the game's chibi.
  - The surfaces are flat fills.
  - Prologue 4 is not the porch house and is night, not dusk.
  - Act 1 panel 3 reads as two people.
  - Three lines are borrowed from other rooms' lore items ("kept for when they're home", "So I don't forget him.", "keep it as it is"), which gives them away before they are found.

  → `prompts/18-cutscenes-fix-1.md` on Argon, `scenes.js` only, started 13:38.
- **14:56.** Fix 1's first Argon run died after 77 min on a stream idle timeout (`DEADLINE_EXCEEDED`, marked retryable; not quota). It wrote nothing; `scenes.js` was untouched. Restarted on Argon at 14:56.
- `engineer` (under 17's fix brief) removed the fallback Memories strip from the pause and How-to-play cards, since 17's scrapbook now carries it, as prompt 18 L2 asks.
- **15:55.** The second Argon run of fix 1 died the same way (`stream idle timeout`, 59 min, nothing written). Likely cause [inferred]: `scenes.js` is 80 KB, and a large one-shot edit leaves the stream silent for more than 5 minutes.
- **Opus did the text part itself** (five small edits in `scenes.js`):
  - Act 1 panel 2: "The card says only: A.";
  - Act 2 panel 2: "An orange suit. A long hose. Spiders on the run.", and "So I don't forget him." removed from inside the drawing;
  - Act 3 panel 3: the "keep it as it is — A." margin note removed, caption set to typewriter.
- The prompt now asks Argon to work in small steps: one panel per edit, nothing over about 150 lines, saved as it goes. Third run started 15:56.
- **16:24.** The third run of fix 1 finished: 27 min, exit 0.
  - The real hero is in all five panels, his face hidden.
  - Prologue 4 is the porch house at dusk.
  - Act 1 panel 3 reads as one person and his reflection.
  - There is a painterly pass on every panel.
- Final checks are shared with 17 (see its run log).
- **Verdict:** approved.
