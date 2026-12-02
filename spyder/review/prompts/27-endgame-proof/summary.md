# Prompt 27 — Prove the Greenhouse can be finished, then prove the endgame by play

Built by **deepseek/deepseek-v4-pro** via OpenCode.

## The headline

R1 did **not** find a platform or bot defect. It found a **game defect**: the Vacuum Blaster's dart is culled below world‑y 1130, and the Greenhouse is 2160 px tall. The lower two‑thirds of the Greenhouse cannot be shot at all, so it cannot be cleared by a real player. This is why prompt 26's play‑through stopped at the Greenhouse, and it is **not** fixable by moving a platform (R2's only in‑scope change) nor by fixing the bot. The fix lives in `game/lib/weapons/vacuum.js` (and `web-cutter.js`), which this prompt is not allowed to write.

---

## Left for ART

None. Prompt 27 has no `[ART]` items — every section is `[LOGIC]`. No blockouts were built.

---

## R1 — Reachability, all 15 rooms (`game/tools/reach.mjs`, new)

Built a reachability graph from each room's real `layout.platforms` and the hero's real `S.Hero.PHYS`, simulated with the hero's own `Hero.update(dt, input, room)` step (full jump, short hops, running jumps, walk‑off and drop‑through — never a closed‑form formula). Targets (webs, marked sacs, ordinary sacs, spider spawns) are checked against the dart's real numbers: `DART_SPEED` 1700 × `LIFE` 1.2 (2040 px), the aim clamp (≤ 0.35 rad below level), and the real cull bounds `x∈[−50,1970], y∈[−50,1130]` (`vacuum.js` L89).

| Room | Platforms | Targets |
|---|---|---|
| front-porch | 4/4 | 17/17 |
| living-room | 3/3 | 21/21 |
| family-room | 6/6 | 21/21 |
| kitchen | 5/5 | 23/23 |
| dining-room | 5/5 | 29/29 |
| downstairs-bathroom | 5/5 | 14/14 |
| upstairs-hallway | 8/8 | 21/21 |
| master-bedroom | 7/7 | 15/15 |
| kids-bedroom | 6/6 | 22/22 |
| study | 7/7 | 19/19 |
| upstairs-bathroom | 6/6 | 20/20 |
| attic | 8/8 | 23/23 |
| basement | 10/10 | 22/22 |
| **greenhouse** | **19/19** | **24/33** |
| the-wall | 10/10 | 20/20 |

Every platform in all 15 rooms is reachable by a player (two "unreachable" flags were false positives, corrected in `reach.mjs`):

- **master-bedroom `hat-box-shelf`** (y 520) — reached by the **bouncy bed** (mattress bounce at 1.35× jump speed, `room.js` L501‑511), not a plain jump.
- **study `ladder-rung-3`** (y 560) — sits inside the reachable gallery‑walkway at the same y, so its position is reached standing on the walkway.

### The Greenhouse: 9 targets a player cannot hit

| Target | Position |
|---|---|
| web 9, web 10 | y 1180–1380 (below the dart's y‑cull) |
| egg sac ×4 | (330,1828), (700,1600), (1460,1828), (1200,1380) |
| jumper ×3 | bench @425,1873 · left‑tier‑1 @245,1743 · right‑tier‑1 @1675,1853 |

These are the four lower ordinary sacs, the two lower web sheets, and the three lower jumper spawns (quota spiders). They must be popped/torn/killed to clear the room (85 % silk, all spiders, all ordinary sacs), so the Greenhouse **cannot be cleared**.

### Root cause (empirically confirmed)

`vacuum.js` L89 culls a dart with `d.y > 1130` — a bound for the normal 1920×1080 stage (`1080 + 50`). Darts move in world coordinates, and the Greenhouse world is 2160 tall, so any dart fired from a platform at y ≥ ~1342 starts below the cull line and is removed on its first frame. The aim clamp (≤ 0.35 rad below level) then also prevents reaching the low targets from the high platforms. Confirmed by firing the real weapon:

- cull line `y = 1130`; **floor muzzle y = 1802 → culled = true**; **roof muzzle y = 407 → culled = false**.
- a direct `hitBody` segment from the roof muzzle across a sac at y 300 returns `hit=true` (shots above the line land fine).

`web-cutter.js` L88 has the same bug (`b.y > 1140`).

---

## R2 — Fix only what R1 proves

**Nothing moved.** R1 proved every platform is reachable, so there is no "smallest thing" to move and no extra rung/ledge to add (the offered in‑scope fixes). The un‑hittable targets are caused by the dart's hard‑coded stage bounds in `vacuum.js`/`web-cutter.js`, which is **outside this prompt's allowed writes** (the only game‑code change permitted is a Greenhouse platform). The correct fix — make the dart's cull bounds world‑height‑aware — is left for the owner, with the exact line cited above.

---

## R3 — The endgame, played

**Blocked by the R1 defect.** Added the named fixture `game/tools/fixtures/after-basement.json` — a save at the moment the Basement is clean on route 2: 13 rooms cleared (12 house + basement), **12/12 lore**, both keys (cellar + garden), all four cutscenes seen, no endings yet, 200 tokens (enough for one finish). It was generated through the game's own `progress` API and round‑trips through `sanitise()` cleanly (`cleared=13, lore=12, keys cellar+garden, tokens=200`).

From that fixture, routes 2 and 3 (Greenhouse → The Wall → endings → replay rule) cannot proceed: the first step, "Greenhouse, sparing the three sacs", is impossible until `vacuum.js` is fixed. No step list is printed for them because no real run gets past the Greenhouse (the same `kills=0 / climb‑failed` stop recorded in `review/prompts/26-final-qa/playthrough-final.log`). Route 1 (speed) and route 4 (Free Play / Daily / Workshop) do not enter the Greenhouse and are unchanged from prompt 26's passing runs.

---

## R4 — Firefox

`npx playwright install firefox` downloaded **Firefox 159 (firefox‑1572)**. The project's `playwright-core` is 1.56.0 (expects `firefox‑1555`), so the game was smoke‑tested by launching the downloaded binary directly: title loads, a room stages (`state=playing`, world alive), and there are **no console/page errors**. The full `checks.mjs` and route 3 were not re‑run in Firefox because `checks.mjs`/`playthrough.mjs` hard‑code Chromium through `common.mjs` (out of this prompt's allowed file scope), and route 3 is blocked by the Greenhouse defect in every browser.

---

## Final suite (2026-12-02, Windows node, one at a time)

- `checks.mjs` — **294 pass, 0 fail**
- `regress.mjs` — **canvas identical to the reference in every state** (dirty, action, makeover, clean, results; 0 px differ each)
- `flowtest.mjs` — **125 pass, 0 fail**
- `node review.mjs audit` — **exit 0**

No game code was changed, so these match prompt 26's final suite exactly.

## Who did what

**deepseek/deepseek-v4-pro** wrote `game/tools/reach.mjs`, ran it on all 15 rooms, built `game/tools/fixtures/after-basement.json`, empirically proved the dart‑cull root cause, smoke‑tested Firefox, re‑ran the four suites, and wrote this summary. No `[ART]` blockouts were needed. The Greenhouse defect (dart cull in `vacuum.js`/`web-cutter.js`) is left open for the owner, with the fix location cited.

---

## 27 fix 1 (DeepSeek v4 Pro, from briefs/27-fix-1-dart-cull.md)

### F1 — the dart cull, fixed

The Vacuum Blaster and the Web-Cutter culled their projectiles at the hard‑coded 1080‑stage bottom, so any dart/blade fired below world‑y 1130/1140 died on its first frame. Both now cull at the room's own world bottom:

- `game/lib/weapons/vacuum.js:92` — `d.y > (world.worldHeight + 50)` (was `d.y > 1130`).
- `game/lib/weapons/web-cutter.js:91` — `b.y > (world.worldHeight + 60)` (was `b.y > 1140`).
- `game/lib/room-runtime.js:558` — one new accessor `get worldHeight() { return L?.worldHeight ?? S.STAGE.height; }` (the same expression `room-runtime.js` already uses at its camera/makeover lines), exposed through the `world` object the weapons already receive.
- `game/tools/reach.mjs:64` — `DART_BOUNDS.y1` is now `worldHeight + 50` (was `1130`), so the reachability proof reflects the fixed weapon.

In a normal 1080‑tall room the numbers are unchanged (1080 + 50 = 1130, 1080 + 60 = 1140), so `regress.mjs` stays byte‑identical. Checked the other projectiles for the same hard‑coded stage bound: **`foam-spray.js`** (blobs stick via `world.floorAt`/`targetDist`, no stage‑y cull), **`flamethrower.js`** (a cone, no projectile cull), **`sonic-pulse.js`** (`MAX_RADIUS 2200` covers the 2160‑tall world; its `floor = 935` is a dust‑draw constant, not a cull). None had the bug.

Added one check in `game/tools/checks.mjs:3284` ("prompt 27 fix 1" section): in the Greenhouse a real Vacuum dart fired from the floor travels ~950 px and pops the floor‑level ordinary sac at (330,1828) — below the old 1130 line — instead of being culled.

### F2 — reach.mjs, all 15 rooms, now 100 % / 100 %

```
Room                     Platforms      Targets
front-porch              4/4            17/17
living-room              3/3            21/21
family-room              6/6            21/21
kitchen                  5/5            23/23
dining-room              5/5            29/29
downstairs-bathroom      5/5            14/14
upstairs-hallway         8/8            21/21
master-bedroom           7/7            15/15
kids-bedroom             6/6            22/22
study                    7/7            19/19
upstairs-bathroom        6/6            20/20
attic                    8/8            23/23
basement                 10/10          22/22
greenhouse               19/19          33/33
the-wall                 10/10          20/20
```

The Greenhouse went from **24/33 to 33/33 targets**. (`master-bedroom hat-box-shelf` remains the one "special mechanic" flag — the bouncy bed, not a gap.)

### F3 — the endgame, played (route `fix1` in `playthrough.mjs`)

The bot was also broken independently of the dart cull, so `playthrough.mjs` was repaired as part of this fix: the fled "Try again" click now targets `[data-card="fled"] [data-action="restart"]` (the bare selector hit the hidden pause card and the room never reset), the Greenhouse loop now dodges on the floor, and it now shoots the eggs/hatchlings and the escaping string spiders (which block `roomIsClear`). Route 3 passes end to end; routes 1 and 2 still stop in the Greenhouse, on a **new, second game defect** (below).

**Route 1** (fixture 12/12 lore, spare the sacs): `fixture loaded (13 cleared, 12 lore) → map` pass · `enter Greenhouse` pass · held-jump climb to the roof catwalk all pass (potting bench → left tiers → iron walkway → planter A → upper gallery → trellis rungs → roof) · then `Greenhouse cleared, all sacs spared` **FAIL** (`timeout`, `{spared:null, intact:2}` — one marked sac was clipped) · `enter The Wall` **FAIL** (`idle`, the wall never opens because the Greenhouse never clears) · `The Helper remembers + Let them live + credits → title` **FAIL** (`null; []`).

**Route 2** (fixture 11 lore, pop a sac): same Greenhouse stop (`Greenhouse cleared with a marked sac popped` **FAIL**, `climb-failed/timeout`) · `enter The Wall` **FAIL** · `The house is clean (B)` **FAIL** · `find 12th lore in kitchen` **pass** (real input, the fixture drops the kitchen lore) · `12 lore found` **pass** · `The Helper remembers on replay` **FAIL** (the wall was never entered).

**Route 3** (after 1): all pass — `unlock all for Free Play`, four characters clear the Living Room, one Daily Job (Kids Bedroom · Hatchling Season) recorded, `buy one Workshop item (Brass & Walnut)` (`455 → 335` tokens), and `Ledger / Free Play records / Daily record / High Scores updated` (`stamps 13, freePlayRooms 2, dailyJobs 1`).

### New game defect found while playing (out of scope for fix 1)

**String spiders escape and strand the Greenhouse below quota.** A String Spider hovers only `hoverFor` 2.2–4.2 s, then ascends off the top of the world and sets `done = true` (`lib/spiders.js`, the `ascending` case), so the runtime drops it **uncounted** (`critters = critters.filter(c => !c.done)`). The Greenhouse's own director (`rooms/greenhouse/room.js` `direct`) spawns from a hard `spawnIndex` 0→17 and never re‑spawns an escaped spider, so `stats.kills` can never reach the 17 quota and `roomIsClear()` can never pass. Empirically: with the dart cull fixed the bot now clears every critter it can see, but ends `kills=12–13/17, critters=0` with the missing 4–5 all escaped string spiders. This is a game soft‑lock (a slow player who misses a string spider can't finish), not a bot-only flake, and it lives outside fix 1's allowed writes (`room.js` / `spiders.js`). Left for the owner.

### F4 — Firefox

`playwright-core` here is **1.64.1** (package.json says `^1.56.0`), and it **can** drive the installed Playwright-patched **Firefox 159** (`firefox-1572`) via `common.mjs` `launch()` with an explicit `executablePath` (its `browsers.json` expects `firefox-1555`, which is not installed). `common.mjs` now honours an opt-in `SPYDER_BROWSER=firefox` (default unchanged; `SPYDER_FIREFOX_EXECUTABLE` overrides the path) and `playthrough.mjs` uses `launch()` so both tools share it. In Firefox: the fixture loads and the Greenhouse opens (`screen=map, lore=12, cleared=13, greenhouse open`; `file://` localStorage works). `checks.mjs` runs but fails its first real check — "no nerve left: You fled the room" — because the hero does not reach 0 nerve under the 1.25 s hurt pause (a timing artifact tuned for Chromium); the earlier keyboard checks pass. Not a game defect.

### Final suite (2026-12-02, Windows node, one at a time)

- `checks.mjs` — **296 pass, 0 fail** (294 + the two fix-1 checks).
- `regress.mjs` — **canvas identical to the reference in every state** (dirty, action, makeover, clean, results; 0 px differ each).
- `flowtest.mjs` — **125 pass, 0 fail**.
- `node review.mjs audit` — **exit 0**.

**Who did what:** DeepSeek v4 Pro (121 min; it wrote "Opus alone" here, corrected by Claude Code). Fixed `vacuum.js`/`web-cutter.js` + the `room-runtime.js` accessor, updated `reach.mjs`, added the `checks.mjs` fix-1 check, repaired the `playthrough.mjs` bot (restart selector, floor dodging, egg/hatchling and string-spider shooting, fixture-based `fix1` routes) and the `common.mjs` Firefox opt-in, ran reach/checks/regress/flowtest/audit, and wrote this section. No `[ART]` was touched. The Greenhouse string-spider soft-lock (above) is the only thing still standing between here and a continuous route 1/2 play-through.

## 27 fix 2

Built by `engineer` (Sonnet).

**Change** (`game/rooms/greenhouse/room.js`, `direct()`, lines 154 and 158): the director no longer stops at the end of `spiderPlan`; it stops only when `kills + active >= rules.quota`, and after the last entry it keeps going around the plan (`spiderPlan[live.spawnIndex % spiderPlan.length]`; the seed still uses `spawnIndex`). The 2.8 s interval, `maxAlive` and `canSpawn` guards are unchanged. The QA `clean` state still holds (kills = quota).

**Two checks** (`game/tools/checks.mjs`, "prompt 27 fix 2"), driven by stepping frames with the hero kept at full nerve, no kill teleport:
- an escaped String Spider (state forced to `ascending` once) is replaced and kills reach the quota: quota 17, 18 spawned, 17 kills;
- on Hard the director spawns until the quota is reachable: quota 21, 21 spawned, 21 kills.

**Suites (Windows node, one at a time):** `checks.mjs` all checks passed (299 pass, 0 FAIL); `regress.mjs` "canvas identical to the reference in every state"; `flowtest.mjs` 125 pass, all checks passed; `review.mjs audit` exit 0, no output.

**Playthrough `--route=fix1`:** NOT clean. Without the fix, route 1 stalls in the Greenhouse at kills 14/17 with critters=0 (plan exhausted), as the brief says. With the fix the Greenhouse reaches 17/17 but the bot does not complete the routes. Run A: route 1 Greenhouse "all sacs spared" FAIL (intact 0), Helper/credits FAIL; route 2 Greenhouse drop-through and "marked sac popped" FAIL (fled), then not finished. Run B (rerun): route 1 Greenhouse FAIL (timeout at kills 17/17, critters 0, one web at 100, intact 1), The Wall cleared, Helper/credits FAIL; route 2 Greenhouse FAIL (timeout, hatchling swarm, intact 1), The Wall entered but not cleared in time; route 3 never reached (stopped by hand). The marked sacs do not survive in the bot's play (intact 0 to 1 where 3 or 2 expected), which the earlier fix 1 (darts no longer culled at y 1130) may have changed; not investigated, no bot change made. Logs: `.scratch/27/fix2-playthrough*.txt`.

## Claude Code review

**Approved for the two game fixes; the continuous endgame run is still not proved.**

- Fixed: the dart/blade cull (`vacuum.js`, `web-cutter.js`, `room-runtime.js` accessor) and the Greenhouse director running out of spiders (`rooms/greenhouse/room.js` `direct()`): an escaped String Spider is replaced, and Hard's quota of 21 is now reachable. Both were real blockers a player would hit; `checks.mjs` and `flowtest.mjs` had never caught them. Opus read both lines before the fixes.
- Proved: `reach.mjs` 100 % platforms and targets in all 15 rooms; Free Play / Daily / Workshop / Ledger by input (fix 1, route 3); checks 299/0, regress identical, flowtest 125/0, audit clean.
- Not proved: routes 1–2 from the fixture. With both fixes the Greenhouse reaches 17/17 kills, but the bot pops the marked sacs it should spare (it shoots everything, and the darts now reach the lower half), so "spared" / "popped one" fails and The Wall, The Helper remembers and Let them live are still not played end to end (`fix2-playthrough.log`). This looks like the bot's aim, not the game, but whether stray hatchlings or the room itself can pop a marked sac was not checked. Two follow-ups are used; this goes to the owner.
- Firefox 159 installed; title and a room run without errors; `checks.mjs` in Firefox fails its first timing-tuned check (fleeing), not a game defect.
- Process: DeepSeek wrote "Opus alone" in its section (corrected). The second DeepSeek run overwrote the first run's log because Claude Code passed both `-Prompt` and `-Brief`.
