// js/field/loop.js — everything a station says and draws about the integral of f dz along a contour, in one place,
// so "The Function as a Fluid" and "Two Planes, One Volume" show the same numbers in the same words.
// The report and the sentences are pure (they run in Node, tools/check-volume.mjs checks them); drawWalkBox and
// drawWalkArrows paint on a 2D canvas context handed in by the station.
//
//   loopReport(f, contour, { poles, steps })   null when there is no path. Else
//       { ok: false }                              the path passes through a point where f is not finite
//       { ok: true, total, steps, res, pred, closed, maxTerm }
//                                                  total   the integral { re, im }
//                                                  steps   walkSteps() of js/field/integral.js (the running sum)
//                                                  res     residueTotal() for a closed path when poles are given
//                                                  pred    2πi × res.sum, what the residue theorem predicts
//   stepAt(report, t)                          the index of the last step begun at the fraction t of the path (-1: none)
//   sumAt(report, t)                           the running total there, { re, im }
//   loopLines(report, contour, { fname, name }) the readout: { loop, res, polya, val }: three sentences and the
//                                              total with dust snapped to 0. report null gives the "no path" line.
//   snapZero(x, scale)                         x, or 0 when x is rounding dust next to scale
//   drawWalkArrows(ctx, report, t, toPx, style)        the small arrows f(z)·Δz along the path, up to t
//   drawWalkBox(ctx, box, report, t, style)            the box: the same arrows tip to tail, and the total so far
import { fmtCart, fmtNum } from '../core/complex.js';
import { integrate, walkSteps, residueTotal } from './integral.js';

const TAU = 2 * Math.PI;

export const snapZero = (x, scale = 1) => (Math.abs(x) < 5e-7 * Math.max(1, scale) ? 0 : x);

export function loopReport(f, contour, { poles = null, steps = 84 } = {}) {
  if (!f || !contour || !contour.count || !(contour.length() > 0)) return null;
  const total = integrate(f, contour);
  const walk = total ? walkSteps(f, contour, steps) : null;
  if (!total || !walk) return { ok: false };
  let res = null;
  if (contour.closed && poles) { try { res = residueTotal(f, contour, poles); } catch { res = null; } }
  let maxTerm = 0;
  for (const s of walk) maxTerm = Math.max(maxTerm, Math.hypot(s.term.re, s.term.im));
  return { ok: true, total, steps: walk, res, pred: res ? { re: -TAU * res.sum.im, im: TAU * res.sum.re } : null, closed: contour.closed, maxTerm };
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
  if (!report.ok) return { loop: `The path passes through a point where ${fname} is not defined.`, res: '', polya: '', val: null };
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
  return { loop, res, polya, val };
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

/**
 * The arrows f(z)·Δz at the steps passed so far. toPx(z) gives { x, y }; when it also gives the pixel of z + term
 * direction the arrows follow the projection, so pass dirPx(z, d) -> unit { x, y } on screen for a tilted plane.
 */
export function drawWalkArrows(ctx, report, t, toPx, style, dirPx = null) {
  if (!report || !report.ok || !(report.maxTerm > 0)) return -1;
  const steps = report.steps, at = stepAt(report, t), every = Math.max(1, Math.round(steps.length / 44));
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

export function drawWalkBox(ctx, box, report, t, style) {
  if (!report || !report.ok || !report.steps.length) return;
  const steps = report.steps, at = stepAt(report, t), every = Math.max(1, Math.round(steps.length / 44));
  const pred = report.pred, maxTerm = report.maxTerm;
  const boxInk = style.boxInk, boxWarm = style.boxWarm;
  let x0 = 0; let x1 = 0; let y0 = 0; let y1 = 0;
  const grow = (q) => { x0 = Math.min(x0, q.re); x1 = Math.max(x1, q.re); y0 = Math.min(y0, q.im); y1 = Math.max(y1, q.im); };
  for (const s of steps) grow(s.sum);
  if (pred) grow(pred);
  const ext = Math.max(x1 - x0, y1 - y0, 4 * maxTerm, 1e-12);
  const pad = 22;
  const sc = (box.S - 2 * pad) / ext;
  const bx = (q) => box.x + box.S / 2 + (q.re - (x0 + x1) / 2) * sc;
  const by = (q) => box.y + box.S / 2 + 6 - (q.im - (y0 + y1) / 2) * sc;
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(box.x, box.y, box.S, box.S, 8); else ctx.rect(box.x, box.y, box.S, box.S);
  ctx.fillStyle = style.dark ? 'rgba(10,14,22,0.82)' : 'rgba(255,255,255,0.88)';
  ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = style.dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)'; ctx.stroke();
  ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = boxInk;
  ctx.fillText(box.S >= 140 ? 'sum of f(z)·Δz' : 'Σ f·Δz', box.x + 8, box.y + 11);
  const zero = { re: 0, im: 0 };
  // the origin: a small cross
  ctx.lineWidth = 1; ctx.strokeStyle = boxInk; ctx.globalAlpha = 0.7;
  ctx.beginPath(); ctx.moveTo(bx(zero) - 5, by(zero)); ctx.lineTo(bx(zero) + 5, by(zero)); ctx.moveTo(bx(zero), by(zero) - 5); ctx.lineTo(bx(zero), by(zero) + 5); ctx.stroke();
  // the whole walk, faint; the part walked so far, strong
  ctx.globalAlpha = 0.28;
  ctx.beginPath(); ctx.moveTo(bx(zero), by(zero));
  for (const s of steps) ctx.lineTo(bx(s.sum), by(s.sum));
  ctx.lineWidth = 1.2; ctx.strokeStyle = boxWarm; ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(bx(zero), by(zero));
  for (let k = 0; k <= at; k++) ctx.lineTo(bx(steps[k].sum), by(steps[k].sum));
  ctx.lineWidth = 2; ctx.strokeStyle = boxWarm; ctx.stroke();
  // joints, so the separate arrows can be told apart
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
  const mag = Math.hypot(report.total.re, report.total.im);
  const shown = { re: snapZero(cur.re, Math.max(mag, maxTerm)), im: snapZero(cur.im, Math.max(mag, maxTerm)) };
  ctx.font = '600 11px ui-monospace, Menlo, monospace'; ctx.fillStyle = boxInk; ctx.textAlign = 'center';
  ctx.fillText(fmtCart(shown, 2), box.x + box.S / 2, box.y + box.S - 9);
  if (pred) { ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.globalAlpha = 0.8; ctx.fillText('◌ 2πi·Σ Res', box.x + box.S - 6, box.y + 11); ctx.globalAlpha = 1; }
}
