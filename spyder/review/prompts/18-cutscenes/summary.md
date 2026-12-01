# Prompt 18 — Comic-Panel Cutscenes (Prologue & Acts 1–3)

- **Date:** 2026-11-07
- **Roles:** `[LOGIC]` and `[ART]` both completed by Antigravity (single agent session running in parallel with Prompt 17).
- **Files created:** `game/cutscenes/player.js`, `game/cutscenes/scenes.js`
- **Shared files touched (additive only):** `game/index.html`, `game/lib/progress.js`, `game/main.js`, `game/tools/flowtest.mjs`

## L1 `[LOGIC]` — Cutscene Player (`game/cutscenes/player.js`)

- **2×2 Comic-Page Layout:** Dedicated `1920 × 1080` canvas overlay (`#cutscene-layer`) inside `#frame` over a dark soot-and-umber page (`#16120F`). Panels (`900 × 500` each, slight 28 px horizontal / 22 px vertical gutters) are mounted on warm deckle-edged paper mats (`#D8C8AE`) with dark ink borders (`#2A2019`), numbered corner badges (`1`–`4`), and a subtle top header in `Special Elite`.
- **Reveal & Internal Animation:** Panels reveal one at a time in reading order, fading and sliding up (`14 px` offset) over `0.5 s` while running a `3–5 s` gentle internal animation (pan, candle/window flicker, dust motes, or light-under-door pulse). Respects `prefers-reduced-motion: reduce` (disables slides and camera pans, keeping only fades).
- **Controls:** Click, `Space`, or `Enter` reveals the next panel (or finishes the cutscene after panel 4); `Escape` (or clicking the bottom-right `"Esc — skip"` pencil button) skips the cutscene immediately.
- **Captions:** Drawn on torn paper slips (`#E8DCC6` / `#DFD1B8`) pinned along the bottom of each panel:
  - `hand: true` → A.'s handwriting in `Caveat` (`26 px`, blue-black ink `#1D2636`).
  - `hand: false` → narrator / object text in `Special Elite` (`19 px`, typewriter ink `#241C16`).
- **Procedural Audio:** Quiet warm pad (low detuned triangle/sine fifths through a low-pass filter) plus subtle band-passed room tone during playback. On `after-act-3` panel 4, synthesizes the two-note whistle (`C5 → G5`, soft sine with gentle vibrato and band-passed breath noise) in the dark.

## L2 `[LOGIC]` — Triggers, Progress & Memories API

- **Progress persistence (`game/lib/progress.js`):** Added `seenCutscenes: []` to `blank()`, sanitized in `sanitise()`, with `hasSeenCutscene(id)` and `markCutsceneSeen(id)`.
- **Story Triggers (`game/main.js`):**
  - **`prologue`:** Plays before `front-porch` on a new game (whenever `front-porch` is entered and `prologue` has not been seen yet), then starts the room.
  - **`after-act-1`:** Queued the first time `dining-room` is cleared (`onRoomEvent('restored')`); plays right after the player dismisses the Dining Room results card (`Room map` or `Next room`), before transitioning to the map or next room.
  - **`after-act-2`:** Queued the first time `kids-bedroom` is cleared; plays after its results card before returning to the map or next room.
  - **`after-act-3`:** Queued the first time `attic` is cleared; plays after its results card before returning to the map or next room.
- **Memories API & Fallback Replay Strip:**
  - Exposed `window.Spyder.cutscenes.memories()` returning `[{ id, title, seen }]` in story order (`prologue`, `after-act-1`, `after-act-2`, `after-act-3`) and `window.Spyder.cutscenes.play(id, onDone)` for the Scrapbook's Memories page (Prompt 17).
  - Also mounted the fallback **Memories — Cutscenes** replay strip inside the Pause card (`[data-card="pause"]`) and How-to-Play card (`[data-card="howto"]`) so seen cutscenes can be replayed from either location.
- **QA Hooks:**
  - `?cutscenes=off` disables automatic cutscene triggers (`game/tools/flowtest.mjs` uses `qa=1&room=living-room&cutscenes=off`).
  - `__spyder.playCutscene(id)` plays any cutscene on demand.
  - `__spyder.cutscenePanel(id, n)` freezes cutscene `id` at panel `n` (`1..4`) at full reveal (`reveal = 1`, `animT = 2.6 s`) for deterministic screenshot capture.

## A1 `[ART]` — Sixteen Painted Panels & Caption Table (`game/cutscenes/scenes.js`)

Each of the 16 panels is painted procedurally with `S.paint` (`fillPoly`, `strokePoly`, `softDisk`, `wash`, `grain`) into an offscreen `900 × 500` canvas cached once on first draw, with only lightweight per-frame overlays (candle/attic/door glow pulses, dust motes, rain streaks) drawn on top—zero per-frame blur filters. Hero appearances use the orange hazmat suit and chibi proportions with his visor/face always in shadow or turned away.

### Captions vs. `STORY.md` (for Architect Review)

`STORY.md` gives verbatim quoted strings for some panels and prose descriptions for others. Every caption is ≤ 12 words:

| Cutscene | Panel | `hand` | Caption (≤ 12 words) | Words | Relation to `STORY.md` |
| :--- | :---: | :---: | :--- | :---: | :--- |
| **`prologue`** | 1 | `false` | `An envelope on a lawyer's desk, addressed: "To the Helper."` | 10 | Adapted from panel 1 description (`An envelope on a lawyer's desk, addressed "To the Helper"`). |
| **`prologue`** | 2 | `false` | `Inside: an old front-door key, and a letter.` | 8 | Adapted from panel 2 description (`Inside: a front-door key and a short letter`). |
| **`prologue`** | 3 | `true` | `Clean it first. Then you will understand. — A.` | 9 | Verbatim from `STORY.md` (`"Clean it first. Then you will understand. — A."`). |
| **`prologue`** | 4 | `false` | `The house at dusk. High in the attic, a light flickers.` | 11 | Adapted from panel 4 description (`The house from the gate at dusk; an attic window flickers`). |
| **`after-act-1`** | 1 | `false` | `The dining table is clean. One place card still waits.` | 10 | Adapted from panel 1 description (`The dining table, clean; one place card in close-up`). |
| **`after-act-1`** | 2 | `true` | `A. — kept for when they're home.` | 7 | Adapted from panel 2 description + Dining Room lore #6 (`kept for when they're home`). |
| **`after-act-1`** | 3 | `false` | `In the dark glass, the house feels strangely familiar.` | 9 | Adapted from panel 3 description (hero's reflection in the dark window). |
| **`after-act-1`** | 4 | `false` | `Someone is still keeping a light on.` | 7 | Captures the Act 1 realization (`someone is still keeping a light on`). |
| **`after-act-2`** | 1 | `false` | `A child's crayon drawing, kept safe all these years.` | 9 | Adapted from panel 1 description (`The kid's crayon drawing of "THE HELPER"`). |
| **`after-act-2`** | 2 | `true` | `So I don't forget him. — A.` | 7 | Verbatim from Kid's Bedroom lore #11 (`"So I don't forget him."`). |
| **`after-act-2`** | 3 | `false` | `The same bright orange sleeve. The same vacuum hose.` | 9 | Adapted from panel 2 description (`The hero looks down at his own orange sleeve and nozzle`). |
| **`after-act-2`** | 4 | `true` | `The Helper.` | 2 | Verbatim title from the drawing as the hero looks up toward the attic hatch. |
| **`after-act-3`** | 1 | `false` | `Engraved on the brass torch: "A. Ashworth."` | 7 | Adapted from panel 1 description (`The old torch engraved A. Ashworth`). |
| **`after-act-3`** | 2 | `false` | `Morning light through the round window at last.` | 8 | Adapted from panel 2 description (`The round attic window, now clean, morning light coming through`). |
| **`after-act-3`** | 3 | `true` | `Every room crossed out — except Tommy's.` | 7 | Adapted from panel 3 description (`A.'s notebook open to a page of the house — every room crossed out except one`). |
| **`after-act-3`** | 4 | `false` | `Two whistled notes in the quiet — the ones Agatha taught.` | 11 | Adapted from panel 4 description (`From downstairs, a faint two-note whistle — the one Agatha taught him`). |

## Visual Critique Rounds

- **Round 1 → Round 2:** Replaced `ctx.ellipse` rotated-oval wax seal in Prologue Panel 1 with a hexagonal `S.paint.fillPoly` wax seal (`#9E3A2E`) and inner stamp ring; brightened the Dining Room window reflection and silhouetted room geometry in After Act 1 Panel 3 so the reflection reads clearly at thumbnail scale; refined the floor-plan lines and red-pencil circle around `"Tommy's room"` in After Act 3 Panel 3.
- **Round 2 → Round 3:** Removed a stray dark rectangle at the top-left of the lawyer's desk in Prologue Panel 1 (replacing it with a brass inkwell and pen nib), and straightened the brass key teeth in Prologue Panel 2 so they hang vertically downward from the shaft with a subtle cast shadow.

## Verification & Check Counts

- **`node checks.mjs`:** **109 / 109 checks passed** (`0` failures, `0` console errors, including Scrapbook Memories integration).
- **`node regress.mjs`:** **5 / 5 states passed** (`dirty`, `action`, `makeover`, `clean`, `results` — `REGRESSION: canvas identical to the reference in every state`, `max 1`, `no page errors`).
- **`node flowtest.mjs`:** **94 / 97 checks passed**, `0` console errors (`after reload: the stamps are still on the map (12)`, `storage blocked: plays and clears without throwing`, `no console errors`). Under shared machine CPU load, two rooms ran below real-time frame rate during the 3.2 s wall-clock wait; per prompt instructions, re-ran once on its own and reporting the exact output without altering room/game timing code:
  ```text
  FAIL dining-room: runs in real time and spiders come (t 1.2 s, 0 critters)
  FAIL attic: runs in real time and spiders come (t 1.5 s, 1 critters)
  FAIL attic: clearing starts the makeover (playing)
  94 passed, 3 failed
  ```
- **`node review.mjs audit`:** Clean (`0` stray images, exit code `0`).


## Fix 1

### What Changed per Panel (`game/cutscenes/scenes.js`)

- **Shared Hero Helper (`drawHeroBackSilhouette`):** Instantiates and reuses `new S.Hero(0, 0)` from `game/lib/hero.js` at panel scale so every hero appearance matches the game's chibi hero (hood with top seam and drawstrings, teal-lensed goggles on the brow, brass headlamp with warm lens, backpack tank with brass bands and pressure cap, crossed shoulder straps, utility belt, dark cuffed gloves, and vacuum blaster). Supports `mode: 'back'` (three-quarter back view with only a sliver of shadowed cheek) and `mode: 'hood-shadow'` (three-quarter view with the upper face/eyes lost in soft hood-brim shadow grading smoothly into warm shadowed skin on the cheeks and chin—never a black disc).
- **`prologue` Panel 1–3:** Painterly pass on the lawyer's desk planks, wood-grain brush dabs, green blotter, and parchment letter/key (`innerShadow: 0, rim: 0` on large shapes with hand-drawn `wobblyPath` lit edges).
- **`prologue` Panel 4:** Rebuilt as the Front Porch house (`review/current/front-porch/dirty.jpg`) seen from the stone gate at dusk: warm amber/gold/plum horizon band grading up to dusk blue (no night sky or crescent moon), grey-green clapboard siding with horizontal courses, dark louvered shutters (including the slightly crooked inner shutter on the right window), porch roof overhang, porch posts, porch swing on chains on the left, wooden railing on the right, hanging brass-and-glass lantern by the front door, flickering boarded round attic window, and the chibi `S.Hero` standing at the gate from behind.
- **`after-act-1` Panel 1–2:** Painterly pass on the Dining Room plum wallpaper, panelled wainscoting with chair rail, oak dining tabletop planks, cream linen runner, and cream place card (`The card says only: A.`).
- **`after-act-1` Panel 3:** Recomposed so the scene reads unmistakably as one person: a painted window sill (`y = 352`) and drapes separate the room foreground from the dark window glass; the chibi `S.Hero` stands in the lower-right foreground seen from behind (`mode: 'back'`), facing his translucent reflection (`globalAlpha = 0.44`, `mode: 'hood-shadow'`) clipped inside the glass above the sill with his head tilted (`headTilt: -0.18`), gloved hand at his chin, and face in deep hood shadow.
- **`after-act-1` Panel 4:** Painterly pass on the Upstairs Hallway wallpaper, wainscoting planks, wide floorboards with seams, and recessed door panels above the warm crack of light under the door.
- **`after-act-2` Panel 1–2:** Painterly pass on the Kid's Bedroom blue-grey wallpaper, timber wainscoting, warm wood desk planks, and pinned drawing paper (in-panel handwritten quote removed on panel 2 per caption update).
- **`after-act-2` Panel 3:** Replaced generic figure with `S.Hero` (`mode: 'hood-shadow'`) looking down at his own orange sleeve, dark cuffed glove, brass hose collar, and ribbed vacuum hose in the Kid's Bedroom.
- **`after-act-2` Panel 4:** Painterly pass on the upstairs ceiling beams, plaster, trim frame, and individual hatch planks; replaced generic silhouette with `S.Hero` (`mode: 'back'`) looking up at the glowing attic hatch.
- **`after-act-3` Panel 1:** Painterly pass on the dusty attic floorboards, knots, and seams under the brass `A. Ashworth` torch.
- **`after-act-3` Panel 2:** Painterly pass on the angled attic timber rafters, collar beams, and sunlit floorboards; replaced generic silhouette with `S.Hero` (`mode: 'back'`) standing in the morning light beam holding the brass torch.
- **`after-act-3` Panel 3–4:** Painterly pass on the wooden trunk lid planks and brass corner brackets under A.'s house-plan notebook (margin note removed on panel 3) and the dark attic rafters/hatch in panel 4.

### Updated Caption Rows

| Cutscene | Panel | `hand` | Caption (≤ 12 words) | Words | Notes |
| :--- | :---: | :---: | :--- | :---: | :--- |
| **`after-act-1`** | 2 | `false` | `The card says only: A.` | 5 | Updated narrator caption on the Dining Room place card close-up. |
| **`after-act-2`** | 2 | `false` | `An orange suit. A long hose. Spiders on the run.` | 10 | Updated narrator caption on the crayon drawing close-up; in-panel quote removed. |
| **`after-act-3`** | 3 | `false` | `Every room crossed out — except Tommy’s.` | 7 | Narrator typeface (`hand: false`); in-panel margin note removed. |

### Fix 1 Verification & Check Counts

- **`node game/tools/checks.mjs`:** `all checks passed` (**109 / 109** `pass` lines, `0` failures, `0` console errors).
- **`node game/tools/review.mjs audit`:** Clean (`0` stray images, exit code `0`).

## Who did what (final)

- **Agy Argon:** the whole prompt (L1, L2, A1), then fix 1. The fix's first two runs died on `stream idle timeout` without writing anything; the third, editing one panel at a time, finished in 27 min.
- **Opus:**
  - the review;
  - the three caption changes and two in-panel removals (lines that belonged to other rooms' lore items);
  - the fix prompt.
- **`engineer`:** removed the fallback Memories strip from the pause and How-to-play cards, now that the scrapbook carries it (prompt 18 L2).

## Captions for the architect to approve

Every caption is listed in the table above. Only Prologue 3 ("Clean it first. Then you will understand. — A."), After Act 1 panel 4 ("Someone is still keeping a light on.") and After Act 2 panel 4 ("The Helper.") are verbatim `STORY.md`. The rest are short descriptions written from the panel notes. Three were changed by Claude Code in fix 1, because they borrowed lore items' lines:
- "The card says only: A."
- "An orange suit. A long hose. Spiders on the run."
- "Every room crossed out — except Tommy's." (now typewritten)

## Checks

See `review/prompts/17-lore-scrapbook/summary.md` (same tree, same run): checks 126/0, regress identical, audit clean. The flowtest real-time failures also occur at the previous commit.

**Claude Code review:** approved. All sixteen panels now show the game's own hero, with his face kept hidden. Prologue 4 is the porch house at dusk. No panel gives away a lore item before it is found.
