/**
 * @file Renders 2D schematic sheet for Prompt 06a deliverable.
 * Generates 4 cells (Microban 1-80, 81-155; Mas Microban 1-70, 71-135)
 * as 2D schematic grids, then composes them into review/prompts/06a-sets-import/sheet.jpg.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseLevel } from '../src/core/level.js';
import { paths, makeSheet, scratchDir } from './review.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GAME_DIR = path.resolve(__dirname, '..');

/**
 * Renders an N x M grid of rooms into a 960x540 JPEG canvas.
 */
async function renderSetsGrid(roomsList, solutionsData, outPath, { gridCols = 10, gridRows = 8 } = {}) {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });

  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
  });

  const jostFontPath = path.join(paths.root, 'game/src/assets/fonts/jost-400.woff2');
  let jostBase64 = '';
  if (fs.existsSync(jostFontPath)) {
    jostBase64 = fs.readFileSync(jostFontPath).toString('base64');
  }

  const dataUri = await page.evaluate(
    async ({ rooms, solutions, fontB64, cols, rows }) => {
      if (fontB64) {
        const fontFace = new FontFace('Jost', `url(data:font/woff2;base64,${fontB64})`);
        await fontFace.load();
        document.fonts.add(fontFace);
      }

      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#2b2833';
      ctx.fillRect(0, 0, 960, 540);

      const cellW = 960 / cols;
      const gridH = 475; // leave room at bottom above caption strip
      const cellH = gridH / rows;

      function drawHexagon(cx, cy, radius) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 6;
          const hx = cx + radius * Math.cos(angle);
          const hy = cy + radius * Math.sin(angle);
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
      }

      for (let i = 0; i < rooms.length; i++) {
        const room = rooms[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cellX = col * cellW;
        const cellY = row * cellH;

        const sol = solutions[String(room.number)];
        const label = sol ? `${room.number} · ${sol.steps}/${sol.pushes}` : `${room.number}`;

        // Room label
        ctx.fillStyle = '#efe8f2';
        ctx.font = '500 8.5px "Jost", -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, cellX + cellW / 2, cellY + 9);

        // Determine board area
        const maxBoardW = cellW - 6;
        const maxBoardH = cellH - 12;
        const tileSize = Math.max(1, Math.min(
          Math.floor(maxBoardW / room.cols),
          Math.floor(maxBoardH / room.rows),
          5
        ));

        const boardPixelW = room.cols * tileSize;
        const boardPixelH = room.rows * tileSize;
        const startX = cellX + Math.floor((cellW - boardPixelW) / 2);
        const startY = cellY + 11 + Math.floor((maxBoardH - boardPixelH) / 2);

        // 1. Floor (#f2ece4)
        ctx.fillStyle = '#f2ece4';
        for (let r = 0; r < room.rows; r++) {
          for (let c = 0; c < room.cols; c++) {
            if (room.inside[r]?.[c] && !room.wall[r]?.[c]) {
              ctx.fillRect(startX + c * tileSize, startY + r * tileSize, tileSize, tileSize);
            }
          }
        }

        // 2. Walls (#8f8ab8)
        ctx.fillStyle = '#8f8ab8';
        for (let r = 0; r < room.rows; r++) {
          for (let c = 0; c < room.cols; c++) {
            if (room.wall[r]?.[c]) {
              ctx.fillRect(startX + c * tileSize, startY + r * tileSize, tileSize, tileSize);
            }
          }
        }

        // 3. Targets (rings)
        ctx.strokeStyle = '#8f8ab8';
        ctx.lineWidth = Math.max(0.8, tileSize * 0.15);
        const ringR = Math.max(tileSize * 0.32, 1);
        for (const tgt of room.targets) {
          const cx = startX + tgt.c * tileSize + tileSize / 2;
          const cy = startY + tgt.r * tileSize + tileSize / 2;
          ctx.beginPath();
          ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 4. Objects (hexagons #5c5270)
        ctx.fillStyle = '#5c5270';
        const hexR = Math.max(tileSize * 0.35, 1.2);
        for (const obj of room.objects) {
          const cx = startX + obj.c * tileSize + tileSize / 2;
          const cy = startY + obj.r * tileSize + tileSize / 2;
          drawHexagon(cx, cy, hexR);
        }

        // 5. Start dot (#c75d4d)
        if (room.start) {
          ctx.fillStyle = '#c75d4d';
          const cx = startX + room.start.c * tileSize + tileSize / 2;
          const cy = startY + room.start.r * tileSize + tileSize / 2;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(tileSize * 0.22, 0.8), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      return canvas.toDataURL('image/jpeg', 0.9);
    },
    {
      rooms: roomsList,
      solutions: solutionsData,
      fontB64: jostBase64,
      cols: gridCols,
      rows: gridRows,
    }
  );

  const b64 = dataUri.replace(/^data:image\/jpeg;base64,/, '');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
  await browser.close();
  return outPath;
}

export async function buildSetsSheet() {
  const setsPath = path.resolve(GAME_DIR, 'src/data/sets.generated.json');
  const solutionsPath = path.resolve(GAME_DIR, 'src/data/sets-solutions.json');

  const setsData = JSON.parse(fs.readFileSync(setsPath, 'utf8'));
  const solutionsData = JSON.parse(fs.readFileSync(solutionsPath, 'utf8'));

  const scratch = scratchDir('06a-sets-sheet');

  function prepareRooms(rawRooms) {
    return rawRooms.map((r) => {
      const parsed = parseLevel(r.rows);
      return {
        number: r.number,
        rows: parsed.rows,
        cols: parsed.cols,
        inside: parsed.inside,
        wall: parsed.wall,
        targets: parsed.targets,
        objects: parsed.objects,
        start: parsed.start,
      };
    });
  }

  const benihRooms = prepareRooms(setsData.benih);
  const tunasRooms = prepareRooms(setsData.tunas);

  // Cell 1: Microban 1-80 (80 rooms -> 10 x 8)
  const c1Rooms = benihRooms.slice(0, 80);
  const c1Path = path.join(scratch, 'microban-1-80.jpg');
  console.log('Rendering Cell 1: Microban 1–80...');
  await renderSetsGrid(c1Rooms, solutionsData.benih, c1Path, { gridCols: 10, gridRows: 8 });

  // Cell 2: Microban 81-155 (75 rooms -> 10 x 8)
  const c2Rooms = benihRooms.slice(80);
  const c2Path = path.join(scratch, 'microban-81-155.jpg');
  console.log('Rendering Cell 2: Microban 81–155...');
  await renderSetsGrid(c2Rooms, solutionsData.benih, c2Path, { gridCols: 10, gridRows: 8 });

  // Cell 3: Mas Microban 1-70 (70 rooms -> 10 x 7)
  const c3Rooms = tunasRooms.slice(0, 70);
  const c3Path = path.join(scratch, 'mas-microban-1-70.jpg');
  console.log('Rendering Cell 3: Mas Microban 1–70...');
  await renderSetsGrid(c3Rooms, solutionsData.tunas, c3Path, { gridCols: 10, gridRows: 7 });

  // Cell 4: Mas Microban 71-135 (65 rooms -> 10 x 7)
  const c4Rooms = tunasRooms.slice(70);
  const c4Path = path.join(scratch, 'mas-microban-71-135.jpg');
  console.log('Rendering Cell 4: Mas Microban 71–135...');
  await renderSetsGrid(c4Rooms, solutionsData.tunas, c4Path, { gridCols: 10, gridRows: 7 });

  const cells = [
    { src: c1Path, label: 'Microban 1–80 · Menara Benih (155 tingkat)' },
    { src: c2Path, label: 'Microban 81–155 · Menara Benih (155 tingkat)' },
    { src: c3Path, label: 'Mas Microban 1–70 · Menara Tunas (135 tingkat)' },
    { src: c4Path, label: 'Mas Microban 71–135 · Menara Tunas (135 tingkat)' },
  ];

  console.log('Composing 4-cell sheet with makeSheet...');
  const sheetPath = await makeSheet('06a-sets-import', cells);
  console.log('Sheet generated at:', sheetPath);
  return sheetPath;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildSetsSheet().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
