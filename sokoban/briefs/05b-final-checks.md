# Brief: prompt 05b final checks (qa-scout)

## Pembagian kerja

- **Haiku (you):** run the checks below in order, one at a time (they share the CPU), and report the numbers. Edit no source, tool or document. No git.
- **Opus:** built the [ART] and the fixes; writes the numbers into the summary; decides anything that fails.

Work in `E:\Projects\retro-ports\sokoban\game`.

## Run, in order (one command each, timeout 20 min)

1. `npm run build` — the size in bytes of `dist/hening.html` afterwards (`(Get-Item dist\hening.html).Length`), and whether `dist/` holds only that file.
2. `npm test` — test files and tests counts, pass/fail.
3. `node tools/accordion-check.mjs` — paste its whole table and its last line.
4. `node tools/flow.mjs` — how many of 19 PASS; any FAIL line in full.
5. `node tools/playthrough.mjs --out ../review/prompts/05b-accordion/playthrough.md` — rooms solved of 50, and each whole-run check line (ending, records, rim lights, reload, dupa, network, console errors, worst frame).
6. `node tools/rooms-check.mjs` — its summary lines.
7. `node tools/themes-check.mjs` — its summary line(s) (cases passed, worst draw calls).
8. `node tools/perf.mjs` — the rows for the courtyard, Lantai II and the ride (draw calls, frame times) and its verdict line(s).
9. `node tools/review.mjs audit` — its output verbatim (empty is good).

If a check fails, run it once more at most, do not try to fix anything, and report the failing lines verbatim.

## Report

At most 45 lines: the accordion table as printed, then one line per other check with the numbers above, then any failure in full.
