# Brief: prompt 05c final checks (qa-scout)

## Pembagian kerja

- **Haiku (you):** run the checks below in order, one at a time (they share the CPU), and report the numbers. Edit no source, tool or document. No git.
- **Opus:** built the [ART] and the fixes; writes the numbers into the summary; decides anything that fails.

Work in `E:\Projects\retro-ports\sokoban\game`.

## Run, in order (one command each, timeout 20 min)

1. `npm run build` — the size in bytes of `dist/hening.html` afterwards (`(Get-Item dist\hening.html).Length`), and whether `dist/` holds only that file.
2. `npm test` — test files and tests counts, pass/fail.
3. `node tools/platform-check.mjs` — every line it prints.
3a. `node tools/accordion-check.mjs` — its last line, and any FAIL row.
4. `node tools/flow.mjs` — how many of 20 PASS; any FAIL line in full.
5. `node tools/playthrough.mjs --out ../review/prompts/05c-floor-platform/playthrough.md` — rooms solved of 50, and each whole-run check line (ending, records, rim lights, reload, dupa, network, console errors, worst frame).
6. `node tools/rooms-check.mjs` — its summary lines.
7. `node tools/themes-check.mjs` — its summary line(s) (cases passed, worst draw calls).
8. (skip perf; nothing drawn changed but a ring and a caption)
9. `node tools/review.mjs audit` — its output verbatim (empty is good).

If a check fails, run it once more at most, do not try to fix anything, and report the failing lines verbatim.

## Report

At most 30 lines: one line per check with the numbers above, then any failure in full.
