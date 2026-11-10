/**
 * @file Batu Catatan — the records stele (GAME-DESIGN §7.9): one tab per
 * tower (Hening, Benih, Tunas), stones as pages, best moves and pushes;
 * in Dupa mode also shows best time.
 * Tab toggles mode, ← → stones, 1/2/3 or T or tab click switches tower.
 */

import { getProgress, totalStones, roomsOnStone } from '../state/progress.js';
import { normalizeTower } from '../world/stone-layout.js';
import { el, createCard } from '../ui/veil.js';
import { roman, two } from '../world/tower-views.js';

let ctx = null;
let card = null;
let currentTower = 'hening';
let tab = 1;
let mode = 'bebas';
let towerButtons = [];
let floorStrip = null;
let tabs = [];
let modeBtn = null;
let rows = null;
let subhead = null;

function formatTime(ms) {
  if (ms == null) return '--:--';
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function enter(c, params = {}) {
  ctx = c;
  const p = getProgress();
  currentTower = params.tower ? normalizeTower(params.tower) : 'hening';
  if (currentTower === 'hening') {
    tab = Math.min(5, Math.max(1, Math.ceil((p.lastRoom || 1) / 10)));
  } else {
    const tData = p.towers?.[currentTower];
    const last = tData?.lastRoom || 1;
    tab = Math.min(totalStones(currentTower), Math.max(1, Math.ceil(last / 15)));
  }
  mode = params.mode ?? 'bebas';
  card = createCard('stele');

  const towerStrip = el('div', 'tower-tabs');
  const towerKeys = ['hening', 'benih', 'tunas'];
  const towerLabels = { hening: 'Hening', benih: 'Benih', tunas: 'Tunas' };
  towerButtons = towerKeys.map((k) => {
    const b = el('button', 'tower-tab', towerLabels[k]);
    b.dataset.tower = k;
    b.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      setTower(k);
    });
    towerStrip.appendChild(b);
    return b;
  });

  modeBtn = el('button', 'tab gap', mode === 'dupa' ? 'tanpa batas' : 'dupa');
  modeBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    toggleMode();
  });

  floorStrip = el('div', 'tabs');
  subhead = el('div', 'card-hint');
  rows = el('div', 'rows');

  card.inner.append(el('div', 'headline', 'Batu Catatan'), towerStrip, floorStrip, subhead, rows);
  card.root.addEventListener('pointerdown', (e) => {
    if (e.target === card.root) ctx.router.close();
  });

  rebuildFloorTabs();
  show(tab, mode);
}

export function setTower(tower) {
  currentTower = normalizeTower(tower);
  const max = totalStones(currentTower);
  tab = Math.min(tab, max);
  rebuildFloorTabs();
  show(tab, mode);
}

function rebuildFloorTabs() {
  if (!floorStrip) return;
  floorStrip.replaceChildren();
  const max = totalStones(currentTower);
  tabs = Array.from({ length: max }, (_, idx) => {
    const f = idx + 1;
    const label = currentTower === 'hening' ? roman(f) : two(f);
    const b = el('button', 'tab', label);
    b.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      show(f, mode);
    });
    floorStrip.appendChild(b);
    return b;
  });
  floorStrip.appendChild(modeBtn);
}

function toggleMode() {
  mode = mode === 'bebas' ? 'dupa' : 'bebas';
  show(tab, mode);
}

export function setMode(newMode) {
  mode = newMode;
  show(tab, mode);
}

function show(f, m = mode) {
  tab = f;
  mode = m;
  towerButtons.forEach((b) => b.classList.toggle('sel', b.dataset.tower === currentTower));
  tabs.forEach((b, i) => b.classList.toggle('sel', i + 1 === f));
  if (modeBtn) {
    modeBtn.classList.toggle('sel', mode === 'dupa');
    modeBtn.textContent = mode === 'dupa' ? 'tanpa batas' : 'dupa';
  }
  const modeLabel = mode === 'dupa' ? 'dupa' : 'tanpa batas';
  if (currentTower === 'hening') {
    subhead.textContent = `lantai ${roman(f)} · ${modeLabel}`;
  } else {
    subhead.textContent = `menara ${currentTower} · batu ${two(f)} · ${modeLabel}`;
  }

  const p = getProgress();
  const solved = currentTower === 'hening'
    ? (p.solved ?? {})
    : (p.towers?.[currentTower]?.solved ?? {});

  const roomList = roomsOnStone(currentTower, f);
  rows.replaceChildren(
    ...roomList.map((n) => {
      const rec = solved[String(n)]?.[mode];
      const row = el('div', 'row');
      const roomLabel = currentTower === 'hening' ? `ruang ${two(n)}` : `ruang ${String(n).padStart(3, '0')}`;
      row.appendChild(el('span', 'room', roomLabel));
      const right = el('span');
      if (rec) {
        if (mode === 'dupa') {
          right.append(
            el('b', '', String(rec.steps)),
            document.createTextNode(' langkah · '),
            el('b', '', String(rec.pushes)),
            document.createTextNode(' dorongan · '),
            el('b', '', formatTime(rec.timeMs)),
          );
        } else {
          right.append(
            el('b', '', String(rec.steps)),
            document.createTextNode(' langkah · '),
            el('b', '', String(rec.pushes)),
            document.createTextNode(' dorongan'),
          );
        }
      } else {
        right.textContent = '—';
      }
      row.appendChild(right);
      return row;
    }),
  );
}

export function exit() {
  card?.dispose();
  card = null;
  ctx = null;
}

export function update() {}

export const input = {
  onDirection(d) {
    const max = totalStones(currentTower);
    if (d === 1) show(tab === max ? 1 : tab + 1); // Right
    else if (d === 3) show(tab === 1 ? max : tab - 1); // Left
    else if (d === 0 || d === 2) toggleMode(); // Up / Down
  },
  onAnyKey(code) {
    if (code === 'Tab') toggleMode();
    else if (code === 'Digit1') setTower('hening');
    else if (code === 'Digit2') setTower('benih');
    else if (code === 'Digit3') setTower('tunas');
    else if (code === 'KeyT') {
      const order = ['hening', 'benih', 'tunas'];
      const nextIdx = (order.indexOf(currentTower) + 1) % order.length;
      setTower(order[nextIdx]);
    }
  },
  onBack: () => ctx.router.close(),
  onConfirm: () => ctx.router.close(),
};
