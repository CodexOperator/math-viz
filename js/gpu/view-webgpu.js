// js/gpu/view-webgpu.js — the WebGPU half of js/gpu/view.js: live domain colouring and a particle flow on one canvas.
//
// Per frame, at most three passes:
//   1. compute   every particle takes one step along the field of f (a compute shader over a storage buffer)
//   2. trails    the last frame's trails, faded and moved with the view, plus the particles' new strokes  -> a texture
//   3. scene     the domain colouring (or the plain background) with the trails laid over it          -> the canvas
// A view without the flow layer does only pass 3.
//
// Everything a shader reads is in one uniform block, written once a frame from the plain object js/gpu/view.js keeps.
import { LIB } from './expr.js';

export const UNIFORM_FLOATS = 40;

const COMMON = `
struct U {
  center: vec2f, ext: vec2f, pcenter: vec2f, pext: vec2f, res: vec2f,
  time: f32, dt: f32, rings: f32, contour: f32, dim: f32, fade: f32,
  bg: vec4f, slow: vec4f, fast: vec4f,
  adv: f32, refSpeed: f32, frame: f32, kind: f32, colorBy: f32, width: f32, alpha: f32, count: f32,
  hstep: f32, aa: f32, life: f32, pad0: f32,
}
@group(0) @binding(0) var<uniform> u: U;
struct P { pos: vec2f, prev: vec2f, age: f32, life: f32, s: f32, ang: f32 }
${LIB.wgsl}
`;

const FULL_VS = `
@vertex fn vsFull(@builtin(vertex_index) vi: u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[vi], 0.0, 1.0);
}
`;

const sceneWGSL = (fn) => `${COMMON}${fn}${FULL_VS}
@group(1) @binding(0) var trail: texture_2d<f32>;
@group(1) @binding(1) var samp: sampler;
fn shade(w: vec2f, fw: vec2f) -> vec3f {
  let m = length(w);
  var g = 0.0;                                   // how far w moves across one pixel, relative to its size
  if (m > 0.0 && !isBad(m)) { g = length(fw) / m; }
  if (isBad(g)) { g = 100.0; }
  // Where the rings or the contours are finer than a pixel they fade out instead of turning to noise.
  let ringFade = 1.0 - u.aa * smoothstep(0.25, 0.7, g * 1.4427);
  var col = houseColor(w, u.rings * ringFade);
  if (u.contour > 0.0 && m > 0.0 && !isBad(m)) {
    let h12 = atan2(w.y, w.x) / TAU * 12.0;
    let saw = fract(h12 + u.time * 0.22);
    let cFade = 1.0 - smoothstep(0.25, 0.7, g * 1.9099);
    col *= mix(1.0, 0.86 + 0.14 * saw, u.contour * cFade);
  }
  return col;
}
@fragment fn fsScene(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = fc.xy / u.res;
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  let w = f(u.center + ndc * u.ext);
  let fw = fwidth(w);
  var col = u.bg.rgb;
  if (u.dim < 0.999) { col = mix(shade(w, fw), u.bg.rgb, u.dim); }
  let t = textureSampleLevel(trail, samp, uv, 0.0);
  return vec4f(t.rgb + col * (1.0 - t.a), 1.0);
}
`;

const FIELD = `
fn fieldAt(z: vec2f) -> vec2f {
  let w = f(z);
  if (u.kind < 0.5) { return cconj(w); }            // the Polya field
  if (u.kind < 1.5) { return w; }                   // the flow z' = f(z)
  let h = vec2f(u.hstep, 0.0);                      // the Newton flow z' = -f/f'
  let d = (f(z + h) - f(z - h)) / (2.0 * u.hstep);
  return -cdiv(w, d);
}
`;

const computeWGSL = (fn) => `${COMMON}${fn}${FIELD}
@group(1) @binding(0) var<storage, read_write> ps: array<P>;
fn hash(x: u32) -> u32 {
  var h = x;
  h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; h ^= h >> 16u;
  return h;
}
fn rnd(x: u32) -> f32 { return f32(hash(x) >> 8u) / 16777216.0; }
@compute @workgroup_size(64)
fn advance(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= u32(u.count)) { return; }
  var p = ps[i];
  let seed = i * 4u + u32(u.frame) * 2654435761u;
  let v = fieldAt(p.pos);
  let sp = length(v);
  let rel = (p.pos - u.center) / u.ext;
  var again = p.age >= p.life || isBad(v.x) || isBad(v.y) || isBad(sp) || abs(rel.x) > 1.06 || abs(rel.y) > 1.06;
  if (!again) {
    let s = sp / (sp + u.refSpeed);
    let dir = v / max(sp, 1e-30);
    p.prev = p.pos;
    p.pos = p.pos + dir * (sqrt(s) * u.adv * u.dt);
    p.age = p.age + u.dt;
    p.s = s;
    p.ang = atan2(v.y, v.x);
    if (isBad(p.pos.x) || isBad(p.pos.y)) { again = true; }
  }
  if (again) {
    let q = vec2f(rnd(seed), rnd(seed + 1u)) * 2.0 - 1.0;
    p.pos = u.center + q * u.ext * 1.04;
    p.prev = p.pos;
    p.age = 0.0;
    p.life = u.life * (0.35 + 0.9 * rnd(seed + 2u));
    p.s = 0.0;
    p.ang = 0.0;
  }
  ps[i] = p;
}
`;

const particleWGSL = `${COMMON}
@group(1) @binding(0) var<storage, read> ps: array<P>;
struct VO { @builtin(position) pos: vec4f, @location(0) col: vec4f, @location(1) side: f32 }
@vertex fn vsParticle(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VO {
  var corners = array<vec2f, 6>(vec2f(0.0, -1.0), vec2f(1.0, -1.0), vec2f(0.0, 1.0), vec2f(0.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
  let c = corners[vi];
  let p = ps[ii];
  let hr = u.res * 0.5;
  let b = (p.pos - u.center) / u.ext * hr;       // the head, in pixels from the centre
  var a = (p.prev - u.center) / u.ext * hr;      // the tail
  var d = b - a;
  let len = length(d);
  var dir = vec2f(1.0, 0.0);
  if (len > 1e-3 && len < 40.0) { dir = d / len; } else { a = b; }   // a jump (a respawn, a zoom): draw a dot
  let n = vec2f(-dir.y, dir.x);
  let hw = u.width * 0.5;
  let along = mix(a - dir * hw, b + dir * hw, c.x);
  let px = along + n * (c.y * hw);
  var o: VO;
  o.pos = vec4f(px / hr, 0.0, 1.0);
  let vis = smoothstep(0.0, 0.25, p.age) * (1.0 - smoothstep(p.life - 0.6, p.life, p.age));
  var rgb = mix(u.slow.rgb, u.fast.rgb, smoothstep(0.05, 0.85, p.s));
  if (u.colorBy > 0.5) { rgb = houseColor(vec2f(cos(p.ang), sin(p.ang)), 0.0); rgb = mix(rgb, u.fast.rgb, 0.18); }
  o.col = vec4f(rgb, u.alpha * vis * (0.35 + 0.65 * sqrt(p.s)));
  o.side = c.y;
  return o;
}
@fragment fn fsParticle(v: VO) -> @location(0) vec4f {
  let a = v.col.a * (1.0 - v.side * v.side);
  return vec4f(v.col.rgb * a, a);
}
`;

const fadeWGSL = `${COMMON}${FULL_VS}
@group(1) @binding(0) var trail: texture_2d<f32>;
@group(1) @binding(1) var samp: sampler;
@fragment fn fsFade(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = fc.xy / u.res;
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  let pn = (u.center + ndc * u.ext - u.pcenter) / u.pext;     // where this point was on the last frame
  let puv = vec2f(pn.x * 0.5 + 0.5, 0.5 - pn.y * 0.5);
  let t = textureSampleLevel(trail, samp, puv, 0.0);
  if (puv.x < 0.0 || puv.y < 0.0 || puv.x > 1.0 || puv.y > 1.0) { return vec4f(0.0); }
  return max(t * u.fade - vec4f(0.0025), vec4f(0.0));
}
`;

const TRAIL_FORMAT = 'rgba16float';   // half floats: thin strokes add up and fade without banding
const PREMULT = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } };

async function moduleOf(device, code, label) {
  const mod = device.createShaderModule({ code, label });
  if (mod.getCompilationInfo) {
    const info = await mod.getCompilationInfo();
    const err = info.messages.find((m) => m.type === 'error');
    if (err) throw new Error(`${label}: ${err.message} (line ${err.lineNum})`);
  }
  return mod;
}

/** createWebGPUView(canvas, device, { flow, maxCount, readback }) -> the backend object js/gpu/view.js drives.
    readback: a testing path for machines whose WebGPU cannot present to a canvas (headless Chromium on a software
    adapter loses the device when it tries). The scene is drawn into a texture, copied to the CPU and put on the
    canvas through a 2D context: the same shaders and passes, a frame late, and slow. */
export async function createWebGPUView(canvas, device, { flow = false, maxCount = 0, readback = false } = {}) {
  const context = readback ? null : canvas.getContext('webgpu');
  const ctx2d = readback ? canvas.getContext('2d') : null;
  if (!context && !ctx2d) throw new Error('no webgpu context');
  const format = readback ? 'rgba8unorm' : navigator.gpu.getPreferredCanvasFormat();
  if (context) context.configure({ device, format, alphaMode: 'opaque' });
  let shot = null;              // readback: { tex, view, buf, w, h, row }
  let reading = null;           // readback: the promise of the copy now on its way back
  function ensureShot(w, h) {
    if (shot && shot.w === w && shot.h === h) return;
    if (shot) { shot.tex.destroy(); shot.buf.destroy(); }
    const row = Math.ceil((w * 4) / 256) * 256;
    const tex = device.createTexture({ size: [w, h], format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
    shot = { tex, view: tex.createView(), buf: device.createBuffer({ size: row * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), w, h, row };
  }

  const U_SCENE = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE;
  const bglU = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: U_SCENE, buffer: { type: 'uniform' } }] });
  const bglTex = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
    { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
  ] });
  const bglRW = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }] });
  const bglRO = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }] });
  const layoutTex = device.createPipelineLayout({ bindGroupLayouts: [bglU, bglTex] });
  const layoutRW = device.createPipelineLayout({ bindGroupLayouts: [bglU, bglRW] });
  const layoutRO = device.createPipelineLayout({ bindGroupLayouts: [bglU, bglRO] });

  const ubuf = device.createBuffer({ size: UNIFORM_FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const udata = new Float32Array(UNIFORM_FLOATS);
  const bgU = device.createBindGroup({ layout: bglU, entries: [{ binding: 0, resource: { buffer: ubuf } }] });
  const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });

  const dummy = device.createTexture({ size: [1, 1], format: TRAIL_FORMAT, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT });
  const texGroup = (tex) => device.createBindGroup({ layout: bglTex, entries: [{ binding: 0, resource: tex.createView() }, { binding: 1, resource: sampler }] });
  const bgDummy = texGroup(dummy);
  {                                              // clear the 1x1 stand-in for "no trails"
    const enc = device.createCommandEncoder();
    enc.beginRenderPass({ colorAttachments: [{ view: dummy.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] }).end();
    device.queue.submit([enc.finish()]);
  }

  let pbuf = null;
  let bgRW = null;
  let bgRO = null;
  let fadePipe = null;
  let particlePipe = null;
  if (flow) {
    const n = Math.max(1, maxCount | 0);
    pbuf = device.createBuffer({ size: n * 32, usage: GPUBufferUsage.STORAGE, mappedAtCreation: true });
    const init = new Float32Array(pbuf.getMappedRange());
    for (let i = 0; i < n; i++) init[i * 8 + 4] = 1;        // age 1 > life 0: every particle is placed on its first step
    pbuf.unmap();
    bgRW = device.createBindGroup({ layout: bglRW, entries: [{ binding: 0, resource: { buffer: pbuf } }] });
    bgRO = device.createBindGroup({ layout: bglRO, entries: [{ binding: 0, resource: { buffer: pbuf } }] });
    const fadeMod = await moduleOf(device, fadeWGSL, 'fade');
    const partMod = await moduleOf(device, particleWGSL, 'particles');
    fadePipe = await device.createRenderPipelineAsync({ layout: layoutTex, vertex: { module: fadeMod, entryPoint: 'vsFull' }, fragment: { module: fadeMod, entryPoint: 'fsFade', targets: [{ format: TRAIL_FORMAT }] } });
    particlePipe = await device.createRenderPipelineAsync({ layout: layoutRO, vertex: { module: partMod, entryPoint: 'vsParticle' }, fragment: { module: partMod, entryPoint: 'fsParticle', targets: [{ format: TRAIL_FORMAT, blend: PREMULT }] } });
  }

  let scenePipe = null;
  let computePipe = null;
  let trails = null;            // { tex: [a, b], group: [ga, gb], w, h }
  let cur = 0;
  let wipe = true;              // the next frame starts from empty trails
  let dead = false;
  const pipeCache = new Map();  // function key -> { scene, compute }

  function dropTrails() {
    if (!trails) return;
    for (const t of trails.tex) t.destroy();
    trails = null;
  }
  function ensureTrails(w, h) {
    if (trails && trails.w === w && trails.h === h) return;
    dropTrails();
    const mk = () => device.createTexture({ size: [w, h], format: TRAIL_FORMAT, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT });
    const tex = [mk(), mk()];
    trails = { tex, group: tex.map(texGroup), view: tex.map((t) => t.createView()), w, h };
    wipe = true;
  }

  return {
    kind: 'webgpu',
    /** Build (or fetch) the pipelines for one compiled function. Resolves when they are ready to draw. */
    async setFunction(compiled) {
      let entry = pipeCache.get(compiled.key);
      if (!entry) {
        device.pushErrorScope('validation');
        let failure = null;
        try {
          const sceneMod = await moduleOf(device, sceneWGSL(compiled.wgsl), 'scene');
          const scene = await device.createRenderPipelineAsync({ layout: layoutTex, vertex: { module: sceneMod, entryPoint: 'vsFull' }, fragment: { module: sceneMod, entryPoint: 'fsScene', targets: [{ format }] } });
          let compute = null;
          if (flow) {
            const compMod = await moduleOf(device, computeWGSL(compiled.wgsl), 'advance');
            compute = await device.createComputePipelineAsync({ layout: layoutRW, compute: { module: compMod, entryPoint: 'advance' } });
          }
          entry = { scene, compute };
        } catch (err) { failure = err; }
        const scoped = await device.popErrorScope();
        if (failure || scoped) throw failure || new Error(scoped.message);
        if (pipeCache.size >= 8) pipeCache.delete(pipeCache.keys().next().value);
        pipeCache.set(compiled.key, entry);
      }
      if (dead) return;
      scenePipe = entry.scene;
      computePipe = entry.compute;
      wipe = true;
    },
    useCached(key) {
      const e = pipeCache.get(key);
      if (!e || dead) return false;
      scenePipe = e.scene;
      computePipe = e.compute;
      return true;
    },
    clearTrails() { wipe = true; },
    ready() { return !!scenePipe && !dead; },
    /** Draw one frame. `S` is the uniform block as a Float32Array-compatible list; `flowOn` runs passes 1 and 2. */
    frame(S, flowOn) {
      if (dead || !scenePipe) return false;
      if (reading) return true;                 // readback: the last frame is still on its way to the canvas
      const w = canvas.width;
      const h = canvas.height;
      if (ctx2d) ensureShot(w, h);
      udata.set(S);
      device.queue.writeBuffer(ubuf, 0, udata);
      const enc = device.createCommandEncoder();
      const doFlow = flow && flowOn && computePipe;
      if (doFlow) {
        ensureTrails(w, h);
        const count = Math.max(1, Math.min(maxCount, S[35] | 0));
        const cp = enc.beginComputePass();
        cp.setPipeline(computePipe);
        cp.setBindGroup(0, bgU);
        cp.setBindGroup(1, bgRW);
        cp.dispatchWorkgroups(Math.ceil(count / 64));
        cp.end();
        const next = 1 - cur;
        const tp = enc.beginRenderPass({ colorAttachments: [{ view: trails.view[next], loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] });
        tp.setBindGroup(0, bgU);
        if (!wipe) {
          tp.setPipeline(fadePipe);
          tp.setBindGroup(1, trails.group[cur]);
          tp.draw(3);
        }
        tp.setPipeline(particlePipe);
        tp.setBindGroup(1, bgRO);
        tp.draw(6, count);
        tp.end();
        cur = next;
        wipe = false;
      }
      const target = ctx2d ? shot.view : context.getCurrentTexture().createView();
      const sp = enc.beginRenderPass({ colorAttachments: [{ view: target, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] });
      sp.setPipeline(scenePipe);
      sp.setBindGroup(0, bgU);
      sp.setBindGroup(1, doFlow ? trails.group[cur] : bgDummy);
      sp.draw(3);
      sp.end();
      if (ctx2d) enc.copyTextureToBuffer({ texture: shot.tex }, { buffer: shot.buf, bytesPerRow: shot.row }, [w, h]);
      device.queue.submit([enc.finish()]);
      if (ctx2d) {
        const mine = shot;
        reading = mine.buf.mapAsync(GPUMapMode.READ).then(() => {
          if (!dead && mine === shot && canvas.width === mine.w && canvas.height === mine.h) {
            const src = new Uint8Array(mine.buf.getMappedRange());
            const img = ctx2d.createImageData(mine.w, mine.h);
            for (let y = 0; y < mine.h; y++) img.data.set(src.subarray(y * mine.row, y * mine.row + mine.w * 4), y * mine.w * 4);
            ctx2d.putImageData(img, 0, 0);
          }
          try { mine.buf.unmap(); } catch { /* destroyed meanwhile */ }
        }).catch(() => {}).then(() => { reading = null; });
      }
      return true;
    },
    /** Resolves when the frame last drawn is on the canvas (at once, except on the readback path). */
    settled() { return reading || Promise.resolve(); },
    destroy() {
      if (dead) return;
      dead = true;
      dropTrails();
      try { ubuf.destroy(); dummy.destroy(); if (pbuf) pbuf.destroy(); if (shot) { shot.tex.destroy(); shot.buf.destroy(); } } catch { /* the device is gone */ }
      try { if (context) context.unconfigure(); } catch { /* gone */ }
      pipeCache.clear();
    },
  };
}
