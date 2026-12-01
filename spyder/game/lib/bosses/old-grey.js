/*
 * Spyder — Room 15 Boss: Old Grey (lib/bosses/old-grey.js).
 *
 * The Heart of the House: an old grey spider, slow and half-blind, asleep in
 * the hearth behind the Living Room fireplace. It is not a villain (STORY.md,
 * "The Wall is not a villain's lair"): it never roars in anger; its sounds are
 * deep, slow, tired. Three phases:
 *
 *   1. The nests (100–67%): Old Grey sleeps in the hearth behind a curtain of
 *      silk, not hittable. Each of six nest pods hatches a hatchling every 6 s
 *      (max 10 alive) and a Wall Crawler every 14 s (max 3). Destroying a pod
 *      takes 5 from the boss's health (6 pods = 30). Phase ends when all six
 *      pods are gone.
 *   2. It wakes (67–28%): the silk curtain falls. Old Grey (scale 3.2, slow)
 *      walks the hearth and the lower rubble steps. Attacks: a slow sweep of
 *      its two front legs across a rubble level (0.9 s shadow telegraph on the
 *      platform), and a settle (1.2 s) that exposes a dim amber glow under the
 *      abdomen — the only time it takes full damage (×2); otherwise ×0.25.
 *      Every 10 s, 4 hatchlings drop from the flue.
 *   3. The light (28–0%): dawn cracks through the bricks above (light shafts,
 *      falling mortar: a dust trickle 0.8 s before a brick falls). Old Grey
 *      climbs the back wall slowly toward the flue; hit anywhere at ×1. If it
 *      reaches the flue mouth (y 120) before 0, it slides back to the mantel
 *      (no reset).
 *
 * Defeat: Old Grey does not die. It stops, lifts its head toward the light and
 * climbs up the flue into the morning; every remaining spider follows it in a
 * stream up the chimney (2.5 s). Then the makeover.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const { wobblyPath, ellipsePoints } = S.paint;

  const GROUND = 935;
  const FLUE_X = 960;
  const FLUE_MOUTH_Y = 120;
  const MANTEL_Y = 360;

  // The six nest pods on the back wall: five at y 300–640, plus one large pod
  // at (960, 180) above the mantel (prompt 21 L1). `r` is the hit radius of the
  // weak point in stage units.
  const POD_SEEDS = [
    { x: 260, y: 500, r: 56 },
    { x: 620, y: 540, r: 56 },
    { x: 960, y: 320, r: 56 },
    { x: 1300, y: 540, r: 56 },
    { x: 1660, y: 500, r: 56 },
    { x: 960, y: 180, r: 72 }, // the large pod above the mantel
  ];

  // ── Old Grey's palette: dusty grey-brown like an old coat, faded chevrons,
  // clouded pale eyes (half-blind), soft edges, no bared fangs.
  const GREY = {
    coat: S.mixHex(P.taupe, P.walnut, 0.34),
    coatLight: S.mixHex(P.taupe, P.linen, 0.44),
    coatDeep: S.mixHex(P.umber, P.taupe, 0.32),
    underWarm: S.mixHex(P.walnut, P.amber, 0.38),
    chevron: S.mixHex(P.bone, P.linen, 0.48),
    tuft: S.mixHex(P.linen, P.taupe, 0.38),
    eyeSocket: S.mixHex(P.umber, P.taupe, 0.45),
    eyeCloud: S.mixHex(P.bone, P.moon, 0.28),
    eyeHaze: S.mixHex(P.bone, P.linen, 0.35),
  };

  // Cached pod sprites (keyed by `${r}-${seed}-${alive ? 1 : 0}`) so the six
  // armchair-sized silk chambers cost only a drawImage + glow each frame.
  const podSpriteCache = new Map();

  function getPodSprite(r, seed, alive) {
    const key = `${r}-${seed}-${alive ? 1 : 0}`;
    let canvas = podSpriteCache.get(key);
    if (canvas) return canvas;

    const pad = 42;
    const size = (r + pad) * 2;
    canvas = S.makeCanvas(size, size);
    const g = canvas.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    g.translate(cx, cy);

    const rng = S.createRng(seed * 17 + (alive ? 3 : 9));

    // 1. Guy-lines and silk anchor skirts tying the pod into the brick wall
    g.strokeStyle = S.rgba(alive ? P.silk : GREY.coatLight, alive ? 0.28 : 0.14);
    g.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rng.range(-0.12, 0.12);
      const r0 = r * 0.72;
      const r1 = r + 22 + rng.next() * 16;
      g.beginPath();
      g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      g.quadraticCurveTo(
        Math.cos(a + 0.15) * ((r0 + r1) * 0.5),
        Math.sin(a + 0.15) * ((r0 + r1) * 0.5) + 6,
        Math.cos(a) * r1,
        Math.sin(a) * r1
      );
      g.stroke();
    }

    // Soft outer silk skirt on the wall
    g.fillStyle = S.rgba(alive ? P.silk : P.taupe, alive ? 0.1 : 0.06);
    wobblyPath(g, ellipsePoints(0, 2, r * 1.18, r * 1.12, 22), {
      wobble: 5,
      step: 10,
      seed: seed + 101,
    });
    g.fill();

    // Contact shadow behind the round silk chamber
    const sh = g.createRadialGradient(2, 8, r * 0.2, 2, 8, r * 1.15);
    sh.addColorStop(0, S.rgba(P.soot, 0.65));
    sh.addColorStop(1, S.rgba(P.soot, 0));
    g.fillStyle = sh;
    g.beginPath();
    g.arc(2, 8, r * 1.15, 0, Math.PI * 2);
    g.fill();

    if (alive) {
      // 2. Alive pod: vaulted armchair-sized silk chamber with warm translucent core
      const shellGrad = g.createRadialGradient(-r * 0.18, -r * 0.22, r * 0.1, 0, 0, r * 1.04);
      shellGrad.addColorStop(0, S.mixHex(P.bone, P.amber, 0.28));
      shellGrad.addColorStop(0.52, S.mixHex(P.eggSac, P.amber, 0.18));
      shellGrad.addColorStop(0.84, S.mixHex(P.linen, P.taupe, 0.42));
      shellGrad.addColorStop(1, S.mixHex(P.taupe, P.umber, 0.48));
      g.fillStyle = shellGrad;
      wobblyPath(g, ellipsePoints(0, 0, r, r * 0.94, 24), {
        wobble: 3.2,
        step: 10,
        seed: seed + 202,
      });
      g.fill();

      // Faint brood silhouettes inside the warm glowing chamber
      for (let i = 0; i < 4; i++) {
        const bx = rng.range(-r * 0.34, r * 0.34);
        const by = rng.range(-r * 0.28, r * 0.28);
        const br = r * (0.14 + rng.next() * 0.08);
        g.fillStyle = S.rgba(P.walnut, 0.24);
        g.beginPath();
        g.ellipse(bx, by, br, br * 0.8, rng.next() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }

      // Layered curved silk sheets and ribs wrapped around the chamber
      for (let k = 0; k < 7; k++) {
        const offY = S.lerp(-r * 0.55, r * 0.55, k / 6);
        const span = Math.sqrt(Math.max(0.1, 1 - Math.pow(offY / r, 2))) * r * 0.96;
        g.strokeStyle = S.rgba(k % 2 ? P.silk : P.bone, 0.26);
        g.lineWidth = 1.4 + (k % 2) * 0.8;
        g.beginPath();
        g.moveTo(-span, offY * 0.85);
        g.quadraticCurveTo(rng.range(-8, 8), offY + 10, span, offY * 0.85);
        g.stroke();
      }

      // Rim highlight around the silk chamber
      g.strokeStyle = S.rgba(P.silk, 0.45);
      g.lineWidth = 2.2;
      wobblyPath(g, ellipsePoints(0, 0, r - 1, r * 0.94 - 1, 24), {
        wobble: 2.5,
        step: 10,
        seed: seed + 202,
      });
      g.stroke();
    } else {
      // 3. Destroyed pod: dark, torn, collapsed silk husk
      const huskGrad = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      huskGrad.addColorStop(0, S.mixHex(P.soot, P.umber, 0.35));
      huskGrad.addColorStop(0.65, S.mixHex(P.umber, P.taupe, 0.35));
      huskGrad.addColorStop(1, S.mixHex(P.soot, P.walnut, 0.4));
      g.fillStyle = huskGrad;
      wobblyPath(g, ellipsePoints(0, 3, r * 0.95, r * 0.88, 22), {
        wobble: 4.5,
        step: 10,
        seed: seed + 303,
      });
      g.fill();

      // Ragged dark cavity torn open in the centre
      g.fillStyle = S.rgba(P.soot, 0.92);
      wobblyPath(g, ellipsePoints(0, 2, r * 0.56, r * 0.46, 16), {
        wobble: 6,
        step: 8,
        seed: seed + 404,
      });
      g.fill();

      // Torn pale silk lip around the cavity and limp dangling tatters
      g.strokeStyle = S.rgba(GREY.coatLight, 0.32);
      g.lineWidth = 1.8;
      g.stroke();

      for (let i = 0; i < 6; i++) {
        const tx = S.lerp(-r * 0.55, r * 0.55, i / 5) + rng.range(-4, 4);
        const ty = r * 0.45 + rng.range(-6, 6);
        const tLen = 14 + rng.next() * 24;
        g.strokeStyle = S.rgba(P.taupe, 0.35);
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(tx, ty);
        g.quadraticCurveTo(tx + rng.range(-8, 8), ty + tLen * 0.5, tx + rng.range(-10, 10), ty + tLen);
        g.stroke();
      }
    }

    podSpriteCache.set(key, canvas);
    return canvas;
  }

  // ── Old Grey's custom rig ─────────────────────────────────────────────
  // Extends S.SpiderRig at scale 3.2: dusty grey-brown like an old coat,
  // chevrons faded almost white, thick slow legs, clouded pale eyes, soft
  // edges, no fangs bared, and a slow deep breath in the abdomen.
  class OldGreyRig extends S.SpiderRig {
    constructor(opts) {
      super({
        ...opts,
        markings: true,
        legFemur: [1.38, 1.32, 1.32, 1.44],
        legReach: [0.96, 0.94, 0.94, 0.98],
      });
      this.stepDuration = 0.36;
      this.settling = false;
      this.sweeping = 0;
    }

    update(dt, time) {
      this.clock = (this.clock || 0) + dt;
      super.update(dt, Number.isFinite(time) ? time : this.clock);
    }

    // Slow, heavy, tired gait
    updateGait(dt) {
      const threshold = 24 * this.scale;
      const stepping = { A: false, B: false };
      for (const leg of this.legs) {
        if (!leg.step) continue;
        leg.step.t += dt / this.stepDuration;
        const t = Math.min(1, leg.step.t);
        const e = S.ease.inOut(t);
        leg.foot = {
          x: S.lerp(leg.step.from.x, leg.step.to.x, e),
          y: S.lerp(leg.step.from.y, leg.step.to.y, e),
        };
        leg.lifted = Math.sin(t * Math.PI);
        if (t >= 1) {
          leg.step = null;
          leg.lifted = 0;
        } else {
          stepping[leg.group] = true;
        }
      }
      for (const leg of this.legs) {
        if (leg.step) continue;
        if (stepping[leg.group === 'A' ? 'B' : 'A']) continue;
        const rest = this.restFoot(leg);
        if (S.dist(leg.foot.x, leg.foot.y, rest.x, rest.y) > threshold) {
          leg.step = { from: { ...leg.foot }, to: this.restFoot(leg, 0.1), t: 0 };
          stepping[leg.group] = true;
        }
      }
    }

    reachOf(index) {
      return super.reachOf(index) * (1 + (index === 0 ? 0.18 : 0) * (this.sweeping || 0));
    }

    legJoints(leg) {
      const hip = this.hip(leg);
      const reach = this.reachOf(leg.index);
      const knee = this.knee(hip, leg.foot, reach * 0.62, reach * 0.64);
      return { hip, knee, foot: leg.foot };
    }

    drawLegs(ctx, asShadow) {
      if (asShadow) return super.drawLegs(ctx, true);
      const s = this.scale;

      for (const leg of this.legs) {
        const { hip, knee, foot } = this.legJoints(leg);
        const fem = this.legFemur[leg.index] ?? 1;

        // Thick, soft-edged dusty grey-brown femur and tibia
        S.paint.taperedLine(ctx, hip.x, hip.y, knee.x, knee.y, 7.2 * s * fem, 5.2 * s * fem, GREY.coat);
        S.paint.taperedLine(ctx, knee.x, knee.y, foot.x, foot.y, 5.4 * s, 1.9 * s, GREY.coatDeep);

        // Weathered, rounded knee joint with a dusty grey cap
        ctx.fillStyle = GREY.coatDeep;
        ctx.beginPath();
        ctx.arc(knee.x, knee.y, 4.8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = S.rgba(GREY.coatLight, 0.65);
        ctx.beginPath();
        ctx.arc(knee.x - 1.1 * s, knee.y - 1.2 * s, 2.8 * s, 0, Math.PI * 2);
        ctx.fill();

        // Dusty wool-like highlight along the top ridge of each leg segment
        ctx.strokeStyle = S.rgba(GREY.coatLight, 0.55);
        ctx.lineWidth = 1.9 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(S.lerp(hip.x, knee.x, 0.16), S.lerp(hip.y, knee.y, 0.16) - 1.2);
        ctx.lineTo(S.lerp(hip.x, knee.x, 0.84), S.lerp(hip.y, knee.y, 0.84) - 1.2);
        ctx.stroke();

        ctx.strokeStyle = S.rgba(GREY.tuft, 0.35);
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.moveTo(S.lerp(knee.x, foot.x, 0.15), S.lerp(knee.y, foot.y, 0.15));
        ctx.lineTo(S.lerp(knee.x, foot.x, 0.82), S.lerp(knee.y, foot.y, 0.82));
        ctx.stroke();

        // Warm amber under-reflection on rear femurs when settling
        if (this.settling && leg.index >= 2) {
          ctx.strokeStyle = S.rgba(P.amber, 0.45);
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(S.lerp(hip.x, knee.x, 0.2), S.lerp(hip.y, knee.y, 0.2) + 2.2);
          ctx.lineTo(S.lerp(hip.x, knee.x, 0.8), S.lerp(hip.y, knee.y, 0.8) + 2.2);
          ctx.stroke();
        }

        // Soft grey-white hair tufts along the legs (curved & downy, not spiky)
        ctx.strokeStyle = S.rgba(GREY.tuft, 0.48);
        ctx.lineWidth = 1.2;
        let n = leg.index * 5 + (leg.side > 0 ? 2 : 0);
        for (const [a, b, out, wHalf] of [
          [hip, knee, 3.8, 3.2 * s * fem],
          [knee, foot, 3.0, 2.2 * s],
        ]) {
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          for (let d = 10; d < len - 8; d += 14) {
            const u = d / len;
            const px = S.lerp(a.x, b.x, u);
            const py = S.lerp(a.y, b.y, u);
            const side = n % 2 ? 1 : -1;
            const o = ang + side * 0.48;
            const l = out * s * (0.55 + ((n * 29) % 10) / 30);
            const w = wHalf * (1 - u * 0.45);
            const bx = px + Math.cos(ang + side * (Math.PI / 2)) * w;
            const by = py + Math.sin(ang + side * (Math.PI / 2)) * w;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.quadraticCurveTo(
              bx + Math.cos(o + side * 0.2) * l * 0.6,
              by + Math.sin(o + side * 0.2) * l * 0.6,
              bx + Math.cos(o) * l,
              by + Math.sin(o) * l
            );
            ctx.stroke();
            n++;
          }
        }

        if (leg.lifted > 0.3 && this.mode === 'walk') {
          ctx.fillStyle = S.rgba(P.soot, 0.28);
          ctx.beginPath();
          ctx.arc(foot.x + 4, foot.y + 6, 2.6 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawBody(ctx, asShadow, override = null) {
      if (asShadow || override) return super.drawBody(ctx, asShadow, override);
      const s = this.scale;
      const abd = this.abdomenCenter();
      const ceph = this.cephCenter();
      // Slow, deep, tired breath in the abdomen
      const pulse = 1 + Math.sin(this.breath * 1.35) * 0.032;

      // ── Abdomen ────────────────────────────────────────────────────────
      ctx.save();
      ctx.translate(abd.x, abd.y);
      ctx.rotate(this.heading);
      ctx.scale(pulse, pulse);
      const rx = 34 * s;
      const ry = 26.5 * s;

      // Soft halo of dusty grey-cream fuzz around the abdomen for a soft edge
      ctx.strokeStyle = S.rgba(GREY.tuft, 0.38);
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let a = 0; a < Math.PI * 2; a += 0.14) {
        const ex = Math.cos(a) * (rx - 1);
        const ey = Math.sin(a) * (ry - 1);
        const tipX = Math.cos(a + 0.06) * (rx + 4.2 * s);
        const tipY = Math.sin(a + 0.06) * (ry + 4.2 * s);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.quadraticCurveTo((ex + tipX) * 0.5, (ey + tipY) * 0.5, tipX, tipY);
        ctx.stroke();
      }

      // Dusty grey-brown abdomen like a worn wool coat
      const ag = ctx.createRadialGradient(-rx * 0.18, -ry * 0.38, 3, 0, 0, rx * 1.12);
      ag.addColorStop(0, GREY.coatLight);
      ag.addColorStop(0.52, GREY.coat);
      ag.addColorStop(1, GREY.coatDeep);
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft brushed coat texture & dappled age spots
      const brng = S.createRng(2109);
      for (let i = 0; i < 22; i++) {
        const bx = brng.range(-rx * 0.72, rx * 0.68);
        const by = brng.range(-ry * 0.68, ry * 0.68);
        if ((bx * bx) / (rx * rx) + (by * by) / (ry * ry) > 0.78) continue;
        ctx.fillStyle = S.rgba(i % 2 ? GREY.coatLight : GREY.coatDeep, 0.16);
        ctx.beginPath();
        ctx.ellipse(bx, by, (4 + brng.next() * 6) * s, (2 + brng.next() * 3) * s, brng.range(-0.3, 0.3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Chevrons faded almost white: soft, rounded, slightly worn with age
      // (no false-eye dots — Old Grey is old and tired, not scary).
      for (let i = 0; i < 4; i++) {
        const cx = rx * 0.44 - i * rx * 0.33;
        const w = ry * (0.52 - i * 0.09);
        const alpha = 0.46 - i * 0.06;
        ctx.fillStyle = S.rgba(GREY.chevron, alpha);
        ctx.beginPath();
        ctx.moveTo(cx + 1.5 * s, 0);
        ctx.quadraticCurveTo(cx - 3 * s, -w * 0.55, cx - 7.5 * s, -w);
        ctx.quadraticCurveTo(cx - 11.5 * s, -w * 0.92, cx - 10.5 * s, -w * 0.75);
        ctx.quadraticCurveTo(cx - 5.5 * s, -w * 0.35, cx - 5 * s, 0);
        ctx.quadraticCurveTo(cx - 5.5 * s, w * 0.35, cx - 10.5 * s, w * 0.75);
        ctx.quadraticCurveTo(cx - 11.5 * s, w * 0.92, cx - 7.5 * s, w);
        ctx.quadraticCurveTo(cx - 3 * s, w * 0.55, cx + 1.5 * s, 0);
        ctx.closePath();
        ctx.fill();
      }

      // Soft dusty rim sheen on the abdomen
      ctx.strokeStyle = S.rgba(GREY.tuft, 0.42);
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx - 1.5, ry - 1.5, 0, Math.PI * 1.02, Math.PI * 1.72);
      ctx.stroke();

      // Warm amber under-rim when settling
      if (this.settling) {
        ctx.strokeStyle = S.rgba(P.amber, 0.65);
        ctx.lineWidth = 2.8 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 1, ry - 1, 0, Math.PI * 0.1, Math.PI * 0.9);
        ctx.stroke();
      }
      ctx.restore();

      // ── Cephalothorax & Head ───────────────────────────────────────────
      ctx.save();
      ctx.translate(ceph.x, ceph.y);
      ctx.rotate(this.heading);
      const cx = 19.5 * s;
      const cy = 15.5 * s;

      // Soft hair halo around the head
      ctx.strokeStyle = S.rgba(GREY.tuft, 0.36);
      ctx.lineWidth = 1.4;
      for (let a = 0; a < Math.PI * 2; a += 0.22) {
        const ex = Math.cos(a) * (cx - 1);
        const ey = Math.sin(a) * (cy - 1);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex * 1.13, ey * 1.13);
        ctx.stroke();
      }

      const hg = ctx.createRadialGradient(cx * 0.15, -cy * 0.35, 2, 0, 0, cx * 1.12);
      hg.addColorStop(0, GREY.coatLight);
      hg.addColorStop(0.55, GREY.coat);
      hg.addColorStop(1, GREY.coatDeep);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(0, 0, cx, cy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft grey brow ridge above the clouded eyes
      ctx.fillStyle = S.rgba(GREY.tuft, 0.28);
      ctx.beginPath();
      ctx.ellipse(cx * 0.32, 0, cx * 0.45, cy * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Slow, tired, drooping pedipalps — NO fangs bared!
      const palp = Math.sin(this.breath * 2.1) * 0.1;
      ctx.strokeStyle = GREY.coat;
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.8 * s;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx * 0.68, side * cy * 0.42);
        ctx.quadraticCurveTo(
          cx * 1.14,
          side * cy * (0.62 + palp * side),
          cx * 1.24,
          side * cy * (0.28 + palp)
        );
        ctx.stroke();

        // Soft dusty tip on each pedipalp
        ctx.fillStyle = S.rgba(GREY.tuft, 0.5);
        ctx.beginPath();
        ctx.arc(cx * 1.24, side * cy * (0.28 + palp), 1.8 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      this.drawEyes(ctx, cx, cy);
      ctx.restore();
    }

    // Clouded pale eyes (half-blind): milky pale cataract ovals instead of
    // glossy black with bright orange glints.
    drawEyes(ctx, cx, cy) {
      const s = this.scale;
      const eyes = [
        [0.6, -0.26, 4.4],
        [0.6, 0.26, 4.4],
        [0.4, -0.56, 2.7],
        [0.4, 0.56, 2.7],
        [0.12, -0.48, 1.9],
        [0.12, 0.48, 1.9],
        [-0.1, -0.32, 1.6],
        [-0.1, 0.32, 1.6],
      ];

      for (const [ex, ey, r] of eyes) {
        const x = ex * cx;
        const y = ey * cy * 1.38;

        // Soft dark socket rim
        ctx.fillStyle = GREY.eyeSocket;
        ctx.beginPath();
        ctx.arc(x, y, (r + 0.55) * s, 0, Math.PI * 2);
        ctx.fill();

        // Milky pale clouded eye fill
        ctx.fillStyle = S.rgba(GREY.eyeCloud, 0.85);
        ctx.beginPath();
        ctx.arc(x, y, r * s, 0, Math.PI * 2);
        ctx.fill();

        // Hazy pale cataract cloud inside
        ctx.fillStyle = S.rgba(GREY.eyeHaze, 0.65);
        ctx.beginPath();
        ctx.arc(x - r * 0.12 * s, y - r * 0.12 * s, r * 0.62 * s, 0, Math.PI * 2);
        ctx.fill();

        // Faint, diffuse pale catch-light
        ctx.fillStyle = S.rgba(P.bone, 0.45);
        ctx.beginPath();
        ctx.arc(x - r * 0.28 * s, y - r * 0.28 * s, r * 0.22 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawRim(ctx, alpha, tintHex = GREY.tuft) {
      const s = this.scale;
      ctx.strokeStyle = S.rgba(tintHex, alpha);
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const leg of this.legs) {
        const { hip, knee, foot } = this.legJoints(leg);
        ctx.moveTo(hip.x, hip.y);
        ctx.lineTo(knee.x, knee.y);
        ctx.lineTo(foot.x, foot.y);
      }
      ctx.stroke();

      const abd = this.abdomenCenter();
      const ceph = this.cephCenter();
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(abd.x, abd.y, 34 * s + 1, 26.5 * s + 1, this.heading, Math.PI * 0.85, Math.PI * 1.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(ceph.x, ceph.y, 19.5 * s + 1, 15.5 * s + 1, this.heading, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    }
  }

  // ── The two-note whistle ───────────────────────────────────────────────
  // The same procedural two notes Agatha taught Thomas, from the After Act 3
  // cutscene (cutscenes/player.js): E5 then A5, sine with gentle vibrato and
  // a little filtered breath noise. Reached through the world's audio so the
  // boss does not need to touch lib/audio.js.
  function playWhistle(world) {
    const a = world && world.audio;
    if (!a || !a.ctx || a.muted) return;
    try {
      const ac = a.ctx;
      const bus = a.sfxBus || a.master || ac.destination;
      const notes = [
        { start: 0.18, dur: 0.72, f0: 642, f1: 659.25 },
        { start: 1.05, dur: 1.18, f0: 860, f1: 880.0 },
      ];
      for (const n of notes) {
        const t0 = ac.currentTime + n.start;
        const osc = ac.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f0, t0);
        osc.frequency.exponentialRampToValueAtTime(n.f1, t0 + 0.09);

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

        if (a.noiseBuffer) {
          const src = ac.createBufferSource();
          src.buffer = a.noiseBuffer;
          const bp = ac.createBiquadFilter();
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
    } catch { /* a headless shot has no audio: the whistle is silent there */ }
  }

  class OldGrey {
    constructor(def, world, opts = {}) {
      this.def = def;
      this.id = 'old-grey';
      this.name = def.name || 'The Heart of the House';
      this.maxHealth = def.health || 90;
      this.health = this.maxHealth;
      this.phases = def.phases || [{ id: 'nests', at: 1.0 }];
      this.phase = this.phases[0]?.id || 'nests';
      this.currentPhaseIndex = 0;
      this.alive = true;
      this.done = false;
      this.isBoss = true;

      this.scale = 3.2;
      this.x = opts.x ?? FLUE_X;
      this.y = opts.y ?? GROUND;
      this.radius = 65 * this.scale;
      this.points = 2000;

      this.hitStop = 0;
      this.flash = 0;
      this.dying = false;
      this.deathTimer = 0;
      this.deathDuration = 2.5;

      this.rig = new OldGreyRig({
        x: this.x,
        y: this.y,
        heading: -Math.PI / 2, // head toward the flue
        scale: this.scale,
        seed: 2101,
        markings: true,
      });
      this.rig.mode = 'walk';
      this.rig.curl = 0.35; // sleeping: legs tucked

      // The six pods.
      this.pods = POD_SEEDS.map((p, i) => ({
        x: p.x,
        y: p.y,
        r: p.r,
        health: 8,
        alive: true,
        flash: 0,
        seed: 2100 + i,
      }));
      this._lastPodHit = null;

      // Phase 1 state.
      this.podHatchTimer = 6.0;
      this.podCrawlerTimer = 14.0;

      // Phase 2 state.
      this.walkDir = -1;
      this.walkX = FLUE_X;
      this.stepTimer = 0;
      this.sweep = null; // { platform, x0, x1, t } t 0→0.9
      this.sweepCooldown = 4.0;
      this.settling = false;
      this.settleTimer = 0;
      this.settleCooldown = 6.0;
      this.dropTimer = 0; // 4 hatchlings every 10 s

      // Phase 3 state.
      this.climbPhase = 0; // 0 walking toward the wall, 1 climbing, 2 slid back
      this.brickTimer = 2.0;
      this.bricks = []; // falling mortar hazards
      this.lightShown = false;

      // Defeat state.
      this._leaveStartY = GROUND;
      this.followers = [];
      this.whistlePlayed = false;
    }

    // ── Hit testing ──────────────────────────────────────────────────────

    _bodyHit(x, y, r) {
      const ceph = this.rig.cephCenter();
      const abd = this.rig.abdomenCenter();
      const rad = 34 * this.scale;
      if (Math.hypot(x - ceph.x, y - ceph.y) <= rad + r) return true;
      if (Math.hypot(x - abd.x, y - abd.y) <= rad + r) return true;
      return Math.hypot(x - this.x, y - this.y) <= 90 * this.scale + r;
    }

    hitTest(x, y, r = 0) {
      if (!this.alive || this.dying) return false;
      this._lastPodHit = null;
      if (this.phase === 'nests') {
        for (const pod of this.pods) {
          if (pod.alive && Math.hypot(x - pod.x, y - pod.y) <= pod.r + r) {
            this._lastPodHit = pod;
            return true;
          }
        }
      }
      return this._bodyHit(x, y, r);
    }

    hit(world, damage = 1, weaponId = 'vacuum') {
      if (!this.alive || this.dying) return false;

      // A pod is a weak point in its own right; hitting one never touches the
      // boss's body, and the boss only loses health once the pod is gone.
      if (this._lastPodHit) {
        const pod = this._lastPodHit;
        this._lastPodHit = null;
        if (!pod.alive) return false;
        pod.health -= damage;
        pod.flash = 1;
        if (pod.health <= 0) {
          pod.alive = false;
          pod.dead = true;
          this.health = Math.max(0, this.health - 5);
          world.stats.kills += 1; // "The nests — X / 6"
          world.award(250, pod.x, pod.y - 20, 'Nest!');
          if (world.burst) world.burst.fibres(pod.x, pod.y, 20);
          if (world.shake) world.shake(0.5);
          if (world.audio) world.audio.play('rip', 0.8);
          if (world.emit) world.emit('kill', { critter: pod, how: 'shot' });
        }
        return true;
      }

      // The body: not hittable at all while it sleeps in phase 1.
      if (this.phase === 'nests') return false;

      let mult = 1;
      if (this.phase === 'wake') mult = this.settling ? 2 : 0.25;
      const amount = damage * mult;
      this.health = Math.max(0, this.health - amount);
      this.flash = 1;
      if (world && world.shake) world.shake(0.3);
      if (this.health <= 0) this.die(world);
      return true;
    }

    enterPhase(phaseId) {
      this.phase = phaseId;
      if (phaseId === 'wake') {
        this.walkX = this.x;
        this.walkDir = -1;
        this.sweep = null;
        this.sweepCooldown = 2.0;
        this.settling = false;
        this.settleCooldown = 3.5;
        this.dropTimer = 4.0;
        this.rig.curl = 0;
        this.rig.mode = 'walk';
        this.rig.plantAll();
      } else if (phaseId === 'light') {
        this.lightShown = false;
        this.climbPhase = 1;
        this.brickTimer = 1.2;
        this.bricks = [];
        this.rig.mode = 'walk';
        this.rig.plantAll();
      }
    }

    // ── Defeat ───────────────────────────────────────────────────────────

    die(world) {
      if (this.dying) return;
      this.alive = false; // no more hits land
      this.dying = true;
      this.deathTimer = 0;
      this._leaveStartY = this.y;
      this.rig.curl = 0;
      this.rig.mode = 'walk';

      // The whistle, once, when the light breaks through (STORY.md row 15).
      if (!this.whistlePlayed) {
        this.whistlePlayed = true;
        playWhistle(world);
      }

      // Every remaining spider follows it in a stream up the chimney.
      this.followers = (world && world.critters ? world.critters : [])
        .filter((c) => c !== this && c.alive && c.rig)
        .map((c) => ({ c, from: { x: c.rig.x, y: c.rig.y } }));
      if (world) {
        if (world.burst) world.burst.dustPuff(this.x, this.y, 18, 70);
        if (world.shake) world.shake(0.5);
        if (world.audio) world.audio.play('thump', 1.0);
        world.award(2000, this.x, this.y - 140, 'Old Grey');
      }
    }

    // ── Update ───────────────────────────────────────────────────────────

    update(dt, world) {
      if (this.hitStop > 0) {
        this.hitStop = Math.max(0, this.hitStop - dt);
        if (this.hitStop > 0) return;
      }
      if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 6);

      if (this.dying && !this.done) {
        this._updateLeaving(dt, world);
        return;
      }

      if (!this.alive) return;

      const simDt = dt;
      if (this.phase === 'nests') this._updateNests(simDt, world);
      else if (this.phase === 'wake') this._updateWake(simDt, world);
      else if (this.phase === 'light') this._updateLight(simDt, world);

      // A slow, heavy gait; the rig settles its own feet.
      this.rig.x = this.x;
      this.rig.y = this.y;
      this.rig.update(simDt, world ? world.time : 0);
    }

    _aliveCount(world, kind) {
      if (!world || !world.critters) return 0;
      return world.critters.filter((c) => c.alive && c.kind === kind).length;
    }

    _updateNests(dt, world) {
      // Old Grey sleeps in the hearth, centre, behind the curtain.
      this.x = FLUE_X;
      this.y = GROUND;
      this.rig.heading = -Math.PI / 2;
      this.rig.curl = 0.35;

      // Each pod hatches a hatchling every 6 s (max 10 alive).
      this.podHatchTimer -= dt;
      if (this.podHatchTimer <= 0) {
        this.podHatchTimer = 6.0;
        if (this._aliveCount(world, 'hatchling') < 10) {
          const pods = this.pods.filter((p) => p.alive);
          if (pods.length && world && world.spawn) {
            const pod = pods[(Math.random() * pods.length) | 0];
            world.spawn('hatchling', { x: pod.x + (Math.random() - 0.5) * 60, y: pod.y + 30 });
          }
        }
      }

      // …and a Wall Crawler every 14 s (max 3).
      this.podCrawlerTimer -= dt;
      if (this.podCrawlerTimer <= 0) {
        this.podCrawlerTimer = 14.0;
        if (this._aliveCount(world, 'crawler') < 3) {
          const pods = this.pods.filter((p) => p.alive);
          if (pods.length && world && world.spawn) {
            const pod = pods[(Math.random() * pods.length) | 0];
            world.spawn('crawler', { lair: { x: pod.x, y: pod.y }, emerged: true });
          }
        }
      }

      // The pods' faint warm glow breathes while they are exposed.
      for (const pod of this.pods) {
        if (pod.flash > 0) pod.flash = Math.max(0, pod.flash - dt * 5);
      }
    }

    _updateWake(dt, world) {
      // Walk the hearth and the lower rubble steps, slow and heavy.
      const onStep = this._lowerStepAt(this.x);
      const stepY = onStep !== null ? onStep.y : GROUND;
      this.y = S.damp(this.y, stepY, 4, dt);

      const speed = 60;
      this.x += this.walkDir * speed * dt;
      this.x = S.clamp(this.x, 240, 1680);
      if (this.x <= 242 || this.x >= 1678) this.walkDir *= -1;

      this.rig.heading = this.walkDir > 0 ? 0 : Math.PI;

      // A heavy step thuds every 0.4 s.
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.4;
        if (world && world.shake) world.shake(0.06);
      }

      // The sweep: a 0.9 s shadow telegraph on the rubble level the hero is
      // near, then two front legs sweep across it.
      this.sweepCooldown -= dt;
      if (this.sweep) {
        this.sweep.t += dt;
        if (this.sweep.t >= 0.9) {
          this._resolveSweep(world);
          this.sweep = null;
          this.sweepCooldown = 5.0;
        }
      } else if (this.sweepCooldown <= 0) {
        const target = this._rubbleLevelNear(world);
        if (target) {
          this.sweep = { platform: target, x0: target.x0, x1: target.x1, t: 0 };
          if (world && world.audio) world.audio.play('hiss', 0.5);
        }
        this.sweepCooldown = 5.0;
      }

      // The settle: lower the body 1.2 s, exposing the amber under-glow.
      this.settleCooldown -= dt;
      if (this.settling) {
        this.settleTimer -= dt;
        this.rig.curl = S.lerp(0.3, 0.05, S.clamp(1 - this.settleTimer / 1.2, 0, 1));
        if (this.settleTimer <= 0) {
          this.settling = false;
          this.settleCooldown = 6.0;
          this.rig.curl = 0;
        }
      } else if (this.settleCooldown <= 0) {
        this.settling = true;
        this.settleTimer = 1.2;
      }

      // 4 hatchlings drop from the flue every 10 s.
      this.dropTimer -= dt;
      if (this.dropTimer <= 0) {
        this.dropTimer = 10.0;
        if (world && world.spawn) {
          for (let i = 0; i < 4; i++) {
            world.spawn('hatchling', { x: FLUE_X + (i - 1.5) * 40, y: 150, fromWall: true, originX: FLUE_X, originY: 150, offsetX: (i - 1.5) * 40 });
          }
          if (world.audio) world.audio.play('hatch', 0.6);
        }
      }
    }

    _updateLight(dt, world) {
      // Climb the back wall slowly toward the flue.
      if (this.climbPhase === 1) {
        this.x = S.damp(this.x, FLUE_X, 1.5, dt);
        this.y -= 26 * dt; // slow climb
        this.rig.heading = -Math.PI / 2;
        if (this.y <= FLUE_MOUTH_Y) {
          // Reached the flue mouth before defeat: slide back to the mantel.
          this.climbPhase = 2;
          this.y = FLUE_MOUTH_Y;
        }
      } else if (this.climbPhase === 2) {
        this.y = S.damp(this.y, MANTEL_Y, 2, dt);
        this.rig.heading = -Math.PI / 2;
        if (Math.abs(this.y - MANTEL_Y) < 6) this.climbPhase = 1; // climb again
      }

      // Falling mortar: a dust trickle 0.8 s before a brick falls.
      this.brickTimer -= dt;
      if (this.brickTimer <= 0) {
        this.brickTimer = 3.5;
        const bx = FLUE_X + (Math.random() - 0.5) * 320;
        this.bricks.push({ x: bx, y: 0, t: 0, state: 'trickle' });
      }
      for (const b of this.bricks) {
        b.t += dt;
        if (b.state === 'trickle') {
          if (b.t >= 0.8) {
            b.state = 'falling';
            b.t = 0;
            b.vy = 0;
          }
        } else if (b.state === 'falling') {
          b.vy += 1600 * dt;
          b.y += b.vy * dt;
          if (world && world.hero) {
            const head = world.hero.headCenter();
            if (Math.hypot(b.x - head.x, b.y - head.y) < 40) {
              world.hurtHero(10);
              b.state = 'gone';
            }
          }
          if (b.y > GROUND + 40) b.state = 'gone';
        }
      }
      this.bricks = this.bricks.filter((b) => b.state !== 'gone');
    }

    _updateLeaving(dt, world) {
      this.deathTimer += dt;
      const t = Math.min(1, this.deathTimer / this.deathDuration);
      // Lift the head and climb up the flue into the morning.
      this.x = S.lerp(this.x, FLUE_X, t * 0.5);
      this.y = S.lerp(this._leaveStartY, FLUE_MOUTH_Y - 70, S.ease.inOut(t));
      this.rig.heading = -Math.PI / 2;
      this.rig.curl = 0;

      // The colony streams out after it, up the chimney.
      for (const f of this.followers) {
        const c = f.c;
        if (!c.alive) continue;
        c.rig.x = S.lerp(f.from.x, FLUE_X, t);
        c.rig.y = S.lerp(f.from.y, 60, t);
        c.rig.mode = 'hang';
        c.rig.curl = Math.min(1, t * 2);
        c.rig.update(this.deathTimer, world ? world.time : 0);
      }

      if (t >= 1) {
        for (const f of this.followers) {
          f.c.alive = false;
          f.c.done = true;
        }
        this.done = true;
      }
    }

    // ── Phase 2 helpers ──────────────────────────────────────────────────

    // The lower rubble steps the boss walks (L1 and R1), matched to the room.
    _lowerStepAt(x) {
      if (x >= 120 && x <= 380) return { y: 820 };
      if (x >= 1540 && x <= 1800) return { y: 820 };
      return null;
    }

    // A rubble level near the hero, to sweep across.
    _rubbleLevelNear(world) {
      const hero = world && world.hero;
      const px = hero ? hero.x : FLUE_X;
      const levels = [
        { name: 'rubble-l1', x0: 120, x1: 380, y: 820 },
        { name: 'rubble-l2', x0: 300, x1: 520, y: 700 },
        { name: 'rubble-l3', x0: 120, x1: 340, y: 580 },
        { name: 'rubble-r1', x0: 1540, x1: 1800, y: 820 },
        { name: 'rubble-r2', x0: 1400, x1: 1620, y: 700 },
        { name: 'rubble-r3', x0: 1580, x1: 1800, y: 580 },
      ];
      let best = null;
      let bestD = Infinity;
      for (const l of levels) {
        const d = Math.abs(px - (l.x0 + l.x1) / 2);
        if (d < bestD) {
          bestD = d;
          best = l;
        }
      }
      return best;
    }

    _resolveSweep(world) {
      const hero = world && world.hero;
      if (!hero || !this.sweep) return;
      // The hero is swept if they stand on that level, inside its span.
      const s = this.sweep;
      const onLevel = hero.onGround && hero.standingOn && hero.standingOn.y === s.platform.y;
      const inSpan = hero.x >= s.x0 - 10 && hero.x <= s.x1 + 10;
      if (onLevel && inSpan) world.hurtHero(12);
      if (world && world.audio) world.audio.play('thump', 0.5);
    }

    // ── Drawing ──────────────────────────────────────────────────────────

    draw(ctx, t) {
      if (this.done) return;

      this.rig.x = this.x;
      this.rig.y = this.y;
      this.rig.settling = this.settling;
      this.rig.sweeping = this.sweep ? S.clamp(this.sweep.t / 0.9, 0, 1) : 0;
      this.rig.flash = Math.max(this.rig.flash || 0, this.flash * 0.25);

      if (this.phase === 'nests' && !this.dying) {
        this._drawPods(ctx, t, 1.0);
        // The sleeping boss nestled inside the hearth hollow behind the silk curtain
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 1920, GROUND + 1);
        ctx.clip();
        ctx.save();
        ctx.translate(0, -118);
        ctx.globalAlpha = 0.56;
        this.rig.draw(ctx);
        ctx.restore();
        this._drawCurtain(ctx, t);
        ctx.restore();
        return;
      }

      // In Phases 2 & 3, the darkened torn husks of the six pods remain on the wall
      this._drawPods(ctx, t, 0.58);

      if (this.dying) {
        this._drawLeavingStream(ctx, t);
        this.rig.draw(ctx);
        this._drawLeavingCrown(ctx);
        return;
      }

      // Sweep telegraph: a soft, layered shadow of two front legs sweeping across
      // the targeted rubble level.
      if (this.sweep) {
        this._drawSweepTelegraph(ctx, this.sweep, t);
      }

      // Settle under-glow: a dim, warm amber glow exposed under the abdomen
      if (this.settling) {
        this._drawSettleGlow(ctx, t);
      }

      this.rig.draw(ctx);

      // Falling mortar bricks and their dust trickle telegraph
      if (this.bricks.length > 0) {
        this._drawFallingMortar(ctx, t);
      }
    }

    // Phase 1 silk curtain over the hearth: scalloped catenary draperies of
    // ancient silk hanging from the mantel and cliff of silk down to the
    // hearth floor, catching the warm amber glow from the firebed below.
    _drawCurtain(ctx, t) {
      const clock = t || 0;
      const sway = Math.sin(clock * 0.65) * 6;
      ctx.save();

      // Anchor guy-lines tying the scalloped curtain top into the brickwork and mantel
      ctx.strokeStyle = S.rgba(P.silk, 0.28);
      ctx.lineWidth = 1.3;
      const anchors = [
        [650, 624, 590, 540],
        [756, 610, 730, 515],
        [860, 622, 850, 520],
        [960, 606, 960, 495],
        [1060, 622, 1070, 520],
        [1164, 610, 1190, 515],
        [1270, 624, 1330, 540],
      ];
      for (const [ax, ay, bx, by] of anchors) {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo((ax + bx) * 0.5 + sway * 0.3, (ay + by) * 0.5 + 10, ax + sway * 0.5, ay);
        ctx.stroke();
      }

      // Three scalloped catenary silk sheets veiling the hearth
      const sheets = [
        {
          top: [[650, 624], [756, 610], [860, 622], [960, 606], [1060, 622], [1164, 610], [1270, 624]],
          sag: 24,
          spread: 26,
          alphaTop: 0.14,
          alphaBot: 0.34,
          phase: 0,
        },
        {
          top: [[696, 640], [824, 628], [960, 636], [1096, 628], [1224, 640]],
          sag: 20,
          spread: 18,
          alphaTop: 0.12,
          alphaBot: 0.28,
          phase: 1.3,
        },
        {
          top: [[746, 658], [890, 648], [1030, 648], [1174, 658]],
          sag: 16,
          spread: 12,
          alphaTop: 0.1,
          alphaBot: 0.22,
          phase: 2.5,
        },
      ];

      for (const sh of sheets) {
        const s = Math.sin(clock * 0.65 + sh.phase) * 5;
        const first = sh.top[0];
        const last = sh.top[sh.top.length - 1];
        const grad = ctx.createLinearGradient(0, 600, 0, GROUND);
        grad.addColorStop(0, S.rgba(P.silk, sh.alphaTop));
        grad.addColorStop(0.55, S.rgba(S.mixHex(P.silk, P.linen, 0.42), (sh.alphaTop + sh.alphaBot) * 0.52));
        grad.addColorStop(1, S.rgba(S.mixHex(P.silk, P.amber, 0.42), sh.alphaBot));
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(first[0] + s, first[1]);
        for (let i = 0; i < sh.top.length - 1; i++) {
          const p0 = sh.top[i];
          const p1 = sh.top[i + 1];
          const mx = (p0[0] + p1[0]) * 0.5 + s * 1.1;
          const my = (p0[1] + p1[1]) * 0.5 + sh.sag;
          ctx.quadraticCurveTo(mx, my, p1[0] + s * (1 - (i / sh.top.length) * 1.6), p1[1]);
        }
        ctx.lineTo(last[0] + sh.spread, GROUND + 3);
        ctx.quadraticCurveTo(960 - s * 0.5, GROUND - 6, first[0] - sh.spread, GROUND + 3);
        ctx.closePath();
        ctx.fill();

        // Lit catenary scallops along the top edge
        ctx.strokeStyle = S.rgba(P.silk, 0.34);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(first[0] + s, first[1]);
        for (let i = 0; i < sh.top.length - 1; i++) {
          const p0 = sh.top[i];
          const p1 = sh.top[i + 1];
          const mx = (p0[0] + p1[0]) * 0.5 + s * 1.1;
          const my = (p0[1] + p1[1]) * 0.5 + sh.sag;
          ctx.quadraticCurveTo(mx, my, p1[0] + s * (1 - (i / sh.top.length) * 1.6), p1[1]);
        }
        ctx.stroke();
      }

      // Vertical silk drapery folds and gossamer strands down to the hearth floor
      for (let k = 0; k < 18; k++) {
        const u = k / 17;
        const x = S.lerp(668, 1252, u);
        const topY = 622 + Math.sin(u * Math.PI * 3) * 10;
        const threadSway = Math.sin(clock * 0.8 + k * 0.65) * 6;
        const centerWarmth = Math.max(0, 1 - Math.abs(u - 0.5) * 1.65);
        ctx.strokeStyle = S.rgba(
          S.mixHex(P.silk, P.amber, centerWarmth * 0.48),
          0.14 + centerWarmth * 0.18
        );
        ctx.lineWidth = k % 3 === 0 ? 1.8 : 0.95;
        ctx.beginPath();
        ctx.moveTo(x + sway * 0.4, topY);
        ctx.quadraticCurveTo(x + threadSway, (topY + GROUND) * 0.54, x - threadSway * 0.4, GROUND + 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // The six nest pods: cached round silk chambers with a warm breathing
    // Queen's glow inside while alive, going dark and torn when destroyed.
    _drawPods(ctx, t, masterAlpha = 1.0) {
      const clock = t || 0;
      for (const pod of this.pods) {
        const spr = getPodSprite(pod.r, pod.seed, pod.alive);
        const breathe = 0.76 + 0.24 * Math.sin(clock * 1.7 + pod.seed);
        ctx.save();
        ctx.translate(pod.x, pod.y);
        ctx.globalAlpha = masterAlpha;

        if (pod.alive) {
          const scalePulse = 1 + 0.015 * Math.sin(clock * 1.7 + pod.seed);
          ctx.scale(scalePulse, scalePulse);
        }

        ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);

        if (pod.alive) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const g = ctx.createRadialGradient(0, -2, 2, 0, 0, pod.r * 1.05);
          g.addColorStop(0, S.rgba(P.amber, 0.46 * breathe));
          g.addColorStop(0.5, S.rgba(P.ember, 0.24 * breathe));
          g.addColorStop(1, S.rgba(P.ember, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, pod.r * 1.05, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (pod.health < 8) {
            const dmg = 1 - pod.health / 8;
            ctx.strokeStyle = S.rgba(P.soot, 0.55 * dmg);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-pod.r * 0.35, -pod.r * 0.15);
            ctx.lineTo(0, pod.r * 0.08);
            ctx.lineTo(pod.r * 0.32, -pod.r * 0.1);
            ctx.stroke();
          }

          if (pod.flash > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.fillStyle = S.rgba(P.bone, pod.flash * 0.55);
            ctx.beginPath();
            ctx.arc(0, 0, pod.r * 0.92, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.restore();
      }
    }

    // The 0.9 s sweep telegraph: a soft shadow cast across the targeted rubble
    // platform by Old Grey's two sweeping front legs, with a rising dust veil
    // and amber-lit platform rim (stacked shapes, no blur).
    _drawSweepTelegraph(ctx, s, t) {
      const k = S.clamp(s.t / 0.9, 0, 1);
      const w = s.x1 - s.x0;
      const py = s.platform.y;
      const fromRight = this.x > (s.x0 + s.x1) * 0.5;
      const sweepEdge = fromRight
        ? S.lerp(s.x1, s.x0, S.ease.inOut(k))
        : S.lerp(s.x0, s.x1, S.ease.inOut(k));

      ctx.save();

      // 1. Rising dust cloud veil above the platform so the dark shadow reads against the brick wall
      const dustGrad = ctx.createLinearGradient(0, py - 46, 0, py + 8);
      dustGrad.addColorStop(0, S.rgba(P.amber, 0));
      dustGrad.addColorStop(0.65, S.rgba(P.amber, 0.22 + 0.16 * k));
      dustGrad.addColorStop(1, S.rgba(P.linen, 0.32 + 0.2 * k));
      ctx.fillStyle = dustGrad;
      ctx.fillRect(s.x0 - 8, py - 46, w + 16, 54);

      // 2. Soft multi-layered shadow blanket across the platform top and slab face
      for (const [pad, h, alpha] of [
        [20, 38, 0.24 + 0.14 * k],
        [12, 30, 0.34 + 0.18 * k],
        [5, 22, 0.44 + 0.2 * k],
        [0, 16, 0.56 + 0.22 * k],
      ]) {
        ctx.fillStyle = S.rgba(P.soot, alpha);
        ctx.beginPath();
        ctx.roundRect
          ? ctx.roundRect(s.x0 - pad, py - 6 - pad * 0.2, w + pad * 2, h, 8)
          : ctx.rect(s.x0 - pad, py - 6 - pad * 0.2, w + pad * 2, h);
        ctx.fill();
      }

      // 3. Looming shadow silhouette of two thick front legs sweeping across the slab
      for (const [legOff, thick] of [[-32, 26], [28, 22]]) {
        const footX = S.clamp(sweepEdge + legOff, s.x0 + 14, s.x1 - 14);
        const kneeX = S.lerp(this.x, footX, 0.58);
        const kneeY = py - 108 - Math.sin(k * Math.PI) * 26;
        for (const [scaleW, a] of [[2.1, 0.18 + 0.14 * k], [1.35, 0.34 + 0.18 * k], [0.9, 0.55 + 0.22 * k]]) {
          S.paint.taperedLine(
            ctx,
            kneeX,
            kneeY,
            footX,
            py + 6,
            thick * scaleW,
            thick * 0.58 * scaleW,
            S.rgba(P.soot, a)
          );
        }
        // Subtle dusty rim along the sweeping leg shadow so it is legible
        ctx.strokeStyle = S.rgba(P.amber, 0.28 + 0.2 * k);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(kneeX, kneeY);
        ctx.lineTo(footX, py + 4);
        ctx.stroke();
      }

      // 4. Warm amber dust line & disturbed pebbles along the platform's top lip
      ctx.strokeStyle = S.rgba(P.amber, 0.55 + 0.35 * Math.sin(k * Math.PI));
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x0 + 2, py - 1);
      ctx.lineTo(s.x1 - 2, py - 1);
      ctx.stroke();

      const drng = S.createRng(2180);
      for (let i = 0; i < 12; i++) {
        const dx = s.x0 + 14 + drng.next() * (w - 28);
        const dist = Math.abs(dx - sweepEdge);
        const lift = dist < 110 ? (1 - dist / 110) * 22 * k : 3;
        ctx.fillStyle = S.rgba(i % 2 ? P.bone : P.amber, 0.45 + 0.35 * k);
        ctx.beginPath();
        ctx.arc(dx, py - 4 - lift - (i % 3) * 3, 2.2 + (i % 2) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      void t;
    }

    // The 1.2 s settle window: Old Grey lowers its body and exposes a dim,
    // breathing amber glow under its abdomen.
    _drawSettleGlow(ctx, t) {
      const abd = this.rig.abdomenCenter();
      const pulse = 0.85 + 0.15 * Math.sin((t || 0) * 6);
      const rx = 64 * this.scale;
      const ry = 32 * this.scale;
      const gx = abd.x;
      const gy = abd.y + 22;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const outer = ctx.createRadialGradient(gx, gy, 4, gx, gy, rx);
      outer.addColorStop(0, S.rgba(P.amber, 0.62 * pulse));
      outer.addColorStop(0.45, S.rgba(P.ember, 0.34 * pulse));
      outer.addColorStop(1, S.rgba(P.ember, 0));
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.ellipse(gx, gy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      const inner = ctx.createRadialGradient(gx, gy - 6, 2, gx, gy - 6, rx * 0.48);
      inner.addColorStop(0, S.rgba(P.dawn, 0.65 * pulse));
      inner.addColorStop(0.6, S.rgba(P.amber, 0.35 * pulse));
      inner.addColorStop(1, S.rgba(P.amber, 0));
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.ellipse(gx, gy - 6, rx * 0.48, ry * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Phase 3 falling mortar: a 0.8 s dust trickle from a crack near the flue,
    // followed by a falling Flemish-bond brick with trailing mortar crumbs.
    _drawFallingMortar(ctx, t) {
      const clock = t || 0;
      for (const b of this.bricks) {
        ctx.save();
        const originY = FLUE_MOUTH_Y + 4;

        if (b.state === 'trickle') {
          const p = S.clamp(b.t / 0.8, 0, 1);
          const streamLen = 160 + p * 360;

          const veil = ctx.createLinearGradient(b.x, originY, b.x, originY + streamLen);
          veil.addColorStop(0, S.rgba(P.bone, 0.48));
          veil.addColorStop(0.55, S.rgba(P.linen, 0.28));
          veil.addColorStop(1, S.rgba(P.taupe, 0));
          ctx.fillStyle = veil;
          ctx.beginPath();
          ctx.moveTo(b.x - 8, originY);
          ctx.lineTo(b.x + 8, originY);
          ctx.lineTo(b.x + 22, originY + streamLen);
          ctx.lineTo(b.x - 22, originY + streamLen);
          ctx.closePath();
          ctx.fill();

          for (let i = 0; i < 16; i++) {
            const u = ((i / 16) + p * 1.4) % 1;
            const py = originY + u * streamLen;
            const px = b.x + Math.sin(i * 2.3 + clock * 9) * (4 + u * 11);
            const r = (1.6 + (i % 3) * 1.1) * (1 - u * 0.3);
            ctx.fillStyle = S.rgba(i % 2 ? P.bone : P.linen, (1 - u * 0.65) * 0.9);
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          }

          const shakeX = Math.sin(b.t * 42) * 2.5 * p;
          this._drawSingleBrick(ctx, b.x + shakeX, originY + p * 16, shakeX * 0.04);
        } else {
          // Falling brick: draw both the trailing dust plume above it AND the
          // fine advance trickle of mortar dust raining down ahead of it.
          const trailTop = originY;
          const trailBot = Math.min(GROUND, b.y + 240);
          const trail = ctx.createLinearGradient(b.x, trailTop, b.x, trailBot);
          trail.addColorStop(0, S.rgba(P.linen, 0.24));
          trail.addColorStop(S.clamp((b.y - trailTop) / Math.max(1, trailBot - trailTop), 0.1, 0.9), S.rgba(P.bone, 0.56));
          trail.addColorStop(1, S.rgba(P.taupe, 0));
          ctx.fillStyle = trail;
          ctx.beginPath();
          ctx.moveTo(b.x - 7, trailTop);
          ctx.lineTo(b.x + 7, trailTop);
          ctx.lineTo(b.x + 20, trailBot);
          ctx.lineTo(b.x - 20, trailBot);
          ctx.closePath();
          ctx.fill();

          // Mortar crumbs and dust puffs above and below the falling brick
          for (let i = 0; i < 14; i++) {
            const dy = -160 + i * 24;
            const py = b.y + dy;
            if (py < originY || py > GROUND) continue;
            const dx = Math.sin(i * 3.1 + b.y * 0.04) * (5 + Math.abs(dy) * 0.05);
            const cr = (dy < 0 ? 2.2 : 1.5) + (i % 3) * 0.9;
            const alpha = (1 - Math.abs(dy) / 220) * 0.88;
            ctx.fillStyle = S.rgba(i % 2 ? P.bone : P.linen, alpha);
            ctx.beginPath();
            ctx.arc(b.x + dx, py, cr, 0, Math.PI * 2);
            ctx.fill();
          }

          const tilt = Math.sin(b.y * 0.015) * 0.22;
          this._drawSingleBrick(ctx, b.x, b.y, tilt);
        }
        ctx.restore();
      }
    }

    _drawSingleBrick(ctx, x, y, angle = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Soft dark halo so the brick stands out clearly even over Old Grey
      const halo = ctx.createRadialGradient(0, 2, 6, 0, 2, 38);
      halo.addColorStop(0, S.rgba(P.soot, 0.72));
      halo.addColorStop(1, S.rgba(P.soot, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 2, 38, 0, Math.PI * 2);
      ctx.fill();

      // Main brick face (weathered terracotta-rust)
      ctx.fillStyle = S.mixHex(P.rust, P.ember, 0.28);
      ctx.fillRect(-25, -14, 50, 26);

      // Darker soot-stained header end (3D side face)
      ctx.fillStyle = S.mixHex(P.umber, P.soot, 0.48);
      ctx.fillRect(11, -14, 14, 26);

      // Pale lime mortar crust adhering to top and corner
      ctx.fillStyle = S.rgba(P.bone, 0.85);
      ctx.beginPath();
      ctx.moveTo(-25, -14);
      ctx.lineTo(16, -14);
      ctx.lineTo(10, -8);
      ctx.lineTo(-18, -7);
      ctx.closePath();
      ctx.fill();

      // Bright dawn-lit top rim and dark bottom edge
      ctx.fillStyle = S.rgba(P.dawn, 0.8);
      ctx.fillRect(-25, -14, 50, 2.8);
      ctx.fillStyle = S.rgba(P.soot, 0.75);
      ctx.fillRect(-25, 10, 50, 2.5);

      ctx.restore();
    }

    // Defeat migration stream: as Old Grey climbs up the flue into the morning,
    // the colony streams up the chimney wall after it.
    _drawLeavingStream(ctx, t) {
      const progress = S.clamp(this.deathTimer / this.deathDuration, 0, 1);
      const clock = t || this.deathTimer || 0;
      const rng = S.createRng(2195);

      // Make sure the world's live followers also face up the chimney
      for (const f of this.followers) {
        if (f.c && f.c.rig) f.c.rig.heading = -Math.PI / 2;
      }

      ctx.save();
      for (let i = 0; i < 22; i++) {
        const lane = (i % 5) - 2; // -2 .. 2
        const startX = FLUE_X + lane * 155 + rng.range(-38, 38);
        const startY = GROUND - 15 - (i / 22) * 480 + rng.range(-16, 16);
        const delay = (i / 22) * 0.34;
        const u = S.clamp((progress - delay) / (1 - delay * 0.6), 0, 1);
        if (u >= 0.98) continue;

        const sway = Math.sin(clock * 5 + i * 1.9) * 14 * (1 - u * 0.7);
        const sx = S.lerp(startX, FLUE_X + lane * 18, S.ease.inOut(u)) + sway;
        const sy = S.lerp(startY, FLUE_MOUTH_Y - 30, S.ease.inOut(u));
        if (sy < 45) continue;

        const sc = 0.38 + (i % 3) * 0.1;
        const dawnLit = S.clamp((640 - sy) / 480, 0, 1);
        const bodyCol = S.mixHex(GREY.coatDeep, GREY.coat, 0.55);
        const rimCol = S.mixHex(GREY.tuft, P.dawn, dawnLit * 0.8);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.globalAlpha = S.clamp((sy - 45) / 60, 0, 1) * 0.94;

        // 8 stepping legs in dorsal view
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 2.1 * sc * 3;
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          for (let l = 0; l < 4; l++) {
            const step = Math.sin(clock * 14 + i * 1.7 + l * 1.4 + side) * 4.5 * sc;
            const hipY = (l - 1.5) * 6 * sc;
            const kneeX = side * (19 + (l === 1 || l === 2 ? 4 : 0)) * sc;
            const kneeY = hipY + (l - 1.5) * 7 * sc + step;
            const footX = side * (29 - Math.abs(l - 1.5) * 3) * sc;
            const footY = hipY + (l - 1.5) * 16 * sc + step * 1.4;
            ctx.beginPath();
            ctx.moveTo(side * 5 * sc, hipY);
            ctx.lineTo(kneeX, kneeY);
            ctx.lineTo(footX, footY);
            ctx.stroke();
          }
        }

        // Small abdomen & cephalothorax heading upward (-PI/2)
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 11 * sc, 10.5 * sc, 13.5 * sc, 0, 0, Math.PI * 2);
        ctx.ellipse(0, -4 * sc, 6.8 * sc, 7.8 * sc, 0, 0, Math.PI * 2);
        ctx.fill();

        //Faded chevron on larger followers
        ctx.fillStyle = S.rgba(GREY.chevron, 0.35);
        ctx.beginPath();
        ctx.arc(0, 9 * sc, 4 * sc, 0, Math.PI * 2);
        ctx.fill();

        // Warm morning rim on the head and shoulders as it climbs into the dawn
        ctx.strokeStyle = S.rgba(rimCol, 0.6 + dawnLit * 0.35);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -4 * sc, 7.2 * sc, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();

        ctx.restore();
      }
      ctx.restore();
    }

    // Warm morning light catching Old Grey's lifted head and front legs as it
    // climbs up into the flue.
    _drawLeavingCrown(ctx) {
      const ceph = this.rig.cephCenter();
      const dawnK = S.clamp((720 - this.y) / 520, 0.25, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const g = ctx.createRadialGradient(ceph.x, ceph.y - 18, 4, ceph.x, ceph.y - 10, 85 * this.scale * 0.45);
      g.addColorStop(0, S.rgba(P.bone, 0.42 * dawnK));
      g.addColorStop(0.5, S.rgba(P.dawn, 0.26 * dawnK));
      g.addColorStop(1, S.rgba(P.dawn, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ceph.x, ceph.y - 10, 85 * this.scale * 0.45, 0, Math.PI * 2);
      ctx.fill();
      this.rig.drawRim(ctx, 0.28 * dawnK, P.dawn);
      ctx.restore();
    }

    drawGlow(ctx, light) {
      if (this.done || (!this.alive && !this.dying)) return;

      // 1. The pods' faint warm glow in Phase 1 (the Queen's glow)
      if (this.phase === 'nests' && !this.dying) {
        for (const pod of this.pods) {
          if (pod.alive) {
            S.light.glow(ctx, pod.x, pod.y, pod.r * 1.1, P.amber, 0.24);
            S.light.glow(ctx, pod.x, pod.y, pod.r * 0.45, P.dawn, 0.16);
          }
        }
      }

      // 2. Soft dusty rim so Old Grey's silhouette reads against the dark brick
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const rimAlpha = this.phase === 'nests' ? 0.08 : 0.18;
      const rimColor = this.dying || this.phase === 'light' ? P.dawn : GREY.tuft;
      this.rig.drawRim(ctx, rimAlpha, rimColor);
      ctx.restore();

      // 3. The settle under-glow bloom in Phase 2
      if (this.settling && this.alive) {
        const abd = this.rig.abdomenCenter();
        S.light.glow(ctx, abd.x, abd.y + 22, 110, P.amber, 0.52);
        S.light.glow(ctx, abd.x, abd.y + 16, 48, P.dawn, 0.35);
      }

      // 4. Clouded pale eyes: a dim, milky catch-light instead of bright orange
      const ceph = this.rig.cephCenter();
      const eyeAlpha = this.phase === 'nests' ? 0.08 : 0.22;
      S.light.glow(ctx, ceph.x, ceph.y, 24, GREY.eyeCloud, eyeAlpha);
      void light;
    }
  }

  S.bosses.register({
    id: 'old-grey',
    name: 'The Heart of the House',
    health: 90,
    phases: [
      { id: 'nests', at: 1.0 },
      { id: 'wake', at: 60 / 90, note: 'It wakes.' },
      { id: 'light', at: 25 / 90, note: 'The light breaks through.' },
    ],
    create(world, opts) {
      return new OldGrey(this, world, opts);
    },
  });

  S.OldGrey = OldGrey;
})();
