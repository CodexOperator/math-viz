// js/motion/paint.js — the painter the scenes draw with. It turns plane coordinates ([re, im] pairs) into canvas
// pixels, in one or two panels, in the house colours. A scene never touches pixels itself, so the same draw() gives a
// full-size frame, a zoomed frame and a small poster.
//
//   const g = createPainter(ctx2d, widthCss, heightCss, { mini, zoom });
//   g.panel(0, 2, { c: [0, 0], r: 2 }, 'z');      a square-scaled plane: centre c, r units visible each way
//   g.panel(1, 2, { x: [0, 4], y: [0, 3] });      a graph box: its own scale on each axis
//   g.axes(); g.arrow(a, b, { color: 'cart' }); g.circle(c, r, { color: 'polar', fill: true }); g.label(z, 'z₀');
//   g.end();
// Colours are token names without the dashes ('cart', 'polar', 'input', 'output', 'seam', 'bad', 'text', 'muted').
import { cssVar } from '../core/theme.js';

const TOKENS = { bg: '--bg', surface: '--surface', surface2: '--surface-2', text: '--text', muted: '--text-muted', border: '--border',
  strong: '--border-strong', cart: '--cart', polar: '--polar', input: '--input', output: '--output', seam: '--seam', bad: '--bad',
  ok: '--ok', warn: '--warn', t0: '--t0', t1: '--t1', accent: '--accent' };
const FALLBACK = { bg: [246, 243, 236], surface: [255, 255, 255], surface2: [236, 232, 222], text: [26, 34, 48], muted: [81, 91, 108],
  border: [216, 210, 196], strong: [117, 125, 141], cart: [11, 99, 173], polar: [168, 67, 0], input: [0, 110, 83], output: [157, 58, 138],
  seam: [107, 115, 132], bad: [179, 38, 30], ok: [38, 112, 42], warn: [132, 91, 0], t0: [16, 26, 48], t1: [109, 131, 166], accent: [47, 62, 92] };

let pal = null;
// Call when the theme changes: the next frame reads the tokens again.
export function resetPalette() { pal = null; }

function parseColor(str) {
  const s = String(str || '').trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return [...m[1]].map((ch) => parseInt(ch + ch, 16));
  m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}
function palette() {
  if (pal) return pal;
  pal = {};
  for (const [name, token] of Object.entries(TOKENS)) pal[name] = parseColor(cssVar(token)) || FALLBACK[name];
  return pal;
}
const rgbOf = (name) => palette()[name] || parseColor(name) || palette().text;
export function color(name, alpha = 1) {
  const [r, g, b] = rgbOf(name);
  return alpha >= 1 ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${Math.max(0, alpha).toFixed(3)})`;
}
// The house time ramp: the base colour pulled toward dark at u = 0 and toward bright at u = 1.
export function rampColor(name, u, alpha = 1) {
  const p = palette();
  const b = rgbOf(name);
  const k = Math.max(0, Math.min(1, u));
  const mixc = (i) => b[i] * 0.55 + (p.t0[i] + (p.t1[i] - p.t0[i]) * k) * 0.45;
  return `rgba(${mixc(0) | 0},${mixc(1) | 0},${mixc(2) | 0},${alpha.toFixed(3)})`;
}

function niceStep(span) {
  const raw = span / 5;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
}

export function createPainter(c, w, h, opts = {}) {
  const mini = !!opts.mini;
  const zoom = opts.zoom && opts.zoom.amount > 0.001 && opts.zoom.focus ? opts.zoom : null;
  const lw = mini ? 0.9 : 1;
  const fontFamily = opts.font || 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  let P = null;
  let open = false;

  const X = (x) => P.ox + x * P.sx;
  const Y = (y) => P.oy - y * P.sy;
  const stroke = (o = {}, defColor = 'text', defWidth = 2) => {
    c.strokeStyle = color(o.color || defColor, o.alpha == null ? 1 : o.alpha);
    c.lineWidth = (o.width == null ? defWidth : o.width) * lw;
    c.setLineDash(o.dash ? o.dash.map((d) => d * lw) : []);
    c.lineCap = o.cap || 'round';
    c.lineJoin = 'round';
  };
  const head = (x0, y0, x1, y1, size, col) => {
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (d < 2.5) return;
    const s = Math.min(size, d * 0.6);
    const ux = (x1 - x0) / d;
    const uy = (y1 - y0) / d;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x1 - ux * s - uy * s * 0.5, y1 - uy * s + ux * s * 0.5);
    c.lineTo(x1 - ux * s + uy * s * 0.5, y1 - uy * s - ux * s * 0.5);
    c.closePath();
    c.fill();
  };

  const g = {
    w, h, mini, ctx: c,
    // Start a panel. i of n; frame is { c, r } (square scale) or { x: [a, b], y: [c, d] } (a graph box).
    panel(i, n, frame, title) {
      if (open) c.restore();
      const wide = w >= h * 1.15;
      const gap = n > 1 ? (mini ? 3 : 8) : 0;
      let x0 = 0, y0 = 0, pw = w, ph = h;
      if (n > 1 && wide) { pw = (w - gap * (n - 1)) / n; x0 = i * (pw + gap); }
      else if (n > 1) { ph = (h - gap * (n - 1)) / n; y0 = i * (ph + gap); }
      c.save();
      open = true;
      c.beginPath();
      if (c.roundRect) c.roundRect(x0, y0, pw, ph, mini ? 3 : 8); else c.rect(x0, y0, pw, ph);
      c.clip();
      c.fillStyle = color('surface');
      c.fillRect(x0, y0, pw, ph);
      if (n > 1) { c.strokeStyle = color('border'); c.lineWidth = 1; c.setLineDash([]); c.strokeRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1); }
      P = { i, x0, y0, w: pw, h: ph, uniform: !frame.x };
      if (frame.x) {
        const padL = mini ? 3 : 30, padR = mini ? 3 : 12, padT = mini ? 3 : 14, padB = mini ? 3 : 22;
        P.sx = (pw - padL - padR) / (frame.x[1] - frame.x[0]);
        P.sy = (ph - padT - padB) / (frame.y[1] - frame.y[0]);
        P.ox = x0 + padL - frame.x[0] * P.sx;
        P.oy = y0 + ph - padB + frame.y[0] * P.sy;
        P.box = frame;
      } else {
        let ctr = frame.c || [0, 0];
        let r = frame.r || 2;
        if (zoom && (zoom.focus.panel || 0) === i) {
          const a = zoom.amount;
          ctr = [ctr[0] + (zoom.focus.at[0] - ctr[0]) * a, ctr[1] + (zoom.focus.at[1] - ctr[1]) * a];
          r = r * Math.pow(Math.max(0.02, zoom.focus.r / r), a);
        }
        const s = (Math.min(pw, ph) * (mini ? 0.94 : 0.9)) / (2 * r);
        P.sx = s; P.sy = s;
        P.ox = x0 + pw / 2 - ctr[0] * s;
        P.oy = y0 + ph / 2 + ctr[1] * s;
        P.c = ctr; P.r = r;
      }
      P.titled = !!title && !mini;
      if (title && !mini) {
        c.font = `700 11px ${fontFamily}`;
        c.fillStyle = color('muted');
        c.textAlign = 'left';
        c.textBaseline = 'top';
        c.fillText(title, x0 + 8, y0 + 6);
      }
      g.unit = P.sx;
      return g;
    },
    frame(frame, title) { return g.panel(0, 1, frame, title); },
    end() { if (open) { c.restore(); open = false; } },
    px(z) { return [X(z[0]), Y(z[1])]; },
    // Plane bounds that are on screen in the current panel.
    bounds() { return { x0: (P.x0 - P.ox) / P.sx, x1: (P.x0 + P.w - P.ox) / P.sx, y0: (P.oy - P.y0 - P.h) / P.sy, y1: (P.oy - P.y0) / P.sy }; },

    axes(o = {}) {
      const b = g.bounds();
      const grid = o.grid !== false && !mini;
      // A square-scaled plane has one step; a graph box has one per axis.
      const stepX = o.step || o.stepX || niceStep(P.uniform ? Math.min(b.x1 - b.x0, b.y1 - b.y0) : b.x1 - b.x0);
      const stepY = P.uniform ? stepX : o.stepY || niceStep(b.y1 - b.y0);
      if (grid) {
        c.strokeStyle = color('border', 0.55);
        c.lineWidth = 1;
        c.setLineDash([]);
        c.beginPath();
        for (let x = Math.ceil(b.x0 / stepX) * stepX; x <= b.x1; x += stepX) { c.moveTo(Math.round(X(x)) + 0.5, P.y0); c.lineTo(Math.round(X(x)) + 0.5, P.y0 + P.h); }
        for (let y = Math.ceil(b.y0 / stepY) * stepY; y <= b.y1; y += stepY) { c.moveTo(P.x0, Math.round(Y(y)) + 0.5); c.lineTo(P.x0 + P.w, Math.round(Y(y)) + 0.5); }
        c.stroke();
      }
      c.strokeStyle = color('strong', mini ? 0.5 : 0.8);
      c.lineWidth = 1;
      c.beginPath();
      if (o.x !== false) { c.moveTo(P.x0, Math.round(Y(0)) + 0.5); c.lineTo(P.x0 + P.w, Math.round(Y(0)) + 0.5); }
      if (o.y !== false) { c.moveTo(Math.round(X(0)) + 0.5, P.y0); c.lineTo(Math.round(X(0)) + 0.5, P.y0 + P.h); }
      c.stroke();
      if (mini || o.ticks === false) return g;
      c.font = `500 10px ${fontFamily}`;
      c.fillStyle = color('muted');
      c.textBaseline = 'top';
      c.textAlign = 'center';
      const fmt = (v) => String(Number(v.toFixed(6))).replace('-', '−');
      const everyX = Math.abs(stepX * P.sx) < 26 ? 2 : 1;
      const everyY = Math.abs(stepY * P.sy) < 16 ? 2 : 1;
      for (let x = Math.ceil(b.x0 / stepX) * stepX; x <= b.x1; x += stepX) {
        if (Math.abs(x) < stepX / 2 || (Math.round(x / stepX) % everyX)) continue;
        const yy = Math.min(Math.max(Y(0) + 3, P.y0 + 2), P.y0 + P.h - 13);
        c.fillText(o.xfmt ? o.xfmt(x) : fmt(x), X(x), yy);
      }
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      const imag = !(o.imag === false || (!P.uniform && o.imag !== true));
      for (let y = Math.ceil(b.y0 / stepY) * stepY; y <= b.y1; y += stepY) {
        if (Math.abs(y) < stepY / 2 || (Math.round(y / stepY) % everyY)) continue;
        if (Y(y) < P.y0 + 8 || Y(y) > P.y0 + P.h - 8) continue;
        const xx = Math.min(Math.max(X(0) - 4, P.x0 + 20), P.x0 + P.w - 2);
        c.fillText(o.yfmt ? o.yfmt(y) : (imag ? `${fmt(y) === '1' ? '' : fmt(y) === '−1' ? '−' : fmt(y)}i` : fmt(y)), xx, Y(y));
      }
      return g;
    },

    line(a, b, o) {
      stroke(o);
      c.beginPath();
      c.moveTo(X(a[0]), Y(a[1]));
      c.lineTo(X(b[0]), Y(b[1]));
      c.stroke();
      return g;
    },
    arrow(a, b, o = {}) {
      const x0 = X(a[0]), y0 = Y(a[1]), x1 = X(b[0]), y1 = Y(b[1]);
      const d = Math.hypot(x1 - x0, y1 - y0);
      if (d < 0.6) return g;
      stroke(o);
      const size = (o.head || 8) * lw;
      const cut = Math.min(size * 0.7, d * 0.5);
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1 - ((x1 - x0) / d) * cut, y1 - ((y1 - y0) / d) * cut);
      c.stroke();
      head(x0, y0, x1, y1, size, color(o.color || 'text', o.alpha == null ? 1 : o.alpha));
      return g;
    },
    // A polyline through plane points. o.close closes it, o.fill fills it (alpha o.fillAlpha), o.arrow puts a head at the end.
    path(pts, o = {}) {
      if (!pts || pts.length < 2) return g;
      c.beginPath();
      let pen = false;
      for (const p of pts) {
        if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) { pen = false; continue; }
        const x = X(p[0]), y = Y(p[1]);
        if (Math.abs(x) > 1e5 || Math.abs(y) > 1e5) { pen = false; continue; }
        if (pen) c.lineTo(x, y); else c.moveTo(x, y);
        pen = true;
      }
      if (o.close) c.closePath();
      if (o.fill) { c.fillStyle = color(o.fill === true ? o.color || 'text' : o.fill, o.fillAlpha == null ? 0.14 : o.fillAlpha); c.fill(); }
      if (o.width !== 0) { stroke(o); c.stroke(); }
      if (o.arrow && pts.length > 1) {
        const b = pts[pts.length - 1];
        let k = pts.length - 2;
        while (k > 0 && Math.hypot(X(pts[k][0]) - X(b[0]), Y(pts[k][1]) - Y(b[1])) < 4) k--;
        head(X(pts[k][0]), Y(pts[k][1]), X(b[0]), Y(b[1]), (o.head || 8) * lw, color(o.color || 'text', o.alpha == null ? 1 : o.alpha));
      }
      return g;
    },
    circle(ctr, r, o = {}) {
      if (!(r > 0)) return g;
      c.beginPath();
      c.arc(X(ctr[0]), Y(ctr[1]), r * P.sx, 0, 2 * Math.PI);
      if (o.fill) { c.fillStyle = color(o.fill === true ? o.color || 'polar' : o.fill, o.fillAlpha == null ? 0.12 : o.fillAlpha); c.fill(); }
      if (o.width !== 0) { stroke(o, 'polar'); c.stroke(); }
      return g;
    },
    // An arc from angle a0 to a1 (radians, counterclockwise positive, may exceed 2π). o.pxr gives the radius in pixels.
    arc(ctr, r, a0, a1, o = {}) {
      const R = o.pxr ? o.pxr : r * P.sx;
      if (Math.abs(a1 - a0) < 1e-6 || !(R > 0)) return g;
      const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * 12));
      stroke(o, 'polar');
      c.beginPath();
      let lx = 0, ly = 0, px = 0, py = 0;
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n;
        const rr = o.spiral ? R + o.spiral * (a - a0) : R;
        const x = X(ctr[0]) + rr * Math.cos(a), y = Y(ctr[1]) - rr * Math.sin(a);
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        px = lx; py = ly; lx = x; ly = y;
      }
      c.stroke();
      if (o.arrow && R * Math.abs(a1 - a0) > 7) head(px, py, lx, ly, (o.head || 7) * lw, color(o.color || 'polar', o.alpha == null ? 1 : o.alpha));
      return g;
    },
    dot(z, o = {}) {
      const r = (o.r || 4.5) * (mini ? 0.75 : 1);
      const x = X(z[0]), y = Y(z[1]);
      if (o.halo !== false && !mini) { c.fillStyle = color('surface', 0.9); c.beginPath(); c.arc(x, y, r + 1.6, 0, 2 * Math.PI); c.fill(); }
      c.fillStyle = color(o.color || 'text', o.alpha == null ? 1 : o.alpha);
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.fill();
      if (o.label) g.label(z, o.label, { color: o.color, ...o.at });
      return g;
    },
    ring(z, o = {}) {
      stroke(o, 'output', 2);
      c.beginPath();
      c.arc(X(z[0]), Y(z[1]), (o.r || 7) * (mini ? 0.75 : 1), 0, 2 * Math.PI);
      c.stroke();
      return g;
    },
    cross(z, o = {}) {
      const s = (o.size || 6) * (mini ? 0.7 : 1);
      const x = X(z[0]), y = Y(z[1]);
      stroke({ color: o.color || 'bad', width: o.width || 2.6, alpha: o.alpha });
      c.beginPath();
      c.moveTo(x - s, y - s); c.lineTo(x + s, y + s);
      c.moveTo(x - s, y + s); c.lineTo(x + s, y - s);
      c.stroke();
      if (o.label) g.label(z, o.label, { color: o.color || 'bad', ...o.at });
      return g;
    },
    // A word at a plane point. Skipped on posters.
    label(z, text, o = {}) {
      if (mini || text == null || text === '') return g;
      const size = o.size || 12;
      c.font = `${o.weight || 600} ${size}px ${fontFamily}`;
      c.textAlign = o.align || 'left';
      c.textBaseline = o.base || 'alphabetic';
      let x = X(z[0]) + (o.dx == null ? 8 : o.dx);
      let y = Y(z[1]) + (o.dy == null ? -8 : o.dy);
      const tw = c.measureText(text).width;
      const left = c.textAlign === 'left' ? x : c.textAlign === 'center' ? x - tw / 2 : x - tw;
      if (left < P.x0 + 3) x += P.x0 + 3 - left;
      if (left + tw > P.x0 + P.w - 3) x -= left + tw - (P.x0 + P.w - 3);
      y = Math.max(P.y0 + size + 1, Math.min(P.y0 + P.h - 4, y));
      // A soft plate behind the words so axis numbers never show through them.
      const mw = c.measureText(text).width;
      const bx = c.textAlign === 'right' ? x - mw : c.textAlign === 'center' ? x - mw / 2 : x;
      const by = c.textBaseline === 'bottom' ? y - size - 1 : c.textBaseline === 'middle' ? y - size / 2 - 1 : y - 2;
      c.fillStyle = color('surface', 0.86);
      c.fillRect(bx - 3, by, mw + 6, size + 4);
      c.fillStyle = color(o.color || 'text', o.alpha == null ? 1 : o.alpha);
      c.fillText(text, x, y);
      return g;
    },
    // A word pinned to the panel: fx, fy are fractions of the panel (0, 0 = top left). Skipped on posters.
    note(fx, fy, text, o = {}) {
      if (mini || !text) return g;
      let size = o.size || 12;
      c.font = `${o.weight || 600} ${size}px ${fontFamily}`;
      const tw = c.measureText(text).width;
      if (tw > P.w - 16) { size = Math.max(8.5, (size * (P.w - 16)) / tw); c.font = `${o.weight || 600} ${size}px ${fontFamily}`; }
      c.textAlign = o.align || (fx > 0.66 ? 'right' : fx > 0.33 ? 'center' : 'left');
      c.textBaseline = fy > 0.66 ? 'bottom' : fy > 0.33 ? 'middle' : 'top';
      const x = P.x0 + 8 + (P.w - 16) * fx;
      const y = P.y0 + 6 + (P.h - 12) * fy + (P.titled && fy < 0.34 ? 15 : 0);
      // A soft plate behind the words so axis numbers never show through them.
      const mw = c.measureText(text).width;
      const bx = c.textAlign === 'right' ? x - mw : c.textAlign === 'center' ? x - mw / 2 : x;
      const by = c.textBaseline === 'bottom' ? y - size - 1 : c.textBaseline === 'middle' ? y - size / 2 - 1 : y - 2;
      c.fillStyle = color('surface', 0.86);
      c.fillRect(bx - 3, by, mw + 6, size + 4);
      c.fillStyle = color(o.color || 'text', o.alpha == null ? 1 : o.alpha);
      c.fillText(text, x, y);
      return g;
    },
    // A horizontal bar pinned to the panel: from fraction fx across, at fraction fy down, `frac` of the panel wide.
    bar(fx, fy, frac, o = {}) {
      const x = P.x0 + 8 + (P.w - 16) * fx;
      const y = P.y0 + 6 + (P.h - 12) * fy;
      const len = (P.w - 16) * Math.max(0, frac);
      const th = (o.th || 7) * (mini ? 0.6 : 1);
      c.fillStyle = color(o.color || 'text', o.alpha == null ? 1 : o.alpha);
      c.beginPath();
      if (c.roundRect) c.roundRect(x, y - th / 2, Math.max(len, 0.5), th, th / 2); else c.rect(x, y - th / 2, len, th);
      c.fill();
      return g;
    },
    // The graph of a real function y = f(x) over [a, b].
    graph(f, a, b, o = {}) {
      const n = o.n || 120;
      const pts = [];
      for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; const y = f(x); pts.push(Number.isFinite(y) && Math.abs(y) < 1e6 ? [x, y] : null); }
      return g.path(pts, o);
    },
    // The area between a graph and the x axis from a to b.
    area(f, a, b, o = {}) {
      if (!(b > a)) return g;
      const n = o.n || 80;
      const pts = [[a, 0]];
      for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; pts.push([x, f(x)]); }
      pts.push([b, 0]);
      return g.path(pts, { close: true, fill: o.color || 'input', fillAlpha: o.alpha == null ? 0.22 : o.alpha, width: 0 });
    },
    // The dashed seam along a ray from the origin (default: the negative real axis).
    seam(angle = Math.PI, o = {}) {
      const b = g.bounds();
      const far = Math.hypot(b.x1 - b.x0, b.y1 - b.y0);
      return g.line(o.from || [0, 0], [far * Math.cos(angle) + (o.from ? o.from[0] : 0), far * Math.sin(angle) + (o.from ? o.from[1] : 0)], { color: 'seam', width: 2, dash: [6, 5], ...o });
    },
  };
  return g;
}

// One frame of a scene on a 2D context that is already scaled to CSS pixels.
export function renderScene(scene, c, w, h, t, preset, opts = {}) {
  c.clearRect(0, 0, w, h);
  const g = createPainter(c, w, h, opts);
  try { scene.draw(g, Math.max(0, Math.min(scene.duration, t)), preset); } finally { g.end(); }
}
