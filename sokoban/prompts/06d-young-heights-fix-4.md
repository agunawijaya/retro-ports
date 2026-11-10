# Prompt 06d fix 4 — Captions on the base stones float in the wrong place

You are fixing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 06d fix 3, before 06e. Small.** Decisions go to `game/NOTES.md` → *Young towers fix 4*.

## 0. Finish fix 3's review first — Claude Code

`review/prompts/06d-young-heights-fix-3/summary.md` has Kimi's [LOGIC] run only: no *ART* section and no *Claude Code's check*, while `sheet.jpg` exists. Add both (who did the art, what was judged, the checks re-run with their real lines), and update row 12c in `prompts/CLAUDE-CODE.md`. The sheet's first cell is a crop of the title, not the Halaman the prompt asked for: add a real frame from the Halaman showing both young towers' base stones with nothing piercing the first floor stone.

## 1. The place captions on the base stones — [LOGIC]

**Seen by the architect** on the fix-3 sheet (and already on fix-2's): on Benih and Tunas the caption `Gerbang Menara Benih` / `Gerbang Menara Tunas` floats at the back of the stone near the Prasasti, far from the torii; `Jembatan ke Halaman` floats in the middle of the stone, not over the wanderer at the rim.

**Likely cause:** the caption's anchor is projected at the Halaman's height (y 0 plus the place's height) instead of the base stone's top (now y −1.8); in the iso view a point 1.8 too high lands further back on screen. Check, and fix the cause, not the symptom.

**Fixed:** on every stone (Halaman and both base stones) each caption sits directly above its place's model (for a walk-around place, above the place; for a bridge, above its rim tile), at the same height above the stone's top as on the Halaman. Add to `text-overlap.mjs`: for each place on the Halaman and both base stones, the caption's screen box is horizontally within 40 px of the place's anchor's projected x and above it, at 1440 × 900 and 390 × 844.

## Hard rules

Do not modify `reference/`, `docs/`, `original/`, `src/core/`. Every check that passes now still passes; report them with their real lines. Humanized code; no git commits.

## Deliverable — then STOP

`review/prompts/06d-young-heights-fix-4/sheet.jpg`, four cells: `halaman · batu dasar benih dan tunas`, `batu dasar benih · label gerbang di atas gapura`, `batu dasar tunas · label gerbang di atas gapura`, `batu dasar benih · label jembatan di tepi`; `summary.md` with the cause and the checks; `node tools/review.mjs gallery`. Then stop.

## Pembagian kerja (Claude Code, 2026-11-08)

| Who | Does |
|---|---|
| **Opus** | §0: fix 3's review is already in its summary (*ART and check*, added on 2026-11-08 after the architect's copy was taken; row 12c updated). The real Halaman frame of both base stones; the four frames and the sheet; the review. |
| **Kimi** (`prompts/run-kimi.ps1 -Scope logic`) | §1 whole: the caption anchors and their new check in `text-overlap.mjs`, and all the checks. No frames, no sheet. |
| **Sonnet** (`engineer`) | Backup if Kimi fails. |

Opus starts the run and waits for it. Argon is out of quota until about 2026-11-13.
