/* =========================================================
   Bot builders
   ---------------------------------------------------------
   The page starts empty. A crew of bot cursors joins, then
   draws and types every element marked with data-build:

     data-build="draw"       bot drags out a box, element appears
     data-build="type"       bot types the element's text
                             (headings decode out of random glyphs)
     data-build="count"      bot clicks and the number counts up
     data-build="draw type"  both, in that order
     data-name="..."         label shown on the selection box
     data-kern               Kern-01 tightens the letter spacing
                             once the section is done

   Each [data-section] is built when you scroll to it. Before
   starting, the bots split up the work in little chat bubbles.
   When a section is done they strike a pose and wait for you
   to keep scrolling, riding along with whatever they sit on.
   While posing they react to your mouse: rush at one and it
   dodges, click one and it talks back. After the last section
   they gather round a Deploy button and ship the site.

   Page options (on <html>):
     data-build-speed="1.6"  run the whole build faster
     data-intro="quick"      bots appear at once (no slow join)
     data-finale="off"       no Deploy finale at the end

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
  const ACKS = ['on it 👍', 'copy that', 'race you', 'say less', '👌', 'roger that', 'ez'];
  const CHEERS = ['🎉', 'shipped!', 'gg', 'ship it 🚢', 'we did it', '✓ live', 'nice'];
  const GLYPHS = '!<>-_\\/[]{}=+*^?#$%&01';
  const DECODE_SEL = 'h1, h2, .contact-title, .next-link';
  const EASES = ['power2.inOut', 'power3.inOut', 'expo.inOut', 'sine.inOut', 'power4.inOut'];

  /* ---------- DOM ---------- */
  const root = document.documentElement;
  const layer = document.getElementById('bot-layer');
  const session = document.getElementById('session');
  const avatarsEl = session.querySelector('.session-avatars');
  const statusEl = session.querySelector('.session-status');
  const skipBtn = session.querySelector('.session-skip');
  const logBtn = session.querySelector('.session-log');
  const logPanel = document.getElementById('build-log');
  const logList = logPanel ? logPanel.querySelector('.build-log-list') : null;
  const logPct = logPanel ? logPanel.querySelector('.build-log-pct') : null;
  const progressBar = document.querySelector('.build-progress');
  const hint = document.getElementById('scroll-hint');
  const sections = [...document.querySelectorAll('[data-section]')];

  const params = new URLSearchParams(location.search);
  const instant = params.has('skip') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = parseFloat(root.dataset.buildSpeed) || 1;
  const quickIntro = root.dataset.intro === 'quick';
  const finaleOn = root.dataset.finale !== 'off';
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- State ---------- */
  let skipped = false;     // everything finished at once
  let started = false;     // intro done, sections may build
  let busy = false;        // a section is building / bots are posing
  let scrolledWhileBusy = false;
  let spawned = false;
  const bots = [];
  const originals = new Map(); // type element -> original innerHTML
  const counted = new Set();   // elements that count towards the progress bar
  const builtSet = new Set();

  /* ---------- Helpers ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sfx = name => { if (window.SFX) window.SFX[name](); };
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const hasGsap = () => !!window.gsap;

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
  const ownSection = el => el.closest('[data-section]');
  const excerpt = (s, n = 26) => { s = s.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  /* ---------- Progress + build log ---------- */
  function markBuilt(el) {
    el.classList.add('built');
    if (counted.has(el) && !builtSet.has(el)) {
      builtSet.add(el);
      updateProgress();
    }
  }

  function percent() { return counted.size ? Math.round((builtSet.size / counted.size) * 100) : 100; }

  function updateProgress() {
    const p = percent();
    if (progressBar) {
      progressBar.style.setProperty('--p', `${p}%`);
      progressBar.classList.toggle('show', p > 0 && p < 100);
      progressBar.classList.toggle('done', p >= 100);
    }
    if (logPct) logPct.textContent = `${p}%`;
  }

  function log(bot, html, kind = '') {
    if (!logList) return;
    const li = document.createElement('li');
    if (kind) li.className = kind;
    li.innerHTML = (bot
      ? `<i style="--c:${bot.color}"></i><b style="color:${bot.color}">${esc(bot.name)}</b> `
      : '<i></i>') + html;
    logList.appendChild(li);
    while (logList.children.length > 80) logList.firstChild.remove();
    logList.scrollTop = logList.scrollHeight;
  }

  function setLogOpen(open, remember) {
    if (!logPanel) return;
    logPanel.hidden = !open;
    logBtn.setAttribute('aria-expanded', String(open));
    session.classList.toggle('log-open', open);
    if (open) logList.scrollTop = logList.scrollHeight;
    if (remember) { try { localStorage.setItem('buildlog', open ? 'open' : 'closed'); } catch (e) { /* ignore */ } }
  }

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
      this.tw = null;
      this.free = false;     // posing and available for mouse games
      this.dodging = false;
      this.calmUntil = 0;    // no dodging right after being clicked
      this.clicks = 0;
      this.anchor = null;    // element the bot rides along with while posing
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
      this.arrow = this.el.querySelector('.arrow');
      this.sayEl = this.el.querySelector('.say');
      this.el.addEventListener('click', () => this.poked());
      layer.appendChild(this.el);
    }

    setPos(x, y) {
      this.x = x;
      this.y = y;
      this.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }

    // Lean the arrow into the direction of travel, like a hand flicking a mouse
    tilt(vx) {
      const deg = clamp(vx * 1.3, -16, 16);
      this.arrow.style.transform = deg ? `rotate(${deg.toFixed(1)}deg)` : '';
    }

    cursor(kind) { this.el.classList.toggle('ibeam', kind === 'ibeam'); }
    idle(on) { this.el.classList.toggle('idle', on); }
    setFree(on) { this.free = on; this.el.classList.toggle('free', on); if (!on) this.anchor = null; }

    anchorTo(el) {
      if (!el || !isRendered(el)) { this.anchor = null; return; }
      const r = box(el);
      this.anchor = { el, dx: this.x - r.x, dy: this.y - r.y };
    }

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

    // Curved, eased glide with a tiny overshoot and settle. A newer move cancels an older one.
    async moveTo(x, y, speed = 1) {
      const id = ++this.moveId;
      if (this.tw) { this.tw.kill(); this.tw = null; }
      const vp = viewport();
      // Coming from far away (e.g. parked in a section above)? Enter from the nearest screen edge.
      if (Math.abs(y - this.y) > vp.h * 1.3) {
        const fromAbove = this.y < y;
        this.setPos(clamp(this.x, vp.x + 20, vp.x + vp.w - 40), fromAbove ? vp.y - 40 : vp.y + vp.h + 40);
      }
      const sx = this.x, sy = this.y;
      const dx = x - sx, dy = y - sy;
      const d = Math.hypot(dx, dy);
      if (d < 1 || skipped) { this.setPos(x, y); return; }

      const ms = clamp(220 + d * 0.5, 220, 1000) / speed;
      const nx = -dy / d, ny = dx / d;
      const b1 = rand(-0.22, 0.22) * d, b2 = rand(-0.12, 0.12) * d;
      const c1x = sx + dx * 0.3 + nx * b1, c1y = sy + dy * 0.3 + ny * b1;
      const c2x = sx + dx * 0.75 + nx * b2, c2y = sy + dy * 0.75 + ny * b2;
      const o = d > 60 ? Math.min(9, d * 0.035) : 0;
      const ex = x + (dx / d) * o, ey = y + (dy / d) * o;
      const bez = (t, a, b, c, e) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * e; };
      let px = sx;
      const step = t => {
        const qx = bez(t, sx, c1x, c2x, ex), qy = bez(t, sy, c1y, c2y, ey);
        this.tilt(qx - px);
        px = qx;
        this.setPos(qx, qy);
      };

      if (hasGsap()) {
        await new Promise(res => {
          const p = { t: 0 };
          this.tw = gsap.to(p, {
            t: 1,
            duration: ms / SPEED / 1000,
            ease: pick(EASES),
            onUpdate: () => {
              if (skipped || id !== this.moveId) {
                if (this.tw) this.tw.kill();
                if (skipped) this.setPos(x, y);
                res();
                return;
              }
              step(p.t);
            },
            onComplete: res,
            onInterrupt: res,
          });
        });
        if (id !== this.moveId || skipped) return;
        if (o > 0) {
          await new Promise(res => {
            const p = { t: 0 };
            this.tw = gsap.to(p, {
              t: 1, duration: 0.16 / SPEED, ease: 'power2.out',
              onUpdate: () => { if (id === this.moveId) this.setPos(ex + (x - ex) * p.t, ey + (y - ey) * p.t); },
              onComplete: res, onInterrupt: res,
            });
          });
        }
      } else {
        await tween(ms, t => { if (id !== this.moveId) return false; step(easeInOut(t)); });
        if (id === this.moveId) this.setPos(x, y);
      }
      if (id === this.moveId) this.tilt(0);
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
      markBuilt(el);
      log(this, `drew <code>${esc(nameOf(el))}</code> · ${Math.round(r.w)}×${Math.round(r.h)}`);
      setTimeout(() => sel.classList.add('fade'), 220);
      setTimeout(() => sel.remove(), 750);
      await wait(rand(60, 160));
    }

    // Click into the element and type its text. Headings decode out of random glyphs.
    async type(el) {
      const chars = [...el.querySelectorAll('.ch')];
      const solid = chars.filter(c => c.textContent !== ' ');
      if (!solid.length) { markBuilt(el); restore(el); return; }
      const full = el.textContent;

      const first = box(solid[0]);
      await this.moveTo(first.x - 2, first.y + first.h / 2);
      if (skipped) return;
      this.cursor('ibeam');
      await this.click();

      const decode = el.matches(DECODE_SEL);
      // Long text is typed word by word, short text letter by letter
      const byWord = chars.length > 40;
      const groups = [];
      let cur = [];
      chars.forEach(c => {
        cur.push(c);
        if (!byWord || c.textContent === ' ') { groups.push(cur); cur = []; }
      });
      if (cur.length) groups.push(cur);

      const delay = byWord ? clamp(1500 / groups.length, 30, 75) : clamp(850 / groups.length, 24, 60) * (decode ? 1.3 : 1);
      const scrambled = []; // [char, finalText, stepsLeft]
      for (const g of groups) {
        if (skipped) break;
        g.forEach(c => {
          c.classList.add('on');
          if (decode && c.textContent !== ' ') {
            scrambled.push([c, c.textContent, 3]);
            c.textContent = pick(GLYPHS);
            c.classList.add('scr');
          }
        });
        // earlier glyphs keep flickering, then settle into the real letter
        for (const s of scrambled) {
          if (s[2] <= 0) continue;
          s[2]--;
          if (s[2] === 0) { s[0].textContent = s[1]; s[0].classList.remove('scr'); }
          else s[0].textContent = pick(GLYPHS);
        }
        sfx('key');
        const last = [...g].reverse().find(c => c.textContent !== ' ');
        if (last) {
          const r = box(last);
          this.setPos(r.x + r.w + 1, r.y + r.h / 2);
        }
        await wait(delay * rand(0.6, 1.4));
      }
      markBuilt(el);
      restore(el);
      log(this, `${decode ? 'decoded' : 'typed'} <q>${esc(excerpt(full))}</q>`);
      this.cursor('arrow');
      await wait(rand(40, 120));
    }

    // Click a number and let it count up (placeholder zeros spin like a slot machine)
    async count(el) {
      const text = el.textContent.trim();
      const r = box(el);
      await this.moveTo(r.x + r.w + 6, r.y + r.h * 0.6);
      if (skipped) return;
      await this.click();
      const m = text.match(/^(\D*?)(\d+(?:\.\d+)?)(.*)$/);
      markBuilt(el);
      if (!m) return;
      const [, pre, num, post] = m;
      const target = parseFloat(num);
      const dec = (num.split('.')[1] || '').length;
      const pad = num.split('.')[0].length;
      const width = pad + (dec ? dec + 1 : 0);
      const fmt = v => pre + (dec ? v.toFixed(dec) : String(Math.round(v))).padStart(width, '0') + post;
      let tick = 0;
      await tween(1100, t => {
        let v;
        if (target === 0 && t < 0.8) v = Math.floor(Math.random() * Math.pow(10, pad));
        else v = target * easeOut(t);
        el.textContent = t >= 1 ? text : fmt(v);
        if (performance.now() - tick > 70) { tick = performance.now(); sfx('key'); }
      });
      el.textContent = text;
      log(this, `counted to <q>${esc(text)}</q>`);
    }

    // Kern-01's finishing touch: tighten the tracking on a big heading
    async kern(el) {
      if (!hasGsap() || skipped) { el.classList.add('kerned'); return; }
      const end = () => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = range.getClientRects();
        const last = rects[rects.length - 1] || el.getBoundingClientRect();
        const l = layer.getBoundingClientRect();
        return { x: last.right - l.left + 8, y: last.top - l.top + last.height / 2 };
      };
      el.classList.add('kerned');
      const target = getComputedStyle(el).letterSpacing;
      el.classList.remove('kerned');
      const from = getComputedStyle(el).letterSpacing;

      this.cursor('arrow');
      const p0 = end();
      await this.moveTo(p0.x, p0.y);
      if (skipped) { el.classList.add('kerned'); return; }
      this.say('tightening the tracking…');
      this.press();
      await new Promise(res => {
        gsap.fromTo(el, { letterSpacing: from }, {
          letterSpacing: target,
          duration: 1.2 / SPEED,
          ease: 'power2.inOut',
          onUpdate: () => { if (skipped) return; const p = end(); this.setPos(p.x, p.y); },
          onComplete: res,
          onInterrupt: res,
        });
      });
      this.release();
      el.classList.add('kerned');
      el.style.letterSpacing = '';
      this.say('tracking −50 ✓', 1600);
      log(this, `tightened tracking on <code>${esc(nameOf(el))}</code>`);
      sfx('click');
      await wait(500);
    }

    async build(el) {
      const modes = el.dataset.build.split(/\s+/);
      if (modes.includes('draw')) await this.draw(el);
      if (modes.includes('type')) await this.type(el);
      if (modes.includes('count')) await this.count(el);
      markBuilt(el);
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
      const anchorEl = this.anchor && this.anchor.el;
      this.anchor = null;
      await this.moveTo(tx, ty, 2.2);
      if (this.free) { this.idle(true); this.anchorTo(anchorEl); }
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

  /* ---------- Bots split up the work ---------- */
  async function chatter(sec, items) {
    const has = sel => items.some(el => el.matches(sel));
    const offers = [];
    if (has('.card, .stat, .step')) offers.push('I’ll take the cards');
    if (has('h1, h2')) offers.push('headings are mine');
    if (has('.btn')) offers.push('I’ve got the buttons');
    if (has('.tags li')) offers.push('tags, tags, tags…');
    if (has('.ph, canvas, .marquee')) offers.push('I’ll frame the visuals');
    if (has('p')) offers.push('I’ll set the copy');
    if (has('[data-build~="count"]')) offers.push('dibs on the numbers');
    const lines = [
      pick([`${items.length} elements. let’s go`, `${sec.dataset.section}? easy`, 'ok team, split it up', 'who’s taking what?']),
      ...shuffle(offers).slice(0, 2),
      pick(ACKS),
    ].slice(0, Math.max(2, bots.length));
    const order = shuffle(bots.filter(b => !b.el.hidden));
    for (let i = 0; i < lines.length && order.length; i++) {
      const b = order[i % order.length];
      b.say(lines[i], 1500);
      log(b, `<q>${esc(lines[i])}</q>`, 'chat');
      await wait(430);
    }
    await wait(450);
  }

  /* ---------- Building a section ---------- */
  async function buildSection(sec) {
    sec.dataset.state = 'building';
    showHint(false);
    status(`<span class="live"></span><span>Building <b>${esc(sec.dataset.section)}</b> · ${percent()}%</span>`);
    log(null, `▸ building <b>${esc(sec.dataset.section)}</b>`, 'sec');
    bots.forEach(b => { b.hush(); b.idle(false); b.setFree(false); });

    // Only this section's own elements (nested sections build separately)
    const items = [...sec.querySelectorAll('[data-build]')].filter(el => ownSection(el) === sec);
    if (sec.matches('[data-build]')) items.unshift(sec);

    // 0 = waiting, 1 = being built, 2 = done
    const state = new Map();
    items.forEach(el => {
      if (isRendered(el)) state.set(el, 0);
      else { markBuilt(el); restore(el); }
    });
    const todo = items.filter(el => state.has(el));
    if (todo.length >= 6 && bots.length > 1) await chatter(sec, todo);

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
        status(`<span class="live"></span><span>Building <b>${esc(sec.dataset.section)}</b> · ${percent()}%</span>`);
      }
    };
    await Promise.all(bots.map(worker));

    // Finishing touch
    const kernEl = todo.find(el => el.hasAttribute('data-kern'));
    if (kernEl && !skipped) {
      const kern = bots.find(b => b.name.startsWith('Kern')) || bots[0];
      await kern.kern(kernEl);
    }

    sec.dataset.state = 'built';
    log(null, `✓ <b>${esc(sec.dataset.section)}</b> built`, 'done');
    emit('section-built', sec);
  }

  /* ---------- Posing ---------- */
  async function pose(scope, final = false, line = FINAL_LINE) {
    const vp = viewport();
    const inView = el => {
      const r = el.getBoundingClientRect();
      return r.width > 24 && r.height > 14 && r.top > 60 && r.bottom < innerHeight - 90 && r.left > -10 && r.right < innerWidth + 10;
    };
    let targets = [...scope.querySelectorAll('[data-build]')].filter(inView);
    if (scope.matches && scope.matches('[data-build]') && inView(scope)) targets.push(scope);
    if (!targets.length) targets = [...document.querySelectorAll('[data-build]')].filter(inView);
    // Prefer bigger elements, spread across them
    targets.sort((a, b) => {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return rb.width * rb.height - ra.width * ra.height;
    });
    targets = shuffle(targets.slice(0, Math.max(bots.length + 2, 8)));

    const speakers = new Set(shuffle(bots.map((_, i) => i)).slice(0, Math.ceil(bots.length / 2)));
    const talks = i => (final ? i === 0 : speakers.has(i));

    const taken = [];
    const spot = i => {
      let x, y, el = null;
      if (targets.length) {
        el = targets[i % targets.length];
        const r = box(el);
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
      return [x, y, el];
    };

    await Promise.all(bots.map(async (bot, i) => {
      const [x, y, el] = spot(i);
      await wait(i * 90);
      bot.cursor('arrow');
      await bot.moveTo(x, y, 0.85);
      bot.idle(true);
      bot.setFree(true);
      bot.anchorTo(el);
      if (talks(i)) bot.say(final ? line : pick(bot.lines));
    }));
  }

  // Posed bots ride along with whatever they are sitting on (pinned / sideways sections)
  function ride() {
    for (const b of bots) {
      if (!b.free || b.dodging || !b.anchor || !b.anchor.el.isConnected) continue;
      const r = box(b.anchor.el);
      const x = r.x + b.anchor.dx, y = r.y + b.anchor.dy;
      if (Math.abs(x - b.x) > 0.5 || Math.abs(y - b.y) > 0.5) b.setPos(x, y);
    }
  }

  /* ---------- Finale: deploy ---------- */
  function toast(html) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = html;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 500); }, 3800);
  }

  function confetti(x, y) {
    if (!hasGsap()) return;
    const wrap = document.createElement('div');
    wrap.className = 'confetti';
    document.body.appendChild(wrap);
    const colors = bots.map(b => b.color);
    for (let i = 0; i < 110; i++) {
      const c = document.createElement('i');
      c.style.background = pick(colors);
      c.style.left = `${x}px`;
      c.style.top = `${y}px`;
      if (Math.random() < 0.3) c.style.borderRadius = '50%';
      wrap.appendChild(c);
      const up = rand(140, 420);
      gsap.timeline()
        .to(c, { x: rand(-460, 460), y: -up, rotation: rand(-360, 360), duration: rand(0.45, 0.75), ease: 'power2.out' })
        .to(c, { y: `+=${up + rand(360, 700)}`, x: `+=${rand(-80, 80)}`, rotation: `+=${rand(-540, 540)}`, opacity: 0, duration: rand(1.2, 1.9), ease: 'power1.in' });
    }
    setTimeout(() => wrap.remove(), 3000);
  }

  async function finale() {
    const vp = viewport();
    status(`<span class="live"></span><span>Deploying…</span>`);
    log(null, '🚀 deploy requested', 'sec');
    bots.forEach(b => { b.hush(); b.idle(false); b.setFree(false); });

    const btn = document.createElement('div');
    btn.className = 'deploy-btn';
    btn.dataset.name = 'deploy';
    btn.innerHTML = '<span aria-hidden="true">▲</span> Deploy';
    layer.appendChild(btn);
    const bw = btn.offsetWidth, bh = btn.offsetHeight;
    const cx = vp.x + vp.w / 2, cy = vp.y + vp.h * 0.52;
    btn.style.left = `${cx - bw / 2}px`;
    btn.style.top = `${cy - bh / 2}px`;

    const lead = bots[bots.length - 1];
    await lead.draw(btn);
    lead.say('one button to rule them all', 1400);

    // gather in a ring
    const n = bots.length;
    const angle = i => -Math.PI / 2 + (i * 2 * Math.PI) / n;
    await Promise.all(bots.map((b, i) => b.moveTo(cx + Math.cos(angle(i)) * (bw / 2 + 80), cy + Math.sin(angle(i)) * (bh / 2 + 60), 1.1)));
    bots.forEach(b => b.idle(true));
    await wait(250);

    for (const [i, t] of ['3…', '2…', '1…'].entries()) {
      const b = bots[i % n];
      b.say(t, 650);
      sfx('click');
      await wait(650);
    }

    // everyone presses at once
    bots.forEach(b => b.idle(false));
    await Promise.all(bots.map((b, i) => b.moveTo(cx + Math.cos(angle(i)) * (bw / 2 - 16), cy + Math.sin(angle(i)) * (bh / 2 - 10), 2.4)));
    bots.forEach(b => b.press());
    btn.classList.add('pressed');
    sfx('done');
    if (window.FX) window.FX.burst();
    confetti(cx - vp.x, cy - vp.y);
    await wait(180);
    bots.forEach(b => b.release());
    btn.classList.remove('pressed');
    btn.classList.add('live');
    btn.innerHTML = '✓ Live';

    const host = location.host || 'your-site.com';
    toast(`<span class="toast-dot"></span>Deployed · <b>${esc(host)}</b>`);
    log(null, `✓ deployed to <code>${esc(host)}</code>`, 'done');
    status(`<span class="live"></span><span>Live ✓</span>`);
    bots.forEach((b, i) => setTimeout(() => b.say(pick(CHEERS), 1800), i * 110));
    await wait(2300);
    btn.classList.add('fade');
    setTimeout(() => btn.remove(), 600);
  }

  /* ---------- Section flow ---------- */
  const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;

  function nextSection() {
    const vh = innerHeight, vw = innerWidth;
    const line = atBottom() ? vh : vh * 0.72;
    return sections.find(s => {
      if (s.dataset.state) return false;
      const r = s.getBoundingClientRect();
      if (!r.width && !r.height) return false;
      // cards in the sideways track wait until they're mostly on screen
      const maxLeft = s.dataset.lock === 'true' ? vw * 0.55 : vw * 0.9;
      return r.top < line && r.bottom > vh * 0.15 && r.left < maxLeft && r.right > vw * 0.1;
    });
  }

  // Sections you scrolled completely past before the bots got there are filled in instantly
  function fillSection(s) {
    const items = [...s.querySelectorAll('[data-build]')].filter(el => ownSection(el) === s);
    if (s.matches('[data-build]')) items.push(s);
    items.forEach(el => {
      markBuilt(el);
      restore(el);
      if (el.hasAttribute('data-kern')) { el.classList.add('kerned'); el.style.letterSpacing = ''; }
    });
    s.dataset.state = 'built';
    emit('section-built', s);
  }

  function autoFill() {
    sections.forEach(s => {
      if (s.dataset.state) return;
      const r = s.getBoundingClientRect();
      if (!(r.bottom < 0 || r.right < 0)) return;
      fillSection(s);
      log(null, `⚡ auto-built <b>${esc(s.dataset.section)}</b> (you scrolled past)`, 'done');
    });
  }

  async function run(sec) {
    busy = true;
    scrolledWhileBusy = false;
    // Sections inside a sideways (pinned) track hold the scroll still while they're built
    const lock = sec.dataset.lock === 'true' && window.lenis;
    if (lock) {
      window.lenis.stop();
      await wait(650); // let the sideways track finish easing before measuring
    }
    await buildSection(sec);
    if (lock) window.lenis.start();
    if (skipped) return;

    autoFill();
    const remaining = sections.some(s => !s.dataset.state);
    sfx('done');
    status(remaining
      ? `<span class="idle-dot"></span><span><b>${esc(sec.dataset.section)}</b> done · scroll for more</span>`
      : `<span class="live"></span>Layout complete`);
    if (!remaining) {
      skipBtn.hidden = true;
      if (finaleOn) await finale();
      if (skipped) return;
    }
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
    autoFill();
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
      status(`<span class="live"></span><span><b style="color:${bot.color}">${esc(bot.name)}</b> joined</span>`);
      log(bot, 'joined the session');
      bot.moveTo(vp.w * rand(0.15, 0.8), vp.y + vp.h * rand(0.25, 0.7), 0.8).then(() => bot.idle(true));
      await wait(quickIntro ? 90 : 380);
    }
    if (quickIntro) { await wait(700); return; }
    await wait(800);
    bots[0].say(INTRO_LINE, 1900);
    log(bots[0], `<q>${esc(INTRO_LINE)}</q>`, 'chat');
    await wait(1400);
  }

  /* ---------- Skip / finish everything ---------- */
  function finishInstantly() {
    document.querySelectorAll('[data-build]').forEach(el => el.classList.add('built'));
    document.querySelectorAll('[data-kern]').forEach(el => { el.classList.add('kerned'); el.style.letterSpacing = ''; });
    [...originals.keys()].forEach(restore);
    counted.forEach(el => builtSet.add(el));
    updateProgress();
    sections.forEach(s => {
      const was = s.dataset.state === 'built';
      s.dataset.state = 'built';
      if (!was) emit('section-built', s);
    });
  }

  function finishAll() {
    if (skipped) return;
    skipped = true;
    if (window.lenis) window.lenis.start();
    finishInstantly();
    layer.querySelectorAll('.sel, .click-ring, .deploy-btn').forEach(n => n.remove());
    showHint(false);
    skipBtn.hidden = true;
    status(`<span class="live"></span>Layout complete`);
    log(null, '⏭ skipped to the finished layout', 'done');
    if (spawned) {
      // let in-flight animations settle, then park the crew on screen
      setTimeout(async () => {
        bots.forEach(b => { b.el.hidden = false; b.release(); b.hush(); b.cursor('arrow'); b.tilt(0); });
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
    async deploy() {
      if (!spawned || skipped || busy || !started) return false;
      busy = true;
      await finale();
      await pose(document.body, true, 'redeployed 🚀');
      busy = false;
      return true;
    },
    finish: () => finishAll(),
  };

  /* ---------- Boot ---------- */
  document.querySelectorAll('[data-build~="type"]').forEach(split);

  if (instant) {
    skipped = true;
    finishInstantly();
    if (progressBar) progressBar.hidden = true;
    return;
  }

  document.querySelectorAll('[data-build]').forEach(el => { if (isRendered(el)) counted.add(el); });
  updateProgress();

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  const crew = innerWidth < 640 ? CREW.slice(0, 4) : CREW;
  crew.forEach((cfg, i) => bots.push(new Bot(cfg, i)));
  setupMouse();

  // Build log: open by default on wide screens, remembers your choice
  if (logBtn && logPanel) {
    let pref = null;
    try { pref = localStorage.getItem('buildlog'); } catch (e) { /* ignore */ }
    setLogOpen(pref ? pref === 'open' : innerWidth >= 1200, false);
    logBtn.addEventListener('click', () => setLogOpen(logPanel.hidden, true));
  }

  skipBtn.addEventListener('click', finishAll);
  const rideLoop = () => { ride(); requestAnimationFrame(rideLoop); };
  requestAnimationFrame(rideLoop);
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
