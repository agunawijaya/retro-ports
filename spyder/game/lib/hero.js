/*
 * Spyder — the hero (The Exterminator).
 *
 * Chibi proportions, about 1 : 3 head to body, so the face reads at a
 * glance even when the hero is small on screen. The face does real work:
 * players should be able to tell how the hero feels about a spider before
 * they see the spider.
 *
 * Coordinates: (x, y) is the point between the boots, on the ground.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;

  const PHYS = {
    gravity: 2700,
    runSpeed: 430,
    accel: 3200,
    friction: 2600,
    jumpSpeed: 1060,
    coyoteTime: 0.09, // grace period after walking off a ledge
    jumpBuffer: 0.12, // jump pressed slightly early still counts
    dropThrough: 0.28,
  };

  const BODY = {
    headY: -134,
    headR: 33,
    shoulderY: -90,
    hipY: -50,
  };

  // The hero is drawn in "body units" and scaled up as a whole. Changing
  // this one number resizes the hero everywhere, hit boxes included.
  const SCALE = 1.25;

  // Outfit palettes for the three Free Play helpers (prompt 23, A1).
  // Every tone is mixed from S.palette so surfaces stay muted and dusty,
  // sitting beside the Exterminator's orange jumpsuit as one cast.
  const KID_HOODIE = S.mixHex(S.mixHex(P.sky, P.moss, 0.5), P.goo, 0.14);
  const KID_JEANS = S.mixHex(S.mixHex(P.gear, P.soot, 0.22), P.moon, 0.24);
  const KID_SNEAKER = S.mixHex(P.spiderEye, P.rust, 0.56);
  const HEIR_CARDIGAN = S.mixHex(S.mixHex(P.amber, P.goo, 0.34), P.oak, 0.36);
  const HEIR_OVERALL = S.mixHex(P.linen, P.bone, 0.34);
  const HEIR_GLOVE = S.mixHex(P.dawn, P.amber, 0.44);
  const HUNTER_COAT = S.mixHex(P.soot, P.umber, 0.54);
  const HUNTER_SCARF = S.mixHex(P.spiderEye, P.rust, 0.5);

  const LOOK_COLORS = {
    kid: {
      hoodie: KID_HOODIE,
      hoodieLight: S.mixHex(KID_HOODIE, P.bone, 0.28),
      hoodieShade: S.mixHex(KID_HOODIE, P.umber, 0.42),
      hoodieDeep: S.mixHex(KID_HOODIE, P.soot, 0.54),
      jeans: KID_JEANS,
      jeansBack: S.mixHex(KID_JEANS, P.umber, 0.36),
      cuff: S.mixHex(P.linen, P.moon, 0.44),
      sneaker: KID_SNEAKER,
      sneakerBack: S.mixHex(KID_SNEAKER, P.umber, 0.36),
      hair: S.mixHex(P.umber, P.walnut, 0.55),
      hairLight: S.mixHex(P.oak, P.walnut, 0.46),
      pack: S.mixHex(P.moss, P.oak, 0.48),
      packShade: S.mixHex(P.moss, P.umber, 0.48),
      packFlap: S.mixHex(P.rust, P.walnut, 0.32),
      torch: S.mixHex(P.amber, P.dawn, 0.45),
      torchShade: S.mixHex(P.amber, P.oak, 0.34),
      freckle: S.mixHex(P.rust, P.skinShade, 0.48),
      blaster: S.mixHex(P.gear, KID_HOODIE, 0.62),
    },
    heir: {
      // Warm chestnut hair, mustard cardigan, cream overalls — never Agatha's
      // blue-black, grey hair or brooch.
      cardigan: HEIR_CARDIGAN,
      cardiganLight: S.mixHex(HEIR_CARDIGAN, P.bone, 0.26),
      cardiganShade: S.mixHex(HEIR_CARDIGAN, P.walnut, 0.42),
      cardiganDeep: S.mixHex(HEIR_CARDIGAN, P.umber, 0.54),
      overall: HEIR_OVERALL,
      overallShade: S.mixHex(P.linen, P.taupe, 0.32),
      overallBack: S.mixHex(P.linen, P.oak, 0.46),
      boot: S.mixHex(P.walnut, P.rust, 0.36),
      bootBack: S.mixHex(P.umber, P.walnut, 0.44),
      glove: HEIR_GLOVE,
      gloveShade: S.mixHex(P.amber, P.oak, 0.34),
      gloveLight: S.mixHex(P.bone, P.dawn, 0.42),
      hair: S.mixHex(P.walnut, P.rust, 0.44),
      hairLight: S.mixHex(P.oak, P.amber, 0.32),
      hairDeep: S.mixHex(P.umber, P.walnut, 0.5),
      wicker: S.mixHex(P.oak, P.linen, 0.46),
      wickerShade: S.mixHex(P.walnut, P.oak, 0.46),
      leather: S.mixHex(P.rust, P.walnut, 0.42),
      frames: S.mixHex(P.walnut, P.brass, 0.42),
      pencil: S.mixHex(P.amber, P.oak, 0.34),
      eraser: S.mixHex(P.rust, P.skin, 0.42),
      blaster: S.mixHex(P.gear, HEIR_CARDIGAN, 0.54),
    },
    hunter: {
      coat: HUNTER_COAT,
      coatLight: S.mixHex(P.umber, P.taupe, 0.52),
      coatShade: P.soot,
      trouser: S.mixHex(P.umber, P.gear, 0.36),
      trouserBack: S.mixHex(P.soot, P.umber, 0.42),
      boot: S.mixHex(P.umber, P.soot, 0.48),
      bootBack: P.soot,
      scarf: HUNTER_SCARF,
      scarfLight: S.mixHex(P.spiderEye, P.dawn, 0.32),
      scarfShade: S.mixHex(P.rust, P.plum, 0.46),
      cap: S.mixHex(P.umber, P.taupe, 0.34),
      capLight: S.mixHex(P.taupe, P.linen, 0.2),
      capShade: P.soot,
      hair: S.mixHex(P.umber, P.walnut, 0.4),
      bag: S.mixHex(P.moss, P.taupe, 0.52),
      bagShade: S.mixHex(P.umber, P.moss, 0.52),
      leather: S.mixHex(P.walnut, P.soot, 0.38),
      emfBox: S.mixHex(P.gear, P.umber, 0.35),
      emfBulbOff: S.mixHex(P.moss, P.goo, 0.55),
      emfBulbOn: S.mixHex(P.goo, P.bone, 0.78),
      blaster: S.mixHex(P.soot, P.gear, 0.56),
    },
  };

  // Palette-mixed finishes for the Workshop weapon skins (prompt 24, A1).
  // Every tone is derived from S.palette; Factory returns null in finishTint()
  // so story mode stays pixel-identical to the reference.
  const ENAMEL_TEAL = S.mixHex(S.mixHex(P.sky, P.moss, 0.44), P.gear, 0.2);
  const FINISH_PALETTES = {
    'brass-walnut': {
      id: 'brass-walnut',
      bodyTop: S.mixHex(P.brass, P.dawn, 0.42),
      bodyMid: P.brass,
      bodyLow: S.mixHex(P.brass, P.walnut, 0.52),
      nozzleTop: S.mixHex(P.brass, P.dawn, 0.28),
      nozzleLow: S.mixHex(P.walnut, P.umber, 0.48),
      grip: P.walnut,
      gripLight: P.oak,
      gripGrain: S.mixHex(P.umber, P.soot, 0.45),
      band: S.mixHex(P.brass, P.dawn, 0.3),
      bandEdge: P.walnut,
      trim: S.mixHex(P.dawn, P.bone, 0.45),
      bore: P.soot,
    },
    'enamel-teal': {
      id: 'enamel-teal',
      bodyTop: S.mixHex(ENAMEL_TEAL, P.bone, 0.36),
      bodyMid: ENAMEL_TEAL,
      bodyLow: S.mixHex(ENAMEL_TEAL, P.soot, 0.52),
      nozzleTop: S.mixHex(ENAMEL_TEAL, P.sky, 0.28),
      nozzleLow: S.mixHex(ENAMEL_TEAL, P.soot, 0.58),
      grip: S.mixHex(P.linen, P.bone, 0.45),
      gripLight: P.bone,
      gripGrain: S.mixHex(P.taupe, P.linen, 0.35),
      band: P.bone,
      bandEdge: S.mixHex(P.oak, P.walnut, 0.4),
      trim: P.bone,
      bore: S.mixHex(P.gear, P.soot, 0.65),
    },
    'night-black': {
      id: 'night-black',
      bodyTop: S.mixHex(P.umber, P.gear, 0.34),
      bodyMid: S.mixHex(P.soot, P.umber, 0.38),
      bodyLow: P.soot,
      nozzleTop: S.mixHex(P.umber, P.soot, 0.42),
      nozzleLow: P.soot,
      grip: P.soot,
      gripLight: S.mixHex(P.umber, P.gear, 0.25),
      gripGrain: P.soot,
      band: S.mixHex(P.gear, P.linen, 0.34),
      bandEdge: P.soot,
      trim: S.mixHex(P.bone, P.moon, 0.28),
      bore: P.soot,
    },
  };

  // Six Workshop outfits for the three Free Play characters (prompt 24, A1).
  // Pre-mixed once at load time so draw() never allocates per frame.
  const RAIN_YELLOW = S.mixHex(P.amber, P.oak, 0.18);
  const SCOUT_GREEN = S.mixHex(P.moss, P.goo, 0.24);
  const SUNDAY_NAVY = S.mixHex(S.mixHex(P.gear, P.moon, 0.34), P.soot, 0.24);
  const TRENCH_GREY = S.mixHex(P.taupe, P.linen, 0.24);
  const PRO_PURPLE = S.mixHex(P.plum, P.spiderSheen, 0.68);

  const OUTFIT_COLORS = {
    kid: {
      'rain-day': Object.assign({}, LOOK_COLORS.kid, {
        hoodie: RAIN_YELLOW,
        hoodieLight: S.mixHex(P.amber, P.dawn, 0.48),
        hoodieShade: S.mixHex(P.amber, P.walnut, 0.38),
        hoodieDeep: S.mixHex(P.oak, P.umber, 0.46),
        jeans: S.mixHex(P.gear, P.soot, 0.34),
        jeansBack: S.mixHex(P.gear, P.soot, 0.58),
        cuff: null,
        welly: S.mixHex(P.amber, P.dawn, 0.22),
        wellyBack: S.mixHex(P.amber, P.oak, 0.38),
        wellyRim: P.bone,
        pack: S.mixHex(P.gear, P.moon, 0.32),
        packShade: S.mixHex(P.gear, P.umber, 0.48),
        packFlap: S.mixHex(P.walnut, P.gear, 0.35),
        torch: S.mixHex(P.gear, P.moon, 0.44),
        torchShade: S.mixHex(P.gear, P.umber, 0.45),
      }),
      scout: Object.assign({}, LOOK_COLORS.kid, {
        hoodie: SCOUT_GREEN,
        hoodieLight: S.mixHex(SCOUT_GREEN, P.linen, 0.3),
        hoodieShade: S.mixHex(SCOUT_GREEN, P.umber, 0.44),
        hoodieDeep: S.mixHex(P.moss, P.soot, 0.56),
        jeans: S.mixHex(P.linen, P.oak, 0.44),
        jeansBack: S.mixHex(P.oak, P.walnut, 0.36),
        cuff: null,
        sneaker: S.mixHex(P.walnut, P.rust, 0.32),
        sneakerBack: S.mixHex(P.umber, P.walnut, 0.44),
        neckerchief: S.mixHex(P.rust, P.amber, 0.34),
        neckerchiefShade: S.mixHex(P.rust, P.walnut, 0.45),
        sash: S.mixHex(P.linen, P.oak, 0.24),
        pack: S.mixHex(P.oak, P.linen, 0.35),
        packShade: S.mixHex(P.walnut, P.oak, 0.4),
        packFlap: P.walnut,
      }),
    },
    heir: {
      garden: Object.assign({}, LOOK_COLORS.heir, {
        // Cream rolled shirt + moss-green gardening apron + woven straw hat.
        cardigan: P.linen,
        cardiganLight: P.bone,
        cardiganShade: S.mixHex(P.linen, P.taupe, 0.32),
        cardiganDeep: S.mixHex(P.taupe, P.walnut, 0.4),
        apron: P.moss,
        apronLight: S.mixHex(P.moss, P.linen, 0.26),
        apronShade: S.mixHex(P.moss, P.umber, 0.44),
        apronDeep: S.mixHex(P.moss, P.soot, 0.54),
        overall: S.mixHex(P.taupe, P.oak, 0.35),
        overallShade: S.mixHex(P.taupe, P.walnut, 0.32),
        overallBack: S.mixHex(P.walnut, P.umber, 0.34),
        glove: S.mixHex(P.moss, P.linen, 0.36),
        gloveShade: S.mixHex(P.moss, P.walnut, 0.42),
        gloveLight: S.mixHex(P.linen, P.bone, 0.42),
        straw: S.mixHex(P.linen, P.amber, 0.32),
        strawLight: S.mixHex(P.bone, P.dawn, 0.44),
        strawShade: S.mixHex(P.oak, P.walnut, 0.32),
      }),
      sunday: Object.assign({}, LOOK_COLORS.heir, {
        // Warm dusty navy cardigan + luminous glass-bead necklace over warm
        // cream blouse; keeps warm chestnut hair and glasses (never Agatha).
        cardigan: SUNDAY_NAVY,
        cardiganLight: S.mixHex(SUNDAY_NAVY, P.moon, 0.34),
        cardiganShade: S.mixHex(SUNDAY_NAVY, P.soot, 0.4),
        cardiganDeep: S.mixHex(P.gear, P.soot, 0.62),
        overall: P.bone,
        overallShade: S.mixHex(P.linen, P.bone, 0.38),
        overallBack: S.mixHex(P.linen, P.taupe, 0.4),
        glove: P.bone,
        gloveShade: S.mixHex(P.linen, P.taupe, 0.35),
        gloveLight: P.bone,
        bead: S.mixHex(P.sky, P.bone, 0.62),
        beadWarm: S.mixHex(P.dawn, P.bone, 0.68),
      }),
    },
    hunter: {
      'night-shift': Object.assign({}, LOOK_COLORS.hunter, {
        coat: TRENCH_GREY,
        coatLight: S.mixHex(P.linen, P.bone, 0.32),
        coatShade: S.mixHex(P.taupe, P.umber, 0.42),
        trouser: S.mixHex(P.gear, P.umber, 0.36),
        trouserBack: S.mixHex(P.gear, P.soot, 0.5),
        scarf: S.mixHex(P.moon, P.gear, 0.46),
        scarfLight: S.mixHex(P.moon, P.linen, 0.36),
        scarfShade: S.mixHex(P.gear, P.soot, 0.42),
        cap: S.mixHex(P.taupe, P.linen, 0.2),
        capLight: S.mixHex(P.linen, P.bone, 0.24),
        capShade: S.mixHex(P.taupe, P.umber, 0.46),
        bag: S.mixHex(P.taupe, P.oak, 0.42),
        bagShade: S.mixHex(P.walnut, P.umber, 0.48),
      }),
      'paranormal-pro': Object.assign({}, LOOK_COLORS.hunter, {
        coat: PRO_PURPLE,
        coatLight: S.mixHex(P.spiderSheen, P.linen, 0.3),
        coatShade: S.mixHex(P.plum, P.soot, 0.5),
        trouser: S.mixHex(P.plum, P.soot, 0.42),
        trouserBack: P.soot,
        scarf: S.mixHex(P.amber, P.rust, 0.32),
        scarfLight: S.mixHex(P.dawn, P.amber, 0.46),
        scarfShade: S.mixHex(P.rust, P.walnut, 0.45),
        cap: S.mixHex(P.plum, P.spiderSheen, 0.42),
        capLight: S.mixHex(P.spiderSheen, P.linen, 0.26),
        capShade: S.mixHex(P.plum, P.soot, 0.54),
        emfBox: S.mixHex(P.plum, P.gear, 0.45),
      }),
    },
  };

  // The Curious Kid is 0.9 of the hero, the Ghost Hunter 1.05 (A1). A
  // module-level table so draw() never allocates a fresh object per frame.
  const CHARACTER_SCALES = { exterminator: 1.0, kid: 0.9, heir: 1.0, hunter: 1.05 };

  class Hero {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onGround = true;
      this.groundY = y;
      this.coyote = 0;
      this.buffer = 0;
      this.ignorePlatform = null;
      this.ignoreTimer = 0;

      this.aim = -Math.PI / 2; // straight up, in world space
      this.heroModel = 'vacuum'; // which held model draw() reaches for (prompts/12-weapons.md, L1)
      this.character = 'exterminator'; // who is being played (Free Play picks the others)
      this.passive = null; // the active Free Play passive (null in story mode)
      this.speedMult = 1; // the Curious Kid's +15% run speed
      this.runPhase = 0;
      this.squash = 0; // + squash, - stretch
      this.recoil = 0;
      this.time = 0;

      this.expression = 'neutral';
      this.expressionTimer = 0;
      this.blink = 0;
      this.nextBlink = 2.5;
      this.look = { x: 0, y: -1 };

      this.nerve = 100; // health, shown on the gauge
      this.invulnerable = 0;
      this.hurtShake = 0;
    }

    // ── Feelings ────────────────────────────────────────────────────────

    // Short-lived expressions win over the mood for their duration.
    feel(expression, duration = 0.6) {
      const priority = { hurt: 4, relieved: 4, disgusted: 3, surprised: 2, determined: 1, neutral: 0 };
      if (this.expressionTimer > 0 && priority[expression] < priority[this.expression]) return;
      this.expression = expression;
      this.expressionTimer = duration;
    }

    lookAt(x, y) {
      const dx = x - this.x;
      const dy = y - (this.y + BODY.headY);
      const d = Math.hypot(dx, dy) || 1;
      this.look.x = S.damp(this.look.x, dx / d, 8, 1 / 60);
      this.look.y = S.damp(this.look.y, dy / d, 8, 1 / 60);
    }

    // ── Movement ────────────────────────────────────────────────────────

    update(dt, input, room) {
      this.time += dt;
      this.expressionTimer = Math.max(0, this.expressionTimer - dt);
      if (this.expressionTimer === 0) this.expression = 'neutral';
      this.invulnerable = Math.max(0, this.invulnerable - dt);
      this.hurtShake = Math.max(0, this.hurtShake - dt * 3);
      this.recoil = Math.max(0, this.recoil - dt * 9);
      this.squash = S.damp(this.squash, 0, 10, dt);

      // Blinking keeps the face alive even when nothing happens.
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) {
        this.blink = 0.13;
        this.nextBlink = 1.8 + Math.random() * 3.5;
      }
      this.blink = Math.max(0, this.blink - dt);

      // Horizontal: accelerate toward the wanted speed, brake hard otherwise.
      const runSpeed = PHYS.runSpeed * (this.speedMult || 1);
      const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (want !== 0) {
        this.vx += want * PHYS.accel * dt;
        this.vx = S.clamp(this.vx, -runSpeed, runSpeed);
        this.facing = want;
      } else {
        const brake = Math.min(Math.abs(this.vx), PHYS.friction * dt);
        this.vx -= Math.sign(this.vx) * brake;
      }

      // Facing follows the aim when the hero is standing and shooting.
      if (want === 0 && Math.abs(Math.cos(this.aim)) > 0.25) {
        this.facing = Math.cos(this.aim) > 0 ? 1 : -1;
      }

      // Jumping, with coyote time and an input buffer so it feels fair.
      this.coyote = this.onGround ? PHYS.coyoteTime : Math.max(0, this.coyote - dt);
      this.buffer = input.jumpPressed ? PHYS.jumpBuffer : Math.max(0, this.buffer - dt);

      if (input.downPressed && this.onGround && this.standingOn && this.standingOn.oneWay) {
        this.ignorePlatform = this.standingOn;
        this.ignoreTimer = PHYS.dropThrough;
        this.onGround = false;
        this.y += 2;
      }
      this.ignoreTimer = Math.max(0, this.ignoreTimer - dt);
      if (this.ignoreTimer === 0) this.ignorePlatform = null;

      if (this.buffer > 0 && this.coyote > 0) {
        this.vy = -PHYS.jumpSpeed;
        this.onGround = false;
        this.coyote = 0;
        this.buffer = 0;
        this.squash = -0.18; // stretch on take-off
        this.justJumped = true;
      }
      // Releasing jump early cuts the arc: short hops are possible.
      if (!input.jumpHeld && this.vy < -300) this.vy = S.lerp(this.vy, -300, 0.25);

      this.vy += PHYS.gravity * dt;
      const prevY = this.y;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.x = S.clamp(this.x, room.bounds.left, room.bounds.right);

      // Land on whatever surface we fell through this frame.
      const wasOnGround = this.onGround;
      this.onGround = false;
      this.standingOn = null;
      if (this.vy >= 0) {
        for (const p of room.platforms) {
          if (p === this.ignorePlatform) continue;
          if (this.x < p.x0 || this.x > p.x1) continue;
          if (prevY <= p.y + 1 && this.y >= p.y) {
            this.y = p.y;
            this.vy = 0;
            this.onGround = true;
            this.standingOn = p;
            break;
          }
        }
      }
      if (this.onGround) this.lastGroundY = this.y;
      if (this.onGround && !wasOnGround) {
        this.squash = 0.22; // squash on landing
        this.justLanded = true;
      }

      // Run cycle phase advances with actual speed, so feet never skate.
      const speed = Math.abs(this.vx);
      if (this.onGround && speed > 20) this.runPhase += speed * dt * 0.034;
    }

    hurt(amount) {
      if (this.invulnerable > 0) return false;
      this.nerve = Math.max(0, this.nerve - amount);
      this.invulnerable = 1.1;
      this.hurtShake = 1;
      this.feel('hurt', 0.7);
      return true;
    }

    // How much the hero is aiming upward: 0 level … 1 straight up.
    upness() {
      return S.clamp(-Math.sin(this.aim), 0, 1);
    }

    // ── Character (prompt 23, L2) ──────────────────────────────────────
    // Story mode always passes the Exterminator with no passive, so the
    // hero there is exactly the hero of every earlier prompt. A Free Play
    // run calls applyCharacter(id, passive) before the room starts.

    applyCharacter(characterId, passive, outfit) {
      this.character = characterId || 'exterminator';
      this.outfit = outfit || null;
      this.passive = passive || null;
      this.speedMult = passive && passive.speed ? passive.speed : 1;
    }

    // The Curious Kid is 0.9 of the hero, the Ghost Hunter 1.05 (A1).
    characterScale() {
      return CHARACTER_SCALES[this.character] || 1.0;
    }

    // The blaster pivots at the front shoulder. When aiming up, the hero
    // holds it out to the front so it never covers the face.
    pivotLocal() {
      const up = this.upness();
      return { x: 14 + 28 * up * up, y: BODY.shoulderY + this.bob() };
    }

    shoulder() {
      const p = this.pivotLocal();
      return { x: this.x + this.facing * p.x * SCALE, y: this.y + p.y * SCALE };
    }

    // Where darts leave the blaster.
    muzzle() {
      const sh = this.shoulder();
      const reach = (80 - this.recoil * 8) * SCALE;
      return { x: sh.x + Math.cos(this.aim) * reach, y: sh.y + Math.sin(this.aim) * reach };
    }

    headLamp() {
      if (this.character === 'kid') {
        const localAim = this.facing === 1 ? this.aim : Math.PI - this.aim;
        const pose = this.kidTorchPose(this.bob(), localAim);
        const s = SCALE * this.characterScale();
        return {
          x: this.x + this.facing * (pose.x + Math.cos(pose.angle) * 24) * s,
          y: this.y + (pose.y + Math.sin(pose.angle) * 24) * s,
        };
      }
      return { x: this.x + this.facing * 14 * SCALE, y: this.y + (BODY.headY - 34 + this.bob()) * SCALE };
    }

    // World coordinates of the Ghost Hunter's top-mounted EMF indicator bulb
    // (used by the glow pass when ticking; story mode never calls this).
    emfBulbPos() {
      const localAim = this.facing === 1 ? this.aim : Math.PI - this.aim;
      const pose = this.hunterEmfPose(this.bob(), localAim);
      const s = SCALE * this.characterScale();
      return {
        x: this.x + this.facing * (pose.x + 6) * s,
        y: this.y + (pose.y - 21) * s,
      };
    }

    // Where the Kid steadies her lanyard torch: below the chin so it never
    // covers the face, angled along the aim so the beam leaves the lens.
    kidTorchPose(bob, localAim) {
      const up = this.upness();
      return {
        x: 24 + 6 * up,
        y: -74 + bob + 8 * up,
        angle: localAim,
      };
    }

    // Where the Ghost Hunter holds her home-made EMF box: tucked out clear of
    // the blaster barrel and front sleeve so the top green bulb & dial read cleanly.
    hunterEmfPose(bob, localAim) {
      const level = Math.cos(localAim) > 0.72 && Math.sin(localAim) > -0.45;
      return {
        x: level ? 32 : 36,
        y: (level ? -46 : -59) + bob,
      };
    }

    headCenter() {
      return { x: this.x, y: this.y + (BODY.headY + this.bob()) * SCALE };
    }

    bob() {
      if (!this.onGround) return 0;
      const running = Math.min(1, Math.abs(this.vx) / PHYS.runSpeed);
      const breathe = Math.sin(this.time * 2.4) * 1.5 * (1 - running);
      return -Math.abs(Math.sin(this.runPhase)) * 6 * running + breathe;
    }

    // ── Drawing ─────────────────────────────────────────────────────────

    draw(ctx) {
      // Flicker while invulnerable, the classic "I just got hit" read.
      if (this.invulnerable > 0 && Math.floor(this.invulnerable * 14) % 2 === 0) return;

      const shake = this.hurtShake * Math.sin(this.time * 70) * 4;
      const bob = this.bob();
      const sq = this.squash;

      // Contact shadow (stays on the ground while jumping, shrinking with height).
      const height = Math.max(0, this.groundRef() - this.y);
      const k = S.clamp(1 - height / 300, 0.3, 1);
      S.paint.softShadow(ctx, this.x, this.groundRef() + 2, 50 * SCALE * k, 11 * SCALE * k, 0.55 * k);

      ctx.save();
      ctx.translate(this.x + shake, this.y);
      const lookScale = this.characterScale();
      ctx.scale(SCALE * lookScale * (1 + sq * 0.6), SCALE * lookScale * (1 - sq));

      // Everything below is drawn facing right; mirror for left.
      ctx.scale(this.facing, 1);
      const localAim = this.facing === 1 ? this.aim : Math.PI - this.aim;

      if (this.character === 'exterminator') {
        // The Exterminator, exactly as every earlier prompt drew him.
        this.drawCanister(ctx, bob);
        this.drawHose(ctx, bob, localAim);
        this.drawLegs(ctx);
        this.drawTorso(ctx, bob);
        this.drawBackArm(ctx, bob, localAim);

        // Aiming steeply up, the blaster passes beside the head: draw it first
        // so the face stays on top. Otherwise the blaster is in front.
        if (this.upness() > 0.75) {
          this.drawHeldWeapon(ctx, localAim);
          this.drawHead(ctx, bob);
        } else {
          this.drawHead(ctx, bob);
          this.drawHeldWeapon(ctx, localAim);
        }
      } else {
        // The other three (Free Play only): blockout looks on the same rig.
        this.drawLook(ctx, bob, localAim);
      }
      ctx.restore();
    }

    groundRef() {
      return this.onGround ? this.y : this.lastGroundY || this.y;
    }

    drawLegs(ctx) {
      const running = this.onGround ? Math.min(1, Math.abs(this.vx) / PHYS.runSpeed) : 0;
      const airborne = !this.onGround;
      for (const side of [-1, 1]) {
        const phase = this.runPhase + (side === 1 ? 0 : Math.PI);
        let footX = side * 9 + Math.cos(phase) * 18 * running;
        let footY = -Math.max(0, Math.sin(phase)) * 14 * running;
        if (airborne) {
          // Tuck the legs mid-jump.
          footX = side * 10 + (side === 1 ? 6 : -4);
          footY = side === 1 ? -14 : -6;
        }
        const hipX = side * 9;
        const hipY = BODY.hipY + this.bob();
        const back = side === -1;

        // Leg
        ctx.strokeStyle = back ? P.jumpsuitShade : S.shade(P.jumpsuit, -0.12);
        ctx.lineWidth = 15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.quadraticCurveTo(hipX + (footX - hipX) * 0.5 + 4, (hipY + footY) / 2, footX, footY - 10);
        ctx.stroke();

        // Boot: chunky, slightly upturned toe.
        ctx.fillStyle = back ? S.shade(P.gear, -0.35) : P.gear;
        ctx.beginPath();
        ctx.moveTo(footX - 10, footY - 14);
        ctx.lineTo(footX + 8, footY - 14);
        ctx.quadraticCurveTo(footX + 20, footY - 10, footX + 19, footY - 2);
        ctx.lineTo(footX - 11, footY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = S.shade(P.gear, -0.5);
        ctx.fillRect(footX - 11, footY - 3, 30, 3);
      }
    }

    drawCanister(ctx, bob) {
      // Vacuum canister on the back, with a pressure gauge and brass bands.
      const x = -30;
      const y = -112 + bob;
      ctx.fillStyle = S.shade(P.gear, -0.15);
      ctx.beginPath();
      ctx.roundRect(x - 14, y, 28, 62, 12);
      ctx.fill();
      ctx.fillStyle = S.shade(P.gear, 0.18);
      ctx.fillRect(x - 10, y + 6, 5, 50);
      ctx.fillStyle = P.brass;
      ctx.fillRect(x - 14, y + 14, 28, 4);
      ctx.fillRect(x - 14, y + 44, 28, 4);
      ctx.fillStyle = S.shade(P.brass, -0.3);
      ctx.beginPath();
      ctx.arc(x, y - 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTorso(ctx, bob) {
      const top = -112 + bob;
      const bottom = BODY.hipY + 6 + bob;
      const breathe = 1 + Math.sin(this.time * 2.4) * 0.015;

      ctx.save();
      ctx.translate(0, bottom);
      ctx.scale(1, breathe);
      ctx.translate(0, -bottom);

      const g = ctx.createLinearGradient(-26, 0, 26, 0);
      g.addColorStop(0, P.jumpsuitShade);
      g.addColorStop(0.45, P.jumpsuit);
      g.addColorStop(1, S.shade(P.jumpsuit, 0.12));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-20, top + 8);
      ctx.quadraticCurveTo(0, top - 2, 20, top + 8);
      ctx.quadraticCurveTo(30, (top + bottom) / 2, 24, bottom);
      ctx.quadraticCurveTo(0, bottom + 8, -24, bottom);
      ctx.quadraticCurveTo(-30, (top + bottom) / 2, -20, top + 8);
      ctx.fill();

      // Zipper, chest pocket, utility belt.
      ctx.strokeStyle = S.rgba(P.soot, 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, top + 6);
      ctx.lineTo(6, bottom - 6);
      ctx.stroke();
      ctx.fillStyle = S.shade(P.jumpsuit, -0.18);
      ctx.fillRect(9, top + 16, 11, 10);
      ctx.fillStyle = P.gear;
      ctx.fillRect(-25, bottom - 16, 50, 8);
      ctx.fillStyle = P.brass;
      ctx.fillRect(-3, bottom - 17, 8, 10);
      // Canister strap
      ctx.strokeStyle = S.shade(P.gear, -0.2);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-14, top + 4);
      ctx.lineTo(12, bottom - 16);
      ctx.stroke();
      ctx.restore();
    }

    drawHead(ctx, bob) {
      const hy = BODY.headY + bob;
      const r = BODY.headR;

      // Tilt the head back a little when looking up the barrel.
      ctx.save();
      ctx.translate(0, hy + r);
      ctx.rotate(-0.16 * this.upness());
      ctx.translate(0, -(hy + r));

      // Hood, slightly bigger than the head, with a soft inner shadow.
      const hood = ctx.createRadialGradient(-8, hy - 14, 4, 0, hy, r + 10);
      hood.addColorStop(0, S.shade(P.jumpsuit, 0.15));
      hood.addColorStop(0.7, P.jumpsuit);
      hood.addColorStop(1, P.jumpsuitShade);
      ctx.fillStyle = hood;
      ctx.beginPath();
      ctx.ellipse(-2, hy - 2, r + 9, r + 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Face
      const face = ctx.createRadialGradient(6, hy - 6, 3, 2, hy + 2, r);
      face.addColorStop(0, S.shade(P.skin, 0.08));
      face.addColorStop(1, P.skinShade);
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.ellipse(4, hy + 4, r - 4, r - 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Blush
      ctx.fillStyle = 'rgba(232, 120, 100, 0.28)';
      ctx.beginPath();
      ctx.ellipse(-6, hy + 14, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(24, hy + 14, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      this.drawFace(ctx, hy);

      // Goggles pushed up on the hood, head lamp mounted on the strap.
      ctx.fillStyle = P.gear;
      ctx.fillRect(-r - 4, hy - 26, r * 2 + 6, 8);
      for (const gx of [-4, 20]) {
        ctx.fillStyle = S.shade(P.gear, -0.3);
        ctx.beginPath();
        ctx.arc(gx, hy - 24, 10, 0, Math.PI * 2);
        ctx.fill();
        const lens = ctx.createLinearGradient(gx - 8, hy - 32, gx + 8, hy - 16);
        lens.addColorStop(0, '#9FC4D8');
        lens.addColorStop(1, '#2E4A5C');
        ctx.fillStyle = lens;
        ctx.beginPath();
        ctx.arc(gx, hy - 24, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(gx - 3, hy - 27, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lamp housing
      ctx.fillStyle = P.brass;
      ctx.beginPath();
      ctx.roundRect(8, hy - 40, 14, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#FFF4D6';
      ctx.beginPath();
      ctx.arc(20, hy - 35, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Hood drawstrings
      ctx.strokeStyle = S.shade(P.linen, -0.1);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, hy + r - 2);
      ctx.lineTo(-16, hy + r + 14);
      ctx.moveTo(2, hy + r);
      ctx.lineTo(3, hy + r + 16);
      ctx.stroke();
      ctx.restore();
    }

    drawFace(ctx, hy) {
      const e = this.expression;
      const lookX = S.clamp(this.look.x * (this.facing === 1 ? 1 : -1), -1, 1) * 3;
      const lookY = S.clamp(this.look.y, -1, 1) * 3;
      const eyes = [
        { x: -4, y: hy + 2 },
        { x: 20, y: hy + 2 },
      ];

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Eyes
      for (const [i, eye] of eyes.entries()) {
        const blinking = this.blink > 0 && e !== 'relieved' && e !== 'hurt';
        if (e === 'relieved') {
          // Happy closed eyes: ^ ^
          ctx.strokeStyle = P.soot;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(eye.x - 6, eye.y + 2);
          ctx.quadraticCurveTo(eye.x, eye.y - 6, eye.x + 6, eye.y + 2);
          ctx.stroke();
        } else if (e === 'hurt') {
          // > <
          ctx.strokeStyle = P.soot;
          ctx.lineWidth = 3;
          const dir = i === 0 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(eye.x - 5 * dir, eye.y - 5);
          ctx.lineTo(eye.x + 4 * dir, eye.y);
          ctx.lineTo(eye.x - 5 * dir, eye.y + 5);
          ctx.stroke();
        } else if (blinking || (e === 'disgusted' && i === 0)) {
          ctx.strokeStyle = P.soot;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(eye.x - 6, eye.y);
          ctx.lineTo(eye.x + 6, eye.y);
          ctx.stroke();
        } else {
          const big = e === 'surprised' ? 1.25 : 1;
          ctx.fillStyle = '#FFFDF7';
          ctx.beginPath();
          ctx.ellipse(eye.x, eye.y, 7 * big, 8.5 * big, 0, 0, Math.PI * 2);
          ctx.fill();
          const pupil = e === 'surprised' ? 3.2 : 5;
          ctx.fillStyle = '#2A1C14';
          ctx.beginPath();
          ctx.ellipse(eye.x + lookX, eye.y + lookY, pupil, pupil * 1.15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(eye.x + lookX - 1.5, eye.y + lookY - 2.5, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Brows tell most of the story.
      ctx.strokeStyle = S.shade(P.skinShade, -0.45);
      ctx.lineWidth = 3;
      const browY = hy - 11;
      const browShapes = {
        neutral: [[-10, browY, 2, browY - 1], [14, browY - 1, 26, browY]],
        determined: [[-10, browY - 3, 2, browY + 2], [14, browY + 2, 26, browY - 3]],
        surprised: [[-10, browY - 5, 2, browY - 7], [14, browY - 7, 26, browY - 5]],
        disgusted: [[-10, browY + 1, 2, browY + 3], [14, browY - 4, 26, browY - 1]],
        hurt: [[-10, browY + 2, 2, browY - 2], [14, browY - 2, 26, browY + 2]],
        relieved: [[-10, browY - 3, 2, browY - 4], [14, browY - 4, 26, browY - 3]],
      };
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of browShapes[e] || browShapes.neutral) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Mouth
      const mx = 9;
      const my = hy + 19;
      ctx.strokeStyle = '#5A2E22';
      ctx.fillStyle = '#5A2E22';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      switch (e) {
        case 'surprised':
          ctx.ellipse(mx, my + 1, 4, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'hurt':
          ctx.ellipse(mx, my + 1, 6, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'determined':
          ctx.moveTo(mx - 6, my + 1);
          ctx.lineTo(mx + 5, my - 1);
          ctx.stroke();
          break;
        case 'disgusted':
          ctx.moveTo(mx - 7, my);
          ctx.lineTo(mx - 3, my - 3);
          ctx.lineTo(mx + 1, my);
          ctx.lineTo(mx + 5, my - 3);
          ctx.lineTo(mx + 8, my);
          ctx.stroke();
          break;
        case 'relieved':
          ctx.moveTo(mx - 8, my - 2);
          ctx.quadraticCurveTo(mx, my + 9, mx + 8, my - 2);
          ctx.closePath();
          ctx.fill();
          break;
        default:
          ctx.moveTo(mx - 5, my);
          ctx.quadraticCurveTo(mx, my + 4, mx + 5, my);
          ctx.stroke();
      }
    }

    // Hose from the bottom of the canister, round the hip, to the blaster.
    drawHose(ctx, bob, aim) {
      const p = this.pivotLocal();
      const tail = { x: p.x - Math.cos(aim) * 8, y: p.y - Math.sin(aim) * 8 };
      ctx.strokeStyle = S.shade(P.gear, -0.3);
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30, -52 + bob);
      ctx.bezierCurveTo(-30, -24 + bob, 18, -30 + bob, tail.x, tail.y);
      ctx.stroke();
      // Ribbing on the hose
      ctx.strokeStyle = S.rgba(P.linen, 0.22);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    drawBackArm(ctx, bob, aim) {
      const p = this.pivotLocal();
      const kick = this.recoil * 8;
      const hx = p.x + Math.cos(aim) * (16 - kick);
      const hy = p.y + Math.sin(aim) * (16 - kick) + 4;
      ctx.strokeStyle = P.jumpsuitShade;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, BODY.shoulderY - 4 + bob);
      ctx.quadraticCurveTo((hx - 8) / 2, hy + 18, hx, hy);
      ctx.stroke();
      this.drawGlove(ctx, hx, hy);
    }

    drawHeldWeapon(ctx, aim) {
      switch (this.heroModel) {
        case 'cutter':
          this.drawWebCutter(ctx, aim);
          break;
        case 'foam':
          this.drawFoamSprayer(ctx, aim);
          break;
        case 'flamethrower':
          this.drawFlamethrower(ctx, aim);
          break;
        default:
          this.drawBlaster(ctx, aim);
          break;
      }
    }

    // Weapon finish palette for the held weapon, or null for Factory (prompt 24, A1).
    // Read straight from progress so finishes apply in story and Free Play alike,
    // while Factory leaves the original Exterminator drawing byte-for-byte intact.
    finishTint() {
      const weaponId = { vacuum: 'vacuum', cutter: 'web-cutter', foam: 'foam-spray' }[this.heroModel] || 'vacuum';
      const finish = (S.progress && S.progress.finishOf) ? S.progress.finishOf(weaponId) : 'factory';
      return FINISH_PALETTES[finish] || null;
    }

    // Painted re-tint + one signature detail per finish on the Vacuum Blaster
    // (already inside the blaster's translated & rotated local frame).
    drawFinishedBlasterBody(ctx, tint) {
      const id = tint.id;

      // Brass & Walnut: sculpted walnut wood grip tucked clearly below the breech.
      if (id === 'brass-walnut') {
        const grip = ctx.createLinearGradient(-15, 2, -1, 26);
        grip.addColorStop(0, tint.gripLight);
        grip.addColorStop(0.55, tint.grip);
        grip.addColorStop(1, tint.gripGrain);
        ctx.fillStyle = grip;
        ctx.beginPath();
        ctx.moveTo(-13, 6);
        ctx.lineTo(-1, 6);
        ctx.quadraticCurveTo(-3, 17, -7, 26);
        ctx.quadraticCurveTo(-15, 26, -17, 19);
        ctx.quadraticCurveTo(-16, 12, -13, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = S.rgba(P.soot, 0.5);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        // Subtle dark walnut wood grain curves on the grip.
        ctx.strokeStyle = S.rgba(tint.gripGrain, 0.7);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-11, 10);
        ctx.quadraticCurveTo(-10, 17, -12, 23);
        ctx.moveTo(-7, 9);
        ctx.quadraticCurveTo(-7, 16, -9, 23);
        ctx.stroke();
      }

      // Main cylindrical barrel with finish-specific gradient.
      const body = ctx.createLinearGradient(0, -11, 0, 11);
      body.addColorStop(0, tint.bodyTop);
      body.addColorStop(id === 'night-black' ? 0.42 : 0.48, tint.bodyMid);
      body.addColorStop(1, tint.bodyLow);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(-14, -10, 56, 20, 6);
      ctx.fill();

      // Rear walnut stock sleeve on Brass & Walnut.
      if (id === 'brass-walnut') {
        const stock = ctx.createLinearGradient(0, -10, 0, 10);
        stock.addColorStop(0, tint.gripLight);
        stock.addColorStop(0.5, tint.grip);
        stock.addColorStop(1, tint.gripGrain);
        ctx.fillStyle = stock;
        ctx.beginPath();
        ctx.roundRect(-14, -10, 14, 20, [6, 0, 0, 6]);
        ctx.fill();
        ctx.strokeStyle = S.rgba(tint.gripGrain, 0.55);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-12, -4);
        ctx.lineTo(-2, -5);
        ctx.moveTo(-12, 3);
        ctx.lineTo(-2, 4);
        ctx.stroke();
      }

      // Flared muzzle cone.
      const nozzle = ctx.createLinearGradient(0, -14, 0, 14);
      nozzle.addColorStop(0, tint.nozzleTop);
      nozzle.addColorStop(0.5, tint.bodyMid);
      nozzle.addColorStop(1, tint.nozzleLow);
      ctx.fillStyle = nozzle;
      ctx.beginPath();
      ctx.moveTo(40, -9);
      ctx.lineTo(60, -14);
      ctx.lineTo(60, 14);
      ctx.lineTo(40, 9);
      ctx.closePath();
      ctx.fill();

      // Finish-specific surface character (gloss streak, brass gleam, or bright steel edges).
      if (id === 'enamel-teal') {
        // Glossy vitreous enamel highlight streak + cream pinstripe along muzzle.
        ctx.fillStyle = S.rgba(P.bone, 0.46);
        ctx.beginPath();
        ctx.roundRect(-10, -8.4, 46, 3.2, 1.6);
        ctx.fill();
        ctx.fillStyle = S.rgba(P.bone, 0.25);
        ctx.beginPath();
        ctx.moveTo(42, -7.8);
        ctx.lineTo(57, -11.8);
        ctx.lineTo(57, -9.2);
        ctx.lineTo(42, -5.6);
        ctx.closePath();
        ctx.fill();
        // Cream trim ring along the outer muzzle lip.
        ctx.strokeStyle = tint.trim;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(58.5, -13.5);
        ctx.lineTo(58.5, 13.5);
        ctx.stroke();
      } else if (id === 'brass-walnut') {
        // Warm burnished brass specular streak + riveted brass collars.
        ctx.fillStyle = S.rgba(P.dawn, 0.42);
        ctx.fillRect(2, -8, 34, 2.6);
      } else if (id === 'night-black') {
        // Crisp machined steel edges catching moonlight along the matte black casing.
        ctx.strokeStyle = S.rgba(tint.trim, 0.85);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-10, -9.5);
        ctx.lineTo(40, -9.5);
        ctx.lineTo(59, -13.5);
        ctx.stroke();
        ctx.strokeStyle = S.rgba(tint.trim, 0.45);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-10, 9.5);
        ctx.lineTo(40, 9.5);
        ctx.lineTo(59, 13.5);
        ctx.stroke();
      }

      // Dark inner bore.
      ctx.fillStyle = tint.bore;
      ctx.beginPath();
      ctx.ellipse(60, 0, 3, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      if (id === 'night-black') {
        ctx.strokeStyle = S.rgba(tint.trim, 0.78);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Clamping bands with finish-specific edge & rivet detail.
      const bandW = id === 'brass-walnut' ? 5.5 : 4.2;
      for (const bx of [-2, 34]) {
        ctx.fillStyle = tint.band;
        ctx.fillRect(bx, -10.5, bandW, 21);
        ctx.fillStyle = S.rgba(tint.trim, 0.55);
        ctx.fillRect(bx, -10.5, bandW, 3.5);
        ctx.strokeStyle = S.rgba(tint.bandEdge, 0.65);
        ctx.lineWidth = 0.9;
        ctx.strokeRect(bx, -10.5, bandW, 21);
        if (id === 'brass-walnut' || id === 'night-black') {
          ctx.fillStyle = id === 'brass-walnut' ? tint.bandEdge : tint.trim;
          ctx.beginPath();
          ctx.arc(bx + bandW * 0.5, -5.5, 1.1, 0, Math.PI * 2);
          ctx.arc(bx + bandW * 0.5, 5.5, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Pressure window with finish-matched bezel + glowing amber charge bar.
      const charge = this.charge === undefined ? 1 : this.charge;
      ctx.fillStyle = S.rgba(P.soot, 0.52);
      ctx.beginPath();
      ctx.roundRect(7, -6, 24, 8, 3.5);
      ctx.fill();
      if (id === 'enamel-teal' || id === 'night-black') {
        ctx.strokeStyle = S.rgba(tint.trim, 0.75);
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.fillStyle = S.rgba(P.amber, 0.35 + charge * 0.6);
      ctx.beginPath();
      ctx.roundRect(8, -5, 20 * charge + 2, 6, 3);
      ctx.fill();
    }

    // ── Held models other than the Vacuum ───────────────────────────────
    // All are drawn in the blaster's frame: origin a little out from the
    // shoulder along the aim, x along the barrel (−14 … ~62), y across it.
    // They stay as slim as the blaster where they pass the head, so the
    // face is never covered (ART-DIRECTION §8).

    heldFrame(ctx, aim, kick) {
      const p = this.pivotLocal();
      ctx.translate(p.x + Math.cos(aim) * (18 - kick), p.y + Math.sin(aim) * (18 - kick));
      ctx.rotate(aim);
    }

    frontArm(ctx, aim, reach, kick) {
      const p = this.pivotLocal();
      const hx = p.x + Math.cos(aim) * (reach - kick);
      const hy = p.y + Math.sin(aim) * (reach - kick) + 5;
      ctx.strokeStyle = P.jumpsuit;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(10, BODY.shoulderY + this.bob());
      ctx.quadraticCurveTo((hx + 10) / 2 + 6, hy + 20, hx, hy);
      ctx.stroke();
      this.drawGlove(ctx, hx, hy);
    }

    // The Web-Cutter: a brass-and-steel launcher, a round drum on top
    // holding the blades, a short barrel with a notched muzzle.
    drawWebCutter(ctx, aim) {
      const kick = this.recoil * 7;
      const tint = this.finishTint();
      ctx.save();
      this.heldFrame(ctx, aim, kick);
      if (tint && tint.id === 'brass-walnut') {
        ctx.fillStyle = tint.grip;
        ctx.beginPath();
        ctx.roundRect(-14, 6, 10, 12, 3);
        ctx.fill();
      }
      const steel = ctx.createLinearGradient(0, -9, 0, 10);
      steel.addColorStop(0, tint ? tint.bodyTop : S.shade(P.gear, 0.45));
      steel.addColorStop(0.5, tint ? tint.bodyMid : S.shade(P.gear, 0.1));
      steel.addColorStop(1, tint ? tint.bodyLow : S.shade(P.gear, -0.45));
      ctx.fillStyle = steel;
      ctx.beginPath();
      ctx.roundRect(-14, -8, 50, 17, 5);
      ctx.fill();
      if (tint && tint.id === 'brass-walnut') {
        ctx.fillStyle = tint.grip;
        ctx.beginPath();
        ctx.roundRect(-14, -8, 12, 17, [5, 0, 0, 5]);
        ctx.fill();
      } else if (tint && tint.id === 'enamel-teal') {
        ctx.fillStyle = S.rgba(P.bone, 0.42);
        ctx.fillRect(-10, -6.8, 42, 2.5);
      } else if (tint && tint.id === 'night-black') {
        ctx.strokeStyle = S.rgba(tint.trim, 0.82);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-10, -7.5);
        ctx.lineTo(35, -7.5);
        ctx.stroke();
      }
      // Barrel and the notched muzzle.
      ctx.fillStyle = tint ? tint.nozzleLow : S.shade(P.gear, -0.1);
      ctx.fillRect(34, -6, 22, 12);
      if (tint && tint.id === 'night-black') {
        ctx.strokeStyle = S.rgba(tint.trim, 0.78);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(35, -5.5);
        ctx.lineTo(56, -5.5);
        ctx.stroke();
      }
      ctx.fillStyle = tint ? tint.bore : S.shade(P.gear, -0.5);
      for (const ny of [-6, -1, 4]) ctx.fillRect(54, ny, 4, 3);
      ctx.fillStyle = tint ? tint.band : P.brass;
      ctx.fillRect(32, -7, 3, 14);
      ctx.fillRect(-4, -8, 3, 17);
      // The drum: a brass disc on top with the blade tips showing round it.
      const spin = (this.time * 2 + this.recoil * 3) % (Math.PI * 2);
      const drum = ctx.createRadialGradient(10, -15, 1, 12, -12, 13);
      drum.addColorStop(0, tint ? tint.trim : S.shade(P.brass, 0.45));
      drum.addColorStop(1, tint ? tint.band : S.shade(P.brass, -0.35));
      ctx.fillStyle = drum;
      ctx.beginPath();
      ctx.arc(12, -12, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tint && tint.id === 'night-black' ? tint.trim : S.shade(P.gear, 0.5);
      for (let k = 0; k < 4; k++) {
        const a = spin + (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(12 + Math.cos(a) * 9, -12 + Math.sin(a) * 9);
        ctx.lineTo(12 + Math.cos(a + 0.35) * 14, -12 + Math.sin(a + 0.35) * 14);
        ctx.lineTo(12 + Math.cos(a + 0.6) * 9, -12 + Math.sin(a + 0.6) * 9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = S.shade(P.gear, -0.5);
      ctx.beginPath();
      ctx.arc(12, -12, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.frontArm(ctx, aim, 40, kick);
    }

    // The Foam Spray: a fat cream canister along the forearm with a hand
    // pump, a flexible hose looping forward to a wide flat nozzle. The
    // canister's window shows the tank.
    drawFoamSprayer(ctx, aim) {
      const kick = this.recoil * 4;
      const foam = S.weapons.get('foam-spray');
      const tank = foam && foam.tank !== undefined ? S.clamp(foam.tank, 0, 1) : 1;
      const tint = this.finishTint();
      ctx.save();
      this.heldFrame(ctx, aim, kick);
      const cream = ctx.createLinearGradient(0, -12, 0, 12);
      cream.addColorStop(0, tint ? tint.bodyTop : S.shade(P.bone, 0.1));
      cream.addColorStop(0.5, tint ? tint.bodyMid : P.linen);
      cream.addColorStop(1, tint ? tint.bodyLow : S.shade(P.linen, -0.4));
      ctx.fillStyle = cream;
      ctx.beginPath();
      ctx.roundRect(-14, -11, 40, 22, 10);
      ctx.fill();
      if (tint && tint.id === 'enamel-teal') {
        ctx.fillStyle = S.rgba(P.bone, 0.45);
        ctx.fillRect(-8, -9, 28, 2.8);
        ctx.fillStyle = tint.band;
        ctx.fillRect(-9, -11, 3, 22);
        ctx.fillRect(19, -11, 3, 22);
      } else if (tint && tint.id === 'brass-walnut') {
        ctx.fillStyle = tint.grip;
        ctx.beginPath();
        ctx.roundRect(-14, -10, 10, 20, [9, 0, 0, 9]);
        ctx.fill();
        ctx.fillStyle = tint.band;
        ctx.fillRect(-5, -11, 3.5, 22);
        ctx.fillRect(19, -11, 3.5, 22);
      } else if (tint && tint.id === 'night-black') {
        ctx.strokeStyle = S.rgba(tint.trim, 0.8);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-13.5, -10.5, 39, 21, 9.5);
        ctx.stroke();
      }
      // The level window, and the foam in it.
      ctx.fillStyle = S.shade(P.gear, -0.3);
      ctx.beginPath();
      ctx.roundRect(-4, -4, 22, 8, 3);
      ctx.fill();
      ctx.fillStyle = S.rgba(P.bone, 0.95);
      ctx.beginPath();
      ctx.roundRect(-3, -3, 20 * tank + 0.5, 6, 2.5);
      ctx.fill();
      // Pump handle on top.
      const pump = Math.sin(this.time * 18) * (this.recoil > 0.05 ? 2 : 0);
      ctx.fillStyle = tint ? tint.band : S.shade(P.gear, 0.1);
      ctx.fillRect(4, -18 + pump, 3, 8);
      ctx.fillStyle = tint && tint.id === 'brass-walnut' ? tint.grip : (tint ? tint.trim : S.shade(P.gear, 0.1));
      ctx.fillRect(-2, -20 + pump, 15, 4);
      // Hose to a wide flat nozzle.
      ctx.strokeStyle = S.shade(P.gear, -0.2);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(24, 4);
      ctx.bezierCurveTo(34, 18, 44, 14, 48, 2);
      ctx.stroke();
      ctx.fillStyle = tint ? tint.nozzleTop : S.shade(P.gear, 0.15);
      ctx.beginPath();
      ctx.moveTo(46, -4);
      ctx.lineTo(62, -10);
      ctx.lineTo(62, 10);
      ctx.lineTo(46, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = tint ? tint.trim : S.rgba(P.bone, 0.7);
      ctx.fillRect(61, -9, 2, 18);
      ctx.restore();
      this.frontArm(ctx, aim, 46, kick);
    }

    // The Flamethrower: a dented copper tank with a pilot flame at the
    // nozzle (lit live in the light map) and faint wavy heat strokes.
    drawFlamethrower(ctx, aim) {
      const kick = this.recoil * 3;
      ctx.save();
      this.heldFrame(ctx, aim, kick);
      const copper = ctx.createLinearGradient(0, -12, 0, 12);
      copper.addColorStop(0, S.shade(P.rust, 0.55));
      copper.addColorStop(0.45, S.shade(P.rust, 0.15));
      copper.addColorStop(1, S.shade(P.rust, -0.45));
      ctx.fillStyle = copper;
      ctx.beginPath();
      ctx.roundRect(-14, -11, 38, 22, 9);
      ctx.fill();
      // Dents: two dark dips with a lit lip.
      for (const [dx, dy] of [[0, -4], [14, 3]]) {
        ctx.fillStyle = S.rgba(P.soot, 0.3);
        ctx.beginPath();
        ctx.ellipse(dx, dy, 4, 2.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = S.rgba(P.bone, 0.25);
        ctx.beginPath();
        ctx.ellipse(dx - 1, dy - 2, 3, 1, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = P.brass;
      ctx.fillRect(22, -5, 6, 10);
      ctx.fillStyle = S.shade(P.gear, 0.05);
      ctx.fillRect(28, -4, 28, 8);
      ctx.fillStyle = S.shade(P.gear, -0.4);
      ctx.fillRect(54, -6, 5, 12);
      // The pilot flame: a small blue-cored tongue at the nozzle.
      const flick = 0.8 + Math.sin(this.time * 31) * 0.12 + Math.sin(this.time * 13) * 0.08;
      const fl = ctx.createRadialGradient(62, 0, 0, 62, 0, 9 * flick);
      fl.addColorStop(0, S.rgba(P.bone, 0.95));
      fl.addColorStop(0.35, S.rgba(P.amber, 0.85));
      fl.addColorStop(1, S.rgba(P.ember, 0));
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.ellipse(64, 0, 9 * flick, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Heat shimmer: faint wavy strokes above the tank.
      ctx.strokeStyle = S.rgba(P.bone, 0.18);
      ctx.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        const ox = 2 + k * 10;
        ctx.beginPath();
        for (let s = 0; s <= 6; s++) {
          const yy = -14 - s * 3;
          const xx = ox + Math.sin(this.time * 6 + s * 1.3 + k) * 2;
          if (s === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }
      ctx.restore();
      this.frontArm(ctx, aim, 42, kick);
    }

    drawBlaster(ctx, aim) {
      const p = this.pivotLocal();
      const kick = this.recoil * 8;
      const dirX = Math.cos(aim);
      const dirY = Math.sin(aim);
      const tint = this.finishTint();

      // A chunky tube with a flared nozzle and a glowing pressure window.
      ctx.save();
      ctx.translate(p.x + dirX * (18 - kick), p.y + dirY * (18 - kick));
      ctx.rotate(aim);
      if (tint) {
        this.drawFinishedBlasterBody(ctx, tint);
      } else {
        const body = ctx.createLinearGradient(0, -11, 0, 11);
        body.addColorStop(0, S.shade(P.gear, 0.35));
        body.addColorStop(0.5, P.gear);
        body.addColorStop(1, S.shade(P.gear, -0.4));
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.roundRect(-14, -10, 56, 20, 6);
        ctx.fill();
        ctx.fillStyle = S.shade(P.gear, 0.1);
        ctx.beginPath();
        ctx.moveTo(40, -9);
        ctx.lineTo(60, -14);
        ctx.lineTo(60, 14);
        ctx.lineTo(40, 9);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = S.shade(P.gear, -0.55);
        ctx.beginPath();
        ctx.ellipse(60, 0, 3, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = P.brass;
        ctx.fillRect(-2, -10, 4, 20);
        ctx.fillRect(34, -10, 4, 20);
        const charge = this.charge === undefined ? 1 : this.charge;
        ctx.fillStyle = S.rgba(P.amber, 0.35 + charge * 0.6);
        ctx.beginPath();
        ctx.roundRect(8, -5, 20 * charge + 2, 6, 3);
        ctx.fill();
      }
      ctx.restore();

      // Front arm supports the barrel.
      const hx = p.x + dirX * (42 - kick);
      const hy = p.y + dirY * (42 - kick) + 5;
      ctx.strokeStyle = P.jumpsuit;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(10, BODY.shoulderY + this.bob());
      ctx.quadraticCurveTo((hx + 10) / 2 + 6, hy + 20, hx, hy);
      ctx.stroke();
      this.drawGlove(ctx, hx, hy);
    }

    drawGlove(ctx, x, y) {
      ctx.fillStyle = S.shade(P.gear, 0.05);
      ctx.beginPath();
      ctx.arc(x, y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.arc(x - 2, y - 2.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // ── Painted looks for the three Free Play characters (prompt 23, A1) ──
    // Same skeleton, run cycle, squash/stretch, head tilt and expression
    // system as the Exterminator; only outfit colours, headgear, hair and
    // carried gear change. Story mode never reaches any method below.

    drawLook(ctx, bob, aim) {
      const charId = this.character || 'kid';
      const byOutfit = this.outfit && OUTFIT_COLORS[charId] && OUTFIT_COLORS[charId][this.outfit];
      const c = byOutfit || LOOK_COLORS[charId] || LOOK_COLORS.kid;
      if (charId === 'heir') this.drawLookHeir(ctx, bob, aim, c);
      else if (charId === 'hunter') this.drawLookHunter(ctx, bob, aim, c);
      else this.drawLookKid(ctx, bob, aim, c);
    }

    // Shared run-cycle leg kinematics with depth separation (back leg darker),
    // optional turned-up denim cuffs, wellies, hiking socks, or sneakers/boots.
    drawLookLegs(ctx, bob, opts) {
      const running = this.onGround ? Math.min(1, Math.abs(this.vx) / PHYS.runSpeed) : 0;
      const airborne = !this.onGround;
      for (const side of [-1, 1]) {
        const back = side === -1;
        const phase = this.runPhase + (side === 1 ? 0 : Math.PI);
        let footX = side * 9 + Math.cos(phase) * 18 * running;
        let footY = -Math.max(0, Math.sin(phase)) * 14 * running;
        if (airborne) {
          footX = side * 10 + (side === 1 ? 6 : -4);
          footY = side === 1 ? -14 : -6;
        }
        const hipX = side * 9;
        const hipY = BODY.hipY + bob;
        const ctrlX = hipX + (footX - hipX) * 0.5 + 4;
        const ctrlY = (hipY + footY) / 2;

        // Trouser / jeans leg
        ctx.strokeStyle = back ? opts.legBack : opts.legFront;
        ctx.lineWidth = 15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, footX, footY - 10);
        ctx.stroke();

        // Subtle lit front-edge sheen on the forward leg.
        if (!back) {
          ctx.strokeStyle = S.rgba(P.bone, 0.12);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(hipX + 4, hipY + 4);
          ctx.quadraticCurveTo(ctrlX + 4, ctrlY, footX + 4, footY - 14);
          ctx.stroke();
        }

        // Turned-up cuff (Curious Kid's cuffed jeans).
        if (opts.cuffColor) {
          const cuffFill = back ? S.shadeHex(opts.cuffColor, -0.18) : opts.cuffColor;
          ctx.fillStyle = cuffFill;
          ctx.beginPath();
          ctx.roundRect(footX - 8.5, footY - 19, 17, 6.5, 2.5);
          ctx.fill();
          ctx.strokeStyle = S.rgba(P.soot, 0.32);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(footX - 8, footY - 18.5);
          ctx.lineTo(footX + 8, footY - 18.5);
          ctx.stroke();
          ctx.strokeStyle = S.rgba(P.amber, 0.35);
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(footX - 6.5, footY - 15.5);
          ctx.lineTo(footX + 6.5, footY - 15.5);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Turned-down wool hiking socks above scout boots.
        if (opts.hikingSock) {
          ctx.fillStyle = back ? S.mixHex(P.bone, P.taupe, 0.25) : P.bone;
          ctx.beginPath();
          ctx.roundRect(footX - 8.5, footY - 21, 17, 8, 2.5);
          ctx.fill();
          ctx.fillStyle = back ? S.shadeHex(P.rust, -0.2) : P.rust;
          ctx.fillRect(footX - 8, footY - 18, 16, 2);
        }

        // Tall rubber wellington boots (Rain Day outfit).
        if (opts.wellies) {
          const shaftCol = back ? opts.shoeBack : opts.shoeFront;
          ctx.fillStyle = shaftCol;
          ctx.beginPath();
          ctx.roundRect(footX - 9.5, footY - 30, 19, 22, [4, 4, 2, 2]);
          ctx.fill();
          // Pale cream rubber top rim around the welly opening.
          ctx.fillStyle = back ? S.mixHex(P.bone, P.taupe, 0.3) : P.bone;
          ctx.beginPath();
          ctx.roundRect(footX - 10, footY - 31.5, 20, 4.2, 2);
          ctx.fill();
          // Rounded welly foot & upturned rain toe.
          ctx.fillStyle = shaftCol;
          ctx.beginPath();
          ctx.moveTo(footX - 9.5, footY - 13);
          ctx.lineTo(footX + 8.5, footY - 13);
          ctx.quadraticCurveTo(footX + 20.5, footY - 9.5, footX + 19.5, footY - 2);
          ctx.lineTo(footX - 10.5, footY);
          ctx.closePath();
          ctx.fill();
          // Glossy wet-rubber highlight down the front shin & toe.
          if (!back) {
            ctx.fillStyle = S.rgba(P.bone, 0.36);
            ctx.beginPath();
            ctx.roundRect(footX + 3, footY - 26, 3.2, 13, 1.5);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(footX + 10, footY - 8.5, 4.8, 2.1, 0.22, 0, Math.PI * 2);
            ctx.fill();
          }
          // Chunky dark rubber rain sole with heel notch.
          ctx.fillStyle = P.umber;
          ctx.fillRect(footX - 10.5, footY - 3.5, 30, 3.5);
          ctx.fillStyle = P.soot;
          ctx.fillRect(footX - 10.5, footY - 1.4, 30, 1.4);
          continue;
        }

        // Footwear: either canvas sneakers with white rubber toes or boots.
        const shoeColor = back ? opts.shoeBack : opts.shoeFront;
        ctx.fillStyle = shoeColor;
        ctx.beginPath();
        ctx.moveTo(footX - 10, footY - 14);
        ctx.lineTo(footX + 8, footY - 14);
        ctx.quadraticCurveTo(footX + 20, footY - 10, footX + 19, footY - 2);
        ctx.lineTo(footX - 11, footY);
        ctx.closePath();
        ctx.fill();

        if (opts.sneakerToe) {
          // Rounded white rubber toe cap, white foxing sole and lace ticks.
          const toe = back ? S.mixHex(P.bone, P.taupe, 0.28) : P.bone;
          ctx.fillStyle = toe;
          ctx.beginPath();
          ctx.moveTo(footX + 9, footY - 13);
          ctx.quadraticCurveTo(footX + 20, footY - 10, footX + 19, footY - 2);
          ctx.lineTo(footX + 7, footY - 2);
          ctx.quadraticCurveTo(footX + 6, footY - 8, footX + 9, footY - 13);
          ctx.closePath();
          ctx.fill();
          // White foxing band along the sole with dark pinstripe.
          ctx.fillStyle = toe;
          ctx.fillRect(footX - 11, footY - 4, 30, 3.2);
          ctx.fillStyle = S.rgba(P.soot, 0.5);
          ctx.fillRect(footX - 11, footY - 1.2, 30, 1.5);
          ctx.fillStyle = S.rgba(P.umber, 0.38);
          ctx.fillRect(footX - 11, footY - 4.4, 29, 1);
          // Cream shoelace bars across the instep.
          ctx.strokeStyle = S.rgba(P.bone, back ? 0.5 : 0.85);
          ctx.lineWidth = 1.6;
          for (const [lx, ly] of [[2, -12], [5, -10.5], [7.5, -9]]) {
            ctx.beginPath();
            ctx.moveTo(footX + lx - 2.5, footY + ly);
            ctx.lineTo(footX + lx + 1.5, footY + ly - 1);
            ctx.stroke();
          }
        } else {
          // Boots: subtle toe sheen and dark sole tread.
          if (!back) {
            ctx.fillStyle = S.rgba(P.bone, 0.14);
            ctx.beginPath();
            ctx.ellipse(footX + 9, footY - 9, 5, 2.2, 0.25, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = S.shade(opts.shoeFront, -0.52);
          ctx.fillRect(footX - 11, footY - 3, 30, 3);
        }
      }
    }

    // Painterly torso base with horizontal 3-stop shading and breathing motion.
    drawLookTorsoBase(ctx, bob, shadeColor, baseColor, lightColor) {
      const top = -112 + bob;
      const bottom = BODY.hipY + 6 + bob;
      const g = ctx.createLinearGradient(-26, 0, 26, 0);
      g.addColorStop(0, shadeColor);
      g.addColorStop(0.48, baseColor);
      g.addColorStop(1, lightColor);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-20, top + 8);
      ctx.quadraticCurveTo(0, top - 2, 20, top + 8);
      ctx.quadraticCurveTo(30, (top + bottom) / 2, 24, bottom);
      ctx.quadraticCurveTo(0, bottom + 8, -24, bottom);
      ctx.quadraticCurveTo(-30, (top + bottom) / 2, -20, top + 8);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle ribbed hose linking backpack/harness/gas-mask bag to the blaster.
    drawLookHose(ctx, bob, aim, originX, originY) {
      const p = this.pivotLocal();
      const tailX = p.x - Math.cos(aim) * 8;
      const tailY = p.y - Math.sin(aim) * 8;
      ctx.strokeStyle = S.shade(P.gear, -0.34);
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(originX, originY + bob);
      ctx.bezierCurveTo(originX, originY + 26 + bob, 16, -32 + bob, tailX, tailY);
      ctx.stroke();
      ctx.strokeStyle = S.rgba(P.linen, 0.18);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Shaded bare hand or painted glove matching the Exterminator's hand scale.
    drawLookHand(ctx, x, y, fillColor, shadeColor, sheenAlpha = 0.22) {
      const g = ctx.createRadialGradient(x - 2, y - 2.5, 1, x, y, 8);
      g.addColorStop(0, S.mixHex(fillColor, P.bone, 0.24));
      g.addColorStop(0.6, fillColor);
      g.addColorStop(1, shadeColor || S.shadeHex(fillColor, -0.25));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = S.rgba(P.bone, sheenAlpha);
      ctx.beginPath();
      ctx.arc(x - 2.2, y - 2.4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // The Vacuum Blaster, re-tinted to the helper's outfit palette (or the
    // equipped Workshop weapon finish when non-Factory).
    drawLookBlaster(ctx, aim, bodyColor) {
      const p = this.pivotLocal();
      const kick = this.recoil * 8;
      const dirX = Math.cos(aim);
      const dirY = Math.sin(aim);
      const tint = this.finishTint();

      ctx.save();
      ctx.translate(p.x + dirX * (18 - kick), p.y + dirY * (18 - kick));
      ctx.rotate(aim);

      if (tint) {
        this.drawFinishedBlasterBody(ctx, tint);
        ctx.restore();
        return;
      }

      const body = ctx.createLinearGradient(0, -11, 0, 11);
      body.addColorStop(0, S.mixHex(bodyColor, P.bone, 0.28));
      body.addColorStop(0.45, bodyColor);
      body.addColorStop(1, S.shadeHex(bodyColor, -0.44));
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(-14, -10, 56, 20, 6);
      ctx.fill();

      // Specular metallic highlight streak along the upper barrel.
      ctx.fillStyle = S.rgba(P.bone, 0.16);
      ctx.fillRect(-10, -8, 46, 3);

      // Flared muzzle cone.
      const nozzle = ctx.createLinearGradient(0, -14, 0, 14);
      nozzle.addColorStop(0, S.mixHex(bodyColor, P.bone, 0.22));
      nozzle.addColorStop(0.5, S.shadeHex(bodyColor, 0.08));
      nozzle.addColorStop(1, S.shadeHex(bodyColor, -0.46));
      ctx.fillStyle = nozzle;
      ctx.beginPath();
      ctx.moveTo(40, -9);
      ctx.lineTo(60, -14);
      ctx.lineTo(60, 14);
      ctx.lineTo(40, 9);
      ctx.closePath();
      ctx.fill();

      // Dark inner bore.
      ctx.fillStyle = S.shadeHex(bodyColor, -0.62);
      ctx.beginPath();
      ctx.ellipse(60, 0, 3, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brass clamping bands with top-edge glint.
      ctx.fillStyle = P.brass;
      ctx.fillRect(-2, -10, 4, 20);
      ctx.fillRect(34, -10, 4, 20);
      ctx.fillStyle = S.rgba(P.bone, 0.45);
      ctx.fillRect(-2, -10, 4, 4);
      ctx.fillRect(34, -10, 4, 4);

      // Glowing amber pressure gauge window.
      const charge = this.charge === undefined ? 1 : this.charge;
      ctx.fillStyle = S.rgba(P.soot, 0.5);
      ctx.beginPath();
      ctx.roundRect(7, -6, 24, 8, 3.5);
      ctx.fill();
      ctx.fillStyle = S.rgba(P.amber, 0.35 + charge * 0.6);
      ctx.beginPath();
      ctx.roundRect(8, -5, 20 * charge + 2, 6, 3);
      ctx.fill();
      ctx.restore();
    }

    // Standard sleeve front arm supporting the blaster.
    drawLookFrontArm(ctx, aim, reach, sleeveColor, handColor, handShade, cuffColor) {
      const p = this.pivotLocal();
      const kick = this.recoil * 8;
      const hx = p.x + Math.cos(aim) * (reach - kick);
      const hy = p.y + Math.sin(aim) * (reach - kick) + 5;
      const sx = 10;
      const sy = BODY.shoulderY + this.bob();
      const cx = (hx + sx) / 2 + 6;
      const cy = hy + 20;

      ctx.strokeStyle = sleeveColor;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(cx, cy, hx, hy);
      ctx.stroke();

      if (cuffColor) {
        const w = S.quadPoint(sx, sy, cx, cy, hx, hy, 0.84);
        const angle = Math.atan2(hy - w.y, hx - w.x);
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.rotate(angle);
        ctx.fillStyle = cuffColor;
        ctx.beginPath();
        ctx.roundRect(-3, -7.2, 6, 14.4, 2);
        ctx.fill();
        ctx.restore();
      }
      this.drawLookHand(ctx, hx, hy, handColor, handShade);
    }

    // Shared chibi face base (radial skin shading + soft blush + drawFace).
    drawLookFaceBase(ctx, hy, r) {
      const face = ctx.createRadialGradient(6, hy - 6, 3, 2, hy + 2, r);
      face.addColorStop(0, S.shade(P.skin, 0.08));
      face.addColorStop(1, P.skinShade);
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.ellipse(4, hy + 4, r - 4, r - 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft warm cheek blush, matching the Exterminator.
      ctx.fillStyle = 'rgba(232, 120, 100, 0.28)';
      ctx.beginPath();
      ctx.ellipse(-6, hy + 14, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(24, hy + 14, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ── 1. The Curious Kid (scale 0.9) ──────────────────────────────────
    // Teal hoodie (hood down), cuffed jeans, red sneakers with white toes,
    // short dark bob with a brass hair clip, freckles, chunky yellow torch
    // on a lanyard (replaces head lamp), school backpack with a patch.

    drawLookKid(ctx, bob, aim, c) {
      const breathe = 1 + Math.sin(this.time * 2.4) * 0.015;
      const outfit = this.outfit;
      const isRain = outfit === 'rain-day';
      const isScout = outfit === 'scout';

      // School backpack (or scout rucksack with rolled camp blanket).
      this.drawKidBackpack(ctx, bob, c);
      this.drawLookHose(ctx, bob, aim, -26, -54);

      // Legs & footwear: wellies (Rain Day), scout boots + socks (Scout), or cuffed jeans + sneakers.
      this.drawLookLegs(ctx, bob, {
        legFront: c.jeans,
        legBack: c.jeansBack,
        cuffColor: c.cuff,
        shoeFront: isRain ? c.welly : c.sneaker,
        shoeBack: isRain ? c.wellyBack : c.sneakerBack,
        sneakerToe: !isRain && !isScout,
        wellies: isRain,
        hikingSock: isScout,
      });

      // Torso: yellow oilskin raincoat, green scout uniform with badge sash, or default teal hoodie.
      const bottom = BODY.hipY + 6 + bob;
      ctx.save();
      ctx.translate(0, bottom);
      ctx.scale(1, breathe);
      ctx.translate(0, -bottom);

      if (isRain) {
        // Yellow waterproof raincoat with storm yoke, hem high enough so dark
        // trousers cleanly frame the tall yellow wellies below.
        const coatTop = -112 + bob;
        const coatHem = bottom + 4;
        const coatGrad = ctx.createLinearGradient(-30, 0, 30, 0);
        coatGrad.addColorStop(0, c.hoodieShade);
        coatGrad.addColorStop(0.45, c.hoodie);
        coatGrad.addColorStop(1, c.hoodieLight);
        ctx.fillStyle = coatGrad;
        ctx.beginPath();
        ctx.moveTo(-21, coatTop + 7);
        ctx.quadraticCurveTo(0, coatTop - 2, 21, coatTop + 7);
        ctx.quadraticCurveTo(30, -70 + bob, 31, coatHem);
        ctx.quadraticCurveTo(0, coatHem + 7, -30, coatHem);
        ctx.quadraticCurveTo(-30, -70 + bob, -21, coatTop + 7);
        ctx.closePath();
        ctx.fill();
        // Wet oilskin shoulder sheen & storm cape yoke.
        ctx.fillStyle = S.rgba(P.bone, 0.22);
        ctx.beginPath();
        ctx.moveTo(-18, coatTop + 8);
        ctx.quadraticCurveTo(2, coatTop + 2, 20, coatTop + 9);
        ctx.quadraticCurveTo(23, coatTop + 22, 16, coatTop + 26);
        ctx.quadraticCurveTo(0, coatTop + 29, -18, coatTop + 24);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.hoodieDeep, 0.55);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-21, coatTop + 24);
        ctx.quadraticCurveTo(0, coatTop + 30, 22, coatTop + 24);
        ctx.stroke();
        // Front storm placket & chunky walnut rain toggles.
        ctx.strokeStyle = S.rgba(c.hoodieDeep, 0.55);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(4, coatTop + 10);
        ctx.lineTo(5, coatHem + 3);
        ctx.stroke();
        for (const ty of [-91, -76, -61, -46]) {
          ctx.strokeStyle = P.walnut;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-2, ty + bob);
          ctx.lineTo(10, ty + bob);
          ctx.stroke();
          ctx.fillStyle = P.walnut;
          ctx.beginPath();
          ctx.roundRect(4, ty - 2.6 + bob, 8.5, 5.2, 2.2);
          ctx.fill();
        }
        // Slanted raincoat flap pocket.
        ctx.fillStyle = S.rgba(c.hoodieShade, 0.45);
        ctx.beginPath();
        ctx.roundRect(-22, -62 + bob, 16, 13, 3);
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.hoodieDeep, 0.55);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (isScout) {
        // Green scout uniform shirt with twin pockets, neckerchief & merit-badge sash.
        this.drawLookTorsoBase(ctx, bob, c.hoodieShade, c.hoodie, c.hoodieLight);
        // Leather scout belt & brass buckle.
        ctx.fillStyle = P.walnut;
        ctx.fillRect(-25, bottom - 13, 50, 7.5);
        ctx.fillStyle = P.brass;
        ctx.fillRect(-2, bottom - 14.5, 9, 10.5);
        ctx.fillStyle = P.walnut;
        ctx.fillRect(0.5, bottom - 12, 4, 5.5);
        // Twin buttoned scout breast pockets.
        ctx.fillStyle = S.rgba(c.hoodieShade, 0.48);
        ctx.strokeStyle = S.rgba(c.hoodieDeep, 0.55);
        ctx.lineWidth = 1.2;
        for (const px of [-17, 7]) {
          ctx.beginPath();
          ctx.roundRect(px, -90 + bob, 12, 13, 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = P.brass;
          ctx.beginPath();
          ctx.arc(px + 6, -86 + bob, 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = S.rgba(c.hoodieShade, 0.48);
        }
        // Diagonal cream-khaki merit badge sash across the chest with 4 bold painted badges.
        ctx.strokeStyle = c.sash;
        ctx.lineWidth = 12;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(-16, -106 + bob);
        ctx.lineTo(18, bottom - 11);
        ctx.stroke();
        ctx.strokeStyle = S.rgba(c.hoodieDeep, 0.5);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-21, -103 + bob);
        ctx.lineTo(13, bottom - 9);
        ctx.moveTo(-11, -108 + bob);
        ctx.lineTo(23, bottom - 13);
        ctx.stroke();
        const badges = [
          [-10, -96, P.amber, P.rust],
          [-2, -85, P.moon, P.bone],
          [6, -74, P.rust, P.dawn],
          [13, -63, P.goo, P.brass],
        ];
        for (const [bx, by, col, core] of badges) {
          ctx.fillStyle = col;
          ctx.strokeStyle = P.soot;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(bx, by + bob, 4.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(bx, by + bob, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Knotted warm-rust scout neckerchief & brass woggle at the collar.
        ctx.fillStyle = c.neckerchief;
        ctx.beginPath();
        ctx.moveTo(-15, -106 + bob);
        ctx.quadraticCurveTo(0, -101 + bob, 16, -106 + bob);
        ctx.lineTo(5, -90 + bob);
        ctx.lineTo(-4, -93 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = c.neckerchiefShade;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = P.brass;
        ctx.beginPath();
        ctx.roundRect(-2, -98 + bob, 7.5, 4.5, 1.5);
        ctx.fill();
      } else {
        // Bunched hood down at the nape of the neck (visibly draped behind shoulders).
        const hoodGrad = ctx.createLinearGradient(-38, -112 + bob, 14, -84 + bob);
        hoodGrad.addColorStop(0, c.hoodieShade);
        hoodGrad.addColorStop(0.55, c.hoodie);
        hoodGrad.addColorStop(1, c.hoodieLight);
        ctx.fillStyle = hoodGrad;
        ctx.beginPath();
        ctx.moveTo(-36, -101 + bob);
        ctx.quadraticCurveTo(-40, -84 + bob, -20, -82 + bob);
        ctx.quadraticCurveTo(0, -84 + bob, 18, -94 + bob);
        ctx.quadraticCurveTo(25, -102 + bob, 14, -108 + bob);
        ctx.quadraticCurveTo(-14, -114 + bob, -36, -101 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.hoodieDeep, 0.78);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-31, -96 + bob);
        ctx.quadraticCurveTo(-14, -87 + bob, 8, -96 + bob);
        ctx.stroke();
        ctx.strokeStyle = S.rgba(c.hoodieLight, 0.55);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-34, -99 + bob);
        ctx.quadraticCurveTo(-20, -107 + bob, 2, -106 + bob);
        ctx.stroke();

        this.drawLookTorsoBase(ctx, bob, c.hoodieShade, c.hoodie, c.hoodieLight);

        // Ribbed hoodie waist hem.
        ctx.fillStyle = c.hoodieShade;
        ctx.beginPath();
        ctx.roundRect(-24, bottom - 7, 48, 8, 3);
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.hoodieDeep, 0.45);
        ctx.lineWidth = 1;
        for (let rx = -18; rx <= 18; rx += 6) {
          ctx.beginPath();
          ctx.moveTo(rx, bottom - 6);
          ctx.lineTo(rx, bottom);
          ctx.stroke();
        }

        // Kangaroo front pocket with slanted hand openings.
        ctx.fillStyle = S.rgba(c.hoodieShade, 0.42);
        ctx.beginPath();
        ctx.moveTo(-13, -72 + bob);
        ctx.lineTo(15, -72 + bob);
        ctx.lineTo(19, -56 + bob);
        ctx.lineTo(-16, -56 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.hoodieDeep, 0.55);
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Backpack shoulder strap crossing the chest.
        ctx.strokeStyle = c.packFlap;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -104 + bob);
        ctx.quadraticCurveTo(-4, -82 + bob, 12, bottom - 12);
        ctx.stroke();
        ctx.fillStyle = P.brass;
        ctx.fillRect(-6, -84 + bob, 6, 4);

        // Cream hoodie drawstrings hanging from the down-hood collar.
        ctx.strokeStyle = P.linen;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-2, -102 + bob);
        ctx.quadraticCurveTo(-4, -90 + bob, -3, -82 + bob);
        ctx.moveTo(10, -102 + bob);
        ctx.quadraticCurveTo(12, -90 + bob, 11, -80 + bob);
        ctx.stroke();
        ctx.fillStyle = P.bone;
        ctx.beginPath();
        ctx.arc(-3, -81 + bob, 1.8, 0, Math.PI * 2);
        ctx.arc(11, -79 + bob, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Back arm gripping the chunky torch on its lanyard.
      this.drawKidTorch(ctx, bob, aim, c);

      // Respect the weapon layering rule: blaster & front arm go behind the
      // head when aiming steeply upward so the face is never covered.
      if (this.upness() > 0.75) {
        this.drawLookBlaster(ctx, aim, c.blaster);
        this.drawLookFrontArm(ctx, aim, 42, c.hoodie, P.skin, P.skinShade, c.hoodieShade);
        this.drawLookHeadKid(ctx, bob, c);
      } else {
        this.drawLookHeadKid(ctx, bob, c);
        this.drawLookBlaster(ctx, aim, c.blaster);
        this.drawLookFrontArm(ctx, aim, 42, c.hoodie, P.skin, P.skinShade, c.hoodieShade);
      }
    }

    drawKidBackpack(ctx, bob, c) {
      const x = -43;
      const y = -104 + bob;
      // Scout outfit adds a rolled camp blanket strapped across the top of the rucksack.
      if (this.outfit === 'scout') {
        ctx.fillStyle = P.rust;
        ctx.beginPath();
        ctx.roundRect(x - 2, y - 10, 31, 12, 6);
        ctx.fill();
        ctx.strokeStyle = S.rgba(P.amber, 0.55);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 4, y - 9);
        ctx.lineTo(x + 4, y + 1);
        ctx.moveTo(x + 21, y - 9);
        ctx.lineTo(x + 21, y + 1);
        ctx.stroke();
        ctx.fillStyle = P.walnut;
        ctx.fillRect(x + 8, y - 11, 3.5, 13);
        ctx.fillRect(x + 17, y - 11, 3.5, 13);
      }
      // Top locker carry loop.
      ctx.strokeStyle = c.packFlap;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + 14, y, 5, Math.PI, 0);
      ctx.stroke();

      // Rounded olive-canvas backpack body.
      const g = ctx.createLinearGradient(x, y, x + 28, y + 54);
      g.addColorStop(0, S.mixHex(c.pack, P.bone, 0.16));
      g.addColorStop(0.6, c.pack);
      g.addColorStop(1, c.packShade);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, 28, 52, [10, 10, 8, 8]);
      ctx.fill();

      // Darker worn leather boot at the bottom of the pack.
      ctx.fillStyle = P.walnut;
      ctx.beginPath();
      ctx.roundRect(x, y + 40, 28, 12, [0, 0, 8, 8]);
      ctx.fill();

      // Top canvas/leather flap with brass buckle.
      ctx.fillStyle = c.packFlap;
      ctx.beginPath();
      ctx.roundRect(x - 1, y, 29, 17, [9, 9, 5, 5]);
      ctx.fill();
      ctx.fillStyle = P.walnut;
      ctx.fillRect(x + 7, y + 6, 4, 16);
      ctx.fillStyle = P.brass;
      ctx.fillRect(x + 6, y + 15, 6, 5);

      // Sewn-on embroidered school patch (cream diamond + red border + brass star).
      const px = x + 13;
      const py = y + 31;
      ctx.fillStyle = P.bone;
      ctx.strokeStyle = c.sneaker;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py - 8.5);
      ctx.lineTo(px + 8.5, py);
      ctx.lineTo(px, py + 8.5);
      ctx.lineTo(px - 8.5, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.brass;
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    drawKidTorch(ctx, bob, aim, c) {
      const pose = this.kidTorchPose(bob, aim);
      const backX = pose.x - Math.cos(pose.angle) * 9;
      const backY = pose.y - Math.sin(pose.angle) * 9;

      // Woven cream lanyard looping from her collar to the torch's tail ring.
      ctx.strokeStyle = P.linen;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -101 + bob);
      ctx.quadraticCurveTo(6, -78 + bob, backX, backY);
      ctx.moveTo(10, -100 + bob);
      ctx.quadraticCurveTo(18, -86 + bob, backX, backY);
      ctx.stroke();

      // Back arm in shaded teal sleeve gripping the torch barrel.
      ctx.strokeStyle = c.hoodieShade;
      ctx.lineWidth = 11.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, BODY.shoulderY - 2 + bob);
      ctx.quadraticCurveTo((pose.x - 8) * 0.5, pose.y + 16, pose.x + 2, pose.y + 2);
      ctx.stroke();

      // Chunky retro yellow torch with rubber grip ribs, flared bezel & lit lens.
      ctx.save();
      ctx.translate(pose.x, pose.y);
      ctx.rotate(pose.angle);

      // Rear lanyard ring.
      ctx.strokeStyle = P.brass;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-10.5, 0, 2.8, 0, Math.PI * 2);
      ctx.stroke();

      // Chunky yellow cylinder body.
      const body = ctx.createLinearGradient(0, -8, 0, 8);
      body.addColorStop(0, S.mixHex(c.torch, P.bone, 0.45));
      body.addColorStop(0.5, c.torch);
      body.addColorStop(1, c.torchShade);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(-8, -7.5, 24, 15, 4);
      ctx.fill();

      // Dark rubber grip ribs + slide switch.
      ctx.fillStyle = S.rgba(P.gear, 0.65);
      for (const rx of [-3, 1.5, 6]) ctx.fillRect(rx, -5.2, 2.2, 10.4);
      ctx.fillStyle = P.soot;
      ctx.fillRect(10, -8.8, 4.5, 2.4);

      // Flared yellow-and-brass bezel head.
      const head = ctx.createLinearGradient(0, -11, 0, 11);
      head.addColorStop(0, S.mixHex(P.dawn, P.bone, 0.4));
      head.addColorStop(0.45, c.torch);
      head.addColorStop(1, S.shadeHex(P.oak, -0.2));
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.moveTo(14, -7.5);
      ctx.lineTo(23, -11);
      ctx.lineTo(23, 11);
      ctx.lineTo(14, 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = P.gear;
      ctx.fillRect(13.5, -7.8, 2.2, 15.6);

      // Lit warm glass lens.
      ctx.fillStyle = '#FFF4D6';
      ctx.beginPath();
      ctx.ellipse(23.5, 0, 2.8, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Bare off-hand wrapping around the grip.
      this.drawLookHand(ctx, pose.x + 2, pose.y + 3.5, P.skin, P.skinShade, 0.16);
    }

    drawLookHeadKid(ctx, bob, c) {
      const hy = BODY.headY + bob;
      const r = BODY.headR;
      ctx.save();
      ctx.translate(0, hy + r);
      ctx.rotate(-0.16 * this.upness());
      ctx.translate(0, -(hy + r));

      // Short dark bob silhouette behind the face: softly tucked chin-length
      // ends with clear bob silhouette (never wrapping like a hood).
      const hairGrad = ctx.createRadialGradient(-8, hy - 18, 4, -4, hy - 2, r + 14);
      hairGrad.addColorStop(0, c.hairLight);
      hairGrad.addColorStop(0.45, c.hair);
      hairGrad.addColorStop(1, P.soot);
      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      ctx.moveTo(-r - 8, hy + 21);
      ctx.quadraticCurveTo(-r - 10, hy - 14, -6, hy - r - 6);
      ctx.quadraticCurveTo(20, hy - r - 5, r + 2, hy - 10);
      ctx.quadraticCurveTo(r + 5, hy + 8, r - 1, hy + 20);
      ctx.quadraticCurveTo(r - 7, hy + 22, r - 10, hy + 18);
      ctx.lineTo(-r + 6, hy + 22);
      ctx.quadraticCurveTo(-r - 3, hy + 27, -r - 8, hy + 21);
      ctx.closePath();
      ctx.fill();

      // Face base + cheek blush.
      this.drawLookFaceBase(ctx, hy, r);

      // Freckles across the bridge of the nose and cheeks.
      ctx.fillStyle = S.rgba(c.freckle, 0.76);
      for (const [fx, fy, fr] of [
        [-8, hy + 11, 1.3], [-4, hy + 13, 1.2], [-1, hy + 10.5, 1.05],
        [5, hy + 11.5, 1.15], [9, hy + 10.5, 1.05], [15, hy + 12, 1.25],
        [19, hy + 11, 1.15], [22, hy + 13.5, 1.2],
      ]) {
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expressive shared face (eyes, brows, mouth).
      this.drawFace(ctx, hy);

      // Side-swept dark bob bangs & tucked chin-length cheek lock.
      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      ctx.moveTo(-r - 5, hy - 4);
      ctx.quadraticCurveTo(-18, hy - r - 5, 13, hy - r + 1);
      ctx.quadraticCurveTo(27, hy - 22, 30, hy - 11);
      ctx.quadraticCurveTo(20, hy - 18, 9, hy - 18);
      ctx.quadraticCurveTo(-6, hy - 18, -16, hy - 11);
      ctx.quadraticCurveTo(-21, hy + 7, -15, hy + 22);
      ctx.quadraticCurveTo(-26, hy + 26, -r - 7, hy + 20);
      ctx.quadraticCurveTo(-r - 8, hy + 8, -r - 5, hy - 4);
      ctx.closePath();
      ctx.fill();

      // Subtle strand highlight arc across the bob crown.
      ctx.strokeStyle = S.rgba(c.hairLight, 0.52);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-3, hy - 10, r - 5, -2.35, -1.05);
      ctx.stroke();

      // Headgear for Kid's Workshop outfits, or the default red-and-brass hair clip.
      if (this.outfit === 'rain-day') {
        // Yellow sou'wester rain hat tilted slightly back so freckles & brows read clearly.
        const hatGrad = ctx.createRadialGradient(-6, hy - 42, 4, 0, hy - 26, 46);
        hatGrad.addColorStop(0, c.hoodieLight);
        hatGrad.addColorStop(0.55, c.hoodie);
        hatGrad.addColorStop(1, c.hoodieShade);
        // Back neck-guard brim of the sou'wester.
        ctx.fillStyle = c.hoodieShade;
        ctx.beginPath();
        ctx.moveTo(-42, hy - 5);
        ctx.quadraticCurveTo(-24, hy - 20, 35, hy - 18);
        ctx.quadraticCurveTo(38, hy - 12, 26, hy - 11);
        ctx.quadraticCurveTo(-18, hy - 12, -37, hy + 4);
        ctx.closePath();
        ctx.fill();
        // Rounded rain-hat crown.
        ctx.fillStyle = hatGrad;
        ctx.beginPath();
        ctx.moveTo(-36, hy - 12);
        ctx.quadraticCurveTo(-34, hy - 44, -4, hy - 47);
        ctx.quadraticCurveTo(26, hy - 46, 32, hy - 17);
        ctx.quadraticCurveTo(0, hy - 22, -36, hy - 12);
        ctx.closePath();
        ctx.fill();
        // Top brim lip & glossy raindrop sheen.
        ctx.strokeStyle = c.hoodieDeep;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-40, hy - 5);
        ctx.quadraticCurveTo(-6, hy - 21, 35, hy - 17);
        ctx.stroke();
        ctx.strokeStyle = S.rgba(P.bone, 0.45);
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-3, hy - 22, 22, -2.25, -1.1);
        ctx.stroke();
      } else if (this.outfit === 'scout') {
        // Neat sage-green scout beret / forage cap with a gleaming brass merit pin.
        const capGrad = ctx.createRadialGradient(-8, hy - 40, 3, -2, hy - 28, 38);
        capGrad.addColorStop(0, c.hoodieLight);
        capGrad.addColorStop(0.55, c.hoodie);
        capGrad.addColorStop(1, c.hoodieShade);
        ctx.fillStyle = capGrad;
        ctx.beginPath();
        ctx.moveTo(-34, hy - 17);
        ctx.quadraticCurveTo(-38, hy - 40, -6, hy - 45);
        ctx.quadraticCurveTo(24, hy - 47, 30, hy - 22);
        ctx.quadraticCurveTo(2, hy - 25, -34, hy - 17);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = c.hoodieDeep;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-32, hy - 18);
        ctx.quadraticCurveTo(0, hy - 25, 29, hy - 22);
        ctx.stroke();
        // Little brass scout pin on the front-right of the cap.
        ctx.fillStyle = P.brass;
        ctx.strokeStyle = P.walnut;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(16, hy - 29, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = P.dawn;
        ctx.beginPath();
        ctx.arc(15, hy - 30.2, 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Painted red-and-brass hair clip pinning the side bangs.
        ctx.save();
        ctx.translate(18, hy - 21);
        ctx.rotate(0.24);
        ctx.fillStyle = c.sneaker;
        ctx.beginPath();
        ctx.roundRect(-7.5, -3.2, 15, 6, 2.8);
        ctx.fill();
        ctx.strokeStyle = S.mixHex(P.brass, P.bone, 0.35);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = P.bone;
        ctx.beginPath();
        ctx.arc(-2.5, -1, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    // ── 2. The Heir (scale 1.0) ─────────────────────────────────────────
    // Mustard cardigan (sleeves pushed up) over cream overalls, round wire
    // glasses, warm chestnut bun with a pencil through it, yellow rubber
    // gloves, wicker-and-leather canister harness. Never Agatha's look.

    drawLookHeir(ctx, bob, aim, c) {
      const breathe = 1 + Math.sin(this.time * 2.4) * 0.015;
      const isGarden = this.outfit === 'garden';
      const isSunday = this.outfit === 'sunday';

      // Wicker-and-leather harness basket on the back.
      this.drawHeirHarness(ctx, bob, c);
      this.drawLookHose(ctx, bob, aim, -28, -54);

      // Trousers / overalls legs and worn brown leather boots.
      this.drawLookLegs(ctx, bob, {
        legFront: c.overallShade,
        legBack: c.overallBack,
        shoeFront: c.boot,
        shoeBack: c.bootBack,
      });

      const top = -112 + bob;
      const bottom = BODY.hipY + 6 + bob;
      ctx.save();
      ctx.translate(0, bottom);
      ctx.scale(1, breathe);
      ctx.translate(0, -bottom);

      if (isGarden) {
        // Cream rolled-sleeve linen shirt beneath a full moss-green gardening apron.
        this.drawLookTorsoBase(ctx, bob, c.cardiganShade, c.cardigan, c.cardiganLight);

        // Apron neck strap & bib + flared skirt reaching below the hips.
        const apronGrad = ctx.createLinearGradient(-26, 0, 26, 0);
        apronGrad.addColorStop(0, c.apronShade);
        apronGrad.addColorStop(0.5, c.apron);
        apronGrad.addColorStop(1, c.apronLight);
        ctx.fillStyle = apronGrad;
        // Bib upper rectangle + flared apron skirt.
        ctx.beginPath();
        ctx.moveTo(-14, top + 10);
        ctx.lineTo(17, top + 10);
        ctx.lineTo(20, -76 + bob);
        ctx.lineTo(27, bottom + 12);
        ctx.quadraticCurveTo(2, bottom + 17, -25, bottom + 11);
        ctx.lineTo(-19, -76 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.apronDeep, 0.55);
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Apron neck loop & waist tie strings.
        ctx.strokeStyle = c.apronShade;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-12, top + 12);
        ctx.quadraticCurveTo(-8, top + 2, -2, top + 3);
        ctx.moveTo(15, top + 12);
        ctx.quadraticCurveTo(12, top + 2, 7, top + 3);
        ctx.stroke();
        ctx.strokeStyle = c.apronDeep;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-22, -74 + bob);
        ctx.quadraticCurveTo(2, -70 + bob, 24, -74 + bob);
        ctx.stroke();

        // Big front gardening pocket with a tiny wooden trowel & cream seed packet peeking out.
        ctx.fillStyle = P.oak;
        ctx.fillRect(6, -68 + bob, 4, 11);
        ctx.fillStyle = P.linen;
        ctx.fillRect(-10, -67 + bob, 11, 10);
        ctx.fillStyle = P.rust;
        ctx.beginPath();
        ctx.arc(-4.5, -63 + bob, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = c.apronShade;
        ctx.beginPath();
        ctx.roundRect(-14, -61 + bob, 30, 17, 3);
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.apronLight, 0.5);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        // Default overalls OR Sunday warm cream pleated blouse under the open cardigan.
        this.drawLookTorsoBase(ctx, bob, c.overallBack, c.overall, P.bone);

        if (isSunday) {
          // Delicate soft cream collar & vertical front pleats of her Sunday blouse.
          ctx.strokeStyle = S.rgba(P.taupe, 0.35);
          ctx.lineWidth = 1.1;
          for (const px of [-2, 3, 8]) {
            ctx.beginPath();
            ctx.moveTo(px, top + 12);
            ctx.lineTo(px, bottom + 2);
            ctx.stroke();
          }
          // Peter Pan blouse collar peeking inside the navy cardigan.
          ctx.fillStyle = P.bone;
          ctx.strokeStyle = S.rgba(P.taupe, 0.4);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(-4, top + 11, 7, 4, -0.25, 0, Math.PI * 2);
          ctx.ellipse(9, top + 11, 7, 4, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // Overall bib pocket + stitching.
          ctx.fillStyle = S.rgba(c.overallShade, 0.55);
          ctx.beginPath();
          ctx.roundRect(-7, -86 + bob, 19, 14, 2);
          ctx.fill();
          ctx.strokeStyle = S.rgba(P.walnut, 0.4);
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Two practical cream overall straps + small brass overall clasps.
          ctx.fillStyle = c.overall;
          ctx.strokeStyle = S.rgba(P.walnut, 0.35);
          ctx.lineWidth = 1;
          for (const sx of [-7, 9]) {
            ctx.fillRect(sx - 3, top + 6, 6, 22);
            ctx.strokeRect(sx - 3, top + 6, 6, 22);
            ctx.fillStyle = P.brass;
            ctx.fillRect(sx - 3.5, top + 24, 7, 4.5);
            ctx.fillStyle = c.overall;
          }
        }

        // Open cardigan left & right panels (mustard default, dusty navy in Sunday).
        const cardL = ctx.createLinearGradient(-28, 0, -4, 0);
        cardL.addColorStop(0, c.cardiganShade);
        cardL.addColorStop(0.7, c.cardigan);
        cardL.addColorStop(1, c.cardiganLight);
        ctx.fillStyle = cardL;
        ctx.beginPath();
        ctx.moveTo(-21, top + 7);
        ctx.quadraticCurveTo(-13, top + 3, -7, top + 8);
        ctx.lineTo(-10, bottom + 6);
        ctx.quadraticCurveTo(-22, bottom + 5, -26, bottom);
        ctx.quadraticCurveTo(-30, (top + bottom) / 2, -21, top + 7);
        ctx.closePath();
        ctx.fill();

        const cardR = ctx.createLinearGradient(8, 0, 28, 0);
        cardR.addColorStop(0, c.cardiganShade);
        cardR.addColorStop(0.5, c.cardigan);
        cardR.addColorStop(1, c.cardiganLight);
        ctx.fillStyle = cardR;
        ctx.beginPath();
        ctx.moveTo(11, top + 8);
        ctx.quadraticCurveTo(17, top + 4, 21, top + 8);
        ctx.quadraticCurveTo(30, (top + bottom) / 2, 26, bottom);
        ctx.quadraticCurveTo(20, bottom + 6, 12, bottom + 6);
        ctx.closePath();
        ctx.fill();

        // Ribbed cardigan placket edges and buttons (pearl-cream in Sunday, dark wood default).
        ctx.strokeStyle = S.rgba(c.cardiganDeep, 0.55);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-8, top + 9);
        ctx.lineTo(-10, bottom + 5);
        ctx.moveTo(12, top + 9);
        ctx.lineTo(13, bottom + 5);
        ctx.stroke();

        ctx.fillStyle = isSunday ? P.bone : P.walnut;
        for (const by of [-92, -79, -66, -53]) {
          ctx.beginPath();
          ctx.arc(-13, by + bob, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sunday outfit: luminous glass-bead necklace looping cleanly above the blaster.
        if (isSunday) {
          const beads = [
            [-13, -103], [-9, -97], [-4, -92.5], [2, -90.5], [8, -91.5], [13.5, -95.5], [18, -101.5],
          ];
          ctx.strokeStyle = S.rgba(P.soot, 0.52);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(beads[0][0], beads[0][1] + bob);
          for (let i = 1; i < beads.length; i++) ctx.lineTo(beads[i][0], beads[i][1] + bob);
          ctx.stroke();
          for (let i = 0; i < beads.length; i++) {
            const [bx, by] = beads[i];
            ctx.fillStyle = i % 2 === 0 ? c.bead : c.beadWarm;
            ctx.strokeStyle = S.rgba(P.soot, 0.6);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(bx, by + bob, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Crisp glass specular catch-light on each bead.
            ctx.fillStyle = '#FFFDF7';
            ctx.beginPath();
            ctx.arc(bx - 1.2, by - 1.3 + bob, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Leather harness chest strap across the cardigan.
        ctx.strokeStyle = c.leather;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-16, top + 6);
        ctx.lineTo(13, bottom - 12);
        ctx.stroke();
        ctx.fillStyle = P.brass;
        ctx.fillRect(-3, -76 + bob, 6, 5);
      }
      ctx.restore();

      // Back arm: pushed-up sleeve, bare forearm, gloves.
      this.drawHeirArm(ctx, bob, aim, 16, true, c);

      if (this.upness() > 0.75) {
        this.drawLookBlaster(ctx, aim, c.blaster);
        this.drawHeirArm(ctx, bob, aim, 42, false, c);
        this.drawLookHeadHeir(ctx, bob, c);
      } else {
        this.drawLookHeadHeir(ctx, bob, c);
        this.drawLookBlaster(ctx, aim, c.blaster);
        this.drawHeirArm(ctx, bob, aim, 42, false, c);
      }
    }

    // Pushed-up mustard cardigan sleeve + peek of forearm + flared marigold
    // yellow rubber cleaning glove.
    drawHeirArm(ctx, bob, aim, reach, isBack, c) {
      const p = this.pivotLocal();
      const kick = this.recoil * 8;
      const hx = p.x + Math.cos(aim) * (reach - kick);
      const hy = p.y + Math.sin(aim) * (reach - kick) + (isBack ? 4 : 5);
      const sx = isBack ? -8 : 10;
      const sy = (isBack ? BODY.shoulderY - 4 : BODY.shoulderY) + bob;
      const cx = (hx + sx) / 2 + (isBack ? 0 : 6);
      const cy = hy + (isBack ? 18 : 20);

      // Forearm (bare skin between the pushed-up cardigan cuff and rubber glove).
      const elbow = S.quadPoint(sx, sy, cx, cy, hx, hy, 0.52);
      const wrist = S.quadPoint(sx, sy, cx, cy, hx, hy, 0.8);
      ctx.strokeStyle = isBack ? P.skinShade : P.skin;
      ctx.lineWidth = 9.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(elbow.x, elbow.y);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Upper arm in mustard cardigan, pushed up to a bunched ribbed cuff.
      ctx.strokeStyle = isBack ? c.cardiganShade : c.cardigan;
      ctx.lineWidth = 13.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(elbow.x, elbow.y);
      ctx.stroke();

      // Bunched pushed-up sleeve cuff at the elbow.
      const sleeveAng = Math.atan2(elbow.y - sy, elbow.x - sx);
      ctx.save();
      ctx.translate(elbow.x, elbow.y);
      ctx.rotate(sleeveAng);
      ctx.fillStyle = isBack ? c.cardiganDeep : c.cardiganLight;
      ctx.beginPath();
      ctx.roundRect(-5, -8.2, 8.5, 16.4, 3);
      ctx.fill();
      ctx.strokeStyle = S.rgba(c.cardiganDeep, 0.55);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-1, -7.5);
      ctx.lineTo(-1, 7.5);
      ctx.stroke();
      ctx.restore();

      // Flared yellow rubber glove gauntlet cuff at the wrist.
      const gloveAng = Math.atan2(hy - wrist.y, hx - wrist.x);
      ctx.save();
      ctx.translate(wrist.x, wrist.y);
      ctx.rotate(gloveAng);
      ctx.fillStyle = isBack ? c.gloveShade : c.glove;
      ctx.beginPath();
      ctx.moveTo(-6, -9);
      ctx.lineTo(7, -6.2);
      ctx.lineTo(7, 6.2);
      ctx.lineTo(-6, 9);
      ctx.closePath();
      ctx.fill();
      // Subtle dark cuff crease + bright turned-back marigold lip.
      ctx.strokeStyle = S.rgba(P.walnut, 0.45);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = isBack ? c.glove : c.gloveLight;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-5.5, -8.4);
      ctx.lineTo(-5.5, 8.4);
      ctx.stroke();
      ctx.restore();

      // Glossy marigold-yellow rubber gloved hand.
      this.drawLookHand(ctx, hx, hy, isBack ? c.gloveShade : c.glove, c.gloveShade, 0.5);
    }

    drawHeirHarness(ctx, bob, c) {
      const x = -43;
      const y = -108 + bob;
      const w = 28;
      const h = 58;

      // Woven wicker canister basket.
      const g = ctx.createLinearGradient(x, y, x + w, y);
      g.addColorStop(0, c.wickerShade);
      g.addColorStop(0.55, c.wicker);
      g.addColorStop(1, S.mixHex(c.wicker, P.bone, 0.2));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();

      // Basketweave crisscross texture (clipped to the basket).
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.clip();
      ctx.strokeStyle = S.rgba(P.walnut, 0.45);
      ctx.lineWidth = 1.4;
      for (let wy = y + 6; wy < y + h; wy += 6) {
        ctx.beginPath();
        ctx.moveTo(x, wy);
        ctx.lineTo(x + w, wy);
        ctx.stroke();
      }
      for (let wx = x + 5; wx < x + w; wx += 6) {
        ctx.beginPath();
        ctx.moveTo(wx, y);
        ctx.lineTo(wx, y + h);
        ctx.stroke();
      }
      // Alternating woven reed highlights.
      ctx.fillStyle = S.rgba(P.bone, 0.16);
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 4; col++) {
          if ((row + col) % 2 === 0) ctx.fillRect(x + 2 + col * 6, y + 3 + row * 6, 4.5, 2.5);
        }
      }
      ctx.restore();

      // Two riveted leather harness straps + brass buckles + cap valve.
      ctx.fillStyle = c.leather;
      ctx.fillRect(x - 1, y + 12, w + 2, 6);
      ctx.fillRect(x - 1, y + 40, w + 2, 6);
      ctx.fillStyle = P.brass;
      ctx.fillRect(x + 9, y + 11, 7, 8);
      ctx.fillRect(x + 9, y + 39, 7, 8);
      ctx.fillStyle = S.shadeHex(P.brass, -0.25);
      ctx.beginPath();
      ctx.arc(x + w / 2, y - 1, 6, 0, Math.PI * 2);
      ctx.fill();

      // Garden outfit: a little cut sprig peeking out of the wicker basket.
      if (this.outfit === 'garden') {
        ctx.strokeStyle = P.moss;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 2);
        ctx.quadraticCurveTo(x - 2, y - 12, x + 3, y - 20);
        ctx.stroke();
        ctx.fillStyle = S.mixHex(P.moss, P.goo, 0.35);
        ctx.beginPath();
        ctx.ellipse(x + 1, y - 11, 5.5, 2.8, -0.5, 0, Math.PI * 2);
        ctx.ellipse(x + 7, y - 15, 5, 2.6, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = P.amber;
        ctx.beginPath();
        ctx.arc(x + 3, y - 21, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawLookHeadHeir(ctx, bob, c) {
      const hy = BODY.headY + bob;
      const r = BODY.headR;
      const isGarden = this.outfit === 'garden';
      ctx.save();
      ctx.translate(0, hy + r);
      ctx.rotate(-0.16 * this.upness());
      ctx.translate(0, -(hy + r));

      const bunX = -14;
      const bunY = hy - r - 6;

      if (!isGarden) {
        // Pencil back half (eraser + ferrule emerging behind the bun).
        ctx.save();
        ctx.translate(bunX, bunY);
        ctx.rotate(-0.48);
        ctx.fillStyle = c.eraser;
        ctx.beginPath();
        ctx.roundRect(-24, -2.6, 6, 5.2, 2);
        ctx.fill();
        ctx.fillStyle = P.taupe;
        ctx.fillRect(-19, -2.6, 4.5, 5.2);
        ctx.fillStyle = c.pencil;
        ctx.fillRect(-15, -2.4, 15, 4.8);
        ctx.restore();
      }

      // Warm chestnut hair mass + swept-up high bun (NEVER grey, NEVER blue-black).
      const hairGrad = ctx.createRadialGradient(-8, hy - 18, 4, -4, hy - 2, r + 14);
      hairGrad.addColorStop(0, c.hairLight);
      hairGrad.addColorStop(0.5, c.hair);
      hairGrad.addColorStop(1, c.hairDeep);
      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      ctx.ellipse(-4, hy - 4, r + 4, r + 2, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!isGarden) {
        // High bun with swirling hair strands.
        const bunGrad = ctx.createRadialGradient(bunX - 4, bunY - 5, 2, bunX, bunY, 16);
        bunGrad.addColorStop(0, c.hairLight);
        bunGrad.addColorStop(0.55, c.hair);
        bunGrad.addColorStop(1, c.hairDeep);
        ctx.fillStyle = bunGrad;
        ctx.beginPath();
        ctx.arc(bunX, bunY, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.hairDeep, 0.55);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bunX + 1, bunY + 1, 9, -2.4, 0.7);
        ctx.stroke();

        // Pencil front half (hexagonal shaft + sharpened wood cone + graphite tip).
        ctx.save();
        ctx.translate(bunX, bunY);
        ctx.rotate(-0.48);
        ctx.fillStyle = c.pencil;
        ctx.fillRect(4, -2.4, 16, 4.8);
        ctx.fillStyle = S.rgba(P.bone, 0.35);
        ctx.fillRect(4, -2.4, 16, 1.5);
        ctx.fillStyle = P.bone;
        ctx.beginPath();
        ctx.moveTo(20, -2.4);
        ctx.lineTo(28, 0);
        ctx.lineTo(20, 2.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = P.soot;
        ctx.beginPath();
        ctx.moveTo(25, -1);
        ctx.lineTo(29, 0);
        ctx.lineTo(25, 1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Low chestnut nape bun tucked neatly beneath the wide straw hat.
        ctx.fillStyle = c.hair;
        ctx.beginPath();
        ctx.arc(-32, hy + 14, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.hairDeep, 0.5);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(-32, hy + 14, 6.5, -1.8, 1.1);
        ctx.stroke();
      }

      // Loose little practical hair curl at the nape.
      ctx.strokeStyle = c.hair;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, hy + 12);
      ctx.quadraticCurveTo(-33, hy + 20, -27, hy + 26);
      ctx.stroke();

      // Face base + cheek blush + shared expression.
      this.drawLookFaceBase(ctx, hy, r);
      this.drawFace(ctx, hy);

      // Softly parted chestnut bangs swept back off the forehead.
      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      ctx.moveTo(-28, hy - 8);
      ctx.quadraticCurveTo(-18, hy - r - 3, 12, hy - r + 1);
      ctx.quadraticCurveTo(26, hy - 24, 30, hy - 14);
      ctx.quadraticCurveTo(18, hy - 22, 4, hy - 20);
      ctx.quadraticCurveTo(-12, hy - 20, -22, hy - 6);
      ctx.quadraticCurveTo(-24, hy + 4, -28, hy - 8);
      ctx.closePath();
      ctx.fill();

      // Round wire-rim glasses over the eyes (subtle glass tint so expressions stay crystal clear).
      ctx.lineCap = 'round';
      for (const ex of [-4, 20]) {
        ctx.fillStyle = 'rgba(232, 220, 198, 0.12)';
        ctx.beginPath();
        ctx.arc(ex, hy + 2, 10, 0, Math.PI * 2);
        ctx.fill();
        // Delicate curved lens reflection.
        ctx.strokeStyle = S.rgba(P.bone, 0.42);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ex, hy + 2, 7.2, -2.5, -1.7);
        ctx.stroke();
        // Round dark-brass wire rim.
        ctx.strokeStyle = c.frames;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ex, hy + 2, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Nose bridge and temple arm.
      ctx.strokeStyle = c.frames;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(6, hy + 1);
      ctx.quadraticCurveTo(8, hy - 1, 10, hy + 1);
      ctx.moveTo(-14, hy + 1);
      ctx.lineTo(-27, hy - 2);
      ctx.stroke();

      // Garden outfit: wide-brimmed woven straw sun hat with sage-moss ribbon band.
      if (isGarden) {
        ctx.save();
        ctx.translate(0, hy - 26);
        ctx.rotate(-0.08);
        // Underside shadow of the wide straw brim (high above brows so eyes stay clear).
        ctx.fillStyle = c.strawShade;
        ctx.beginPath();
        ctx.ellipse(-2, 4, 54, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        // Upper woven straw brim.
        const brimG = ctx.createLinearGradient(-52, -4, 50, 6);
        brimG.addColorStop(0, c.strawShade);
        brimG.addColorStop(0.5, c.straw);
        brimG.addColorStop(1, c.strawLight);
        ctx.fillStyle = brimG;
        ctx.beginPath();
        ctx.ellipse(-2, 1, 53, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = S.rgba(P.walnut, 0.45);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Woven straw crown dome.
        const crownG = ctx.createRadialGradient(-8, -18, 3, -2, -8, 32);
        crownG.addColorStop(0, c.strawLight);
        crownG.addColorStop(0.6, c.straw);
        crownG.addColorStop(1, c.strawShade);
        ctx.fillStyle = crownG;
        ctx.beginPath();
        ctx.moveTo(-29, 0);
        ctx.quadraticCurveTo(-28, -24, -2, -26);
        ctx.quadraticCurveTo(25, -24, 27, 0);
        ctx.quadraticCurveTo(0, 5, -29, 0);
        ctx.closePath();
        ctx.fill();
        // Delicate straw weave hatch ticks across the crown.
        ctx.strokeStyle = S.rgba(P.oak, 0.35);
        ctx.lineWidth = 1;
        for (let sx = -20; sx <= 20; sx += 8) {
          ctx.beginPath();
          ctx.moveTo(sx, -18);
          ctx.lineTo(sx + 3, -3);
          ctx.stroke();
        }
        // Moss-green ribbon hatband with two small trailing ends at the back.
        ctx.fillStyle = c.apron;
        ctx.beginPath();
        ctx.moveTo(-29, -5);
        ctx.quadraticCurveTo(-1, -1, 27, -5);
        ctx.lineTo(27.5, 1);
        ctx.quadraticCurveTo(-1, 5, -29.5, 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = c.apronDeep;
        ctx.lineWidth = 1;
        ctx.stroke();
        // Ribbon tails at back of hat.
        ctx.strokeStyle = c.apron;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-29, 0);
        ctx.quadraticCurveTo(-40, 8, -44, 18);
        ctx.moveTo(-28, 1);
        ctx.quadraticCurveTo(-36, 12, -37, 22);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    // ── 3. The Ghost Hunter (scale 1.05) ────────────────────────────────
    // Long black coat to the shins, flat cap with pushed-up monocle loupe,
    // red scarf, old gas-mask bag, home-made EMF reader (box, analog needle
    // dial, small green bulb that brightens with the ticks).

    drawLookHunter(ctx, bob, aim, c) {
      const running = this.onGround ? Math.min(1, Math.abs(this.vx) / PHYS.runSpeed) : 0;
      const sway = Math.sin(this.runPhase) * 3.5 * running - S.clamp(this.vx * 0.015 * this.facing, -6, 6);

      // Old canvas gas-mask bag slung at her lower back + hose.
      this.drawHunterGasMaskBag(ctx, bob, c);
      this.drawLookHose(ctx, bob, aim, -26, -50);

      // Inside back panel of the long coat behind her legs.
      ctx.fillStyle = P.soot;
      ctx.beginPath();
      ctx.moveTo(-24, -92 + bob);
      ctx.lineTo(22, -92 + bob);
      ctx.lineTo(31 + sway * 0.4, -17 + bob);
      ctx.lineTo(-34 + sway, -17 + bob);
      ctx.closePath();
      ctx.fill();

      // Dark trousers and polished dark boots peeking below the shin-length coat.
      this.drawLookLegs(ctx, bob, {
        legFront: c.trouser,
        legBack: c.trouserBack,
        shoeFront: c.boot,
        shoeBack: c.bootBack,
      });

      // Long tailored black wool coat reaching to the shins.
      this.drawHunterCoat(ctx, bob, sway, c);

      // Cozy crimson-rust red scarf wrapped around neck with fringed hanging tail.
      this.drawHunterScarf(ctx, bob, sway, c);

      // Off hand holding the home-made EMF reader (with live dial & green bulb).
      this.drawHunterEmfReader(ctx, bob, aim, c);

      if (this.upness() > 0.75) {
        this.drawLookBlaster(ctx, aim, c.blaster);
        this.drawLookFrontArm(ctx, aim, 42, c.coat, c.leather, P.soot, c.coatLight);
        this.drawLookHeadHunter(ctx, bob, c);
      } else {
        this.drawLookHeadHunter(ctx, bob, c);
        this.drawLookBlaster(ctx, aim, c.blaster);
        this.drawLookFrontArm(ctx, aim, 42, c.coat, c.leather, P.soot, c.coatLight);
      }
    }

    drawHunterGasMaskBag(ctx, bob, c) {
      const x = -42;
      const y = -98 + bob;
      const w = 26;
      const h = 44;

      // Olive-khaki canvas box satchel.
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, S.mixHex(c.bag, P.linen, 0.14));
      g.addColorStop(0.55, c.bag);
      g.addColorStop(1, c.bagShade);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 5);
      ctx.fill();

      // Folded canvas top flap with cast shadow underneath.
      ctx.fillStyle = S.rgba(P.soot, 0.42);
      ctx.fillRect(x, y + 16, w, 4);
      ctx.fillStyle = S.mixHex(c.bag, P.taupe, 0.25);
      ctx.beginPath();
      ctx.roundRect(x - 1, y, w + 2, 17, [5, 5, 3, 3]);
      ctx.fill();

      // Worn leather straps, brass snap buttons and D-ring.
      ctx.fillStyle = c.leather;
      ctx.fillRect(x + 4, y + 3, 4, 24);
      ctx.fillRect(x + 16, y + 3, 4, 24);
      ctx.fillStyle = P.brass;
      ctx.beginPath();
      ctx.arc(x + 6, y + 15, 2.2, 0, Math.PI * 2);
      ctx.arc(x + 18, y + 15, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = P.brass;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x + 2, y + 34, 3.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawHunterCoat(ctx, bob, sway, c) {
      const top = -112 + bob;
      const hem = -19 + bob;
      const breathe = 1 + Math.sin(this.time * 2.4) * 0.012;

      ctx.save();
      ctx.translate(0, hem);
      ctx.scale(1, breathe);
      ctx.translate(0, -hem);

      // Tailored coat silhouette flaring cleanly to the shins.
      const g = ctx.createLinearGradient(-34, 0, 32, 0);
      g.addColorStop(0, c.coatShade);
      g.addColorStop(0.45, c.coat);
      g.addColorStop(0.88, S.mixHex(c.coat, c.coatLight, 0.55));
      g.addColorStop(1, c.coatLight);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-21, top + 6);
      ctx.quadraticCurveTo(0, top - 2, 21, top + 6);
      ctx.quadraticCurveTo(27, -64 + bob, 32 + sway * 0.35, hem);
      ctx.quadraticCurveTo(10, hem + 4, 4, hem - 3);
      ctx.lineTo(1, -46 + bob); // front walking split
      ctx.lineTo(-4, hem + 2);
      ctx.quadraticCurveTo(-20, hem + 5, -34 + sway, hem);
      ctx.quadraticCurveTo(-27, -64 + bob, -21, top + 6);
      ctx.closePath();
      ctx.fill();

      // Crisp warm-taupe rim highlight down the front edge so the black coat
      // always reads against dark backgrounds.
      ctx.strokeStyle = S.rgba(P.linen, 0.2);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(20, top + 8);
      ctx.quadraticCurveTo(26, -64 + bob, 31 + sway * 0.35, hem - 1);
      ctx.stroke();

      // Notched coat lapels + double-breasted horn buttons.
      ctx.fillStyle = c.coatLight;
      ctx.beginPath();
      ctx.moveTo(-6, top + 8);
      ctx.lineTo(-16, top + 16);
      ctx.lineTo(-10, top + 30);
      ctx.lineTo(-1, top + 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(10, top + 8);
      ctx.lineTo(20, top + 16);
      ctx.lineTo(14, top + 30);
      ctx.lineTo(6, top + 18);
      ctx.closePath();
      ctx.fill();

      // Coat waist seam, slanted pocket flap and buttons (or trench belt / brass epaulettes).
      if (this.outfit === 'night-shift') {
        // Trench coat storm gun-flap on the chest.
        ctx.fillStyle = c.coatLight;
        ctx.beginPath();
        ctx.moveTo(4, top + 12);
        ctx.lineTo(22, top + 14);
        ctx.lineTo(20, top + 34);
        ctx.lineTo(4, top + 28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = S.rgba(c.coatShade, 0.55);
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Belted trench waist with brass buckle & hanging belt tail.
        ctx.fillStyle = c.coatShade;
        ctx.fillRect(-25, -60 + bob, 50, 7.5);
        ctx.strokeStyle = S.rgba(P.soot, 0.45);
        ctx.lineWidth = 1;
        ctx.strokeRect(-25, -60 + bob, 50, 7.5);
        ctx.fillStyle = P.brass;
        ctx.fillRect(2, -61.5 + bob, 9, 10.5);
        ctx.fillStyle = c.coatShade;
        ctx.fillRect(4.5, -59 + bob, 4, 5.5);
        // Hanging trench belt strap tail.
        ctx.fillStyle = c.coatShade;
        ctx.beginPath();
        ctx.moveTo(-8, -53 + bob);
        ctx.lineTo(-2, -53 + bob);
        ctx.lineTo(-4 + sway * 0.3, -34 + bob);
        ctx.lineTo(-10 + sway * 0.3, -36 + bob);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = S.rgba(P.soot, 0.65);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-22, -56 + bob);
        ctx.lineTo(24, -56 + bob);
        ctx.stroke();
        ctx.strokeStyle = S.rgba(c.coatLight, 0.55);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-18, -46 + bob);
        ctx.lineTo(-4, -44 + bob);
        ctx.stroke();
      }

      // Paranormal Pro adds brass-trimmed shoulder epaulettes & brass double-breasted buttons.
      if (this.outfit === 'paranormal-pro') {
        ctx.fillStyle = P.brass;
        ctx.beginPath();
        ctx.roundRect(-22, top + 4, 13, 4.5, 2);
        ctx.roundRect(10, top + 4, 13, 4.5, 2);
        ctx.fill();
        ctx.strokeStyle = S.rgba(P.brass, 0.6);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-21, -55 + bob);
        ctx.lineTo(23, -55 + bob);
        ctx.stroke();
      }

      ctx.fillStyle = this.outfit === 'paranormal-pro' ? P.brass : (this.outfit === 'night-shift' ? P.walnut : P.taupe);
      for (const by of [-82, -68, -50]) {
        ctx.beginPath();
        ctx.arc(0, by + bob, 2.2, 0, Math.PI * 2);
        ctx.arc(10, by + bob, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawHunterScarf(ctx, bob, sway, c) {
      const sy = -104 + bob;
      // Prominent crimson-red scarf tail draped over the front-left of the
      // black coat so it stays unobstructed by the arms and pops in silhouette.
      const tailShift = sway * 0.65 + Math.sin(this.time * 2.8) * 1.4;
      const tail = ctx.createLinearGradient(-18, sy, 2, sy + 46);
      tail.addColorStop(0, c.scarfLight);
      tail.addColorStop(0.55, c.scarf);
      tail.addColorStop(1, c.scarfShade);
      ctx.fillStyle = tail;
      ctx.beginPath();
      ctx.moveTo(-12, sy + 3);
      ctx.lineTo(4, sy + 4);
      ctx.quadraticCurveTo(6 + tailShift * 0.4, sy + 26, 2 + tailShift, sy + 45);
      ctx.lineTo(-14 + tailShift, sy + 43);
      ctx.quadraticCurveTo(-11 + tailShift * 0.4, sy + 24, -12, sy + 3);
      ctx.closePath();
      ctx.fill();
      // Subtle woven stripe across the scarf tail.
      ctx.strokeStyle = S.rgba(c.scarfLight, 0.55);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12.5 + tailShift * 0.85, sy + 37);
      ctx.lineTo(1.5 + tailShift * 0.85, sy + 38.5);
      ctx.stroke();

      // Fringe threads at the bottom of the scarf tail.
      ctx.strokeStyle = c.scarfLight;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const fx = -13 + tailShift + i * 3.6;
        ctx.beginPath();
        ctx.moveTo(fx, sy + 43.5);
        ctx.lineTo(fx + tailShift * 0.16, sy + 50);
        ctx.stroke();
      }

      // Cozy chunky knitted crimson neck wrap.
      const wrap = ctx.createLinearGradient(-26, sy - 8, 26, sy + 11);
      wrap.addColorStop(0, c.scarfShade);
      wrap.addColorStop(0.45, c.scarf);
      wrap.addColorStop(1, c.scarfLight);
      ctx.fillStyle = wrap;
      ctx.beginPath();
      ctx.ellipse(0, sy, 27, 11.5, 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = S.rgba(c.scarfShade, 0.7);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-20, sy + 2);
      ctx.quadraticCurveTo(0, sy + 8, 21, sy + 1);
      ctx.stroke();
      ctx.strokeStyle = S.rgba(c.scarfLight, 0.42);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-16, sy - 4);
      ctx.quadraticCurveTo(2, sy - 1, 18, sy - 4);
      ctx.stroke();
    }

    drawHunterEmfReader(ctx, bob, aim, c) {
      const pose = this.hunterEmfPose(bob, aim);
      const bx = pose.x;
      const by = pose.y - 16;

      // Off arm (coat sleeve) extending to hold the home-made EMF box.
      ctx.strokeStyle = c.coatShade;
      ctx.lineWidth = 11.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, BODY.shoulderY - 2 + bob);
      ctx.quadraticCurveTo((bx - 6) * 0.5, pose.y + 14, bx + 4, pose.y + 4);
      ctx.stroke();
      this.drawLookHand(ctx, bx + 4, pose.y + 4, c.leather, P.soot, 0.14);

      // Copper wire whip antenna(e) rising from the top of the box.
      // Paranormal Pro upgrades the reader with twin V-splayed telescoping antennae.
      ctx.lineCap = 'round';
      if (this.outfit === 'paranormal-pro') {
        const antennae = [
          [bx + 5, by, bx - 10, by - 26],
          [bx + 19, by, bx + 35, by - 26],
        ];
        for (const [ax0, ay0, ax1, ay1] of antennae) {
          ctx.strokeStyle = S.mixHex(P.brass, P.dawn, 0.25);
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(ax0, ay0);
          ctx.lineTo(ax1, ay1);
          ctx.stroke();
          // Little copper tuning collar mid-mast.
          const mx = (ax0 + ax1) * 0.5;
          const my = (ay0 + ay1) * 0.5;
          ctx.fillStyle = P.rust;
          ctx.beginPath();
          ctx.arc(mx, my, 2.7, 0, Math.PI * 2);
          ctx.fill();
          // Gleaming brass ball tip.
          ctx.fillStyle = P.dawn;
          ctx.strokeStyle = P.walnut;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(ax1, ay1, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = P.brass;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + 18, by);
        ctx.lineTo(bx + 23, by - 17);
        ctx.stroke();
        ctx.fillStyle = P.brass;
        ctx.beginPath();
        ctx.arc(bx + 23, by - 17.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Prominent top-mounted small green indicator bulb in a brass collar
      // (brightens with the EMF ticks).
      const strength = S.clamp(this.emfStrength || 0, 0, 1);
      const pulse = S.clamp(this.emfPulse || 0, 0, 1);
      const lit = S.clamp(strength * 0.35 + pulse * 0.78, 0, 1);
      const topBulbX = bx + 6;
      const topBulbY = by - 5;
      if (lit > 0.1) {
        ctx.fillStyle = S.rgba(P.goo, 0.22 * lit);
        ctx.beginPath();
        ctx.arc(topBulbX, topBulbY, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = S.rgba(c.emfBulbOn, 0.32 * lit);
        ctx.beginPath();
        ctx.arc(topBulbX, topBulbY, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = P.brass;
      ctx.fillRect(topBulbX - 3.5, by - 3, 7, 3.5);
      ctx.fillStyle = S.mixHex(c.emfBulbOff, c.emfBulbOn, lit);
      ctx.beginPath();
      ctx.arc(topBulbX, topBulbY, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = S.rgba(P.bone, 0.45 + lit * 0.55);
      ctx.beginPath();
      ctx.arc(topBulbX - 1.1, topBulbY - 1.2, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Home-made metal/bakelite instrument housing.
      const boxG = ctx.createLinearGradient(bx, by, bx + 24, by + 30);
      boxG.addColorStop(0, S.mixHex(c.emfBox, P.linen, 0.18));
      boxG.addColorStop(0.55, c.emfBox);
      boxG.addColorStop(1, P.soot);
      ctx.fillStyle = boxG;
      ctx.beginPath();
      ctx.roundRect(bx, by, 24, 30, 4);
      ctx.fill();
      ctx.strokeStyle = S.rgba(P.linen, 0.28);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Masking tape wrap holding the homemade casing together.
      ctx.fillStyle = S.rgba(P.linen, 0.65);
      ctx.fillRect(bx, by + 20, 24, 4.5);

      // Recessed cream analog meter dial.
      ctx.fillStyle = P.bone;
      ctx.beginPath();
      ctx.roundRect(bx + 3, by + 3, 18, 11, 2);
      ctx.fill();
      ctx.strokeStyle = S.rgba(P.soot, 0.6);
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Dial scale arc + rust-red high-reading end.
      const dcx = bx + 12;
      const dcy = by + 13;
      ctx.strokeStyle = S.rgba(P.umber, 0.65);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(dcx, dcy, 7.5, -Math.PI * 0.85, -Math.PI * 0.32);
      ctx.stroke();
      ctx.strokeStyle = c.scarf;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(dcx, dcy, 7.5, -Math.PI * 0.32, -Math.PI * 0.15);
      ctx.stroke();

      // Live deflecting needle driven by EMF proximity (with subtle shiver).
      const jitter = strength > 0.05 ? Math.sin(this.time * 42) * 0.08 * strength : 0;
      const needleAng = S.lerp(-Math.PI * 0.82, -Math.PI * 0.18, strength) + jitter;
      ctx.strokeStyle = P.soot;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(dcx, dcy);
      ctx.lineTo(dcx + Math.cos(needleAng) * 7.8, dcy + Math.sin(needleAng) * 7.8);
      ctx.stroke();
      ctx.fillStyle = P.brass;
      ctx.beginPath();
      ctx.arc(dcx, dcy, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Small brass dial knob left + second green jewel LED right.
      ctx.fillStyle = P.brass;
      ctx.beginPath();
      ctx.arc(bx + 7, by + 17, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = S.mixHex(c.emfBulbOff, c.emfBulbOn, lit);
      ctx.beginPath();
      ctx.arc(bx + 17, by + 17, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawLookHeadHunter(ctx, bob, c) {
      const hy = BODY.headY + bob;
      const r = BODY.headR;
      ctx.save();
      ctx.translate(0, hy + r);
      ctx.rotate(-0.16 * this.upness());
      ctx.translate(0, -(hy + r));

      // Dark hair tucked ONLY behind the back of the head and neck (stops
      // cleanly at the jawline so it never wraps under the chin like a hood).
      ctx.fillStyle = c.hair;
      ctx.beginPath();
      ctx.moveTo(-r - 2, hy - 14);
      ctx.quadraticCurveTo(-r - 6, hy + 8, -22, hy + 24);
      ctx.quadraticCurveTo(-12, hy + 26, -6, hy + 18);
      ctx.lineTo(-4, hy - 18);
      ctx.closePath();
      ctx.fill();

      // Face base + blush + shared expressions.
      this.drawLookFaceBase(ctx, hy, r);
      this.drawFace(ctx, hy);

      // Subtle dark hair lock tucked behind the cheek under the flat cap.
      ctx.fillStyle = c.hair;
      ctx.beginPath();
      ctx.moveTo(-28, hy - 16);
      ctx.quadraticCurveTo(-20, hy + 2, -21, hy + 16);
      ctx.quadraticCurveTo(-30, hy + 14, -32, hy - 6);
      ctx.closePath();
      ctx.fill();

      // Classic wool flat cap: low rounded crown hugging the skull, sloping
      // forward into a short neat stiff peak (NOT a wide-brimmed hat).
      // Short curved forward peak / visor underside.
      ctx.fillStyle = c.capShade;
      ctx.beginPath();
      ctx.moveTo(8, hy - 22);
      ctx.quadraticCurveTo(30, hy - 24, 44, hy - 17);
      ctx.quadraticCurveTo(30, hy - 14, 10, hy - 17);
      ctx.closePath();
      ctx.fill();

      // Tweed/dark wool crown sloping smoothly forward to the peak.
      const capGrad = ctx.createRadialGradient(-8, hy - 42, 4, 0, hy - 26, 44);
      capGrad.addColorStop(0, c.capLight);
      capGrad.addColorStop(0.55, c.cap);
      capGrad.addColorStop(1, c.capShade);
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.moveTo(-34, hy - 15);
      ctx.quadraticCurveTo(-36, hy - 38, -8, hy - 45);
      ctx.quadraticCurveTo(22, hy - 48, 37, hy - 24);
      ctx.quadraticCurveTo(42, hy - 20, 43, hy - 17);
      ctx.quadraticCurveTo(22, hy - 22, -34, hy - 15);
      ctx.closePath();
      ctx.fill();

      // Subtle cap panel seam + crown button + rim highlight.
      ctx.strokeStyle = S.rgba(P.linen, 0.18);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-26, hy - 34);
      ctx.quadraticCurveTo(4, hy - 44, 30, hy - 28);
      ctx.stroke();
      ctx.fillStyle = c.capLight;
      ctx.beginPath();
      ctx.ellipse(-4, hy - 44, 4, 2, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Dark leather strap wrapping the front of the cap.
      ctx.strokeStyle = c.leather;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-31, hy - 22);
      ctx.quadraticCurveTo(0, hy - 27, 29, hy - 24);
      ctx.stroke();

      if (this.outfit === 'night-shift') {
        // Night Shift: compact cylindrical pocket torch strapped on the cap above the visor.
        ctx.save();
        ctx.translate(10, hy - 33);
        ctx.rotate(0.12);
        // Leather retaining loops around the torch barrel.
        ctx.fillStyle = c.leather;
        ctx.fillRect(-10, -5.5, 4, 11);
        ctx.fillRect(4, -5.5, 4, 11);
        // Brushed steel-and-brass torch body.
        const bodyG = ctx.createLinearGradient(0, -6, 0, 6);
        bodyG.addColorStop(0, S.mixHex(P.linen, P.gear, 0.35));
        bodyG.addColorStop(0.5, P.gear);
        bodyG.addColorStop(1, P.soot);
        ctx.fillStyle = bodyG;
        ctx.beginPath();
        ctx.roundRect(-14, -5, 25, 10, 3);
        ctx.fill();
        // Flared brass torch bezel pointing forward over the peak.
        const bezelG = ctx.createLinearGradient(0, -8, 0, 8);
        bezelG.addColorStop(0, S.mixHex(P.brass, P.dawn, 0.4));
        bezelG.addColorStop(0.55, P.brass);
        bezelG.addColorStop(1, S.shadeHex(P.brass, -0.4));
        ctx.fillStyle = bezelG;
        ctx.beginPath();
        ctx.moveTo(10, -5.2);
        ctx.lineTo(19, -7.8);
        ctx.lineTo(19, 7.8);
        ctx.lineTo(10, 5.2);
        ctx.closePath();
        ctx.fill();
        // Lit warm bulb glass lens & soft glow halo.
        ctx.fillStyle = S.rgba(P.amber, 0.28);
        ctx.beginPath();
        ctx.ellipse(21, 0, 6.5, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF4D6';
        ctx.beginPath();
        ctx.ellipse(19.5, 0, 2.6, 6.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Brass monocle loupe pushed up on the front of the flat cap.
        const lx = 15;
        const ly = hy - 32;
        // Dark housing cylinder behind the brass bezel.
        ctx.fillStyle = S.shadeHex(P.gear, -0.35);
        ctx.beginPath();
        ctx.ellipse(lx - 2, ly - 1, 9.5, 9, -0.18, 0, Math.PI * 2);
        ctx.fill();
        // Stepped brass rim.
        const brassRim = ctx.createLinearGradient(lx - 9, ly - 9, lx + 9, ly + 9);
        brassRim.addColorStop(0, S.mixHex(P.brass, P.bone, 0.38));
        brassRim.addColorStop(0.55, P.brass);
        brassRim.addColorStop(1, S.shadeHex(P.brass, -0.45));
        ctx.fillStyle = brassRim;
        ctx.beginPath();
        ctx.arc(lx, ly, 9.2, 0, Math.PI * 2);
        ctx.fill();
        // Cool tinted magnifying lens + curved catch-light.
        const lens = ctx.createLinearGradient(lx - 6, ly - 6, lx + 6, ly + 6);
        lens.addColorStop(0, S.mixHex(P.moon, P.bone, 0.35));
        lens.addColorStop(0.55, S.mixHex(P.moon, P.gear, 0.45));
        lens.addColorStop(1, S.shadeHex(P.gear, -0.45));
        ctx.fillStyle = lens;
        ctx.beginPath();
        ctx.arc(lx, ly, 6.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = S.rgba(P.bone, 0.78);
        ctx.beginPath();
        ctx.arc(lx - 2.3, ly - 2.4, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  Hero.PHYS = PHYS;
  Hero.SCALE = SCALE;
  Hero.FINISH_PALETTES = FINISH_PALETTES;
  S.Hero = Hero;
})();
