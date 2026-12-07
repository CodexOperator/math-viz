// js/xlab/binaural.js — the "Stereo sound" experiment: put a finger on a small plane and hear, see and read f and f'
// at that point. Contract: see js/stations/xlab.js (mount(host, ctx) -> destroy(); no audio before a button press).
//
// Each pointer is one probe (js/core/probe.js), at most four at once:
//   pitch        the size of f(z)          left or right   the angle of f(z)
//   beat         the size of f'(z)         colour patch    f(z), in the house domain colours
//   grey bar     the size of f'(z) again, as brightness
// The plane and the readouts work without sound. Sound starts only from the "Start sound" button, which turns on the
// site's sound switch (js/core/sound.js). The beat mode here is the same setting as in the header popover.
// What the page says about binaural beats is held to the research notes at the top of js/core/probe.js.
import { h, sv, addStyle } from '../core/rich.js';
import { isSoundOn, setSoundOn, onSoundChange, getStereoMode, setStereoMode, onStereoModeChange, cue } from '../core/sound.js';
import { createProbe, brightnessOf } from '../core/probe.js';
import { colorXY } from '../core/domaincolor.js';

const R = 2;            // the plane shows -2..2 on both axes
const MAX_PROBES = 4;
const GRID = 200;       // the picture is painted at 200 x 200 and scaled up

const FUNCTIONS = [
  { id: 'sq', label: () => ['z', h('sup', null, '2')], name: 'z squared',
    f: (x, y) => [x * x - y * y, 2 * x * y], df: (x, y) => [2 * x, 2 * y] },
  { id: 'inv', label: () => ['1/z'], name: '1 over z',
    f: (x, y) => { const m = x * x + y * y; return m === 0 ? [Infinity, 0] : [x / m, -y / m]; },
    df: (x, y) => { const m = x * x + y * y; if (m === 0) return [Infinity, 0]; return [-(x * x - y * y) / (m * m), 2 * x * y / (m * m)]; } },
  { id: 'exp', label: () => ['e', h('sup', null, 'z')], name: 'e to the z',
    f: (x, y) => [Math.exp(x) * Math.cos(y), Math.exp(x) * Math.sin(y)], df: (x, y) => [Math.exp(x) * Math.cos(y), Math.exp(x) * Math.sin(y)] },
  { id: 'sin', label: () => ['sin z'], name: 'sine of z',
    f: (x, y) => [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)], df: (x, y) => [Math.cos(x) * Math.cosh(y), -Math.sin(x) * Math.sinh(y)] },
];

const MODES = [['off', 'Off'], ['binaural', 'Stereo beat'], ['speaker', 'Speaker beat']];

const LEGEND = [
  ['How high the note is', 'the size of f(z). Bigger is higher.'],
  ['Left or right', 'the angle of f(z). Positive real values sit on the right, negative ones on the left.'],
  ['How fast it beats', 'the size of f′(z): how much f stretches the plane there. Where f′ is 0 the note holds still.'],
  ['The colour patch', 'f(z) itself. The hue is its angle and the lightness is its size, as on the plane.'],
  ['The grey bar', 'the size of f′(z) again, as brightness. Longer and lighter means more stretch.'],
  ['How loud it is', 'nothing. Loudness is kept even, so a change you hear is a change in pitch or beat.'],
];

const CSS = `
.xb{display:grid;gap:.8rem;min-width:0}
.xb-controls{display:flex;flex-wrap:wrap;gap:.5rem .8rem;align-items:center}
.xb-seg{display:inline-flex;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);overflow:hidden;max-width:100%}
.xb-seg button{min-height:var(--tap);min-width:var(--tap);padding:0 .8rem;border:0;border-left:1px solid var(--border);background:var(--surface);color:var(--text);font:600 .92rem/1.15 var(--font);cursor:pointer;touch-action:manipulation}
.xb-seg button:first-child{border-left:0}
.xb-seg button[aria-checked="true"]{background:var(--accent);color:var(--on-accent)}
.xb-seg button:focus-visible{outline:2px solid var(--focus);outline-offset:-3px}
.xb-seg sup{font-size:.7em}
.xb-start{min-height:var(--tap);padding:0 1.1rem;border:1.5px solid var(--accent);border-radius:999px;background:var(--accent);color:var(--on-accent);font:650 .95rem/1 var(--font);cursor:pointer;touch-action:manipulation}
.xb-start[aria-pressed="true"]{background:var(--surface);color:var(--text)}
.xb-group{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem .6rem;min-width:0}
.xb-group-label{color:var(--text-muted);font-size:.86rem;font-weight:600}
.xb-status{margin:0;color:var(--text-muted);font-size:.92rem;line-height:1.4}
.xb-stage{display:grid;gap:.8rem;grid-template-columns:minmax(0,1fr);align-items:start}
@media (min-width:46rem){.xb-stage{grid-template-columns:minmax(0,24rem) minmax(0,1fr)}}
.xb-plane{position:relative;width:100%;max-width:24rem;aspect-ratio:1;justify-self:center;border:1.5px solid var(--border-strong);border-radius:var(--radius);overflow:hidden;touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.xb-plane:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.xb-plane canvas,.xb-plane svg{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.xb-axis{stroke:rgb(0 0 0 / .5);stroke-width:1;vector-effect:non-scaling-stroke;fill:none}
.xb-axis.is-unit{stroke-dasharray:4 4}
.xb-tick{font:600 .2px var(--font);fill:rgb(0 0 0 / .7);paint-order:stroke;stroke:rgb(255 255 255 / .7);stroke-width:.03px}
.xb-mark{position:absolute;display:grid;place-items:center;width:2.1rem;height:2.1rem;margin:-1.05rem 0 0 -1.05rem;border:2px solid #fff;border-radius:50%;background:rgb(0 0 0 / .55);color:#fff;font:700 .9rem/1 var(--font);box-shadow:0 0 0 2px rgb(0 0 0 / .7);pointer-events:none}
.xb-mark.is-rest{opacity:.45}
.xb-mark[hidden]{display:none}
.xb-read{display:grid;gap:.45rem;margin:0;padding:0;list-style:none;min-width:0}
.xb-hint{margin:0;color:var(--text-muted);font-size:.92rem}
.xb-row{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:.2rem .6rem;align-items:center;padding:.45rem .55rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface)}
.xb-row[hidden]{display:none}
.xb-row.is-rest{opacity:.6}
.xb-num{display:grid;place-items:center;width:1.6rem;height:1.6rem;border-radius:50%;background:var(--accent);color:var(--on-accent);font:700 .85rem/1 var(--font)}
.xb-swatch{width:2.4rem;height:2.4rem;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm)}
.xb-vals{display:grid;gap:.1rem;min-width:0;font:500 .86rem/1.3 var(--font-mono);font-variant-numeric:tabular-nums}
.xb-vals span{overflow-wrap:anywhere}
.xb-sub{color:var(--text-muted);font-family:var(--font)}
.xb-bar{grid-column:1 / -1;display:flex;align-items:center;gap:.5rem;font-size:.82rem;color:var(--text-muted)}
.xb-track{flex:1 1 auto;height:.8rem;border:1.5px solid var(--border-strong);border-radius:999px;background:#000;overflow:hidden}
.xb-fill{display:block;height:100%;width:0;background:#808080}
.xb-legend{display:grid;gap:.3rem;margin:0}
.xb-legend div{display:grid;grid-template-columns:minmax(0,10.5rem) minmax(0,1fr);gap:.6rem;padding:.3rem 0;border-top:1px solid var(--border)}
.xb-legend dt{font-weight:650}
.xb-legend dd{margin:0;color:var(--text-muted)}
@media (max-width:30rem){.xb-legend div{grid-template-columns:minmax(0,1fr);gap:0}}
.xb-h{margin:.2rem 0 0;font:650 1rem/1.3 var(--font)}
.xb-about{margin:0;color:var(--text-muted);font-size:.92rem;line-height:1.45;max-width:46rem}
`;

const fmtNum = (v) => {
  if (v === Infinity || v === -Infinity) return '∞';
  if (!Number.isFinite(v)) return '?';
  const a = Math.abs(v);
  return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : v.toFixed(2);
};
const fmtComplex = (re, im) => {
  if (!Number.isFinite(re) || !Number.isFinite(im)) return Number.isNaN(re) || Number.isNaN(im) ? '?' : '∞';
  return `${fmtNum(re)} ${im < 0 ? '−' : '+'} ${fmtNum(Math.abs(im))}i`;
};

export function mount(host) {
  const offStyle = addStyle('xlab-binaural', CSS);
  const cleanup = [offStyle];
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    cleanup.push(() => target.removeEventListener(type, fn, opts));
  };

  let fn = FUNCTIONS[0];
  let armed = false;                      // true only after the reader presses Start sound here
  const slots = [];                       // four places: { index, probe, mark, row, ..., pointer, z }
  const byPointer = new Map();

  // ----- controls ---------------------------------------------------------------------------------------------
  const segment = (label, items, onPick) => {
    const box = h('div', { class: 'xb-seg', role: 'radiogroup', 'aria-label': label });
    const buttons = items.map(({ id, kids, name }) => {
      const b = h('button', { type: 'button', role: 'radio', 'aria-checked': 'false', 'data-id': id, tabindex: '-1' }, ...kids);
      if (name) b.setAttribute('aria-label', name);
      listen(b, 'click', () => onPick(id));
      return b;
    });
    box.append(...buttons);
    listen(box, 'keydown', (e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const i = Math.max(0, buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true'));
      const next = buttons[(i + step + buttons.length) % buttons.length];
      onPick(next.dataset.id);
      next.focus();
    });
    const mark = (id) => { for (const b of buttons) { const on = b.dataset.id === id; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; } };
    return { box, mark };
  };

  const fnSeg = segment('Function', FUNCTIONS.map((F) => ({ id: F.id, kids: F.label(), name: F.name })), (id) => pickFunction(id));
  const modeSeg = segment('Beat', MODES.map(([id, label]) => ({ id, kids: [label] })), (id) => { setStereoMode(id); if (armed) cue('step'); });
  const start = h('button', { type: 'button', class: 'xb-start', 'aria-pressed': 'false' }, 'Start sound');
  const status = h('p', { class: 'xb-status', role: 'status' });

  // ----- the plane --------------------------------------------------------------------------------------------
  const canvas = h('canvas', { width: String(GRID), height: String(GRID), 'aria-hidden': 'true' });
  const axes = sv('svg', { viewBox: `${-R} ${-R} ${2 * R} ${2 * R}`, 'aria-hidden': 'true' },
    sv('line', { class: 'xb-axis', x1: -R, y1: 0, x2: R, y2: 0 }),
    sv('line', { class: 'xb-axis', x1: 0, y1: -R, x2: 0, y2: R }),
    sv('circle', { class: 'xb-axis is-unit', cx: 0, cy: 0, r: 1 }),
    sv('text', { class: 'xb-tick', x: 1.04, y: 0.24 }, '1'),
    sv('text', { class: 'xb-tick', x: 0.05, y: -1.06 }, 'i'));
  const plane = h('div', { class: 'xb-plane', tabindex: '0', role: 'application',
    'aria-label': 'The z-plane, from −2 to 2 each way. Drag to move a probe. With the keyboard, the arrow keys move probe 1.', 'aria-describedby': 'xb-hint' }, canvas, axes);
  const hint = h('p', { class: 'xb-hint', id: 'xb-hint' }, 'Touch or drag on the plane. Each finger is its own probe, up to four.');
  const list = h('ul', { class: 'xb-read', 'aria-label': 'Probe readings' });

  for (let i = 0; i < MAX_PROBES; i++) {
    const mark = h('div', { class: 'xb-mark', hidden: true, 'aria-hidden': 'true' }, String(i + 1));
    const swatch = h('span', { class: 'xb-swatch', 'aria-hidden': 'true' });
    const lineZ = h('span', null);
    const lineF = h('span', null);
    const lineS = h('span', { class: 'xb-sub' });
    const fill = h('span', { class: 'xb-fill' });
    const barText = h('span', null);
    const row = h('li', { class: 'xb-row', hidden: true },
      h('span', { class: 'xb-num', 'aria-label': `Probe ${i + 1}` }, String(i + 1)), swatch,
      h('span', { class: 'xb-vals' }, lineZ, lineF, lineS),
      h('span', { class: 'xb-bar' }, h('span', { class: 'xb-track', 'aria-hidden': 'true' }, fill), barText));
    plane.append(mark);
    list.append(row);
    slots.push({ index: i, probe: null, mark, row, swatch, lineZ, lineF, lineS, fill, barText, pointer: null, z: null });
  }

  function paint() {
    try {
      const g = canvas.getContext('2d');
      const img = g.createImageData(GRID, GRID);
      const px = [0, 0, 0];
      for (let j = 0; j < GRID; j++) {
        const y = R - (2 * R * (j + 0.5)) / GRID;
        for (let i = 0; i < GRID; i++) {
          const x = -R + (2 * R * (i + 0.5)) / GRID;
          const w = fn.f(x, y);
          if (w[0] === Infinity) { px[0] = 255; px[1] = 255; px[2] = 255; } else colorXY(w[0], w[1], px, false);
          const k = 4 * (j * GRID + i);
          img.data[k] = px[0]; img.data[k + 1] = px[1]; img.data[k + 2] = px[2]; img.data[k + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    } catch { /* no canvas: the readouts still work */ }
  }

  // ----- probes -----------------------------------------------------------------------------------------------
  function show(slot) {
    const [x, y] = slot.z;
    const w = fn.f(x, y);
    const d = fn.df(x, y);
    const out = slot.probe.set({ value: { re: w[0], im: w[1] }, derivative: { re: d[0], im: d[1] } });
    const slope = Math.hypot(d[0], d[1]);
    slot.mark.style.left = `${((x + R) / (2 * R)) * 100}%`;
    slot.mark.style.top = `${((R - y) / (2 * R)) * 100}%`;
    slot.swatch.style.background = out.colour;
    slot.lineZ.textContent = `z = ${fmtComplex(x, y)}`;
    slot.lineF.textContent = `f(z) = ${fmtComplex(w[0], w[1])}`;
    const side = out.pan > 0.05 ? `right ${out.pan.toFixed(2)}` : out.pan < -0.05 ? `left ${(-out.pan).toFixed(2)}` : 'centre';
    slot.lineS.textContent = `note ${Math.round(out.freq)} Hz · ${side} · beat ${out.beat.toFixed(1)} a second`;
    slot.fill.style.width = `${Math.round(out.brightness * 100)}%`;
    slot.fill.style.background = out.grey;
    slot.barText.textContent = `|f′(z)| = ${fmtNum(slope)}`;
  }

  function take(pointer, z) {
    let slot = byPointer.get(pointer);
    if (!slot) {
      slot = slots.find((s) => s.pointer === null);
      if (!slot) return null;                          // four probes are already down
      slot.pointer = pointer;
      byPointer.set(pointer, slot);
      if (!slot.probe) {
        slot.probe = createProbe({
          channels: { sound: { partials: [{ ratio: 1, gain: 1 }, { ratio: 2, gain: 0.2 }] }, colour: true, haptic: true },
          map: { brightness: (s) => brightnessOf(s.slope) },
        });
      }
      slot.probe.enable('sound', armed);
      slot.mark.hidden = false;
      slot.row.hidden = false;
      hint.hidden = true;
    }
    slot.mark.classList.remove('is-rest');
    slot.row.classList.remove('is-rest');
    slot.z = z;
    show(slot);
    return slot;
  }

  function lift(pointer) {
    const slot = byPointer.get(pointer);
    if (!slot) return;
    byPointer.delete(pointer);
    slot.pointer = null;
    if (slot.probe) slot.probe.rest();
    slot.mark.classList.add('is-rest');
    slot.row.classList.add('is-rest');
  }

  const pointOf = (e) => {
    const r = plane.getBoundingClientRect();
    const u = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)));
    const v = Math.min(1, Math.max(0, (e.clientY - r.top) / Math.max(1, r.height)));
    return [-R + 2 * R * u, R - 2 * R * v];
  };

  listen(plane, 'pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { plane.setPointerCapture(e.pointerId); } catch { /* no capture: moves inside the plane still work */ }
    take(e.pointerId, pointOf(e));
  });
  listen(plane, 'pointermove', (e) => { if (byPointer.has(e.pointerId)) take(e.pointerId, pointOf(e)); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(plane, type, (e) => lift(e.pointerId));
  listen(plane, 'contextmenu', (e) => e.preventDefault());

  // The keyboard moves one probe and lets it sound for a moment after each key.
  let keyTimer = 0;
  listen(plane, 'keydown', (e) => {
    const big = e.shiftKey ? 0.02 : 0.1;
    const move = { ArrowLeft: [-big, 0], ArrowRight: [big, 0], ArrowUp: [0, big], ArrowDown: [0, -big] }[e.key];
    if (!move) return;
    e.preventDefault();
    const held = byPointer.get('key');
    const from = held ? held.z : (slots[0].pointer === null && slots[0].z) || [1, 0];
    const z = [Math.min(R, Math.max(-R, from[0] + move[0])), Math.min(R, Math.max(-R, from[1] + move[1]))];
    take('key', z);
    clearTimeout(keyTimer);
    keyTimer = setTimeout(() => lift('key'), 1500);
  });
  listen(plane, 'blur', () => { clearTimeout(keyTimer); lift('key'); });
  cleanup.push(() => clearTimeout(keyTimer));

  // ----- state ------------------------------------------------------------------------------------------------
  function pickFunction(id) {
    fn = FUNCTIONS.find((F) => F.id === id) || FUNCTIONS[0];
    fnSeg.mark(fn.id);
    paint();
    for (const s of slots) if (s.z && s.probe && (s.pointer !== null)) show(s);
    for (const s of slots) if (s.z && s.pointer === null && !s.row.hidden) { s.row.hidden = true; s.mark.hidden = true; }   // an old reading is for the old function
    if (slots.every((s) => s.row.hidden)) hint.hidden = false;
  }

  function sync() {
    const mode = getStereoMode();
    modeSeg.mark(mode);
    start.setAttribute('aria-pressed', String(armed));
    start.textContent = armed ? 'Stop sound' : 'Start sound';
    status.textContent = !armed ? 'Sound is off. The plane works without it. Press Start sound to hear the probes.'
      : mode === 'binaural' ? 'Sound is on, with a stereo beat. Put on headphones: each ear gets its own pitch.'
        : mode === 'speaker' ? 'Sound is on, with a speaker beat. Any speaker plays it.'
          : 'Sound is on. The beat is off, so you hear pitch and left or right only. Pick a beat to hear f′.';
  }

  // Start sound switches the whole site's sound on when it was off. That is this page's doing, so Stop sound and
  // leaving the page switch it off again; a reader who already had sound on keeps it.
  let lent = false;
  const giveBack = () => { if (lent) { lent = false; if (isSoundOn()) setSoundOn(false); } };
  function arm(next) {
    armed = !!next;
    if (armed && !isSoundOn()) { setSoundOn(true); lent = true; }       // inside the click: this unlocks the audio
    for (const s of slots) {
      if (!s.probe) continue;
      s.probe.enable('sound', armed);
      if (armed && s.pointer !== null) show(s);
    }
    if (!armed) giveBack();
    sync();
  }
  listen(start, 'click', () => arm(!armed));
  cleanup.push(onSoundChange((on) => { if (!on && armed) arm(false); }));
  cleanup.push(onStereoModeChange(sync));

  const legend = h('dl', { class: 'xb-legend' }, ...LEGEND.map(([sense, number]) => h('div', null, h('dt', null, sense), h('dd', null, number))));
  const root = h('div', { class: 'xb' },
    h('div', { class: 'xb-controls' },
      h('div', { class: 'xb-group' }, h('span', { class: 'xb-group-label' }, 'Function'), fnSeg.box),
      start),
    h('div', { class: 'xb-group' }, h('span', { class: 'xb-group-label' }, 'Beat'), modeSeg.box),
    status,
    h('div', { class: 'xb-stage' }, plane, h('div', { style: 'display:grid;gap:.5rem;min-width:0' }, hint, list)),
    h('h2', { class: 'xb-h' }, 'Which sense carries which number'),
    legend,
    h('h2', { class: 'xb-h' }, 'About the beat'),
    h('p', { class: 'xb-about' }, 'A stereo beat plays one steady pitch in the left ear and a slightly higher one in the right. No beat is in the air: your hearing makes it from the two. It needs headphones, and some people hear it only faintly. A speaker beat mixes the two pitches first, so the sound itself grows and fades and any speaker plays it.'),
    h('p', { class: 'xb-about' }, 'Here the beat is only one more number to listen to. Studies have not shown that beats like this change focus, mood or sleep, and this page does not claim it.'));
  host.append(root);
  pickFunction(fn.id);
  sync();

  return () => {
    for (const s of slots) { if (s.probe) { try { s.probe.destroy(); } catch { /* gone */ } } }
    byPointer.clear();
    for (const off of cleanup.splice(0)) { try { off(); } catch { /* gone */ } }
    giveBack();
    root.remove();
  };
}
