// js/gpu/shared.js — one hidden GPU canvas that paints domain colourings for every 2D canvas that asks.
// js/core/domaincolor.js uses it in rich mode: the caller keeps its own canvas and its 2D context, and this module
// draws the function on the GPU (at up to twice the size, so edges are smooth) and copies the picture across.
//
//   paint(target, { f, src, xRange, yRange, rings, time, contour }, wake) -> 'drawn' | 'later' | 'no'
//     'drawn'  the picture is on `target` (on the WebGPU readback testing path: will be, in a moment)
//     'later'  the GPU or this function's shader is still being set up; wake() is called when it is worth asking again
//     'no'     this function cannot go to the GPU (or the GPU is gone): draw it on the CPU
//
// One view serves every caller, so a page with many pictures still holds one device or one WebGL context.
import { compileExpr } from './expr.js';
import { createFieldView } from './view.js';
import { getBackend, readbackPresent } from './device.js';

let view = null;
let starting = null;
let restarts = 0;
let broken = false;
let queue = Promise.resolve();          // the readback path draws one picture at a time
const building = new Map();             // function key -> true while its shaders are being built
const unusable = new Set();             // function keys whose shaders failed twice
const strikes = new Set();              // function keys whose shaders failed once
const checked = new WeakMap();          // f -> true when the source really is this function

async function start() {
  for (let attempt = 0; attempt < 2; attempt++) {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const v = await createFieldView(canvas, { flow: false, onLost: () => { if (view === v) { try { v.destroy(); } catch { /* gone */ } view = null; starting = null; } } });
    if (v) return v;
    if (!(await getBackend())) break;
  }
  return null;
}

// The source text must compute the same values as f: a stray .src on some other function must not repaint it wrongly.
function sameFunction(f, c) {
  if (checked.has(f)) return checked.get(f);
  let ok = true;
  for (const z of [{ re: 0.31, im: 0.47 }, { re: -1.2, im: 0.6 }, { re: 0.8, im: -1.7 }]) {
    let a = null;
    let b = null;
    try { a = f(z); b = c.f(z); } catch { ok = false; break; }
    if (typeof a === 'number') a = { re: a, im: 0 };
    const fa = a && Number.isFinite(a.re) && Number.isFinite(a.im);
    const fb = b && Number.isFinite(b.re) && Number.isFinite(b.im);
    if (fa !== fb) { ok = false; break; }
    if (fa && Math.hypot(a.re - b.re, a.im - b.im) > 1e-9 * (1 + Math.hypot(a.re, a.im))) { ok = false; break; }
  }
  checked.set(f, ok);
  return ok;
}

export function paint(target, p, wake) {
  if (broken || typeof document === 'undefined') return 'no';
  let c;
  try { c = compileExpr(p.src); } catch { return 'no'; }
  if (unusable.has(c.key) || (typeof p.f === 'function' && !sameFunction(p.f, c))) return 'no';
  const again = () => { try { if (wake) wake(); } catch { /* the caller's business */ } };
  if (!view) {
    if (!starting) {
      if (restarts >= 5) { broken = true; return 'no'; }
      restarts += 1;
      starting = start().then((v) => { view = v; if (!v) broken = true; });
    }
    starting.then(again);
    return 'later';
  }
  if (!view.useReady(c)) {
    if (!building.has(c.key)) {
      building.set(c.key, true);
      const v = view;
      // One failure may be the device dying under the build; a second one is the shader.
      v.setFunction(c).catch(() => { if (strikes.has(c.key)) unusable.add(c.key); strikes.add(c.key); }).then(() => { building.delete(c.key); again(); });
    }
    return 'later';
  }
  const W = target.width;
  const H = target.height;
  if (!(W >= 1) || !(H >= 1)) return 'no';
  const ss = Math.max(1, Math.min(2, Math.sqrt(4e6 / (W * H))));
  const gw = Math.max(1, Math.round(W * ss));
  const gh = Math.max(1, Math.round(H * ss));
  const v = view;
  const draw = () => {
    if (v !== view || !v.useReady(c)) return false;
    const canvas = v.canvas;
    if (canvas.width !== gw) canvas.width = gw;
    if (canvas.height !== gh) canvas.height = gh;
    v.set({ rings: p.rings !== false, contour: Number.isFinite(p.contour) ? p.contour : 0, aa: true, colorOn: true, dim: 0, flowOn: false });
    v.setView({ cx: (p.xRange[0] + p.xRange[1]) / 2, cy: (p.yRange[0] + p.yRange[1]) / 2, hx: (p.xRange[1] - p.xRange[0]) / 2, hy: (p.yRange[1] - p.yRange[0]) / 2 });
    return v.render(p.time || 0, 0);
  };
  const copy = () => {
    const ctx = target.getContext('2d');
    if (!ctx || target.width !== W || target.height !== H) return false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(v.canvas, 0, 0, gw, gh, 0, 0, W, H);
    return true;
  };
  if (readbackPresent() && v.kind === 'webgpu') {
    queue = queue.then(async () => { if (draw()) { await v.settled(); copy(); } }).catch(() => {});
    return 'drawn';
  }
  if (!draw()) return 'no';
  return copy() ? 'drawn' : 'no';
}

/** For tests: what the shared painter holds. */
export function sharedInfo() {
  return { kind: view ? view.kind : null, broken, restarts, unusable: unusable.size };
}
