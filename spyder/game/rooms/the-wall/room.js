/*
 * Spyder — Room 15: The Wall (Prompt 21, [LOGIC]).
 *
 * The heart of the colony, behind the Living Room fireplace: a tall brick
 * hollow, its back wall one cliff of nests, the old hearth its floor. This is
 * not a villain's lair (STORY.md): an old grey spider sleeps in the hearth.
 *
 * This file contains ONLY the [LOGIC] sections:
 * layout data, platforms, rules, webs, makeover timing, story object, and QA
 * staging. Art and blockouts are in rooms/the-wall/art.js, and the boss is
 * lib/bosses/old-grey.js.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;

  // ── Layout constants (stage units) ──────────────────────────────────
  const CEILING = 0; // the flue rises out of frame into darkness
  const FLOOR_LINE = 935;
  const GROUND = 935;

  // The flue mouth at the top of the chimney, where dawn cracks through and
  // Old Grey climbs out.
  const FLUE = { x0: 840, x1: 1080, y: 120 };

  // The six nest pods (logic only; drawn in old-grey.js as a blockout).
  const PODS = [
    { x: 260, y: 500 },
    { x: 620, y: 540 },
    { x: 960, y: 320 },
    { x: 1300, y: 540 },
    { x: 1660, y: 500 },
    { x: 960, y: 180 }, // the large pod above the mantel
  ];

  // ── Props list for layout inspection & blockout ─────────────────────
  const props = [
    { name: 'Brick chimney hollow (Flemish bond)', x: 0, y: 0, w: 1920, h: 935, kind: 'wall' },
    { name: 'Flue rising out of frame', x: FLUE.x0, y: 0, w: FLUE.x1 - FLUE.x0, h: 140, kind: 'window' },
    { name: 'Cliff of silk', x: 180, y: 160, w: 1560, h: 540, kind: 'wall' },
    { name: 'Iron fireback with tree relief', x: 840, y: 760, w: 240, h: 175, kind: 'wall' },
    { name: 'Hearth floor', x: 0, y: GROUND, w: 1920, h: 145, kind: 'wall' },
    { name: 'Rubble step L1', x: 120, y: 820, w: 260, h: 115, kind: 'furniture' },
    { name: 'Rubble step L2', x: 300, y: 700, w: 220, h: 120, kind: 'furniture' },
    { name: 'Rubble step L3', x: 120, y: 580, w: 220, h: 120, kind: 'furniture' },
    { name: 'Ledge L', x: 460, y: 470, w: 160, h: 24, kind: 'furniture' },
    { name: 'Rubble step R1', x: 1540, y: 820, w: 260, h: 115, kind: 'furniture' },
    { name: 'Rubble step R2', x: 1400, y: 700, w: 220, h: 120, kind: 'furniture' },
    { name: 'Rubble step R3', x: 1580, y: 580, w: 220, h: 120, kind: 'furniture' },
    { name: 'Ledge R', x: 1300, y: 470, w: 160, h: 24, kind: 'furniture' },
    { name: 'Mantel beam (inside)', x: 700, y: 360, w: 520, h: 24, kind: 'furniture' },
    { name: 'Nest pod', x: PODS[0].x - 56, y: PODS[0].y - 56, w: 112, h: 112, kind: 'furniture' },
    { name: 'Nest pod', x: PODS[1].x - 56, y: PODS[1].y - 56, w: 112, h: 112, kind: 'furniture' },
    { name: 'Nest pod', x: PODS[2].x - 56, y: PODS[2].y - 56, w: 112, h: 112, kind: 'furniture' },
    { name: 'Nest pod', x: PODS[3].x - 56, y: PODS[3].y - 56, w: 112, h: 112, kind: 'furniture' },
    { name: 'Nest pod', x: PODS[4].x - 56, y: PODS[4].y - 56, w: 112, h: 112, kind: 'furniture' },
    { name: 'Nest pod (large)', x: PODS[5].x - 72, y: PODS[5].y - 72, w: 144, h: 144, kind: 'furniture' },
  ];

  // ── Platforms ───────────────────────────────────────────────────────
  // Every rise ≤ 150 px (prompt 21 Rules). The mantel is reached from either
  // ledge: rise 110, gap ≈ 80 (ledge L right edge 620 → mantel left edge 700;
  // ledge R left edge 1300 → mantel right edge 1220). Proven with the real
  // hero physics in checks.mjs.
  const platforms = [
    { name: 'floor', x0: 0, x1: 1920, y: GROUND, oneWay: false },
    { name: 'rubble-l1', x0: 120, x1: 380, y: 820, oneWay: true },
    { name: 'rubble-l2', x0: 300, x1: 520, y: 700, oneWay: true },
    { name: 'rubble-l3', x0: 120, x1: 340, y: 580, oneWay: true },
    { name: 'ledge-l', x0: 460, x1: 620, y: 470, oneWay: true },
    { name: 'rubble-r1', x0: 1540, x1: 1800, y: 820, oneWay: true },
    { name: 'rubble-r2', x0: 1400, x1: 1620, y: 700, oneWay: true },
    { name: 'rubble-r3', x0: 1580, x1: 1800, y: 580, oneWay: true },
    { name: 'ledge-r', x0: 1300, x1: 1460, y: 470, oneWay: true },
    { name: 'mantel', x0: 700, x1: 1220, y: 360, oneWay: true },
  ];

  const dropPoints = [200, 480, 760, 1040, 1320, 1600];
  const lairs = PODS.map((p) => ({ x: p.x, y: p.y, label: 'nest pod' }));

  const layout = {
    name: 'The Wall',
    act: 4,
    number: 15,
    secret: true,
    CEILING,
    FLOOR_LINE,
    GROUND,
    heroStart: 400, // the hero steps off the hearth, clear of the sleeping boss
    bounds: { left: 40, right: 1880 },
    platforms,
    props,
    dropPoints,
    hoverBand: [220, 520],
    lairs,
    wallArea: { x0: 40, x1: 1880, y0: 0, y1: FLOOR_LINE },
    farRegions: [{ x: FLUE.x0, y: 0, w: FLUE.x1 - FLUE.x0, h: 140 }],
    lookout: { x: 960, y: 300 },
  };

  // ── Rules (L1/L2) ────────────────────────────────────────────────────
  // No ordinary spawns table: the boss drives the spawns (old-grey.js). The
  // six pods are the room's "job" (quota 6), so the work order reads
  // "The nests — 0 / 6". Clean threshold 85 % silk.
  const rules = {
    quota: 6,
    webGoal: 0.85,
    boss: 'old-grey',
    types: [],
    spawnPattern: [],
  };

  // ── Webs: 8 thick sheets across the flue and between the pods ────────
  function makeWebs() {
    return [
      new S.Web({ hub: [960, 80], anchors: [[820, 40], [1100, 40], [1080, 140], [840, 140]], rings: 5, sheet: 0.7, seed: 2151 }),
      new S.Web({ hub: [300, 380], anchors: [[200, 320], [400, 320], [380, 440], [220, 440]], rings: 5, sheet: 0.7, seed: 2152 }),
      new S.Web({ hub: [540, 420], anchors: [[440, 360], [640, 360], [620, 480], [460, 480]], rings: 4, sheet: 0.7, seed: 2153 }),
      new S.Web({ hub: [800, 300], anchors: [[700, 240], [900, 240], [880, 360], [720, 360]], rings: 4, sheet: 0.7, seed: 2154 }),
      new S.Web({ hub: [1120, 300], anchors: [[1020, 240], [1220, 240], [1200, 360], [1040, 360]], rings: 4, sheet: 0.7, seed: 2155 }),
      new S.Web({ hub: [1380, 420], anchors: [[1280, 360], [1480, 360], [1460, 480], [1300, 480]], rings: 4, sheet: 0.7, seed: 2156 }),
      new S.Web({ hub: [1620, 380], anchors: [[1520, 320], [1720, 320], [1700, 440], [1540, 440]], rings: 5, sheet: 0.7, seed: 2157 }),
      new S.Web({ hub: [960, 620], anchors: [[860, 560], [1060, 560], [1040, 680], [880, 680]], rings: 4, sheet: 0.7, seed: 2158 }),
    ];
  }

  // ── Makeover: the light grows, the silk falls, the portrait is revealed ─
  const makeover = {
    beats: [
      { name: 'silk', key: 'silk', from: 3.0, to: 3.8, ease: 'out', chime: 0.5 },
      { name: 'portrait', key: 'portrait', from: 3.6, to: 4.4, ease: 'out', chime: 0.6 },
    ],
    uniqueBeat: {
      key: 'silk',
      at: 3.0,
      run(mk, t, fx) {
        if (t >= 3.0) mk.silkFall = S.clamp((t - 3.0) / 0.8, 0, 1);
        if (t >= 3.6) mk.portrait = S.clamp((t - 3.6) / 0.8, 0, 1);
        void fx;
      },
    },
  };

  // ── Story Object (STORY.md row 15) ──────────────────────────────────
  const storyObject = 'Behind the last nest, the whole family portrait — four of them. The boy holds her hand.';

  // ── QA Staging ───────────────────────────────────────────────────────
  const qa = {
    heroX: { dirty: 400, makeover: 960, clean: 960 },
    action: {
      heroX: 400,
      aimAt: { x: 960, y: 320 },
      kills: 2,
      score: 1500,
      hatchlings: [
        { x: 900, seed: 2111 },
        { x: 1500, seed: 2112 },
      ],
      crawlers: [
        { lair: { x: 620, y: 540 }, seed: 2113 },
      ],
    },
    states: {
      // Phase 1 with three pods left (health 75: 3 pods already gone).
      nests(api) {
        api.setState('playing');
        api.holdDirector();
        api.placeHero(400, 'floor');
        api.aimAt(960, 320);
        const b = api.world.boss;
        if (b) {
          b.phase = 'nests';
          b.currentPhaseIndex = 0;
          b.health = 75;
          b.pods.forEach((p, i) => {
            if (i < 3) {
              p.alive = false;
              p.dead = true;
            }
          });
          b.podHatchTimer = 6;
          b.podCrawlerTimer = 14;
        }
        api.step(0.1);
      },
      // Phase 2, a sweep telegraph mid-way across a rubble level.
      wake(api) {
        api.setState('playing');
        api.holdDirector();
        api.placeHero(400, 'floor');
        api.aimAt(960, 360);
        const b = api.world.boss;
        if (b) {
          b.enterPhase('wake');
          b.phase = 'wake';
          b.currentPhaseIndex = 1;
          b.health = 45;
          b.pods.forEach((p) => {
            p.alive = false;
            p.dead = true;
          });
          b.x = 960;
          b.y = 820;
          b.walkX = 960;
          b.sweep = { platform: { x0: 120, x1: 380, y: 820 }, x0: 120, x1: 380, t: 0.45 };
        }
        api.step(0.1);
      },
      // Phase 2, settling with the amber under-glow exposed.
      settle(api) {
        api.setState('playing');
        api.holdDirector();
        api.placeHero(600, 'floor');
        api.aimAt(960, 420);
        const b = api.world.boss;
        if (b) {
          b.enterPhase('wake');
          b.phase = 'wake';
          b.currentPhaseIndex = 1;
          b.health = 40;
          b.pods.forEach((p) => {
            p.alive = false;
            p.dead = true;
          });
          b.x = 960;
          b.y = 935;
          b.settling = true;
          b.settleTimer = 0.6;
        }
        api.step(0.1);
      },
      // Phase 3, dawn shafts and a brick mid-fall.
      light(api) {
        api.setState('playing');
        api.holdDirector();
        api.placeHero(700, 'floor');
        api.aimAt(960, 200);
        const b = api.world.boss;
        if (b) {
          b.enterPhase('light');
          b.phase = 'light';
          b.currentPhaseIndex = 2;
          b.health = 20;
          b.pods.forEach((p) => {
            p.alive = false;
            p.dead = true;
          });
          b.x = 960;
          b.y = 400;
          b.climbPhase = 1;
          b.bricks = [{ x: 900, y: 320, t: 0.4, state: 'falling', vy: 0 }];
        }
        api.step(0.1);
      },
      // The defeat stream: Old Grey climbing, hatchlings streaming after it.
      leaving(api) {
        api.setState('playing');
        api.holdDirector();
        api.placeHero(700, 'floor');
        api.aimAt(960, 120);
        api.spawn('hatchling', { x: 800, y: 600, seed: 2121 });
        api.spawn('hatchling', { x: 1100, y: 500, seed: 2122 });
        const b = api.world.boss;
        if (b) {
          b.phase = 'light';
          b.pods.forEach((p) => {
            p.alive = false;
            p.dead = true;
          });
          b.health = 0;
          b.die(api.world);
          b._leaveStartY = 935;
          b.deathTimer = 1.2;
          b.y = 480;
        }
        api.step(0.1);
      },
    },
  };

  // The standard work-order labels, restored when the player leaves this room.
  const DEFAULT_SPIDERS_LABEL = 'Spiders';
  const DEFAULT_WEBS_LABEL = 'Webs torn down';
  const WALL_SPIDERS_LABEL = 'The nests';
  const WALL_WEBS_LABEL = 'Silk';

  function setWorkOrderLabels(spiders, webs) {
    const spidersLabel = document.querySelector('[data-spiders]')?.previousElementSibling;
    const websLabel = document.querySelector('[data-webs]')?.previousElementSibling;
    if (spidersLabel) spidersLabel.textContent = spiders;
    if (websLabel) websLabel.textContent = webs;
  }

  // ── Register The Wall ────────────────────────────────────────────────
  S.rooms.register({
    id: 'the-wall',
    number: 15,
    act: 4,
    name: 'The Wall',
    secret: true,
    art: true,
    layout,
    rules,
    makeWebs,
    makeover,
    storyObject,
    qa,

    // The boss drives the spawns; the default director never runs.
    direct() {
      return true;
    },

    onStart(world, info) {
      if (world && world.live) world.live.world = world;
      setWorkOrderLabels(WALL_SPIDERS_LABEL, WALL_WEBS_LABEL);
      // The makeover, clean and results frames show the room after the fight:
      // the boss has already climbed out, so hide it for those QA states.
      const noBoss = info && ['makeover', 'clean', 'results'].includes(info.qa);
      if (noBoss && world && world.boss) {
        world.boss.done = true;
        world.boss.alive = false;
      }
    },

    onLeave() {
      setWorkOrderLabels(DEFAULT_SPIDERS_LABEL, DEFAULT_WEBS_LABEL);
    },
  });
})();
