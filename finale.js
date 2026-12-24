/* =========================================================
   A VERY DESI CHRISTMAS — finale.js
   Chapter 6: live 9:16 animated reel + in-browser video recorder
   ========================================================= */
(() => {
  'use strict';
  const { $, $$, clamp, esc, toast, burst, confetti, siteUrl, openWhatsApp, nativeShare, downloadBlob } = window.DX;

  const canvas = $('#finaleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const TAU = Math.PI * 2;

  const THEMES = {
    delhi: { accent: '#ffd17a', name: 'Delhi Fog' },
    mumbai: { accent: '#ffb0e6', name: 'Mumbai Neon' },
    kashmir: { accent: '#d8efff', name: 'Kashmir Snow' }
  };

  const state = {
    theme: 'delhi',
    to: ($('#reelTo') && $('#reelTo').value) || 'Everyone',
    from: ($('#reelFrom') && $('#reelFrom').value) || 'Your Name',
    msg: ($('#reelMsg') && $('#reelMsg').value) || 'May your days be merry, your chai strong, and your relatives\' questions far away. 🎄',
    tag: ($('#reelTag') && $('#reelTag').value) || '#DesiXmas2026'
  };

  // If the visitor already scanned their name, use it as the default sender
  if (window.DX.lastScan && $('#reelFrom') && $('#reelFrom').value === 'Your Name') {
    state.from = window.DX.lastScan.slice(0, 20);
    $('#reelFrom').value = state.from;
  }

  /* ---------------- deterministic decorative data ---------------- */
  const stars = Array.from({ length: 72 }, () => ({
    x: Math.random() * W, y: 20 + Math.random() * 640,
    r: 0.5 + Math.random() * 1.6, ph: Math.random() * TAU, sp: 0.6 + Math.random() * 1.8
  }));

  const flakes = Array.from({ length: 86 }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    r: 0.9 + Math.random() * 2.6, sp: 16 + Math.random() * 44,
    dr: 6 + Math.random() * 20, ph: Math.random() * TAU, a: 0.28 + Math.random() * 0.55
  }));

  const buildings = (() => {
    const arr = [];
    let x = -14;
    while (x < W + 10) {
      const w = 28 + Math.random() * 38;
      const mid = 1 - Math.abs((x + w / 2) - W / 2) / (W / 2);
      const h = 120 + mid * 160 + Math.random() * 70;
      const cols = Math.max(1, Math.floor((w - 10) / 13));
      const rows = Math.floor((h - 14) / 20);
      const windows = [];
      for (let r = 0; r < rows; r++) {
        for (let ci = 0; ci < cols; ci++) {
          if (Math.random() < 0.46) {
            windows.push({
              x: 6 + ci * ((w - 12) / cols) + 2,
              y: 12 + r * 19,
              hue: Math.random() < 0.34 ? '#ff8c5a' : (Math.random() < 0.5 ? '#7dffcf' : '#ffe08a'),
              ph: Math.random() * TAU
            });
          }
        }
      }
      arr.push({ x, w, h, windows });
      x += w + 2;
    }
    return arr;
  })();

  /* ---------------- helpers ---------------- */
  function rgba(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function wrapLines(c, text, maxW, maxLines) {
    const words = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let cur = '';
    for (const word of words) {
      const test = cur ? cur + ' ' + word : word;
      if (c.measureText(test).width <= maxW || !cur) cur = test;
      else { lines.push(cur); cur = word; }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      let last = kept[maxLines - 1];
      while (last.length > 4 && c.measureText(last + '…').width > maxW) last = last.slice(0, -1).trim();
      kept[maxLines - 1] = last + '…';
      return kept;
    }
    return lines;
  }

  function fitFont(c, text, maxW, start, min, fontFn) {
    let size = start;
    while (size > min) {
      c.font = fontFn(size);
      if (c.measureText(text).width <= maxW) break;
      size -= 2;
    }
    c.font = fontFn(size);
    return size;
  }

  function drawPine(c, x, base, h, color) {
    c.fillStyle = color;
    c.fillRect(x - 2, base - 12, 4, 14);
    for (let i = 0; i < 3; i++) {
      const topY = base - h + i * h * 0.22;
      const botY = base - h * 0.12 - (2 - i) * h * 0.18;
      const half = h * 0.13 * (1 + i * 0.55);
      c.beginPath();
      c.moveTo(x, topY);
      c.lineTo(x + half, botY);
      c.lineTo(x - half, botY);
      c.closePath();
      c.fill();
    }
  }

  function drawLitTree(c, x, base, h, t, colors) {
    drawPine(c, x, base, h, '#0c3b2b');
    const pts = [
      [0.02, -0.9], [0.12, -0.74], [-0.13, -0.68], [0.19, -0.5], [-0.2, -0.45],
      [0.25, -0.28], [-0.24, -0.22], [0.06, -0.36], [-0.06, -0.58]
    ];
    pts.forEach((p, i) => {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.4));
      c.save();
      c.globalAlpha = tw;
      c.fillStyle = colors[i % colors.length];
      c.shadowColor = colors[i % colors.length];
      c.shadowBlur = 12;
      c.beginPath();
      c.arc(x + p[0] * h, base + p[1] * h, Math.max(2.6, h * 0.024), 0, TAU);
      c.fill();
      c.restore();
    });
    // star on top
    c.save();
    c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3);
    c.fillStyle = '#ffe08a';
    c.shadowColor = '#ffd66b';
    c.shadowBlur = 16;
    c.beginPath();
    c.arc(x, base - h - 2, 4.5, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawSleigh(c, x, y, s, t, tint) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    // sparkle trail
    for (let i = 0; i < 7; i++) {
      const px = -78 - i * 22;
      const py = Math.sin(t * 3.2 + i * 1.3) * 5 + i * 1.2;
      const a = Math.max(0, 0.7 * (1 - i / 8) * (0.6 + 0.4 * Math.sin(t * 5 + i)));
      c.fillStyle = `rgba(255,224,138,${a})`;
      c.beginPath();
      c.arc(px, py, Math.max(0.8, 2.6 - i * 0.25), 0, TAU);
      c.fill();
    }
    c.fillStyle = tint;
    c.strokeStyle = tint;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // reindeer
    c.beginPath();
    c.ellipse(66, -10, 20, 9, -0.08, 0, TAU);
    c.fill();
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(76, -14);
    c.lineTo(86, -28);
    c.stroke();
    c.beginPath();
    c.ellipse(91, -31, 9, 6.5, 0.15, 0, TAU);
    c.fill();
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(88, -37); c.lineTo(82, -49);
    c.moveTo(85, -43); c.lineTo(78, -46);
    c.moveTo(92, -38); c.lineTo(96, -49);
    c.moveTo(93, -44); c.lineTo(100, -46);
    c.stroke();
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(52, -2); c.lineTo(44, 18);
    c.moveTo(66, -2); c.lineTo(72, 18);
    c.moveTo(78, -2); c.lineTo(84, 18);
    c.stroke();
    c.beginPath();
    c.moveTo(47, -12);
    c.lineTo(40, -18);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(58, -16);
    c.quadraticCurveTo(28, -22, 2, -8);
    c.stroke();

    // sleigh
    c.beginPath();
    c.moveTo(-62, -4);
    c.quadraticCurveTo(-40, -22, -4, -16);
    c.lineTo(6, -2);
    c.quadraticCurveTo(10, 8, -2, 12);
    c.lineTo(-50, 12);
    c.quadraticCurveTo(-66, 10, -62, -4);
    c.closePath();
    c.fill();
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-68, 17);
    c.quadraticCurveTo(-34, 26, 18, 16);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-44, 12); c.lineTo(-44, 17);
    c.moveTo(0, 11); c.lineTo(2, 17);
    c.stroke();

    // santa
    c.beginPath();
    c.ellipse(-28, -20, 11, 14, 0.08, 0, TAU);
    c.fill();
    c.beginPath();
    c.arc(-27, -38, 8, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-35, -42);
    c.lineTo(-19, -43);
    c.lineTo(-22, -58);
    c.closePath();
    c.fill();
    // sack
    c.beginPath();
    c.arc(-50, -16, 11, 0, TAU);
    c.fill();
    c.restore();
  }

  function drawStars(c, t) {
    for (const s of stars) {
      const a = 0.18 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      c.globalAlpha = a;
      c.fillStyle = '#fff6dc';
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /* =========================================================
     THEME 1 — DELHI WINTER FOG
     ========================================================= */
  function drawDelhi(c, t) {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#071421');
    sky.addColorStop(0.36, '#122b3c');
    sky.addColorStop(0.62, '#4c3a3b');
    sky.addColorStop(0.8, '#a9693f');
    sky.addColorStop(1, '#1a1510');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    drawStars(c, t);

    // moon glow
    const mx = 420, my = 318;
    let g = c.createRadialGradient(mx, my, 4, mx, my, 120);
    g.addColorStop(0, 'rgba(255,235,190,.5)');
    g.addColorStop(1, 'rgba(255,235,190,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(mx, my, 120, 0, TAU);
    c.fill();
    c.fillStyle = '#fff2cf';
    c.beginPath();
    c.arc(mx, my, 34, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(210,180,130,.35)';
    c.beginPath();
    c.arc(mx - 10, my - 7, 7, 0, TAU);
    c.arc(mx + 9, my + 9, 5, 0, TAU);
    c.fill();

    // far skyline
    c.fillStyle = 'rgba(6,21,28,.72)';
    const far = [[0, 690, 58, 64], [48, 668, 42, 86], [86, 700, 52, 54], [132, 680, 36, 74], [376, 676, 46, 78], [414, 698, 52, 56], [462, 668, 44, 86], [500, 695, 40, 59]];
    far.forEach(([x, y, w, h]) => c.fillRect(x, y, w, h + 80));

    // India Gate silhouette
    c.fillStyle = '#081410';
    c.fillRect(186, 558, 168, 40);
    c.fillRect(170, 590, 200, 14);
    c.fillRect(200, 604, 34, 166);
    c.fillRect(306, 604, 34, 166);
    c.strokeStyle = '#081410';
    c.lineWidth = 16;
    c.beginPath();
    c.moveTo(234, 654);
    c.quadraticCurveTo(270, 574, 306, 654);
    c.stroke();
    // cupola
    c.beginPath();
    c.arc(270, 558, 18, Math.PI, 0);
    c.fill();
    c.fillRect(266, 522, 8, 18);
    c.beginPath();
    c.arc(270, 520, 5, 0, TAU);
    c.fill();

    // Qutub Minar
    c.beginPath();
    c.moveTo(448, 770);
    c.lineTo(458, 456);
    c.lineTo(482, 456);
    c.lineTo(492, 770);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,214,122,.28)';
    [512, 558, 606, 656, 708].forEach((y, i) => {
      const half = 12 + i * 0.6;
      c.fillRect(462 - i * 1.2 - half, y, half * 2 + 2, 5);
    });

    // ground
    const gr = c.createLinearGradient(0, 756, 0, H);
    gr.addColorStop(0, '#0d1b14');
    gr.addColorStop(0.45, '#07130d');
    gr.addColorStop(1, '#020806');
    c.fillStyle = gr;
    c.fillRect(0, 760, W, 200);

    // lit trees
    drawLitTree(c, 50, 802, 188, t, ['#ffd66b', '#ff7b6b', '#7dffcf', '#ffe08a']);
    drawLitTree(c, 112, 820, 122, t, ['#7dffcf', '#ffd66b', '#ff9d7a']);
    drawLitTree(c, 508, 800, 158, t, ['#ffd66b', '#ff8f7a', '#7dffcf']);

    // drifting fog ribbons
    for (let i = 0; i < 5; i++) {
      const fx = ((t * (10 + i * 3) + i * 150) % (W + 300)) - 150;
      const fy = 600 + i * 26;
      const fg = c.createRadialGradient(fx, fy, 0, fx, fy, 190);
      fg.addColorStop(0, `rgba(220,231,234,${0.075 - i * 0.008})`);
      fg.addColorStop(1, 'rgba(220,231,234,0)');
      c.fillStyle = fg;
      c.beginPath();
      c.ellipse(fx, fy, 190, 34, 0, 0, TAU);
      c.fill();
    }
  }

  /* =========================================================
     THEME 2 — MUMBAI NEON NIGHTS
     ========================================================= */
  function drawMumbai(c, t) {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#050218');
    sky.addColorStop(0.34, '#1c0b3d');
    sky.addColorStop(0.6, '#5a155f');
    sky.addColorStop(0.8, '#bf2f61');
    sky.addColorStop(1, '#170a2b');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    drawStars(c, t);

    // synthwave sun
    const sx = 270, sy = 548, sr = 134;
    c.save();
    c.beginPath();
    c.arc(sx, sy, sr, 0, TAU);
    c.clip();
    const sg = c.createLinearGradient(0, sy - sr, 0, sy + sr);
    sg.addColorStop(0, '#ffe38a');
    sg.addColorStop(0.42, '#ff8a7a');
    sg.addColorStop(1, '#c1339a');
    c.fillStyle = sg;
    c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    // retro sun stripes
    c.fillStyle = 'rgba(43,13,70,.9)';
    for (let i = 0; i < 7; i++) {
      const y = sy + 18 + i * 18;
      c.fillRect(sx - sr, y, sr * 2, 4 + i * 1.7);
    }
    c.restore();
    // sun halo
    const halo = c.createRadialGradient(sx, sy, sr * 0.7, sx, sy, sr * 2.1);
    halo.addColorStop(0, 'rgba(255,120,160,.28)');
    halo.addColorStop(1, 'rgba(255,120,160,0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(sx, sy, sr * 2.1, 0, TAU);
    c.fill();

    // skyline
    for (const b of buildings) {
      const top = 776 - b.h;
      const bg = c.createLinearGradient(0, top, 0, 790);
      bg.addColorStop(0, '#140b33');
      bg.addColorStop(1, '#08051a');
      c.fillStyle = bg;
      c.fillRect(b.x, top, b.w, b.h + 34);
      // roof antenna
      c.fillStyle = '#0b0620';
      c.fillRect(b.x + b.w * 0.3, top - 10, 4, 10);
      c.fillStyle = 'rgba(255,93,122,.85)';
      c.beginPath();
      c.arc(b.x + b.w * 0.3 + 2, top - 12, 2.2, 0, TAU);
      c.fill();
      // windows
      for (const win of b.windows) {
        const flick = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.7 + win.ph));
        c.globalAlpha = flick;
        c.fillStyle = win.hue;
        c.fillRect(b.x + win.x, top + win.y, 4.5, 7);
      }
      c.globalAlpha = 1;
    }

    // Gateway of India silhouette with warm outline lights
    c.fillStyle = '#0a051d';
    c.fillRect(118, 604, 136, 42);
    c.fillRect(128, 644, 26, 140);
    c.fillRect(218, 644, 26, 140);
    c.beginPath();
    c.arc(186, 604, 34, Math.PI, 0);
    c.fill();
    c.fillRect(182, 552, 8, 22);
    c.beginPath();
    c.arc(186, 550, 6, 0, TAU);
    c.fill();
    c.strokeStyle = '#0a051d';
    c.lineWidth = 13;
    c.beginPath();
    c.moveTo(154, 690);
    c.quadraticCurveTo(186, 606, 218, 690);
    c.stroke();
    // warm rim lights so the Gateway reads against the dark skyline
    c.save();
    c.strokeStyle = 'rgba(255,205,150,.55)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(118, 646); c.lineTo(254, 646);
    c.moveTo(128, 648); c.lineTo(128, 780);
    c.moveTo(244, 648); c.lineTo(244, 780);
    c.stroke();
    c.strokeStyle = 'rgba(255,166,196,.5)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(154, 690);
    c.quadraticCurveTo(186, 606, 218, 690);
    c.stroke();
    c.restore();
    // festive string lights along the gate's crown
    const lights = ['#ffcf6b', '#ff8fa8', '#7dffcf'];
    for (let i = 0; i < 10; i++) {
      const lx = 122 + i * 14.2;
      const ly = 598 + Math.sin(i * 1.1) * 4;
      c.globalAlpha = 0.65 + 0.35 * Math.sin(t * 2.4 + i * 0.9);
      c.fillStyle = lights[i % lights.length];
      c.shadowColor = lights[i % lights.length];
      c.shadowBlur = 14;
      c.beginPath();
      c.arc(lx, ly, 3, 0, TAU);
      c.fill();
    }
    c.shadowBlur = 0;
    c.globalAlpha = 1;

    // ground / water reflection
    const gr = c.createLinearGradient(0, 776, 0, H);
    gr.addColorStop(0, '#170a30');
    gr.addColorStop(0.5, '#0b051c');
    gr.addColorStop(1, '#04020c');
    c.fillStyle = gr;
    c.fillRect(0, 778, W, H - 778);

    // neon water glints
    for (let i = 0; i < 15; i++) {
      const y = 790 + i * 13;
      const w = 70 + Math.sin(t * 1.1 + i) * 42 + i * 4;
      const x = W / 2 + Math.sin(t * 0.7 + i * 1.3) * 60 - w / 2;
      c.globalAlpha = 0.24 - i * 0.012;
      c.fillStyle = i % 2 === 0 ? '#ff8fc7' : '#7dffcf';
      c.fillRect(x, y, w, 2.2);
    }
    c.globalAlpha = 1;

    // a little auto-rickshaw cruising on the horizon
    const ax = ((t * 42) % (W + 180)) - 90;
    c.save();
    c.translate(ax, 806 + Math.sin(t * 9) * 0.8);
    c.fillStyle = '#ffcf4d';
    rr(c, -30, -22, 60, 24, 8);
    c.fill();
    c.fillStyle = '#20c997';
    rr(c, -20, -34, 40, 16, 7);
    c.fill();
    c.fillStyle = '#0b051c';
    c.beginPath(); c.arc(-16, 4, 8, 0, TAU); c.arc(16, 4, 8, 0, TAU); c.fill();
    c.fillStyle = '#fff3b0';
    c.beginPath(); c.arc(31, -10, 5, 0, TAU); c.fill();
    const hg = c.createRadialGradient(34, -10, 0, 34, -10, 44);
    hg.addColorStop(0, 'rgba(255,230,150,.5)');
    hg.addColorStop(1, 'rgba(255,230,150,0)');
    c.fillStyle = hg;
    c.beginPath(); c.arc(34, -10, 44, 0, TAU); c.fill();
    c.restore();
  }

  /* =========================================================
     THEME 3 — KASHMIR SNOW VALLEY
     ========================================================= */
  function drawKashmir(c, t) {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#041026');
    sky.addColorStop(0.34, '#0c2a4c');
    sky.addColorStop(0.6, '#3e7298');
    sky.addColorStop(0.82, '#c2d9e9');
    sky.addColorStop(1, '#0b2434');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    drawStars(c, t);

    // big moon
    const mx = 402, my = 300;
    let g = c.createRadialGradient(mx, my, 4, mx, my, 130);
    g.addColorStop(0, 'rgba(225,241,255,.55)');
    g.addColorStop(1, 'rgba(225,241,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(mx, my, 130, 0, TAU);
    c.fill();
    c.fillStyle = '#eef8ff';
    c.beginPath();
    c.arc(mx, my, 40, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(160,190,214,.4)';
    c.beginPath();
    c.arc(mx - 12, my - 8, 8, 0, TAU);
    c.arc(mx + 11, my + 9, 6, 0, TAU);
    c.fill();

    // far snowy mountains
    c.fillStyle = '#6c93b3';
    c.beginPath();
    c.moveTo(0, 640);
    c.lineTo(78, 512);
    c.lineTo(142, 578);
    c.lineTo(236, 462);
    c.lineTo(318, 556);
    c.lineTo(404, 496);
    c.lineTo(470, 560);
    c.lineTo(540, 520);
    c.lineTo(540, 770);
    c.lineTo(0, 770);
    c.closePath();
    c.fill();

    // snow caps far
    c.fillStyle = 'rgba(238,247,255,.95)';
    const caps = [
      { x: 78, y: 512, s: 1 }, { x: 236, y: 462, s: 1.25 }, { x: 404, y: 496, s: 1.05 }, { x: 540, y: 520, s: 0.9 }
    ];
    caps.forEach((cap) => {
      c.beginPath();
      c.moveTo(cap.x, cap.y);
      c.lineTo(cap.x + 34 * cap.s, cap.y + 46 * cap.s);
      c.lineTo(cap.x + 16 * cap.s, cap.y + 40 * cap.s);
      c.lineTo(cap.x + 2, cap.y + 58 * cap.s);
      c.lineTo(cap.x - 16 * cap.s, cap.y + 38 * cap.s);
      c.lineTo(cap.x - 34 * cap.s, cap.y + 48 * cap.s);
      c.closePath();
      c.fill();
    });

    // mid mountains
    c.fillStyle = '#2b5676';
    c.beginPath();
    c.moveTo(0, 710);
    c.lineTo(64, 606);
    c.lineTo(118, 652);
    c.lineTo(190, 566);
    c.lineTo(262, 646);
    c.lineTo(332, 590);
    c.lineTo(392, 648);
    c.lineTo(456, 594);
    c.lineTo(540, 676);
    c.lineTo(540, 790);
    c.lineTo(0, 790);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(230,244,255,.9)';
    [[64, 606, 0.8], [190, 566, 1], [332, 590, 0.9], [456, 594, 0.85]].forEach(([px, py, s]) => {
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + 28 * s, py + 38 * s);
      c.lineTo(px + 12 * s, py + 32 * s);
      c.lineTo(px, py + 48 * s);
      c.lineTo(px - 14 * s, py + 30 * s);
      c.lineTo(px - 28 * s, py + 38 * s);
      c.closePath();
      c.fill();
    });

    // lake
    const lake = c.createLinearGradient(0, 742, 0, H);
    lake.addColorStop(0, '#1a455f');
    lake.addColorStop(0.45, '#0c273a');
    lake.addColorStop(1, '#05131d');
    c.fillStyle = lake;
    c.fillRect(0, 742, W, H - 742);

    // shimmer
    for (let i = 0; i < 13; i++) {
      const y = 762 + i * 13;
      const w = 60 + Math.sin(t * 1.1 + i * 1.4) * 40 + i * 5;
      const x = W / 2 + Math.sin(t * 0.6 + i * 1.7) * 46 - w / 2;
      c.globalAlpha = 0.24 - i * 0.013;
      c.fillStyle = '#d8efff';
      c.fillRect(x, y, w, 2);
    }
    c.globalAlpha = 1;

    // shikara boat
    c.save();
    c.translate(280, 752 + Math.sin(t * 1.4) * 2.4);
    // reflection
    c.globalAlpha = 0.14;
    c.fillStyle = '#ffe08a';
    c.beginPath();
    c.ellipse(34, 46, 45, 10, 0, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    // hull
    c.fillStyle = '#1b120d';
    c.beginPath();
    c.moveTo(-82, 4);
    c.quadraticCurveTo(0, 30, 82, 4);
    c.lineTo(64, 24);
    c.quadraticCurveTo(0, 44, -64, 24);
    c.closePath();
    c.fill();
    // canopy
    c.fillStyle = '#3a2315';
    c.beginPath();
    c.moveTo(-40, 0);
    c.quadraticCurveTo(-30, -42, 0, -44);
    c.quadraticCurveTo(30, -42, 40, 0);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,214,122,.26)';
    c.beginPath();
    c.moveTo(-28, -4);
    c.quadraticCurveTo(-20, -32, 0, -34);
    c.quadraticCurveTo(20, -32, 28, -4);
    c.closePath();
    c.fill();
    // lantern at bow
    const lg = c.createRadialGradient(58, -16, 0, 58, -16, 38);
    lg.addColorStop(0, 'rgba(255,207,107,.75)');
    lg.addColorStop(1, 'rgba(255,207,107,0)');
    c.fillStyle = lg;
    c.beginPath();
    c.arc(58, -16, 38, 0, TAU);
    c.fill();
    c.fillStyle = '#ffe08a';
    c.beginPath();
    c.arc(58, -16, 6, 0, TAU);
    c.fill();
    c.restore();

    // snowy banks + pines
    c.fillStyle = '#e3f0fa';
    c.beginPath();
    c.moveTo(0, 836);
    c.quadraticCurveTo(68, 792, 132, 838);
    c.lineTo(132, 960);
    c.lineTo(0, 960);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(W, 860);
    c.quadraticCurveTo(470, 806, 412, 862);
    c.lineTo(412, 960);
    c.lineTo(W, 960);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(150,185,210,.45)';
    c.beginPath();
    c.moveTo(0, 848);
    c.quadraticCurveTo(68, 806, 132, 846);
    c.lineTo(132, 860);
    c.quadraticCurveTo(68, 824, 0, 862);
    c.closePath();
    c.fill();

    drawPine(c, 34, 880, 146, '#0b2b22');
    drawPine(c, 86, 892, 108, '#0c3026');
    drawPine(c, 510, 906, 152, '#0b2b22');
    drawPine(c, 456, 918, 112, '#0c3026');

    // little warm hut on left bank
    c.fillStyle = '#2a1a10';
    c.fillRect(58, 800, 48, 34);
    c.fillStyle = '#e8f4fc';
    c.beginPath();
    c.moveTo(50, 800);
    c.lineTo(82, 776);
    c.lineTo(114, 800);
    c.closePath();
    c.fill();
    c.fillStyle = '#ffd27a';
    c.fillRect(74, 812, 13, 14);
    const hg = c.createRadialGradient(80, 819, 0, 80, 819, 42);
    hg.addColorStop(0, 'rgba(255,210,122,.42)');
    hg.addColorStop(1, 'rgba(255,210,122,0)');
    c.fillStyle = hg;
    c.beginPath();
    c.arc(80, 819, 42, 0, TAU);
    c.fill();
  }

  /* =========================================================
     SCENE COMPOSITION + TEXT
     ========================================================= */
  function drawSnow(c, t, theme) {
    const col = theme === 'mumbai' ? '255,190,235' : (theme === 'kashmir' ? '255,255,255' : '255,246,225');
    for (const f of flakes) {
      const y = (f.y + t * f.sp) % (H + 20);
      const x = f.x + Math.sin(t * 0.9 + f.ph) * f.dr;
      c.globalAlpha = f.a;
      c.fillStyle = `rgb(${col})`;
      c.beginPath();
      c.arc(x, y, f.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  function drawTitle(c, accent, t) {
    // top pill
    c.font = '600 13.5px Poppins, Arial, sans-serif';
    const pillText = '✦  A VERY DESI CHRISTMAS  ✦';
    const tw = c.measureText(pillText).width + 46;
    rr(c, (W - tw) / 2, 34, tw, 32, 16);
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.fill();
    c.strokeStyle = rgba(accent, 0.55);
    c.lineWidth = 1.3;
    c.stroke();
    c.fillStyle = accent;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(pillText, W / 2, 51);

    // title
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = accent;
    c.shadowBlur = 26;
    c.fillStyle = accent;
    c.font = '700 78px "Caveat", "Segoe Script", cursive';
    c.fillText('Merry', W / 2, 112);

    fitFont(c, 'Christmas', 448, 82, 54, (s) => `800 ${s}px "Baloo 2", Poppins, sans-serif`);
    c.fillStyle = '#fff7e8';
    c.shadowColor = 'rgba(0,0,0,.55)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 5;
    c.fillText('Christmas', W / 2, 190);
    c.restore();

    // tiny subtitle glow line
    c.save();
    c.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2);
    c.fillStyle = accent;
    c.fillRect(W / 2 - 34, 234, 68, 2.5);
    c.restore();
  }

  function drawTextBlock(c, accent) {
    const to = (state.to || 'Everyone').trim().slice(0, 20) || 'Everyone';
    const from = (state.from || 'Your Name').trim().slice(0, 20) || 'Your Name';
    const tag = (state.tag || '#DesiXmas2026').trim().slice(0, 24) || '#DesiXmas2026';
    const msg = (state.msg || '').trim() || 'May your days be merry, your chai strong, and your relatives\' questions far away. 🎄';

    c.textAlign = 'center';
    c.textBaseline = 'middle';

    // TO
    c.font = '600 15px Poppins, Arial, sans-serif';
    c.fillStyle = accent;
    c.fillText('✦  TO · ' + to.toUpperCase() + '  ✦', W / 2, 690);

    // message
    let mSize = 22;
    c.font = `600 ${mSize}px Poppins, Arial, sans-serif`;
    let lines = wrapLines(c, msg, 448, 4);
    if (lines.length >= 4) {
      mSize = 19.5;
      c.font = `600 ${mSize}px Poppins, Arial, sans-serif`;
      lines = wrapLines(c, msg, 456, 4);
    }
    const lineH = mSize + 7;
    c.font = `600 ${mSize}px Poppins, Arial, sans-serif`;
    c.fillStyle = 'rgba(255,247,232,.97)';
    c.shadowColor = 'rgba(0,0,0,.55)';
    c.shadowBlur = 8;
    const startY = 718;
    lines.forEach((ln, i) => c.fillText(ln, W / 2, startY + lineH / 2 + i * lineH));
    c.shadowBlur = 0;
    c.shadowColor = 'transparent';
    c.shadowOffsetY = 0;

    // FROM
    c.font = '700 34px "Caveat", "Segoe Script", cursive';
    c.fillStyle = accent;
    c.fillText('— ' + from, W / 2, 854);

    // TAG pill
    c.font = '600 16px Poppins, Arial, sans-serif';
    const tagW = Math.min(460, c.measureText(tag).width + 42);
    rr(c, (W - tagW) / 2, 874, tagW, 31, 15.5);
    c.fillStyle = 'rgba(0,0,0,.38)';
    c.fill();
    c.strokeStyle = rgba(accent, 0.6);
    c.lineWidth = 1.4;
    c.stroke();
    c.fillStyle = accent;
    c.fillText(tag, W / 2, 890);

    // watermark
    c.font = '500 11.5px Poppins, Arial, sans-serif';
    c.fillStyle = 'rgba(255,247,232,.62)';
    c.fillText('Made with ❤️ by Akash Kumar Singh  ·  Christmas 2026', W / 2, 936);
  }

  let finaleVisible = true;
  if ('IntersectionObserver' in window) {
    const fio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { finaleVisible = entry.isIntersecting; });
    }, { rootMargin: '140px' });
    fio.observe(canvas);
  }

  let recording = false;

  function drawFinale(now) {
    if (!finaleVisible && !recording) {
      requestAnimationFrame(drawFinale);
      return;
    }
    const t = now / 1000;
    const c = ctx;
    const theme = THEMES[state.theme] || THEMES.delhi;
    const accent = theme.accent;

    c.clearRect(0, 0, W, H);

    if (state.theme === 'mumbai') drawMumbai(c, t);
    else if (state.theme === 'kashmir') drawKashmir(c, t);
    else drawDelhi(c, t);

    drawSnow(c, t, state.theme);

    // flying santa sleigh
    const sx = ((t * 36) % (W + 340)) - 170;
    const sy = 276 + Math.sin(t * 1.25) * 8;
    drawSleigh(c, sx, sy, 0.78, t, 'rgba(255,247,232,.95)');

    // bottom scrim for text readability
    const scrim = c.createLinearGradient(0, 590, 0, H);
    scrim.addColorStop(0, 'rgba(2,10,7,0)');
    scrim.addColorStop(0.28, 'rgba(2,10,7,.5)');
    scrim.addColorStop(0.56, 'rgba(2,10,7,.84)');
    scrim.addColorStop(1, 'rgba(2,10,7,.95)');
    c.fillStyle = scrim;
    c.fillRect(0, 590, W, H - 590);

    drawTitle(c, accent, t);
    drawTextBlock(c, accent);

    // foreground snowflakes
    c.fillStyle = state.theme === 'mumbai' ? 'rgb(255,200,240)' : '#ffffff';
    for (let i = 0; i < 7; i++) {
      const f = flakes[i];
      const y = (f.y * 1.4 + t * f.sp * 1.6) % (H + 30);
      const x = f.x + Math.sin(t * 1.1 + f.ph) * (f.dr * 1.4);
      c.globalAlpha = 0.55;
      c.beginPath();
      c.arc(x, y, f.r * 1.35, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;

    // frame border
    rr(c, 13, 13, W - 26, H - 26, 26);
    c.strokeStyle = rgba(accent, 0.42);
    c.lineWidth = 1.6;
    c.stroke();

    requestAnimationFrame(drawFinale);
  }

  requestAnimationFrame(drawFinale);

  /* =========================================================
     CONTROLS
     ========================================================= */
  const bindInput = (sel, key) => {
    const el = $(sel);
    if (el) el.addEventListener('input', () => { state[key] = el.value; });
  };
  bindInput('#reelTo', 'to');
  bindInput('#reelFrom', 'from');
  bindInput('#reelMsg', 'msg');
  bindInput('#reelTag', 'tag');

  const themesRow = $('#themesRow');
  if (themesRow) {
    $$('.theme-btn', themesRow).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.theme = btn.dataset.theme;
        $$('.theme-btn', themesRow).forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });
  }

  const downloadPngBtn = $('#downloadPngBtn');
  if (downloadPngBtn) {
    downloadPngBtn.addEventListener('click', () => {
      canvas.toBlob((blob) => {
        if (!blob) { toast('Could not export the card 😕'); return; }
        downloadBlob(blob, 'desi-christmas-card.png');
        toast('Story card downloaded! 📥');
        const r = downloadPngBtn.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top, 45);
      }, 'image/png');
    });
  }

  /* ---------------- video recording ---------------- */
  const recordBtn = $('#recordBtn');
  const recOverlay = $('#recOverlay');
  const recText = $('#recText');
  const recBar = $('#recBar');
  const shareReelBtn = $('#shareReelBtn');

  let mediaRecorder = null;
  let recordedBlob = null;
  let recTimer = null;
  let recStart = 0;
  const REC_MS = 6000;

  function pickMime() {
    if (!window.MediaRecorder) return '';
    const list = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
    for (const m of list) {
      try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {}
    }
    return '';
  }

  function updateRecUi() {
    const elapsed = Math.min(REC_MS, performance.now() - recStart);
    const p = Math.round((elapsed / REC_MS) * 100);
    if (recBar) recBar.style.width = p + '%';
    if (recText) recText.textContent = `Recording your reel… ${p}%`;
  }

  function stopRecording() {
    if (!recording) return;
    recording = false;
    clearInterval(recTimer);
    if (recOverlay) recOverlay.hidden = true;
    if (recordBtn) {
      recordBtn.disabled = false;
      const span = recordBtn.querySelector('span');
      if (span) span.textContent = '🎬 Record my animated reel';
    }
    try {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    } catch (e) {}
  }

  function startRecording() {
    if (recording) return;
    if (!canvas.captureStream || !window.MediaRecorder) {
      toast('Video recording is not supported here — try Chrome/Edge, or download the PNG! 🖼️');
      return;
    }
    const mime = pickMime();
    let stream;
    try {
      stream = canvas.captureStream(30);
    } catch (e) {
      toast('Could not start the canvas recorder 😕');
      return;
    }
    try {
      mediaRecorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4500000 } : { videoBitsPerSecond: 4500000 });
    } catch (e) {
      try { mediaRecorder = new MediaRecorder(stream); }
      catch (e2) { toast('Recording failed to start 😕'); return; }
    }

    const chunks = [];
    mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach((tr) => { try { tr.stop(); } catch (e) {} });
      const type = (mime || 'video/webm').split(';')[0] || 'video/webm';
      const blob = new Blob(chunks, { type });
      if (blob.size > 1000) {
        recordedBlob = blob;
        const ext = type.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
        downloadBlob(blob, 'desi-christmas-reel.' + ext);
        toast('Your Christmas reel is ready! 🎬 Check your Downloads.', 3400);
        confetti();
      } else {
        toast('Recording came out empty 😕 Please try again.');
      }
    };

    recordedBlob = null;
    recording = true;
    recStart = performance.now();
    if (recBar) recBar.style.width = '0%';
    if (recText) recText.textContent = 'Recording your reel… 0%';
    if (recOverlay) recOverlay.hidden = false;
    if (recordBtn) {
      recordBtn.disabled = true;
      const span = recordBtn.querySelector('span');
      if (span) span.textContent = 'Recording… keep this tab open';
    }
    try { mediaRecorder.start(200); } catch (e) {}
    clearInterval(recTimer);
    recTimer = setInterval(updateRecUi, 80);
    setTimeout(stopRecording, REC_MS + 150);
  }

  if (recordBtn) recordBtn.addEventListener('click', startRecording);

  if (shareReelBtn) {
    shareReelBtn.addEventListener('click', async () => {
      const url = siteUrl();
      const from = (state.from || '').trim();
      const tag = (state.tag || '').trim();
      const caption = `I just made my own Desi Christmas reel 🎄✨${tag ? ' ' + tag : ''}${from ? ' — from ' + from : ''}${url ? '\nMake yours here: ' + url : ''}`;

      if (recordedBlob) {
        const type = recordedBlob.type || 'video/webm';
        const ext = type.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
        const file = new File([recordedBlob], 'desi-christmas-reel.' + ext, { type });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          const ok = await nativeShare({ files: [file], title: 'My Desi Christmas Reel', text: caption });
          if (ok) return;
        }
        downloadBlob(recordedBlob, 'desi-christmas-reel.' + ext);
        toast('Reel saved! Attach it on WhatsApp 📎');
        setTimeout(() => openWhatsApp(caption), 1000);
        return;
      }
      openWhatsApp(caption);
    });
  }
})();
