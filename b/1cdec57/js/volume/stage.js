// js/volume/stage.js: the three.js objects of "Two Planes, One Volume".
//
// One stage lives inside one createView3D view. Scene frame (the house convention): a maths point (x, y) at height h is
// drawn at (k x, h, -k y), where k = S / R turns the window |x|, |y| <= R into a sheet of half-width S. The z-plane is
// the sheet at height 0, the w-plane the sheet at height H, both with the same k.
//
// Everything that leaves the box above the sheets is cut off by four clipping planes, so a ray whose image is outside
// the window visibly leaves through the side wall instead of pointing at nothing.
//
// The stage owns its objects: whatever it replaces it disposes at once, and view.dispose() frees the rest.
//
// Three layouts draw the same objects: 'volume' (the box, seen from any side), 'top' (the camera looks straight down and
// sees the z-plane only) and 'flat' (two panes: the z-plane, and beside it the w-plane with everything that is in flight,
// both seen from straight above, like an engineering drawing). Rays, curtains and beams only make sense in the box:
// they sit on layer 1, which the cameras of 'top' and 'flat' do not look at.

import { THREE, curveToLine, disposeObject, hiddenRamp, hslToRgb, srgbToLinear } from '../core/three-view.js';
import { cssVar } from '../core/theme.js';
import { colorXY } from '../core/domaincolor.js';
import { finiteC, singularPoints, findCritical } from './maths.js';

export const S = 2;                // half-width of a sheet, scene units
export const H = 2.4;              // height of the w-plane above the z-plane
const LIFT = 0.006;                // lines sit this far above their sheet, so the sheet never swallows them
const TAU = 2 * Math.PI;
const SPLIT = 0.14;              // in 'flat', what is below this height belongs to the z-plane's pane
const FLAT_D = 200;              // how far above the planes the cameras of 'flat' stand
const FALLBACK = { '--warn': '#845b00', '--input': '#006e53', '--output': '#9d3a8a', '--seam': '#6b7384', '--bad': '#b3261e', '--text': '#1a2230', '--text-muted': '#515b6c', '--surface': '#ffffff', '--cart': '#0b63ad' };

const token = (name) => {
  const c = new THREE.Color();
  try { c.setStyle(cssVar(name) || FALLBACK[name] || '#808080'); } catch { c.set('#808080'); }
  return c;
};
export const isDark = () => {
  const t = document.documentElement.getAttribute('data-theme');
  if (t === 'dark') return true;
  if (t === 'light') return false;
  try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch { return false; }
};
const lin = (rgb) => [srgbToLinear(rgb[0]), srgbToLinear(rgb[1]), srgbToLinear(rgb[2])];
/** The colour of clock t in [0, 1]: the house ramp for a hidden number, kept off its two ends. Linear RGB. */
export const timeColor = (t) => lin(hiddenRamp(0.06 + 0.88 * Math.max(0, Math.min(1, t))));
/** The colour of the direction of w: the hue of domain colouring (red on the positive real axis). Linear RGB. */
export const argColor = (w) => {
  if (!finiteC(w)) return [0.2, 0.2, 0.2];
  let h = Math.atan2(w.im, w.re) / TAU;
  if (h < 0) h += 1;
  return lin(hslToRgb(h, 0.85, 0.5));
};

/** The colour of a stretch factor |f'(z)|: the house ramp on a log scale, 1/8 at one end, 1 in the middle, 8 at the other. Linear RGB. */
export const stretchColor = (m) => (Number.isFinite(m) && m > 0 ? lin(hiddenRamp(Math.max(0, Math.min(1, 0.5 + Math.log2(m) / 6)))) : lin(hiddenRamp(m === 0 ? 0 : 1)));

/**
 * The camera distance at which the whole box (both sheets) fits the view, looking along -dir at the box centre.
 * dir is a unit vector from the centre to the camera; fovDeg the vertical field of view; margin < 1 keeps air around.
 */
export function fitDistance(dir, fovDeg, aspect, margin = 0.84) {
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  const up = Math.abs(d.y) > 0.999 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up, d).normalize();
  const top = new THREE.Vector3().crossVectors(d, right).normalize();
  const tv = Math.tan(fovDeg * Math.PI / 360) * margin, th = tv * aspect;
  let need = 0;
  const p = new THREE.Vector3();
  for (const x of [-S, S]) for (const y of [-H / 2, H / 2]) for (const z of [-S, S]) {
    p.set(x, y, z);
    need = Math.max(need, p.dot(d) + Math.abs(p.dot(right)) / th, p.dot(d) + Math.abs(p.dot(top)) / tv);
  }
  return need;
}

const VERT = `
attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aSeed;
uniform float uTime;
uniform float uSize;
uniform float uS;
varying float vS;
varying vec2 vUv;
varying float vOut;
void main() {
  float s = fract(uTime * (0.13 + 0.06 * fract(aSeed * 7.31)) + aSeed);
  vec3 p = mix(aFrom, aTo, s);
  vOut = max(abs(p.x), abs(p.z)) - uS;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  mv.xy += position.xy * uSize * (0.55 + 0.75 * sin(3.14159 * s));
  gl_Position = projectionMatrix * mv;
  vS = s;
  vUv = position.xy;
}`;
const FRAG = `
uniform vec3 uA;
uniform vec3 uB;
uniform float uGain;
varying float vS;
varying vec2 vUv;
varying float vOut;
void main() {
  if (vOut > 0.0) discard;
  float r = length(vUv);
  if (r > 1.0) discard;
  float a = (1.0 - r * r) * smoothstep(0.0, 0.08, vS) * smoothstep(1.0, 0.92, vS) * uGain;
  gl_FragColor = vec4(mix(uA, uB, vS), a);
  #include <colorspace_fragment>
}`;

// A disc that rides a ray. It lies flat (in the plane of its slice) and carries a spoke. At height s the slice map is
// (1 - s) z + s f(z), whose derivative is (1 - s) + s f'(z): the disc is multiplied by that number, so it turns by its
// argument and grows by its size. aWave: 0, 1, 2 fly with the three wave clocks, 3 rests on the z-plane, 4 on the w-plane.
const DISC_VERT = `
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec3 aCol;
attribute vec3 aD;
attribute float aWave;
uniform vec3 uClock;
uniform float uHold;
uniform float uEnds;
uniform float uEps;
uniform float uS;
uniform float uMax;
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
varying float vOut;
void main() {
  float s = 0.0;
  float a = 1.0;
  if (aWave > 3.5) { s = 1.0; a = uEnds; }
  else if (aWave > 2.5) { s = 0.0; a = uEnds; }
  else if (aWave < 0.5 && uHold >= 0.0) { s = uHold; }
  else {
    float u = aWave < 0.5 ? uClock.x : (aWave < 1.5 ? uClock.y : uClock.z);
    float c = clamp(u, 0.0, 1.0);
    s = c * c * (3.0 - 2.0 * c);
    a = u < 0.0 ? 0.0 : 1.0 - smoothstep(1.0, 1.3, u);
  }
  vec3 p = mix(aFrom, aTo, s);
  vOut = max(abs(p.x), abs(p.z)) - uS;
  vec2 d = aD.z > 0.5 ? aD.xy : vec2(1.0, 0.0);
  vec2 m = vec2(1.0 - s + s * d.x, s * d.y);
  float len = length(m);
  if (len > uMax) m *= uMax / len;
  vec2 q = position.xy * uEps;
  p += vec3(m.x * q.x - m.y * q.y, 0.0, -(m.x * q.y + m.y * q.x));
  gl_Position = a > 0.0 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  vUv = position.xy;
  vCol = aCol;
  vA = a * (aD.z > 0.5 ? 1.0 : 0.5);
}`;
const DISC_FRAG = `
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
varying float vOut;
void main() {
  if (vOut > 0.0 || vA <= 0.0) discard;
  float r = length(vUv);
  if (r > 1.0) discard;
  float ring = smoothstep(0.7, 0.8, r);
  float spoke = (vUv.x > 0.0 && abs(vUv.y) < 0.14) ? 1.0 : 0.0;
  float core = 1.0 - smoothstep(0.24, 0.32, r);
  gl_FragColor = vec4(vCol, vA * mix(0.2, 0.95, max(max(ring, spoke), core)));
  #include <colorspace_fragment>
}`;

export function createStage(view, { coarse = false } = {}) {
  const root = new THREE.Group();
  root.name = 'volume-stage';
  const clip = [
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), S + 0.004), new THREE.Plane(new THREE.Vector3(1, 0, 0), S + 0.004),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), S + 0.004), new THREE.Plane(new THREE.Vector3(0, 0, 1), S + 0.004),
  ];
  if (view.renderer) view.renderer.localClippingEnabled = true;

  let fn = null, k = 1;                                    // the function and the scale S / R
  const P = (z, h) => new THREE.Vector3(k * z.re, h, -k * z.im);
  const M3 = (z, h) => [k * z.re, k * z.im, h];            // the maths triple curveToLine takes
  const inside = (w) => finiteC(w) && Math.abs(w.re) <= fn.R * 1.0001 && Math.abs(w.im) <= fn.R * 1.0001;
  const cap = (z, w) => {                                  // a far image keeps its direction and stays a sane number
    if (finiteC(w) && Math.abs(w.re) < 40 * fn.R && Math.abs(w.im) < 40 * fn.R) return w;
    if (!w || !Number.isFinite(w.re) || !Number.isFinite(w.im)) return null;
    const m = Math.max(Math.abs(w.re), Math.abs(w.im));
    return { re: w.re / m * 40 * fn.R, im: w.im / m * 40 * fn.R };
  };

  // ---------------------------------------------------------------- labels (HTML, drawn over the canvas)
  const labelHost = document.createElement('div');
  labelHost.className = 'vol-labels';
  labelHost.setAttribute('aria-hidden', 'true');
  view.container.appendChild(labelHost);
  const labels = new Set();
  let labelOrder = null;                                   // the labels, the most important first (rebuilt when the set changes)
  // prio: when two labels would overlap, the one with the higher number stays. Points 6, plane names 5, marked points 4,
  // seams 3, axis names 2, ticks 1.
  function label(text, cls, pos, { dx = 0, dy = 0, group = null, prio = 2 } = {}) {
    const el = document.createElement('span');
    el.className = 'vol-label ' + (cls || '');
    el.textContent = text;
    labelHost.appendChild(el);
    const L = { el, pos: pos.clone(), dx, dy, show: true, group, prio, x: NaN, y: NaN, half: 0, text: null };
    labels.add(L);
    labelOrder = null;
    return L;
  }
  function dropLabels(group) {
    for (const L of Array.from(labels)) if (L.group === group) { L.el.remove(); labels.delete(L); }
    labelOrder = null;
  }
  const _v = new THREE.Vector3();

  // ---------------------------------------------------------------- layouts and panes
  let layout = 'volume';
  const flat = { zoom: 1, cx: 0, cy: 0, side: true, top: 0, right: 0, bottom: 0 };       // the window of 'flat': zoom factor and centre (scene units)
  const panes = { z: { x: 0, y: 0, w: 1, h: 1 }, w: { x: 0, y: 0, w: 1, h: 1 } };
  const paneCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 10);
  paneCam.up.set(0, 0, -1);
  let wasFlat = false, nested = false;
  const setVp = (r, pn, h) => { r.setViewport(pn.x, h - pn.y - pn.h, pn.w, pn.h); r.setScissor(pn.x, h - pn.y - pn.h, pn.w, pn.h); };
  /** Called once a frame, before the picture is drawn: the viewport, the clipping slab and the layers of the layout. */
  function applyLayout() {
    const r = view.renderer;
    if (!r) return;
    const W = view.container.clientWidth, Hh = view.container.clientHeight, cam = view.camera;
    if (W < 2 || Hh < 2) return;
    if (layout === 'flat') {
      flat.side = W >= Hh * 1.15;
      const iw = Math.max(40, W - flat.right), ih = Math.max(40, Hh - flat.top - flat.bottom);     // what the docked controls leave free
      Object.assign(panes.z, flat.side ? { x: 0, y: flat.top, w: iw / 2, h: ih } : { x: 0, y: flat.top + ih / 2, w: iw, h: ih / 2 });
      Object.assign(panes.w, flat.side ? { x: iw / 2, y: flat.top, w: iw / 2, h: ih } : { x: 0, y: flat.top, w: iw, h: ih / 2 });
      const asp = panes.z.w / panes.z.h, half = S * 1.14 * flat.zoom / Math.min(1, asp);
      cam.position.set(flat.cx, FLAT_D, flat.cy + FLAT_D * 0.003);
      cam.lookAt(flat.cx, 0, flat.cy);
      cam.fov = 2 * Math.atan(half / FLAT_D) * 180 / Math.PI;
      cam.aspect = asp; cam.near = FLAT_D - SPLIT; cam.far = FLAT_D + 0.05;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      cam.layers.disable(1);
      paneCam.left = -half * asp; paneCam.right = half * asp; paneCam.top = half; paneCam.bottom = -half;
      paneCam.near = FLAT_D - H - 0.3; paneCam.far = FLAT_D - SPLIT;
      paneCam.position.set(flat.cx, FLAT_D, flat.cy);
      paneCam.lookAt(flat.cx, 0, flat.cy);
      paneCam.updateProjectionMatrix();
      paneCam.updateMatrixWorld();
      if (view.controls) view.controls.target.set(flat.cx, 0, flat.cy);
      r.setScissorTest(true);
      setVp(r, panes.z, Hh);
      wasFlat = true;
      labelHost.setAttribute('data-flat', flat.side ? 'side' : 'stack');
      labelHost.style.setProperty('--vol-split', (flat.side ? iw / 2 : flat.top + ih / 2) + 'px');
      return;
    }
    if (wasFlat) { wasFlat = false; r.setScissorTest(false); r.setViewport(0, 0, W, Hh); labelHost.removeAttribute('data-flat'); }
    if (layout === 'top') {                                 // straight down, and only the slab that holds the z-plane
      const d = cam.position.y;
      cam.near = Math.max(0.05, d - SPLIT); cam.far = d + 0.05;
      cam.updateProjectionMatrix();
      cam.layers.disable(1);
    } else cam.layers.enable(1);
  }
  const prevAfter = view.scene.onAfterRender, prevBefore = view.scene.onBeforeRender;
  view.scene.onBeforeRender = (renderer) => {               // 'flat' draws inside two panes: wipe the margins around them first
    if (layout !== 'flat' || nested) return;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
  };
  view.scene.onAfterRender = (renderer) => {                // the second pane of 'flat' is drawn right after the first
    if (layout !== 'flat' || nested || !view.renderer) return;
    nested = true;
    const Hh = view.container.clientHeight;
    setVp(renderer, panes.w, Hh);
    renderer.render(view.scene, paneCam);
    setVp(renderer, panes.z, Hh);
    nested = false;
  };
  function setLayout(next) {
    layout = next === 'flat' || next === 'top' ? next : 'volume';
    applyLayout();
    view.requestRender();
  }
  /** Where a point of the scene is on screen, in CSS pixels inside the view: fills out = { x, y, ok, px, pw }. */
  const _o = { x: 0, y: 0, ok: false, px: 0, pw: 0 };
  function toScreen(v, out = _o) {
    let cam = view.camera, px = 0, py = 0, pw = view.container.clientWidth, ph = view.container.clientHeight;
    if (layout === 'flat') {
      const low = v.y < SPLIT, pn = low ? panes.z : panes.w;
      cam = low ? view.camera : paneCam; px = pn.x; py = pn.y; pw = pn.w; ph = pn.h;
    }
    _v.copy(v).project(cam);
    out.ok = _v.z > -1 && _v.z < 1 && Math.abs(_v.x) < 1.2 && Math.abs(_v.y) < 1.2;
    out.x = px + (_v.x * 0.5 + 0.5) * pw; out.y = py + (-_v.y * 0.5 + 0.5) * ph;
    out.px = px; out.pw = pw;
    return out;
  }

  const placed = [];
  let gutter = 0, gutterTop = 0, gutterBottom = 0;
  function placeLabels() {
    if (!labelOrder) labelOrder = Array.from(labels).sort((a, b) => b.prio - a.prio);
    placed.length = 0;
    const keep = layout === 'flat' ? 0 : gutter;             // the strip on the right that a docked control covers
    for (const L of labelOrder) {
      const o = toScreen(L.pos);
      let x = Math.round(o.x + L.dx);
      let y = Math.round(o.y + L.dy);
      if (L.prio === 5 && layout !== 'flat') y = Math.max(gutterTop + 8, Math.min(view.container.clientHeight - gutterBottom - 8, y));   // a plane's name stays clear of the docked rows
      let vis = L.show && o.ok;
      if (vis) {
        if (L.text !== L.el.textContent) { L.text = L.el.textContent; L.half = L.el.offsetWidth / 2 || 4 * L.text.length; }
        if (o.pw > 2 * L.half + 8 + keep) x = Math.max(o.px + Math.ceil(L.half) + 4, Math.min(o.px + o.pw - keep - Math.ceil(L.half) - 4, x));   // a label never leaves its pane sideways
        // a label that would sit on a more important one stays away: this is what unpiles the Side view
        for (let i = 0; i < placed.length; i += 3) if (Math.abs(placed[i] - x) < placed[i + 2] + L.half + 3 && Math.abs(placed[i + 1] - y) < 15) { vis = false; break; }
      }
      if (!vis) { if (L.el.style.display !== 'none') L.el.style.display = 'none'; L.x = NaN; continue; }
      placed.push(x, y, L.half);
      if (L.el.style.display === 'none') { L.el.style.display = ''; L.text = null; }
      if (x !== L.x || y !== L.y) { L.x = x; L.y = y; L.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; }
    }
  }

  // ---------------------------------------------------------------- small builders
  const themed = [];                                       // { mat, token } recoloured on a theme change
  const mat = (Ctor, tok, extra = {}) => {
    const m = new Ctor({ color: token(tok), ...extra });
    themed.push({ mat: m, token: tok });
    return m;
  };
  const forget = (obj) => {                                // drop the theme records of a disposed object's materials
    obj.traverse((o) => { const i = themed.findIndex((t) => t.mat === o.material); if (i >= 0) themed.splice(i, 1); });
  };
  const drop = (obj) => { if (obj) { forget(obj); disposeObject(obj); } };
  const segs = (points, material, order = 0) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    const l = new THREE.LineSegments(g, material);
    l.renderOrder = order;
    l.frustumCulled = false;
    return l;
  };
  const dot = (tok, radius, opacity = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), mat(THREE.MeshBasicMaterial, tok, { transparent: true, opacity, clippingPlanes: clip }));
    m.renderOrder = 6;
    return m;
  };
  // A unit cylinder along +y, base at the origin: place(a, b) stretches it from a to b.
  const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
  function beam(radius, { gradient = false, tok = '--text', opacity = 1 } = {}) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
    g.translate(0, 0.5, 0);
    let m;
    if (gradient) {
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3));
      m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: opacity < 1, opacity, clippingPlanes: clip, side: THREE.DoubleSide, depthWrite: opacity >= 1 });
    } else m = mat(THREE.MeshBasicMaterial, tok, { transparent: opacity < 1, opacity, clippingPlanes: clip, side: THREE.DoubleSide, depthWrite: opacity >= 1 });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = 5;
    mesh.frustumCulled = false;
    mesh.layers.set(1);
    mesh.userData.paint = () => {
      if (!gradient) return;
      const a = token('--input'), b = token('--output'), pos = g.getAttribute('position'), col = g.getAttribute('color');
      for (let i = 0; i < pos.count; i++) { const c = pos.getY(i) > 0.5 ? b : a; col.setXYZ(i, c.r, c.g, c.b); }
      col.needsUpdate = true;
    };
    mesh.userData.paint();
    mesh.userData.place = (a, b) => {
      _d.subVectors(b, a);
      const len = _d.length();
      if (!(len > 1e-9)) { mesh.visible = false; return; }
      mesh.visible = true;
      mesh.position.copy(a);
      mesh.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / len));
      mesh.scale.set(radius, len, radius);
    };
    return mesh;
  }

  // ---------------------------------------------------------------- the two sheets
  const sheetGeo = () => { const g = new THREE.PlaneGeometry(2 * S, 2 * S); g.rotateX(-Math.PI / 2); return g; };
  const sheets = [0, H].map((y, i) => {
    const m = new THREE.Mesh(sheetGeo(), mat(THREE.MeshBasicMaterial, i === 0 ? '--input' : '--output', { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
    m.position.y = y;
    m.renderOrder = -3;
    root.add(m);
    return m;
  });
  const painted = [null, null];                            // the domain-colouring sheets, made on demand
  let paintOn = false, floorOpacity = 0.86;

  function paintTexture(which) {
    const N = coarse ? 160 : 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(N, N), d = img.data, rgb = [0, 0, 0], R = fn.R;
    for (let j = 0; j < N; j++) {
      const y = R - (j + 0.5) / N * 2 * R;
      for (let i = 0; i < N; i++) {
        const x = -R + (i + 0.5) / N * 2 * R;
        if (which === 0) { let w; try { w = fn.values({ re: x, im: y })[0]; } catch { w = null; } colorXY(w ? w.re : NaN, w ? w.im : NaN, rgb); } else colorXY(x, y, rgb);
        const q = 4 * (i + j * N);
        d[q] = rgb[0]; d[q + 1] = rgb[1]; d[q + 2] = rgb[2]; d[q + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    return tex;
  }
  function syncPaint() {
    for (let i = 0; i < 2; i++) {
      if (painted[i]) { disposeObject(painted[i]); painted[i] = null; }
      sheets[i].visible = !paintOn;
      if (!paintOn || !fn) continue;
      const m = new THREE.Mesh(sheetGeo(), new THREE.MeshBasicMaterial({ map: paintTexture(i), transparent: true, opacity: i === 0 ? floorOpacity : 0.7, depthWrite: false, side: THREE.DoubleSide }));
      m.position.y = i === 0 ? 0 : H;
      m.renderOrder = -3;
      painted[i] = m;
      root.add(m);
    }
  }

  // ---------------------------------------------------------------- furniture of a function: grids, axes, seam, poles
  let furniture = null;
  const marks = { singular: [], critical: [] };            // what buildFurniture found: the page words them
  function buildFurniture() {
    drop(furniture);
    dropLabels('furniture');
    furniture = new THREE.Group();
    const R = fn.R, step = R <= 2.5 ? 0.5 : 1;
    [0, H].forEach((y0, i) => {
      const tok = i === 0 ? '--input' : '--output';
      const y = y0 + LIFT / 2;
      const minor = [], major = [], axes = [], edge = [], unit = [];
      for (let c = -Math.floor(R / step) * step; c <= R + 1e-9; c += step) {
        if (Math.abs(c) < 1e-9 || Math.abs(Math.abs(c) - R) < 1e-9) continue;
        const into = Math.abs(c - Math.round(c)) < 1e-9 ? major : minor;
        into.push(k * c, y, -S, k * c, y, S, -S, y, -k * c, S, y, -k * c);
      }
      axes.push(-S, y, 0, S, y, 0, 0, y, -S, 0, y, S);
      edge.push(-S, y, -S, S, y, -S, S, y, -S, S, y, S, S, y, S, -S, y, S, -S, y, S, -S, y, -S);
      if (R > 1) for (let a = 0; a < 96; a += 2) {         // the unit circle, dashed
        const a0 = TAU * a / 96, a1 = TAU * (a + 1) / 96;
        unit.push(k * Math.cos(a0), y, -k * Math.sin(a0), k * Math.cos(a1), y, -k * Math.sin(a1));
      }
      const line = (pts, opacity) => { if (pts.length) furniture.add(segs(pts, mat(THREE.LineBasicMaterial, tok, { transparent: true, opacity, depthWrite: false }), -2)); };
      line(minor, 0.16); line(major, 0.34); line(axes, 0.9); line(edge, 0.7); line(unit, 0.5);
      const v = i === 0 ? 'z' : 'w', cls = i === 0 ? 'vol-in' : 'vol-out';
      label(i === 0 ? 'z-plane (input)' : 'w-plane (output)', cls + ' vol-title', new THREE.Vector3(-S, y0, S), { dx: 4, dy: i === 0 ? 14 : -14, group: 'furniture', prio: 5 });
      label('Re ' + v, cls, new THREE.Vector3(S, y0, 0), { dx: 20, dy: i === 0 ? 8 : -8, group: 'furniture' });
      label('Im ' + v, cls, new THREE.Vector3(0, y0, -S), { dx: i === 0 ? -18 : 18, dy: -11, group: 'furniture' });
      label('1', cls + ' vol-tick', new THREE.Vector3(k, y0, 0), { dy: i === 0 ? 10 : -10, group: 'furniture', prio: 1 });
      label('i', cls + ' vol-tick', new THREE.Vector3(0, y0, -k), { dx: i === 0 ? -9 : 9, group: 'furniture', prio: 1 });
    });

    // seams and poles on the z-plane
    const y = 2 * LIFT;
    let cuts = [], poles = fn.poles.slice();
    if (fn.seam) {
      const c = Math.cos(fn.seam.angle), s = Math.sin(fn.seam.angle);
      const L = Math.min(c !== 0 ? (R - Math.sign(c) * fn.seam.from.re) / Math.abs(c) : Infinity, s !== 0 ? (R - Math.sign(s) * fn.seam.from.im) / Math.abs(s) : Infinity);
      const pts = [], dash = 0.09 / k, gap = 0.06 / k;
      for (let r = 0; r < L; r += dash + gap) {
        const r1 = Math.min(L, r + dash);
        pts.push([k * (fn.seam.from.re + r * c), k * (fn.seam.from.im + r * s), y], [k * (fn.seam.from.re + r1 * c), k * (fn.seam.from.im + r1 * s), y], [NaN, NaN, NaN]);
      }
      const tube = curveToLine(pts, '--seam', { lineWidth: 0.034 });
      tube.renderOrder = 1;
      furniture.add(tube);
      label('seam', 'vol-seam', P({ re: fn.seam.from.re + 0.62 * L * c, im: fn.seam.from.im + 0.62 * L * s }, 0), { dy: 12, group: 'furniture', prio: 3 });
    }
    const f0 = (z) => fn.values(z)[0];
    let found;
    try { found = fn.numericSeams ? singularPoints(f0, R, 56) : singularPoints(f0, R, 56, poles); } catch { found = { cuts: [], points: [] }; }
    cuts = found.cuts;
    marks.singular = found.points.slice(0, 12);
    try { marks.critical = findCritical(f0, R, 36, marks.singular.map((q) => q.at)).slice(0, 16); } catch { marks.critical = []; }
    if (cuts.length) {
      const pts = [];
      for (const c of cuts) pts.push(k * c.re, y, -k * c.im);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const p = new THREE.Points(g, mat(THREE.PointsMaterial, '--seam', { size: coarse ? 7 : 5, sizeAttenuation: false }));
      p.frustumCulled = false;
      furniture.add(p);
      const m = cuts[Math.floor(cuts.length / 2)];
      label('seam', 'vol-seam', P(m, 0), { dy: 12, group: 'furniture', prio: 3 });
    }
    // A pole is one ring. An essential singularity is a ring inside a broken ring: no single ring holds what happens there.
    const ringAt = (q, r0, r1, tok, seg = 24, dashed = false) => {
      const add = (a0, a1) => {
        const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, dashed ? 4 : seg, 1, a0, a1), mat(THREE.MeshBasicMaterial, tok, { side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.copy(P(q, y));
        ring.renderOrder = 3;
        furniture.add(ring);
      };
      if (dashed) for (let i = 0; i < 8; i++) add(TAU * i / 8, TAU / 14); else add(0, TAU);
    };
    for (const q of marks.singular) {
      const name = q.kind === 'pole' ? (q.order > 1 ? 'pole of order ' + q.order : 'pole') : q.kind === 'essential' ? 'essential singularity' : q.kind === 'branch' ? 'branch point' : 'hole';
      ringAt(q.at, 0.05, 0.085, q.kind === 'removable' ? '--seam' : '--bad');
      if (q.kind === 'essential') ringAt(q.at, 0.125, 0.15, '--bad', 24, true);
      label(name, q.kind === 'removable' ? 'vol-seam' : 'vol-bad', P(q.at, 0), { dy: q.kind === 'essential' ? 22 : 14, group: 'furniture', prio: 4 });
    }
    // A critical point (f' = 0) is a small diamond: angles are not kept there.
    marks.critical.forEach((q, i) => {
      const d = new THREE.Mesh(new THREE.RingGeometry(0.045, 0.085, 4), mat(THREE.MeshBasicMaterial, '--warn', { side: THREE.DoubleSide }));
      d.rotation.x = -Math.PI / 2;
      d.position.copy(P(q, y));
      d.renderOrder = 3;
      furniture.add(d);
      if (i < 6) label('f′ = 0', 'vol-warn vol-small', P(q, 0), { dy: 14, group: 'furniture', prio: 3 });
    });
    // bands on the w-plane (the strip that Log fills)
    for (const v of fn.bands) {
      if (Math.abs(v) > R) continue;
      const pts = [], dash = 0.09, gap = 0.06;
      for (let x = -S; x < S; x += dash + gap) pts.push([x, k * v, H + y], [Math.min(S, x + dash), k * v, H + y], [NaN, NaN, NaN]);
      const tube = curveToLine(pts, '--seam', { lineWidth: 0.03 });
      furniture.add(tube);
      label(v > 0 ? 'v = π' : 'v = −π', 'vol-seam', new THREE.Vector3(S, H, -k * v), { dx: -22, dy: v > 0 ? -10 : 10, group: 'furniture', prio: 3 });
    }
    root.add(furniture);
  }

  // ---------------------------------------------------------------- the probe
  const probe = new THREE.Group();
  const pDot = dot('--input', 0.075);
  const pRing = new THREE.Mesh(new THREE.RingGeometry(0.125, 0.15, 32), mat(THREE.MeshBasicMaterial, '--input', { side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
  pRing.rotation.x = -Math.PI / 2;
  pRing.renderOrder = 4;
  probe.add(pDot, pRing);
  const pVals = [0, 1].map((b) => {
    const o = { beam: beam(b === 0 ? 0.02 : 0.012, { gradient: true, opacity: b === 0 ? 1 : 0.55 }), glow: b === 0 ? beam(0.055, { gradient: true, opacity: 0.2 }) : null, dot: dot('--output', b === 0 ? 0.07 : 0.055, b === 0 ? 1 : 0.6) };
    probe.add(o.beam, o.dot);
    if (o.glow) probe.add(o.glow);
    return o;
  });
  const pLabelZ = label('z', 'vol-in vol-point', new THREE.Vector3(), { dx: 14, dy: -12, prio: 6 });
  const pLabelW = [label('f(z)', 'vol-out vol-point', new THREE.Vector3(), { dx: 18, dy: -12, prio: 6 }), label('', 'vol-out vol-point vol-faint', new THREE.Vector3(), { dx: 18, dy: -12, prio: 5 })];
  root.add(probe);

  function setProbe(z) {
    const a = P(z, LIFT);
    pDot.position.copy(a);
    pRing.position.copy(a).setY(2 * LIFT);
    pLabelZ.pos.copy(a);
    let vals = [];
    try { vals = fn.values(z); } catch { vals = []; }
    pVals.forEach((o, b) => {
      const w = cap(z, vals[b]);
      const on = !!w;
      o.beam.visible = o.dot.visible = on;
      if (o.glow) o.glow.visible = on;
      pLabelW[b].show = on && inside(w);
      if (!on) return;
      const top = P(w, H + LIFT);
      o.beam.userData.place(a, top);
      if (o.glow) o.glow.userData.place(a, top);
      o.dot.position.copy(top);
      pLabelW[b].pos.copy(top);
      const name = fn.names[b] || 'f(z)';
      if (pLabelW[b].el.textContent !== name) pLabelW[b].el.textContent = name;
    });
    return vals;
  }

  // ---------------------------------------------------------------- the probe's frame: a disc with a spoke, and how f' turns and stretches it
  // The disc of radius eps around z rides the ray. At height s it has been multiplied by (1 - s) + s f'(z). The ribbon
  // joins the spoke at the bottom to the spoke at the top: it is the strip between the ray of z and the ray of z + eps.
  const frameGeo = () => {
    const ring = new THREE.RingGeometry(0.9, 1, 48), spoke = new THREE.PlaneGeometry(1, 0.1), hub = new THREE.CircleGeometry(0.14, 16);
    spoke.translate(0.5, 0, 0);
    const pos = [], idx = [];
    for (const g of [ring, spoke, hub]) {
      const base = pos.length / 3, p = g.getAttribute('position'), ix = g.getIndex();
      for (let i = 0; i < p.count; i++) pos.push(p.getX(i), 0, -p.getY(i));
      for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i));
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setIndex(idx);
    return out;
  };
  const frame = new THREE.Group();
  const fDisc = ['--input', '--text', '--output'].map((tok, i) => {
    const m = new THREE.Mesh(frameGeo(), mat(THREE.MeshBasicMaterial, tok, { side: THREE.DoubleSide, transparent: true, opacity: i === 1 ? 0.9 : 0.85, depthWrite: false, clippingPlanes: clip }));
    m.renderOrder = 6;
    m.frustumCulled = false;
    frame.add(m);
    return m;
  });
  const RIB = 14;
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RIB + 1) * 6), 3));
  ribGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((RIB + 1) * 6), 3));
  { const ix = []; for (let i = 0; i < RIB; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); ribGeo.setIndex(ix); }
  const ribbon = new THREE.Mesh(ribGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: clip }));
  ribbon.renderOrder = 4;
  ribbon.frustumCulled = false;
  ribbon.layers.set(1);
  frame.add(ribbon);
  root.add(frame);
  let frameData = null;
  /** z, its image w, d = f'(z) (null when f has no derivative there), the slice height s, and the disc's radius eps (in z units). */
  function setFrame(z, w, d, s = 0, eps = 0.2) {
    frameData = { z, w, d, s, eps };
    const wc = z && w ? cap(z, w) : null;
    frame.visible = !!z;
    if (!z) return;
    const place = (m, at, h, c, on) => {
      const size = Math.hypot(c.re, c.im);
      m.visible = on && size * eps * k > 1e-4;
      if (!m.visible) return;
      const r = k * eps * Math.min(size, 8);
      m.position.set(k * at.re, h, -k * at.im);
      m.rotation.y = Math.atan2(c.im, c.re);
      m.scale.set(r, 1, r);
    };
    place(fDisc[0], z, 3 * LIFT, { re: 1, im: 0 }, true);
    const has = !!(wc && d);
    place(fDisc[2], wc || z, H + 3 * LIFT, d || { re: 1, im: 0 }, has);
    const mid = has && s > 0.02 && s < 0.98;
    if (mid) place(fDisc[1], { re: z.re + (wc.re - z.re) * s, im: z.im + (wc.im - z.im) * s }, LIFT + s * (H - LIFT), { re: 1 - s + s * d.re, im: s * d.im }, true);
    else fDisc[1].visible = false;
    ribbon.visible = has;
    if (has) {
      const pos = ribGeo.getAttribute('position'), col = ribGeo.getAttribute('color'), a = token('--input'), b = token('--output');
      const sz = Math.hypot(d.re, d.im), lim = sz > 8 ? 8 / sz : 1;
      for (let i = 0; i <= RIB; i++) {
        const t = i / RIB, cx = z.re + (wc.re - z.re) * t, cy = z.im + (wc.im - z.im) * t;
        const mx = eps * (1 - t + t * d.re * lim), my = eps * t * d.im * lim, h = 3 * LIFT + t * H;
        pos.setXYZ(2 * i, k * cx, h, -k * cy);
        pos.setXYZ(2 * i + 1, k * (cx + mx), h, -k * (cy + my));
        const r = a.r + (b.r - a.r) * t, g = a.g + (b.g - a.g) * t, bl = a.b + (b.b - a.b) * t;
        col.setXYZ(2 * i, r, g, bl); col.setXYZ(2 * i + 1, r, g, bl);
      }
      pos.needsUpdate = true; col.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- many points at once: discs that ride their rays, and the rays
  let discs = null, manyRays = null, raysOn = true;
  const discClock = new THREE.Vector3(-1, -1, -1);
  let discHold = -1;
  /**
   * items: [{ z, w, d, col, pale }]: a sample point, one of its images, f' there (or null) and its colour (linear RGB).
   * eps: the radius of a disc in z units. ends: also draw every disc at rest on the z-plane and landed on the w-plane.
   * rays: draw the straight ray of every item.
   */
  function setDiscs(items, { eps = 0.05, ends = true, rays = true } = {}) {
    if (discs) { disposeObject(discs); discs = null; }
    if (manyRays) { disposeObject(manyRays); manyRays = null; }
    const list = [];
    for (const it of items || []) { const w = cap(it.z, it.w); if (w) list.push({ ...it, w }); }
    const n = list.length;
    if (!n || !fn) return 0;
    const copies = ends ? 5 : 3;
    const from = new Float32Array(n * copies * 3), to = new Float32Array(n * copies * 3), col = new Float32Array(n * copies * 3), dd = new Float32Array(n * copies * 3), wave = new Float32Array(n * copies);
    const rp = new Float32Array(n * 6), rc = new Float32Array(n * 6);
    list.forEach((it, i) => {
      const a = [k * it.z.re, 4 * LIFT, -k * it.z.im], b = [k * it.w.re, H + 4 * LIFT, -k * it.w.im];
      const c = it.pale ? [it.col[0] * 0.6 + 0.2, it.col[1] * 0.6 + 0.2, it.col[2] * 0.6 + 0.2] : it.col;
      for (let q = 0; q < copies; q++) {
        const o = (q * n + i) * 3;
        from.set(a, o); to.set(b, o); col.set(c, o);
        dd.set(it.d ? [it.d.re, it.d.im, 1] : [1, 0, 0], o);
        wave[q * n + i] = q;
      }
      rp.set([a[0], LIFT, a[2], b[0], H, b[2]], 6 * i);
      rc.set([c[0], c[1], c[2], c[0], c[1], c[2]], 6 * i);
    });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 3));
    g.setAttribute('aTo', new THREE.InstancedBufferAttribute(to, 3));
    g.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3));
    g.setAttribute('aD', new THREE.InstancedBufferAttribute(dd, 3));
    g.setAttribute('aWave', new THREE.InstancedBufferAttribute(wave, 1));
    g.instanceCount = n * copies;
    discs = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: DISC_VERT, fragmentShader: DISC_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uClock: { value: discClock }, uHold: { value: discHold }, uEnds: { value: 0.8 }, uEps: { value: k * eps }, uS: { value: S }, uMax: { value: 6 } },
    }));
    discs.frustumCulled = false;
    discs.renderOrder = 7;
    root.add(discs);
    if (rays) {
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
      rg.setAttribute('color', new THREE.BufferAttribute(rc, 3));
      manyRays = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: Math.max(0.1, Math.min(0.55, 9 / Math.sqrt(n))), depthWrite: false, clippingPlanes: clip }));
      manyRays.renderOrder = 1;
      manyRays.frustumCulled = false;
      manyRays.layers.set(1);
      manyRays.visible = raysOn;
      root.add(manyRays);
    }
    return n;
  }
  /** The three wave clocks (below 0: that wave is not flying) and the height at which the slider holds the discs (below 0: not held). */
  function setWaves(u0, u1, u2, hold = -1) {
    discClock.set(u0, u1, u2);
    discHold = hold;
    if (discs) discs.material.uniforms.uHold.value = hold;
  }
  function setRays(on) {
    raysOn = !!on;
    if (manyRays) manyRays.visible = raysOn;
    if (pathGroup) pathGroup.traverse((o) => { if (o.userData.isRays) o.visible = raysOn; });
  }

  // ---------------------------------------------------------------- the path, its image and the ray curtain
  let pathGroup = null, pathData = null, flyers = [], dimImage = false;
  const outLines = [];

  function clearPath() {
    drop(pathGroup);
    pathGroup = null; pathData = null; flyers = []; outLines.length = 0;
    dropLabels('path');
  }

  /**
   * path: { z, pen, closed, kind }, images: [{ w, brk }] from maths.imageOf, shade: 't' | 'arg', rays: how many rays the
   * curtain shows, curtain: draw the ruled surface.
   */
  function setPath(path, images, { shade = 't', colorOf = null, rays = 48, curtain = true, thin = false, fastest = null, nodes = 0, perLine = 0 } = {}) {
    clearPath();
    if (!path || path.z.length < 2) return;
    const n = path.z.length;
    pathGroup = new THREE.Group();
    pathData = { path, images };
    const width = thin ? 0.02 : 0.034;

    const inPts = [];
    for (let i = 0; i < n; i++) { inPts.push(M3(path.z[i], LIFT)); if (path.pen[i]) inPts.push([NaN, NaN, NaN]); }
    const inLine = curveToLine(inPts, '--input', { lineWidth: width });
    inLine.material.clippingPlanes = clip;
    inLine.renderOrder = 2;
    pathGroup.add(inLine);

    const colorAt = (i, w) => (colorOf ? colorOf(i, w) : shade === 'arg' ? argColor(w) : timeColor(n > 1 ? i / (n - 1) : 0));
    images.forEach((img, b) => {
      // the image path
      const outPts = [];
      for (let i = 0; i < n; i++) {
        const w = cap(path.z[i], img.w[i]);
        outPts.push(w ? M3(w, H + LIFT) : [NaN, NaN, NaN]);
        if (img.brk[i]) outPts.push([NaN, NaN, NaN]);
      }
      const outLine = curveToLine(outPts, '--output', { lineWidth: width });
      outLine.material.clippingPlanes = clip;
      outLine.material.transparent = true;
      outLine.userData.base = b === 0 ? 1 : 0.5;
      outLine.material.opacity = outLine.userData.base * (dimImage ? 0.3 : 1);
      outLine.renderOrder = 2;
      outLines.push(outLine);
      pathGroup.add(outLine);

      // the ruled surface: two vertices per sample, a quad per joined pair
      const pos = new Float32Array(n * 6), col = new Float32Array(n * 6), idx = [], rayPts = [], rayCol = [];
      const stride = Math.max(1, Math.round(n / Math.max(1, rays)));
      for (let i = 0; i < n; i++) {
        const z = path.z[i], w = cap(z, img.w[i]);
        const a = P(z, LIFT), t = w ? P(w, H) : a;
        pos.set([a.x, a.y, a.z, t.x, t.y, t.z], 6 * i);
        const c = colorAt(i, img.w[i]);
        col.set([c[0], c[1], c[2], c[0], c[1], c[2]], 6 * i);
        if (w && i + 1 < n && !img.brk[i] && cap(path.z[i + 1], img.w[i + 1])) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
        if (w && rays > 0 && (nodes && perLine ? (i % perLine) % nodes === 0 : i % stride === 0)) { rayPts.push(a.x, a.y, a.z, t.x, t.y, t.z); rayCol.push(c[0], c[1], c[2], c[0], c[1], c[2]); }
      }
      if (curtain && idx.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        g.setIndex(idx);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: b === 0 ? 0.3 : 0.13, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: clip }));
        m.renderOrder = 3;
        m.frustumCulled = false;
        m.layers.set(1);
        pathGroup.add(m);
      }
      if (rayPts.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(rayPts, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(rayCol, 3));
        const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: (b === 0 ? 0.75 : 0.35) * (thin ? 0.4 : 1), depthWrite: false, clippingPlanes: clip }));
        l.renderOrder = 4;
        l.frustumCulled = false;
        l.layers.set(1);
        l.userData.isRays = true;
        l.visible = raysOn;
        pathGroup.add(l);
      }

      // the lifted copy: the same samples at clock s, joined where the image is joined
      // (a tube like the paths, rebuilt at every tick of the lift clock: its buffers are reused, only the numbers change)
      const fl = curveToLine([], '--input', { lineWidth: width });
      fl.material.clippingPlanes = clip;
      fl.material.transparent = b > 0;
      fl.material.opacity = b === 0 ? 1 : 0.5;
      fl.userData.themeRefresh = () => {};                  // its colour is the lift clock's, set in setLift
      fl.renderOrder = 5;
      fl.visible = false;
      flyers.push({ line: fl, img });
      pathGroup.add(fl);
    });

    if (fastest && images[0] && inside(images[0].w[fastest.i])) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.11, 28), mat(THREE.MeshBasicMaterial, '--output', { side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(P(images[0].w[fastest.i], H + 2 * LIFT));
      ring.renderOrder = 4;
      pathGroup.add(ring);
      label('fastest', 'vol-out vol-small', ring.position, { dy: -14, group: 'path', prio: 3 });
    }
    root.add(pathGroup);
    setLift(liftS);
  }

  // The lifted copy at clock s: every sample sits on its own ray, at height s H.
  let liftS = 0;
  const cIn = new THREE.Color(), cOut = new THREE.Color();
  function setLift(s) {
    liftS = s;
    const on = s > 0.0005 && s < 0.9995;
    setDim(on);
    if (!pathData) return;
    for (const f of flyers) {
      f.line.visible = on;
      if (!on) continue;
      const z = pathData.path.z, w = f.img.w, pts = [], gap = [NaN, NaN, NaN], y = LIFT + s * (H - LIFT);
      for (let i = 0; i < z.length; i++) {
        const wi = cap(z[i], w[i]);
        pts.push(wi ? [k * (z[i].re + (wi.re - z[i].re) * s), k * (z[i].im + (wi.im - z[i].im) * s), y] : gap);
        if (f.img.brk[i]) pts.push(gap);
      }
      f.line.userData.update(pts);
      f.line.material.color.copy(cIn.copy(token('--input'))).lerp(cOut.copy(token('--output')), s);
    }
  }
  function setDim(on) {
    if (dimImage === on) return;
    dimImage = on;
    for (const l of outLines) l.material.opacity = l.userData.base * (on ? 0.3 : 1);
  }

  // ---------------------------------------------------------------- the traveller
  const trav = new THREE.Group();
  const tDot = dot('--text', 0.065);
  trav.add(tDot);
  const tVals = [0, 1].map((b) => {
    const o = { beam: beam(b === 0 ? 0.026 : 0.014, { tok: '--text', opacity: b === 0 ? 1 : 0.55 }), dot: dot('--text', b === 0 ? 0.065 : 0.05, b === 0 ? 1 : 0.6) };
    trav.add(o.beam, o.dot);
    return o;
  });
  trav.visible = false;
  root.add(trav);
  function setTraveller(z, vals) {
    if (!z) { trav.visible = false; return; }
    trav.visible = true;
    const a = P(z, LIFT);
    tDot.position.copy(a);
    tVals.forEach((o, b) => {
      const w = cap(z, vals && vals[b]);
      o.beam.visible = o.dot.visible = !!w;
      if (!w) return;
      const top = P(w, H + LIFT);
      o.beam.userData.place(a, top);
      o.dot.position.copy(top);
    });
  }

  // ---------------------------------------------------------------- the ray field: a lattice of rays over the whole window
  let field = null;
  function setField(m) {
    drop(field);
    field = null;
    if (!m || !fn) return;
    const a = token('--input'), b = token('--output'), pts = [], col = [];
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
      const z = { re: fn.R * (-1 + 2 * (i + 0.5) / m), im: fn.R * (-1 + 2 * (j + 0.5) / m) };
      let vals; try { vals = fn.values(z); } catch { vals = []; }
      for (const v of vals) {
        const w = cap(z, v);
        if (!w) continue;
        const p = P(z, LIFT), q = P(w, H);
        pts.push(p.x, p.y, p.z, q.x, q.y, q.z);
        col.push(a.r, a.g, a.b, b.r, b.g, b.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    field = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: m > 14 ? 0.3 : 0.42, depthWrite: false, clippingPlanes: clip }));
    field.renderOrder = 1;
    field.frustumCulled = false;
    field.layers.set(1);
    field.userData.m = m;
    root.add(field);
  }

  // ---------------------------------------------------------------- light along the rays (rich drawing)
  let sparks = null;
  /** count particles, each riding one ray: from the path's samples when there is a path, else from all over the window. */
  function setSparks(count, { path = null, images = null, everywhere = false } = {}) {
    if (sparks) { disposeObject(sparks); sparks = null; }
    if (!count || !fn) return;
    const from = new Float32Array(count * 3), to = new Float32Array(count * 3), seed = new Float32Array(count);
    let rnd = 12345;
    const rand = () => { rnd = (rnd * 1664525 + 1013904223) >>> 0; return rnd / 4294967296; };
    const usePath = !!(path && images && path.z.length > 1);
    for (let q = 0; q < count; q++) {
      let z = null, w = null;
      if (usePath && !(everywhere && q % 3 === 0)) {
        const img = images[q % images.length];
        const x = rand() * (path.z.length - 1), i = Math.min(path.z.length - 2, Math.floor(x)), u = img.brk[i] ? 0 : x - i;
        const a = path.z[i], b = path.z[i + 1], wa = img.w[i], wb = img.w[i + 1];
        z = { re: a.re + (b.re - a.re) * u, im: a.im + (b.im - a.im) * u };
        w = u > 0 && finiteC(wa) && finiteC(wb) ? { re: wa.re + (wb.re - wa.re) * u, im: wa.im + (wb.im - wa.im) * u } : wa;
      } else {
        z = { re: fn.R * (2 * rand() - 1), im: fn.R * (2 * rand() - 1) };
        let vals; try { vals = fn.values(z); } catch { vals = []; }
        w = vals[q % Math.max(1, vals.length)];
      }
      const wc = cap(z, w);
      const a = P(z, LIFT), b = wc ? P(wc, H) : new THREE.Vector3(9 * S, 0, 0);
      if (!wc) a.set(9 * S, 0, 0);                         // no image: parked outside the box, where the shader drops it
      from.set([a.x, a.y, a.z], 3 * q);
      to.set([b.x, b.y, b.z], 3 * q);
      seed[q] = rand();
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 3));
    g.setAttribute('aTo', new THREE.InstancedBufferAttribute(to, 3));
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      uniforms: { uTime: { value: sparkTime }, uSize: { value: 0.017 }, uS: { value: S }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uGain: { value: 1 } },
    });
    sparks = new THREE.Mesh(g, m);
    sparks.frustumCulled = false;
    sparks.renderOrder = 7;
    sparks.layers.set(1);
    paintSparks();
    root.add(sparks);
  }
  let sparkTime = 0;
  function paintSparks() {
    if (!sparks) return;
    const dark = isDark(), u = sparks.material.uniforms;
    // On a dark page the light adds up, like light; on a light page it is drawn as ink.
    sparks.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    u.uA.value.copy(token('--input'));
    u.uB.value.copy(token('--output'));
    u.uGain.value = dark ? 0.6 : 0.75;
    u.uSize.value = coarse ? 0.022 : 0.017;
    sparks.material.needsUpdate = true;
  }
  function tickSparks(dt) {
    if (!sparks) return false;
    sparkTime += dt;
    sparks.material.uniforms.uTime.value = sparkTime;
    return true;
  }

  // ---------------------------------------------------------------- function, theme, picking
  function setFunction(next) {
    fn = next;
    k = S / fn.R;
    clearPath();
    setDiscs(null);
    buildFurniture();
    syncPaint();
    if (field) setField(field.userData.m);
  }
  /** Colour both planes. floor is the opacity of the z-plane's colour: lower it when dots are drawn over it. */
  function setPaint(on, floor = 0.86) { paintOn = !!on; floorOpacity = floor; if (fn) syncPaint(); }

  function refreshTheme() {
    for (const t of themed) t.mat.color.copy(token(t.token));
    probe.traverse((o) => { if (o.userData.paint) o.userData.paint(); });
    if (field) setField(field.userData.m);
    paintSparks();
    setLift(liftS);
    if (frameData) setFrame(frameData.z, frameData.w, frameData.d, frameData.s, frameData.eps);
  }
  root.userData.themeRefresh = refreshTheme;

  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  /** The point of the z-plane under a pointer at (px, py) CSS pixels inside the view, or null. clamp keeps it in the window. */
  function pickZ(px, py, clamp = false) {
    let nx, ny;
    if (layout === 'flat') {
      nx = (px - panes.z.x) / panes.z.w * 2 - 1; ny = -((py - panes.z.y) / panes.z.h) * 2 + 1;
      if (!clamp && (Math.abs(nx) > 1 || Math.abs(ny) > 1)) return null;
    } else { nx = px / view.container.clientWidth * 2 - 1; ny = -(py / view.container.clientHeight) * 2 + 1; }
    ray.setFromCamera(new THREE.Vector2(nx, ny), view.camera);
    if (!ray.ray.intersectPlane(ground, hit)) return null;
    let x = hit.x / k, y = -hit.z / k;
    if (clamp) { x = Math.max(-fn.R, Math.min(fn.R, x)); y = Math.max(-fn.R, Math.min(fn.R, y)); } else if (Math.abs(x) > fn.R || Math.abs(y) > fn.R) return null;
    return { re: x, im: y };
  }
  /** Where a point of the z-plane (or, with h, a point above it) is on screen, in CSS pixels inside the view: { x, y, ok }. */
  const _p = new THREE.Vector3();
  function screenOf(z, h = 0) {
    const o = toScreen(_p.set(k * z.re, h, -k * z.im), {});
    return { x: o.x, y: o.y, ok: o.ok };
  }
  /** The margins of 'flat', in CSS pixels: what the controls docked on the picture cover at the top, on the right and at the bottom. */
  function setFlatInsets(top, right, bottom) { flat.top = top; flat.right = right; flat.bottom = bottom; }
  /** The window of 'flat': zoom (1 shows the whole sheet) and centre, in z units. */
  function setFlatWindow(zoom, cx, cy) {
    flat.zoom = Math.max(0.2, Math.min(1.6, zoom));
    const lim = S * 1.1;
    flat.cx = Math.max(-lim, Math.min(lim, k * cx)); flat.cy = Math.max(-lim, Math.min(lim, -k * cy));
  }

  view.add(root);
  return {
    root, setFunction, setProbe, setFrame, setPath, clearPath, setLift, setTraveller, setField, setSparks, tickSparks, setPaint, placeLabels, pickZ, screenOf, refreshTheme,
    setDiscs, setWaves, setRays, setLayout, applyLayout, setFlatWindow, setFlatInsets, marks,
    setGutter(right, top = 0, bottom = 0) { gutter = Math.max(0, right || 0); gutterTop = top; gutterBottom = bottom; },
    get layout() { return layout; }, get flat() { return { zoom: flat.zoom, cx: flat.cx / k, cy: -flat.cy / k, side: flat.side }; },
    get scale() { return k; },
    get hasSparks() { return !!sparks; },
    counts() { let geo = 0; root.traverse((o) => { if (o.geometry) geo += 1; }); return { objects: geo, labels: labels.size, themed: themed.length }; },
    dispose() {
      labelHost.remove(); labels.clear();
      view.scene.onAfterRender = prevAfter;
      view.scene.onBeforeRender = prevBefore;
      if (view.renderer && wasFlat) { view.renderer.setScissorTest(false); }
      view.camera.layers.enable(1);
    },
  };
}
