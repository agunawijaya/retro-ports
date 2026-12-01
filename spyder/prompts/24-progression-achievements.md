# Prompt 24 — Brass tokens, the Workshop, merit stamps and the Daily Job

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs after 23.** May run **in parallel with prompt 25**: 24 owns `game/lib/workshop.js`, `game/lib/ledger.js`, `game/lib/daily.js` and their cards; 25 owns settings, input and accessibility. Both add one button to the title card — re-read `index.html` right before editing it. Sections are tagged **[LOGIC]**, **[ART]** or **[TEXT]**.

## Read first

`STORY.md` → "Story mode and Free Play", `DESIGN.md` §8.2–8.4, §9.1, `ART-DIRECTION.md` §11 (diegetic UI), §15; prompt 23's summary; `game/lib/progress.js`, `game/lib/characters.js`, `game/lib/screens.js`, `game/lib/hud.js`, `game/lib/scrapbook.js` (the book style to reuse), `game/main.js`.

## Rules

As always: plain scripts, opens from disk, no per-frame blur, palette only, humanized code, images only via `review.mjs`/`.scratch/`, audit clean, no git commits. `regress.mjs` identical; `checks.mjs`, `flowtest.mjs` pass. **Story mode balance never changes:** upgrades apply in Free Play and nowhere else.

## L1 [LOGIC] — Brass tokens

- Earned at every room's results (story and Free Play): `floor(score / 250)` + 10 if untouched + 5 if best combo ≥ ×5 + 20 the first time a room is cleaned in story. The Heir's ×1.25 in Free Play.
- Shown on the results card ("+38 tokens") and as a small brass counter on the map and in the Workshop. Stored in progress; never negative; save migration gives an existing save the tokens its recorded bests would have earned (once).

## L2 [LOGIC] — The Workshop (spending)

A new screen from the title card and the map: "Workshop". Three shelves:

| Shelf | Items | Price | Applies |
|---|---|---|---|
| **Weapon finishes** | per weapon (vacuum, web-cutter, foam): Factory (owned), Brass & Walnut, Enamel Teal, Night Black | 120 / 160 / 200 | Everywhere, story included (cosmetic) |
| **Outfits** | per Free Play character: 2 alternates each (L4 lists them) | 150 / 250 | Free Play only |
| **Upgrades** | Quicker pump (cooldown −5 % per level), Bigger tank (+1 pressure per level), Steady hands (combo window +0.25 s per level); 3 levels each | 100 / 200 / 350 | Free Play only |

Buying asks once ("Buy for 160?"), plays a till bell, never sells back. A "Reset upgrades" button refunds upgrades only (for players who want pure arcade).

## L3 [LOGIC] — Merit stamps (achievements) and the Ledger

A **Ledger** screen (a work-order ledger book, reachable from the title card and the scrapbook's back cover): one row per stamp, a rubber stamp in the margin when earned, the date in pencil. A stamp earned in play slides in as a small stamped tag under the score plate for 3 s (never over the work-order card).

| Stamp | Condition |
|---|---|
| First Blood | The first spider |
| Web Destroyer | 500 webs torn in total |
| Egg Dodger | Clear a room without being hit by a falling egg sac |
| Perfect Room | Clear any room untouched |
| Combo Master | Reach ×5 |
| Snip Snip | Snip 25 silk lines |
| Stomper | Stomp 50 hatchlings |
| Pot Luck | Kill a spider with a falling pot in the Greenhouse |
| Lights Out | Clear the Basement through at least three blackouts |
| Cut the Line | Stun the Spider Queen by cutting her line |
| Morning Comes | Clear The Wall |
| The House Is Clean | See that ending |
| The Helper Remembers | See that ending |
| Let Them Live | See that ending |
| Completionist | All 12 lore items, all 15 rooms, all three endings |
| Speed Cleaner | Any main room in under 90 s |
| Hired Help | Clear a room in Free Play with each of the three hired characters |
| Polished | Buy one weapon finish |
| Daily Grind | Finish 7 Daily Jobs |
| Untouchable | Clear the Attic untouched |

## L4 [LOGIC] + [TEXT] — The Daily Job

- A **Daily Job** from the title card once Free Play is open: the date seeds one cleaned room and one **modifier**: Lights Out (the room's lights at 40 %, the head lamp/torch on), Hatchling Season (egg sacs ×2), Foam Only, Glass Cannon (one hit ends the run), Rush Job (spawns ×1.4, time bonus ×2), Tidy Up (silk threshold 100 %).
- Any unlocked character, **no upgrades** (fair), weapon finishes allowed. Unlimited tries; the best of the day counts.
- A local **Daily board** card: today's best, the last 14 days (date, room, modifier, score, character), and the personal best per modifier. A short **job code** (e.g. `KIT-HATCH-1203`) is shown so two people can compare the same job by hand.
- The work-order card shows the job title in red ink: "Daily Job — <Room>: <Modifier>".
- QA: `__spyder.daily(dateString)` stages a given day; checks prove the seed is stable per date, upgrades are off, and the board keeps 14 days.

## L5 [LOGIC] — High scores

DESIGN §9.1 lists "High Scores". A **High Scores** card from the title card: per room, the story best and the best per character in Free Play; a total; the Daily personal bests. Reuse the ledger's book style (one spread).

## A1 [ART] — Workshop, Ledger, stamps, finishes, outfits

- **Workshop:** a pegboard and a workbench under a hanging lamp; shelves with the items as painted objects (each weapon finish on a hook, outfits on hangers, upgrades as brass parts in labelled tins); price tags as little luggage tags; the token counter a brass coin-slot box.
- **Ledger:** a green cloth ledger with ruled columns, the stamps as round and oval rubber stamps in red, blue and violet inks, slightly uneven; the earned tag in play is a small paper tag with the stamp on it.
- **Weapon finishes:** Brass & Walnut (brass bands, walnut grip), Enamel Teal (glossy teal with cream trim), Night Black (matte black with bright steel edges) — each a palette re-tint plus one small detail, painted on the existing blaster drawing.
- **Outfits (two per hired character):** Kid — "Rain Day" (yellow raincoat, wellies) and "Scout" (green shirt, badges); Heir — "Garden" (straw hat, green apron) and "Sunday" (navy cardigan, pearls of glass beads — still never Agatha's look); Ghost Hunter — "Night Shift" (grey trench, torch on the cap) and "Paranormal Pro" (purple coat, two antennae on the reader).
- **Daily board:** a chalkboard on a stand; dates and scores in chalk.

## Deliverable — then STOP

1. `makeSheet('24-progression-achievements', …)`, eight cells: a results card with "+tokens"; the Workshop (each shelf visible); a weapon finish in play; one outfit per hired character in a lineup; the Ledger spread with stamps; a stamp tag earned in play; a Daily Job in play with the red work-order line; the Daily board.
2. `writeSummary('24-progression-achievements', …)`: token economy (what a careful run earns per room; how many runs buy everything), check counts as printed, regress, flowtest, audit, who did what; any extra line written.
3. `node review.mjs gallery`. Then stop.
