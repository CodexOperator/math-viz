// js/xlab/tank-gl.js — the fluid tank's GPU half: a small water simulation and the picture of it, in raw WebGL2.
//
//   createTankGL(canvas, { n, mesh, noFloat }) -> tank      throws if WebGL2 cannot start
//   tank.simOK        false when the device cannot draw into float textures: the water is then a still surface
//   tank.setField(field)   upload a bake from tank-field.js      tank.set({ ...params })   see P below
//   tank.touch({ a, b, vel, poke, ink, r })   one stroke from a to b (tank coordinates -1..1) for the next step
//   tank.ring(radius, { ink, poke, hue })     a circle of ink and / or a ring ripple for the next step
//   tank.step(k)   k simulation steps      tank.render(cam)      tank.resize(w, h)      tank.clear()
//   tank.stats()   read the simulation back (tests)             tank.destroy()   frees every GPU object
//
// The simulation, per step, on an n x n grid kept in two ping-pong half-float textures:
//   state (eta, u, v): the surface height above its still level and the water velocity, in grid cells per step.
//     u += -c2 * grad(eta) + pull * (target - u)        target = the Pólya field conj f, capped (tank-field.js)
//     eta += -div(u)                                     linear shallow water, forward-backward, a little damping
//   dye (r, g, b, amount): carried along u by a semi-Lagrangian step (look upstream, copy), fading slowly.
// The picture: the water surface is a grid mesh. Each surface pixel bends its eye ray into the water (refraction),
// walks it to the floor in a few steps, and takes away light along the way (Beer-Lambert: deeper water and thicker
// ink take more), then adds a Fresnel share of the sky and a sun glint. The floor is the z-plane grid, with a
// caustic-like brightening from the curvature of the surface. No library and no render-to-texture for the picture.
//
// Sources for the approach:
//   Evan Wallace, "WebGL Water" (2011): heightfield water, refraction to a procedural floor, caustics from the
//     surface curvature. https://madebyevan.com/webgl-water/
//   Jos Stam, "Stable Fluids" (SIGGRAPH 1999): the semi-Lagrangian step used for the dye.
//   Mark Harris, "Fast Fluid Dynamics Simulation on the GPU" (GPU Gems, ch. 38, 2004): ping-pong textures, splats.
//   Pavel Dobryakov, "WebGL Fluid Simulation" (2017): float render-target checks and fallbacks on phones.
//   three.js r160 is in vendor/, but its Water / Refractor addons are not, so this file draws with WebGL2 itself.

const QUAD_VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const SIM_HEAD = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSim, uForce, uDye;
uniform vec2 uTexel;
uniform vec2 uEvA, uEvB; uniform float uEvR;
uniform vec3 uRing;                       // radius, width (tank units), strength
float segd(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  return length(pa - ba * h);
}
float evW() { float d = segd(vUv, uEvA, uEvB) / uEvR; return exp(-d * d); }
float ringW() { float d = (length(vUv * 2.0 - 1.0) - uRing.x) / uRing.y; return exp(-d * d) * uRing.z; }
`;

// velocity: gravity, the pull toward the Pólya field, a push from the finger
const VEL_FS = SIM_HEAD + `
uniform float uC2, uPull, uSpeed, uDamp, uOpen;
uniform vec2 uEvV;
void main() {
  vec4 s = texture(uSim, vUv);
  float hl = texture(uSim, vUv - vec2(uTexel.x, 0.0)).x, hr = texture(uSim, vUv + vec2(uTexel.x, 0.0)).x;
  float hd = texture(uSim, vUv - vec2(0.0, uTexel.y)).x, hu = texture(uSim, vUv + vec2(0.0, uTexel.y)).x;
  vec2 vel = s.yz - uC2 * 0.5 * vec2(hr - hl, hu - hd);
  vec2 tgt = texture(uForce, vUv).xy * uSpeed;
  vel += uPull * (tgt - vel);
  vel *= uDamp;
  vel += uEvV * evW();
  if (uOpen < 0.5) {                       // closed glass walls: no flow through them
    if (vUv.x < uTexel.x || vUv.x > 1.0 - uTexel.x) vel.x = 0.0;
    if (vUv.y < uTexel.y || vUv.y > 1.0 - uTexel.y) vel.y = 0.0;
  }
  vel = clamp(vel, vec2(-1.2), vec2(1.2));
  if (!(dot(vel, vel) < 4.0)) vel = vec2(0.0);          // also catches NaN
  o = vec4(s.x, vel, 0.0);
}`;

// height: water piles up where the flow converges
const ETA_FS = SIM_HEAD + `
uniform float uOpen, uEtaDamp, uEvPoke;
void main() {
  vec4 s = texture(uSim, vUv);
  vec4 l = texture(uSim, vUv - vec2(uTexel.x, 0.0)), r = texture(uSim, vUv + vec2(uTexel.x, 0.0));
  vec4 d = texture(uSim, vUv - vec2(0.0, uTexel.y)), u = texture(uSim, vUv + vec2(0.0, uTexel.y));
  float eta = s.x - 0.5 * ((r.y - l.y) + (u.z - d.z));
  eta = mix(eta, 0.25 * (l.x + r.x + d.x + u.x), 0.03);  // quiets the checkerboard a centred grid allows
  eta *= uEtaDamp;
  if (uOpen > 0.5) {                       // open edges: waves leave instead of bouncing
    float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    eta *= mix(0.9, 1.0, smoothstep(0.0, 4.0 * uTexel.x, e));
  }
  eta += uEvPoke * evW() + ringW();
  eta = clamp(eta, -1.0, 1.5);
  if (!(abs(eta) < 4.0)) eta = 0.0;
  o = vec4(eta, s.yz, 0.0);
}`;

const HUE_GLSL = `
vec3 houseHue(vec2 cs) {                   // the site's domain-colour hue at lightness 0.5
  float h12 = fract(atan(cs.y, cs.x) / 6.283185307179586) * 12.0;
  vec3 k = mod(h12 + vec3(0.0, 8.0, 4.0), 12.0);
  return 0.5 - 0.4 * clamp(min(k - 3.0, 9.0 - k), -1.0, 1.0);
}`;

// dye: look upstream and copy; add ink
const DYE_FS = SIM_HEAD + HUE_GLSL + `
uniform float uDt, uFade, uRingHue;
uniform vec4 uInk;
void main() {
  vec2 vel = texture(uSim, vUv).yz;
  vec2 from = vUv - vel * uTexel * uDt;
  vec4 d = texture(uDye, from) * uFade;
  if (from.x < 0.0 || from.x > 1.0 || from.y < 0.0 || from.y > 1.0) d = vec4(0.0);   // clean water flows in
  d += uInk * evW();
  float rw = ringW();
  if (rw > 0.0) d += vec4(mix(vec3(1.0), houseHue(texture(uForce, vUv).zw), uRingHue), 1.0) * rw;
  d = clamp(d, vec4(0.0), vec4(3.0));
  if (!(d.a < 4.0)) d = vec4(0.0);
  o = d;
}`;

const VIEW_VS = `#version 300 es
in vec4 aV;                                // x, y, top (0 or 1), kind
uniform mat4 uVP;
uniform sampler2D uBase, uSim;
uniform float uD0, uAmp, uEtaK, uTop;
out vec3 vP; out float vKind;
float height(vec2 uv) { return clamp(uD0 + uAmp * texture(uBase, uv).x + uEtaK * texture(uSim, uv).x, 0.02, uTop - 0.03); }
void main() {
  float z = aV.w < 1.5 ? aV.z * height(aV.xy * 0.5 + 0.5) : (aV.w < 2.5 ? -0.002 : aV.z * uTop);
  vP = vec3(aV.xy * (aV.w > 2.5 ? 1.006 : 1.0), z); vKind = aV.w;   // the glass sits just outside the water
  gl_Position = uVP * vec4(vP, 1.0);
}`;

// kind 0 water surface, 1 water seen through a side wall, 2 the floor outside, 3 glass, 4 edges
const VIEW_FS = `#version 300 es
precision highp float;
in vec3 vP; in float vKind; out vec4 o;
uniform sampler2D uBase, uSim, uDye;
uniform vec3 uEye, uSun, uBg, uFloorC, uGridC, uAxisC, uSkyHi, uSkyLo, uGlassC;
uniform vec2 uCenter, uTexel;
uniform float uHalf, uD0, uAmp, uEtaK, uTop, uSigma, uDyeK, uScat, uSpec;
float height(vec2 uv) { return clamp(uD0 + uAmp * texture(uBase, uv).x + uEtaK * texture(uSim, uv).x, 0.02, uTop - 0.03); }
vec3 floorCol(vec2 xy) {                   // the z-plane: a line per unit, bold axes
  vec2 g = uCenter + xy * uHalf;
  vec2 fw = clamp(fwidth(g), vec2(1e-4), vec2(0.3));
  vec2 a = abs(fract(g - 0.5) - 0.5) / fw;
  float line = 1.0 - clamp(min(a.x, a.y) / 1.3, 0.0, 1.0);
  vec2 ax = abs(g) / fw;
  float axis = 1.0 - clamp(min(ax.x, ax.y) / 2.2, 0.0, 1.0);
  vec3 c = mix(uFloorC, uGridC, 0.6 * line);
  return mix(c, uAxisC, 0.9 * axis);
}
vec3 outerFloor(vec2 xy) { float m = max(abs(xy.x), abs(xy.y)); return mix(floorCol(xy), uBg, smoothstep(1.05, 1.65, m)); }
vec3 innerFloor(vec2 xy) {
  vec2 uv = xy * 0.5 + 0.5; vec2 e = 1.5 * uTexel;
  float lap = texture(uSim, uv + vec2(e.x, 0.0)).x + texture(uSim, uv - vec2(e.x, 0.0)).x
            + texture(uSim, uv + vec2(0.0, e.y)).x + texture(uSim, uv - vec2(0.0, e.y)).x - 4.0 * texture(uSim, uv).x;
  float c = clamp(-lap * 14.0, -0.35, 1.0);              // light gathers under a crest
  float ink = min(texture(uDye, uv).a, 1.0);
  return (floorCol(xy) * (1.0 + 0.45 * c) + uSkyHi * max(c, 0.0) * 0.14) * (1.0 - 0.3 * ink);
}
// Walk the ray through the water. Take light away as it goes (Beer-Lambert) and add what the water scatters back.
// mirror > 0.5: a ray that reaches a side wall from inside is reflected back in. Seen from above, the glass of a
// real tank does this (total internal reflection), so the walls look like mirrors and the water keeps its depth.
vec2 fold(vec2 q) { return 1.0 - abs(mod(q + 1.0, 4.0) - 2.0); }
vec3 through(vec3 P, vec3 d, float mirror) {
  float tF = d.z < -1e-4 ? -P.z / d.z : 1e3;
  vec2 dd = vec2(abs(d.x) > 1e-5 ? d.x : 1e-5, abs(d.y) > 1e-5 ? d.y : 1e-5);
  vec2 tw = (sign(dd) - P.xy) / dd;
  float tW = max(min(tw.x, tw.y), 0.0);
  float tE = mirror > 0.5 ? tF : min(tF, tW);
  const int NS = 10;
  float ds = tE / float(NS);
  vec3 T = vec3(1.0), C = vec3(0.0);
  for (int i = 0; i < NS; i++) {
    vec3 p = P + d * ((float(i) + 0.5) * ds);
    vec2 uv = fold(p.xy) * 0.5 + 0.5;
    vec4 b = texture(uBase, uv);
    vec4 dy = texture(uDye, uv);
    float top = uD0 + uAmp * b.x;
    float wet = step(p.z, top + 0.05);
    float da = min(dy.a, 2.0) * mix(0.3, 1.25, clamp(p.z / top, 0.0, 1.0));   // ink is thickest near the surface
    float dens = (uSigma + uDyeK * da) * wet;
    vec3 col = (uSigma * b.gba + uDyeK * da * min(dy.rgb / max(dy.a, 1e-3), vec3(1.0))) / max(uSigma + uDyeK * da, 1e-4);
    vec3 a = 1.0 - exp(-dens * ds * (vec3(1.03) - 0.92 * col));
    float s = 1.0 - exp(-dens * ds);
    C += T * s * col * uScat;
    T *= 1.0 - a;
  }
  vec3 hit = P + d * tE;
  vec3 back = (mirror > 0.5 || tF <= tW) ? innerFloor(fold(hit.xy)) : outerFloor((P + d * tF).xy);
  return C + T * back;
}
vec3 sky(vec3 R) { return mix(uSkyLo, uSkyHi, smoothstep(-0.1, 0.9, R.z)); }
void main() {
  vec3 V = normalize(uEye - vP);
  if (vKind < 0.5) {
    vec2 uv = vP.xy * 0.5 + 0.5;
    float hx = height(uv + vec2(uTexel.x, 0.0)) - height(uv - vec2(uTexel.x, 0.0));
    float hy = height(uv + vec2(0.0, uTexel.y)) - height(uv - vec2(0.0, uTexel.y));
    vec3 n = normalize(vec3(-hx / (4.0 * uTexel.x), -hy / (4.0 * uTexel.y), 1.0));
    float F = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
    vec3 r = refract(-V, n, 0.75);
    if (r.z > -0.05) r = normalize(vec3(r.xy, -0.05));
    vec3 c = through(vP, r, 1.0);
    vec3 R = reflect(-V, n);
    c = mix(c, sky(R), min(F, 0.85));
    c += uSpec * pow(max(dot(R, uSun), 0.0), 220.0);       // the sun is high: flat water misses it, ripples catch it
    o = vec4(c, 1.0);
  } else if (vKind < 1.5) {
    vec3 n = abs(vP.x) > abs(vP.y) ? vec3(sign(vP.x), 0.0, 0.0) : vec3(0.0, sign(vP.y), 0.0);
    vec3 r = refract(-V, n, 0.75);
    if (r.z > -0.03) r = normalize(vec3(r.xy, -0.03));
    vec3 c = through(vP - n * 2e-3, r, 0.0);
    float F = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
    c = mix(c, sky(reflect(-V, n)), 0.5 * min(F, 0.8));
    float top = height(vP.xy * 0.5 + 0.5);
    c += uSkyHi * 0.22 * smoothstep(0.022, 0.0, top - vP.z);       // the bright line where water meets glass
    o = vec4(c, 1.0);
  } else if (vKind < 2.5) {
    float m = max(abs(vP.x), abs(vP.y));
    o = vec4(floorCol(vP.xy), 1.0 - smoothstep(1.05, 1.65, m));
  } else if (vKind < 3.5) {
    vec3 n = abs(vP.x) > abs(vP.y) ? vec3(sign(vP.x), 0.0, 0.0) : vec3(0.0, sign(vP.y), 0.0);
    float g = pow(1.0 - abs(dot(n, V)), 3.0);
    float rim = smoothstep(uTop - 0.03, uTop, vP.z);
    o = vec4(mix(uGlassC, uSkyHi, 0.4 * g), 0.035 + 0.2 * g + 0.3 * rim);
  } else {
    o = vec4(uGlassC, 0.75);
  }
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error('tank shader: ' + log);
  }
  return s;
}
function program(gl, vs, fs, attribs) {
  const p = gl.createProgram();
  const a = compile(gl, gl.VERTEX_SHADER, vs), b = compile(gl, gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, a); gl.attachShader(p, b);
  attribs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  gl.deleteShader(a); gl.deleteShader(b);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const log = gl.getProgramInfoLog(p); gl.deleteProgram(p); throw new Error('tank program: ' + log); }
  const loc = new Map();
  const U = (name) => { if (!loc.has(name)) loc.set(name, gl.getUniformLocation(p, name)); return loc.get(name); };
  return { p, U };
}

function geometry(M) {
  const v = [], idx = [];
  const ranges = {};
  // floor outside the tank
  ranges.floor = [idx.length, 6];
  const F = 1.7;
  v.push(-F, -F, 0, 2, F, -F, 0, 2, F, F, 0, 2, -F, F, 0, 2);
  idx.push(0, 1, 2, 0, 2, 3);
  // the water surface
  let base = v.length / 4;
  const start = idx.length;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) v.push(i / (M - 1) * 2 - 1, j / (M - 1) * 2 - 1, 1, 0);
  for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) {
    const a = base + j * M + i;
    idx.push(a, a + 1, a + M + 1, a, a + M + 1, a + M);
  }
  // the water behind each side wall
  for (let side = 0; side < 4; side++) {
    base = v.length / 4;
    for (let i = 0; i < M; i++) {
      const t = i / (M - 1) * 2 - 1;
      const x = side === 0 ? t : side === 1 ? 1 : side === 2 ? -t : -1;
      const y = side === 0 ? -1 : side === 1 ? t : side === 2 ? 1 : -t;
      v.push(x, y, 1, 1, x, y, 0, 1);
    }
    for (let i = 0; i < M - 1; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  ranges.water = [start, idx.length - start];
  // glass walls
  const ws = idx.length;
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let s = 0; s < 4; s++) {
    base = v.length / 4;
    const [ax, ay] = C[s], [bx, by] = C[(s + 1) % 4];
    v.push(ax, ay, 0, 3, bx, by, 0, 3, bx, by, 1, 3, ax, ay, 1, 3);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  ranges.glass = [ws, idx.length - ws];
  // edges
  const ls = idx.length;
  base = v.length / 4;
  for (let s = 0; s < 4; s++) v.push(C[s][0], C[s][1], 0, 4, C[s][0], C[s][1], 1, 4);
  for (let s = 0; s < 4; s++) {
    const a = base + s * 2, b = base + ((s + 1) % 4) * 2;
    idx.push(a, a + 1, a, b, a + 1, b + 1);
  }
  ranges.lines = [ls, idx.length - ls];
  return { v: new Float32Array(v), idx: new Uint32Array(idx), ranges };
}

function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function lookAt(e, t) {          // z is up
  let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
  let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  let xx = -zy, xy = zx, xz = 0;                    // up x z, with up = (0, 0, 1)
  l = Math.hypot(xx, xy) || 1; xx /= l; xy /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
}
function mul4(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
/** The matrix that takes tank coordinates to clip space, for a camera { eye, target, fov, aspect }. */
export function viewProj(cam) {
  const m = mul4(perspective(cam.fov, cam.aspect, 0.1, 40), lookAt(cam.eye, cam.target));
  const s = cam.shiftY || 0;                        // slide the picture up or down the screen
  if (s) for (let c = 0; c < 4; c++) m[c * 4 + 1] += s * m[c * 4 + 3];
  return m;
}

export function createTankGL(canvas, { n = 128, mesh = 129, noFloat = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2');
  const made = { tex: [], fbo: [], buf: [], prog: [], vao: [] };
  const floatOK = !noFloat && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));

  function tex(w, h, data) {
    const t = gl.createTexture();
    made.tex.push(t);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, data || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(w, h) {
    const t = tex(w, h, null);
    const f = gl.createFramebuffer();
    made.fbo.push(f);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.clearColor(0, 0, 0, 0); if (ok) gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f, ok };
  }

  // simulation targets (ping-pong pairs), or one empty texel when float targets are missing
  let sim = null, dye = null, simOK = false;
  if (floatOK) {
    sim = [target(n, n), target(n, n)];
    dye = [target(n, n), target(n, n)];
    simOK = sim[0].ok && dye[0].ok;
  }
  const zero = tex(1, 1, new Float32Array(4));
  let baseTex = tex(1, 1, new Float32Array([0.5, 0.6, 0.86, 0.96]));
  let forceTex = tex(1, 1, new Float32Array([0, 0, 1, 0]));

  const quadBuf = gl.createBuffer(); made.buf.push(quadBuf);
  const quadVao = gl.createVertexArray(); made.vao.push(quadVao);
  gl.bindVertexArray(quadVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const geo = geometry(mesh);
  const vbuf = gl.createBuffer(), ibuf = gl.createBuffer(); made.buf.push(vbuf, ibuf);
  const vao = gl.createVertexArray(); made.vao.push(vao);
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbuf); gl.bufferData(gl.ARRAY_BUFFER, geo.v, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  const pVel = simOK ? program(gl, QUAD_VS, VEL_FS, ['aPos']) : null;
  const pEta = simOK ? program(gl, QUAD_VS, ETA_FS, ['aPos']) : null;
  const pDye = simOK ? program(gl, QUAD_VS, DYE_FS, ['aPos']) : null;
  const pView = program(gl, VIEW_VS, VIEW_FS, ['aV']);
  for (const p of [pVel, pEta, pDye, pView]) if (p) made.prog.push(p.p);

  // P: everything the caller may set
  const P = {
    d0: 0.12, amp: 0.66, etaK: 0.22, top: 0.86, sigma: 1.6, dyeK: 12, scat: 0.7, spec: 0.6,
    center: [0, 0], half: 2,
    speed: 0, pull: 0.06, open: 0, c2: 0.25, damp: 0.999, etaDamp: 0.997, fade: 0.9994,
    bg: [1, 1, 1], floor: [1, 1, 1], grid: [0.5, 0.5, 0.5], axis: [0, 0, 0],
    skyHi: [1, 1, 1], skyLo: [0.8, 0.86, 0.92], glass: [0.4, 0.5, 0.6], sun: [0.25, 0.3, 0.92],
  };
  let ev = null, ringEv = null;
  let dead = false;

  function bind(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  function pass(prog, dst, setup) {
    gl.useProgram(prog.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
    gl.viewport(0, 0, n, n);
    const U = prog.U;
    gl.uniform1i(U('uSim'), 1); gl.uniform1i(U('uDye'), 2); gl.uniform1i(U('uForce'), 3);
    gl.uniform2f(U('uTexel'), 1 / n, 1 / n);
    const e = ev || { a: [9, 9], b: [9, 9], r: 0.05 };
    gl.uniform2f(U('uEvA'), e.a[0] * 0.5 + 0.5, e.a[1] * 0.5 + 0.5);
    gl.uniform2f(U('uEvB'), e.b[0] * 0.5 + 0.5, e.b[1] * 0.5 + 0.5);
    gl.uniform1f(U('uEvR'), (e.r || 0.05) * 0.5);
    setup(U);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function step(k = 1) {
    if (!simOK || dead) return;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(quadVao);
    bind(3, forceTex);
    for (let i = 0; i < k; i++) {
      const first = i === 0;
      bind(1, sim[0].t);
      pass(pVel, sim[1], (U) => {
        gl.uniform1f(U('uC2'), P.c2); gl.uniform1f(U('uPull'), P.pull); gl.uniform1f(U('uSpeed'), P.speed * n);
        gl.uniform1f(U('uDamp'), P.damp); gl.uniform1f(U('uOpen'), P.open);
        const v = first && ev && ev.vel ? ev.vel : [0, 0];
        gl.uniform2f(U('uEvV'), v[0], v[1]);
        gl.uniform3f(U('uRing'), 0, 1, 0);
      });
      bind(1, sim[1].t);
      pass(pEta, sim[0], (U) => {
        gl.uniform1f(U('uOpen'), P.open); gl.uniform1f(U('uEtaDamp'), P.etaDamp);
        gl.uniform1f(U('uEvPoke'), first && ev ? (ev.poke || 0) : 0);
        const r = first && ringEv && ringEv.poke ? ringEv : null;
        gl.uniform3f(U('uRing'), r ? r.radius : 0, r ? r.width : 1, r ? r.poke : 0);
      });
    }
    bind(1, sim[0].t); bind(2, dye[0].t);
    pass(pDye, dye[1], (U) => {
      gl.uniform1f(U('uDt'), k); gl.uniform1f(U('uFade'), Math.pow(P.fade, k));
      const c = ev && ev.ink ? ev.ink : [0, 0, 0, 0];
      gl.uniform4f(U('uInk'), c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]);
      const r = ringEv && ringEv.ink ? ringEv : null;
      gl.uniform3f(U('uRing'), r ? r.radius : 0, r ? r.width : 1, r ? r.ink : 0);
      gl.uniform1f(U('uRingHue'), r && r.hue ? 1 : 0);
    });
    dye.reverse();
    ev = null; ringEv = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function render(cam) {
    if (dead) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(P.bg[0], P.bg[1], P.bg[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(pView.p);
    const U = pView.U;
    bind(0, baseTex); bind(1, simOK ? sim[0].t : zero); bind(2, simOK ? dye[0].t : zero);
    gl.uniform1i(U('uBase'), 0); gl.uniform1i(U('uSim'), 1); gl.uniform1i(U('uDye'), 2);
    gl.uniformMatrix4fv(U('uVP'), false, viewProj(cam));
    gl.uniform3fv(U('uEye'), cam.eye);
    const s = P.sun, sl = Math.hypot(s[0], s[1], s[2]);
    gl.uniform3f(U('uSun'), s[0] / sl, s[1] / sl, s[2] / sl);
    gl.uniform3fv(U('uBg'), P.bg); gl.uniform3fv(U('uFloorC'), P.floor); gl.uniform3fv(U('uGridC'), P.grid);
    gl.uniform3fv(U('uAxisC'), P.axis); gl.uniform3fv(U('uSkyHi'), P.skyHi); gl.uniform3fv(U('uSkyLo'), P.skyLo);
    gl.uniform3fv(U('uGlassC'), P.glass);
    gl.uniform2f(U('uCenter'), P.center[0], P.center[1]); gl.uniform1f(U('uHalf'), P.half);
    const tn = simOK ? n : 128;
    gl.uniform2f(U('uTexel'), 1 / tn, 1 / tn);
    gl.uniform1f(U('uD0'), P.d0); gl.uniform1f(U('uAmp'), P.amp); gl.uniform1f(U('uEtaK'), P.etaK);
    gl.uniform1f(U('uTop'), P.top); gl.uniform1f(U('uSigma'), P.sigma); gl.uniform1f(U('uDyeK'), P.dyeK);
    gl.uniform1f(U('uScat'), P.scat); gl.uniform1f(U('uSpec'), P.spec);
    gl.bindVertexArray(vao);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    const draw = (r, mode = gl.TRIANGLES) => gl.drawElements(mode, r[1], gl.UNSIGNED_INT, r[0] * 4);
    draw(geo.ranges.floor);
    gl.disable(gl.BLEND);
    draw(geo.ranges.water);
    gl.enable(gl.BLEND); gl.depthMask(false);
    draw(geo.ranges.glass);
    draw(geo.ranges.lines, gl.LINES);
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  function upload(old, field, arr) {
    const i = made.tex.indexOf(old);
    if (i >= 0) made.tex.splice(i, 1);
    gl.deleteTexture(old);
    return tex(field.n, field.n, arr);
  }

  return {
    gl, n,
    get simOK() { return simOK; },
    params: P,
    set(o) { Object.assign(P, o); },
    setField(field) {
      baseTex = upload(baseTex, field, field.base);
      forceTex = upload(forceTex, field, field.force);
    },
    touch(e) {
      if (ev) { e = { ...e, a: ev.a, vel: e.vel && ev.vel ? [e.vel[0] + ev.vel[0], e.vel[1] + ev.vel[1]] : (e.vel || ev.vel), poke: (e.poke || 0) + (ev.poke || 0) }; }
      ev = e;
    },
    ring(radius, { ink = 0, poke = 0, hue = false, width = 0.035 } = {}) { ringEv = { radius, ink, poke, hue, width }; },
    step, render,
    resize(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
    clear() {
      if (!simOK) return;
      for (const t of [...sim, ...dye]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    /** Read the simulation back: how many values are not finite, and how large the others are. */
    stats() {
      if (!simOK) return { simOK: false };
      const out = { simOK: true, n };
      const buf = new Float32Array(n * n * 4);
      for (const [name, t] of [['sim', sim[0]], ['dye', dye[0]]]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.f);
        gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, buf);
        let bad = 0, m0 = 0, m1 = 0, sum = 0;
        for (let i = 0; i < buf.length; i += 4) {
          if (!Number.isFinite(buf[i]) || !Number.isFinite(buf[i + 1]) || !Number.isFinite(buf[i + 2]) || !Number.isFinite(buf[i + 3])) { bad++; continue; }
          m0 = Math.max(m0, Math.abs(buf[i]));
          m1 = Math.max(m1, Math.hypot(buf[i + 1], buf[i + 2]));
          sum += buf[i + 3];
        }
        out[name] = name === 'sim' ? { bad, maxEta: m0, maxSpeed: m1 } : { bad, ink: sum };
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      out.glError = gl.getError();
      return out;
    },
    /** Wait for the GPU to finish what it was given (tests time frames with this). */
    finish() { const px = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; },
    destroy() {
      if (dead) return;
      dead = true;
      for (const t of made.tex) gl.deleteTexture(t);
      for (const f of made.fbo) gl.deleteFramebuffer(f);
      for (const b of made.buf) gl.deleteBuffer(b);
      for (const v of made.vao) gl.deleteVertexArray(v);
      for (const p of made.prog) gl.deleteProgram(p);
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    },
  };
}
