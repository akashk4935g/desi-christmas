/* =========================================================
   A VERY DESI CHRISTMAS — story.js
   Chapter 1: Nice List Scanner
   Chapter 2: Family Poll
   Chapter 3: Santa's Chai Break
   Chapter 4: Roast, Compliment & Wish Wall (live notes via /api/wishes)
   ========================================================= */
(() => {
  'use strict';
  const { $, $$, clamp, rand, esc, toast, burst, confetti, siteUrl, openWhatsApp, copyText } = window.DX;

  /* =========================================================
     CHAPTER 1 — NICE LIST SCANNER
     ========================================================= */
  const scanForm = $('#scanForm');
  const scanName = $('#scanName');
  const scannerDevice = $('#scannerDevice');
  const scanStatus = $('#scanStatus');
  const scanStatusText = $('#scanStatusText');
  const scanResult = $('#scanResult');
  const scanBtn = $('#scanBtn');
  const resultStamp = $('#resultStamp');
  const resultName = $('#resultName');
  const resultTitle = $('#resultTitle');
  const niceScoreEl = $('#niceScore');
  const niceBar = $('#niceBar');
  const resultRank = $('#resultRank');
  const resultQuip = $('#resultQuip');
  const scanShareBtn = $('#scanShareBtn');

  let scanBusy = false;
  let scanTimer = null;
  let scanData = null;

  const scanLines = [
    'Checking midnight plum cake activity…',
    'Cross-checking with Sharma Ji\'s beta…',
    'Counting chai cups since January…',
    'Consulting Santa\'s desi cousin, Banta…',
    'Weighing good deeds against procrastination…',
    'Asking mummy for a character certificate…',
    'Finalising your North Pole file…'
  ];

  const scanQuips = [
    'Sharma Ji is quietly impressed. Don\'t let it go to your head.',
    'Santa added a note: "Beta, thoda exercise bhi kar lena."',
    'Mummy always knew. Papa nodded from behind a newspaper.',
    'Your only crime: eating the plum cake before midnight.',
    'Nice list material — with a tiny footnote in fine print.'
  ];

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function titleFor(name, score) {
    const low = name.toLowerCase();
    if (low.includes('sharma')) return 'Sharma Ji Ka Beta (Obviously)';
    if (low.includes('aunty')) return 'WhatsApp Forward Champion';
    if (low.includes('rudolph')) return 'Reindeer With Main Character Energy';
    if (score >= 92) return 'Sharma Ji\'s Beta (Approved!)';
    if (score >= 84) return 'Certified Good Kid (Mostly)';
    if (score >= 77) return 'Chai-Fuelled Festive Angel';
    if (score >= 71) return 'Plum Cake Patriot, First Class';
    return 'Reformed Grinch — Under Observation';
  }

  function animateNumber(el, from, to, dur, fmt) {
    const start = performance.now();
    function tick(now) {
      const p = clamp((now - start) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = from + (to - from) * eased;
      el.textContent = fmt ? fmt(val) : String(Math.round(val));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function setScanning(isOn) {
    scanBusy = isOn;
    scannerDevice.classList.toggle('is-scanning', isOn);
    if (isOn) scannerDevice.classList.remove('is-done');
    scanBtn.disabled = isOn;
    const label = scanBtn.querySelector('.btn-label');
    if (label) label.textContent = isOn ? 'Scanning the multiverse…' : 'Scan my festive karma';
  }

  function runScan(name) {
    if (scanBusy) return;
    const clean = name.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) {
      toast('Arre, naam toh likho! 🙃');
      scanName.focus();
      if (scanName.animate) {
        scanName.animate(
          [{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(0)' }],
          { duration: 300, easing: 'ease-in-out' }
        );
      }
      return;
    }

    setScanning(true);
    scannerDevice.classList.remove('has-result');
    scanResult.hidden = true;
    scanStatus.textContent = 'SCANNING';
    let lineIdx = 0;
    scanStatusText.textContent = scanLines[0];
    clearInterval(scanTimer);
    scanTimer = setInterval(() => {
      lineIdx = (lineIdx + 1) % scanLines.length;
      scanStatusText.textContent = scanLines[lineIdx];
    }, 480);

    setTimeout(() => {
      clearInterval(scanTimer);
      setScanning(false);
      scannerDevice.classList.add('is-done');
      scannerDevice.classList.add('has-result');
      scanStatus.textContent = 'COMPLETE';

      const low = clean.toLowerCase();
      const h = hashStr(low);
      const isSharma = low.includes('sharma');
      const score = isSharma ? 99.9 : 68 + (h % 29);
      const rank = isSharma ? 1 : 100 + (h % 4800);
      const title = titleFor(clean, score);
      const quip = scanQuips[h % scanQuips.length];

      scanData = { name: clean, score, rank, title, quip };
      if (window.DX) window.DX.lastScan = clean;

      resultStamp.textContent = score >= 80 ? 'NICE ✓' : 'NICE-ISH ✓';
      resultName.textContent = clean;
      resultTitle.textContent = title;
      resultQuip.textContent = quip;
      niceScoreEl.textContent = '0%';
      niceBar.style.width = '0%';
      resultRank.textContent = '#0';

      scanStatusText.textContent = isSharma
        ? 'Obviously. Sharma Ji has already printed the certificate.'
        : 'Karma scanned. Results certified by the North Pole chai department.';

      scanResult.hidden = false;
      // restart the stamp pop animation
      resultStamp.style.animation = 'none';
      void resultStamp.offsetWidth;
      resultStamp.style.animation = '';

      setTimeout(() => {
        niceBar.style.width = score + '%';
        animateNumber(niceScoreEl, 0, score, 1200, (v) => (isSharma ? v.toFixed(1) : Math.round(v)) + '%');
        animateNumber(resultRank, 0, rank, 1300, (v) => '#' + Math.round(v).toLocaleString('en-IN'));
      }, 80);

      burst(innerWidth / 2, innerHeight * 0.6, 90);
      setTimeout(confetti, 250);
    }, 2650);
  }

  if (scanForm) {
    scanForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runScan(scanName ? scanName.value : '');
    });
    $$('.name-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        scanName.value = chip.dataset.name;
        runScan(chip.dataset.name);
      });
    });
  }

  if (scanShareBtn) {
    scanShareBtn.addEventListener('click', () => {
      if (!scanData) return;
      const url = siteUrl();
      const text = `🎅 My official Desi Christmas verdict: ${scanData.name}\n"${scanData.title}"\nNice score: ${scanData.score}% · India rank #${scanData.rank}\n(Sharma Ji's beta got 99.9%, obviously 😤)\nScan yours here: ${url || 'A Very Desi Christmas ✨'}`;
      openWhatsApp(text);
    });
  }

  /* =========================================================
     CHAPTER 2 — FAMILY POLL
     ========================================================= */
  const pollOptions = $$('.poll-option');
  const pollHint = $('#pollHint');
  const pollReaction = $('#pollReaction');
  const pollLive = $('.poll-live');

  if (pollOptions.length) {
    const bases = pollOptions.map((o) => parseInt(o.dataset.base, 10) || 0);
    let voteCount = 2847;
    let clickCount = 0;
    const reactions = [
      '😂 "One bite" my foot!',
      '🍰 Cake is shaking right now.',
      '📱 Family group is typing…',
      '🔥 Certified desi chaos.',
      '👀 Aunty is deleting her messages.',
      '🤫 Your vote is "totally" secret.'
    ];

    function renderPoll(voteIdx) {
      const vals = bases.slice();
      if (voteIdx >= 0) vals[voteIdx] += 18;
      const total = vals.reduce((a, b) => a + b, 0);
      const pcts = vals.map((v) => Math.round((v / total) * 100));
      // make percentages add up to exactly 100
      let diff = 100 - pcts.reduce((a, b) => a + b, 0);
      const maxIdx = pcts.indexOf(Math.max(...pcts));
      pcts[maxIdx] += diff;

      pollOptions.forEach((opt, i) => {
        opt.querySelector('.poll-pct').textContent = pcts[i] + '%';
        opt.querySelector('.poll-bar i').style.width = pcts[i] + '%';
        opt.classList.toggle('is-voted', i === voteIdx);
      });
      return pcts;
    }

    // animate bars in when scrolled to
    if ('IntersectionObserver' in window) {
      const pio = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            renderPoll(-1);
            pio.disconnect();
          }
        });
      }, { threshold: 0.35 });
      pio.observe($('#pollOptions'));
    } else {
      renderPoll(-1);
    }

    pollOptions.forEach((opt, idx) => {
      opt.addEventListener('click', (e) => {
        clickCount++;
        const pcts = renderPoll(idx);
        voteCount++;
        if (pollLive) pollLive.innerHTML = '<span class="live-dot"></span> ' + voteCount.toLocaleString('en-IN') + ' families voted';
        if (pollHint) pollHint.textContent = 'Done! Your vote is "totally" secret. 🤫';
        const label = opt.dataset.label || 'your suspect';
        if (pollReaction) {
          const r = reactions[clickCount % reactions.length];
          pollReaction.innerHTML = `<span>📊 ${pcts[idx]}% agree with you</span><span>${esc(r)}</span>`;
        }
        burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 45);
      });
    });

    // chat bubbles animate in once the phone scrolls in
    const phone = $('#chatPhone');
    if (phone && 'IntersectionObserver' in window) {
      const cio = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            phone.classList.add('is-chatting');
            cio.disconnect();
          }
        });
      }, { threshold: 0.25 });
      cio.observe(phone);
    } else if (phone) {
      phone.classList.add('is-chatting');
    }
  }

  /* =========================================================
     CHAPTER 3 — CHAI BREAK QUOTES
     ========================================================= */
  const chaiQuote = $('#chaiQuote');
  const quotes = [
    'Bhaiya, adrak extra daalna. Delivery abhi 4 ghante late hai anyway.',
    'Rudolph ne bola "bas ek chai, phir udd jaate hain." Ab 45 minute ho gaye.',
    'Beta, ek kulhad chai aur 30 saal ka tapri gossip — free with every order.',
    'Santa: "Chalo ek selfie daal dete hain. Insta story pe aayegi."',
    'Pakode khatam? Koi baat nahi, Santa ki sleigh mein Maggi hai.'
  ];
  let quoteIdx = 0;
  if (chaiQuote) {
    setInterval(() => {
      if (document.hidden) return;
      chaiQuote.classList.add('swap');
      setTimeout(() => {
        quoteIdx = (quoteIdx + 1) % quotes.length;
        chaiQuote.textContent = quotes[quoteIdx];
        chaiQuote.classList.remove('swap');
      }, 380);
    }, 4400);
  }

  /* =========================================================
     CHAPTER 4 — ROAST, COMPLIMENT & WISH WALL
     Notes are saved in Netlify Blobs through /api/wishes, so every
     visitor sees the same wall. If that endpoint isn't available
     (file:// preview, offline, backend not deployed yet) notes are
     kept in localStorage on this device instead.
     ========================================================= */
  const roastWall = $('#roastWall');
  const roastForm = $('#roastForm');
  const roastFrom = $('#roastFrom');
  const roastText = $('#roastText');
  const roastStatus = $('#roastStatus');
  const roastMore = $('#roastMore');

  if (roastWall && roastForm) {
    const SEED_NOTES = [
      { from: 'Sharma Aunty', text: 'Beta, you look nice… but Sharma ji\'s son looks nicer. Merry Christmas! 🎄', stamp: 'ROAST' },
      { from: 'Mummy', text: 'You are my sweetest gift. Now go cut the vegetables. 🔪', stamp: 'LOVE' },
      { from: 'Your Secret Santa', text: 'I searched 5 websites for your gift. Then I bought socks. 🧦', stamp: 'ROAST' },
      { from: 'Chachi', text: 'So fair, so tall — beta, are you earning or just "exploring"? 😌', stamp: 'ROAST' },
      { from: 'The Labradors', text: 'Woof woof. (Translation: the plum cake was delicious. Sorry not sorry.)', stamp: 'CONFESSION' },
      { from: 'Santa', text: 'You made the Nice List. Terms & conditions apply.*', stamp: 'NICE' }
    ];
    const TILTS = ['-1.4deg', '1.2deg', '-.7deg', '1.5deg', '-1deg', '.8deg'];
    const STAMPS = ['SECRET', 'ROAST', 'LOVE', 'ROAST', 'NICE', 'ROAST'];
    const WISHES_API = '/api/wishes';
    const WISHES_LIMIT = 120;
    const PAGE_SIZE = 10;
    const MAX_TEXT = 170;
    const MAX_FROM = 26;
    const LOCAL_KEY = 'desiChristmasWishes_v1';
    const MAX_LOCAL = 40;
    const IS_HTTP = location.protocol === 'http:' || location.protocol === 'https:';

    let remoteNotes = [];   // wishes stored for everyone (newest first)
    let localNotes = [];    // wishes saved on this device only
    let totalRemote = 0;    // total wishes on the server (may exceed fetched notes)
    let wallMode = 'loading'; // 'loading' | 'live' | 'local'
    let visible = PAGE_SIZE;
    let sending = false;

    function clean(str, max) {
      return String(str ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
    }

    function normalizeNote(raw, fallbackStamp) {
      if (!raw || typeof raw !== 'object') return null;
      const text = clean(raw.text, MAX_TEXT);
      if (text.length < 3) return null;
      return {
        id: typeof raw.id === 'string' && raw.id ? raw.id : '',
        from: clean(raw.from, MAX_FROM) || 'Anonymous Santa',
        text,
        stamp: (clean(raw.stamp, 12) || fallbackStamp || 'LOVE').toUpperCase(),
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : ''
      };
    }

    /* ---------- device fallback (localStorage) ---------- */
    function readLocal() {
      try {
        const parsed = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
        if (!Array.isArray(parsed)) return [];
        return parsed.map((n) => normalizeNote(n, 'LOVE')).filter(Boolean).slice(0, MAX_LOCAL);
      } catch (err) {
        return [];
      }
    }

    function writeLocal(list) {
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, MAX_LOCAL)));
      } catch (err) {
        /* private mode / storage full — the wall still works for this visit */
      }
    }

    function makeLocalNote(payload) {
      const now = Date.now();
      return {
        id: `local-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        from: payload.from || 'Anonymous Santa',
        text: payload.text,
        stamp: STAMPS[(Math.random() * STAMPS.length) | 0],
        createdAt: new Date(now).toISOString()
      };
    }

    function saveLocalNote(note) {
      localNotes.unshift(note);
      localNotes = localNotes.slice(0, MAX_LOCAL);
      writeLocal(localNotes);
    }

    /* ---------- live wall API ---------- */
    async function fetchLiveNotes() {
      if (!IS_HTTP) throw new Error('Not on http(s)');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
      try {
        const res = await fetch(`${WISHES_API}?limit=${WISHES_LIMIT}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal: ctrl ? ctrl.signal : undefined
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const type = (res.headers.get('content-type') || '').toLowerCase();
        if (!type.includes('application/json')) throw new Error('Not a JSON response');
        const data = await res.json();
        if (!data || data.ok !== true || !Array.isArray(data.notes)) throw new Error('Unexpected payload');
        return {
          notes: data.notes.map((n) => normalizeNote(n, 'LOVE')).filter(Boolean),
          total: Number.isFinite(Number(data.total)) ? Math.max(0, Number(data.total)) : data.notes.length
        };
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    async function postLiveNote(payload) {
      if (!IS_HTTP) throw new Error('Not on http(s)');
      const res = await fetch(WISHES_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      let data = null;
      try { data = await res.json(); } catch (err) { /* non-JSON error page */ }
      if (res.ok && data && data.ok) {
        const note = normalizeNote(data.note, 'LOVE');
        if (note) return { ok: true, note };
      }
      if (res.status === 400 || res.status === 413 || res.status === 415 || res.status === 429) {
        return { ok: false, fatal: true, error: (data && data.error) || 'That note did not go through. Try again.' };
      }
      throw new Error(`HTTP ${res.status}`);
    }

    /* ---------- rendering ---------- */
    function allNotes() {
      // Device-only notes first (so a freshly saved offline note is visible at the top),
      // then the shared live wall, then the starter aunty notes.
      const out = [];
      const seen = new Set();
      for (const note of [...localNotes, ...remoteNotes, ...SEED_NOTES]) {
        if (note.id) {
          if (seen.has(note.id)) continue;
          seen.add(note.id);
        }
        out.push(note);
      }
      return out;
    }

    function cardHtml(note, idx) {
      return `<article class="roast-card" style="--tilt:${TILTS[idx % TILTS.length]}; animation-delay:${Math.min(idx * 0.07, 0.35)}s">
        <p class="roast-text">${esc(note.text)}</p>
        <div class="roast-meta">
          <span>— ${esc(note.from)}</span>
          <span class="roast-stamp">${esc(note.stamp)}</span>
        </div>
      </article>`;
    }

    function renderStatus() {
      if (!roastStatus) return;
      roastStatus.classList.toggle('is-live', wallMode === 'live');
      roastStatus.classList.toggle('is-local', wallMode === 'local');
      if (wallMode === 'loading') {
        roastStatus.textContent = 'Syncing the wall…';
      } else if (wallMode === 'live') {
        roastStatus.textContent = totalRemote === 0
          ? 'Live wall · be the first to add a wish'
          : `${totalRemote} ${totalRemote === 1 ? 'wish' : 'wishes'} on the wall · live`;
      } else {
        roastStatus.textContent = 'Local wall · notes save on this device';
      }
    }

    function render() {
      const notes = allNotes();
      const shown = notes.slice(0, visible);
      roastWall.innerHTML = shown.map(cardHtml).join('');
      const remaining = notes.length - shown.length;
      if (roastMore) {
        roastMore.hidden = remaining <= 0;
        if (remaining > 0) {
          const next = Math.min(PAGE_SIZE, remaining);
          roastMore.textContent = `Show ${next} more ${next === 1 ? 'note' : 'notes'} · ${remaining} more waiting`;
        }
      }
      renderStatus();
    }

    async function refreshLive() {
      try {
        const data = await fetchLiveNotes();
        remoteNotes = data.notes;
        totalRemote = data.total;
        wallMode = 'live';
      } catch (err) {
        if (wallMode === 'loading') wallMode = 'local';
      }
      render();
    }

    localNotes = readLocal();
    render();

    if (IS_HTTP) refreshLive();
    else {
      wallMode = 'local';
      render();
    }

    // When the visitor comes back to the tab, quietly pull in any new wishes.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && IS_HTTP && wallMode === 'live' && !sending) refreshLive();
    });

    if (roastMore) {
      roastMore.addEventListener('click', () => {
        visible += PAGE_SIZE;
        render();
      });
    }

    roastForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;

      const text = clean(roastText.value, MAX_TEXT);
      if (text.length < 3) {
        toast('Thoda toh likho! Roast bhi, compliment bhi. 😄');
        roastText.focus();
        return;
      }
      const from = clean(roastFrom.value, MAX_FROM) || 'Anonymous Santa';
      const payload = { from, text };

      sending = true;
      roastForm.classList.add('is-sending');
      const submitBtn = roastForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      let placedNote = null;
      let savedLive = false;
      let liveError = '';

      try {
        if (IS_HTTP) {
          try {
            const result = await postLiveNote(payload);
            if (result.ok) {
              placedNote = result.note;
              savedLive = true;
              wallMode = 'live';
              remoteNotes.unshift(placedNote);
              remoteNotes = remoteNotes.slice(0, WISHES_LIMIT);
              totalRemote = Math.max(totalRemote + 1, remoteNotes.length);
            } else if (result.fatal) {
              liveError = result.error;
            }
          } catch (err) {
            /* network / 404 / 500 → fall back to saving on this device */
          }
        }

        if (!placedNote && !liveError) {
          // Live wall unavailable → keep the note safe on this device.
          placedNote = makeLocalNote(payload);
          saveLocalNote(placedNote);
          if (wallMode !== 'live') wallMode = 'local';
        }
      } finally {
        sending = false;
        roastForm.classList.remove('is-sending');
        if (submitBtn) submitBtn.disabled = false;
      }

      if (!placedNote) {
        toast(liveError || 'That note did not go through. Try again.');
        return;
      }

      visible = Math.max(visible, PAGE_SIZE); // first page always includes the newest note
      render();
      roastForm.reset();

      const rect = roastForm.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + Math.min(rect.height * 0.7, innerHeight * 0.7), 65);
      toast(savedLive ? 'Note dropped on the live wall 💌' : 'Saved on this device 💌');
    });

    roastWall.addEventListener('click', (e) => {
      const card = e.target.closest('.roast-card');
      if (!card || !card.animate) return;
      card.animate(
        [
          { transform: 'rotate(0deg) scale(1.02)' },
          { transform: 'rotate(-2.4deg) scale(1.04)' },
          { transform: 'rotate(2deg) scale(1.03)' },
          { transform: 'rotate(0deg) scale(1.02)' }
        ],
        { duration: 420, easing: 'ease-out' }
      );
      const rect = card.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
    });
  }
})();
