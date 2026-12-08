// js/map/paint.js — the map's one drawing surface: a canvas the engine paints every circle, hull, line, arrowhead,
// count, label and face on, instead of hundreds of SVG and HTML elements. No dependencies.
//
// Why Canvas 2D and not WebGL: a full map is about 500 discs, 100 to 900 curves and 200 small faces. Measured in
// Chrome, the 2D canvas draws that in 2 to 5 ms; the old cost was the browser's own painting of SVG and HTML. The 2D
// context also takes colours exactly as CSS computes them (color-mix, oklch, the theme's custom properties), dashes
// and text, which a shader would have to re-implement. The engine hands this file plain numbers, so a WebGL painter
// with the same methods could replace it without touching the engine.
//
// How it looks is still decided by CSS. Every distinct set of class names a circle can carry (.mp-c.d2.is-sel, a
// station's own .s-open, ...) is given once to a hidden probe element inside the frame; what the browser computes for
// it (fill, stroke, width, dashes, opacity) is remembered and used for every circle with those classes. A change of
// theme forgets what was remembered.
//
//   const p = createPainter(frame, { onStale })  -> null where there is no canvas (the checks' stand-in DOM)
//       onStale(): colours or fonts changed, or the canvas lost its memory and has it back: draw again
//   p.size(w, h) · p.begin() · p.ctx · p.dpr · p.atlas
//   p.skin(cls, tone) -> { fill, stroke, lw, dash, cap, a }      cls: the class string; tone: the inline style
//   p.disc(x, y, r, skin, alpha) · p.box(shape, skin, alpha) · p.path(d, skin, alpha, key)
//   p.curve(px, py, kx, ky, qx, qy, color, width, alpha, dash) · p.poly(pts, color, alpha)
//   p.edgeTone(tone) -> colour · p.badge(x, y, n, tone) · p.pill(x, y, s, text, tone, alpha) -> { hw, hh }
//   p.ring(x, y, r)                                              the keyboard focus ring
//   p.destroy()
import { createAtlas } from './raster.js';

const CSS = `
.mp-canvas{position:absolute;left:0;top:0;display:block;pointer-events:none}
.mp-probe{position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none}
.mp-probe *{transition:none!important;animation:none!important}
`;
let styled = 0;
let styleEl = null;
const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const dashOf = (v) => (!v || v === 'none' ? null : String(v).split(/[\s,]+/).map((x) => num(x)).filter((x) => x >= 0));

export function createPainter(frame, { onStale = () => {} } = {}) {
  const doc = typeof document !== 'undefined' ? document : null;
  const canvas = doc ? doc.createElement('canvas') : null;
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: false });
  if (!ctx) return null;
  if (!styled++) { styleEl = doc.createElement('style'); styleEl.setAttribute('data-for', 'map-paint'); styleEl.textContent = CSS; doc.head.appendChild(styleEl); }
  canvas.className = 'mp-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const NS = 'http://www.w3.org/2000/svg';
  const probe = doc.createElement('div');
  probe.className = 'mp-probe';
  probe.setAttribute('aria-hidden', 'true');
  const psvg = doc.createElementNS(NS, 'svg');
  const pc = doc.createElementNS(NS, 'path');
  const pe = doc.createElementNS(NS, 'g');
  const pedge = doc.createElementNS(NS, 'path');
  const pn = doc.createElementNS(NS, 'g');
  const pnc = doc.createElementNS(NS, 'circle');
  const pnt = doc.createElementNS(NS, 'text');
  pe.setAttribute('class', 'mp-e'); pedge.setAttribute('class', 'mp-edge'); pn.setAttribute('class', 'mp-n');
  pe.append(pedge); pn.append(pnc, pnt); psvg.append(pc, pe, pn);
  const ppill = doc.createElement('div');
  ppill.className = 'mp-pill';
  probe.append(psvg, ppill);
  frame.append(canvas, probe);
  const csC = getComputedStyle(pc);
  const csE = getComputedStyle(pedge);
  const csNc = getComputedStyle(pnc);
  const csNt = getComputedStyle(pnt);
  const csP = getComputedStyle(ppill);
  const csF = getComputedStyle(frame);

  // A colour as CSS computed it (oklch, color-mix, color(srgb ...)) is turned once into '#rrggbb' and an alpha: the
  // canvas takes a hex colour more than twice as fast as it parses the long forms, 1000 times a frame.
  const one = doc.createElement('canvas');
  one.width = one.height = 1;
  const octx = one.getContext('2d', { willReadFrequently: true });
  const hexes = new Map();
  const hex = (c) => {
    let v = hexes.get(c);
    if (v) return v;
    octx.clearRect(0, 0, 1, 1);
    octx.fillStyle = '#000'; octx.fillStyle = c;
    octx.fillRect(0, 0, 1, 1);
    const d = octx.getImageData(0, 0, 1, 1).data;
    const a = d[3] / 255;
    // The canvas stores colour times alpha: divide it out again.
    const u = (x) => Math.min(255, Math.round(a > 0 ? x / a : 0)).toString(16).padStart(2, '0');
    v = { c: `#${u(d[0])}${u(d[1])}${u(d[2])}`, a };
    hexes.set(c, v);
    return v;
  };
  const atlas = createAtlas();
  const skins = new Map();
  const tones = new Map();
  const pills = new Map();
  const paths = new Map();
  let badge = null;
  let focusCol = '';
  let W = 1; let H = 1; let dpr = 1;
  const P = { ctx, canvas, atlas, dpr: 1 };

  function stale() { skins.clear(); tones.clear(); pills.clear(); hexes.clear(); badge = null; focusCol = ''; atlas.clear(); onStale(); }
  const mo = typeof MutationObserver === 'function' ? new MutationObserver(stale) : null;
  if (mo) mo.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style', 'data-contrast'] });
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  if (mq && mq.addEventListener) mq.addEventListener('change', stale);
  if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener('loadingdone', stale);
  const lost = (e) => e.preventDefault();
  const back = () => { atlas.clear(); onStale(); };
  canvas.addEventListener('contextlost', lost);
  canvas.addEventListener('contextrestored', back);

  P.size = (w, h) => {
    const d = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    if (w === W && h === H && d === dpr) return;
    W = w; H = h; dpr = d; P.dpr = d;
    canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(h * d));
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  };
  P.begin = () => { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.lineJoin = 'round'; ctx.setLineDash(NONE); dashNow = NONE; };

  P.skin = (cls, tone) => {
    const key = `${cls}|${tone}`;
    let s = skins.get(key);
    if (s) return s;
    pc.setAttribute('class', cls);
    pc.setAttribute('style', tone || '');
    const fill = csC.fill && csC.fill !== 'none' ? hex(csC.fill) : null;
    const stroke = csC.stroke && csC.stroke !== 'none' ? hex(csC.stroke) : null;
    s = { fill: fill && fill.a > 0 ? fill.c : null, fo: num(csC.fillOpacity, 1) * (fill ? fill.a : 1), stroke: stroke && stroke.a > 0 ? stroke.c : null, so: num(csC.strokeOpacity, 1) * (stroke ? stroke.a : 1),
      lw: num(csC.strokeWidth, 1), dash: dashOf(csC.strokeDasharray), cap: csC.strokeLinecap || 'butt', a: num(csC.opacity, 1) };
    skins.set(key, s);
    return s;
  };
  P.edgeTone = (tone) => {
    let c = tones.get(tone);
    if (!c) { pe.setAttribute('style', `--tone:${tone}`); c = hex(csE.stroke).c; tones.set(tone, c); }
    return c;
  };
  const NONE = [];
  let dashNow = NONE;
  const setDash = (d) => { d = d || NONE; if (d !== dashNow) { dashNow = d; ctx.setLineDash(d); } };
  const useSkin = (s, alpha) => {
    const a = alpha * s.a;
    if (s.fill) { ctx.globalAlpha = a * s.fo; ctx.fillStyle = s.fill; ctx.fill(); }
    if (s.stroke && s.lw > 0) { ctx.globalAlpha = a * s.so; ctx.strokeStyle = s.stroke; ctx.lineWidth = s.lw; ctx.lineCap = s.cap; setDash(s.dash); ctx.stroke(); }
  };
  P.disc = (x, y, r, s, alpha) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283185307179586); useSkin(s, alpha); };
  P.box = (b, s, alpha) => {
    const r = Math.min(b.r, b.hw, b.hh);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(b.x - b.hw, b.y - b.hh, 2 * b.hw, 2 * b.hh, r); else ctx.rect(b.x - b.hw, b.y - b.hh, 2 * b.hw, 2 * b.hh);
    useSkin(s, alpha);
  };
  // An outline given as an SVG path (the Mandelbrot arrangement's cardioid and backdrop): parsed once per string.
  P.path = (d, s, alpha, key) => {
    if (!d) return;
    let e = paths.get(key);
    if (!e || e.d !== d) { try { e = { d, p: new Path2D(d) }; } catch { return; } paths.set(key, e); if (paths.size > 600) paths.delete(paths.keys().next().value); }
    const a = alpha * s.a;
    if (s.fill) { ctx.globalAlpha = a * s.fo; ctx.fillStyle = s.fill; ctx.fill(e.p); }
    if (s.stroke && s.lw > 0) { ctx.globalAlpha = a * s.so; ctx.strokeStyle = s.stroke; ctx.lineWidth = s.lw; ctx.lineCap = s.cap; setDash(s.dash); ctx.stroke(e.p); }
  };
  P.curve = (px, py, kx, ky, qx, qy, color, width, alpha, dash, offset) => {
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(kx, ky, qx, qy);
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; setDash(dash); ctx.lineDashOffset = offset || 0;
    ctx.stroke();
    if (offset) ctx.lineDashOffset = 0;
  };
  P.poly = (pts, color, alpha) => {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fill();
  };
  // How many lines a thick line stands for.
  P.badge = (x, y, n, tone) => {
    if (!badge) badge = { fill: hex(csNc.fill).c, lw: num(csNc.strokeWidth, 1.2), text: hex(csNt.fill).c, font: `${csNt.fontWeight} 10px ${csNt.fontFamily}` };
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(x, y, 8.5, 0, 6.283185307179586);
    ctx.fillStyle = badge.fill; ctx.fill();
    ctx.strokeStyle = tone; ctx.lineWidth = badge.lw; setDash(null); ctx.stroke();
    ctx.fillStyle = badge.text; ctx.font = badge.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
    ctx.fillText(String(n), x, y + 0.5);
  };
  // The name on an open group's outline: a pill, centred on (x, y), scaled by s. Returns its half-size on screen.
  P.pill = (x, y, s, text, tone, alpha) => {
    const key = `${tone}|${text}`;
    let e = pills.get(key);
    if (!e) {
      ppill.setAttribute('style', tone || '');
      const font = `${csP.fontWeight} ${csP.fontSize} ${csP.fontFamily}`;
      ctx.font = font;
      if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
      const fs = num(csP.fontSize, 17);
      e = { font, w: ctx.measureText(text).width + 2 * num(csP.paddingLeft, 14) + 2 * num(csP.borderLeftWidth, 2), h: fs * 1.1 + 2 * num(csP.paddingTop, 5) + 2 * num(csP.borderTopWidth, 2), bw: num(csP.borderLeftWidth, 2), bg: csP.backgroundColor, border: csP.borderLeftColor, color: csP.color };
      pills.set(key, e);
    }
    const hw = (e.w * s) / 2; const hh = (e.h * s) / 2; const bw = e.bw * s;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - hw + bw / 2, y - hh + bw / 2, 2 * hw - bw, 2 * hh - bw, hh); else ctx.rect(x - hw, y - hh, 2 * hw, 2 * hh);
    ctx.fillStyle = e.bg; ctx.fill();
    ctx.strokeStyle = e.border; ctx.lineWidth = bw; setDash(null); ctx.stroke();
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = e.color; ctx.font = e.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
    ctx.fillText(text, 0, 1);
    ctx.restore();
    return { hw, hh };
  };
  P.ring = (x, y, r) => {
    if (!focusCol) focusCol = csF.getPropertyValue('--focus').trim() || '#4c9ffe';
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, r + 3.5, 0, 6.283185307179586);
    ctx.strokeStyle = focusCol; ctx.lineWidth = 3; setDash(null); ctx.stroke();
  };
  P.touch = () => { ctx.setLineDash(NONE); dashNow = NONE; };      // something else drew on the context: forget what was set
  P.destroy = () => {
    if (mo) mo.disconnect();
    if (mq && mq.removeEventListener) mq.removeEventListener('change', stale);
    if (doc.fonts && doc.fonts.removeEventListener) doc.fonts.removeEventListener('loadingdone', stale);
    canvas.removeEventListener('contextlost', lost); canvas.removeEventListener('contextrestored', back);
    canvas.remove(); probe.remove();
    if (!--styled && styleEl) { styleEl.remove(); styleEl = null; }
  };
  return P;
}
