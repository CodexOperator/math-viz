// js/data/t1/solutions.js — Test 1 for the Final: worked solutions to the 29 Test 1 review problems in the professor's
// step style ("Step 1: … Step 2: …"), and the Test 1 proof formats. Added after the round-1 review (item 8).
// Pure data. Owner: CONTENT agent.
//
// T1_SOLUTIONS: one entry per problem of js/data/problems.js (that file is not changed). `t1` is the id there
// ("1.4.2", "P3"); `id` is the id of the same problem in the unified view (PROBLEMS_T1_VIEW in js/data/index.js), which
// uses these steps instead of the two "routes" when an entry exists. Entries are tagged focus ['t1', 'all'].
// `check` uses the same spec as the Test 2 problems and is run by tools/check-math.mjs.
// PROOF_TYPES_T1: same shape as js/data/t2/proofs.js (ARCHITECTURE.md section 3.5), focus ['t1'], ids start with 't1-'.
import { T, deepFreeze, c } from '../util.js';

const F = ['t1', 'all'];
const S3 = Math.sqrt(3);
const S2 = Math.SQRT2;
const sol = (t1, o) => ({ id: 't1-' + t1.replace(/\./g, '-').toLowerCase(), t1, focus: F, proofType: null, note: null, traps: [], check: null, ...o });
const st = (title, text) => ({ title, text, refs: [] });

export const T1_SOLUTIONS = deepFreeze([
  // ------------------------------------------------------------------------------------------------ Chapter 1
  sol('1.1.1', {
    steps: [
      st('Multiply out', T`$z_1z_2 = (3 - 2i)(-1 + 4i) = -3 + 12i + 2i - 8i^2$.`),
      st('Use i² = −1', T`$-8i^2 = 8$, so $z_1z_2 = 5 + 14i$.`),
      st('Divide: multiply by the conjugate of the bottom', T`$\dfrac{z_1}{z_2} = \dfrac{(3 - 2i)(-1 - 4i)}{(-1 + 4i)(-1 - 4i)} = \dfrac{-3 - 12i + 2i + 8i^2}{1 + 16} = \dfrac{-11 - 10i}{17}$.`),
      st('Write as x + iy', T`$\dfrac{z_1}{z_2} = -\dfrac{11}{17} - \dfrac{10}{17}\,i$.`),
    ],
    traps: [T`Forgetting that $z\bar z = x^2 + y^2$ is real: the bottom is $1 + 16 = 17$, not $1 - 16$.`],
    check: [{ type: 'value', expr: '(3 - 2*i)*(0 - 1 + 4*i)', expect: c(5, 14) }, { type: 'value', expr: '(3 - 2*i)/(0 - 1 + 4*i)', expect: c(-11 / 17, -10 / 17) }],
  }),
  sol('1.1.2', {
    steps: [
      st('Subtract', T`$z_1 - z_2 = (3 + 1) + (-2 - 4)i = 4 - 6i$.`),
      st('Conjugate', T`$\overline{4 - 6i} = 4 + 6i$.`),
      st('Read the imaginary part', T`$\operatorname{Im}(4 + 6i) = 6$.`),
    ],
    traps: [T`$\operatorname{Im}$ is the real number $6$, not $6i$.`],
    check: { type: 'value', expr: 'im(conj((3 - 2*i) - (0 - 1 + 4*i)))', expect: c(6, 0) },
  }),
  sol('1.2.1', {
    steps: [
      st('Read the modulus as a distance', T`$|z - (1 + 2i)|$ is the distance from $z$ to the point $1 + 2i$.`),
      st('Name the set', T`The points at distance $3$ from $1 + 2i$ form the circle with centre $1 + 2i$ and radius $3$.`),
      st('Cartesian equation and sketch', T`With $z = x + iy$: $(x - 1)^2 + (y - 2)^2 = 9$. Sketch: centre $(1, 2)$; the circle passes through $(4, 2)$, $(-2, 2)$, $(1, 5)$, $(1, -1)$.`),
    ],
    traps: [T`Centre $-(1 + 2i)$. The form is $|z - a| = r$ with $a = 1 + 2i$.`],
    check: { type: 'value', expr: 'abs((4 + 2*i) - (1 + 2*i))', expect: c(3, 0) },
  }),
  sol('1.2.2', {
    steps: [
      st('Subtract', T`$(4 + 3i) - (-1 + i) = 5 + 2i$.`),
      st('Take the modulus', T`Distance $= |5 + 2i| = \sqrt{25 + 4} = \sqrt{29} \approx 5.385$.`),
    ],
    check: { type: 'value', expr: 'abs((4 + 3*i) - (0 - 1 + i))', expect: c(Math.sqrt(29), 0) },
  }),
  sol('1.3.1', {
    steps: [
      st('Modulus', T`$r = |z| = \sqrt{(-1)^2 + (\sqrt3)^2} = \sqrt4 = 2$.`),
      st('Quadrant and reference angle', T`$x < 0$ and $y > 0$: quadrant II. $\tan\theta_{\text{ref}} = \dfrac{\sqrt3}{1}$, so $\theta_{\text{ref}} = \dfrac{\pi}{3}$ and $\theta = \pi - \dfrac{\pi}{3} = \dfrac{2\pi}{3}$.`),
      st('Write both forms', T`$z = 2\left(\cos\dfrac{2\pi}{3} + i\sin\dfrac{2\pi}{3}\right) = 2e^{i2\pi/3}$.`),
      st('State Arg', T`$\dfrac{2\pi}{3}$ lies in $(-\pi, \pi]$, so $\operatorname{Arg} z = \dfrac{2\pi}{3}$. (And $\arg z = \left\{\dfrac{2\pi}{3} + 2\pi k\right\}$.)`),
    ],
    traps: [T`Taking $\arctan(-\sqrt3) = -\dfrac{\pi}{3}$ as the angle. That is quadrant IV; locate the quadrant first.`],
    check: { type: 'value', expr: '2*exp(2*pi*i/3)', expect: c(-1, S3) },
  }),
  sol('1.3.2', {
    steps: [
      st('Polar form of the base', T`$|\sqrt3 + i| = \sqrt{3 + 1} = 2$ and the point is in quadrant I with $\tan\theta = \dfrac{1}{\sqrt3}$, so $\theta = \dfrac{\pi}{6}$: $\sqrt3 + i = 2e^{i\pi/6}$.`),
      st('Raise to the power (De Moivre)', T`$(2e^{i\pi/6})^{10} = 2^{10}e^{i10\pi/6} = 1024\,e^{i5\pi/3}$.`),
      st('Convert back', T`$\cos\dfrac{5\pi}{3} = \dfrac12$ and $\sin\dfrac{5\pi}{3} = -\dfrac{\sqrt3}{2}$, so $(\sqrt3 + i)^{10} = 1024\left(\dfrac12 - \dfrac{\sqrt3}{2}\,i\right) = 512 - 512\sqrt3\,i$.`),
    ],
    note: T`$\dfrac{5\pi}{3}$ is the same direction as $-\dfrac{\pi}{3}$, which is the $\operatorname{Arg}$ of the answer.`,
    traps: [T`Multiplying the modulus by 10 instead of raising it: $2^{10} = 1024$, not $20$.`],
    check: { type: 'value', expr: '(sqrt(3) + i)^10', expect: c(512, -512 * S3), tol: 1e-9 },
  }),
  sol('1.4.1', {
    steps: [
      st('Write 1 in polar form with every angle', T`$1 = e^{i2\pi k}$, $k$ any integer.`),
      st('Take fifth roots', T`$z^5 = 1$ gives $|z| = 1$ and $5\theta = 2\pi k$, so $z_k = e^{i2\pi k/5}$ for $k = 0, 1, 2, 3, 4$. ($k = 5$ repeats $k = 0$.)`),
      st('List and sketch', T`$1$, $e^{i2\pi/5} \approx 0.309 + 0.951i$, $e^{i4\pi/5} \approx -0.809 + 0.588i$, $e^{i6\pi/5} \approx -0.809 - 0.588i$, $e^{i8\pi/5} \approx 0.309 - 0.951i$. Sketch: five points on the unit circle, 72 degrees apart, starting at $1$: a regular pentagon.`),
    ],
    traps: [T`Stopping at one root. An $n$-th root problem has $n$ answers.`],
    check: { type: 'value', expr: 'exp(2*pi*i*3/5)^5', expect: c(1, 0) },
  }),
  sol('1.4.2', {
    steps: [
      st('Polar form of −16 with every angle', T`$-16 = 16e^{i(\pi + 2\pi k)}$.`),
      st('Take fourth roots', T`$|z| = 16^{1/4} = 2$ and $\theta = \dfrac{\pi + 2\pi k}{4}$, $k = 0, 1, 2, 3$: $2e^{i\pi/4}$, $2e^{i3\pi/4}$, $2e^{i5\pi/4}$, $2e^{i7\pi/4}$.`),
      st('Convert to Cartesian', T`$2\cos\dfrac{\pi}{4} = 2\sin\dfrac{\pi}{4} = \sqrt2$, so the roots are $\sqrt2 + \sqrt2\,i$, $-\sqrt2 + \sqrt2\,i$, $-\sqrt2 - \sqrt2\,i$, $\sqrt2 - \sqrt2\,i$.`),
    ],
    traps: [T`Using angle $0$ for $-16$. A negative real number has angle $\pi$.`],
    check: { type: 'value', expr: '(sqrt(2) - sqrt(2)*i)^4', expect: c(-16, 0) },
  }),
  sol('1.4.3', {
    steps: [
      st('Quadratic formula', T`$z = \dfrac{4 \pm \sqrt{16 - 52}}{2} = \dfrac{4 \pm \sqrt{-36}}{2}$.`),
      st('Square root of a negative number', T`$\sqrt{-36} = 6i$ (the two square roots of $-36$ are $\pm 6i$, and the $\pm$ covers both).`),
      st('Simplify', T`$z = \dfrac{4 \pm 6i}{2} = 2 \pm 3i$.`),
    ],
    note: T`Check: $(2 + 3i)^2 - 4(2 + 3i) + 13 = (-5 + 12i) - 8 - 12i + 13 = 0$. Real coefficients give a conjugate pair.`,
    check: { type: 'value', expr: '(2 + 3*i)^2 - 4*(2 + 3*i) + 13', expect: c(0, 0) },
  }),
  sol('1.5.1', {
    steps: [
      st('Write the formula', T`The segment from $z_0$ to $z_1$ is $z(t) = z_0 + t(z_1 - z_0)$, $0 \le t \le 1$.`),
      st('Direction', T`$z_1 - z_0 = (-3 - 3i) - (2 + i) = -5 - 4i$.`),
      st('Substitute', T`$z(t) = (2 + i) + t(-5 - 4i) = (2 - 5t) + i(1 - 4t)$, $0 \le t \le 1$. Check: $z(0) = 2 + i$, $z(1) = -3 - 3i$.`),
    ],
    traps: [T`Leaving out the interval $0 \le t \le 1$. Without it the formula is the whole line.`],
    check: { type: 'value', expr: '(2 - 5*t) + i*(1 - 4*t)', expect: c(-3, -3), vars: { t: 1 } },
  }),
  sol('1.5.2', {
    steps: [
      st('Describe the set', T`$|z + i| = |z - (-i)|$ is the distance to $-i$. $S$ is the ring (annulus) around $-i$ between radius $1$ and radius $3$; the inner circle is left out, the outer circle is included.`),
      st('Open? Closed?', T`Not open: a point on the outer circle $|z + i| = 3$ is in $S$, but every disk around it contains points outside $S$. Not closed: the points of the inner circle $|z + i| = 1$ are boundary points of $S$ that are not in $S$. So $S$ is neither.`),
      st('Bounded? Boundary?', T`Bounded: $S$ lies inside the disk $|z| < 5$. Boundary points: the two circles $|z + i| = 1$ and $|z + i| = 3$.`),
      st('Domain?', T`A domain is an open connected set. $S$ is connected but not open, so it is not a domain. (It is a region.)`),
    ],
    traps: [T`"Not open, so closed." A set can be neither.`],
    check: { type: 'value', expr: 'abs((0 + 2*i) + i)', expect: c(3, 0) },
  }),
  // ------------------------------------------------------------------------------------------------ Chapter 2
  sol('2.1.1', {
    steps: [
      st('Substitute z = x + iy', T`$f(z) = (x + iy)^2 + i(x + iy) = x^2 - y^2 + 2ixy + ix - y$.`),
      st('Collect real and imaginary parts', T`$u(x, y) = x^2 - y^2 - y$ and $v(x, y) = 2xy + x$.`),
      st('Substitute z = re^(iθ)', T`$z^2 = r^2(\cos 2\theta + i\sin 2\theta)$ and $iz = ir(\cos\theta + i\sin\theta) = -r\sin\theta + ir\cos\theta$.`),
      st('Collect', T`$u(r, \theta) = r^2\cos 2\theta - r\sin\theta$ and $v(r, \theta) = r^2\sin 2\theta + r\cos\theta$.`),
    ],
    note: T`Check at $z = 1 + i$: $f = 2i + i - 1 = -1 + 3i$, and $u = 1 - 1 - 1 = -1$, $v = 2 + 1 = 3$.`,
    check: { type: 'value', expr: '(1 + i)^2 + i*(1 + i)', expect: c(-1, 3) },
  }),
  sol('2.1.2', {
    steps: [
      st('Parameterize the line', T`Points of the line are $z = 2 + iy$, $y$ real.`),
      st('Apply the map', T`$w = z^2 = (2 + iy)^2 = (4 - y^2) + 4iy$, so $u = 4 - y^2$ and $v = 4y$.`),
      st('Eliminate the parameter', T`$y = \dfrac v4$, so $u = 4 - \dfrac{v^2}{16}$.`),
      st('Describe', T`A parabola in the $w$-plane with vertex at $w = 4$, opening to the left, crossing the $v$-axis at $v = \pm 8$.`),
    ],
    check: { type: 'value', expr: '(2 + 3*i)^2', expect: c(4 - 9, 12) },
  }),
  sol('2.1.3', {
    steps: [
      st('Parameterize the line', T`$z = 2 + iy$, $y$ real.`),
      st('Apply the map', T`$f(z) = i(2 + iy) - 2i = 2i - y - 2i = -y$.`),
      st('Describe the image', T`$-y$ takes every real value, so the image is the real axis $v = 0$.`),
      st('In general', T`$f(z) = iz - 2i$ with $i = e^{i\pi/2}$: rotate the plane by $\dfrac{\pi}{2}$ counterclockwise about $0$ (no stretch, since $|i| = 1$), then translate by $-2i$. Equivalently $f(z) = i(z - 2)$: translate by $-2$, then rotate.`),
    ],
    check: { type: 'value', expr: 'i*(2 + 5*i) - 2*i', expect: c(-5, 0) },
  }),
  sol('2.2.1', {
    steps: [
      st('Write z in polar form', T`$z = re^{i\theta}$ with $r > 0$ and $0 < \theta < \dfrac{\pi}{4}$.`),
      st('Apply the map', T`$w = z^3 = r^3e^{i3\theta}$: the modulus is cubed and the angle is tripled.`),
      st('Translate the conditions', T`$r^3$ takes every positive value, and $0 < 3\theta < \dfrac{3\pi}{4}$.`),
      st('Describe the image', T`The sector $0 < \arg w < \dfrac{3\pi}{4}$.`),
    ],
    traps: [T`Cubing the angle bound instead of tripling it.`],
    check: { type: 'value', expr: 'Log((2*exp(i*pi/5))^3)', expect: c(Math.log(8), 3 * Math.PI / 5) },
  }),
  sol('2.2.2', {
    steps: [
      st('Polar form with the principal angle', T`$2i = 2e^{i\pi/2}$, and $\operatorname{Arg}(2i) = \dfrac{\pi}{2}$.`),
      st('Principal square root', T`$z^{1/2} = \sqrt r\,e^{i\operatorname{Arg} z/2}$, so $(2i)^{1/2} = \sqrt2\,e^{i\pi/4}$.`),
      st('Convert', T`$\sqrt2\left(\dfrac{\sqrt2}{2} + \dfrac{\sqrt2}{2}\,i\right) = 1 + i$.`),
    ],
    note: T`Check: $(1 + i)^2 = 1 + 2i - 1 = 2i$. The other square root is $-1 - i$; it is not the principal value.`,
    check: { type: 'value', expr: 'sqrt(2*i)', expect: c(1, 1) },
  }),
  sol('2.3.1', {
    steps: [
      st('Substitute the curve', T`On $y = x^2$: $\dfrac{x^2 - x^4 + 2ix^3}{x^2 + x^4}$.`),
      st('Cancel x²', T`For $x \ne 0$ this is $\dfrac{1 - x^2 + 2ix}{1 + x^2}$.`),
      st('Take the limit', T`As $x \to 0$: $\dfrac{1 - 0 + 0}{1 + 0} = 1$.`),
    ],
    note: T`The expression is $\dfrac{z^2}{|z|^2} = \dfrac{z}{\bar z}$. Along the imaginary axis ($x = 0$) it is $\dfrac{-y^2}{y^2} = -1$. Two paths give $1$ and $-1$, so the full limit at $0$ does not exist; the problem only asks for the one path.`,
    check: { type: 'value', expr: '(t^2 - t^4 + 2*i*t^3)/(t^2 + t^4)', expect: c(1, 0), vars: { t: 1e-7 }, tol: 1e-6 },
  }),
  sol('2.4.1', {
    steps: [
      st('See the problem', T`The principal cube root $r^{1/3}e^{i\operatorname{Arg} z/3}$ uses $-\pi < \operatorname{Arg} z \le \pi$. $\operatorname{Arg}$ jumps across the negative real axis, so that branch is not continuous there.`),
      st('Move the cut', T`Choose the angle in a window whose ends are not at the negative real axis: write $z = re^{i\theta}$ with $0 < \theta \le 2\pi$ (the professor's $\log_\alpha$ convention, $\alpha < \theta \le \alpha + 2\pi$, with $\alpha = 0$). The cut is now the positive real axis.`),
      st('Define the branch', T`$f(z) = r^{1/3}e^{i\theta/3}$, $0 < \theta \le 2\pi$.`),
      st('Check', T`The negative real axis is $\theta = \pi$, in the middle of the window, so $\theta$ and $f$ are continuous there. For example $f(-1) = e^{i\pi/3} = \dfrac12 + \dfrac{\sqrt3}{2}\,i$, and $f(-1)^3 = e^{i\pi} = -1$.`),
    ],
    note: T`The same idea returns on Test 2 as the branches $\log_\alpha$ of the logarithm: choosing a branch is choosing where the cut goes.`,
    check: { type: 'value', expr: 'exp(i*pi/3)^3', expect: c(-1, 0) },
  }),
  sol('2.5.1', {
    steps: [
      st('Write the circle in x and y', T`$|z - 1| = 1$ is $(x - 1)^2 + y^2 = 1$, that is $x^2 + y^2 = 2x$.`),
      st('Write the map', T`$w = \dfrac1z = \dfrac{\bar z}{|z|^2} = \dfrac{x - iy}{x^2 + y^2}$, so $u = \dfrac{x}{x^2 + y^2}$ and $v = \dfrac{-y}{x^2 + y^2}$.`),
      st('Use the circle', T`On the circle (with $z \ne 0$): $u = \dfrac{x}{2x} = \dfrac12$, while $v = \dfrac{-y}{2x}$ takes every real value.`),
      st('Describe the image', T`The vertical line $\operatorname{Re} w = \dfrac12$. The point $z = 0$ of the circle goes to $\infty$, which is why a circle through $0$ opens into a line.`),
    ],
    check: { type: 'value', expr: '1/(1 + exp(i*t))', expect: c(0.5, -0.2731511), vars: { t: 1 }, tol: 1e-6 },
  }),
  // ------------------------------------------------------------------------------------------------ Chapter 3
  sol('3.1.1', {
    proofType: 't1-limit-quotient',
    steps: [
      st('Write the difference quotient', T`$\dfrac{f(z + h) - f(z)}{h} = \dfrac{(z + h)^2 + (z + h) - z^2 - z}{h}$.`),
      st('Simplify', T`$= \dfrac{2zh + h^2 + h}{h} = 2z + h + 1$ for $h \ne 0$.`),
      st('Take the limit', T`As $h \to 0$ (from any direction) this tends to $2z + 1$. The limit exists for every $z$.`),
      st('Conclude', T`So $f$ is differentiable everywhere and $f'(z) = 2z + 1$.`),
    ],
    check: { type: 'value', expr: '(((1 + i) + t)^2 + ((1 + i) + t) - (1 + i)^2 - (1 + i))/t', expect: c(3, 2), vars: { t: 1e-7 }, tol: 1e-6 },
  }),
  sol('3.1.2', {
    proofType: 't1-two-paths',
    steps: [
      st('Write the difference quotient', T`With $|z|^2 = z\bar z$: $\dfrac{(z + h)(\bar z + \bar h) - z\bar z}{h} = \bar z + z\,\dfrac{\bar h}{h} + \bar h$.`),
      st('Approach along the real axis', T`For real $h$: $\dfrac{\bar h}{h} = 1$, and the quotient tends to $\bar z + z$.`),
      st('Approach along the imaginary axis', T`For $h = ik$ with $k$ real: $\dfrac{\bar h}{h} = -1$, and the quotient tends to $\bar z - z$.`),
      st('Compare', T`The two limits agree only if $\bar z + z = \bar z - z$, that is $z = 0$. So $f$ is not differentiable at any $z \ne 0$. At $z = 0$ the quotient is $\bar h \to 0$, so $f'(0) = 0$.`),
      st('Conclude', T`Analytic at a point means differentiable on a whole disk around it. $f$ is differentiable only at the single point $0$, so it is analytic nowhere.`),
    ],
    traps: [T`Stopping at "differentiable at $0$, so analytic at $0$". Analytic needs a neighbourhood.`],
    check: { type: 'custom', name: 't1-modsq' },
  }),
  sol('3.2.1', {
    proofType: 't1-cr-analytic',
    steps: [
      st('Name u and v', T`$u(x, y) = e^x\cos y$ and $v(x, y) = e^x\sin y$.`),
      st('Compute the four partials', T`$u_x = e^x\cos y$, $u_y = -e^x\sin y$, $v_x = e^x\sin y$, $v_y = e^x\cos y$.`),
      st('Check the Cauchy-Riemann equations', T`$u_x = v_y$ and $u_y = -v_x$ at every point $(x, y)$.`),
      st('Check continuity and conclude', T`The four partials are continuous everywhere and satisfy the Cauchy-Riemann equations everywhere, so $f$ is differentiable at every point: $f$ is entire.`),
      st('Compute the derivative', T`$f'(z) = u_x + iv_x = e^x\cos y + ie^x\sin y = f(z)$.`),
    ],
    note: T`This function is $e^z$; the computation is the proof that $e^z$ is entire and equals its own derivative.`,
    traps: [T`Leaving out "the partials are continuous". The Cauchy-Riemann equations alone are not enough for differentiability.`],
    check: { type: 'value', expr: '(exp((0.3 + 0.7*i) + t) - exp(0.3 + 0.7*i))/t', expect: c(Math.exp(0.3) * Math.cos(0.7), Math.exp(0.3) * Math.sin(0.7)), vars: { t: 1e-7 }, tol: 1e-6 },
  }),
  // ------------------------------------------------------------------------------------------------ Proof examples
  sol('P1', {
    proofType: 't1-both-sides',
    steps: [
      st('Name the variables', T`Let $z_1 = x_1 + iy_1$ and $z_2 = x_2 + iy_2$.`),
      st('Compute the left side', T`$\overline{z_1}\cdot\overline{z_2} = (x_1 - iy_1)(x_2 - iy_2) = (x_1x_2 - y_1y_2) - i(x_1y_2 + x_2y_1)$.`),
      st('Compute the right side', T`$z_1z_2 = (x_1x_2 - y_1y_2) + i(x_1y_2 + x_2y_1)$, so $\overline{z_1z_2} = (x_1x_2 - y_1y_2) - i(x_1y_2 + x_2y_1)$.`),
      st('Compare', T`The two sides are the same expression. Therefore $\overline{z_1}\cdot\overline{z_2} = \overline{z_1z_2}$.`),
    ],
    check: { type: 'custom', name: 't1-conj-product' },
  }),
  sol('P2', {
    proofType: 't1-both-sides',
    steps: [
      st('Name the variables', T`Let $z = x + iy$, so $\bar z = x - iy$ and $|z| = \sqrt{x^2 + y^2}$ by definition.`),
      st('Compute z·z̄', T`$z\bar z = (x + iy)(x - iy) = x^2 - ixy + ixy - i^2y^2 = x^2 + y^2$.`),
      st('Take the square root', T`$x^2 + y^2$ is a nonnegative real number, so $\sqrt{z\bar z} = \sqrt{x^2 + y^2} = |z|$.`),
    ],
    check: { type: 'value', expr: 'sqrt((3 - 2*i)*conj(3 - 2*i))', expect: c(Math.sqrt(13), 0) },
  }),
  sol('P3', {
    proofType: 't1-both-sides',
    steps: [
      st('Name the maps', T`A linear transformation has the form $T(z) = az + b$ with $a \ne 0$. Let $T_1(z) = az + b$ and $T_2(z) = cz + d$ with $a \ne 0$ and $c \ne 0$.`),
      st('Compose', T`$T_1(T_2(z)) = a(cz + d) + b = (ac)z + (ad + b)$.`),
      st('Check the form', T`This is $Az + B$ with $A = ac$ and $B = ad + b$, and $A \ne 0$ because $a \ne 0$ and $c \ne 0$.`),
      st('Conclude', T`Therefore the composition of two linear transformations is a linear transformation.`),
    ],
    traps: [T`Forgetting to say why $ac \ne 0$.`],
    check: { type: 'custom', name: 't1-compose-linear' },
  }),
  sol('P4', {
    proofType: null,
    steps: [
      st('Name the sets', T`Let $A = \{z : |z| = 1\}$ and $B = \{w : |w| = \sqrt2\}$. "The image of $A$ is $B$" is two claims: every point of $A$ lands in $B$, and every point of $B$ is hit.`),
      st('Into', T`If $|z| = 1$ then $|f(z)| = |(1 + i)z| = |1 + i||z| = \sqrt2\cdot 1 = \sqrt2$. So $f(z)$ is in $B$.`),
      st('Onto', T`Take any $w$ with $|w| = \sqrt2$. Choose $z = \dfrac{w}{1 + i}$. Then $|z| = \dfrac{|w|}{|1 + i|} = \dfrac{\sqrt2}{\sqrt2} = 1$, so $z$ is in $A$, and $f(z) = (1 + i)\cdot\dfrac{w}{1 + i} = w$.`),
      st('Conclude', T`Therefore the image of the unit circle under $f$ is the circle of radius $\sqrt2$ centred at $0$.`),
    ],
    note: T`This is the "into, onto" format of Test 2 without the one-to-one claim. Geometrically $1 + i = \sqrt2e^{i\pi/4}$: stretch by $\sqrt2$, rotate by $\dfrac{\pi}{4}$.`,
    traps: [T`Proving only $|f(z)| = \sqrt2$. That shows the image is inside the circle, not that it is the whole circle.`],
    check: { type: 'value', expr: 'abs((1 + i)*exp(i*2.1))', expect: c(S2, 0) },
  }),
  sol('P5', {
    proofType: 't1-two-paths',
    steps: [
      st('Simplify', T`With $z = x + iy$: $\operatorname{Re}(1 + z) - 1 = (1 + x) - 1 = x$. So the expression is $\dfrac{x}{z} = \dfrac{x}{x + iy}$.`),
      st('First path: the real axis', T`$z = x$, $y = 0$: $\dfrac{x}{x} = 1 \to 1$ as $x \to 0$.`),
      st('Second path: the imaginary axis', T`$z = iy$, $x = 0$: $\dfrac{0}{iy} = 0 \to 0$ as $y \to 0$.`),
      st('Conclude', T`The two paths give different limits, $1 \ne 0$. A limit must be the same along every path, so the limit does not exist.`),
    ],
    check: { type: 'custom', name: 't1-two-paths' },
  }),
  sol('P6', {
    proofType: 't1-two-paths',
    steps: [
      st('Write the difference quotient', T`At any point $z$: $\dfrac{f(z + h) - f(z)}{h} = \dfrac{\operatorname{Re}(z + h) - \operatorname{Re} z}{h} = \dfrac{\operatorname{Re} h}{h}$.`),
      st('First path: real h', T`$h$ real: $\dfrac{h}{h} = 1 \to 1$.`),
      st('Second path: imaginary h', T`$h = ik$, $k$ real: $\dfrac{0}{ik} = 0 \to 0$.`),
      st('Conclude', T`The limit of the difference quotient does not exist, at any $z$. So $f(z) = \operatorname{Re} z$ is differentiable nowhere.`),
    ],
    note: T`Second proof by the Cauchy-Riemann equations: $u = x$, $v = 0$, so $u_x = 1 \ne 0 = v_y$ at every point. A function that is differentiable at a point must satisfy the equations there.`,
    check: { type: 'custom', name: 't1-two-paths' },
  }),
  sol('P7', {
    proofType: 't1-cr-constant',
    steps: [
      st('Differentiate the hypothesis', T`$u(x, y) = c$ everywhere, so $u_x = 0$ and $u_y = 0$ everywhere.`),
      st('Apply the Cauchy-Riemann equations', T`$f$ is entire, so $u_x = v_y$ and $u_y = -v_x$ at every point. Hence $v_y = 0$ and $v_x = 0$ everywhere.`),
      st('Compute the derivative', T`$f'(z) = u_x + iv_x = 0 + i\cdot 0 = 0$ for every $z$.`),
      st('Conclude', T`A function whose derivative is $0$ throughout a domain is constant there. The plane is a domain, so $f$ is constant.`),
    ],
    note: T`Directly: $v_x = v_y = 0$ everywhere means $v$ is a real constant $k$, so $f = c + ik$.`,
    traps: [T`Stopping at $v_x = v_y = 0$ without the last line that says why that makes $f$ constant.`],
    check: null,
  }),
]);

// ---------------------------------------------------------------------------------------------- Test 1 proof formats
export const PROOF_TYPES_T1 = deepFreeze([
  {
    id: 't1-both-sides', n: 12, name: 'Test 1: write z = x + iy and compute both sides', place: 'arithmetic', focus: ['t1'],
    skeleton: T`Let $z = x + iy$. Compute the left side. Compute the right side. They are the same expression, so the identity holds.`,
    when: T`"Show that ⟨an identity about conjugates, moduli, real and imaginary parts⟩", or "prove that ⟨a composition / sum⟩ has ⟨a form⟩".`,
    idea: T`An identity between complex expressions is proved by writing every number in Cartesian form and simplifying each side separately until the two sides are visibly the same. Do not start from the equation you want and work on both sides at once.`,
    template: [
      { line: T`Step 1: Name the variables. Let $z_1 = x_1 + iy_1$ and $z_2 = x_2 + iy_2$ ⟨or: let $T_1(z) = az + b$, $T_2(z) = cz + d$ with $a, c \ne 0$⟩.`, why: T`Every complex number has a Cartesian form with real $x$ and $y$.`, refs: ['concept:complex-number', 'concept:re-im'] },
      { line: T`Step 2: Compute the left side. ⟨left side⟩ $=$ ⟨multiply out, use $i^2 = -1$⟩ $=$ ⟨real part⟩ $+ i$⟨imaginary part⟩.`, why: T`The definitions: $\bar z = x - iy$, $|z| = \sqrt{x^2 + y^2}$, and the product rule.`, refs: ['concept:conjugate', 'concept:modulus', 'concept:i-squared'] },
      { line: T`Step 3: Compute the right side. ⟨right side⟩ $=$ ⟨the same kind of simplification⟩.`, why: T`The same definitions.`, refs: ['concept:conjugate'] },
      { line: T`Step 4: Compare. The two sides are the same expression. Therefore ⟨the identity⟩.`, why: T`Two complex numbers are equal when their real parts and their imaginary parts are equal.`, refs: ['concept:re-im'] },
    ],
    worked: 't1-p1',
    practice: ['t1-p2', 't1-p3'],
    tricks: [],
    traps: [T`Writing the claim as the first line and manipulating both sides. Work on one side at a time.`, T`For a composition: forgetting the condition $ac \ne 0$ that makes the result a linear transformation.`],
  },
  {
    id: 't1-two-paths', n: 13, name: 'Test 1: two paths, two limits (a limit or derivative does not exist)', place: 'limits', focus: ['t1'],
    skeleton: T`Simplify. Path 1 (real axis): limit $L_1$. Path 2 (imaginary axis): limit $L_2$. $L_1 \ne L_2$, so the limit does not exist. For "not differentiable": the same with the difference quotient and $h$.`,
    when: T`"Show that $\lim_{z\to z_0} f(z)$ does not exist", or "show that $f$ is not differentiable" for $\operatorname{Re} z$, $\bar z$, $|z|^2$.`,
    idea: T`A complex limit must give the same value along every path into the point. So one pair of paths with different limits kills it. The standard pair is the real axis ($y = 0$, or $h$ real) and the imaginary axis ($x = 0$, or $h = ik$). "Not differentiable" is the same proof applied to the difference quotient $\dfrac{f(z + h) - f(z)}{h}$.`,
    template: [
      { line: T`Step 1: Simplify. With $z = x + iy$ ⟨or: the difference quotient is $\dfrac{f(z + h) - f(z)}{h} =$ …⟩, the expression is ⟨simplified form⟩.`, why: T`Definition of the limit, or of the derivative.`, refs: ['concept:function-limit', 'concept:derivative'] },
      { line: T`Step 2: First path. Along the real axis ⟨$y = 0$ / $h$ real⟩ the expression is ⟨…⟩ $\to$ ⟨$L_1$⟩.`, why: T`A path into the point.`, refs: ['concept:function-limit'] },
      { line: T`Step 3: Second path. Along the imaginary axis ⟨$x = 0$ / $h = ik$⟩ the expression is ⟨…⟩ $\to$ ⟨$L_2$⟩.`, why: T`A second path into the same point.`, refs: ['concept:function-limit'] },
      { line: T`Step 4: Conclude. $L_1 \ne L_2$, and a limit must be the same along every path. Therefore the limit does not exist ⟨so $f$ is not differentiable at $z$⟩.`, why: T`If the limit existed, every path would give it.`, refs: ['concept:function-limit', 'concept:contrapositive'] },
    ],
    worked: 't1-p5',
    practice: ['t1-p6', 't1-3-1-2'],
    tricks: [],
    traps: [T`Two paths that agree prove nothing. To show a limit exists you need an argument that covers every path.`, T`For "not differentiable" there is a second route: show the Cauchy-Riemann equations fail ($u_x \ne v_y$).`],
  },
  {
    id: 't1-limit-quotient', n: 14, name: 'Test 1: derivative from the limit definition', place: 'derivative', focus: ['t1'],
    skeleton: T`Write $\dfrac{f(z + h) - f(z)}{h}$. Expand and cancel $h$. Let $h \to 0$. The limit exists for every $z$, so $f'(z) =$ that limit.`,
    when: T`"Use the limit definition of the derivative to show $f$ is differentiable and find $f'(z)$."`,
    idea: T`Write the difference quotient, expand the top, and cancel the factor $h$. What is left has no $h$ underneath, so the limit is found by setting $h = 0$, and it does not depend on the direction of $h$.`,
    template: [
      { line: T`Step 1: Write the difference quotient. $\dfrac{f(z + h) - f(z)}{h} =$ ⟨substitute⟩.`, why: T`Definition of the derivative: $f'(z) = \lim_{h\to 0} \dfrac{f(z + h) - f(z)}{h}$.`, refs: ['concept:derivative'] },
      { line: T`Step 2: Simplify. $=$ ⟨expand, cancel, divide by $h$⟩ $=$ ⟨expression with no $h$ in a denominator⟩.`, why: T`Algebra; $h \ne 0$ while the limit is being taken.`, refs: ['concept:complex-number'] },
      { line: T`Step 3: Take the limit. As $h \to 0$ this tends to ⟨$f'(z)$⟩, for every $z$ and from every direction.`, why: T`A polynomial in $h$ is continuous.`, refs: ['concept:function-limit', 'concept:continuity'] },
      { line: T`Step 4: Conclude. So $f$ is differentiable everywhere and $f'(z) =$ ⟨…⟩.`, why: T`The limit exists at every point.`, refs: ['concept:derivative'] },
    ],
    worked: 't1-3-1-1',
    practice: [],
    tricks: [],
    traps: [T`Plugging in $h = 0$ before cancelling: that gives $\dfrac00$.`],
  },
  {
    id: 't1-cr-analytic', n: 15, name: 'Test 1: Cauchy-Riemann with continuous partials (differentiable, analytic, entire)', place: 'cauchy-riemann', focus: ['t1'],
    skeleton: T`Name $u$, $v$. Compute $u_x, u_y, v_x, v_y$. Check $u_x = v_y$ and $u_y = -v_x$. The partials are continuous and satisfy the equations on ⟨the set⟩, so $f$ is differentiable there. $f' = u_x + iv_x$.`,
    when: T`"Use the Cauchy-Riemann equations to verify that $f$ is entire (or differentiable at …), then compute $f'(z)$."`,
    idea: T`Cauchy-Riemann is a test on the real and imaginary parts. Where the four first partials are continuous and satisfy $u_x = v_y$, $u_y = -v_x$, the function is differentiable, and $f' = u_x + iv_x$. Differentiable on the whole plane is entire. Differentiable only on a line or at a point is not analytic there, because analytic needs a whole disk.`,
    template: [
      { line: T`Step 1: Name $u$ and $v$. $f(z) = u(x, y) + iv(x, y)$ with $u =$ ⟨…⟩ and $v =$ ⟨…⟩.`, why: T`Real and imaginary parts.`, refs: ['concept:re-im'] },
      { line: T`Step 2: Compute the four partials. $u_x =$ ⟨…⟩, $u_y =$ ⟨…⟩, $v_x =$ ⟨…⟩, $v_y =$ ⟨…⟩.`, why: T`Partial derivatives from calculus.`, refs: ['concept:cauchy-riemann'] },
      { line: T`Step 3: Check the equations. $u_x = v_y$ and $u_y = -v_x$ hold ⟨at every point / exactly on the set …⟩.`, why: T`The Cauchy-Riemann equations.`, refs: ['concept:cauchy-riemann'] },
      { line: T`Step 4: Conclude. The partials are continuous and satisfy the Cauchy-Riemann equations ⟨everywhere⟩, so $f$ is differentiable ⟨everywhere: $f$ is entire⟩.`, why: T`The sufficient conditions: continuous partials plus Cauchy-Riemann give differentiability. Entire means analytic on the whole plane.`, refs: ['concept:cauchy-riemann', 'concept:analytic', 'concept:entire'] },
      { line: T`Step 5: The derivative. $f'(z) = u_x + iv_x =$ ⟨…⟩.`, why: T`The derivative taken in the $x$ direction.`, refs: ['concept:derivative'] },
    ],
    worked: 't1-3-2-1',
    practice: [],
    tricks: [],
    traps: [T`Leaving out "continuous partials".`, T`Sign: $u_y = -v_x$, with the minus.`, T`Concluding "analytic" at a point where the equations hold only at that point (such as $|z|^2$ at $0$). Practice on exactly this: Test 1 review 3.1.2.`, T`Quick self-test: $f(z) = z^2$ has $u = x^2 - y^2$, $v = 2xy$, so $u_x = 2x = v_y$ and $u_y = -2y = -v_x$ everywhere: entire, with $f' = 2x + 2iy = 2z$.`],
  },
  {
    id: 't1-cr-constant', n: 16, name: 'Test 1: Cauchy-Riemann to show a function is constant', place: 'cauchy-riemann', focus: ['t1'],
    skeleton: T`Hypothesis gives two partials equal to $0$. Cauchy-Riemann gives the other two equal to $0$. So $f' = u_x + iv_x = 0$ on a domain, and $f$ is constant.`,
    when: T`"Suppose $f = u + iv$ is analytic (entire) and ⟨$u$ is constant / $v$ is constant / $f$ is real-valued / $|f|$ is constant⟩. Prove $f$ is constant."`,
    idea: T`The hypothesis kills two of the four partial derivatives. The Cauchy-Riemann equations tie the other two to them, so all four vanish. Then $f' = u_x + iv_x = 0$ everywhere, and a function with zero derivative on a domain is constant.`,
    template: [
      { line: T`Step 1: Differentiate the hypothesis. ⟨$u = c$⟩ everywhere, so ⟨$u_x = 0$ and $u_y = 0$⟩.`, why: T`The partial derivatives of a constant are $0$.`, refs: ['concept:re-im'] },
      { line: T`Step 2: Apply Cauchy-Riemann. $f$ is analytic, so $u_x = v_y$ and $u_y = -v_x$. Hence ⟨$v_y = 0$ and $v_x = 0$⟩.`, why: T`An analytic function satisfies the Cauchy-Riemann equations.`, refs: ['concept:cauchy-riemann', 'concept:analytic'] },
      { line: T`Step 3: Compute the derivative. $f'(z) = u_x + iv_x = 0$ for every $z$.`, why: T`The formula for $f'$ in terms of the partials.`, refs: ['concept:derivative'] },
      { line: T`Step 4: Conclude. $f' = 0$ throughout a domain, so $f$ is constant.`, why: T`Zero derivative on a domain (open and connected) means constant.`, refs: ['concept:domain'] },
    ],
    worked: 't1-p7',
    practice: [],
    tricks: [],
    traps: [T`Using only one Cauchy-Riemann equation. You need both to kill both partials of $v$.`, T`For $|f|$ constant: differentiate $u^2 + v^2 = c$ in $x$ and in $y$, then use Cauchy-Riemann to solve the two equations.`],
  },
]);
