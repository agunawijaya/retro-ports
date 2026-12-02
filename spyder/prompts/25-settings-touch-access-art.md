# Prompt 25 art — touch controls, the Settings folder, captions, the title screen

(Written by Claude Code, the follow-up to `prompts/25-settings-touch-access.md`.) Prompt 25's [LOGIC] is built and reviewed (Codex), with blockouts. **You do only its [ART] (A1, and L5's look).** Do not change input handling, settings logic, defaults, ids, keyboard focus order or checks.

## Read first
`prompts/25-settings-touch-access.md` (A1, L5, the deliverable), `review/prompts/25-settings-touch-access/summary.md` ("Left for ART"), `ART-DIRECTION.md` §11, §12, §13, §15. The blockouts: `game/lib/screens.js` (title exterior ~line 96, attic and window lights ~121, silk strand ~139, settings faders and switches ~151, caption slip ~154, portrait turn card ~157), `game/lib/input.js` (touch controls), `game/lib/room-runtime.js` (CRT scanlines and vignette ~175 — that block only), and the matching `/* ART: blockout */` rules in `game/css/hud.css` (~2228–2290). For the house at dusk reuse the painted Front Porch / Prologue panel 4 house (`game/cutscenes/scenes.js`, `game/rooms/front-porch/art.js`) at a wider crop, cached.

## Running alongside you
An `engineer` edits `game/lib/progress.js`, `game/lib/workshop.js`, `game/lib/hero.js` (one field) and the `applyCharacter` call in `room-runtime.js`'s `resetRoom`. Never touch those. Re-read `room-runtime.js` and `hud.css` right before each edit; small edits; never undo lines you did not write. **Never `git stash`.**

## What to paint
Exactly prompt 25's A1 and L5:
- **Touch controls:** brass rings with engraved arrows and a knurled thumb nub; 70 % opacity, brighter when touched; never over the work-order card or the Nerve gauge.
- **Settings folder:** the five tabs as index tabs on a manila folder (extend the existing look): sliders as brass faders on a ruled scale, toggles as small brass switches, remapping keys as little key caps.
- **Caption slips** and the **portrait card** ("The house is wider than that. Turn your phone."): paper slips in the HUD style.
- **The gamepad toast** in the HUD style.
- **CRT** (off by default): a cheap cached scanline + vignette overlay, never a per-frame blur.
- **The title screen:** the house exterior at dusk, wider crop, cached; a slow 40 s pan; one attic light flickering until the Attic is cleaned, then warm and steady, and after The Wall every window lit; the logo with a fine silk strand that catches the light now and then (no glitch noise).
- With **reduce flashing** on, the attic flicker and the strand's glint stay gentle.

## Rules
Palette only; saturation only from light; no per-frame blur; cache what does not move. Humanized code. Images only in `.scratch/25-art/`; empty it at the end. UTF-8. No git commits. Run `node checks.mjs`, `node regress.mjs` (no positional argument; identical with default settings) and `node review.mjs audit`. **Not flowtest or perf:** Claude Code runs them afterwards. At least two critique rounds against `reference/screens/`.

## Deliverable — then STOP
1. `makeSheet('25-settings-touch-access', …)`, the seven cells from prompt 25: Settings Difficulty (with Custom), Visual (new options), Controls (remapping); a phone-shaped frame (844 × 390) of a room with the touch overlay; the portrait card; a caption slip in play; the new title screen. Headless: `*{transition:none!important}` and a warm-up shot.
2. **Append** `## Neon art pass` to `review/prompts/25-settings-touch-access/summary.md`: what you painted, the critique rounds, check counts as printed.
3. `node review.mjs gallery`. Then stop.
