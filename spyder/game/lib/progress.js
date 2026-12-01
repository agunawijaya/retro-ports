/*
 * Spyder — progress and settings, kept in localStorage.
 *
 * Saved under one key, `spyder.progress.v1`:
 *
 *   {
 *     cleared:  { [roomId]: { best, bestCombo, untouched, time } },
 *     found:    [roomId, …]          secret rooms discovered
 *     settings: { character, difficulty, volume, shake, particles, grain },
 *     lastRoom: roomId | null
 *   }
 *
 * Storage can be missing or refuse to work (private windows, blocked site
 * data, file:// in some browsers, a full quota). Every read and write is
 * wrapped, and when storage is not available the game keeps playing with
 * an in-memory copy — it simply forgets when the page closes.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const KEY = 'spyder.progress.v1';

  const DEFAULT_SETTINGS = {
    character: 'exterminator',
    difficulty: 'normal', // 'easy' | 'normal' | 'hard'
    volume: { master: 0.8, music: 0.55, sfx: 0.9 },
    shake: true,
    particles: 'normal', // 'normal' | 'reduced'
    grain: true,
  };

  function blank() {
    return { cleared: {}, found: [], keys: { cellar: false, garden: false }, sparedSacs: null, unlocked: ['vacuum'], coins: 0, lore: {}, seenCutscenes: [], seenEndings: [], secretNotes: [], settings: clone(DEFAULT_SETTINGS), lastRoom: null };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  // Keep what is valid in a saved object, fill the rest with defaults, so a
  // save from an older build (or a hand-edited one) never breaks the game.
  function sanitise(raw) {
    const data = blank();
    if (!raw || typeof raw !== 'object') return data;
    if (raw.cleared && typeof raw.cleared === 'object') {
      for (const [id, rec] of Object.entries(raw.cleared)) {
        if (!rec || typeof rec !== 'object') continue;
        data.cleared[id] = {
          best: Number(rec.best) || 0,
          bestCombo: Number(rec.bestCombo) || 1,
          untouched: Boolean(rec.untouched),
          time: Number(rec.time) || 0,
        };
      }
    }
    if (Array.isArray(raw.found)) data.found = raw.found.filter((id) => typeof id === 'string');
    data.sparedSacs = typeof raw.sparedSacs === 'boolean' ? raw.sparedSacs : null;
    data.unlocked = Array.isArray(raw.unlocked) ? raw.unlocked.filter((id) => typeof id === 'string') : ['vacuum'];
    if (!data.unlocked.includes('vacuum')) data.unlocked.unshift('vacuum');
    data.coins = Math.max(0, Number(raw.coins) || 0);
    data.lore = (raw.lore && typeof raw.lore === 'object') ? { ...raw.lore } : {};

    // Save migration (prompt 12, L2): already cleared rooms grant unlocks on load.
    if (data.cleared['living-room'] && !data.unlocked.includes('web-cutter')) data.unlocked.push('web-cutter');
    if (data.cleared['dining-room'] && !data.unlocked.includes('foam-spray')) data.unlocked.push('foam-spray');

    // Cutscene history (prompt 18, L2)
    data.seenCutscenes = Array.isArray(raw.seenCutscenes) ? raw.seenCutscenes.filter((id) => typeof id === 'string') : [];
    data.seenEndings = Array.isArray(raw.seenEndings) ? raw.seenEndings.filter((id) => typeof id === 'string') : [];
    const seenMigrate = [
      ['front-porch', 'prologue'],
      ['dining-room', 'after-act-1'],
      ['kids-bedroom', 'after-act-2'],
      ['attic', 'after-act-3'],
    ];
    for (const [roomId, csId] of seenMigrate) {
      if (data.cleared[roomId] && !data.seenCutscenes.includes(csId)) data.seenCutscenes.push(csId);
    }

    // Secret-room map notes (prompt 19, L2 fix): "There's more house than you
    // think." shows once per newly opened room, not once ever — so it is a
    // list of room ids, not a flag.
    data.secretNotes = Array.isArray(raw.secretNotes) ? raw.secretNotes.filter((id) => typeof id === 'string') : [];

    // Secret room keys (prompt 19, L1)
    data.keys = {
      cellar: Boolean(raw?.keys?.cellar),
      garden: Boolean(raw?.keys?.garden),
    };
    // Migration: attic cleared grants cellar key; basement cleared grants garden door
    if (data.cleared['attic']) data.keys.cellar = true;
    if (data.cleared['basement']) data.keys.garden = true;

    if (typeof raw.lastRoom === 'string') data.lastRoom = raw.lastRoom;
    const s = raw.settings || {};
    const d = data.settings;
    if (['exterminator'].includes(s.character)) d.character = s.character;
    if (['easy', 'normal', 'hard'].includes(s.difficulty)) d.difficulty = s.difficulty;
    if (s.volume && typeof s.volume === 'object') {
      for (const k of ['master', 'music', 'sfx']) {
        const v = Number(s.volume[k]);
        if (Number.isFinite(v)) d.volume[k] = S.clamp(v, 0, 1);
      }
    }
    if (typeof s.shake === 'boolean') d.shake = s.shake;
    if (['normal', 'reduced'].includes(s.particles)) d.particles = s.particles;
    if (typeof s.grain === 'boolean') d.grain = s.grain;
    return data;
  }

  // Probe once: can we actually write? (Reading can work while writing throws.)
  function probeStorage() {
    try {
      const store = window.localStorage;
      const probe = `${KEY}.probe`;
      store.setItem(probe, '1');
      store.removeItem(probe);
      return store;
    } catch {
      return null;
    }
  }

  const store = probeStorage();
  let data = blank();

  const progress = {
    // False when the browser will not let us keep anything.
    storageAvailable: Boolean(store),

    load() {
      data = blank();
      if (!store) return data;
      try {
        const text = store.getItem(KEY);
        if (text) data = sanitise(JSON.parse(text));
      } catch {
        data = blank(); // unreadable save: start fresh rather than crash
      }
      return data;
    },

    save() {
      if (!store) return false;
      try {
        store.setItem(KEY, JSON.stringify(data));
        return true;
      } catch {
        return false;
      }
    },

    get data() {
      return data;
    },

    get settings() {
      return data.settings;
    },

    // Volumes merge (one slider at a time); everything else replaces.
    updateSettings(patch) {
      const { volume, ...rest } = patch;
      Object.assign(data.settings, rest);
      if (volume) data.settings.volume = { ...data.settings.volume, ...volume };
      this.save();
    },

    // A save is worth "Continue" once the player has entered or cleared anything.
    hasSave() {
      return Boolean(data.lastRoom) || Object.keys(data.cleared).length > 0;
    },

    isCleared(id) {
      return Boolean(data.cleared[id]);
    },

    isFound(id) {
      if (id === 'basement') return Boolean(data.keys?.cellar || data.found.includes('basement'));
      if (id === 'greenhouse') return Boolean(data.keys?.garden || data.found.includes('greenhouse'));
      if (id === 'the-wall') return Boolean((this.isCleared('basement') && this.isCleared('greenhouse')) || data.found.includes('the-wall'));
      return data.found.includes(id);
    },

    hasKey(key) {
      return Boolean(data.keys && data.keys[key]);
    },

    setKey(key, value = true) {
      if (!data.keys) data.keys = { cellar: false, garden: false };
      data.keys[key] = Boolean(value);
      this.save();
    },

    grantKeys() {
      this.setKey('cellar', true);
      this.setKey('garden', true);
    },

    setSparedSacs(value) {
      if (data.sparedSacs !== null || typeof value !== 'boolean') return data.sparedSacs;
      data.sparedSacs = value;
      this.save();
      return data.sparedSacs;
    },

    get sparedSacs() {
      return data.sparedSacs;
    },

    get keys() {
      return data.keys;
    },

    isLoreFound(id) {
      return Boolean(data.lore && data.lore[id]);
    },

    recordLore(id) {
      if (!data.lore) data.lore = {};
      data.lore[id] = true;
      this.save();
    },

    get lore() {
      return data.lore;
    },

    secretNoteSeen(id) {
      return Array.isArray(data.secretNotes) && data.secretNotes.includes(id);
    },

    markSecretNote(id) {
      if (!Array.isArray(data.secretNotes)) data.secretNotes = [];
      if (!data.secretNotes.includes(id)) {
        data.secretNotes.push(id);
        this.save();
      }
    },

    hasSeenCutscene(id) {
      return Array.isArray(data.seenCutscenes) && data.seenCutscenes.includes(id);
    },

    markCutsceneSeen(id) {
      if (!Array.isArray(data.seenCutscenes)) data.seenCutscenes = [];
      if (!data.seenCutscenes.includes(id)) {
        data.seenCutscenes.push(id);
        this.save();
      }
    },

    hasSeenEnding(id) {
      return Array.isArray(data.seenEndings) && data.seenEndings.includes(id);
    },

    markEndingSeen(id) {
      if (!Array.isArray(data.seenEndings)) data.seenEndings = [];
      if (!data.seenEndings.includes(id)) {
        data.seenEndings.push(id);
        this.save();
      }
    },

    record(id) {
      return data.cleared[id] || null;
    },

    // Keep the best of each figure across replays.
    recordClear(id, { score, bestCombo, untouched, time }) {
      const old = data.cleared[id];
      data.cleared[id] = {
        best: Math.max(old?.best ?? 0, score),
        bestCombo: Math.max(old?.bestCombo ?? 1, bestCombo),
        untouched: Boolean(old?.untouched || untouched),
        time: old?.time ? Math.min(old.time, time) : time,
      };

      // Unlocks (prompts/12-weapons.md, L2)
      let unlockedWeapon = null;
      if (id === 'living-room' && !data.unlocked.includes('web-cutter')) {
        data.unlocked.push('web-cutter');
        unlockedWeapon = 'web-cutter';
      } else if (id === 'dining-room' && !data.unlocked.includes('foam-spray')) {
        data.unlocked.push('foam-spray');
        unlockedWeapon = 'foam-spray';
      }

      this.save();
      return { firstClear: !old, isNewBest: !old || score > old.best, record: data.cleared[id], unlockedWeapon };
    },

    unlock(weaponId) {
      if (!data.unlocked.includes(weaponId)) {
        data.unlocked.push(weaponId);
        this.save();
      }
    },

    addCoins(amount) {
      data.coins = (data.coins || 0) + amount;
      this.save();
      return data.coins;
    },

    setLastRoom(id) {
      data.lastRoom = id;
      this.save();
    },

    // New game: tear up the work orders, keep the settings.
    reset() {
      const settings = data.settings;
      data = blank();
      data.settings = settings;
      this.save();
    },

    sanitise(raw) {
      return sanitise(raw);
    },
  };

  S.progress = progress;
})();
