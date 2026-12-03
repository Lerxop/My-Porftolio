/* =========================================================
   UI extras: light/dark switch, sound button, hidden terminal
   and visit stats.
   ========================================================= */

/* ---------- Visit stats (GoatCounter) ----------
   Free, privacy-friendly, no cookies. To turn it on:
     1. Sign up at https://www.goatcounter.com and pick a code,
        e.g. "yourname" → yourname.goatcounter.com
     2. Put that code here.
   Clicks on anything with data-track="..." are counted as events. */
const GOATCOUNTER_CODE = '';

(() => {
  'use strict';

  const root = document.documentElement;
  const sfx = name => { if (window.SFX) window.SFX[name](); };

  const visitorCount = document.querySelector('[data-visitor-count]');
  if (visitorCount && /^https?:$/.test(location.protocol)) {
    fetch('api/visitors', { method: 'POST', cache: 'no-store' })
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (!Number.isSafeInteger(result?.count) || result.count < 0) return;
        visitorCount.querySelector('strong').textContent = new Intl.NumberFormat().format(result.count);
        visitorCount.hidden = false;
      })
      .catch(() => { /* Static hosting may not provide a counter endpoint. */ });
  }

  /* =======================================================
     Header: compact on scroll + highlight the section in view
     ======================================================= */
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });

    // Same-page section links only (on case studies the "Work" link stays marked instead)
    const links = [...nav.querySelectorAll('.nav-links a[href^="#"]')];
    const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if (targets.length) {
      let raf = 0;
      const spy = () => {
        raf = 0;
        const line = innerHeight * 0.35;
        let current = null;
        for (const t of targets) if (t.getBoundingClientRect().top <= line) current = t;
        // reaching the bottom of the page counts as the last section
        if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = targets[targets.length - 1];
        links.forEach(a => a.classList.toggle('is-active', !!current && a.getAttribute('href') === `#${current.id}`));
      };
      addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
      spy();
    }
  }

  /* =======================================================
     Contact menu in the header ("Let's talk")
     ======================================================= */
  const contactBtn = document.querySelector('.nav-contact > .nav-cta');
  const contactMenu = document.getElementById('contact-menu');
  if (contactBtn && contactMenu) {
    const items = () => [...contactMenu.querySelectorAll('[role="menuitem"]')];
    const isOpen = () => !contactMenu.hidden;

    function openMenu(focusFirst) {
      contactMenu.hidden = false;
      contactBtn.setAttribute('aria-expanded', 'true');
      sfx('blip');
      if (focusFirst) items()[0]?.focus();
    }
    function closeMenu(returnFocus) {
      if (!isOpen()) return;
      contactMenu.hidden = true;
      contactBtn.setAttribute('aria-expanded', 'false');
      if (returnFocus) contactBtn.focus();
    }

    contactBtn.addEventListener('click', e => {
      // keyboard "click" (Enter/Space) has detail 0: move focus into the menu
      if (isOpen()) closeMenu(false); else openMenu(e.detail === 0);
    });
    contactBtn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); openMenu(true); }
    });

    contactMenu.addEventListener('keydown', e => {
      const list = items();
      const i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
      else if (e.key === 'Tab') closeMenu(false);
    });

    // close when clicking elsewhere or following a link
    document.addEventListener('pointerdown', e => {
      if (isOpen() && !e.target.closest('.nav-contact')) closeMenu(false);
    });
    contactMenu.addEventListener('click', e => {
      if (e.target.closest('a')) closeMenu(false);
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) closeMenu(true); });

    // Copy email
    const copyBtn = contactMenu.querySelector('.contact-copy');
    copyBtn?.addEventListener('click', async () => {
      const value = copyBtn.dataset.copy || '';
      let ok = false;
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch (err) {
        // fallback for older browsers / non-secure pages
        const area = document.createElement('textarea');
        area.value = value;
        area.setAttribute('readonly', '');
        area.style.cssText = 'position:fixed;opacity:0;left:-9999px';
        document.body.appendChild(area);
        area.select();
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
        area.remove();
      }
      copyBtn.textContent = ok ? 'Copied ✓' : 'Press ⌘/Ctrl+C';
      copyBtn.classList.toggle('is-copied', ok);
      sfx('click');
      clearTimeout(copyBtn._t);
      copyBtn._t = setTimeout(() => { copyBtn.textContent = 'Copy'; copyBtn.classList.remove('is-copied'); }, 1800);
    });
  }

  /* =======================================================
     Stats
     ======================================================= */
  const track = (name) => {
    if (window.goatcounter && window.goatcounter.count) {
      window.goatcounter.count({ path: `event/${name}`, title: name, event: true });
    }
  };
  if (GOATCOUNTER_CODE && !/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname)) {
    const gc = document.createElement('script');
    gc.async = true;
    gc.src = 'https://gc.zgo.at/count.js';
    gc.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
    document.head.appendChild(gc);
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-track]');
    if (el) track(el.dataset.track);
  });

  /* =======================================================
     Theme
     ======================================================= */
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  // Modes listed in the menu under the theme button, in this order. Light is
  // hidden for now; to bring it back add it here and update the mode line in
  // the <head> script of index.html and project.html.
  const THEMES = ['steins', 'nier', 'dark'];   // the first one is the default
  const HIDDEN_THEMES = ['light'];
  const THEME_NAMES = { dark: 'Dark', light: 'Light', nier: 'NieR', steins: 'Steins;Gate' };
  const THEME_NOTES = { dark: 'Graphite and glitches', light: 'Bright and plain', nier: 'Parchment menus, sepia portrait', steins: 'Gears, ink and an opening (default)' };
  const THEME_COLOR = { dark: '#08090c', light: '#f7f8fc', nier: '#d1ccb4', steins: '#f1ede4' };
  const themeBtns = [...document.querySelectorAll('[data-action="theme"]')];
  const portraitImg = document.querySelector('.hero-media img[data-src-nier]');
  const nextTheme = () => THEMES[(THEMES.indexOf(root.dataset.theme) + 1) % THEMES.length];

  // the list of modes that opens from the theme button
  const ICONS = {};
  themeBtns[0]?.querySelectorAll('svg').forEach(svg => {
    const k = { 'i-moon': 'dark', 'i-sun': 'light', 'i-nier': 'nier', 'i-steins': 'steins' }[svg.getAttribute('class')];
    if (k) ICONS[k] = svg.outerHTML.replace(/class="[^"]*"/, 'aria-hidden="true"');
  });
  const themeMenus = themeBtns.map((btn, n) => {
    const wrap = document.createElement('div');
    wrap.className = 'nav-theme';
    btn.replaceWith(wrap);
    wrap.appendChild(btn);
    const menu = document.createElement('div');
    menu.className = 'theme-menu';
    menu.id = `theme-menu-${n}`;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Modes');
    menu.hidden = true;
    menu.innerHTML = `<p class="contact-menu-title">Modes</p>` + THEMES.map(t => `
      <button type="button" class="theme-item" role="menuitemradio" aria-checked="false" data-mode="${t}">
        <span class="ci-icon">${ICONS[t] || ''}</span>
        <span class="ci-text"><b>${THEME_NAMES[t]}</b><small>${THEME_NOTES[t]}</small></span>
        <span class="theme-check" aria-hidden="true">✓</span>
      </button>`).join('');
    wrap.appendChild(menu);
    btn.setAttribute('aria-controls', menu.id);
    const items = () => [...menu.querySelectorAll('.theme-item')];
    const isOpen = () => !menu.hidden;
    const open = focus => {
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      sfx('blip');
      if (focus) (items().find(i => i.getAttribute('aria-checked') === 'true') || items()[0]).focus();
    };
    const close = returnFocus => {
      if (!isOpen()) return;
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (returnFocus) btn.focus();
    };
    btn.addEventListener('click', e => { if (isOpen()) close(false); else open(e.detail === 0); });
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); open(true); } });
    menu.addEventListener('click', e => {
      const item = e.target.closest('.theme-item');
      if (!item) return;
      close(e.detail === 0);
      setTheme(item.dataset.mode, true);
      sfx('click');
    });
    menu.addEventListener('keydown', e => {
      const list = items();
      const i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (e.key === 'Tab') close(false);
    });
    document.addEventListener('pointerdown', e => { if (isOpen() && !wrap.contains(e.target)) close(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) close(true); });
    return menu;
  });

  // save = true only when the visitor picks a mode, so a page load never stores the default
  function setTheme(theme, save = false) {
    const t = THEMES.includes(theme) ? theme : THEMES[0];
    const changed = root.dataset.theme !== t;
    root.dataset.theme = t;
    if (save) { try { localStorage.setItem('site-mode', t); } catch (e) { /* ignore */ } }
    if (themeMeta) themeMeta.content = THEME_COLOR[t];
    // each theme has its own version of the portrait
    if (portraitImg) {
      const src = { nier: portraitImg.dataset.srcNier, steins: portraitImg.dataset.srcSteins }[t] || portraitImg.dataset.srcDefault;
      if (src && portraitImg.getAttribute('src') !== src) portraitImg.setAttribute('src', src);
    }
    // the button shows the current mode's icon; the menu ticks it
    themeBtns.forEach(b => {
      b.dataset.current = t;
      b.title = `Mode: ${THEME_NAMES[t]} (choose a mode)`;
      b.setAttribute('aria-label', b.title);
      b.hidden = THEMES.length < 2;
    });
    themeMenus.forEach(m => m.querySelectorAll('.theme-item').forEach(i => i.setAttribute('aria-checked', String(i.dataset.mode === t))));
    document.dispatchEvent(new CustomEvent('theme-change', { detail: { theme: t, changed } }));
    return t;
  }
  setTheme(root.dataset.theme);

  /* =======================================================
     Nixie-tube readout (Steins;Gate theme)
     ======================================================= */
  const meter = document.querySelector('.divergence');
  if (meter) {
    const READINGS = ['1.048596', '0.571024', '1.130205', '0.337187', '1.048596'];
    const tubes = [...meter.querySelectorAll('.nixie')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let reading = 0;
    let rolling = 0;
    let timer = 0;
    const visible = () => root.dataset.theme === 'steins' && meter.offsetParent !== null && meter.classList.contains('built');

    function show(value) { tubes.forEach((t, i) => { t.textContent = value[i]; }); }
    function roll(value) {
      if (reduced) { show(value); return; }
      clearInterval(rolling);
      const start = performance.now();
      meter.classList.add('is-rolling');
      rolling = setInterval(() => {
        const t = performance.now() - start;
        let done = true;
        tubes.forEach((tube, i) => {
          if (value[i] === '.') return;
          if (t < 380 + i * 140) { tube.textContent = String(Math.floor(Math.random() * 10)); done = false; }
          else tube.textContent = value[i];
        });
        sfx('key');
        if (done) { clearInterval(rolling); meter.classList.remove('is-rolling'); }
      }, 55);
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (visible() && !document.hidden) {
          reading = (reading + 1) % READINGS.length;
          roll(READINGS[reading]);
        }
        schedule();
      }, 14000 + Math.random() * 9000);
    }
    const start = () => { if (visible()) { roll(READINGS[reading]); schedule(); } };
    document.addEventListener('theme-change', e => { if (e.detail.theme === 'steins') setTimeout(start, 120); });
    document.addEventListener('section-built', e => { if (e.detail && e.detail.contains && e.detail.contains(meter)) setTimeout(start, 200); });
    if (visible()) start();
  }

  /* =======================================================
     Sound button
     ======================================================= */
  const soundBtns = [...document.querySelectorAll('[data-action="sound"]')];
  const syncSound = () => soundBtns.forEach(b => {
    const on = !!(window.SFX && window.SFX.enabled);
    const waiting = !!(window.SFX && window.SFX.waiting);
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('is-waiting', waiting);
    b.title = waiting ? 'Sound is on: click anywhere to start it' : on ? 'Sound on (click to mute)' : 'Sound off (click to turn on)';
  });
  syncSound();
  document.addEventListener('sound-change', syncSound);

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'sound' && window.SFX) {
      // If this very click is the one that started audio, keep sound on (play the chime) instead of muting
      if (window.SFX.justStarted) window.SFX.set(true);
      else window.SFX.toggle();
    }
    if (action === 'terminal') term.open();
  });

  /* =======================================================
     Terminal
     ======================================================= */
  const term = (() => {
    const el = document.createElement('div');
    el.className = 'term';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Terminal');
    el.innerHTML = `
      <div class="term-window">
        <div class="term-bar">
          <span class="term-dots"><i></i><i></i><i></i></span>
          <span class="term-title">guest@portfolio: ~</span>
          <button type="button" class="term-close" aria-label="Close terminal">esc</button>
        </div>
        <div class="term-out" aria-live="polite" data-lenis-prevent></div>
        <form class="term-line" autocomplete="off">
          <label class="term-prompt" for="term-input">guest@portfolio:~$</label>
          <input id="term-input" class="term-input" spellcheck="false" autocapitalize="off" autocomplete="off">
        </form>
      </div>`;
    document.body.appendChild(el);

    const out = el.querySelector('.term-out');
    const input = el.querySelector('.term-input');
    const form = el.querySelector('.term-line');
    const history = [];
    let hIndex = 0;
    let greeted = false;
    let lastFocus = null;

    /* --- output helpers --- */
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function print(html, cls = '') {
      const line = document.createElement('div');
      line.className = `term-row ${cls}`;
      line.innerHTML = html;
      out.appendChild(line);
      out.scrollTop = out.scrollHeight;
    }
    const text = (s, cls) => print(esc(s), cls);
    const dim = s => text(s, 'dim');
    const gap = () => print('&nbsp;');

    /* --- content comes from the page itself, so it updates when you edit your info --- */
    let homeDoc = null;
    async function home() {
      if (document.querySelector('.hero-title')) return document;
      if (homeDoc) return homeDoc;
      if (location.protocol === 'file:') return null;
      try {
        const res = await fetch('index.html');
        homeDoc = new DOMParser().parseFromString(await res.text(), 'text/html');
        return homeDoc;
      } catch (e) {
        return null;
      }
    }
    const read = (doc, sel) => (doc.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
    const readAll = (doc, sel) => [...doc.querySelectorAll(sel)].map(n => n.textContent.replace(/\s+/g, ' ').trim());
    const projects = () => window.PROJECTS || [];
    const go = url => { close(); setTimeout(() => { location.href = url; }, 150); };

    /* --- commands --- */
    const COMMANDS = {
      help: {
        about: 'list commands',
        run() {
          const rows = Object.entries(COMMANDS)
            .filter(([, c]) => !c.hidden)
            .map(([name, c]) => `<span class="k">${name.padEnd(12)}</span>${esc(c.about)}`);
          rows.forEach(r => print(r));
          dim('tip: tab completes, ↑/↓ browse history, esc closes');
        },
      },
      whoami: {
        about: 'who built this',
        async run() {
          const doc = await home();
          if (!doc) return dim('open the home page to read this');
          print(`<span class="hl">${esc(read(doc, '.hero-title'))}</span>`);
          text(read(doc, '.hero-role'));
        },
      },
      about: {
        about: 'a little about me',
        async run() {
          const doc = await home();
          if (!doc) return dim('open the home page to read this');
          text(read(doc, '.hero-intro'));
          readAll(doc, '.about-text p').forEach(p => { gap(); text(p); });
        },
      },
      skills: {
        about: 'skills & tools',
        async run() {
          const doc = await home();
          if (!doc) return dim('open the home page to read this');
          print(readAll(doc, '.tags li').map(s => `<span class="chip">${esc(s)}</span>`).join(' '));
        },
      },
      projects: {
        about: 'list my projects',
        run() {
          projects().forEach((p, i) => print(`<span class="k">[${i + 1}]</span> <span class="hl">${esc(p.title)}</span> <span class="dim">— ${esc(p.category)} · ${esc(p.year)}</span>`));
          dim('type "open 1" to read a case study');
        },
      },
      open: {
        about: 'open a case study, e.g. open 2',
        run(arg) {
          const list = projects();
          const n = parseInt(arg, 10);
          const p = list[n - 1] || list.find(x => x.id === arg || x.title.toLowerCase() === String(arg).toLowerCase());
          if (!p) return text(`usage: open <1-${list.length}>`, 'err');
          text(`opening ${p.title}…`, 'ok');
          go(`project.html?p=${encodeURIComponent(p.id)}`);
        },
      },
      contact: {
        about: 'email and social profiles',
        async run() {
          const doc = await home();
          if (!doc) return dim('open the home page to read this');
          doc.querySelectorAll('#contact a').forEach(link => {
            const external = link.target === '_blank' ? ' target="_blank" rel="noopener"' : '';
            // logo-only buttons have no text, so fall back to their label
            const label = link.textContent.trim() || link.getAttribute('aria-label') || link.getAttribute('href');
            print(`<a href="${esc(link.getAttribute('href'))}"${external}>${esc(label)}</a>`);
          });
        },
      },
      theme: {
        get about() { return `theme ${THEMES.join(' | ')}`; },
        run(arg) {
          if (HIDDEN_THEMES.includes(arg)) return text(`the ${arg} theme is switched off for now`, 'err');
          const t = setTheme(THEMES.includes(arg) ? arg : nextTheme(), true);
          text(`theme: ${THEME_NAMES[t]} · its music plays while sound is on`, 'ok');
        },
      },
      sound: {
        about: 'sound on | off',
        run(arg) {
          if (!window.SFX) return text('sound not available', 'err');
          const on = arg === 'on' ? true : arg === 'off' ? false : !window.SFX.enabled;
          window.SFX.set(on);
          text(`sound: ${on ? 'on' : 'off'}`, 'ok');
        },
      },
      bots: {
        about: 'meet the build crew',
        run() {
          const crew = window.Crew ? window.Crew.list() : [];
          crew.forEach(b => print(`<span class="dotc" style="--c:${b.color}"></span> ${esc(b.name)}`));
          dim('try "ping" to say hi');
        },
      },
      ping: {
        about: 'wave at the bots',
        run() {
          if (window.Crew && window.Crew.wave('pong! 👋')) text('pong — check the page', 'ok');
          else dim('the crew is off duty right now');
        },
      },
      glitch: {
        about: 'break things (a little)',
        run() {
          text('Ṯ̷H̴I̶S̸ ̵I̶S̵ ̴F̷I̵N̸E̴', 'glitchy');
          if (window.FX) for (let i = 0; i < 3; i++) setTimeout(() => window.FX.burst(), i * 220);
        },
      },
      ls: {
        about: 'list sections',
        run() {
          const secs = [...document.querySelectorAll('[data-section]')].map(s => s.dataset.section.toLowerCase());
          print(secs.map(s => `<span class="k">${esc(s)}/</span>`).join('  '));
          dim('type "cd <section>" to jump there');
        },
      },
      cd: {
        about: 'jump to a section, e.g. cd work',
        run(arg) {
          const scrollTo = t => (window.lenis ? window.lenis.scrollTo(t, { duration: 1.4 }) : (t === 0 ? window.scrollTo({ top: 0, behavior: 'smooth' }) : t.scrollIntoView({ behavior: 'smooth' })));
          if (!arg || arg === '~' || arg === '/') { close(); scrollTo(0); return; }
          const target = [...document.querySelectorAll('[data-section]')].find(s => s.dataset.section.toLowerCase() === arg.toLowerCase());
          if (!target) return text(`cd: no such section: ${arg}`, 'err');
          close();
          setTimeout(() => scrollTo(target), 220);
        },
      },
      home: { about: 'go to the home page', run() { go('index.html'); } },
      clear: { about: 'clear the screen', run() { out.innerHTML = ''; } },
      exit: { about: 'close the terminal', run() { close(); } },
      date: { hidden: true, about: '', run() { text(new Date().toString()); } },
      echo: { hidden: true, about: '', run(arg, raw) { text(raw.replace(/^echo\s*/, '')); } },
      sudo: { hidden: true, about: '', run() { text('nice try. this incident will be reported to the bots.', 'err'); if (window.Crew) window.Crew.wave('🚨 sudo detected'); } },
      hello: { hidden: true, about: '', run() { text('hey there 👋 type "help" to look around'); } },
      hi: { hidden: true, about: '', run() { COMMANDS.hello.run(); } },
      rm: { hidden: true, about: '', run() { text('rm: permission denied. the bots worked hard on this.', 'err'); } },
    };

    async function exec(raw) {
      const line = raw.trim();
      print(`<span class="term-prompt">guest@portfolio:~$</span> ${esc(line)}`, 'cmd');
      if (!line) return;
      history.push(line);
      hIndex = history.length;
      const [name, ...rest] = line.split(/\s+/);
      const cmd = COMMANDS[name.toLowerCase()];
      if (!cmd) return text(`command not found: ${name} — try "help"`, 'err');
      track(`term/${name.toLowerCase()}`);
      await cmd.run(rest.join(' '), line);
    }

    function greet() {
      print('<pre class="term-banner">┌─────────────────────────────────┐\n│   p o r t f o l i o   v1.0      │\n│   built live by 5 bots          │\n└─────────────────────────────────┘</pre>');
      text('Welcome. Type "help" to see what you can do.');
      gap();
    }

    function open() {
      if (!el.hidden) return input.focus();
      lastFocus = document.activeElement;
      el.hidden = false;
      requestAnimationFrame(() => el.classList.add('show'));
      document.dispatchEvent(new CustomEvent('terminal', { detail: true }));
      if (window.lenis) window.lenis.stop();
      if (!greeted) { greet(); greeted = true; }
      sfx('blip');
      track('term/open');
      input.focus();
      setTimeout(() => input.focus(), 30);
    }

    function close() {
      if (el.hidden) return;
      el.classList.remove('show');
      document.dispatchEvent(new CustomEvent('terminal', { detail: false }));
      if (window.lenis) window.lenis.start();
      sfx('blip');
      setTimeout(() => { el.hidden = true; }, 200);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = input.value;
      input.value = '';
      exec(v);
    });

    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { e.preventDefault(); hIndex = Math.max(0, hIndex - 1); input.value = history[hIndex] || ''; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); hIndex = Math.min(history.length, hIndex + 1); input.value = history[hIndex] || ''; }
      else if (e.key === 'Tab') {
        e.preventDefault();
        const v = input.value.trim().toLowerCase();
        const matches = Object.keys(COMMANDS).filter(c => !COMMANDS[c].hidden && c.startsWith(v));
        if (matches.length === 1) input.value = matches[0] + ' ';
        else if (matches.length > 1) dim(matches.join('  '));
      } else if (e.key.length === 1) sfx('key');
    });

    el.querySelector('.term-close').addEventListener('click', close);
    el.addEventListener('mousedown', e => { if (e.target === el) close(); });
    el.querySelector('.term-window').addEventListener('click', e => {
      if (!e.target.closest('a, button') && !getSelection().toString()) input.focus();
    });

    addEventListener('keydown', e => {
      if (e.key === 'Escape' && !el.hidden) { e.preventDefault(); close(); return; }
      const typing = e.target.closest && e.target.closest('input, textarea, [contenteditable="true"]');
      if (!typing && (e.key === '~' || e.key === '`') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (el.hidden) open(); else close();
      }
    });

    return { open, close };
  })();
})();
