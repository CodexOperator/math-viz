// js/xlab/haptics.js — experiment "Touch feedback". Contract: see js/stations/xlab.js (mount(host, ctx) -> destroy()).
//
// FOR OTHER STATIONS: the reusable touch-feedback functions are exported from this file.
//   import { hapticTick, hapticPulse } from '../xlab/haptics.js';
//   hapticTick()                      one tick now (hapticTick(strength01) to make it weaker or stronger)
//   hapticPulse(intensity01, rateHz)  a steady pulse train, how strong and how many a second; hapticPulse(0, 0) or
//                                     hapticStop() ends it
//   hapticCaps().line                 a plain sentence saying what this device can do
//   onHaptic(cb)                      every pulse and tick, for drawing a ring where nothing can shake
// They pick the best of three backends: navigator.vibrate, the iOS switch tick, or a ring and a soft click.
// The code, the full notes and the PLATFORM FACTS (with sources and dates) are in js/xlab/haptics-out.js. In short,
// as looked up on 2026-12-06: Android Chrome vibrates; Safari on iPhone has no vibration call, and the hidden-switch
// trick that ticked on iOS 17.4 to 26.4 is reported closed in 26.5; no web API reaches a Mac trackpad's tap motor.
// A station that only wants those functions can import './haptics-out.js' directly and skip the page below.
//
// THE EXPERIMENT. A small plane and a function. Drag a finger across it:
//   - a steady pulse whose rate follows |f'(z)| or |f(z)| (the reader picks): 1.5 a second at 0, up to 24 a second;
//   - one stronger tick when the finger crosses a level curve (where the value doubles);
//   - two strong ticks on reaching a zero or a pole of f, and one long one across a branch cut.
// The ring under the finger shows every pulse, so the page works with no motor at all. With reduced motion the ring
// does not beat: its thickness shows the strength instead.
// Nothing vibrates and nothing clicks until the reader presses "Turn feedback on". No camera, sensor or GPU is used.
// destroy() stops the pulse train, the animation frame and every listener, and removes the hidden iOS switch.
import { h, addStyle } from '../core/rich.js';
import { tex } from '../core/katex.js';
import { cssVar, onThemeChange, prefersReducedMotion } from '../core/theme.js';
import { isSoundOn, onSoundChange } from '../core/sound.js';
import * as Cx from '../core/complex.js';
import { createHaptics, hapticCaps } from './haptics-out.js';

export { hapticTick, hapticPulse, hapticStop, hapticCaps, onHaptic, createHaptics } from './haptics-out.js';

const CSS = `
.xh-root{display:grid;gap:.6rem;min-width:0;max-width:44rem}
.xh-root p{margin:0}
.xh-intro{font-size:.95rem}
.xh-caps,.xh-note{font-size:.9rem;color:var(--text-muted)}
.xh-row{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
.xh-row>span{font-size:.85rem;color:var(--text-muted);margin-right:.2rem}
.xh-row .chip,.xh-row .btn{min-height:var(--tap);min-width:var(--tap)}
.xh-plane{position:relative;width:min(100%,30rem);aspect-ratio:1;border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair;background:var(--surface)}
.xh-plane canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.xh-plane:focus-visible{outline:3px solid var(--focus,var(--accent));outline-offset:2px}
.xh-read{font:500 .9rem/1.5 var(--font-mono);min-height:3em;font-variant-numeric:tabular-nums}
.xh-read b{font-weight:700}
.xh-event{color:var(--text-muted)}
`;

const SPAN = 3.3;              // the plane shows -3.3..3.3 on both axes (so the zeros of sin at ±π are in view)
const NEAR = 0.2;              // how close counts as "at" a zero or a pole
const C = Cx.C;

// Each function: its formula, f, f', the points to mark, and whether it has a cut along the negative real axis.
const kPi = [-Math.PI, 0, Math.PI];
const FUNCS = [
  { id: 'sq', tex: 'z^2', f: (z) => Cx.mul(z, z), d: (z) => Cx.scale(z, 2), zeros: [[0, 0]], poles: [], cut: false },
  { id: 'inv', tex: '1/z', f: (z) => Cx.inv(z), d: (z) => Cx.neg(Cx.inv(Cx.mul(z, z))), zeros: [], poles: [[0, 0]], cut: false },
  { id: 'exp', tex: 'e^z', f: (z) => Cx.exp(z), d: (z) => Cx.exp(z), zeros: [], poles: [], cut: false },
  { id: 'sin', tex: '\\sin z', f: (z) => Cx.sin(z), d: (z) => Cx.cos(z), zeros: kPi.map((x) => [x, 0]), poles: [], cut: false },
  { id: 'sqrt', tex: '\\sqrt{z}', f: (z) => Cx.sqrt(z), d: (z) => Cx.inv(Cx.scale(Cx.sqrt(z), 2)), zeros: [[0, 0]], poles: [], cut: true },
  { id: 'log', tex: '\\operatorname{Log} z', f: (z) => Cx.log(z), d: (z) => Cx.inv(z), zeros: [[1, 0]], poles: [[0, 0]], cut: true },
];
const QUANT = [
  { id: 'd', tex: "|f'(z)|", label: 'the size of the derivative' },
  { id: 'f', tex: '|f(z)|', label: 'the size of the value' },
];

// The size of a pulse train for a value q >= 0: slow and soft near 0, fast and firm when large.
export function pulseFor(q) {
  if (Number.isNaN(q)) return { rate: 0, intensity: 0 };
  const u = q === Infinity ? 1 : q / (q + 1.5);
  return { rate: 1.5 + 22.5 * u, intensity: 0.25 + 0.75 * u };
}
const levelOf = (q) => (q > 0 && Number.isFinite(q) ? Math.floor(Math.log2(q)) : q > 0 ? 99 : -99);
const fmt = (x) => (Number.isFinite(x) ? (Math.abs(x) >= 1000 ? x.toExponential(1) : x.toFixed(2)) : '∞');
const fmtC = (z) => (Cx.isFiniteC(z) ? `${fmt(z.re)} ${z.im < 0 ? '−' : '+'} ${fmt(Math.abs(z.im))}i` : '∞');

export function mount(host) {
  const off = addStyle('xlab-haptics', CSS);
  const caps = hapticCaps();
  const hx = createHaptics({ output: false });
  const reduced = () => prefersReducedMotion();
  let fn = FUNCS[0];
  let quant = QUANT[0];
  let dead = false;
  let z = C(1, 0.5);
  let dragging = false;
  let kick = 0;               // 1 right after a pulse, fading to 0
  let kickStrength = 0;
  let lastFrame = 0;
  let raf = 0;
  let keyTimer = 0;
  let eventTimer = 0;
  let near = false;           // the finger is at a zero or a pole now
  const cleanups = [];
  const on = (target, type, fnc, opts) => { target.addEventListener(type, fnc, opts); cleanups.push(() => target.removeEventListener(type, fnc, opts)); };

  // ------------------------------------------------------------------------------------------------ the page
  const chip = (label, pressed) => {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(pressed) });
    tex(b, label, { display: false });
    return b;
  };
  const fnBtns = FUNCS.map((f) => chip(f.tex, f === fn));
  const qBtns = QUANT.map((q) => chip(q.tex, q === quant));
  QUANT.forEach((q, i) => qBtns[i].setAttribute('aria-label', q.label));
  const bOn = h('button', { type: 'button', class: 'btn btn-primary', 'aria-pressed': 'false' }, 'Turn feedback on');
  const bTry = h('button', { type: 'button', class: 'btn' }, 'Try one tick');
  const canvas = h('canvas', { 'aria-hidden': 'true' });
  const plane = h('div', { class: 'xh-plane', tabindex: '0', role: 'application',
    'aria-label': 'The plane. Drag across it, or move the point with the arrow keys.' }, canvas);
  const read = h('div', { class: 'xh-read' });
  const eventLine = h('span', { class: 'xh-event' });
  const soundNote = h('p', { class: 'xh-note' });
  const root = h('div', { class: 'xh-root', 'data-running': 'false' },
    h('p', { class: 'xh-intro' }, 'Drag a finger (or the mouse) across the plane. The pulse gets faster where the value is larger. You get a stronger tick when you cross a level curve, two at a zero or a pole, and a long one across a branch cut.'),
    h('p', { class: 'xh-caps' }, caps.line),
    h('div', { class: 'xh-row', role: 'group', 'aria-label': 'Function' }, h('span', null, 'Function'), fnBtns),
    h('div', { class: 'xh-row', role: 'group', 'aria-label': 'What the pulse follows' }, h('span', null, 'Pulse follows'), qBtns),
    h('div', { class: 'xh-row' }, bOn, bTry),
    plane, read, soundNote,
    h('p', { class: 'xh-note' }, 'On the plane: each thin line is a level curve, where the value doubles. A hollow dot is a zero, a cross is a pole, and the dashed line is a branch cut.'));
  host.append(root);

  function showSound() {
    if (caps.backend === 'vibrate') { soundNote.textContent = ''; soundNote.hidden = true; return; }
    soundNote.hidden = false;
    soundNote.textContent = isSoundOn() ? 'The site’s sound is on, so each pulse also makes a soft click.'
      : 'To hear a soft click with each pulse, turn sound on in the header’s Picture and sound menu.';
  }
  showSound();
  cleanups.push(onSoundChange(showSound));

  // ------------------------------------------------------------------------------------------------ the maths
  const valueAt = (p) => {
    const w = quant.id === 'd' ? fn.d(p) : fn.f(p);
    const q = Cx.abs(w);
    return Number.isNaN(q) ? Infinity : q;      // 0/0 at a pole: treat as very large
  };
  const special = (p) => {
    for (const s of fn.zeros) if (Math.hypot(p.re - s[0], p.im - s[1]) < NEAR) return 'zero';
    for (const s of fn.poles) if (Math.hypot(p.re - s[0], p.im - s[1]) < NEAR) return 'pole';
    return '';
  };
  // Did the straight move from a to b cross the cut (the negative real axis)?
  const crossedCut = (a, b) => {
    if (!fn.cut || (a.im > 0) === (b.im > 0) || a.im === b.im) return false;
    const t = a.im / (a.im - b.im);
    return a.re + (b.re - a.re) * t < 0;
  };

  function showEvent(text) {
    eventLine.textContent = text;
    if (eventTimer) clearTimeout(eventTimer);
    eventTimer = setTimeout(() => { eventTimer = 0; eventLine.textContent = ''; }, 900);
  }
  function showRead() {
    const q = valueAt(z);
    const p = pulseFor(q);
    read.replaceChildren(`z = ${fmtC(z)}    f(z) = ${fmtC(fn.f(z))}`, h('br'),
      `${quant.id === 'd' ? '|f′(z)|' : '|f(z)|'} = `, h('b', null, fmt(q)), `   ${p.rate.toFixed(0)} pulses a second   `, eventLine);
  }

  // Move the point to p. Ticks for whatever was crossed on the way; the pulse train follows the new value.
  function moveTo(p, pulse) {
    const a = z;
    z = C(Math.min(SPAN, Math.max(-SPAN, p.re)), Math.min(SPAN, Math.max(-SPAN, p.im)));
    const q = valueAt(z);
    const sp = special(z);
    if (sp && !near) {
      hx.tick(1);
      setTimeout(() => { if (!dead) hx.tick(1); }, 110);
      showEvent(sp === 'zero' ? 'a zero' : 'a pole');
    } else if (crossedCut(a, z)) {
      hx.tick(1);
      showEvent('across the branch cut');
    } else if (!sp && levelOf(valueAt(a)) !== levelOf(q)) {
      hx.tick(0.6);
      showEvent('a level curve');
    }
    near = !!sp;
    if (pulse) { const t = pulseFor(q); hx.pulse(t.intensity, t.rate); }
    showRead();
    wake();
  }

  // ------------------------------------------------------------------------------------------------ drawing
  const back = document.createElement('canvas');        // the landscape, drawn once for a function, a quantity and a theme
  const N = 220;
  back.width = N; back.height = N;
  const g = canvas.getContext('2d');
  const bg = back.getContext('2d');
  let size = 1;
  let col = null;
  const rgbOf = (name, fallback) => {
    try {
      bg.fillStyle = fallback;
      bg.fillStyle = cssVar(name) || fallback;
      const v = bg.fillStyle;
      if (v[0] === '#') { const n = parseInt(v.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
      const m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(v);
      return m ? [+m[1], +m[2], +m[3]] : [128, 128, 128];
    } catch { return [128, 128, 128]; }
  };
  const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  function drawBack() {
    col = { low: rgbOf('--surface', '#ffffff'), high: rgbOf('--input', '#2b6cb0'), ink: rgbOf('--text', '#1a2230'), muted: rgbOf('--text-muted', '#666666'), warn: rgbOf('--warn', '#845b00') };
    const img = bg.createImageData(N, N);
    const d = img.data;
    const lev = new Int16Array(N * N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const p = C(((i + 0.5) / N * 2 - 1) * SPAN, (1 - (j + 0.5) / N * 2) * SPAN);
        const q = valueAt(p);
        const L = q > 0 && Number.isFinite(q) ? Math.log2(q) : q > 0 ? 6 : -6;
        const t = Math.min(1, Math.max(0, (L + 5) / 10));           // height: -5..5 in log2
        const frac = L - Math.floor(L);
        lev[j * N + i] = Math.floor(L);
        const band = 0.1 + 0.62 * t + 0.1 * frac;                   // each band brightens toward its upper edge
        const k = (j * N + i) * 4;
        d[k] = col.low[0] + (col.high[0] - col.low[0]) * band;
        d[k + 1] = col.low[1] + (col.high[1] - col.low[1]) * band;
        d[k + 2] = col.low[2] + (col.high[2] - col.low[2]) * band;
        d[k + 3] = 255;
      }
    }
    // a thin line where the level changes: the level curves the finger can feel
    for (let j = 0; j < N - 1; j++) {
      for (let i = 0; i < N - 1; i++) {
        const k = j * N + i;
        if (lev[k] === lev[k + 1] && lev[k] === lev[k + N]) continue;
        for (let c = 0; c < 3; c++) d[k * 4 + c] += (col.ink[c] - d[k * 4 + c]) * 0.45;
      }
    }
    bg.putImageData(img, 0, 0);
  }
  const toPx = (p) => [(p.re / SPAN * 0.5 + 0.5) * size, (0.5 - p.im / SPAN * 0.5) * size];

  function draw() {
    if (!col) drawBack();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(back, 0, 0, size, size);
    // axes and whole-number marks
    g.lineWidth = 1;
    g.strokeStyle = css(col.ink, 0.55);
    g.beginPath();
    g.moveTo(0, size / 2); g.lineTo(size, size / 2); g.moveTo(size / 2, 0); g.lineTo(size / 2, size);
    for (let k = -3; k <= 3; k++) {
      if (!k) continue;
      const [x] = toPx(C(k, 0)); const [, y] = toPx(C(0, k));
      g.moveTo(x, size / 2 - 4); g.lineTo(x, size / 2 + 4); g.moveTo(size / 2 - 4, y); g.lineTo(size / 2 + 4, y);
    }
    g.stroke();
    g.fillStyle = css(col.ink, 0.8);
    g.font = '12px system-ui, sans-serif';
    g.fillText('1', toPx(C(1, 0))[0] - 3, size / 2 + 17);
    g.fillText('i', size / 2 + 8, toPx(C(0, 1))[1] + 4);
    if (fn.cut) {
      g.strokeStyle = css(col.warn, 1); g.lineWidth = 3; g.setLineDash([7, 5]);
      g.beginPath(); g.moveTo(0, size / 2); g.lineTo(size / 2, size / 2); g.stroke(); g.setLineDash([]);
    }
    g.lineWidth = 2; g.strokeStyle = css(col.ink, 1); g.fillStyle = css(col.low, 1);
    for (const s of fn.zeros) { const [x, y] = toPx(C(s[0], s[1])); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.stroke(); }
    for (const s of fn.poles) { const [x, y] = toPx(C(s[0], s[1])); g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); }
    // the finger's ring: it beats with each pulse (or, with reduced motion, only gets thicker with the strength)
    const [x, y] = toPx(z);
    const still = reduced();
    const r = still ? 15 : 13 + 9 * kick;
    g.beginPath(); g.arc(x, y, r, 0, 7);
    g.lineWidth = still ? 2 + 5 * (hx.running ? pulseFor(valueAt(z)).intensity : 0) : 2.5 + 3.5 * kick * kickStrength;
    g.strokeStyle = css(col.low, 0.95); g.stroke();
    g.lineWidth = Math.max(1.5, g.lineWidth - 1.5);
    g.strokeStyle = css(col.ink, 1); g.stroke();
    g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fillStyle = css(col.ink, 1); g.fill();
  }
  function frame(t) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(100, t - lastFrame);
    lastFrame = t;
    if (kick > 0) kick = Math.max(0, kick - dt / 130);
    draw();
    const alive = (kick > 0 && !reduced()) || dragging;
    root.setAttribute('data-running', String(alive));
    if (alive) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (raf || dead || document.hidden) return;
    lastFrame = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function resize() {
    const r = plane.getBoundingClientRect();
    size = Math.max(1, Math.round(r.width));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    wake();
  }
  cleanups.push(hx.on((e) => { kick = 1; kickStrength = e.kind === 'tick' ? 1 : e.strength; wake(); }));

  // ------------------------------------------------------------------------------------------------ input
  const fromEvent = (e) => {
    const r = plane.getBoundingClientRect();
    return C(((e.clientX - r.left) / r.width * 2 - 1) * SPAN, (1 - (e.clientY - r.top) / r.height * 2) * SPAN);
  };
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    hx.stop();
    wake();
  }
  on(plane, 'pointerdown', (e) => {
    if (e.button > 0) return;
    dragging = true;
    try { plane.setPointerCapture(e.pointerId); } catch { /* fine */ }
    z = fromEvent(e);            // a jump, not a path: no crossing ticks for it
    near = false;
    moveTo(z, true);
    e.preventDefault();
    plane.focus({ preventScroll: true });
  });
  on(plane, 'pointermove', (e) => { if (dragging) moveTo(fromEvent(e), true); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(plane, type, endDrag);
  on(plane, 'contextmenu', (e) => e.preventDefault());
  on(plane, 'keydown', (e) => {
    const step = e.shiftKey ? 0.02 : 0.1;
    const dz = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!dz) return;
    e.preventDefault();
    moveTo(C(z.re + dz[0], z.im + dz[1]), true);
    if (keyTimer) clearTimeout(keyTimer);
    keyTimer = setTimeout(() => { keyTimer = 0; if (!dragging) { hx.stop(); wake(); } }, 700);     // the pulse runs on a little after a key
  });

  function pick(list, btns, item) {
    list.forEach((x, i) => btns[i].setAttribute('aria-pressed', String(x === item)));
    col = null;
    near = !!special(z);
    showRead();
    wake();
  }
  FUNCS.forEach((f, i) => on(fnBtns[i], 'click', () => { fn = f; pick(FUNCS, fnBtns, f); }));
  QUANT.forEach((q, i) => on(qBtns[i], 'click', () => { quant = q; pick(QUANT, qBtns, q); }));
  on(bOn, 'click', () => {
    const next = !hx.output;
    if (!next) hx.stop();
    hx.setOutput(next);
    bOn.setAttribute('aria-pressed', String(next));
    bOn.textContent = next ? 'Turn feedback off' : 'Turn feedback on';
    if (next) hx.tick(0.8);
  });
  on(bTry, 'click', () => {       // one tick on request, even while the rest is off: "do I feel anything?"
    const was = hx.output;
    hx.setOutput(true);
    hx.tick(1);
    hx.setOutput(was);
  });

  on(document, 'visibilitychange', () => { if (document.hidden) endDrag(); else wake(); });
  cleanups.push(onThemeChange(() => { col = null; wake(); }));
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resize); ro.observe(plane); }
  resize();
  showRead();

  return () => {
    if (dead) return;
    dead = true;
    hx.release();
    if (raf) cancelAnimationFrame(raf);
    if (keyTimer) clearTimeout(keyTimer);
    if (eventTimer) clearTimeout(eventTimer);
    for (const fnc of cleanups.splice(0)) { try { fnc(); } catch { /* gone */ } }
    if (ro) ro.disconnect();
    root.remove();
    off();
  };
}
