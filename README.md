# Portfolio

A one-page portfolio that starts **empty**. A crew of bot cursors (Kern-01, Gridley, Margo.exe, Pixel_Pusher, Flexbot and Z-Index) joins the page, drags out boxes and types text to build the layout live. When a section is finished they strike a pose and wait; scroll down and they move on to build the next section.

Plain HTML, CSS and JavaScript. No build step.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

- `?skip` at the end of the URL shows the finished layout straight away (handy while editing).
- The **Skip** button in the bottom-left widget does the same during the animation.
- Visitors with "reduce motion" turned on get the finished page without the animation.

## Files

| File         | What's in it |
|--------------|--------------|
| `index.html` | The layout and all the placeholder text. This is where your info goes. |
| `styles.css` | Layout, dark colour theme, and the bot/selection-box styles. |
| `script.js`  | The bots: who they are, how they draw/type, and the scroll-to-continue logic. |
| `fx.js`      | Background effects: glitchy code lines, glitch bursts and heading flickers. Edit `SNIPPETS` to change the code text. |

## Adding your info

Every placeholder ("Your Name", "Project title", "your@email.com", …) is plain text in `index.html`. Replace it and the bots will type your real content instead.

How the bots know what to build:

| Attribute | Effect |
|-----------|--------|
| `data-section="Name"` | A chunk of the page built in one go when you scroll to it. |
| `data-build="draw"` | A bot drags a box over the element, then it appears. |
| `data-build="type"` | A bot clicks in and types the element's text. |
| `data-build="draw type"` | Box first, then the text. |
| `data-name="..."` | Label shown above the selection box. |

Elements inside a `draw` element wait until their parent has been drawn. Keep `type` on elements that only hold text (no nested `data-build` elements inside them).

To rename the bots, change their colours or what they say, edit the `CREW` list at the top of `script.js`.
