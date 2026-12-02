/*
 * Spyder — the Ledger (merit stamps, prompt 24 L3).
 *
 * A work-order ledger book: one row per stamp, a rubber stamp in the margin
 * when earned and the date in pencil. The earned tag (a small stamped paper
 * tag under the score plate, 3 s, never over the work-order card) is a plain
 * DOM element in the HUD; this file only fills and shows it.
 *
 * Stamps come from three places:
 *   - live play: the room's world events (kill, tear, stomp, egg-hit,
 *     pot-kill, queen-line-cut, blackout), subscribed per room in
 *     onRoomStart() — the runtime calls it from begin().
 *   - a clear: onClear() reads the finished room's stats (perfect, combo,
 *     speed, untouchable, morning, egg dodger, lights out).
 *   - data: refresh() reads progress (endings, completionist, hired help,
 *     polished, daily grind), and is re-run after endings and purchases.
 *
 * Every stamp records its date on the progress save (progress.stamp), so it
 * survives a reload. No stamp is ever removed.
 */
(function () {
  'use strict';

  const S = window.Spyder;

  // The ledger rows, in book order. `ink` picks the rubber-stamp colour the
  // ART blockout (and Neon) draws in the margin.
  const STAMPS = [
    { id: 'first-blood', name: 'First Blood', ink: 'red' },
    { id: 'web-destroyer', name: 'Web Destroyer', ink: 'red' },
    { id: 'egg-dodger', name: 'Egg Dodger', ink: 'blue' },
    { id: 'perfect-room', name: 'Perfect Room', ink: 'red' },
    { id: 'combo-master', name: 'Combo Master', ink: 'red' },
    { id: 'snip-snip', name: 'Snip Snip', ink: 'blue' },
    { id: 'stomper', name: 'Stomper', ink: 'red' },
    { id: 'pot-luck', name: 'Pot Luck', ink: 'violet' },
    { id: 'lights-out', name: 'Lights Out', ink: 'blue' },
    { id: 'cut-the-line', name: 'Cut the Line', ink: 'red' },
    { id: 'morning-comes', name: 'Morning Comes', ink: 'red' },
    { id: 'house-clean', name: 'The House Is Clean', ink: 'violet' },
    { id: 'helper-remembers', name: 'The Helper Remembers', ink: 'violet' },
    { id: 'let-them-live', name: 'Let Them Live', ink: 'violet' },
    { id: 'completionist', name: 'Completionist', ink: 'red' },
    { id: 'speed-cleaner', name: 'Speed Cleaner', ink: 'blue' },
    { id: 'hired-help', name: 'Hired Help', ink: 'blue' },
    { id: 'polished', name: 'Polished', ink: 'violet' },
    { id: 'daily-grind', name: 'Daily Grind', ink: 'blue' },
    { id: 'untouchable', name: 'Untouchable', ink: 'red' },
  ];

  const byId = new Map(STAMPS.map((s) => [s.id, s]));

  // Per-run state, reset in onRoomStart.
  let runState = { eggHit: false, blackouts: 0 };
  let tagTimer = null;

  function isSecretRoom(id) {
    return S.rooms && S.rooms.HOUSE.find((h) => h.id === id)?.secret === true;
  }

  function isSpider(critter) {
    return critter && critter.kind !== 'egg' && critter.kind !== 'hatchling';
  }

  // Record a stamp once. `tag` is false for the quiet data-driven refresh at
  // load / after an ending, so a migrating save does not flash a run of tags.
  function stamp(id, { tag = true } = {}) {
    if (S.progress.isStamped(id)) return false;
    const first = S.progress.stamp(id);
    if (first && tag) showTag(id);
    return first;
  }

  // The small stamped tag under the score plate (index.html, data-stamp-tag).
  function showTag(id) {
    const def = byId.get(id);
    const el = document.querySelector('[data-stamp-tag]');
    if (!def || !el) return;
    const name = el.querySelector('[data-stamp-tag-name]');
    if (name) name.textContent = def.name;
    el.dataset.stampInk = def.ink || 'red';
    const stampBox = el.querySelector('.stamp-tag__stamp');
    if (stampBox) {
      stampBox.innerHTML = '';
      stampBox.appendChild(stampedCanvas(def, 128, 108));
    }
    el.hidden = false;
    el.classList.remove('is-fading');
    clearTimeout(tagTimer);
    void el.offsetWidth; // re-flow so the slide-in replays
    el.classList.add('is-in');
    tagTimer = setTimeout(() => {
      el.classList.add('is-fading');
      setTimeout(() => {
        el.hidden = true;
        el.classList.remove('is-in', 'is-fading');
      }, 420);
    }, 3000);
  }

  // ── Live play: subscribe to the room's world events ──────────────────
  // The runtime calls this from begin() after resetRoom(), so the listeners
  // live in the same (fresh) listener map as the room's own hooks.
  function onRoomStart(world, room, freePlay) {
    void room;
    void freePlay;
    runState = { eggHit: false, blackouts: 0 };
    if (!world || typeof world.on !== 'function') return;
    world.on('kill', (p) => {
      if (isSpider(p?.critter)) stamp('first-blood');
      if (p?.how === 'cut') {
        if (S.progress.addTotal('snips', 1) >= 25) stamp('snip-snip');
      }
    });
    world.on('tear', (p) => {
      if (S.progress.addTotal('websTorn', p?.count || 1) >= 500) stamp('web-destroyer');
    });
    world.on('stomp', () => {
      if (S.progress.addTotal('stomps', 1) >= 50) stamp('stomper');
    });
    world.on('egg-hit', () => {
      runState.eggHit = true;
    });
    world.on('pot-kill', () => stamp('pot-luck'));
    world.on('queen-line-cut', () => stamp('cut-the-line'));
    world.on('blackout', () => {
      runState.blackouts += 1;
    });
  }

  // ── A finished room (the runtime's 'cleared' event) ─────────────────
  function onClear(payload) {
    if (!payload || !payload.room) return;
    const { room, stats } = payload;
    const freePlay = Boolean(payload.freePlay);
    const secret = isSecretRoom(room.id);

    if (stats.untouched) stamp('perfect-room');
    if (stats.bestCombo >= 5) stamp('combo-master');
    if (stats.untouched && room.id === 'attic') stamp('untouchable');
    if (room.id === 'the-wall') stamp('morning-comes');
    if (!secret && stats.time > 0 && stats.time < 90) stamp('speed-cleaner');
    if (!runState.eggHit) stamp('egg-dodger');
    if (room.id === 'basement' && runState.blackouts >= 3) stamp('lights-out');
    void freePlay;

    // Free Play clears can satisfy "Hired Help"; refresh the data-driven set.
    refresh();
  }

  // ── Data-driven stamps ──────────────────────────────────────────────
  function refresh() {
    const p = S.progress;
    if (p.hasSeenEnding('ending-clean')) stamp('house-clean', { tag: false });
    if (p.hasSeenEnding('ending-helper')) stamp('helper-remembers', { tag: false });
    if (p.hasSeenEnding('ending-live')) stamp('let-them-live', { tag: false });

    // Hired Help: a Free Play best exists for each of the three hired hands.
    const fp = p.data.freePlay || {};
    const played = (charId) => Object.values(fp).some((per) => per && per[charId]);
    if (played('kid') && played('heir') && played('hunter')) stamp('hired-help', { tag: false });

    // Polished: any weapon finish bought (a non-factory finish).
    const finishes = p.data.finishes || {};
    if (Object.values(finishes).some((f) => f && f !== 'factory')) stamp('polished', { tag: false });

    // Daily Grind: seven finished Daily Jobs.
    if ((p.data.daily?.jobs || 0) >= 7) stamp('daily-grind', { tag: false });

    // Completionist: all 12 lore items, all 15 rooms, all three endings.
    const lore = S.characters?.loreCount?.(p) || 0;
    const rooms = (S.rooms?.HOUSE || []).filter((h) => p.isCleared(h.id)).length;
    if (lore >= 12 && rooms >= 15 && p.hasSeenEnding('ending-clean') && p.hasSeenEnding('ending-helper') && p.hasSeenEnding('ending-live')) {
      stamp('completionist', { tag: false });
    }
  }

  // ── The Ledger screen (a green cloth work-order book) ───────────────

  // Vintage rubber-stamp pad inks: oxblood red, indigo blue and plum violet.
  const INK = {
    red: '#962c20',
    blue: '#214875',
    violet: '#6a3870',
  };

  // Deterministic mix of round and oval rubber stamps across all 20 merits.
  const OVAL_IDS = new Set([
    'egg-dodger', 'combo-master', 'snip-snip', 'pot-luck', 'lights-out',
    'helper-remembers', 'speed-cleaner', 'hired-help', 'daily-grind',
  ]);

  const stampCache = new Map();

  function hashId(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function stampedCanvas(def, w = 128, h = 108) {
    const key = `${def.id}:${w}x${h}`;
    let src = stampCache.get(key);
    if (!src) {
      src = itemCanvas(w, h);
      drawRubberStamp(src, def);
      stampCache.set(key, src);
    }
    const out = itemCanvas(w, h);
    out.getContext('2d').drawImage(src, 0, 0);
    return out;
  }

  // Minimal inked rubber-stamp emblem drawn at the center of each stamp.
  function drawStampGlyph(g, id, ink) {
    g.save();
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.lineWidth = 1.6;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    switch (id) {
      case 'first-blood': {
        // Tiny eight-legged spider mark.
        g.beginPath();
        g.ellipse(0, 2, 4.2, 5.2, 0, 0, Math.PI * 2);
        g.arc(0, -4.5, 2.5, 0, Math.PI * 2);
        g.fill();
        for (const s of [-1, 1]) {
          for (const [y0, x1, y1] of [[-3, 8, -7], [-1, 10, -2], [1, 10, 4], [3, 8, 8]]) {
            g.beginPath();
            g.moveTo(s * 2.5, y0);
            g.lineTo(s * x1, y1);
            g.stroke();
          }
        }
        break;
      }
      case 'web-destroyer': {
        // Torn cobweb radial spokes & ring.
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
          g.stroke();
        }
        g.beginPath();
        g.arc(0, 0, 5.5, 0.4, Math.PI * 1.85);
        g.stroke();
        break;
      }
      case 'egg-dodger': {
        // Cracked egg silhouette.
        g.beginPath();
        g.ellipse(0, 0, 5.5, 7.5, 0, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.moveTo(-4, -1);
        g.lineTo(-1, 1.5);
        g.lineTo(2, -1.5);
        g.lineTo(4.5, 1);
        g.stroke();
        break;
      }
      case 'combo-master':
        g.font = '900 13px "Fraunces", Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('×5', 0, 1);
        break;
      case 'snip-snip': {
        // Pair of open shears.
        g.beginPath();
        g.moveTo(-7, -5);
        g.lineTo(7, 4);
        g.moveTo(-7, 5);
        g.lineTo(7, -4);
        g.stroke();
        g.beginPath();
        g.arc(-7, -5, 2.3, 0, Math.PI * 2);
        g.arc(-7, 5, 2.3, 0, Math.PI * 2);
        g.stroke();
        break;
      }
      case 'stomper': {
        // Chunky boot-sole tread print.
        g.beginPath();
        g.roundRect(-7, -5, 10, 10, 3);
        g.roundRect(4, -4, 4.5, 8, 2);
        g.fill();
        break;
      }
      case 'pot-luck': {
        // Terracotta flowerpot.
        g.beginPath();
        g.moveTo(-7, -4);
        g.lineTo(7, -4);
        g.lineTo(5, 7);
        g.lineTo(-5, 7);
        g.closePath();
        g.stroke();
        g.fillRect(-8, -7, 16, 3);
        break;
      }
      case 'lights-out': {
        // Hanging bulb with small rays.
        g.beginPath();
        g.arc(0, -1, 4.8, 0, Math.PI * 2);
        g.stroke();
        g.fillRect(-2.5, 4, 5, 3);
        for (const [x1, y1, x2, y2] of [[0, -9, 0, -7], [-9, -1, -7, -1], [7, -1, 9, -1]]) {
          g.beginPath();
          g.moveTo(x1, y1);
          g.lineTo(x2, y2);
          g.stroke();
        }
        break;
      }
      case 'cut-the-line': {
        // Crown + snipped silk line.
        g.beginPath();
        g.moveTo(0, -9);
        g.lineTo(0, -3);
        g.moveTo(0, 2);
        g.lineTo(0, 9);
        g.moveTo(-6, -1);
        g.lineTo(6, -1);
        g.stroke();
        break;
      }
      case 'morning-comes': {
        // Rising dawn sun over horizon line.
        g.beginPath();
        g.moveTo(-10, 4);
        g.lineTo(10, 4);
        g.stroke();
        g.beginPath();
        g.arc(0, 4, 5.5, Math.PI, 0);
        g.fill();
        break;
      }
      case 'house-clean': {
        // Little gabled house.
        g.beginPath();
        g.moveTo(-8, 0);
        g.lineTo(0, -7);
        g.lineTo(8, 0);
        g.lineTo(6, 0);
        g.lineTo(6, 7);
        g.lineTo(-6, 7);
        g.lineTo(-6, 0);
        g.closePath();
        g.stroke();
        break;
      }
      case 'helper-remembers': {
        // Vintage skeleton key.
        g.beginPath();
        g.arc(-5, 0, 3.6, 0, Math.PI * 2);
        g.moveTo(-1.4, 0);
        g.lineTo(9, 0);
        g.moveTo(5, 0);
        g.lineTo(5, 3.5);
        g.moveTo(8, 0);
        g.lineTo(8, 3);
        g.stroke();
        break;
      }
      case 'let-them-live': {
        // Botanical leaf sprig.
        g.beginPath();
        g.moveTo(-6, 6);
        g.quadraticCurveTo(0, 0, 6, -6);
        g.stroke();
        g.beginPath();
        g.ellipse(-1, -1, 4.5, 2.2, -0.7, 0, Math.PI * 2);
        g.ellipse(2, 2, 4, 2, -0.7, 0, Math.PI * 2);
        g.fill();
        break;
      }
      case 'speed-cleaner': {
        // Pocket-watch dial.
        g.beginPath();
        g.arc(0, 1, 6.8, 0, Math.PI * 2);
        g.stroke();
        g.fillRect(-2, -8, 4, 2);
        g.beginPath();
        g.moveTo(0, 1);
        g.lineTo(0, -3.5);
        g.moveTo(0, 1);
        g.lineTo(3.8, 2.5);
        g.stroke();
        break;
      }
      case 'hired-help':
        g.font = '700 10px "Fraunces", Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('★ ★ ★', 0, 1);
        break;
      case 'polished': {
        // Four-point gleam star.
        g.beginPath();
        g.moveTo(0, -8);
        g.quadraticCurveTo(1.5, -1.5, 8, 0);
        g.quadraticCurveTo(1.5, 1.5, 0, 8);
        g.quadraticCurveTo(-1.5, 1.5, -8, 0);
        g.quadraticCurveTo(-1.5, -1.5, 0, -8);
        g.closePath();
        g.fill();
        break;
      }
      case 'daily-grind':
        g.font = '900 12px "Special Elite", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('7 DAYS', 0, 1);
        break;
      case 'untouchable': {
        // Vintage heraldic shield.
        g.beginPath();
        g.moveTo(-6, -6);
        g.lineTo(6, -6);
        g.lineTo(6, 1);
        g.quadraticCurveTo(0, 8, 0, 8);
        g.quadraticCurveTo(0, 8, -6, 1);
        g.closePath();
        g.stroke();
        break;
      }
      default: {
        // Perfect Room / Completionist: bold five-point merit star.
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rad = i % 2 === 0 ? 7.8 : 3.4;
          if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        g.closePath();
        g.fill();
        break;
      }
    }
    g.restore();
  }

  // Paint a round or oval vintage rubber stamp with uneven hand-pressed ink.
  function drawRubberStamp(canvas, def) {
    const g = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    g.clearRect(0, 0, w, h);

    const seed = hashId(def.id || 'stamp');
    const rng = S.createRng(seed);
    const ink = INK[def.ink] || INK.red;
    const oval = OVAL_IDS.has(def.id);

    g.save();
    g.scale(2, 2); // 64 × 54 logical space on 128 × 108 HiDPI canvas
    const cx = w / 4 + rng.range(-1.6, 1.6);
    const cy = h / 4 + rng.range(-1.2, 1.2);
    const rx = oval ? 26.5 : 21.5;
    const ry = oval ? 18.5 : 21.5;

    g.translate(cx, cy);
    g.rotate(rng.range(-0.26, 0.26));

    // Subtle uneven hand-pressure ink gradient (heavier on one edge, slightly drier on the other).
    const pressAng = rng.range(0, Math.PI * 2);
    const inkGrad = g.createLinearGradient(
      Math.cos(pressAng) * rx, Math.sin(pressAng) * ry,
      -Math.cos(pressAng) * rx, -Math.sin(pressAng) * ry
    );
    inkGrad.addColorStop(0, S.rgba(ink, 0.94));
    inkGrad.addColorStop(0.55, S.rgba(ink, 0.8));
    inkGrad.addColorStop(1, S.rgba(ink, 0.62));

    // Outer heavy hand-cut border ring (drawn in wobbly segments for organic rubber feel).
    const outerPts = S.paint.ellipsePoints(0, 0, rx, ry, 34);
    S.paint.wobblyPath(g, outerPts, { wobble: 0.45, step: 10, seed });
    g.strokeStyle = inkGrad;
    g.lineWidth = 2.9;
    g.stroke();

    // Inner fine ring + dashed ornamental ring.
    const innerPts = S.paint.ellipsePoints(0, 0, rx - 4.2, ry - 4.2, 30);
    S.paint.wobblyPath(g, innerPts, { wobble: 0.35, step: 10, seed: seed + 5 });
    g.strokeStyle = S.rgba(ink, 0.72);
    g.lineWidth = 1.15;
    g.stroke();

    if (oval) {
      // Classic postal-cancellation horizontal rules & tiny flank dots.
      g.strokeStyle = S.rgba(ink, 0.65);
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(-rx + 7, -10.2);
      g.lineTo(rx - 7, -10.2);
      g.moveTo(-rx + 7, 10.2);
      g.lineTo(rx - 7, 10.2);
      g.stroke();
      g.fillStyle = S.rgba(ink, 0.75);
      for (const sx of [-rx + 9, rx - 9]) {
        g.beginPath();
        g.arc(sx, 0, 1.5, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      // Round office stamp: delicate inner dashed collar + top & bottom stars.
      g.save();
      g.setLineDash([2.2, 2.6]);
      g.strokeStyle = S.rgba(ink, 0.55);
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(0, 0, rx - 6.8, ry - 6.8, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
      g.fillStyle = S.rgba(ink, 0.8);
      g.font = '700 6.5px serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('★', 0, -ry + 8.5);
      g.fillText('★', 0, ry - 8.5);
    }

    // Center stamped emblem.
    drawStampGlyph(g, def.id, S.rgba(ink, 0.86));

    // Uneven ink wear: punch out tiny seeded paper-grain flecks & dry-pad streaks.
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 42; i++) {
      const x = rng.range(-rx - 2, rx + 2);
      const y = rng.range(-ry - 2, ry + 2);
      const r = rng.range(0.45, 1.35);
      g.fillStyle = `rgba(0,0,0,${rng.range(0.32, 0.78).toFixed(2)})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    // Two hairline dry-ink skips across the rubber ring.
    g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.lineWidth = 0.9;
    for (let k = 0; k < 2; k++) {
      const sy = rng.range(-ry * 0.7, ry * 0.7);
      g.beginPath();
      g.moveTo(-rx, sy);
      g.lineTo(rx, sy + rng.range(-3, 3));
      g.stroke();
    }
    g.restore();
  }

  function ledgerSheet() {
    return document.querySelector('[data-ledger-sheet]');
  }

  function open() {
    render();
  }

  function render() {
    const root = ledgerSheet();
    if (!root) return;
    root.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'ledger-book ledger-book--ledger';
    wrap.innerHTML = `
      <header class="ledger-book__head">
        <span class="ledger-book__label">Merit Ledger</span>
        <span class="ledger-book__label ledger-book__label--right">${S.progress.stampCount()} of ${STAMPS.length}</span>
      </header>`;
    const spread = document.createElement('div');
    spread.className = 'book-spread';
    wrap.appendChild(spread);

    // Split the rows into two ruled cream ledger pages.
    const half = Math.ceil(STAMPS.length / 2);
    for (const [pageIdx, rows] of [STAMPS.slice(0, half), STAMPS.slice(half)].entries()) {
      const page = document.createElement('div');
      page.className = 'book-page book-page--' + (pageIdx === 0 ? 'left' : 'right');
      const cols = document.createElement('div');
      cols.className = 'ledger-cols';
      cols.innerHTML = '<span>Stamp</span><span>Merit</span><span>Date</span>';
      page.appendChild(cols);
      const list = document.createElement('ul');
      list.className = 'ledger-rows';
      for (const s of rows) {
        const earned = S.progress.isStamped(s.id);
        const li = document.createElement('li');
        li.className = 'ledger-row' + (earned ? ' is-earned' : ' is-open');
        const stampCell = document.createElement('span');
        stampCell.className = 'ledger-row__stamp' + (OVAL_IDS.has(s.id) ? ' is-oval' : '');
        if (earned) {
          stampCell.appendChild(stampedCanvas(s, 128, 108));
        }
        li.appendChild(stampCell);
        const name = document.createElement('span');
        name.className = 'ledger-row__name';
        name.textContent = s.name;
        li.appendChild(name);
        const date = document.createElement('span');
        date.className = 'ledger-row__date';
        date.textContent = earned ? (S.progress.stampDate(s.id) || '') : '';
        li.appendChild(date);
        list.appendChild(li);
      }
      page.appendChild(list);
      spread.appendChild(page);
    }
    root.appendChild(wrap);
  }

  function itemCanvas(w, h) {
    const c = S.makeCanvas(w, h);
    return c;
  }

  S.ledger = {
    list: () => STAMPS,
    get: (id) => byId.get(id) || null,
    isStamped: (id) => S.progress.isStamped(id),
    stampDate: (id) => S.progress.stampDate(id),
    count: () => S.progress.stampCount(),
    onRoomStart,
    onClear,
    onEnding: () => refresh(),
    refresh,
    showTag,
    open,
    render,
  };
})();
