/**
 * @file Unit tests for the young towers' base stones (prompt 06d fix 1,
 * defect 1): every place's activation cell is walkable on its own grid and
 * reachable on foot, so every place works by its key (1–5, and 6 for the
 * bridge back) and by tap.
 */

import { describe, it, expect } from 'vitest';
import { baseStonePlaces, baseStoneLevel, gardenBeds, GARDEN_BED_RADIUS } from '../src/world/base-stone.js';
import { roomsOnStone, TOWERS, COURTYARD } from '../src/world/stone-layout.js';
import { createGame } from '../src/core/game.js';
import { findPath } from '../src/core/path.js';

for (const tower of ['benih', 'tunas']) {
  describe(`the ${tower} base stone walk grid (06d fix 1, defect 1)`, () => {
    const places = baseStonePlaces(tower);

    it('keeps every place activation cell walkable on its own grid', () => {
      const level = baseStoneLevel(tower);
      for (const place of places) {
        for (const a of place.activationCells ?? [place.activation]) {
          expect(level.wall[a.r][a.c], `${place.id} activation (${a.r}, ${a.c})`).toBe(false);
        }
      }
    });

    it('keeps the platform recess at the centre unwalkable, and the cells next to it walkable (but the torii\'s)', () => {
      const level = baseStoneLevel(tower);
      expect(level.wall[3][3], 'the recess cell').toBe(true);
      // The cells beside the recess must stay walkable: closing them would cut
      // the Kebun corner off from the rest of the stone.
      for (const [r, c] of [[2, 3], [3, 2], [3, 4]]) {
        expect(level.wall[r][c], `cell (${r}, ${c}) beside the recess`).toBe(false);
      }
      // (4, 3) is the torii's own cell — the Gerbang's place (06d fix 3).
      expect(level.wall[4][3], 'the torii cell').toBe(true);
    });

    it('reaches every activation cell on foot from the bridge landing', () => {
      const game = createGame(baseStoneLevel(tower));
      for (const place of places) {
        for (const a of place.activationCells ?? [place.activation]) {
          const path = findPath(game, { r: a.r, c: a.c });
          expect(path, `${place.id} activation (${a.r}, ${a.c}) reachable`).not.toBeNull();
        }
      }
    });

    it('reaches the bridge back on foot from every other place', () => {
      const bridge = places.find((p) => p.id === 'jembatan');
      for (const place of places) {
        if (place === bridge) continue;
        const game = createGame(baseStoneLevel(tower, { ...place.activation }));
        const path = findPath(game, { ...bridge.activation });
        expect(path, `from ${place.id} to the bridge`).not.toBeNull();
      }
    });
  });

  describe(`the ${tower} base stone's rim and walk-around places (06d fix 3, §13.3)`, () => {
    const places = baseStonePlaces(tower);

    it('the Jembatan\'s activation is the walkable rim cell nearest the bridge\'s first stepping stone home', () => {
      const level = baseStoneLevel(tower);
      const walkable = (r, c) =>
        r >= 0 && r < 7 && c >= 0 && c < 7 && !level.wall[r][c];
      const bridge = places.find((p) => p.id === 'jembatan');
      const bp = TOWERS[tower].baseStone.position;
      // The first stone met walking home: the chain's last stone (against this rim).
      const chain = tower === 'benih' ? COURTYARD.steppingStonesBenih : COURTYARD.steppingStonesTunas;
      const s = chain[6];
      const sx = s.x - bp.x;
      const sz = s.z - bp.z;

      const a = bridge.activation;
      expect(walkable(a.r, a.c), `jembatan activation (${a.r}, ${a.c}) walkable`).toBe(true);
      // On the outer ring of the walkable disc: a 4-neighbour is unwalkable or off the grid.
      const rim = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => !walkable(a.r + dr, a.c + dc));
      expect(rim, `jembatan activation (${a.r}, ${a.c}) on the rim`).toBe(true);
      // The nearest walkable cell to that stone.
      let best = null;
      let bestD = Infinity;
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if (!walkable(r, c)) continue;
          const d = Math.hypot(c - 3 - sx, r - 3 - sz);
          if (d < bestD) {
            bestD = d;
            best = { r, c };
          }
        }
      }
      expect(a, 'jembatan activation is the nearest walkable cell to the stone').toEqual(best);
      // And the bridge keeps no blocked cell on the plate.
      expect(bridge.cells).toEqual([]);
    });

    it.each(['kolam', 'prasasti'])('%s can be approached from any side: every walkable side-neighbour is an activation tile', (id) => {
      const level = baseStoneLevel(tower);
      const place = places.find((p) => p.id === id);
      expect(place.activationCells.length, `${id} has more than one activation cell`).toBeGreaterThan(1);
      const own = new Set(place.cells.map(([r, c]) => `${r},${c}`));
      for (const a of place.activationCells) {
        expect(level.wall[a.r][a.c], `${id} activation (${a.r}, ${a.c}) walkable`).toBe(false);
        const beside = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => own.has(`${a.r + dr},${a.c + dc}`));
        expect(beside, `${id} activation (${a.r}, ${a.c}) beside the place`).toBe(true);
      }
      expect(place.activationCells).toContainEqual(place.activation);
    });
  });

  describe(`the ${tower} Kebun beds (06d fix 2, defect 4)`, () => {
    const beds = gardenBeds(tower);
    const spec = TOWERS[tower];

    it(`has one bed per tower stone (${spec.stoneCount}), in angle order along the outer ring`, () => {
      expect(beds).toHaveLength(spec.stoneCount);
      beds.forEach((bed, k) => {
        expect(bed.stone).toBe(k + 1);
        expect(bed.r).toBe(GARDEN_BED_RADIUS);
        const d = Math.hypot(bed.x, bed.z);
        // On the outer ring, the whole patch inside the stone's rim (R 3.8).
        expect(d, `bed ${bed.stone} on the outer ring`).toBeGreaterThan(2.5);
        expect(d + bed.r, `bed ${bed.stone} inside the rim`).toBeLessThanOrEqual(3.8 + 1e-9);
      });
    });

    it('holds exactly its stone\'s rooms, every room of the tower exactly once', () => {
      const seen = [];
      for (const bed of beds) {
        expect(bed.spots.map((s) => s.room)).toEqual(roomsOnStone(tower, bed.stone));
        seen.push(...bed.spots.map((s) => s.room));
      }
      const total = tower === 'benih' ? 155 : 135;
      expect(seen).toHaveLength(total);
      expect(new Set(seen).size).toBe(total);
      expect(Math.min(...seen)).toBe(1);
      expect(Math.max(...seen)).toBe(total);
    });

    it('lays every spot inside its own bed, in a tight cluster (spacing about 0.13)', () => {
      for (const bed of beds) {
        for (const spot of bed.spots) {
          const d = Math.hypot(spot.x - bed.x, spot.z - bed.z);
          expect(d, `room ${spot.room} inside bed ${bed.stone}`).toBeLessThanOrEqual(bed.r + 1e-9);
        }
        for (let i = 0; i < bed.spots.length; i++) {
          for (let j = i + 1; j < bed.spots.length; j++) {
            const d = Math.hypot(bed.spots[i].x - bed.spots[j].x, bed.spots[i].z - bed.spots[j].z);
            expect(d, `spots ${bed.spots[i].room} and ${bed.spots[j].room} not on top of each other`).toBeGreaterThan(0.12);
          }
        }
      }
    });

    it('overlaps no place and no path cell: centres, activations and the paths between them stay bare', () => {
      for (const bed of beds) {
        for (const place of baseStonePlaces(tower)) {
          for (const [r, c] of place.cells) {
            const d = Math.hypot(
              Math.max(Math.abs(bed.x - (c - 3)) - 0.5, 0),
              Math.max(Math.abs(bed.z - (r - 3)) - 0.5, 0),
            );
            expect(d, `bed ${bed.stone} clear of ${place.id} (${r}, ${c})`).toBeGreaterThanOrEqual(bed.r - 1e-9);
          }
          // Activation tiles: the plants keep off the wanderer's feet (the
          // cell's centre), per gardenExclusions (06d fix 3).
          for (const a of place.activationCells ?? [place.activation]) {
            const d = Math.hypot(bed.x - (a.c - 3), bed.z - (a.r - 3));
            expect(d, `bed ${bed.stone} clear of ${place.id}'s feet (${a.r}, ${a.c})`).toBeGreaterThanOrEqual(bed.r + 0.12 - 1e-9);
          }
        }
        // The stone's centre (the platform recess) stays bare.
        expect(Math.hypot(bed.x, bed.z), `bed ${bed.stone} clear of the recess`).toBeGreaterThanOrEqual(1.28 + bed.r - 1e-9);
      }
    });

    it('keeps the beds apart from each other', () => {
      for (let i = 0; i < beds.length; i++) {
        for (let j = i + 1; j < beds.length; j++) {
          const d = Math.hypot(beds[i].x - beds[j].x, beds[i].z - beds[j].z);
          expect(d, `beds ${beds[i].stone} and ${beds[j].stone} overlap`).toBeGreaterThanOrEqual(2 * GARDEN_BED_RADIUS - 1e-9);
        }
      }
    });
  });
}
