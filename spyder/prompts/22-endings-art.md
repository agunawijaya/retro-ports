# Prompt 22 art — paint the twelve ending panels, the reveal and the credits

(Written by Claude Code, the follow-up to `prompts/22-endings.md`.) Prompt 22's [LOGIC] and [TEXT] are built and reviewed: Kimi started it, Agy Flash finished it, with blockouts. **You do only its [ART] (A1 and the look of L3).** Do not change the branch logic, captions, timing, ids, progress or checks.

## Read first

`prompts/22-endings.md` (A1, L3 and the deliverable), `review/prompts/22-endings/summary.md` ("Left for ART": every blockout), `STORY.md` (all — this is the one place the hero may be shown as Thomas), `ART-DIRECTION.md` §2–§4, §6, §11, §15 incl. "Where images go". Then prompt 18's painted panels — `game/cutscenes/scenes.js` and its helpers (`S.cutsceneArt.drawHeroBackSilhouette` and friends) — which are the approved method, panel size (900 × 500) and caching you must match. Then the blockouts: `game/cutscenes/endings.js` (every `// ART: blockout`) and `game/cutscenes/credits.js` (`drawCreditsBackdropBlockout`). For props already painted, read `game/lib/lore-art.js` (the postcard, the key on its ribbon), `game/rooms/greenhouse/art.js` (`drawMarkedSac`: the ribboned sacs), `game/rooms/front-porch/art.js` (the porch and front door) and `game/lib/scrapbook.js` (the crayon drawing of the Helper).

## Where your code goes

- A **new file `game/cutscenes/endings-art.js`**, with its `<script>` line in `game/index.html` **before** `cutscenes/endings.js`. It sets `S.endingArt = { clean1, clean2, clean3, clean4A, clean4B, helper1, helper2, helper3, helper4, live1, live2, live3, live4, scrapbookPortrait, scrapbookDrawing, creditsBackdrop }`, each a function with the same signature as the blockout it replaces.
- In `endings.js`, change **only** the thirteen `panel(...)` lines (around line 337–355) so each takes `S.endingArt?.<name> || <its blockout>`, and the two calls in `drawScrapbookPageArt` the same way. In `credits.js`, make `render()` call `S.endingArt?.creditsBackdrop || drawCreditsBackdropBlockout`. Nothing else in those two files. Keep the blockouts as the fallback.
- Paint each panel **once** into a cached 900 × 500 canvas, as prompt 18 does; per frame only draw it (plus whatever moves, if the player animates a reveal).

## A1 [ART] — what to paint

Exactly prompt 22's A1 and T1 panel descriptions. What matters most:

1. **The face rule.** In every panel before **The Helper remembers** panel 2, the hero's face stays hidden (back view, hood, shadow, cropped), as in prompt 18. In `helper2`, and only from there on (`helper3`, `helper4`, `live1`–`live4`, `scrapbookPortrait`), it is shown: hood down, a gentle tired man of about forty, brown hair greying at the temples, kind face, the orange suit; painterly, not realistic; **the same chibi proportions as the game's hero**, so he is plainly the same person. `clean1`–`clean4B` keep the face hidden.
2. **Light carries the emotion:** dawn amber-gold for *The house is clean*; every window warm for *The Helper remembers* (panel 4: the whole house from the gate, every window lit at once); spring morning green-gold for *Let them live*.
3. **clean4A vs clean4B:** the same composition. A: one light still on in the attic. B: the attic window dark, every other window glowing.
4. **Props:** reuse the look of the painted postcard, the key on its ribbon, the ribboned sacs; the biscuit tin is a tartan shortbread tin, dented, lid open a crack in `live1`; A.'s notes in her blue-black hand (Caveat), exactly the caption text where a panel shows it.
5. **The scrapbook's 13th page:** the boy's crayon Helper (left) and the `helper2` portrait rendered small (right), mounted like the other pages' items.
6. **The credits:** no new big art. The clean house map with every room warm stays underneath; paint only the backdrop: a soft dawn wash and a slow two-layer parallax of dust. Cache it; draw only the dust per frame.

## Rules

- Palette only; saturation only from light; no per-frame blur. `innerShadow: 0, rim: 0` on large flat shapes; draw lit edges as lines.
- Humanized code. Plain scripts, global `Spyder`, opens from disk.
- Temporary images only in `.scratch/22-art/`; empty that folder at the end. Write text files as UTF-8. No git commits.
- Run `node checks.mjs`, `node regress.mjs` (no positional argument) and `node review.mjs audit`. **Do not run `flowtest.mjs`:** Claude Code runs it afterwards.
- At least two critique rounds against `reference/screens/` and prompt 18's approved panels before the sheet.

## Deliverable — then STOP

1. `makeSheet('22-endings', …)`, the six cells from prompt 22: the three ending pages fully revealed (clean version A, helper, live), clean version B panel 4 alone, the scrapbook's 13th page, one credits frame. Use `__spyder.endingPanel(id, n, variant)` to freeze at full reveal. For headless shots, add `page.addStyleTag({content:'*{transition:none!important}'})` and take a small warm-up shot first.
2. **Append** a section `## Argon art pass` to `review/prompts/22-endings/summary.md`: what you painted, how the face rule is kept, the critique rounds, the check counts as printed. Do not rewrite the sections above it.
3. `node review.mjs gallery`. Then stop.
