# Prompt 20 — The Greenhouse (vertical room, the sleeping sacs)

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs after 19.** May run **in parallel with prompt 21**: create files only under `game/rooms/greenhouse/`, plus the room's `<script>` lines in `game/index.html`, its furniture in the house map's greenhouse slot (prompt 19 reserved it) and the one progress field in L2 (re-read shared files right before editing). Sections are tagged **[LOGIC]** or **[ART]**.

## Read first

`STORY.md` ("The secret rooms" row 14, "Endings"), `DESIGN.md` §5.2–5.3, §6.2, `ART-DIRECTION.md` (all, especially room bible row 14, §3, §15); `game/NOTES.md`; prompt 19's summary; `game/lib/house-map.js`, `game/lib/progress.js`; `game/rooms/attic/` and `game/rooms/basement/` as templates.

## Rules

Plain scripts, global `Spyder`, opens from disk. No per-frame blur. Palette only; saturation only from light. Humanized code. Images only through `review.mjs` or `.scratch/`; `audit` clean; `.scratch/` emptied. No git commits. `regress.mjs` identical; `checks.mjs`, `flowtest.mjs` pass. Every platform rise ≤ 150 px; test every jump with the real hero physics.

## L1 [LOGIC] — A vertical room (`game/rooms/greenhouse/room.js`)

The Greenhouse is the one room that is **taller than the screen**: a glass lean-to two storeys high, 1920 × 2160 world, the camera following the hero vertically (smooth, 0.18 s lag, a 260 px dead zone around the hero, clamped to the world; never horizontal). If `room-runtime.js` has no vertical camera yet, add one that every other room ignores (world height defaults to 1080 → no scroll) and prove `regress.mjs` is identical.

World coordinates (y down, floor at 2015):

| Platform | x | y (top) |
|---|---|---|
| Floor (brick path) | 0–1920 | 2015 |
| Potting bench | 220–640 | 1890 |
| Left staging, tier 1 | 60–420 | 1760 |
| Left tier 2 | 60–420 | 1630 |
| Left tier 3 | 60–420 | 1500 |
| Right staging, tier 1 | 1500–1860 | 1870 |
| Right tier 2 | 1500–1860 | 1740 |
| Right tier 3 | 1500–1860 | 1610 |
| Right tier 4 | 1500–1860 | 1490 |
| Iron walkway (mid) | 560–1360 | 1400 |
| Hanging planter A | 520–660 | 1270 |
| Hanging planter B | 1260–1400 | 1270 |
| Upper gallery left | 80–700 | 1140 |
| Upper gallery right | 1220–1840 | 1140 |
| Vine trellis rungs | 860–1060 | 1010, 880, 750 (three rungs) |
| Roof catwalk | 520–1400 | 620 |
| Ridge vent ledge | 820–1100 | 490 |

Connect left tier 3 → walkway and right tier 4 → walkway with gaps the hero can make; adjust by ≤ 40 px if needed and list it.

- **Spawns** (22): 6 String Spiders from the roof glazing bars, 5 Jumpers among the pots, 4 Wall Crawlers on the glass (they walk on the panes, silhouetted against the daylight), 2 Web Weavers on the upper gallery, plus **5 ordinary egg sacs** and the **3 marked sacs** (L2). 10 webs, most of them big sheets across glass panes (they count for most of the silk).
- **Falling pots:** when a spider lands on, or the hero shoots, a pot on the upper gallery's edge (6 pots), it wobbles for 0.6 s (a tick-tick sound) and falls; a hit hurts like a bite and breaks it (soil puff). A pot that lands on a spider kills it (bonus +150, "Pot luck!").
- **Rules:** clean threshold 85 % silk, all spiders and **ordinary** sacs gone. The marked sacs never count.

## L2 [LOGIC] — The three sleeping sacs (the choice)

- Three egg sacs on the upper gallery's back wall (x ≈ 300, 960, 1600 at y ≈ 1080), each bound with a faded red ribbon and a small paper tag: "Sleeping. Leave them be? — A." (`STORY.md`). They are **dormant**: they never hatch, never pulse, and nothing in the HUD or the work order mentions them.
- They can be shot and popped like any sac (same burst, same points). The choice is made by the **first clear** of the Greenhouse: if all three are intact at that moment, `progress.sparedSacs = true`; if any was popped, `false`. After that it never changes (a replay can pop them without effect on the save). Until the first clear it is `null`.
- During the makeover, spared sacs stay in place, the ribbons catch the light; the clean state keeps them on the wall.
- No reward or penalty is shown. The only feedback: if spared, the results card adds one line in A.'s hand under the story object: "Thank you." (approved here).
- QA: `__spyder.sacs()` returns `{ spared, intact }`; checks: popping sets false; clearing intact sets true; marked sacs do not block the clean state; the camera follows and clamps.

## A1 [ART] — The Greenhouse (`game/rooms/greenhouse/art.js`)

Room bible: "Daylight through glass, grow lamp; shelves, potting bench (vertical)". The only room lit by **day**: a pale overcast sky through grimy glass (dirty) or clear blue-white morning (clean), painted once per state and cached in tall strips. White-painted iron glazing bars in a lean-to pitch against the house's brick wall (left), whose back wall shows the house's own brickwork and a kitchen window; a brick path; terracotta pots in many sizes; dead and leggy plants in the dirty state (brown tomato vines, a fig gone wild up the trellis, a dried sunflower head two storeys tall bending over the roof catwalk); one grow lamp (a green enamel shade) over the potting bench, with a warm pool. Webs here are the stars: big sheets across panes catching the daylight, silver when backlit.
- **The three marked sacs:** a pale silk sac, a faded red ribbon tied in a bow, a small cream tag in blue-black ink; readable at 1920 × 1080 when the camera is up there.
- **Makeover:** "Plants unfurl" — the sunflower lifts its head, leaves open in a wave up the trellis, the glass clears pane by pane from the bottom up, light warms.
- **Map:** the glass lean-to in the map's ink with tiny pane lines and a pot.

## Deliverable — then STOP

1. `makeSheet('20-greenhouse', …)`, six cells: dirty at floor level; dirty at the upper gallery with the three marked sacs (one close crop of a tag); action with a falling pot; makeover (plants unfurling); clean, camera at mid height; the results card with "Thank you."
2. `writeSummary('20-greenhouse', …)`: camera notes, platform changes, check counts as printed, regression, flowtest, audit, who did [LOGIC] and [ART]; any extra line written.
3. `node review.mjs gallery`. Then stop.
