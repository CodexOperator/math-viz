// js/motion/scenes/steps-integrals.js — step pictures for contour integrals, drawn from the step's own path and
// integrand: the integral accumulating along the path (path-int) and |f| against arc length under the box M × L (ml-area).
// Why these pictures: docs/research/step-pictures.md.
import { defScene } from '../scene.js';
import { seg, ramp, ease, add, sub, scl, abs, mix, num, cnum, memo, fit, upTo } from '../util.js';
import { fnOf, makePath, integrate, runningTotal, modulusAlong, windingOf } from './steps-lib.js';

const K = 240;
const sampleOf = (path, n = 200) => { const out = []; for (let i = 0; i <= n; i++) out.push(path.at(i / n)); return out; };

// Everything path-int shows for a preset. tools/check-moments.mjs reads `value`, `value2`, `outerValue` and `inside`.
export function pathIntData(p) {
  return memo('path-int', p, () => {
    const F = fnOf(p.fn);
    const one = (spec) => {
      const path = makePath(spec);
      return { path, run: runningTotal(F.f, path, K), value: integrate(F.f, path), pts: sampleOf(path) };
    };
    const a = one(p.path);
    const b = p.path2 ? one(p.path2) : null;
    const outer = p.outer ? makePath(p.outer) : null;
    const outerPts = outer ? sampleOf(outer, 240) : null;
    // A point counts as inside the loop that the problem names: the outer one when the walked loop is a slid copy.
    const loop = outer && outer.closed ? outerPts : a.path.closed ? a.pts : null;
    const poles = (p.poles || []).map((z) => ({ z, inside: loop ? windingOf(loop, z) !== 0 : null }));
    return { F, a, b, outer, outerPts, poles, value: a.value, value2: b ? b.value : null, outerValue: outer ? integrate(F.f, outer, 8000) : null };
  });
}

function arrowsAlong(g, path, o, n = 3) {
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const z = path.at(u), v = path.vel(u);
    const s = (9 / g.unit) / Math.max(abs(v), 1e-9);
    g.arrow(sub(z, scl(v, s)), add(z, scl(v, s)), { ...o, width: 0.01, head: 9 });
  }
}

const pathInt = defScene({
  id: 'path-int', title: 'Walk the path and add up f(z) dz', duration: 8.5, panels: 2,
  beats: [[0, 'the path, its start and its direction'], [1.4, 'mark where the integrand is not analytic'], [2.6, 'walk the path and add up f(z) dz'], [7, 'the total']],
  defaults: { fn: 'z', path: [['arc', [0, 0], 1, 0, 2 * Math.PI]], path2: null, outer: null, poles: [], exact: null, say: '', exact2: null, say2: '', names: ['', ''] },
  presets: {
    // ∮ dz/z once round the unit circle.
    unit: { fn: 'inv', poles: [[0, 0]], exact: [0, 2 * Math.PI], say: '2πi' },
  },
  draw(g, t, p) {
    const D = pathIntData(p);
    const u = ramp(t, 2.6, 7);
    const all = [...D.a.pts, ...(D.b ? D.b.pts : []), ...(D.outerPts || []), ...D.poles.map((q) => q.z)];
    g.panel(0, 2, fit(all, 1.3, 0.6), 'z').axes();
    if (D.outer) { g.path(D.outerPts, { color: 'seam', width: 1.6, dash: [5, 4] }); arrowsAlong(g, D.outer, { color: 'seam' }, 2); }
    const drawPath = (S, col, name) => {
      g.path(S.pts, { color: col, width: 1.6, alpha: 0.45 });
      arrowsAlong(g, S.path, { color: col, alpha: 0.8 });
      g.path(upTo(S.pts, u), { color: col, width: 3.2 });
      g.dot(S.path.start, { color: col, r: 3.5, alpha: 0.7 });
      if (name) g.label(S.path.at(0.5), name, { color: col, size: 11 });
    };
    drawPath(D.a, 'input', p.names[0]);
    if (D.b) drawPath(D.b, 'polar', p.names[1]);
    if (!D.a.path.closed) {
      g.label(D.a.path.start, cnum(D.a.path.start), { color: 'text', size: 11, dy: 16 });
      g.label(D.a.path.end, cnum(D.a.path.end), { color: 'text', size: 11 });
      g.dot(D.a.path.end, { color: 'text', r: 3 });
    }
    // The singular points, and the distance that decides inside or outside when the loop is one circle.
    const loopSpec = p.outer || p.path;
    const circle = loopSpec.length === 1 && loopSpec[0][0] === 'arc' ? loopSpec[0] : null;
    const show = seg(t, 1.4, 2.2);
    for (const q of D.poles) {
      g.cross(q.z, { color: q.inside ? 'bad' : 'seam' });
      if (show > 0 && q.inside !== null) {
        if (circle && t < 2.6) {
          const d = abs(sub(q.z, circle[1]));
          g.line(circle[1], mix(circle[1], q.z, show), { color: 'cart', width: 1.6, dash: [3, 3] });
          g.label(q.z, `${num(d)} ${d < circle[2] ? '<' : '>'} ${num(circle[2])}: ${q.inside ? 'inside' : 'outside'}`, { color: q.inside ? 'bad' : 'muted', size: 11 });
        } else g.label(q.z, q.inside ? 'inside' : 'outside', { color: q.inside ? 'bad' : 'muted', size: 11 });
      }
    }
    if (circle && show > 0 && t < 2.6 && D.poles.length) g.cross(circle[1], { color: 'seam', size: 4, width: 1.6 });
    const walker = (S, col) => {
      const z = S.path.at(u);
      if (u > 0 && u < 1) { const v = S.path.vel(u); g.arrow(z, add(z, scl(v, (34 / g.unit) / Math.max(abs(v), 1e-9))), { color: 'output', width: 2 }); }
      g.dot(z, { color: col, r: 5 });
    };
    walker(D.a, 'input');
    if (D.b) walker(D.b, 'polar');
    g.note(0, 1, `f(z) = ${D.F.tex}`, { color: 'text' });

    const ends = [[0, 0], ...D.a.run.tot, ...(D.b ? D.b.run.tot : [])];
    if (p.exact) ends.push(p.exact);
    if (p.exact2) ends.push(p.exact2);
    g.panel(1, 2, fit(ends, 1.3, 0.25), 'the total so far').axes();
    g.dot([0, 0], { color: 'seam', r: 3 });
    const total = (S, col) => {
      const cut = upTo(S.run.tot, u);
      g.path(cut, { color: col, width: 2.6 });
      const end = cut[cut.length - 1];
      g.dot(end, { color: col, r: 5 });
      return end;
    };
    const e1 = total(D.a, D.b ? 'input' : 'output');
    const e2 = D.b ? total(D.b, 'polar') : null;
    if (t >= 7) {
      if (p.exact) g.ring(p.exact, { color: 'input', r: 9 });
      if (p.exact2) g.ring(p.exact2, { color: 'input', r: 9 });
      g.note(0, D.b ? 0.86 : 1, `${p.names[0] ? `${p.names[0]}: ` : ''}total ${cnum(D.value, 3)}${p.say ? `  =  ${p.say}` : ''}`, { color: D.b ? 'input' : 'output' });
      if (D.b) g.note(0, 1, `${p.names[1] ? `${p.names[1]}: ` : ''}total ${cnum(D.value2, 3)}${p.say2 ? `  =  ${p.say2}` : ''}`, { color: 'polar' });
    } else {
      g.note(0, D.b ? 0.86 : 1, `total so far ${cnum(e1)}`, { color: D.b ? 'input' : 'output' });
      if (e2) g.note(0, 1, `total so far ${cnum(e2)}`, { color: 'polar' });
    }
  },
  focusAt(t, p) { const D = pathIntData(p); return { at: D.a.path.at(ramp(t, 2.6, 7)), r: fit(D.a.pts, 1.3, 0.6).r * 0.6, panel: 0 }; },
});

// Everything ml-area shows. tools/check-moments.mjs checks max ≤ M and |∫ f dz| ≤ ∫|f||dz| ≤ ML.
export function mlAreaData(p) {
  return memo('ml-area', p, () => {
    const F = fnOf(p.fn);
    const path = makePath(p.path);
    const mod = modulusAlong(F.f, path);
    return { F, path, curve: sampleOf(path), graph: mod.pts, area: mod.area, max: mod.max, L: path.L, value: integrate(F.f, path) };
  });
}

const mlArea = defScene({
  id: 'ml-area', title: 'ML: the area under |f| fits in the box M by L', duration: 8, panels: 2,
  beats: [[0, 'walk the path and read the height |f(z)|'], [3.6, 'no height is above M'], [5, 'the area under |f| fits in the box M by L'], [6.5, 'three numbers, in order']],
  defaults: { fn: 'zp1', path: [['arc', [0, 0], 1, 0, 2 * Math.PI]], M: 2, Msay: '2', Lsay: '2π', anchors: [] },
  presets: {
    // |∮ (z + 1) dz| ≤ 4π on the unit circle: |z + 1| ≤ 2, L = 2π.
    unitPlusOne: { anchors: [[-1, 0]] },
  },
  draw(g, t, p) {
    const D = mlAreaData(p);
    const u = ease(ramp(t, 0, 3.4));
    const z = D.path.at(u);
    g.panel(0, 2, fit([...D.curve, ...p.anchors], 1.35, 0.6), 'z').axes();
    g.path(D.curve, { color: 'input', width: 1.6, alpha: 0.5 });
    g.path(upTo(D.curve, u), { color: 'input', width: 3.2 });
    for (const a of p.anchors) { g.cross(a, { color: 'seam', size: 4, width: 1.8 }); g.line(a, z, { color: 'cart', width: 1.8 }); g.label(mix(a, z, 0.5), num(abs(sub(z, a))), { color: 'cart', size: 11 }); }
    g.dot(z, { color: 'input', r: 5 });
    const h = abs(D.F.f(z));
    g.label(z, `|f| = ${num(h, 3)}`, { color: 'cart' });
    g.note(0, 1, `f(z) = ${D.F.tex},  length L = ${p.Lsay} = ${num(D.L, 3)}`, { color: 'text' });

    const top = Math.max(p.M, D.max) * 1.3;
    g.panel(1, 2, { x: [0, D.L], y: [0, top] }, '|f(z)| against distance walked').axes({ imag: false });
    const sNow = D.L * u;
    const gpts = D.graph.filter((q) => q[0] <= sNow + 1e-9);
    if (gpts.length > 1) {
      g.path([[gpts[0][0], 0], ...gpts, [gpts[gpts.length - 1][0], 0]], { close: true, fill: 'cart', fillAlpha: 0.25, width: 0 });
      g.path(gpts, { color: 'cart', width: 2.6 });
    }
    g.dot([sNow, h], { color: 'cart', r: 4.5 });
    const m = seg(t, 3.6, 4.6);
    if (m > 0) {
      g.line([0, p.M], [D.L * m, p.M], { color: 'polar', width: 2.4 });
      g.label([0, p.M], `M = ${p.Msay}`, { color: 'polar', dx: 6, dy: -6 });
    }
    const b = seg(t, 5, 6);
    if (b > 0) g.path([[0, 0], [0, p.M], [D.L, p.M], [D.L, 0]], { close: true, color: 'polar', width: 1.6, alpha: b, fill: 'polar', fillAlpha: 0.1 * b });
    if (t >= 6.5) {
      g.note(0, 0.76, `|∫ f dz| = ${num(abs(D.value), 3)}`, { color: 'output' });
      g.note(0, 0.88, `≤ area under |f| = ${num(D.area, 3)}`, { color: 'cart' });
      g.note(0, 1, `≤ ML = ${num(p.M * D.L, 3)}`, { color: 'polar' });
    } else if (t >= 5) g.note(0, 1, `box: M × L = ${num(p.M * D.L, 3)}`, { color: 'polar' });
  },
  focusAt(t, p) { const D = mlAreaData(p); return { at: D.path.at(ease(ramp(t, 0, 3.4))), r: fit(D.curve, 1.35, 0.6).r * 0.6, panel: 0 }; },
});

// ---------------------------------------------------------------- two-cuts: the proof that two nested loops give the same integral
// C₂ is the circle |z − 0.4| = 2, C₁ the circle |z| = 0.8 inside it, and f = e^z/z is singular only at 0, inside C₁.
// Two cuts along the real axis split the region between the loops into an upper piece and a lower piece.
const PI = Math.PI;
const CUTS = {
  fn: 'expOverZ',
  c1: [['arc', [0, 0], 0.8, 0, 2 * PI]],
  c2: [['arc', [0.4, 0], 2, 0, 2 * PI]],
  k1: [['arc', [0.4, 0], 2, 0, PI], ['seg', [-1.6, 0], [-0.8, 0]], ['arc', [0, 0], 0.8, PI, 0], ['seg', [0.8, 0], [2.4, 0]]],
  k2: [['arc', [0.4, 0], 2, PI, 2 * PI], ['seg', [2.4, 0], [0.8, 0]], ['arc', [0, 0], 0.8, 0, -PI], ['seg', [-0.8, 0], [-1.6, 0]]],
};
// tools/check-moments.mjs reads this: both pieces give 0, and the two loops give the same number.
export function twoCutsData() {
  return memo('two-cuts', CUTS, () => {
    const F = fnOf(CUTS.fn);
    const mk = (spec) => { const path = makePath(spec); return { path, pts: sampleOf(path, 240), run: runningTotal(F.f, path, K), value: integrate(F.f, path) }; };
    return { F, c1: mk(CUTS.c1), c2: mk(CUTS.c2), k1: mk(CUTS.k1), k2: mk(CUTS.k2) };
  });
}
const twoCuts = defScene({
  id: 'two-cuts', title: 'Two nested loops give the same integral', duration: 9, panels: 2,
  beats: [[0, 'two loops, one inside the other; f is singular only inside the small one'], [1.2, 'join the loops by two cuts'], [2.4, 'the upper piece K₁: nothing singular inside it'], [4.8, 'the lower piece K₂: nothing singular inside it'], [7.2, 'add the two: each cut is walked both ways and cancels']],
  defaults: {},
  presets: { plain: {} },
  draw(g, t) {
    const D = twoCutsData();
    const u1 = ramp(t, 2.4, 4.6), u2 = ramp(t, 4.8, 7), cut = seg(t, 1.2, 2.2), gone = seg(t, 7.2, 8.2);
    g.panel(0, 2, { c: [0.4, 0], r: 2.5 }, 'z').axes({ ticks: false });
    g.path(D.c2.pts, { color: 'seam', width: 1.6 });
    g.path(D.c1.pts, { color: 'seam', width: 1.6 });
    g.cross([0, 0], { color: 'bad' });
    g.label([0.4, 2], 'C₂', { color: 'muted', dy: -6 });
    g.label([0, 0.8], 'C₁', { color: 'muted', dy: -6 });
    if (cut > 0) {
      const a = (1 - gone) * cut;
      g.line([0.8, 0], [0.8 + 1.6 * cut, 0], { color: 'cart', width: 2.4, alpha: a, dash: [5, 4] });
      g.line([-0.8, 0], [-0.8 - 0.8 * cut, 0], { color: 'cart', width: 2.4, alpha: a, dash: [5, 4] });
      if (t < 7.2) { g.label([1.6, 0], 'L₁', { color: 'cart', size: 11, dy: 16 }); g.label([-1.2, 0], 'L₂', { color: 'cart', size: 11, dy: 16 }); }
    }
    const piece = (S, u, col, name, at) => {
      if (u <= 0) return;
      // Keep the pieces a hair apart so that the two walks along a cut can both be seen.
      g.path(upTo(S.pts, u), { color: col, width: 3, alpha: t >= 7.2 ? 0.9 : 1 });
      if (u < 1) g.dot(S.path.at(u), { color: col, r: 5 });
      g.label(at, name, { color: col, size: 12 });
    };
    piece(D.k1, u1, 'input', 'K₁', [0.4, 1.3]);
    piece(D.k2, u2, 'polar', 'K₂', [0.4, -1.3]);
    if (t >= 7.2) { arrowsAlong(g, D.c2.path, { color: 'text' }, 3); const back = makePath([['arc', [0, 0], 0.8, 2 * PI, 0]]); arrowsAlong(g, back, { color: 'text' }, 2); }
    g.note(0, 1, `f(z) = ${D.F.tex}`, { color: 'text' });
    g.panel(1, 2, fit([[0, 0], ...D.k1.run.tot, ...D.k2.run.tot], 1.3, 0.5), 'the total round each piece').axes();
    g.dot([0, 0], { color: 'seam', r: 3 });
    const tot = (S, u, col) => { if (u <= 0) return; const c = upTo(S.run.tot, u); g.path(c, { color: col, width: 2.6 }); g.dot(c[c.length - 1], { color: col, r: 5 }); };
    tot(D.k1, u1, 'input');
    tot(D.k2, u2, 'polar');
    if (t >= 4.6) g.note(0, 0.76, `round K₁: ${cnum(D.k1.value, 3)}`, { color: 'input' });
    if (t >= 7) g.note(0, 0.88, `round K₂: ${cnum(D.k2.value, 3)}`, { color: 'polar' });
    if (t >= 7.2) g.note(0, 1, `so ∮C₂ − ∮C₁ = 0:  both are ${cnum(D.c2.value, 3)}`, { color: 'output' });
  },
});

export const SCENES = [pathInt, mlArea, twoCuts];
