# Prompt 06d fix 2 — What the architect saw on the fix-1 sheet

You are fixing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 06d fix 1, before 06e.** Five things the architect saw on `review/prompts/06d-young-heights-fix-1/sheet.jpg`; the owner asked for them to be fixed. Menara Hening and the Halaman do not change. Decisions go to `game/NOTES.md` → *Young towers fix 2*.

## Read first

`docs/ART-DIRECTION.md` §13.13 (the *Thickness*, *Base stone* and *Base stone camera* rows, all updated 2026-11-07) and §13.14 (*Kebun*, rewritten) · `review/prompts/06d-young-heights-fix-1/summary.md` and `sheet.jpg`.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`, `src/core/`. Menara Hening's numbers and look stay exactly as they are.
- Every test and check that passes now still passes: `npm test`, `flow.mjs`, `accordion-check.mjs`, `platform-check.mjs`, the three playthroughs. fix-1's clearance and bridge tests stay.
- Report every check with the line the tool prints, copied.
- Humanized code; no git commits.

## 1. Two texts on top of each other on the young towers' floors — [LOGIC]

**Seen:** the Tunas floor frame (cell `tunas · kembali di platform`): at the bottom of the screen two lines of text overlap and neither can be read. `screens/floor.js` places a caption at `captionY` (`hasDesktopHint`, young towers only, line ~421) while the HUD hint sits at the bottom; they collide.

**Fixed:** no two HUD or caption texts overlap on any screen, at 1440 × 900, 390 × 844 and 844 × 390. Add this to `phone-check` (or a new small tool): on the Halaman, a base stone, a floor of each tower (in a niche and on the platform) and a room, the bounding boxes of every visible text element must not intersect.

## 2. The way home from a base stone is out of view — [ART]

**Seen:** cell `batu dasar benih · jembatan kembali`: only one stepping stone shows at the bottom edge, so the player cannot see the way back.

**Fixed:** §13.13 *Base stone camera*: the base stone's camera frames the stone and the **first three stepping stones** of the bridge back, at 1440 × 900 and 390 × 844. Check it in the tool from 1: those three stones' screen positions are inside the viewport.

## 3. The young torii is too heavy and hides the Prasasti — [ART]

**Seen:** cell `gapura benih · topi tidak terpotong`: the 1.8 × torii dominates the small stone, and its top covers the Prasasti.

**Fixed:** §13.13 *Base stone*: the young torii keeps its height (fix-1's clearance test still passes) but is slim: pillars and beams 0.75 × the Halaman torii's thickness, kasagi overhang 0.8 ×. Move the places, not the clearance, so that from the base stone's camera no place's model covers another. Check it in the tool from 1: the screen boxes of the places' models do not overlap.

## 4. The Kebun reads as a scatter of dots — [LOGIC] + [ART]

**Seen:** with the tower solved, 155 tiny plants fill the whole base stone in one spiral; it looks noisy, not calm.

**Fixed:** §13.14 *Kebun* (rewritten): one moss bed per tower stone (Benih 11, Tunas 9) in an arc along the base stone's outer ring, each holding that stone's 15 spots in a tight cluster; the stone's centre and the paths between places stay bare; the bed of the open stone has a faint rim of light. Growth, gold (*jejak emas*), the Kebun card and the ≤ 4 draw calls stay as they are. Keep the activation tile walkable (fix-1's test). Unit test: every spot lies inside its bed; no bed overlaps a place or a path cell.

## 5. The young towers still read as solid columns — [ART] + [LOGIC]

**Seen:** cell `judul · kerucut lurus`: straight now, but with 0.6 of stone and 0.6 of sky per 1.2, the stacks read as solid columns, not floating stones.

**Fixed:** §13.13 *Thickness*: young floor stones 0.45 at the rim (rounding 0.25 × 0.25); the base stone stays 0.6, the capstones stay as they are. Resting tops do not change. Update the at-rest clearance test to 0.45 (0.75 of sky). Judge on the title and from the Halaman: each young tower reads as a stack of floating stones.

## Done when

All five fixed, each with its check; every check in *Hard rules* passes; `node tools/review.mjs audit` prints nothing; `.scratch/` emptied of your files.

## Deliverable — then STOP

1. `review/prompts/06d-young-heights-fix-2/sheet.jpg`, six cells: `judul · batu melayang`, `tunas · teks tidak bertumpuk`, `tunas ponsel · teks tidak bertumpuk` (390 × 844), `batu dasar benih · jalan pulang terlihat`, `batu dasar benih · gapura ramping`, `kebun benih · bedeng per batu` (with a progress where several beds are full and some gold).
2. `review/prompts/06d-young-heights-fix-2/summary.md`: each item with the cause, the change and its check (copied lines).
3. `node tools/review.mjs gallery`.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-07)

The same line of work as fix 1: the [LOGIC] stays with **Kimi** (it replaced Flash there). Argon is out of quota until about 2026-11-13, so the [ART] is **Opus's**.

| Order | Who | Does |
|---|---|---|
| 1 | **Kimi** (`prompts/run-kimi.ps1 -Scope logic`) | Item 1 whole, including the new check tool. That tool also checks 2's three stones in view and 3's place boxes not overlapping, reporting what it finds even before the art makes them pass. Item 4's beds as data (positions per stone, spots inside, no overlap with places or paths) and its unit test. Item 5's numbers (0.45 at the rim, rounding 0.25 × 0.25, base stone 0.6) and the clearance test. All the checks. The torii's slimming and the camera are blockout-free [ART], so leave them to Opus. |
| 2 | **Opus** | The [ART]: 2 (the base stone camera), 3 (the slim torii, moving the places), 4's look (moss beds, the open bed's faint rim of light), 5 judged on the title and from the Halaman; the frames and the sheet; the review. |
| — | **Sonnet** (`engineer`) | Backup [LOGIC] if Kimi fails. |
| — | **Haiku** (`qa-scout`) | Starts Kimi; one background wait. |

Rules: Kimi writes no frame into `review/current/` and makes no sheet. Notes: *Young towers fix 2* (Kimi). Scratch: `.scratch/06dfix2-*`.
