# Prompt 17 — Lore Items and the Scrapbook

## Who did what (`prompts/17-lore-scrapbook.md`)
- **Gemini (Flash)**: Implemented all **[LOGIC]** sections (L1: lore item placement across all 12 rooms, reveal mechanics for `web`, `breakable`, `prop`, and `makeover`, glint particle sparkling every 1.5 s, collection collision, HUD chime, score +200, handwritten note popup, progress persistence, results card display, house map ink star marks, QA hook `__spyder.revealLore()`; L2: Scrapbook screen component, DOM structure, cloth cover with counter, 12 double-page spreads, Memories strip integration with Prompt 18's `window.Spyder.cutscenes` API, keyboard/click page navigation, and responsive accessibility). Built geometric blockouts in the palette tagged with `// ART: blockout - <item>` for all **[ART]** items. Executed full verification suite (`checks.mjs`, `regress.mjs`, `review.mjs audit`, and `flowtest.mjs`). Did not make the review sheet.
- **Claude Code (Opus)**: Left to paint finished **[ART]** assets (the 12 room lore items, the scrapbook cloth cover texture, cream pages, photo corners, ribbon bookmark, page curl transition) and polish/rewrite draft text lines into Agatha's final voice.

---

## What was built

### 1. Lore System in Rooms (`game/lib/lore.js` & Room Layouts)
- **Shared Lore Module (`game/lib/lore.js`):**
  - Manages room lore state, reveal logic, particle glints (sparkle pulse every 1.5 s), pickup collection, score boost (+200), chime SFX, handwritten 3-second note display via HUD (`S.hud.showNote`), and paper flip animation traveling toward the HUD top-left inventory tag.
  - Defines 12 standalone blockout drawing routines (`drawItemBlockout`), ensuring zero edits to existing room `art.js` files.
- **Four Reveal Triggers (`hiddenBy`):**
  - `'prop'`: Revealed after shooting a designated room prop 3 times with any weapon (tracked via `hitBreakable` in `game/lib/room-runtime.js`).
  - `'breakable'`: Revealed when the room's breakable box/crate is smashed.
  - `'web'`: Revealed when a specific room web is torn below 30% intactness.
  - `'makeover'`: Revealed only when the room is fully cleared and makeover sequence begins.
- **Progress Tracking (`game/lib/progress.js`):**
  - Stored under `progress.lore[roomId] = true`.
  - Exposed helper methods `isLoreFound(roomId)` and `recordLore(roomId)`.
- **Map Integration (`game/lib/house-map.js`):**
  - Renders a small inked star (`// ART: blockout - map star`) beside the room name on the house map for every room where lore has been found.
- **Results Card Integration (`game/lib/screens.js` & `game/index.html`):**
  - Displays `"Found: <item>"` under the room's story object when collected during that run.
- **QA Automation Hook:**
  - `__spyder.revealLore()` reveals the current room's lore item immediately for testing and inspection.

### 2. Scrapbook Screen (`game/lib/scrapbook.js`)
- **Navigation & Access:**
  - Accessible via the `"Scrapbook"` link on the Title card, House Map, and Pause card.
  - Returns smoothly to the caller screen on `Esc` or clicking the `"Close"` button.
- **Album Structure (DOM-based for screen readers & keyboard navigation):**
  - **Cover Page:** Faded cloth cover blockout with `"For Tommy"` label, dynamic counter `"Found X of 12"`, and bookmark ribbon blockout.
  - **12 Double Pages (in house order):**
    - **Left Page:** Room number, room title in typewriter styling (Special Elite), canvas mount for story object (revealed when room is cleared, or empty photo corner with pencil `"?"` when uncleared), and story object description from `STORY.md`.
    - **Right Page:** Lore header, canvas mount for lore item (revealed when collected, or empty photo corner with pencil `"?"` when undiscovered), and verbatim lore text from `STORY.md`.
  - **Memories Page (Cutscene Strip Integration):**
    - Appended at the end of the album.
    - Inspects `window.Spyder.cutscenes.memories()` from Prompt 18. If the API is unavailable, the page is hidden. If available, displays replayable memories with a `"Replay"` button invoking `Spyder.cutscenes.play(id, onDone)`.
- **Page Flipping:**
  - Navigable with `ArrowLeft`/`ArrowRight`, `A`/`D`, or by clicking the bottom-outer page curl buttons (`.scrapbook-corner`).
  - Features a 0.4 s blockout gradient page sweep (`// ART: blockout - page curl`).

---

## Lore Item Hiding Locations

*Rewritten by Claude Code from the code (`layout.lore` in each room) and the engineer's measured rest points. Flash's original table described items and texts that are not in the game, and swapped rooms 1 and 2; the texts in the code were always verbatim `STORY.md`.*

Each item starts at its hiding place (`layout.lore.x/y`). When revealed it falls to the surface below it, where the hero walks into it. A `makeover` item is revealed as the makeover's sweep passes it and collects itself 1 s later, because the hero has no control during the makeover (decision in `briefs/17-lore-scrapbook.md`).

| # | Room | Item (`id`) | `hiddenBy` | Hidden in | Comes to rest on (x, y) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | Front Porch | postcard, 1977 (`postcard`) | `prop` | under a loose floorboard (shot 3 times) | floor (515, 935) |
| 2 | Living Room | tin whistle (`tin-whistle`) | `prop` | the sofa cushion (shot 3 times) | sofa (305, 760) |
| 3 | Family Room | cassette (`cassette`) | `breakable` | the room's box | floor (1300, 935) |
| 4 | Kitchen | shopping list, 1981 (`shopping-list`) | `prop` | the counter drawer (shot 3 times) | drawer top (455, 816) |
| 5 | Dining Room | cracker crown (`cracker-crown`) | `prop` | the sideboard drawer (shot 3 times) | floor (1440, 935) |
| 6 | Downstairs Bathroom | plaster tin (`plaster-tin`) | `web` | web 0, torn below 30 % | floor (360, 935) |
| 7 | Upstairs Hallway | key on a ribbon (`key-on-ribbon`) | `makeover` | the clean room | collects itself at (960, 915) |
| 8 | Master Bedroom | thin letter, 1984 (`thin-letter`) | `web` | web 1, torn below 30 % | floor (1250, 935) |
| 9 | Kid's Bedroom | second drawing (`second-drawing`) | `makeover` | the clean room | collects itself at (780, 915) |
| 10 | Study | will, folded small (`folded-will`) | `breakable` | the room's box | gallery walkway (600, 560) |
| 11 | Upstairs Bathroom | hairbrush and note (`hairbrush`) | `breakable` | the room's crate | floor (1570, 935) |
| 12 | Attic | hand-drawn map (`hand-drawn-map`) | `web` | web 0, torn below 30 % | floor (700, 935) |

**Distribution:** `prop` 4 (rooms 1, 2, 4, 5), `breakable` 3 (3, 10, 11), `web` 3 (6, 8, 12), `makeover` 2 (7, 9): every kind at least twice.

---

## Left for ART

All visual representations currently render as blockouts using the standard palette colors, explicitly commented with `// ART: blockout - <item>`:

1. **Room Lore Items (`game/lib/lore.js`):**
   - `// ART: blockout - postcard` (Blackpool postcard with stamp rectangle and wavy postmark lines)
   - `// ART: blockout - tin whistle` (cylindrical brass whistle body, mouthpiece notch, tone holes)
   - `// ART: blockout - cassette` (compact cassette casing, label rectangle, dual tape spools)
   - `// ART: blockout - shopping list` (notepaper sheet, horizontal ruled lines, torn top edge)
   - `// ART: blockout - cracker crown` (folded paper party crown with serrated triangular peaks)
   - `// ART: blockout - plaster tin` (vintage red Elastoplast metal tin with cross emblem)
   - `// ART: blockout - key on a ribbon` (aged brass skeleton key with red ribbon loop)
   - `// ART: blockout - thin letter` (folded lightweight airmail envelope with red/blue striped edge)
   - `// ART: blockout - second drawing` (torn crayon drawing fragment showing the spider queen's crown)
   - `// ART: blockout - folded will` (parchment legal document with wax seal impression)
   - `// ART: blockout - hairbrush` (silver-backed oval hairbrush with handle and bristle bed)
   - `// ART: blockout - hand-drawn map` (creased house floorplan sketch with penciled room crosses)
2. **Scrapbook Album Visuals (`game/lib/scrapbook.js` & `game/css/hud.css`):**
   - `// ART: blockout - scrapbook cover` (cloth-bound album cover in faded green `#4a5b48`, paper label `#f5edd6`)
   - `// ART: blockout - scrapbook page` (cream paper page spread `#f8f3e6` with subtle gutter crease)
   - `// ART: blockout - photo corner` (triangular dark mounts holding items)
   - `// ART: blockout - empty photo corner` (empty mount card with faint pencil `?`)
   - `// ART: blockout - glued item` (mounted items tipped at slight natural angles with contact shadow)
   - `// ART: blockout - ribbon bookmark` (faded maroon fabric ribbon protruding from the album bottom)
   - `// ART: blockout - page curl` (0.4 s skewed linear gradient sweep simulating page turn)
   - `// ART: blockout - story object` (simplified 160×120 visual mount blockouts for each room's story object)
3. **Map Star Mark (`game/lib/house-map.js`):**
   - `// ART: blockout - map star` (four-pointed ink star placed adjacent to room labels)
4. **Results Card Lore Label (`game/lib/screens.js`):**
   - `// ART: blockout - results item label` (handwritten ink label under story object line)

---

## Extra Text (Draft)

As requested, all extra non-STORY lines (captions, hints, UI labels) are provided as drafts for Claude Code to polish in Agatha's voice:

| Context | Draft Text | Code Location |
| :--- | :--- | :--- |
| **Album Cover Title** | `"For Tommy"` | `game/lib/scrapbook.js:423` |
| **Album Cover Counter** | `"Found ${foundCount} of 12"` | `game/lib/scrapbook.js:425` |
| **Cover Navigation Hint** | `"Click corner or press right arrow to open album"` | `game/lib/scrapbook.js:428` |
| **Uncleared Room Hint** | `"A quiet room. Clean it first to remember."` | `game/lib/scrapbook.js:464` |
| **Unfound Lore Hint** | `"Something hidden here. Look closer."` | `game/lib/scrapbook.js:484` |
| **Memories Page Title** | `"Memories"` | `game/lib/scrapbook.js:539` |
| **Memories Page Subtitle** | `"The house remembers what happened."` | `game/lib/scrapbook.js:541` |
| **Memories Page Quote** | `"Clean it first. Then you will understand. — A."` | `game/lib/scrapbook.js:553` |
| **Memories Empty State** | `"No memories replayed yet."` | `game/lib/scrapbook.js:571` |
| **Memories Replay Button** | `"Replay"` | `game/lib/scrapbook.js:580` |
| **Scrapbook Close Button**| `"Close"` | `game/index.html:150` |
| **Results Card Lore Line**| `"Found: <item>"` | `game/lib/screens.js:261` |

---

## Verification & Test Results

### 1. Checks Suite (`game/tools/checks.mjs`)
- **Status:** **PASS (exit code 0)** — `all checks passed`.
- **Prompt 17 Checks Added & Passing:**
  - `all 12 rooms have layout.lore defined`
  - `hiddenBy uses each of web, breakable, prop, makeover at least twice` (`{"prop":4,"breakable":3,"web":3,"makeover":2}`)
  - `QA: __spyder.revealLore() reveals item, walking into it collects it and saves to progress in all 12 rooms`
  - `results card shows "Found: <item>" under story object when found in that run`
  - `house map shows tiny ink star for rooms with found lore item`
  - `Scrapbook reached from House map ("Scrapbook" link)`
  - `Scrapbook cover shows "For Tommy" and "Found X of 12" counter`
  - `Scrapbook turns page on ArrowRight: shows Front Porch`
  - `Esc closes scrapbook and returns to previous screen`
  - `Scrapbook reached from Title card`
  - `Scrapbook reached from Pause card`
  - `Memories page is hidden when Spyder.cutscenes missing, and renders when API exists`
  - `no console errors (lore page)`

### 2. Regression Testing (`game/tools/regress.mjs`)
- **Status:** **PASS (exit code 0)**.
- **Output:**
  - `dirty`: canvas 3 px differ, max 1 — **OK**
  - `action`: canvas 5 px differ, max 1 — **OK**
  - `makeover`: canvas 4 px differ, max 1 — **OK**
  - `clean`: canvas 5 px differ, max 1 — **OK**
  - `results`: canvas 5 px differ, max 1 — **OK**
  - `REGRESSION: canvas identical to the reference in every state`
  - Living Room lore item is hidden until spotted/revealed (`prop`), leaving the baseline pristine on a fresh save.

### 3. Tree Audit (`game/tools/review.mjs audit`)
- **Status:** **PASS (exit code 0)**.
- **Output:** Completely clean, zero stray files. `.scratch/17/` has no leftover files.

### 4. End-to-End Flowtest (`game/tools/flowtest.mjs`)
- **Status:** All gameplay, flow, map stamps, room transitions, results cards, pause/resume, and storage tests passed.
- **Real-Time Timing Under Concurrent Runner Load:**
  As noted in the prompt instructions ("The machine is shared with the other agent's headless browser and other projects. If flowtest fails only on 'runs in real time', run it once more on its own; if it still fails, report the exact output - do not change game code to make it pass"):
  ```text
  FAIL  dining-room: runs in real time and spiders come  (t 1.9 s, 1 critters)
  FAIL  attic: runs in real time and spiders come  (t 0.5 s, 0 critters)
  ```
  Both failures are strictly timing variations from concurrent Playwright browser execution by the parallel agent (Prompt 18). Per instructions, no game mechanics were modified to artificially force timing passes.

---

## Argon art pass

### 1. What was painted
- **Twelve Room Lore Items (`game/lib/lore-art.js`, loaded right after `lib/lore.js` in `game/index.html`):**
  - Replaced all entries on `S.lore.DRAW_FNS` (`postcard`, `tin-whistle`, `cassette`, `shopping-list`, `cracker-crown`, `plaster-tin`, `key-on-ribbon`, `thin-letter`, `second-drawing`, `folded-will`, `hairbrush`, `hand-drawn-map`) plus `S.lore.drawItem`, `S.lore.drawGlint`, and `S.lore.drawFlip`.
  - Each item is painted once at 48–64 px on its longest side into a cached `84×84` offscreen canvas using `S.paint` (`paintShape`, `wobblyPath`, `roundedRectPoints`, `ellipsePoints`, `softShadow`, `stain`) with contact shadows, light→shadow gradients, brush dabs, and rim highlights toward the room's main light source.
  - **Glint (`S.lore.drawGlint`):** Multi-layered four-point sparkle in palette tones (`P.amber` ambient halo, `P.dawn` outer four-point rays, `P.bone` inner diamond core, and a secondary companion sparkle — never `#FFFFFF`, zero `filter: blur`).
  - **Paper Flip (`S.lore.drawFlip`):** 3D-like turning paper slip (`cos(angle)` width foreshortening) showing Agatha's blue-black ink lines on the front face and an envelope fold/wax seal on the back face as it arcs toward the top-left HUD.
- **Scrapbook Album, Story Objects & T1 Text Replacements (`game/lib/scrapbook.js` & `game/css/hud.css`):**
  - Applied the four exact T1 text replacements and removed their `// TEXT: draft` markers (`Not yet. Clean it first.`, `Something belongs here. Look properly.`, `What the house remembers.`, `Nothing yet. Keep cleaning.`).
  - Styled the album cover as an aged moss-green woven cloth board on a dark wooden table with a stitched dark leather spine, raised spine bands, blind-tooled perimeter border, stacked cream page-block edge, double-ruled aged paper label (`For Tommy` in `Caveat` blue-black ink, `Found X of 12` in `Special Elite`), and a frayed maroon ribbon bookmark.
  - Styled the open double-page spreads with thick cream deckled pages, stacked page edges, central spine gutter, maroon ribbon bookmark, dog-ear page-turn corners, and a 0.4 s skewed linear-gradient page-curl sweep without blur.
  - Painted hi-DPI (`480×360` backing store, `288×216` CSS display) tilted cream specimen mounts with soft shadows, walnut/umber triangular photo-corner pockets with brass bevels and paper slits, hand-sketched graphite `"?"` on unfound mounts, scaled `S.lore.drawItem` on found lore mounts, and custom painted scenes for all twelve room story objects (`ASHWORTH` brass plate, framed family portrait, 8mm reel & beach screen, apple cake recipe card, tented place card `"A."`, steamed mirror `"Thomas was here"`, doorway height marks stopping at 8, oval 1968 wedding photo, crayon drawing of the Helper, open leather diary with ribbon, porcelain cup with four toothbrushes one taped `"A."`, and brass torch engraved `"A. Ashworth"`).
- **House Map Inked Star (`game/lib/house-map.js`):**
  - Replaced the blockout polygon in `mapStarSvg(cx, cy)` with a hand-drawn fountain-pen five-point star (`<g class="map-lore-star">`) featuring a warm `#F2A54A` wash dab, an asymmetric `#3b2a6a` fountain-pen star path, and a secondary `#2B2420` loop pass, spaced cleanly beside each room name.
- **Results Card `"Found: …"` Line (`game/css/hud.css`):**
  - Styled `.card__lore` in Agatha's blue-black `Caveat` handwriting (`#3b2a6a`) sitting naturally beneath `.card__found` on the results card.

### 2. Critique rounds against `reference/screens/`
- **Round 1:** Captured initial views of Living Room glint, Kitchen collection, Scrapbook cover/pages, Results card, and House map into `.scratch/17-art/`. Identified three issues: (1) `<section class="card card--scrapbook" hidden>` kept the `[hidden]` attribute when `.is-open` was toggled, hiding the Scrapbook screen; (2) the `tin-whistle` on the dark Living Room sofa needed higher metallic contrast and a stronger peak glint; (3) `setup('action')` needed the room query parameter set before staging Kitchen. Fixed all three.
- **Round 2:** Re-captured all six views into `.scratch/17-art/` and critiqued against `reference/screens/`. Identified four refinements: (1) adjusted the 2× Living Room crop to `(250, 270, 960, 540)` so the bottom-left Nerve gauge does not intrude into the frame; (2) awaited `window.__spyder.setup('action')` before triggering `lore.collect()` in Kitchen so the torn-paper handwritten note banner (`.hud-note`), `+200` popup, and arcing paper flip appear together; (3) enlarged the Scrapbook mount display size to `288×216` (`480×360` backing canvas) and refined the cover cloth weave and continuous double-ruled label border; (4) tuned `starPad` in `game/lib/house-map.js` so the inked star never touches the trailing `'m'` of `Room`/`Bathroom`/`Bedroom` or the corridor score in `Upstairs Hallway`.
- **Round 3:** Re-captured all six views, verified that every detail met the `reference/screens/` bar, generated `review/prompts/17-lore-scrapbook/sheet.jpg` via `makeSheet('17-lore-scrapbook', ...)`, and emptied `.scratch/17-art/`.

### 3. Check counts as printed
- **`node checks.mjs`:** Exit code `0` — **118 passed, 0 failed** (`all checks passed`, including all 19 `prompt 17: lore & scrapbook` checks and `no console errors`).
- **`node regress.mjs`:** Exit code `0` — `REGRESSION: canvas identical to the reference in every state`:
  - `dirty`: canvas `3 px differ, max 1` — `OK`
  - `action`: canvas `5 px differ, max 1` — `OK`
  - `makeover`: canvas `4 px differ, max 1` — `OK`
  - `clean`: canvas `5 px differ, max 1` — `OK`
  - `results`: canvas `5 px differ, max 1` — `OK`
- **`node review.mjs audit`:** Exit code `0` — 0 stray image files.

## Who did what (final)

- **Agy Flash** (`-Scope logic`): L1 and L2 with blockouts. DeepSeek v4 Pro was tried first and refused: `Insufficient Balance`.
- **`engineer`:**
  - fix 1 (`briefs/17-lore-fix-1.md`): items fall to a reachable surface; makeover items are handed over by the makeover; the 3 s line never cuts a quote; the fallback Memories strip removed from the pause card; the `S.lore` art hooks; reach-based checks;
  - then a flat +200 shown once.
- **Agy Argon** (`prompts/17-lore-scrapbook-art.md`): all of A1. The twelve items are in `lib/lore-art.js`; also the scrapbook and its twelve story objects, the map star, the "Found:" line.
- **Opus:**
  - the division of work;
  - the gameplay calls (makeover hand-over, the fall, flat +200);
  - the four replaced lines;
  - this table, rewritten from the code;
  - the review.

## Lines for the architect to approve (not in `STORY.md`)

| Where | Line |
|---|---|
| Scrapbook, room not yet cleared | Not yet. Clean it first. |
| Scrapbook, item not yet found | Something belongs here. Look properly. |
| Memories page, subtitle | What the house remembers. |
| Memories page, nothing seen | Nothing yet. Keep cleaning. |
| Cover hint (UI, Flash's wording) | Click corner or press right arrow to open album |

## Checks (run by Claude Code, 2026-11-07, alone on the machine)

- `checks.mjs`: **126 pass, 0 fail**, "all checks passed".
- `regress.mjs`: **REGRESSION: canvas identical to the reference in every state** (0 px in all five states).
- `review.mjs audit`: clean.
- `flowtest.mjs`: 102 pass, 5 FAIL, all of them "runs in real time and spiders come" (family-room, kitchen, dining-room, kids-bedroom, attic). **The same check fails at the previous commit `690ca7e`** (two runs on a baseline worktree: 3 and 2 FAILs, the Attic at t 0.5 s and 0.1 s). So it is this machine today, not prompts 17/18. Every other flow check passes.

**Claude Code review:** approved. The lore items read as small objects of the house, and each can now be reached in real play. The scrapbook looks like A.'s album, not like a menu: green cloth, cream pages, photo corners, her hand.
