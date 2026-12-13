# Malik AlDahleh’s portfolio

Extract the ZIP and double-click `Open Portfolio.cmd` on Windows with Node.js installed. You can also run `node server.cjs` from the extracted folder and open `http://127.0.0.1:4188`. Opening `index.html` directly works for an offline preview.

The footer displays the visitor count when the portfolio runs through its included server. A browser cookie prevents repeat visits in the same browser from increasing the count for one year. The server keeps the total in `.visitor-data/count.txt`.

For hosted use, run one instance of `server.cjs` with `HOST` and `PORT` configured for your host. Set `VISITOR_COUNTER_FILE` to a writable path on persistent storage and `VISITOR_COOKIE_SECURE=1` if visitors reach the site over HTTPS.

- `index.html` contains the introduction, education, bio, skills, credentials, and contact links.
- `projects.js` contains case studies for Thirty Challenge, Nobi, Tamweeh, Space Echoes, and PICK Preview. It also draws the homepage's Work section as a circuit board: each project is a chip with its own line icon (`icon` in `projects.js`), name and description, wired to a central "MA" core by traces that carry signal pulses. Hovering or focusing a chip lights its traces, and clicking it opens the case study. On phones the chips stack along a bus line.
- `project.html` displays the selected project. Its address uses a project ID, such as `project.html?p=nobi`.
- `assets/portrait/` contains the homepage portraits: the Dark mode portrait (`malik-dark-portrait.webp`, 1280×1920: AI-upscaled, graded graphite with deeper shadows, local contrast and shading for depth, plus a thin cyan and infrared rim light; the original glitch portrait PNG is kept but unused), the sepia portrait for the NieR-style theme, and the illustrated watercolour portrait for the Steins;Gate-style theme. Their animated glitches respect the system’s reduced-motion preference.
- `assets/projects/` contains the project screenshots used on the case-study pages, and the credited NASA archival photograph for Space Echoes.
- `assets/certificates/` contains the three Fortinet NSE 1–3 Certified in Cybersecurity PDFs, the Hands-On API Workshop attendance certificate, the two digitally enhanced certificate images, plus the original IEEE Volunteering Certificate PDF and its preview. The cards show small WebP copies (`*-800.webp`); "View full size" or "View PDF" opens the original.
- `styles.css` controls the layout and appearance.

The navigation includes a theme switch, an optional sound toggle, and an interactive terminal. Press `~` to open the terminal and type `help` to see its commands. The build animation offers a Skip button and follows the system’s reduced-motion preference.

The theme button opens a list of modes. Steins;Gate is the default; a mode the visitor picks is remembered (`site-mode` in the browser's storage).

- **Dark**: neutral graphite with one infrared signal colour, cyan only for the RGB-split glitch, Familjen Grotesk headings and Atkinson Hyperlegible Next body text, and a colour-corrected, shadowed portrait that the live glitch splits into red and cyan. It keeps effects calm: a few drifting code lines, a faint letter layer and no page-wide glitch bursts.
- **NieR-style**: parchment colours, square panels, inverted menu highlights, sepia portrait.
- **Steins;Gate-style** (default): washed-out watercolour paper with faded stains, heavy silhouette gears with square teeth that really mesh, worn down with a photocopy-like texture and shaded in three depths (the darkest ones look closest to the screen) over shaded paper (each pair turns in opposite directions at speeds set by their tooth counts), a grey ring gear with a ticking clock hand, debris drifting through empty space, a nixie-tube readout above the name and an illustrated watercolour portrait.

  An opening plays when the page opens in this theme (once per visit) and whenever you switch to it. It is drawn on a canvas and timed like the anime-style opening it is modelled on: one second of black, a hard cut to white where your name stutters in as torn ink splatters, a clean hold, a second ink stutter, construction lines cutting through the name, a blueprint of circles, gears and hourglass marks flooding in, an ink stain, an ink burst with a zoom blur and an indigo tint, then black gears turning in front of a white light. It lasts about 11 seconds and the bots start building once it ends. Skip it with the Skip button, Esc or any key. `steins.js` builds the gears and the opening.

In the NieR and Steins;Gate modes the bots take character names from that game or show (`MODE_NAMES` in `script.js`), and they switch as soon as you change mode. Dark keeps the original crew names.

The terminal command `theme dark`, `theme nier` or `theme steins` switches directly. The light theme is still in the code but switched off. To bring it back, add it to `THEMES` in `ui.js` and update the mode line in the `<head>` script of both HTML files.

While sound is on, each theme plays its own original background piece that `sound.js` synthesises in the browser. The Steins;Gate opening has its own original score timed to its cuts (crackles on the ink stutters, pen scratches for the lines, a build-up, a boom on the ink burst and metal clanks for the gears), and the Steins;Gate music is a little quieter than the NieR music. None of this is the game's or show's soundtrack, which are copyrighted. Browsers only allow sound after a click, so on a first visit the opening shows “click anywhere for sound”.

To play your own track for a theme instead, put the file in `assets/music/` and add its path to `MUSIC_FILES` in `sound.js`, for example `steins: 'assets/music/steins.mp3'`. It loops at that theme's volume. The Steins;Gate track fades in after the opening, which keeps its own score. If the file can't be loaded, the built-in piece plays instead. Only use audio you have the rights to publish: the site is public, so anyone can download the file. Change `MUSIC_VOLUME` in `sound.js` to make either theme's music louder or quieter.

Every stylesheet and script link in `index.html` and `project.html` ends in a version tag such as `?v=20261201b`. Browsers cache GitHub Pages files for about 10 minutes, so after changing any CSS or JS file, change the tag in both HTML files (any new value works). Visitors then get the matching new files straight away instead of a cached mix of old and new.

Accessibility and sharing:

- A "Skip to content" link is the first thing a keyboard user reaches; using it (or tabbing into a part of the page the bots have not built yet) finishes the build at once. Text the bots have not typed yet stays readable by screen readers.
- Buttons and links are at least 44px tall on touch screens. On phones 360px wide or narrower the header drops the "MA" monogram to make room.
- `assets/icons/` holds the favicon (`favicon.svg`, with PNG versions) and `assets/og-image.jpg` is the card shown when the link is shared.
- Only the current mode's portrait is downloaded: a small script next to the portrait `<img>` in `index.html` picks it before loading.
