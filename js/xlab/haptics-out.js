// js/xlab/haptics-out.js — the output layer for touch feedback: one small API, three ways to deliver it.
// No UI here. js/xlab/haptics.js re-exports the public names, so other stations import from there.
//
// HOW TO USE IT FROM A STATION
//   import { hapticTick, hapticPulse } from '../xlab/haptics.js';
//   hapticTick()                     one tick now. hapticTick(strength01) for a weaker or stronger one (default 0.6).
//   hapticPulse(intensity01, rateHz) a steady train of pulses: how strong (0..1) and how many a second. Call it as often
//                                    as the value changes; it only updates the train. hapticPulse(0, 0) or hapticStop()
//                                    ends it. The train also ends by itself when the page is hidden.
//   hapticCaps()                     what this device can do -> { backend, vibrate, switchTick, ios, mac, touch, line }
//                                    `line` is a plain sentence for the page ("This device: vibration yes." ...).
//   onHaptic(cb)                     cb({ kind: 'pulse' | 'tick', strength }) on every pulse and tick, whatever the
//                                    backend: draw a ring with it. Returns unsubscribe().
//   Call them only after the reader has touched or clicked something: browsers ignore vibration before that.
//   None of these throws, and all are silent no-ops where nothing can be delivered.
//   createHaptics({ output }) makes a separate instance with the same methods (tick, pulse, stop, on, setOutput,
//   release) when a page wants its own on/off switch; the names above are one shared instance.
//
// THE THREE BACKENDS, chosen by hapticCaps().backend
//   'vibrate'  navigator.vibrate(ms). A pulse is one short buzz (6 to 30 ms by intensity, at most 25 a second).
//   'switch'   iPhone only: toggle a hidden <input type="checkbox" switch> through its <label>; Safari plays the system
//              tick for a switch. At most 8 ticks a second. It may do nothing (see below); nothing can detect that.
//   'none'     nothing to shake: listeners still get every pulse (the ring), and js/core/sound.js cue('tick') clicks
//              softly, which is silent unless the reader turned the site's sound on. The 'switch' backend clicks too,
//              because it may be doing nothing.
//
// PLATFORM FACTS (looked up 2026-12-06; they change, so check again before relying on them)
//   navigator.vibrate
//     - Chrome and other Chromium browsers on Android: yes. Needs a user gesture first.
//     - Safari on iPhone, iPad and Mac: no, in every version up to 27.x. Firefox removed it (desktop 129+, and Firefox
//       for Android lists no support). (https://caniuse.com/vibration, read 2026-12-06.)
//     - Desktop Chrome has the function but a computer has no motor, so it does nothing. That is why this file asks
//       for a touch screen as well before it believes in vibration.
//     - An MDN data issue claimed "vibrate works on iOS Safari now"; it was closed 2026-03-04 when the reporter found
//       the page used the switch trick below, not navigator.vibrate
//       (https://github.com/mdn/browser-compat-data/issues/29166).
//   The iOS switch tick
//     - Safari 17.4 added <input type="checkbox" switch>, and toggling it plays a haptic tick (WebKit change de5133,
//       December 2023: https://lists.webkit.org/pipermail/webkit-changes/2023-December/294748.html). A script can
//       toggle it by clicking its label, which is how libraries such as ios-haptics work.
//     - WebKit bug 285120 (filed 2024-12-23, fixed 2025-01-03): the haptic "should require user activation"
//       (https://bugs.webkit.org/show_bug.cgi?id=285120). So it must follow a tap; a finger drag alone may not count.
//     - The ios-haptics README says the trick "only works on ios 17.4 to 26.4, as apple patched it in ios 26.5"
//       (https://unpkg.com/ios-haptics@3.1.1/README.md, read 2026-12-06). Other third-party pages repeat this; Apple's
//       own release notes do not mention it, so treat it as likely, not certain. A real switch that the reader
//       toggles with a finger still ticks.
//     - Net: on a current iPhone (26.5 or later) expect NO tick from a script. This file still tries, and says so.
//   Mac trackpads
//     - There is no web API for the trackpad's Taptic Engine. Safari's Force Touch events (webkitmouseforcedown and
//       friends) only report pressure (https://developer.mozilla.org/en-US/docs/Web/API/Force_Touch_events); the
//       haptic itself is reachable only by native code (NSHapticFeedbackManager). An Apple forum question about it
//       has no answer (https://developer.apple.com/forums/thread/744893). So: a web page cannot make a Mac trackpad tap.
//   Not tested on real hardware by the author: whether the switch tick still fires on a given iOS version, and how
//   the vibration feels on a given Android phone.
import { cue } from '../core/sound.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const MAX_RATE = { vibrate: 25, switch: 8, none: 30 };

let capsCache = null;

/** What this device can do. Works out once; safe in Node (everything false). */
export function hapticCaps() {
  if (capsCache) return capsCache;
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const ua = nav ? String(nav.userAgent || '') : '';
  const touch = !!nav && (nav.maxTouchPoints || 0) > 0;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch);      // iPadOS calls itself a Mac
  const mac = /Macintosh|Mac OS X/.test(ua) && !ios;
  const vibrate = !!nav && typeof nav.vibrate === 'function' && touch;
  // Safari's own version (Version/26.4). Other iOS browsers do not say, so they are "maybe".
  let switchTick = false;
  if (ios && !vibrate) {
    const m = /Version\/(\d+)(?:\.(\d+))?/.exec(ua);
    const v = m ? parseInt(m[1], 10) + (parseInt(m[2] || '0', 10) / 100) : NaN;
    if (!Number.isFinite(v)) switchTick = 'maybe';
    else if (v < 17.04) switchTick = false;
    else switchTick = v >= 26.05 ? 'unlikely' : 'likely';
  }
  const backend = vibrate ? 'vibrate' : switchTick ? 'switch' : 'none';
  let line;
  if (vibrate) line = 'This device: vibration yes.';
  else if (ios && switchTick === 'likely') line = 'This device: vibration no. Safari on an iPhone has no vibration call, so each tick is borrowed from a hidden switch control. It is small, and at most 8 a second.';
  else if (ios && switchTick) line = 'This device: vibration no. Safari on an iPhone has no vibration call. A trick with a hidden switch control gave a small tick on iOS 17.4 to 26.4, and Apple closed it in 26.5. It is still tried here. If you feel nothing, watch the ring.';
  else if (ios) line = 'This device: vibration no. This version of Safari has no way to make a tick. Watch the ring.';
  else if (mac) line = 'This device: vibration no. A web page cannot drive a Mac trackpad’s tap motor. Watch the ring instead.';
  else if (touch) line = 'This device: vibration no. This browser has no vibration call. Watch the ring instead.';
  else line = 'This device: vibration no. A computer has no vibration motor a web page can reach. Watch the ring instead.';
  capsCache = Object.freeze({ backend, vibrate, switchTick, ios, mac, touch, line });
  return capsCache;
}

/** A separate set of the same controls. `output: false` keeps it visual only until setOutput(true). */
export function createHaptics({ output = true } = {}) {
  const subs = new Set();
  let out = !!output;
  let intensity = 0;
  let rate = 0;
  let timer = 0;
  let nextAt = 0;
  let lastSwitch = 0;
  let label = null;          // the hidden switch, made on the first tick that needs it
  let hooked = false;

  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function emit(kind, strength) {
    for (const cb of subs) { try { cb({ kind, strength }); } catch { /* a listener's problem */ } }
  }
  function switchTick() {
    const t = now();
    if (t - lastSwitch < 1000 / MAX_RATE.switch) return;
    lastSwitch = t;
    try {
      if (!label) {
        label = document.createElement('label');
        label.setAttribute('aria-hidden', 'true');
        label.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('switch', '');
        input.tabIndex = -1;
        label.append(input);
        document.body.append(label);
      }
      const had = document.activeElement;
      label.click();
      // Clicking a label can move the keyboard focus to its control: put it back where the reader had it.
      if (had && document.activeElement !== had && typeof had.focus === 'function') had.focus({ preventScroll: true });
    } catch { /* no DOM */ }
  }
  function deliver(kind, strength, ms) {
    emit(kind, strength);
    if (!out) return;
    const caps = hapticCaps();
    try {
      if (caps.backend === 'vibrate') navigator.vibrate(ms);
      else {
        if (caps.backend === 'switch') switchTick();
        cue('tick', { gain: 0.35 + 0.65 * strength, pitch: kind === 'tick' ? 5 : 0 });
      }
    } catch { /* never throws */ }
  }
  function fire() {
    timer = 0;
    if (!(rate > 0) || !(intensity > 0)) return;
    const period = 1000 / rate;
    deliver('pulse', intensity, Math.round(clamp(6 + 24 * intensity, 4, period * 0.5)));
    nextAt = now() + period;
    timer = setTimeout(fire, period);
  }
  function hook() {
    if (hooked || typeof document === 'undefined') return;
    hooked = true;
    document.addEventListener('visibilitychange', onHide);
  }
  function onHide() { if (document.hidden) api.stop(); }

  const api = {
    tick(strength = 0.6) {
      const s = clamp(Number.isFinite(strength) ? strength : 0.6, 0, 1);
      deliver('tick', s, Math.round(12 + 48 * s));
      if (timer) {                       // a tick replaces the buzz in progress: let the train pick up after it
        clearTimeout(timer);
        nextAt = now() + Math.max(90, 1000 / rate);
        timer = setTimeout(fire, nextAt - now());
      }
    },
    pulse(intensity01, rateHz) {
      const cap = MAX_RATE[hapticCaps().backend] || 30;
      intensity = clamp(Number.isFinite(intensity01) ? intensity01 : 0, 0, 1);
      rate = clamp(Number.isFinite(rateHz) ? rateHz : 0, 0, cap);
      if (!(rate > 0) || !(intensity > 0)) { api.stop(); return; }
      hook();
      const period = 1000 / rate;
      if (!timer) fire();
      else if (nextAt - now() > period) {     // the train got faster: do not wait out the old, slower gap
        clearTimeout(timer);
        nextAt = now() + period;
        timer = setTimeout(fire, period);
      }
    },
    stop() {
      intensity = 0;
      rate = 0;
      if (timer) { clearTimeout(timer); timer = 0; }
      try { if (out && hapticCaps().backend === 'vibrate') navigator.vibrate(0); } catch { /* fine */ }
    },
    on(cb) { subs.add(cb); return () => subs.delete(cb); },
    setOutput(on) { out = !!on; },      // call stop() first if a buzz in progress should end too
    get output() { return out; },
    get running() { return !!timer; },
    /** Stop, forget the listeners and remove the hidden switch. */
    release() {
      api.stop();
      subs.clear();
      if (label) { label.remove(); label = null; }
      if (hooked) { document.removeEventListener('visibilitychange', onHide); hooked = false; }
    },
  };
  return api;
}

let shared = null;
const one = () => shared || (shared = createHaptics());

export function hapticTick(strength01) { one().tick(strength01); }
export function hapticPulse(intensity01, rateHz) { one().pulse(intensity01, rateHz); }
export function hapticStop() { if (shared) shared.stop(); }
export function onHaptic(cb) { return one().on(cb); }
