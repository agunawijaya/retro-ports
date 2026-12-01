# Prompt 18 fix 1 — the hero, the paint, the porch, and three borrowed lines

(Written by Claude Code after reviewing `review/prompts/18-cutscenes/sheet.jpg`.) The player, the triggers and the layout are approved. Fix the panels.

## Running alongside you — stay out of these

**Edit only `game/cutscenes/scenes.js`.** An engineer is editing `game/cutscenes/player.js`, `game/main.js`, `game/lib/lore.js`, `game/lib/room-runtime.js` and `game/tools/checks.mjs`. A second Agy run is painting prompt 17 in `game/lib/lore-art.js`, `game/lib/scrapbook.js`, `game/lib/house-map.js`, `game/css/hud.css` and `game/index.html`. Delete nothing you did not create. Temporary images only in `.scratch/18-fix/`; empty only that folder at the end. Write text files in UTF-8.

## Fixes

1. **The hero must be the game's hero.** In the panels he is an orange ball with a dark band, which is not the chibi in `review/current/*/dirty.jpg`: hood, goggles on the brow, backpack tank, straps, gloves.
   - Draw the real hero (the `Hero` class in `game/lib/`) into the panel canvas at the panel's scale, or match it closely.
   - Keep the face hidden as the prompt requires: seen from behind, turned away, or with the face in deep shadow under the hood. Never a blank black disc where the face should be.
   - This applies to Prologue 4, Act 1 panel 3, Act 2 panels 3 and 4, and Act 3 panel 2.
2. **Painterly, not flat.** Most surfaces are flat fills; the rooms use `S.paint`'s gradients, brush dabs, wobbly edges and rim light. Paint the main surfaces that way: the desk, the walls, the table, the floorboards, the house, the attic beams, the hatch.
   - Keep inner shadows and rims off very large flat shapes, and draw their lit edge as a line instead; blur on big shapes stalls the GPU on the first frames.
   - Still cache each panel once; nothing new per frame.
3. **Prologue 4 is the Front Porch house** (`review/current/front-porch/dirty.jpg`): grey-green clapboard, dark shutters, the porch posts, the lantern by the door. It is seen from the gate **at dusk**: a warm band low on the horizon going up to blue, not a night sky with a crescent moon. The attic window flickers.
4. **Act 1 panel 3 must read as one person.** Now two orange figures stand side by side. Show the hero from behind, facing a dark window, and his reflection in the glass with the face lost in shadow and the head tilted (puzzled).
5. **Text: already done by Claude Code. Do not change any caption or in-panel text.** Three lines borrowed from other rooms' lore items were replaced or removed (Act 1 panel 2, Act 2 panel 2, Act 3 panel 3).

## How to work: in small steps (two runs died on this)

Two earlier runs of this prompt died on `stream idle timeout (5m0s)` and wrote nothing. `scenes.js` is 80 KB, and producing a large edit in one go leaves the stream silent for more than five minutes.

- **Never rewrite `scenes.js` as a whole, and never replace a block longer than about 150 lines in one edit.**
- Work one panel at a time, in this order:
  1. a shared hero-drawing helper;
  2. the five hero panels;
  3. Prologue 4;
  4. Act 1 panel 3;
  5. the painterly pass, one panel per edit.
- Save each panel's edit before you start the next, so finished work survives if the run is cut off.
- Take the sheet only at the end.

## Checks

`node checks.mjs` and `node review.mjs audit`. **Do not run `flowtest.mjs`:** Claude Code runs it alone afterwards.

## Deliverable — then STOP

1. Retake `makeSheet('18-cutscenes', …)`, the same four cells: each cutscene's full page with every panel revealed (`__spyder.cutscenePanel(id, 4)`).
2. **Append** `## Fix 1` to `review/prompts/18-cutscenes/summary.md`: what changed per panel, the updated caption rows, the check counts as printed. Do not rewrite the sections above it.
3. `node review.mjs gallery`. Then stop.
