/* =========================================================
   Steins;Gate-style theme: the world behind the page and the
   opening sequence.
   - Gears in thin ink lines turning slowly, one gear ring in
     a green → teal → gold → rust gradient, a clock ring with
     moving hands, and debris drifting up through empty space.
   - An opening when the page loads in this theme (once per
     visit) and whenever you switch to it: white flash, gears
     spin up, a clock hand sweeps, nixie digits flicker and
     settle, glitch slices, then it fades into the site.
     Click or press any key to skip. Off for reduced motion.
   Everything here is only visible in the Steins;Gate theme.
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const READING = '1.048596';
  const isSteins = () => root.dataset.theme === 'steins';
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- gear geometry ---------- */
  // outline of a gear: `teeth` trapezoid teeth between radii rIn and rOut
  function gearPath(teeth, rOut, rIn) {
    const step = (Math.PI * 2) / teeth;
    const pts = [];
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      pts.push([a - step * 0.26, rIn], [a - step * 0.16, rOut], [a + step * 0.16, rOut], [a + step * 0.26, rIn]);
    }
    return 'M' + pts.map(([a, r]) => `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`).join('L') + 'Z';
  }

  function el(tag, attrs = {}, parent) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  // one gear (with hub and spokes) as an <svg> of the given size
  function gear({ size, teeth, stroke = 'rgba(35,34,43,.32)', width = 1.4, spokes = 5, gradient = false }) {
    const r = size / 2;
    const svg = el('svg', { viewBox: `${-r} ${-r} ${size} ${size}`, width: size, height: size });
    let paint = stroke;
    if (gradient) {
      const id = 'sg-grad-' + Math.random().toString(36).slice(2, 7);
      const g = el('linearGradient', { id, x1: '0', y1: '0', x2: '1', y2: '1' }, el('defs', {}, svg));
      [['0', '#4f9a7a'], ['.35', '#3d8a86'], ['.65', '#c9a24a'], ['1', '#b3402c']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g));
      paint = `url(#${id})`;
    }
    const grp = el('g', { class: 'sg-spin', fill: 'none', stroke: paint, 'stroke-width': width }, svg);
    el('path', { d: gearPath(teeth, r * 0.98, r * 0.86) }, grp);
    el('circle', { r: r * 0.7 }, grp);
    el('circle', { r: r * 0.16 }, grp);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      el('line', { x1: Math.cos(a) * r * 0.16, y1: Math.sin(a) * r * 0.16, x2: Math.cos(a) * r * 0.7, y2: Math.sin(a) * r * 0.7 }, grp);
    }
    return svg;
  }

  // clock ring with 60 ticks and two hands
  function clock(size, { handDur = 60, minuteDur = 600 } = {}) {
    const r = size / 2;
    const svg = el('svg', { viewBox: `${-r} ${-r} ${size} ${size}`, width: size, height: size });
    const g = el('g', { fill: 'none', stroke: 'rgba(35,34,43,.35)', 'stroke-width': 1 }, svg);
    el('circle', { r: r * 0.98 }, g);
    el('circle', { r: r * 0.9 }, g);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r1 = i % 5 ? r * 0.86 : r * 0.8;
      el('line', { x1: Math.cos(a) * r1, y1: Math.sin(a) * r1, x2: Math.cos(a) * r * 0.9, y2: Math.sin(a) * r * 0.9 }, g);
    }
    const minute = el('g', { class: 'sg-spin', style: `--dur:${minuteDur}s` }, svg);
    el('line', { x1: 0, y1: 0, x2: 0, y2: -r * 0.6, stroke: 'rgba(35,34,43,.55)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, minute);
    el('circle', { r: r * 0.62, fill: 'none', stroke: 'transparent' }, minute); // keeps the rotation centred
    const second = el('g', { class: 'sg-spin', style: `--dur:${handDur}s` }, svg);
    el('line', { x1: 0, y1: r * 0.12, x2: 0, y2: -r * 0.78, stroke: 'rgba(154,54,38,.7)', 'stroke-width': 1.2 }, second);
    el('circle', { r: r * 0.8, fill: 'none', stroke: 'transparent' }, second);
    el('circle', { r: 3, fill: 'rgba(35,34,43,.6)' }, svg);
    return svg;
  }

  /* ---------- the world behind the page ---------- */
  function buildWorld() {
    const world = document.createElement('div');
    world.className = 'sg-world';
    world.setAttribute('aria-hidden', 'true');
    const place = (node, css) => { Object.assign(node.style, css); world.appendChild(node); return node; };
    const spin = (node, dur, reverse) => {
      node.querySelectorAll('.sg-spin').forEach(g => {
        if (!g.style.getPropertyValue('--dur')) g.style.setProperty('--dur', `${dur}s`);
        if (reverse) g.style.setProperty('--dir', 'reverse');
      });
      return node;
    };
    // large gears in ink lines
    place(spin(gear({ size: 620, teeth: 42, spokes: 6 }), 220), { right: '-170px', top: '-150px' });
    place(spin(gear({ size: 300, teeth: 24, spokes: 5 }), 120, true), { right: '330px', top: '250px', opacity: '.8' });
    place(spin(gear({ size: 460, teeth: 34, spokes: 6 }), 260, true), { left: '-190px', bottom: '-170px' });
    // the coloured gear ring
    place(spin(gear({ size: 380, teeth: 30, spokes: 0, gradient: true, width: 3 }), 160), { left: '28%', bottom: '-210px', opacity: '.55' });
    place(spin(gear({ size: 150, teeth: 14, spokes: 4, gradient: true, width: 2 }), 70, true), { left: '6%', top: '22%', opacity: '.45' });
    // clock ring
    place(clock(260), { left: '44%', top: '-90px', opacity: '.7' });
    // debris drifting upwards
    for (let i = 0; i < 14; i++) {
      const d = document.createElement('i');
      d.className = 'sg-debris' + (i % 3 === 0 ? ' light' : '');
      const w = rand(4, 16), h = rand(3, 12);
      d.style.cssText = `left:${rand(2, 96)}%;width:${w}px;height:${h}px;--dur:${rand(28, 60)}s;--delay:${-rand(0, 60)}s;--dx:${rand(-120, 120)}px;--rot:${rand(-540, 540)}deg;clip-path:polygon(${rand(0, 30)}% 0,100% ${rand(0, 40)}%,${rand(70, 100)}% 100%,0 ${rand(50, 100)}%)`;
      world.appendChild(d);
    }
    document.body.insertBefore(world, document.body.firstChild);
  }

  /* ---------- the opening ---------- */
  let opening = null;
  function playOpening() {
    if (reduce || opening) return;
    const o = document.createElement('div');
    o.className = 'sg-opening';
    o.setAttribute('aria-hidden', 'true');
    const total = 3.0;
    o.style.setProperty('--op-out', `${total}s`);
    o.innerHTML = `
      <div class="op-flash"></div>
      <div class="op-center">
        <span class="op-label">worldline</span>
        <div class="op-digits">${[...READING].map(c => `<span class="nixie${c === '.' ? ' nixie-dot' : ''}">${c}</span>`).join('')}</div>
        <span class="op-label">divergence</span>
      </div>
      <span class="op-skip">click to skip</span>`;
    // gears + sweeping clock hand behind the digits
    const big = gear({ size: 1000, teeth: 60, spokes: 8, stroke: 'rgba(35,34,43,.28)', width: 1.6 });
    big.classList.add('op-gears');
    big.querySelector('.sg-spin').classList.replace('sg-spin', 'g1');
    const ring = gear({ size: 640, teeth: 40, spokes: 0, gradient: true, width: 4 });
    ring.classList.add('op-gears');
    ring.style.width = ring.style.height = 'min(70vmin, 640px)';
    ring.querySelector('.sg-spin').classList.replace('sg-spin', 'g2');
    const hand = el('svg', { viewBox: '-500 -500 1000 1000', class: 'op-gears' });
    el('line', { class: 'op-hand', x1: 0, y1: 60, x2: 0, y2: -430, stroke: 'rgba(154,54,38,.8)', 'stroke-width': 3, 'stroke-linecap': 'round' }, hand);
    o.prepend(big, ring, hand);
    document.body.appendChild(o);
    opening = o;
    if (window.SFX && window.SFX.glitch) window.SFX.glitch();

    // digits flicker, then settle one by one
    const tubes = [...o.querySelectorAll('.op-digits .nixie')];
    const t0 = performance.now();
    const flick = setInterval(() => {
      const t = performance.now() - t0;
      tubes.forEach((tube, i) => {
        if (READING[i] === '.') return;
        tube.textContent = t < 900 + i * 170 ? String(Math.floor(Math.random() * 10)) : READING[i];
      });
      if (window.SFX && t < 2100) window.SFX.key();
    }, 60);
    // glitch slices
    const slice = () => {
      const s = document.createElement('i');
      s.className = 'op-slice ' + ['', 'rust', 'teal'][Math.floor(Math.random() * 3)];
      s.style.top = `${rand(5, 95)}%`;
      s.style.height = `${rand(2, 16)}px`;
      o.appendChild(s);
      setTimeout(() => s.remove(), 250);
    };
    const slices = [120, 260, 900, 1500, 1580, 2250, 2700].map(ms => setTimeout(() => { slice(); slice(); }, ms));

    const finish = () => {
      clearInterval(flick);
      slices.forEach(clearTimeout);
      o.remove();
      opening = null;
      removeEventListener('keydown', skip, true);
    };
    const skip = () => { o.style.animation = 'sg-op-out .25s ease forwards'; setTimeout(finish, 260); };
    o.addEventListener('click', skip);
    addEventListener('keydown', skip, { capture: true, once: true });
    setTimeout(finish, (total + 0.9) * 1000);
  }

  /* ---------- boot ---------- */
  buildWorld();
  const maybeOpen = fromSwitch => {
    if (!isSteins()) return;
    if (fromSwitch) { playOpening(); return; }
    try {
      if (sessionStorage.getItem('sg-opening-seen')) return;
      sessionStorage.setItem('sg-opening-seen', '1');
    } catch (e) { /* storage blocked: just play it */ }
    playOpening();
  };
  // switching to the theme always plays the opening (page-load theme events have changed: false)
  document.addEventListener('theme-change', e => {
    if (e.detail.changed && e.detail.theme === 'steins') maybeOpen(true);
  });
  maybeOpen(false);
})();
