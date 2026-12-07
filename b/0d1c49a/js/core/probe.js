// js/core/probe.js — a probe turns a measured value into something to hear, see and feel.
//
// The idea. A colour carries three numbers. A brightness carries one. A sound carries one value, but it has two free
// handles (how loud and how high), and stereo adds two more (left to right, and a beat between the ears). A probe
// takes what a picture measures at one point, usually f(z) and f'(z), and drives whichever of these are switched on.
//
// CONTRACT.
//   createProbe(options) -> probe
//     options.channels   { sound, colour, haptic }: each true or false (all true by default). sound may also be an
//                        object { mode, partials, gain }: mode and partials go to stereoVoice (js/core/sound.js),
//                        gain 0..1 is the probe's base loudness (default 0.55).
//     options.snap       true to snap the pitch to the house pentatonic scale (default false: a smooth glide)
//     options.band       [low, high] in Hz for the pitch (default BAND = [110, 880])
//     options.span       how many doublings of the size, each way from 1, fill the band (default 3: 1/8 to 8)
//     options.map        your own mappings. Each gets the sample s = { value, derivative, magnitude, phase, slope }
//                        (slope is |derivative|) and replaces one default:
//                          freq(s) Hz, pan(s) -1..1, beat(s) Hz, gain(s) 0..1, colour(s) CSS string,
//                          brightness(s) 0..1, haptic(s) { intensity 0..1, rate Hz }
//   probe.set(sample) -> output       feed it every frame. sample: { value, derivative, magnitude, phase }.
//                                     value and derivative are { re, im } or a number. magnitude and phase are read
//                                     off value unless you give them. Anything missing keeps its last reading.
//   probe.output                      the last output: { freq, pan, beat, gain, colour, brightness, grey,
//                                     haptic: { intensity, rate }, active }. colour and grey are CSS colour strings
//                                     to paint; grey is the brightness as a shade.
//   probe.rest()                      the finger lifted: fade the sound out, tell haptics to stop. set() wakes it.
//   probe.enable(channel, on)         switch 'sound' | 'colour' | 'haptic' while it runs
//   probe.onHaptic(cb) -> unsubscribe cb(intensity 0..1, rate in pulses a second, output). Another module does the
//                                     vibrating. Called when either number changes, and with (0, 0) on rest.
//   probe.onOutput(cb) -> unsubscribe cb(output) after every set() and rest()
//   probe.destroy()                   stop the sound and drop the listeners
//   Pure helpers, usable alone: pitchOf, panOf, beatOf, loudnessOf, colourOf, brightnessOf, greyOf, BAND, MAX_BEAT.
// Nothing here throws, and nothing sounds until the site's sound switch is on (js/core/sound.js).
//
// THE DEFAULT MAPPINGS, and why.
//   pitch       log|value|. Each doubling of the size raises the pitch by the same step, because the ear hears ratios
//               of frequency. Held to 110..880 Hz: three octaves that small speakers can play and that stay gentle.
//   loudness    steady, with a correction: low notes are played louder, high notes softer, so the pitch change does
//               not also read as a loudness change. Loudness is the caller's free handle (map.gain).
//   pan         cos(arg value): positive real to the right, negative real to the left. Equal power.
//   beat        4 * log2(1 + |derivative|) Hz, at most 20. A zero derivative gives a still tone.
//   colour      the house domain colouring (js/core/domaincolor.js), so the swatch matches the pictures.
//   brightness  the house lightness of the size: 0 at zero, 0.5 at size 1, 1 at infinity.
//   haptic      intensity = brightness, pulse rate = beat.
// Several probes mix through sound.js: at most MAX_STEREO sound at once, sharing one gain of 1/sqrt(n).
//
// RESEARCH NOTES (looked up 2026-12-06; keep the UI text inside these).
//   1. Pitch is the most used sound dimension in sonification, in a review of 179 papers and 60 projects. Space
//      (left to right) is used mostly for position and movement. Few of the mappings were ever tested on listeners.
//      Dubus and Bresin, PLOS ONE 2013: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3866150/
//   2. A binaural beat is a perceptual effect: one steady tone in each ear, a few Hz apart, is heard as one tone that
//      wavers. No beat is present in the air. It needs separate ears, so headphones. Older work puts the limit for
//      hearing it near a 1000 Hz carrier (Licklider and others, 1950), and recent tests find it weaker and less
//      regular across people than is often said. So the pitch band stops at 880 Hz and the beat at 20 Hz.
//      https://pmc.ncbi.nlm.nih.gov/articles/PMC2538436 and https://www.wikipedia.org/wiki/Binaural_beats
//   3. Claims that binaural beats entrain brain waves are not supported: of 14 EEG studies, 5 found it, 8 did not and
//      1 was mixed. Ingendoh, Posny and Heine, PLOS ONE 2023: https://pmc.ncbi.nlm.nih.gov/articles/PMC10198548
//      Reviews of memory, attention and pain report mixed results and weak evidence:
//      https://pubmed.ncbi.nlm.nih.gov/35842538/ and https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10785528/
//      THE SITE THEREFORE CLAIMS NO EFFECT ON FOCUS, MOOD, SLEEP OR LEARNING. The beat is used only as one more
//      thing to hear.
//   4. A monaural beat (two tones mixed before they reach the ear) is plain acoustics: the sum of sin(a) and sin(b)
//      is a tone whose loudness rises and falls |a - b| times a second. It works on any speaker. This is the
//      "Speaker beat" mode.
//   5. Equal loudness: at a moderate level a 110 Hz tone needs roughly 10 dB more than an 880 Hz tone to sound as
//      loud (the ISO 226 contours; from memory, not looked up this session). loudnessOf corrects about two thirds
//      of that, so no note is pushed hard.
import { stereoVoice, snapToScale } from './sound.js';
import { colorOf, lightnessOf } from './domaincolor.js';

export const BAND = Object.freeze([110, 880]);
export const MAX_BEAT = 20;
const A3 = 220;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function parts(w) {
  if (typeof w === 'number') return [w, 0];
  if (w && typeof w === 'object') return [+w.re, +w.im];
  return [NaN, NaN];
}

/** The size of a value as a pitch in Hz. Size 1 is the middle of the band; `span` doublings each way fill it. */
export function pitchOf(magnitude, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const band = Array.isArray(o.band) && o.band[0] > 0 && o.band[1] > o.band[0] ? o.band : BAND;
  const span = Number.isFinite(o.span) && o.span > 0 ? o.span : 3;
  const m = Math.abs(+magnitude);
  let u = 0.5;                                    // not a number: the middle
  if (m === 0) u = 0;
  else if (m === Infinity) u = 1;
  else if (Number.isFinite(m)) u = 0.5 + clamp(Math.log2(m), -span, span) / (2 * span);
  let f = band[0] * Math.pow(band[1] / band[0], u);
  if (o.snap) f = clamp(A3 * Math.pow(2, snapToScale(12 * Math.log2(f / A3)) / 12), band[0], band[1]);
  return f;
}

/** The angle of a value as a pan: +1 (right) along the positive real axis, -1 (left) along the negative. */
export function panOf(phase) {
  return Number.isFinite(+phase) ? clamp(Math.cos(+phase), -1, 1) : 0;
}

/** The size of a derivative as a beat rate in Hz: 0 for a flat spot, 4 Hz at slope 1, at most MAX_BEAT. */
export function beatOf(slope) {
  const d = Math.abs(+slope);
  if (Number.isNaN(d)) return 0;
  return Math.min(MAX_BEAT, 4 * Math.log2(1 + d));
}

/** A gain factor that keeps a tone about as loud as one at 311 Hz: more for low notes, less for high ones. */
export function loudnessOf(freq) {
  const f = Number.isFinite(+freq) && +freq > 0 ? +freq : 311;
  return clamp(Math.pow(311 / f, 0.5), 0.6, 1.7);
}

/** A complex value as the house domain colour, as a CSS string. */
export function colourOf(value) {
  const [re, im] = parts(value);
  if (!Number.isNaN(re) && !Number.isNaN(im) && Math.hypot(re, im) === Infinity) return 'rgb(255 255 255)';   // a pole is white
  const c = colorOf(value, [0, 0, 0], false);
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

/** A size as a brightness in 0..1: 0 at zero, 0.5 at 1, 1 at infinity. */
export function brightnessOf(magnitude) {
  const l = lightnessOf(Math.abs(+magnitude));
  return Number.isFinite(l) ? clamp(l, 0, 1) : 0.5;
}

/** A brightness in 0..1 as a grey CSS colour. */
export function greyOf(brightness) {
  const v = Math.round(255 * clamp(Number.isFinite(+brightness) ? +brightness : 0, 0, 1));
  return `rgb(${v} ${v} ${v})`;
}

export function createProbe(options) {
  const o = options && typeof options === 'object' ? options : {};
  const ch = o.channels && typeof o.channels === 'object' ? o.channels : {};
  const soundOpts = ch.sound && typeof ch.sound === 'object' ? ch.sound : {};
  const enabled = { sound: ch.sound !== false, colour: ch.colour !== false, haptic: ch.haptic !== false };
  const map = o.map && typeof o.map === 'object' ? o.map : {};
  const baseGain = Number.isFinite(soundOpts.gain) ? clamp(soundOpts.gain, 0, 1) : 0.55;
  const pitchOpts = { band: o.band, span: o.span, snap: !!o.snap };

  const sample = { value: { re: 1, im: 0 }, derivative: { re: 0, im: 0 }, magnitude: 1, phase: 0, slope: 0 };
  const output = { freq: pitchOf(1, pitchOpts), pan: 0, beat: 0, gain: 0, colour: colourOf(1), brightness: 0.5, grey: greyOf(0.5), haptic: { intensity: 0, rate: 0 }, active: false };
  const hapticSubs = new Set();
  const outputSubs = new Set();
  let voice = null;
  let dead = false;
  let sentIntensity = -1;
  let sentRate = -1;

  const use = (name, fallback) => {
    if (typeof map[name] === 'function') {
      try { const v = map[name](sample); if (v !== undefined && v !== null) return v; } catch { /* a bad mapping falls back to the default */ }
    }
    return fallback();
  };
  const num = (v, fallback) => (Number.isFinite(+v) ? +v : fallback);

  function tellHaptic(intensity, rate) {
    if (Math.abs(intensity - sentIntensity) < 0.01 && Math.abs(rate - sentRate) < 0.05) return;
    sentIntensity = intensity;
    sentRate = rate;
    for (const cb of [...hapticSubs]) { try { cb(intensity, rate, output); } catch { /* a listener must not break the probe */ } }
  }
  function tellOutput() {
    for (const cb of [...outputSubs]) { try { cb(output); } catch { /* a listener must not break the probe */ } }
  }
  function dropVoice() {
    if (voice) { try { voice.stop(); } catch { /* gone */ } voice = null; }
  }

  const probe = {
    output,
    set(next) {
      try {
        if (dead) return output;
        const n = next && typeof next === 'object' ? next : {};
        if (n.value !== undefined) {
          const [re, im] = parts(n.value);
          sample.value = { re, im };
          sample.magnitude = Math.hypot(re, im);
          sample.phase = Number.isFinite(re) && Number.isFinite(im) ? Math.atan2(im, re) : 0;
        }
        if (n.derivative !== undefined) {
          const [re, im] = parts(n.derivative);
          sample.derivative = { re, im };
          sample.slope = Math.hypot(re, im);
        }
        if (Number.isFinite(+n.magnitude) || n.magnitude === Infinity) sample.magnitude = Math.abs(+n.magnitude);
        if (Number.isFinite(+n.phase)) sample.phase = +n.phase;

        output.active = true;
        output.freq = clamp(num(use('freq', () => pitchOf(sample.magnitude, pitchOpts)), 311), 40, 3000);
        output.pan = clamp(num(use('pan', () => panOf(sample.phase)), 0), -1, 1);
        output.beat = clamp(num(use('beat', () => beatOf(sample.slope)), 0), 0, 40);
        output.gain = clamp(num(use('gain', () => baseGain), baseGain) * loudnessOf(output.freq), 0, 1);
        if (enabled.colour) {
          output.colour = String(use('colour', () => colourOf(sample.value)));
          output.brightness = clamp(num(use('brightness', () => brightnessOf(sample.magnitude)), 0.5), 0, 1);
          output.grey = greyOf(output.brightness);
        }
        if (enabled.sound) {
          if (!voice) voice = stereoVoice({ freq: output.freq, beat: output.beat, pan: output.pan, gain: output.gain, mode: soundOpts.mode, partials: soundOpts.partials });
          else voice.set({ freq: output.freq, beat: output.beat, pan: output.pan, gain: output.gain });
        }
        if (enabled.haptic) {
          const hp = use('haptic', () => ({ intensity: brightnessOf(sample.magnitude), rate: output.beat })) || {};
          output.haptic.intensity = clamp(num(hp.intensity, 0), 0, 1);
          output.haptic.rate = clamp(num(hp.rate, 0), 0, 60);
          tellHaptic(output.haptic.intensity, output.haptic.rate);
        }
        tellOutput();
      } catch { /* never throws */ }
      return output;
    },
    rest() {
      try {
        if (dead) return;
        output.active = false;
        output.gain = 0;
        output.haptic.intensity = 0;
        output.haptic.rate = 0;
        dropVoice();                      // sound.js fades it; the place is free for another probe
        tellHaptic(0, 0);
        tellOutput();
      } catch { /* never throws */ }
    },
    enable(channel, on) {
      if (!(channel in enabled)) return;
      enabled[channel] = !!on;
      if (channel === 'sound' && !on) dropVoice();
      if (channel === 'haptic' && !on) tellHaptic(0, 0);
    },
    onHaptic(cb) {
      if (typeof cb !== 'function') return () => {};
      hapticSubs.add(cb);
      return () => hapticSubs.delete(cb);
    },
    onOutput(cb) {
      if (typeof cb !== 'function') return () => {};
      outputSubs.add(cb);
      return () => outputSubs.delete(cb);
    },
    destroy() {
      if (dead) return;
      try { probe.rest(); } catch { /* never throws */ }
      dead = true;
      hapticSubs.clear();
      outputSubs.clear();
    },
  };
  return probe;
}
