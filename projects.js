/* Project content shared by the work board, case studies, and terminal. */
window.PROJECTS = [
  {
    id: 'thirty-challenge',
    icon: "<path d='M2 4h4v4h3M2 12h4V8M2 14h4v4h3M2 22h4v-4M9 8h2v5h2M9 18h2v-5'/><path d='M15 8h6v3a3 3 0 0 1-6 0z'/><path d='M18 14v3M16 19h4'/>",   // line icon, 24×24, drawn with currentColor
    title: 'Thirty Challenge',
    category: 'Desktop & web app',
    year: '2026',
    summary: 'An Arabic tournament controller for live quiz nights, with a 16-team knockout bracket, scoring inside the bracket, and a separate audience display.',
    cover: { file: 'thirty-audience.webp', alt: 'Thirty Challenge’s Arabic audience display showing a live match score between two teams' },
    tools: ['React', 'TypeScript', 'Electron', 'SQLite'],
    challenge: 'Give a quiz host one place to set the draw, record scores, and run a separate audience display, all working offline.',
    process: [
      { title: 'The knockout bracket', text: 'Sixteen teams play through the round of 16, quarterfinals, semifinals, and final. The host opens any ready match straight from the bracket, and approving a result moves the winner into the next slot.' },
      { title: 'Scoring inside the bracket', text: 'Clicking a match card opens its editor on the same page: +1, +2, or −1 for quick changes, an exact total with a recorded reason for corrections, team renames, and a final confirmation.' },
      { title: 'Audience display', text: 'A separate window shows the teams and the live score at a size made for viewing across a room. A score change in the host editor appears there straight away.' },
    ],
    gallery: [
      { file: 'thirty-bracket.webp', alt: 'The Arabic knockout bracket from the round of 16 to the final', caption: 'Knockout bracket' },
      { file: 'thirty-editor.webp', alt: 'The match editor with +1, +2 and −1 score buttons for both teams', caption: 'Match editor' },
      { file: 'thirty-teams.webp', alt: 'The tournament setup screen with sixteen Arabic team names', caption: 'Team setup' },
      { file: 'thirty-champion.webp', alt: 'The champion display after a completed test tournament', caption: 'Champion display' },
    ],
    outcome: 'An offline Electron app for Windows and a browser version, both built on a shared React and TypeScript tournament engine. Progress saves locally with SQLite backups, and testing covered all 15 matches through the final, plus an offline run of live score sync and backup restore.',
  },
  {
    id: 'nobi',
    icon: "<path d='M5 15a7 7 0 1 1 14 0v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z'/><circle cx='9.5' cy='13.5' r='1.1'/><circle cx='14.5' cy='13.5' r='1.1'/><path d='M12 4.6V2.4M17.6 6.2l1.5-1.5M6.4 6.2 4.9 4.7'/>",   // line icon, 24×24, drawn with currentColor
    title: 'Nobi',
    category: 'Windows desktop app',
    year: '2026',
    summary: 'An AI desktop companion with animated characters, chat, and an interactive mind map for saved memories.',
    cover: { file: 'nobi-mind-map.webp', alt: 'Nobi’s Mind Map showing connected memories and a detail panel' },
    tools: ['Electron', 'JavaScript', 'Windows'],
    challenge: 'Give an AI assistant a presence on the Windows desktop and make its saved context visible in the app.',
    process: [
      { title: 'Desktop companion', text: 'Built the Windows companion experience around characters such as Wisp, Orbito, and Mallow, with an in-app character picker.' },
      { title: 'Chat and memory', text: 'Connected chat to a memory view where users can explore saved context and its relationships in a mind map.' },
      { title: 'In-app walkthrough', text: 'Used a separate demo profile to capture the companion, chat, and memory views for a walkthrough of the prototype.' },
    ],
    gallery: [
      { file: 'nobi-companion.webp', alt: 'Nobi’s companion settings with Wisp selected', caption: 'Companion settings' },
      { file: 'nobi-chat.webp', alt: 'Nobi chat showing a sample request to remember a project', caption: 'Chat with sample data' },
    ],
    outcome: 'A Windows prototype with an animated desktop companion, a chat workspace, and a visual way to browse saved context. The screenshots show the app running with sample data.',
  },
  {
    id: 'tamweeh',
    icon: "<path d='M2.5 9c3-2 6-1.6 9.5 0 3.5-1.6 6.5-2 9.5 0-.3 4.6-2.8 7-5.5 7-2 0-3-1.5-4-3-1 1.5-2 3-4 3-2.7 0-5.2-2.4-5.5-7z'/><circle cx='7.6' cy='11.4' r='1.4'/><circle cx='16.4' cy='11.4' r='1.4'/><path d='M12 18.5v3'/>",   // line icon, 24×24, drawn with currentColor
    title: 'Tamweeh',
    category: 'Multiplayer web game',
    year: '2026',
    summary: 'An Arabic party quiz where friends write decoy answers, vote for the real one, and earn points when others pick their bluff.',
    cover: { file: 'tamweeh-home.webp', alt: 'Tamweeh’s Arabic home page with a preview of the multiplayer quiz' },
    tools: ['JavaScript', 'Node.js', 'HTML & CSS'],
    link: { label: 'Play Tamweeh', url: 'https://tamweeh-play.lerxop.chatgpt.site/' },
    challenge: 'Make it easy for an Arabic-speaking group to start a game together, whether players join from their phones or share a screen.',
    process: [
      { title: 'Room and round flow', text: 'Players join by room code, link, or QR code. A round moves from writing decoy answers to voting and scoring.' },
      { title: 'Arabic game interface', text: 'Built right-to-left interfaces for joining, category selection, play, and scoring, with illustrated covers for question categories.' },
      { title: 'Team play', text: 'Added Al Maydan, a hosted quiz board where two teams select categories and answer aloud at different difficulty levels.' },
    ],
    gallery: [
      { file: 'tamweeh-board.webp', alt: 'The Arabic Al Maydan setup screen for a two-team quiz', caption: 'Al Maydan team setup' },
    ],
    outcome: 'A playable browser game with multiplayer bluffing rounds and a separate quiz-board mode for groups sharing a screen.',
  },
  {
    id: 'space-echoes',
    icon: "<circle cx='10' cy='14' r='4.6'/><path d='M3.4 17.6c2.2-1.7 8.6-5.8 12.6-6.9 2.4-.6 3.1-.1 2.6.9'/><path d='M15 4.6a5 5 0 0 1 4.4 4.4M15.4 1.8a8 8 0 0 1 6.8 6.8'/>",   // line icon, 24×24, drawn with currentColor
    title: 'Space Echoes',
    category: 'NASA Space Apps Challenge',
    year: '2026',
    summary: 'An educational website that introduces school students to Apollo 15, Opportunity, and NEAR Shoemaker through stories and interactive activities.',
    cover: {
      file: 'space-echoes-apollo.webp',
      alt: 'The Apollo 15 Lunar Roving Vehicle on the Moon',
      credit: { label: 'Apollo 15 archival photograph · NASA', url: 'https://www.nasa.gov/specials/apollo50th/missions.html' },
    },
    team: '2BY4',
    challenge: 'Help school students discover what happened to equipment left on the Moon, Mars, and asteroid Eros, and why those missions still matter.',
    process: [
      { title: 'Mission stories', text: 'Organized the experience around Apollo 15’s lunar equipment, the Opportunity Mars rover, and NEAR Shoemaker’s visit to Eros.' },
      { title: 'Explore the destinations', text: 'Used a space map to connect the three destinations and a guided tour to give students a clear starting point.' },
      { title: 'Learn through activities', text: 'Included short games and a discovery collection that let students explore each mission beyond the main story.' },
    ],
    outcome: 'A team website prototype for the NASA Space Apps Challenge that brings three mission stories, a space map, and learning activities into one student-facing experience.',
  },
  {
    id: 'pick',
    icon: "<path d='M5 8h14l-1.2 12.5H6.2z'/><path d='M9 8V6.5a3 3 0 0 1 6 0V8'/><path d='m9.4 14.3 2 2 3.6-3.6'/>",   // line icon, 24×24, drawn with currentColor
    title: 'PICK Preview',
    category: 'Flutter ordering concept',
    year: '2026',
    summary: 'A bilingual ordering prototype with a menu, product customization, branch selection, pickup and delivery, and saved receipts.',
    cover: { file: 'pick-cover.webp', alt: 'PICK Preview showing its English menu, product options, and Arabic pickup confirmation' },
    tools: ['Flutter', 'Dart', 'Android'],
    challenge: 'Explore a complete food-ordering journey in English and Arabic, from finding a product to reviewing the order and retrieving a receipt.',
    process: [
      { title: 'Menu and options', text: 'Built the catalog, product modifiers, and bag around a bundled reference menu.' },
      { title: 'Pickup and delivery', text: 'Added branch and address selection, separate pickup and delivery flows, and both English and Arabic layouts.' },
      { title: 'Confirmation and receipts', text: 'Included demo checkout outcomes, order history, saved receipts, and a pickup QR view.' },
    ],
    gallery: [
      { file: 'pick-bag.webp', alt: 'PICK Preview’s English bag with an item and order totals', caption: 'English bag', portrait: true },
      { file: 'pick-pickup.webp', alt: 'PICK Preview’s Arabic pickup confirmation screen', caption: 'Arabic pickup confirmation', portrait: true },
    ],
    outcome: 'A working ordering concept demonstrated on an Android emulator. Checkout, payments, and order fulfillment are simulated.',
  },
];

(() => {
  'use strict';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const projects = window.PROJECTS;
  const urlFor = p => `project.html?p=${encodeURIComponent(p.id)}`;
  const image = (item, loading = 'lazy') => `<img src="assets/projects/${esc(item.file)}" alt="${esc(item.alt)}" loading="${loading}" decoding="async">`;

  /* ---------- Work: a circuit board ----------
     Each project is a chip (pins, pin-1 dot, designator, icon, name,
     description) wired to a central core by PCB traces that carry
     signal pulses. Hovering or focusing a chip lights its traces.
     On narrow screens the chips stack and hang off a bus line. */
  const board = document.getElementById('work-board');
  if (board) {
    const rows = Math.ceil(projects.length / 2);
    board.style.setProperty('--rows', rows);
    board.innerHTML = `
      <svg class="pcb-traces" aria-hidden="true"></svg>
      <span class="pcb-silk" aria-hidden="true">MALIK-AD · WORK BOARD · REV ${esc(projects[0]?.year || '')}</span>
      <div class="pcb-core" aria-hidden="true">
        <span class="pcb-core-ref">U0</span>
        <b>MA</b>
        <span class="pcb-core-sub">${projects.length} modules</span>
      </div>
      ${projects.map((p, i) => `
      <article class="chip" data-chip="${i}" data-section="${esc(p.title)}" data-build="draw" data-name="${esc(p.id)}" style="--row:${Math.floor(i / 2) + 1};--col:${i % 2 ? 3 : 1}">
        <span class="chip-notch" aria-hidden="true"></span>
        <div class="chip-top">
          <span class="chip-ref" aria-hidden="true">U${i + 1}</span>
          <span class="chip-meta" data-build="type">${esc(p.category)} · ${esc(p.year)}</span>
        </div>
        <div class="chip-head">
          <span class="chip-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${p.icon || ''}</svg></span>
          <h3 data-build="type"><a class="stretched" href="${urlFor(p)}" data-track="project/${esc(p.id)}">${esc(p.title)}</a></h3>
        </div>
        <p data-build="type">${esc(p.summary)}</p>
        <span class="chip-cta" aria-hidden="true">Case study →</span>
      </article>`).join('')}`;

    const svg = board.querySelector('.pcb-traces');
    const core = board.querySelector('.pcb-core');
    const chips = [...board.querySelectorAll('.chip')];
    const NS = 'http://www.w3.org/2000/svg';

    // route two traces from every chip to the core (or down a bus line when stacked)
    function route() {
      const b = board.getBoundingClientRect();
      if (!b.width) return;
      const rel = r => ({ l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, b: r.bottom - b.top, cy: (r.top + r.bottom) / 2 - b.top });
      const C = rel(core.getBoundingClientRect());
      svg.setAttribute('viewBox', `0 0 ${b.width.toFixed(0)} ${b.height.toFixed(0)}`);
      const sides = { left: [], right: [], below: [] };
      const R = chips.map(ch => rel(ch.getBoundingClientRect()));
      R.forEach((r, i) => (r.r <= C.l ? sides.left : r.l >= C.r ? sides.right : sides.below).push(i));
      let out = '';
      const vias = [];
      const add = (d, i, k) => {
        const on = installed(i) ? ' on' : '';
        out += `<path class="trace${on}" data-for="${i}" d="${d}" pathLength="1"/>`;
        out += `<path class="pulse${on}" data-for="${i}" d="${d}" pathLength="100" style="animation-duration:${(2.6 + ((i * 7 + k * 3) % 5) * 0.45).toFixed(2)}s;animation-delay:-${((i * 1.3 + k * 0.7) % 3).toFixed(2)}s"/>`;
      };
      // Real-board routing: every trace leaves from a pin on its chip and lands on a
      // pin of the core (pin pitch matches the CSS pin strips), pins are handed out
      // top to bottom so traces never cross, and corners are 45° chamfers.
      const CORE_PITCH = 11, CORE_TOP = 16, CHIP_PITCH = 12, CHIP_TOP = 18, PIN = 4;
      const corePins = [];
      for (let y = C.t + CORE_TOP + PIN / 2; y <= C.b - CORE_TOP - PIN / 2 + 0.5; y += CORE_PITCH) corePins.push(y);
      const chipPin = (r, target) => {
        const k = Math.round((target - r.t - CHIP_TOP - PIN / 2) / CHIP_PITCH);
        const max = Math.floor((r.b - r.t - 2 * CHIP_TOP - PIN) / CHIP_PITCH);
        return r.t + CHIP_TOP + PIN / 2 + Math.max(0, Math.min(max, k)) * CHIP_PITCH;
      };
      for (const side of ['left', 'right']) {
        const list = sides[side].slice().sort((a, b) => R[a].cy - R[b].cy);
        const dir = side === 'left' ? 1 : -1;
        const total = list.length * 2;
        // spread this side's traces evenly over the core's pins, in order
        const pinFor = j => corePins[Math.min(corePins.length - 1, Math.round(((j + 0.5) / total) * corePins.length - 0.5))];
        list.forEach((i, n) => {
          const r = R[i];
          [-1, 1].forEach((lane, k) => {
            const sx = side === 'left' ? r.r + 8 : r.l - 8;
            const sy = chipPin(r, r.cy + lane * 18);
            const py = pinFor(n * 2 + k);
            const ex = side === 'left' ? C.l - 8 : C.r + 8;
            const dy = py - sy;
            // going down, the upper trace turns nearer the core; going up, the lower one does
            const gap = Math.abs(ex - sx);
            const towardCore = dy > 0 ? (lane < 0 ? 1 : -1) : (lane < 0 ? -1 : 1);
            const xm = sx + dir * (gap * 0.5 + towardCore * Math.min(9, gap * 0.1));
            if (Math.abs(dy) < 2) {
              add(`M${sx.toFixed(1)} ${sy.toFixed(1)}H${ex.toFixed(1)}`, i, k);
            } else {
              const sgn = Math.sign(dy);
              const c = Math.min(12, Math.abs(dy) / 2, Math.abs(xm - sx) - 2, Math.abs(ex - xm) - 2);
              add(`M${sx.toFixed(1)} ${sy.toFixed(1)}H${(xm - dir * c).toFixed(1)}L${xm.toFixed(1)} ${(sy + sgn * c).toFixed(1)}V${(py - sgn * c).toFixed(1)}L${(xm + dir * c).toFixed(1)} ${py.toFixed(1)}H${ex.toFixed(1)}`, i, k);
              if (Math.abs(dy) > 40) vias.push([xm, (sy + py) / 2, i]);
            }
          });
        });
      }
      // stacked: a bus runs down the left edge from the core to each chip
      sides.below.forEach((i, n) => {
        const r = R[i];
        [-1, 1].forEach((lane, k) => {
          const bx = 14 + k * 9;
          const sy = r.cy + lane * 14;
          const top = C.b + 14 + k * 9;
          const cx = C.l + 22 + k * 9;
          add(`M${cx.toFixed(1)} ${C.b.toFixed(1)}V${top.toFixed(1)}H${bx.toFixed(1)}V${sy.toFixed(1)}H${(r.l - 8).toFixed(1)}`, i, k);
          if (n === 0) vias.push([bx, top, i]);
          vias.push([bx, sy, i]);
        });
      });
      out += vias.map(([x, y, i]) => `<circle class="via${installed(i) ? ' on' : ''}" data-for="${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`).join('');
      svg.innerHTML = out;
    }

    // light a chip's traces while it is hovered or focused
    const hot = (i, on) => svg.querySelectorAll(`[data-for="${i}"]`).forEach(el => el.classList.toggle('hot', on));
    chips.forEach(ch => {
      const i = ch.dataset.chip;
      ch.addEventListener('pointerenter', () => hot(i, true));
      ch.addEventListener('pointerleave', () => hot(i, false));
      ch.addEventListener('focusin', () => hot(i, true));
      ch.addEventListener('focusout', () => hot(i, false));
    });

    // a chip's traces appear only once the bots have installed it (and the board under it)
    const installed = i => board.classList.contains('built') && chips[i]?.classList.contains('built');
    const connect = () => chips.forEach((ch, i) => {
      if (!installed(i)) return;
      svg.querySelectorAll(`[data-for="${i}"]:not(.on)`).forEach(el => el.classList.add('on'));
    });
    new MutationObserver(connect).observe(board, { attributes: true, attributeFilter: ['class'], subtree: true });

    let raf = 0;
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(route); };
    if ('ResizeObserver' in window) new ResizeObserver(later).observe(board);
    addEventListener('resize', later);
    document.addEventListener('theme-change', later);
    if (document.fonts) document.fonts.ready.then(later);
    later();
  }

  const hero = document.getElementById('case-hero');
  const main = document.getElementById('case-study');
  if (!hero || !main) return;

  const id = new URLSearchParams(location.search).get('p');
  const index = id ? projects.findIndex(p => p.id === id) : 0;
  if (index < 0) {
    location.replace('index.html#work');
    return;
  }
  const p = projects[index];
  const next = projects[(index + 1) % projects.length];
  document.title = `${p.title} — Malik AlDahleh’s portfolio`;
  document.querySelector('meta[name="description"]').content = p.summary;

  hero.innerHTML = `
    <div class="wrap case-hero">
      <a class="back" href="index.html#work" data-build="type">← All work</a>
      <h1 class="case-title" data-build="type" data-kern>${esc(p.title)}</h1>
      <span class="case-kind" data-build="type">${esc(p.category)} · ${esc(p.year)}</span>
      <p class="case-summary" data-build="type">${esc(p.summary)}</p>
      <dl class="case-meta" data-build="draw" data-name="meta">
        ${p.tools ? `<div><dt data-build="type">Tools</dt><dd data-build="type">${esc(p.tools.join(' · '))}</dd></div>` : ''}
        ${p.team ? `<div><dt data-build="type">Team</dt><dd data-build="type">${esc(p.team)}</dd></div>` : ''}
      </dl>
      ${p.link ? `<div class="case-links">
        <a class="btn" href="${esc(p.link.url)}" target="_blank" rel="noopener" data-build="draw type" data-name="link" data-track="link/${esc(p.id)}">${esc(p.link.label)} ↗</a>
      </div>` : ''}
    </div>
    <div class="wrap">
      <figure data-build="draw" data-name="cover">
        <div class="case-cover">${image(p.cover, 'eager')}</div>
        ${p.cover.credit ? `<figcaption class="case-cover-credit" data-build="type"><a href="${esc(p.cover.credit.url)}" target="_blank" rel="noopener">${esc(p.cover.credit.label)}</a></figcaption>` : ''}
      </figure>
    </div>`;

  main.innerHTML = `
    <section class="section" data-section="Goal">
      <div class="wrap case-grid">
        <h2 class="case-h2" data-build="type">Project goal</h2>
        <p class="case-text" data-build="type">${esc(p.challenge)}</p>
      </div>
    </section>

    <section class="section" data-section="Process">
      <div class="wrap">
        <h2 class="case-h2" data-build="type">How it came together</h2>
        <ol class="steps">
          ${p.process.map((s, i) => `
            <li class="card step" data-build="draw" data-name="step-${i + 1}">
              <h3 data-build="type">${esc(s.title)}</h3>
              <p data-build="type">${esc(s.text)}</p>
            </li>`).join('')}
        </ol>
        ${p.gallery?.length ? `<div class="gallery">
          ${p.gallery.map((item, i) => `
            <figure class="gallery-item${item.portrait ? ' portrait' : ''}" data-build="draw" data-name="image-${i + 1}">
              ${image(item)}
              <figcaption data-build="type">${esc(item.caption)}</figcaption>
            </figure>`).join('')}
        </div>` : ''}
      </div>
    </section>

    <section class="section" data-section="Outcome">
      <div class="wrap case-grid">
        <h2 class="case-h2" data-build="type">Outcome</h2>
        <p class="case-text" data-build="type">${esc(p.outcome)}</p>
      </div>
    </section>

    <div data-section="Next">
      <section class="section next-project">
        <div class="wrap">
          <span class="eyebrow" data-build="type">Next project</span>
          <a class="next-link" href="${urlFor(next)}" data-build="type" data-track="next/${esc(next.id)}">${esc(next.title)} →</a>
        </div>
      </section>
      <footer class="footer" data-build="draw" data-name="footer">
        <span data-build="type">© 2026 Malik AlDahleh</span>
        <span data-visitor-count hidden>Visitors <strong></strong></span>
        <a href="index.html#work" data-build="type">All work →</a>
      </footer>
    </div>`;
})();

