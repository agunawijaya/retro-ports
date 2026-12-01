/*
 * Spyder — the four comic-panel cutscenes (Prompt 18, A1).
 *
 * Each panel is 900×500, painted once with S.paint into an offscreen
 * canvas and cached; only its small animation (flicker, dust motes,
 * glints, light coming on) runs per frame.
 *
 * Composition rules (ART-DIRECTION.md & STORY.md):
 *   - Palette colours only; saturation comes only from light.
 *   - Strong value contrast with one unmistakable focal point per panel.
 *   - Hero faces stay in shadow or turned away so he is never identified
 *     before the endings; reuse his chibi proportions and orange suit.
 *   - Prologue 4 reuses the Front Porch's palette and silhouette from the
 *     front gate at dusk, with the round attic window flickering.
 *   - After Act 3 panel 4 is black with only the caption slip and a faint
 *     warm glow while the two-note whistle plays.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const { paintShape, wobblyPath, rectPoints, roundedRectPoints, ellipsePoints, softShadow, stain } = S.paint;

  const INK_BLUE = '#2E2059'; // Agatha's fountain-pen blue-black ink
  const INK_DARK = '#2A1F17';

  // Helper: wrap a paintOnce(ctx, size) + animate(ctx, t, size) pair into a
  // cached panel definition { draw(ctx, t, size), caption, hand, pan, ... }.
  function makePanel({ seed, caption, hand = false, pan = null, blackMat = false, paintOnce, animate }) {
    let cache = null;
    return {
      caption,
      hand,
      pan,
      blackMat,
      draw(ctx, t, size) {
        const w = size?.w || 900;
        const h = size?.h || 500;
        if (!cache) {
          cache = S.makeCanvas(w, h);
          const cg = cache.getContext('2d');
          paintOnce(cg, { w, h, seed });
        }
        ctx.drawImage(cache, 0, 0);
        if (animate) animate(ctx, t, { w, h, seed });
      },
    };
  }

  // ── Shared painterly building blocks ──────────────────────────────────

  // Paint a dark background wash with directional brush dabs (no blur filter
  // on the full 900×500 slab, keeping first-frame GPU upload fast).
  function paintBackdropSlab(g, w, h, topHex, botHex, seed, strokes = 110, angle = 0) {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, topHex);
    grad.addColorStop(1, botHex);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    const rng = S.createRng(seed);
    for (let i = 0; i < strokes; i++) {
      const x = rng.next() * w;
      const y = rng.next() * h;
      const len = rng.range(18, 68);
      const thick = rng.range(3, 11);
      const a = angle + rng.range(-0.25, 0.25);
      const base = S.mixHex(topHex, botHex, y / h);
      g.fillStyle = S.shade(base, rng.range(-0.14, 0.14), rng.range(0.08, 0.22));
      g.beginPath();
      g.ellipse(x, y, len, thick, a, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Soft warm or cool light pool without per-frame blur.
  function lightPool(g, x, y, rx, ry, color, alpha = 0.45) {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, S.rgba(color, alpha));
    grad.addColorStop(0.45, S.rgba(color, alpha * 0.48));
    grad.addColorStop(1, S.rgba(color, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Floating dust motes in a light region.
  function drawMotes(g, t, count, area, color, seed) {
    const rng = S.createRng(seed);
    g.save();
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const bx = area.x + rng.next() * area.w;
      const by = area.y + rng.next() * area.h;
      const sp = rng.range(0.4, 1.1);
      const ph = rng.next() * Math.PI * 2;
      const x = bx + Math.sin(t * sp + ph) * 14;
      const y = area.y + (((by - area.y - t * 8 * sp) % area.h + area.h) % area.h);
      const r = rng.range(1.3, 3.1);
      const pulse = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.2 + ph));
      g.fillStyle = S.rgba(color, pulse);
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  // Gloved hand and orange jumpsuit cuff for close-up panels.
  function drawCuffAndGlove(g, { x, y, angle = 0, scale = 1, flip = 1, seed = 10, openHand = false, sleeveLen = 230 }) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale * flip, scale);

    // Orange jumpsuit forearm sleeve.
    paintShape(g, roundedRectPoints(-20 - sleeveLen, -36, sleeveLen, 72, 14), {
      color: P.jumpsuit,
      lightDir: { x: 0.3, y: -0.9 },
      light: 0.2,
      shadow: 0.4,
      strokes: 9,
      strokeAngle: 0,
      innerShadow: 0.3,
      rim: 0.32,
      rimColor: P.amber,
      seed,
    });
    // Sleeve seam and brass wrist snap.
    g.fillStyle = P.jumpsuitShade;
    g.fillRect(-42, -35, 14, 70);
    g.fillStyle = P.brass;
    g.beginPath();
    g.arc(-35, -16, 5, 0, Math.PI * 2);
    g.fill();

    // Charcoal work glove cuff and palm.
    paintShape(g, roundedRectPoints(-28, -32, 62, 64, 16), {
      color: P.gear,
      lightDir: { x: 0.4, y: -0.8 },
      light: 0.22,
      shadow: 0.45,
      strokes: 8,
      innerShadow: 0.3,
      rim: 0.25,
      rimColor: P.amber,
      seed: seed + 1,
    });

    // Fingers.
    const fingers = openHand
      ? [
          [22, -24, 38, 15, -0.18],
          [26, -8, 42, 15, -0.04],
          [24, 8, 40, 15, 0.08],
          [18, 22, 32, 13, 0.22],
        ]
      : [
          [20, -22, 30, 16, 0.05],
          [24, -6, 32, 16, 0.08],
          [22, 10, 30, 15, 0.12],
          [16, 23, 24, 14, 0.18],
        ];
    for (const [fx, fy, fw, fh, rot] of fingers) {
      g.save();
      g.translate(fx, fy);
      g.rotate(rot);
      paintShape(g, roundedRectPoints(0, -fh / 2, fw, fh, 7), {
        color: P.gear,
        lightDir: { x: 0.3, y: -0.9 },
        light: 0.2,
        shadow: 0.4,
        strokes: 5,
        innerShadow: 0.2,
        rim: 0.2,
        seed: seed + 2,
      });
      g.restore();
    }
    // Thumb on top.
    g.save();
    g.translate(10, -28);
    g.rotate(-0.35);
    paintShape(g, roundedRectPoints(0, -8, 36, 17, 8), {
      color: S.shadeHex(P.gear, 0.08),
      lightDir: { x: 0.3, y: -0.9 },
      light: 0.24,
      shadow: 0.35,
      strokes: 5,
      innerShadow: 0.2,
      rim: 0.25,
      seed: seed + 3,
    });
    g.restore();

    g.restore();
  }

  // Shared instance of the real game Hero (game/lib/hero.js) so cutscene panels
  // reuse his exact chibi proportions, canister, hose, torso, boots, goggles & blaster.
  let _sharedHero = null;
  function getCutsceneHero() {
    if (!_sharedHero && S.Hero) {
      _sharedHero = new S.Hero(0, 0);
    }
    return _sharedHero;
  }

  // Draw the game's chibi hero (S.Hero) scaled into a panel while keeping his
  // face hidden: either turned three-quarter away ('back') or with his face in
  // deep shadow under the hood ('hood-shadow', never a blank black disc).
  function drawHeroBackSilhouette(
    g,
    {
      x,
      y,
      scale = 1,
      facing = 1,
      headTilt = 0,
      aim = -0.28,
      mode = 'back',
      showWeapon = true,
      raisedChinHand = false,
      shadow = true,
      rimColor = P.amber,
    }
  ) {
    const hero = getCutsceneHero();
    const hy = -134;
    const r = 33;

    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    if (shadow) {
      softShadow(g, 0, 3, 52, 12, 0.55);
    }
    g.scale(facing, 1);

    if (mode === 'hood-shadow' && hero) {
      // Three-quarter view using S.Hero's own body parts, with face in deep hood shadow.
      hero.time = 0;
      hero.vx = 0;
      hero.onGround = true;
      hero.recoil = 0;
      hero.drawCanister(g, 0);
      if (showWeapon) hero.drawHose(g, 0, aim);
      hero.drawLegs(g);
      hero.drawTorso(g, 0);
      if (showWeapon) hero.drawBackArm(g, 0, aim);
    } else {
      // Three-quarter back view: legs, far-side blaster peeking out, back of torso,
      // prominent backpack canister on the near side, and turned-away hooded head.
      if (hero) {
        hero.time = 0;
        hero.vx = 0;
        hero.onGround = true;
        hero.recoil = 0;
        hero.drawLegs(g);
        if (showWeapon) hero.drawHeldWeapon(g, aim);
      }

      // Back of the orange jumpsuit torso with belt & crossed canister straps.
      const top = -112;
      const bottom = -44;
      const tg = g.createLinearGradient(-26, 0, 26, 0);
      tg.addColorStop(0, P.jumpsuitShade);
      tg.addColorStop(0.55, P.jumpsuit);
      tg.addColorStop(1, S.shade(P.jumpsuit, 0.12));
      g.fillStyle = tg;
      g.beginPath();
      g.moveTo(-20, top + 8);
      g.quadraticCurveTo(0, top - 2, 20, top + 8);
      g.quadraticCurveTo(30, (top + bottom) / 2, 24, bottom);
      g.quadraticCurveTo(0, bottom + 8, -24, bottom);
      g.quadraticCurveTo(-30, (top + bottom) / 2, -20, top + 8);
      g.fill();

      // Utility belt & brass side clip.
      g.fillStyle = P.gear;
      g.fillRect(-25, bottom - 16, 50, 8);
      g.fillStyle = P.brass;
      g.fillRect(10, bottom - 17, 7, 10);

      // Diagonal equipment straps across the back.
      g.strokeStyle = S.shade(P.gear, -0.2);
      g.lineWidth = 5.5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-16, top + 6);
      g.lineTo(16, bottom - 15);
      g.moveTo(15, top + 8);
      g.lineTo(-14, bottom - 15);
      g.stroke();

      // Right arm & charcoal glove gripping the blaster or resting at side.
      const gx = showWeapon ? 34 : 22;
      const gy = showWeapon ? -78 : -56;
      g.strokeStyle = P.jumpsuit;
      g.lineWidth = 13;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(14, -90);
      g.quadraticCurveTo(24, -68, gx, gy);
      g.stroke();
      if (hero) hero.drawGlove(g, gx, gy);
    }

    // Chibi hooded head with goggles on the brow & brass headlamp (matching S.Hero.drawHead).
    g.save();
    g.translate(0, hy + r);
    g.rotate(headTilt);
    g.translate(0, -(hy + r));

    const hood = g.createRadialGradient(-8, hy - 14, 4, 0, hy, r + 10);
    hood.addColorStop(0, S.shade(P.jumpsuit, 0.15));
    hood.addColorStop(0.68, P.jumpsuit);
    hood.addColorStop(1, P.jumpsuitShade);
    g.fillStyle = hood;
    g.beginPath();
    g.ellipse(-2, hy - 2, r + 9, r + 8, 0, 0, Math.PI * 2);
    g.fill();

    if (mode === 'hood-shadow') {
      // Exact S.Hero face opening inside the hood, with the upper face/eyes lost in
      // a soft hood-brim shadow grading smoothly into warm shadowed skin on the cheeks & chin.
      g.save();
      g.beginPath();
      g.ellipse(4, hy + 4, r - 4, r - 6, 0, 0, Math.PI * 2);
      g.clip();

      const faceGrad = g.createLinearGradient(4, hy - 22, 4, hy + 30);
      faceGrad.addColorStop(0, S.mixHex(P.umber, P.soot, 0.45));
      faceGrad.addColorStop(0.46, S.mixHex(P.umber, P.skinShade, 0.42));
      faceGrad.addColorStop(0.74, S.mixHex(P.skinShade, P.umber, 0.22));
      faceGrad.addColorStop(1, S.mixHex(P.skin, P.skinShade, 0.45));
      g.fillStyle = faceGrad;
      g.fillRect(-r, hy - r, r * 2 + 12, r * 2 + 12);

      // Curved shadow cast by the top hood rim across the brow and eye line.
      const hoodCast = g.createRadialGradient(6, hy + 20, 6, 4, hy + 6, r);
      hoodCast.addColorStop(0, 'rgba(42, 31, 23, 0)');
      hoodCast.addColorStop(0.58, 'rgba(42, 31, 23, 0.32)');
      hoodCast.addColorStop(1, 'rgba(22, 18, 15, 0.78)');
      g.fillStyle = hoodCast;
      g.fillRect(-r, hy - r, r * 2 + 12, r * 2 + 12);

      // Subtle warm cheek blush & quiet closed mouth line in the lower half of the face.
      g.fillStyle = 'rgba(232, 120, 100, 0.18)';
      g.beginPath();
      g.ellipse(-4, hy + 15, 5.5, 3, 0, 0, Math.PI * 2);
      g.ellipse(22, hy + 15, 5.5, 3, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = S.rgba('#5A2E22', 0.55);
      g.lineWidth = 2.2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(4, hy + 20);
      g.quadraticCurveTo(9, hy + 22, 14, hy + 20);
      g.stroke();
      g.restore();

      // Inner rim line around the hood opening so the hood frames the shadowed face cleanly.
      g.strokeStyle = S.rgba(P.umber, 0.55);
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(4, hy + 4, r - 4, r - 6, 0, 0, Math.PI * 2);
      g.stroke();
    } else {
      // Turned three-quarter away: a sliver of shadowed cheek tucked inside the far hood rim.
      g.save();
      g.beginPath();
      g.ellipse(-2, hy - 2, r + 9, r + 8, 0, 0, Math.PI * 2);
      g.clip();
      const cheekGrad = g.createLinearGradient(12, hy - 16, 28, hy + 24);
      cheekGrad.addColorStop(0, S.mixHex(P.soot, P.umber, 0.5));
      cheekGrad.addColorStop(0.6, S.mixHex(P.skinShade, P.umber, 0.55));
      cheekGrad.addColorStop(1, S.mixHex(P.skinShade, P.umber, 0.35));
      g.fillStyle = cheekGrad;
      g.beginPath();
      g.ellipse(24, hy + 5, 16, 22, 0.12, 0, Math.PI * 2);
      g.fill();

      // Back cowl of the hood overlapping the turned-away cheek.
      g.fillStyle = hood;
      g.beginPath();
      g.ellipse(-8, hy - 2, r + 4, r + 8, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = P.jumpsuitShade;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(14, hy - 34);
      g.quadraticCurveTo(22, hy - 2, 16, hy + 28);
      g.moveTo(-22, hy - 34);
      g.quadraticCurveTo(-28, hy - 2, -18, hy + 30);
      g.stroke();
      g.restore();
    }

    // Goggle strap around the hood (exact S.Hero.drawHead style).
    g.fillStyle = P.gear;
    g.fillRect(-r - 4, hy - 26, r * 2 + 6, 8);
    if (mode !== 'hood-shadow') {
      g.fillStyle = P.brass;
      g.fillRect(-24, hy - 27, 10, 10);
    }

    // Goggles pushed up on the brow (blue-slate lenses + white glints).
    const gogglePositions = mode === 'hood-shadow' ? [-4, 20] : [12, 29];
    for (const gx of gogglePositions) {
      g.fillStyle = S.shade(P.gear, -0.3);
      g.beginPath();
      g.arc(gx, hy - 24, 9.5, 0, Math.PI * 2);
      g.fill();
      const lens = g.createLinearGradient(gx - 7, hy - 31, gx + 7, hy - 17);
      lens.addColorStop(0, '#9FC4D8');
      lens.addColorStop(1, '#2E4A5C');
      g.fillStyle = lens;
      g.beginPath();
      g.arc(gx, hy - 24, 6.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.beginPath();
      g.arc(gx - 2.5, hy - 26.5, 1.9, 0, Math.PI * 2);
      g.fill();
    }

    // Brass headlamp housing mounted on the strap.
    const lampX = mode === 'hood-shadow' ? 8 : 18;
    g.fillStyle = P.brass;
    g.beginPath();
    g.roundRect(lampX, hy - 40, 14, 10, 3);
    g.fill();
    g.fillStyle = '#FFF4D6';
    g.beginPath();
    g.arc(lampX + 12, hy - 35, 3.3, 0, Math.PI * 2);
    g.fill();

    // Hood drawstrings & rim highlight on the hood.
    g.strokeStyle = S.shade(P.linen, -0.1);
    g.lineWidth = 2;
    g.beginPath();
    if (mode === 'hood-shadow') {
      g.moveTo(-14, hy + r - 2);
      g.lineTo(-16, hy + r + 14);
      g.moveTo(2, hy + r);
      g.lineTo(3, hy + r + 16);
    } else {
      g.moveTo(12, hy + r - 3);
      g.lineTo(15, hy + r + 13);
    }
    g.stroke();

    g.strokeStyle = S.rgba(rimColor, 0.5);
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(-2, hy - 2, r + 8, -Math.PI * 0.82, -Math.PI * 0.12);
    g.stroke();
    g.restore();

    if (mode === 'hood-shadow') {
      if (raisedChinHand && hero) {
        // Puzzled hand raised to the chin (for the window reflection).
        g.strokeStyle = P.jumpsuit;
        g.lineWidth = 13;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(12, -88);
        g.quadraticCurveTo(28, -72, 12, -104);
        g.stroke();
        hero.drawGlove(g, 10, -106);
      } else if (showWeapon && hero) {
        hero.drawHeldWeapon(g, aim);
      }
    } else {
      // Prominent backpack tank & ribbed hose on the back (matching S.Hero.drawCanister).
      const cx = -14;
      const cy = -110;
      g.fillStyle = S.shade(P.gear, -0.15);
      g.beginPath();
      g.roundRect(cx - 14, cy, 28, 62, 12);
      g.fill();
      g.fillStyle = S.shade(P.gear, 0.18);
      g.fillRect(cx - 10, cy + 6, 5, 50);
      g.fillStyle = P.brass;
      g.fillRect(cx - 14, cy + 14, 28, 4);
      g.fillRect(cx - 14, cy + 44, 28, 4);
      g.fillStyle = S.shade(P.brass, -0.25);
      g.beginPath();
      g.arc(cx, cy - 2, 7, 0, Math.PI * 2);
      g.fill();

      // Ribbed hose looping from the bottom of the tank around the hip.
      g.strokeStyle = S.shade(P.gear, -0.3);
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx, -48);
      g.bezierCurveTo(cx + 2, -24, 28, -32, showWeapon ? 34 : 22, showWeapon ? -74 : -56);
      g.stroke();
      g.strokeStyle = S.rgba(P.linen, 0.22);
      g.lineWidth = 1.5;
      g.setLineDash([3, 5]);
      g.stroke();
      g.setLineDash([]);
    }

    g.restore();
  }

  // ══════════════════════════════════════════════════════════════════════
  // 1. PROLOGUE (before Room 1 — Front Porch)
  // ══════════════════════════════════════════════════════════════════════

  const prologuePanels = [
    // Panel 1: A lawyer's desk, an envelope addressed "To the Helper".
    makePanel({
      seed: 1101,
      caption: 'An envelope on a lawyer’s desk, addressed: "To the Helper."',
      hand: false,
      pan: { dx: -16, dy: -6 },
      paintOnce(g, { w, h }) {
        // Dark mahogany lawyer's office wall with wainscoting and carved mahogany desk surface.
        paintBackdropSlab(g, w, h, P.soot, P.umber, 1101, 90, 0);
        for (const wx of [60, 290, 520, 720]) {
          paintShape(g, rectPoints(wx, 12, 160, 56), {
            color: S.mixHex(P.umber, P.walnut, 0.35),
            lightDir: { x: -0.3, y: 0.9 },
            light: 0.14,
            shadow: 0.42,
            strokes: 5,
            innerShadow: 0,
            rim: 0,
            seed: 1110 + wx,
          });
        }

        // Mahogany desk top painted with S.paint (innerShadow/rim off on the large slab; lit edge drawn as a line).
        paintShape(g, [[18, 76], [w - 18, 76], [w, 442], [0, 442]], {
          color: P.walnut,
          lightDir: { x: -0.35, y: -0.9 },
          light: 0.22,
          shadow: 0.44,
          strokes: 13,
          strokeAngle: 0.03,
          innerShadow: 0,
          rim: 0,
          seed: 1102,
        });
        // Desk plank seams and lit front/top bevel lines.
        g.strokeStyle = S.rgba(P.amber, 0.34);
        g.lineWidth = 2;
        wobblyPath(g, [[20, 77], [w - 20, 77]], { wobble: 0.8, seed: 1112, closed: false });
        g.stroke();
        g.strokeStyle = S.rgba(P.soot, 0.5);
        g.lineWidth = 1.5;
        for (const py of [165, 275, 385]) {
          wobblyPath(g, [[12, py], [w - 12, py]], { wobble: 0.7, seed: 1115 + py, closed: false });
          g.stroke();
        }

        // Leather desk blotter in the centre with brass corner mounts.
        softShadow(g, w * 0.5, h * 0.56, 360, 175, 0.6);
        paintShape(g, roundedRectPoints(150, 118, 600, 284, 8), {
          color: S.mixHex(P.rust, P.umber, 0.45),
          lightDir: { x: -0.35, y: -0.9 },
          light: 0.18,
          shadow: 0.4,
          strokes: 11,
          innerShadow: 0,
          rim: 0,
          seed: 1103,
        });
        // Lit upper-left edge and gold-tooled border on the leather blotter.
        g.strokeStyle = S.rgba(P.amber, 0.35);
        g.lineWidth = 2;
        wobblyPath(g, [[154, 400], [154, 120], [746, 120]], { wobble: 0.8, seed: 1119, closed: false });
        g.stroke();
        g.strokeStyle = S.rgba(P.brass, 0.46);
        g.lineWidth = 1.6;
        g.strokeRect(166, 132, 568, 256);
        for (const [cx, cy, dx, dy] of [
          [150, 118, 1, 1],
          [750, 118, -1, 1],
          [150, 402, 1, -1],
          [750, 402, -1, -1],
        ]) {
          paintShape(g, [[cx, cy], [cx + dx * 34, cy], [cx, cy + dy * 34]], {
            color: P.brass,
            lightDir: { x: -0.4, y: -0.9 },
            light: 0.28,
            shadow: 0.4,
            strokes: 4,
            innerShadow: 0,
            rim: 0,
            seed: 1120 + cx + cy,
          });
        }

        // Stack of tied legal folders in shadow on the left.
        softShadow(g, 195, 245, 95, 55, 0.5);
        paintShape(g, roundedRectPoints(110, 170, 155, 115, 4), {
          color: S.mixHex(P.taupe, P.linen, 0.3),
          lightDir: { x: 0.5, y: -0.8 },
          light: 0.14,
          shadow: 0.42,
          strokes: 7,
          seed: 1104,
        });
        g.strokeStyle = P.rust;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(110, 226);
        g.lineTo(265, 226);
        g.stroke();
        // Small red wax seal & bow on the legal folder tie.
        g.fillStyle = P.rust;
        g.beginPath();
        g.arc(188, 226, 8, 0, Math.PI * 2);
        g.fill();

        // Brass inkwell & fountain pen on the right.
        softShadow(g, 720, 210, 48, 26, 0.55);
        paintShape(g, ellipsePoints(720, 196, 36, 26, 24), {
          color: P.brass,
          lightDir: { x: -0.6, y: -0.7 },
          light: 0.28,
          shadow: 0.45,
          strokes: 6,
          rim: 0.35,
          rimColor: P.amber,
          seed: 1105,
        });
        // Dark ink reservoir inside the brass inkwell.
        g.fillStyle = INK_BLUE;
        g.beginPath();
        g.ellipse(720, 192, 14, 10, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = P.dawn;
        g.lineWidth = 1.2;
        g.stroke();
        // Fountain pen with gold nib resting beside the blotter.
        S.paint.taperedLine(g, 665, 285, 755, 195, 9, 2.5, S.mixHex(P.soot, P.plum, 0.4));
        g.fillStyle = P.brass;
        g.beginPath();
        g.moveTo(665, 285);
        g.lineTo(652, 298);
        g.lineTo(671, 290);
        g.closePath();
        g.fill();

        // Green-shaded brass banker's lamp at top-left with brass stand & base.
        softShadow(g, 82, 165, 42, 20, 0.55);
        paintShape(g, ellipsePoints(82, 162, 34, 16, 20), {
          color: P.brass,
          lightDir: { x: 0.4, y: -0.8 },
          light: 0.28,
          shadow: 0.45,
          strokes: 5,
          seed: 1108,
        });
        g.strokeStyle = P.brass;
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(82, 160);
        g.quadraticCurveTo(68, 118, 115, 96);
        g.stroke();
        paintShape(g, [[45, 92], [205, 54], [230, 115], [30, 138]], {
          color: P.moss,
          lightDir: { x: 0.2, y: 0.9 },
          light: 0.22,
          shadow: 0.4,
          strokes: 7,
          rim: 0.4,
          rimColor: P.amber,
          seed: 1106,
        });

        // Strong warm lamp pool over the envelope (focal point).
        lightPool(g, 455, 255, 310, 210, P.amber, 0.42);

        // The cream envelope addressed "To the Helper".
        g.save();
        g.translate(458, 258);
        g.rotate(-0.065);
        softShadow(g, 6, 12, 185, 110, 0.62);
        paintShape(g, roundedRectPoints(-170, -96, 340, 192, 5), {
          color: P.bone,
          lightDir: { x: -0.4, y: -0.9 },
          light: 0.12,
          shadow: 0.22,
          strokes: 9,
          innerShadow: 0.22,
          rim: 0.35,
          rimColor: P.dawn,
          seed: 1107,
        });
        // Subtle envelope flap crease on the back/top.
        g.strokeStyle = S.rgba(P.walnut, 0.26);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-166, -92);
        g.lineTo(0, -28);
        g.lineTo(166, -92);
        g.stroke();

        // Postmark / solicitor stamp in top-right corner.
        g.strokeStyle = S.rgba(P.rust, 0.48);
        g.lineWidth = 1.4;
        g.strokeRect(98, -74, 48, 36);
        g.font = '11px "Special Elite", monospace';
        g.fillStyle = S.rgba(P.rust, 0.6);
        g.textAlign = 'center';
        g.fillText('ESTATE', 122, -53);

        // Agatha's handwriting: "To the Helper".
        g.fillStyle = INK_BLUE;
        g.font = '700 46px "Caveat", cursive';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('To the Helper', 0, 12);
        // Fountain-pen underline flourish.
        g.strokeStyle = S.rgba(INK_BLUE, 0.78);
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(-98, 38);
        g.quadraticCurveTo(0, 45, 102, 34);
        g.stroke();
        g.restore();
      },
      animate(g, t, { w, h }) {
        const flick = 0.88 + 0.12 * Math.sin(t * 3.1) + 0.04 * Math.sin(t * 11.7);
        S.light.glow(g, 138, 112, 160, P.amber, 0.32 * flick);
        S.light.glow(g, 458, 258, 260, P.amber, 0.26 * flick);
        drawMotes(g, t, 18, { x: 180, y: 70, w: 540, h: 310 }, P.dawn, 1109);
      },
    }),

    // Panel 2: The hero's hands opening it: a key, a letter.
    makePanel({
      seed: 1201,
      caption: 'Inside: an old front-door key, and a letter.',
      hand: false,
      pan: { dx: 14, dy: -8 },
      paintOnce(g, { w, h }) {
        // Painted mahogany desk planks & blotter corner beneath the hero's hands.
        paintBackdropSlab(g, w, h, P.soot, P.umber, 1201, 95, 0.05);
        paintShape(g, rectPoints(0, 56, w, h - 56), {
          color: P.walnut,
          lightDir: { x: 0.25, y: -0.95 },
          light: 0.2,
          shadow: 0.45,
          strokes: 11,
          strokeAngle: 0.04,
          innerShadow: 0,
          rim: 0,
          seed: 1211,
        });
        g.strokeStyle = S.rgba(P.amber, 0.28);
        g.lineWidth = 1.8;
        wobblyPath(g, [[0, 57], [w, 57]], { wobble: 0.8, seed: 1212, closed: false });
        g.stroke();
        g.strokeStyle = S.rgba(P.soot, 0.48);
        g.lineWidth = 1.5;
        for (const py of [158, 282, 398]) {
          wobblyPath(g, [[0, py], [w, py]], { wobble: 0.7, seed: 1213 + py, closed: false });
          g.stroke();
        }
        paintShape(g, roundedRectPoints(110, 92, 680, 316, 8), {
          color: S.mixHex(P.rust, P.umber, 0.5),
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.16,
          shadow: 0.42,
          strokes: 10,
          innerShadow: 0,
          rim: 0,
          seed: 1214,
        });
        g.strokeStyle = S.rgba(P.brass, 0.38);
        g.lineWidth = 1.5;
        g.strokeRect(126, 106, 648, 288);
        lightPool(g, w * 0.5, h * 0.46, 360, 230, P.amber, 0.44);

        // Open envelope on the left.
        g.save();
        g.translate(340, 245);
        g.rotate(-0.12);
        softShadow(g, 6, 12, 175, 110, 0.6);
        paintShape(g, roundedRectPoints(-160, -90, 300, 180, 5), {
          color: P.linen,
          lightDir: { x: 0.4, y: -0.8 },
          light: 0.16,
          shadow: 0.28,
          strokes: 8,
          seed: 1202,
        });
        // Open triangular flap sticking out to the right.
        paintShape(g, [[140, -90], [220, 0], [140, 90]], {
          color: P.bone,
          lightDir: { x: 0.3, y: -0.9 },
          light: 0.15,
          shadow: 0.25,
          strokes: 6,
          seed: 1203,
        });
        g.restore();

        // Folded letter sliding out of the envelope.
        g.save();
        g.translate(495, 222);
        g.rotate(0.06);
        softShadow(g, 5, 10, 155, 100, 0.55);
        paintShape(g, roundedRectPoints(-135, -82, 270, 164, 4), {
          color: P.bone,
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.14,
          shadow: 0.22,
          strokes: 8,
          rim: 0.35,
          rimColor: P.dawn,
          seed: 1204,
        });
        // Faint blue-black lines peeking on the folded sheet.
        g.fillStyle = S.rgba(INK_BLUE, 0.72);
        g.font = '700 28px "Caveat", cursive';
        g.fillText('Clean it first…', -95, -18);
        g.restore();

        // The antique brass front-door key on a faded red ribbon (focal point).
        g.save();
        g.translate(525, 268);
        g.rotate(0.18);
        softShadow(g, 4, 9, 105, 36, 0.65);

        // Ribbon loop and small cream estate key-tag ("No. 14").
        g.strokeStyle = P.rust;
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-78, -6);
        g.bezierCurveTo(-135, -42, -155, 28, -92, 34);
        g.stroke();

        g.save();
        g.translate(-138, 18);
        g.rotate(-0.35);
        paintShape(g, roundedRectPoints(-34, -15, 68, 30, 4), {
          color: P.linen,
          lightDir: { x: 0.3, y: -0.9 },
          light: 0.16,
          shadow: 0.28,
          strokes: 5,
          seed: 1208,
        });
        g.fillStyle = INK_DARK;
        g.font = '11px "Special Elite", monospace';
        g.textAlign = 'center';
        g.fillText('FRONT DOOR', 0, 4);
        g.restore();

        // Key bow (ornate oval ring), shaft, and bit teeth.
        paintShape(g, ellipsePoints(-58, 0, 28, 23, 24), {
          color: P.brass,
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.32,
          shadow: 0.42,
          strokes: 6,
          rim: 0.45,
          rimColor: P.dawn,
          seed: 1205,
        });
        g.fillStyle = P.umber;
        g.beginPath();
        g.ellipse(-58, 0, 11, 9, 0, 0, Math.PI * 2);
        g.fill();

        // Shaft & teeth.
        paintShape(g, roundedRectPoints(-32, -6, 112, 12, 4), {
          color: P.brass,
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.35,
          shadow: 0.4,
          strokes: 5,
          rim: 0.4,
          rimColor: P.dawn,
          seed: 1206,
        });
        paintShape(g, rectPoints(48, 6, 24, 22), {
          color: P.brass,
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.3,
          shadow: 0.45,
          strokes: 4,
          seed: 1207,
        });
        g.fillStyle = P.umber;
        g.fillRect(55, 12, 5, 16);
        g.fillRect(64, 6, 4, 10);
        g.restore();

        // The hero's two gloved hands with orange jumpsuit cuffs holding the envelope & key.
        drawCuffAndGlove(g, { x: 185, y: 320, angle: -0.28, scale: 1.08, flip: 1, seed: 1210 });
        drawCuffAndGlove(g, { x: 725, y: 335, angle: 0.26, scale: 1.08, flip: -1, seed: 1220, openHand: true });
      },
      animate(g, t) {
        // Warm glint travelling along the brass key.
        const gx = 490 + Math.sin(t * 1.6) * 55;
        const gy = 272 + Math.sin(t * 1.6) * 14;
        S.light.glow(g, gx, gy, 75, P.dawn, 0.55);
        S.light.glow(g, 480, 240, 240, P.amber, 0.22);
        drawMotes(g, t, 14, { x: 220, y: 80, w: 460, h: 280 }, P.dawn, 1299);
      },
    }),

    // Panel 3: The letter: "Clean it first. Then you will understand. — A."
    makePanel({
      seed: 1301,
      caption: 'Clean it first. Then you will understand. — A.',
      hand: true,
      pan: { dx: -12, dy: 8 },
      paintOnce(g, { w, h }) {
        // Painted mahogany desk planks & blotter edge beneath the unfolded letter.
        paintBackdropSlab(g, w, h, P.soot, P.umber, 1301, 85, -0.05);
        paintShape(g, rectPoints(0, 38, w, h - 38), {
          color: P.walnut,
          lightDir: { x: -0.25, y: -0.95 },
          light: 0.2,
          shadow: 0.45,
          strokes: 11,
          strokeAngle: -0.03,
          innerShadow: 0,
          rim: 0,
          seed: 1311,
        });
        g.strokeStyle = S.rgba(P.soot, 0.48);
        g.lineWidth = 1.5;
        for (const py of [140, 268, 392]) {
          wobblyPath(g, [[0, py], [w, py]], { wobble: 0.7, seed: 1312 + py, closed: false });
          g.stroke();
        }
        paintShape(g, roundedRectPoints(86, 68, 728, 358, 8), {
          color: S.mixHex(P.rust, P.umber, 0.48),
          lightDir: { x: -0.25, y: -0.95 },
          light: 0.16,
          shadow: 0.42,
          strokes: 10,
          innerShadow: 0,
          rim: 0,
          seed: 1315,
        });
        g.strokeStyle = S.rgba(P.brass, 0.36);
        g.lineWidth = 1.5;
        g.strokeRect(102, 82, 696, 330);
        lightPool(g, w * 0.5, h * 0.45, 390, 250, P.amber, 0.48);

        // Corner of the opened envelope with broken red wax seal behind top-left of letter.
        g.save();
        g.translate(250, 145);
        g.rotate(-0.18);
        paintShape(g, roundedRectPoints(-110, -75, 220, 150, 4), {
          color: S.shadeHex(P.linen, -0.14),
          lightDir: { x: -0.3, y: -0.9 },
          light: 0.12,
          shadow: 0.32,
          strokes: 6,
          seed: 1305,
        });
        paintShape(g, ellipsePoints(-65, -25, 22, 20, 20), {
          color: P.rust,
          lightDir: { x: -0.4, y: -0.8 },
          light: 0.2,
          shadow: 0.4,
          strokes: 5,
          seed: 1306,
        });
        g.restore();

        // The unfolded letter sheet in the centre of the pool.
        g.save();
        g.translate(450, 232);
        g.rotate(-0.025);
        softShadow(g, 8, 14, 270, 185, 0.68);
        paintShape(g, roundedRectPoints(-245, -162, 490, 324, 4), {
          color: P.bone,
          lightDir: { x: -0.25, y: -0.95 },
          light: 0.14,
          shadow: 0.24,
          strokes: 11,
          innerShadow: 0,
          rim: 0,
          seed: 1302,
        });
        g.strokeStyle = S.rgba(P.dawn, 0.55);
        g.lineWidth = 1.8;
        wobblyPath(g, [[-243, 158], [-243, -160], [243, -160]], { wobble: 0.7, seed: 1320, closed: false });
        g.stroke();

        // Age stains / foxing & horizontal fold creases on the letter.
        stain(g, 165, -95, 34, P.oak, 1303, 0.16);
        stain(g, -175, 88, 26, P.oak, 1304, 0.14);
        g.strokeStyle = S.rgba(P.walnut, 0.22);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-240, -2);
        g.lineTo(240, -2);
        g.stroke();

        // Faded engraved letterhead at top right.
        g.fillStyle = S.rgba(P.walnut, 0.55);
        g.font = '14px "Special Elite", monospace';
        g.textAlign = 'right';
        g.fillText('ASHWORTH HOUSE', 210, -122);

        // Agatha's fountain-pen handwriting in blue-black ink.
        g.fillStyle = INK_BLUE;
        g.textAlign = 'left';
        g.font = '700 48px "Caveat", cursive';
        g.fillText('Clean it first.', -185, -42);
        g.fillText('Then you will understand.', -185, 22);
        g.font = '700 42px "Caveat", cursive';
        g.textAlign = 'right';
        g.fillText('— A.', 175, 92);
        g.restore();

        // Hero's gloved thumb holding the bottom-left corner of the letter.
        drawCuffAndGlove(g, { x: 165, y: 365, angle: -0.35, scale: 1.0, flip: 1, seed: 1310 });
      },
      animate(g, t) {
        const pulse = 0.85 + 0.15 * Math.sin(t * 2.4);
        S.light.glow(g, 450, 220, 290, P.amber, 0.28 * pulse);
        drawMotes(g, t, 15, { x: 200, y: 60, w: 500, h: 300 }, P.dawn, 1399);
      },
    }),

    // Panel 4: The house at dusk from the gate; a light flickers in the attic window.
    // Reuses the Front Porch's palette and silhouette.
    makePanel({
      seed: 1401,
      caption: 'The house at dusk. High in the attic, a light flickers.',
      hand: false,
      pan: { dx: 0, dy: -14 },
      paintOnce(g, { w, h }) {
        // Dusk sky: a warm amber-gold & plum band low on the horizon grading up to dusk blue (no moon).
        const horizonY = 348;
        const sky = g.createLinearGradient(0, 0, 0, horizonY);
        sky.addColorStop(0, '#1B2942');
        sky.addColorStop(0.38, '#2C4263');
        sky.addColorStop(0.68, S.mixHex('#3B4F6B', P.plum, 0.42));
        sky.addColorStop(0.86, S.mixHex(P.rust, P.amber, 0.48));
        sky.addColorStop(1, S.mixHex(P.amber, P.dawn, 0.55));
        g.fillStyle = sky;
        g.fillRect(0, 0, w, h);

        // Painterly dusk sky brush dabs & low horizon glow.
        const skyRng = S.createRng(1401);
        for (let i = 0; i < 85; i++) {
          const sx = skyRng.next() * w;
          const sy = skyRng.next() * horizonY;
          const t = sy / horizonY;
          const base = t < 0.6 ? S.mixHex('#223452', '#3B4F6B', t / 0.6) : S.mixHex(P.plum, P.amber, (t - 0.6) / 0.4);
          g.fillStyle = S.shade(base, skyRng.range(-0.12, 0.14), skyRng.range(0.08, 0.22));
          g.beginPath();
          g.ellipse(sx, sy, skyRng.range(26, 78), skyRng.range(4, 12), skyRng.range(-0.12, 0.12), 0, Math.PI * 2);
          g.fill();
        }
        lightPool(g, w * 0.5, horizonY - 12, 460, 95, P.amber, 0.28);

        // Distant treeline and front yard ground painted with brush texture.
        paintShape(g, [[0, 342], [w, 342], [w, h], [0, h]], {
          color: S.mixHex(P.soot, P.umber, 0.35),
          lightDir: { x: 0, y: -1 },
          light: 0.14,
          shadow: 0.35,
          strokes: 9,
          innerShadow: 0,
          rim: 0,
          seed: 1402,
        });
        g.strokeStyle = S.rgba(P.amber, 0.22);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(0, 342);
        g.lineTo(w, 342);
        g.stroke();

        // Flagstone path from the gate to the porch steps with painted stone slabs.
        paintShape(g, [[392, h], [518, h], [482, 348], [438, 348]], {
          color: S.mixHex(P.taupe, P.umber, 0.52),
          lightDir: { x: 0, y: -1 },
          light: 0.16,
          shadow: 0.38,
          strokes: 7,
          innerShadow: 0,
          rim: 0,
          seed: 1403,
        });
        for (const [sy, sw, sh] of [[364, 42, 14], [386, 52, 16], [412, 62, 18], [442, 74, 20]]) {
          paintShape(g, roundedRectPoints(458 - sw / 2, sy, sw, sh, 4), {
            color: S.mixHex(P.taupe, P.linen, 0.18),
            lightDir: { x: 0, y: -1 },
            light: 0.18,
            shadow: 0.35,
            strokes: 4,
            innerShadow: 0,
            rim: 0,
            seed: 1410 + sy,
          });
        }

        // The Front Porch house (matching review/current/front-porch/dirty.jpg):
        // Grey-green clapboard siding, dark moss shutters, porch posts, swing, and lantern by the door.
        const clapboardBase = S.shadeHex(S.mixHex(S.mixHex(P.taupe, P.moon, 0.3), P.moss, 0.24), -0.18);
        const roofCol = S.mixHex(P.soot, P.umber, 0.42);
        const trimCol = S.shadeHex(S.mixHex(P.linen, P.taupe, 0.58), -0.18);

        // Brick chimney on the right roof slope.
        paintShape(g, rectPoints(584, 58, 34, 88), {
          color: S.shadeHex(P.rust, -0.35),
          lightDir: { x: -0.5, y: -0.8 },
          light: 0.18,
          shadow: 0.42,
          strokes: 6,
          innerShadow: 0,
          rim: 0,
          seed: 1406,
        });

        // Main facade & steep attic gable in grey-green clapboard.
        const housePoly = [[262, 348], [262, 168], [460, 44], [658, 168], [658, 348]];
        paintShape(g, housePoly, {
          color: clapboardBase,
          lightDir: { x: 0.15, y: -0.95 },
          light: 0.16,
          shadow: 0.36,
          strokes: 10,
          innerShadow: 0,
          rim: 0,
          seed: 1404,
        });
        // Horizontal clapboard courses across the gable and porch wall (lit lower edge + shadow lip).
        g.save();
        wobblyPath(g, housePoly, { wobble: 0.8, seed: 1404 });
        g.clip();
        for (let y = 52; y < 346; y += 9) {
          g.strokeStyle = 'rgba(225, 220, 210, 0.16)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(255, y + 7.5);
          g.lineTo(665, y + 7.5);
          g.stroke();
          g.strokeStyle = 'rgba(6, 7, 10, 0.48)';
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(255, y + 8.8);
          g.lineTo(665, y + 8.8);
          g.stroke();
        }
        g.restore();

        // Steep gable roof eaves & fascia trim.
        paintShape(g, [[238, 178], [460, 38], [682, 178], [666, 184], [460, 54], [254, 184]], {
          color: roofCol,
          lightDir: { x: 0, y: -1 },
          light: 0.18,
          shadow: 0.42,
          strokes: 7,
          innerShadow: 0,
          rim: 0,
          seed: 1405,
        });

        // Front Porch roof overhang, frieze beam, and beadboard ceiling lip.
        paintShape(g, [[246, 224], [674, 224], [658, 202], [262, 202]], {
          color: roofCol,
          lightDir: { x: 0, y: -1 },
          light: 0.16,
          shadow: 0.38,
          strokes: 7,
          innerShadow: 0,
          rim: 0,
          seed: 1407,
        });
        g.fillStyle = S.shadeHex(trimCol, -0.15);
        g.fillRect(252, 224, 416, 7);
        // Porch wooden deck & front steps.
        paintShape(g, rectPoints(258, 336, 404, 14), {
          color: S.mixHex(P.taupe, P.walnut, 0.42),
          lightDir: { x: 0, y: -1 },
          light: 0.18,
          shadow: 0.4,
          strokes: 6,
          innerShadow: 0,
          rim: 0,
          seed: 1411,
        });
        g.fillStyle = S.shadeHex(P.taupe, -0.32);
        g.fillRect(422, 346, 76, 7);
        g.fillRect(414, 353, 92, 7);

        // Front door in the centre with casing, fanlight transom, brass plate, and mailbox ("17").
        g.fillStyle = trimCol;
        g.fillRect(433, 240, 54, 96);
        paintShape(g, rectPoints(438, 256, 44, 80), {
          color: S.mixHex(S.mixHex(P.taupe, P.linen, 0.2), P.moon, 0.14),
          lightDir: { x: 0.4, y: -0.9 },
          light: 0.18,
          shadow: 0.42,
          strokes: 6,
          innerShadow: 0.2,
          rim: 0.2,
          rimColor: P.amber,
          seed: 1412,
        });
        // Door recessed panels, fanlight transom, brass plate & doorknob.
        g.fillStyle = '#182130';
        g.fillRect(438, 243, 44, 10);
        g.strokeStyle = S.rgba(P.soot, 0.55);
        g.lineWidth = 1.3;
        for (const [px, py, pw, ph] of [
          [442, 261, 16, 20],
          [462, 261, 16, 20],
          [442, 285, 16, 22],
          [462, 285, 16, 22],
          [442, 311, 16, 18],
          [462, 311, 16, 18],
        ]) {
          g.strokeRect(px, py, pw, ph);
        }
        g.fillStyle = P.brass;
        g.beginPath();
        g.ellipse(460, 254, 11, 3, 0, 0, Math.PI * 2);
        g.arc(477, 298, 2.5, 0, Math.PI * 2);
        g.fill();
        // Mailbox ("17") on the clapboard right of the door.
        g.fillStyle = S.shadeHex(P.gear, -0.2);
        g.fillRect(496, 288, 14, 19);

        // Ground-floor double-hung windows with dark moss louvered shutters (one crooked on the right).
        const shutterCol = S.shadeHex(S.mixHex(P.moss, P.taupe, 0.45), -0.25);
        const drawShutter = (sx, sy, sw, sh, tilt = 0) => {
          g.save();
          g.translate(sx + sw / 2, sy + sh / 2);
          g.rotate(tilt);
          paintShape(g, rectPoints(-sw / 2, -sh / 2, sw, sh), {
            color: shutterCol,
            lightDir: { x: 0.2, y: -0.95 },
            light: 0.16,
            shadow: 0.42,
            strokes: 4,
            innerShadow: 0,
            rim: 0,
            seed: 1415 + Math.round(sx),
          });
          g.strokeStyle = 'rgba(10, 12, 14, 0.55)';
          g.lineWidth = 1;
          for (let ly = -sh / 2 + 5; ly < sh / 2 - 4; ly += 4) {
            g.beginPath();
            g.moveTo(-sw / 2 + 2, ly);
            g.lineTo(sw / 2 - 2, ly);
            g.stroke();
          }
          g.restore();
        };
        for (const [wx, rightWin] of [[322, false], [546, true]]) {
          g.fillStyle = trimCol;
          g.fillRect(wx - 3, 250, 58, 64);
          g.fillStyle = '#172131';
          g.fillRect(wx, 253, 52, 58);
          g.strokeStyle = S.rgba(trimCol, 0.75);
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(wx, 282);
          g.lineTo(wx + 52, 282);
          g.moveTo(wx + 26, 253);
          g.lineTo(wx + 26, 311);
          g.stroke();
          drawShutter(wx - 16, 252, 13, 60, 0);
          drawShutter(wx + 55, 252, 13, 60, 0);
          if (rightWin) {
            // The slightly unhooked, tilted left shutter on the right window from dirty.jpg.
            drawShutter(wx - 16, 253, 13, 60, 0.13);
          }
        }

        // Hanging brass-and-glass porch lantern to the upper-right of the door.
        const lx = 505;
        const ly = 247;
        lightPool(g, lx, ly + 8, 78, 68, P.amber, 0.36);
        g.strokeStyle = P.soot;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(lx, 228);
        g.lineTo(lx, ly - 8);
        g.stroke();
        g.fillStyle = P.amber;
        g.fillRect(lx - 6, ly - 6, 12, 16);
        g.strokeStyle = S.shadeHex(P.brass, -0.25);
        g.lineWidth = 2;
        g.strokeRect(lx - 6, ly - 6, 12, 16);

        // Left porch swing on chains & right wooden porch railing.
        g.strokeStyle = S.rgba(P.soot, 0.65);
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(304, 230);
        g.lineTo(304, 314);
        g.moveTo(366, 230);
        g.lineTo(366, 314);
        g.stroke();
        g.fillStyle = trimCol;
        g.fillRect(298, 310, 74, 18);
        g.fillRect(584, 308, 68, 4);
        for (let rx = 588; rx <= 646; rx += 8) {
          g.fillRect(rx, 312, 3, 24);
        }

        // Outer porch posts with capitals and plinth bases (matching Front Porch COLUMNS).
        for (const cx of [272, 648]) {
          paintShape(g, rectPoints(cx - 8, 226, 16, 112), {
            color: trimCol,
            lightDir: { x: cx < 460 ? 1 : -1, y: -0.4 },
            light: 0.2,
            shadow: 0.38,
            strokes: 6,
            innerShadow: 0.2,
            rim: 0.22,
            rimColor: P.amber,
            seed: 1420 + cx,
          });
          g.fillStyle = S.shadeHex(trimCol, 0.08);
          g.fillRect(cx - 11, 224, 22, 6);
          g.fillRect(cx - 11, 332, 22, 6);
        }

        // THE ROUND ATTIC WINDOW high in the gable (warm flickering light + boards nailed across).
        const ax = 460;
        const ay = 114;
        lightPool(g, ax, ay, 64, 64, P.amber, 0.45);
        g.fillStyle = P.amber;
        g.beginPath();
        g.arc(ax, ay, 23, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = P.walnut;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(ax, ay, 23, 0, Math.PI * 2);
        g.moveTo(ax - 22, ay);
        g.lineTo(ax + 22, ay);
        g.moveTo(ax, ay - 22);
        g.lineTo(ax, ay + 22);
        g.stroke();
        g.strokeStyle = P.umber;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(ax - 25, ay - 7);
        g.lineTo(ax + 25, ay - 3);
        g.moveTo(ax - 23, ay + 8);
        g.lineTo(ax + 24, ay + 5);
        g.stroke();

        // Bare gnarled trees framing left and right.
        g.strokeStyle = P.soot;
        g.lineWidth = 14;
        g.lineCap = 'round';
        for (const [tx, dir] of [[68, 1], [835, -1]]) {
          g.beginPath();
          g.moveTo(tx, h);
          g.lineTo(tx + dir * 12, 160);
          g.lineTo(tx + dir * 45, 40);
          g.moveTo(tx + dir * 8, 220);
          g.lineTo(tx + dir * 95, 130);
          g.moveTo(tx + dir * 4, 270);
          g.lineTo(tx - dir * 40, 170);
          g.stroke();
        }

        // Foreground wrought-iron gate and stone pillars with capstones.
        for (const [px, ldir, pseed] of [[108, 0.4, 1408], [734, -0.4, 1409]]) {
          paintShape(g, rectPoints(px, 290, 58, 210), {
            color: S.shadeHex(P.taupe, -0.32),
            lightDir: { x: ldir, y: -0.9 },
            light: 0.18,
            shadow: 0.45,
            strokes: 8,
            innerShadow: 0.25,
            rim: 0.22,
            rimColor: P.amber,
            seed: pseed,
          });
          paintShape(g, rectPoints(px - 6, 280, 70, 14), {
            color: S.shadeHex(P.taupe, -0.22),
            lightDir: { x: ldir, y: -0.9 },
            light: 0.22,
            shadow: 0.4,
            strokes: 4,
            seed: pseed + 20,
          });
        }
        // Iron gate leaves swung slightly inward on left and right, with spear finials.
        g.strokeStyle = P.soot;
        g.lineWidth = 4;
        for (let x = 172; x <= 332; x += 20) {
          const topY = 308 + (x - 172) * 0.08;
          g.beginPath();
          g.moveTo(x, topY);
          g.lineTo(x, h);
          g.stroke();
        }
        for (let x = 588; x <= 728; x += 20) {
          const topY = 308 + (728 - x) * 0.08;
          g.beginPath();
          g.moveTo(x, topY);
          g.lineTo(x, h);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(166, 330);
        g.lineTo(336, 344);
        g.moveTo(584, 344);
        g.lineTo(734, 330);
        g.stroke();

        // Hero standing at the open gate from three-quarter behind, looking up at the attic window.
        drawHeroBackSilhouette(g, {
          x: 424,
          y: 432,
          scale: 0.94,
          facing: 1,
          headTilt: -0.18,
          aim: -0.22,
          rimColor: P.amber,
        });
      },
      animate(g, t) {
        // Nervous flicker in the round attic window + swinging porch lantern by the door.
        const noise = S.createNoise(1499);
        const flick = S.light.flicker(noise, t, 1.35);
        S.light.glow(g, 460, 114, 125, P.amber, 0.65 * flick);
        S.light.glow(g, 460, 114, 42, P.dawn, 0.85 * flick);
        const lx = 505 + Math.sin(t * 1.8) * 2.5;
        S.light.glow(g, lx, 249, 54, P.amber, 0.45);
      },
    }),
  ];

  // ══════════════════════════════════════════════════════════════════════
  // 2. AFTER ACT 1 (Room 5 — Dining Room cleared)
  // ══════════════════════════════════════════════════════════════════════

  const afterAct1Panels = [
    // Panel 1: The clean dining table at night, one place card glowing faintly.
    makePanel({
      seed: 2101,
      caption: 'The dining table is clean. One place card still waits.',
      hand: false,
      pan: { dx: 14, dy: 6 },
      paintOnce(g, { w, h }) {
        // Restored Dining Room at night: plum curtains, walnut wainscoting, moonlight shaft.
        paintBackdropSlab(g, w, h, P.umber, P.soot, 2101, 90, 0);

        // Wainscoting panels and chair rail along the back Dining Room wall.
        paintShape(g, rectPoints(0, 205, w, 130), {
          color: S.mixHex(P.walnut, P.umber, 0.55),
          lightDir: { x: -0.5, y: -0.8 },
          light: 0.16,
          shadow: 0.42,
          strokes: 9,
          innerShadow: 0,
          rim: 0,
          seed: 2111,
        });
        g.strokeStyle = S.rgba(P.oak, 0.35);
        g.lineWidth = 2;
        wobblyPath(g, [[0, 206], [w, 206]], { wobble: 0.8, seed: 2112, closed: false });
        g.stroke();
        for (const wx of [315, 445, 575, 705]) {
          g.strokeStyle = S.rgba(P.soot, 0.45);
          g.lineWidth = 1.5;
          g.strokeRect(wx, 218, 102, 74);
        }

        // Tall window on the left with night sky, wooden muntins, and open plum drapes.
        paintShape(g, rectPoints(70, 30, 190, 270), {
          color: '#1C2840',
          lightDir: { x: 0.5, y: 0.5 },
          light: 0.2,
          shadow: 0.3,
          strokes: 6,
          innerShadow: 0,
          rim: 0,
          seed: 2102,
        });
        g.strokeStyle = P.walnut;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(165, 30);
        g.lineTo(165, 300);
        g.moveTo(70, 162);
        g.lineTo(260, 162);
        g.stroke();
        S.light.beam(g, [[70, 30], [260, 30], [520, 420], [120, 420]], P.moon, 0.22);
        paintShape(g, [[48, 24], [105, 24], [92, 310], [42, 310]], {
          color: P.plum,
          lightDir: { x: 1, y: 0 },
          light: 0.18,
          shadow: 0.4,
          strokes: 9,
          seed: 2103,
        });
        paintShape(g, [[235, 24], [288, 24], [296, 310], [248, 310]], {
          color: P.plum,
          lightDir: { x: -1, y: 0 },
          light: 0.18,
          shadow: 0.4,
          strokes: 9,
          seed: 2104,
        });

        // Carved wooden dining chair backs behind the table.
        for (const chX of [355, 485, 615]) {
          paintShape(g, roundedRectPoints(chX - 38, 165, 76, 72, 10), {
            color: P.walnut,
            lightDir: { x: 0, y: -1 },
            light: 0.16,
            shadow: 0.45,
            strokes: 5,
            seed: 2110 + chX,
          });
          g.fillStyle = S.shadeHex(P.plum, -0.25);
          g.beginPath();
          g.roundRect(chX - 26, 178, 52, 46, 6);
          g.fill();
        }

        // Long polished dining table top & carved front apron in perspective (innerShadow/rim off on large slab).
        paintShape(g, [[80, 365], [330, 225], [640, 225], [855, 365]], {
          color: P.oak,
          lightDir: { x: -0.2, y: -0.95 },
          light: 0.26,
          shadow: 0.4,
          strokes: 13,
          strokeAngle: 0.02,
          innerShadow: 0,
          rim: 0,
          seed: 2105,
        });
        // Perspective wood-plank seams & lit bevel on the tabletop.
        g.strokeStyle = S.rgba(P.walnut, 0.45);
        g.lineWidth = 1.4;
        for (const [bx, fx] of [
          [395, 225],
          [460, 375],
          [525, 535],
          [585, 695],
        ]) {
          wobblyPath(g, [[bx, 226], [fx, 364]], { wobble: 0.6, seed: 2120 + bx, closed: false });
          g.stroke();
        }
        paintShape(g, [[80, 365], [855, 365], [855, 430], [80, 430]], {
          color: P.walnut,
          lightDir: { x: 0, y: -1 },
          light: 0.16,
          shadow: 0.48,
          strokes: 8,
          innerShadow: 0,
          rim: 0,
          seed: 2115,
        });
        g.strokeStyle = S.rgba(P.amber, 0.42);
        g.lineWidth = 2.2;
        wobblyPath(g, [[82, 365], [853, 365]], { wobble: 0.8, seed: 2116, closed: false });
        g.stroke();

        // Cream lace runner down the centre of the table.
        paintShape(g, [[375, 365], [455, 228], [515, 228], [565, 365]], {
          color: P.linen,
          lightDir: { x: 0, y: -1 },
          light: 0.16,
          shadow: 0.25,
          strokes: 7,
          seed: 2106,
        });

        // Brass three-branch candelabra in the middle of the table with sculpted base.
        const cx = 485;
        const cy = 248;
        paintShape(g, ellipsePoints(cx, cy + 28, 26, 10, 18), {
          color: P.brass,
          lightDir: { x: 0, y: -1 },
          light: 0.3,
          shadow: 0.4,
          strokes: 4,
          seed: 2108,
        });
        g.strokeStyle = P.brass;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(cx, cy + 26);
        g.lineTo(cx, cy - 34);
        g.moveTo(cx - 32, cy - 22);
        g.quadraticCurveTo(cx, cy - 2, cx + 32, cy - 22);
        g.stroke();
        for (const ox of [-32, 0, 32]) {
          g.fillStyle = P.brass;
          g.fillRect(cx + ox - 6, cy - 24, 12, 4);
          g.fillStyle = P.bone;
          g.fillRect(cx + ox - 3, cy - 46, 6, 22);
        }

        // Porcelain dinner plate & silver cutlery at the foreground place setting.
        paintShape(g, ellipsePoints(625, 354, 58, 22, 24), {
          color: P.linen,
          lightDir: { x: -0.4, y: -0.9 },
          light: 0.2,
          shadow: 0.28,
          strokes: 5,
          rim: 0.35,
          rimColor: P.amber,
          seed: 2109,
        });
        g.strokeStyle = S.rgba(P.brass, 0.5);
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(625, 354, 40, 14, 0, 0, Math.PI * 2);
        g.stroke();

        // Foreground place setting & the glowing place card (focal point).
        const cardX = 618;
        const cardY = 304;
        lightPool(g, cardX, cardY, 175, 105, P.amber, 0.52);
        softShadow(g, cardX, cardY + 12, 56, 20, 0.55);
        paintShape(g, [[cardX - 46, cardY + 16], [cardX - 38, cardY - 26], [cardX + 44, cardY - 20], [cardX + 36, cardY + 22]], {
          color: P.bone,
          lightDir: { x: -0.4, y: -0.9 },
          light: 0.2,
          shadow: 0.2,
          strokes: 6,
          rim: 0.5,
          rimColor: P.dawn,
          seed: 2107,
        });
        g.fillStyle = INK_BLUE;
        g.font = '700 28px "Caveat", cursive';
        g.textAlign = 'center';
        g.fillText('A.', cardX, cardY + 5);
      },
      animate(g, t) {
        const pulse = 0.82 + 0.18 * Math.sin(t * 2.6);
        // Candle flames and glowing place card.
        for (const ox of [-32, 0, 32]) {
          const sway = Math.sin(t * 5 + ox) * 1.5;
          S.light.glow(g, 485 + ox + sway, 198, 52, P.amber, 0.55);
          g.fillStyle = P.dawn;
          g.beginPath();
          g.ellipse(485 + ox + sway, 198, 3.5, 7, 0, 0, Math.PI * 2);
          g.fill();
        }
        S.light.glow(g, 618, 304, 130, P.dawn, 0.48 * pulse);
        drawMotes(g, t, 14, { x: 350, y: 140, w: 360, h: 220 }, P.dawn, 2199);
      },
    }),

    // Panel 2: Close-up: the "A." card.
    makePanel({
      seed: 2201,
      caption: 'The card says only: A.',
      hand: false,
      pan: { dx: -14, dy: -4 },
      paintOnce(g, { w, h }) {
        // Polished mahogany tabletop planks and lace runner edge in close-up.
        paintBackdropSlab(g, w, h, P.umber, P.walnut, 2201, 100, 0.03);
        paintShape(g, rectPoints(0, 72, w, h - 72), {
          color: P.oak,
          lightDir: { x: -0.2, y: -0.95 },
          light: 0.2,
          shadow: 0.45,
          strokes: 12,
          strokeAngle: 0.02,
          innerShadow: 0,
          rim: 0,
          seed: 2210,
        });
        g.strokeStyle = S.rgba(P.amber, 0.3);
        g.lineWidth = 2;
        wobblyPath(g, [[0, 73], [w, 73]], { wobble: 0.8, seed: 2211, closed: false });
        g.stroke();
        g.strokeStyle = S.rgba(P.umber, 0.55);
        g.lineWidth = 1.6;
        for (const py of [175, 290, 405]) {
          wobblyPath(g, [[0, py], [w, py]], { wobble: 0.8, seed: 2212 + py, closed: false });
          g.stroke();
        }
        // Corner of the cream lace runner on the left side of the table.
        paintShape(g, [[0, 118], [335, 92], [260, 398], [0, 420]], {
          color: S.mixHex(P.linen, P.taupe, 0.32),
          lightDir: { x: 0.3, y: -0.9 },
          light: 0.14,
          shadow: 0.32,
          strokes: 8,
          innerShadow: 0,
          rim: 0,
          seed: 2215,
        });
        lightPool(g, 450, 235, 360, 220, P.amber, 0.46);

        // Background out-of-focus older place cards stacked in shadow ("Arthur", "Eleanor").
        g.save();
        g.translate(250, 185);
        g.rotate(-0.14);
        paintShape(g, roundedRectPoints(-95, -52, 190, 104, 4), {
          color: S.mixHex(P.linen, P.taupe, 0.45),
          lightDir: { x: 0.5, y: -0.8 },
          light: 0.12,
          shadow: 0.38,
          strokes: 6,
          seed: 2202,
        });
        g.fillStyle = S.rgba(INK_BLUE, 0.45);
        g.font = '700 32px "Caveat", cursive';
        g.fillText('Arthur', -55, 8);
        g.restore();

        // Foreground tented place card "A." (focal point).
        g.save();
        g.translate(465, 232);
        g.rotate(0.03);
        softShadow(g, 8, 22, 220, 95, 0.68);

        // Back flap of the tent card.
        paintShape(g, [[-175, -88], [175, -88], [150, 56], [-190, 56]], {
          color: S.shadeHex(P.linen, -0.15),
          lightDir: { x: 0, y: -1 },
          light: 0.1,
          shadow: 0.35,
          strokes: 6,
          seed: 2203,
        });

        // Front face of the tent card.
        paintShape(g, [[-175, -88], [175, -88], [192, 82], [-158, 82]], {
          color: P.bone,
          lightDir: { x: -0.2, y: -0.95 },
          light: 0.16,
          shadow: 0.22,
          strokes: 10,
          innerShadow: 0.22,
          rim: 0.42,
          rimColor: P.dawn,
          seed: 2204,
        });

        // Thin brass-gold border rule on the card.
        g.strokeStyle = S.rgba(P.brass, 0.65);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(-156, -70);
        g.lineTo(158, -70);
        g.lineTo(170, 64);
        g.lineTo(-144, 64);
        g.closePath();
        g.stroke();

        // Small painted rosemary/olive sprig in the left corner of the card.
        g.strokeStyle = P.moss;
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(-125, 38);
        g.quadraticCurveTo(-110, -10, -88, -36);
        g.stroke();
        g.fillStyle = P.moss;
        for (const [lx, ly, la] of [
          [-118, 20, -0.6],
          [-104, 14, 0.4],
          [-112, 0, -0.5],
          [-96, -4, 0.5],
          [-102, -18, -0.4],
          [-88, -22, 0.4],
        ]) {
          g.beginPath();
          g.ellipse(lx, ly, 7, 3, la, 0, Math.PI * 2);
          g.fill();
        }

        // Agatha's initial "A." in blue-black fountain-pen ink.
        g.fillStyle = INK_BLUE;
        g.font = '700 108px "Caveat", cursive';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('A.', 14, -2);
        g.restore();
      },
      animate(g, t) {
        const pulse = 0.85 + 0.15 * Math.sin(t * 2.3);
        S.light.glow(g, 465, 225, 240, P.dawn, 0.32 * pulse);
        drawMotes(g, t, 14, { x: 240, y: 70, w: 450, h: 280 }, P.dawn, 2299);
      },
    }),

    // Panel 3: The hero's face, puzzled, reflected in a window.
    // A1 rule: faces of the hero stay in shadow or turned away (he must not be identified yet).
    makePanel({
      seed: 2301,
      caption: 'In the dark glass, the house feels strangely familiar.',
      hand: false,
      pan: { dx: -12, dy: 0 },
      paintOnce(g, { w, h }) {
        // Interior Dining Room wall & wainscoting around the tall night window.
        paintBackdropSlab(g, w, h, P.umber, P.soot, 2301, 90, 0);

        // Recessed dark night-glass window pane (x = 145..755, y = 16..358).
        paintShape(g, rectPoints(145, 16, 610, 342), {
          color: '#111927',
          lightDir: { x: -0.4, y: -0.9 },
          light: 0.18,
          shadow: 0.35,
          strokes: 8,
          innerShadow: 0,
          rim: 0,
          seed: 2302,
        });

        // Clip everything reflected strictly inside the window glass above the sill.
        g.save();
        g.beginPath();
        g.rect(148, 18, 604, 338);
        g.clip();

        lightPool(g, 435, 205, 290, 210, P.moon, 0.25);

        // Faint warm reflection of the Dining Room behind the hero (candelabrum & framed portrait).
        lightPool(g, 245, 195, 125, 95, P.amber, 0.22);
        g.strokeStyle = S.rgba(P.brass, 0.22);
        g.lineWidth = 3;
        g.strokeRect(205, 88, 70, 88);

        // Ghostly reflection of the hero in the glass facing back toward him:
        // uses the real chibi hero with tilted head (puzzled), gloved hand at chin,
        // and face lost in deep hood shadow (never a blank black disc).
        g.save();
        g.globalAlpha = 0.44;
        drawHeroBackSilhouette(g, {
          x: 416,
          y: 482,
          scale: 1.56,
          facing: 1,
          headTilt: -0.18,
          mode: 'hood-shadow',
          showWeapon: false,
          raisedChinHand: true,
          shadow: false,
          rimColor: P.moon,
        });
        g.restore();

        // Cool night-glass sheen & diagonal rain/condensation streaks across the reflection.
        const sheen = g.createLinearGradient(150, 18, 750, 356);
        sheen.addColorStop(0, 'rgba(136, 168, 204, 0.08)');
        sheen.addColorStop(0.48, 'rgba(136, 168, 204, 0.16)');
        sheen.addColorStop(0.55, 'rgba(18, 25, 39, 0.12)');
        sheen.addColorStop(1, 'rgba(136, 168, 204, 0.05)');
        g.fillStyle = sheen;
        g.fillRect(148, 18, 604, 338);

        g.strokeStyle = S.rgba(P.moon, 0.2);
        g.lineWidth = 1.6;
        for (const [rx, ry] of [
          [210, 65],
          [310, 130],
          [420, 140],
          [540, 95],
          [630, 175],
          [270, 250],
          [485, 245],
        ]) {
          g.beginPath();
          g.moveTo(rx, ry);
          g.lineTo(rx - 18, ry + 52);
          g.stroke();
        }
        g.restore();

        // Wooden window muntin bars & outer sash frame crossing in front of the reflection.
        paintShape(g, rectPoints(292, 16, 15, 342), {
          color: P.walnut,
          lightDir: { x: -1, y: 0 },
          light: 0.16,
          shadow: 0.45,
          strokes: 5,
          innerShadow: 0,
          rim: 0,
          seed: 2306,
        });
        paintShape(g, rectPoints(145, 148, 610, 14), {
          color: P.walnut,
          lightDir: { x: 0, y: -1 },
          light: 0.16,
          shadow: 0.45,
          strokes: 5,
          innerShadow: 0,
          rim: 0,
          seed: 2307,
        });

        // Open plum Dining Room drapes framing left and right of the window.
        paintShape(g, [[55, 0], [168, 0], [152, 365], [42, 365]], {
          color: P.plum,
          lightDir: { x: 1, y: -0.3 },
          light: 0.18,
          shadow: 0.42,
          strokes: 8,
          innerShadow: 0.25,
          rim: 0.2,
          rimColor: P.moon,
          seed: 2308,
        });
        paintShape(g, [[732, 0], [845, 0], [858, 365], [748, 365]], {
          color: P.plum,
          lightDir: { x: -1, y: -0.3 },
          light: 0.18,
          shadow: 0.42,
          strokes: 8,
          innerShadow: 0.25,
          rim: 0.2,
          rimColor: P.moon,
          seed: 2309,
        });

        // Heavy wooden window sill separating the glass reflection from the foreground room.
        paintShape(g, rectPoints(122, 352, 656, 26), {
          color: P.walnut,
          lightDir: { x: 0, y: -1 },
          light: 0.22,
          shadow: 0.45,
          strokes: 7,
          innerShadow: 0,
          rim: 0,
          seed: 2310,
        });
        g.strokeStyle = S.rgba(P.moon, 0.32);
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(124, 353);
        g.lineTo(776, 353);
        g.stroke();

        // Foreground: over-the-shoulder view of the hero in the room facing his reflection in the glass.
        drawHeroBackSilhouette(g, {
          x: 562,
          y: 536,
          scale: 1.66,
          facing: -1,
          headTilt: 0.1,
          showWeapon: false,
          shadow: false,
          rimColor: P.moon,
        });
      },
      animate(g, t) {
        const shimmer = 0.75 + 0.25 * Math.sin(t * 2.0);
        S.light.glow(g, 416, 272, 145, P.moon, 0.24 * shimmer);
        S.light.glow(g, 245, 195, 85, P.amber, 0.24 * shimmer);
      },
    }),

    // Panel 4: Upstairs, a door at the end of the hallway — a thin warm line
    // of light under it. Caption: "Someone is still keeping a light on."
    makePanel({
      seed: 2401,
      caption: 'Someone is still keeping a light on.',
      hand: false,
      pan: { dx: 0, dy: -12 },
      paintOnce(g, { w, h }) {
        // Dark one-point perspective Upstairs Hallway converging on the closed door.
        paintBackdropSlab(g, w, h, P.soot, P.umber, 2401, 90, 0);

        // Left and right perspective walls & wainscoting.
        paintShape(g, [[0, 0], [335, 95], [335, 345], [0, 470]], {
          color: S.mixHex(P.umber, P.taupe, 0.22),
          lightDir: { x: 1, y: 0.3 },
          light: 0.14,
          shadow: 0.42,
          strokes: 9,
          strokeAngle: Math.PI / 2,
          innerShadow: 0,
          rim: 0,
          seed: 2402,
        });
        paintShape(g, [[w, 0], [565, 95], [565, 345], [w, 470]], {
          color: S.mixHex(P.umber, P.taupe, 0.22),
          lightDir: { x: -1, y: 0.3 },
          light: 0.14,
          shadow: 0.42,
          strokes: 9,
          strokeAngle: Math.PI / 2,
          innerShadow: 0,
          rim: 0,
          seed: 2403,
        });
        // Perspective chair-rail wainscoting & lower wall panels along both walls.
        paintShape(g, [[0, 310], [335, 252], [335, 345], [0, 470]], {
          color: S.mixHex(P.walnut, P.umber, 0.45),
          lightDir: { x: 1, y: 0.4 },
          light: 0.16,
          shadow: 0.45,
          strokes: 8,
          innerShadow: 0,
          rim: 0,
          seed: 2410,
        });
        paintShape(g, [[w, 310], [565, 252], [565, 345], [w, 470]], {
          color: S.mixHex(P.walnut, P.umber, 0.45),
          lightDir: { x: -1, y: 0.4 },
          light: 0.16,
          shadow: 0.45,
          strokes: 8,
          innerShadow: 0,
          rim: 0,
          seed: 2411,
        });
        g.strokeStyle = S.rgba(P.oak, 0.42);
        g.lineWidth = 2.5;
        wobblyPath(g, [[0, 310], [335, 252]], { wobble: 0.7, seed: 2412, closed: false });
        g.stroke();
        wobblyPath(g, [[w, 310], [565, 252]], { wobble: 0.7, seed: 2413, closed: false });
        g.stroke();

        // Perspective floorboards from the door threshold (y = 345) to bottom.
        paintShape(g, [[335, 345], [565, 345], [w, 470], [w, h], [0, h], [0, 470]], {
          color: P.walnut,
          lightDir: { x: 0, y: -1 },
          light: 0.22,
          shadow: 0.45,
          strokes: 12,
          innerShadow: 0,
          rim: 0,
          seed: 2404,
        });
        // Floorboard seams & lit wood grain edges converging toward the door.
        for (let i = -4; i <= 4; i++) {
          const x0 = 450 + i * 28;
          const x1 = 450 + i * 125;
          g.strokeStyle = S.rgba(P.soot, 0.58);
          g.lineWidth = 1.6;
          wobblyPath(g, [[x0, 345], [x1, h]], { wobble: 0.6, seed: 2420 + i, closed: false });
          g.stroke();
          g.strokeStyle = S.rgba(P.amber, 0.18);
          g.lineWidth = 1;
          wobblyPath(g, [[x0 + 2, 345], [x1 + 4, h]], { wobble: 0.6, seed: 2430 + i, closed: false });
          g.stroke();
        }
        // Runner rug down the centre of the corridor with woven border.
        paintShape(g, [[382, 348], [518, 348], [645, h], [255, h]], {
          color: S.mixHex(P.plum, P.umber, 0.45),
          lightDir: { x: 0, y: -1 },
          light: 0.18,
          shadow: 0.38,
          strokes: 9,
          innerShadow: 0,
          rim: 0,
          seed: 2407,
        });
        g.strokeStyle = S.rgba(P.brass, 0.35);
        g.lineWidth = 1.8;
        wobblyPath(g, [[392, 350], [278, h]], { wobble: 0.6, seed: 2440, closed: false });
        g.stroke();
        wobblyPath(g, [[508, 350], [622, h]], { wobble: 0.6, seed: 2441, closed: false });
        g.stroke();

        // Far wall and the closed paneled wooden door at the end of the hall.
        paintShape(g, rectPoints(335, 95, 230, 250), {
          color: P.umber,
          lightDir: { x: 0, y: 1 },
          light: 0.12,
          shadow: 0.4,
          strokes: 7,
          innerShadow: 0,
          rim: 0,
          seed: 2405,
        });
        // Painted wooden door casing & lintel.
        paintShape(g, rectPoints(362, 108, 176, 237), {
          color: S.shadeHex(P.walnut, -0.22),
          lightDir: { x: 0, y: 1 },
          light: 0.16,
          shadow: 0.45,
          strokes: 6,
          innerShadow: 0,
          rim: 0,
          seed: 2442,
        });
        // Closed door leaf.
        paintShape(g, rectPoints(372, 118, 156, 227), {
          color: P.walnut,
          lightDir: { x: 0, y: 1 },
          light: 0.22,
          shadow: 0.45,
          strokes: 10,
          innerShadow: 0.22,
          rim: 0.25,
          rimColor: P.amber,
          seed: 2406,
        });
        // Painted recessed door panels and brass doorknob.
        for (const [px, py, pw, ph] of [
          [388, 134, 54, 82],
          [458, 134, 54, 82],
          [388, 232, 54, 86],
          [458, 232, 54, 86],
        ]) {
          paintShape(g, rectPoints(px, py, pw, ph), {
            color: S.shadeHex(P.walnut, -0.18),
            lightDir: { x: 0, y: 1 },
            light: 0.16,
            shadow: 0.42,
            strokes: 5,
            innerShadow: 0.2,
            rim: 0.18,
            rimColor: P.amber,
            seed: 2450 + px + py,
          });
        }
        g.fillStyle = P.brass;
        g.beginPath();
        g.arc(500, 230, 5.5, 0, Math.PI * 2);
        g.fill();

        // Warm golden wedge of light spilling across the floorboards from under the door.
        S.light.beam(g, [[374, 345], [526, 345], [690, h], [210, h]], P.amber, 0.48);

        // The razor-sharp warm line of light right under the door (focal point).
        g.fillStyle = P.dawn;
        g.fillRect(374, 341, 152, 6);
      },
      animate(g, t, { h }) {
        // Subtle shadow passing behind the door slit around t = 2.0 s.
        const shadowX = 390 + ((t * 45) % 120);
        S.light.glow(g, 450, 344, 180, P.amber, 0.52);
        S.light.glow(g, 450, 344, 75, P.dawn, 0.72);
        g.fillStyle = 'rgba(22, 18, 15, 0.45)';
        g.fillRect(shadowX, 341, 18, 5);
        drawMotes(g, t, 16, { x: 300, y: 310, w: 300, h: h - 320 }, P.dawn, 2499);
      },
    }),
  ];

  // ══════════════════════════════════════════════════════════════════════
  // 3. AFTER ACT 2 (Room 9 — Kid's Bedroom cleared)
  // ══════════════════════════════════════════════════════════════════════

  const afterAct2Panels = [
    // Panel 1: The hero holding the crayon drawing.
    makePanel({
      seed: 3101,
      caption: 'A child’s crayon drawing, kept safe all these years.',
      hand: false,
      pan: { dx: 12, dy: -8 },
      paintOnce(g, { w, h }) {
        // Kid's Bedroom backdrop: painted wallpaper, wainscoting rail, and wooden desk surface below.
        paintBackdropSlab(g, w, h, P.umber, P.soot, 3101, 90, 0);
        paintShape(g, rectPoints(0, 275, w, 92), {
          color: S.mixHex(P.walnut, P.umber, 0.45),
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.16,
          shadow: 0.42,
          strokes: 8,
          innerShadow: 0,
          rim: 0,
          seed: 3106,
        });
        g.strokeStyle = S.rgba(P.oak, 0.35);
        g.lineWidth = 2;
        wobblyPath(g, [[0, 276], [w, 276]], { wobble: 0.8, seed: 3107, closed: false });
        g.stroke();
        paintShape(g, rectPoints(0, 355, w, h - 355), {
          color: P.walnut,
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.2,
          shadow: 0.44,
          strokes: 10,
          innerShadow: 0,
          rim: 0,
          seed: 3108,
        });
        g.strokeStyle = S.rgba(P.amber, 0.32);
        g.lineWidth = 1.8;
        wobblyPath(g, [[0, 356], [w, 356]], { wobble: 0.8, seed: 3109, closed: false });
        g.stroke();
        lightPool(g, 450, 235, 360, 230, P.amber, 0.44);

        // Faint projected night-light stars on the upper bedroom wall.
        const rng = S.createRng(3102);
        g.fillStyle = S.rgba(P.dawn, 0.35);
        for (let i = 0; i < 16; i++) {
          g.beginPath();
          g.arc(rng.range(60, 840), rng.range(30, 180), rng.range(2, 4.5), 0, Math.PI * 2);
          g.fill();
        }

        // Background wooden toy shelf with child's letter blocks in soft shadow on the left.
        paintShape(g, rectPoints(40, 208, 175, 14), {
          color: P.walnut,
          lightDir: { x: 0.5, y: -0.8 },
          light: 0.16,
          shadow: 0.45,
          strokes: 5,
          seed: 3104,
        });
        for (const [bx, by, col, ch] of [
          [72, 168, P.rust, 'T'],
          [116, 168, P.moss, 'A'],
        ]) {
          paintShape(g, roundedRectPoints(bx, by, 38, 38, 4), {
            color: col,
            lightDir: { x: 0.5, y: -0.8 },
            light: 0.18,
            shadow: 0.4,
            strokes: 4,
            seed: 3105 + bx,
          });
          g.fillStyle = P.bone;
          g.font = '700 20px "Fraunces", serif';
          g.textAlign = 'center';
          g.fillText(ch, bx + 19, by + 26);
        }

        // The child's crayon drawing held in the centre light pool.
        g.save();
        g.translate(455, 234);
        g.rotate(0.03);
        softShadow(g, 8, 14, 210, 150, 0.65);
        paintShape(g, roundedRectPoints(-185, -132, 370, 264, 4), {
          color: P.bone,
          lightDir: { x: -0.3, y: -0.9 },
          light: 0.14,
          shadow: 0.22,
          strokes: 9,
          rim: 0.38,
          rimColor: P.dawn,
          seed: 3103,
        });

        // Crayon house on the left of the drawing, and the bright orange Helper figure on the right.
        g.strokeStyle = P.rust;
        g.lineWidth = 4;
        g.strokeRect(-140, -25, 95, 78);
        g.beginPath();
        g.moveTo(-150, -25);
        g.lineTo(-92, -78);
        g.lineTo(-35, -25);
        g.stroke();

        // Crayon orange Helper figure on the paper.
        g.strokeStyle = P.jumpsuit;
        g.fillStyle = P.jumpsuit;
        g.lineWidth = 7;
        g.beginPath();
        g.arc(48, -32, 20, 0, Math.PI * 2);
        g.fill();
        g.fillRect(30, -10, 36, 48);
        g.beginPath();
        g.moveTo(36, 38);
        g.lineTo(28, 72);
        g.moveTo(60, 38);
        g.lineTo(68, 72);
        g.stroke();
        // Crayon vacuum hose.
        g.strokeStyle = P.gear;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(64, 8);
        g.quadraticCurveTo(98, -12, 118, -28);
        g.stroke();
        // Child's block-letter title at top.
        g.fillStyle = INK_DARK;
        g.font = '700 26px "Caveat", cursive';
        g.fillText('THE HELPER', 8, -78);
        g.restore();

        // Hero's two gloved hands holding the drawing from left and right.
        drawCuffAndGlove(g, { x: 252, y: 316, angle: -0.26, scale: 1.04, flip: 1, seed: 3110 });
        drawCuffAndGlove(g, { x: 662, y: 312, angle: 0.24, scale: 1.04, flip: -1, seed: 3115 });
      },
      animate(g, t) {
        S.light.glow(g, 455, 234, 250, P.amber, 0.28);
        drawMotes(g, t, 15, { x: 220, y: 60, w: 460, h: 300 }, P.dawn, 3199);
      },
    }),

    // Panel 2: The orange figure in the drawing.
    makePanel({
      seed: 3201,
      caption: 'An orange suit. A long hose. Spiders on the run.',
      hand: false,
      pan: { dx: -14, dy: 6 },
      paintOnce(g, { w, h }) {
        // Wooden desk planks around the edges, with the physical cartridge paper pinned in close-up.
        paintShape(g, rectPoints(0, 0, w, h), {
          color: P.walnut,
          lightDir: { x: -0.2, y: -0.95 },
          light: 0.2,
          shadow: 0.44,
          strokes: 11,
          strokeAngle: 0.02,
          innerShadow: 0,
          rim: 0,
          seed: 3200,
        });
        g.strokeStyle = S.rgba(P.soot, 0.5);
        g.lineWidth = 1.6;
        for (const py of [125, 255, 385]) {
          wobblyPath(g, [[0, py], [w, py]], { wobble: 0.8, seed: 3210 + py, closed: false });
          g.stroke();
        }
        softShadow(g, w * 0.5, h * 0.48, 410, 225, 0.65);
        paintShape(g, roundedRectPoints(48, 22, w - 96, h - 44, 5), {
          color: P.bone,
          lightDir: { x: -0.2, y: -0.95 },
          light: 0.12,
          shadow: 0.18,
          strokes: 12,
          innerShadow: 0,
          rim: 0,
          seed: 3201,
        });
        g.strokeStyle = S.rgba(P.dawn, 0.55);
        g.lineWidth = 2;
        wobblyPath(g, [[50, h - 24], [50, 24], [w - 50, 24]], { wobble: 0.8, seed: 3215, closed: false });
        g.stroke();

        // Strip of masking tape at top of the drawing paper.
        g.save();
        g.translate(450, 24);
        g.rotate(-0.04);
        g.fillStyle = 'rgba(232, 216, 178, 0.78)';
        g.fillRect(-58, -10, 116, 22);
        g.restore();

        // Helper function for waxy multi-pass crayon strokes.
        const rng = S.createRng(3202);
        const crayonLine = (x0, y0, x1, y1, col, width = 8) => {
          g.strokeStyle = col;
          g.lineCap = 'round';
          for (let pass = 0; pass < 3; pass++) {
            g.lineWidth = width * rng.range(0.7, 1.15);
            g.globalAlpha = 0.72;
            g.beginPath();
            g.moveTo(x0 + rng.range(-2.5, 2.5), y0 + rng.range(-2.5, 2.5));
            g.quadraticCurveTo(
              (x0 + x1) / 2 + rng.range(-4, 4),
              (y0 + y1) / 2 + rng.range(-4, 4),
              x1 + rng.range(-2.5, 2.5),
              y1 + rng.range(-2.5, 2.5)
            );
            g.stroke();
          }
          g.globalAlpha = 1;
        };

        // Waxy crayon fill for the orange figure ("The Helper") in the centre.
        const cx = 415;
        const cy = 248;

        // Crayon backpack canister.
        for (let y = cy - 42; y <= cy + 28; y += 6) {
          crayonLine(cx - 56, y, cx - 28, y + 2, P.gear, 7);
        }
        // Crayon orange body & hood.
        for (let y = cy - 52; y <= cy + 42; y += 6) {
          crayonLine(cx - 32, y, cx + 34, y, P.jumpsuit, 9);
        }
        for (let a = 0; a < Math.PI * 2; a += 0.25) {
          crayonLine(cx, cy - 88, cx + Math.cos(a) * 38, cy - 88 + Math.sin(a) * 36, P.jumpsuit, 8);
        }
        // Big smiling child-drawn face inside the orange hood.
        g.fillStyle = P.bone;
        g.beginPath();
        g.arc(cx + 4, cy - 86, 22, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = INK_DARK;
        g.beginPath();
        g.arc(cx - 3, cy - 90, 3.5, 0, Math.PI * 2);
        g.arc(cx + 12, cy - 90, 3.5, 0, Math.PI * 2);
        g.fill();
        crayonLine(cx - 5, cy - 78, cx + 14, cy - 78, P.rust, 4);

        // Crayon orange legs and arms.
        crayonLine(cx - 18, cy + 42, cx - 28, cy + 106, P.jumpsuit, 12);
        crayonLine(cx + 18, cy + 42, cx + 28, cy + 106, P.jumpsuit, 12);
        crayonLine(cx + 26, cy - 28, cx + 88, cy - 48, P.jumpsuit, 11);

        // Crayon vacuum hose and blaster puffing air rings at scribbled spiders!
        crayonLine(cx - 42, cy + 18, cx + 20, cy + 36, P.gear, 6);
        crayonLine(cx + 20, cy + 36, cx + 92, cy - 48, P.gear, 6);
        crayonLine(cx + 85, cy - 48, cx + 135, cy - 66, P.gear, 10);
        // Whoosh lines.
        crayonLine(cx + 148, cy - 72, cx + 215, cy - 102, P.moon, 4);
        crayonLine(cx + 152, cy - 58, cx + 225, cy - 62, P.moon, 4);
        crayonLine(cx + 148, cy - 44, cx + 210, cy - 24, P.moon, 4);

        // Scribbled crayon spiders being blown away on the right, with silk threads from ceiling.
        for (const [sx, sy] of [[675, 145], [725, 225]]) {
          crayonLine(sx, 36, sx, sy - 14, P.taupe, 2.5);
          g.fillStyle = P.spiderBody;
          g.beginPath();
          g.arc(sx, sy, 14, 0, Math.PI * 2);
          g.fill();
          for (let k = 0; k < 4; k++) {
            const dy = (k - 1.5) * 9;
            crayonLine(sx - 26, sy + dy - 6, sx + 26, sy + dy + 6, P.spiderBody, 3);
          }
        }

        // Child's crayon label "THE HELPER!" with an arrow pointing to the orange figure.
        g.fillStyle = P.jumpsuitShade;
        g.font = '700 48px "Caveat", cursive';
        g.fillText('THE HELPER!', 155, 118);
        crayonLine(265, 132, 355, 156, P.jumpsuitShade, 4);
        // No note from A. here: this is the child's drawing. Her words belong to
        // the second drawing, a lore item the player has not found yet.
      },
      animate(g, t) {
        S.light.glow(g, 425, 225, 290, P.amber, 0.22 + 0.06 * Math.sin(t * 2));
      },
    }),

    // Panel 3: The hero looks down at his own orange sleeve.
    makePanel({
      seed: 3301,
      caption: 'The same bright orange sleeve. The same vacuum hose.',
      hand: false,
      pan: { dx: 10, dy: 8 },
      paintOnce(g, { w, h }) {
        // Kid's Bedroom wall wainscoting & wooden desk surface on the right under the drawing.
        paintBackdropSlab(g, w, h, P.soot, P.umber, 3301, 95, -0.04);
        paintShape(g, [[465, 118], [w, 95], [w, h], [415, h]], {
          color: P.walnut,
          lightDir: { x: -0.5, y: -0.8 },
          light: 0.2,
          shadow: 0.44,
          strokes: 11,
          innerShadow: 0,
          rim: 0,
          seed: 3305,
        });
        g.strokeStyle = S.rgba(P.amber, 0.32);
        g.lineWidth = 2;
        wobblyPath(g, [[465, 118], [w, 95]], { wobble: 0.8, seed: 3306, closed: false });
        g.stroke();
        g.strokeStyle = S.rgba(P.soot, 0.48);
        g.lineWidth = 1.5;
        for (const py of [215, 325]) {
          wobblyPath(g, [[445, py], [w, py - 18]], { wobble: 0.7, seed: 3307 + py, closed: false });
          g.stroke();
        }
        lightPool(g, 450, 260, 360, 230, P.amber, 0.46);

        // Corner of the crayon drawing on the desk at the right edge for visual comparison.
        g.save();
        g.translate(705, 220);
        g.rotate(0.1);
        softShadow(g, 6, 12, 135, 135, 0.55);
        paintShape(g, roundedRectPoints(-125, -115, 230, 230, 4), {
          color: P.bone,
          lightDir: { x: -0.6, y: -0.7 },
          light: 0.14,
          shadow: 0.26,
          strokes: 7,
          seed: 3302,
        });
        // Crayon orange figure with outstretched orange arm & vacuum hose on the drawing.
        g.fillStyle = P.jumpsuit;
        g.fillRect(-68, -22, 44, 62);
        g.beginPath();
        g.arc(-46, -50, 24, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = P.jumpsuit;
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-26, -6);
        g.lineTo(28, -26);
        g.stroke();
        g.strokeStyle = P.gear;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(-72, 18);
        g.quadraticCurveTo(-20, 32, 34, -26);
        g.stroke();
        g.restore();

        // Left side: the real chibi hero (hood, goggles on the brow, backpack tank,
        // straps) with his head tilted down and face in deep hood shadow, looking at
        // his own raised orange sleeve and ribbed vacuum hose.
        drawHeroBackSilhouette(g, {
          x: 185,
          y: 515,
          scale: 2.35,
          facing: 1,
          headTilt: 0.34,
          mode: 'hood-shadow',
          showWeapon: false,
          shadow: false,
          rimColor: P.amber,
        });

        // Centre focal point: the ribbed vacuum hose curving from the hero's backpack
        // canister around his hip to the brass nozzle collar beside his gloved hand.
        g.strokeStyle = S.shadeHex(P.gear, -0.25);
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(116, 392);
        g.bezierCurveTo(235, 398, 395, 342, 535, 268);
        g.stroke();
        g.strokeStyle = S.rgba(P.linen, 0.28);
        g.lineWidth = 3;
        g.setLineDash([5, 9]);
        g.stroke();
        g.setLineDash([]);
        // Brass nozzle collar & flared vacuum nozzle at the end of the hose.
        g.save();
        g.translate(540, 265);
        g.rotate(-0.48);
        g.fillStyle = P.brass;
        g.fillRect(-10, -13, 22, 26);
        g.fillStyle = S.shadeHex(P.gear, 0.08);
        g.beginPath();
        g.moveTo(12, -13);
        g.lineTo(36, -19);
        g.lineTo(36, 19);
        g.lineTo(12, 13);
        g.closePath();
        g.fill();
        g.restore();

        // Hero's raised forearm in the bright orange jumpsuit sleeve connected to his shoulder.
        paintShape(g, ellipsePoints(178, 314, 46, 52, 20), {
          color: P.jumpsuit,
          lightDir: { x: 0.3, y: -0.9 },
          light: 0.2,
          shadow: 0.4,
          strokes: 6,
          innerShadow: 0.2,
          rim: 0.25,
          rimColor: P.amber,
          seed: 3309,
        });
        drawCuffAndGlove(g, { x: 405, y: 268, angle: -0.14, scale: 1.55, flip: 1, seed: 3310, openHand: true, sleeveLen: 145 });
      },
      animate(g, t) {
        S.light.glow(g, 435, 255, 260, P.amber, 0.3 + 0.06 * Math.sin(t * 2.5));
        drawMotes(g, t, 14, { x: 220, y: 80, w: 460, h: 280 }, P.dawn, 3399);
      },
    }),

    // Panel 4: A sound from above; dust falls from the attic hatch. Caption: "The Helper."
    makePanel({
      seed: 3401,
      caption: 'The Helper.',
      hand: true,
      pan: { dx: 0, dy: -12 },
      paintOnce(g, { w, h }) {
        // Low-angle shot looking up at the ceiling and the square wooden attic hatch.
        paintBackdropSlab(g, w, h, P.umber, P.soot, 3401, 95, 0);

        // Perspective ceiling plaster & heavy wooden joists converging toward the attic hatch.
        paintShape(g, [[0, 0], [w, 0], [755, 316], [145, 316]], {
          color: S.mixHex(P.umber, P.walnut, 0.45),
          lightDir: { x: -0.3, y: 0.9 },
          light: 0.18,
          shadow: 0.44,
          strokes: 11,
          innerShadow: 0,
          rim: 0,
          seed: 3402,
        });
        // Painted wooden ceiling beams & crown moulding.
        for (const [bx0, bx1, tx0, tx1, bseed] of [
          [18, 68, 175, 208, 3410],
          [190, 232, 275, 305, 3411],
          [668, 710, 595, 625, 3412],
          [832, 882, 692, 725, 3413],
        ]) {
          paintShape(g, [[bx0, 0], [bx1, 0], [tx1, 316], [tx0, 316]], {
            color: P.walnut,
            lightDir: { x: -0.4, y: 0.9 },
            light: 0.2,
            shadow: 0.48,
            strokes: 6,
            innerShadow: 0,
            rim: 0,
            seed: bseed,
          });
        }
        paintShape(g, rectPoints(140, 310, 620, 16), {
          color: S.shadeHex(P.walnut, -0.18),
          lightDir: { x: 0, y: -1 },
          light: 0.18,
          shadow: 0.45,
          strokes: 6,
          innerShadow: 0,
          rim: 0,
          seed: 3414,
        });

        // Cold moonlight shaft slanting across the ceiling hatch.
        S.light.beam(g, [[120, 0], [360, 0], [680, h], [260, h]], P.moon, 0.24);

        // The square wooden attic hatch in the ceiling (slightly ajar from a heavy thud above).
        softShadow(g, 450, 168, 195, 95, 0.7);
        paintShape(g, [[275, 82], [625, 82], [585, 238], [315, 238]], {
          color: P.walnut,
          lightDir: { x: -0.3, y: 0.9 },
          light: 0.22,
          shadow: 0.48,
          strokes: 10,
          innerShadow: 0.22,
          rim: 0.3,
          rimColor: P.moon,
          seed: 3403,
        });
        // Dark gap along the hatch seam where the lid was jostled.
        g.fillStyle = '#0B0908';
        g.beginPath();
        g.moveTo(290, 92);
        g.lineTo(610, 92);
        g.lineTo(572, 224);
        g.lineTo(328, 224);
        g.closePath();
        g.fill();

        // Four individual painted wooden planks on the recessed hatch door + iron battens.
        const hatchPlanks = [
          [[304, 102], [377, 102], [394, 210], [338, 210]],
          [[379, 102], [449, 102], [449, 210], [396, 210]],
          [[451, 102], [521, 102], [504, 210], [451, 210]],
          [[523, 102], [596, 102], [562, 210], [506, 210]],
        ];
        for (let i = 0; i < hatchPlanks.length; i++) {
          paintShape(g, hatchPlanks[i], {
            color: S.shadeHex(P.walnut, i % 2 === 0 ? -0.16 : -0.24),
            lightDir: { x: -0.3, y: 0.9 },
            light: 0.2,
            shadow: 0.45,
            strokes: 6,
            innerShadow: 0.18,
            rim: 0.22,
            rimColor: P.moon,
            seed: 3404 + i,
          });
        }
        // Iron cross-batten & brass pull-ring mount on the hatch door.
        paintShape(g, [[322, 148], [578, 148], [572, 162], [328, 162]], {
          color: P.gear,
          lightDir: { x: 0, y: 1 },
          light: 0.2,
          shadow: 0.45,
          strokes: 5,
          seed: 3418,
        });
        g.fillStyle = P.brass;
        g.beginPath();
        g.arc(450, 196, 6, 0, Math.PI * 2);
        g.fill();

        // Hero at bottom-left from three-quarter behind, tilting up toward the sound.
        drawHeroBackSilhouette(g, {
          x: 232,
          y: 522,
          scale: 1.48,
          facing: 1,
          headTilt: -0.26,
          aim: -0.58,
          shadow: false,
          rimColor: P.moon,
        });
      },
      animate(g, t, { h }) {
        // Swaying pull-cord with wooden toggle hanging from the hatch.
        const sway = Math.sin(t * 3.8) * 14 * Math.exp(-t * 0.15);
        const cordX = 450 + sway;
        const cordY = 345;
        g.strokeStyle = P.linen;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(450, 198);
        g.quadraticCurveTo(450 + sway * 0.6, 270, cordX, cordY);
        g.stroke();
        g.fillStyle = P.oak;
        g.beginPath();
        g.ellipse(cordX, cordY + 6, 7, 13, sway * 0.02, 0, Math.PI * 2);
        g.fill();

        // Red-amber spider eyes glinting in the dark gap of the hatch.
        const glint = 0.55 + 0.45 * Math.sin(t * 4.2);
        for (const [ex, ey, r] of [[428, 218, 3.2], [438, 219, 2.4], [462, 219, 2.4], [472, 218, 3.2]]) {
          g.fillStyle = S.rgba(P.spiderEye, glint);
          g.beginPath();
          g.arc(ex, ey, r, 0, Math.PI * 2);
          g.fill();
          S.light.glow(g, ex, ey, 16, P.spiderEye, 0.45 * glint);
        }

        // Streams of pale dust and plaster crumbs falling from the hatch seams.
        const rng = S.createRng(3499);
        g.save();
        for (let i = 0; i < 42; i++) {
          const baseX = rng.range(318, 582);
          const speed = rng.range(55, 135);
          const offset = rng.next() * 260;
          const y = 215 + ((t * speed + offset) % (h - 210));
          const x = baseX + Math.sin(t * 2 + i) * 6;
          const fade = S.clamp(1 - (y - 215) / 240, 0.1, 0.85);
          g.fillStyle = S.rgba(P.bone, fade * 0.72);
          g.beginPath();
          g.arc(x, y, rng.range(1.2, 3.4), 0, Math.PI * 2);
          g.fill();
        }
        // Soft dust plume wisps along the hatch edge.
        S.light.glow(g, 360, 232, 65, P.linen, 0.18);
        S.light.glow(g, 535, 232, 65, P.linen, 0.18);
        g.restore();
      },
    }),
  ];

  // ══════════════════════════════════════════════════════════════════════
  // 4. AFTER ACT 3 (Room 12 — Attic cleared)
  // ══════════════════════════════════════════════════════════════════════

  const afterAct3Panels = [
    // Panel 1: The torch in the hero's hand, "A. Ashworth".
    makePanel({
      seed: 4101,
      caption: 'Engraved on the brass torch: "A. Ashworth."',
      hand: false,
      pan: { dx: -14, dy: -4 },
      paintOnce(g, { w, h }) {
        // Restored Attic rafters and floorboards bathed in warm morning sun.
        paintBackdropSlab(g, w, h, P.walnut, P.umber, 4101, 95, 0.04);
        for (const [rx0, rx1, bx0, bx1, rseed] of [
          [75, 130, -20, 45, 4106],
          [340, 395, 225, 290, 4107],
          [620, 675, 535, 600, 4108],
        ]) {
          paintShape(g, [[rx0, 0], [rx1, 0], [bx1, 290], [bx0, 290]], {
            color: S.mixHex(P.oak, P.walnut, 0.55),
            lightDir: { x: 0.4, y: 0.8 },
            light: 0.2,
            shadow: 0.44,
            strokes: 6,
            innerShadow: 0,
            rim: 0,
            seed: rseed,
          });
        }
        paintShape(g, rectPoints(0, 285, w, h - 285), {
          color: S.mixHex(P.oak, P.walnut, 0.48),
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.2,
          shadow: 0.44,
          strokes: 10,
          innerShadow: 0,
          rim: 0,
          seed: 4109,
        });
        g.strokeStyle = S.rgba(P.dawn, 0.28);
        g.lineWidth = 1.8;
        wobblyPath(g, [[0, 286], [w, 286]], { wobble: 0.8, seed: 4111, closed: false });
        g.stroke();
        S.light.beam(g, [[180, 0], [580, 0], [820, h], [320, h]], P.dawn, 0.35);
        lightPool(g, 455, 248, 350, 210, P.dawn, 0.42);

        // Hero's left gloved hand cradling the torch from below.
        drawCuffAndGlove(g, { x: 225, y: 335, angle: -0.22, scale: 1.15, flip: 1, seed: 4110, openHand: true });
        drawCuffAndGlove(g, { x: 695, y: 325, angle: 0.25, scale: 1.15, flip: -1, seed: 4120, openHand: true });

        // The battered vintage brass torch ("A. Ashworth") in the centre (focal point).
        g.save();
        g.translate(455, 235);
        g.rotate(-0.08);
        softShadow(g, 6, 18, 225, 62, 0.62);

        // Cylindrical brass barrel.
        paintShape(g, roundedRectPoints(-175, -36, 290, 72, 12), {
          color: P.brass,
          lightDir: { x: 0.1, y: -0.95 },
          light: 0.32,
          shadow: 0.45,
          strokes: 9,
          strokeAngle: 0,
          rim: 0.48,
          rimColor: P.dawn,
          seed: 4102,
        });

        // Flared lamp head & bezel on the right.
        paintShape(g, [[110, -48], [188, -62], [188, 62], [110, 48]], {
          color: S.shadeHex(P.brass, 0.08),
          lightDir: { x: 0.1, y: -0.95 },
          light: 0.34,
          shadow: 0.45,
          strokes: 7,
          rim: 0.45,
          rimColor: P.dawn,
          seed: 4103,
        });
        // Glass lens with warm reflection.
        paintShape(g, ellipsePoints(188, 0, 14, 58, 24), {
          color: S.mixHex(P.sky, P.bone, 0.55),
          lightDir: { x: -0.5, y: -0.8 },
          light: 0.3,
          shadow: 0.3,
          strokes: 5,
          seed: 4104,
        });

        // Brass end-cap and sliding thumb switch on top.
        paintShape(g, roundedRectPoints(-192, -32, 24, 64, 8), {
          color: S.shadeHex(P.brass, -0.15),
          lightDir: { x: 0, y: -1 },
          light: 0.25,
          shadow: 0.45,
          strokes: 5,
          seed: 4105,
        });
        g.fillStyle = P.gear;
        g.fillRect(42, -45, 34, 10);

        // Engraved nameplate along the barrel: "A. Ashworth".
        g.strokeStyle = S.rgba(P.umber, 0.55);
        g.lineWidth = 1.6;
        g.strokeRect(-118, -20, 196, 40);
        // Light lower edge on engraved letters so it reads as metal engraving.
        g.font = 'italic 700 32px "Fraunces", Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = S.rgba(P.bone, 0.65);
        g.fillText('A. Ashworth', -19, 2);
        g.fillStyle = '#3A2612';
        g.fillText('A. Ashworth', -20, 0);
        g.restore();
      },
      animate(g, t) {
        const gx = 435 + Math.sin(t * 1.5) * 65;
        S.light.glow(g, gx, 232, 110, P.dawn, 0.52);
        drawMotes(g, t, 18, { x: 200, y: 50, w: 500, h: 320 }, P.dawn, 4199);
      },
    }),

    // Panel 2: Morning light through the round window.
    makePanel({
      seed: 4201,
      caption: 'Morning light through the round window at last.',
      hand: false,
      pan: { dx: 0, dy: -14 },
      paintOnce(g, { w, h }) {
        // Restored Attic gable wall & pitched roof rafters painted with S.paint.
        paintBackdropSlab(g, w, h, P.umber, P.soot, 4201, 95, 0);
        paintShape(g, [[120, 345], [450, 14], [780, 345]], {
          color: P.walnut,
          lightDir: { x: 0, y: -1 },
          light: 0.2,
          shadow: 0.42,
          strokes: 11,
          innerShadow: 0,
          rim: 0,
          seed: 4210,
        });
        // Horizontal wooden gable planks behind the round window.
        g.strokeStyle = S.rgba(P.soot, 0.42);
        g.lineWidth = 1.4;
        for (let py = 68; py < 340; py += 26) {
          const halfW = (py - 14) * 0.96;
          wobblyPath(g, [[450 - halfW, py], [450 + halfW, py]], { wobble: 0.6, seed: 4220 + py, closed: false });
          g.stroke();
        }

        // Heavy timber rafters & collar ties painted with S.paint (lit on the side facing the window).
        for (let i = -3; i <= 3; i++) {
          if (i === 0) continue;
          const xTop = 450 + i * 28;
          const xBot = 450 + i * 165;
          const bw = 22;
          paintShape(
            g,
            [
              [xTop - bw / 2, 10],
              [xTop + bw / 2, 10],
              [xBot + bw / 2, 345],
              [xBot - bw / 2, 345],
            ],
            {
              color: P.oak,
              lightDir: { x: i < 0 ? 0.8 : -0.8, y: -0.5 },
              light: 0.24,
              shadow: 0.44,
              strokes: 6,
              innerShadow: 0,
              rim: 0,
              seed: 4230 + i,
            }
          );
          const litXTop = i < 0 ? xTop + bw / 2 : xTop - bw / 2;
          const litXBot = i < 0 ? xBot + bw / 2 : xBot - bw / 2;
          g.strokeStyle = S.rgba(P.dawn, 0.42);
          g.lineWidth = 1.8;
          wobblyPath(g, [[litXTop, 12], [litXBot, 344]], { wobble: 0.6, seed: 4240 + i, closed: false });
          g.stroke();
        }

        // Attic floorboards painted with perspective plank joints and a warm lit edge.
        paintShape(g, rectPoints(0, 345, w, h - 345), {
          color: P.oak,
          lightDir: { x: 0, y: -1 },
          light: 0.26,
          shadow: 0.4,
          strokes: 12,
          innerShadow: 0,
          rim: 0,
          seed: 4202,
        });
        g.strokeStyle = S.rgba(P.dawn, 0.38);
        g.lineWidth = 2;
        wobblyPath(g, [[0, 346], [w, 346]], { wobble: 0.8, seed: 4250, closed: false });
        g.stroke();
        for (let i = -5; i <= 5; i++) {
          g.strokeStyle = S.rgba(P.umber, 0.5);
          g.lineWidth = 1.5;
          wobblyPath(g, [[450 + i * 55, 346], [450 + i * 115, h]], { wobble: 0.6, seed: 4260 + i, closed: false });
          g.stroke();
        }

        // Unboarded ROUND WINDOW in the gable wall (focal point): morning sky & sun.
        const wx = 450;
        const wy = 148;
        const wr = 88;
        lightPool(g, wx, wy, 240, 220, P.dawn, 0.65);

        g.save();
        g.beginPath();
        g.arc(wx, wy, wr, 0, Math.PI * 2);
        g.clip();
        const sky = g.createLinearGradient(wx, wy - wr, wx, wy + wr);
        sky.addColorStop(0, P.sky);
        sky.addColorStop(0.55, S.mixHex(P.sky, P.dawn, 0.55));
        sky.addColorStop(1, P.dawn);
        g.fillStyle = sky;
        g.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
        // Distant sunlit treetops outside the attic window.
        paintShape(g, [[wx - wr, wy + 42], [wx - 30, wy + 22], [wx + 25, wy + 34], [wx + wr, wy + 18], [wx + wr, wy + wr], [wx - wr, wy + wr]], {
          color: S.mixHex(P.moss, P.dawn, 0.35),
          lightDir: { x: 0, y: -1 },
          light: 0.25,
          shadow: 0.25,
          strokes: 6,
          seed: 4203,
        });
        g.restore();

        // Wooden round window frame & cross mullions.
        g.strokeStyle = P.walnut;
        g.lineWidth = 10;
        g.beginPath();
        g.arc(wx, wy, wr, 0, Math.PI * 2);
        g.stroke();
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(wx - wr, wy);
        g.lineTo(wx + wr, wy);
        g.moveTo(wx, wy - wr);
        g.lineTo(wx, wy + wr);
        g.stroke();

        // Wide golden morning sunbeam pouring from the round window across the attic floor.
        S.light.beam(g, [[wx - wr, wy], [wx + wr, wy], [760, h], [170, h]], P.dawn, 0.52);

        // Leather trunk on the left with brass straps & locks.
        paintShape(g, roundedRectPoints(95, 285, 145, 78, 6), {
          color: P.rust,
          lightDir: { x: 0.6, y: -0.7 },
          light: 0.22,
          shadow: 0.4,
          strokes: 7,
          rim: 0.35,
          rimColor: P.dawn,
          seed: 4204,
        });
        g.fillStyle = P.brass;
        g.fillRect(122, 285, 10, 78);
        g.fillRect(202, 285, 10, 78);
        g.fillRect(160, 312, 16, 14);

        // Wooden rocking chair in warm morning light on the right.
        g.save();
        g.translate(705, 315);
        // Curved wooden rockers on the floor.
        g.strokeStyle = P.walnut;
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, -10, 58, 0.22 * Math.PI, 0.78 * Math.PI);
        g.stroke();
        // Chair legs & spindles.
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(-26, -6);
        g.lineTo(-34, 38);
        g.moveTo(26, -6);
        g.lineTo(34, 38);
        g.moveTo(-28, -6);
        g.lineTo(-38, -78);
        g.moveTo(22, -6);
        g.lineTo(16, -78);
        g.moveTo(-36, -78);
        g.lineTo(18, -78);
        g.stroke();
        // Spindles in the backrest.
        g.lineWidth = 2.5;
        for (const sx of [-24, -13, -2, 9]) {
          g.beginPath();
          g.moveTo(sx, -6);
          g.lineTo(sx - 4, -76);
          g.stroke();
        }
        // Wooden seat with warm sun highlight.
        paintShape(g, roundedRectPoints(-34, -12, 66, 14, 5), {
          color: P.oak,
          lightDir: { x: -0.6, y: -0.7 },
          light: 0.28,
          shadow: 0.35,
          strokes: 5,
          rim: 0.45,
          rimColor: P.dawn,
          seed: 4205,
        });
        g.restore();

        // Hero standing in the golden sunbeam from three-quarter behind, looking up at the morning sky.
        drawHeroBackSilhouette(g, {
          x: 355,
          y: 422,
          scale: 1.08,
          facing: 1,
          headTilt: -0.18,
          aim: -0.24,
          rimColor: P.dawn,
        });
      },
      animate(g, t, { h }) {
        S.light.glow(g, 450, 148, 190, P.dawn, 0.55 + 0.08 * Math.sin(t * 2));
        drawMotes(g, t, 26, { x: 220, y: 80, w: 460, h: h - 100 }, P.dawn, 4299);
      },
    }),

    // Panel 3: The map: every room crossed out but one.
    makePanel({
      seed: 4301,
      caption: 'Every room crossed out — except Tommy’s.',
      hand: false,
      pan: { dx: 12, dy: -8 },
      paintOnce(g, { w, h }) {
        // Aged hand-drawn house map spread on an attic trunk lid with brass straps in morning sunlight.
        paintBackdropSlab(g, w, h, P.umber, P.soot, 4301, 90, 0.02);
        paintShape(g, roundedRectPoints(34, 18, w - 68, h - 36, 10), {
          color: S.mixHex(P.rust, P.walnut, 0.45),
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.2,
          shadow: 0.44,
          strokes: 12,
          innerShadow: 0,
          rim: 0,
          seed: 4305,
        });
        g.strokeStyle = S.rgba(P.dawn, 0.35);
        g.lineWidth = 2;
        wobblyPath(g, [[38, h - 22], [38, 20], [w - 38, 20]], { wobble: 0.8, seed: 4306, closed: false });
        g.stroke();
        // Brass trunk straps & rivets running top-to-bottom under the map.
        for (const sx of [108, 762]) {
          paintShape(g, rectPoints(sx, 18, 28, h - 36), {
            color: P.brass,
            lightDir: { x: 0.2, y: -0.95 },
            light: 0.28,
            shadow: 0.42,
            strokes: 5,
            innerShadow: 0,
            rim: 0,
            seed: 4307 + sx,
          });
        }
        lightPool(g, 465, 240, 380, 240, P.dawn, 0.45);

        // The hand-drawn house plan sheet (innerShadow/rim off on the large sheet; lit edge drawn as a line).
        g.save();
        g.translate(450, 232);
        g.rotate(-0.02);
        softShadow(g, 8, 14, 320, 195, 0.65);
        paintShape(g, roundedRectPoints(-305, -172, 610, 344, 4), {
          color: P.bone,
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.14,
          shadow: 0.22,
          strokes: 10,
          innerShadow: 0,
          rim: 0,
          seed: 4302,
        });
        g.strokeStyle = S.rgba(P.dawn, 0.55);
        g.lineWidth = 1.8;
        wobblyPath(g, [[-303, 170], [-303, -170], [303, -170]], { wobble: 0.7, seed: 4308, closed: false });
        g.stroke();

        // Fold creases across the map.
        g.strokeStyle = S.rgba(P.walnut, 0.22);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(0, -168);
        g.lineTo(0, 168);
        g.moveTo(-300, 0);
        g.lineTo(300, 0);
        g.stroke();

        // Hand-drawn rooms of the house (Attic at top, Upper Floor middle, Ground Floor bottom).
        const mapRooms = [
          { x: -165, y: -146, w: 330, h: 48, name: 'Attic', crossed: true },
          { x: -255, y: -90, w: 120, h: 68, name: 'Master', crossed: true },
          { x: -130, y: -90, w: 115, h: 68, name: 'Hall', crossed: true },
          { x: -10, y: -90, w: 145, h: 68, name: 'Tommy’s room', crossed: false, highlight: true },
          { x: 140, y: -90, w: 115, h: 68, name: 'Study', crossed: true },
          { x: -255, y: -12, w: 120, h: 68, name: 'Living', crossed: true },
          { x: -130, y: -12, w: 115, h: 68, name: 'Family', crossed: true },
          { x: -10, y: -12, w: 135, h: 68, name: 'Kitchen', crossed: true },
          { x: 130, y: -12, w: 125, h: 68, name: 'Dining', crossed: true },
          { x: -155, y: 64, w: 310, h: 44, name: 'Front Porch', crossed: true },
        ];

        for (const r of mapRooms) {
          if (r.highlight) {
            // Warm sunlit glow on Tommy's uncrossed room.
            g.fillStyle = S.rgba(P.amber, 0.3);
            g.fillRect(r.x, r.y, r.w, r.h);
          }
          g.strokeStyle = INK_DARK;
          g.lineWidth = r.highlight ? 2.6 : 1.8;
          g.strokeRect(r.x, r.y, r.w, r.h);

          if (r.crossed) {
            // Tired blue-black fountain-pen X drawn first behind the room label.
            g.strokeStyle = S.rgba(INK_BLUE, 0.52);
            g.lineWidth = 2.4;
            g.beginPath();
            g.moveTo(r.x + 8, r.y + 8);
            g.lineTo(r.x + r.w - 8, r.y + r.h - 8);
            g.moveTo(r.x + r.w - 8, r.y + 8);
            g.lineTo(r.x + 8, r.y + r.h - 8);
            g.stroke();
          } else {
            // Protective circle drawn around Tommy's room in Agatha's blue-black ink.
            g.strokeStyle = INK_BLUE;
            g.lineWidth = 3.2;
            g.beginPath();
            g.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.56, r.h * 0.62, -0.06, 0, Math.PI * 2);
            g.stroke();
          }

          g.fillStyle = r.highlight ? INK_BLUE : INK_DARK;
          g.font = r.highlight ? '700 25px "Caveat", cursive' : '14px "Special Elite", monospace';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(r.name, r.x + r.w / 2, r.y + (r.crossed ? r.h * 0.32 : r.h * 0.5));
        }
        // No margin note: "keep it as it is" is the hallway key's line (a lore item).
        g.restore();
      },
      animate(g, t) {
        // Warm glow pulsing gently over Tommy's uncrossed room on the map.
        const pulse = 0.8 + 0.2 * Math.sin(t * 2.4);
        S.light.glow(g, 512, 176, 135, P.dawn, 0.42 * pulse);
        drawMotes(g, t, 14, { x: 220, y: 60, w: 460, h: 300 }, P.dawn, 4399);
      },
    }),

    // Panel 4: Black. A whistle, two notes, the ones Agatha taught.
    // A1 rule: "The After Act 3 final panel is black with only the caption slip
    // and a faint glow — let the whistle carry it."
    makePanel({
      seed: 4401,
      caption: 'Two whistled notes in the quiet — the ones Agatha taught.',
      hand: false,
      blackMat: true,
      pan: null,
      paintOnce(g, { w, h }) {
        // Deepest soot black (palette P.soot #16120F, never pure #000).
        g.fillStyle = P.soot;
        g.fillRect(0, 0, w, h);
      },
      animate(g, t, { w, h }) {
        // Faint warm glow in the centre, breathing softly with the two whistled notes.
        const note1 = Math.exp(-Math.pow((t - 0.6) / 0.55, 2));
        const note2 = Math.exp(-Math.pow((t - 1.7) / 0.85, 2));
        const breath = 0.24 + 0.12 * Math.sin(t * 1.8) + 0.22 * (note1 + note2);
        S.light.glow(g, w * 0.5, h * 0.42, 195, P.amber, S.clamp(breath, 0.2, 0.48));
        S.light.glow(g, w * 0.5, h * 0.42, 72, P.dawn, S.clamp(breath * 0.8, 0.14, 0.38));
      },
    }),
  ];

  // ── Register all four cutscenes in story order ────────────────────────

  S.cutscenes.register({
    id: 'prologue',
    title: 'Prologue',
    kicker: 'Prologue · To the Helper',
    panels: prologuePanels,
  });

  S.cutscenes.register({
    id: 'after-act-1',
    title: 'After Act 1',
    kicker: 'After Act I · The Dining Room',
    panels: afterAct1Panels,
  });

  S.cutscenes.register({
    id: 'after-act-2',
    title: 'After Act 2',
    kicker: 'After Act II · The Kid’s Bedroom',
    panels: afterAct2Panels,
  });

  S.cutscenes.register({
    id: 'after-act-3',
    title: 'After Act 3',
    kicker: 'After Act III · The Attic',
    panels: afterAct3Panels,
  });

  S.cutsceneArt = { drawHeroBackSilhouette };
})();
