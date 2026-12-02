/*
 * Spyder — the Workshop (prompt 24 L2 + A1): spend brass tokens.
 *
 * Three shelves: weapon finishes (cosmetic, everywhere), outfits (Free Play
 * only) and upgrades (Free Play only). Buying asks once, rings the till bell
 * and never sells back. "Reset upgrades" refunds upgrades only.
 *
 * The pegboard, hanging lamp, workbench, hanging weapons, outfits on hangers
 * and labelled brass-parts tins are painted once into cached canvases.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;

  const FINISHES = [
    { id: 'brass-walnut', label: 'Brass & Walnut', price: 120, ink: 'brass' },
    { id: 'enamel-teal', label: 'Enamel Teal', price: 160, ink: 'teal' },
    { id: 'night-black', label: 'Night Black', price: 200, ink: 'black' },
  ];
  const WEAPONS = ['vacuum', 'web-cutter', 'foam-spray'];
  const WEAPON_LABEL = { vacuum: 'Vacuum Blaster', 'web-cutter': 'Web-Cutter', 'foam-spray': 'Foam Spray' };

  const OUTFITS = {
    kid: [
      { id: 'rain-day', label: 'Rain Day', price: 150 },
      { id: 'scout', label: 'Scout', price: 250 },
    ],
    heir: [
      { id: 'garden', label: 'Garden', price: 150 },
      { id: 'sunday', label: 'Sunday', price: 250 },
    ],
    hunter: [
      { id: 'night-shift', label: 'Night Shift', price: 150 },
      { id: 'paranormal-pro', label: 'Paranormal Pro', price: 250 },
    ],
  };
  const OUTFIT_CHAR_LABEL = { kid: 'The Curious Kid', heir: 'The Heir', hunter: 'The Ghost Hunter' };

  const UPGRADES = [
    { id: 'pump', label: 'Quicker pump', note: 'cooldown −5% per level', levels: [100, 200, 350] },
    { id: 'tank', label: 'Bigger tank', note: '+1 pressure per level', levels: [100, 200, 350] },
    { id: 'hands', label: 'Steady hands', note: '+0.25 s combo window per level', levels: [100, 200, 350] },
  ];

  let pending = null; // { kind, key, sub, price, label }

  function progress() {
    return S.progress;
  }

  function tokens() {
    return progress().tokens;
  }

  function card() {
    return document.querySelector('[data-card="workshop"]');
  }

  // ── Painted Workshop art (A1) ───────────────────────────────────────
  // Static art (pegboard backdrop + item portraits) is painted once into
  // offscreen caches using S.palette only.

  let cachedBoard = null;
  const itemArtCache = new Map();

  function finishTone(finishId) {
    if (S.Hero && S.Hero.FINISH_PALETTES && S.Hero.FINISH_PALETTES[finishId]) {
      return S.Hero.FINISH_PALETTES[finishId];
    }
    const teal = S.mixHex(S.mixHex(P.sky, P.moss, 0.5), P.gear, 0.22);
    return {
      'brass-walnut': {
        id: 'brass-walnut',
        bodyTop: S.mixHex(P.brass, P.dawn, 0.42),
        bodyMid: P.brass,
        bodyLow: S.mixHex(P.brass, P.walnut, 0.52),
        nozzleTop: S.mixHex(P.brass, P.dawn, 0.28),
        nozzleLow: S.mixHex(P.walnut, P.umber, 0.48),
        grip: P.walnut,
        gripLight: P.oak,
        gripGrain: S.mixHex(P.umber, P.soot, 0.45),
        band: S.mixHex(P.brass, P.dawn, 0.3),
        bandEdge: P.walnut,
        trim: S.mixHex(P.dawn, P.bone, 0.45),
        bore: P.soot,
      },
      'enamel-teal': {
        id: 'enamel-teal',
        bodyTop: S.mixHex(teal, P.bone, 0.3),
        bodyMid: teal,
        bodyLow: S.mixHex(teal, P.umber, 0.48),
        nozzleTop: S.mixHex(teal, P.sky, 0.22),
        nozzleLow: S.mixHex(teal, P.soot, 0.55),
        grip: S.mixHex(P.linen, P.bone, 0.45),
        gripLight: P.bone,
        gripGrain: S.mixHex(P.taupe, P.linen, 0.35),
        band: P.bone,
        bandEdge: S.mixHex(P.oak, P.walnut, 0.4),
        trim: P.bone,
        bore: S.mixHex(P.gear, P.soot, 0.65),
      },
      'night-black': {
        id: 'night-black',
        bodyTop: S.mixHex(P.umber, P.gear, 0.38),
        bodyMid: S.mixHex(P.soot, P.umber, 0.42),
        bodyLow: P.soot,
        nozzleTop: S.mixHex(P.umber, P.soot, 0.45),
        nozzleLow: P.soot,
        grip: P.soot,
        gripLight: S.mixHex(P.umber, P.gear, 0.25),
        gripGrain: P.soot,
        band: S.mixHex(P.gear, P.linen, 0.28),
        bandEdge: P.soot,
        trim: S.mixHex(P.linen, P.moon, 0.42),
        bore: P.soot,
      },
    }[finishId];
  }

  function itemCanvas(w = 240, h = 168) {
    const c = S.makeCanvas(w, h);
    return c;
  }

  function cachedItemCanvas(key, w, h, paintFn) {
    let src = itemArtCache.get(key);
    if (!src) {
      src = S.makeCanvas(w, h);
      paintFn(src);
      itemArtCache.set(key, src);
    }
    const out = itemCanvas(w, h);
    out.getContext('2d').drawImage(src, 0, 0);
    return out;
  }

  // Paint a weapon finish hanging from a curved iron pegboard hook.
  function drawFinish(canvas, finishId, weaponId = 'vacuum') {
    const g = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    g.clearRect(0, 0, w, h);

    const t = finishTone(finishId);
    const id = t.id;
    const cx = w / 2;
    const cy = h * 0.58;

    g.save();
    g.scale(2, 2); // 120 × 84 logical coordinates on 240 × 168 backing canvas
    const lx = cx / 2;
    const ly = cy / 2;

    // Two pegboard holes and a forged metal J-hook cradling the weapon.
    for (const hx of [lx - 18, lx + 18]) {
      g.fillStyle = S.rgba(P.soot, 0.65);
      g.beginPath();
      g.arc(hx, 13, 3.2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = S.rgba(P.oak, 0.45);
      g.lineWidth = 0.9;
      g.beginPath();
      g.arc(hx, 13.8, 3.3, 0.2, Math.PI - 0.2);
      g.stroke();

      // Metal pegboard hook arm + curved tip.
      g.strokeStyle = S.mixHex(P.gear, P.soot, 0.4);
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(hx, 13);
      g.lineTo(hx, 30);
      g.quadraticCurveTo(hx, 36, hx + (hx < lx ? 3 : -3), 36);
      g.stroke();
      g.strokeStyle = S.rgba(P.linen, 0.35);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(hx - 0.7, 15);
      g.lineTo(hx - 0.7, 29);
      g.stroke();
    }

    // Soft cast shadow on the pegboard beneath the hanging weapon.
    S.paint.softShadow(g, lx + 2, ly + 17, 44, 9, 0.42, P.soot);

    g.save();
    g.translate(lx - 4, ly - 1);
    g.rotate(-0.07);

    if (weaponId === 'web-cutter') {
      // Web-Cutter hanging on the hook: launcher body, notched barrel & spinning blade drum.
      if (id === 'brass-walnut') {
        g.fillStyle = t.grip;
        g.beginPath();
        g.roundRect(-36, 7, 12, 14, 3);
        g.fill();
      }
      const body = g.createLinearGradient(0, -10, 0, 12);
      body.addColorStop(0, t.bodyTop);
      body.addColorStop(0.5, t.bodyMid);
      body.addColorStop(1, t.bodyLow);
      g.fillStyle = body;
      g.beginPath();
      g.roundRect(-36, -9, 54, 19, 5);
      g.fill();
      if (id === 'brass-walnut') {
        g.fillStyle = t.grip;
        g.beginPath();
        g.roundRect(-36, -9, 14, 19, [5, 0, 0, 5]);
        g.fill();
      } else if (id === 'enamel-teal') {
        g.fillStyle = S.rgba(P.bone, 0.48);
        g.fillRect(-31, -7.2, 44, 2.8);
      } else if (id === 'night-black') {
        g.strokeStyle = S.rgba(t.trim, 0.88);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-32, -8.5);
        g.lineTo(17, -8.5);
        g.stroke();
      }
      // Barrel + notched muzzle.
      g.fillStyle = t.nozzleLow;
      g.fillRect(16, -7, 26, 14);
      if (id === 'night-black') {
        g.strokeStyle = S.rgba(t.trim, 0.8);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(17, -6.5);
        g.lineTo(41, -6.5);
        g.stroke();
      }
      g.fillStyle = t.bore;
      for (const ny of [-7, -1.5, 4]) g.fillRect(39, ny, 5, 3.2);
      g.fillStyle = t.band;
      g.fillRect(-23, -9.5, 4, 20);
      g.fillRect(13, -8.5, 4, 18);
      // Blade drum on top.
      const drum = g.createRadialGradient(-4, -18, 1, -2, -15, 14);
      drum.addColorStop(0, t.trim);
      drum.addColorStop(0.65, t.band);
      drum.addColorStop(1, t.bandEdge);
      g.fillStyle = drum;
      g.beginPath();
      g.arc(-2, -14, 12.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = id === 'night-black' ? t.trim : S.mixHex(P.linen, P.gear, 0.4);
      for (let k = 0; k < 4; k++) {
        const a = 0.4 + (k * Math.PI) / 2;
        g.beginPath();
        g.moveTo(-2 + Math.cos(a) * 10, -14 + Math.sin(a) * 10);
        g.lineTo(-2 + Math.cos(a + 0.35) * 15.5, -14 + Math.sin(a + 0.35) * 15.5);
        g.lineTo(-2 + Math.cos(a + 0.6) * 10, -14 + Math.sin(a + 0.6) * 10);
        g.closePath();
        g.fill();
      }
      g.fillStyle = P.soot;
      g.beginPath();
      g.arc(-2, -14, 3.2, 0, Math.PI * 2);
      g.fill();
    } else if (weaponId === 'foam-spray') {
      // Foam Spray canister with tank window, pump handle, hose & flat nozzle.
      const tankG = g.createLinearGradient(0, -14, 0, 14);
      tankG.addColorStop(0, t.bodyTop);
      tankG.addColorStop(0.5, t.bodyMid);
      tankG.addColorStop(1, t.bodyLow);
      g.fillStyle = tankG;
      g.beginPath();
      g.roundRect(-36, -12, 46, 24, 10);
      g.fill();
      if (id === 'brass-walnut') {
        g.fillStyle = t.grip;
        g.beginPath();
        g.roundRect(-36, -11, 12, 22, [9, 0, 0, 9]);
        g.fill();
        g.fillStyle = t.band;
        g.fillRect(-24, -12, 4, 24);
        g.fillRect(1, -12, 4, 24);
      } else if (id === 'enamel-teal') {
        g.fillStyle = S.rgba(P.bone, 0.5);
        g.fillRect(-29, -9.8, 32, 3);
        g.fillStyle = t.band;
        g.fillRect(-26, -12, 3.5, 24);
        g.fillRect(1, -12, 3.5, 24);
      } else if (id === 'night-black') {
        g.strokeStyle = S.rgba(t.trim, 0.85);
        g.lineWidth = 1.5;
        g.beginPath();
        g.roundRect(-35.5, -11.5, 45, 23, 9.5);
        g.stroke();
      }
      // Tank level window.
      g.fillStyle = S.mixHex(P.gear, P.soot, 0.4);
      g.beginPath();
      g.roundRect(-22, -4.5, 22, 9, 3.5);
      g.fill();
      g.fillStyle = P.bone;
      g.beginPath();
      g.roundRect(-20.5, -3, 18, 6, 2.5);
      g.fill();
      // Pump handle on top.
      g.fillStyle = t.band;
      g.fillRect(-15, -20, 3.5, 8.5);
      g.fillStyle = id === 'brass-walnut' ? t.grip : t.trim;
      g.beginPath();
      g.roundRect(-22, -23, 17, 4.5, 2);
      g.fill();
      // Hose & wide flat nozzle.
      g.strokeStyle = S.mixHex(P.gear, P.soot, 0.35);
      g.lineWidth = 4.2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(8, 5);
      g.bezierCurveTo(18, 19, 26, 15, 31, 2);
      g.stroke();
      g.fillStyle = t.nozzleTop;
      g.beginPath();
      g.moveTo(28, -5);
      g.lineTo(45, -12);
      g.lineTo(45, 12);
      g.lineTo(28, 5);
      g.closePath();
      g.fill();
      g.fillStyle = t.trim;
      g.fillRect(43.5, -11, 2.4, 22);
    } else {
      // Vacuum Blaster with finish-specific walnut grip / enamel gloss / steel bevels.
      if (id === 'brass-walnut') {
        const grip = g.createLinearGradient(-34, 4, -22, 24);
        grip.addColorStop(0, t.gripLight);
        grip.addColorStop(0.55, t.grip);
        grip.addColorStop(1, t.gripGrain);
        g.fillStyle = grip;
        g.beginPath();
        g.moveTo(-34, 7);
        g.lineTo(-22, 7);
        g.quadraticCurveTo(-24, 17, -28, 24);
        g.quadraticCurveTo(-36, 24, -38, 17);
        g.closePath();
        g.fill();
      }
      const body = g.createLinearGradient(0, -12, 0, 12);
      body.addColorStop(0, t.bodyTop);
      body.addColorStop(0.48, t.bodyMid);
      body.addColorStop(1, t.bodyLow);
      g.fillStyle = body;
      g.beginPath();
      g.roundRect(-36, -11, 58, 22, 6);
      g.fill();
      if (id === 'brass-walnut') {
        g.fillStyle = t.grip;
        g.beginPath();
        g.roundRect(-36, -11, 15, 22, [6, 0, 0, 6]);
        g.fill();
        g.strokeStyle = S.rgba(t.gripGrain, 0.55);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(-34, -4);
        g.lineTo(-23, -5);
        g.moveTo(-34, 4);
        g.lineTo(-23, 5);
        g.stroke();
      }
      // Flared nozzle cone.
      const nozzle = g.createLinearGradient(0, -15, 0, 15);
      nozzle.addColorStop(0, t.nozzleTop);
      nozzle.addColorStop(0.5, t.bodyMid);
      nozzle.addColorStop(1, t.nozzleLow);
      g.fillStyle = nozzle;
      g.beginPath();
      g.moveTo(20, -10);
      g.lineTo(42, -16);
      g.lineTo(42, 16);
      g.lineTo(20, 10);
      g.closePath();
      g.fill();
      if (id === 'enamel-teal') {
        g.fillStyle = S.rgba(P.bone, 0.5);
        g.beginPath();
        g.roundRect(-31, -9, 48, 3.4, 1.7);
        g.fill();
        g.strokeStyle = t.trim;
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(40.5, -15);
        g.lineTo(40.5, 15);
        g.stroke();
      } else if (id === 'brass-walnut') {
        g.fillStyle = S.rgba(P.dawn, 0.46);
        g.fillRect(-18, -8.8, 34, 2.8);
      } else if (id === 'night-black') {
        g.strokeStyle = S.rgba(t.trim, 0.9);
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(-32, -10.5);
        g.lineTo(20, -10.5);
        g.lineTo(41, -15.5);
        g.stroke();
        g.strokeStyle = S.rgba(t.trim, 0.5);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(-32, 10.5);
        g.lineTo(20, 10.5);
        g.lineTo(41, 15.5);
        g.stroke();
      }
      // Bore.
      g.fillStyle = t.bore;
      g.beginPath();
      g.ellipse(42, 0, 3.2, 14.5, 0, 0, Math.PI * 2);
      g.fill();
      if (id === 'night-black') {
        g.strokeStyle = S.rgba(t.trim, 0.82);
        g.lineWidth = 1.2;
        g.stroke();
      }
      // Clamping bands.
      for (const bx of [-22, 14]) {
        g.fillStyle = t.band;
        g.fillRect(bx, -11.5, 5, 23);
        g.fillStyle = S.rgba(t.trim, 0.55);
        g.fillRect(bx, -11.5, 5, 3.8);
        g.strokeStyle = S.rgba(t.bandEdge, 0.65);
        g.lineWidth = 0.9;
        g.strokeRect(bx, -11.5, 5, 23);
      }
      // Glowing amber charge gauge window.
      g.fillStyle = S.rgba(P.soot, 0.58);
      g.beginPath();
      g.roundRect(-12, -5.5, 22, 8.5, 3.5);
      g.fill();
      g.fillStyle = P.amber;
      g.beginPath();
      g.roundRect(-10.5, -4, 19, 5.5, 2.8);
      g.fill();
    }

    // Front tip of the left pegboard hook overlapping the barrel slightly so it sits *in* the hook.
    g.restore();
    g.strokeStyle = S.mixHex(P.brass, P.oak, 0.35);
    g.lineWidth = 2.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(lx - 18, 36);
    g.quadraticCurveTo(lx - 18, 43, lx - 14, 41);
    g.moveTo(lx + 18, 36);
    g.quadraticCurveTo(lx + 18, 43, lx + 14, 41);
    g.stroke();
    g.restore();
  }

  // Paint an outfit hanging on a carved wooden coat hanger with its key prop.
  function drawOutfit(canvas, charId, outfitId) {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);

    g.save();
    g.scale(2, 2); // 136 × 96 logical space on 272 × 192 backing canvas
    const cx = canvas.width / 4;

    // Brass wire hook over the wardrobe rail + carved oak wooden hanger.
    g.strokeStyle = S.mixHex(P.brass, P.oak, 0.35);
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(cx, 8.5, 5.5, Math.PI * 0.95, Math.PI * 2.25);
    g.lineTo(cx, 18);
    g.stroke();

    const woodG = g.createLinearGradient(cx - 34, 18, cx + 34, 28);
    woodG.addColorStop(0, P.walnut);
    woodG.addColorStop(0.5, P.oak);
    woodG.addColorStop(1, P.walnut);
    g.strokeStyle = woodG;
    g.lineWidth = 4.6;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(cx - 34, 29);
    g.quadraticCurveTo(cx, 16, cx + 34, 29);
    g.stroke();
    g.strokeStyle = S.rgba(P.linen, 0.28);
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(cx - 30, 27);
    g.quadraticCurveTo(cx, 15.5, cx + 30, 27);
    g.stroke();

    // Soft cast shadow behind the hanging garment.
    S.paint.softShadow(g, cx + 2, 62, 34, 24, 0.34, P.soot);

    if (charId === 'kid' && outfitId === 'rain-day') {
      // Yellow oilskin raincoat on hanger + small yellow wellies perched at bottom-right.
      const col = S.mixHex(P.amber, P.oak, 0.18);
      const hi = S.mixHex(P.amber, P.dawn, 0.48);
      const sh = S.mixHex(P.amber, P.walnut, 0.38);
      const grad = g.createLinearGradient(cx - 30, 26, cx + 30, 82);
      grad.addColorStop(0, hi);
      grad.addColorStop(0.5, col);
      grad.addColorStop(1, sh);
      g.fillStyle = grad;
      // Sleeves + A-line macintosh body.
      g.beginPath();
      g.moveTo(cx - 24, 26);
      g.quadraticCurveTo(cx, 20, cx + 24, 26);
      g.lineTo(cx + 37, 56);
      g.lineTo(cx + 27, 60);
      g.lineTo(cx + 21, 44);
      g.lineTo(cx + 26, 82);
      g.quadraticCurveTo(cx, 86, cx - 26, 82);
      g.lineTo(cx - 21, 44);
      g.lineTo(cx - 27, 60);
      g.lineTo(cx - 37, 56);
      g.closePath();
      g.fill();
      g.strokeStyle = S.rgba(P.walnut, 0.55);
      g.lineWidth = 1.2;
      g.stroke();
      // Storm yoke + walnut toggles.
      g.strokeStyle = S.rgba(P.walnut, 0.5);
      g.beginPath();
      g.moveTo(cx - 21, 40);
      g.quadraticCurveTo(cx, 45, cx + 21, 40);
      g.moveTo(cx, 25);
      g.lineTo(cx, 83);
      g.stroke();
      g.fillStyle = P.walnut;
      for (const ty of [46, 57, 68]) {
        g.beginPath();
        g.roundRect(cx - 5, ty, 10, 3.4, 1.5);
        g.fill();
      }
      // Pair of yellow rubber wellies tucked neatly beside the coat hem.
      for (const [wx, wy] of [[cx + 24, 67], [cx + 35, 69]]) {
        g.fillStyle = S.mixHex(P.amber, P.dawn, 0.25);
        g.beginPath();
        g.roundRect(wx - 4, wy, 8, 15, 2);
        g.fill();
        g.beginPath();
        g.roundRect(wx - 4, wy + 11, 12, 5, 2.2);
        g.fill();
        g.fillStyle = P.bone;
        g.fillRect(wx - 4.5, wy - 1, 9, 2.4);
        g.fillStyle = P.umber;
        g.fillRect(wx - 4, wy + 14.5, 12, 2);
      }
    } else if (charId === 'kid' && outfitId === 'scout') {
      // Green scout shirt with rust neckerchief & diagonal merit-badge sash.
      const col = S.mixHex(P.moss, P.goo, 0.24);
      const hi = S.mixHex(col, P.linen, 0.3);
      const sh = S.mixHex(col, P.umber, 0.44);
      const grad = g.createLinearGradient(cx - 26, 24, cx + 26, 78);
      grad.addColorStop(0, hi);
      grad.addColorStop(0.55, col);
      grad.addColorStop(1, sh);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(cx - 24, 26);
      g.quadraticCurveTo(cx, 21, cx + 24, 26);
      g.lineTo(cx + 34, 46);
      g.lineTo(cx + 24, 51);
      g.lineTo(cx + 20, 42);
      g.lineTo(cx + 21, 80);
      g.lineTo(cx - 21, 80);
      g.lineTo(cx - 20, 42);
      g.lineTo(cx - 24, 51);
      g.lineTo(cx - 34, 46);
      g.closePath();
      g.fill();
      g.strokeStyle = S.rgba(P.soot, 0.45);
      g.lineWidth = 1.2;
      g.stroke();
      // Twin chest pockets.
      g.fillStyle = S.rgba(sh, 0.55);
      g.fillRect(cx - 16, 44, 11, 11);
      g.fillRect(cx + 5, 44, 11, 11);
      // Cream merit-badge sash with 4 stitched badges.
      g.strokeStyle = S.mixHex(P.linen, P.oak, 0.22);
      g.lineWidth = 8.5;
      g.beginPath();
      g.moveTo(cx - 14, 26);
      g.lineTo(cx + 16, 79);
      g.stroke();
      for (const [bx, by, bc] of [[-9, 36, P.amber], [-2, 48, P.moon], [5, 60, P.rust], [12, 72, P.goo]]) {
        g.fillStyle = bc;
        g.strokeStyle = P.walnut;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(cx + bx, by, 3.6, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      // Rust neckerchief + brass woggle.
      g.fillStyle = S.mixHex(P.rust, P.amber, 0.34);
      g.beginPath();
      g.moveTo(cx - 12, 24);
      g.lineTo(cx + 12, 24);
      g.lineTo(cx + 1, 39);
      g.closePath();
      g.fill();
      g.fillStyle = P.brass;
      g.fillRect(cx - 3, 30, 6, 3.5);
    } else if (charId === 'heir' && outfitId === 'garden') {
      // Cream linen blouse + moss-green canvas gardening apron + woven straw hat on shoulder.
      g.fillStyle = P.linen;
      g.beginPath();
      g.moveTo(cx - 22, 27);
      g.lineTo(cx + 22, 27);
      g.lineTo(cx + 31, 47);
      g.lineTo(cx + 22, 51);
      g.lineTo(cx + 18, 42);
      g.lineTo(cx + 18, 72);
      g.lineTo(cx - 18, 72);
      g.lineTo(cx - 18, 42);
      g.lineTo(cx - 22, 51);
      g.lineTo(cx - 31, 47);
      g.closePath();
      g.fill();
      // Moss-green gardening apron over the front.
      const apG = g.createLinearGradient(cx - 22, 30, cx + 22, 84);
      apG.addColorStop(0, S.mixHex(P.moss, P.linen, 0.25));
      apG.addColorStop(0.55, P.moss);
      apG.addColorStop(1, S.mixHex(P.moss, P.umber, 0.45));
      g.fillStyle = apG;
      g.beginPath();
      g.moveTo(cx - 12, 31);
      g.lineTo(cx + 12, 31);
      g.lineTo(cx + 15, 50);
      g.lineTo(cx + 24, 83);
      g.quadraticCurveTo(cx, 86, cx - 24, 83);
      g.lineTo(cx - 15, 50);
      g.closePath();
      g.fill();
      g.strokeStyle = S.rgba(P.soot, 0.45);
      g.lineWidth = 1.1;
      g.stroke();
      // Front apron pocket with wooden trowel handle & seed packet.
      g.fillStyle = P.oak;
      g.fillRect(cx + 4, 57, 3.5, 9);
      g.fillStyle = P.bone;
      g.fillRect(cx - 8, 58, 9, 8);
      g.fillStyle = S.mixHex(P.moss, P.umber, 0.35);
      g.beginPath();
      g.roundRect(cx - 12, 63, 24, 13, 2.5);
      g.fill();
      // Woven straw sun hat perched jauntily over the top-right shoulder of the hanger.
      g.save();
      g.translate(cx + 25, 25);
      g.rotate(0.32);
      g.fillStyle = S.mixHex(P.linen, P.amber, 0.32);
      g.strokeStyle = S.rgba(P.walnut, 0.55);
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(0, 4, 21, 6.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(0, 2, 10.5, Math.PI, 0);
      g.closePath();
      g.fill();
      g.fillStyle = P.moss;
      g.fillRect(-10.5, 0, 21, 3.2);
      g.restore();
    } else if (charId === 'heir' && outfitId === 'sunday') {
      // Dusty navy knitted cardigan over warm cream blouse + luminous glass-bead necklace.
      const navy = S.mixHex(S.mixHex(P.gear, P.moon, 0.36), P.umber, 0.22);
      const hi = S.mixHex(navy, P.moon, 0.34);
      const sh = S.mixHex(navy, P.soot, 0.42);
      // Warm cream blouse underneath.
      g.fillStyle = P.bone;
      g.fillRect(cx - 10, 24, 20, 56);
      // Navy cardigan body & sleeves.
      const cardG = g.createLinearGradient(cx - 28, 26, cx + 28, 82);
      cardG.addColorStop(0, hi);
      cardG.addColorStop(0.55, navy);
      cardG.addColorStop(1, sh);
      g.fillStyle = cardG;
      g.beginPath();
      g.moveTo(cx - 24, 26);
      g.lineTo(cx - 8, 24);
      g.lineTo(cx - 7, 81);
      g.lineTo(cx - 23, 81);
      g.lineTo(cx - 21, 45);
      g.lineTo(cx - 27, 57);
      g.lineTo(cx - 35, 53);
      g.closePath();
      g.moveTo(cx + 24, 26);
      g.lineTo(cx + 8, 24);
      g.lineTo(cx + 7, 81);
      g.lineTo(cx + 23, 81);
      g.lineTo(cx + 21, 45);
      g.lineTo(cx + 27, 57);
      g.lineTo(cx + 35, 53);
      g.closePath();
      g.fill();
      // Pearl cardigan buttons.
      g.fillStyle = P.bone;
      for (const by of [44, 55, 66, 75]) {
        g.beginPath();
        g.arc(cx - 11, by, 1.8, 0, Math.PI * 2);
        g.fill();
      }
      // Glass-bead necklace draped around the neckline.
      const beads = [[-9, 27], [-6, 31.5], [-2, 34], [2, 34], [6, 31.5], [9, 27]];
      for (let i = 0; i < beads.length; i++) {
        const [bx, by] = beads[i];
        g.fillStyle = i % 2 === 0 ? S.mixHex(P.sky, P.bone, 0.6) : S.mixHex(P.dawn, P.bone, 0.65);
        g.strokeStyle = S.rgba(P.gear, 0.5);
        g.lineWidth = 0.7;
        g.beginPath();
        g.arc(cx + bx, by, 2.7, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = P.bone;
        g.beginPath();
        g.arc(cx + bx - 0.8, by - 0.9, 0.9, 0, Math.PI * 2);
        g.fill();
      }
    } else if (charId === 'hunter' && outfitId === 'night-shift') {
      // Belted warm storm-grey trench coat + flat cap with mounted brass torch.
      const col = S.mixHex(P.taupe, P.linen, 0.24);
      const hi = S.mixHex(P.linen, P.bone, 0.3);
      const sh = S.mixHex(P.taupe, P.umber, 0.42);
      const grad = g.createLinearGradient(cx - 28, 25, cx + 28, 86);
      grad.addColorStop(0, hi);
      grad.addColorStop(0.5, col);
      grad.addColorStop(1, sh);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(cx - 23, 26);
      g.quadraticCurveTo(cx, 20, cx + 23, 26);
      g.lineTo(cx + 35, 58);
      g.lineTo(cx + 26, 61);
      g.lineTo(cx + 20, 44);
      g.lineTo(cx + 26, 86);
      g.lineTo(cx + 3, 86);
      g.lineTo(cx, 66);
      g.lineTo(cx - 3, 86);
      g.lineTo(cx - 26, 86);
      g.lineTo(cx - 20, 44);
      g.lineTo(cx - 26, 61);
      g.lineTo(cx - 35, 58);
      g.closePath();
      g.fill();
      g.strokeStyle = S.rgba(P.soot, 0.45);
      g.lineWidth = 1.1;
      g.stroke();
      // Storm gun-flap, trench waist belt & brass buckle.
      g.fillStyle = hi;
      g.beginPath();
      g.moveTo(cx + 2, 28);
      g.lineTo(cx + 17, 30);
      g.lineTo(cx + 15, 44);
      g.lineTo(cx + 2, 41);
      g.closePath();
      g.fill();
      g.fillStyle = sh;
      g.fillRect(cx - 22, 53, 44, 5.5);
      g.fillStyle = P.brass;
      g.fillRect(cx - 3, 52, 7, 7.5);
      // Grey flat cap with side-mounted brass torch perched on hanger shoulder.
      g.save();
      g.translate(cx - 22, 22);
      g.rotate(-0.24);
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(0, 0, 14, 6.5, 0, Math.PI, 0);
      g.lineTo(18, 2);
      g.lineTo(-14, 2);
      g.closePath();
      g.fill();
      // Little cap torch + glowing lens.
      g.fillStyle = P.gear;
      g.fillRect(-2, -6, 11, 4.5);
      g.fillStyle = P.brass;
      g.fillRect(9, -7, 4, 6.5);
      g.fillStyle = P.dawn;
      g.beginPath();
      g.arc(13.5, -3.8, 2.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
    } else {
      // Ghost Hunter · Paranormal Pro: dusty plum-purple coat, brass epaulettes & twin-antenna reader.
      const col = S.mixHex(P.plum, P.spiderSheen, 0.54);
      const hi = S.mixHex(P.spiderSheen, P.linen, 0.28);
      const sh = S.mixHex(P.plum, P.soot, 0.5);
      const grad = g.createLinearGradient(cx - 28, 25, cx + 28, 86);
      grad.addColorStop(0, hi);
      grad.addColorStop(0.5, col);
      grad.addColorStop(1, sh);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(cx - 23, 26);
      g.quadraticCurveTo(cx, 20, cx + 23, 26);
      g.lineTo(cx + 35, 58);
      g.lineTo(cx + 26, 61);
      g.lineTo(cx + 20, 44);
      g.lineTo(cx + 26, 86);
      g.lineTo(cx + 3, 86);
      g.lineTo(cx, 66);
      g.lineTo(cx - 3, 86);
      g.lineTo(cx - 26, 86);
      g.lineTo(cx - 20, 44);
      g.lineTo(cx - 26, 61);
      g.lineTo(cx - 35, 58);
      g.closePath();
      g.fill();
      g.strokeStyle = S.rgba(P.soot, 0.5);
      g.lineWidth = 1.1;
      g.stroke();
      // Brass shoulder epaulettes, amber scarf wrap & double-breasted brass buttons.
      g.fillStyle = P.brass;
      g.fillRect(cx - 22, 24, 11, 3.5);
      g.fillRect(cx + 11, 24, 11, 3.5);
      g.fillStyle = S.mixHex(P.amber, P.rust, 0.32);
      g.beginPath();
      g.ellipse(cx, 27, 13, 5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = P.brass;
      for (const by of [42, 52, 62]) {
        g.beginPath();
        g.arc(cx - 5, by, 1.8, 0, Math.PI * 2);
        g.arc(cx + 5, by, 1.8, 0, Math.PI * 2);
        g.fill();
      }
      // Twin-antenna EMF reader tucked beside the right pocket.
      g.strokeStyle = P.brass;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(cx + 22, 62);
      g.lineTo(cx + 15, 44);
      g.moveTo(cx + 27, 62);
      g.lineTo(cx + 35, 44);
      g.stroke();
      g.fillStyle = P.dawn;
      g.beginPath();
      g.arc(cx + 15, 44, 1.9, 0, Math.PI * 2);
      g.arc(cx + 35, 44, 1.9, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = P.gear;
      g.beginPath();
      g.roundRect(cx + 17, 60, 14, 17, 2.5);
      g.fill();
      g.fillStyle = P.bone;
      g.fillRect(cx + 19, 62, 10, 6);
      g.fillStyle = P.goo;
      g.beginPath();
      g.arc(cx + 24, 72, 2, 0, Math.PI * 2);
      g.fill();
    }

    g.restore();
  }

  // Paint an upgrade as brass mechanical parts inside a labelled vintage tin.
  function drawUpgrade(canvas, id, level = 0) {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);

    g.save();
    g.scale(2, 2); // 156 × 92 logical coordinates on 312 × 184 backing canvas
    const cx = canvas.width / 4;
    const cy = canvas.height / 4 + 6;

    // Contact shadow on the oak workbench.
    S.paint.softShadow(g, cx + 2, cy + 29, 54, 9, 0.5, P.soot);

    // Open hinged tin lid angled up behind the tin.
    const lidG = g.createLinearGradient(cx - 42, cy - 36, cx + 42, cy - 10);
    lidG.addColorStop(0, S.mixHex(P.brass, P.walnut, 0.35));
    lidG.addColorStop(0.5, S.mixHex(P.brass, P.oak, 0.2));
    lidG.addColorStop(1, P.walnut);
    g.fillStyle = lidG;
    g.beginPath();
    g.moveTo(cx - 42, cy - 12);
    g.lineTo(cx - 34, cy - 36);
    g.lineTo(cx + 36, cy - 36);
    g.lineTo(cx + 42, cy - 12);
    g.closePath();
    g.fill();
    g.strokeStyle = S.rgba(P.soot, 0.65);
    g.lineWidth = 1.4;
    g.stroke();
    // Lid underside dark recess.
    g.fillStyle = S.mixHex(P.umber, P.walnut, 0.45);
    g.beginPath();
    g.moveTo(cx - 37, cy - 13);
    g.lineTo(cx - 31, cy - 32);
    g.lineTo(cx + 33, cy - 32);
    g.lineTo(cx + 37, cy - 13);
    g.closePath();
    g.fill();

    // Dark velvet/oiled interior of the open tin where brass parts nestle.
    g.fillStyle = P.soot;
    g.beginPath();
    g.roundRect(cx - 40, cy - 14, 80, 14, 3);
    g.fill();

    // Painted brass parts poking out of the open tin, unique per upgrade.
    if (id === 'pump') {
      // Brass cogwheel, coiled copper pump spring & valve nut.
      g.save();
      g.translate(cx - 17, cy - 15);
      g.fillStyle = P.brass;
      g.strokeStyle = P.walnut;
      g.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        g.fillRect(Math.cos(a) * 11 - 2.2, Math.sin(a) * 11 - 2.2, 4.4, 4.4);
      }
      g.beginPath();
      g.arc(0, 0, 10, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = P.umber;
      g.beginPath();
      g.arc(0, 0, 3.6, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Coiled brass spring + piston stem.
      g.strokeStyle = S.mixHex(P.brass, P.dawn, 0.35);
      g.lineWidth = 2.4;
      for (let sy = 0; sy < 4; sy++) {
        g.beginPath();
        g.ellipse(cx + 12, cy - 10 - sy * 4.2, 10, 2.8, -0.1, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = P.rust;
      g.beginPath();
      g.roundRect(cx + 26, cy - 22, 8, 16, 2);
      g.fill();
    } else if (id === 'tank') {
      // Miniature brass pressure gauge dial + copper regulator wheel.
      g.fillStyle = P.brass;
      g.strokeStyle = P.walnut;
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(cx - 12, cy - 18, 13, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = P.bone;
      g.beginPath();
      g.arc(cx - 12, cy - 18, 9.5, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = P.rust;
      g.lineWidth = 2.2;
      g.beginPath();
      g.arc(cx - 12, cy - 18, 7, -0.9, 0.2);
      g.stroke();
      g.strokeStyle = P.soot;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(cx - 12, cy - 18);
      g.lineTo(cx - 6, cy - 23);
      g.stroke();
      // Copper regulator valve wheel beside it.
      g.strokeStyle = S.mixHex(P.rust, P.brass, 0.45);
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(cx + 18, cy - 15, 13, 7, -0.25, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = P.brass;
      g.beginPath();
      g.arc(cx + 18, cy - 15, 3.8, 0, Math.PI * 2);
      g.fill();
    } else {
      // Steady hands: brass caliper jaws + knurled brass counterweight cylinders.
      g.strokeStyle = S.mixHex(P.brass, P.dawn, 0.35);
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx - 24, cy - 8);
      g.quadraticCurveTo(cx - 24, cy - 26, cx - 10, cy - 28);
      g.quadraticCurveTo(cx + 4, cy - 26, cx + 4, cy - 8);
      g.stroke();
      g.fillStyle = P.brass;
      g.beginPath();
      g.arc(cx - 10, cy - 28, 3.6, 0, Math.PI * 2);
      g.fill();
      // Two knurled brass stabilizer weights.
      for (const wx of [cx + 10, cx + 23]) {
        const wg = g.createLinearGradient(wx, 0, wx + 10, 0);
        wg.addColorStop(0, P.walnut);
        wg.addColorStop(0.45, S.mixHex(P.brass, P.dawn, 0.32));
        wg.addColorStop(1, P.oak);
        g.fillStyle = wg;
        g.beginPath();
        g.roundRect(wx, cy - 24, 10, 18, 2.5);
        g.fill();
        g.strokeStyle = S.rgba(P.soot, 0.35);
        g.lineWidth = 0.9;
        for (let ky = cy - 20; ky <= cy - 10; ky += 3) {
          g.beginPath();
          g.moveTo(wx + 1, ky);
          g.lineTo(wx + 9, ky);
          g.stroke();
        }
      }
    }

    // Front brass/tinplate box body with rolled lip.
    const boxG = g.createLinearGradient(cx - 44, cy - 10, cx + 44, cy + 28);
    boxG.addColorStop(0, S.mixHex(P.brass, P.oak, 0.2));
    boxG.addColorStop(0.35, S.mixHex(P.brass, P.dawn, 0.22));
    boxG.addColorStop(0.75, S.mixHex(P.oak, P.brass, 0.45));
    boxG.addColorStop(1, P.walnut);
    g.fillStyle = boxG;
    g.beginPath();
    g.roundRect(cx - 44, cy - 10, 88, 38, 4);
    g.fill();
    g.strokeStyle = S.rgba(P.soot, 0.65);
    g.lineWidth = 1.4;
    g.stroke();

    // Rolled tin rim along top edge of front wall.
    g.fillStyle = S.mixHex(P.brass, P.dawn, 0.42);
    g.beginPath();
    g.roundRect(cx - 46, cy - 12, 92, 5.5, 2.5);
    g.fill();
    g.strokeStyle = S.rgba(P.walnut, 0.7);
    g.lineWidth = 1;
    g.stroke();

    // Aged cream paper tin label pasted on the front.
    g.fillStyle = P.bone;
    g.beginPath();
    g.roundRect(cx - 34, cy - 3, 68, 25, 2);
    g.fill();
    g.strokeStyle = S.rgba(P.rust, 0.72);
    g.lineWidth = 1.1;
    g.strokeRect(cx - 31.5, cy - 0.5, 63, 20);

    // Label title in typewriter ink.
    const labelText = id === 'pump' ? 'PUMP PARTS' : id === 'tank' ? 'TANK GAUGE' : 'GRIP WEIGHTS';
    g.fillStyle = P.umber;
    g.font = '700 8.5px "Special Elite", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(labelText, cx, cy + 6.5);

    // Three riveted brass level pips along the bottom of the tin label.
    for (let i = 0; i < 3; i++) {
      const px = cx - 12 + i * 12;
      const py = cy + 15.2;
      const filled = i < level;
      g.fillStyle = filled ? P.amber : S.rgba(P.walnut, 0.25);
      g.strokeStyle = P.walnut;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(px, py, 2.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    g.restore();
  }

  // Paint the full Workshop pegboard wall, hanging lamp and oak workbench once.
  function drawBoard(canvas) {
    const w = 1560;
    const h = 920;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (!cachedBoard) {
      cachedBoard = S.makeCanvas(w, h);
      const g = cachedBoard.getContext('2d');

      // 1. Heavy walnut workshop frame around the perimeter.
      S.paint.paintShape(g, S.paint.rectPoints(0, 0, w, h), {
        color: P.walnut,
        lightDir: { x: 0, y: -1 },
        light: 0.16,
        shadow: 0.42,
        strokes: 10,
        strokeAngle: 0,
        wobble: 0.8,
        seed: 2401,
        rim: 0.14,
        innerShadow: 0.5,
      });

      // 2. Perforated warm-oak/umber pegboard panel inset inside the frame.
      const pad = 26;
      const benchY = h - 226; // oak workbench countertop starts right where the upgrade tins rest
      S.paint.paintShape(g, S.paint.rectPoints(pad, pad, w - pad * 2, benchY - pad), {
        color: S.mixHex(P.oak, P.walnut, 0.58),
        lightDir: { x: 0, y: -1 },
        light: 0.2,
        shadow: 0.42,
        strokes: 14,
        strokeAngle: Math.PI / 2,
        wobble: 1.0,
        seed: 2402,
        rim: 0.12,
        innerShadow: 0.55,
      });

      // Subtle workshop grease/age stains on the pegboard corners.
      S.paint.stain(g, 190, 180, 95, P.umber, 2403, 0.16);
      S.paint.stain(g, w - 210, 420, 110, P.umber, 2404, 0.18);

      // Pegboard drilled hole grid with tiny bevel highlights.
      for (let y = pad + 24; y < benchY - 14; y += 28) {
        for (let x = pad + 26; x < w - pad - 18; x += 28) {
          g.fillStyle = S.rgba(P.soot, 0.62);
          g.beginPath();
          g.arc(x, y, 2.7, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = S.rgba(P.linen, 0.14);
          g.beginPath();
          g.arc(x, y + 1.4, 2.1, 0.2, Math.PI - 0.2);
          g.fill();
        }
      }

      // 3. Turned brass garment rail aligned directly through Shelf 2's hanger hooks.
      const railY = 398;
      g.fillStyle = S.rgba(P.soot, 0.48);
      g.fillRect(pad + 34, railY + 7, w - (pad + 34) * 2, 10);
      const railG = g.createLinearGradient(0, railY - 5, 0, railY + 7);
      railG.addColorStop(0, S.mixHex(P.brass, P.dawn, 0.48));
      railG.addColorStop(0.5, P.brass);
      railG.addColorStop(1, S.mixHex(P.walnut, P.soot, 0.42));
      g.fillStyle = railG;
      g.beginPath();
      g.roundRect(pad + 32, railY - 4, w - (pad + 32) * 2, 9, 4.5);
      g.fill();
      // Wall mounting flanges on both ends of the garment rail.
      for (const bx of [pad + 34, w - pad - 50]) {
        g.fillStyle = P.walnut;
        g.beginPath();
        g.roundRect(bx, railY - 14, 18, 29, 4);
        g.fill();
        g.fillStyle = P.brass;
        g.beginPath();
        g.arc(bx + 9, railY - 8, 2.6, 0, Math.PI * 2);
        g.arc(bx + 9, railY + 9, 2.6, 0, Math.PI * 2);
        g.fill();
      }

      // 4. Sturdy oak & walnut workbench along the bottom (upgrade tins sit right on the top plank).
      const lipY = benchY + 112;
      // Wide perspective oak tabletop plank surface where the labelled brass tins stand.
      S.paint.paintShape(g, [
        [pad + 4, benchY],
        [w - pad - 4, benchY],
        [w - pad + 8, lipY],
        [pad - 8, lipY],
      ], {
        color: S.mixHex(P.oak, P.walnut, 0.22),
        lightDir: { x: 0, y: -1 },
        light: 0.26,
        shadow: 0.28,
        strokes: 16,
        strokeAngle: 0,
        wobble: 0.7,
        seed: 2405,
        rim: 0.22,
        rimColor: P.dawn,
        innerShadow: 0.22,
      });
      // Subtle horizontal oak plank join lines across the bench top.
      g.strokeStyle = S.rgba(P.walnut, 0.55);
      g.lineWidth = 1.6;
      for (const py of [benchY + 38, benchY + 76]) {
        g.beginPath();
        g.moveTo(pad, py);
        g.lineTo(w - pad, py);
        g.stroke();
      }
      // Thick bevelled front oak bullnose edge.
      S.paint.paintShape(g, S.paint.rectPoints(pad - 8, lipY, w - (pad - 8) * 2, 22), {
        color: P.oak,
        lightDir: { x: 0, y: -1 },
        light: 0.3,
        shadow: 0.38,
        strokes: 12,
        strokeAngle: 0,
        wobble: 0.6,
        seed: 2407,
        rim: 0.35,
        rimColor: P.dawn,
        innerShadow: 0.25,
      });
      // Dark walnut front bench apron beneath the overhang.
      S.paint.paintShape(g, S.paint.rectPoints(pad, lipY + 21, w - pad * 2, h - lipY - 21 - pad), {
        color: S.mixHex(P.walnut, P.umber, 0.42),
        lightDir: { x: 0, y: -1 },
        light: 0.12,
        shadow: 0.44,
        strokes: 12,
        strokeAngle: 0,
        wobble: 0.7,
        seed: 2406,
        rim: 0.06,
        innerShadow: 0.48,
      });
      // Deep overhang cast shadow directly under the oak lip.
      const lipShadow = g.createLinearGradient(0, lipY + 21, 0, lipY + 42);
      lipShadow.addColorStop(0, S.rgba(P.soot, 0.76));
      lipShadow.addColorStop(1, S.rgba(P.soot, 0));
      g.fillStyle = lipShadow;
      g.fillRect(pad, lipY + 21, w - pad * 2, 21);

      // Subtle brass drawer pulls on left & right of the workbench apron.
      for (const dx of [195, w - 195]) {
        g.strokeStyle = S.rgba(P.soot, 0.5);
        g.lineWidth = 2;
        g.strokeRect(dx - 92, lipY + 28, 184, 42);
        g.fillStyle = P.brass;
        g.beginPath();
        g.roundRect(dx - 26, lipY + 44, 52, 9, 4.5);
        g.fill();
        g.fillStyle = S.rgba(P.soot, 0.55);
        g.beginPath();
        g.roundRect(dx - 18, lipY + 46.5, 36, 4.5, 2.2);
        g.fill();
      }

      // 5. Hanging vintage workshop lamp at top center + velvety amber pool of light.
      const lx = w / 2;
      // Soft feathered overhead lamp cone (painted once into cache, never per frame).
      g.save();
      g.globalCompositeOperation = 'screen';
      g.filter = 'blur(34px)';
      const cone = g.createRadialGradient(lx, 126, 20, lx, 470, 740);
      cone.addColorStop(0, S.rgba(P.dawn, 0.42));
      cone.addColorStop(0.28, S.rgba(P.amber, 0.24));
      cone.addColorStop(0.68, S.rgba(P.amber, 0.08));
      cone.addColorStop(1, S.rgba(P.amber, 0));
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(lx - 92, 98);
      g.lineTo(lx + 92, 98);
      g.lineTo(w - 50, h - 40);
      g.lineTo(50, h - 40);
      g.closePath();
      g.fill();
      g.filter = 'none';
      // Warm concentrated splash on the oak workbench top right beneath the lamp.
      const benchPool = g.createRadialGradient(lx, benchY + 52, 20, lx, benchY + 52, 460);
      benchPool.addColorStop(0, S.rgba(P.dawn, 0.22));
      benchPool.addColorStop(0.55, S.rgba(P.amber, 0.1));
      benchPool.addColorStop(1, S.rgba(P.amber, 0));
      g.fillStyle = benchPool;
      g.fillRect(pad, benchY, w - pad * 2, lipY - benchY);
      g.restore();

      // Braided cord, brass socket & wide dark-moss enamel workshop shade.
      g.strokeStyle = P.soot;
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(lx, 0);
      g.lineTo(lx, 46);
      g.stroke();
      g.fillStyle = P.brass;
      g.beginPath();
      g.roundRect(lx - 14, 40, 28, 18, 4);
      g.fill();
      // Shade dome (painterly moss-green industrial enamel with warm brass rim).
      const shadeG = g.createLinearGradient(lx - 96, 54, lx + 96, 104);
      shadeG.addColorStop(0, S.mixHex(P.moss, P.soot, 0.45));
      shadeG.addColorStop(0.42, S.mixHex(P.moss, P.linen, 0.16));
      shadeG.addColorStop(1, S.mixHex(P.moss, P.soot, 0.6));
      g.fillStyle = shadeG;
      g.beginPath();
      g.moveTo(lx - 20, 54);
      g.quadraticCurveTo(lx - 64, 62, lx - 96, 102);
      g.quadraticCurveTo(lx, 114, lx + 96, 102);
      g.quadraticCurveTo(lx + 64, 62, lx + 20, 54);
      g.closePath();
      g.fill();
      g.strokeStyle = S.rgba(P.soot, 0.65);
      g.lineWidth = 2;
      g.stroke();
      // Lit underside of shade & glowing amber tungsten bulb.
      const underG = g.createRadialGradient(lx, 102, 4, lx, 102, 86);
      underG.addColorStop(0, P.dawn);
      underG.addColorStop(0.55, P.amber);
      underG.addColorStop(1, S.mixHex(P.walnut, P.amber, 0.3));
      g.fillStyle = underG;
      g.beginPath();
      g.ellipse(lx, 102, 86, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#FFF4D6';
      g.beginPath();
      g.arc(lx, 104, 12, 0, Math.PI * 2);
      g.fill();

      // 6. Corner brass bolts on the wooden workshop frame.
      for (const [bx, by] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) {
        g.fillStyle = P.brass;
        g.beginPath();
        g.arc(bx, by, 5.5, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = P.walnut;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(bx - 3.5, by - 2);
        g.lineTo(bx + 3.5, by + 2);
        g.stroke();
      }

      // Soft warm vignette hugging the outer workshop corners.
      const vig = g.createRadialGradient(lx, h * 0.44, 340, lx, h * 0.5, 920);
      vig.addColorStop(0, 'rgba(22,18,15,0)');
      vig.addColorStop(1, 'rgba(22,18,15,0.44)');
      g.fillStyle = vig;
      g.fillRect(0, 0, w, h);
    }

    const g = canvas.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.drawImage(cachedBoard, 0, 0);
  }

  // Painted outfit lineup rendered using the real S.Hero rig (one outfit per hired character).
  function drawOutfitLineup(canvas) {
    const g = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    g.clearRect(0, 0, w, h);
    const lineup = [
      { id: 'kid', outfit: 'rain-day', label: 'The Curious Kid · Rain Day' },
      { id: 'heir', outfit: 'garden', label: 'The Heir · Garden' },
      { id: 'hunter', outfit: 'night-shift', label: 'The Ghost Hunter · Night Shift' },
    ];
    const slot = w / lineup.length;
    g.textAlign = 'center';
    lineup.forEach((ch, i) => {
      const cx = i * slot + slot / 2;
      if (S.Hero) {
        const fig = new S.Hero(cx, h - 42);
        fig.applyCharacter(ch.id, null, ch.outfit);
        fig.facing = 1;
        fig.aim = -0.35;
        fig.draw(g);
      }
      g.fillStyle = P.bone;
      g.font = '700 22px Caveat, cursive';
      g.fillText(ch.label, cx, h - 10);
    });
  }

  // ── Rendering ───────────────────────────────────────────────────────

  function tokensEl() {
    return card()?.querySelector('[data-workshop-tokens]');
  }
  function shelvesEl() {
    return card()?.querySelector('[data-workshop-shelves]');
  }
  function confirmEl() {
    return card()?.querySelector('[data-workshop-confirm]');
  }
  function confirmTextEl() {
    return card()?.querySelector('[data-workshop-confirm-text]');
  }

  function refreshTokens() {
    const val = String(tokens());
    const el = tokensEl();
    if (el) el.textContent = val;
    const mapVal = document.querySelector('[data-map-tokens-value]');
    if (mapVal) mapVal.textContent = val;
  }

  function render() {
    refreshTokens();
    const root = shelvesEl();
    if (!root) return;
    root.innerHTML = '';

    // Shelf 1: weapon finishes hanging on pegboard hooks.
    root.appendChild(shelf('Weapon finishes', 'finishes', WEAPONS.flatMap((wid) =>
      FINISHES.map((f) => {
        const owned = progress().finishOf(wid) === f.id;
        return item({
          buy: `finish:${wid}:${f.id}`,
          name: f.label,
          sub: WEAPON_LABEL[wid],
          price: f.price,
          owned,
          canvas: cachedItemCanvas(`finish:${wid}:${f.id}`, 240, 168, (c) => drawFinish(c, f.id, wid)),
        });
      })
    )));

    // Shelf 2: outfits on wooden hangers along the brass rail.
    root.appendChild(shelf('Outfits · Free Play', 'outfits', Object.entries(OUTFITS).flatMap(([cid, list]) =>
      list.map((o) => {
        const owned = progress().ownsOutfit(cid, o.id);
        const wearing = progress().outfitOf(cid) === o.id;
        return item({
          buy: `outfit:${cid}:${o.id}`,
          name: o.label,
          sub: OUTFIT_CHAR_LABEL[cid],
          price: o.price,
          owned,
          wearing,
          ownedLabel: wearing ? 'Wearing' : 'Wear',
          canvas: cachedItemCanvas(`outfit:${cid}:${o.id}`, 272, 192, (c) => drawOutfit(c, cid, o.id)),
        });
      })
    )));

    // Shelf 3: upgrades as brass parts in labelled tins on the oak workbench.
    root.appendChild(shelf('Upgrades · Free Play', 'upgrades', UPGRADES.map((u) => {
      const level = progress().upgradeLevel(u.id);
      const maxed = level >= 3;
      return item({
        buy: `upgrade:${u.id}`,
        name: u.label,
        sub: `${u.note} · level ${level} / 3`,
        price: maxed ? null : u.levels[level],
        owned: maxed,
        canvas: cachedItemCanvas(`upgrade:${u.id}:${level}`, 312, 184, (c) => drawUpgrade(c, u.id, level)),
        level,
      });
    })));
  }

  function shelf(title, kind, items) {
    const el = document.createElement('div');
    el.className = `workshop-shelf workshop-shelf--${kind}`;
    const h = document.createElement('h3');
    h.className = 'workshop-shelf__title';
    h.textContent = title;
    el.appendChild(h);
    const row = document.createElement('div');
    row.className = 'workshop-shelf__items';
    for (const it of items) row.appendChild(it);
    el.appendChild(row);
    return el;
  }

  function item({ buy, name, sub, price, owned, wearing, canvas, level, ownedLabel }) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'workshop-item' + (owned ? ' is-owned' : '') + (wearing ? ' is-wearing' : '');
    el.dataset.buy = buy;
    if (level != null) el.dataset.level = String(level);
    el.appendChild(canvas);
    const nameEl = document.createElement('span');
    nameEl.className = 'workshop-item__name';
    nameEl.textContent = name;
    el.appendChild(nameEl);
    const subEl = document.createElement('span');
    subEl.className = 'workshop-item__sub';
    subEl.textContent = sub;
    el.appendChild(subEl);
    const priceEl = document.createElement('span');
    const isPriced = !owned && price != null;
    priceEl.className = 'workshop-item__price'
      + (isPriced ? ' is-price' : '')
      + (wearing ? ' is-wearing' : owned ? ' is-owned' : '');
    priceEl.textContent = owned ? (ownedLabel || 'Owned') : (price == null ? 'Max' : String(price));
    el.appendChild(priceEl);
    return el;
  }

  function open() {
    pending = null;
    hideConfirm();
    const board = card()?.querySelector('[data-workshop-board]');
    if (board) drawBoard(board);
    render();
  }

  function hideConfirm() {
    const c = confirmEl();
    if (c) c.hidden = true;
  }

  function askToBuy() {
    if (!pending) return;
    const c = confirmEl();
    const t = confirmTextEl();
    if (t) t.textContent = `Buy ${pending.label} for ${pending.price}?`;
    if (c) c.hidden = false;
  }

  // Decide the price and state for a purchase; returns null if not buyable.
  function resolvePurchase(buy) {
    const [kind, a, b] = buy.split(':');
    if (kind === 'finish') {
      const wid = a;
      const fid = b;
      const def = FINISHES.find((f) => f.id === fid);
      if (!def || progress().finishOf(wid) === fid) return null;
      return { kind, key: wid, sub: fid, price: def.price, label: `${def.label} (${WEAPON_LABEL[wid]})` };
    }
    if (kind === 'outfit') {
      const cid = a;
      const oid = b;
      const list = OUTFITS[cid] || [];
      const def = list.find((o) => o.id === oid);
      if (!def) return null;
      if (progress().ownsOutfit(cid, oid)) return { kind: 'wear', key: cid, sub: oid };
      return { kind, key: cid, sub: oid, price: def.price, label: `${def.label} (${OUTFIT_CHAR_LABEL[cid]})` };
    }
    if (kind === 'upgrade') {
      const uid = a;
      const def = UPGRADES.find((u) => u.id === uid);
      if (!def) return null;
      const level = progress().upgradeLevel(uid);
      if (level >= 3) return null;
      return { kind, key: uid, price: def.levels[level], label: `${def.label} (level ${level + 1})` };
    }
    return null;
  }

  function doBuy() {
    if (!pending) return;
    const p = pending;
    pending = null;
    let ok = false;
    if (p.kind === 'finish') ok = progress().buyFinish(p.key, p.sub, p.price);
    else if (p.kind === 'outfit') ok = progress().buyOutfit(p.key, p.sub, p.price);
    else if (p.kind === 'upgrade') ok = progress().buyUpgrade(p.key);
    if (ok) {
      S.audio?.play?.('till');
      S.ledger?.refresh?.(); // "Polished" once any finish is bought
    }
    hideConfirm();
    render();
  }

  function resetUpgrades() {
    const refund = progress().resetUpgrades();
    if (refund > 0) S.audio?.play?.('till');
    render();
  }

  // A click on any [data-buy] asks once, then buys on confirm.
  function bind() {
    const c = card();
    if (!c || c.dataset.bound) return;
    c.dataset.bound = '1';
    c.addEventListener('click', (e) => {
      const item = e.target.closest('[data-buy]');
      if (item) {
        const p = resolvePurchase(item.dataset.buy);
        if (p && p.kind === 'wear') {
          // An owned outfit toggles: wear it, or back to the default.
          progress().wearOutfit(p.key, progress().outfitOf(p.key) === p.sub ? null : p.sub);
          render();
        } else if (p) {
          pending = p;
          askToBuy();
        }
        return;
      }
      const confirm = e.target.closest('[data-action="workshop-confirm"]');
      if (confirm) doBuy();
      else if (e.target.closest('[data-action="workshop-cancel"]')) {
        pending = null;
        hideConfirm();
      }
      else if (e.target.closest('[data-action="workshop-reset"]')) resetUpgrades();
    });
  }

  S.workshop = { open, render, refreshTokens, bind, drawOutfitLineup };
})();
