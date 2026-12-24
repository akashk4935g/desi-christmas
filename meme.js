/* =========================================================
   A VERY DESI CHRISTMAS — meme.js
   Chapter 5: live animated Kandil & Meme Studio (pure canvas)
   ========================================================= */
(() => {
  'use strict';
  const { $, $$, clamp, esc, toast, burst, siteUrl, openWhatsApp, nativeShare, downloadBlob } = window.DX;

  const canvas = $('#memeCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const TAU = Math.PI * 2;

  const GLOWS = {
    amber: '#ffb347',
    emerald: '#38f5b0',
    rose: '#ff5d7a',
    violet: '#b886ff'
  };

  const TEMPLATES = {
    auto: {
      bg: ['#2a0a12', '#5c1a12', '#102418'],
      accent: '#ffcf6b',
      label: 'SANTA IN THE AUTO',
      emojis: [
        { e: '🛺', x: 340, y: 408, s: 258, ph: 0, rot: -0.04 },
        { e: '🎅', x: 186, y: 352, s: 126, ph: 1.1, rot: 0.08 },
        { e: '🎁', x: 562, y: 500, s: 84, ph: 2.1, rot: 0.12 }
      ]
    },
    nehru: {
      bg: ['#072228', '#0f4a45', '#1b120a'],
      accent: '#ffe2a3',
      label: 'REINDEER IN A NEHRU JACKET',
      emojis: [
        { e: '🦌', x: 350, y: 402, s: 252, ph: 0, rot: 0 },
        { e: '🧥', x: 548, y: 432, s: 112, ph: 1.3, rot: -0.08 },
        { e: '🧣', x: 178, y: 492, s: 86, ph: 2.2, rot: 0.1 }
      ]
    },
    chai: {
      bg: ['#24100a', '#5c2015', '#0e2418'],
      accent: '#ffcf6b',
      label: 'CHAI, PAKODA & SANTA',
      emojis: [
        { e: '🫖', x: 330, y: 420, s: 224, ph: 0, rot: -0.03 },
        { e: '☕', x: 540, y: 482, s: 106, ph: 1.2, rot: 0.08 },
        { e: '🎅', x: 180, y: 470, s: 116, ph: 2.0, rot: -0.08 }
      ]
    }
  };

  const state = {
    template: 'auto',
    glow: GLOWS.amber,
    caption: ($('#memeCaption') && $('#memeCaption').value) || 'When Santa gets stuck in Mumbai local traffic on Dec 24…'
  };

  const flakes = Array.from({ length: 46 }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6,
    sp: 18 + Math.random() * 34, dr: 10 + Math.random() * 22, ph: Math.random() * TAU, a: 0.25 + Math.random() * 0.5
  }));
  const stars = Array.from({ length: 26 }, () => ({
    x: 40 + Math.random() * (W - 80), y: 86 + Math.random() * 470, r: 1 + Math.random() * 1.8, ph: Math.random() * TAU
  }));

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

  function wrap(c, text, maxW, maxLines) {
    const words = String(text).trim().split(/\s+/).filter(Boolean);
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

  function drawKandil(c, x, y, scale, color, swing) {
    c.save();
    c.translate(x, y);
    c.rotate(swing);

    const gy = 72 * scale;
    const glow = c.createRadialGradient(0, gy, 0, 0, gy, 168 * scale);
    glow.addColorStop(0, rgba(color, 0.5));
    glow.addColorStop(0.45, rgba(color, 0.16));
    glow.addColorStop(1, rgba(color, 0));
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, gy, 168 * scale, 0, TAU);
    c.fill();

    c.strokeStyle = 'rgba(255,220,150,.55)';
    c.lineWidth = 2 * scale;
    c.beginPath();
    c.moveTo(0, -70 * scale);
    c.lineTo(0, 0);
    c.stroke();

    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(36 * scale, 36 * scale);
    c.lineTo(23 * scale, 78 * scale);
    c.lineTo(0, 102 * scale);
    c.lineTo(-23 * scale, 78 * scale);
    c.lineTo(-36 * scale, 36 * scale);
    c.closePath();
    c.fill();

    c.fillStyle = 'rgba(255,248,220,.72)';
    c.beginPath();
    c.arc(0, 54 * scale, 13 * scale, 0, TAU);
    c.fill();

    c.strokeStyle = 'rgba(255,255,255,.28)';
    c.lineWidth = 2 * scale;
    c.beginPath();
    c.moveTo(-36 * scale, 36 * scale);
    c.lineTo(36 * scale, 36 * scale);
    c.moveTo(-23 * scale, 78 * scale);
    c.lineTo(23 * scale, 78 * scale);
    c.moveTo(0, 0);
    c.lineTo(0, 102 * scale);
    c.stroke();

    c.strokeStyle = color;
    c.lineWidth = 3 * scale;
    c.beginPath();
    c.moveTo(0, 102 * scale);
    c.lineTo(0, 132 * scale);
    c.stroke();

    c.restore();
  }

  let memeVisible = true;
  if ('IntersectionObserver' in window) {
    const mio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { memeVisible = entry.isIntersecting; });
    }, { rootMargin: '120px' });
    mio.observe(canvas);
  }

  function drawMeme(now) {
    const t = now / 1000;
    const c = ctx;
    const T = TEMPLATES[state.template] || TEMPLATES.auto;
    const accent = state.glow;

    // background
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, T.bg[0]);
    bg.addColorStop(0.55, T.bg[1]);
    bg.addColorStop(1, T.bg[2]);
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // centre glow
    const rg = c.createRadialGradient(W / 2, 408, 20, W / 2, 408, 430);
    rg.addColorStop(0, rgba(accent, 0.42));
    rg.addColorStop(0.55, rgba(accent, 0.13));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, W, H);

    // slow rotating sun-rays
    c.save();
    c.translate(W / 2, 408);
    c.rotate(t * 0.07);
    c.fillStyle = rgba(accent, 0.055);
    for (let i = 0; i < 14; i++) {
      c.rotate(TAU / 14);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(80, -520);
      c.lineTo(-80, -520);
      c.closePath();
      c.fill();
    }
    c.restore();

    // twinkling stars
    for (const s of stars) {
      const a = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.6 + s.ph));
      c.globalAlpha = a;
      c.fillStyle = '#fff4d2';
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;

    // falling snow (inside the card)
    c.fillStyle = '#ffffff';
    for (const f of flakes) {
      const y = (f.y + t * f.sp) % (H + 20);
      const x = f.x + Math.sin(t * 0.8 + f.ph) * f.dr;
      c.globalAlpha = f.a;
      c.beginPath();
      c.arc(x, y, f.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;

    // hanging kandils
    drawKandil(c, 96, 26, 0.72, accent, Math.sin(t * 1.4) * 0.14);
    drawKandil(c, W - 96, 26, 0.72, accent, Math.sin(t * 1.4 + 1.3) * 0.14);

    // decorative double border
    rr(c, 20, 20, W - 40, H - 40, 30);
    c.strokeStyle = 'rgba(247,201,92,.55)';
    c.lineWidth = 2.5;
    c.stroke();
    rr(c, 32, 32, W - 64, H - 64, 24);
    c.setLineDash([10, 12]);
    c.strokeStyle = rgba(accent, 0.35);
    c.lineWidth = 1.6;
    c.stroke();
    c.setLineDash([]);

    // top label
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 20px Poppins, Arial, sans-serif';
    c.fillStyle = T.accent;
    c.fillText('✦  ' + T.label + '  ✦', W / 2, 64);

    // rotating dashed ring behind the emoji art
    c.save();
    c.translate(W / 2, 408);
    c.rotate(t * 0.18);
    c.setLineDash([12, 18]);
    c.lineWidth = 2;
    c.strokeStyle = rgba(accent, 0.5);
    c.beginPath();
    c.arc(0, 0, 222, 0, TAU);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // ground glow ellipse
    const eg = c.createRadialGradient(W / 2, 536, 6, W / 2, 536, 250);
    eg.addColorStop(0, 'rgba(0,0,0,.4)');
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.translate(W / 2, 536);
    c.scale(1, 0.22);
    c.fillStyle = eg;
    c.beginPath();
    c.arc(0, 0, 250, 0, TAU);
    c.fill();
    c.restore();

    // emojis
    for (const em of T.emojis) {
      const bob = Math.sin(t * 1.8 + em.ph) * 10;
      const tilt = em.rot + Math.sin(t * 1.1 + em.ph) * 0.035;
      c.save();
      c.translate(em.x, em.y + bob);
      c.rotate(tilt);
      c.font = `${em.s}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(em.e, 0, 0);
      c.restore();
    }

    // caption panel
    let fontSize = 36;
    c.font = `700 ${fontSize}px Poppins, Arial, sans-serif`;
    let lines = wrap(c, state.caption, 576, 4);
    if (lines.length >= 4) {
      fontSize = 31;
      c.font = `700 ${fontSize}px Poppins, Arial, sans-serif`;
      lines = wrap(c, state.caption, 590, 4);
    }
    const lineH = fontSize + 12;
    const panelX = 46;
    const panelW = W - 92;
    const panelH = Math.max(110, lines.length * lineH + 46);
    const panelY = 782 - panelH;

    rr(c, panelX, panelY, panelW, panelH, 24);
    c.fillStyle = 'rgba(2,12,9,.74)';
    c.fill();
    c.strokeStyle = 'rgba(247,201,92,.48)';
    c.lineWidth = 2;
    c.stroke();

    // decorative quote marks
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = '800 54px Georgia, serif';
    c.fillStyle = rgba(accent, 0.68);
    c.fillText('“', panelX + 14, panelY + 26);
    c.textAlign = 'right';
    c.fillText('”', panelX + panelW - 14, panelY + panelH - 20);

    // caption lines
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${fontSize}px Poppins, Arial, sans-serif`;
    c.fillStyle = '#fff7e8';
    const startY = panelY + (panelH - lines.length * lineH) / 2 + lineH / 2 + 2;
    lines.forEach((ln, i) => c.fillText(ln, W / 2, startY + i * lineH));

    // watermark line
    c.textBaseline = 'middle';
    c.font = '600 18px Poppins, Arial, sans-serif';
    c.textAlign = 'left';
    c.fillStyle = 'rgba(255,247,232,.82)';
    c.fillText('🎄 Made by Akash Kumar Singh', 48, 850);
    c.textAlign = 'right';
    c.fillStyle = T.accent;
    c.fillText('#DesiXmas2026', W - 48, 850);

    requestAnimationFrame(drawMeme);
  }

  requestAnimationFrame(drawMeme);

  /* ---------------- controls ---------------- */
  const templateRow = $('#templateRow');
  if (templateRow) {
    $$('.template-btn', templateRow).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.template = btn.dataset.template;
        $$('.template-btn', templateRow).forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });
  }

  const captionInput = $('#memeCaption');
  if (captionInput) {
    captionInput.addEventListener('input', () => {
      state.caption = captionInput.value;
    });
  }

  const glowRow = $('#glowRow');
  if (glowRow) {
    $$('.swatch', glowRow).forEach((swatch) => {
      swatch.addEventListener('click', () => {
        const name = swatch.dataset.glow;
        state.glow = GLOWS[name] || GLOWS.amber;
        $$('.swatch', glowRow).forEach((s) => s.classList.toggle('is-active', s === swatch));
      });
    });
  }

  const downloadBtn = $('#downloadMemeBtn');
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      canvas.toBlob((blob) => {
        if (!blob) { toast('Could not export the meme 😕'); return; }
        downloadBlob(blob, 'desi-xmas-meme.png');
        toast('Meme downloaded! 📥');
        const r = downloadBtn.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top, 50);
      }, 'image/png');
    });
  }

  const shareMemeBtn = $('#shareMemeBtn');
  if (shareMemeBtn) {
    shareMemeBtn.addEventListener('click', () => {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'desi-xmas-meme.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          const shared = await nativeShare({ files: [file], title: 'My Desi Christmas Meme', text: 'Made my Desi Christmas meme 🎄😂' });
          if (shared) return;
        }
        downloadBlob(blob, 'desi-xmas-meme.png');
        toast('Meme downloaded! Attach it on WhatsApp 📎');
        const url = siteUrl();
        setTimeout(() => {
          openWhatsApp('Made my Desi Christmas meme 🎄😂' + (url ? ' Make yours: ' + url : ''));
        }, 1100);
      }, 'image/png');
    });
  }
})();
