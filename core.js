/* =========================================================
   A VERY DESI CHRISTMAS — core.js
   Background canvas, confetti, reveal animations, nav, modal, share
   Crafted by Akash Kumar Singh
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------------- toast ---------------- */
  const toastEl = $('#toast');
  let toastTimer = null;
  function toast(msg, ms = 2600) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), ms);
  }

  /* ---------------- share helpers ---------------- */
  function siteUrl() {
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      return location.href.split('#')[0];
    }
    return '';
  }
  const SITE_MSG = '🎄✨ Check out "A Very Desi Christmas" — a super fun interactive experience with desi memes, Santa\'s chai break & a custom reel maker!';

  function openWhatsApp(text) {
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e2) {
        return false;
      }
    }
  }

  async function nativeShare(payload) {
    if (!navigator.share) return false;
    try {
      await navigator.share(payload);
      return true;
    } catch (err) {
      if (err && err.name === 'AbortError') return true;
      return false;
    }
  }

  async function shareSite() {
    const url = siteUrl();
    const payload = { title: 'A Very Desi Christmas ✨', text: SITE_MSG, url: url || undefined };
    const shared = await nativeShare(payload);
    if (shared) return;
    const text = SITE_MSG + (url ? '\n' + url : '');
    const copied = await copyText(text);
    toast(copied ? 'Copied! Paste it in your group chat 💬' : 'Share it with your people 🎄');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* =========================================================
     BACKGROUND CANVAS — stars, snow, bokeh, shooting stars
     ========================================================= */
  const bg = $('#bgCanvas');
  const bctx = bg ? bg.getContext('2d') : null;
  let W = 0, H = 0, DPR = 1;
  let stars = [], flakes = [], bokehs = [], shoots = [], nextShoot = 2;

  function resizeBg() {
    if (!bg) return;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    bg.width = Math.floor(W * DPR);
    bg.height = Math.floor(H * DPR);
    bctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const starCount = Math.round(clamp((W * H) / 16000, 55, 170));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * W, y: Math.random() * H * 0.85,
      r: rand(0.4, 1.5), ph: rand(0, TAU), sp: rand(0.5, 2)
    }));

    const flakeCount = reduceMotion ? 0 : Math.round(clamp((W * H) / 14000, 45, 150));
    flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: rand(0.8, 2.5),
      sp: rand(18, 46), drift: rand(10, 30), ph: rand(0, TAU), alpha: rand(0.25, 0.7)
    }));

    bokehs = Array.from({ length: 14 }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: rand(40, 120),
      sp: rand(4, 12), ph: rand(0, TAU),
      rgb: Math.random() > 0.5 ? '255,196,98' : '125,255,207',
      a: rand(0.025, 0.065)
    }));
  }

  let bgLast = 0, bgTime = 0;
  function bgLoop(now) {
    if (!bctx) return;
    const dt = Math.min(0.05, bgLast ? (now - bgLast) / 1000 : 0.016);
    bgLast = now;
    bgTime += dt;
    const t = bgTime;
    bctx.clearRect(0, 0, W, H);

    // twinkling stars
    for (const s of stars) {
      const a = 0.28 + 0.5 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      bctx.globalAlpha = a;
      bctx.fillStyle = '#fff8e3';
      bctx.beginPath();
      bctx.arc(s.x, s.y, s.r, 0, TAU);
      bctx.fill();
    }
    bctx.globalAlpha = 1;

    // warm bokeh
    for (const b of bokehs) {
      const x = b.x + Math.sin(t * 0.22 + b.ph) * 34;
      const y = b.y + Math.cos(t * 0.18 + b.ph * 1.3) * 26;
      const g = bctx.createRadialGradient(x, y, 0, x, y, b.r);
      g.addColorStop(0, `rgba(${b.rgb},${b.a})`);
      g.addColorStop(0.55, `rgba(${b.rgb},${b.a * 0.45})`);
      g.addColorStop(1, `rgba(${b.rgb},0)`);
      bctx.fillStyle = g;
      bctx.beginPath();
      bctx.arc(x, y, b.r, 0, TAU);
      bctx.fill();
    }

    // falling snow
    bctx.fillStyle = '#ffffff';
    for (const f of flakes) {
      const y = ((f.y + t * f.sp) % (H + 20)) - 10;
      const x = f.x + Math.sin(t * 0.8 + f.ph) * f.drift;
      bctx.globalAlpha = f.alpha;
      bctx.beginPath();
      bctx.arc(x, y, f.r, 0, TAU);
      bctx.fill();
    }
    bctx.globalAlpha = 1;

    // shooting stars
    if (t > nextShoot) {
      shoots.push({ x: rand(0, W * 0.8), y: rand(0, H * 0.32), vx: rand(420, 620), vy: rand(150, 240), life: 0, max: rand(0.55, 0.85) });
      nextShoot = t + rand(5, 10);
    }
    for (let i = shoots.length - 1; i >= 0; i--) {
      const sh = shoots[i];
      sh.life += dt;
      if (sh.life >= sh.max) { shoots.splice(i, 1); continue; }
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      const p = sh.life / sh.max;
      const ang = Math.atan2(sh.vy, sh.vx);
      const tail = 120;
      const tx = sh.x - Math.cos(ang) * tail;
      const ty = sh.y - Math.sin(ang) * tail;
      const grad = bctx.createLinearGradient(sh.x, sh.y, tx, ty);
      grad.addColorStop(0, `rgba(255,248,227,${(1 - p) * 0.95})`);
      grad.addColorStop(1, 'rgba(255,248,227,0)');
      bctx.strokeStyle = grad;
      bctx.lineWidth = 2;
      bctx.lineCap = 'round';
      bctx.beginPath();
      bctx.moveTo(sh.x, sh.y);
      bctx.lineTo(tx, ty);
      bctx.stroke();
    }

    requestAnimationFrame(bgLoop);
  }

  /* =========================================================
     CONFETTI / FX CANVAS
     ========================================================= */
  const fx = $('#fxCanvas');
  const fctx = fx ? fx.getContext('2d') : null;
  let fw = 0, fh = 0, fDPR = 1, parts = [], fxRunning = false, fxLast = 0;
  const FX_COLORS = ['#f7c95c', '#ffb443', '#ff5d7a', '#7dffcf', '#ffffff', '#63b3ff', '#ff8e55'];
  const FX_EMOJI = ['🎄', '✨', '🎁', '🪔', '🧦', '🍰'];

  function resizeFx() {
    if (!fx) return;
    fDPR = Math.min(window.devicePixelRatio || 1, 2);
    fw = window.innerWidth;
    fh = window.innerHeight;
    fx.width = Math.floor(fw * fDPR);
    fx.height = Math.floor(fh * fDPR);
    fctx.setTransform(fDPR, 0, 0, fDPR, 0, 0);
  }

  function fxLoop(now) {
    const dt = Math.min(0.04, fxLast ? (now - fxLast) / 1000 : 0.016);
    fxLast = now;
    fctx.clearRect(0, 0, fw, fh);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.vx += p.drift * dt;
      p.vx *= 0.992;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const alpha = clamp(1 - Math.pow(p.life / p.max, 4), 0, 1);
      fctx.save();
      fctx.globalAlpha = alpha;
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rot);
      if (p.shape === 'emoji') {
        fctx.font = `${Math.round(p.size + 8)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
        fctx.textAlign = 'center';
        fctx.textBaseline = 'middle';
        fctx.fillText(p.emoji, 0, 0);
      } else if (p.shape === 'circle') {
        fctx.fillStyle = p.color;
        fctx.beginPath();
        fctx.arc(0, 0, p.size * 0.5, 0, TAU);
        fctx.fill();
      } else {
        fctx.fillStyle = p.color;
        fctx.fillRect(-p.size * 0.5, -p.w * 0.5, p.size, p.w);
      }
      fctx.restore();
    }
    if (parts.length) {
      requestAnimationFrame(fxLoop);
    } else {
      fxRunning = false;
      fctx.clearRect(0, 0, fw, fh);
    }
  }

  function burst(x, y, count = 70) {
    if (!fctx) return;
    x = x == null ? innerWidth / 2 : x;
    y = y == null ? innerHeight * 0.55 : y;
    for (let i = 0; i < count; i++) {
      const angle = rand(-Math.PI * 0.95, -Math.PI * 0.05);
      const speed = rand(200, 640);
      const emoji = Math.random() < 0.12;
      parts.push({
        x, y,
        vx: Math.cos(angle) * speed + rand(-70, 70),
        vy: Math.sin(angle) * speed - rand(30, 170),
        g: rand(760, 1120), drift: rand(-30, 30),
        rot: rand(0, TAU), vr: rand(-10, 10),
        size: emoji ? rand(14, 24) : rand(6, 13),
        w: rand(4, 8),
        color: FX_COLORS[(Math.random() * FX_COLORS.length) | 0],
        shape: emoji ? 'emoji' : (Math.random() < 0.4 ? 'circle' : 'rect'),
        emoji: FX_EMOJI[(Math.random() * FX_EMOJI.length) | 0],
        life: 0, max: rand(1.5, 2.7)
      });
    }
    if (!fxRunning) {
      fxRunning = true;
      fxLast = 0;
      requestAnimationFrame(fxLoop);
    }
  }

  function confetti() {
    burst(innerWidth / 2, innerHeight * 0.55, 100);
    setTimeout(() => burst(innerWidth * 0.16, innerHeight * 0.72, 60), 140);
    setTimeout(() => burst(innerWidth * 0.84, innerHeight * 0.72, 60), 260);
  }

  /* =========================================================
     REVEAL ON SCROLL + COUNTERS
     ========================================================= */
  function initReveal() {
    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));
  }

  function animateCounters() {
    $$('[data-count]').forEach((el) => {
      const target = parseInt(el.dataset.count, 10) || 0;
      const dur = 1100;
      const start = performance.now();
      function tick(now) {
        const p = clamp((now - start) / dur, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  /* =========================================================
     HEADER / SCROLL PROGRESS / ACTIVE DOT NAV / HERO PARALLAX
     ========================================================= */
  function initScrollUi() {
    const header = $('#siteHeader');
    const bar = $('#progressBar');
    const heroContent = $('.hero-content');
    let ticking = false;

    function update() {
      ticking = false;
      const sy = window.scrollY || window.pageYOffset || 0;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const p = docH > 0 ? clamp(sy / docH, 0, 1) : 0;
      if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
      if (header) header.classList.toggle('is-scrolled', sy > 24);
      if (heroContent && !reduceMotion) {
        const vh = window.innerHeight || 1;
        const hp = clamp(sy / (vh * 0.85), 0, 1);
        heroContent.style.transform = `translateY(${(sy * 0.22).toFixed(1)}px)`;
        heroContent.style.opacity = (1 - hp * 0.95).toFixed(3);
      }
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();

    // active dot nav
    const dots = $$('[data-dot]');
    const sections = dots.map((d) => document.querySelector(d.getAttribute('href'))).filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
      const navIo = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            dots.forEach((d) => d.classList.toggle('is-active', d.getAttribute('href') === '#' + id));
          }
        });
      }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
      sections.forEach((s) => navIo.observe(s));
    }
  }

  /* =========================================================
     CREATOR MODAL
     ========================================================= */
  function initModal() {
    const modal = $('#creditModal');
    const closeBtn = $('#creditClose');
    if (!modal) return;
    let closeTimer = null;

    function openModal() {
      clearTimeout(closeTimer);
      modal.hidden = false;
      requestAnimationFrame(() => modal.classList.add('is-open'));
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }
    function closeModal() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
      closeTimer = setTimeout(() => { modal.hidden = true; }, 360);
    }

    $$('[data-open-credit]').forEach((btn) => btn.addEventListener('click', openModal));
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
    const modalShare = $('#modalShareBtn');
    if (modalShare) modalShare.addEventListener('click', shareSite);
  }

  /* =========================================================
     SITE SHARE BUTTONS
     ========================================================= */
  function initShareButtons() {
    const wa = $('#shareSiteWa');
    if (wa) wa.addEventListener('click', () => {
      const url = siteUrl();
      openWhatsApp(SITE_MSG + (url ? '\n' + url : ''));
    });
    const native = $('#shareSiteNative');
    if (native) native.addEventListener('click', shareSite);
    const copy = $('#copyLinkBtn');
    if (copy) copy.addEventListener('click', async () => {
      const text = siteUrl() || SITE_MSG;
      const ok = await copyText(text);
      toast(ok ? (siteUrl() ? 'Link copied! 🔗' : 'Message copied! 💬') : 'Could not copy — long-press to copy.');
    });
  }

  /* ---------------- boot ---------------- */
  resizeBg();
  resizeFx();
  requestAnimationFrame(bgLoop);
  window.addEventListener('resize', () => { resizeBg(); resizeFx(); });

  initReveal();
  initScrollUi();
  initModal();
  initShareButtons();
  let countersStarted = false;
  const startCounters = () => { if (countersStarted) return; countersStarted = true; animateCounters(); };
  if (document.readyState === 'complete') setTimeout(startCounters, 120);
  else window.addEventListener('load', () => setTimeout(startCounters, 120));
  setTimeout(startCounters, 600);

  window.DX = {
    $, $$, clamp, rand, TAU, esc, reduceMotion,
    toast, burst, confetti, siteUrl, openWhatsApp, copyText, nativeShare, shareSite, downloadBlob,
    SITE_MSG
  };
})();
