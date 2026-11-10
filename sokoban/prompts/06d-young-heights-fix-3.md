# Prompt 06d fix 3 — The owner's play of the young towers' base stones

You are fixing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 06d fix 2, before 06e.** Five things the owner found while playing (confirmed with the architect, 2026-11-08). Decisions go to `game/NOTES.md` → *Young towers fix 3*.

## Read first

`docs/ART-DIRECTION.md`, all updated 2026-11-08: §13.3 (the two new bullets *Places you can walk around* and *Bridges start at the rim*), §13.13 (*Resting pitch* row, *Getting there*), §13.14 (row 1 *Gerbang*) · `review/prompts/06d-young-heights-fix-2/summary.md`.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`, `src/core/`. Menara Hening's stones, ride and look stay exactly as they are; the Halaman changes only by the two §13.3 rules.
- Every test and check that passes now still passes, after updating the numbers this prompt changes: `npm test`, `flow.mjs`, `accordion-check.mjs`, `platform-check.mjs`, `text-overlap.mjs`, the three playthroughs.
- Report every check with the line the tool prints, copied.
- Humanized code; no git commits.

## 1. The elevator is reached through the torii, not the lantern — [LOGIC]

**Owner:** on Benih and Tunas, to get onto the elevator he has to go to the lantern (Ruang hari ini). It should be the torii.

**Fixed (§13.14 row 1):** Gerbang's activation is the cell in front of the torii, exactly as Gerbang Menara on the Halaman. Enter (or key `1`, or a tap on the torii): the wanderer walks through the torii onto the platform, then the mode choice, then the ride. The lantern only rides to today's room. Find why the lantern became the way in (fix-1 moved Gerbang's cell to (5, 3)) and fix the cause. Flow step: base stone → `1` → walks through the torii → mode choice → rides up; the same by tap.

## 2. Seen from the Halaman, the torii goes through the first floor stone — [LOGIC] + [ART]

**Owner:** looking at Benih and Tunas from the Halaman, the torii pierces the stone above it.

**Cause:** the base stone sat 0.6 below the Halaman with the first floor at y 0.6: 0.75 of headroom under a 0.45 stone, for a torii about 1.6 tall.

**Fixed (§13.13 *Resting pitch*):** each young tower's base stone top at **y −1.8**; every floor stone and the capstone keep their heights (resting tops 13.8 / 11.4 unchanged). The ride from the base stone to the first floor is one pitch of 2.4. The bridges descend 1.8 evenly over their seven stones (still no gap wider than Jalan Setapak's; the walk may take longer if it needs to, at the same pace as Jalan Setapak). Unit test: at rest, the highest point of everything on each base stone (torii, stele, lantern, pond, plants, and the wanderer standing anywhere) stays below the underside of the first floor stone. Update `accordion-check.mjs`'s expectations for the base stone. Judge from the Halaman and the title at 1440 × 900 and 390 × 844.

## 3. Bridges start and end at the rim — [LOGIC]

**Owner:** to go back to the Halaman, the wanderer does not stand at the edge of the plate.

**Fixed (§13.3 *Bridges start at the rim*):** the activation tile of every bridge (Jalan Setapak, Jembatan Benih, Jembatan Tunas, both Jembatan ke Halaman) is the walkable rim cell nearest the bridge's first stepping stone, and the arrival over a bridge ends on that cell. Unit test: each such cell is walkable, on the outer ring of the grid, and the nearest walkable cell to the first stepping stone.

## 4. Kolam and the stele can be approached from any side — [LOGIC]

**Owner:** the pond and the Prasasti should work from any side, not only from the front. Also on the Halaman.

**Fixed (§13.3 *Places you can walk around*):** Kolam and Batu Catatan (Halaman), Kolam kecil and Prasasti (both base stones): every walkable side-neighbour cell of the place is an activation tile; the caption shows on any of them; the wanderer turns to face the place; the key or a tap on the place walks to the nearest one. Unit test: for each of these places, the set of activation cells, all walkable, more than one. Flow step: on the Halaman, walk to the Kolam's back side by tapping cells, Enter opens the preferences.

## 5. Coming down, the wanderer walks out through the torii — [ART] + [LOGIC]

**Owner:** riding down from a floor to the base stone, the wanderer jumps off the platform. He should walk out through the torii.

**Fixed (§13.14 row 1):** on arrival at the base stone, the wanderer walks off the platform, through the torii, and stops on Gerbang's activation cell, the same arrival walk Menara Hening uses into the Halaman. Any key skips it to the end position. Add to `platform-check.mjs`: Benih and Tunas, ride down from stone 2 to the base stone; during the arrival the wanderer's position passes through the torii's passage, and he ends on the Gerbang cell.

## Done when

All five fixed, each with its check; every check in *Hard rules* passes; `node tools/review.mjs audit` prints nothing; `.scratch/` emptied of your files.

## Deliverable — then STOP

1. `review/prompts/06d-young-heights-fix-3/sheet.jpg`, six cells: `halaman · benih dan tunas tanpa tembus`, `judul · tiga menara`, `batu dasar benih · masuk lewat gapura`, `batu dasar tunas · turun keluar lewat gapura` (mid-walk), `batu dasar benih · siap pulang di tepi`, `halaman · kolam dari belakang`.
2. `review/prompts/06d-young-heights-fix-3/summary.md`: each item with the cause, the change and its check (copied lines).
3. `node tools/review.mjs gallery`.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-08)

Same line of work as fixes 1 and 2: the [LOGIC] is **Kimi's**. Argon is out of quota until about 2026-11-13, so the [ART] is **Opus's**.

| Order | Who | Does |
|---|---|---|
| 1 | **Kimi** (`prompts/run-kimi.ps1 -Scope logic`) | Items 1, 3 and 4 whole. Item 2: the heights, the bridges, the unit test and the accordion expectations. Item 5: the arrival walk and its check. Every check. |
| 2 | **Opus** | Item 2 judged from the Halaman and the title; item 5's walk judged; the frames and the sheet; the review. |
| — | **Sonnet** (`engineer`) | Backup [LOGIC] if Kimi fails. |

Opus starts the run and waits for it (Haiku twice took the owner's Kimi desktop app for a run). Rules: Kimi writes no frame into `review/current/` and makes no sheet. Scratch: `.scratch/06dfix3-*`.
