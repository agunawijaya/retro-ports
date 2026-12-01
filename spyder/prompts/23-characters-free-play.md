# Prompt 23 — Free Play and the four characters

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. May run **in parallel with `22-endings-fix-1`** (that one touches only `game/cutscenes/`). Sections are tagged **[LOGIC]**, **[ART]** or **[TEXT]**.

## Read first

`STORY.md` → "Story mode and Free Play" (binding), `DESIGN.md` §4, §8.3, §9.1–9.2, `ART-DIRECTION.md` §8 (the hero: skeleton, animation set, expressions), §11 (UI), §15; `game/NOTES.md`; `game/lib/hero.js`, `game/lib/progress.js`, `game/lib/screens.js`, `game/lib/house-map.js`, `game/lib/room-runtime.js`, `game/main.js`; the Settings card's Character tab in `game/index.html` (it exists, with one card).

## Rules

Plain scripts, global `Spyder`, opens from disk. No per-frame blur. Palette only. Humanized code. Images only via `review.mjs` or `.scratch/`; audit clean; `.scratch/` emptied. No git commits. `regress.mjs` identical (the Exterminator in story mode must render **exactly** as today), `checks.mjs`, `flowtest.mjs` pass. `perf.mjs`: no room gets slower by more than 0.5 ms p95.

## L1 [LOGIC] — Free Play

- **Opens** after the first ending is seen (`progress.seenEndings` not empty). Until then nothing about it shows.
- **Entry:** a "Free Play" button on the title card, and a "Free Play" ribbon on the house map. It opens the map in a **free-play mode**: every cleaned room is selectable (uncleaned and secret ones stay as they are), a character strip along the bottom of the map shows the four characters (locked ones as pencil outlines with their unlock condition in A.'s hand), and the chosen character is remembered.
- **In a Free Play run:** the room plays from its dirty state with its normal rules and boss; no cutscenes, no lore pickups, no keys, no story results lines; the room's map stamp and story progress never change. Score counts for a **per-room, per-character best** (`progress.freePlay[roomId][characterId] = { best, combo, time, untouched }`).
- **Results card in Free Play:** score, best for this character, a small "Free Play" stamp instead of "Restored", and the character's quip (T1), chosen by a seeded pick so a screenshot is stable.
- **Story mode stays locked to the Exterminator** with no passive bonus. The Settings Character tab shows all four; choosing another while in story shows a one-line note: "In the story it's always him. The others come for Free Play." (approved here).
- QA: `__spyder.freePlay(roomId, characterId)`; `__spyder.unlockAll()`; checks prove: hidden before the first ending, story progress untouched by a Free Play clear, per-character bests, the lock conditions.

## L2 [LOGIC] — Characters and passives (Free Play only)

A `S.characters` registry (`game/lib/characters.js`): `{ id, name, unlock(progress), passive, look }`. `hero.js` reads `look` (L3) and the active passive; the **Exterminator in story mode** uses no passive and the existing look, unchanged.

| Character | Unlock | Passive |
|---|---|---|
| The Exterminator | start | +20 % damage, −15 % weapon cooldown |
| The Curious Kid | 6 lore items found | +15 % run speed; breakables that hold a pickup shimmer faintly (a slow 2 s glint) |
| The Heir | any ending seen | +25 % brass tokens (store `passive.tokenBonus = 1.25`; tokens arrive in prompt 24) and +1 Nerve (one more hit) |
| The Ghost Hunter | The Wall cleared | Her EMF reader ticks faster the nearer the nearest egg sac or nest (audio + the dial); sacs and nests within 520 px get a faint outline even behind webs and props |

Tune so no character is more than ~10 % better than another on a careful clear of the Kitchen and the Attic (measure with a scripted run; report the numbers).

## T1 [TEXT] — Results quips (Free Play, approved here)

- **Exterminator:** none (he stays quiet, as in the story).
- **The Curious Kid:** "Mum says I can't come in here. Worth it." / "I'm telling everyone at school." / "That one was THIS big."
- **The Heir:** "That's one room off the list." / "Tea after this. Strong tea." / "Mind the skirting boards."
- **The Ghost Hunter:** "Readings off the chart. Probably spiders." / "Not a ghost. This time." / "I'll be back at midnight."

Handwriting differs per character on the card: the Kid in a round felt-tip, the Heir in a neat fountain pen, the Ghost Hunter in a cramped ballpoint (all three from the bundled Caveat at different weights/slants; no new fonts).

## A1 [ART] — Three new looks on the same rig

`ART-DIRECTION.md` §8: same skeleton, animation set and expressions; **only outfit colours, headgear, hair and the item in hand change**. The blaster stays the same weapon for all, re-tinted to the outfit. Each must read in silhouette at game scale and sit beside the Exterminator as part of one cast.

- **The Curious Kid:** scale 0.9 of the hero. Teal hoodie with the hood down, short dark bob with a clip, freckles, red sneakers with white toes, cuffed jeans; a chunky yellow torch on a lanyard instead of the head lamp (it lights like the head lamp where rooms use it); the canister is a school backpack with a patch.
- **The Heir:** scale 1.0. Mustard cardigan, sleeves pushed up, over cream overalls; round glasses; hair tied up in a bun with a pencil through it; yellow rubber gloves; the canister strapped in a wicker-and-leather harness. **Never Agatha's look** (no blue-black, no grey hair, no brooch).
- **The Ghost Hunter:** scale 1.05. Long black coat to the shins, flat cap, red scarf; a home-made EMF reader in the off hand (a box with a needle dial and a small green bulb that brightens with the ticks); the canister is an old gas-mask bag; goggles replaced by a monocle-like loupe pushed up on the cap.
- **Character cards** (Settings tab and the map strip): four painted portraits in the game's style (each in a small oval frame with a brass name plate), locked ones in pencil with the condition.
- **Free Play stamp** on the results card: a round blue rubber stamp "FREE PLAY".

## Deliverable — then STOP

1. `makeSheet('23-characters-free-play', …)`, seven cells: the four characters side by side in the Living Room (same pose, a lineup); each of the three new ones in action in a different room (Kitchen, Study, Basement with the Kid's torch lighting); the map in free-play mode with the strip; a Free Play results card with a quip.
2. `writeSummary('23-characters-free-play', …)`: the balance numbers, perf per room before/after, check counts as printed, regress, flowtest, audit, who did [LOGIC], [ART], [TEXT]; any extra line written.
3. `node review.mjs gallery`. Then stop.
