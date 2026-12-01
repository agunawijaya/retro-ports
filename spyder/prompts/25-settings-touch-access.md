# Prompt 25 — Settings, touch and gamepad, accessibility, the title screen

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs after 23.** May run **in parallel with prompt 24**: 25 owns the Settings card, `game/lib/input.js` (new or existing input code moved there), the touch overlay and accessibility options; 24 owns the Workshop, Ledger, Daily and High Scores. Both add to the title card — re-read `index.html` right before editing it. Sections are tagged **[LOGIC]** or **[ART]**.

## Read first

`DESIGN.md` §9 (all), §10, `ART-DIRECTION.md` §11, §12, §13 (performance budget), §15; `game/NOTES.md`; the Settings card in `game/index.html` and its code in `game/lib/screens.js`, `game/lib/progress.js` (`settings`), the input handling in `game/main.js` and `game/lib/hero.js`, `game/lib/audio.js`, `game/lib/particles.js`.

## Rules

As always: plain scripts, opens from disk, no per-frame blur, palette only, humanized code, images only via `review.mjs`/`.scratch/`, audit clean, no git commits. `regress.mjs` identical with default settings; `checks.mjs`, `flowtest.mjs` pass. Every new setting has a default that keeps today's behaviour.

## L1 [LOGIC] — Settings, complete against DESIGN §9.2

Audit the Settings card against §9.2 and fill what is missing; list what already existed. At least:
- **Difficulty:** Easy / Normal / Hard (exists) + **Custom 1–10** (a slider mapped onto the same spawn and speed scales `room-runtime.js` already uses; 4 = Normal).
- **Sound:** master, music (ambience bus), SFX (check they all exist and are saved).
- **Visual:** CRT toggle (off by default; a cheap cached scanline + vignette overlay, never a per-frame blur), glow intensity, screen shake, particles (exists), **reduce flashing** (caps the makeover sweep's brightness and the lamp flickers), **high-contrast HUD** (stronger card edges and darker ink).
- **Controls:** keyboard remapping (move, jump, drop, fire, weapon swap, pause) with conflict detection and "Reset to default"; **auto-fire** (hold aim, fires on its own at the weapon's rate); aim assist strength (exists as "gentle auto-aim" for keyboard? make it a 3-step setting).
- **Assist:** game speed 100 / 85 / 70 % (story balance unchanged at 100; a small "assist" mark on results when below 100, not counted for merit stamps or Daily).
- All saved in `progress.settings`, applied live.

## L2 [LOGIC] — Touch

- Detect touch (`pointer: coarse` or the first touch event). Show a touch overlay drawn as brass controls in the HUD's style: a left **thumb pad** (move left/right; push up = jump, down = drop), a right **aim-and-fire pad** (drag to aim, lift to stop; tap = one shot; with auto-fire on, holding fires), a weapon-swap button, the existing pause button.
- Phones: the stage keeps 16:9 and letterboxes; in portrait, a small card asks to turn the device ("The house is wider than that. Turn your phone.").
- Cards, map, scrapbook, workshop: every button large enough for a thumb (≥ 44 CSS px), swipe to turn scrapbook pages.
- QA: a check runs one room with synthetic touch events (move, jump, aim, fire) and clears a spider.

## L3 [LOGIC] — Gamepad

Gamepad API: left stick / d-pad move, A jump, B drop, right stick aim, RT fire, LB/RB weapon swap, Start pause; menus navigable with the d-pad and A/B. Hot-plug safe. A "Gamepad connected" toast in the HUD style, once.

## L4 [LOGIC] — Accessibility pass

- Every card and screen fully keyboard-navigable with a visible focus ring in the HUD style; Esc always backs out one level.
- `prefers-reduced-motion` honoured everywhere (cutscenes already do): no camera sway, no page-curl animation, shorter makeover sweep.
- Audio cues that carry information get an optional **caption** in a small paper slip (bulb about to cut, pot wobbling, boss phase sounds, the boiler kick): "Captions" setting, off by default.
- Colour is never the only cue: check the Nerve gauge, the weapon pressure dots, the work-order progress and the Daily modifiers; add a shape or text cue where needed.
- Report a short audit table (what was fixed, what was already fine).

## L5 [LOGIC] + [ART] — The title screen against DESIGN §9.1

Compare the title card with §9.1 ("Animated logo with subtle web/glitch effect; slow pan across the house exterior at dusk; Play, Settings, High Scores, How to Play, Credits"). Keep what is good; add what is missing:
- the house exterior at dusk (reuse the Front Porch / Prologue 4 painting at a wider crop, cached), a slow 40 s pan, one attic light flickering until the Attic is cleaned (then warm and steady; after The Wall, every window lit);
- the logo with a fine silk strand that catches the light now and then (no glitch noise — the anti-retro rule wins over §9.1's "glitch");
- the menu in a sensible order with 24's entries: Continue / New game, Free Play, Daily Job, Scrapbook, Workshop, Ledger, High Scores, Settings, How to Play, Credits (hide what is not yet open).

## A1 [ART] — Controls and options

- **Touch controls:** brass rings with engraved arrows and a knurled thumb nub; 70 % opacity, brighter when touched; never over the work-order card or the Nerve gauge.
- **Settings card:** the five tabs as index tabs on a manila folder (exists — extend the look to the new options: sliders as brass faders on a ruled scale, toggles as small brass switches).
- **Caption slips** and the **portrait card:** paper slips in the HUD style.

## Deliverable — then STOP

1. `makeSheet('25-settings-touch-access', …)`, seven cells: each Settings tab worth showing (Difficulty with Custom, Visual with the new options, Controls with remapping); a phone-shaped frame (844 × 390) of a room with the touch overlay; the portrait card; a caption slip in play; the new title screen.
2. `writeSummary('25-settings-touch-access', …)`: what already existed vs added, the accessibility audit table, check counts as printed, regress, flowtest, audit, who did what; any extra line written.
3. `node review.mjs gallery`. Then stop.
