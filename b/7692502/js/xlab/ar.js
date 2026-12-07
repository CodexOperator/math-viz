// js/xlab/ar.js — experiment "Star map walk". Contract: see js/stations/xlab.js (mount(host, ctx) -> destroy()).
//
// The Algebra Map and the mind map as constellations around the reader. Each colour family is a constellation on a
// low ring (with a faint wheel on the ground under it); each level of the mind map is one on a higher ring. Forms and ideas are stars, operations are the lines.
// Layout: js/xlab/ar-sky.js. Sensor maths and the step detector: js/xlab/ar-sense.js.
//
// Three ways to look, best first. Nothing starts until the reader presses a button:
//   a. AR session    WebXR 'immersive-ar' (dom-overlay for the card). The sky is shrunk to a 2.4 m wheel to walk in.
//   b. Magic window  deviceorientation turns the three.js camera; the rear camera (getUserMedia, optional) is the
//                    background; a step (devicemotion peak) or the Walk button moves the reader along the gaze.
//   c. Plain         drag to look, wheel or pinch to move, arrow keys.
// Drawing: one draw call for the stars (points), one for the lines (screen-space quads with the thread's dash),
// pixel ratio capped at 2, frames drawn only when something changed, loop stopped while hidden or off screen.
// Reduced motion: there is no auto-rotation anywhere; turning to a found star and walking jump instead of easing.
// destroy() stops the loop, the camera tracks, the sensors and any AR session, and loses the WebGL context.
//
// PLATFORM FACTS (looked up 2026-12-06; they change, so check again before relying on them)
//   WebXR immersive-ar
//     - Chrome on Android (ARCore): supported. Needs https and a user gesture. (MDN XRSystem.requestSession,
//       https://developer.mozilla.org/en-US/docs/Web/API/XRSystem/requestSession, read 2026-12-06.)
//     - Safari on iPhone and iPad: NOT supported. A WebKit engineer on 2026-03-11: "WebXR isn't supported on iOS
//       devices" (https://bugs.webkit.org/show_bug.cgi?id=309550, still open). Apple's forums say the same for
//       immersive-ar on iOS and visionOS (https://developer.apple.com/forums/thread/743655). The tracking bug is
//       https://webkit.org/b/208988. So an iPhone always gets the magic window here.
//     - This path could not be run in a headless browser. It is written to the spec and is UNTESTED on hardware.
//   DeviceOrientationEvent.requestPermission() / DeviceMotionEvent.requestPermission()
//     - iOS Safari 13+ (caniuse lists 14.5 to 26.x): must be called from a tap, on https; resolves 'granted' or
//       'denied'. Other browsers do not have the method and just send events.
//       (https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static,
//        https://caniuse.com/mdn-api_deviceorientationevent_requestpermission_static, read 2026-12-06.)
//     - Known iOS 26 bug: inside an iframe the prompt shows but no events arrive
//       (https://bugs.webkit.org/show_bug.cgi?id=301294). This site is a top-level page, so it is not hit.
//   getUserMedia rear camera
//     - { video: { facingMode: { ideal: 'environment' } }, audio: false }. 'ideal' and not 'exact', so a laptop with
//       only a front camera still works. Needs https (localhost counts) and a <video playsinline muted> on iOS.
//       (https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/facingMode)
import * as THREE from '../../vendor/three/three.module.min.js';   // r160, the site's own copy; core only, no addons used
import { h, addStyle, rich } from '../core/rich.js';
import { tex } from '../core/katex.js';
import { getTheme, onThemeChange, prefersReducedMotion } from '../core/theme.js';
import { NODES, EDGES, THREADS } from '../data/algebra/index.js';
import { ALGEBRA_FAMILIES } from '../data/morph-links.js';
import { CONCEPTS, LEVELS, inFocus } from '../data/index.js';
import { buildSky, aimAt } from './ar-sky.js';
import { orientationQuat, yawOf, createStepDetector } from './ar-sense.js';

const CSS = `
.xa-root{display:grid;gap:.6rem;min-width:0}
.xa-root p{margin:0}
.xa-intro{font-size:.95rem}
.xa-caps{font-size:.9rem;color:var(--text-muted)}
.xa-caps b{color:var(--text);font-weight:600}
.xa-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}
.xa-row .btn,.xa-row select{min-height:var(--tap)}
.xa-row select{max-width:100%;min-width:0;padding:0 .5rem;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:inherit}
.xa-find{display:flex;align-items:center;gap:.4rem;min-width:0;font-size:.9rem;color:var(--text-muted)}
.xa-stage{position:relative;height:min(64svh,38rem);min-height:18rem;border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;background:radial-gradient(120% 90% at 50% 100%,#f3efe4 0%,#e4e2dc 60%,#d5d8de 100%)}
.xa-stage.is-dark{background:radial-gradient(120% 90% at 50% 100%,#1b2740 0%,#0d1322 60%,#070a13 100%)}
.xa-stage.is-xr{background:transparent;border:0;border-radius:0}
.xa-stage:active{cursor:grabbing}
.xa-stage:focus-visible{outline:3px solid var(--focus,var(--accent));outline-offset:2px}
.xa-stage video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.62) saturate(.85)}
.xa-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.xa-labels{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.xa-label{position:absolute;left:0;top:0;padding:.1rem .45rem;border-radius:999px;font:600 .74rem/1.3 var(--font);white-space:nowrap;color:var(--c);background:color-mix(in srgb,var(--bg) 72%,transparent);will-change:transform}
.xa-stage.is-dark .xa-label{background:rgba(7,10,19,.62)}
.xa-ring{position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border:2px solid var(--text);border-radius:50%;pointer-events:none}
.xa-stage.is-dark .xa-ring{border-color:#fff}
.xa-reticle{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border:1.5px solid rgba(255,255,255,.75);border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.45);pointer-events:none}
.xa-reticle.is-near{border-width:3px}
.xa-hud{position:absolute;left:.5rem;top:.5rem;padding:.15rem .5rem;border-radius:999px;font:500 .76rem/1.4 var(--font);color:#fff;background:rgba(7,10,19,.6);pointer-events:none}
.xa-exit{position:absolute;right:.5rem;top:.5rem}
.xa-card{position:absolute;left:.5rem;right:.5rem;bottom:.5rem;max-width:26rem;margin:0 auto;padding:.6rem .7rem .7rem;border:1px solid var(--border);border-left:4px solid var(--c,var(--accent));border-radius:var(--radius);background:var(--surface);color:var(--text);box-shadow:0 6px 24px rgba(0,0,0,.28);cursor:auto;user-select:text;-webkit-user-select:text;display:grid;gap:.3rem}
.xa-card-top{display:flex;align-items:flex-start;gap:.5rem}
.xa-card-top>div{flex:1;min-width:0}
.xa-card-group{font-size:.76rem;color:var(--text-muted)}
.xa-card-name{font:600 1rem/1.25 var(--font)}
.xa-card-tex{overflow-x:auto;overflow-y:hidden;padding:.15rem 0;font-size:1.05rem}
.xa-card-text{font-size:.88rem;color:var(--text-muted);max-height:4.2em;overflow:auto}
.xa-close{flex:none;min-width:var(--tap);min-height:var(--tap);margin:-.35rem -.4rem 0 0;border:0;border-radius:50%;background:transparent;color:var(--text);font:400 1.4rem/1 var(--font);cursor:pointer}
.xa-close:hover{background:var(--surface-2)}
.xa-status{font-size:.9rem;color:var(--text-muted);min-height:1.3em}
[hidden].xa-row,.xa-stage[hidden],.xa-card[hidden],.xa-ring[hidden],.xa-reticle[hidden],.xa-exit[hidden],.xa-hud[hidden]{display:none}
`;

const XR_SCALE = 0.2;            // in an AR session the 12 m sky becomes a 2.4 m wheel you can walk through
const WALK_SPEED = 2.6;          // metres a second while the Walk button is held
const STEP_LENGTH = 0.7;         // metres for one detected step
const MAX_WALK = 15;             // how far from the start the reader may go
const DWELL_MS = 700;

const STAR_VERT = `
attribute vec3 aColor; attribute float aSize;
uniform float uViewH; uniform float uWorld; uniform float uMin;
varying vec3 vColor;
void main(){
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = aSize * uWorld * projectionMatrix[1][1] * uViewH * 0.5 / max(0.05, -mv.z);
  gl_PointSize = clamp(px, uMin, uMin * 14.0) / 0.55;
}`;
const STAR_FRAG = `
uniform float uGlow; varying vec3 vColor;
void main(){
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float core = smoothstep(0.6, 0.48, r);
  float halo = (1.0 - smoothstep(0.35, 1.0, r)) * 0.4 * uGlow;
  float a = max(core, halo);
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vColor, vec3(1.0), core * uGlow * 0.3), a);
}`;
// A line is a thin quad built in screen space, so it has a real width on every screen. Both ends are clipped to the
// near plane first, so a line that passes behind the reader still draws correctly.
const LINE_VERT = `
attribute vec3 aOther; attribute float aSide; attribute float aEdge; attribute float aDist; attribute float aLen;
attribute vec4 aDash; attribute vec3 aColor; attribute float aAlpha;
uniform vec2 uRes; uniform float uHalf;
varying vec3 vColor; varying float vAlpha; varying float vEdge; varying float vDist; varying vec4 vDash;
void main(){
  vColor = aColor; vAlpha = aAlpha; vEdge = aEdge; vDash = aDash;
  vec4 a = modelViewMatrix * vec4(position, 1.0);
  vec4 b = modelViewMatrix * vec4(aOther, 1.0);
  float near = 0.06; float t = 0.0;
  if (a.z > -near && b.z > -near) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vDist = 0.0; return; }
  if (a.z > -near) { t = (-near - a.z) / (b.z - a.z); a = mix(a, b, t); }
  else if (b.z > -near) { float s = (-near - b.z) / (a.z - b.z); b = mix(b, a, s); }
  vDist = mix(aDist, aLen - aDist, t);
  vec4 pa = projectionMatrix * a; vec4 pb = projectionMatrix * b;
  vec2 d = (pb.xy / pb.w - pa.xy / pa.w) * uRes;
  d = length(d) > 1e-4 ? normalize(d) : vec2(1.0, 0.0);
  pa.xy += vec2(-d.y, d.x) * aSide * uHalf * 2.0 / uRes * pa.w;
  gl_Position = pa;
}`;
const LINE_FRAG = `
uniform float uHalf;
varying vec3 vColor; varying float vAlpha; varying float vEdge; varying float vDist; varying vec4 vDash;
void main(){
  float total = vDash.x + vDash.y + vDash.z + vDash.w;
  if (total > 0.0) {
    float m = mod(vDist, total);
    bool on = m < vDash.x || (vDash.z > 0.0 && m > vDash.x + vDash.y && m < vDash.x + vDash.y + vDash.z);
    if (!on) discard;
  }
  float a = vAlpha * clamp((1.0 - abs(vEdge)) * uHalf, 0.0, 1.0);
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
}`;

const hexRgb = (hex) => {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function mount(host, ctx = {}) {
  const off = addStyle('xlab-ar', CSS);
  const focus = ctx.focus || 'all';
  const hrefOf = (route) => (typeof ctx.href === 'function' ? ctx.href(route) : `#${focus}/${route}`);
  const mine = CONCEPTS.filter((c) => inFocus(c, focus));
  const sky = buildSky({ nodes: NODES, edges: EDGES, threads: THREADS, families: ALGEBRA_FAMILIES, concepts: mine.length ? mine : CONCEPTS, levels: LEVELS });

  // Every line of the one line draw call: the sky's own lines first, then a faint wheel on the ground (a ring, a
  // small "you are here" ring and one spoke toward each family), which tells the reader which way is down.
  const segs = sky.lines.map((L) => ({ A: sky.stars[L.a].pos, B: sky.stars[L.b].pos, dash: L.dash, ga: sky.stars[L.a].group, gb: sky.stars[L.b].group,
    alpha: L.inner ? 0.8 : sky.stars[L.a].kind === 'algebra' ? 0.16 : 0.07 }));
  const skySegs = segs.length;
  const FLOOR = -1.6;
  const ringPt = (r, a) => [Math.sin(a) * r, FLOOR, -Math.cos(a) * r];
  for (const [r, n, alpha] of [[sky.R, 96, 0.32], [1.2, 24, 0.5]]) {
    for (let k = 0; k < n; k++) segs.push({ A: ringPt(r, (2 * Math.PI * k) / n), B: ringPt(r, (2 * Math.PI * (k + 1)) / n), dash: [0, 0, 0, 0], ga: -1, gb: -1, alpha });
  }
  for (const g of sky.groups) {
    if (g.kind !== 'algebra') continue;
    const a = Math.atan2(g.pos[0], -g.pos[2]);
    segs.push({ A: ringPt(1.2, a), B: ringPt(sky.R, a), dash: [0, 0, 0, 0], ga: g.i, gb: g.i, alpha: 0.38 });
  }

  const win = window;
  const nav = navigator;
  const secure = win.isSecureContext !== false;
  const touch = (nav.maxTouchPoints || 0) > 0;
  const hasOrient = secure && typeof win.DeviceOrientationEvent !== 'undefined' && touch;
  const needsAsk = hasOrient && typeof win.DeviceOrientationEvent.requestPermission === 'function';
  const hasCamera = secure && !!(nav.mediaDevices && nav.mediaDevices.getUserMedia);
  let xrOk = null;            // null while we ask the browser
  let motionSeen = null;      // true once a real reading arrived, false when none came

  // ------------------------------------------------------------------------------------------------ the page
  const caps = h('p', { class: 'xa-caps' });
  const status = h('p', { class: 'xa-status', role: 'status', 'aria-live': 'polite' });
  const bXr = h('button', { type: 'button', class: 'btn btn-primary', hidden: true }, 'Start in AR');
  const bMotion = h('button', { type: 'button', class: 'btn btn-primary', hidden: !hasOrient }, 'Start with the phone’s motion');
  const bPlain = h('button', { type: 'button', class: `btn${hasOrient ? '' : ' btn-primary'}` }, hasOrient ? 'Start with drag only' : 'Start the star map');
  const startRow = h('div', { class: 'xa-row' }, bXr, bMotion, bPlain);

  const video = h('video', { playsinline: true, muted: true, autoplay: true, hidden: true, 'aria-hidden': 'true' });
  video.muted = true;
  let canvas = h('canvas', { 'aria-hidden': 'true' });
  const labels = h('div', { class: 'xa-labels', 'aria-hidden': 'true' });
  const ring = h('div', { class: 'xa-ring', hidden: true });
  const reticle = h('div', { class: 'xa-reticle', hidden: true });
  const hud = h('div', { class: 'xa-hud', hidden: true });
  const bExit = h('button', { type: 'button', class: 'btn xa-exit', hidden: true }, 'Leave AR');
  const cardGroup = h('div', { class: 'xa-card-group' });
  const cardName = h('div', { class: 'xa-card-name' });
  const cardTex = h('div', { class: 'xa-card-tex' });
  const cardText = h('div', { class: 'xa-card-text' });
  const cardLink = h('a', { class: 'btn' }, '');
  const bClose = h('button', { type: 'button', class: 'xa-close', 'aria-label': 'Close the card' }, '×');
  const card = h('div', { class: 'xa-card', hidden: true },
    h('div', { class: 'xa-card-top' }, h('div', null, cardGroup, cardName), bClose), cardTex, cardText, h('div', null, cardLink));
  const stage = h('div', { class: 'xa-stage', hidden: true, tabindex: '0', role: 'application',
    'aria-label': 'The star map. Arrow keys look around. Plus and minus move. Enter opens the star in the middle.' },
  video, canvas, labels, ring, reticle, hud, bExit, card);

  const bMotionT = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', hidden: !hasOrient }, 'Motion');
  const bCam = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', hidden: !hasCamera }, 'Camera');
  const bWalk = h('button', { type: 'button', class: 'btn', title: 'Hold to walk forward' }, 'Walk');
  const bHome = h('button', { type: 'button', class: 'btn' }, 'Back to the start');
  const bStop = h('button', { type: 'button', class: 'btn' }, 'Stop');
  const find = h('select', { 'aria-label': 'Find a star' }, h('option', { value: '' }, 'Find a star…'));
  for (const g of sky.groups) {
    const og = h('optgroup', { label: g.name });
    for (const s of sky.stars) if (s.group === g.i) og.append(h('option', { value: String(s.i) }, s.name));
    find.append(og);
  }
  const runRow = h('div', { class: 'xa-row', hidden: true }, bWalk, bHome, bMotionT, bCam, bStop, h('label', { class: 'xa-find' }, find));

  const root = h('div', { class: 'xa-root', 'data-running': 'false' },
    h('p', { class: 'xa-intro' }, `${sky.stars.length} stars in ${sky.groups.length} constellations. The low ring is the Algebra Map: one constellation for each colour family. The high ring is the mind map: one for each level. Look at a star for a moment, or tap it, to read its name and formula.`),
    caps, startRow, stage, runRow, status);
  host.append(root);

  const groupLabels = sky.groups.map((g) => {
    const el = h('div', { class: 'xa-label' }, g.name);
    labels.append(el);
    return el;
  });

  function say(text) { status.textContent = text; }
  function showCaps() {
    const yes = (b) => (b ? 'yes' : 'no');
    const motion = motionSeen === false ? 'no readings came' : !hasOrient ? 'no' : motionSeen ? 'yes' : needsAsk ? 'yes, after you allow them' : 'probably (we find out when you start)';
    caps.replaceChildren('This device: AR session ', h('b', null, xrOk === null ? 'checking' : yes(xrOk)), '; motion sensors ', h('b', null, motion),
      '; camera ', h('b', null, yes(hasCamera)), '; touch ', h('b', null, yes(touch)), '.',
      secure ? '' : ' The camera and the sensors need a secure (https) page.');
  }
  showCaps();

  // ------------------------------------------------------------------------------------------------ state
  const reduced = () => prefersReducedMotion();
  let dead = false;
  let gl = null;                 // { renderer, scene, camera, group, stars, lines, starGeo, lineGeo, starMat, lineMat }
  let raf = 0;
  let running = false;
  let visible = true;            // on screen (IntersectionObserver)
  let dirty = true;
  let lastT = 0;
  let yaw = 0;
  let pitch = 0.12;
  let motionOn = false;
  let yawOffset = 0;
  let devQ = null;               // the latest sensor rotation, as [x, y, z, w]
  let needOffset = false;
  let stream = null;
  let camTicket = 0;
  let xr = null;                 // the AR session
  let selected = -1;
  let dwellStar = -1;
  let dwellT0 = 0;
  let hover = null;              // the mouse position over the stage, in CSS pixels
  let aim = null;                // a turn in progress: { y0, p0, y1, p1, t0 }
  let walkHeld = false;
  let walkDownT = 0;
  let distance = 0;
  let noMotionTimer = 0;
  const stepper = createStepDetector();
  const pos = new THREE.Vector3();
  const posT = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion();
  const eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const Y = new THREE.Vector3(0, 1, 0);
  const screen = new Float32Array(sky.stars.length * 3);     // x, y in CSS pixels and a "visible" flag
  const size = { w: 1, h: 1 };
  const cleanups = [];
  const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); };

  const isDark = () => !!stream || !!xr || getTheme() === 'dark';

  // ------------------------------------------------------------------------------------------------ drawing
  function makeGL() {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 200);
    camera.rotation.order = 'YXZ';
    const group = new THREE.Group();
    scene.add(group);

    const n = sky.stars.length;
    const sp = new Float32Array(n * 3);
    const ss = new Float32Array(n);
    sky.stars.forEach((s, i) => { sp.set(s.pos, i * 3); ss[i] = 0.2 + 0.085 * Math.sqrt(s.deg); });
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(ss, 1));
    const starMat = new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uViewH: { value: 1 }, uWorld: { value: 1 }, uMin: { value: 6 }, uGlow: { value: 1 } } });
    const stars = new THREE.Points(starGeo, starMat);
    stars.frustumCulled = false;
    stars.renderOrder = 2;

    const m = segs.length;
    const lp = new Float32Array(m * 12); const lo = new Float32Array(m * 12);
    const lside = new Float32Array(m * 4); const ledge = new Float32Array(m * 4);
    const ldist = new Float32Array(m * 4); const llen = new Float32Array(m * 4);
    const ldash = new Float32Array(m * 16); const lalpha = new Float32Array(m * 4);
    const idx = new Uint16Array(m * 6);
    segs.forEach((L, i) => {
      const { A, B, alpha } = L;
      const len = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
      // vertex order: A-, A+, B-, B+ (the sign is the side of the line, seen going from A to B)
      [[A, B, -1, -1, 0], [A, B, 1, 1, 0], [B, A, 1, -1, len], [B, A, -1, 1, len]].forEach(([p, o, side, edge, dist], k) => {
        const v = i * 4 + k;
        lp.set(p, v * 3); lo.set(o, v * 3);
        lside[v] = side; ledge[v] = edge; ldist[v] = dist; llen[v] = len; lalpha[v] = alpha;
        ldash.set(L.dash, v * 4);
      });
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    });
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    lineGeo.setAttribute('aOther', new THREE.BufferAttribute(lo, 3));
    lineGeo.setAttribute('aSide', new THREE.BufferAttribute(lside, 1));
    lineGeo.setAttribute('aEdge', new THREE.BufferAttribute(ledge, 1));
    lineGeo.setAttribute('aDist', new THREE.BufferAttribute(ldist, 1));
    lineGeo.setAttribute('aLen', new THREE.BufferAttribute(llen, 1));
    lineGeo.setAttribute('aDash', new THREE.BufferAttribute(ldash, 4));
    lineGeo.setAttribute('aAlpha', new THREE.BufferAttribute(lalpha, 1));
    lineGeo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(m * 12), 3));
    lineGeo.setIndex(new THREE.BufferAttribute(idx, 1));
    const lineMat = new THREE.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uHalf: { value: 1.6 } } });
    const lines = new THREE.Mesh(lineGeo, lineMat);
    lines.frustumCulled = false;
    lines.renderOrder = 1;
    // The viewport belongs to the camera that is drawing: the canvas normally, one eye's view in an AR session.
    const vp = new THREE.Vector4();
    const viewOf = (r, cam) => (cam && cam.viewport && cam.viewport.z > 0 ? cam.viewport : r.getCurrentViewport(vp));
    lines.onBeforeRender = (r, _s, cam) => { const v = viewOf(r, cam); lineMat.uniforms.uRes.value.set(v.z, v.w); };
    stars.onBeforeRender = (r, _s, cam) => { starMat.uniforms.uViewH.value = viewOf(r, cam).w; };
    group.add(lines, stars);
    return { renderer, scene, camera, group, stars, lines, starGeo, lineGeo, starMat, lineMat };
  }

  function paint() {
    if (!gl) return;
    const dark = isDark();
    stage.classList.toggle('is-dark', dark);
    const cols = sky.groups.map((g) => hexRgb(dark ? g.dark : g.light));
    const sc = gl.starGeo.attributes.aColor;
    sky.stars.forEach((s, i) => sc.array.set(cols[s.group], i * 3));
    sc.needsUpdate = true;
    const lc = gl.lineGeo.attributes.aColor;
    const plain = dark ? [0.62, 0.68, 0.8] : [0.36, 0.4, 0.48];
    segs.forEach((L, i) => {
      const ca = L.ga < 0 ? plain : cols[L.ga]; const cb = L.gb < 0 ? plain : cols[L.gb];
      lc.array.set(ca, i * 12); lc.array.set(ca, i * 12 + 3); lc.array.set(cb, i * 12 + 6); lc.array.set(cb, i * 12 + 9);
    });
    lc.needsUpdate = true;
    gl.starMat.uniforms.uGlow.value = dark ? 1 : 0;
    sky.groups.forEach((g, i) => groupLabels[i].style.setProperty('--c', dark ? g.dark : g.light));
    if (selected >= 0) card.style.setProperty('--c', dark ? sky.groups[sky.stars[selected].group].dark : sky.groups[sky.stars[selected].group].light);
    markDirty();
  }

  function resize() {
    if (!gl || xr) return;
    const r = stage.getBoundingClientRect();
    size.w = Math.max(1, Math.round(r.width));
    size.h = Math.max(1, Math.round(r.height));
    const ratio = Math.min(win.devicePixelRatio || 1, 2);
    gl.renderer.setPixelRatio(ratio);
    gl.renderer.setSize(size.w, size.h, false);
    gl.camera.aspect = size.w / size.h;
    gl.camera.fov = size.w < size.h ? 68 : 56;
    gl.camera.updateProjectionMatrix();
    gl.starMat.uniforms.uMin.value = 5 * ratio;
    gl.lineMat.uniforms.uHalf.value = 0.7 * ratio + 0.9;
    markDirty();
  }

  function poseCamera() {
    const cam = gl.camera;
    if (motionOn && devQ) {
      qa.set(devQ[0], devQ[1], devQ[2], devQ[3]);
      if (needOffset) { yawOffset = yaw - yawOf(devQ); needOffset = false; }
      qb.setFromAxisAngle(Y, -yawOffset);
      cam.quaternion.copy(qb).multiply(qa);
    } else {
      eul.set(pitch, -yaw, 0, 'YXZ');
      cam.quaternion.setFromEuler(eul);
    }
    cam.position.copy(pos);
  }

  function project() {
    const cam = gl.camera;
    const overlayW = xr ? stage.clientWidth || win.innerWidth : size.w;
    const overlayH = xr ? stage.clientHeight || win.innerHeight : size.h;
    gl.group.updateMatrixWorld();
    for (let i = 0; i < sky.stars.length; i++) {
      const p = sky.stars[i].pos;
      tmp.set(p[0], p[1], p[2]).applyMatrix4(gl.group.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      const front = tmp.z < -0.06;
      tmp.applyMatrix4(cam.projectionMatrix);
      screen[i * 3] = (tmp.x * 0.5 + 0.5) * overlayW;
      screen[i * 3 + 1] = (0.5 - tmp.y * 0.5) * overlayH;
      screen[i * 3 + 2] = front && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05 ? 1 : 0;
    }
    sky.groups.forEach((g, i) => {
      tmp.set(g.pos[0], g.pos[1], g.pos[2]).applyMatrix4(gl.group.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      const front = tmp.z < -0.3;
      tmp.applyMatrix4(cam.projectionMatrix);
      const el = groupLabels[i];
      if (!front || Math.abs(tmp.x) > 1.3 || Math.abs(tmp.y) > 1.3) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
      if (el.style.display === 'none') el.style.display = '';
      el.style.transform = `translate(${((tmp.x * 0.5 + 0.5) * overlayW).toFixed(1)}px,${((0.5 - tmp.y * 0.5) * overlayH + 16).toFixed(1)}px) translate(-50%,0)`;
    });
    if (selected >= 0 && screen[selected * 3 + 2]) {
      ring.hidden = false;
      ring.style.transform = `translate(${screen[selected * 3].toFixed(1)}px,${screen[selected * 3 + 1].toFixed(1)}px)`;
    } else ring.hidden = true;
  }

  function nearest(x, y, maxPx) {
    let best = -1;
    let bestD = maxPx * maxPx;
    for (let i = 0; i < sky.stars.length; i++) {
      if (!screen[i * 3 + 2]) continue;
      const dx = screen[i * 3] - x; const dy = screen[i * 3 + 1] - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function dwell(now) {
    const centre = motionOn || xr;
    const w = xr ? stage.clientWidth || win.innerWidth : size.w;
    const hgt = xr ? stage.clientHeight || win.innerHeight : size.h;
    const g = centre ? { x: w / 2, y: hgt / 2 } : hover;
    const cand = g ? nearest(g.x, g.y, centre ? 30 : 22) : -1;
    if (cand !== dwellStar) { dwellStar = cand; dwellT0 = now; }
    reticle.classList.toggle('is-near', centre && cand >= 0);
    if (cand >= 0 && cand !== selected && now - dwellT0 >= DWELL_MS) select(cand, false);
  }

  function drawFrame(now) {
    if (!gl) return;
    if (!xr) poseCamera();
    gl.renderer.render(gl.scene, gl.camera);
    project();
    dwell(now);
    dirty = false;
  }

  // The clock runs only while something moves or waits: a walk, a turn, a drawing that is due, or a star under the
  // gaze that has not opened yet. kick() starts it again; with nothing to do the star map asks for no frames.
  function kick() {
    if (!running || raf || xr) return;
    lastT = win.performance.now();
    raf = win.requestAnimationFrame(tick);
  }
  function markDirty() { dirty = true; kick(); }
  function tick(now) {
    raf = 0;
    if (!running || !gl || xr) return;
    const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    if (walkHeld) { walk(WALK_SPEED * dt); }
    if (aim) {
      const u = reduced() ? 1 : clamp((now - aim.t0) / 450, 0, 1);
      const e = u * u * (3 - 2 * u);
      yaw = aim.y0 + (aim.y1 - aim.y0) * e;
      pitch = aim.p0 + (aim.p1 - aim.p0) * e;
      if (u >= 1) aim = null;
      dirty = true;
    }
    if (pos.distanceToSquared(posT) > 1e-6) {
      if (reduced()) pos.copy(posT); else pos.lerp(posT, 1 - Math.exp(-dt / 0.12));
      dirty = true;
    }
    if (dirty) drawFrame(now); else dwell(now);
    const gazing = dwellStar >= 0 && dwellStar !== selected;
    if (!raf && (dirty || walkHeld || aim || gazing || pos.distanceToSquared(posT) > 1e-6)) raf = win.requestAnimationFrame(tick);
  }
  function loop() {
    const want = !!gl && !xr && !document.hidden && visible && !dead;
    root.setAttribute('data-running', String(want));
    if (want && !running) { running = true; markDirty(); }
    if (!want && running) { running = false; if (raf) win.cancelAnimationFrame(raf); raf = 0; walkHeld = false; }
  }

  function walk(metres) {
    if (!gl || xr) return;
    gl.camera.getWorldDirection(fwd);
    posT.addScaledVector(fwd, metres);
    if (posT.length() > MAX_WALK) posT.setLength(MAX_WALK);
    distance = posT.length();
    showHud();
    markDirty();
  }
  function showHud() {
    const parts = [];
    if (motionOn) parts.push(`Steps ${stepper.steps}`);
    if (distance > 0.05) parts.push(`${distance.toFixed(1)} m from the start`);
    hud.textContent = parts.join(' · ');
    hud.hidden = !parts.length;
  }

  // ------------------------------------------------------------------------------------------------ the card
  function select(i, turn) {
    const s = sky.stars[i];
    if (!s) return;
    selected = i;
    const g = sky.groups[s.group];
    card.style.setProperty('--c', isDark() ? g.dark : g.light);
    cardGroup.textContent = `${g.kind === 'algebra' ? 'Algebra Map' : 'Mind map'} · ${g.name}`;
    cardName.textContent = s.name;
    cardTex.replaceChildren();
    cardTex.hidden = !s.tex;
    if (s.tex) tex(cardTex, s.tex, { display: false });
    cardText.replaceChildren();
    if (s.text) { try { rich(cardText, s.text); } catch { cardText.textContent = s.text; } }
    cardText.hidden = !s.text;
    cardLink.textContent = s.kind === 'algebra' ? 'See it on the Algebra Map' : 'See it on the mind map';
    cardLink.setAttribute('href', hrefOf(s.kind === 'algebra' ? `algebra-${s.id}` : `mindmap-${s.id}`));
    card.hidden = false;
    say(`${s.name}, in ${g.name}.`);
    if (turn && gl && !motionOn && !xr) {
      const a = aimAt([posT.x, posT.y, posT.z], s.pos);     // from where the reader is heading, not from mid-walk
      let dy = a.yaw - yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));        // the short way round
      aim = { y0: yaw, p0: pitch, y1: yaw + dy, p1: clamp(a.pitch, -1.45, 1.45), t0: win.performance.now() };
    }
    markDirty();
  }
  function closeCard() { selected = -1; card.hidden = true; ring.hidden = true; markDirty(); }

  // ------------------------------------------------------------------------------------------------ sensors
  function onOrient(e) {
    if (e.alpha === null && e.beta === null && e.gamma === null) return;
    if (noMotionTimer) { win.clearTimeout(noMotionTimer); noMotionTimer = 0; }
    if (!motionSeen) { motionSeen = true; showCaps(); say('Turn the phone to look around. Walk, or hold Walk, to move.'); }
    const angle = (win.screen && win.screen.orientation && win.screen.orientation.angle) || win.orientation || 0;
    devQ = orientationQuat(e.alpha, e.beta, e.gamma, angle);
    markDirty();
  }
  function onMotion(e) {
    const a = e.accelerationIncludingGravity && e.accelerationIncludingGravity.x !== null ? e.accelerationIncludingGravity : e.acceleration;
    if (!a || a.x === null) return;
    if (stepper.push(Math.hypot(a.x || 0, a.y || 0, a.z || 0), e.timeStamp || win.performance.now())) walk(STEP_LENGTH);
  }
  async function motionStart() {
    if (motionOn || !hasOrient) return;
    try {
      if (needsAsk) {
        // Both prompts must be asked inside the tap, so ask them together.
        const asks = [win.DeviceOrientationEvent.requestPermission()];
        if (win.DeviceMotionEvent && typeof win.DeviceMotionEvent.requestPermission === 'function') asks.push(win.DeviceMotionEvent.requestPermission());
        const got = await Promise.all(asks);
        if (got[0] !== 'granted') { say('Motion was not allowed. Drag to look around instead.'); return; }
      }
    } catch { say('Motion could not be asked for here. Drag to look around instead.'); return; }
    if (dead || !gl) return;
    motionOn = true;
    needOffset = true;
    devQ = null;
    stepper.reset();
    win.addEventListener('deviceorientation', onOrient);
    win.addEventListener('devicemotion', onMotion);
    bMotionT.setAttribute('aria-pressed', 'true');
    reticle.hidden = false;
    showHud();
    if (!motionSeen) {
      say('Waiting for the motion sensors…');
      noMotionTimer = win.setTimeout(() => {
        noMotionTimer = 0;
        if (motionSeen || dead) return;
        motionSeen = false;
        showCaps();
        motionStop();
        say('No motion readings came from this device. Drag to look around instead.');
      }, 2500);
    }
  }
  function motionStop() {
    if (noMotionTimer) { win.clearTimeout(noMotionTimer); noMotionTimer = 0; }
    if (!motionOn) return;
    win.removeEventListener('deviceorientation', onOrient);
    win.removeEventListener('devicemotion', onMotion);
    if (gl && devQ) {                         // keep looking the same way when the sensors go quiet
      gl.camera.getWorldDirection(fwd);
      yaw = Math.atan2(fwd.x, -fwd.z);
      pitch = Math.asin(clamp(fwd.y, -1, 1));
    }
    motionOn = false;
    devQ = null;
    bMotionT.setAttribute('aria-pressed', 'false');
    reticle.hidden = !xr;
    showHud();
    markDirty();
  }

  // ------------------------------------------------------------------------------------------------ the camera
  async function cameraStart() {
    if (stream || !hasCamera) return;
    const mineT = ++camTicket;
    let s = null;
    try {
      s = await nav.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (err) {
      say(err && err.name === 'NotAllowedError' ? 'The camera was not allowed. The star map works without it.' : 'No camera could be opened. The star map works without it.');
      return;
    }
    if (dead || !gl || mineT !== camTicket || document.hidden) { s.getTracks().forEach((t) => t.stop()); return; }
    stream = s;
    video.srcObject = s;
    video.hidden = false;
    video.play().catch(() => { /* autoplay refused: the picture starts on the next tap */ });
    bCam.setAttribute('aria-pressed', 'true');
    say('The camera is on. Nothing is recorded and nothing leaves this device.');
    paint();
  }
  function cameraStop() {
    camTicket++;
    if (!stream) return;
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    video.hidden = true;
    bCam.setAttribute('aria-pressed', 'false');
    paint();
  }

  // ------------------------------------------------------------------------------------------------ the AR session
  function xrTick(now) {
    if (!gl || !xr) return;
    drawFrame(now);
  }
  async function xrStart() {
    if (xr || !gl || !nav.xr) return;
    let session = null;
    try {
      session = await nav.xr.requestSession('immersive-ar', { optionalFeatures: ['dom-overlay', 'local-floor'], domOverlay: { root: stage } });
    } catch { say('The AR session could not start. The star map still works on the page.'); return; }
    if (dead || !gl) { session.end().catch(() => {}); return; }
    cameraStop();
    motionStop();
    xr = session;
    loop();
    session.addEventListener('end', xrEnded);
    session.addEventListener('select', xrSelect);
    try {
      gl.renderer.xr.enabled = true;
      gl.renderer.xr.setReferenceSpaceType('local');
      await gl.renderer.xr.setSession(session);
    } catch { session.end().catch(() => {}); return; }
    // Stop, or the end of the session (the reader said no to the camera), may have come during that wait: the AR look
    // must not go on with no session behind it.
    if (dead || !gl || xr !== session) return;
    // 'local' space starts at the reader's head. The sky is put around that point, shrunk to a size a room can hold.
    gl.group.scale.setScalar(XR_SCALE);
    gl.starMat.uniforms.uWorld.value = XR_SCALE;
    gl.lineGeo.setDrawRange(0, skySegs * 6);          // the ground wheel would hang in mid-air in a real room
    gl.camera.position.set(0, 0, 0);
    stage.classList.add('is-xr');
    reticle.hidden = false;
    bExit.hidden = false;
    hud.hidden = true;
    paint();
    gl.renderer.setAnimationLoop(xrTick);
    say('AR is on. Turn and walk. Look at a star for a moment to read it.');
  }
  function xrSelect() {
    if (!xr) return;
    const w = stage.clientWidth || win.innerWidth; const hgt = stage.clientHeight || win.innerHeight;
    const i = nearest(w / 2, hgt / 2, 60);
    if (i >= 0) select(i, false);
  }
  function xrEnded() {
    if (!xr) return;
    xr.removeEventListener('end', xrEnded);
    xr.removeEventListener('select', xrSelect);
    xr = null;
    if (gl) {
      gl.renderer.setAnimationLoop(null);
      gl.renderer.xr.enabled = false;
      gl.group.scale.setScalar(1);
      gl.starMat.uniforms.uWorld.value = 1;
      gl.lineGeo.setDrawRange(0, Infinity);
    }
    stage.classList.remove('is-xr');
    reticle.hidden = !motionOn;
    bExit.hidden = true;
    if (!dead && gl) { paint(); resize(); loop(); say('AR is off.'); }
  }

  // ------------------------------------------------------------------------------------------------ start and stop
  async function start(kind) {
    if (gl || dead) return;
    try { gl = makeGL(); } catch (err) {
      gl = null;
      say('This device could not make the 3D picture, so the star map cannot run here.');
      console.warn('xlab ar', err);
      return;
    }
    startRow.hidden = true;
    stage.hidden = false;
    runRow.hidden = false;
    pos.set(0, 0, 0); posT.set(0, 0, 0); distance = 0; yaw = 0; pitch = 0.12;
    paint();
    resize();
    loop();
    try { stage.scrollIntoView({ block: 'nearest' }); } catch { /* old browser */ }
    say(touch ? 'Drag to look around. Pinch, or hold Walk, to move.' : 'Drag to look around. Hold Walk to move, or click the map and use the wheel and the arrow keys.');
    if (kind === 'motion') await motionStart();
    if (kind === 'xr') await xrStart();
  }
  function stop() {
    if (xr) { const s = xr; xrEnded(); s.end().catch(() => {}); }
    motionStop();
    cameraStop();
    aim = null;
    walkHeld = false;
    if (gl) {
      const g = gl;
      gl = null;
      loop();
      g.renderer.setAnimationLoop(null);
      g.starGeo.dispose(); g.lineGeo.dispose(); g.starMat.dispose(); g.lineMat.dispose();
      g.renderer.dispose();
      try { g.renderer.forceContextLoss(); } catch { /* already lost */ }
      // A canvas whose context was lost on purpose never gets it back, so the next Start needs a new one.
      const next = h('canvas', { 'aria-hidden': 'true' });
      canvas.removeEventListener('webglcontextlost', onLost);
      next.addEventListener('webglcontextlost', onLost);
      canvas.replaceWith(next);
      canvas = next;
    }
    closeCard();
    hud.hidden = true;
    reticle.hidden = true;
    stage.hidden = true;
    runRow.hidden = true;
    startRow.hidden = false;
    find.value = '';
  }

  // ------------------------------------------------------------------------------------------------ input
  on(bPlain, 'click', () => start('plain'));
  on(bMotion, 'click', () => start('motion'));
  on(bXr, 'click', () => start('xr'));
  on(bStop, 'click', () => { stop(); say('Stopped. The camera and the sensors are off.'); bPlain.focus(); });
  on(bExit, 'click', () => { if (xr) xr.end().catch(() => {}); });
  on(bMotionT, 'click', () => { if (motionOn) { motionStop(); say('Motion is off. Drag to look around.'); } else motionStart(); });
  on(bCam, 'click', () => { if (stream) { cameraStop(); say('The camera is off.'); } else cameraStart(); });
  on(bHome, 'click', () => { posT.set(0, 0, 0); distance = 0; showHud(); markDirty(); });
  on(bClose, 'click', closeCard);
  on(find, 'change', () => { const i = parseInt(find.value, 10); if (Number.isFinite(i)) select(i, true); });
  // Walk: hold to keep walking; a short tap or a key press is one step.
  on(bWalk, 'pointerdown', (e) => { walkHeld = true; kick(); walkDownT = win.performance.now(); try { bWalk.setPointerCapture(e.pointerId); } catch { /* fine */ } });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(bWalk, type, () => { walkHeld = false; });
  on(bWalk, 'click', (e) => { if (e.detail === 0 || win.performance.now() - walkDownT < 250) walk(1); });
  on(bWalk, 'contextmenu', (e) => e.preventDefault());

  const pointers = new Map();
  let moved = 0;
  let downT = 0;
  let pinch0 = 0;
  const local = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  on(stage, 'pointerdown', (e) => {
    if (!gl || e.target.closest('.xa-card, button, a, select')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { stage.setPointerCapture(e.pointerId); } catch { /* fine */ }
    if (pointers.size === 1) { moved = 0; downT = win.performance.now(); aim = null; }
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; }
  });
  on(stage, 'pointermove', (e) => {
    if (e.pointerType === 'mouse' && !pointers.size) { hover = local(e); kick(); return; }
    const p = pointers.get(e.pointerId);
    if (!p || !gl) return;
    const dx = e.clientX - p.x; const dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      const k = (gl.camera.fov * Math.PI / 180) / Math.max(1, size.h);      // the sky follows the finger
      if (motionOn) yawOffset -= dx * k;
      else { yaw -= dx * k; pitch = clamp(pitch + dy * k, -1.45, 1.45); }
      markDirty();
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      walk((d - pinch0) * 0.03);
      pinch0 = d;
    }
  });
  const up = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (e.type === 'pointerup' && !pointers.size && moved < 8 && win.performance.now() - downT < 600 && gl) {
      const q = local(e);
      const i = nearest(q.x, q.y, e.pointerType === 'mouse' ? 22 : 36);
      if (i >= 0) select(i, false);
    }
  };
  on(stage, 'pointerup', up);
  on(stage, 'pointercancel', up);
  on(stage, 'pointerleave', (e) => { if (e.pointerType === 'mouse') { hover = null; kick(); } });
  on(stage, 'wheel', (e) => {
    if (!gl || xr || !(e.ctrlKey || document.activeElement === stage)) return;   // do not steal the page's scroll
    e.preventDefault();
    walk(clamp(-e.deltaY, -120, 120) * 0.012);
  }, { passive: false });
  on(stage, 'keydown', (e) => {
    if (!gl || xr || e.target !== stage) return;
    const turn = 6 * Math.PI / 180;
    let used = true;
    if (e.key === 'ArrowLeft') { if (motionOn) yawOffset -= turn; else yaw -= turn; }
    else if (e.key === 'ArrowRight') { if (motionOn) yawOffset += turn; else yaw += turn; }
    else if (e.key === 'ArrowUp') pitch = clamp(pitch + turn, -1.45, 1.45);
    else if (e.key === 'ArrowDown') pitch = clamp(pitch - turn, -1.45, 1.45);
    else if (e.key === '+' || e.key === '=') walk(1);
    else if (e.key === '-' || e.key === '_') walk(-1);
    else if (e.key === 'Enter') { const i = nearest(size.w / 2, size.h / 2, 60); if (i >= 0) select(i, false); }
    else if (e.key === 'Escape' && selected >= 0) closeCard();
    else used = false;
    if (used) { e.preventDefault(); aim = null; markDirty(); }
  });
  function onLost(e) { e.preventDefault(); if (gl && !dead) { stop(); say('The 3D picture was lost. Press Start to bring it back.'); } }
  canvas.addEventListener('webglcontextlost', onLost);
  cleanups.push(() => canvas.removeEventListener('webglcontextlost', onLost));

  on(document, 'visibilitychange', () => {
    if (document.hidden && stream) { cameraStop(); say('The camera was turned off while the page was hidden.'); }
    loop();
  });
  cleanups.push(onThemeChange(() => paint()));
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => resize()); ro.observe(stage); }
  on(win, 'orientationchange', () => { needOffset = motionOn; resize(); });
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; loop(); });
    io.observe(stage);
  }

  // Ask the browser whether an AR session exists here. This asks only; it starts nothing.
  if (secure && nav.xr && typeof nav.xr.isSessionSupported === 'function') {
    nav.xr.isSessionSupported('immersive-ar').then((ok) => { xrOk = !!ok; }, () => { xrOk = false; }).then(() => {
      if (dead) return;
      bXr.hidden = !xrOk;
      if (xrOk) { bMotion.classList.remove('btn-primary'); bPlain.classList.remove('btn-primary'); }
      showCaps();
    });
  } else { xrOk = false; showCaps(); }

  return () => {
    if (dead) return;
    stop();
    dead = true;
    for (const fn of cleanups.splice(0)) { try { fn(); } catch { /* gone */ } }
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    root.remove();
    off();
  };
}
