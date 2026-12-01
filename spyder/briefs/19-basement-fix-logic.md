# Brief 19 fix — Basement logic found in review (for `engineer`)

Context: `prompts/19-basement.md` L2. Agy Flash built the [LOGIC]; Opus is repainting `game/rooms/basement/art.js`, `game/lib/spider-types/shadow.js` (draw only) and the map cellar in `game/lib/house-map.js` **at the same time**. **Do not edit those three files.** Edit only the files named below. No visual decisions: where a value is a look (colours, sizes), it is given here; if one is missing, stop and ask.

## 1. The bulb cut-out belongs in room.js, not art.js

Today the cut-out is computed inside `art.js`'s `lights()` on a fixed 13 s cycle (`t % 13`), with no sound. The prompt says: **cuts out every 11–14 s for 2.2 s, a 0.4 s warning flicker before, a click and a fizzle.**

In `game/rooms/basement/room.js`, `onUpdate`:

- Keep a timer on `world.live`. Each "on" stretch lasts a random 11–14 s (seeded: `S.createRng(1930)` created in `onStart`, so QA and tests are reproducible). Then 0.4 s warning, then 2.2 s cut, then a new random on-stretch.
- Publish on `world.live` every step: `bulbLevel` (0..1, the brightness the art multiplies the bulb by), `bulbCut` (true during the 2.2 s), `bulbWarn` (true during the 0.4 s).
  - Warning: `bulbLevel` flickers: `Math.sin(time * 36) > 0 ? 0.75 : 0.12`.
  - Cut: `bulbLevel = 0`.
  - On: `bulbLevel = 1`.
- Sounds: `fizzle` at the start of the warning, `click` at the moment it cuts, `click` (softer, 0.5) when it comes back.
- `world.live.forceBlackout === true` (the `blackout` QA state) holds `bulbCut = true`, `bulbLevel = 0` and stops the timer.
- Once the boiler is lit (`boilerLit`, or the makeover has started), the cycle stops: `bulbLevel = 1`, `bulbCut = false`, for good.
- `onUpdate` runs before the hero moves and only while playing; check that `live` exists on the frames the art reads it (the art falls back to `bulbLevel ?? 1`).

## 2. A per-room ambient hook in the runtime

`game/lib/room-runtime.js` line ~1400:

```js
const ambient = S.mix(S.moods.dirty.ambient, S.moods.clean.ambient, mk.mood);
```

Make it ask the room's art (then the room) first:

```js
const amb = (currentArt && currentArt.ambient) || room.ambient;
const ambient = amb ? amb(mk, live, t) : S.mix(S.moods.dirty.ambient, S.moods.clean.ambient, mk.mood);
```

Mention `ambient(mk, live, t)` in the header comment's list of art hooks (around line 25). No other room defines it, so every other room renders exactly as before — `regress.mjs` (no positional argument) must still print identical for the Living Room.

## 3. The missing sounds

`game/lib/audio.js` has no `clang`, `click`, `fizzle` or `thunk`; Flash's `world.sfx('clang')` plays nothing. Add four `case`s, built the same way as the existing ones (`this.noise` / `this.tone`), short and quiet:

| name | what it is | rough recipe |
|---|---|---|
| `clang` | a boot on a cast-iron door | triangle 180 Hz → 120 Hz, 0.35 s, plus a bandpass noise burst at 1400 Hz, 0.06 s |
| `click` | a bulb's filament switching | highpass noise 3000 Hz, 0.03 s |
| `fizzle` | a failing filament | bandpass noise 2200 Hz, q 4, 0.4 s, low gain (0.12) |
| `thunk` | a heavy bolt drawn back | sine 90 Hz → 50 Hz, 0.25 s, plus lowpass noise 400 Hz, 0.1 s |

## 4. The kick, made real

In `room.js`:

- First kick: `clang` and a **soot cough** — a small puff of dark particles from the door at (1530, 840). Use the runtime's existing particle helpers if `world` exposes one (look for `burst`/`airPuff`/`dust`; colour `P.soot`/`P.umber`); if it exposes none, add a small `world.puff(x, y, color)` that calls the existing burst helper — do not write a new particle system. Do **not** use `world.splat` (that is the olive goo splat for spider hits).
- Second kick, room not clear: the same clang + cough, kicks reset.
- Second kick, room clear: `roar` (exists), `completeGoal('kick-boiler')` — the runtime's `canFinish` then starts the makeover.
- Garden door unbolt: `thunk` once when `mk.doorUnbolt` first passes 0 (or at the `door` beat).
- Flash's `onLeave` sets `boilerLit = false` and `onStart` re-reads `isGoalComplete`; keep that.

## 5. Checks (`game/tools/checks.mjs`, the prompt-19 section)

Add, each **driven through play** (keyboard events or the runtime's input, not by setting fields):

1. In the Basement, hero placed at x 1530 on the floor, room not clear: press Down twice → `kick-boiler` not complete, makeover not started.
2. Same, with the room staged clear (kills = quota, webs torn): press Down twice → `kick-boiler` complete and the makeover starts (`game.state` / makeover flag, whatever the runtime exposes).
3. The bulb cycle: step the room 40 s of game time; record the cut starts; every gap between cut starts is 11.0–14.0 + 2.6 s, every cut lasts 2.2 s (±1 frame), and `bulbWarn` precedes each cut by 0.4 s.
4. `blackout` QA state: `live.bulbCut === true` and `live.bulbLevel === 0` after staging.

## Then

Run one at a time, machine idle: `node game/tools/checks.mjs`, `node game/tools/regress.mjs`. Report the exact last lines (counts). Do not run flowtest; `qa-scout` will, after the art lands. No git commits. Write a short "Run log" line to `briefs/19-basement.md` saying what you changed.
