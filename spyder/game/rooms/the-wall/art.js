/*
 * Spyder — Room 15, The Wall: painting, light and glow.
 *
 * The logic is in room.js (layout, rules, beats) and lib/bosses/old-grey.js
 * (Old Grey). This file paints the chimney hollow behind the Living Room
 * fireplace, reads the boss's phase through `live.world.boss`, and stages
 * the dawn shafts and falling silk sheets during the makeover.
 *
 * Inside the chimney breast: soot-black bricks in Flemish bond, patches of
 * old lath-and-plaster where the Living Room wall shows through, the back
 * of the cast-iron fireback with its tree in relief, the flue rising out of
 * frame into darkness, and a cliff of ancient grey-and-cream silk. When Old
 * Grey climbs out into the morning, the light grows, the silk falls away in
 * sheets, and the whole family portrait is revealed behind the last nest.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const { paintShape, rectPoints, roundedRectPoints, ellipsePoints, softShadow, stain, wobblyPath } = S.paint;

  // ── Layout (must match room.js) ───────────────────────────────────────
  const FLOOR_LINE = 935;
  const GROUND = 935;
  const FLUE = { x0: 840, x1: 1080, y: 120 };
  const MANTEL = { x0: 700, x1: 1220, y: 360, h: 26 };
  const FIREBACK = { x0: 840, x1: 1080, y0: 760, y1: 935 };
  const PORTRAIT = { x: 825, y: 432, w: 270, h: 252 };
  const LIGHT_DIR = { x: 0, y: 0.85 }; // lit from the hearth below while dirty

  const RUBBLE_SLABS = [
    { name: 'rubble-l1', x0: 120, x1: 380, y: 820, side: -1, corbels: 3 },
    { name: 'rubble-l2', x0: 300, x1: 520, y: 700, side: -1, corbels: 3 },
    { name: 'rubble-l3', x0: 120, x1: 340, y: 580, side: -1, corbels: 3 },
    { name: 'ledge-l', x0: 460, x1: 620, y: 470, side: -1, ledge: true },
    { name: 'rubble-r1', x0: 1540, x1: 1800, y: 820, side: 1, corbels: 3 },
    { name: 'rubble-r2', x0: 1400, x1: 1620, y: 700, side: 1, corbels: 3 },
    { name: 'rubble-r3', x0: 1580, x1: 1800, y: 580, side: 1, corbels: 3 },
    { name: 'ledge-r', x0: 1300, x1: 1460, y: 470, side: 1, ledge: true },
  ];

  const TONE = {
    brickDark: S.mixHex(P.soot, P.umber, 0.55),
    brickMid: S.mixHex(P.umber, P.walnut, 0.48),
    brickWarm: S.mixHex(P.walnut, P.rust, 0.34),
    brickClean: S.mixHex(P.walnut, P.oak, 0.42),
    mortar: S.mixHex(P.umber, P.taupe, 0.38),
    plaster: S.mixHex(P.linen, P.taupe, 0.48),
    plasterClean: S.mixHex(P.linen, P.bone, 0.35),
    lath: S.mixHex(P.walnut, P.oak, 0.35),
    iron: S.mixHex(P.soot, P.walnut, 0.24),
    ironRim: S.mixHex(P.oak, P.amber, 0.32),
    stone: S.mixHex(P.taupe, P.walnut, 0.45),
    stoneClean: S.mixHex(P.taupe, P.linen, 0.32),
    timber: S.mixHex(P.walnut, P.oak, 0.45),
    silk: P.silk,
    silkCream: S.mixHex(P.silk, P.linen, 0.45),
    silkGrey: S.mixHex(P.taupe, P.linen, 0.42),
  };

  const aged = (hex, clean, k = 1) =>
    clean ? hex : S.mixHex(S.shadeHex(hex, -0.2 * k), P.taupe, 0.22 * k);

  // Large flat shapes skip blurred innerShadow and rim to keep frame time fast.
  const FLAT = { rim: 0, innerShadow: 0 };

  function polyPath(g, pts) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
  }

  const bossOf = (live) => {
    const b = live && live.world && live.world.boss;
    return b && b.id === 'old-grey' ? b : null;
  };

  const makeoverOn = (mk) => Boolean(mk && ((mk.t ?? -1) >= 0 || mk.wipe > 0 || mk.window > 0));

  const lightOn = (live, mk) => {
    const b = bossOf(live);
    return Boolean((b && (b.phase === 'light' || b.dying)) || (mk && (mk.window > 0 || mk.wipe > 0)));
  };

  function dawnLevel(live, mk) {
    if (mk && mk.window > 0) return S.clamp(0.45 + mk.window * 0.55, 0, 1);
    const b = bossOf(live);
    if (!b) return mk && mk.wipe > 0 ? 0.65 : 0;
    if (b.dying) return 0.88;
    if (b.phase === 'light') return 0.62;
    return 0;
  }

  // ── Back layer: Flemish-bond bricks, plaster patches, fireback, silk cliff ──

  function paintBack(g, clean) {
    g.fillStyle = P.soot;
    g.fillRect(0, 0, 1920, 1080);

    paintBrickHollow(g, clean);
    paintChimneyCheeks(g, clean);
    paintPlasterPatches(g, clean);
    paintFlueThroat(g, clean);
    paintFireback(g, clean);

    if (!clean) {
      paintPortraitHint(g);
      paintSilkCliff(g);
    }
  }

  // Soot-black bricks laid in Flemish bond (alternating stretchers and headers
  // in every course, each header centred over the stretcher below).
  function paintBrickHollow(g, clean) {
    const baseColor = clean ? TONE.brickClean : TONE.brickMid;
    paintShape(g, rectPoints(0, 0, 1920, FLOOR_LINE + 4), {
      color: baseColor,
      lightDir: clean ? { x: 0, y: -1 } : LIGHT_DIR,
      light: clean ? 0.16 : 0.1,
      shadow: 0.42,
      strokes: 10,
      strokeAngle: 0,
      wobble: 0.4,
      seed: 2201,
      ...FLAT,
    });

    const rng = S.createRng(2202);
    const BH = 30;
    const SW = 88; // stretcher width
    const HW = 44; // header width
    const PAIR = SW + HW; // 132 px repeat

    let row = 0;
    for (let y = FLOOR_LINE - BH; y >= -BH; y -= BH, row++) {
      // Shift alternating courses by half a stretcher+header so headers center over stretchers
      const rowOffset = (row % 2) * (PAIR / 2) - PAIR;
      const distFromCenter = (x) => Math.abs(x - 960) / 960;
      const hearthWarmth = S.clamp((y - 420) / 520, 0, 1);
      const flueLight = S.clamp((440 - y) / 440, 0, 1);

      // Bed mortar joint
      g.fillStyle = S.rgba(P.soot, clean ? 0.42 : 0.65);
      g.fillRect(0, y - 2, 1920, 4);

      let cursor = rowOffset;
      let col = 0;
      while (cursor < 1940) {
        const isHeader = col % 2 === 1;
        const bw = isHeader ? HW : SW;
        const bx = cursor;
        cursor += bw;
        col++;

        if (bx + bw < 0 || bx > 1920) continue;
        // Skip bricks inside the open flue mouth
        if (y < FLUE.y + 8 && bx + bw > FLUE.x0 + 8 && bx < FLUE.x1 - 8) continue;

        const edgeDark = distFromCenter(bx + bw / 2);
        const roll = rng.next();
        let tone = roll < 0.25
          ? TONE.brickWarm
          : roll < 0.65
            ? (clean ? TONE.brickClean : TONE.brickMid)
            : TONE.brickDark;
        // Headers are often darker vitrified bricks in old Flemish bond brickwork
        if (isHeader && rng.chance(0.55)) {
          tone = S.mixHex(tone, P.soot, clean ? 0.25 : 0.42);
        }
        tone = S.shadeHex(tone, rng.range(-0.14, 0.1) - edgeDark * (clean ? 0.14 : 0.24));
        if (clean && flueLight > 0) {
          tone = S.mixHex(tone, P.oak, flueLight * (1 - edgeDark) * 0.28);
        }

        g.fillStyle = tone;
        g.fillRect(bx + 2, y + 2, bw - 4, BH - 4);

        // Occasional chipped brick face or soot crust
        if (rng.chance(0.22)) {
          g.fillStyle = S.rgba(P.soot, clean ? 0.14 : 0.28);
          g.fillRect(bx + 4, y + 5, bw - 8, BH * 0.45);
        }

        // Lit edge on each brick: lower edge catches hearth amber, upper edge catches flue light
        if (hearthWarmth > 0.1 && Math.abs(bx + bw / 2 - 960) < 680) {
          const a = hearthWarmth * (1 - Math.abs(bx + bw / 2 - 960) / 680) * (clean ? 0.16 : 0.22);
          g.fillStyle = S.rgba(P.amber, a);
          g.fillRect(bx + 3, y + BH - 4, bw - 6, 1.8);
        }
        if ((clean || flueLight > 0.25) && Math.abs(bx + bw / 2 - 960) < 620) {
          const a = flueLight * (1 - Math.abs(bx + bw / 2 - 960) / 620) * (clean ? 0.24 : 0.08);
          g.fillStyle = S.rgba(clean ? P.dawn : P.linen, a);
          g.fillRect(bx + 3, y + 2, bw - 6, 1.8);
        }

        // Perpend joint
        g.fillStyle = S.rgba(P.soot, clean ? 0.45 : 0.68);
        g.fillRect(bx - 1.5, y + 1, 3, BH - 2);
      }
    }

    // Soot wash up the central chimney flue path and in the deep corners
    const sootWash = g.createRadialGradient(960, 420, 80, 960, 460, 980);
    sootWash.addColorStop(0, S.rgba(P.soot, clean ? 0.08 : 0.28));
    sootWash.addColorStop(0.55, S.rgba(P.soot, clean ? 0.04 : 0.16));
    sootWash.addColorStop(1, S.rgba(P.soot, clean ? 0.28 : 0.56));
    g.fillStyle = sootWash;
    g.fillRect(0, 0, 1920, FLOOR_LINE);

    // Vertical creosote & soot streaks below the flue
    for (let i = 0; i < 14; i++) {
      const sx = 720 + rng.next() * 480;
      const sy = 120 + rng.next() * 140;
      const sh = 180 + rng.next() * 340;
      const sw = 12 + rng.next() * 26;
      const grad = g.createLinearGradient(0, sy, 0, sy + sh);
      grad.addColorStop(0, S.rgba(P.soot, clean ? 0.16 : 0.38));
      grad.addColorStop(1, S.rgba(P.soot, 0));
      g.fillStyle = grad;
      g.fillRect(sx - sw / 2, sy, sw, sh);
    }
  }

  // Corbelled brick side walls of the chimney breast stepping inward toward the top
  function paintChimneyCheeks(g, clean) {
    for (const side of [-1, 1]) {
      const xEdge = side < 0 ? 0 : 1920;
      const pts = side < 0
        ? [[0, 0], [340, 0], [250, 180], [180, 340], [116, 520], [92, FLOOR_LINE], [0, FLOOR_LINE]]
        : [[1920, 0], [1580, 0], [1670, 180], [1740, 340], [1804, 520], [1828, FLOOR_LINE], [1920, FLOOR_LINE]];

      paintShape(g, pts, {
        color: S.mixHex(P.soot, P.umber, clean ? 0.45 : 0.25),
        lightDir: { x: -side, y: -0.3 },
        light: 0.12,
        shadow: 0.45,
        strokes: 8,
        strokeAngle: Math.PI / 2,
        wobble: 1.2,
        seed: 2208 + side,
        ...FLAT,
      });

      // Stepped corbel brick noses catching the hearth/dawn light
      g.strokeStyle = S.rgba(clean ? P.oak : P.walnut, clean ? 0.38 : 0.24);
      g.lineWidth = 2.5;
      g.beginPath();
      for (let i = 1; i < pts.length - 1; i++) {
        if (i === 1) g.moveTo(pts[i][0], pts[i][1]);
        else g.lineTo(pts[i][0], pts[i][1]);
      }
      g.stroke();

      // Deep corner shadow along the cheek
      const cheekShadow = g.createLinearGradient(xEdge, 0, xEdge - side * 180, 0);
      cheekShadow.addColorStop(0, S.rgba(P.soot, 0.65));
      cheekShadow.addColorStop(1, S.rgba(P.soot, 0));
      g.fillStyle = cheekShadow;
      g.fillRect(side < 0 ? 0 : 1740, 0, 180, FLOOR_LINE);
    }
  }

  // Where the inner brick course has fallen away, old lime plaster and wooden
  // laths from the Living Room side show through.
  function paintPlasterPatches(g, clean) {
    const patches = [
      {
        x: 350, y: 210, w: 250, h: 215, seed: 2215,
        pts: [[376, 224], [488, 212], [584, 236], [596, 318], [568, 404], [452, 418], [362, 392], [352, 304]],
      },
      {
        x: 1320, y: 236, w: 230, h: 192, seed: 2218,
        pts: [[1350, 250], [1448, 238], [1534, 264], [1546, 344], [1512, 412], [1410, 420], [1334, 386], [1328, 312]],
      },
    ];

    for (const p of patches) {
      const plasterBase = S.mixHex(P.taupe, P.linen, clean ? 0.52 : 0.34);
      const prng = S.createRng(p.seed);

      // Soft mortar bed behind the broken brick course
      softShadow(g, p.x + p.w * 0.5, p.y + p.h * 0.5, p.w * 0.54, p.h * 0.52, 0.42);

      // Main exposed lime-plaster backing
      paintShape(g, p.pts, {
        color: plasterBase,
        lightDir: clean ? { x: 0, y: -1 } : LIGHT_DIR,
        light: 0.14,
        shadow: 0.38,
        strokes: 9,
        strokeAngle: Math.PI / 2,
        wobble: 3.0,
        seed: p.seed + 2,
        ...FLAT,
      });

      // Soft crumbled mortar rim where the brick face broke away
      g.strokeStyle = S.rgba(S.mixHex(P.soot, P.umber, 0.45), clean ? 0.52 : 0.68);
      g.lineWidth = 6;
      wobblyPath(g, p.pts, { wobble: 2.5, step: 18, seed: p.seed + 7 });
      g.stroke();
      g.strokeStyle = S.rgba(S.mixHex(P.linen, P.taupe, 0.5), clean ? 0.38 : 0.24);
      g.lineWidth = 2;
      wobblyPath(g, p.pts, { wobble: 2.0, step: 18, seed: p.seed + 8 });
      g.stroke();

      // Small inner window where the plaster itself has crumbled off, exposing 3 timber laths
      const lx0 = p.x + p.w * 0.24;
      const ly0 = p.y + p.h * 0.32;
      const lw = p.w * 0.52;
      const lh = p.h * 0.38;
      const lathHole = [
        [lx0 + 8, ly0],
        [lx0 + lw - 10, ly0 + 4],
        [lx0 + lw, ly0 + lh * 0.5],
        [lx0 + lw - 14, ly0 + lh],
        [lx0 + 12, ly0 + lh - 3],
        [lx0, ly0 + lh * 0.48],
      ];
      g.save();
      wobblyPath(g, lathHole, { wobble: 2.5, step: 12, seed: p.seed + 5 });
      g.clip();
      g.fillStyle = S.mixHex(P.soot, P.umber, 0.4);
      g.fillRect(lx0 - 10, ly0 - 10, lw + 20, lh + 20);

      const lathColor = aged(TONE.lath, clean, 0.7);
      for (let ly = ly0 + 4; ly < ly0 + lh; ly += 20) {
        g.fillStyle = S.shadeHex(lathColor, prng.range(-0.08, 0.08));
        g.fillRect(lx0 - 6, ly, lw + 12, 12);
        g.fillStyle = S.rgba(P.soot, 0.5);
        g.fillRect(lx0 - 6, ly + 12, lw + 12, 8);
      }
      g.strokeStyle = S.rgba(P.soot, 0.45);
      g.lineWidth = 4;
      wobblyPath(g, lathHole, { wobble: 2.5, step: 12, seed: p.seed + 5 });
      g.stroke();
      g.restore();

      // Hairline plaster cracks and damp stains
      stain(g, p.x + p.w * 0.65, p.y + p.h * 0.62, 48, P.umber, p.seed + 3, clean ? 0.12 : 0.24);
      g.strokeStyle = S.rgba(P.soot, clean ? 0.26 : 0.4);
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(p.x + p.w * 0.28, p.y + p.h * 0.22);
      g.lineTo(p.x + p.w * 0.38, p.y + p.h * 0.36);
      g.moveTo(p.x + p.w * 0.72, p.y + p.h * 0.58);
      g.lineTo(p.x + p.w * 0.82, p.y + p.h * 0.78);
      g.stroke();
    }
  }

  // The flue mouth at the top centre: cut out so the live sky (darkness -> dawn)
  // shows through, framed by a corbelled brick throat arch and damper chain.
  function paintFlueThroat(g, clean) {
    const { x0, x1, y } = FLUE;
    const cx = (x0 + x1) / 2;

    // Punch out the flue shaft opening so drawSky() renders behind the back layer
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.moveTo(x0 - 16, 0);
    g.lineTo(x1 + 16, 0);
    g.lineTo(x1 + 6, y + 12);
    g.quadraticCurveTo(cx, y + 34, x0 - 6, y + 12);
    g.closePath();
    g.fill();
    g.restore();

    // Receding brick walls inside the flue shaft (semi-transparent over drawSky)
    g.save();
    g.beginPath();
    g.moveTo(x0 - 16, 0);
    g.lineTo(x1 + 16, 0);
    g.lineTo(x1 + 6, y + 12);
    g.quadraticCurveTo(cx, y + 34, x0 - 6, y + 12);
    g.closePath();
    g.clip();

    for (let fy = 16; fy <= y + 16; fy += 22) {
      const k = fy / (y + 20);
      g.strokeStyle = S.rgba(P.soot, clean ? 0.25 : 0.55);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x0 - 14, fy);
      g.quadraticCurveTo(cx, fy + 8 * k, x1 + 14, fy);
      g.stroke();
    }
    const leftFlue = g.createLinearGradient(x0 - 12, 0, x0 + 48, 0);
    leftFlue.addColorStop(0, S.rgba(P.soot, clean ? 0.55 : 0.85));
    leftFlue.addColorStop(1, S.rgba(P.soot, 0));
    g.fillStyle = leftFlue;
    g.fillRect(x0 - 16, 0, 68, y + 36);

    const rightFlue = g.createLinearGradient(x1 + 12, 0, x1 - 48, 0);
    rightFlue.addColorStop(0, S.rgba(P.soot, clean ? 0.55 : 0.85));
    rightFlue.addColorStop(1, S.rgba(P.soot, 0));
    g.fillStyle = rightFlue;
    g.fillRect(x1 - 52, 0, 68, y + 36);
    g.restore();

    // Brick arch voussoirs forming the flue throat lip at y ≈ 120
    const archN = 11;
    for (let i = 0; i < archN; i++) {
      const u0 = i / archN;
      const u1 = (i + 1) / archN;
      const ax0 = S.lerp(x0 - 22, x1 + 22, u0);
      const ax1 = S.lerp(x0 - 22, x1 + 22, u1);
      const archY0 = y + Math.sin(u0 * Math.PI) * 18;
      const archY1 = y + Math.sin(u1 * Math.PI) * 18;
      const pts = [
        [ax0 + 1, archY0 - 16],
        [ax1 - 1, archY1 - 16],
        [ax1 - 2, archY1 + 12],
        [ax0 + 2, archY0 + 12],
      ];
      paintShape(g, pts, {
        color: S.mixHex(clean ? TONE.brickClean : TONE.brickDark, P.rust, i % 2 ? 0.25 : 0.1),
        lightDir: { x: 0, y: clean ? -1 : 1 },
        light: 0.22,
        shadow: 0.45,
        strokes: 3,
        wobble: 0.4,
        seed: 2240 + i,
        ...FLAT,
      });
    }
    // Warm rim along the flue throat arch
    g.strokeStyle = S.rgba(clean ? P.dawn : P.oak, clean ? 0.5 : 0.22);
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x0 - 14, y + 10);
    g.quadraticCurveTo(cx, y + 28, x1 + 14, y + 10);
    g.stroke();

    // Old iron damper chain hanging on the left of the flue throat
    g.strokeStyle = S.mixHex(P.soot, P.gear, 0.35);
    g.lineWidth = 2.4;
    for (let cy = 12; cy < y + 62; cy += 10) {
      g.beginPath();
      g.ellipse(x0 + 16, cy, 3, 5, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = S.mixHex(P.gear, P.rust, 0.4);
    g.beginPath();
    g.arc(x0 + 16, y + 68, 7, 0, Math.PI * 2);
    g.fill();
  }

  // The back of the Living Room fireplace's cast-iron fireback, set into a
  // brick relieving arch at the base of the chimney wall, bearing a cast
  // relief of a tree.
  function paintFireback(g, clean) {
    const { x0, x1, y0, y1 } = FIREBACK;
    const cx = (x0 + x1) / 2;
    const w = x1 - x0;
    const archTop = y0 - 24;

    // Brick relieving arch around the fireback
    const archR = w / 2 + 24;
    const archCenterY = y0 + 28;
    for (let i = 0; i < 15; i++) {
      const a0 = Math.PI + (i / 15) * Math.PI + 0.01;
      const a1 = Math.PI + ((i + 1) / 15) * Math.PI - 0.01;
      const rIn = archR - 4;
      const rOut = archR + 24;
      const pts = [
        [cx + Math.cos(a0) * rIn, archCenterY + Math.sin(a0) * (rIn * 0.55)],
        [cx + Math.cos(a0) * rOut, archCenterY + Math.sin(a0) * (rOut * 0.55)],
        [cx + Math.cos(a1) * rOut, archCenterY + Math.sin(a1) * (rOut * 0.55)],
        [cx + Math.cos(a1) * rIn, archCenterY + Math.sin(a1) * (rIn * 0.55)],
      ];
      paintShape(g, pts, {
        color: S.mixHex(clean ? TONE.brickClean : TONE.brickMid, P.rust, (i % 3) * 0.14),
        lightDir: { x: 0, y: 1 },
        light: 0.22,
        shadow: 0.45,
        strokes: 3,
        wobble: 0.3,
        seed: 2250 + i,
        ...FLAT,
      });
    }

    // Warm hearth light seeping around the edges of the iron plate
    const seep = g.createRadialGradient(cx, y1 - 20, 20, cx, y1 - 30, w * 0.72);
    seep.addColorStop(0, S.rgba(P.amber, clean ? 0.32 : 0.42));
    seep.addColorStop(0.6, S.rgba(P.ember, 0.16));
    seep.addColorStop(1, S.rgba(P.ember, 0));
    g.fillStyle = seep;
    g.fillRect(x0 - 30, archTop - 20, w + 60, y1 - archTop + 24);

    // Outer cast-iron plate with arched crest
    const platePts = [
      [x0, y1],
      [x0, y0 + 22],
      [x0 + 18, y0 + 4],
      [cx - 46, archTop + 6],
      [cx, archTop],
      [cx + 46, archTop + 6],
      [x1 - 18, y0 + 4],
      [x1, y0 + 22],
      [x1, y1],
    ];
    paintShape(g, platePts, {
      color: aged(TONE.iron, clean, 0.6),
      lightDir: { x: 0, y: 1 },
      light: 0.2,
      shadow: 0.48,
      strokes: 10,
      strokeAngle: Math.PI / 2,
      wobble: 0.5,
      seed: 2260,
      ...FLAT,
    });

    // Raised cast-iron border moulding & inner recessed panel
    const innerPts = [
      [x0 + 14, y1 - 8],
      [x0 + 14, y0 + 28],
      [x0 + 28, y0 + 14],
      [cx - 38, archTop + 18],
      [cx, archTop + 13],
      [cx + 38, archTop + 18],
      [x1 - 28, y0 + 14],
      [x1 - 14, y0 + 28],
      [x1 - 14, y1 - 8],
    ];
    g.strokeStyle = S.rgba(P.soot, 0.85);
    g.lineWidth = 5;
    polyPath(g, innerPts);
    g.stroke();

    g.strokeStyle = S.rgba(TONE.ironRim, clean ? 0.55 : 0.45);
    g.lineWidth = 2;
    polyPath(g, innerPts);
    g.stroke();

    // Corner iron studs / rivets holding the fireback
    for (const [rx, ry] of [
      [x0 + 9, y0 + 34], [x1 - 9, y0 + 34],
      [x0 + 9, y1 - 24], [x1 - 9, y1 - 24],
      [cx, archTop + 8],
    ]) {
      g.fillStyle = P.soot;
      g.beginPath();
      g.arc(rx, ry, 4.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = S.rgba(TONE.ironRim, 0.65);
      g.beginPath();
      g.arc(rx - 0.8, ry + 1, 2.2, 0, Math.PI * 2);
      g.fill();
    }

    // Cast relief of the tree (roots, gnarled trunk, boughs, leaf clusters)
    const treeBaseY = y1 - 16;
    const branches = [
      [cx, treeBaseY - 58, cx - 26, y0 + 68, cx - 64, y0 + 54, 5.5],
      [cx, treeBaseY - 72, cx + 28, y0 + 64, cx + 66, y0 + 50, 5.5],
      [cx - 4, treeBaseY - 84, cx - 34, y0 + 34, cx - 54, y0 + 18, 4.5],
      [cx + 4, treeBaseY - 86, cx + 34, y0 + 32, cx + 56, y0 + 16, 4.5],
      [cx, treeBaseY - 96, cx - 14, y0 + 12, cx - 24, archTop + 30, 3.8],
      [cx, treeBaseY - 96, cx + 16, y0 + 12, cx + 26, archTop + 30, 3.8],
      [cx, treeBaseY - 102, cx, y0 + 8, cx, archTop + 24, 3.6],
    ];
    const roots = [
      [cx - 6, treeBaseY - 14, cx - 24, treeBaseY - 2, cx - 48, treeBaseY + 2, 4.5],
      [cx - 2, treeBaseY - 10, cx - 12, treeBaseY + 1, cx - 22, treeBaseY + 4, 3.8],
      [cx + 2, treeBaseY - 10, cx + 12, treeBaseY + 1, cx + 24, treeBaseY + 4, 3.8],
      [cx + 6, treeBaseY - 14, cx + 24, treeBaseY - 2, cx + 50, treeBaseY + 2, 4.5],
    ];
    const foliage = [
      [cx - 64, y0 + 50, 22, 13],
      [cx + 66, y0 + 46, 22, 13],
      [cx - 52, y0 + 18, 24, 15],
      [cx + 54, y0 + 16, 24, 15],
      [cx - 26, archTop + 32, 25, 16],
      [cx + 26, archTop + 32, 25, 16],
      [cx, archTop + 26, 28, 17],
      [cx - 28, y0 + 36, 22, 14],
      [cx + 28, y0 + 36, 22, 14],
      [cx, y0 + 28, 26, 16],
    ];

    const drawTreePass = (ox, oy, color, foliageAlpha) => {
      g.save();
      g.translate(ox, oy);
      g.lineCap = 'round';
      g.fillStyle = S.rgba(color, foliageAlpha);
      for (const [fx, fy, rx, ry] of foliage) {
        g.beginPath();
        g.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(cx - 14, treeBaseY);
      g.quadraticCurveTo(cx - 9, treeBaseY - 48, cx - 7, treeBaseY - 98);
      g.lineTo(cx + 7, treeBaseY - 98);
      g.quadraticCurveTo(cx + 9, treeBaseY - 48, cx + 14, treeBaseY);
      g.closePath();
      g.fill();

      g.strokeStyle = color;
      for (const [bx0, by0, bcx, bcy, bx1, by1, bw] of [...branches, ...roots]) {
        g.lineWidth = bw;
        g.beginPath();
        g.moveTo(bx0, by0);
        g.quadraticCurveTo(bcx, bcy, bx1, by1);
        g.stroke();
      }
      g.restore();
    };

    drawTreePass(-1.5, -2.5, P.soot, 0.75);
    drawTreePass(0, 0, S.mixHex(TONE.iron, P.walnut, 0.45), 0.55);
    drawTreePass(0.8, 1.8, S.mixHex(TONE.ironRim, P.amber, 0.25), 0.35);

    g.strokeStyle = S.rgba(TONE.ironRim, 0.55);
    g.lineWidth = 1.4;
    for (const dx of [-4, 0, 4]) {
      g.beginPath();
      g.moveTo(cx + dx * 1.4, treeBaseY - 6);
      g.quadraticCurveTo(cx + dx * 0.8, treeBaseY - 50, cx + dx, treeBaseY - 92);
      g.stroke();
    }
  }

  // A faint glimpse of the portrait's gilt frame behind the central silk cliff
  // in the dirty room, so its reveal in the makeover feels earned.
  function paintPortraitHint(g) {
    g.save();
    g.globalAlpha = 0.22;
    drawPortrait(g, PORTRAIT.x, PORTRAIT.y, PORTRAIT.w, PORTRAIT.h, false);
    g.restore();
  }

  // The cliff of silk: sweeping catenary sheets, vertical ribbed silk columns,
  // and ancient layered draperies in grey and cream catching the low amber
  // glow from the hearth.
  function paintSilkCliff(g) {
    const srng = S.createRng(2205);

    // 1. Broad, soft background silk canopies spanning from the flue to the rubble steps
    const canopies = [
      [[840, 110], [1080, 110], [1460, 380], [1740, 520], [1560, 680], [960, 640], [360, 680], [180, 520], [460, 380]],
      [[700, 220], [1220, 220], [1540, 480], [1340, 670], [960, 690], [580, 670], [380, 480]],
      [[200, 360], [660, 310], [740, 580], [380, 680], [160, 560]],
      [[1720, 360], [1260, 310], [1180, 580], [1540, 680], [1760, 560]],
    ];
    canopies.forEach((pts, idx) => {
      const grad = g.createLinearGradient(960, 120, 960, 700);
      grad.addColorStop(0, S.rgba(TONE.silkGrey, 0.05));
      grad.addColorStop(0.55, S.rgba(TONE.silkCream, 0.09));
      grad.addColorStop(1, S.rgba(S.mixHex(TONE.silkCream, P.amber, 0.35), 0.14));
      g.fillStyle = grad;
      wobblyPath(g, pts, { wobble: 10, step: 18, seed: 2270 + idx });
      g.fill();
    });

    // 2. Vertical ribbed silk tubes & columns woven between the flue, mantel, and pods
    const columns = [
      { x0: 250, y0: 320, x1: 270, y1: 660, w0: 70, w1: 110 },
      { x0: 590, y0: 240, x1: 630, y1: 680, w0: 85, w1: 130 },
      { x0: 870, y0: 118, x1: 790, y1: 640, w0: 75, w1: 140 },
      { x0: 960, y0: 118, x1: 960, y1: 680, w0: 110, w1: 190 },
      { x0: 1050, y0: 118, x1: 1130, y1: 640, w0: 75, w1: 140 },
      { x0: 1330, y0: 240, x1: 1290, y1: 680, w0: 85, w1: 130 },
      { x0: 1670, y0: 320, x1: 1650, y1: 660, w0: 70, w1: 110 },
    ];
    columns.forEach((col, idx) => {
      const pts = [
        [col.x0 - col.w0 * 0.5, col.y0],
        [col.x0 + col.w0 * 0.5, col.y0],
        [col.x1 + col.w1 * 0.5, col.y1],
        [col.x1, col.y1 + 22],
        [col.x1 - col.w1 * 0.5, col.y1],
      ];
      const grad = g.createLinearGradient(col.x0, col.y0, col.x1, col.y1);
      grad.addColorStop(0, S.rgba(TONE.silkGrey, 0.04));
      grad.addColorStop(0.5, S.rgba(TONE.silkCream, 0.1));
      grad.addColorStop(1, S.rgba(S.mixHex(TONE.silkCream, P.amber, 0.35), 0.16));
      g.fillStyle = grad;
      wobblyPath(g, pts, { wobble: 6, step: 14, seed: 2285 + idx });
      g.fill();

      // Internal silk ribs running down each column
      for (let r = -3; r <= 3; r++) {
        const u = r / 3.5;
        const sx = col.x0 + u * col.w0 * 0.45;
        const ex = col.x1 + u * col.w1 * 0.45;
        g.strokeStyle = S.rgba(S.mixHex(P.silk, P.amber, 0.2), 0.09 + (1 - Math.abs(u)) * 0.08);
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(sx, col.y0);
        g.quadraticCurveTo((sx + ex) * 0.5 + srng.range(-10, 10), (col.y0 + col.y1) * 0.5, ex, col.y1);
        g.stroke();
      }
    });

    // 3. Layered catenary sheets of ancient silk with warm amber-lit lower hems
    for (let i = 0; i < 28; i++) {
      const x0 = 140 + srng.next() * 1400;
      const w = 160 + srng.next() * 280;
      const y0 = 125 + srng.next() * 490;
      const h = 85 + srng.next() * 195;
      const sway = srng.range(-8, 8);
      const warmth = S.clamp((y0 + h - 240) / 540, 0, 1);
      const sheetColor = S.mixHex(i % 3 === 0 ? TONE.silkGrey : TONE.silkCream, P.amber, warmth * 0.34);

      const grad = g.createLinearGradient(x0, y0, x0, y0 + h);
      grad.addColorStop(0, S.rgba(sheetColor, 0.02));
      grad.addColorStop(0.65, S.rgba(sheetColor, 0.08 + srng.next() * 0.06));
      grad.addColorStop(1, S.rgba(S.mixHex(sheetColor, P.amber, warmth * 0.45), 0.16 + srng.next() * 0.08));
      g.fillStyle = grad;
      wobblySheet(g, x0, y0, w, h, sway, 2206 + i);

      // Lit lower catenary hem catching the hearth glow
      g.strokeStyle = S.rgba(S.mixHex(P.silk, P.amber, warmth * 0.48), 0.15 + warmth * 0.16);
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(x0 + 10, y0 + h * 0.78);
      g.quadraticCurveTo(x0 + w * 0.5 + sway, y0 + h + 14, x0 + w - 10, y0 + h * 0.76);
      g.stroke();
    }

    // 4. Sweeping catenary guy-lines and braided silk cables tying the cliff together
    for (let i = 0; i < 64; i++) {
      const ax = 150 + srng.next() * 1620;
      const ay = 120 + srng.next() * 520;
      const bx = S.clamp(ax + srng.range(-240, 240), 120, 1800);
      const by = ay + 40 + srng.next() * 170;
      const warmth = S.clamp((by - 280) / 550, 0, 1);
      g.strokeStyle = S.rgba(S.mixHex(P.silk, P.amber, warmth * 0.4), 0.1 + srng.next() * 0.16);
      g.lineWidth = 0.7 + srng.next() * 1.2;
      g.beginPath();
      g.moveTo(ax, ay);
      g.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 14 + srng.next() * 24, bx, by);
      g.stroke();
    }
  }

  function wobblySheet(g, x, y, w, h, sway, seed) {
    const pts = [
      [x, y + h * 0.85],
      [x + w * 0.12, y + h * 0.35 + sway],
      [x + w * 0.38, y + sway * 1.2],
      [x + w * 0.64, y - sway],
      [x + w * 0.88, y + h * 0.32 - sway],
      [x + w, y + h * 0.85],
      [x + w * 0.72, y + h + sway * 0.8],
      [x + w * 0.32, y + h - sway * 0.6],
    ];
    wobblyPath(g, pts, { wobble: 4.5, step: 14, seed });
    g.fill();
  }

  // ── Furniture layer: hearth floor, rubble steps, ledges, mantel, portrait ──

  function paintFurniture(g, clean) {
    if (clean) {
      drawPortrait(g, PORTRAIT.x, PORTRAIT.y, PORTRAIT.w, PORTRAIT.h, true);
    }
    paintHearthFloor(g, clean);
    paintRubbleSteps(g, clean);
    paintMantelBeam(g, clean);
  }

  function paintHearthFloor(g, clean) {
    const base = clean ? TONE.stoneClean : TONE.stone;
    paintShape(g, rectPoints(0, FLOOR_LINE, 1920, 1080 - FLOOR_LINE), {
      color: base,
      lightDir: { x: 0, y: -1 },
      light: 0.16,
      shadow: 0.38,
      strokes: 10,
      strokeAngle: 0,
      wobble: 0,
      seed: 2210,
      ...FLAT,
    });

    // Perspective hearth flagstones in three courses
    const rows = [FLOOR_LINE, 974, 1024, 1082];
    const rng = S.createRng(2211);
    const perspX = (x, k) => 960 + (x - 960) * k;

    for (let r = 0; r < 3; r++) {
      const y0 = rows[r];
      const y1 = rows[r + 1];
      const k0 = 1 + r * 0.12;
      const k1 = 1 + (r + 1) * 0.12;
      let x = -120;
      while (x < 2040) {
        const w = 130 + rng.range(0, 95);
        const xa = x;
        const xb = x + w;
        const centerDist = Math.abs((xa + xb) / 2 - 960) / 960;
        const hearthHeat = Math.max(0, 1 - centerDist * 2.1);
        let stoneTone = S.shadeHex(base, rng.range(-0.12, 0.08) - centerDist * 0.15);
        if (hearthHeat > 0) {
          stoneTone = S.mixHex(stoneTone, P.rust, hearthHeat * 0.28);
        }
        const quad = [
          [perspX(xa, k0) + 2, y0 + 2],
          [perspX(xb, k0) - 2, y0 + 2],
          [perspX(xb, k1) - 2, y1 - 2],
          [perspX(xa, k1) + 2, y1 - 2],
        ];
        paintShape(g, quad, {
          color: stoneTone,
          lightDir: { x: 0, y: -1 },
          light: 0.14,
          shadow: 0.26,
          strokes: 6,
          strokeAngle: 0,
          wobble: 1.2,
          seed: 2212 + r * 71 + Math.round(xa + 200),
          ...FLAT,
        });
        g.strokeStyle = S.rgba(hearthHeat > 0.2 ? P.amber : P.linen, (clean ? 0.22 : 0.14) + hearthHeat * 0.18);
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(quad[0][0] + 2, y0 + 3);
        g.lineTo(quad[1][0] - 2, y0 + 3);
        g.stroke();
        x = xb;
      }
    }

    // The central hearth ember-and-ash bed right beneath the fireback (x 720–1200)
    const emberPool = g.createRadialGradient(960, FLOOR_LINE + 18, 12, 960, FLOOR_LINE + 22, 260);
    emberPool.addColorStop(0, S.rgba(P.amber, clean ? 0.38 : 0.52));
    emberPool.addColorStop(0.45, S.rgba(P.ember, clean ? 0.22 : 0.34));
    emberPool.addColorStop(1, S.rgba(P.rust, 0));
    g.fillStyle = emberPool;
    g.beginPath();
    g.ellipse(960, FLOOR_LINE + 22, 260, 34, 0, 0, Math.PI * 2);
    g.fill();

    // Banked ash and glowing coals in the hearth hollow
    const erng = S.createRng(2214);
    for (let i = 0; i < 28; i++) {
      const ex = 790 + erng.next() * 340;
      const ey = FLOOR_LINE + 3 + erng.next() * 24;
      const er = 5 + erng.next() * 11;
      const hot = 1 - Math.abs(ex - 960) / 200;
      g.fillStyle = hot > 0.35 && erng.chance(0.55)
        ? S.rgba(S.mixHex(P.ember, P.amber, erng.next()), 0.55 + hot * 0.3)
        : S.rgba(S.mixHex(P.taupe, P.soot, 0.5), 0.65);
      g.beginPath();
      g.ellipse(ex, ey, er, er * 0.45, erng.range(-0.2, 0.2), 0, Math.PI * 2);
      g.fill();
    }

    // Crisp hearth lip at y = 935 so the floor plane reads clearly
    g.fillStyle = S.rgba(P.soot, 0.68);
    g.fillRect(0, FLOOR_LINE - 2, 1920, 4);
    g.fillStyle = S.rgba(clean ? P.bone : P.linen, clean ? 0.3 : 0.18);
    g.fillRect(0, FLOOR_LINE + 1, 1920, 2.5);
  }

  // The six rubble steps and two upper corbel ledges at the exact platform
  // positions in room.js.
  function paintRubbleSteps(g, clean) {
    for (const s of RUBBLE_SLABS) {
      const w = s.x1 - s.x0;
      const cx = (s.x0 + s.x1) / 2;
      const slabH = s.ledge ? 20 : 22;
      const toHearth = {
        x: S.clamp((960 - cx) / 700, -0.7, 0.7),
        y: clean ? -0.75 : 0.75,
      };

      softShadow(g, cx - s.side * 8, s.y + slabH + 22, w * 0.52, 22, 0.48);

      // Corbelled brick courses stepping down underneath the stone slab
      const courses = s.ledge ? 2 : 3;
      const courseH = 15;
      for (let c = courses; c >= 1; c--) {
        const inset = c * 14;
        const cy = s.y + slabH + (c - 1) * courseH - 2;
        const cw = Math.max(40, w - inset * 2);
        const cx0 = s.side < 0 ? s.x0 + inset * 0.4 : s.x0 + inset * 1.6;
        paintShape(g, rectPoints(cx0, cy, cw, courseH + 2), {
          color: aged(S.mixHex(TONE.brickMid, TONE.brickWarm, (c % 2) * 0.4), clean),
          lightDir: toHearth,
          light: 0.22,
          shadow: 0.48,
          strokes: 5,
          strokeAngle: 0,
          wobble: 0.7,
          seed: 2300 + s.x0 + s.y + c * 13,
          ...FLAT,
        });
        g.fillStyle = S.rgba(P.soot, 0.6);
        for (let jx = cx0 + 42; jx < cx0 + cw - 18; jx += 48) {
          g.fillRect(jx, cy + 2, 3, courseH - 2);
        }
        g.fillStyle = S.rgba(P.amber, clean ? 0.14 : 0.22);
        g.fillRect(cx0 + 3, cy + courseH - 2, cw - 6, 2);
      }

      if (s.ledge) {
        const wx = cx;
        const wy = s.y + slabH + 14;
        g.fillStyle = S.mixHex(P.soot, P.rust, 0.35);
        g.beginPath();
        g.arc(wx, wy, 9, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = S.rgba(TONE.ironRim, 0.5);
        g.lineWidth = 1.5;
        g.stroke();
      }

      const slabColor = s.ledge
        ? aged(S.mixHex(P.taupe, P.oak, 0.38), clean)
        : aged(S.mixHex(P.oak, P.walnut, 0.42), clean);
      paintShape(g, rectPoints(s.x0, s.y, w, slabH), {
        color: slabColor,
        lightDir: { x: toHearth.x, y: -0.8 },
        light: 0.28,
        shadow: 0.44,
        strokes: 9,
        strokeAngle: 0,
        wobble: 0.9,
        seed: 2211 + s.x0 + s.y,
        ...FLAT,
      });

      const srng = S.createRng(2400 + s.x0 + s.y);
      g.strokeStyle = S.rgba(P.soot, 0.55);
      g.lineWidth = 2;
      for (let jx = s.x0 + 54; jx < s.x1 - 36; jx += 58 + srng.range(-10, 14)) {
        g.beginPath();
        g.moveTo(jx, s.y + 1);
        g.lineTo(jx + srng.range(-4, 4), s.y + slabH - 1);
        g.stroke();
      }

      if (!s.ledge) {
        const bx = s.side < 0 ? s.x0 + 8 : s.x1 - 44;
        paintShape(g, rectPoints(bx, s.y - 12, 34, 13), {
          color: aged(TONE.brickWarm, clean),
          lightDir: { x: -s.side, y: -1 },
          light: 0.24,
          shadow: 0.45,
          strokes: 3,
          wobble: 0.6,
          seed: 2450 + s.y + s.side,
          ...FLAT,
        });
      }

      g.fillStyle = S.rgba(clean ? P.bone : P.linen, clean ? 0.46 : 0.36);
      g.fillRect(s.x0 + 1, s.y, w - 2, 3.5);
      g.fillStyle = S.rgba(P.amber, clean ? 0.16 : 0.24);
      g.fillRect(s.x0 + 2, s.y + slabH - 2.5, w - 4, 2);
      g.fillStyle = S.rgba(P.soot, 0.6);
      g.fillRect(s.x0, s.y + slabH, w, 2);
    }
  }

  // The inside of the heavy mantel beam at y = 360 (x 700–1220), resting on
  // brick corbels and strapped with iron.
  function paintMantelBeam(g, clean) {
    const { x0, x1, y, h } = MANTEL;
    const w = x1 - x0;

    softShadow(g, (x0 + x1) / 2, y + h + 18, w * 0.52, 18, 0.5);

    for (const bx of [x0 + 8, x1 - 44]) {
      const corbelPts = [
        [bx, y + h],
        [bx + 36, y + h],
        [bx + 30, y + h + 34],
        [bx + 6, y + h + 34],
      ];
      paintShape(g, corbelPts, {
        color: aged(TONE.stone, clean),
        lightDir: { x: 0, y: 1 },
        light: 0.22,
        shadow: 0.48,
        strokes: 4,
        wobble: 0.6,
        seed: 2225 + bx,
        ...FLAT,
      });
    }

    paintShape(g, rectPoints(x0 - 6, y, w + 12, h), {
      color: aged(S.mixHex(TONE.timber, P.rust, 0.22), clean),
      lightDir: { x: 0, y: -1 },
      light: 0.28,
      shadow: 0.48,
      strokes: 12,
      strokeAngle: 0,
      wobble: 0.6,
      seed: 2220,
      ...FLAT,
    });

    g.strokeStyle = S.rgba(P.soot, 0.45);
    g.lineWidth = 1.4;
    for (const gy of [y + 8, y + 15, y + 21]) {
      g.beginPath();
      g.moveTo(x0 + 18, gy);
      g.bezierCurveTo(x0 + w * 0.3, gy - 2, x0 + w * 0.7, gy + 2, x1 - 18, gy);
      g.stroke();
    }

    for (const sx of [x0 + 22, x1 - 38]) {
      g.fillStyle = S.mixHex(P.soot, P.gear, 0.35);
      g.fillRect(sx, y - 1, 16, h + 2);
      g.fillStyle = S.rgba(TONE.ironRim, 0.55);
      for (const by of [y + 6, y + h - 6]) {
        g.beginPath();
        g.arc(sx + 8, by, 2.4, 0, Math.PI * 2);
        g.fill();
      }
    }

    g.fillStyle = S.rgba(clean ? P.bone : P.linen, clean ? 0.48 : 0.36);
    g.fillRect(x0 - 4, y, w + 8, 3.5);
    g.fillStyle = S.rgba(P.amber, clean ? 0.2 : 0.28);
    g.fillRect(x0 - 2, y + h - 2.5, w + 4, 2);
  }

  // The whole family portrait: four figures — a tall man (Arthur), a woman
  // (Eleanor), a boy of about eight (Thomas) holding the hand of a smiling
  // woman in a cardigan (Agatha — "A."), painted in the Living Room's
  // storybook oil-portrait style without detailed facial features.
  function drawPortrait(g, x, y, w, h, clean) {
    softShadow(g, x + w / 2, y + h / 2 + 12, w * 0.56, h * 0.54, 0.55);

    // Hanging wire and brass pin under the mantel beam (matching the Living Room portrait)
    g.strokeStyle = S.rgba(P.soot, 0.72);
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(x + 44, y + 3);
    g.lineTo(x + w / 2, y - 28);
    g.lineTo(x + w - 44, y + 3);
    g.stroke();
    g.fillStyle = clean ? P.brass : S.mixHex(P.brass, P.umber, 0.4);
    g.beginPath();
    g.arc(x + w / 2, y - 28, 4.2, 0, Math.PI * 2);
    g.fill();

    // Moulded gilt and walnut frame
    const frameBase = clean ? S.mixHex(P.brass, P.oak, 0.32) : S.mixHex(P.oak, P.walnut, 0.45);
    paintShape(g, roundedRectPoints(x, y, w, h, 4), {
      color: frameBase,
      lightDir: { x: 0, y: -1 },
      light: 0.34,
      shadow: 0.46,
      strokes: 10,
      wobble: 0.5,
      seed: 2221,
      ...FLAT,
    });

    // Outer and inner frame bevels
    g.strokeStyle = S.rgba(clean ? P.bone : P.linen, clean ? 0.45 : 0.22);
    g.lineWidth = 2;
    g.strokeRect(x + 2, y + 2, w - 4, h - 4);
    g.strokeStyle = S.rgba(P.soot, 0.65);
    g.lineWidth = 3;
    g.strokeRect(x + 17, y + 17, w - 34, h - 34);

    // Ornament beads along top and bottom frame rails (matching the Living Room portrait)
    g.fillStyle = S.rgba(clean ? S.mixHex(P.brass, P.bone, 0.4) : P.brass, clean ? 0.85 : 0.45);
    for (let i = 0; i <= 24; i++) {
      const bx = x + 14 + (i / 24) * (w - 28);
      g.beginPath();
      g.arc(bx, y + 9, 2.1, 0, Math.PI * 2);
      g.arc(bx, y + h - 9, 2.1, 0, Math.PI * 2);
      g.fill();
    }

    // Inner gilt slip
    const cx = x + 22;
    const cy = y + 22;
    const cw = w - 44;
    const ch = h - 44;
    g.strokeStyle = S.rgba(clean ? P.brass : P.oak, 0.75);
    g.lineWidth = 2;
    g.strokeRect(cx - 2, cy - 2, cw + 4, ch + 4);

    // Painterly oil canvas background
    const canvasColor = clean
      ? S.mixHex(P.moss, P.umber, 0.38)
      : S.mixHex(P.umber, P.soot, 0.42);
    paintShape(g, rectPoints(cx, cy, cw, ch), {
      color: canvasColor,
      lightDir: { x: -0.2, y: -0.9 },
      light: 0.22,
      shadow: 0.48,
      strokes: 28,
      strokeAngle: 0.55,
      strokeJitter: 0.8,
      wobble: 0,
      seed: 2222,
      ...FLAT,
    });

    g.save();
    g.beginPath();
    g.rect(cx, cy, cw, ch);
    g.clip();

    // Soft warm studio backdrop glow behind the family
    const studioGlow = g.createRadialGradient(cx + cw * 0.52, cy + ch * 0.42, 12, cx + cw * 0.52, cy + ch * 0.45, cw * 0.62);
    studioGlow.addColorStop(0, S.rgba(P.amber, clean ? 0.26 : 0.1));
    studioGlow.addColorStop(1, S.rgba(P.soot, 0.38));
    g.fillStyle = studioGlow;
    g.fillRect(cx, cy, cw, ch);

    const skin = clean ? S.mixHex(P.bone, P.linen, 0.35) : S.mixHex(P.linen, P.taupe, 0.38);
    const skinShade = S.shadeHex(skin, -0.14);
    const bottomY = cy + ch;

    // Helper for painterly figure coats with soft brush shading
    const paintCoat = (fx, shoulderY, halfW, hex, seed) => {
      const pts = [
        [fx - halfW, bottomY + 4],
        [fx - halfW * 1.02, shoulderY + 18],
        [fx - halfW * 0.68, shoulderY + 2],
        [fx, shoulderY - 3],
        [fx + halfW * 0.68, shoulderY + 2],
        [fx + halfW * 1.02, shoulderY + 18],
        [fx + halfW, bottomY + 4],
      ];
      paintShape(g, pts, {
        color: hex,
        lightDir: { x: -0.25, y: -0.9 },
        light: 0.24,
        shadow: 0.45,
        strokes: 8,
        strokeAngle: Math.PI / 2,
        wobble: 0.8,
        seed,
        ...FLAT,
      });
    };

    // 1. Tall man (Arthur, left): dark walnut coat, shirt collar, tie
    const mX = cx + cw * 0.19;
    const mHeadY = cy + ch * 0.26;
    const mShoulderY = mHeadY + 21;
    paintCoat(mX, mShoulderY, 29, S.mixHex(P.walnut, P.umber, 0.35), 2291);
    // Lapels, shirt V-collar and tie
    g.fillStyle = S.rgba(skin, 0.88);
    g.beginPath();
    g.moveTo(mX - 7, mShoulderY + 1);
    g.lineTo(mX + 7, mShoulderY + 1);
    g.lineTo(mX, mShoulderY + 23);
    g.closePath();
    g.fill();
    g.strokeStyle = S.mixHex(P.rust, P.umber, 0.35);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(mX, mShoulderY + 9);
    g.lineTo(mX, mShoulderY + 34);
    g.stroke();
    // Neck, hair & painterly oval head
    g.fillStyle = skinShade;
    g.fillRect(mX - 4.5, mHeadY + 11, 9, 10);
    g.fillStyle = S.mixHex(P.walnut, P.soot, 0.45);
    g.beginPath();
    g.ellipse(mX, mHeadY - 3, 14.5, 16, 0, 0, Math.PI * 2);
    g.fill();
    const mFace = g.createRadialGradient(mX - 3, mHeadY - 3, 2, mX, mHeadY, 16);
    mFace.addColorStop(0, skin);
    mFace.addColorStop(1, skinShade);
    g.fillStyle = mFace;
    g.beginPath();
    g.ellipse(mX + 0.5, mHeadY + 1, 13, 15.5, 0, 0, Math.PI * 2);
    g.fill();

    // 2. Woman (Eleanor, second from left): plum dress with soft shawl collar
    const wX = cx + cw * 0.42;
    const wHeadY = cy + ch * 0.32;
    const wShoulderY = wHeadY + 19;
    paintCoat(wX, wShoulderY, 25, S.mixHex(P.plum, P.umber, 0.2), 2292);
    // Soft cream shawl collar & brooch
    g.strokeStyle = S.rgba(skin, 0.82);
    g.lineWidth = 4;
    g.beginPath();
    g.arc(wX, wShoulderY + 1, 10.5, 0.14 * Math.PI, 0.86 * Math.PI);
    g.stroke();
    g.fillStyle = S.rgba(P.brass, 0.85);
    g.beginPath();
    g.arc(wX, wShoulderY + 12, 2.4, 0, Math.PI * 2);
    g.fill();
    // Neck, swept dark hair & painterly oval head
    g.fillStyle = skinShade;
    g.fillRect(wX - 4, wHeadY + 10, 8, 9);
    g.fillStyle = S.mixHex(P.walnut, P.soot, 0.35);
    g.beginPath();
    g.ellipse(wX, wHeadY - 2, 14, 15.5, -0.05, 0, Math.PI * 2);
    g.fill();
    const wFace = g.createRadialGradient(wX - 3, wHeadY - 3, 2, wX, wHeadY, 15);
    wFace.addColorStop(0, skin);
    wFace.addColorStop(1, skinShade);
    g.fillStyle = wFace;
    g.beginPath();
    g.ellipse(wX, wHeadY + 1, 12, 14.5, 0, 0, Math.PI * 2);
    g.fill();

    // 4. Smiling woman in a cardigan (Agatha — "A.", right): warm rust cardigan
    // over a cream blouse, head tilted gently toward the boy
    const aX = cx + cw * 0.81;
    const aHeadY = cy + ch * 0.33;
    const aShoulderY = aHeadY + 19;
    paintCoat(aX, aShoulderY, 26, S.mixHex(P.rust, P.amber, clean ? 0.24 : 0.1), 2294);
    // Cream blouse V-panel & cardigan buttons down the front
    g.fillStyle = S.rgba(skin, 0.86);
    g.beginPath();
    g.moveTo(aX - 7.5, aShoulderY + 1);
    g.lineTo(aX + 6.5, aShoulderY + 1);
    g.lineTo(aX + 2, aShoulderY + 29);
    g.lineTo(aX - 4, aShoulderY + 29);
    g.closePath();
    g.fill();
    g.strokeStyle = S.shadeHex(P.rust, -0.35);
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(aX - 1, aShoulderY + 27);
    g.lineTo(aX - 2, bottomY);
    g.stroke();
    g.fillStyle = S.rgba(P.bone, 0.78);
    for (let bi = 0; bi < 4; bi++) {
      g.beginPath();
      g.arc(aX - 1.5, aShoulderY + 35 + bi * 13, 1.8, 0, Math.PI * 2);
      g.fill();
    }
    // Neck, soft grey-brown bun and hair
    g.fillStyle = skinShade;
    g.fillRect(aX - 4, aHeadY + 10, 8, 9);
    g.fillStyle = S.mixHex(P.taupe, P.walnut, 0.42);
    g.beginPath();
    g.arc(aX + 5, aHeadY - 13, 7.5, 0, Math.PI * 2);
    g.ellipse(aX, aHeadY - 2, 13.8, 14.8, -0.08, 0, Math.PI * 2);
    g.fill();
    // Painterly oval head, tilted gently toward the boy, with a warm smile curve
    const aFace = g.createRadialGradient(aX - 3, aHeadY - 3, 2, aX - 1, aHeadY + 1, 15);
    aFace.addColorStop(0, skin);
    aFace.addColorStop(1, skinShade);
    g.fillStyle = aFace;
    g.beginPath();
    g.ellipse(aX - 1, aHeadY + 1, 12, 14.2, -0.1, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = S.rgba(P.walnut, 0.62);
    g.lineWidth = 1.7;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(aX - 2.5, aHeadY + 4.2, 4.6, 0.16 * Math.PI, 0.84 * Math.PI);
    g.stroke();

    // 3. Boy of about eight (Thomas, standing between Eleanor and Agatha):
    // moss-green jumper, reaching out to hold Agatha's hand
    const bX = cx + cw * 0.61;
    const bHeadY = cy + ch * 0.52;
    const bShoulderY = bHeadY + 14;
    paintCoat(bX, bShoulderY, 19, S.mixHex(P.moss, P.oak, 0.28), 2293);
    // Boy's shirt collar
    g.fillStyle = S.rgba(skin, 0.88);
    g.beginPath();
    g.arc(bX, bShoulderY + 2, 6.2, 0, Math.PI);
    g.fill();
    // Neck, tousled brown hair & small oval head
    g.fillStyle = skinShade;
    g.fillRect(bX - 3, bHeadY + 8, 6, 7);
    g.fillStyle = S.mixHex(P.walnut, P.oak, 0.35);
    g.beginPath();
    g.ellipse(bX, bHeadY - 2, 10.8, 11.8, 0.06, 0, Math.PI * 2);
    g.fill();
    const bFace = g.createRadialGradient(bX - 2, bHeadY - 2, 1, bX, bHeadY + 1, 12);
    bFace.addColorStop(0, skin);
    bFace.addColorStop(1, skinShade);
    g.fillStyle = bFace;
    g.beginPath();
    g.ellipse(bX, bHeadY + 1, 9.4, 11, 0.04, 0, Math.PI * 2);
    g.fill();

    // The boy holds Agatha's hand: her right cardigan sleeve and his right
    // sleeve meet, their two painterly hands clasped warmly between them.
    const handX = (bX + aX) * 0.5 + 1;
    const handY = cy + ch * 0.75;
    // Agatha's reaching cardigan sleeve
    g.strokeStyle = S.mixHex(P.rust, P.amber, clean ? 0.28 : 0.14);
    g.lineWidth = 9.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(aX - 16, aShoulderY + 13);
    g.quadraticCurveTo(aX - 20, handY - 12, handX + 3, handY - 1);
    g.stroke();
    // Boy's reaching sleeve
    g.strokeStyle = S.mixHex(P.moss, P.oak, 0.34);
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(bX + 12, bShoulderY + 9);
    g.quadraticCurveTo(bX + 18, handY - 5, handX - 3, handY);
    g.stroke();
    // Clasped hands, warmly lit in the portrait center
    g.fillStyle = S.rgba(P.soot, 0.32);
    g.beginPath();
    g.ellipse(handX, handY + 2, 7.5, 5.2, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = skinShade;
    g.beginPath();
    g.ellipse(handX + 2.5, handY - 1, 5.6, 4.4, -0.3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(handX - 1.5, handY + 0.5, 5.2, 4.0, 0.25, 0, Math.PI * 2);
    g.fill();

    // Oil varnish diagonal sheen across the portrait canvas
    const varnish = g.createLinearGradient(cx, cy, cx + cw, cy + ch);
    varnish.addColorStop(0, S.rgba(P.bone, clean ? 0.14 : 0.06));
    varnish.addColorStop(0.45, S.rgba(P.bone, 0));
    varnish.addColorStop(1, S.rgba(P.soot, 0.18));
    g.fillStyle = varnish;
    g.fillRect(cx, cy, cw, ch);
    g.restore();
  }

  // ── Front layer: out-of-focus foreground chimney masonry in corners ──

  function paintFront(g, clean) {
    g.save();
    g.filter = 'blur(7px)';
    const dark = S.mixHex(P.soot, P.umber, clean ? 0.45 : 0.25);
    g.fillStyle = dark;

    g.beginPath();
    g.moveTo(0, 740);
    g.lineTo(54, 780);
    g.lineTo(42, 920);
    g.lineTo(130, 1080);
    g.lineTo(0, 1080);
    g.closePath();
    g.fill();

    g.beginPath();
    g.moveTo(1920, 740);
    g.lineTo(1866, 780);
    g.lineTo(1878, 920);
    g.lineTo(1790, 1080);
    g.lineTo(1920, 1080);
    g.closePath();
    g.fill();
    g.restore();
  }

  function paint(variant) {
    const clean = variant === 'clean';
    const back = S.makeCanvas(1920, 1080);
    const furniture = S.makeCanvas(1920, 1080);
    const front = S.makeCanvas(1920, 1080);
    paintBack(back.getContext('2d'), clean);
    paintFurniture(furniture.getContext('2d'), clean);
    paintFront(front.getContext('2d'), clean);
    return { back, furniture, front };
  }

  function createLive(seed) {
    return {
      noise: S.createNoise(seed || 2200),
      sprites: new Map(),
    };
  }

  function sprite(live, key, w, h, draw) {
    let c = live.sprites.get(key);
    if (!c) {
      c = S.makeCanvas(w, h);
      draw(c.getContext('2d'));
      live.sprites.set(key, c);
    }
    return c;
  }

  // ── Live drawing ──────────────────────────────────────────────────────

  // The sky through the flue: darkness out of frame, then warm white-gold dawn.
  function drawSky(g, live, t, mk) {
    const day = dawnLevel(live, mk);
    const sky = g.createLinearGradient(0, 0, 0, 160);
    sky.addColorStop(0, S.mix(P.soot, S.mixHex(P.dawn, P.bone, 0.55), day));
    sky.addColorStop(0.7, S.mix('#1B1614', P.dawn, day));
    sky.addColorStop(1, S.mix(P.umber, S.mixHex(P.dawn, P.amber, 0.35), day));
    g.fillStyle = sky;
    g.fillRect(FLUE.x0 - 30, 0, FLUE.x1 - FLUE.x0 + 60, 160);

    if (day > 0.1) {
      const sun = g.createRadialGradient(960, 36, 6, 960, 50, 160);
      sun.addColorStop(0, S.rgba(P.bone, 0.9 * day));
      sun.addColorStop(0.5, S.rgba(P.dawn, 0.55 * day));
      sun.addColorStop(1, S.rgba(P.dawn, 0));
      g.fillStyle = sun;
      g.fillRect(FLUE.x0 - 30, 0, FLUE.x1 - FLUE.x0 + 60, 160);
    }
    void t;
  }

  // Cracks of warm white-gold light through the brick mortar joints above,
  // angled shafts down the chimney hollow, and floating golden dust motes.
  const DAWN_CRACKS = [
    {
      pts: [[752, 180], [776, 180], [776, 210], [758, 210], [758, 240], [782, 240]],
      branches: [[[776, 210], [798, 210]]],
      shaft: [[752, 184], [786, 200], [560, 920], [410, 920]],
      alpha: 0.26,
    },
    {
      pts: [[860, 128], [860, 150], [842, 150], [842, 180], [866, 180], [866, 210]],
      branches: [[[842, 150], [824, 150]]],
      shaft: [[842, 124], [912, 126], [790, 935], [590, 935]],
      alpha: 0.36,
    },
    {
      pts: [[960, 124], [960, 150], [978, 150], [978, 180], [954, 180], [954, 210]],
      branches: [[[978, 150], [998, 150]], [[954, 180], [936, 180]]],
      shaft: [[908, 122], [1012, 122], [1130, 935], [790, 935]],
      alpha: 0.44,
    },
    {
      pts: [[1060, 128], [1060, 150], [1078, 150], [1078, 180], [1054, 180], [1054, 210]],
      branches: [[[1078, 150], [1096, 150]]],
      shaft: [[1008, 126], [1078, 124], [1330, 935], [1130, 935]],
      alpha: 0.36,
    },
    {
      pts: [[1168, 180], [1144, 180], [1144, 210], [1162, 210], [1162, 240], [1138, 240]],
      branches: [[[1144, 210], [1122, 210]]],
      shaft: [[1134, 200], [1168, 184], [1510, 920], [1360, 920]],
      alpha: 0.26,
    },
  ];

  function drawProps(g, live, t, mk) {
    if (!lightOn(live, mk)) return;
    const k = dawnLevel(live, mk);
    if (k <= 0.01) return;

    const coreHex = S.mixHex(P.dawn, P.bone, 0.55);
    g.save();
    g.globalCompositeOperation = 'screen';

    // 1. Stacked translucent light shafts from the flue mouth and brick cracks
    for (const c of DAWN_CRACKS) {
      const q = c.shaft;
      const topX = (q[0][0] + q[1][0]) / 2;
      const topY = (q[0][1] + q[1][1]) / 2;
      const botX = (q[2][0] + q[3][0]) / 2;
      const botY = (q[2][1] + q[3][1]) / 2;

      for (const [inset, mult] of [[0, 0.62], [0.24, 1.0]]) {
        const p0 = [S.lerp(q[0][0], q[1][0], inset), q[0][1]];
        const p1 = [S.lerp(q[1][0], q[0][0], inset), q[1][1]];
        const p2 = [S.lerp(q[2][0], q[3][0], inset), q[2][1]];
        const p3 = [S.lerp(q[3][0], q[2][0], inset), q[3][1]];

        const grad = g.createLinearGradient(topX, topY, botX, botY);
        grad.addColorStop(0, S.rgba(coreHex, c.alpha * mult * k));
        grad.addColorStop(0.48, S.rgba(P.dawn, c.alpha * 0.58 * mult * k));
        grad.addColorStop(1, S.rgba(P.dawn, 0));
        g.fillStyle = grad;
        polyPath(g, [p0, p1, p2, p3]);
        g.fill();
      }

      // Glowing stepped mortar fissures in the upper brickwork
      for (const [w, hex, a] of [[6, P.dawn, 0.22 * k], [2.0, coreHex, 0.62 * k]]) {
        g.strokeStyle = S.rgba(hex, a);
        g.lineWidth = w;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        c.pts.forEach(([px, py], idx) => (idx ? g.lineTo(px, py) : g.moveTo(px, py)));
        for (const br of c.branches || []) {
          g.moveTo(br[0][0], br[0][1]);
          g.lineTo(br[1][0], br[1][1]);
        }
        g.stroke();
      }
    }

    // 2. Dust motes drifting in the warm dawn shafts
    const mrng = S.createRng(2290);
    const clock = t || 0;
    for (let i = 0; i < 48; i++) {
      const u = mrng.next();
      const baseY = 140 + u * 740;
      const driftY = ((baseY - clock * (14 + mrng.next() * 16) - 140 + 740) % 740) + 140;
      const spread = S.lerp(130, 440, (driftY - 140) / 740);
      const baseX = 960 + mrng.range(-1, 1) * spread + Math.sin(clock * 0.9 + i) * 12;
      const r = 1.4 + mrng.next() * 2.4;
      const twinkle = 0.45 + 0.55 * Math.sin(clock * (1.8 + mrng.next() * 2) + i * 1.7);
      const alpha = k * twinkle * (1 - (driftY - 140) / 860);

      g.fillStyle = S.rgba(P.dawn, alpha * 0.35);
      g.beginPath();
      g.arc(baseX, driftY, r * 2.4, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = S.rgba(P.bone, alpha * 0.85);
      g.beginPath();
      g.arc(baseX, driftY, r, 0, Math.PI * 2);
      g.fill();
    }

    g.restore();
  }

  // The central sheets of silk over the family portrait: they stay in place
  // while the sweep crosses the room, then peel away and fall in sheets at
  // the room's unique beat (`mk.silkFall` from t = 3.0 to 3.8).
  const FALL_SHEETS = [
    { x: 775, y: 392, w: 170, h: 310, delay: 0.0, driftX: -36, rot: -0.22, seed: 2501 },
    { x: 880, y: 386, w: 180, h: 320, delay: 0.12, driftX: 14, rot: 0.16, seed: 2502 },
    { x: 970, y: 394, w: 170, h: 308, delay: 0.22, driftX: 42, rot: 0.25, seed: 2503 },
    { x: 830, y: 420, w: 260, h: 276, delay: 0.32, driftX: -12, rot: -0.14, seed: 2504 },
  ];

  function fallSheetSprite(live, s) {
    return sprite(live, `silk-sheet-${s.seed}`, s.w + 32, s.h + 32, (g) => {
      g.translate(16, 16);
      const grad = g.createLinearGradient(0, 0, 0, s.h);
      grad.addColorStop(0, S.rgba(TONE.silkCream, 0.72));
      grad.addColorStop(0.55, S.rgba(TONE.silkGrey, 0.84));
      grad.addColorStop(1, S.rgba(S.mixHex(TONE.silkCream, P.amber, 0.28), 0.78));
      g.fillStyle = grad;
      wobblySheet(g, 0, 0, s.w, s.h, 5, s.seed);

      const rng = S.createRng(s.seed + 10);
      for (let i = 0; i < 12; i++) {
        const sx = 14 + rng.next() * (s.w - 28);
        g.strokeStyle = S.rgba(P.bone, 0.22 + rng.next() * 0.22);
        g.lineWidth = 1 + rng.next() * 1.4;
        g.beginPath();
        g.moveTo(sx, 12);
        g.quadraticCurveTo(sx + rng.range(-18, 18), s.h * 0.5, sx + rng.range(-22, 22), s.h - 10);
        g.stroke();
      }
    });
  }

  function drawOnFurniture(g, live, t, mk) {
    if (!makeoverOn(mk)) return;

    const sweepReveal = mk.wipe >= 1
      ? 1
      : mk.wipe > 0
        ? S.clamp((mk.sweepX - PORTRAIT.x) / 260, 0, 1)
        : 0;
    if (sweepReveal <= 0) return;

    const fall = S.clamp(mk.silkFall ?? 0, 0, 1);
    if (fall < 1) {
      for (const s of FALL_SHEETS) {
        const localT = S.clamp((fall - s.delay) / (1 - s.delay), 0, 1);
        if (localT >= 1) continue;
        const ease = localT * localT;
        const spr = fallSheetSprite(live, s);
        const sway = Math.sin((t || 0) * 2.2 + s.seed) * 6 * (1 - localT);
        g.save();
        g.globalAlpha = sweepReveal * (1 - ease);
        g.translate(s.x + s.w / 2 + s.driftX * ease + sway, s.y + s.h / 2 + ease * 290);
        g.rotate(s.rot * ease);
        g.scale(1 + ease * 0.06, 1 - ease * 0.18);
        g.drawImage(spr, -s.w / 2 - 16, -s.h / 2 - 16);
        g.restore();
      }
    }

    const port = S.clamp(mk.portrait ?? 0, 0, 1);
    if (port > 0 && port < 1) {
      const shimmer = Math.sin(port * Math.PI);
      g.save();
      g.globalCompositeOperation = 'screen';
      const pg = g.createRadialGradient(
        PORTRAIT.x + PORTRAIT.w / 2,
        PORTRAIT.y + PORTRAIT.h / 2,
        10,
        PORTRAIT.x + PORTRAIT.w / 2,
        PORTRAIT.y + PORTRAIT.h / 2,
        190
      );
      pg.addColorStop(0, S.rgba(P.dawn, 0.35 * shimmer));
      pg.addColorStop(1, S.rgba(P.dawn, 0));
      g.fillStyle = pg;
      g.fillRect(PORTRAIT.x - 40, PORTRAIT.y - 40, PORTRAIT.w + 80, PORTRAIT.h + 80);
      g.restore();
    }
  }

  // ── Light & Glow ──────────────────────────────────────────────────────

  function lights(lm, live, t, mk) {
    const clean = (mk && mk.wipe >= 1) || false;
    const flick = clean
      ? 1
      : 0.9 + 0.1 * S.light.flicker(live.noise, (t || 0) * 1.1, 1.8);

    // 1. The hearth firebed: the warmest place in the house, lighting the hollow from below
    lm.point(960, 915, 680, P.amber, 0.62 * flick);
    lm.cone(960, 950, -Math.PI / 2, 1.95, 640, P.amber, 0.36 * flick);
    lm.point(960, 945, 340, P.ember, 0.35 * flick);

    // 2. Warm reflected hearth bounce on the left and right rubble stairs so every step is readable
    lm.point(310, 740, 420, P.amber, 0.32 * flick);
    lm.point(1610, 740, 420, P.amber, 0.32 * flick);

    // 3. The six nest pods' warm Queen's glow while alive in Phase 1
    const b = bossOf(live);
    if (b && b.phase === 'nests' && Array.isArray(b.pods)) {
      for (const pod of b.pods) {
        if (pod.alive) {
          const breathe = 0.8 + 0.2 * Math.sin((t || 0) * 1.6 + pod.seed);
          lm.point(pod.x, pod.y, pod.r * 3.1, P.amber, 0.34 * breathe);
        }
      }
    }

    // 4. The settle under-glow when Old Grey lowers its abdomen in Phase 2
    if (b && b.settling && b.alive) {
      const abd = b.rig ? b.rig.abdomenCenter() : { x: b.x, y: b.y };
      lm.point(abd.x, abd.y + 24, 280, P.amber, 0.58);
    }

    // 5. The flue mouth overhead: a dim cool night leak at first, then warm white-gold dawn
    const k = dawnLevel(live, mk);
    if (k > 0) {
      const dawnHex = S.mixHex(P.dawn, P.bone, 0.25);
      lm.point(960, 120, 620, dawnHex, 0.82 * k);
      lm.shaft([[FLUE.x0 - 10, 124], [FLUE.x1 + 10, 124], [1520, 1080], [400, 1080]], P.dawn, 0.68 * k);
      lm.point(960, 560, 460, P.dawn, 0.42 * k);
    } else {
      lm.point(960, 110, 340, P.moon, 0.24);
    }

    return flick;
  }

  function glow(g, lm, live, t, mk, flick, shift) {
    const f = flick ?? 1;

    S.light.glow(g, 960, 910, 170, P.amber, 0.38 * f);
    S.light.glow(g, 960, 932, 85, P.ember, 0.32 * f);

    const k = dawnLevel(live, mk);
    if (k > 0) {
      const coreHex = S.mixHex(P.dawn, P.bone, 0.4);
      S.light.glow(g, 960, 115, 210, coreHex, 0.62 * k);
      S.light.beam(g, [[FLUE.x0, 124], [FLUE.x1, 124], [1420, 1040], [500, 1040]], P.dawn, 0.32 * k);
      if ((mk && (mk.portrait ?? 0) > 0.2) || (mk && mk.wipe >= 1)) {
        S.light.glow(g, PORTRAIT.x + PORTRAIT.w / 2, PORTRAIT.y + PORTRAIT.h / 2, 165, P.dawn, 0.24 * k);
      }
    } else {
      S.light.glow(g, 960, 100, 120, P.moon, 0.14);
    }

    void lm;
    void t;
    void shift;
  }

  function beat() {}

  S.rooms.attachArt('the-wall', {
    paint,
    createLive,
    drawSky,
    drawProps,
    drawOnFurniture,
    lights,
    glow,
    beat,
  });
})();
