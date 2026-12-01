# Malik AlDahleh’s portfolio

Extract the ZIP and double-click `Open Portfolio.cmd` on Windows with Node.js installed. You can also run `node server.cjs` from the extracted folder and open `http://127.0.0.1:4188`. Opening `index.html` directly works for an offline preview.

The footer displays the visitor count when the portfolio runs through its included server. A browser cookie prevents repeat visits in the same browser from increasing the count for one year. The server keeps the total in `.visitor-data/count.txt`.

For hosted use, run one instance of `server.cjs` with `HOST` and `PORT` configured for your host. Set `VISITOR_COUNTER_FILE` to a writable path on persistent storage and `VISITOR_COOKIE_SECURE=1` if visitors reach the site over HTTPS.

- `index.html` contains the introduction, education, bio, skills, credentials, and contact links.
- `projects.js` contains case studies for Nobi, Tamweeh, Space Echoes, and PICK Preview.
- `project.html` displays the selected project. Its address uses a project ID, such as `project.html?p=nobi`.
- `assets/portrait/` contains the homepage portraits: the glitch portrait for the dark and light themes, the sepia portrait for the NieR-style theme, and the illustrated watercolour portrait for the Steins;Gate-style theme. Their animated glitches respect the system’s reduced-motion preference.
- `assets/projects/` contains the project screenshots and the credited NASA archival photograph for Space Echoes.
- `assets/certificates/` contains the two digitally enhanced certificate images, plus the original IEEE Volunteering Certificate PDF and its preview.
- `styles.css` controls the layout and appearance.

The navigation includes a theme switch, an optional sound toggle, and an interactive terminal. Press `~` to open the terminal and type `help` to see its commands. The build animation offers a Skip button and follows the system’s reduced-motion preference.

The theme button switches between two themes:

- **NieR-style** (default): parchment colours, square panels, inverted menu highlights, sepia portrait.
- **Steins;Gate-style**: washed-out watercolour paper with faded stains, slowly turning gears (one with a coloured gradient ring), a clock ring, debris drifting through empty space, a nixie-tube readout above the name and an illustrated watercolour portrait. An opening sequence (gears spinning up, a clock hand sweeping, nixie digits settling, glitch slices) plays when the page opens in this theme (once per visit) and whenever you switch to it; click or press any key to skip. `steins.js` builds the gears, debris and opening.

The terminal command `theme nier` or `theme steins` switches directly. The dark and light themes are still in the code but switched off. To bring them back, add them to `THEMES` in `ui.js` and update the theme line in the `<head>` script of both HTML files.

While sound is on, each theme plays its own original background piece that `sound.js` synthesises in the browser. Neither is the game’s or show’s soundtrack, which are copyrighted. To play your own track for a theme instead, add it to `MUSIC_FILES` in `sound.js`, and only use audio you have the rights to publish.
