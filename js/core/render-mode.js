// js/core/render-mode.js — the render mode switch.
//   'standard': canvas 2D and three.js WebGL, as the site has always drawn.
//   'rich':     the GPU layer (js/gpu/): WebGPU where the browser has it, else WebGL2. Heavier, richer pictures.
//
// CONTRACT. Stations and views read these names. Keep the names and the shapes; change what is inside.
//   getRenderMode()           -> 'standard' | 'rich'
//   setRenderMode(mode)       the header switch calls this
//   onRenderModeChange(cb)    cb(mode) on every change -> returns unsubscribe()
//   richActive()              -> getRenderMode() === 'rich'
//   gpuSupport()              -> Promise<{ webgpu: boolean, webgl2: boolean }>, worked out once and cached
// The <html> element carries data-render="standard|rich". The choice is kept in localStorage under 'mv:render'.
// The default is 'standard'.
//
// This first version only keeps the switch. The GPU agent fills in the rest.

const KEY = 'mv:render';
const subs = new Set();
let mode = 'standard';
try { if (localStorage.getItem(KEY) === 'rich') mode = 'rich'; } catch { /* private mode */ }
if (typeof document !== 'undefined') document.documentElement.dataset.render = mode;

export const getRenderMode = () => mode;
export const richActive = () => mode === 'rich';

export function setRenderMode(next) {
  mode = next === 'rich' ? 'rich' : 'standard';
  try { localStorage.setItem(KEY, mode); } catch { /* private mode */ }
  if (typeof document !== 'undefined') document.documentElement.dataset.render = mode;
  for (const cb of [...subs]) { try { cb(mode); } catch { /* a listener must not break the switch */ } }
}

export function onRenderModeChange(cb) {
  subs.add(cb);
  return () => subs.delete(cb);
}

let support = null;
export function gpuSupport() {
  if (support) return support;
  support = (async () => {
    let webgpu = false;
    let webgl2 = false;
    try { webgpu = !!(typeof navigator !== 'undefined' && navigator.gpu && await navigator.gpu.requestAdapter()); } catch { webgpu = false; }
    try { webgl2 = typeof document !== 'undefined' && !!document.createElement('canvas').getContext('webgl2'); } catch { webgl2 = false; }
    return { webgpu, webgl2 };
  })();
  return support;
}
