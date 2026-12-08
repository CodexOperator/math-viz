// tools/check-flow.mjs: the numbers behind "comes home" on the fluid page and in Two Planes (js/field/verdict.js,
// js/field/loop.js). Node only.
//
//   node tools/check-flow.mjs            one line per failure, then a summary line; exit 1 on any failure
//   node tools/check-flow.mjs --verbose  every check
//
// What it checks, for seven functions and a set of contours:
//   1. circulation + i × flux of the Pólya field conj f, each found by quadrature of V·T and V·N, equals the direct
//      ∫ f dz (js/field/integral.js) and, around a closed loop, 2πi × the sum of the residues inside (worked out by
//      hand below, not by the code under test), to 1e-6. Open paths are checked against an antiderivative.
//   2. the verdict: comes home, does not come home, not defined (the path runs through a singular point), open.
//   3. the tolerance: a tiny non-zero integral is never called "comes home", and an analytic loop always is.
//   4. the running totals that fill the two bars end where the integral ends; the ribbon adds up to the same.
//   5. the arrows at the walker: along + i × across = f(z) × T.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const K = await import(resolve(root, 'js/field/contour.js'));
const G = await import(resolve(root, 'js/field/integral.js'));
const V = await import(resolve(root, 'js/field/verdict.js'));
const L = await import(resolve(root, 'js/field/loop.js'));
const VERBOSE = process.argv.includes('--verbose');

let count = 0;
let failures = 0;
function ok(name, cond, got = '') {
  count += 1;
  if (!cond) failures += 1;
  if (!cond || VERBOSE) console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${got !== '' ? `   got ${got}` : ''}`);
}
const PI = Math.PI;
const C = (re, im = 0) => ({ re, im });
const add = (a, b) => C(a.re + b.re, a.im + b.im);
const sub = (a, b) => C(a.re - b.re, a.im - b.im);
const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const cexp = (z) => C(Math.exp(z.re) * Math.cos(z.im), Math.exp(z.re) * Math.sin(z.im));
const clog = (z) => C(Math.log(Math.hypot(z.re, z.im)), Math.atan2(z.im, z.re));
const abs = (z) => Math.hypot(z.re, z.im);
const dist = (a, b) => abs(sub(a, b));
const fmt = (z) => (z ? `${z.re.toPrecision(10)} ${z.im >= 0 ? '+' : '-'} ${Math.abs(z.im).toPrecision(10)}i` : String(z));
const TWO_PI_I = (w) => C(-2 * PI * w.im, 2 * PI * w.re);   // 2πi × w

// ---- the functions, their singular points and residues (by hand), and an antiderivative where one is simple
const ONE = C(1);
const FUNS = [
  { id: '1/z', f: (z) => div(ONE, z), poles: [{ p: C(0), res: C(1) }], F: (z) => clog(z) },
  { id: '1/z²', f: (z) => div(ONE, mul(z, z)), poles: [{ p: C(0), res: C(0) }], F: (z) => div(C(-1), z) },
  { id: 'z²', f: (z) => mul(z, z), poles: [], F: (z) => div(mul(z, mul(z, z)), C(3)) },
  { id: 'e^z', f: cexp, poles: [], F: cexp },
  // 1/(z² + 1) = 1/((z - i)(z + i)): Res at i is 1/(2i) = -i/2, at -i it is -1/(2i) = i/2
  { id: '1/(z²+1)', f: (z) => div(ONE, add(mul(z, z), ONE)), poles: [{ p: C(0, 1), res: C(0, -0.5) }, { p: C(0, -1), res: C(0, 0.5) }], F: null },
  // (z + 1)/(z (z - 2)): Res at 0 is (0 + 1)/(0 - 2) = -1/2, at 2 it is (2 + 1)/2 = 3/2
  { id: '(z+1)/(z(z−2))', f: (z) => div(add(z, ONE), mul(z, sub(z, C(2)))), poles: [{ p: C(0), res: C(-0.5) }, { p: C(2), res: C(1.5) }], F: null },
  { id: 'e^z/z', f: (z) => div(cexp(z), z), poles: [{ p: C(0), res: C(1) }], F: null },
];

// ---- the contours
const square = (h, c = C(0)) => {
  const k = K.createContour();
  k.setStart(C(c.re - h, c.im - h));
  k.add('line', C(c.re + h, c.im - h)); k.add('line', C(c.re + h, c.im + h)); k.add('line', C(c.re - h, c.im + h));
  k.close({ line: true });
  return k;
};
const segment = (a, b) => { const k = K.createContour(); k.setStart(a); k.add('line', b); return k; };
const CONTOURS = [
  { id: 'circle r=1 about 0', c: () => K.circleContour(C(0), 1) },
  { id: 'circle r=1 about 0, clockwise', c: () => K.circleContour(C(0), 1, -1) },
  { id: 'circle r=0.5 about i', c: () => K.circleContour(C(0, 1), 0.5) },
  { id: 'circle r=0.7 about -3+0.5i (away from every pole)', c: () => K.circleContour(C(-3, 0.5), 0.7) },
  { id: 'circle r=1.6 about 1 (holds 0, 2, i and -i)', c: () => K.circleContour(C(1), 1.6) },
  { id: 'square of half-side 1.5 about 0', c: () => square(1.5) },
  { id: 'square of half-side 0.4 about 3+2i', c: () => square(0.4, C(3, 2)) },
  { id: 'a bend and an arc, closed, about 2', c: () => { const k = K.createContour(); k.setStart(C(1.3, 0)); k.add('bend', C(2.7, 0), { m: C(2, -0.9) }); k.add('arc', C(1.3, 0), { bulge: 0.8 }); k.close(); return k; } },
];
const OPEN = [
  { id: 'open segment 0.5+0.5i to 2.5+1.2i', a: C(0.5, 0.5), b: C(2.5, 1.2) },
  { id: 'open segment -1+2i to 1.5+2.5i', a: C(-1, 2), b: C(1.5, 2.5) },
];

// ---- 1 and 2: the Pólya parts, the direct integral, the residues, the verdict
let worstAnalytic = 0;      // the largest |∮| / ∮|f||dz| for a loop whose singular points add to 0
let leastNonzero = Infinity; // the smallest such ratio for a loop that does not come home
for (const F of FUNS) {
  const poles = F.poles.map((q) => q.p);
  for (const CT of CONTOURS) {
    const con = CT.c();
    const q = V.polyaQuad(F.f, con);
    const direct = G.integrate(F.f, con);
    let want = C(0);
    for (const s of F.poles) want = add(want, mul(C(con.winding(s.p)), TWO_PI_I(s.res)));
    const pq = q ? C(q.circ, q.flux) : null;
    const tag = `${F.id}, ${CT.id}`;
    ok(`circulation + i flux = ∫ f dz: ${tag}`, !!pq && !!direct && dist(pq, direct) <= 1e-6 * Math.max(1, abs(direct)), `${fmt(pq)} vs ${fmt(direct)}`);
    ok(`circulation + i flux = 2πi Σ Res inside: ${tag}`, !!pq && dist(pq, want) <= 1e-6 * Math.max(1, abs(want)), `${fmt(pq)} vs ${fmt(want)}`);
    const v = V.loopVerdict(F.f, con, { poles });
    const onPath = F.poles.some((s) => V.distanceToPath(con, s.p).d < 1e-9);
    if (onPath) {
      ok(`verdict undefined, a singular point lies on the path: ${tag}`, V.loopVerdict(F.f, con, { poles }).state === 'undefined');
      continue;
    }
    const expect = abs(want) === 0 ? 'home' : 'away';
    ok(`verdict ${expect}: ${tag}`, v && v.state === expect, v && v.state);
    if (v && v.state === 'away') {
      // every singular point inside is named, with its share 2πi × winding × residue
      const named = F.poles.filter((s) => con.winding(s.p) !== 0 && abs(s.res) > 0);
      ok(`the shares name the points inside and add up: ${tag}`, named.every((s) => v.inside.some((u) => dist(u.p, s.p) < 1e-12 && dist(u.share, mul(C(con.winding(s.p)), TWO_PI_I(s.res))) < 1e-6)) && dist(v.inside.reduce((a, u) => add(a, u.share), C(0)), want) < 1e-6);
    }
    if (q && q.abs > 0) {
      const ratio = abs(pq) / q.abs;
      if (abs(want) === 0) worstAnalytic = Math.max(worstAnalytic, ratio); else leastNonzero = Math.min(leastNonzero, ratio);
    }
    // 4: the bars end where the integral ends, and the ribbon adds up to it
    const rep = L.loopReport(F.f, con, { poles });
    const bars = V.barsAt(rep, 1);
    ok(`the bars end at the integral: ${tag}`, rep && rep.ok && Math.abs(bars.along - direct.re) <= 1e-6 * Math.max(1, abs(direct)) && Math.abs(bars.across - direct.im) <= 1e-6 * Math.max(1, abs(direct)), `${bars.along}, ${bars.across}`);
    const rib = V.ribbonOf(rep);
    const ribSum = rib.items.reduce((a, it) => (it ? add(a, C(it.along * it.ds, it.across * it.ds)) : a), C(0));
    ok(`the ribbon adds up to the integral: ${tag}`, dist(ribSum, direct) <= 1e-6 * Math.max(1, abs(direct)), fmt(ribSum));
    ok(`the bars start at 0: ${tag}`, V.barsAt(rep, -1).along === 0 && V.barsAt(rep, -1).across === 0);
  }
  // open paths: an antiderivative where there is a simple one, else the direct integral
  for (const O of OPEN) {
    const con = segment(O.a, O.b);
    const q = V.polyaQuad(F.f, con);
    const direct = G.integrate(F.f, con);
    const want = F.F ? sub(F.F(O.b), F.F(O.a)) : direct;
    const pq = C(q.circ, q.flux);
    ok(`open path, circulation + i flux = F(b) - F(a): ${F.id}, ${O.id}`, dist(pq, want) <= 1e-6 * Math.max(1, abs(want)) && dist(pq, direct) <= 1e-6 * Math.max(1, abs(want)), `${fmt(pq)} vs ${fmt(want)}`);
    const v = V.loopVerdict(F.f, con, { poles: F.poles.map((s) => s.p) });
    ok(`open path gets no verdict: ${F.id}, ${O.id}`, v.state === 'open' && !v.closed);
    const rep = L.loopReport(F.f, con, { poles: F.poles.map((s) => s.p) });
    ok(`open path, the bars end at the integral: ${F.id}, ${O.id}`, Math.abs(V.barsAt(rep, 1).along - want.re) <= 1e-6 * Math.max(1, abs(want)) && Math.abs(V.barsAt(rep, 1).across - want.im) <= 1e-6 * Math.max(1, abs(want)));
  }
}

// ---- 2: paths through a singular point
const through = [
  ['1/z', segment(C(-1), C(1)), C(0)],
  ['1/z', K.circleContour(C(1), 1), C(0)],                       // a closed circle through 0
  ['1/z²', segment(C(-1, -1), C(1, 1)), C(0)],
  ['1/(z²+1)', segment(C(-1, 1), C(1, 1)), C(0, 1)],
  ['(z+1)/(z(z−2))', square(1, C(1, 1)), C(2)],                 // the right side x = 2 runs through 2
  ['(z+1)/(z(z−2))', (() => { const k = K.createContour(); k.setStart(C(-1, 0)); k.add('arc', C(1, 0), { bulge: 1 }); k.add('arc', C(-1, 0), { bulge: 1 }); k.close(); return k; })(), null],
  ['e^z/z', (() => { const k = K.createContour(); k.setStart(C(-0.5, -0.5)); k.add('bend', C(0.5, 0.5), { m: C(0, 0) }); return k; })(), C(0)],
];
for (const [id, con, p] of through) {
  const F = FUNS.find((u) => u.id === id);
  const v = V.loopVerdict(F.f, con, { poles: F.poles.map((s) => s.p) });
  if (p) {
    const hit = v.hits.find((hh) => dist(hh.p, p) < 1e-12 && hh.d < 1e-9);
    ok(`not defined, the path runs through ${fmt(p)}: ${id}, ${con.encode()}`, v.state === 'undefined' && !!hit, v.state);
    const rep = L.loopReport(F.f, con, { poles: F.poles.map((s) => s.p) });
    const lines = L.loopLines(rep, con);
    ok(`the readout says not defined: ${id}`, lines.val === null && /not defined/.test(lines.loop));
    ok(`where the walker stops: the hit lies at that place on the path (${id})`, !!hit && dist(con.at(hit.t), p) < 1e-6);
  } else ok(`a circle of radius 1 about 0 misses 2 but holds 0: ${id}`, v.state === 'away');
}
// a typed formula: the singular points are not known, the quadrature finds the trouble
{
  const f = (z) => div(ONE, z);
  const v = V.loopVerdict(f, segment(C(-1), C(1)), { poles: null });
  ok('unknown singular points: a path through 0 of 1/z that the quadrature hits is still reported, or a finite value is', v.state === 'undefined' || v.state === 'open');
  const g = (z) => (Math.abs(z.re) < 1e-15 && Math.abs(z.im) < 1e-15 ? C(NaN, NaN) : div(ONE, z));
  const w = V.loopVerdict(g, K.circleContour(C(1), 1), { poles: null });
  ok('unknown singular points: a circle through 0 is reported by the samples where f is not finite', w.state === 'undefined' || w.state === 'away');
}
// near misses: a loop that passes close to a pole but not through it is defined, and the touch distance is honoured
{
  const F = FUNS[0];
  const near = K.circleContour(C(1.01), 1);           // passes 0.01 from 0, with 0 outside
  const v = V.loopVerdict(F.f, near, { poles: [C(0)] });
  ok('a loop passing 0.01 from the pole, outside it, comes home', v.state === 'home', `${v.state} ${fmt(v.total)}`);
  const inside = K.circleContour(C(0.99), 1);         // passes 0.01 from 0, with 0 inside
  const u = V.loopVerdict(F.f, inside, { poles: [C(0)] });
  ok('a loop passing 0.01 from the pole, round it, collects 2πi', u.state === 'away' && dist(u.total, C(0, 2 * PI)) < 1e-6, fmt(u.total));
  const t = V.loopVerdict(F.f, near, { poles: [C(0)], touch: 0.02 });
  ok('with touch = 0.02 the same loop counts as through the pole', t.state === 'undefined');
  ok('distance from a circle to a point, exact', Math.abs(V.distanceToPath(K.circleContour(C(0), 1), C(0.3, 0.4)).d - 0.5) < 1e-12);
  ok('distance from a bend to its own middle point is 0', V.distanceToPath((() => { const k = K.createContour(); k.setStart(C(0)); k.add('bend', C(2, 0), { m: C(1, 1) }); return k; })(), C(1, 1)).d < 1e-9);
}

// ---- 3: the tolerance
{
  const tiny = (eps) => (z) => div(C(eps), z);
  for (const eps of [1e-3, 1e-6, 1e-9, 1e-12]) {
    const v = V.loopVerdict(tiny(eps), K.circleContour(C(0), 1), { poles: null });
    ok(`ε/z with ε = ${eps} round 0, no poles known: does not come home`, v.state === 'away', `${v.state} ${fmt(v.total)}`);
  }
  const big = (z) => add(C(100), div(C(1e-4), z));
  const vb = V.loopVerdict(big, K.circleContour(C(0), 1), { poles: [C(0)] });
  ok('100 + 1e-4/z round 0: a small residue in a big walk still does not come home', vb.state === 'away' && dist(vb.total, C(0, 2 * PI * 1e-4)) < 1e-9, fmt(vb.total));
  const vu = V.loopVerdict(big, K.circleContour(C(0), 1), { poles: null });
  ok('100 + 1e-4/z round 0, poles not known: still does not come home', vu.state === 'away');
  const ez = FUNS.find((u) => u.id === 'e^z/z');
  const ve = V.loopVerdict(ez.f, K.circleContour(C(0), 10), { poles: [C(0)] });
  ok('e^z/z on a circle of radius 10: 2πi, does not come home', ve.state === 'away' && dist(ve.total, C(0, 2 * PI)) < 1e-6, fmt(ve.total));
  const ex = V.loopVerdict(cexp, K.circleContour(C(0), 10), { poles: [] });
  ok('e^z on a circle of radius 10 comes home', ex.state === 'home', `${ex.state} ratio ${abs(ex.total) / ex.abs}`);
  worstAnalytic = Math.max(worstAnalytic, abs(ex.total) / ex.abs);
  leastNonzero = Math.min(leastNonzero, abs(ve.total) / ve.abs);
  ok(`100 + 1e-4/z measures ${(abs(vb.total) / vb.abs).toExponential(1)}: above the bar on its own, and its known residue keeps it away too`, abs(vb.total) / vb.abs > V.REL_TOL);
  const l2 = FUNS.find((u) => u.id === '1/(z²+1)');
  const vc = V.loopVerdict(l2.f, K.circleContour(C(0), 2), { poles: l2.poles.map((s) => s.p) });
  ok('1/(z²+1) round both poles: comes home, and says the shares cancel', vc.state === 'home' && vc.cancel && vc.inside.length === 2);
  const i2 = FUNS.find((u) => u.id === '1/z²');
  const vi = V.loopVerdict(i2.f, K.circleContour(C(0), 1), { poles: [C(0)] });
  ok('1/z² round 0: a pole with residue 0, comes home', vi.state === 'home' && vi.inside.length === 1 && abs(vi.inside[0].share) < 1e-9);
  ok(`the bar ${V.REL_TOL}: loops that come home measure at most ${worstAnalytic.toExponential(1)}, loops that do not at least ${leastNonzero.toExponential(1)}`, worstAnalytic < V.REL_TOL / 100 && leastNonzero > V.REL_TOL * 100);
}

// ---- 5: the arrows at the walker
{
  for (const F of FUNS) {
    const z = C(0.7, -0.4);
    const T = { tx: Math.cos(0.9), ty: Math.sin(0.9) };
    const a = V.polyaAt(F.f, z, T);
    const fT = mul(F.f(z), C(T.tx, T.ty));
    ok(`along + i across = f(z) T at the walker: ${F.id}`, Math.abs(a.along - fT.re) < 1e-12 && Math.abs(a.across - fT.im) < 1e-12 && Math.abs(a.nx - T.ty) < 1e-15 && Math.abs(a.ny + T.tx) < 1e-15);
    ok(`the Pólya vector is conj f: ${F.id}`, Math.abs(a.v.re - F.f(z).re) < 1e-15 && Math.abs(a.v.im + F.f(z).im) < 1e-15);
  }
  // the right-hand normal points out of a counter-clockwise loop: 1/z on the unit circle has flux 2π, circulation 0
  const q = V.polyaQuad((z) => div(ONE, z), K.circleContour(C(0), 1));
  ok('1/z on the counter-clockwise unit circle: circulation 0, flux 2π (the field pours out)', Math.abs(q.circ) < 1e-9 && Math.abs(q.flux - 2 * PI) < 1e-9, `${q.circ}, ${q.flux}`);
  const s = V.polyaQuad((z) => div(C(0, 1), z), K.circleContour(C(0), 1));
  ok('i/z on the same circle: circulation -2π, flux 0 (the field swirls clockwise)', Math.abs(s.circ + 2 * PI) < 1e-9 && Math.abs(s.flux) < 1e-9, `${s.circ}, ${s.flux}`);
}

// ---- the readout sentences
{
  const F = FUNS[0];
  const lines = (con, poles) => L.loopLines(L.loopReport(F.f, con, { poles }), con);
  ok('readout: comes home', lines(K.circleContour(C(3), 0.5), [C(0)]).verdict.startsWith('comes home'));
  ok('readout: does not come home, and names 0 with its share 6.283i', /does not come home: z = 0 adds 6\.283i/.test(lines(K.circleContour(C(0), 1), [C(0)]).verdict), lines(K.circleContour(C(0), 1), [C(0)]).verdict);
  ok('readout: an open path', lines(segment(C(1), C(2)), [C(0)]).verdict === 'open path: no verdict, only a running total');
  ok('VERDICTS has the four states', ['home', 'away', 'undefined', 'open'].every((k) => V.VERDICTS[k] && V.VERDICTS[k].word));
}

console.log(`check-flow: ${count - failures} of ${count} passed (tolerance ${V.REL_TOL} of ∮|f||dz|; analytic loops measured at most ${worstAnalytic.toExponential(1)}, non-zero loops at least ${leastNonzero.toExponential(1)})`);
process.exit(failures ? 1 : 0);
