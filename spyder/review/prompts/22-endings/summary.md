# Prompt 22 — The Three Endings and the Credits

Summary of implementation and verification for Prompt 22.

## Who Built What

| Component / Task | Done by |
|---|---|
| Initial ending definitions & blockouts (`game/cutscenes/endings.js`) | Kimi (`k3.1-pro`) |
| Initial credits component (`game/cutscenes/credits.js`) | Kimi (`k3.1-pro`) |
| Cutscene player ending/variant extensions (`game/cutscenes/player.js`) | Kimi (`k3.1-pro`) |
| `drawHeroBackSilhouette` export (`game/cutscenes/scenes.js`) | Kimi (`k3.1-pro`) |
| Progress `seenEndings` defaults & `firstClear` return (`game/lib/progress.js`) | Kimi (`k3.1-pro`) |
| Lock-up card HTML & CSS (`game/index.html`, `game/css/hud.css`) | Kimi (`k3.1-pro`) |
| House map lock ribbon button (`game/lib/house-map.js`) | Kimi (`k3.1-pro`) |
| Scrapbook 13th page & star foundations (`game/lib/scrapbook.js`) | Kimi (`k3.1-pro`) |
| Initial flow & QA routing in `game/main.js` | Kimi (`k3.1-pro`) |
| `S.endings.play` flexible signature & canvas guard (`endings.js`) | Antigravity (Gemini) |
| `sparedSacs` getter on progress (`progress.js`) | Antigravity (Gemini) |
| Post-Wall finale replay trigger for completionists (`main.js`) | Antigravity (Gemini) |
| Lock-up card Escape dismissal to "Not yet" (`main.js`) | Antigravity (Gemini) |
| QA hooks: `__spyder.scrapbook` and `__spyder.dismissCredits` (`main.js`) | Antigravity (Gemini) |
| `goToPage` navigation on `ScrapbookScreen` (`scrapbook.js`) | Antigravity (Gemini) |
| Full test suite addition in `game/tools/checks.mjs` (32 new checks) | Antigravity (Gemini) |
| Test suite executions (`checks.mjs`, `flowtest.mjs`, `regress.mjs`, `audit`) | Antigravity (Gemini) |
| Finished paintings and review sheet | Left for ART (Argon) |

---

## Branch Table as Built

| Branch | Staged Progress / Conditions | Trigger Action | Path Driven | Expected & Verified Outcome |
|---|---|---|---|---|
| **1. Attic First Clear ("Lock up")** | Fresh game / no cutscenes seen | Clear Attic (`step(6)`), dismiss results via "Room map" | Real input (`[data-action="map"]`), skip `after-act-3`, click `[data-action="lock-up"]` | "Lock up for the night?" card appears; clicking "Lock up" plays **The house is clean** (Version A); finishes on Map with front-door ribbon ("Lock up") and `progress.hasSeenEnding('ending-clean') === true`. |
| **2. Attic First Clear ("Not yet")** | Fresh game / no cutscenes seen | Clear Attic (`step(6)`), dismiss results via "Room map" | Real input (`[data-action="map"]`), skip `after-act-3`, click `[data-action="not-yet"]` | Clicking "Not yet" goes directly to Map without playing ending; `seenEndings` does not contain `ending-clean`; front-door ribbon remains visible. |
| **3. Map Ribbon Replay** | After Act 3 seen (`hasSeenCutscene('after-act-3')`) | On house map screen, click `.map-lock-ribbon` | Dispatched button click on front-door ribbon | Replays **The house is clean** (Version A); finishes back on map; secret rooms remain. |
| **4. Post-Wall True Finale** | 12 of 12 lore found, `sparedSacs === true`, Wall cleared | Clear The Wall (`step(6)`), click "Room map" on results | Real input (`[data-action="map"]`) | 1. **The Helper remembers** plays first.<br>2. Straight after, **Let them live** epilogue plays.<br>3. Straight after, **Credits** scroll over clean house map.<br>4. Esc skips to Title card.<br>`seenEndings` stores `ending-helper` and `ending-live`. |
| **5. Post-Wall Fewer Lore** | 11 of 12 lore (< 12), `sparedSacs === false`, Wall cleared | Clear The Wall (`step(6)`), click "Room map" on results | Real input (`[data-action="map"]`) | 1. **The house is clean** (Version B, "Some of it is coming back.") plays.<br>2. Because `sparedSacs === false`, epilogue is skipped.<br>3. Proceeds directly to **Credits**.<br>4. Esc skips to Title card. |
| **6. Post-Wall Spared Null** | 12 of 12 lore found, `sparedSacs === null`, Wall cleared | Clear The Wall (`step(6)`), click "Room map" on results | Real input (`[data-action="map"]`) | 1. **The Helper remembers** plays.<br>2. Because `sparedSacs === null`, epilogue is skipped.<br>3. Proceeds directly to **Credits**.<br>4. Esc skips to Title card. |

---

## The Credits as Built

The credits scroll (`game/cutscenes/credits.js`) runs vertically for 68 s over the live clean house map with warm washes (`plan-dawn`) and two layers of gentle parallax dust motes, accompanied by the Master Bedroom radio waltz playing quietly (`S.radioWaltz.start(audio, { quiet: true })`). It is skippable at any time with `Escape` or the `"Esc — skip"` button.

### Verbatim Credits Content

- **Title:** `SPYDER`
- **Subtitle:** `after the 1983 PC game by Mirror Images Software`
- **Heading 1:** `Painted, built and tested by`
- **Crew:**
  - `Claude Opus`
  - `Claude Sonnet`
  - `Claude Haiku`
  - `Gemini (Antigravity)`
  - `DeepSeek (OpenCode)`
- **Heading 2:** `Directed by`
- **Director:** `Ardhivipala`
- **Dedication (A.'s hand, centered alone, fading last):** `For Agatha, who stayed.`

No names outside project sources were added.

---

## Left for ART

Every [ART] item is currently implemented as a blockout adhering to the palette and specified 2×2 layout / panel size (`900 × 500`), each marked with `// ART: blockout - <item>`:

1. **`drawCleanPanel1Blockout`** (`game/cutscenes/endings.js`): Dawn on the porch; the hero's gloved hand turns the key in the front door, the key on its ribbon.
2. **`drawCleanPanel2Blockout`** (`game/cutscenes/endings.js`): The hero on the porch step, back to us, the street waking up.
3. **`drawCleanPanel3Blockout`** (`game/cutscenes/endings.js`): Close-up: a postcard on the step, A.'s hand: "Welcome home, Tommy."
4. **`drawCleanPanel4ABlockout`** (`game/cutscenes/endings.js`): Version A: the hero looks at the postcard, head tilted, puzzled; the house behind him with one light still on in the attic.
5. **`drawCleanPanel4BBlockout`** (`game/cutscenes/endings.js`): Version B (after The Wall): the same, but the attic window is dark and every other window glows.
6. **`drawHelperPanel1Blockout`** (`game/cutscenes/endings.js`): The scrapbook's last page, open: the boy's crayon drawing of the Helper.
7. **`drawHelperPanel2Blockout`** (`game/cutscenes/endings.js`): A photo slides in beside it: the hero in his orange suit, hood down for the first time, a gentle tired man about forty, kind face, grey at the temples.
8. **`drawHelperPanel3Blockout`** (`game/cutscenes/endings.js`): The hero in the dark hall, lips pursed: the two-note whistle (audio).
9. **`drawHelperPanel4Blockout`** (`game/cutscenes/endings.js`): The house from the gate at dawn, every window lit at once; hand note: "Thank you for staying, Aggie."
10. **`drawLivePanel1Blockout`** (`game/cutscenes/endings.js`): Thomas carries a biscuit tin across the garden, three ribboned sacs inside (lid open a crack).
11. **`drawLivePanel2Blockout`** (`game/cutscenes/endings.js`): He sets them in the hedge at the end of the garden.
12. **`drawLivePanel3Blockout`** (`game/cutscenes/endings.js`): Spring: the hedge shining with dew-hung webs in morning light; the house behind, its windows clean.
13. **`drawLivePanel4Blockout`** (`game/cutscenes/endings.js`): A.'s last note, pinned on the tin's lid, her hand: "They only wanted somewhere warm. So did I."
14. **`drawScrapbookPageArt`** (`game/cutscenes/endings.js`): Scrapbook Helper page mounts (crayon drawing on left, small portrait on right).
15. **`drawCreditsBackdropBlockout`** (`game/cutscenes/credits.js`): Radial dawn/amber washes and two-layer parallax dust motes.
16. Helper blockout primitives (`endings.js`): `biscuitTin`, `crayonHelper`, `house`, `hero`, `background`.

---

## Captions & Text Verification

All captions from T1 and credits text from L3 were verified against `STORY.md` and prompt 22. Zero discrepancies; no extra lines needed to differ. All captions strictly ≤ 12 words.

| Cutscene | Panel | `hand` | Exact Binding Caption | Word Count |
|---|:---:|:---:|---|:---:|
| **The house is clean** | 1 | `false` | Every room. Every corner. | 4 |
| | 2 | `false` | Dawn on Ashworth Lane. | 4 |
| | 3 | `true` | Welcome home, Tommy. | 3 |
| | 4 (A) | `false` | He doesn't understand it. Not yet. | 6 |
| | 4 (B) | `false` | Some of it is coming back. | 6 |
| **The Helper remembers** | 1 | `false` | The last page was empty. | 5 |
| | 2 | `false` | Thomas Ashworth. The Helper. | 4 |
| | 3 | `false` | Two notes. She taught him those. | 6 |
| | 4 | `true` | Thank you for staying, Aggie. | 5 |
| **Let them live** | 1 | `false` | Three, asleep. A biscuit tin. | 5 |
| | 2 | `false` | Somewhere warm. Outside. | 3 |
| | 3 | `false` | Webs in the hedge. None in the house. | 7 |
| | 4 | `true` | They only wanted somewhere warm. So did I. | 8 |

---

## Verification & Check Counts

1. **`node game/tools/checks.mjs`:**
   - **224 / 224 checks passed** (0 failures, 0 console errors).
   - Includes 32 dedicated Prompt 22 checks covering QA hooks (`setStory`, `endingPanel`, `creditsAt`), real paths for all L1 branches (Attic lock-up card both buttons, map ribbon replay, The Wall 12 lore vs fewer, `sparedSacs` true/false/null, credits, title card), scrapbook 13th double page ("The Helper") and star, Memories page ending replays, and `seenEndings` progress sanitization.

2. **`node game/tools/flowtest.mjs`:**
   - **125 / 125 checks passed** (0 failures, 0 console errors).
   - Covers complete playthrough across all 15 rooms under normal storage and storage-blocked environments.

3. **`node game/tools/regress.mjs`:**
   - **Identical canvas output across all test states**:
     - `dirty`: 0 px differ, max 0
     - `action`: 0 px differ, max 0
     - `makeover`: 0 px differ, max 0
     - `clean`: 0 px differ, max 0
     - `results`: 0 px differ, max 0 (canvas)
   - `REGRESSION: canvas identical to the reference in every state`.

4. **`node game/tools/review.mjs audit`:**
   - Clean (exit code 0, no stray images).


---

## Argon art pass

### What Was Painted

All `[ART]` items for Prompt 22 (`A1` and the look of `L3`) are implemented in a new standalone IIFE module [`game/cutscenes/endings-art.js`](../../../game/cutscenes/endings-art.js) (loaded in [`game/index.html`](../../../game/index.html) immediately before `cutscenes/endings.js`), exporting `Spyder.endingArt`:

- **The house is clean (`clean1`, `clean2`, `clean3`, `clean4A`, `clean4B`):**
  - `clean1`: Dawn on the porch — dark moss paneled front door, cream trim, brass escutcheon, beveled slate mailbox `17` (matching `front-porch/clean.jpg`), and gloved orange sleeve turning the brass key with its `NO. 17` cream ribbon tag.
  - `clean2`: Hero stepping out onto the front porch in back silhouette (`S.cutsceneArt.drawHeroBackSilhouette`), hanging fern basket, white porch posts, and Ashworth Lane cottages waking under a layered rose-amber dawn sky.
  - `clean3`: Overhead close-up of the woven `WELCOME` coir mat and warm floorboards with the cream postcard stamped `17 Ashworth Lane` and written in A.'s plum ink (`"Welcome home, Tommy."`).
  - `clean4A` & `clean4B`: Bookend wide view of Ashworth House from the open gate (matching Prologue Panel 4's silhouette and round attic window, with boards removed and four sash windows + porch transom added), hero in 3/4 back view hood up holding the postcard. Version A lights only the round attic window; Version B darkens the attic window while warming every other upstairs and porch window plus the hanging porch lantern.
- **The Helper remembers (`helper1`, `helper2`, `helper3`, `helper4`):**
  - `helper1`: Open scrapbook spread on the walnut table with gloved hands at the lower corners — boy's crayon `"THE HELPER!"` drawing left, four empty dark-walnut photo corners waiting on the right page.
  - `helper2`: Close-up across the scrapbook gutter — the vintage photograph of **Thomas Ashworth** nestled cleanly into the four photo corners beside the boy's crayon page.
  - `helper3`: Dark upstairs hallway with wainscot paneling, ajar warm bedroom doorway reaching to the floor with paneled door leaf and brass knob, slanted amber shaft and floating dust motes, and Thomas standing hood-down with half-lidded nostalgic eyes and softly pursed lips whistling the two notes (animated warm breath glow and delicate shimmer arcs).
  - `helper4`: Bookend Ashworth House from the open wrought-iron gate at rose-gold dawn — flanking trees in soft dawn foliage, **every window lit at once** (attic, upstairs, porch, transom, lantern), and chibi Thomas walking up the flagstone path.
- **Let them live (`live1`, `live2`, `live3`, `live4`):**
  - `live1`: Spring green-gold morning beside the east brick wall and glass greenhouse lean-to (matching `greenhouse/clean.jpg`) — Thomas carrying a dented dark-green/gold tartan biscuit tin with its lid propped open a crack, revealing all three pale spun-silk egg sacs tied with faded crimson ribbons and cream tags asleep inside.
  - `live2`: Thomas kneeling right beside a sheltered mossy hedge hollow in front of the wooden garden fence, gently setting the tartan biscuit tin into the leaves with naturally bent chibi arms.
  - `live3`: Clean Ashworth House in crisp spring daylight with clear blue-sky window reflections and dew-hung orb webs shining in the foreground garden hedges — none on the house.
  - `live4`: Close-up of the dented tartan biscuit tin lid resting on spring moss, surrounded by curved botanical leaves and small daisies, with A.'s folded cream note pinned under a brass pin (`"They only wanted somewhere warm. So did I."`).
- **Scrapbook page 13 mounts (`scrapbookPortrait`, `scrapbookDrawing`):** Reuses the exact `drawCrayonHelperArtwork` (left page) and `paintThomasPhotoPrint` (right page) art so Scrapbook page 13 matches `helper1` and `helper2` seamlessly.
- **Credits backdrop (`creditsBackdrop`):** Cached full-frame `1920 × 1080` warm dawn wash, soft amber corner vignettes, subtle centered vertical reading scrim over the live clean house map (zero per-frame canvas blur), and two-layer parallax golden dust motes.
- **Minimal hook wiring:** Only the 13 `panel(...)` lines and 2 `drawScrapbookPageArt` branches in `game/cutscenes/endings.js`, plus the single backdrop call in `game/cutscenes/credits.js`, were wired with `S.endingArt?.<fn> || <blockout>` fallbacks. All original blockout functions, logic, captions, timing, IDs, progress, and checks remain completely untouched.

### How the Face Rule Is Kept

- **Hidden before the reveal (`clean1`–`clean4B`, `helper1`):** The hero's face never appears anywhere in **The house is clean** (A or B) or in `helper1`. Only gloved cuffs/hands (`clean1`, `helper1`) or hooded back/3/4-back silhouettes (`clean2`, `clean4A`, `clean4B`, via `S.cutsceneArt.drawHeroBackSilhouette`) are drawn.
- **Revealed for the first time in `helper2`:** Thomas Ashworth's face appears for the very first time inside the vintage photograph sliding into the scrapbook's last page (`helper2`), and carries consistently through `helper3`, `helper4`, `live1`, `live2`, and `scrapbookPortrait`.
- **Chibi proportions & characterization:** `drawThomasChibi` uses the exact proportions of `S.Hero` (large round head `r = 33` over sturdy compact torso) with his orange hood bunched down around the collar, goggles resting against his neck, dark brown hair feathered with silver-grey at the temples, gentle eye creases, and a warm, tired ~40-year-old expression.

### Critique Rounds & Refinements

Rendered and inspected full-resolution captures and 1:1 face/prop close-ups in `.scratch/22-art/` against `reference/screens/` and Prompt 18's approved sheet (`review/prompts/18-cutscenes/sheet.jpg`), then emptied `.scratch/22-art/` cleanly:

- **Round 1 → Round 2:**
  1. Replaced stretchy straight kneeling arms in `live2` with naturally proportioned two-segment bent chibi arms (`drawBentThomasArm`) and moved Thomas closer to the hedge hollow.
  2. Added rounded orange jumpsuit shoulders and upper sleeves to `drawThomasChibi` bust views (`helper2`, `helper3`, `scrapbookPortrait`).
  3. Smoothed Thomas's hair crown from a coarse polygon to an 18-point organic curved dome with feathered silver-grey temple streaks.
  4. Softened `helper3`'s expression from startled/wide-eyed to tender half-lidded nostalgic eyes with softly pursed whistle lips; extended the ajar hallway doorway down to the floor with a paneled door leaf and brass knob.
  5. Replaced geometric ellipse clouds and oval bushes/trees with soft multi-puff feathered cloud banks (`drawCloudBank`) and organic foliage clusters (`drawFoliageCluster`).
  6. Enriched `clean1` (beveled mailbox lid, gloved thumb over key bow), `clean2` (Ashworth Lane cottages, hanging fern basket, neighborhood trees), `clean4A/B` (flagstones and wrought-iron gate rail), `helper1`/`helper2`/`scrapbookDrawing` (happy U-smile and crayon sun on the boy's Helper), `live1` (brick mortar courses, greenhouse interior, higher ribboned sacs), and `live4` (curved botanical leaves with veins and extra caption clearance).
  7. Replaced the sharp diagonal credits light beam with a smooth centered vertical reading scrim and framed the review sheet credits shot at `t = 18` so the title, subtitle, heading, and crew credits read clearly over the clean house map.
- **Round 2 → Final Polish (`review/prompts/22-endings/sheet.jpg`):**
  1. Smoothed `drawFoliageCluster` from randomized cusp lobes to 44-point continuous multi-harmonic curves (`wobble: 1.0`), eliminating spiky outer edges on hedges and trees across `clean2`, `clean4A/B`, `helper4`, `live1`, `live2`, and `live3`.
  2. Extended the wooden garden fence in `live2` down to the grass line (`h = 266`, planks to `y = 342`), removing the pale sky band below the left hedge, and deepened the far-arm shade for clearer depth separation.
  3. Removed the distracting flat bare-hand stub on the right margin of `helper2` so Thomas's mounted photograph sits cleanly within its four walnut photo corners.
  4. Shifted the greenhouse sunflower in `live1` cleanly to the left of Thomas's head to eliminate a silhouette tangent behind his crown.

### Verification & Check Counts (Post Art Pass)

- **`node game/tools/checks.mjs`:** **224 / 224 checks passed** (`all checks passed`, 0 failures, 0 console errors).
- **`node game/tools/regress.mjs`:** **0 px differ, max 0** on canvas across all 5 states (`dirty`, `action`, `makeover`, `clean`, `results`), `no page errors`, `REGRESSION: canvas identical to the reference in every state`.
- **`node game/tools/review.mjs audit`:** Clean (exit code 0, no output, no stray images).
- **`review/prompts/22-endings/sheet.jpg`:** Built via `makeSheet('22-endings', …)` with all 6 required cells (`The house is clean (A)`, `Clean B · Panel 4`, `The Helper remembers`, `Let them live`, `Scrapbook p.13 · The Helper`, `Credits over clean house map`) and visually verified.
- *(Per prompt instructions, `flowtest.mjs` was not run during this art pass.)*


**Claude Code review:** approved (2026-12-01).

- [LOGIC]+[TEXT]: Kimi (`k3.1-pro`, trial) built most of it, but its CLI died twice ("Prompt turn ended with reason: failed", after 9 s and after 21 min) with no summary or checks; **Agy Flash** finished it (34.5 min): 32 prompt-22 checks driving every branch through real input. [ART]: **Gemini 4 Neon (XHigh)** (35.5 min), chosen by the owner because `gemini-4-argon-high` no longer exists in Agy (the section above is headed "Argon art pass" by the template; it was Neon). Reviewed by Opus.
- **Kimi vs Flash: worse** — the code it left was sound and Flash kept most of it, but the runner failed twice and never reported.
- Flash's one addition, kept by Opus: the Helper ending also plays on a later Wall clear if it was never seen and all 12 lore are now found (otherwise a player who missed one item at the first clear can never reach the completionist ending).
- Face rule kept: hidden through every "The house is clean" panel and `helper1`; shown from `helper2`, grey at the temples, tired eyes in `helper3`, the hero's own chibi proportions.
- Final (Windows node): `checks.mjs` 224 pass; `flowtest.mjs` 125 pass (one earlier 124/1, the known "after reload: stamps" timing flake, passed alone); `regress.mjs` canvas identical; audit clean.
- **For the architect:** the house number "17" and "17 Ashworth Lane" (door, key tag, postcard) and the crayon label "THE HELPER!" are Neon's, not in `STORY.md`. The binding credits omit Codex and Kimi (built as written). The completionist replay rule above.
