/**
 * @file Room preview card (ART-DIRECTION §13.5, GAME-DESIGN §7.4, §7.10).
 * Displays a small veiled card beside the current niche's caption with the
 * room's layout schematic in the mood palette.
 */

import * as THREE from 'three';
import { parseLevel } from '../core/level.js';
import { rooms as heningRooms } from '../data/rooms.js';
import { room as getYoungRoom } from '../data/sets.js';
import { normalizeTower } from '../world/stone-layout.js';
import { MOODS } from '../render/moods.js';
import { getSettings } from '../state/settings.js';

const DESKTOP_SIZE = 160;
const PHONE_SIZE = 120;

/** Theme unlit object colours (§7, §13.5). */
const THEME_OBJECT_COLORS = {
  lentera: '#cfc1b4',
  batu: '#a49d95',
  bintang: '#8e96b2',
  candi: '#a1968c',
  'mata-air': '#96aaa8',
};

/** Cache of rendered canvases by key `${tower}:${room}:${moodIdx}:${theme}:${size}`. */
const cache = new Map();

/**
 * Returns room rows array for `room` in `tower`.
 */
export function getRoomRows(roomNum, tower = 'hening') {
  const t = normalizeTower(tower);
  if (t === 'benih' || t === 'tunas') {
    return getYoungRoom(t, roomNum)?.rows ?? null;
  }
  return heningRooms[roomNum - 1]?.rows ?? null;
}

/** Converts a 6-digit hex colour to `rgba(r, g, b, alpha)`. */
function hexToRgba(hex, alpha) {
  const clean = (hex || '#4a4258').replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Interpolates two hex strings by `t` in [0, 1] and returns a `#rrggbb` string. */
function lerpHex(hexA, hexB, t) {
  const cA = new THREE.Color(hexA);
  const cB = new THREE.Color(hexB);
  cA.lerp(cB, Math.max(0, Math.min(1, t)));
  return '#' + cA.getHexString();
}

/** Resolves a fractional mood index `0..3` to blended palette colours plus nearest HUD veil/ink. */
function resolvePreviewMood(moodIdx = 0) {
  const p = Math.max(0, Math.min(MOODS.length - 1, Number(moodIdx) || 0));
  const lo = Math.floor(p);
  const hi = Math.min(MOODS.length - 1, lo + 1);
  const frac = p - lo;
  const mLo = MOODS[lo] ?? MOODS[0];
  const mHi = MOODS[hi] ?? mLo;
  const nearest = MOODS[Math.round(p)] ?? mLo;
  return {
    cap: lerpHex(mLo.cap, mHi.cap, frac),
    wall: lerpHex(mLo.wall, mHi.wall, frac),
    floorA: lerpHex(mLo.floorA, mHi.floorA, frac),
    floorB: lerpHex(mLo.floorB, mHi.floorB, frac),
    glow: lerpHex(mLo.glow, mHi.glow, frac),
    ink: nearest.ink ?? '#4a4258',
    veil: nearest.veil ?? 'rgba(253, 242, 233, 0.78)',
  };
}

/** Draws a regular flat-topped or pointy-topped hexagon centred at (cx, cy). */
function traceHexagon(ctx, cx, cy, radius) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Renders the room schematic onto an offscreen canvas in the active mood's palette (§13.5):
 * walls in `cap`, interior floor in `floorA`/`floorB`, targets as thin rings in `glow`,
 * objects as small hexagons in the theme's unlit object colour, and start as a dot in
 * the wanderer's robe colour (`#f5efe6`).
 */
export function renderSchematicCanvas(rows, moodIdx = 0, size = DESKTOP_SIZE, themeId = 'lentera') {
  if (!rows || !rows.length) return null;
  const level = parseLevel(rows);
  if (!level || !level.cols || !level.rows) return null;

  // Tight bounding box of active cells (walls + enclosed interior floor)
  let minR = level.rows;
  let maxR = -1;
  let minC = level.cols;
  let maxC = -1;
  for (let r = 0; r < level.rows; r++) {
    for (let c = 0; c < level.cols; c++) {
      if (level.wall[r]?.[c] || level.inside[r]?.[c]) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  if (maxR < minR || maxC < minC) {
    minR = 0;
    maxR = level.rows - 1;
    minC = 0;
    maxC = level.cols - 1;
  }

  const spanR = maxR - minR + 1;
  const spanC = maxC - minC + 1;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const mood = resolvePreviewMood(moodIdx);
  const objColor = THEME_OBJECT_COLORS[themeId] ?? THEME_OBJECT_COLORS.lentera;

  const pad = size === PHONE_SIZE ? 12 : 16;
  const availW = size - pad * 2;
  const availH = size - pad * 2;
  const cell = Math.min(availW / spanC, availH / spanR);

  const startX = pad + (availW - cell * spanC) / 2;
  const startY = pad + (availH - cell * spanR) / 2;

  ctx.clearRect(0, 0, size, size);

  const goalSet = new Set();
  for (const tgt of level.targets ?? []) {
    goalSet.add(`${tgt.r},${tgt.c}`);
  }

  // 1. Floor and wall cells
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const isWall = !!level.wall[r]?.[c];
      const isFloor = !!level.inside[r]?.[c] && !isWall;
      if (!isWall && !isFloor) continue;

      const x = startX + (c - minC) * cell;
      const y = startY + (r - minR) * cell;
      const rx = Math.round(x);
      const ry = Math.round(y);
      const rw = Math.max(1, Math.round(x + cell) - rx);
      const rh = Math.max(1, Math.round(y + cell) - ry);

      if (isWall) {
        ctx.fillStyle = mood.cap ?? '#eef6f1';
        ctx.fillRect(rx, ry, rw, rh);
        // Subtle lower stone bevel when the cell below is interior floor
        if (r + 1 <= maxR && level.inside[r + 1]?.[c] && !level.wall[r + 1]?.[c]) {
          ctx.fillStyle = mood.wall ?? '#d9cfc5';
          const bevelH = Math.max(1, Math.round(cell * 0.18));
          ctx.fillRect(rx, ry + rh - bevelH, rw, bevelH);
        }
      } else {
        const isB = (r + c) % 2 === 1;
        ctx.fillStyle = isB ? (mood.floorB ?? '#e2d8c3') : (mood.floorA ?? '#e9e0cc');
        ctx.fillRect(rx, ry, rw, rh);
      }
    }
  }

  // Subtle contour frame around active walls
  ctx.strokeStyle = hexToRgba(mood.ink ?? '#4a4258', 0.16);
  ctx.lineWidth = 1;
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (!level.wall[r]?.[c]) continue;
      const x = startX + (c - minC) * cell;
      const y = startY + (r - minR) * cell;
      if (r === minR || (!level.wall[r - 1]?.[c] && !level.inside[r - 1]?.[c])) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cell, y);
        ctx.stroke();
      }
      if (r === maxR || (!level.wall[r + 1]?.[c] && !level.inside[r + 1]?.[c])) {
        ctx.beginPath();
        ctx.moveTo(x, y + cell);
        ctx.lineTo(x + cell, y + cell);
        ctx.stroke();
      }
      if (c === minC || (!level.wall[r]?.[c - 1] && !level.inside[r]?.[c - 1])) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + cell);
        ctx.stroke();
      }
      if (c === maxC || (!level.wall[r]?.[c + 1] && !level.inside[r]?.[c + 1])) {
        ctx.beginPath();
        ctx.moveTo(x + cell, y);
        ctx.lineTo(x + cell, y + cell);
        ctx.stroke();
      }
    }
  }

  // 2. Targets: thin rings in the mood glow
  for (const tgt of level.targets ?? []) {
    const cx = startX + (tgt.c - minC + 0.5) * cell;
    const cy = startY + (tgt.r - minR + 0.5) * cell;
    const rad = Math.max(2.2, cell * 0.31);
    ctx.strokeStyle = mood.glow ?? '#ffc35e';
    ctx.lineWidth = Math.max(1.4, cell * 0.14);
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 3. Objects: small hexagons in the theme's unlit object colour
  for (const box of level.objects ?? []) {
    const cx = startX + (box.c - minC + 0.5) * cell;
    const cy = startY + (box.r - minR + 0.5) * cell;
    const hexR = Math.max(2.6, cell * 0.33);
    traceHexagon(ctx, cx, cy, hexR);
    ctx.fillStyle = objColor;
    ctx.fill();
    ctx.strokeStyle = hexToRgba(mood.ink ?? '#4a4258', 0.32);
    ctx.lineWidth = Math.max(0.95, cell * 0.065);
    ctx.stroke();

    // If the object starts on a target ('*'), keep a thin glow ring visible inside
    if (goalSet.has(`${box.r},${box.c}`)) {
      ctx.strokeStyle = mood.glow ?? '#ffc35e';
      ctx.lineWidth = Math.max(1.15, cell * 0.095);
      ctx.beginPath();
      ctx.arc(cx, cy, hexR * 0.52, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 4. Start position: dot in the wanderer's robe colour (#f5efe6)
  if (level.start) {
    const cx = startX + (level.start.c - minC + 0.5) * cell;
    const cy = startY + (level.start.r - minR + 0.5) * cell;
    const dotR = Math.max(2.4, cell * 0.25);
    ctx.beginPath();
    ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
    ctx.fillStyle = '#f5efe6';
    ctx.fill();
    ctx.strokeStyle = hexToRgba(mood.ink ?? '#4a4258', 0.42);
    ctx.lineWidth = Math.max(1.0, cell * 0.075);
    ctx.stroke();
  }

  return canvas;
}

/**
 * Creates the room preview component.
 */
export function createRoomPreview() {
  const root = document.createElement('div');
  root.className = 'room-preview-card';
  root.style.position = 'fixed';
  root.style.borderRadius = '8px';
  root.style.boxSizing = 'border-box';
  root.style.border = '1px solid rgba(74, 66, 88, 0.2)';
  root.style.background = 'rgba(253, 242, 233, 0.78)';
  root.style.backdropFilter = 'blur(8px)';
  root.style.webkitBackdropFilter = 'blur(8px)';
  root.style.boxShadow = '0 4px 18px rgba(0, 0, 0, 0.07)';
  root.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
  root.style.opacity = '0';
  root.style.transform = 'scale(0.96)';
  root.style.pointerEvents = 'none';
  root.style.zIndex = '24';
  root.style.display = 'flex';
  root.style.alignItems = 'center';
  root.style.justifyContent = 'center';
  root.style.overflow = 'hidden';

  const displayCanvas = document.createElement('canvas');
  displayCanvas.style.display = 'block';
  root.appendChild(displayCanvas);
  document.body.appendChild(root);

  let currentKey = null;
  let currentMoodIdx = -1;
  let isVisible = false;

  function update({ tower = 'hening', room = 1, state = 'open', moodIdx = 0, captionPos = null }) {
    const settings = getSettings();
    if (!settings.roomPreview || state === 'locked') {
      hide();
      return;
    }

    const t = normalizeTower(tower);
    const rows = getRoomRows(room, t);
    if (!rows) {
      hide();
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isPhone = vw < 720 || vh < 480 || (vh > vw && vw < 850);
    const size = isPhone ? PHONE_SIZE : DESKTOP_SIZE;
    const mKey = Math.round((Number(moodIdx) || 0) * 20);
    const themeId = settings.theme || 'lentera';

    if (mKey !== currentMoodIdx) {
      currentMoodIdx = mKey;
      const mood = resolvePreviewMood(moodIdx);
      root.style.background = mood.veil;
      root.style.border = `1px solid ${hexToRgba(mood.ink, 0.2)}`;
    }

    const key = `${t}:${room}:${mKey}:${themeId}:${size}`;
    if (key !== currentKey) {
      currentKey = key;
      let cached = cache.get(key);
      if (!cached) {
        cached = renderSchematicCanvas(rows, moodIdx, size, themeId);
        if (cached) cache.set(key, cached);
      }
      if (cached) {
        displayCanvas.width = size;
        displayCanvas.height = size;
        const ctx = displayCanvas.getContext('2d');
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(cached, 0, 0);
      }
    }

    root.style.width = `${size}px`;
    root.style.height = `${size}px`;

    // Place beside the niche caption so it never covers the niche, the caption, or the platform
    if (captionPos) {
      let x;
      let y;
      if (vh > vw) {
        // Portrait phone (e.g. 390 × 844): lower-right beside/below-right of the caption,
        // above the bottom hint bar and clear of the floor stone and niche
        x = vw - size - 14;
        y = Math.min(vh - size - 56, Math.max(captionPos.y + 6, Math.round(vh * 0.76)));
      } else if (vh < 480) {
        // Landscape phone (e.g. 844 × 390): to the right of the niche caption and stone rim
        x = Math.min(vw - size - 18, Math.max(captionPos.x + 195, Math.round(vw * 0.5 + 195)));
        y = Math.min(vh - size - 46, Math.max(54, captionPos.y - size + 24));
      } else {
        // Desktop (e.g. 1440 × 900): beside the niche caption in the lower-right sky,
        // completely outside the floor stone rim and above the bottom hint bar
        x = Math.min(vw - size - 36, Math.max(captionPos.x + 285, Math.round(vw * 0.5 + 295)));
        y = Math.min(vh - size - 52, Math.max(captionPos.y - size + 32, Math.round(vh * 0.69)));
      }
      root.style.left = `${Math.round(x)}px`;
      root.style.top = `${Math.round(y)}px`;
    }

    if (!isVisible) {
      isVisible = true;
      root.classList.add('on');
      root.style.opacity = '1';
      root.style.transform = 'scale(1)';
    }
  }

  function hide() {
    if (isVisible) {
      isVisible = false;
      root.classList.remove('on');
      root.style.opacity = '0';
      root.style.transform = 'scale(0.96)';
    }
  }

  function dispose() {
    hide();
    if (root.parentElement) {
      root.parentElement.removeChild(root);
    }
  }

  return {
    root,
    canvas: displayCanvas,
    update,
    hide,
    dispose,
    isVisible: () => isVisible,
  };
}
