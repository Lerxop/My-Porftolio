/* =========================================================
   Motion: smooth scrolling and scroll effects
   ---------------------------------------------------------
   Uses GSAP + ScrollTrigger and Lenis (in /vendor).
   - Lenis smooth scrolling (anchor links included)
   - Hero title breaks apart as you scroll away, reassembles
     when you come back
   - Skills band that speeds up with your scroll
   - Glitching-letters canvas behind the hero
   Everything here is switched off for "reduce motion".
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  const hasST = !!(gsap && ST);
  if (hasST) gsap.registerPlugin(ST);

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  /* =======================================================
     6. Lenis smooth scrolling
     ======================================================= */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
    window.lenis = lenis;
    if (hasST) {
      lenis.on('scroll', ST.update);
      gsap.ticker.add(time => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    // Smooth in-page anchor links (nav, "View my work", etc.)
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href*="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      const target = url.hash === '#top' ? 0 : document.querySelector(url.hash);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    });
  }

  /* =======================================================
     9. Hero title breaks apart on the way out
     ======================================================= */
  function splitChars(el) {
    if (el.dataset.scatter) return [];
    el.dataset.scatter = '1';
    el.setAttribute('aria-label', el.textContent.trim());
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const out = [];
    nodes.forEach(node => {
      const frag = document.createDocumentFragment();
      // keep letters of a word together so lines still only break between words
      node.nodeValue.replace(/\s+/g, ' ').split(/( )/).forEach(part => {
        if (!part) return;
        if (part === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
        const word = document.createElement('span');
        word.className = 'xw';
        for (const ch of part) {
          const s = document.createElement('span');
          s.className = 'xc';
          s.textContent = ch;
          word.appendChild(s);
          out.push(s);
        }
        frag.appendChild(word);
      });
      node.replaceWith(frag);
    });
    return out;
  }

  function heroExit(section) {
    if (!hasST || reduce) return;
    const title = section.querySelector('.hero-title, .case-title');
    if (!title || title.dataset.scatter) return;
    const chars = splitChars(title);
    if (!chars.length) return;
    const extras = section.querySelectorAll('.hero-role, .hero-intro, .case-summary');
    gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.8,
      },
    })
      .to(chars, {
        x: () => rand(-160, 160),
        y: () => rand(-200, 40),
        rotation: () => rand(-40, 40),
        scale: () => rand(0.6, 1.3),
        opacity: 0,
        filter: 'blur(12px)',
        ease: 'none',
        stagger: { each: 0.025, from: 'center' },
      }, 0)
      .to(extras, { y: -50, opacity: 0, filter: 'blur(6px)', ease: 'none', stagger: 0.06 }, 0.35);
  }

  /* =======================================================
     11. Skills band (speeds up with scroll velocity)
     ======================================================= */
  function marquee() {
    const band = document.querySelector('.marquee');
    if (!band) return;
    const track = band.querySelector('.marquee-track');
    const skills = [...document.querySelectorAll('.tags li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!skills.length) { band.remove(); return; }
    const row = skills.map((s, i) => `<span class="${i % 2 ? 'outline' : ''}">${s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span><i>✦</i>`).join('');
    // repeat until one half is wider than the screen, then duplicate for a seamless loop
    let half = row;
    track.innerHTML = half;
    let guard = 0;
    while (track.scrollWidth < innerWidth * 1.2 && guard++ < 10) { half += row; track.innerHTML = half; }
    track.innerHTML = half + half;
    if (reduce) return;

    let x = 0;
    let dir = -1;
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(band);
    let lastY = scrollY;
    let lastT = performance.now();
    const step = now => {
      const dt = Math.min(64, now - lastT) / 1000;
      lastT = now;
      const v = lenis ? lenis.velocity : (scrollY - lastY) / Math.max(dt, 0.001) / 60;
      if (Math.abs(scrollY - lastY) > 0.5) dir = scrollY > lastY ? -1 : 1;
      lastY = scrollY;
      if (visible) {
        const speed = 50 + Math.min(1400, Math.abs(v) * 55);
        x += dir * speed * dt;
        const w = track.scrollWidth / 2;
        if (x <= -w) x += w;
        if (x > 0) x -= w;
        track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* =======================================================
     14. Glitching letters behind the hero
     ======================================================= */
  function letterGlitch(canvas) {
    const ctx = canvas.getContext('2d');
    const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$&*()-_+=/[]{};:<>';
    // the page's magenta and cyan, like the portrait
    let COLORS = ['#ff5a6e', '#ff5a6e', '#3ad6e6', '#3ad6e6'];
    const CW = 11, CH = 19;
    let cols = 0, rows = 0, cells = [], active = [], w = 0, h = 0, dpr = 1;
    let base = '#aab0bc';
    let running = true;

    const readBase = () => {
      const cs = getComputedStyle(root);
      base = cs.getPropertyValue('--muted').trim() || base;
      const accent = cs.getPropertyValue('--accent').trim();
      const accent2 = cs.getPropertyValue('--accent-2').trim();
      if (accent && accent2) COLORS = [accent, accent, accent2, accent2];
    };

    // every glyph is drawn once per colour into an atlas; cells are then copied from it,
    // which is far cheaper than rendering text for each cell on every tick
    let atlas = null, atlasColors = [], fade = [];
    function buildAtlas() {
      atlasColors = [base, ...new Set(COLORS)];
      atlas = document.createElement('canvas');
      atlas.width = Math.ceil(CHARS.length * CW * dpr);
      atlas.height = Math.ceil(atlasColors.length * CH * dpr);
      const a = atlas.getContext('2d');
      a.setTransform(dpr, 0, 0, dpr, 0, 0);
      a.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
      atlasColors.forEach((col, r) => {
        a.fillStyle = col;
        [...CHARS].forEach((ch, k) => a.fillText(ch, k * CW + 1, r * CH + 14));
      });
    }
    function drawCell(i) {
      const c = cells[i];
      const x = (i % cols) * CW, y = Math.floor(i / cols) * CH;
      ctx.clearRect(x, y, CW, CH);
      ctx.globalAlpha = (c.life > 0 ? 0.06 + 0.4 * c.life : 0.06) * fade[Math.floor(i / cols)];
      const row = Math.max(0, atlasColors.indexOf(c.life > 0 ? c.color : base));
      const col = CHARS.indexOf(c.ch);
      ctx.drawImage(atlas, col * CW * dpr, row * CH * dpr, CW * dpr, CH * dpr, x, y, CW, CH);
    }

    function resize() {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
      cols = Math.ceil(w / CW);
      rows = Math.ceil(h / CH);
      cells = Array.from({ length: cols * rows }, () => ({ ch: pick(CHARS), life: 0, color: base }));
      // vertical fade: in over the top 16%, solid to 62%, out by the bottom
      fade = Array.from({ length: rows }, (_, r) => {
        const y = (r + 0.5) / rows;
        return y < 0.16 ? y / 0.16 : y > 0.62 ? Math.max(0, (1 - y) / 0.38) : 1;
      });
      active = [];
      readBase();
      buildAtlas();
      for (let i = 0; i < cells.length; i++) drawCell(i);
    }

    let last = 0;
    function frame(now) {
      if (running && now - last > 50 && cells.length) {
        last = now;
        const changes = Math.max(4, Math.round(cells.length * 0.01));
        for (let k = 0; k < changes; k++) {
          const i = Math.floor(Math.random() * cells.length);
          const c = cells[i];
          c.ch = pick(CHARS);
          if (Math.random() < 0.12) { c.life = 1; c.color = pick(COLORS); active.push(i); }
          drawCell(i);
        }
        // occasional glitch row
        if (Math.random() < 0.02) {
          const r = Math.floor(Math.random() * rows);
          const color = pick(COLORS);
          for (let cIdx = 0; cIdx < cols; cIdx += 1 + Math.floor(Math.random() * 3)) {
            const i = r * cols + cIdx;
            if (!cells[i]) continue;
            cells[i].ch = pick(CHARS); cells[i].life = 0.8; cells[i].color = color;
            active.push(i);
            drawCell(i);
          }
        }
        active = active.filter(i => {
          const c = cells[i];
          c.life = Math.max(0, c.life - 0.06);
          drawCell(i);
          return c.life > 0;
        });
      }
      if (!reduce) requestAnimationFrame(frame);
    }

    resize();
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
    new IntersectionObserver(([e]) => { running = e.isIntersecting; }).observe(canvas);
    new MutationObserver(() => { readBase(); buildAtlas(); cells.forEach((_, i) => drawCell(i)); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if (document.fonts) document.fonts.ready.then(resize);
    requestAnimationFrame(frame);
  }

  /* ---------- Boot ---------- */
  marquee();
  document.querySelectorAll('.letter-glitch').forEach(letterGlitch);

  // Hero effects start once the bots have finished the hero
  const heroes = [...document.querySelectorAll('.hero-section')];
  heroes.forEach(h => { if (h.dataset.state === 'built') heroExit(h); });
  document.addEventListener('section-built', e => {
    if (e.detail && e.detail.classList && e.detail.classList.contains('hero-section')) heroExit(e.detail);
  });

  if (hasST) {
    // fonts and late layout changes shift positions; keep triggers accurate
    if (document.fonts) document.fonts.ready.then(() => ST.refresh());
    addEventListener('load', () => ST.refresh());
  }
})();
