/**
 * @file Kebun card (ART-DIRECTION §13.14).
 * Displays a veiled card with the garden counts: total grown, golden marks,
 * and stone-by-stone breakdown.
 */

import { getProgress, totalStones, roomsOnStone, isRoomSolved, isGolden } from '../state/progress.js';
import { normalizeTower } from '../world/stone-layout.js';
import { el, createCard } from '../ui/veil.js';
import { two } from '../world/tower-views.js';

let ctx = null;
let card = null;

export function enter(c, params = {}) {
  ctx = c;
  const tower = normalizeTower(params.tower ?? 'benih');
  const p = getProgress();
  const maxStones = totalStones(tower);
  const tData = p.towers?.[tower];
  const maxRooms = tower === 'benih' ? 155 : 135;

  let totalGrown = 0;
  let totalGold = 0;
  const stoneStats = [];

  for (let s = 1; s <= maxStones; s++) {
    const rooms = roomsOnStone(tower, s);
    let sGrown = 0;
    let sGold = 0;
    for (const r of rooms) {
      if (isRoomSolved(p, { tower, n: r })) sGrown++;
      if (isGolden(p, { tower, n: r })) sGold++;
    }
    totalGrown += sGrown;
    totalGold += sGold;
    stoneStats.push({ stone: s, grown: sGrown, total: rooms.length, gold: sGold });
  }

  card = createCard('kebun-card');

  const headline = el('div', 'headline', tower === 'benih' ? 'Kebun Benih' : 'Kebun Tunas');
  const subheadText = `kebun ${tower} · ${totalGrown} / ${maxRooms} tumbuh · jejak emas ${totalGold}`;
  const subhead = el('div', 'card-hint', subheadText);

  const rows = el('div', 'rows');
  rows.style.maxHeight = '320px';
  rows.style.overflowY = 'auto';

  for (const st of stoneStats) {
    const row = el('div', 'row');
    const label = el('span', 'room', `Batu ${two(st.stone)}`);
    const val = el('span', 'val', `${st.grown} / ${st.total} tumbuh · ${st.gold} emas`);
    row.append(label, val);
    rows.appendChild(row);
  }

  const hint = el('div', 'card-hint', 'esc · kembali');

  card.inner.append(headline, subhead, rows, hint);
  card.root.addEventListener('pointerdown', (e) => {
    if (e.target === card.root) ctx.router.close();
  });
}

export function exit() {
  card?.dispose();
  card = null;
  ctx = null;
}

export function update() {}

export const input = {
  onBack: () => ctx?.router?.close(),
  onConfirm: () => ctx?.router?.close(),
};
