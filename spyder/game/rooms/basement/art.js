/*
 * Spyder — Room 13, the Basement: painting, light and glow.
 *
 * The logic is in room.js (layout, the bulb's cut-outs, the boiler kick,
 * the beats). This file paints, and reads what room.js keeps on `live`
 * (`bulbLevel`, `bulbCut`, `boilerLit`) and the makeover values on `mk`
 * (`boiler`/`boilerRoar`, `bulb`/`bulbSteady`, `windowClear`,
 * `door`/`doorUnbolt`).
 *
 * The cellar under the house, lower and closer than any other room: the
 * joists at head height, whitewashed brick gone grey-green with damp, a
 * stone floor with two puddles that catch the one caged bulb, the cast-iron
 * boiler A. kept going, and beside it the empty hook where the cellar key
 * hung.
 *
 * Light is the mechanic here, so the dark is painted deep but readable:
 * ambient() drops the unlit corners to about a tenth, never black, and a
 * little lower while the bulb is out.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const { paintShape, rectPoints, roundedRectPoints, ellipsePoints, softShadow, stain } = S.paint;

  // ── Layout (must match room.js) ───────────────────────────────────────

  const GROUND = 935;
  const BOARDS = 120; // the underside of the floor above
  const JOIST_LOW = 170; // the joists' lower faces: the lowest ceiling in the house
  const JOISTS = [130, 420, 700, 1030, 1320, 1700];
  const JOIST_W = 44;
  const BULB = { x: 960, y: 150 };
  const ENTRY = { x0: 120, x1: 240, y0: 300, y1: 650 }; // the door at the top of the stairs
  const LANDING = { x0: 60, x1: 240, y: 650 };
  const STEPS = [
    { x0: 240, x1: 300, y: 720 },
    { x0: 300, x1: 360, y: 790 },
    { x0: 360, x1: 420, y: 860 },
  ];
  const RAIL = { x0: 242, y0: 566, x1: 432, y1: 788 };
  const CRATE_LOW = { x0: 700, x1: 860, y0: 820 };
  const CRATE_TOP = { x0: 760, x1: 860, y0: 700 };
  const SHELF = { x0: 1060, x1: 1320, y: 590 };
  const BOILER = { x0: 1460, x1: 1700, top: 660 };
  const BDOOR = { x: 1530, y: 820, r: 52 };
  const MICA = { x: 1530, y: 797, r: 12 };
  const GAUGE = { x: 1652, y: 716, r: 15 };
  const FLUE = { x0: 1464, x1: 1490 };
  // Flow and return: up from the boiler, left under the window well, up into the joists.
  const PIPES = [
    { x: 1556, y: 340, toX: 1226, w: 16 },
    { x: 1606, y: 368, toX: 1252, w: 14 },
  ];
  // The window well and the garden door sit left of and below the prompt's
  // numbers, clear of the work-order card (see room.js).
  const WELL = { x: 1290, y: 220, w: 120, h: 80 };
  const ARCH = { x0: 1640, x1: 1800, crown: 336, sill: 640 };
  const GDOOR = { x0: 1652, x1: 1788, y0: 362, y1: 520 };
  const HOOK = { x: 1414, y: 776 };
  const TAG = { x: 1414, y: 740 };
  const HATCH = { x0: 1836, x1: 1898, y0: 660, y1: 706 };
  const PUDDLES = [
    { x: 880, y: 990, rx: 92, ry: 14 },
    { x: 1120, y: 1034, rx: 126, ry: 19 },
  ];
  const DRIPS = [
    { x: 884, to: 986, period: 3.1, phase: 0.4 },
    { x: 1124, to: 1030, period: 4.3, phase: 2.2 },
  ];

  // Everything mixed from the palette.
  const TONE = {
    washClean: S.mixHex(P.bone, P.taupe, 0.38),
    wash: S.shadeHex(S.mixHex(S.mixHex(P.bone, P.taupe, 0.45), P.moss, 0.38), -0.12),
    brick: S.mixHex(P.rust, P.taupe, 0.4),
    boards: S.mixHex(P.umber, P.walnut, 0.4),
    joist: S.mixHex(P.walnut, P.oak, 0.42),
    stair: S.mixHex(P.walnut, P.oak, 0.55),
    pine: S.mixHex(P.oak, P.linen, 0.24),
    iron: S.mixHex(P.soot, P.spiderSheen, 0.2),
    stone: S.mixHex(P.taupe, P.umber, 0.2),
    stoneClean: S.mixHex(P.taupe, P.linen, 0.18),
    coal: S.mixHex(P.soot, P.spiderBody, 0.5),
    zinc: S.mixHex(P.taupe, P.moon, 0.22),
    chalk: S.mixHex(P.bone, P.silk, 0.5),
  };

  const aged = (hex, clean, k = 1) => (clean ? hex : S.mixHex(S.shadeHex(hex, -0.18 * k), P.taupe, 0.2 * k));

  // Every surface is lit from the one bulb, so it leans toward it.
  function towardBulb(x, y) {
    const dx = BULB.x - x;
    const dy = BULB.y - y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }

  // The flat shapes that are big enough to stall the GPU get no blur at all;
  // their lit edge is drawn as a line instead.
  const flat = { rim: 0, innerShadow: 0 };

  // ── Back layer: ceiling, brick, floor, the openings ───────────────────

  function paintBack(g, clean) {
    paintWalls(g, clean);
    paintEntry(g, clean);
    paintWellReveal(g, clean);
    paintArch(g, clean);
    paintHatch(g, clean);
    paintHook(g, clean);
    paintCeiling(g, clean);
    paintFloor(g, clean);
    paintPuddles(g, clean);
    // The window glass is a hole, so the night (or the morning) shows through.
    g.clearRect(WELL.x + 8, WELL.y + 8, WELL.w - 16, WELL.h - 16);
  }

  function paintWalls(g, clean) {
    const wash = clean ? TONE.washClean : TONE.wash;
    paintShape(g, rectPoints(0, BOARDS - 4, 1920, GROUND - BOARDS + 8), {
      color: wash,
      lightDir: { x: 0, y: -1 },
      light: 0.08,
      shadow: 0.3,
      strokes: 7,
      strokeAngle: 0,
      wobble: 0,
      seed: 19001,
      ...flat,
    });

    // Brick under the whitewash, course by course. Each brick a touch
    // different; where the wash has worn thin the red-brown shows through.
    const rng = S.createRng(19002);
    const BW = 72;
    const BH = 26;
    let row = 0;
    for (let y = GROUND - BH; y > BOARDS - BH; y -= BH, row++) {
      const off = row % 2 ? BW / 2 : 0;
      for (let x = -off; x < 1920; x += BW) {
        g.fillStyle = S.shade(wash, rng.range(-0.1, 0.07), 0.5);
        g.fillRect(x + 3, y + 3, BW - 6, BH - 6);
        // Worn wash: more of it low down, where the damp lifts it.
        const low = S.clamp((y - 500) / 400, 0, 1);
        if (rng.chance((clean ? 0.04 : 0.08) + low * (clean ? 0.04 : 0.14))) {
          const px = x + rng.range(6, BW - 30);
          const pw = rng.range(14, 34);
          g.fillStyle = S.rgba(TONE.brick, rng.range(0.25, clean ? 0.35 : 0.55));
          g.beginPath();
          g.moveTo(px, y + 5);
          g.lineTo(px + pw, y + 4 + rng.range(0, 3));
          g.lineTo(px + pw - rng.range(0, 6), y + BH - 5);
          g.lineTo(px + rng.range(-3, 4), y + BH - 4);
          g.closePath();
          g.fill();
        }
        // Perpend joint.
        g.fillStyle = S.rgba(P.soot, clean ? 0.14 : 0.2);
        g.fillRect(x - 1, y + 1, 3, BH - 1);
      }
      // Bed joint: a wobbly dark line with a pale lip of mortar under it.
      g.strokeStyle = S.rgba(P.soot, clean ? 0.16 : 0.24);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, y + 1);
      for (let x = 0; x <= 1920; x += 120) g.lineTo(x, y + 1 + rng.range(-0.8, 0.8));
      g.stroke();
      g.strokeStyle = S.rgba(P.bone, 0.08);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, y + 3);
      g.lineTo(1920, y + 3);
      g.stroke();
    }

    // The damp: everything below the tide line darker and greener, the line
    // itself a brown stain with a bloom of salt just above it.
    const noise = S.createNoise(19003);
    const tide = [];
    for (let x = 0; x <= 1920; x += 16) tide.push([x, 748 + S.fbm(noise, x * 0.012, 3) * 46]);
    g.save();
    g.beginPath();
    g.moveTo(0, GROUND + 2);
    for (const [x, y] of tide) g.lineTo(x, y);
    g.lineTo(1920, GROUND + 2);
    g.closePath();
    const damp = g.createLinearGradient(0, 720, 0, GROUND);
    damp.addColorStop(0, S.rgba(S.mixHex(P.moss, P.soot, 0.4), clean ? 0.05 : 0.3));
    damp.addColorStop(1, S.rgba(S.mixHex(P.moss, P.soot, 0.6), clean ? 0.12 : 0.6));
    g.fillStyle = damp;
    g.fill();
    g.restore();
    g.strokeStyle = S.rgba(S.mixHex(P.oak, P.umber, 0.4), clean ? 0.12 : 0.45);
    g.lineWidth = clean ? 2 : 4;
    g.beginPath();
    tide.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    if (!clean) {
      const salt = S.createRng(19004);
      g.fillStyle = S.rgba(P.bone, 0.16);
      for (const [x, y] of tide) {
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.ellipse(x + salt.range(-8, 8), y - salt.range(4, 22), salt.range(2, 7), salt.range(1, 3), 0, 0, Math.PI * 2);
          g.fill();
        }
      }
      // Water has run down from the window well and from between the joists.
      for (const [x, y0, len, w] of [[1322, 300, 260, 26], [1382, 300, 180, 14], [560, 170, 300, 18], [1180, 170, 220, 16], [40, 170, 420, 22]]) {
        const streak = g.createLinearGradient(0, y0, 0, y0 + len);
        streak.addColorStop(0, S.rgba(S.mixHex(P.moss, P.soot, 0.5), 0.35));
        streak.addColorStop(1, S.rgba(S.mixHex(P.moss, P.soot, 0.5), 0));
        g.fillStyle = streak;
        g.beginPath();
        g.moveTo(x - w / 2, y0);
        g.quadraticCurveTo(x - w * 0.3, y0 + len * 0.6, x - 2, y0 + len);
        g.lineTo(x + 2, y0 + len);
        g.quadraticCurveTo(x + w * 0.3, y0 + len * 0.6, x + w / 2, y0);
        g.closePath();
        g.fill();
      }
      // Black mould in the corners, where nothing has dried in years.
      const mould = S.createRng(19005);
      for (const [cx, cy, n, spread] of [[40, 200, 60, 90], [1880, 210, 50, 80], [30, 900, 40, 70], [1440, 900, 30, 60], [640, 190, 30, 70]]) {
        for (let k = 0; k < n; k++) {
          g.fillStyle = S.rgba(S.mixHex(P.moss, P.soot, 0.7), mould.range(0.12, 0.4));
          g.beginPath();
          g.arc(cx + mould.range(-spread, spread) * mould.next(), cy + mould.range(-spread, spread) * 0.6 * mould.next(), mould.range(1.5, 6), 0, Math.PI * 2);
          g.fill();
        }
      }
    }
  }

  // The way in: a plank door at the top of the stairs, ajar on the dark hall.
  function paintEntry(g, clean) {
    const { x0, x1, y0, y1 } = ENTRY;
    // The hall beyond: dark, with the warmth of a lamp left on somewhere.
    const hall = g.createLinearGradient(x0, 0, x1, 0);
    hall.addColorStop(0, S.mixHex(P.soot, P.umber, 0.5));
    hall.addColorStop(1, S.mixHex(P.umber, P.oak, clean ? 0.4 : 0.25));
    g.fillStyle = hall;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    // The hall's floorboards and skirting, just glimpsed.
    g.fillStyle = S.rgba(P.oak, 0.25);
    g.fillRect(x0, y1 - 26, x1 - x0, 26);
    g.fillStyle = S.rgba(P.soot, 0.5);
    g.fillRect(x0, y1 - 40, x1 - x0, 6);

    // The leaf, open into the cellar on its left hinges: seen nearly edge-on.
    paintShape(g, [[x0, y0 + 4], [x0 + 46, y0 + 22], [x0 + 46, y1 - 10], [x0, y1]], {
      color: aged(TONE.stair, clean),
      lightDir: { x: 1, y: -0.2 },
      light: 0.2,
      shadow: 0.45,
      strokes: 10,
      strokeAngle: Math.PI / 2,
      rim: 0.25,
      innerShadow: 0.3,
      wobble: 0.5,
      seed: 19010,
    });
    g.strokeStyle = S.rgba(P.soot, 0.4);
    g.lineWidth = 2;
    for (const k of [0.33, 0.66]) {
      g.beginPath();
      g.moveTo(x0 + 46 * k, y0 + 4 + 18 * k);
      g.lineTo(x0 + 46 * k, y1 - 10 * k);
      g.stroke();
    }
    // A thumb latch.
    g.fillStyle = S.shade(P.gear, -0.2);
    g.fillRect(x0 + 36, 480, 6, 22);

    // The frame: a heavy lintel and two jambs.
    for (const pts of [
      rectPoints(x0 - 14, y0 - 16, x1 - x0 + 28, 18),
      rectPoints(x0 - 14, y0, 14, y1 - y0),
      rectPoints(x1, y0, 14, y1 - y0),
    ]) {
      paintShape(g, pts, {
        color: aged(TONE.joist, clean),
        lightDir: towardBulb(x1, y0),
        light: 0.25,
        shadow: 0.45,
        strokes: 6,
        strokeAngle: Math.PI / 2,
        rim: 0.25,
        innerShadow: 0.25,
        wobble: 0.4,
        seed: 19011 + pts[0][0] + pts[0][1],
      });
    }

    // The light switch beside the door, its cable running up to the joists.
    g.strokeStyle = S.mixHex(P.soot, P.gear, 0.3);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(276, 470);
    g.lineTo(277, BOARDS + 6);
    g.stroke();
    g.fillStyle = S.mixHex(P.soot, P.umber, 0.4);
    g.beginPath();
    g.ellipse(276, 476, 11, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = S.rgba(P.linen, 0.25);
    g.beginPath();
    g.ellipse(273, 472, 4, 5, 0, 0, Math.PI * 2);
    g.fill();
  }

  // The window well: a deep splayed reveal round a small barred window.
  function paintWellReveal(g, clean) {
    const { x, y, w, h } = WELL;
    paintShape(g, [[x - 14, y - 14], [x + w + 14, y - 14], [x + w + 8, y + h + 4], [x - 8, y + h + 4]], {
      color: S.shadeHex(clean ? TONE.washClean : TONE.wash, -0.35),
      lightDir: { x: 0, y: 1 },
      light: 0.25,
      shadow: 0.35,
      strokes: 5,
      rim: 0,
      innerShadow: 0.3,
      wobble: 0.6,
      seed: 19020,
    });
    // The sill slopes toward us, catching what light comes in.
    g.fillStyle = S.mixHex(TONE.stone, P.linen, clean ? 0.35 : 0.2);
    g.beginPath();
    g.moveTo(x - 8, y + h + 2);
    g.lineTo(x + w + 8, y + h + 2);
    g.lineTo(x + w + 18, y + h + 18);
    g.lineTo(x - 18, y + h + 18);
    g.closePath();
    g.fill();
    g.strokeStyle = S.rgba(P.bone, 0.2);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x - 8, y + h + 3);
    g.lineTo(x + w + 8, y + h + 3);
    g.stroke();
  }

  // The low arch on the garden side: a brick arch over a deep recess, and
  // through it five stone steps going up to the garden door.
  function paintArch(g, clean) {
    const { x0, x1, crown, sill } = ARCH;
    const cx = (x0 + x1) / 2;
    const r = (x1 - x0) / 2;
    const spring = crown + r;

    const opening = () => {
      g.beginPath();
      g.moveTo(x0, sill);
      g.lineTo(x0, spring);
      g.arc(cx, spring, r, Math.PI, 0);
      g.lineTo(x1, sill);
      g.closePath();
    };

    // The recess: cold and deep.
    opening();
    const deep = g.createLinearGradient(0, crown, 0, sill);
    deep.addColorStop(0, S.mixHex(P.soot, P.moon, 0.12));
    deep.addColorStop(1, P.soot);
    g.fillStyle = deep;
    g.fill();

    // The steps, each further back and a little narrower than the last.
    g.save();
    opening();
    g.clip();
    for (let i = 0; i < 5; i++) {
      const y = sill - (i + 1) * 24;
      const inset = 4 + i * 4;
      const face = S.shadeHex(clean ? TONE.stoneClean : TONE.stone, -0.1 - i * 0.05);
      paintShape(g, rectPoints(x0 + inset, y + 4, x1 - x0 - inset * 2, 20), {
        color: face,
        lightDir: { x: 0, y: -1 },
        light: 0.2,
        shadow: 0.35,
        strokes: 6,
        rim: 0,
        innerShadow: 0.25,
        wobble: 0.8,
        seed: 19030 + i,
      });
      // The tread's worn nose, lit from above.
      g.fillStyle = S.rgba(P.linen, clean ? 0.3 : 0.18);
      g.fillRect(x0 + inset + 2, y + 1, x1 - x0 - inset * 2 - 4, 4);
      if (!clean) {
        // Dead leaves blown down the steps and never swept.
        const leaf = S.createRng(19035 + i);
        for (let k = 0; k < 4; k++) {
          g.fillStyle = S.rgba(S.mixHex(P.rust, P.oak, leaf.next()), 0.7);
          g.beginPath();
          g.ellipse(x0 + inset + leaf.range(8, x1 - x0 - inset * 2 - 8), y + 2, leaf.range(5, 9), 2.5, leaf.range(-0.4, 0.4), 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    // The stone surround of the garden door (the door itself is live).
    const dr = (GDOOR.x1 - GDOOR.x0) / 2;
    const dcx = (GDOOR.x0 + GDOOR.x1) / 2;
    const dspring = GDOOR.y0 + dr;
    g.fillStyle = S.shadeHex(clean ? TONE.stoneClean : TONE.stone, -0.15);
    g.beginPath();
    g.moveTo(GDOOR.x0 - 8, GDOOR.y1 + 2);
    g.lineTo(GDOOR.x0 - 8, dspring);
    g.arc(dcx, dspring, dr + 8, Math.PI, 0);
    g.lineTo(GDOOR.x1 + 8, GDOOR.y1 + 2);
    g.closePath();
    g.fill();
    g.restore();

    // The voussoirs: wedge bricks round the arc, then the jambs.
    const ring = 22;
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI + (i / n) * Math.PI + 0.012;
      const a1 = Math.PI + ((i + 1) / n) * Math.PI - 0.012;
      const pts = [
        [cx + Math.cos(a0) * r, spring + Math.sin(a0) * r],
        [cx + Math.cos(a0) * (r + ring), spring + Math.sin(a0) * (r + ring)],
        [cx + Math.cos(a1) * (r + ring), spring + Math.sin(a1) * (r + ring)],
        [cx + Math.cos(a1) * r, spring + Math.sin(a1) * r],
      ];
      paintShape(g, pts, {
        color: S.mixHex(clean ? TONE.washClean : TONE.wash, TONE.brick, i % 3 === 0 ? 0.4 : 0.2),
        lightDir: towardBulb(cx, crown),
        light: 0.2,
        shadow: 0.35,
        strokes: 3,
        rim: 0.2,
        innerShadow: 0,
        wobble: 0.3,
        seed: 19040 + i,
      });
    }
    for (const jx of [x0 - ring, x1]) {
      for (let y = spring; y < sill; y += 26) {
        g.fillStyle = S.shade(clean ? TONE.washClean : TONE.wash, -0.12, 1);
        g.fillRect(jx + 1, y + 2, ring - 2, 22);
      }
    }
    // A low wall closes the bottom of the arch.
    paintShape(g, rectPoints(x0 - ring, sill, x1 - x0 + ring * 2, 18), {
      color: S.mixHex(clean ? TONE.stoneClean : TONE.stone, P.linen, 0.1),
      lightDir: { x: 0, y: -1 },
      light: 0.3,
      shadow: 0.35,
      strokes: 4,
      rim: 0.25,
      innerShadow: 0,
      wobble: 0.4,
      seed: 19050,
    });
  }

  // The coal hatch: an iron door in the wall where the chute comes in.
  function paintHatch(g, clean) {
    const { x0, x1, y0, y1 } = HATCH;
    g.fillStyle = P.soot;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    paintShape(g, rectPoints(x0 + 4, y0 + 4, x1 - x0 - 8, y1 - y0 - 8), {
      color: aged(S.mixHex(TONE.iron, P.rust, 0.25), clean),
      lightDir: { x: -0.6, y: -0.8 },
      light: 0.2,
      shadow: 0.4,
      strokes: 4,
      rim: 0.2,
      innerShadow: 0.2,
      wobble: 0.3,
      seed: 19055,
    });
  }

  // The hook by the boiler and the paper label in A.'s hand (its words are
  // drawn live, once the hand font has loaded). The hook is empty. In the
  // dirty room the soot round it keeps the shape of the key that hung there.
  function paintHook(g, clean) {
    const { x, y } = HOOK;
    if (!clean) {
      softShadow(g, x, y + 20, 40, 34, 0.35, P.soot);
      // The key's ghost: wall that the soot never reached.
      g.fillStyle = S.rgba(TONE.wash, 0.75);
      g.beginPath();
      g.arc(x + 1, y + 10, 8, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x - 2, y + 16, 6, 30);
      g.fillRect(x + 2, y + 36, 8, 4);
      g.fillRect(x + 2, y + 42, 6, 4);
      g.fillStyle = S.rgba(P.soot, 0.3);
      g.beginPath();
      g.arc(x + 1, y + 10, 3.5, 0, Math.PI * 2);
      g.fill();
    }
    // The paper label, pinned with a tack.
    g.save();
    g.translate(TAG.x, TAG.y);
    g.rotate(-0.05);
    softShadow(g, 3, 4, 34, 14, 0.35);
    paintShape(g, rectPoints(-30, -13, 60, 26), {
      color: clean ? S.mixHex(P.linen, P.bone, 0.3) : S.mixHex(P.linen, P.oak, 0.25),
      lightDir: { x: -0.4, y: -0.9 },
      light: 0.15,
      shadow: 0.2,
      strokes: 4,
      rim: 0,
      innerShadow: 0.15,
      wobble: 0.8,
      seed: 19058,
    });
    g.fillStyle = P.brass;
    g.beginPath();
    g.arc(0, -9, 2.6, 0, Math.PI * 2);
    g.fill();
    g.restore();
    // The cup hook, brass gone brown.
    g.strokeStyle = clean ? P.brass : S.mixHex(P.brass, P.umber, 0.45);
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y - 6);
    g.lineTo(x, y + 2);
    g.arc(x + 5, y + 2, 5, Math.PI, 0.2, true);
    g.stroke();
    g.lineCap = 'butt';
  }

  function paintCeiling(g, clean) {
    // The underside of the ground floor: boards running across.
    paintShape(g, rectPoints(0, -4, 1920, BOARDS + 6), {
      color: aged(TONE.boards, clean),
      lightDir: { x: 0, y: 1 },
      light: 0.14,
      shadow: 0.42,
      strokes: 8,
      strokeAngle: 0,
      wobble: 0,
      seed: 19060,
      ...flat,
    });
    const rng = S.createRng(19061);
    for (let y = 14; y < BOARDS; y += 19) {
      g.strokeStyle = S.rgba(P.soot, 0.55);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1920, y + rng.range(-1.5, 1.5));
      g.stroke();
      g.strokeStyle = S.rgba(P.oak, 0.14);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, y + 2);
      g.lineTo(1920, y + 2);
      g.stroke();
      g.strokeStyle = S.rgba(P.soot, 0.45);
      g.lineWidth = 2;
      for (let k = 0; k < 5; k++) {
        const bx = rng.range(0, 1920);
        g.beginPath();
        g.moveTo(bx, y - 18);
        g.lineTo(bx, y);
        g.stroke();
      }
    }
    // Strutting between the joists: the crossed battens every old cellar has.
    for (let i = 0; i < JOISTS.length - 1; i++) {
      const a = JOISTS[i] + JOIST_W;
      const b = JOISTS[i + 1];
      const mid = (a + b) / 2;
      for (const [sx, ex] of [[mid - 34, mid + 34], [mid + 34, mid - 34]]) {
        g.strokeStyle = aged(S.shadeHex(TONE.joist, -0.15), clean);
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(sx, 8);
        g.lineTo(ex, BOARDS + 8);
        g.stroke();
      }
    }
    // The joists: heavy timbers hanging low, their lower faces catching the
    // bulb from below.
    for (const x of JOISTS) {
      paintShape(g, rectPoints(x, -6, JOIST_W, JOIST_LOW + 6), {
        color: aged(TONE.joist, clean),
        lightDir: towardBulb(x + JOIST_W / 2, JOIST_LOW),
        light: 0.24,
        shadow: 0.48,
        strokes: 12,
        strokeAngle: Math.PI / 2,
        rim: 0.22,
        innerShadow: 0.3,
        wobble: 0.6,
        seed: 19062 + x,
      });
      g.fillStyle = S.rgba(P.linen, clean ? 0.28 : 0.16);
      g.fillRect(x + 3, JOIST_LOW - 5, JOIST_W - 6, 4);
      // Old square nails, and the drop of the joist's shadow onto the brick.
      g.fillStyle = S.rgba(P.soot, 0.7);
      for (const ny of [40, 96]) g.fillRect(x + JOIST_W / 2 - 2, ny, 4, 4);
      const drop = g.createLinearGradient(0, JOIST_LOW, 0, JOIST_LOW + 26);
      drop.addColorStop(0, S.rgba(P.soot, 0.35));
      drop.addColorStop(1, S.rgba(P.soot, 0));
      g.fillStyle = drop;
      g.fillRect(x - 4, JOIST_LOW, JOIST_W + 8, 26);
    }
    // The bulb's cable, clipped to each joist it crosses, from the switch by the door.
    g.strokeStyle = S.mixHex(P.soot, P.gear, 0.3);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(277, BOARDS + 6);
    let px = 277;
    for (const jx of JOISTS.filter((j) => j > 277 && j < BULB.x)) {
      g.quadraticCurveTo((px + jx) / 2, BOARDS + 20, jx, BOARDS + 6);
      px = jx + JOIST_W;
      g.lineTo(px, BOARDS + 6);
    }
    g.quadraticCurveTo((px + BULB.x) / 2, BOARDS + 18, BULB.x, BOARDS + 4);
    g.stroke();
    if (!clean) {
      // Old dust silk sagging in the corners between the joists.
      g.strokeStyle = S.rgba(P.silk, 0.14);
      g.lineWidth = 1;
      const silk = S.createRng(19063);
      for (const x of JOISTS) {
        for (const side of [-1, 1]) {
          const ax = side < 0 ? x : x + JOIST_W;
          for (let k = 0; k < 4; k++) {
            g.beginPath();
            g.moveTo(ax, BOARDS + silk.range(0, 30));
            g.quadraticCurveTo(ax + side * silk.range(20, 40), BOARDS + silk.range(20, 50), ax + side * silk.range(40, 70), BOARDS + 2);
            g.stroke();
          }
        }
      }
    }
  }

  // Stone flags in three rows, the joints fanning a little toward us.
  function paintFloor(g, clean) {
    const base = clean ? TONE.stoneClean : TONE.stone;
    g.fillStyle = S.shadeHex(base, -0.45);
    g.fillRect(0, GROUND, 1920, 1080 - GROUND);
    const rows = [GROUND, 974, 1026, 1084];
    const rng = S.createRng(19070);
    const at = (x, k) => 960 + (x - 960) * k;
    for (let r = 0; r < 3; r++) {
      const y0 = rows[r];
      const y1 = rows[r + 1];
      const k0 = 1 + r * 0.14;
      const k1 = 1 + (r + 1) * 0.14;
      let x = -rng.range(40, 200);
      while (x < 1980) {
        const w = rng.range(150, 250);
        const xa = x;
        const xb = x + w;
        const quad = [
          [at(xa, k0) + 3, y0 + 2],
          [at(xb, k0) - 3, y0 + 2],
          [at(xb, k1) - 3, y1 - 2],
          [at(xa, k1) + 3, y1 - 2],
        ];
        paintShape(g, quad, {
          color: S.shadeHex(base, rng.range(-0.12, 0.08)),
          lightDir: { x: 0, y: -1 },
          light: 0.14,
          shadow: 0.2,
          strokes: 7,
          strokeAngle: 0,
          rim: 0,
          innerShadow: 0,
          wobble: 1.4,
          seed: 19071 + r * 97 + Math.round(xa),
        });
        // A lit top lip on each flag.
        g.strokeStyle = S.rgba(P.linen, clean ? 0.16 : 0.09);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(quad[0][0] + 2, y0 + 3);
        g.lineTo(quad[1][0] - 2, y0 + 3);
        g.stroke();
        x = xb;
      }
    }
    if (!clean) {
      // Damp: dark blooms on the stone, moss in the joints.
      for (const [x, y, rad, seed] of [[300, 1000, 120, 19075], [1500, 1010, 150, 19076], [1840, 980, 90, 19077]]) {
        stain(g, x, y, rad, P.soot, seed, 0.35);
      }
      g.strokeStyle = S.rgba(S.mixHex(P.moss, P.soot, 0.35), 0.45);
      g.lineWidth = 2.5;
      for (const y of [974, 1026]) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(1920, y);
        g.stroke();
      }
    }
    // Where the floor meets the wall: a dark seam and the lit edge of the flags.
    g.fillStyle = S.rgba(P.soot, 0.6);
    g.fillRect(0, GROUND - 2, 1920, 5);
    g.strokeStyle = S.rgba(P.linen, clean ? 0.22 : 0.1);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, GROUND + 3);
    g.lineTo(1920, GROUND + 3);
    g.stroke();
    // Coal dust drifts out from the heap.
    const dust = g.createRadialGradient(1840, GROUND + 20, 10, 1840, GROUND + 20, 220);
    dust.addColorStop(0, S.rgba(TONE.coal, clean ? 0.35 : 0.6));
    dust.addColorStop(1, S.rgba(TONE.coal, 0));
    g.fillStyle = dust;
    g.fillRect(1600, GROUND, 320, 140);
  }

  // Two puddles of standing water, dark and glassy; dry stains once clean.
  function paintPuddles(g, clean) {
    for (const p of PUDDLES) {
      if (clean) {
        stain(g, p.x, p.y, p.rx * 0.5, P.soot, 19080 + p.x, 0.12);
        continue;
      }
      g.save();
      g.translate(p.x, p.y);
      g.scale(1, p.ry / p.rx);
      const water = g.createRadialGradient(0, 0, 4, 0, 0, p.rx);
      water.addColorStop(0, S.mixHex(P.soot, P.moon, 0.18));
      water.addColorStop(0.85, S.mixHex(P.soot, P.moon, 0.1));
      water.addColorStop(1, S.rgba(P.soot, 0.4));
      g.fillStyle = water;
      g.beginPath();
      const pts = ellipsePoints(0, 0, p.rx, p.rx, 22).map(([x, y], i) => [x * (1 + Math.sin(i * 2.3) * 0.06), y]);
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
      g.strokeStyle = S.rgba(P.soot, 0.6);
      g.lineWidth = 4;
      g.stroke();
      // The far edge catches a sliver of the room.
      g.strokeStyle = S.rgba(P.linen, 0.16);
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(0, 0, p.rx * 0.92, p.rx * 0.92, 0, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
      g.restore();
    }
  }

  // ── Furniture layer ───────────────────────────────────────────────────

  function paintFurniture(g, clean) {
    paintUnderStairs(g, clean);
    paintStairs(g, clean);
    paintCrates(g, clean);
    paintShelf(g, clean);
    paintPipes(g, clean);
    paintBoiler(g, clean);
    paintChuteAndCoal(g, clean);
    paintBulbFitting(g, clean);
  }

  // Under the landing, out of the light: tins of paint, a broom, a sack.
  function paintUnderStairs(g, clean) {
    for (const [x, w, h, seed] of [[88, 40, 46, 19100], [132, 34, 36, 19101], [104, 30, 26, 19102]]) {
      softShadow(g, x + w / 2, GROUND, w * 0.7, 6, 0.5);
      paintShape(g, roundedRectPoints(x, GROUND - h, w, h, 4), {
        color: aged(S.mixHex(P.taupe, P.moss, 0.3), clean),
        lightDir: { x: 0.8, y: -0.6 },
        light: 0.2,
        shadow: 0.45,
        strokes: 4,
        rim: 0.3,
        innerShadow: 0.25,
        wobble: 0.4,
        seed,
      });
      g.strokeStyle = S.rgba(P.linen, 0.2);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x + 4, GROUND - h + 3);
      g.lineTo(x + w - 4, GROUND - h + 3);
      g.stroke();
    }
    // The sack, slumped against a post.
    softShadow(g, 196, GROUND, 40, 6, 0.5);
    paintShape(g, [[172, GROUND], [168, 890], [182, 862], [204, 858], [222, 880], [226, GROUND]], {
      color: aged(S.mixHex(P.linen, P.oak, 0.45), clean),
      lightDir: { x: 0.8, y: -0.6 },
      light: 0.15,
      shadow: 0.45,
      strokes: 8,
      rim: 0.2,
      innerShadow: 0.3,
      wobble: 2,
      seed: 19103,
    });
    // The broom.
    g.strokeStyle = aged(TONE.pine, clean);
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(152, 700);
    g.lineTo(140, 880);
    g.stroke();
    paintShape(g, [[126, 880], [154, 880], [162, GROUND], [118, GROUND]], {
      color: aged(S.mixHex(P.oak, P.linen, 0.4), clean),
      lightDir: { x: 0.8, y: -0.6 },
      light: 0.15,
      shadow: 0.4,
      strokes: 10,
      strokeAngle: Math.PI / 2,
      rim: 0,
      innerShadow: 0.2,
      wobble: 1,
      seed: 19104,
    });
  }

  function paintStairs(g, clean) {
    const wood = aged(TONE.stair, clean);
    const dark = aged(S.shadeHex(TONE.stair, -0.3), clean);
    const lit = towardBulb(330, 760);

    // The landing on its two posts.
    for (const x of [64, 226]) {
      paintShape(g, rectPoints(x, LANDING.y + 10, 14, GROUND - LANDING.y - 10), {
        color: dark,
        lightDir: lit,
        light: 0.2,
        shadow: 0.4,
        strokes: 5,
        strokeAngle: Math.PI / 2,
        rim: 0.2,
        innerShadow: 0.2,
        wobble: 0.3,
        seed: 19110 + x,
      });
    }
    paintShape(g, rectPoints(LANDING.x0 - 4, LANDING.y, LANDING.x1 - LANDING.x0 + 8, 22), {
      color: wood,
      lightDir: lit,
      light: 0.25,
      shadow: 0.4,
      strokes: 8,
      strokeAngle: 0,
      rim: 0.25,
      innerShadow: 0.2,
      wobble: 0.3,
      seed: 19112,
    });

    // The stringer: the side board the steps are cut into, and the open dark
    // under it.
    const profile = [[240, 650], [240, 720], [300, 720], [300, 790], [360, 790], [360, 860], [420, 860], [420, GROUND]];
    paintShape(g, [...profile, [372, GROUND], [240, 770]], {
      color: dark,
      lightDir: lit,
      light: 0.18,
      shadow: 0.4,
      strokes: 10,
      strokeAngle: 0.86,
      rim: 0.2,
      innerShadow: 0.25,
      wobble: 0.4,
      seed: 19113,
    });
    // Treads with a nosing, risers between; worn pale in the middle where
    // every foot has gone for fifty years.
    for (const [i, s] of STEPS.entries()) {
      paintShape(g, rectPoints(s.x0 - 4, s.y, s.x1 - s.x0 + 10, 12), {
        color: wood,
        lightDir: lit,
        light: 0.3,
        shadow: 0.35,
        strokes: 5,
        strokeAngle: 0,
        rim: 0.3,
        innerShadow: 0.15,
        wobble: 0.3,
        seed: 19114 + i,
      });
      const wear = g.createLinearGradient(s.x0, 0, s.x1, 0);
      wear.addColorStop(0, S.rgba(P.linen, 0));
      wear.addColorStop(0.5, S.rgba(P.linen, clean ? 0.42 : 0.26));
      wear.addColorStop(1, S.rgba(P.linen, 0));
      g.fillStyle = wear;
      g.fillRect(s.x0, s.y, s.x1 - s.x0, 3);
      g.fillStyle = S.rgba(P.soot, 0.4);
      g.fillRect(s.x0 - 1, s.y - 70 + 12, 3, 58);
    }
    const lwear = g.createLinearGradient(LANDING.x0, 0, LANDING.x1, 0);
    lwear.addColorStop(0, S.rgba(P.linen, 0));
    lwear.addColorStop(0.7, S.rgba(P.linen, clean ? 0.36 : 0.2));
    lwear.addColorStop(1, S.rgba(P.linen, 0));
    g.fillStyle = lwear;
    g.fillRect(LANDING.x0, LANDING.y, LANDING.x1 - LANDING.x0, 3);

    // The rail: two newels, three balusters, and a handrail rubbed smooth.
    const railY = (x) => S.lerp(RAIL.y0, RAIL.y1, (x - RAIL.x0) / (RAIL.x1 - RAIL.x0));
    for (const [x, top, bottom, seed] of [[236, 552, LANDING.y + 2, 19120], [426, RAIL.y1 - 14, GROUND, 19121]]) {
      paintShape(g, rectPoints(x, top, 13, bottom - top), {
        color: wood,
        lightDir: lit,
        light: 0.28,
        shadow: 0.4,
        strokes: 5,
        strokeAngle: Math.PI / 2,
        rim: 0.3,
        innerShadow: 0.2,
        wobble: 0.3,
        seed,
      });
      g.fillStyle = aged(S.shadeHex(TONE.stair, 0.12), clean);
      g.beginPath();
      g.ellipse(x + 6.5, top, 10, 5, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = dark;
    g.lineWidth = 6;
    for (const s of STEPS) {
      const bx = (s.x0 + s.x1) / 2;
      g.beginPath();
      g.moveTo(bx, s.y);
      g.lineTo(bx, railY(bx));
      g.stroke();
    }
    g.lineCap = 'round';
    g.strokeStyle = wood;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(RAIL.x0, RAIL.y0);
    g.lineTo(RAIL.x1, RAIL.y1);
    g.stroke();
    g.strokeStyle = S.rgba(P.bone, clean ? 0.45 : 0.28);
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(RAIL.x0 + 4, RAIL.y0 - 4);
    g.lineTo(RAIL.x1 - 4, RAIL.y1 - 4);
    g.stroke();
    g.lineCap = 'butt';
    if (!clean) {
      // Dust lies on every tread's back corner.
      g.fillStyle = S.rgba(P.taupe, 0.4);
      for (const s of STEPS) g.fillRect(s.x0, s.y - 2, 14, 2);
    }
  }

  // Crates, stencilled ASHWORTH — FRAGILE: the family's things, packed and left.
  function paintCrates(g, clean) {
    softShadow(g, (CRATE_LOW.x0 + CRATE_LOW.x1) / 2, GROUND, 104, 10, 0.55);
    paintCrate(g, CRATE_LOW.x0, CRATE_LOW.y0, CRATE_LOW.x1, GROUND, clean, 19130);
    softShadow(g, (CRATE_TOP.x0 + CRATE_TOP.x1) / 2, CRATE_LOW.y0 + 2, 62, 6, 0.5);
    paintCrate(g, CRATE_TOP.x0, CRATE_TOP.y0, CRATE_TOP.x1, CRATE_LOW.y0, clean, 19140);
    stencil(g, 'ASHWORTH', (CRATE_LOW.x0 + CRATE_LOW.x1) / 2, 872, 24, 0.02, clean);
    stencil(g, '— FRAGILE —', (CRATE_LOW.x0 + CRATE_LOW.x1) / 2, 906, 15, 0.02, clean);
    stencil(g, 'FRAGILE', (CRATE_TOP.x0 + CRATE_TOP.x1) / 2, 752, 17, -0.04, clean);
    // A wine glass, the old sign for "this way up, handle with care".
    g.save();
    g.translate((CRATE_TOP.x0 + CRATE_TOP.x1) / 2, 788);
    g.strokeStyle = S.rgba(P.soot, 0.55);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-9, -16);
    g.quadraticCurveTo(-9, 0, 0, 2);
    g.quadraticCurveTo(9, 0, 9, -16);
    g.moveTo(0, 2);
    g.lineTo(0, 14);
    g.moveTo(-7, 14);
    g.lineTo(7, 14);
    g.stroke();
    g.restore();
  }

  function paintCrate(g, x0, y0, x1, y1, clean, seed) {
    const lit = towardBulb((x0 + x1) / 2, y0);
    const pine = aged(TONE.pine, clean);
    paintShape(g, rectPoints(x0, y0, x1 - x0, y1 - y0), {
      color: pine,
      lightDir: lit,
      light: 0.25,
      shadow: 0.42,
      strokes: 14,
      strokeAngle: 0,
      strokeJitter: 0.1,
      rim: 0.28,
      innerShadow: 0.3,
      wobble: 0.5,
      seed,
    });
    // Planks with gaps between them, then corner battens over the ends.
    const planks = 4;
    const ph = (y1 - y0) / planks;
    g.fillStyle = S.rgba(P.soot, 0.55);
    for (let i = 1; i < planks; i++) g.fillRect(x0 + 2, y0 + i * ph - 2, x1 - x0 - 4, 4);
    for (const [bx, k] of [[x0, 0], [x1 - 16, 1]]) {
      paintShape(g, rectPoints(bx, y0, 16, y1 - y0), {
        color: S.shadeHex(pine, -0.12),
        lightDir: lit,
        light: 0.3,
        shadow: 0.4,
        strokes: 4,
        strokeAngle: Math.PI / 2,
        rim: 0.3,
        innerShadow: 0.2,
        wobble: 0.3,
        seed: seed + 1 + k,
      });
      g.fillStyle = S.rgba(P.soot, 0.7);
      for (let i = 0; i < planks; i++) g.fillRect(bx + 6, y0 + i * ph + ph / 2 - 2, 4, 4);
    }
    // The lid's edge, and the dust lying on it.
    g.fillStyle = S.rgba(P.bone, clean ? 0.3 : 0.16);
    g.fillRect(x0 + 2, y0 + 1, x1 - x0 - 4, 3);
    if (!clean) {
      g.fillStyle = S.rgba(P.taupe, 0.55);
      g.fillRect(x0 + 1, y0 - 2, x1 - x0 - 2, 3);
    }
  }

  // Stencilled letters: ink that missed in places and soaked in elsewhere.
  function stencil(g, text, x, y, size, tilt, clean) {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.font = `700 ${size}px "Courier New", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = S.rgba(S.mixHex(P.soot, P.rust, 0.25), clean ? 0.7 : 0.55);
    g.fillText(text, 0, 0);
    // Wear: dabs of the crate's own colour over the ink.
    const rng = S.createRng(19150 + text.length * 7 + size);
    const w = g.measureText(text).width;
    g.fillStyle = S.rgba(TONE.pine, 0.5);
    for (let i = 0; i < text.length * 3; i++) {
      g.beginPath();
      g.ellipse(rng.range(-w / 2, w / 2), rng.range(-size * 0.4, size * 0.4), rng.range(1, 3), rng.range(0.6, 1.6), rng.range(0, Math.PI), 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  // The plank shelf on two iron brackets, and A.'s preserves.
  const JARS = [
    { x: 1074, w: 28, h: 44, fill: 'beans', level: 0.85 },
    { x: 1110, w: 34, h: 56, fill: 'peaches', level: 0.8 },
    { x: 1152, w: 24, h: 38, fill: 'empty', level: 0 },
    { x: 1184, w: 38, h: 62, fill: 'plums', level: 0.88 },
    { x: 1230, w: 30, h: 48, fill: 'jam', level: 0.75 },
    { x: 1266, w: 30, h: 52, fill: 'beans', level: 0.7 },
    { x: 1300, w: 16, h: 28, fill: 'jam', level: 0.6 },
  ];
  const JAR_FILL = {
    beans: S.mixHex(P.moss, P.linen, 0.15),
    peaches: S.mixHex(P.oak, P.amber, 0.35),
    plums: S.mixHex(P.plum, P.rust, 0.25),
    jam: S.mixHex(P.rust, P.plum, 0.3),
  };

  function paintShelf(g, clean) {
    const lit = towardBulb((SHELF.x0 + SHELF.x1) / 2, SHELF.y);
    // Brackets first, under the plank.
    for (const bx of [1086, 1292]) {
      g.strokeStyle = S.mixHex(TONE.iron, P.rust, 0.3);
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(bx, SHELF.y + 14);
      g.lineTo(bx, SHELF.y + 64);
      g.moveTo(bx, SHELF.y + 58);
      g.lineTo(bx + (bx < 1200 ? 34 : -34), SHELF.y + 16);
      g.stroke();
    }
    for (const j of JARS) paintJar(g, j, clean);
    paintShape(g, rectPoints(SHELF.x0 - 6, SHELF.y, SHELF.x1 - SHELF.x0 + 12, 16), {
      color: aged(S.mixHex(TONE.stair, P.oak, 0.3), clean),
      lightDir: lit,
      light: 0.3,
      shadow: 0.42,
      strokes: 8,
      strokeAngle: 0,
      rim: 0.3,
      innerShadow: 0.2,
      wobble: 0.3,
      seed: 19160,
    });
    g.fillStyle = S.rgba(P.bone, clean ? 0.3 : 0.18);
    g.fillRect(SHELF.x0 - 4, SHELF.y + 1, SHELF.x1 - SHELF.x0 + 8, 2.5);
    // The shelf's shadow on the brick.
    const drop = g.createLinearGradient(0, SHELF.y + 16, 0, SHELF.y + 44);
    drop.addColorStop(0, S.rgba(P.soot, 0.45));
    drop.addColorStop(1, S.rgba(P.soot, 0));
    g.fillStyle = drop;
    g.fillRect(SHELF.x0, SHELF.y + 16, SHELF.x1 - SHELF.x0, 28);
  }

  function paintJar(g, j, clean) {
    const x0 = j.x;
    const y1 = SHELF.y;
    const y0 = y1 - j.h;
    const neck = 6;
    // The preserve inside.
    if (j.level > 0) {
      const top = y1 - (j.h - neck - 4) * j.level - 2;
      const body = g.createLinearGradient(x0, 0, x0 + j.w, 0);
      const c = JAR_FILL[j.fill];
      body.addColorStop(0, S.shadeHex(c, 0.12));
      body.addColorStop(0.6, c);
      body.addColorStop(1, S.shadeHex(c, -0.35));
      g.fillStyle = body;
      g.beginPath();
      g.roundRect(x0 + 2, top, j.w - 4, y1 - top - 2, [2, 2, 6, 6]);
      g.fill();
      // Fruit pressed against the glass.
      const rng = S.createRng(19170 + x0);
      g.fillStyle = S.rgba(S.shadeHex(c, -0.3), 0.6);
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.arc(x0 + rng.range(6, j.w - 6), rng.range(top + 6, y1 - 6), rng.range(3, 6), 0, Math.PI * 2);
        g.fill();
      }
    }
    // The glass: a tint, a thick outline, a long highlight down the left.
    g.fillStyle = S.rgba(clean ? P.sky : S.mixHex(P.moss, P.linen, 0.4), clean ? 0.12 : 0.16);
    g.beginPath();
    g.roundRect(x0, y0 + neck, j.w, j.h - neck, [5, 5, 7, 7]);
    g.fill();
    g.strokeStyle = S.rgba(P.linen, 0.3);
    g.lineWidth = 1.5;
    g.stroke();
    g.strokeStyle = S.rgba(P.bone, clean ? 0.6 : 0.38);
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x0 + 5, y0 + neck + 6);
    g.lineTo(x0 + 5, y1 - 8);
    g.stroke();
    // The lid: a zinc cap, or a cloth cover tied with string on the jam.
    if (j.fill === 'jam') {
      g.fillStyle = S.mixHex(P.linen, P.rust, 0.25);
      g.beginPath();
      g.moveTo(x0 - 3, y0 + neck + 4);
      g.quadraticCurveTo(x0 + j.w / 2, y0 - 4, x0 + j.w + 3, y0 + neck + 4);
      g.closePath();
      g.fill();
      g.strokeStyle = S.rgba(P.soot, 0.5);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x0, y0 + neck + 2);
      g.lineTo(x0 + j.w, y0 + neck + 2);
      g.stroke();
    } else {
      g.fillStyle = TONE.zinc;
      g.fillRect(x0 + 1, y0, j.w - 2, neck + 1);
      g.fillStyle = S.rgba(P.bone, 0.3);
      g.fillRect(x0 + 2, y0 + 1, j.w - 4, 1.5);
    }
    if (!clean) {
      g.fillStyle = S.rgba(P.taupe, 0.7);
      g.fillRect(x0 + 1, y0 - 2, j.w - 2, 2.5);
    }
    // The plum jar's label (its words are drawn live).
    if (j.fill === 'plums') {
      g.fillStyle = clean ? S.mixHex(P.linen, P.bone, 0.4) : S.mixHex(P.linen, P.oak, 0.3);
      g.beginPath();
      g.roundRect(x0 + 2, y0 + 24, j.w - 4, 26, 2);
      g.fill();
    }
  }

  // The boiler's pipes and the flue: behind the boiler, in front of the wall.
  function paintPipes(g, clean) {
    const metal = aged(S.mixHex(TONE.iron, P.taupe, 0.25), clean);
    for (const p of PIPES) {
      const path = () => {
        g.beginPath();
        g.moveTo(p.x, BOILER.top + 4);
        g.lineTo(p.x, p.y + 16);
        g.quadraticCurveTo(p.x, p.y, p.x - 16, p.y);
        g.lineTo(p.toX + 16, p.y);
        g.quadraticCurveTo(p.toX, p.y, p.toX, p.y - 16);
        g.lineTo(p.toX, JOIST_LOW - 10);
      };
      g.lineJoin = 'round';
      path();
      g.strokeStyle = S.shadeHex(metal, -0.3);
      g.lineWidth = p.w + 4;
      g.stroke();
      path();
      g.strokeStyle = metal;
      g.lineWidth = p.w;
      g.stroke();
      path();
      g.strokeStyle = S.rgba(P.bone, clean ? 0.3 : 0.18);
      g.lineWidth = 2;
      g.stroke();
      // Wall clamps.
      g.fillStyle = S.shadeHex(metal, -0.25);
      for (const [cx, cy] of [[p.x, 560], [p.x, 440], [(p.x + p.toX) / 2, p.y], [p.toX, 230]]) {
        g.fillRect(cx - p.w / 2 - 3, cy - 4, p.w + 6, 8);
      }
    }
    // The valve on the flow pipe: a red wheel gone brown.
    const vx = PIPES[0].x;
    const vy = 470;
    g.strokeStyle = aged(S.mixHex(P.rust, P.ember, 0.25), clean);
    g.lineWidth = 4;
    g.beginPath();
    g.arc(vx, vy, 13, 0, Math.PI * 2);
    g.moveTo(vx - 13, vy);
    g.lineTo(vx + 13, vy);
    g.moveTo(vx, vy - 13);
    g.lineTo(vx, vy + 13);
    g.stroke();
    if (!clean) {
      // Rust weeping from the joints.
      for (const p of PIPES) stain(g, p.x + 4, p.y + 30, 10, P.rust, 19180 + p.x, 0.35);
    }
    // The flue: a black stovepipe in sections, with a damper handle.
    const fw = FLUE.x1 - FLUE.x0;
    paintShape(g, rectPoints(FLUE.x0, JOIST_LOW - 8, fw, BOILER.top - JOIST_LOW + 14), {
      color: aged(TONE.iron, clean),
      lightDir: towardBulb(FLUE.x0, 400),
      light: 0.22,
      shadow: 0.45,
      strokes: 8,
      strokeAngle: Math.PI / 2,
      rim: 0.3,
      innerShadow: 0.25,
      wobble: 0.3,
      seed: 19185,
    });
    g.fillStyle = S.shadeHex(TONE.iron, 0.12);
    for (let y = 230; y < BOILER.top; y += 118) g.fillRect(FLUE.x0 - 3, y, fw + 6, 7);
    g.strokeStyle = S.mixHex(TONE.iron, P.taupe, 0.4);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(FLUE.x0 - 10, 520);
    g.lineTo(FLUE.x0 + fw / 2, 520);
    g.stroke();
  }

  function paintBoiler(g, clean) {
    const { x0, x1, top } = BOILER;
    const iron = aged(TONE.iron, clean, 0.6);
    const lit = { x: -0.3, y: -0.95 };
    softShadow(g, (x0 + x1) / 2, GROUND, 150, 14, 0.7);

    // The brick plinth it stands on.
    paintShape(g, rectPoints(x0 - 12, 910, x1 - x0 + 24, GROUND - 908), {
      color: aged(S.mixHex(TONE.brick, P.taupe, 0.3), clean),
      lightDir: lit,
      light: 0.2,
      shadow: 0.4,
      strokes: 6,
      rim: 0.2,
      innerShadow: 0.2,
      wobble: 0.3,
      seed: 19190,
    });
    // The body: cast-iron sections, big enough to need no blur.
    paintShape(g, roundedRectPoints(x0 + 2, top + 10, x1 - x0 - 4, 912 - top - 10, 18), {
      color: iron,
      lightDir: lit,
      light: 0.16,
      shadow: 0.45,
      strokes: 14,
      strokeAngle: Math.PI / 2,
      wobble: 0.3,
      seed: 19191,
      ...flat,
    });
    // The lid it is possible to stand on, with a lit front lip.
    paintShape(g, rectPoints(x0 - 8, top - 2, x1 - x0 + 16, 16), {
      color: S.shadeHex(iron, 0.08),
      lightDir: lit,
      light: 0.25,
      shadow: 0.4,
      strokes: 5,
      rim: 0.3,
      innerShadow: 0.2,
      wobble: 0.2,
      seed: 19192,
    });
    g.fillStyle = S.rgba(P.bone, clean ? 0.3 : 0.18);
    g.fillRect(x0 - 6, top - 1, x1 - x0 + 12, 2.5);
    // The body's own lit and shadowed edges, as lines.
    g.strokeStyle = S.rgba(P.spiderSheen, clean ? 0.5 : 0.32);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x0 + 6, 900);
    g.lineTo(x0 + 6, top + 26);
    g.stroke();
    g.strokeStyle = S.rgba(P.soot, 0.6);
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x1 - 6, top + 26);
    g.lineTo(x1 - 6, 900);
    g.stroke();

    // Section seams and their rivets.
    const rivet = (rx, ry) => {
      g.fillStyle = S.shadeHex(iron, -0.35);
      g.beginPath();
      g.arc(rx, ry, 2.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = S.rgba(P.spiderSheen, 0.6);
      g.beginPath();
      g.arc(rx - 0.8, ry - 0.8, 1, 0, Math.PI * 2);
      g.fill();
    };
    g.strokeStyle = S.rgba(P.soot, 0.65);
    g.lineWidth = 2.5;
    for (const sx of [1604, 1654]) {
      g.beginPath();
      g.moveTo(sx, top + 14);
      g.lineTo(sx, 908);
      g.stroke();
      for (let ry = top + 26; ry < 900; ry += 16) rivet(sx - 6, ry);
    }
    for (const sy of [742, 892]) {
      g.beginPath();
      g.moveTo(x0 + 4, sy);
      g.lineTo(x1 - 4, sy);
      g.stroke();
      for (let rx = x0 + 14; rx < x1 - 8; rx += 16) rivet(rx, sy - 6);
    }
    if (!clean) {
      // Paint flaking off to rust, and a film of dust.
      const rng = S.createRng(19193);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = S.rgba(P.rust, rng.range(0.15, 0.4));
        g.beginPath();
        g.ellipse(rng.range(x0 + 10, x1 - 10), rng.range(top + 20, 900), rng.range(3, 12), rng.range(2, 6), rng.range(0, Math.PI), 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = S.rgba(P.taupe, 0.1);
      g.fillRect(x0 + 4, top + 12, x1 - x0 - 8, 900 - top);
    }

    // The ash-pit door underneath.
    paintShape(g, rectPoints(1496, 880, 68, 26), {
      color: S.shadeHex(iron, -0.1),
      lightDir: lit,
      light: 0.25,
      shadow: 0.4,
      strokes: 3,
      rim: 0.3,
      innerShadow: 0.2,
      wobble: 0.2,
      seed: 19194,
    });
    g.fillStyle = S.rgba(P.soot, 0.8);
    for (let i = 0; i < 4; i++) g.fillRect(1506 + i * 14, 888, 8, 10);

    // The fire door: round, on two strap hinges, a latch on the right. The
    // mica window and the chalk are live.
    const { x, y, r } = BDOOR;
    softShadow(g, x + 4, y + 6, r + 6, r + 6, 0.5);
    paintShape(g, ellipsePoints(x, y, r, r, 36), {
      color: S.shadeHex(iron, 0.06),
      lightDir: lit,
      light: 0.25,
      shadow: 0.45,
      strokes: 8,
      rim: 0.35,
      innerShadow: 0.3,
      wobble: 0.3,
      seed: 19195,
    });
    g.strokeStyle = S.rgba(P.soot, 0.6);
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, r - 8, 0, Math.PI * 2);
    g.stroke();
    for (const hy of [y - 26, y + 26]) {
      g.fillStyle = S.shadeHex(iron, -0.2);
      g.fillRect(x - r - 10, hy - 5, 30, 10);
      rivet(x - r + 12, hy);
    }
    g.fillStyle = S.shadeHex(iron, -0.15);
    g.fillRect(x + r - 8, y - 6, 26, 12);
    g.fillStyle = aged(S.mixHex(P.walnut, P.oak, 0.4), clean);
    g.beginPath();
    g.roundRect(x + r + 8, y - 8, 16, 16, 4);
    g.fill();
    // The mica window's iron ring.
    g.strokeStyle = S.shadeHex(iron, -0.3);
    g.lineWidth = 4;
    g.beginPath();
    g.arc(MICA.x, MICA.y, MICA.r + 2, 0, Math.PI * 2);
    g.stroke();

    // A pressure gauge (its needle is live) and a brass maker's plate.
    g.fillStyle = S.mixHex(P.linen, P.taupe, clean ? 0.15 : 0.4);
    g.beginPath();
    g.arc(GAUGE.x, GAUGE.y, GAUGE.r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = aged(P.brass, clean);
    g.lineWidth = 3;
    g.stroke();
    g.strokeStyle = S.rgba(P.soot, 0.6);
    g.lineWidth = 1;
    for (let a = -2.4; a <= 0.8; a += 0.4) {
      g.beginPath();
      g.moveTo(GAUGE.x + Math.cos(a) * (GAUGE.r - 4), GAUGE.y + Math.sin(a) * (GAUGE.r - 4));
      g.lineTo(GAUGE.x + Math.cos(a) * (GAUGE.r - 1), GAUGE.y + Math.sin(a) * (GAUGE.r - 1));
      g.stroke();
    }
    g.fillStyle = aged(P.brass, clean, 1.2);
    g.beginPath();
    g.ellipse(1640, 800, 26, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = S.rgba(P.soot, 0.45);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(1624, 797);
    g.lineTo(1656, 797);
    g.moveTo(1628, 804);
    g.lineTo(1652, 804);
    g.stroke();
  }

  // The coal chute from the hatch, and the heap under it.
  function paintChuteAndCoal(g, clean) {
    const steel = aged(S.mixHex(TONE.zinc, P.rust, 0.2), clean);
    paintShape(g, [[HATCH.x0 + 2, HATCH.y1 - 4], [HATCH.x1 - 2, HATCH.y1 - 4], [1834, 800], [1782, 786]], {
      color: steel,
      lightDir: { x: -0.7, y: -0.7 },
      light: 0.22,
      shadow: 0.45,
      strokes: 8,
      strokeAngle: 1.1,
      rim: 0.3,
      innerShadow: 0.25,
      wobble: 0.4,
      seed: 19200,
    });
    g.strokeStyle = S.rgba(P.soot, 0.5);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(HATCH.x0 + 4, HATCH.y1 - 4);
    g.lineTo(1786, 786);
    g.stroke();
    if (!clean) stain(g, 1820, 720, 20, P.rust, 19201, 0.4);

    // The heap: a slope of lumps, each with a lit facet.
    const rng = S.createRng(19202);
    const heapTop = (x) => {
      if (x < 1720) return GROUND;
      if (x < 1810) return S.lerp(GROUND, 856, (x - 1720) / 90);
      return S.lerp(856, 900, (x - 1810) / 110);
    };
    g.fillStyle = TONE.coal;
    g.beginPath();
    g.moveTo(1714, GROUND + 4);
    for (let x = 1714; x <= 1924; x += 8) g.lineTo(x, heapTop(x) + rng.range(-3, 3));
    g.lineTo(1924, GROUND + 4);
    g.closePath();
    g.fill();
    for (let i = 0; i < 170; i++) {
      const x = rng.range(1716, 1918);
      const y = rng.range(heapTop(x) + 2, GROUND + 6);
      const s = rng.range(5, 12);
      const pts = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + rng.range(-0.3, 0.3);
        pts.push([x + Math.cos(a) * s * rng.range(0.7, 1.1), y + Math.sin(a) * s * 0.75 * rng.range(0.7, 1.1)]);
      }
      g.fillStyle = S.shadeHex(TONE.coal, rng.range(-0.1, 0.12));
      g.beginPath();
      pts.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.closePath();
      g.fill();
      // The facet that faces up: glossy, cool.
      g.fillStyle = S.rgba(P.spiderSheen, rng.range(0.25, 0.55));
      g.beginPath();
      g.moveTo(pts[3][0], pts[3][1]);
      g.lineTo(pts[4][0], pts[4][1]);
      g.lineTo(x, y);
      g.closePath();
      g.fill();
    }
    // A shovel stuck in the heap.
    g.strokeStyle = aged(TONE.pine, clean);
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(1862, 880);
    g.lineTo(1896, 712);
    g.stroke();
    g.fillStyle = aged(S.mixHex(TONE.zinc, P.soot, 0.3), clean);
    g.beginPath();
    g.moveTo(1846, 874);
    g.lineTo(1878, 880);
    g.lineTo(1872, 912);
    g.lineTo(1848, 906);
    g.closePath();
    g.fill();
  }

  // The bulb's porcelain socket and wire cage (the glass is live).
  function paintBulbFitting(g, clean) {
    const { x, y } = BULB;
    g.strokeStyle = S.mixHex(P.soot, P.gear, 0.3);
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x, BOARDS + 2);
    g.lineTo(x, y - 18);
    g.stroke();
    g.fillStyle = clean ? S.mixHex(P.bone, P.linen, 0.4) : S.mixHex(P.linen, P.taupe, 0.4);
    g.beginPath();
    g.roundRect(x - 8, y - 22, 16, 12, 3);
    g.fill();
    g.strokeStyle = S.mixHex(P.soot, P.brass, 0.35);
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(x, y + 4, 15, 18, 0, 0, Math.PI * 2);
    g.moveTo(x - 15, y + 4);
    g.lineTo(x + 15, y + 4);
    for (const k of [-0.55, 0, 0.55]) {
      g.moveTo(x + k * 15, y - 13);
      g.quadraticCurveTo(x + k * 22, y + 4, x + k * 15, y + 21);
    }
    g.stroke();
  }

  // ── Front layer: out of focus, nearest the eye ────────────────────────

  function paintFront(g, clean) {
    g.save();
    g.filter = 'blur(7px)';
    // The top of a water barrel, bottom left.
    paintShape(g, [[-30, 1080], [-20, 930], [40, 912], [118, 922], [128, 1080]], {
      color: S.mixHex(aged(TONE.stair, clean), P.soot, 0.45),
      lightDir: { x: 0.6, y: -0.8 },
      light: 0.15,
      shadow: 0.45,
      strokes: 6,
      rim: 0.25,
      innerShadow: 0,
      wobble: 2,
      seed: 19210,
    });
    g.strokeStyle = S.mixHex(TONE.iron, P.soot, 0.4);
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(-24, 968);
    g.quadraticCurveTo(50, 958, 124, 970);
    g.stroke();
    // A coal scuttle, bottom right.
    paintShape(g, [[1800, 1080], [1810, 990], [1870, 976], [1930, 984], [1930, 1080]], {
      color: S.mixHex(TONE.iron, P.soot, 0.3),
      lightDir: { x: -0.6, y: -0.8 },
      light: 0.15,
      shadow: 0.45,
      strokes: 5,
      rim: 0.25,
      innerShadow: 0,
      wobble: 2,
      seed: 19211,
    });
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

  // ── Live drawing ──────────────────────────────────────────────────────

  function createLive(seed) {
    return {
      // room.js keeps these up to date.
      boilerLit: false,
      bulbLevel: 1,
      bulbCut: false,
      bulbWarn: false,
      forceBlackout: false,
      noise: S.createNoise(seed || 19),
      sprites: new Map(),
      ownLights: 0,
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

  // What the bulb, the boiler and the garden door are doing right now.
  function bulbState(live, mk) {
    const steady = S.clamp(Math.max(mk.bulb ?? 0, mk.bulbSteady ?? 0), 0, 1);
    const level = S.lerp(S.clamp(live?.bulbLevel ?? 1, 0, 1), 1, steady);
    // A tired forty-watt yellow; warm and clean once it steadies.
    return { level, steady, color: S.mixHex(S.mixHex(P.amber, P.bone, 0.45), P.dawn, steady) };
  }
  // The second kick catches the fire; the makeover's beat brings it to a roar.
  function roarOf(live, mk) {
    return S.clamp(Math.max(mk.boiler ?? 0, mk.boilerRoar ?? 0, live?.boilerLit ? 0.35 : 0), 0, 1);
  }
  const doorOf = (mk) => S.clamp(Math.max(mk.door ?? 0, mk.doorUnbolt ?? 0), 0, 1);
  const clearOf = (mk) => S.clamp(mk.windowClear ?? 0, 0, 1);

  // Through the window well: the far side of the well, a lip of grass,
  // a strip of night sky; morning once it clears.
  function drawSky(g, live, t, mk) {
    const { x, y, w, h } = WELL;
    const day = clearOf(mk);
    const sky = g.createLinearGradient(0, y, 0, y + h * 0.5);
    sky.addColorStop(0, S.mix(S.moods.dirty.windowSkyTop, S.moods.clean.windowSkyTop, day));
    sky.addColorStop(1, S.mix(S.moods.dirty.windowSkyBottom, S.moods.clean.windowSkyBottom, day));
    g.fillStyle = sky;
    g.fillRect(x - 40, y - 4, w + 80, h + 8);
    const lip = y + h * 0.4;
    // The well's far wall.
    g.fillStyle = S.mix(S.mixHex(P.soot, P.moon, 0.2), S.mixHex(P.taupe, P.linen, 0.3), day);
    g.fillRect(x - 40, lip, w + 80, y + h - lip + 4);
    g.strokeStyle = S.rgba(P.soot, 0.5);
    g.lineWidth = 1.5;
    for (let by = lip + 10; by < y + h; by += 10) {
      g.beginPath();
      g.moveTo(x - 40, by);
      g.lineTo(x + w + 40, by);
      g.stroke();
    }
    // Grass at the lip, against the sky.
    g.fillStyle = S.mix(S.mixHex(P.soot, P.moss, 0.2), P.moss, day);
    g.beginPath();
    g.moveTo(x - 40, lip + 2);
    for (let gx = x - 40; gx <= x + w + 40; gx += 6) g.lineTo(gx, lip - 2 - ((gx * 7) % 9));
    g.lineTo(x + w + 40, lip + 2);
    g.closePath();
    g.fill();
    // Dead leaves banked against the glass, gone once it clears.
    if (day < 1) {
      g.globalAlpha = 1 - day;
      const rng = S.createRng(19220);
      for (let i = 0; i < 16; i++) {
        g.fillStyle = S.mixHex(P.rust, P.oak, rng.next());
        g.beginPath();
        g.ellipse(x + rng.range(0, w), y + h - rng.range(2, 18), rng.range(5, 10), rng.range(2, 4), rng.range(-0.6, 0.6), 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    void live;
    void t;
  }

  // On the wall plane: the window's grime, frame and bars; the garden door;
  // drips from the boards into the puddles.
  function drawProps(g, live, t, mk) {
    drawWindow(g, live, mk);
    drawGardenDoor(g, live, t, mk);
    drawDrips(g, t, mk);
  }

  function drawWindow(g, live, mk) {
    const { x, y, w, h } = WELL;
    const clear = clearOf(mk);
    if (clear < 1) {
      g.fillStyle = S.rgba(S.mixHex(P.taupe, P.moss, 0.4), 0.55 * (1 - clear));
      g.fillRect(x + 8, y + 8, w - 16, h - 16);
    }
    const frame = sprite(live, 'well-frame', w, h, (s) => {
      s.strokeStyle = S.mixHex(P.walnut, P.umber, 0.3);
      s.lineWidth = 9;
      s.strokeRect(4.5, 4.5, w - 9, h - 9);
      s.lineWidth = 5;
      s.beginPath();
      s.moveTo(w / 2, 6);
      s.lineTo(w / 2, h - 6);
      s.stroke();
      // Iron bars, set into the frame.
      s.strokeStyle = S.mixHex(TONE.iron, P.rust, 0.25);
      s.lineWidth = 4;
      for (const bx of [w * 0.25, w * 0.75]) {
        s.beginPath();
        s.moveTo(bx, 4);
        s.lineTo(bx, h - 4);
        s.stroke();
      }
      s.strokeStyle = S.rgba(P.bone, 0.18);
      s.lineWidth = 1.5;
      s.strokeRect(9, 9, w - 18, h - 18);
    });
    g.drawImage(frame, x, y);
  }

  // The garden door at the top of the outside steps. Bolted until the
  // `door` beat; then the bolt draws back and the door swings in a little on
  // the morning.
  function drawGardenDoor(g, live, t, mk) {
    const open = doorOf(mk);
    const { x0, x1, y0, y1 } = GDOOR;
    const w = x1 - x0;
    const h = y1 - y0;
    const r = w / 2;
    const shape = (s, ox, oy, sw) => {
      s.beginPath();
      s.moveTo(ox, oy + h);
      s.lineTo(ox, oy + r);
      s.ellipse(ox + sw / 2, oy + r, sw / 2, r, 0, Math.PI, 0);
      s.lineTo(ox + sw, oy + h);
      s.closePath();
    };
    const swing = S.ease.out(open);
    if (swing > 0.001) {
      // The garden beyond: morning and green.
      g.save();
      shape(g, x0, y0, w);
      g.clip();
      const morning = g.createLinearGradient(0, y0, 0, y1);
      morning.addColorStop(0, S.mixHex(P.dawn, P.sky, 0.3));
      morning.addColorStop(0.6, P.dawn);
      morning.addColorStop(1, S.mixHex(P.moss, P.dawn, 0.4));
      g.fillStyle = morning;
      g.fillRect(x0, y0, w, h);
      g.fillStyle = S.mixHex(P.moss, P.oak, 0.2);
      g.beginPath();
      g.moveTo(x0, y1);
      for (let gx = x0; gx <= x1; gx += 8) g.lineTo(gx, y1 - 26 - Math.sin(gx * 0.11) * 8);
      g.lineTo(x1, y1);
      g.closePath();
      g.fill();
      g.restore();
    }
    const leaf = sprite(live, 'garden-door', w, h, (s) => {
      shape(s, 0, 0, w);
      s.save();
      s.clip();
      paintShape(s, rectPoints(0, 0, w, h), {
        color: S.mixHex(TONE.stair, P.moss, 0.15),
        lightDir: { x: 0.2, y: -1 },
        light: 0.2,
        shadow: 0.45,
        strokes: 14,
        strokeAngle: Math.PI / 2,
        rim: 0,
        innerShadow: 0.3,
        wobble: 0,
        seed: 19230,
      });
      s.fillStyle = S.rgba(P.soot, 0.5);
      for (let px = w / 5; px < w; px += w / 5) s.fillRect(px - 1, 0, 3, h);
      s.restore();
      // Strap hinges and the barrel bolt's keeper side.
      s.fillStyle = S.mixHex(TONE.iron, P.soot, 0.2);
      for (const hy of [40, h - 34]) {
        s.beginPath();
        s.moveTo(0, hy - 5);
        s.lineTo(w * 0.7, hy - 3);
        s.lineTo(w * 0.72, hy);
        s.lineTo(w * 0.7, hy + 3);
        s.lineTo(0, hy + 5);
        s.closePath();
        s.fill();
      }
      s.fillStyle = S.mixHex(TONE.iron, P.taupe, 0.3);
      s.fillRect(w - 46, h * 0.52 - 7, 34, 14);
      s.strokeStyle = S.rgba(P.soot, 0.6);
      s.lineWidth = 2;
      shape(s, 1, 1, w - 2);
      s.stroke();
    });
    // Hinged on the left: as it opens it narrows toward the hinge.
    const leafW = w * (1 - 0.42 * swing);
    g.save();
    g.drawImage(leaf, x0, y0, leafW, h);
    if (swing > 0) {
      g.fillStyle = S.rgba(P.soot, 0.35 * swing);
      g.fillRect(x0, y0 + r * 0.3, leafW, h - r * 0.3);
    }
    g.restore();
    // The bolt: a rod across into the frame, drawn back at the `door` beat.
    const slide = S.clamp(open * 2.5, 0, 1);
    const by = y0 + h * 0.52;
    g.fillStyle = S.mixHex(TONE.iron, P.bone, 0.15);
    g.fillRect(x0 + leafW - 40 - slide * 16, by - 3, 40 + (1 - slide) * 18, 6);
    g.fillStyle = S.mixHex(TONE.iron, P.soot, 0.2);
    g.fillRect(x1 + 2, by - 8, 10, 16);
    void t;
  }

  // Water gathers on the boards, lets go, and rings the puddle below.
  function drawDrips(g, t, mk) {
    const wet = 1 - S.clamp(mk.mood ?? 0, 0, 1);
    if (wet <= 0.01) return;
    for (const d of DRIPS) {
      const u = ((t + d.phase) % d.period) / d.period;
      g.fillStyle = S.rgba(S.mixHex(P.silk, P.moon, 0.3), 0.6 * wet);
      if (u < 0.7) {
        const grow = u / 0.7;
        g.beginPath();
        g.ellipse(d.x, BOARDS + 3 + grow * 3, 2 + grow * 1.5, 2 + grow * 3, 0, 0, Math.PI * 2);
        g.fill();
      } else if (u < 0.82) {
        const fall = (u - 0.7) / 0.12;
        const fy = S.lerp(BOARDS + 8, d.to, fall * fall);
        g.beginPath();
        g.ellipse(d.x, fy, 1.6, 5, 0, 0, Math.PI * 2);
        g.fill();
      } else {
        const ring = (u - 0.82) / 0.18;
        g.strokeStyle = S.rgba(P.silk, 0.35 * (1 - ring) * wet);
        g.lineWidth = 1.5;
        g.beginPath();
        g.ellipse(d.x, d.to, 6 + ring * 30, 1.5 + ring * 5, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }

  // On the furniture: the bulb's glass, the fire behind the mica, the gauge,
  // and the three things in A.'s hand, drawn live so they use her font.
  function drawOnFurniture(g, live, t, mk) {
    drawBulbGlass(g, live, mk);
    drawFire(g, live, t, mk);
    drawGauge(g, live, t, mk);
    drawHandwriting(g, mk);
    drawSteam(g, t, mk);
  }

  function drawBulbGlass(g, live, mk) {
    const { level, color } = bulbState(live, mk);
    const { x, y } = BULB;
    const glass = g.createRadialGradient(x - 3, y, 1, x, y + 2, 12);
    if (level > 0.05) {
      glass.addColorStop(0, S.mix('#ffffff', color, 0.3));
      glass.addColorStop(1, S.mix(color, S.mixHex(P.linen, P.taupe, 0.5), 1 - level));
    } else {
      glass.addColorStop(0, S.mixHex(P.linen, P.taupe, 0.3));
      glass.addColorStop(1, S.mixHex(P.taupe, P.soot, 0.3));
    }
    g.fillStyle = glass;
    g.beginPath();
    g.ellipse(x, y + 3, 9, 12, 0, 0, Math.PI * 2);
    g.fill();
    // The filament: bright while it burns, a grey hair when it fails.
    g.strokeStyle = level > 0.05 ? S.rgba(P.bone, 0.9) : S.rgba(P.soot, 0.6);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x - 3, y - 2);
    g.lineTo(x - 1, y + 5);
    g.lineTo(x + 1, y);
    g.lineTo(x + 3, y + 5);
    g.stroke();
  }

  // Behind the mica: embers barely alive; after the kick, fire.
  function drawFire(g, live, t, mk) {
    const roar = roarOf(live, mk);
    const flick = S.light.flicker(live.noise, t * 2.3, 1);
    const { x, y, r } = MICA;
    const fire = g.createRadialGradient(x, y + 5, 1, x, y, r);
    fire.addColorStop(0, S.mix(S.mixHex(P.ember, P.rust, 0.5), P.dawn, roar * flick));
    fire.addColorStop(0.6, S.mix(S.mixHex(P.rust, P.soot, 0.4), P.ember, roar));
    fire.addColorStop(1, S.mix(P.soot, S.mixHex(P.ember, P.rust, 0.3), roar));
    g.fillStyle = fire;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    // Soot on the mica, wiped by heat as the fire takes.
    g.fillStyle = S.rgba(P.soot, 0.45 * (1 - roar));
    g.beginPath();
    g.arc(x + 3, y - 3, r * 0.8, 0, Math.PI * 2);
    g.fill();
    // Ember points.
    for (let i = 0; i < 4; i++) {
      const a = live.noise(t * 0.6 + i * 9) * 0.5 + 0.5;
      g.fillStyle = S.rgba(P.ember, (0.35 + roar * 0.5) * a);
      g.beginPath();
      g.arc(x - 6 + i * 4, y + 6 - (i % 2) * 3, 1.6 + roar, 0, Math.PI * 2);
      g.fill();
    }
  }

  // The needle climbs as the boiler comes up to pressure.
  function drawGauge(g, live, t, mk) {
    const roar = roarOf(live, mk);
    const a = S.lerp(-2.3, 0.4, roar) + (roar > 0.3 ? live.noise(t * 4) * 0.06 : 0);
    g.strokeStyle = S.mixHex(P.rust, P.ember, 0.3);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(GAUGE.x, GAUGE.y);
    g.lineTo(GAUGE.x + Math.cos(a) * (GAUGE.r - 3), GAUGE.y + Math.sin(a) * (GAUGE.r - 3));
    g.stroke();
    g.fillStyle = P.soot;
    g.beginPath();
    g.arc(GAUGE.x, GAUGE.y, 2.5, 0, Math.PI * 2);
    g.fill();
  }

  // The chalk on the fire door, the CELLAR label, the plum jar's label.
  function drawHandwriting(g, mk) {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    // Chalk: powdery, a little uneven, readable in the dirty room.
    g.translate(BDOOR.x + 2, BDOOR.y + 22);
    g.rotate(-0.06);
    g.font = '700 18px Caveat, "Segoe Print", cursive';
    g.fillStyle = S.rgba(TONE.chalk, S.lerp(0.88, 0.6, S.clamp(mk.mood ?? 0, 0, 1)));
    g.fillText('Kick it twice.', 0, 0);
    g.font = '700 16px Caveat, "Segoe Print", cursive';
    g.fillText('— A.', 8, 20);
    g.fillStyle = S.rgba(TONE.chalk, 0.18);
    g.fillText('— A.', 9, 21);
    g.restore();

    // The label above the hook, in her fountain pen.
    g.save();
    g.translate(TAG.x, TAG.y + 7);
    g.rotate(-0.05);
    g.textAlign = 'center';
    g.font = '700 17px Caveat, "Segoe Print", cursive';
    g.fillStyle = S.rgba(S.mixHex(P.soot, P.moon, 0.25), 0.9);
    g.fillText('CELLAR', 0, 0);
    g.restore();

    // The plum jar.
    const plum = JARS.find((j) => j.fill === 'plums');
    g.save();
    g.translate(plum.x + plum.w / 2, SHELF.y - plum.h + 36);
    g.rotate(-0.03);
    g.textAlign = 'center';
    g.fillStyle = S.rgba(S.mixHex(P.soot, P.moon, 0.25), 0.85);
    g.font = '700 12px Caveat, "Segoe Print", cursive';
    g.fillText('plums', 0, 0);
    g.fillText('1979', 0, 11);
    g.restore();
  }

  // While the pipes come up to heat, steam ticks out of the valve.
  function drawSteam(g, t, mk) {
    const mt = mk.t ?? 0;
    if (mk.wipe <= 0 || mt < 3.2 || mt > 6.5) return;
    const life = S.clamp((mt - 3.2) / 0.4, 0, 1) * S.clamp((6.5 - mt) / 1.2, 0, 1);
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.6 + i / 6) % 1;
      g.fillStyle = S.rgba(P.silk, 0.22 * (1 - u) * life);
      g.beginPath();
      g.arc(PIPES[0].x + 10 + u * 16 + Math.sin(u * 6 + i) * 4, 462 - u * 70, 5 + u * 14, 0, Math.PI * 2);
      g.fill();
    }
  }

  // ── Light ─────────────────────────────────────────────────────────────

  // What an unlit surface multiplies with: a tenth or so in the corners, a
  // little lower while the bulb is out; a warm, still low cellar once clean.
  function ambient(mk, live) {
    const { level } = bulbState(live, mk);
    const dirty = S.mixHex(S.mixHex(S.mixHex(P.umber, P.taupe, 0.35), P.plum, 0.4), S.mixHex(P.taupe, P.plum, 0.4), level);
    return S.mix(dirty, S.mixHex(P.taupe, P.linen, 0.38), S.clamp(mk.mood ?? 0, 0, 1));
  }

  function lights(lm, live, t, mk) {
    const bulb = bulbState(live, mk);
    if (bulb.level > 0.01) {
      // A bare bulb lights every way at once: a wide falloff over the brick
      // and the joists, a pool on the floor from x 700 to 1220.
      lm.point(BULB.x, BULB.y + 10, 760, bulb.color, 0.6 * bulb.level);
      lm.point(BULB.x, BULB.y + 10, 260, bulb.color, 0.5 * bulb.level);
      lm.cone(BULB.x, BULB.y + 8, Math.PI / 2, 1.2, 860, bulb.color, 0.3 * bulb.level);
      lm.point(BULB.x, GROUND - 10, 320, bulb.color, 0.42 * bulb.level);
      // Its cage's wires throw faint spokes of shadow out across the room.
      const lg = lm.ctx;
      lg.save();
      lg.globalCompositeOperation = 'multiply';
      // Strongest near the cage, fading out across the brick, as a real one would.
      const spoke = lg.createRadialGradient(BULB.x, BULB.y + 16, 30, BULB.x, BULB.y + 16, 620);
      spoke.addColorStop(0, `rgba(196,196,196,${bulb.level})`);
      spoke.addColorStop(1, 'rgba(255,255,255,1)');
      lg.fillStyle = spoke;
      for (const a of [Math.PI / 2 - 1.05, Math.PI / 2 - 0.5, Math.PI / 2 + 0.5, Math.PI / 2 + 1.05]) {
        lg.beginPath();
        lg.moveTo(BULB.x, BULB.y + 16);
        lg.arc(BULB.x, BULB.y + 16, 620, a - 0.016, a + 0.016);
        lg.closePath();
        lg.fill();
      }
      lg.restore();
    }

    // The boiler: a dim red through the mica; after the kick, a roar of
    // orange out of the door, over the floor, up the end of the room.
    const roar = roarOf(live, mk);
    const flick = S.light.flicker(live.noise, t * 1.3, 0.6);
    const fire = 0.9 + 0.1 * S.light.flicker(live.noise, t * 6.1, 1.4);
    lm.point(MICA.x, MICA.y + 30, 260, S.mixHex(P.ember, P.rust, 0.4), (0.42 + 0.06 * flick) * (1 - roar * 0.5));
    if (roar > 0.01) {
      lm.point(BDOOR.x, BDOOR.y, 620, P.ember, 0.85 * roar * fire);
      lm.point(BDOOR.x, GROUND + 30, 340, P.ember, 0.55 * roar * fire);
      lm.point(1600, 700, 820, P.amber, 0.35 * roar);
    }

    // Moon through the window well: a cool shaft down onto the boiler, the
    // chalk and the hook.
    const day = clearOf(mk);
    const win = S.mixHex(P.moon, P.dawn, day);
    lm.point(WELL.x + WELL.w / 2, WELL.y + WELL.h / 2, 170, win, S.lerp(0.36, 0.6, day));
    lm.shaft([[WELL.x + 10, WELL.y + WELL.h - 8], [WELL.x + WELL.w - 10, WELL.y + WELL.h - 8], [1700, GROUND], [1430, GROUND]], win, S.lerp(0.5, 0.7, day));

    // The areaway beyond the arch: moonlight from above; the morning
    // pouring down the steps once the garden door opens.
    const door = doorOf(mk);
    lm.point((ARCH.x0 + ARCH.x1) / 2, 430, 230, P.moon, 0.3 * (1 - door));
    if (door > 0.01) {
      lm.point((GDOOR.x0 + GDOOR.x1) / 2, 470, 380, P.dawn, 0.7 * door);
      lm.shaft([[GDOOR.x0 + 30, GDOOR.y1 - 20], [GDOOR.x1, GDOOR.y1 - 20], [1840, GROUND], [1600, GROUND]], P.dawn, 0.5 * door);
    }

    // A lamp left on somewhere in the hall, at the top of the stairs: the
    // way back up, always findable.
    lm.point((ENTRY.x0 + ENTRY.x1) / 2, 520, 320, P.amber, S.lerp(0.34, 0.45, S.clamp(mk.mood ?? 0, 0, 1)));

    // The runtime adds the head lamp's cone next; glow() finds it here.
    live.ownLights = lm.lights.length;
    return bulb.level;
  }

  function glow(g, lm, live, t, mk) {
    const bulb = bulbState(live, mk);
    if (bulb.level > 0.01) {
      S.light.glow(g, BULB.x, BULB.y + 4, 120, bulb.color, 0.42 * bulb.level);
      S.light.glow(g, BULB.x, BULB.y + 4, 22, P.bone, 0.85 * bulb.level);
      // The bulb, doubled in the two puddles.
      const wet = 1 - S.clamp(mk.mood ?? 0, 0, 1);
      for (const p of PUDDLES) {
        g.save();
        g.globalCompositeOperation = 'screen';
        g.translate(p.x + (BULB.x - p.x) * 0.15, p.y - 2);
        g.scale(1, 0.3);
        const glint = g.createRadialGradient(0, 0, 0, 0, 0, 34);
        glint.addColorStop(0, S.rgba(bulb.color, 0.5 * bulb.level * wet));
        glint.addColorStop(1, S.rgba(bulb.color, 0));
        g.fillStyle = glint;
        g.fillRect(-34, -34, 68, 68);
        g.restore();
      }
    }

    const roar = roarOf(live, mk);
    const fire = 0.85 + 0.15 * S.light.flicker(live.noise, t * 6.1, 1.4);
    S.light.glow(g, MICA.x, MICA.y, 26 + roar * 70, roar > 0.3 ? P.ember : S.mixHex(P.ember, P.rust, 0.5), (0.3 + 0.5 * roar) * fire);
    if (roar > 0.01) {
      // Light leaks round the rim of the fire door, hottest at the latch.
      g.save();
      g.globalCompositeOperation = 'screen';
      g.strokeStyle = S.rgba(P.amber, 0.75 * roar * fire);
      g.lineWidth = 4;
      g.beginPath();
      g.arc(BDOOR.x, BDOOR.y, BDOOR.r + 1, -0.6, Math.PI * 1.25);
      g.stroke();
      g.strokeStyle = S.rgba(P.dawn, 0.6 * roar * fire);
      g.lineWidth = 2;
      g.beginPath();
      g.arc(BDOOR.x, BDOOR.y, BDOOR.r + 1, -0.35, 0.5);
      g.stroke();
      g.restore();
      S.light.glow(g, BDOOR.x, BDOOR.y, 150, P.ember, 0.3 * roar * fire);
      S.light.glow(g, BDOOR.x, GROUND + 10, 260, P.ember, 0.22 * roar);
    }

    const day = clearOf(mk);
    S.light.glow(g, WELL.x + WELL.w / 2, WELL.y + WELL.h / 2, 80, S.mixHex(P.moon, P.dawn, day), S.lerp(0.12, 0.26, day));
    const door = doorOf(mk);
    if (door > 0.01) S.light.glow(g, GDOOR.x0 + 30, (GDOOR.y0 + GDOOR.y1) / 2, 160, P.dawn, 0.35 * door);

    drawHeadLampBeam(g, lm, live, t, mk);
  }

  // The head lamp, seen: a warm-white beam through the damp air, a bright
  // disc where it lands, dust turning in it.
  const MOTES = Array.from({ length: 26 }, (_, i) => ({
    u: (i * 0.618) % 1,
    v: ((i * 0.382 + 0.11) % 1) * 2 - 1,
    s: 0.6 + ((i * 0.73) % 1) * 0.9,
    p: i * 1.7,
  }));

  function drawHeadLampBeam(g, lm, live, t, mk) {
    const lamp = lm.lights[live.ownLights];
    if (!lamp || lamp.kind !== 'cone') return;
    const k = lamp.intensity * (1 - S.clamp(mk.mood ?? 0, 0, 1) * 0.75);
    if (k <= 0.01) return;
    const dx = Math.cos(lamp.angle);
    const dy = Math.sin(lamp.angle);
    // Where it stops: the floor, the joists, the end walls, or its reach.
    let reach = lamp.length;
    let surface = 'air';
    const hit = (d, what) => {
      if (d > 0 && d < reach) {
        reach = d;
        surface = what;
      }
    };
    if (dy > 0.01) hit((GROUND - lamp.y) / dy, 'floor');
    if (dy < -0.01) hit((JOIST_LOW - lamp.y) / dy, 'ceiling');
    if (dx > 0.01) hit((1920 - lamp.x) / dx, 'wall');
    if (dx < -0.01) hit((0 - lamp.x) / dx, 'wall');

    g.save();
    g.globalCompositeOperation = 'screen';
    const warm = '#FFF0D2';
    for (const [widen, a] of [[1, 0.035], [0.72, 0.04], [0.45, 0.05]]) {
      const half = (lamp.spread / 2) * widen;
      const grad = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, reach);
      grad.addColorStop(0, S.rgba(warm, a * 2.2 * k));
      grad.addColorStop(0.5, S.rgba(warm, a * k));
      grad.addColorStop(1, S.rgba(warm, a * 0.35 * k));
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(lamp.x, lamp.y);
      g.arc(lamp.x, lamp.y, reach, lamp.angle - half, lamp.angle + half);
      g.closePath();
      g.fill();
    }
    // The disc: flattened where it lands on the floor or the joists.
    const hx = lamp.x + dx * reach;
    const hy = lamp.y + dy * reach;
    const r = Math.max(18, Math.tan(lamp.spread / 2) * reach * 0.6);
    g.save();
    g.translate(hx, hy);
    if (surface === 'floor' || surface === 'ceiling') g.scale(1, 0.32);
    const disc = g.createRadialGradient(0, 0, 0, 0, 0, r);
    disc.addColorStop(0, S.rgba(warm, (surface === 'air' ? 0.14 : 0.3) * k));
    disc.addColorStop(0.5, S.rgba(warm, (surface === 'air' ? 0.06 : 0.12) * k));
    disc.addColorStop(1, S.rgba(warm, 0));
    g.fillStyle = disc;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
    // Dust turning slowly in the beam, brightest near the lamp.
    const spread = Math.tan(lamp.spread / 2);
    for (const m of MOTES) {
      const u = (m.u + t * 0.025 * m.s) % 1;
      const along = 30 + u * (reach - 30);
      const across = (m.v + Math.sin(t * 0.7 + m.p) * 0.15) * spread * along * 0.8;
      const px = lamp.x + dx * along - dy * across;
      const py = lamp.y + dy * along + dx * across;
      const a = (1 - u) * 0.55 * k * (0.6 + 0.4 * Math.sin(t * 2 + m.p));
      g.fillStyle = S.rgba(P.bone, Math.max(0, a));
      g.beginPath();
      g.arc(px, py, 1 + m.s * 0.6, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function beat() {}

  S.rooms.attachArt('basement', {
    paint,
    createLive,
    ambient,
    drawSky,
    drawProps,
    drawOnFurniture,
    lights,
    glow,
    beat,
  });
})();
