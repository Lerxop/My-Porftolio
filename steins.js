/* =========================================================
   Steins;Gate-style theme: the world behind the page and the
   opening sequence.
   - Behind the page: heavy silhouette gears with square teeth
     and window cut-outs that really mesh (each pair turns in
     opposite directions at speeds set by their tooth counts),
     a grey ring gear with a ticking clock hand, and debris
     drifting up through empty space.
   - The opening, drawn on a canvas and timed like the anime-
     style opening it is modelled on (seconds):
       0–1.1    black
       1.1–2.05 hard cut to white, the title stutters in as ink
                splatters, jumping between frames
       2.05–2.9 the title holds, clean
       2.9–3.35 ink stutter again
       3.35     construction lines cut through the title
       3.75–5   a blueprint of circles, gears, hourglass marks
                and rulers floods in from the bottom left
       5–6.2    the blueprint holds and jitters
       6.2–7    a grey ink stain spreads from the middle
       7–9      ink burst: zoom blur, dark core, indigo tint
       9–11.2   black gears turn in front of a white light
       11.2     fades into the site
     It plays when the page opens in this theme (once per
     visit) and whenever you switch to it. Skip with the button,
     Esc or any key. With sound on, sound.js plays a score
     written for it. Off for reduced motion.
   Everything here is only visible in the Steins;Gate theme.
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2;
  const isSteins = () => root.dataset.theme === 'steins';
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = v => 1 - Math.pow(1 - clamp01(v), 3);

  // small seeded random generator, so a "frame" of a stutter looks the same while it lasts
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- gear geometry (shared by the SVG gears and the canvas) ---------- */
  // pitch radius for `teeth` teeth of size `m` (gears with the same m mesh)
  const pitch = (teeth, m) => (teeth * m) / 2;

  const polar = (a, r) => `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  function circleD(r, seg = 48) {
    let d = '';
    for (let i = 0; i < seg; i++) d += (i ? 'L' : 'M') + polar((i / seg) * TAU, r);
    return d + 'Z';
  }
  function bandD(a1, a2, r1, r2, seg = 10) {
    let d = '';
    for (let i = 0; i <= seg; i++) d += (i ? 'L' : 'M') + polar(a1 + ((a2 - a1) * i) / seg, r2);
    for (let i = seg; i >= 0; i--) d += 'L' + polar(a1 + ((a2 - a1) * i) / seg, r1);
    return d + 'Z';
  }

  /**
   * A chunky gear path centred on 0,0 with its first tooth at angle 0.
   * style 'spokes': window-shaped holes between spokes, a hub and an axle hole.
   * style 'ring':   a big open centre and a rim with rectangular slots.
   * Fill it with the evenodd rule so the holes stay open.
   */
  function gearD({ teeth, m, style = 'spokes', spokes = 6, slots = 12 }) {
    const rp = pitch(teeth, m);
    const rTip = rp + m * 0.55;
    const rRoot = rp - m * 0.62;
    const step = TAU / teeth;
    let d = '';
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      const pts = [[a - step * 0.5, rRoot], [a - step * 0.25, rRoot], [a - step * 0.19, rTip], [a + step * 0.19, rTip], [a + step * 0.25, rRoot]];
      pts.forEach(([pa, pr], k) => { d += (i === 0 && k === 0 ? 'M' : 'L') + polar(pa, pr); });
    }
    d += 'Z';
    if (style === 'ring') {
      const rIn = rRoot * 0.72;
      d += circleD(rIn, 64);
      const s = TAU / slots;
      for (let i = 0; i < slots; i++) d += bandD(i * s + s * 0.18, (i + 1) * s - s * 0.18, rIn + m * 0.45, rRoot - m * 0.45, 6);
    } else {
      const rim = rRoot - Math.max(m * 0.9, rRoot * 0.14);
      const hub = Math.max(rRoot * 0.24, m * 1.2);
      const s = TAU / spokes;
      const spoke = Math.min(0.42, (m * 1.1) / rim + 0.12);
      for (let i = 0; i < spokes; i++) d += bandD(i * s + spoke / 2, (i + 1) * s - spoke / 2, hub, rim, 12);
      d += circleD(Math.max(hub * 0.32, 3), 24);
    }
    return d;
  }

  /**
   * Lay out meshing gears. Each entry: { teeth, from: index of the gear it
   * meshes with, angle: direction from that gear, in degrees }. The first one
   * gets x, y, a (starting angle, rad) and w (speed, rad/s).
   * Returns every gear with its centre, its pitch radius and a(t) = a + w·t.
   */
  function train(m, first, rest) {
    const gears = [{ ...first, r: pitch(first.teeth, m) }];
    rest.forEach(spec => {
      const p = gears[spec.from || gears.length - 1];
      const phi = (spec.angle * Math.PI) / 180;
      const r = pitch(spec.teeth, m);
      const dist = p.r + r + m * 0.12;
      const k = p.teeth / spec.teeth;
      gears.push({
        ...spec,
        r,
        x: p.x + Math.cos(phi) * dist,
        y: p.y + Math.sin(phi) * dist,
        // a tooth of the parent sits on the line of centres when the child shows a gap there
        a: phi + Math.PI + Math.PI / spec.teeth + phi * k - p.a * k,
        w: -p.w * k,
      });
    });
    return gears;
  }

  function el(tag, attrs = {}, parent) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  // one turning gear as an <svg>, centred on (x, y) inside its anchor
  function svgGear(g, m, { fill, cls = '' }) {
    const R = Math.ceil(pitch(g.teeth, m) + m);
    const svg = el('svg', { viewBox: `${-R} ${-R} ${R * 2} ${R * 2}`, width: R * 2, height: R * 2, class: 'sg-gear ' + cls });
    el('path', { d: gearD({ teeth: g.teeth, m, style: g.style, spokes: g.spokes, slots: g.slots }), fill, 'fill-rule': 'evenodd' }, svg);
    const deg = (g.a * 180) / Math.PI;
    const secs = TAU / Math.abs(g.w);
    svg.style.cssText = `left:${(g.x - R).toFixed(1)}px;top:${(g.y - R).toFixed(1)}px;--a0:${deg.toFixed(2)}deg;--turn:${g.w < 0 ? -360 : 360}deg;--dur:${secs.toFixed(1)}s`;
    return svg;
  }

  // the grey ring gear with a clock inside: second hand ticks, minute hand creeps.
  // Ring and face are bitmaps and the hands are plain elements, so the turning
  // parts are cheap layer rotations instead of an SVG repainted every frame.
  function clockGear(size) {
    const m = size / 26;
    const R = size / 2;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const px = Math.ceil(size * dpr);
    const mask = grungeTile('mask');
    const bitmap = draw => {
      const c = document.createElement('canvas');
      c.width = c.height = px;
      const x = c.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, px / 2, px / 2);
      draw(x);
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(mask, 0, 0, px, px);
      const img = new Image();
      img.alt = '';
      img.width = img.height = size;
      c.toBlob(b => { if (b) img.src = URL.createObjectURL(b); });
      return img;
    };
    const wrap = document.createElement('div');
    wrap.className = 'sg-clock';
    wrap.style.width = wrap.style.height = size + 'px';
    const ring = bitmap(x => {
      x.fillStyle = 'rgba(44,42,58,.42)';
      x.fill(new Path2D(gearD({ teeth: 24, m, style: 'ring', slots: 10 })), 'evenodd');
    });
    ring.className = 'sg-clock-ring';
    const rFace = R * 0.6;
    const face = bitmap(x => {
      x.strokeStyle = 'rgba(30,29,38,.5)';
      x.lineWidth = 1.2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        x.beginPath();
        x.moveTo(Math.cos(a) * rFace * 0.86, Math.sin(a) * rFace * 0.86);
        x.lineTo(Math.cos(a) * rFace, Math.sin(a) * rFace);
        x.stroke();
      }
      x.fillStyle = 'rgba(35,34,43,.55)';
      x.beginPath();
      x.arc(0, 0, 3.5, 0, TAU);
      x.fill();
    });
    const hand = (cls, w, len, tail, color) => {
      const h = document.createElement('i');
      h.className = 'sg-hand ' + cls;
      h.style.cssText = `width:${w}px;height:${len + tail}px;left:${R - w / 2}px;top:${R - len}px;background:${color};transform-origin:50% ${len}px`;
      return h;
    };
    wrap.append(ring, face,
      hand('minute', 4, rFace * 0.78, rFace * 0.08, 'rgba(30,29,38,.6)'),
      hand('second', 1.4, rFace * 0.95, rFace * 0.15, 'rgba(154,54,38,.65)'));
    return wrap;
  }

  // irregular ink blot with a few droplets
  function blot(ctx, x, y, r, rng, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    const k = 7 + Math.floor(rng() * 6);
    const pts = [];
    for (let i = 0; i < k; i++) {
      const a = (i / k) * TAU + rng() * 0.4;
      const rr = r * (0.45 + rng() * 0.75);
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * (0.6 + rng() * 0.6)]);
    }
    ctx.moveTo((pts[0][0] + pts[k - 1][0]) / 2, (pts[0][1] + pts[k - 1][1]) / 2);
    for (let i = 0; i < k; i++) {
      const n = pts[(i + 1) % k];
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + n[0]) / 2, (pts[i][1] + n[1]) / 2);
    }
    ctx.fill();
    const drops = Math.floor(rng() * 4);
    for (let i = 0; i < drops; i++) {
      ctx.beginPath();
      ctx.arc(x + (rng() - 0.5) * r * 3.4, y + (rng() - 0.5) * r * 2.4, r * (0.06 + rng() * 0.16), 0, TAU);
      ctx.fill();
    }
  }

  /* ---------- dense ink scribble (the dark mass in the ink burst) ----------
     Hundreds of fine strokes (lines, hatching, circles, arcs, boxes, small
     gear outlines) packed tighter towards the centre, so the darkness is
     built from detail rather than a soft gradient. Drawn around 0,0. */
  function inkScribble(l, R, rng, n, power = 2.2) {
    const INKC = '18,17,26', NAVYC = '38,36,90';
    l.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const a = rng() * TAU, d = R * Math.pow(rng(), power);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      const near = 1 - d / R;
      l.strokeStyle = `rgba(${rng() < 0.28 ? NAVYC : INKC},${(0.16 + 0.62 * near * near + rng() * 0.12).toFixed(2)})`;
      l.lineWidth = 0.5 + rng() * (0.5 + near * 1.3);
      const roll = rng();
      l.beginPath();
      if (roll < 0.3) {
        const ang = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4, rng() * TAU][Math.floor(rng() * 5)];
        const len = R * (0.03 + rng() * 0.3) * (0.4 + near);
        l.moveTo(x, y);
        l.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      } else if (roll < 0.42) {
        // hatching: a few short parallel strokes
        const ang = rng() * TAU, len = R * (0.02 + rng() * 0.08), gap = 2 + rng() * 3;
        const nx = -Math.sin(ang) * gap, ny = Math.cos(ang) * gap;
        for (let j = 0; j < 3 + Math.floor(rng() * 4); j++) {
          l.moveTo(x + nx * j, y + ny * j);
          l.lineTo(x + nx * j + Math.cos(ang) * len, y + ny * j + Math.sin(ang) * len);
        }
      } else if (roll < 0.64) l.arc(x, y, 1.2 + rng() * R * 0.07, 0, TAU);
      else if (roll < 0.76) { const r = R * (0.04 + rng() * 0.2), a0 = rng() * TAU; l.arc(x, y, r, a0, a0 + 0.5 + rng() * 2); }
      else if (roll < 0.88) l.rect(x, y, R * (0.01 + rng() * 0.06), R * (0.01 + rng() * 0.05));
      else if (roll < 0.94) {
        const teeth = 8 + Math.floor(rng() * 8);
        l.save();
        l.translate(x, y);
        l.rotate(rng() * TAU);
        l.stroke(new Path2D(gearD({ teeth, m: (R * (0.02 + rng() * 0.05) * 2) / teeth, spokes: 4 })));
        l.restore();
        continue;
      } else {
        // a fleck of ink
        l.fillStyle = l.strokeStyle;
        l.arc(x, y, 0.6 + rng() * 1.8 * (0.3 + near), 0, TAU);
        l.fill();
        continue;
      }
      l.stroke();
    }
  }

  // render a scribble onto its own canvas (size 2R) so it can be zoom-blurred cheaply
  function scribbleLayer(R, dpr, seed, n) {
    const size = Math.ceil(R * 2);
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(size * dpr);
    cv.height = Math.ceil(size * dpr);
    const l = cv.getContext('2d');
    l.setTransform(dpr, 0, 0, dpr, 0, 0);
    l.translate(size / 2, size / 2);
    inkScribble(l, R, seeded(seed), n);
    // a little depth at the very centre, kept tight so the strokes still read
    const g = l.createRadialGradient(0, 0, 0, 0, 0, R * 0.2);
    g.addColorStop(0, 'rgba(6,6,12,.55)');
    g.addColorStop(1, 'rgba(6,6,12,0)');
    l.fillStyle = g;
    l.fillRect(-R * 0.2, -R * 0.2, R * 0.4, R * 0.4);
    return { cv, size };
  }

  /* ---------- grunge: the worn, photocopied texture of the opening's dark shapes ----------
     A tile of marks (mottling, vertical streaks, scratches, faint typed
     text, white specks). 'light' draws the marks in a pale blue-grey to lay
     over dark fills; 'mask' punches them out of solid white so a CSS mask
     fades whatever it covers in the same pattern. */
  const grungeCache = {};
  function grungeTile(kind = 'light') {
    if (grungeCache[kind]) return grungeCache[kind];
    const S = 640;
    const t = document.createElement('canvas');
    t.width = t.height = S;
    const g = t.getContext('2d');
    const rng = seeded(kind === 'mask' ? 337187 : 1130205);
    if (kind === 'mask') {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = 'destination-out';
    }
    const mark = a => (kind === 'mask' ? `rgba(0,0,0,${a})` : `rgba(196,202,226,${a})`);
    // mottling: soft patches of uneven ink
    for (let i = 0; i < 520; i++) blot(g, rng() * S, rng() * S, 1.5 + Math.pow(rng(), 2) * 18, rng, mark((0.04 + rng() * 0.16).toFixed(2)));
    // vertical streaks, like a worn print or a scan line
    for (let i = 0; i < 160; i++) {
      g.fillStyle = mark((0.04 + rng() * 0.2).toFixed(2));
      const x = rng() * S, y = rng() * S;
      g.fillRect(x, y, 0.6 + rng() * 2.4, 20 + rng() * 140);
    }
    // scratches
    g.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = mark((0.1 + rng() * 0.3).toFixed(2));
      g.lineWidth = 0.5 + rng() * 1.3;
      const x = rng() * S, y = rng() * S, a = -0.6 + rng() * 1.2 + (rng() < 0.5 ? Math.PI / 2 : 0), l = 6 + rng() * 40;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    // faint typed text bleeding through
    const chars = 'abcdefghijklmnoprstuvwyz0123456789';
    for (let row = 0; row < 22; row++) {
      g.font = `${10 + Math.floor(rng() * 9)}px "JetBrains Mono", ui-monospace, monospace`;
      g.fillStyle = mark((0.05 + rng() * 0.09).toFixed(2));
      let line = '';
      for (let k = 0; k < 30; k++) line += rng() < 0.18 ? ' ' : chars[Math.floor(rng() * chars.length)];
      g.fillText(line, -rng() * 60, rng() * S);
    }
    // white specks and flecks
    for (let i = 0; i < 900; i++) {
      g.fillStyle = mark((0.2 + rng() * 0.6).toFixed(2));
      g.fillRect(rng() * S, rng() * S, 0.6 + rng() * 2.2, 0.6 + rng() * 2.2);
    }
    grungeCache[kind] = t;
    return t;
  }

  /* ---------- the world behind the page ---------- */
  function buildWorld() {
    const world = document.createElement('div');
    world.className = 'sg-world';
    world.setAttribute('aria-hidden', 'true');
    // three depths: near gears are darkest and sit on top, far ones are pale,
    // which reads as some gears being closer to the screen than others
    const DEPTH = { near: 'rgba(12,11,18,.66)', mid: 'rgba(22,21,30,.38)', far: 'rgba(56,54,74,.2)' };
    // where each group hangs on the screen (as fractions of the viewport)
    const ANCHOR = { tr: [1, 0], bl: [0, 1], br: [1, 1], ml: [0, 0.55], mc: [0.58, 0.62] };
    const gears = [];
    const put = (at, m) => g => gears.push({ ...g, m, at });

    // top right: a big gear mostly off-screen driving two smaller ones
    const m1 = 25;
    train(m1, { teeth: 36, x: -170, y: -110, a: 0, w: 0.028, spokes: 8, depth: 'mid' }, [
      { teeth: 16, angle: 148, spokes: 5, depth: 'near' },
      { teeth: 22, angle: 92, spokes: 6, depth: 'far' },
    ]).forEach(put('tr', m1));

    // bottom left
    const m2 = 22;
    train(m2, { teeth: 30, x: 90, y: 110, a: 0.2, w: -0.034, spokes: 6, depth: 'near' }, [
      { teeth: 12, angle: -52, spokes: 4, depth: 'mid' },
      { teeth: 18, angle: -10, spokes: 5, depth: 'far' },
    ]).forEach(put('bl', m2));

    // bottom right: a big gear rising from the corner with two smaller ones
    const m3 = 23;
    train(m3, { teeth: 32, x: -60, y: 40, a: 0.5, w: 0.03, spokes: 7, depth: 'far' }, [
      { teeth: 14, angle: -125, spokes: 5, depth: 'near' },
      { teeth: 20, angle: -60, spokes: 6, depth: 'mid' },
    ]).forEach(put('br', m3));

    // middle: a pair half hidden behind the left edge and one drifting in the centre
    const m4 = 20;
    train(m4, { teeth: 24, x: -70, y: 0, a: 0.1, w: -0.045, spokes: 6, depth: 'mid' }, [
      { teeth: 16, angle: 20, spokes: 5, depth: 'far' },
    ]).forEach(put('ml', m4));
    train(m4, { teeth: 28, x: 0, y: 0, a: 0.7, w: 0.022, spokes: 7, depth: 'far' }, [
      { teeth: 12, angle: 200, spokes: 4, depth: 'near' },
    ]).forEach(put('mc', m4));
    const order = { far: 0, mid: 1, near: 2 };
    gears.sort((a, b) => order[a.depth] - order[b.depth]);

    /* Each gear is rasterised once, with its worn texture baked in, into a plain
       image that rotates as its own layer. Rotating many masked SVGs made the
       page stutter on ordinary machines; rotating ready-made bitmaps is cheap. */
    const mask = grungeTile('mask');
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const anchors = {};
    gears.forEach(g => {
      const R = Math.ceil(pitch(g.teeth, g.m) + g.m);
      const px = Math.ceil(R * 2 * dpr);
      const c = document.createElement('canvas');
      c.width = c.height = px;
      const x = c.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, px / 2, px / 2);
      x.fillStyle = DEPTH[g.depth];
      x.fill(new Path2D(gearD({ teeth: g.teeth, m: g.m, style: g.style, spokes: g.spokes, slots: g.slots })), 'evenodd');
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(mask, 0, 0, px, px);
      const img = new Image();
      img.className = 'sg-gear ' + g.depth;
      img.alt = '';
      img.decoding = 'async';
      img.width = img.height = R * 2;
      const deg = (g.a * 180) / Math.PI;
      img.style.cssText = `left:${(g.x - R).toFixed(1)}px;top:${(g.y - R).toFixed(1)}px;--a0:${deg.toFixed(2)}deg;--turn:${g.w < 0 ? -360 : 360}deg;--dur:${(TAU / Math.abs(g.w)).toFixed(1)}s`;
      c.toBlob(b => { if (b) img.src = URL.createObjectURL(b); });
      if (!anchors[g.at]) { const a = document.createElement('div'); a.className = 'sg-anchor ' + g.at; world.appendChild(a); anchors[g.at] = a; }
      anchors[g.at].appendChild(img);
    });

    // the grey ring gear with the clock
    const clock = clockGear(400);
    clock.style.left = '6%';
    clock.style.top = '16%';
    world.appendChild(clock);

    // debris drifting upwards
    for (let i = 0; i < 14; i++) {
      const d = document.createElement('i');
      d.className = 'sg-debris' + (i % 3 === 0 ? ' light' : '');
      const w = rand(4, 16), h = rand(3, 12);
      d.style.cssText = `left:${rand(2, 96)}%;width:${w}px;height:${h}px;--dur:${rand(28, 60)}s;--delay:${-rand(0, 60)}s;--dx:${rand(-120, 120)}px;--rot:${rand(-540, 540)}deg;clip-path:polygon(${rand(0, 30)}% 0,100% ${rand(0, 40)}%,${rand(70, 100)}% 100%,0 ${rand(50, 100)}%)`;
      world.appendChild(d);
    }
    try { world.style.setProperty('--grunge', `url(${grungeTile('mask').toDataURL()})`); } catch (e) { /* no canvas: plain gears */ }
    document.body.insertBefore(world, document.body.firstChild);
  }

  /* =========================================================
     The opening
     ========================================================= */
  const T_END = 11.2;
  const PAPER = '#f7f6f2';
  const INK = '#16151d';
  const NAVY = '#26245a';
  let opening = null;

  function playOpening() {
    if (reduce || opening) return;
    const o = document.createElement('div');
    o.className = 'sg-opening';
    o.innerHTML = `<canvas aria-hidden="true"></canvas>
      <span class="op-hint" aria-hidden="true" hidden>click anywhere for sound</span>
      <button type="button" class="op-skip">Skip <span aria-hidden="true">›</span></button>`;
    const cv = o.querySelector('canvas');
    const c = cv.getContext('2d');
    const hint = o.querySelector('.op-hint');
    document.body.appendChild(o);
    opening = o;

    const titleText = (document.querySelector('.logo-name')?.textContent || 'Malik AlDahleh').replace(/\s+/g, ' ').trim();
    let W = 0, H = 0, dpr = 1, small = false;
    let title = null, prims = [], stain = [], streaks = [], shot = null, snap = null, core = null, core2 = null;
    // gear outlines that spin in the middle of the ink burst (drawn at radius 100, scaled to the core)
    const gearsMid = [[10, 0.16, 1.6], [16, 0.3, -0.9], [24, 0.46, 0.55]].map(([teeth, r, w]) => ({ path: new Path2D(gearD({ teeth, m: (200 * r) / teeth, spokes: 5 })), w }));
    const shotLayer = document.createElement('canvas');

    /* ----- building blocks, rebuilt when the window size changes ----- */
    function setup() {
      W = innerWidth; H = innerHeight;
      small = W < 700;
      dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.25);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      title = buildTitle();
      prims = buildBlueprint();
      stain = buildStain();
      streaks = buildStreaks();
      shot = buildGearShot();
      shotLayer.width = cv.width;
      shotLayer.height = cv.height;
      snap = null;
    }

    // the name set in a serif, one capital in an ink block, a long rule underneath
    function buildTitle() {
      const fs = Math.round(Math.min(W * (small ? 0.1 : 0.072), 92));
      const font = `500 ${fs}px "Times New Roman", Times, Georgia, serif`;
      const t = document.createElement('canvas');
      const tc = t.getContext('2d');
      tc.font = font;
      const space = titleText.indexOf(' ');
      const pre = space > 0 ? titleText.slice(0, space + 1) : '';
      const mark = space > 0 ? titleText[space + 1] : titleText[0];
      const post = space > 0 ? titleText.slice(space + 2) : titleText.slice(1);
      const wPre = tc.measureText(pre).width, wMark = tc.measureText(mark).width, wPost = tc.measureText(post).width;
      const pad = fs * 0.5;
      const w = wPre + wMark + wPost + fs * 0.1 + pad * 2;
      const h = fs * 1.75;
      t.width = Math.ceil(w * dpr);
      t.height = Math.ceil(h * dpr);
      tc.scale(dpr, dpr);
      tc.font = font;
      tc.textBaseline = 'alphabetic';
      const base = pad + fs * 0.82;
      let x = pad;
      tc.fillStyle = INK;
      tc.fillText(pre, x, base);
      x += wPre;
      tc.fillRect(x - fs * 0.02, base - fs * 0.8, wMark + fs * 0.08, fs * 0.98);
      tc.fillStyle = PAPER;
      tc.fillText(mark, x + fs * 0.02, base);
      x += wMark + fs * 0.1;
      tc.fillStyle = INK;
      tc.fillText(post, x, base);
      // the long rule and a small caption above the end, like a subtitle
      tc.fillRect(pad * 0.4, base + fs * 0.2, w - pad * 0.8, Math.max(1, fs / 42));
      tc.font = `500 ${Math.max(8, fs * 0.13)}px "JetBrains Mono", ui-monospace, monospace`;
      tc.textAlign = 'right';
      tc.fillText('P O R T F O L I O', w - pad * 0.5, base - fs * 0.78);
      return { cv: t, w, h, fs, x: W / 2 - w / 2, y: H * 0.48 - h / 2 };
    }

    // the title torn into horizontal strips that slide sideways, blotted and eaten away
    function glitchTitle(cx, cy, amount, rng, alpha = 1) {
      const { cv: t, w, h, fs } = title;
      c.globalAlpha = alpha;
      let y = 0;
      while (y < h) {
        const sh = Math.min(h - y, 2 + rng() * (4 + 10 * amount));
        if (rng() > 0.16 * amount) {
          const dx = (rng() - 0.5) * 70 * amount * (rng() < 0.12 ? 2.5 : 1);
          c.drawImage(t, 0, y * dpr, t.width, sh * dpr, cx - w / 2 + dx, cy - h / 2 + y, w, sh);
        }
        y += sh;
      }
      const n = amount > 0 ? Math.round(6 + 26 * amount) : 0;
      for (let i = 0; i < n; i++) {
        blot(c, cx - w / 2 + w * (0.04 + rng() * 0.92), cy - h / 2 + h * (0.25 + rng() * 0.55), fs * (0.04 + rng() * 0.2 * amount), rng, rng() < 0.35 ? NAVY : INK);
      }
      const holes = Math.round(9 * amount);
      for (let i = 0; i < holes; i++) {
        blot(c, cx - w / 2 + w * rng(), cy - h / 2 + h * (0.3 + rng() * 0.4), fs * (0.05 + rng() * 0.12), rng, PAPER);
      }
      c.globalAlpha = 1;
    }

    function splatters(rng, n, yMax) {
      for (let i = 0; i < n; i++) {
        blot(c, W * (0.05 + rng() * 0.9), H * (0.04 + rng() * yMax), Math.min(W, H) * (0.006 + rng() * 0.022), rng, rng() < 0.4 ? NAVY : INK);
      }
    }

    // the drafting-table blueprint: circles, gears, hourglass marks, rulers, lines
    function buildBlueprint() {
      const rng = seeded(1048596);
      const list = [];
      const count = Math.round(Math.max(110, Math.min(260, (W * H) / 3800)));
      const S = Math.min(W, H);
      for (let i = 0; i < count; i++) {
        const x = rng() * W, y = rng() * H;
        const r = S * (0.012 + rng() * 0.07);
        const roll = rng();
        let p;
        if (roll < 0.28) p = { type: 'circle', x, y, r, inner: rng() < 0.55, dot: rng() < 0.35 };
        else if (roll < 0.38) p = { type: 'glass', x, y, r: S * (0.014 + rng() * 0.018), rot: rng() * TAU, spin: (rng() - 0.5) * 3 };
        else if (roll < 0.47) {
          const teeth = 8 + Math.floor(rng() * 14);
          p = { type: 'gear', x, y, path: new Path2D(gearD({ teeth, m: (S * (0.03 + rng() * 0.05)) / teeth * 2, spokes: 4 + Math.floor(rng() * 3) })), rot: rng() * TAU, spin: (rng() - 0.5) * 1.2 };
        } else if (roll < 0.55) p = { type: 'diamond', x, y, s: S * (0.008 + rng() * 0.03) };
        else if (roll < 0.62) p = { type: 'tri', x, y, s: S * (0.015 + rng() * 0.035) };
        else if (roll < 0.69) p = { type: 'rect', x, y, w: S * (0.02 + rng() * 0.12), h: S * (0.01 + rng() * 0.06) };
        else if (roll < 0.76) p = { type: 'arc', x, y, r: S * (0.1 + rng() * 0.45), a0: rng() * TAU, a1: 0.4 + rng() * 1.6 };
        else if (roll < 0.82) {
          const horiz = rng() < 0.5, len = S * (0.08 + rng() * 0.3);
          p = { type: 'ruler', x1: x, y1: y, x2: horiz ? x + len : x, y2: horiz ? y : y + len };
        } else if (roll < 0.95) {
          const a = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4, rng() * TAU][Math.floor(rng() * 5)];
          const len = S * (0.1 + rng() * 0.9);
          p = { type: 'line', x1: x, y1: y, x2: x + Math.cos(a) * len, y2: y + Math.sin(a) * len, wide: rng() < 0.15 };
        } else p = { type: 'dot', x, y, r: S * (0.002 + rng() * 0.006) };
        // appears in a sweep from the bottom left, with a little randomness
        p.t = 3.72 + 1.15 * clamp01((x / W) * 0.55 + (1 - y / H) * 0.45 + (rng() - 0.5) * 0.25);
        p.navy = rng() < 0.18;
        list.push(p);
      }
      return list.sort((a, b) => a.t - b.t);
    }

    function drawPrim(p, prog, T) {
      c.strokeStyle = c.fillStyle = p.navy ? NAVY : INK;
      c.lineWidth = 1.35;
      c.globalAlpha = 0.9;
      c.beginPath();
      switch (p.type) {
        case 'circle':
          c.arc(p.x, p.y, p.r, -Math.PI / 2, -Math.PI / 2 + TAU * prog);
          c.stroke();
          if (prog >= 1 && p.inner) { c.beginPath(); c.arc(p.x, p.y, p.r * 0.62, 0, TAU); c.stroke(); }
          if (prog >= 1 && p.dot) { c.beginPath(); c.arc(p.x, p.y, Math.max(1.5, p.r * 0.1), 0, TAU); c.fill(); }
          break;
        case 'glass': {
          c.arc(p.x, p.y, p.r, 0, TAU * prog);
          c.lineWidth = 1.6;
          c.stroke();
          if (prog < 0.5) break;
          const a = p.rot + p.spin * T, s = p.r * 0.62;
          c.save();
          c.translate(p.x, p.y);
          c.rotate(a);
          c.beginPath();
          c.moveTo(-s * 0.55, -s); c.lineTo(s * 0.55, -s); c.lineTo(-s * 0.55, s); c.lineTo(s * 0.55, s); c.closePath();
          c.fill();
          c.restore();
          break;
        }
        case 'gear':
          c.save();
          c.translate(p.x, p.y);
          c.rotate(p.rot + p.spin * T);
          c.globalAlpha = 0.85 * prog;
          c.stroke(p.path);
          c.restore();
          break;
        case 'diamond':
          c.globalAlpha = 0.85 * prog;
          c.moveTo(p.x, p.y - p.s); c.lineTo(p.x + p.s, p.y); c.lineTo(p.x, p.y + p.s); c.lineTo(p.x - p.s, p.y); c.closePath();
          c.stroke();
          break;
        case 'tri':
          c.globalAlpha = 0.85 * prog;
          c.moveTo(p.x, p.y - p.s); c.lineTo(p.x + p.s * 0.8, p.y + p.s * 0.6); c.lineTo(p.x - p.s * 0.8, p.y + p.s * 0.6); c.closePath();
          c.stroke();
          c.beginPath();
          c.arc(p.x, p.y - p.s, p.s * 1.25, Math.PI * 0.32, Math.PI * 0.68);
          c.stroke();
          break;
        case 'rect':
          c.globalAlpha = 0.85 * prog;
          c.strokeRect(p.x, p.y, p.w, p.h);
          break;
        case 'arc':
          c.arc(p.x, p.y, p.r, p.a0, p.a0 + p.a1 * prog);
          c.stroke();
          break;
        case 'ruler': {
          const ex = p.x1 + (p.x2 - p.x1) * prog, ey = p.y1 + (p.y2 - p.y1) * prog;
          c.moveTo(p.x1, p.y1); c.lineTo(ex, ey);
          const len = Math.hypot(ex - p.x1, ey - p.y1), nx = -(p.y2 - p.y1), ny = p.x2 - p.x1, nl = Math.hypot(nx, ny) || 1;
          for (let d = 0; d < len; d += 7) {
            const k = d / (Math.hypot(p.x2 - p.x1, p.y2 - p.y1) || 1);
            const tx = p.x1 + (p.x2 - p.x1) * k, ty = p.y1 + (p.y2 - p.y1) * k, tl = (d / 7) % 5 === 0 ? 7 : 3.5;
            c.moveTo(tx, ty); c.lineTo(tx + (nx / nl) * tl, ty + (ny / nl) * tl);
          }
          c.stroke();
          break;
        }
        case 'line':
          c.lineWidth = p.wide ? 2.4 : 1;
          c.moveTo(p.x1, p.y1);
          c.lineTo(p.x1 + (p.x2 - p.x1) * prog, p.y1 + (p.y2 - p.y1) * prog);
          c.stroke();
          break;
        case 'dot':
          c.globalAlpha = 0.85 * prog;
          c.arc(p.x, p.y, p.r, 0, TAU);
          c.fill();
          break;
      }
      c.globalAlpha = 1;
    }

    function drawBlueprint(T) {
      for (const p of prims) {
        if (T < p.t) break;
        drawPrim(p, ease((T - p.t) / 0.2), T);
      }
    }

    // the three construction lines that cut through the title
    function drawConstruction(T) {
      const { w, h, x, y } = title;
      const lines = [
        [3.36, x - W * 0.4, y + h * 0.78, x + w * 1.05, y + h * 0.78],
        [3.44, x + w * 0.74, y - H * 0.12, x + w * 0.74, y + h + H * 0.16],
        [3.52, x + w * 0.5, y - H * 0.1, x + w * 0.98, y + h + H * 0.12],
        [3.6, x + w * 0.12, y + h * 0.4, x + w * 0.12, y + h + H * 0.2],
      ];
      c.strokeStyle = INK;
      c.lineWidth = 1;
      for (const [t0, x1, y1, x2, y2] of lines) {
        const k = ease((T - t0) / 0.18);
        if (k <= 0) continue;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k);
        c.stroke();
      }
    }

    // grey smoke spreading from the middle
    function buildStain() {
      const rng = seeded(571024);
      return Array.from({ length: small ? 26 : 40 }, () => {
        const a = rng() * TAU, d = Math.pow(rng(), 1.6);
        return { a, d, r: 0.05 + rng() * 0.12, v: 0.4 + rng() * 0.8 };
      });
    }
    function drawStain(k) {
      if (k <= 0) return;
      const S = Math.min(W, H), cx = W * 0.52, cy = H * 0.5;
      c.save();
      c.globalCompositeOperation = 'multiply';
      for (const s of stain) {
        const dist = s.d * S * 0.42 * (0.3 + 0.7 * k);
        const x = cx + Math.cos(s.a) * dist, y = cy + Math.sin(s.a) * dist * 0.8;
        const r = s.r * S * (0.4 + k * s.v);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(70,68,84,${0.18 * k})`);
        g.addColorStop(1, 'rgba(70,68,84,0)');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      c.restore();
    }

    function buildStreaks() {
      const rng = seeded(1130205);
      return Array.from({ length: small ? 90 : 160 }, () => ({
        a: rng() * TAU, r0: 0.05 + rng() * 0.6, len: 0.03 + rng() * 0.16, w: 0.6 + rng() * 2.6, v: 0.3 + rng() * 0.9, navy: rng() < 0.4,
      }));
    }

    // black gears in front of a white light, as one meshing train across the screen
    function buildGearShot() {
      const U = Math.min(H, W * 1.25); // keeps the gears from swamping a tall phone screen
      const m = U * 0.055;
      const rng = seeded(337187);
      const specs = [];
      let i = 0;
      let reach = -Infinity;
      const first = { teeth: 18, x: -U * 0.12, y: H * 0.5 - U * 0.3, a: 0, w: 0.55, spokes: 6 };
      let gears = [first];
      while (reach < W + U * 0.2 && i < 9) {
        const up = i % 2 === 0;
        specs.push({ teeth: [13, 16, 12, 17, 14, 15][i % 6], angle: up ? 28 + rng() * 10 : -32 - rng() * 10, spokes: 4 + (i % 3) });
        gears = train(m, first, specs);
        const last = gears[gears.length - 1];
        reach = last.x - last.r;
        i++;
      }
      // a second train further back, grey and turning the other way
      const back = train(m * 0.8, { teeth: 20, x: W * 0.15, y: H * 0.5 + U * 0.52, a: 0.3, w: -0.4, spokes: 8, style: 'ring' }, [
        { teeth: 14, angle: -40, spokes: 5 },
        { teeth: 18, angle: 20, spokes: 6, style: 'ring' },
        { teeth: 12, angle: -35, spokes: 4 },
      ]);
      const toPath = (g, mm) => {
        g.path = new Path2D(gearD({ teeth: g.teeth, m: mm, style: g.style, spokes: g.spokes }));
        const rr = seeded(g.teeth * 97);
        g.specks = Array.from({ length: 26 }, () => ({ a: rr() * TAU, d: Math.sqrt(rr()) * g.r, s: g.r * (0.03 + rr() * 0.09) }));
        return g;
      };
      return { front: gears.map(g => toPath(g, m)), back: back.map(g => toPath(g, m * 0.8)) };
    }

    function drawGearShot(T) {
      const u = (T - 9) / (T_END - 9);
      const cx = W * 0.55, cy = H * 0.5;
      const bg = c.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) * 0.6);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.3, '#eeedf6');
      bg.addColorStop(0.68, '#a6a2c6');
      bg.addColorStop(1, '#4b4772');
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      const time = T - 9;
      // the camera pushes in a little, then the gears rush past at the end
      const push = 1 + 0.06 * u + Math.pow(clamp01((T - 10.6) / 0.6), 2) * 0.5;
      c.save();
      c.translate(cx, cy);
      c.scale(push, push);
      c.translate(-cx, -cy);
      const draw = (g, fill, speckle) => {
        c.save();
        c.translate(g.x, g.y);
        c.rotate(g.a + g.w * time);
        c.fillStyle = fill;
        c.fill(g.path, 'evenodd');
        if (speckle) {
          c.clip(g.path, 'evenodd');
          c.fillStyle = 'rgba(150,146,178,.22)';
          for (const s of g.specks) { c.beginPath(); c.arc(Math.cos(s.a) * s.d, Math.sin(s.a) * s.d, s.s, 0, TAU); c.fill(); }
        }
        c.restore();
      };
      c.globalAlpha = 0.55;
      shot.back.forEach(g => draw(g, '#57537a', false));
      c.globalAlpha = 1;
      c.restore();
      // the front gears go on their own layer so the grunge only lands on them
      const L = shotLayer.getContext('2d');
      L.setTransform(1, 0, 0, 1, 0, 0);
      L.clearRect(0, 0, shotLayer.width, shotLayer.height);
      L.setTransform(dpr, 0, 0, dpr, 0, 0);
      L.translate(cx, cy);
      L.scale(push, push);
      L.translate(-cx, -cy);
      shot.front.forEach(g => {
        L.save();
        L.translate(g.x, g.y);
        L.rotate(g.a + g.w * time);
        L.fillStyle = '#181a2b';
        L.fill(g.path, 'evenodd');
        L.restore();
      });
      L.setTransform(dpr, 0, 0, dpr, 0, 0);
      L.globalCompositeOperation = 'source-atop';
      const pat = L.createPattern(grungeTile('light'), 'repeat');
      // the texture shifts a little on every 1/8 s frame, like a flickering print
      const step = Math.floor(T * 8);
      if (pat.setTransform) pat.setTransform(new DOMMatrix().translate((step * 137) % 640, (step * 71) % 640));
      L.fillStyle = pat;
      L.fillRect(0, 0, W, H);
      // a second, offset pass: heavier wear, like the opening's photocopied gears
      if (pat.setTransform) pat.setTransform(new DOMMatrix().translate((step * 53 + 311) % 640, (step * 97 + 173) % 640).rotate(90));
      L.fillRect(0, 0, W, H);
      L.globalCompositeOperation = 'source-over';
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(shotLayer, 0, 0);
      c.restore();
    }

    // shift a couple of horizontal bands sideways (the digital jitter between cuts)
    function jitter(rng, bands, amount) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < bands; i++) {
        const y = Math.floor(rng() * cv.height), h = Math.floor((8 + rng() * 60) * dpr), dx = Math.round((rng() - 0.5) * amount * dpr);
        c.drawImage(cv, 0, y, cv.width, h, dx, y, cv.width, h);
      }
      c.restore();
    }

    /* ----- one frame ----- */
    function frame(T) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      const step = Math.floor(T * 8); // the opening's cuts move in 1/8 s frames
      const rng = seeded(step * 7919 + 13);
      const tcx = title.x + title.w / 2, tcy = title.y + title.h / 2;

      if (T < 1.1) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); return; }

      if (T < 7) {
        c.fillStyle = PAPER;
        c.fillRect(0, 0, W, H);
      }

      if (T < 2.05) {
        // stuttering in: splatters and a torn title that jumps around
        const k = Math.floor((T - 1.1) * 8);
        if (k === 0) {
          glitchTitle(tcx + (rng() - 0.5) * 90, title.y - H * 0.12, 1, rng);
          glitchTitle(tcx + 40 + rng() * 40, title.y - H * 0.08, 0.9, rng, 0.7);
          splatters(rng, 10, 0.35);
        } else if (k < 3) {
          splatters(rng, 26, 0.5);
        } else {
          splatters(rng, 8, 0.35);
          glitchTitle(tcx + (rng() - 0.5) * 140, tcy, 1 - (k - 3) * 0.14, rng);
        }
        return;
      }
      if (T < 2.9) { glitchTitle(tcx, tcy, 0, seeded(1)); return; }
      if (T < 3.35) {
        // heavier ink, thicker strokes, sliding left and right
        const dx = (Math.floor((T - 2.9) * 8) % 2 ? 1 : -1) * (20 + rng() * 50);
        glitchTitle(tcx + dx, tcy, 0.85, rng);
        glitchTitle(tcx + dx + 1.5, tcy + 1, 0.5, rng, 0.8);
        return;
      }

      if (T < 7) {
        // the title erodes while lines and the blueprint take over
        const fade = 1 - clamp01((T - 4.4) / 1.0);
        if (fade > 0) glitchTitle(tcx, tcy, clamp01((T - 3.35) * 0.45), rng, fade);
        drawConstruction(T);
        drawBlueprint(T);
        drawStain(clamp01((T - 6.2) / 0.8));
        if (T > 5 && rng() < 0.5) jitter(rng, 1 + Math.floor(rng() * 2), 60);
        if (T > 3.75 && T < 5 && rng() < 0.3) jitter(rng, 1, 30);
        return;
      }

      if (T < 9) {
        // the ink burst: zoom blur outwards from a dark core, tinted indigo
        if (!snap) {
          snap = document.createElement('canvas');
          snap.width = cv.width;
          snap.height = cv.height;
          snap.getContext('2d').drawImage(cv, 0, 0);
          core = scribbleLayer(Math.min(W, H) * 0.5, dpr, 7919, small ? 1100 : 1900);
          core2 = scribbleLayer(Math.min(W, H) * 0.3, dpr, 104729, small ? 500 : 800);
        }
        const u = (T - 7) / 2;
        const cx = W * 0.52, cy = H * 0.5;
        c.fillStyle = PAPER;
        c.fillRect(0, 0, W, H);
        const copies = small ? 6 : 9;
        const zoom = 0.12 + ease(u) * 1.1;
        for (let k = 0; k < copies; k++) {
          const s = 1 + zoom * (k / (copies - 1));
          c.save();
          c.globalAlpha = k === 0 ? 0.85 : 0.13;
          c.translate(cx, cy);
          c.rotate(u * 0.05 * (k / copies));
          c.scale(s, s);
          c.drawImage(snap, -cx, -cy, W, H);
          c.restore();
        }
        // radiating streaks
        const D = Math.hypot(W, H) * 0.6;
        c.lineCap = 'round';
        for (const s of streaks) {
          const r1 = (s.r0 + u * s.v) * D, r2 = r1 + s.len * D * (0.5 + u);
          c.strokeStyle = s.navy ? 'rgba(38,36,90,.55)' : 'rgba(22,21,29,.5)';
          c.lineWidth = s.w;
          c.beginPath();
          c.moveTo(cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1);
          c.lineTo(cx + Math.cos(s.a) * r2, cy + Math.sin(s.a) * r2);
          c.stroke();
        }
        // the dark core: a dense scribble that grows out of the middle
        // it never sits still: the core turns, an inner scribble counter-rotates,
        // gear outlines spin in the centre and fresh strokes flicker every 1/12 s
        const R0 = core.size / 2;
        const grow = (0.4 + 0.8 * ease(u * 1.3)) * (1 + 0.03 * Math.sin(T * 9));
        const layer = (L, sc, ang, alpha) => {
          const r = L.size / 2;
          c.save();
          c.globalAlpha = alpha;
          c.translate(cx, cy);
          c.rotate(ang);
          c.scale(sc, sc);
          c.drawImage(L.cv, -r, -r, r * 2, r * 2);
          c.restore();
        };
        const t7 = T - 7;
        for (let k = 2; k >= 1; k--) layer(core, grow * (1 + k * 0.07 * (0.5 + u)), -t7 * 0.35 * k, 0.14);
        layer(core, grow, t7 * 0.5 + 0.06 * Math.sin(T * 5), 1);
        layer(core2, grow, -t7 * 1.4, 0.85);
        const Rc = R0 * grow;
        c.save();
        c.translate(cx, cy);
        c.lineWidth = 1.4;
        gearsMid.forEach((g, i) => {
          c.save();
          c.rotate(t7 * g.w);
          c.scale(Rc / 100, Rc / 100);
          c.strokeStyle = i % 2 ? 'rgba(38,36,90,.75)' : 'rgba(14,13,22,.8)';
          c.lineWidth = 1.4 / (Rc / 100);
          c.stroke(g.path);
          c.restore();
        });
        const flick = seeded(Math.floor(T * 12) * 131 + 7);
        c.lineCap = 'round';
        for (let i = 0; i < (small ? 26 : 44); i++) {
          const a = flick() * TAU, d = Rc * 0.62 * Math.pow(flick(), 0.8);
          const x = Math.cos(a) * d, y = Math.sin(a) * d;
          c.strokeStyle = flick() < 0.35 ? 'rgba(38,36,90,.8)' : 'rgba(10,10,18,.75)';
          c.lineWidth = 0.6 + flick() * 1.8;
          c.beginPath();
          if (flick() < 0.6) {
            const ang = flick() * TAU, len = Rc * (0.05 + flick() * 0.35);
            c.moveTo(x, y);
            c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
          } else {
            const r = Rc * (0.03 + flick() * 0.18), a0 = flick() * TAU;
            c.arc(x, y, r, a0, a0 + 1 + flick() * 4);
          }
          c.stroke();
        }
        c.restore();
        c.globalAlpha = 1;
        // indigo tint, light enough to keep the lines crisp
        c.save();
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = `rgba(206,202,240,${0.2 + 0.3 * u})`;
        c.fillRect(0, 0, W, H);
        c.restore();
        // flash to white into the next cut
        const flash = clamp01((T - 8.72) / 0.28);
        if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash})`; c.fillRect(0, 0, W, H); }
        if (rng() < 0.35) jitter(rng, 1, 80);
        return;
      }

      // the gear shot
      drawGearShot(T);
      if (T < 9.14 || (T > 10.0 && T < 10.08)) jitter(rng, 3, 120);
    }

    /* ----- run it ----- */
    setup();
    let raf = 0;
    let done = false;
    let audioOn = false;
    const t0 = performance.now();
    const SFX = window.SFX;
    let release;
    window.openingGate = new Promise(r => { release = r; });

    const loop = now => {
      if (done) return;
      const T = (now - t0) / 1000;
      if (SFX && !audioOn) {
        if (SFX.enabled && !SFX.waiting) audioOn = SFX.opening(T) !== false;
        hint.hidden = audioOn || !SFX.enabled || !SFX.waiting || T > 9;
      }
      frame(T);
      if (T >= T_END) finish(false);
      else raf = requestAnimationFrame(loop);
    };

    function finish(skipped) {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      if (SFX && SFX.openingEnd) SFX.openingEnd(skipped ? 0.35 : 1.8);
      removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onResize);
      o.classList.add('out');
      release();
      setTimeout(() => { o.remove(); if (opening === o) opening = null; }, 650);
    }
    const onKey = e => { if (!['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) finish(true); };
    const onResize = () => setup();
    o.querySelector('.op-skip').addEventListener('click', e => { e.stopPropagation(); finish(true); });
    // a click turns the sound on while the browser is waiting for one; otherwise it skips
    o.addEventListener('click', () => { if (!(SFX && SFX.enabled && (SFX.waiting || SFX.justStarted))) finish(true); });
    addEventListener('keydown', onKey, true);
    addEventListener('resize', onResize);
    raf = requestAnimationFrame(loop);
  }

  /* ---------- boot ---------- */
  buildWorld();
  const maybeOpen = fromSwitch => {
    if (!isSteins()) return;
    if (fromSwitch) { playOpening(); return; }
    try {
      if (sessionStorage.getItem('sg-opening-seen')) return;
      sessionStorage.setItem('sg-opening-seen', '1');
    } catch (e) { /* storage blocked: just play it */ }
    playOpening();
  };
  // switching to the theme always plays the opening (page-load theme events have changed: false)
  document.addEventListener('theme-change', e => {
    if (e.detail.changed && e.detail.theme === 'steins') maybeOpen(true);
  });
  maybeOpen(false);
})();
