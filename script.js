/* =========================================================
   Bot builders
   ---------------------------------------------------------
   The page starts empty. A crew of bot cursors joins, then
   draws and types every element marked with data-build:

     data-build="draw"       bot drags out a box, element appears
     data-build="type"       bot types the element's text
     data-build="draw type"  both, in that order
     data-name="..."         label shown on the selection box

   Each [data-section] is built when you scroll to it. When a
   section is done the bots strike a pose and wait for you to
   keep scrolling. While posing they react to your mouse:
   rush at one and it dodges, click one and it talks back.

   Page options (on <html>):
     data-build-speed="1.6"  run the whole build faster
     data-intro="quick"      bots appear at once (no slow join)

   Add ?skip to the URL to show the finished layout instantly.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- The crew ---------- */
  const CREW = [
    { name: 'Kern-01',      color: '#ff4f2e', lines: ['kerning: tight ✓', 'type is set', 'leading looks perfect'] },
    { name: 'Gridley',      color: '#2f6bff', lines: ['snapped to the grid', '12 columns, locked', 'aligned to 8pt ✓'] },
    { name: 'Margo.exe',    color: '#0e9f6e', lines: ['margins balanced', 'whitespace is a feature', 'room to breathe ✓'] },
    { name: 'Pixel_Pusher', color: '#8b5cf6', lines: ['nudged it 1px. happy now', 'pixel perfect', 'checked at 800% zoom'] },
    { name: 'Flexbot',      color: '#d9468f', lines: ['justify-content: chef’s kiss', 'flex: 1 ✓', 'gap: 24px. trust me'] },
    { name: 'Z-Index',      color: '#c27c0e', lines: ['layers sorted', 'z-index: 9999 (jk)', 'on top of it'] },
  ];

  const INTRO_LINE = 'alright crew — let’s build this ✨';
  const FINAL_LINE = 'all yours — add your info ✍️';
  const CLICK_LINES = [
    'hey, that tickles', 'I’m on a break ☕', 'psst… press ~', 'beep boop', 'you found me 👀',
    'hire this human!', 'I built that in 0.4s', 'ask Gridley, he did that part', 'not a button. or is it?',
    'careful, I bite (bytes)',
  ];
  const DODGE_LINES = ['whoa!', 'too fast!', 'personal space pls', 'nope', 'missed me'];
  const SPAM_LINE = 'ok ok, I get it 😅';

  /* ---------- DOM ---------- */
  const root = document.documentElement;
  const layer = document.getElementById('bot-layer');
  const session = document.getElementById('session');
  const avatarsEl = session.querySelector('.session-avatars');
  const statusEl = session.querySelector('.session-status');
  const skipBtn = session.querySelector('.session-skip');
  const hint = document.getElementById('scroll-hint');
  const sections = [...document.querySelectorAll('[data-section]')];

  const params = new URLSearchParams(location.search);
  const instant = params.has('skip') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = parseFloat(root.dataset.buildSpeed) || 1;
  const quickIntro = root.dataset.intro === 'quick';
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- State ---------- */
  let skipped = false;     // everything finished at once
  let started = false;     // intro done, sections may build
  let busy = false;        // a section is building / bots are posing
  let scrolledWhileBusy = false;
  let spawned = false;
  const bots = [];
  const originals = new Map(); // type element -> original innerHTML

  /* ---------- Helpers ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const sfx = name => { if (window.SFX) window.SFX[name](); };

  const wait = ms => (skipped ? Promise.resolve() : new Promise(r => setTimeout(r, ms / SPEED)));

  // fn(t) is called each frame; returning false stops the tween early
  function tween(duration, fn) {
    return new Promise(resolve => {
      if (skipped) { fn(1); return resolve(); }
      const t0 = performance.now();
      const step = now => {
        if (skipped) { fn(1); return resolve(); }
        const t = Math.min(1, (now - t0) / (duration / SPEED));
        if (fn(t) === false) return resolve();
        if (t < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  // Element box in the bot layer's coordinate space (= document coordinates)
  function box(el) {
    const r = el.getBoundingClientRect();
    const l = layer.getBoundingClientRect();
    return { x: r.left - l.left, y: r.top - l.top, w: r.width, h: r.height };
  }

  // Visible viewport in layer coordinates
  function viewport() {
    const l = layer.getBoundingClientRect();
    return { x: -l.left, y: -l.top, w: innerWidth, h: innerHeight };
  }

  const isRendered = el => el.getClientRects().length > 0;
  const nameOf = el => el.dataset.name || el.tagName.toLowerCase() + (el.classList[0] ? '.' + el.classList[0] : '');

  /* ---------- Text splitting for typing ---------- */
  function split(el) {
    originals.set(el, el.innerHTML);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const text = node.nodeValue.replace(/\s+/g, ' ');
      if (!text.trim()) return;
      const frag = document.createDocumentFragment();
      for (const ch of text) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = ch;
        frag.appendChild(s);
      }
      node.replaceWith(frag);
    });
    el.classList.add('split');
  }

  function restore(el) {
    if (!originals.has(el)) return;
    el.innerHTML = originals.get(el);
    originals.delete(el);
    el.classList.remove('split');
  }

  /* ---------- Bot ---------- */
  class Bot {
    constructor(cfg, i) {
      Object.assign(this, cfg);
      this.x = -100;
      this.y = -100;
      this.moveId = 0;
      this.free = false;     // posing and available for mouse games
      this.dodging = false;
      this.calmUntil = 0;    // no dodging right after being clicked
      this.clicks = 0;
      this.el = document.createElement('div');
      this.el.className = 'bot';
      this.el.hidden = true;
      this.el.style.setProperty('--c', cfg.color);
      this.el.style.setProperty('--delay', `${(-i * 0.55).toFixed(2)}s`);
      this.el.innerHTML = `
        <div class="bot-inner">
          <svg class="arrow" viewBox="0 0 22 24"><path d="M3 2 L3 19.5 L7.6 15.2 L10.7 21.8 L13.6 20.5 L10.6 14 L16.8 14 Z"/></svg>
          <svg class="ibeam" viewBox="0 0 12 24">
            <path class="outline" d="M3 2.5 Q6 2.5 6 5 Q6 2.5 9 2.5 M6 5 V19 M3 21.5 Q6 21.5 6 19 Q6 21.5 9 21.5"/>
            <path class="stroke"  d="M3 2.5 Q6 2.5 6 5 Q6 2.5 9 2.5 M6 5 V19 M3 21.5 Q6 21.5 6 19 Q6 21.5 9 21.5"/>
          </svg>
          <span class="tag">${cfg.name}</span>
          <span class="say"></span>
        </div>`;
      this.sayEl = this.el.querySelector('.say');
      this.el.addEventListener('click', () => this.poked());
      layer.appendChild(this.el);
    }

    setPos(x, y) {
      this.x = x;
      this.y = y;
      this.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }

    cursor(kind) { this.el.classList.toggle('ibeam', kind === 'ibeam'); }
    idle(on) { this.el.classList.toggle('idle', on); }
    setFree(on) { this.free = on; this.el.classList.toggle('free', on); }

    say(text, ms) {
      clearTimeout(this.sayTimer);
      this.sayEl.textContent = text;
      this.sayEl.classList.add('show');
      if (ms) this.sayTimer = setTimeout(() => this.hush(), ms);
    }
    hush() { clearTimeout(this.sayTimer); this.sayEl.classList.remove('show'); }

    ring() {
      const r = document.createElement('div');
      r.className = 'click-ring';
      r.style.setProperty('--c', this.color);
      r.style.left = `${this.x}px`;
      r.style.top = `${this.y}px`;
      layer.appendChild(r);
      setTimeout(() => r.remove(), 500);
    }
    press() { this.el.classList.add('pressed'); this.ring(); sfx('click'); }
    release() { this.el.classList.remove('pressed'); }
    async click() { this.press(); await wait(110); this.release(); }

    // Curved, eased glide to a point. A newer move cancels an older one.
    async moveTo(x, y, speed = 1) {
      const id = ++this.moveId;
      const vp = viewport();
      // Coming from far away (e.g. parked in a section above)? Enter from the nearest screen edge.
      if (Math.abs(y - this.y) > vp.h * 1.3) {
        const fromAbove = this.y < y;
        this.setPos(clamp(this.x, 20, vp.w - 40), fromAbove ? vp.y - 40 : vp.y + vp.h + 40);
      }
      const sx = this.x, sy = this.y;
      const dx = x - sx, dy = y - sy;
      const d = Math.hypot(dx, dy);
      if (d < 1) return;
      const duration = clamp(220 + d * 0.5, 220, 1000) / speed;
      const bend = rand(-0.18, 0.18) * d;
      const mx = sx + dx / 2 - (dy / d) * bend;
      const my = sy + dy / 2 + (dx / d) * bend;
      await tween(duration, t => {
        if (id !== this.moveId) return false;
        const e = easeInOut(t), u = 1 - e;
        this.setPos(u * u * sx + 2 * u * e * mx + e * e * x, u * u * sy + 2 * u * e * my + e * e * y);
      });
    }

    // Drag out a selection box over the element, then reveal it
    async draw(el) {
      const r = box(el);
      await this.moveTo(r.x, r.y);
      if (skipped) return;
      this.press();

      const sel = document.createElement('div');
      sel.className = 'sel';
      sel.style.setProperty('--c', this.color);
      sel.style.left = `${r.x}px`;
      sel.style.top = `${r.y}px`;
      sel.innerHTML = `<span class="sel-name"></span><span class="sel-size"></span><i></i><i></i><i></i><i></i>`;
      sel.querySelector('.sel-name').textContent = nameOf(el);
      const size = sel.querySelector('.sel-size');
      layer.appendChild(sel);

      await wait(70);
      const duration = clamp(380 + (r.w + r.h) * 0.4, 380, 950);
      const id = ++this.moveId;
      await tween(duration, t => {
        const e = easeOut(t);
        const w = r.w * e, h = r.h * e;
        sel.style.width = `${w}px`;
        sel.style.height = `${h}px`;
        size.textContent = `${Math.round(w)} × ${Math.round(h)}`;
        if (id === this.moveId) this.setPos(r.x + w, r.y + h);
      });
      this.release();
      el.classList.add('built');
      setTimeout(() => sel.classList.add('fade'), 220);
      setTimeout(() => sel.remove(), 750);
      await wait(rand(60, 160));
    }

    // Click into the element and type its text
    async type(el) {
      const chars = [...el.querySelectorAll('.ch')];
      const solid = chars.filter(c => c.textContent !== ' ');
      if (!solid.length) { el.classList.add('built'); restore(el); return; }

      const first = box(solid[0]);
      await this.moveTo(first.x - 2, first.y + first.h / 2);
      if (skipped) return;
      this.cursor('ibeam');
      await this.click();

      // Long text is typed word by word, short text letter by letter
      const byWord = chars.length > 40;
      const groups = [];
      let cur = [];
      chars.forEach(c => {
        cur.push(c);
        if (!byWord || c.textContent === ' ') { groups.push(cur); cur = []; }
      });
      if (cur.length) groups.push(cur);

      const delay = byWord ? clamp(1500 / groups.length, 30, 75) : clamp(850 / groups.length, 24, 60);
      for (const g of groups) {
        if (skipped) break;
        g.forEach(c => c.classList.add('on'));
        sfx('key');
        const last = [...g].reverse().find(c => c.textContent !== ' ');
        if (last) {
          const r = box(last);
          this.setPos(r.x + r.w + 1, r.y + r.h / 2);
        }
        await wait(delay * rand(0.6, 1.4));
      }
      el.classList.add('built');
      restore(el);
      this.cursor('arrow');
      await wait(rand(40, 120));
    }

    async build(el) {
      const modes = el.dataset.build.split(/\s+/);
      if (modes.includes('draw')) await this.draw(el);
      if (modes.includes('type')) await this.type(el);
      el.classList.add('built');
    }

    /* --- Mouse games --- */
    poked() {
      if (!this.free) return;
      this.calmUntil = performance.now() + 3000;
      this.clicks++;
      this.el.classList.remove('boop');
      void this.el.offsetWidth;
      this.el.classList.add('boop');
      sfx('pop');
      this.say(this.clicks > 4 && this.clicks % 5 === 0 ? SPAM_LINE : pick([...CLICK_LINES, ...this.lines]), 2400);
    }

    async dodge(mx, my) {
      if (this.dodging) return;
      this.dodging = true;
      const vp = viewport();
      let dx = this.x - mx, dy = this.y - my;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 2) { dx = rand(-1, 1); dy = rand(-1, 1); }
      const dist = rand(110, 160);
      const tx = clamp(this.x + (dx / d) * dist, vp.x + 12, vp.x + vp.w - 160);
      const ty = clamp(this.y + (dy / d) * dist, vp.y + 70, vp.y + vp.h - 130);
      this.idle(false);
      if (Math.random() < 0.4) this.say(pick(DODGE_LINES), 1200);
      await this.moveTo(tx, ty, 2.2);
      if (this.free) this.idle(true);
      this.dodging = false;
    }
  }

  /* ---------- Session widget + hint ---------- */
  function status(html) { statusEl.innerHTML = html; }
  function showHint(on) { hint.classList.toggle('show', on); }
  function addAvatar(bot) {
    const a = document.createElement('span');
    a.style.setProperty('--c', bot.color);
    a.title = bot.name;
    a.textContent = bot.name[0];
    avatarsEl.appendChild(a);
  }

  /* ---------- Building a section ---------- */
  async function buildSection(sec) {
    sec.dataset.state = 'building';
    showHint(false);
    const n = sections.indexOf(sec) + 1;
    status(`<span class="live"></span><span>Building <b>${sec.dataset.section}</b> · ${n}/${sections.length}</span>`);
    bots.forEach(b => { b.hush(); b.idle(false); b.setFree(false); });

    const items = [...sec.querySelectorAll('[data-build]')];
    if (sec.matches('[data-build]')) items.unshift(sec);

    // 0 = waiting, 1 = being built, 2 = done
    const state = new Map();
    items.forEach(el => {
      if (isRendered(el)) state.set(el, 0);
      else { el.classList.add('built'); restore(el); }
    });
    const todo = items.filter(el => state.has(el));
    const parentOf = new Map(todo.map(el => [el, el.parentElement.closest('[data-build]')]));
    const ready = el => {
      const p = parentOf.get(el);
      return !p || !state.has(p) || state.get(p) === 2;
    };

    // Every bot pulls the next ready element (preferring nearby ones) until nothing is left
    const worker = async (bot, i) => {
      await wait(i * 110);
      while (!skipped) {
        const available = [];
        for (const el of todo) {
          if (state.get(el) === 0 && ready(el)) available.push(el);
          if (available.length >= 3) break;
        }
        if (!available.length) {
          if (todo.every(el => state.get(el) !== 0)) break;
          await wait(90);
          continue;
        }
        let best = available[0], bestD = Infinity;
        for (const el of available) {
          const r = box(el);
          const d = Math.hypot(r.x - bot.x, r.y - bot.y);
          if (d < bestD) { bestD = d; best = el; }
        }
        state.set(best, 1);
        await bot.build(best);
        state.set(best, 2);
      }
    };
    await Promise.all(bots.map(worker));
    sec.dataset.state = 'built';
  }

  /* ---------- Posing ---------- */
  async function pose(scope, final = false) {
    const vp = viewport();
    const inView = el => {
      const r = el.getBoundingClientRect();
      return r.width > 24 && r.height > 14 && r.top > 60 && r.bottom < innerHeight - 90;
    };
    let targets = [...scope.querySelectorAll('[data-build]')].filter(inView);
    if (!targets.length) targets = [...document.querySelectorAll('[data-build]')].filter(inView);
    // Prefer bigger elements, spread across them
    targets.sort((a, b) => {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return rb.width * rb.height - ra.width * ra.height;
    });
    targets = targets.slice(0, Math.max(bots.length + 2, 8)).sort(() => Math.random() - .5);

    const speakers = new Set(bots.map((_, i) => i).sort(() => Math.random() - .5).slice(0, Math.ceil(bots.length / 2)));
    const talks = i => (final ? i === 0 : speakers.has(i));

    const taken = [];
    const spot = i => {
      let x, y;
      if (targets.length) {
        const r = box(targets[i % targets.length]);
        const corners = [
          [r.x + r.w - 4, r.y + r.h - 4],
          [r.x + r.w - 4, r.y + 6],
          [r.x + 8, r.y + r.h - 4],
          [r.x + r.w * 0.5, r.y + r.h - 4],
        ];
        [x, y] = corners[(i + Math.floor(i / targets.length)) % corners.length];
      } else {
        x = vp.x + vp.w * rand(.15, .8);
        y = vp.y + vp.h * rand(.2, .7);
      }
      const maxX = vp.x + vp.w - (talks(i) ? 290 : 150); // leave room for the name tag / speech bubble
      const fx = v => clamp(v, vp.x + 12, Math.max(vp.x + 12, maxX));
      const fy = v => clamp(v, vp.y + 70, vp.y + vp.h - 130);
      x = fx(x + rand(-6, 6));
      y = fy(y + rand(-6, 6));
      // Don't stack bots on top of each other: try spots above/below, then to the side
      const clash = (cx, cy) => taken.some(([tx, ty]) => Math.abs(tx - cx) < 150 && Math.abs(ty - cy) < 70);
      const offsets = [[0, 0], [0, 80], [0, -80], [170, 0], [-170, 0], [0, 160], [0, -160], [170, 80], [-170, -80]];
      const free = offsets.map(([ox, oy]) => [fx(x + ox), fy(y + oy)]).find(([cx, cy]) => !clash(cx, cy));
      if (free) [x, y] = free;
      taken.push([x, y]);
      return [x, y];
    };

    await Promise.all(bots.map(async (bot, i) => {
      const [x, y] = spot(i);
      await wait(i * 90);
      bot.cursor('arrow');
      await bot.moveTo(x, y, 0.85);
      bot.idle(true);
      bot.setFree(true);
      if (talks(i)) bot.say(final ? FINAL_LINE : pick(bot.lines));
    }));
  }

  /* ---------- Section flow ---------- */
  const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;

  function nextSection() {
    const vh = innerHeight;
    const line = atBottom() ? vh : vh * 0.72;
    return sections.find(s => {
      if (s.dataset.state) return false;
      const r = s.getBoundingClientRect();
      return r.top < line && r.bottom > vh * 0.15;
    });
  }

  async function run(sec) {
    busy = true;
    scrolledWhileBusy = false;
    await buildSection(sec);
    if (skipped) return;

    const remaining = sections.some(s => !s.dataset.state);
    sfx('done');
    status(remaining
      ? `<span class="idle-dot"></span><span><b>${sec.dataset.section}</b> done · scroll for more</span>`
      : `<span class="live"></span>Layout complete`);
    if (!remaining) skipBtn.hidden = true;
    await pose(sec, !remaining);
    busy = false;
    if (skipped || !remaining) return;

    showHint(true);
    if (scrolledWhileBusy) tick();
    else if (atBottom()) { await wait(1500); if (!busy) tick(); } // can't scroll further — keep going
  }

  function tick() {
    if (!started || skipped) return;
    if (busy) { scrolledWhileBusy = true; return; }
    const sec = nextSection();
    if (sec) run(sec);
  }

  /* ---------- Intro: bots join an empty page ---------- */
  async function intro() {
    await wait(quickIntro ? 250 : 700);
    session.classList.add('show');
    spawned = true;
    const vp = viewport();
    for (const [i, bot] of bots.entries()) {
      const edge = i % 4;
      const sx = edge === 0 ? -40 : edge === 1 ? vp.w + 40 : rand(0.1, 0.9) * vp.w;
      const sy = vp.y + (edge === 2 ? -40 : edge === 3 ? vp.h + 40 : rand(0.2, 0.8) * vp.h);
      bot.setPos(sx, sy);
      bot.el.hidden = false;
      addAvatar(bot);
      sfx('pop');
      status(`<span class="live"></span><span><b style="color:${bot.color}">${bot.name}</b> joined</span>`);
      bot.moveTo(vp.w * rand(0.15, 0.8), vp.y + vp.h * rand(0.25, 0.7), 0.8).then(() => bot.idle(true));
      await wait(quickIntro ? 90 : 380);
    }
    if (quickIntro) { await wait(700); return; }
    await wait(800);
    bots[0].say(INTRO_LINE, 1900);
    await wait(1400);
  }

  /* ---------- Skip / finish everything ---------- */
  function finishAll() {
    if (skipped) return;
    skipped = true;
    document.querySelectorAll('[data-build]').forEach(el => el.classList.add('built'));
    [...originals.keys()].forEach(restore);
    sections.forEach(s => { s.dataset.state = 'built'; });
    layer.querySelectorAll('.sel, .click-ring').forEach(n => n.remove());
    showHint(false);
    skipBtn.hidden = true;
    status(`<span class="live"></span>Layout complete`);
    if (spawned) {
      // let in-flight animations settle, then park the crew on screen
      setTimeout(async () => {
        bots.forEach(b => { b.el.hidden = false; b.release(); b.hush(); });
        await pose(document.body, true);
        busy = false;
      }, 120);
    }
  }

  /* ---------- Mouse: "You" tag + dodging ---------- */
  function setupMouse() {
    if (!finePointer) return;
    const you = document.createElement('div');
    you.className = 'you-tag';
    you.textContent = 'You';
    you.setAttribute('aria-hidden', 'true');
    document.body.appendChild(you);

    let last = null;
    let queued = false;
    addEventListener('mousemove', e => {
      you.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY + 20}px, 0)`;
      you.classList.add('show');
      const now = performance.now();
      const speed = last ? Math.hypot(e.pageX - last.x, e.pageY - last.y) / Math.max(1, now - last.t) : 0;
      last = { x: e.pageX, y: e.pageY, t: now };
      if (queued || speed < 0.9) return; // slow approach = you can catch (and click) them
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        for (const b of bots) {
          if (!b.free || b.dodging || b.el.hidden || now < b.calmUntil) continue;
          if (Math.hypot(b.x - last.x, b.y - last.y) < 85) b.dodge(last.x, last.y);
        }
      });
    }, { passive: true });
    document.addEventListener('mouseleave', () => you.classList.remove('show'));
    document.addEventListener('terminal', e => you.classList.toggle('hide', e.detail));
  }

  /* ---------- Small API for the terminal (ui.js) ---------- */
  window.Crew = {
    list: () => (bots.length ? bots : CREW).map(b => ({ name: b.name, color: b.color })),
    get onScreen() { return spawned && bots.some(b => !b.el.hidden); },
    wave(text) {
      if (!spawned) return false;
      bots.forEach((b, i) => setTimeout(() => {
        b.say(text || pick([...CLICK_LINES, ...b.lines]), 2600);
        sfx('pop');
      }, i * 120));
      return true;
    },
    finish: () => finishAll(),
  };

  /* ---------- Boot ---------- */
  document.querySelectorAll('[data-build~="type"]').forEach(split);

  if (instant) {
    skipped = true;
    document.querySelectorAll('[data-build]').forEach(el => el.classList.add('built'));
    [...originals.keys()].forEach(restore);
    return;
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  const crew = innerWidth < 640 ? CREW.slice(0, 4) : CREW;
  crew.forEach((cfg, i) => bots.push(new Bot(cfg, i)));
  setupMouse();

  skipBtn.addEventListener('click', finishAll);
  const onScroll = () => requestAnimationFrame(tick);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('wheel', onScroll, { passive: true });
  addEventListener('touchmove', onScroll, { passive: true });
  addEventListener('keydown', e => {
    if (['ArrowDown', 'PageDown', 'Space', ' ', 'End'].includes(e.key)) onScroll();
  });

  const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  fontsReady.then(async () => {
    await intro();
    if (skipped) return;
    started = true;
    run(nextSection() || sections[0]);
  });
})();
