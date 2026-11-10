# Prompt 06c — The young towers taper; their base stones come alive; room preview

You are extending the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 06b.** Follow it literally; decisions go to `game/NOTES.md` → *Base stones*.

## Why this prompt exists

The owner, after playing 06b:

1. Menara Benih and Menara Tunas **do not taper**: the spec's 0.06 per stone read as a straight leaning column. The new numbers taper them clearly, like a shoot (`ART-DIRECTION.md` §13.13, *Outer radius*).
2. Their **base stones are empty** except for the stele, and changing a setting means walking back to the Halaman. Each base stone gets its own Kolam and quiet play that grows with progress: the **Kebun**, the **jejak emas**, **Ruang hari ini** (`ART-DIRECTION.md` §13.14, `GAME-DESIGN.md` §4.3).
3. He wants to **see a room's layout before entering** it: a preview card on the floors of all three towers, with a setting to turn it off (`ART-DIRECTION.md` §13.5 *Room preview*, `GAME-DESIGN.md` §7.4, §7.10).

## Read first

`docs/ART-DIRECTION.md` §5, §9, §12, §13.3, §13.5, §13.13, §13.14, §14, §15 · `docs/GAME-DESIGN.md` §4.2, §4.3, §7.4, §7.10 · `docs/ARCHITECTURE.md` §8, §14 · `review/prompts/06b-young-towers/summary.md` · `game/NOTES.md` → *Young towers* · `world/stone-layout.js` (`TOWERS`), `render/tower.js`, `world/places.js`, `screens/courtyard.js`, `screens/floor.js`, `screens/settings.js`, `screens/records.js`, `state/*`.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`, `src/core/`.
- Reuse, do not fork: the base stones use the courtyard's place/caption/walk code; Kolam kecil opens the existing settings card; the preview is one module used by every tower's floor.
- Menara Hening and the Halaman look and behave as now, except the preview card and the new setting. All existing checks pass unchanged (`flow`, both young-tower playthroughs, `playthrough`, `accordion-check`, `rooms-check`, `themes-check`).
- Zero raster; Indonesian copy exactly as in the docs; humanized code; no git commits.

## [ART] + [LOGIC] 1. Taper — `TOWERS.benih` / `TOWERS.tunas`

Outer radius 3.6 at the bottom stone to 2.6 at the top stone, evenly (Benih −0.1, Tunas −0.125 per stone). Re-check every stone: niches (15 at 24°) fit, back stone clears the opening, the accordion `GAP` still passes its check (re-tune if needed and record), clearance tests pass. Judge from the Halaman and the title: *a young shoot narrowing upward*, still never taller than Menara Hening.

## [ART] + [LOGIC] 2. The base stones — §13.14

- Places with keys `1`–`5` (Gerbang, Kolam kecil, Kebun, Ruang hari ini, Prasasti) plus the bridge back, captions and walking as on the Halaman; cells chosen so nothing crowds the base stone (record them).
- **Kolam kecil** opens the same preferences card; changes apply live and are saved, exactly as from the Halaman.
- **Kebun:** the spiral of 155 / 135 planting spots; lotus buds (Benih) and tiny pines (Tunas); growth plays once per new solve on the next arrival; **jejak emas** (pushes ≤ the stored solution's pushes, from `sets-solutions.json`) grows or turns the plant gold with a chime; the Kebun card with the counts. Instanced: ≤ 4 draw calls per garden.
- **Ruang hari ini:** deterministic per local date and tower among open, unsolved rooms; the lantern place rides straight there (mode choice first, as at the gate); the unlit state when none is left.
- **Prasasti:** credit as now; Enter opens Batu Catatan on this tower's tab.
- Progress: store per room whether its best push count earned the golden mark (`towers.<id>.golden: [n…]`), migrated without loss; tests for the golden rule (equal counts, fewer, more), the daily pick (same day → same room; skips solved; none left), storage disabled.

## [ART] + [LOGIC] 3. Room preview — `ui/room-preview.js`

§13.5: a veiled card beside the current niche's caption with the room's schematic in the mood palette, for open and solved rooms in all three towers; none for locked rooms. 160 × 160 px (120 on phones), drawn on a canvas from the room's rows, cached per room. Setting **Pratinjau ruang** (on / off, default on) in the Kolam card, saved in `hening.settings.v1`. It must never cover the niche, the caption or the platform on any of the three sizes.

## [LOGIC] 4. Checks

- `tools/flow.mjs` add: Halaman → `6` → Benih base → `2` Kolam kecil → change a slider → Esc → reload → kept; `3` Kebun card counts match progress; solve two rooms by script (one at the stored push count, one at more) → arrive at the base → two plants, one gold; `4` Ruang hari ini → rides to the expected room; `5` Prasasti → Batu Catatan on the Benih tab. Preview: on a floor, current open niche shows the card; locked shows none; setting off hides it. Storage disabled: all of it works and forgets.
- `tools/phone-check` (from 05): add both base stones and a floor with the preview at 390 × 844 and 844 × 390.
- `tools/perf.mjs`: Benih base with a full garden (155 grown, half gold), Tunas base likewise, a floor with the preview — within `ARCHITECTURE.md` §14.
- `npm test`; build single file ≤ 3 MB from disk.

## [ART] 5. Critique — 2 rounds

Benih base (empty, half, full garden), Tunas base (full), a golden plant close up, the Ruang hari ini lantern, the preview on a Hening floor and on a Benih floor, the title with the tapered young towers. Question: *does the base stone feel like a place worth returning to, and is it still calm?* Five gaps per round in NOTES, fixed.

Frames in `review/current/young/`: replace `title-three-towers`, `benih-base`, `tunas-base`, `benih-floor`, `tunas-floor`; add `benih-garden-half`, `benih-garden-full`, `tunas-garden-full`, `golden-plant`, `ruang-hari-ini`, `kolam-kecil`, `preview-hening-floor`, `preview-benih-floor`, `phone-benih-base`, `phone-preview`.

## Done when

All checks above pass; existing checks pass unchanged; 2 critique rounds documented; `node tools/review.mjs audit` prints nothing; `.scratch/` emptied.

## Deliverable — then STOP

1. `review/prompts/06c-base-stones/sheet.jpg`, twelve cells: `06b · judul`, `06c · judul (meruncing)`, `benih · batu dasar`, `benih · kebun separuh`, `benih · kebun penuh`, `tunas · kebun penuh`, `jejak emas`, `ruang hari ini`, `kolam kecil`, `pratinjau · lantai hening`, `pratinjau · lantai benih`, `ponsel · pratinjau`.
2. `review/prompts/06c-base-stones/summary.md`: the taper as built and any re-tuned `GAP`, the base-stone cells, the golden rule and daily pick as implemented, flow / phone / perf results, the critique, test counts, build size, audit result.
3. `node tools/review.mjs gallery`.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-06)

Model policy in `prompts/CLAUDE-CODE.md`; as in 06b.

| Order | Who | Does in 06c |
|---|---|---|
| 1 | **Flash** (agy, `-Model gemini-3.8-flash-high -Scope logic`) | Every [LOGIC]: the taper numbers and their checks (§1), the base-stone places, keys, Kolam kecil, the Kebun's data and golden rule, Ruang hari ini's pick and ride, the Prasasti link, progress and migration (§2), the preview module, its cache and setting (§3), §4 whole. Every [ART] item as a labelled blockout. |
| 2 | **Argon** (agy, `-Scope art`) | Every [ART]: the taper judged from the Halaman and the title, the base stones' places and the gardens' look (buds, pines, gold), the preview card's look, §5 (two critique rounds, the frames, the sheet). |
| — | **Opus** | One review at the end; the [ART] if Argon is out of quota. |
| — | **Kimi**, then **Sonnet** (`engineer`) | Backup [LOGIC] if the Flash run fails once. |
| — | **Haiku** (`qa-scout`) | Runs both, one after the other; reads the done markers. |

**Rules:** the sheet's `06b · judul` cell is `.scratch/06c-before/title-three-towers.jpg`; do not delete that folder. Flash writes no frame into `review/current/` and makes no sheet. Notes: *Base stones* (Flash), *Base stones critique* (Argon). Scratch: `.scratch/06c-logic-*` (Flash), `.scratch/06c-art-*` (Argon).
