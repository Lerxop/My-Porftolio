/* =========================================================
   Projects — the one place to edit your work
   ---------------------------------------------------------
   Everything about your projects lives in PROJECTS below.
   It is used for:
     - the cards in the "Selected work" section (index.html)
     - the case-study page for each project (project.html?p=<id>)
     - the `projects` / `open` commands in the terminal

   Images are optional: put files in assets/projects/ and set
   e.g. cover: 'assets/projects/my-app.jpg'. Leave '' to show
   the placeholder box.
   ========================================================= */
window.PROJECTS = [
  {
    id: 'project-01',
    title: 'Project One',
    category: 'Category',
    year: '20XX',
    summary: 'One or two lines about the project, your role and the outcome.',
    cover: '',
    role: 'Your role',
    timeline: 'X weeks',
    team: 'Solo / team of X',
    tools: ['Tool', 'Tool', 'Tool'],
    links: [
      { label: 'Live site', url: '#' },
      { label: 'Source code', url: '#' },
    ],
    challenge: 'Describe the problem. Who had it, why it mattered, and what made it hard. One or two short paragraphs is plenty.',
    process: [
      { title: 'Research', text: 'What you looked into first and what you found out.' },
      { title: 'Design', text: 'The key decisions you made and why.' },
      { title: 'Build', text: 'How you built it, and anything clever along the way.' },
    ],
    gallery: ['', ''],
    results: [
      { value: '00%', label: 'Metric that improved' },
      { value: '00k', label: 'Users / downloads / views' },
      { value: '0.0', label: 'Rating, score or award' },
    ],
    learned: 'What you learned, or what you would do differently next time.',
  },
  {
    id: 'project-02',
    title: 'Project Two',
    category: 'Category',
    year: '20XX',
    summary: 'One or two lines about the project, your role and the outcome.',
    cover: '',
    role: 'Your role',
    timeline: 'X weeks',
    team: 'Solo / team of X',
    tools: ['Tool', 'Tool', 'Tool'],
    links: [{ label: 'Live site', url: '#' }],
    challenge: 'Describe the problem. Who had it, why it mattered, and what made it hard.',
    process: [
      { title: 'Research', text: 'What you looked into first and what you found out.' },
      { title: 'Design', text: 'The key decisions you made and why.' },
      { title: 'Build', text: 'How you built it, and anything clever along the way.' },
    ],
    gallery: ['', ''],
    results: [
      { value: '00%', label: 'Metric that improved' },
      { value: '00k', label: 'Users / downloads / views' },
      { value: '0.0', label: 'Rating, score or award' },
    ],
    learned: 'What you learned, or what you would do differently next time.',
  },
  {
    id: 'project-03',
    title: 'Project Three',
    category: 'Category',
    year: '20XX',
    summary: 'One or two lines about the project, your role and the outcome.',
    cover: '',
    role: 'Your role',
    timeline: 'X weeks',
    team: 'Solo / team of X',
    tools: ['Tool', 'Tool', 'Tool'],
    links: [{ label: 'Live site', url: '#' }],
    challenge: 'Describe the problem. Who had it, why it mattered, and what made it hard.',
    process: [
      { title: 'Research', text: 'What you looked into first and what you found out.' },
      { title: 'Design', text: 'The key decisions you made and why.' },
      { title: 'Build', text: 'How you built it, and anything clever along the way.' },
    ],
    gallery: ['', ''],
    results: [
      { value: '00%', label: 'Metric that improved' },
      { value: '00k', label: 'Users / downloads / views' },
      { value: '0.0', label: 'Rating, score or award' },
    ],
    learned: 'What you learned, or what you would do differently next time.',
  },
  {
    id: 'project-04',
    title: 'Project Four',
    category: 'Category',
    year: '20XX',
    summary: 'One or two lines about the project, your role and the outcome.',
    cover: '',
    role: 'Your role',
    timeline: 'X weeks',
    team: 'Solo / team of X',
    tools: ['Tool', 'Tool', 'Tool'],
    links: [{ label: 'Live site', url: '#' }],
    challenge: 'Describe the problem. Who had it, why it mattered, and what made it hard.',
    process: [
      { title: 'Research', text: 'What you looked into first and what you found out.' },
      { title: 'Design', text: 'The key decisions you made and why.' },
      { title: 'Build', text: 'How you built it, and anything clever along the way.' },
    ],
    gallery: ['', ''],
    results: [
      { value: '00%', label: 'Metric that improved' },
      { value: '00k', label: 'Users / downloads / views' },
      { value: '0.0', label: 'Rating, score or award' },
    ],
    learned: 'What you learned, or what you would do differently next time.',
  },
];

/* ---------- Rendering (no need to edit below) ---------- */
(() => {
  'use strict';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const projects = window.PROJECTS;
  const urlFor = p => `project.html?p=${encodeURIComponent(p.id)}`;

  const media = (src, label, cls, name) => src
    ? `<div class="${cls}" data-build="draw" data-name="${name}"><img src="${esc(src)}" alt="" loading="lazy"></div>`
    : `<div class="${cls} ph" data-build="draw" data-name="${name}"><span class="ph-label">${label}</span></div>`;

  /* --- Home page cards --- */
  const grid = document.getElementById('work-grid');
  if (grid) {
    grid.innerHTML = projects.map((p, i) => `
      <article class="card project${i % 4 === 0 || i % 4 === 3 ? ' wide' : ''}" data-section="${esc(p.title)}" data-build="draw" data-name="${esc(p.id)}">
        ${media(p.cover, 'cover image', 'project-media', 'cover')}
        <div class="project-body">
          <span class="project-meta" data-build="type">${esc(p.category)} · ${esc(p.year)}</span>
          <h3 data-build="type"><a class="stretched" href="${urlFor(p)}" data-track="project/${esc(p.id)}">${esc(p.title)}</a></h3>
          <p data-build="type">${esc(p.summary)}</p>
          <span class="project-cta" aria-hidden="true">View case study →</span>
        </div>
      </article>`).join('');
  }

  /* --- Case-study page --- */
  const hero = document.getElementById('case-hero');
  const main = document.getElementById('case-study');
  if (!hero || !main) return;

  const id = new URLSearchParams(location.search).get('p');
  const index = Math.max(0, projects.findIndex(p => p.id === id));
  const p = projects[index];
  const next = projects[(index + 1) % projects.length];
  document.title = `${p.title} — Case study`;

  hero.innerHTML = `
    <div class="wrap case-hero">
      <a class="back" href="index.html#work" data-build="type">← All work</a>
      <span class="eyebrow" data-build="type">${esc(p.category)} · ${esc(p.year)}</span>
      <h1 class="case-title" data-build="type" data-kern>${esc(p.title)}</h1>
      <p class="case-summary" data-build="type">${esc(p.summary)}</p>
      <dl class="case-meta" data-build="draw" data-name="meta">
        <div><dt data-build="type">Role</dt><dd data-build="type">${esc(p.role)}</dd></div>
        <div><dt data-build="type">Timeline</dt><dd data-build="type">${esc(p.timeline)}</dd></div>
        <div><dt data-build="type">Team</dt><dd data-build="type">${esc(p.team)}</dd></div>
        <div><dt data-build="type">Tools</dt><dd data-build="type">${esc(p.tools.join(', '))}</dd></div>
      </dl>
      <div class="case-links">
        ${p.links.map((l, i) => `<a class="btn${i ? ' btn-ghost' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener" data-build="draw type" data-name="link" data-track="link/${esc(p.id)}/${esc(l.label)}">${esc(l.label)} ↗</a>`).join('')}
      </div>
    </div>
    <div class="wrap">
      ${media(p.cover, 'cover image · 16:9', 'case-cover', 'cover')}
    </div>`;

  main.innerHTML = `
    <section class="section" data-section="Challenge">
      <div class="wrap case-grid">
        <div>
          <span class="eyebrow" data-build="type"><b>01</b> The challenge</span>
          <h2 class="case-h2" data-build="type">What needed solving.</h2>
        </div>
        <p class="case-text" data-build="type">${esc(p.challenge)}</p>
      </div>
    </section>

    <section class="section" data-section="Process">
      <div class="wrap">
        <span class="eyebrow" data-build="type"><b>02</b> Process</span>
        <h2 class="case-h2" data-build="type">How it came together.</h2>
        <ol class="steps">
          ${p.process.map((s, i) => `
            <li class="card step" data-build="draw" data-name="step-0${i + 1}">
              <span class="step-num" data-build="type">0${i + 1}</span>
              <h3 data-build="type">${esc(s.title)}</h3>
              <p data-build="type">${esc(s.text)}</p>
            </li>`).join('')}
        </ol>
        <div class="gallery">
          ${p.gallery.map((src, i) => media(src, `image 0${i + 1}`, 'gallery-item', `image-0${i + 1}`)).join('')}
        </div>
      </div>
    </section>

    <section class="section" data-section="Results">
      <div class="wrap">
        <span class="eyebrow" data-build="type"><b>03</b> Results</span>
        <h2 class="case-h2" data-build="type">What changed.</h2>
        <div class="stats case-stats">
          ${p.results.map((r, i) => `
            <div class="stat" data-build="draw" data-name="result-0${i + 1}">
              <strong data-build="count">${esc(r.value)}</strong>
              <span data-build="type">${esc(r.label)}</span>
            </div>`).join('')}
        </div>
        <p class="case-text learned" data-build="type">${esc(p.learned)}</p>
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
        <span data-build="type">© 2026 Your Name</span>
        <a href="index.html#contact" data-build="type">Get in touch →</a>
      </footer>
    </div>`;
})();
