// js/viz/kit.js — small shared pieces for the Test 2 widgets: sliders, segmented toggles, a play/scrub clock,
// complex helpers and numeric integration. Owner: UI agent.
import { h, rich, titleEl } from '../core/rich.js';
import { createPlane, drawSegment as planeSegment, drawCircle as planeCircle, drawDot as planeDot, placeWord, registerObstacle, rampColor, cssColor } from '../core/plane.js';
import * as cx from '../core/complex.js';

export { cx };
export const C = (re, im = 0) => ({ re, im });
export const TAU = 2 * Math.PI;

export function fmt(z, d = 3) {
  if (!z || !Number.isFinite(z.re) || !Number.isFinite(z.im)) return 'undefined';
  const r = (x) => { const v = Number(x.toFixed(d)); return Object.is(v, -0) ? 0 : v; };
  const a = r(z.re), b = r(z.im);
  if (b === 0) return String(a).replace('-', '−');
  const im = `${Math.abs(b) === 1 ? '' : Math.abs(b)}i`;
  if (a === 0) return `${b < 0 ? '−' : ''}${im}`;
  return `${String(a).replace('-', '−')} ${b < 0 ? '−' : '+'} ${im}`;
}
export function fmtReal(x, d = 3) {
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : 'undefined';
  const v = Number(x.toFixed(d));
  return String(Object.is(v, -0) ? 0 : v).replace('-', '−');
}
// 1.5708 -> 'π/2' when it is a simple multiple of π, else decimals.
export function fmtPi(x, d = 3) {
  if (!Number.isFinite(x)) return fmtReal(x);
  if (Math.abs(x) < 1e-9) return '0';
  for (const q of [1, 2, 3, 4, 6, 12]) {
    const p = (x / Math.PI) * q;
    if (Math.abs(p - Math.round(p)) < 1e-6 && Math.abs(Math.round(p)) <= 48) {
      const n = Math.round(p);
      const top = `${n < 0 ? '−' : ''}${Math.abs(n) === 1 ? '' : Math.abs(n)}π`;
      return q === 1 ? top : `${top}/${q}`;
    }
  }
  return fmtReal(x, d);
}

// Text that may carry exponents the handout way (e^z, n^(−σ), e^{2z−1}): set as real superscripts, and $…$ as maths
// (critic r2, N10). Use it for captions, verdicts, readouts and plane titles in place of textContent. Returns el.
export function prose(el, text) {
  const t = String(text == null ? '' : text);
  if (el.dataset.prose === t) return el;
  el.dataset.prose = t;
  try { rich(el, t); } catch { el.textContent = t; }
  return el;
}
// The same for words drawn on a canvas, where there is no <sup>: Unicode superscripts when every character has one.
const SUPS = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '(': '⁽', ')': '⁾', ' ': ' ',
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ', θ: 'ᶿ' };
export function supText(text) {
  return String(text).replace(/\^(?:\{([^{}]*)\}|\(([^()]*)\)|([+\-−]?(?:\d+|[A-Za-zθ])))/g, (m, a, b, c) => {
    const inner = a ?? b ?? c;
    let out = '';
    for (const ch of inner) { if (!(ch in SUPS)) return m; out += SUPS[ch]; }
    return out;
  });
}

let seq = 0;
export const uid = (p) => `${p}-${++seq}`;

// A labelled range input. Returns { el, input, set(v), value }.
export function slider({ id, label, min, max, step = 1, value, format = (v) => String(v), onInput, tone }) {
  const input = h('input', { type: 'range', id, min, max, step, value });
  const out = h('output', { for: id, id: `${id}-value` }, format(Number(value)));
  const el = h('div', { class: 'slider-row', 'data-tone': tone || null }, h('label', { for: id }, label), input, out);
  input.addEventListener('input', () => { const v = Number(input.value); out.textContent = format(v); if (onInput) onInput(v); });
  return {
    el, input,
    get value() { return Number(input.value); },
    set(v) { input.value = String(v); out.textContent = format(Number(input.value)); },
    setMax(m) { input.max = String(m); },
  };
}

// A group of pressed-state chips: one choice. Returns { el, set(id) }.
export function choice({ id, label, options, value, onChange }) {
  const el = h('div', { class: 'chips', role: 'group', 'aria-label': label, id });
  const btns = new Map();
  const set = (v) => { for (const [k, b] of btns) b.setAttribute('aria-pressed', String(k === v)); };
  for (const o of options) {
    const b = h('button', { type: 'button', class: 'chip', id: `${id}-${o.id}`, 'aria-pressed': 'false', title: o.title || null }, titleEl('span', null, o.label));
    b.addEventListener('click', () => { set(o.id); onChange(o.id); });
    btns.set(o.id, b);
    el.append(b);
  }
  set(value);
  return { el, set };
}

// A clock from 0 to 1 with a Play/Pause button. Under reduced motion the button jumps to the end state instead
// (the slider next to it is the stepper). onTick(u).
export function clock({ id, label = 'Play', seconds = 4, reduced = false, onTick, onDone }) {
  const btn = h('button', { type: 'button', class: 'btn', id }, label);
  let raf = 0;
  let t0 = 0;
  let from = 0;
  let u = 0;
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; btn.textContent = label; btn.setAttribute('aria-pressed', 'false'); };
  const frame = (now) => {
    u = Math.min(1, from + (now - t0) / (seconds * 1000));
    onTick(u);
    if (u >= 1) { stop(); if (onDone) onDone(); return; }
    raf = requestAnimationFrame(frame);
  };
  btn.addEventListener('click', () => {
    if (raf) { stop(); return; }
    if (reduced) { u = 1; onTick(1); if (onDone) onDone(); return; }
    from = u >= 1 ? 0 : u;
    t0 = performance.now();
    btn.textContent = 'Pause';
    btn.setAttribute('aria-pressed', 'true');
    raf = requestAnimationFrame(frame);
  });
  return { el: btn, stop, setU(v) { u = v; }, get running() { return !!raf; } };
}

// Arrows drawn tip to tail through `pts` (pts[0] is the start). Ramp colour along the chain; heads only when few.
export function drawChain(ctx, plane, pts, { color = '--output', width = 2, heads = pts.length <= 42, upTo = pts.length - 1 } = {}) {
  const n = pts.length - 1;
  if (n >= 1) registerObstacle(plane, { points: pts.slice(0, Math.min(n, upTo) + 1), cost: 12 });
  for (let k = 0; k < Math.min(n, upTo); k++) {
    const col = rampColor(color, n > 1 ? k / (n - 1) : 1, 0.35);
    planeSegment(ctx, plane, pts[k], pts[k + 1], { color: col, width, arrow: heads });
  }
}

// A red × at a singular point.
export function drawCross(ctx, plane, z, { color = '--bad', size = 6, width = 2.5, label } = {}) {
  const p = plane.toPixel(z);
  ctx.save();
  ctx.strokeStyle = cssColor(color);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - size, p.y - size); ctx.lineTo(p.x + size, p.y + size);
  ctx.moveTo(p.x - size, p.y + size); ctx.lineTo(p.x + size, p.y - size);
  ctx.stroke();
  ctx.restore();
  // The label goes through the placer, like every other word on a plane, so no later word can land on top of it.
  if (label) placeWord(ctx, plane, z, label, { color, dx: size + 4, dy: -size - 2, prio: 40, dot: size + 2 });
}

// A ring (unfilled dot) used for targets and limits.
export function drawRing(ctx, plane, z, { color = '--output', r = 7, width = 2 } = {}) {
  const p = plane.toPixel(z);
  ctx.save();
  ctx.strokeStyle = cssColor(color);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

// Midpoint Riemann sum of f along path(t), t in [a, b], n pieces. Returns { points (partial sums, n + 1), chords, mids, total }.
export function riemann(f, path, a, b, n) {
  const pts = [C(0, 0)];
  const zs = [];
  for (let k = 0; k <= n; k++) zs.push(path(a + ((b - a) * k) / n));
  let s = C(0, 0);
  let absSum = 0;
  let length = 0;
  let maxF = 0;
  let maxAt = zs[0];
  for (let k = 0; k < n; k++) {
    const mid = path(a + ((b - a) * (k + 0.5)) / n);
    const dz = cx.sub(zs[k + 1], zs[k]);
    const fv = f(mid);
    const step = cx.mul(fv, dz);
    s = cx.add(s, step);
    pts.push(s);
    const m = cx.abs(fv);
    absSum += m * cx.abs(dz);
    length += cx.abs(dz);
    if (m > maxF) { maxF = m; maxAt = mid; }
  }
  return { points: pts, zs, total: s, absSum, length, maxF, maxAt };
}
// A good numeric value for the "exact" readout (Simpson via many midpoints).
export function integrate(f, path, a, b, n = 2000) {
  return riemann(f, path, a, b, n).total;
}

export const circlePath = (c, r, dir = 1) => (t) => cx.add(c, cx.fromPolar(r, dir * t));
export const segPath = (z0, z1) => (t) => cx.add(z0, cx.scale(cx.sub(z1, z0), t));

// Fit a plane to a set of points with padding, keeping it square-ish.
export function fitPoints(plane, pts, pad = 0.2) {
  const ok = pts.filter((p) => p && Number.isFinite(p.re) && Number.isFinite(p.im));
  if (!ok.length) return;
  try { plane.fitTo(ok, pad); } catch { /* leave the view */ }
}

// ------------------------------------------------------------------------------------------------ planes and labels
// The widgets draw through these wrappers so that every word on a plane finds a free spot (plane.js placeWord): lines,
// circles and dots tell the placer where they are, and a label keeps clear of them, of the zoom buttons, of the handle
// and of the other labels, and stays inside the plane.
export const drawLabel = (ctx, plane, z, text, opts) => placeWord(ctx, plane, z, typeof text === 'string' ? supText(text) : text, opts);
// One obstacle for a whole curve (cheaper than one per chord when a path has hundreds of pieces).
export function notePath(plane, pts, cost = 12) {
  if (!pts || pts.length < 2) return;
  const step = Math.max(1, Math.floor(pts.length / 80));
  const few = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
  registerObstacle(plane, { points: few, cost });
}
export function drawSegment(ctx, plane, a, b, opts = {}) {
  planeSegment(ctx, plane, a, b, { obstacle: 12, ...opts });
}
export function drawCircle(ctx, plane, center, radius, opts = {}) {
  planeCircle(ctx, plane, center, radius, { obstacle: 12, ...opts });
}
export function drawDot(ctx, plane, z, { label, labelOffset, ...opts } = {}) {
  planeDot(ctx, plane, z, opts);
  const r = opts.radius ?? 5;
  if (label) placeWord(ctx, plane, z, typeof label === 'string' ? supText(label) : label, { dx: (labelOffset && labelOffset.dx) ?? 8, dy: (labelOffset && labelOffset.dy) ?? -8, dot: r + 3 });
  else if (r >= 3.5) registerObstacle(plane, { at: z, radius: r + 2 });
}

// Phones: a plane is 4:3 (3:2 when two planes are stacked), so the plane, the verdict under it and the first control
// fit on one screen. Wider views keep the plane's own shape. Every plane gets an accessible name.
const narrow = () => { try { return window.matchMedia('(max-width: 47.99rem)').matches; } catch { return false; } };
export function mkPlane(host, opts = {}) {
  const o = { ...opts };
  if (narrow()) {
    const paired = !!(host && host.parentElement && host.parentElement.classList.contains('two-planes'));
    o.aspect = paired ? 3 / 2 : 4 / 3;
  }
  const plane = createPlane(host, o);
  return plane;
}

// After a widget has mounted: the verdict moves right under the plane(s) so it is on screen while you drag, and the
// monospace numbers go behind a "Numbers" disclosure on phones (open on wide screens). Idempotent.
export function tidyViz(host) {
  const root = host && host.querySelector('.viz');
  if (!root || root.dataset.tidy) return;
  root.dataset.tidy = '1';
  const verdict = root.querySelector('.viz-verdict');
  const stage = root.querySelector('.two-planes') || root.querySelector('.plane') ;
  if (verdict && stage) {
    let anchor = stage;
    if (!stage.classList.contains('two-planes')) { while (anchor.parentElement && !anchor.parentElement.classList.contains('viz-split') && anchor.parentElement !== root) anchor = anchor.parentElement; }
    if (anchor.parentElement && anchor.parentElement.classList.contains('viz-split')) {
      const side = anchor.parentElement.querySelector('.viz-side');
      if (side && verdict.parentElement === side) side.prepend(verdict);
    } else if (anchor.parentElement && verdict !== anchor.nextElementSibling) anchor.after(verdict);
  }
  // A button that shows or hides the numbers (not <details>: a hidden readout must still hand its text to scripts
  // and to the live region it may carry).
  for (const readout of root.querySelectorAll('.readout')) {
    if (readout.parentElement && readout.parentElement.classList.contains('viz-numbers')) continue;
    if (!readout.id) readout.id = uid('readout');
    const open = !narrow();
    const btn = h('button', { type: 'button', class: 'viz-numbers-toggle', 'aria-expanded': String(open), 'aria-controls': readout.id }, h('span', null, 'Numbers'), h('span', { class: 'viz-numbers-word', 'aria-hidden': 'true' }, open ? 'hide' : 'show'));
    const box = h('div', { class: 'viz-numbers' });
    readout.replaceWith(box);
    box.append(btn, readout);
    readout.hidden = !open;
    btn.addEventListener('click', () => { const on = readout.hidden; readout.hidden = !on; btn.setAttribute('aria-expanded', String(on)); btn.lastChild.textContent = on ? 'hide' : 'show'; });
  }
  for (const f of root.querySelectorAll('.walk-formula, .viz-formula')) f.classList.add('fit-formula');
}
