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
     The file fades in once the Steins;Gate opening (which has
     its own score) has finished, loops, and plays at the
     theme's MUSIC_VOLUME. If it can't be loaded the built-in
     piece plays instead.
     Only use music you have the rights to publish: the site
     is public, so the file is downloadable by anyone.
     ======================================================= */
  const MUSIC_FILES = { nier: '', steins: '' };
  // per-theme loudness (the Steins;Gate piece is a little quieter)
  const MUSIC_VOLUME = { nier: 0.85, steins: 0.62 };
  const FILE_VOLUME = theme => 0.5 * (MUSIC_VOLUME[theme] || 0.7);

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
  const fileFailed = {};

  // fade an <audio> element's volume to `to` over `secs`, then run `done`
  // (the timer lives on the element, so a new fade always replaces an old one)
  function fadeAudio(p, to, secs, done) {
    const a = p.audio;
    clearInterval(a._fade);
    if (to > 0 && a.paused) a.volume = 0;
    const from = a.volume, t0 = performance.now();
    a._fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / (secs * 1000));
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k >= 1) { clearInterval(a._fade); if (done) done(); }
    }, 50);
  }

  function startSong(theme) {
    if (MUSIC_FILES[theme] && !fileFailed[theme]) {
      let a = fileAudios[theme];
      if (!a) {
        a = fileAudios[theme] = Object.assign(new Audio(MUSIC_FILES[theme]), { loop: true, preload: 'auto' });
        // a missing or broken file: fall back to the built-in piece
        a.addEventListener('error', () => {
          fileFailed[theme] = true;
          if (playing && playing.audio === a) { playing = null; syncMusic(); }
        });
      }
      const p = { theme, audio: a };
      fadeAudio(p, FILE_VOLUME(theme), 2.5);
      a.play().catch(() => {});
      playing = p;
      return;
    }
    const song = SONGS[theme];
    const g0 = makeGraph(song.reverb, song.echo);
    const now = ctx.currentTime;
    g0.bus.gain.setValueAtTime(0, now);
    g0.bus.gain.linearRampToValueAtTime(MUSIC_VOLUME[theme] || 0.7, now + 3);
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
    if (p.audio) { fadeAudio(p, 0, 1.2, () => p.audio.pause()); return; }
    clearInterval(p.timer);
    const now = ctx.currentTime;
    p.g0.bus.gain.cancelScheduledValues(now);
    p.g0.bus.gain.setValueAtTime(p.g0.bus.gain.value, now);
    p.g0.bus.gain.linearRampToValueAtTime(0, now + 1.6);
    setTimeout(() => p.g0.bus.disconnect(), 4000);
  }

  // play the current theme's song exactly when: sound on + audio allowed + tab visible
  // (and not while the opening's own score is playing)
  let held = false;
  function syncMusic() {
    const theme = currentTheme();
    const should = theme in SONGS && enabled && unlocked() && !document.hidden && !held;
    if (playing && (!should || playing.theme !== theme)) stopSong();
    if (should && !playing) startSong(theme);
  }
  document.addEventListener('sound-change', syncMusic);
  document.addEventListener('theme-change', syncMusic);
  document.addEventListener('visibilitychange', syncMusic);

  /* =======================================================
     Score for the Steins;Gate-style opening (original)
     -------------------------------------------------------
     Written for this site and timed to the opening in
     steins.js (seconds from its start):
       0–1.1    black, silence
       1.1      hard cut to white
       1.1–2.05 ink stutters on the title (crackles)
       2.05     the title holds (bell, low drone)
       2.9–3.35 ink stutters again
       3.35     construction lines (pen scratches)
       3.75–5   blueprint floods in (ticks speeding up)
       5–7      build-up (riser, kick, rising arpeggio)
       7        ink burst (boom, crash, driving 150 bpm pulse)
       9        gear shot (metal clanks, bells)
       11.2     end, then the theme music fades back in
     It plays at OPENING_VOLUME through its own bus so skipping
     or muting can fade it out at once.
     ======================================================= */
  const OPENING_VOLUME = 0.5;
  let op = null;          // { g0, longNoise }
  let opTimer = 0;

  function oNoise(g0, t, { dur = 0.05, vol = 0.05, freq = 3000, to = 0, q = 1, type = 'bandpass', verb = false, attack = 0 }) {
    const s = ctx.createBufferSource();
    s.buffer = op.longNoise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    if (attack) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.setValueAtTime(vol, t + attack);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
    } else {
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    s.connect(f).connect(g).connect(g0.bus);
    if (verb) g.connect(g0.reverb);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }

  function oTone(g0, t, { freq = 220, to = 0, dur = 0.1, type = 'sine', vol = 0.05, verb = false }) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(g0.bus);
    if (verb) g.connect(g0.reverb);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  const kick = (g0, t, vol) => oTone(g0, t, { freq: 150, to: 42, dur: 0.32, vol });
  // a metal clank: a few inharmonic partials with a short decay
  const clank = (g0, t, vol) => [180, 467, 731, 1043, 1597].forEach((f, i) =>
    oTone(g0, t, { freq: f * (0.98 + Math.random() * 0.04), dur: 0.7 - i * 0.1, type: i ? 'sine' : 'triangle', vol: vol / (1 + i * 0.6), verb: true }));

  // every cue as [time, play(t)]; `t` is the cue's audio-clock time
  function openingCues(g0) {
    const cues = [];
    const at = (time, fn) => cues.push([time, fn]);
    // 1.1: the cut to white
    at(1.1, t => { oNoise(g0, t, { dur: 0.28, vol: 0.1, freq: 2500, type: 'highpass', verb: true }); oTone(g0, t, { freq: 70, dur: 0.16, type: 'sawtooth', vol: 0.05 }); });
    // ink stutters: a crackle on every frame change
    const crackle = (time, vol) => at(time, t => {
      oNoise(g0, t, { dur: 0.05, vol, freq: 700 + Math.random() * 4500, q: 1.4 });
      oTone(g0, t, { freq: 90 + Math.random() * 300, dur: 0.03, type: 'square', vol: vol * 0.35 });
    });
    for (let k = 1; k < 8; k++) crackle(1.1 + k / 8, 0.055);
    // 2.05: the title holds
    at(2.05, t => {
      bellNote(g0, midi(76), t, 0.08);
      bellNote(g0, midi(83), t + 0.2, 0.05);
      [52, 59].forEach(n => darkPad(g0, midi(n), t, 2.6, 0.02));
      subBass(g0, midi(40), t, 2.6, 0.05);
    });
    for (let k = 0; k < 4; k++) crackle(2.9 + k / 8, 0.075);
    at(2.9, t => oTone(g0, t, { freq: 62, dur: 0.4, type: 'sawtooth', vol: 0.04 }));
    // 3.35: construction lines, a pen scratch each
    [3.38, 3.48, 3.58].forEach(time => at(time, t => oNoise(g0, t, { dur: 0.17, vol: 0.05, freq: 1800, to: 6500, q: 3 })));
    // 3.75–5: the blueprint floods in, ticks speeding up
    for (let time = 3.75, gap = 0.12; time < 5; time += gap, gap = Math.max(0.035, gap * 0.9)) {
      at(time, t => tick(g0, t, 0.045, 2600 + Math.random() * 2600));
    }
    // 5–7: build-up
    at(5.0, t => oNoise(g0, t, { dur: 2.0, vol: 0.07, freq: 400, to: 7000, q: 0.8, attack: 1.9 }));
    const up = [52, 55, 59, 64, 67, 71, 76, 79, 83, 88];
    for (let s = 0; s < 10; s++) at(5.0 + s * 0.2, t => pluck(g0, midi(up[s]), t, 0.03));
    for (let b = 0; b < 4; b++) at(5.0 + b * 0.4, t => kick(g0, t, 0.12));
    for (let s = 0; s < 8; s++) at(6.6 + s * 0.05, t => oNoise(g0, t, { dur: 0.06, vol: 0.02 + s * 0.006, freq: 1800, q: 0.7 }));
    // 7: the ink burst
    at(7.0, t => {
      oTone(g0, t, { freq: 62, to: 30, dur: 1.9, vol: 0.22 });
      kick(g0, t, 0.22);
      oNoise(g0, t, { dur: 2.2, vol: 0.08, freq: 3500, type: 'highpass', verb: true });
      [40, 47, 52, 55].forEach(n => darkPad(g0, midi(n), t, 1.9, 0.026));
    });
    // 7–9: driving pulse at 150 bpm
    for (let b = 1; b < 5; b++) at(7.0 + b * 0.4, t => kick(g0, t, 0.15));
    for (let s = 0; s < 10; s++) {
      at(7.0 + s * 0.2, t => pluck(g0, midi(s % 4 === 3 ? 47 : 40), t, 0.05));
      if (s % 2) at(7.0 + s * 0.2, t => oNoise(g0, t, { dur: 0.03, vol: 0.025, freq: 8500, type: 'highpass' }));
    }
    // 9: the gear shot
    at(9.0, t => {
      kick(g0, t, 0.2);
      clank(g0, t, 0.07);
      oNoise(g0, t, { dur: 1.4, vol: 0.05, freq: 4000, type: 'highpass', verb: true });
      [48, 52, 55, 59].forEach(n => darkPad(g0, midi(n), t, 2.2, 0.02));
      subBass(g0, midi(36), t, 2.2, 0.05);
    });
    [9.6, 10.2, 10.8].forEach(time => at(time, t => clank(g0, t, 0.04)));
    for (let s = 1; s < 11; s++) at(9.0 + s * 0.2, t => tick(g0, t, s % 2 ? 0.03 : 0.045, s % 2 ? 4200 : 2400));
    [[9.0, 76], [9.8, 79], [10.6, 83]].forEach(([time, n]) => at(time, t => bellNote(g0, midi(n), t, 0.06)));
    // 11.2: the end
    at(11.2, t => { bellNote(g0, midi(88), t, 0.045); [52, 59, 64].forEach(n => darkPad(g0, midi(n), t, 1.2, 0.016)); });
    return cues;
  }

  // start the opening's sound `offset` seconds into the sequence
  function openingStart(offset) {
    if (!enabled || !ensure() || !unlocked()) return false;
    openingStop(0.05);
    const theme = currentTheme();
    held = true;
    if (playing) stopSong();
    const g0 = makeGraph(2.6, 0.375);
    g0.bus.gain.value = OPENING_VOLUME;
    const len = ctx.sampleRate * 2.5;
    const longNoise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = longNoise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    op = { g0, longNoise };
    const start = ctx.currentTime - offset + 0.03;
    // schedule a little ahead of the audio clock, so a skipped opening leaves nothing queued
    const pending = openingCues(g0).filter(([time]) => time >= offset).sort((a, b) => a[0] - b[0]);
    const pump = () => {
      if (!op || op.g0 !== g0) return;
      while (pending.length && start + pending[0][0] < ctx.currentTime + 0.4) {
        const [time, fn] = pending.shift();
        fn(Math.max(ctx.currentTime, start + time));
      }
      if (!pending.length) clearInterval(opTimer);
    };
    pump();
    opTimer = setInterval(pump, 100);
    return true;
  }

  // fade the opening's sound out and hand back to the theme music
  function openingStop(fade = 1.2) {
    clearInterval(opTimer);
    if (op) {
      const bus = op.g0.bus;
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.linearRampToValueAtTime(0, now + fade);
      setTimeout(() => bus.disconnect(), fade * 1000 + 3000);
      op = null;
    }
    if (held) { held = false; syncMusic(); }
  }
  document.addEventListener('sound-change', () => { if (!enabled && op) openingStop(0.2); });

  return {
    get enabled() { return enabled; },
    // true while sound is on but the browser is still waiting for a click/tap
    get waiting() { return enabled && !unlocked(); },
    // true right after the click that started audio (so that click isn't also read as "mute")
    get justStarted() { return performance.now() - unlockedAt < 400; },
    // the theme whose music is playing, or false
    get musicPlaying() { return playing ? playing.theme : false; },
    // true while the Steins;Gate opening's own score is playing
    get openingPlaying() { return !!op; },
    // the music file playing for the current theme ('' for the built-in piece)
    get musicFile() { return playing && playing.audio && !playing.audio.paused ? playing.audio.getAttribute('src') : ''; },

    // Steins;Gate opening: start its score `offset` seconds in; stop (fade) it
    opening(offset = 0) { return openingStart(offset); },
    openingEnd(fade) { openingStop(fade); },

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
