/*
 * Spyder — painted art for the three endings, the scrapbook's 13th page,
 * and the credits backdrop (Prompt 22 [ART]).
 *
 * Exports on `window.Spyder.endingArt`:
 *   clean1, clean2, clean3, clean4A, clean4B,
 *   helper1, helper2, helper3, helper4,
 *   live1, live2, live1Hooded, live2Hooded, live3, live4,
 *   scrapbookPortrait, scrapbookDrawing,
 *   creditsBackdrop
 *
 * Follows Prompt 18's approved painterly method (`game/cutscenes/scenes.js`):
 *   - Every 900x500 panel is painted once into an offscreen cache canvas;
 *     per-frame calls blit the cache and add only lightweight glow/motes/
 *     glints (zero per-frame blur).
 *   - Large flat shapes pass `innerShadow: 0, rim: 0`; lit edges are drawn
 *     as hand-wobbled lines.
 *   - Palette only (`S.palette`), saturation carried by light.
 *   - Face rule: strictly hidden in clean1..clean4B and helper1; revealed
 *     for the first time in helper2 and shown from there on with hood down
 *     and the same chibi proportions as `S.Hero`.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const {
    paintShape,
    wobblyPath,
    rectPoints,
    roundedRectPoints,
    ellipsePoints,
    softShadow,
    stain,
  } = S.paint;

  // Agatha's blue-black fountain-pen ink (matches scenes.js & lore-art.js).
  const INK_BLUE = '#2E2059';
  const INK_DARK = P.soot;

  // Derived sky, glass, hair & gear shades mixed strictly from `S.palette`.
  const DAWN_SKY_TOP = S.mixHex(P.sky, P.moon, 0.35);
  const DAWN_SKY_MID = S.mixHex(P.sky, P.dawn, 0.42);
  const DARK_GLASS = S.shadeHex(S.mixHex(P.sky, P.soot, 0.65), -0.2);
  const SPRING_SKY = S.mixHex(P.sky, P.bone, 0.28);
  const HAIR_BASE = S.mixHex(P.walnut, P.umber, 0.3);
  const HAIR_LIT = S.mixHex(P.oak, P.walnut, 0.45);
  const HAIR_GREY = S.mixHex(P.linen, P.taupe, 0.32);
  const GEAR_DARK = S.shadeHex(P.gear, -0.32);

  // ── Shared Painterly Utilities ────────────────────────────────────────

  function fontsReady() {
    if (!document.fonts || typeof document.fonts.check !== 'function') return true;
    return (
      document.fonts.check('700 28px "Caveat"') &&
      document.fonts.check('14px "Special Elite"')
    );
  }

  /*
   * Bake a 900x500 panel once into an offscreen canvas. Panels that render
   * Caveat / Special Elite lettering re-bake once if first called before
   * web fonts finish loading.
   */
  function makeCachedPanel({ hasText = false, paintOnce, animate }) {
    let cache = null;
    let cachedW = 0;
    let cachedH = 0;
    let bakedWithFonts = false;

    function ensureCache(w, h) {
      const ready = !hasText || fontsReady();
      if (cache && cachedW === w && cachedH === h && (bakedWithFonts || !ready)) {
        return cache;
      }
      cache = S.makeCanvas(w, h);
      cachedW = w;
      cachedH = h;
      bakedWithFonts = ready;
      const g = cache.getContext('2d');
      paintOnce(g, { w, h });
      return cache;
    }

    return function drawPanel(g, t = 0, size = { w: 900, h: 500 }) {
      const w = size?.w || 900;
      const h = size?.h || 500;
      const baked = ensureCache(w, h);
      g.drawImage(baked, 0, 0, w, h);
      if (animate) animate(g, t, { w, h });
    };
  }

  function wobblyStroke(g, pts, color, width, seed, wobble = 0.85, closed = false) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    wobblyPath(g, pts, { wobble, seed, closed });
    g.stroke();
    g.restore();
  }

  function paintBackdropSlab(g, w, h, topCol, botCol, seed, dabs = 80, angle = 0) {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, topCol);
    grad.addColorStop(1, botCol);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    const rng = S.createRng(seed);
    for (let i = 0; i < dabs; i++) {
      const x = rng.next() * w;
      const y = rng.next() * h;
      const t = y / h;
      const base = S.mixHex(topCol, botCol, t);
      g.fillStyle = S.shade(base, rng.range(-0.14, 0.14), rng.range(0.08, 0.22));
      g.beginPath();
      g.ellipse(
        x,
        y,
        rng.range(24, 72),
        rng.range(6, 18),
        angle + rng.range(-0.22, 0.22),
        0,
        Math.PI * 2
      );
      g.fill();
    }
  }

  function lightPool(g, cx, cy, rx, ry, color, alpha) {
    g.save();
    g.translate(cx, cy);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, S.rgba(color, alpha));
    grad.addColorStop(0.55, S.rgba(color, alpha * 0.4));
    grad.addColorStop(1, S.rgba(color, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawMotes(g, t, count, box, color, seed) {
    const rng = S.createRng(seed);
    g.save();
    for (let i = 0; i < count; i++) {
      const bx = box.x + rng.next() * box.w;
      const by = box.y + rng.next() * box.h;
      const r = rng.range(1.3, 3.1);
      const phase = rng.range(0, Math.PI * 2);
      const speed = rng.range(0.4, 0.9);
      const x = bx + Math.sin(t * speed + phase) * 10;
      const y = by - ((t * speed * 7 + phase * 10) % box.h);
      const yy = y < box.y ? y + box.h : y;
      const a = 0.24 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.4 + phase));
      g.fillStyle = S.rgba(color, a);
      g.beginPath();
      g.arc(x, yy, r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  // Organic scalloped foliage mass (replaces geometric ovals for trees & hedges).
  function drawFoliageCluster(g, {
    cx,
    cy,
    rx,
    ry,
    color = P.moss,
    lightDir = { x: -0.35, y: -0.9 },
    rimColor = P.dawn,
    seed = 301,
  }) {
    const rng = S.createRng(seed);
    const p1 = (seed * 0.73) % (Math.PI * 2);
    const p2 = (seed * 1.41) % (Math.PI * 2);
    const p3 = (seed * 2.17) % (Math.PI * 2);
    const lobes = 44;
    const pts = [];
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const bump = 0.92
        + 0.085 * Math.sin(a * 5 + p1)
        + 0.05 * Math.cos(a * 8 + p2)
        + 0.025 * Math.sin(a * 11 + p3);
      pts.push([cx + Math.cos(a) * rx * bump, cy + Math.sin(a) * ry * bump]);
    }
    paintShape(g, pts, {
      color,
      lightDir,
      light: 0.24,
      shadow: 0.36,
      strokes: 7,
      innerShadow: 0,
      rim: 0,
      wobble: 1.0,
      seed,
    });

    // Layered painterly leaf dabs: shadow pocket below, warm sunlit crown tufts above.
    const tuftCount = Math.max(10, Math.round((rx * ry) / 720));
    for (let i = 0; i < tuftCount; i++) {
      const a = rng.range(0, Math.PI * 2);
      const dist = Math.sqrt(rng.next()) * 0.78;
      const tx = cx + Math.cos(a) * rx * dist;
      const ty = cy + Math.sin(a) * ry * dist;
      const litDot = (Math.cos(a) * lightDir.x + Math.sin(a) * lightDir.y);
      const dabCol = litDot > 0.2
        ? S.mixHex(color, rimColor, 0.3)
        : litDot < -0.25
          ? S.shadeHex(color, -0.3)
          : S.shadeHex(color, rng.range(-0.14, 0.14));
      g.fillStyle = S.rgba(dabCol, rng.range(0.32, 0.62));
      g.beginPath();
      g.ellipse(tx, ty, rng.range(8, 22), rng.range(6, 15), rng.range(-0.8, 0.8), 0, Math.PI * 2);
      g.fill();
    }
  }

  // Graceful curved botanical leaf with vein (for close-up spring foliage).
  function drawCurvedLeaf(g, { x, y, len = 34, wid = 14, angle = 0, color = P.moss, veinCol = P.dawn }) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-len * 0.5, 0);
    g.quadraticCurveTo(-len * 0.08, -wid, len * 0.5, 0);
    g.quadraticCurveTo(len * 0.04, wid * 0.92, -len * 0.5, 0);
    g.closePath();
    g.fill();
    // Lit upper half & delicate central vein.
    g.fillStyle = S.rgba(veinCol, 0.16);
    g.beginPath();
    g.moveTo(-len * 0.45, 0);
    g.quadraticCurveTo(-len * 0.06, -wid * 0.85, len * 0.45, 0);
    g.closePath();
    g.fill();
    g.strokeStyle = S.rgba(veinCol, 0.34);
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(-len * 0.44, 0);
    g.quadraticCurveTo(0, -wid * 0.12, len * 0.42, 0);
    g.stroke();
    g.restore();
  }

  // Soft wispy painterly clouds built from clustered feathered puffs (never flat ellipses).
  function drawCloudBank(g, cx, cy, span, height, topCol, underCol, seed) {
    const rng = S.createRng(seed);
    const puffs = 9;
    for (let i = 0; i < puffs; i++) {
      const u = (i / (puffs - 1)) * 2 - 1;
      const px = cx + u * span * 0.52 + rng.range(-12, 12);
      const py = cy + Math.abs(u) * height * 0.35 + rng.range(-5, 5);
      const rx = span * (0.24 - Math.abs(u) * 0.08) * rng.range(0.85, 1.2);
      const ry = height * (0.58 - Math.abs(u) * 0.22) * rng.range(0.85, 1.2);
      lightPool(g, px, py - ry * 0.15, rx, ry, topCol, 0.22);
      lightPool(g, px + 4, py + ry * 0.32, rx * 0.9, ry * 0.55, underCol, 0.2);
    }
  }

  // Matches scenes.js cuff-and-glove style for close-ups where face is hidden.
  function drawCuffAndGlove(g, {
    x,
    y,
    angle = 0,
    scale = 1,
    flip = 1,
    seed = 77,
    grip = false,
  }) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(flip * scale, scale);

    softShadow(g, 4, 8, 52, 24, 0.45);
    paintShape(g, roundedRectPoints(-108, -28, 92, 56, 12), {
      color: P.jumpsuit,
      lightDir: { x: 0.25, y: -0.95 },
      light: 0.22,
      shadow: 0.36,
      strokes: 7,
      rim: 0.3,
      rimColor: P.dawn,
      seed,
    });
    paintShape(g, roundedRectPoints(-24, -29, 18, 58, 6), {
      color: P.jumpsuitShade,
      lightDir: { x: 0.2, y: -0.95 },
      light: 0.14,
      shadow: 0.42,
      strokes: 4,
      seed: seed + 1,
    });
    paintShape(g, roundedRectPoints(-10, -24, 52, 48, 16), {
      color: GEAR_DARK,
      lightDir: { x: 0.3, y: -0.95 },
      light: 0.24,
      shadow: 0.38,
      strokes: 5,
      rim: 0.28,
      rimColor: P.dawn,
      seed: seed + 2,
    });
    paintShape(g, roundedRectPoints(12, -33, 30, 17, 8), {
      color: S.shadeHex(GEAR_DARK, 0.06),
      lightDir: { x: 0.25, y: -0.95 },
      light: 0.25,
      shadow: 0.34,
      strokes: 3,
      seed: seed + 3,
    });
    const fingerLen = grip ? 23 : 28;
    for (let i = 0; i < 3; i++) {
      paintShape(g, roundedRectPoints(30, -16 + i * 12, fingerLen, 11, 5), {
        color: S.shadeHex(GEAR_DARK, i === 0 ? 0.04 : -0.05),
        lightDir: { x: 0.25, y: -0.95 },
        light: 0.2,
        shadow: 0.36,
        strokes: 2,
        seed: seed + 4 + i,
      });
    }
    g.restore();
  }

  // Paint a dawn amber-gold sky with soft feathery clouds.
  function paintDawnSky(g, w, horizonY, seed, warmth = 1) {
    const sky = g.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, S.mixHex(DAWN_SKY_TOP, P.plum, 0.12));
    sky.addColorStop(0.36, DAWN_SKY_MID);
    sky.addColorStop(0.7, S.mixHex(P.dawn, P.amber, 0.38 * warmth));
    sky.addColorStop(1, S.mixHex(P.amber, P.dawn, 0.62));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, horizonY + 12);

    const rng = S.createRng(seed);
    for (let i = 0; i < 72; i++) {
      const sx = rng.next() * w;
      const sy = rng.next() * horizonY;
      const t = sy / horizonY;
      const col = t < 0.45
        ? S.mixHex(DAWN_SKY_TOP, P.dawn, t / 0.45)
        : S.mixHex(P.dawn, P.amber, (t - 0.45) / 0.55);
      g.fillStyle = S.shade(col, rng.range(-0.08, 0.14), rng.range(0.06, 0.18));
      g.beginPath();
      g.ellipse(sx, sy, rng.range(34, 96), rng.range(5, 13), rng.range(-0.06, 0.06), 0, Math.PI * 2);
      g.fill();
    }
    drawCloudBank(g, 178, 82, 230, 36, P.bone, P.amber, seed + 11);
    drawCloudBank(g, 710, 96, 250, 38, P.bone, P.dawn, seed + 23);
    drawCloudBank(g, 430, 56, 190, 28, P.bone, P.amber, seed + 37);
  }

  // Paint a fresh spring morning green-gold sky.
  function paintSpringSky(g, w, horizonY, seed) {
    const sky = g.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, SPRING_SKY);
    sky.addColorStop(0.55, S.mixHex(P.sky, P.dawn, 0.48));
    sky.addColorStop(1, S.mixHex(P.dawn, P.moss, 0.18));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, horizonY + 12);

    const rng = S.createRng(seed);
    for (let i = 0; i < 55; i++) {
      const sx = rng.next() * w;
      const sy = rng.next() * horizonY;
      const col = sy < horizonY * 0.5 ? P.bone : P.dawn;
      g.fillStyle = S.rgba(col, rng.range(0.06, 0.16));
      g.beginPath();
      g.ellipse(sx, sy, rng.range(30, 88), rng.range(5, 13), rng.range(-0.06, 0.06), 0, Math.PI * 2);
      g.fill();
    }
    drawCloudBank(g, 240, 62, 210, 32, P.bone, P.dawn, seed + 17);
    drawCloudBank(g, 690, 74, 220, 32, P.bone, P.dawn, seed + 29);
  }

  // ── Shared Story Props ────────────────────────────────────────────────

  /*
   * Antique brass skeleton key on its faded crimson ribbon and estate tag,
   * matching lore-art.js `paintKeyOnRibbon` and Prologue panel 2.
   */
  function drawKeyOnRibbon(g, { x, y, angle = 0, scale = 1, seed = 2101, inLock = false }) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale, scale);

    const ribCol = S.mixHex(P.rust, P.plum, 0.28);
    g.save();
    g.strokeStyle = S.rgba(P.soot, 0.35);
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-48, 8);
    g.bezierCurveTo(-92, 46, -64, 114, -98, 152);
    g.stroke();

    g.strokeStyle = ribCol;
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(-48, 4);
    g.bezierCurveTo(-94, 42, -66, 110, -100, 148);
    g.stroke();
    g.strokeStyle = S.shadeHex(ribCol, 0.18);
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-50, 6);
    g.bezierCurveTo(-92, 42, -68, 108, -100, 144);
    g.stroke();

    g.strokeStyle = S.shadeHex(ribCol, -0.14);
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-46, 6);
    g.bezierCurveTo(-60, 56, -24, 92, -38, 128);
    g.stroke();

    paintShape(g, roundedRectPoints(-58, -6, 18, 16, 6), {
      color: ribCol,
      lightDir: { x: 0.3, y: -0.9 },
      light: 0.22,
      shadow: 0.35,
      strokes: 3,
      seed: seed + 1,
    });

    // Small cream estate key tag hanging on the ribbon.
    g.save();
    g.translate(-78, 84);
    g.rotate(0.22);
    softShadow(g, 3, 6, 30, 14, 0.35);
    paintShape(g, roundedRectPoints(-31, -13, 62, 26, 4), {
      color: P.linen,
      lightDir: { x: -0.3, y: -0.9 },
      light: 0.16,
      shadow: 0.26,
      strokes: 4,
      innerShadow: 0,
      rim: 0,
      seed: seed + 2,
    });
    wobblyStroke(g, [[-30, -12], [30, -12], [30, 12], [-30, 12]], S.rgba(P.walnut, 0.45), 1.2, seed + 3, 0.4, true);
    g.fillStyle = P.brass;
    g.beginPath();
    g.arc(-21, 0, 3.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = INK_DARK;
    g.font = '10px "Special Elite", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('NO. 17', 4, 1);
    g.restore();
    g.restore();

    const shaftLen = inLock ? 54 : 112;
    paintShape(g, roundedRectPoints(-26, -6.5, shaftLen, 13, 4), {
      color: P.brass,
      lightDir: { x: -0.2, y: -0.95 },
      light: 0.34,
      shadow: 0.42,
      strokes: 5,
      rim: 0.38,
      rimColor: P.dawn,
      seed: seed + 4,
    });
    if (!inLock) {
      paintShape(g, rectPoints(52, 6, 26, 22), {
        color: P.brass,
        lightDir: { x: -0.2, y: -0.95 },
        light: 0.28,
        shadow: 0.45,
        strokes: 4,
        seed: seed + 5,
      });
      g.fillStyle = P.umber;
      g.fillRect(59, 13, 5, 15);
      g.fillRect(68, 6, 4, 10);
    }

    paintShape(g, ellipsePoints(-50, 0, 30, 24, 24), {
      color: P.brass,
      lightDir: { x: -0.3, y: -0.95 },
      light: 0.36,
      shadow: 0.4,
      strokes: 6,
      rim: 0.45,
      rimColor: P.dawn,
      seed: seed + 6,
    });
    g.fillStyle = S.rgba(P.soot, 0.65);
    g.beginPath();
    g.ellipse(-50, 0, 12, 9.5, 0, 0, Math.PI * 2);
    g.fill();
    paintShape(g, roundedRectPoints(-24, -10, 11, 20, 4), {
      color: S.shadeHex(P.brass, 0.14),
      lightDir: { x: -0.2, y: -0.95 },
      light: 0.35,
      shadow: 0.35,
      strokes: 3,
      seed: seed + 7,
    });
    g.restore();
  }

  /*
   * Postcard from A., matching lore-art.js `paintPostcard`.
   * Exact handwritten message: "Welcome home, Tommy."
   */
  function drawPostcardProp(g, {
    x,
    y,
    w = 420,
    h = 266,
    rot = 0,
    seed = 2301,
    mini = false,
  }) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);

    softShadow(g, 8, 13, w * 0.53, h * 0.53, 0.56);
    paintShape(g, roundedRectPoints(-w / 2, -h / 2, w, h, 4), {
      color: P.bone,
      lightDir: { x: -0.35, y: -0.9 },
      light: 0.14,
      shadow: 0.22,
      strokes: mini ? 5 : 10,
      innerShadow: 0,
      rim: 0,
      seed,
    });
    wobblyStroke(
      g,
      [[-w / 2 + 2, h / 2 - 2], [-w / 2 + 2, -h / 2 + 2], [w / 2 - 2, -h / 2 + 2]],
      S.rgba(P.dawn, 0.65),
      mini ? 1.2 : 2,
      seed + 1,
      0.6
    );
    wobblyStroke(
      g,
      [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
      S.rgba(P.walnut, 0.46),
      mini ? 1 : 1.5,
      seed + 2,
      0.5,
      true
    );

    if (!mini) {
      stain(g, -w * 0.32, h * 0.28, 34, P.oak, seed + 3, 0.13);
      stain(g, w * 0.22, -h * 0.25, 28, P.oak, seed + 4, 0.11);
    }

    const divX = w * 0.08;
    wobblyStroke(
      g,
      [[divX, -h * 0.36], [divX, h * 0.4]],
      S.rgba(P.walnut, 0.35),
      mini ? 1 : 1.5,
      seed + 5,
      0.5
    );

    const sw = w * 0.14;
    const sh = h * 0.24;
    const sx = w / 2 - sw - w * 0.05;
    const sy = -h / 2 + h * 0.08;
    paintShape(g, rectPoints(sx, sy, sw, sh), {
      color: S.mixHex(P.rust, P.plum, 0.38),
      lightDir: { x: -0.3, y: -0.9 },
      light: 0.18,
      shadow: 0.3,
      strokes: 4,
      innerShadow: 0,
      rim: 0,
      seed: seed + 6,
    });
    g.strokeStyle = S.rgba(P.bone, 0.72);
    g.lineWidth = mini ? 0.9 : 1.5;
    g.setLineDash(mini ? [2, 2] : [3, 3]);
    g.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2);
    g.setLineDash([]);

    if (!mini) {
      g.fillStyle = S.rgba(P.dawn, 0.65);
      g.beginPath();
      g.moveTo(sx + sw * 0.22, sy + sh * 0.54);
      g.lineTo(sx + sw * 0.5, sy + sh * 0.26);
      g.lineTo(sx + sw * 0.78, sy + sh * 0.54);
      g.lineTo(sx + sw * 0.78, sy + sh * 0.82);
      g.lineTo(sx + sw * 0.22, sy + sh * 0.82);
      g.closePath();
      g.fill();

      const pmx = sx - 26;
      const pmy = sy + sh * 0.56;
      g.strokeStyle = S.rgba(P.soot, 0.38);
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(pmx, pmy, 24, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(pmx, pmy, 18, 0, Math.PI * 2);
      g.stroke();
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(pmx + 18, pmy + i * 7);
        g.quadraticCurveTo(pmx + 42, pmy + i * 7 - 5, pmx + 68, pmy + i * 7);
        g.stroke();
      }

      g.fillStyle = S.rgba(P.walnut, 0.58);
      g.font = '13px "Special Elite", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('POST CARD', 0, -h * 0.4);

      for (let i = 0; i < 3; i++) {
        const ly = h * 0.04 + i * 32;
        wobblyStroke(g, [[divX + 18, ly], [w / 2 - 22, ly]], S.rgba(P.walnut, 0.28), 1.2, seed + 10 + i, 0.4);
      }
      g.fillStyle = S.rgba(INK_BLUE, 0.56);
      g.font = '700 22px "Caveat", cursive';
      g.textAlign = 'left';
      g.fillText('17 Ashworth Lane', divX + 20, h * 0.04 - 10);

      g.fillStyle = INK_BLUE;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.font = '700 50px "Caveat", cursive';
      g.fillText('Welcome home,', -w / 2 + 26, -24);
      g.font = '700 54px "Caveat", cursive';
      g.fillText('Tommy.', -w / 2 + 46, 38);
    } else {
      g.strokeStyle = S.rgba(INK_BLUE, 0.65);
      g.lineWidth = 2.2;
      g.lineCap = 'round';
      for (const [x0, y0, x1] of [[-w * 0.4, -h * 0.14, 0], [-w * 0.36, h * 0.12, -w * 0.06]]) {
        g.beginPath();
        g.moveTo(x0, y0);
        g.quadraticCurveTo((x0 + x1) / 2, y0 - 3, x1, y0 + 1);
        g.stroke();
      }
    }
    g.restore();
  }

  /*
   * Spun-silk egg sac with faded crimson satin ribbon & tiny bow,
   * matching greenhouse/art.js `paintMarkedSac`.
   */
  function drawRibbonedSac(g, { x, y, rx = 20, ry = 25, angle = 0, seed = 2801 }) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);

    softShadow(g, 2, 4, rx * 0.95, ry * 0.72, 0.34);
    paintShape(g, ellipsePoints(0, 0, rx, ry, 24), {
      color: P.eggSac,
      lightDir: { x: -0.35, y: -0.9 },
      light: 0.28,
      shadow: 0.26,
      strokes: 5,
      rim: 0.34,
      rimColor: P.bone,
      seed,
    });

    const rng = S.createRng(seed + 10);
    g.save();
    g.beginPath();
    g.ellipse(0, 0, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    g.clip();
    g.strokeStyle = S.rgba(P.silk, 0.65);
    g.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const y0 = rng.range(-ry, ry);
      const y1 = rng.range(-ry, ry);
      g.beginPath();
      g.moveTo(-rx, y0);
      g.quadraticCurveTo(0, (y0 + y1) / 2 + rng.range(-5, 5), rx, y1);
      g.stroke();
    }
    g.restore();

    // Rich faded crimson ribbon & crisp bow around the sac waist.
    const ribCol = S.mixHex(P.rust, P.ember, 0.24);
    g.strokeStyle = ribCol;
    g.lineWidth = Math.max(4, rx * 0.24);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-rx + 1, 0);
    g.quadraticCurveTo(0, 5, rx - 1, 0);
    g.stroke();

    g.fillStyle = S.shadeHex(ribCol, 0.12);
    g.beginPath();
    g.ellipse(-rx * 0.32, -1, rx * 0.28, ry * 0.16, -0.3, 0, Math.PI * 2);
    g.ellipse(rx * 0.32, -1, rx * 0.28, ry * 0.16, 0.3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = S.shadeHex(ribCol, -0.2);
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-2, 3);
    g.lineTo(-rx * 0.28, ry * 0.56);
    g.moveTo(2, 3);
    g.lineTo(rx * 0.25, ry * 0.54);
    g.stroke();
    g.fillStyle = S.shadeHex(ribCol, 0.22);
    g.beginPath();
    g.arc(0, 2, Math.max(3, rx * 0.16), 0, Math.PI * 2);
    g.fill();

    // Tiny cream folded parchment tag tucked by the bow.
    g.save();
    g.translate(rx * 0.38, ry * 0.28);
    g.rotate(0.24);
    g.fillStyle = P.bone;
    g.strokeStyle = S.rgba(P.walnut, 0.55);
    g.lineWidth = 1;
    g.fillRect(-8, -5, 16, 10);
    g.strokeRect(-8, -5, 16, 10);
    g.restore();

    g.restore();
  }

  /*
   * Scottish tartan pattern painted strictly from the game's palette.
   */
  function fillTartanPlaid(g, x, y, w, h, scale = 1) {
    g.save();
    g.fillStyle = S.shadeHex(P.moss, -0.34);
    g.fillRect(x, y, w, h);

    const pitch = 38 * scale;
    g.fillStyle = S.rgba(S.shadeHex(P.rust, -0.16), 0.72);
    for (let px = x - pitch; px < x + w + pitch; px += pitch) {
      g.fillRect(px, y, 13 * scale, h);
    }
    for (let py = y - pitch; py < y + h + pitch; py += pitch) {
      g.fillRect(x, py, w, 13 * scale);
    }

    g.fillStyle = S.rgba(P.soot, 0.34);
    for (let px = x - pitch; px < x + w + pitch; px += pitch) {
      g.fillRect(px + 18 * scale, y, 6 * scale, h);
    }
    for (let py = y - pitch; py < y + h + pitch; py += pitch) {
      g.fillRect(x, py + 18 * scale, w, 6 * scale);
    }

    g.fillStyle = S.rgba(P.brass, 0.74);
    for (let px = x - pitch; px < x + w + pitch; px += pitch) {
      g.fillRect(px + 5.5 * scale, y, 2.2 * scale, h);
    }
    for (let py = y - pitch; py < y + h + pitch; py += pitch) {
      g.fillRect(x, py + 5.5 * scale, w, 2.2 * scale);
    }
    g.fillStyle = S.rgba(P.linen, 0.45);
    for (let px = x - pitch; px < x + w + pitch; px += pitch) {
      g.fillRect(px + 29 * scale, y, 1.5 * scale, h);
    }
    for (let py = y - pitch; py < y + h + pitch; py += pitch) {
      g.fillRect(x, py + 29 * scale, w, 1.5 * scale);
    }
    g.restore();
  }

  /*
   * Dented tartan shortbread biscuit tin (3/4 view for live1 & live2).
   * When `lidCrack > 0`, the brass-rimmed lid lifts to reveal warm interior &
   * three sleeping ribboned egg sacs nestled clearly inside.
   */
  function drawTartanBiscuitTin(g, {
    x,
    y,
    w = 210,
    h = 112,
    lidCrack = 0.52,
    showSacs = true,
    seed = 2901,
  }) {
    g.save();
    g.translate(x, y);

    const bodyTop = -h * 0.24;
    const bodyH = h * 0.76;
    const bodyPts = roundedRectPoints(-w / 2, bodyTop, w, bodyH, 10);

    softShadow(g, 4, bodyTop + bodyH + 6, w * 0.52, 18, 0.45);

    if (lidCrack > 0) {
      const openH = 44 * lidCrack + 16;
      paintShape(g, roundedRectPoints(-w / 2 + 5, bodyTop - openH * 0.68, w - 10, openH + 14, 8), {
        color: S.shadeHex(P.umber, -0.44),
        lightDir: { x: 0, y: -1 },
        light: 0.14,
        shadow: 0.45,
        strokes: 5,
        innerShadow: 0,
        rim: 0,
        seed: seed + 1,
      });
      lightPool(g, 0, bodyTop - 10, w * 0.44, 38, P.dawn, 0.36);
      g.fillStyle = S.rgba(P.linen, 0.3);
      g.beginPath();
      g.ellipse(0, bodyTop + 1, w * 0.44, 15, 0, 0, Math.PI * 2);
      g.fill();

      // The three ribboned egg sacs resting clearly visible under the ajar lid!
      if (showSacs) {
        const sacRx = w * 0.095;
        const sacRy = h * 0.21;
        drawRibbonedSac(g, { x: -w * 0.24, y: bodyTop - 10, rx: sacRx, ry: sacRy, angle: -0.12, seed: seed + 20 });
        drawRibbonedSac(g, { x: 2, y: bodyTop - 14, rx: sacRx * 1.05, ry: sacRy * 1.05, angle: 0.03, seed: seed + 40 });
        drawRibbonedSac(g, { x: w * 0.25, y: bodyTop - 9, rx: sacRx, ry: sacRy, angle: 0.14, seed: seed + 60 });
      }
    }

    // Tin front body clipped with tartan plaid + metallic cylindrical sheen & dents.
    g.save();
    wobblyPath(g, bodyPts, { wobble: 1.0, seed });
    g.clip();
    fillTartanPlaid(g, -w / 2 - 4, bodyTop - 4, w + 8, bodyH + 8, w / 210);
    const sheen = g.createLinearGradient(-w / 2, 0, w / 2, 0);
    sheen.addColorStop(0, S.rgba(P.soot, 0.38));
    sheen.addColorStop(0.24, S.rgba(P.dawn, 0.2));
    sheen.addColorStop(0.58, S.rgba(P.soot, 0.06));
    sheen.addColorStop(0.84, S.rgba(P.amber, 0.14));
    sheen.addColorStop(1, S.rgba(P.soot, 0.46));
    g.fillStyle = sheen;
    g.fillRect(-w / 2, bodyTop, w, bodyH);

    // Subtle painterly dent on front-left of tin.
    g.fillStyle = S.rgba(P.soot, 0.26);
    g.beginPath();
    g.ellipse(-w * 0.28, bodyTop + bodyH * 0.58, 16, 8, -0.25, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = S.rgba(P.dawn, 0.34);
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(-w * 0.28, bodyTop + bodyH * 0.56, 12, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();

    // Small vintage oval shortbread crest on front center.
    paintShape(g, ellipsePoints(0, bodyTop + bodyH * 0.52, w * 0.18, bodyH * 0.25, 18), {
      color: P.linen,
      lightDir: { x: -0.3, y: -0.9 },
      light: 0.14,
      shadow: 0.22,
      strokes: 4,
      innerShadow: 0,
      rim: 0,
      seed: seed + 5,
    });
    g.strokeStyle = P.brass;
    g.lineWidth = 1.8;
    g.beginPath();
    g.ellipse(0, bodyTop + bodyH * 0.52, w * 0.16, bodyH * 0.21, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    wobblyStroke(g, [[-w / 2 + 4, bodyTop + 1], [w / 2 - 4, bodyTop + 1]], P.brass, 4.5, seed + 6, 0.5);
    wobblyStroke(g, [[-w / 2 + 6, bodyTop], [w / 2 - 6, bodyTop]], S.rgba(P.dawn, 0.72), 1.5, seed + 7, 0.4);
    wobblyStroke(g, [[-w / 2 + 5, bodyTop + bodyH - 1], [w / 2 - 5, bodyTop + bodyH - 1]], S.shadeHex(P.brass, -0.2), 4, seed + 8, 0.5);

    // Hinged / tilted tartan lid open a crack at the top.
    g.save();
    g.translate(-w / 2 + 8, bodyTop - 6);
    g.rotate(-0.28 * lidCrack - 0.05);
    const lidPts = roundedRectPoints(-6, -24, w + 4, 24, 7);
    g.save();
    wobblyPath(g, lidPts, { wobble: 0.9, seed: seed + 9 });
    g.clip();
    fillTartanPlaid(g, -8, -26, w + 10, 28, w / 220);
    const lidSheen = g.createLinearGradient(0, -24, 0, 0);
    lidSheen.addColorStop(0, S.rgba(P.dawn, 0.36));
    lidSheen.addColorStop(0.5, S.rgba(P.amber, 0.08));
    lidSheen.addColorStop(1, S.rgba(P.soot, 0.32));
    g.fillStyle = lidSheen;
    g.fillRect(-6, -24, w + 4, 24);
    g.restore();
    wobblyStroke(g, [[-6, -24], [w - 2, -24], [w - 2, 0], [-6, 0]], P.brass, 2.8, seed + 10, 0.6, true);
    wobblyStroke(g, [[-2, -22], [w - 8, -22]], S.rgba(P.dawn, 0.7), 1.6, seed + 11, 0.5);
    g.restore();

    g.restore();
  }

  /*
   * Boy's waxy crayon drawing of The Helper on cartridge paper,
   * matching After Act 2 panels 1-2 (`scenes.js`) & `scrapbook.js`.
   */
  function drawCrayonHelperArtwork(g, cx, cy, scale = 1, seed = 3201) {
    g.save();
    g.translate(cx, cy);
    g.scale(scale, scale);

    const rng = S.createRng(seed);
    const crayonLine = (x0, y0, x1, y1, col, width = 7) => {
      g.strokeStyle = col;
      g.lineCap = 'round';
      for (let pass = 0; pass < 3; pass++) {
        g.lineWidth = width * rng.range(0.68, 1.12);
        g.globalAlpha = 0.72;
        g.beginPath();
        g.moveTo(x0 + rng.range(-2.2, 2.2), y0 + rng.range(-2.2, 2.2));
        g.quadraticCurveTo(
          (x0 + x1) / 2 + rng.range(-3.5, 3.5),
          (y0 + y1) / 2 + rng.range(-3.5, 3.5),
          x1 + rng.range(-2.2, 2.2),
          y1 + rng.range(-2.2, 2.2)
        );
        g.stroke();
      }
      g.globalAlpha = 1;
    };

    // Little crayon house on the left & green grassy baseline.
    crayonLine(-142, 86, 142, 86, P.moss, 6);
    crayonLine(-134, 14, -76, 14, P.rust, 4.5);
    crayonLine(-134, 14, -134, 82, P.rust, 4.5);
    crayonLine(-76, 14, -76, 82, P.rust, 4.5);
    crayonLine(-140, 16, -105, -24, P.rust, 5);
    crayonLine(-105, -24, -70, 16, P.rust, 5);
    crayonLine(-114, 34, -96, 34, P.amber, 10);
    crayonLine(-114, 46, -96, 46, P.amber, 10);
    // Warm yellow crayon sun in upper-left corner of the child's drawing.
    g.fillStyle = S.rgba(P.amber, 0.8);
    g.beginPath();
    g.arc(-118, -66, 13, 0, Math.PI * 2);
    g.fill();
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
      crayonLine(-118 + Math.cos(a) * 17, -66 + Math.sin(a) * 17, -118 + Math.cos(a) * 24, -66 + Math.sin(a) * 24, P.amber, 2.8);
    }

    // Bright orange Helper figure in center.
    const hx = -4;
    const hy = 6;
    for (let y = hy - 22; y <= hy + 26; y += 6) {
      crayonLine(hx - 40, y, hx - 20, y + 1, P.gear, 6);
    }
    for (let y = hy - 28; y <= hy + 34; y += 6) {
      crayonLine(hx - 24, y, hx + 24, y, P.jumpsuit, 8);
    }
    for (let a = 0; a < Math.PI * 2; a += 0.28) {
      crayonLine(hx, hy - 56, hx + Math.cos(a) * 28, hy - 56 + Math.sin(a) * 26, P.jumpsuit, 7);
    }
    // Big happy child-drawn smiling face inside the orange hood.
    g.fillStyle = P.bone;
    g.beginPath();
    g.arc(hx + 3, hy - 55, 16.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = INK_DARK;
    g.beginPath();
    g.arc(hx - 2.5, hy - 59, 2.8, 0, Math.PI * 2);
    g.arc(hx + 9, hy - 59, 2.8, 0, Math.PI * 2);
    g.fill();
    // Joyful curved U-smile!
    g.strokeStyle = P.rust;
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(hx + 3.2, hy - 53.5, 7.5, 0.2, Math.PI - 0.2);
    g.stroke();

    // Orange arms & legs.
    crayonLine(hx - 14, hy + 34, hx - 20, hy + 78, P.jumpsuit, 9);
    crayonLine(hx + 14, hy + 34, hx + 20, hy + 78, P.jumpsuit, 9);
    crayonLine(hx + 20, hy - 14, hx + 62, hy - 28, P.jumpsuit, 8);

    // Vacuum hose & nozzle puffing whoosh lines.
    crayonLine(hx - 30, hy + 18, hx + 16, hy + 28, P.gear, 4.5);
    crayonLine(hx + 16, hy + 28, hx + 64, hy - 28, P.gear, 4.5);
    crayonLine(hx + 58, hy - 28, hx + 90, hy - 40, P.gear, 7.5);
    crayonLine(hx + 98, hy - 44, hx + 128, hy - 58, P.sky, 3);
    crayonLine(hx + 100, hy - 34, hx + 132, hy - 36, P.sky, 3);
    crayonLine(hx + 98, hy - 24, hx + 124, hy - 14, P.sky, 3);

    // Little scribbled spider on right fleeing upward.
    const sx = 114;
    const sy = -6;
    crayonLine(sx, -88, sx, sy - 10, P.taupe, 2);
    g.fillStyle = P.spiderBody;
    g.beginPath();
    g.arc(sx, sy, 9.5, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 4; k++) {
      const dy = (k - 1.5) * 6;
      crayonLine(sx - 18, sy + dy - 4, sx + 18, sy + dy + 4, P.spiderBody, 2.4);
    }

    g.fillStyle = P.jumpsuitShade;
    g.font = '700 32px "Caveat", cursive';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('THE HELPER!', 2, -104);

    g.restore();
  }

  // ── Shared Architecture: Ashworth House (bookend to Prologue Panel 4) ──

  function drawAshworthHouse(g, {
    cx = 460,
    groundY = 360,
    scale = 1,
    atticLit = false,
    otherWindowsLit = false,
    lanternLit = false,
    cleanDaylight = false,
    seed = 4100,
  }) {
    g.save();
    g.translate(cx, groundY);
    g.scale(scale, scale);

    const clapboardCol = cleanDaylight
      ? S.mixHex(S.mixHex(P.taupe, P.bone, 0.24), P.moss, 0.16)
      : S.mixHex(S.mixHex(P.taupe, P.linen, 0.18), P.moss, 0.2);
    const roofCol = S.mixHex(P.soot, P.umber, 0.36);
    const trimCol = S.mixHex(P.bone, P.linen, 0.42);
    const shutterCol = S.shadeHex(S.mixHex(P.moss, P.taupe, 0.32), -0.18);
    const doorCol = S.shadeHex(P.moss, -0.28);

    // Brick chimney rising on the right roof slope.
    paintShape(g, rectPoints(124, -304, 34, 92), {
      color: S.shadeHex(P.rust, -0.24),
      lightDir: { x: -0.45, y: -0.85 },
      light: 0.2,
      shadow: 0.38,
      strokes: 6,
      innerShadow: 0,
      rim: 0,
      seed: seed + 1,
    });
    g.fillStyle = S.shadeHex(P.rust, -0.35);
    g.fillRect(120, -308, 42, 7);

    // Main two-story + steep attic gable body.
    const housePoly = [[-202, 0], [-202, -196], [0, -320], [202, -196], [202, 0]];
    paintShape(g, housePoly, {
      color: clapboardCol,
      lightDir: { x: -0.2, y: -0.95 },
      light: 0.18,
      shadow: 0.32,
      strokes: 10,
      innerShadow: 0,
      rim: 0,
      seed: seed + 2,
    });

    g.save();
    wobblyPath(g, housePoly, { wobble: 0.8, seed: seed + 2 });
    g.clip();
    for (let y = -310; y < -4; y += 9) {
      g.strokeStyle = S.rgba(P.bone, 0.2);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-208, y + 7.2);
      g.lineTo(208, y + 7.2);
      g.stroke();
      g.strokeStyle = S.rgba(P.soot, 0.36);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(-208, y + 8.6);
      g.lineTo(208, y + 8.6);
      g.stroke();
    }
    g.restore();

    paintShape(g, [[-224, -184], [0, -326], [224, -184], [208, -176], [0, -308], [-208, -176]], {
      color: roofCol,
      lightDir: { x: 0, y: -1 },
      light: 0.18,
      shadow: 0.38,
      strokes: 7,
      innerShadow: 0,
      rim: 0,
      seed: seed + 3,
    });
    wobblyStroke(g, [[-222, -184], [0, -326], [222, -184]], S.rgba(P.dawn, 0.5), 2, seed + 4, 0.6);

    const drawShutter = (sx, sy, sw, sh, sSeed) => {
      paintShape(g, rectPoints(sx, sy, sw, sh), {
        color: shutterCol,
        lightDir: { x: 0.2, y: -0.95 },
        light: 0.16,
        shadow: 0.36,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: sSeed,
      });
      g.strokeStyle = S.rgba(P.soot, 0.42);
      g.lineWidth = 1;
      for (let ly = sy + 4; ly < sy + sh - 3; ly += 4) {
        g.beginPath();
        g.moveTo(sx + 2, ly);
        g.lineTo(sx + sw - 2, ly);
        g.stroke();
      }
    };

    const drawSashWindow = (wx, wy, ww, wh, lit, sSeed) => {
      if (lit) {
        lightPool(g, wx + ww / 2, wy + wh / 2, ww * 1.45, wh * 1.35, P.amber, 0.44);
      }
      g.fillStyle = trimCol;
      g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      if (lit) {
        const wg = g.createLinearGradient(wx, wy, wx, wy + wh);
        wg.addColorStop(0, P.dawn);
        wg.addColorStop(0.55, P.amber);
        wg.addColorStop(1, S.mixHex(P.amber, P.rust, 0.28));
        g.fillStyle = wg;
        g.fillRect(wx, wy, ww, wh);
        g.fillStyle = S.rgba(P.walnut, 0.16);
        g.fillRect(wx, wy, ww * 0.18, wh);
        g.fillRect(wx + ww * 0.82, wy, ww * 0.18, wh);
      } else {
        const dg = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
        if (cleanDaylight) {
          dg.addColorStop(0, S.mixHex(P.sky, P.bone, 0.45));
          dg.addColorStop(0.6, S.mixHex(P.sky, P.taupe, 0.32));
          dg.addColorStop(1, S.mixHex(P.sky, P.soot, 0.48));
        } else {
          dg.addColorStop(0, S.mixHex(DAWN_SKY_MID, P.soot, 0.48));
          dg.addColorStop(1, DARK_GLASS);
        }
        g.fillStyle = dg;
        g.fillRect(wx, wy, ww, wh);
        g.strokeStyle = S.rgba(cleanDaylight ? P.bone : P.dawn, cleanDaylight ? 0.55 : 0.28);
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(wx + 6, wy + wh * 0.45);
        g.lineTo(wx + ww * 0.48, wy + 6);
        g.stroke();
      }
      g.strokeStyle = S.rgba(trimCol, 0.88);
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(wx, wy + wh * 0.5);
      g.lineTo(wx + ww, wy + wh * 0.5);
      g.moveTo(wx + ww * 0.5, wy);
      g.lineTo(wx + ww * 0.5, wy + wh);
      g.stroke();
      g.fillStyle = S.shadeHex(trimCol, 0.06);
      g.fillRect(wx - 7, wy + wh + 2, ww + 14, 5);
      drawShutter(wx - 17, wy - 2, 13, wh + 4, sSeed);
      drawShutter(wx + ww + 4, wy - 2, 13, wh + 4, sSeed + 10);
    };

    // 1. TWO UPSTAIRS WINDOWS right below the gable eaves (2nd floor).
    drawSashWindow(-136, -184, 54, 52, otherWindowsLit, seed + 20);
    drawSashWindow(82, -184, 54, 52, otherWindowsLit, seed + 40);

    // 2. FRONT PORCH ROOF OVERHANG & BEADBOARD LIP.
    paintShape(g, [[-216, -112], [216, -112], [202, -132], [-202, -132]], {
      color: roofCol,
      lightDir: { x: 0, y: -1 },
      light: 0.16,
      shadow: 0.36,
      strokes: 7,
      innerShadow: 0,
      rim: 0,
      seed: seed + 60,
    });
    g.fillStyle = S.shadeHex(trimCol, -0.06);
    g.fillRect(-208, -112, 416, 7);

    if (otherWindowsLit) {
      lightPool(g, 0, -48, 220, 90, P.amber, 0.28);
    }

    paintShape(g, rectPoints(-206, -14, 412, 14), {
      color: S.mixHex(P.taupe, P.walnut, 0.38),
      lightDir: { x: 0, y: -1 },
      light: 0.18,
      shadow: 0.36,
      strokes: 6,
      innerShadow: 0,
      rim: 0,
      seed: seed + 61,
    });
    g.fillStyle = S.shadeHex(P.taupe, -0.2);
    g.fillRect(-40, 0, 80, 7);
    g.fillRect(-48, 7, 96, 7);

    // 3. GROUND-FLOOR FRONT DOOR.
    g.fillStyle = trimCol;
    g.fillRect(-28, -98, 56, 86);
    if (otherWindowsLit) {
      lightPool(g, 0, -90, 44, 28, P.amber, 0.36);
      g.fillStyle = P.dawn;
    } else {
      g.fillStyle = cleanDaylight ? S.mixHex(P.sky, P.bone, 0.4) : DARK_GLASS;
    }
    g.fillRect(-22, -94, 44, 12);
    g.strokeStyle = P.walnut;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(0, -82);
    g.lineTo(-14, -94);
    g.moveTo(0, -82);
    g.lineTo(0, -94);
    g.moveTo(0, -82);
    g.lineTo(14, -94);
    g.stroke();

    paintShape(g, rectPoints(-22, -80, 44, 68), {
      color: doorCol,
      lightDir: { x: -0.25, y: -0.9 },
      light: 0.18,
      shadow: 0.36,
      strokes: 5,
      innerShadow: 0,
      rim: 0,
      seed: seed + 62,
    });
    g.strokeStyle = S.rgba(P.soot, 0.42);
    g.lineWidth = 1.1;
    for (const [px, py, pw, ph] of [
      [-17, -74, 14, 18],
      [3, -74, 14, 18],
      [-17, -51, 14, 20],
      [3, -51, 14, 20],
    ]) {
      g.strokeRect(px, py, pw, ph);
    }
    g.fillStyle = P.brass;
    g.beginPath();
    g.ellipse(0, -81, 12, 3.2, 0, 0, Math.PI * 2);
    g.arc(16, -44, 2.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = S.shadeHex(P.gear, -0.2);
    g.fillRect(34, -56, 13, 18);

    // 4. TWO GROUND-FLOOR PORCH WINDOWS.
    drawSashWindow(-144, -90, 56, 56, otherWindowsLit, seed + 70);
    drawSashWindow(88, -90, 56, 56, otherWindowsLit, seed + 90);

    // Hanging porch lantern.
    const lx = 44;
    const ly = -90;
    if (lanternLit || otherWindowsLit) {
      lightPool(g, lx, ly + 4, 54, 48, P.amber, 0.44);
    }
    g.strokeStyle = P.soot;
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(lx, -106);
    g.lineTo(lx, ly - 6);
    g.stroke();
    g.fillStyle = (lanternLit || otherWindowsLit) ? P.dawn : S.mixHex(P.taupe, P.sky, 0.35);
    g.fillRect(lx - 5.5, ly - 5, 11, 14);
    g.strokeStyle = S.shadeHex(P.brass, -0.2);
    g.lineWidth = 1.6;
    g.strokeRect(lx - 5.5, ly - 5, 11, 14);

    // Porch swing & railing.
    g.strokeStyle = S.rgba(P.soot, 0.5);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-162, -106);
    g.lineTo(-162, -34);
    g.moveTo(-104, -106);
    g.lineTo(-104, -34);
    g.stroke();
    g.fillStyle = S.mixHex(P.oak, P.taupe, 0.35);
    g.fillRect(-168, -36, 70, 14);
    g.fillStyle = trimCol;
    g.fillRect(126, -38, 66, 4);
    for (let rx = 130; rx <= 188; rx += 8) {
      g.fillRect(rx, -34, 3, 20);
    }

    for (const px of [-192, 192]) {
      paintShape(g, rectPoints(px - 7, -106, 14, 94), {
        color: trimCol,
        lightDir: { x: px < 0 ? 0.6 : -0.6, y: -0.6 },
        light: 0.18,
        shadow: 0.34,
        strokes: 4,
        innerShadow: 0,
        rim: 0,
        seed: seed + 120 + px,
      });
      g.fillStyle = S.shadeHex(trimCol, 0.08);
      g.fillRect(px - 10, -108, 20, 5);
      g.fillRect(px - 10, -16, 20, 5);
    }

    // 5. THE ICONIC ROUND ATTIC WINDOW (clean glass, boards removed).
    const ax = 0;
    const ay = -246;
    const ar = 25;
    if (atticLit) {
      lightPool(g, ax, ay, 88, 88, P.amber, 0.52);
      lightPool(g, ax, ay, 42, 42, P.dawn, 0.56);
    }
    g.fillStyle = trimCol;
    g.beginPath();
    g.arc(ax, ay, ar + 4.5, 0, Math.PI * 2);
    g.fill();
    if (atticLit) {
      const ag = g.createRadialGradient(ax, ay - 3, 2, ax, ay, ar);
      ag.addColorStop(0, P.bone);
      ag.addColorStop(0.45, P.dawn);
      ag.addColorStop(1, P.amber);
      g.fillStyle = ag;
    } else if (cleanDaylight) {
      const ag = g.createLinearGradient(ax - ar, ay - ar, ax + ar, ay + ar);
      ag.addColorStop(0, S.mixHex(P.sky, P.bone, 0.45));
      ag.addColorStop(1, S.mixHex(P.sky, P.soot, 0.46));
      g.fillStyle = ag;
    } else {
      const ag = g.createLinearGradient(ax - ar, ay - ar, ax + ar, ay + ar);
      ag.addColorStop(0, S.mixHex(DAWN_SKY_MID, P.soot, 0.45));
      ag.addColorStop(1, DARK_GLASS);
      g.fillStyle = ag;
    }
    g.beginPath();
    g.arc(ax, ay, ar, 0, Math.PI * 2);
    g.fill();

    if (!atticLit) {
      g.strokeStyle = S.rgba(cleanDaylight ? P.bone : P.dawn, cleanDaylight ? 0.5 : 0.25);
      g.lineWidth = 2.2;
      g.beginPath();
      g.arc(ax, ay, ar * 0.65, Math.PI * 1.15, Math.PI * 1.65);
      g.stroke();
    }
    g.strokeStyle = trimCol;
    g.lineWidth = 3.2;
    g.beginPath();
    g.arc(ax, ay, ar, 0, Math.PI * 2);
    g.moveTo(ax - ar, ay);
    g.lineTo(ax + ar, ay);
    g.moveTo(ax, ay - ar);
    g.lineTo(ax, ay + ar);
    g.stroke();

    g.restore();
  }

  // ── Character Helper: Thomas Ashworth (Chibi proportions matching S.Hero) ──

  /*
   * Shared kneeling orange jumpsuit lower body (back leg tucked, front knee bent)
   * matching S.Hero's local coordinate system (`hipY = -48`, ground `y = 0`),
   * reused by both `live2` (open) and `live2Hooded`.
   */
  function drawKneelingLegs(g, {
    lightDir = { x: -0.35, y: -0.92 },
    rimColor = P.dawn,
    seed = 8230,
  }) {
    softShadow(g, -6, 6, 54, 13, 0.34);
    paintShape(g, roundedRectPoints(-48, -32, 42, 22, 10), {
      color: P.jumpsuitShade,
      lightDir,
      light: 0.16,
      shadow: 0.38,
      strokes: 5,
      innerShadow: 0,
      rim: 0,
      seed: seed + 3,
    });
    paintShape(g, roundedRectPoints(-56, -21, 21, 17, 6), {
      color: GEAR_DARK,
      lightDir,
      light: 0.2,
      shadow: 0.36,
      strokes: 3,
      seed: seed + 4,
    });
    paintShape(g, roundedRectPoints(-14, -46, 42, 23, 10), {
      color: P.jumpsuit,
      lightDir,
      light: 0.22,
      shadow: 0.32,
      strokes: 5,
      rim: 0.24,
      rimColor,
      seed: seed + 5,
    });
    paintShape(g, roundedRectPoints(11, -38, 19, 34, 8), {
      color: P.jumpsuit,
      lightDir,
      light: 0.2,
      shadow: 0.34,
      strokes: 4,
      seed: seed + 6,
    });
    paintShape(g, roundedRectPoints(9, -10, 25, 12, 5), {
      color: GEAR_DARK,
      lightDir,
      light: 0.2,
      shadow: 0.38,
      strokes: 3,
      seed: seed + 7,
    });
  }

  /*
   * Paints Thomas Ashworth with his orange hood DOWN for the first time.
   * STRICT FACE RULE: Call ONLY in helper2, helper3, helper4, live1, live2,
   * and scrapbookPortrait. NEVER call in clean1..clean4B, helper1, or hooded live panels!
   */
  function drawThomasChibi(g, {
    x = 450,
    y = 420,
    scale = 1,
    facing = 1,
    headTilt = 0,
    expression = 'gentle', // 'gentle' | 'whistle' | 'fond'
    mode = 'bust', // 'bust' | 'carry' | 'kneel' | 'full'
    showRestingArms = true,
    lightDir = { x: -0.4, y: -0.9 },
    rimColor = P.dawn,
    seed = 5001,
  }) {
    g.save();
    g.translate(x, y);
    g.scale(facing * scale, scale);

    // ── Lower body (only for 'kneel' or 'full') ──
    if (mode === 'full') {
      softShadow(g, 0, 2, 26, 7, 0.35);
      paintShape(g, roundedRectPoints(-15, -48, 12, 42, 5), {
        color: P.jumpsuitShade,
        lightDir,
        light: 0.18,
        shadow: 0.35,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: seed + 1,
      });
      paintShape(g, roundedRectPoints(3, -48, 12, 42, 5), {
        color: P.jumpsuit,
        lightDir,
        light: 0.22,
        shadow: 0.34,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: seed + 2,
      });
      g.fillStyle = GEAR_DARK;
      g.fillRect(-17, -9, 16, 9);
      g.fillRect(2, -9, 17, 9);
    } else if (mode === 'kneel') {
      drawKneelingLegs(g, { lightDir, rimColor, seed });
    }

    // ── Shoulders & Upper Arms flanking the torso (warm human chibi silhouette) ──
    const torsoBottom = mode === 'bust' ? -10 : -42;
    const torsoTop = -96;
    const torsoW = mode === 'bust' ? 80 : 58;

    if (mode === 'bust' && showRestingArms) {
      // Natural rounded orange jumpsuit sleeves dropping from shoulders.
      for (const [ax, ang, col] of [
        [-45, 0.14, S.shadeHex(P.jumpsuit, -0.06)],
        [45, -0.14, P.jumpsuit],
      ]) {
        g.save();
        g.translate(ax, -84);
        g.rotate(ang);
        paintShape(g, roundedRectPoints(-15, -8, 30, 76, 14), {
          color: col,
          lightDir,
          light: 0.22,
          shadow: 0.38,
          strokes: 5,
          innerShadow: 0,
          rim: 0,
          seed: seed + 9 + Math.round(ax),
        });
        g.restore();
      }
    }

    if (mode === 'full') {
      paintShape(g, roundedRectPoints(-30, -96, 16, 46, 6), {
        color: P.gear,
        lightDir,
        light: 0.25,
        shadow: 0.4,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: seed + 8,
      });
      // Small resting sleeves on standing figure.
      for (const sx of [-31, 19]) {
        paintShape(g, roundedRectPoints(sx, -88, 12, 42, 6), {
          color: sx < 0 ? P.jumpsuitShade : P.jumpsuit,
          lightDir,
          light: 0.18,
          shadow: 0.34,
          strokes: 3,
          innerShadow: 0,
          rim: 0,
          seed: seed + 80 + sx,
        });
      }
    }

    // Main orange jumpsuit torso.
    const torsoPts = roundedRectPoints(-torsoW / 2, torsoTop, torsoW, torsoBottom - torsoTop, 20);
    paintShape(g, torsoPts, {
      color: P.jumpsuit,
      lightDir,
      light: 0.24,
      shadow: 0.36,
      strokes: 8,
      rim: 0.26,
      rimColor,
      seed: seed + 10,
    });

    // Subtle front zipper seam & charcoal harness straps (matching S.Hero).
    g.strokeStyle = S.rgba(P.jumpsuitShade, 0.55);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, torsoTop + 8);
    g.lineTo(0, torsoBottom - 4);
    g.stroke();

    const strapOff = mode === 'bust' ? 19 : 14;
    for (const sx of [-strapOff, strapOff]) {
      paintShape(g, roundedRectPoints(sx - 4.2, torsoTop + 6, 8.4, torsoBottom - torsoTop - 10, 3), {
        color: GEAR_DARK,
        lightDir,
        light: 0.2,
        shadow: 0.36,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: seed + 12 + Math.round(sx),
      });
    }
    paintShape(g, roundedRectPoints(-torsoW * 0.45, -54, torsoW * 0.9, 8.5, 3), {
      color: GEAR_DARK,
      lightDir,
      light: 0.2,
      shadow: 0.36,
      strokes: 3,
      innerShadow: 0,
      rim: 0,
      seed: seed + 15,
    });
    g.fillStyle = P.brass;
    g.fillRect(-5, -53, 10, 6.5);

    // ── Bunched Orange Hood Pushed DOWN Around Collar & Shoulders ──
    const cowlRx = mode === 'bust' ? 48 : torsoW * 0.56;
    paintShape(g, ellipsePoints(-2, -94, cowlRx, 16, 24), {
      color: P.jumpsuitShade,
      lightDir,
      light: 0.16,
      shadow: 0.4,
      strokes: 6,
      innerShadow: 0,
      rim: 0,
      seed: seed + 16,
    });
    paintShape(g, ellipsePoints(0, -92, cowlRx * 0.9, 12.5, 24), {
      color: P.jumpsuit,
      lightDir,
      light: 0.24,
      shadow: 0.34,
      strokes: 5,
      innerShadow: 0,
      rim: 0,
      seed: seed + 17,
    });
    wobblyStroke(g, [[-cowlRx * 0.65, -91], [-6, -85], [cowlRx * 0.62, -91]], S.rgba(P.jumpsuitShade, 0.68), 2.1, seed + 18, 0.55);

    // ── Hero's Goggles Pushed Down & Resting Around Neck ──
    if (mode !== 'full') {
      const gy = -81;
      g.strokeStyle = GEAR_DARK;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-22, -92);
      g.quadraticCurveTo(0, gy + 4, 22, -92);
      g.stroke();
      for (const gx of [-11, 11]) {
        paintShape(g, ellipsePoints(gx, gy, 9.2, 7.2, 16), {
          color: P.gear,
          lightDir,
          light: 0.28,
          shadow: 0.4,
          strokes: 3,
          innerShadow: 0,
          rim: 0,
          seed: seed + 20 + gx,
        });
        g.fillStyle = S.mixHex(P.sky, P.moon, 0.4);
        g.beginPath();
        g.ellipse(gx, gy, 6, 4.6, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = S.rgba(P.bone, 0.72);
        g.beginPath();
        g.arc(gx - 2, gy - 1.5, 1.7, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = P.brass;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-2, gy);
      g.lineTo(2, gy);
      g.stroke();
    }

    // ── Neck & Chibi Head (headY = -134, headR = 33, matching S.Hero!) ──
    paintShape(g, roundedRectPoints(-9, -110, 18, 18, 6), {
      color: P.skinShade,
      lightDir,
      light: 0.12,
      shadow: 0.34,
      strokes: 3,
      innerShadow: 0,
      rim: 0,
      seed: seed + 25,
    });

    g.save();
    g.translate(0, -134);
    g.rotate(headTilt);

    // Smooth rounded back-hair volume (28-segment organic dome, zero polygonal facets).
    paintShape(g, ellipsePoints(-1, -4, 36, 34, 28), {
      color: S.shadeHex(HAIR_BASE, -0.2),
      lightDir,
      light: 0.16,
      shadow: 0.36,
      strokes: 7,
      innerShadow: 0,
      rim: 0,
      wobble: 1.0,
      seed: seed + 29,
    });

    // Chibi ears.
    for (const ex of [-31, 31]) {
      paintShape(g, ellipsePoints(ex, 4, 6.2, 8.2, 14), {
        color: P.skin,
        lightDir,
        light: 0.14,
        shadow: 0.28,
        strokes: 2,
        innerShadow: 0,
        rim: 0,
        seed: seed + 30 + ex,
      });
    }

    // Main chibi round head (r ≈ 33, exact S.Hero scale).
    paintShape(g, ellipsePoints(0, 1, 33, 31.5, 28), {
      color: P.skin,
      lightDir,
      light: 0.18,
      shadow: 0.22,
      strokes: 8,
      innerShadow: 0,
      rim: 0,
      wobble: 0.8,
      seed: seed + 32,
    });

    // Warm sunlit edge highlight + gentle chin warmth + soft cheek blush.
    g.save();
    g.beginPath();
    g.ellipse(0, 1, 32.5, 31, 0, 0, Math.PI * 2);
    g.clip();
    const jawGrad = g.createLinearGradient(0, 14, 0, 33);
    jawGrad.addColorStop(0, S.rgba(P.walnut, 0));
    jawGrad.addColorStop(1, S.rgba(P.walnut, 0.15));
    g.fillStyle = jawGrad;
    g.fillRect(-34, 14, 68, 22);
    g.fillStyle = S.rgba(P.rust, 0.12);
    g.beginPath();
    g.ellipse(-16, 9, 8.5, 5, 0, 0, Math.PI * 2);
    g.ellipse(18, 9, 8.5, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // ── Smooth Painterly Chestnut Hair Crown + Soft Feathered Grey Temples ──
    // Built with 24 smooth arc points across the upper crown so it curves organically!
    const crownPts = [];
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI * 1.06 + (i / 18) * Math.PI * 0.88;
      crownPts.push([Math.cos(a) * 35.5, -3 + Math.sin(a) * 34.5]);
    }
    // Organic swept side-part bangs across the forehead.
    crownPts.push(
      [31, -6],
      [25, -14],
      [14, -20],
      [4, -18],
      [-5, -22],
      [-15, -17],
      [-25, -11],
      [-31, -4]
    );
    paintShape(g, crownPts, {
      color: HAIR_BASE,
      lightDir,
      light: 0.24,
      shadow: 0.34,
      strokes: 8,
      innerShadow: 0,
      rim: 0,
      wobble: 0.9,
      seed: seed + 34,
    });
    // Soft sunlit chestnut hair highlight locks along the crown.
    g.strokeStyle = S.rgba(HAIR_LIT, 0.58);
    g.lineWidth = 3.6;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(-2, -6, 26, Math.PI * 1.18, Math.PI * 1.78);
    g.stroke();
    g.strokeStyle = S.rgba(rimColor, 0.34);
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, -4, 33, lightDir.x > 0 ? Math.PI * 1.48 : Math.PI * 1.12, lightDir.x > 0 ? Math.PI * 1.9 : Math.PI * 1.56);
    g.stroke();

    // Soft feathered SILVER-GREY TEMPLES blending organically into the chestnut hair!
    for (const [tx, dir] of [[-29, -1], [29, 1]]) {
      g.save();
      g.strokeStyle = HAIR_GREY;
      g.lineCap = 'round';
      for (const [ox, y0, y1, lw] of [
        [dir * 2.2, -13, 3.5, 4.2],
        [dir * 0.2, -11, 2.5, 3.4],
        [-dir * 1.4, -12, -2, 2.6],
      ]) {
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(tx + ox, y0);
        g.quadraticCurveTo(tx + ox + dir * 2.2, (y0 + y1) * 0.5, tx + ox * 0.6, y1);
        g.stroke();
      }
      g.strokeStyle = S.rgba(P.bone, 0.72);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(tx + dir * 1.8, -10);
      g.quadraticCurveTo(tx + dir * 3.1, -3, tx + dir * 1.2, 3);
      g.stroke();
      g.restore();
    }

    // ── Gentle, Tired, Kind Face (painterly chibi style) ──
    if (mode !== 'full') {
      const lookX = expression === 'whistle' ? 4.2 : 2.2;
      const isWhistle = expression === 'whistle';

      // Soft tired under-eye crescents (gentle weariness of ~40).
      g.strokeStyle = S.rgba(P.plum, 0.22);
      g.lineWidth = 1.5;
      g.lineCap = 'round';
      for (const ex of [-11 + lookX, 11 + lookX]) {
        g.beginPath();
        g.arc(ex, 1.5, 6.8, 0.35, Math.PI - 0.35);
        g.stroke();
      }

      // Warm dark chibi eyes (gently half-lidded & wistful during the whistle!).
      for (const ex of [-11 + lookX, 11 + lookX]) {
        const ey = -1.2;
        const eyeRy = isWhistle ? 4.6 : 6.2;
        g.fillStyle = P.bone;
        g.beginPath();
        g.ellipse(ex, ey, 6.1, eyeRy, 0, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = S.shadeHex(P.soot, 0.06);
        g.beginPath();
        g.ellipse(ex + (isWhistle ? 1.4 : 0.6), ey + (isWhistle ? 0.6 : 0.2), 4.6, isWhistle ? 3.8 : 5.0, 0, 0, Math.PI * 2);
        g.fill();

        // Warm amber-walnut lower iris crescent.
        g.fillStyle = S.rgba(P.oak, 0.45);
        g.beginPath();
        g.arc(ex + (isWhistle ? 1.4 : 0.6), ey + 2.0, 2.2, 0, Math.PI);
        g.fill();

        // Crisp bright catchlights.
        g.fillStyle = P.bone;
        g.beginPath();
        g.arc(ex - 1.1, ey - (isWhistle ? 1.4 : 2.2), 1.7, 0, Math.PI * 2);
        g.arc(ex + 2.0, ey + 1.0, 0.85, 0, Math.PI * 2);
        g.fill();

        // Soft upper eyelid droop for the quiet nostalgic whistle.
        if (isWhistle) {
          g.fillStyle = P.skin;
          g.beginPath();
          g.ellipse(ex, ey - 4.2, 6.8, 3.6, 0, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = S.shadeHex(P.walnut, -0.32);
        g.lineWidth = 2.1;
        g.beginPath();
        if (isWhistle) {
          g.moveTo(ex - 6.2, ey - 1.2);
          g.quadraticCurveTo(ex, ey - 4.2, ex + 6.2, ey - 1.0);
        } else {
          g.arc(ex, ey, 6.3, Math.PI * 1.12, Math.PI * 1.88);
        }
        g.stroke();
      }

      // Subtle laugh lines / crow's feet at outer eye corners.
      g.strokeStyle = S.rgba(P.skinShade, 0.6);
      g.lineWidth = 1.2;
      for (const [cx0, dir] of [[-18 + lookX, -1], [18 + lookX, 1]]) {
        g.beginPath();
        g.moveTo(cx0, -1);
        g.lineTo(cx0 + dir * 4.2, -2.5);
        g.moveTo(cx0, 1);
        g.lineTo(cx0 + dir * 4.0, 2.2);
        g.stroke();
      }

      // Kind expressive chestnut eyebrows.
      g.strokeStyle = S.shadeHex(HAIR_BASE, -0.08);
      g.lineWidth = 2.8;
      g.lineCap = 'round';
      g.beginPath();
      if (isWhistle) {
        // Softly lifted inner brows — tender & wistful.
        g.moveTo(-17.5 + lookX, -9.5);
        g.quadraticCurveTo(-11 + lookX, -13.2, -4.5 + lookX, -12.4);
        g.moveTo(4.5 + lookX, -12.4);
        g.quadraticCurveTo(11 + lookX, -13.2, 17.5 + lookX, -9.5);
      } else {
        g.moveTo(-17.5 + lookX, -10.5);
        g.quadraticCurveTo(-11 + lookX, -13.8, -4.5 + lookX, -11.4);
        g.moveTo(4.5 + lookX, -11.4);
        g.quadraticCurveTo(11 + lookX, -13.8, 17.5 + lookX, -10.5);
      }
      g.stroke();

      // Simple soft painterly nose hint.
      g.strokeStyle = S.rgba(P.skinShade, 0.68);
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(lookX + 0.6, 5.4, 2.5, 0.25, Math.PI * 0.78);
      g.stroke();

      // Mouth: gentle warm smile OR softly pursed lips whistling.
      if (isWhistle) {
        // Soft, small pursed whistle lips (tender, NOT startled!).
        g.fillStyle = S.mixHex(P.skinShade, P.rust, 0.42);
        g.beginPath();
        g.ellipse(lookX + 2.2, 13.6, 4.4, 3.3, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = S.shadeHex(P.walnut, -0.25);
        g.beginPath();
        g.ellipse(lookX + 2.6, 13.6, 2.3, 1.9, 0, 0, Math.PI * 2);
        g.fill();
        // Gentle cheek purse line.
        g.strokeStyle = S.rgba(P.skinShade, 0.55);
        g.lineWidth = 1.15;
        g.beginPath();
        g.arc(lookX - 3.2, 13.4, 2.6, Math.PI * 0.68, Math.PI * 1.32);
        g.stroke();
      } else {
        const smileDepth = expression === 'fond' ? 5.6 : 4.4;
        g.strokeStyle = S.shadeHex(P.walnut, -0.18);
        g.lineWidth = 2.2;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-7.5 + lookX, 13.4);
        g.quadraticCurveTo(lookX + 0.5, 13.4 + smileDepth, 9 + lookX, 12.6);
        g.stroke();
        g.strokeStyle = S.rgba(P.skinShade, 0.45);
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(-9.5 + lookX, 12.4, 2.5, -0.4, 0.9);
        g.arc(10.5 + lookX, 11.8, 2.5, Math.PI - 0.9, Math.PI + 0.4);
        g.stroke();
      }
    }

    g.restore(); // end head
    g.restore(); // end Thomas
  }

  /*
   * Two-segment bent orange jumpsuit arm (shoulder → elbow → wrist + warm bare hand),
   * keeping chibi arm proportions natural in live1 & live2.
   */
  function drawBentThomasArm(g, {
    sx,
    sy,
    ex,
    ey,
    hx,
    hy,
    width = 28,
    color = P.jumpsuit,
    seed = 5500,
    rimColor = P.dawn,
    gloved = false,
  }) {
    const drawSeg = (x0, y0, x1, y1, w, segSeed) => {
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const ang = Math.atan2(y1 - y0, x1 - x0);
      g.save();
      g.translate(x0, y0);
      g.rotate(ang);
      paintShape(g, roundedRectPoints(-w * 0.35, -w * 0.5, len + w * 0.7, w, w * 0.48), {
        color,
        lightDir: { x: 0, y: -1 },
        light: 0.22,
        shadow: 0.36,
        strokes: 5,
        innerShadow: 0,
        rim: 0,
        seed: segSeed,
      });
      wobblyStroke(g, [[0, -w * 0.44], [len, -w * 0.44]], S.rgba(rimColor, 0.38), 1.8, segSeed + 1, 0.5);
      g.restore();
    };

    drawSeg(sx, sy, ex, ey, width, seed);
    drawSeg(ex, ey, hx, hy, width * 0.92, seed + 10);

    // Orange jumpsuit cuff & bare hand (open) or charcoal work glove (hooded).
    const ang = Math.atan2(hy - ey, hx - ex);
    g.save();
    g.translate(hx, hy);
    g.rotate(ang);
    paintShape(g, roundedRectPoints(-8, -width * 0.48, 12, width * 0.96, 4), {
      color: P.jumpsuitShade,
      lightDir: { x: 0, y: -1 },
      light: 0.14,
      shadow: 0.36,
      strokes: 3,
      innerShadow: 0,
      rim: 0,
      seed: seed + 20,
    });
    if (gloved) {
      // Charcoal work glove matching S.Hero & drawCuffAndGlove: palm, thumb & curled fingers.
      paintShape(g, roundedRectPoints(-2, -width * 0.45, width * 0.82, width * 0.9, width * 0.34), {
        color: GEAR_DARK,
        lightDir: { x: 0.2, y: -0.95 },
        light: 0.24,
        shadow: 0.38,
        strokes: 4,
        rim: 0.28,
        rimColor,
        seed: seed + 22,
      });
      // Thumb resting along upper side of the tin.
      paintShape(g, roundedRectPoints(width * 0.24, -width * 0.56, width * 0.48, width * 0.28, width * 0.13), {
        color: S.shadeHex(GEAR_DARK, 0.08),
        lightDir: { x: 0.25, y: -0.95 },
        light: 0.26,
        shadow: 0.34,
        strokes: 2,
        innerShadow: 0,
        rim: 0,
        seed: seed + 24,
      });
      // Three gently curled gloved fingertips cradling the tin edge.
      for (let i = 0; i < 3; i++) {
        paintShape(g, roundedRectPoints(width * 0.54, -width * 0.32 + i * (width * 0.22), width * 0.38, width * 0.2, width * 0.09), {
          color: S.shadeHex(GEAR_DARK, i === 0 ? 0.05 : -0.04),
          lightDir: { x: 0.25, y: -0.95 },
          light: 0.2,
          shadow: 0.36,
          strokes: 2,
          innerShadow: 0,
          rim: 0,
          seed: seed + 26 + i,
        });
      }
    } else {
      paintShape(g, ellipsePoints(10, 0, width * 0.44, width * 0.38, 16), {
        color: P.skin,
        lightDir: { x: 0, y: -1 },
        light: 0.16,
        shadow: 0.26,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: seed + 22,
      });
    }
    g.restore();
  }

  // ══════════════════════════════════════════════════════════════════════
  // ENDING 1: THE HOUSE IS CLEAN (Dawn amber-gold · FACE HIDDEN IN ALL 5)
  // ══════════════════════════════════════════════════════════════════════

  // Panel 1: Dawn on the porch; gloved hand turns the key on its ribbon in the front door.
  const clean1 = makeCachedPanel({
    hasText: true,
    paintOnce(g, { w, h }) {
      const sidingCol = S.mixHex(S.mixHex(P.taupe, P.linen, 0.2), P.moss, 0.2);
      paintBackdropSlab(g, w, h, S.shadeHex(sidingCol, 0.06), S.shadeHex(sidingCol, -0.2), 6101, 70, 0);
      for (let y = 18; y < h; y += 26) {
        wobblyStroke(g, [[560, y], [w, y]], S.rgba(P.bone, 0.22), 1.5, 6102 + y, 0.5);
        wobblyStroke(g, [[560, y + 3], [w, y + 3]], S.rgba(P.soot, 0.36), 1.8, 6150 + y, 0.5);
      }

      // Dark slate mailbox "17" with beveled hinged lid flap & cast shadow (front-porch/clean.jpg continuity).
      softShadow(g, 774, 246, 58, 78, 0.42);
      paintShape(g, roundedRectPoints(720, 174, 102, 138, 7), {
        color: S.shadeHex(P.gear, -0.2),
        lightDir: { x: -0.7, y: -0.7 },
        light: 0.22,
        shadow: 0.42,
        strokes: 6,
        innerShadow: 0,
        rim: 0,
        seed: 6105,
      });
      // Hinged slanted top lid of mailbox.
      paintShape(g, roundedRectPoints(714, 162, 114, 24, 5), {
        color: S.shadeHex(P.gear, -0.1),
        lightDir: { x: -0.6, y: -0.8 },
        light: 0.26,
        shadow: 0.38,
        strokes: 4,
        innerShadow: 0,
        rim: 0,
        seed: 6107,
      });
      wobblyStroke(g, [[716, 164], [826, 164]], S.rgba(P.dawn, 0.5), 1.8, 6106, 0.5);
      g.fillStyle = P.brass;
      g.font = '700 40px "Fraunces", serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('17', 771, 250);

      // Cream wooden door casing & molding.
      paintShape(g, rectPoints(538, 0, 74, h), {
        color: S.mixHex(P.linen, P.bone, 0.42),
        lightDir: { x: -0.8, y: -0.5 },
        light: 0.22,
        shadow: 0.3,
        strokes: 8,
        innerShadow: 0,
        rim: 0,
        seed: 6108,
      });
      wobblyStroke(g, [[556, 0], [556, h]], S.rgba(P.walnut, 0.28), 2, 6109, 0.6);
      wobblyStroke(g, [[596, 0], [596, h]], S.rgba(P.walnut, 0.24), 1.6, 6110, 0.6);

      // Clean dark moss-green front door leaf.
      paintShape(g, rectPoints(0, 0, 542, h), {
        color: S.shadeHex(P.moss, -0.26),
        lightDir: { x: -0.7, y: -0.7 },
        light: 0.22,
        shadow: 0.38,
        strokes: 11,
        strokeAngle: Math.PI / 2,
        innerShadow: 0,
        rim: 0,
        seed: 6112,
      });
      for (const [py, ph] of [[24, 186], [244, 212]]) {
        paintShape(g, rectPoints(42, py, 336, ph), {
          color: S.shadeHex(P.moss, -0.34),
          lightDir: { x: -0.6, y: -0.8 },
          light: 0.14,
          shadow: 0.38,
          strokes: 7,
          innerShadow: 0,
          rim: 0,
          seed: 6114 + py,
        });
        wobblyStroke(g, [[44, py + ph], [44, py], [378, py]], S.rgba(P.soot, 0.45), 3, 6118 + py, 0.6);
        wobblyStroke(g, [[378, py], [378, py + ph], [44, py + ph]], S.rgba(P.dawn, 0.32), 2.4, 6120 + py, 0.6);
      }

      // Warm diagonal dawn sunlight pouring across the porch from the left.
      S.light.beam(g, [[0, 0], [420, 0], [720, h], [140, h]], P.amber, 0.22);
      lightPool(g, 435, 218, 250, 195, P.dawn, 0.34);

      // Tall antique brass escutcheon backplate, doorknob & keyhole.
      softShadow(g, 466, 232, 42, 114, 0.46);
      paintShape(g, roundedRectPoints(424, 108, 76, 238, 24), {
        color: P.brass,
        lightDir: { x: -0.55, y: -0.85 },
        light: 0.34,
        shadow: 0.42,
        strokes: 7,
        rim: 0.42,
        rimColor: P.dawn,
        seed: 6125,
      });
      for (const sy of [128, 326]) {
        g.fillStyle = S.shadeHex(P.brass, -0.34);
        g.beginPath();
        g.arc(462, sy, 4.5, 0, Math.PI * 2);
        g.fill();
      }
      softShadow(g, 468, 186, 32, 30, 0.48);
      paintShape(g, ellipsePoints(462, 178, 32, 30, 24), {
        color: P.brass,
        lightDir: { x: -0.5, y: -0.85 },
        light: 0.4,
        shadow: 0.45,
        strokes: 6,
        rim: 0.5,
        rimColor: P.bone,
        seed: 6126,
      });
      g.fillStyle = S.rgba(P.bone, 0.62);
      g.beginPath();
      g.ellipse(451, 166, 9, 5, -0.5, 0, Math.PI * 2);
      g.fill();

      // Keyhole slot with subtle warm brass inner catchlight.
      g.fillStyle = P.soot;
      g.beginPath();
      g.arc(462, 248, 8.5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(457, 251);
      g.lineTo(467, 251);
      g.lineTo(469, 276);
      g.lineTo(455, 276);
      g.closePath();
      g.fill();

      // Brass key inserted in lock, with faded red ribbon & cream tag hanging down.
      drawKeyOnRibbon(g, { x: 438, y: 252, angle: -0.1, scale: 1.24, seed: 6130, inLock: true });

      // Hero's charcoal gloved hand & bright orange jumpsuit cuff turning the key (face hidden).
      drawCuffAndGlove(g, {
        x: 314,
        y: 282,
        angle: -0.22,
        scale: 1.42,
        flip: 1,
        seed: 6140,
        grip: true,
      });
      // Gloved thumb-tip wrapping firmly over the front edge of the brass key bow.
      paintShape(g, roundedRectPoints(352, 236, 36, 20, 9), {
        color: S.shadeHex(GEAR_DARK, 0.08),
        lightDir: { x: -0.3, y: -0.9 },
        light: 0.28,
        shadow: 0.34,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: 6145,
      });
    },
    animate(g, t) {
      const pulse = 0.78 + 0.22 * Math.sin(t * 2.1);
      S.light.glow(g, 448, 246, 130, P.dawn, 0.34 * pulse);
      S.light.glow(g, 456, 172, 85, P.amber, 0.24 * pulse);
      drawMotes(g, t, 16, { x: 80, y: 30, w: 680, h: 350 }, P.dawn, 6199);
    },
  });

  // Panel 2: The hero on the porch step, back to us, Ashworth Lane waking up at dawn.
  const clean2 = makeCachedPanel({
    paintOnce(g, { w, h }) {
      const horizonY = 266;
      paintDawnSky(g, w, horizonY, 6201, 1.05);

      lightPool(g, 580, horizonY - 12, 310, 150, P.dawn, 0.62);
      lightPool(g, 580, horizonY - 12, 150, 78, P.bone, 0.52);

      // Soft rolling morning treeline across the lane.
      paintShape(g, [[0, horizonY], [180, 234], [380, 244], [580, 224], [820, 238], [w, 226], [w, horizonY + 30], [0, horizonY + 30]], {
        color: S.mixHex(P.moss, P.taupe, 0.45),
        lightDir: { x: 0.3, y: -0.9 },
        light: 0.22,
        shadow: 0.28,
        strokes: 7,
        innerShadow: 0,
        rim: 0,
        seed: 6205,
      });
      // Organic sunlit neighborhood trees peeking between the houses.
      for (const [tx, ty, rx, ry] of [
        [106, 236, 46, 38],
        [264, 234, 42, 36],
        [458, 232, 48, 36],
        [784, 232, 54, 42],
      ]) {
        drawFoliageCluster(g, {
          cx: tx,
          cy: ty,
          rx,
          ry,
          color: S.mixHex(P.moss, P.taupe, 0.32),
          lightDir: { x: 0.4, y: -0.9 },
          rimColor: P.dawn,
          seed: 6208 + tx,
        });
      }

      // Quiet row of varied neighboring houses across Ashworth Lane with morning chimney wisps.
      const neighbors = [
        { x: 184, y: 268, hw: 88, hh: 52, roofH: 30, col: S.mixHex(P.taupe, P.linen, 0.35), roof: S.mixHex(P.rust, P.walnut, 0.42) },
        { x: 344, y: 265, hw: 100, hh: 62, roofH: 36, col: S.mixHex(P.linen, P.oak, 0.26), roof: S.mixHex(P.umber, P.taupe, 0.38) },
        { x: 678, y: 266, hw: 102, hh: 58, roofH: 32, col: S.mixHex(P.taupe, P.moss, 0.22), roof: S.mixHex(P.walnut, P.soot, 0.35) },
      ];
      for (const n of neighbors) {
        g.strokeStyle = S.rgba(P.bone, 0.4);
        g.lineWidth = 3.8;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(n.x + n.hw * 0.24, n.y - n.hh - n.roofH + 4);
        g.bezierCurveTo(n.x + n.hw * 0.34, n.y - n.hh - n.roofH - 22, n.x + n.hw * 0.14, n.y - n.hh - n.roofH - 46, n.x + n.hw * 0.28, n.y - n.hh - n.roofH - 68);
        g.stroke();

        g.fillStyle = S.shadeHex(P.rust, -0.2);
        g.fillRect(n.x + n.hw * 0.18, n.y - n.hh - n.roofH + 4, 12, 26);
        paintShape(g, [[n.x - n.hw / 2, n.y], [n.x - n.hw / 2, n.y - n.hh], [n.x, n.y - n.hh - n.roofH], [n.x + n.hw / 2, n.y - n.hh], [n.x + n.hw / 2, n.y]], {
          color: n.col,
          lightDir: { x: 0.4, y: -0.9 },
          light: 0.2,
          shadow: 0.32,
          strokes: 5,
          innerShadow: 0,
          rim: 0,
          seed: 6210 + n.x,
        });
        paintShape(g, [[n.x - n.hw * 0.56, n.y - n.hh + 2], [n.x, n.y - n.hh - n.roofH - 3], [n.x + n.hw * 0.56, n.y - n.hh + 2], [n.x + n.hw * 0.48, n.y - n.hh + 7], [n.x, n.y - n.hh - n.roofH + 6], [n.x - n.hw * 0.48, n.y - n.hh + 7]], {
          color: n.roof,
          lightDir: { x: 0.3, y: -0.9 },
          light: 0.22,
          shadow: 0.36,
          strokes: 4,
          innerShadow: 0,
          rim: 0,
          seed: 6220 + n.x,
        });
        // Warm breakfast windows & tiny front door.
        g.fillStyle = P.dawn;
        g.fillRect(n.x - 26, n.y - n.hh + 12, 14, 16);
        g.fillRect(n.x + 12, n.y - n.hh + 12, 14, 16);
        g.fillStyle = S.shadeHex(P.walnut, -0.15);
        g.fillRect(n.x - 6, n.y - 22, 12, 22);
      }

      // Ashworth Lane road & morning front lawn.
      paintShape(g, rectPoints(0, horizonY, w, h - horizonY), {
        color: S.mixHex(P.moss, P.oak, 0.3),
        lightDir: { x: 0.3, y: -0.95 },
        light: 0.24,
        shadow: 0.36,
        strokes: 9,
        innerShadow: 0,
        rim: 0,
        seed: 6230,
      });
      paintShape(g, [[0, 272], [w, 266], [w, 306], [0, 316]], {
        color: S.mixHex(P.taupe, P.dawn, 0.36),
        lightDir: { x: 0.3, y: -0.95 },
        light: 0.22,
        shadow: 0.28,
        strokes: 7,
        innerShadow: 0,
        rim: 0,
        seed: 6231,
      });
      wobblyStroke(g, [[0, 314], [w, 304]], S.rgba(P.dawn, 0.5), 2, 6233, 0.6);

      // Garden path leading from porch steps out through open gate to the lane.
      paintShape(g, [[375, 420], [568, 420], [516, 302], [442, 302]], {
        color: S.mixHex(P.linen, P.taupe, 0.42),
        lightDir: { x: 0.2, y: -0.95 },
        light: 0.22,
        shadow: 0.3,
        strokes: 7,
        innerShadow: 0,
        rim: 0,
        seed: 6232,
      });
      // Stone gate pillars & organic low garden hedge along the lane.
      for (const gx of [404, 528]) {
        paintShape(g, rectPoints(gx, 266, 26, 62), {
          color: S.mixHex(P.taupe, P.umber, 0.28),
          lightDir: { x: 0.5, y: -0.8 },
          light: 0.22,
          shadow: 0.36,
          strokes: 4,
          innerShadow: 0,
          rim: 0,
          seed: 6234 + gx,
        });
      }
      for (const [hx, hy, rx, ry] of [
        [150, 308, 92, 24],
        [312, 308, 96, 24],
        [635, 306, 98, 24],
        [774, 306, 86, 24],
      ]) {
        drawFoliageCluster(g, {
          cx: hx,
          cy: hy,
          rx,
          ry,
          color: S.shadeHex(P.moss, -0.14),
          lightDir: { x: 0.3, y: -0.9 },
          rimColor: P.dawn,
          seed: 6238 + hx,
        });
      }

      // Foreground wooden porch deck & porch steps.
      paintShape(g, [[0, 366], [w, 366], [w, h], [0, h]], {
        color: S.mixHex(P.walnut, P.oak, 0.36),
        lightDir: { x: 0.25, y: -0.95 },
        light: 0.22,
        shadow: 0.42,
        strokes: 10,
        innerShadow: 0,
        rim: 0,
        seed: 6240,
      });
      wobblyStroke(g, [[0, 368], [w, 368]], S.rgba(P.dawn, 0.62), 2.5, 6241, 0.7);
      for (let px = 80; px < w; px += 92) {
        wobblyStroke(g, [[px, 368], [px + (px - 450) * 0.22, h]], S.rgba(P.soot, 0.34), 1.4, 6242 + px, 0.5);
      }

      // Porch posts, railings & hanging fern basket at upper-left (Front Porch continuity).
      for (const px of [52, 814]) {
        paintShape(g, rectPoints(px, 0, 34, 392), {
          color: S.mixHex(P.linen, P.taupe, 0.32),
          lightDir: { x: px < 450 ? 0.8 : -0.8, y: -0.4 },
          light: 0.24,
          shadow: 0.4,
          strokes: 6,
          innerShadow: 0,
          rim: 0,
          seed: 6250 + px,
        });
        wobblyStroke(g, [[px < 450 ? px + 33 : px + 1, 0], [px < 450 ? px + 33 : px + 1, 392]], S.rgba(P.dawn, 0.65), 2.4, 6255 + px, 0.6);
      }
      for (const [rx0, rx1] of [[86, 265], [645, 814]]) {
        paintShape(g, rectPoints(rx0, 294, rx1 - rx0, 12), {
          color: S.mixHex(P.linen, P.taupe, 0.28),
          lightDir: { x: 0, y: -1 },
          light: 0.22,
          shadow: 0.36,
          strokes: 4,
          innerShadow: 0,
          rim: 0,
          seed: 6260 + rx0,
        });
        for (let bx = rx0 + 16; bx < rx1 - 8; bx += 22) {
          g.fillStyle = S.mixHex(P.taupe, P.umber, 0.35);
          g.fillRect(bx, 306, 7, 64);
        }
      }
      paintShape(g, rectPoints(0, 0, w, 34), {
        color: S.mixHex(P.umber, P.walnut, 0.42),
        lightDir: { x: 0, y: 1 },
        light: 0.14,
        shadow: 0.42,
        strokes: 7,
        innerShadow: 0,
        rim: 0,
        seed: 6265,
      });
      // Hanging porch fern silhouette on left eave.
      g.strokeStyle = P.soot;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(186, 30);
      g.lineTo(156, 86);
      g.moveTo(186, 30);
      g.lineTo(216, 86);
      g.stroke();
      drawFoliageCluster(g, {
        cx: 186,
        cy: 94,
        rx: 52,
        ry: 24,
        color: S.shadeHex(P.moss, -0.22),
        lightDir: { x: 0.6, y: 0.3 },
        rimColor: P.dawn,
        seed: 6268,
      });
      paintShape(g, [[156, 94], [216, 94], [204, 118], [168, 118]], {
        color: S.shadeHex(P.rust, -0.22),
        lightDir: { x: 0.6, y: 0.2 },
        light: 0.2,
        shadow: 0.38,
        strokes: 4,
        innerShadow: 0,
        rim: 0,
        seed: 6269,
      });

      // The hero on the porch step, pure back view (hood UP, face strictly hidden!).
      if (S.cutsceneArt && S.cutsceneArt.drawHeroBackSilhouette) {
        S.cutsceneArt.drawHeroBackSilhouette(g, {
          x: 378,
          y: 416,
          scale: 1.18,
          facing: 1,
          headTilt: -0.04,
          mode: 'back',
          showWeapon: false,
          shadow: true,
          rimColor: P.dawn,
        });
      }

      S.light.beam(g, [[490, 150], [720, 180], [640, h], [290, h]], P.amber, 0.22);
    },
    animate(g, t) {
      const pulse = 0.84 + 0.16 * Math.sin(t * 1.6);
      S.light.glow(g, 580, 250, 230, P.dawn, 0.32 * pulse);
      drawMotes(g, t, 18, { x: 120, y: 40, w: 680, h: 340 }, P.dawn, 6299);
    },
  });

  // Panel 3: Close-up of A.'s postcard on the sunlit porch step ("Welcome home, Tommy.").
  const clean3 = makeCachedPanel({
    hasText: true,
    paintOnce(g, { w, h }) {
      paintShape(g, rectPoints(0, 0, w, h), {
        color: S.mixHex(P.oak, P.walnut, 0.42),
        lightDir: { x: -0.3, y: -0.95 },
        light: 0.24,
        shadow: 0.38,
        strokes: 12,
        strokeAngle: 0.03,
        innerShadow: 0,
        rim: 0,
        seed: 6301,
      });
      for (const py of [112, 238, 364]) {
        wobblyStroke(g, [[0, py], [w, py - 4]], S.rgba(P.soot, 0.44), 2.2, 6302 + py, 0.8);
        wobblyStroke(g, [[0, py + 2.5], [w, py - 1.5]], S.rgba(P.dawn, 0.34), 1.4, 6340 + py, 0.7);
      }

      // Edge of coir WELCOME mat at upper-left.
      g.save();
      g.translate(155, 62);
      g.rotate(0.04);
      softShadow(g, 5, 10, 195, 58, 0.45);
      paintShape(g, roundedRectPoints(-195, -56, 390, 112, 6), {
        color: S.mixHex(P.oak, P.umber, 0.48),
        lightDir: { x: -0.3, y: -0.9 },
        light: 0.16,
        shadow: 0.34,
        strokes: 9,
        innerShadow: 0,
        rim: 0,
        seed: 6310,
      });
      g.strokeStyle = S.rgba(P.walnut, 0.5);
      g.lineWidth = 3;
      g.strokeRect(-182, -44, 364, 88);
      g.fillStyle = S.rgba(P.soot, 0.5);
      g.font = '700 34px "Fraunces", serif';
      g.textAlign = 'center';
      g.fillText('WELCOME', 12, 22);
      g.restore();

      S.light.beam(g, [[0, 60], [640, 0], [w, 340], [180, h]], P.dawn, 0.24);
      lightPool(g, 456, 230, 340, 210, P.amber, 0.34);

      drawPostcardProp(g, {
        x: 454,
        y: 230,
        w: 472,
        h: 284,
        rot: -0.055,
        seed: 6320,
        mini: false,
      });

      // Curved fallen morning leaf near bottom-right corner of the step.
      drawCurvedLeaf(g, { x: 748, y: 334, len: 38, wid: 14, angle: 0.45, color: S.mixHex(P.moss, P.oak, 0.34) });
    },
    animate(g, t) {
      const pulse = 0.85 + 0.15 * Math.sin(t * 1.9);
      S.light.glow(g, 454, 228, 250, P.dawn, 0.24 * pulse);
      drawMotes(g, t, 14, { x: 160, y: 50, w: 580, h: 320 }, P.dawn, 6399);
    },
  });

  /*
   * Shared painter for clean4A & clean4B (identical composition!):
   *   - Foreground left: Hero from behind (hood UP, face strictly hidden!),
   *     head tilted puzzled, holding up A.'s postcard.
   *   - Mid/Background center-right: Clean Ashworth House at dawn.
   *   - Version A: ONLY the round attic window glows warm amber.
   *   - Version B: The attic window is DARK; EVERY OTHER WINDOW glows warm amber.
   */
  function makeClean4Panel(variant) {
    const isB = variant === 'B';
    return makeCachedPanel({
      paintOnce(g, { w, h }) {
        const horizonY = 342;
        paintDawnSky(g, w, horizonY, 6401, isB ? 1.12 : 0.92);
        lightPool(g, 580, horizonY - 12, 360, 115, P.amber, isB ? 0.42 : 0.3);

        paintShape(g, rectPoints(0, horizonY - 8, w, h - horizonY + 8), {
          color: S.mixHex(P.moss, P.umber, 0.46),
          lightDir: { x: 0.15, y: -0.95 },
          light: 0.2,
          shadow: 0.38,
          strokes: 9,
          innerShadow: 0,
          rim: 0,
          seed: 6402,
        });
        wobblyStroke(g, [[0, horizonY - 7], [w, horizonY - 7]], S.rgba(P.dawn, 0.32), 1.8, 6403, 0.7);

        // Organic scalloped garden shrubs & flanking morning trees (replaces geometric ovals).
        for (const [tx, ty, rx, ry] of [
          [348, 294, 72, 54],
          [822, 286, 86, 64],
          [104, 306, 78, 52],
        ]) {
          drawFoliageCluster(g, {
            cx: tx,
            cy: ty,
            rx,
            ry,
            color: S.shadeHex(P.moss, -0.3),
            lightDir: { x: 0.2, y: -0.95 },
            rimColor: P.dawn,
            seed: 6405 + tx,
          });
        }

        // Flagstone garden path with painted stepping stones.
        paintShape(g, [[518, h], [656, h], [614, 344], [556, 344]], {
          color: S.mixHex(P.taupe, P.linen, 0.22),
          lightDir: { x: 0, y: -1 },
          light: 0.2,
          shadow: 0.34,
          strokes: 6,
          innerShadow: 0,
          rim: 0,
          seed: 6410,
        });
        for (const [sy, sw, sh] of [[358, 42, 12], [380, 52, 14], [406, 62, 16]]) {
          paintShape(g, roundedRectPoints(586 - sw / 2, sy, sw, sh, 4), {
            color: S.mixHex(P.linen, P.taupe, 0.4),
            lightDir: { x: 0, y: -1 },
            light: 0.18,
            shadow: 0.28,
            strokes: 3,
            innerShadow: 0,
            rim: 0,
            seed: 6412 + sy,
          });
        }

        // Ashworth House standing cleanly in right-center midground.
        drawAshworthHouse(g, {
          cx: 586,
          groundY: 344,
          scale: 0.94,
          atticLit: !isB,
          otherWindowsLit: isB,
          lanternLit: isB,
          cleanDaylight: false,
          seed: 6420,
        });

        // Stone gate pillar & wrought-iron gate rail on far right foreground.
        paintShape(g, rectPoints(804, 314, 48, 186), {
          color: S.shadeHex(P.taupe, -0.24),
          lightDir: { x: -0.5, y: -0.8 },
          light: 0.2,
          shadow: 0.38,
          strokes: 6,
          innerShadow: 0,
          rim: 0,
          seed: 6430,
        });
        paintShape(g, rectPoints(798, 304, 60, 12), {
          color: S.mixHex(P.linen, P.taupe, 0.44),
          lightDir: { x: -0.5, y: -0.9 },
          light: 0.22,
          shadow: 0.34,
          strokes: 4,
          innerShadow: 0,
          rim: 0,
          seed: 6432,
        });
        g.strokeStyle = S.shadeHex(P.soot, 0.1);
        g.lineWidth = 3.2;
        for (let gx = 746; gx <= 794; gx += 16) {
          g.beginPath();
          g.moveTo(gx, 336);
          g.lineTo(gx, h);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(740, 354);
        g.lineTo(804, 344);
        g.stroke();

        // Foreground LEFT: Hero in 3/4 back view, hood UP (face strictly hidden!),
        // head tilted puzzled looking at the postcard.
        if (S.cutsceneArt && S.cutsceneArt.drawHeroBackSilhouette) {
          S.cutsceneArt.drawHeroBackSilhouette(g, {
            x: 196,
            y: 522,
            scale: 1.62,
            facing: 1,
            headTilt: 0.14,
            mode: 'back',
            showWeapon: false,
            shadow: false,
            rimColor: P.dawn,
          });
        }

        drawCuffAndGlove(g, {
          x: 266,
          y: 342,
          angle: -0.28,
          scale: 0.88,
          flip: 1,
          seed: 6440,
          grip: true,
        });
        drawPostcardProp(g, {
          x: 342,
          y: 298,
          w: 118,
          h: 74,
          rot: 0.14,
          seed: 6445,
          mini: true,
        });
      },
      animate(g, t) {
        const pulse = 0.8 + 0.2 * Math.sin(t * 2.2);
        if (!isB) {
          S.light.glow(g, 586, 113, 86, P.amber, 0.56 * pulse);
          S.light.glow(g, 586, 113, 38, P.dawn, 0.58 * pulse);
        } else {
          for (const [wx, wy, rad] of [
            [484, 196, 68],
            [688, 196, 68],
            [478, 286, 78],
            [694, 286, 78],
            [586, 260, 66],
          ]) {
            S.light.glow(g, wx, wy, rad, P.amber, 0.38 * pulse);
          }
        }
        drawMotes(g, t, 14, { x: 260, y: 40, w: 580, h: 320 }, P.dawn, 6499);
      },
    });
  }

  const clean4A = makeClean4Panel('A');
  const clean4B = makeClean4Panel('B');

  // ══════════════════════════════════════════════════════════════════════
  // ENDING 2: THE HELPER REMEMBERS (Every window warm · REVEAL IN PANEL 2)
  // ══════════════════════════════════════════════════════════════════════

  function drawPhotoCorner(g, x, y, dx, dy, size = 18) {
    g.fillStyle = S.shadeHex(P.walnut, -0.35);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + dx * size, y);
    g.lineTo(x, y + dy * size);
    g.closePath();
    g.fill();
    g.strokeStyle = S.rgba(P.brass, 0.45);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x + dx * size, y);
    g.lineTo(x, y + dy * size);
    g.stroke();
  }

  function drawFourPhotoCorners(g, x, y, w, h, size = 20) {
    drawPhotoCorner(g, x, y, 1, 1, size);
    drawPhotoCorner(g, x + w, y, -1, 1, size);
    drawPhotoCorner(g, x, y + h, 1, -1, size);
    drawPhotoCorner(g, x + w, y + h, -1, -1, size);
  }

  // Panel 1: The scrapbook's last page, open — boy's crayon Helper left, empty photo corners right.
  // STRICT FACE RULE: Face still hidden (only gloved hands holding open the book).
  const helper1 = makeCachedPanel({
    hasText: true,
    paintOnce(g, { w, h }) {
      paintBackdropSlab(g, w, h, P.soot, P.umber, 7101, 75, 0.02);
      paintShape(g, rectPoints(0, 20, w, h - 20), {
        color: P.walnut,
        lightDir: { x: 0, y: -1 },
        light: 0.2,
        shadow: 0.46,
        strokes: 10,
        innerShadow: 0,
        rim: 0,
        seed: 7102,
      });
      for (const py of [125, 265, 405]) {
        wobblyStroke(g, [[0, py], [w, py]], S.rgba(P.soot, 0.45), 1.6, 7103 + py, 0.7);
      }
      lightPool(g, w * 0.5, h * 0.44, 410, 265, P.amber, 0.46);

      softShadow(g, 452, 240, 392, 188, 0.65);
      paintShape(g, roundedRectPoints(64, 44, 772, 376, 10), {
        color: S.shadeHex(P.umber, -0.18),
        lightDir: { x: 0, y: -1 },
        light: 0.16,
        shadow: 0.42,
        strokes: 9,
        innerShadow: 0,
        rim: 0,
        seed: 7106,
      });
      for (const [cx, cy] of [[68, 48], [824, 48], [68, 408], [824, 408]]) {
        g.fillStyle = P.brass;
        g.fillRect(cx - 4, cy - 4, 16, 16);
      }

      paintShape(g, roundedRectPoints(86, 60, 362, 344, 4), {
        color: P.linen,
        lightDir: { x: -0.2, y: -0.95 },
        light: 0.14,
        shadow: 0.22,
        strokes: 8,
        innerShadow: 0,
        rim: 0,
        seed: 7108,
      });
      paintShape(g, roundedRectPoints(452, 60, 362, 344, 4), {
        color: P.linen,
        lightDir: { x: 0.2, y: -0.95 },
        light: 0.14,
        shadow: 0.22,
        strokes: 8,
        innerShadow: 0,
        rim: 0,
        seed: 7109,
      });
      const gutter = g.createLinearGradient(426, 0, 474, 0);
      gutter.addColorStop(0, S.rgba(P.walnut, 0));
      gutter.addColorStop(0.5, S.rgba(P.soot, 0.36));
      gutter.addColorStop(1, S.rgba(P.walnut, 0));
      g.fillStyle = gutter;
      g.fillRect(426, 60, 48, 344);
      wobblyStroke(g, [[450, 58], [450, 404]], S.rgba(P.soot, 0.5), 1.8, 7110, 0.4);

      g.fillStyle = S.rgba(P.walnut, 0.72);
      g.font = '14px "Special Elite", monospace';
      g.textAlign = 'left';
      g.fillText('13 · THE HELPER', 114, 92);

      // LEFT PAGE: Mounted crayon drawing of The Helper in photo corners.
      g.save();
      g.translate(268, 232);
      g.rotate(-0.02);
      softShadow(g, 3, 6, 146, 108, 0.38);
      paintShape(g, roundedRectPoints(-138, -102, 276, 204, 3), {
        color: P.bone,
        lightDir: { x: -0.2, y: -0.9 },
        light: 0.12,
        shadow: 0.16,
        strokes: 6,
        innerShadow: 0,
        rim: 0,
        seed: 7115,
      });
      g.save();
      g.beginPath();
      g.rect(-132, -96, 264, 192);
      g.clip();
      drawCrayonHelperArtwork(g, 0, 6, 0.84, 7120);
      g.restore();
      drawFourPhotoCorners(g, -138, -102, 276, 204, 18);
      g.restore();

      // RIGHT PAGE: Empty mounted space with FOUR EMPTY PHOTO CORNERS waiting.
      g.save();
      g.translate(632, 232);
      g.rotate(0.015);
      g.fillStyle = S.rgba(P.walnut, 0.08);
      g.fillRect(-130, -98, 260, 196);
      g.strokeStyle = S.rgba(P.walnut, 0.25);
      g.lineWidth = 1.4;
      g.setLineDash([6, 6]);
      g.strokeRect(-126, -94, 252, 188);
      g.setLineDash([]);
      drawFourPhotoCorners(g, -134, -102, 268, 204, 20);
      g.restore();

      drawCuffAndGlove(g, { x: 108, y: 392, angle: -0.45, scale: 1.0, flip: 1, seed: 7130 });
      drawCuffAndGlove(g, { x: 792, y: 392, angle: 0.45, scale: 1.0, flip: -1, seed: 7135 });
    },
    animate(g, t) {
      const pulse = 0.84 + 0.16 * Math.sin(t * 2.0);
      S.light.glow(g, 450, 224, 290, P.amber, 0.24 * pulse);
      drawMotes(g, t, 14, { x: 160, y: 60, w: 580, h: 310 }, P.dawn, 7199);
    },
  });

  /*
   * Framed vintage photograph of Thomas Ashworth (hood down, orange suit,
   * kind tired ~40-year-old face, brown hair greying at temples, chibi
   * proportions matching S.Hero). Shared by `helper2` and `scrapbookPortrait`!
   */
  function paintThomasPhotoPrint(g, { cx, cy, w, h, seed = 7210 }) {
    g.save();
    g.translate(cx, cy);

    softShadow(g, 6, 11, w * 0.53, h * 0.53, 0.56);

    paintShape(g, roundedRectPoints(-w / 2, -h / 2, w, h, 3), {
      color: P.bone,
      lightDir: { x: -0.25, y: -0.95 },
      light: 0.14,
      shadow: 0.2,
      strokes: 7,
      innerShadow: 0,
      rim: 0,
      seed,
    });
    wobblyStroke(
      g,
      [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
      S.rgba(P.walnut, 0.48),
      1.4,
      seed + 1,
      0.4,
      true
    );

    const padX = w * 0.065;
    const padTop = h * 0.075;
    const padBot = h * 0.13;
    const ix = -w / 2 + padX;
    const iy = -h / 2 + padTop;
    const iw = w - padX * 2;
    const ih = h - padTop - padBot;

    g.save();
    g.beginPath();
    g.rect(ix, iy, iw, ih);
    g.clip();

    g.save();
    g.translate(ix, iy);
    // Warm sunlit porch / parlor interior backdrop inside the photograph.
    const bgGrad = g.createLinearGradient(0, 0, 0, ih);
    bgGrad.addColorStop(0, S.mixHex(P.oak, P.dawn, 0.34));
    bgGrad.addColorStop(0.55, S.mixHex(P.taupe, P.amber, 0.34));
    bgGrad.addColorStop(1, S.mixHex(P.walnut, P.umber, 0.44));
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, iw, ih);

    // Subtle sunlit window glow & warm bokeh behind Thomas's head.
    lightPool(g, iw * 0.5, ih * 0.4, iw * 0.5, ih * 0.5, P.dawn, 0.66);
    lightPool(g, iw * 0.5, ih * 0.4, iw * 0.28, ih * 0.28, P.bone, 0.38);

    // Soft distant window pane & warm lamp bokeh circles.
    g.strokeStyle = S.rgba(P.bone, 0.22);
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(iw * 0.2, 0);
    g.lineTo(iw * 0.2, ih * 0.66);
    g.moveTo(iw * 0.8, 0);
    g.lineTo(iw * 0.8, ih * 0.66);
    g.moveTo(0, ih * 0.64);
    g.lineTo(iw, ih * 0.64);
    g.stroke();
    g.fillStyle = S.rgba(P.dawn, 0.18);
    g.beginPath();
    g.arc(iw * 0.14, ih * 0.24, iw * 0.06, 0, Math.PI * 2);
    g.arc(iw * 0.86, ih * 0.28, iw * 0.075, 0, Math.PI * 2);
    g.fill();

    // THOMAS ASHWORTH — hood down, warm rounded shoulders, grey temples, kind tired face!
    const charScale = (ih / 155) * 1.04;
    drawThomasChibi(g, {
      x: iw * 0.5,
      y: ih * 1.13,
      scale: charScale,
      facing: 1,
      headTilt: -0.025,
      expression: 'gentle',
      mode: 'bust',
      showRestingArms: true,
      lightDir: { x: -0.35, y: -0.9 },
      rimColor: P.dawn,
      seed: seed + 10,
    });

    const vig = g.createRadialGradient(iw * 0.5, ih * 0.46, iw * 0.22, iw * 0.5, ih * 0.5, iw * 0.72);
    vig.addColorStop(0, S.rgba(P.walnut, 0));
    vig.addColorStop(1, S.rgba(P.soot, 0.28));
    g.fillStyle = vig;
    g.fillRect(0, 0, iw, ih);
    g.restore();
    g.restore();

    g.strokeStyle = S.rgba(P.walnut, 0.34);
    g.lineWidth = 1.1;
    g.strokeRect(ix, iy, iw, ih);

    g.restore();
  }

  // Panel 2: THE REVEAL — Photo of Thomas Ashworth sliding into the scrapbook beside the crayon page!
  const helper2 = makeCachedPanel({
    hasText: true,
    paintOnce(g, { w, h }) {
      paintBackdropSlab(g, w, h, P.walnut, P.umber, 7201, 60, 0);
      lightPool(g, 520, 230, 420, 260, P.amber, 0.42);

      // Left scrapbook page peeking in at left edge with the boy's crayon Helper.
      paintShape(g, rectPoints(0, 14, 240, h - 28), {
        color: P.linen,
        lightDir: { x: 0.4, y: -0.9 },
        light: 0.14,
        shadow: 0.24,
        strokes: 7,
        innerShadow: 0,
        rim: 0,
        seed: 7202,
      });
      g.save();
      g.beginPath();
      g.rect(0, 42, 206, 370);
      g.clip();
      paintShape(g, roundedRectPoints(-96, 62, 286, 326, 4), {
        color: P.bone,
        lightDir: { x: 0.2, y: -0.9 },
        light: 0.12,
        shadow: 0.18,
        strokes: 5,
        innerShadow: 0,
        rim: 0,
        seed: 7203,
      });
      drawCrayonHelperArtwork(g, 38, 232, 1.05, 7204);
      g.restore();
      drawPhotoCorner(g, 190, 62, -1, 1, 22);
      drawPhotoCorner(g, 190, 388, -1, -1, 22);

      // Right scrapbook page occupying center & right.
      paintShape(g, rectPoints(242, 14, w - 266, h - 28), {
        color: P.linen,
        lightDir: { x: -0.2, y: -0.95 },
        light: 0.14,
        shadow: 0.2,
        strokes: 9,
        innerShadow: 0,
        rim: 0,
        seed: 7205,
      });

      const gutter = g.createLinearGradient(212, 0, 272, 0);
      gutter.addColorStop(0, S.rgba(P.walnut, 0));
      gutter.addColorStop(0.5, S.rgba(P.soot, 0.42));
      gutter.addColorStop(1, S.rgba(P.walnut, 0));
      g.fillStyle = gutter;
      g.fillRect(212, 14, 60, h - 28);
      wobblyStroke(g, [[242, 14], [242, h - 14]], S.rgba(P.soot, 0.52), 2, 7206, 0.4);

      g.fillStyle = S.rgba(P.walnut, 0.56);
      g.font = '15px "Special Elite", monospace';
      g.textAlign = 'right';
      g.fillText('ASHWORTH HOUSE', 842, 48);

      lightPool(g, 558, 220, 270, 210, P.dawn, 0.34);

      // The mounted photograph of Thomas Ashworth tucked warmly into the four photo corners!
      g.save();
      g.translate(558, 222);
      g.rotate(0.018);
      paintThomasPhotoPrint(g, { cx: 0, cy: 0, w: 368, h: 312, seed: 7210 });
      drawFourPhotoCorners(g, -184, -156, 368, 312, 24);
      g.restore();
    },
    animate(g, t) {
      const pulse = 0.84 + 0.16 * Math.sin(t * 1.9);
      S.light.glow(g, 558, 210, 240, P.dawn, 0.22 * pulse);
      drawMotes(g, t, 14, { x: 260, y: 40, w: 560, h: 330 }, P.dawn, 7299);
    },
  });

  // Panel 3: Thomas in the dark hall, hood down, gently wistful, lips pursed whistling the two notes.
  const helper3 = makeCachedPanel({
    paintOnce(g, { w, h }) {
      // Dark Upstairs Hallway backdrop with subtle depth & perspective wainscot.
      paintBackdropSlab(g, w, h, P.soot, P.umber, 7301, 85, 0);

      // Subtle dark hallway wallpaper vertical stripe suggestion.
      for (let wx = 44; wx < w; wx += 48) {
        g.fillStyle = S.rgba(P.walnut, 0.09);
        g.fillRect(wx, 0, 14, 248);
      }

      // Wainscoting chair rail & dark wood lower paneling.
      paintShape(g, rectPoints(0, 246, w, h - 246), {
        color: S.shadeHex(P.walnut, -0.38),
        lightDir: { x: 0.4, y: -0.9 },
        light: 0.14,
        shadow: 0.44,
        strokes: 9,
        innerShadow: 0,
        rim: 0,
        seed: 7302,
      });
      wobblyStroke(g, [[0, 248], [w, 248]], S.rgba(P.oak, 0.34), 2.5, 7303, 0.7);
      for (const px of [58, 210, 772]) {
        g.strokeStyle = S.rgba(P.soot, 0.5);
        g.lineWidth = 2;
        g.strokeRect(px, 272, 114, 128);
      }

      // Ajar warm bedroom doorway reaching cleanly all the way down to the hallway floor!
      paintShape(g, rectPoints(634, 48, 148, h - 48), {
        color: S.shadeHex(P.walnut, -0.3),
        lightDir: { x: -0.5, y: -0.8 },
        light: 0.14,
        shadow: 0.42,
        strokes: 6,
        innerShadow: 0,
        rim: 0,
        seed: 7305,
      });
      // Warm amber doorway gap on the left edge of the ajar leaf.
      const doorGlow = g.createLinearGradient(646, 0, 694, 0);
      doorGlow.addColorStop(0, P.dawn);
      doorGlow.addColorStop(0.55, P.amber);
      doorGlow.addColorStop(1, S.rgba(P.amber, 0));
      g.fillStyle = doorGlow;
      g.fillRect(646, 62, 42, h - 62);
      // Paneled ajar door leaf with brass knob.
      paintShape(g, rectPoints(684, 62, 86, h - 62), {
        color: S.shadeHex(P.walnut, -0.24),
        lightDir: { x: -0.8, y: -0.4 },
        light: 0.2,
        shadow: 0.46,
        strokes: 5,
        innerShadow: 0,
        rim: 0,
        seed: 7307,
      });
      wobblyStroke(g, [[685, 64], [685, h]], S.rgba(P.dawn, 0.6), 2, 7308, 0.5);
      g.strokeStyle = S.rgba(P.soot, 0.45);
      g.lineWidth = 1.6;
      g.strokeRect(698, 86, 56, 134);
      g.strokeRect(698, 240, 56, 142);
      g.fillStyle = P.brass;
      g.beginPath();
      g.arc(696, 232, 4.5, 0, Math.PI * 2);
      g.fill();

      // Warm shaft of bedroom light slanting onto Thomas's shoulder & temple.
      S.light.beam(g, [[646, 62], [684, 62], [538, h], [260, h]], P.amber, 0.2);
      lightPool(g, 668, 210, 185, 240, P.amber, 0.32);

      // Cool faint hallway moonlight dusting the left shadows.
      lightPool(g, 148, 128, 210, 170, P.moon, 0.14);

      // Thomas standing quietly in the dark hall, hood DOWN, warm rounded shoulders,
      // softly half-lidded nostalgic eyes, lips softly pursed whistling the two notes!
      drawThomasChibi(g, {
        x: 372,
        y: 554,
        scale: 2.34,
        facing: 1,
        headTilt: 0.04,
        expression: 'whistle',
        mode: 'bust',
        showRestingArms: true,
        lightDir: { x: 0.72, y: -0.68 },
        rimColor: P.amber,
        seed: 7320,
      });

      lightPool(g, 520, 248, 135, 92, P.dawn, 0.18);
    },
    animate(g, t) {
      const mx = 428;
      const my = 272;
      const n1 = Math.exp(-Math.pow(((t % 3.2) - 0.7) / 0.55, 2));
      const n2 = Math.exp(-Math.pow(((t % 3.2) - 1.8) / 0.72, 2));
      const breath = 0.24 + 0.12 * Math.sin(t * 1.8) + 0.24 * (n1 + n2);

      S.light.glow(g, mx + 64, my - 10, 140, P.amber, S.clamp(breath * 0.75, 0.16, 0.42));
      S.light.glow(g, mx + 36, my - 6, 64, P.dawn, S.clamp(breath * 0.85, 0.18, 0.48));

      // Delicate warm whistle shimmer-arcs drifting into the quiet hallway air.
      g.save();
      g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const drift = ((t * 0.42 + i * 0.34) % 1);
        const r = 22 + drift * 88;
        const a = Math.sin(drift * Math.PI) * 0.46;
        g.strokeStyle = S.rgba(P.dawn, a);
        g.lineWidth = 2.4 - drift * 1.2;
        g.beginPath();
        g.arc(mx + 6 + drift * 28, my - 4 - drift * 16, r, -0.54, 0.44);
        g.stroke();
      }
      g.restore();

      drawMotes(g, t, 18, { x: 400, y: 120, w: 320, h: 240 }, P.dawn, 7399);
    },
  });

  // Panel 4: The house from the gate at dawn — EVERY WINDOW LIT AT ONCE!
  const helper4 = makeCachedPanel({
    paintOnce(g, { w, h }) {
      const horizonY = 348;
      paintDawnSky(g, w, horizonY, 7401, 1.25);

      lightPool(g, 460, horizonY - 26, 480, 180, P.amber, 0.44);
      lightPool(g, 460, horizonY - 12, 260, 110, P.dawn, 0.42);

      paintShape(g, rectPoints(0, horizonY - 6, w, h - horizonY + 6), {
        color: S.mixHex(P.moss, P.umber, 0.38),
        lightDir: { x: 0, y: -1 },
        light: 0.22,
        shadow: 0.36,
        strokes: 10,
        innerShadow: 0,
        rim: 0,
        seed: 7402,
      });
      wobblyStroke(g, [[0, horizonY - 6], [w, horizonY - 6]], S.rgba(P.dawn, 0.42), 2, 7403, 0.7);

      // Organic leafy flanking trees (Prologue 4's bare trees now wearing soft dawn foliage!).
      for (const [tx, dir] of [[72, 1], [834, -1]]) {
        wobblyStroke(g, [[tx, h], [tx + dir * 10, 210], [tx + dir * 34, 100]], S.shadeHex(P.umber, -0.25), 11, 7404 + tx, 1.4);
        wobblyStroke(g, [[tx + dir * 8, 232], [tx + dir * 74, 162]], S.shadeHex(P.umber, -0.25), 6.5, 7406 + tx, 1.2);
        for (const [fx, fy, frx, fry] of [
          [tx + dir * 32, 92, 72, 52],
          [tx + dir * 78, 156, 62, 42],
          [tx - dir * 16, 152, 58, 44],
        ]) {
          drawFoliageCluster(g, {
            cx: fx,
            cy: fy,
            rx: frx,
            ry: fry,
            color: S.mixHex(P.moss, P.umber, 0.22),
            lightDir: { x: -dir * 0.6, y: -0.8 },
            rimColor: P.dawn,
            seed: 7408 + Math.round(fx + fy),
          });
        }
      }

      // Low garden bushes beside the porch steps.
      drawFoliageCluster(g, { cx: 238, cy: 336, rx: 46, ry: 26, color: S.shadeHex(P.moss, -0.18), lightDir: { x: 0.4, y: -0.9 }, rimColor: P.amber, seed: 7415 });
      drawFoliageCluster(g, { cx: 682, cy: 336, rx: 46, ry: 26, color: S.shadeHex(P.moss, -0.18), lightDir: { x: -0.4, y: -0.9 }, rimColor: P.amber, seed: 7416 });

      // Flagstone path from the open gate to the glowing porch steps.
      paintShape(g, [[392, h], [528, h], [492, 348], [428, 348]], {
        color: S.mixHex(P.taupe, P.linen, 0.28),
        lightDir: { x: 0, y: -1 },
        light: 0.22,
        shadow: 0.32,
        strokes: 7,
        innerShadow: 0,
        rim: 0,
        seed: 7410,
      });
      for (const [sy, sw, sh] of [[364, 44, 13], [386, 54, 15], [412, 64, 17]]) {
        paintShape(g, roundedRectPoints(460 - sw / 2, sy, sw, sh, 4), {
          color: S.mixHex(P.linen, P.dawn, 0.24),
          lightDir: { x: 0, y: -1 },
          light: 0.2,
          shadow: 0.28,
          strokes: 4,
          innerShadow: 0,
          rim: 0,
          seed: 7412 + sy,
        });
      }

      // ASHWORTH HOUSE AT DAWN — EVERY SINGLE WINDOW GLOWING WARM AT ONCE!
      drawAshworthHouse(g, {
        cx: 460,
        groundY: 350,
        scale: 0.98,
        atticLit: true,
        otherWindowsLit: true,
        lanternLit: true,
        cleanDaylight: false,
        seed: 7420,
      });

      // Small chibi Thomas (hood down) walking up the glowing garden path.
      drawThomasChibi(g, {
        x: 390,
        y: 404,
        scale: 0.46,
        facing: 1,
        headTilt: -0.05,
        mode: 'full',
        lightDir: { x: 0.3, y: -0.9 },
        rimColor: P.dawn,
        seed: 7430,
      });

      // Foreground stone gate pillars & wrought-iron gate swung wide open.
      for (const [px, ldir, pseed] of [[104, 0.5, 7440], [740, -0.5, 7445]]) {
        paintShape(g, rectPoints(px, 286, 56, 214), {
          color: S.mixHex(P.taupe, P.umber, 0.28),
          lightDir: { x: ldir, y: -0.85 },
          light: 0.22,
          shadow: 0.38,
          strokes: 7,
          innerShadow: 0,
          rim: 0,
          seed: pseed,
        });
        paintShape(g, rectPoints(px - 6, 276, 68, 14), {
          color: S.mixHex(P.linen, P.taupe, 0.45),
          lightDir: { x: ldir, y: -0.9 },
          light: 0.24,
          shadow: 0.34,
          strokes: 4,
          innerShadow: 0,
          rim: 0,
          seed: pseed + 1,
        });
      }
      g.strokeStyle = S.shadeHex(P.soot, 0.08);
      g.lineWidth = 3.6;
      for (let i = 0; i < 6; i++) {
        const lx = 166 + i * 16;
        const rx = 734 - i * 16;
        const topY = 304 + i * 4;
        g.beginPath();
        g.moveTo(lx, topY);
        g.lineTo(lx, h);
        g.moveTo(rx, topY);
        g.lineTo(rx, h);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(160, 326);
      g.lineTo(252, 344);
      g.moveTo(740, 326);
      g.lineTo(648, 344);
      g.stroke();
    },
    animate(g, t) {
      const pulse = 0.82 + 0.18 * Math.sin(t * 2.0);
      for (const [wx, wy, rad] of [
        [460, 108, 92],
        [354, 195, 76],
        [566, 195, 76],
        [346, 290, 88],
        [574, 290, 88],
        [460, 265, 76],
      ]) {
        S.light.glow(g, wx, wy, rad, P.amber, 0.36 * pulse);
      }
      S.light.glow(g, 460, 108, 42, P.dawn, 0.52 * pulse);
      drawMotes(g, t, 20, { x: 180, y: 40, w: 540, h: 330 }, P.dawn, 7499);
    },
  });

  // ══════════════════════════════════════════════════════════════════════
  // ENDING 3: LET THEM LIVE (Spring morning green-gold · Thomas hood down)
  // ══════════════════════════════════════════════════════════════════════

  // Shared spring garden backdrop & animation for live1 and live1Hooded.
  function paintLive1Backdrop(g, w, h) {
    paintSpringSky(g, w, 198, 8101);
    lightPool(g, 740, 128, 300, 180, P.dawn, 0.45);

    // Sunlit brick house wall & glass greenhouse lean-to (continuity with greenhouse/clean.jpg!).
    paintShape(g, rectPoints(0, 48, 168, 224), {
      color: S.mixHex(P.rust, P.walnut, 0.35),
      lightDir: { x: 0.6, y: -0.8 },
      light: 0.2,
      shadow: 0.34,
      strokes: 8,
      innerShadow: 0,
      rim: 0,
      seed: 8102,
    });
    // Subtle brick mortar courses on the east brick wall.
    g.strokeStyle = S.rgba(P.umber, 0.32);
    g.lineWidth = 1.2;
    for (let by = 64; by < 260; by += 18) {
      g.beginPath();
      g.moveTo(0, by);
      g.lineTo(166, by);
      g.stroke();
    }
    // Glass lean-to greenhouse with mullions and soft green vines + sunflower inside!
    paintShape(g, [[164, 58], [362, 106], [362, 260], [164, 260]], {
      color: S.mixHex(P.sky, P.bone, 0.46),
      lightDir: { x: 0.4, y: -0.9 },
      light: 0.22,
      shadow: 0.2,
      strokes: 6,
      innerShadow: 0,
      rim: 0,
      seed: 8103,
    });
    // Soft greenhouse foliage & golden sunflower peeking through the glass!
    g.save();
    g.beginPath();
    g.moveTo(164, 58);
    g.lineTo(362, 106);
    g.lineTo(362, 260);
    g.lineTo(164, 260);
    g.closePath();
    g.clip();
    drawFoliageCluster(g, { cx: 224, cy: 232, rx: 58, ry: 44, color: S.mixHex(P.moss, P.sky, 0.35), seed: 8104 });
    g.fillStyle = S.rgba(P.amber, 0.65);
    g.beginPath();
    g.arc(224, 174, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = S.rgba(P.walnut, 0.55);
    g.beginPath();
    g.arc(224, 174, 6.5, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.strokeStyle = S.rgba(P.bone, 0.78);
    g.lineWidth = 3;
    wobblyStroke(g, [[164, 58], [362, 106], [362, 260]], S.rgba(P.bone, 0.8), 3.4, 8105, 0.5);
    for (const gx of [212, 262, 312]) {
      g.beginPath();
      g.moveTo(gx, 70 + (gx - 164) * 0.24);
      g.lineTo(gx, 260);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(164, 158);
    g.lineTo(362, 174);
    g.stroke();

    // Organic sunlit spring garden hedges along the far yard edge.
    for (const [hx, hy, rx, ry] of [
      [508, 224, 134, 72],
      [710, 206, 154, 80],
      [854, 232, 118, 70],
    ]) {
      drawFoliageCluster(g, {
        cx: hx,
        cy: hy,
        rx,
        ry,
        color: S.mixHex(P.moss, P.dawn, 0.14),
        lightDir: { x: 0.35, y: -0.92 },
        rimColor: P.dawn,
        seed: 8106 + hx,
      });
    }

    // Bright mossy spring garden lawn.
    paintShape(g, rectPoints(0, 248, w, h - 248), {
      color: S.mixHex(P.moss, P.oak, 0.2),
      lightDir: { x: 0.3, y: -0.95 },
      light: 0.28,
      shadow: 0.32,
      strokes: 10,
      innerShadow: 0,
      rim: 0,
      seed: 8110,
    });
    // Sunlit flagstone stepping stones leading down the yard.
    for (const [sx, sy, sw] of [[600, 326, 66], [704, 352, 76], [808, 384, 86]]) {
      paintShape(g, ellipsePoints(sx, sy, sw * 0.5, 13, 14), {
        color: S.mixHex(P.linen, P.taupe, 0.4),
        lightDir: { x: 0.3, y: -0.95 },
        light: 0.2,
        shadow: 0.28,
        strokes: 4,
        innerShadow: 0,
        rim: 0,
        seed: 8112 + sx,
      });
    }
    const flRng = S.createRng(8115);
    for (let i = 0; i < 18; i++) {
      const fx = flRng.range(520, 860);
      const fy = flRng.range(268, 395);
      g.fillStyle = i % 3 === 0 ? P.dawn : P.bone;
      g.beginPath();
      g.arc(fx, fy, flRng.range(2.6, 4.4), 0, Math.PI * 2);
      g.fill();
    }

    S.light.beam(g, [[580, 0], [w, 0], [720, h], [310, h]], P.dawn, 0.22);
  }

  function animateLive1(g, t) {
    const pulse = 0.82 + 0.18 * Math.sin(t * 2.1);
    S.light.glow(g, 472, 260, 134, P.dawn, 0.34 * pulse);
    drawMotes(g, t, 18, { x: 240, y: 40, w: 600, h: 330 }, P.dawn, 8199);
  }

  // Panel 1 (open): Thomas carries the dented tartan biscuit tin across the garden,
  // three ribboned sacs inside (lid open a crack).
  const live1 = makeCachedPanel({
    paintOnce(g, { w, h }) {
      paintLive1Backdrop(g, w, h);

      // THOMAS carrying the biscuit tin gently across the garden (hood DOWN, warm fond smile!).
      drawThomasChibi(g, {
        x: 294,
        y: 500,
        scale: 1.98,
        facing: 1,
        headTilt: 0.08,
        expression: 'fond',
        mode: 'bust',
        showRestingArms: false,
        lightDir: { x: 0.5, y: -0.85 },
        rimColor: P.dawn,
        seed: 8120,
      });

      // Far arm behind the tin, naturally bent at the elbow.
      drawBentThomasArm(g, {
        sx: 348,
        sy: 326,
        ex: 406,
        ey: 348,
        hx: 486,
        hy: 332,
        width: 30,
        color: P.jumpsuitShade,
        seed: 8124,
      });

      // FOCAL POINT: Dented tartan biscuit tin, lid open a crack, clearly displaying
      // ALL THREE pale spun-silk egg sacs with crimson ribbon bows asleep inside!
      drawTartanBiscuitTin(g, {
        x: 470,
        y: 302,
        w: 242,
        h: 126,
        lidCrack: 0.64,
        showSacs: true,
        seed: 8130,
      });

      // Near arm bent naturally at the elbow, bare warm hand cradling the underside of the tin.
      drawBentThomasArm(g, {
        sx: 256,
        sy: 330,
        ex: 304,
        ey: 374,
        hx: 416,
        hy: 356,
        width: 34,
        color: P.jumpsuit,
        seed: 8128,
      });
    },
    animate: animateLive1,
  });

  // Panel 1 (hooded): Same spring garden & open tartan biscuit tin with three ribboned sacs,
  // but the hero's hood is UP with face lost in hood shadow (before The Helper reveal).
  const live1Hooded = makeCachedPanel({
    paintOnce(g, { w, h }) {
      paintLive1Backdrop(g, w, h);

      // Far arm emerging behind the torso & tin, gloved hand steadying the far side.
      drawBentThomasArm(g, {
        sx: 326,
        sy: 344,
        ex: 408,
        ey: 358,
        hx: 498,
        hy: 336,
        width: 28,
        color: P.jumpsuitShade,
        seed: 8124,
        gloved: true,
      });

      // Lower jumpsuit bust continuation extending smoothly behind the caption bar (matching live1's bust framing).
      paintShape(g, roundedRectPoints(242, 412, 88, 96, 16), {
        color: P.jumpsuit,
        lightDir: { x: 0.5, y: -0.85 },
        light: 0.22,
        shadow: 0.36,
        strokes: 6,
        innerShadow: 0,
        rim: 0,
        seed: 8122,
      });
      g.strokeStyle = S.rgba(P.soot, 0.35);
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(295, 424);
      g.lineTo(297, 500);
      g.stroke();

      // Hooded hero in Prompt 18's `hood-shadow` mode: hood up, goggles & headlamp on brow,
      // backpack canister behind, head tilted gently down so the face stays in hood shadow.
      // Clipped at the torso hem so standing legs do not leave a dark gap beside the caption bar.
      if (S.cutsceneArt && S.cutsceneArt.drawHeroBackSilhouette) {
        g.save();
        g.translate(286, 522);
        g.scale(1.86, 1.86);
        g.beginPath();
        g.moveTo(-80, -240);
        g.lineTo(80, -240);
        g.lineTo(80, -42);
        g.lineTo(24, -42);
        g.quadraticCurveTo(0, -34, -24, -42);
        g.lineTo(-80, -42);
        g.closePath();
        g.clip();
        S.cutsceneArt.drawHeroBackSilhouette(g, {
          x: 0,
          y: 0,
          scale: 1,
          facing: 1,
          headTilt: 0.24,
          mode: 'hood-shadow',
          showWeapon: false,
          shadow: false,
          rimColor: P.dawn,
        });
        g.restore();
      }

      // FOCAL POINT: Same dented tartan biscuit tin & three sleeping ribboned egg sacs,
      // cleared neatly from the hood rim so the tilted lid and sacs read unmistakably.
      drawTartanBiscuitTin(g, {
        x: 496,
        y: 300,
        w: 242,
        h: 126,
        lidCrack: 0.64,
        showSacs: true,
        seed: 8130,
      });

      // Rounded jumpsuit shoulder cap blending the near sleeve smoothly into the torso.
      paintShape(g, ellipsePoints(266, 354, 22, 24, 16), {
        color: P.jumpsuit,
        lightDir: { x: 0.3, y: -0.9 },
        light: 0.22,
        shadow: 0.34,
        strokes: 4,
        innerShadow: 0,
        rim: 0,
        seed: 8127,
      });

      // Near bent arm & charcoal work glove cradling the underside of the biscuit tin.
      drawBentThomasArm(g, {
        sx: 266,
        sy: 352,
        ex: 322,
        ey: 386,
        hx: 430,
        hy: 358,
        width: 32,
        color: P.jumpsuit,
        seed: 8128,
        gloved: true,
      });
    },
    animate(g, t) {
      const pulse = 0.82 + 0.18 * Math.sin(t * 2.1);
      S.light.glow(g, 498, 258, 134, P.dawn, 0.34 * pulse);
      drawMotes(g, t, 18, { x: 240, y: 40, w: 600, h: 330 }, P.dawn, 8199);
    },
  });

  // Shared garden hedge backdrop, foreground foliage & animation for live2 and live2Hooded.
  function paintLive2Backdrop(g, w, h) {
    paintSpringSky(g, w, 146, 8201);

    // Aged wooden garden fence at the end of the yard (reaches cleanly down to the grass line).
    paintShape(g, rectPoints(0, 82, w, 266), {
      color: S.mixHex(P.oak, P.taupe, 0.45),
      lightDir: { x: -0.3, y: -0.95 },
      light: 0.22,
      shadow: 0.34,
      strokes: 9,
      innerShadow: 0,
      rim: 0,
      seed: 8202,
    });
    for (let fx = 28; fx < w; fx += 58) {
      wobblyStroke(g, [[fx, 82], [fx, 342]], S.rgba(P.walnut, 0.34), 2, 8203 + fx, 0.5);
    }

    // Lush organic spring garden hedge arching over right & left background.
    for (const [hx, hy, rx, ry, col] of [
      [776, 136, 178, 128, S.shadeHex(P.moss, -0.2)],
      [626, 152, 152, 110, S.shadeHex(P.moss, -0.1)],
      [482, 186, 118, 86, P.moss],
      [124, 198, 146, 84, S.shadeHex(P.moss, -0.14)],
      [812, 268, 152, 112, S.shadeHex(P.moss, -0.24)],
    ]) {
      drawFoliageCluster(g, {
        cx: hx,
        cy: hy,
        rx,
        ry,
        color: col,
        lightDir: { x: -0.4, y: -0.9 },
        rimColor: P.dawn,
        seed: 8210 + hx + hy,
      });
    }

    // Cozy sheltered leafy hollow inside the hedge base on the right.
    drawFoliageCluster(g, {
      cx: 600,
      cy: 304,
      rx: 138,
      ry: 82,
      color: S.shadeHex(P.umber, -0.28),
      lightDir: { x: -0.4, y: -0.9 },
      rimColor: P.moss,
      seed: 8218,
    });
    lightPool(g, 578, 306, 142, 82, P.dawn, 0.28);

    // Sunlit mossy spring grass foreground.
    paintShape(g, rectPoints(0, 336, w, h - 336), {
      color: S.mixHex(P.moss, P.oak, 0.2),
      lightDir: { x: -0.3, y: -0.95 },
      light: 0.28,
      shadow: 0.34,
      strokes: 10,
      innerShadow: 0,
      rim: 0,
      seed: 8220,
    });
    // Mossy cushion beneath the tin.
    drawFoliageCluster(g, {
      cx: 562,
      cy: 364,
      rx: 132,
      ry: 34,
      color: S.mixHex(P.moss, P.dawn, 0.2),
      lightDir: { x: -0.3, y: -0.95 },
      rimColor: P.dawn,
      seed: 8222,
    });

    S.light.beam(g, [[120, 0], [360, 0], [660, h], [350, h]], P.dawn, 0.2);
  }

  function paintLive2Foreground(g) {
    // Foreground fern fronds, curved leaves & spring blossoms framing the cozy hollow.
    const sprRng = S.createRng(8250);
    for (const [lx, ly, ang] of [
      [692, 344, -0.45],
      [724, 314, -0.65],
      [682, 212, 0.5],
      [496, 224, 0.35],
      [456, 366, -0.25],
    ]) {
      for (let k = 0; k < 3; k++) {
        drawCurvedLeaf(g, {
          x: lx + Math.cos(ang) * k * 14,
          y: ly + Math.sin(ang) * k * 14,
          len: 28,
          wid: 11,
          angle: ang + (k % 2 === 0 ? -0.45 : 0.45),
          color: S.mixHex(P.moss, P.dawn, 0.24),
        });
      }
    }
    for (let i = 0; i < 14; i++) {
      const bx = sprRng.range(470, 820);
      const by = sprRng.range(160, 360);
      g.fillStyle = P.bone;
      g.beginPath();
      g.arc(bx, by, sprRng.range(3.2, 5.2), 0, Math.PI * 2);
      g.fill();
      g.fillStyle = P.amber;
      g.beginPath();
      g.arc(bx, by, 1.8, 0, Math.PI * 2);
      g.fill();
    }
  }

  function animateLive2(g, t) {
    const pulse = 0.84 + 0.16 * Math.sin(t * 1.9);
    S.light.glow(g, 558, 294, 128, P.dawn, 0.3 * pulse);
    drawMotes(g, t, 18, { x: 180, y: 40, w: 620, h: 330 }, P.dawn, 8299);
  }

  // Panel 2 (open): Thomas kneels right beside the hedge and gently sets the biscuit tin inside.
  const live2 = makeCachedPanel({
    paintOnce(g, { w, h }) {
      paintLive2Backdrop(g, w, h);

      // THOMAS kneeling CLOSE beside the hedge hollow (natural chibi proportions — NO stretchy arms!).
      drawThomasChibi(g, {
        x: 346,
        y: 396,
        scale: 1.54,
        facing: 1,
        headTilt: 0.16,
        expression: 'fond',
        mode: 'kneel',
        showRestingArms: false,
        lightDir: { x: -0.35, y: -0.92 },
        rimColor: P.dawn,
        seed: 8230,
      });

      // Far arm bent naturally down to guide the back of the tin.
      drawBentThomasArm(g, {
        sx: 374,
        sy: 276,
        ex: 420,
        ey: 306,
        hx: 472,
        hy: 306,
        width: 24,
        color: S.shadeHex(P.jumpsuitShade, -0.16),
        seed: 8234,
      });

      // Dented tartan biscuit tin settled snugly into the mossy hedge hollow, lid ajar.
      drawTartanBiscuitTin(g, {
        x: 556,
        y: 314,
        w: 186,
        h: 98,
        lidCrack: 0.52,
        showSacs: true,
        seed: 8240,
      });

      // Near arm bent gently at the elbow, warm bare hand steadying the side of the tin!
      drawBentThomasArm(g, {
        sx: 348,
        sy: 284,
        ex: 384,
        ey: 332,
        hx: 454,
        hy: 330,
        width: 26,
        color: P.jumpsuit,
        seed: 8238,
      });

      paintLive2Foreground(g);
    },
    animate: animateLive2,
  });

  // Panel 2 (hooded): Same hedge hollow & open tartan biscuit tin, but the kneeling hero
  // keeps his hood UP with face lost in hood shadow (before The Helper reveal).
  const live2Hooded = makeCachedPanel({
    paintOnce(g, { w, h }) {
      paintLive2Backdrop(g, w, h);

      // Far bent gloved arm guiding the far side of the tin into the hedge hollow.
      drawBentThomasArm(g, {
        sx: 378,
        sy: 272,
        ex: 422,
        ey: 304,
        hx: 470,
        hy: 306,
        width: 22,
        color: S.shadeHex(P.jumpsuitShade, -0.16),
        seed: 8234,
        gloved: true,
      });

      // Kneeling hero: reuse the kneeling legs with `drawHeroBackSilhouette` (`hood-shadow`)
      // leaning gently forward toward the hedge hollow and clipped along the torso hem.
      g.save();
      g.translate(342, 396);
      g.scale(1.54, 1.54);

      drawKneelingLegs(g, {
        lightDir: { x: -0.35, y: -0.92 },
        rimColor: P.dawn,
        seed: 8230,
      });

      // Soft hip bridge so the leaning torso joins the bent kneeling thigh seamlessly.
      paintShape(g, ellipsePoints(0, -40, 23, 14, 16), {
        color: P.jumpsuit,
        lightDir: { x: -0.35, y: -0.92 },
        light: 0.2,
        shadow: 0.34,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: 8231,
      });

      if (S.cutsceneArt && S.cutsceneArt.drawHeroBackSilhouette) {
        g.save();
        g.translate(0, -42);
        g.rotate(0.08);
        g.translate(0, 42);
        g.beginPath();
        g.moveTo(-80, -240);
        g.lineTo(80, -240);
        g.lineTo(80, -42);
        g.lineTo(24, -42);
        g.quadraticCurveTo(0, -34, -24, -42);
        g.lineTo(-80, -42);
        g.closePath();
        g.clip();
        S.cutsceneArt.drawHeroBackSilhouette(g, {
          x: 0,
          y: 0,
          scale: 1,
          facing: 1,
          headTilt: 0.22,
          mode: 'hood-shadow',
          showWeapon: false,
          shadow: false,
          rimColor: P.dawn,
        });
        g.restore();
      }
      g.restore();

      // FOCAL POINT: Same dented tartan biscuit tin & three sleeping ribboned egg sacs.
      drawTartanBiscuitTin(g, {
        x: 556,
        y: 314,
        w: 186,
        h: 98,
        lidCrack: 0.52,
        showSacs: true,
        seed: 8240,
      });

      // Rounded jumpsuit shoulder cap blending the near sleeve smoothly into the leaning torso.
      paintShape(g, ellipsePoints(342, 280, 17, 19, 14), {
        color: P.jumpsuit,
        lightDir: { x: -0.35, y: -0.92 },
        light: 0.22,
        shadow: 0.34,
        strokes: 3,
        innerShadow: 0,
        rim: 0,
        seed: 8237,
      });

      // Near bent arm & charcoal work glove steadying the tin in the mossy hollow.
      drawBentThomasArm(g, {
        sx: 342,
        sy: 280,
        ex: 382,
        ey: 328,
        hx: 448,
        hy: 330,
        width: 24,
        color: P.jumpsuit,
        seed: 8238,
        gloved: true,
      });

      paintLive2Foreground(g);
    },
    animate: animateLive2,
  });

  // Exquisite dew-hung orb spider web catching spring morning light.
  function drawDewOrbWeb(g, cx, cy, r, spokes, rings, seed) {
    const rng = S.createRng(seed);
    g.save();
    g.translate(cx, cy);

    lightPool(g, 0, 0, r * 1.15, r * 1.15, P.dawn, 0.18);

    const angles = [];
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 + rng.range(-0.08, 0.08);
      angles.push(a);
      const len = r * rng.range(0.92, 1.18);
      g.strokeStyle = S.rgba(P.bone, 0.68);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      g.stroke();
    }

    for (let k = 1; k <= rings; k++) {
      const rk = (k / rings) * r * 0.94;
      g.strokeStyle = S.rgba(k % 2 === 0 ? P.dawn : P.bone, 0.72);
      g.lineWidth = 1.15;
      for (let i = 0; i < spokes; i++) {
        const a0 = angles[i];
        const a1 = angles[(i + 1) % spokes];
        const x0 = Math.cos(a0) * rk;
        const y0 = Math.sin(a0) * rk;
        const x1 = Math.cos(a1) * rk;
        const y1 = Math.sin(a1) * rk;
        const mx = (x0 + x1) * 0.45;
        const my = (y0 + y1) * 0.45 + 2.5;
        g.beginPath();
        g.moveTo(x0, y0);
        g.quadraticCurveTo(mx, my, x1, y1);
        g.stroke();

        if (k >= 2 && rng.next() < 0.56) {
          const dr = rng.range(1.7, 3.4);
          g.fillStyle = S.rgba(P.bone, 0.92);
          g.beginPath();
          g.arc(mx, my, dr, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = S.rgba(P.dawn, 0.75);
          g.beginPath();
          g.arc(mx - dr * 0.3, my - dr * 0.3, dr * 0.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    g.restore();
  }

  // Panel 3: Spring — the hedge shining with dew-hung webs in morning light;
  // Ashworth House behind, its windows sparkling clean.
  const live3 = makeCachedPanel({
    paintOnce(g, { w, h }) {
      const horizonY = 296;
      paintSpringSky(g, w, horizonY, 8301);
      lightPool(g, 240, 120, 320, 180, P.dawn, 0.42);

      paintShape(g, rectPoints(0, horizonY - 12, w, h - horizonY + 12), {
        color: S.mixHex(P.moss, P.dawn, 0.24),
        lightDir: { x: -0.35, y: -0.92 },
        light: 0.28,
        shadow: 0.32,
        strokes: 10,
        innerShadow: 0,
        rim: 0,
        seed: 8302,
      });

      // Garden path leading softly across the bright spring lawn toward the clean house.
      paintShape(g, [[498, h], [612, h], [568, 296], [528, 296]], {
        color: S.mixHex(P.linen, P.taupe, 0.38),
        lightDir: { x: -0.3, y: -0.9 },
        light: 0.2,
        shadow: 0.28,
        strokes: 5,
        innerShadow: 0,
        rim: 0,
        seed: 8304,
      });

      // Organic sunlit garden trees behind the house.
      for (const [tx, ty, rx, ry] of [
        [372, 248, 76, 60],
        [724, 246, 88, 68],
      ]) {
        drawFoliageCluster(g, {
          cx: tx,
          cy: ty,
          rx,
          ry,
          color: S.mixHex(P.moss, P.sky, 0.16),
          lightDir: { x: -0.4, y: -0.9 },
          rimColor: P.dawn,
          seed: 8305 + tx,
        });
      }

      // Sunlit glass greenhouse leaning cleanly on the east side of the house.
      paintShape(g, [[664, 212], [728, 228], [728, 294], [664, 294]], {
        color: S.mixHex(P.sky, P.bone, 0.56),
        lightDir: { x: -0.4, y: -0.9 },
        light: 0.24,
        shadow: 0.16,
        strokes: 4,
        innerShadow: 0,
        rim: 0,
        seed: 8308,
      });
      g.strokeStyle = S.rgba(P.bone, 0.8);
      g.lineWidth = 1.6;
      g.strokeRect(664, 228, 64, 66);

      // ASHWORTH HOUSE cleanly sunlit in the distance — clear bright windows, no cobwebs!
      drawAshworthHouse(g, {
        cx: 548,
        groundY: 296,
        scale: 0.66,
        atticLit: false,
        otherWindowsLit: false,
        lanternLit: false,
        cleanDaylight: true,
        seed: 8310,
      });

      S.light.beam(g, [[0, 0], [340, 0], [720, h], [180, h]], P.dawn, 0.18);

      // FOREGROUND: Lush scalloped spring hedge framing left, bottom, and right edges!
      for (const [hx, hy, rx, ry, col] of [
        [-18, 240, 174, 168, S.shadeHex(P.moss, -0.22)],
        [106, 344, 188, 126, S.shadeHex(P.moss, -0.14)],
        [264, 424, 178, 102, P.moss],
        [766, 396, 170, 124, S.shadeHex(P.moss, -0.16)],
        [886, 240, 132, 170, S.shadeHex(P.moss, -0.24)],
      ]) {
        drawFoliageCluster(g, {
          cx: hx,
          cy: hy,
          rx,
          ry,
          color: col,
          lightDir: { x: -0.4, y: -0.9 },
          rimColor: P.dawn,
          seed: 8320 + hx + hy,
        });
      }

      // Foreground hedge branches anchoring the shining morning webs.
      wobblyStroke(g, [[0, 96], [156, 136], [268, 192]], S.shadeHex(P.walnut, -0.2), 5.5, 8330, 1.4);
      wobblyStroke(g, [[84, 348], [218, 286], [342, 318]], S.shadeHex(P.walnut, -0.22), 5, 8331, 1.3);
      wobblyStroke(g, [[w, 136], [790, 172], [712, 232]], S.shadeHex(P.walnut, -0.22), 5, 8332, 1.3);

      const leafRng = S.createRng(8335);
      for (const [lx, ly] of [
        [130, 126], [192, 152], [244, 184], [140, 312], [218, 282], [295, 304],
        [776, 176], [728, 218], [824, 246], [88, 212], [336, 360], [748, 340],
      ]) {
        drawCurvedLeaf(g, {
          x: lx,
          y: ly,
          len: 32,
          wid: 12,
          angle: leafRng.range(-0.9, 0.9),
          color: S.mixHex(P.moss, P.dawn, 0.28),
        });
      }
      for (const [bx, by] of [[156, 136], [260, 194], [214, 290], [750, 200], [804, 276], [116, 298]]) {
        g.fillStyle = P.bone;
        g.beginPath();
        g.arc(bx, by, 5.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = P.amber;
        g.beginPath();
        g.arc(bx, by, 2.2, 0, Math.PI * 2);
        g.fill();
      }

      // Four shining dew-hung orb webs strung across the foreground hedge!
      drawDewOrbWeb(g, 192, 212, 96, 11, 6, 8350);
      drawDewOrbWeb(g, 296, 302, 68, 9, 5, 8360);
      drawDewOrbWeb(g, 796, 252, 82, 10, 5, 8370);
      drawDewOrbWeb(g, 92, 128, 56, 8, 4, 8380);
    },
    animate(g, t) {
      const glints = [
        [164, 188, 0.0],
        [224, 232, 1.1],
        [182, 248, 2.3],
        [284, 286, 0.7],
        [324, 314, 1.9],
        [776, 230, 0.4],
        [818, 268, 1.6],
        [104, 118, 2.7],
      ];
      for (const [gx, gy, ph] of glints) {
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + ph), 3);
        if (tw > 0.12) {
          S.light.glow(g, gx, gy, 14 + tw * 10, P.bone, 0.58 * tw);
          g.strokeStyle = S.rgba(P.bone, 0.78 * tw);
          g.lineWidth = 1.4;
          const arm = 4 + tw * 5;
          g.beginPath();
          g.moveTo(gx - arm, gy);
          g.lineTo(gx + arm, gy);
          g.moveTo(gx, gy - arm);
          g.lineTo(gx, gy + arm);
          g.stroke();
        }
      }
      drawMotes(g, t, 18, { x: 80, y: 40, w: 740, h: 330 }, P.dawn, 8399);
    },
  });

  // Panel 4: A.'s last note, pinned on the tartan tin's lid, in her blue-black hand:
  // "They only wanted somewhere warm. So did I."
  const live4 = makeCachedPanel({
    hasText: true,
    paintOnce(g, { w, h }) {
      paintBackdropSlab(
        g,
        w,
        h,
        S.shadeHex(P.moss, -0.24),
        S.shadeHex(P.umber, -0.18),
        8401,
        90,
        0.1
      );
      const mossRng = S.createRng(8402);
      for (let i = 0; i < 42; i++) {
        const mx = mossRng.range(-20, w + 20);
        const my = mossRng.range(-20, h + 20);
        g.fillStyle = S.rgba(
          i % 3 === 0 ? S.mixHex(P.moss, P.dawn, 0.34) : P.moss,
          mossRng.range(0.18, 0.42)
        );
        g.beginPath();
        g.ellipse(mx, my, mossRng.range(18, 52), mossRng.range(12, 30), mossRng.range(0, Math.PI), 0, Math.PI * 2);
        g.fill();
      }

      // Graceful curved spring leaves & clover blossoms peeking from beneath the tin.
      for (const [lx, ly, ang] of [
        [114, 122, -0.52], [96, 336, 0.42], [794, 144, 0.58], [784, 344, -0.35],
        [236, 56, 0.22], [684, 68, -0.4], [108, 228, -0.2], [798, 242, 0.25],
      ]) {
        drawCurvedLeaf(g, {
          x: lx,
          y: ly,
          len: 52,
          wid: 18,
          angle: ang,
          color: S.mixHex(P.moss, P.dawn, 0.24),
        });
      }
      for (const [bx, by] of [[126, 168], [768, 186], [792, 304], [128, 308]]) {
        g.fillStyle = P.bone;
        g.beginPath();
        g.arc(bx, by, 7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = P.amber;
        g.beginPath();
        g.arc(bx, by, 2.8, 0, Math.PI * 2);
        g.fill();
      }

      // Overhead close-up of the CLOSED DENTED TARTAN SHORTBREAD BISCUIT TIN!
      g.save();
      g.translate(450, 214);
      g.rotate(-0.024);

      const tw = 602;
      const th = 342;
      softShadow(g, 10, 16, tw * 0.53, th * 0.53, 0.62);

      paintShape(g, roundedRectPoints(-tw / 2 - 8, -th / 2 - 8, tw + 16, th + 16, 26), {
        color: P.brass,
        lightDir: { x: -0.35, y: -0.92 },
        light: 0.32,
        shadow: 0.42,
        strokes: 9,
        innerShadow: 0,
        rim: 0,
        seed: 8410,
      });

      const lidPts = roundedRectPoints(-tw / 2, -th / 2, tw, th, 20);
      g.save();
      wobblyPath(g, lidPts, { wobble: 0.9, seed: 8412 });
      g.clip();
      fillTartanPlaid(g, -tw / 2 - 8, -th / 2 - 8, tw + 16, th + 16, 1.45);
      const metalSheen = g.createLinearGradient(-tw / 2, -th / 2, tw / 2, th / 2);
      metalSheen.addColorStop(0, S.rgba(P.dawn, 0.28));
      metalSheen.addColorStop(0.45, S.rgba(P.bone, 0.06));
      metalSheen.addColorStop(1, S.rgba(P.soot, 0.34));
      g.fillStyle = metalSheen;
      g.fillRect(-tw / 2, -th / 2, tw, th);

      for (const [dx, dy, ang] of [[-232, -114, -0.4], [238, 110, 0.5]]) {
        g.fillStyle = S.rgba(P.soot, 0.26);
        g.beginPath();
        g.ellipse(dx, dy, 28, 12, ang, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = S.rgba(P.dawn, 0.36);
        g.lineWidth = 1.8;
        g.beginPath();
        g.ellipse(dx - 2, dy - 2, 24, 9, ang, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      }
      g.restore();

      wobblyStroke(
        g,
        roundedRectPoints(-tw / 2 + 12, -th / 2 + 12, tw - 24, th - 24, 14),
        S.rgba(P.brass, 0.72),
        2.2,
        8415,
        0.5,
        true
      );
      wobblyStroke(
        g,
        [[-tw / 2 + 20, -th / 2 - 5], [tw / 2 - 20, -th / 2 - 5]],
        S.rgba(P.bone, 0.62),
        2.2,
        8416,
        0.5
      );

      for (const [dx, dy, dr] of [[-252, 82, 4.2], [250, -80, 3.6], [228, -132, 2.8]]) {
        g.fillStyle = S.rgba(P.bone, 0.78);
        g.beginPath();
        g.arc(dx, dy, dr, 0, Math.PI * 2);
        g.fill();
      }

      // AGATHA'S LAST NOTE pinned neatly onto the tin's lid!
      g.save();
      g.translate(4, 2);
      g.rotate(0.03);
      const nw = 442;
      const nh = 242;
      softShadow(g, 6, 11, nw * 0.52, nh * 0.52, 0.58);
      paintShape(g, roundedRectPoints(-nw / 2, -nh / 2, nw, nh, 4), {
        color: P.bone,
        lightDir: { x: -0.3, y: -0.92 },
        light: 0.14,
        shadow: 0.2,
        strokes: 9,
        innerShadow: 0,
        rim: 0,
        seed: 8420,
      });
      wobblyStroke(
        g,
        [[-nw / 2 + 2, nh / 2 - 2], [-nw / 2 + 2, -nh / 2 + 2], [nw / 2 - 2, -nh / 2 + 2]],
        S.rgba(P.dawn, 0.62),
        1.8,
        8421,
        0.6
      );
      stain(g, 152, 72, 28, P.oak, 8422, 0.12);
      wobblyStroke(g, [[-nw / 2 + 6, 4], [nw / 2 - 6, 4]], S.rgba(P.walnut, 0.16), 1.4, 8423, 0.5);

      softShadow(g, 4, -nh / 2 + 26, 12, 12, 0.45);
      paintShape(g, ellipsePoints(0, -nh / 2 + 22, 11, 11, 16), {
        color: P.brass,
        lightDir: { x: -0.4, y: -0.9 },
        light: 0.4,
        shadow: 0.42,
        strokes: 3,
        rim: 0.4,
        rimColor: P.bone,
        seed: 8425,
      });
      g.fillStyle = S.rgba(P.bone, 0.72);
      g.beginPath();
      g.arc(-3.5, -nh / 2 + 18.5, 2.8, 0, Math.PI * 2);
      g.fill();

      // Exact binding caption text in Agatha's blue-black Caveat hand.
      g.fillStyle = INK_BLUE;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 44px "Caveat", cursive';
      g.fillText('They only wanted', 0, -34);
      g.fillText('somewhere warm.', 0, 20);
      g.font = '700 48px "Caveat", cursive';
      g.fillText('So did I.', 0, 76);
      g.restore();

      g.restore();

      S.light.beam(g, [[0, 0], [380, 0], [820, h], [260, h]], P.dawn, 0.16);
    },
    animate(g, t) {
      const pulse = 0.85 + 0.15 * Math.sin(t * 1.8);
      S.light.glow(g, 450, 204, 260, P.dawn, 0.22 * pulse);
      S.light.glow(g, 454, 114, 34, P.bone, 0.34 * pulse);
      drawMotes(g, t, 14, { x: 140, y: 40, w: 620, h: 330 }, P.dawn, 8499);
    },
  });

  // ══════════════════════════════════════════════════════════════════════
  // SCRAPBOOK 13TH DOUBLE PAGE ("The Helper")
  // Mounted card + soft shadow + 4 walnut photo corners matching pages 1-12
  // ══════════════════════════════════════════════════════════════════════

  function paintScrapbookMountFrame(canvas, tilt, paintContent) {
    if (!canvas) return;
    const W = 720;
    const H = 540;
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, W, H);

    const mx = 52;
    const my = 42;
    const mw = W - mx * 2;
    const mh = H - my * 2;

    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(tilt);

    softShadow(g, 8, 16, mw * 0.52, mh * 0.52, 0.42);
    paintContent(g, mw, mh);
    drawFourPhotoCorners(g, -mw / 2, -mh / 2, mw, mh, 44);
    g.restore();
  }

  function scrapbookDrawing(canvas) {
    paintScrapbookMountFrame(canvas, -0.018, (g, mw, mh) => {
      paintShape(g, roundedRectPoints(-mw / 2, -mh / 2, mw, mh, 6), {
        color: P.bone,
        lightDir: { x: -0.3, y: -0.92 },
        light: 0.14,
        shadow: 0.18,
        strokes: 9,
        innerShadow: 0,
        rim: 0,
        seed: 9101,
      });
      wobblyStroke(
        g,
        [[-mw / 2, -mh / 2], [mw / 2, -mh / 2], [mw / 2, mh / 2], [-mw / 2, mh / 2]],
        S.rgba(P.walnut, 0.45),
        2.2,
        9102,
        0.5,
        true
      );
      stain(g, 195, -135, 42, P.oak, 9103, 0.1);
      g.save();
      g.beginPath();
      g.rect(-mw / 2 + 12, -mh / 2 + 12, mw - 24, mh - 24);
      g.clip();
      drawCrayonHelperArtwork(g, 0, 14, 1.72, 9110);
      g.restore();
    });
  }

  function scrapbookPortrait(canvas) {
    paintScrapbookMountFrame(canvas, 0.018, (g, mw, mh) => {
      paintThomasPhotoPrint(g, { cx: 0, cy: 0, w: mw, h: mh, seed: 9210 });
    });
  }

  // ══════════════════════════════════════════════════════════════════════
  // CREDITS BACKDROP (Cached soft dawn wash + slow two-layer parallax dust)
  // Stays translucent over the clean house map with every room warm underneath.
  // ══════════════════════════════════════════════════════════════════════

  let creditsWashCache = null;

  function ensureCreditsWashCache() {
    if (creditsWashCache) return creditsWashCache;
    const W = 1920;
    const H = 1080;
    creditsWashCache = S.makeCanvas(W, H);
    const g = creditsWashCache.getContext('2d');

    // Warm dawn atmospheric veil over the live clean house map.
    const base = g.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, S.rgba(P.amber, 0.1));
    base.addColorStop(0.5, S.rgba(P.umber, 0.24));
    base.addColorStop(1, S.rgba(P.soot, 0.36));
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);

    // Soft center column reading scrim so cream #E8DCC6 & dawn #FFC98A credits
    // stay crisp over the architectural ink lines without hiding the warm rooms.
    const colScrim = g.createLinearGradient(W * 0.12, 0, W * 0.88, 0);
    colScrim.addColorStop(0, S.rgba(P.soot, 0.14));
    colScrim.addColorStop(0.26, S.rgba(P.soot, 0.42));
    colScrim.addColorStop(0.5, S.rgba(P.soot, 0.5));
    colScrim.addColorStop(0.74, S.rgba(P.soot, 0.42));
    colScrim.addColorStop(1, S.rgba(P.soot, 0.14));
    g.fillStyle = colScrim;
    g.fillRect(0, 0, W, H);

    // Three warm painterly dawn washes grazing the outer rooms & corners.
    lightPool(g, 340, 220, 660, 440, P.dawn, 0.24);
    lightPool(g, 1560, 300, 680, 450, P.amber, 0.22);
    lightPool(g, 960, 980, 780, 360, P.dawn, 0.16);

    return creditsWashCache;
  }

  const CREDITS_DUST = (() => {
    const rng = S.createRng(9901);
    const layers = [[], []];
    for (let layer = 0; layer < 2; layer++) {
      const count = layer === 0 ? 50 : 34;
      for (let i = 0; i < count; i++) {
        layers[layer].push({
          x: rng.range(0, 1920),
          y: rng.range(0, 1180),
          r: layer === 0 ? rng.range(1.4, 2.6) : rng.range(2.6, 4.4),
          speed: layer === 0 ? rng.range(6.5, 10.5) : rng.range(14, 21),
          swayAmp: layer === 0 ? rng.range(10, 22) : rng.range(18, 36),
          swayFreq: rng.range(0.18, 0.38),
          phase: rng.range(0, Math.PI * 2),
          alpha: layer === 0 ? rng.range(0.16, 0.32) : rng.range(0.22, 0.42),
          warm: rng.next() > 0.38,
        });
      }
    }
    return layers;
  })();

  function creditsBackdrop(g, time = 0) {
    g.clearRect(0, 0, 1920, 1080);
    g.drawImage(ensureCreditsWashCache(), 0, 0);

    for (let layer = 0; layer < 2; layer++) {
      const motes = CREDITS_DUST[layer];
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const y = ((m.y - time * m.speed) % 1180 + 1180) % 1180 - 50;
        const x = m.x + Math.sin(time * m.swayFreq + m.phase) * m.swayAmp;
        const twinkle = 0.72 + 0.28 * Math.sin(time * 0.9 + m.phase);
        const col = m.warm ? P.dawn : P.bone;

        if (layer === 1) {
          g.fillStyle = S.rgba(P.amber, m.alpha * 0.24 * twinkle);
          g.beginPath();
          g.arc(x, y, m.r * 2.4, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = S.rgba(col, m.alpha * twinkle);
        g.beginPath();
        g.arc(x, y, m.r, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // ── Public Exports ────────────────────────────────────────────────────

  S.endingArt = {
    clean1,
    clean2,
    clean3,
    clean4A,
    clean4B,
    helper1,
    helper2,
    helper3,
    helper4,
    live1,
    live2,
    live1Hooded,
    live2Hooded,
    live3,
    live4,
    scrapbookPortrait,
    scrapbookDrawing,
    creditsBackdrop,
  };
})();
