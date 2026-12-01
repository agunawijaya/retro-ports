# Brief 19 fix 2 — Basement QA staging and two moved props (for `engineer`)

Found in the first render of the painted room. Opus is still painting `game/rooms/basement/art.js`, `game/lib/spider-types/shadow.js` and the map in `game/lib/house-map.js`: **do not edit those three.** Edit only `game/rooms/basement/room.js`, `game/lib/room-runtime.js` (QA staging only), `game/lib/progress.js`, `game/tools/checks.mjs`. Every value below is decided; if one is missing, stop and ask.

## 1. No Shadow Spider is ever staged

- `qa.states.blackout` calls `api.world.spawnCritter?.(…)`, which does not exist, so the frame has no spider. The staging API has `api.spawn(kind, opts)` (`room-runtime.js` ~2422).
- `qa.action.shadows` is ignored: `stageAction()` (~2365) only knows `strings`, `crawlers`, `eggs`, `hatchlings`.

Fix:

- **`stageAction`:** add `for (const s of a.shadows ?? []) spawn('shadow', { x: s.x, y: s.y, seed: s.seed ?? 500 })`, additive, next to the others. Then, after the staging steps, put each staged shadow in its staged pose: `x`, `y` as given, `opacity = s.opacity ?? 1`, `freezeTimer = 0.5`, `wasLit = true` (it is "caught in the light" for the frame; the clock is frozen after setup, so nothing recomputes it).
- **Basement `qa.action`:** `heroX: 560`; one shadow at `{ x: 1010, y: 720, opacity: 1, seed: 1923 }` (on the wall inside the bulb's pool, so it reads as *lit*); keep the string spider and the egg; drop the crawler (the frame is crowded at the stairs). `aimAt: { x: 1010, y: 700 }` so the beam runs onto it.
- **Basement `qa.states.blackout`:** `api.holdDirector()`, `api.setState('playing')`, hero on the floor at 600, `world.live.forceBlackout = true` and `bulbCut = true`, `bulbLevel = 0`; `api.aimAt(1100, 760)`; `const sh = api.spawn('shadow', { x: 1060, y: 905, seed: 1923 })`; `api.step(0.1)`; **then** set `sh.x = 1060`, `sh.y = 905`, `sh.opacity = 0.5`, `sh.freezeTimer = 0.5`, `sh.wasLit = true` (half in the head-lamp cone: the cone's lower edge crosses it). Stand-off from the hero is 460 px.
- **Dirty staging:** `qa.heroX.dirty` 200 → **560** (at 200 the hero stands under the NERVE gauge).

## 2. Two props moved clear of the work-order card

The HUD card covers x ≈ 1522–1868, y ≈ 35–318 (taller in this room, with the kick line). The prompt's window well (1500–1620 × 220–300) and garden door (y 260–420) sit under it, so the window clearing and the door unbolting — two makeover beats — could not be seen. New positions (the art already uses them):

- `WINDOW_WELL = { x: 1290, y: 220, w: 120, h: 80, cx: 1350, cy: 260 }` (feeds `layout.window` and `layout.lookout`).
- Web 6 (window well): `hub: [1350, 260]`, anchors `[[1290, 220], [1410, 220], [1410, 300], [1290, 300]]`.
- `GARDEN_DOOR = { x0: 1640, x1: 1800, y0: 360, y1: 520 }`.

No platform moves. Update the comments that quote the old numbers.

## 3. The map's "There's more house than you think." slip

House-map shows it once, using `progress.data.secretNoteSeen`, but `sanitise()` in `progress.js` drops that field, so it comes back on every reload; and the prompt wants it once **per newly opened room**. In `progress.js`: a `secretNotes: []` field (array of room ids) in the default data and in `sanitise()` (keep strings only), and two methods on the progress object: `secretNoteSeen(id)` → boolean, `markSecretNote(id)` → adds and saves. Opus will switch `house-map.js` to them.

## 4. Checks (prompt-19 section of `checks.mjs`)

- After `setup('blackout')`: exactly one alive critter of kind `shadow`, `opacity` between 0.3 and 0.7, `live.bulbCut === true`.
- After `setup('action')`: at least one alive `shadow` with `opacity >= 0.9`.
- `secretNotes` survives a save → sanitise round trip.

## Then

`node game/tools/checks.mjs`, then `node game/tools/regress.mjs` (no positional argument), one at a time; report the exact last lines. No git commits. One Run-log line in `briefs/19-basement.md`.
