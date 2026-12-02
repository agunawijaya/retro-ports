/* Spyder — ending definitions, story staging, and scrapbook art blockouts. */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;

  function panel(caption, hand, draw) {
    return { caption, hand, draw };
  }

  // ART: blockout - flat panel background primitive
  function background(g, color) {
    g.fillStyle = color;
    g.fillRect(0, 0, 900, 500);
  }

  // ART: blockout - ending hero placement
  function hero(g, x, y, scale = 1, headTilt = 0) {
    S.cutsceneArt.drawHeroBackSilhouette(g, {
      x, y, scale, headTilt, mode: 'back', showWeapon: false,
    });
  }

  // ART: blockout - ending house and window states
  function house(g, x, y, scale, windows) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.fillStyle = P.taupe;
    g.fillRect(0, 120, 500, 270);
    g.fillStyle = P.walnut;
    g.beginPath();
    g.moveTo(-35, 125);
    g.lineTo(250, 0);
    g.lineTo(535, 125);
    g.closePath();
    g.fill();
    g.fillStyle = P.oak;
    g.fillRect(210, 270, 80, 120);
    const lit = (name) => windows === 'all' || (windows === 'B' && name !== 'attic') || (windows === 'A' && name === 'attic');
    for (const [name, wx, wy] of [['left', 65, 190], ['right', 365, 190], ['lower-left', 65, 295], ['lower-right', 365, 295]]) {
      g.fillStyle = lit(name) ? P.dawn : P.umber;
      g.fillRect(wx, wy, 70, 65);
    }
    g.fillStyle = lit('attic') ? P.amber : P.umber;
    g.beginPath();
    g.arc(250, 105, 34, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // ART: blockout - crayon Helper drawing
  function crayonHelper(g, x, y, scale = 1) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.strokeStyle = P.jumpsuit;
    g.lineWidth = 12;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, -65, 35, 0, Math.PI * 2);
    g.moveTo(0, -30);
    g.lineTo(0, 65);
    g.moveTo(0, 0);
    g.lineTo(-55, 35);
    g.moveTo(0, 0);
    g.lineTo(55, 35);
    g.moveTo(0, 65);
    g.lineTo(-35, 120);
    g.moveTo(0, 65);
    g.lineTo(35, 120);
    g.stroke();
    g.strokeStyle = P.gear;
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(48, 35);
    g.quadraticCurveTo(110, 50, 105, 120);
    g.stroke();
    g.restore();
  }

  // ART: blockout - tartan biscuit tin and ribboned sacs
  function biscuitTin(g, x, y, scale = 1, open = true) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.fillStyle = P.rust;
    g.fillRect(-105, -45, 210, 110);
    g.strokeStyle = P.linen;
    g.lineWidth = 5;
    for (let tx = -75; tx <= 75; tx += 50) {
      g.beginPath();
      g.moveTo(tx, -45);
      g.lineTo(tx, 65);
      g.stroke();
    }
    g.fillStyle = P.brass;
    g.fillRect(-112, -55, 224, 16);
    if (open) {
      for (const sx of [-58, 0, 58]) {
        g.fillStyle = P.eggSac;
        g.beginPath();
        g.ellipse(sx, -54, 25, 35, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = P.plum;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(sx - 23, -53);
        g.lineTo(sx + 23, -53);
        g.stroke();
      }
      g.fillStyle = P.rust;
      g.fillRect(-112, -110, 224, 15);
    }
    g.restore();
  }

  // ART: blockout - clean panel 1, dawn key and gloved hand
  function drawCleanPanel1Blockout(g) {
    background(g, P.dawn);
    g.fillStyle = P.walnut;
    g.fillRect(500, 35, 300, 405);
    g.fillStyle = P.oak;
    g.fillRect(0, 385, 900, 115);
    g.strokeStyle = P.plum;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(510, 90);
    g.quadraticCurveTo(590, 145, 555, 230);
    g.stroke();
    g.fillStyle = P.gear;
    g.fillRect(315, 190, 190, 90);
    g.fillStyle = P.jumpsuit;
    g.fillRect(100, 205, 230, 65);
    g.strokeStyle = P.brass;
    g.lineWidth = 15;
    g.beginPath();
    g.arc(550, 225, 30, 0, Math.PI * 2);
    g.moveTo(575, 245);
    g.lineTo(635, 305);
    g.lineTo(665, 275);
    g.stroke();
  }

  // ART: blockout - clean panel 2, hero on the porch at dawn
  function drawCleanPanel2Blockout(g) {
    background(g, P.sky);
    g.fillStyle = P.taupe;
    g.fillRect(0, 280, 900, 220);
    g.fillStyle = P.oak;
    g.fillRect(0, 320, 900, 75);
    g.fillStyle = P.linen;
    for (let x = 40; x < 900; x += 170) g.fillRect(x, 245, 60, 45);
    hero(g, 450, 435, 1.35);
  }

  // ART: blockout - clean panel 3, postcard on the step
  function drawCleanPanel3Blockout(g) {
    background(g, P.oak);
    g.strokeStyle = P.walnut;
    g.lineWidth = 5;
    for (let y = 50; y < 500; y += 85) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(900, y);
      g.stroke();
    }
    g.fillStyle = P.bone;
    g.fillRect(235, 80, 430, 275);
    g.fillStyle = P.rust;
    g.fillRect(580, 105, 50, 55);
    g.fillStyle = P.umber;
    g.font = '700 42px Caveat, cursive';
    g.textAlign = 'center';
    g.fillText('Welcome home, Tommy.', 450, 245);
  }

  // ART: blockout - clean panel 4 version A, one attic light
  function drawCleanPanel4ABlockout(g) {
    background(g, P.sky);
    house(g, 385, 55, 0.9, 'A');
    hero(g, 250, 445, 1.35, -0.18);
  }

  // ART: blockout - clean panel 4 version B, dark attic and warm windows
  function drawCleanPanel4BBlockout(g) {
    background(g, P.sky);
    house(g, 385, 55, 0.9, 'B');
    hero(g, 250, 445, 1.35, -0.08);
  }

  // ART: blockout - Helper panel 1, last scrapbook page and crayon drawing
  function drawHelperPanel1Blockout(g) {
    background(g, P.walnut);
    g.fillStyle = P.bone;
    g.fillRect(115, 45, 320, 385);
    g.fillRect(465, 45, 320, 385);
    g.fillStyle = P.linen;
    g.fillRect(440, 45, 20, 385);
    crayonHelper(g, 275, 235, 1.05);
    g.strokeStyle = P.taupe;
    g.lineWidth = 4;
    g.strokeRect(515, 100, 220, 250);
  }

  // ART: blockout - Helper panel 2, revealed Thomas portrait
  function drawHelperPanel2Blockout(g) {
    background(g, P.umber);
    g.fillStyle = P.bone;
    g.fillRect(190, 30, 520, 420);
    g.fillStyle = P.jumpsuit;
    g.fillRect(300, 265, 300, 150);
    g.fillStyle = P.linen;
    g.beginPath();
    g.arc(450, 185, 105, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = P.walnut;
    g.beginPath();
    g.arc(450, 150, 108, Math.PI, Math.PI * 2);
    g.fill();
    g.strokeStyle = P.taupe;
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(355, 145);
    g.lineTo(370, 205);
    g.moveTo(545, 145);
    g.lineTo(530, 205);
    g.stroke();
    g.fillStyle = P.umber;
    g.beginPath();
    g.arc(415, 190, 7, 0, Math.PI * 2);
    g.arc(485, 190, 7, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = P.rust;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(450, 215, 35, 0.25, Math.PI - 0.25);
    g.stroke();
  }

  // ART: blockout - Helper panel 3, dark hall and two-note whistle
  function drawHelperPanel3Blockout(g) {
    background(g, P.umber);
    g.fillStyle = P.walnut;
    g.fillRect(80, 45, 230, 390);
    g.fillRect(590, 45, 230, 390);
    g.fillStyle = P.soot;
    g.fillRect(0, 400, 900, 100);
    hero(g, 450, 440, 1.35);
    g.strokeStyle = P.dawn;
    g.lineWidth = 6;
    g.beginPath();
    g.arc(515, 170, 25, -0.8, 0.8);
    g.arc(555, 140, 35, -0.8, 0.8);
    g.stroke();
  }

  // ART: blockout - Helper panel 4, every window lit at the gate
  function drawHelperPanel4Blockout(g) {
    background(g, P.dawn);
    house(g, 200, 35, 1, 'all');
    g.strokeStyle = P.walnut;
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(80, 500);
    g.lineTo(80, 315);
    g.lineTo(210, 390);
    g.moveTo(820, 500);
    g.lineTo(820, 315);
    g.lineTo(690, 390);
    g.stroke();
  }

  // ART: blockout - live panel 1, carrying the open biscuit tin
  function drawLivePanel1Blockout(g) {
    background(g, P.sky);
    g.fillStyle = P.moss;
    g.fillRect(0, 310, 900, 190);
    hero(g, 260, 440, 1.25);
    biscuitTin(g, 590, 300, 1.1, true);
  }

  // ART: blockout - live panel 2, placing the tin in the hedge
  function drawLivePanel2Blockout(g) {
    background(g, P.sky);
    g.fillStyle = P.moss;
    g.fillRect(0, 275, 900, 225);
    for (let x = 20; x < 900; x += 105) {
      g.beginPath();
      g.arc(x, 275, 85, 0, Math.PI * 2);
      g.fill();
    }
    hero(g, 270, 445, 1.15);
    biscuitTin(g, 650, 365, 0.85, true);
  }

  // ART: blockout - live panel 1 hooded, hero face in hood shadow
  function drawLivePanel1HoodedBlockout(g) {
    background(g, P.sky);
    g.fillStyle = P.moss;
    g.fillRect(0, 310, 900, 190);
    S.cutsceneArt.drawHeroBackSilhouette(g, { x: 260, y: 440, scale: 1.25, mode: 'hood-shadow', showWeapon: false });
    biscuitTin(g, 590, 300, 1.1, true);
  }

  // ART: blockout - live panel 2 hooded, hero face in hood shadow
  function drawLivePanel2HoodedBlockout(g) {
    background(g, P.sky);
    g.fillStyle = P.moss;
    g.fillRect(0, 275, 900, 225);
    for (let x = 20; x < 900; x += 105) {
      g.beginPath();
      g.arc(x, 275, 85, 0, Math.PI * 2);
      g.fill();
    }
    S.cutsceneArt.drawHeroBackSilhouette(g, { x: 270, y: 445, scale: 1.15, mode: 'hood-shadow', showWeapon: false });
    biscuitTin(g, 650, 365, 0.85, true);
  }

  // ART: blockout - live panel 3, spring dew webs in the hedge
  function drawLivePanel3Blockout(g) {
    background(g, P.dawn);
    house(g, 490, 45, 0.7, 'all');
    g.fillStyle = P.moss;
    g.fillRect(0, 315, 900, 185);
    g.strokeStyle = P.silk;
    g.lineWidth = 3;
    for (const x of [150, 350, 550]) {
      g.beginPath();
      g.arc(x, 360, 70, 0, Math.PI * 2);
      for (let a = 0; a < 6; a++) {
        g.moveTo(x, 360);
        g.lineTo(x + Math.cos(a * Math.PI / 3) * 70, 360 + Math.sin(a * Math.PI / 3) * 70);
      }
      g.stroke();
    }
    g.fillStyle = P.bone;
    for (let x = 90; x < 700; x += 55) g.fillRect(x, 330 + (x % 4) * 18, 7, 7);
  }

  // ART: blockout - live panel 4, Agatha's note pinned to the tin
  function drawLivePanel4Blockout(g) {
    background(g, P.oak);
    biscuitTin(g, 450, 340, 1.35, false);
    g.fillStyle = P.bone;
    g.fillRect(185, 55, 530, 220);
    g.fillStyle = P.brass;
    g.beginPath();
    g.arc(450, 65, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = P.umber;
    g.font = '700 38px Caveat, cursive';
    g.textAlign = 'center';
    g.fillText('They only wanted somewhere warm.', 450, 145);
    g.fillText('So did I.', 450, 205);
  }

  const cleanPanels = [
    panel('Every room. Every corner.', false, S.endingArt?.clean1 || drawCleanPanel1Blockout),
    panel('Dawn on Ashworth Lane.', false, S.endingArt?.clean2 || drawCleanPanel2Blockout),
    panel('Welcome home, Tommy.', true, S.endingArt?.clean3 || drawCleanPanel3Blockout),
    panel("He doesn't understand it. Not yet.", false, S.endingArt?.clean4A || drawCleanPanel4ABlockout),
  ];
  const cleanBPanels = cleanPanels.slice(0, 3).concat([
    panel('Some of it is coming back.', false, S.endingArt?.clean4B || drawCleanPanel4BBlockout),
  ]);
  const helperPanels = [
    panel('The last page was empty.', false, S.endingArt?.helper1 || drawHelperPanel1Blockout),
    panel('Thomas Ashworth. The Helper.', false, S.endingArt?.helper2 || drawHelperPanel2Blockout),
    panel('Two notes. She taught him those.', false, S.endingArt?.helper3 || drawHelperPanel3Blockout),
    panel('Thank you for staying, Aggie.', true, S.endingArt?.helper4 || drawHelperPanel4Blockout),
  ];
  const livePanels = [
    panel('Three, asleep. A biscuit tin.', false, S.endingArt?.live1 || drawLivePanel1Blockout),
    panel('Somewhere warm. Outside.', false, S.endingArt?.live2 || drawLivePanel2Blockout),
    panel('Webs in the hedge. None in the house.', false, S.endingArt?.live3 || drawLivePanel3Blockout),
    panel('They only wanted somewhere warm. So did I.', true, S.endingArt?.live4 || drawLivePanel4Blockout),
  ];
  const liveHoodedPanels = [
    panel('Three, asleep. A biscuit tin.', false, S.endingArt?.live1Hooded || drawLivePanel1HoodedBlockout),
    panel('Somewhere warm. Outside.', false, S.endingArt?.live2Hooded || drawLivePanel2HoodedBlockout),
    panel('Webs in the hedge. None in the house.', false, S.endingArt?.live3 || drawLivePanel3Blockout),
    panel('They only wanted somewhere warm. So did I.', true, S.endingArt?.live4 || drawLivePanel4Blockout),
  ];

  S.cutscenes.register({ id: 'ending-clean', title: 'The house is clean', kicker: 'Ending · The house is clean', panels: cleanPanels, ending: true, variant: 'A' });
  S.cutscenes.register({ id: 'ending-clean-b', title: 'The house is clean', kicker: 'Ending · After The Wall', panels: cleanBPanels, ending: true, memoryId: 'ending-clean', variant: 'B' });
  S.cutscenes.register({ id: 'ending-helper', title: 'The Helper remembers', kicker: 'Ending · The Helper remembers', panels: helperPanels, ending: true, whistlePanel: 2 });
  S.cutscenes.register({ id: 'ending-live', title: 'Let them live', kicker: 'Epilogue · Let them live', panels: livePanels, ending: true, variant: 'open' });
  S.cutscenes.register({ id: 'ending-live-hooded', title: 'Let them live', kicker: 'Epilogue · Let them live', panels: liveHoodedPanels, ending: true, memoryId: 'ending-live', variant: 'hooded' });

  function endingId(id) {
    const key = String(id || '').replace(/^ending-/, '');
    return `ending-${key}`;
  }

  function countLore(progress = S.progress) {
    return S.rooms.HOUSE.filter((room) => room.number <= 12 && progress.isLoreFound(room.id)).length;
  }

  function stageStory({ lore = 0, spared = null, wall = false } = {}) {
    const progress = S.progress;
    progress.reset();
    if (wall) {
      for (const room of S.rooms.built()) {
        if (room.id !== 'the-wall') {
          progress.recordClear(room.id, { score: 1, bestCombo: 1, untouched: true, time: 1 });
        }
      }
      progress.grantKeys();
    }
    const rooms = S.rooms.HOUSE.filter((room) => room.number <= 12);
    for (const room of rooms.slice(0, S.clamp(Math.floor(lore), 0, 12))) progress.recordLore(room.id);
    if (typeof spared === 'boolean') progress.setSparedSacs(spared);
    progress.save();
    return { lore: countLore(progress), sparedSacs: progress.data.sparedSacs, wallReady: S.rooms.statusOf('the-wall', progress) === 'open' };
  }

  // ART: blockout - scrapbook Helper page mounts
  function drawScrapbookPageArt(canvas, kind) {
    if (!canvas) return;
    if (kind === 'portrait' && S.endingArt?.scrapbookPortrait) return S.endingArt.scrapbookPortrait(canvas);
    if (kind !== 'portrait' && S.endingArt?.scrapbookDrawing) return S.endingArt.scrapbookDrawing(canvas);
    canvas.width = 720;
    canvas.height = 540;
    const g = canvas.getContext('2d');
    g.fillStyle = P.linen;
    g.fillRect(0, 0, 720, 540);
    const source = S.makeCanvas(900, 500);
    const sg = source.getContext('2d');
    if (kind === 'portrait') drawHelperPanel2Blockout(sg);
    else {
      background(sg, P.bone);
      crayonHelper(sg, 450, 230, 1.35);
    }
    g.drawImage(source, 0, 70, 720, 400);
  }

  S.endings = {
    play: (id, variant, onDone) => {
      if (typeof variant === 'function') {
        onDone = variant;
        variant = null;
      }
      const eid = endingId(id);
      if (eid === 'ending-live' && variant == null) {
        variant = S.progress.hasSeenEnding('ending-helper') ? 'open' : 'hooded';
      }
      return S.cutscenes.play(eid, onDone, variant);
    },
    showPanel: (id, n, variant) => S.cutscenes.showPanel(endingId(id), n, variant),
    countLore,
    allLoreFound: (progress) => countLore(progress) === 12,
    stageStory,
    drawScrapbookPageArt,
  };
})();
