/**
 * @file Progress storage (`ARCHITECTURE.md` §8, §4.5, `hening.progress.v1`).
 *
 * Plain JSON-serializable state plus functions that read and update it.
 * Every function that mutates takes the progress object as its first argument
 * and returns it (mutate-and-return).
 *
 * Rules:
 * - Menara Hening: room 1 is open at the start; solving room n opens n + 1;
 *   solving all 10 rooms of a floor lights floor I..V.
 * - Young towers (Menara Benih, Menara Tunas, GAME-DESIGN §4.3):
 *   both towers open from the start; inside a stone, rooms open in order;
 *   next stone opens when 10 of a stone's 15 rooms are solved;
 *   a stone's rim lights when all its rooms are solved;
 *   tower's top opens when the whole set is solved.
 */

import { normalizeTower } from '../world/stone-layout.js';
import { getSolution } from '../data/solutions.js';

const KEY = 'hening.progress.v1';

/**
 * Returns default progress for a young tower ('benih' or 'tunas').
 * @param {'benih'|'tunas'} [tower]
 */
export function defaultTowerProgress(tower = 'benih') {
  return {
    open: 1,
    solved: {},
    assisted: [],
    stonesLit: [],
    golden: [],
    top: false,
    lastRoom: 1,
  };
}

/** @returns {{open:number, solved:object, assisted:number[], floorsLit:number[], ending:boolean, lastRoom:number, towers:{benih:object, tunas:object}}} */
export function defaultProgress() {
  return {
    open: 1,
    solved: {},
    assisted: [],
    floorsLit: [],
    ending: false,
    lastRoom: 1,
    towers: {
      benih: defaultTowerProgress('benih'),
      tunas: defaultTowerProgress('tunas'),
    },
  };
}

/**
 * Migrates 02-era progress data and ensures towers table exists.
 */
export function migrateProgress(parsed, rawString) {
  let needs02Migration = false;
  let needsTowerMigration = false;
  if (!parsed || typeof parsed !== 'object') {
    return { migrated: false, data: defaultProgress() };
  }

  // 1. Check 02-era solved records
  if (parsed.solved && typeof parsed.solved === 'object') {
    for (const key of Object.keys(parsed.solved)) {
      const rec = parsed.solved[key];
      if (rec && (rec.steps != null || rec.pushes != null) && !rec.bebas && !rec.dupa) {
        needs02Migration = true;
        break;
      }
    }
    if (needs02Migration) {
      const migratedSolved = {};
      for (const key of Object.keys(parsed.solved)) {
        const rec = parsed.solved[key];
        if (rec && (rec.steps != null || rec.pushes != null) && !rec.bebas && !rec.dupa) {
          migratedSolved[key] = { bebas: { steps: rec.steps, pushes: rec.pushes } };
        } else {
          migratedSolved[key] = rec;
        }
      }
      parsed.solved = migratedSolved;
    }
  }

  // 2. Check young towers progress
  if (!parsed.towers || typeof parsed.towers !== 'object') {
    parsed.towers = {
      benih: defaultTowerProgress('benih'),
      tunas: defaultTowerProgress('tunas'),
    };
    needsTowerMigration = true;
  } else {
    for (const t of ['benih', 'tunas']) {
      if (!parsed.towers[t]) {
        parsed.towers[t] = defaultTowerProgress(t);
        needsTowerMigration = true;
      } else {
        if (!Array.isArray(parsed.towers[t].golden)) {
          parsed.towers[t].golden = [];
          needsTowerMigration = true;
        }
      }
    }
  }

  if (needs02Migration && rawString != null) {
    try {
      localStorage.setItem(KEY + '.bak', rawString);
    } catch {}
  }

  return { migrated: needs02Migration || needsTowerMigration, data: parsed };
}

export const migrate02 = migrateProgress;

/**
 * Loads progress from storage, falling back to defaults if storage is
 * unavailable, throws, or holds something that doesn't parse.
 */
export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw);
    const { migrated, data } = migrateProgress(parsed, raw);
    if (migrated) {
      try {
        localStorage.setItem(KEY, JSON.stringify(data));
      } catch {}
    }
    return {
      ...defaultProgress(),
      ...data,
      towers: {
        benih: {
          ...defaultTowerProgress('benih'),
          ...(data.towers?.benih ?? {}),
          golden: Array.isArray(data.towers?.benih?.golden) ? data.towers.benih.golden : [],
        },
        tunas: {
          ...defaultTowerProgress('tunas'),
          ...(data.towers?.tunas ?? {}),
          golden: Array.isArray(data.towers?.tunas?.golden) ? data.towers.tunas.golden : [],
        },
      },
    };
  } catch {
    return defaultProgress();
  }
}

/** Saves progress to storage. Silently no-ops if storage throws or is unavailable. */
export function save(progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage disabled or full — the game keeps running from memory only.
  }
}

/**
 * Parses room identification { tower, n } from room number, object, or optional tower.
 * Default tower is 'hening'.
 * @param {number|object|string} roomOrAddress
 * @param {string|null} [optionalTower]
 * @returns {{ tower: 'hening'|'benih'|'tunas', n: number }}
 */
export function parseRoomAddress(roomOrAddress, optionalTower = null) {
  if (roomOrAddress && typeof roomOrAddress === 'object') {
    const tower = normalizeTower(roomOrAddress.tower ?? optionalTower);
    const n = Number(roomOrAddress.n ?? roomOrAddress.room ?? roomOrAddress.number ?? 1);
    return { tower, n };
  }
  // Swapped arguments check (e.g. ('benih', 5))
  if (typeof roomOrAddress === 'string' && (roomOrAddress === 'benih' || roomOrAddress === 'tunas' || roomOrAddress === 'hening')) {
    return { tower: normalizeTower(roomOrAddress), n: Number(optionalTower ?? 1) };
  }
  const tower = normalizeTower(optionalTower);
  const n = Number(roomOrAddress ?? 1);
  return { tower, n };
}

/** Total playable floor stones in a tower. */
export function totalStones(tower = 'hening') {
  const t = normalizeTower(tower);
  if (t === 'hening') return 5;
  if (t === 'benih') return 11;
  if (t === 'tunas') return 9;
  return 5;
}

/** Total rooms in a tower. */
export function totalRooms(tower = 'hening') {
  const t = normalizeTower(tower);
  if (t === 'hening') return 50;
  if (t === 'benih') return 155;
  if (t === 'tunas') return 135;
  return 50;
}

/**
 * Array of room numbers on stone `stone` (1-based) of `tower`.
 */
export function roomsOnStone(tower, stone) {
  const t = normalizeTower(tower);
  if (t === 'hening') {
    const first = (stone - 1) * 10 + 1;
    return Array.from({ length: 10 }, (_, i) => first + i);
  }
  if (t === 'benih' && stone === 11) {
    return [151, 152, 153, 154, 155];
  }
  const first = (stone - 1) * 15 + 1;
  return Array.from({ length: 15 }, (_, i) => first + i);
}

/** The 1-indexed floor / stone a room belongs to. */
export function floorOf(roomOrAddress, optionalTower = null) {
  const { tower, n } = parseRoomAddress(roomOrAddress, optionalTower);
  if (tower === 'hening') return Math.ceil(n / 10);
  return Math.ceil(n / 15);
}

export const stoneOf = floorOf;

/**
 * Whether stone `stone` (1-indexed) is unlocked in `tower`.
 * - Stone 1 is always open.
 * - Stone s opens when 10 rooms of stone s - 1 are solved.
 */
export function isStoneOpen(progress, tower, stone) {
  const t = normalizeTower(tower);
  if (t === 'hening') {
    return stone <= Math.ceil(Math.min(progress.open ?? 1, 50) / 10);
  }
  if (stone <= 1) return true;
  const maxStones = totalStones(t);
  if (stone > maxStones) return false;

  const tData = progress.towers?.[t];
  if (!tData) return false;

  // Each previous stone must have at least 10 solved rooms
  for (let s = 1; s < stone; s++) {
    const rooms = roomsOnStone(t, s);
    let count = 0;
    for (const r of rooms) {
      const rec = tData.solved?.[String(r)];
      if (rec && (rec.bebas || rec.dupa || rec.steps != null)) count++;
    }
    const needed = Math.min(10, rooms.length);
    if (count < needed) return false;
  }
  return true;
}

/**
 * Whether a room is unlocked in `progress`.
 * - Within a stone, rooms open in order (room 1 open; solving n opens n + 1).
 * - A stone opens when 10 rooms of previous stone are solved.
 */
export function isRoomOpen(progress, roomOrAddress, optionalTower = null) {
  const { tower, n } = parseRoomAddress(roomOrAddress, optionalTower);
  if (tower === 'hening') {
    return n <= (progress.open ?? 1);
  }
  const maxRooms = totalRooms(tower);
  if (n < 1 || n > maxRooms) return false;

  const stone = stoneOf(n, tower);
  if (!isStoneOpen(progress, tower, stone)) return false;

  const rooms = roomsOnStone(tower, stone);
  const idx = rooms.indexOf(n);
  if (idx <= 0) return true; // First room of an open stone is always open

  // Room n opens if room n - 1 on this stone is solved
  const prevRoom = rooms[idx - 1];
  const tData = progress.towers?.[tower];
  const rec = tData?.solved?.[String(prevRoom)];
  return !!(rec && (rec.bebas || rec.dupa || rec.steps != null));
}

/**
 * Opens room `n + 1` if it isn't already open.
 */
export function openRoom(progress, roomOrAddress, optionalTower = null) {
  const { tower, n } = parseRoomAddress(roomOrAddress, optionalTower);
  if (tower === 'hening') {
    if (n + 1 > progress.open) progress.open = n + 1;
    return progress;
  }

  if (!progress.towers) {
    progress.towers = { benih: defaultTowerProgress('benih'), tunas: defaultTowerProgress('tunas') };
  }
  if (!progress.towers[tower]) {
    progress.towers[tower] = defaultTowerProgress(tower);
  }
  const tData = progress.towers[tower];
  if (n + 1 > tData.open) tData.open = n + 1;
  return progress;
}

/**
 * Checks whether room n is solved in progress.
 */
export function isRoomSolved(progress, roomOrAddress, optionalTower = null) {
  const { tower, n } = parseRoomAddress(roomOrAddress, optionalTower);
  if (tower === 'hening') {
    const s = progress.solved?.[String(n)];
    return !!(s && (s.bebas || s.dupa || s.steps != null));
  }
  const tData = progress.towers?.[tower];
  const s = tData?.solved?.[String(n)];
  return !!(s && (s.bebas || s.dupa || s.steps != null));
}

/**
 * Checks whether a push count achieves the golden mark for a room
 * (pushes <= stored solution pushes in sets-solutions.json).
 */
export function checkGolden(tower, room, pushes) {
  const t = normalizeTower(tower);
  if (t === 'hening') return false;
  const sol = getSolution(room, t);
  if (!sol || sol.pushes == null || pushes == null) return false;
  return pushes <= sol.pushes;
}

/**
 * Whether room has earned the golden mark (jejak emas).
 */
export function isGolden(progress, roomOrAddress, optionalTower = null) {
  const { tower, n } = parseRoomAddress(roomOrAddress, optionalTower);
  if (tower === 'hening') return false;
  const list = progress.towers?.[tower]?.golden;
  return Array.isArray(list) && list.includes(n);
}

/**
 * Picks one open, unsolved room deterministically from local date and tower.
 * Returns null if all open rooms are solved (or none left).
 */
export function getDailyRoom(progress, tower, date = new Date()) {
  const t = normalizeTower(tower);
  if (t === 'hening') return null;
  const max = totalRooms(t);
  const eligible = [];
  for (let n = 1; n <= max; n++) {
    if (isRoomOpen(progress, { tower: t, n }) && !isRoomSolved(progress, { tower: t, n })) {
      eligible.push(n);
    }
  }
  if (eligible.length === 0) return null;

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const dateStr = `${y}-${m}-${d}`;
  const key = `${t}:${dateStr}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = ((hash << 5) - hash + key.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % eligible.length;
  return eligible[idx];
}

/**
 * Records a solve in `mode`, keeping best values independently.
 */
export function recordSolve(progress, roomOrAddress, mode, stats, optionalTower = null) {
  const { tower, n } = parseRoomAddress(roomOrAddress, optionalTower);
  if (tower === 'hening') {
    const key = String(n);
    if (!progress.solved[key]) progress.solved[key] = {};
    const existing = progress.solved[key][mode];
    if (!existing) {
      progress.solved[key][mode] = { ...stats };
    } else {
      const merged = { ...existing };
      for (const field of Object.keys(stats)) {
        const value = stats[field];
        if (merged[field] == null || value < merged[field]) merged[field] = value;
      }
      progress.solved[key][mode] = merged;
    }
    return progress;
  }

  if (!progress.towers) {
    progress.towers = { benih: defaultTowerProgress('benih'), tunas: defaultTowerProgress('tunas') };
  }
  if (!progress.towers[tower]) {
    progress.towers[tower] = defaultTowerProgress(tower);
  }
  const tData = progress.towers[tower];
  const key = String(n);
  if (!tData.solved[key]) tData.solved[key] = {};
  const existing = tData.solved[key][mode];
  if (!existing) {
    tData.solved[key][mode] = { ...stats };
  } else {
    const merged = { ...existing };
    for (const field of Object.keys(stats)) {
      const value = stats[field];
      if (merged[field] == null || value < merged[field]) merged[field] = value;
    }
    tData.solved[key][mode] = merged;
  }

  // Golden mark (jejak emas): pushes <= stored solution pushes
  const sol = getSolution(n, tower);
  if (sol && stats.pushes != null && stats.pushes <= sol.pushes) {
    if (!Array.isArray(tData.golden)) tData.golden = [];
    if (!tData.golden.includes(n)) {
      tData.golden.push(n);
      tData.golden.sort((a, b) => a - b);
    }
  }

  return progress;
}

/** Whether all rooms of `floor` / stone are solved. */
export function isFloorLit(progress, floor, optionalTower = null) {
  const tower = normalizeTower(optionalTower);
  if (tower === 'hening') {
    const first = (floor - 1) * 10 + 1;
    for (let room = first; room < first + 10; room++) {
      const s = progress.solved[String(room)];
      if (!s || (!s.bebas && !s.dupa && s.steps == null)) return false;
    }
    return true;
  }

  const tData = progress.towers?.[tower];
  if (!tData) return false;
  const rooms = roomsOnStone(tower, floor);
  for (const r of rooms) {
    const s = tData.solved[String(r)];
    if (!s || (!s.bebas && !s.dupa && s.steps == null)) return false;
  }
  return true;
}

export const isStoneLit = isFloorLit;

/** Marks `floor` / stone as lit (idempotent). */
export function markFloorLit(progress, floor, optionalTower = null) {
  const tower = normalizeTower(optionalTower);
  if (tower === 'hening') {
    if (!progress.floorsLit.includes(floor)) progress.floorsLit.push(floor);
    return progress;
  }

  if (!progress.towers) {
    progress.towers = { benih: defaultTowerProgress('benih'), tunas: defaultTowerProgress('tunas') };
  }
  if (!progress.towers[tower]) {
    progress.towers[tower] = defaultTowerProgress(tower);
  }
  const tData = progress.towers[tower];
  if (!tData.stonesLit.includes(floor)) tData.stonesLit.push(floor);
  if (tData.stonesLit.length >= totalStones(tower)) {
    tData.top = true;
  }
  return progress;
}

export const markStoneLit = markFloorLit;

// --- in-memory singleton ---------------------------------------------------

let cached = null;

/** Loads progress once, then returns that same object on every later call. */
export function getProgress() {
  if (!cached) cached = load();
  return cached;
}

/** Replaces the in-memory progress object and saves it. */
export function setProgress(p) {
  cached = p;
  save(cached);
  return cached;
}

/** Saves the current in-memory progress object (a no-op if none was ever loaded). */
export function saveProgress() {
  save(getProgress());
}

/**
 * The lowest room that is open but not yet solved in `tower`.
 */
export function nextRoom(p, optionalTower = null) {
  const tower = normalizeTower(optionalTower);
  if (tower === 'hening') {
    const openUpTo = Math.min(p.open, 50);
    for (let n = 1; n <= openUpTo; n++) {
      const s = p.solved[String(n)];
      if (!s || (!s.bebas && !s.dupa && s.steps == null)) return n;
    }
    return 50;
  }

  const max = totalRooms(tower);
  const tData = p.towers?.[tower];
  for (let n = 1; n <= max; n++) {
    if (isRoomOpen(p, { tower, n })) {
      const s = tData?.solved?.[String(n)];
      if (!s || (!s.bebas && !s.dupa && s.steps == null)) return n;
    }
  }
  return max;
}

/** The highest floor / stone whose first room is open. */
export function openFloors(p, optionalTower = null) {
  const tower = normalizeTower(optionalTower);
  if (tower === 'hening') {
    return Math.ceil(Math.min(p.open, 50) / 10);
  }
  const max = totalStones(tower);
  let count = 1;
  while (count < max && isStoneOpen(p, tower, count + 1)) {
    count++;
  }
  return count;
}

export const openStones = openFloors;
