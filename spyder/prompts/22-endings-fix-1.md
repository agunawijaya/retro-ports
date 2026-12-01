# Prompt 22 fix 1 — Keep the reveal for "The Helper remembers"; complete the credits

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. A small follow-up to prompt 22. May run **in parallel with prompt 23** (23 does not touch `game/cutscenes/`). Sections are tagged **[LOGIC]** or **[ART]**.

## Read first

`STORY.md` ("Endings", "When they play", the new "Story mode and Free Play"), `review/prompts/22-endings/summary.md`, `game/cutscenes/endings.js`, `game/cutscenes/credits.js`, `game/cutscenes/scenes.js` (`drawHeroBackSilhouette`, modes `back` and `hood-shadow`).

## Rules

As prompt 22: plain scripts, no per-frame blur, palette only, humanized code, images only via `review.mjs` or `.scratch/`, audit clean, no git commits; `checks.mjs`, `regress.mjs`, `flowtest.mjs` pass.

## F1 [LOGIC] + [ART] — "Let them live" must not show the face first

"Let them live" can follow **The house is clean** (version B) for a player who has not found all 12 lore items. Panels 1 and 2 then show Thomas's face although the reveal (Helper panel 2) never played.

- Add a variant to `ending-live`: **`hooded`** when `ending-helper` has not been seen (in progress) at the moment it plays, **`open`** when it has. A replay from the Memories page uses the current state.
- `hooded` panels 1 and 2: the same composition, but the hero's hood up and his face away from us or in hood shadow (`back` / `hood-shadow`, as prompt 18 did), the biscuit tin and the ribboned sacs the focus. Panels 3 and 4 are unchanged (no hero in them).
- `open` is today's panels, unchanged.
- QA: `__spyder.endingPanel('ending-live', n, 'hooded')`; a check proves which variant plays in both orders (Helper seen / not seen).

## F2 [LOGIC] — Credits: the whole crew

In "Painted, built and tested by", one per line, in this order: Claude Opus, Claude Sonnet, Claude Haiku, Gemini (Antigravity), OpenAI Codex, DeepSeek (OpenCode), Kimi (Moonshot AI). Keep the rest as built. Make sure the last names are not clipped by the scroll's end (the sheet showed "DeepSeek (OpenCode)" fading into the bottom edge while "Directed by" had not yet appeared) — the roll must end with "Directed by — Ardhivipala" fully on screen for at least 3 s before the dedication.

## Deliverable — then STOP

1. `makeSheet('22-endings-fix-1', …)`, four cells: Let them live `hooded` panels 1–2 (the 2×2 page), the same page `open`, the credits frame with the full crew list, the frame with "Directed by".
2. `writeSummary('22-endings-fix-1', …)`: check counts as printed, regress, flowtest, audit, who did what.
3. `node review.mjs gallery`. Then stop.
