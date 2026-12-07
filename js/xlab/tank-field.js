// js/xlab/tank-field.js — the numbers behind the fluid tank, worked out once per function on the CPU.
//
//   bakeField(src, drive, n, view) -> { n, base, force, sampleB, hueAt, capH, capV, poles }
//     base  Float32Array n*n*4: [ B, r, g, b ]      B in 0..1 is the still water height, rgb the water tint
//     force Float32Array n*n*4: [ u, v, cos, sin ]  (u, v) is the Pólya field conj f, scaled so the cap is 1;
//                                                   (cos, sin) is the direction of f, for the ink colour
//   drawStill(canvas, field, theme, inset) paints the same thing from above with the 2D canvas (poster and fallback).
//
// The formula goes through the site's shader compiler (js/gpu/expr.js): its evalIR runs the very steps a shader
// would run, so a typed formula means the same thing here as in the rest of the site. No DOM is needed to bake.
import { compileExpr } from '../gpu/expr.js';

export const DRIVES = Object.freeze([
  { id: 'height', label: 'Height = |f|',
    says: 'Height is the size |f(z)|, squeezed by a log and cut off near poles. Colour is the angle arg f(z).' },
  { id: 'flow', label: 'Flow',
    says: 'The water runs along the Pólya field, the conjugate of f(z). Ink takes the colour of arg f(z) where it lands.',
    more: 'Where f is analytic this field has no sources and no swirl. So the water does not pile up or spin, except at poles, where the speed is capped.' },
  { id: 'stretch', label: "Stretch = |f′|",
    says: 'Height is the stretch |f′(z)|, squeezed by a log. Colour is the turn arg f′(z).' },
]);

export const FUNCTIONS = Object.freeze([
  { src: 'z^2', label: 'z²' },
  { src: '1/z', label: '1/z' },
  { src: 'exp(z)', label: 'eᶻ' },
  { src: 'sin(z)', label: 'sin z' },
  { src: '(z^2-1)/(z^2+1)', label: '(z²−1)/(z²+1)' },
]);

export const WATER_TINT = [0.42, 0.78, 0.95];   // the plain water of the Flow drive

// The house hue (js/core/domaincolor.js colorXY) at lightness 0.5: red at arg 0, yellow-green at i, cyan at -1.
export function houseHue(cos, sin, out = [0, 0, 0]) {
  let h = Math.atan2(sin, cos) / (2 * Math.PI);
  if (!(h >= 0)) h = Number.isFinite(h) ? h + 1 : 0;
  const h12 = h * 12;
  for (let c = 0; c < 3; c++) {
    const k = (h12 + (c === 0 ? 0 : c === 1 ? 8 : 4)) % 12;
    out[c] = 0.5 - 0.4 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  }
  return out;
}

const median = (arr) => {
  const a = Array.from(arr).filter(Number.isFinite).sort((p, q) => p - q);
  return a.length ? a[a.length >> 1] : 0;
};

export function bakeField(src, drive, n = 128, view = { cx: 0, cy: 0, half: 2 }) {
  const f = compileExpr(src).f;
  const N = n * n;
  const base = new Float32Array(N * 4);
  const force = new Float32Array(N * 4);
  const magF = new Float64Array(N);
  const magQ = new Float64Array(N);
  const wre = new Float64Array(N), wim = new Float64Array(N);
  const qre = new Float64Array(N), qim = new Float64Array(N);
  const stretch = drive === 'stretch';
  const hh = 1e-5 * Math.max(1, view.half);
  const z = { re: 0, im: 0 };
  const at = (x, y) => { z.re = x; z.im = y; try { return f(z); } catch { return { re: NaN, im: NaN }; } };
  for (let j = 0; j < n; j++) {
    const y = view.cy + ((j + 0.5) / n * 2 - 1) * view.half;
    for (let i = 0; i < n; i++) {
      const x = view.cx + ((i + 0.5) / n * 2 - 1) * view.half;
      const k = j * n + i;
      const w = at(x, y);
      wre[k] = w.re; wim[k] = w.im;
      magF[k] = Math.hypot(w.re, w.im);
      if (stretch) {
        const a = at(x + hh, y), b = at(x - hh, y);
        qre[k] = (a.re - b.re) / (2 * hh); qim[k] = (a.im - b.im) / (2 * hh);
        magQ[k] = Math.hypot(qre[k], qim[k]);
      } else { qre[k] = w.re; qim[k] = w.im; magQ[k] = magF[k]; }
    }
  }
  let maxF = 0, maxQ = 0, poles = 0;
  for (let k = 0; k < N; k++) {
    if (Number.isFinite(magF[k])) maxF = Math.max(maxF, magF[k]);
    if (Number.isFinite(magQ[k])) maxQ = Math.max(maxQ, magQ[k]);
  }
  const medF = median(magF), medQ = median(magQ);
  // The caps: the largest value on the patch, unless a pole makes that far larger than the typical value.
  const capV = Math.max(1e-9, Math.min(maxF, 8 * (medF || maxF)) || 1);
  const capH = Math.max(1e-9, Math.min(maxQ, 10 * (medQ || maxQ)) || 1);
  const logCap = Math.log1p(capH);
  const rgb = [0, 0, 0];
  for (let k = 0; k < N; k++) {
    const o = k * 4;
    // still height and tint
    const m = magQ[k];
    const fin = Number.isFinite(m);
    let B = fin ? Math.min(1, Math.log1p(m) / logCap) : 1;
    if (drive === 'flow') B = 0.5;
    base[o] = B;
    if (drive === 'flow') { base[o + 1] = WATER_TINT[0]; base[o + 2] = WATER_TINT[1]; base[o + 3] = WATER_TINT[2]; }
    else if (!fin || m === 0) { base[o + 1] = base[o + 2] = base[o + 3] = 0.9; }
    else { houseHue(qre[k] / m, qim[k] / m, rgb); base[o + 1] = rgb[0]; base[o + 2] = rgb[1]; base[o + 3] = rgb[2]; }
    // the Pólya field conj f, capped
    const mf = magF[k];
    if (Number.isFinite(mf) && mf > 0) {
      const s = 1 / Math.max(mf, capV);
      force[o] = wre[k] * s; force[o + 1] = -wim[k] * s;
      force[o + 2] = wre[k] / mf; force[o + 3] = wim[k] / mf;
      if (mf > capV) poles++;
    } else { force[o] = 0; force[o + 1] = 0; force[o + 2] = 1; force[o + 3] = 0; if (!Number.isFinite(mf)) poles++; }
  }
  const pick = (arr, ch, x, y) => {      // x, y in -1..1 across the tank; bilinear
    const fx = Math.max(0, Math.min(n - 1, (x * 0.5 + 0.5) * n - 0.5));
    const fy = Math.max(0, Math.min(n - 1, (y * 0.5 + 0.5) * n - 0.5));
    const i0 = Math.floor(fx), j0 = Math.floor(fy);
    const i1 = Math.min(n - 1, i0 + 1), j1 = Math.min(n - 1, j0 + 1);
    const tx = fx - i0, ty = fy - j0;
    const g = (i, j) => arr[(j * n + i) * 4 + ch];
    return (g(i0, j0) * (1 - tx) + g(i1, j0) * tx) * (1 - ty) + (g(i0, j1) * (1 - tx) + g(i1, j1) * tx) * ty;
  };
  return {
    n, src, drive, view, base, force, capH, capV, poles,
    sampleB: (x, y) => pick(base, 0, x, y),
    hueAt: (x, y, out) => houseHue(pick(force, 2, x, y), pick(force, 3, x, y), out),
    flowAt: (x, y) => [pick(force, 0, x, y), pick(force, 1, x, y)],
  };
}

/** The tank from straight above, drawn with the 2D canvas. theme: { floor:[r,g,b], grid, axis, dark }.
 *  inset: canvas pixels to keep free at the top and the bottom (the controls sit there). */
export function drawStill(canvas, field, theme, inset = { top: 0, bottom: 0 }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const n = field.n;
  const W = canvas.width, H = canvas.height;
  const img = new ImageData(n, n);
  const fl = theme.floor;
  const flow = field.drive === 'flow';
  const sigma = flow ? 1.0 : 1.7;
  const B = (i, j) => field.base[(Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i))) * 4];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 4;
      const depth = 0.12 + 0.66 * field.base[o];
      const light = Math.max(0.55, Math.min(1.25, 1 + 6 * ((B(i - 1, j) - B(i + 1, j)) + (B(i, j + 1) - B(i, j - 1)))));
      const p = ((n - 1 - j) * n + i) * 4;        // the canvas has y down
      for (let c = 0; c < 3; c++) {
        const col = field.base[o + 1 + c];
        const T = Math.exp(-sigma * depth * (1.03 - 0.92 * col));
        const S = (1 - Math.exp(-sigma * depth)) * col * (theme.dark ? 0.95 : 0.6);
        img.data[p + c] = Math.max(0, Math.min(255, 255 * (fl[c] * T + S * (1 - T * 0.5)) * light));
      }
      img.data[p + 3] = 255;
    }
  }
  const tmp = document.createElement('canvas');
  tmp.width = n; tmp.height = n;
  tmp.getContext('2d').putImageData(img, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const free = Math.max(H * 0.3, H - inset.top - inset.bottom);
  const side = Math.min(W, free) * 0.94;
  const x0 = (W - side) / 2, y0 = inset.top + (free - side) / 2;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tmp, x0, y0, side, side);
  // the grid of the z-plane, one line per unit
  const v = field.view;
  const X = (x) => x0 + ((x - v.cx) / v.half * 0.5 + 0.5) * side;
  const Y = (y) => y0 + (0.5 - (y - v.cy) / v.half * 0.5) * side;
  ctx.lineWidth = Math.max(1, W / 600);
  for (let t = Math.ceil(v.cx - v.half); t <= v.cx + v.half; t++) {
    ctx.strokeStyle = t === 0 ? theme.axis : theme.grid;
    ctx.globalAlpha = t === 0 ? 0.9 : 0.45;
    ctx.beginPath(); ctx.moveTo(X(t), y0); ctx.lineTo(X(t), y0 + side); ctx.stroke();
  }
  for (let t = Math.ceil(v.cy - v.half); t <= v.cy + v.half; t++) {
    ctx.strokeStyle = t === 0 ? theme.axis : theme.grid;
    ctx.globalAlpha = t === 0 ? 0.9 : 0.45;
    ctx.beginPath(); ctx.moveTo(x0, Y(t)); ctx.lineTo(x0 + side, Y(t)); ctx.stroke();
  }
  if (flow) {                       // short arrows along the Pólya field
    ctx.globalAlpha = 0.85; ctx.strokeStyle = theme.axis; ctx.fillStyle = theme.axis;
    const m = 11, len = side / m * 0.42;
    for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) {
      const x = (a + 0.5) / m * 2 - 1, y = (b + 0.5) / m * 2 - 1;
      const [u, w] = field.flowAt(x, y);
      const s = Math.hypot(u, w);
      if (s < 1e-3) continue;
      const px = x0 + (x * 0.5 + 0.5) * side, py = y0 + (0.5 - y * 0.5) * side;
      const dx = u / s * len * Math.min(1, 0.35 + s), dy = -w / s * len * Math.min(1, 0.35 + s);
      ctx.beginPath(); ctx.moveTo(px - dx / 2, py - dy / 2); ctx.lineTo(px + dx / 2, py + dy / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(px + dx / 2, py + dy / 2, Math.max(1.5, W / 400), 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = theme.axis; ctx.lineWidth = Math.max(1.5, W / 400);
  ctx.strokeRect(x0, y0, side, side);
}
