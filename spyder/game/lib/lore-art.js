/*
 * Spyder — Painted art for the twelve room lore items, glint sparkle,
 * and paper-flip pickup animation (Prompt 17 A1).
 *
 * Loaded right after `lib/lore.js`. Replaces entries on `S.lore.DRAW_FNS`
 * and sets `S.lore.drawGlint` and `S.lore.drawFlip`.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  if (!S || !S.lore) return;
  const P = S.palette;
  const rawPaint = S.paint;
  const paint = Object.assign({}, rawPaint, {
    paintShape(ctx, pts, opts = {}) {
      const baseColor = opts.color || S.mixHex(opts.light || P.bone, opts.shadow || P.walnut, 0.45);
      const ang = opts.angle != null ? opts.angle : -0.9;
      rawPaint.paintShape(ctx, pts, {
        color: baseColor,
        lightDir: { x: Math.cos(ang), y: Math.sin(ang) },
        light: typeof opts.light === 'number' ? opts.light : 0.22,
        shadow: typeof opts.shadow === 'number' ? opts.shadow : 0.32,
        strokes: opts.strokes || 55,
        strokeSize: 0.38,
        wobble: opts.wobble != null ? opts.wobble : 0.8,
        seed: opts.seed || 7,
        rim: 0,
        innerShadow: 0,
      });
      if (opts.stroke) {
        ctx.save();
        rawPaint.wobblyPath(ctx, pts, {
          wobble: opts.wobble != null ? opts.wobble : 0.8,
          seed: opts.seed || 7,
        });
        ctx.strokeStyle = opts.stroke;
        ctx.lineWidth = opts.strokeWidth || 1;
        ctx.stroke();
        ctx.restore();
      }
    },
  });

  const INK_BLUE = '#3b2a6a';
  const CACHE = Object.create(null);

  // Each item is painted once into an offscreen canvas (84×84, centered at 42,42)
  // so that softShadow's blur only ever runs once at bake time, never per frame.
  const SIZE = 84;
  const HALF = SIZE / 2;

  function getBaked(id, painter) {
    if (!CACHE[id]) {
      const c = S.makeCanvas(SIZE, SIZE);
      const cctx = c.getContext('2d');
      cctx.save();
      cctx.translate(HALF, HALF);
      painter(cctx);
      cctx.restore();
      CACHE[id] = c;
    }
    return CACHE[id];
  }

  function drawBaked(ctx, id, painter, x, y) {
    const c = getBaked(id, painter);
    ctx.drawImage(c, Math.round(x - HALF), Math.round(y - HALF));
  }

  function rimStroke(ctx, pts, color, width, alpha) {
    ctx.save();
    ctx.strokeStyle = S.rgba(color || P.dawn, alpha == null ? 0.55 : alpha);
    ctx.lineWidth = width || 1.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 1. Front Porch — Postcard (Foreign stamp and postmark, 1977, a few lines of ink)
  function paintPostcard(ctx) {
    ctx.rotate(0.06);
    paint.softShadow(ctx, 2, 6, 31, 19, 0.52, P.soot);

    const cardPts = paint.roundedRectPoints(-28, -19, 56, 38, 2.5, 4);
    paint.paintShape(ctx, cardPts, {
      light: P.bone,
      shadow: S.mixHex(P.linen, P.taupe, 0.35),
      angle: -0.9,
      wobble: 1.1,
      seed: 101,
      dabs: 22,
      dabSize: 6,
      stroke: S.rgba(P.walnut, 0.55),
      strokeWidth: 1,
    });

    // Aged corner stain & warm top-left rim light
    paint.stain(ctx, -16, 8, 9, P.oak, 102, 0.14);
    rimStroke(ctx, [[-26, 16], [-27, -18], [26, -18]], P.dawn, 1.3, 0.62);

    // Center dividing line of postcard
    ctx.strokeStyle = S.rgba(P.walnut, 0.42);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(1, -13);
    ctx.lineTo(1, 14);
    ctx.stroke();

    // Foreign stamp in top-right (perforated bone backing + rust-plum inner art)
    ctx.fillStyle = P.bone;
    ctx.fillRect(12.5, -15.5, 11.5, 13.5);
    ctx.fillStyle = S.mixHex(P.rust, P.plum, 0.35);
    ctx.fillRect(14, -14, 8.5, 10.5);
    ctx.fillStyle = S.rgba(P.dawn, 0.65);
    ctx.beginPath();
    ctx.arc(18.2, -9.2, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Circular postmark ("1977") + wavy cancellation lines
    ctx.strokeStyle = S.rgba(P.soot, 0.62);
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.arc(10.5, -8.5, 5.2, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(14, -8.5 + i * 2.4);
      ctx.bezierCurveTo(17, -9.5 + i * 2.4, 19, -7.5 + i * 2.4, 23, -8.5 + i * 2.4);
      ctx.stroke();
    }
    ctx.fillStyle = S.rgba(P.soot, 0.72);
    ctx.font = 'bold 5.5px "Special Elite", monospace';
    ctx.fillText('1977', 5.2, -7.0);

    // Handwritten ink lines on left message half (A.'s blue-black ink)
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.82);
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    const msgLines = [
      [-23, -10, -4, -9.5],
      [-23, -5, -3, -4.8],
      [-23, 0, -6, 0.4],
      [-22, 5, -10, 5.2],
      [-12, 11, -5, 10.6],
    ];
    for (const [x0, y0, x1, y1] of msgLines) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 - 0.8, x1, y1);
      ctx.stroke();
    }

    // Address lines on right half
    ctx.strokeStyle = S.rgba(P.walnut, 0.55);
    ctx.lineWidth = 1.0;
    for (let i = 0; i < 3; i++) {
      const ly = 3 + i * 4.2;
      ctx.beginPath();
      ctx.moveTo(5, ly);
      ctx.lineTo(22 - i * 2, ly);
      ctx.stroke();
    }
  }

  // 2. Living Room — Tin Whistle (Tin, a mouthpiece, a tiny paper label tied on)
  function paintTinWhistle(ctx) {
    ctx.rotate(-0.18);
    // Warm ambient catch-glow + contact shadow so the whistle pops against dark cushions
    paint.softShadow(ctx, 0, 2, 35, 16, 0.24, P.amber);
    paint.softShadow(ctx, 2, 6, 33, 10, 0.55, P.soot);

    // Twine loop & tied paper luggage tag hanging from the barrel
    ctx.save();
    ctx.translate(8, 3);
    ctx.rotate(0.28);
    const tagPts = [
      [-8, 2],
      [8, 2],
      [10.5, 5.5],
      [10.5, 19],
      [-8, 19],
    ];
    paint.paintShape(ctx, tagPts, {
      color: P.bone,
      light: 0.25,
      shadow: 0.2,
      angle: -0.8,
      wobble: 0.7,
      seed: 205,
      stroke: S.rgba(P.walnut, 0.72),
      strokeWidth: 1.0,
    });
    // Tag eyelet & handwritten mark ("Ours!")
    ctx.fillStyle = P.walnut;
    ctx.beginPath();
    ctx.arc(0.5, 5.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.9);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-5, 10.5);
    ctx.lineTo(6.5, 10.2);
    ctx.moveTo(-5, 14.5);
    ctx.lineTo(4.5, 14.2);
    ctx.stroke();
    ctx.restore();

    // Cylindrical tin barrel (brighter pewter-tin sheen)
    const barrelPts = paint.roundedRectPoints(-30, -5.2, 60, 10.4, 3.4, 4);
    paint.paintShape(ctx, barrelPts, {
      color: S.mixHex(P.bone, P.sky, 0.22),
      light: 0.28,
      shadow: 0.34,
      angle: -1.35,
      wobble: 0.55,
      seed: 201,
      stroke: S.rgba(P.soot, 0.78),
      strokeWidth: 1.1,
    });

    // Brass fipple mouthpiece cap on the left end
    const mouthPts = paint.roundedRectPoints(-31, -5.6, 13.5, 11.2, 2.6, 3);
    paint.paintShape(ctx, mouthPts, {
      color: S.mixHex(P.brass, P.dawn, 0.45),
      light: 0.26,
      shadow: 0.32,
      angle: -1.3,
      wobble: 0.45,
      seed: 202,
      stroke: S.rgba(P.soot, 0.75),
      strokeWidth: 1.05,
    });

    // Dark fipple windway window cut-out
    ctx.fillStyle = P.soot;
    ctx.fillRect(-20, -3.8, 4.4, 5.0);
    ctx.strokeStyle = S.rgba(P.dawn, 0.82);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-15.6, -3.8);
    ctx.lineTo(-15.6, 1.2);
    ctx.stroke();

    // Six finger holes along the tin tube
    const holes = [-8, -2, 4, 10, 16, 22];
    for (const hx of holes) {
      ctx.fillStyle = P.soot;
      ctx.beginPath();
      ctx.arc(hx, -0.3, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = S.rgba(P.bone, 0.8);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(hx, -0.3, 1.9, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    // String knot tied around the barrel at x = 8
    ctx.strokeStyle = P.bone;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(7.5, -5.4);
    ctx.lineTo(8.5, 5.4);
    ctx.lineTo(10.2, 8.8);
    ctx.stroke();

    // Bright specular rim along top ridge of whistle
    rimStroke(ctx, [[-29, -4.4], [28, -4.4]], P.dawn, 1.5, 0.88);
    rimStroke(ctx, [[-28, -3.2], [26, -3.2]], P.bone, 0.9, 0.65);
  }

  // 3. Family Room — Cassette (A handwritten label)
  function paintCassette(ctx) {
    ctx.rotate(0.05);
    paint.softShadow(ctx, 2, 6, 30, 19, 0.55, P.soot);

    // Outer dark plastic shell
    const shellPts = paint.roundedRectPoints(-27, -17, 54, 34, 3, 4);
    paint.paintShape(ctx, shellPts, {
      light: S.mixHex(P.taupe, P.walnut, 0.4),
      shadow: P.soot,
      angle: -1.0,
      wobble: 0.7,
      seed: 301,
      dabs: 18,
      dabSize: 5,
      stroke: S.rgba(P.soot, 0.85),
      strokeWidth: 1.1,
    });

    // Raised bottom trapezoid head-shield
    ctx.fillStyle = S.rgba(P.umber, 0.9);
    ctx.beginPath();
    ctx.moveTo(-19, 17);
    ctx.lineTo(-15, 10.5);
    ctx.lineTo(15, 10.5);
    ctx.lineTo(19, 17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = S.rgba(P.linen, 0.3);
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Cream paper label with warm vintage header stripe
    const labelPts = paint.roundedRectPoints(-22, -13, 44, 21, 1.8, 3);
    paint.paintShape(ctx, labelPts, {
      light: P.bone,
      shadow: P.linen,
      angle: -0.9,
      wobble: 0.6,
      seed: 302,
      dabs: 12,
      dabSize: 4,
      stroke: S.rgba(P.walnut, 0.45),
      strokeWidth: 0.8,
    });

    // Rust/amber stripe across bottom of label
    ctx.fillStyle = S.rgba(P.rust, 0.65);
    ctx.fillRect(-21, 3.5, 42, 3.2);

    // Handwritten blue-black title ("Thomas — songs") across top of label
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.88);
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -8.5);
    ctx.bezierCurveTo(-12, -10.2, -5, -7.2, 2, -8.8);
    ctx.moveTo(6, -8.6);
    ctx.bezierCurveTo(10, -9.8, 14, -7.4, 18, -8.5);
    ctx.stroke();

    // Central dark window & dual tape spools
    ctx.fillStyle = P.soot;
    ctx.fillRect(-15, -4.5, 30, 7.5);
    ctx.fillStyle = S.rgba(P.walnut, 0.75);
    ctx.fillRect(-6, -4, 12, 6.5);

    for (const sx of [-10.5, 10.5]) {
      ctx.fillStyle = P.bone;
      ctx.beginPath();
      ctx.arc(sx, -0.7, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.soot;
      ctx.beginPath();
      ctx.arc(sx, -0.7, 1.5, 0, Math.PI * 2);
      ctx.fill();
      // Spool teeth
      ctx.strokeStyle = P.bone;
      ctx.lineWidth = 0.9;
      for (let a = 0; a < 6; a++) {
        const ang = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(ang) * 1.4, -0.7 + Math.sin(ang) * 1.4);
        ctx.lineTo(sx + Math.cos(ang) * 2.8, -0.7 + Math.sin(ang) * 2.8);
        ctx.stroke();
      }
    }

    // Corner screw dots & top rim highlight
    ctx.fillStyle = S.rgba(P.linen, 0.55);
    for (const [cx, cy] of [[-23.5, -13.5], [23.5, -13.5], [-23.5, 13.5], [23.5, 13.5]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    rimStroke(ctx, [[-25, -16.5], [25, -16.5]], P.dawn, 1.2, 0.6);
  }

  // 4. Kitchen — Shopping List (Lined paper, A.'s blue-black hand)
  function paintShoppingList(ctx) {
    ctx.rotate(-0.08);
    paint.softShadow(ctx, 2, 5, 22, 30, 0.52, P.soot);

    // Narrow notepad sheet with torn top edge
    const pts = [
      [-18, -26],
      [-12, -28],
      [-6, -25.5],
      [0, -28],
      [6, -26],
      [12, -28],
      [18, -26.5],
      [19, 27],
      [-19, 27],
    ];
    paint.paintShape(ctx, pts, {
      light: P.bone,
      shadow: S.mixHex(P.linen, P.taupe, 0.32),
      angle: -0.8,
      wobble: 1.0,
      seed: 401,
      dabs: 20,
      dabSize: 5,
      stroke: S.rgba(P.walnut, 0.55),
      strokeWidth: 1,
    });

    paint.stain(ctx, 8, 12, 8, P.oak, 402, 0.14);
    rimStroke(ctx, [[-18, 25], [-18, -26], [17, -26.5]], P.dawn, 1.2, 0.65);

    // Ruled blue-grey horizontal lines + vertical red margin
    ctx.strokeStyle = S.rgba(P.moon, 0.38);
    ctx.lineWidth = 0.75;
    for (let y = -18; y <= 22; y += 6.5) {
      ctx.beginPath();
      ctx.moveTo(-17, y);
      ctx.lineTo(17, y);
      ctx.stroke();
    }
    ctx.strokeStyle = S.rgba(P.rust, 0.42);
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.lineTo(-12, 26);
    ctx.stroke();

    // A.'s blue-black handwritten items (5 lines: bread, milk, tea, calamine, paracetamol)
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.88);
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    const items = [
      [-9, -19.2, 6, true],
      [-9, -12.7, 4, true],
      [-9, -6.2, 3, false],
      [-9, 0.3, 13, false],
      [-9, 6.8, 12, false],
      [-9, 13.3, 8, false],
    ];
    for (const [x0, y0, x1, crossed] of items) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(x0 + 4, y0 - 1.4, x1 - 4, y0 + 1.1, x1, y0 - 0.3);
      ctx.stroke();
      if (crossed) {
        ctx.save();
        ctx.strokeStyle = S.rgba(INK_BLUE, 0.55);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x0 - 1, y0 - 0.2);
        ctx.lineTo(x1 + 1.5, y0 - 0.6);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 5. Dining Room — Cracker Crown (A folded paper crown, faded colour, never worn)
  function paintCrackerCrown(ctx) {
    ctx.rotate(-0.04);
    paint.softShadow(ctx, 2, 7, 30, 13, 0.52, P.soot);

    // Five-peak folded tissue-paper crown silhouette
    const crownPts = [
      [-26, 12],
      [-28, -4],
      [-18, 3],
      [-13, -13],
      [-6, 2],
      [0, -15],
      [6, 2],
      [13, -13],
      [18, 3],
      [28, -4],
      [26, 12],
    ];
    paint.paintShape(ctx, crownPts, {
      light: S.mixHex(P.amber, P.bone, 0.45),
      shadow: S.mixHex(P.rust, P.walnut, 0.42),
      angle: -0.85,
      wobble: 0.85,
      seed: 501,
      dabs: 22,
      dabSize: 5,
      stroke: S.rgba(P.walnut, 0.65),
      strokeWidth: 1.05,
    });

    // Accordion fold facets (alternating shaded pleats so it reads as folded flat)
    ctx.fillStyle = S.rgba(P.walnut, 0.18);
    const pleats = [
      [[-18, 3], [-13, -13], [-11, 12], [-20, 12]],
      [[0, -15], [6, 2], [7, 12], [0, 12]],
      [[13, -13], [18, 3], [19, 12], [11, 12]],
    ];
    for (const p of pleats) {
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp vertical fold crease lines + bottom cuff band
    ctx.strokeStyle = S.rgba(P.bone, 0.55);
    ctx.lineWidth = 0.95;
    for (const cx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx, -12);
      ctx.lineTo(cx, 12);
      ctx.stroke();
    }
    ctx.strokeStyle = S.rgba(P.rust, 0.5);
    ctx.beginPath();
    ctx.moveTo(-26, 8.5);
    ctx.lineTo(26, 8.5);
    ctx.stroke();

    // Warm rim highlight along peaks
    rimStroke(ctx, [[-28, -4], [-18, 3], [-13, -13], [-6, 2], [0, -15], [6, 2], [13, -13]], P.dawn, 1.3, 0.72);
  }

  // 6. Downstairs Bathroom — Plaster Tin (Small metal tin, a spider drawn on the lid and crossed out)
  function paintPlasterTin(ctx) {
    ctx.rotate(0.06);
    paint.softShadow(ctx, 2, 6, 28, 20, 0.55, P.soot);

    // Vintage red-rust metal tin body
    const tinPts = paint.roundedRectPoints(-25, -17, 50, 34, 6, 5);
    paint.paintShape(ctx, tinPts, {
      light: S.mixHex(P.rust, P.ember, 0.35),
      shadow: S.mixHex(P.walnut, P.soot, 0.45),
      angle: -1.0,
      wobble: 0.7,
      seed: 601,
      dabs: 18,
      dabSize: 5,
      stroke: S.rgba(P.soot, 0.8),
      strokeWidth: 1.15,
    });

    // Worn silver-tin metal rim bezel & recessed cream label panel
    const panelPts = paint.roundedRectPoints(-19, -12, 38, 24, 4, 4);
    paint.paintShape(ctx, panelPts, {
      light: P.bone,
      shadow: P.linen,
      angle: -0.9,
      wobble: 0.5,
      seed: 602,
      dabs: 12,
      dabSize: 4,
      stroke: S.rgba(P.taupe, 0.7),
      strokeWidth: 1.1,
    });

    // Hand-drawn little black spider on the lid
    ctx.fillStyle = P.soot;
    ctx.beginPath();
    ctx.ellipse(0, 1, 3.6, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -2.5, 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = P.soot;
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 4; leg++) {
        const ly = -2.2 + leg * 1.6;
        ctx.beginPath();
        ctx.moveTo(side * 2, ly);
        ctx.quadraticCurveTo(side * 6.5, ly - 2.2 + leg * 0.8, side * 9.5, ly - 0.5 + leg * 1.1);
        ctx.stroke();
      }
    }

    // Bold fountain-pen / red-rust cross-out X right over the spider
    ctx.strokeStyle = S.mixHex(P.rust, INK_BLUE, 0.35);
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.lineTo(12, 8);
    ctx.moveTo(12, -8);
    ctx.lineTo(-12, 8);
    ctx.stroke();

    // Specular metallic catch-lights on tin corners
    rimStroke(ctx, [[-22, 12], [-24, -13], [-16, -16], [18, -16]], P.dawn, 1.4, 0.72);
  }

  // 7. Upstairs Hallway — Key on a Ribbon (Brass key, faded ribbon, a tiny tag)
  function paintKeyOnRibbon(ctx) {
    ctx.rotate(-0.12);
    paint.softShadow(ctx, 2, 6, 28, 16, 0.52, P.soot);

    // Faded crimson/plum silk ribbon loop & tails sweeping left-up
    const ribbonPts = [
      [-10, -4],
      [-24, -18],
      [-29, -15],
      [-26, -12],
      [-29, -9],
      [-14, 1],
      [-22, 12],
      [-17, 15],
      [-8, 3],
    ];
    paint.paintShape(ctx, ribbonPts, {
      light: S.mixHex(P.rust, P.linen, 0.28),
      shadow: P.plum,
      angle: -0.9,
      wobble: 0.9,
      seed: 701,
      dabs: 14,
      dabSize: 4,
      stroke: S.rgba(P.soot, 0.65),
      strokeWidth: 0.95,
    });

    // Tiny paper tag tied near the key bow
    ctx.save();
    ctx.translate(-5, -14);
    ctx.rotate(-0.25);
    const tagPts = paint.roundedRectPoints(-7, -5, 14, 10, 1.5, 3);
    paint.paintShape(ctx, tagPts, {
      light: P.bone,
      shadow: P.linen,
      angle: -0.8,
      wobble: 0.6,
      seed: 702,
      dabs: 8,
      dabSize: 3,
      stroke: S.rgba(P.walnut, 0.6),
      strokeWidth: 0.85,
    });
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.85);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4, -1);
    ctx.lineTo(4, -1);
    ctx.moveTo(-4, 2);
    ctx.lineTo(2, 2);
    ctx.stroke();
    ctx.restore();

    // Brass skeleton key: clover bow on left, shaft extending right, notched ward bit
    const bowPts = paint.ellipsePoints(-8, 1, 9.5, 8.5, 18);
    paint.paintShape(ctx, bowPts, {
      light: S.mixHex(P.brass, P.dawn, 0.42),
      shadow: P.walnut,
      angle: -1.1,
      wobble: 0.65,
      seed: 703,
      dabs: 12,
      dabSize: 3.5,
      stroke: S.rgba(P.soot, 0.78),
      strokeWidth: 1.1,
    });
    // Bow inner cutout
    ctx.fillStyle = P.umber;
    ctx.beginPath();
    ctx.ellipse(-8, 1, 4.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = S.rgba(P.dawn, 0.65);
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Key barrel shaft & ward teeth
    const shaftPts = [
      [1, -1.6],
      [27, -1.6],
      [28, 0],
      [27, 1.8],
      [24, 1.8],
      [24, 9.5],
      [20.5, 9.5],
      [20.5, 5.5],
      [18.5, 5.5],
      [18.5, 9.5],
      [15, 9.5],
      [15, 1.8],
      [1, 1.8],
    ];
    paint.paintShape(ctx, shaftPts, {
      light: S.mixHex(P.brass, P.dawn, 0.4),
      shadow: P.walnut,
      angle: -1.2,
      wobble: 0.45,
      seed: 704,
      dabs: 10,
      dabSize: 3,
      stroke: S.rgba(P.soot, 0.78),
      strokeWidth: 1.0,
    });

    rimStroke(ctx, [[-15, -5], [-8, -7.2], [2, -1.4], [26, -1.4]], P.dawn, 1.3, 0.78);
  }

  // 8. Master Bedroom — Thin Letter (Airmail envelope with a striped edge)
  function paintThinLetter(ctx) {
    ctx.rotate(-0.06);
    paint.softShadow(ctx, 2, 6, 30, 19, 0.52, P.soot);

    const envPts = paint.roundedRectPoints(-28, -18, 56, 36, 2, 4);
    paint.paintShape(ctx, envPts, {
      light: S.mixHex(P.bone, P.sky, 0.16),
      shadow: S.mixHex(P.linen, P.taupe, 0.3),
      angle: -0.9,
      wobble: 0.95,
      seed: 801,
      dabs: 20,
      dabSize: 5,
      stroke: S.rgba(P.walnut, 0.55),
      strokeWidth: 1,
    });

    // Red-and-blue diagonal airmail border stripes around all 4 edges
    ctx.save();
    ctx.beginPath();
    ctx.rect(-27, -17, 54, 34);
    ctx.clip();
    const blueStripe = S.mixHex(P.moon, P.soot, 0.38);
    const redStripe = S.mixHex(P.rust, P.ember, 0.35);
    let idx = 0;
    for (let x = -28; x <= 28; x += 5.5) {
      ctx.fillStyle = idx % 2 === 0 ? redStripe : blueStripe;
      // Top edge lozenge
      ctx.beginPath();
      ctx.moveTo(x, -18);
      ctx.lineTo(x + 3.2, -18);
      ctx.lineTo(x + 1.4, -14.8);
      ctx.lineTo(x - 1.8, -14.8);
      ctx.closePath();
      ctx.fill();
      // Bottom edge lozenge
      ctx.beginPath();
      ctx.moveTo(x, 18);
      ctx.lineTo(x + 3.2, 18);
      ctx.lineTo(x + 1.4, 14.8);
      ctx.lineTo(x - 1.8, 14.8);
      ctx.closePath();
      ctx.fill();
      idx++;
    }
    for (let y = -14; y <= 14; y += 5.5) {
      ctx.fillStyle = idx % 2 === 0 ? redStripe : blueStripe;
      // Left edge
      ctx.fillRect(-27.5, y, 2.8, 3.0);
      // Right edge
      ctx.fillRect(24.7, y, 2.8, 3.0);
      idx++;
    }
    ctx.restore();

    // Envelope flap crease & center fold
    ctx.strokeStyle = S.rgba(P.walnut, 0.36);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.lineTo(0, -2);
    ctx.lineTo(24, -14);
    ctx.stroke();

    // Stamp & "Arthur —" blue-black handwriting
    ctx.fillStyle = S.mixHex(P.moon, P.walnut, 0.45);
    ctx.fillRect(14, -12, 7.5, 8.5);
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.86);
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.bezierCurveTo(-11, 0.2, -2, 3.2, 8, 1.5);
    ctx.moveTo(-16, 7.5);
    ctx.bezierCurveTo(-6, 6.2, 4, 8.5, 14, 7.2);
    ctx.stroke();

    rimStroke(ctx, [[-26, 15], [-27, -17], [26, -17]], P.dawn, 1.2, 0.65);
  }

  // 9. Kid's Bedroom — Second Drawing (An adult's careful copy of a child's orange figure)
  function paintSecondDrawing(ctx) {
    ctx.rotate(0.05);
    paint.softShadow(ctx, 2, 6, 25, 29, 0.52, P.soot);

    const pagePts = paint.roundedRectPoints(-22, -26, 44, 52, 2, 4);
    paint.paintShape(ctx, pagePts, {
      light: P.bone,
      shadow: S.mixHex(P.linen, P.taupe, 0.32),
      angle: -0.85,
      wobble: 1.05,
      seed: 901,
      dabs: 20,
      dabSize: 5,
      stroke: S.rgba(P.walnut, 0.55),
      strokeWidth: 1,
    });

    // Horizontal fold/tear repair line across middle
    ctx.strokeStyle = S.rgba(P.walnut, 0.32);
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-21, 2);
    ctx.bezierCurveTo(-7, 0.5, 7, 3.2, 21, 1.5);
    ctx.stroke();

    // Careful adult copy of Tommy's orange figure (The Helper with backpack & nozzle)
    // Backpack tank
    ctx.fillStyle = P.gear;
    ctx.fillRect(-7.5, -6, 4, 10);
    // Orange hazmat suit body & hood
    ctx.fillStyle = P.jumpsuit;
    ctx.beginPath();
    ctx.arc(0, -11, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-4.5, -5, 9, 11);
    // Face inside hood
    ctx.fillStyle = P.skin;
    ctx.beginPath();
    ctx.arc(0.5, -10.8, 3.8, 0, Math.PI * 2);
    ctx.fill();
    // Goggles on forehead
    ctx.fillStyle = P.sky;
    ctx.beginPath();
    ctx.arc(-1.2, -14.2, 1.5, 0, Math.PI * 2);
    ctx.arc(2.2, -14.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Careful fountain-pen outline around the orange figure + legs + vacuum hose
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.82);
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -11, 6.4, 0, Math.PI * 2);
    ctx.moveTo(-3, 6);
    ctx.lineTo(-4, 14);
    ctx.moveTo(3, 6);
    ctx.lineTo(4, 14);
    ctx.moveTo(4.5, -2);
    ctx.quadraticCurveTo(10, -2, 12, -7);
    ctx.stroke();

    // Handwritten note at bottom ("So I don't forget him.")
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.88);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, 19);
    ctx.bezierCurveTo(-8, 17.8, 2, 20.2, 14, 18.8);
    ctx.moveTo(-12, 22.8);
    ctx.lineTo(8, 22.5);
    ctx.stroke();

    rimStroke(ctx, [[-21, 24], [-21, -25], [20, -25]], P.dawn, 1.2, 0.65);
  }

  // 10. Study — Folded Will (Folded small, tied or sealed)
  function paintFoldedWill(ctx) {
    ctx.rotate(0.05);
    paint.softShadow(ctx, 2, 6, 23, 29, 0.55, P.soot);

    const docPts = paint.roundedRectPoints(-20, -26, 40, 52, 2, 4);
    paint.paintShape(ctx, docPts, {
      light: P.bone,
      shadow: S.mixHex(P.linen, P.oak, 0.36),
      angle: -0.9,
      wobble: 0.9,
      seed: 1001,
      dabs: 20,
      dabSize: 5,
      stroke: S.rgba(P.walnut, 0.62),
      strokeWidth: 1.05,
    });

    // Tri-fold horizontal creases
    for (const fy of [-9, 9]) {
      ctx.strokeStyle = S.rgba(P.walnut, 0.42);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-19, fy);
      ctx.lineTo(19, fy);
      ctx.stroke();
      ctx.strokeStyle = S.rgba(P.bone, 0.65);
      ctx.beginPath();
      ctx.moveTo(-19, fy + 1.1);
      ctx.lineTo(19, fy + 1.1);
      ctx.stroke();
    }

    // Calligraphic legal heading on top fold ("Last Will · 1982")
    ctx.strokeStyle = S.rgba(P.soot, 0.72);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-13, -19);
    ctx.lineTo(13, -19);
    ctx.lineWidth = 0.95;
    ctx.moveTo(-10, -14.5);
    ctx.lineTo(10, -14.5);
    ctx.stroke();

    // Red-plum legal ribbon band tied horizontally across the middle
    ctx.fillStyle = P.plum;
    ctx.fillRect(-20, -1.8, 40, 3.8);
    ctx.fillStyle = S.rgba(P.rust, 0.7);
    ctx.fillRect(-20, -1.8, 40, 1.3);

    // Round crimson-rust wax seal stamped over the ribbon
    const sealPts = paint.ellipsePoints(2, 0.5, 6.8, 6.5, 14);
    paint.paintShape(ctx, sealPts, {
      light: S.mixHex(P.rust, P.ember, 0.45),
      shadow: S.mixHex(P.plum, P.soot, 0.5),
      angle: -1.0,
      wobble: 0.85,
      seed: 1002,
      dabs: 8,
      dabSize: 2.5,
      stroke: S.rgba(P.soot, 0.75),
      strokeWidth: 0.9,
    });
    ctx.strokeStyle = S.rgba(P.dawn, 0.55);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(2, 0.5, 4.1, 0, Math.PI * 2);
    ctx.stroke();

    rimStroke(ctx, [[-19, 24], [-19, -25], [18, -25]], P.dawn, 1.25, 0.68);
  }

  // 11. Upstairs Bathroom — Hairbrush (Grey hairs in it, a small note beside it)
  function paintHairbrush(ctx) {
    paint.softShadow(ctx, 1, 6, 31, 17, 0.55, P.soot);

    // Small folded note beside/under the brush
    ctx.save();
    ctx.translate(-12, 9);
    ctx.rotate(0.18);
    const notePts = paint.roundedRectPoints(-13, -9, 26, 18, 1.5, 3);
    paint.paintShape(ctx, notePts, {
      light: P.bone,
      shadow: P.linen,
      angle: -0.8,
      wobble: 0.7,
      seed: 1101,
      dabs: 10,
      dabSize: 3.5,
      stroke: S.rgba(P.walnut, 0.58),
      strokeWidth: 0.9,
    });
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.85);
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, -3);
    ctx.bezierCurveTo(-4, -4.2, 2, -2, 8, -3.2);
    ctx.moveTo(-9, 2.5);
    ctx.lineTo(5, 2.2);
    ctx.stroke();
    ctx.restore();

    // Silver-and-walnut oval hairbrush angled across
    ctx.save();
    ctx.rotate(-0.18);

    // Sculpted handle on left
    const handlePts = [
      [-29, -2.2],
      [-8, -3.2],
      [-8, 3.2],
      [-29, 2.2],
      [-31, 0],
    ];
    paint.paintShape(ctx, handlePts, {
      light: S.mixHex(P.bone, P.linen, 0.5),
      shadow: P.walnut,
      angle: -1.1,
      wobble: 0.55,
      seed: 1102,
      dabs: 10,
      dabSize: 3,
      stroke: S.rgba(P.soot, 0.75),
      strokeWidth: 1,
    });

    // Oval brush head (silver-framed walnut back)
    const headPts = paint.ellipsePoints(9, 0, 19, 12.5, 20);
    paint.paintShape(ctx, headPts, {
      light: S.mixHex(P.bone, P.taupe, 0.35),
      shadow: P.walnut,
      angle: -1.0,
      wobble: 0.65,
      seed: 1103,
      dabs: 16,
      dabSize: 4,
      stroke: S.rgba(P.soot, 0.78),
      strokeWidth: 1.1,
    });

    // Dark bristle cushion bed
    const padPts = paint.ellipsePoints(9, 0, 15.5, 9.5, 18);
    paint.paintShape(ctx, padPts, {
      light: P.walnut,
      shadow: P.soot,
      angle: 0.8,
      wobble: 0.4,
      seed: 1104,
      dabs: 10,
      dabSize: 3.5,
      stroke: S.rgba(P.linen, 0.45),
      strokeWidth: 0.8,
    });

    // Bristle tufts
    ctx.fillStyle = P.linen;
    for (let bx = -2; bx <= 20; bx += 4.4) {
      for (let by = -5; by <= 5; by += 3.4) {
        if (((bx - 9) * (bx - 9)) / 210 + (by * by) / 75 <= 1) {
          ctx.beginPath();
          ctx.arc(bx, by, 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Wispy grey/silver hairs caught in the bristles
    ctx.strokeStyle = S.rgba(P.bone, 0.82);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-3, -3);
    ctx.bezierCurveTo(4, -8, 12, 5, 23, -2);
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(8, -4, 15, 7, 25, 3);
    ctx.moveTo(3, -6);
    ctx.bezierCurveTo(10, 2, 16, -5, 22, 5);
    ctx.stroke();

    rimStroke(ctx, [[-29, -2], [-9, -3], [2, -11.5], [18, -10.5]], P.dawn, 1.3, 0.75);
    ctx.restore();
  }

  // 12. Attic — Hand-Drawn Map (Pencil rooms crossed out)
  function paintHandDrawnMap(ctx) {
    ctx.rotate(0.04);
    paint.softShadow(ctx, 2, 6, 31, 22, 0.55, P.soot);

    const mapPts = paint.roundedRectPoints(-28, -20, 56, 40, 2, 4);
    paint.paintShape(ctx, mapPts, {
      light: P.bone,
      shadow: S.mixHex(P.linen, P.oak, 0.35),
      angle: -0.85,
      wobble: 1.1,
      seed: 1201,
      dabs: 22,
      dabSize: 5,
      stroke: S.rgba(P.walnut, 0.62),
      strokeWidth: 1.05,
    });

    // Fold creases (quarter-folded sheet)
    ctx.strokeStyle = S.rgba(P.walnut, 0.32);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(0, 19);
    ctx.moveTo(-27, 0);
    ctx.lineTo(27, 0);
    ctx.stroke();

    // Hand-drawn pencil room boxes (6 rooms in 3×2 grid)
    ctx.strokeStyle = S.rgba(P.umber, 0.72);
    ctx.lineWidth = 1.05;
    ctx.strokeRect(-23, -15, 46, 30);
    ctx.beginPath();
    ctx.moveTo(-8, -15);
    ctx.lineTo(-8, 15);
    ctx.moveTo(8, -15);
    ctx.lineTo(8, 15);
    ctx.moveTo(-23, 0);
    ctx.lineTo(23, 0);
    ctx.stroke();

    // Cross out 5 of the 6 rooms with bold red-rust/graphite X's;
    // leave top-right room (Tommy's room) uncrossed and circled!
    const crossedRooms = [
      [-15.5, -7.5],
      [0, -7.5],
      [-15.5, 7.5],
      [0, 7.5],
      [15.5, 7.5],
    ];
    ctx.strokeStyle = S.rgba(P.rust, 0.85);
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (const [rx, ry] of crossedRooms) {
      ctx.beginPath();
      ctx.moveTo(rx - 4.5, ry - 4.2);
      ctx.lineTo(rx + 4.5, ry + 4.2);
      ctx.moveTo(rx + 4.5, ry - 4.2);
      ctx.lineTo(rx - 4.5, ry + 4.2);
      ctx.stroke();
    }

    // Circle Tommy's room (top-right cell at 15.5, -7.5) in blue-black & rust ink
    ctx.strokeStyle = S.rgba(INK_BLUE, 0.9);
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(15.5, -7.5, 5.5, 4.8, -0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = P.amber;
    ctx.beginPath();
    ctx.arc(15.5, -7.5, 1.6, 0, Math.PI * 2);
    ctx.fill();

    rimStroke(ctx, [[-27, 18], [-27, -19], [26, -19]], P.dawn, 1.25, 0.68);
  }

  const PAINTERS = {
    postcard: paintPostcard,
    'tin-whistle': paintTinWhistle,
    cassette: paintCassette,
    'shopping-list': paintShoppingList,
    'cracker-crown': paintCrackerCrown,
    'plaster-tin': paintPlasterTin,
    'key-on-ribbon': paintKeyOnRibbon,
    'key-ribbon': paintKeyOnRibbon,
    'thin-letter': paintThinLetter,
    'second-drawing': paintSecondDrawing,
    'folded-will': paintFoldedWill,
    will: paintFoldedWill,
    hairbrush: paintHairbrush,
    'hand-drawn-map': paintHandDrawnMap,
  };

  // Populate S.lore.DRAW_FNS
  for (const id of Object.keys(PAINTERS)) {
    const painter = PAINTERS[id];
    S.lore.DRAW_FNS[id] = function (ctx, x, y) {
      drawBaked(ctx, id, painter, x, y);
    };
  }

  // Soft 4-point sparkle with a warm core from the palette, drawn without blur
  function drawGlint(ctx, x, y, size) {
    const r = (size == null ? 7 : size) * 1.38;
    ctx.save();
    ctx.translate(x, y);

    // Outer warm halo diamond (no blur filter, pure geometry)
    ctx.fillStyle = S.rgba(P.amber, 0.22);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.6);
    ctx.quadraticCurveTo(r * 0.26, -r * 0.26, r * 1.6, 0);
    ctx.quadraticCurveTo(r * 0.26, r * 0.26, 0, r * 1.6);
    ctx.quadraticCurveTo(-r * 0.26, r * 0.26, -r * 1.6, 0);
    ctx.quadraticCurveTo(-r * 0.26, -r * 0.26, 0, -r * 1.6);
    ctx.closePath();
    ctx.fill();

    // Diagonal minor rays
    const d = r * 0.68;
    ctx.strokeStyle = S.rgba(P.dawn, 0.78);
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-d, -d);
    ctx.lineTo(d, d);
    ctx.moveTo(d, -d);
    ctx.lineTo(-d, d);
    ctx.stroke();

    // Primary 4-point sparkle star in P.dawn
    ctx.fillStyle = P.dawn;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r * 1.25, 0);
    ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r * 1.25);
    ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r * 1.25, 0);
    ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r * 1.25);
    ctx.closePath();
    ctx.fill();

    // Warm palette core (P.bone — brightest allowed tone, never #FFFFFF)
    ctx.fillStyle = P.bone;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.8, r * 0.28), 0, Math.PI * 2);
    ctx.fill();

    // Tiny companion sparkle beside main glint
    const sx = -r * 0.85;
    const sy = r * 0.55;
    const sr = r * 0.36;
    ctx.fillStyle = S.rgba(P.dawn, 0.85);
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr);
    ctx.lineTo(sx + sr * 0.25, sy - sr * 0.25);
    ctx.lineTo(sx + sr, sy);
    ctx.lineTo(sx + sr * 0.25, sy + sr * 0.25);
    ctx.lineTo(sx, sy + sr);
    ctx.lineTo(sx - sr * 0.25, sy + sr * 0.25);
    ctx.lineTo(sx - sr, sy);
    ctx.lineTo(sx - sr * 0.25, sy - sr * 0.25);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Paper flip animation as the collected item arcs toward the HUD top-left
  function drawFlip(ctx, x, y, progress, id) {
    const p = S.clamp(progress == null ? 0.5 : progress, 0, 1);
    const alpha = 1 - p * p * 0.82;
    const scale = (1 - p * 0.32) * 1.38;
    const spin = p * Math.PI * 2.6;
    const flipCos = Math.cos(p * Math.PI * 3.2);
    const frontSide = flipCos >= 0;
    const squeezeX = Math.max(0.22, Math.abs(flipCos));
    const curl = Math.sin(p * Math.PI * 3.2) * 3.5;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin * 0.35 - 0.25);
    ctx.scale(scale * squeezeX, scale);
    ctx.globalAlpha = alpha;

    // Soft cast shadow beneath tumbling paper
    ctx.fillStyle = S.rgba(P.soot, 0.28);
    ctx.beginPath();
    ctx.ellipse(2, 6, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Curved turning page polygon
    ctx.fillStyle = frontSide ? P.bone : P.linen;
    ctx.strokeStyle = S.rgba(P.walnut, 0.72);
    ctx.lineWidth = 1.2 / squeezeX;
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.quadraticCurveTo(0, -10 - curl, 14, -9);
    ctx.lineTo(13, 10);
    ctx.quadraticCurveTo(0, 10 + curl, -13, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (frontSide) {
      // Handwritten blue-black ink lines on the front face
      ctx.strokeStyle = S.rgba(INK_BLUE, 0.78);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.lineTo(8, -4 - curl * 0.3);
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, -curl * 0.2);
      ctx.moveTo(-9, 4);
      ctx.lineTo(5, 4);
      ctx.stroke();
    } else {
      // Back fold & aged wax/ribbon mark
      ctx.strokeStyle = S.rgba(P.walnut, 0.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.fillStyle = S.rgba(P.rust, 0.65);
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm rim catch-light along leading turning edge
    ctx.strokeStyle = S.rgba(P.dawn, 0.75);
    ctx.lineWidth = 1.2 / squeezeX;
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.quadraticCurveTo(0, -10 - curl, 14, -9);
    ctx.stroke();

    ctx.restore();
  }

  S.lore.drawGlint = drawGlint;
  S.lore.drawFlip = drawFlip;
  S.lore.drawItem = function (ctx, id, x, y) {
    const fn = S.lore.DRAW_FNS[id] || S.lore.DRAW_FNS.postcard;
    fn(ctx, x, y);
  };
})();
