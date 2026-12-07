// js/xlab/ar-sense.js — the phone's motion, turned into "where am I looking" and "did I take a step".
// Pure maths: no DOM, no three.js, imports nothing. Used by js/xlab/ar.js; it imports in Node for checking.
//
//   orientationQuat(alpha, beta, gamma, screenAngle) -> [x, y, z, w]
//       The camera's rotation for a deviceorientation reading (degrees) and the screen's rotation (degrees). This is
//       the usual recipe (three.js DeviceOrientationControls): Euler angles in 'YXZ' order (beta, alpha, -gamma), then
//       a quarter turn about x so the camera looks out of the back of the phone, then the screen's own turn.
//   yawOf(q) -> radians   the compass direction (azimuth; 0 looks along -z, positive to the right) of the gaze of q
//   createStepDetector(opts) -> { push(magnitude, tMs) -> boolean, steps, reset() }
//       Feed it the size of the acceleration (m/s², gravity in or out). It returns true on the reading that is a step.
//       How: a slow average follows gravity; the rest is smoothed a little; a step is a local peak of that signal above
//       a threshold, at least `minGap` ms after the last one. The threshold rises with the recent shake, so a bumpy
//       hand does not count as walking. Step detection on the web is rough; the walk button is the reliable way.

const DEG = Math.PI / 180;

function qmul(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}

export function orientationQuat(alpha, beta, gamma, screenAngle = 0) {
  const x = (beta || 0) * DEG;
  const y = (alpha || 0) * DEG;
  const z = -(gamma || 0) * DEG;
  const c1 = Math.cos(x / 2); const s1 = Math.sin(x / 2);
  const c2 = Math.cos(y / 2); const s2 = Math.sin(y / 2);
  const c3 = Math.cos(z / 2); const s3 = Math.sin(z / 2);
  // Euler 'YXZ' to quaternion
  let q = [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 - s1 * s2 * c3,
    c1 * c2 * c3 + s1 * s2 * s3,
  ];
  q = qmul(q, [-Math.SQRT1_2, 0, 0, Math.SQRT1_2]);            // look out of the back of the phone
  const o = -(screenAngle || 0) * DEG;
  return qmul(q, [0, 0, Math.sin(o / 2), Math.cos(o / 2)]);     // the screen's own rotation
}

/** Rotate the vector v by the quaternion q. */
export function rotate(q, v) {
  const [x, y, z, w] = q;
  const ix = w * v[0] + y * v[2] - z * v[1];
  const iy = w * v[1] + z * v[0] - x * v[2];
  const iz = w * v[2] + x * v[1] - y * v[0];
  const iw = -x * v[0] - y * v[1] - z * v[2];
  return [
    ix * w + iw * -x + iy * -z - iz * -y,
    iy * w + iw * -y + iz * -x - ix * -z,
    iz * w + iw * -z + ix * -y - iy * -x,
  ];
}

export function yawOf(q) {
  const f = rotate(q, [0, 0, -1]);
  if (Math.hypot(f[0], f[2]) < 0.05) {         // looking straight up or down: use the top of the screen instead
    const u = rotate(q, [0, 1, 0]);
    const s = f[1] > 0 ? -1 : 1;
    return Math.atan2(s * u[0], -s * u[2]);
  }
  return Math.atan2(f[0], -f[2]);
}

export function createStepDetector({ minGap = 300, threshold = 1.0, noiseFactor = 2.2 } = {}) {
  let g = NaN;          // slow average: gravity (or 0 when gravity is already taken out)
  let f = 0;            // the smoothed rest
  let prev = 0;
  let prev2 = 0;
  let noise = 0;        // the recent size of the signal
  let lastT = NaN;
  let lastStep = -Infinity;
  const api = {
    steps: 0,
    reset() { g = NaN; f = 0; prev = 0; prev2 = 0; noise = 0; lastT = NaN; lastStep = -Infinity; api.steps = 0; },
    push(mag, tMs) {
      if (!Number.isFinite(mag) || !Number.isFinite(tMs)) return false;
      if (!Number.isFinite(g)) { g = mag; lastT = tMs; return false; }
      const dt = Math.min(200, Math.max(1, tMs - lastT));
      lastT = tMs;
      g += (mag - g) * (1 - Math.exp(-dt / 1000));
      f += (mag - g - f) * (1 - Math.exp(-dt / 70));
      let step = false;
      const limit = Math.max(threshold, noiseFactor * noise);
      // prev was a local peak if it is above both neighbours
      if (prev > limit && prev >= prev2 && prev > f && tMs - lastStep >= minGap) {
        step = true;
        lastStep = tMs;
        api.steps++;
      }
      // the noise floor follows the signal slowly, and only between steps, so a steady walk does not raise it
      if (tMs - lastStep > 1200) noise += (Math.abs(f) - noise) * (1 - Math.exp(-dt / 1500));
      else noise += (0 - noise) * (1 - Math.exp(-dt / 3000));
      prev2 = prev;
      prev = f;
      return step;
    },
  };
  return api;
}
