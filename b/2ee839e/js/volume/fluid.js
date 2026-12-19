// js/volume/fluid.js: the fluid floor of "Two Planes, One Volume".
//
// The z-plane of the box painted as the fluid page paints it: moving dots carried by the Pólya field conj f(z), drawn
// as short streaks that lie on the plane (the colour of the plane is the stage's own paint). The dots are stepped by
// js/field/drift.js, the same law as the dots of "The Function as a Fluid", so the Top view of Two Planes with the
// fluid on is the fluid page, and tilting it shows the same picture as the floor of the sandwich.
//
//   const fluid = createFluid(stage, { coarse });
//   fluid.setFunction(fn)       a function of js/volume/maths.js (its principal value drives the field)
//   fluid.setOn(on)             show or hide the dots (hidden dots cost nothing)
//   fluid.tick(dt) -> bool      move the dots one frame; true when the picture changed
//   fluid.still()               reduced motion: no movement, every dot drawn as the streak it would trace
//   fluid.velocity(z)           where a dot at z is carried, in units of z a second (the pulse rides the same flow)
//   fluid.refreshTheme()  fluid.dispose()  fluid.on  fluid.count
import { THREE, disposeObject } from '../core/three-view.js';
import { createDrift } from '../field/drift.js';
import { fieldValue, typicalSpeed } from '../gpu/view.js';
import { isDark } from './stage.js';

const TRAIL = 18;                 // places a dot remembers: its streak has TRAIL - 1 pieces
const Y = 0.014;                  // the streaks lie this far above the z-plane

export function createFluid(stage, { coarse = false } = {}) {
  const count = coarse ? 500 : 1100;
  const drift = createDrift(count);
  const hist = new Float32Array(count * TRAIL * 2);       // the last places of every dot, in units of z (a ring)
  const speed = new Float32Array(count);
  const segs = count * (TRAIL - 1);
  const pos = new Float32Array(segs * 6), col = new Float32Array(segs * 8);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  lines.frustumCulled = false;
  lines.renderOrder = -2;          // above the painted plane, below every line of the picture
  lines.visible = false;
  stage.root.add(lines);

  let fn = null, win = { cx: 0, cy: 0, hx: 1, hy: 1 }, typical = 1, head = 0, on = false, fresh = true;
  const compiled = { f: (z) => { const w = fn.values(z)[0]; return w || { re: NaN, im: NaN }; } };
  const fieldAt = (z) => fieldValue(compiled, 'polya', z);
  const put = (i, slot, x, y) => { const o = (i * TRAIL + slot) * 2; hist[o] = x; hist[o + 1] = y; };
  const moved = (x0, y0, x1, y1, s, vx, vy, i) => { put(i, head, x1, y1); speed[i] = s; };
  const seeded = (i, x, y) => { for (let q = 0; q < TRAIL; q++) put(i, q, x, y); speed[i] = 0; };

  function prepare() {
    // the dots stay a little inside the window, so no streak leaves the sheet
    win = { cx: 0, cy: 0, hx: fn.R / 1.07, hy: fn.R / 1.07 };
    try { typical = typicalSpeed(compiled, 'polya', win); } catch { typical = 1; }
  }
  function restart() {
    if (!fn) return;
    drift.reset(win);
    head = 0;
    // every dot starts as a point: one step with no time tells us where each one is
    drift.step(0, win, fieldAt, typical, (x0, y0, x1, y1, s, vx, vy, i) => seeded(i, x0, y0), seeded);
    fresh = true;
  }
  function advance(dt) {
    head = (head + 1) % TRAIL;
    // a dot that is not moved this frame keeps its place in the new slot
    drift.step(dt, win, fieldAt, typical, moved, seeded);
  }
  function build() {
    const k = stage.scale, dark = isDark();
    const slow = dark ? [0.45, 0.66, 1.0] : [0.05, 0.2, 0.45], fast = dark ? [1.0, 0.97, 0.9] : [0.04, 0.05, 0.12];
    let p = 0, c = 0;
    for (let i = 0; i < count; i++) {
      const s = Math.min(1, speed[i] * 1.25), r = slow[0] + (fast[0] - slow[0]) * s, g = slow[1] + (fast[1] - slow[1]) * s, b = slow[2] + (fast[2] - slow[2]) * s;
      const base = 0.5 + 0.5 * Math.sqrt(s);
      for (let j = 0; j < TRAIL - 1; j++) {
        const a = (i * TRAIL + (head - j + 2 * TRAIL) % TRAIL) * 2, bb = (i * TRAIL + (head - j - 1 + 2 * TRAIL) % TRAIL) * 2;
        pos[p++] = k * hist[a]; pos[p++] = Y; pos[p++] = -k * hist[a + 1];
        pos[p++] = k * hist[bb]; pos[p++] = Y; pos[p++] = -k * hist[bb + 1];
        const a0 = base * (1 - j / (TRAIL - 1)), a1 = base * (1 - (j + 1) / (TRAIL - 1));
        col[c++] = r; col[c++] = g; col[c++] = b; col[c++] = a0;
        col[c++] = r; col[c++] = g; col[c++] = b; col[c++] = a1;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }

  return {
    get on() { return on; },
    count,
    setFunction(next) { fn = next; prepare(); if (on) { restart(); build(); } },
    setOn(v) {
      on = !!v && !!fn;
      lines.visible = on;
      if (on) { restart(); build(); }
    },
    tick(dt) {
      if (!on || !fn || !(dt > 0)) return false;
      fresh = false;
      advance(Math.min(0.05, dt));
      build();
      return true;
    },
    still() {
      if (!on || !fn) return;
      if (!fresh) restart();
      for (let q = 0; q < TRAIL - 1; q++) advance(0.06);
      build();
      fresh = false;
    },
    velocity(z) {
      if (!fn) return null;
      let v = null;
      try { v = fieldAt(z); } catch { return null; }
      const sp = v ? Math.hypot(v.re, v.im) : NaN;
      if (!Number.isFinite(sp)) return null;
      if (sp === 0) return { re: 0, im: 0 };
      const q = Math.sqrt(sp / (sp + typical)) * fn.R * 0.3 / sp;
      return { re: v.re * q, im: v.im * q };
    },
    refreshTheme() { if (on) build(); },
    dispose() { stage.root.remove(lines); disposeObject(lines); },
  };
}
