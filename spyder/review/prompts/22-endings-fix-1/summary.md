# Prompt 22 fix 1 — Hooded "Let them live" & the full credits roll

Summary of the `[LOGIC]` work for Prompt 22 fix 1, with every `[ART]` item left as a palette blockout.

Built by **deepseek/deepseek-v4-pro via OpenCode**.

## Who Built What

| Component / Task | Done by |
|---|---|
| `hooded` variant of `ending-live` (variant selection in `S.endings.play`, `ending-live-hooded` registration, hooded panels 1–2) | deepseek/deepseek-v4-pro (via OpenCode) |
| Credits crew list (added OpenAI Codex, Kimi (Moonshot AI)) & end-of-roll timing fix | deepseek/deepseek-v4-pro (via OpenCode) |
| `prompt-22-fix-1` check section in `game/tools/checks.mjs` | deepseek/deepseek-v4-pro (via OpenCode) |
| Hooded panel blockouts (below) | Left for ART (Neon) |

## Left for ART

Every `[ART]` item is implemented as a clear palette blockout at the exact positions and sizes the prompt gives, each marked `// ART: blockout - <item>`. The `S.endingArt?.<fn> || <blockout>` fallback is already wired, so Neon paints them afterwards by adding the matching export to `game/cutscenes/endings-art.js`:

1. **`drawLivePanel1HoodedBlockout`** (`game/cutscenes/endings.js`) — "Let them live" panel 1 (hooded). Same composition as `drawLivePanel1Blockout` (sky, moss ground, biscuit tin at `590, 300`), but the hero is drawn with `S.cutsceneArt.drawHeroBackSilhouette` in `hood-shadow` mode at `260, 440, scale 1.25`, hood up and face in shadow, the open biscuit tin and ribboned sacs the focus. Wired as `S.endingArt?.live1Hooded || drawLivePanel1HoodedBlockout`.
2. **`drawLivePanel2HoodedBlockout`** (`game/cutscenes/endings.js`) — "Let them live" panel 2 (hooded). Same composition as `drawLivePanel2Blockout` (sky, moss ground, hedge arcs, biscuit tin at `650, 365`), hero in `hood-shadow` mode at `270, 445, scale 1.15`. Wired as `S.endingArt?.live2Hooded || drawLivePanel2HoodedBlockout`.

Panels 3 and 4 of the hooded variant reuse the existing `live3` / `live4` art unchanged (no hero in them).

## What the LOGIC changed

- **F1** — `ending-live` now has two variants: `open` (today's panels, unchanged) and `hooded`. The variant is chosen inside `S.endings.play` from `progress.hasSeenEnding('ending-helper')` (`open` when seen, `hooded` when not), not in `main.js`. The scrapbook Memories replay (`S.cutscenes.play`) resolves the same variant through the `get()` fallback in `game/cutscenes/player.js`, so a replay uses the current state. `ending-live-hooded` is registered with `memoryId: 'ending-live'` so `seenEndings` still stores `ending-live`.
- **F2** — The credits crew is now, one per line in order: Claude Opus, Claude Sonnet, Claude Haiku, Gemini (Antigravity), OpenAI Codex, DeepSeek (OpenCode), Kimi (Moonshot AI). The roll now scrolls only until "Directed by — Ardhivipala" is fully on screen (no longer scrolls the list past the top), holds for 4 s, then the dedication fades in. `DURATION` stays 68 s.

## Verification & Check Counts

1. **`node game/tools/checks.mjs`:** **all checks passed** (0 failures, 0 console errors). The new `prompt-22-fix-1` section adds 9 checks (plus a no-console-errors guard) covering:
   - QA freezes `__spyder.endingPanel('ending-live', 1|2, 'hooded')` resolve to `ending-live-hooded`, and `…, 'open')` resolves to `ending-live`.
   - Real path: `S.endings.play('ending-live')` plays `hooded` when `ending-helper` is unseen and `open` when it is seen — proving which variant plays in both orders.
   - Credits crew lists all seven names in the required order.
   - Credits timing: "Directed by" and "Ardhivipala" fully on screen at `t = 52` and `t = 55` with dedication opacity still `0`, and the dedication fading in only by `t = 58` — a ≥ 3 s hold before the dedication.

2. **`node game/tools/flowtest.mjs`:** **125 / 125 checks passed** (0 failures, 0 console errors).

3. **`node game/tools/regress.mjs`:** **canvas identical to the reference in every state** (`dirty`, `action`, `makeover`, `clean`, `results` — 0 px differ, max 0). `no page errors`.

4. **`node game/tools/review.mjs audit`:** clean (no stray images).

No review sheet was built, per instructions.


---

## Neon art pass

### What Was Painted

Added `live1Hooded` and `live2Hooded` to `Spyder.endingArt` in [`game/cutscenes/endings-art.js`](../../../game/cutscenes/endings-art.js) (both cached once via `makeCachedPanel`, zero per-frame blur, strict `S.palette` colours only), reusing the existing spring garden backdrops, foreground foliage, dented tartan biscuit tin, three ribboned egg sacs, kneeling legs, and bent-arm painters so `live1` and `live2` (`open`) stay pixel-identical:

- **`live1Hooded`:** Reuses `paintLive1Backdrop` (spring morning sky, sunlit brick wall, glass greenhouse lean-to with sunflower, garden hedges, mossy lawn, flagstones, blossoms, and dawn beam) and `drawTartanBiscuitTin` with its lid propped open a crack to display all three pale spun-silk egg sacs tied with faded crimson ribbons and cream tags. The hero stands at left with his orange hood pulled up, goggles and brass headlamp on the brow, backpack canister behind, and articulated charcoal work gloves (`drawBentThomasArm` with `gloved: true`) cradling the biscuit tin as the focal point.
- **`live2Hooded`:** Reuses `paintLive2Backdrop`, `paintLive2Foreground`, `animateLive2`, `drawKneelingLegs`, and `drawTartanBiscuitTin`. The kneeling hero leans gently forward beside the sheltered mossy hedge hollow with his orange hood up, goggles on brow, canister on back, and gloved hands steadying the open tartan biscuit tin and three ribboned sacs in the leaves.

### How the Face Stays Hidden

- Both `live1Hooded` and `live2Hooded` draw the hero through `S.cutsceneArt.drawHeroBackSilhouette` in `hood-shadow` mode (matching Prompt 18's pre-reveal panels) with his head tilted down (`headTilt: 0.24` / `0.22`) toward the biscuit tin and ribboned sacs.
- The upper face and eyes remain lost inside deep warm hood-brim shadow with zero eyes, brows, hair, grey temples, or facial identity visible — keeping the reveal strictly for **The Helper remembers** panel 2.
- The hero wears his full pre-reveal work gear (hood up, goggles pushed up on brow, backpack canister, charcoal work gloves); `live1` / `live2` (`open`) and `live3` / `live4` remain completely unchanged.

### Visual Polish Passes

Inspected full-resolution renders in `.scratch/22f-art/` across three rounds against the approved `open` panels and Prompt 18's sheet, then emptied `.scratch/22f-art/`:

1. Cleared the greenhouse sunflower above the hood crown and separated the open tin lid from the hood rim in `live1Hooded`, extending the jumpsuit bust cleanly past the caption bar so no standing leg gap peeks out.
2. Added a subtle forward lean (`0.08 rad`) and rounded hip bridge in `live2Hooded` so the clipped `drawHeroBackSilhouette` torso joins the shared kneeling legs cleanly with no pinched waist seam.
3. Added rounded shoulder caps and articulated gloved fingers/thumbs (`gloved: true` branch on `drawBentThomasArm`) cradling the biscuit tin.

### Verification & Check Counts (Post Art Pass)

- **`node game/tools/checks.mjs`:** **234 / 234 checks passed** (`all checks passed`, 0 failures, 0 console errors), including all 9 `prompt 22 fix 1` checks plus no-console-errors guards.
- **`node game/tools/regress.mjs`:** **0 px differ, max 0 OK** on canvas across all 5 states (`dirty`, `action`, `makeover`, `clean`, `results`), `no page errors`, `REGRESSION: canvas identical to the reference in every state`.
- **`node game/tools/review.mjs audit`:** Clean (exit code 0, no output, no stray images).
- **`review/prompts/22-endings-fix-1/sheet.jpg`:** Built via `makeSheet('22-endings-fix-1', …)` with all four cells (`Let them live — hooded (2×2)`, `Let them live — open (2×2)`, `Credits — full crew (t = 40 s)`, `Credits — Directed by Ardhivipala (t = 54 s)`), using `*{transition:none!important}` and a warm-up shot.
- *(Per prompt instructions, `flowtest.mjs` was not run during this art pass.)*


**Claude Code review:** approved (2026-12-01). [LOGIC] DeepSeek v4 Pro (39 min); [ART] Gemini 4 Neon XHigh (18.7 min). The hooded panels keep `open`'s composition with the face lost in hood shadow, as prompt 18 did; the credits list all seven and hold "Directed by — Ardhivipala" ≥ 3 s. Verified with 23's logic in the tree (Windows node): checks 248 pass, flowtest 125 pass, regress identical, audit clean.
