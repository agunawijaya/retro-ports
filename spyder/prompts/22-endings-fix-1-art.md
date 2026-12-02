# Prompt 22 fix 1 art — paint the two hooded "Let them live" panels

(Written by Claude Code, the follow-up to `prompts/22-endings-fix-1.md`.) The [LOGIC] is built and reviewed (DeepSeek). **You paint only two panels.** Do not change any logic, captions, timing, credits or checks.

## Read first
`prompts/22-endings-fix-1.md` (F1), `review/prompts/22-endings-fix-1/summary.md` ("Left for ART"), `game/cutscenes/endings-art.js` (your own `live1` and `live2`, approved), `game/cutscenes/scenes.js` (`S.cutsceneArt.drawHeroBackSilhouette`, modes `back` and `hood-shadow`, as prompt 18 used them), `ART-DIRECTION.md` §2–§4, §15.

## What to paint
In `game/cutscenes/endings-art.js`, add `live1Hooded` and `live2Hooded` to `S.endingArt` (the hooks in `endings.js` are already wired). Each is **the same composition, light and props as `live1` / `live2`** — the spring green-gold garden, the dented tartan biscuit tin, the three ribboned sacs — but the hero's **hood is up and his face never shows**: back or three-quarter-back view, or the face lost in hood shadow, exactly as prompt 18's panels did before the reveal. The tin and the sacs are the focus. Reuse your own painting functions; do not repaint the backgrounds from scratch. Cache each panel once, as the others.

Everything else in `endings-art.js` stays as it is. Touch no other file. Another build (prompt 23) is running in the tree outside `game/cutscenes/`.

## Rules
Palette only; no per-frame blur. Images only in `.scratch/22f-art/`; empty it at the end. UTF-8. No git commits. Run `node checks.mjs`, `node regress.mjs` (no positional argument) and `node review.mjs audit`; not flowtest.

## Deliverable — then STOP
1. `makeSheet('22-endings-fix-1', …)`, four cells: Let them live `hooded` (the 2×2 page, `__spyder.endingPanel('ending-live', 4, 'hooded')`), the same page `open`, the credits frame with the full crew list, the credits frame with "Directed by — Ardhivipala". Headless: `*{transition:none!important}` and a warm-up shot.
2. **Append** `## Neon art pass` to `review/prompts/22-endings-fix-1/summary.md`: what you painted, how the face stays hidden, the check counts as printed.
3. `node review.mjs gallery`. Then stop.
