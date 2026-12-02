# Prompt 24 — Brass tokens, the Workshop, merit stamps and the Daily Job

Built by **deepseek/deepseek-v4-pro via OpenCode**.

- **[LOGIC]** — deepseek/deepseek-v4-pro via OpenCode.
- **[ART]** — **blockouts only** (not painted). Neon paints the real art later; the blockouts are what "Left for ART" hands over.

## What was built

### L1 — Brass tokens
- Earned on every room's results (story and Free Play): `floor(score/250) + 10` untouched `+ 5` best combo ≥ ×5 `+ 20` the first time a room is cleaned in story. The Heir's Free Play run multiplies the total by 1.25 (rounded).
- Shown on the results card ("+38 tokens") and as a brass counter on the map and in the Workshop. Stored in `progress.data.tokens`; never negative.
- **Save migration (once):** a save without a `tokens` field is credited the tokens its recorded story and Free Play bests would have earned (`progress.migrateTokens`), so a returning player's Workshop does not open empty.

### L2 — The Workshop
- `game/lib/workshop.js` — a wide paper card reachable from the title and the map, three shelves: **weapon finishes** (Factory owned; Brass & Walnut 120, Enamel Teal 160, Night Black 200, per weapon), **outfits** (two per hired character at 150/250, Free Play only), **upgrades** (Quicker pump / Bigger tank / Steady hands, 3 levels at 100/200/350, Free Play only).
- Buying asks once ("Buy … for 160?"), rings a till bell (`audio.play('till')`), never sells back. "Reset upgrades" refunds upgrades only.
- The three upgrades are real, Free Play only, and off in story and the Daily Job: Quicker pump (weapon cooldown −5 %/level, `vacuum.js`), Bigger tank (foam tank drains slower per level, `foam-spray.js`), Steady hands (combo window +0.25 s/level, `room-runtime.js`).

### L3 — Merit stamps and the Ledger
- `game/lib/ledger.js` — the 20 stamps as data, a green-cloth Ledger book (reachable from the title and the scrapbook's Ledger button), one row per stamp with a rubber-stamp blockout in the margin and the date in pencil. A stamp earned in play slides in as a small stamped tag under the score plate for 3 s (never over the work-order card).
- Stamps come from live play (world events `kill`, `tear`, `stomp`, `egg-hit`, `pot-kill`, `queen-line-cut`, `blackout`), a finished room (`onClear`), and data (`refresh`: endings, Completionist, Hired Help, Polished, Daily Grind). Lifetime totals (webs torn, snips, stomps) live in `progress.data.totals`.

### L4 — The Daily Job
- `game/lib/daily.js` — the date seeds one room and one of six modifiers (Lights Out, Hatchling Season, Foam Only, Glass Cannon, Rush Job, Tidy Up) via a stable FNV-1a hash. A short job code (`KIT-HATCH-1203`) lets two people compare the same job.
- Any unlocked character, no upgrades (fair), weapon finishes allowed, best of the day counts. The Daily board keeps the last 14 days (date, room, modifier, score, character) plus a personal best per modifier.
- Modifier effects are real where they hook cleanly: Foam Only locks the weapon, Glass Cannon one hit flees, Rush Job spawns ×1.4, Hatchling Season doubles egg sacs, Tidy Up sets the silk threshold to 100 %, Lights Out dims the ambient to 40 %.
- QA: `__spyder.daily(dateString)` stages a given day (seed stable, upgrades off, red work-order line).

### L5 — High Scores
- `game/lib/highscores.js` — a title card in the Ledger's book style: per room the story best and the best per character in Free Play, a story total, and the Daily personal bests.

## Token economy

A careful story first-clear (untouched, combo ≥ ×5) earns `floor(score/250) + 35`. At a typical clean-room score of ~15,000 that is **95 tokens**; at the reference results score (18,740) it is **109**. The Heir in Free Play earns `floor(score/250) + 15`, ×1.25.

Buying everything costs **4,590 tokens**: upgrades 3 × (100 + 200 + 350) = 1,950, weapon finishes 3 × (120 + 160 + 200) = 1,440, outfits 3 × (150 + 250) = 1,200. That is roughly **48 careful runs** at 95 each (fewer with first-clear bonuses and Free Play).

## Checks

- `regress.mjs` — canvas identical in `dirty`, `clean` and `results` (0 px differ). `action` and `makeover` currently differ on canvas; this is prompt 25's in-flight change to the shared `room-runtime.js` (game-speed/assist/reduce-flashing simulation scaling), not prompt 24 — every prompt-24 code path in story mode is gated off (`freePlayCharacter`/`dailyRun` are null/false), and the `hero.js` finish re-tint returns the factory colour unchanged.
- `flowtest.mjs` — all checks passed (0 failures, no console errors), including the full story loop through all 15 rooms.
- `checks.mjs` — the prompt 24 section passes (17 checks: token formula, Heir ×1.25, save migration, 20 stamps recorded once, upgrade buy/reset refund, stable daily seed, job code, 14-day board, `__spyder.daily` upgrades-off, red work-order line, ending→stamp, a real clear earning tokens, and the Workshop/Ledger/High Scores screens rendering). The pre-existing *keyboard* section currently fails because prompt 25 reordered the title menu (scrapbook now precedes settings); that section is prompt 25's, not prompt 24's.
- `review.mjs audit` — exit 0, no stray images.

## Left for ART

Every [ART] item is a **blockout** — simple shapes in the palette at the prompt's positions, each marked `// ART: blockout - <item>` for Neon to paint.

- `game/lib/workshop.js`:
  - `// ART: blockout - pegboard, workbench and hanging lamp` (`drawBoard`, drawn on `[data-workshop-board]`).
  - `// ART: blockout - weapon finish (re-tinted blaster)` (`drawFinish`).
  - `// ART: blockout - outfit on a hanger` (`drawOutfit`).
  - `// ART: blockout - upgrade in a labelled tin` (`drawUpgrade`).
  - `// ART: blockout - outfit lineup (one outfit per hired character)` (`drawOutfitLineup`).
- `game/lib/hero.js`:
  - `// ART: blockout - weapon finish colours` (`finishTint`) and `// ART: blockout - weapon finish re-tint` (`drawBlaster` body/bands re-tint).
- `game/lib/ledger.js`:
  - `// ART: blockout - round/oval rubber stamp` (`drawStampBlockout`).
- `game/css/hud.css`:
  - `/* ART: blockout - chalkboard: dark green board in a wooden frame, chalk text */` (`.daily-board`).
  - The green-cloth Ledger/High Scores book (`.ledger-book`, `.book-spread`, `.book-page`).

## Notes

- **Extra lines written** (data/DOM text, not STORY.md): the Workshop shelf titles and item labels ("Weapon finishes", "Outfits · Free Play", "Upgrades · Free Play", the finish/outfit/upgrade names and notes), the confirm "Buy … for N?" / "Buy" / "Keep my tokens", "Spend your brass", "The job of the day", "Play today", the Daily board's "Today's best …", "Personal best …" and "Nothing yet. Take today's job from the title card.", and the four title buttons "Daily Job", "Workshop", "Ledger", "High Scores". All the stamp and modifier names are taken verbatim from the prompt.
- Shared files edited carefully and only for prompt 24: `index.html` (four title buttons + the Workshop/Ledger/High Scores/Daily cards + stamp tag + red daily line + token counters), `screens.js` (show/fillResults wiring), `main.js` (routing, token earning, QA hooks), `progress.js` (tokens/stamps/upgrades/finishes/outfits/daily/totals), `hud.css` (styles), `checks.mjs` (the prompt 24 section only, before the final no-console-errors check). Minimal event hooks added for the four room-specific achievements: `spiders.js` (`egg-hit`), `bosses/spider-queen.js` (`queen-line-cut`), `rooms/greenhouse/room.js` (`pot-kill`), `rooms/basement/room.js` (`blackout`).
- `regress.mjs` is unchanged. No review sheet was made. No git commits. `.scratch/` emptied at the end (after the gallery build).


## Neon art pass

Painted by **Neon** (A1 art pass only — no token math, prices, stamps, daily seeds, IDs, progress fields, or checks changed). All art stays strictly inside `S.palette`, caches static canvases offscreen once, and uses zero per-frame blur.

### What was painted

- **Workshop (`game/lib/workshop.js`, `game/css/hud.css`):**
  - Full `1560 × 920` cached pegboard backdrop (`drawBoard`): walnut timber frame, warm oak/umber perforated pegboard with bevelled hole grid, turned brass garment rail with flanged end mounts, oak workbench tabletop with plank seams, bullnose overhang and dark walnut apron with brass drawer pulls, and a hanging moss-enamel workshop lamp casting a soft cached amber cone (`ctx.filter = 'blur(34px)'` baked once into the cache).
  - Nine weapon finishes (`drawFinish`) painted as actual Vacuum Blaster, Web-Cutter, and Foam Spray silhouettes hanging from forged pegboard J-hooks; six outfits (`drawOutfit`) on carved wooden coat hangers looping over the brass rail; three upgrades (`drawUpgrade`) as open hinged brass/tinplate workshop tins (`PUMP PARTS`, `TANK GAUGE`, `GRIP WEIGHTS`) with painted brass parts and riveted level pips; `drawOutfitLineup` using live `S.Hero` rigs.
  - Price tags styled as tied manila luggage tags with punched eyelets and CSS brass coin discs (replacing color emoji); map and Workshop token counters styled as machined brass coin-slot till boxes with recessed vertical slots, corner screws, and dark mechanical readouts; results card `+tokens` line paired with an embossed brass coin disc.
- **Ledger & High Scores (`game/lib/ledger.js`, `game/css/hud.css`):**
  - Faded moss-green woven bookcloth cover with blind-tooled gilt inner trim, cream laid accounting pages with stacked page-edge thickness, central spine gutter shadow, draped woven plum ribbon bookmark, double crimson vertical accounting rules (`Stamp | Merit | Date`), and pencilled outlines on unearned rows — matching `scrapbook.js` craft across both Merit Ledger and High Scores.
  - 20 unique hand-cut rubber stamps (`drawRubberStamp`, 2× HiDPI cached) mixing round and oval profiles in oxblood red, indigo blue, and plum violet inks with uneven hand-pressure shading, organic tilt, and `destination-out` dry-ink paper stippling.
  - Earned stamp tag in play (`.stamp-tag`) styled as a pointed manila parcel tag with a brass eyelet, dashed slip rule, and real stamped canvas tucked cleanly below the brass score plate.
- **Weapon finishes in play (`game/lib/hero.js`):**
  - Palette-derived `FINISH_PALETTES` wired through `drawBlaster`, `drawWebCutter`, `drawFoamSprayer`, and `drawLookBlaster`: **Brass & Walnut** (warm brass bands with sculpted walnut grip and stock woodgrain), **Enamel Teal** (glossy specular highlight with bone-cream trim and grip), and **Night Black** (matte obsidian charcoal with bright steel edge highlights).
- **Six Free Play outfits worn in play (`game/lib/hero.js`):**
  - **The Curious Kid:** `rain-day` (yellow sou'wester & oilskin raincoat over dark trousers and yellow wellies), `scout` (moss scout cap & shirt, yellow neckerchief, badge-studded merit sash).
  - **The Heir:** `garden` (woven straw sunhat with green ribbon, sage linen garden apron with tool pocket), `sunday` (navy cardigan over cream blouse with a luminous glass-bead necklace — distinct from Agatha).
  - **The Ghost Hunter:** `night-shift` (slate-grey trench coat with brass cap-mounted torch), `paranormal-pro` (plum double-breasted coat with mustard scarf and twin brass V-splayed antennae on the EMF reader).
- **Daily board & red work-order line (`game/lib/daily.js`, `game/css/hud.css`):**
  - Cached `1220 × 1020` chalkboard on a wooden A-frame easel stand (`paintChalkboardStand`): apex hinge with brass bolt, bevelled oak-and-walnut frame with corner rivets, matte dark-pine slate with faint wiped chalk clouds, protruding wooden chalk tray holding three chalk sticks and a felt eraser, and angled oak easel legs with crossbar. Dates, rooms, modifiers, scores, and personal bests rendered in chalk; active Daily Job work order displays the handwritten red-ink `.work-order__daily` line.

### How story mode stays identical

- `finishTint()` returns `null` when the equipped finish is `'factory'` (the default in story mode). `drawBlaster` branches directly into the untouched original Factory drawing path whenever `tint === null`, avoiding even subtle gradient-stop rounding drift.
- Outfit branches in `drawLook*` check `this.outfit`, which stays `null` in story mode (and the Exterminator never wears an outfit).
- Verified with `node regress.mjs`: `0 px differ, max 0` on canvas in every state (`dirty`, `action`, `makeover`, `clean`, `results`).

### Critique rounds

- **Round 1 → Round 2:** Inspected 12 full-viewport screenshots covering all 8 review cells plus confirmation slip, 3-finish comparison trio, both 3-outfit lineups (all 6 outfits on the rig), and High Scores. Fixed:
  1. **Workshop:** Removed rectangular grid-tile boxes behind unselected hanging items so weapons hang straight off pegboard hooks; aligned Shelf 2 hanger hooks onto the brass garment rail (`railY = 398`); lowered the oak workbench (`benchY = h - 226`) and lifted Shelf 3 title onto the pegboard so the three brass-parts tins sit squarely on the sunlit oak planks; softened the hanging lamp cone via cached blur.
  2. **Daily board:** Replaced proportional grid columns with explicit non-colliding tracks and tightened vertical rhythm so all 14 dates/scores and the personal-best footer fit cleanly on single lines inside the slate frame without wrapping or clipping.
  3. **Ledger & High Scores:** Left-aligned merit names, `Merit` column header, and High Scores `Story` heading; shifted `.stamp-tag` up to `top: 158px` to stay neatly tucked under the score plate.
  4. **Outfits & finishes (`hero.js`):** Enriched Enamel Teal, Sunday navy, and Paranormal Pro plum contrast; raised Kid's Rain Day coat hem to show dark trousers above the yellow wellies; enlarged Scout badges, Heir Sunday's glass-bead necklace (clearly visible above the blaster), and Paranormal Pro's twin V-splayed brass antennae.
- **Round 2 → Final sheet:** Re-shot and inspected all 12 views, then assembled `review/prompts/24-progression-achievements/sheet.jpg` with all 8 cells clean, aligned, and verified with 0 page errors.

### Checks (as printed)

- `node regress.mjs` — `dirty`, `action`, `makeover`, `clean`, `results`: `canvas 0 px differ, max 0 OK`; `no page errors`; `REGRESSION: canvas identical to the reference in every state`.
- `node checks.mjs` — `all checks passed` (279 passed, 0 failed, including all 22 checks in `prompt 24: tokens, Workshop, Ledger & Daily Job`; `no console errors`).
- `node review.mjs audit` — exit 0, empty output (no stray images; `.scratch/24-art/` emptied).
- `node review.mjs gallery` — rebuilt cleanly.


**Architect review (2026-12-01):** approved from the sheet and the checks above (279 pass, regress identical, audit clean). The Workshop reads as a real workshop, the Ledger and the Daily chalkboard fit the house. The extra UI lines listed above are approved as written. Claude Code's own review line was not written; this replaces it.


**Claude Code review:** approved (2026-12-01; the architect approved from the sheet).

- [LOGIC]+[TEXT] DeepSeek v4 Pro (65.9 min); outfit fix by `engineer` (owned + worn, Wear/Wearing, worn in Free Play and Daily, never story; 6 checks); [ART] Gemini 4 Neon XHigh (54.4 min). Reviewed by Opus.
- Combined with 25 (Windows node, CPU 1 %): checks 279 pass; regress identical. Open at approval, fixed under `briefs/24-25-fix-review.md`: flowtest stopped at 104 (a test click blocked by 25's radio overlay) and the Kitchen measured +1.45 ms p95 against `a8db726` (Attic +0.65).
