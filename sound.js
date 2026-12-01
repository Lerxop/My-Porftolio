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

  return {
    get enabled() { return enabled; },
    // true while sound is on but the browser is still waiting for a click/tap
    get waiting() { return enabled && !unlocked(); },
    // true right after the click that started audio (so that click isn't also read as "mute")
    get justStarted() { return performance.now() - unlockedAt < 400; },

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
