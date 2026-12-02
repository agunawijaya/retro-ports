/* Spyder — credits over the live house map. */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const DURATION = 68;

  S.createCredits = function createCredits({ frameEl, audio }) {
    let root = null;
    let canvas = null;
    let ctx = null;
    let scroll = null;
    let dedication = null;
    let active = null;

    function ensureDom() {
      if (root) return;
      const style = document.createElement('style');
      style.dataset.creditsCss = '1';
      style.textContent = `
        .credits { position:absolute; inset:0; z-index:46; width:1920px; height:1080px; overflow:hidden; outline:none; }
        .credits[hidden] { display:none !important; }
        .credits__canvas { position:absolute; inset:0; width:1920px; height:1080px; pointer-events:none; }
        .credits__scroll { position:absolute; left:50%; top:0; width:1100px; padding:40px; text-align:center; color:#E8DCC6; text-shadow:0 3px 8px #16120F; }
        .credits__title { margin:0 0 14px; font:900 112px/1 Fraunces,serif; letter-spacing:.08em; }
        .credits__subtitle { margin:0 0 120px; font:24px/1.5 "Special Elite",monospace; }
        .credits__heading { margin:0 0 28px; font:25px/1.4 "Special Elite",monospace; color:#FFC98A; }
        .credits__crew { margin:0 0 110px; padding:0; list-style:none; font:34px/1.8 "Special Elite",monospace; }
        .credits__director { margin:0; font:700 48px/1.2 Caveat,cursive; color:#E8DCC6; }
        .credits__dedication { position:absolute; left:50%; top:50%; width:1200px; transform:translate(-50%,-50%); margin:0; text-align:center; font:700 72px/1.25 Caveat,cursive; color:#E8DCC6; text-shadow:0 4px 12px #16120F; opacity:0; }
        .credits__skip { position:absolute; right:58px; bottom:24px; border:0; border-radius:5px; padding:8px 16px; background:rgba(22,18,15,.72); color:#C9B8A0; font:700 26px Caveat,cursive; cursor:pointer; }
        .credits__skip:focus-visible { outline:3px solid #F2A54A; outline-offset:3px; }
      `;
      document.head.appendChild(style);

      root = document.createElement('section');
      root.className = 'credits';
      root.hidden = true;
      root.tabIndex = -1;
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-label', 'Credits');
      root.innerHTML = `
        <canvas class="credits__canvas" width="1920" height="1080" aria-hidden="true"></canvas>
        <div class="credits__scroll">
          <h2 class="credits__title">SPYDER</h2>
          <p class="credits__subtitle">after the 1983 PC game by Mirror Images Software</p>
          <p class="credits__heading">Painted, built and tested by</p>
          <ul class="credits__crew">
            <li>Claude Opus</li>
            <li>Claude Sonnet</li>
            <li>Claude Haiku</li>
            <li>Gemini (Antigravity)</li>
            <li>OpenAI Codex</li>
            <li>DeepSeek (OpenCode)</li>
            <li>Kimi (Moonshot AI)</li>
          </ul>
          <p class="credits__heading">Directed by</p>
          <p class="credits__director">Ardhivipala</p>
        </div>
        <p class="credits__dedication">For Agatha, who stayed.</p>
        <button type="button" class="credits__skip" aria-label="Skip credits (Escape)">Esc — skip</button>
      `;
      const veil = frameEl.querySelector('[data-veil]');
      if (veil) frameEl.insertBefore(root, veil);
      else frameEl.appendChild(root);
      canvas = root.querySelector('canvas');
      ctx = canvas.getContext('2d');
      scroll = root.querySelector('.credits__scroll');
      dedication = root.querySelector('.credits__dedication');
      root.querySelector('.credits__skip').addEventListener('click', skip);
    }

    // ART: blockout - credits warm washes and parallax dust
    function drawCreditsBackdropBlockout(g, time) {
      g.clearRect(0, 0, 1920, 1080);
      g.fillStyle = S.rgba(P.amber, 0.08);
      g.fillRect(0, 0, 1920, 1080);
      for (const [x, y, radius] of [[350, 240, 520], [1300, 460, 620], [820, 970, 480]]) {
        const wash = g.createRadialGradient(x, y, 0, x, y, radius);
        wash.addColorStop(0, S.rgba(P.dawn, 0.13));
        wash.addColorStop(1, S.rgba(P.dawn, 0));
        g.fillStyle = wash;
        g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      g.fillStyle = P.bone;
      for (let layer = 0; layer < 2; layer++) {
        for (let i = 0; i < 36; i++) {
          const x = (i * 167 + layer * 83) % 1920;
          const y = ((i * 97 + layer * 151 - time * (7 + layer * 6)) % 1180 + 1180) % 1180 - 50;
          g.globalAlpha = 0.16 + (i % 5) * 0.035;
          g.beginPath();
          g.arc(x + Math.sin(time * 0.25 + i) * (8 + layer * 7), y, 1.5 + layer, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    }

    function render() {
      if (!active) return;
      const time = active.time;
      // Scroll only until the tail of the list — "Directed by — Ardhivipala" —
      // sits fully on screen, then hold it there for 4 s (52 s → 56 s) before
      // the dedication fades in. The extra 120 px is breathing room under the
      // last line so the director credit never clips into the bottom edge.
      const travel = scroll.offsetHeight + 120;
      const y = 1080 - S.clamp(time / 52, 0, 1) * travel;
      scroll.style.transform = `translateX(-50%) translateY(${y}px)`;
      const dedicationAlpha = time < 56 ? 0 : time < 60 ? (time - 56) / 4 : 1;
      dedication.style.opacity = String(S.clamp(dedicationAlpha, 0, 1));
      root.style.opacity = String(time <= 64 ? 1 : S.clamp((DURATION - time) / 4, 0, 1));
      (S.endingArt?.creditsBackdrop || drawCreditsBackdropBlockout)(ctx, time);
    }

    function stopWaltz() {
      S.radioWaltz?.stop();
    }

    function finish() {
      if (!active) return;
      const done = active.onDone;
      active = null;
      root.hidden = true;
      stopWaltz();
      if (typeof done === 'function') done();
    }

    function cancel() {
      if (!active) return;
      active = null;
      root.hidden = true;
      stopWaltz();
    }

    function play(onDone) {
      ensureDom();
      cancel();
      active = { time: 0, frozen: false, onDone };
      root.hidden = false;
      root.style.opacity = '1';
      root.focus({ preventScroll: true });
      S.radioWaltz?.start(audio, { quiet: true });
      render();
    }

    function showAt(seconds) {
      ensureDom();
      cancel();
      active = { time: S.clamp(Number(seconds) || 0, 0, DURATION), frozen: true, onDone: null };
      root.hidden = false;
      render();
    }

    function skip() {
      finish();
    }

    window.addEventListener('keydown', (event) => {
      if (!active || (event.key !== 'Escape' && event.code !== 'Escape')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      skip();
    }, { capture: true });

    return {
      play,
      skip,
      dismiss: cancel,
      showAt,
      frame(dt) {
        if (!active) return;
        if (!active.frozen) active.time += dt;
        if (active.time >= DURATION) finish();
        else render();
      },
      isPlaying: () => Boolean(active),
      current: () => active ? { time: active.time, duration: DURATION, frozen: active.frozen } : null,
      duration: DURATION,
    };
  };
})();
