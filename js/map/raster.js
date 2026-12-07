// js/map/raster.js — the face of a node (a small piece of HTML: text, KaTeX, a badge) as something a canvas can draw.
//
// A face is laid out by the browser once, off to the side of the drawing loop, and read back as a list of marks: every
// run of text with its font and where its baseline is, every box with a background or a border, every small SVG path
// (KaTeX roots and tall brackets), every picture. Drawing the list is a few fillText calls, at any size and always
// sharp; for the many small faces of a full map the list is drawn once into an atlas and copied from there.
//
//   readFace(el) -> { items, x0, y0, x1, y1 } | null      el must be in the page with no transform of its own. Marks
//       are in the element's own px, measured from the middle of its box; x0..y1 bound them. null: something in the
//       face cannot be drawn this way (a canvas, a video, a rotated part) and the element itself should be shown.
//   drawMarks(ctx, face)                                   draw them; the caller has set the transform and the alpha
//   createAtlas({ page, max }) -> atlas                    square pages of `page` device px, at most `max` of them
//   atlas.get(face, scale) -> { c, x, y, w, h, s } | null  the face drawn at `scale` device px per face px (drawn now
//       if need be); null when it is too big for a page slot. atlas.clear() forgets everything (a theme changed).
//   atlas.blit(ctx, spot, face, cx, cy, k)                 copy it so that the face's middle is at (cx, cy), k screen
//       px per face px
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'MATH', 'ANNOTATION', 'SEMANTICS']);
const HARD = new Set(['CANVAS', 'VIDEO', 'IFRAME', 'INPUT', 'SELECT', 'TEXTAREA', 'OBJECT']);
const px = (v) => parseFloat(v) || 0;
const seen = (c) => !!c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c);
let mctx = null;
const metrics = new Map();
// The ascent and descent of a font at 100 px, as the browser lays out a line of it.
function metricOf(style, weight, family) {
  const key = `${style} ${weight} ${family}`;
  let m = metrics.get(key);
  if (!m) {
    if (!mctx) mctx = document.createElement('canvas').getContext('2d');
    mctx.font = `${style} ${weight} 100px ${family}`;
    const t = mctx.measureText('Hg');
    m = { a: t.fontBoundingBoxAscent / 100, d: t.fontBoundingBoxDescent / 100 };
    if (!(m.a + m.d > 0)) m = { a: 0.8, d: 0.2 };
    metrics.set(key, m);
  }
  return m;
}

export function readFace(root) {
  const R = root.getBoundingClientRect();
  if (!(R.width > 0 && R.height > 0)) return null;
  const cx = R.left + R.width / 2;
  const cy = R.top + R.height / 2;
  const items = [];
  const box = { x0: -R.width / 2, y0: -R.height / 2, x1: R.width / 2, y1: R.height / 2 };
  const grow = (x, y, w, h) => { if (x < box.x0) box.x0 = x; if (y < box.y0) box.y0 = y; if (x + w > box.x1) box.x1 = x + w; if (y + h > box.y1) box.y1 = y + h; };
  const range = document.createRange();
  let hard = false;

  // The background and the borders of one box (a border on one side only is a fraction bar; borders round an empty
  // box are a CSS triangle: each side is drawn as the trapezoid it is).
  function boxMarks(cs, x, y, w, h, alpha) {
    const bt = px(cs.borderTopWidth); const br = px(cs.borderRightWidth); const bb = px(cs.borderBottomWidth); const bl = px(cs.borderLeftWidth);
    const bg = seen(cs.backgroundColor) ? cs.backgroundColor : null;
    const any = (bt && seen(cs.borderTopColor)) || (br && seen(cs.borderRightColor)) || (bb && seen(cs.borderBottomColor)) || (bl && seen(cs.borderLeftColor));
    if (!bg && !any) return;
    if (!(w > 0 || h > 0)) return;
    const rr = cs.borderTopLeftRadius;
    const rad = Math.min(/%/.test(rr) ? (px(rr) / 100) * Math.min(w, h) : px(rr), w / 2, h / 2);
    grow(x, y, w, h);
    const same = bt === br && br === bb && bb === bl && cs.borderTopColor === cs.borderRightColor && cs.borderRightColor === cs.borderBottomColor && cs.borderBottomColor === cs.borderLeftColor;
    if (bg || (same && bt)) items.push({ t: 'b', x, y, w, h, r: rad, fill: bg, lw: same && seen(cs.borderTopColor) ? bt : 0, stroke: cs.borderTopColor, a: alpha });
    if (same || !any) return;
    const side = (c, pts) => { if (seen(c)) items.push({ t: 'g', pts, fill: c, a: alpha }); };
    if (bt) side(cs.borderTopColor, [x, y, x + w, y, x + w - br, y + bt, x + bl, y + bt]);
    if (br) side(cs.borderRightColor, [x + w, y, x + w, y + h, x + w - br, y + h - bb, x + w - br, y + bt]);
    if (bb) side(cs.borderBottomColor, [x + w, y + h, x, y + h, x + bl, y + h - bb, x + w - br, y + h - bb]);
    if (bl) side(cs.borderLeftColor, [x, y + h, x, y, x + bl, y + bt, x + bl, y + h - bb]);
  }
  function textMark(cs, str, r, alpha) {
    if (!(r.width > 0 && r.height > 0)) return;
    const m = metricOf(cs.fontStyle, cs.fontWeight, cs.fontFamily);
    const size = r.height / (m.a + m.d);      // the size it is drawn at, whatever scaled it on the way
    if (cs.textTransform === 'uppercase') str = str.toUpperCase();
    const ls = px(cs.letterSpacing);
    items.push({ t: 't', s: str, f: `${cs.fontStyle} ${cs.fontWeight} ${size.toFixed(2)}px ${cs.fontFamily}`, c: cs.color, x: r.left - cx, y: r.top - cy + m.a * size, ls: ls ? ls * (size / (px(cs.fontSize) || size)) : 0, a: alpha });
    grow(r.left - cx, r.top - cy, r.width, r.height);
  }
  function svgMarks(el, cs, alpha) {
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return;
    const vb = el.viewBox && el.viewBox.baseVal && el.viewBox.baseVal.width ? el.viewBox.baseVal : { x: 0, y: 0, width: r.width, height: r.height };
    const par = el.getAttribute('preserveAspectRatio') || 'xMidYMid meet';
    let sx = r.width / vb.width; let sy = r.height / vb.height; let tx = 0; let ty = 0;
    if (!/none/.test(par)) {
      const s = /slice/.test(par) ? Math.max(sx, sy) : Math.min(sx, sy);
      tx = /xMid/.test(par) ? (r.width - vb.width * s) / 2 : /xMax/.test(par) ? r.width - vb.width * s : 0;
      ty = /YMid/.test(par) ? (r.height - vb.height * s) / 2 : /YMax/.test(par) ? r.height - vb.height * s : 0;
      sx = sy = s;
    }
    for (const p of el.querySelectorAll('*')) {
      if (p.tagName.toLowerCase() === 'g') continue;
      if (p.tagName.toLowerCase() !== 'path') { hard = true; return; }
      const ps = getComputedStyle(p);
      const fill = ps.fill && ps.fill !== 'none' ? ps.fill : null;
      const stroke = ps.stroke && ps.stroke !== 'none' ? ps.stroke : null;
      if (!fill && !stroke) continue;
      let path;
      try { path = new Path2D(p.getAttribute('d') || ''); } catch { continue; }
      items.push({ t: 'p', path, m: [sx, 0, 0, sy, r.left - cx + tx - vb.x * sx, r.top - cy + ty - vb.y * sy], clip: cs.overflow === 'visible' ? null : [r.left - cx, r.top - cy, r.width, r.height], fill, stroke, lw: px(ps.strokeWidth), dash: ps.strokeDasharray && ps.strokeDasharray !== 'none' ? ps.strokeDasharray.split(/[\s,]+/).map(px) : null, cap: ps.strokeLinecap, a: alpha });
    }
    grow(r.left - cx, r.top - cy, r.width, r.height);
  }
  // A ::before or ::after that is placed absolutely: a badge or a marker.
  function pseudo(el, cs, which, alpha) {
    const ps = getComputedStyle(el, which);
    const content = ps.content;
    if (!content || content === 'none' || content === 'normal' || ps.display === 'none' || ps.position !== 'absolute') return;
    const r = el.getBoundingClientRect();
    const w = px(ps.width) + px(ps.paddingLeft) + px(ps.paddingRight) + px(ps.borderLeftWidth) + px(ps.borderRightWidth);
    const h = px(ps.height) + px(ps.paddingTop) + px(ps.paddingBottom) + px(ps.borderTopWidth) + px(ps.borderBottomWidth);
    const x = r.left - cx + px(cs.borderLeftWidth) + px(ps.left);
    const y = r.top - cy + px(cs.borderTopWidth) + px(ps.top);
    if (!Number.isFinite(x + y + w + h)) return;
    const a = alpha * (Number(ps.opacity) || 0);
    boxMarks(ps, x, y, w, h, a);
    const text = /^"(.*)"$/.exec(content);
    if (text && text[1]) {
      const m = metricOf(ps.fontStyle, ps.fontWeight, ps.fontFamily);
      const size = px(ps.fontSize);
      items.push({ t: 't', s: text[1], f: `${ps.fontStyle} ${ps.fontWeight} ${size}px ${ps.fontFamily}`, c: ps.color, x: x + w / 2, y: y + h / 2 + ((m.a - m.d) * size) / 2, ls: 0, a, mid: true });
    }
  }
  function walk(el, alpha) {
    if (hard) return;
    const tag = el.tagName.toUpperCase();
    if (SKIP.has(tag) || el.classList.contains('katex-mathml')) return;
    if (HARD.has(tag)) { hard = true; return; }
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || (cs.clip && cs.clip !== 'auto')) return;
    const a = el === root ? 1 : alpha * (cs.opacity === '' ? 1 : Number(cs.opacity));      // the face itself is kept unseen in the page
    if (!(a > 0.01)) return;
    const tf = cs.transform;
    if (tf && tf !== 'none' && el !== root) { const m = /^matrix\(([^,]+),([^,]+),/.exec(tf); if (!m || Math.abs(Number(m[2])) > 1e-3) { hard = true; return; } }
    if (tag === 'SVG') { svgMarks(el, cs, a); return; }
    const r = el.getBoundingClientRect();
    if (el !== root) boxMarks(cs, r.left - cx, r.top - cy, r.width, r.height, a);
    if (tag === 'IMG') { if (el.complete && el.naturalWidth) { items.push({ t: 'i', img: el, x: r.left - cx, y: r.top - cy, w: r.width, h: r.height, r: px(cs.borderTopLeftRadius), a }); grow(r.left - cx, r.top - cy, r.width, r.height); } return; }
    const clip = el !== root && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') && r.width > 1 && r.height > 1;
    if (clip) items.push({ t: 'c', x: r.left - cx, y: r.top - cy, w: r.width, h: r.height });
    pseudo(el, cs, '::before', a);
    for (const n of el.childNodes) {
      if (n.nodeType === 1) walk(n, a);
      else if (n.nodeType === 3) {
        const s = n.nodeValue;
        if (!/\S/.test(s)) continue;
        range.selectNodeContents(n);
        const rs = range.getClientRects();
        if (rs.length === 1 && !/^\s|\s$|\s\s/.test(s)) { textMark(cs, s, rs[0], a); continue; }
        // More than one line (or stray white space): word by word, each where the browser put it.
        const re = /\S+/g;
        let m;
        while ((m = re.exec(s))) { range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); const q = range.getClientRects()[0]; if (q) textMark(cs, m[0], q, a); }
      }
    }
    pseudo(el, cs, '::after', a);
    if (clip) items.push({ t: 'u' });
  }
  walk(root, 1);
  if (hard) return null;
  return { items, x0: box.x0 - 1, y0: box.y0 - 1, x1: box.x1 + 1, y1: box.y1 + 1 };
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (r > 0.3 && ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}

export function drawMarks(ctx, face) {
  const base = ctx.globalAlpha;
  let font = '';
  let depth = 0;
  ctx.textBaseline = 'alphabetic';
  for (const it of face.items) {
    if (it.a !== undefined) ctx.globalAlpha = base * it.a;
    if (it.t === 't') {
      if (it.f !== font) { font = it.f; ctx.font = font; }
      ctx.fillStyle = it.c;
      ctx.textAlign = it.mid ? 'center' : 'left';
      if (ctx.letterSpacing !== undefined) ctx.letterSpacing = it.ls ? `${it.ls}px` : '0px';
      ctx.fillText(it.s, it.x, it.y);
    } else if (it.t === 'b') {
      const o = it.lw / 2;
      if (it.fill) { rounded(ctx, it.x, it.y, it.w, it.h, it.r); ctx.fillStyle = it.fill; ctx.fill(); }
      if (it.lw) { rounded(ctx, it.x + o, it.y + o, it.w - it.lw, it.h - it.lw, Math.max(0, it.r - o)); ctx.strokeStyle = it.stroke; ctx.lineWidth = it.lw; ctx.setLineDash([]); ctx.stroke(); }
    } else if (it.t === 'g') {
      const p = it.pts;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.lineTo(p[6], p[7]); ctx.closePath();
      ctx.fillStyle = it.fill; ctx.fill();
    } else if (it.t === 'p') {
      ctx.save();
      if (it.clip) { ctx.beginPath(); ctx.rect(it.clip[0], it.clip[1], it.clip[2], it.clip[3]); ctx.clip(); }
      ctx.transform(it.m[0], it.m[1], it.m[2], it.m[3], it.m[4], it.m[5]);
      if (it.fill) { ctx.fillStyle = it.fill; ctx.fill(it.path); }
      if (it.stroke) { ctx.strokeStyle = it.stroke; ctx.lineWidth = it.lw / it.m[0]; ctx.lineCap = it.cap || 'butt'; ctx.setLineDash(it.dash ? it.dash.map((v) => v / it.m[0]) : []); ctx.stroke(it.path); }
      ctx.restore();
      font = '';
    } else if (it.t === 'i') {
      try {
        if (it.r > 0.5) { ctx.save(); rounded(ctx, it.x, it.y, it.w, it.h, it.r); ctx.clip(); ctx.drawImage(it.img, it.x, it.y, it.w, it.h); ctx.restore(); font = ''; } else ctx.drawImage(it.img, it.x, it.y, it.w, it.h);
      } catch { /* a picture that is not ready */ }
    } else if (it.t === 'c') { ctx.save(); depth++; ctx.beginPath(); ctx.rect(it.x, it.y, it.w, it.h); ctx.clip(); } else if (it.t === 'u' && depth > 0) { ctx.restore(); depth--; font = ''; }
  }
  while (depth-- > 0) ctx.restore();
  ctx.globalAlpha = base;
}

export function createAtlas({ page = 2048, max = 4 } = {}) {
  const pages = [];
  let stamp = 1;
  const newPage = () => { const c = document.createElement('canvas'); c.width = c.height = page; const P = { c, ctx: c.getContext('2d'), x: 0, y: 0, row: 0 }; pages.push(P); return P; };
  function slot(w, h) {
    for (let pass = 0; pass < 2; pass++) {
      let P = pages[pages.length - 1];
      if (!P) P = newPage();
      if (P.x + w > page) { P.x = 0; P.y += P.row; P.row = 0; }
      if (P.y + h <= page) { const s = { P, x: P.x, y: P.y }; P.x += w; if (h > P.row) P.row = h; return s; }
      if (pages.length < max) newPage();
      else { for (const Q of pages) { Q.ctx.clearRect(0, 0, page, page); } pages.length = 1; pages[0].x = pages[0].y = pages[0].row = 0; stamp++; }      // full: start again; faces are drawn anew as they are asked for
    }
    return null;
  }
  return {
    get stamp() { return stamp; },
    get(face, s) {
      const sp = face.spot;
      if (sp && sp.stamp === stamp && sp.s === s) return sp;
      const w = Math.ceil((face.x1 - face.x0) * s) + 2;
      const h = Math.ceil((face.y1 - face.y0) * s) + 2;
      if (w > page / 4 || h > page / 4) return null;
      const at = slot(w, h);
      if (!at) return null;
      const ctx = at.P.ctx;
      ctx.save();
      ctx.beginPath(); ctx.rect(at.x, at.y, w, h); ctx.clip();
      ctx.setTransform(s, 0, 0, s, at.x + 1 - face.x0 * s, at.y + 1 - face.y0 * s);
      ctx.globalAlpha = 1;
      drawMarks(ctx, face);
      ctx.restore();
      return (face.spot = { c: at.P.c, x: at.x, y: at.y, w, h, s, stamp });
    },
    blit(ctx, sp, face, cx, cy, k) {
      const f = k / sp.s;
      ctx.drawImage(sp.c, sp.x, sp.y, sp.w, sp.h, cx + (face.x0 * sp.s - 1) * f, cy + (face.y0 * sp.s - 1) * f, sp.w * f, sp.h * f);
    },
    clear() { for (const P of pages) P.ctx.clearRect(0, 0, page, page); pages.length = 0; stamp++; },
    pages: () => pages.length,
  };
}
