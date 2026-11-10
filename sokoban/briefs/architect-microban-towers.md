# Brief for the architect: Microban towers (owner's request, 2026-11-05)

Written by Claude Code from the owner's decisions, for the architect to design. Nothing is built yet.

## What the owner wants

- Adopt **all** of David W. Skinner's **Microban (155 levels)** and **Mas Microban (135 levels)**: 290 levels.
- **As a new tower (or towers)**, not as content for the Taman Sendiri editor. The editor stays empty, as in the 1984 original (its 26 `EDT*` slot files ship with no layouts).
- **Credits** shown in the game.
- The architect decides how the visuals stay good and the game stays balanced with 290 more levels.

## Facts to design with

- **Permission:** Skinner's terms: *"These sets may be freely distributed provided they remain properly credited."* This is the author's permission statement, not a formal licence. Source: <https://www.onlinespiele-sammlung.de/sokoban/sokobangames/skinner/>. Unlike the 1984 rooms (git-ignored, ARCHITECTURE §12), these may be committed, together with a credits file.
- **Size:** the levels are small, often under 10 × 10. Each teaches one idea, and both sets are meant for beginners.
- **Today's tower:** Menara Hening has 50 rooms in 5 floors of 10 niches. Each floor is one floating stone with niches on its rim, and the platform rides an axis. The accordion is described in ART-DIRECTION §13.2.
- **Solutions:** the helper (Penunjuk) and Mimpi need a stored solution for every room. Claude Code's solver will very likely solve levels this small, but that has to be proven level by level before the design depends on it.
- **Draw calls:** the budget is 150 (ARCHITECTURE §14); the worst scene measured in prompt 05 drew 113.
- **Phones:** the layout must still pass the phone check, and the courtyard must still pass the accordion check.

## Questions for the architect

1. **How many towers, how many floors:** one tower of 29 floors, two towers (155 + 135), or something else? 290 niches will not fit the current shape of 10 per stone and 5 stones.
2. **Where they stand and how to reach them:** from the Halaman? The stepping stones of Jalan Setapak lead off the courtyard today and go back to the title.
3. **What they look like beside Menara Hening:** smaller stones? another material or mood? How is their 1984 counterpart (the capstone, the figure in black, the ending) handled, or is there no ending?
4. **Progress and opening:** in order, as now, or more open? Do Microban rooms count toward anything (rims of light, records)?
5. **Credits:** where in the game (a plaque at the tower's foot?), plus the README and a credits file.
6. **The room screen:** do these rooms use the same themes, rooms-world and decor (water, gate, stranger), given how small they are?

## Done in the meantime (not for the architect to do)

- The courtyard now shows a **very faint grid** on the cells the wanderer can stand on (owner's request, 2026-11-05: the walk follows a grid the floor did not show). It uses the colour of the raked rings, is 0.014 wide, and stops short of the recess and the rim (`render/tower.js` `courtyardGrid`). The architect may want this in ART-DIRECTION §13.3.
- Since 05: 05b (the accordion), 05c (walking to the platform; this changes GAME-DESIGN §7.4) and 05d (four fixes from play). Each `review/prompts/<name>/summary.md` has its record. The deviations recorded for the architect: §13.4 (the capstone opens 2.8 less above Lantai V) and §7.4 (the floor platform).
