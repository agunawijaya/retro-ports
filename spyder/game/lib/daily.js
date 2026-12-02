/*
 * Spyder — the Daily Job (prompt 24 L4).
 *
 * Once Free Play is open, the title card offers a Daily Job: the date seeds
 * one room and one modifier, so two people play the same job on the same day.
 * Any unlocked character, no upgrades (fair), weapon finishes allowed,
 * unlimited tries; the best of the day counts.
 *
 * The board card keeps the last 14 days (date, room, modifier, score,
 * character) plus a personal best per modifier, and shows a short job code
 * (e.g. `KIT-HATCH-1203`) so two people can compare the same job by hand.
 */
(function () {
  'use strict';

  const S = window.Spyder;

  const MODIFIERS = [
    { id: 'lights-out', label: 'Lights Out', code: 'DARK', note: "the room's lights at 40 %, the head lamp on" },
    { id: 'hatch-season', label: 'Hatchling Season', code: 'HATCH', note: 'egg sacs ×2' },
    { id: 'foam-only', label: 'Foam Only', code: 'FOAM', note: 'only the Foam Spray' },
    { id: 'glass-cannon', label: 'Glass Cannon', code: 'GLAS', note: 'one hit ends the run' },
    { id: 'rush', label: 'Rush Job', code: 'RUSH', note: 'spawns ×1.4, time bonus ×2' },
    { id: 'tidy-up', label: 'Tidy Up', code: 'TIDY', note: 'silk threshold 100 %' },
  ];

  const ROOM_CODES = {
    'front-porch': 'POR', 'living-room': 'LIV', 'family-room': 'FAM', 'kitchen': 'KIT',
    'dining-room': 'DIN', 'downstairs-bathroom': 'DBA', 'upstairs-hallway': 'HAL', 'master-bedroom': 'MAS',
    'kids-bedroom': 'KID', 'study': 'STU', 'upstairs-bathroom': 'UBA', 'attic': 'ATT',
    'basement': 'BAS', 'greenhouse': 'GRE', 'the-wall': 'WAL',
  };

  // FNV-1a: a tiny deterministic hash so a date always picks the same job.
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  // The room + modifier the given date seeds, plus the job code and labels.
  function forDate(dateString) {
    const rooms = (S.rooms && S.rooms.HOUSE) || [];
    const h = hash(String(dateString));
    const room = rooms[h % rooms.length] || { id: 'kitchen', name: 'Kitchen' };
    const modifier = MODIFIERS[(h >>> 8) % MODIFIERS.length];
    const mmdd = String(dateString).slice(5, 10).replace('-', '');
    return {
      date: String(dateString),
      roomId: room.id,
      roomLabel: room.name,
      modifier: modifier.id,
      modifierLabel: modifier.label,
      code: `${ROOM_CODES[room.id] || 'KIT'}-${modifier.code}-${mmdd}`,
    };
  }

  // The job currently staged (set when a daily run starts, cleared on leave).
  let active = null;

  function setActive(job) {
    active = job || null;
  }
  function activeModifier() {
    return active ? active.modifier : null;
  }
  function activeJob() {
    return active;
  }
  function clearActive() {
    active = null;
    const line = document.querySelector('[data-daily-line]');
    if (line) line.hidden = true;
  }

  // Called by the runtime's begin() after resetRoom (every run). It writes the
  // red work-order line for a daily job (or hides it), then applies the real
  // modifier effect by mutating the live rules object.
  function applyModifier(world) {
    const line = document.querySelector('[data-daily-line]');
    if (line) {
      if (active) {
        line.hidden = false;
        const roomEl = line.querySelector('[data-daily-room]');
        const modEl = line.querySelector('[data-daily-modifier]');
        if (roomEl) roomEl.textContent = active.roomLabel;
        if (modEl) modEl.textContent = active.modifierLabel;
      } else {
        line.hidden = true;
      }
    }
    if (!world || !active) return;
    const mod = active.modifier;
    if (mod === 'rush' && world.rules && Array.isArray(world.rules.spawnInterval)) {
      world.rules.spawnInterval = world.rules.spawnInterval.map((v) => v / 1.4);
    }
    if (mod === 'tidy-up' && world.rules) {
      world.rules.webGoal = 1.0;
    }
  }

  // Darken a colour (hex or rgba) toward black — used by Lights Out.
  function dimColor(color, factor) {
    const f = S.clamp(factor, 0, 1);
    const str = String(color).trim();
    let r;
    let g;
    let b;
    if (str.startsWith('#')) {
      const c = S.hexToRgb(str);
      r = c.r; g = c.g; b = c.b;
    } else {
      const m = str.match(/rgba?\(([^)]+)\)/);
      if (!m) return color;
      const parts = m[1].split(',').map((x) => parseFloat(x));
      r = parts[0]; g = parts[1]; b = parts[2];
    }
    return `rgba(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)},1)`;
  }

  // ── The Daily board card ────────────────────────────────────────────

  function card() {
    return document.querySelector('[data-card="daily"]');
  }

  function boardEl() {
    return card()?.querySelector('[data-daily-board]');
  }

  function fmtDate(date) {
    return `${date.slice(0, 4)}-${date.slice(5, 7)}-${date.slice(8, 10)}`;
  }

  // ── Painted chalkboard on a wooden stand (A1) ───────────────────────

  let cachedStand = null;

  function ensureStand() {
    const host = card();
    if (!host) return;
    let c = host.querySelector('.daily-stand');
    if (!c) {
      c = S.makeCanvas(1220, 1020);
      c.className = 'daily-stand';
      c.setAttribute('aria-hidden', 'true');
      host.insertBefore(c, host.firstChild);
    }
    if (!cachedStand) {
      cachedStand = S.makeCanvas(1220, 1020);
      paintChalkboardStand(cachedStand);
    }
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(cachedStand, 0, 0);
  }

  function paintChalkboardStand(canvas) {
    const P = S.palette;
    const g = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;

    // Board rectangle inside the 1220 × 1020 easel canvas (matches .card--daily).
    const bx = 90;
    const by = 82;
    const bw = 1040;
    const bh = 796;

    // 1. Floor contact shadows beneath the three easel legs.
    S.paint.softShadow(g, bx + 68, H - 22, 62, 12, 0.62, P.soot);
    S.paint.softShadow(g, bx + bw - 68, H - 22, 62, 12, 0.62, P.soot);
    S.paint.softShadow(g, cx, H - 36, 48, 9, 0.44, P.soot);

    // 2. Rear easel support leg peeking behind center bottom.
    S.paint.paintShape(g, [
      [cx - 18, by + bh - 20],
      [cx + 18, by + bh - 20],
      [cx + 15, H - 36],
      [cx - 15, H - 36],
    ], {
      color: P.umber,
      lightDir: { x: -0.4, y: -0.9 },
      light: 0.14,
      shadow: 0.45,
      strokes: 10,
      strokeAngle: Math.PI / 2,
      wobble: 0.8,
      seed: 2450,
    });

    // 3. Top easel A-frame apex rising behind the upper rim of the board.
    S.paint.paintShape(g, [
      [cx - 28, 22],
      [cx + 28, 22],
      [cx + 46, by + 16],
      [cx - 46, by + 16],
    ], {
      color: P.walnut,
      lightDir: { x: -0.35, y: -0.9 },
      light: 0.22,
      shadow: 0.4,
      strokes: 12,
      strokeAngle: Math.PI / 2,
      wobble: 0.9,
      seed: 2451,
    });
    // Brass hinge bolt at the easel apex.
    g.fillStyle = P.brass;
    g.beginPath();
    g.arc(cx, 50, 8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = P.walnut;
    g.beginPath();
    g.arc(cx, 50, 3.2, 0, Math.PI * 2);
    g.fill();

    // 4. Two slanted wooden front easel legs + lower horizontal stretcher bar.
    S.paint.paintShape(g, [
      [bx + 92, by + bh - 12],
      [bx + 132, by + bh - 12],
      [bx + 84, H - 22],
      [bx + 44, H - 22],
    ], {
      color: P.oak,
      lightDir: { x: -0.5, y: -0.85 },
      light: 0.24,
      shadow: 0.42,
      strokes: 12,
      strokeAngle: 1.45,
      wobble: 0.85,
      seed: 2452,
    });
    S.paint.paintShape(g, [
      [bx + bw - 132, by + bh - 12],
      [bx + bw - 92, by + bh - 12],
      [bx + bw - 44, H - 22],
      [bx + bw - 84, H - 22],
    ], {
      color: P.oak,
      lightDir: { x: -0.5, y: -0.85 },
      light: 0.2,
      shadow: 0.44,
      strokes: 12,
      strokeAngle: -1.45,
      wobble: 0.85,
      seed: 2453,
    });
    // Crossbar brace joining the two easel legs.
    S.paint.paintShape(g, S.paint.rectPoints(bx + 76, H - 72, bw - 152, 22), {
      color: P.walnut,
      lightDir: { x: 0, y: -1 },
      light: 0.2,
      shadow: 0.42,
      strokes: 10,
      strokeAngle: 0,
      wobble: 0.8,
      seed: 2454,
    });

    // 5. Drop shadow behind the chalkboard frame.
    g.save();
    g.fillStyle = S.rgba(P.soot, 0.62);
    g.beginPath();
    g.roundRect(bx + 10, by + 18, bw, bh, 8);
    g.fill();
    g.restore();

    // 6. Heavy bevelled oak-and-walnut chalkboard frame.
    S.paint.paintShape(g, S.paint.roundedRectPoints(bx, by, bw, bh, 8), {
      color: S.mixHex(P.oak, P.walnut, 0.42),
      lightDir: { x: -0.35, y: -0.92 },
      light: 0.26,
      shadow: 0.42,
      strokes: 14,
      strokeAngle: 0,
      wobble: 1.0,
      seed: 2455,
      rim: 0.26,
      rimColor: P.linen,
      innerShadow: 0.42,
    });

    // Mitered frame corner seams & antique brass corner brackets.
    const frameW = 24;
    g.strokeStyle = S.rgba(P.soot, 0.42);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(bx, by); g.lineTo(bx + frameW, by + frameW);
    g.moveTo(bx + bw, by); g.lineTo(bx + bw - frameW, by + frameW);
    g.moveTo(bx, by + bh); g.lineTo(bx + frameW, by + bh - frameW);
    g.moveTo(bx + bw, by + bh); g.lineTo(bx + bw - frameW, by + bh - frameW);
    g.stroke();

    // 7. Dark pine-green chalkboard slate surface inside the wooden frame.
    const sx = bx + frameW;
    const sy = by + frameW;
    const sw = bw - frameW * 2;
    const sh = bh - frameW * 2;
    const slate = S.mixHex(P.moss, P.soot, 0.72);
    S.paint.paintShape(g, S.paint.rectPoints(sx, sy, sw, sh), {
      color: slate,
      lightDir: { x: -0.35, y: -0.9 },
      light: 0.14,
      shadow: 0.34,
      strokes: 12,
      strokeAngle: -0.25,
      strokeSize: 1.4,
      variance: 0.08,
      wobble: 0.5,
      seed: 2456,
      rim: 0,
      innerShadow: 0.55,
    });

    // Dusty wiped-eraser chalk clouds & faint vertical chalk streaks across the slate.
    const rng = S.createRng(2457);
    g.save();
    g.beginPath();
    g.rect(sx, sy, sw, sh);
    g.clip();
    for (let i = 0; i < 16; i++) {
      const cx0 = sx + rng.range(80, sw - 80);
      const cy0 = sy + rng.range(70, sh - 70);
      const rx = rng.range(70, 175);
      const ry = rng.range(24, 62);
      const ang = rng.range(-0.45, 0.45);
      const cloud = g.createRadialGradient(cx0, cy0, 8, cx0, cy0, rx);
      cloud.addColorStop(0, S.rgba(P.bone, rng.range(0.025, 0.055)));
      cloud.addColorStop(1, S.rgba(P.bone, 0));
      g.save();
      g.translate(cx0, cy0);
      g.rotate(ang);
      g.scale(1, ry / rx);
      g.fillStyle = cloud;
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    // Fine chalk dust settled near the bottom ledge of the slate.
    const dustG = g.createLinearGradient(0, sy + sh - 34, 0, sy + sh);
    dustG.addColorStop(0, S.rgba(P.bone, 0));
    dustG.addColorStop(1, S.rgba(P.bone, 0.13));
    g.fillStyle = dustG;
    g.fillRect(sx, sy + sh - 34, sw, 34);
    g.restore();

    // Inner bevel shadow around the slate recess.
    g.strokeStyle = S.rgba(P.soot, 0.65);
    g.lineWidth = 3;
    g.strokeRect(sx + 1.5, sy + 1.5, sw - 3, sh - 3);

    // 8. Protruding wooden chalk tray ledge along the bottom of the chalkboard.
    const trayY = by + bh - 14;
    S.paint.paintShape(g, S.paint.roundedRectPoints(bx - 16, trayY, bw + 32, 30, 5), {
      color: P.oak,
      lightDir: { x: 0, y: -1 },
      light: 0.3,
      shadow: 0.44,
      strokes: 12,
      strokeAngle: 0,
      wobble: 0.7,
      seed: 2458,
      rim: 0.32,
      rimColor: P.bone,
      innerShadow: 0.3,
    });
    // Cast shadow beneath the chalk tray ledge.
    g.fillStyle = S.rgba(P.soot, 0.42);
    g.fillRect(bx - 10, trayY + 29, bw + 20, 8);

    // Painted sticks of dusty chalk resting on the chalk tray (left side).
    const chalkSticks = [
      { x: bx + 98, y: trayY - 5, w: 66, h: 11, rot: -0.04, col: P.bone },
      { x: bx + 178, y: trayY - 4, w: 38, h: 10, rot: 0.06, col: S.mixHex(P.dawn, P.bone, 0.55) },
      { x: bx + 230, y: trayY - 5, w: 52, h: 10, rot: -0.02, col: P.linen },
    ];
    for (const ch of chalkSticks) {
      g.save();
      g.translate(ch.x, ch.y);
      g.rotate(ch.rot);
      g.fillStyle = S.rgba(P.soot, 0.38);
      g.fillRect(2, 4, ch.w, ch.h);
      const cg = g.createLinearGradient(0, 0, 0, ch.h);
      cg.addColorStop(0, ch.col);
      cg.addColorStop(1, S.mixHex(ch.col, P.taupe, 0.32));
      g.fillStyle = cg;
      g.beginPath();
      g.roundRect(0, 0, ch.w, ch.h, 3);
      g.fill();
      g.restore();
    }

    // Wooden-backed felt chalkboard eraser resting on the right side of the tray.
    const ex = bx + bw - 220;
    const ey = trayY - 22;
    g.fillStyle = S.rgba(P.soot, 0.42);
    g.fillRect(ex + 3, ey + 21, 118, 7);
    // Dark dusty felt pad on bottom.
    g.fillStyle = S.mixHex(P.taupe, P.umber, 0.52);
    g.beginPath();
    g.roundRect(ex, ey + 11, 116, 14, 2);
    g.fill();
    g.fillStyle = S.rgba(P.bone, 0.35);
    g.fillRect(ex + 4, ey + 20, 108, 4);
    // Walnut handle block on top of the eraser.
    const erG = g.createLinearGradient(ex, ey, ex, ey + 13);
    erG.addColorStop(0, P.oak);
    erG.addColorStop(1, P.walnut);
    g.fillStyle = erG;
    g.beginPath();
    g.roundRect(ex + 2, ey, 112, 13, 3);
    g.fill();
    g.strokeStyle = S.rgba(P.soot, 0.55);
    g.lineWidth = 1.2;
    g.stroke();

    // Brass corner rivets on the wooden chalkboard frame.
    for (const [rx, ry] of [[bx + 12, by + 12], [bx + bw - 12, by + 12], [bx + 12, by + bh - 26], [bx + bw - 12, by + bh - 26]]) {
      g.fillStyle = P.brass;
      g.beginPath();
      g.arc(rx, ry, 4.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = P.walnut;
      g.beginPath();
      g.arc(rx + 0.8, ry + 0.8, 1.3, 0, Math.PI * 2);
      g.fill();
    }
  }

  function open() {
    ensureStand();
    const codeEl = card()?.querySelector('[data-daily-code]');
    if (codeEl) {
      const today = new Date().toISOString().slice(0, 10);
      const job = forDate(today);
      codeEl.textContent = `${job.roomLabel} · ${job.modifierLabel} — job code ${job.code}`;
    }
    render();
  }

  function render() {
    ensureStand();
    const root = boardEl();
    if (!root) return;
    const p = S.progress;
    const history = (p.daily && p.daily.history) || [];
    const today = new Date().toISOString().slice(0, 10);

    const todayEntry = history.find((h) => h.date === today);
    const last14 = history.slice(0, 14);

    // Personal best per modifier (over the whole history).
    const bestByMod = {};
    for (const h of history) {
      if (!bestByMod[h.modifier] || h.score > bestByMod[h.modifier]) bestByMod[h.modifier] = h.score;
    }

    const modLabel = (id) => (MODIFIERS.find((m) => m.id === id) || {}).label || id;

    root.innerHTML = '';

    const todayEl = document.createElement('p');
    todayEl.className = 'daily-board__today';
    todayEl.textContent = todayEntry
      ? `Today's best: ${todayEntry.score.toLocaleString('en-US')} · ${todayEntry.character || ''}`
      : "Today's job not run yet.";
    root.appendChild(todayEl);

    const table = document.createElement('div');
    table.className = 'daily-board__table';
    const head = document.createElement('div');
    head.className = 'daily-board__row daily-board__row--head';
    for (const label of ['Date', 'Room', 'Modifier', 'Score', 'Who']) {
      const c = document.createElement('span');
      c.textContent = label;
      head.appendChild(c);
    }
    table.appendChild(head);

    if (last14.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'daily-board__row';
      const c = document.createElement('span');
      c.style.gridColumn = '1 / -1';
      c.textContent = 'Nothing yet. Take today\u2019s job from the title card.';
      empty.appendChild(c);
      table.appendChild(empty);
    } else {
      for (const h of last14) {
        const row = document.createElement('div');
        row.className = 'daily-board__row';
        const cells = [
          fmtDate(h.date),
          h.roomLabel || h.roomId,
          modLabel(h.modifier),
          h.score.toLocaleString('en-US'),
          h.character || '',
        ];
        for (const text of cells) {
          const c = document.createElement('span');
          c.textContent = text;
          row.appendChild(c);
        }
        table.appendChild(row);
      }
    }
    root.appendChild(table);

    const bestEl = document.createElement('p');
    bestEl.className = 'daily-board__best';
    const parts = Object.entries(bestByMod).map(([id, score]) => `${modLabel(id)}: ${score.toLocaleString('en-US')}`);
    bestEl.textContent = parts.length ? `Personal best: ${parts.join(' · ')}` : '';
    root.appendChild(bestEl);
  }

  // Record a finished daily job; best of the day counts, then the grind stamp.
  function record(entry) {
    S.progress.recordDaily(entry);
    S.ledger?.refresh?.();
    render();
  }

  S.daily = {
    MODIFIERS,
    modifiers: () => MODIFIERS,
    forDate,
    setActive,
    activeModifier,
    activeJob,
    clearActive,
    applyModifier,
    dimColor,
    open,
    render,
    record,
  };
})();
