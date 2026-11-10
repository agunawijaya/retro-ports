# Prompt 05d — Four fixes from the owner's play

You are changing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 05c.** Four bugs the owner found while playing (2026-11-04). Claude Code has already found each cause, so this prompt says what is wrong and what fixed looks like. Written by Claude Code from the owner's reports, not by the architect. Decisions go in `game/NOTES.md` → *Owner fixes (05d)*.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`, `game/src/core/`.
- Change nothing else. Every existing check must still pass: `flow.mjs`, `platform-check.mjs`, `accordion-check.mjs`, `playthrough.mjs`, `rooms-check.mjs`, `themes-check.mjs`, `npm test`.
- Zero raster. Humanized code. No git commits.

## [LOGIC] 1. After Mimpi, the courtyard's grid is the wrong size

**Owner:** left idle in the courtyard, Mimpi plays a room; a click returns to the Halaman, but the wanderer's position has shifted. Steps and taps land on the wrong cells, so the Kolam and the elevator cannot be reached. It happens only after Mimpi.

**Cause:** `createRoomWorld` (`world/room-world.js`) sets the shared `board.rows` / `board.cols` to the dream room's size. Mimpi does not dispose the tower world, so back in the courtyard `getTowerWorld()` returns the same world with the board still at the dream room's size. `cellX` / `cellZ` / `cellAt` are then wrong for the 9 × 9 courtyard. After a real room this does not happen, because the room disposes the tower world and the next screen builds a new one, which sets 9 × 9.

**Fixed:** the tower world sets the board to 9 × 9 every time it is taken up again, not only when it is created (`getTowerWorld`). The garden editor (`board.rows = MAX_ROWS`) has the same exposure; check it and say what you find.

## [LOGIC] 2. Leaving a solved room, the wanderer jumps back to the start first

**Owner:** when a room is solved, the wanderer first goes back to the starting position, then to the last position, and only then walks out to the gate.

**Cause:** the departure walk (`buildExitScript` → `runScript` → `stroll`) starts from `actor`, the scripted walker's own position. Ordinary moves never update `actor`, so at the win it still holds where the arrival ended. The first `stroll` therefore animates from there. `restart`, `undo` and the QA hook `arrange()` do update it. That is why no check ever saw this: every tool solves rooms with `arrange()`.

**Fixed:** `actor` is the player's cell when the departure begins (in `win()`), or it is kept in step with every move. The departure starts from where the wanderer stands.

## [LOGIC] + [ART] 3. Riding down to the courtyard blinks

**Owner:** riding down to the Halaman while the camera is turned (facing a niche), the screen blinks. Why not just turn to the default view?

**Cause:** a ride to a floor ends with `goto('floor', …, { instant: true })` and the camera glides on. A ride to the courtyard ends with `goto('courtyard', { at: 'gerbang', fromElevator: true })`, the router's default veiled transition (the blink). The courtyard then cuts the camera to its default azimuth.

**Fixed:**
- During any ride whose destination is the courtyard, the camera's azimuth eases from the ride's azimuth to the default azimuth's nearest equivalent (π/4 + 2πk, never the long way round), with the same `easeInOutSine` progress as the platform. It arrives already facing the courtyard's way.
- The courtyard is entered with `{ instant: true }`: no veil, no blink. Its view equals `levelView(0)` (05b), so nothing moves at the switch.
- The wanderer is not snapped to the Gerbang's tile. They walk off the platform to it, through the torii, the reverse of how they board (`courtyard.js` `use('gerbang')` walks (0, 0, 1) → (0, 0, 0)). The courtyard's grid state is the Gerbang tile from the start; input waits until the walk ends.
- With reduced motion, the ride is unchanged, and the switch to the courtyard is the 0.3 s veil cut, as everywhere else.

## [LOGIC] 4. The basin's drop: when it falls

**Owner:** a sound repeats at a fixed rate, like noise. It should be random and occasional, as in Monument Valley.

**Cause:** `world/decor/basin.js` drops one drop every 1.8 s exactly, with `sound.drip()` on each. A large room has a dozen basins, each on its own fixed 1.8 s clock.

**Fixed (the timing, [LOGIC]):**
- Each basin waits a random interval between drops, from `env.rand` (seeded, so a room replays the same). Uniform between **4 and 12 s**, with a one-in-five chance of a quick second drop 0.35–0.6 s after the first, the way a spout sometimes lets two go.
- The visible drop keeps its shape. It forms at the spout over the last 1.2 s before it falls, falls for the last 0.45 s, and the ripple and `sound.drip()` come at the moment it reaches the water. Between drops the spout is dry (no drop shown).
- With reduced motion, as now: no drops, no sound.
- **Do not change `sound.drip()` itself** (`src/audio/sound.js`). Opus is rewriting the drip's voice during this run (§5); call it as `sound.drip()` with no arguments.

## [ART] 5. The drip's voice (Opus, during the [LOGIC] run)

`sound.drip()` today is a sine that falls from 1300 to 620 Hz over 60 ms, the same every time. Opus rebuilds it on how a water drop actually sounds, and adds a limit so a dozen basins never chatter. Not for the [LOGIC] run.

## [LOGIC] 6. Checks

- `tools/flow.mjs`, three new steps:
  - **Mimpi:** in the courtyard, `h.idle()`. After Mimpi has played a few moves, a click returns to the courtyard; press `4` (the Kolam). The settings card opens, and the wanderer's world position equals the cell the game state holds (`cellX` / `cellZ` of a 9 × 9 board, ±0.05).
  - **Departure:** solve a room by real key presses, replaying its stored solution through the keyboard, not `arrange()`. Sample the wanderer's position every frame from the win until the gate opens. It never moves more than one cell from where the last move ended before walking to the gate.
  - **Ride to the courtyard:** from a floor turned to niche 5, ride down to the courtyard. No veil element is shown during the arrival, and the camera's azimuth at the switch is within 0.01 rad of the default's equivalent.
- `npm test`: a unit test for the basin's interval drawing (bounds, the double drop's rate over 2,000 drops, determinism with a seed), if it can be tested without the DOM.
- Every check in *Hard rules* passes.

## Done when

- The owner's four cases are fixed and each has its check.
- `node tools/review.mjs audit` prints nothing; `.scratch/` is emptied of your own files.

## Deliverable — then STOP

1. `review/prompts/05d-owner-fixes/summary.md`: each fix with what was wrong, the change and its check result; the results of every check in *Hard rules*; the audit result; and *Left for ART* (§3's feel, §5).
2. No sheet from this run: Opus makes it after §5.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-04)

Model policy in `prompts/CLAUDE-CODE.md`. Argon's quota is out until about 2026-11-04 22:00, so the [ART] is Opus's. The causes above were found by Opus and are final for the crew.

| Order | Who | Does in 05d |
|---|---|---|
| 1 | **Flash** (agy, `-Scope logic`) | §1, §2, §3 (the logic: azimuth easing, the instant switch, the walk off the platform), §4 (the timing) and §6. |
| ‖ | **Opus**, at the same time | §5: `sound.drip()`'s voice and its rate limit, in `src/audio/sound.js` only. Then the review, the feel of §3, the sheet. |
| — | **Kimi**, then **Sonnet** (`engineer`) | Backup [LOGIC] if the Flash run fails once. |
| — | **Haiku** (`qa-scout`) | Starts the run, the one background wait, reads the done marker; at the end the final checks, the audit and the gallery. |

**Rules for running in parallel:**

- Opus owns `src/audio/sound.js` during this run. Flash does not edit it; anything it needs there goes into the summary as a request.
- Flash owns everything else the sections name. Opus does not edit those files until the run ends.
- Write no frame into `review/current/` and make no sheet. Scratch: Flash `.scratch/05d-*`, Opus `.scratch/05d-opus-*`; delete only your own.
- Notes: `game/NOTES.md` → *Owner fixes (05d)* is Flash's; *Drip voice* is Opus's.
