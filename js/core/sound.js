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
// STEREO (added for the probes, js/core/probe.js, and the Stereo sound experiment). Same rules: silent while sound is
// off, under the one volume, never throws.
//   getStereoMode()           -> 'off' | 'binaural' | 'speaker'   (localStorage 'mv:stereo', default 'off')
//   setStereoMode(mode)       the header popover calls this; every live stereo voice in 'auto' mode re-routes, ramped
//   onStereoModeChange(cb)    cb(mode) on every change -> returns unsubscribe()
//   STEREO_MODES              the three names, frozen
//   stereoVoice(opts)         a held tone with a beat -> { set(next), stop() }. opts and next take any of:
//                               freq      Hz, the pitch in the left ear (held to 40..3000)
//                               beat      Hz, 0..40: the right ear plays freq + beat
//                               pan       -1..1, equal power (cos / sin), scaled by 0.8 like the cues
//                               gain      0..1
//                               mode      'auto' (follow getStereoMode(), the default) | 'off' | 'binaural' | 'speaker'
//                               partials  [{ ratio, gain }], up to 4 layered sine partials; the first is the tone
//                                         itself. The list is fixed when the voice is made; set() can change the gains.
//                             'binaural': left ear freq, right ear freq + beat, nothing shared. The beat is made by the
//                               listener's hearing and needs headphones. Pan weights the two ears.
//                             'speaker':  the same two tones mixed into one signal first, then panned. Their sum rises
//                               and falls beat times a second: a real amplitude beat that any speaker plays.
//                             'off':      the one tone at freq, panned. No beat.
//                             A beat under 0.2 Hz is played as 'off', so two tones can never stop out of phase.
//                             At most MAX_STEREO voices sound at once; one past the cap stays silent until a place
//                             frees. The voices share one gain of 1/sqrt(n), so several mix without clipping.
//                             Stereo voices skip the echo: a held tone through an echo changes loudness with pitch.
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
export const MAX_STEREO = 6;   // stereo voices sounding at once
export const STEREO_MODES = Object.freeze(['off', 'binaural', 'speaker']);
const STEREO_KEY = 'mv:stereo';
const stereoSubs = new Set();
let stereoMode = 'off';
try { const m = localStorage.getItem(STEREO_KEY); if (STEREO_MODES.includes(m)) stereoMode = m; } catch { /* private mode */ }
let stereoBus = null;          // every stereo voice goes here, then dry to the master
let stereoLive = 0;            // stereo voices sounding now

let ac = null;                 // the AudioContext, made on the first sound
let master = null;
let bus = null;                // every note goes here: dry to the master, plus a quiet echo
let live = 0;                  // notes sounding now
let lastTick = -1;             // context time of the last 'tick' cue; -1 so the very first one sounds
let hooked = false;
const voices = new Set();

export const isSoundOn = () => on;
export const getVolume = () => volume;
export const getStereoMode = () => stereoMode;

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
  stereoBus = ac.createGain();
  stereoBus.connect(master);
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
    // (Safari calls a context stopped by a phone call or Siri 'interrupted': anything but 'running' is asleep.)
    const wake = () => { try { if (on && ac && ac.state !== 'running' && !document.hidden) ac.resume(); } catch { /* still asleep */ } };
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('pointerup', wake, { passive: true });   // a finger counts as a gesture when it lifts, not when it lands
    window.addEventListener('keydown', wake);
    ac.addEventListener('statechange', playHeld);
  }
  return ac;
}

function rampMaster(seconds = 0.12) {
  if (!ac || !master) return;
  const t = ac.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(targetGain(), t, seconds / 3);
}

// The context sleeps whenever nobody can hear it: the tab is hidden, or sound is switched off. A running context
// keeps an audio thread busy with silence.
let sleepTimer = 0;
function sleepSoon() {
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => {
    try { if ((document.hidden || !on) && ac && ac.state === 'running') ac.suspend(); } catch { /* gone */ }
  }, 400);
}
function onVisibility() {
  try {
    if (!ac) return;
    clearTimeout(sleepTimer);
    if (document.hidden) {
      rampMaster(0.25);
      sleepSoon();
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
  if (ctx.state !== 'running' && !(typeof document !== 'undefined' && document.hidden)) {
    clearTimeout(sleepTimer);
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
      held = null;
      if (ac) sleepSoon();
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
  // A straight rise from silence. (An exponential rise from -80 dB does most of its climb in the last third of the
  // attack, which is under one cycle of a low note and is heard as a tick.)
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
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

// A sleeping context's clock stands still, so every cue scheduled on it would start at the same instant when it
// wakes. While it sleeps only the newest cue is kept, and it sounds only if the context wakes within HOLD_MS (the
// click that turns sound on asks for its cue a moment before the context runs). Older ones are dropped.
const HOLD_MS = 300;
let held = null;
function playHeld() {
  const h = held;
  if (!h || !ac || ac.state !== 'running') return;
  held = null;
  if (on && !document.hidden && performance.now() - h.at <= HOLD_MS) cue(h.name, h.opts);
}

export function cue(name, opts) {
  try {
    const spec = CUES[name];
    if (!spec) return;
    const ctx = ready();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      held = typeof performance !== 'undefined' ? { name, opts, at: performance.now() } : null;
      return;
    }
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
      // Eight time constants: the tone has fallen by 70 dB when the oscillators stop, so the stop makes no click.
      n.env.gain.setTargetAtTime(0, t, seconds / 5);
      n.a.onended = () => { try { n.a.disconnect(); n.b.disconnect(); n.bg.disconnect(); n.lp.disconnect(); n.env.disconnect(); if (n.pn) n.pn.disconnect(); } catch { /* gone */ } };
      n.a.stop(t + seconds * 1.6 + 0.02);
      n.b.stop(t + seconds * 1.6 + 0.02);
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

// ----- a stereo voice with a beat ----------------------------------------------------------------------------------

export function setStereoMode(mode) {
  const next = STEREO_MODES.includes(mode) ? mode : 'off';
  if (next === stereoMode) return;
  stereoMode = next;
  try { localStorage.setItem(STEREO_KEY, stereoMode); } catch { /* private mode */ }
  for (const v of voices) { try { if (v.reroute) v.reroute(); } catch { /* never throws */ } }
  for (const cb of [...stereoSubs]) { try { cb(stereoMode); } catch { /* a listener must not break the switch */ } }
}

export function onStereoModeChange(cb) {
  stereoSubs.add(cb);
  return () => stereoSubs.delete(cb);
}

const RAMP = 0.03;        // seconds: the time constant of every gain change in a stereo voice
const MIN_BEAT = 0.2;     // Hz: slower than this is played as no beat

function shareStereo() {  // n voices share the bus at 1/sqrt(n)
  if (!ac || !stereoBus) return;
  stereoBus.gain.setTargetAtTime(1 / Math.sqrt(Math.max(1, stereoLive)), ac.currentTime, 0.05);
}

function cleanPartials(list) {
  const out = [];
  if (Array.isArray(list)) {
    for (const p of list) {
      if (out.length >= 4) break;
      const ratio = p && Number.isFinite(+p.ratio) ? clamp(+p.ratio, 0.25, 16) : NaN;
      const gain = p && Number.isFinite(+p.gain) ? clamp(+p.gain, 0, 1) : NaN;
      if (Number.isFinite(ratio) && Number.isFinite(gain)) out.push({ ratio, gain });
    }
  }
  return out.length ? out : [{ ratio: 1, gain: 1 }];
}

export function stereoVoice(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const want = {
    freq: Number.isFinite(o.freq) ? o.freq : A3,
    beat: Number.isFinite(o.beat) ? o.beat : 0,
    pan: Number.isFinite(o.pan) ? o.pan : 0,
    gain: Number.isFinite(o.gain) ? o.gain : 0.5,
    mode: STEREO_MODES.includes(o.mode) ? o.mode : 'auto',
    partials: cleanPartials(o.partials),
  };
  let nodes = null;
  let stopped = false;

  const partialGains = () => {            // the layers together never pass the level of one tone
    const sum = want.partials.reduce((a, p) => a + p.gain, 0);
    const k = sum > 1 ? 1 / sum : 1;
    return want.partials.map((p) => p.gain * k);
  };

  // The four gains from the two tones to the two ears: [left tone -> left ear, left tone -> right ear,
  // right tone -> left ear, right tone -> right ear].
  function matrix() {
    const g = clamp(want.gain, 0, 1) * 0.3;
    const a = (clamp(want.pan, -1, 1) * 0.8 + 1) * Math.PI / 4;   // equal power: cos^2 + sin^2 = 1
    const gl = g * Math.cos(a);
    const gr = g * Math.sin(a);
    let mode = want.mode === 'auto' ? stereoMode : want.mode;
    if (Math.abs(want.beat) < MIN_BEAT) mode = 'off';
    if (mode === 'binaural') return [gl, 0, 0, gr];
    if (mode === 'speaker') return [gl * Math.SQRT1_2, gr * Math.SQRT1_2, gl * Math.SQRT1_2, gr * Math.SQRT1_2];
    return [gl, gr, 0, 0];
  }

  function apply(t) {
    const n = nodes;
    const f = clamp(want.freq, 40, 3000);
    const beat = clamp(want.beat, 0, 40);
    const pg = partialGains();
    for (let i = 0; i < n.left.length; i++) {
      const r = want.partials[i].ratio;
      n.left[i].frequency.setTargetAtTime(clamp(f * r, 20, 12000), t, GLIDE);
      n.right[i].frequency.setTargetAtTime(clamp(f * r + beat, 20, 12000), t, GLIDE);
      n.pgL[i].gain.setTargetAtTime(pg[i], t, RAMP);
      n.pgR[i].gain.setTargetAtTime(pg[i], t, RAMP);
    }
    const m = matrix();
    for (let i = 0; i < 4; i++) n.mix[i].gain.setTargetAtTime(m[i], t, RAMP);
  }

  function build() {
    if (nodes || stopped) return;
    if (stereoLive >= MAX_STEREO) return;
    const ctx = ready();
    if (!ctx || !stereoBus) return;
    const t = ctx.currentTime;
    const f = clamp(want.freq, 40, 3000);
    const beat = clamp(want.beat, 0, 40);
    const mono = (node) => { node.channelCount = 1; node.channelCountMode = 'explicit'; return node; };
    const sumL = mono(ctx.createGain());
    const sumR = mono(ctx.createGain());
    const merger = ctx.createChannelMerger(2);
    const left = [];
    const right = [];
    const pgL = [];
    const pgR = [];
    const pg = partialGains();
    want.partials.forEach((p, i) => {
      const a = ctx.createOscillator();
      const b = ctx.createOscillator();
      a.type = 'sine';
      b.type = 'sine';
      a.frequency.value = clamp(f * p.ratio, 20, 12000);
      b.frequency.value = clamp(f * p.ratio + beat, 20, 12000);
      const ga = ctx.createGain();
      const gb = ctx.createGain();
      ga.gain.value = pg[i];
      gb.gain.value = pg[i];
      a.connect(ga).connect(sumL);
      b.connect(gb).connect(sumR);
      left.push(a); right.push(b); pgL.push(ga); pgR.push(gb);
    });
    const mix = [0, 1, 2, 3].map((i) => {
      const g = mono(ctx.createGain());
      g.gain.setValueAtTime(0, t);          // every voice starts from silence and rises
      (i < 2 ? sumL : sumR).connect(g);
      g.connect(merger, 0, i % 2);
      return g;
    });
    merger.connect(stereoBus);
    for (const osc of [...left, ...right]) osc.start(t);
    nodes = { ctx, left, right, pgL, pgR, sumL, sumR, mix, merger };
    stereoLive += 1;
    shareStereo();
    const m = matrix();
    for (let i = 0; i < 4; i++) mix[i].gain.setTargetAtTime(m[i], t, RAMP);
  }

  function release(seconds = 0.15) {
    if (!nodes) return;
    const n = nodes;
    nodes = null;
    stereoLive = Math.max(0, stereoLive - 1);
    try {
      shareStereo();
      const t = n.ctx.currentTime;
      for (const g of n.mix) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, seconds / 5); }
      const all = [...n.left, ...n.right];
      all[0].onended = () => {
        try { for (const x of [...all, ...n.pgL, ...n.pgR, n.sumL, n.sumR, ...n.mix, n.merger]) x.disconnect(); } catch { /* gone */ }
      };
      for (const osc of all) osc.stop(t + seconds * 1.6 + 0.02);   // eight time constants: 70 dB down, no click
    } catch { /* never throws */ }
  }

  const self = {
    wake() { try { build(); } catch { /* never throws */ } },
    sleep() { release(0.12); },
    reroute() { if (nodes && want.mode === 'auto') apply(nodes.ctx.currentTime); },
  };

  const handle = {
    set(next) {
      try {
        if (stopped || !next || typeof next !== 'object') return;
        if (Number.isFinite(next.freq)) want.freq = next.freq;
        if (Number.isFinite(next.beat)) want.beat = next.beat;
        if (Number.isFinite(next.pan)) want.pan = next.pan;
        if (Number.isFinite(next.gain)) want.gain = next.gain;
        if (next.mode === 'auto' || STEREO_MODES.includes(next.mode)) want.mode = next.mode;
        if (Array.isArray(next.partials)) {
          next.partials.slice(0, want.partials.length).forEach((p, i) => {
            if (p && Number.isFinite(+p.gain)) want.partials[i].gain = clamp(+p.gain, 0, 1);
          });
        }
        if (!on) return;
        if (!nodes) build();
        if (!nodes) return;
        apply(nodes.ctx.currentTime);
      } catch { /* never throws */ }
    },
    stop() {
      if (stopped) return;
      stopped = true;
      voices.delete(self);
      const had = !!nodes;
      release(0.15);
      // A place is free: start the first stereo voice that was made past the cap.
      if (had && on) for (const v of voices) { if (v.reroute) v.wake(); if (stereoLive >= MAX_STEREO) break; }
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
  return { on, volume, context: ac ? ac.state : 'none', live, voices: voices.size, master: master ? master.gain.value : 0, stereoMode, stereoLive };
}
