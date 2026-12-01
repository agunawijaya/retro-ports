# Room 13: the Basement — notes

Prompt 19. The first secret room: found through the cellar key from the Attic's makeover; its own makeover unbolts the garden door (the Greenhouse, prompt 20).

## Who built what

- **[LOGIC]**, Agy Flash (`gemini-3.8-flash-high`, logic run): `room.js` (layout, platforms, webs, eggs, the boiler kick, beats, QA states), `lib/spider-types/shadow.js` (the brain), the keys in `progress.js`, the statuses in `room-registry.js`, the results-card lines, the checks.
- **Fixes after review**, `engineer` (briefs `19-basement-fix-logic.md`, `19-basement-fix-qa.md`):
  - the bulb's cut-out moved from `art.js` into `room.js`;
  - the `ambient()` and `drawGlow()` hooks in the runtime;
  - the `clang`, `click`, `fizzle` and `thunk` sounds;
  - the kick made real, and the Shadow Spider's QA staging;
  - two props moved;
  - `secretNotes` in progress.
- **[ART]**, Opus: `art.js`, the Shadow Spider's look in `shadow.js` (`drawShadowSpiderBody`, `drawShadowEyes`), and the cellar on the plan in `house-map.js`.

## Decisions

- **The bulb is a point light, not a cone.** A bare bulb lights every way, and a cone drew a theatre spotlight on the brick. The floor pool (x 700–1220) is a second point at the floor. The cage's four wires are multiplied into the light map as faint spokes, fading by 620 px.
- **The room keeps its own ambient** (`art.ambient(mk, live)`, read by the runtime before the shared moods). It is about 0.27 with the bulb on and about 0.21 during a cut-out, and it warms to taupe and linen once clean.
  - Measured on the dirty sheet frame: the unlit walls are 7–10 % luminance, the floor 5 % (the grade's vignette takes the bottom corners lower). The blackout walls are 5.5–8 %.
- **Two props sit off the prompt's numbers**, because the work-order card (x ≈ 1522–1868, y ≈ 35–318) covered them and hid two makeover beats:
  - the window well is at x 1290–1410 (prompt: 1500–1620), at the same height;
  - the garden door is at y 360–520 (prompt: 260–420), with the arch's crown at 336 and its sill at 640.
  - No platform moved.
- **The Shadow Spider's eyes are drawn after the lighting pass** (`drawGlow`), as two 1.8 px red points with a 2.9 px ember halo. In the multiplied scene the dark would swallow them, and the prompt wants them always visible. Its body and legs follow `opacity`; the chevrons and the oily sheen fade in with light.
- **A.'s three hand-written things are drawn live** (the chalk "Kick it twice. — A.", the "CELLAR" label, the "plums 1979" jar), so they use Caveat once it has loaded rather than whatever font the canvas had at paint time.
- **The empty hook keeps the key's ghost**: in the dirty room, soot all round it except a key-shaped patch of clean wall.
- **The second kick catches the fire at 0.35;** the makeover's `boiler` beat takes it to a full roar.
- **The plan:** the cellar is a small separate plan in the free corner between the porch and the attic (x 696–910, y 676–836). It is joined to the hall by a dotted stair that runs under the pantry. The slip "There's more house than you think." sits at the top of the sheet, once per newly opened secret room.
  - A secret room's doors and windows are now left off the plan, so they do not give it away.

## Traps

- **The head lamp's visible beam is found by position:** `lights()` records `live.ownLights`; the runtime pushes the head-lamp cone straight after. If the runtime ever adds a light between the two, `glow()` will draw no beam (it checks `kind === 'cone'`).
- **`clearRect` cuts the window glass out of the back layer;** the sky is drawn under it, clipped to `layout.window`. Move the window in `art.js` and in `room.js` together.
- **Brightness for the Shadow Spider comes from `light.brightnessAt`,** which underestimates the bulb's cone near the floor. That is why the floor pool is a point light: without it, a spider on the floor under the bulb counted as being in the dark.
