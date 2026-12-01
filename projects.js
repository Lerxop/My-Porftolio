/* Project content shared by the work grid, case studies, and terminal. */
window.PROJECTS = [
  {
    id: 'nobi',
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
    title: 'Space Echoes',
    category: 'NASA Space Apps Challenge',
    year: '2026',
    summary: 'An educational website that introduces school students to Apollo 15, Opportunity, and NEAR Shoemaker through stories and interactive activities.',
    cover: {
      file: 'space-echoes-apollo.webp',
      alt: 'The Apollo 15 Lunar Roving Vehicle on the Moon',
      credit: { label: 'Apollo 15 archival photograph · NASA', url: 'https://www.nasa.gov/specials/apollo50th/missions.html' },
    },
    // Public-domain mission photos from the NASA Image and Video Library (images.nasa.gov)
    gallery: [
      { file: 'space-echoes-apollo-salute.webp', alt: 'Apollo 15 astronaut James Irwin salutes beside the U.S. flag, with the Lunar Module Falcon and the Lunar Roving Vehicle behind him', caption: 'Apollo 15 · James Irwin beside the Lunar Module and rover, 1971 (NASA, AS15-88-11866)' },
      { file: 'space-echoes-opportunity.webp', alt: 'Opportunity’s view across Mars from Cape Tribulation, with the rover’s mast and solar panel in the foreground', caption: 'Opportunity · the rover’s view from Cape Tribulation, Mars, 2015 (NASA/JPL-Caltech, PIA19109)' },
      { file: 'space-echoes-eros.webp', alt: 'Whole view of the elongated, cratered asteroid Eros against black space', caption: 'NEAR Shoemaker · first whole-Eros mosaic from orbit, 2000 (NASA/JPL/JHUAPL, PIA02467)' },
    ],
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

  const grid = document.getElementById('work-grid');
  if (grid) {
    grid.innerHTML = projects.map((p, i) => `
      <article class="card project${i % 4 === 0 || i % 4 === 3 ? ' wide' : ''}" data-section="${esc(p.title)}" data-build="draw" data-name="${esc(p.id)}">
        <div class="project-media" data-build="draw" data-name="cover">${image(p.cover)}</div>
        <div class="project-body">
          <span class="project-meta" data-build="type">${esc(p.category)} · ${esc(p.year)}</span>
          <h3 data-build="type"><a class="stretched" href="${urlFor(p)}" data-track="project/${esc(p.id)}">${esc(p.title)}</a></h3>
          <p data-build="type">${esc(p.summary)}</p>
          <span class="project-cta" aria-hidden="true">View case study →</span>
        </div>
      </article>`).join('');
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
      <span class="eyebrow" data-build="type">${esc(p.category)} · ${esc(p.year)}</span>
      <h1 class="case-title" data-build="type" data-kern>${esc(p.title)}</h1>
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

