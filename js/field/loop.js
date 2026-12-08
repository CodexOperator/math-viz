// js/field/loop.js — everything a station says and draws about the integral of f dz along a contour, in one place,
// so "The Function as a Fluid" and "Two Planes, One Volume" show the same numbers in the same words.
// The report and the sentences are pure (they run in Node, tools/check-volume.mjs checks them); drawWalkBox and
// drawWalkArrows paint on a 2D canvas context handed in by the station.
//
//   loopReport(f, contour, { poles, steps, touch })   null when there is no path. Else
//       { ok: false, verdict, path }               the path passes through a point where f is not finite
//       { ok: true, total, steps, res, pred, closed, maxTerm, verdict, path }
//                                                  total   the integral { re, im }
//                                                  steps   walkSteps() of js/field/integral.js (the running sum)
//                                                  res     residueTotal() for a closed path when poles are given
//                                                  pred    2πi × res.sum, what the residue theorem predicts
//                                                  verdict loopVerdict() of js/field/verdict.js: comes home, does
//                                                          not, not defined (touch: how near a singular point
//                                                          counts as on the path), or open
//                                                  path    a fine polygon of the path, for the fill
//   stepAt(report, t)                          the index of the last step begun at the fraction t of the path (-1: none)
//   sumAt(report, t)                           the running total there, { re, im }
//   loopLines(report, contour, { fname, name }) the readout: { loop, res, polya, val }: three sentences and the
//                                              total with dust snapped to 0. report null gives the "no path" line.
//   snapZero(x, scale)                         x, or 0 when x is rounding dust next to scale
//   drawWalkArrows(ctx, report, t, toPx, style)        the small arrows f(z)·Δz along the path, up to t
//   drawWalkBox(ctx, box, report, t, style)            the box: the same arrows tip to tail, the total so far, and
//                                                      two bars: Re (along, under the walk) and Im (across, at its
//                                                      left), which fill with the running total
//   drawVerdict(ctx, report, toPx, style)               the verdict on the picture: the fill, the rings round the
//                                                      singular points inside with their shares, the crossed point
//                                                      where the path hits one, and a badge on the loop
//   drawRibbon(ctx, report, t, toPx, style)             the ribbon behind the walker: a band along the path as thick
//                                                      as the push along it, and a band on the side the field
//                                                      crosses to, as thick as the flow across
//   drawLegend(ctx, xRight, yBottom, state, style)      the three verdict swatches, the one in force picked out
//   verdictInk(light)                                   the colours of the verdicts and of along / across
import { fmtCart, fmtNum } from '../core/complex.js';
import { integrate, walkSteps, residueTotal } from './integral.js';
import { loopVerdict, ribbonOf, barsAt, VERDICTS } from './verdict.js';

const TAU = 2 * Math.PI;
const hypot = (w) => Math.hypot(w.re, w.im);

export const snapZero = (x, scale = 1) => (Math.abs(x) < 5e-7 * Math.max(1, scale) ? 0 : x);

export function loopReport(f, contour, { poles = null, steps = 84, touch = null } = {}) {
  if (!f || !contour || !contour.count || !(contour.length() > 0)) return null;
  let verdict = null;
  try { verdict = loopVerdict(f, contour, { poles, touch }); } catch { verdict = null; }
  const path = contour.polyline(48);
  const total = integrate(f, contour);
  const walk = total ? walkSteps(f, contour, steps) : null;
  if (!total || !walk) return { ok: false, verdict, path };
  let res = null;
  if (contour.closed && poles) { try { res = residueTotal(f, contour, poles); } catch { res = null; } }
  let maxTerm = 0;
  for (const s of walk) maxTerm = Math.max(maxTerm, Math.hypot(s.term.re, s.term.im));
  return { ok: true, total, steps: walk, res, pred: res ? { re: -TAU * res.sum.im, im: TAU * res.sum.re } : null, closed: contour.closed, maxTerm, verdict, path };
}

export function stepAt(report, t) {
  if (!report || !report.ok) return -1;
  const steps = report.steps;
  if (t >= 1) return steps.length - 1;
  let at = -1;
  for (let k = 0; k < steps.length; k++) if (steps[k].t0 <= t) at = k;
  return at;
}

export function sumAt(report, t) {
  const at = stepAt(report, t);
  return at >= 0 ? report.steps[at].sum : { re: 0, im: 0 };
}

export function loopLines(report, contour, { fname = 'f(z)', name = 'z' } = {}) {
  if (!report) return { loop: 'No path yet: choose Draw and tap the picture to make one.', res: '', polya: '', val: null };
  const v = report.verdict;
  const hit = v && v.state === 'undefined' && v.hits.length ? v.hits[0].p : null;
  if (!report.ok || hit) {
    const where = hit ? `${name} = ${fmtCart(hit, 3)}, where ${fname} is not defined` : `a point where ${fname} is not defined`;
    return { loop: `The path runs through ${where}, so the integral along it is not defined.`, res: '', polya: '', val: null, verdict: 'not defined: the path hits a singular point' };
  }
  const mag = Math.hypot(report.total.re, report.total.im);
  const val = { re: snapZero(report.total.re, mag), im: snapZero(report.total.im, mag) };
  const loop = contour.closed
    ? `around the loop:  ∮ ${fname} d${name} = ${fmtCart(val, 3)}`
    : `along the path:  ∫ ${fname} d${name} = ${fmtCart(val, 3)}`;
  let res = '';
  if (report.res) {
    const s = { re: snapZero(report.res.sum.re), im: snapZero(report.res.sum.im) };
    const pred = { re: snapZero(report.pred.re), im: snapZero(report.pred.im) };
    const turns = report.res.inside.some((q) => q.wind !== 1);
    res = report.res.inside.length
      ? `residue theorem:  2πi × (sum of the residues inside${turns ? ', each times how often the loop goes round it' : ''}) = 2πi × (${fmtCart(s, 3)}) = ${fmtCart(pred, 3)}`
      : 'residue theorem:  no marked pole inside the loop, so the total is 0';
  }
  const polya = `Pólya field conj ${fname}:  circulation along the path = ${fmtNum(val.re, 3)}   flux across it = ${fmtNum(val.im, 3)}   (integral = circulation + i × flux)`;
  let verdict = '';
  if (v && v.state === 'open') verdict = 'open path: no verdict, only a running total';
  else if (v && v.state === 'home') verdict = v.cancel ? 'comes home: the singular points inside cancel, so the total is 0' : 'comes home: no singular point inside, so the total is 0';
  else if (v && v.state === 'away') verdict = v.inside.length ? `does not come home: ${v.inside.map((q) => `${name} = ${fmtCart(q.p, 2)} adds ${fmtCart({ re: snapZero(q.share.re, hypot(q.share)), im: snapZero(q.share.im, hypot(q.share)) }, 3)}`).join(', ')}` : 'does not come home';
  return { loop, res, polya, val, verdict };
}

// ---------------------------------------------------------------- drawing (a 2D canvas context)
//
// style: { ink, halo, warm, dark, boxInk, boxWarm }. ink and halo draw over the picture, warm is the colour of the
// arrows; dark says whether the box is a dark card; boxInk and boxWarm are the colours inside the box.

function arrow(ctx, x0, y0, x1, y1, colour, halo, width = 2, head = 6) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  const hd = Math.min(head, len * 0.6);
  const path = () => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.moveTo(x1 - hd * Math.cos(a - 0.5), y1 - hd * Math.sin(a - 0.5)); ctx.lineTo(x1, y1); ctx.lineTo(x1 - hd * Math.cos(a + 0.5), y1 - hd * Math.sin(a + 0.5)); };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
  ctx.lineWidth = width + 2.2; ctx.strokeStyle = halo; path(); ctx.stroke();
  ctx.lineWidth = width; ctx.strokeStyle = colour; path(); ctx.stroke();
}

// ---------------------------------------------------------------- the verdict, the ribbon and the legend
//
// One colour language for both pages, and never colour alone:
//   comes home         green, a translucent green fill, a ✓ badge
//   does not come home white (with a dark edge, so it shows on both themes), a pale fill, a ◎ badge with the value,
//                      and dashed rings round the singular points inside, each with its share
//   not defined        red, a hatched fill, a ✕ on the point the path hits (a red cross is a singular point, as in
//                      the footer key)
//   open path          no fill and no badge
//   along              blue: the push of the Pólya field along the walk (the real part, the circulation)
//   across             pink: the flow of the Pólya field across the walk (the imaginary part, the flux)
// light: true when the ink is light (a dark page, or the full colouring under it).
export function verdictInk(light) {
  return light
    ? { home: '#45e08f', away: '#ffffff', bad: '#ff6161', along: '#62c6ff', across: '#ff86dc', homeFill: 'rgba(69,224,143,0.28)', awayFill: 'rgba(255,255,255,0.24)', badFill: 'rgba(255,97,97,0.12)', edge: 'rgba(0,0,0,0.62)', pill: 'rgba(8,12,20,0.8)', text: '#ffffff' }
    : { home: '#0f7a3d', away: '#ffffff', bad: '#c41c1c', along: '#0a5fa6', across: '#b01f79', homeFill: 'rgba(22,170,85,0.32)', awayFill: 'rgba(255,255,255,0.6)', badFill: 'rgba(196,28,28,0.10)', edge: 'rgba(0,0,0,0.62)', pill: 'rgba(255,255,255,0.94)', text: '#14181f' };
}
const inferLight = (style) => (style && typeof style.light === 'boolean' ? style.light : /^rgba\(\s*0\s*,\s*0\s*,\s*0/.test(String(style && style.halo)));

function pathPx(ctx, pts, toPx, closed) {
  ctx.beginPath();
  for (let k = 0; k < pts.length; k++) { const p = toPx(pts[k]); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
  if (closed) ctx.closePath();
}
function label(ctx, text, x, y, colour, halo, { size = 11, weight = 700, align = 'center' } = {}) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = halo; ctx.strokeText(text, x, y);
  ctx.fillStyle = colour; ctx.fillText(text, x, y);
}
/** A small mark drawn as lines, so it never depends on a font: 'home' ✓, 'away' ◎, 'undefined' ✕, 'open' →. */
export function drawMark(ctx, kind, x, y, r, colour, edge = 'rgba(0,0,0,0)') {
  ctx.setLineDash([]);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const stroke = (path, w) => { ctx.lineWidth = w + 2.2; ctx.strokeStyle = edge; path(); ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = colour; path(); ctx.stroke(); };
  if (kind === 'home') stroke(() => { ctx.beginPath(); ctx.moveTo(x - r * 0.75, y + r * 0.05); ctx.lineTo(x - r * 0.2, y + r * 0.6); ctx.lineTo(x + r * 0.8, y - r * 0.6); }, Math.max(1.6, r * 0.32));
  else if (kind === 'away') { stroke(() => { ctx.beginPath(); ctx.arc(x, y, r * 0.85, 0, TAU); }, Math.max(1.3, r * 0.22)); stroke(() => { ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, TAU); }, Math.max(1.3, r * 0.22)); } else if (kind === 'undefined') stroke(() => { ctx.beginPath(); ctx.moveTo(x - r * 0.7, y - r * 0.7); ctx.lineTo(x + r * 0.7, y + r * 0.7); ctx.moveTo(x + r * 0.7, y - r * 0.7); ctx.lineTo(x - r * 0.7, y + r * 0.7); }, Math.max(1.6, r * 0.3));
  else stroke(() => { ctx.beginPath(); ctx.moveTo(x - r * 0.8, y); ctx.lineTo(x + r * 0.8, y); ctx.moveTo(x + r * 0.3, y - r * 0.5); ctx.lineTo(x + r * 0.8, y); ctx.lineTo(x + r * 0.3, y + r * 0.5); }, Math.max(1.4, r * 0.26));
}
function hatch(ctx, x0, y0, x1, y1, colour, gap = 8) {
  ctx.beginPath();
  for (let c = x0 - (y1 - y0); c < x1; c += gap) { ctx.moveTo(c, y1); ctx.lineTo(c + (y1 - y0), y0); }
  ctx.lineWidth = 1.6; ctx.strokeStyle = colour; ctx.setLineDash([]); ctx.stroke();
}
const fmtShare = (w) => { const m = hypot(w); return fmtCart({ re: snapZero(w.re, m), im: snapZero(w.im, m) }, 2); };

/**
 * The verdict on the picture. style: { light, halo, boost (0..1: the one calm pulse of the fill), fill, marks (the
 * rings and crosses), shares, badge (each true by default), w, h, top, bottom (the picture's size and the margins
 * the badge keeps clear of) }. Returns the state drawn, or ''.
 */
export function drawVerdict(ctx, report, toPx, style = {}) {
  const v = report && report.verdict;
  if (!v || !report.path || report.path.length < 2) return '';
  const light = inferLight(style);
  const K = verdictInk(light);
  const pts = report.path;
  const boost = Math.max(0, Math.min(1, style.boost || 0));
  const soft = light ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.9)';
  ctx.save();
  ctx.setLineDash([]);
  if (v.closed && style.fill !== false) {
    if (v.state === 'home' || v.state === 'away') {
      pathPx(ctx, pts, toPx, true);
      ctx.fillStyle = v.state === 'home' ? K.homeFill : K.awayFill;
      ctx.fill('evenodd');
      if (boost > 0) { pathPx(ctx, pts, toPx, true); ctx.globalAlpha = 0.22 * boost; ctx.fillStyle = v.state === 'home' ? K.home : K.away; ctx.fill('evenodd'); ctx.globalAlpha = 1; }
    } else if (v.state === 'undefined') {
      let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
      for (const z of pts) { const p = toPx(z); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      ctx.save();
      pathPx(ctx, pts, toPx, true);
      ctx.fillStyle = K.badFill; ctx.fill('evenodd');
      ctx.clip('evenodd');
      hatch(ctx, x0, y0, x1, y1, K.bad, 9);
      ctx.restore();
    }
  }
  // the singular points inside: a ring each, and what each adds to the loop
  if (style.marks !== false && (v.state === 'away' || v.state === 'home') && v.inside.length) {
    const col = v.state === 'home' ? K.home : K.away;
    for (const q of v.inside) {
      const p = toPx(q.p);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 4.4; ctx.strokeStyle = K.edge; ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, TAU); ctx.stroke();
      ctx.lineWidth = 2.2; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      if (style.shares !== false) label(ctx, `adds ${fmtShare(q.share)}`, p.x, p.y + 26, light ? '#fff' : K.text, soft);
    }
  }
  // the point the path runs through
  if (style.marks !== false && v.state === 'undefined') {
    for (const q of v.hits) {
      const p = toPx(q.p);
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, TAU); ctx.fillStyle = light ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.85)'; ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = K.bad; ctx.stroke();
      drawMark(ctx, 'undefined', p.x, p.y, 8, K.bad);
      label(ctx, 'not defined here', p.x, p.y + 25, light ? '#fff' : K.text, soft);
    }
  }
  // the badge on the loop: the mark, and the value or the words
  if (style.badge !== false && v.state !== 'open') {
    let top = null;
    let bottom = null;
    for (const z of pts) { const p = toPx(z); if (!top || p.y < top.y) top = p; if (!bottom || p.y > bottom.y) bottom = p; }
    const W = style.w || 1e5;
    const H = style.h || 1e5;
    let text;
    if (v.state === 'home') text = v.cancel ? 'comes home: shares cancel' : 'comes home: ∮ = 0';
    else if (v.state === 'away') text = `∮ = ${fmtShare(v.total)}`;
    else text = 'not defined';
    ctx.font = '700 12px system-ui, sans-serif';
    const tw = ctx.measureText(text).width + 32;
    let y = top.y - 18;
    if (y < (style.top || 44)) y = bottom.y + 20;
    if (y > H - (style.bottom || 70)) y = Math.max(style.top || 44, Math.min(H - (style.bottom || 70), top.y + 22));
    const x = Math.max(tw / 2 + (style.left || 4), Math.min(W - tw / 2 - 4, top.x));
    const col = v.state === 'home' ? K.home : v.state === 'away' ? (light ? '#fff' : '#14181f') : K.bad;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - tw / 2, y - 11, tw, 22, 11); else ctx.rect(x - tw / 2, y - 11, tw, 22);
    ctx.fillStyle = K.pill; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke();
    drawMark(ctx, v.state, x - tw / 2 + 13, y, 6, col);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = K.text;
    ctx.fillText(text, x - tw / 2 + 24, y + 0.5);
  }
  ctx.restore();
  return v.state;
}

/**
 * The ribbon behind the walker, up to the fraction t. style: { light, max (px, the widest band, default 11) }.
 * Blue band, centred on the path: as thick as the push along it; its chevrons point the way the field pushes.
 * Pink band, on the side the field crosses to (the right of the walk is outward on a counter-clockwise loop): as
 * thick as the flow across; its chevrons point across. Both are linear in the push, so their areas add up to the
 * circulation and the flux.
 */
export function drawRibbon(ctx, report, t, toPx, style = {}) {
  if (!report || !report.ok || !report.steps || !report.steps.length) return;
  if (report.verdict && report.verdict.state === 'undefined') return;
  if (!report.rib) report.rib = ribbonOf(report);
  const { items, ref } = report.rib;
  if (!(ref > 0)) return;
  const light = inferLight(style);
  const K = verdictInk(light);
  const maxW = style.max || 11;
  const at = stepAt(report, t);
  const eps = 1e-4;
  const dirAt = (z, d) => { const a = toPx(z); const b = toPx({ re: z.re + d.re * eps, im: z.im + d.im * eps }); const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; };
  const quads = [];
  for (let k = 0; k <= at; k++) {
    const it = items[k];
    if (!it) continue;
    const a = toPx({ re: it.z.re - it.tx * it.ds / 2, im: it.z.im - it.ty * it.ds / 2 });
    const b = toPx({ re: it.z.re + it.tx * it.ds / 2, im: it.z.im + it.ty * it.ds / 2 });
    const n = dirAt(it.z, { re: it.ty, im: -it.tx });          // the right-hand normal, on screen
    const tp = dirAt(it.z, { re: it.tx, im: it.ty });
    quads.push({ a, b, n, tp, wA: maxW * Math.abs(it.along) / ref, wC: maxW * Math.abs(it.across) / ref, sA: Math.sign(it.along), sC: Math.sign(it.across) });
  }
  ctx.save();
  ctx.setLineDash([]);
  const quad = (q, o0, o1) => {
    ctx.moveTo(q.a.x + q.n.x * o0, q.a.y + q.n.y * o0); ctx.lineTo(q.b.x + q.n.x * o0, q.b.y + q.n.y * o0);
    ctx.lineTo(q.b.x + q.n.x * o1, q.b.y + q.n.y * o1); ctx.lineTo(q.a.x + q.n.x * o1, q.a.y + q.n.y * o1); ctx.closePath();
  };
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  for (const q of quads) if (q.wA > 0.3) quad(q, -q.wA / 2, q.wA / 2);
  ctx.fillStyle = K.along; ctx.fill();
  ctx.beginPath();
  for (const q of quads) if (q.wC > 0.3) { const o = q.sC * (q.wA / 2 + 1); quad(q, o, o + q.sC * q.wC); }
  ctx.fillStyle = K.across; ctx.fill();
  ctx.globalAlpha = 1;
  // chevrons, about every 20 px: which way the field pushes, and which way it crosses
  const ink = light ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.95)';
  const chev = (x, y, dx, dy, s) => {
    ctx.beginPath(); ctx.moveTo(x - dx * s - dy * s, y - dy * s + dx * s); ctx.lineTo(x, y); ctx.lineTo(x - dx * s + dy * s, y - dy * s - dx * s);
    ctx.lineWidth = 1.5; ctx.strokeStyle = ink; ctx.stroke();
  };
  let run = 0;
  for (const q of quads) {
    run += Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y);
    if (run < 20) continue;
    run = 0;
    const mx = (q.a.x + q.b.x) / 2;
    const my = (q.a.y + q.b.y) / 2;
    if (q.wA >= 4.5) chev(mx + q.tp.x * 2 * q.sA, my + q.tp.y * 2 * q.sA, q.tp.x * q.sA, q.tp.y * q.sA, 2.6);
    if (q.wC >= 5) { const o = q.sC * (q.wA / 2 + 1 + q.wC / 2); chev(mx + q.n.x * (o + q.sC * 1.5), my + q.n.y * (o + q.sC * 1.5), q.n.x * q.sC, q.n.y * q.sC, 2.4); }
  }
  ctx.restore();
}

/**
 * The legend: the three verdicts, right edge at xRight, bottom at yBottom. state: the verdict in force (it is drawn
 * full, the others faint), or '' for none. An open path shows its own line instead. style: { light }. Returns the
 * height used. style.compact: shorter words for a narrow picture. style.note: one more line on top, marked ⊘.
 */
export function drawLegend(ctx, xRight, yBottom, state, style = {}) {
  const compact = !!style.compact;
  const light = inferLight(style);
  const K = verdictInk(light);
  const fg = light ? '#ffffff' : '#14181f';
  ctx.save();
  ctx.setLineDash([]);
  ctx.font = '700 11px system-ui, sans-serif';
  const rows = state === 'open'
    ? [['open', 'open path: no verdict,'], ['', 'only a running total']]
    : compact ? [['home', 'comes home'], ['away', 'does not'], ['undefined', 'not defined']]
      : [['home', 'comes home: ∮ = 0'], ['away', 'does not come home'], ['undefined', 'not defined: hits a pole']];
  if (style.note) rows.unshift(['note', style.note]);
  const rowH = 17;
  const w = Math.max(...rows.map((r) => ctx.measureText(r[1]).width)) + 36;
  const h = rows.length * rowH + 6;
  const x0 = xRight - w;
  const y0 = yBottom - h;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x0, y0, w, h, 7); else ctx.rect(x0, y0, w, h);
  ctx.fillStyle = light ? 'rgba(8,12,20,0.74)' : 'rgba(255,255,255,0.9)'; ctx.fill();
  rows.forEach(([kind, text], i) => {
    const y = y0 + 3 + rowH * i + rowH / 2;
    const live = !state || state === 'open' || kind === state || kind === 'note';
    ctx.globalAlpha = live ? 1 : 0.45;
    const sx = x0 + 6;
    if (kind === 'home' || kind === 'away' || kind === 'undefined') {
      ctx.beginPath(); ctx.rect(sx, y - 6, 20, 12);
      ctx.fillStyle = kind === 'home' ? K.home : kind === 'away' ? '#ffffff' : (light ? 'rgba(255,97,97,0.25)' : 'rgba(196,28,28,0.14)');
      ctx.fill();
      if (kind === 'undefined') { ctx.save(); ctx.beginPath(); ctx.rect(sx, y - 6, 20, 12); ctx.clip(); hatch(ctx, sx, y - 6, sx + 20, y + 6, K.bad, 5); ctx.restore(); }
      ctx.lineWidth = 1.4; ctx.strokeStyle = kind === 'home' ? K.home : kind === 'away' ? '#14181f' : K.bad;
      ctx.beginPath(); ctx.rect(sx, y - 6, 20, 12); ctx.stroke();
      drawMark(ctx, kind, sx + 10, y, 4.4, kind === 'away' ? '#14181f' : kind === 'home' ? '#ffffff' : K.bad);
    } else if (kind === 'open') drawMark(ctx, 'open', sx + 10, y, 6, fg);
    else if (kind === 'note') {
      // ⊘: a circle with a stroke through it
      ctx.lineWidth = 1.6; ctx.strokeStyle = fg; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.arc(sx + 10, y, 5.5, 0, TAU); ctx.moveTo(sx + 6, y + 4); ctx.lineTo(sx + 14, y - 4); ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.font = `${live && state && state !== 'open' ? 800 : 600} 11px system-ui, sans-serif`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, sx + 26, y + 0.5);
  });
  ctx.restore();
  return h;
}

/**
 * The arrows f(z)·Δz at the steps passed so far. toPx(z) gives { x, y }; when it also gives the pixel of z + term
 * direction the arrows follow the projection, so pass dirPx(z, d) -> unit { x, y } on screen for a tilted plane.
 * When the report carries a verdict it is drawn first (style.verdict = false leaves it out). A path that runs
 * through a singular point gets no arrows: there is no integral to walk. style.arrows = false draws no arrows.
 */
export function drawWalkArrows(ctx, report, t, toPx, style, dirPx = null) {
  if (report && report.verdict && style.verdict !== false) drawVerdict(ctx, report, toPx, style);
  if (!report || !report.ok || !(report.maxTerm > 0)) return -1;
  if (report.verdict && report.verdict.state === 'undefined') return -1;
  const steps = report.steps, at = stepAt(report, t), every = Math.max(1, Math.round(steps.length / 44));
  if (style.arrows === false) return at;
  for (let k = 0; k <= at; k += every) {
    const s = steps[k];
    const m = Math.hypot(s.term.re, s.term.im);
    if (!(m > 0)) continue;
    const p = toPx(s.z);
    const len = 7 + 15 * Math.sqrt(m / report.maxTerm);
    const d = dirPx ? dirPx(s.z, { re: s.term.re / m, im: s.term.im / m }) : { x: s.term.re / m, y: -s.term.im / m };
    arrow(ctx, p.x, p.y, p.x + d.x * len, p.y + d.y * len, style.warm, style.halo, k === at ? 2.4 : 1.4, 5);
  }
  return at;
}

/**
 * The box: the walk of the sum, tip to tail, from 0. Under it and at its left, two bars that are the shadows of the
 * walk's end on the two axes: Re (along, the circulation) and Im (across, the flux). They share one scale, so a loop
 * that comes home brings both back to the middle. A mark top right gives the verdict.
 * style: { dark, boxInk, boxWarm, off (grey bars: they read the Pólya field only) }.
 */
export function drawWalkBox(ctx, box, report, t, style) {
  if (!report || !report.path) return;
  const v = report.verdict;
  const bad = !report.ok || (!!v && v.state === 'undefined');
  const steps = bad ? [] : report.steps;
  const at = bad ? -1 : stepAt(report, t);
  const every = Math.max(1, Math.round(steps.length / 44));
  const pred = bad ? null : report.pred;
  const maxTerm = report.maxTerm || 0;
  const boxInk = style.boxInk;
  const boxWarm = style.boxWarm;
  const K = verdictInk(!!style.dark);
  ctx.save();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(box.x, box.y, box.S, box.S, 8); else ctx.rect(box.x, box.y, box.S, box.S);
  ctx.fillStyle = style.dark ? 'rgba(10,14,22,0.82)' : 'rgba(255,255,255,0.88)';
  ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = style.dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)'; ctx.stroke();
  ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = boxInk;
  ctx.fillText(box.S >= 140 ? 'sum of f(z)·Δz' : 'Σ f·Δz', box.x + 8, box.y + 11);
  if (v && v.state !== 'open') drawMark(ctx, v.state, box.x + box.S - 12, box.y + 11, 5.5, v.state === 'home' ? K.home : v.state === 'away' ? boxInk : K.bad);
  // the plot, leaving room for the bars
  const px0 = box.x + 22;
  const px1 = box.x + box.S - 8;
  const py0 = box.y + 24;
  const py1 = box.y + box.S - 36;
  if (bad) {
    ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = K.bad;
    ctx.fillText('not defined', (px0 + px1) / 2, (py0 + py1) / 2 + 8);
    drawMark(ctx, 'undefined', (px0 + px1) / 2, (py0 + py1) / 2 - 10, 7, K.bad);
  } else {
    let x0 = 0; let x1 = 0; let y0 = 0; let y1 = 0;
    const grow = (q) => { x0 = Math.min(x0, q.re); x1 = Math.max(x1, q.re); y0 = Math.min(y0, q.im); y1 = Math.max(y1, q.im); };
    for (const s of steps) grow(s.sum);
    if (pred) grow(pred);
    const ext = Math.max(x1 - x0, y1 - y0, 4 * maxTerm, 1e-12);
    const sc = Math.min(px1 - px0, py1 - py0) / ext;
    const bx = (q) => (px0 + px1) / 2 + (q.re - (x0 + x1) / 2) * sc;
    const by = (q) => (py0 + py1) / 2 - (q.im - (y0 + y1) / 2) * sc;
    const zero = { re: 0, im: 0 };
    ctx.lineWidth = 1; ctx.strokeStyle = boxInk; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.moveTo(bx(zero) - 5, by(zero)); ctx.lineTo(bx(zero) + 5, by(zero)); ctx.moveTo(bx(zero), by(zero) - 5); ctx.lineTo(bx(zero), by(zero) + 5); ctx.stroke();
    ctx.globalAlpha = 0.28;
    ctx.beginPath(); ctx.moveTo(bx(zero), by(zero));
    for (const s of steps) ctx.lineTo(bx(s.sum), by(s.sum));
    ctx.lineWidth = 1.2; ctx.strokeStyle = boxWarm; ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(bx(zero), by(zero));
    for (let k = 0; k <= at; k++) ctx.lineTo(bx(steps[k].sum), by(steps[k].sum));
    ctx.lineWidth = 2; ctx.strokeStyle = boxWarm; ctx.stroke();
    if (steps.length <= 120) {
      ctx.fillStyle = boxInk;
      for (let k = 0; k <= at; k += every) { ctx.beginPath(); ctx.arc(bx(steps[k].sum), by(steps[k].sum), 1.3, 0, TAU); ctx.fill(); }
    }
    if (pred) {
      ctx.beginPath(); ctx.arc(bx(pred), by(pred), 6.5, 0, TAU);
      ctx.lineWidth = 1.6; ctx.strokeStyle = boxInk; ctx.setLineDash([3, 2.5]); ctx.stroke(); ctx.setLineDash([]);
    }
    const cur = at >= 0 ? steps[at].sum : zero;
    ctx.beginPath(); ctx.arc(bx(cur), by(cur), 3.6, 0, TAU); ctx.fillStyle = boxWarm; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke();
  }
  // the bars: one scale for both, the largest running total of the walk
  let M = 0;
  for (const s of steps) M = Math.max(M, Math.abs(s.sum.re), Math.abs(s.sum.im));
  if (pred) M = Math.max(M, Math.abs(pred.re), Math.abs(pred.im));
  const bars = bad ? { along: 0, across: 0 } : barsAt(report, t);
  const off = !!style.off || bad;
  const track = style.dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)';
  const grey = style.dark ? 'rgba(255,255,255,0.32)' : 'rgba(0,0,0,0.28)';
  const hx0 = px0 + 14;
  const hx1 = px1;
  const hy = box.y + box.S - 27;
  const hm = (hx0 + hx1) / 2;
  const hh = (hx1 - hx0) / 2;
  ctx.fillStyle = track; ctx.fillRect(hx0, hy - 3.5, hx1 - hx0, 7);
  const fa = M > 0 ? Math.max(-1, Math.min(1, bars.along / M)) : 0;
  ctx.fillStyle = off ? grey : K.along; ctx.fillRect(Math.min(hm, hm + fa * hh), hy - 3.5, Math.abs(fa * hh), 7);
  const vx = box.x + 10;
  const vm = (py0 + py1) / 2;
  const vh = (py1 - py0) / 2;
  ctx.fillStyle = track; ctx.fillRect(vx - 3.5, py0, 7, py1 - py0);
  const fc = M > 0 ? Math.max(-1, Math.min(1, bars.across / M)) : 0;
  ctx.fillStyle = off ? grey : K.across; ctx.fillRect(vx - 3.5, Math.min(vm, vm - fc * vh), 7, Math.abs(fc * vh));
  ctx.fillStyle = boxInk; ctx.fillRect(hm - 0.75, hy - 5.5, 1.5, 11); ctx.fillRect(vx - 5.5, vm - 0.75, 11, 1.5);
  ctx.font = '700 9px system-ui, sans-serif'; ctx.fillStyle = boxInk; ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; ctx.fillText('Re', px0, hy + 0.5);
  ctx.textAlign = 'center'; ctx.fillText('Im', vx, hy + 0.5);
  ctx.font = '600 11px ui-monospace, Menlo, monospace'; ctx.fillStyle = boxInk; ctx.textAlign = 'center';
  if (bad) ctx.fillText('—', box.x + box.S / 2, box.y + box.S - 10);
  else {
    const mag = Math.hypot(report.total.re, report.total.im);
    const cur = at >= 0 ? steps[at].sum : { re: 0, im: 0 };
    const shown = { re: snapZero(cur.re, Math.max(mag, maxTerm)), im: snapZero(cur.im, Math.max(mag, maxTerm)) };
    ctx.fillText(fmtCart(shown, 2), box.x + box.S / 2, box.y + box.S - 10);
  }
  if (pred && box.S >= 180) { ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.globalAlpha = 0.8; ctx.fillStyle = boxInk; ctx.fillText('◌ 2πi·Σ Res', box.x + box.S - 22, box.y + 11); ctx.globalAlpha = 1; }
  ctx.restore();
}

export { VERDICTS };
