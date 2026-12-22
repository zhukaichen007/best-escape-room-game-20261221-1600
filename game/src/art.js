'use strict';
/* Salt & Starlight — the room, drawn fresh every frame on canvas.
   One frame, one room: a lighthouse keeper's study at night, rain on
   the glass, a stopped clock, and everything the puzzles need in
   plain sight. All shapes are code; there are no image assets. */
(function () {
  var W = 1280, H = 720;

  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function fill(c, x, y, w, h, r, style) { rr(c, x, y, w, h, r); c.fillStyle = style; c.fill(); }
  function line(c, x1, y1, x2, y2, style, width) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = style; c.lineWidth = width || 2; c.stroke();
  }
  function circle(c, x, y, r, style) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = style; c.fill();
  }
  function grad(c, x0, y0, x1, y1, stops) {
    var g = c.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function glow(c, x, y, r, rgba) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /* Deterministic pseudo-random from a seed, so grain and stars are
     stable between frames instead of boiling. */
  function rnd(seed) {
    var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function wood(c, x, y, w, h, base, dark, seed) {
    c.fillStyle = base; c.fillRect(x, y, w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (var i = 0; i < Math.max(4, h / 9); i++) {
      var gy = y + rnd(seed + i) * h;
      c.beginPath();
      c.moveTo(x, gy);
      for (var px = x; px <= x + w; px += 32) {
        c.lineTo(px, gy + Math.sin((px + seed * 40) / 55 + i) * 2.2);
      }
      c.strokeStyle = dark; c.globalAlpha = 0.16 + rnd(seed + i * 3) * 0.14;
      c.lineWidth = 1.4; c.stroke();
    }
    c.restore(); c.globalAlpha = 1;
  }

  function drawWalls(c, t) {
    /* Upper wall: deep teal plaster with a faint damask of waves. */
    c.fillStyle = grad(c, 0, 0, 0, 580, [[0, '#274b52'], [0.55, '#1d3d44'], [1, '#17323a']]);
    c.fillRect(0, 0, W, 584);
    c.save();
    c.globalAlpha = 0.07; c.strokeStyle = '#bfe0da'; c.lineWidth = 2;
    for (var row = 0; row < 9; row++) {
      for (var col = 0; col < 18; col++) {
        var x = 30 + col * 74 + (row % 2) * 37, y = 44 + row * 64;
        c.beginPath(); c.arc(x, y, 15, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
        c.beginPath(); c.arc(x, y + 9, 15, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      }
    }
    c.restore();
    /* Picture rail + wainscot. */
    c.fillStyle = '#12262c'; c.fillRect(0, 66, W, 8);
    c.fillStyle = 'rgba(217,164,65,.35)'; c.fillRect(0, 74, W, 2);
    wood(c, 0, 452, W, 132, '#3d2c1c', '#20150b', 7);
    c.fillStyle = '#2b1e12'; c.fillRect(0, 444, W, 10);
    c.fillStyle = 'rgba(242,201,107,.28)'; c.fillRect(0, 444, W, 2);
    for (var i = 0; i < 12; i++) {
      var px = 26 + i * 106;
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3;
      c.strokeRect(px, 472, 82, 92);
      c.strokeStyle = 'rgba(255,225,170,.10)'; c.lineWidth = 1;
      c.strokeRect(px + 3, 475, 76, 86);
    }
    /* Floor boards running away from the viewer. */
    c.fillStyle = grad(c, 0, 584, 0, H, [[0, '#4a3520'], [1, '#2b1d10']]);
    c.fillRect(0, 584, W, H - 584);
    for (var b = 0; b < 16; b++) {
      var bx = b * 86 - 30;
      line(c, bx + 60, 584, bx - 40, H, 'rgba(0,0,0,.4)', 3);
      line(c, bx + 63, 584, bx - 37, H, 'rgba(255,225,170,.07)', 1);
    }
    line(c, 0, 626, W, 626, 'rgba(0,0,0,.28)', 2);
    line(c, 0, 676, W, 676, 'rgba(0,0,0,.32)', 2);
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 580, W, 6);
    /* Candle-warm pool of light, breathing very slightly. */
    var flick = 0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 5.3 + 1.7);
    glow(c, 560, 330, 620, 'rgba(255,190,90,' + (0.13 * flick).toFixed(3) + ')');
    glow(c, 692, 210, 420, 'rgba(140,190,220,0.10)');
  }

  function drawWindow(c, t, st) {
    var x = 566, y = 84, w = 252, h = 288;
    /* Night sea beyond the glass. */
    c.save(); rr(c, x + 10, y + 10, w - 20, h - 20, 6); c.clip();
    c.fillStyle = grad(c, 0, y, 0, y + h, [[0, '#0b1e33'], [0.52, '#12304a'], [0.56, '#0e2c40'], [1, '#081c2c']]);
    c.fillRect(x, y, w, h);
    for (var s = 0; s < 70; s++) {
      var sx = x + 14 + rnd(s * 3 + 1) * (w - 28);
      var sy = y + 14 + rnd(s * 7 + 2) * 130;
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + rnd(s) * 1.4) + s));
      c.globalAlpha = tw * 0.9;
      circle(c, sx, sy, rnd(s + 9) * 1.5 + 0.5, '#eaf4ff');
    }
    c.globalAlpha = 1;
    /* Moon, veiled. */
    glow(c, x + 196, y + 62, 74, 'rgba(220,235,255,.34)');
    circle(c, x + 196, y + 62, 24, '#e8eef2');
    circle(c, x + 188, y + 54, 5, 'rgba(160,175,185,.5)');
    circle(c, x + 204, y + 72, 4, 'rgba(160,175,185,.45)');
    circle(c, x + 207, y + 52, 3, 'rgba(160,175,185,.4)');
    c.fillStyle = 'rgba(16,38,58,.55)';
    c.beginPath(); c.ellipse(x + 176 + Math.sin(t * 0.11) * 12, y + 70, 52, 13, 0, 0, Math.PI * 2); c.fill();
    /* Sea: layered wave strokes + moon glitter. */
    var horizon = y + 162;
    for (var r = 0; r < 9; r++) {
      var wy = horizon + 8 + r * 13;
      c.beginPath();
      for (var px = x; px <= x + w; px += 8) {
        var yy = wy + Math.sin(px / 26 + t * (1.1 + r * 0.14) + r * 1.9) * (1.6 + r * 0.35);
        if (px === x) c.moveTo(px, yy); else c.lineTo(px, yy);
      }
      c.strokeStyle = 'rgba(150,205,230,' + (0.16 + r * 0.045).toFixed(3) + ')';
      c.lineWidth = 1.6; c.stroke();
    }
    for (var m = 0; m < 26; m++) {
      var mx = x + 168 + rnd(m * 5 + Math.floor(t * 2)) * 58;
      var my = horizon + 6 + rnd(m * 11) * 104;
      line(c, mx, my, mx + 5 + rnd(m) * 9, my, 'rgba(230,242,255,.55)', 1.6);
    }
    /* Rocks + a far, dark headland where the lamp should be. */
    c.fillStyle = '#0a1826';
    c.beginPath();
    c.moveTo(x, y + h); c.lineTo(x, horizon + 66); c.lineTo(x + 54, horizon + 40);
    c.lineTo(x + 96, horizon + 74); c.lineTo(x + 120, y + h); c.closePath(); c.fill();
    c.fillStyle = '#0d2033';
    c.fillRect(x + 34, horizon - 6, 13, 52);
    c.beginPath(); c.moveTo(x + 31, horizon - 6); c.lineTo(x + 40, horizon - 20); c.lineTo(x + 50, horizon - 6); c.closePath(); c.fill();
    if (st.lampOn) {
      var sweep = Math.sin(t * 0.45) * 0.5;
      c.save(); c.globalAlpha = 0.2;
      c.fillStyle = '#ffe9a8';
      c.beginPath();
      c.moveTo(x + 40, horizon - 12);
      c.lineTo(x + 40 + Math.cos(sweep) * 240, horizon - 12 + Math.sin(sweep) * 130 - 26);
      c.lineTo(x + 40 + Math.cos(sweep) * 240, horizon - 12 + Math.sin(sweep) * 130 + 26);
      c.closePath(); c.fill(); c.restore();
      glow(c, x + 40, horizon - 12, 30, 'rgba(255,233,168,.8)');
    }
    /* Rain streaks on the glass. */
    c.strokeStyle = 'rgba(190,220,240,.4)'; c.lineWidth = 1.2;
    for (var d = 0; d < 34; d++) {
      var dx = x + 16 + rnd(d * 13) * (w - 32);
      var speed = 60 + rnd(d * 3) * 90;
      var dy = y + 14 + ((rnd(d * 7) * 300 + t * speed) % (h - 40));
      line(c, dx, dy, dx - 2, dy + 9 + rnd(d) * 8, 'rgba(190,220,240,.35)', 1.2);
    }
    /* Condensation bloom in the corners. */
    glow(c, x + 26, y + h - 26, 90, 'rgba(200,225,240,.16)');
    glow(c, x + w - 26, y + h - 26, 90, 'rgba(200,225,240,.13)');
    c.restore();
    /* Frame + mullions + sill, with the gull. */
    wood(c, x, y, w, 12, '#4a3520', '#241708', 21);
    wood(c, x, y + h - 12, w, 12, '#4a3520', '#241708', 22);
    wood(c, x, y, 12, h, '#4a3520', '#241708', 23);
    wood(c, x + w - 12, y, 12, h, '#4a3520', '#241708', 24);
    wood(c, x + w / 2 - 5, y, 10, h, '#43301d', '#241708', 25);
    wood(c, x, y + 140, w, 9, '#43301d', '#241708', 26);
    c.strokeStyle = 'rgba(217,164,65,.5)'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    fill(c, x - 12, y + h, w + 24, 14, 4, '#543d24');
    /* Gull on the sill, blinking. */
    var gx = x + 208, gy = y + h - 2;
    c.fillStyle = '#dfe7ea';
    c.beginPath(); c.ellipse(gx, gy - 13, 21, 12, -0.18, 0, Math.PI * 2); c.fill();
    circle(c, gx + 18, gy - 25, 8.5, '#eef3f5');
    c.fillStyle = '#e8a33d';
    c.beginPath(); c.moveTo(gx + 25, gy - 25); c.lineTo(gx + 37, gy - 22); c.lineTo(gx + 25, gy - 20); c.closePath(); c.fill();
    c.fillStyle = '#b9c8ce';
    c.beginPath(); c.ellipse(gx - 3, gy - 15, 14, 7, -0.35, 0, Math.PI * 2); c.fill();
    if (Math.sin(t * 0.7) < 0.96) circle(c, gx + 20, gy - 27, 1.8, '#14202a');
    line(c, gx - 2, gy - 3, gx - 2, gy + 3, '#e8a33d', 2.4);
    line(c, gx + 7, gy - 3, gx + 7, gy + 3, '#e8a33d', 2.4);
  }

  function drawPainting(c, t, st) {
    var x = 96, y = 118, w = 252, h = 196;
    /* The niche behind, revealed when the painting slides. */
    fill(c, x + 18, y + 14, w - 36, h - 28, 4, '#0d1c22');
    c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 3; c.strokeRect(x + 18, y + 14, w - 36, h - 28);
    if (!st.brassKeyTaken) {
      /* Brass key hanging on a nail, catching the light. */
      var kx = x + w / 2, ky = y + 74;
      glow(c, kx, ky + 30, 62, 'rgba(242,201,107,.4)');
      c.strokeStyle = '#e8b757'; c.lineWidth = 6;
      c.beginPath(); c.arc(kx, ky, 15, 0, Math.PI * 2); c.stroke();
      line(c, kx, ky + 14, kx, ky + 66, '#e8b757', 7);
      line(c, kx, ky + 48, kx + 17, ky + 48, '#e8b757', 6);
      line(c, kx, ky + 64, kx + 13, ky + 64, '#d9a441', 6);
      circle(c, kx, ky - 18, 4, '#8a8f94');
      var sparkle = 0.5 + 0.5 * Math.sin(t * 2.6);
      c.globalAlpha = sparkle;
      line(c, kx + 26, ky + 6, kx + 26, ky + 22, '#fff3cf', 2);
      line(c, kx + 18, ky + 14, kx + 34, ky + 14, '#fff3cf', 2);
      c.globalAlpha = 1;
    } else {
      c.fillStyle = 'rgba(201,185,149,.75)';
      c.font = 'italic 15px Georgia, serif'; c.textAlign = 'center';
      c.fillText('only a nail, and dust', x + w / 2, y + h / 2 + 6);
    }
    /* The painting itself, slid left and tilted once moved. */
    var slide = st.paintingMoved ? -118 : 0;
    var tilt = st.paintingMoved ? -0.045 : 0.012;
    c.save();
    c.translate(x + w / 2 + slide, y + h / 2);
    c.rotate(tilt);
    c.translate(-w / 2, -h / 2);
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 18; c.shadowOffsetY = 8;
    fill(c, 0, 0, w, h, 5, grad(c, 0, 0, w, h, [[0, '#8a6224'], [0.5, '#c79a3f'], [1, '#7c551e']]));
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(60,38,8,.8)'; c.lineWidth = 3; c.strokeRect(9, 9, w - 18, h - 18);
    /* Canvas: a ship, a lighthouse, a kind sea. */
    c.save(); c.beginPath(); c.rect(16, 16, w - 32, h - 32); c.clip();
    c.fillStyle = grad(c, 0, 16, 0, h - 16, [[0, '#f2c98a'], [0.45, '#d98e5f'], [0.58, '#7d9db0'], [1, '#33566b']]);
    c.fillRect(16, 16, w - 32, h - 32);
    circle(c, 196, 58, 19, '#fff0c4');
    glow(c, 196, 58, 52, 'rgba(255,224,150,.55)');
    c.fillStyle = 'rgba(90,70,90,.55)';
    c.beginPath(); c.ellipse(80, 52, 46, 10, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(150, 40, 34, 8, 0, 0, Math.PI * 2); c.fill();
    for (var r = 0; r < 6; r++) {
      c.beginPath();
      for (var px = 16; px <= w - 16; px += 8) {
        var yy = 118 + r * 10 + Math.sin(px / 22 + r * 2.1) * 2.4;
        if (px === 16) c.moveTo(px, yy); else c.lineTo(px, yy);
      }
      c.strokeStyle = 'rgba(235,245,250,' + (0.35 + r * 0.08).toFixed(2) + ')';
      c.lineWidth = 2; c.stroke();
    }
    /* Lighthouse on its rock, beam on. */
    c.fillStyle = '#2c3e4a';
    c.beginPath(); c.moveTo(28, 128); c.lineTo(58, 104); c.lineTo(84, 128); c.lineTo(84, 150); c.lineTo(28, 150); c.closePath(); c.fill();
    c.fillStyle = '#e8e0cc'; c.fillRect(50, 62, 13, 46);
    c.fillStyle = '#b8452f'; c.fillRect(50, 76, 13, 9); c.fillRect(50, 94, 13, 9);
    c.fillStyle = '#2c3e4a'; c.fillRect(47, 54, 19, 9);
    circle(c, 56, 58, 4, '#ffe9a8');
    c.save(); c.globalAlpha = 0.35; c.fillStyle = '#ffe9a8';
    c.beginPath(); c.moveTo(58, 58); c.lineTo(150, 40); c.lineTo(150, 74); c.closePath(); c.fill(); c.restore();
    /* Brig under sail. */
    c.fillStyle = '#3a2a1a';
    c.beginPath(); c.moveTo(140, 128); c.lineTo(196, 128); c.lineTo(186, 142); c.lineTo(150, 142); c.closePath(); c.fill();
    line(c, 168, 128, 168, 66, '#3a2a1a', 3);
    c.fillStyle = '#f4ead2';
    c.beginPath(); c.moveTo(170, 70); c.lineTo(196, 122); c.lineTo(170, 122); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(166, 76); c.lineTo(144, 122); c.lineTo(166, 122); c.closePath(); c.fill();
    c.fillStyle = '#b8452f';
    c.beginPath(); c.moveTo(168, 66); c.lineTo(184, 70); c.lineTo(168, 75); c.closePath(); c.fill();
    /* Craquelure + a gull or two. */
    c.strokeStyle = 'rgba(70,50,30,.18)'; c.lineWidth = 1;
    for (var k = 0; k < 14; k++) {
      line(c, 20 + rnd(k * 3) * (w - 40), 20 + rnd(k * 5) * (h - 40),
           20 + rnd(k * 7) * (w - 40), 20 + rnd(k * 11) * (h - 40), 'rgba(70,50,30,.16)', 1);
    }
    c.strokeStyle = 'rgba(40,40,50,.7)'; c.lineWidth = 1.8;
    [[104, 44], [126, 34]].forEach(function (g) {
      c.beginPath(); c.arc(g[0] - 6, g[1], 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      c.beginPath(); c.arc(g[0] + 6, g[1], 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    });
    c.restore();
    /* Brass nameplate. */
    fill(c, w / 2 - 52, h - 13, 104, 11, 3, '#a87c2c');
    c.fillStyle = '#3a2a08'; c.font = '8px Verdana, sans-serif'; c.textAlign = 'center';
    c.fillText('THE LIGHT, KEPT', w / 2, h - 4.5);
    c.restore();
  }

  function drawClock(c, t, st) {
    var x = 408, y = 96, w = 118, h = 150;
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
    wood(c, x, y, w, h, '#4a3520', '#241708', 31);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(217,164,65,.55)'; c.lineWidth = 2; c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    /* Arched top. */
    c.fillStyle = '#543d24';
    c.beginPath(); c.arc(x + w / 2, y + 4, w / 2, Math.PI, 0); c.fill();
    circle(c, x + w / 2, y - 52, 6, '#d9a441');
    /* Dial. */
    var cx = x + w / 2, cy = y + 58, r = 44;
    circle(c, cx, cy, r + 5, '#8a6224');
    circle(c, cx, cy, r, '#f0e4c8');
    circle(c, cx, cy, r - 7, '#e9dcbc');
    c.fillStyle = '#3a2c14'; c.font = 'bold 13px Georgia, serif'; c.textAlign = 'center';
    var numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      c.fillText(numerals[i], cx + Math.cos(a) * (r - 15), cy + Math.sin(a) * (r - 15) + 4.5);
      line(c, cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4),
           cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1), '#3a2c14', 2);
    }
    /* Stopped at 8:47 — the clue in plain sight. Second hand dead. */
    var hourA = ((8 + 47 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    var minA = (47 / 60) * Math.PI * 2 - Math.PI / 2;
    c.lineCap = 'round';
    line(c, cx, cy, cx + Math.cos(hourA) * 23, cy + Math.sin(hourA) * 23, '#241a0c', 5);
    line(c, cx, cy, cx + Math.cos(minA) * 34, cy + Math.sin(minA) * 34, '#241a0c', 3.5);
    line(c, cx, cy + 8, cx + 3, cy - 36, '#b8452f', 1.6);
    circle(c, cx, cy, 4.5, '#8a6224');
    c.lineCap = 'butt';
    if (st.clockSeen) {
      c.fillStyle = 'rgba(58,44,20,.85)'; c.font = 'italic 11px Georgia, serif';
      c.fillText('stopped · 8:47', cx, cy + r + 16);
    }
    /* Pendulum case, pendulum at rest, slightly askew. */
    fill(c, x + 22, y + 112, w - 44, h - 124, 4, 'rgba(10,20,26,.75)');
    c.strokeStyle = 'rgba(217,164,65,.4)'; c.lineWidth = 1.5;
    c.strokeRect(x + 22, y + 112, w - 44, h - 124);
    var px = cx + 7;
    line(c, cx, y + 112, px, y + 134, '#c79a3f', 2.5);
    circle(c, px, y + 138, 8, '#d9a441');
    circle(c, px - 2, y + 135, 2.5, '#f6cd77');
  }

  function drawChart(c, t, st) {
    var x = 848, y = 104, w = 132, h = 176;
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(0.018); c.translate(-w / 2, -h / 2);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
    fill(c, 0, 0, w, h, 3, '#e7d9b8');
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.fillStyle = '#d9c69c'; c.fillRect(0, 0, w, 26);
    c.fillStyle = '#4a3a1c'; c.font = 'bold 12px Georgia, serif'; c.textAlign = 'center';
    c.fillText('TIDES · THIS WEEK', w / 2, 17);
    /* Sine tide curve. */
    c.beginPath();
    for (var px = 10; px <= w - 10; px += 4) {
      var yy = 66 + Math.sin((px - 10) / (w - 20) * Math.PI * 4.2) * 20;
      if (px === 10) c.moveTo(px, yy); else c.lineTo(px, yy);
    }
    c.strokeStyle = '#2c5a72'; c.lineWidth = 2.4; c.stroke();
    line(c, 10, 66, w - 10, 66, 'rgba(74,58,28,.4)', 1);
    /* Ruled rows of figures. */
    c.textAlign = 'left'; c.font = '10.5px Georgia, serif';
    var rows = [['Mon', '04:12', '16:40'], ['Tue', '05:03', '17:31'], ['Wed', '05:58', '18:24'],
                ['Thu', '06:51', '19:17'], ['Fri', '07:44', '20:09']];
    rows.forEach(function (row, i) {
      var ry = 108 + i * 14;
      c.fillStyle = i === 3 ? '#8c2f1d' : '#5a4826';
      c.fillText(row[0], 12, ry);
      c.fillText(row[1], 46, ry);
      c.fillText(row[2], 88, ry);
      if (i === 3) line(c, 10, ry + 3, w - 10, ry + 3, '#8c2f1d', 1.6);
    });
    circle(c, w - 18, 40, 8, '#e9dcbc');
    c.strokeStyle = '#8a6224'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(w - 18, 40, 8, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#8a6224';
    c.beginPath(); c.arc(w - 15, 38, 6.5, 0, Math.PI * 2); c.fill();
    /* Pins. */
    circle(c, 10, 8, 4, '#b8452f'); circle(c, w - 10, 8, 4, '#2c5a72');
    c.restore();
  }

  function drawBooks(c, t, st) {
    var x = 84, y = 348, w = 196, h = 218;
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 16; c.shadowOffsetY = 7;
    wood(c, x, y, w, h, '#3d2c1c', '#1c1108', 41);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    var palette = ['#7a3b2e', '#2c5a72', '#51683c', '#8a6224', '#5d4468', '#94502f', '#33566b', '#6e2f3a'];
    for (var shelf = 0; shelf < 3; shelf++) {
      var sy = y + 16 + shelf * 66;
      fill(c, x + 10, sy, w - 20, 52, 2, '#241708');
      var bx = x + 16;
      var i = 0;
      while (bx < x + w - 34) {
        var bw = 11 + rnd(shelf * 40 + i * 3) * 10;
        var bh = 38 + rnd(shelf * 40 + i * 7) * 11;
        var lean = (shelf === 1 && i === 6) ? 0.16 : 0;
        c.save(); c.translate(bx + bw / 2, sy + 52); c.rotate(lean);
        fill(c, -bw / 2, -bh, bw, bh, 2, palette[Math.floor(rnd(shelf * 90 + i * 13) * palette.length)]);
        c.fillStyle = 'rgba(242,201,107,.75)';
        c.fillRect(-bw / 2 + 2, -bh + 6, bw - 4, 2);
        c.fillRect(-bw / 2 + 2, -13, bw - 4, 2);
        c.fillStyle = 'rgba(255,255,255,.16)';
        c.fillRect(-bw / 2 + 1.5, -bh + 2, 2, bh - 4);
        c.restore();
        bx += bw + 2.5; i++;
      }
      /* A jar of shells and a brass telescope share the shelves. */
      if (shelf === 0) {
        fill(c, x + w - 44, sy + 18, 26, 34, 5, 'rgba(170,205,215,.35)');
        c.strokeStyle = 'rgba(220,240,245,.6)'; c.lineWidth = 1.5;
        rr(c, x + w - 44, sy + 18, 26, 34, 5); c.stroke();
        circle(c, x + w - 36, sy + 44, 5, '#e8d8c0');
        circle(c, x + w - 27, sy + 47, 4, '#d9b8a0');
        circle(c, x + w - 31, sy + 38, 3.5, '#f0e4cc');
        fill(c, x + w - 46, sy + 13, 30, 7, 3, '#8a6224');
      }
      if (shelf === 2) {
        c.save(); c.translate(x + 118, sy + 40); c.rotate(-0.32);
        fill(c, 0, -5, 58, 10, 5, '#c79a3f');
        fill(c, 44, -7, 18, 14, 4, '#8a6224');
        circle(c, 62, 0, 5, '#bfe0ea');
        c.restore();
      }
      wood(c, x + 6, sy + 52, w - 12, 9, '#543d24', '#241708', 42 + shelf);
    }
    c.strokeStyle = 'rgba(217,164,65,.4)'; c.lineWidth = 2; c.strokeRect(x + 2, y + 2, w - 4, h - 4);
  }

  function drawDesk(c, t, st) {
    var x = 330, y = 398, w = 330;
    /* Chair back behind the desk. */
    wood(c, 520, 356, 92, 96, '#43301d', '#20150b', 51);
    c.strokeStyle = 'rgba(217,164,65,.35)'; c.lineWidth = 2; c.strokeRect(528, 364, 76, 80);
    for (var s = 0; s < 4; s++) line(c, 542 + s * 17, 368, 542 + s * 17, 440, 'rgba(0,0,0,.5)', 5);
    /* Pedestals + kneehole. */
    wood(c, x + 8, y + 30, 104, 140, '#43301d', '#20150b', 52);
    wood(c, x + w - 112, y + 30, 104, 140, '#43301d', '#20150b', 53);
    fill(c, x + 112, y + 30, w - 224, 140, 0, 'rgba(8,14,18,.55)');
    /* Left drawers, shut. */
    for (var d = 0; d < 3; d++) {
      var dy = y + 42 + d * 44;
      wood(c, x + 18, dy, 84, 36, '#543d24', '#2b1c0e', 54 + d);
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; c.strokeRect(x + 18, dy, 84, 36);
      circle(c, x + 60, dy + 18, 5, '#d9a441');
    }
    /* The centre drawer — lock 1. Slides out when open. */
    var dx = 448, dy2 = 472, dw = 168, dh = 66;
    if (st.drawerOpen) {
      fill(c, dx - 6, dy2 + 40, dw + 12, 34, 3, '#2b1c0e');
      wood(c, dx, dy2 + 18, dw, dh - 12, '#6b4c2a', '#33200f', 57);
      fill(c, dx + 10, dy2 + 24, dw - 20, 26, 2, '#1c1108');
      if (!st.noteTaken) {
        c.save(); c.translate(dx + dw / 2, dy2 + 38); c.rotate(-0.05);
        fill(c, -44, -13, 88, 26, 2, '#e7d9b8');
        c.strokeStyle = 'rgba(90,72,38,.7)'; c.lineWidth = 1.4;
        line(c, -36, -5, 30, -5, 'rgba(90,72,38,.65)', 1.4);
        line(c, -36, 2, 36, 2, 'rgba(90,72,38,.65)', 1.4);
        line(c, -36, 9, 14, 9, 'rgba(140,47,29,.8)', 1.4);
        c.restore();
        glow(c, dx + dw / 2, dy2 + 36, 66, 'rgba(255,233,168,.3)');
      }
      circle(c, dx + dw / 2, dy2 + 62, 6, '#d9a441');
    } else {
      wood(c, dx, dy2, dw, dh, '#543d24', '#2b1c0e', 56);
      c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2.5; c.strokeRect(dx, dy2, dw, dh);
      c.strokeStyle = 'rgba(242,201,107,.28)'; c.lineWidth = 1.5; c.strokeRect(dx + 8, dy2 + 8, dw - 16, dh - 16);
      /* Brass escutcheon. */
      circle(c, dx + dw / 2, dy2 + 26, 11, '#c79a3f');
      circle(c, dx + dw / 2, dy2 + 23, 4, '#241708');
      fill(c, dx + dw / 2 - 2.5, dy2 + 25, 5, 9, 2, '#241708');
      circle(c, dx + dw / 2, dy2 + 50, 6, '#d9a441');
    }
    /* Desktop. */
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
    wood(c, x - 8, y, w + 16, 26, '#6b4c2a', '#33200f', 58);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.fillStyle = 'rgba(255,225,170,.22)'; c.fillRect(x - 8, y, w + 16, 3);
    /* Logbook, open. */
    c.save(); c.translate(470, y - 4); c.rotate(-0.04);
    fill(c, -62, -16, 124, 22, 3, '#e9dcbc');
    line(c, 0, -16, 0, 6, 'rgba(90,72,38,.6)', 2);
    for (var r = 0; r < 3; r++) {
      line(c, -54, -9 + r * 6, -8, -9 + r * 6, 'rgba(90,72,38,.55)', 1.3);
      line(c, 8, -9 + r * 6, 54 - r * 9, -9 + r * 6, 'rgba(90,72,38,.55)', 1.3);
    }
    c.restore();
    /* Spectacles. */
    c.strokeStyle = 'rgba(220,225,230,.8)'; c.lineWidth = 1.8;
    c.beginPath(); c.arc(566, y - 8, 10, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(590, y - 8, 10, 0, Math.PI * 2); c.stroke();
    line(c, 576, y - 10, 580, y - 10, 'rgba(220,225,230,.8)', 1.8);
    /* Candle, still burning, flame dancing. */
    var fx = 622, fy = y - 34;
    fill(c, fx - 9, fy + 8, 18, 26, 3, '#e8dcc0');
    c.fillStyle = '#d9c69c'; c.fillRect(fx - 9, fy + 8, 5, 26);
    fill(c, fx - 16, fy + 32, 32, 6, 3, '#8a6224');
    var sway = Math.sin(t * 6.2) * 2.4 + Math.sin(t * 13.7) * 1.1;
    glow(c, fx + sway, fy - 4, 88, 'rgba(255,190,90,.42)');
    c.fillStyle = '#ffb84d';
    c.beginPath();
    c.moveTo(fx, fy + 8);
    c.quadraticCurveTo(fx - 6, fy - 4, fx + sway, fy - 17);
    c.quadraticCurveTo(fx + 6, fy - 4, fx, fy + 8);
    c.fill();
    c.fillStyle = '#fff0c4';
    c.beginPath();
    c.moveTo(fx, fy + 7);
    c.quadraticCurveTo(fx - 3, fy - 1, fx + sway * 0.7, fy - 9);
    c.quadraticCurveTo(fx + 3, fy - 1, fx, fy + 7);
    c.fill();
    /* Teapot + untouched cup. */
    var tx = 388, ty = y - 2;
    c.fillStyle = '#33566b';
    c.beginPath(); c.ellipse(tx, ty - 16, 26, 19, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)';
    c.beginPath(); c.ellipse(tx - 9, ty - 24, 9, 6, -0.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#33566b'; c.lineWidth = 6;
    c.beginPath(); c.arc(tx + 27, ty - 18, 11, -1.1, 1.2); c.stroke();
    c.fillStyle = '#2c4a5e';
    c.beginPath(); c.moveTo(tx - 24, ty - 22); c.lineTo(tx - 40, ty - 32); c.lineTo(tx - 22, ty - 12); c.closePath(); c.fill();
    circle(c, tx, ty - 37, 5, '#d9a441');
    fill(c, tx + 44, ty - 13, 24, 13, 3, '#e9dcbc');
    c.strokeStyle = '#e9dcbc'; c.lineWidth = 3;
    c.beginPath(); c.arc(tx + 70, ty - 7, 6, -1.2, 1.2); c.stroke();
    /* Ink bottle + quill. */
    fill(c, 404, y - 18, 16, 18, 3, '#14202a');
    c.strokeStyle = '#e8e0cc'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(412, y - 16); c.quadraticCurveTo(428, y - 44, 444, y - 50); c.stroke();
    c.fillStyle = 'rgba(232,224,204,.9)';
    c.beginPath(); c.ellipse(436, y - 44, 14, 5, -0.7, 0, Math.PI * 2); c.fill();
  }

  function drawLampMech(c, t, st) {
    var x = 700, y = 402, w = 150, h = 168;
    /* Pedestal. */
    wood(c, x + 18, y + 96, w - 36, 72, '#3d2c1c', '#1c1108', 61);
    c.strokeStyle = 'rgba(217,164,65,.35)'; c.lineWidth = 2;
    c.strokeRect(x + 28, y + 106, w - 56, 52);
    /* Brass column + great gear. */
    fill(c, x + w / 2 - 11, y + 44, 22, 58, 4, '#8a6224');
    var gx = x + w / 2, gy = y + 62;
    var rot = st.lampOn ? t * 0.55 : 0.4;
    c.save(); c.translate(gx, gy); c.rotate(rot);
    c.fillStyle = '#c79a3f';
    for (var i = 0; i < 12; i++) {
      c.save(); c.rotate((i / 12) * Math.PI * 2);
      c.fillRect(-5, -46, 10, 15);
      c.restore();
    }
    circle(c, 0, 0, 36, '#b98a34');
    circle(c, 0, 0, 27, '#8a6224');
    for (var s = 0; s < 5; s++) {
      var a = (s / 5) * Math.PI * 2;
      line(c, 0, 0, Math.cos(a) * 26, Math.sin(a) * 26, '#6e4f1c', 7);
    }
    circle(c, 0, 0, 9, '#543d24');
    c.restore();
    /* Square socket on the side, waiting for the crank. */
    fill(c, gx + 34, gy - 11, 22, 22, 3, '#543d24');
    fill(c, gx + 40, gy - 5, 10, 10, 1, '#120b05');
    if (st.crankFitted) {
      var ca = st.lampOn ? t * 0.55 : 2.4;
      var hx = gx + 45 + Math.cos(ca) * 30, hy = gy + Math.sin(ca) * 30;
      line(c, gx + 45, gy, hx, hy, '#5a5f64', 7);
      circle(c, hx, hy, 8, '#8a5a34');
      circle(c, hx - 2, hy - 2, 3, '#c79a6b');
    }
    /* Fresnel lens drum on top. */
    var lx = gx, ly = y + 18;
    if (st.lampOn) glow(c, lx, ly, 130, 'rgba(255,233,168,.5)');
    fill(c, lx - 34, ly - 24, 68, 48, 8, st.lampOn ? '#ffe9a8' : '#9db8bd');
    c.save(); rr(c, lx - 34, ly - 24, 68, 48, 8); c.clip();
    for (var p = 0; p < 7; p++) {
      c.fillStyle = p % 2 ? 'rgba(120,90,30,.28)' : 'rgba(255,255,255,.3)';
      c.fillRect(lx - 34 + p * 10, ly - 24, 5, 48);
    }
    if (st.lampOn) {
      var flick = 0.85 + 0.15 * Math.sin(t * 9.3);
      glow(c, lx, ly, 46, 'rgba(255,255,240,' + (0.85 * flick).toFixed(3) + ')');
    }
    c.restore();
    c.strokeStyle = '#8a6224'; c.lineWidth = 4; rr(c, lx - 34, ly - 24, 68, 48, 8); c.stroke();
    fill(c, lx - 40, ly - 32, 80, 10, 4, '#543d24');
    fill(c, lx - 40, ly + 22, 80, 10, 4, '#543d24');
    circle(c, lx, ly - 38, 5, '#d9a441');
    /* Small plaque. */
    fill(c, x + 24, y + 140, w - 48, 16, 3, '#a87c2c');
    c.fillStyle = '#3a2a08'; c.font = '8px Verdana, sans-serif'; c.textAlign = 'center';
    c.fillText('LAMP · WIND DAILY', gx, y + 151);
  }

  function drawSafe(c, t, st) {
    var x = 884, y = 420, w = 122, h = 132;
    /* Stand. */
    wood(c, x - 6, y + h, w + 12, 16, '#3d2c1c', '#1c1108', 71);
    line(c, x + 8, y + h + 16, x + 2, y + h + 34, '#2b1c0e', 8);
    line(c, x + w - 8, y + h + 16, x + w - 2, y + h + 34, '#2b1c0e', 8);
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 16; c.shadowOffsetY = 7;
    fill(c, x, y, w, h, 10, grad(c, x, y, x + w, y + h, [[0, '#3d4a50'], [0.5, '#2a363c'], [1, '#1c262c']]));
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(200,220,225,.25)'; c.lineWidth = 2; rr(c, x + 3, y + 3, w - 6, h - 6, 8); c.stroke();
    /* Rivets. */
    [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14], [w / 2, 12], [w / 2, h - 12]].forEach(function (p) {
      circle(c, x + p[0], y + p[1], 4, '#5a6a70');
      circle(c, x + p[0] - 1, y + p[1] - 1, 1.6, '#aebec4');
    });
    if (st.safeOpen) {
      fill(c, x + 14, y + 14, w - 28, h - 28, 6, '#0a1216');
      if (!st.crankTaken) {
        /* The crank, resting inside on green baize. */
        fill(c, x + 18, y + h - 44, w - 36, 26, 3, '#1e4034');
        glow(c, x + w / 2, y + 62, 58, 'rgba(255,233,168,.32)');
        c.strokeStyle = '#9aa2a8'; c.lineWidth = 8; c.lineCap = 'round';
        c.beginPath();
        c.moveTo(x + 34, y + 84); c.lineTo(x + 62, y + 84); c.lineTo(x + 62, y + 52); c.lineTo(x + 90, y + 52);
        c.stroke(); c.lineCap = 'butt';
        circle(c, x + 90, y + 52, 9, '#8a5a34');
        fill(c, x + 26, y + 76, 16, 16, 2, '#5a5f64');
      } else {
        c.fillStyle = 'rgba(201,185,149,.7)'; c.font = 'italic 13px Georgia, serif'; c.textAlign = 'center';
        c.fillText('empty, but for', x + w / 2, y + 58);
        c.fillText('a smell of iron', x + w / 2, y + 76);
      }
      /* Door swung toward the viewer. */
      c.save(); c.translate(x + w - 4, y); c.transform(0.32, 0.06, 0, 1, 0, 0);
      fill(c, 0, 6, w - 20, h - 12, 8, grad(c, 0, 0, w, 0, [[0, '#46555c'], [1, '#2a363c']]));
      circle(c, 26, h / 2, 15, '#5a6a70');
      c.restore();
    } else {
      /* Keypad plate + handle wheel. */
      fill(c, x + 26, y + 20, w - 52, 52, 6, '#14202a');
      c.strokeStyle = 'rgba(143,208,160,.5)'; c.lineWidth = 1.5;
      rr(c, x + 26, y + 20, w - 52, 52, 6); c.stroke();
      for (var r = 0; r < 3; r++) {
        for (var col = 0; col < 3; col++) {
          circle(c, x + 42 + col * 20, y + 34 + r * 15, 5.5, '#c79a3f');
          circle(c, x + 40 + col * 20, y + 32 + r * 15, 2, '#f6cd77');
        }
      }
      var hx = x + w / 2, hy = y + 100;
      c.strokeStyle = '#8a9aa0'; c.lineWidth = 5;
      c.beginPath(); c.arc(hx, hy, 17, 0, Math.PI * 2); c.stroke();
      for (var s = 0; s < 3; s++) {
        var a = (s / 3) * Math.PI * 2 + 0.5;
        line(c, hx, hy, hx + Math.cos(a) * 17, hy + Math.sin(a) * 17, '#8a9aa0', 4);
      }
      circle(c, hx, hy, 5, '#5a6a70');
      c.fillStyle = 'rgba(220,232,236,.75)'; c.font = '8px Verdana, sans-serif'; c.textAlign = 'center';
      c.fillText('WREN & SONS · No 47', hx, y + h - 8);
    }
  }

  function drawCabinet(c, t, st) {
    var x = 1004, y = 128, w = 138, h = 300;
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 16; c.shadowOffsetY = 7;
    wood(c, x, y, w, h, '#3d2c1c', '#1c1108', 81);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    /* Arched glass door. */
    c.save();
    c.beginPath();
    c.moveTo(x + 12, y + h - 54);
    c.lineTo(x + 12, y + 52);
    c.quadraticCurveTo(x + w / 2, y - 8, x + w - 12, y + 52);
    c.lineTo(x + w - 12, y + h - 54);
    c.closePath(); c.clip();
    c.fillStyle = grad(c, 0, y, 0, y + h, [[0, '#1c3538'], [1, '#10222a']]);
    c.fillRect(x, y, w, h);
    /* Shelves: bottles, a sextant, charts in tubes. */
    [86, 150, 214].forEach(function (off, i) {
      wood(c, x + 10, y + off + 34, w - 20, 8, '#543d24', '#241708', 82 + i);
    });
    var bottleCols = ['#3f6b4f', '#7a4a2e', '#33566b', '#6e2f3a'];
    bottleCols.forEach(function (col, i) {
      var bx = x + 26 + i * 26;
      fill(c, bx, y + 84, 17, 36, 4, col);
      fill(c, bx + 5, y + 70, 7, 16, 2, col);
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(bx + 3, y + 88, 3.5, 28);
      fill(c, bx + 3, y + 98, 11, 13, 1, '#e7d9b8');
    });
    /* Sextant on the middle shelf. */
    c.strokeStyle = '#c79a3f'; c.lineWidth = 4;
    c.beginPath(); c.arc(x + 52, y + 158, 30, Math.PI * 0.15, Math.PI * 0.95); c.stroke();
    line(c, x + 52, y + 158, x + 28, y + 180, '#c79a3f', 4);
    line(c, x + 52, y + 158, x + 78, y + 176, '#c79a3f', 4);
    circle(c, x + 52, y + 158, 5, '#8a6224');
    /* Rolled charts. */
    for (var i = 0; i < 3; i++) {
      fill(c, x + 92 + i * 13, y + 140 + (i % 2) * 8, 10, 44 - (i % 2) * 8, 4, i === 1 ? '#d9c69c' : '#e7d9b8');
      c.fillStyle = '#8c2f1d'; c.fillRect(x + 92 + i * 13, y + 158 + (i % 2) * 8, 10, 4);
    }
    /* Bottom shelf: the iron key on a hook, once you can see it. */
    if (!st.ironKeyTaken) {
      var kx = x + w / 2, ky = y + 238;
      if (st.cabinetOpen) glow(c, kx, ky + 18, 56, 'rgba(255,233,168,.4)');
      c.strokeStyle = '#3a3f44'; c.lineWidth = 6;
      c.beginPath(); c.arc(kx, ky, 12, 0, Math.PI * 2); c.stroke();
      line(c, kx, ky + 11, kx, ky + 46, '#3a3f44', 7);
      line(c, kx, ky + 34, kx + 14, ky + 34, '#3a3f44', 6);
      line(c, kx, ky + 45, kx + 11, ky + 45, '#2c3034', 6);
      c.strokeStyle = 'rgba(220,225,230,.5)'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(kx, ky, 12, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
    }
    /* Glass sheen, gone once open. */
    if (!st.cabinetOpen) {
      c.save(); c.globalAlpha = 0.13; c.fillStyle = '#dff2f7';
      c.beginPath();
      c.moveTo(x + 30, y + h - 54); c.lineTo(x + 78, y + 20); c.lineTo(x + 104, y + 20); c.lineTo(x + 56, y + h - 54);
      c.closePath(); c.fill(); c.restore();
    }
    c.restore();
    c.strokeStyle = 'rgba(217,164,65,.55)'; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x + 12, y + h - 54);
    c.lineTo(x + 12, y + 52);
    c.quadraticCurveTo(x + w / 2, y - 8, x + w - 12, y + 52);
    c.lineTo(x + w - 12, y + h - 54);
    c.stroke();
    /* Three dials in a brass plate at the base. */
    var py = y + h - 44;
    fill(c, x + 10, py, w - 20, 36, 6, grad(c, 0, py, 0, py + 36, [[0, '#a87c2c'], [1, '#7c551e']]));
    c.strokeStyle = 'rgba(60,38,8,.8)'; c.lineWidth = 2; rr(c, x + 10, py, w - 20, 36, 6); c.stroke();
    var glyphs = st.dialGlyphs || ['◎', '⌒', '⚓'];
    for (var d = 0; d < 3; d++) {
      var cx = x + 34 + d * 36, cy = py + 18;
      circle(c, cx, cy, 14, '#2a1c08');
      circle(c, cx, cy, 12, '#f0e4c8');
      c.fillStyle = st.cabinetOpen ? '#2e6b3e' : '#3a2c14';
      c.font = '15px Georgia, serif'; c.textAlign = 'center';
      c.fillText(glyphs[d], cx, cy + 5.5);
      c.fillStyle = '#f6cd77';
      c.beginPath(); c.moveTo(cx - 4, cy - 17); c.lineTo(cx + 4, cy - 17); c.lineTo(cx, cy - 12); c.closePath(); c.fill();
    }
    if (st.cabinetOpen) {
      c.fillStyle = '#8fd0a0'; c.font = 'italic 12px Georgia, serif'; c.textAlign = 'center';
      c.fillText('unlatched', x + w / 2, y + h + 18);
    }
  }

  function drawDoor(c, t, st) {
    var x = 1162, y = 118, w = 104, h = 452;
    /* Stone surround. */
    fill(c, x - 10, y - 14, w + 20, h + 14, 6, '#2c3a40');
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2;
    for (var i = 0; i < 6; i++) line(c, x - 10, y + 60 + i * 74, x + w + 10, y + 60 + i * 74, 'rgba(0,0,0,.35)', 2);
    if (st.doorOpen) {
      /* Night air and the cliff path beyond. */
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.fillStyle = grad(c, 0, y, 0, y + h, [[0, '#16324e'], [0.6, '#1d4258'], [1, '#0e2434']]);
      c.fillRect(x, y, w, h);
      for (var s = 0; s < 26; s++) {
        c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t + s));
        circle(c, x + 8 + rnd(s * 3) * (w - 16), y + 12 + rnd(s * 7) * 190, 1.3, '#eaf4ff');
      }
      c.globalAlpha = 1;
      circle(c, x + 72, y + 58, 17, '#e8eef2');
      glow(c, x + 72, y + 58, 56, 'rgba(220,235,255,.4)');
      c.fillStyle = '#0a1826';
      c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + 30, y + 330); c.lineTo(x + w, y + 392); c.lineTo(x + w, y + h); c.closePath(); c.fill();
      glow(c, x + w / 2, y + h - 40, 150, 'rgba(190,225,245,.35)');
      c.restore();
      /* Door leaf swung in. */
      c.save(); c.translate(x, y); c.transform(0.42, 0.05, 0, 1, 0, 0);
      wood(c, 0, 0, w, h, '#543d24', '#2b1c0e', 91);
      c.restore();
    } else {
      wood(c, x, y, w, h, '#4a3520', '#241708', 91);
      /* Planks + iron bands + studs. */
      for (var p = 1; p < 4; p++) line(c, x + p * (w / 4), y, x + p * (w / 4), y + h, 'rgba(0,0,0,.55)', 3);
      [64, 226, 388].forEach(function (off) {
        fill(c, x, y + off, w, 20, 2, '#23282c');
        for (var s2 = 0; s2 < 4; s2++) {
          circle(c, x + 14 + s2 * 26, y + off + 10, 4, '#4a545a');
          circle(c, x + 13 + s2 * 26, y + off + 9, 1.5, '#9fb2ba');
        }
      });
      /* Ring handle + keyhole plate. */
      circle(c, x + 26, y + 250, 13, '#2c3034');
      c.strokeStyle = '#3a4046'; c.lineWidth = 6;
      c.beginPath(); c.arc(x + 26, y + 272, 17, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = 'rgba(220,225,230,.35)'; c.lineWidth = 2;
      c.beginPath(); c.arc(x + 26, y + 272, 17, Math.PI * 1.05, Math.PI * 1.5); c.stroke();
      fill(c, x + 16, y + 300, 20, 34, 5, '#8a6224');
      circle(c, x + 26, y + 312, 5, '#120b05');
      fill(c, x + 23.5, y + 315, 5, 11, 2, '#120b05');
      /* Draught under the door. */
      c.fillStyle = 'rgba(190,225,245,.28)';
      c.fillRect(x + 4, y + h - 4, w - 8, 3);
    }
    c.strokeStyle = 'rgba(217,164,65,.4)'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  function drawSigns(c, t, st) {
    if (!st.signsRevealed) return;
    /* Beam from the lens to the wall beside the chart. */
    var lx = 775, ly = 420;
    var tx = 920, ty = 338;
    c.save();
    var beam = grad(c, lx, ly, tx, ty, [[0, 'rgba(255,233,168,.5)'], [1, 'rgba(255,233,168,.10)']]);
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(lx + 30, ly - 16);
    c.lineTo(tx + 96, ty - 44);
    c.lineTo(tx + 96, ty + 52);
    c.lineTo(lx + 30, ly + 16);
    c.closePath(); c.fill();
    c.restore();
    glow(c, tx, ty, 150, 'rgba(255,233,168,.34)');
    /* Three signs in old paint, lit up: wave, star, moon. */
    var signs = ['≈', '★', '☾'];
    var labels = ['wave', 'star', 'moon'];
    signs.forEach(function (g, i) {
      var sx = 858 + i * 62, sy = 338;
      var pulse = 0.82 + 0.18 * Math.sin(t * 2.2 + i * 1.3);
      c.save(); c.globalAlpha = pulse;
      circle(c, sx, sy, 26, 'rgba(20,36,40,.55)');
      c.strokeStyle = 'rgba(242,201,107,.85)'; c.lineWidth = 2;
      c.beginPath(); c.arc(sx, sy, 26, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffe9a8';
      c.font = '30px Georgia, serif'; c.textAlign = 'center';
      c.shadowColor = 'rgba(255,220,130,.9)'; c.shadowBlur = 14;
      c.fillText(g, sx, sy + 11);
      c.shadowBlur = 0;
      c.font = 'italic 12px Georgia, serif'; c.fillStyle = 'rgba(255,233,184,.9)';
      c.fillText(labels[i], sx, sy + 44);
      c.restore();
    });
  }

  function drawRugAndPlant(c, t, st) {
    /* Rug with woven waves, stars and moons. */
    c.save();
    c.beginPath();
    c.moveTo(430, 592); c.lineTo(800, 592); c.lineTo(852, 668); c.lineTo(378, 668);
    c.closePath(); c.clip();
    c.fillStyle = '#5d2f36'; c.fillRect(370, 586, 490, 90);
    c.fillStyle = '#6e3a40'; c.fillRect(392, 600, 446, 60);
    c.strokeStyle = 'rgba(242,201,107,.6)'; c.lineWidth = 3;
    c.strokeRect(398, 604, 434, 52);
    for (var i = 0; i < 9; i++) {
      var x = 438 + i * 44;
      c.strokeStyle = 'rgba(150,205,230,.75)'; c.lineWidth = 2.4;
      c.beginPath(); c.arc(x, 626, 12, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
      c.beginPath(); c.arc(x, 638, 12, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
      c.fillStyle = 'rgba(242,201,107,.85)';
      c.font = '13px Georgia, serif'; c.textAlign = 'center';
      c.fillText(i % 2 ? '☾' : '★', x + 22, 634);
    }
    /* Pale scuffed corner. */
    glow(c, 806, 652, 56, 'rgba(240,225,200,.22)');
    c.restore();
    /* Fern in a brass pot. */
    var px = 1072, py = 556;
    fill(c, px - 30, py - 6, 60, 42, 6, grad(c, px - 30, py, px + 30, py, [[0, '#8a6224'], [0.5, '#c79a3f'], [1, '#7c551e']]));
    fill(c, px - 34, py - 14, 68, 12, 5, '#a87c2c');
    for (var f = 0; f < 11; f++) {
      var a = -Math.PI / 2 + (f - 5) * 0.24 + Math.sin(t * 0.9 + f) * 0.012;
      var len = 58 + rnd(f * 3) * 34;
      var ex = px + Math.cos(a) * len, ey = py - 12 + Math.sin(a) * len * 0.82;
      c.strokeStyle = f % 2 ? '#3f6b4f' : '#4d7d5a'; c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(px, py - 12);
      c.quadraticCurveTo(px + Math.cos(a) * len * 0.5, py - 12 + Math.sin(a) * len * 0.62 - 8, ex, ey + 12);
      c.stroke();
      for (var lf = 1; lf < 6; lf++) {
        var q = lf / 6;
        var qx = px + Math.cos(a) * len * q;
        var qy = py - 12 + Math.sin(a) * len * 0.82 * q - Math.sin(q * Math.PI) * 7 + q * q * 12;
        line(c, qx, qy, qx + 9, qy - 5, 'rgba(96,150,104,.9)', 2.2);
        line(c, qx, qy, qx - 9, qy - 5, 'rgba(96,150,104,.9)', 2.2);
      }
    }
    /* Luggage label. */
    c.save(); c.translate(px + 22, py + 14); c.rotate(0.14);
    fill(c, -20, -8, 40, 16, 2, '#e7d9b8');
    line(c, -15, -2, 15, -2, 'rgba(90,72,38,.7)', 1.3);
    line(c, -15, 3, 9, 3, 'rgba(90,72,38,.7)', 1.3);
    c.restore();
    /* Firewood basket by the door, and boots. */
    wood(c, 1036, 596, 96, 52, '#543d24', '#2b1c0e', 95);
    for (var lg = 0; lg < 4; lg++) {
      c.save(); c.translate(1054 + lg * 20, 600); c.rotate(-0.2 + lg * 0.13);
      fill(c, -7, -34, 14, 38, 6, '#6b4c2a');
      circle(c, 0, -34, 7, '#d9c69c');
      circle(c, 0, -34, 3.5, '#b89a6c');
      c.restore();
    }
    c.fillStyle = '#241708';
    fill(c, 1146, 622, 34, 26, 5, '#241708');
    fill(c, 1146, 642, 46, 12, 5, '#1c1108');
    fill(c, 1196, 622, 34, 26, 5, '#2b1c0e');
    fill(c, 1196, 642, 46, 12, 5, '#20150b');
  }

  function drawDust(c, t) {
    for (var i = 0; i < 46; i++) {
      var x = (rnd(i * 3) * W + Math.sin(t * 0.14 + i * 1.7) * 26 + W) % W;
      var y = 90 + ((rnd(i * 7) * 470 + t * (4 + rnd(i) * 7)) % 480);
      c.globalAlpha = 0.10 + 0.16 * Math.abs(Math.sin(t * 0.8 + i * 2.3));
      circle(c, x, y, 1 + rnd(i * 5) * 1.6, '#ffe9c4');
    }
    c.globalAlpha = 1;
  }

  function drawHover(c, st) {
    if (!st.hoverRect || st.overlayOpen) return;
    var r = st.hoverRect;
    c.save();
    c.strokeStyle = 'rgba(242,201,107,.85)';
    c.lineWidth = 2.4;
    c.setLineDash([9, 7]);
    c.lineDashOffset = -performance.now() / 60;
    rr(c, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 12);
    c.stroke();
    c.setLineDash([]);
    glow(c, r.x + r.w / 2, r.y + r.h / 2, Math.max(r.w, r.h) * 0.62, 'rgba(255,220,140,.13)');
    c.restore();
  }

  function drawVignette(c, st) {
    var g = c.createRadialGradient(W / 2, H / 2 - 30, H * 0.42, W / 2, H / 2, H * 0.98);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(2,8,12,.52)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (st.doorOpen) glow(c, 1214, 360, 320, 'rgba(190,225,245,.20)');
  }

  function draw(c, st, t) {
    drawWalls(c, t);
    drawWindow(c, t, st);
    drawPainting(c, t, st);
    drawClock(c, t, st);
    drawChart(c, t, st);
    drawSigns(c, t, st);
    drawCabinet(c, t, st);
    drawDoor(c, t, st);
    drawBooks(c, t, st);
    drawDesk(c, t, st);
    drawLampMech(c, t, st);
    drawSafe(c, t, st);
    drawRugAndPlant(c, t, st);
    drawDust(c, t);
    drawHover(c, st);
    drawVignette(c, st);
  }

  window.KeeperArt = { draw: draw, W: W, H: H };
})();
