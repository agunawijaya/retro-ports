# Prompt 17 art — paint the lore items and the scrapbook

(Written by Claude Code, the follow-up to `prompts/17-lore-scrapbook.md`.) Prompt 17's [LOGIC] is built and reviewed: Agy Flash built it with blockouts. **You do only its [ART] (A1), plus the text replacements below.** Do not change gameplay, DOM structure, ids or classes.

## Read first

`prompts/17-lore-scrapbook.md` (A1 and the deliverable), `review/prompts/17-lore-scrapbook/summary.md` ("Left for ART": every blockout to replace), `STORY.md` (the lore table), `ART-DIRECTION.md` §2–§4, §11, §15 incl. "Where images go". Then the blockouts: `game/lib/lore.js`, `game/lib/scrapbook.js`, the scrapbook and results styles in `game/css/hud.css`, and the star in `game/lib/house-map.js`. Look at `reference/screens/` and `review/current/` for the bar.

## Running alongside you — stay out of these

- An engineer is editing `game/lib/lore.js`, `game/lib/room-runtime.js`, `game/tools/checks.mjs`, `game/cutscenes/player.js` and `game/main.js`. **Do not edit any of them.** Among its changes, it makes `LoreItem.draw` call `S.lore.DRAW_FNS[id]`, `S.lore.drawGlint(ctx, x, y, size)` and `S.lore.drawFlip(ctx, x, y, progress, id)`, so that you can replace all three from your own file. It also makes revealed items fall to the floor or a platform, where the hero can reach them.
- Another Agy run is editing `game/cutscenes/scenes.js`. Do not touch `game/cutscenes/`.
- Delete nothing you did not create. Temporary images only in `.scratch/17-art/` (`scratchDir('17-art')`); empty only that folder at the end. Write text files in UTF-8.
- Re-read `game/index.html` and `game/css/hud.css` right before you edit them, and edit them additively.

## A1 [ART] — what to paint, and where

1. **The twelve lore items: a new file `game/lib/lore-art.js`.** Add its `<script>` line right after `lib/lore.js` in `game/index.html`. It replaces the entries of `S.lore.DRAW_FNS` (same ids) with painted versions, and sets `S.lore.drawGlint` and `S.lore.drawFlip`.
   - Paint each item once with `S.paint` (wobbly edges, a light→shadow gradient, brush dabs, a rim light toward the room's main light) into a cached offscreen canvas. Per frame, only draw it.
   - Make each about **48–64 px on its longest side**, so it reads as what it is at 1920 × 1080; the blockouts are 24 px and do not. Give each a contact shadow.
   - What each one is (`STORY.md`):

     | Item | What to paint |
     |---|---|
     | postcard | Foreign stamp and postmark, 1977, a few lines of ink |
     | tin whistle | Tin, a mouthpiece, a tiny paper label tied on |
     | cassette | A handwritten label |
     | shopping list | Lined paper, A.'s blue-black hand |
     | cracker crown | A folded paper crown, faded colour, never worn |
     | plaster tin | Small metal tin, a spider drawn on the lid and crossed out |
     | key on a ribbon | Brass key, faded ribbon, a tiny tag |
     | thin letter | Airmail envelope with a striped edge |
     | second drawing | An adult's careful copy of a child's orange figure |
     | will | Folded small, tied or sealed |
     | hairbrush | Grey hairs in it, a small note beside it |
     | hand-drawn map | Pencil rooms crossed out |

   - **Glint:** a soft four-point sparkle with a warm core from the palette (`dawn`/`bone`, never `#FFFFFF`), drawn without blur.
   - **Flip:** the item's paper turning over as it arcs to the HUD's top left.
2. **The scrapbook (`game/lib/scrapbook.js` draw functions, and its section in `hud.css`), exactly as A1 says:**
   - An old cloth-bound album on a dark table. The cover is faded green cloth with a paper label "For Tommy".
   - Thick cream pages with deckled edges, photo corners, a ribbon bookmark.
   - Items "glued" in at slight angles with a soft shadow.
   - Caveat in A.'s blue-black for captions, Special Elite for room names.
   - The page turn: a curling page, a 0.4 s skewed gradient sweep, no blur.
   - In the mounts, draw each lore item with `S.lore.drawItem` scaled up, so the scrapbook and the room show the same object.
   - Paint the twelve **story objects** small, matching how each looks in its room: the name plate ASHWORTH, the family photo, the home movie, the recipe card, the place card "A.", the mirror with "Thomas was here", the height marks, the wedding photo 1968, the crayon drawing of the Helper, the diary, the toothbrush taped "A.", the torch "A. Ashworth".
   - Cover and pages may stay CSS. Use no `filter: blur` on anything that animates.
3. **The map star (`house-map.js`):** a tiny inked star beside the room name, hand-drawn, not a glyph.
4. **The results card's "Found: …" line:** handwritten ink (Caveat) that sits on the card like its other lines.

## T1 — text replacements (decided by Claude Code; use these exact strings)

| Where (`scrapbook.js`) | Replace | With |
|---|---|---|
| uncleared room hint | `A quiet room. Clean it first to remember.` | `Not yet. Clean it first.` |
| unfound lore hint | `Something hidden here. Look closer.` | `Something belongs here. Look properly.` |
| Memories subtitle | `The house remembers what happened.` | `What the house remembers.` |
| Memories empty state | `No memories replayed yet.` | `Nothing yet. Keep cleaning.` |

Leave every other string as it is. Remove the `// TEXT: draft` marker from each line you replace.

## Rules

- Palette only; saturation only from light; no per-frame blur.
- Keep inner shadows and rims off big flat shapes; draw a lit edge as a line instead.
- Humanized code. Plain scripts, global `Spyder`, opens from disk.
- Keep every selector the checks use: `.scrapbook-cover__title`, `.scrapbook-cover__counter`, `.scrapbook-page__room-name`, `.scrapbook-page__num`, `.scrapbook-double-page--memories`, `[data-action="scrapbook"]`, `.map-lore-star`, `[data-result="lore"]`.
- Anything shown and hidden with `hidden` whose class sets `display` needs `[hidden] { display: none }`.
- Run `node checks.mjs`, `node regress.mjs` (no positional argument; the Living Room stays identical) and `node review.mjs audit`. **Do not run `flowtest.mjs`:** Claude Code runs it alone afterwards.
- At least two critique rounds against `reference/screens/` before the sheet.

## Deliverable — then STOP

1. `makeSheet('17-lore-scrapbook', …)`, the six cells from prompt 17:
   - the Living Room with its lore item glinting (2× crop);
   - the Kitchen item being collected (the handwritten line on screen);
   - the scrapbook cover;
   - a double page with both items found;
   - a page with the "?" corner;
   - the house map with stars.

   For headless shots, add `page.addStyleTag({content:'*{transition:none!important}'})` and take a small warm-up shot first.
2. **Append** a section `## Argon art pass` to `review/prompts/17-lore-scrapbook/summary.md`: what you painted, the critique rounds, the check counts as printed. Do not rewrite the sections above it.
3. `node review.mjs gallery`. Then stop.
