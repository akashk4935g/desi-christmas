/* =========================================================
   A VERY DESI CHRISTMAS — story.js
   Chapter 1: Nice List Scanner
   Chapter 2: Family Poll
   Chapter 3: Santa's Chai Break
   Chapter 4: Roast & Compliment Box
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
     CHAPTER 4 — ROAST & COMPLIMENT BOX
     ========================================================= */
  const roastWall = $('#roastWall');
  const roastForm = $('#roastForm');
  const roastFrom = $('#roastFrom');
  const roastText = $('#roastText');

  if (roastWall && roastForm) {
    const notes = [
      { from: 'Sharma Aunty', text: 'Beta, you look nice… but Sharma ji\'s son looks nicer. Merry Christmas! 🎄', stamp: 'ROAST' },
      { from: 'Mummy', text: 'You are my sweetest gift. Now go cut the vegetables. 🔪', stamp: 'LOVE' },
      { from: 'Your Secret Santa', text: 'I searched 5 websites for your gift. Then I bought socks. 🧦', stamp: 'ROAST' },
      { from: 'Chachi', text: 'So fair, so tall — beta, are you earning or just "exploring"? 😌', stamp: 'ROAST' },
      { from: 'The Labradors', text: 'Woof woof. (Translation: the plum cake was delicious. Sorry not sorry.)', stamp: 'CONFESSION' },
      { from: 'Santa', text: 'You made the Nice List. Terms & conditions apply.*', stamp: 'NICE' }
    ];
    const tilts = ['-1.4deg', '1.2deg', '-.7deg', '1.5deg', '-1deg', '.8deg'];
    const stamps = ['SECRET', 'ROAST', 'LOVE', 'ROAST', 'NICE', 'ROAST'];

    function cardHtml(note, idx) {
      return `<article class="roast-card" style="--tilt:${tilts[idx % tilts.length]}; animation-delay:${Math.min(idx * 0.07, 0.35)}s">
        <p class="roast-text">${esc(note.text)}</p>
        <div class="roast-meta">
          <span>— ${esc(note.from)}</span>
          <span class="roast-stamp">${esc(note.stamp)}</span>
        </div>
      </article>`;
    }

    function renderNotes() {
      roastWall.innerHTML = notes.slice(0, 6).map(cardHtml).join('');
    }
    renderNotes();

    roastForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = roastText.value.trim();
      if (text.length < 3) {
        toast('Thoda toh likho! Roast bhi, compliment bhi. 😄');
        roastText.focus();
        return;
      }
      const from = roastFrom.value.trim() || 'Anonymous Santa';
      const stamp = stamps[(Math.random() * stamps.length) | 0];
      notes.unshift({ from, text, stamp });
      while (notes.length > 10) notes.pop();
      renderNotes();
      roastForm.reset();
      const rect = roastForm.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + Math.min(rect.height * 0.7, innerHeight * 0.7), 65);
      toast('Note dropped in the box 💌');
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
