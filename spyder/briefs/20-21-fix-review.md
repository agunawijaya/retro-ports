# Brief 20/21 fix — two small fixes found in review

From Claude Code's review of the Argon art passes for prompts 20 and 21. Small, mechanical, decided. Touch only the files named. No visual decisions beyond what is written here; if something does not fit, stop and report.

## 1. The Greenhouse label on the house map overflows its slot

`game/lib/house-map.js`. The Greenhouse slot is `{ id: 'greenhouse', x: 840, y: 200, w: 76, h: 300 }`. Its label is laid out by the generic path in `labelSvg(r)`, so "Greenhouse", "best 22,450" and the CLEAN stamp run right, out of the slot and over the Upstairs Hallway's name and stamp (see the map cell of `review/prompts/21-the-wall/sheet.jpg`).

Do what `labelSvg` already does for `the-wall` (the `if (r.id === 'the-wall')` block around line 606), for `greenhouse` too:
- number key centred at the top, then the name on two lines, "Green" / "house", at `font-size:15px`;
- cleared: "best" and the number stacked under it, at the same sizes as the-wall; "cleared" when there is no best;
- the stamp at `scale(0.38)` near the slot's bottom, inside the slot;
- open: the same ring + "next!" the-wall uses, sized to the slot.
Use the same classes as the generic path for ink and pencil (the greenhouse is pencil while secret). Best to factor the-wall's block into a small helper for narrow slots (`narrowLabelSvg(r, ['Green', 'house'])`) used by both, rather than copying it. The-wall's output must stay exactly as it is now.

Every label element must lie inside the slot rectangle in plan units. If the slot rectangle itself overlaps another room's rectangle, do not move it (prompt 19 reserved it); report it.

## 2. A check that would have caught it

`game/tools/checks.mjs`, the map polish section (around line 223, `stampOverlaps`). Add one check after `map: no CLEAN stamp overlaps a room name or score line`:
- `map: every room's label (name, score, stamp) stays inside its own room` — for each `.room-label[data-room]`, take the bounding rect of its `.room-name, .room-name-pencil, .best, .stamp, .key-number` elements and compare with the room's own outline on screen (find the room's shape element the same way the surrounding code does; read `house-map.js` for how rooms are drawn and which element carries the `data-room` outline). Allow 4 px slack. Make sure `greenhouse` and `the-wall` are both cleared in the staged progress (`S.progress.recordClear('greenhouse', …)`, `('the-wall', …)`) so their cleared labels are tested; check that recording them does not break any later check in the file.
- Prove the new check fails on the old layout (run it once before your fix to `house-map.js`, or temporarily revert it) and passes after. Say so in the report.

## 3. The Greenhouse's egg-sac draw patch is global

`game/rooms/greenhouse/art.js` lines ~157–167 replace `S.spiders.EggSac.prototype.draw` for every room:
```js
if (this.done) return;
if (cache.inMakeover && !this.marked) return;
```
Scope both conditions to the Greenhouse: they apply only while the current room is the greenhouse (find how the runtime exposes the current room id — e.g. the world's room or `S.rooms` current — read `room-runtime.js`, do not edit it). Every other room must draw egg sacs exactly as before. Keep the `_greenhouseGuard` so it is never wrapped twice.

## Run, one at a time, with Windows node

From WSL: `/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe -NoProfile -Command "cd E:\Projects\retro-ports\spyder\game\tools; node checks.mjs"`, then the same with `node regress.mjs` (no positional argument), then `node review.mjs audit`. Do not run flowtest. Report the exact final lines. Images only in `.scratch/`; empty it at the end. No git commits. Append a dated entry to the Run log of `briefs/20-greenhouse.md` saying what you changed.
