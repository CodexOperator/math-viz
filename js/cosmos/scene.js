// js/cosmos/scene.js — the GPU picture of "Inside the Map" (three.js r160, WebGL2). The station owns the camera,
// the level of detail and the labels; this file only draws what it is told, in a handful of draw calls:
//   bodies   one instanced quad per node: a soft translucent sphere for a body, a marked dot for a statement
//   edges    one line-segment buffer, its ends moved every frame by the station
//   dust     one point buffer on the outline of the Mandelbrot set, and far stars
// and, in Vertigo mode only, a short chain of full-screen passes: trails, a mirror fold, a slow colour field, glow.
//
// SAFETY: see the rules at the top of js/cosmos/governor.js. In Vertigo mode every frame is first composed into a
// 48 x 36 buffer at gain 1 and read back; the governor answers with a gain and a calm factor; only then is the frame
// drawn to the screen, with the gain applied in linear light and saturated red drained (deRed) in the same shader.
//
//   createScene({ THREE, canvas, gl, graph, dust }) -> scene
//   scene.setTheme('dark' | 'light')          colours and blending (dark: additive glow; light: ink on paper)
//   scene.resize(w, h, pixelRatio)
//   scene.setNodes({ pos, rad, shell, core, phase })    per-node arrays (pos is 3 per node); call when they change
//   scene.setEdges(posArray, alphaArray)      6 numbers and 2 alphas per edge
//   scene.render({ cam, ghost, fx, dt })      cam, ghost: { pos, quat, fov, fogD, alpha }; fx: null or Vertigo effects
//                                             -> { luma, gov } in Vertigo mode
//   scene.readScreen()                        mean luminance and 8 x 6 tiles of the frame on screen (for checks)
//   scene.dispose()                           frees every buffer and gives the GL context back
import { createGovernor, tilesFromRGBA, PIXEL_CAP, RISE_PER_S } from './governor.js';

const BODY_VERT = /* glsl */ `
attribute vec3 iPos;
attribute vec4 iCol;      // rgb, mark
attribute vec4 iA;        // radius, shell alpha, core alpha, phase (links from the chosen node)
uniform float uMinPx, uFocal, uTime, uBreathAmp, uBreathHz, uFogD, uWorldAlpha;
varying vec2 vUv;
varying vec3 vCol;
varying vec3 vA;          // shell alpha, core alpha, mark
varying float vPx;
void main() {
  vec4 mv = viewMatrix * vec4(iPos, 1.0);
  float dist = max(-mv.z, 1e-9);
  float r = iA.x * (1.0 + uBreathAmp * sin(6.2831853 * (uTime * uBreathHz - iA.w * 0.11)));
  float halfSize = max(r * 1.3, uMinPx * dist / uFocal);
  vUv = position.xy * (halfSize / r);
  vPx = r * uFocal / dist;
  mv.xy += position.xy * halfSize;
  gl_Position = projectionMatrix * mv;
  float len = length(mv.xyz);
  float fog = exp(-max(0.0, len - 4.0 * uFogD) / (12.0 * uFogD));
  float inside = smoothstep(0.5, 2.2, len / r);                 // a body fades as the eye enters it
  vCol = iCol.rgb;
  vA = vec3(iA.y * inside * fog * uWorldAlpha, iA.z * smoothstep(0.02, 0.6, len / r) * fog * uWorldAlpha, iCol.a);
}`;

const BODY_FRAG = /* glsl */ `
precision highp float;
uniform float uInk;       // 0 = light on dark (additive), 1 = ink on paper
varying vec2 vUv;
varying vec3 vCol;
varying vec3 vA;
varying float vPx;
float ring(float d, float at, float w) { return smoothstep(w, 0.0, abs(d - at)); }
void main() {
  float d = length(vUv);
  if (d > 1.3) discard;
  // the shell: a faint fill, a brighter limb, a short glow outside
  float inside = smoothstep(1.0, 0.96, d);
  float shell = inside * (0.13 + 0.5 * pow(d, 5.0)) + (1.0 - inside) * 0.5 * exp(-(d - 0.97) * 14.0);
  // the dot of a statement, shaped by its status so colour is never the only code
  float core = 0.0;
  float m = vA.z;
  float e = clamp(2.0 / max(vPx * 0.7, 1.0), 0.04, 0.5);     // edge softness: about two pixels
  vec2 q = vUv / 0.7;                                         // the dot fills 35% of the leaf's sphere
  float dd = length(q);
  float disc = smoothstep(0.5 + e, 0.5 - e, dd);
  float ang = atan(q.y, q.x);
  if (m < 0.5) core = disc;                                                        // proved, or a course result: solid
  else if (m < 1.5) core = max(smoothstep(0.3 + e, 0.3 - e, dd), ring(dd, 0.52, 0.07 + e));   // machine-checked: dot in a ring
  else if (m < 2.5) core = max(disc * step(q.x, 0.0), ring(dd, 0.5, 0.05 + e));   // conditional: half filled
  else if (m < 3.5) core = ring(dd, 0.46, 0.07 + e) * smoothstep(-0.15, 0.15, sin(ang * 6.0));   // conjecture: dashed ring
  else if (m < 4.5) core = ring(dd, 0.46, 0.07 + e);                               // open: hollow
  else if (m < 5.5) core = disc * (0.35 + 0.65 * smoothstep(-0.2, 0.2, sin((q.x + q.y) * 22.0)));   // contested: hatched
  else if (m < 6.5) core = max(ring(dd, 0.5, 0.05 + e), disc * max(smoothstep(0.09 + e, 0.0, abs(q.x - q.y)), smoothstep(0.09 + e, 0.0, abs(q.x + q.y))));   // refuted: crossed out
  else if (m < 7.5) core = max(smoothstep(0.16 + e, 0.16 - e, dd), 0.6 * ring(dd, 0.5, 0.04 + e));        // heuristic: small dot, thin ring
  else core = smoothstep(0.5 + e, 0.5 - e, abs(q.x) + abs(q.y));                 // not a statement (a definition, a method): diamond
  core *= mix(0.9, 0.42, smoothstep(30.0, 220.0, vPx));       // a dot that fills the view turns to a soft lamp, so its label reads
  float halo = 0.22 * exp(-d * d * 5.0);
  float a = shell * vA.x + (core + halo) * vA.y;
  if (a < 0.003) discard;
  vec3 col = mix(vCol + vec3(0.1) * core * vA.y, vCol, uInk);
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0) * mix(1.0, 0.85, uInk));
}`;

const LINE_VERT = /* glsl */ `
attribute vec4 aCol;
uniform float uFogD, uWorldAlpha;
varying vec4 vCol;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float len = length(mv.xyz);
  vCol = vec4(aCol.rgb, aCol.a * uWorldAlpha * exp(-max(0.0, len - 4.0 * uFogD) / (12.0 * uFogD)));
}`;
const LINE_FRAG = /* glsl */ `
precision highp float;
varying vec4 vCol;
void main() { if (vCol.a < 0.004) discard; gl_FragColor = vCol; }`;

const DUST_VERT = /* glsl */ `
uniform float uFogD, uWorldAlpha, uPx, uFocal;
varying float vAlpha;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float len = length(mv.xyz);
  gl_PointSize = clamp(uPx * 0.0035 * uFocal / max(len, 1e-6), uPx * 0.8, uPx * 2.4);
  vAlpha = uWorldAlpha * exp(-max(0.0, len - 6.0 * uFogD) / (20.0 * uFogD)) * smoothstep(0.0, 0.05 * uFogD, len);
}`;
const DUST_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uCol;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.2, d) * vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uCol, a);
}`;

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Trails, in linear light: keep the brighter of the new frame and the last trail (zoomed out a little and turned,
// its colour drifting). THE RISE LIMIT: no pixel of the trail may brighten by more than uRise in one frame, measured
// against what that same pixel held the frame before. uRise is set from RISE_PER_S, so a rise of one flash step
// takes at least 350 ms at every pixel, and no pixel can flash three times in a second. Falls are bounded by uKeep.
const TRAIL_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tScene, tPrev;
uniform float uKeep, uWarp, uTwist, uHue, uRise, uEnc, uTick;
varying vec2 vUv;
vec3 dec(vec3 c) { return uEnc > 0.5 ? pow(max(c, 0.0), vec3(2.2)) : c; }
vec3 enc(vec3 c) { return uEnc > 0.5 ? pow(max(c, 0.0), vec3(1.0 / 2.2)) : c; }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 hueTurn(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  float ca = cos(a); float sa = sin(a);
  return c * ca + cross(k, c) * sa + k * dot(k, c) * (1.0 - ca);
}
void main() {
  vec2 p = vUv - 0.5;
  float ct = cos(uTwist); float st = sin(uTwist);
  p = mat2(ct, -st, st, ct) * p * (1.0 - uWarp);
  vec3 moved = max(hueTurn(dec(texture2D(tPrev, p + 0.5).rgb), uHue), 0.0) * uKeep;
  vec3 here = dec(texture2D(tPrev, vUv).rgb);
  vec3 scene = pow(max(texture2D(tScene, vUv).rgb, 0.0), vec3(2.2));
  vec3 want = max(scene, moved);
  // 8-bit fallback: a step smaller than one level cannot be stored, so a doubled step is taken on every other frame
  float lim = luma(here) + ((uEnc > 0.5 && uTick < 0.5) ? 0.0 : uRise);
  float lw = luma(want);
  if (lw > lim) want *= lim / max(lw, 1e-6);
  gl_FragColor = vec4(enc(want), 1.0);
}`;

// The last pass. Everything that reaches the screen in Vertigo mode goes through here.
const FINAL_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tTrail;
uniform vec2 uTexel;
uniform float uAspect, uFolds, uFoldMix, uFoldTurn, uCycles, uContrast, uDrift, uHueT, uGain, uFade, uCap, uEnc;
varying vec2 vUv;
vec3 dec(vec3 c) { return uEnc > 0.5 ? pow(max(c, 0.0), vec3(2.2)) : c; }
vec3 toSrgb(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
// No saturated red: where red is more than 60% of a colour's light, pull it towards grey.
vec3 deRed(vec3 c) {
  float s = c.r + c.g + c.b + 1e-5;
  float k = smoothstep(0.5, 0.72, c.r / s);
  return mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * vec3(0.9, 0.95, 1.1), k);
}
vec3 glow(vec2 uv) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7853982;
    vec2 o = vec2(cos(a), sin(a));
    s += dec(texture2D(tTrail, uv + o * uTexel * 5.0).rgb) + 0.6 * dec(texture2D(tTrail, uv + o * uTexel * 13.0).rgb);
  }
  return s / 12.8;
}
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  // the mirror fold: at most 8 sectors, turning slowly
  float r = length(p);
  float a = atan(p.y, p.x) + uFoldTurn;
  float sector = 6.2831853 / uFolds;
  float af = abs(mod(a, sector) - 0.5 * sector);
  vec2 pf = r * vec2(cos(af - uFoldTurn * 0.5), sin(af - uFoldTurn * 0.5));
  vec2 uvF = pf / vec2(uAspect, 1.0) + 0.5;
  vec3 straight = dec(texture2D(tTrail, vUv).rgb) + 0.45 * glow(vUv);
  vec3 folded = dec(texture2D(tTrail, uvF).rgb) + 0.45 * glow(uvF);
  vec3 col = mix(straight, folded, uFoldMix);                 // linear light from here on
  // the colour field: broad, soft and slow. At most 2.5 cycles across the view and 22% contrast.
  float f1 = sin(dot(p, vec2(0.8, 0.6)) * uCycles * 3.14159 + uDrift * 6.2831853);
  float f2 = sin(dot(p, vec2(-0.5, 0.86)) * uCycles * 2.3 - uDrift * 4.1);
  float field = 0.5 + 0.25 * (f1 + f2);
  vec3 tint = 0.5 + 0.5 * cos(6.2831853 * (uHueT + vec3(0.55, 0.3, 0.0) + 0.25 * field));
  col += tint * field * uContrast * 0.16;
  col = 1.0 - exp(-col * 1.25);                               // soft shoulder: nothing clips to white; slope at most 1.25
  col *= smoothstep(1.15, 0.35, r);                           // dark edges: the brightest part is small and central
  col = deRed(col);
  col = toSrgb(col * uGain * uFade);                          // the governor's gain, in linear light
  gl_FragColor = vec4(min(col, vec3(uCap)), 1.0);
}`;

export function createScene({ THREE, canvas, gl, graph, dust }) {
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.autoClear = false;
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 1e-7, 60);
  camera.matrixAutoUpdate = true;
  const n = graph.nodes.length;
  const m = graph.edges.length;
  const shared = { uFogD: { value: 3 }, uWorldAlpha: { value: 1 }, uFocal: { value: 800 } };

  // --- bodies
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const iPos = new THREE.InstancedBufferAttribute(new Float32Array(3 * n), 3);
  const iCol = new THREE.InstancedBufferAttribute(new Float32Array(4 * n), 4);
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(4 * n), 4);
  for (const a of [iPos, iCol, iA]) a.setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('iPos', iPos);
  quad.setAttribute('iCol', iCol);
  quad.setAttribute('iA', iA);
  quad.instanceCount = n;
  const bodyMat = new THREE.ShaderMaterial({
    vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { ...shared, uMinPx: { value: 2.2 }, uTime: { value: 0 }, uBreathAmp: { value: 0 }, uBreathHz: { value: 0.1 }, uInk: { value: 0 } },
  });
  const bodies = new THREE.Mesh(quad, bodyMat);
  bodies.frustumCulled = false;

  // --- edges
  const lineGeo = new THREE.BufferGeometry();
  const lPos = new THREE.BufferAttribute(new Float32Array(6 * m), 3);
  const lCol = new THREE.BufferAttribute(new Float32Array(8 * m), 4);
  lPos.setUsage(THREE.DynamicDrawUsage);
  lCol.setUsage(THREE.DynamicDrawUsage);
  lineGeo.setAttribute('position', lPos);
  lineGeo.setAttribute('aCol', lCol);
  const lineMat = new THREE.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, transparent: true, depthTest: false, depthWrite: false, uniforms: { ...shared } });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;

  // --- dust
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthTest: false, depthWrite: false, uniforms: { ...shared, uPx: { value: 1 }, uCol: { value: new THREE.Color(0x9fb4e8) } } });
  const dustPts = new THREE.Points(dustGeo, dustMat);
  dustPts.frustumCulled = false;
  scene.add(dustPts, lines, bodies);

  // --- Vertigo passes (made on first use)
  let post = null;
  const gov = createGovernor();
  const small = { w: 48, h: 36, px: new Uint8Array(48 * 36 * 4) };
  function makePost() {
    const fsGeo = new THREE.PlaneGeometry(2, 2);
    const fsCam = new THREE.Camera();
    const floatOk = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    const rt = (w, h, fl) => new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, type: fl && floatOk ? THREE.HalfFloatType : THREE.UnsignedByteType });
    const trailMat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: TRAIL_FRAG, depthTest: false, depthWrite: false, uniforms: { tScene: { value: null }, tPrev: { value: null }, uKeep: { value: 0.9 }, uWarp: { value: 0 }, uTwist: { value: 0 }, uHue: { value: 0 }, uRise: { value: 0 }, uEnc: { value: floatOk ? 0 : 1 }, uTick: { value: 0 } } });
    const finalMat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: FINAL_FRAG, depthTest: false, depthWrite: false, uniforms: { tTrail: { value: null }, uTexel: { value: new THREE.Vector2(1, 1) }, uAspect: { value: 1 }, uFolds: { value: 2 }, uFoldMix: { value: 0 }, uFoldTurn: { value: 0 }, uCycles: { value: 1 }, uContrast: { value: 0 }, uDrift: { value: 0 }, uHueT: { value: 0 }, uGain: { value: 0 }, uFade: { value: 0 }, uCap: { value: PIXEL_CAP }, uEnc: { value: floatOk ? 0 : 1 } } });
    const fsScene = new THREE.Scene();
    const fsMesh = new THREE.Mesh(fsGeo, trailMat);
    fsMesh.frustumCulled = false;
    fsScene.add(fsMesh);
    post = { tick: 0, floatOk, fsGeo, fsCam, fsScene, fsMesh, trailMat, finalMat, rtScene: null, rtA: null, rtB: null, rtSmall: rt(small.w, small.h), rt, w: 0, h: 0, flip: false, fresh: true };
  }
  function sizePost(w, h) {
    if (!post) makePost();
    if (post.w === w && post.h === h) return;
    for (const k of ['rtScene', 'rtA', 'rtB']) { if (post[k]) post[k].dispose(); post[k] = post.rt(w, h, k !== 'rtScene'); }
    post.w = w; post.h = h; post.fresh = true;
  }
  function dropPost() {
    if (!post) return;
    for (const k of ['rtScene', 'rtA', 'rtB', 'rtSmall']) if (post[k]) post[k].dispose();
    post.fsGeo.dispose(); post.trailMat.dispose(); post.finalMat.dispose();
    post = null;
    gov.reset();
  }

  let W = 1; let H = 1; let PR = 1; let theme = 'dark';
  const bg = new THREE.Color(0x060912);
  let shiftPx = 0; let fullW = 1;
  let phase = 0; let drift = 0; let foldTurn = 0; let hueT = 0; let twist = 0;

  function setTheme(t) {
    theme = t === 'light' ? 'light' : 'dark';
    const ink = theme === 'light';
    bg.set(ink ? 0xf3f0e8 : 0x060912);
    bodyMat.uniforms.uInk.value = ink ? 1 : 0;
    for (const mat of [bodyMat, lineMat, dustMat]) { mat.blending = ink ? THREE.NormalBlending : THREE.AdditiveBlending; mat.needsUpdate = true; }
    dustMat.uniforms.uCol.value.set(ink ? 0x6a7390 : 0x9fb4e8);
  }
  setTheme('dark');

  function resize(w, h, pr) {
    W = Math.max(1, Math.round(w * pr)); H = Math.max(1, Math.round(h * pr)); PR = pr;
    renderer.setSize(W, H, false);
    dustMat.uniforms.uPx.value = pr;
  }

  function setNodes({ pos, rad, shell, core, phase: ph, col, mark }) {
    if (pos) { iPos.array.set(pos); iPos.needsUpdate = true; }
    if (col) { for (let i = 0; i < n; i++) { iCol.array[4 * i] = col[3 * i]; iCol.array[4 * i + 1] = col[3 * i + 1]; iCol.array[4 * i + 2] = col[3 * i + 2]; iCol.array[4 * i + 3] = mark ? mark[i] : iCol.array[4 * i + 3]; } iCol.needsUpdate = true; }
    const A = iA.array;
    if (rad) for (let i = 0; i < n; i++) A[4 * i] = rad[i];
    if (shell) for (let i = 0; i < n; i++) A[4 * i + 1] = shell[i];
    if (core) for (let i = 0; i < n; i++) A[4 * i + 2] = core[i];
    if (ph) for (let i = 0; i < n; i++) A[4 * i + 3] = ph[i];
    if (rad || shell || core || ph) iA.needsUpdate = true;
  }
  function setEdges(pos, col) {
    lPos.array.set(pos); lPos.needsUpdate = true;
    if (col) { lCol.array.set(col); lCol.needsUpdate = true; }
  }

  function drawWorld(view, target) {
    camera.fov = view.fov;
    camera.aspect = W / H;
    camera.position.set(view.pos[0], view.pos[1], view.pos[2]);
    camera.quaternion.set(view.quat[0], view.quat[1], view.quat[2], view.quat[3]);
    camera.near = 1e-7; camera.far = 80;
    if (shiftPx) camera.setViewOffset(W, H, shiftPx * (W / fullW), 0, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    shared.uFogD.value = view.fogD;
    shared.uWorldAlpha.value = view.alpha;
    shared.uFocal.value = H / (2 * Math.tan((view.fov * Math.PI) / 360));
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  }

  // cam and ghost: { pos: [x, y, z], quat: [x, y, z, w], fov, fogD, alpha }. fx: Vertigo effects or null.
  function render({ cam, ghost, fx, dt = 1 / 60, fade = 1, shift = 0 }) {
    shiftPx = shift * PR; fullW = W;
    const vertigo = !!fx;
    bodyMat.uniforms.uMinPx.value = 2.2 * PR;
    if (vertigo) {
      phase += dt;
      bodyMat.uniforms.uTime.value = phase;
      bodyMat.uniforms.uBreathAmp.value = fx.breathAmp;
      bodyMat.uniforms.uBreathHz.value = fx.breathHz;
    } else bodyMat.uniforms.uBreathAmp.value = 0;

    if (!vertigo) {
      if (post) dropPost();
      renderer.setRenderTarget(null);
      renderer.setClearColor(bg, 1);
      renderer.clear(true, false, false);
      if (ghost && ghost.alpha > 0.003) drawWorld(ghost, null);
      drawWorld(cam, null);
      return null;
    }

    // Vertigo: the world into a buffer at reduced size, then trails, then the governed last pass.
    const sw = Math.max(64, Math.round(W * 0.6));
    const sh = Math.max(64, Math.round(H * 0.6));
    sizePost(sw, sh);
    const saveW = W; const saveH = H;
    renderer.setRenderTarget(post.rtScene);
    renderer.setClearColor(0x05070e, 1);
    renderer.clear(true, false, false);
    W = sw; H = sh;                                             // focal length and aspect follow the buffer
    const savePx = bodyMat.uniforms.uMinPx.value;
    bodyMat.uniforms.uMinPx.value = 2.2 * PR * 0.6;
    if (ghost && ghost.alpha > 0.003) drawWorld(ghost, post.rtScene);
    drawWorld(cam, post.rtScene);
    W = saveW; H = saveH;
    bodyMat.uniforms.uMinPx.value = savePx;

    const k60 = dt * 60;
    twist = fx.rollHz * 0.5 * Math.sin(phase * 0.21) * dt;      // the trail's own slow turn, a fraction of the roll limit
    hueT = (hueT + fx.hueHz * dt) % 1;
    drift = (drift + fx.fieldDriftHz * dt) % 1000;
    foldTurn = (foldTurn + fx.foldTurnHz * dt * 6.2831853) % 6.2831853;
    const src = post.flip ? post.rtA : post.rtB;
    const dst = post.flip ? post.rtB : post.rtA;
    post.flip = !post.flip;
    post.fsMesh.material = post.trailMat;
    const tu = post.trailMat.uniforms;
    tu.tScene.value = post.rtScene.texture;
    tu.tPrev.value = src.texture;
    tu.uKeep.value = post.fresh ? 0 : Math.pow(fx.trailKeep, k60);
    tu.uWarp.value = fx.warp * k60;
    tu.uTwist.value = twist;
    tu.uHue.value = fx.hueHz * dt * 6.2831853 * 3;
    // the last pass can multiply a trail value by up to 1.25 (shoulder) x 1.45 (glow): leave that much room
    post.tick = 1 - post.tick;
    tu.uTick.value = post.tick;
    tu.uRise.value = ((RISE_PER_S * dt) / 1.9) * (post.floatOk ? 1 : 2);
    post.fresh = false;
    renderer.setRenderTarget(dst);
    renderer.render(post.fsScene, post.fsCam);

    post.fsMesh.material = post.finalMat;
    const fu = post.finalMat.uniforms;
    fu.tTrail.value = dst.texture;
    fu.uTexel.value.set(1 / sw, 1 / sh);
    fu.uAspect.value = W / H;
    fu.uFolds.value = fx.folds;
    fu.uFoldMix.value = fx.foldMix;
    fu.uFoldTurn.value = foldTurn;
    fu.uCycles.value = fx.fieldCycles;
    fu.uContrast.value = fx.fieldContrast;
    fu.uDrift.value = drift;
    fu.uHueT.value = hueT;
    fu.uFade.value = fade;
    // 1. compose small at gain 1 and read it back
    fu.uGain.value = 1;
    renderer.setRenderTarget(post.rtSmall);
    renderer.render(post.fsScene, post.fsCam);
    renderer.readRenderTargetPixels(post.rtSmall, 0, 0, small.w, small.h, small.px);
    const tiles = tilesFromRGBA(small.px, small.w, small.h, 8, 6);
    // 2. ask the governor, 3. draw to the screen with its gain
    const g = gov.step(tiles.lum, dt, tiles.red);
    fu.uGain.value = g.gain;
    renderer.setRenderTarget(null);
    renderer.render(post.fsScene, post.fsCam);
    return { gov: g, raw: tiles.mean };
  }

  // The frame on screen, read back right after render(): its mean relative luminance and 8 x 6 tiles.
  let screenPx = null; let subPx = null;
  function readScreen() {
    const g = renderer.getContext();
    renderer.setRenderTarget(null);
    if (!screenPx || screenPx.length !== W * H * 4) screenPx = new Uint8Array(W * H * 4);
    g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, screenPx);
    // every k-th pixel each way is plenty for a mean, and keeps the check from slowing the frames it measures
    const k = Math.max(1, Math.floor(W / 320));
    const w2 = Math.floor(W / k); const h2 = Math.floor(H / k);
    if (!subPx || subPx.length !== w2 * h2 * 4) subPx = new Uint8Array(w2 * h2 * 4);
    let maxCh = 0;
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
      const i = ((y * k) * W + x * k) * 4; const o = (y * w2 + x) * 4;
      subPx[o] = screenPx[i]; subPx[o + 1] = screenPx[i + 1]; subPx[o + 2] = screenPx[i + 2];
      if (screenPx[i] > maxCh) maxCh = screenPx[i]; if (screenPx[i + 1] > maxCh) maxCh = screenPx[i + 1]; if (screenPx[i + 2] > maxCh) maxCh = screenPx[i + 2];
    }
    const t = tilesFromRGBA(subPx, w2, h2, 8, 6);
    return { mean: t.mean, tiles: Array.from(t.lum), red: t.red.reduce((s, v) => s + v, 0), maxChannel: maxCh / 255 };
  }

  function dispose() {
    dropPost();
    quad.dispose(); lineGeo.dispose(); dustGeo.dispose();
    bodyMat.dispose(); lineMat.dispose(); dustMat.dispose();
    renderer.dispose();
    try { renderer.forceContextLoss(); } catch { /* already lost */ }
  }

  return { renderer, setTheme, resize, setNodes, setEdges, render, readScreen, dispose, resetGovernor: () => gov.reset(), get theme() { return theme; }, drawCalls: () => renderer.info.render.calls };
}
