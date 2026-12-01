/*
 * Spyder — Shadow Spider (Prompt 19, L2 & A1).
 *
 * A crawler-sized spider (scale 1.05) whose body opacity follows the light
 * at its position: <= 0.08 in darkness, full in any light.
 * Two eyes always show as dim red points with a 1px warm halo (so it is fair).
 * In darkness: moves fast (speed x 1.4) and stalks toward the hero.
 * In light: freezes for 0.5 s, then flees toward the nearest dark area.
 * Always vulnerable to hits, lit or not. 3 HP. Bites like a crawler.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;

  // The look: the standard rig's body, painted near-black plum. Its chevrons
  // are deep oxblood, dark on dark, and with the oily sheen along its back
  // they show only when light is on it (`lit`, 0..1, from its opacity).
  // The eyes are not drawn here: drawGlow() puts them on after the lighting
  // pass, so the dark cannot swallow them.
  const SHADOW = {
    body: S.mixHex(P.spiderBody, P.plum, 0.32),
    deep: S.mixHex(P.soot, P.plum, 0.2),
    chevron: S.mixHex(P.rust, P.plum, 0.55),
    sheen: S.mixHex(P.spiderSheen, P.plum, 0.25),
    eye: S.mixHex(P.spiderEye, P.rust, 0.4),
    halo: P.ember,
  };

  function drawShadowSpiderBody(ctx, spider, override = null) {
    const r = spider.rig;
    const s = r.scale;
    const abd = r.abdomenCenter();
    const ceph = r.cephCenter();
    const lit = S.clamp((spider.opacity - 0.08) / 0.92, 0, 1);
    const pulse = 1 + Math.sin((r.breath || 0) * 3) * 0.025;

    // Abdomen.
    ctx.save();
    ctx.translate(abd.x, abd.y);
    ctx.rotate(r.heading);
    ctx.scale(pulse, pulse);
    const rx = 34 * s;
    const ry = 26 * s;
    if (override) {
      ctx.fillStyle = override;
    } else {
      const g = ctx.createRadialGradient(-rx * 0.1, -ry * 0.45, 2, 0, 0, rx * 1.1);
      g.addColorStop(0, S.shadeHex(SHADOW.body, 0.1 * lit));
      g.addColorStop(0.55, SHADOW.body);
      g.addColorStop(1, SHADOW.deep);
      ctx.fillStyle = g;
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!override) {
      // Oxblood chevrons, the rig's own shape.
      ctx.fillStyle = S.rgba(SHADOW.chevron, 0.35 + 0.45 * lit);
      for (let i = 0; i < 4; i++) {
        const x = rx * 0.5 - i * rx * 0.36;
        const w = ry * (0.55 - i * 0.1);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x - 7 * s, -w);
        ctx.lineTo(x - 11 * s, -w * 0.85);
        ctx.lineTo(x - 5 * s, 0);
        ctx.lineTo(x - 11 * s, w * 0.85);
        ctx.lineTo(x - 7 * s, w);
        ctx.closePath();
        ctx.fill();
      }
      // The oily sheen: a long highlight along the back, and a fainter
      // rainbow-dark band beside it. Only where light falls on it.
      if (lit > 0.02) {
        ctx.strokeStyle = S.rgba(SHADOW.sheen, 0.7 * lit);
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 3, ry - 3, 0, Math.PI * 1.05, Math.PI * 1.72);
        ctx.stroke();
        ctx.strokeStyle = S.rgba(S.mixHex(P.moss, P.plum, 0.5), 0.35 * lit);
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 8, ry - 8, 0, Math.PI * 1.1, Math.PI * 1.6);
        ctx.stroke();
      }
      // Fine hairs round the edge.
      ctx.strokeStyle = S.rgba(SHADOW.deep, 0.8);
      ctx.lineWidth = 0.8;
      for (let a = 0; a < Math.PI * 2; a += 0.28) {
        const ex = Math.cos(a) * rx;
        const ey = Math.sin(a) * ry;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex * 1.12, ey * 1.12);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Cephalothorax, pedipalps and fangs.
    ctx.save();
    ctx.translate(ceph.x, ceph.y);
    ctx.rotate(r.heading);
    const cx = 19 * s;
    const cy = 15 * s;
    if (override) {
      ctx.fillStyle = override;
    } else {
      const g = ctx.createRadialGradient(cx * 0.2, -cy * 0.4, 1, 0, 0, cx * 1.1);
      g.addColorStop(0, S.shadeHex(SHADOW.body, 0.12 * lit));
      g.addColorStop(1, SHADOW.deep);
      ctx.fillStyle = g;
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, cx, cy, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!override) {
      const palp = Math.sin((r.breath || 0) * 7) * 0.25;
      ctx.strokeStyle = SHADOW.body;
      ctx.lineCap = 'round';
      ctx.lineWidth = 3 * s;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx * 0.7, side * cy * 0.45);
        ctx.quadraticCurveTo(cx * 1.25, side * cy * (0.75 + palp * side), cx * 1.45, side * cy * (0.35 + palp));
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      ctx.fillStyle = SHADOW.deep;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx * 0.98, side * cy * 0.22, 5 * s, 3.4 * s, side * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (lit > 0.02) {
        ctx.strokeStyle = S.rgba(SHADOW.sheen, 0.6 * lit);
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, cx - 2, cy - 2, 0, Math.PI * 1.1, Math.PI * 1.7);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // The two eyes, after the lighting pass: small dim red points with a
  // one-pixel warm halo, the same in darkness as in light, so the player can
  // always see where it is looking from.
  function drawShadowEyes(ctx, spider) {
    const r = spider.rig;
    const s = r.scale;
    const ceph = r.cephCenter();
    const f = r.forward();
    const nx = -f.y;
    const ny = f.x;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const side of [-1, 1]) {
      const ex = ceph.x + f.x * 12 * s + nx * side * 5 * s;
      const ey = ceph.y + f.y * 12 * s + ny * side * 5 * s;
      ctx.fillStyle = S.rgba(SHADOW.halo, 0.32);
      ctx.beginPath();
      ctx.arc(ex, ey, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = S.rgba(SHADOW.eye, 0.9);
      ctx.beginPath();
      ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  class ShadowSpider {
    constructor({ x = 960, y = 935, area, seed = 1, speed = 120, opts = {} }) {
      this.kind = 'shadow';
      this.points = 200;
      this.health = 3;
      this.maxHealth = 3;
      this.seed = seed;
      this.area = area || { x0: 80, x1: 1840, y0: 600, y1: 935 };
      this.rng = S.createRng(seed);
      this.baseSpeed = speed;
      this.alive = true;
      this.done = false;
      this.state = 'stalking';
      this.opacity = 0.08;
      this.wasLit = false;
      this.freezeTimer = 0;
      this.vy = 0;

      const spawnX = opts.x ?? x;
      const spawnY = opts.y ?? y;

      this.rig = new S.SpiderRig({
        x: spawnX,
        y: spawnY,
        heading: 0,
        scale: 1.05,
        seed,
      });
      this.rig.mode = 'walk';
      if (opts.opacity != null) this.opacity = opts.opacity;
    }

    get x() {
      return this.rig.x;
    }
    set x(val) {
      this.rig.x = val;
    }
    get y() {
      return this.rig.y;
    }
    set y(val) {
      this.rig.y = val;
    }

    update(dt, world) {
      const r = this.rig;

      if (this.state === 'dying') {
        this.vy += 1600 * dt;
        r.y += this.vy * dt;
        r.heading += 3 * dt;
        r.curl = Math.min(1, (r.curl || 0) + dt * 3);
        r.vx = r.vy = 0;
        const floor = world.floorAt ? world.floorAt(r.x, r.y - 30) : 935;
        if (floor !== null && r.y >= floor - 10) {
          world.splat(r.x, floor - 10, 0.8);
          this.done = true;
        }
        r.update(dt, world.time);
        return;
      }

      // Sample brightness at position
      const brightness = world.light ? world.light.brightnessAt(r.x, r.y) : 0;
      const isLit = brightness > 0.08;

      // Opacity follows light: <= 0.08 in darkness, full in any light
      this.opacity = isLit ? Math.min(1.0, 0.35 + brightness * 0.7) : 0.08;

      // When transitioning into light: freeze for 0.5 s
      if (isLit && !this.wasLit) {
        this.freezeTimer = 0.5;
      }
      this.wasLit = isLit;

      if (this.freezeTimer > 0) {
        this.freezeTimer -= dt;
        r.vx = 0;
        r.vy = 0;
      } else if (isLit) {
        // Flees toward the nearest dark area (away from hero and bulb pool at x: 700-1220)
        let fleeTarget = r.x < 960 ? this.area.x0 + 40 : this.area.x1 - 40;
        if (world.hero) {
          fleeTarget = world.hero.x > r.x ? this.area.x0 + 40 : this.area.x1 - 40;
        }
        const dir = Math.sign(fleeTarget - r.x) || 1;
        const speed = this.baseSpeed * 1.1;
        r.heading = dir > 0 ? 0 : Math.PI;
        r.vx = dir * speed;
        r.vy = 0;
        r.x += r.vx * dt;
        r.x = S.clamp(r.x, this.area.x0, this.area.x1);
      } else {
        // In darkness: moves fast (speed x 1.4) and stalks toward the hero
        const heroX = world.hero ? world.hero.x : r.x;
        const heroY = world.hero ? world.hero.y : r.y;
        const dx = heroX - r.x;
        const dy = (heroY - 20) - r.y;
        const dist = Math.hypot(dx, dy);
        const speed = this.baseSpeed * 1.4;

        if (dist > 20) {
          const angle = Math.atan2(dy, dx);
          r.heading = angle;
          r.vx = Math.cos(angle) * speed;
          r.vy = Math.sin(angle) * speed * 0.35;
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.x = S.clamp(r.x, this.area.x0, this.area.x1);
          r.y = S.clamp(r.y, this.area.y0, this.area.y1);
        } else {
          r.vx = 0;
          r.vy = 0;
        }
      }

      r.update(dt, world.time);
    }

    hitTest(x, y) {
      if (!this.alive) return false;
      const c = this.rig.hitCenter();
      return Math.hypot(x - c.x, y - c.y) < (this.rig.hitRadius() + 6);
    }

    // Always vulnerable to hits, lit or not. 3 HP.
    hit(world, how) {
      this.health--;
      if (this.health <= 0) {
        return this.kill(world, how);
      }
      this.rig.flash = 1;
      return false;
    }

    kill(world, how) {
      if (!this.alive) return;
      this.alive = false;
      this.state = 'dying';
      this.vy = -200;
      this.rig.flash = 1;
      this.rig.mode = 'hang';
      return { bonus: 0 };
    }

    // Legs and body follow the light: almost nothing in the dark, solid in
    // a beam. No wall shadow; it is one.
    draw(ctx, time) {
      ctx.save();
      ctx.globalAlpha = S.clamp(this.opacity, 0.06, 1);
      this.rig.drawLegs(ctx);
      drawShadowSpiderBody(ctx, this);
      ctx.restore();
      if (this.rig.flash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = this.rig.flash;
        drawShadowSpiderBody(ctx, this, '#ffffff');
        ctx.restore();
      }
      void time;
    }

    // Called by the runtime's glow pass instead of the usual eye glint.
    drawGlow(ctx) {
      if (!this.alive) return;
      drawShadowEyes(ctx, this);
    }
  }

  S.registerSpiderType('shadow', {
    quota: true,
    layer: () => 'room',

    spawn({ world, rng, seed, opts }) {
      const L = world.layout;
      const shadow = new ShadowSpider({
        x: opts.x ?? rng.range(600, 1500),
        y: opts.y ?? (L.GROUND || 935),
        area: L.wallArea || { x0: 80, x1: 1840, y0: 500, y1: 935 },
        seed,
        speed: S.lerp(120, 160, world.stats.kills / Math.max(1, world.rules.quota)),
        opts,
      });
      return shadow;
    },

    threat(spider, world, head) {
      if (!spider.alive) return null;
      const c = spider.rig.hitCenter();
      if (world.hero && Math.hypot(c.x - world.hero.x, c.y - (world.hero.y - 45)) < 52) {
        world.hurtHero(12);
      }
      return c;
    },
  });

  S.spiders = S.spiders || {};
  S.spiders.ShadowSpider = ShadowSpider;
})();
