# Prompt 23 art — paint the three new looks, the portraits and the Free Play pieces

(Written by Claude Code, the follow-up to `prompts/23-characters-free-play.md`.) Prompt 23's [LOGIC] and [TEXT] are built and reviewed (DeepSeek v4 Pro), with blockouts. **You do only its [ART] (A1).** Do not change Free Play logic, passives, unlocks, quips, ids, progress or checks.

## Read first
`prompts/23-characters-free-play.md` (A1, T1's handwriting note, the deliverable), `review/prompts/23-characters-free-play/summary.md` ("Left for ART": every blockout and where it is), `STORY.md` "Story mode and Free Play", `ART-DIRECTION.md` §8 (the hero: skeleton, animation set, expressions — binding), §11 (UI), §15. Then the blockouts: the `drawLook*` functions and their helpers in `game/lib/hero.js`, `paintColorPortrait` in `game/lib/screens.js`, the map strip in `game/lib/house-map.js`, `.card__stamp--freeplay` and the `.card__quip--*` styles in `game/css/hud.css`, and the Ghost Hunter EMF outline in `game/lib/room-runtime.js`.

## The one rule that cannot break
**The Exterminator in story mode must render exactly as today** — `regress.mjs` canvas identical. Paint only inside the look branches that Free Play characters reach (`drawLook*`), never in the Exterminator's own drawing path. If a shared helper needs a change, add a new one for the new looks instead.

## A1 [ART] — what to paint
Exactly prompt 23's A1. Same skeleton, animation set and expressions as the hero; **only outfit colours, headgear, hair and the item in hand change**; the blaster stays the same weapon, re-tinted. Each reads in silhouette at game scale and stands beside the Exterminator as one cast.
- **The Curious Kid** (0.9): teal hoodie hood down, short dark bob with a clip, freckles, red sneakers with white toes, cuffed jeans; chunky yellow torch on a lanyard; school backpack with a patch.
- **The Heir** (1.0): mustard cardigan, sleeves pushed up, over cream overalls; round glasses; bun with a pencil through it; yellow rubber gloves; wicker-and-leather harness. **Never Agatha's look** — no blue-black, no grey hair, no brooch.
- **The Ghost Hunter** (1.05): long black coat to the shins, flat cap, red scarf; home-made EMF reader (box, needle dial, small green bulb that brightens with the ticks); old gas-mask bag; a loupe pushed up on the cap. Her faint outline on nearby sacs and nests: soft, palette only, no blur.
- **Four portraits** for the Settings tab and the map strip, in the game's painted style, each in a small oval frame with a brass name plate; locked ones stay pencil with the condition. Paint each once and cache it.
- **The FREE PLAY stamp:** a round blue rubber stamp, in the style of the existing RESTORED/CLEAN stamps.
- **The three hands** on the results card, from the bundled Caveat only: the Kid round felt-tip, the Heir neat fountain pen, the Ghost Hunter cramped ballpoint.

## Rules
Palette only; saturation only from light; no per-frame blur; cache what does not move. Humanized code. Images only in `.scratch/23-art/`; empty it at the end. UTF-8. No git commits. Run `node checks.mjs`, `node regress.mjs` (no positional argument; must be identical) and `node review.mjs audit`. **Do not run `flowtest.mjs` or `perf.mjs`:** Claude Code runs them afterwards. At least two critique rounds against `reference/screens/` and the hero before the sheet.

## Deliverable — then STOP
1. `makeSheet('23-characters-free-play', …)`, the seven cells from prompt 23: the four characters side by side in the Living Room (same pose); the Kid, the Heir and the Ghost Hunter in action in the Kitchen, the Study and the Basement (the Kid's torch lighting the Basement); the map in free-play mode with the strip; a Free Play results card with a quip. Use `__spyder.unlockAll()` and `__spyder.freePlay(roomId, characterId)`. Headless: `*{transition:none!important}` and a warm-up shot.
2. **Append** `## Neon art pass` to `review/prompts/23-characters-free-play/summary.md`: what you painted, how story mode stays identical, the critique rounds, check counts as printed.
3. `node review.mjs gallery`. Then stop.
