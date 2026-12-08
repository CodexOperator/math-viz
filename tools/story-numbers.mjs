// tools/story-numbers.mjs — the numbers each story picture claims, checked against the mathematics.
// tools/check-stories.mjs runs every function here; each returns [[condition, message], ...].
import { getStoryScene } from '../js/motion/story-scenes.js';
import { exact, exactC, deg } from '../js/motion/story-num.js';
import { addData, mulData, eulerData, moves, piName } from '../js/motion/scenes/story-addresses.js';
import { names, home, lapAngle, powerData, rootsData, ROOTS16, sqrtData, angle360 } from '../js/motion/scenes/story-staircase.js';
import { mul as cmul, polar as cpolar, div as cdiv } from '../js/motion/util.js';
import { parts, quotient, FUNCS, Z0 as CR_Z0, ringData, zoomAt } from '../js/motion/scenes/story-zoom.js';
import { stereo, turnX, circleZ, cubeRoot, surf, segZ } from '../js/motion/scenes/story-shadows.js';
import { colorXY } from '../js/core/domaincolor.js';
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
  'zoom-cr'() {
    const out = [];
    const z0 = CR_Z0;
    const P = parts('sqz', z0);
    out.push([closeC(P.A, [2, 1], 1e-6) && closeC(P.B, [0, 0], 1e-6), 'z² + z at (1 + i)/2: f′ = 2z₀ + 1 = 2 + i, no mirror part']);
    out.push([close(Math.hypot(...P.A), Math.sqrt(5), 1e-6) && deg(Math.atan2(P.A[1], P.A[0])) === '26.6', 'stretch √5, turn 26.6°']);
    out.push([P.ux === 2 && P.uy === -1 && P.vx === 1 && P.vy === 2, 'the partials are u_x = 2, u_y = −1, v_x = 1, v_y = 2 (a = 2, b = 1)']);
    out.push([P.ux === P.vy && P.uy === -P.vx, 'Cauchy-Riemann holds for z² + z']);
    const C = parts('conj', z0), R = parts('re', z0), Q = parts('abs2', z0);
    out.push([closeC(C.A, [0, 0], 1e-6) && closeC(C.B, [1, 0], 1e-6), 'conjugation: A = 0, B = 1']);
    out.push([closeC(R.A, [0.5, 0], 1e-6) && closeC(R.B, [0.5, 0], 1e-6), 'Re z: A = B = 1/2']);
    out.push([closeC(Q.A, [0.5, -0.5], 1e-6) && closeC(Q.B, z0, 1e-6), '|z|²: A = z̄₀, B = z₀']);
    out.push([C.ux !== C.vy, 'Cauchy-Riemann fails for z̄']);
    for (const fn of ['sqz', 'conj', 're', 'abs2']) {
      const W = parts(fn, z0);
      for (const phi of [0, 0.4, 1.3, 2.9]) {
        const q = quotient(fn, z0, phi, 1e-4);
        const lim = [W.A[0] + W.B[0] * Math.cos(-2 * phi) - W.B[1] * Math.sin(-2 * phi), W.A[1] + W.B[0] * Math.sin(-2 * phi) + W.B[1] * Math.cos(-2 * phi)];
        out.push([closeC(q, lim, 1e-3), `${fn}: Δw/Δz → A + B e^{−2iφ} at φ = ${phi}`]);
        out.push([closeC(quotient(fn, z0, phi, 1e-6), quotient(fn, z0, phi + Math.PI, 1e-6), 1e-4), `${fn}: opposite directions share a dot`]);
      }
    }
    // Conjugation never shrinks; z² + z does, to f′.
    out.push([close(Math.hypot(...quotient('conj', z0, 0.7, 1)), 1, 1e-9) && close(Math.hypot(...quotient('conj', z0, 0.7, 0.03)), 1, 1e-9), 'the conjugate circle keeps radius 1 at every ρ']);
    out.push([closeC(quotient('sqz', z0, 0.7, 0.03), [2, 1], 0.031), 'the z² + z dots sit within ρ of 2 + i']);
    // |z|² is differentiable only at 0.
    out.push([closeC(parts('abs2', [0, 0]).A, [0, 0], 1e-6) && closeC(parts('abs2', [0, 0]).B, [0, 0], 1e-6), '|z|² at 0: A = B = 0, so f′(0) = 0']);
    for (const z of [[0.3, 0], [0, -0.2], [1.1, 0.55]]) out.push([Math.hypot(...parts('abs2', z).B) > 0.1, `|z|² has a mirror part at ${z}`]);
    const ring = ringData({ z0, fn: 'sqz' });
    out.push([ring.every((d) => close(Math.hypot(...d.dw), 0.3 * Math.sqrt(5), 2e-3)), 'the image ring of z² + z is a ring of radius √5 times the input ring']);
    out.push([close(zoomAt(0), 1) && close(zoomAt(14), 20), 'the microscope goes from ×1 to ×20']);
    return out;
  },
  'shadows-4d'() {
    const out = [];
    const w = cmul([1, 1], [1, 1]);
    out.push([closeC(w, [0, 2]), 'z = 1 + i: x = 1, y = 1, u = 0, v = 2']);
    const S = stereo([0, 0]);
    out.push([closeC([S[0], S[1]], [0, 0]) && close(S[2], -1), '0 lands on the south pole']);
    const far = stereo([1e6, 3e5]);
    out.push([close(far[2], 1, 1e-9), 'far points land next to the north pole']);
    for (const z of [[0.3, 0.2], [-1, 2], [1, 0], [0, -0.5]]) {
      const P = stereo(z);
      out.push([close(Math.hypot(...P), 1), 'stereographic points lie on the sphere']);
      const Q = stereo(cdiv([1, 0], z)), R = turnX(P, Math.PI);
      out.push([close(Q[0], R[0]) && close(Q[1], R[1]) && close(Q[2], R[2]), `1/z is the half-turn about the axis through 1 and −1 (at ${z})`]);
    }
    out.push([closeC(turnX([1, 0, 0], Math.PI).slice(0, 2), [1, 0]) && closeC(turnX([-1, 0, 0], Math.PI).slice(0, 2), [-1, 0]), 'the half-turn keeps 1 and −1']);
    // The circle |z − 1| = 1 goes to a circle through the south pole: all its points lie in one plane through S.
    const pts = [0.3, 1.1, 2, 2.9, 4, 5.5].map((s2) => stereo(circleZ(s2)));
    const nrm = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const d = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const n = nrm(d(pts[0], S), d(pts[1], S));
    out.push([pts.every((P) => Math.abs(n[0] * (P[0] - S[0]) + n[1] * (P[1] - S[1]) + n[2] * (P[2] - S[2])) < 1e-9), 'the circle lands on a circle through the south pole']);
    // After the half-turn it passes through the north pole and is the image of Re w = 1/2.
    const T = pts.map((P) => turnX(P, Math.PI));
    const N = [0, 0, 1];
    const n2 = nrm(d(T[0], N), d(T[1], N));
    const L = stereo([0.5, 1.7]);
    out.push([Math.abs(n2[0] * (L[0] - N[0]) + n2[1] * (L[1] - N[1]) + n2[2] * (L[2] - N[2])) < 1e-9, 'after the half-turn the circle is the line Re w = 1/2 on the sphere']);
    // The cube root surface: three values, three laps.
    for (const th of [0.4, 2, 5]) {
      const a = cubeRoot(1.3, th), b = cubeRoot(1.3, th + 2 * Math.PI), c = cubeRoot(1.3, th + 6 * Math.PI);
      out.push([!closeC(a, b, 1e-3) && closeC(a, c), 'one lap lands on the next sheet; three laps bring you home']);
      out.push([closeC(cmul(cmul(a, a), a), cpolar(1.3, th)) && closeC(cmul(cmul(b, b), b), cpolar(1.3, th)), 'every sheet is a cube root of z']);
    }
    out.push([closeC(cubeRoot(1, Math.PI - 1e-7), cubeRoot(1, Math.PI + 1e-7), 1e-6), 'the branch 0 < θ < 2π is smooth across the negative real axis']);
    out.push([!closeC(cubeRoot(1, 1e-9), cubeRoot(1, 2 * Math.PI - 1e-9), 0.1), 'and jumps across the positive one']);
    for (const z of [[0.3, -0.7], [0.9, 0.4]]) {
      const ww = cmul(z, z), A = surf(z, 0), B = surf(z, Math.PI / 2);
      out.push([close(A.h, ww[0]) && close(A.c, ww[1]) && close(B.h, ww[1]) && close(B.c, -ww[0]), 'the quarter turn: height u, colour v becomes height v, colour −u']);
    }
    const red = colorXY(1, 0), blk = colorXY(0, 0);
    out.push([red[0] > red[1] + 60 && red[0] > red[2] + 60 && blk.every((x) => x === 0), 'red on the positive real axis, black at 0']);
    // z²: once round a circle the colour goes round twice.
    let wraps = 0, last = null;
    for (let k = 0; k <= 400; k++) { const a = Math.atan2(...[cmul(cpolar(1, (k / 400) * 2 * Math.PI), cpolar(1, (k / 400) * 2 * Math.PI))].map((q) => [q[1], q[0]])[0]); if (last !== null && last > 2.5 && a < -2.5) wraps++; last = a; }
    out.push([wraps === 2, `for z² the hue goes round twice (${wraps})`]);
    // Up close a tiny square is turned and stretched by 2z.
    const z0 = segZ(0.25), q = [1e-4, 3e-5];
    const zq = [z0[0] + q[0], z0[1] + q[1]], step = cmul(zq, zq), base = cmul(z0, z0);
    out.push([closeC([step[0] - base[0], step[1] - base[1]], cmul([2 * z0[0], 2 * z0[1]], q), 1e-7), 'a tiny step at z goes to 2z times the step']);
    return out;
  },
};
