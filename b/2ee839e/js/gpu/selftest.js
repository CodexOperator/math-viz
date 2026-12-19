// js/gpu/selftest.js — draw functions on the real GPU and compare the pixels with the CPU colours.
// Used by `node tools/check-gpu.mjs --browser` (and handy in the console: (await import('/js/gpu/selftest.js')).runSelfTest()).
// Not loaded by the site itself.
//
// For each source: a 48 x 48 picture on whichever backend getBackend() gives (so ?gpu=webgl2 tests the fallback), read
// back through a 2D canvas, against colorXY(f(z)) at every pixel centre, f from js/core/parse.js (zeta from
// js/viz/zeta-lib.js). A pixel agrees when every channel is within 6 of 255. A function passes when at least 95% of
// its pixels agree: the rest sit on branch cuts, on ring edges and next to poles, where one part in 10^7 of z flips
// the colour.
import { compile } from '../core/parse.js';
import { colorXY } from '../core/domaincolor.js';
import { zeta } from '../viz/zeta-lib.js';
import { createFieldView } from './view.js';

const N = 48;

export async function runSelfTest(sources = ['z', 'z^2', '1/z', 'exp(z)', 'sin(z)', 'sqrt(z)', 'zeta(z)']) {
  const failures = [];
  let checks = 0;
  let worst = { src: '', agree: 2 };
  const canvas = document.createElement('canvas');
  canvas.width = N;
  canvas.height = N;
  const view = await createFieldView(canvas, { flow: false });
  if (!view) return { checks: 0, failures: ['no GPU backend started'], summary: 'no backend' };
  const flat = document.createElement('canvas');
  flat.width = N;
  flat.height = N;
  const ctx = flat.getContext('2d', { willReadFrequently: true });
  const tmp = [0, 0, 0];
  view.set({ aa: false, contour: 0, rings: true, colorOn: true, dim: 0 });
  for (const src of sources) {
    const isZeta = src === 'zeta(z)';
    const win = isZeta ? { cx: 0.4, cy: 17.3, hx: 5.2, hy: 5.2 } : { cx: 0.13, cy: -0.07, hx: 2.3, hy: 2.3 };
    const cpu = isZeta ? zeta : compile(src).f;
    try {
      await view.setFunction(src);
    } catch (err) {
      failures.push(`${src}: the shader did not build: ${err && err.message ? err.message : err}`);
      continue;
    }
    view.setView(win);
    if (!view.render(0, 0)) { failures.push(`${src}: nothing was drawn`); continue; }
    await view.settled();
    ctx.drawImage(canvas, 0, 0);
    const px = ctx.getImageData(0, 0, N, N).data;
    let agree = 0;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const z = { re: win.cx + win.hx * ((i + 0.5) / N * 2 - 1), im: win.cy + win.hy * (1 - (j + 0.5) / N * 2) };
        let w = { re: NaN, im: NaN };
        try { w = cpu(z); } catch { /* grey */ }
        colorXY(w.re, w.im, tmp, true);
        const k = (j * N + i) * 4;
        // |w| within rounding of a power of two sits exactly on a ring edge (z^2/|z|^2 has |w| = 1 everywhere):
        // either side of the edge is a right answer there.
        const lg = Math.log2(Math.hypot(w.re, w.im));
        const onEdge = Number.isFinite(lg) && Math.abs(lg - Math.round(lg)) < 1e-4;
        if (onEdge || (Math.abs(px[k] - tmp[0]) <= 6 && Math.abs(px[k + 1] - tmp[1]) <= 6 && Math.abs(px[k + 2] - tmp[2]) <= 6)) agree += 1;
      }
    }
    const frac = agree / (N * N);
    checks += 1;
    if (frac < worst.agree) worst = { src, agree: frac };
    if (frac < 0.95) failures.push(`${src}: only ${(100 * frac).toFixed(1)}% of the pixels match the CPU colours`);
  }
  view.destroy();
  return { checks, failures, backend: view.kind, summary: `${checks} functions drawn with ${view.kind}; the worst match is ${(100 * worst.agree).toFixed(1)}% of pixels (${worst.src}).` };
}
