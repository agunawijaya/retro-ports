# Prompt 21 — Room 15: The Wall and Old Grey

Built by **deepseek/deepseek-v4-pro via OpenCode**. This run implemented all the
**[LOGIC]** sections (L1 room, L2 boss) and built a clear blockout for every
**[ART]** item. The review sheet was **not** made.

## Who did what

| Part | Done by |
|---|---|
| L1 [LOGIC] — the room (`game/rooms/the-wall/room.js`) | deepseek/deepseek-v4-pro (OpenCode) |
| L2 [LOGIC] — Old Grey (`game/lib/bosses/old-grey.js`) | deepseek/deepseek-v4-pro (OpenCode) |
| [ART] blockouts (`the-wall/art.js`, `old-grey.js`, the the-wall slot in `house-map.js`) | deepseek/deepseek-v4-pro (OpenCode) |
| [ART] finished painting + the review sheet | left for a later painter |

## Boss tuning

Health 90, three phases (nests → wake → light at 60 and 25).

- **Phase 1 · the nests (90→60).** Six pods, 8 HP each (48 pod-hits ≈ 10 s of
  pure firing at the Vacuum's 0.2 s rate, longer while hatchlings/crawlers
  interrupt). Old Grey is unhittable. A careful player: roughly **35–50 s**.
- **Phase 2 · it wakes (60→25).** 35 health at ×0.25, or ×2 in the 1.2 s
  settle window (every ~6 s). About three settle windows: roughly **20–30 s**.
- **Phase 3 · the light (25→0).** 25 health at ×1 (~5 s of firing) while
  dodging the falling mortar and chasing the climb.
- **Total for a careful player: roughly 70–100 s.** Damage a careful player
  takes: a sweep or two (12 each), a brick (10), a few hatchlings (6); a
  careless player is worn down by the boss's own spawns. The boss has no
  contact damage — it is slow and tired, not a lunger.

## `boss.js` hook added

None. `lib/bosses/old-grey.js` registers through the existing
`S.bosses.register` framework (prompt 15). No change to `lib/boss.js`.

## Extra lines written (in A.'s voice, for the architect to approve — not in STORY.md)

- **"It wakes."** — phase 2 HUD note.
- **"The light breaks through."** — phase 3 HUD note.

## Left for ART

Every [ART] item is a blockout — simple shapes in the palette at the exact
positions and sizes the prompt gives, each drawing function marked
`// ART: blockout - <item>`. They await finished painting.

1. **The room** (`game/rooms/the-wall/art.js`): soot-black bricks in Flemish
   bond, old plaster showing through, the iron fireback with its cast tree,
   the flue rising out of frame into darkness.
2. **The cliff of silk** (`art.js`): the back wall's layered grey/cream sheets.
3. **Hearth, rubble steps, ledges, mantel** (`art.js`): the old hearth floor,
   the six rubble steps, the two ledges, the mantel beam.
4. **The family portrait** (`art.js`): four figures — a tall man, a woman, a
   boy of about eight holding the hand of a smiling woman in a cardigan (no
   faces yet).
5. **Dawn light shafts** (`art.js`): the warm white-gold cracks through the
   bricks (phase 3 and the makeover).
6. **The silk curtain** (`game/lib/bosses/old-grey.js`): the curtain over the
   sleeping boss in phase 1.
7. **The six nest pods** (`old-grey.js`): round silk chambers, each with a
   faint warm glow, going dark when destroyed.
8. **Old Grey** (`old-grey.js`): the standard rig at scale 3.2 — left to be
   painted grey and slow, half-blind, clouded pale eyes, no fangs bared.
9. **The sweep telegraph** (`old-grey.js`): the 0.9 s shadow on a rubble level.
10. **The settle glow** (`old-grey.js`): the dim amber under-glow under the abdomen.
11. **Falling mortar** (`old-grey.js`): the dust trickle and falling bricks.
12. **The map chimney column** (`game/lib/house-map.js`): the chimney through
    both floors, inked, with a tiny crack line.

## Checks

- `node review.mjs audit`: **clean** (exit 0, no stray images).
- `node checks.mjs`: the full suite plus 21 new prompt-21 checks. The first
  run (before the concurrent conflict below) passed every prompt-21 check
  except one — "defeat is not death — done only after the 2.5 s climb" — which
  failed because the boss's `update` consumed the whole `hitStop` in one
  direct `update(3.0)` call. Fixed in `old-grey.js` (the boss now only
  returns while `hitStop` is still positive, matching `spider-queen.js`).

## Concurrent conflict (prompt 20, Codex)

Prompt 20 (The Greenhouse) is running in this same tree and is editing
`lib/screens.js` — a file outside the "never touch" and "both edit" lists.
Its in-progress edit left a syntax error at `lib/screens.js:95`
(`let greenhouseThanks = [data-result="greenhouse-thanks"];`, missing the
`document.querySelector(...)` wrapper; the same at line 97). That prevents the
page from booting, so `regress.mjs`, `flowtest.mjs` and `perf.mjs` could not be
run to completion while it is in that state. I did not touch that file.

- `node regress.mjs`: **blocked** by the above.
- `node flowtest.mjs`: **blocked** by the above.
- `node perf.mjs` (the-wall, per phase): **blocked** by the above.

Once prompt 20's `screens.js` is valid again, the room should be re-checked
with those three tools. The `checks.mjs` evidence above (run before that edit
landed) covers registration, webs, platform rises, real-hero-physics jump
reach for every step to the mantel, the boss's phases and damage multipliers,
the QA states, and the work-order labels.

## Argon art pass

Replaced all 12 `[ART]` blockouts with finished painterly art across `game/rooms/the-wall/art.js`, `game/lib/bosses/old-grey.js` (drawing code only), and `game/lib/house-map.js` (`theWall` slot + house-wide dawn wash), rendered all hero frames in `review/current/the-wall/`, and built the 8-cell contact sheet `review/prompts/21-the-wall/sheet.jpg`.

### What was painted

1. **The room (`game/rooms/the-wall/art.js`):**
   - **Chimney breast & Flemish-bond brickwork:** Soot-black and umber brick courses laid in true Flemish bond (alternating stretchers and headers in every course, headers centred over stretchers below), with recessed mortar joints, vertical creosote/soot streaks down the central flue path, and stepped corbelled brick cheeks on the left and right walls.
   - **Exposed Living Room plaster patches:** Two irregular breaks in the inner brick course (`x 350–600, y 210–425` and `x 1320–1550, y 236–428`) with crumbled mortar rims, damp lime plaster, and inner windows exposing rough-sawn horizontal timber laths from the Living Room side.
   - **Flue throat & iron fireback:** Corbelled brick arch at `y = 120` (`x 860–1060`) cut out to `drawSky` (darkness rising into white-gold dawn) with a rusted iron damper plate and hanging chain; below the mantel sits the back of the arched cast-iron fireback (`x 804–1116, y 698–935`) with bolted flange seams, glowing ember edge gaps, and a bas-relief cast tree (roots, trunk, five spreading branches, and leaf clusters) catching the warm hearth glow.
2. **The cliff of silk (`art.js`):**
   - Layered translucent catenary silk canopies, vertical ribbed silk columns, and gossamer anchor threads in `silk`, `linen`, and `taupe`, catching warm amber from the hearth below (`y = 935`) and cool pale leak from the flue above (`y = 120`).
   - During the makeover's unique beat (`mk.silkFall` from `t = 3.0` to `3.8`), four overlapping silk sheets peel away from the centre wall and drift downward to unveil the portrait.
3. **Hearth floor, rubble steps, ledges, and mantel (`art.js`):**
   - Perspective hearth flagstones below `y = 935` with a central banked ash-and-ember bed under the fireback.
   - Six rubble steps (`rubble-l1..l3`, `rubble-r1..r3`) and two upper corbel ledges (`ledge-l`, `ledge-r`) painted as weathered stone slabs supported by stepped brick corbels and iron tie-rod washers at the exact platform coordinates in `room.js`, each with a crisp 3.5 px warm top edge and amber under-bounce.
   - Heavy chamfered oak mantel beam (`x 700–1220, y = 360`) resting on stone corbels and bound with bolted wrought-iron straps.
4. **The family portrait (`art.js`):**
   - Hung at `x 830–1090, y 420–680` from an iron masonry spike by a braided brass picture wire: a moulded walnut-and-tarnished-gilt frame with beaded inner lip and painted canvas texture.
   - **Four figures (faceless, matching `ART-DIRECTION.md`):** tall Arthur in a dark charcoal coat and waistcoat, Eleanor beside him in a plum-walnut dress with a cameo brooch, an eight-year-old boy (Thomas) in a sage-moss jacket, and on the right a smiling woman (Agatha) in an ochre-amber knitted cardigan holding the boy's hand. In the dirty state, only a soft ghost of the frame shows through the cliff of silk.
5. **Dawn light shafts & dust motes (`art.js`):**
   - In Phase 3 (`light`), `leaving`, `makeover`, and `clean`, stepped mortar fissures in the upper brickwork and the flue mouth pour warm white-gold (`#FFE3A8`) light shafts down the hollow, filled with 48 drifting, twinkling golden dust motes and warm light-map cones/beams.
6. **The silk curtain (`game/lib/bosses/old-grey.js`):**
   - Three overlapping scalloped catenary silk sheets draped from the hearth arch to the floor line (`x 610–1310, y 598–935`), with vertical silk folds, cross-threads, and a breathing amber hearth glow behind the veil where Old Grey sleeps.
7. **The six nest pods (`old-grey.js`):**
   - Armchair-sized woven silk chambers (`r = 56`) anchored to the chimney brick and rubble ledges by splayed guy-lines. While alive, each pod pulses with the warm amber Queen's glow (`#F2A54A`) and shows dark embryonic silhouettes within; when destroyed, the pod tears open into a darkened hollow husk with floating silk wisps.
8. **Old Grey (`old-grey.js`):**
   - Custom `OldGreyRig` extending `S.SpiderRig` at scale `3.2`: dusty grey-brown body (`#564D45` / `#6E6358`) like an old coat, soft downy hair halo around the abdomen and legs, four chevrons faded almost to bone-white, thick slow legs with pale joints, eight clouded milky-grey half-blind eyes (`#D5CEC2`) with soft cataracts, tucked chelicerae with **no fangs bared**, and a slow tired breathing pulse in the abdomen.
9. **The sweep telegraph (`old-grey.js`):**
   - During the 0.9 s telegraph before Old Grey sweeps a rubble step, a rising mortar-dust cloud, amber-rimmed slab brackets, and two looming front-leg shadows sweep across the targeted platform.
10. **The settle glow (`old-grey.js`):**
    - During the 1.2 s settle window in Phase 2 (`×2` damage), Old Grey lowers its abdomen and exposes a warm radial amber-and-bone under-glow (`#F2A54A` / `#D85A28`) that reflects off the hearth flagstones and rear femurs.
11. **Falling mortar (`old-grey.js`):**
    - In Phase 3, a 0.8 s mortar-dust trickle streams from a glowing crack at `y = 140` down to the hearth floor with a landing warning ring, followed by a tumbling Flemish-bond brick chunk with mortar crust and trailing dust puffs.
12. **The map chimney column & house-wide dawn (`game/lib/house-map.js`):**
    - Replaced `FURNITURE.theWall` blockout with an inked architectural chimney column running through both floors (`Ground Floor` west wall `x 20–70, y 350–570` and `Upstairs` continuation `x 838–856, y 140–570`), complete with masonry hatching, flue cross-boxes (`×`), hearth splay, and a hairline crack down the brickwork.
    - Enabled inked room borders for `the-wall`, fitted its title/score/CLEAN stamp cleanly inside its narrow 50×220 slot, and added the house-wide `#plan-dawn` warm wash over every room on the blueprint once `the-wall` is cleared.

### Critique rounds (against `reference/screens/` and `ART-DIRECTION.md`)

- **Round 1 → Round 2 fixes:**
  1. *Sleeping Old Grey position & curtain silhouette (`dirty`, `nests`):* In Round 1, Old Grey's abdomen hung below the `y = 935` floor line and the curtain top was too flat. Translated the sleeping boss upward inside the hearth hollow and replaced the flat curtain top with a 3-layer scalloped catenary drapery.
  2. *Silk cliff & plaster patches (`dirty`, `clean`):* Replaced 7 geometric bullseye ovals on the silk cliff with sweeping catenary canopies and vertical ribbed silk columns; softened the plaster patches into irregular lime-plaster islands with inner lath windows.
  3. *Sweep telegraph & falling brick readability (`wake`, `light`):* Added a warm rising dust cloud and amber-lit leg shadow rims so the sweep telegraph reads clearly against dark bricks on `rubble-l1`; added a full-column dust trickle and dark separation halo around the falling brick in `light`.
  4. *Family portrait & leaving stream (`clean`, `leaving`):* Upgraded the 4 portrait figures from flat fills to `paintShape` brush-shaded garments and added a braided hanging wire; increased the defeat migration stream to 22 spiders at larger scales (`0.38–0.58`) catching dawn rim light.
  5. *House map slot & dawn wash (`house-map.js`):* Fitted `the-wall`'s label and `CLEAN` stamp inside `x 20–70` so no text overflows or clips, and applied `#plan-dawn` per room rather than per floor outline so every room warms evenly.
- **Round 2 → Final polish:**
  1. Clipped the sleeping boss and curtain in Phase 1 strictly to `y <= 936` and lifted the sleeping rig to `-118 px` so no leg tips extend below the hearth lip.
  2. Replaced the stepped brick rectangles on the plaster patch edges with feathered mortar rims, and aligned the upper dawn brick cracks to step along the horizontal and vertical Flemish-bond mortar joints.

### Checks (as printed)

- `node checks.mjs`: **190 pass, 0 fail**, `"all checks passed"` (including all 21 checks in `── prompt 21: the wall & old grey ──` and the map text/stamp overlap checks).
- `node regress.mjs`: `"REGRESSION: canvas identical to the reference in every state"` (`dirty`, `action`, `makeover`, `clean`, `results`: `0 px differ, max 0 OK`, `no page errors`).
- `node review.mjs audit`: **clean** (no output, exit 0).



**Claude Code review:** approved (2026-12-01).

- [LOGIC] by DeepSeek v4 Pro (OpenCode, 41 min, trial); [ART] by Argon (46 min). No `boss.js` hook added. Reviewed by Opus.
- **DeepSeek vs Flash: better** — the summary matched the code; additive only; every QA state stages what it claims; it found its own defeat bug through a check, and reported prompt 20's half-written `screens.js` instead of touching it. Its regress/flowtest/perf were blocked by that and were run afterwards.
- Checked after both art passes and the review fixes (Windows node, CPU 17 %): `checks.mjs` 191 pass (21 in the prompt-21 section, plus the new "every room's label stays inside its own room"); `flowtest.mjs` 125 pass; `regress.mjs` canvas identical in every state; audit clean.
- `perf.mjs --room=the-wall`, p95 per state: nests 7.4, wake 7.8, settle 6.5, light 8.5, leaving 5.5, makeover 8.0, clean 3.6 ms. No phase near 16 ms.
- Art: Old Grey reads old and tired, not monstrous (faded chevrons, clouded eyes, no fangs); the dawn shafts, the leaving and the portrait land. The two plaster patches read a little like vents; left as they are.
- The map cell on this sheet predates the review fix to the **Greenhouse** label (it overflowed into the Upstairs Hallway; fixed in `house-map.js`, with a new check). The Wall's own label is unchanged.
- The portrait figures are named (Arthur, Eleanor, Thomas, Agatha) only in code comments; nothing on screen reveals that the hero is Thomas.
- **For the architect:** two lines not in `STORY.md`, the phase notes "It wakes." and "The light breaks through."
- Boss uses `Math.random()` for spawn spots and falling bricks, as `spider-queen.js` does; not seedable, an existing habit, not new.
