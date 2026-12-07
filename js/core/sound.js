// js/core/sound.js — optional sound for the animations, made live with Web Audio. Off until the reader turns it on.
//
// CONTRACT. The motion player, the equation morphs and the two-plane view call these names. Keep the names and the
// shapes; change what is inside.
//   isSoundOn()               -> boolean
//   setSoundOn(on)            the header switch calls this (the first call must come from a click, for autoplay rules)
//   onSoundChange(cb)         cb(on) on every change -> returns unsubscribe()
//   cue(name, opts)           one short sound for an event. name: 'snap' | 'step' | 'flip' | 'cancel' | 'merge' |
//                             'arrive' | 'tick' | 'open' | 'close'. opts: { pan: -1..1, pitch: semitones, gain: 0..1 }
//   voice(opts)               a held tone that follows a moving value -> { set({ freq, pan, gain }), stop() }
//   toneOf(z)                 the house mapping from a complex value to a tone -> { freq, pan }: modulus to pitch on a
//                             log scale, angle to pan
// Every call is silent while sound is off, and none of them throws.
//
// Also here: getVolume() / setVolume(v in 0..1), the one global volume (localStorage 'mv:volume', default 0.6).
//
// How it sounds. Everything is synthesised: a few sine and triangle oscillators per note, a short pluck envelope, a
// quiet echo. Every cue is built from the notes of one pentatonic scale (A B C# E F#), and the `pitch` option is
// snapped to that scale too, so cues that overlap always make a chord and never a clash. The mix runs through one
// master gain and a compressor set up as a soft limiter. The master fades out when the tab is hidden.

const KEY = 'mv:sound';
const VOL_KEY = 'mv:volume';
const subs = new Set();
let on = false;
let volume = 0.6;
try { on = localStorage.getItem(KEY) === 'on'; } catch { /* private mode */ }
try {
  const v = parseFloat(localStorage.getItem(VOL_KEY));
  if (Number.isFinite(v)) volume = Math.min(1, Math.max(0, v));
} catch { /* private mode */ }

const HEADROOM = 0.5;          // the master sits well below full scale even at volume 1
const A3 = 220;
const PENTA = [0, 2, 4, 7, 9]; // semitones above A: A B C# E F#
const MAX_NOTES = 28;          // more than this many notes at once and new ones are dropped

let ac = null;                 // the AudioContext, made on the first sound
let master = null;
let bus = null;                // every note goes here: dry to the master, plus a quiet echo
let live = 0;                  // notes sounding now
let lastTick = 0;
let hooked = false;
const voices = new Set();

export const isSoundOn = () => on;
export const getVolume = () => volume;

/** Snap a pitch in semitones above A3 to the nearest note of the pentatonic scale. */
export function snapToScale(semitones) {
  const s = Number.isFinite(semitones) ? semitones : 0;
  const oct = Math.floor(s / 12);
  const within = s - 12 * oct;
  let best = 0;
  let bestD = Infinity;
  for (const p of [...PENTA, 12]) {
    const d = Math.abs(p - within);
    if (d < bestD) { bestD = d; best = p; }
  }
  return 12 * oct + best;
}
const hz = (semitones) => A3 * Math.pow(2, semitones / 12);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function targetGain() {
  const hidden = typeof document !== 'undefined' && document.hidden;
  return on && !hidden ? volume * volume * HEADROOM : 0;   // squared: the slider feels even to the ear
}

function ensure() {
  if (ac) return ac;
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  if (!AC) return null;
  ac = new AC({ latencyHint: 'interactive' });
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -16;
  limiter.knee.value = 14;
  limiter.ratio.value = 10;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.18;
  master = ac.createGain();
  // Only the switch and the volume slider ramp the master afterwards, so a page that loads with sound already on
  // must start at its level: from 0 every cue would be silent until the reader touched one of them.
  master.gain.value = targetGain();
  master.connect(limiter).connect(ac.destination);
  bus = ac.createGain();
  bus.connect(master);
  // A quiet echo, darkened on every pass, so the plucks sit in a little room.
  const delay = ac.createDelay(0.5);
  delay.delayTime.value = 0.21;
  const damp = ac.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 1900;
  const feedback = ac.createGain();
  feedback.gain.value = 0.3;
  const wet = ac.createGain();
  wet.gain.value = 0.22;
  bus.connect(delay);
  delay.connect(damp).connect(feedback).connect(delay);
  damp.connect(wet).connect(master);
  if (!hooked && typeof document !== 'undefined') {
    hooked = true;
    document.addEventListener('visibilitychange', onVisibility);
    // A page that starts with sound already on has a context that is asleep until the first touch.
    const wake = () => { try { if (on && ac && ac.state === 'suspended' && !document.hidden) ac.resume(); } catch { /* still asleep */ } };
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('pointerup', wake, { passive: true });   // a finger counts as a gesture when it lifts, not when it lands
    window.addEventListener('keydown', wake);
  }
  return ac;
}

function rampMaster(seconds = 0.12) {
  if (!ac || !master) return;
  const t = ac.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(targetGain(), t, seconds / 3);
}

let sleepTimer = 0;
function onVisibility() {
  try {
    if (!ac) return;
    clearTimeout(sleepTimer);
    if (document.hidden) {
      rampMaster(0.25);
      sleepTimer = setTimeout(() => { try { if (document.hidden && ac.state === 'running') ac.suspend(); } catch { /* gone */ } }, 400);
    } else if (on) {
      const p = ac.resume();
      if (p && p.catch) p.catch(() => {});
      rampMaster(0.3);
    }
  } catch { /* never throws */ }
}

function ready() {
  if (!on) return null;
  const ctx = ensure();
  if (!ctx) return null;
  if (ctx.state === 'suspended' && !(typeof document !== 'undefined' && document.hidden)) {
    const p = ctx.resume();
    if (p && p.catch) p.catch(() => {});
  }
  return ctx;
}

export function setSoundOn(next) {
  const was = on;
  on = !!next;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
  try {
    if (on) {
      ready();
      rampMaster(0.08);
      for (const v of voices) v.wake();
    } else {
      rampMaster(0.12);
      for (const v of voices) v.sleep();
    }
  } catch { /* never throws */ }
  if (was !== on) for (const cb of [...subs]) { try { cb(on); } catch { /* a listener must not break the switch */ } }
}

export function setVolume(v) {
  volume = clamp(Number.isFinite(+v) ? +v : volume, 0, 1);
  try { localStorage.setItem(VOL_KEY, String(volume)); } catch { /* private mode */ }
  try { rampMaster(0.08); } catch { /* never throws */ }
}

export function onSoundChange(cb) {
  subs.add(cb);
  return () => subs.delete(cb);
}

// ----- one note ---------------------------------------------------------------------------------------------------

// A pluck: a fast rise, then an exponential fall. `glide` slides the pitch by that many semitones over the note.
function note(ctx, { at = 0, semis = 0, dur = 0.18, gain = 0.5, pan = 0, type = 'sine', glide = 0, attack = 0.006, shimmer = 0 }) {
  if (live >= MAX_NOTES) return;
  const t0 = ctx.currentTime + 0.012 + at;
  const f = clamp(hz(semis), 40, 6000);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t0);
  if (glide) osc.frequency.exponentialRampToValueAtTime(clamp(hz(semis + glide), 40, 6000), t0 + dur * 0.9);
  const env = ctx.createGain();
  const peak = clamp(gain, 0, 1) * 0.5 * Math.min(1, Math.sqrt(440 / f) * 1.15);   // high notes a little softer
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur);
  let tail = env;
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1) * 0.8;
    env.connect(p);
    tail = p;
  }
  osc.connect(env);
  tail.connect(bus);
  let over = null;
  if (shimmer > 0) {            // a soft overtone an octave and a fifth up: a bell colour
    over = ctx.createOscillator();
    over.type = 'sine';
    over.frequency.setValueAtTime(clamp(f * 3, 40, 9000), t0);
    const og = ctx.createGain();
    og.gain.setValueAtTime(shimmer, t0);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.5);
    over.connect(og).connect(env);
    over.start(t0);
    over.stop(t0 + attack + dur + 0.03);
  }
  live += 1;
  osc.onended = () => {
    live -= 1;
    try { osc.disconnect(); env.disconnect(); if (tail !== env) tail.disconnect(); if (over) over.disconnect(); } catch { /* gone */ }
  };
  osc.start(t0);
  osc.stop(t0 + attack + dur + 0.03);
}

// Each cue is a few notes. `s` is semitones above A3 (all on the pentatonic scale), `at` seconds after the cue.
const CUES = {
  // a thing clicks into its place: one bright short pluck
  snap: [{ s: 31, dur: 0.09, gain: 0.5, type: 'triangle' }, { s: 19, dur: 0.07, gain: 0.3 }],
  // one step of a derivation or a walk
  step: [{ s: 12, dur: 0.16, gain: 0.5, type: 'triangle' }],
  // a sign or a side flips: a quick slide up a fifth
  flip: [{ s: 12, dur: 0.15, gain: 0.45, glide: 7 }, { s: 19, at: 0.09, dur: 0.12, gain: 0.3, type: 'triangle' }],
  // two things cancel: two notes falling away, softer
  cancel: [{ s: 21, dur: 0.14, gain: 0.4 }, { s: 16, at: 0.07, dur: 0.2, gain: 0.34, glide: -4 }],
  // two things become one: a fifth that closes to its octave
  merge: [{ s: 12, dur: 0.2, gain: 0.36, pan: -0.5 }, { s: 19, dur: 0.2, gain: 0.36, pan: 0.5 }, { s: 24, at: 0.11, dur: 0.3, gain: 0.42, type: 'triangle', shimmer: 0.12 }],
  // an answer lands: a small rising bell chord
  arrive: [{ s: 12, dur: 0.5, gain: 0.42, shimmer: 0.1 }, { s: 16, at: 0.07, dur: 0.5, gain: 0.36, shimmer: 0.1 }, { s: 19, at: 0.14, dur: 0.55, gain: 0.36, shimmer: 0.1 }, { s: 24, at: 0.21, dur: 0.8, gain: 0.4, shimmer: 0.16 }],
  // a slider notch or a counter: a tiny high blip
  tick: [{ s: 36, dur: 0.035, gain: 0.22 }],
  // a panel opens / closes: two notes up / down
  open: [{ s: 12, dur: 0.14, gain: 0.36 }, { s: 19, at: 0.07, dur: 0.22, gain: 0.36 }],
  close: [{ s: 19, dur: 0.14, gain: 0.36 }, { s: 12, at: 0.07, dur: 0.22, gain: 0.36 }],
};
export const CUE_NAMES = Object.freeze(Object.keys(CUES));

export function cue(name, opts) {
  try {
    const spec = CUES[name];
    if (!spec) return;
    const ctx = ready();
    if (!ctx) return;
    if (name === 'tick') {                       // a dragged slider can ask for hundreds: keep at most ~30 a second
      const now = ctx.currentTime;
      if (now - lastTick < 0.03) return;
      lastTick = now;
    }
    const o = opts && typeof opts === 'object' ? opts : {};
    const pan = Number.isFinite(o.pan) ? o.pan : 0;
    const g = Number.isFinite(o.gain) ? clamp(o.gain, 0, 1) : 1;
    const shift = Number.isFinite(o.pitch) ? o.pitch : 0;
    for (const n of spec) {
      note(ctx, { at: n.at || 0, semis: snapToScale(n.s + shift), dur: n.dur, gain: n.gain * g, pan: clamp(pan + (n.pan || 0), -1, 1), type: n.type || 'sine', glide: n.glide || 0, shimmer: n.shimmer || 0 });
    }
  } catch { /* never throws */ }
}

// ----- a held voice -----------------------------------------------------------------------------------------------

const GLIDE = 0.05;   // seconds: the time constant of the portamento

export function voice(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const want = {
    freq: Number.isFinite(o.freq) ? o.freq : A3,
    pan: Number.isFinite(o.pan) ? o.pan : 0,
    gain: Number.isFinite(o.gain) ? o.gain : 0.5,
  };
  let nodes = null;
  let stopped = false;

  function build() {
    if (nodes || stopped) return;
    const ctx = ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const f = clamp(want.freq, 40, 3000);
    const a = ctx.createOscillator();          // the body of the tone
    a.type = 'sine';
    const b = ctx.createOscillator();          // a quiet triangle an octave up, a few cents sharp: a slow shimmer
    b.type = 'triangle';
    b.detune.value = 5;
    a.frequency.value = f;
    b.frequency.value = f * 2;
    const bg = ctx.createGain();
    bg.gain.value = 0.16;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.setTargetAtTime(clamp(want.gain, 0, 1) * 0.3, t, 0.04);
    const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pn) pn.pan.value = clamp(want.pan, -1, 1) * 0.8;
    a.connect(lp);
    b.connect(bg).connect(lp);
    lp.connect(env);
    if (pn) env.connect(pn).connect(bus); else env.connect(bus);
    a.start(t);
    b.start(t);
    nodes = { ctx, a, b, env, pn, bg, lp };
  }

  function release(seconds = 0.12) {
    if (!nodes) return;
    const n = nodes;
    nodes = null;
    try {
      const t = n.ctx.currentTime;
      n.env.gain.cancelScheduledValues(t);
      n.env.gain.setTargetAtTime(0, t, seconds / 3);
      n.a.onended = () => { try { n.a.disconnect(); n.b.disconnect(); n.bg.disconnect(); n.lp.disconnect(); n.env.disconnect(); if (n.pn) n.pn.disconnect(); } catch { /* gone */ } };
      n.a.stop(t + seconds + 0.05);
      n.b.stop(t + seconds + 0.05);
    } catch { /* never throws */ }
  }

  const self = {
    wake() { try { build(); } catch { /* never throws */ } },
    sleep() { release(0.12); },
  };

  const handle = {
    set(next) {
      try {
        if (stopped || !next || typeof next !== 'object') return;
        if (Number.isFinite(next.freq)) want.freq = next.freq;
        if (Number.isFinite(next.pan)) want.pan = next.pan;
        if (Number.isFinite(next.gain)) want.gain = next.gain;
        if (!on) return;
        if (!nodes) build();
        if (!nodes) return;
        const t = nodes.ctx.currentTime;
        const f = clamp(want.freq, 40, 3000);
        nodes.a.frequency.setTargetAtTime(f, t, GLIDE);
        nodes.b.frequency.setTargetAtTime(f * 2, t, GLIDE);
        nodes.env.gain.setTargetAtTime(clamp(want.gain, 0, 1) * 0.3, t, 0.04);
        if (nodes.pn) nodes.pn.pan.setTargetAtTime(clamp(want.pan, -1, 1) * 0.8, t, GLIDE);
      } catch { /* never throws */ }
    },
    stop() {
      if (stopped) return;
      stopped = true;
      voices.delete(self);
      release(0.15);
    },
  };
  voices.add(self);
  try { if (on) build(); } catch { /* never throws */ }
  return handle;
}

// ----- the house mapping ------------------------------------------------------------------------------------------

/** A complex value as a tone: |z| = 1 is A3 (220 Hz), each doubling of |z| is an octave (held to two octaves down and
    three up); the angle sets the pan, +1 (right) along the positive real axis and -1 (left) along the negative. */
export function toneOf(z) {
  let re = NaN;
  let im = NaN;
  if (typeof z === 'number') { re = z; im = 0; } else if (z && typeof z === 'object') { re = +z.re; im = +z.im; }
  if (!Number.isFinite(re) || !Number.isFinite(im)) return { freq: A3, pan: 0 };
  const r = Math.hypot(re, im);
  const a = Math.atan2(im, re);
  const freq = A3 * Math.pow(2, clamp(Math.log2(Math.max(1e-6, r)), -2, 3));
  return { freq, pan: clamp(Math.cos(a), -1, 1) };
}

// For tests and the console: what the engine is doing right now.
export function soundInfo() {
  return { on, volume, context: ac ? ac.state : 'none', live, voices: voices.size, master: master ? master.gain.value : 0 };
}
