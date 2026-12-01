# Prompt 22 — The three endings and the credits

You are working on the Spyder web game in `E:\Projects\retro-ports\spyder`. **Runs alone, after 20 and 21 are approved.** Sections are tagged **[LOGIC]**, **[ART]** or **[TEXT]**.

## Read first

`STORY.md` (all — binding: "Endings", "When they play", the writing rules; this is the one prompt allowed to say the hero is Thomas), `ART-DIRECTION.md` §2–§4, §6, §11, §15; `game/NOTES.md`; `game/cutscenes/player.js` and `game/cutscenes/scenes.js` (prompt 18 — reuse the player, its hero helper `drawHeroBackSilhouette` and the caption slips), `game/lib/scrapbook.js`, `game/lib/progress.js`, `game/lib/house-map.js`, `game/main.js`; the summaries of 18–21.

## Rules

Plain scripts, global `Spyder`, opens from disk. No per-frame blur. Palette only. Humanized code. Images only through `review.mjs` or `.scratch/`; `audit` clean; `.scratch/` emptied. No git commits. `regress.mjs` identical; `checks.mjs`, `flowtest.mjs` (with `?cutscenes=off`) pass. Captions ≤ 12 words.

## L1 [LOGIC] — When each ending plays

Exactly as `STORY.md` "When they play":
1. **Lock up for the night?** After the After Act 3 cutscene (first time), a card in the game's card style: "Lock up for the night?" with "Lock up" and "Not yet". "Lock up" plays **The house is clean** (version A). Either way the map then shows a small ribbon on the front door ("Lock up") that plays it again, and the secret rooms remain.
2. **After The Wall** (first clear, after its results card): if all 12 lore items are found → **The Helper remembers**; otherwise → **The house is clean** (version B, last panel changed — below).
3. Then, if `progress.sparedSacs === true` → **Let them live** as an epilogue straight after.
4. Then the **credits** (L3), then the title card.
- Seen endings are stored in progress (`seenEndings`) and appear on the scrapbook's Memories page after the four cutscenes, replayable.
- QA: `__spyder.playEnding(id, variant)`, `__spyder.endingPanel(id, n, variant)` (freeze at full reveal), `__spyder.setStory({ lore: 12, spared: true, wall: true })` to stage conditions; checks cover every branch of 1–3.

## T1 [TEXT] — The panels and captions

Four panels each, same 2×2 comic-page player as prompt 18. These captions are written by the architect and are binding.

**The house is clean** (`ending-clean`)
1. Dawn on the porch; the hero's gloved hand turns the key in the front door, the key on its ribbon. — "Every room. Every corner."
2. The hero on the porch step, back to us, the street waking up. — "Dawn on Ashworth Lane."
3. Close-up: a postcard on the step, A.'s hand: "Welcome home, Tommy." — `hand: true`: "Welcome home, Tommy."
4. *Version A:* the hero looks at the postcard, head tilted, puzzled; the house behind him with one light still on in the attic. — "He doesn't understand it. Not yet."
   *Version B (after The Wall):* the same, but the attic window is dark and every other window glows. — "Some of it is coming back."

**The Helper remembers** (`ending-helper`) — the reveal
1. The scrapbook's last page, open: the boy's crayon drawing of the Helper. — "The last page was empty."
2. A photo slides in beside it: the hero in his orange suit, hood down for the first time, a man about forty, kind face, grey at the temples. — "Thomas Ashworth. The Helper."
3. The hero in the dark hall, lips pursed: the two-note whistle (audio). — "Two notes. She taught him those."
4. The house from the gate at dawn, every window lit at once. — `hand: true`: "Thank you for staying, Aggie."

**Let them live** (`ending-live`)
1. Thomas carries a biscuit tin across the garden, three ribboned sacs inside (lid open a crack). — "Three, asleep. A biscuit tin."
2. He sets them in the hedge at the end of the garden. — "Somewhere warm. Outside."
3. Spring: the hedge shining with dew-hung webs in morning light; the house behind, its windows clean. — "Webs in the hedge. None in the house."
4. A.'s last note, pinned on the tin's lid, her hand. — `hand: true`: "They only wanted somewhere warm. So did I."

## L2 [LOGIC] — The scrapbook's last page

After **The Helper remembers**, the scrapbook gains a 13th double page, "The Helper": the crayon drawing on the left, the hero's photo (the panel 2 portrait, rendered small) on the right, captions from panel 1–2. The cover counter shows "Found 12 of 12" with a small inked star.

## L3 [LOGIC] + [ART] — The credits

A slow vertical scroll over the clean house map (warm washes), typewriter and A.'s hand, 60–75 s, skippable with Esc:
- "SPYDER" — "after the 1983 PC game by Mirror Images Software" (from `DESIGN.md`; do not add a person's name that is not in the project's sources)
- "Painted, built and tested by" — the crew, one per line: Claude Opus, Claude Sonnet, Claude Haiku, Gemini (Antigravity), DeepSeek (OpenCode)
- "Directed by" — Ardhivipala
- "For Agatha, who stayed." in A.'s hand, last, alone, then fade.
Music: the radio waltz from the Master Bedroom (prompt 10), quiet, procedural.

## A1 [ART] — Twelve painted panels

The same painterly method, panel size, caching and hero helper as prompt 18. Rules:
- Before **The Helper remembers** panel 2, the hero's face stays hidden (as in 18). In that panel — and only from there on — it is shown: hood down, a gentle tired man of about forty, brown hair greying at the temples, the orange suit; painterly, not detailed realism; the same chibi proportions as the game's hero so he is plainly the same person.
- Light carries the emotion: dawn amber-gold for the clean ending, every window warm for the Helper, spring morning green-gold for Let them live.
- The postcard, the biscuit tin (a tartan shortbread tin, dented), the ribboned sacs and the note use the props already painted in 17–20 where they exist.
- The credits: no new big art; reuse the map with every room warm, a slow parallax of dust.

## Deliverable — then STOP

1. `makeSheet('22-endings', …)`, six cells: the three ending pages fully revealed (clean version A), clean version B panel 4 alone, the scrapbook's 13th page, one credits frame.
2. `writeSummary('22-endings', …)`: the branch table as built, the credits as built, check counts as printed, regression, flowtest, audit, who did [LOGIC], [ART]; any line that had to differ.
3. `node review.mjs gallery`. Then stop.
