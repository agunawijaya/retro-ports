/*
 * Spyder — Room 13: The Basement (Prompt 19, [LOGIC]).
 *
 * A secret room under the ground floor: damp whitewashed brick, ceiling joists,
 * stone floor with puddles, cellar stairs, crates, jar shelf, coal chute and heap,
 * and an old cast-iron boiler.
 *
 * Light is the mechanic: single caged bulb (cuts out periodically), boiler door glow,
 * and the hero's head lamp (34° cone, 560px long).
 *
 * This file contains ONLY the [LOGIC] sections:
 * layout data, platforms, rules, webs, egg sacs, boiler kick mechanics, makeover beats, QA staging.
 *
 * Art and blockouts are in rooms/basement/art.js.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;

  // ── Layout constants (stage units) ──────────────────────────────────
  const CEILING = 120; // Joists at y 120–170
  const FLOOR_LINE = 935;
  const GROUND = 935;

  const BULB = { x: 960, y: 150 };
  const BOILER = { x0: 1460, x1: 1700, y0: 660, y1: 935, doorX: 1530, doorY: 840 };
  // Moved clear of the HUD work-order card, which in this room covers
  // x ≈ 1522–1868, y ≈ 35–318 (prompt 19 fix 2): the card used to sit over
  // both the window well (old x 1500–1620, y 220–300) and the garden door
  // (old y 260–420), hiding two makeover beats.
  const WINDOW_WELL = { x: 1290, y: 220, w: 120, h: 80, cx: 1350, cy: 260 };
  const GARDEN_DOOR = { x0: 1640, x1: 1800, y0: 360, y1: 520 };

  // ── Props list for layout inspection & blockout ─────────────────────
  const props = [
    { name: 'Ceiling joists', x: 0, y: 120, w: 1920, h: 50, kind: 'wall' },
    { name: 'Damp whitewashed brick walls with tide line', x: 0, y: 170, w: 1920, h: 765, kind: 'wall' },
    { name: 'Cellar stone floor with puddles', x: 0, y: GROUND, w: 1920, h: 145, kind: 'wall' },
    { name: 'Cellar wooden stairs with worn rail', x: 60, y: 300, w: 360, h: 635, kind: 'furniture' },
    { name: 'Crate stack', x: 700, y: 820, w: 160, h: 115, kind: 'furniture' },
    { name: 'Crate on top (ASHWORTH — FRAGILE)', x: 760, y: 700, w: 100, h: 120, kind: 'furniture' },
    { name: 'Plank shelf of jars (plums 1979)', x: 1060, y: 590, w: 260, h: 20, kind: 'furniture' },
    { name: 'Cast-iron boiler', x: BOILER.x0, y: BOILER.y0, w: BOILER.x1 - BOILER.x0, h: BOILER.y1 - BOILER.y0, kind: 'furniture' },
    { name: 'Boiler door with mica window & chalk note', x: 1500, y: 800, w: 60, h: 80, kind: 'furniture' },
    { name: 'Key hook with CELLAR label', x: 1420, y: 750, w: 25, h: 35, kind: 'furniture' },
    { name: 'Coal chute and coal heap', x: 1740, y: 600, w: 160, h: 335, kind: 'furniture' },
    { name: 'High window well', x: WINDOW_WELL.x, y: WINDOW_WELL.y, w: WINDOW_WELL.w, h: WINDOW_WELL.h, kind: 'window' },
    { name: 'Garden door at top of outside steps', x: GARDEN_DOOR.x0, y: GARDEN_DOOR.y0, w: GARDEN_DOOR.x1 - GARDEN_DOOR.x0, h: GARDEN_DOOR.y1 - GARDEN_DOOR.y0, kind: 'furniture' },
    { name: 'Single caged bulb', x: BULB.x - 10, y: BULB.y - 15, w: 20, h: 30, kind: 'light' },
  ];

  // ── Platforms ───────────────────────────────────────────────────────
  // Prompt 19 platform specifications:
  // - Floor: 0–1920, y 935
  // - Stair tread 1: 300–420, y 860 (rise 75)
  // - Stair tread 2: 240–360, y 790 (rise 70)
  // - Stair tread 3: 180–300, y 720 (rise 70)
  // - Stair landing: 60–240, y 650 (rise 70)
  // - Crate stack: 700–860, y 820 (rise 115 from floor)
  // - Crate on top: 760–860, y 700 (rise 120 from stack)
  // - Jar shelf: 1060–1320, y 590 (rise 110, gap 200 from crate on top — proven with real hero physics)
  // - Boiler top: 1460–1700, y 660 (climbable only while boiler is cold / dirty state)
  // - Coal heap: 1740–1900, y 860 (rise 75 from floor)
  const platforms = [
    { name: 'floor', x0: 0, x1: 1920, y: GROUND, oneWay: false },
    { name: 'stair-tread-1', x0: 300, x1: 420, y: 860, oneWay: true },
    { name: 'stair-tread-2', x0: 240, x1: 360, y: 790, oneWay: true },
    { name: 'stair-tread-3', x0: 180, x1: 300, y: 720, oneWay: true },
    { name: 'stair-landing', x0: 60, x1: 240, y: 650, oneWay: true },
    { name: 'crate-stack', x0: 700, x1: 860, y: 820, oneWay: true },
    { name: 'crate-top', x0: 760, x1: 860, y: 700, oneWay: true },
    { name: 'jar-shelf', x0: 1060, x1: 1320, y: 590, oneWay: true },
    { name: 'boiler-top', x0: 1460, x1: 1700, y: 660, oneWay: true },
    { name: 'coal-heap', x0: 1740, x1: 1900, y: 860, oneWay: true },
  ];

  // ── Lairs & drop points ─────────────────────────────────────────────
  const dropPoints = [240, 520, 780, 960, 1140, 1380, 1600, 1800];

  const lairs = [
    { x: 150, y: 820, label: 'under the stairs' },
    { x: 720, y: 840, label: 'behind crates' },
    { x: 1580, y: 680, label: 'behind boiler pipes' },
    { x: 1820, y: 870, label: 'in the coal heap' },
  ];

  const layout = {
    name: 'Basement',
    act: 4,
    number: 13,
    secret: true,
    CEILING,
    FLOOR_LINE,
    GROUND,
    heroStart: 200, // Top of cellar stairs
    bounds: { left: 60, right: 1860 },
    platforms,
    props,
    dropPoints,
    hoverBand: [220, 520],
    lairs,
    wallArea: { x0: 60, x1: 1860, y0: 170, y1: 935 },
    window: WINDOW_WELL,
    lookout: { x: WINDOW_WELL.cx, y: WINDOW_WELL.cy },
  };

  // ── Rules (L2) ──────────────────────────────────────────────────────
  // Clean threshold 85% silk. Quota 14.
  // Extra goal: "Kick the boiler — twice".
  const rules = {
    quota: 14,
    cleanPercent: 85,
    webGoal: 0.85,
    types: ['shadow', 'crawler', 'string'],
    spawnPattern: [
      'shadow', 'crawler', 'string', 'shadow', 'string',
      'crawler', 'shadow', 'shadow', 'string', 'crawler',
      'shadow', 'string', 'crawler', 'shadow'
    ],
    maxAlive: [3, 4],
    spawnInterval: [3.2, 1.8],
    extraGoals: [{ id: 'kick-boiler', label: 'Kick the boiler — twice' }],
  };

  // ── Webs (L2: 7 webs required) ──────────────────────────────────────
  function makeWebs() {
    return [
      // 0. Across the stair rail
      new S.Web({
        hub: [280, 750],
        anchors: [[160, 670], [380, 770], [360, 850], [180, 770]],
        rings: 4,
        sheet: 0.5,
        seed: 1901,
      }),
      // 1. Between joists left
      new S.Web({
        hub: [560, 160],
        anchors: [[420, 120], [700, 120], [680, 230], [440, 230]],
        rings: 4,
        sheet: 0.45,
        seed: 1902,
      }),
      // 2. Between joists center/right
      new S.Web({
        hub: [1180, 160],
        anchors: [[1040, 120], [1320, 120], [1300, 230], [1060, 230]],
        rings: 4,
        sheet: 0.45,
        seed: 1903,
      }),
      // 3. Shelf corner
      new S.Web({
        hub: [1080, 600],
        anchors: [[1050, 560], [1160, 560], [1150, 670], [1050, 670]],
        rings: 4,
        sheet: 0.55,
        seed: 1904,
      }),
      // 4. Boiler pipes
      new S.Web({
        hub: [1580, 500],
        anchors: [[1480, 420], [1680, 420], [1670, 580], [1490, 580]],
        rings: 5,
        sheet: 0.6,
        seed: 1905,
      }),
      // 5. Coal chute
      new S.Web({
        hub: [1820, 700],
        anchors: [[1740, 620], [1900, 620], [1890, 780], [1750, 780]],
        rings: 4,
        sheet: 0.5,
        seed: 1906,
      }),
      // 6. Window well (moved clear of the HUD card, prompt 19 fix 2; was
      // hub [1560, 260], anchors [1500,220]/[1620,220]/[1620,300]/[1500,300])
      new S.Web({
        hub: [1350, 260],
        anchors: [[1290, 220], [1410, 220], [1410, 300], [1290, 300]],
        rings: 3,
        sheet: 0.65,
        seed: 1907,
      }),
    ];
  }

  // ── Makeover Beats (L2) ─────────────────────────────────────────────
  // Boiler roars to life, caged bulb steadies, window clears, stairs webs fall, garden door unbolts.
  const makeover = {
    beats: [
      { name: 'boiler', key: 'boiler', from: 3.2, to: 3.8, ease: 'out', chime: 0.4 },
      { name: 'bulb', key: 'bulb', from: 3.8, to: 4.2, ease: 'out', chime: 0.5 },
      { name: 'window', key: 'window', from: 4.2, to: 4.5, ease: 'out', chime: 0.6 },
      { name: 'door', key: 'door', from: 4.5, to: 5.0, ease: 'out', chime: 0.7 },
    ],
    uniqueBeat: {
      key: 'boiler',
      at: 3.2,
      run(mk, t, fx) {
        if (t >= 3.2) {
          mk.boilerRoar = S.clamp((t - 3.2) / 0.6, 0, 1);
          mk.pipesTick = t - 3.2;
        }
        if (t >= 3.8) {
          mk.bulbSteady = S.clamp((t - 3.8) / 0.4, 0, 1);
        }
        if (t >= 4.2) {
          mk.windowClear = S.clamp((t - 4.2) / 0.3, 0, 1);
        }
        if (t >= 4.5) {
          mk.doorUnbolt = S.clamp((t - 4.5) / 0.5, 0, 1);
        }
        void fx;
      },
    },
  };

  // ── Story Object (L2) ───────────────────────────────────────────────
  const storyObject = 'A hook by the boiler, a paper label "CELLAR" in A.\'s hand. The hook is empty. She took the key upstairs with her, to the last room she held.';

  // ── Boiler interaction state ────────────────────────────────────────
  let boilerKicks = 0;
  let boilerLit = false;
  let doorUnbolted = false;

  // Bulb cycle: a seeded RNG so the on-stretch length (11–14 s) is the
  // same every time the room is entered — QA and the checks rely on it.
  let bulbRng = null;

  // Dark soot particles from the boiler door, without a new particle
  // system: the room runtime already exposes `world.burst`, the same
  // instance the other rooms' dust/goo/fibre helpers draw from.
  function sootCough(world, x, y, count) {
    const burst = world?.burst;
    if (!burst || !burst.add) return;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.2;
      const speed = 40 + Math.random() * 90;
      burst.add('puff', x, y, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 2.2,
        life: 0.6 + Math.random() * 0.5,
        size: 8 + Math.random() * 12,
        color: Math.random() < 0.5 ? P.soot : P.umber,
      });
    }
  }

  function initBasementState(world) {
    boilerKicks = 0;
    boilerLit = Boolean(world?.isGoalComplete?.('kick-boiler'));
    doorUnbolted = false;

    // Spawn 3 egg sacs (on boiler pipes and under stairs)
    if (world?.spawnEgg) {
      world.spawnEgg(1560, 520, 'resting', { seed: 1910, hatchAt: 12, count: 2, speed: 0.9 });
      world.spawnEgg(1630, 480, 'resting', { seed: 1911, hatchAt: 18, count: 2, speed: 0.9 });
      world.spawnEgg(180, 810, 'resting', { seed: 1912, hatchAt: 24, count: 2, speed: 0.8 });
    }

    bulbRng = S.createRng(1930);

    if (world?.live) {
      world.live.boilerLit = boilerLit;
      world.live.forceBlackout = false; // a QA-only flag; clear it on every fresh entry
      world.live.bulbPhase = 'on';
      world.live.bulbTimer = bulbRng.range(11, 14);
      world.live.bulbLevel = 1;
      world.live.bulbCut = false;
      world.live.bulbWarn = false;
    }
  }

  // Advances the caged bulb's on / warn / cut cycle and publishes its
  // state on `world.live` every step (read back by art.js's lights()).
  function updateBulb(dt, world) {
    const live = world.live;
    if (!live) return;

    const makeoverRunning = boilerLit || live.boilerLit || world.state === 'makeover';

    if (live.forceBlackout) {
      live.bulbCut = true;
      live.bulbWarn = false;
      live.bulbLevel = 0;
      return;
    }

    if (makeoverRunning) {
      // Once the boiler is lit (or the makeover has started) the bulb
      // steadies for good; the cycle does not resume.
      live.bulbPhase = 'on';
      live.bulbCut = false;
      live.bulbWarn = false;
      live.bulbLevel = 1;
      return;
    }

    live.bulbTimer = (live.bulbTimer ?? bulbRng.range(11, 14)) - dt;

    if (live.bulbPhase === 'warn') {
      if (live.bulbTimer <= 0) {
        live.bulbPhase = 'cut';
        live.bulbTimer = 2.2;
        world.sfx?.('click');
        if (world.emit) world.emit('blackout', {}); // prompt 24: Lights Out
      }
    } else if (live.bulbPhase === 'cut') {
      if (live.bulbTimer <= 0) {
        live.bulbPhase = 'on';
        live.bulbTimer = bulbRng.range(11, 14);
        world.sfx?.('click', 0.5);
      }
    } else {
      // 'on'
      if (live.bulbTimer <= 0) {
        live.bulbPhase = 'warn';
        live.bulbTimer = 0.4;
        world.sfx?.('fizzle');
      }
    }

    live.bulbCut = live.bulbPhase === 'cut';
    live.bulbWarn = live.bulbPhase === 'warn';
    if (live.bulbCut) {
      live.bulbLevel = 0;
    } else if (live.bulbWarn) {
      live.bulbLevel = Math.sin(world.time * 36) > 0 ? 0.75 : 0.12;
    } else {
      live.bulbLevel = 1;
    }
  }

  // ── QA Staging (L2) ─────────────────────────────────────────────────
  const qa = {
    // dirty: 200 used to stand the hero under the NERVE gauge; 560 clears it
    // (prompt 19 fix 2).
    heroX: { dirty: 560, makeover: 1240, clean: 960 },
    action: {
      heroX: 560,
      aimAt: { x: 1010, y: 700 },
      strings: [
        { x: 1200, targetY: 420, seed: 1921 },
      ],
      // The crawler is dropped here: the frame is crowded at the stairs
      // (prompt 19 fix 2).
      shadows: [
        { x: 1010, y: 720, opacity: 1, seed: 1923 },
      ],
      eggs: [
        { x: 1560, y: 520 },
      ],
    },
    states: {
      blackout(api) {
        api.holdDirector();
        api.setState('playing');
        api.placeHero(600, 'floor');
        if (api.world?.live) {
          api.world.live.forceBlackout = true;
          api.world.live.bulbCut = true;
          api.world.live.bulbLevel = 0;
        }
        api.aimAt(1070, 840);
        // Stand-off from the hero (600) is 460 px.
        const sh = api.spawn('shadow', { x: 1060, y: 850, seed: 1923 });
        api.step(0.1);
        // Half in the head-lamp cone: the cone's lower edge crosses it.
        sh.x = 1060;
        sh.y = 850;
        sh.opacity = 0.5;
        sh.freezeTimer = 0.5;
        sh.wasLit = true;
      },
      makeover(api) {
        api.holdDirector?.();
        api.placeHero(1240);
        api.step(0.5);
        boilerLit = true;
        if (api.world?.live) api.world.live.boilerLit = true;
        api.world.completeGoal?.('kick-boiler');
        api.startMakeover?.();
        api.step(3.5);
      },
    },
  };

  // ── Register Basement ────────────────────────────────────────────────
  S.rooms.register({
    id: 'basement',
    number: 13,
    act: 4,
    name: 'Basement',
    secret: true,
    art: true,
    layout,
    rules,
    makeWebs,
    makeover,
    storyObject,
    qa,

    // Head lamp customization in this room: real 34° light cone, 560px long
    headLamp: {
      spread: (34 * Math.PI) / 180,
      length: 560,
      intensity: 0.8,
    },

    onStart(world, info) {
      initBasementState(world);
      if (world?.live) {
        world.live.world = world;
      }
    },

    onUpdate(dt, world) {
      if (!world || !world.hero) return;

      updateBulb(dt, world);

      const hero = world.hero;

      // Handle boiler hot surface: climbable only while cold (dirty state)
      if ((boilerLit || world.live?.boilerLit) && hero.standingOn?.name === 'boiler-top') {
        hero.vy = -620;
        hero.vx = -280;
        hero.onGround = false;
        hero.standingOn = null;
        world.sfx?.('clang', 0.4);
      }

      // Boiler kicking interaction: hero stands at boiler door (x 1500–1560) and presses Down twice
      if (hero.onGround && hero.x >= 1500 && hero.x <= 1560 && Math.abs(hero.y - 935) < 30) {
        if (world.input?.tapped('down')) {
          boilerKicks++;
          if (boilerKicks === 1) {
            world.sfx?.('clang', 0.5);
            sootCough(world, 1530, 840, 7);
          } else if (boilerKicks >= 2) {
            // Check if room is clear: >= 85% silk and all spiders clear
            const silkClear = world.websTorn >= 0.85;
            const quota = world.rules?.quota || 14;
            const crittersClear = (world.stats?.kills >= quota) && !world.critters?.some((c) => c.alive);

            if (silkClear && crittersClear) {
              // Second kick lights the boiler and starts the makeover!
              boilerLit = true;
              if (world.live) world.live.boilerLit = true;
              world.sfx?.('roar', 0.8);
              world.completeGoal?.('kick-boiler');
            } else {
              // Before that, a cough of soot and a clang
              world.sfx?.('clang', 0.8);
              sootCough(world, 1530, 840, 7);
              boilerKicks = 0;
            }
          }
        }
      } else if (Math.abs(hero.x - 1530) > 80) {
        boilerKicks = 0;
      }

      // Garden door unbolt: a single thunk the first time the makeover's
      // "door" beat passes 0.
      const doorUnbolt = world.mk?.doorUnbolt || 0;
      if (!doorUnbolted && doorUnbolt > 0) {
        doorUnbolted = true;
        world.sfx?.('thunk');
      }
    },

    onLeave() {
      boilerKicks = 0;
      boilerLit = false;
      doorUnbolted = false;
    },
  });
})();
