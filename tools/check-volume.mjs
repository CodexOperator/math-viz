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

// ---- a whole region as input
{
  const patch = { kind: 'patch', c: C(0.5, -0.25), a: 1, b: 0.5 }, disk = { kind: 'disk', c: C(0.3, 0.2), r: 1 }, ann = { kind: 'annulus', c: C(0, 0), r0: 0.5, r: 1.5 };
  ok('region areas: patch 2, disk pi, annulus 2 pi', near(M.regionArea(patch), 2) && near(M.regionArea(disk), PI) && near(M.regionArea(ann), 2 * PI));
  for (const [name, g] of [['patch', patch], ['disk', disk], ['annulus', ann]]) {
    const pts = M.sampleRegion(g, 0.1);
    ok(`${name}: every sample point lies in the region`, pts.length > 50 && pts.every((z) => M.inRegion(g, z)), `${pts.length} points`);
    const want = M.regionArea(g) / 0.01;
    ok(`${name}: about area / h^2 points`, pts.length > 0.8 * want && pts.length < 1.35 * want, `${pts.length} for ${want.toFixed(0)}`);
    let closest = Infinity;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) closest = Math.min(closest, Math.hypot(pts[i].re - pts[j].re, pts[i].im - pts[j].im));
    ok(`${name}: no two sample points crowd together`, closest > 0.07, closest.toFixed(4));
    const h = M.regionSpacing(g, 400), n = M.sampleRegion(g, h).length;
    ok(`${name}: regionSpacing aims at the asked count`, n > 300 && n < 560, `${n} for 400`);
    const edge = M.regionOutline(g, 80);
    ok(`${name}: the outline lies on the edge of the region`, edge.z.length > 80 && edge.z.every((z) => M.inRegion(g, z, 1e-9) && !M.inRegion({ ...g, a: g.a - 1e-6, b: g.b - 1e-6, r: g.r - 1e-6, r0: (g.r0 || 0) + 1e-6 }, z, 0)));
  }
  const p = M.sampleRegion(patch, 0.25);
  ok('patch: a 9 by 5 lattice with the corners in it', p.length === 45 && p.some((z) => nearC(z, C(-0.5, -0.75))) && p.some((z) => nearC(z, C(1.5, 0.25))), `${p.length}`);
  ok('disk: the centre is a sample point', M.sampleRegion(disk, 0.2).some((z) => nearC(z, disk.c)));
  ok('annulus: nothing inside the hole, two circles in the outline', M.sampleRegion(ann, 0.1).every((z) => Math.hypot(z.re, z.im) >= 0.5 - 1e-9) && Array.from(M.regionOutline(ann, 60).pen).reduce((a, b) => a + b, 0) === 2);
  ok('a circle path takes a centre', M.samplePath('circle', 0.5, 2, 64, C(1, -1)).z.every((z) => near(Math.hypot(z.re - 1, z.im + 1), 0.5, 1e-12)));
  ok('no spacing, no points', M.sampleRegion(disk, 0).length === 0 && M.sampleRegion(null, 0.1).length === 0);
}

// ---- the derivative frame
{
  const f = (id) => (z) => fn(id).values(z)[0];
  const d = (id, z) => M.derivAt(f(id), z);
  ok("(z^2)' at 1 + i = 2 + 2i", nearC(d('sq', C(1, 1)), C(2, 2), 1e-7) && d('sq', C(1, 1)).ok);
  ok("(z^3)' at i = -3", nearC(d('cube', C(0, 1)), C(-3, 0), 1e-6));
  ok("(1/z)' at 2 = -1/4", nearC(d('recip', C(2, 0)), C(-0.25, 0), 1e-7));
  ok("(e^z)' = e^z", nearC(d('exp', C(0.3, 1.1)), val('exp', C(0.3, 1.1)), 1e-6));
  ok("(sin z)' at 0 = 1, at pi/2 = 0", nearC(d('sin', C(0, 0)), C(1, 0), 1e-7) && Math.hypot(d('sin', C(PI / 2, 0)).re, d('sin', C(PI / 2, 0)).im) < 1e-7);
  ok("(Log z)' at 2i = 1/(2i) = -i/2", nearC(d('log', C(0, 2)), C(0, -0.5), 1e-7));
  ok('conj z is not complex-differentiable: ok is false', M.derivAt((z) => C(z.re, -z.im), C(0.4, 0.7)).ok === false);
  ok('across the seam of Log the derivative is not trusted', M.derivAt(f('log'), C(-1, 0)).ok === false);
  ok('no value around the point: null', M.derivAt(() => C(NaN, NaN), C(0, 0)) === null);
  ok('the slice derivative is 1 at the bottom and f\' at the top', nearC(M.sliceDeriv(C(2, 2), 0), C(1, 0)) && nearC(M.sliceDeriv(C(2, 2), 1), C(2, 2)) && nearC(M.sliceDeriv(C(2, 2), 0.5), C(1.5, 1)));
  // the slice map g_t(z) = (1 - t) z + t f(z): its derivative by differences is the slice derivative
  { const t = 0.3, z = C(0.7, -0.4), g = (q) => { const w = val('sq', q); return C((1 - t) * q.re + t * w.re, (1 - t) * q.im + t * w.im); };
    ok('the slice derivative is the derivative of (1 - t) z + t f(z)', nearC(M.derivAt(g, z), M.sliceDeriv(d('sq', z), t), 1e-7)); }
  const fr = M.frameAt(C(0, 2), 1);
  ok("frame at the top: f' = 2i turns a quarter turn and doubles", near(fr.turn, PI / 2) && near(fr.scale, 2));
  ok('frame at the bottom: no turn, scale 1', near(M.frameAt(C(0, 2), 0).turn, 0) && near(M.frameAt(C(0, 2), 0).scale, 1));
  ok("f' = -1 squashes the frame to nothing half way up", near(M.frameAt(C(-1, 0), 0.5).scale, 0, 1e-12));
}

// ---- singular points: a pole with its order, an essential singularity, a branch point
{
  const kindOf = (src, z0, rho) => { const cf = M.customFunc(src); return M.classifySingularity((z) => cf.fn.values(z)[0], z0, rho); };
  const is = (src, z0, kind, order) => { const c = kindOf(src, z0); ok(`${src} at ${z0.re}${z0.im ? ' + ' + z0.im + 'i' : ''}: ${kind}${order ? ' of order ' + order : ''}`, c.kind === kind && (!order || c.order === order), `${c.kind} ${c.order}`); return c; };
  is('1/z', C(0, 0), 'pole', 1);
  is('1/z^2', C(0, 0), 'pole', 2);
  is('1/z^5', C(0, 0), 'pole', 5);
  is('1/(z^2 + 1)^2', C(0, 1), 'pole', 2);
  is('1/sin(z)', C(0, 0), 'pole', 1);
  is('(z + 2)/(z - 0.31 - 0.47i)^3', C(0.31, 0.47), 'pole', 3);
  is('exp(1/z)', C(0, 0), 'essential');
  is('sin(1/z)', C(0, 0), 'essential');
  is('z^2 exp(1/z)', C(0, 0), 'essential');
  is('exp(1/z^2)', C(0, 0), 'essential');
  is('exp(1/(z - 1))', C(1, 0), 'essential');
  is('sqrt(z)', C(0, 0), 'branch');
  is('log(z)', C(0, 0), 'branch');
  is('1/sqrt(z)', C(0, 0), 'branch');
  is('sin(z)/z', C(0, 0), 'removable');
  is('z^2 + 1', C(0.3, 0.3), 'regular');
  { const c = kindOf('1/z^5', C(-0.012, -0.012)); ok('a rough guess is re-centred on the pole', c.kind === 'pole' && c.order === 5 && Math.hypot(c.at.re, c.at.im) < 1e-6, `${c.kind} at ${c.at.re}, ${c.at.im}`); }
  { const c = kindOf('exp(1/z)', C(0.036, 0)); ok('a rough guess is walked to the essential singularity', c.kind === 'essential' && Math.hypot(c.at.re, c.at.im) < 0.004, `${c.kind} at ${c.at.re.toFixed(4)}, ${c.at.im.toFixed(4)}`); }
  for (const f of M.VFUNCS) for (const p of f.poles) {
    const c = M.classifySingularity((z) => f.values(z)[0], p);
    ok(`preset ${f.id}: its marked point is a ${f.seam ? 'branch point' : 'simple pole'}`, f.seam ? c.kind === 'branch' : c.kind === 'pole' && c.order === 1, `${c.kind} ${c.order}`);
  }
  const marked = (src, want) => {
    const cf = M.customFunc(src);
    const sp = M.singularPoints((z) => cf.fn.values(z)[0], cf.fn.R, 56);
    ok(`singularPoints(${src}): ${want.map((w) => w[0]).join(', ') || 'none'}`, sp.points.length === want.length && want.every(([kind, at]) => sp.points.some((q) => q.kind === kind && Math.hypot(q.at.re - at.re, q.at.im - at.im) < 0.01)),
      sp.points.map((q) => `${q.kind}@${q.at.re.toFixed(3)},${q.at.im.toFixed(3)}`).join(' '));
  };
  marked('exp(1/z)', [['essential', C(0, 0)]]);
  marked('exp(1/z^2)', [['essential', C(0, 0)]]);
  marked('cos(1/z)', [['essential', C(0, 0)]]);
  marked('1/(z^2 + 1)', [['pole', C(0, 1)], ['pole', C(0, -1)]]);
  marked('exp(1/z) + 1/(z - 1)', [['essential', C(0, 0)], ['pole', C(1, 0)]]);
  marked('z^3 - z', []);
}

// ---- critical points: where f' = 0
{
  const crit = (name, f, R, want, avoid) => {
    const got = M.findCritical(f, R, 36, avoid);
    ok(`critical points of ${name}: ${want.length ? want.map((q) => `${+q.re.toFixed(3)}${q.im ? ' + ' + +q.im.toFixed(3) + 'i' : ''}`).join(', ') : 'none'}`,
      got.length === want.length && want.every((q) => got.some((z) => Math.hypot(z.re - q.re, z.im - q.im) < 1e-4)), got.map((z) => `${z.re.toFixed(4)},${z.im.toFixed(4)}`).join(' '));
  };
  const known = { sq: [C(0, 0)], cube: [C(0, 0)], recip: [], exp: [], log: [], sqrt: [], sin: [C(PI / 2, 0), C(-PI / 2, 0)], mobius: [], jouk: [C(1, 0), C(-1, 0)] };
  for (const f of M.VFUNCS) crit(f.id, (z) => f.values(z)[0], f.R, known[f.id]);
  const cf = (src) => { const c = M.customFunc(src); return [(z) => c.fn.values(z)[0], c.fn.R]; };
  crit('z^3 - 3z', ...cf('z^3 - 3z'), [C(1, 0), C(-1, 0)]);
  crit('z^2 + 1', ...cf('z^2 + 1'), [C(0, 0)]);
  crit('z^4 + 1 (a zero of order 3 of f\')', ...cf('z^4 + 1'), [C(0, 0)]);
  crit('conj z', (z) => C(z.re, -z.im), 2, []);
  crit('z exp(1/z), away from its singular point', ...cf('z*exp(1/z)'), [C(1, 0)], [C(0, 0)]);
  const z = M.newtonZero((q) => ({ v: C(q.re * q.re - q.im * q.im + 1, 2 * q.re * q.im), dv: C(2 * q.re, 2 * q.im) }), C(0.2, 0.8), 1);
  ok('newtonZero: z^2 + 1 from near i lands on i', z && nearC(z, C(0, 1), 1e-9));
  const z5 = M.newtonZero((q) => { const p2 = C(q.re * q.re - q.im * q.im, 2 * q.re * q.im), p4 = C(p2.re * p2.re - p2.im * p2.im, 2 * p2.re * p2.im); return { v: C(p4.re * q.re - p4.im * q.im, p4.re * q.im + p4.im * q.re), dv: C(5 * p4.re, 5 * p4.im) }; }, C(0.3, 0.2), 1);
  ok('newtonZero: a zero of order 5 is still reached', z5 && Math.hypot(z5.re, z5.im) < 1e-8, z5 ? `${z5.re}, ${z5.im}` : 'null');
}

// ---- a typed formula in a route
{
  const A = /^[A-Za-z0-9._~-]*$/;
  for (const src of ['z^2 + 1', 'exp(1/z) - 0.5i', '(z - 1)/(z + 1)', 'sin(z)*cos(2z)', 'Log(z)']) {
    const code = M.encodeFormula(src);
    ok(`formula ${src}: the code fits a route and decodes to the same formula`, A.test(code) && M.decodeFormula(code) === src.replace(/\s+/g, ''), code);
  }
  ok("encodeFormula: 'z^2 + 1' is z.5e2.2b1", M.encodeFormula('z^2 + 1') === 'z.5e2.2b1');
  ok('decodeFormula: not a code is null', M.decodeFormula('z^2') === null && M.decodeFormula('') === null && M.decodeFormula('a.zz') === null);
  const t = M.parseToken;
  ok('parseToken: custom~<formula>', t('custom~z.5e2.2b1').fn === 'custom' && t('custom~z.5e2.2b1').src === 'z^2+1' && t('custom~z.5e2.2b1').path === null);
  ok('parseToken: custom-disk~<formula> keeps the capitals of the formula', t('custom-disk~Log.28z.29').path === 'disk' && t('custom-disk~Log.28z.29').src === 'Log(z)');
  ok('parseToken: region inputs', t('sq-patch').path === 'patch' && t('exp-disk').path === 'disk' && t('recip-annulus').path === 'annulus' && t('recip-annulus').fn === 'recip');
  ok('parseToken: custom alone still opens the stored formula', t('custom').fn === 'custom' && t('custom').src === null && t('custom-circle').path === 'circle');
  ok('parseToken: a bad formula code is ignored', t('custom~z^2').fn === 'custom' && t('custom~z^2').src === null);
}

// ---- the shared field modules (js/field/*): the contour, the integral, its readout, the pulse and the dots.
// Both "The Function as a Fluid" and "Two Planes, One Volume" read their integrals from here.
{
  const K = await import(resolve(root, 'js/field/contour.js'));
  const G = await import(resolve(root, 'js/field/integral.js'));
  const L = await import(resolve(root, 'js/field/loop.js'));
  const U = await import(resolve(root, 'js/field/pulse.js'));
  const D = await import(resolve(root, 'js/field/drift.js'));
  const { compile } = await import(resolve(root, 'js/core/parse.js'));
  const f = (src) => compile(src).f;
  const TAU = 2 * PI;
  const recip = f('1/z'), sq = f('z^2'), lor = f('1/(z^2 + 1)');
  const unit = K.circleContour(C(0, 0), 1);
  const cases = [
    ['closed 1/z on |z| = 1 is 2 pi i', recip, unit, C(0, TAU)],
    ['closed 1/z on |z| = 1 clockwise is -2 pi i', recip, K.circleContour(C(0, 0), 1, -1), C(0, -TAU)],
    ['closed z^2 on |z| = 1 is 0', sq, unit, C(0, 0)],
    ['closed 1/z on a loop that misses the pole is 0', recip, K.circleContour(C(2, 0), 0.5), C(0, 0)],
    ['closed 1/(z^2 + 1) around i only is pi', lor, K.circleContour(C(0, 1), 0.5), C(PI, 0)],
    ['closed 1/(z^2 + 1) around -i only is -pi', lor, K.circleContour(C(0, -1), 0.5), C(-PI, 0)],
    ['closed 1/(z^2 + 1) around both poles is 0', lor, K.circleContour(C(0, 0), 2), C(0, 0)],
  ];
  const open = K.createContour(); open.setStart(C(1, 0)); open.add('line', C(0, 1));
  cases.push(['1/z along the straight path from 1 to i is i pi/2', recip, open, C(0, PI / 2)]);
  const arc = K.createContour(); arc.setStart(C(1, 0)); arc.add('arc', C(0, 1), { bulge: Math.tan(PI / 8) });
  cases.push(['1/z along the quarter circle from 1 to i is i pi/2', recip, arc, C(0, PI / 2)]);
  const bend = K.createContour(); bend.setStart(C(1, 0)); bend.add('bend', C(0, 1), { m: C(1, 1) });
  cases.push(['1/z along a bent path from 1 to i is i pi/2 (independent of the path)', recip, bend, C(0, PI / 2)]);
  cases.push(['z^2 from 1 to i is (i^3 - 1)/3', sq, open, C(-1 / 3, -1 / 3)]);
  const tri = K.createContour(); tri.setStart(C(1, -1)); tri.add('line', C(0, 1)); tri.add('line', C(-1, -1)); tri.close({ line: true });
  cases.push(['closed 1/z around a triangle about 0 is 2 pi i', recip, tri, C(0, TAU)]);
  for (const [name, fun, con, want] of cases) {
    const direct = G.integrate(fun, con), rep = L.loopReport(fun, con, { poles: fun === lor ? [C(0, 1), C(0, -1)] : fun === recip ? [C(0, 0)] : [] });
    ok('integral: ' + name, !!direct && nearC(direct, want, 1e-8), direct ? `${direct.re}, ${direct.im}` : 'null');
    ok('readout: the shared report gives the same total, and its walk ends on it', rep && rep.ok && nearC(rep.total, direct, 0) && nearC(L.sumAt(rep, 1), direct, 1e-9) && nearC(L.sumAt(rep, 0), rep.steps[0].sum, 0));
    if (con.closed) ok('readout: the residue theorem predicts the same number', !!rep.pred && nearC(rep.pred, want, 1e-8), rep.pred ? `${rep.pred.re}, ${rep.pred.im}` : 'null');
  }
  const r1 = L.loopReport(recip, unit, { poles: [C(0, 0)] });
  const lines = L.loopLines(r1, unit);
  ok('readout: the sentence of 1/z on the unit circle', lines.loop === 'around the loop:  ∮ f(z) dz = 6.283i' && lines.res.includes('2πi × (1) = 6.283i') && lines.polya.includes('circulation along the path = 0') && lines.polya.includes('flux across it = 6.283'), lines.loop + ' | ' + lines.res);
  ok('readout: an open path says "along the path"', L.loopLines(L.loopReport(recip, open), open).loop === 'along the path:  ∫ f(z) dz = 1.571i');
  ok('readout: a loop with no pole inside says so', L.loopLines(L.loopReport(recip, K.circleContour(C(2, 0), 0.5), { poles: [C(0, 0)] }), unit).res.includes('no marked pole inside'));
  ok('readout: no path, and a function with no value on the path', L.loopReport(recip, K.createContour()) === null && L.loopLines(null, unit).val === null && L.loopReport(() => C(NaN, NaN), unit).ok === false && L.loopLines({ ok: false }, unit).loop.includes('not defined'));
  ok('readout: the walk is cut where the dial stands', L.stepAt(r1, 0.5) > 0 && L.stepAt(r1, 0.5) < r1.steps.length - 1 && nearC(L.sumAt(r1, 0.5), C(0, PI), 0.2) && L.stepAt(r1, 1) === r1.steps.length - 1);
  ok('readout: dust is snapped to 0', L.snapZero(1e-9) === 0 && L.snapZero(0.5) === 0.5 && L.snapZero(1e-4, 1000) === 0);
  ok('contour: encode and decode keep the integral', nearC(G.integrate(recip, K.decodeContour(tri.encode())), C(0, TAU), 1e-6));
  ok('contour: winding of the unit circle, both ways', unit.winding(C(0.2, 0.1)) === 1 && K.circleContour(C(0, 0), 1, -1).winding(C(0, 0)) === -1 && unit.winding(C(2, 0)) === 0);

  // the pulse: shapes, the three ways to send it, and a clean start
  const ring = U.pulseShape('circle', { centre: C(0, 0), radius: 1, n: 1000 });
  ok('pulse: a ring starts on its circle', ring.length === 400 && ring.every((q) => near(Math.hypot(q.re, q.im), 1, 1e-12)));
  const disk = U.pulseShape('disk', { centre: C(1, 1), radius: 0.5, n: 500, border: 'open' });
  ok('pulse: an open disk leaves the rim out, a closed one adds it', disk.length === 500 && disk.every((q) => Math.hypot(q.re - 1, q.im - 1) < 0.5) && U.pulseShape('disk', { centre: C(1, 1), radius: 0.5, n: 500 }).filter((q) => q.rim).length === 100);
  ok('pulse: the inside of a closed path', U.pulseShape('inside', { contour: unit, n: 400, border: 'open' }).every((q) => Math.hypot(q.re, q.im) < 1.001) && U.pulseShape('contour', { contour: unit, n: 400 }).length === 200);
  const pu = U.createPulse({ max: 2000 });
  const made = pu.emit({ points: ring, mode: 'map', f: sq });
  ok('pulse: every dot of the ring is sent', made === 400 && pu.count === 400);
  for (let k = 0; k < 60; k++) pu.step(0.05, { velocity: () => null });
  let landed = [];
  pu.draw({ beginPath() {}, moveTo(x, y) { landed.push([x, y]); }, lineTo() {}, stroke() {}, set lineWidth(v) {}, set strokeStyle(v) {}, set lineCap(v) {}, set globalAlpha(v) {} }, (z) => ({ x: z.re, y: z.im }), {});
  ok('pulse: z -> f(z) lands every dot of |z| = 1 on |w| = 1 (z^2 keeps the circle)', landed.length > 0 && landed.every(([x, y]) => near(Math.hypot(x, y), 1, 1e-9)));
  pu.clear();
  ok('pulse: clear() leaves a clean picture', pu.count === 0);
  pu.emit({ points: [{ re: 1, im: 0, hue: 0 }], mode: 'flow' });
  pu.step(0.5, { velocity: () => ({ re: 0, im: 2 }) });
  landed = [];
  pu.draw({ beginPath() {}, moveTo() {}, lineTo(x, y) { landed.push([x, y]); }, stroke() {}, set lineWidth(v) {}, set strokeStyle(v) {}, set lineCap(v) {}, set globalAlpha(v) {} }, (z) => ({ x: z.re, y: z.im }), {});
  ok('pulse: a dot carried by the flow moves by velocity x time', landed.length > 0 && near(landed[0][0], 1.01, 1e-9) && near(landed[0][1], 1, 1e-9));
  ok('pulse: f\'(c) = 0 sends nothing', U.createPulse({ max: 10 }).emit({ points: ring.slice(0, 5), mode: 'deriv', centre: C(0, 0), fprime: () => C(0, 0) }) === 0);

  // the dots of the flow
  const dr = D.createDrift(200), win = { cx: 0, cy: 0, hx: 2, hy: 2 };
  dr.reset(win);
  let moved = 0, worst = 0, along = true;
  dr.step(0.02, win, (z) => ({ re: z.re, im: -z.im }), 1, (x0, y0, x1, y1, s, vx, vy) => {
    moved += 1; worst = Math.max(worst, Math.hypot(x1 - x0, y1 - y0));
    if (!(s >= 0 && s <= 1) || Math.abs((x1 - x0) * vy - (y1 - y0) * vx) > 1e-12) along = false;
  });
  ok('dots: every dot moves along its field, never faster than 0.3 half-widths a second', moved === 200 && along && worst <= 2 * 0.3 * 0.02 + 1e-12, `${moved} moved, longest ${worst}`);
  let reseeded = 0;
  dr.step(0.02, win, () => ({ re: NaN, im: NaN }), 1, () => { reseeded += 1; });
  ok('dots: a dot where the field is not a number starts again elsewhere', reseeded === 0);
}

console.log(`\ncheck-volume: ${count - failures} of ${count} passed`);
process.exit(failures ? 1 : 0);
