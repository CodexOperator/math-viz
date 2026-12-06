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
// This first version only keeps the switch. The sound agent fills in the synthesis.

const KEY = 'mv:sound';
const subs = new Set();
let on = false;
try { on = localStorage.getItem(KEY) === 'on'; } catch { /* private mode */ }

export const isSoundOn = () => on;

export function setSoundOn(next) {
  on = !!next;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
  for (const cb of [...subs]) { try { cb(on); } catch { /* a listener must not break the switch */ } }
}

export function onSoundChange(cb) {
  subs.add(cb);
  return () => subs.delete(cb);
}

export function cue() { /* silent until the synthesis lands */ }

export function voice() {
  return { set() {}, stop() {} };
}

export function toneOf(z) {
  const r = z ? Math.hypot(z.re, z.im) : 0;
  const a = z ? Math.atan2(z.im, z.re) : 0;
  const freq = 220 * Math.pow(2, Math.max(-2, Math.min(3, Math.log2(Math.max(1e-6, r)))));
  return { freq, pan: Math.max(-1, Math.min(1, Math.cos(a))) };
}
