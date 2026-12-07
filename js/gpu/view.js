// js/gpu/view.js — one GPU picture of a function on one canvas: live domain colouring, and (optionally) a particle
// flow with fading trails laid over it. WebGPU when the browser has it, else WebGL2; the two draw the same picture.
//
//   const view = await createFieldView(canvas, { flow: true, maxCount: 200000, onLost });   // null: no GPU path
//   await view.setFunction('1/(z^2 + 1)');      // text in the parse.js grammar, 'zeta(z)', or a compileExpr() result
//   view.set({ field: 'polya', colorBy: 'speed', count: 120000, colorOn: true, flowOn: true, dim: 0.55, ... });
//   view.setView({ cx, cy, hx, hy });           // the centre and the half-extents of the window, in units of z
//   view.render(seconds, dt);                   // one frame; the caller owns the clock and the canvas size
//   view.destroy();                             // frees every GPU resource; always call it on unmount
//
// Options of set():
//   rings      true | false   the modulus rings of the house colouring
//   contour    0..1           strength of the phase contours (twelve bands of arg f that drift with time)
//   aa         true | false   fade rings and contours where they are finer than a pixel (false: exactly the CPU colours)
//   colorOn    true | false   draw the domain colouring; false: a plain background
//   dim        0..1           blend the colouring towards the background (so the particles stand out)
//   flowOn     true | false   run and draw the particles (needs { flow: true } at creation)
//   field      'polya' | 'flow' | 'newton'    conj f(z)  |  z' = f(z)  |  z' = -f(z)/f'(z)
//   colorBy    'speed' | 'arg'
//   count      particles in use (<= maxCount)
//   speed      window half-widths per second at full speed          trail   seconds for a trail to fade
//   width      stroke width in device pixels                         alpha   stroke opacity (a multiplier)
//   coverage   how many times over the strokes of all particles would cover the picture (sets the ink per stroke)
//   life       seconds a particle lives                              bg, slow, fast   [r, g, b] in 0..1
//
// onLost() is called once if the GPU device or the WebGL context dies; the view is then dead: destroy it and make a
// new one (js/stations/flow.js does), or fall back to the CPU.
import { compileExpr } from './expr.js';
import { getBackend, getDevice, onDeviceLost, failBackend, readbackPresent } from './device.js';

const FIELD_KIND = { polya: 0, flow: 1, newton: 2 };

/** The field a particle follows, on the CPU (double precision), from a compiled function. */
export function fieldValue(compiled, kind, z, h = 1e-4) {
  const w = compiled.f(z);
  if (kind === 'polya') return { re: w.re, im: -w.im };
  if (kind === 'flow') return w;
  const a = compiled.f({ re: z.re + h, im: z.im });
  const b = compiled.f({ re: z.re - h, im: z.im });
  const d = { re: (a.re - b.re) / (2 * h), im: (a.im - b.im) / (2 * h) };
  const den = d.re * d.re + d.im * d.im;
  return { re: -(w.re * d.re + w.im * d.im) / den, im: -(w.im * d.re - w.re * d.im) / den };
}

/** The typical speed of the field over a window: the median of |v| on a grid. Particles move at sqrt(s/(s + this)). */
export function typicalSpeed(compiled, kind, { cx, cy, hx, hy }) {
  const speeds = [];
  const n = 11;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const z = { re: cx + hx * ((i + 0.37) / n * 2 - 1), im: cy + hy * ((j + 0.61) / n * 2 - 1) };
      const v = fieldValue(compiled, kind, z, hx * 2e-3);
      const s = Math.hypot(v.re, v.im);
      if (Number.isFinite(s) && s > 0) speeds.push(s);
    }
  }
  if (!speeds.length) return 1;
  speeds.sort((a, b) => a - b);
  return Math.min(1e12, Math.max(1e-12, speeds[speeds.length >> 1]));
}

export async function createFieldView(canvas, { flow = false, maxCount = 120000, onLost = null } = {}) {
  let backend = null;
  let kind = await getBackend();
  let stopLost = () => {};
  let lostOnce = false;
  const fireLost = () => { if (!lostOnce) { lostOnce = true; if (onLost) { try { onLost(); } catch { /* the caller's business */ } } } };
  if (kind === 'webgpu') {
    try {
      const device = await getDevice();
      if (!device) throw new Error('no device');
      const { createWebGPUView } = await import('./view-webgpu.js');
      stopLost = onDeviceLost(fireLost);   // before the pipelines are built: a device lost during the build must be heard
      backend = await createWebGPUView(canvas, device, { flow, maxCount, readback: readbackPresent() });
    } catch (err) {
      stopLost();
      stopLost = () => {};
      console.warn('[mv] WebGPU did not start; trying WebGL2.', err && err.message ? err.message : err);
      failBackend('webgpu');
      kind = await getBackend();
      if (kind === 'webgl2') return null;   // this canvas may already belong to WebGPU: the caller retries on a fresh one
    }
  }
  if (!backend && kind === 'webgl2') {
    try {
      const { createWebGLView } = await import('./view-webgl.js');
      backend = createWebGLView(canvas, { flow, maxCount, onLost: fireLost });
    } catch (err) {
      console.warn('[mv] WebGL2 did not start.', err && err.message ? err.message : err);
      failBackend('webgl2');
      return null;
    }
  }
  if (!backend) return null;

  const S = new Float32Array(40);
  const o = {
    rings: true, contour: 0, aa: true, colorOn: true, dim: 0, flowOn: flow, field: 'polya', colorBy: 'speed',
    count: maxCount, speed: 0.3, trail: 0.8, width: 1.6, alpha: 1, coverage: 1.3, life: 5,
    bg: [0.05, 0.07, 0.11], slow: [0.35, 0.55, 0.95], fast: [1, 0.95, 0.8],
  };
  let win = { cx: 0, cy: 0, hx: 2, hy: 2 };
  let prev = null;
  let compiled = null;
  let ref = 1;
  let refFor = null;          // the window and field the typical speed was measured for
  let frameNo = 0;
  let destroyed = false;

  function measure() {
    if (!compiled) return;
    const stale = !refFor || refFor.c !== compiled || refFor.field !== o.field
      || Math.abs(Math.log(refFor.hx / win.hx)) > 0.25 || Math.hypot(refFor.cx - win.cx, refFor.cy - win.cy) > 0.5 * Math.max(win.hx, win.hy);
    if (!stale) return;
    try { ref = typicalSpeed(compiled, o.field, win); } catch { ref = 1; }
    refFor = { c: compiled, field: o.field, cx: win.cx, cy: win.cy, hx: win.hx };
  }

  return {
    kind: backend.kind,
    canvas,
    async setFunction(srcOrCompiled) {
      const c = typeof srcOrCompiled === 'string' ? compileExpr(srcOrCompiled) : srcOrCompiled;
      await backend.setFunction(c);
      compiled = c;
      refFor = null;
    },
    /** Switch to a function whose shaders are already built, without waiting. False when they are not. */
    useReady(c) {
      if (compiled === c) return true;
      if (!backend.useCached || !backend.useCached(c.key)) return false;
      compiled = c;
      refFor = null;
      return true;
    },
    set(next) {
      const before = `${o.field}|${o.colorBy}|${o.flowOn}`;
      Object.assign(o, next);
      if (before !== `${o.field}|${o.colorBy}|${o.flowOn}`) backend.clearTrails();
    },
    setView(v) {
      win = { cx: +v.cx, cy: +v.cy, hx: Math.abs(+v.hx) || 1, hy: Math.abs(+v.hy) || 1 };
    },
    clearTrails() { backend.clearTrails(); },
    /** Resolves when the frame last drawn is on the canvas (only the WebGPU readback path makes this wait). */
    settled() { return backend.settled ? backend.settled() : Promise.resolve(); },
    ready() { return !destroyed && backend.ready() && !!compiled; },
    render(time = 0, dt = 1 / 60) {
      if (destroyed || !compiled || !backend.ready()) return false;
      const step = Math.min(1 / 24, Math.max(0, dt));
      if (o.flowOn) measure();
      const p = prev || win;
      // The ink per stroke is set so the strokes of all the particles together cover the picture about `coverage`
      // times, whatever their number: more particles give a finer weave, not a whiter picture.
      const count = Math.max(1, Math.min(maxCount, o.count));
      const trailPx = Math.max(4, o.speed * (canvas.width / 2) * o.trail * 0.55);
      const alpha = Math.min(1, Math.max(0.012, o.coverage * canvas.width * canvas.height / (count * o.width * trailPx))) * o.alpha;
      S.set([win.cx, win.cy, win.hx, win.hy, p.cx, p.cy, p.hx, p.hy, canvas.width, canvas.height,
        time % 3600, step, o.rings ? 1 : 0, o.contour, o.colorOn ? Math.min(0.998, Math.max(0, o.dim)) : 1, Math.exp(-step / Math.max(0.05, o.trail)),
        o.bg[0], o.bg[1], o.bg[2], 1, o.slow[0], o.slow[1], o.slow[2], 1, o.fast[0], o.fast[1], o.fast[2], 1,
        win.hx * o.speed, ref, frameNo % 16777216, FIELD_KIND[o.field] || 0, o.colorBy === 'arg' ? 1 : 0, o.width, alpha, count,
        win.hx * 2e-3, o.aa ? 1 : 0, o.life, 0]);
      const ok = backend.frame(S, o.flowOn);
      prev = win;
      frameNo += 1;
      return ok;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopLost();
      try { backend.destroy(); } catch { /* gone */ }
    },
  };
}
