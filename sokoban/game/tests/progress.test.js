/**
 * @file Tests for `src/state/progress.js` (`ARCHITECTURE.md` §8).
 *
 * No jsdom is configured for this project, so plain Node has no global
 * `localStorage` — exactly the "storage unavailable" case the module must
 * survive. Tests that need storage to be *available* stub a minimal
 * in-memory `localStorage` on `globalThis` and remove it afterward.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as progress from '../src/state/progress.js';

function installFakeStorage() {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  return store;
}

function installThrowingStorage() {
  globalThis.localStorage = {
    getItem() { throw new Error('storage disabled'); },
    setItem() { throw new Error('storage disabled'); },
  };
}

afterEach(() => {
  delete globalThis.localStorage;
});

describe('state/progress.js', () => {
  it('defaultProgress() matches the documented shape', () => {
    expect(progress.defaultProgress()).toEqual({
      open: 1,
      solved: {},
      assisted: [],
      floorsLit: [],
      ending: false,
      lastRoom: 1,
      towers: {
        benih: {
          open: 1,
          solved: {},
          assisted: [],
          stonesLit: [],
          golden: [],
          top: false,
          lastRoom: 1,
        },
        tunas: {
          open: 1,
          solved: {},
          assisted: [],
          stonesLit: [],
          golden: [],
          top: false,
          lastRoom: 1,
        },
      },
    });
  });

  it('load() returns the default when localStorage is unavailable (no global at all)', () => {
    expect(typeof localStorage).toBe('undefined');
    expect(progress.load()).toEqual(progress.defaultProgress());
  });

  it('save() silently no-ops when localStorage is unavailable', () => {
    expect(() => progress.save(progress.defaultProgress())).not.toThrow();
  });

  it('load() returns the default when localStorage throws', () => {
    installThrowingStorage();
    expect(progress.load()).toEqual(progress.defaultProgress());
  });

  it('save() silently no-ops when localStorage throws', () => {
    installThrowingStorage();
    expect(() => progress.save({ open: 2 })).not.toThrow();
  });

  it('round-trips through a working localStorage', () => {
    installFakeStorage();
    const p = progress.defaultProgress();
    progress.openRoom(p, 1);
    progress.save(p);
    expect(progress.load()).toEqual(p);
  });

  it('load() falls back to defaults for corrupt JSON', () => {
    const store = installFakeStorage();
    store.set('hening.progress.v1', '{not json');
    expect(progress.load()).toEqual(progress.defaultProgress());
  });

  describe('openRoom', () => {
    it('opens n + 1 when it is past the current open room', () => {
      const p = progress.defaultProgress();
      progress.openRoom(p, 1);
      expect(p.open).toBe(2);
    });

    it('never closes a room already open', () => {
      const p = progress.defaultProgress();
      p.open = 10;
      progress.openRoom(p, 2); // solving room 2 again should not drop open back to 3
      expect(p.open).toBe(10);
    });
  });

  describe('recordSolve', () => {
    it('stores a first solve as-is', () => {
      const p = progress.defaultProgress();
      progress.recordSolve(p, 5, 'bebas', { steps: 20, pushes: 10 });
      expect(p.solved['5'].bebas).toEqual({ steps: 20, pushes: 10 });
    });

    it('keeps the better value per field independently, never overwriting with worse', () => {
      const p = progress.defaultProgress();
      progress.recordSolve(p, 5, 'bebas', { steps: 20, pushes: 10 });
      // Worse steps (30 > 20), better pushes (5 < 10): each field keeps its own best.
      progress.recordSolve(p, 5, 'bebas', { steps: 30, pushes: 5 });
      expect(p.solved['5'].bebas).toEqual({ steps: 20, pushes: 5 });
    });

    it('keeps dupa and bebas records independent for the same room', () => {
      const p = progress.defaultProgress();
      progress.recordSolve(p, 5, 'bebas', { steps: 20, pushes: 10 });
      progress.recordSolve(p, 5, 'dupa', { steps: 15, pushes: 8, timeMs: 12000 });
      expect(p.solved['5'].bebas).toEqual({ steps: 20, pushes: 10 });
      expect(p.solved['5'].dupa).toEqual({ steps: 15, pushes: 8, timeMs: 12000 });
    });

    it('tracks timeMs the same way, independently of steps/pushes', () => {
      const p = progress.defaultProgress();
      progress.recordSolve(p, 1, 'dupa', { steps: 10, pushes: 4, timeMs: 9000 });
      progress.recordSolve(p, 1, 'dupa', { steps: 8, pushes: 6, timeMs: 15000 });
      expect(p.solved['1'].dupa).toEqual({ steps: 8, pushes: 4, timeMs: 9000 });
    });
  });

  describe('isFloorLit / markFloorLit', () => {
    it('is false until all 10 rooms of the floor are solved', () => {
      const p = progress.defaultProgress();
      for (let n = 1; n <= 9; n++) progress.recordSolve(p, n, 'bebas', { steps: 1, pushes: 1 });
      expect(progress.isFloorLit(p, 1)).toBe(false);
      progress.recordSolve(p, 10, 'bebas', { steps: 1, pushes: 1 });
      expect(progress.isFloorLit(p, 1)).toBe(true);
    });

    it('checks the right 10-room range for a later floor', () => {
      const p = progress.defaultProgress();
      for (let n = 11; n <= 20; n++) progress.recordSolve(p, n, 'bebas', { steps: 1, pushes: 1 });
      expect(progress.isFloorLit(p, 2)).toBe(true);
      expect(progress.isFloorLit(p, 1)).toBe(false);
      expect(progress.isFloorLit(p, 3)).toBe(false);
    });

    it('markFloorLit is idempotent', () => {
      const p = progress.defaultProgress();
      progress.markFloorLit(p, 1);
      progress.markFloorLit(p, 1);
      expect(p.floorsLit).toEqual([1]);
    });
  });

  describe('getProgress / setProgress / saveProgress (prompt 02-tower-glue §3)', () => {
    it('getProgress() loads once and returns that same object on every later call', () => {
      const a = progress.getProgress();
      const b = progress.getProgress();
      expect(a).toBe(b);
    });

    it('setProgress() replaces the in-memory object and saves it', () => {
      installFakeStorage();
      const p = { ...progress.defaultProgress(), open: 9 };
      progress.setProgress(p);
      expect(progress.getProgress()).toBe(p);
      expect(progress.load()).toEqual(p);
    });

    it('saveProgress() saves whatever the in-memory object currently holds', () => {
      const store = installFakeStorage();
      const p = progress.getProgress();
      p.open = 7;
      progress.saveProgress();
      expect(JSON.parse(store.get('hening.progress.v1')).open).toBe(7);
    });
  });

  describe('nextRoom', () => {
    it('is the lowest open-but-unsolved room', () => {
      const p = progress.defaultProgress();
      p.open = 5;
      progress.recordSolve(p, 1, 'bebas', { steps: 1, pushes: 1 });
      progress.recordSolve(p, 2, 'bebas', { steps: 1, pushes: 1 });
      expect(progress.nextRoom(p)).toBe(3);
    });

    it('is 50 once every open room up to `open` is solved', () => {
      const p = progress.defaultProgress(); // open: 1
      progress.recordSolve(p, 1, 'bebas', { steps: 1, pushes: 1 }); // the only open room, now solved
      expect(progress.nextRoom(p)).toBe(50);
    });

    it('never looks past room 50', () => {
      const p = progress.defaultProgress();
      p.open = 999;
      expect(progress.nextRoom(p)).toBe(1); // room 1 is open and unsolved regardless of how high `open` climbed
    });
  });

  describe('floorOf / openFloors', () => {
    it('floorOf maps a room to its 1-indexed floor', () => {
      expect(progress.floorOf(1)).toBe(1);
      expect(progress.floorOf(10)).toBe(1);
      expect(progress.floorOf(11)).toBe(2);
      expect(progress.floorOf(50)).toBe(5);
    });

    it('openFloors is the highest floor whose first room is open', () => {
      const p = progress.defaultProgress();
      p.open = 23;
      expect(progress.openFloors(p)).toBe(3);
    });

    it('openFloors caps at room 50', () => {
      const p = progress.defaultProgress();
      p.open = 999;
      expect(progress.openFloors(p)).toBe(5);
    });
  });

  describe('Young towers (GAME-DESIGN.md §4.3 & §4.5)', () => {
    it('both young towers are open from the start with room 1 open', () => {
      const p = progress.defaultProgress();
      expect(progress.isStoneOpen(p, 'benih', 1)).toBe(true);
      expect(progress.isStoneOpen(p, 'tunas', 1)).toBe(true);
      expect(progress.isRoomOpen(p, { tower: 'benih', n: 1 })).toBe(true);
      expect(progress.isRoomOpen(p, { tower: 'tunas', n: 1 })).toBe(true);
      expect(progress.isRoomOpen(p, { tower: 'benih', n: 2 })).toBe(false);
      expect(progress.isRoomOpen(p, { tower: 'tunas', n: 2 })).toBe(false);
    });

    it('rooms within a stone unlock in order', () => {
      const p = progress.defaultProgress();
      expect(progress.isRoomOpen(p, { tower: 'benih', n: 2 })).toBe(false);
      progress.recordSolve(p, { tower: 'benih', n: 1 }, 'bebas', { steps: 5, pushes: 2 });
      expect(progress.isRoomOpen(p, { tower: 'benih', n: 2 })).toBe(true);
      expect(progress.isRoomOpen(p, { tower: 'benih', n: 3 })).toBe(false);
    });

    it('next stone unlocks when at least 10 rooms of the previous stone are solved', () => {
      const p = progress.defaultProgress();
      // Solve rooms 1..9 of stone 1
      for (let i = 1; i <= 9; i++) {
        progress.recordSolve(p, { tower: 'benih', n: i }, 'bebas', { steps: 10, pushes: 5 });
      }
      expect(progress.isStoneOpen(p, 'benih', 2)).toBe(false);
      expect(progress.isRoomOpen(p, { tower: 'benih', n: 16 })).toBe(false);

      // Solve 10th room of stone 1 (e.g. room 10)
      progress.recordSolve(p, { tower: 'benih', n: 10 }, 'bebas', { steps: 10, pushes: 5 });
      expect(progress.isStoneOpen(p, 'benih', 2)).toBe(true);
      // First room of stone 2 (room 16) is now open even though rooms 11..15 are unsolved!
      expect(progress.isRoomOpen(p, { tower: 'benih', n: 16 })).toBe(true);
      expect(progress.isRoomOpen(p, { tower: 'benih', n: 17 })).toBe(false);
    });

    it('stone rim lights only when all rooms of that stone are solved', () => {
      const p = progress.defaultProgress();
      for (let i = 1; i <= 14; i++) {
        progress.recordSolve(p, { tower: 'benih', n: i }, 'bebas', { steps: 1, pushes: 1 });
      }
      expect(progress.isStoneLit(p, 1, 'benih')).toBe(false);
      progress.recordSolve(p, { tower: 'benih', n: 15 }, 'bebas', { steps: 1, pushes: 1 });
      expect(progress.isStoneLit(p, 1, 'benih')).toBe(true);

      progress.markStoneLit(p, 1, 'benih');
      expect(p.towers.benih.stonesLit).toContain(1);
    });

    it('tower top lights when all stones are lit', () => {
      const p = progress.defaultProgress();
      expect(p.towers.tunas.top).toBe(false);
      // Tunas has 9 floor stones
      for (let s = 1; s <= 9; s++) {
        progress.markStoneLit(p, s, 'tunas');
      }
      expect(p.towers.tunas.top).toBe(true);
    });

    it('nextRoom finds the lowest open-and-unsolved room in young tower', () => {
      const p = progress.defaultProgress();
      expect(progress.nextRoom(p, 'benih')).toBe(1);
      progress.recordSolve(p, { tower: 'benih', n: 1 }, 'bebas', { steps: 2, pushes: 1 });
      expect(progress.nextRoom(p, 'benih')).toBe(2);
    });

    it('migrates legacy progress without towers and preserves existing data', () => {
      const legacy = {
        open: 15,
        solved: { '1': { bebas: { steps: 10, pushes: 5 } } },
        assisted: [2],
        floorsLit: [1],
        ending: false,
        lastRoom: 5,
      };
      const { migrated, data } = progress.migrateProgress(legacy);
      expect(migrated).toBe(true);
      expect(data.open).toBe(15);
      expect(data.towers.benih).toBeDefined();
      expect(data.towers.tunas).toBeDefined();
      expect(data.towers.benih.open).toBe(1);
      expect(data.towers.benih.golden).toEqual([]);
      expect(data.towers.tunas.golden).toEqual([]);
    });

    describe('golden mark rule (06c §2)', () => {
      it('awards golden mark when pushes equal stored solution pushes', () => {
        const p = progress.defaultProgress();
        // Benih room 1 stored solution pushes is 8
        progress.recordSolve(p, { tower: 'benih', n: 1 }, 'bebas', { steps: 33, pushes: 8 });
        expect(progress.isGolden(p, { tower: 'benih', n: 1 })).toBe(true);
        expect(p.towers.benih.golden).toContain(1);
      });

      it('awards golden mark when pushes are fewer than stored solution pushes', () => {
        const p = progress.defaultProgress();
        // Benih room 1 stored solution pushes is 8 -> 7 pushes is fewer
        progress.recordSolve(p, { tower: 'benih', n: 1 }, 'bebas', { steps: 30, pushes: 7 });
        expect(progress.isGolden(p, { tower: 'benih', n: 1 })).toBe(true);
        expect(p.towers.benih.golden).toContain(1);
      });

      it('does NOT award golden mark when pushes are more than stored solution pushes', () => {
        const p = progress.defaultProgress();
        // Benih room 1 stored solution pushes is 8 -> 9 pushes is more
        progress.recordSolve(p, { tower: 'benih', n: 1 }, 'bebas', { steps: 40, pushes: 9 });
        expect(progress.isGolden(p, { tower: 'benih', n: 1 })).toBe(false);
        expect(p.towers.benih.golden).not.toContain(1);
      });

      it('upgrades an existing non-golden solve when replayed with fewer/equal pushes', () => {
        const p = progress.defaultProgress();
        // First solve with more pushes
        progress.recordSolve(p, { tower: 'benih', n: 2 }, 'bebas', { steps: 25, pushes: 10 }); // solution is 3
        expect(progress.isGolden(p, { tower: 'benih', n: 2 })).toBe(false);

        // Later solve with stored pushes
        progress.recordSolve(p, { tower: 'benih', n: 2 }, 'bebas', { steps: 16, pushes: 3 });
        expect(progress.isGolden(p, { tower: 'benih', n: 2 })).toBe(true);
        expect(p.towers.benih.golden).toContain(2);
      });
    });

    describe('daily room pick (06c §2)', () => {
      it('picks deterministically from open, unsolved rooms for the same day', () => {
        const p = progress.defaultProgress();
        const date1 = new Date('2026-11-06T10:00:00');
        const pick1 = progress.getDailyRoom(p, 'benih', date1);
        const pick2 = progress.getDailyRoom(p, 'benih', date1);
        expect(pick1).toBeDefined();
        expect(pick1).toBe(pick2);
      });

      it('skips solved rooms', () => {
        const p = progress.defaultProgress();
        const date = new Date('2026-11-06T10:00:00');
        // Let rooms 1 and 2 be open
        progress.openRoom(p, { tower: 'benih', n: 1 });
        const firstPick = progress.getDailyRoom(p, 'benih', date);

        // Solve the picked room
        progress.recordSolve(p, { tower: 'benih', n: firstPick }, 'bebas', { steps: 10, pushes: 5 });

        // Next pick on the same date must not be the solved room
        const secondPick = progress.getDailyRoom(p, 'benih', date);
        expect(secondPick).not.toBe(firstPick);
      });

      it('returns null when all open rooms are solved', () => {
        const p = progress.defaultProgress();
        // Solve all 155 rooms of Benih
        for (let r = 1; r <= 155; r++) {
          progress.openRoom(p, { tower: 'benih', n: r });
          progress.recordSolve(p, { tower: 'benih', n: r }, 'bebas', { steps: 10, pushes: 5 });
        }
        expect(progress.getDailyRoom(p, 'benih')).toBe(null);
      });
    });

    describe('storage disabled (06c §2)', () => {
      it('works purely in memory and forgets on reload when storage throws', () => {
        installThrowingStorage();
        const p = progress.load();
        expect(p.towers.benih.golden).toEqual([]);

        progress.recordSolve(p, { tower: 'benih', n: 1 }, 'bebas', { steps: 33, pushes: 8 });
        expect(progress.isGolden(p, { tower: 'benih', n: 1 })).toBe(true);

        // Storage was disabled, so load() gives a fresh defaultProgress()
        const reloaded = progress.load();
        expect(reloaded.towers.benih.golden).toEqual([]);
      });
    });
  });
});
