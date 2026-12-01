# Portfolio

A portfolio that starts **empty**. A crew of bot cursors (Kern-01, Gridley, Margo.exe, Pixel_Pusher, Flexbot and Z-Index) joins the page, drags out boxes and types text to build the layout live. When a section is finished they strike a pose and wait; scroll down and they move on to build the next section.

Plain HTML, CSS and JavaScript. No build step.

## Run it

Serve the folder (the case-study pages and the terminal read other files, so opening `index.html` straight from disk is not enough):

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

- `?skip` at the end of the URL shows the finished layout straight away (handy while editing).
- The **Skip** button in the bottom-left widget does the same during the animation.
- Visitors with "reduce motion" turned on get the finished page without the animation.

## Features

| Feature | How it works |
|---------|--------------|
| **Bot builders** | Bots build each section as you scroll to it, then pose until you scroll on. Before each section they split up the work in chat bubbles. Cursors glide on curved, eased paths with a small overshoot and lean into their movement. |
| **Decoding headings** | Big headings decode out of random glyphs while a bot types them; Kern-01 then tightens the letter spacing on the hero name. |
| **Counters** | Stats count up when a bot clicks them (placeholder zeros spin like a slot machine). |
| **Build log + progress** | The `Log` button in the bottom-left widget shows a live log of who built what; a thin bar across the top shows overall progress. |
| **Deploy finale** | After the last section the bots draw a Deploy button, count down, press it together: glitch, confetti, "Deployed" toast. Type `deploy` in the terminal to see it again. |
| **Smooth scrolling** | Lenis smooth scrolling for the whole page and in-page links. |
| **Hero break-apart** | Scroll away from the hero and the name's letters drift apart and blur; scroll back and they reassemble. |
| **Sideways work** | On desktop the Selected work section pins and scrolls sideways. Each project card is built as it slides in, and posed bots ride along. Sections you scroll straight past are filled in instantly so nothing is left empty. |
| **Skills band** | A tilted band of your skills (taken from the Skills & tools tags) that speeds up the faster you scroll. |
| **Letter-glitch background** | A canvas of flickering letters behind the hero, drawn in by a bot. |
| **Bot mouse games** | While posing, rush your mouse at a bot and it dodges. Approach slowly and click it and it talks back. Your own cursor gets a "You" tag. |
| **Hidden terminal** | Press `~` (or the `>_` button in the nav). Try `help`, `whoami`, `projects`, `open 1`, `skills`, `contact`, `resume`, `theme light`, `sound on`, `bots`, `ping`, `glitch`, `deploy`, `ls`, `cd work`. It reads your info from the page, so it updates when you edit your content. |
| **Case studies** | Each project card opens `project.html?p=<id>`, a full case study built from `projects.js`. Bots build these pages too, but faster. |
| **Résumé download** | The Résumé button downloads `assets/resume.pdf`. |
| **Sound** | Speaker button in the nav. Off by default; clicks, typing ticks and glitch buzzes are generated in the browser (no audio files). Remembered per visitor. |
| **Light / dark** | Sun/moon button in the nav. Dark by default, remembered per visitor. |
| **Visit stats** | GoatCounter (free, no cookies). Off until you add your code; see below. |
| **Glitch effects** | Background grain, grid and scanlines, plus code lines that decode, glitch and fade, and quick glitch flashes over the page. |

## Files

| File | What's in it |
|------|--------------|
| `index.html` | Home page layout and your text (name, intro, about, experience, contact). |
| `projects.js` | **All your projects** — cards on the home page, the case-study pages and the terminal all read from here. |
| `project.html` | Case-study page template (content comes from `projects.js`). |
| `assets/resume.pdf` | Placeholder CV. Replace it with yours, keeping the same file name. |
| `assets/projects/` | Put project images here and reference them in `projects.js` (`cover`, `gallery`). |
| `styles.css` | Layout, dark and light colours, bots, terminal and effect styles. |
| `script.js` | The bots: who they are, how they draw/type, mouse games, scroll-to-continue logic. |
| `fx.js` | Background effects. Edit `SNIPPETS` to change the code lines. |
| `sound.js` | Sound effects. |
| `ui.js` | Theme and sound buttons, the terminal, and visit stats. |
| `motion.js` | Smooth scrolling, hero break-apart, sideways work, skills band, letter-glitch canvas. |
| `vendor/` | [GSAP](https://github.com/greensock/GSAP) 3.13 + ScrollTrigger (GSAP's free standard license) and [Lenis](https://github.com/darkroomengineering/lenis) 1.3 (MIT), kept locally so the site doesn't depend on a CDN. |

## Adding your info

- **Text:** every placeholder ("Your Name", "your@email.com", …) in `index.html` is plain text. Replace it and the bots will type your real content.
- **Projects:** edit the entries in `projects.js` (title, category, year, summary, role, tools, links, challenge, process, results…). Add or remove entries to change the number of projects.
- **Images:** drop files into `assets/projects/` and set e.g. `cover: 'assets/projects/my-app.jpg'`. Empty `''` shows the placeholder box.
- **CV:** replace `assets/resume.pdf`. To change the downloaded file name, edit `download="Your-Name-Resume.pdf"` in both HTML files and in `ui.js`.
- **The crew:** rename bots or change their colours and lines in the `CREW` list at the top of `script.js`.

## Turning on visit stats

1. Sign up (free) at [goatcounter.com](https://www.goatcounter.com) and choose a code, e.g. `yourname` → `yourname.goatcounter.com`.
2. In `ui.js`, set `const GOATCOUNTER_CODE = 'yourname';`.
3. Deploy. Page views are counted, and clicks on projects, the résumé, socials, email and terminal commands appear as events in your GoatCounter dashboard. Nothing is counted on `localhost`.

## How the bots know what to build

| Attribute | Effect |
|-----------|--------|
| `data-section="Name"` | A chunk of the page built in one go when you scroll to it. |
| `data-build="draw"` | A bot drags a box over the element, then it appears. |
| `data-build="type"` | A bot clicks in and types the element's text. |
| `data-build="draw type"` | Box first, then the text. |
| `data-build="count"` | A bot clicks the number and it counts up. |
| `data-kern` | Kern-01 tightens the letter spacing once the section is built. |
| `data-name="..."` | Label shown above the selection box. |
| `data-track="..."` | Click is counted as an event in visit stats. |

Elements inside a `draw` element wait until their parent has been drawn. Keep `type` on elements that only hold text (no nested `data-build` elements inside them).

On `<html>`, `data-build-speed="1.7"` speeds the whole build up, `data-intro="quick"` makes the bots appear at once and `data-finale="off"` skips the Deploy finale (all used on `project.html`).

Every motion effect is switched off for visitors with "reduce motion" turned on.
