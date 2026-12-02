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
    customDifficulty: 4,
    gameSpeed: 100,
    volume: { master: 0.8, music: 0.55, sfx: 0.9 },
    shake: true,
    particles: 'normal', // 'normal' | 'reduced'
    grain: true,
    crt: false,
    glow: 1,
    reduceFlashing: false,
    highContrast: false,
    captions: false,
    autoFire: false,
    aimAssist: 1,
    keymap: {
      left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
      jump: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
      fire: ['Space', 'KeyJ', 'KeyK'], swap: ['KeyQ', 'KeyE'], pause: ['Escape', 'KeyP'],
    },
  };

  function blank() {
    return {
      cleared: {}, freePlay: {}, found: [], keys: { cellar: false, garden: false }, sparedSacs: null,
      unlocked: ['vacuum'], coins: 0, lore: {}, seenCutscenes: [], seenEndings: [], secretNotes: [],
      settings: clone(DEFAULT_SETTINGS), lastRoom: null,
      // Prompt 24 — brass tokens, merit stamps, the Workshop and the Daily Job.
      tokens: 0, stamps: {}, upgrades: { pump: 0, tank: 0, hands: 0 },
      finishes: { vacuum: 'factory', 'web-cutter': 'factory', 'foam-spray': 'factory' },
      outfits: {}, daily: { jobs: 0, history: [] }, totals: { websTorn: 0, snips: 0, stomps: 0 },
    };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  // Prompt 24, L1 — brass tokens earned at every room's results:
  //   floor(score / 250) + 10 untouched + 5 best combo ≥ ×5
  //   + 20 the first time a room is cleaned in story.
  // The Heir's Free Play ×1.25 is applied after the flat parts.
  function tokensFor(score, bestCombo, untouched, { firstClear = false, freePlay = false, character = null } = {}) {
    let t = Math.max(0, Math.floor(Number(score) / 250) || 0);
    if (untouched) t += 10;
    if (bestCombo >= 5) t += 5;
    if (!freePlay && firstClear) t += 20;
    if (freePlay && character === 'heir') t = Math.round(t * 1.25);
    return Math.max(0, t);
  }

  // One-time save migration (prompt 24, L1): an existing save without a
  // `tokens` field gets the tokens its recorded bests would already have
  // earned, so the Workshop does not open empty for a returning player.
  function migrateTokens(data) {
    let t = 0;
    for (const rec of Object.values(data.cleared || {})) {
      t += tokensFor(rec.best, rec.bestCombo, rec.untouched, { firstClear: true, freePlay: false });
    }
    for (const per of Object.values(data.freePlay || {})) {
      for (const [charId, rec] of Object.entries(per || {})) {
        t += tokensFor(rec.best, rec.combo, rec.untouched, { firstClear: false, freePlay: true, character: charId });
      }
    }
    return t;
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

    // Free Play per-room, per-character bests (prompt 23, L1):
    //   freePlay[roomId][characterId] = { best, combo, time, untouched }
    data.freePlay = {};
    if (raw.freePlay && typeof raw.freePlay === 'object') {
      for (const [roomId, per] of Object.entries(raw.freePlay)) {
        if (!per || typeof per !== 'object') continue;
        const room = {};
        for (const [charId, rec] of Object.entries(per)) {
          if (!rec || typeof rec !== 'object') continue;
          room[charId] = {
            best: Math.max(0, Number(rec.best) || 0),
            combo: Math.max(1, Number(rec.combo) || 1),
            time: Number(rec.time) > 0 ? Number(rec.time) : 0,
            untouched: Boolean(rec.untouched),
          };
        }
        if (Object.keys(room).length) data.freePlay[roomId] = room;
      }
    }

    // Prompt 24 — brass tokens (with the one-time migration), merit stamps,
    // Workshop purchases, the Daily Job and the lifetime totals the stamps
    // are scored from. All are sanitised like the rest: bad values fall back
    // to defaults rather than breaking the game.
    if (raw.tokens === undefined) data.tokens = migrateTokens(data);
    else data.tokens = Math.max(0, Number(raw.tokens) || 0);

    data.stamps = (raw.stamps && typeof raw.stamps === 'object') ? { ...raw.stamps } : {};
    data.upgrades = { pump: 0, tank: 0, hands: 0 };
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      for (const k of ['pump', 'tank', 'hands']) data.upgrades[k] = S.clamp(Math.floor(Number(raw.upgrades[k]) || 0), 0, 3);
    }
    data.finishes = { vacuum: 'factory', 'web-cutter': 'factory', 'foam-spray': 'factory' };
    if (raw.finishes && typeof raw.finishes === 'object') {
      for (const k of ['vacuum', 'web-cutter', 'foam-spray']) {
        if (typeof raw.finishes[k] === 'string') data.finishes[k] = raw.finishes[k];
      }
    }
    // Outfits: { owned: [ids], worn: id | null } per character. An old save
    // stored one id string per character; that outfit is owned and worn.
    data.outfits = {};
    if (raw.outfits && typeof raw.outfits === 'object') {
      for (const [cid, v] of Object.entries(raw.outfits)) {
        if (typeof v === 'string' && v) data.outfits[cid] = { owned: [v], worn: v };
        else if (v && typeof v === 'object' && Array.isArray(v.owned)) {
          const owned = [...new Set(v.owned.filter((x) => typeof x === 'string' && x))];
          data.outfits[cid] = { owned, worn: owned.includes(v.worn) ? v.worn : null };
        } else data.outfits[cid] = { owned: [], worn: null };
      }
    }
    data.daily = {
      jobs: Math.max(0, Number(raw.daily?.jobs) || 0),
      history: Array.isArray(raw.daily?.history) ? raw.daily.history.filter((h) => h && typeof h === 'object') : [],
    };
    data.totals = {
      websTorn: Math.max(0, Number(raw.totals?.websTorn) || 0),
      snips: Math.max(0, Number(raw.totals?.snips) || 0),
      stomps: Math.max(0, Number(raw.totals?.stomps) || 0),
    };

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
    if (['exterminator', 'kid', 'heir', 'hunter'].includes(s.character)) d.character = s.character;
    if (['easy', 'normal', 'hard'].includes(s.difficulty)) d.difficulty = s.difficulty;
    if (s.difficulty === 'custom') d.difficulty = 'custom';
    d.customDifficulty = S.clamp(Math.round(Number(s.customDifficulty) || 4), 1, 10);
    if ([100, 85, 70].includes(Number(s.gameSpeed))) d.gameSpeed = Number(s.gameSpeed);
    if (s.volume && typeof s.volume === 'object') {
      for (const k of ['master', 'music', 'sfx']) {
        const v = Number(s.volume[k]);
        if (Number.isFinite(v)) d.volume[k] = S.clamp(v, 0, 1);
      }
    }
    if (typeof s.shake === 'boolean') d.shake = s.shake;
    if (['normal', 'reduced'].includes(s.particles)) d.particles = s.particles;
    if (typeof s.grain === 'boolean') d.grain = s.grain;
    if (typeof s.crt === 'boolean') d.crt = s.crt;
    if (Number.isFinite(Number(s.glow))) d.glow = S.clamp(Number(s.glow), 0, 1);
    if (typeof s.reduceFlashing === 'boolean') d.reduceFlashing = s.reduceFlashing;
    if (typeof s.highContrast === 'boolean') d.highContrast = s.highContrast;
    if (typeof s.captions === 'boolean') d.captions = s.captions;
    if (typeof s.autoFire === 'boolean') d.autoFire = s.autoFire;
    if ([0, 1, 2].includes(Number(s.aimAssist))) d.aimAssist = Number(s.aimAssist);
    if (s.keymap && typeof s.keymap === 'object') {
      for (const action of Object.keys(d.keymap)) {
        const keys = s.keymap[action];
        if (Array.isArray(keys) && keys.length && keys.every((key) => typeof key === 'string')) d.keymap[action] = keys.slice(0, 2);
      }
    }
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
      const { volume, keymap, ...rest } = patch;
      Object.assign(data.settings, rest);
      if (volume) data.settings.volume = { ...data.settings.volume, ...volume };
      if (keymap) data.settings.keymap = { ...data.settings.keymap, ...keymap };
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
        // Prompt 24: an ending can earn a stamp (The House Is Clean, etc.).
        S.ledger?.onEnding?.(id);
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

    // ── Free Play (prompt 23, L1) ─────────────────────────────────────
    // Story progress (cleared, map stamps, unlocks, keys) is never touched
    // by a Free Play clear; the per-room, per-character best lives apart.

    freePlayBest(roomId, characterId) {
      return (data.freePlay && data.freePlay[roomId] && data.freePlay[roomId][characterId]) || null;
    },

    recordFreePlay(roomId, characterId, { score, bestCombo, untouched, time }) {
      if (!data.freePlay) data.freePlay = {};
      if (!data.freePlay[roomId]) data.freePlay[roomId] = {};
      const old = data.freePlay[roomId][characterId];
      data.freePlay[roomId][characterId] = {
        best: Math.max(old?.best ?? 0, score),
        combo: Math.max(old?.combo ?? 1, bestCombo),
        time: old?.time ? Math.min(old.time, time) : time,
        untouched: Boolean(old?.untouched || untouched),
      };
      this.save();
      return {
        firstClear: !old,
        isNewBest: !old || score > old.best,
        record: data.freePlay[roomId][characterId],
      };
    },

    get freePlay() {
      return data.freePlay;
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

    // ── Prompt 24: brass tokens ────────────────────────────────────────

    get tokens() {
      return data.tokens || 0;
    },

    // Earn tokens for a finished room (story or Free Play). Returns the
    // amount earned and the running total so the results card can show it.
    earnTokens(score, bestCombo, untouched, opts = {}) {
      const t = tokensFor(score, bestCombo, untouched, opts);
      data.tokens = (data.tokens || 0) + t;
      this.save();
      return { tokens: t, total: data.tokens };
    },

    spendTokens(amount) {
      if ((data.tokens || 0) < amount) return false;
      data.tokens -= amount;
      this.save();
      return true;
    },

    // ── Prompt 24: merit stamps ────────────────────────────────────────

    get stamps() {
      return data.stamps;
    },
    isStamped(id) {
      return Boolean(data.stamps && data.stamps[id]);
    },
    stampDate(id) {
      return (data.stamps && data.stamps[id]) || null;
    },
    // Record a stamp once; true only the first time (the earned tag plays).
    stamp(id) {
      if (!data.stamps) data.stamps = {};
      if (data.stamps[id]) return false;
      data.stamps[id] = new Date().toISOString().slice(0, 10);
      this.save();
      return true;
    },
    stampCount() {
      return Object.keys(data.stamps || {}).length;
    },

    // ── Prompt 24: Workshop (upgrades, finishes, outfits) ───────────────
    // Each buy method spends the tokens itself, so it reads as one action.

    get upgrades() {
      return data.upgrades;
    },
    upgradeLevel(id) {
      return data.upgrades?.[id] || 0;
    },
    // Levels cost 100 / 200 / 350. Returns false if maxed or unaffordable.
    buyUpgrade(id) {
      const PRICES = { pump: [100, 200, 350], tank: [100, 200, 350], hands: [100, 200, 350] };
      if (!PRICES[id]) return false;
      const level = data.upgrades[id];
      if (level >= 3) return false;
      const price = PRICES[id][level];
      if ((data.tokens || 0) < price) return false;
      data.tokens -= price;
      data.upgrades[id] += 1;
      this.save();
      return true;
    },
    // Refund only upgrades (never finishes or outfits), for a pure arcade run.
    // Levels cost 100 / 200 / 350, so a level-3 upgrade refunds 650.
    resetUpgrades() {
      const COST = [100, 200, 350];
      const refundFor = (level) => COST.slice(0, level).reduce((a, b) => a + b, 0);
      const refund = refundFor(data.upgrades.pump) + refundFor(data.upgrades.tank) + refundFor(data.upgrades.hands);
      data.upgrades = { pump: 0, tank: 0, hands: 0 };
      data.tokens = (data.tokens || 0) + refund;
      this.save();
      return refund;
    },
    get finishes() {
      return data.finishes;
    },
    finishOf(weaponId) {
      return data.finishes?.[weaponId] || 'factory';
    },
    buyFinish(weaponId, finishId, price) {
      if (!data.finishes[weaponId]) return false;
      if (data.finishes[weaponId] === finishId) return false;
      if ((data.tokens || 0) < price) return false;
      data.tokens -= price;
      data.finishes[weaponId] = finishId;
      this.save();
      return true;
    },
    get outfits() {
      return data.outfits;
    },
    outfitOf(characterId) {
      return data.outfits?.[characterId]?.worn || null;
    },
    ownsOutfit(characterId, outfitId) {
      return Boolean(data.outfits?.[characterId]?.owned?.includes(outfitId));
    },
    // Wear an owned outfit, or null for the character's default.
    wearOutfit(characterId, outfitId) {
      if (outfitId !== null && !this.ownsOutfit(characterId, outfitId)) return false;
      if (!data.outfits) data.outfits = {};
      if (!data.outfits[characterId]) data.outfits[characterId] = { owned: [], worn: null };
      data.outfits[characterId].worn = outfitId;
      this.save();
      return true;
    },
    buyOutfit(characterId, outfitId, price) {
      if (this.ownsOutfit(characterId, outfitId)) return false;
      if ((data.tokens || 0) < price) return false;
      data.tokens -= price;
      if (!data.outfits) data.outfits = {};
      if (!data.outfits[characterId]) data.outfits[characterId] = { owned: [], worn: null };
      data.outfits[characterId].owned.push(outfitId);
      data.outfits[characterId].worn = outfitId;
      this.save();
      return true;
    },

    // ── Prompt 24: Daily Job ───────────────────────────────────────────

    get daily() {
      return data.daily;
    },
    // Record a finished daily job (best of the day counts). Keeps every
    // entry for the per-modifier best; the board shows the last 14 days.
    recordDaily(entry) {
      if (!data.daily) data.daily = { jobs: 0, history: [] };
      const today = (entry && entry.date) || new Date().toISOString().slice(0, 10);
      const existing = data.daily.history.find((h) => h.date === today);
      if (existing) {
        if (entry.score > existing.score) Object.assign(existing, entry);
      } else {
        data.daily.history.unshift(entry);
      }
      data.daily.jobs = data.daily.history.length;
      this.save();
      return entry;
    },

    // ── Prompt 24: lifetime totals for the "grind" stamps ───────────────

    get totals() {
      return data.totals;
    },
    addTotal(key, n = 1) {
      if (!data.totals) data.totals = { websTorn: 0, snips: 0, stomps: 0 };
      if (!(key in data.totals)) data.totals[key] = 0;
      data.totals[key] += n;
      this.save();
      return data.totals[key];
    },

    sanitise(raw) {
      return sanitise(raw);
    },
  };

  S.progress = progress;
})();
