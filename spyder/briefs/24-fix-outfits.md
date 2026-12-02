# Brief 24 fix — outfits are bought but never kept or worn

Found in Claude Code's review of prompt 24's logic. Small, mechanical, decided. Touch only the files named. No visual decisions; if something does not fit, stop and report.

## The bugs
1. `progress.js` stores one outfit per character: `data.outfits[characterId] = outfitId` (`buyOutfit`, ~line 568). Buying a second outfit for the same character overwrites the first, so an outfit the player paid for is lost.
2. Nothing in play wears an outfit: `hero.js` never reads `progress.outfitOf(...)`, so a bought outfit changes nothing.

## Decided
- **Data:** `data.outfits[characterId] = { owned: [outfitId, ...], worn: outfitId | null }`. In `sanitise()`, migrate an old string value `'rain'` to `{ owned: ['rain'], worn: 'rain' }`; anything else invalid becomes `{ owned: [], worn: null }`. Keep `outfitOf(characterId)` returning the **worn** id (or null). Add `ownsOutfit(characterId, outfitId)` and `wearOutfit(characterId, outfitId | null)` (only an owned id or null). `buyOutfit` adds to `owned` (never twice, never charges twice) and wears it.
- **Workshop (`game/lib/workshop.js`):** an outfit already owned shows "Wear" (or "Wearing" for the worn one); clicking an owned one toggles wear / back to the character's default. Buying still asks once and rings the till. Use the existing button/label patterns; no new look.
- **In play:** at the start of a run, the runtime already calls `hero.applyCharacter(character, passive)` (`room-runtime.js`, `resetRoom`). Pass the outfit as a third argument: the worn outfit of that character **in Free Play and in a Daily Job run**, and **always null in story mode**. `hero.applyCharacter` stores it as `this.outfit` (null by default). Do not draw anything with it — Neon paints the outfits in the look branches afterwards, keyed on `this.outfit` ('rain', 'scout', 'garden', 'sunday', 'nightshift', 'pro', or whatever ids `workshop.js` already uses — keep those ids).
- **Checks (`game/tools/checks.mjs`, the prompt-24 section only):** buying two outfits for one character keeps both owned and charges each once; wearing switches; an old-format save migrates; a Free Play run sets `hero.outfit` to the worn id; a story run leaves `hero.outfit` null. Drive the Workshop through clicks, not only through progress calls.

## Run, one at a time, with Windows node
`/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe -NoProfile -Command "cd E:\Projects\retro-ports\spyder\game\tools; node checks.mjs"`, then `node regress.mjs` (no positional argument; must stay identical), then `node review.mjs audit`. Report the exact final lines. Another job (Neon, prompt 25's art) edits `screens.js`, `input.js`, `hud.css` and the CRT block in `room-runtime.js` at the same time: re-read any file right before editing it, keep edits small, never touch those parts. **Never `git stash`.** No git commits. Append a dated entry to the Run log of `briefs/24-progression-achievements.md`.
