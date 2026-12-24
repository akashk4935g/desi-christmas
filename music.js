/* =========================================================
   A VERY DESI CHRISTMAS — music.js
   A tiny Web Audio "Jingle Bells" lullaby, zero audio files.
   ========================================================= */
(() => {
  'use strict';
  const btn = document.getElementById('musicBtn');
  if (!btn) return;

  const NOTE = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99
  };

  const melody = [
    ['E4', 1], ['E4', 1], ['E4', 2],
    ['E4', 1], ['E4', 1], ['E4', 2],
    ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5], ['E4', 4],
    ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
    ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
    ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1], ['D4', 2], ['G4', 2],
    ['E4', 1], ['E4', 1], ['E4', 2],
    ['E4', 1], ['E4', 1], ['E4', 2],
    ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5], ['E4', 4],
    ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
    ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
    ['E4', 1], ['D4', 1], ['D4', 1], ['G4', 1], ['G4', 1], ['E4', 1], ['D4', 1], ['C4', 4]
  ];

  const UNIT = 0.275;
  const LOOP_LEN = melody.reduce((sum, n) => sum + n[1], 0) * UNIT + 0.5;

  let ctx = null;
  let master = null;
  let playing = false;
  let nextTime = 0;
  let timer = null;

  function ensureContext() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;

    // warm low-pass + echo for a cozy lo-fi feel
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2300;

    const delay = ctx.createDelay(0.6);
    delay.delayTime.value = 0.32;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.22;
    const wet = ctx.createGain();
    wet.gain.value = 0.2;

    master.connect(filter);
    filter.connect(ctx.destination);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(ctx.destination);
  }

  function bell(freq, when, dur, vol) {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const g = ctx.createGain();
    const hg = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    harmonic.type = 'triangle';
    harmonic.frequency.value = freq * 2.005;
    hg.gain.value = 0.16;

    const end = when + Math.max(0.28, dur * 1.05);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(g);
    harmonic.connect(hg);
    hg.connect(g);
    g.connect(master);

    osc.start(when);
    harmonic.start(when);
    osc.stop(end + 0.05);
    harmonic.stop(end + 0.05);
  }

  function pad(when, freqs, dur) {
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = i === 2 ? 4 : -4;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.035, when + 0.7);
      g.gain.setValueAtTime(0.035, when + dur - 0.9);
      g.gain.linearRampToValueAtTime(0.0001, when + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    });
  }

  function scheduleLoop(start) {
    let t = start;
    for (const [name, beats] of melody) {
      bell(NOTE[name], t, beats * UNIT, 0.12);
      // a tiny sparkle on longer notes
      if (beats >= 2) bell(NOTE[name] * 2, t + 0.06, 0.5, 0.025);
      t += beats * UNIT;
    }
    // soft chords underneath
    pad(start, [NOTE.C3, NOTE.G3, NOTE.E4], UNIT * 8);
    pad(start + UNIT * 8, [NOTE.F3, NOTE.A3, NOTE.C4], UNIT * 8);
    pad(start + UNIT * 16, [NOTE.G3, NOTE.B3, NOTE.D4], UNIT * 8);
    pad(start + UNIT * 24, [NOTE.C3, NOTE.G3, NOTE.E4], UNIT * 10);
    pad(start + UNIT * 34, [NOTE.F3, NOTE.A3, NOTE.C4], UNIT * 8);
    pad(start + UNIT * 42, [NOTE.C3, NOTE.G3, NOTE.E4], UNIT * 12);
    pad(start + UNIT * 54, [NOTE.C3, NOTE.G3, NOTE.C4], UNIT * 10);
  }

  function tick() {
    if (!playing || !ctx) return;
    while (nextTime < ctx.currentTime + 1.2) {
      scheduleLoop(nextTime);
      nextTime += LOOP_LEN;
    }
    timer = setTimeout(tick, 280);
  }

  function start() {
    ensureContext();
    if (!ctx) {
      window.DX && window.DX.toast('Your browser does not support audio 🎧');
      return;
    }
    playing = true;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.linearRampToValueAtTime(1, now + 0.5);
    nextTime = now + 0.18;
    tick();
    try {
      const resumed = ctx.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    } catch (e) {}
    btn.classList.add('is-playing');
    btn.setAttribute('aria-pressed', 'true');
    btn.title = 'Pause lo-fi music';
    if (window.DX) window.DX.toast('Lo-fi Jingle Bells on 🎧✨');
  }

  function stop() {
    playing = false;
    clearTimeout(timer);
    if (ctx) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
    btn.classList.remove('is-playing');
    btn.setAttribute('aria-pressed', 'false');
    btn.title = 'Play lo-fi music';
  }

  btn.addEventListener('click', () => {
    if (playing) stop();
    else start();
  });
})();
