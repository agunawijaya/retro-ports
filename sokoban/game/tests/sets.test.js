import { describe, it, expect } from 'vitest';
import { parseXsb } from '../tools/import-sets.mjs';
import { room, sets, counts } from '../src/data/sets.js';
import { parseLevel, validateLevel } from '../src/core/level.js';

describe('sets XSB parser', () => {
  it('parses hand-written XSB covering all valid symbols, comments, titles, and floor aliases', () => {
    const fixture = `
; Test Level 1 - basic symbols and comments
'Level 1 Title'
  ######
  #@   #
  # $ .#
  ######

; Test Level 2 - alternative floor symbols -, _, object on target *, wanderer on target +
'Level 2 Title'
#######
#+---*#
#_$$..#
#######
`;

    const parsed = parseXsb(fixture);
    expect(parsed).toHaveLength(2);

    // Check level 1
    const lvl1 = parseLevel(parsed[0]);
    expect(lvl1.start).toEqual({ r: 1, c: 1 });
    expect(lvl1.objects).toHaveLength(1);
    expect(lvl1.targets).toHaveLength(1);
    const val1 = validateLevel(lvl1);
    expect(val1.ok).toBe(true);

    // Check level 2 (covers -, _, *, +, $)
    const lvl2 = parseLevel(parsed[1]);
    expect(lvl2.start).toEqual({ r: 1, c: 1 }); // + is wanderer on target
    expect(lvl2.targets).toHaveLength(4); // + (target), * (target), .. (2 targets)
    expect(lvl2.objects).toHaveLength(3); // * (object), $$ (2 objects)
    // Note: lvl2 has 3 objects and 4 targets in this test check, let's verify symbols were parsed:
    expect(lvl2.raw[1][1]).toBe('+');
    expect(lvl2.raw[1][2]).toBe(' '); // - converted to space
    expect(lvl2.raw[1][5]).toBe('*');
    expect(lvl2.raw[2][1]).toBe(' '); // _ converted to space
  });
});

describe('sets data integrity and room() lookup', () => {
  it('asserts counts for benih (155) and tunas (135)', () => {
    expect(counts.benih).toBe(155);
    expect(counts.tunas).toBe(135);
    expect(sets.benih).toHaveLength(155);
    expect(sets.tunas).toHaveLength(135);
  });

  it('exposes room(tower, n) with original 1-based numbering', () => {
    const b1 = room('benih', 1);
    expect(b1).not.toBeNull();
    expect(b1.number).toBe(1);
    expect(Array.isArray(b1.rows)).toBe(true);

    const b155 = room('benih', 155);
    expect(b155).not.toBeNull();
    expect(b155.number).toBe(155);

    const t1 = room('tunas', 1);
    expect(t1).not.toBeNull();
    expect(t1.number).toBe(1);

    const t135 = room('tunas', 135);
    expect(t135).not.toBeNull();
    expect(t135.number).toBe(135);

    // Out-of-bounds or unknown tower returns null
    expect(room('benih', 0)).toBeNull();
    expect(room('benih', 156)).toBeNull();
    expect(room('tunas', 136)).toBeNull();
    expect(room('unknown', 1)).toBeNull();
  });

  it('verifies that every room in both sets has objects = targets and passes validation', () => {
    for (let i = 1; i <= 155; i++) {
      const r = room('benih', i);
      expect(r).toBeDefined();
      const level = parseLevel(r.rows);
      expect(level.objects.length).toBe(level.targets.length);
      const val = validateLevel(level);
      expect(val.ok, `Benih room ${i} validation failed: ${val.problems.join(', ')}`).toBe(true);
    }

    for (let i = 1; i <= 135; i++) {
      const r = room('tunas', i);
      expect(r).toBeDefined();
      const level = parseLevel(r.rows);
      expect(level.objects.length).toBe(level.targets.length);
      const val = validateLevel(level);
      expect(val.ok, `Tunas room ${i} validation failed: ${val.problems.join(', ')}`).toBe(true);
    }
  });
});
