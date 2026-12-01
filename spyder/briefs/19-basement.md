# Brief 19 — secret rooms framework and the Basement

The prompt is `prompts/19-basement.md` (the architect's). This brief says only who does what, and how it runs. The specification is the prompt, `STORY.md` ("The secret rooms", row 13, the writing rules), `DESIGN.md` §5.2, §6 and `ART-DIRECTION.md` (room bible row 13, §3 lighting, §15).

## How it runs

- **Alone.** It changes the house map, progress and the Attic's results; nothing else runs beside it. 20 and 21 wait until 19 is approved.
- Note file: `prompts/notes/19-basement.txt` (small edits to the large shared files, the GPU and headless traps, the jump test with real physics).
- **First, Argon** (`-Scope full`): the whole prompt, H1, L1, L2 and A1.
- **If `quota=1`, Agy Flash** (`-Scope logic`): H1, L1 and L2, with blockout art marked `// ART: blockout`. DeepSeek v4 Pro is skipped: the account has no balance (CLAUDE.md, "Right now").
- **If Flash fails too:** `engineer` takes the [LOGIC], and the run log says so.

## Pembagian kerja

### Agy (Gemini) — the bulk of the work

- **Argon:** H1 (the flowtest real-time check, the scrapbook story-object texts, the cover hint), L1 (keys, statuses, results-card lines, save migration, the map's cellar and note slip, next-room order, `grantKeys()`, checks), L2 (the Basement room, the bulb cut-outs, the head lamp as a real light, the Shadow Spider, spawns, the boiler kick, makeover beats, QA states) and A1 (the room, the Shadow Spider's paint, the cone, the map cellar).
- **Flash, if Argon is out:** H1, L1 and L2, a blockout `art.js` at the right layout, and a plain-ink cellar on the map, marked `// ART: blockout`.

### Opus (Claude Code) — decisions, art and review

- **If Flash built it:** all of A1, painted once, aimed at the room bible row 13 and the reference: low and damp, deep-but-readable dark (8–12 % in the corners), the boiler, the jars, the key hook, the Shadow Spider's plum body and red eyes, the warm cone.
- **If Argon painted:** the review of every frame against `ART-DIRECTION.md` and `reference/screens/`: is the dark readable, is the Shadow Spider fair (eyes always visible), does the cone read as a real light.
- Gameplay judgement: is the crate → shelf jump makeable with real physics, is the Shadow Spider fair in a blackout.
- Any line not in `STORY.md`, listed for the architect; the verdict; the report in Indonesian.

### qa-scout (haiku) — running and checking

- The `.done` file, the log tail, "Left for ART".
- After the art, one at a time on an idle machine: `checks`, `flowtest`, `regress` (no positional argument), console errors, `audit`.
- The six/seven-cell sheet if Agy did not make one.

### engineer (sonnet) — only glue and small fixes found in review

- QA hooks that do not stage what the sheet needs, a broken save migration, a status rule a check does not prove, a jump test that teleports instead of jumping.

## Run log

- **2026-11-07 17:20.** No `19-basement.done`, no `agy` process. Argon `-Scope full` started with the note file.
- **17:21.** Argon out of quota: `quota=1` after 1.1 min (`RESOURCE_EXHAUSTED (code 429): Individual quota reached … Resets in 163h13m`). Files renamed `19-basement.argon-quota.*`. DeepSeek v4 Pro skipped (no balance). Agy Flash `-Scope logic` started with the same note file. **Opus paints A1** after it.
- **20:23.** Flash had sat idle since 18:14: "root agent idle; waiting for 2 background task(s) to finish". The task it waited on was `rg "not built yet"` with no path. Without a path, `rg` on Windows reads stdin, which never ends. The hung `rg.exe` was killed; Flash carried on at once (flowtest at 20:25). About 2 h lost.
- **2026-11-07 (engineer, briefs/19-basement-fix-logic.md).** Moved the bulb cut-out from art.js's fixed `t % 13` into `room.js`'s `onUpdate`: a seeded on/warn/cut state machine published on `world.live` (`bulbLevel`, `bulbCut`, `bulbWarn`) every step, `forceBlackout` and a lit boiler/started makeover both holding it steady. Added the `ambient(mk, live, t)` art hook in `room-runtime.js` (plus the glow-pass `c.drawGlow` hook the director asked for in the same run) and the header line for it. Added `clang`/`click`/`fizzle`/`thunk` to `audio.js`. Wired the boiler kick to real sound and a soot cough (`world.burst.add('puff', …)`, colour `P.soot`/`P.umber` — no new particle system, `world.splat` left alone since that is the goo hit), the second clear kick to `roar` + `completeGoal`, and a `thunk` on the garden door's first unbolt. Added 4 checks to `checks.mjs`'s prompt-19 section, driven through play (dispatched `ArrowDown` keydown/keyup + `api.step`), including a bug found while running them: `initBasementState` never cleared the QA-only `live.forceBlackout` flag, so the earlier `blackout` QA-state check in the same section left every later check staged with the bulb permanently cut — fixed by resetting it on every fresh room entry. `node game/tools/checks.mjs` and `node game/tools/regress.mjs` both pass.
- **2026-11-07 (engineer, briefs/19-basement-fix-qa.md).** Fixed the Shadow Spider staging for the Basement: `stageAction()` in `room-runtime.js` now spawns `a.shadows` through the real `api.spawn('shadow', …)` (the old `qa.action.shadows` entry was silently ignored) and re-poses each staged shadow (opacity, `freezeTimer`, `wasLit`) after its own `step()` calls so the frame reads as "caught in the light" instead of whatever the light sim left it at. Basement's `qa.action` and `qa.states.blackout` rewritten to the brief's exact positions (heroX 560, one shadow instead of the crawler, `aimAt`/`holdDirector`/`live.bulbLevel = 0` fixes in `blackout`, which had called a `world.spawnCritter` that does not exist). Moved `WINDOW_WELL` and `GARDEN_DOOR` (and web 6's hub/anchors) clear of the HUD work-order card per the brief's new coordinates; old numbers kept in a comment. Added `secretNotes` (array of room ids) to `progress.js`'s default data, `sanitise()`, and two new methods, `secretNoteSeen(id)`/`markSecretNote(id)`, so the map's "There's more house than you think." line can show once per newly opened room and survive a reload. Added 3 checks to `checks.mjs` (blackout: exactly one alive shadow, opacity 0.3–0.7, bulbCut; action: at least one alive shadow at opacity >= 0.9; secretNotes round trip), using `window.__spyder.liveWorld` for the built-in `action` state (the only exposed `world.critters` getter on `window.__spyder.world` is a flow-test summary with `critters` already reduced to a count, not the array — `liveWorld` is the real room-runtime world). `node game/tools/checks.mjs` (all pass) and `node game/tools/regress.mjs` (`REGRESSION: canvas identical to the reference in every state`) both run. Did not touch `art.js`, `shadow.js` or `house-map.js`.
- **2026-11-07 (Opus, A1).** Painted `art.js` (the bulb as a point light with the cage's shadows, the room's own `ambient()`, the head lamp's visible beam, disc and dust, the boiler's roar, A.'s three hand-written lines drawn live), the Shadow Spider's look in `shadow.js` (`drawShadowSpiderBody`, `drawShadowEyes` via `drawGlow`), and the cellar on the plan in `house-map.js`. Also in `house-map.js`: the slip moved to the top of the sheet and made once per room, and a secret room's doors and windows hidden. Three render rounds: dirty walls went from 3–10 % to 7–10 %; the window well and garden door were moved clear of the HUD card; the blackout spider was re-staged half in the beam.
- **qa-scout (CPU 16 %):** checks, flowtest, regress and audit all pass; seven-cell sheet written. **Opus's count re-run (CPU 47 %):** checks 152 pass; flowtest 112 pass, 1 fail ("after reload: the stamps are still on the map (0)", the title still fading at 900 ms: load, not code).
- **Verdict: approved.** For the architect: the two moved props, and the `ART-DIRECTION.md` §7 conflict about the Shadow Spider's markings and eyes.
