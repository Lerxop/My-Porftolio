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
     Background music, one original piece per theme
     -------------------------------------------------------
     Both pieces were written for this site. They are NOT the
     games'/shows' soundtracks, which are copyrighted. They are
     synthesised live, so there are no audio files to load, and
     play only while sound is on.
       nier   – soft choir-like pads over a slow D-minor
                progression with a sparse piano/bell melody
       steins – a ticking clock, a dark sweeping synth pad, a
                pulsing plucked arpeggio and a sparse piano line
                in E minor
     Switching theme crossfades between them.

     To use your own track for a theme instead, put the file in
     assets/ and add it to MUSIC_FILES, e.g.
       nier: 'assets/music/nier.mp3'
     Only use music you have the rights to publish.
     ======================================================= */
  const MUSIC_FILES = { nier: '', steins: '' };
  const MUSIC_VOLUME = 0.85;

  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const currentTheme = () => document.documentElement.dataset.theme;

  function impulse(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return buf;
  }

  // a song's own output: bus (with fade), reverb send and echo send
  function makeGraph(reverbSeconds, echoTime) {
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(master);
    const verb = ctx.createConvolver();
    verb.buffer = impulse(reverbSeconds);
    const reverb = ctx.createGain();
    reverb.gain.value = 0.5;
    reverb.connect(verb).connect(bus);
    const delay = ctx.createDelay(2);
    delay.delayTime.value = echoTime;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2200;
    const echo = ctx.createGain();
    echo.gain.value = 0.28;
    echo.connect(delay);
    delay.connect(tone).connect(fb).connect(delay);
    tone.connect(bus);
    return { bus, reverb, echo };
  }

  /* ---------- voices ---------- */
  // choir-like pad: two detuned saws, warm filter, vowel formant, slow vibrato
  function choirPad(g0, freq, t, dur, vol) {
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
    g.connect(g0.bus);
    g.connect(g0.reverb);
    const end = t + dur + 2;
    [o1, o2, lfo].forEach(o => { o.start(t); o.stop(end); });
  }

  // dark synth pad: triangle + square with a slow filter sweep
  function darkPad(g0, freq, t, dur, vol) {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'square';
    o1.frequency.value = freq;
    o2.frequency.value = freq;
    o2.detune.value = 6;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(350, t);
    lp.frequency.linearRampToValueAtTime(1300, t + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(500, t + dur + 1);
    const mix = ctx.createGain();
    mix.gain.value = 0.35; // keep the square quieter than the triangle
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 1.2);
    g.gain.setValueAtTime(vol, t + dur - 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.2);
    o1.connect(lp);
    o2.connect(mix).connect(lp);
    lp.connect(g);
    g.connect(g0.bus);
    g.connect(g0.reverb);
    [o1, o2].forEach(o => { o.start(t); o.stop(t + dur + 1.3); });
  }

  // short plucked synth note
  function pluck(g0, freq, t, vol) {
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = freq;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, t);
    lp.frequency.exponentialRampToValueAtTime(380, t + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(lp).connect(g);
    g.connect(g0.bus);
    g.connect(g0.echo);
    o.start(t);
    o.stop(t + 0.4);
  }

  // piano/bell-like note: a few sine partials with a soft attack and long decay
  function bellNote(g0, freq, t, vol) {
    [[1, 1, 2.6], [2, 0.35, 1.6], [3.01, 0.14, 1.1], [4.2, 0.05, 0.7]].forEach(([mult, amp, decay]) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g);
      g.connect(g0.bus);
      g.connect(g0.reverb);
      g.connect(g0.echo);
      o.start(t);
      o.stop(t + decay + 0.05);
    });
  }

  // clock tick: a tiny filtered noise click
  function tick(g0, t, vol, freq) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    s.connect(f).connect(g);
    g.connect(g0.bus);
    g.connect(g0.reverb);
    s.start(t, Math.random() * 0.4);
    s.stop(t + 0.05);
  }

  function subBass(g0, freq, t, dur, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 1.2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1);
    o.connect(g).connect(g0.bus);
    o.start(t);
    o.stop(t + dur + 1.1);
  }

  /* ---------- the songs ---------- */
  const SONGS = {
    nier: {
      bar: 6.4,       // seconds per chord, 8 beats
      reverb: 3.6,
      echo: 0.6,
      // Dm(add9) – B♭maj7 – Gm7 – A7sus4
      chords: [[38, 50, 57, 62, 65, 64], [34, 46, 53, 62, 65, 69], [31, 43, 50, 58, 62, 65], [33, 45, 52, 62, 64, 67]],
      melody: [
        [[[74, 0], [72, 2], [69, 3], [65, 5], [67, 6.5]], [[69, 0], [70, 1.5], [72, 3], [74, 5]], [[70, 0], [69, 2], [67, 3.5], [65, 5], [62, 6.5]], [[64, 0], [65, 2], [67, 3], [69, 5.5]]],
        [[[69, 1], [74, 3], [77, 4], [76, 6]], [[74, 0], [72, 2], [70, 4]], [[67, 0], [70, 2], [74, 3], [72, 5], [70, 6]], [[69, 0], [67, 2], [64, 4], [61, 6]]],
      ],
      play(g0, i, t) {
        const chord = this.chords[i % 4];
        chord.forEach((n, k) => { if (k) choirPad(g0, midi(n), t, this.bar, k === 1 ? 0.022 : 0.016); });
        subBass(g0, midi(chord[0]), t, this.bar, 0.05);
        const cycle = Math.floor(i / 4);
        if (cycle === 0 && i % 4 < 2) return; // let the pads breathe first
        const beat = this.bar / 8;
        this.melody[cycle % 2][i % 4].forEach(([n, b]) => bellNote(g0, midi(n), t + b * beat, 0.075));
      },
    },
    steins: {
      bar: 4.8,       // 8 beats of 0.6 s (100 bpm)
      reverb: 2.8,
      echo: 0.45,
      // Em(add9) – Cmaj7 – Am7 – B7sus4
      chords: [[28, 52, 55, 59, 62, 66], [24, 48, 52, 55, 59, 64], [33, 45, 52, 57, 60, 64], [35, 47, 54, 59, 64, 57]],
      arp: [0, 2, 1, 3, 2, 4, 3, 1],  // which chord tones the eighth-note arpeggio walks through
      melody: [
        [[71, 0], [69, 3], [67, 4], [66, 6]],
        [[64, 0], [67, 2], [72, 4], [71, 6]],
        [[69, 0], [67, 2], [64, 3], [60, 5]],
        [[63, 0], [66, 2], [71, 4], [69, 6]],
      ],
      play(g0, i, t) {
        const chord = this.chords[i % 4];
        const beat = this.bar / 8;
        chord.slice(1, 5).forEach(n => darkPad(g0, midi(n - 12), t, this.bar, 0.018));
        subBass(g0, midi(chord[0] + 12), t, this.bar, 0.06);
        // clock: tick on every beat, a lower tock every other beat
        for (let b = 0; b < 8; b++) tick(g0, t + b * beat, b % 2 ? 0.035 : 0.05, b % 2 ? 4200 : 2400);
        // pulsing arpeggio from the second pass on
        const cycle = Math.floor(i / 4);
        if (cycle >= 1 || i % 4 >= 2) {
          const tones = chord.slice(1).concat(chord.slice(1, 3).map(n => n + 12));
          this.arp.forEach((k, s) => pluck(g0, midi(tones[k]), t + s * beat, 0.03));
        }
        // sparse piano on every other pass
        if (cycle % 2 === 1) this.melody[i % 4].forEach(([n, b]) => bellNote(g0, midi(n), t + b * beat, 0.07));
      },
    },
  };

  /* ---------- player ---------- */
  let playing = null;   // { theme, g0, timer, nextBar, bar } or { theme, audio }
  const fileAudios = {};

  function startSong(theme) {
    if (MUSIC_FILES[theme]) {
      const a = fileAudios[theme] || (fileAudios[theme] = Object.assign(new Audio(MUSIC_FILES[theme]), { loop: true, volume: 0.45 }));
      a.play().catch(() => {});
      playing = { theme, audio: a };
      return;
    }
    const song = SONGS[theme];
    const g0 = makeGraph(song.reverb, song.echo);
    const now = ctx.currentTime;
    g0.bus.gain.setValueAtTime(0, now);
    g0.bus.gain.linearRampToValueAtTime(MUSIC_VOLUME, now + 3);
    const p = { theme, g0, nextBar: now + 0.1, bar: 0, timer: 0 };
    const schedule = () => {
      while (p.nextBar < ctx.currentTime + 1.5) {
        song.play(g0, p.bar++, p.nextBar);
        p.nextBar += song.bar;
      }
    };
    schedule();
    p.timer = setInterval(schedule, 300);
    playing = p;
  }

  function stopSong() {
    const p = playing;
    if (!p) return;
    playing = null;
    if (p.audio) { p.audio.pause(); return; }
    clearInterval(p.timer);
    const now = ctx.currentTime;
    p.g0.bus.gain.cancelScheduledValues(now);
    p.g0.bus.gain.setValueAtTime(p.g0.bus.gain.value, now);
    p.g0.bus.gain.linearRampToValueAtTime(0, now + 1.6);
    setTimeout(() => p.g0.bus.disconnect(), 4000);
  }

  // play the current theme's song exactly when: sound on + audio allowed + tab visible
  function syncMusic() {
    const theme = currentTheme();
    const should = theme in SONGS && enabled && unlocked() && !document.hidden;
    if (playing && (!should || playing.theme !== theme)) stopSong();
    if (should && !playing) startSong(theme);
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
    get musicPlaying() { return playing ? playing.theme : false; },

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
