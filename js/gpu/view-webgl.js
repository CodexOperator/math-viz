// js/gpu/view-webgl.js — the WebGL2 half of js/gpu/view.js. The same three passes as js/gpu/view-webgpu.js:
//   1. update    every particle takes one step along the field of f (a vertex shader with transform feedback,
//                reading one buffer and writing the other)
//   2. trails    the last frame's trails, faded and moved with the view, plus the particles' new strokes  -> a texture
//   3. scene     the domain colouring (or the plain background) with the trails laid over it          -> the canvas
// The uniform block is the same list of 40 numbers, sent as one float array; the #defines below name its entries.
import { LIB } from './expr.js';

const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform float uS[40];
#define uCenter vec2(uS[0], uS[1])
#define uExt vec2(uS[2], uS[3])
#define uPCenter vec2(uS[4], uS[5])
#define uPExt vec2(uS[6], uS[7])
#define uRes vec2(uS[8], uS[9])
#define uTime uS[10]
#define uDt uS[11]
#define uRings uS[12]
#define uContour uS[13]
#define uDim uS[14]
#define uFade uS[15]
#define uBg vec3(uS[16], uS[17], uS[18])
#define uSlow vec3(uS[20], uS[21], uS[22])
#define uFast vec3(uS[24], uS[25], uS[26])
#define uAdv uS[28]
#define uRef uS[29]
#define uFrame uS[30]
#define uKind uS[31]
#define uColorBy uS[32]
#define uWidth uS[33]
#define uAlpha uS[34]
#define uCount uS[35]
#define uHstep uS[36]
#define uAa uS[37]
#define uLife uS[38]
${LIB.glsl}
`;

const FULL_VS = `${HEAD}
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const sceneFS = (fn) => `${HEAD}${fn}
uniform sampler2D uTrail;
out vec4 outColor;
vec3 shade(vec2 w, vec2 fw) {
  float m = length(w);
  float g = 0.0;
  if (m > 0.0 && !isBad(m)) { g = length(fw) / m; }
  if (isBad(g)) { g = 100.0; }
  float ringFade = 1.0 - uAa * smoothstep(0.25, 0.7, g * 1.4427);
  vec3 col = houseColor(w, uRings * ringFade);
  if (uContour > 0.0 && m > 0.0 && !isBad(m)) {
    float h12 = atan(w.y, w.x) / TAU * 12.0;
    float saw = fract(h12 + uTime * 0.22);
    float cFade = 1.0 - smoothstep(0.25, 0.7, g * 1.9099);
    col *= mix(1.0, 0.86 + 0.14 * saw, uContour * cFade);
  }
  return col;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 w = f(uCenter + (uv * 2.0 - 1.0) * uExt);
  vec2 fw = fwidth(w);
  vec3 col = uBg;
  if (uDim < 0.999) { col = mix(shade(w, fw), uBg, uDim); }
  vec4 t = texture(uTrail, uv);
  outColor = vec4(t.rgb + col * (1.0 - t.a), 1.0);
}
`;

const updateVS = (fn) => `${HEAD}${fn}
in vec4 aA;      // pos, prev
in vec4 aB;      // age, life, s, ang
out vec4 vA;
out vec4 vB;
vec2 fieldAt(vec2 z) {
  vec2 w = f(z);
  if (uKind < 0.5) { return cconj(w); }
  if (uKind < 1.5) { return w; }
  vec2 h = vec2(uHstep, 0.0);
  vec2 d = (f(z + h) - f(z - h)) / (2.0 * uHstep);
  return -cdiv(w, d);
}
uint hash(uint x) {
  uint h = x;
  h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; h ^= h >> 16u;
  return h;
}
float rnd(uint x) { return float(hash(x) >> 8u) / 16777216.0; }
void main() {
  vec2 pos = aA.xy;
  vec2 prev = aA.zw;
  float age = aB.x;
  float life = aB.y;
  float s = aB.z;
  float ang = aB.w;
  uint seed = uint(gl_VertexID) * 4u + uint(uFrame) * 2654435761u;
  vec2 v = fieldAt(pos);
  float sp = length(v);
  vec2 rel = (pos - uCenter) / uExt;
  bool again = age >= life || isBad(v.x) || isBad(v.y) || isBad(sp) || abs(rel.x) > 1.06 || abs(rel.y) > 1.06;
  if (!again) {
    s = sp / (sp + uRef);
    vec2 dir = v / max(sp, 1e-30);
    prev = pos;
    pos = pos + dir * (sqrt(s) * uAdv * uDt);
    age = age + uDt;
    ang = atan(v.y, v.x);
    if (isBad(pos.x) || isBad(pos.y)) { again = true; }
  }
  if (again) {
    vec2 q = vec2(rnd(seed), rnd(seed + 1u)) * 2.0 - 1.0;
    pos = uCenter + q * uExt * 1.04;
    prev = pos;
    age = 0.0;
    life = uLife * (0.35 + 0.9 * rnd(seed + 2u));
    s = 0.0;
    ang = 0.0;
  }
  vA = vec4(pos, prev);
  vB = vec4(age, life, s, ang);
  gl_Position = vec4(0.0);
}
`;
const EMPTY_FS = `#version 300 es
precision highp float;
void main() {}
`;

const PARTICLE_VS = `${HEAD}
in vec4 aA;
in vec4 aB;
out vec4 vCol;
out float vSide;
void main() {
  int k = gl_VertexID;
  vec2 c = vec2((k == 1 || k == 4 || k == 5) ? 1.0 : 0.0, (k == 2 || k == 3 || k == 5) ? 1.0 : -1.0);
  vec2 hr = uRes * 0.5;
  vec2 b = (aA.xy - uCenter) / uExt * hr;
  vec2 a = (aA.zw - uCenter) / uExt * hr;
  vec2 d = b - a;
  float len = length(d);
  vec2 dir = vec2(1.0, 0.0);
  if (len > 1e-3 && len < 40.0) { dir = d / len; } else { a = b; }
  vec2 n = vec2(-dir.y, dir.x);
  float hw = uWidth * 0.5;
  vec2 along = mix(a - dir * hw, b + dir * hw, c.x);
  vec2 px = along + n * (c.y * hw);
  gl_Position = vec4(px / hr, 0.0, 1.0);
  float age = aB.x;
  float life = aB.y;
  float s = aB.z;
  float vis = smoothstep(0.0, 0.25, age) * (1.0 - smoothstep(life - 0.6, life, age));
  vec3 rgb = mix(uSlow, uFast, smoothstep(0.05, 0.85, s));
  if (uColorBy > 0.5) { rgb = houseColor(vec2(cos(aB.w), sin(aB.w)), 0.0); rgb = mix(rgb, uFast, 0.18); }
  vCol = vec4(rgb, uAlpha * vis * (0.35 + 0.65 * sqrt(s)));
  vSide = c.y;
}
`;
const PARTICLE_FS = `#version 300 es
precision highp float;
in vec4 vCol;
in float vSide;
out vec4 outColor;
void main() {
  float a = vCol.a * (1.0 - vSide * vSide);
  outColor = vec4(vCol.rgb * a, a);
}
`;

const FADE_FS = `${HEAD}
uniform sampler2D uTrail;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 pn = (uCenter + (uv * 2.0 - 1.0) * uExt - uPCenter) / uPExt;
  vec2 puv = pn * 0.5 + 0.5;
  if (puv.x < 0.0 || puv.y < 0.0 || puv.x > 1.0 || puv.y > 1.0) { outColor = vec4(0.0); return; }
  outColor = max(texture(uTrail, puv) * uFade - vec4(0.0025), vec4(0.0));
}
`;

function program(gl, vsText, fsText, label, feedback) {
  const mk = (type, text) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, text);
    gl.compileShader(sh);
    return sh;
  };
  const vs = mk(gl.VERTEX_SHADER, vsText);
  const fs = mk(gl.FRAGMENT_SHADER, fsText);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  if (feedback) gl.transformFeedbackVaryings(prog, feedback, gl.INTERLEAVED_ATTRIBS);
  gl.bindAttribLocation(prog, 0, 'aA');
  gl.bindAttribLocation(prog, 1, 'aB');
  gl.linkProgram(prog);
  const ok = gl.getProgramParameter(prog, gl.LINK_STATUS);
  const log = ok ? '' : `${gl.getShaderInfoLog(vs) || ''} ${gl.getShaderInfoLog(fs) || ''} ${gl.getProgramInfoLog(prog) || ''}`;
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!ok) {
    gl.deleteProgram(prog);
    if (gl.isContextLost()) throw new Error('the WebGL context was lost');
    throw new Error(`${label}: ${log.trim().slice(0, 400)}`);
  }
  return { prog, uS: gl.getUniformLocation(prog, 'uS'), uTrail: gl.getUniformLocation(prog, 'uTrail') };
}

/** createWebGLView(canvas, { flow, maxCount, onLost }) -> the backend object js/gpu/view.js drives. */
export function createWebGLView(canvas, { flow = false, maxCount = 0, onLost = null } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2 context');
  let dead = false;
  const lost = (e) => { e.preventDefault(); if (!dead) { dead = true; if (onLost) onLost(); } };
  canvas.addEventListener('webglcontextlost', lost);

  // Half-float trails where the browser can draw into them: thin strokes add up and fade without banding.
  const halfFloat = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const emptyVao = gl.createVertexArray();
  const dummy = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, dummy);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  let bufs = null;
  let vaoUpdate = null;
  let vaoRender = null;
  let fadeProg = null;
  let particleProg = null;
  let curP = 0;
  if (flow) {
    const n = Math.max(1, maxCount | 0);
    const init = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) init[i * 8 + 4] = 1;        // age 1 > life 0: placed on the first step
    bufs = [gl.createBuffer(), gl.createBuffer()];
    for (const b of bufs) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, init, gl.DYNAMIC_COPY); }
    const vao = (buf, divisor) => {
      const v = gl.createVertexArray();
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (let k = 0; k < 2; k++) {
        gl.enableVertexAttribArray(k);
        gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16);
        gl.vertexAttribDivisor(k, divisor);
      }
      return v;
    };
    vaoUpdate = bufs.map((b) => vao(b, 0));
    vaoRender = bufs.map((b) => vao(b, 1));
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    fadeProg = program(gl, FULL_VS, FADE_FS, 'fade');
    particleProg = program(gl, PARTICLE_VS, PARTICLE_FS, 'particles');
  }

  let scene = null;
  let update = null;
  let trails = null;       // { tex: [a, b], fbo: [fa, fb], w, h }
  let cur = 0;
  let wipe = true;
  const cache = new Map();

  function dropTrails() {
    if (!trails) return;
    for (const t of trails.tex) gl.deleteTexture(t);
    for (const f of trails.fbo) gl.deleteFramebuffer(f);
    trails = null;
  }
  function ensureTrails(w, h) {
    if (trails && trails.w === w && trails.h === h) return;
    dropTrails();
    const tex = [];
    const fbo = [];
    for (let k = 0; k < 2; k++) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (halfFloat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      tex.push(t);
      fbo.push(f);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    trails = { tex, fbo, w, h };
    wipe = true;
  }
  const use = (p, S) => { gl.useProgram(p.prog); gl.uniform1fv(p.uS, S); if (p.uTrail) gl.uniform1i(p.uTrail, 0); };

  return {
    kind: 'webgl2',
    async setFunction(compiled) {
      if (dead) return;
      let entry = cache.get(compiled.key);
      if (!entry) {
        entry = { scene: program(gl, FULL_VS, sceneFS(compiled.glsl), 'scene'), update: flow ? program(gl, updateVS(compiled.glsl), EMPTY_FS, 'update', ['vA', 'vB']) : null };
        if (cache.size >= 8) {
          const [k, old] = cache.entries().next().value;
          cache.delete(k);
          gl.deleteProgram(old.scene.prog);
          if (old.update) gl.deleteProgram(old.update.prog);
        }
        cache.set(compiled.key, entry);
      }
      scene = entry.scene;
      update = entry.update;
      wipe = true;
    },
    useCached(key) {
      const e = cache.get(key);
      if (!e || dead) return false;
      scene = e.scene;
      update = e.update;
      return true;
    },
    clearTrails() { wipe = true; },
    ready() { return !!scene && !dead; },
    frame(S, flowOn) {
      if (dead || !scene || gl.isContextLost()) return false;
      const w = canvas.width;
      const h = canvas.height;
      gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0);
      const doFlow = flow && flowOn && update;
      if (doFlow) {
        ensureTrails(w, h);
        const count = Math.max(1, Math.min(maxCount, S[35] | 0));
        use(update, S);
        gl.bindVertexArray(vaoUpdate[curP]);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, bufs[1 - curP]);
        gl.enable(gl.RASTERIZER_DISCARD);
        gl.beginTransformFeedback(gl.POINTS);
        gl.drawArrays(gl.POINTS, 0, count);
        gl.endTransformFeedback();
        gl.disable(gl.RASTERIZER_DISCARD);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
        curP = 1 - curP;

        const next = 1 - cur;
        gl.bindFramebuffer(gl.FRAMEBUFFER, trails.fbo[next]);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (!wipe) {
          use(fadeProg, S);
          gl.bindTexture(gl.TEXTURE_2D, trails.tex[cur]);
          gl.bindVertexArray(emptyVao);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        use(particleProg, S);
        gl.bindVertexArray(vaoRender[curP]);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
        gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        cur = next;
        wipe = false;
      }
      use(scene, S);
      gl.bindTexture(gl.TEXTURE_2D, doFlow ? trails.tex[cur] : dummy);
      gl.bindVertexArray(emptyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
      return true;
    },
    destroy() {
      const wasDead = dead;
      dead = true;
      canvas.removeEventListener('webglcontextlost', lost);
      if (wasDead && gl.isContextLost()) return;
      try {
        dropTrails();
        for (const e of cache.values()) { gl.deleteProgram(e.scene.prog); if (e.update) gl.deleteProgram(e.update.prog); }
        cache.clear();
        if (bufs) for (const b of bufs) gl.deleteBuffer(b);
        gl.deleteTexture(dummy);
        // Give the context back now: a page may hold only a handful, and a station is mounted many times.
        const ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
      } catch { /* the context is gone */ }
    },
  };
}
