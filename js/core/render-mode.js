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
// Also here:
//   gpuOverride()             -> 'webgpu' | 'webgl2' | 'none' | null. A testing switch: the query ?gpu=webgl2 (or
//                                ?gpu=none, ?gpu=webgpu) or the localStorage key 'mv:gpu' narrows what gpuSupport()
//                                reports, so the WebGL2 fallback and the no-GPU path can be seen on any machine.
// A saved 'rich' on a browser with no GPU falls back to 'standard' for the visit (the saved choice is kept).

const KEY = 'mv:render';
const OVERRIDE_KEY = 'mv:gpu';
const subs = new Set();
let mode = 'standard';
try { if (localStorage.getItem(KEY) === 'rich') mode = 'rich'; } catch { /* private mode */ }
const stamp = () => { if (typeof document !== 'undefined') document.documentElement.dataset.render = mode; };
stamp();

export const getRenderMode = () => mode;
export const richActive = () => mode === 'rich';

function apply(next, persist) {
  const want = next === 'rich' ? 'rich' : 'standard';
  if (persist) { try { localStorage.setItem(KEY, want); } catch { /* private mode */ } }
  if (want === mode) { stamp(); return; }
  mode = want;
  stamp();
  for (const cb of [...subs]) { try { cb(mode); } catch { /* a listener must not break the switch */ } }
}

export function setRenderMode(next) {
  apply(next, true);
}

export function onRenderModeChange(cb) {
  subs.add(cb);
  return () => subs.delete(cb);
}

export function gpuOverride() {
  let v = null;
  try { v = new URLSearchParams(location.search).get('gpu'); } catch { /* no location */ }
  if (!v) { try { v = localStorage.getItem(OVERRIDE_KEY); } catch { /* private mode */ } }
  return v === 'webgpu' || v === 'webgl2' || v === 'none' ? v : null;
}

let support = null;
export function gpuSupport() {
  if (support) return support;
  support = (async () => {
    const only = gpuOverride();
    let webgpu = false;
    let webgl2 = false;
    if (only !== 'none' && only !== 'webgl2') {
      try { webgpu = !!(typeof navigator !== 'undefined' && navigator.gpu && await navigator.gpu.requestAdapter()); } catch { webgpu = false; }
    }
    if (only !== 'none' && only !== 'webgpu') {
      try {
        const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
        const gl = c && c.getContext('webgl2');
        webgl2 = !!gl;
        // Hand the probe context back at once: a page may hold only a handful of WebGL contexts.
        const lose = gl && gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch { webgl2 = false; }
    }
    if (!webgpu && !webgl2 && mode === 'rich') apply('standard', false);
    return { webgpu, webgl2 };
  })();
  return support;
}
