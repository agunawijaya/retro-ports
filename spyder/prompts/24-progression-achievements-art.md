# Prompt 24 art — the Workshop, the Ledger, stamps, finishes, outfits, the Daily board

(Written by Claude Code, the follow-up to `prompts/24-progression-achievements.md`.) Prompt 24's [LOGIC] is built and reviewed (DeepSeek, plus an `engineer` fix so outfits are kept and worn). **You do only its [ART] (A1).** Do not change tokens, prices, stamps, the Daily seed, ids, progress or checks.

## Read first
`prompts/24-progression-achievements.md` (A1, the deliverable), `review/prompts/24-progression-achievements/summary.md` ("Left for ART"), `ART-DIRECTION.md` §8, §11, §15. The blockouts: `game/lib/workshop.js` (board, finishes, outfits on hangers, upgrade tins, outfit lineup), `game/lib/ledger.js` (rubber stamps), `game/lib/hero.js` (`finishTint` and the blaster re-tint), and in `game/css/hud.css` the chalkboard (`.daily-board`) and the green-cloth book (`.ledger-book`, `.book-spread`, `.book-page`). Use `game/lib/scrapbook.js` for the book style and prompt 23's painted looks in `hero.js` (`drawLook*`) as the base for the outfits.

## Running alongside you
Another Neon run paints prompt 25 in `game/lib/screens.js`, `game/lib/input.js`, the CRT block of `room-runtime.js` and the Settings/touch/title rules in `hud.css`. Never touch those. Re-read `hud.css` and `hero.js` right before each edit; small edits; never undo lines you did not write. **Never `git stash`.**

## The one rule that cannot break
**The Exterminator in story mode with the Factory finish renders exactly as today** — `regress.mjs` canvas identical. Finishes re-tint only when a non-Factory finish is chosen; outfits draw only when `hero.outfit` is set (it is null in story mode).

## What to paint
Exactly prompt 24's A1:
- **Workshop:** a pegboard and a workbench under a hanging lamp; each weapon finish on a hook, outfits on hangers, upgrades as brass parts in labelled tins; price tags as little luggage tags; the token counter a brass coin-slot box.
- **Ledger:** a green cloth ledger with ruled columns; stamps as round and oval rubber stamps in red, blue and violet inks, slightly uneven; the earned tag in play a small paper tag with the stamp on it.
- **Weapon finishes**, on the existing blaster drawing: Brass & Walnut (brass bands, walnut grip), Enamel Teal (glossy teal, cream trim), Night Black (matte black, bright steel edges) — a palette re-tint plus one small detail each.
- **Six outfits, worn in play** (on `hero.outfit`, in the `drawLook*` branches; use the ids `workshop.js` uses): Kid — Rain Day (yellow raincoat, wellies), Scout (green shirt, badges); Heir — Garden (straw hat, green apron), Sunday (navy cardigan, glass-bead necklace — never Agatha's look); Ghost Hunter — Night Shift (grey trench, torch on the cap), Paranormal Pro (purple coat, two antennae on the reader). Same rig, only colours, headgear and the item in hand change.
- **Daily board:** a chalkboard on a stand; dates and scores in chalk.

## Rules
Palette only; saturation only from light; no per-frame blur; cache what does not move. Humanized code. Images only in `.scratch/24-art/`; empty it at the end. UTF-8. No git commits. Run `node checks.mjs`, `node regress.mjs` (no positional argument; identical) and `node review.mjs audit`. **Not flowtest or perf.** At least two critique rounds before the sheet.

## Deliverable — then STOP
1. `makeSheet('24-progression-achievements', …)`, the eight cells from prompt 24: a results card with "+tokens"; the Workshop (each shelf visible); a weapon finish in play; one outfit per hired character in a lineup (worn on the rig, in a room); the Ledger spread with stamps; a stamp tag earned in play; a Daily Job in play with the red work-order line; the Daily board. Headless: `*{transition:none!important}` and a warm-up shot.
2. **Append** `## Neon art pass` to `review/prompts/24-progression-achievements/summary.md`: what you painted, how story mode stays identical, the critique rounds, check counts as printed.
3. `node review.mjs gallery`. Then stop.
