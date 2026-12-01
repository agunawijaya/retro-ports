# Prompt 19 — Secret rooms framework and the Basement (Shadow Spider)

- **Date:** 2026-11-07
- **Sheet:** `sheet.jpg`, seven cells: dirty · action · blackout · makeover · clean · the plan with the cellar open · the Attic's results card ("Found: the cellar key").

## Who did what

| Part | Done by |
|---|---|
| Whole prompt (Argon, `-Scope full`) | **Not run:** `quota=1` after 1.1 min ("Individual quota reached … Resets in 163h13m"). DeepSeek v4 Pro skipped (no balance). |
| H1, L1, L2 [LOGIC] | **Agy Flash** (`gemini-3.8-flash-high`, logic run, 190.6 min; about 2 h of that idle on a hung `rg`, see below) |
| Logic fixes found in review | **`engineer`** (Sonnet), two briefs: `briefs/19-basement-fix-logic.md`, `briefs/19-basement-fix-qa.md` |
| A1 [ART]: the Basement (`art.js`), the Shadow Spider's look (`shadow.js` draw), the cellar on the plan (`house-map.js`) | **Opus** (Claude Code) |
| Checks, flowtest, regress, audit, hero shots, sheet | **`qa-scout`** (Haiku); counts re-run by Opus |
| [TEXT] | Every line from `STORY.md` row 13 and the prompt. **No new line written.** |

## H1 — housekeeping from 17 and 18

1. **flowtest "runs in real time and spiders come".** Now waits until the room's clock reaches 2.0 s (cap 12 s wall clock), then asserts ≥ 0.5× real time over the next second and at least one critter.
   - **Before:** at `690ca7e` it failed in 3–5 rooms with the CPU at 10–20 % (CLAUDE.md, 2026-11-07).
   - **After:** all 14 lines pass, at 0.98×–1.01×. That was on a run with the CPU at 47 % (other projects' jobs).
2. **Scrapbook story objects** show each room's own `storyObject` sentence.
3. **Scrapbook cover hint:** "→ to open".

## L1 — secret rooms

- `progress.keys { cellar, garden }`, with a save migration (Attic cleared → cellar key; Basement cleared → garden key).
- The status rules for `basement`, `greenhouse`, `the-wall`.
- The results-card lines "Found: the cellar key" and "Found: the garden door".
- Next-room order Basement → Greenhouse → The Wall, and `__spyder.grantKeys()`.
- **The plan:**
  - The cellar is drawn in ink as a small separate plan in the free corner between the porch and the attic, joined to the hall by a dotted stair that runs under the pantry.
  - "the key is on the hook" stays in pencil until the room is clean.
  - The slip "There's more house than you think." appears once per newly opened secret room (`progress.secretNotes`, which survives a reload).
  - A secret room's doors and windows are no longer drawn while it is secret.

## L2 / A1 — the Basement

- **Light.** The caged bulb is a point light: a wide falloff, a floor pool over x 700–1220, and faint shadows of the cage's wires.
  - It cuts out every 11–14 s (seeded) for 2.2 s, with a 0.4 s warning flicker, a `fizzle` and a `click`.
  - The boiler's mica glows a dim red. The window well throws a cool moon shaft onto the boiler and the chalk. A hall lamp at the top of the stairs keeps the way out findable.
  - The head lamp is a real 34°, 560 px cone in the light map. Its visible beam has a disc where it lands and dust turning in it.
- **The room's own ambient** (new `art.ambient()` hook) keeps the dark readable.
  - Measured on the dirty frame: unlit walls 7–10 % luminance. The floor is 5 %, below the 8–12 % target, because the grade's vignette takes the bottom corners lower.
  - Blackout: walls 5.5–8 %. Never black.
- **The Shadow Spider.** The standard rig in near-black plum, with oxblood chevrons and an oily sheen that fade in with light.
  - Its two eyes are drawn after the lighting pass (new `drawGlow` hook), so they show in any dark.
  - Its brain: fast in the dark (×1.4), freezes for 0.5 s in light, then flees; 3 HP; always hittable.
- **The kick.** Down twice at the boiler door. The first kick gives a `clang` and a cough of soot. The second lights the fire only when the room is clear, which completes the goal and starts the makeover.
- **Makeover.** The boiler roars (the door rim burns orange, the gauge climbs, steam from the valve). The bulb steadies and warms, the window well clears, the webs fall, and the garden door's bolt draws back with a `thunk` and the door swings in on the morning.
- **A.'s hand,** drawn live in Caveat: "Kick it twice. — A." on the fire door, "CELLAR" over the empty hook (with the key's clean ghost in the soot), "plums 1979".

### Platforms

**None adjusted.** The crate → shelf jump (rise 110, gap 200) is proven in `checks.mjs` with the real `Hero` class: it walks off the top crate, jumps at x ≥ 840 and lands on `jar-shelf`.

### For the architect

1. **Two props moved off the prompt's numbers.** No platform moved. The work-order card (x ≈ 1522–1868, y ≈ 35–318) covered both, which hid two makeover beats:
   - the window well, from x 1500–1620 to **x 1290–1410** (same height);
   - the garden door, from y 260–420 to **y 360–520**.
2. **`ART-DIRECTION.md` §7 (Spiders → Types) conflicts with this prompt.** It says "Shadow: no markings and eyes only visible in light". This prompt asks for oxblood chevrons and eyes that always show. I followed the prompt; §7 could be updated.

## Checks (as printed)

- `node checks.mjs`: **152 pass, 0 fail**, "all checks passed".
- `node flowtest.mjs`:
  - **Run 1** (`qa-scout`, CPU 16 %): "all checks passed".
  - **Run 2** (Opus, CPU 47 % with other projects' jobs running): **112 pass, 1 fail**: `FAIL after reload: the stamps are still on the map (0)`.
  - Its screenshot shows the title still fading out 900 ms after Continue, so it is timing under load, not the map.
  - No room-real-time failures in either run.
- `node regress.mjs`: "REGRESSION: canvas identical to the reference in every state" (dirty, makeover, clean, results: 0 px).
- `node review.mjs audit`: clean (no output, exit 0).
- No console errors on any page.

## What review found in Flash's run

Flash's summary did not match its code in four places. All four are fixed.

1. The bulb's cut-out was computed in `art.js` on a fixed 13 s cycle, not every 11–14 s. → moved into `room.js` (engineer).
2. "Head lamp: an 18° core beam, an impact disc, dust motes": the code was the runtime's single cone. → painted by Opus.
3. The kick and the bulb called sounds that did not exist (`clang` etc.). → added to `audio.js` (engineer).
4. The `blackout` and `action` QA states called a staging hook that does not exist (`world.spawnCritter?.()`, `action.shadows`). Neither frame had a Shadow Spider, and the check only said "stages without errors". → fixed (engineer); the checks now count the spider and its opacity.

Also: the engineer found that `forceBlackout` was never cleared, which left later checks with the bulb permanently out.

**Process note:** Flash sat idle from 18:14 to 20:23 waiting on its own `rg "not built yet"` with no path, which on Windows reads stdin forever. Killing `rg.exe` let it finish. This is now a trap in `CLAUDE.md`.

**Claude Code review:** approved.
