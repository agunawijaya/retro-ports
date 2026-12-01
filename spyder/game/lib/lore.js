/*
 * Spyder — Lore collectibles system.
 *
 * One shared file for all twelve lore items:
 *   - Reveal rules: 'web' (<30% intact), 'breakable' (box broken),
 *     'prop' (shot 3 times), 'makeover' (after room is clean).
 *   - Glint: a small sparkle every 1.5 s.
 *   - Pickup: soft chime, paper flip to HUD top-left, +200, 3 s handwritten line.
 *   - Blockout drawings for all twelve items.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;

  // ── Blockout drawing for each lore item ─────────────────────────────────

  // ART: blockout - postcard
  function drawPostcard(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.05);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 8, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Card base
    ctx.fillStyle = P.linen;
    ctx.fillRect(-12, -8, 24, 16);
    // Stamp
    ctx.fillStyle = P.rust;
    ctx.fillRect(5, -6, 5, 5);
    // Inscribed lines
    ctx.fillStyle = S.rgba(P.taupe, 0.4);
    ctx.fillRect(-9, -2, 10, 1.5);
    ctx.fillRect(-9, 2, 18, 1.5);
    ctx.fillRect(-9, 5, 14, 1.5);
    ctx.restore();
  }

  // ART: blockout - tin whistle
  function drawTinWhistle(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 5, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Whistle body (metal / brass cylinder)
    ctx.fillStyle = P.brass;
    ctx.fillRect(-11, -3, 22, 6);
    // Mouthpiece notch
    ctx.fillStyle = P.soot;
    ctx.fillRect(-9, -3, 3, 2);
    // Finger holes
    ctx.fillStyle = P.soot;
    ctx.beginPath();
    ctx.arc(-2, 0, 1, 0, Math.PI * 2);
    ctx.arc(2, 0, 1, 0, Math.PI * 2);
    ctx.arc(6, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    // Tag label on string
    ctx.fillStyle = P.bone;
    ctx.fillRect(8, -7, 7, 5);
    ctx.restore();
  }

  // ART: blockout - cassette
  function drawCassette(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.04);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 9, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cassette shell
    ctx.fillStyle = P.umber;
    ctx.fillRect(-13, -8, 26, 16);
    // Paper label
    ctx.fillStyle = P.bone;
    ctx.fillRect(-10, -5, 20, 10);
    // Spool holes
    ctx.fillStyle = P.soot;
    ctx.beginPath();
    ctx.arc(-5, 0, 2.2, 0, Math.PI * 2);
    ctx.arc(5, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ART: blockout - shopping list
  function drawShoppingList(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.06);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 12, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Narrow paper strip
    ctx.fillStyle = P.bone;
    ctx.fillRect(-7, -12, 14, 24);
    // Pencil list lines
    ctx.fillStyle = S.rgba(P.taupe, 0.5);
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(-5, -8 + i * 4, 10, 1.2);
    }
    ctx.restore();
  }

  // ART: blockout - cracker crown
  function drawCrackerCrown(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 8, 14, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Crown base with zig-zag points
    ctx.fillStyle = P.amber;
    ctx.beginPath();
    ctx.moveTo(-13, 6);
    ctx.lineTo(13, 6);
    ctx.lineTo(13, -2);
    ctx.lineTo(8, 2);
    ctx.lineTo(4, -6);
    ctx.lineTo(0, 1);
    ctx.lineTo(-4, -6);
    ctx.lineTo(-8, 2);
    ctx.lineTo(-13, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ART: blockout - plaster tin
  function drawPlasterTin(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 7, 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Round metal tin
    ctx.fillStyle = P.taupe;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.bone;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cross mark
    ctx.strokeStyle = P.rust;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -2.5);
    ctx.lineTo(4, 2.5);
    ctx.moveTo(4, -2.5);
    ctx.lineTo(-4, 2.5);
    ctx.stroke();
    ctx.restore();
  }

  // ART: blockout - key on a ribbon
  function drawKeyOnRibbon(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 9, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Red / plum ribbon
    ctx.strokeStyle = P.plum;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(4, -4, 0, 0);
    ctx.stroke();
    // Brass key
    ctx.fillStyle = P.brass;
    // Bow
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.soot;
    ctx.beginPath();
    ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Shaft & bit
    ctx.fillStyle = P.brass;
    ctx.fillRect(-1.2, 3, 2.4, 9);
    ctx.fillRect(1, 8, 3, 2);
    ctx.fillRect(1, 11, 2.5, 1.5);
    ctx.restore();
  }

  // ART: blockout - thin letter
  function drawThinLetter(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.05);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 8, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Envelope body
    ctx.fillStyle = P.bone;
    ctx.fillRect(-12, -7, 24, 14);
    // Flap lines
    ctx.strokeStyle = S.rgba(P.taupe, 0.45);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-12, -7);
    ctx.lineTo(0, 1);
    ctx.lineTo(12, -7);
    ctx.stroke();
    ctx.restore();
  }

  // ART: blockout - second drawing
  function drawSecondDrawing(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.03);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 11, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Paper sheet
    ctx.fillStyle = P.linen;
    ctx.fillRect(-10, -10, 20, 20);
    // Orange stick figure
    ctx.fillStyle = P.jumpsuit;
    ctx.beginPath();
    ctx.arc(0, -5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.jumpsuit;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(0, 3);
    ctx.moveTo(-4, -1);
    ctx.lineTo(4, -1);
    ctx.moveTo(0, 3);
    ctx.lineTo(-3, 8);
    ctx.moveTo(0, 3);
    ctx.lineTo(3, 8);
    ctx.stroke();
    ctx.restore();
  }

  // ART: blockout - folded will
  function drawFoldedWill(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.04);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 11, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Folded parchment
    ctx.fillStyle = P.bone;
    ctx.fillRect(-8, -10, 16, 20);
    // Fold creases
    ctx.strokeStyle = S.rgba(P.taupe, 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-8, -3);
    ctx.lineTo(8, -3);
    ctx.moveTo(-8, 4);
    ctx.lineTo(8, 4);
    ctx.stroke();
    // Red ribbon band
    ctx.fillStyle = P.plum;
    ctx.fillRect(-8, -1, 16, 2.5);
    ctx.restore();
  }

  // ART: blockout - hairbrush
  function drawHairbrush(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.06);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 6, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wooden handle & oval head
    ctx.fillStyle = P.walnut;
    ctx.fillRect(-12, -1.5, 10, 3);
    ctx.beginPath();
    ctx.ellipse(3, 0, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bristles
    ctx.fillStyle = P.linen;
    ctx.beginPath();
    ctx.arc(0, -2, 1, 0, Math.PI * 2);
    ctx.arc(4, -2, 1, 0, Math.PI * 2);
    ctx.arc(2, 1, 1, 0, Math.PI * 2);
    ctx.arc(6, 1, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ART: blockout - hand-drawn map
  function drawHandDrawnMap(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.02);
    // Contact shadow
    ctx.fillStyle = S.rgba(P.soot, 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 11, 12, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Folded map paper
    ctx.fillStyle = P.linen;
    ctx.fillRect(-11, -10, 22, 20);
    // Rooms grid ink
    ctx.strokeStyle = S.rgba(P.soot, 0.45);
    ctx.lineWidth = 1;
    ctx.strokeRect(-8, -7, 16, 14);
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 7);
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
    // Crossed out marks (pencil/ink)
    ctx.strokeStyle = S.rgba(P.rust, 0.7);
    ctx.beginPath();
    ctx.moveTo(-7, -6);
    ctx.lineTo(-1, -1);
    ctx.moveTo(1, -6);
    ctx.lineTo(7, -1);
    ctx.moveTo(1, 1);
    ctx.lineTo(7, 6);
    ctx.stroke();
    ctx.restore();
  }

  const DRAW_FNS = {
    postcard: drawPostcard,
    'tin-whistle': drawTinWhistle,
    cassette: drawCassette,
    'shopping-list': drawShoppingList,
    'cracker-crown': drawCrackerCrown,
    'plaster-tin': drawPlasterTin,
    'key-on-ribbon': drawKeyOnRibbon,
    'thin-letter': drawThinLetter,
    'second-drawing': drawSecondDrawing,
    'folded-will': drawFoldedWill,
    hairbrush: drawHairbrush,
    'hand-drawn-map': drawHandDrawnMap,
  };

  // Helper to draw glint (a small 4-point sparkle)
  function drawGlint(ctx, x, y, size = 6) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = P.dawn;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.28, -size * 0.28);
    ctx.lineTo(size, 0);
    ctx.lineTo(size * 0.28, size * 0.28);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.28, size * 0.28);
    ctx.lineTo(-size, 0);
    ctx.lineTo(-size * 0.28, -size * 0.28);
    ctx.closePath();
    ctx.fill();
    // Bright white center catch-light
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // A sentence never ends inside an open quotation mark: a quote that
  // contains its own sentence-ending punctuation ("We can't come this
  // year either. I'm so sorry, Aggie.") runs to the end of the quote
  // rather than splitting at the first full stop found inside it.
  function firstSentenceOf(text) {
    let inQuote = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') {
        inQuote = !inQuote;
        continue;
      }
      if (inQuote) continue;
      if (ch === '.' || ch === '?' || ch === '!') {
        const rest = text.slice(i + 1);
        if (rest === '' || /^\s/.test(rest)) {
          return text.slice(0, i + 1);
        }
      }
    }
    return text;
  }

  // ── Lore Item Instance ──────────────────────────────────────────────────

  class LoreItem {
    constructor(data, room, world) {
      this.id = data.id;
      this.name = data.name || data.title || data.id;
      this.title = this.name;
      this.text = data.text;
      this.firstSentence = data.firstSentence || firstSentenceOf(data.text);
      this.x = data.x;
      this.y = data.y;
      this.hiddenBy = data.hiddenBy; // 'web' | 'breakable' | 'prop' | 'makeover'
      this.webIndex = data.webIndex ?? 0;
      this.boxIndex = data.boxIndex ?? 0;
      this.prop = data.prop ? { ...data.prop, hits: 0, maxHits: data.prop.maxHits || 3 } : null;

      this.room = room;
      this.world = world;
      this.revealed = false;
      this.collected = false;

      this.glintTimer = 0;
      this.bobTime = 0;

      // Falling physics once revealed (web/breakable/prop): the item drops
      // from its hiding place to the highest surface below it that the
      // hero can actually stand on.
      this.restY = this.y;
      this.vy = 0;
      this.bounces = 0;
      this.settled = this.hiddenBy === 'makeover';

      // A makeover item is revealed by the cleaning sweep and collects
      // itself a beat later; there is no hero movement during the
      // makeover, so it cannot be walked into.
      this.makeoverCollectTimer = 0;

      // Paper flip animation when collected
      this.flipping = false;
      this.flipProgress = 0;
      this.flipStartX = 0;
      this.flipStartY = 0;
    }

    reveal() {
      if (this.revealed || this.collected) return;
      this.revealed = true;
      this.glintTimer = 0;
      if (this.hiddenBy === 'makeover') {
        // No hero movement during the makeover: collect itself a beat
        // after the sweep uncovers it (see checkMakeover()).
        this.makeoverCollectTimer = 1.0;
      } else {
        // Fall from the hiding place to the nearest surface below it
        // that the hero can stand on.
        this.restY = this.restSurface();
        this.vy = 0;
        this.bounces = 0;
        this.settled = false;
      }
    }

    // The highest surface below the item's hiding y that spans its x: a
    // platform top from layout.platforms, or (since every room's 'floor'
    // platform spans the whole width) the floor itself as a fallback.
    restSurface() {
      const layout = this.world.layout || {};
      const platforms = layout.platforms || [];
      let best = null;
      for (const p of platforms) {
        if (this.x < p.x0 || this.x > p.x1) continue;
        if (p.y < this.y) continue; // above the hiding place: not a landing surface
        if (!best || p.y < best.y) best = p;
      }
      if (best) return best.y;
      return layout.GROUND ?? this.y;
    }

    updateFall(dt) {
      const GRAVITY = 2400; // px/s^2
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= this.restY) {
        this.y = this.restY;
        if (this.bounces < 1 && this.vy > 60) {
          this.vy = -this.vy * 0.28; // one small bounce
          this.bounces += 1;
        } else {
          this.vy = 0;
          this.settled = true;
        }
      }
    }

    collect() {
      if (this.collected) return;
      this.collected = true;
      this.flipping = true;
      this.flipProgress = 0;
      this.flipStartX = this.x;
      this.flipStartY = this.y;

      // 1. Soft chime
      if (this.world.audio) {
        this.world.audio.play('chime', 0.85);
      }

      // 2. +200 score award
      if (typeof this.world.award === 'function') {
        this.world.award(200, this.x, this.y, '+200', { flat: true });
      }

      // 3. Small handwritten line on screen for 3 s (first sentence of text)
      if (this.world.hud && typeof this.world.hud.showNote === 'function') {
        this.world.hud.showNote(this.firstSentence, 3000);
      }

      // 4. Save to progress
      if (S.progress) {
        S.progress.recordLore(this.room.id);
      }
    }

    checkPropHit(ax, ay, bx, by) {
      if (this.revealed || this.collected || !this.prop) return false;
      const p = this.prop;
      const dist = S.pointSegmentDistance(p.x + p.w / 2, p.y + p.h / 2, ax, ay, bx, by);
      if (dist <= Math.max(p.w, p.h) / 2 + 6) {
        p.hits++;
        if (this.world.audio) this.world.audio.play('pop', 0.8);
        if (this.world.burst) this.world.burst.fibres(p.x + p.w / 2, p.y + p.h / 2, 8);
        if (p.hits >= p.maxHits) {
          if (this.world.audio) this.world.audio.play('rip', 0.8);
          if (this.world.burst) this.world.burst.airPuff(p.x + p.w / 2, p.y + p.h / 2, -Math.PI / 2);
          this.reveal();
        }
        return true;
      }
      return false;
    }

    checkWeb() {
      if (this.revealed || this.collected || this.hiddenBy !== 'web') return;
      const webs = this.world.webs;
      if (!webs || webs.length === 0) return;
      let targetWeb = webs[this.webIndex];
      if (!targetWeb) {
        // Find web closest to lore pos
        let bestDist = Infinity;
        for (const w of webs) {
          const d = Math.hypot(w.hub.x - this.x, w.hub.y - this.y);
          if (d < bestDist) {
            bestDist = d;
            targetWeb = w;
          }
        }
      }
      if (targetWeb && targetWeb.intactness < 0.30) {
        this.reveal();
      }
    }

    checkBreakable() {
      if (this.revealed || this.collected || this.hiddenBy !== 'breakable') return;
      const breakables = this.world.breakables;
      if (!breakables || breakables.length === 0) return;
      const b = breakables[this.boxIndex] || breakables[0];
      if (b && b.broken) {
        this.reveal();
      }
    }

    // Revealed as the cleaning wave passes its x, not the instant the
    // makeover starts — so the player sees it uncovered rather than
    // simply appearing.
    checkMakeover() {
      if (this.revealed || this.collected || this.hiddenBy !== 'makeover') return;
      const mk = this.world.mk;
      if (this.world.state === 'makeover' && mk && mk.sweepX >= this.x) {
        this.reveal();
      }
    }

    update(dt) {
      // Check passive reveal rules
      if (!this.revealed && !this.collected) {
        if (this.hiddenBy === 'web') {
          this.checkWeb();
        } else if (this.hiddenBy === 'breakable') {
          this.checkBreakable();
        } else if (this.hiddenBy === 'makeover') {
          this.checkMakeover();
        }
      }

      if (this.revealed && !this.collected) {
        this.glintTimer += dt;
        this.bobTime += dt;

        if (this.hiddenBy === 'makeover') {
          // Collects itself a beat after the sweep reveals it; the hero
          // gets no input during the makeover, so nothing to walk into.
          this.makeoverCollectTimer -= dt;
          if (this.makeoverCollectTimer <= 0) {
            this.collect();
          }
        } else {
          if (!this.settled) this.updateFall(dt);

          // Check hero collection. Both hero.y and a settled item's y
          // are feet-level (the surface they share), so once the item
          // has landed the check compares them directly; while it is
          // still falling, keep the original "reach up/down" allowance.
          const hero = this.world.hero;
          if (hero) {
            const dx = hero.x - this.x;
            const dy = this.settled ? hero.y - this.y : (hero.y - 45) - this.y;
            if (Math.hypot(dx, dy) < 45) {
              this.collect();
            }
          }
        }
      }

      if (this.flipping) {
        this.flipProgress += dt / 0.7; // 0.7 s paper flip duration
        if (this.flipProgress >= 1) {
          this.flipping = false;
        }
      }
    }

    draw(ctx) {
      if (this.revealed && !this.collected) {
        const drawFn = S.lore.DRAW_FNS[this.id] || drawPostcard;
        ctx.save();
        drawFn(ctx, this.x, this.y);

        // Glint sparkle every 1.5 s
        const phase = (this.glintTimer % 1.5) / 1.5;
        if (phase < 0.22) {
          const k = Math.sin((phase / 0.22) * Math.PI);
          S.lore.drawGlint(ctx, this.x + 3, this.y - 8, 4 + k * 5);
        }
        ctx.restore();
      }

      // Paper flip animation arcing into the HUD top-left (approx x: 80, y: 50).
      // The arc itself (where the paper is right now) is computed here; what
      // it looks like at that point is up to S.lore.drawFlip.
      if (this.flipping) {
        const p = S.clamp(this.flipProgress, 0, 1);
        const easeP = p * (2 - p); // easeOutQuad
        const targetX = 80;
        const targetY = 50;
        const arcY = -60 * Math.sin(p * Math.PI);
        const currX = S.lerp(this.flipStartX, targetX, easeP);
        const currY = S.lerp(this.flipStartY, targetY, easeP) + arcY;
        S.lore.drawFlip(ctx, currX, currY, p, this.id);
      }
    }
  }

  // The bone-rectangle paper flip, used until art replaces it.
  function drawFlip(ctx, x, y, progress, id) {
    const p = S.clamp(progress, 0, 1);
    const alpha = 1 - p * p;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p * Math.PI * 4);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = P.bone;
    ctx.fillRect(-8, -6, 16, 12);
    ctx.restore();
  }

  // ── Public API ──────────────────────────────────────────────────────────

  S.lore = {
    create(data, room, world) {
      return new LoreItem(data, room, world);
    },
    drawItem(ctx, id, x, y) {
      const fn = S.lore.DRAW_FNS[id] || drawPostcard;
      fn(ctx, x, y);
    },
    drawGlint,
    drawFlip,
    DRAW_FNS,
  };
})();
