/**
 * @file Importer for David W. Skinner's Microban and Mas Microban level sets.
 * Parses XSB files, validates each level with validateLevel, asserts counts (155 & 135),
 * and writes src/data/sets.generated.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { trimRows, parseLevel, validateLevel } from '../src/core/level.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Parses raw XSB text into an array of trimmed level row arrays.
 * Handles '#' wall, ' '/'-'/'_' floor, '.' target, '$' object, '*' object on target,
 * '@' start, '+' start on target; comments/titles (; or ' or non-maze lines) ignored;
 * blank-line separated.
 *
 * @param {string} text Raw XSB content
 * @returns {string[][]} Array of trimmed row arrays
 */
export function parseXsb(text) {
  if (!text || typeof text !== 'string') return [];
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const levels = [];
  let currentLevelLines = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Semicolon comments, single-quote titles, or blank lines
    if (trimmed.startsWith(';') || trimmed.startsWith("'") || trimmed.length === 0) {
      if (currentLevelLines.length > 0) {
        const trimmedRows = trimRows(currentLevelLines);
        if (trimmedRows.length > 0) {
          levels.push(trimmedRows);
        }
        currentLevelLines = [];
      }
      continue;
    }

    // Must be valid XSB line with maze characters
    const isLevelLine = /^[# _\-\.\$\*@\+]+$/.test(rawLine) && /[#\.\$\*@\+]/.test(rawLine);
    if (!isLevelLine) {
      if (currentLevelLines.length > 0) {
        const trimmedRows = trimRows(currentLevelLines);
        if (trimmedRows.length > 0) {
          levels.push(trimmedRows);
        }
        currentLevelLines = [];
      }
      continue;
    }

    // Floor aliases '-' and '_' become spaces
    const normalized = rawLine.replace(/[-_]/g, ' ');
    currentLevelLines.push(normalized);
  }

  if (currentLevelLines.length > 0) {
    const trimmedRows = trimRows(currentLevelLines);
    if (trimmedRows.length > 0) {
      levels.push(trimmedRows);
    }
  }

  return levels;
}

/**
 * Analyzes and validates an imported set.
 *
 * @param {string[][]} rawLevels
 * @param {string} setName
 * @param {number} expectedCount
 * @returns {{ rooms: object[], stats: object, failures: object[] }}
 */
function processSet(rawLevels, setName, expectedCount) {
  if (rawLevels.length !== expectedCount) {
    throw new Error(
      `Set ${setName}: expected ${expectedCount} levels, found ${rawLevels.length}`
    );
  }

  let maxArea = 0;
  let maxBoard = { rows: 0, cols: 0 };
  let minObj = Infinity;
  let maxObj = -Infinity;
  const objs = [];
  const failures = [];
  const rooms = [];

  rawLevels.forEach((rows, idx) => {
    const number = idx + 1;
    const lvl = parseLevel(rows);
    const val = validateLevel(lvl);

    if (!val.ok) {
      failures.push({ number, problems: val.problems });
    }

    const area = lvl.rows * lvl.cols;
    if (area > maxArea) {
      maxArea = area;
      maxBoard = { rows: lvl.rows, cols: lvl.cols };
    }

    const count = lvl.objects.length;
    if (count < minObj) minObj = count;
    if (count > maxObj) maxObj = count;
    objs.push(count);

    rooms.push({
      number,
      rows,
      objects: count,
      rowsCount: lvl.rows,
      colsCount: lvl.cols,
    });
  });

  objs.sort((a, b) => a - b);
  const median = objs[Math.floor(objs.length / 2)] ?? 0;

  const stats = {
    count: rooms.length,
    largestBoard: `${maxBoard.rows} × ${maxBoard.cols}`,
    largestArea: maxArea,
    objects: { min: minObj, median, max: maxObj },
  };

  return { rooms, stats, failures };
}

/**
 * Runs the sets import and writes src/data/sets.generated.json.
 */
export async function runImportSets() {
  const setsDir = path.resolve(__dirname, '../src/data/sets');
  const microbanPath = path.join(setsDir, 'microban.xsb');
  const masMicrobanPath = path.join(setsDir, 'mas-microban.xsb');

  if (!fs.existsSync(microbanPath) || !fs.existsSync(masMicrobanPath)) {
    throw new Error(`Sets XSB files missing in ${setsDir}. Download them first.`);
  }

  const microbanText = fs.readFileSync(microbanPath, 'utf8');
  const masMicrobanText = fs.readFileSync(masMicrobanPath, 'utf8');

  const rawBenih = parseXsb(microbanText);
  const rawTunas = parseXsb(masMicrobanText);

  const benih = processSet(rawBenih, 'benih (Microban)', 155);
  const tunas = processSet(rawTunas, 'tunas (Mas Microban)', 135);

  const outputPath = path.resolve(__dirname, '../src/data/sets.generated.json');
  const payload = {
    source: "David W. Skinner (Microban and Mas Microban)",
    generated: new Date().toISOString(),
    counts: {
      benih: benih.rooms.length,
      tunas: tunas.rooms.length,
    },
    benih: benih.rooms,
    tunas: tunas.rooms,
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2), 'utf8');

  console.log('=== Sets Import Report ===');
  console.log(`Benih (Microban): ${benih.stats.count} levels | largest: ${benih.stats.largestBoard} | objects: min=${benih.stats.objects.min}, median=${benih.stats.objects.median}, max=${benih.stats.objects.max}`);
  if (benih.failures.length > 0) {
    console.warn(`Benih validation failures (${benih.failures.length}):`, benih.failures);
  } else {
    console.log('Benih validation: 155/155 passed cleanly.');
  }

  console.log(`Tunas (Mas Microban): ${tunas.stats.count} levels | largest: ${tunas.stats.largestBoard} | objects: min=${tunas.stats.objects.min}, median=${tunas.stats.objects.median}, max=${tunas.stats.objects.max}`);
  if (tunas.failures.length > 0) {
    console.warn(`Tunas validation failures (${tunas.failures.length}):`, tunas.failures);
  } else {
    console.log('Tunas validation: 135/135 passed cleanly.');
  }

  console.log(`Successfully wrote ${outputPath}`);
  return { benih, tunas };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runImportSets().catch((err) => {
    console.error('Sets import failed:', err);
    process.exit(1);
  });
}
