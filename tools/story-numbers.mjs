// tools/story-numbers.mjs — the numbers each story picture claims, checked against the mathematics.
// tools/check-stories.mjs runs every function here; each returns [[condition, message], ...].
import { getStoryScene } from '../js/motion/story-scenes.js';
import { exact, exactC, deg } from '../js/motion/story-num.js';
import { addData, mulData, eulerData, moves, piName } from '../js/motion/scenes/story-addresses.js';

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
};
