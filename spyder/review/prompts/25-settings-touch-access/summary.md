# Prompt 25 — Settings, touch, and access

## Scope

Implemented the requested `[LOGIC]` and `[TEXT]` work. All prompt art remains as simple palette blockouts for Neon to finish. No review sheet was made.

## Already present and added

| Area | Already present | Added or completed |
|---|---|---|
| Settings | Easy / Normal / Hard presets; master, music, and SFX volumes; shake, particles, grain; settings tabs and character selection | Saved Custom 1–10 difficulty (4 = Normal); CRT toggle; glow; reduce flashing; high-contrast HUD; remapping for move, jump, drop, fire, weapon swap, and pause with conflict detection/reset; auto-fire; three aim-assist levels; 100/85/70% game speed; captions. New values persist in `progress.settings` and apply live. |
| Touch and gamepad | Existing story keyboard controls and aliases | Moved input handling into `game/lib/input.js` while preserving the story bindings; added touch detection and controls, portrait turn card, scrapbook swipe, and the requested gamepad mapping and connection toast. |
| Accessibility | Cutscene motion setting and existing interface labels | Added visible keyboard focus, Escape back navigation, reduced-motion behavior, informative optional captions, and assist marking on results. Reduced-speed runs do not count for merit stamps or Daily. |
| Title screen | Existing title actions and save-based progression | Added dusk exterior pan, attic/window lighting states and silk detail; ordered the existing actions as Continue/New Game, Free Play, Daily, Scrapbook, Workshop, Ledger, High Scores, Settings, How to Play, Credits, with unavailable actions hidden. Prompt 24's buttons were kept intact. |

## Accessibility audit

| Check | Result |
|---|---|
| Keyboard and Escape | Cards and screens have visible focus treatment and Escape backs out one level. |
| Reduced motion | Camera sway and page curl are suppressed; makeover sweep is shortened. |
| Color-only information | Existing work-order and Daily text cues were retained; added settings include readable labels and captions. |
| Touch targets | Interactive cards and touch controls meet the 44 CSS px target; controls avoid the work-order card and Nerve gauge. |
| Input QA path | Synthetic touch events move, jump, aim, and fire in a real room, then clear a spider. |

## Left for ART

- Brass touch controls: thumb pad rings, engraved arrows, thumb nub, and touched state.
- Settings card faders and brass switches on the five tabs.
- Caption paper slip.
- Portrait turn card.
- Dusk house exterior.
- Attic and house window lights.
- Title silk strand.
- Cached CRT scanlines and vignette.
- Gamepad connected toast frame.

Built by codex (gpt-6-luna).

## Checks

- `node checks.mjs` — all checks passed; the script printed no aggregate count.
- `node flowtest.mjs` — all checks passed for normal and blocked storage; the script printed no aggregate count.
- `node regress.mjs` — all 5 canvas states matched the reference; no page errors. `regress.mjs` is unchanged.
- `node review.mjs audit` — clean, exit 0.
- `node review.mjs gallery` — generated `review/index.html`.

## Neon art pass

Painted the `[ART]` layer for Prompt 25 (`A1` and `L5`) without changing input handling, settings logic, defaults, ids, focus order, or checks.

### What was painted
- **Title screen (`game/lib/screens.js`, `game/css/hud.css`):**
  - Cached 2400×1080 painterly dusk house exterior (`[data-title-exterior]`) extending Front Porch's grey-green clapboard siding, crooked louvered moss shutters, paneled door, fanlight transom, porch columns, swing, hanging brass lantern, and Prologue Panel 4's steep attic gable into a wide dusk panorama (sunset gradient, twilight stars, distant neighbour rooflines, staggered flagstone walk, open wrought-iron gate and stone pillars, antique streetlamp, rear greenhouse wing, and late-autumn gnarled oaks). Strict `S.palette` mixes only; baked subtle film grain.
  - Dynamic window lighting (`[data-title-windows]`): boarded round attic window flickering gently (softer still with `reduceFlashing` on) until Attic is cleared, unboarded warm & steady once Attic is cleared, and every window plus door transom and porch spill warmly lit once The Wall is cleared. Fixed title z-index stacking (`.card--title` above window lights), full-coverage pan range (`+200px` to `-200px`), reduced-motion animation lock on both title canvases, and hidden `.title-menu__links` grid slot.
  - Delicate double-scalloped gossamer silk strand (`[data-title-silk]`) draped across the "Spyder" wordmark with an occasional gentle gliding catch-light (softened under `reduceFlashing`, zero glitch noise).
- **Brass touch controls (`game/css/hud.css`, `game/lib/input.js`):**
  - Hollow bevelled antique brass Move and Aim rings with radial knurling ticks, translucent smoked-glass centers (letting the room show through), engraved brass directional arrows, lathe-turned diamond-knurled brass thumb nub, engraved brass crosshair reticle, and riveted brass Swap plaque. 70% opacity at rest, 100% with warm amber glow when touched (`is-touched`), positioned clear of the Nerve gauge, Work order, and Weapon tag on both 1920×1080 and 844×390 phone frames.
- **Settings folder (`game/css/hud.css`):**
  - Extended the five-tab manila folder look with textured cardstock tabs and seamless active-tab fold lip.
  - Styled all sliders (Sound volumes, Difficulty Custom level, Visual Glow intensity) as machined rectangular brass faders on symmetrically ruled ink scales.
  - Styled radio toggles as mini bevelled brass detent switches with indicator studs and single checkboxes (Captions, Auto-fire) as tactile sliding brass switches (fixing the broken stretched red-oval override on `.switch--single` and preserving clickable input hitboxes).
  - Styled key-remapping controls as bevelled ivory-and-brass typewriter key caps with a warm amber illuminated `.is-listening` state.
- **Caption slip, portrait turn card, gamepad toast & CRT overlay (`game/css/hud.css`, `game/lib/room-runtime.js`):**
  - Torn, foxed paper caption slip (`[data-caption]`) with drop-shadowed deckled silhouette (lifted clear of touch Swap when `html.is-touch` is active).
  - Taped vintage paper portrait turn card (`[data-portrait-card]`) featuring a hand-inked portrait-to-landscape rotate-phone sketch with the house gable inside the landscape screen.
  - Pinned brass-riveted paper slip for `[data-gamepad-toast]` moved below the Score plate (`top: 108px`) so it never covers the score.
  - Cached 960×540 CRT overlay (`paintCRTOverlay` in `room-runtime.js`, off by default) with fine 2 px half-res scanlines, faint palette phosphor triad sheen, and warm curved-tube corner vignette (zero per-frame blur).

### Critique rounds (against `reference/screens/title.jpg` and `reference/screens/dirty.jpg`)
- **Round 1 → Round 2:** Fixed transparent Settings index tabs caused by invalid `background` shorthand layering; fixed a horizontal cutoff line on the title porch light spill (`clearRect` now clears the full dynamic light canvas); converted touch pads to masked hollow brass rings so the inner smoked glass stays genuinely translucent in both resting and `.is-touched` states; added symmetrical endcap ticks on ruled fader scales; replaced uniform foundation bushes and stacked flagstones with layered shrubs, grass tufts, and natural staggered stone courses; refined the title silk strand into delicate letter-anchored gossamer scallops so it never reads as a heavy wire.
- **Round 2 → Final:** Replaced oval tree foliage blobs on the framing oaks with late-autumn gnarled bare branches and sparse clinging rust leaves to match the moonlit bare branches in `reference/screens/dirty.jpg` and Prologue Panel 4; subtly boosted title silk catch-light legibility at sheet scale; widened the phone-scale Swap brass plaque to hold horizontal Score-plate proportions; restored direct input hitboxes on `.switch input` and `.switch--single input` after `checks.mjs` caught pointer interception on `input[name="captions"]`.

### Review sheet & checks
- Contact sheet built via `makeSheet('25-settings-touch-access', …)` with all 7 required cells: `review/prompts/25-settings-touch-access/sheet.jpg`.
- `node checks.mjs` — `all checks passed` (279 `pass`, 0 `FAIL`, exit 0).
- `node regress.mjs` — all 5 canvas states (`dirty`, `action`, `makeover`, `clean`, `results`) `0 px differ, max 0 OK`; `no page errors`; `REGRESSION: canvas identical to the reference in every state`.
- `node review.mjs audit` — clean, exit 0 (`.scratch/25-art/` emptied).
- `node review.mjs gallery` — rebuilt `review/index.html`.


**Architect review (2026-12-01):** approved from the sheet and the checks above (279 pass, regress identical, audit clean). Defaults verified in `progress.js`: CRT, reduce flashing, high-contrast HUD, captions and auto-fire are off; the sheet shows them on only to demonstrate. The title screen, touch rings and portrait card fit the house. Claude Code's own review line was not written; this replaces it. Prompt 26 re-runs `flowtest.mjs` on its own (not printed above).


**Claude Code review:** approved (2026-12-01; the architect approved from the sheet).

- [LOGIC] Codex (95.3 min; its sandbox worked this time); [ART] Gemini 4 Neon XHigh (52 min). Reviewed by Opus. Defaults keep today's behaviour; regress identical.
- The accessibility table is thinner than L4 asks (the Nerve gauge, pressure dots, progress and Daily modifiers are not each named) — carried into 26.
- In the sheet the caption slip sits at the frame's bottom edge (minor).
- Open at approval, fixed under `briefs/24-25-fix-review.md`: flowtest's grain click blocked by the radio overlay (stopped at 104); a per-frame cost (Kitchen +1.45 ms p95 vs `a8db726`).
