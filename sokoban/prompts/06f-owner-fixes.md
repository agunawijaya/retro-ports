# Prompt 06f — Three defects from the owner's play (2026-11-10)

You are working on the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Small.** Not from the architect: the owner reported these after playing, and Claude Code (Opus) traced each one to its cause before writing this. Decisions go to `game/NOTES.md` → *Owner fixes (06f)*.

## Pembagian kerja

| Part | Who | Why |
|---|---|---|
| §1 the ride's zoom near the base stone [ART] | **Opus** — already done, do not touch | camera feel; Argon out of quota until about 2026-11-13 |
| §2 solved floors' halos on the young towers [ART] | **Opus** — already done, do not touch | lighting; Argon out |
| §3 undo leaves a lantern lit [LOGIC] | **Flash** via agy (`-Scope logic`) | rules and state; Kimi then Sonnet if this run fails once |
| Starting agy, the one wait, the `.done` file and the log | **Haiku** (`qa-scout`) | |
| The one review and the report to the owner | **Opus** | |

**For the Flash run:** §1 and §2 are finished in `src/world/tower-views.js` and `src/render/tower.js`. There is no blockout to build for them and nothing in those two files to change. Your work is §3 and §4 only.

## Hard rules

Do not modify `reference/`, `docs/`, `original/`, `src/core/`, `src/world/tower-views.js`, `src/render/tower.js`. Nothing else on screen changes. All existing checks pass unchanged. Humanized code that reads like the file around it; no git commits. **Quote only real output**: every tool line in the summary is copied from the terminal.

## [ART] 1. The ride is jerky near the base stone (Menara Benih, Menara Tunas) — done by Opus

What the owner saw: the elevator moves smoothly in Menara Hening and in fits and starts in the young towers.

What it was: between the base stone and the first floor stone, `levelView` re-ran `homeFraming` every frame from the *moving* anchor. That function widens the frame in 4 % steps until the bridge home is on screen, so the camera's half-height jumped (measured: 5.39 → 5.54 → 5.46 → 5.36 …, six jumps in five seconds of a 0 → 5 ride), and the camera's height with it. Rides between floor stones were already smooth, in the same way as Menara Hening's. Fixed by measuring the home framing once, at the base stone.

## [ART] 2. The halos of solved floors are cut off (Menara Benih, Menara Tunas) — done by Opus

What the owner saw: the light of finished rooms' lanterns is cut off in the young towers and fine in Menara Hening.

What it was: the far halos (`THREE.Points`, sized in pixels) were 1.5 world units across in every tower, though young-tower lanterns are drawn at 0.6, and their height was scaled twice (0.19 instead of 0.31). At a 1.2 pitch a halo that size reaches past the underside of the stone above, which cuts the square sprite off along a straight edge, and neighbouring halos run into one band. Fixed by scaling the halo with the lantern (and with the title's 0.52 tower scale).

## [LOGIC] 3. Undo leaves a lantern lit (all three towers)

What the owner saw: push a lantern onto its pedestal, it lights; undo until the lantern is back on a plain tile; it **stays lit**.

What it is: `undo()` in `src/screens/room.js` starts a `rewind` move and plays the unchime (or chime), but nothing ever calls `setLit` on the object it moves back. When the rewind ends (`m.p >= 1` with `m.kind === 'rewind'` in `update()`) the move is simply cleared. A push forward sets the light in `finishMove`; the rewind has no equivalent. It has been like this since prompt 05 (`git show HEAD:sokoban/game/src/screens/room.js`), so it affects every tower and every theme.

What "fixed" means:

- When a rewind ends, every object in `m.rewound` shows the light its landing cell gives it: `setLit(true)` on a target, `setLit(false)` off one. Both directions: undoing a push that lit a lantern puts it out; undoing a push that took a lantern *off* its pedestal lights it again.
- The light changes when the object arrives, as a forward push does, not before it starts moving back.
- `undo-restart`, `restart` and `replay` already set every light from the state; leave them as they are.
- No change to the sounds: the unchime/chime at the start of the undo stays.
- HUD counts and `game.state.solved` already come from the state; check they agree with what is lit after an undo.

## 4. Checks

- Add to `tests/room.test.js` (its fake objects already spy on `setLit`): push onto a target → lit; undo → the rewind runs to the end → `isLit` false. And the other way: push off a target → unlit; undo → lit. Also an undo queued during a push.
- `npm test`, `node tools/flow.mjs`, the three playthroughs (`node tools/playthrough.mjs`, `--tower benih`, `--tower tunas`): all pass. Paste their real last lines into `review/prompts/06f-owner-fixes/summary.md`.
- No sheet: §3 changes nothing a still frame shows. Opus checks §1 and §2 itself.
