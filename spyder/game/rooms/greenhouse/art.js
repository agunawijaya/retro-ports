/*
 * Spyder — Room 14, the Greenhouse: painting, light and glow.
 *
 * The logic is in room.js (vertical 1920 × 2160 world, 19 platforms, 10 webs,
 * 6 falling pots on the upper gallery edge, 5 ordinary sacs and the 3 dormant
 * marked sacs). This file paints the two cached states ('dirty' and 'clean')
 * in tall strips, draws the live falling pots, the three ribbon-tagged sacs,
 * the bottom-up glass clearing and the unfurling plants during the makeover,
 * and drives the daylight and green-enamel grow-lamp lighting.
 *
 * The Greenhouse is the only room in the house lit by day: pale overcast
 * grey-white through grimy, moss-filmed glass while dirty, clearing pane by
 * pane from the bottom up into crisp blue-white and golden morning light.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const { paintShape, rectPoints, softShadow, stain } = S.paint;

  // ── Layout (must match room.js) ───────────────────────────────────────

  const W = 1920;
  const H = 2160;
  const CEILING = 110;
  const FLOOR = 2015;
  const WALL_X = 304; // house brick wall on the left
  const GLASS_X0 = 280;
  const GLASS_X1 = 1888;
  const EAVE_Y = 390; // where the pitched lean-to roof meets the right glass wall
  const SILL_Y = 1896; // low brick dwarf wall at the foot of the glass panes

  // Glazing grid: mullions and overlapping horizontal lap-glass transoms.
  const MULLIONS = [304, 476, 650, 824, 998, 1172, 1346, 1520, 1704, 1888];
  const TRANSOMS = [240, 390, 556, 722, 888, 1054, 1220, 1386, 1552, 1718, 1896];

  const GROW_LAMP = { x: 436, y: 1658, bracketX: 416, bracketY: 1636 };

  // Exact platform coordinates from room.js.
  const BENCH = { x0: 220, x1: 640, y: 1890, h: 20 };
  const LEFT_TIERS = [
    { x0: 60, x1: 420, y: 1760, h: 18 },
    { x0: 60, x1: 420, y: 1630, h: 18 },
    { x0: 60, x1: 420, y: 1500, h: 18 },
  ];
  const RIGHT_TIERS = [
    { x0: 1500, x1: 1860, y: 1870, h: 18 },
    { x0: 1500, x1: 1860, y: 1740, h: 18 },
    { x0: 1500, x1: 1860, y: 1610, h: 18 },
    { x0: 1500, x1: 1860, y: 1490, h: 18 },
  ];
  const WALKWAY = { x0: 560, x1: 1360, y: 1400, h: 22 };
  const PLANTERS = [
    { x0: 520, x1: 660, y: 1270, h: 28, chainY: 1162 },
    { x0: 1260, x1: 1400, y: 1270, h: 28, chainY: 1162 },
  ];
  const GALLERY_L = { x0: 80, x1: 700, y: 1140, h: 24 };
  const GALLERY_R = { x0: 1220, x1: 1840, y: 1140, h: 24 };
  const TRELLIS = {
    x0: 860,
    x1: 1060,
    rungs: [1010, 880, 750],
    topY: 620,
    bottomY: 1400,
  };
  const CATWALK = { x0: 520, x1: 1400, y: 620, h: 20 };
  const RIDGE_LEDGE = { x0: 820, x1: 1100, y: 490, h: 18 };

  // Side: -1 places the tag to the left of the sac; 0 places it centered right
  // below the middle sac (between the trellis posts, clear of the sunflower stalk).
  const MARKED_SACS = [
    { x: 300, y: 1080, side: -1 },
    { x: 960, y: 1080, side: 0 },
    { x: 1600, y: 1080, side: -1 },
  ];

  // Everything mixed strictly from the palette.
  const TONE = {
    brick: S.mixHex(P.rust, P.taupe, 0.36),
    brickClean: S.mixHex(P.rust, P.oak, 0.28),
    mortar: S.mixHex(P.taupe, P.linen, 0.35),
    stone: S.mixHex(P.taupe, P.linen, 0.24),
    ironWhite: S.mixHex(P.bone, P.linen, 0.32),
    ironDirty: S.mixHex(S.mixHex(P.bone, P.taupe, 0.48), P.moss, 0.14),
    ironDark: S.mixHex(P.soot, P.gear, 0.42),
    ironRust: S.mixHex(P.gear, P.rust, 0.35),
    wood: S.mixHex(P.walnut, P.oak, 0.48),
    woodLight: S.mixHex(P.oak, P.linen, 0.22),
    terracotta: S.mixHex(P.rust, P.ember, 0.26),
    terracottaDark: S.mixHex(P.rust, P.walnut, 0.42),
    soil: S.mixHex(P.umber, P.soot, 0.45),
    enamel: S.mixHex(P.moss, P.umber, 0.22),
    enamelRim: S.mixHex(P.moss, P.linen, 0.28),
    vineDead: S.mixHex(P.walnut, P.umber, 0.35),
    leafDead: S.mixHex(P.oak, P.walnut, 0.45),
    leafClean: S.mixHex(P.moss, P.oak, 0.16),
    leafBright: S.mixHex(P.moss, P.linen, 0.24),
    ribbon: S.mixHex(P.rust, P.ember, 0.28),
    ribbonFade: S.mixHex(S.mixHex(P.rust, P.ember, 0.22), P.linen, 0.26),
    paper: S.mixHex(P.bone, P.linen, 0.38),
    ink: S.mixHex(P.soot, P.moon, 0.22),
    skyDirtyTop: S.mixHex(P.moon, P.taupe, 0.46),
    skyDirtyBot: S.mixHex(P.taupe, P.moss, 0.36),
    skyCleanTop: S.mixHex(P.sky, P.bone, 0.28),
    skyCleanBot: S.mixHex(P.bone, P.dawn, 0.44),
  };

  const aged = (hex, clean, k = 1) => (clean ? hex : S.mixHex(S.shadeHex(hex, -0.14 * k), P.taupe, 0.2 * k));

  // Large flat shapes get no blur filter at all to avoid GPU stalls on a 2160 px room.
  const flat = { innerShadow: 0, rim: 0 };
  const LIGHT_DIR = { x: 0.35, y: -0.94 };

  // Roof slope from (GLASS_X0, CEILING) across the ridge to (GLASS_X1, EAVE_Y).
  function roofTopY(x) {
    if (x <= 960) return S.lerp(CEILING + 24, CEILING, S.clamp((x - GLASS_X0) / (960 - GLASS_X0), 0, 1));
    return S.lerp(CEILING, EAVE_Y, S.clamp((x - 960) / (GLASS_X1 - 960), 0, 1));
  }

  function polyPath(g, pts) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
  }

  function litBevel(g, x0, y, x1, clean, alpha = 0.28) {
    g.strokeStyle = S.rgba(clean ? P.bone : P.linen, alpha);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0, y + 1.5);
    g.lineTo(x1, y + 1.5);
    g.stroke();
  }

  function darkBevel(g, x0, y, x1, alpha = 0.5) {
    g.strokeStyle = S.rgba(P.soot, alpha);
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x1, y);
    g.stroke();
  }

  // ── Cached strips & prop sprites (built once, blitted per frame) ──────

  const cache = {
    skyDirty: null,
    skyClean: null,
    dirtyGlassStrip: null,
    potSprites: new Map(),
    noise: S.createNoise(2014),
    inMakeover: false,
  };

  // The Greenhouse's own ordinary sacs (tagged `greenhouse` in room.js) draw no
  // lingering husk once done, and none during the makeover. Sacs in every other
  // room carry no tag and draw exactly as before.
  const origEggDraw = S.spiders?.EggSac?.prototype?.draw;
  if (origEggDraw && !origEggDraw._greenhouseGuard) {
    S.spiders.EggSac.prototype.draw = function (ctx, t) {
      if (this.greenhouse && (this.done || cache.inMakeover)) return;
      return origEggDraw.call(this, ctx, t);
    };
    S.spiders.EggSac.prototype.draw._greenhouseGuard = true;
  }

  function ensureSkyStrips() {
    if (cache.skyDirty && cache.skyClean) return;
    cache.skyDirty = paintSkyStrip(false);
    cache.skyClean = paintSkyStrip(true);
  }

  function paintSkyStrip(clean) {
    const c = S.makeCanvas(W, H);
    const g = c.getContext('2d');

    // Daylight sky gradient spanning the full lean-to height.
    const sky = g.createLinearGradient(0, CEILING, 0, SILL_Y);
    if (clean) {
      sky.addColorStop(0, TONE.skyCleanTop);
      sky.addColorStop(0.5, S.mixHex(P.sky, P.bone, 0.46));
      sky.addColorStop(0.8, TONE.skyCleanBot);
      sky.addColorStop(1, S.mixHex(P.dawn, P.moss, 0.34));
    } else {
      sky.addColorStop(0, TONE.skyDirtyTop);
      sky.addColorStop(0.52, S.mixHex(P.moon, P.taupe, 0.42));
      sky.addColorStop(0.82, TONE.skyDirtyBot);
      sky.addColorStop(1, S.mixHex(P.umber, P.moss, 0.42));
    }
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);

    // Soft clouds / overcast bands in the upper sky.
    const rng = S.createRng(clean ? 20011 : 20012);
    for (let i = 0; i < 18; i++) {
      const cx = rng.range(320, 1840);
      const cy = rng.range(160, 1180);
      const rx = rng.range(140, 320);
      const ry = rng.range(28, 68);
      const cloud = g.createRadialGradient(cx, cy, 10, cx, cy, rx);
      const col = clean ? P.bone : S.mixHex(P.linen, P.taupe, 0.45);
      cloud.addColorStop(0, S.rgba(col, clean ? 0.34 : 0.24));
      cloud.addColorStop(1, S.rgba(col, 0));
      g.fillStyle = cloud;
      g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    }

    // Distant garden trees and yew hedge seen softly beyond the glass.
    const treeCol = clean ? S.mixHex(P.moss, P.sky, 0.34) : S.mixHex(P.taupe, P.moss, 0.36);
    g.fillStyle = S.rgba(treeCol, clean ? 0.46 : 0.42);
    g.beginPath();
    g.moveTo(GLASS_X0, SILL_Y);
    for (let x = GLASS_X0; x <= GLASS_X1; x += 28) {
      const hill = 1480 + Math.sin(x * 0.0055) * 90 + Math.cos(x * 0.017) * 42;
      g.lineTo(x, hill);
    }
    g.lineTo(GLASS_X1, SILL_Y);
    g.closePath();
    g.fill();

    // Closer garden hedge & old apple tree branches outside the glass.
    const hedgeCol = clean ? S.mixHex(P.moss, P.oak, 0.22) : S.mixHex(P.umber, P.moss, 0.38);
    g.fillStyle = S.rgba(hedgeCol, clean ? 0.6 : 0.52);
    g.beginPath();
    g.moveTo(GLASS_X0, SILL_Y);
    for (let x = GLASS_X0; x <= GLASS_X1; x += 20) {
      const hY = 1690 + Math.sin(x * 0.012 + 1.2) * 34 + Math.cos(x * 0.035) * 14;
      g.lineTo(x, hY);
    }
    g.lineTo(GLASS_X1, SILL_Y);
    g.closePath();
    g.fill();

    // Bare or leafed garden tree boughs reaching past the upper right panes.
    g.strokeStyle = S.rgba(clean ? S.mixHex(P.walnut, P.oak, 0.4) : P.walnut, 0.35);
    g.lineCap = 'round';
    for (const [x0, y0, x1, y1, x2, y2, w] of [
      [1860, 960, 1640, 820, 1440, 680, 14],
      [1640, 820, 1520, 790, 1390, 810, 8],
      [1720, 870, 1610, 690, 1510, 560, 9],
      [1860, 1340, 1680, 1230, 1540, 1170, 12],
    ]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x1, y1, x2, y2);
      g.stroke();
    }
    return c;
  }

  // A cached strip of the dirty glass grime and mullions so `drawProps` can
  // peel it away pane-row by pane-row from the bottom up during `mk.glass`.
  function ensureDirtyGlassStrip() {
    if (cache.dirtyGlassStrip) return cache.dirtyGlassStrip;
    ensureSkyStrips();
    const c = S.makeCanvas(W, H);
    const g = c.getContext('2d');
    g.save();
    clipGlassEnvelope(g);
    g.drawImage(cache.skyDirty, 0, 0);
    paintGlassPanesAndBars(g, false);
    g.restore();
    cache.dirtyGlassStrip = c;
    return c;
  }

  function clipGlassEnvelope(g) {
    g.beginPath();
    g.moveTo(GLASS_X0, roofTopY(GLASS_X0));
    g.lineTo(960, CEILING);
    g.lineTo(GLASS_X1, EAVE_Y);
    g.lineTo(GLASS_X1, SILL_Y);
    g.lineTo(GLASS_X0, SILL_Y);
    g.closePath();
    g.clip();
  }

  // ── Back layer: brick wall, kitchen windows, glass lean-to, brick path ──

  function paintBack(g, clean) {
    ensureSkyStrips();

    // Dark timber/brick framing surround at top and right margins.
    paintShape(g, rectPoints(0, 0, W, H), {
      color: aged(P.umber, clean),
      lightDir: LIGHT_DIR,
      light: 0.08,
      shadow: 0.25,
      strokes: 5,
      wobble: 0,
      seed: 20101,
      ...flat,
    });

    // The daylight sky and garden behind the glass panes.
    g.save();
    clipGlassEnvelope(g);
    g.drawImage(clean ? cache.skyClean : cache.skyDirty, 0, 0);
    paintGlassPanesAndBars(g, clean);
    g.restore();

    // Low brick dwarf wall under the glass (y: SILL_Y..FLOOR) & right brick pier.
    paintDwarfWallAndPier(g, clean);

    // House brick wall on the left (x: 0..WALL_X) with two windows & wall props.
    paintHouseBrickWall(g, clean);

    // Upper gallery structural brick & cast-iron wall band across y = 1140,
    // plus the iron vine-beam at y = 1068 where the three marked sacs hang.
    paintGalleryBackGirder(g, clean);

    // Herringbone & running-bond brick path floor (y: FLOOR..H).
    paintBrickPath(g, clean);
  }

  function paintGlassPanesAndBars(g, clean) {
    const rng = S.createRng(clean ? 20110 : 20111);

    // Individual glass panes between mullions and transoms.
    for (let xi = 0; xi < MULLIONS.length - 1; xi++) {
      const x0 = MULLIONS[xi];
      const x1 = MULLIONS[xi + 1];
      const pw = x1 - x0;
      const topLimit = Math.min(roofTopY(x0), roofTopY(x1));
      for (let yi = 0; yi < TRANSOMS.length; yi++) {
        const y0 = yi === 0 ? topLimit : TRANSOMS[yi - 1];
        const y1 = TRANSOMS[yi];
        if (y1 <= topLimit + 4) continue;
        const ph = y1 - y0;

        // Subtle tint per pane so it reads as hand-set horticultural glass.
        const paneTint = clean
          ? S.rgba(rng.chance(0.5) ? P.bone : P.sky, rng.range(0.08, 0.18))
          : S.rgba(rng.chance(0.55) ? P.umber : P.moss, rng.range(0.24, 0.38));
        g.fillStyle = paneTint;
        g.fillRect(x0 + 4, y0 + 3, pw - 8, ph - 5);

        // Overlapping lap-glass seam shadow & moss/algal lip at the bottom of each pane.
        const lapGrad = g.createLinearGradient(0, y1 - 36, 0, y1);
        if (clean) {
          lapGrad.addColorStop(0, S.rgba(P.bone, 0));
          lapGrad.addColorStop(1, S.rgba(P.bone, 0.24));
        } else {
          lapGrad.addColorStop(0, S.rgba(P.moss, 0));
          lapGrad.addColorStop(0.55, S.rgba(S.mixHex(P.moss, P.umber, 0.4), 0.28));
          lapGrad.addColorStop(1, S.rgba(S.mixHex(P.moss, P.soot, 0.5), 0.56));
        }
        g.fillStyle = lapGrad;
        g.fillRect(x0 + 4, y1 - 36, pw - 8, 36);

        // Diagonal daylight reflection sheen across panes.
        if (clean || rng.chance(0.45)) {
          g.fillStyle = S.rgba(P.bone, clean ? 0.2 : 0.08);
          g.beginPath();
          g.moveTo(x0 + 14, y0 + 10);
          g.lineTo(x0 + 52, y0 + 10);
          g.lineTo(x0 + 24, y1 - 12);
          g.lineTo(x0 + 8, y1 - 12);
          g.closePath();
          g.fill();
        }

        // Dirty state: corner moss grime, condensation drip trails and cracked panes.
        if (!clean) {
          // Corner grime pockets where spiders lurk.
          g.fillStyle = S.rgba(S.mixHex(P.umber, P.moss, 0.45), 0.3);
          g.beginPath();
          g.moveTo(x0 + 4, y0 + 3);
          g.lineTo(x0 + 34, y0 + 3);
          g.lineTo(x0 + 4, y0 + 32);
          g.closePath();
          g.fill();

          const drips = 2 + ((xi + yi) % 3);
          g.fillStyle = S.rgba(P.linen, 0.13);
          for (let d = 0; d < drips; d++) {
            const dx = x0 + rng.range(14, pw - 16);
            const dh = rng.range(38, ph - 16);
            g.fillRect(dx, y0 + 6, 1.8, dh);
          }
          if ((xi * 7 + yi * 3) % 11 === 0) {
            g.strokeStyle = S.rgba(P.soot, 0.45);
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(x0 + 6, y0 + 24);
            g.lineTo(x0 + 34, y0 + 42);
            g.lineTo(x0 + 62, y0 + 14);
            g.stroke();
          }
        }
      }
    }

    // Iron roof trusses & curved Victorian spandrel brackets behind the glazing bars.
    const trussColor = aged(TONE.ironDark, clean);
    g.strokeStyle = trussColor;
    g.lineWidth = 8;
    for (const tx of [476, 824, 1172, 1520]) {
      const ty = roofTopY(tx);
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(tx, SILL_Y);
      g.stroke();
      // Decorative cast-iron haunch arch and spandrel ring at the roof pitch.
      g.lineWidth = 4;
      g.beginPath();
      g.arc(tx + 54, ty + 78, 52, Math.PI * 0.55, Math.PI * 1.45);
      g.stroke();
      g.beginPath();
      g.arc(tx + 24, ty + 48, 14, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 8;
    }

    // Horizontal overlapping glazing transoms (white-painted iron bars).
    const barColor = clean ? TONE.ironWhite : TONE.ironDirty;
    for (const y of TRANSOMS) {
      g.fillStyle = S.rgba(P.soot, 0.35);
      g.fillRect(GLASS_X0, y + 3, GLASS_X1 - GLASS_X0, 4);
      g.fillStyle = barColor;
      g.fillRect(GLASS_X0, y - 3, GLASS_X1 - GLASS_X0, 6);
      litBevel(g, GLASS_X0, y - 3, GLASS_X1, clean, clean ? 0.52 : 0.25);
    }

    // Vertical white-painted iron T-section glazing mullions.
    for (const x of MULLIONS) {
      const topY = roofTopY(x);
      g.fillStyle = S.rgba(P.soot, 0.42);
      g.fillRect(x + 4, topY, 4, SILL_Y - topY);
      g.fillStyle = barColor;
      g.fillRect(x - 4, topY, 8, SILL_Y - topY);
      g.fillStyle = S.rgba(P.bone, clean ? 0.58 : 0.28);
      g.fillRect(x - 4, topY, 2.5, SILL_Y - topY);
      if (!clean) {
        for (let ry = topY + 140; ry < SILL_Y; ry += 330) {
          g.fillStyle = S.rgba(P.rust, 0.38);
          g.fillRect(x - 3, ry, 6, 18);
        }
      }
    }

    // Heavy pitched roof ridge bar and eave beam.
    g.strokeStyle = S.rgba(P.soot, 0.55);
    g.lineWidth = 18;
    g.beginPath();
    g.moveTo(GLASS_X0, roofTopY(GLASS_X0) + 4);
    g.lineTo(960, CEILING + 4);
    g.lineTo(GLASS_X1, EAVE_Y + 4);
    g.stroke();

    g.strokeStyle = barColor;
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(GLASS_X0, roofTopY(GLASS_X0));
    g.lineTo(960, CEILING);
    g.lineTo(GLASS_X1, EAVE_Y);
    g.stroke();

    g.strokeStyle = S.rgba(P.bone, clean ? 0.65 : 0.35);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(GLASS_X0, roofTopY(GLASS_X0) - 4);
    g.lineTo(960, CEILING - 4);
    g.lineTo(GLASS_X1, EAVE_Y - 4);
    g.stroke();

    // Ridge ventilator gear above the ridge vent ledge (x: 820..1100, y: 110..220).
    paintRidgeVentMechanism(g, clean);
  }

  function paintRidgeVentMechanism(g, clean) {
    const iron = aged(TONE.ironDark, clean);
    g.strokeStyle = iron;
    g.lineWidth = 5;
    for (const vx of [860, 960, 1060]) {
      const ry = roofTopY(vx);
      g.beginPath();
      g.moveTo(vx, ry + 6);
      g.lineTo(vx, 490);
      g.stroke();
      g.beginPath();
      g.moveTo(vx, ry + 54);
      g.lineTo(vx + 28, ry + 18);
      g.stroke();
    }
    g.lineWidth = 4;
    g.beginPath();
    g.arc(960, 446, 22, 0, Math.PI * 2);
    g.moveTo(938, 446);
    g.lineTo(982, 446);
    g.moveTo(960, 424);
    g.lineTo(960, 468);
    g.stroke();
  }

  function paintDwarfWallAndPier(g, clean) {
    const brickBase = clean ? TONE.brickClean : TONE.brick;
    paintShape(g, rectPoints(WALL_X, SILL_Y, W - WALL_X, FLOOR - SILL_Y), {
      color: brickBase,
      lightDir: LIGHT_DIR,
      light: 0.14,
      shadow: 0.36,
      strokes: 8,
      strokeAngle: 0,
      wobble: 0.4,
      seed: 20120,
      ...flat,
    });
    // Brick courses on the dwarf wall.
    g.fillStyle = S.rgba(P.soot, clean ? 0.22 : 0.32);
    for (let y = SILL_Y + 26; y < FLOOR; y += 26) {
      g.fillRect(WALL_X, y, GLASS_X1 - WALL_X, 2);
    }

    paintShape(g, rectPoints(GLASS_X1, EAVE_Y, W - GLASS_X1, FLOOR - EAVE_Y), {
      color: S.shadeHex(brickBase, -0.14),
      lightDir: { x: -1, y: -0.3 },
      light: 0.12,
      shadow: 0.4,
      strokes: 7,
      strokeAngle: Math.PI / 2,
      wobble: 0.4,
      seed: 20121,
      ...flat,
    });
    paintShape(g, rectPoints(WALL_X - 4, SILL_Y - 10, GLASS_X1 - WALL_X + 12, 16), {
      color: aged(TONE.stone, clean),
      lightDir: { x: 0, y: -1 },
      light: 0.22,
      shadow: 0.35,
      strokes: 6,
      wobble: 0.4,
      seed: 20122,
      ...flat,
    });
    litBevel(g, WALL_X - 4, SILL_Y - 10, GLASS_X1 + 8, clean, 0.4);
  }

  function paintHouseBrickWall(g, clean) {
    const base = clean ? TONE.brickClean : TONE.brick;
    paintShape(g, rectPoints(0, CEILING, WALL_X, FLOOR - CEILING), {
      color: base,
      lightDir: { x: 0.7, y: -0.7 },
      light: 0.14,
      shadow: 0.38,
      strokes: 9,
      strokeAngle: 0,
      wobble: 0.4,
      seed: 20130,
      ...flat,
    });

    const rng = S.createRng(20131);
    const BW = 64;
    const BH = 28;
    let row = 0;
    for (let y = CEILING + 6; y < FLOOR; y += BH, row++) {
      const offset = (row % 2) * (BW / 2);
      for (let x = -offset; x < WALL_X; x += BW) {
        const w = Math.min(BW - 4, WALL_X - x - 3);
        if (w <= 4) continue;
        const shade = rng.range(-0.14, 0.12);
        g.fillStyle = S.shadeHex(base, shade);
        g.fillRect(x + 2, y + 2, w, BH - 4);
        if (rng.chance(0.28)) {
          g.fillStyle = S.rgba(P.linen, clean ? 0.12 : 0.08);
          g.fillRect(x + 4, y + 3, w - 4, 2);
        }
      }
      g.fillStyle = S.rgba(P.soot, clean ? 0.25 : 0.36);
      g.fillRect(0, y, WALL_X, 2.5);
      g.fillStyle = S.rgba(TONE.mortar, clean ? 0.25 : 0.15);
      g.fillRect(0, y + 2.5, WALL_X, 1.2);
    }

    // Stepped lead flashing and timber wall-plate where the glass lean-to joins the house brick.
    paintShape(g, rectPoints(WALL_X - 18, CEILING, 22, FLOOR - CEILING), {
      color: aged(TONE.ironWhite, clean),
      lightDir: { x: 1, y: 0 },
      light: 0.22,
      shadow: 0.4,
      strokes: 8,
      strokeAngle: Math.PI / 2,
      wobble: 0.3,
      seed: 20132,
      ...flat,
    });
    g.strokeStyle = S.rgba(P.bone, clean ? 0.45 : 0.22);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(WALL_X + 3, CEILING);
    g.lineTo(WALL_X + 3, FLOOR);
    g.stroke();

    if (!clean) {
      stain(g, 140, 560, 95, P.moss, 20133, 0.26);
      stain(g, 160, 1180, 110, P.soot, 20134, 0.24);
      stain(g, 130, 1820, 120, P.moss, 20135, 0.32);
    }

    // Upper window (y: 686..844) and main kitchen window (y: 1226..1440).
    paintHouseWindow(g, 52, 686, 196, 158, clean, false);
    paintHouseWindow(g, 46, 1226, 208, 214, clean, true);

    // Wall details on the house brick wall:
    // 1) Wooden wall thermometer & hanging dried herbs above the upper gallery (y: 940..1020)
    paintWallThermometerAndHerbs(g, clean);
    // 2) Brass garden tap & coiled hose on the lower brick wall (x: 155, y: 1835)
    paintWallHoseReel(g, 140, 1835, clean);
  }

  function paintWallThermometerAndHerbs(g, clean) {
    // Wooden mercury thermometer mounted on the brickwork at (46, 945).
    softShadow(g, 58, 988, 12, 36, 0.35);
    paintShape(g, rectPoints(46, 945, 22, 82), {
      color: aged(TONE.wood, clean),
      lightDir: { x: 1, y: -0.4 },
      light: 0.25,
      shadow: 0.45,
      strokes: 4,
      rim: 0.2,
      innerShadow: 0.2,
      wobble: 0.4,
      seed: 20136,
    });
    g.fillStyle = aged(P.linen, clean);
    g.fillRect(53, 954, 8, 56);
    g.fillStyle = TONE.ribbon;
    g.beginPath();
    g.arc(57, 1014, 4.5, 0, Math.PI * 2);
    g.fill();
    g.fillRect(55.5, clean ? 970 : 988, 3, clean ? 44 : 26);

    // Three upside-down bunches of dried lavender & rosemary hanging from a twine line at y = 936.
    g.strokeStyle = S.rgba(P.linen, 0.45);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(105, 934);
    g.quadraticCurveTo(175, 946, 248, 932);
    g.stroke();

    for (const [hx, hy, col] of [
      [135, 940, S.mixHex(P.plum, P.moss, 0.45)],
      [182, 943, S.mixHex(P.moss, P.oak, 0.4)],
      [226, 938, S.mixHex(P.rust, P.moss, 0.45)],
    ]) {
      g.fillStyle = TONE.ribbonFade;
      g.fillRect(hx - 4, hy, 8, 5);
      g.strokeStyle = aged(col, clean);
      g.lineWidth = 2.2;
      for (let k = -3; k <= 3; k++) {
        g.beginPath();
        g.moveTo(hx, hy + 4);
        g.lineTo(hx + k * 3.5, hy + 38 + Math.abs(k) * 2);
        g.stroke();
      }
    }
  }

  function paintWallHoseReel(g, cx, cy, clean) {
    // Coiled dark-green garden hose on a cast-iron wall bracket above the potting bench.
    softShadow(g, cx + 4, cy + 8, 34, 34, 0.4);
    const hoseCol = aged(S.mixHex(P.moss, P.soot, 0.35), clean);
    g.strokeStyle = hoseCol;
    for (const r of [28, 23, 18]) {
      g.lineWidth = 4.5;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    // Cast-iron wall bracket & brass tap above the coil.
    g.fillStyle = aged(TONE.ironDark, clean);
    g.fillRect(cx - 5, cy - 34, 10, 42);
    g.fillStyle = aged(P.brass, clean);
    g.fillRect(cx - 4, cy - 12, 16, 7);
    g.fillRect(cx + 4, cy - 18, 6, 6);
  }

  function paintHouseWindow(g, x, y, w, h, clean, isKitchen) {
    softShadow(g, x + w / 2 + 6, y + h + 8, w * 0.56, 12, 0.42);

    paintShape(g, rectPoints(x - 10, y - 18, w + 20, 18), {
      color: aged(TONE.stone, clean),
      lightDir: { x: 0, y: -1 },
      light: 0.22,
      shadow: 0.38,
      strokes: 5,
      wobble: 0.5,
      seed: 20140 + y,
      ...flat,
    });
    paintShape(g, rectPoints(x - 14, y + h, w + 28, 20), {
      color: aged(TONE.stone, clean),
      lightDir: { x: 0, y: -1 },
      light: 0.26,
      shadow: 0.4,
      strokes: 5,
      wobble: 0.5,
      seed: 20141 + y,
      ...flat,
    });
    litBevel(g, x - 14, y + h, x + w + 14, clean, 0.4);

    paintShape(g, rectPoints(x, y, w, h), {
      color: aged(P.walnut, clean),
      lightDir: { x: 1, y: -0.5 },
      light: 0.18,
      shadow: 0.45,
      strokes: 6,
      wobble: 0.4,
      seed: 20142 + y,
      ...flat,
    });

    const gx = x + 12;
    const gy = y + 12;
    const gw = w - 24;
    const gh = h - 24;
    const inside = g.createLinearGradient(gx, gy, gx, gy + gh);
    if (clean) {
      inside.addColorStop(0, S.mixHex(P.umber, P.amber, 0.38));
      inside.addColorStop(0.6, S.mixHex(P.oak, P.dawn, 0.48));
      inside.addColorStop(1, S.mixHex(P.walnut, P.amber, 0.35));
    } else {
      inside.addColorStop(0, S.mixHex(P.soot, P.moon, 0.18));
      inside.addColorStop(0.65, S.mixHex(P.umber, P.taupe, 0.32));
      inside.addColorStop(1, S.mixHex(P.soot, P.walnut, 0.4));
    }
    g.fillStyle = inside;
    g.fillRect(gx, gy, gw, gh);

    if (isKitchen) {
      g.fillStyle = S.rgba(clean ? P.walnut : P.soot, 0.45);
      g.fillRect(gx + 8, gy + gh * 0.46, gw - 16, 7);
      g.beginPath();
      g.arc(gx + 44, gy + gh * 0.46 - 16, 15, 0, Math.PI * 2);
      g.arc(gx + 82, gy + gh * 0.46 - 14, 13, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = S.rgba(clean ? P.bone : P.taupe, clean ? 0.5 : 0.28);
      g.beginPath();
      g.moveTo(gx, gy);
      for (let cx = gx; cx <= gx + gw; cx += 18) {
        g.quadraticCurveTo(cx + 9, gy + 26, cx + 18, gy + 14);
      }
      g.lineTo(gx + gw, gy);
      g.closePath();
      g.fill();
    }

    g.fillStyle = S.rgba(P.bone, clean ? 0.22 : 0.1);
    g.beginPath();
    g.moveTo(gx + 16, gy + 6);
    g.lineTo(gx + 54, gy + 6);
    g.lineTo(gx + 22, gy + gh - 6);
    g.lineTo(gx + 4, gy + gh - 6);
    g.closePath();
    g.fill();

    const sash = aged(TONE.ironWhite, clean);
    g.fillStyle = sash;
    g.fillRect(gx, gy + gh * 0.5 - 4, gw, 8);
    g.fillRect(gx + gw / 3 - 3, gy, 6, gh);
    g.fillRect(gx + (gw * 2) / 3 - 3, gy, 6, gh);
    g.strokeStyle = sash;
    g.lineWidth = 6;
    g.strokeRect(gx + 2, gy + 2, gw - 4, gh - 4);
  }

  function paintGalleryBackGirder(g, clean) {
    const iron = aged(TONE.ironDark, clean);
    g.fillStyle = S.rgba(P.soot, 0.38);
    g.fillRect(WALL_X, 1074, GLASS_X1 - WALL_X, 5);
    g.fillStyle = iron;
    g.fillRect(WALL_X, 1066, GLASS_X1 - WALL_X, 8);
    litBevel(g, WALL_X, 1066, GLASS_X1, clean, 0.25);

    for (const sac of MARKED_SACS) {
      g.fillStyle = aged(P.brass, clean);
      g.beginPath();
      g.arc(sac.x, 1064, 6, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = S.rgba(P.soot, 0.6);
      g.lineWidth = 1.8;
      g.stroke();
    }
  }

  function paintBrickPath(g, clean) {
    const base = clean ? S.mixHex(P.rust, P.oak, 0.34) : S.mixHex(P.walnut, P.rust, 0.38);
    paintShape(g, rectPoints(0, FLOOR, W, H - FLOOR), {
      color: base,
      lightDir: { x: 0, y: -1 },
      light: 0.16,
      shadow: 0.42,
      strokes: 10,
      strokeAngle: 0,
      wobble: 0,
      seed: 20150,
      ...flat,
    });

    const rng = S.createRng(20151);
    const rows = [FLOOR, 2042, 2074, 2112, 2160];
    const atX = (x, k) => 960 + (x - 960) * k;

    for (let r = 0; r < rows.length - 1; r++) {
      const y0 = rows[r];
      const y1 = rows[r + 1];
      const k0 = 1 + r * 0.08;
      const k1 = 1 + (r + 1) * 0.08;
      const step = 96;
      const off = (r % 2) * (step / 2);
      for (let x = -120 - off; x < W + 120; x += step) {
        const xa = x;
        const xb = x + step - 4;
        const tone = S.shadeHex(base, rng.range(-0.14, 0.12));
        g.fillStyle = tone;
        g.beginPath();
        g.moveTo(atX(xa, k0), y0 + 2);
        g.lineTo(atX(xb, k0), y0 + 2);
        g.lineTo(atX(xb, k1), y1 - 2);
        g.lineTo(atX(xa, k1), y1 - 2);
        g.closePath();
        g.fill();

        g.strokeStyle = S.rgba(P.linen, clean ? 0.22 : 0.1);
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(atX(xa, k0) + 2, y0 + 3);
        g.lineTo(atX(xb, k0) - 2, y0 + 3);
        g.stroke();
      }
      g.fillStyle = S.rgba(P.soot, 0.55);
      g.fillRect(0, y0 - 1, W, 3);
      if (!clean) {
        g.fillStyle = S.rgba(P.moss, 0.35);
        for (let mx = 80; mx < W; mx += rng.range(90, 210)) {
          g.fillRect(mx, y0 - 1, rng.range(24, 68), 4);
        }
      }
    }

    g.fillStyle = S.rgba(P.soot, 0.65);
    g.fillRect(0, FLOOR - 2, W, 5);
    litBevel(g, 0, FLOOR + 1, W, clean, clean ? 0.34 : 0.18);

    if (!clean) {
      stain(g, 430, 2065, 110, P.soot, 20155, 0.32);
      stain(g, 1140, 2080, 130, P.umber, 20156, 0.28);
      stain(g, 1620, 2055, 95, P.moss, 20157, 0.25);
    }
  }

  // ── Furniture layer: platforms, benches, pots, grow lamp, seed packets ──

  function paintFurniture(g, clean) {
    paintStagingTiers(g, clean);
    paintPottingBench(g, clean);
    paintIronWalkway(g, clean);
    paintHangingPlanters(g, clean);
    paintUpperGalleries(g, clean);
    paintVineTrellis(g, clean);
    paintRoofCatwalk(g, clean);
    paintRidgeVentLedge(g, clean);
    paintGrowLampFixture(g, clean);
    paintStaticPotsAndSupplies(g, clean);
    paintFloorPlanterTubs(g, clean);
  }

  function paintTimberShelf(g, x0, x1, y, h, clean, seed) {
    const w = x1 - x0;
    softShadow(g, (x0 + x1) / 2, y + h + 8, w * 0.48, 10, 0.36);
    paintShape(g, rectPoints(x0, y, w, h), {
      color: aged(TONE.wood, clean),
      lightDir: { x: 0, y: -1 },
      light: 0.22,
      shadow: 0.45,
      strokes: 10,
      strokeAngle: 0,
      wobble: 0.5,
      seed,
      ...flat,
    });
    g.fillStyle = S.rgba(P.soot, 0.45);
    for (let sx = x0 + 36; sx < x1 - 20; sx += 44) {
      g.fillRect(sx, y + 3, 3, h - 5);
    }
    litBevel(g, x0, y, x1, clean, clean ? 0.42 : 0.28);
    darkBevel(g, x0, y + h, x1, 0.55);
  }

  function paintIronPlatform(g, x0, x1, y, h, clean, seed, withRail = false) {
    const w = x1 - x0;
    const iron = aged(TONE.ironDark, clean);
    softShadow(g, (x0 + x1) / 2, y + h + 10, w * 0.48, 12, 0.38);

    if (withRail) {
      const railY = y - 42;
      g.strokeStyle = S.rgba(iron, 0.72);
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(x0 + 6, railY);
      g.lineTo(x1 - 6, railY);
      g.moveTo(x0 + 6, railY + 20);
      g.lineTo(x1 - 6, railY + 20);
      for (let px = x0 + 10; px <= x1 - 10; px += Math.max(70, Math.round(w / 8))) {
        g.moveTo(px, railY);
        g.lineTo(px, y);
      }
      g.stroke();
      litBevel(g, x0 + 6, railY - 1, x1 - 6, clean, 0.22);
    }

    paintShape(g, rectPoints(x0, y, w, h), {
      color: iron,
      lightDir: { x: 0, y: -1 },
      light: 0.24,
      shadow: 0.48,
      strokes: 9,
      strokeAngle: 0,
      wobble: 0.4,
      seed,
      ...flat,
    });

    g.strokeStyle = S.rgba(P.soot, 0.5);
    g.lineWidth = 2;
    g.beginPath();
    for (let lx = x0 + 12; lx < x1 - 24; lx += 28) {
      g.moveTo(lx, y + 4);
      g.lineTo(lx + 14, y + h - 3);
      g.lineTo(lx + 28, y + 4);
    }
    g.stroke();

    g.fillStyle = S.rgba(clean ? P.bone : P.linen, 0.35);
    for (let rx = x0 + 14; rx < x1 - 10; rx += 28) {
      g.beginPath();
      g.arc(rx, y + 5, 1.8, 0, Math.PI * 2);
      g.fill();
    }

    g.fillStyle = aged(TONE.woodLight, clean);
    g.fillRect(x0 + 2, y, w - 4, 5);
    litBevel(g, x0, y, x1, clean, clean ? 0.5 : 0.34);
    darkBevel(g, x0, y + h, x1, 0.65);
  }

  function paintStagingTiers(g, clean) {
    const iron = aged(TONE.ironDark, clean);
    g.strokeStyle = iron;
    g.lineWidth = 7;
    g.beginPath();
    for (const lx of [78, 240, 402]) {
      g.moveTo(lx, 1500);
      g.lineTo(lx, FLOOR);
    }
    g.lineWidth = 4;
    g.moveTo(78, 1518);
    g.lineTo(240, 1760);
    g.moveTo(240, 1518);
    g.lineTo(402, 1760);
    g.stroke();

    LEFT_TIERS.forEach((tier, i) => {
      paintTimberShelf(g, tier.x0, tier.x1, tier.y, tier.h, clean, 20200 + i);
    });

    g.strokeStyle = iron;
    g.lineWidth = 7;
    g.beginPath();
    for (const rx of [1518, 1680, 1842]) {
      g.moveTo(rx, 1490);
      g.lineTo(rx, FLOOR);
    }
    g.lineWidth = 4;
    g.moveTo(1518, 1508);
    g.lineTo(1680, 1740);
    g.moveTo(1680, 1508);
    g.lineTo(1842, 1740);
    g.moveTo(1518, 1740);
    g.lineTo(1680, 1995);
    g.stroke();

    RIGHT_TIERS.forEach((tier, i) => {
      paintTimberShelf(g, tier.x0, tier.x1, tier.y, tier.h, clean, 20210 + i);
    });
  }

  function paintPottingBench(g, clean) {
    const { x0, x1, y, h } = BENCH;
    const w = x1 - x0;
    const wood = aged(TONE.wood, clean);
    const woodDark = S.shadeHex(wood, -0.22);

    softShadow(g, (x0 + x1) / 2, FLOOR + 2, w * 0.52, 10, 0.52);

    for (const lx of [x0 + 18, x0 + 148, x1 - 156, x1 - 34]) {
      paintShape(g, rectPoints(lx, y + h, 18, FLOOR - (y + h)), {
        color: woodDark,
        lightDir: { x: 1, y: 0 },
        light: 0.2,
        shadow: 0.45,
        strokes: 6,
        strokeAngle: Math.PI / 2,
        wobble: 0.4,
        seed: 20220 + lx,
        ...flat,
      });
    }

    paintShape(g, rectPoints(x0 + 16, 1970, w - 32, 12), {
      color: woodDark,
      lightDir: { x: 0, y: -1 },
      light: 0.18,
      shadow: 0.42,
      strokes: 6,
      wobble: 0.4,
      seed: 20225,
      ...flat,
    });

    paintShape(g, [[262, 1970], [256, 1930], [274, 1916], [326, 1918], [340, 1938], [336, 1970]], {
      color: aged(S.mixHex(P.linen, P.oak, 0.48), clean),
      lightDir: { x: 0.4, y: -0.9 },
      light: 0.2,
      shadow: 0.45,
      strokes: 7,
      rim: 0.2,
      innerShadow: 0.25,
      wobble: 1.5,
      seed: 20226,
    });
    paintClayPot(g, 520, 1970, 34, 34, clean, 20227);
    paintClayPot(g, 560, 1970, 28, 28, clean, 20228);

    paintShape(g, rectPoints(x0 + 4, y - 30, w - 8, 30), {
      color: S.shadeHex(wood, -0.14),
      lightDir: { x: 0, y: -1 },
      light: 0.16,
      shadow: 0.4,
      strokes: 7,
      wobble: 0.4,
      seed: 20229,
      ...flat,
    });

    paintShape(g, rectPoints(x0, y, w, h + 10), {
      color: wood,
      lightDir: { x: 0, y: -1 },
      light: 0.26,
      shadow: 0.45,
      strokes: 11,
      strokeAngle: 0,
      wobble: 0.5,
      seed: 20230,
      ...flat,
    });
    g.fillStyle = aged(TONE.woodLight, clean);
    g.fillRect(x0 + 2, y, w - 4, 5);
    litBevel(g, x0, y, x1, clean, clean ? 0.48 : 0.32);
    darkBevel(g, x0, y + h + 10, x1, 0.6);

    paintSeedPackets(g, 442, y, clean);
  }

  function paintSeedPackets(g, x, benchY, clean) {
    // Wooden seedling tray with dark compost beside the packets.
    paintShape(g, rectPoints(x - 114, benchY - 16, 68, 16), {
      color: aged(TONE.wood, clean),
      lightDir: { x: 0, y: -1 },
      light: 0.22,
      shadow: 0.45,
      strokes: 4,
      rim: 0.2,
      innerShadow: 0.2,
      wobble: 0.4,
      seed: 20232,
    });
    g.fillStyle = TONE.soil;
    g.beginPath();
    g.ellipse(x - 28, benchY, 26, 8, 0, Math.PI, 0);
    g.fill();

    // Two vintage cream paper seed packets resting on the bench under the grow lamp.
    const packets = [
      { dx: 0, dy: -26, w: 40, h: 30, tilt: -0.08, label: "TOMMY'S", sub: 'SUNFLOWERS' },
      { dx: 46, dy: -24, w: 42, h: 28, tilt: 0.06, label: 'PLANTED', sub: '1976' },
    ];
    for (const pkt of packets) {
      g.save();
      g.translate(x + pkt.dx, benchY + pkt.dy);
      g.rotate(pkt.tilt);
      softShadow(g, 2, 14, pkt.w * 0.55, 4, 0.35);
      g.fillStyle = clean ? TONE.paper : S.mixHex(TONE.paper, P.taupe, 0.28);
      g.fillRect(-pkt.w / 2, -pkt.h / 2, pkt.w, pkt.h);
      g.strokeStyle = S.rgba(P.walnut, 0.55);
      g.lineWidth = 1.2;
      g.strokeRect(-pkt.w / 2, -pkt.h / 2, pkt.w, pkt.h);
      g.fillStyle = clean ? P.amber : S.mixHex(P.amber, P.oak, 0.35);
      g.beginPath();
      g.arc(0, -4, 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = P.umber;
      g.beginPath();
      g.arc(0, -4, 2.8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = TONE.ink;
      g.font = '700 7px Caveat, cursive';
      g.textAlign = 'center';
      g.fillText(pkt.label, 0, 6);
      g.fillText(pkt.sub, 0, 12.5);
      g.restore();
    }
  }

  function paintIronWalkway(g, clean) {
    const { x0, x1, y, h } = WALKWAY;
    const iron = aged(TONE.ironDark, clean);
    g.strokeStyle = iron;
    g.lineWidth = 6;
    for (const [sx, mx] of [[x0 + 24, 650], [x1 - 24, 1172]]) {
      g.beginPath();
      g.moveTo(sx, y + h);
      g.quadraticCurveTo(sx, y + 95, mx, y + 130);
      g.stroke();
    }
    paintIronPlatform(g, x0, x1, y, h, clean, 20240, true);
  }

  function paintHangingPlanters(g, clean) {
    const iron = aged(TONE.ironDark, clean);
    PLANTERS.forEach((pl, idx) => {
      const w = pl.x1 - pl.x0;
      const cx = (pl.x0 + pl.x1) / 2;
      g.strokeStyle = iron;
      g.lineWidth = 3;
      for (const chX of [pl.x0 + 18, pl.x1 - 18]) {
        g.beginPath();
        g.moveTo(chX, pl.chainY);
        g.lineTo(chX, pl.y);
        g.stroke();
      }
      softShadow(g, cx, pl.y + pl.h + 6, w * 0.48, 8, 0.35);
      const pts = [
        [pl.x0, pl.y],
        [pl.x1, pl.y],
        [pl.x1 - 12, pl.y + pl.h],
        [pl.x0 + 12, pl.y + pl.h],
      ];
      paintShape(g, pts, {
        color: aged(TONE.terracottaDark, clean),
        lightDir: { x: 0, y: -1 },
        light: 0.22,
        shadow: 0.45,
        strokes: 7,
        rim: 0.2,
        innerShadow: 0.25,
        wobble: 0.6,
        seed: 20250 + idx,
      });
      g.fillStyle = iron;
      g.fillRect(pl.x0 - 4, pl.y, w + 8, 6);
      g.fillStyle = aged(TONE.woodLight, clean);
      g.fillRect(pl.x0, pl.y, w, 4);
      litBevel(g, pl.x0 - 4, pl.y, pl.x1 + 4, clean, 0.45);
    });
  }

  function paintUpperGalleries(g, clean) {
    const iron = aged(TONE.ironDark, clean);
    for (const [gal, seed, side] of [[GALLERY_L, 20260, -1], [GALLERY_R, 20261, 1]]) {
      g.strokeStyle = iron;
      g.lineWidth = 6;
      const brackets = side < 0 ? [120, 390, 660] : [1260, 1530, 1800];
      for (const bx of brackets) {
        g.beginPath();
        g.moveTo(bx, gal.y + gal.h);
        g.lineTo(bx + side * 24, gal.y + gal.h + 72);
        g.moveTo(bx - side * 36, gal.y + gal.h);
        g.quadraticCurveTo(bx, gal.y + gal.h + 26, bx + side * 20, gal.y + gal.h + 58);
        g.stroke();
      }
      paintIronPlatform(g, gal.x0, gal.x1, gal.y, gal.h, clean, seed, true);
    }
  }

  function paintVineTrellis(g, clean) {
    const { x0, x1, rungs, topY, bottomY } = TRELLIS;
    const w = x1 - x0;
    const wood = aged(TONE.wood, clean);
    const woodDark = S.shadeHex(wood, -0.2);

    for (const px of [x0 + 8, x1 - 22]) {
      paintShape(g, rectPoints(px, topY + 18, 14, bottomY - topY - 18), {
        color: woodDark,
        lightDir: { x: 1, y: 0 },
        light: 0.2,
        shadow: 0.45,
        strokes: 8,
        strokeAngle: Math.PI / 2,
        wobble: 0.4,
        seed: 20270 + px,
        ...flat,
      });
    }

    g.strokeStyle = S.rgba(woodDark, 0.72);
    g.lineWidth = 3;
    g.beginPath();
    for (const lx of [x0 + 48, x0 + 96, x0 + 144]) {
      g.moveTo(lx, topY + 22);
      g.lineTo(lx, bottomY);
    }
    for (let ly = topY + 54; ly < bottomY; ly += 44) {
      g.moveTo(x0 + 14, ly);
      g.lineTo(x1 - 14, ly);
    }
    g.stroke();

    rungs.forEach((ry, i) => {
      softShadow(g, (x0 + x1) / 2, ry + 18, w * 0.48, 7, 0.35);
      paintShape(g, rectPoints(x0, ry, w, 16), {
        color: wood,
        lightDir: { x: 0, y: -1 },
        light: 0.28,
        shadow: 0.45,
        strokes: 7,
        wobble: 0.4,
        seed: 20275 + i,
        ...flat,
      });
      g.fillStyle = aged(TONE.ironDark, clean);
      g.fillRect(x0 + 4, ry + 2, 16, 12);
      g.fillRect(x1 - 20, ry + 2, 16, 12);
      g.fillStyle = aged(TONE.woodLight, clean);
      g.fillRect(x0 + 2, ry, w - 4, 4);
      litBevel(g, x0, ry, x1, clean, clean ? 0.52 : 0.35);
      darkBevel(g, x0, ry + 16, x1, 0.6);
    });
  }

  function paintRoofCatwalk(g, clean) {
    const { x0, x1, y, h } = CATWALK;
    const iron = aged(TONE.ironDark, clean);
    g.strokeStyle = iron;
    g.lineWidth = 4;
    for (const rx of [x0 + 30, 740, 960, 1180, x1 - 30]) {
      g.beginPath();
      g.moveTo(rx, roofTopY(rx) + 6);
      g.lineTo(rx, y);
      g.stroke();
    }
    paintIronPlatform(g, x0, x1, y, h, clean, 20280, true);
  }

  function paintRidgeVentLedge(g, clean) {
    const { x0, x1, y, h } = RIDGE_LEDGE;
    const iron = aged(TONE.ironDark, clean);
    g.strokeStyle = iron;
    g.lineWidth = 4;
    for (const rx of [x0 + 22, x1 - 22]) {
      g.beginPath();
      g.moveTo(rx, roofTopY(rx) + 6);
      g.lineTo(rx, y);
      g.stroke();
    }
    paintIronPlatform(g, x0, x1, y, h, clean, 20290, false);
  }

  function paintGrowLampFixture(g, clean) {
    const { x, y, bracketX, bracketY } = GROW_LAMP;
    const iron = aged(TONE.ironDark, clean);

    g.strokeStyle = iron;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(bracketX - 14, bracketY - 6);
    g.quadraticCurveTo(x, bracketY - 28, x, y - 22);
    g.stroke();

    g.fillStyle = aged(P.brass, clean);
    g.fillRect(x - 7, y - 24, 14, 10);

    const shadePts = [
      [x - 10, y - 16],
      [x + 10, y - 16],
      [x + 34, y + 6],
      [x - 34, y + 6],
    ];
    paintShape(g, shadePts, {
      color: clean ? S.mixHex(TONE.enamel, P.moss, 0.35) : TONE.enamel,
      lightDir: { x: -0.3, y: -0.95 },
      light: 0.32,
      shadow: 0.45,
      strokes: 6,
      rim: 0.35,
      innerShadow: 0.25,
      wobble: 0.6,
      seed: 20300,
    });
    g.fillStyle = S.mixHex(P.bone, P.amber, 0.45);
    g.beginPath();
    g.ellipse(x, y + 6, 33, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = TONE.enamelRim;
    g.lineWidth = 2;
    g.stroke();
  }

  function paintClayPot(g, cx, bottomY, w, h, clean, seed, opts = {}) {
    const rimW = w + 8;
    const rimH = Math.max(6, Math.round(h * 0.2));
    const topY = bottomY - h;
    const clay = aged(opts.dark ? TONE.terracottaDark : TONE.terracotta, clean, 0.8);

    softShadow(g, cx, bottomY + 2, w * 0.56, 5, 0.42);

    const bodyPts = [
      [cx - w * 0.5, topY + rimH - 1],
      [cx + w * 0.5, topY + rimH - 1],
      [cx + w * 0.36, bottomY],
      [cx - w * 0.36, bottomY],
    ];
    paintShape(g, bodyPts, {
      color: clay,
      lightDir: { x: -0.5, y: -0.85 },
      light: 0.26,
      shadow: 0.45,
      strokes: 5,
      rim: 0.22,
      innerShadow: 0.22,
      wobble: 0.5,
      seed,
    });

    g.fillStyle = TONE.soil;
    g.beginPath();
    g.ellipse(cx, topY + rimH * 0.4, w * 0.46, 3.5, 0, 0, Math.PI * 2);
    g.fill();

    paintShape(g, rectPoints(cx - rimW / 2, topY, rimW, rimH), {
      color: S.shadeHex(clay, 0.08),
      lightDir: { x: -0.5, y: -0.85 },
      light: 0.28,
      shadow: 0.42,
      strokes: 4,
      rim: 0.25,
      innerShadow: 0.15,
      wobble: 0.4,
      seed: seed + 1,
    });
    if (!clean && seed % 2 === 0) {
      g.fillStyle = S.rgba(P.linen, 0.22);
      g.fillRect(cx - w * 0.32, topY + rimH + 3, w * 0.45, 3);
    }
  }

  function paintGlassCloche(g, cx, bottomY, r, h, clean) {
    softShadow(g, cx, bottomY + 1, r * 0.9, 4, 0.3);
    g.save();
    g.fillStyle = S.rgba(clean ? P.sky : P.moon, clean ? 0.22 : 0.16);
    g.strokeStyle = S.rgba(P.bone, clean ? 0.52 : 0.3);
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(cx - r, bottomY);
    g.lineTo(cx - r, bottomY - h + r);
    g.arc(cx, bottomY - h + r, r, Math.PI, 0);
    g.lineTo(cx + r, bottomY);
    g.closePath();
    g.fill();
    g.stroke();
    // Little glass knob on top of the bell jar.
    g.beginPath();
    g.arc(cx, bottomY - h - 4, 4.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  }

  function paintStaticPotsAndSupplies(g, clean) {
    const pots = [
      // Potting bench (y = 1890)
      { x: 266, y: 1890, w: 30, h: 32 },
      { x: 302, y: 1890, w: 22, h: 24, dark: true },
      { x: 564, y: 1890, w: 28, h: 30 },
      { x: 604, y: 1890, w: 22, h: 22 },
      // Left tier 1 (y = 1760)
      { x: 108, y: 1760, w: 36, h: 38 },
      { x: 162, y: 1760, w: 28, h: 30, dark: true },
      { x: 254, y: 1760, w: 32, h: 34 },
      { x: 356, y: 1760, w: 26, h: 28 },
      // Left tier 2 (y = 1630)
      { x: 118, y: 1630, w: 30, h: 32 },
      { x: 204, y: 1630, w: 38, h: 40 },
      { x: 322, y: 1630, w: 32, h: 34, dark: true },
      // Left tier 3 (y = 1500)
      { x: 136, y: 1500, w: 34, h: 36 },
      { x: 248, y: 1500, w: 26, h: 28 },
      { x: 340, y: 1500, w: 30, h: 32 },
      // Right tier 1 (y = 1870)
      { x: 1554, y: 1870, w: 38, h: 40 },
      { x: 1636, y: 1870, w: 28, h: 30, dark: true },
      { x: 1716, y: 1870, w: 32, h: 34 },
      { x: 1802, y: 1870, w: 40, h: 42 },
      // Right tier 2 (y = 1740)
      { x: 1568, y: 1740, w: 30, h: 32 },
      { x: 1666, y: 1740, w: 36, h: 38 },
      { x: 1784, y: 1740, w: 28, h: 30, dark: true },
      // Right tier 3 (y = 1610)
      { x: 1584, y: 1610, w: 34, h: 36 },
      { x: 1766, y: 1610, w: 34, h: 36 },
      // Right tier 4 (y = 1490)
      { x: 1590, y: 1490, w: 28, h: 30 },
      { x: 1720, y: 1490, w: 34, h: 36, dark: true },
      // Upper galleries (clear of the 6 live edge pots at 70, 690, 710, 1210, 1230, 1850)
      { x: 190, y: 1140, w: 32, h: 34 },
      { x: 420, y: 1140, w: 28, h: 30, dark: true },
      { x: 1420, y: 1140, w: 30, h: 32 },
      { x: 1710, y: 1140, w: 34, h: 36 },
    ];
    pots.forEach((p, i) => paintClayPot(g, p.x, p.y, p.w, p.h, clean, 20310 + i * 3, p));

    // Two glass bell-jar cloches on the staging shelves.
    paintGlassCloche(g, 268, 1630, 18, 36, clean);
    paintGlassCloche(g, 1682, 1610, 18, 36, clean);

    // Galvanised zinc watering can with brass rose on the brick floor by the bench.
    paintWateringCan(g, 686, FLOOR, clean);
  }

  function paintWateringCan(g, cx, bottomY, clean) {
    const zinc = aged(S.mixHex(P.taupe, P.moon, 0.28), clean);
    softShadow(g, cx, bottomY + 2, 34, 6, 0.45);
    g.strokeStyle = zinc;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(cx + 14, bottomY - 14);
    g.lineTo(cx + 46, bottomY - 40);
    g.stroke();
    g.fillStyle = aged(P.brass, clean);
    g.beginPath();
    g.ellipse(cx + 49, bottomY - 43, 5, 8, -0.6, 0, Math.PI * 2);
    g.fill();
    paintShape(g, rectPoints(cx - 20, bottomY - 44, 40, 44), {
      color: zinc,
      lightDir: { x: -0.4, y: -0.9 },
      light: 0.25,
      shadow: 0.45,
      strokes: 5,
      rim: 0.25,
      innerShadow: 0.2,
      wobble: 0.5,
      seed: 20380,
    });
    g.strokeStyle = zinc;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx - 4, bottomY - 44, 16, Math.PI * 0.85, Math.PI * 0.15);
    g.stroke();
  }

  function paintFloorPlanterTubs(g, clean) {
    paintClayPot(g, 945, FLOOR, 88, 68, clean, 20390, { dark: true });
    g.fillStyle = aged(TONE.ironDark, clean);
    g.fillRect(903, FLOOR - 46, 84, 5);
    g.fillRect(907, FLOOR - 22, 76, 5);

    paintClayPot(g, 1136, FLOOR, 94, 76, clean, 20395);
    g.save();
    g.translate(1162, FLOOR - 84);
    g.rotate(0.12);
    g.fillStyle = aged(P.linen, clean);
    g.fillRect(-16, -12, 32, 16);
    g.fillRect(-3, 4, 6, 12);
    g.fillStyle = TONE.ink;
    g.font = '700 9px Caveat, cursive';
    g.textAlign = 'center';
    g.fillText('TOMMY', 0, -1);
    g.restore();
  }

  // ── Front layer: out-of-focus foreground silhouettes (blur 7px once) ──

  function paintFront(g, clean) {
    g.save();
    g.filter = 'blur(7px)';
    const leafCol = S.mixHex(clean ? TONE.leafClean : TONE.leafDead, P.soot, 0.42);

    for (const [bx, dir] of [[20, 1], [1900, -1]]) {
      for (let i = 0; i < 5; i++) {
        g.fillStyle = leafCol;
        g.beginPath();
        g.ellipse(bx + dir * (24 + i * 26), 120 + (i % 3) * 28, 36, 16, dir * (0.3 + i * 0.15), 0, Math.PI * 2);
        g.fill();
      }
    }

    paintShape(g, [[245, H], [254, 2070], [318, 2064], [326, H]], {
      color: S.mixHex(TONE.terracottaDark, P.soot, 0.45),
      lightDir: { x: 0.5, y: -0.8 },
      light: 0.15,
      shadow: 0.45,
      strokes: 4,
      rim: 0.2,
      innerShadow: 0,
      wobble: 1.5,
      seed: 20400,
    });
    paintShape(g, [[1420, H], [1428, 2076], [1492, 2072], [1500, H]], {
      color: S.mixHex(TONE.terracottaDark, P.soot, 0.45),
      lightDir: { x: -0.5, y: -0.8 },
      light: 0.15,
      shadow: 0.45,
      strokes: 4,
      rim: 0.2,
      innerShadow: 0,
      wobble: 1.5,
      seed: 20401,
    });
    g.restore();
  }

  function paint(variant) {
    const clean = variant === 'clean';
    const back = S.makeCanvas(W, H);
    const furniture = S.makeCanvas(W, H);
    const front = S.makeCanvas(W, H);
    paintBack(back.getContext('2d'), clean);
    paintFurniture(furniture.getContext('2d'), clean);
    paintFront(front.getContext('2d'), clean);
    ensureDirtyGlassStrip();
    return { back, furniture, front };
  }

  // ── Live drawing: sky, bottom-up glass clearing, plants, pots, sacs ───

  function glassClearOf(mk) {
    if ((mk.wipe ?? 0) >= 1 && (mk.t ?? 0) >= 5.0) return 1;
    return S.clamp(mk.glass ?? 0, 0, 1);
  }

  function plantGrowthOf(mk) {
    if ((mk.wipe ?? 0) >= 1 && (mk.t ?? 0) >= 5.0) return 1;
    return S.clamp(mk.plants ?? 0, 0, 1);
  }

  function drawSky(g, live, t, mk) {
    ensureSkyStrips();
    const day = S.clamp(Math.max(mk.window ?? 0, glassClearOf(mk)), 0, 1);
    g.drawImage(cache.skyDirty, 0, 0);
    if (day > 0.005) {
      g.save();
      g.globalAlpha = day;
      g.drawImage(cache.skyClean, 0, 0);
      g.restore();
    }
    void live;
    void t;
  }

  function drawProps(g, live, t, mk) {
    cache.inMakeover = (mk.t ?? -1) >= 0 || (mk.wipe ?? 0) > 0;
    const clear = glassClearOf(mk);
    const wipe = mk.wipe ?? 0;

    // Pane-by-pane bottom-up glass clearing during the makeover (`mk.glass`).
    // Use an eased curve so at t = 3.8 (clear ≈ 0.54), the active clearing
    // pane row sits right at the upper gallery (y = 1054..1220), leaving the
    // upper half of the viewport visibly grimy overcast and the lower half
    // sparkling clean morning glass.
    if (wipe > 0.01 && clear < 0.999) {
      const dirtyStrip = ensureDirtyGlassStrip();
      const rows = [CEILING, ...TRANSOMS];
      const numBands = rows.length - 1;
      const shapedClear = Math.pow(clear, 1.35);
      for (let i = 0; i < numBands; i++) {
        const y0 = rows[i];
        const y1 = rows[i + 1];
        const bandFromBottom = numBands - 1 - i;
        // Pane-by-pane wave across each row from left to right as the row clears upward.
        const rowProgress = S.clamp(shapedClear * numBands - bandFromBottom, 0, 1);
        if (rowProgress < 0.999) {
          for (let xi = 0; xi < MULLIONS.length - 1; xi++) {
            const px0 = MULLIONS[xi];
            const px1 = MULLIONS[xi + 1];
            const paneProgress = S.clamp(rowProgress * 1.45 - (xi / (MULLIONS.length - 1)) * 0.45, 0, 1);
            if (paneProgress < 0.999) {
              g.save();
              g.globalAlpha = 1 - S.ease.inOut(paneProgress);
              g.drawImage(dirtyStrip, px0, y0, px1 - px0, y1 - y0, px0, y0, px1 - px0, y1 - y0);
              // Extra overcast grime veil on un-cleared upper panes so the contrast is unmistakable.
              g.fillStyle = S.rgba(S.mixHex(P.umber, P.moss, 0.42), 0.28 * (1 - paneProgress));
              g.fillRect(px0 + 4, y0 + 3, px1 - px0 - 8, y1 - y0 - 6);
              g.restore();
            }
            if (paneProgress > 0.03 && paneProgress < 0.97) {
              const gy = S.lerp(y1, y0, paneProgress);
              g.save();
              const barGrad = g.createLinearGradient(0, gy - 28, 0, gy + 28);
              barGrad.addColorStop(0, S.rgba(P.dawn, 0));
              barGrad.addColorStop(0.5, S.rgba(P.dawn, 0.65 * Math.sin(paneProgress * Math.PI)));
              barGrad.addColorStop(1, S.rgba(P.dawn, 0));
              g.fillStyle = barGrad;
              g.fillRect(px0 + 4, gy - 28, px1 - px0 - 8, 56);
              g.restore();
            }
          }
        }
      }
    } else if (wipe <= 0.01 && clear > 0.01) {
      ensureSkyStrips();
      const clearedY = S.lerp(SILL_Y, CEILING, clear);
      g.save();
      g.beginPath();
      g.rect(GLASS_X0, clearedY, GLASS_X1 - GLASS_X0, SILL_Y - clearedY);
      g.clip();
      g.drawImage(cache.skyClean, 0, 0);
      g.restore();
    }
    void live;
    void t;
  }

  function drawPlantLayer(g, growth, t) {
    drawTomatoVines(g, growth, t);
    drawBenchSeedlingSprouts(g, growth);
    drawHangingPlanterFoliage(g, growth, t);
    drawTrellisFig(g, growth, t);
    drawTwoStoreySunflower(g, growth, t);
  }

  function drawOnFurniture(g, live, t, mk) {
    const growth = plantGrowthOf(mk);
    if (growth === 0 || growth === 1) {
      // Indoors the plants do not sway outside the makeover: paint the layer
      // once per look (dirty = 0, clean = 1) at t = 0 and blit it.
      if (!cache.plantLayers) cache.plantLayers = {};
      let layer = cache.plantLayers[growth];
      if (!layer) {
        layer = S.makeCanvas(1920, 2160);
        const lg = layer.getContext('2d');
        drawPlantLayer(lg, growth, 0);
        cache.plantLayers[growth] = layer;
      }
      g.drawImage(layer, 0, 0);
    } else {
      drawPlantLayer(g, growth, t);
    }
    drawFallingPots(g, live, t, growth > 0.5);
    drawGrowLampBulb(g, mk);
    // Re-draw alive marked sacs and their handwritten tags on top of the
    // trellis and stalks so they are never obstructed.
    for (const sac of live?.markedSacs || []) {
      if (sac.alive !== false) drawMarkedSac(g, sac);
    }
  }

  function waveAtY(y, growth) {
    if (growth <= 0) return 0;
    if (growth >= 1) return 1;
    const normFromBottom = S.clamp((FLOOR - y) / (FLOOR - 480), 0, 1);
    return S.clamp((growth * 1.32 - normFromBottom * 0.85) / 0.45, 0, 1);
  }

  // Palmate 5-lobed fig leaf (when palmate=true) or veined cordate sunflower/tomato leaf.
  function drawLeafCluster(g, x, y, angle, size, localGrowth, sway = 0, palmate = false) {
    const k = S.ease.out(localGrowth);
    const col = S.mixHex(TONE.leafDead, TONE.leafClean, k);
    const colLit = S.mixHex(S.shadeHex(TONE.leafDead, 0.08), TONE.leafBright, k);
    const vein = S.mixHex(P.umber, P.linen, 0.35 + k * 0.35);
    const curl = S.lerp(0.56, 1.0, k);
    const a = angle + S.lerp(0.45, 0, k) + sway;

    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(curl, S.lerp(0.46, 1.0, k));

    if (palmate) {
      // Five-lobed fig leaf silhouette with shadow and lit lobes.
      g.fillStyle = S.rgba(P.soot, 0.25);
      for (const [la, len, wid] of [[0, 1.05, 0.28], [-0.58, 0.82, 0.24], [0.58, 0.82, 0.24], [-1.12, 0.54, 0.2], [1.12, 0.54, 0.2]]) {
        g.save();
        g.rotate(la);
        g.beginPath();
        g.ellipse(size * len * 0.52 + 2, 2, size * len * 0.5, size * wid, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      for (const [la, len, wid, lit] of [[0, 1.05, 0.28, true], [-0.58, 0.82, 0.24, true], [0.58, 0.82, 0.24, false], [-1.12, 0.54, 0.2, true], [1.12, 0.54, 0.2, false]]) {
        g.save();
        g.rotate(la);
        g.fillStyle = lit ? colLit : col;
        g.beginPath();
        g.ellipse(size * len * 0.52, 0, size * len * 0.5, size * wid, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = S.rgba(vein, 0.55);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(size * len * 0.86, 0);
        g.stroke();
        g.restore();
      }
    } else {
      // Broad cordate/serrated leaf with midrib and side veins.
      g.fillStyle = S.rgba(P.soot, 0.24);
      g.beginPath();
      g.moveTo(2, 2);
      g.quadraticCurveTo(size * 0.45, -size * 0.54, size + 2, 2);
      g.quadraticCurveTo(size * 0.45, size * 0.54, 2, 2);
      g.fill();

      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(size * 0.45, -size * 0.54, size, 0);
      g.quadraticCurveTo(size * 0.45, size * 0.54, 0, 0);
      g.fill();

      // Upper lit half of leaf blade.
      g.fillStyle = S.rgba(colLit, 0.65);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(size * 0.45, -size * 0.54, size, 0);
      g.closePath();
      g.fill();

      g.strokeStyle = S.rgba(vein, 0.62);
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(2, 0);
      g.lineTo(size * 0.85, 0);
      for (const vx of [0.28, 0.52, 0.72]) {
        g.moveTo(size * vx, 0);
        g.lineTo(size * (vx + 0.14), -size * 0.22);
        g.moveTo(size * vx, 0);
        g.lineTo(size * (vx + 0.14), size * 0.22);
      }
      g.stroke();
    }
    g.restore();
  }

  function drawBenchSeedlingSprouts(g, growth) {
    const lg = waveAtY(1880, growth);
    // Tiny seedlings in the wooden flat on the potting bench (x: 332..392, y: 1874)
    // and inside the two glass bell-jar cloches.
    for (let i = 0; i < 4; i++) {
      const sx = 340 + i * 15;
      const sy = 1874;
      const h = 7 + lg * 11;
      g.strokeStyle = S.mixHex(TONE.vineDead, TONE.leafBright, lg);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx, sy - h);
      g.stroke();
      drawLeafCluster(g, sx, sy - h, -0.5, 8 + lg * 4, lg);
      drawLeafCluster(g, sx, sy - h, Math.PI + 0.5, 8 + lg * 4, lg);
    }
    for (const [cx, cy] of [[268, 1628], [1682, 1608]]) {
      const cg = waveAtY(cy, growth);
      drawLeafCluster(g, cx, cy - 8, -0.7, 14, cg);
      drawLeafCluster(g, cx, cy - 8, Math.PI + 0.7, 14, cg);
    }
  }

  function drawTomatoVines(g, growth, t) {
    const clumps = [
      { x: 266, y: 1858, h: 92, seed: 1 },
      { x: 108, y: 1722, h: 96, seed: 3 },
      { x: 204, y: 1590, h: 92, seed: 4 },
      { x: 136, y: 1464, h: 88, seed: 5 },
      { x: 1554, y: 1830, h: 100, seed: 6 },
      { x: 1802, y: 1828, h: 98, seed: 7 },
      { x: 1666, y: 1702, h: 92, seed: 8 },
      { x: 1584, y: 1574, h: 90, seed: 9 },
      { x: 1720, y: 1454, h: 88, seed: 10 },
    ];

    for (const c of clumps) {
      const lg = waveAtY(c.y, growth);
      const sway = Math.sin(t * 1.4 + c.seed) * 0.03;

      // Two-cane bamboo tripod tied at the top.
      g.strokeStyle = S.mixHex(P.oak, P.linen, 0.28);
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(c.x - 10, c.y + 4);
      g.lineTo(c.x, c.y - c.h);
      g.lineTo(c.x + 10, c.y + 4);
      g.stroke();

      // Leggy tomato vine winding up the tripod.
      const vineCol = S.mixHex(TONE.vineDead, TONE.leafClean, lg);
      g.strokeStyle = vineCol;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(c.x - 4, c.y);
      g.bezierCurveTo(
        c.x - 24,
        c.y - c.h * 0.35,
        c.x + 24,
        c.y - c.h * 0.68,
        c.x + (1 - lg) * 14,
        c.y - c.h * (0.8 + lg * 0.16)
      );
      g.stroke();

      for (let k = 0; k < 4; k++) {
        const ly = c.y - 16 - k * (c.h * 0.22);
        const side = k % 2 ? 1 : -1;
        drawLeafCluster(g, c.x + side * 4, ly, side > 0 ? -0.35 : Math.PI + 0.35, 24, lg, sway, false);
        if (k === 1 || k === 2) {
          const fruitCol = S.mixHex(S.mixHex(P.umber, P.rust, 0.45), S.mixHex(P.rust, P.ember, 0.68), lg);
          for (const [fx, fy, fr] of [[-side * 8, 5, 4.2], [-side * 14, 11, 3.6]]) {
            g.fillStyle = fruitCol;
            g.beginPath();
            g.arc(c.x + fx, ly + fy, fr + lg * 1.8, 0, Math.PI * 2);
            g.fill();
            if (lg > 0.4) {
              g.fillStyle = S.rgba(P.bone, 0.55 * lg);
              g.beginPath();
              g.arc(c.x + fx - 1.5, ly + fy - 1.5, 1.3, 0, Math.PI * 2);
              g.fill();
            }
          }
        }
      }
    }
  }

  function drawHangingPlanterFoliage(g, growth, t) {
    PLANTERS.forEach((pl, idx) => {
      const lg = waveAtY(pl.y, growth);
      const col = S.mixHex(TONE.vineDead, TONE.leafClean, lg);
      g.strokeStyle = col;
      g.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const vx = pl.x0 + 14 + i * 22;
        const len = 42 + (i % 3) * 20;
        const sway = Math.sin(t * 1.3 + idx * 3 + i) * 5;
        g.beginPath();
        g.moveTo(vx, pl.y + 8);
        g.quadraticCurveTo(vx + sway * 0.5, pl.y + len * 0.6, vx + sway, pl.y + len);
        g.stroke();
        drawLeafCluster(g, vx + sway * 0.5, pl.y + len * 0.48, 0.6 + (i % 2) * 1.5, 18, lg);
        drawLeafCluster(g, vx + sway * 0.85, pl.y + len * 0.82, 0.9 + (i % 2) * 1.2, 15, lg);
      }
    });
  }

  // The fig gone wild up the trellis (x: 800..1100, y: 610..2015).
  function drawTrellisFig(g, growth, t) {
    const trunkPts = [
      [945, FLOOR - 64],
      [924, 1740],
      [958, 1480],
      [918, 1240],
      [956, 1010],
      [910, 880],
      [978, 750],
      [936, 625],
    ];

    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';

    // Shadow behind the gnarled fig trunk.
    g.strokeStyle = S.rgba(P.soot, 0.45);
    g.lineWidth = 20;
    g.beginPath();
    g.moveTo(trunkPts[0][0] + 5, trunkPts[0][1] + 5);
    for (let i = 1; i < trunkPts.length; i++) g.lineTo(trunkPts[i][0] + 5, trunkPts[i][1] + 5);
    g.stroke();

    // Main woody fig trunk & intertwined secondary bough.
    const bark = S.mixHex(P.walnut, P.oak, 0.35 + growth * 0.22);
    g.strokeStyle = bark;
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(trunkPts[0][0], trunkPts[0][1]);
    for (let i = 1; i < trunkPts.length; i++) g.lineTo(trunkPts[i][0], trunkPts[i][1]);
    g.stroke();

    // Secondary twisting fig stem.
    g.strokeStyle = S.shadeHex(bark, -0.16);
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(955, FLOOR - 64);
    for (let i = 1; i < trunkPts.length; i++) {
      g.lineTo(trunkPts[i][0] + (i % 2 ? 14 : -14), trunkPts[i][1]);
    }
    g.stroke();

    // Lit bark highlight along the main trunk.
    g.strokeStyle = S.rgba(P.linen, 0.22);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(trunkPts[0][0] - 4, trunkPts[0][1]);
    for (let i = 1; i < trunkPts.length; i++) g.lineTo(trunkPts[i][0] - 4, trunkPts[i][1]);
    g.stroke();

    // Lateral branches spreading across the trellis rungs and upper gallery.
    const branches = [
      [[948, 1340], [872, 1280], [812, 1245]],
      [[932, 1140], [848, 1105], [750, 1122]],
      [[956, 1010], [1038, 976], [1098, 992]],
      [[910, 880], [850, 842], [802, 864]],
      [[978, 750], [1048, 712], [1102, 728]],
      [[942, 645], [862, 612], [784, 624]],
    ];
    g.lineWidth = 7.5;
    for (const [a, b, c] of branches) {
      const lg = waveAtY(b[1], growth);
      g.strokeStyle = S.mixHex(TONE.vineDead, S.mixHex(P.oak, P.moss, 0.45), lg);
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.quadraticCurveTo(b[0], b[1], c[0], c[1]);
      g.stroke();
    }
    g.restore();

    // Five-lobed palmate fig leaves along the trellis & trunk: curled dry brown
    // when dirty, opening in a lush wave from bottom to top during `mk.plants`.
    const leafNodes = [
      [926, 1790, -1, 34], [956, 1650, 1, 36], [938, 1510, -1, 36],
      [952, 1350, 1, 38], [868, 1280, -1, 34], [924, 1210, -1, 38],
      [848, 1110, -1, 36], [1042, 982, 1, 36], [958, 998, 1, 38],
      [924, 940, -1, 40], [908, 875, -1, 42], [846, 848, -1, 36],
      [956, 815, 1, 42], [982, 748, 1, 42], [1052, 718, 1, 36],
      [944, 682, -1, 40], [870, 618, -1, 38], [965, 632, 1, 38],
    ];
    leafNodes.forEach(([lx, ly, side, sz], idx) => {
      const lg = waveAtY(ly, growth);
      const sway = Math.sin(t * 1.5 + idx * 0.9) * 0.04;
      const baseAngle = side > 0 ? -0.35 : Math.PI + 0.35;
      drawLeafCluster(g, lx, ly, baseAngle, sz, lg, sway, true);
      // Small pear-shaped fig fruit at the leaf axil once unfurling.
      if (idx % 3 === 0) {
        g.fillStyle = S.mixHex(P.umber, S.mixHex(P.plum, P.moss, 0.42), lg);
        g.beginPath();
        g.ellipse(lx + side * 8, ly + 9, 4.5 + lg * 2, 6 + lg * 2.5, side * 0.3, 0, Math.PI * 2);
        g.fill();
      }
    });
  }

  // The giant two-storey sunflower rising from Tommy's tub on the floor
  // (x = 1136, y = 2015) all the way up past the roof catwalk (y = 620).
  function drawTwoStoreySunflower(g, growth, t) {
    const topLift = waveAtY(640, growth);
    const midLift = waveAtY(850, growth);
    const lowLift = waveAtY(1300, growth);
    const sway = Math.sin(t * 1.1) * 4;

    const stalkCol = S.mixHex(TONE.vineDead, S.mixHex(P.moss, P.oak, 0.22), S.clamp(growth * 1.2, 0, 1));
    const stalkDark = S.shadeHex(stalkCol, -0.25);

    const crownNeckX = S.lerp(1174, 1140, topLift) + sway;
    const crownNeckY = S.lerp(616, 554, topLift);
    const crownHeadX = S.lerp(1236, 1152, topLift) + sway;
    const crownHeadY = S.lerp(674, 536, topLift);

    g.save();
    g.lineCap = 'round';
    // Stalk shadow.
    g.strokeStyle = S.rgba(P.soot, 0.45);
    g.lineWidth = 24;
    g.beginPath();
    g.moveTo(1141, FLOOR - 70);
    g.bezierCurveTo(1118, 1520, 1154, 1040, crownNeckX + 5, crownNeckY + 5);
    g.lineTo(crownHeadX + 5, crownHeadY + 5);
    g.stroke();

    // Thick woody/fibrous main sunflower stalk.
    g.strokeStyle = stalkDark;
    g.lineWidth = 20;
    g.beginPath();
    g.moveTo(1136, FLOOR - 72);
    g.bezierCurveTo(1114, 1520, 1148, 1040, crownNeckX, crownNeckY);
    g.lineTo(crownHeadX, crownHeadY);
    g.stroke();

    g.strokeStyle = stalkCol;
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(1135, FLOOR - 72);
    g.bezierCurveTo(1113, 1520, 1147, 1040, crownNeckX - 1, crownNeckY);
    g.lineTo(crownHeadX - 1, crownHeadY);
    g.stroke();

    // Lit fibrous rib along the stalk.
    g.strokeStyle = S.rgba(cleanTone(growth), 0.38);
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(1131, FLOOR - 72);
    g.bezierCurveTo(1109, 1520, 1143, 1040, crownNeckX - 4, crownNeckY);
    g.stroke();

    // Broad heart-shaped sunflower leaves along the two-storey stalk.
    for (const [sy, side, sz] of [
      [1830, 1, 52], [1670, -1, 54], [1490, 1, 56],
      [1265, -1, 54], [1160, 1, 52], [935, -1, 54], [745, 1, 52],
    ]) {
      const lg = waveAtY(sy, growth);
      const sx = 1134 + Math.sin(sy * 0.006) * 12;
      drawLeafCluster(g, sx, sy, side > 0 ? -0.25 : Math.PI + 0.25, sz, lg, sway * 0.008, false);
    }

    // Secondary branch 1 (mid-gallery height, y ≈ 804..878 — right inside `makeover` and `clean`!).
    const midHeadX = S.lerp(1224, 1192, midLift) + sway * 0.8;
    const midHeadY = S.lerp(884, 804, midLift);
    g.strokeStyle = stalkCol;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(1138, 915);
    g.quadraticCurveTo(1180, S.lerp(852, 818, midLift), midHeadX, midHeadY);
    g.stroke();

    // Secondary branch 2 (lower walkway height, y ≈ 1264..1322 — visible in `dirty` floor shot!).
    const lowHeadX = S.lerp(1214, 1188, lowLift) + sway * 0.5;
    const lowHeadY = S.lerp(1326, 1264, lowLift);
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(1128, 1348);
    g.quadraticCurveTo(1172, S.lerp(1296, 1272, lowLift), lowHeadX, lowHeadY);
    g.stroke();
    g.restore();

    // Draw the three sunflower heads (drooping & dried when dirty, lifted & golden when clean).
    drawSunflowerHead(g, crownHeadX, crownHeadY, 66, topLift, t);
    drawSunflowerHead(g, midHeadX, midHeadY, 54, midLift, t + 1.4);
    drawSunflowerHead(g, lowHeadX, lowHeadY, 42, lowLift, t + 2.8);
  }

  function cleanTone(growth) {
    return S.mixHex(P.oak, TONE.leafBright, S.clamp(growth, 0, 1));
  }

  function drawSunflowerHead(g, x, y, radius, lift, t) {
    const k = S.ease.out(lift);
    // Drooping heavily down (+1.18 rad) when dirty, lifting to face the sun (-0.25 rad) when clean.
    const tilt = S.lerp(1.18, -0.25, k) + Math.sin(t * 1.2) * 0.025;
    const flatten = S.lerp(0.54, 0.9, k);

    g.save();
    g.translate(x, y);
    g.rotate(tilt);

    // Drop shadow behind the flower head.
    softShadow(g, 4, 8, radius * 0.95, radius * 0.85, 0.35);

    // Involucre calyx cup and pointed green/brown bracts behind the head.
    const bractCol = S.mixHex(P.walnut, TONE.leafClean, k);
    g.fillStyle = bractCol;
    g.beginPath();
    g.ellipse(-radius * 0.3, 0, radius * 0.42, radius * 0.48, 0, 0, Math.PI * 2);
    g.fill();

    // Two rings of ray petals (outer ring + inner offset ring) for lush storybook fullness.
    const petalBase = S.mixHex(S.mixHex(P.walnut, P.oak, 0.48), P.ember, k);
    const petalMid = S.mixHex(S.mixHex(P.oak, P.amber, 0.25), P.amber, k);
    const petalTip = S.mixHex(P.umber, P.dawn, k);

    for (const [ringCount, ringOff, lenScale, widScale] of [[22, 0, 1.12, 0.23], [18, 0.14, 0.94, 0.2]]) {
      const petalLen = radius * S.lerp(0.6, lenScale, k);
      const petalWid = radius * S.lerp(0.13, widScale, k);
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2 + ringOff;
        const px = Math.cos(a) * radius * 0.44;
        const py = Math.sin(a) * radius * 0.44 * flatten;
        g.save();
        g.translate(px, py);
        const droop = (1 - k) * Math.sin(a) * 0.48;
        g.rotate(a + droop);

        const pGrad = g.createLinearGradient(0, 0, petalLen, 0);
        pGrad.addColorStop(0, petalBase);
        pGrad.addColorStop(0.45, petalMid);
        pGrad.addColorStop(1, petalTip);
        g.fillStyle = pGrad;

        g.beginPath();
        g.moveTo(0, -petalWid * 0.45);
        g.quadraticCurveTo(petalLen * 0.52, -petalWid * 1.05, petalLen, (i % 2 ? 1 : -1) * 2);
        g.quadraticCurveTo(petalLen * 0.52, petalWid * 1.05, 0, petalWid * 0.45);
        g.closePath();
        g.fill();

        // Central petal rib.
        g.strokeStyle = S.rgba(k > 0.3 ? P.bone : P.soot, 0.22);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(2, 0);
        g.lineTo(petalLen * 0.8, 0);
        g.stroke();
        g.restore();
      }
    }

    // Dark seed disc center with Fibonacci spiral seed stippling & golden floret rim.
    g.save();
    g.scale(flatten, 1);
    const discGrad = g.createRadialGradient(-4, -4, 2, 0, 0, radius * 0.54);
    discGrad.addColorStop(0, S.mixHex(P.umber, P.walnut, 0.45));
    discGrad.addColorStop(0.7, S.mixHex(P.soot, P.umber, 0.5));
    discGrad.addColorStop(1, P.soot);
    g.fillStyle = discGrad;
    g.beginPath();
    g.arc(0, 0, radius * 0.53, 0, Math.PI * 2);
    g.fill();

    // Floret pollen ring around the seed disc.
    g.strokeStyle = S.rgba(k > 0.25 ? P.amber : P.oak, 0.4 + k * 0.42);
    g.lineWidth = 3.2;
    g.setLineDash([4, 3]);
    g.beginPath();
    g.arc(0, 0, radius * 0.46, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);

    // Fibonacci spiral seed dots across the disc.
    for (let s = 1; s <= 28; s++) {
      const sa = s * 2.39996;
      const sr = Math.sqrt(s / 28) * radius * 0.4;
      g.fillStyle = S.rgba(s % 2 ? P.linen : P.amber, 0.22 + k * 0.22);
      g.beginPath();
      g.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 1.8, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    g.restore();
  }

  function fallingPotSprite(clean) {
    const key = clean ? 'clean' : 'dirty';
    let c = cache.potSprites.get(key);
    if (c) return c;
    c = S.makeCanvas(96, 96);
    const g = c.getContext('2d');
    paintClayPot(g, 48, 78, 42, 42, clean, 20450);
    const leafCol = clean ? TONE.leafClean : TONE.leafDead;
    g.strokeStyle = leafCol;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(48, 36);
    g.quadraticCurveTo(36, 20, 26, 24);
    g.moveTo(48, 36);
    g.quadraticCurveTo(60, 18, 70, 22);
    g.stroke();
    drawLeafCluster(g, 48, 32, -1.2, 16, clean ? 1 : 0.15);
    drawLeafCluster(g, 44, 34, -2.1, 15, clean ? 1 : 0.15);
    cache.potSprites.set(key, c);
    return c;
  }

  function drawFallingPots(g, live, t, clean) {
    const spr = fallingPotSprite(clean);
    for (const pot of live?.pots || []) {
      if (pot.state === 'broken') {
        g.save();
        g.translate(pot.x, pot.y + 12);
        g.fillStyle = S.rgba(TONE.soil, 0.75);
        g.beginPath();
        g.ellipse(0, 2, 26, 6, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = TONE.terracotta;
        for (const [dx, dy, rot, w, h] of [[-16, -2, -0.4, 14, 9], [4, -4, 0.3, 16, 10], [18, 0, 0.8, 11, 7]]) {
          g.save();
          g.translate(dx, dy);
          g.rotate(rot);
          g.fillRect(-w / 2, -h / 2, w, h);
          g.restore();
        }
        g.restore();
        continue;
      }

      g.save();
      const tilt = pot.state === 'wobble'
        ? pot.wobble * 0.065
        : pot.state === 'falling'
          ? 0.38 + Math.sin(pot.y * 0.04) * 0.18
          : 0;
      g.translate(pot.x + (pot.wobble || 0), pot.y + 22);
      g.rotate(tilt);

      if (pot.state === 'falling') {
        // Airborne soil puff, flying clay/soil clods, and motion streaks above the falling pot.
        g.fillStyle = S.rgba(P.linen, 0.22);
        g.beginPath();
        g.arc(0, -48, 26, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = S.rgba(TONE.soil, 0.75);
        for (const [ox, oy, r] of [[-10, -54, 4.2], [9, -66, 3.6], [0, -82, 3.0], [-14, -74, 3.2], [14, -52, 3.4]]) {
          g.beginPath();
          g.arc(ox, oy, r, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = S.rgba(P.bone, 0.42);
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(-16, -44);
        g.lineTo(-16, -96);
        g.moveTo(0, -52);
        g.lineTo(0, -106);
        g.moveTo(16, -44);
        g.lineTo(16, -92);
        g.stroke();
      } else if (pot.state === 'wobble') {
        g.strokeStyle = S.rgba(P.bone, 0.55);
        g.lineWidth = 2;
        g.beginPath();
        g.arc(-28, -24, 9, 2.5, 3.8);
        g.arc(28, -24, 9, -0.6, 0.7);
        g.stroke();
      }

      g.drawImage(spr, -48, -78);
      g.restore();
    }
    void t;
  }

  function drawGrowLampBulb(g, mk) {
    const warm = S.clamp(mk.growLamp ?? 0, 0, 1);
    const { x, y } = GROW_LAMP;
    g.fillStyle = S.mixHex(P.amber, P.bone, 0.45 + warm * 0.35);
    g.beginPath();
    g.arc(x, y + 7, 7, 0, Math.PI * 2);
    g.fill();
  }

  // ── The three marked sleeping sacs, faded red ribbons, and A.'s tags ──

  // Blits a cached sprite of the sac + tag (painted once per position and tag text).
  function drawMarkedSac(g, sac) {
    const text = S.rooms.get('greenhouse')?.markedTagText || '';
    const fontOk = typeof document !== 'undefined' && document.fonts?.check
      ? document.fonts.check('700 20px Caveat') : true;
    const key = `${sac.x}|${sac.y}|${text}`;
    if (!cache.sacSprites) cache.sacSprites = new Map();
    let sp = cache.sacSprites.get(key);
    if (!sp) {
      const BX = 260, BY = 70, BW = 520, BH = 190;
      const canvas = S.makeCanvas(BW, BH);
      const sg = canvas.getContext('2d');
      sg.translate(BX - sac.x, BY - sac.y);
      paintMarkedSac(sg, sac);
      sp = { canvas, BX, BY, fontOk };
      cache.sacSprites.set(key, sp);
    } else if (!sp.fontOk && fontOk) {
      cache.sacSprites.delete(key);
      return drawMarkedSac(g, sac);
    }
    g.drawImage(sp.canvas, sac.x - sp.BX, sac.y - sp.BY);
  }

  function paintMarkedSac(g, sac) {
    const meta = MARKED_SACS.find((m) => Math.abs(m.x - sac.x) < 20) || { x: sac.x, y: sac.y, side: -1 };
    const side = meta.side;
    const x = sac.x;
    const y = sac.y;

    g.save();

    // Soft drop shadow behind the sac.
    softShadow(g, x + 3, y + 6, 24, 30, 0.4);

    // Upper silk suspension web anchoring the sac to the iron ring hook at y = 1064.
    g.strokeStyle = S.rgba(P.silk, 0.75);
    g.lineWidth = 1.6;
    for (const dx of [-10, -4, 0, 5, 11]) {
      g.beginPath();
      g.moveTo(x + dx * 0.4, y - 28);
      g.lineTo(x + dx, y - 16);
      g.stroke();
    }

    // Pale spun-silk egg sac body (dormant, never pulsing).
    const sacGrad = g.createRadialGradient(x - 5, y - 6, 2, x, y, 26);
    sacGrad.addColorStop(0, P.bone);
    sacGrad.addColorStop(0.58, P.eggSac);
    sacGrad.addColorStop(1, S.mixHex(P.eggSac, P.taupe, 0.45));
    g.fillStyle = sacGrad;
    g.beginPath();
    g.ellipse(x, y, 18, 25, 0, 0, Math.PI * 2);
    g.fill();

    // Fine silk wrapping threads across the cocoon.
    g.strokeStyle = S.rgba(P.silk, 0.58);
    g.lineWidth = 1.1;
    for (const ry of [-12, -5, 3, 10]) {
      g.beginPath();
      g.moveTo(x - 15, y + ry - 2);
      g.quadraticCurveTo(x, y + ry + 3, x + 15, y + ry - 1);
      g.stroke();
    }

    // Faded red ribbon bound around the waist of the sac and tied in a bow.
    const rib = TONE.ribbonFade;
    const ribDark = S.shadeHex(TONE.ribbon, -0.25);

    g.fillStyle = ribDark;
    g.fillRect(x - 18, y - 4, 36, 8);
    g.fillStyle = rib;
    g.fillRect(x - 18, y - 3, 36, 5);

    const knotX = side === 0 ? x : x + side * 12;
    const knotY = y + (side === 0 ? 2 : 0);
    g.strokeStyle = ribDark;
    g.fillStyle = rib;
    g.lineWidth = 1.6;
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(knotX, knotY);
      g.bezierCurveTo(knotX + dir * 15, knotY - 12, knotX + dir * 17, knotY + 9, knotX, knotY + 2);
      g.fill();
      g.stroke();
    }
    // Ribbon tails.
    g.strokeStyle = rib;
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(knotX, knotY + 2);
    g.quadraticCurveTo(knotX - 8, knotY + 14, knotX - 11, knotY + 23);
    g.moveTo(knotX, knotY + 2);
    g.quadraticCurveTo(knotX + 8, knotY + 14, knotX + 12, knotY + 22);
    g.stroke();

    g.fillStyle = S.mixHex(rib, P.bone, 0.32);
    g.beginPath();
    g.arc(knotX, knotY, 3.8, 0, Math.PI * 2);
    g.fill();

    // Cream paper luggage tag tied to the ribbon bow, with A.'s note in
    // blue-black ink ("Sleeping. Leave them be? — A."), readable at 1920 × 1080.
    // For the center sac (side === 0), hang the tag centered right below the
    // sac (x: 860..1060, y: 1110..1164) so it sits cleanly between the trellis
    // posts and completely clear of the sunflower stalk at x = 1136.
    const tagW = 200;
    const tagH = 54;
    const tagX = side === 0 ? x - tagW / 2 : (side > 0 ? x + 28 : x - 28 - tagW);
    const tagY = side === 0 ? y + 30 : y - 30;
    const holeX = side === 0 ? x : (side > 0 ? tagX + 11 : tagX + tagW - 11);
    const holeY = side === 0 ? tagY + 8 : tagY + tagH / 2;

    g.strokeStyle = S.mixHex(TONE.ribbonFade, P.linen, 0.35);
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(knotX, knotY + 2);
    g.quadraticCurveTo((knotX + holeX) / 2 + 4, (knotY + holeY) / 2 + 4, holeX, holeY);
    g.stroke();

    softShadow(g, tagX + tagW / 2 + 2, tagY + tagH / 2 + 5, tagW * 0.54, tagH * 0.58, 0.45);

    const ch = 9;
    const tagPts = side >= 0
      ? [
          [tagX + ch, tagY],
          [tagX + tagW - ch, tagY],
          [tagX + tagW, tagY + ch],
          [tagX + tagW, tagY + tagH],
          [tagX, tagY + tagH],
          [tagX, tagY + ch],
        ]
      : [
          [tagX, tagY],
          [tagX + tagW - ch, tagY],
          [tagX + tagW, tagY + ch],
          [tagX + tagW, tagY + tagH - ch],
          [tagX + tagW - ch, tagY + tagH],
          [tagX, tagY + tagH],
        ];
    polyPath(g, tagPts);
    g.fillStyle = TONE.paper;
    g.fill();
    g.strokeStyle = S.mixHex(P.walnut, P.taupe, 0.42);
    g.lineWidth = 1.8;
    g.stroke();

    g.fillStyle = P.brass;
    g.beginPath();
    g.arc(holeX, holeY, 4.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = P.umber;
    g.beginPath();
    g.arc(holeX, holeY, 1.9, 0, Math.PI * 2);
    g.fill();

    const raw = S.rooms.get('greenhouse')?.markedTagText || 'Sleeping. Leave them be? — A.';
    const split = raw.lastIndexOf(' — ');
    const line1 = split < 0 ? raw : raw.slice(0, split);
    const line2 = split < 0 ? '' : raw.slice(split + 1);
    const textCenterX = side === 0 ? tagX + tagW / 2 : (side > 0 ? tagX + (tagW + 12) / 2 : tagX + (tagW - 12) / 2);
    const yOff = side === 0 ? 4 : 0;

    g.fillStyle = TONE.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 20px Caveat, "Segoe Print", cursive';
    g.fillText(line1, textCenterX, tagY + 19 + yOff);
    g.font = '700 18px Caveat, "Segoe Print", cursive';
    g.fillText(line2, textCenterX + 16, tagY + 39 + yOff);

    g.restore();
  }

  // ── Lighting & glow ───────────────────────────────────────────────────

  function ambient(mk) {
    const mood = S.clamp(mk.mood ?? 0, 0, 1);
    const dirtyDay = S.mixHex(S.mixHex(P.taupe, P.moon, 0.38), P.linen, 0.26);
    const cleanDay = S.mixHex(P.linen, P.bone, 0.45);
    return S.mix(dirtyDay, cleanDay, mood);
  }

  function lights(lm, live, t, mk) {
    const mood = S.clamp(mk.mood ?? 0, 0, 1);
    const glass = glassClearOf(mk);
    const dayBlend = S.clamp(Math.max(mood, glass * 0.85), 0, 1);
    const dayCol = S.mixHex(S.mixHex(P.moon, P.bone, 0.48), P.dawn, dayBlend);
    const skyCol = S.mixHex(P.moon, P.bone, 0.55 + dayBlend * 0.25);

    // Broad daylight fills up the full 2160 px glasshouse so webs shimmer silver
    // and spiders/platforms/falling pots are readable at every camera elevation.
    lm.point(760, 340, 820, skyCol, S.lerp(0.38, 0.58, dayBlend));
    lm.point(1360, 460, 840, dayCol, S.lerp(0.36, 0.56, dayBlend));
    lm.point(640, 880, 820, skyCol, S.lerp(0.35, 0.54, dayBlend));
    lm.point(1380, 960, 820, dayCol, S.lerp(0.36, 0.56, dayBlend));
    lm.point(1780, 1140, 460, dayCol, S.lerp(0.42, 0.58, dayBlend));
    lm.point(980, 1340, 880, dayCol, S.lerp(0.34, 0.55, dayBlend));
    lm.point(1380, 1780, 780, dayCol, S.lerp(0.32, 0.52, dayBlend));

    // Slanting daylight shafts through the pitched roof glass onto the galleries and floor.
    lm.shaft(
      [[480, 210], [880, 150], [680, 1400], [320, 1400]],
      dayCol,
      S.lerp(0.38, 0.72, dayBlend)
    );
    lm.shaft(
      [[1020, 180], [1480, 300], [1280, 1680], [840, 1680]],
      dayCol,
      S.lerp(0.38, 0.76, dayBlend)
    );
    lm.shaft(
      [[1480, 620], [1840, 680], [1640, FLOOR], [1220, FLOOR]],
      dayCol,
      S.lerp(0.32, 0.68, dayBlend)
    );

    // The green enamel grow lamp over the potting bench (x = 436, y = 1658).
    const warm = S.clamp(mk.growLamp ?? 0, 0, 1);
    const flick = S.light.flicker(cache.noise, t * 0.9, 0.55 * (1 - warm));
    const lampPower = S.lerp(0.75 * flick, 1.0, warm);
    const lampCol = S.mixHex(P.amber, P.dawn, warm * 0.35);

    lm.point(GROW_LAMP.x, GROW_LAMP.y + 12, 340, lampCol, 0.55 * lampPower);
    lm.cone(GROW_LAMP.x, GROW_LAMP.y + 6, Math.PI / 2, 1.28, 420, lampCol, 0.65 * lampPower);
    lm.point(GROW_LAMP.x, BENCH.y - 6, 260, lampCol, 0.48 * lampPower);

    if (dayBlend > 0.05) {
      lm.point(150, 1330, 320, P.amber, 0.38 * dayBlend);
      lm.point(150, 765, 240, P.amber, 0.28 * dayBlend);
    }

    void live;
    return lampPower;
  }

  function glow(g, lm, live, t, mk, flick) {
    const mood = S.clamp(mk.mood ?? 0, 0, 1);
    const glass = glassClearOf(mk);
    const dayBlend = S.clamp(Math.max(mood, glass * 0.85), 0, 1);
    const dayCol = S.mixHex(S.mixHex(P.moon, P.bone, 0.55), P.dawn, dayBlend);

    // Visible daylight beams slanting through the glasshouse air.
    S.light.beam(
      g,
      [[480, 210], [880, 150], [680, 1380], [320, 1380]],
      dayCol,
      S.lerp(0.14, 0.26, dayBlend)
    );
    S.light.beam(
      g,
      [[1020, 180], [1480, 300], [1280, 1650], [840, 1650]],
      dayCol,
      S.lerp(0.15, 0.28, dayBlend)
    );
    S.light.beam(
      g,
      [[1480, 620], [1840, 680], [1640, FLOOR], [1220, FLOOR]],
      dayCol,
      S.lerp(0.12, 0.24, dayBlend)
    );

    // Backlit silver daylight bloom behind the big glass-pane webs while dirty.
    if (dayBlend < 0.95) {
      const silverAlpha = 0.13 * (1 - dayBlend);
      for (const [wx, wy, wr] of [
        [520, 355, 220], [920, 305, 220], [1340, 390, 230],
        [560, 670, 205], [935, 740, 220], [1335, 745, 220],
        [310, 1005, 180], [1595, 1005, 180], [715, 1310, 170], [1195, 1275, 170],
      ]) {
        S.light.glow(g, wx, wy, wr, P.silk, silverAlpha);
      }
    }

    // Grow-lamp bulb & warm pool bloom on the potting bench and seed packets.
    const warm = S.clamp(mk.growLamp ?? 0, 0, 1);
    const lampPower = typeof flick === 'number' ? flick : S.lerp(0.8, 1, warm);
    S.light.glow(g, GROW_LAMP.x, GROW_LAMP.y + 8, 95, P.amber, (0.38 + 0.22 * warm) * lampPower);
    S.light.glow(g, GROW_LAMP.x, GROW_LAMP.y + 7, 22, P.bone, 0.72 * lampPower);
    S.light.glow(g, GROW_LAMP.x + 12, BENCH.y - 10, 170, P.amber, (0.18 + 0.16 * warm) * lampPower);

    // During the makeover and in the clean state, spared marked sacs' ribbons catch the light.
    const sacGlow = S.clamp(Math.max(mood, glass, mk.plants ?? 0), 0, 1);
    if (sacGlow > 0.05) {
      const sacs = live?.markedSacs?.length ? live.markedSacs : MARKED_SACS.map((s) => ({ ...s, alive: true }));
      for (const sac of sacs) {
        if (sac.alive === false) continue;
        const meta = MARKED_SACS.find((m) => Math.abs(m.x - sac.x) < 20) || { side: -1 };
        const rx = meta.side === 0 ? sac.x : sac.x + meta.side * 12;
        const shimmer = 0.75 + 0.25 * Math.sin(t * 2.4 + sac.x * 0.01);
        S.light.glow(g, rx, sac.y, 48, P.dawn, 0.38 * sacGlow * shimmer);
        S.light.glow(g, rx, sac.y, 15, P.bone, 0.48 * sacGlow * shimmer);
      }
    }

    // Golden morning bloom on the lifted two-storey sunflower heads & pollen wave front.
    const growth = plantGrowthOf(mk);
    if (growth > 0.05 && growth < 0.98) {
      const waveY = S.lerp(FLOOR - 80, 520, growth);
      for (let i = -3; i <= 3; i++) {
        const sx = 1020 + i * 58 + Math.sin(t * 4 + i) * 18;
        const sy = waveY + Math.cos(t * 3 + i * 2) * 24;
        S.light.glow(g, sx, sy, 42, P.dawn, 0.32 * Math.sin(growth * Math.PI));
        S.light.glow(g, sx, sy, 10, P.bone, 0.55 * Math.sin(growth * Math.PI));
      }
    }
    if (growth > 0.2) {
      S.light.glow(g, 1152, 536, 120, P.dawn, 0.28 * growth);
      S.light.glow(g, 1192, 804, 105, P.dawn, 0.26 * growth);
      S.light.glow(g, 1188, 1264, 85, P.dawn, 0.22 * growth);
    }

    void lm;
  }

  function beat() {}

  S.rooms.attachArt('greenhouse', {
    paint,
    ambient,
    drawSky,
    drawProps,
    drawOnFurniture,
    drawMarkedSac,
    lights,
    glow,
    beat,
  });
})();
