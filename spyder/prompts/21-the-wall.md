# Prompt 21 — The Wall (the heart of the colony, final boss)

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs after 19.** May run **in parallel with prompt 20**: create files only under `game/rooms/the-wall/` and `game/lib/bosses/old-grey.js`, plus their `<script>` lines in `game/index.html` and the room's furniture in the house map's the-wall slot (prompt 19 reserved it). If the boss framework needs a new hook, add it in `game/lib/boss.js` **additively** and say so (re-read shared files right before editing). Sections are tagged **[LOGIC]** or **[ART]**.

## Read first

`STORY.md` (all; especially "The secret rooms" row 15 and the paragraph "The Wall is not a villain's lair"), `DESIGN.md` §5.2, §6, `ART-DIRECTION.md` (all, room bible row 15, §3, §15); `game/NOTES.md`; `game/lib/boss.js`, `game/lib/bosses/spider-queen.js` (the pattern to follow), `game/rooms/attic/` and `game/rooms/living-room/` (the fireplace this room sits behind); prompt 15 and 16 summaries.

## Rules

Plain scripts, global `Spyder`, opens from disk. No per-frame blur. Palette only; saturation only from light. Humanized code. Images only through `review.mjs` or `.scratch/`; `audit` clean; `.scratch/` emptied. No git commits. `regress.mjs` identical; `checks.mjs`, `flowtest.mjs` pass. `perf.mjs` on this room: no frame above 16 ms in any phase. Every platform rise ≤ 150 px; test every jump with the real hero physics.

## L1 [LOGIC] — The room (`game/rooms/the-wall/room.js`)

Inside the chimney breast: a tall brick hollow behind the Living Room fireplace, its back wall one cliff of nests. 1920 × 1080, floor (the old hearth) at 935.

| Platform | x | y (top) |
|---|---|---|
| Hearth floor | 0–1920 | 935 |
| Rubble step L1 | 120–380 | 820 |
| Rubble step L2 | 300–520 | 700 |
| Rubble step L3 | 120–340 | 580 |
| Ledge L | 460–620 | 470 |
| Rubble step R1 | 1540–1800 | 820 |
| Rubble step R2 | 1400–1620 | 700 |
| Rubble step R3 | 1580–1800 | 580 |
| Ledge R | 1300–1460 | 470 |
| Mantel beam (inside) | 700–1220 | 360 |

The mantel beam is reached from either ledge (rise 110, gap ≈ 80). Adjust by ≤ 40 px if needed and list it.

- **Six nest pods** on the back wall (x ≈ 260, 620, 960, 1300, 1660 at y 300–640, plus one large pod at 960, 180 above the mantel), each 8 HP, each a weak point that glows faintly when exposed.
- No ordinary spawns table: the boss drives the spawns (L2). Webs: 8 thick sheets across the flue and between the pods; clean threshold 85 %.
- **Rules:** `rules.boss = 'old-grey'`. The work order reads: "The nests — 0 / 6", "The heart of the house", "Silk", in the boss's red-ink line style (prompt 15 A1).
- Story object and the whistle: `STORY.md` row 15. The whistle (the same procedural two notes as cutscene After Act 3) plays once, when the light breaks through (L2 phase 3 end).

## L2 [LOGIC] — The boss: Old Grey (`game/lib/bosses/old-grey.js`)

`S.bosses.register({ id: 'old-grey', name: 'The Heart of the House', health: 90, phases: [...] })`. **Not a villain** (`STORY.md`): it never roars in anger; its sounds are deep, slow, tired. Nothing on screen calls it evil.

| Phase | At | What happens |
|---|---|---|
| 1 · The nests | 90 → 60 | Old Grey sleeps in the hearth (centre, behind a curtain of silk; not hittable). Each nest pod spawns a hatchling every 6 s (max 10 alive) and a Wall Crawler every 14 s (max 3). Destroying a pod takes 5 from the boss's health (6 pods = 30). Phase ends when all six pods are gone. |
| 2 · It wakes | 60 → 25 | The silk curtain falls. Old Grey (scale 3.2 of a crawler, grey, slow) walks the hearth floor and the lower rubble steps. Attacks: a **slow sweep** of two front legs across a rubble level (a 0.9 s shadow telegraph on the platform), and a **settle**: it lowers its body for 1.2 s, exposing a dim amber glow under the abdomen — the only time it takes full damage (×2); otherwise hits do ×0.25. Every 10 s, 4 hatchlings drop from the flue. |
| 3 · The light | 25 → 0 | Dawn begins to crack through the bricks above (light shafts, falling mortar as a telegraphed hazard: a dust trickle 0.8 s before a brick falls). Old Grey climbs the back wall slowly toward the flue; it can be hit anywhere at ×1. If it reaches the flue mouth (y 120) before health reaches 0, it slides back down to the mantel (no reset). |

- **Defeat** (prompt 15's slow-motion defeat): Old Grey does **not** die. It stops, lifts its head toward the light, and climbs up the flue into the morning; every remaining spider follows it in a stream up the chimney (2.5 s). Then the makeover.
- QA states: `nests` (phase 1, three pods left), `wake` (phase 2 with a sweep telegraph), `settle` (phase 2, glow exposed), `light` (phase 3 with shafts and a falling brick), `leaving` (the defeat stream), `makeover`, `clean`, `results`. `__spyder.bossTo(n)` as in prompt 15.

## A1 [ART] — The Wall and Old Grey

Room bible: "Fireplace of nests, the Queen's glow; rubble steps; the whole family portrait, complete; house-wide dawn." The most surreal room, but still the same house: soot-black bricks laid in Flemish bond, old plaster where the Living Room side shows through, the back of the fireplace's iron fireback (with a cast relief of a tree), the flue rising out of frame into darkness. The back wall is a **cliff of silk**: layered sheets and tubes, grey and cream, ancient, catching the low amber glow from the hearth. Pods: round silk chambers the size of an armchair, each with a faint warm glow inside (the Queen's glow, ART-DIRECTION row 15), going dark when destroyed.
- **Old Grey:** the standard rig at scale, its body a dusty grey-brown like an old coat, the chevrons faded almost white, legs thick and slow, eyes clouded pale (half-blind). It must read as **old and tired, not monstrous**: soft edges, no fangs bared, a slow breath in the abdomen. The amber under-glow when it settles.
- **Dawn (phase 3 → makeover):** cracks of warm white-gold light through the bricks, dust in the shafts; then the makeover: the light grows until the whole chimney hollow is lit, the silk falls away in sheets revealing the family portrait (four figures: a tall man, a woman, a boy of about eight holding the hand of a smiling woman in a cardigan — no faces needing detail beyond the painterly style), and on the map every room's wash warms at once ("house-wide dawn").
- **Map:** the chimney column through both floors, inked, with a tiny crack line.

## Deliverable — then STOP

1. `makeSheet('21-the-wall', …)`, eight cells: dirty; `nests`; `wake`; `settle`; `light`; `leaving`; clean with the portrait; the house map with every room warm.
2. `writeSummary('21-the-wall', …)`: boss tuning (time to beat for a careful player, damage taken), any `boss.js` hook added, perf per phase, check counts as printed, regression, flowtest, audit, who did [LOGIC] and [ART]; any extra line written.
3. `node review.mjs gallery`. Then stop.
