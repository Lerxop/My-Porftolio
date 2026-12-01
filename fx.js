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
  const COLORS = ['#ff4f2e', '#2f6bff', '#22c47a', '#8b5cf6', '#d9468f', '#e0a100', '#08f7fe'];
  const GLYPHS = '!<>-_\\/[]{}=+*^?#$%&01';
  const ERRORS = ['SYS_GLITCH', 'FRAME DROP', 'buffer overflow', 'NaN px', 'SEGFAULT 0x0', 'render()'];

  const codeLayer = document.querySelector('.code-fx');
  const glitchLayer = document.querySelector('.glitch-fx');
  if (!codeLayer || !glitchLayer) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      if (!document.hidden) burst();
    }
  }
  bursts();
  window.FX = { burst: () => burst(true) };
})();
