/**
 * @file Loads David W. Skinner's sets (Microban and Mas Microban).
 * Exposes room(tower, n) using the author's 1-based ordering.
 */

let setsData = null;

// Vite static import glob
try {
  const setsMods = import.meta.glob('./sets.generated.json', { eager: true });
  if (setsMods['./sets.generated.json']) {
    setsData = setsMods['./sets.generated.json'].default || setsMods['./sets.generated.json'];
  }
} catch {
  // Not in Vite
}

// Fallback for Node.js / Vitest environment
if (!setsData && typeof process !== 'undefined' && process.versions?.node) {
  try {
    const fs = await import(/* @vite-ignore */ 'node:fs');
    const path = await import(/* @vite-ignore */ 'node:path');
    const { fileURLToPath } = await import(/* @vite-ignore */ 'node:url');
    const dir = path.dirname(fileURLToPath(import.meta.url));

    const setsFile = path.join(dir, 'sets.generated.json');
    if (fs.existsSync(setsFile)) {
      setsData = JSON.parse(fs.readFileSync(setsFile, 'utf8'));
    }
  } catch {
    // File unavailable
  }
}

/**
 * Normalizes tower name to canonical key ('benih' or 'tunas').
 * @param {string} tower
 * @returns {'benih' | 'tunas' | null}
 */
export function normalizeTower(tower) {
  if (!tower || typeof tower !== 'string') return null;
  const t = tower.trim().toLowerCase();
  if (t === 'benih' || t === 'microban' || t === 'menara benih') return 'benih';
  if (t === 'tunas' || t === 'mas-microban' || t === 'mas_microban' || t === 'mas microban' || t === 'menara tunas') return 'tunas';
  return null;
}

/**
 * Returns room n (1-based) from the specified tower set.
 *
 * @param {'benih' | 'tunas' | string} tower Set name ('benih' or 'tunas')
 * @param {number|string} n 1-based level number
 * @returns {{ number: number, rows: string[], objects: number } | null}
 */
export function room(tower, n) {
  const key = normalizeTower(tower);
  if (!key || !setsData || !Array.isArray(setsData[key])) return null;

  const num = typeof n === 'number' ? n : parseInt(n, 10);
  if (!Number.isInteger(num) || num < 1 || num > setsData[key].length) return null;

  return setsData[key][num - 1] ?? null;
}

export const sets = {
  benih: setsData?.benih ?? [],
  tunas: setsData?.tunas ?? [],
};

export const counts = {
  benih: sets.benih.length,
  tunas: sets.tunas.length,
};

export default {
  room,
  sets,
  counts,
  normalizeTower,
};
