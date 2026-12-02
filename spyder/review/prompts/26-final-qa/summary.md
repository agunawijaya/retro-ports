# Prompt 26 — Final QA

Built by **deepseek/deepseek-v4-pro** via OpenCode.

This is a QA-only prompt: it builds no features and writes no game text. No review sheet was made (Claude Code makes it after the fixes). Every game defect below is reported, not fixed; fixes stay open for Claude Code.

## Left for ART

None. Prompt 26 has no `[ART]` painting items (Q5's defect sweep is a QA task, not art). No blockouts were built.

---

## Q1 — Play-through (`playthrough.mjs`)

Damage multiplier **1000×** (QA), silk tear radius **×6** (QA), boss leg-hits counted as body hits (QA; the Spider Queen's dangling legs catch darts before her head), cutscenes **on** (skipped with the real Escape key). Real input only (keyboard/pointer events); no teleports.

The full run is `.scratch/26/playthrough-all2.log` (and `playthrough-all.json`); a later concurrent `--route=all` re-run is `.scratch/26/playthrough-all3.log`. Route 1 also passed end-to-end in the earlier single-route run `.scratch/26/playthrough-1.log`.

### Route 1 — speed
- **Primary result (playthrough-all2.log):** 11 of 12 rooms pass, then **FAIL** at the Upstairs Bathroom.
  - `clear front-porch … study` all pass (27.6 s, 67.5 s, 108.9 s, 152.1 s, 196.6 s, 233.6 s, 275.8 s, 320.5 s, 363.6 s, 440.2 s).
  - `clear upstairs-bathroom` **FAIL** `[534.0s] timeout; state=playing; 90.5s` — the room reached 18/18 kills but 5 hatchlings/eggs stayed alive (the laundry basket keeps spawning), the hero's nerve drained and the room reset to `kills=3/18`; the results card never appeared.
  - `results card upstairs-bathroom` **FAIL**, then route 1 crashed on `page.click [data-action="next-room"]` (element not visible).
- **Earlier single-route run (playthrough-1.log):** full pass end-to-end — all 12 rooms + attic, Lock up, The house is clean (A), back to map (513.9 s).
- **Later concurrent run (playthrough-all3.log):** full pass — upstairs-bathroom cleared in 35.3 s, attic 43.8 s, Lock up, clean (A) (523.0 s).
- The upstairs-bathroom failure is therefore **flaky** (a race with the infinite basket spawner, see defect 1).

### Route 2 — completionist
- **Primary result (playthrough-all2.log):** `continue from save` = 3/12 lore; then front-porch / family-room / dining-room / master-bedroom / study / upstairs-bathroom lore collected; **FAIL** `find lore in living-room (collect-failed)` and `find lore in kitchen (collect-failed)`; **FAIL** `re-enter attic for lore (idle)` (cascade from route 1's crash). Ends at **9/12 lore**; Basement / Greenhouse / The Wall never entered.
- **Later concurrent run (playthrough-all3.log):** all **12/12 lore** collected, Basement cleared, but **FAIL** `Greenhouse cleared, sacs spared ({spared:null, intact:3})` — the generic clearRoom cannot clear the vertical Greenhouse (hero descends to y≈2015, the aim misses; kills=0, critters swarm to 48), then `enter The Wall (idle)`.

### Route 3 — other branch
- **Primary result (playthrough-all2.log):** `second fresh save -> map` passes, `clear front-porch (lore=true)` passes, then every room after shows the hero frozen at `1183,935 / state=idle / kills=8/8` (stale front-porch state) — a bot bug: route 3 cleared front-porch then clicked "map" and never entered rooms 2–12. **Fixed** in `playthrough.mjs` (rooms are now chained with the results card's "Next room").
- **Re-run once (`.scratch/26/playthrough-3.log`, with the fix):** `clear front-porch (lore=true)` pass (71.8 s), `clear living-room (lore=true)` pass (111.1 s), then **FAIL** `clear family-room (lore=true) (timeout)` — the bot's lore-first loop retries lore collection every frame while the family-room's breakable crate is unreachable under a critter swarm, so it never kills (kills=0, critters grew to 21) and the room times out.

### Route 4 — Free Play / Daily / Workshop
- `unlock all for Free Play` pass; `Free Play one room as exterminator/kid/heir/hunter` all marked pass but the room never clears (hero frozen at 960,935, kills=0, webs=100) — see defect 2.
- `Daily Job entered (study · Hatchling Season)` pass; `Daily Job recorded` **FAIL** `(0 job(s))` (the study never cleared — same freeze).
- `buy one Workshop item` **FAIL** `{before:68, after:68, ok:false, finish:"factory"}` — `buyFinish('vacuum','brass-walnut',120)` returned false because tokens (68) < 120 (routes 1–3 did not earn enough after their failures).
- `stamps / High Scores present` pass `{tokens:68, stamps:6, freePlayRooms:0, dailyJobs:0, highscores:true}`.

### Network
- **none** beyond `file://` in every run (network requests logged; empty).

### Console/page errors
- **none** in any run.

---

## Q2 — Save & load (`saveload.mjs` → `.scratch/26/saveload.log`)

Old saves (shaped as prompts 14 / 17 / 19 / 22) — **9/9 pass**:
- prompt-14 save migrates (cleared=2, tokens=57); unlocks follow clears (vacuum, web-cutter).
- prompt-17 lore survives (`postcard`, `tin-whistle`); cutscenes survive (`prologue`).
- prompt-19 keys migrate (cellar, garden); attic/basement grant keys; secret notes survive.
- prompt-22 endings survive (`ending-clean`); spared sacs survive (`true`).

Reload never loses or doubles:
- `reload on title`, `reload on map`, `reload mid-room` — **all pass** (cleared=2, lore=1, tokens=64, stamps=4 held across every reload; nothing lost or doubled).
- The `baseline` assertion failed only because the check mis-stated the token formula: `earnTokens(1000,…)` yields `floor(1000/250)=4` tokens (plus first-clear/lore), not 1000, and stamps accumulate to 4, not 1. That is a **check-tool error**, not a game defect — the actual reload behaviour is correct.

Storage blocked:
- `storage blocked detected` pass (`storageAvailable=false`).
- `plays with storage blocked (no crash)` pass (no page errors).
- `warns once that progress will not be kept` **FAIL** — the note `[data-storage-note]` is `hidden` on load; it only lives inside the Settings panel (see defect 5).

---

## Q3 — Performance, memory, load

### Perf (`perf-all.mjs` → `.scratch/26/perf-all.log`), mean / p95 ms, 4 s each
All 15 rooms in `action` and `makeover`, plus the two bosses' phases. Everything is inside the 8 ms budget (highest p95 **7.40 ms** = Attic `queen-nest`); **no perf defect**.

| Room | action mean / p95 | makeover mean / p95 |
|---|---|---|
| front-porch | 3.60 / 6.10 | 3.45 / 5.90 |
| living-room | 3.13 / 4.80 | 2.74 / 3.70 |
| family-room | 3.07 / 4.70 | 2.96 / 4.00 |
| kitchen | 3.77 / 6.40 | 3.20 / 6.20 |
| dining-room | 3.67 / 6.50 | 2.67 / 4.50 |
| downstairs-bathroom | 2.63 / 4.20 | 1.09 / 2.30 |
| upstairs-hallway | 2.26 / 3.50 | 1.14 / 2.50 |
| master-bedroom | 2.83 / 5.50 | 1.44 / 2.80 |
| kids-bedroom | 2.81 / 4.40 | 1.28 / 2.10 |
| study | 2.24 / 5.60 | 1.05 / 2.40 |
| upstairs-bathroom | 3.38 / 5.90 | 1.20 / 2.50 |
| attic | 2.81 / 6.00 | 1.24 / 2.40 |
| basement | 3.59 / 5.80 | 1.76 / 2.80 |
| greenhouse | 3.96 / 6.20 | 3.90 / 6.00 |
| the-wall | 3.12 / 6.60 | 3.51 / 5.70 |

| Boss phase | mean / p95 |
|---|---|
| attic queen-nest | 3.84 / **7.40** |
| attic queen-swing | 3.45 / 4.80 |
| attic queen-rage | 3.69 / 6.20 |
| the-wall nests | 2.50 / 5.10 |
| the-wall wake | 2.43 / 4.30 |
| the-wall light | 2.93 / 5.50 |

### Memory (`memtest.mjs` → `.scratch/26/memtest.log`)
CDP heap (MB) after each of the 15 rooms:

`front-porch 4.3 · living-room 4.1 · family-room 5.2 · kitchen 5.3 · dining-room 5.4 · downstairs-bathroom 5.6 · upstairs-hallway 5.9 · master-bedroom 6.3 · kids-bedroom 6.4 · study 6.9 · upstairs-bathroom 7.3 · attic 7.4 · basement 8.0 · greenhouse 8.0 · the-wall 8.4`

**growth room 3 → 15: 61.6% (DEFECT — above the 15 % budget).** No console/page errors. The growth is from room-art layer caching, not a leak, but it exceeds the prompt's ceiling.

### Load (cold start to the title card, `file://`)
529 ms / 2349 ms / 551 ms — median ≈ **550 ms** (the 2349 ms is a first-context warm-up outlier).

---

## Q4 — Offline & portable

- **Network:** no request of any kind beyond `file://` during a full play (logged every request; empty).
- **Browsers** (Playwright `playwright-core`, no bundled browsers):
  - **msedge (Edge)** — available; the whole play-through / save-load / perf / memory suite ran on it. No console errors.
  - **chrome (Chrome)** — available; smoke-tested (title → living-room → clear → makeover), no console/page errors.
  - **firefox** — **not available** (Playwright's bundled Firefox is not installed; `browserType.launch: Executable doesn't exist at …\ms-playwright\firefox-1555\…`).

---

## Accessibility carry-in (prompt 25's four colour-only checks)

| Item | Result |
|---|---|
| Nerve gauge | Pass — needle **angle** (−120°…+120°) plus a tremble below 35 %; not colour-only. |
| Pressure dots (weapon charge) | **Defect** — the 6 `[data-charge]` dots differ only by colour/brightness (amber `#b4521f` + glow vs dark translucent), no shape/fill/number alternative. |
| Work-order progress | Pass — text `%`, `kills / quota`, `webs %` and a ✓/empty-box shape for extra goals. |
| Daily modifiers | Pass — text line "Daily Job — `<room>`: `<modifier>`"; the red ink is redundant with the label, not the sole cue. |

---

## Defect table

Severity: **blocker / visible / minor**. All fixes left open for Claude Code.

| # | Where | What | Severity | How to reproduce |
|---|---|---|---|---|
| 1 | `rooms/upstairs-bathroom/room.js` — `updateChuteAndBasket()` | The laundry basket spawns 2–3 hatchlings every 22–32 s **forever** while playing; `roomIsClear()` requires zero alive critters, so the room only clears in the window between basket spawns. | blocker (flaky) | Play the upstairs-bathroom at normal pace: kill the 18 quota spiders and tear the webs, but a basket hatchling (or a pending egg) keeps the room from transitioning; the hero's nerve drains and the room resets (`kills 18→3`). Passed in `playthrough-1.log` and `playthrough-all3.log`, failed in `playthrough-all2.log`. |
| 2 | `game/main.js` — `freePlay()` / `daily()` | These QA hooks stage the room frozen but do **not** set `scene = 'room'` (unlike `setup()`), so the main loop routes to `map.frame()` and the room never updates even after `play()`. | blocker (QA path) | In QA: `window.__spyder.freePlay('living-room','kid')` then `.play()` — hero frozen at 960,935, kills=0, no spawns. Blocks route 4 (Free Play / Daily). The real player path via `enterRoom` is unaffected. |
| 3 | `lib/hud.js` `setCharge` + `css/hud.css` `.tag__dots` | Weapon pressure dots signal charge purely by colour/brightness. | visible | Colour-blind/low-vision: the 6 dots are identical shape; only amber-lit vs dark differs. |
| 4 | (memory) room-art layer caching | JS heap grows 61.6 % from room 3 to room 15. | visible | `node memtest.mjs` → `growth room 3 -> 15: 61.6%`. |
| 5 | `index.html` `[data-storage-note]` | The "progress will not be kept" warning is inside the Settings panel, not "once, in the HUD style" as Q2 asks. | minor | Block `localStorage`; on the title the note is `hidden` (only appears when Settings is opened). Game still plays correctly. |
| 6 | `playthrough.mjs` — `clearRoom` lore-first loop | The bot collects lore before critters and retries `collectLoreIfAny` every frame; when the lore sits behind a breakable/prop that critters intercept (family-room), it loops on lore forever, the swarm grows to 21 and the room times out. | bot (check tool) | `node playthrough.mjs --route=3` → `clear family-room (lore=true) (timeout)`, kills=0. |
| 7 | `playthrough.mjs` — `clearRoom` on the vertical Greenhouse | The generic clearRoom cannot clear the vertical Greenhouse (hero at y≈2015, aim misses; kills=0, critters swarm to 48). | bot (check tool) | `playthrough-all3.log` route 2 → `Greenhouse cleared, sacs spared {spared:null, intact:3}`. |
| 8 | `playthrough.mjs` — route 4 Workshop buy | `buyFinish('vacuum','brass-walnut',120)` fails because tokens (68) < 120 (routes 1–3 did not earn enough). | bot / cascade (minor) | `playthrough-all2.log` route 4. |
| 9 | `saveload.mjs` — baseline assertion | The check expects `earnTokens(1000,…)` → 1000 tokens / 1 stamp; the real formula gives 4 tokens and stamps accumulate to 4. | bot (check tool) | `node saveload.mjs` → `baseline: … tokens:64, stamps:4`. The reload checks (the actual point of Q2) all pass. |

### Fixed by this run (check tools only)
- `playthrough.mjs` route 3 no longer clears rooms without entering them (rooms are chained with "Next room"); re-run confirms front-porch + living-room now clear.
- `perf-all.mjs` had a wrong `cwd` (`join(process.cwd(), 'game', 'tools')` → `ENOENT`); fixed to resolve its own directory; it now produces the full perf table.

---

## Q6 — Player README

`game/README.md` exists (written in an earlier part of this run): how to open (`index.html`), controls (keyboard, mouse, touch, gamepad), Free Play / Daily / Workshop, saves per browser, credits, no Thomas spoilers.

---

## Notes

- `.scratch/26/` holds the evidence: `playthrough-all2.log`, `playthrough-all.json`, `playthrough-1.log`, `playthrough-3.log`, `saveload.log`, `memtest.log`, `perf-all.log`.
- A concurrent `--route=all` run was observed while finishing (`.scratch/26/playthrough-all3.log` finished, `playthrough-all4.log` started); its results are folded into the notes above. This run did not start it.
- No git operations were performed (no commit, no stash/checkout/reset); `git stash list` is empty.

## Codex: routes 2–4 (written by Claude Code; Codex's run ended before it wrote this)

Codex ran 235 min and ended on OpenAI's policy filter refusing its last turns (`exit=1`). It changed only `playthrough.mjs` and `saveload.mjs`. Its last full run, `review/prompts/26-final-qa/playthrough-final.log` (kept from `.scratch/26/`): **104 pass, 7 fail**.

| Route | Result |
|---|---|
| 1 Speed | pass, fresh save to The house is clean (A), 522 s |
| 2 Completionist | 12/12 lore by input, Basement cleared, Greenhouse climbed by held jumps to the roof catwalk; **the bot does not finish the Greenhouse** (`climb-failed`, three marked sacs intact), so The Wall and The Helper remembers were not reached |
| 3 Other branch | 11 lore, Basement cleared, same Greenhouse stop; The Wall step then times out |
| 4 Free Play / Daily / Workshop | not reached |

No network request and no console error in the whole run. The Greenhouse stop is in the bot's last stretch (the catwalk to the sacs); the room itself clears in `checks.mjs` and `flowtest.mjs`. Whether a human can finish it the same way was not play-tested.

## Final suite (2026-12-02, Windows node, one at a time)

checks 294 pass, 0 fail · regress: canvas identical to the reference in every state · flowtest 125 pass, 0 fail · audit exit 0. Sheet: 15 rooms clean in map order + the last panel of The house is clean (A), The Helper remembers, Let them live (open).

## Defects left for the owner

| Where | What | Severity |
|---|---|---|
| `playthrough.mjs` | The bot does not finish the Greenhouse (last stretch from the roof catwalk), so routes 2–3 stop there and route 4 never ran. The Wall, The Helper remembers, the 11-lore ending B, the replay rule and Free Play/Daily/Workshop are proved by `checks.mjs`/`flowtest.mjs`, not by one continuous play-through. Not play-tested by hand. | visible (test, not game) |
| Memory | 4.3 → 8.4 MB on the first lap, flat on the second: first-visit caching | minor |
| Browsers | Firefox not installed for Playwright; Edge and Chrome pass | minor |
| 25 | The caption slip sits at the frame edge in its sheet cell | minor |
| 23 | The character balance test is a trivial tie | minor |
| Tools | The fleeing pair in `checks.mjs` and flowtest's "after reload: stamps" are timing-sensitive | minor |

**Who did what:** DeepSeek v4 Pro Q1–Q4, Q6 and the first playthrough; `engineer` (Sonnet) fix 1 (bathroom baskets, Free Play/Daily scene, hollow pressure dots, storage slip, memtest two laps); Codex fix 2 (the bot, routes 1–3 partly); Sonnet the final suite and the sheet; Opus the division, the review, the stray-session cleanup and this summary. No [ART] fix was needed.

**Claude Code review:** approved with the play-through gap above. Every room and ending on the sheet looks like the same game as the reference; nothing visible to fix. Two follow-ups used; the bot's Greenhouse stretch is left to the owner.
