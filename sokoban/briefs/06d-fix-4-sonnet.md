# Brief: finish 06d fix 4 §1 (engineer, Sonnet)

## Pembagian kerja

- **Sonnet (you):** finish §1 of `prompts/06d-young-heights-fix-4.md`, the base-stone place captions, and its check, then run the checks. [LOGIC] only.
- **Kimi** started it and stopped after 18 minutes on its 5-hour usage limit (429). Its partial edits are in `game/src/screens/courtyard.js`, `game/src/ui/screens.css` and `game/tools/text-overlap.mjs` (the three files newer than the prompt). Read them first; keep what is right, finish or undo the rest.
- **Opus:** §0, the frames and the sheet (already prepared in `tools/shoot-tower.mjs`, frame `halaman-young-bases`, `--sheet06dfix4`), and the review. Do not render frames or make the sheet.

## The task

Read `prompts/06d-young-heights-fix-4.md` §1 and §*Hard rules*. On Benih and Tunas, the `Gerbang Menara …` caption floats at the back of the base stone near the Prasasti, and `Jembatan ke Halaman` floats mid-stone. The likely cause is that the caption anchor is projected at the Halaman's height (y 0 + the place's height) instead of the base stone's top (y −1.8). Confirm the cause in `courtyard.js` (where `caption.place(…)` is fed from the place's `top`) and fix it, not the symptom. Every caption must sit directly above its place's model (a walk-around place above the place; a bridge above its rim tile), at the same height above the stone's top as on the Halaman.

Add to `tools/text-overlap.mjs`: for each place on the Halaman and both base stones, at 1440 × 900 and 390 × 844, the caption's screen box is horizontally within 40 px of the place anchor's projected x, and above it. It must fail on the old code and pass on the fix.

## Checks (run each yourself; copy the tool's own last lines into the summary)

`npm test`; `node tools/text-overlap.mjs`; `node tools/flow.mjs`; `node tools/platform-check.mjs`; `node tools/playthrough.mjs --tower benih` (the base stones are on its path). Do not modify `reference/`, `docs/`, `original/`, `src/core/`. No git commits.

## Deliverable

`review/prompts/06d-young-heights-fix-4/summary.md`: the cause (file and line), the change, the new check, and each check's real result lines. Append a short *Young towers fix 4* section to `game/NOTES.md`. Report back in at most ten lines.
