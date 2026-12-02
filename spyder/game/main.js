/*
 * Spyder — boot and routing.
 *
 * Loads the saved progress, shows the title over the dirty Living Room,
 * and moves the player between the screens:
 *
 *   title ──Continue / New game──► house map ──a room──► the room
 *     ▲                               ▲  │                 │
 *     └──────────── Esc ──────────────┘  └─── pause / results / fled ──┘
 *
 * Between a room and the map the picture fades through soot (400 ms), so
 * the change of place reads as a cut, not a glitch. Everything else — the
 * room loop, the cards, the map — lives in lib/.
 *
 * ?qa=1 freezes time and exposes window.__spyder for screenshots; see the
 * QA section at the bottom and tools/shoot.mjs.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const frameEl = document.getElementById('frame');
  const canvas = document.getElementById('stage');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The title is always the Living Room at night, with the hero in it.
  const TITLE_ROOM = 'living-room';
  const TITLE_POSE = { x: 820, facing: -1, aim: -2.05 };

  // ── The 1920 × 1080 stage, scaled to fit the window ─────────────────

  function fitStage() {
    const scale = Math.min(window.innerWidth / S.STAGE.width, window.innerHeight / S.STAGE.height);
    frameEl.style.transform = `translate(-50%, -50%) scale(${scale})`;
    frameEl.dataset.scale = scale;
    document.documentElement.style.setProperty('--stage-scale', String(scale));
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  // ── The pieces ─────────────────────────────────────────────────────

  const progress = S.progress;
  progress.load();
  S.ledger?.refresh?.(); // prompt 24: score the data-driven stamps once at boot
  const settings = progress.settings; // one live object; everything reads it

  const audio = new S.Audio();
  audio.setVolumes(settings.volume);
  S.audio = audio; // prompt 24: the Workshop rings the till through it
  S.cutscenes?.setAudio?.(audio);
  const hud = new S.Hud(document.getElementById('hud'));

  const runtime = S.createRoomRuntime({ canvas, hud, audio, settings, frameEl, onEvent: onRoomEvent });
  const screens = S.createScreens({ hud, progress, audio, onAction, onSettingsChanged });
  audio.onCaption = (text) => screens.showCaption(text);
  const map = S.createHouseMap({
    canvas,
    settings,
    sheetEl: document.querySelector('[data-map-sheet]'),
    hintEl: document.querySelector('[data-map-hint]'),
    castEl: document.querySelector('[data-map-cast]'),
    onEnter: (id) => enterRoom(id, { freePlay: freePlayMode }),
    onLockUp: () => replayCleanEnding(),
  });
  const credits = S.createCredits({ frameEl, audio });

  let scene = 'room'; // what draws the canvas: the 'room' runtime or the 'map' desk
  let busy = false; // a fade is running: ignore buttons until it is done
  let booted = false;
  let previousScreen = 'title';
  let freePlayMode = false; // the map is in Free Play mode (prompt 23, L1)
  let lastTokensEarned = 0; // prompt 24: brass tokens just earned, for the results card

  // Browsers only allow sound after a gesture; the first click or key starts it.
  const unlockAudio = () => {
    audio.start();
    audio.setVolumes(settings.volume);
  };
  window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
  window.addEventListener('keydown', unlockAudio, { once: true, capture: true });

  // ── Loop ───────────────────────────────────────────────────────────

  let previous = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    runtime.pollGamepad();
    if (S.cutscenes && S.cutscenes.isPlaying()) S.cutscenes.frame(dt);
    else if (credits.isPlaying()) {
      map.frame(dt);
      credits.frame(dt);
    } else if (scene === 'map') map.frame(dt);
    else runtime.frame(dt);
    screens.frame();
    requestAnimationFrame(loop);
  }

  // ── Fading through soot ────────────────────────────────────────────

  const veil = document.querySelector('[data-veil]');
  const veilNote = document.querySelector('[data-veil-note]');
  const FADE = reducedMotion ? 0 : 200; // each way: 400 ms in all
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function throughSoot(work, note = '') {
    if (busy) return;
    busy = true;
    veil.classList.add('is-down');
    try {
      await wait(FADE);
      // Painting a room can take a moment; say what is happening if it does.
      const slow = setTimeout(() => (veilNote.textContent = note), 250);
      try {
        await work();
      } finally {
        clearTimeout(slow);
        veilNote.textContent = '';
      }
    } catch (err) {
      console.error(err);
    } finally {
      veil.classList.remove('is-down');
      await wait(FADE);
      busy = false;
    }
  }

  // ── Where the player can go ────────────────────────────────────────

  function showTitle() {
    return throughSoot(async () => {
      if (runtime.room?.id !== TITLE_ROOM) await runtime.load(TITLE_ROOM);
      scene = 'room';
      runtime.showTitle(TITLE_POSE);
      previousScreen = 'title';
      screens.show('title');
      syncFreePlayChrome();
      syncTitleChrome();
    });
  }

  function goToMap() {
    return throughSoot(async () => {
      runtime.leave();
      await map.ready();
      map.build(progress, {
        freePlay: freePlayMode,
        character: progress.settings.character || 'exterminator',
        onChooseCharacter: chooseFreePlayCharacter,
      });
      scene = 'map';
      previousScreen = 'map';
      syncTokens();
      screens.show('map');
      syncFreePlayChrome();
      map.focusDefault();
    }, 'Unfolding the plan…');
  }

  // Free Play is offered only after the first ending has been seen (L1).
  const freePlayAvailable = () => Array.isArray(progress.data.seenEndings) && progress.data.seenEndings.length > 0;

  function syncFreePlayChrome() {
    const enabled = freePlayAvailable();
    const titleBtn = document.querySelector('[data-action="free-play"]');
    if (titleBtn) titleBtn.hidden = !enabled;
    const ribbon = document.querySelector('[data-action="map-free-play"]');
    if (ribbon) {
      ribbon.hidden = !enabled;
      ribbon.textContent = freePlayMode ? 'Story' : 'Free Play';
    }
  }

  // The secondary title actions appear once the player has entered the house.
  function syncTitleChrome() {
    const title = document.querySelector('[data-card="title"]');
    if (!title) return;
    const open = progress.hasSave();
    const dailyBtn = title.querySelector('[data-action="daily"]');
    if (dailyBtn) dailyBtn.hidden = !freePlayAvailable();
    for (const id of ['scrapbook', 'workshop', 'ledger', 'highscores']) {
      const btn = title.querySelector(`[data-action="${id}"]`);
      if (btn) btn.hidden = !open;
    }
  }

  // Prompt 24: keep the brass token counters on the map in step.
  function syncTokens() {
    const mapVal = document.querySelector('[data-map-tokens-value]');
    if (mapVal) mapVal.textContent = String(progress.tokens);
    S.workshop?.refreshTokens?.();
  }

  function chooseFreePlayCharacter(id) {
    if (!S.characters.isUnlocked(id, progress)) return;
    progress.updateSettings({ character: id });
    map.build(progress, { freePlay: true, character: id, onChooseCharacter: chooseFreePlayCharacter });
  }

  const ACT_CUTSCENES = {
    'dining-room': 'after-act-1',
    'kids-bedroom': 'after-act-2',
    'attic': 'after-act-3',
  };
  let pendingCutscene = null;
  let pendingLockOffer = false;
  let pendingAfterLock = null;
  let pendingWallEndings = false;

  function enterRoom(id, opts = {}) {
    const room = S.rooms.get(id);
    if (!room) return Promise.resolve();
    return throughSoot(async () => {
      screens.show(null);
      scene = 'room';
      runtime.setFreePlay(opts.freePlay ? (progress.settings.character || 'exterminator') : null);
      await runtime.load(id);
      runtime.begin();
      if (!opts.freePlay && id === 'front-porch' && S.cutscenes?.isEnabled() && !progress.hasSeenCutscene('prologue')) {
        S.cutscenes.play('prologue');
      }
    }, `Opening the ${room.name}…`);
  }

  // Prompt 24: enter a Daily Job (a seeded room + modifier, Free Play, no
  // upgrades). `job` comes from S.daily.forDate(date).
  function startDailyJob(job) {
    if (!job || !S.rooms.get(job.roomId)) return Promise.resolve();
    S.daily.setActive(job);
    freePlayMode = true;
    const character = progress.settings.character || 'exterminator';
    return throughSoot(async () => {
      screens.show(null);
      scene = 'room';
      runtime.setFreePlay(character, true); // daily: Free Play, upgrades off
      await runtime.load(job.roomId);
      runtime.begin();
    }, `Opening the ${job.roomLabel}…`);
  }

  function startNewGame() {
    credits.dismiss();
    progress.reset();
    pendingCutscene = null;
    pendingLockOffer = false;
    pendingAfterLock = null;
    pendingWallEndings = false;
    goToMap();
  }

  // After a room is restored: where can the player go next?
  function nextAfter(room) {
    const open = S.rooms.nextRoom(progress);
    if (open && open.id !== room.id) return { id: open.id, name: open.name, playable: true };
    const after = S.rooms.after(room.id, progress);
    if (after) return { id: after.id, name: after.name, playable: S.rooms.exists(after.id) };
    return null;
  }

  function replayCleanEnding() {
    if (busy || S.cutscenes.isPlaying()) return;
    screens.show(null);
    S.endings.play('ending-clean', 'A', () => goToMap());
  }

  function runCredits() {
    goToMap().then(() => credits.play(() => showTitle()));
  }

  function playWallEndingChain() {
    pendingWallEndings = false;
    pendingCutscene = null;
    const helper = S.endings.allLoreFound(progress);
    const first = helper ? 'ending-helper' : 'ending-clean';
    const variant = helper ? null : 'B';
    const afterFirst = () => {
      if (progress.data.sparedSacs === true) S.endings.play('ending-live', null, runCredits);
      else runCredits();
    };
    screens.show(null);
    S.endings.play(first, variant, afterFirst);
  }

  function leaveResults(nextId = null) {
    const destination = nextId ? () => enterRoom(nextId) : () => goToMap();
    if (pendingWallEndings && S.cutscenes?.isEnabled()) {
      playWallEndingChain();
      return;
    }
    pendingWallEndings = false;
    if (pendingCutscene && S.cutscenes?.isEnabled()) {
      const csId = pendingCutscene;
      pendingCutscene = null;
      screens.show(null);
      S.cutscenes.play(csId, () => {
        if (pendingLockOffer) {
          pendingLockOffer = false;
          pendingAfterLock = destination;
          screens.show('lock-up');
        } else {
          destination();
        }
      });
    } else {
      destination();
    }
  }

  // ── What the room tells us ─────────────────────────────────────────

  function handleGamepadMenu(action) {
    if (action.type === 'pause') {
      if (screens.current === 'pause') runtime.togglePause();
      return;
    }
    if (action.type === 'back') {
      if (screens.current === 'settings' || screens.current === 'howto') screens.show('title');
      else if (screens.current === 'map') showTitle();
      else if (screens.current === 'scrapbook') onAction('close-scrapbook');
      else if (['workshop', 'ledger', 'highscores', 'daily'].includes(screens.current)) onAction('back');
      else if (screens.current === 'pause') runtime.togglePause();
      else if (screens.current === 'results') leaveResults();
      else if (screens.current === 'fled') goToMap();
      return;
    }
    if (action.type === 'activate') {
      const focused = document.activeElement;
      if (focused?.matches('button, input, [role="button"]')) focused.click();
      else screens.firstTitleButton()?.click();
      return;
    }
    if (action.type !== 'direction') return;
    if (screens.current === 'map') { map.moveFocus(action.x, action.y); return; }
    if (screens.current === 'scrapbook') {
      if (action.x) screens.scrapbook?.turnPage(action.x);
      return;
    }
    const tabs = [...document.querySelectorAll('[data-card="settings"] [role="tab"]')];
    const activeTab = tabs.indexOf(document.activeElement);
    if (activeTab >= 0 && action.x) { tabs[(activeTab + action.x + tabs.length) % tabs.length].click(); return; }
    const card = document.querySelector(`[data-card="${screens.current}"]`);
    const buttons = [...(card?.querySelectorAll('button:not([disabled]), input:not([disabled])') || [])]
      .filter((el) => !el.hidden && !el.closest('[hidden]'));
    if (!buttons.length) return;
    const current = buttons.indexOf(document.activeElement);
    const sign = action.x < 0 || action.y < 0 ? -1 : 1;
    buttons[(current + sign + buttons.length) % buttons.length].focus();
  }

  function onRoomEvent(name, payload) {
    switch (name) {
      case 'paused':
        screens.show('pause');
        break;
      case 'resumed':
      case 'restarted':
        screens.show(null);
        break;
      case 'cleared': {
        // Prompt 24: earn brass tokens, then let the Ledger score the clear.
        lastTokensEarned = progress.earnTokens(
          payload.stats?.score || 0,
          payload.stats?.bestCombo || 1,
          payload.stats?.untouched || false,
          { firstClear: payload.firstClear, freePlay: Boolean(payload.freePlay), character: payload.character }
        ).tokens;
        syncTokens();
        const assisted = Number(payload.stats?.assist ?? 100) < 100;
        // A finished Daily Job: the best of the day counts.
        const dailyJob = S.daily?.activeJob?.();
        if (dailyJob && !assisted) {
          S.daily.record({
            date: dailyJob.date,
            roomId: dailyJob.roomId,
            roomLabel: dailyJob.roomLabel,
            modifier: dailyJob.modifier,
            score: payload.stats?.score || 0,
            character: payload.character || progress.settings.character || 'exterminator',
            time: payload.stats?.time || 0,
          });
        }
        if (!assisted) S.ledger?.onClear?.(payload);
        if (!payload.freePlay && payload.room?.id === 'the-wall' && (payload.firstClear || (!progress.hasSeenEnding('ending-helper') && S.endings.allLoreFound(progress)))) {
          pendingWallEndings = true;
        }
        break;
      }
      case 'restored': {
        if (!payload.freePlay) {
          const csId = ACT_CUTSCENES[payload.room?.id];
          if (csId && S.cutscenes?.isEnabled() && !progress.hasSeenCutscene(csId)) {
            pendingCutscene = csId;
            if (csId === 'after-act-3' && !payload.staged) pendingLockOffer = true;
          }
        }
        screens.fillResults({
          room: payload.room,
          stats: payload.stats,
          unlockedWeapon: payload.unlockedWeapon,
          next: payload.freePlay ? null : nextAfter(payload.room),
          foundKey: payload.foundKey,
          freePlay: payload.freePlay,
          character: payload.character,
          best: payload.best,
          quip: payload.quip,
          tokens: lastTokensEarned,
        });
        screens.show('results');
        break;
      }
      case 'fled':
        screens.show('fled');
        break;
      case 'muted':
        screens.setMuted(payload);
        break;
      case 'gamepad-menu':
        handleGamepadMenu(payload);
        break;
      case 'gamepad-connected':
        screens.showGamepadToast();
        break;
    }
  }

  // ── What the buttons ask for ───────────────────────────────────────

  function onAction(name, button) {
    if (busy) return;
    switch (name) {
      case 'continue':
        goToMap();
        break;
      case 'new-game':
        if (progress.hasSave()) screens.confirmNewGame(true);
        else startNewGame();
        break;
      case 'confirm-new':
        startNewGame();
        break;
      case 'cancel-new':
        screens.confirmNewGame(false);
        screens.firstTitleButton()?.focus();
        break;
      case 'free-play':
        freePlayMode = true;
        goToMap();
        break;
      case 'map-free-play':
        freePlayMode = !freePlayMode;
        goToMap();
        break;
      case 'settings':
      case 'howto':
        screens.show(name);
        break;
      case 'credits':
        runCredits();
        break;
      case 'touch-weapon':
        runtime.cycleWeapon(1);
        break;
      case 'scrapbook':
        previousScreen = screens.current || 'title';
        screens.show('scrapbook');
        break;
      case 'close-scrapbook':
        if (previousScreen === 'pause') {
          screens.show('pause');
        } else if (previousScreen === 'map') {
          goToMap();
        } else {
          showTitle();
        }
        break;
      case 'daily':
      case 'workshop':
      case 'ledger':
      case 'highscores':
        previousScreen = screens.current || 'title';
        screens.show(name);
        break;
      case 'daily-play': {
        const today = new Date().toISOString().slice(0, 10);
        startDailyJob(S.daily.forDate(today));
        break;
      }
      case 'back': // from settings, how to play, or a prompt-24 screen
        if (['settings', 'howto'].includes(screens.current)) screens.show('title');
        else if (previousScreen === 'map') goToMap();
        else if (previousScreen === 'scrapbook') screens.show('scrapbook');
        else screens.show('title');
        break;
      case 'title': // from the map
        showTitle();
        break;
      case 'pause':
      case 'resume':
        runtime.togglePause();
        break;
      case 'restart':
        pendingCutscene = null;
        pendingLockOffer = false;
        pendingAfterLock = null;
        pendingWallEndings = false;
        runtime.restart();
        break;
      case 'map':
        leaveResults();
        break;
      case 'lock-up': {
        const destination = pendingAfterLock || (() => goToMap());
        pendingAfterLock = null;
        screens.show(null);
        S.endings.play('ending-clean', 'A', destination);
        break;
      }
      case 'not-yet': {
        const destination = pendingAfterLock || (() => goToMap());
        pendingAfterLock = null;
        destination();
        break;
      }
      case 'mute':
        screens.setMuted(audio.toggleMute());
        break;
      case 'next-room':
        leaveResults(button.dataset.room);
        break;
    }
  }

  function onSettingsChanged(next) {
    audio.setVolumes(next.volume);
    runtime.applySettings(next);
  }

  // ── Keyboard for the screens (the room handles its own keys) ────────

  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  window.addEventListener('keydown', (e) => {
    if (busy) return;
    if (credits.isPlaying() && e.key === 'Escape') {
      e.preventDefault();
      credits.dismiss();
      return;
    }
    const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON';
    switch (screens.current) {
      case 'title':
        // Enter means the first button, wherever the focus is.
        if (e.key === 'Enter' && !onButton) {
          e.preventDefault();
          screens.firstTitleButton()?.click();
        }
        if (e.key === 'Escape') screens.confirmNewGame(false);
        break;
      case 'settings':
      case 'howto':
        if (e.key === 'Escape') {
          e.preventDefault();
          screens.show('title');
        }
        break;
      case 'scrapbook':
        if (e.key === 'Escape') {
          e.preventDefault();
          onAction('close-scrapbook');
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          screens.scrapbook?.turnPage(-1);
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          screens.scrapbook?.turnPage(1);
        }
        break;
      case 'map':
        if (e.key === 'Escape') {
          e.preventDefault();
          showTitle();
        } else if (ARROWS[e.key]) {
          e.preventDefault();
          map.moveFocus(...ARROWS[e.key]);
        }
        break;
      case 'results':
        if (e.key === 'Escape') {
          e.preventDefault();
          leaveResults();
        } else if (e.key === 'n' || e.key === 'N') {
          const next = document.querySelector('[data-action="next-room"]');
          if (!next.hidden) next.click();
        }
        break;
      case 'fled':
        if (e.key === 'Escape') {
          e.preventDefault();
          goToMap();
        }
        break;
      case 'workshop':
      case 'ledger':
      case 'highscores':
      case 'daily':
        if (e.key === 'Escape') {
          e.preventDefault();
          onAction('back');
        }
        break;
      case 'lock-up':
        if (e.key === 'Escape') {
          e.preventDefault();
          onAction('not-yet');
        }
        break;
    }
  });

  // ── Boot ───────────────────────────────────────────────────────────

  screens.show('title');
  screens.setReady(false);
  syncFreePlayChrome();
  syncTitleChrome();
  runtime
    .load(TITLE_ROOM)
    .then(() => {
      runtime.showTitle(TITLE_POSE);
      screens.setReady(true);
      screens.firstTitleButton()?.focus({ preventScroll: true });
      booted = true;
    })
    .catch((err) => console.error(err));
  requestAnimationFrame(loop);

  // ── QA hooks (only with ?qa=1) ─────────────────────────────────────

  if (runtime.qa.enabled) {
    document.body.classList.add('is-qa');
    const qaRoom = new URLSearchParams(location.search).get('room') || TITLE_ROOM;

    const ensureRoom = async (id) => {
      if (runtime.room?.id !== id) await runtime.load(id);
    };

    window.__spyder = {
      get ready() {
        return booted;
      },
      get state() {
        return runtime.state;
      },
      get screen() {
        return screens.current;
      },
      /*
       * Stage a state with time frozen:
       *   room:    'dirty' | 'action' | 'makeover' | 'clean' | 'results'
       *            | 'pause' | 'fled' | any state the room defines in qa.states
       *   screens: 'title' | 'title-saved' | 'map' | 'map-cleared' | 'settings' | 'howto'
       */
      async setup(name) {
        S.cutscenes?.dismiss?.();
        credits.dismiss();
        pendingCutscene = null;
        pendingLockOffer = false;
        pendingAfterLock = null;
        pendingWallEndings = false;
        if (name === 'scrapbook') {
          screens.show('scrapbook');
          return;
        }
        if (name === 'workshop' || name === 'ledger' || name === 'highscores' || name === 'daily') {
          screens.show(name);
          syncTitleChrome();
          return;
        }
        if (name === 'title' || name === 'title-saved' || name === 'settings' || name === 'howto') {
          await ensureRoom(TITLE_ROOM);
          scene = 'room';
          runtime.qa.title(TITLE_POSE);
          // 'title-saved': the letter as a returning player sees it (in memory only).
          if (name === 'title-saved' && !progress.hasSave()) progress.data.lastRoom = TITLE_ROOM;
          screens.show(name === 'title-saved' ? 'title' : name);
          syncFreePlayChrome();
          if (name === 'title') screens.firstTitleButton()?.focus({ preventScroll: true });
          return;
        }
        if (name === 'map' || name === 'map-cleared') {
          runtime.leave();
          runtime.qa.freeze();
          await map.ready();
          // 'map-cleared': the plan after the Living Room, shown from memory
          // only — nothing is written to the player's save.
          const view = name === 'map' ? progress : {
            ...progress,
            isCleared: (id) => id === 'living-room' || progress.isCleared(id),
            isFound: (id) => progress.isFound(id),
            record: (id) => (id === 'living-room' ? { best: 18740, bestCombo: 5, untouched: false, time: 154 } : progress.record(id)),
          };
          map.build(view);
          scene = 'map';
          screens.show('map');
          map.focusDefault();
          map.render();
          return;
        }
        await ensureRoom(qaRoom);
        scene = 'room';
        screens.show(null);
        if (name === 'pause' || name === 'fled') {
          runtime.qa.setup('dirty');
          if (name === 'pause') runtime.togglePause();
          else screens.show('fled');
          return;
        }
        runtime.qa.setup(name);
      },
      // What is in the room right now (for flow tests and timing).
      get world() {
        const w = runtime.world;
        return { time: w.time, critters: w.critters.length, kills: w.stats.kills, quota: w.rules.quota, score: w.stats.score };
      },
      get isBlockout() {
        return Boolean(runtime.world.isBlockout);
      },
      // Average milliseconds for one update + render, over `frames` frames.
      timeFrames(frames = 240) {
        const t0 = performance.now();
        runtime.qa.step(0); // warm the caches
        const start = performance.now();
        for (let i = 0; i < frames; i++) runtime.qa.step(1 / 60);
        return { msPerFrame: (performance.now() - start) / frames, warmup: start - t0 };
      },
      // Hurt the hero through the normal rules (gauge, combo, fleeing).
      hurt: (amount) => {
        S.cutscenes?.dismiss?.();
        return runtime.world.hurtHero(amount);
      },
      // Put a critter in the room (e.g. spawn('egg', { x, y, mode: 'wall' })).
      // Returns the entity, so a script can set its age before stepping.
      spawn: (kind, opts) => runtime.world.spawn(kind, opts),
      step: (seconds) => runtime.qa.step(seconds),
      advance: (seconds) => runtime.qa.advance(seconds),
      clearRoom: () => {
        S.cutscenes?.dismiss?.();
        return runtime.qa.clearRoom();
      },
      revealLore: () => runtime.revealLore(),
      bossTo: (fraction) => runtime.qa.bossTo(fraction),
      bossPhase: (id) => runtime.qa.bossPhase(id),
      get boss() {
        return runtime.world?.boss;
      },
      get liveWorld() {
        return runtime.world;
      },
      play: () => runtime.qa.play(),
      freeze: () => runtime.qa.freeze(),
      playCutscene: (id, onDone) => S.cutscenes.play(id, onDone),
      cutscenePanel: (id, n) => S.cutscenes.showPanel(id, n),
      playEnding: (id, variant, onDone) => S.endings.play(id, variant, onDone),
      endingPanel: (id, n, variant) => S.endings.showPanel(id, n, variant),
      get ending() {
        return S.cutscenes.current();
      },
      get credits() {
        return credits.current();
      },
      get scrapbook() {
        return screens.scrapbook;
      },
      creditsAt: (seconds) => credits.showAt(seconds),
      dismissCredits: () => credits.dismiss(),
      setStory: (conditions) => {
        S.cutscenes.dismiss();
        credits.dismiss();
        pendingCutscene = null;
        pendingLockOffer = false;
        pendingAfterLock = null;
        pendingWallEndings = false;
        const staged = S.endings.stageStory(conditions);
        if (screens.current === 'map') map.build(progress);
        return staged;
      },
      // For flow tests: the real transitions, with their fades.
      enterRoom,
      goToMap,
      showTitle,
      grantKeys: () => {
        progress.grantKeys();
        if (screens.current === 'map') map.build(progress);
      },
      // Free Play (prompt 23): enter a room with a specific character, and
      // unlock everything so every character and every room is available.
      // Bypasses the fade so the room starts frozen and deterministic.
      freePlay: async (roomId, characterId) => {
        if (!S.characters.isUnlocked(characterId, progress)) return null;
        freePlayMode = true;
        progress.updateSettings({ character: characterId });
        runtime.setFreePlay(characterId);
        await ensureRoom(roomId);
        scene = 'room';
        screens.show(null);
        runtime.begin();
        runtime.qa.freeze();
        return true;
      },
      // Prompt 24: stage a Daily Job for a given date (seed stable, upgrades
      // off, no upgrades even though it is a Free Play run). Freezes the room.
      daily: async (dateString) => {
        const job = S.daily.forDate(dateString);
        S.daily.setActive(job);
        freePlayMode = true;
        const character = progress.settings.character || 'exterminator';
        runtime.setFreePlay(character, true);
        await ensureRoom(job.roomId);
        scene = 'room';
        screens.show(null);
        runtime.begin();
        runtime.qa.freeze();
        return {
          ...job,
          character,
          upgradesEnabled: runtime.world.upgradesEnabled,
          modifier: runtime.world.dailyModifier,
        };
      },
      get ledger() {
        return S.ledger;
      },
      get workshop() {
        return S.workshop;
      },
      get dailyBoard() {
        return S.daily;
      },
      unlockAll: () => {
        progress.data.seenEndings = ['ending-clean', 'ending-helper', 'ending-live'];
        for (const r of S.rooms.built()) {
          if (!progress.isCleared(r.id)) {
            progress.data.cleared[r.id] = { best: 1, bestCombo: 1, untouched: false, time: 1 };
          }
        }
        for (const h of S.rooms.HOUSE) {
          if (!h.secret) progress.data.lore[h.id] = true;
        }
        progress.data.keys = { cellar: true, garden: true };
        progress.save();
        syncFreePlayChrome();
        if (screens.current === 'map') map.build(progress, { freePlay: freePlayMode, character: progress.settings.character, onChooseCharacter: chooseFreePlayCharacter });
      },
      progress,
    };
  }
})();
