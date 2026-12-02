/* =========================================================
   Background FX
   ---------------------------------------------------------
   - Lines of code that decode in, drift, glitch and fade out
     behind the content.
   - Short glitch bursts (RGB bars, noise slices, error text)
     that flash over the page.
   - An occasional RGB-split flicker on the big headings.
   Edit SNIPPETS to change what the code lines say.
   ========================================================= */
(() => {
  'use strict';

  const SNIPPETS = [
    'const crew = await bots.join(session);',
    'layout.render({ grid: 12, gap: 24 });',
    'if (scrolled) build(nextSection);',
    '<section data-build="draw">',
    'git commit -m "pixel perfect"',
    'while (!aligned) nudge(1); // px',
    '$ npm run build --portfolio',
    '0x3F 0xA2 0x7C 0x00 0xFF 0x1D',
    '// TODO: add your info here',
    'z-index: 9999; /* jk */',
    'ERR::glitch @ 0x00FF3A — recovering…',
    "fetch('/api/projects').then(render);",
    'display: grid; place-items: center;',
    '> compiling portfolio… ok',
    'sudo make me-a-website',
    '01001000 01101001 00100001',
    'export default function Portfolio() {',
    'ctx.drawRect(x, y, w, h);',
    'return <Hero name={you} />;',
    '[ok] fonts loaded · 3 families',
    'transform: translate3d(0, 0, 0);',
    'for (const bot of crew) bot.pose();',
    'SIGNAL LOST · reconnecting…',
    'npx create-portfolio@latest',
    'border-radius: 999px;',
    '>>> 404: boring layout not found',
  ];
  const COLORS = ['#ff5a6e', '#3ad6e6', '#f2b544', '#3ad6e6'];
  const GLYPHS = '!<>-_\\/[]{}=+*^?#$%&01';
  const ERRORS = ['SYS_GLITCH', 'FRAME DROP', 'buffer overflow', 'NaN px', 'SEGFAULT 0x0', 'render()'];

  const codeLayer = document.querySelector('.code-fx');
  const glitchLayer = document.querySelector('.glitch-fx');
  if (!codeLayer || !glitchLayer) return;

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = motionPreference.matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const scramble = n => Array.from({ length: n }, () => pick(GLYPHS)).join('');

  /* ---------- Code lines ---------- */
  const lines = [];
  const used = new Set();

  function freeSnippet() {
    const options = SNIPPETS.filter(s => !used.has(s));
    const s = pick(options.length ? options : SNIPPETS);
    used.add(s);
    return s;
  }

  // Pick a spot that doesn't sit on top of another line
  function freeSpot() {
    let best = null;
    for (let i = 0; i < 12; i++) {
      const x = rand(1, innerWidth < 640 ? 30 : 72);
      const y = rand(3, 95);
      const clash = lines.some(l => l.alive && Math.abs(l.y - y) < 4.5 && Math.abs(l.x - x) < 35);
      best = { x, y };
      if (!clash) break;
    }
    return best;
  }

  class CodeLine {
    constructor() {
      this.el = document.createElement('div');
      this.el.className = 'code-line';
      codeLayer.appendChild(this.el);
      this.alive = false;
    }

    render(text, caret) {
      this.el.textContent = text;
      if (caret) {
        const c = document.createElement('span');
        c.className = 'caret';
        this.el.appendChild(c);
      }
    }

    // Characters resolve left-to-right out of random glyphs
    async decode(text) {
      const frames = Math.max(12, Math.round(text.length * 0.9));
      for (let f = 0; f <= frames; f++) {
        const done = Math.floor((f / frames) * text.length);
        this.render(text.slice(0, done) + scramble(Math.min(text.length - done, 8)), false);
        await sleep(32);
      }
      this.render(text, this.caret);
    }

    async glitch() {
      if (!this.alive) return;
      const text = this.text;
      this.el.classList.add('glitch');
      const chars = [...text];
      for (let i = 0; i < 4; i++) chars[Math.floor(Math.random() * chars.length)] = pick(GLYPHS);
      this.render(chars.join(''), this.caret);
      await sleep(140);
      this.render(text, this.caret);
      await sleep(120);
      this.el.classList.remove('glitch');
    }

    async live(firstDelay) {
      await sleep(firstDelay);
      for (;;) {
        this.text = freeSnippet();
        this.caret = Math.random() < 0.3;
        const { x, y } = freeSpot();
        this.x = x;
        this.y = y;
        this.el.style.left = `${x}%`;
        this.el.style.top = `${y}%`;
        const tinted = Math.random() < 0.3;
        this.el.classList.toggle('tint', tinted);
        if (tinted) this.el.style.setProperty('--c', pick(COLORS));
        this.alive = true;

        this.el.classList.add('on');
        await this.decode(this.text);

        const end = performance.now() + rand(5000, 11000);
        while (performance.now() < end) {
          await sleep(rand(1200, 3500));
          if (Math.random() < 0.45) await this.glitch();
        }

        this.el.classList.remove('on');
        await sleep(800);
        this.alive = false;
        used.delete(this.text);
        await sleep(rand(400, 2500));
      }
    }
  }

  const count = innerWidth < 640 ? 7 : 14;

  if (reduce) {
    // Static texture only: show a few lines, no motion
    for (let i = 0; i < count; i++) {
      const line = new CodeLine();
      lines.push(line);
      const { x, y } = freeSpot();
      Object.assign(line, { x, y, alive: true });
      line.el.style.left = `${x}%`;
      line.el.style.top = `${y}%`;
      line.render(freeSnippet(), false);
      line.el.classList.add('on');
    }
    return;
  }

  for (let i = 0; i < count; i++) {
    const line = new CodeLine();
    lines.push(line);
    line.live(i * rand(250, 550));
  }

  /* ---------- Portrait signal distortion ----------
     Runs continuously while the portrait is on screen:
     - torn strips of the photo that drift up/down and slide sideways,
       split into red and cyan channels
     - a rolling scan line and flickering pixel blocks
     - every second or two, a short burst of bigger tears and a full-image
       colour split; page-wide glitch bursts and hovering also trigger one */
  function setupPortraitGlitch() {
    const canvas = document.querySelector('.portrait-fx');
    const context = canvas?.getContext('2d');
    if (!context) return;

    const figure = canvas.parentElement;
    const image = figure.querySelector('img');
    const { width, height } = canvas;
    const BG = '#08090c';
    const STRIPS = 5;
    const strengths = [0.8, 1.5, 0.7, 1.1, 0.35];
    let red;
    let cyan;
    let base;   // the photo pre-scaled to the canvas once; slices are copied from it
    let strips = [];
    let running = false;
    let onScreen = true;
    let last = 0;
    let start = 0;
    let burstAt = -1e9;
    let nextAuto = 0;

    function channelMask(color) {
      const channel = document.createElement('canvas');
      channel.width = width;
      channel.height = height;
      const pixels = channel.getContext('2d');
      pixels.drawImage(image, 0, 0, width, height);
      pixels.globalCompositeOperation = 'multiply';
      pixels.fillStyle = color;
      pixels.fillRect(0, 0, width, height);
      // keep the photo's own transparency (otherwise see-through pixels turn solid red/cyan → white bars)
      pixels.globalCompositeOperation = 'destination-in';
      pixels.drawImage(image, 0, 0, width, height);
      return channel;
    }

    // NieR theme: monochrome tears on the sepia portrait (no colour split)
    // NieR and Steins;Gate: tears in the portrait's own tones, no magenta/cyan split
    const MONO_BG = { nier: '#d1ccb4', steins: '#f1ede4' };
    const mono = () => document.documentElement.dataset.theme in MONO_BG;
    const baseColor = () => MONO_BG[document.documentElement.dataset.theme] || BG;
    // draw part of the photo (canvas coordinates) at a sideways offset
    function shifted(top, bandHeight, dx) {
      context.drawImage(base, 0, top, width, bandHeight, dx, top, width, bandHeight);
    }
    function makeBase() {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      c.getContext('2d').drawImage(image, 0, 0, width, height);
      return c;
    }

    // One horizontal strip of the photo, shifted sideways with its colour channels pulled apart
    function band(top, bandHeight, left, bandWidth, shift, separation) {
      if (bandHeight < 1 || bandWidth < 1) return;
      context.save();
      context.beginPath();
      context.rect(left, top, bandWidth, bandHeight);
      context.clip();
      // cover the original strip, only where the photo itself is opaque
      // (copy just this strip from the pre-scaled photo, not the whole image)
      context.drawImage(base, left, top, bandWidth, bandHeight, left, top, bandWidth, bandHeight);
      context.globalCompositeOperation = 'source-atop';
      context.fillStyle = baseColor();
      context.fillRect(left, top, bandWidth, bandHeight);
      if (mono()) {
        context.globalCompositeOperation = 'source-over';
        shifted(top, bandHeight, shift);
      } else {
        context.globalCompositeOperation = 'lighter';
        context.drawImage(red, 0, top, width, bandHeight, shift - separation, top, width, bandHeight);
        context.drawImage(cyan, 0, top, width, bandHeight, shift + separation, top, width, bandHeight);
      }
      context.restore();
    }

    function newStrip() {
      const left = rand(0, width * .35);
      return {
        y: rand(height * .04, height * .9),
        h: rand(2, 14),
        left,
        w: rand(width * .3, width - left),
        drift: rand(-1.6, 1.6),         // px per frame, up or down
        amp: rand(6, 30),               // how far it slides sideways
        speed: rand(.004, .014),
        phase: rand(0, Math.PI * 2),
        sep: rand(1.5, 5),
        life: rand(25, 110),            // frames before it jumps elsewhere
      };
    }

    function tears(strength) {
      for (let i = 0; i < 7; i++) {
        const top = Math.floor(rand(height * .06, height * .94));
        const bandHeight = Math.ceil(rand(3, 27) * strength);
        const left = Math.floor(rand(0, width * .42));
        const bandWidth = Math.floor(rand(width * .2, width - left));
        const tear = Math.round((Math.random() < .5 ? -1 : 1) * rand(16, 58) * strength);
        band(top, bandHeight, left, bandWidth, tear, Math.ceil(rand(3, 11) * strength));
      }
    }

    function frame(now) {
      if (!running) return;
      requestAnimationFrame(frame);
      if (now - last < 40) return; // ~25 fps keeps it crunchy and cheap
      last = now;
      const t = now - start;
      context.clearRect(0, 0, width, height);

      // drifting, sliding strips
      strips = strips.map(s => {
        s.y += s.drift;
        s.life -= 1;
        const kick = Math.random() < .06 ? rand(1.8, 3) : 1; // occasional hard jump
        band(Math.round(s.y), Math.ceil(s.h), Math.floor(s.left), Math.floor(s.w), Math.round(Math.sin(t * s.speed + s.phase) * s.amp * kick), s.sep);
        return s.life <= 0 || s.y < 0 || s.y > height ? newStrip() : s;
      });

      // flickering pixel blocks
      const blocks = Math.random() < .35 ? Math.floor(rand(1, 4)) : 0;
      for (let i = 0; i < blocks; i++) {
        const bw = rand(18, 70), bh = rand(6, 26);
        const bx = rand(0, width - bw), by = rand(height * .05, height * .85);
        band(Math.round(by), Math.round(bh), Math.round(bx), Math.round(bw), Math.round(rand(-24, 24)), rand(2, 7));
      }

      // rolling scan line
      const scanY = (t * .09) % (height + 60) - 30;
      context.fillStyle = 'rgba(255, 255, 255, .07)';
      context.fillRect(0, scanY, width, 2);
      context.fillStyle = 'rgba(34, 211, 238, .05)';
      context.fillRect(0, scanY + 2, width, 10);

      // automatic burst every 1–2.6s
      if (now >= nextAuto) {
        burstAt = now;
        nextAuto = now + rand(1000, 2600);
      }
      const burstFrame = Math.floor((now - burstAt) / 65);
      if (burstFrame >= 0 && burstFrame < strengths.length) {
        // on the strongest frames the whole photo splits into red and cyan copies
        if (strengths[burstFrame] > 1) {
          const off = Math.round(rand(3, 8) * strengths[burstFrame]);
          context.save();
          context.clearRect(0, 0, width, height);
          context.drawImage(image, 0, 0, width, height);
          context.globalCompositeOperation = 'source-atop';
          context.fillStyle = baseColor();
          context.fillRect(0, 0, width, height);
          if (mono()) {
            // NieR: the whole photo jolts sideways with a faint ghost copy
            context.globalCompositeOperation = 'source-over';
            context.drawImage(image, off, 0, width, height);
            context.globalAlpha = .35;
            context.drawImage(image, -off * 2, 0, width, height);
          } else {
            context.globalCompositeOperation = 'lighter';
            context.drawImage(red, -off, 0);
            context.drawImage(cyan, off, 0);
          }
          context.restore();
        }
        tears(strengths[burstFrame]);
      }
    }

    function ready() {
      return !motionPreference.matches && image.naturalWidth && figure.classList.contains('built');
    }

    function startLoop() {
      if (running || !onScreen || document.hidden || !ready()) return;
      base ??= makeBase();
      red ??= channelMask('#ff0000');
      cyan ??= channelMask('#00ffff');
      if (!strips.length) strips = Array.from({ length: STRIPS }, newStrip);
      running = true;
      start = start || performance.now();
      nextAuto = performance.now() + 400;
      canvas.classList.add('is-active');
      requestAnimationFrame(frame);
    }

    function stopLoop() {
      running = false;
      canvas.classList.remove('is-active');
      context.clearRect(0, 0, width, height);
    }

    // the portrait changes with the theme: rebuild the colour channels from the new photo
    image.addEventListener('load', () => {
      red = null;
      cyan = null;
      base = null;
      context.clearRect(0, 0, width, height);
      if (running) {
        base = makeBase();
        red = channelMask('#ff0000');
        cyan = channelMask('#00ffff');
      } else {
        startLoop();
      }
    });

    // a strong burst on demand (page glitch bursts, hover)
    function play() {
      if (!ready()) return;
      startLoop();
      burstAt = performance.now();
    }

    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) startLoop(); else stopLoop();
    }).observe(figure);
    document.addEventListener('visibilitychange', () => (document.hidden ? stopLoop() : startLoop()));
    motionPreference.addEventListener?.('change', () => (motionPreference.matches ? stopLoop() : startLoop()));

    const onReveal = () => setTimeout(startLoop, 280);
    if (figure.classList.contains('built')) onReveal();
    if (!image.complete) image.addEventListener('load', onReveal, { once: true });
    document.addEventListener('section-built', event => {
      if (event.detail.contains(figure)) onReveal();
    });
    figure.addEventListener('pointerenter', play);
    return play;
  }

  const glitchPortrait = setupPortraitGlitch();

  /* ---------- Glitch bursts over the page ---------- */
  function bar() {
    const b = document.createElement('div');
    const kind = pick(['rgb', 'rgb', 'noise', 'line']);
    b.className = `gbar ${kind}`;
    b.style.top = `${rand(0, 100)}%`;
    b.style.height = kind === 'line' ? '1px' : `${Math.round(rand(3, 22))}px`;
    glitchLayer.appendChild(b);
    setTimeout(() => b.remove(), 400);
  }

  function errorText() {
    const t = document.createElement('div');
    t.className = 'gtext';
    t.textContent = `${pick(ERRORS)} ${scramble(4)}`;
    t.style.left = `${rand(4, 80)}%`;
    t.style.top = `${rand(8, 90)}%`;
    glitchLayer.appendChild(t);
    setTimeout(() => t.remove(), 450);
  }

  // Only flicker headings the bots have finished typing
  function headingGlitch() {
    const visible = [...document.querySelectorAll('.hero-title, .section-head h2, .contact-title, .logo')]
      .filter(el => {
        if (el.matches('[data-build]') && !el.classList.contains('built')) return false;
        if (el.classList.contains('split')) return false;
        const r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight;
      });
    if (!visible.length) return;
    const el = pick(visible);
    el.classList.remove('glitching');
    void el.offsetWidth; // restart animation
    el.classList.add('glitching');
    setTimeout(() => el.classList.remove('glitching'), 400);
  }

  async function burst(strong = false) {
    if (motionPreference.matches) return;
    glitchPortrait?.();
    if (window.SFX) window.SFX.glitch();
    const n = Math.floor(rand(1, 4)) + (strong ? 2 : 0);
    for (let i = 0; i < n; i++) {
      bar();
      await sleep(rand(30, 90));
    }
    if (strong || Math.random() < 0.35) errorText();
    if (strong || Math.random() < 0.4) headingGlitch();
    // sometimes a quick double-hit
    if (Math.random() < 0.3) {
      await sleep(rand(120, 260));
      bar();
    }
  }

  async function bursts() {
    await sleep(1800);
    for (;;) {
      await sleep(rand(2200, 6000));
      // Dark mode stays calm: no page-wide bursts there
      if (!document.hidden && document.documentElement.dataset.theme !== 'dark') burst();
    }
  }
  bursts();
  window.FX = { burst: () => burst(true) };
})();
