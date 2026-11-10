# Prompt 05c — Walk to the platform

You are changing the Hening web game in `E:\Projects\retro-ports\sokoban\game`. **Runs alone, after 05b.** One focused change, asked for by the owner after playing; written by Claude Code from the owner's choice (2026-11-04), not by the architect. Follow it literally; write decisions in `game/NOTES.md` → *Floor platform*.

## Why this prompt exists

The owner, on Lantai I: *"I want to go to the Kolam (settings), but I can't, because I can only walk along the rim of the floor. Even when a floor's rooms are not finished, I should be able to take the elevator down."*

What the code does today (`screens/floor.js`):

- **← / →** step from niche to niche round the rim.
- **↑** rides up, and only if the floor above is open.
- **↓** rides down, but only from Lantai II upward. On Lantai I it does nothing.
- **Esc** rides to the courtyard, but nothing on screen says so; the floor hides the hint line.
- **A tap** only picks a niche, so on a phone there is no way down at all.

The elevator is never locked by progress. The way to it is hidden.

**The owner's decision: the wanderer can walk to the platform in the middle of the stone, and choose up or down there.** The platform becomes a place on the floor, like the places in the courtyard. Walking to it is the way to the elevator. This changes GAME-DESIGN §7.4; the change is recorded for the architect, and `docs/` is not edited.

## Read first

1. `docs/GAME-DESIGN.md` §7.2–§7.4; `docs/ART-DIRECTION.md` §10.9 (the hover tile), §13.3–§13.5.
2. `game/NOTES.md` → *Accordion* and *Accordion critique* (05b).
3. `screens/floor.js`, `screens/courtyard.js` (how a place is used), `screens/elevator.js`, `world/tower-world.js` (`walkPath`, `hover`, `toScreen`), `ui/veil.js` (`createCaption`), `ui/hud.js` (the hint line), `render/tower.js` (`buildPlatform`), `tools/flow.mjs`, `tools/playthrough.mjs`.

## Hard rules

- Do not modify `reference/`, `docs/`, `original/`, `game/src/core/`.
- Change nothing else: the accordion, the ride, the cameras, the niches, the rooms, the courtyard, the stones.
- Zero raster. Humanized code. No git commits.

## The design (decided — build it as written)

The wanderer is either **at a niche** (on the rim, as today) or **on the platform** (the centre of the stone, on the axis).

| Input | At a niche | On the platform |
|---|---|---|
| ← / → | the next niche (as today) | walk back to the current niche, then step to the next one as ← / → normally does |
| ↑ | **walk to the platform** (new; it no longer rides directly) | **ride up**, if the floor above is open; otherwise the wanderer shrugs |
| ↓ | nothing | **ride down**: to the floor below, or to the courtyard from Lantai I |
| Enter / Space | enter the room (as today) | nothing |
| Esc | ride to the courtyard (as today: walk to the platform, then ride) | ride to the courtyard |
| tap a niche | select / enter it (as today) | walk back to the rim at that niche |
| **tap the platform** | **walk to the platform** (new) | nothing; the choices below take taps |
| **tap a choice** | — | ride up or down |

- **On the platform the wanderer faces the camera.** The caption above them reads **`platform batu`**. Beneath it are the choices that exist on this floor, each one a key and a word: **`↑ naik ke Lantai II`** and **`↓ turun ke Lantai I`**. On Lantai I the down choice is **`↓ turun ke halaman`**. The up choice appears only when the floor above is open; on Lantai V it never does, because only the ending goes to the capstone. On a touch screen the two choices can be tapped.
- **The camera does not move** when the wanderer walks between the niche and the platform. It stays facing the current niche, so the platform is straight up the screen from the wanderer, and ↑ walks the way the arrow points.
- **Arriving by elevator** is unchanged: the wanderer walks from the platform to the niche, as today.
- **The floor shows its hint line** (`ui/hud.js`), which today it hides. The text, exactly: **`← → ceruk · ↑ platform · enter masuk · esc halaman`**. On the platform: **`↑ ↓ naik / turun · ← → kembali ke ceruk`**. A touch-only device shows no hint line, as in the rooms.
- **Pace:** the walk between the niche stand point and the platform uses the existing `walkPath`, at the pace `select()` uses (0.3 s per unit).

## [LOGIC] 1. The floor's two places — `screens/floor.js`

- A state `at: 'niche' | 'platform'`. All the input in the table above, keyboard and pointer, follows that state. A tap counts as "on the platform" when it lands within the platform's radius 0.8 at the stone's top, projected to the screen (`world.pointerOnPlane`, or `toScreen` of the rim points).
- `ride()` from the platform rides at once; from a niche it walks to the platform first, as today.
- `inspect()` adds `at`, plus `choices`: the list of rides available from the platform, e.g. `['up', 'down']`.
- The two hint texts above go through `ctx.hud` (add `setHint(text)` or the equivalent if it is missing), shown while a floor is the base screen and hidden when it leaves.
- A QA hook: `window.hening.toPlatform()` walks the wanderer to the platform (snaps with reduced motion).

## [ART] 2. The platform as a place — `render/tower.js`, `screens/floor.js`, `ui/`

- When the wanderer is on the platform, its inset ring (the `goal` ring of `buildPlatform`) glows in the mood's glow, the way the hover tile marks a niche (§10.9), and the niche's hover tile goes out. When the wanderer leaves, the ring dims.
- The platform caption is the courtyard caption's look (`.caption`). It is anchored above the wanderer's head on the platform. Its two choice lines take pointer events and tap targets of at least 44 px, and the caption hides while the wanderer walks.
- In the [LOGIC] run these are blockouts: a plain ring colour change, and a caption with plain choice lines.

## [LOGIC] 3. Checks

- `tools/flow.mjs`: add one step. On Lantai I, press ↑ (the wanderer walks to the platform; `inspect().at === 'platform'`, `choices` contains `'down'` and, with Lantai II locked, not `'up'`), then press ↓; the elevator rides to the courtyard. Step names that change their keys because ↑ no longer rides directly are updated, and the change is recorded in NOTES. Every other step passes unchanged.
- `tools/playthrough.mjs`: still 50/50. If it rides between floors with ↑ / ↓, it walks to the platform first.
- A touch check: on a 390 × 844 page, tap the platform on Lantai I, then tap the `turun` choice, and the base screen becomes the courtyard. Add it to `tools/flow.mjs` or a small `tools/platform-check.mjs`.
- `npm test`, `rooms-check.mjs`, `themes-check.mjs` and `accordion-check.mjs` pass unchanged.

## [ART] 4. One critique round

Lantai I at a niche, with its hint line; Lantai I on the platform (only `turun ke halaman`); Lantai III on the platform (both choices); the phone, on the platform. Question per frame: *do I see how to get down, and is the platform clearly the place to stand?*

## Done when

- The owner's case works by keyboard and by touch: from Lantai I, with only room 1 solved, the wanderer reaches the courtyard by walking to the platform and choosing `turun`.
- The flow check (with its new step), the touch check and the playthrough pass. `npm test` passes. `node tools/review.mjs audit` prints nothing. `.scratch/` is emptied.

## Deliverable — then STOP

1. `review/prompts/05c-floor-platform/sheet.jpg`, six cells: `sebelum · lantai I`, `lantai I · di ceruk (petunjuk)`, `lantai I · di platform`, `lantai III · di platform (naik / turun)`, `ponsel · di platform`, `turun ke halaman · di jalan`. The before frame is `review/current/tower/floor1.jpg` as 05b left it; copy it to `.scratch/05c-before/` before replacing anything.
2. `review/prompts/05c-floor-platform/summary.md`: the input table as built, the check results, the critique, the audit result, and *For the architect*, the change to GAME-DESIGN §7.4.
3. `node tools/review.mjs gallery`.

Then stop.

## Pembagian kerja (Claude Code, 2026-11-04)

Model policy in `prompts/CLAUDE-CODE.md`. Argon's quota is out until about 2026-11-04 22:00, so the [ART] is Opus's. The gameplay decisions above are Opus's and are final for the crew.

| Order | Who | Does in 05c |
|---|---|---|
| 1 | **Flash** (agy, `-Scope logic`) | §1 and §3 whole: the two places and all their input, the ride from the platform, `inspect()`, the hint lines, `toPlatform()`, the flow step, the touch check, the playthrough kept at 50/50. The §2 items as labelled blockouts. |
| 2 | **Opus** | §2 and §4: the platform's glow, the platform caption's look and its tap targets, the critique, the frames and the sheet, and the review. |
| — | **Kimi**, then **Sonnet** (`engineer`) | Backup [LOGIC] if the Flash run fails once. |
| — | **Haiku** (`qa-scout`) | Starts the run, the one background wait, reads the done marker; at the end the final checks, the audit and the gallery. |

**Rules for the [LOGIC] run (step 1):**

- Edit only `screens/floor.js`, `ui/hud.js` (the hint), `dev/qa.js` (the hook), `render/tower.js` (only to expose a way to light the platform ring, as a blockout), `tools/flow.mjs`, `tools/playthrough.mjs` (only if it needs the walk to the platform), and a new `tools/platform-check.mjs` if you make one.
- Write no frame into `review/current/`, and make no sheet.
- Notes: `game/NOTES.md` → *Floor platform* (logic decisions). *Floor platform critique* is Opus's.
- Summary: `review/prompts/05c-floor-platform/summary.md` with the checks' results and a *Left for ART* section.
