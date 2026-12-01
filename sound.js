/* =========================================================
   Sound effects (on by default)
   ---------------------------------------------------------
   All sounds are synthesised with the Web Audio API, so there
   are no audio files to load. Browsers only allow sound after
   the visitor clicks, taps or presses a key, so sound starts on
   the first one of those (scrolling alone doesn't count). The
   speaker button pulses until then. Turning sound off is
   remembered per visitor. Other scripts call e.g. SFX.click().
   ========================================================= */
window.SFX = (() => {
  'use strict';

  let enabled = true;
  try {
    const saved = localStorage.getItem('sound');
    if (saved) enabled = saved === 'on';
  } catch (e) { /* storage blocked */ }

  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let lastAt = 0;
  let lastKey = 0;

  const unlocked = () => !!ctx && ctx.state === 'running';
  const announce = () => document.dispatchEvent(new CustomEvent('sound-change', { detail: enabled }));

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ctx.addEventListener?.('statechange', announce);
    }
    if (ctx.state !== 'running') {
      // a silent blip inside the click/tap is what unlocks audio on iPhone/iPad
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination);
      s.start(0);
      const p = ctx.resume();
      if (p && p.then) p.then(announce, () => {});
    }
    return ctx;
  }

  // Start audio on the first click / tap / key press (scrolling doesn't count as permission)
  let unlockedAt = -1e9; // when a click/tap last started audio
  const wake = () => {
    if (!enabled || unlocked()) return;
    unlockedAt = performance.now();
    ensure();
  };
  ['pointerdown', 'click', 'touchend', 'keydown'].forEach(type => addEventListener(type, wake, { passive: true, capture: true }));

  // Keep it from turning into noise when several bots work at once
  function ready(minGap = 18) {
    if (!enabled || !ctx || ctx.state !== 'running') return false;
    const now = performance.now();
    if (now - lastAt < minGap) return false;
    lastAt = now;
    return true;
  }

  function tone({ freq = 800, to = 0, dur = 0.06, type = 'square', vol = 0.1, delay = 0 }) {
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise({ dur = 0.03, vol = 0.08, freq = 3000, q = 1.2, delay = 0 }) {
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t, Math.random() * 0.4);
    s.stop(t + dur + 0.02);
  }

  /* =======================================================
     Background music for the NieR theme
     -------------------------------------------------------
     An original ambient piece written for this site (it is
     NOT the game's soundtrack, which is copyrighted): soft
     choir-like pads over a slow D-minor progression and a
     sparse piano/bell melody, with reverb and echo. It is
     synthesised live, so there is no audio file to load.
     Plays only in the NieR theme while sound is on.

     To use your own track instead, put the file in assets/
     and set MUSIC_FILE, e.g. 'assets/music/theme.mp3'. Only
     use music you have the rights to publish.
     ======================================================= */
  const MUSIC_FILE = '';
  const MUSIC_VOLUME = 0.85;

  const isNier = () => document.documentElement.dataset.theme === 'nier';
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const BAR = 6.4; // seconds per chord, 8 beats each
  // Dm(add9) – B♭maj7 – Gm7 – A7sus4
  const CHORDS = [
    [38, 50, 57, 62, 65, 64],
    [34, 46, 53, 62, 65, 69],
    [31, 43, 50, 58, 62, 65],
    [33, 45, 52, 62, 64, 67],
  ];
  // [MIDI note, beat] per chord; two phrases that alternate every four chords
  const MELODY = [
    [
      [[74, 0], [72, 2], [69, 3], [65, 5], [67, 6.5]],
      [[69, 0], [70, 1.5], [72, 3], [74, 5]],
      [[70, 0], [69, 2], [67, 3.5], [65, 5], [62, 6.5]],
      [[64, 0], [65, 2], [67, 3], [69, 5.5]],
    ],
    [
      [[69, 1], [74, 3], [77, 4], [76, 6]],
      [[74, 0], [72, 2], [70, 4]],
      [[67, 0], [70, 2], [74, 3], [72, 5], [70, 6]],
      [[69, 0], [67, 2], [64, 4], [61, 6]],
    ],
  ];

  let musicOn = false;
  let musicBus = null;
  let reverbSend = null;
  let echoSend = null;
  let musicTimer = 0;
  let nextBar = 0;
  let barIndex = 0;
  let fileAudio = null;

  function impulse(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return buf;
  }

  function buildMusicGraph() {
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(master);
    // reverb
    const verb = ctx.createConvolver();
    verb.buffer = impulse(3.6);
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.5;
    reverbSend.connect(verb).connect(musicBus);
    // echo
    const echo = ctx.createDelay(2);
    echo.delayTime.value = 0.6;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2200;
    echoSend = ctx.createGain();
    echoSend.gain.value = 0.28;
    echoSend.connect(echo);
    echo.connect(tone).connect(fb).connect(echo);
    tone.connect(musicBus);
  }

  // choir-like pad voice: two detuned saws, warm filter, vowel formant, slow vibrato
  function padVoice(freq, t, dur, vol) {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = o2.type = 'sawtooth';
    o1.frequency.value = o2.frequency.value = freq;
    o1.detune.value = -7;
    o2.detune.value = 8;
    const lfo = ctx.createOscillator();
    const lfoAmt = ctx.createGain();
    lfo.frequency.value = 4.6 + Math.random();
    lfoAmt.gain.value = 6;
    lfo.connect(lfoAmt);
    lfoAmt.connect(o1.detune);
    lfoAmt.connect(o2.detune);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    lp.Q.value = 0.4;
    const vowel = ctx.createBiquadFilter();
    vowel.type = 'peaking';
    vowel.frequency.value = 780;
    vowel.Q.value = 1.6;
    vowel.gain.value = 7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 1.9);
    g.gain.setValueAtTime(vol, t + dur - 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.8);
    o1.connect(lp);
    o2.connect(lp);
    lp.connect(vowel).connect(g);
    g.connect(musicBus);
    g.connect(reverbSend);
    const end = t + dur + 2;
    [o1, o2, lfo].forEach(o => { o.start(t); o.stop(end); });
  }

  // piano/bell-like note: a few sine partials with a soft attack and long decay
  function bellNote(freq, t, vol) {
    [[1, 1, 2.6], [2, 0.35, 1.6], [3.01, 0.14, 1.1], [4.2, 0.05, 0.7]].forEach(([mult, amp, decay]) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g);
      g.connect(musicBus);
      g.connect(reverbSend);
      g.connect(echoSend);
      o.start(t);
      o.stop(t + decay + 0.05);
    });
  }

  function scheduleBar(i, t) {
    const chord = CHORDS[i % CHORDS.length];
    chord.forEach((n, k) => {
      if (k === 0) return; // lowest note is the sub-bass below
      padVoice(midi(n), t, BAR, k === 1 ? 0.022 : 0.016);
    });
    // soft sub-bass
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.value = midi(chord[0]);
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.linearRampToValueAtTime(0.05, t + 1.5);
    sg.gain.linearRampToValueAtTime(0.0001, t + BAR + 1);
    sub.connect(sg).connect(musicBus);
    sub.start(t);
    sub.stop(t + BAR + 1.1);
    // melody: silent on the very first pass so the pads can breathe
    const cycle = Math.floor(i / CHORDS.length);
    if (cycle === 0 && i % CHORDS.length < 2) return;
    const beat = BAR / 8;
    MELODY[cycle % 2][i % CHORDS.length].forEach(([n, b]) => bellNote(midi(n), t + b * beat, 0.075));
  }

  function startMusic() {
    if (musicOn) return;
    musicOn = true;
    if (MUSIC_FILE) {
      fileAudio = fileAudio || Object.assign(new Audio(MUSIC_FILE), { loop: true, volume: 0.45 });
      fileAudio.play().catch(() => { musicOn = false; });
      return;
    }
    if (!musicBus) buildMusicGraph();
    const now = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setValueAtTime(musicBus.gain.value, now);
    musicBus.gain.linearRampToValueAtTime(MUSIC_VOLUME, now + 3);
    nextBar = now + 0.1;
    const tick = () => {
      while (nextBar < ctx.currentTime + 1.5) {
        scheduleBar(barIndex++, nextBar);
        nextBar += BAR;
      }
    };
    tick();
    musicTimer = setInterval(tick, 300);
  }

  function stopMusic() {
    if (!musicOn) return;
    musicOn = false;
    if (fileAudio) { fileAudio.pause(); return; }
    clearInterval(musicTimer);
    const now = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setValueAtTime(musicBus.gain.value, now);
    musicBus.gain.linearRampToValueAtTime(0, now + 1.6);
  }

  // play exactly when: NieR theme + sound on + audio allowed + tab visible
  function syncMusic() {
    const should = isNier() && enabled && unlocked() && !document.hidden;
    if (should) startMusic(); else stopMusic();
  }
  document.addEventListener('sound-change', syncMusic);
  document.addEventListener('theme-change', syncMusic);
  document.addEventListener('visibilitychange', syncMusic);

  return {
    get enabled() { return enabled; },
    // true while sound is on but the browser is still waiting for a click/tap
    get waiting() { return enabled && !unlocked(); },
    // true right after the click that started audio (so that click isn't also read as "mute")
    get justStarted() { return performance.now() - unlockedAt < 400; },
    // true while the NieR theme music is playing
    get musicPlaying() { return musicOn; },

    set(on) {
      enabled = !!on;
      try { localStorage.setItem('sound', enabled ? 'on' : 'off'); } catch (e) { /* ignore */ }
      if (enabled && ensure()) {
        lastAt = 0;
        // play the confirmation chime once the browser has actually started audio
        const chime = () => { lastAt = 0; this.done(); };
        if (unlocked()) chime(); else ctx.resume().then(chime, () => {});
      }
      announce();
      return enabled;
    },
    toggle() { return this.set(!enabled); },

    // Keyboard tick while a bot types
    key() {
      const now = performance.now();
      if (now - lastKey < 35 || !ready(0)) return;
      lastKey = now;
      noise({ dur: 0.025, vol: 0.05, freq: 2500 + Math.random() * 2500, q: 2 });
      tone({ freq: 1700 + Math.random() * 400, dur: 0.012, vol: 0.012 });
    },

    // Mouse press when a bot starts dragging a box
    click() {
      if (!ready()) return;
      tone({ freq: 1300, to: 700, dur: 0.035, type: 'triangle', vol: 0.1 });
      noise({ dur: 0.02, vol: 0.04, freq: 4000 });
    },

    // Bot joins / is clicked
    pop() {
      if (!ready()) return;
      tone({ freq: 420, to: 900, dur: 0.12, type: 'sine', vol: 0.14 });
    },

    // Glitch burst
    glitch() {
      if (!ready(60)) return;
      tone({ freq: 60 + Math.random() * 90, dur: 0.11, type: 'sawtooth', vol: 0.035 });
      noise({ dur: 0.09, vol: 0.05, freq: 900 + Math.random() * 2000, q: 0.7 });
    },

    // Section finished
    done() {
      if (!ready(0)) return;
      tone({ freq: 660, dur: 0.16, type: 'sine', vol: 0.09 });
      tone({ freq: 990, dur: 0.22, type: 'sine', vol: 0.08, delay: 0.09 });
    },

    // Terminal open/close
    blip() {
      if (!ready()) return;
      tone({ freq: 880, to: 1320, dur: 0.06, type: 'square', vol: 0.04 });
    },
  };
})();
