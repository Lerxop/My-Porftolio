# Malik AlDahleh’s portfolio

Extract the ZIP and double-click `Open Portfolio.cmd` on Windows with Node.js installed. You can also run `node server.cjs` from the extracted folder and open `http://127.0.0.1:4188`. Opening `index.html` directly works for an offline preview.

The footer displays the visitor count when the portfolio runs through its included server. A browser cookie prevents repeat visits in the same browser from increasing the count for one year. The server keeps the total in `.visitor-data/count.txt`.

For hosted use, run one instance of `server.cjs` with `HOST` and `PORT` configured for your host. Set `VISITOR_COUNTER_FILE` to a writable path on persistent storage and `VISITOR_COOKIE_SECURE=1` if visitors reach the site over HTTPS.

- `index.html` contains the introduction, education, bio, skills, credentials, and contact links.
- `projects.js` contains case studies for Nobi, Tamweeh, Space Echoes, and PICK Preview.
- `project.html` displays the selected project. Its address uses a project ID, such as `project.html?p=nobi`.
- `assets/portrait/` contains the homepage portraits: the glitch portrait for the dark and light themes, and the sepia portrait used by the NieR-style theme. Their animated glitches respect the system’s reduced-motion preference.
- `assets/projects/` contains the project screenshots and the credited NASA archival photograph for Space Echoes.
- `assets/certificates/` contains the two digitally enhanced certificate images, plus the original IEEE Volunteering Certificate PDF and its preview.
- `styles.css` controls the layout and appearance.

The navigation includes a theme switch, an optional sound toggle, and an interactive terminal. Press `~` to open the terminal and type `help` to see its commands. The build animation offers a Skip button and follows the system’s reduced-motion preference.

The site currently uses only the NieR-style theme (parchment colours, square panels, inverted menu highlights, sepia portrait). The dark and light themes are still in the code but switched off, and the theme button is hidden. To bring them back, set `THEMES` in `ui.js` to `['dark', 'light', 'nier']`, remove `hidden` from the theme button in both HTML files, and restore the theme line in the `<head>` script. While sound is on, the NieR-style theme plays an original ambient background piece that `sound.js` synthesises in the browser. It is not the game’s soundtrack, which is copyrighted. To play your own track instead, set `MUSIC_FILE` in `sound.js` to an audio file you have the rights to publish.
