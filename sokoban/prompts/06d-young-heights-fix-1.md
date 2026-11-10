# Prompt 06d fix 1 — Five defects in the young towers (owner, 2026-11-06)

You are fixing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 06d.** Five defects the owner found while playing Menara Benih and Menara Tunas. Menara Hening and the Halaman do not have them and must not change. Decisions go to `game/NOTES.md` → *Young towers fix 1*.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`, `src/core/`. Menara Hening's numbers and look stay exactly as they are.
- All existing checks pass unchanged: `npm test`, `flow.mjs`, `accordion-check.mjs`, `playthrough.mjs` for Hening, `--tower benih` and `--tower tunas`, `platform-check.mjs`.
- **Report every check with the line the tool itself prints, copied, never retyped.** 06d's summary quoted output that no tool prints.
- Humanized code; no git commits.

## The five defects

### 1. From Benih or Tunas there is no way back to the Halaman — [LOGIC]

**Owner:** after going to Benih or Tunas, he cannot return to the Halaman.

**Found:** the base stone's *Jembatan ke Halaman* (`world/base-stone.js`) has its activation cell at (5, 4) on Benih. That is one of the five platform-opening cells the Halaman's `isWalkable` excludes, so no one can stand there and Enter never reaches `walkBackToHalaman()`. Check every activation cell of both base stones the same way: Benih's *Gerbang* (4, 3) and Tunas's *Gerbang* (4, 3) and *Kolam kecil* (4, 4) look like opening cells too.

**Fixed:** every place on both base stones has a walkable activation cell. Each one is reachable by its key (`1`–`5`, and `6` for the bridge back) and by tap, and the bridge back walks to the Halaman. Add a unit test that every base-stone activation cell is walkable on its own grid, and a flow step: Halaman → `6` → Benih → `6` (the bridge back) → arrives on the Halaman, with the place keys working; the same for Tunas with `7`.

### 2. The stepping-stone path stops halfway — [LOGIC] + [ART]

**Owner:** the stone path from the Halaman to Benih or Tunas is cut in the middle; it does not connect.

**Fixed:** a continuous path from the Halaman's rim to the base stone's rim. No gap between consecutive stones is wider than the gap between the Halaman's own stepping stones (Jalan Setapak), and the first and last stones sit against the two rims. It still descends 0.6 (06d) and the walk still takes 2.4 s. Add a unit test on the stones' positions (the gap bound, the two ends). Judge it from the Halaman at 1440 × 900 and 390 × 844.

### 3. The young torii are too low — [ART]

**Owner:** in Benih and Tunas, when the wanderer stands under the torii, the hat is cut off.

**Fixed:** the young torii are tall and wide enough for the wanderer: the lintel's underside sits at least 0.15 above the top of the hat. The Halaman's torii (1.31 tall) is the model; a young torii may be slimmer, but not lower than the wanderer. Add a unit test on the clearance.

### 4. Back on the platform, the wanderer's body is cut — [LOGIC]

**Owner:** in Benih and Tunas, ride up to a floor, walk out to a niche, walk back to the platform: the wanderer's body is cut.

**Found:** `screens/floor.js` `platformPoint()` puts the wanderer at the floor stone's *centre* (`stone.centre`), but the platform rides the tower's *axis*, and the young stones lean off it. `standPoint()` and `platformPoint()` use the base position's x and z only; check whether the y of 06d's lowered base stones (−0.6) reaches them, the platform, and the elevator's `platformTop()`.

**Fixed:** on every floor of all three towers, the wanderer stands exactly on the platform, at the platform's top, on the axis. During the ride, at arrival and when walking out and back, the wanderer, the platform and the stone agree. Add a check, in `platform-check.mjs` or a new tool, for Benih stone 2 and Tunas stone 2: ride up, walk to a niche, walk back to the platform; the wanderer's feet are within 0.02 of the platform's top and within 0.05 of the axis. Menara Hening's floors must keep working exactly as now.

### 5. The young towers look warped, not a clean cone — [ART] + [LOGIC]

**Owner:** Menara Benih and Menara Tunas look bent ("meletot"), not a perfect taper. Very ugly.

**Decision (owner):** the young towers stand **straight on their axis**: every young stone's offset is 0, so the stack reads as one clean cone narrowing evenly (3.6 → 2.6). Breathing stays, but its lean on the young stones is halved, so the silhouette never wobbles. Menara Hening keeps its lean.

**Fixed:** `TOWERS.benih` / `TOWERS.tunas` offsets 0 and the breathing as above; `accordion-check.mjs` and the clearance tests still pass. Judge from the title and the Halaman: a clean, even cone.

## Done when

The five defects are fixed, each with its test or check; every check in *Hard rules* passes, reported with the tools' own lines; `node tools/review.mjs audit` prints nothing; `.scratch/` emptied of your own files.

## Deliverable — then STOP

1. `review/prompts/06d-young-heights-fix-1/sheet.jpg`, six cells: `judul · kerucut lurus`, `halaman · jalur batu benih`, `halaman · jalur batu tunas`, `gapura benih · topi tidak terpotong`, `tunas · kembali di platform`, `batu dasar benih · jembatan kembali`.
2. `review/prompts/06d-young-heights-fix-1/summary.md`: each defect with the cause found, the change and its check result (copied lines).
3. `node tools/review.mjs gallery`.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-06)

The owner found defects in Flash's [LOGIC] of 06b–06d, so by the model policy this [LOGIC] goes to **Kimi**. The [ART] stays with **Argon**, whose quota is in.

| Order | Who | Does |
|---|---|---|
| 1 | **Kimi** (`prompts/run-kimi.ps1 -Scope logic`) | Every [LOGIC]: defects 1 and 4 whole; the stone positions and their test for 2; the clearance test for 3 (as a test, the torii's look is Argon's); the numbers of 5; all the checks. [ART] parts as labelled blockouts. |
| 2 | **Argon** (agy, `-Scope art`) | The look of 2, 3 and 5; the frames and the sheet. |
| — | **Opus** | One review. |
| — | **Sonnet** (`engineer`) | Backup [LOGIC] if Kimi fails. |
| — | **Haiku** (`qa-scout`) | Runs both, one after the other. |

Rules: write no frame into `review/current/` in the [LOGIC] run. Scratch: `.scratch/06dfix-logic-*`, `.scratch/06dfix-art-*`.
