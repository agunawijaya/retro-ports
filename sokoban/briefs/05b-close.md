# Brief: close prompt 05b (qa-scout)

## Pembagian kerja

- **Haiku (you):** empty the scratch folders, check the audit, rebuild the gallery. Edit nothing else. No git.
- **Opus:** has finished the summary and the review.

## Steps (in `E:\Projects\retro-ports\sokoban`)

1. Delete everything inside `.scratch\` and inside `game\.scratch\` (keep the two folders themselves). ARCHITECTURE §13: scratch is emptied at the end of every prompt.
2. `node game/tools/review.mjs audit` — print its output verbatim (empty is good).
3. `node game/tools/review.mjs gallery` — the path it wrote.
4. Confirm `review/prompts/05b-accordion/` holds `sheet.jpg`, `summary.md`, `playthrough.md`, `gpu-frames.md`.

Report in at most six lines.
