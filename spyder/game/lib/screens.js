/*
 * Spyder — the screens around the rooms.
 *
 * Title, how to play, settings, the house map, and the in-room cards
 * (pause, results, game over). All of them are paper laid over the canvas,
 * like the HUD: an old letter, a card with index tabs, a sheet of plans.
 * This file shows and hides them, keeps the settings form in step with the
 * saved settings, and paints the little pictures on them — with the game's
 * own hero and spider rig, so they are the same characters, not clip-art.
 *
 * It does not decide where the player goes next; it reports every button
 * press to `onAction(name, button)` and main.js routes.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  // Full screens hide the in-room HUD; the in-room cards only dim it.
  const SCREENS = ['title', 'howto', 'settings', 'map', 'scrapbook', 'workshop', 'ledger', 'highscores', 'daily'];

  S.createScreens = function createScreens({ hud, progress, audio, onAction, onSettingsChanged }) {
    const body = document.body;
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    let current = null;

    const scrapbookEl = $('[data-card="scrapbook"]');
    const scrapbook = scrapbookEl && S.createScrapbook
      ? S.createScrapbook(scrapbookEl, { progress, onClose: () => onAction('close-scrapbook') })
      : null;
    let scrapbookSwipeX = null;
    scrapbookEl?.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && !e.target.closest('button, a, input')) scrapbookSwipeX = e.clientX;
    });
    window.addEventListener('pointerup', (e) => {
      if (scrapbookSwipeX === null) return;
      const dx = e.clientX - scrapbookSwipeX;
      scrapbookSwipeX = null;
      if (Math.abs(dx) > 64 && current === 'scrapbook') scrapbook?.turnPage(dx < 0 ? 1 : -1);
    });
    window.addEventListener('pointercancel', () => { scrapbookSwipeX = null; });
    const gamepadToast = $('[data-gamepad-toast]');
    let gamepadToastTimer = 0;
    function showGamepadToast() {
      if (!gamepadToast) return;
      gamepadToast.hidden = false;
      clearTimeout(gamepadToastTimer);
      gamepadToastTimer = setTimeout(() => { gamepadToast.hidden = true; }, 2400);
    }

    // Every [data-action] button anywhere on the page reports here.
    document.addEventListener('click', (e) => {
      const button = e.target.closest('[data-action]');
      if (!button || button.disabled) return;
      onAction(button.dataset.action, button);
    });

    // D5: when storage is unavailable, say once (a paper slip on the title card)
    // that progress will not be kept. Hides after ~6 s or on any input.
    let storageSlipShown = false;
    function showStorageSlip() {
      if (storageSlipShown || progress.storageAvailable) return;
      const slip = $('[data-storage-slip]');
      if (!slip) return;
      storageSlipShown = true;
      slip.hidden = false;
      const hide = () => {
        slip.hidden = true;
        clearTimeout(timer);
        window.removeEventListener('keydown', hide, true);
        window.removeEventListener('pointerdown', hide, true);
      };
      const timer = setTimeout(hide, 6000);
      window.addEventListener('keydown', hide, true);
      window.addEventListener('pointerdown', hide, true);
    }

    function show(name) {
      current = name;
      body.classList.toggle('is-screen', SCREENS.includes(name));
      body.classList.toggle('is-title', name === 'title');
      if (name === 'title') {
        paintTitleExterior();
        orderTitleMenu();
        drawTitleWindows();
        drawTitleSilk();
        refreshTitle();
        showStorageSlip();
      }
      if (name === 'howto') paintSnapshots();
      if (name === 'settings') {
        paintPortraits();
        syncSettings();
      }
      if (name === 'scrapbook' && scrapbook) scrapbook.open();
      // Prompt 24: the Workshop, Ledger, High Scores and Daily board.
      if (name === 'workshop' && S.workshop) {
        S.workshop.bind();
        S.workshop.open();
      }
      if (name === 'ledger' && S.ledger?.open) S.ledger.open();
      if (name === 'highscores' && S.highscores?.open) S.highscores.open();
      if (name === 'daily' && S.daily?.open) S.daily.open();
      hud.showCard(name);
    }

    // ── Title: painted house exterior at dusk, dynamic window light, silk ──

    const title = $('[data-card="title"]');
    const titleAtticNoise = S.createNoise(1499);

    // Shared coordinates between the cached dusk exterior painting and the
    // dynamic window-light layer so panes, muntins and warm spill line up.
    const TITLE_HOUSE = {
      cx: 920,
      horizonY: 742,
      attic: { cx: 920, cy: 264, r: 42 },
      lantern: { x: 994, y: 604 },
      streetlamp: { x: 1500, y: 556 },
      transom: { x: 874, y: 582, w: 92, h: 22 },
      door: { x: 874, y: 608, w: 92, h: 134 },
      sideWindow: { x: 500, y: 552, w: 54, h: 90 },
      upperWindows: [
        { x: 648, y: 404, w: 86, h: 108 },
        { x: 886, y: 408, w: 68, h: 100 },
        { x: 1106, y: 404, w: 86, h: 108 },
      ],
      porchWindows: [
        { x: 644, y: 594, w: 92, h: 112 },
        { x: 1104, y: 594, w: 92, h: 112 },
      ],
      greenhouse: { x: 1254, y: 580, ridgeY: 532, w: 144, h: 166 },
    };

    function paintTitleExterior() {
      const canvas = $('[data-title-exterior]');
      if (!canvas || canvas.dataset.painted) return;
      const g = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const { paintShape, wobblyPath, rectPoints, roundedRectPoints, ellipsePoints, softShadow, stain, grainTile } = S.paint;
      const { cx, horizonY, attic, lantern, streetlamp, transom, door, sideWindow, upperWindows, porchWindows, greenhouse } = TITLE_HOUSE;

      const lightPool = (x, y, rx, ry, color, alpha) => {
        g.save();
        g.translate(x, y);
        g.scale(1, ry / rx);
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        grad.addColorStop(0, S.rgba(color, alpha));
        grad.addColorStop(0.5, S.rgba(color, alpha * 0.35));
        grad.addColorStop(1, S.rgba(color, 0));
        g.fillStyle = grad;
        g.beginPath();
        g.arc(0, 0, rx, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };

      // 1. Dusk sky: cool twilight indigo-slate above warming into plum and amber-rust at the horizon.
      const skyTop = S.mixHex(P.soot, P.moon, 0.24);
      const skyMidHi = S.mixHex(P.umber, P.moon, 0.38);
      const skyMidLo = S.mixHex(P.plum, P.moon, 0.3);
      const skyPlum = S.mixHex(P.plum, P.rust, 0.44);
      const skyRust = S.mixHex(P.rust, P.amber, 0.5);
      const skyHorizon = S.mixHex(P.amber, P.dawn, 0.36);

      const sky = g.createLinearGradient(0, 0, 0, horizonY + 12);
      sky.addColorStop(0, skyTop);
      sky.addColorStop(0.32, skyMidHi);
      sky.addColorStop(0.58, skyMidLo);
      sky.addColorStop(0.78, skyPlum);
      sky.addColorStop(0.91, skyRust);
      sky.addColorStop(1, skyHorizon);
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);

      // Painterly dusk clouds, twilight stars & atmospheric brush sweeps across the 2400 px sky.
      const skyRng = S.createRng(2501);
      for (let i = 0; i < 42; i++) {
        const sx = skyRng.next() * W;
        const sy = skyRng.range(18, 250);
        g.fillStyle = S.rgba(P.bone, skyRng.range(0.14, 0.36));
        g.beginPath();
        g.arc(sx, sy, skyRng.range(0.9, 1.8), 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 185; i++) {
        const sx = skyRng.next() * W;
        const sy = skyRng.range(36, horizonY - 22);
        const t = sy / horizonY;
        const base = t < 0.52
          ? S.mixHex(skyTop, skyMidLo, t / 0.52)
          : S.mixHex(skyPlum, skyRust, (t - 0.52) / 0.48);
        g.fillStyle = S.shade(base, skyRng.range(-0.14, 0.16), skyRng.range(0.08, 0.22));
        g.beginPath();
        g.ellipse(sx, sy, skyRng.range(60, 220), skyRng.range(8, 26), skyRng.range(-0.07, 0.07), 0, Math.PI * 2);
        g.fill();
      }
      // Low sunset afterglow behind the house and lane.
      lightPool(cx + 80, horizonY - 26, 780, 175, P.amber, 0.3);
      lightPool(1760, horizonY - 18, 560, 130, P.ember, 0.18);

      // 2. Distant atmospheric hills, trees, and neighbouring rooflines along the horizon.
      const farTreeCol = S.mixHex(P.umber, P.moon, 0.22);
      const midTreeCol = S.mixHex(P.soot, P.plum, 0.32);
      g.fillStyle = farTreeCol;
      g.beginPath();
      g.moveTo(0, horizonY + 20);
      const treeRng = S.createRng(2507);
      for (let x = 0; x <= W; x += 48) {
        const ridge = horizonY - 46 - Math.sin(x * 0.005) * 26 - treeRng.range(0, 34);
        g.lineTo(x, ridge);
      }
      g.lineTo(W, horizonY + 20);
      g.closePath();
      g.fill();

      // Distant neighbouring Victorian gables & chimneys on the far right (behind/beside the letter).
      const neighborCol = S.mixHex(P.soot, P.umber, 0.5);
      const drawDistantHouse = (nx, ny, nw, nh) => {
        g.fillStyle = neighborCol;
        g.beginPath();
        g.moveTo(nx, ny);
        g.lineTo(nx, ny - nh);
        g.lineTo(nx + nw * 0.5, ny - nh - nw * 0.34);
        g.lineTo(nx + nw, ny - nh);
        g.lineTo(nx + nw, ny);
        g.closePath();
        g.fill();
        g.fillRect(nx + nw * 0.72, ny - nh - nw * 0.32, nw * 0.12, nw * 0.28);
      };
      drawDistantHouse(1655, horizonY + 4, 210, 118);
      drawDistantHouse(1960, horizonY + 6, 250, 135);
      // One tiny distant warm neighbour window far away so the dusk street feels lived-in.
      g.fillStyle = S.rgba(P.amber, 0.42);
      g.fillRect(1736, horizonY - 76, 14, 22);
      g.fillRect(2052, horizonY - 88, 16, 24);

      // Closer treeline silhouettes behind the Ashworth yard.
      g.fillStyle = midTreeCol;
      for (const [bx, by, brx, bry] of [
        [240, 710, 180, 145], [410, 720, 145, 115], [1420, 705, 155, 130],
        [1590, 725, 135, 100], [1860, 712, 165, 125], [2220, 695, 210, 155],
      ]) {
        g.beginPath();
        g.ellipse(bx, by, brx, bry, 0, 0, Math.PI * 2);
        g.fill();
      }

      // 3. Front yard ground & sloping dusk lawn.
      const lawnCol = S.mixHex(P.soot, P.moss, 0.24);
      paintShape(g, [[0, horizonY - 4], [W, horizonY - 4], [W, H], [0, H]], {
        color: S.mixHex(lawnCol, P.umber, 0.52),
        lightDir: { x: 0, y: -1 },
        light: 0.14,
        shadow: 0.38,
        strokes: 6,
        innerShadow: 0,
        rim: 0,
        wobble: 1.2,
        seed: 2510,
      });
      // Soft dusk horizon rim where sky meets lawn.
      g.strokeStyle = S.rgba(P.amber, 0.2);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, horizonY - 2);
      g.lineTo(W, horizonY - 2);
      g.stroke();

      // 4. Perspective flagstone path winding from the porch steps down through the gate.
      paintShape(g, [[724, H], [1116, H], [984, 774], [856, 774]], {
        color: S.mixHex(P.soot, P.umber, 0.62),
        lightDir: { x: 0, y: -1 },
        light: 0.12,
        shadow: 0.4,
        strokes: 7,
        innerShadow: 0,
        rim: 0,
        seed: 2512,
      });
      // Irregular weathered stone slabs laid in natural staggered courses (muted into the twilight ground).
      const stoneBase = S.shadeHex(S.mixHex(P.taupe, P.umber, 0.34), -0.14);
      const stoneAlt = S.shadeHex(S.mixHex(P.taupe, P.walnut, 0.4), -0.1);
      const stones = [
        [cx - 46, 784, 48, 17, 0], [cx + 6, 785, 42, 16, 1],
        [cx - 56, 807, 68, 20, 1], [cx + 18, 809, 44, 18, 0],
        [cx - 64, 834, 46, 22, 0], [cx - 12, 832, 78, 24, 1],
        [cx - 76, 864, 84, 26, 1], [cx + 16, 866, 62, 24, 0],
        [cx - 90, 898, 58, 28, 0], [cx - 24, 896, 110, 30, 1],
        [cx - 108, 936, 98, 34, 1], [cx - 2, 938, 108, 32, 0],
        [cx - 128, 982, 80, 38, 0], [cx - 38, 980, 162, 40, 1],
        [cx - 148, 1032, 136, 44, 1], [cx - 2, 1034, 146, 42, 0],
      ];
      for (let i = 0; i < stones.length; i++) {
        const [sx, sy, sw, sh, alt] = stones[i];
        paintShape(g, roundedRectPoints(sx, sy, sw, sh, 8), {
          color: alt ? stoneAlt : stoneBase,
          lightDir: { x: 0.1, y: -1 },
          light: 0.14,
          shadow: 0.38,
          strokes: 4,
          innerShadow: 0,
          rim: 0.08,
          rimColor: P.amber,
          wobble: 2.2,
          seed: 2520 + i * 7,
        });
      }

      // 5. Ashworth House (Front Porch grey-green clapboard & Prologue Panel 4 gable silhouette).
      const clapboardBase = S.shadeHex(S.mixHex(S.mixHex(P.taupe, P.moon, 0.3), P.moss, 0.24), -0.18);
      const clapboardSide = S.shadeHex(clapboardBase, -0.14);
      const roofCol = S.mixHex(P.soot, P.umber, 0.44);
      const trimCol = S.shadeHex(S.mixHex(P.linen, P.taupe, 0.58), -0.16);
      const shutterCol = S.shadeHex(S.mixHex(P.moss, P.taupe, 0.45), -0.24);
      const glassDark = S.mixHex(P.soot, P.moon, 0.16);

      // Left recessed side wing (kitchen wing).
      const wingPoly = [[468, 746], [468, 488], [588, 444], [588, 746]];
      paintShape(g, wingPoly, {
        color: clapboardSide,
        lightDir: { x: -0.2, y: -0.95 },
        light: 0.12,
        shadow: 0.38,
        strokes: 8,
        innerShadow: 0,
        rim: 0,
        seed: 2530,
      });
      paintShape(g, [[452, 496], [588, 434], [588, 456], [468, 504]], {
        color: roofCol,
        lightDir: { x: 0, y: -1 },
        light: 0.14,
        shadow: 0.42,
        strokes: 6,
        innerShadow: 0,
        rim: 0,
        seed: 2531,
      });
      // Side wing window.
      g.fillStyle = S.shadeHex(trimCol, -0.15);
      g.fillRect(sideWindow.x - 4, sideWindow.y - 4, sideWindow.w + 8, sideWindow.h + 8);
      g.fillStyle = glassDark;
      g.fillRect(sideWindow.x, sideWindow.y, sideWindow.w, sideWindow.h);
      g.strokeStyle = S.rgba(trimCol, 0.65);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sideWindow.x, sideWindow.y + sideWindow.h * 0.5);
      g.lineTo(sideWindow.x + sideWindow.w, sideWindow.y + sideWindow.h * 0.5);
      g.moveTo(sideWindow.x + sideWindow.w * 0.5, sideWindow.y);
      g.lineTo(sideWindow.x + sideWindow.w * 0.5, sideWindow.y + sideWindow.h);
      g.stroke();

      // Right rear Conservatory / Greenhouse wing peeking out from behind the main house.
      const gh = greenhouse;
      paintShape(g, [[gh.x, gh.y + gh.h], [gh.x, gh.y], [gh.x + gh.w * 0.48, gh.ridgeY], [gh.x + gh.w, gh.y], [gh.x + gh.w, gh.y + gh.h]], {
        color: S.mixHex(P.soot, P.moon, 0.22),
        lightDir: { x: 0.2, y: -1 },
        light: 0.18,
        shadow: 0.36,
        strokes: 6,
        innerShadow: 0,
        rim: 0.14,
        rimColor: P.moon,
        seed: 2533,
      });
      // Brick knee-wall and iron glass ribs of the greenhouse.
      paintShape(g, rectPoints(gh.x, gh.y + gh.h - 46, gh.w, 46), {
        color: S.shadeHex(P.rust, -0.38),
        lightDir: { x: 0, y: -1 },
        light: 0.12,
        shadow: 0.4,
        strokes: 5,
        innerShadow: 0,
        rim: 0,
        seed: 2534,
      });
      g.strokeStyle = S.shadeHex(P.gear, -0.32);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(gh.x, gh.y);
      g.lineTo(gh.x + gh.w * 0.48, gh.ridgeY);
      g.lineTo(gh.x + gh.w, gh.y);
      g.moveTo(gh.x, gh.y);
      g.lineTo(gh.x + gh.w, gh.y);
      for (let gx = gh.x + 28; gx < gh.x + gh.w; gx += 28) {
        g.moveTo(gx, gh.y);
        g.lineTo(gx, gh.y + gh.h - 46);
      }
      g.stroke();

      // Tall brick chimney on the right roof slope with corbelled crown & two flue pots.
      paintShape(g, rectPoints(1094, 152, 62, 180), {
        color: S.shadeHex(P.rust, -0.36),
        lightDir: { x: -0.5, y: -0.85 },
        light: 0.16,
        shadow: 0.42,
        strokes: 7,
        innerShadow: 0,
        rim: 0.1,
        rimColor: P.amber,
        seed: 2535,
      });
      g.fillStyle = S.shadeHex(P.rust, -0.44);
      g.fillRect(1088, 148, 74, 14);
      g.fillStyle = S.shadeHex(P.walnut, -0.18);
      g.fillRect(1102, 126, 16, 22);
      g.fillRect(1132, 130, 16, 18);

      // Main house facade & steep attic gable.
      const housePoly = [[582, 746], [582, 376], [cx, 134], [1258, 376], [1258, 746]];
      paintShape(g, housePoly, {
        color: clapboardBase,
        lightDir: { x: 0.18, y: -0.95 },
        light: 0.16,
        shadow: 0.36,
        strokes: 10,
        innerShadow: 0,
        rim: 0,
        wobble: 1.2,
        seed: 2538,
      });

      // Horizontal clapboard courses across the gable and upper/porch walls (Front Porch signature).
      g.save();
      wobblyPath(g, housePoly, { wobble: 1.2, seed: 2538 });
      g.clip();
      const boardRng = S.createRng(2539);
      for (let y = 148; y < 744; y += 14) {
        const tone = boardRng.range(-0.05, 0.05);
        g.fillStyle = tone > 0 ? S.rgba(P.bone, tone * 0.7) : S.rgba(P.soot, -tone * 1.1);
        g.fillRect(576, y, 688, 14);
        g.strokeStyle = S.rgba(P.bone, 0.14);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(576, y + 11.5);
        g.lineTo(1264, y + 11.5);
        g.stroke();
        g.strokeStyle = S.rgba(P.soot, 0.48);
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(576, y + 13.5);
        g.lineTo(1264, y + 13.5);
        g.stroke();
      }
      // Subtle age stains under the eaves and gable corners.
      stain(g, 640, 410, 62, S.shadeHex(P.umber, -0.2), 2540, 0.2);
      stain(g, 1180, 420, 58, S.shadeHex(P.umber, -0.2), 2541, 0.2);
      g.restore();

      // Corner trim boards & horizontal attic cornice belt.
      g.fillStyle = S.shadeHex(trimCol, -0.08);
      g.fillRect(580, 376, 14, 370);
      g.fillRect(1246, 376, 14, 370);
      g.fillRect(566, 372, 708, 12);
      g.fillStyle = S.rgba(P.soot, 0.35);
      g.fillRect(576, 384, 688, 8);

      // Steep gable roof eaves, fascia & overhang shadow.
      g.fillStyle = S.rgba(P.soot, 0.42);
      g.beginPath();
      g.moveTo(564, 396);
      g.lineTo(cx, 162);
      g.lineTo(1276, 396);
      g.lineTo(1276, 378);
      g.lineTo(cx, 142);
      g.lineTo(564, 378);
      g.closePath();
      g.fill();

      paintShape(g, [[536, 392], [cx, 116], [1304, 392], [1278, 404], [cx, 146], [562, 404]], {
        color: roofCol,
        lightDir: { x: 0, y: -1 },
        light: 0.2,
        shadow: 0.42,
        strokes: 8,
        innerShadow: 0,
        rim: 0.14,
        rimColor: P.moon,
        seed: 2542,
      });
      // Carved timber gable bargeboard highlight.
      g.strokeStyle = S.rgba(trimCol, 0.48);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(554, 395);
      g.lineTo(cx, 138);
      g.lineTo(1286, 395);
      g.stroke();

      // Helper to paint louvered dark-moss shutters (matches Front Porch & Prologue Panel 4).
      const drawShutter = (sx, sy, sw, sh, tilt = 0) => {
        g.save();
        g.translate(sx + sw / 2, sy + sh / 2);
        g.rotate(tilt);
        paintShape(g, rectPoints(-sw / 2, -sh / 2, sw, sh), {
          color: shutterCol,
          lightDir: { x: 0.2, y: -0.95 },
          light: 0.15,
          shadow: 0.42,
          strokes: 4,
          innerShadow: 0,
          rim: 0,
          seed: 2550 + Math.round(sx + sy),
        });
        g.strokeStyle = S.rgba(P.soot, 0.56);
        g.lineWidth = 1.4;
        for (let ly = -sh / 2 + 7; ly < sh / 2 - 5; ly += 6) {
          g.beginPath();
          g.moveTo(-sw / 2 + 3, ly);
          g.lineTo(sw / 2 - 3, ly);
          g.stroke();
        }
        g.restore();
      };

      // Helper to paint an unlit double-hung Victorian window frame & dark glass.
      const drawWindowFrame = (win, { shutters = true, crookedLeft = false } = {}) => {
        // Drop shadow under sill and casing.
        g.fillStyle = S.rgba(P.soot, 0.36);
        g.fillRect(win.x - 4, win.y - 2, win.w + 12, win.h + 14);
        // Moulded wood casing & projecting sill.
        g.fillStyle = trimCol;
        g.fillRect(win.x - 6, win.y - 6, win.w + 12, win.h + 12);
        g.fillStyle = S.shadeHex(trimCol, 0.08);
        g.fillRect(win.x - 10, win.y - 10, win.w + 20, 7);
        g.fillRect(win.x - 9, win.y + win.h + 4, win.w + 18, 7);
        // Dark dusk-reflecting window glass.
        const glass = g.createLinearGradient(0, win.y, 0, win.y + win.h);
        glass.addColorStop(0, S.mixHex(P.soot, P.moon, 0.22));
        glass.addColorStop(1, glassDark);
        g.fillStyle = glass;
        g.fillRect(win.x, win.y, win.w, win.h);
        // Sash meeting rail & muntins.
        g.strokeStyle = S.rgba(trimCol, 0.78);
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(win.x, win.y + win.h * 0.5);
        g.lineTo(win.x + win.w, win.y + win.h * 0.5);
        g.moveTo(win.x + win.w * 0.5, win.y);
        g.lineTo(win.x + win.w * 0.5, win.y + win.h);
        g.stroke();
        if (shutters) {
          drawShutter(win.x - 28, win.y - 2, 22, win.h + 4, crookedLeft ? 0.13 : 0);
          drawShutter(win.x + win.w + 6, win.y - 2, 22, win.h + 4, 0);
        }
      };

      // Second-floor windows.
      drawWindowFrame(upperWindows[0], { shutters: true });
      drawWindowFrame(upperWindows[1], { shutters: false });
      drawWindowFrame(upperWindows[2], { shutters: true, crookedLeft: false });

      // Round attic window casing (the glowing glass, muntins, and boards are drawn dynamically).
      g.fillStyle = S.rgba(P.soot, 0.45);
      g.beginPath();
      g.arc(attic.cx + 2, attic.cy + 4, attic.r + 9, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = trimCol;
      g.beginPath();
      g.arc(attic.cx, attic.cy, attic.r + 8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = glassDark;
      g.beginPath();
      g.arc(attic.cx, attic.cy, attic.r, 0, Math.PI * 2);
      g.fill();

      // Front Porch sloped roof overhang, frieze beam, and dark shaded ceiling lip.
      paintShape(g, [[542, 566], [1298, 566], [1268, 524], [572, 524]], {
        color: roofCol,
        lightDir: { x: 0, y: -1 },
        light: 0.16,
        shadow: 0.42,
        strokes: 8,
        innerShadow: 0,
        rim: 0.12,
        rimColor: P.moon,
        seed: 2560,
      });
      // Frieze fascia & porch ceiling shadow.
      g.fillStyle = S.shadeHex(trimCol, -0.1);
      g.fillRect(552, 564, 736, 12);
      g.fillStyle = S.rgba(P.soot, 0.45);
      g.fillRect(566, 576, 708, 18);

      // Ground-floor porch windows (right window has the unhooked tilted left shutter from Front Porch).
      drawWindowFrame(porchWindows[0], { shutters: true });
      drawWindowFrame(porchWindows[1], { shutters: true, crookedLeft: true });

      // Center front door, fanlight transom, brass plate, doorknob, and mailbox "17".
      g.fillStyle = trimCol;
      g.fillRect(door.x - 8, transom.y - 6, door.w + 16, door.h + transom.h + 14);
      g.fillStyle = glassDark;
      g.fillRect(transom.x, transom.y, transom.w, transom.h);
      paintShape(g, rectPoints(door.x, door.y, door.w, door.h), {
        color: S.mixHex(S.mixHex(P.taupe, P.linen, 0.2), P.moon, 0.14),
        lightDir: { x: 0.35, y: -0.9 },
        light: 0.16,
        shadow: 0.4,
        strokes: 6,
        innerShadow: 0.2,
        rim: 0.16,
        rimColor: P.amber,
        seed: 2564,
      });
      // Six recessed door panels.
      g.strokeStyle = S.rgba(P.soot, 0.52);
      g.lineWidth = 2;
      for (const [px, py, pw, ph] of [
        [door.x + 10, door.y + 12, 32, 34], [door.x + 50, door.y + 12, 32, 34],
        [door.x + 10, door.y + 52, 32, 38], [door.x + 50, door.y + 52, 32, 38],
        [door.x + 10, door.y + 96, 32, 28], [door.x + 50, door.y + 96, 32, 28],
      ]) {
        g.strokeRect(px, py, pw, ph);
      }
      // Oval brass nameplate & brass doorknob.
      g.fillStyle = P.brass;
      g.beginPath();
      g.ellipse(cx, door.y - 3, 20, 5, 0, 0, Math.PI * 2);
      g.arc(door.x + door.w - 11, door.y + 74, 4, 0, Math.PI * 2);
      g.fill();
      // Mailbox "17" right of the door.
      g.fillStyle = S.shadeHex(P.gear, -0.2);
      g.fillRect(978, 660, 22, 30);
      g.strokeStyle = S.rgba(P.bone, 0.28);
      g.lineWidth = 1.5;
      g.strokeRect(979, 661, 20, 28);

      // Left porch swing on chains, right terracotta planter & baluster railing.
      g.strokeStyle = S.rgba(P.soot, 0.68);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(618, 576);
      g.lineTo(618, 706);
      g.moveTo(732, 576);
      g.lineTo(732, 706);
      g.stroke();
      paintShape(g, rectPoints(606, 700, 138, 28), {
        color: S.shadeHex(trimCol, -0.1),
        lightDir: { x: 0.3, y: -0.9 },
        light: 0.16,
        shadow: 0.38,
        strokes: 5,
        innerShadow: 0,
        rim: 0,
        seed: 2566,
      });
      // Terracotta planter by right porch window.
      paintShape(g, [[1074, 740], [1068, 706], [1106, 706], [1100, 740]], {
        color: S.shadeHex(P.rust, -0.2),
        lightDir: { x: -0.3, y: -0.9 },
        light: 0.16,
        shadow: 0.4,
        strokes: 4,
        innerShadow: 0,
        rim: 0,
        seed: 2567,
      });
      // Right wooden porch railing.
      g.fillStyle = S.shadeHex(trimCol, -0.06);
      g.fillRect(1162, 696, 108, 7);
      g.fillRect(1162, 734, 108, 6);
      for (let rx = 1170; rx <= 1262; rx += 13) g.fillRect(rx, 703, 5, 31);

      // Hanging brass-and-glass porch lantern housing.
      g.strokeStyle = P.soot;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(lantern.x, 574);
      g.lineTo(lantern.x, lantern.y - 12);
      g.stroke();
      g.fillStyle = P.amber;
      g.fillRect(lantern.x - 8, lantern.y - 10, 16, 22);
      g.strokeStyle = S.shadeHex(P.brass, -0.25);
      g.lineWidth = 2.5;
      g.strokeRect(lantern.x - 8, lantern.y - 10, 16, 22);
      g.fillStyle = P.soot;
      g.beginPath();
      g.moveTo(lantern.x - 11, lantern.y - 10);
      g.lineTo(lantern.x, lantern.y - 18);
      g.lineTo(lantern.x + 11, lantern.y - 10);
      g.closePath();
      g.fill();

      // Porch wooden deck, foundation shadow, and front steps.
      paintShape(g, rectPoints(558, 738, 724, 20), {
        color: S.mixHex(P.taupe, P.walnut, 0.46),
        lightDir: { x: 0, y: -1 },
        light: 0.16,
        shadow: 0.42,
        strokes: 7,
        innerShadow: 0,
        rim: 0,
        seed: 2568,
      });
      // Four porch columns with capitals and plinth bases.
      for (const colX of [568, 828, 1034, 1272]) {
        paintShape(g, rectPoints(colX - 11, 574, 22, 166), {
          color: trimCol,
          lightDir: { x: colX < cx ? 0.8 : -0.8, y: -0.4 },
          light: 0.18,
          shadow: 0.38,
          strokes: 6,
          innerShadow: 0.15,
          rim: 0.18,
          rimColor: P.amber,
          seed: 2570 + colX,
        });
        g.fillStyle = S.shadeHex(trimCol, 0.08);
        g.fillRect(colX - 15, 572, 30, 8);
        g.fillRect(colX - 15, 732, 30, 9);
      }
      // Porch front steps descending to the flagstones.
      g.fillStyle = S.shadeHex(P.taupe, -0.34);
      g.fillRect(838, 756, 164, 10);
      g.fillStyle = S.shadeHex(P.taupe, -0.4);
      g.fillRect(826, 766, 188, 11);
      g.fillStyle = S.shadeHex(P.walnut, -0.22);
      g.fillRect(816, 777, 208, 8);

      // Subtle cobweb filaments tucked in the upper porch eaves.
      g.strokeStyle = S.rgba(P.silk, 0.22);
      g.lineWidth = 1;
      for (const [wx, dir] of [[582, 1], [1258, -1]]) {
        g.beginPath();
        g.moveTo(wx, 576);
        g.quadraticCurveTo(wx + dir * 24, 594, wx + dir * 56, 576);
        g.moveTo(wx, 596);
        g.quadraticCurveTo(wx + dir * 18, 608, wx + dir * 36, 576);
        g.stroke();
      }

      // 6. Layered mossy foundation hedges, wild shrubs & grass tufts flanking the yard.
      const hedgeDark = S.mixHex(P.soot, P.moss, 0.22);
      const hedgeMid = S.mixHex(P.soot, P.moss, 0.34);
      const hedgeHi = S.mixHex(P.umber, P.moss, 0.44);
      const hedgeClusters = [
        [240, 808, 165, 62, hedgeDark, 2580], [345, 796, 110, 48, hedgeMid, 2581],
        [458, 766, 98, 56, hedgeDark, 2582], [532, 774, 72, 38, hedgeMid, 2583],
        [612, 776, 86, 36, hedgeDark, 2584], [692, 772, 68, 42, hedgeMid, 2585],
        [764, 780, 56, 26, hedgeHi, 2586],
        [1078, 780, 62, 28, hedgeHi, 2587], [1154, 770, 78, 44, hedgeMid, 2588],
        [1248, 774, 96, 38, hedgeDark, 2589], [1345, 760, 112, 58, hedgeMid, 2590],
        [1455, 786, 96, 46, hedgeDark, 2591], [1615, 796, 145, 58, hedgeDark, 2592],
      ];
      for (const [hx, hy, rx, ry, col, seed] of hedgeClusters) {
        paintShape(g, ellipsePoints(hx, hy, rx, ry, 22), {
          color: col,
          lightDir: { x: 0.18, y: -1 },
          light: 0.14,
          shadow: 0.46,
          strokes: 7,
          innerShadow: 0,
          rim: 0.08,
          rimColor: P.amber,
          wobble: 7,
          seed,
        });
      }
      // Subtle foliage dabs & wild grass tufts breaking up the hedge and path edges.
      const grassRng = S.createRng(2593);
      for (let i = 0; i < 90; i++) {
        const gx = grassRng.range(40, W - 40);
        const gy = grassRng.range(746, 922);
        if (gx > 830 && gx < 1010 && gy > 770) continue;
        g.strokeStyle = S.rgba(i % 2 ? hedgeHi : hedgeDark, grassRng.range(0.35, 0.72));
        g.lineWidth = grassRng.range(1.5, 3);
        g.beginPath();
        g.moveTo(gx, gy);
        g.quadraticCurveTo(gx + grassRng.range(-8, 8), gy - grassRng.range(8, 18), gx + grassRng.range(-12, 12), gy - grassRng.range(14, 28));
        g.stroke();
      }

      // 7. Antique wrought-iron streetlamp beside the right garden wall (x = 1500).
      lightPool(streetlamp.x, streetlamp.y + 8, 175, 160, P.amber, 0.22);
      lightPool(streetlamp.x, 910, 185, 58, P.amber, 0.14);
      g.fillStyle = P.soot;
      g.fillRect(streetlamp.x - 5, streetlamp.y + 18, 10, 368);
      g.fillRect(streetlamp.x - 12, 878, 24, 52);
      g.fillRect(streetlamp.x - 22, streetlamp.y + 16, 44, 6);
      // Lantern head.
      g.fillStyle = P.amber;
      g.beginPath();
      g.moveTo(streetlamp.x - 13, streetlamp.y - 16);
      g.lineTo(streetlamp.x + 13, streetlamp.y - 16);
      g.lineTo(streetlamp.x + 9, streetlamp.y + 14);
      g.lineTo(streetlamp.x - 9, streetlamp.y + 14);
      g.closePath();
      g.fill();
      g.strokeStyle = P.soot;
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = P.soot;
      g.beginPath();
      g.moveTo(streetlamp.x - 18, streetlamp.y - 16);
      g.lineTo(streetlamp.x, streetlamp.y - 34);
      g.lineTo(streetlamp.x + 18, streetlamp.y - 16);
      g.closePath();
      g.fill();

      // 8. Framing organic gnarled oak trees with tapering limbs, fine twigs & twilight foliage clusters.
      const { taperedLine } = S.paint;
      const drawBranch = (pts, w0, w1, col) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const t0 = i / (pts.length - 1);
          const t1 = (i + 1) / (pts.length - 1);
          taperedLine(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], S.lerp(w0, w1, t0), S.lerp(w0, w1, t1), col);
        }
      };
      const drawGnarledTree = (tx, dir, scale, seed) => {
        const bark = S.mixHex(P.soot, P.umber, 0.24);
        const s = (dx, dy) => [tx + dir * dx * scale, dy];
        // Tapered trunk with root flare.
        drawBranch([s(-12, H + 10), s(4, 860), s(20, 660), s(36, 470), s(52, 310), s(82, 180), s(128, 72), s(156, 22)], 66 * scale, 5 * scale, bark);
        // Sweeping primary boughs & organic gnarled sub-branches (late-autumn bare oak silhouette).
        drawBranch([s(32, 495), s(108, 412), s(202, 340), s(295, 290), s(368, 266)], 24 * scale, 2.6 * scale, bark);
        drawBranch([s(48, 345), s(142, 262), s(255, 206), s(365, 166), s(442, 148)], 20 * scale, 2.2 * scale, bark);
        drawBranch([s(68, 222), s(148, 134), s(232, 76), s(304, 42)], 14 * scale, 1.8 * scale, bark);
        drawBranch([s(24, 540), s(-42, 462), s(-96, 396), s(-148, 348)], 22 * scale, 2.5 * scale, bark);
        drawBranch([s(40, 392), s(-24, 304), s(-76, 228), s(-118, 172)], 16 * scale, 2 * scale, bark);
        // Secondary & tertiary fine twigs reaching across the twilight sky.
        drawBranch([s(176, 358), s(238, 376), s(292, 372), s(336, 390)], 6 * scale, 1.2 * scale, bark);
        drawBranch([s(254, 310), s(306, 256), s(352, 228)], 5 * scale, 1.1 * scale, bark);
        drawBranch([s(226, 222), s(284, 152), s(336, 114), s(384, 96)], 6 * scale, 1.2 * scale, bark);
        drawBranch([s(318, 182), s(374, 208), s(418, 212)], 4.5 * scale, 1.1 * scale, bark);
        drawBranch([s(132, 272), s(166, 198), s(202, 154), s(234, 128)], 5.5 * scale, 1.1 * scale, bark);
        drawBranch([s(154, 130), s(192, 62), s(218, 24)], 5 * scale, 1.1 * scale, bark);
        drawBranch([s(88, 172), s(32, 116), s(-12, 86)], 7 * scale, 1.3 * scale, bark);
        drawBranch([s(-20, 312), s(-72, 316), s(-114, 300)], 5.5 * scale, 1.2 * scale, bark);
        // Scattered few clinging late-autumn dry leaves along the outer twigs.
        const tRng = S.createRng(seed);
        const leafCol = S.mixHex(P.soot, P.rust, 0.24);
        for (const [lx, ly] of [
          [285, 292], [358, 266], [336, 116], [428, 150], [298, 48], [218, 146],
          [388, 206], [194, 66], [148, 38], [278, 374], [-78, 226], [-118, 344],
        ]) {
          const [bx0, by0] = s(lx, ly);
          for (let k = 0; k < 4; k++) {
            g.fillStyle = S.rgba(leafCol, tRng.range(0.55, 0.85));
            g.beginPath();
            g.ellipse(
              bx0 + tRng.range(-18, 18),
              by0 + tRng.range(-12, 12),
              tRng.range(4, 9),
              tRng.range(2.2, 4.5),
              tRng.range(-0.9, 0.9),
              0,
              Math.PI * 2
            );
            g.fill();
          }
        }
        // Subtle warm sunset horizon rim along the house-facing edge of the trunk.
        g.strokeStyle = S.rgba(P.amber, 0.18);
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(tx + dir * 24 * scale, 780);
        g.quadraticCurveTo(tx + dir * 36 * scale, 610, tx + dir * 48 * scale, 470);
        g.stroke();
      };
      drawGnarledTree(122, 1, 1.04, 2596);
      drawGnarledTree(2270, -1, 0.96, 2597);

      // 9. Foreground stone boundary wall, wrought-iron picket fence, carved gate pillars & open iron gate.
      const wallCol = S.shadeHex(P.taupe, -0.36);
      for (const [wx, ww, seed] of [[0, 422, 2590], [1420, W - 1420, 2591]]) {
        paintShape(g, rectPoints(wx, 926, ww, 160), {
          color: wallCol,
          lightDir: { x: 0, y: -1 },
          light: 0.16,
          shadow: 0.44,
          strokes: 7,
          innerShadow: 0,
          rim: 0.12,
          rimColor: P.amber,
          seed,
        });
        // Coping stones along wall top.
        g.fillStyle = S.shadeHex(P.taupe, -0.26);
        g.fillRect(wx, 920, ww, 14);
        // Wrought-iron pickets above the stone wall.
        g.strokeStyle = P.soot;
        g.lineWidth = 5;
        for (let px = wx + 22; px < wx + ww - 10; px += 32) {
          g.beginPath();
          g.moveTo(px, 814);
          g.lineTo(px, 924);
          g.stroke();
          // Spear finial tip.
          g.fillStyle = P.soot;
          g.beginPath();
          g.moveTo(px, 796);
          g.lineTo(px - 6, 816);
          g.lineTo(px + 6, 816);
          g.closePath();
          g.fill();
        }
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(wx, 836);
        g.lineTo(wx + ww, 836);
        g.moveTo(wx, 906);
        g.lineTo(wx + ww, 906);
        g.stroke();
      }

      // Carved stone gate pillars with weathered capstones.
      for (const [px, ldir, pseed] of [[420, 0.45, 2594], [1336, -0.45, 2595]]) {
        softShadow(g, px + 42, 1068, 72, 22, 0.45);
        paintShape(g, rectPoints(px, 782, 86, 302), {
          color: S.shadeHex(P.taupe, -0.3),
          lightDir: { x: ldir, y: -0.9 },
          light: 0.2,
          shadow: 0.46,
          strokes: 8,
          innerShadow: 0.22,
          rim: 0.2,
          rimColor: P.amber,
          seed: pseed,
        });
        paintShape(g, rectPoints(px - 10, 764, 106, 22), {
          color: S.shadeHex(P.taupe, -0.2),
          lightDir: { x: ldir, y: -0.9 },
          light: 0.22,
          shadow: 0.4,
          strokes: 5,
          innerShadow: 0,
          rim: 0.16,
          rimColor: P.amber,
          seed: pseed + 10,
        });
      }

      // Open wrought-iron gate leaves swinging inward to welcome the visitor.
      g.strokeStyle = P.soot;
      g.lineWidth = 5;
      for (let x = 514; x <= 698; x += 26) {
        const topY = 804 + (x - 514) * 0.12;
        g.beginPath();
        g.moveTo(x, topY);
        g.lineTo(x, H);
        g.stroke();
        g.fillStyle = P.soot;
        g.beginPath();
        g.moveTo(x, topY - 14);
        g.lineTo(x - 5, topY + 2);
        g.lineTo(x + 5, topY + 2);
        g.closePath();
        g.fill();
      }
      for (let x = 1142; x <= 1326; x += 26) {
        const topY = 804 + (1326 - x) * 0.12;
        g.beginPath();
        g.moveTo(x, topY);
        g.lineTo(x, H);
        g.stroke();
        g.fillStyle = P.soot;
        g.beginPath();
        g.moveTo(x, topY - 14);
        g.lineTo(x - 5, topY + 2);
        g.lineTo(x + 5, topY + 2);
        g.closePath();
        g.fill();
      }
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(506, 834);
      g.lineTo(702, 858);
      g.moveTo(506, 948);
      g.lineTo(702, 972);
      g.moveTo(1138, 858);
      g.lineTo(1334, 834);
      g.moveTo(1138, 972);
      g.lineTo(1334, 948);
      g.stroke();

      // 10. Subtle baked film grain & soft dusk top/bottom vignette.
      const grainCanvas = grainTile(256, 41);
      const grainPat = g.createPattern(grainCanvas, 'repeat');
      if (grainPat) {
        g.save();
        g.globalAlpha = 0.045;
        g.globalCompositeOperation = 'overlay';
        g.fillStyle = grainPat;
        g.fillRect(0, 0, W, H);
        g.restore();
      }
      const edgeTop = g.createLinearGradient(0, 0, 0, 180);
      edgeTop.addColorStop(0, S.rgba(P.soot, 0.34));
      edgeTop.addColorStop(1, S.rgba(P.soot, 0));
      g.fillStyle = edgeTop;
      g.fillRect(0, 0, W, 180);

      const edgeBot = g.createLinearGradient(0, H - 170, 0, H);
      edgeBot.addColorStop(0, S.rgba(P.soot, 0));
      edgeBot.addColorStop(1, S.rgba(P.soot, 0.56));
      g.fillStyle = edgeBot;
      g.fillRect(0, H - 170, W, 170);

      canvas.dataset.painted = 'true';
    }

    // Dynamic lights over the dusk exterior: flickering attic window until Attic
    // is cleaned (then warm & steady), and every window lit after The Wall.
    function drawTitleWindows(now = performance.now()) {
      const canvas = $('[data-title-windows]');
      if (!canvas) return;
      const g = canvas.getContext('2d');
      const t = now * 0.001;
      const clearedAttic = Boolean(progress.data.cleared?.attic);
      const wallDone = Boolean(progress.data.cleared?.['the-wall']);
      const reduce = Boolean(progress.settings.reduceFlashing) || reducedMotion;
      const { attic, lantern, streetlamp, transom, door, sideWindow, upperWindows, porchWindows, greenhouse } = TITLE_HOUSE;

      // Clear the entire dynamic light layer cleanly so large soft glows never clip or accumulate.
      g.clearRect(0, 0, canvas.width, canvas.height);

      // Helper to paint a warmly illuminated rectangular window + muntins + outer halo.
      const paintLitRect = (win, intensity, glowRadius) => {
        const cx = win.x + win.w * 0.5;
        const cy = win.y + win.h * 0.5;
        const pane = g.createRadialGradient(cx, cy - win.h * 0.08, 4, cx, cy, Math.max(win.w, win.h) * 0.78);
        pane.addColorStop(0, S.rgba(P.dawn, 0.96 * intensity));
        pane.addColorStop(0.55, S.rgba(P.amber, 0.9 * intensity));
        pane.addColorStop(1, S.rgba(P.ember, 0.72 * intensity));
        g.fillStyle = pane;
        g.fillRect(win.x, win.y, win.w, win.h);

        // Subtle warm silhouette of curtains draped in the upper corners.
        g.fillStyle = S.rgba(P.walnut, 0.24 * intensity);
        g.beginPath();
        g.moveTo(win.x, win.y);
        g.lineTo(win.x + win.w * 0.24, win.y);
        g.quadraticCurveTo(win.x + win.w * 0.14, win.y + win.h * 0.42, win.x, win.y + win.h * 0.52);
        g.closePath();
        g.moveTo(win.x + win.w, win.y);
        g.lineTo(win.x + win.w * 0.76, win.y);
        g.quadraticCurveTo(win.x + win.w * 0.86, win.y + win.h * 0.42, win.x + win.w, win.y + win.h * 0.52);
        g.closePath();
        g.fill();

        // Crisp sash & muntins over the lit glass.
        g.strokeStyle = S.rgba(P.walnut, 0.88);
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(win.x, win.y + win.h * 0.5);
        g.lineTo(win.x + win.w, win.y + win.h * 0.5);
        g.moveTo(win.x + win.w * 0.5, win.y);
        g.lineTo(win.x + win.w * 0.5, win.y + win.h);
        g.stroke();

        // Soft bloom onto surrounding clapboard and shutters.
        S.light.glow(g, cx, cy, glowRadius, P.amber, 0.36 * intensity);
      };

      // 1. Round attic window high in the gable.
      let atticLevel;
      if (clearedAttic || wallDone) {
        atticLevel = reduce ? 0.94 : 0.94 + Math.sin(t * 0.8) * 0.02;
      } else if (reduce) {
        atticLevel = 0.78 + Math.sin(t * 0.9) * 0.06;
      } else {
        atticLevel = S.light.flicker(titleAtticNoise, t, 1.35);
      }

      const atticGrad = g.createRadialGradient(attic.cx, attic.cy - 4, 4, attic.cx, attic.cy, attic.r);
      atticGrad.addColorStop(0, S.rgba(P.dawn, Math.min(1, 0.98 * atticLevel)));
      atticGrad.addColorStop(0.62, S.rgba(P.amber, Math.min(1, 0.92 * atticLevel)));
      atticGrad.addColorStop(1, S.rgba(P.ember, Math.min(1, 0.78 * atticLevel)));
      g.fillStyle = atticGrad;
      g.beginPath();
      g.arc(attic.cx, attic.cy, attic.r, 0, Math.PI * 2);
      g.fill();

      // Round attic cross muntins & inner rim.
      g.strokeStyle = P.walnut;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(attic.cx, attic.cy, attic.r, 0, Math.PI * 2);
      g.moveTo(attic.cx - attic.r, attic.cy);
      g.lineTo(attic.cx + attic.r, attic.cy);
      g.moveTo(attic.cx, attic.cy - attic.r);
      g.lineTo(attic.cx, attic.cy + attic.r);
      g.stroke();

      // Before Attic is cleared: two crooked weathered boards nailed across the flickering glass.
      if (!clearedAttic && !wallDone) {
        g.strokeStyle = P.umber;
        g.lineWidth = 9;
        g.lineCap = 'butt';
        g.beginPath();
        g.moveTo(attic.cx - attic.r - 5, attic.cy - 13);
        g.lineTo(attic.cx + attic.r + 6, attic.cy - 6);
        g.moveTo(attic.cx - attic.r - 3, attic.cy + 15);
        g.lineTo(attic.cx + attic.r + 5, attic.cy + 10);
        g.stroke();
        // Subtle warm edge catch along the nailed boards.
        g.strokeStyle = S.rgba(P.amber, 0.35 * atticLevel);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(attic.cx - attic.r + 4, attic.cy - 8.5);
        g.lineTo(attic.cx + attic.r - 4, attic.cy - 2);
        g.moveTo(attic.cx - attic.r + 4, attic.cy + 10.5);
        g.lineTo(attic.cx + attic.r - 4, attic.cy + 6);
        g.stroke();
      }

      // Blooming warm glow around the attic window.
      S.light.glow(g, attic.cx, attic.cy, clearedAttic || wallDone ? 185 : 165, P.amber, 0.56 * atticLevel);
      S.light.glow(g, attic.cx, attic.cy, 72, P.dawn, 0.62 * atticLevel);

      // 2. After The Wall is cleared: every window in the house glows warmly!
      if (wallDone) {
        paintLitRect(sideWindow, 0.82, 115);
        for (const win of upperWindows) paintLitRect(win, 0.9, 155);
        for (const win of porchWindows) paintLitRect(win, 0.94, 165);

        // Door fanlight transom glowing warm above the entry.
        const trGrad = g.createLinearGradient(transom.x, transom.y, transom.x, transom.y + transom.h);
        trGrad.addColorStop(0, S.rgba(P.amber, 0.85));
        trGrad.addColorStop(1, S.rgba(P.dawn, 0.96));
        g.fillStyle = trGrad;
        g.fillRect(transom.x, transom.y, transom.w, transom.h);
        g.strokeStyle = S.rgba(P.walnut, 0.8);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(transom.x + transom.w * 0.33, transom.y);
        g.lineTo(transom.x + transom.w * 0.33, transom.y + transom.h);
        g.moveTo(transom.x + transom.w * 0.67, transom.y);
        g.lineTo(transom.x + transom.w * 0.67, transom.y + transom.h);
        g.stroke();
        S.light.glow(g, transom.x + transom.w * 0.5, transom.y + transom.h * 0.5, 110, P.amber, 0.42);

        // Warm greenhouse glass reflection on the right rear wing.
        S.light.glow(g, greenhouse.x + greenhouse.w * 0.45, greenhouse.y + 42, 110, P.amber, 0.3);

        // Warm golden light spill across the porch deck and upper flagstone steps.
        S.light.glow(g, TITLE_HOUSE.cx, 720, 260, P.amber, 0.24);
      }

      // 3. Hanging porch lantern & distant streetlamp steady warm halos.
      const sway = reduce ? 0 : Math.sin(t * 1.6) * 2.5;
      S.light.glow(g, lantern.x + sway, lantern.y + 2, 128, P.amber, wallDone ? 0.54 : 0.44);
      S.light.glow(g, lantern.x + sway, lantern.y + 2, 36, P.dawn, 0.58);

      S.light.glow(g, streetlamp.x, streetlamp.y, 130, P.amber, 0.34);
      S.light.glow(g, streetlamp.x, streetlamp.y, 38, P.dawn, 0.46);
    }

    // Delicate gossamer silk spun between the upper letters of the "Spyder" wordmark,
    // catching the light softly every few seconds (gentler still with Reduce Flashing).
    function drawTitleSilk(now = performance.now()) {
      const canvas = $('[data-title-silk]');
      if (!canvas) return;
      const g = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const t = now * 0.001;
      const reduce = Boolean(progress.settings.reduceFlashing) || reducedMotion;
      const sway = reduce ? 0 : Math.sin(t * 0.85) * 1.3;

      g.clearRect(0, 0, W, H);

      // Two graceful connected silk scallops anchored on the letters: S → d stem → r curl.
      const s0 = { x: 66, y: 12 };
      const sc1 = { x: 146, y: 36 + sway };
      const sc2 = { x: 224, y: 31 + sway * 0.6 };
      const mid = { x: 292, y: 9 };
      const tc1 = { x: 332, y: 29 - sway * 0.5 };
      const tc2 = { x: 374, y: 28 - sway * 0.4 };
      const sEnd = { x: 404, y: 17 };

      const bezierPt = (a, b, c, d, u) => {
        const m = 1 - u;
        return {
          x: m * m * m * a.x + 3 * m * m * u * b.x + 3 * m * u * u * c.x + u * u * u * d.x,
          y: m * m * m * a.y + 3 * m * m * u * b.y + 3 * m * u * u * c.y + u * u * u * d.y,
        };
      };

      // Ultra-delicate secondary cobweb anchor threads tucked into the letter serifs.
      g.lineCap = 'round';
      const a1 = bezierPt(s0, sc1, sc2, mid, 0.24);
      const a2 = bezierPt(s0, sc1, sc2, mid, 0.68);
      const a3 = bezierPt(mid, tc1, tc2, sEnd, 0.56);
      g.strokeStyle = S.rgba(P.silk, 0.48);
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(s0.x + 14, 3);
      g.quadraticCurveTo(a1.x - 10, a1.y * 0.52, a1.x, a1.y);
      g.moveTo(mid.x - 18, 2);
      g.quadraticCurveTo(a2.x + 6, a2.y * 0.5, a2.x, a2.y);
      g.moveTo(mid.x + 12, 6);
      g.quadraticCurveTo(a3.x - 6, a3.y * 0.55, a3.x, a3.y);
      // Tiny gossamer lower sag loop between S and y.
      g.moveTo(a1.x, a1.y);
      g.quadraticCurveTo((a1.x + a2.x) * 0.5, Math.max(a1.y, a2.y) + 11 + sway * 0.5, a2.x, a2.y);
      g.stroke();

      // Whisper-soft shadow directly underneath so the gossamer reads over cream paper without looking heavy.
      g.strokeStyle = S.rgba(P.soot, 0.18);
      g.lineWidth = 1.65;
      g.beginPath();
      g.moveTo(s0.x, s0.y + 1.5);
      g.bezierCurveTo(sc1.x, sc1.y + 1.5, sc2.x, sc2.y + 1.5, mid.x, mid.y + 1.5);
      g.bezierCurveTo(tc1.x, tc1.y + 1.5, tc2.x, tc2.y + 1.5, sEnd.x, sEnd.y + 1.5);
      g.stroke();

      // Luminous fine silk strand gleaming across the dark ink letters.
      const silkGrad = g.createLinearGradient(s0.x, 0, sEnd.x, 0);
      silkGrad.addColorStop(0, S.rgba(P.silk, 0.58));
      silkGrad.addColorStop(0.15, S.rgba(P.silk, 0.94));
      silkGrad.addColorStop(0.55, S.rgba(P.bone, 0.98));
      silkGrad.addColorStop(0.88, S.rgba(P.silk, 0.92));
      silkGrad.addColorStop(1, S.rgba(P.silk, 0.5));
      g.strokeStyle = silkGrad;
      g.lineWidth = 1.45;
      g.beginPath();
      g.moveTo(s0.x, s0.y);
      g.bezierCurveTo(sc1.x, sc1.y, sc2.x, sc2.y, mid.x, mid.y);
      g.bezierCurveTo(tc1.x, tc1.y, tc2.x, tc2.y, sEnd.x, sEnd.y);
      g.stroke();

      // Gentle occasional specular catch-light gliding softly along the main scallop
      // (plus a soft satin sheen along the sag so the silk subtly catches light).
      const cycle = (t % 6.8) / 6.8;
      if (cycle < 0.42) {
        const local = cycle / 0.42;
        const env = Math.sin(local * Math.PI);
        const alpha = env * (reduce ? 0.34 : 0.84);
        const pos = bezierPt(s0, sc1, sc2, mid, S.lerp(0.18, 0.84, local));
        const gGlow = g.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, reduce ? 11 : 15);
        gGlow.addColorStop(0, S.rgba(P.bone, alpha));
        gGlow.addColorStop(0.45, S.rgba(P.dawn, alpha * 0.45));
        gGlow.addColorStop(1, S.rgba(P.dawn, 0));
        g.fillStyle = gGlow;
        g.beginPath();
        g.arc(pos.x, pos.y, reduce ? 11 : 15, 0, Math.PI * 2);
        g.fill();

        if (!reduce) {
          const r = 7 * env;
          g.strokeStyle = S.rgba(P.bone, alpha * 0.92);
          g.lineWidth = 1.1;
          g.beginPath();
          g.moveTo(pos.x - r * 1.45, pos.y);
          g.lineTo(pos.x + r * 1.45, pos.y);
          g.moveTo(pos.x, pos.y - r);
          g.lineTo(pos.x, pos.y + r);
          g.stroke();
        }
      }
    }

    function setReady(ready) {
      body.classList.toggle('is-ready', ready);
      $('[data-action="new-game"]', title).disabled = !ready;
      refreshTitle();
    }

    // "Continue" only when there is something to continue.
    function refreshTitle() {
      const resume = $('[data-action="continue"]', title);
      resume.hidden = !progress.hasSave() || !body.classList.contains('is-ready');
      const fresh = $('[data-action="new-game"]', title);
      fresh.classList.toggle('card__button--quiet', !resume.hidden);
      confirmNewGame(false);
      orderTitleMenu();
    }

    function orderTitleMenu() {
      const menu = $('[data-menu]', title);
      if (!menu) return;
      const order = ['continue', 'new-game', 'free-play', 'daily', 'scrapbook', 'workshop', 'ledger', 'highscores', 'settings', 'howto', 'credits'];
      const buttons = new Map([...menu.querySelectorAll('button[data-action]')].map((button) => [button.dataset.action, button]));
      for (const action of order) if (buttons.has(action)) menu.appendChild(buttons.get(action));
      const links = $('.title-menu__links', menu);
      if (links) links.hidden = true;
    }

    let captionTimer = 0;
    function showCaption(text) {
      const slip = $('[data-caption]');
      if (!slip || !progress.settings.captions || !text) return;
      slip.textContent = text;
      slip.hidden = false;
      clearTimeout(captionTimer);
      captionTimer = setTimeout(() => { slip.hidden = true; }, reducedMotion ? 2500 : 3600);
    }

    function frame() {
      if (current === 'title') {
        drawTitleWindows();
        drawTitleSilk();
      }
    }

    function confirmNewGame(open) {
      $('[data-menu]', title).hidden = open;
      $('[data-confirm]', title).hidden = !open;
      if (open) $('[data-action="confirm-new"]', title).focus();
    }

    // The first button that can be pressed: what Enter means on the title.
    function firstTitleButton() {
      return $$('button', title).find((b) => !b.disabled && !b.hidden && !b.closest('[hidden]'));
    }

    // ── Results, pause, fled ──────────────────────────────────────────

    function fillResults({ room, stats, unlockedWeapon, next, foundKey, freePlay, character, best, quip, tokens }) {
      hud.fillResults(stats);
      const set = (key, text) => {
        const el = $(`[data-result="${key}"]`);
        if (el) el.textContent = text;
      };
      const isFreePlay = Boolean(freePlay);
      set('kicker', `Work order No. ${String(room.number).padStart(2, '0')} · complete`);
      set('title', S.rooms.titleOf(room));
      const assist = $('[data-result="assist"]');
      const speed = Number(stats?.assist ?? 100);
      if (assist) {
        assist.hidden = speed >= 100;
        assist.textContent = speed < 100 ? `Assist · ${speed}% speed` : '';
      }

      // Free Play: a blue "FREE PLAY" stamp instead of "Restored", the
      // character's best and quip, and no story lines (prompt 23, L1).
      const restoredStamp = $('.card__stamp:not(.card__stamp--freeplay)');
      const freeStamp = $('[data-result="freeplay-stamp"]');
      const foundEl = $('[data-result="found"]');
      if (isFreePlay) {
        if (restoredStamp) restoredStamp.style.display = 'none';
        if (freeStamp) freeStamp.hidden = false;
        if (foundEl) foundEl.hidden = true;
        const bestEl = $('[data-result="freeplay-best"]');
        const bestValue = $('[data-result="freeplay-best-value"]');
        if (bestEl) bestEl.hidden = false;
        if (bestValue) bestValue.textContent = String(best ?? 0).toLocaleString('en-US');
        const quipEl = $('[data-result="quip"]');
        if (quipEl) {
          quipEl.hidden = !quip;
          quipEl.textContent = quip ? `“${quip}”` : '';
          if (character) quipEl.className = `card__found card__found--quip card__quip--${character}`;
        }
      } else {
        if (restoredStamp) restoredStamp.style.display = '';
        if (freeStamp) freeStamp.hidden = true;
        if (foundEl) {
          foundEl.hidden = false;
          foundEl.textContent = room.storyObject || '';
        }
        const bestEl = $('[data-result="freeplay-best"]');
        if (bestEl) bestEl.hidden = true;
        const quipEl = $('[data-result="quip"]');
        if (quipEl) quipEl.hidden = true;
      }

      let greenhouseThanks = $('[data-result="greenhouse-thanks"]');
      if (!greenhouseThanks) {
        const foundBase = foundEl;
        greenhouseThanks = document.createElement('p');
        greenhouseThanks.className = 'card__lore';
        greenhouseThanks.dataset.result = 'greenhouse-thanks';
        greenhouseThanks.textContent = 'Thank you.';
        foundBase?.insertAdjacentElement('afterend', greenhouseThanks);
      }
      greenhouseThanks.hidden = !(room.id === 'greenhouse' && progress.data.sparedSacs === true) || isFreePlay;

      const keyEl = $('[data-result="key"]');
      const keyItemSpan = $('[data-result="key-item"]');
      const keyToShow = foundKey || (stats && stats.foundKey);
      if (keyEl) {
        if (keyToShow) {
          keyEl.hidden = false;
          if (keyItemSpan) keyItemSpan.textContent = keyToShow;
          else keyEl.textContent = `Found: ${keyToShow}`;
        } else {
          keyEl.hidden = true;
        }
      }

      const unlockEl = $('[data-result="unlock"]');
      const unlockLabel = $('[data-result="unlock-label"]');
      const unlockCanvas = $('[data-result="unlock-canvas"]');
      // Only the clear that actually granted the unlock shows "Found: …"
      // (progress.js records which weapon, if any, that clear just unlocked).
      const foundWeapon = unlockedWeapon || null;

      if (foundWeapon && unlockEl) {
        unlockEl.hidden = false;
        const name = foundWeapon === 'web-cutter' ? 'Web-Cutter' : 'Foam Spray';
        if (unlockLabel) unlockLabel.textContent = `Found: ${name}`;
        if (unlockCanvas) {
          const g = unlockCanvas.getContext('2d');
          g.clearRect(0, 0, unlockCanvas.width, unlockCanvas.height);
          drawResultsItemBlockout(g, foundWeapon, unlockCanvas.width, unlockCanvas.height);
        }
      } else if (unlockEl) {
        unlockEl.hidden = true;
      }

      const loreEl = $('[data-result="lore"]');
      const loreItemSpan = $('[data-result="lore-item"]');
      if (loreEl) {
        if (stats && stats.foundLore) {
          loreEl.hidden = false;
          const itemName = typeof stats.foundLore === 'string'
            ? stats.foundLore
            : (stats.foundLore.name || stats.foundLore.title || stats.foundLore.id);
          if (loreItemSpan) loreItemSpan.textContent = itemName;
          else loreEl.textContent = `Found: ${itemName}`;
        } else {
          loreEl.hidden = true;
        }
      }

      const coinsEl = $('[data-result="coins"]');
      if (coinsEl) {
        if (!isFreePlay && stats && stats.coins) {
          coinsEl.hidden = false;
          coinsEl.textContent = `Coins +${stats.coins}`;
        } else {
          coinsEl.hidden = true;
        }
      }

      // Prompt 24: brass tokens earned this clear ("+38 tokens").
      const tokensEl = $('[data-result="tokens"]');
      if (tokensEl) {
        if (tokens > 0) {
          tokensEl.hidden = false;
          tokensEl.textContent = `Tokens +${tokens}`;
        } else {
          tokensEl.hidden = true;
        }
      }

      const nextButton = $('[data-action="next-room"]');
      const soon = $('[data-result="next-soon"]');
      nextButton.hidden = isFreePlay || !(next && next.playable);
      soon.hidden = isFreePlay || !(next && !next.playable);
      if (next && next.playable) {
        nextButton.textContent = 'Next room →';
        nextButton.setAttribute('aria-label', `Next room: ${next.name}`);
        nextButton.dataset.room = next.id;
      }
      if (next && !next.playable) soon.textContent = `next on the plan: the ${next.name} — not built yet`;
    }

    function setMuted(muted) {
      for (const b of $$('[data-mute-label]')) b.textContent = muted ? 'Sound: off' : 'Sound: on';
    }

    // ── Settings ──────────────────────────────────────────────────────

    const settingsCard = $('[data-card="settings"]');
    const tabs = $$('[role="tab"]', settingsCard);

    function selectTab(name, focus = false) {
      for (const tab of tabs) {
        const on = tab.dataset.tab === name;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        $(`#${tab.getAttribute('aria-controls')}`).hidden = !on;
        if (on && focus) tab.focus();
      }
    }
    for (const tab of tabs) tab.addEventListener('click', () => selectTab(tab.dataset.tab));
    $('[role="tablist"]', settingsCard).addEventListener('keydown', (e) => {
      const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      selectTab(tabs[(i + step + tabs.length) % tabs.length].dataset.tab, true);
    });

    // Form ← saved settings.
    function syncSettings() {
      const s = progress.settings;
      const check = (name, value) => {
        for (const input of $$(`input[name="${name}"]`, settingsCard)) input.checked = input.value === value;
      };
      check('difficulty', s.difficulty);
      check('gameSpeed', String(s.gameSpeed));
      check('aimAssist', String(s.aimAssist));
      check('shake', s.shake ? 'on' : 'off');
      check('particles', s.particles);
      check('grain', s.grain ? 'on' : 'off');
      check('crt', s.crt ? 'on' : 'off');
      check('reduceFlashing', s.reduceFlashing ? 'on' : 'off');
      check('highContrast', s.highContrast ? 'on' : 'off');
      $('input[name="captions"]', settingsCard).checked = s.captions;
      $('input[name="autoFire"]', settingsCard).checked = s.autoFire;
      document.body.classList.toggle('high-contrast', s.highContrast);
      const custom = $('[data-custom-difficulty]', settingsCard);
      custom.value = String(s.customDifficulty);
      $('[data-custom-difficulty-readout]', settingsCard).textContent = String(s.customDifficulty);
      $('[data-custom-difficulty-value]', settingsCard).textContent = String(s.customDifficulty);
      const glow = $('[data-setting="glow"]', settingsCard);
      glow.value = String(Math.round(s.glow * 100));
      $('[data-setting-text="glow"]', settingsCard).textContent = glow.value;
      syncCharacterTab();
      syncKeyButtons();
      for (const input of $$('[data-volume]', settingsCard)) {
        const key = input.dataset.volume;
        input.value = String(Math.round(s.volume[key] * 100));
        $(`[data-volume-text="${key}"]`, settingsCard).textContent = input.value;
      }
      $('[data-storage-note]', settingsCard).hidden = progress.storageAvailable;
    }

    function codeLabel(code) {
      if (code === 'Space') return 'Space';
      if (code.startsWith('Arrow')) return code.slice(5);
      if (code.startsWith('Key')) return code.slice(3);
      if (code.startsWith('Digit')) return code.slice(5);
      return code;
    }

    function syncKeyButtons() {
      for (const button of $$('[data-rebind]', settingsCard)) {
        const list = progress.settings.keymap[button.dataset.rebind] || [];
        button.textContent = list.map(codeLabel).join(' / ');
      }
    }

    // The Character tab: four cards, the chosen one ringed, locked ones in
    // pencil with their unlock condition, and the one-line story note when a
    // non-Exterminator is chosen (prompt 23, L1).
    function syncCharacterTab() {
      const chosen = progress.settings.character || 'exterminator';
      const valid = S.characters.isUnlocked(chosen, progress) ? chosen : 'exterminator';
      if (valid !== progress.settings.character) progress.updateSettings({ character: valid });
      for (const card of $$('[data-cast]', settingsCard)) {
        const who = card.dataset.cast;
        const input = $('input[name="character"]', card);
        const unlocked = S.characters.isUnlocked(who, progress);
        input.checked = who === valid;
        input.disabled = !unlocked;
        card.classList.toggle('is-chosen', who === valid);
        card.classList.toggle('is-locked', !unlocked);
        const cond = $('[data-cast-condition]', card);
        if (cond) cond.textContent = unlocked ? '' : (S.characters.get(who).condition || '');
      }
      const note = $('[data-character-note]', settingsCard);
      if (note) note.hidden = valid === 'exterminator';
    }

    const DEFAULT_KEYMAP = {
      left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], jump: ['ArrowUp', 'KeyW'],
      down: ['ArrowDown', 'KeyS'], fire: ['Space', 'KeyJ', 'KeyK'], swap: ['KeyQ', 'KeyE'], pause: ['Escape', 'KeyP'],
    };
    let listeningFor = null;
    settingsCard.addEventListener('click', (e) => {
      const reset = e.target.closest('[data-reset-bindings]');
      if (reset) {
        progress.updateSettings({ keymap: Object.fromEntries(Object.entries(DEFAULT_KEYMAP).map(([k, v]) => [k, [...v]])) });
        $('[data-rebind-note]', settingsCard).textContent = 'Default keys restored.';
        syncKeyButtons();
        onSettingsChanged(progress.settings);
        return;
      }
      const button = e.target.closest('[data-rebind]');
      if (!button) return;
      listeningFor = button.dataset.rebind;
      for (const b of $$('[data-rebind]', settingsCard)) b.classList.toggle('is-listening', b === button);
      $('[data-rebind-note]', settingsCard).textContent = `Press a key for ${button.parentElement.firstElementChild.textContent}.`;
    });
    window.addEventListener('keydown', (e) => {
      if (!listeningFor) return;
      if (e.code === 'Escape') {
        listeningFor = null;
        for (const b of $$('[data-rebind]', settingsCard)) b.classList.remove('is-listening');
        $('[data-rebind-note]', settingsCard).textContent = 'Rebinding cancelled.';
        return;
      }
      if (['Tab', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code)) return;
      const occupied = Object.entries(progress.settings.keymap).find(([action, codes]) => action !== listeningFor && codes.includes(e.code));
      if (occupied) {
        $('[data-rebind-note]', settingsCard).textContent = `${codeLabel(e.code)} is already assigned. Choose another key.`;
        e.preventDefault(); e.stopImmediatePropagation(); return;
      }
      const value = listeningFor === 'pause' ? ['Escape', e.code] : [e.code];
      progress.updateSettings({ keymap: { [listeningFor]: value } });
      listeningFor = null;
      for (const b of $$('[data-rebind]', settingsCard)) b.classList.remove('is-listening');
      $('[data-rebind-note]', settingsCard).textContent = 'Key saved.';
      syncKeyButtons(); onSettingsChanged(progress.settings);
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);

    // Form → saved settings, applied at once.
    settingsCard.addEventListener('change', (e) => {
      const input = e.target;
      if (input.name === 'character') {
        progress.updateSettings({ character: input.value });
        syncCharacterTab();
        return;
      }
      if (input.name === 'difficulty') progress.updateSettings({ difficulty: input.value });
      if (input.name === 'gameSpeed') progress.updateSettings({ gameSpeed: Number(input.value) });
      if (input.name === 'aimAssist') progress.updateSettings({ aimAssist: Number(input.value) });
      if (input.name === 'shake') progress.updateSettings({ shake: input.value === 'on' });
      if (input.name === 'particles') progress.updateSettings({ particles: input.value });
      if (input.name === 'grain') progress.updateSettings({ grain: input.value === 'on' });
      if (input.name === 'crt') progress.updateSettings({ crt: input.value === 'on' });
      if (input.name === 'reduceFlashing') progress.updateSettings({ reduceFlashing: input.value === 'on' });
      if (input.name === 'highContrast') progress.updateSettings({ highContrast: input.value === 'on' });
      if (input.name === 'captions') progress.updateSettings({ captions: input.checked });
      if (input.name === 'autoFire') progress.updateSettings({ autoFire: input.checked });
      if (input.dataset.volume) progress.updateSettings({ volume: { [input.dataset.volume]: Number(input.value) / 100 } });
      if (input.dataset.setting === 'glow') progress.updateSettings({ glow: Number(input.value) / 100 });
      document.body.classList.toggle('high-contrast', progress.settings.highContrast);
      onSettingsChanged(progress.settings);
    });
    // Sliders sound while they move; they are saved when let go ('change').
    settingsCard.addEventListener('input', (e) => {
      const input = e.target;
      if (input.dataset.volume) {
        $(`[data-volume-text="${input.dataset.volume}"]`, settingsCard).textContent = input.value;
        audio.setVolumes({ [input.dataset.volume]: Number(input.value) / 100 });
      } else if (input.hasAttribute('data-custom-difficulty')) {
        const value = Number(input.value);
        $('[data-custom-difficulty-readout]', settingsCard).textContent = String(value);
        $('[data-custom-difficulty-value]', settingsCard).textContent = String(value);
        progress.updateSettings({ difficulty: 'custom', customDifficulty: value });
        for (const radio of $$('input[name="difficulty"]', settingsCard)) radio.checked = radio.value === 'custom';
        onSettingsChanged(progress.settings);
      } else if (input.dataset.setting === 'glow') {
        $('[data-setting-text="glow"]', settingsCard).textContent = input.value;
        progress.updateSettings({ glow: Number(input.value) / 100 }); onSettingsChanged(progress.settings);
      }
    });

    // ── Pictures: snapshots for "how to play", portraits for the cast ──

    let snapshotsPainted = false;
    function paintSnapshots() {
      if (snapshotsPainted) return;
      snapshotsPainted = true;
      for (const canvas of $$('[data-tip]')) {
        const g = canvas.getContext('2d');
        photoBackdrop(g, canvas.width, canvas.height, 7);
        TIPS[canvas.dataset.tip](g, canvas.width, canvas.height);
        photoFinish(g, canvas.width, canvas.height);
      }
    }

    function paintPortraits() {
      // Lock state can change during a session (e.g. clearing The Wall), so
      // check unlocked state on open; each painted or pencil portrait is
      // rendered once and served from the cache.
      for (const canvas of $$('[data-portrait]')) {
        const who = canvas.dataset.portrait;
        const unlocked = who === 'exterminator' || Boolean(S.characters && S.characters.isUnlocked(who, progress));
        drawCachedPortrait(canvas, who, unlocked);
      }
    }

    return {
      show,
      get current() {
        return current;
      },
      get scrapbook() {
        return scrapbook;
      },
      setReady,
      refreshTitle,
      confirmNewGame,
      firstTitleButton,
      showCaption,
      showGamepadToast,
      frame,
      fillResults,
      setMuted,
      syncSettings,
      paintSnapshots,
      paintPortraits,
    };
  };

  // ART: blockout - results item label
  // A small paper label tied to the item's ink drawing, slightly rotated
  // The item on the results card, drawn in ink like a sketch in a notebook:
  // slightly wobbly lines, a little hatching for shade. The canvas is drawn
  // at twice its displayed size so the lines stay crisp.
  function drawResultsItemBlockout(g0, weaponId) {
    const c = g0.canvas;
    if (c.width !== 192) {
      c.width = 192;
      c.height = 104;
    }
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const rng = S.createRng(weaponId === 'web-cutter' ? 4101 : 4102);
    const ink = (a = 0.9) => `rgba(42,31,23,${a})`;
    // A hand-drawn line: a few short segments, each nudged a little.
    const line = (pts, width = 2.4, a = 0.9) => {
      g.strokeStyle = ink(a);
      g.lineWidth = width;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      pts.forEach(([x, y], i) => {
        const jx = x + rng.range(-0.6, 0.6);
        const jy = y + rng.range(-0.6, 0.6);
        if (i === 0) g.moveTo(jx, jy);
        else g.lineTo(jx, jy);
      });
      g.stroke();
    };
    const box = (x, y, w, h, r = 6) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) pts.push([x + r + ((w - 2 * r) * i) / 8, y]);
      pts.push([x + w, y + r], [x + w, y + h - r]);
      for (let i = 8; i >= 0; i--) pts.push([x + r + ((w - 2 * r) * i) / 8, y + h]);
      pts.push([x, y + h - r], [x, y + r], [x + r, y]);
      line(pts);
    };
    const hatch = (x0, y0, x1, y1, step = 5) => {
      g.save();
      g.beginPath();
      g.rect(x0, y0, x1 - x0, y1 - y0);
      g.clip();
      for (let x = x0 - (y1 - y0); x < x1; x += step) line([[x, y1], [x + (y1 - y0), y0]], 1, 0.45);
      g.restore();
    };
    g.save();
    g.translate(96, 52);
    g.rotate(-0.06);
    g.translate(-96, -52);
    if (weaponId === 'web-cutter') {
      // The launcher: body, barrel with a notched muzzle, the drum on top
      // with a blade showing.
      box(28, 50, 86, 26, 6);
      hatch(28, 66, 114, 76);
      box(114, 54, 46, 18, 3);
      line([[160, 54], [160, 58]]);
      line([[160, 62], [160, 66]]);
      line([[160, 69], [160, 72]]);
      line([[56, 50], [56, 76]], 1.6);
      line([[104, 50], [104, 76]], 1.6);
      g.strokeStyle = ink();
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(74, 34, 18, 0, Math.PI * 2);
      g.stroke();
      const star = [];
      for (let k = 0; k <= 8; k++) {
        const a = (k * Math.PI) / 4 - Math.PI / 2;
        const r = k % 2 ? 5 : 13;
        star.push([74 + Math.cos(a) * r, 34 + Math.sin(a) * r]);
      }
      line(star, 1.8);
      // The grip below.
      line([[46, 76], [40, 96], [54, 96], [60, 76]]);
    } else {
      // The sprayer: a fat canister with its pump, the level window, the
      // hose and the wide flat nozzle.
      box(24, 40, 70, 40, 16);
      hatch(24, 66, 94, 80);
      box(38, 52, 40, 12, 4);
      line([[50, 40], [50, 24]]);
      line([[38, 22], [62, 22]]);
      line([[94, 66], [108, 84], [124, 82], [132, 62]], 2.4);
      line([[132, 56], [166, 44], [166, 82], [132, 70], [132, 56]]);
      line([[166, 48], [166, 78]], 1.2, 0.5);
      // A dab of foam at the nozzle.
      g.strokeStyle = ink(0.8);
      g.lineWidth = 1.6;
      for (const [x, y, r] of [[176, 58, 5], [182, 66, 4], [175, 72, 3]]) {
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.stroke();
      }
    }
    g.restore();
  }

  // ── Snapshot painting ──────────────────────────────────────────────

  // A small dark photo of the house: wallpaper, a floorboard line, one warm
  // light. The same lighting idea as a room, at the size of a print.
  function photoBackdrop(g, w, h, seed) {
    const wall = g.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, S.mixHex(P.umber, P.taupe, 0.35));
    wall.addColorStop(0.72, S.mixHex(P.umber, P.taupe, 0.55));
    wall.addColorStop(0.72, P.walnut);
    wall.addColorStop(1, S.mixHex(P.walnut, P.umber, 0.5));
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    // Faint wallpaper stripes, as in the rooms (low contrast).
    const rng = S.createRng(seed);
    for (let x = 6; x < w; x += 18) {
      g.fillStyle = S.rgba(P.linen, rng.range(0.03, 0.06));
      g.fillRect(x, 0, 6, h * 0.72);
    }
    // Ceiling band and floorboard seams.
    g.fillStyle = S.rgba(P.soot, 0.55);
    g.fillRect(0, 0, w, 22);
    g.strokeStyle = S.rgba(P.soot, 0.4);
    g.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      g.beginPath();
      g.moveTo(w / 2 - i * 50, h * 0.72);
      g.lineTo(w / 2 - i * 140, h);
      g.moveTo(w / 2 + i * 50, h * 0.72);
      g.lineTo(w / 2 + i * 140, h);
      g.stroke();
    }
  }

  // Light, vignette and grain over the finished print.
  function photoFinish(g, w, h, lightAt = { x: 0.62, y: 0.3 }) {
    g.save();
    g.globalCompositeOperation = 'soft-light';
    const lamp = g.createRadialGradient(w * lightAt.x, h * lightAt.y, 4, w * lightAt.x, h * lightAt.y, w * 0.8);
    lamp.addColorStop(0, S.rgba(P.amber, 0.75));
    lamp.addColorStop(1, S.rgba(P.amber, 0));
    g.fillStyle = lamp;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    const v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(10,6,4,0.55)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = 0.12;
    g.fillStyle = g.createPattern(S.paint.grainTile(128, 5), 'repeat');
    g.fillRect(0, 0, w, h);
    g.restore();
  }

  // Settle a rig into a natural pose before photographing it.
  function settle(rig, seconds = 0.6) {
    for (let t = 0; t < seconds; t += 1 / 60) rig.update(1 / 60, t + 2);
  }

  function silk(g, x0, y0, x1, y1) {
    g.strokeStyle = S.rgba(P.silk, 0.7);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2 + 3, (y0 + y1) / 2, x1, y1);
    g.stroke();
  }

  // The dart, as the runtime draws it: a bright slug with rings of air.
  function dart(g, x, y, angle) {
    for (let i = 1; i <= 3; i++) {
      g.strokeStyle = `rgba(240,232,214,${0.3 / i})`;
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(x - Math.cos(angle) * i * 16, y - Math.sin(angle) * i * 16, 3 + i * 2, 6 + i * 2.5, angle, 0, Math.PI * 2);
      g.stroke();
    }
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    const body = g.createLinearGradient(-18, 0, 8, 0);
    body.addColorStop(0, 'rgba(255,240,210,0)');
    body.addColorStop(1, 'rgba(255,248,230,0.95)');
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(-5, 0, 14, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    S.light.glow(g, x, y, 26, '#FFF1D6', 0.5);
  }

  function spark(g, x, y, size) {
    g.save();
    g.globalCompositeOperation = 'screen';
    g.fillStyle = S.rgba(P.dawn, 0.95);
    g.beginPath();
    g.moveTo(x, y - size);
    g.quadraticCurveTo(x, y, x + size, y);
    g.quadraticCurveTo(x, y, x, y + size);
    g.quadraticCurveTo(x, y, x - size, y);
    g.quadraticCurveTo(x, y, x, y - size);
    g.fill();
    g.restore();
  }

  function stillHero(x, y, { aim = -Math.PI / 2, facing = 1, expression = 'neutral', airborne = false, look = { x: 0, y: -1 } } = {}) {
    const hero = new S.Hero(x, y);
    hero.aim = aim;
    hero.facing = facing;
    hero.time = 1.3;
    hero.nextBlink = 99;
    hero.feel(expression, 9);
    hero.look = look;
    if (airborne) {
      hero.onGround = false;
      hero.lastGroundY = y + 70;
    }
    return hero;
  }

  const TIPS = {
    // A spider on its thread, a dart cutting the silk just above it.
    snip(g, w) {
      const spider = new S.spiders.StringSpider({ x: w * 0.56, ceiling: 22, targetY: 150, seed: 12 });
      spider.rig.y = 150;
      spider.rig.scale = 0.78;
      settle(spider.rig);
      const end = spider.silkEnd();
      silk(g, spider.anchorX, 22, end.x + 4, 70);
      silk(g, end.x + 6, 84, end.x, end.y);
      spider.rig.draw(g);
      dart(g, w * 0.5, 80, -0.25);
      spark(g, end.x + 5, 77, 12);
      S.light.glow(g, spider.rig.eyePoint().x, spider.rig.eyePoint().y, 16, P.spiderEye, 0.5);
    },

    // Coming down boots-first on a hatchling.
    stomp(g, w, h) {
      const hatch = new S.spiders.Hatchling({ x: w * 0.5, y: h * 0.86, seed: 41 });
      hatch.rig.scale = 0.55;
      hatch.rig.heading = Math.PI * 0.95;
      hatch.rig.vx = -40;
      settle(hatch.rig, 0.3);
      hatch.rig.draw(g);
      g.save();
      g.translate(w * 0.5, h * 0.62);
      g.scale(0.62, 0.62);
      stillHero(0, 0, { aim: -0.7, expression: 'determined', airborne: true, look: { x: 0, y: 1 } }).draw(g);
      g.restore();
      // Motion lines above the boots.
      g.strokeStyle = S.rgba(P.bone, 0.35);
      g.lineWidth = 2;
      for (const dx of [-26, 0, 26]) {
        g.beginPath();
        g.moveTo(w * 0.5 + dx, h * 0.12);
        g.lineTo(w * 0.5 + dx, h * 0.24);
        g.stroke();
      }
    },

    // A spider overhead, an egg on its way down, a hero who has noticed.
    egg(g, w, h) {
      const spider = new S.spiders.StringSpider({ x: w * 0.42, ceiling: 22, targetY: 70, seed: 33 });
      spider.rig.y = 70;
      spider.rig.scale = 0.62;
      settle(spider.rig);
      silk(g, spider.anchorX, 22, spider.silkEnd().x, spider.silkEnd().y);
      spider.rig.draw(g);
      const egg = new S.spiders.EggSac({ x: w * 0.47, y: h * 0.42, mode: 'falling', seed: 3 });
      g.save();
      g.translate(egg.x, egg.y);
      g.scale(0.7, 0.7);
      g.translate(-egg.x, -egg.y);
      egg.draw(g);
      g.restore();
      g.strokeStyle = S.rgba(P.bone, 0.3);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(egg.x, egg.y - 22);
      g.lineTo(egg.x, egg.y - 44);
      g.stroke();
      g.save();
      g.translate(w * 0.52, h * 0.97);
      g.scale(0.5, 0.5);
      stillHero(0, 0, { aim: -2.0, facing: -1, expression: 'surprised', look: { x: -0.3, y: -1 } }).draw(g);
      g.restore();
    },
  };

  // ── Cast: four painted oval portraits with brass plates, cached once ──
  // Both the Settings Character tab and the Free Play map strip pull from
  // this cache so each portrait (painted or locked pencil) is painted once.

  const PORTRAIT_W = 220;
  const PORTRAIT_H = 260;
  const OVAL = { cx: 110, cy: 108, rx: 80, ry: 90 };
  const portraitCache = new Map();
  let portraitFontsReady = false;
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      portraitFontsReady = true;
      portraitCache.clear();
    });
  }

  // Bust framing per character so all four faces sit on the same eye line
  // inside the oval while showing their signature headgear and carried item.
  const PORTRAIT_POSE = {
    exterminator: { tx: 96, ty: 244, scale: 0.9, aim: -1.1, expression: 'neutral', look: { x: 0.12, y: 0.12 } },
    kid: { tx: 95, ty: 242, scale: 0.98, aim: -0.45, expression: 'neutral', look: { x: 0.16, y: 0.08 } },
    heir: { tx: 104, ty: 242, scale: 0.84, aim: -0.65, expression: 'neutral', look: { x: 0.14, y: 0.1 } },
    hunter: { tx: 90, ty: 237, scale: 0.82, aim: -0.78, expression: 'neutral', look: { x: 0.16, y: 0.08 }, emf: true },
  };

  function posePortraitHero(who) {
    const p = PORTRAIT_POSE[who] || PORTRAIT_POSE.exterminator;
    const hero = stillHero(0, 0, {
      aim: p.aim,
      facing: 1,
      expression: p.expression,
      look: p.look,
    });
    hero.applyCharacter(who, S.characters?.get(who)?.passive || null);
    if (p.emf) {
      hero.emfStrength = 0.68;
      hero.emfPulse = 0.88;
    }
    return { hero, pose: p };
  }

  // Character-specific painterly room backdrop inside the oval frame.
  function portraitBackdrop(g, who) {
    const { cx, cy, rx, ry } = OVAL;
    const x0 = cx - rx - 4;
    const y0 = cy - ry - 4;
    const bw = (rx + 4) * 2;
    const bh = (ry + 4) * 2;

    const themes = {
      exterminator: {
        top: S.mixHex(P.umber, P.walnut, 0.45),
        mid: S.mixHex(P.walnut, P.taupe, 0.4),
        bot: P.umber,
        stripe: P.linen,
        glow: P.amber,
        glowAt: [0.76, 0.34],
        accent: P.ember,
      },
      kid: {
        top: S.mixHex(P.soot, P.moon, 0.28),
        mid: S.mixHex(P.umber, P.moon, 0.34),
        bot: S.mixHex(P.umber, P.walnut, 0.45),
        stripe: P.moon,
        glow: P.amber,
        glowAt: [0.78, 0.64],
        accent: P.dawn,
      },
      heir: {
        top: S.mixHex(P.walnut, P.moss, 0.38),
        mid: S.mixHex(P.oak, P.moss, 0.42),
        bot: P.walnut,
        stripe: P.bone,
        glow: P.dawn,
        glowAt: [0.28, 0.28],
        accent: P.amber,
      },
      hunter: {
        top: S.mixHex(P.soot, P.plum, 0.36),
        mid: S.mixHex(P.umber, P.plum, 0.34),
        bot: P.soot,
        stripe: P.moon,
        glow: P.moon,
        glowAt: [0.26, 0.28],
        accent: S.mixHex(P.goo, P.bone, 0.42),
      },
    };
    const th = themes[who] || themes.exterminator;

    // Warm dark wallpaper vertical gradient.
    const bg = g.createLinearGradient(0, y0, 0, y0 + bh);
    bg.addColorStop(0, th.top);
    bg.addColorStop(0.65, th.mid);
    bg.addColorStop(1, th.bot);
    g.fillStyle = bg;
    g.fillRect(x0, y0, bw, bh);

    // Low-contrast wallpaper stripes & painterly dabs (ART-DIRECTION §4).
    const rng = S.createRng(701 + who.length * 37);
    for (let x = x0 + 6; x < x0 + bw; x += 18) {
      g.fillStyle = S.rgba(th.stripe, rng.range(0.03, 0.065));
      g.fillRect(x, y0, 6, bh);
    }
    for (let i = 0; i < 42; i++) {
      const dx = x0 + rng.next() * bw;
      const dy = y0 + rng.next() * bh;
      g.fillStyle = S.shade(th.mid, rng.range(-0.22, 0.18), rng.range(0.06, 0.14));
      g.beginPath();
      g.ellipse(dx, dy, rng.range(8, 22), rng.range(2.5, 6), rng.range(-0.4, 0.4), 0, Math.PI * 2);
      g.fill();
    }

    // Soft room lamp / moonlight pool behind the silhouette.
    const gx = x0 + bw * th.glowAt[0];
    const gy = y0 + bh * th.glowAt[1];
    const pool = g.createRadialGradient(gx, gy, 4, gx, gy, bw * 0.72);
    pool.addColorStop(0, S.rgba(th.glow, 0.42));
    pool.addColorStop(0.55, S.rgba(th.glow, 0.14));
    pool.addColorStop(1, S.rgba(th.glow, 0));
    g.fillStyle = pool;
    g.fillRect(x0, y0, bw, bh);

    // Subtle floating dust motes in the background light.
    for (let i = 0; i < 10; i++) {
      const mx = x0 + rng.range(18, bw - 18);
      const my = y0 + rng.range(18, bh - 24);
      g.fillStyle = S.rgba(P.bone, rng.range(0.18, 0.45));
      g.beginPath();
      g.arc(mx, my, rng.range(0.9, 1.8), 0, Math.PI * 2);
      g.fill();
    }
  }

  // Painted portrait inside an antique bevelled brass oval frame with an
  // engraved brass name plate mounted below it.
  function renderPaintedPortrait(who) {
    const canvas = S.makeCanvas(PORTRAIT_W, PORTRAIT_H);
    const g = canvas.getContext('2d');
    const { cx, cy, rx, ry } = OVAL;

    // 1. Soft drop shadow beneath the oval medallion (cached once).
    g.save();
    g.filter = 'blur(7px)';
    g.fillStyle = 'rgba(22, 14, 8, 0.42)';
    g.beginPath();
    g.ellipse(cx + 3, cy + 7, rx + 7, ry + 7, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.roundRect(17, 204, 190, 38, 7);
    g.fill();
    g.restore();

    // 2. Decorative antique brass hanging loop at 12 o'clock.
    g.strokeStyle = S.shadeHex(P.brass, -0.32);
    g.lineWidth = 4.5;
    g.beginPath();
    g.arc(cx, cy - ry - 6, 8, Math.PI * 0.9, Math.PI * 2.1);
    g.stroke();
    g.strokeStyle = S.mixHex(P.brass, P.bone, 0.42);
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(cx - 0.5, cy - ry - 6.5, 8, Math.PI * 1.1, Math.PI * 1.85);
    g.stroke();

    // 3. Clipped portrait painting inside the oval.
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    g.clip();

    portraitBackdrop(g, who);

    const { hero, pose } = posePortraitHero(who);
    g.save();
    g.translate(pose.tx, pose.ty);
    g.scale(pose.scale, pose.scale);
    hero.draw(g);
    g.restore();

    // Character-specific light touch inside the oval (torch bloom / EMF glint).
    if (who === 'kid') {
      S.light.glow(g, 148, 147, 56, P.amber, 0.36);
      S.light.glow(g, 146, 147, 22, P.bone, 0.34);
    } else if (who === 'hunter') {
      S.light.glow(g, 134, 154, 34, S.mixHex(P.goo, P.bone, 0.55), 0.44);
    }

    // Warm key-light soft-light wash, deep bevel vignette & film grain.
    g.save();
    g.globalCompositeOperation = 'soft-light';
    const key = g.createRadialGradient(cx - rx * 0.45, cy - ry * 0.52, 6, cx, cy, ry * 1.45);
    key.addColorStop(0, S.rgba(P.dawn, 0.62));
    key.addColorStop(0.65, S.rgba(P.amber, 0.16));
    key.addColorStop(1, S.rgba(P.umber, 0.25));
    g.fillStyle = key;
    g.fillRect(0, 0, PORTRAIT_W, PORTRAIT_H);
    g.restore();

    // Deep recessed oval bezel inner shadow.
    g.save();
    g.filter = 'blur(8px)';
    g.strokeStyle = 'rgba(14, 9, 6, 0.72)';
    g.lineWidth = 16;
    g.beginPath();
    g.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    // Subtle film grain over the painted portrait.
    g.save();
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = 0.11;
    g.fillStyle = g.createPattern(S.paint.grainTile(128, 17 + who.length * 5), 'repeat');
    g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    g.restore();
    g.restore();

    // 4. Multi-layered antique bevelled brass oval frame.
    const outerBronze = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    outerBronze.addColorStop(0, S.mixHex(P.brass, P.bone, 0.38));
    outerBronze.addColorStop(0.28, P.brass);
    outerBronze.addColorStop(0.55, S.shadeHex(P.brass, -0.45));
    outerBronze.addColorStop(0.8, S.mixHex(P.brass, P.bone, 0.22));
    outerBronze.addColorStop(1, S.shadeHex(P.brass, -0.58));

    // Dark outer edge lip.
    g.strokeStyle = S.shadeHex(P.brass, -0.62);
    g.lineWidth = 12;
    g.beginPath();
    g.ellipse(cx, cy, rx + 2.5, ry + 2.5, 0, 0, Math.PI * 2);
    g.stroke();

    // Main brushed brass oval moulding.
    g.strokeStyle = outerBronze;
    g.lineWidth = 8.5;
    g.beginPath();
    g.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
    g.stroke();

    // Specular upper-left bevel catch-light along the moulding.
    g.strokeStyle = S.rgba(P.bone, 0.52);
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(cx, cy, rx + 4.4, ry + 4.4, 0, Math.PI * 0.92, Math.PI * 1.72);
    g.stroke();

    // Engraved dark inner groove + fine gold inner lip.
    g.strokeStyle = 'rgba(38, 24, 10, 0.72)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(cx, cy, rx - 1.6, ry - 1.6, 0, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = S.rgba(P.bone, 0.35);
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(cx, cy, rx - 0.2, ry - 0.2, 0, 0, Math.PI * 2);
    g.stroke();

    // Small decorative brass rosette studs at top, left, right of the frame.
    for (const [sx, sy] of [[cx, cy - ry - 2], [cx - rx - 2, cy], [cx + rx + 2, cy]]) {
      g.fillStyle = S.shadeHex(P.brass, -0.45);
      g.beginPath();
      g.arc(sx, sy, 3.8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = S.mixHex(P.brass, P.bone, 0.45);
      g.beginPath();
      g.arc(sx - 0.8, sy - 0.8, 2, 0, Math.PI * 2);
      g.fill();
    }

    // 5. Engraved brass name plate mounted over the bottom of the oval.
    const px = 14;
    const py = 198;
    const pw = 192;
    const ph = 38;

    const plateGrad = g.createLinearGradient(px, py, px + pw, py + ph * 0.4);
    plateGrad.addColorStop(0, S.shadeHex(P.brass, -0.34));
    plateGrad.addColorStop(0.24, S.mixHex(P.brass, P.bone, 0.38));
    plateGrad.addColorStop(0.52, P.brass);
    plateGrad.addColorStop(0.76, S.mixHex(P.brass, P.bone, 0.44));
    plateGrad.addColorStop(1, S.shadeHex(P.brass, -0.4));

    g.fillStyle = plateGrad;
    g.beginPath();
    g.roundRect(px, py, pw, ph, 7);
    g.fill();

    // Plate top highlight & bottom bevel border.
    g.strokeStyle = S.shadeHex(P.brass, -0.58);
    g.lineWidth = 1.6;
    g.stroke();
    g.strokeStyle = S.rgba(P.bone, 0.58);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(px + 6, py + 1.8);
    g.lineTo(px + pw - 6, py + 1.8);
    g.stroke();

    // Recessed dark engraved hairline inside the plate.
    g.strokeStyle = 'rgba(46, 30, 12, 0.42)';
    g.lineWidth = 1;
    g.beginPath();
    g.roundRect(px + 5, py + 4.5, pw - 10, ph - 9, 4);
    g.stroke();

    // Two tiny slotted brass screws at left and right ends.
    for (const sx of [px + 13, px + pw - 13]) {
      const sy = py + ph / 2;
      const sg = g.createRadialGradient(sx - 1.5, sy - 1.5, 0.5, sx, sy, 4.5);
      sg.addColorStop(0, S.mixHex(P.brass, P.bone, 0.55));
      sg.addColorStop(1, S.shadeHex(P.brass, -0.52));
      g.fillStyle = sg;
      g.beginPath();
      g.arc(sx, sy, 4.2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(40, 24, 8, 0.72)';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(sx - 2.4, sy - 1.4);
      g.lineTo(sx + 2.4, sy + 1.4);
      g.stroke();
    }

    // Engraved character name on the brass plate (shrunk gently if needed).
    const label = S.characters?.get(who)?.name || who;
    const maxTextW = pw - 42;
    let fontSize = 17;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${fontSize}px Fraunces, Georgia, serif`;
    while (g.measureText(label).width > maxTextW && fontSize > 12) {
      fontSize -= 0.5;
      g.font = `700 ${fontSize}px Fraunces, Georgia, serif`;
    }
    const ty = py + ph / 2 + 1;
    g.fillStyle = 'rgba(255, 242, 200, 0.52)';
    g.fillText(label, cx, ty + 1.2);
    g.fillStyle = '#33210E';
    g.fillText(label, cx, ty);

    return canvas;
  }

  // Locked character portrait: the real character look rendered off-screen
  // and converted to graphite hatching inside a hand-drawn pencil oval.
  function renderPencilPortrait(who) {
    const canvas = S.makeCanvas(PORTRAIT_W, PORTRAIT_H);
    const colour = S.makeCanvas(PORTRAIT_W, PORTRAIT_H);
    const c = colour.getContext('2d');
    const { cx, cy, rx, ry } = OVAL;

    c.save();
    c.beginPath();
    c.ellipse(cx, cy, rx - 3, ry - 3, 0, 0, Math.PI * 2);
    c.clip();
    const { hero, pose } = posePortraitHero(who);
    c.save();
    c.translate(pose.tx, pose.ty);
    c.scale(pose.scale, pose.scale);
    hero.draw(c);
    c.restore();
    c.restore();

    const g = canvas.getContext('2d');
    pencil(g, colour, who.length * 19 + 7);

    // Hand-drawn double-pass graphite pencil oval frame (no empty dashed box:
    // the card's own handwritten pencil name and unlock condition sit right
    // beneath a delicate hand-ruled graphite line).
    const ovalPts = S.paint.ellipsePoints(cx, cy, rx, ry, 36);
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(58, 54, 50, 0.72)';
    g.lineWidth = 2.2;
    S.paint.wobblyPath(g, ovalPts, { wobble: 1.5, step: 14, seed: 31 + who.length });
    g.stroke();
    g.strokeStyle = 'rgba(58, 54, 50, 0.34)';
    g.lineWidth = 1.3;
    S.paint.wobblyPath(g, ovalPts, { wobble: 2.1, step: 14, seed: 53 + who.length });
    g.stroke();

    // Soft graphite flourish line beneath the oval where the name sits.
    g.strokeStyle = 'rgba(66, 62, 56, 0.42)';
    g.lineWidth = 1.5;
    S.paint.wobblyPath(g, [[46, 206], [174, 206]], { wobble: 0.9, step: 18, seed: 71 + who.length, closed: false });
    g.stroke();
    g.restore();

    return canvas;
  }

  function getCachedPortrait(who, unlocked) {
    const key = `${who}:${unlocked ? 'painted' : 'pencil'}:${portraitFontsReady ? 1 : 0}`;
    let cached = portraitCache.get(key);
    if (!cached) {
      cached = unlocked ? renderPaintedPortrait(who) : renderPencilPortrait(who);
      portraitCache.set(key, cached);
    }
    return cached;
  }

  function drawCachedPortrait(canvas, who, unlocked) {
    const src = getCachedPortrait(who, Boolean(unlocked));
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, canvas.width, canvas.height);
  }

  S.portraits = {
    width: PORTRAIT_W,
    height: PORTRAIT_H,
    get: getCachedPortrait,
    draw: drawCachedPortrait,
  };

  /*
   * Colour → pencil. Dark areas become graphite tone and hatching, edges
   * (where the outline or a colour change is) become firm lines, and a
   * second, slightly shifted pass of the lines gives the sketchy double
   * stroke of a quick drawing.
   */
  function pencil(g, colour, seed) {
    const w = colour.width;
    const h = colour.height;
    const src = colour.getContext('2d').getImageData(0, 0, w, h).data;
    const lum = new Float32Array(w * h);
    const alpha = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      alpha[i] = src[i * 4 + 3] / 255;
      lum[i] = (0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2]) / 255;
    }
    const lines = g.createImageData(w, h);
    const out = lines.data;
    const rng = S.createRng(seed);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : alpha[y * w + x]);
    const lumAt = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 1 : lum[y * w + x] * alpha[y * w + x] + (1 - alpha[y * w + x]));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        // Outline: inside, next to outside.
        const a = alpha[i];
        const edgeA = a > 0.5 && (at(x - 1, y) < 0.5 || at(x + 1, y) < 0.5 || at(x, y - 1) < 0.5 || at(x, y + 1) < 0.5) ? 1 : 0;
        // Interior lines: where brightness jumps (Sobel).
        const gx = lumAt(x + 1, y - 1) + 2 * lumAt(x + 1, y) + lumAt(x + 1, y + 1) - lumAt(x - 1, y - 1) - 2 * lumAt(x - 1, y) - lumAt(x - 1, y + 1);
        const gy = lumAt(x - 1, y + 1) + 2 * lumAt(x, y + 1) + lumAt(x + 1, y + 1) - lumAt(x - 1, y - 1) - 2 * lumAt(x, y - 1) - lumAt(x + 1, y - 1);
        const edgeL = S.clamp((Math.hypot(gx, gy) - 0.35) * 1.4, 0, 1) * a;
        // Tone: darker colour, more graphite; hatched on the diagonal.
        const dark = (1 - lum[i]) * a;
        const hatch = (x + y) % 6 < 1.4 ? 1 : 0;
        const tone = dark * 0.16 + (dark > 0.45 ? hatch * 0.32 * dark : 0);
        const ink = Math.max(edgeA * 0.92, edgeL * 0.7, tone * 0.85) * (0.82 + rng.next() * 0.36);
        out[i * 4] = 52;
        out[i * 4 + 1] = 48;
        out[i * 4 + 2] = 46;
        out[i * 4 + 3] = Math.round(S.clamp(ink, 0, 1) * 255);
      }
    }
    const layer = S.makeCanvas(w, h);
    layer.getContext('2d').putImageData(lines, 0, 0);
    g.clearRect(0, 0, w, h);
    g.globalAlpha = 0.95;
    g.drawImage(layer, 0, 0);
    g.globalAlpha = 0.38;
    g.drawImage(layer, 1.5, -1); // the second, quicker pass
    g.globalAlpha = 1;
  }
})();
