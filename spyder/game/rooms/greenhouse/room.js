/* Spyder — Room 14: The Greenhouse ([LOGIC]). */
(function () {
  'use strict';
  const S = window.Spyder;
  const FLOOR = 2015;
  const WORLD_HEIGHT = 2160;
  const platform = (name, x0, x1, y, oneWay = true) => ({ name, x0, x1, y, oneWay });
  const platforms = [
    platform('floor', 0, 1920, FLOOR, false),
    platform('potting-bench', 220, 640, 1890),
    platform('left-tier-1', 60, 420, 1760), platform('left-tier-2', 60, 420, 1630), platform('left-tier-3', 60, 420, 1500),
    platform('right-tier-1', 1500, 1860, 1870), platform('right-tier-2', 1500, 1860, 1740),
    platform('right-tier-3', 1500, 1860, 1610), platform('right-tier-4', 1500, 1860, 1490),
    platform('iron-walkway', 560, 1360, 1400),
    platform('hanging-planter-a', 520, 660, 1270), platform('hanging-planter-b', 1260, 1400, 1270),
    platform('upper-gallery-left', 80, 700, 1140), platform('upper-gallery-right', 1220, 1840, 1140),
    platform('trellis-rung-1', 860, 1060, 1010), platform('trellis-rung-2', 860, 1060, 880),
    platform('trellis-rung-3', 860, 1060, 750), platform('roof-catwalk', 520, 1400, 620),
    platform('ridge-vent-ledge', 820, 1100, 490),
  ];
  const props = [
    { name: 'Lean-to glass and glazing bars', x: 280, y: 110, w: 1560, h: 1250, kind: 'window' },
    { name: 'House brick back wall and kitchen window', x: 0, y: 110, w: 300, h: 1905, kind: 'wall' },
    { name: 'Brick path', x: 0, y: FLOOR, w: 1920, h: WORLD_HEIGHT - FLOOR, kind: 'wall' },
    { name: 'Potting bench', x: 220, y: 1890, w: 420, h: 115, kind: 'furniture' },
    { name: 'Iron walkway', x: 560, y: 1400, w: 800, h: 24, kind: 'furniture' },
    { name: 'Upper gallery', x: 80, y: 1140, w: 1760, h: 42, kind: 'furniture' },
    { name: 'Vine trellis', x: 860, y: 750, w: 200, h: 260, kind: 'furniture' },
    { name: 'Roof catwalk', x: 520, y: 620, w: 880, h: 24, kind: 'furniture' },
    { name: 'Ridge vent ledge', x: 820, y: 490, w: 280, h: 24, kind: 'furniture' },
    { name: 'Green enamel grow lamp', x: 400, y: 1640, w: 70, h: 46, kind: 'light' },
  ];
  const jumperLairs = [
    { label: 'among the bench pots', surface: 'potting-bench', from: { x: 260, y: 1890 }, to: { x: 590, y: 1890 }, moves: 'walk', time: 1.2, heading: 0 },
    { label: 'left staging pots', surface: 'left-tier-1', from: { x: 100, y: 1760 }, to: { x: 390, y: 1760 }, moves: 'walk', time: 1.1, heading: 0 },
    { label: 'right staging pots', surface: 'right-tier-1', from: { x: 1530, y: 1870 }, to: { x: 1820, y: 1870 }, moves: 'walk', time: 1.1, heading: Math.PI },
    { label: 'the upper gallery', surface: 'upper-gallery-left', from: { x: 160, y: 1140 }, to: { x: 650, y: 1140 }, moves: 'walk', time: 1.2, heading: 0 },
  ];
  const lairs = [
    { x: 410, y: 720, label: 'under the glazing bar' }, { x: 940, y: 520, label: 'at the roof ridge' },
    { x: 1540, y: 800, label: 'against the glass' }, { x: 660, y: 1110, label: 'along the gallery' },
  ];
  const layout = {
    name: 'Greenhouse', act: 4, number: 14, secret: true, CEILING: 110,
    FLOOR_LINE: FLOOR, GROUND: FLOOR, worldHeight: WORLD_HEIGHT, heroStart: 960,
    bounds: { left: 40, right: 1880 }, platforms, props, jumperLairs, lairs,
    dropPoints: [360, 620, 860, 960, 1060, 1300, 1560], hoverBand: [260, 540],
    wallArea: { x0: 80, x1: 1840, y0: 120, y1: 1760 },
    window: { x: 300, y: 150, w: 1500, h: 1200 }, farRegions: [{ x: 300, y: 150, w: 1500, h: 1200 }],
    dustArea: { x: 80, y: 100, w: 1760, h: 1900 }, dustCount: 70,
  };
  const rules = {
    quota: 17, cleanPercent: 85, webGoal: 0.85,
    types: ['string', 'jumper', 'crawler', 'webWeaver'],
    spawnPattern: ['string','jumper','crawler','string','jumper','crawler','string','jumper','crawler','string','webWeaver','jumper','crawler','string','jumper','string','webWeaver'],
    maxAlive: [3, 4], spawnInterval: [3.1, 1.8], firstSpawn: 1.2,
  };
  const spiderPlan = [
    { kind: 'string', x: 620, y: 300 }, { kind: 'jumper', lair: 0 }, { kind: 'crawler', lair: 0 },
    { kind: 'string', x: 860, y: 370 }, { kind: 'jumper', lair: 1 }, { kind: 'crawler', lair: 1 },
    { kind: 'string', x: 1060, y: 440 }, { kind: 'jumper', lair: 2 }, { kind: 'crawler', lair: 2 },
    { kind: 'string', x: 1300, y: 330 }, { kind: 'webWeaver', x: 430, y: 1110 }, { kind: 'jumper', lair: 3 },
    { kind: 'crawler', lair: 3 }, { kind: 'string', x: 960, y: 500 }, { kind: 'jumper', lair: 0 },
    { kind: 'string', x: 1560, y: 410 }, { kind: 'webWeaver', x: 1500, y: 1110 },
  ];
  const markedPoints = [{ x: 300, y: 1080 }, { x: 960, y: 1080 }, { x: 1600, y: 1080 }];
  const markedTagText = 'Sleeping. Leave them be? — A.';
  const ordinaryEggPoints = [{ x: 330, y: 1828 }, { x: 700, y: 1600 }, { x: 1460, y: 1828 }, { x: 1200, y: 1380 }, { x: 980, y: 860 }];
  const potSlots = [70, 710, 690, 1210, 1230, 1850].map((x, id) => ({ id, x, y: 1118, platformY: 1140, state: 'idle', wobble: 0, timer: 0, ticked: false, vy: 0, broken: false }));

  function makeWebs() {
    const sheets = [
      [[360,190],[680,190],[660,520],[380,520]], [[760,160],[1080,160],[1060,450],[780,450]],
      [[1170,220],[1510,220],[1490,560],[1190,560]], [[420,520],[700,520],[690,820],[440,820]],
      [[1160,570],[1510,570],[1490,920],[1180,920]], [[760,580],[1110,580],[1090,900],[780,900]],
      [[160,900],[460,900],[450,1110],[180,1110]], [[1450,900],[1740,900],[1730,1110],[1470,1110]],
      [[580,1240],[850,1240],[840,1380],[600,1380]], [[1070,1180],[1320,1180],[1310,1370],[1090,1370]],
    ];
    return sheets.map((corners, i) => new S.Web({
      hub: [corners.reduce((sum, p) => sum + p[0], 0) / 4, corners.reduce((sum, p) => sum + p[1], 0) / 4],
      anchors: corners, rings: i < 6 ? 5 : 4, sheet: i < 6 ? 0.68 : 0.48, seed: 20100 + i,
    }));
  }
  function freezeMarkedSac(sac) {
    sac.marked = true; sac.nonBlocking = true; sac.age = 0; sac.hatchAt = 100000000; sac.wobble = 0;
    sac.update = function dormantUpdate() {};
  }
  function addEggs(world) {
    world.live.markedSacs = markedPoints.map((point, i) => {
      const sac = world.spawnEgg(point.x, point.y, 'wall', { seed: 21400 + i, hatchAt: 100000000 });
      freezeMarkedSac(sac);
      const art = S.rooms.get('greenhouse');
      // The furniture pass (art.drawOnFurniture) draws marked sacs once, on top of the trellis.
      sac.draw = () => {};
      return sac;
    });
    ordinaryEggPoints.forEach((point, i) => {
      const sac = world.spawnEgg(point.x, point.y, 'wall', { seed: 21500 + i, hatchAt: 24 + i * 2 });
      if (sac) sac.greenhouse = true; // art.js hides its husk and hides it in the makeover
    });
  }
  function startPotFall(pot, world) {
    if (!pot || pot.state !== 'idle') return false;
    pot.state = 'wobble'; pot.timer = 0.6; pot.wobble = 1; pot.ticked = false;
    world.sfx('clang', 0.35); return true;
  }
  function potBreak(pot, world) {
    pot.state = 'broken'; pot.broken = true; world.burst.dustPuff(pot.x, pot.y + 14, 9, 90);
  }
  function potHitByDart(dart, world) {
    for (const pot of world.live.pots) {
      if (pot.state !== 'idle') continue;
      if (S.pointSegmentDistance(pot.x, pot.y, dart.px, dart.py, dart.x, dart.y) <= 28) { startPotFall(pot, world); return true; }
    }
    return false;
  }
  function spiderNearPot(pot, c) {
    if (!c.alive || c.kind !== 'jumper') return false;
    const body = c.rig?.hitCenter?.() || { x: c.x, y: c.y };
    return Math.abs(body.x - pot.x) < 30 && body.y >= pot.platformY - 66 && body.y <= pot.platformY + 8;
  }
  function updatePots(dt, world) {
    for (const pot of world.live.pots) {
      if (pot.state === 'idle') { if (world.critters.some((c) => spiderNearPot(pot, c))) startPotFall(pot, world); continue; }
      if (pot.state === 'wobble') {
        pot.timer = Math.max(0, pot.timer - dt); pot.wobble = Math.sin((0.6 - pot.timer) * 32) * 5;
        if (!pot.ticked && pot.timer <= 0.3) { pot.ticked = true; world.sfx('clang', 0.25); }
        if (pot.timer <= 0) { pot.state = 'falling'; pot.vy = 170; }
        continue;
      }
      if (pot.state !== 'falling') continue;
      pot.vy += 1250 * dt; pot.y += pot.vy * dt;
      const hero = world.hero;
      if (Math.abs(pot.x - hero.x) < 42 && Math.abs(pot.y - (hero.y - 54)) < 48) { world.hurtHero(12); potBreak(pot, world); continue; }
      const target = world.critters.find((c) => {
        if (!c.alive || !S.countsForQuota(c)) return false;
        const body = c.rig?.hitCenter?.() || { x: c.x, y: c.y };
        return Math.abs(body.x - pot.x) < 34 && Math.abs(body.y - pot.y) < 32;
      });
      if (target) {
        target.kill(world, 'pot'); if (S.countsForQuota(target)) world.stats.kills++;
        world.award(150, pot.x, pot.y, 'Pot luck!');
        if (world.emit) world.emit('pot-kill', { critter: target }); // prompt 24: Pot Luck
        potBreak(pot, world); continue;
      }
      const floor = world.floorAt(pot.x, pot.y + 10);
      if (floor !== null && pot.y + 12 >= floor) potBreak(pot, world);
    }
  }
  function direct(dt, world) {
    const live = world.live; live.spawnTimer -= dt;
    if (live.spawnTimer > 0 || live.spawnIndex >= spiderPlan.length) return true;
    const active = world.critters.filter((c) => c.alive && S.countsForQuota(c)).length;
    const pending = world.stats.kills + active;
    if (pending >= world.rules.quota) return true;
    if (active >= Math.max(...world.rules.maxAlive)) { live.spawnTimer = 0.2; return true; }
    const spec = spiderPlan[live.spawnIndex]; const type = S.spiderTypes[spec.kind];
    if (type.canSpawn && !type.canSpawn(world)) { live.spawnTimer = 0.25; return true; }
    const opts = spec.kind === 'jumper' ? { lair: jumperLairs[spec.lair], seed: 21600 + live.spawnIndex }
      : spec.kind === 'crawler' ? { lair: lairs[spec.lair], seed: 21600 + live.spawnIndex }
        : { x: spec.x, y: spec.y, targetY: spec.y, hover: spec.kind === 'string', seed: 21600 + live.spawnIndex };
    const spider = world.spawn(spec.kind, opts);
    if (spec.kind === 'string' && spider.rig) { spider.rig.y = spec.y; spider.rig.plantAll(); spider.state = 'hovering'; }
    live.spawnIndex++; live.spawnTimer = 2.8; return true;
  }

  const makeover = {
    beats: [
      { name: 'grow-lamp', key: 'growLamp', from: 2.5, to: 3.1, ease: 'out', chime: 0.45 },
      { name: 'glass', key: 'glass', from: 3.1, to: 4.4, ease: 'inOut', chime: 0.55 },
    ],
    uniqueBeat: { key: 'plants', at: 2.8, run(mk, t) {
      mk.plants = S.clamp((t - 2.8) / 1.8, 0, 1);
      mk.glass = Math.max(mk.glass || 0, S.clamp((t - 3.1) / 1.3, 0, 1));
    } },
  };
  const storyObject = 'Found among the pots: seed packets labelled “TOMMY’S SUNFLOWERS. PLANTED 1976.”';
  const qa = {
    heroX: { dirty: 960, action: 500, makeover: 500, clean: 960 }, action: { heroX: 500, aimAt: { x: 1540, y: 1080 } },
    states: {
      upperGallery(api) { api.holdDirector(); api.placeHero(500, 'upper-gallery-left'); api.setState('playing'); },
      action(api) { api.holdDirector(); api.placeHero(500, 'upper-gallery-left'); api.setState('playing'); startPotFall(api.world.live.pots[5], api.world); api.step(0.7); },
      potImpact(api) { api.holdDirector(); api.placeHero(1850, 'right-tier-4'); api.setNerve(100); api.setState('playing'); startPotFall(api.world.live.pots[5], api.world); api.step(1.5); },
      cameraTop(api) { api.holdDirector(); api.hero.y = 0; api.hero.vy = 0; api.setState('playing'); },
      cameraBottom(api) { api.holdDirector(); api.placeHero(960, 'floor'); api.setState('playing'); },
      leftTier3(api) { api.holdDirector(); api.placeHero(400, 'left-tier-3'); api.setState('playing'); },
      rightTier4(api) { api.holdDirector(); api.placeHero(1520, 'right-tier-4'); api.setState('playing'); },
      rung1(api) { api.holdDirector(); api.placeHero(960, 'trellis-rung-1'); api.setState('playing'); },
      rung2(api) { api.holdDirector(); api.placeHero(960, 'trellis-rung-2'); api.setState('playing'); },
      rung3(api) { api.holdDirector(); api.placeHero(960, 'trellis-rung-3'); api.setState('playing'); },
      catwalk(api) { api.holdDirector(); api.placeHero(960, 'roof-catwalk'); api.setState('playing'); },
      upper(api) { api.holdDirector(); api.placeHero(500, 'upper-gallery-left'); api.setState('playing'); },
      clean(api) {
        api.holdDirector(); api.world.live.spawnIndex = spiderPlan.length; api.world.live.spawnTimer = 999;
        api.world.stats.kills = rules.quota;
        for (const critter of api.world.critters) if (!critter.marked) { critter.alive = false; critter.done = true; }
        for (const web of api.world.webs) for (const segment of web.segments) segment.alive = false;
        api.placeHero(960, 'trellis-rung-1'); api.finishMakeover(); api.setState('restored');
      },
      makeover(api) { api.holdDirector(); api.placeHero(500, 'upper-gallery-left'); api.setState('playing'); api.startMakeover(); api.step(3.8); },
    },
  };
  S.rooms.register({
    id: 'greenhouse', number: 14, act: 4, name: 'Greenhouse', secret: true, art: true,
    layout, rules, makeover, storyObject, qa, makeWebs, markedTagText,
    createLive: () => ({ pots: potSlots.map((pot) => ({ ...pot })), markedSacs: [], spawnIndex: 0, spawnTimer: 1.2 }),
    onStart(world) {
      world.live.spawnIndex = 0; world.live.spawnTimer = 1.2;
      world.live.pots = potSlots.map((pot) => ({ ...pot })); addEggs(world);
      world.on('dart', ({ dart }) => potHitByDart(dart, world));
      if (window.__spyder) window.__spyder.sacs = () => ({ spared: S.progress.data.sparedSacs, intact: world.live.markedSacs.filter((sac) => sac.alive).length });
    },
    direct,
    onUpdate(dt, world) { updatePots(dt, world); },
    onClear(world) {
      if (S.progress.data.sparedSacs === null) S.progress.setSparedSacs(world.live.markedSacs.length === 3 && world.live.markedSacs.every((sac) => sac.alive));
    },
    onLeave() { if (window.__spyder) delete window.__spyder.sacs; },
  });
})();