/*
 * Spyder — The Scrapbook Screen.
 *
 * An old cloth-bound album:
 *   - Cover: faded green cloth with paper label "For Tommy", counter "Found X of 12".
 *   - 12 double pages, one per room in house order.
 *   - A 13th double page, "The Helper", after that ending has been seen.
 *   - Real DOM text in Caveat (handwriting) and Special Elite (typewriter).
 *   - Keyboard navigation (arrows / A-D / click corners / Esc).
 *   - Painted mounts for story objects, lore items, and empty photo corners.
 *   - Optional Memories page after the Helper spread if Spyder.cutscenes exists.
 */
(function () {
  'use strict';

  const S = window.Spyder;
  const P = S.palette;
  const rawPaint = S.paint;
  const paint = Object.assign({}, rawPaint, {
    paintShape(ctx, pts, opts = {}) {
      const baseColor = opts.color || S.mixHex(opts.light || P.bone, opts.shadow || P.walnut, 0.45);
      const ang = opts.angle != null ? opts.angle : -0.9;
      rawPaint.paintShape(ctx, pts, {
        color: baseColor,
        lightDir: { x: Math.cos(ang), y: Math.sin(ang) },
        light: typeof opts.light === 'number' ? opts.light : 0.22,
        shadow: typeof opts.shadow === 'number' ? opts.shadow : 0.32,
        strokes: opts.strokes || 55,
        strokeSize: 0.38,
        wobble: opts.wobble != null ? opts.wobble : 0.8,
        seed: opts.seed || 7,
        rim: 0,
        innerShadow: 0,
      });
      if (opts.stroke) {
        ctx.save();
        rawPaint.wobblyPath(ctx, pts, {
          wobble: opts.wobble != null ? opts.wobble : 0.8,
          seed: opts.seed || 7,
        });
        ctx.strokeStyle = opts.stroke;
        ctx.lineWidth = opts.strokeWidth || 1;
        ctx.stroke();
        ctx.restore();
      }
    },
  });
  const INK_BLUE = '#3b2a6a';

  // Verbatim data from STORY.md
  const ROOM_PAGES = [
    {
      roomId: 'front-porch',
      number: 1,
      name: 'Front Porch',
      storyObjectText: 'The name above the door: Ashworth.',
      loreId: 'postcard',
      loreText: 'A postcard from abroad, 1977: "Tell Tommy we\'ll be back for Christmas. — E."',
    },
    {
      roomId: 'living-room',
      number: 2,
      name: 'Living Room',
      storyObjectText: 'Found on the dresser: a family photo, standing up again.',
      loreId: 'tin-whistle',
      loreText: 'A child\'s tin whistle in the sofa cushions; a label in A.\'s hand: "Ours. Practise!"',
    },
    {
      roomId: 'family-room',
      number: 3,
      name: 'Family Room',
      storyObjectText: 'On the television: a home movie. A child waves at whoever is filming.',
      loreId: 'cassette',
      loreText: 'A cassette: "Tommy, 7 — singing"',
    },
    {
      roomId: 'kitchen',
      number: 4,
      name: 'Kitchen',
      storyObjectText: 'On the fridge: a recipe card, in a hand you almost know.',
      loreId: 'shopping-list',
      loreText: 'A shopping list in A.\'s hand, 1981: "spider spray ×6, new torch bulbs, apples"',
    },
    {
      roomId: 'dining-room',
      number: 5,
      name: 'Dining Room',
      storyObjectText: "Place cards for six. One says 'A.' — her chair was never pulled out.",
      loreId: 'cracker-crown',
      loreText: 'A Christmas cracker crown, never worn, in a drawer: "Christmas 1977 — kept for when they\'re home"',
    },
    {
      roomId: 'downstairs-bathroom',
      number: 6,
      name: 'Downstairs Bathroom',
      storyObjectText: "In the mirror, written in old steam: 'Thomas was here.'",
      loreId: 'plaster-tin',
      loreText: 'A sticking plaster tin with a drawn spider and a cross through it',
    },
    {
      roomId: 'upstairs-hallway',
      number: 7,
      name: 'Upstairs Hallway',
      storyObjectText: 'On a door frame: Thomas, measured every birthday. The marks stop at eight.',
      loreId: 'key-on-ribbon',
      loreText: 'A key on a ribbon: "Tommy\'s room — keep it as it is"',
    },
    {
      roomId: 'master-bedroom',
      number: 8,
      name: 'Master Bedroom',
      storyObjectText: "On the dressing table: Arthur and Eleanor's wedding photograph, 1968.",
      loreId: 'thin-letter',
      loreText: 'A thin letter, 1984: "We can\'t come this year either. I\'m so sorry, Aggie."',
    },
    {
      roomId: 'kids-bedroom',
      number: 9,
      name: 'Kid\'s Bedroom',
      storyObjectText: "Above the desk: Thomas's drawing of his family — and of someone in an orange suit.",
      loreId: 'second-drawing',
      loreText: 'A second drawing, older-looking, in an adult hand copying the child\'s: "So I don\'t forget him."',
    },
    {
      roomId: 'study',
      number: 10,
      name: 'Study',
      storyObjectText: "Eleanor's diary: 'Thomas says the Helper will come back one day and make the house safe.'",
      loreId: 'folded-will',
      loreText: 'A will, folded small: "To the Helper."',
    },
    {
      roomId: 'upstairs-bathroom',
      number: 11,
      name: 'Upstairs Bathroom',
      storyObjectText: "Four toothbrushes in a cup. One has a strip of tape on it: 'A.'",
      loreId: 'hairbrush',
      loreText: 'A hairbrush with grey hair, and a note: "Getting slower. They\'re getting bolder."',
    },
    {
      roomId: 'attic',
      number: 12,
      name: 'Attic',
      storyObjectText: "In the nest, an old torch. Engraved on it: 'A. Ashworth'. She was the one who tried before you.",
      loreId: 'hand-drawn-map',
      loreText: 'A hand-drawn map of the house with every room crossed out but one: Tommy\'s',
    },
  ];

  // ── Painted Scrapbook Mounts & Story Objects ────────────────────────────

  function prepareHiDpiMount(canvas) {
    const logicalW = 160;
    const logicalH = 120;
    if (canvas.width !== 480 || canvas.height !== 360) {
      canvas.width = 480;
      canvas.height = 360;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(3, 0, 0, 3, 0, 0);
    ctx.clearRect(0, 0, logicalW, logicalH);
    return { ctx, w: logicalW, h: logicalH };
  }

  // Paint four triangular paper photo-corner mounts around a rectangle (x, y, rw, rh)
  function drawPhotoCorners(ctx, x, y, rw, rh, size) {
    const s = size || 16;
    const corners = [
      // Top-left
      { ox: x - 1, oy: y - 1, dx: 1, dy: 1 },
      // Top-right
      { ox: x + rw + 1, oy: y - 1, dx: -1, dy: 1 },
      // Bottom-left
      { ox: x - 1, oy: y + rh + 1, dx: 1, dy: -1 },
      // Bottom-right
      { ox: x + rw + 1, oy: y + rh + 1, dx: -1, dy: -1 },
    ];

    for (const c of corners) {
      ctx.save();
      // Subtle cast shadow under diagonal pocket lip
      ctx.strokeStyle = S.rgba(P.soot, 0.36);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(c.ox + c.dx * s, c.oy + c.dy * 1.5);
      ctx.lineTo(c.ox + c.dx * 1.5, c.oy + c.dy * s);
      ctx.stroke();

      // Corner paper pocket triangle in rich umber/walnut
      const grad = ctx.createLinearGradient(c.ox, c.oy, c.ox + c.dx * s, c.oy + c.dy * s);
      grad.addColorStop(0, P.umber);
      grad.addColorStop(1, P.walnut);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(c.ox, c.oy);
      ctx.lineTo(c.ox + c.dx * s, c.oy);
      ctx.lineTo(c.ox, c.oy + c.dy * s);
      ctx.closePath();
      ctx.fill();

      // Fine gold-brass/linen embossed bevel line inside the corner mount
      ctx.strokeStyle = S.rgba(P.brass, 0.48);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(c.ox + c.dx * (s - 2.5), c.oy + c.dy * 1.5);
      ctx.lineTo(c.ox + c.dx * 1.5, c.oy + c.dy * (s - 2.5));
      ctx.stroke();

      // Tiny slit marks where corner tab tucks into album paper
      ctx.strokeStyle = S.rgba(P.soot, 0.45);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(c.ox + c.dx * (s - 1), c.oy - c.dy * 1.5);
      ctx.lineTo(c.ox + c.dx * (s + 2), c.oy + c.dy * 1.5);
      ctx.moveTo(c.ox - c.dx * 1.5, c.oy + c.dy * (s - 1));
      ctx.lineTo(c.ox + c.dx * 1.5, c.oy + c.dy * (s + 2));
      ctx.stroke();
      ctx.restore();
    }
  }

  // Empty photo corner with faint pencil "?"
  function drawEmptyCornerBlockout(canvas) {
    const { ctx, w, h } = prepareHiDpiMount(canvas);
    const mx = 14;
    const my = 11;
    const mw = w - mx * 2;
    const mh = h - my * 2;

    // Faint recessed pasteboard impression on album sheet
    ctx.fillStyle = S.rgba(P.linen, 0.35);
    ctx.fillRect(mx, my, mw, mh);
    if (paint && paint.stain) {
      paint.stain(ctx, w * 0.5, h * 0.5, 32, P.oak, 41, 0.08);
    }

    // Pencilled dashed outline where the photo/item belongs
    ctx.save();
    ctx.strokeStyle = S.rgba(P.walnut, 0.32);
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(mx + 2, my + 2, mw - 4, mh - 4);
    ctx.restore();

    // Four triangular photo corners waiting for an item
    drawPhotoCorners(ctx, mx, my, mw, mh, 16);

    // Hand-drawn graphite pencil "?" in the center
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.06);
    ctx.strokeStyle = S.rgba(P.walnut, 0.58);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -11);
    ctx.bezierCurveTo(-7, -19, 8, -19, 8, -10);
    ctx.bezierCurveTo(8, -4, 0, -3, 0, 4);
    ctx.stroke();
    ctx.fillStyle = S.rgba(P.walnut, 0.62);
    ctx.beginPath();
    ctx.arc(0, 11.5, 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Subtle secondary graphite stroke for hand-sketched feel
    ctx.strokeStyle = S.rgba(P.taupe, 0.35);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6.2, -10.5);
    ctx.bezierCurveTo(-6, -17.5, 7, -17.5, 7, -9.8);
    ctx.bezierCurveTo(7, -4.2, -0.5, -3, -0.5, 3.8);
    ctx.stroke();
    ctx.restore();
  }

  // Paint the 12 story objects matching how each looks in its room
  function paintStoryScene(ctx, roomId) {
    if (roomId === 'front-porch') {
      // Polished brass name plate "ASHWORTH" with bevel, screws & engraved serif text
      const platePts = paint.roundedRectPoints(-50, -19, 100, 38, 3, 4);
      paint.paintShape(ctx, platePts, {
        light: S.mixHex(P.brass, P.dawn, 0.42),
        shadow: P.walnut,
        angle: -1.1,
        wobble: 0.55,
        seed: 1301,
        dabs: 18,
        dabSize: 5,
        stroke: S.rgba(P.soot, 0.78),
        strokeWidth: 1.2,
      });
      // Inner recessed bevel border
      ctx.strokeStyle = S.rgba(P.dawn, 0.65);
      ctx.lineWidth = 0.9;
      ctx.strokeRect(-45, -14, 90, 28);
      // Brass screws Left & Right
      for (const sx of [-39, 39]) {
        ctx.fillStyle = P.walnut;
        ctx.beginPath();
        ctx.arc(sx, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = P.dawn;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx - 2, -1.5);
        ctx.lineTo(sx + 2, 1.5);
        ctx.stroke();
      }
      // Engraved "ASHWORTH"
      ctx.font = 'bold 12.5px "Fraunces", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = S.rgba(P.dawn, 0.55);
      ctx.fillText('ASHWORTH', 0, 1.8);
      ctx.fillStyle = P.soot;
      ctx.fillText('ASHWORTH', 0, 1);
    } else if (roomId === 'living-room') {
      // Standing walnut-and-gilt framed family photo on the dresser
      const framePts = paint.roundedRectPoints(-36, -34, 72, 68, 2.5, 4);
      paint.paintShape(ctx, framePts, {
        light: P.oak,
        shadow: P.umber,
        angle: -0.9,
        wobble: 0.65,
        seed: 1302,
        dabs: 16,
        dabSize: 5,
        stroke: S.rgba(P.soot, 0.8),
        strokeWidth: 1.2,
      });
      // Gilt inner filet & dark green-slate portrait canvas (matching reference/screens/clean.jpg)
      ctx.strokeStyle = P.brass;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-29, -27, 58, 54);
      ctx.fillStyle = S.mixHex(P.moss, P.umber, 0.55);
      ctx.fillRect(-27, -25, 54, 50);
      // Three family silhouettes (Father, Mother, child Tommy in middle)
      const figs = [
        { x: -11, y: -6, r: 4.5, bw: 13, bh: 26, col: P.umber },
        { x: 11, y: -5, r: 4.3, bw: 13, bh: 25, col: P.plum },
        { x: 0, y: 3, r: 3.4, bw: 9, bh: 17, col: P.walnut },
      ];
      for (const f of figs) {
        ctx.fillStyle = f.col;
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + f.bh * 0.55, f.bw * 0.5, f.bh * 0.55, 0, Math.PI, 0);
        ctx.lineTo(f.x + f.bw * 0.5, 25);
        ctx.lineTo(f.x - f.bw * 0.5, 25);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = P.linen;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 3, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Diagonal morning-light glass reflection
      ctx.fillStyle = S.rgba(P.dawn, 0.16);
      ctx.beginPath();
      ctx.moveTo(-27, -25);
      ctx.lineTo(-4, -25);
      ctx.lineTo(-27, 12);
      ctx.closePath();
      ctx.fill();
    } else if (roomId === 'family-room') {
      // Home movie: glowing sepia beach projection frame + 8mm cine reel
      const scrPts = paint.roundedRectPoints(-46, -28, 64, 52, 3, 4);
      paint.paintShape(ctx, scrPts, {
        light: P.bone,
        shadow: P.amber,
        angle: -1.1,
        wobble: 0.6,
        seed: 1303,
        dabs: 14,
        dabSize: 5,
        stroke: S.rgba(P.walnut, 0.75),
        strokeWidth: 1.2,
      });
      // Sepia sea & sand inside frame + waving child silhouette
      ctx.fillStyle = S.rgba(P.sky, 0.45);
      ctx.fillRect(-43, -25, 58, 24);
      ctx.fillStyle = S.rgba(P.amber, 0.55);
      ctx.fillRect(-43, -1, 58, 22);
      ctx.fillStyle = P.walnut;
      ctx.beginPath();
      ctx.arc(-14, -6, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-16.5, -2, 5, 11);
      // 8mm film reel overlapping on the right
      const reelPts = paint.ellipsePoints(26, 6, 22, 22, 24);
      paint.paintShape(ctx, reelPts, {
        light: S.mixHex(P.taupe, P.bone, 0.35),
        shadow: P.umber,
        angle: -0.9,
        wobble: 0.5,
        seed: 1304,
        dabs: 12,
        dabSize: 4,
        stroke: S.rgba(P.soot, 0.85),
        strokeWidth: 1.2,
      });
      for (let a = 0; a < 5; a++) {
        const ang = (a * Math.PI * 2) / 5;
        ctx.fillStyle = P.soot;
        ctx.beginPath();
        ctx.arc(26 + Math.cos(ang) * 11.5, 6 + Math.sin(ang) * 11.5, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = P.bone;
      ctx.beginPath();
      ctx.arc(26, 6, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (roomId === 'kitchen') {
      // Recipe card: "Apple cake — for A." with ruled lines, pin, and painted apple slice
      const cardPts = paint.roundedRectPoints(-44, -30, 88, 60, 2.5, 4);
      paint.paintShape(ctx, cardPts, {
        light: P.bone,
        shadow: P.linen,
        angle: -0.85,
        wobble: 0.75,
        seed: 1305,
        dabs: 18,
        dabSize: 5,
        stroke: S.rgba(P.walnut, 0.6),
        strokeWidth: 1,
      });
      paint.stain(ctx, 24, 14, 11, P.amber, 1306, 0.18);
      // Red top rule & blue index lines
      ctx.strokeStyle = S.rgba(P.rust, 0.68);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-41, -16);
      ctx.lineTo(41, -16);
      ctx.stroke();
      ctx.strokeStyle = S.rgba(P.moon, 0.42);
      ctx.lineWidth = 0.8;
      for (let y = -7; y <= 20; y += 9) {
        ctx.beginPath();
        ctx.moveTo(-41, y);
        ctx.lineTo(41, y);
        ctx.stroke();
      }
      // Handwritten title & recipe lines
      ctx.fillStyle = INK_BLUE;
      ctx.font = 'bold 13px Caveat, cursive';
      ctx.textAlign = 'left';
      ctx.fillText('Apple cake — for A.', -37, -20);
      ctx.strokeStyle = S.rgba(INK_BLUE, 0.8);
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      for (const [y, len] of [[-9, 46], [0, 54], [9, 38], [18, 30]]) {
        ctx.beginPath();
        ctx.moveTo(-36, y);
        ctx.bezierCurveTo(-20, y - 1.2, -5, y + 1.1, -36 + len, y - 0.4);
        ctx.stroke();
      }
      // Little painted red apple in bottom-right corner of card
      ctx.fillStyle = P.rust;
      ctx.beginPath();
      ctx.arc(27, 11, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.moss;
      ctx.beginPath();
      ctx.ellipse(29, 2.5, 3.5, 1.8, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (roomId === 'dining-room') {
      // Tent-folded cream place card with "A." in blue-black fountain pen
      // Back tent flap in shadow
      ctx.fillStyle = S.mixHex(P.linen, P.walnut, 0.38);
      ctx.beginPath();
      ctx.moveTo(-40, -22);
      ctx.lineTo(36, -26);
      ctx.lineTo(45, 10);
      ctx.lineTo(-32, 14);
      ctx.closePath();
      ctx.fill();

      // Front folded card face
      const cardPts = [
        [-42, -20],
        [36, -24],
        [42, 20],
        [-36, 24],
      ];
      paint.paintShape(ctx, cardPts, {
        light: P.bone,
        shadow: P.linen,
        angle: -0.9,
        wobble: 0.7,
        seed: 1307,
        dabs: 16,
        dabSize: 5,
        stroke: S.rgba(P.walnut, 0.65),
        strokeWidth: 1.05,
      });
      // Inner gilt/rust border
      ctx.strokeStyle = S.rgba(P.rust, 0.52);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-37, -15);
      ctx.lineTo(32, -19);
      ctx.lineTo(37, 15);
      ctx.lineTo(-32, 19);
      ctx.closePath();
      ctx.stroke();
      // Calligraphic "A."
      ctx.save();
      ctx.rotate(-0.05);
      ctx.font = 'bold 28px Caveat, cursive';
      ctx.fillStyle = INK_BLUE;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A.', 1, 1);
      ctx.restore();
    } else if (roomId === 'downstairs-bathroom') {
      // Steamed mirror with "Thomas was here" traced in the condensation
      const framePts = paint.roundedRectPoints(-44, -32, 88, 64, 6, 5);
      paint.paintShape(ctx, framePts, {
        light: P.oak,
        shadow: P.walnut,
        angle: -0.9,
        wobble: 0.65,
        seed: 1308,
        dabs: 16,
        dabSize: 5,
        stroke: S.rgba(P.soot, 0.78),
        strokeWidth: 1.2,
      });
      const glassPts = paint.roundedRectPoints(-38, -26, 76, 52, 4, 4);
      paint.paintShape(ctx, glassPts, {
        light: S.mixHex(P.moon, P.bone, 0.52),
        shadow: S.mixHex(P.taupe, P.moon, 0.48),
        angle: -1.0,
        wobble: 0.4,
        seed: 1309,
        dabs: 18,
        dabSize: 6,
        stroke: S.rgba(P.walnut, 0.6),
        strokeWidth: 1,
      });
      // Pale steam cloud across center
      ctx.fillStyle = S.rgba(P.bone, 0.42);
      ctx.beginPath();
      ctx.ellipse(0, 0, 33, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      // Finger-wiped inscription revealing darker mirror glass beneath
      ctx.font = 'bold 16px Caveat, cursive';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = S.rgba(P.umber, 0.78);
      ctx.fillText('Thomas was here', 0, 0);
    } else if (roomId === 'upstairs-hallway') {
      // Door-frame height marks stopping at age 8
      // Wallpapered wall on left, painted cream door-frame moulding on right
      ctx.fillStyle = S.mixHex(P.taupe, P.walnut, 0.45);
      ctx.fillRect(-44, -35, 34, 70);
      const jambPts = paint.roundedRectPoints(-12, -35, 52, 70, 1.5, 4);
      paint.paintShape(ctx, jambPts, {
        light: P.bone,
        shadow: P.linen,
        angle: -0.6,
        wobble: 0.6,
        seed: 1310,
        dabs: 16,
        dabSize: 5,
        stroke: S.rgba(P.walnut, 0.65),
        strokeWidth: 1.1,
      });
      // Pencilled birthday height marks climbing up to 8 (with empty space above)
      const marks = [
        { y: 26, label: '5' },
        { y: 14, label: '6' },
        { y: 1, label: '7' },
        { y: -13, label: '8 · Tommy' },
      ];
      ctx.font = 'bold 11px Caveat, cursive';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < marks.length; i++) {
        const m = marks[i];
        const isTop = i === marks.length - 1;
        ctx.strokeStyle = isTop ? INK_BLUE : S.rgba(P.soot, 0.7);
        ctx.lineWidth = isTop ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.moveTo(-11, m.y);
        ctx.lineTo(isTop ? 6 : 2, m.y);
        ctx.stroke();
        ctx.fillStyle = isTop ? INK_BLUE : S.rgba(P.walnut, 0.85);
        ctx.fillText(m.label, isTop ? 9 : 5, m.y);
      }
    } else if (roomId === 'master-bedroom') {
      // Oval gilt-framed 1968 wedding photo of Arthur and Eleanor
      const outerPts = paint.ellipsePoints(0, 0, 34, 34, 24);
      paint.paintShape(ctx, outerPts, {
        light: S.mixHex(P.brass, P.dawn, 0.4),
        shadow: P.walnut,
        angle: -1.0,
        wobble: 0.65,
        seed: 1311,
        dabs: 16,
        dabSize: 4,
        stroke: S.rgba(P.soot, 0.8),
        strokeWidth: 1.2,
      });
      const innerPts = paint.ellipsePoints(0, 0, 27, 27, 22);
      paint.paintShape(ctx, innerPts, {
        light: P.linen,
        shadow: S.mixHex(P.taupe, P.walnut, 0.45),
        angle: -0.9,
        wobble: 0.4,
        seed: 1312,
        dabs: 12,
        dabSize: 4,
        stroke: S.rgba(P.brass, 0.7),
        strokeWidth: 1,
      });
      // Groom (left, dark suit) & Bride (right, bone veil & gown)
      ctx.fillStyle = P.umber;
      ctx.beginPath();
      ctx.ellipse(-7, 14, 8, 14, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = P.linen;
      ctx.beginPath();
      ctx.arc(-7, -4, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Bride veil & dress
      ctx.fillStyle = S.rgba(P.bone, 0.65);
      ctx.beginPath();
      ctx.ellipse(8, 5, 10, 17, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.bone;
      ctx.beginPath();
      ctx.ellipse(7, 15, 8.5, 13, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = P.linen;
      ctx.beginPath();
      ctx.arc(7, -3, 4.2, 0, Math.PI * 2);
      ctx.fill();
      // Bouquet
      ctx.fillStyle = P.amber;
      ctx.beginPath();
      ctx.arc(4, 10, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (roomId === 'kids-bedroom') {
      // Child's crayon drawing of the family and "THE HELPER" in bright orange
      const sheetPts = paint.roundedRectPoints(-42, -31, 84, 62, 2, 4);
      paint.paintShape(ctx, sheetPts, {
        light: P.bone,
        shadow: P.linen,
        angle: -0.8,
        wobble: 0.85,
        seed: 1313,
        dabs: 16,
        dabSize: 5,
        stroke: S.rgba(P.walnut, 0.55),
        strokeWidth: 1,
      });
      // Green crayon grass & yellow crayon sun
      ctx.strokeStyle = P.moss;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-39, 24);
      ctx.lineTo(39, 24);
      ctx.stroke();
      ctx.fillStyle = P.amber;
      ctx.beginPath();
      ctx.arc(-28, -18, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Small crayon family figures on left
      for (const [fx, fy, col] of [[-24, 4, P.umber], [-13, 5, P.plum], [-3, 10, P.moon]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(fx, fy - 6, 3, 0, Math.PI * 2);
        ctx.moveTo(fx, fy - 3);
        ctx.lineTo(fx, fy + 9);
        ctx.moveTo(fx - 4, fy + 1);
        ctx.lineTo(fx + 4, fy + 1);
        ctx.moveTo(fx, fy + 9);
        ctx.lineTo(fx - 3, fy + 17);
        ctx.moveTo(fx, fy + 9);
        ctx.lineTo(fx + 3, fy + 17);
        ctx.stroke();
      }

      // Prominent orange Helper figure on right with backpack & nozzle
      ctx.fillStyle = P.gear;
      ctx.fillRect(11, -3, 5, 12);
      ctx.fillStyle = P.jumpsuit;
      ctx.beginPath();
      ctx.arc(19, -9, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(14, -2, 10, 14);
      ctx.strokeStyle = P.jumpsuitShade;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(16, 12);
      ctx.lineTo(15, 22);
      ctx.moveTo(22, 12);
      ctx.lineTo(23, 22);
      ctx.stroke();
      // Vacuum nozzle
      ctx.strokeStyle = P.gear;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(24, 3);
      ctx.quadraticCurveTo(31, 2, 33, -5);
      ctx.stroke();
    } else if (roomId === 'study') {
      // Eleanor's open leather-bound diary with ribbon marker & handwriting
      const coverPts = paint.roundedRectPoints(-46, -29, 92, 58, 3, 4);
      paint.paintShape(ctx, coverPts, {
        light: P.rust,
        shadow: P.plum,
        angle: -0.9,
        wobble: 0.7,
        seed: 1314,
        dabs: 16,
        dabSize: 5,
        stroke: S.rgba(P.soot, 0.82),
        strokeWidth: 1.2,
      });
      // Open double cream pages
      const pagesPts = paint.roundedRectPoints(-41, -25, 82, 50, 2, 4);
      paint.paintShape(ctx, pagesPts, {
        light: P.bone,
        shadow: P.linen,
        angle: -0.8,
        wobble: 0.55,
        seed: 1315,
        dabs: 16,
        dabSize: 5,
        stroke: S.rgba(P.walnut, 0.6),
        strokeWidth: 1,
      });
      // Center spine crease & crimson ribbon bookmark
      ctx.strokeStyle = S.rgba(P.walnut, 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(0, 25);
      ctx.stroke();
      ctx.strokeStyle = P.plum;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.quadraticCurveTo(3, 5, -2, 32);
      ctx.stroke();

      // Handwritten diary lines on both pages
      ctx.strokeStyle = S.rgba(INK_BLUE, 0.82);
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      for (let y = -16; y <= 14; y += 6) {
        ctx.beginPath();
        ctx.moveTo(-35, y);
        ctx.lineTo(-6, y - 0.3);
        ctx.moveTo(6, y);
        ctx.lineTo(34, y + 0.3);
        ctx.stroke();
      }
    } else if (roomId === 'upstairs-bathroom') {
      // Porcelain cup holding four toothbrushes, one taped "A."
      // Four toothbrush stems fanning up from the cup
      const brushes = [
        { x: -12, ang: -0.22, col: P.moon, taped: false },
        { x: -4, ang: -0.07, col: P.moss, taped: false },
        { x: 11, ang: 0.2, col: P.amber, taped: false },
        { x: 4, ang: 0.06, col: P.rust, taped: true },
      ];
      for (const b of brushes) {
        ctx.save();
        ctx.translate(b.x, 4);
        ctx.rotate(b.ang);
        // Bristle head
        ctx.fillStyle = P.bone;
        ctx.fillRect(-3.5, -36, 4.5, 9);
        // Handle stem
        ctx.fillStyle = b.col;
        ctx.fillRect(-1.8, -37, 3.6, 42);
        if (b.taped) {
          // Masking tape band marked "A."
          ctx.fillStyle = P.bone;
          ctx.strokeStyle = S.rgba(P.walnut, 0.65);
          ctx.lineWidth = 0.8;
          ctx.fillRect(-5.5, -21, 11, 9);
          ctx.strokeRect(-5.5, -21, 11, 9);
          ctx.fillStyle = INK_BLUE;
          ctx.font = 'bold 8.5px Caveat, cursive';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('A.', 0.5, -16.2);
        }
        ctx.restore();
      }

      // Porcelain tumbler cup in front
      const cupPts = [
        [-19, -4],
        [19, -4],
        [15, 31],
        [-15, 31],
      ];
      paint.paintShape(ctx, cupPts, {
        light: P.bone,
        shadow: S.mixHex(P.linen, P.taupe, 0.38),
        angle: -0.8,
        wobble: 0.6,
        seed: 1316,
        dabs: 14,
        dabSize: 4,
        stroke: S.rgba(P.walnut, 0.7),
        strokeWidth: 1.1,
      });
      // Ceramic band stripe near top rim
      ctx.strokeStyle = S.rgba(P.moon, 0.55);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-18, 2);
      ctx.lineTo(18, 2);
      ctx.stroke();
    } else if (roomId === 'attic') {
      // Vintage brass-and-wood torch engraved "A. Ashworth"
      ctx.save();
      ctx.rotate(-0.08);
      // Warm beam cone on right
      const beamGrad = ctx.createRadialGradient(28, 0, 2, 42, 0, 26);
      beamGrad.addColorStop(0, S.rgba(P.dawn, 0.68));
      beamGrad.addColorStop(0.5, S.rgba(P.amber, 0.28));
      beamGrad.addColorStop(1, S.rgba(P.amber, 0));
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(24, -11);
      ctx.lineTo(54, -22);
      ctx.lineTo(54, 22);
      ctx.lineTo(24, 11);
      ctx.closePath();
      ctx.fill();

      // Cylindrical ribbed body
      const bodyPts = paint.roundedRectPoints(-44, -10, 56, 20, 3, 4);
      paint.paintShape(ctx, bodyPts, {
        light: P.oak,
        shadow: P.umber,
        angle: -1.2,
        wobble: 0.55,
        seed: 1317,
        dabs: 14,
        dabSize: 4,
        stroke: S.rgba(P.soot, 0.82),
        strokeWidth: 1.15,
      });
      // Brass end-cap & flared reflector head
      const capPts = paint.roundedRectPoints(-46, -10.5, 9, 21, 2, 3);
      paint.paintShape(ctx, capPts, {
        light: S.mixHex(P.brass, P.dawn, 0.38),
        shadow: P.walnut,
        angle: -1.1,
        wobble: 0.4,
        seed: 1318,
        dabs: 8,
        dabSize: 3,
        stroke: S.rgba(P.soot, 0.8),
        strokeWidth: 1,
      });
      const headPts = [
        [10, -10.5],
        [25, -15],
        [27, 15],
        [10, 10.5],
      ];
      paint.paintShape(ctx, headPts, {
        light: S.mixHex(P.brass, P.dawn, 0.45),
        shadow: P.walnut,
        angle: -1.1,
        wobble: 0.5,
        seed: 1319,
        dabs: 10,
        dabSize: 3.5,
        stroke: S.rgba(P.soot, 0.82),
        strokeWidth: 1.1,
      });
      // Glowing lens
      ctx.fillStyle = P.dawn;
      ctx.beginPath();
      ctx.ellipse(26, 0, 3.2, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Engraved brass side-plate: "A. Ashworth"
      ctx.fillStyle = S.mixHex(P.brass, P.bone, 0.35);
      ctx.fillRect(-33, -5.5, 39, 11);
      ctx.strokeStyle = S.rgba(P.walnut, 0.7);
      ctx.lineWidth = 0.75;
      ctx.strokeRect(-33, -5.5, 39, 11);
      ctx.fillStyle = P.soot;
      ctx.font = 'italic bold 7.2px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A. Ashworth', -13.5, 0.3);
      ctx.restore();
    }
  }

  function drawStoryObjectBlockout(canvas, roomId) {
    const { ctx, w, h } = prepareHiDpiMount(canvas);
    const mx = 14;
    const my = 11;
    const mw = w - mx * 2;
    const mh = h - my * 2;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.018);

    // Soft cast shadow under mounted photograph card
    paint.softShadow(ctx, 2, 5, mw * 0.54, mh * 0.54, 0.42, P.soot);

    // Cream-sepia mounted card backing
    const mountPts = paint.roundedRectPoints(-mw / 2, -mh / 2, mw, mh, 2, 4);
    paint.paintShape(ctx, mountPts, {
      light: P.bone,
      shadow: S.mixHex(P.linen, P.taupe, 0.28),
      angle: -0.85,
      wobble: 0.7,
      seed: 1300,
      dabs: 22,
      dabSize: 6,
      stroke: S.rgba(P.walnut, 0.52),
      strokeWidth: 1,
    });

    // Inner warm vignette wash on photograph card
    const vig = ctx.createRadialGradient(0, 0, 12, 0, 0, 68);
    vig.addColorStop(0, S.rgba(P.bone, 0.2));
    vig.addColorStop(1, S.rgba(P.walnut, 0.22));
    ctx.fillStyle = vig;
    ctx.fillRect(-mw / 2 + 4, -mh / 2 + 4, mw - 8, mh - 8);
    ctx.strokeStyle = S.rgba(P.walnut, 0.28);
    ctx.lineWidth = 0.75;
    ctx.strokeRect(-mw / 2 + 4.5, -mh / 2 + 4.5, mw - 9, mh - 9);

    // Paint the room's specific story object centered in the mount
    ctx.save();
    ctx.beginPath();
    ctx.rect(-mw / 2 + 4, -mh / 2 + 4, mw - 8, mh - 8);
    ctx.clip();
    paintStoryScene(ctx, roomId);
    ctx.restore();

    // Four triangular photo-corner pockets holding the card
    drawPhotoCorners(ctx, -mw / 2, -mh / 2, mw, mh, 16);
    ctx.restore();
  }

  // Mounted & glued lore item using S.lore.drawItem scaled up
  function drawLoreItemBlockout(canvas, loreId) {
    const { ctx, w, h } = prepareHiDpiMount(canvas);
    const mx = 14;
    const my = 11;
    const mw = w - mx * 2;
    const mh = h - my * 2;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(0.022);

    // Soft cast shadow under specimen mount card
    paint.softShadow(ctx, 2, 5, mw * 0.54, mh * 0.54, 0.4, P.soot);

    // Cream specimen card backing
    const mountPts = paint.roundedRectPoints(-mw / 2, -mh / 2, mw, mh, 2, 4);
    paint.paintShape(ctx, mountPts, {
      light: S.mixHex(P.bone, P.linen, 0.35),
      shadow: S.mixHex(P.linen, P.taupe, 0.32),
      angle: -0.8,
      wobble: 0.75,
      seed: 1400,
      dabs: 20,
      dabSize: 6,
      stroke: S.rgba(P.walnut, 0.48),
      strokeWidth: 1,
    });

    // Subtle glue stain in center where item is pasted down
    paint.stain(ctx, 0, 2, 24, P.oak, 1401, 0.12);

    // Draw the painted room lore item scaled up so scrapbook & room match
    if (S.lore && S.lore.drawItem) {
      ctx.save();
      ctx.scale(1.62, 1.62);
      S.lore.drawItem(ctx, loreId, 0, 0);
      ctx.restore();
    }

    // Four triangular photo corners holding the specimen card
    drawPhotoCorners(ctx, -mw / 2, -mh / 2, mw, mh, 16);
    ctx.restore();
  }

  // ── Scrapbook Screen Class ──────────────────────────────────────────────

  class ScrapbookScreen {
    constructor(rootEl, { progress, onClose }) {
      this.root = rootEl;
      this.progress = progress;
      this.onClose = onClose;
      this.pageIndex = 0; // cover, 1..12 rooms, optional 13 Helper, then Memories

      this.sheetEl = this.root.querySelector('[data-scrapbook-sheet]');
      this.prevBtn = this.root.querySelector('[data-action="scrapbook-prev"]');
      this.nextBtn = this.root.querySelector('[data-action="scrapbook-next"]');
      this.closeBtn = this.root.querySelector('[data-action="scrapbook-close"]');

      this.bindEvents();
    }

    bindEvents() {
      if (this.prevBtn) this.prevBtn.addEventListener('click', () => this.turnPage(-1));
      if (this.nextBtn) this.nextBtn.addEventListener('click', () => this.turnPage(1));
      if (this.closeBtn) this.closeBtn.addEventListener('click', () => this.close());
    }

    hasMemories() {
      return Boolean(S.cutscenes && typeof S.cutscenes.memories === 'function');
    }

    hasHelperPage() {
      return Boolean(this.progress?.hasSeenEnding?.('ending-helper'));
    }

    memoriesPageIndex() {
      return this.hasHelperPage() ? 14 : 13;
    }

    totalPages() {
      return 13 + (this.hasHelperPage() ? 1 : 0) + (this.hasMemories() ? 1 : 0);
    }

    countFound() {
      let count = 0;
      for (const r of ROOM_PAGES) {
        if (this.progress && this.progress.isLoreFound(r.roomId)) count++;
      }
      return count;
    }

    open() {
      this.root.hidden = false;
      this.pageIndex = 0;
      this.render();
      if (this.nextBtn) this.nextBtn.focus();
    }

    close() {
      this.root.hidden = true;
      if (typeof this.onClose === 'function') {
        this.onClose();
      }
    }

    turnPage(delta) {
      const max = this.totalPages() - 1;
      const next = S.clamp(this.pageIndex + delta, 0, max);
      if (next === this.pageIndex) return;

      // Apply page curl sweep class
      if (this.sheetEl) {
        this.sheetEl.classList.remove('is-curling');
        void this.sheetEl.offsetWidth; // re-flow
        this.sheetEl.classList.add('is-curling');
      }

      this.pageIndex = next;
      this.render();
    }

    goToPage(index) {
      const max = this.totalPages() - 1;
      this.pageIndex = S.clamp(index, 0, max);
      this.render();
    }

    render() {
      if (!this.sheetEl) return;
      this.sheetEl.innerHTML = '';

      if (this.pageIndex === 0) {
        this.renderCover();
      } else if (this.pageIndex >= 1 && this.pageIndex <= 12) {
        this.renderRoomPage(this.pageIndex - 1);
      } else if (this.pageIndex === 13 && this.hasHelperPage()) {
        this.renderHelperPage();
      } else if (this.pageIndex === this.memoriesPageIndex() && this.hasMemories()) {
        this.renderMemoriesPage();
      }

      // Update nav buttons
      if (this.prevBtn) {
        this.prevBtn.disabled = this.pageIndex === 0;
        this.prevBtn.hidden = this.pageIndex === 0;
      }
      if (this.nextBtn) {
        const atEnd = this.pageIndex === this.totalPages() - 1;
        this.nextBtn.disabled = atEnd;
        this.nextBtn.hidden = atEnd;
      }
    }

    renderCover() {
      const foundCount = this.countFound();
      const wrap = document.createElement('div');
      wrap.className = 'scrapbook-cover';
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', 'Scrapbook cover');

      wrap.innerHTML = `
        <div class="scrapbook-cover__inner">
          <div class="scrapbook-cover__label">
            <h2 class="scrapbook-cover__title">For Tommy</h2>
            <p class="scrapbook-cover__counter">Found ${foundCount} of 12</p>
            ${foundCount === 12 && this.hasHelperPage() ? '<span class="scrapbook-cover__star" aria-hidden="true">★</span>' : ''}
          </div>
          <p class="scrapbook-cover__hint">→ to open</p>
          <div class="scrapbook-ribbon" aria-hidden="true"></div>
        </div>
      `;

      // Clicking cover opens book
      wrap.addEventListener('click', () => this.turnPage(1));
      this.sheetEl.appendChild(wrap);
    }

    renderRoomPage(roomIndex) {
      const pageData = ROOM_PAGES[roomIndex];
      const isCleared = this.progress && this.progress.isCleared(pageData.roomId);
      const isLoreFound = this.progress && this.progress.isLoreFound(pageData.roomId);

      const wrap = document.createElement('div');
      wrap.className = 'scrapbook-double-page';
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', `${pageData.name} scrapbook spread`);

      // Left page: Room name and Story Object
      const leftPage = document.createElement('div');
      leftPage.className = 'scrapbook-page scrapbook-page--left';
      leftPage.innerHTML = `
        <header class="scrapbook-page__head">
          <span class="scrapbook-page__num">${pageData.number}</span>
          <h3 class="scrapbook-page__room-name">${pageData.name}</h3>
        </header>
        <div class="scrapbook-entry">
          <canvas class="scrapbook-mount" width="160" height="120" data-mount="story" aria-hidden="true"></canvas>
          <div class="scrapbook-text">
            ${isCleared
              ? `<p class="scrapbook-desc">${(S.rooms?.get(pageData.roomId)?.storyObject) || pageData.storyObjectText}</p>`
              : `<p class="scrapbook-hint">Not yet. Clean it first.</p>`}
          </div>
        </div>
        <button class="scrapbook-corner scrapbook-corner--left" data-action="scrapbook-prev" aria-label="Previous page"></button>
      `;

      // Right page: Hidden lore item
      const rightPage = document.createElement('div');
      rightPage.className = 'scrapbook-page scrapbook-page--right';
      rightPage.innerHTML = `
        <header class="scrapbook-page__head scrapbook-page__head--right">
          <span class="scrapbook-page__sub">Lore</span>
        </header>
        <div class="scrapbook-entry">
          <canvas class="scrapbook-mount" width="160" height="120" data-mount="lore" aria-hidden="true"></canvas>
          <div class="scrapbook-text">
            ${isLoreFound
              ? `<p class="scrapbook-desc scrapbook-desc--lore">${pageData.loreText}</p>`
              : `<p class="scrapbook-hint">Something belongs here. Look properly.</p>`}
          </div>
        </div>
        <button class="scrapbook-corner scrapbook-corner--right" data-action="scrapbook-next" aria-label="Next page"></button>
      `;

      wrap.appendChild(leftPage);
      wrap.appendChild(rightPage);
      this.sheetEl.appendChild(wrap);

      // Render canvases
      const storyCanvas = leftPage.querySelector('[data-mount="story"]');
      if (storyCanvas) {
        if (isCleared) drawStoryObjectBlockout(storyCanvas, pageData.roomId);
        else drawEmptyCornerBlockout(storyCanvas);
      }

      const loreCanvas = rightPage.querySelector('[data-mount="lore"]');
      if (loreCanvas) {
        if (isLoreFound) drawLoreItemBlockout(loreCanvas, pageData.loreId);
        else drawEmptyCornerBlockout(loreCanvas);
      }

      // Add click handlers on page corners
      leftPage.querySelector('.scrapbook-corner--left')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.turnPage(-1);
      });
      rightPage.querySelector('.scrapbook-corner--right')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.turnPage(1);
      });
    }

    renderHelperPage() {
      const wrap = document.createElement('div');
      wrap.className = 'scrapbook-double-page scrapbook-double-page--helper';
      wrap.dataset.helperPage = 'true';
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', 'The Helper scrapbook spread');
      wrap.innerHTML = `
        <div class="scrapbook-page scrapbook-page--left">
          <header class="scrapbook-page__head">
            <span class="scrapbook-page__num">13</span>
            <h3 class="scrapbook-page__room-name">The Helper</h3>
          </header>
          <div class="scrapbook-entry">
            <canvas class="scrapbook-mount" data-helper-mount="drawing" aria-hidden="true"></canvas>
            <p class="scrapbook-desc">The last page was empty.</p>
          </div>
          <button class="scrapbook-corner scrapbook-corner--left" aria-label="Previous page"></button>
        </div>
        <div class="scrapbook-page scrapbook-page--right">
          <header class="scrapbook-page__head scrapbook-page__head--right">
            <span class="scrapbook-page__sub">Thomas Ashworth</span>
          </header>
          <div class="scrapbook-entry">
            <canvas class="scrapbook-mount" data-helper-mount="portrait" aria-hidden="true"></canvas>
            <p class="scrapbook-desc">Thomas Ashworth. The Helper.</p>
          </div>
          <button class="scrapbook-corner scrapbook-corner--right" aria-label="Next page"></button>
        </div>`;
      this.sheetEl.appendChild(wrap);
      S.endings.drawScrapbookPageArt(wrap.querySelector('[data-helper-mount="drawing"]'), 'drawing');
      S.endings.drawScrapbookPageArt(wrap.querySelector('[data-helper-mount="portrait"]'), 'portrait');
      wrap.querySelector('.scrapbook-corner--left').addEventListener('click', (event) => {
        event.stopPropagation();
        this.turnPage(-1);
      });
      wrap.querySelector('.scrapbook-corner--right').addEventListener('click', (event) => {
        event.stopPropagation();
        this.turnPage(1);
      });
    }

    renderMemoriesPage() {
      const wrap = document.createElement('div');
      wrap.className = 'scrapbook-double-page scrapbook-double-page--memories';
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', 'Memories cutscene strip');

      let memoriesList = [];
      try {
        if (S.cutscenes && typeof S.cutscenes.memories === 'function') {
          memoriesList = S.cutscenes.memories() || [];
        }
      } catch (err) {
        console.warn('Could not read memories:', err);
      }

      const leftPage = document.createElement('div');
      leftPage.className = 'scrapbook-page scrapbook-page--left';
      leftPage.innerHTML = `
        <header class="scrapbook-page__head">
          <h3 class="scrapbook-page__room-name">Memories</h3>
        </header>
        <p class="scrapbook-hint">What the house remembers.</p>
        <ul class="scrapbook-memories-list" data-memories-list></ul>
        <button class="scrapbook-corner scrapbook-corner--left" data-action="scrapbook-prev" aria-label="Previous page"></button>
      `;

      const rightPage = document.createElement('div');
      rightPage.className = 'scrapbook-page scrapbook-page--right';
      rightPage.innerHTML = `
        <header class="scrapbook-page__head scrapbook-page__head--right">
          <span class="scrapbook-page__sub">Agatha</span>
        </header>
        <blockquote class="card__note" style="margin-top: 30px;">
          <p>Clean it first.<br>Then you will understand.</p>
          <footer>— A.</footer>
        </blockquote>
      `;

      wrap.appendChild(leftPage);
      wrap.appendChild(rightPage);
      this.sheetEl.appendChild(wrap);

      leftPage.querySelector('.scrapbook-corner--left')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.turnPage(-1);
      });

      const listEl = leftPage.querySelector('[data-memories-list]');
      if (listEl) {
        if (memoriesList.length === 0) {
          listEl.innerHTML = '<li class="scrapbook-memories-item is-empty">Nothing yet. Keep cleaning.</li>';
        } else {
          for (const m of memoriesList) {
            const li = document.createElement('li');
            li.className = `scrapbook-memories-item ${m.seen ? 'is-seen' : 'is-unseen'}`;
            if (m.seen) {
              li.innerHTML = `
                <span class="scrapbook-memory__title">${m.title || m.id}</span>
                <button class="card__button card__button--small" data-play-memory="${m.id}">Replay</button>
              `;
              li.querySelector('button')?.addEventListener('click', () => {
                if (S.cutscenes && typeof S.cutscenes.play === 'function') {
                  S.cutscenes.play(m.id, () => {
                    this.render();
                  });
                }
              });
            } else {
              li.innerHTML = `
                <span class="scrapbook-memory__title scrapbook-memory__title--locked">???</span>
                <span class="scrapbook-memory__lock">locked</span>
              `;
            }
            listEl.appendChild(li);
          }
        }
      }
    }
  }

  S.createScrapbook = function createScrapbook(rootEl, options) {
    return new ScrapbookScreen(rootEl, options);
  };
})();
