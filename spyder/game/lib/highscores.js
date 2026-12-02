/*
 * Spyder — High Scores (prompt 24 L5).
 *
 * A card from the title card, in the Ledger's book style (one spread): per
 * room the story best and the best per character in Free Play, a total, and
 * the Daily personal bests. Plain DOM text over a green cloth book blockout.
 */
(function () {
  'use strict';

  const S = window.Spyder;

  const CHARS = [
    { id: 'exterminator', label: 'Exterm.' },
    { id: 'kid', label: 'Kid' },
    { id: 'heir', label: 'Heir' },
    { id: 'hunter', label: 'Hunter' },
  ];

  function sheet() {
    return document.querySelector('[data-highscores-sheet]');
  }

  function open() {
    render();
  }

  function score(v) {
    return v ? Number(v).toLocaleString('en-US') : '—';
  }

  function render() {
    const root = sheet();
    if (!root) return;
    const p = S.progress;
    const rooms = (S.rooms && S.rooms.HOUSE) || [];
    const built = new Set((S.rooms && S.rooms.built ? S.rooms.built() : []).map((r) => r.id));

    root.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'ledger-book';
    wrap.innerHTML = `
      <header class="ledger-book__head">
        <span class="ledger-book__label">High Scores</span>
        <span class="ledger-book__label ledger-book__label--right">Best rooms</span>
      </header>`;
    const spread = document.createElement('div');
    spread.className = 'book-spread';
    wrap.appendChild(spread);

    // Left page: story bests.
    const left = document.createElement('div');
    left.className = 'book-page book-page--left';
    const lh = document.createElement('h3');
    lh.className = 'book-page__title';
    lh.textContent = 'Story';
    left.appendChild(lh);
    const lt = document.createElement('table');
    lt.className = 'book-table';
    let storyTotal = 0;
    for (const room of rooms) {
      if (!built.has(room.id)) continue;
      const rec = p.record(room.id);
      if (rec) storyTotal += rec.best || 0;
      const tr = document.createElement('tr');
      const tdRoom = document.createElement('td');
      tdRoom.textContent = room.name;
      const tdScore = document.createElement('td');
      tdScore.textContent = score(rec && rec.best);
      tr.appendChild(tdRoom);
      tr.appendChild(tdScore);
      lt.appendChild(tr);
    }
    left.appendChild(lt);
    const total = document.createElement('p');
    total.className = 'book-page__total';
    total.textContent = `Total · ${storyTotal.toLocaleString('en-US')}`;
    left.appendChild(total);
    spread.appendChild(left);

    // Right page: Free Play bests per character, plus Daily bests.
    const right = document.createElement('div');
    right.className = 'book-page book-page--right';
    const rh = document.createElement('h3');
    rh.className = 'book-page__title book-page__title--right';
    rh.textContent = 'Free Play';
    right.appendChild(rh);
    const rt = document.createElement('table');
    rt.className = 'book-table book-table--multi';
    const head = document.createElement('tr');
    const hRoom = document.createElement('th');
    hRoom.textContent = 'Room';
    head.appendChild(hRoom);
    for (const ch of CHARS) {
      const th = document.createElement('th');
      th.textContent = ch.label;
      head.appendChild(th);
    }
    rt.appendChild(head);
    for (const room of rooms) {
      if (!built.has(room.id)) continue;
      const per = (p.freePlay && p.freePlay[room.id]) || {};
      const tr = document.createElement('tr');
      const tdRoom = document.createElement('td');
      tdRoom.textContent = room.name;
      tr.appendChild(tdRoom);
      for (const ch of CHARS) {
        const td = document.createElement('td');
        td.textContent = score(per[ch.id] && per[ch.id].best);
        tr.appendChild(td);
      }
      rt.appendChild(tr);
    }
    right.appendChild(rt);

    // Daily personal bests, in the same hand as the board.
    const daily = (p.daily && p.daily.history) || [];
    if (daily.length) {
      const bestByMod = {};
      for (const h of daily) {
        if (!bestByMod[h.modifier] || h.score > bestByMod[h.modifier]) bestByMod[h.modifier] = h.score;
      }
      const db = document.createElement('p');
      db.className = 'book-page__daily';
      db.textContent = 'Daily: ' + Object.entries(bestByMod)
        .map(([id, v]) => `${(S.daily.MODIFIERS.find((m) => m.id === id) || {}).label || id} ${Number(v).toLocaleString('en-US')}`)
        .join(' · ');
      right.appendChild(db);
    }
    spread.appendChild(right);

    root.appendChild(wrap);
  }

  S.highscores = { open, render };
})();
