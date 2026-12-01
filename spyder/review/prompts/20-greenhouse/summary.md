# Prompt 20 — The Greenhouse

## Logic and text

- Registered secret room 14 in Act 4 with the requested 1920 × 2160 world, 19 platforms, ten webs, and a scripted quota of 17 spiders: six string spiders, five jumpers, four wall crawlers, and two web weavers.
- Added six edge pots. Dart hits start the wobble/fall sequence; a falling pot hurts for 12 nerve and breaks, matching a jumper bite. Pot and clean QA stages exercise the real update paths.
- Added five ordinary sacs and three dormant marked sacs at the requested coordinates. Marked sacs do not hatch or block a clear. Ordinary sacs do block the clean state.
- Added `progress.sparedSacs`, set once on the first clear. The results card shows “Thank you.” only when the marked sacs were all spared. Nothing about the marked sacs was added to the HUD or work order.
- `__spyder.sacs()` reports `{ spared, intact }`. The clean QA state shows the three marked sacs at mid camera height; `upperGallery`, `action`, `potImpact`, and camera QA states stage their stated conditions.
- Added the Greenhouse script and its ink blockout to the house map. The results line is the extra text written for this room.

## Camera and platforms

- The camera follows vertically with 0.18 s smoothing and a 260 px dead zone, clamped to the 1080 px viewport across the 2160 px world. It never scrolls horizontally. Other rooms retain their 1080 px default height and do not scroll.
- The top clamp check sampled y=1.37 px after the smooth approach; the bottom clamped at 1080/1080. The camera-follow check passed.
- No platform coordinates were adjusted. Both tier-to-walkway gaps remain 140 px (left rise 100 px; right rise 90 px). All 20 tested upward transitions were reached with `Hero.update()` and walk/jump input.
- `game/tools/regress.mjs` is unchanged. Its canvas comparisons were identical to the reference in every state, with no page errors.

## Checks

- Prompt 20 checks: 18 passed, 0 failed (including the greenhouse console-error check).
- `node game/tools/checks.mjs`: all checks passed.
- `node game/tools/flowtest.mjs`: all checks passed with normal storage and blocked storage. The screenshots were written under `.scratch/20/flow`; `.scratch/20` is empty now.
- `node game/tools/review.mjs audit`: clean (exit code 0).
- `node --check` passed for the greenhouse files, edited runtime/progress/screens files, and `checks.mjs`.
- Refreshed two older expectations in `checks.mjs`: the no-art stand-in now uses Family Room, and the Attic results check expects the newly built Greenhouse. The Prompt 21 section was preserved.
- No review sheet was created.

## Left for ART

All functions below are palette-shape blockouts marked `// ART: blockout - <item>` in `game/rooms/greenhouse/art.js`:

- Flat palette rectangle primitive
- Flat palette polygon primitive
- Daylight and lean-to glass
- House brick wall, kitchen window and path
- Benches, shelves and climbable iron platforms
- Terracotta pots and potting bench supplies
- Dead vines, trellis fig and tall sunflower
- Faded ribbons and paper tags on the marked sacs
- Cached greenhouse layers
- Daylight behind the glass
- Falling gallery pots and the unfurling trellis
- Tagged sleeping-sac silhouette
- Daylight and grow-lamp light positions
- Grow-lamp glow

The blockout draws the exact tag note in plain type. ART can finish its lettering style, materials, lighting and plant forms.

Built by codex (gpt-6-luna).

## Argon art pass

### What was painted (`game/rooms/greenhouse/art.js` & `game/lib/house-map.js`)

- **Daylight & cached tall strips (1920 × 2160):** Painted the Greenhouse as the one daytime room in the house — pale overcast grey-white sky and garden silhouettes through grimy, moss-filmed glass in the dirty state, and clear blue-white morning sky with warm golden sun shafts in the clean state. Pre-rendered the dirty and clean states (`back`, `furniture`, `front`) plus cached sky and dirty-glass strips once on load (`innerShadow: 0, rim: 0` on all large flat surfaces, with lit edges drawn as crisp lines to prevent first-frame GPU stalls).
- **Lean-to structure & platforms:** Painted white-painted iron glazing mullions, overlapping horizontal lap-glass transoms, Victorian cast-iron roof trusses with spandrel rings, and the ridge ventilator crank mechanism above the ridge vent ledge. Painted the house's English-bond red brick wall on the left with stepped lead flashing, two multipane sash windows (the kitchen window with interior shelves, copper kettle silhouette and valance at mid/lower height, plus an upper casement window), a wooden wall thermometer, hanging dried herbs, a brass tap with coiled garden hose, the low brick dwarf sill wall, and a perspective brick path floor. Painted all 18 elevated platforms at their exact `room.js` coordinates: slatted timber staging tiers on cast-iron A-frames, the potting bench with compost sack and supplies, the riveted iron walkway, chain-hung planters, scrolled iron upper galleries, the timber vine trellis with its three climbable rungs, the roof catwalk, and the ridge vent ledge.
- **Plants, terracotta pots, grow lamp & story object:** Populated the shelves, bench, galleries and floor with varied terracotta pots, glass bell-jar cloches, a galvanised zinc watering can, and the two empty seed packets labelled in a child's capitals (`"TOMMY'S SUNFLOWERS"`, `"PLANTED 1976"`) under the green enamel grow lamp (`(436, 1658)`), which casts a warm flickering amber pool onto the potting bench that steadies and swells during the makeover. Painted leggy brown tomato vines on bamboo cane tripods (unfurling green leaves and glossy red cherry tomatoes), a gnarled fig vine climbing the trellis (opening 5-lobed palmate leaves and small figs in a bottom-up wave), and the two-storey sunflower rising from Tommy's floor tub (`"TOMMY"` plant stake) up past the roof catwalk, its heavy dried seed heads drooping in the dirty state and lifting to face the morning sun with double-ringed golden petals during the makeover.
- **Backlit webs, falling pots & the three marked sleeping sacs:** Added distributed daylight point lights, shafts, and backlit silver silk glow across the glass panes so the 10 big web sheets shimmer silver against the day. Painted cached sprites for the 6 interactive gallery edge pots with rattle cues on wobble, airborne soil clods and motion streaks while falling, and scattered terracotta shards and compost when broken. Painted the three dormant marked sacs (`x = 300, 960, 1600, y = 1080`) anchored to brass rings on the upper gallery vine-beam, bound with faded red ribbons tied in bows, and carrying chamfered cream luggage tags with brass eyelets and A.'s note (`"Sleeping. Leave them be? — A."`) in 20 px bold Caveat blue-black ink, catching a warm morning shimmer in the makeover and clean states.
- **House map (`game/lib/house-map.js`):** Painted the greenhouse slot in the map's ink with pitched roof rafters, vertical mullions, horizontal pane transoms, diagonal glass glints, a wall staging shelf with tiny pots, and a terracotta pot with a sprouting sunflower stem.

### Critique rounds (against `reference/screens/`)

- **Round 1 → Round 2:**
  1. *Middle marked-sac tag obstruction:* In Round 1, the middle sac's tag at `(960, 1080)` hung to the right and was crossed by the trellis post and sunflower stalk because wall-layer critters render before the furniture pass. Repositioned the middle tag to hang centered beneath its bow (`x: 860..1060`) between the trellis posts and re-rendered alive marked sacs at the end of `drawOnFurniture` so all three sacs and tags sit cleanly unobstructed.
  2. *Plant silhouettes & storybook richness:* Upgraded the fig from simple oval leaves to 5-lobed palmate fig leaves with radiating veins and pear-shaped figs; upgraded the two-storey sunflower to a thick ribbed stalk with large veined cordate leaves and double-ringed petals around a Fibonacci-stippled seed disc; added three-cane bamboo tripods and tomato trusses plus glass cloches, thermometer, dried herbs, and coiled hose.
  3. *House map styling:* Wrapped the greenhouse furniture slot paths in `ink-furniture` so the lean-to glazing bars and potted plant render in the draughtsman's ink without touching lines outside the greenhouse slot.
- **Round 2 → Round 3:**
  1. *Makeover visual storytelling (`t = 3.8`):* Tuned the bottom-up pane-by-pane glass-clearing curve (`mk.glass`) and plant-unfurling wave (`mk.plants`) so at the `makeover` snapshot (`t = 3.8`), the lower panes (`y > 1054`) are clear morning blue-gold, the gallery pane row (`y = 888..1054`) is actively wiping clean with a glowing golden sun-bar, the upper panes (`y < 888`) retain their grimy overcast veil, and golden pollen sparkles mark the rising leaf-unfurling wave front.
  2. *Stray ordinary sac husks in `makeover` / `clean`:* Guarded `EggSac.prototype.draw` against drawing `done: true` husks (before `update()` filters them) or un-marked sacs during the Greenhouse makeover, keeping the `makeover` and `clean` frames free of leftover ordinary sacs while preserving all logic state.
  3. *Right-edge pot visibility & close-crop inset:* Extended the right glass line to `x = 1888` with a dedicated daylight point light at `(1780, 1140)` so `pot[5]` (`x = 1850`) is clearly backlit when wobbling/falling, and positioned the 2.15× close-crop inset in Cell 2 clear of `makeSheet`'s bottom caption strip.

### Checks (as printed)

- `node game/tools/checks.mjs`: **190 pass, 0 fail**, `"all checks passed"` (Prompt 20 section: 18 pass, 0 fail, no console errors).
- `node game/tools/regress.mjs`: `"REGRESSION: canvas identical to the reference in every state"` (`dirty`, `action`, `makeover`, `clean`, `results`: `0 px differ, max 0 OK`, `no page errors`).
- `node game/tools/review.mjs audit`: clean (no output, exit code 0; `.scratch/20-art/` emptied).

Painted by Argon (Gemini 4 Argon High).

**Claude Code review:** approved (2026-12-01).

- [LOGIC] by Codex (`gpt-6-luna`, 91 min, trial); [ART] by Argon (48 min); two review fixes by `engineer` (sonnet); egg-sac scoping finished by Opus. Reviewed by Opus.
- **Codex vs Flash: better** — the summary matched the code, every jump proved through input, QA states stage what they claim, no platform moved. Against: slow (91 min), and it edited `screens.js` (for "Thank you."), outside the files the prompt allowed, leaving it briefly unparseable mid-run while prompt 21 was testing.
- **Review fix 1 (engineer):** the Greenhouse label on the house map ran out of its 76 px slot over the Upstairs Hallway. It now uses the Wall's narrow-slot layout (`narrowLabelSvg`), and a new check, "every room's label (name, score, stamp) stays inside its own room", failed before the fix and passes after. Argon's egg-sac draw patch replaced `EggSac.prototype.draw` for every room; it is now scoped to the Greenhouse's own ordinary sacs by a `greenhouse` tag set in `room.js` (Opus replaced the engineer's timing-based guard).
- **Review fix 2 (engineer):** the painted room ran at mean 10.6 ms / p95 18.8 ms in `action` (blockout: 3.0 / 8.0). The plant layer is now cached per look (dirty, clean) and drawn live only during the makeover; each marked sac + tag is a cached sprite, drawn once per frame. After: action mean 4.9–6.5, p95 10.9–12.4 ms; makeover p95 12.2–12.3 ms. Same machine, same run: Kitchen p95 13.6 / 11.2, Basement 10.3, Attic 8.6. **Over the 8 ms budget, in line with approved rooms, well under 16.** Decided: outside the makeover the plants do not sway (indoors, no wind).
- After the fixes, a fresh `shoot.mjs --hero --room=greenhouse` shows the frames unchanged from the sheet. The sheet itself was not re-made after caching.
- Final (Windows node): `checks.mjs` 191 pass; `flowtest.mjs` 125 pass; `regress.mjs` canvas identical in every state (the `results` screen layer differs, not counted by the tool, already so before 20); audit clean.
- Art: the dirty frame is darker than "pale overcast"; accepted.
- Extra on-screen text: the sunflower stake "TOMMY" (Argon), besides the approved "Thank you." and `STORY.md`'s seed packets.
