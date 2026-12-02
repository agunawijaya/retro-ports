/*
 * Spyder — comic-panel cutscene player (Prompt 18, L1 & L2).
 *
 * Plays a four-panel comic page over a dark album backdrop on a dedicated
 * 1920×1080 canvas inside #frame. Panels appear one at a time in a 2×2
 * layout, each on its own slightly tilted sheet of aged paper, fading and
 * sliding in over 0.5 s while its 3–5 s internal animation (a slow pan,
 * flickering light, falling dust, morning sun) runs.
 *
 * Controls:
 *   Click, Space or Enter — advance to the next panel (or finish on the 4th)
 *   Esc (or "Esc — skip") — skip the whole cutscene at once
 *
 * Captions sit on torn paper slips:
 *   hand: true  → A.'s blue-black fountain-pen hand (Caveat)
 *   hand: false → typewritten slip (Special Elite)
 */
(function () {
  'use strict';

  const S = (window.Spyder = window.Spyder || {});
  const P = S.palette;
  const { wobblyPath, rectPoints, roundedRectPoints } = S.paint;

  const STORY_ORDER = ['prologue', 'after-act-1', 'after-act-2', 'after-act-3', 'ending-clean', 'ending-helper', 'ending-live'];
  const ALIASES = {
    prologue: 'prologue',
    'act-1': 'after-act-1',
    act1: 'after-act-1',
    'after-act1': 'after-act-1',
    'after-act-1': 'after-act-1',
    'act-2': 'after-act-2',
    act2: 'after-act-2',
    'after-act2': 'after-act-2',
    'after-act-2': 'after-act-2',
    'act-3': 'after-act-3',
    act3: 'after-act-3',
    'after-act3': 'after-act-3',
    'after-act-3': 'after-act-3',
  };

  const PANEL_SIZE = { w: 900, h: 500 };

  // 2×2 grid slots on the 1920×1080 stage.
  const SLOTS = [
    { x: 64, y: 50, w: 864, h: 452, tilt: -0.0055, seed: 101 },
    { x: 992, y: 50, w: 864, h: 452, tilt: 0.0048, seed: 202 },
    { x: 64, y: 534, w: 864, h: 452, tilt: 0.0042, seed: 303 },
    { x: 992, y: 534, w: 864, h: 452, tilt: -0.005, seed: 404 },
  ];

  const registry = new Map();
  let audioRef = null;
  let active = null; // { def, index, elapsed, frozen, onDone, resolve }
  let rootEl = null;
  let canvasEl = null;
  let ctx = null;
  let liveCaptionEl = null;
  let skipBtnEl = null;
  let backdropCache = null;
  let grainTile = null;
  let workCanvas = null;
  let workCtx = null;
  let padNodes = null;

  const isReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resolveId(id) {
    if (!id) return '';
    const key = String(id).trim().toLowerCase();
    return ALIASES[key] || key;
  }

  function isEnabled() {
    const params = new URLSearchParams(window.location.search);
    const flag = (params.get('cutscenes') || '').toLowerCase();
    return flag !== 'off' && flag !== '0' && flag !== 'false';
  }

  // ── DOM & CSS setup (self-contained inside #frame) ────────────────────

  function ensureDom() {
    if (rootEl) return;

    const style = document.createElement('style');
    style.dataset.cutsceneCss = '1';
    style.textContent = `
      .cutscene {
        position: absolute;
        inset: 0;
        z-index: 45;
        width: 1920px;
        height: 1080px;
        background: #16120f;
        user-select: none;
        cursor: pointer;
        outline: none;
      }
      .cutscene[hidden] {
        display: none !important;
      }
      .cutscene__canvas {
        position: absolute;
        inset: 0;
        width: 1920px;
        height: 1080px;
        display: block;
      }
      .cutscene__skip {
        position: absolute;
        right: 58px;
        bottom: 14px;
        z-index: 2;
        appearance: none;
        border: none;
        background: rgba(22, 18, 15, 0.55);
        padding: 4px 16px 6px;
        border-radius: 6px;
        font: 700 28px/1 'Caveat', 'Segoe Print', cursive;
        color: #c9b8a0;
        cursor: pointer;
        letter-spacing: 0.02em;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.85);
      }
      .cutscene__skip:hover,
      .cutscene__skip:focus-visible {
        color: #f2a54a;
        outline: 2px solid #f2a54a;
        outline-offset: 2px;
      }
    `;
    document.head.appendChild(style);

    const frame = document.getElementById('frame') || document.body;
    rootEl = document.createElement('section');
    rootEl.className = 'cutscene';
    rootEl.dataset.cutscene = '';
    rootEl.hidden = true;
    rootEl.tabIndex = -1;
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-label', 'Story cutscene');

    canvasEl = document.createElement('canvas');
    canvasEl.className = 'cutscene__canvas';
    canvasEl.width = S.STAGE.width;
    canvasEl.height = S.STAGE.height;
    ctx = canvasEl.getContext('2d');

    liveCaptionEl = document.createElement('p');
    liveCaptionEl.className = 'visually-hidden';
    liveCaptionEl.setAttribute('aria-live', 'polite');
    liveCaptionEl.dataset.cutsceneCaption = '';

    skipBtnEl = document.createElement('button');
    skipBtnEl.type = 'button';
    skipBtnEl.className = 'cutscene__skip';
    skipBtnEl.dataset.cutsceneSkip = '';
    skipBtnEl.setAttribute('aria-label', 'Skip cutscene (Escape)');
    skipBtnEl.textContent = 'Esc — skip';

    skipBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      skip();
    });

    rootEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-cutscene-skip]')) return;
      advance();
    });

    rootEl.appendChild(canvasEl);
    rootEl.appendChild(liveCaptionEl);
    rootEl.appendChild(skipBtnEl);

    // Insert right before the soot veil so fades still sit on top if needed.
    const veil = frame.querySelector('[data-veil]');
    if (veil) frame.insertBefore(rootEl, veil);
    else frame.appendChild(rootEl);

    workCanvas = S.makeCanvas(PANEL_SIZE.w, PANEL_SIZE.h);
    workCtx = workCanvas.getContext('2d');
  }

  // Intercept keys in the capture phase while a cutscene is open so they
  // never toggle pause or trigger buttons underneath.
  window.addEventListener(
    'keydown',
    (e) => {
      if (!active) return;
      if (e.code === 'Escape' || e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        skip();
      } else if (
        e.code === 'Space' ||
        e.code === 'Enter' ||
        e.key === ' ' ||
        e.key === 'Enter' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        advance();
      }
    },
    { capture: true }
  );

  // ── Cached album backdrop ────────────────────────────────────────────

  function getBackdrop() {
    if (backdropCache) return backdropCache;
    const W = S.STAGE.width;
    const H = S.STAGE.height;
    backdropCache = S.makeCanvas(W, H);
    const g = backdropCache.getContext('2d');

    // Deep soot-umber album page with a warm table vignette.
    const bg = g.createRadialGradient(W * 0.5, H * 0.48, 120, W * 0.5, H * 0.5, W * 0.65);
    bg.addColorStop(0, S.mixHex(P.umber, P.soot, 0.35));
    bg.addColorStop(0.65, S.mixHex(P.soot, P.umber, 0.3));
    bg.addColorStop(1, P.soot);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle cloth-grain threads across the dark album board.
    const rng = S.createRng(808);
    g.strokeStyle = S.rgba(P.linen, 0.025);
    g.lineWidth = 1;
    for (let y = 8; y < H; y += 14) {
      g.beginPath();
      g.moveTo(0, y + rng.range(-1, 1));
      g.lineTo(W, y + rng.range(-1, 1));
      g.stroke();
    }

    // Faint recessed placeholders where the four panels will land.
    for (const slot of SLOTS) {
      g.save();
      g.translate(slot.x + slot.w / 2, slot.y + slot.h / 2);
      g.rotate(slot.tilt);
      g.translate(-(slot.x + slot.w / 2), -(slot.y + slot.h / 2));
      g.strokeStyle = S.rgba(P.linen, 0.07);
      g.lineWidth = 1.2;
      g.setLineDash([6, 6]);
      g.strokeRect(slot.x - 6, slot.y - 6, slot.w + 12, slot.h + 12);
      g.restore();
    }

    return backdropCache;
  }

  // ── Procedural cutscene audio (quiet pad, room tone, two-note whistle) ──

  function startCutsceneAudio(def) {
    stopCutsceneAudio();
    const a = audioRef;
    if (!a || !a.ctx || a.muted) return;
    try {
      const ac = a.ctx;
      const now = ac.currentTime;
      const masterGain = ac.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(0.055, now + 0.6);

      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(680, now);

      // Quiet wistful pad (A minor / F major7 colour).
      const freqs = def.id === 'after-act-3' ? [220, 277.18, 329.63, 440] : [196, 246.94, 293.66, 392];
      const oscs = [];
      for (const f of freqs) {
        const o = ac.createOscillator();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now);
        o.detune.setValueAtTime((Math.random() - 0.5) * 6, now);
        o.connect(lp);
        o.start(now);
        oscs.push(o);
      }

      // Soft room-tone air.
      let roomSrc = null;
      if (a.noiseBuffer) {
        roomSrc = ac.createBufferSource();
        roomSrc.buffer = a.noiseBuffer;
        roomSrc.loop = true;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(340, now);
        bp.Q.setValueAtTime(0.9, now);
        const rg = ac.createGain();
        rg.gain.setValueAtTime(0.18, now);
        roomSrc.connect(bp).connect(rg).connect(lp);
        roomSrc.start(now);
      }

      lp.connect(masterGain).connect(a.ambBus || a.master || ac.destination);
      padNodes = { ac, masterGain, oscs, roomSrc };
    } catch {
      padNodes = null;
    }
  }

  function stopCutsceneAudio() {
    if (!padNodes) return;
    const { ac, masterGain, oscs, roomSrc } = padNodes;
    padNodes = null;
    try {
      const now = ac.currentTime;
      masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      setTimeout(() => {
        for (const o of oscs) {
          try {
            o.stop();
          } catch {}
        }
        if (roomSrc) {
          try {
            roomSrc.stop();
          } catch {}
        }
        try {
          masterGain.disconnect();
        } catch {}
      }, 320);
    } catch {}
  }

  function playTurnSound() {
    const a = audioRef;
    if (!a || !a.ctx || a.muted) return;
    try {
      a.noise({ duration: 0.09, filter: 'bandpass', freq: 1350, freqEnd: 780, q: 1.4, gain: 0.09 });
    } catch {}
  }

  // The two-note whistle Agatha taught Thomas (After Act 3, panel 4):
  // a soft sine with gentle vibrato and a little filtered breath noise.
  function playTwoNoteWhistle() {
    const a = audioRef;
    if (!a || !a.ctx || a.muted) return;
    try {
      const ac = a.ctx;
      const bus = a.sfxBus || a.master || ac.destination;
      const notes = [
        { start: 0.18, dur: 0.72, f0: 642, f1: 659.25 }, // E5
        { start: 1.05, dur: 1.18, f0: 860, f1: 880.0 },  // A5
      ];
      for (const n of notes) {
        const t0 = ac.currentTime + n.start;
        const osc = ac.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f0, t0);
        osc.frequency.exponentialRampToValueAtTime(n.f1, t0 + 0.09);

        // Human vibrato on the held whistle note.
        const vib = ac.createOscillator();
        const vibGain = ac.createGain();
        vib.frequency.setValueAtTime(5.2, t0);
        vibGain.gain.setValueAtTime(3.2, t0);
        vib.connect(vibGain).connect(osc.frequency);

        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.14, t0 + 0.08);
        g.gain.setValueAtTime(0.13, t0 + n.dur - 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);

        osc.connect(g).connect(bus);
        osc.start(t0);
        vib.start(t0);
        osc.stop(t0 + n.dur + 0.04);
        vib.stop(t0 + n.dur + 0.04);

        // Soft breath noise riding with the sine tone.
        if (a.noiseBuffer) {
          const src = ac.createBufferSource();
          src.buffer = a.noiseBuffer;
          const bp = ac.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(n.f1 * 2.5, t0);
          bp.Q.setValueAtTime(9, t0);
          const bg = ac.createGain();
          bg.gain.setValueAtTime(0.0001, t0);
          bg.gain.linearRampToValueAtTime(0.024, t0 + 0.06);
          bg.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
          src.connect(bp).connect(bg).connect(bus);
          src.start(t0, Math.random() * 0.5);
          src.stop(t0 + n.dur + 0.04);
        }
      }
    } catch {}
  }

  // ── Rendering the 2×2 comic page and caption slips ───────────────────

  function render() {
    if (!active || !ctx) return;
    const W = S.STAGE.width;
    const H = S.STAGE.height;
    const def = active.def;
    const reduced = isReducedMotion();

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(getBackdrop(), 0, 0);

    // Header kicker at the top of the comic page.
    ctx.save();
    ctx.fillStyle = S.rgba(P.linen, 0.62);
    ctx.font = '18px "Special Elite", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((def.kicker || def.title || def.id).toUpperCase(), W / 2, 24);
    ctx.restore();

    // Draw each revealed panel (0 .. active.index).
    const maxIdx = Math.min(active.index, def.panels.length - 1);
    for (let i = 0; i <= maxIdx; i++) {
      const panel = def.panels[i];
      const slot = SLOTS[i] || SLOTS[0];
      const elapsed = active.elapsed[i] || 0;
      const revealT = S.clamp(elapsed / 0.5, 0, 1);
      const alpha = S.ease.out(revealT);
      const slide = reduced ? 0 : (1 - alpha) * 22;
      const animT = reduced ? 2.5 : elapsed;

      drawSinglePanel(ctx, panel, slot, i, alpha, slide, animT);
    }

    // Bottom advance prompt in pencil (left side; right side is the Esc button).
    ctx.save();
    ctx.fillStyle = S.rgba(P.linen, 0.72);
    ctx.font = '700 26px "Caveat", cursive';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const isLast = active.index >= def.panels.length - 1;
    ctx.fillText(
      isLast ? 'Click, Space or Enter — continue' : `Panel ${active.index + 1} of ${def.panels.length} · Click, Space or Enter — next`,
      68,
      1048
    );
    ctx.restore();

    // Film grain over the page if enabled.
    if (!S.progress || S.progress.settings?.grain !== false) {
      if (!grainTile) grainTile = S.paint.grainTile(256, 77);
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.055;
      ctx.fillStyle = ctx.createPattern(grainTile, 'repeat');
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawSinglePanel(g, panel, slot, index, alpha, slideY, animT) {
    g.save();
    g.globalAlpha = alpha;
    const cx = slot.x + slot.w / 2;
    const cy = slot.y + slot.h / 2 + slideY;
    g.translate(cx, cy);
    g.rotate(slot.tilt);
    g.translate(-cx, -cy);

    const x = slot.x;
    const y = slot.y + slideY;
    const w = slot.w;
    const h = slot.h;
    const pad = 11;

    // 1. Drop shadow under the panel's paper sheet.
    g.save();
    g.fillStyle = 'rgba(6, 4, 3, 0.68)';
    wobblyPath(g, roundedRectPoints(x - pad + 6, y - pad + 10, w + pad * 2, h + pad * 2, 4), {
      wobble: 1.4,
      step: 28,
      seed: slot.seed + 1,
    });
    g.fill();
    g.restore();

    // 2. Each panel on its own paper mat (dark mat for the final black panel).
    const isBlackPanel = Boolean(panel.blackMat);
    const matGrad = g.createLinearGradient(x - pad, y - pad, x + w + pad, y + h + pad);
    if (isBlackPanel) {
      matGrad.addColorStop(0, '#251E1B');
      matGrad.addColorStop(1, '#181310');
    } else {
      matGrad.addColorStop(0, '#EFE4CC');
      matGrad.addColorStop(0.6, '#E4D4B4');
      matGrad.addColorStop(1, '#CEB992');
    }
    g.fillStyle = matGrad;
    wobblyPath(g, roundedRectPoints(x - pad, y - pad, w + pad * 2, h + pad * 2, 3), {
      wobble: 1.5,
      step: 24,
      seed: slot.seed,
    });
    g.fill();
    g.strokeStyle = isBlackPanel ? 'rgba(90, 75, 62, 0.35)' : 'rgba(90, 62, 34, 0.45)';
    g.lineWidth = 1.5;
    g.stroke();

    // 3. Draw the panel's 900×500 artwork into workCanvas, then clip into the slot.
    workCtx.save();
    workCtx.setTransform(1, 0, 0, 1, 0, 0);
    workCtx.clearRect(0, 0, PANEL_SIZE.w, PANEL_SIZE.h);
    panel.draw(workCtx, animT, PANEL_SIZE);
    workCtx.restore();

    g.save();
    wobblyPath(g, rectPoints(x, y, w, h), { wobble: 1.2, step: 26, seed: slot.seed + 5 });
    g.clip();

    // Slow internal camera pan (disabled under prefers-reduced-motion).
    let panX = 0;
    let panY = 0;
    if (!isReducedMotion() && panel.pan) {
      const k = S.ease.inOut(S.clamp(animT / 4.2, 0, 1));
      panX = S.lerp(-(panel.pan.dx || 0) * 0.5, (panel.pan.dx || 0) * 0.5, k);
      panY = S.lerp(-(panel.pan.dy || 0) * 0.5, (panel.pan.dy || 0) * 0.5, k);
    }
    const baseX = x - (PANEL_SIZE.w - w) / 2 + panX;
    const baseY = y - (PANEL_SIZE.h - h) / 2 + panY;
    g.drawImage(workCanvas, baseX, baseY);

    // Subtle inner vignette around the panel aperture.
    const vig = g.createRadialGradient(x + w / 2, y + h / 2, h * 0.32, x + w / 2, y + h / 2, w * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(14,10,8,0.42)');
    g.fillStyle = vig;
    g.fillRect(x, y, w, h);
    g.restore();

    // Hand-inked panel frame line.
    g.strokeStyle = isBlackPanel ? 'rgba(120, 100, 80, 0.35)' : '#2A1F17';
    g.lineWidth = 2.4;
    wobblyPath(g, rectPoints(x, y, w, h), { wobble: 1.2, step: 26, seed: slot.seed + 5 });
    g.stroke();

    // Small panel number badge in top-left corner.
    if (!isBlackPanel) {
      g.save();
      g.fillStyle = 'rgba(239, 228, 204, 0.88)';
      g.strokeStyle = '#2A1F17';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(x + 20, y + 20, 12, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#2A1F17';
      g.font = '14px "Special Elite", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(index + 1), x + 20, y + 21);
      g.restore();
    }

    // 4. Torn paper caption slip.
    if (panel.caption) {
      drawCaptionSlip(g, panel.caption, Boolean(panel.hand), x, y, w, h, slot.seed + 33);
    }

    g.restore();
  }

  function drawCaptionSlip(g, text, isHand, px, py, pw, ph, seed) {
    g.save();
    const font = isHand ? '700 30px "Caveat", cursive' : '400 20px "Special Elite", monospace';
    g.font = font;
    const measured = g.measureText(text).width;
    const padX = isHand ? 28 : 24;
    const slipW = S.clamp(measured + padX * 2, 220, pw - 36);
    const slipH = isHand ? 52 : 46;
    const sx = px + (pw - slipW) / 2;
    const sy = py + ph - slipH - 12;
    const tilt = isHand ? -0.014 : 0.006;

    const cx = sx + slipW / 2;
    const cy = sy + slipH / 2;
    g.translate(cx, cy);
    g.rotate(tilt);
    g.translate(-cx, -cy);

    // Drop shadow under the torn slip.
    g.fillStyle = 'rgba(8, 5, 3, 0.62)';
    wobblyPath(g, rectPoints(sx + 4, sy + 6, slipW, slipH), { wobble: 2.2, step: 16, seed: seed + 1 });
    g.fill();

    // Torn paper body.
    const paperGrad = g.createLinearGradient(sx, sy, sx + slipW, sy + slipH);
    if (isHand) {
      paperGrad.addColorStop(0, '#F3E9D2');
      paperGrad.addColorStop(0.7, '#EADBC0');
      paperGrad.addColorStop(1, '#D8C39E');
    } else {
      paperGrad.addColorStop(0, '#EFE5CE');
      paperGrad.addColorStop(1, '#DFCFAF');
    }
    g.fillStyle = paperGrad;
    wobblyPath(g, rectPoints(sx, sy, slipW, slipH), { wobble: 2.2, step: 15, seed });
    g.fill();

    g.strokeStyle = 'rgba(90, 64, 36, 0.45)';
    g.lineWidth = 1.2;
    g.stroke();

    // Small strip of old tape at the top-left of the slip.
    g.save();
    g.translate(sx + 26, sy + 2);
    g.rotate(-0.18);
    g.fillStyle = 'rgba(226, 212, 178, 0.65)';
    g.fillRect(-22, -7, 44, 14);
    g.restore();

    // Caption text (Caveat blue-black ink for hand: true, Special Elite for hand: false).
    g.fillStyle = isHand ? '#2E2059' : '#2A1F17';
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, sx + slipW / 2, sy + slipH / 2 + (isHand ? 1 : 2), slipW - 24);

    g.restore();
  }

  // ── Lifecycle: play, showPanel, advance, skip, frame ─────────────────

  function updateAriaCaption() {
    if (!liveCaptionEl || !active) return;
    const panel = active.def.panels[active.index];
    liveCaptionEl.textContent = panel?.caption || '';
  }

  function play(id, onDone, variant) {
    ensureDom();
    const def = get(id, variant);
    if (!def) {
      if (typeof onDone === 'function') onDone();
      return Promise.resolve();
    }

    if (def.ending && typeof S.progress?.markEndingSeen === 'function') {
      S.progress.markEndingSeen(def.memoryId || def.id);
    } else if (S.progress && typeof S.progress.markCutsceneSeen === 'function') {
      S.progress.markCutsceneSeen(def.id);
    }

    return new Promise((resolve) => {
      active = {
        def,
        index: 0,
        elapsed: def.panels.map(() => 0),
        frozen: false,
        onDone,
        resolve,
      };
      rootEl.hidden = false;
      rootEl.focus({ preventScroll: true });
      updateAriaCaption();
      startCutsceneAudio(def);
      render();
    });
  }

  // QA hook: freeze on panel n at full reveal for screenshots.
  // Supports 1..4 (1-based), 0 (first panel), or omitted/4 (all 4 panels).
  async function showPanel(id, n, variant) {
    ensureDom();
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {}
    }
    const def = get(id, variant);
    if (!def) return;

    let targetIndex;
    if (n === undefined || n === null || n === 'all' || n >= def.panels.length) {
      targetIndex = def.panels.length - 1;
    } else if (n <= 0) {
      targetIndex = 0;
    } else {
      targetIndex = S.clamp(Math.floor(n) - 1, 0, def.panels.length - 1);
    }

    active = {
      def,
      index: targetIndex,
      // 2.6 s is well past the 0.5 s reveal fade/slide, right in the middle of the 3–5 s animation.
      elapsed: def.panels.map(() => 2.6),
      frozen: true,
      onDone: null,
      resolve: null,
    };
    rootEl.hidden = false;
    updateAriaCaption();
    render();
  }

  function advance() {
    if (!active) return;
    const { def } = active;
    // Snap current panel to full reveal before moving on.
    active.elapsed[active.index] = Math.max(active.elapsed[active.index], 1.2);
    if (active.index < def.panels.length - 1) {
      active.index += 1;
      active.elapsed[active.index] = 0;
      playTurnSound();
      if ((def.id === 'after-act-3' && active.index === def.panels.length - 1) || def.whistlePanel === active.index) {
        playTwoNoteWhistle();
      }
      updateAriaCaption();
      render();
    } else {
      finish();
    }
  }

  function skip() {
    if (!active) return;
    finish();
  }

  function finish() {
    if (!active) return;
    const { onDone, resolve } = active;
    active = null;
    stopCutsceneAudio();
    if (rootEl) rootEl.hidden = true;
    if (typeof onDone === 'function') onDone();
    if (typeof resolve === 'function') resolve();
  }

  function frame(dt) {
    if (!active) return;
    if (!active.frozen) {
      for (let i = 0; i <= active.index; i++) {
        active.elapsed[i] += dt;
      }
    }
    render();
  }

  // ── Registry & Memories API (used by Scrapbook and Pause/How-to-play) ──

  function register(def) {
    if (!def || !def.id) return;
    registry.set(def.id, def);
  }

  function get(id, variant) {
    const resolved = resolveId(id);
    let sceneId = resolved;
    if (resolved === 'ending-clean' && String(variant || '').toUpperCase() === 'B') {
      sceneId = 'ending-clean-b';
    } else if (resolved === 'ending-live') {
      let v = String(variant || '').toLowerCase();
      if (!v && S.progress && typeof S.progress.hasSeenEnding === 'function') {
        v = S.progress.hasSeenEnding('ending-helper') ? 'open' : 'hooded';
      }
      if (v === 'hooded') sceneId = 'ending-live-hooded';
    }
    return registry.get(sceneId) || null;
  }

  function list() {
    return STORY_ORDER.map((id) => registry.get(id)).filter(Boolean);
  }

  function memories() {
    return STORY_ORDER.map((id) => {
      const def = registry.get(id);
      const ending = id.startsWith('ending-');
      const seen = Boolean(
        S.progress &&
          (ending
            ? (typeof S.progress.hasSeenEnding === 'function'
              ? S.progress.hasSeenEnding(id)
              : S.progress.data?.seenEndings?.includes(id))
            : (typeof S.progress.hasSeenCutscene === 'function'
              ? S.progress.hasSeenCutscene(id)
              : S.progress.data?.seenCutscenes?.includes(id)))
      );
      return {
        id,
        title: def ? def.title : id,
        seen,
      };
    });
  }

  S.cutscenes = {
    register,
    get,
    list,
    memories,
    play,
    showPanel,
    advance,
    skip,
    dismiss: skip,
    frame,
    step: frame,
    isPlaying: () => Boolean(active),
    current: () => active ? {
      id: active.def.memoryId || active.def.id,
      sceneId: active.def.id,
      variant: active.def.variant || null,
      panel: active.index + 1,
      frozen: active.frozen,
    } : null,
    isEnabled,
    setAudio: (a) => {
      audioRef = a;
    },
  };
})();
