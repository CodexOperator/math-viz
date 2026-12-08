// tools/story-numbers.mjs — the numbers each story picture claims, checked against the mathematics.
// tools/check-stories.mjs runs every function here; each returns [[condition, message], ...].
import { getStoryScene } from '../js/motion/story-scenes.js';
import { exact, exactC, deg } from '../js/motion/story-num.js';
import { addData, mulData, eulerData, moves, piName } from '../js/motion/scenes/story-addresses.js';
import { names, home, lapAngle, powerData, rootsData, ROOTS16, sqrtData, angle360 } from '../js/motion/scenes/story-staircase.js';
import { mul as cmul, polar as cpolar, div as cdiv } from '../js/motion/util.js';
import { FNS, linImage, sqLine, onCircle, paper, stroke } from '../js/motion/scenes/story-motion.js';

const PI = Math.PI;
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const closeC = (a, b, tol = 1e-9) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;
const sc = (id) => getStoryScene(id);
const P = (id, over) => ({ ...sc(id).defaults, ...(over || {}) });

export const NUMERIC = {
  'two-addresses'() {
    const out = [];
    const z = P('ta-dot').z;
    out.push([closeC(z, [-1, Math.sqrt(3)]), 'the dot is −1 + i√3']);
    out.push([exactC(z) === '−1 + i√3', `the dot prints as −1 + i√3, not ${exactC(z)}`]);
    const m = moves(z);
    out.push([m.xmove === '1 step left' && m.ymove === '√3 steps up', `the slide reads "${m.xmove}, ${m.ymove}"`]);
    out.push([close(Math.hypot(...z), 2) && close(Math.atan2(z[1], z[0]), (2 * PI) / 3), 'r = 2 and θ = 2π/3']);
    out.push([piName((2 * PI) / 3) === '2π/3' && deg((2 * PI) / 3) === '120', 'θ prints as 2π/3 and 120°']);
    out.push([close(2 * Math.cos((2 * PI) / 3), -1) && close(2 * Math.sin((2 * PI) / 3), Math.sqrt(3)), 'x = r cos θ and y = r sin θ']);
    const A = addData(P('ta-add'));
    out.push([closeC(A.sum, [1, Math.sqrt(3) - 1]), 'z + (2 − i) = 1 + (√3 − 1)i']);
    out.push([close(Number(A.sum[1].toFixed(2)), 0.73), '√3 − 1 ≈ 0.73']);
    out.push([close(A.r, Math.hypot(1, Math.sqrt(3) - 1)) && A.r.toFixed(2) === '1.24' && deg(A.th) === '36.2', `the sum in polar is r = 1.24, θ = 36.2° (${A.r}, ${deg(A.th)})`]);
    const M = mulData(P('ta-mul'));
    out.push([closeC(M.prod, [-1 - Math.sqrt(3), Math.sqrt(3) - 1]), 'z(1 + i) = (−1 − √3) + (√3 − 1)i']);
    out.push([exact(M.rw) === '√2' && deg(M.aw) === '45' && deg(M.sum) === '165' && exact(M.len) === '2√2', '1 + i is √2 at 45°, 120° + 45° = 165°, 2 · √2 = 2√2']);
    out.push([close(Math.atan2(M.prod[1], M.prod[0]), (165 * PI) / 180) && close(Math.hypot(...M.prod), 2 * Math.SQRT2), 'the product sits at 165° and length 2√2']);
    out.push([exactC([Number(M.prod[0].toFixed(2)), Number(M.prod[1].toFixed(2))]) === '−2.73 + 0.73i', 'z(1 + i) ≈ −2.73 + 0.73i']);
    const E = eulerData(P('ta-euler'));
    out.push([closeC(E.e, [-0.5, Math.sqrt(3) / 2]) && closeC(E.z, z), 'e^{i 2π/3} = (−1/2, √3/2) and 2e^{i 2π/3} is the dot']);
    out.push([exact(-0.5) === '−1/2' && exact(Math.sqrt(3) / 2) === '√3/2', 'cos and sin print as −1/2 and √3/2']);
    return out;
  },
  'staircase-roots'() {
    const out = [];
    const z = P('sr-dot').z;
    const N = names(z).map((x) => Math.round((x * 180) / PI));
    out.push([N.join() === '-240,120,480', `the three names are −240°, 120°, 480° (${N})`]);
    for (const th of names(z, [-2, -1, 0, 1, 2])) out.push([closeC(cpolar(2, th), z), `the name ${deg(th)}° reaches the same dot`]);
    out.push([deg(home(z)) === '120', 'Arg z = 120°']);
    out.push([close(home([-1, 0]), PI) && home([-1, -1e-12]) < 0, 'Arg is 180° on the negative axis and just above −180° below it']);
    // The lap: the home name jumps by 360° once, where the walk crosses the negative real axis.
    let jumps = 0, at = null;
    for (let i = 1; i <= 2000; i++) {
      const a = home(cpolar(1, lapAngle(1 + (14 * (i - 1)) / 2000))), b = home(cpolar(1, lapAngle(1 + (14 * i) / 2000)));
      if (Math.abs(b - a) > PI) { jumps++; at = lapAngle(1 + (14 * i) / 2000); out.push([close(Math.abs(b - a), 2 * PI, 0.02), 'the jump is a full turn']); }
    }
    out.push([jumps === 1 && Math.abs(Math.cos(at) + 1) < 1e-3, `the home step jumps once, at the negative real axis (${jumps})`]);
    const W = powerData(P('sr-powers'));
    out.push([W.n30 === 300 && W.n390 === 3900 && W.n390 - W.n30 === 3600, '10 × 30° = 300°, 10 × 390° = 3900° = 300° + 3600°']);
    out.push([close(W.len, 1024, 1e-6) && deg(W.home) === '-60'.replace('-', '−'), `(√3 + i)^10 has length 1024 and angle −60° (${W.len}, ${deg(W.home)})`]);
    out.push([closeC(W.w, [512, -512 * Math.sqrt(3)], 1e-6), '(√3 + i)^10 = 512 − 512√3 i']);
    for (const n of [3, 4, 5, 6, 8]) {
      const R = rootsData({ n });
      for (const q of R.pts) { let w = [1, 0]; for (let k = 0; k < n; k++) w = cmul(w, q); out.push([closeC(w, [1, 0], 1e-9), `a ${n}th root of 1 raised to ${n} is 1`]); }
    }
    out.push([rootsData({ n: 5 }).list.join() === '0,72,144,216,288', 'the fifth roots sit at 0, 72, 144, 216, 288°']);
    for (const q of ROOTS16) { let w = [1, 0]; for (let k = 0; k < 4; k++) w = cmul(w, q); out.push([closeC(w, [-16, 0], 1e-9), 'a fourth root of −16, raised to 4, is −16']); }
    out.push([closeC(ROOTS16[0], [Math.SQRT2, Math.SQRT2]), '2 at 45° is √2 + √2 i']);
    const S = sqrtData(P('sr-principal'));
    out.push([closeC(S.root, [1, 1]) && closeC(S.other, [-1, -1]) && exact(S.rr) === '√2', 'the principal root of 2i is 1 + i, the other is −1 − i, length √2']);
    out.push([closeC(cmul(S.root, S.root), [0, 2]) && closeC(cmul(S.other, S.other), [0, 2]), 'both roots square to 2i']);
    out.push([deg(angle360([-1, 0])) === '180' && deg(angle360([-1, 0]) / 3) === '60', 'on the branch 0° to 360°, −1 has angle 180° and cube root angle 60°']);
    const c = cpolar(1, PI / 3); out.push([closeC(cmul(cmul(c, c), c), [-1, 0]), 'that cube root, cubed, is −1']);
    out.push([close(angle360([1, -1e-9]), 2 * PI, 1e-6) && angle360([1, 1e-9]) < 1e-6, 'the branch jumps on the positive real axis']);
    out.push([Math.abs(angle360(cpolar(1, PI + 1e-6)) - angle360(cpolar(1, PI - 1e-6))) < 1e-5, 'and is smooth across the negative one']);
    return out;
  },
  'motion-time'() {
    const out = [];
    for (const y of [-2.2, -1, 0, 0.7, 2.2]) {
      const w = linImage(2, y);
      out.push([close(w[1], 0) && close(w[0], -y), `iz − 2i sends 2 + ${y}i to the real axis, at −y`]);
      out.push([closeC(w, FNS.lin.f([2, y])), 'the turn-then-slide picture is the map iz − 2i']);
      for (const a of [-1, 0.5]) out.push([close(linImage(a, y)[1], a - 2), `the line x = ${a} lands on v = ${a - 2}`]);
      const q = sqLine(y);
      out.push([close(q[0], 4 - (q[1] * q[1]) / 16), `(2 + ${y}i)² lies on u = 4 − v²/16`]);
      // Focus 0 and directrix u = 8: equal distances.
      out.push([close(Math.hypot(q[0], q[1]), 8 - q[0]), 'the parabola has its focus at 0']);
      out.push([close(Math.hypot(...q), Math.hypot(2, y) ** 2) && close(Math.atan2(q[1], q[0]), 2 * Math.atan2(y, 2)), 'z² squares the length and doubles the angle']);
      const P2 = paper(y);
      out.push([closeC([P2.u, P2.v], q) && close(P2.back, P2.u), 'parametrize, push forward, eliminate give the same parabola']);
    }
    for (const phi of [-2.9, -1, 0.3, 1.2, 2.5]) {
      const z = onCircle(phi), w = cdiv([1, 0], z), th = Math.atan2(z[1], z[0]);
      out.push([close(Math.hypot(z[0] - 1, z[1]), 1), 'the point is on |z − 1| = 1']);
      out.push([closeC(z, cpolar(2 * Math.cos(th), th)), 'z = 2 cos θ e^{iθ}']);
      out.push([close(w[0], 0.5) && close(w[1], -Math.tan(th) / 2), '1/z = 1/2 − (i/2) tan θ']);
      out.push([close(Math.hypot(...w), 1 / Math.hypot(...z)) && close(Math.atan2(w[1], w[0]), -th), '1/z inverts the length and flips the angle']);
    }
    out.push([Math.hypot(...cdiv([1, 0], onCircle(Math.PI - 1e-4))) > 1e3, 'near 0 the image runs off to infinity']);
    for (const s2 of [0, 0.25, 0.52, 1]) out.push([closeC(FNS.sq.f(stroke(s2)), cmul(stroke(s2), stroke(s2))), 'the image dot at time t is f(z(t))']);
    return out;
  },
};
