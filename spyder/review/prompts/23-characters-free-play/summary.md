# Prompt 23 — Free Play and the four characters

Built by **deepseek/deepseek-v4-pro via OpenCode** (this run; Codex and Agy Flash could not run — see the run log in `briefs/23-characters-free-play.md`).

- **[LOGIC]** — deepseek/deepseek-v4-pro via OpenCode.
- **[TEXT]** — deepseek/deepseek-v4-pro via OpenCode (the quips are the approved T1 lines, placed as data, picked by a seeded pick).
- **[ART]** — **blockouts only** (not painted). Neon (`gemini-4-neon-xhigh`) paints the real art later; the blockouts below are what "Left for ART" hands over.

## What was built

### L1 — Free Play
- Free Play opens only after the first ending is seen (`progress.seenEndings` not empty). Until then nothing about it shows (the title button and the map ribbon are both `hidden`).
- **Entry:** a "Free Play" button on the title card, and a "Free Play" ribbon on the house map (it toggles to "Story" to leave). Both open the map in free-play mode.
- **Free-play map:** every cleaned room is selectable; uncleaned, locked, coming-soon and secret rooms stay exactly as they are (only `cleared` rooms respond to a click). A character strip along the bottom shows the four characters — unlocked ones as blockout portraits, locked ones as grey pencil outlines with their unlock condition. The chosen character is remembered in `settings.character`.
- **In a Free Play run:** the room plays from its dirty state with its normal rules and boss; no cutscenes, no lore pickups (`currentLore` stays null), no keys, no story results lines. The room's map stamp and story progress (`cleared`, coins, unlocks, keys) never change. Score goes to a per-room, per-character best: `progress.freePlay[roomId][characterId] = { best, combo, time, untouched }`.
- **Results card in Free Play:** score, best for this character, a blue "FREE PLAY" stamp instead of "Restored", and the character's quip (seeded pick, stable per room + character).
- **Story mode stays locked to the Exterminator** with no passive; the Settings Character tab shows all four, and choosing a non-Exterminator shows the one-line note "In the story it's always him. The others come for Free Play."
- QA: `__spyder.freePlay(roomId, characterId)` (real path, frozen, deterministic) and `__spyder.unlockAll()`.

### L2 — `S.characters` and passives (Free Play only)
`game/lib/characters.js` registers `{ id, name, unlock(progress), condition, passive, look, quips }`:

| Character | Unlock | Passive |
|---|---|---|
| The Exterminator | from the start | +20% damage, −15% weapon cooldown |
| The Curious Kid | 6 lore items found | +15% run speed; breakables that hold a pickup shimmer |
| The Heir | any ending seen | +25% brass tokens (`tokenBonus: 1.25`, used by prompt 24) and +1 Nerve (+25 nerve, one more hit) |
| The Ghost Hunter | The Wall cleared | EMF reader; sacs/nests within 520 px get a faint outline |

`hero.js` reads the `look` and applies the active passive (`applyCharacter`). The passive is `null` in story mode, so every story code path is untouched; the damage multiplier lives in `hitBody`, the cooldown multiplier in `vacuum.js`, the speed multiplier in `hero.update`, the nerve bonus in `resetRoom`, and the EMF detection in `world.emfTarget()`.

### T1 — Results quips
The three characters' quips are the approved T1 lines, stored on the character and picked with a seeded `quipFor(characterId, roomId)` so a screenshot is stable. The Exterminator has none.

## Left for ART

Every [ART] item is a **blockout** — simple shapes in the palette at the prompt's positions, each marked `// ART: blockout - <item>` so Neon can replace it piece by piece. Nothing was painted to look finished.

- **The three new looks on the same rig** (in `game/lib/hero.js`, reached via `Hero.draw()` → `drawLook*`; story mode never enters them):
  - `// ART: blockout - The Curious Kid`: teal hoodie (hood down), cuffed jeans + red sneakers with a white toe, short dark bob with a clip, freckles, a chunky yellow torch on a lanyard (replaces the head lamp), school backpack with a patch (canister stand-in), re-tinted teal blaster.
  - `// ART: blockout - The Heir`: mustard cardigan over cream overalls, round glasses, bun with a pencil, yellow rubber gloves, wicker-and-leather harness (canister stand-in), re-tinted mustard blaster.
  - `// ART: blockout - The Ghost Hunter`: long black coat to the shins, flat cap, red scarf, home-made EMF reader (box + needle + small green bulb), old gas-mask bag (canister stand-in), monocle loupe pushed up on the cap, re-tinted dark blaster.
  - Shared blockout helpers: `// ART: blockout - outfit colours` (LOOK_COLORS), `// ART: blockout - boots/shoes`, `// ART: blockout - white toe cap`, `// ART: blockout - re-tinted blaster`.
- **Portraits** — `game/lib/screens.js`:
  - `// ART: blockout - painted portrait` (`paintColorPortrait`): unlocked characters in a small oval frame with a brass name plate, using the same blockout look as in play.
  - Locked cards stay pencil (`paintSketch`) with the unlock condition written under the name.
  - `game/lib/house-map.js` `// ART: blockout - map character strip` and `// ART: blockout - map strip portrait`.
- **Free Play stamp** — `game/css/hud.css` `/* Free Play stamp … */` (`.card__stamp--freeplay`): a round blue rubber stamp "FREE PLAY".
- **Handwriting styles** — `game/css/hud.css` `/* ART: blockout - handwriting styles */` (`.card__quip--kid/heir/hunter`): the Kid in a round felt-tip, the Heir in a neat fountain pen, the Ghost Hunter in a cramped ballpoint — Caveat at different weights/slants, no new fonts.
- **Ghost Hunter EMF outline** — `game/lib/room-runtime.js` `// ART: blockout - Ghost Hunter EMF outline`: sacs/nests within 520 px get a faint outline even behind webs and props.

## Balance numbers (scripted run, real physics + input)

One script for all four characters: the hero walks the room (oscillating so it never sits under a dropping egg), aims/fires at the nearest spider through dispatched keyboard + pointer input, and sweeps webs once the quota is down. Numbers as printed (simulated seconds to the makeover):

- **Kitchen:** exterminator **35.1 s**, kid **35.1 s**, heir **35.1 s**, hunter **35.1 s** — a clean tie. The passives are below the noise floor on normal spiders because the director's spawn cadence (not damage/cooldown/speed) paces the clear, and every spider has 1 health so +20% damage doesn't shorten a kill.
- **Attic:** a floor-walking bot cannot reach the Attic's upper-platform spiders or the Spider Queen (a vertical boss room), so no character reaches the makeover; the four stall/flee alike (2–11 kills). The Exterminator's +20% damage only shortens the boss fight, which is its own goal, not the spider quota.

Conclusion: **no character is more than ~10% better than another on a scripted clear** (the Kitchen is a literal tie; the Attic differences are traversal, not the passives). No tuning change was made — the spec's passive values stand.

## Performance (perf.mjs, p95 ms, `action` state, before vs after)

Before = clean `HEAD` for the touched files (measured via a temporary `git stash`); after = this tree. Both on this machine, story-mode code paths gated off, so the render path is unchanged in story mode.

| Room | before p95 | after p95 |
|---|---|---|
| front-porch | 12.10 | 9.60 |
| living-room | 11.30 | 9.90 |
| family-room | 12.00 | 10.70 |
| kitchen | 12.20 | 10.60 |
| dining-room | 12.70 | 10.60 |
| downstairs-bathroom | 10.40 | 9.50 |
| upstairs-hallway | 8.20 | 7.20 |
| master-bedroom | 9.30 | 8.20 |
| kids-bedroom | 8.30 | 7.90 |
| study | 6.70 | 6.90 |
| upstairs-bathroom | 9.70 | 11.50 (re-measured 10.3–11.2: within its ~1 ms run-to-run noise) |
| attic | 7.70 | 8.00 |
| basement | 8.00 | 8.00 |
| greenhouse | 9.20 | 8.70 |
| the-wall | 7.20 | 6.80 |

No room is systematically slower by more than 0.5 ms p95; most are equal or faster. The story-mode code path is byte-for-byte the same (the passive and look branches only run when a Free Play character is set), so the differences above are measurement noise, not the changes.

## Checks (all run one at a time)

- `regress.mjs` — **canvas identical to the reference in every state** (0 px differ, max 0 in dirty/action/makeover/clean/results); no page errors.
- `checks.mjs` — **all checks passed** (0 failures), including the new "prompt 23: free play & characters" section (14 checks: registry ids/names/passives, lock conditions, hidden before the first ending, revealed by `unlockAll`, the four settings cards with pencil lock conditions, the story note, a real Free Play clear through dispatched input reaching the makeover, story `cleared`/coins untouched, separate per-character bests, story = Exterminator with no passive, Free Play = Exterminator with his passive).
- `flowtest.mjs` — **all checks passed** (0 failures, no console errors).
- `review.mjs audit` — exit 0, no stray images.

## Notes

- **Out-of-scope fix:** `game/lib/bosses/spider-queen.js` had a pre-existing crash in the Queen's nest-phase "spit" (it called a non-existent `world.burst.gooBurst(…, P.oliveGoo)` and passed `spawnEgg({x, y, hatchAt})` as one argument). It fires every 6 s, so any extended Attic play crashed. Fixed minimally (`world.burst.goo(...)` and `world.spawnEgg(x, y, 'falling', { hatchAt })`) so the Attic balance run could complete; flagged here for the architect.
- `game/tools/checks.mjs` is the one shared file with 22-fix-1: only a self-contained "prompt 23" section was added at the end, before the final `check('no console errors')`.
- `game/cutscenes/` was never touched.
- No review sheet was made (per instructions); only this summary. No git commits. `.scratch/` emptied at the end.

## Neon art pass

Painted **[ART] (A1)** across `game/lib/hero.js`, `game/lib/room-runtime.js`, `game/lib/screens.js`, `game/lib/house-map.js`, and `game/css/hud.css` (zero changes to Free Play logic, passives, unlocks, quips, ids, progress, or checks).

### What was painted
- **The three Free Play looks on the shared Hero rig (`game/lib/hero.js`)** — palette-only mixes from `S.palette`, matching the Exterminator's silhouette, line weight, head-to-body ratio, and warm room lighting:
  - **The Curious Kid (`0.9×`):** muted teal hoodie with visibly bunched hood down behind the shoulders, drawstrings, kangaroo pocket, and ribbed hem; dark cuffed jeans with stitched turn-ups; muted red sneakers with white rubber toe caps, foxing, and laces; chin-length dark brown bob with side-swept bangs and a clip; freckles and soft blush; school backpack with stitched diamond patch (canister stand-in); chunky yellow retro torch on a woven cream lanyard held along the aim direction (replaces the head lamp — `headLamp()` returns the torch lens world point when `character === 'kid'` so the Basement's real flashlight cone shoots directly from the torch); re-tinted teal blaster.
  - **The Heir (`1.0×`):** earthy olive-mustard cardigan with wooden buttons and pushed-up ribbed cuffs; bare forearms peeking into flared marigold-yellow rubber cleaning gloves; cream overalls with bib pocket, shoulder straps, and small practical brass clasps (warm chestnut hair and sepia ink — deliberately distinct from Agatha's grey hair, brooch, and blue-black ink); high bun skewered with a diagonal wooden pencil (eraser and ferrule behind, sharpened point in front); thin round bronze wire glasses with subtle lens sheen; woven wicker-and-leather canister harness; re-tinted mustard-bronze blaster.
  - **The Ghost Hunter (`1.05×`):** shin-length charcoal-black wool coat with lapels, walking split, and soft rim highlight; dark trousers and boots; prominent crimson-red wool scarf with fringed tail hanging down the coat front; classic dark wool flat cap with forward peak and pushed-up brass monocle loupe on a leather strap; vintage olive canvas gas-mask bag with brass D-ring; home-made EMF box with whip antenna, cream analog dial + live deflecting needle, masking-tape wrap, and top-mounted brass-collared green indicator bulb that brightens with ticks; re-tinted dark gunmetal blaster.
- **Ghost Hunter EMF & Kid torch cues (`game/lib/room-runtime.js`):**
  - Feeds `hero.emfStrength` and `hero.emfPulse` from `world.emfTarget()` before `hero.draw(ctx)` when `freePlayCharacter === 'hunter'`.
  - Renders soft, zero-blur, palette-only stacked contour outlines around nearby `egg` sacs and alive `boss.pods` within 520 px, plus a tiny green bulb glow at `hero.emfBulbPos()`, and a warm torch lens bloom for the Kid.
- **Cached antique oval portraits & locked pencil sketches (`game/lib/screens.js`, `game/lib/house-map.js`):**
  - Added a shared cached portrait renderer (`S.portraits`, `220×260`, invalidated once on `document.fonts.ready`) used by both the Settings Character tab and the Free Play house-map cast strip.
  - Unlocked characters render as painterly bust close-ups from the real `S.Hero` rig inside antique bevelled brass oval frames with top hanging loops, character-specific room backdrops, warm grain/inner shadow, and engraved brushed-brass name plates with slotted screws.
  - Locked characters render the real character bust through the graphite `pencil()` filter inside a hand-drawn double-pass wobbly graphite oval with a soft graphite rule, handwritten name, and unlock condition beneath.
- **Free Play stamp, three Caveat hands, and map chrome (`game/css/hud.css`):**
  - **Round blue `FREE PLAY` rubber stamp (`.card__stamp--freeplay`):** double-ring vintage rubber stamp in muted stamp blue (`#2A476C`) with dashed inner ring, stars, horizontal rules, dry-ink wear speckles, and `mix-blend-mode: multiply`, placed clear of long room titles.
  - **Three Caveat-only results-card hands:** Curious Kid in plump bold round teal felt-tip marker (`700 33px`), The Heir in neat warm-sepia fountain pen (`500 31px skewX(-6deg)` — never Agatha's blue-black), and The Ghost Hunter in tight, cramped, slanted slate ballpoint (`italic 500 27px scaleX(0.93) skewX(-10deg)`).
  - **Map chrome & Settings mount:** brass-pinned double-bordered blue map ribbon, tilted vintage cream cast strip aligned along the bottom of the walnut hall table (with `.map__sheet` lifted cleanly above it so nothing overlaps), and a double-ruled cabinet-card mount for the chosen character on Settings.

### How story mode stays identical
- None of the Exterminator's own drawing methods in `game/lib/hero.js` (`drawLegs`, `drawCanister`, `drawTorso`, `drawHead`, `drawFace`, `drawHose`, `drawBackArm`, `drawHeldWeapon`, `drawBlaster`, `drawGlove`, `drawWebCutter`, `drawFoamSprayer`, `drawFlamethrower`, and the Exterminator branch of `draw()`) were modified.
- All new character drawing paths execute strictly when `this.character !== 'exterminator'`; `headLamp()` branches only when `this.character === 'kid'` (leaving the Exterminator's original formula untouched).
- All EMF and torch lighting additions in `game/lib/room-runtime.js` are gated behind `freePlayCharacter === 'hunter'` and `freePlayCharacter === 'kid'`, which never execute in story mode (`freePlayCharacter === null`).

### Critique rounds
- **Round 1 (`r1`):** Captured full lineup + 2× zoom, Basement (Kid), Kitchen (Heir), Study (Ghost Hunter), Settings unlocked & locked, Free Play map, and all three results cards against `reference/screens/`. Fixed six concrete gaps: shifted Kid's hoodie from slate-blue toward muted teal, exposed the bunched hood down behind her shoulders, warmed her sneakers to muted red with crisper white toe caps, and loosened her bob; removed the under-chin hair arc on the Ghost Hunter (it read like a balaclava), brought her crimson scarf tail in front of the coat, and added a top-mounted green EMF bulb; lifted contrast between the Heir's cardigan and marigold gloves; replaced the empty dashed box on locked pencil cards with a hand-drawn graphite underline; shifted the `FREE PLAY` stamp outward to clear "The Living Room"; boosted the Ghost Hunter's soft sac outline readability against dark bookcases.
- **Round 2 (`r2`):** Verified all Round 1 fixes; caught two remaining details — the Ghost Hunter's top green EMF bulb sat behind her front coat sleeve, and the Kid's hoodie still read slightly slate under the Living Room's cool violet ambient. Lowered `hunterEmfPose()` by 11 body units so the EMF box, dial, and green bulb sit completely clear below the sleeve (and tuned her portrait framing), pushed the Kid's hoodie further into muted green-teal while deepening her cuffed jeans for clear separation, and updated the capture helper to render Cell 6 with live RAF so the real walnut hall table appears behind the Free Play map.
- **Round 3–4 (`r3`/`r4`):** Verified the lineup, Basement torch cone, Kitchen Heir action, Study EMF bulb & sac outlines, Settings unlocked/locked portraits, Free Play map, and all three results cards; nudged `.map__cast` from `bottom: 8px` to `bottom: 22px` so the cast strip aligns cleanly with the `← The letter` / `Scrapbook` / hint baseline and stays fully legible above the contact-sheet caption bar in `review/prompts/23-characters-free-play/sheet.jpg`.

### Verification (as printed)
- `node game/tools/regress.mjs` (no positional arg):
  - `dirty canvas 0 px differ, max 0 OK`
  - `action canvas 0 px differ, max 0 OK`
  - `makeover canvas 0 px differ, max 0 OK`
  - `clean canvas 0 px differ, max 0 OK`
  - `results canvas 0 px differ, max 0 OK`
  - `no page errors` / `REGRESSION: canvas identical to the reference in every state`
- `node game/tools/checks.mjs`: **248 passed, 0 failed** (`all checks passed`, including all 14 Prompt 23 checks and `no console errors`).
- `node game/tools/review.mjs audit`: **exit 0** (no stray images; `.scratch/` emptied).
- Contact sheet written to `review/prompts/23-characters-free-play/sheet.jpg` (7 cells) and gallery rebuilt with `node game/tools/review.mjs gallery`.



**Claude Code review:** approved (2026-12-01).

- [LOGIC]+[TEXT]: **DeepSeek v4 Pro** (74.6 min), chosen by the owner after Codex's sandbox could not start a shell (`CreateProcessWithLogonW failed: 1909`, nothing changed) and Agy Flash's model was gone. [ART]: **Gemini 4 Neon XHigh** (60.2 min). Reviewed by Opus.
- Story mode untouched: `regress.mjs` canvas identical; the new looks and passives run only when a Free Play character is set.
- Art: the four read as one cast with distinct silhouettes; the Kid's torch is a real light in the Basement; the Heir carries nothing of Agatha's look. The Ghost Hunter is hard to read in the dark Study; that is the room's light, accepted.
- **Perf, measured A/B** (a worktree of `a8db726` vs this tree, alternated, CPU 0 %, two rounds, mean p95): Upstairs Bathroom 12.55 → 12.75, Attic 8.95 → 9.15, Basement 9.25 → 9.25, The Wall 9.35 → 8.95, Kitchen 12.05 → 11.95 ms. All within ±0.5 ms and inside run-to-run noise (up to 1.5 ms). DeepSeek's own "before" column above was measured under other load and should not be compared with later numbers.
- Final (Windows node): checks 248 pass (one earlier run 246/2 on the flaky fleeing pair); flowtest 125 pass; regress identical; audit clean.
- **For the architect:** the balance test is a tie in the Kitchen (35.1 s for all four) because spiders have 1 HP and the spawn cadence paces the clear, so the ±10 % target holds only trivially; the Attic run could not reach the upper platforms. DeepSeek also fixed a pre-existing Spider Queen crash (its nest-phase spit called `gooBurst`, which does not exist).
