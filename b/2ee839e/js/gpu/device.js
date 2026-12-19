// js/gpu/device.js — which GPU path this browser gets, and the one shared WebGPU device.
//
//   getBackend()      -> Promise<'webgpu' | 'webgl2' | null>   WebGPU first, WebGL2 second, else nothing.
//                        Follows gpuSupport() of js/core/render-mode.js, so the ?gpu= testing switch applies.
//   getDevice()       -> Promise<GPUDevice | null>   one device for every WebGPU view on the page. When the device
//                        is lost it is forgotten: the next call asks for a new one.
//   onDeviceLost(cb)  -> unsubscribe. cb(info) when the shared device is lost, whatever the reason (nothing here
//                        ever destroys it on purpose). After three losses WebGPU is given up for the visit.
//   failBackend(kind) Mark a backend as broken for this visit (a pipeline that will not compile, a device that keeps
//                     dying). getBackend() then answers with the next one down.
//
// A WebGL2 view owns its own context on its own canvas, so there is nothing to share on that path.
import { gpuSupport } from '../core/render-mode.js';

const failed = new Set();
const lostSubs = new Set();
let devicePromise = null;
let losses = 0;

export async function getBackend() {
  const s = await gpuSupport();
  if (s.webgpu && !failed.has('webgpu')) return 'webgpu';
  if (s.webgl2 && !failed.has('webgl2')) return 'webgl2';
  return null;
}

/** A testing switch: ?gpupresent=readback (or localStorage 'mv:gpupresent') makes WebGPU views draw into a texture
    and copy it to the canvas through the CPU. For machines whose WebGPU cannot present (headless, software). */
export function readbackPresent() {
  let v = null;
  try { v = new URLSearchParams(location.search).get('gpupresent'); } catch { /* no location */ }
  if (!v) { try { v = localStorage.getItem('mv:gpupresent'); } catch { /* private mode */ } }
  return v === 'readback';
}

export function failBackend(kind) {
  failed.add(kind);
  if (kind === 'webgpu') devicePromise = null;
}

export function onDeviceLost(cb) {
  lostSubs.add(cb);
  return () => lostSubs.delete(cb);
}

export function getDevice() {
  if (devicePromise) return devicePromise;
  const mine = (async () => {
    try {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) return null;
      const device = await adapter.requestDevice();
      device.lost.then((info) => {
        if (devicePromise === mine) devicePromise = null;
        losses += 1;
        if (losses >= 3) failed.add('webgpu');       // a device that keeps dying: stop asking for it
        for (const cb of [...lostSubs]) { try { cb(info); } catch { /* a listener must not break the others */ } }
      });
      return device;
    } catch {
      return null;
    }
  })();
  devicePromise = mine;
  mine.then((d) => { if (!d && devicePromise === mine) { devicePromise = null; failed.add('webgpu'); } });
  return mine;
}

/** Device pixels for a canvas of this CSS size, with the pixel count capped (phones have dense screens). */
export function pixelSize(cssW, cssH, maxPixels = 2.4e6) {
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  let w = Math.max(1, Math.round(cssW * dpr));
  let h = Math.max(1, Math.round(cssH * dpr));
  const over = (w * h) / maxPixels;
  if (over > 1) { const k = 1 / Math.sqrt(over); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k)); }
  return { w, h };
}
