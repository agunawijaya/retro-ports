/*
 * Spyder — the four characters (prompt 23, L2).
 *
 * A `S.characters` registry: `{ id, name, unlock(progress), passive, look,
 * quips }`. Story mode is always the Exterminator with no passive and the
 * existing look; the other three (and the Exterminator's own Free Play
 * passive) only come into play inside a Free Play run.
 *
 * `look` names the held-model / outfit blockout that hero.js reaches for
 * (see the `// ART: blockout - …` drawing functions in hero.js). `passive`
 * is the character's Free Play perk; story mode never reads it, so the
 * Exterminator there stays byte-for-byte the hero of every earlier prompt.
 * `quips` are the results-card lines (prompt 23, T1 — approved).
 */
(function () {
  'use strict';

  const S = window.Spyder;

  // How many lore items the player has actually found (found, not seen).
  function loreCount(progress) {
    const lore = progress && progress.data ? progress.data.lore : null;
    if (!lore || typeof lore !== 'object') return 0;
    return Object.values(lore).filter(Boolean).length;
  }

  const CHARACTERS = [
    {
      id: 'exterminator',
      name: 'The Exterminator',
      unlock: () => true,
      condition: 'from the start',
      passive: { damage: 1.2, cooldown: 0.85 },
      look: 'exterminator',
      quips: [], // he stays quiet, as in the story
    },
    {
      id: 'kid',
      name: 'The Curious Kid',
      unlock: (progress) => loreCount(progress) >= 6,
      condition: 'find 6 lore items',
      passive: { speed: 1.15, shimmer: true },
      look: 'kid',
      quips: [
        "Mum says I can't come in here. Worth it.",
        "I'm telling everyone at school.",
        'That one was THIS big.',
      ],
    },
    {
      id: 'heir',
      name: 'The Heir',
      unlock: (progress) => Boolean(progress && progress.data && Array.isArray(progress.data.seenEndings) && progress.data.seenEndings.length > 0),
      condition: 'see any ending',
      passive: { tokenBonus: 1.25, nerve: 25 },
      look: 'heir',
      quips: [
        "That's one room off the list.",
        'Tea after this. Strong tea.',
        'Mind the skirting boards.',
      ],
    },
    {
      id: 'hunter',
      name: 'The Ghost Hunter',
      unlock: (progress) => Boolean(progress && progress.isCleared && progress.isCleared('the-wall')),
      condition: 'clear The Wall',
      passive: { emf: true, emfRadius: 520 },
      look: 'hunter',
      quips: [
        'Readings off the chart. Probably spiders.',
        'Not a ghost. This time.',
        "I'll be back at midnight.",
      ],
    },
  ];

  const byId = new Map(CHARACTERS.map((c) => [c.id, c]));

  // A stable, seeded quip pick so a given room + character always reads the
  // same on the results card (screenshots are reproducible).
  function quipFor(characterId, roomId) {
    const character = byId.get(characterId);
    if (!character || !character.quips.length) return '';
    let seed = 7;
    for (const part of [characterId, roomId]) {
      for (let i = 0; i < part.length; i++) seed = (seed * 31 + part.charCodeAt(i)) >>> 0;
    }
    return character.quips[seed % character.quips.length];
  }

  S.characters = {
    list() {
      return CHARACTERS.slice();
    },
    get(id) {
      return byId.get(id) || null;
    },
    isUnlocked(id, progress) {
      const character = byId.get(id);
      if (!character) return false;
      return Boolean(character.unlock(progress));
    },
    loreCount,
    quipFor,
  };
})();
