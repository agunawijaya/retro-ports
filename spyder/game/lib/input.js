/* Physical controls are reduced to the same actions before the room sees them. */
(function () {
  'use strict';

  const S = window.Spyder;
  const DEFAULT_KEYS = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
    jump: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    fire: ['Space', 'KeyJ', 'KeyK'], swap: ['KeyQ', 'KeyE'], pause: ['Escape', 'KeyP'],
  };

  S.createInput = function createInput({ canvas, toStage, getState, getClock, getSettings, onKeyDown, onKeyUp, onBlur, onMenu, onConnected }) {
    const keys = new Set();
    const pressed = new Set();
    const virtual = new Set();
    const virtualPressed = new Set();
    const padHeld = new Set();
    const padPressed = new Set();
    const pointer = { x: 960, y: 300, down: false, lastMove: -10 };
    const move = { x: 0, y: 0 };
    const aim = { x: 0, y: 0, active: false, origin: { x: 960, y: 300 } };
    const overlay = document.querySelector('[data-touch-overlay]');
    const portraitCard = document.querySelector('[data-portrait-card]');
    const movePad = overlay?.querySelector('[data-touch-control="move"]');
    const aimPad = overlay?.querySelector('[data-touch-control="aim"]');
    let gamepad = null;
    let oldButtons = [];
    let announcedGamepad = false;
    let oldMenuDirection = { x: 0, y: 0 };

    const inRoom = () => ['playing', 'paused', 'makeover', 'restored', 'fled'].includes(getState());
    const bindings = (action) => getSettings()?.keymap?.[action] || DEFAULT_KEYS[action] || [];
    const held = (action) => bindings(action).some((code) => keys.has(code)) || virtual.has(action) || padHeld.has(action);
    const tapped = (action) => bindings(action).some((code) => pressed.has(code)) || virtualPressed.has(action) || padPressed.has(action);
    const syncPortraitCard = () => {
      if (portraitCard && document.documentElement.classList.contains('is-touch')) {
        portraitCard.hidden = !window.matchMedia('(orientation: portrait)').matches;
      }
    };
    const markTouch = () => {
      if (!document.documentElement.classList.contains('is-touch')) {
        document.documentElement.classList.add('is-touch');
        if (overlay) overlay.hidden = false;
      }
      syncPortraitCard();
    };
    window.addEventListener('resize', syncPortraitCard);
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') markTouch();
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
      if (!inRoom()) return;
      if (getState() === 'playing' && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!keys.has(e.code)) pressed.add(e.code);
      keys.add(e.code);
      onKeyDown(e);
    });
    window.addEventListener('keyup', (e) => { keys.delete(e.code); onKeyUp(e); });
    window.addEventListener('blur', () => { clear(); onBlur(); });
    canvas.addEventListener('wheel', (e) => {
      if (!inRoom() || getState() !== 'playing') return;
      e.preventDefault();
      onMenu({ type: 'weapon', step: e.deltaY > 0 ? 1 : -1 });
    }, { passive: false });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') markTouch();
      const p = toStage(e.clientX, e.clientY);
      pointer.x = p.x; pointer.y = p.y; pointer.lastMove = getClock();
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (!inRoom()) return;
      if (e.pointerType === 'touch') markTouch();
      const p = toStage(e.clientX, e.clientY);
      pointer.x = p.x; pointer.y = p.y; pointer.down = true; pointer.lastMove = getClock();
    });
    window.addEventListener('pointerup', () => { pointer.down = false; });

    function bindPad(element, kind) {
      if (!element) return;
      let id = null;
      let moved = false;
      const update = (e) => {
        const r = element.getBoundingClientRect();
        const x = S.clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
        const y = S.clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
        if (kind === 'move') {
          move.x = Math.abs(x) < 0.22 ? 0 : x;
          move.y = Math.abs(y) < 0.28 ? 0 : y;
          virtual.delete('left'); virtual.delete('right');
          if (move.x < 0) virtual.add('left'); if (move.x > 0) virtual.add('right');
          if (move.y < -0.45) { if (!virtual.has('jump')) virtualPressed.add('jump'); virtual.add('jump'); }
          else virtual.delete('jump');
          if (move.y > 0.45) { if (!virtual.has('down')) virtualPressed.add('down'); virtual.add('down'); }
          else virtual.delete('down');
        } else {
          aim.x = x; aim.y = y; aim.active = Math.hypot(x, y) > 0.12;
          moved = moved || Math.hypot(x, y) > 0.2;
          pointer.x = aim.origin.x + aim.x * 520; pointer.y = aim.origin.y + aim.y * 430;
          pointer.lastMove = getClock();
          pointer.down = Boolean(getSettings()?.autoFire && aim.active);
        }
      };
      element.addEventListener('pointerdown', (e) => {
        e.preventDefault(); markTouch(); id = e.pointerId; moved = false;
        try { element.setPointerCapture?.(id); } catch (_) { /* synthetic QA pointers have no capture target */ }
        element.classList.add('is-touched'); update(e);
      });
      element.addEventListener('pointermove', (e) => { if (e.pointerId === id) update(e); });
      const release = (e) => {
        if (e.pointerId !== id) return;
        if (kind === 'move') { move.x = 0; move.y = 0; virtual.clear(); }
        else {
          if (!getSettings()?.autoFire) virtualPressed.add('fire');
          pointer.x = aim.origin.x + aim.x * 520; pointer.y = aim.origin.y + aim.y * 430;
          aim.active = false; pointer.down = false;
        }
        id = null; element.classList.remove('is-touched');
      };
      element.addEventListener('pointerup', release);
      element.addEventListener('pointercancel', release);
    }
    bindPad(movePad, 'move'); bindPad(aimPad, 'aim');

    if (window.matchMedia('(pointer: coarse)').matches) markTouch();

    // Browsers only expose a pad after it fires 'gamepadconnected', so until then
    // the per-frame poll costs nothing (no getGamepads() call, no array copy).
    let padEventSeen = false;
    window.addEventListener('gamepadconnected', () => { padEventSeen = true; });
    function pollGamepad() {
      if (!padEventSeen && !gamepad) return;
      const previous = gamepad;
      let pads = [];
      try { pads = navigator.getGamepads ? [...(navigator.getGamepads() || [])] : []; } catch (_) { pads = []; }
      gamepad = pads.find((p) => p && p.connected) || null;
      if (gamepad && !announcedGamepad) { announcedGamepad = true; onConnected(); }
      if (!gamepad) {
        oldButtons = []; oldMenuDirection = { x: 0, y: 0 }; padHeld.clear(); padPressed.clear();
        if (previous) { aim.active = false; pointer.down = false; }
        return;
      }
      const b = gamepad.buttons;
      const down = (i) => Boolean(b[i]?.pressed);
      const just = (i) => down(i) && !oldButtons[i];
      const state = getState();
      const menuMode = state !== 'playing';
      padHeld.clear(); padPressed.clear();
      const lx = gamepad.axes[0] || 0;
      const ly = gamepad.axes[1] || 0;
      if (!menuMode) {
        const left = Math.abs(lx) > 0.22 ? lx < 0 : down(14);
        const right = Math.abs(lx) > 0.22 ? lx > 0 : down(15);
        if (left) padHeld.add('left'); if (right) padHeld.add('right');
        if (ly < -0.45 || down(12) || down(0)) { padHeld.add('jump'); if (just(12) || just(0)) padPressed.add('jump'); }
        if (ly > 0.45 || down(13) || down(1)) { padHeld.add('down'); if (just(13) || just(1)) padPressed.add('down'); }
        if (down(7)) padHeld.add('fire');
        if (just(4)) onMenu({ type: 'weapon', step: -1 });
        if (just(5)) onMenu({ type: 'weapon', step: 1 });
        const rx = gamepad.axes[2] || 0; const ry = gamepad.axes[3] || 0;
        if (Math.hypot(rx, ry) > 0.2) { aim.x = S.clamp(rx, -1, 1); aim.y = S.clamp(ry, -1, 1); aim.active = true; pointer.lastMove = getClock(); }
        else aim.active = false;
        if (just(9)) onMenu({ type: 'pause' });
      } else {
        const direction = {
          x: Math.abs(lx) > 0.55 ? Math.sign(lx) : (just(15) ? 1 : just(14) ? -1 : 0),
          y: Math.abs(ly) > 0.55 ? Math.sign(ly) : (just(13) ? 1 : just(12) ? -1 : 0),
        };
        if (direction.x !== oldMenuDirection.x || direction.y !== oldMenuDirection.y) {
          if (direction.x || direction.y) onMenu({ type: 'direction', ...direction });
          oldMenuDirection = direction;
        }
        if (just(0)) onMenu({ type: 'activate' });
        if (just(1)) onMenu({ type: 'back' });
        if (just(9)) onMenu({ type: 'pause' });
      }
      oldButtons = b.map((button) => Boolean(button?.pressed));
    }

    function setAimOrigin(origin) {
      aim.origin = origin;
      if (aim.active) { pointer.x = origin.x + aim.x * 520; pointer.y = origin.y + aim.y * 430; }
    }
    function clear() { keys.clear(); pressed.clear(); virtual.clear(); virtualPressed.clear(); padHeld.clear(); padPressed.clear(); pointer.down = false; move.x = 0; move.y = 0; aim.active = false; }
    function endFrame() { pressed.clear(); virtualPressed.clear(); padPressed.clear(); }
    return { keys, pressed, pointer, held, tapped, pollGamepad, setAimOrigin, isAiming: () => aim.active, clear, endFrame };
  };
})();
