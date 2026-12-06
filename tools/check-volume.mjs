// tools/check-volume.mjs: known values for the pure helpers of "Two Planes, One Volume" (js/volume/maths.js).
// Usage: node tools/check-volume.mjs [--quiet]
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const M = await import(resolve(root, 'js/volume/maths.js'));
const QUIET = process.argv.includes('--quiet');
const PI = Math.PI;
let failures = 0, count = 0;
function ok(name, cond, got = '') {
  count += 1;
  if (!cond) failures += 1;
  if (!cond || !QUIET) console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${got !== '' ? '   got ' + got : ''}`);
}
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const nearC = (a, b, eps = 1e-9) => near(a.re, b.re, eps) && near(a.im, b.im, eps);
const C = (re, im = 0) => ({ re, im });
const fn = (id) => M.vfuncById(id);
const val = (id, z, b = 0) => fn(id).values(z)[b];
const breaks = (img) => Array.from(img.brk.slice(0, -1)).reduce((s, v) => s + v, 0);
const wind = (img) => M.winding(img.w, img.brk.slice(0, -1), true);

// ---- the catalogue: every function of the brief, with known values
ok('nine presets', M.VFUNCS.length === 9 && ['sq', 'cube', 'recip', 'exp', 'log', 'sqrt', 'sin', 'mobius', 'jouk'].every((id) => fn(id)));
ok('z^2 at 1 + 2i = -3 + 4i', nearC(val('sq', C(1, 2)), C(-3, 4)));
ok('z^3 at i = -i', nearC(val('cube', C(0, 1)), C(0, -1)));
ok('1/z at 2i = -i/2', nearC(val('recip', C(0, 2)), C(0, -0.5)));
ok('e^(i pi) = -1', nearC(val('exp', C(0, PI)), C(-1, 0), 1e-12));
ok('Log(-1) = i pi', nearC(val('log', C(-1, 0)), C(0, PI)));
ok('Log(e i) = 1 + i pi/2', nearC(val('log', C(0, Math.E)), C(1, PI / 2)));
ok('sqrt(-4) = 2i, other root -2i', nearC(val('sqrt', C(-4, 0)), C(0, 2)) && nearC(val('sqrt', C(-4, 0), 1), C(0, -2)));
ok('sqrt(2i) = 1 + i', nearC(val('sqrt', C(0, 2)), C(1, 1)));
ok('both roots square back to z', (() => { const z = C(-0.7, 1.3); return [0, 1].every((b) => { const s = val('sqrt', z, b); return nearC(C(s.re * s.re - s.im * s.im, 2 * s.re * s.im), z, 1e-12); }); })());
ok('sin(pi/2) = 1', nearC(val('sin', C(PI / 2, 0)), C(1, 0)));
ok('sin(i) = i sinh 1', nearC(val('sin', C(0, 1)), C(0, Math.sinh(1))));
ok('(z-1)/(z+1) at 1 = 0, at i = i', nearC(val('mobius', C(1, 0)), C(0, 0)) && nearC(val('mobius', C(0, 1)), C(0, 1)));
ok('z + 1/z at i = 0, at 2 = 2.5', nearC(val('jouk', C(0, 1)), C(0, 0)) && nearC(val('jouk', C(2, 0)), C(2.5, 0)));
ok('every preset opens with a probe and a path inside its window', M.VFUNCS.every((f) => Math.abs(f.probe.re) <= f.R && Math.abs(f.probe.im) <= f.R && M.PATH_KINDS.includes(f.path.kind)));

// ---- path sampling
{
  const p = M.samplePath('circle', 1.5, 2, 240);
  ok('circle: 241 samples, closed, on |z| = 1.5', p.z.length === 241 && p.closed && p.z.every((z) => near(Math.hypot(z.re, z.im), 1.5, 1e-12)));
  ok('circle: starts and ends at r, quarter way is ir', nearC(p.z[0], C(1.5, 0)) && nearC(p.z[240], C(1.5, 0)) && nearC(p.z[60], C(0, 1.5), 1e-12));
  const v = M.samplePath('vline', 0.5, 3.5, 100);
  ok('vertical line: x = 0.5, y from -R to R', v.z.every((z) => z.re === 0.5) && near(v.z[0].im, -3.5) && near(v.z[100].im, 3.5) && !v.closed);
  const h = M.samplePath('hline', -1, 2, 100);
  ok('horizontal line: y = -1', h.z.every((z) => z.im === -1) && near(h.z[0].re, -2) && near(h.z[100].re, 2));
  const r = M.samplePath('ray', 45, 2, 100);
  ok('ray: on the angle, out to the corner of the window', r.z.every((z) => near(Math.atan2(z.im, z.re), PI / 4, 1e-12)) && nearC(r.z[100], C(2, 2), 1e-12) && Math.hypot(r.z[0].re, r.z[0].im) > 0);
  const s = M.samplePath('spiral', 2, 2, 200);
  ok('spiral: two turns, radius grows', near(s.z[200].im, 0, 1e-9) && s.z[200].re > 0 && s.z.every((z, i) => i === 0 || Math.hypot(z.re, z.im) > Math.hypot(s.z[i - 1].re, s.z[i - 1].im)));
  const q = M.samplePath('square', 1, 2, 240);
  const has = (c) => q.z.some((z) => nearC(z, c, 1e-12));
  ok('unit square: corners 0, 1, 1 + i, i, closed, perimeter 4', q.closed && has(C(0, 0)) && has(C(1, 0)) && has(C(1, 1)) && has(C(0, 1)) && nearC(q.z[0], q.z[q.z.length - 1])
    && near(q.z.slice(1).reduce((L, z, i) => L + Math.hypot(z.re - q.z[i].re, z.im - q.z[i].im), 0), 4, 1e-9));
  const g = M.samplePath('grid', 2, 2, 240);
  const pens = Array.from(g.pen).reduce((a, b) => a + b, 0);
  ok('grid: 18 lines, pen up between them', pens === 18 && g.z.length === 18 * 41, `${pens} pens, ${g.z.length} points`);
  ok('resampleArc: even steps along an L', (() => { const o = M.resampleArc([C(0, 0), C(2, 0), C(2, 2)], 8); return o.length === 9 && nearC(o[4], C(2, 0)) && nearC(o[2], C(1, 0)) && nearC(o[8], C(2, 2)); })());
  ok('resampleArc: a single point gives nothing', M.resampleArc([C(1, 1), C(1, 1)], 8).length === 0);
  ok('pointAt: half way round the circle is -r', nearC(M.pointAt(p, 0.5), C(-1.5, 0), 1e-9));
  const area = (zs) => zs.slice(1).reduce((A, b, i) => A + (zs[i].re * b.im - b.re * zs[i].im) / 2, 0);
  ok('the closed presets run counterclockwise: the circle encloses +pi r^2, the square +s^2', near(area(M.samplePath('circle', 1.5, 2, 2000).z), PI * 2.25, 1e-4) && near(area(M.samplePath('square', 0.7, 2, 240).z), 0.49, 1e-12));
  ok('the spiral turns counterclockwise, the ray leaves 0 at its angle', (() => { const sp = M.samplePath('spiral', 1, 2, 200).z; const ry = M.samplePath('ray', -135, 2, 50).z; return sp[50].im > 0 && sp[150].im < 0 && near(Math.atan2(ry[50].im, ry[50].re), -3 * PI / 4, 1e-12) && nearC(ry[50], C(-2, -2), 1e-12); })());
  ok('a tiny or absent sample count still gives a finite path', ['circle', 'vline', 'hline', 'ray', 'spiral', 'square', 'grid'].every((kind) => [0, 1, -3, 2.5].every((n) => { const q = M.samplePath(kind, 1, 2, n); return q.z.length >= 9 && q.pen.length === q.z.length && q.z.every((z) => Number.isFinite(z.re) && Number.isFinite(z.im)); })));
}

// ---- image paths
{
  const p = M.samplePath('circle', 1.2, 2, 240);
  const sq = M.imageOf(fn('sq'), p)[0];
  ok('z^2 of |z| = 1.2: on |w| = 1.44, no break', sq.w.every((w) => near(Math.hypot(w.re, w.im), 1.44, 1e-12)) && breaks(sq) === 0);
  ok('z^2 of a circle winds twice', wind(sq) === 2, wind(sq));
  ok('z^3 of a circle winds three times', wind(M.imageOf(fn('cube'), p)[0]) === 3);
  ok('1/z of a circle winds once, clockwise', wind(M.imageOf(fn('recip'), p)[0]) === -1);
  ok('e^z of a circle does not go around 0', wind(M.imageOf(fn('exp'), p)[0]) === 0);
  const jk = M.imageOf(fn('jouk'), M.samplePath('circle', 2, 2.5, 240))[0];
  ok('z + 1/z of |z| = 2: the ellipse with half-axes 2.5 and 1.5', jk.w.every((w) => near((w.re / 2.5) ** 2 + (w.im / 1.5) ** 2, 1, 1e-12)));
  const j1 = M.imageOf(fn('jouk'), M.samplePath('circle', 1, 2.5, 240))[0];
  ok('z + 1/z of the unit circle: the segment [-2, 2]', j1.w.every((w) => near(w.im, 0, 1e-12) && Math.abs(w.re) <= 2 + 1e-12));

  const line = M.samplePath('vline', 1, 2, 240);
  const rl = M.imageOf(fn('recip'), line)[0];
  ok('1/z of the line x = 1: the circle |w - 1/2| = 1/2', rl.w.every((w) => near(Math.hypot(w.re - 0.5, w.im), 0.5, 1e-12)) && breaks(rl) === 0);
  const through0 = M.imageOf(fn('recip'), M.samplePath('hline', 0, 2, 240))[0];
  ok('1/z along the real axis: broken at the pole', breaks(through0) >= 1 && breaks(through0) <= 2, breaks(through0));

  const ev = M.imageOf(fn('exp'), M.samplePath('vline', 0.5, 3.5, 240))[0];
  ok('e^z of x = 0.5: the circle of radius e^0.5', ev.w.every((w) => near(Math.hypot(w.re, w.im), Math.exp(0.5), 1e-12)) && breaks(ev) === 0);
  const eh = M.imageOf(fn('exp'), M.samplePath('hline', 1, 3.5, 240))[0];
  ok('e^z of y = 1: a ray at angle 1', eh.w.every((w) => near(Math.atan2(w.im, w.re), 1, 1e-12)) && breaks(eh) === 0);

  const sh = M.imageOf(fn('sin'), M.samplePath('hline', 1, 3.5, 240))[0];
  ok('sin z of y = 1: the ellipse with half-axes cosh 1, sinh 1', sh.w.every((w) => near((w.re / Math.cosh(1)) ** 2 + (w.im / Math.sinh(1)) ** 2, 1, 1e-12)) && breaks(sh) === 0);
  const mo = M.imageOf(fn('mobius'), M.samplePath('vline', 0, 3, 240))[0];
  ok('(z-1)/(z+1) of the imaginary axis: on the unit circle', mo.w.every((w) => near(Math.hypot(w.re, w.im), 1, 1e-12)) && breaks(mo) === 0);
  const mc = M.imageOf(fn('mobius'), M.samplePath('circle', 1, 3, 240))[0];
  ok('(z-1)/(z+1) of the unit circle: on the imaginary axis, broken at the pole -1', mc.w.filter(M.finiteC).every((w) => near(w.re, 0, 1e-9)) && breaks(mc) >= 1 && breaks(mc) <= 2, breaks(mc));
}

// ---- branches
{
  const p = M.samplePath('circle', 1.5, 2, 240);
  const [pr, other] = M.imageOf(fn('sqrt'), p);
  ok('sqrt of a circle: two values', !!pr && !!other);
  ok('principal root stays in Re w >= 0', pr.w.every((w) => w.re >= -1e-12));
  ok('principal root breaks once, at the seam (sample 120)', breaks(pr) === 1 && (pr.brk[119] === 1 || pr.brk[120] === 1), `${breaks(pr)} breaks`);
  ok('the other root breaks at the same place', breaks(other) === 1 && Array.from(other.brk).every((v, i) => v === pr.brk[i]));
  ok('across the seam the principal root lands where the other root was', (() => {
    const i = pr.brk[119] ? 119 : 120;
    return Math.hypot(pr.w[i + 1].re - other.w[i].re, pr.w[i + 1].im - other.w[i].im) < 0.05;
  })());
  ok('a broken image has no winding number', wind(pr) === null);
  const lg = M.imageOf(fn('log'), p)[0];
  ok('Log of |z| = 1.5: the segment u = ln 1.5, -pi < v <= pi', lg.w.every((w) => near(w.re, Math.log(1.5), 1e-12) && w.im > -PI - 1e-12 && w.im <= PI + 1e-12));
  ok('Log breaks once, at the seam, and jumps by 2 pi', (() => {
    if (breaks(lg) !== 1) return false;
    const i = lg.brk[119] ? 119 : 120;
    return near(Math.abs(lg.w[i + 1].im - lg.w[i].im), 2 * PI, 0.06);
  })(), `${breaks(lg)} breaks`);
  const ray = M.imageOf(fn('log'), M.samplePath('ray', 60, 3.5, 200))[0];
  ok('Log of the ray at 60 degrees: the line v = pi/3, no break', ray.w.every((w) => near(w.im, PI / 3, 1e-12)) && breaks(ray) === 0);
  const up = M.imageOf(fn('sqrt'), M.samplePath('hline', 1, 2, 240))[0];
  ok('sqrt along y = 1 (never crosses the seam): no break', breaks(up) === 0);

  ok('isJump: none for z^2', M.isJump((z) => fn('sq').values(z)[0], C(1, -0.1), C(1, 0.1)) === false);
  ok('isJump: a cut for sqrt across the negative real axis', M.isJump((z) => fn('sqrt').values(z)[0], C(-1, -0.01), C(-1, 0.01)) === 'cut');
  ok('isJump: none for sqrt across the positive real axis', M.isJump((z) => fn('sqrt').values(z)[0], C(1, -0.4), C(1, 0.4)) === false);
  ok('isJump: a pole for 1/z across 0', M.isJump((z) => fn('recip').values(z)[0], C(-0.01, 0), C(0.011, 0)) === 'pole');
  ok('isJump: none for a fast but smooth map', M.isJump((z) => fn('exp').values(z)[0], C(3, 0), C(3, 0.3)) === false);
}

// ---- rays, speed, seams, links
{
  ok('rayPoint: starts at z, ends at w, half way between', (() => {
    const z = C(1, 2), w = C(-3, 4);
    const a = M.rayPoint(z, w, 0), b = M.rayPoint(z, w, 1), m = M.rayPoint(z, w, 0.5);
    return a[0] === 1 && a[1] === 2 && a[2] === 0 && b[0] === -3 && b[1] === 4 && b[2] === 1 && m[0] === -1 && m[1] === 3 && m[2] === 0.5;
  })());
  const p = M.samplePath('circle', 1.2, 2, 240);
  const sq = M.imageOf(fn('sq'), p)[0];
  ok('stretch of z^2 on |z| = 1.2 is |2z| = 2.4', near(M.stretchAt(p, sq, 30), 2.4, 1e-3), M.stretchAt(p, sq, 30));
  const line = M.samplePath('hline', 0.5, 2, 240);
  const cu = M.imageOf(fn('cube'), line)[0];
  const fast = M.fastestOf(line, cu);
  ok('z^3 along y = 0.5 is fastest at an end of the line, |3 z^2| = 12.75', (fast.i <= 1 || fast.i >= 239) && near(fast.stretch, 12.75, 0.2), `${fast.i}, ${fast.stretch}`);
  const vl = M.samplePath('vline', 1, 2, 240);
  const f2 = M.fastestOf(vl, M.imageOf(fn('recip'), vl)[0]);
  ok('1/z along x = 1 is fastest at z = 1 (closest to the pole)', f2.i === 120 && near(f2.stretch, 1, 1e-3), `${f2.i}, ${f2.stretch}`);

  const s = M.findSeams((z) => fn('sqrt').values(z)[0], 2, 48);
  ok('findSeams(sqrt): a cut along the negative real axis, nowhere else', s.cuts.length >= 20 && s.cuts.every((c) => Math.abs(c.im) < 1e-3 && c.re < 0), `${s.cuts.length} points`);
  const l = M.findSeams((z) => fn('log').values(z)[0], 3.5, 48);
  ok('findSeams(Log): the same cut', l.cuts.length >= 20 && l.cuts.every((c) => Math.abs(c.im) < 1e-3 && c.re < 0), `${l.cuts.length} points`);
  const r = M.findSeams((z) => fn('recip').values(z)[0], 2, 48);
  ok('findSeams(1/z): one pole at 0, no cut', r.poles.length === 1 && Math.hypot(r.poles[0].re, r.poles[0].im) < 0.1 && r.cuts.length === 0, `${r.poles.length} poles, ${r.cuts.length} cut points`);
  const e = M.findSeams((z) => fn('sq').values(z)[0], 2, 48);
  ok('findSeams(z^2): nothing', e.cuts.length === 0 && e.poles.length === 0);

  const c = M.customFunc('sqrt(z^2 + 1)');
  ok('custom sqrt(z^2 + 1) compiles; value at 0 is 1', c.ok && nearC(c.fn.values(C(0, 0))[0], C(1, 0)));
  const cs = M.findSeams((z) => c.fn.values(z)[0], 2.5, 48);
  ok('its cuts lie on the imaginary axis beyond +-i', cs.cuts.length >= 8 && cs.cuts.every((q) => Math.abs(q.re) < 1e-3 && Math.abs(q.im) > 1 - 1e-3), `${cs.cuts.length} points`);
  ok('custom: a bad formula gives a message, not an exception', M.customFunc('z +* 2').ok === false && M.customFunc('').ok === false);

  // big is not a pole: an entire function has none, however large it gets in the corners of the window
  for (const src of ['z^10', 'exp(5z)', 'exp(10z)', 'e^(z^3)', 'z^12 - 1']) {
    const cf = M.customFunc(src);
    const fs = M.findSeams((z) => cf.fn.values(z)[0], cf.fn.R, 56);
    ok(`findSeams(${src}): entire, so no pole and no cut`, fs.poles.length === 0 && fs.cuts.length === 0, `${fs.poles.length} poles, ${fs.cuts.length} cut points`);
  }
  // and small is still a pole: the residue does not matter, nor the order
  const polesOf = (src, want) => {
    const cf = M.customFunc(src);
    const fs = M.findSeams((z) => cf.fn.values(z)[0], cf.fn.R, 56);
    ok(`findSeams(${src}): ${want.length} pole${want.length === 1 ? '' : 's'}, no cut`, fs.cuts.length === 0 && fs.poles.length === want.length
      && want.every((q) => fs.poles.some((got) => Math.hypot(got.re - q.re, got.im - q.im) < 0.03)), `${fs.poles.length} poles: ${fs.poles.map((q) => `${q.re.toFixed(3)}+${q.im.toFixed(3)}i`).join(' ')}`);
  };
  polesOf('0.1/z', [C(0, 0)]);
  polesOf('1/(1000z)', [C(0, 0)]);
  polesOf('1e5/z', [C(0, 0)]);
  polesOf('1/z^5', [C(0, 0)]);
  polesOf('1/(z^2 + 1)^2', [C(0, 1), C(0, -1)]);
  polesOf('1/(z - 0.31 - 0.47i)^3', [C(0.31, 0.47)]);
  polesOf('1/(z^12 - 1)', Array.from({ length: 12 }, (_, k) => C(Math.cos(PI * k / 6), Math.sin(PI * k / 6))));
  ok('isJump: a value off the map is a pole for a picture, not for a caller that takes any number', M.isJump((z) => C(3e6 * z.re, 0), C(1, 0), C(1.01, 0)) === 'pole'
    && M.isJump((z) => C(3e6 * z.re, 0), C(1, 0), C(1.01, 0), 0.2, (w) => Number.isFinite(w.re) && Number.isFinite(w.im)) === false);

  const t = M.parseToken;
  ok('parseToken: sq', t('sq').fn === 'sq' && t('sq').path === null);
  ok('parseToken: exp-grid, sqrt-circle, recip-line', t('exp-grid').path === 'grid' && t('sqrt-circle').fn === 'sqrt' && t('recip-line').path === 'vline');
  ok('parseToken: sq-flight', t('sq-flight').fn === 'sq' && t('sq-flight').path === 'flight');
  ok('parseToken: a catalogue function without a preset opens as a typed formula', t('linear-i').fn === 'custom' && t('linear-i').src === 'iz - 2i' && t('cbrt-circle').src === 'z^(1/3)' && t('cbrt-circle').path === 'circle');
  ok('parseToken: nonsense', t('nope').fn === null && t('').fn === null && t(null).fn === null);
  ok('parseToken: a name that only Object.prototype knows is not a path', t('sq-constructor').fn === null && t('sq-constructor').path === null && t('__proto__').path === null && t('constructor').path === null && t('sq-toString').fn === null);
}

console.log(`\ncheck-volume: ${count - failures} of ${count} passed`);
process.exit(failures ? 1 : 0);
