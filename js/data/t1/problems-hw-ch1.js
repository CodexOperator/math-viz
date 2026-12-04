// js/data/t1/problems-hw-ch1.js — the Chapter 1 homework (HW1 to HW3) of MAT 412, worked in the professor's step style,
// and "ones like them": practice problems taken from the same exercise sets of the book. Pure data. Owner: CONTENT agent.
//
// Source of every statement: Howell and Mathews, Complex Analysis, open HTML edition (CC BY 4.0),
// https://complexanalysis.org/web/ sections 1.2 to 1.6. Numbers are the HTML edition's (Theorem 1.2.12, Identity (1.2.6)).
//   HW1: 1.2 #4(a, c, e), #5(a, b), #6(c, d); prove property (P5) and (1.2.6).
//   HW2: 1.3 #1a, 2c, 3b, 4a, 6a, 6b; 1.4 #1b, 1d, 4, 5b; 1.5 #1a, 9.
//   HW3: 1.6 #1a, 1b, 2a, 5b, 9a, 9b, 10.
// How two items of HW1 were read (the HTML edition prints Exercise 4 as one line, "Verify Identities (1.2.4)-(1.2.9)"):
//   4(a), 4(c), 4(e) are the first, third and fifth of the six numbered identities: (1.2.4), (1.2.6), (1.2.8).
//   "prove ... 1.2.6" is Identity (1.2.6), the same as 4(c). In case it meant property (P6), (P6) is in the practice set,
//   and so are the other identities of Theorem 1.2.12, so every reading is covered.
//
// Same shape as the Test 2 problems (ARCHITECTURE.md section 3.6), with three additive fields: `hw` (1, 2 or 3),
// `practice` (true for the "Like HW n" problems) and `route` (the Test 1 station the problem belongs to; these stations
// are not Test 2 places). ids: 'hw-<section>-<number>' for homework, 'pr-<section>-<number>' for practice.
// `check` is run by tools/check-math.mjs: the expression is typed from the problem statement, the expected value from
// the worked answer.
import { T, deepFreeze, c } from '../util.js';

const F = ['t1', 'all'];
const PI = Math.PI;
const S2 = Math.SQRT2;
const S3 = Math.sqrt(3);
const st = (title, text, refs = []) => ({ title, text, refs });
// One sample point per variable for the identity checks (any non-special values do).
const Z = c(1.3, -0.7);
const K = c(-2.1, 0.4);
const N = c(0.6, 1.9);
const zero = c(0, 0);

function entry(practice, id, n, sec, num, o) {
  return {
    id, kind: 'compute', focus: F,
    source: { kind: practice ? 'practice' : 'hw', label: `${practice ? 'Like ' : ''}HW${n} · ${sec} ${num}`, cat: null, n: null, section: sec },
    hw: n, practice, alsoAt: [], tricks: [], procedure: null, proofType: null, concepts: [], traps: [], check: null, viz: null,
    route: o.place, ...o,
  };
}
const hw = (id, n, sec, num, o) => entry(false, id, n, sec, num, o);
const pr = (id, n, sec, num, o) => entry(true, id, n, sec, num, o);

// ============================================================================================ HW1: section 1.2
const EX5 = T`Let $P(z) = a_nz^n + a_{n-1}z^{n-1} + \cdots + a_1z + a_0$ be a polynomial of degree $n$.`;
const EX6 = T`Let $z_1 = (x_1, y_1)$ and $z_2 = (x_2, y_2)$ be arbitrary complex numbers. Prove or disprove the following.`;

const HW1 = [
  hw('hw-1-2-4a', 1, '1.2', '#4(a)', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['conjugate', 're-im'], topic: 'the conjugate of the conjugate',
    statement: T`Verify Identity (1.2.4): $\overline{\overline{z}} = z$.`,
    idea: 'The conjugate is the mirror across the real axis. Mirror twice and you are back where you started.',
    steps: [
      st('Write z in parts', T`Let $z = x + iy$ be an arbitrary complex number, with $x$ and $y$ real.`, ['concept:re-im']),
      st('Conjugate once', T`By Definition 1.2.10 the conjugate changes the sign of the imaginary part: $\overline{z} = x - iy$.`, ['concept:conjugate']),
      st('Conjugate again', T`$\overline{z} = x + i(-y)$ has imaginary part $-y$. Changing its sign: $\overline{\overline{z}} = x - i(-y) = x + iy$.`),
      st('Conclude', T`$x + iy = z$, so $\overline{\overline{z}} = z$ for every complex number $z$.`),
    ],
    answer: { tex: T`\overline{\overline{z}} = \overline{x - iy} = x + iy = z`, text: 'conj(conj(z)) = conj(x - iy) = x + iy = z' },
    note: T`The HTML edition prints Exercise 4 as one line, "Verify Identities (1.2.4)–(1.2.9)". Part (a) is taken as the first of the six numbered identities of Theorem 1.2.12.`,
    traps: [
      T`Checking one number, such as $z = 2 + 3i$. A proof needs an arbitrary $z = x + iy$.`,
      T`Changing the sign of the real part. The mirror is across the real axis, so only $y$ changes sign.`,
    ],
    check: { type: 'value', expr: 'conj(conj(z)) - z', vars: { z: Z }, expect: zero },
  }),
  hw('hw-1-2-4c', 1, '1.2', '#4(c) and (1.2.6)', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['conjugate', 'i-squared'], topic: 'the conjugate of a product',
    statement: T`Verify Identity (1.2.6): $\overline{z_1z_2} = \overline{z_1}\;\overline{z_2}$.`,
    idea: 'Write both numbers in parts, compute the left side, compute the right side, and see the same two parts.',
    steps: [
      st('Write both numbers in parts', T`Let $z_1 = x_1 + iy_1$ and $z_2 = x_2 + iy_2$, with $x_1, y_1, x_2, y_2$ real.`, ['concept:re-im']),
      st('Compute the left side', T`$z_1z_2 = (x_1x_2 - y_1y_2) + i(x_1y_2 + x_2y_1)$, so $\overline{z_1z_2} = (x_1x_2 - y_1y_2) - i(x_1y_2 + x_2y_1)$.`, ['concept:conjugate']),
      st('Compute the right side', T`$\overline{z_1}\;\overline{z_2} = (x_1 - iy_1)(x_2 - iy_2) = x_1x_2 - ix_1y_2 - ix_2y_1 + i^2y_1y_2 = (x_1x_2 - y_1y_2) - i(x_1y_2 + x_2y_1)$.`, ['concept:i-squared']),
      st('Compare', T`The two sides have the same real part and the same imaginary part, so $\overline{z_1z_2} = \overline{z_1}\;\overline{z_2}$.`),
    ],
    answer: { tex: T`\overline{z_1z_2} = (x_1x_2 - y_1y_2) - i(x_1y_2 + x_2y_1) = \overline{z_1}\;\overline{z_2}`, text: 'conj(z1 z2) = (x1 x2 - y1 y2) - i(x1 y2 + x2 y1) = conj(z1) conj(z2)' },
    note: T`This is Exercise 4(c), the third identity of Theorem 1.2.12, and it is also the "(1.2.6)" that the assignment lists next to property (P5). If your sheet meant property (P6) there, (P6) is worked under "Like HW1".`,
    traps: [
      T`The sign of the last term: $(-iy_1)(-iy_2) = i^2y_1y_2 = -y_1y_2$, not $+y_1y_2$.`,
      T`Starting from the equation you want and changing both sides until you reach $0 = 0$. Compute each side on its own, then compare.`,
    ],
    check: { type: 'value', expr: 'conj(z*k) - conj(z)*conj(k)', vars: { z: Z, k: K }, expect: zero },
  }),
  hw('hw-1-2-4e', 1, '1.2', '#4(e)', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['conjugate', 're-im'], topic: 'Im z from z and its conjugate',
    statement: T`Verify Identity (1.2.8): $\operatorname{Im}(z) = \dfrac{z - \overline{z}}{2i}$.`,
    idea: 'Subtracting the mirror image cancels the real part and doubles the imaginary part.',
    steps: [
      st('Write z in parts', T`Let $z = x + iy$ with $x$ and $y$ real. Then $\overline{z} = x - iy$ and $\operatorname{Im}(z) = y$.`, ['concept:re-im']),
      st('Subtract', T`$z - \overline{z} = (x + iy) - (x - iy) = 2iy$.`, ['concept:conjugate']),
      st('Divide by 2i', T`$\dfrac{z - \overline{z}}{2i} = \dfrac{2iy}{2i} = y$.`),
      st('Conclude', T`$y = \operatorname{Im}(z)$, so $\operatorname{Im}(z) = \dfrac{z - \overline{z}}{2i}$.`),
    ],
    answer: { tex: T`\frac{z - \overline{z}}{2i} = \frac{2iy}{2i} = y = \operatorname{Im}(z)`, text: '(z - conj(z))/(2i) = 2iy/(2i) = y = Im(z)' },
    note: T`Part (e) is taken as the fifth numbered identity, (1.2.8). If your sheet counts the two unnumbered lines of the theorem as well, the fifth line is (1.2.7), $\operatorname{Re}(z) = \dfrac{z + \overline{z}}{2}$, which is worked under "Like HW1".`,
    traps: [
      T`Dividing by $2$ only. $\dfrac{z - \overline{z}}{2} = iy$, and $\operatorname{Im}(z)$ is the real number $y$, not $iy$.`,
      T`Writing $z - \overline{z} = 2y$. The $i$ stays: $iy - (-iy) = 2iy$.`,
    ],
    check: { type: 'value', expr: 'im(z) - (z - conj(z))/(2*i)', vars: { z: Z }, expect: zero },
  }),
  hw('hw-1-2-5a', 1, '1.2', '#5(a)', {
    kind: 'proof', place: 'arithmetic', concepts: ['conjugate'], topic: 'roots of a real polynomial come in conjugate pairs',
    statement: T`${EX5} (a) Suppose that $a_n, a_{n-1}, \ldots, a_1, a_0$ are all real. Show that, if $z_1$ is a root of $P$, then $\overline{z_1}$ is also a root. In other words, the roots must be complex conjugates, something you likely learned without proof in high school.`,
    idea: 'Conjugate the whole equation P(z₁) = 0. The bar passes through sums and products, and it does nothing to a real coefficient.',
    steps: [
      st('Write the hypothesis', T`$z_1$ is a root: $P(z_1) = a_nz_1^n + a_{n-1}z_1^{n-1} + \cdots + a_1z_1 + a_0 = 0$.`),
      st('Conjugate both sides', T`$\overline{P(z_1)} = \overline{0} = 0$.`, ['concept:conjugate']),
      st('Move the bar inside', T`By (1.2.5) the conjugate of a sum is the sum of the conjugates, and by (1.2.6) the conjugate of a product is the product of the conjugates. Using (1.2.6) $k - 1$ times gives $\overline{z_1^k} = (\overline{z_1})^k$. So $\overline{P(z_1)} = \overline{a_n}\,(\overline{z_1})^n + \overline{a_{n-1}}\,(\overline{z_1})^{n-1} + \cdots + \overline{a_1}\;\overline{z_1} + \overline{a_0}$.`),
      st('Use that the coefficients are real', T`A real number is its own conjugate: $\overline{a_k} = a_k$ for every $k$. So $\overline{P(z_1)} = a_n(\overline{z_1})^n + a_{n-1}(\overline{z_1})^{n-1} + \cdots + a_1\overline{z_1} + a_0 = P(\overline{z_1})$.`),
      st('Conclude', T`$P(\overline{z_1}) = \overline{P(z_1)} = 0$, so $\overline{z_1}$ is a root of $P$.`),
    ],
    answer: { tex: T`P(\overline{z_1}) = \overline{P(z_1)} = \overline{0} = 0`, text: 'P(conj(z1)) = conj(P(z1)) = conj(0) = 0' },
    note: T`Example: $P(z) = z^3 - 2z + 4 = (z + 2)(z^2 - 2z + 2)$ has the roots $-2$, $1 + i$ and $1 - i$.`,
    traps: [
      T`Not saying where "real" is used. It is used exactly once, in $\overline{a_k} = a_k$. With a non-real coefficient the claim is false: $z - i$ has the root $i$ and not $-i$.`,
      T`Reading the result as "there are always two roots". If $z_1$ is real, then $\overline{z_1} = z_1$ and the statement gives nothing new.`,
    ],
    check: [
      { type: 'value', expr: 'z^3 - 2*z + 4', vars: { z: c(1, 1) }, expect: zero },
      { type: 'value', expr: 'z^3 - 2*z + 4', vars: { z: c(1, -1) }, expect: zero },
      { type: 'value', expr: 'conj(z^3 - 2*z + 4) - (conj(z)^3 - 2*conj(z) + 4)', vars: { z: Z }, expect: zero },
    ],
  }),
  hw('hw-1-2-5b', 1, '1.2', '#5(b)', {
    place: 'arithmetic', concepts: ['conjugate'], topic: 'a polynomial with an unpaired root',
    statement: T`${EX5} (b) Find an example of a polynomial that has some roots occurring as complex conjugates, and some not.`,
    idea: 'By part (a) the coefficients cannot all be real. Take a factor with a conjugate pair and multiply it by z − c with c not real.',
    steps: [
      st('Build a conjugate pair', T`$(z - i)(z + i) = z^2 + 1$ has the roots $i$ and $-i$, which are conjugates of each other.`),
      st('Add a root without its conjugate', T`Multiply by $z - (1 + i)$: let $P(z) = (z^2 + 1)(z - 1 - i)$. Its roots are $i$, $-i$ and $1 + i$.`),
      st('Multiply out', T`$P(z) = z^3 - (1 + i)z^2 + z - (1 + i)$.`),
      st('Check that the conjugate of 1 + i is not a root', T`$P(1 - i) = \left((1 - i)^2 + 1\right)\left((1 - i) - 1 - i\right) = (1 - 2i)(-2i) = -4 - 2i \ne 0$.`),
    ],
    answer: { tex: T`P(z) = (z^2 + 1)(z - 1 - i) = z^3 - (1 + i)z^2 + z - (1 + i): \quad \text{roots } i,\ -i \text{ (a pair) and } 1 + i \text{ (alone)}`, text: 'P(z) = (z^2 + 1)(z - 1 - i) = z^3 - (1 + i)z^2 + z - (1 + i); roots i, -i (a conjugate pair) and 1 + i (its conjugate 1 - i is not a root)' },
    note: T`Many answers are right. Every one of them has at least one coefficient that is not real, as part (a) demands. This is the book's hint: multiply two well-chosen polynomials together.`,
    traps: [
      T`Choosing a real extra root, such as the factor $z - 2$. A real root is its own conjugate, so every root would still occur with its conjugate.`,
      T`Stopping at the factored form without checking that $1 - i$ is not a root.`,
    ],
    check: [
      { type: 'value', expr: 'z^3 - (1 + i)*z^2 + z - (1 + i)', vars: { z: c(0, 1) }, expect: zero },
      { type: 'value', expr: 'z^3 - (1 + i)*z^2 + z - (1 + i)', vars: { z: c(0, -1) }, expect: zero },
      { type: 'value', expr: 'z^3 - (1 + i)*z^2 + z - (1 + i)', vars: { z: c(1, 1) }, expect: zero },
      { type: 'value', expr: 'z^3 - (1 + i)*z^2 + z - (1 + i)', vars: { z: c(1, -1) }, expect: c(-4, -2) },
    ],
  }),
  hw('hw-1-2-6c', 1, '1.2', '#6(c)', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['re-im'], topic: 'Im of a sum',
    statement: T`${EX6} (c) $\operatorname{Im}(z_1 + z_2) = \operatorname{Im}(z_1) + \operatorname{Im}(z_2)$.`,
    idea: 'True. Addition adds the two addresses part by part, so the imaginary parts add.',
    steps: [
      st('Add by the definition', T`By Definition 1.2.1, $z_1 + z_2 = (x_1, y_1) + (x_2, y_2) = (x_1 + x_2,\ y_1 + y_2)$.`),
      st('Read the left side', T`The imaginary part is the second entry: $\operatorname{Im}(z_1 + z_2) = y_1 + y_2$.`, ['concept:re-im']),
      st('Read the right side', T`$\operatorname{Im}(z_1) = y_1$ and $\operatorname{Im}(z_2) = y_2$, so $\operatorname{Im}(z_1) + \operatorname{Im}(z_2) = y_1 + y_2$.`),
      st('Conclude', T`Both sides equal $y_1 + y_2$. The statement is true for all $z_1$ and $z_2$.`),
    ],
    answer: { tex: T`\text{True: } \operatorname{Im}(z_1 + z_2) = y_1 + y_2 = \operatorname{Im}(z_1) + \operatorname{Im}(z_2)`, text: 'True: Im(z1 + z2) = y1 + y2 = Im(z1) + Im(z2)' },
    traps: [
      T`"Proving" it with one pair of numbers. An example can only disprove; a true statement needs arbitrary $z_1$ and $z_2$.`,
      T`Writing $\operatorname{Im}(z_1) = iy_1$. The imaginary part is the real number $y_1$.`,
    ],
    check: { type: 'value', expr: 'im(z + k) - (im(z) + im(k))', vars: { z: Z, k: K }, expect: zero },
  }),
  hw('hw-1-2-6d', 1, '1.2', '#6(d)', {
    kind: 'proof', place: 'arithmetic', concepts: ['re-im', 'i-squared'], topic: 'Im of a product (false)',
    statement: T`${EX6} (d) $\operatorname{Im}(z_1z_2) = \operatorname{Im}(z_1)\operatorname{Im}(z_2)$.`,
    idea: 'False. Multiplication mixes the parts: Im(z₁z₂) = x₁y₂ + x₂y₁. One counterexample settles it: z₁ = z₂ = i.',
    steps: [
      st('Compute the left side in general', T`By Definition 1.2.4, $z_1z_2 = (x_1x_2 - y_1y_2,\ x_1y_2 + x_2y_1)$, so $\operatorname{Im}(z_1z_2) = x_1y_2 + x_2y_1$.`),
      st('Compute the right side', T`$\operatorname{Im}(z_1)\operatorname{Im}(z_2) = y_1y_2$. The two expressions look different, so look for numbers where they differ.`),
      st('Give a counterexample', T`Take $z_1 = z_2 = i = (0, 1)$. Then $z_1z_2 = i^2 = -1$, so $\operatorname{Im}(z_1z_2) = 0$. But $\operatorname{Im}(z_1)\operatorname{Im}(z_2) = 1 \cdot 1 = 1$.`, ['concept:i-squared']),
      st('Conclude', T`$0 \ne 1$, so the statement is false.`),
    ],
    answer: { tex: T`\text{False: for } z_1 = z_2 = i, \quad \operatorname{Im}(i \cdot i) = \operatorname{Im}(-1) = 0 \ne 1 = \operatorname{Im}(i)\operatorname{Im}(i)`, text: 'False: for z1 = z2 = i, Im(i*i) = Im(-1) = 0 but Im(i) Im(i) = 1' },
    traps: [
      T`Stopping at "the formulas look different". Two different-looking formulas can still be equal; a disproof needs one explicit counterexample.`,
      T`Testing with real numbers, or with $z_1 = z_2 = 1$. Then both sides are $0$ and nothing is shown.`,
    ],
    check: [
      { type: 'value', expr: 'im(i*i)', expect: zero },
      { type: 'value', expr: 'im(i)*im(i)', expect: c(1, 0) },
      { type: 'value', expr: 'im(z*k) - (re(z)*im(k) + re(k)*im(z))', vars: { z: Z, k: K }, expect: zero },
    ],
  }),
  hw('hw-1-2-p5', 1, '1.2', '(P5)', {
    kind: 'proof', place: 'arithmetic', concepts: ['complex-number'], topic: 'the commutative law for multiplication',
    statement: T`Prove property (P5), the commutative law for multiplication: $z_1z_2 = z_2z_1$.`,
    idea: 'Follow the book’s proof of (P1): write the ordered pairs, use the definition, use the commutative laws for real numbers, use the definition backwards.',
    steps: [
      st('Name the numbers', T`Let $z_1 = (x_1, y_1)$ and $z_2 = (x_2, y_2)$ be arbitrary complex numbers.`),
      st('Use the definition of multiplication', T`$z_1z_2 = (x_1, y_1)(x_2, y_2) = (x_1x_2 - y_1y_2,\ x_1y_2 + x_2y_1)$, by Definition 1.2.4, Equation (1.2.2).`),
      st('Use the commutative laws for real numbers', T`$x_1x_2 = x_2x_1$, $y_1y_2 = y_2y_1$ and $x_1y_2 + x_2y_1 = x_2y_1 + x_1y_2$. So $z_1z_2 = (x_2x_1 - y_2y_1,\ x_2y_1 + x_1y_2)$.`),
      st('Read the definition backwards', T`By Definition 1.2.4 again, $(x_2x_1 - y_2y_1,\ x_2y_1 + x_1y_2) = (x_2, y_2)(x_1, y_1) = z_2z_1$.`),
      st('Conclude', T`$z_1z_2 = z_2z_1$ for all complex numbers $z_1$ and $z_2$.`),
    ],
    answer: { tex: T`z_1z_2 = (x_1x_2 - y_1y_2,\ x_1y_2 + x_2y_1) = (x_2x_1 - y_2y_1,\ x_2y_1 + x_1y_2) = z_2z_1`, text: 'z1 z2 = (x1 x2 - y1 y2, x1 y2 + x2 y1) = (x2 x1 - y2 y1, x2 y1 + x1 y2) = z2 z1' },
    note: T`(P5) is the fifth of the nine field properties (P1) to (P9) listed in Section 1.2.`,
    traps: [
      T`Citing "multiplication is commutative" for the complex numbers. That is the statement being proved; only the laws for real numbers may be cited.`,
      T`Leaving a line without a reason. Each equals sign is either "by definition of multiplication" or "by the commutative law for real numbers".`,
    ],
    check: { type: 'value', expr: 'z*k - k*z', vars: { z: Z, k: K }, expect: zero },
  }),
];

// -------------------------------------------------------------------------------------------- Like HW1
const LIKE1 = [
  pr('pr-1-2-4b', 1, '1.2', '#4(b)', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['conjugate'], topic: 'the conjugate of a sum',
    statement: T`Verify Identity (1.2.5): $\overline{z_1 + z_2} = \overline{z_1} + \overline{z_2}$.`,
    idea: 'Write both numbers in parts and compute each side.',
    steps: [
      st('Write both numbers in parts', T`Let $z_1 = x_1 + iy_1$ and $z_2 = x_2 + iy_2$ with $x_1, y_1, x_2, y_2$ real.`),
      st('Compute the left side', T`$z_1 + z_2 = (x_1 + x_2) + i(y_1 + y_2)$, so $\overline{z_1 + z_2} = (x_1 + x_2) - i(y_1 + y_2)$.`, ['concept:conjugate']),
      st('Compute the right side', T`$\overline{z_1} + \overline{z_2} = (x_1 - iy_1) + (x_2 - iy_2) = (x_1 + x_2) - i(y_1 + y_2)$.`),
      st('Compare', T`The two sides are the same, so $\overline{z_1 + z_2} = \overline{z_1} + \overline{z_2}$.`),
    ],
    answer: { tex: T`\overline{z_1 + z_2} = (x_1 + x_2) - i(y_1 + y_2) = \overline{z_1} + \overline{z_2}`, text: 'conj(z1 + z2) = (x1 + x2) - i(y1 + y2) = conj(z1) + conj(z2)' },
    traps: [T`Using the identity inside its own proof. Compute each side from $x_1, y_1, x_2, y_2$.`],
    check: { type: 'value', expr: 'conj(z + k) - (conj(z) + conj(k))', vars: { z: Z, k: K }, expect: zero },
  }),
  pr('pr-1-2-4q', 1, '1.2', '#4, the quotient line', {
    kind: 'proof', place: 'arithmetic', concepts: ['conjugate'], topic: 'the conjugate of a quotient',
    statement: T`Verify the unnumbered identity of Theorem 1.2.12: $\overline{\left(\dfrac{z_1}{z_2}\right)} = \dfrac{\overline{z_1}}{\overline{z_2}}$ (if $z_2 \ne 0$).`,
    idea: 'Do not divide in parts. Write z₁ = (z₁/z₂)·z₂ and use the product identity (1.2.6).',
    steps: [
      st('Write z₁ as a product', T`Since $z_2 \ne 0$, $z_1 = \dfrac{z_1}{z_2} \cdot z_2$.`),
      st('Conjugate and use (1.2.6)', T`$\overline{z_1} = \overline{\left(\dfrac{z_1}{z_2}\right)} \cdot \overline{z_2}$.`, ['concept:conjugate']),
      st('Divide by the conjugate of z₂', T`$z_2 = x_2 + iy_2 \ne 0$ means $x_2$ and $y_2$ are not both $0$, so $\overline{z_2} = x_2 - iy_2 \ne 0$ too. Dividing: $\dfrac{\overline{z_1}}{\overline{z_2}} = \overline{\left(\dfrac{z_1}{z_2}\right)}$.`),
    ],
    answer: { tex: T`\overline{z_1} = \overline{\left(\frac{z_1}{z_2}\right)} \cdot \overline{z_2} \ \Rightarrow \ \overline{\left(\frac{z_1}{z_2}\right)} = \frac{\overline{z_1}}{\overline{z_2}}`, text: 'conj(z1) = conj(z1/z2) conj(z2), so conj(z1/z2) = conj(z1)/conj(z2)' },
    traps: [T`Dividing by $\overline{z_2}$ without saying why it is not $0$.`],
    check: { type: 'value', expr: 'conj(z/k) - conj(z)/conj(k)', vars: { z: Z, k: K }, expect: zero },
  }),
  pr('pr-1-2-4d', 1, '1.2', '#4(d)', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['conjugate', 're-im'], topic: 'Re z from z and its conjugate',
    statement: T`Verify Identity (1.2.7): $\operatorname{Re}(z) = \dfrac{z + \overline{z}}{2}$.`,
    idea: 'Adding the mirror image cancels the imaginary part and doubles the real part.',
    steps: [
      st('Write z in parts', T`Let $z = x + iy$ with $x$ and $y$ real. Then $\overline{z} = x - iy$ and $\operatorname{Re}(z) = x$.`),
      st('Add', T`$z + \overline{z} = (x + iy) + (x - iy) = 2x$.`),
      st('Divide by 2', T`$\dfrac{z + \overline{z}}{2} = x = \operatorname{Re}(z)$.`),
    ],
    answer: { tex: T`\frac{z + \overline{z}}{2} = \frac{2x}{2} = x = \operatorname{Re}(z)`, text: '(z + conj(z))/2 = 2x/2 = x = Re(z)' },
    traps: [T`Mixing it up with (1.2.8): the sum gives the real part (divide by $2$), the difference gives the imaginary part (divide by $2i$).`],
    check: { type: 'value', expr: 're(z) - (z + conj(z))/2', vars: { z: Z }, expect: zero },
  }),
  pr('pr-1-2-4f', 1, '1.2', '#4(f)', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['re-im', 'i-squared'], topic: 'Re and Im of iz',
    statement: T`Verify Identity (1.2.9), $\operatorname{Im}(iz) = \operatorname{Re}(z)$, and the unnumbered line above it, $\operatorname{Re}(iz) = -\operatorname{Im}(z)$.`,
    idea: 'Multiplying by i is a quarter turn: (x, y) goes to (−y, x). Read the two parts.',
    steps: [
      st('Write z in parts', T`Let $z = x + iy$ with $x$ and $y$ real.`),
      st('Multiply by i', T`$iz = i(x + iy) = ix + i^2y = -y + ix$.`, ['concept:i-squared']),
      st('Read the parts', T`$\operatorname{Re}(iz) = -y = -\operatorname{Im}(z)$ and $\operatorname{Im}(iz) = x = \operatorname{Re}(z)$.`, ['concept:re-im']),
    ],
    answer: { tex: T`iz = -y + ix: \quad \operatorname{Re}(iz) = -y = -\operatorname{Im}(z), \quad \operatorname{Im}(iz) = x = \operatorname{Re}(z)`, text: 'iz = -y + ix, so Re(iz) = -y = -Im(z) and Im(iz) = x = Re(z)' },
    traps: [T`Losing the minus sign: $i \cdot iy = i^2y = -y$.`],
    check: [
      { type: 'value', expr: 'im(i*z) - re(z)', vars: { z: Z }, expect: zero },
      { type: 'value', expr: 're(i*z) + im(z)', vars: { z: Z }, expect: zero },
    ],
  }),
  pr('pr-1-2-6a', 1, '1.2', '#6(a)', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['re-im'], topic: 'Re of a sum',
    statement: T`${EX6} (a) $\operatorname{Re}(z_1 + z_2) = \operatorname{Re}(z_1) + \operatorname{Re}(z_2)$.`,
    idea: 'True. Addition works part by part, so the real parts add.',
    steps: [
      st('Add by the definition', T`$z_1 + z_2 = (x_1 + x_2,\ y_1 + y_2)$ by Definition 1.2.1.`),
      st('Read both sides', T`$\operatorname{Re}(z_1 + z_2) = x_1 + x_2$, and $\operatorname{Re}(z_1) + \operatorname{Re}(z_2) = x_1 + x_2$.`, ['concept:re-im']),
      st('Conclude', T`Both sides equal $x_1 + x_2$. The statement is true.`),
    ],
    answer: { tex: T`\text{True: } \operatorname{Re}(z_1 + z_2) = x_1 + x_2 = \operatorname{Re}(z_1) + \operatorname{Re}(z_2)`, text: 'True: Re(z1 + z2) = x1 + x2 = Re(z1) + Re(z2)' },
    traps: [T`Giving one numerical example as the proof.`],
    check: { type: 'value', expr: 're(z + k) - (re(z) + re(k))', vars: { z: Z, k: K }, expect: zero },
  }),
  pr('pr-1-2-6b', 1, '1.2', '#6(b)', {
    kind: 'proof', place: 'arithmetic', concepts: ['re-im', 'i-squared'], topic: 'Re of a product (false)',
    statement: T`${EX6} (b) $\operatorname{Re}(z_1z_2) = \operatorname{Re}(z_1)\operatorname{Re}(z_2)$.`,
    idea: 'False. Re(z₁z₂) = x₁x₂ − y₁y₂: the imaginary parts leak into the real part through i² = −1.',
    steps: [
      st('Compute the left side in general', T`$z_1z_2 = (x_1x_2 - y_1y_2,\ x_1y_2 + x_2y_1)$, so $\operatorname{Re}(z_1z_2) = x_1x_2 - y_1y_2$. The right side is $x_1x_2$.`),
      st('Give a counterexample', T`Take $z_1 = z_2 = i$. Then $\operatorname{Re}(z_1z_2) = \operatorname{Re}(-1) = -1$, but $\operatorname{Re}(z_1)\operatorname{Re}(z_2) = 0 \cdot 0 = 0$.`),
      st('Conclude', T`$-1 \ne 0$, so the statement is false. (It holds exactly when $y_1y_2 = 0$, that is, when one of the numbers is real.)`),
    ],
    answer: { tex: T`\text{False: for } z_1 = z_2 = i, \quad \operatorname{Re}(i \cdot i) = -1 \ne 0 = \operatorname{Re}(i)\operatorname{Re}(i)`, text: 'False: for z1 = z2 = i, Re(i*i) = -1 but Re(i) Re(i) = 0' },
    traps: [T`Testing with real numbers only. For real numbers the statement is true, so they can never disprove it.`],
    check: [
      { type: 'value', expr: 're(i*i)', expect: c(-1, 0) },
      { type: 'value', expr: 're(i)*re(i)', expect: zero },
    ],
  }),
  pr('pr-1-2-p6', 1, '1.2', '(P6)', {
    kind: 'proof', place: 'arithmetic', concepts: ['complex-number'], topic: 'the associative law for multiplication',
    statement: T`Prove property (P6), the associative law for multiplication: $z_1(z_2z_3) = (z_1z_2)z_3$.`,
    idea: 'Compute both sides with the ordered-pair definition. Each side has the same eight real products.',
    steps: [
      st('Name the numbers', T`Let $z_1 = (x_1, y_1)$, $z_2 = (x_2, y_2)$ and $z_3 = (x_3, y_3)$ be arbitrary complex numbers.`),
      st('Compute the left side', T`$z_2z_3 = (x_2x_3 - y_2y_3,\ x_2y_3 + x_3y_2)$. Multiplying by $z_1$ with Definition 1.2.4: $z_1(z_2z_3) = \left(x_1(x_2x_3 - y_2y_3) - y_1(x_2y_3 + x_3y_2),\ x_1(x_2y_3 + x_3y_2) + (x_2x_3 - y_2y_3)y_1\right)$.`),
      st('Compute the right side', T`$z_1z_2 = (x_1x_2 - y_1y_2,\ x_1y_2 + x_2y_1)$. Multiplying by $z_3$: $(z_1z_2)z_3 = \left((x_1x_2 - y_1y_2)x_3 - (x_1y_2 + x_2y_1)y_3,\ (x_1x_2 - y_1y_2)y_3 + x_3(x_1y_2 + x_2y_1)\right)$.`),
      st('Expand and compare', T`By the distributive, commutative and associative laws for real numbers, both first entries equal $x_1x_2x_3 - x_1y_2y_3 - y_1x_2y_3 - y_1y_2x_3$, and both second entries equal $x_1x_2y_3 + x_1y_2x_3 + y_1x_2x_3 - y_1y_2y_3$.`),
      st('Conclude', T`The ordered pairs are equal, so $z_1(z_2z_3) = (z_1z_2)z_3$.`),
    ],
    answer: { tex: T`z_1(z_2z_3) = \left(x_1x_2x_3 - x_1y_2y_3 - y_1x_2y_3 - y_1y_2x_3,\ x_1x_2y_3 + x_1y_2x_3 + y_1x_2x_3 - y_1y_2y_3\right) = (z_1z_2)z_3`, text: 'both sides equal (x1x2x3 - x1y2y3 - y1x2y3 - y1y2x3, x1x2y3 + x1y2x3 + y1x2x3 - y1y2y3)' },
    note: T`Included because the assignment's "1.2.6" may have meant property (P6), which sits next to (P5) in the list.`,
    traps: [T`A sign slip in the first entry: three of its four terms carry a minus sign, each from one $i^2$.`],
    check: { type: 'value', expr: 'z*(k*n) - (z*k)*n', vars: { z: Z, k: K, n: N }, expect: zero },
  }),
  pr('pr-1-2-3', 1, '1.2', '#3', {
    kind: 'proof', place: 'arithmetic', proofType: 't1-both-sides', concepts: ['conjugate', 'modulus'], topic: 'z times its conjugate is real',
    statement: T`Show that $z\overline{z}$ is always a real number.`,
    idea: 'Multiply out (x + iy)(x − iy): the cross terms cancel.',
    steps: [
      st('Write z in parts', T`Let $z = x + iy$ be an arbitrary complex number. Then $\overline{z} = x - iy$.`),
      st('Multiply', T`$z\overline{z} = (x + iy)(x - iy) = x^2 - ixy + ixy - i^2y^2 = x^2 + y^2$.`, ['concept:i-squared']),
      st('Conclude', T`$x^2 + y^2$ is a real number (and it is $\ge 0$), so $z\overline{z}$ is real.`),
    ],
    answer: { tex: T`z\overline{z} = (x + iy)(x - iy) = x^2 + y^2`, text: 'z conj(z) = (x + iy)(x - iy) = x^2 + y^2, a real number' },
    traps: [T`Writing $x^2 - y^2$. The sign flips twice: $-i^2y^2 = +y^2$.`],
    check: { type: 'value', expr: 'im(z*conj(z))', vars: { z: Z }, expect: zero },
  }),
  pr('pr-1-2-7', 1, '1.2', '#7', {
    kind: 'proof', place: 'arithmetic', concepts: ['complex-number'], topic: '(1, 0) is the multiplicative identity',
    statement: T`Prove that the complex number $(1, 0)$ (which we identify with the real number 1) is the multiplicative identity for complex numbers.`,
    idea: 'Property (P7) asks for a number ζ with zζ = z for all z. Put (1, 0) into the definition of multiplication.',
    steps: [
      st('Name the number', T`Let $z = (x, y)$ be an arbitrary complex number.`),
      st('Use the definition of multiplication', T`By Definition 1.2.4, $(x, y)(1, 0) = (x \cdot 1 - y \cdot 0,\ x \cdot 0 + 1 \cdot y) = (x, y)$.`),
      st('Conclude', T`$z(1, 0) = z$ for every $z$, so $(1, 0)$ is the multiplicative identity of (P7).`),
    ],
    answer: { tex: T`(x, y)(1, 0) = (x \cdot 1 - y \cdot 0,\ x \cdot 0 + 1 \cdot y) = (x, y)`, text: '(x, y)(1, 0) = (x*1 - y*0, x*0 + 1*y) = (x, y)' },
    traps: [T`Guessing $(1, 1)$. That is the identity of the bad product of Exercise 9, not of complex multiplication: $(x, y)(1, 1) = (x - y,\ x + y)$.`],
    check: [
      { type: 'value', expr: 'z*1 - z', vars: { z: Z }, expect: zero },
      { type: 'value', expr: '(2 + 5*i)*(1 + i)', expect: c(-3, 7) },
    ],
  }),
];

// ============================================================================================ HW2: sections 1.3 to 1.5
const EX13_1 = T`Evaluate the following quantities. Put your answer in the form $a + ib$ and show your work.`;
const EX13_2 = T`Plot $z_1$ and $z_2$ as vectors, then find and plot $z_1 + z_2$ and $z_1 - z_2$ when`;
const EX13_3 = T`Which of the following points lie inside the circle $|z - i| = 2$? Explain.`;
const EX13_4 = T`Prove the following Identities for $z = x + iy$:`;
const EX13_6 = T`Sketch the sets of points determined by the following relations.`;
const EX14_1 = T`Find $\operatorname{Arg} z$ for the following values of $z$:`;
const EX14_5 = T`Express the following in $a + ib$ form:`;
const EX15_1 = T`Calculate the following:`;

const HW2 = [
  hw('hw-1-3-1a', 2, '1.3', '#1(a)', {
    place: 'distance', concepts: ['modulus', 'modulus-multiplicative'], topic: 'the modulus of a product',
    statement: T`${EX13_1} (a) $|(1 + i)(2 + i)|$.`,
    idea: 'The modulus of a product is the product of the moduli. No need to multiply out first.',
    steps: [
      st('Split the modulus', T`By Identity (1.3.6), $|(1 + i)(2 + i)| = |1 + i|\,|2 + i|$.`, ['concept:modulus-multiplicative']),
      st('Take each modulus', T`$|1 + i| = \sqrt{1^2 + 1^2} = \sqrt2$ and $|2 + i| = \sqrt{2^2 + 1^2} = \sqrt5$.`, ['concept:modulus']),
      st('Multiply', T`$\sqrt2 \cdot \sqrt5 = \sqrt{10} \approx 3.162$.`),
      st('Check the other way', T`$(1 + i)(2 + i) = 2 + i + 2i + i^2 = 1 + 3i$, and $|1 + 3i| = \sqrt{1 + 9} = \sqrt{10}$.`),
    ],
    answer: { tex: T`|(1 + i)(2 + i)| = \sqrt2 \cdot \sqrt5 = \sqrt{10} \approx 3.162`, text: '|(1 + i)(2 + i)| = sqrt(2) sqrt(5) = sqrt(10) = 3.162' },
    note: T`A modulus is a real number, so in the form $a + ib$ the answer is $\sqrt{10} + 0i$.`,
    traps: [
      T`Squaring $i$ inside the root: $|1 + i| = \sqrt{1^2 + i^2} = 0$. The modulus squares the real numbers $x$ and $y$: $\sqrt{1^2 + 1^2}$.`,
      T`Adding the moduli. $|z_1z_2| = |z_1|\,|z_2|$; the sum $|z_1| + |z_2|$ belongs to the triangle inequality.`,
    ],
    check: { type: 'value', expr: 'abs((1 + i)*(2 + i))', expect: c(Math.sqrt(10), 0) },
  }),
  hw('hw-1-3-2c', 2, '1.3', '#2(c)', {
    kind: 'sketch', place: 'arithmetic', concepts: ['complex-number', 'modulus'], topic: 'adding and subtracting vectors',
    statement: T`${EX13_2} (c) $z_1 = 1 + i\sqrt{3}$ and $z_2 = -1 + i\sqrt{3}$.`,
    idea: 'Add and subtract part by part. The sum is the diagonal of the parallelogram; the difference is the arrow from z₂ to z₁.',
    steps: [
      st('Plot the two vectors', T`$z_1 = (1, \sqrt3) \approx (1, 1.73)$ is in quadrant I and $z_2 = (-1, \sqrt3) \approx (-1, 1.73)$ is in quadrant II. Both have length $\sqrt{1 + 3} = 2$; they are mirror images across the imaginary axis, at the angles $\dfrac{\pi}{3}$ and $\dfrac{2\pi}{3}$.`),
      st('Add part by part', T`$z_1 + z_2 = (1 - 1) + i(\sqrt3 + \sqrt3) = 2\sqrt3\,i \approx 3.46i$. Plot it straight up the imaginary axis: it is the diagonal of the parallelogram (here a rhombus) with sides $z_1$ and $z_2$.`),
      st('Subtract part by part', T`$z_1 - z_2 = (1 - (-1)) + i(\sqrt3 - \sqrt3) = 2$. Plot it along the positive real axis: it is the arrow from the tip of $z_2$ to the tip of $z_1$, moved so that it starts at the origin.`),
      st('Check the picture', T`The arrow from $z_2 = (-1, \sqrt3)$ to $z_1 = (1, \sqrt3)$ is horizontal, points right and has length $2$. That agrees with $z_1 - z_2 = 2$.`),
    ],
    answer: { tex: T`z_1 + z_2 = 2\sqrt3\,i, \quad z_1 - z_2 = 2`, text: 'z1 + z2 = 2 sqrt(3) i, z1 - z2 = 2' },
    traps: [
      T`Drawing $z_1 - z_2$ from $z_1$ to $z_2$. It points from $z_2$ to $z_1$ (add it to $z_2$ and you must land on $z_1$).`,
      T`$i\sqrt3 + i\sqrt3 = 2\sqrt3\,i$, not $i\sqrt6$.`,
    ],
    check: [
      { type: 'value', expr: '(1 + i*sqrt(3)) + (-1 + i*sqrt(3))', expect: c(0, 2 * S3) },
      { type: 'value', expr: '(1 + i*sqrt(3)) - (-1 + i*sqrt(3))', expect: c(2, 0) },
    ],
  }),
  hw('hw-1-3-3b', 2, '1.3', '#3(b)', {
    place: 'distance', concepts: ['distance', 'modulus'], topic: 'inside, on or outside a circle',
    statement: T`${EX13_3} (b) $\sqrt{2} + i(\sqrt{2} + 1)$.`,
    idea: '|z − i| is the distance from z to the centre i. Inside means that distance is less than 2. Here it is exactly 2.',
    steps: [
      st('Read the circle', T`$|z - i| = 2$ is the circle with centre $i$ and radius $2$. A point is inside when $|z - i| < 2$.`, ['concept:distance']),
      st('Subtract the centre', T`$z - i = \sqrt2 + i(\sqrt2 + 1) - i = \sqrt2 + i\sqrt2$.`),
      st('Take the modulus', T`$|z - i| = \sqrt{(\sqrt2)^2 + (\sqrt2)^2} = \sqrt{4} = 2$.`, ['concept:modulus']),
      st('Compare with the radius', T`The distance equals the radius, so the point lies on the circle. It is not inside (and not outside).`),
    ],
    answer: { tex: T`|z - i| = |\sqrt2 + i\sqrt2| = 2: \quad \text{on the circle, so not inside}`, text: '|z - i| = |sqrt(2) + i sqrt(2)| = 2: the point is on the circle, so it is not inside' },
    traps: [
      T`Only two cases. There are three: $< 2$ inside, $= 2$ on the circle, $> 2$ outside.`,
      T`Using the centre $-i$. The form is $|z - a|$ with $a = i$.`,
    ],
    check: { type: 'value', expr: 'abs(sqrt(2) + i*(sqrt(2) + 1) - i)', expect: c(2, 0) },
  }),
  hw('hw-1-3-4a', 2, '1.3', '#4(a)', {
    kind: 'proof', place: 'distance', concepts: ['leg-hyp', 'modulus', 're-im'], topic: 'a leg is no longer than the hypotenuse',
    statement: T`${EX13_4} (a) Identity (1.3.2): $|x| = |\operatorname{Re}(z)| \le |z|$ and $|y| = |\operatorname{Im}(z)| \le |z|$.`,
    idea: '|x|, |y| and |z| are the two legs and the hypotenuse of a right triangle. Compare the squares, then take square roots.',
    steps: [
      st('Write the definitions', T`For $z = x + iy$: $\operatorname{Re}(z) = x$, so $|x| = |\operatorname{Re}(z)|$, and $|z| = \sqrt{x^2 + y^2}$.`, ['concept:modulus']),
      st('Compare the squares', T`$y^2 \ge 0$, so $x^2 \le x^2 + y^2$.`),
      st('Take square roots', T`The square root is increasing on $[0, \infty)$, so $\sqrt{x^2} \le \sqrt{x^2 + y^2}$. Since $\sqrt{x^2} = |x|$, this says $|x| \le |z|$.`, ['concept:leg-hyp']),
      st('Repeat for y', T`$\operatorname{Im}(z) = y$, so $|y| = |\operatorname{Im}(z)|$. And $x^2 \ge 0$ gives $y^2 \le x^2 + y^2$, so $|y| = \sqrt{y^2} \le \sqrt{x^2 + y^2} = |z|$.`),
    ],
    answer: { tex: T`|x| = \sqrt{x^2} \le \sqrt{x^2 + y^2} = |z|, \quad |y| = \sqrt{y^2} \le \sqrt{x^2 + y^2} = |z|`, text: '|x| = sqrt(x^2) <= sqrt(x^2 + y^2) = |z| and |y| = sqrt(y^2) <= sqrt(x^2 + y^2) = |z|' },
    note: T`Equality $|x| = |z|$ holds exactly when $y = 0$. This inequality comes back in Test 2 as "leg $\le$ hypotenuse" in the limit proofs.`,
    traps: [
      T`Writing $\sqrt{x^2} = x$. It is $|x|$; $x$ may be negative.`,
      T`Calling this the triangle inequality. The triangle inequality is $|z_1 + z_2| \le |z_1| + |z_2|$.`,
      T`Taking square roots without saying that the square root is increasing (that is why the inequality keeps its direction).`,
    ],
    check: [
      { type: 'value', expr: 'abs(z) - abs(re(z))', vars: { z: c(3, -4) }, expect: c(2, 0) },
      { type: 'value', expr: 'abs(z) - abs(im(z))', vars: { z: c(3, -4) }, expect: c(1, 0) },
    ],
  }),
  hw('hw-1-3-6a', 2, '1.3', '#6(a)', {
    kind: 'sketch', place: 'distance', concepts: ['distance', 'modulus'], topic: 'a circle from a modulus equation',
    statement: T`${EX13_6} (a) $|z + 1 - 2i| = 2$.`,
    idea: 'Write it as |z − a| = r. It is the circle of points at distance r from a.',
    steps: [
      st('Write it as a distance', T`$|z + 1 - 2i| = |z - (-1 + 2i)|$ is the distance from $z$ to the point $-1 + 2i$.`, ['concept:distance']),
      st('Name the set', T`The points at distance $2$ from $-1 + 2i$ form the circle with centre $-1 + 2i$ and radius $2$.`),
      st('Cartesian equation', T`With $z = x + iy$: $(x + 1)^2 + (y - 2)^2 = 4$.`),
      st('Sketch', T`Centre $(-1, 2)$. The circle passes through $(1, 2)$, $(-3, 2)$, $(-1, 4)$ and $(-1, 0)$; it touches the real axis at $-1$. Draw only the curve; the inside is not part of the set.`),
    ],
    answer: { tex: T`\text{the circle with centre } -1 + 2i \text{ and radius } 2: \quad (x + 1)^2 + (y - 2)^2 = 4`, text: 'the circle with centre -1 + 2i and radius 2: (x + 1)^2 + (y - 2)^2 = 4' },
    traps: [
      T`Centre $1 - 2i$. Read the signs from $|z - a|$: here $a = -1 + 2i$.`,
      T`Shading the disk. With $=$ the set is the curve only; $\le$ would add the inside.`,
    ],
    check: [
      { type: 'value', expr: 'abs(z + 1 - 2*i)', vars: { z: c(1, 2) }, expect: c(2, 0) },
      { type: 'value', expr: 'abs(z + 1 - 2*i)', vars: { z: c(-1, 0) }, expect: c(2, 0) },
      { type: 'value', expr: 'abs(z + 1 - 2*i)', vars: { z: c(-1 + 2 * Math.cos(1), 2 + 2 * Math.sin(1)) }, expect: c(2, 0) },
    ],
  }),
  hw('hw-1-3-6b', 2, '1.3', '#6(b)', {
    kind: 'sketch', place: 'addresses', concepts: ['re-im'], topic: 'a vertical line from Re',
    statement: T`${EX13_6} (b) $\operatorname{Re}(z + 1) = 0$.`,
    idea: 'Write z = x + iy and read the real part. One equation in x alone is a vertical line.',
    steps: [
      st('Write z in parts', T`$z + 1 = (x + 1) + iy$, so $\operatorname{Re}(z + 1) = x + 1$.`, ['concept:re-im']),
      st('Solve', T`$x + 1 = 0$ gives $x = -1$. There is no condition on $y$.`),
      st('Sketch', T`The vertical line $x = -1$: all points $-1 + iy$ with $y$ real. It passes through $-1$ on the real axis and is parallel to the imaginary axis.`),
    ],
    answer: { tex: T`\text{the vertical line } x = -1: \quad \{-1 + iy : y \text{ real}\}`, text: 'the vertical line x = -1 (all points -1 + iy, y real)' },
    traps: [
      T`Answering with the single point $z = -1$. Nothing restricts $y$, so the set is a whole line.`,
      T`Drawing the horizontal line $y = -1$. $\operatorname{Re}$ fixes $x$, so the line is vertical.`,
    ],
    check: [
      { type: 'value', expr: 're(z + 1)', vars: { z: c(-1, 5) }, expect: zero },
      { type: 'value', expr: 're(z + 1)', vars: { z: c(-1, -2.5) }, expect: zero },
    ],
  }),
  hw('hw-1-4-1b', 2, '1.4', '#1(b)', {
    place: 'staircase', concepts: ['arg-vs-arg', 'polar-form'], topic: 'Arg in quadrant II',
    statement: T`${EX14_1} (b) $-\sqrt{3} + i$.`,
    idea: 'Find the quadrant first, then the reference angle. Quadrant II: θ = π − reference angle.',
    steps: [
      st('Find the quadrant', T`$x = -\sqrt3 < 0$ and $y = 1 > 0$: quadrant II.`),
      st('Find the reference angle', T`$\tan\theta_{\text{ref}} = \dfrac{|y|}{|x|} = \dfrac{1}{\sqrt3}$, so $\theta_{\text{ref}} = \dfrac{\pi}{6}$.`),
      st('Place the angle', T`In quadrant II, $\theta = \pi - \dfrac{\pi}{6} = \dfrac{5\pi}{6}$.`, ['concept:polar-form']),
      st('State Arg', T`$\dfrac{5\pi}{6}$ lies in $(-\pi, \pi]$, so $\operatorname{Arg}(-\sqrt3 + i) = \dfrac{5\pi}{6}$. (Also $|z| = 2$, so $z = 2e^{i5\pi/6}$.)`, ['concept:arg-vs-arg']),
    ],
    answer: { tex: T`\operatorname{Arg}(-\sqrt3 + i) = \frac{5\pi}{6}`, text: 'Arg(-sqrt(3) + i) = 5 pi/6' },
    traps: [
      T`Typing $\arctan\dfrac{y}{x} = \arctan\left(-\dfrac{1}{\sqrt3}\right) = -\dfrac{\pi}{6}$. That angle is in quadrant IV and belongs to the opposite point $\sqrt3 - i$.`,
      T`Giving the set $\arg z$ when the capital $\operatorname{Arg}$ asks for one number in $(-\pi, \pi]$.`,
    ],
    check: { type: 'value', expr: 'Arg(-sqrt(3) + i)', expect: c(5 * PI / 6, 0) },
  }),
  hw('hw-1-4-1d', 2, '1.4', '#1(d)', {
    place: 'staircase', alsoAt: ['powers'], concepts: ['arg-vs-arg', 'de-moivre'], topic: 'Arg of a power',
    statement: T`${EX14_1} (d) $(1 - i)^3$.`,
    idea: 'A power multiplies the angle. Triple Arg(1 − i), then make sure the result is still in (−π, π].',
    steps: [
      st('Find Arg of the base', T`$1 - i$ is in quadrant IV with reference angle $\dfrac{\pi}{4}$, so $\operatorname{Arg}(1 - i) = -\dfrac{\pi}{4}$ and $1 - i = \sqrt2\,e^{-i\pi/4}$.`, ['concept:polar-form']),
      st('Cube', T`$(1 - i)^3 = (\sqrt2)^3 e^{-i3\pi/4}$, so $-\dfrac{3\pi}{4}$ is one argument of $(1 - i)^3$.`, ['concept:de-moivre']),
      st('Bring it to the principal range', T`$-\dfrac{3\pi}{4}$ already lies in $(-\pi, \pi]$, so $\operatorname{Arg}\left((1 - i)^3\right) = -\dfrac{3\pi}{4}$.`, ['concept:arg-vs-arg']),
      st('Check in Cartesian form', T`$(1 - i)^2 = -2i$ and $(1 - i)^3 = -2i(1 - i) = -2 - 2i$: quadrant III, reference angle $\dfrac{\pi}{4}$, so $\operatorname{Arg} = -\pi + \dfrac{\pi}{4} = -\dfrac{3\pi}{4}$.`),
    ],
    answer: { tex: T`(1 - i)^3 = -2 - 2i, \quad \operatorname{Arg}\left((1 - i)^3\right) = -\frac{3\pi}{4}`, text: '(1 - i)^3 = -2 - 2i, Arg = -3 pi/4' },
    traps: [
      T`Believing $\operatorname{Arg}(z^n) = n\operatorname{Arg} z$ always. It worked here only because $-\dfrac{3\pi}{4}$ is still in $(-\pi, \pi]$. In part (c) the doubled angle is $-\dfrac{4\pi}{3}$ and you must add $2\pi$.`,
      T`Answering $\dfrac{5\pi}{4}$. It is an argument of $-2 - 2i$ but not the principal one.`,
    ],
    check: [
      { type: 'value', expr: 'Arg((1 - i)^3)', expect: c(-3 * PI / 4, 0) },
      { type: 'value', expr: '(1 - i)^3', expect: c(-2, -2) },
    ],
  }),
  hw('hw-1-4-4', 2, '1.4', '#4', {
    kind: 'proof', place: 'staircase', concepts: ['arg-vs-arg', 'polar-form', 'euler'], topic: 'arg z₁ + arg z₂ is inside arg(z₁z₂)',
    statement: T`Show that $\arg z_1 + \arg z_2 \subseteq \arg z_1z_2$, thus completing the proof of Theorem 1.4.14.`,
    idea: 'To show a set is inside another, take an arbitrary element of the first and show it is in the second. Multiply the two exponential forms.',
    steps: [
      st('Take an arbitrary element', T`Let $\theta \in \arg z_1 + \arg z_2$. By the definition of the sum of two sets, $\theta = \phi_1 + \phi_2$ for some $\phi_1 \in \arg z_1$ and some $\phi_2 \in \arg z_2$.`),
      st('Write the exponential forms', T`By (1.4.11), $\phi_1 \in \arg z_1$ means $z_1 = r_1e^{i\phi_1}$ with $r_1 = |z_1|$, and $\phi_2 \in \arg z_2$ means $z_2 = r_2e^{i\phi_2}$ with $r_2 = |z_2|$.`, ['concept:polar-form']),
      st('Multiply', T`$z_1z_2 = r_1e^{i\phi_1}\,r_2e^{i\phi_2} = r_1r_2\,e^{i(\phi_1 + \phi_2)} = r_1r_2\,e^{i\theta}$, and $r_1r_2 = |z_1z_2| > 0$.`, ['concept:euler']),
      st('Read off the membership', T`By (1.4.11) again, $z_1z_2 = |z_1z_2|\,e^{i\theta}$ says $\theta \in \arg(z_1z_2)$.`),
      st('Conclude', T`$\theta$ was an arbitrary element of $\arg z_1 + \arg z_2$, so $\arg z_1 + \arg z_2 \subseteq \arg(z_1z_2)$.`),
    ],
    answer: { tex: T`\theta = \phi_1 + \phi_2 \ \Rightarrow \ z_1z_2 = r_1r_2\,e^{i(\phi_1 + \phi_2)} = |z_1z_2|\,e^{i\theta} \ \Rightarrow \ \theta \in \arg(z_1z_2)`, text: 'theta = phi1 + phi2 gives z1 z2 = r1 r2 e^(i(phi1 + phi2)) = |z1 z2| e^(i theta), so theta is in arg(z1 z2)' },
    note: T`Theorem 1.4.14 (HTML numbering): if $z_1 \ne 0$ and $z_2 \ne 0$, then $\arg(z_1z_2) = \arg z_1 + \arg z_2$ as sets. The book proves $\arg(z_1z_2) \subseteq \arg z_1 + \arg z_2$; this exercise is the other inclusion.`,
    traps: [
      T`Taking the theorem's own $\theta_1$ and $\theta_2$ as the element. An arbitrary element of the sum is $\phi_1 + \phi_2$ with any $\phi_1 \in \arg z_1$ and any $\phi_2 \in \arg z_2$, so use new letters.`,
      T`Writing $=$ between an angle and a set. $\theta \in \arg z$; the angle belongs to the set.`,
      T`Carrying the result over to $\operatorname{Arg}$. For principal values it can fail (Exercise 7 of this section).`,
    ],
    check: { type: 'value', expr: 'abs(z*k)*exp(i*((Arg(z) + 6*pi) + (Arg(k) - 2*pi))) - z*k', vars: { z: c(-1, S3), k: c(-S3, 1) }, expect: zero },
  }),
  hw('hw-1-4-5b', 2, '1.4', '#5(b)', {
    place: 'addresses', concepts: ['euler', 'polar-form'], topic: 'exponential form to a + ib',
    statement: T`${EX14_5} (b) $4e^{-i\frac{\pi}{2}}$.`,
    idea: 'Euler’s formula: re^(iθ) = r(cos θ + i sin θ). The angle −π/2 points straight down.',
    steps: [
      st('Use Euler’s formula', T`$4e^{-i\pi/2} = 4\left(\cos\left(-\dfrac{\pi}{2}\right) + i\sin\left(-\dfrac{\pi}{2}\right)\right)$.`, ['concept:euler']),
      st('Evaluate', T`$\cos\left(-\dfrac{\pi}{2}\right) = 0$ and $\sin\left(-\dfrac{\pi}{2}\right) = -1$.`),
      st('Write a + ib', T`$4(0 - i) = -4i$, that is, $0 - 4i$.`),
    ],
    answer: { tex: T`4e^{-i\pi/2} = 4(0 - i) = -4i`, text: '4 e^(-i pi/2) = 4(0 - i) = -4i' },
    traps: [
      T`A sign slip: $\sin\left(-\dfrac{\pi}{2}\right) = -1$, so the point is on the negative imaginary axis, not at $4i$.`,
      T`Treating $e^{-i\pi/2}$ as a real exponential and reaching for a calculator. Its modulus is $1$; it is the point at angle $-\dfrac{\pi}{2}$ on the unit circle.`,
    ],
    check: { type: 'value', expr: '4*exp(-i*pi/2)', expect: c(0, -4) },
  }),
  hw('hw-1-5-1a', 2, '1.5', '#1(a)', {
    place: 'powers', concepts: ['de-moivre', 'polar-form'], topic: 'a product of powers in polar form',
    statement: T`${EX15_1} (a) $(1 - i\sqrt{3})^3(\sqrt{3} + i)^2$.`,
    idea: 'Go to polar form. A power raises the modulus to the power and multiplies the angle; a product multiplies moduli and adds angles.',
    steps: [
      st('Write both bases in polar form', T`$1 - i\sqrt3$: $r = \sqrt{1 + 3} = 2$, quadrant IV, reference angle $\dfrac{\pi}{3}$, so $1 - i\sqrt3 = 2e^{-i\pi/3}$. And $\sqrt3 + i$: $r = 2$, quadrant I, angle $\dfrac{\pi}{6}$, so $\sqrt3 + i = 2e^{i\pi/6}$.`, ['concept:polar-form']),
      st('Take the powers', T`$(2e^{-i\pi/3})^3 = 8e^{-i\pi} = -8$ and $(2e^{i\pi/6})^2 = 4e^{i\pi/3}$.`, ['concept:de-moivre']),
      st('Multiply', T`$8e^{-i\pi} \cdot 4e^{i\pi/3} = 32e^{-i2\pi/3}$.`),
      st('Convert to a + ib', T`$32\left(\cos\dfrac{2\pi}{3} - i\sin\dfrac{2\pi}{3}\right) = 32\left(-\dfrac12 - i\dfrac{\sqrt3}{2}\right) = -16 - 16\sqrt3\,i$.`),
    ],
    answer: { tex: T`(1 - i\sqrt3)^3(\sqrt3 + i)^2 = 32e^{-i2\pi/3} = -16 - 16\sqrt3\,i`, text: '(1 - i sqrt(3))^3 (sqrt(3) + i)^2 = 32 e^(-2 pi i/3) = -16 - 16 sqrt(3) i' },
    note: T`Check: $(\sqrt3 + i)^2 = 2 + 2\sqrt3\,i$, and $-8(2 + 2\sqrt3\,i) = -16 - 16\sqrt3\,i$.`,
    traps: [
      T`The angle of $1 - i\sqrt3$ is $-\dfrac{\pi}{3}$ (quadrant IV), not $\dfrac{\pi}{3}$ or $\dfrac{2\pi}{3}$.`,
      T`Multiplying the modulus by the exponent. $2^3 = 8$ and $2^2 = 4$; it is the angle that gets multiplied.`,
    ],
    check: { type: 'value', expr: '(1 - i*sqrt(3))^3*(sqrt(3) + i)^2', expect: c(-16, -16 * S3) },
  }),
  hw('hw-1-5-9', 2, '1.5', '#9', {
    place: 'roots', concepts: ['nth-roots', 'polar-form', 'polar-equality'], topic: 'solving a fractional-power equation',
    statement: T`Find the three solutions to $z^{\frac{3}{2}} = 4\sqrt{2} + i4\sqrt{2}$.`,
    idea: 'Square both sides to clear the fraction: z³ = (right side)². Then take the three cube roots.',
    steps: [
      st('Write the right side in polar form', T`$w = 4\sqrt2 + i4\sqrt2$: $r = \sqrt{32 + 32} = 8$, quadrant I, angle $\dfrac{\pi}{4}$. So $w = 8e^{i\pi/4}$.`, ['concept:polar-form']),
      st('Clear the fraction', T`Raise both sides of $z^{3/2} = w$ to the power $2$: $z^3 = w^2 = 64e^{i\pi/2} = 64i$.`),
      st('Take the cube roots', T`Write $z = \rho e^{i\phi}$. Then $\rho^3 = 64$ and $3\phi = \dfrac{\pi}{2} + 2\pi k$, so $\rho = 4$ and $\phi = \dfrac{\pi}{6} + \dfrac{2\pi k}{3}$ for $k = 0, 1, 2$: the angles $\dfrac{\pi}{6}$, $\dfrac{5\pi}{6}$, $\dfrac{3\pi}{2}$.`, ['concept:nth-roots']),
      st('Convert to a + ib', T`$4e^{i\pi/6} = 2\sqrt3 + 2i$, $\ 4e^{i5\pi/6} = -2\sqrt3 + 2i$, $\ 4e^{i3\pi/2} = -4i$.`),
      st('Check', T`Each has modulus $4$, so its cube has modulus $64$. The cubed angles are $\dfrac{\pi}{2}$, $\dfrac{5\pi}{2} = \dfrac{\pi}{2} + 2\pi$ and $\dfrac{9\pi}{2} = \dfrac{\pi}{2} + 4\pi$: each cube is $64i = w^2$.`),
    ],
    answer: { tex: T`z = 4e^{i(\pi/6 + 2\pi k/3)},\ k = 0, 1, 2: \quad 2\sqrt3 + 2i, \quad -2\sqrt3 + 2i, \quad -4i`, text: 'z = 4 e^(i(pi/6 + 2 pi k/3)), k = 0, 1, 2: 2 sqrt(3) + 2i, -2 sqrt(3) + 2i, -4i' },
    note: T`$z^{3/2}$ has two values, $(z^{1/2})^3$ for the two square roots of $z$, and they differ by a sign. "Solution" means that one of the two values is $w$, and that is the same as $z^3 = w^2$. With the principal square root only $2\sqrt3 + 2i$ gives $w$; the other two give $-w$.`,
    traps: [
      T`Finding one solution only, from $(8e^{i\pi/4})^{2/3} = 4e^{i\pi/6}$. Add $2\pi k$ to the angle before dividing by $3$.`,
      T`Spacing the solutions by $\pi$ or by $\dfrac{\pi}{3}$. Three cube roots are $\dfrac{2\pi}{3}$ apart.`,
      T`Using $k = 3$ as a fourth solution. It gives the angle $\dfrac{\pi}{6} + 2\pi$, the same point as $k = 0$.`,
    ],
    check: [
      { type: 'value', expr: '(4*sqrt(2) + i*4*sqrt(2))^2', expect: c(0, 64) },
      { type: 'value', expr: '(2*sqrt(3) + 2*i)^3', expect: c(0, 64) },
      { type: 'value', expr: '(-2*sqrt(3) + 2*i)^3', expect: c(0, 64) },
      { type: 'value', expr: '(-4*i)^3', expect: c(0, 64) },
      { type: 'value', expr: 'sqrt(2*sqrt(3) + 2*i)^3', expect: c(4 * S2, 4 * S2) },
    ],
  }),
];

// -------------------------------------------------------------------------------------------- Like HW2
const LIKE2 = [
  pr('pr-1-3-1c', 2, '1.3', '#1(c)', {
    place: 'distance', alsoAt: ['powers'], concepts: ['modulus', 'modulus-multiplicative'], topic: 'the modulus of a high power',
    statement: T`${EX13_1} (c) $|(1 + i)^{50}|$.`,
    idea: 'Never expand a 50th power. The modulus of a power is the power of the modulus.',
    steps: [
      st('Move the power outside', T`By (1.3.6) used repeatedly, $|z^n| = |z|^n$. So $|(1 + i)^{50}| = |1 + i|^{50}$.`, ['concept:modulus-multiplicative']),
      st('Take the modulus', T`$|1 + i| = \sqrt2$.`),
      st('Simplify', T`$(\sqrt2)^{50} = 2^{25} = 33554432$.`),
    ],
    answer: { tex: T`|(1 + i)^{50}| = (\sqrt2)^{50} = 2^{25}`, text: '|(1 + i)^50| = (sqrt 2)^50 = 2^25 = 33554432' },
    traps: [T`Writing $2^{50}$. $|1 + i| = \sqrt2$, and $(\sqrt2)^{50} = 2^{25}$.`],
    check: { type: 'value', expr: 'abs((1 + i)^50)', expect: c(2 ** 25, 0) },
  }),
  pr('pr-1-3-2a', 2, '1.3', '#2(a)', {
    kind: 'sketch', place: 'arithmetic', concepts: ['complex-number'], topic: 'adding and subtracting vectors',
    statement: T`${EX13_2} (a) $z_1 = 2 + 3i$ and $z_2 = 4 + i$.`,
    idea: 'Add and subtract part by part; the sum is the diagonal of the parallelogram, the difference points from z₂ to z₁.',
    steps: [
      st('Plot the two vectors', T`$z_1 = (2, 3)$ and $z_2 = (4, 1)$, both in quadrant I, as arrows from the origin.`),
      st('Add part by part', T`$z_1 + z_2 = (2 + 4) + (3 + 1)i = 6 + 4i$: the far corner of the parallelogram with sides $z_1$ and $z_2$.`),
      st('Subtract part by part', T`$z_1 - z_2 = (2 - 4) + (3 - 1)i = -2 + 2i$: the arrow from the tip of $z_2$ to the tip of $z_1$, drawn from the origin (quadrant II).`),
    ],
    answer: { tex: T`z_1 + z_2 = 6 + 4i, \quad z_1 - z_2 = -2 + 2i`, text: 'z1 + z2 = 6 + 4i, z1 - z2 = -2 + 2i' },
    traps: [T`Computing $z_2 - z_1 = 2 - 2i$ instead. The order matters: $z_1 - z_2$ points from $z_2$ to $z_1$.`],
    check: [
      { type: 'value', expr: '(2 + 3*i) + (4 + i)', expect: c(6, 4) },
      { type: 'value', expr: '(2 + 3*i) - (4 + i)', expect: c(-2, 2) },
    ],
  }),
  pr('pr-1-3-3d', 2, '1.3', '#3(d)', {
    place: 'distance', concepts: ['distance', 'modulus'], topic: 'inside, on or outside a circle',
    statement: T`${EX13_3} (d) $\dfrac{-1}{2} + i\sqrt{3}$.`,
    idea: 'Compute the distance to the centre i and compare with the radius 2.',
    steps: [
      st('Subtract the centre', T`$z - i = -\dfrac12 + i(\sqrt3 - 1)$.`),
      st('Take the modulus', T`$|z - i|^2 = \dfrac14 + (\sqrt3 - 1)^2 = \dfrac14 + 4 - 2\sqrt3 = \dfrac{17}{4} - 2\sqrt3 \approx 0.786$, so $|z - i| \approx 0.886$.`, ['concept:modulus']),
      st('Compare with the radius', T`$0.886 < 2$, so the point is inside the circle.`, ['concept:distance']),
    ],
    answer: { tex: T`|z - i| = \sqrt{\frac{17}{4} - 2\sqrt3} \approx 0.886 < 2: \quad \text{inside}`, text: '|z - i| = sqrt(17/4 - 2 sqrt(3)) = 0.886 < 2: inside' },
    traps: [T`Comparing $|z|$ with $2$. The circle is centred at $i$, so the distance to measure is $|z - i|$.`],
    check: { type: 'value', expr: 'abs(-1/2 + i*sqrt(3) - i)', expect: c(Math.sqrt(17 / 4 - 2 * S3), 0) },
  }),
  pr('pr-1-3-4c', 2, '1.3', '#4(c)', {
    kind: 'proof', place: 'distance', concepts: ['modulus-multiplicative', 'modulus'], topic: 'the modulus of a quotient',
    statement: T`${EX13_4} (c) Identity (1.3.7): $\left|\dfrac{z_1}{z_2}\right| = \dfrac{|z_1|}{|z_2|}$, provided $z_2 \ne 0$.`,
    idea: 'Write z₁ = (z₁/z₂)·z₂ and use the product identity (1.3.6).',
    steps: [
      st('Write z₁ as a product', T`Since $z_2 \ne 0$, $z_1 = \dfrac{z_1}{z_2} \cdot z_2$.`),
      st('Take the modulus and use (1.3.6)', T`$|z_1| = \left|\dfrac{z_1}{z_2}\right|\,|z_2|$.`, ['concept:modulus-multiplicative']),
      st('Divide by |z₂|', T`$z_2 \ne 0$ gives $|z_2| \ne 0$ (only $0$ has modulus $0$). Dividing: $\left|\dfrac{z_1}{z_2}\right| = \dfrac{|z_1|}{|z_2|}$.`),
    ],
    answer: { tex: T`|z_1| = \left|\frac{z_1}{z_2}\right|\,|z_2| \ \Rightarrow \ \left|\frac{z_1}{z_2}\right| = \frac{|z_1|}{|z_2|}`, text: '|z1| = |z1/z2| |z2|, so |z1/z2| = |z1|/|z2|' },
    traps: [T`Dividing by $|z_2|$ without saying why it is not $0$.`],
    check: { type: 'value', expr: 'abs(z/k) - abs(z)/abs(k)', vars: { z: Z, k: K }, expect: zero },
  }),
  pr('pr-1-3-6c', 2, '1.3', '#6(c)', {
    kind: 'sketch', place: 'sets', alsoAt: ['distance'], concepts: ['distance', 'disk-open'], topic: 'a closed disk',
    statement: T`${EX13_6} (c) $|z + 2i| \le 1$.`,
    idea: '|z − a| ≤ r is the circle of radius r about a together with everything inside it.',
    steps: [
      st('Write it as a distance', T`$|z + 2i| = |z - (-2i)|$ is the distance from $z$ to $-2i$.`, ['concept:distance']),
      st('Name the set', T`Distance at most $1$ from $-2i$: the closed disk with centre $-2i$ and radius $1$, that is, $x^2 + (y + 2)^2 \le 1$.`),
      st('Sketch', T`Centre $(0, -2)$; the circle passes through $-i$, $-3i$, $1 - 2i$ and $-1 - 2i$. Draw the circle solid and shade the inside.`),
    ],
    answer: { tex: T`\text{the closed disk with centre } -2i \text{ and radius } 1: \quad x^2 + (y + 2)^2 \le 1`, text: 'the closed disk with centre -2i and radius 1: x^2 + (y + 2)^2 <= 1' },
    traps: [T`Centre $2i$. $z + 2i = z - (-2i)$, so the centre is $-2i$, below the real axis.`],
    check: [
      { type: 'value', expr: 'abs(z + 2*i)', vars: { z: c(0, -1) }, expect: c(1, 0) },
      { type: 'value', expr: 'abs(z + 2*i)', vars: { z: c(1, -2) }, expect: c(1, 0) },
    ],
  }),
  pr('pr-1-3-6d', 2, '1.3', '#6(d)', {
    kind: 'sketch', place: 'addresses', alsoAt: ['sets'], concepts: ['re-im'], topic: 'a half-plane from Im',
    statement: T`${EX13_6} (d) $\operatorname{Im}(z - 2i) > 6$.`,
    idea: 'Write z = x + iy and read the imaginary part. One inequality in y alone is a half-plane.',
    steps: [
      st('Write z in parts', T`$z - 2i = x + i(y - 2)$, so $\operatorname{Im}(z - 2i) = y - 2$.`, ['concept:re-im']),
      st('Solve', T`$y - 2 > 6$ gives $y > 8$.`),
      st('Sketch', T`The open half-plane above the horizontal line $y = 8$. Draw the line dashed (it is not included) and shade above it.`),
    ],
    answer: { tex: T`y > 8: \quad \text{the open half-plane above the line } y = 8`, text: 'y > 8: the open half-plane above the horizontal line y = 8' },
    traps: [T`$\operatorname{Im}(2i) = 2$, not $2i$: the condition is $y - 2 > 6$.`],
    check: { type: 'value', expr: 'im(z - 2*i)', vars: { z: c(3, 8) }, expect: c(6, 0) },
  }),
  pr('pr-1-4-1c', 2, '1.4', '#1(c)', {
    place: 'staircase', alsoAt: ['powers'], concepts: ['arg-vs-arg', 'de-moivre'], topic: 'Arg of a square: back to the home step',
    statement: T`${EX14_1} (c) $(-1 - i\sqrt{3})^2$.`,
    idea: 'Double Arg of the base. The result leaves (−π, π], so add 2π to come back.',
    steps: [
      st('Find Arg of the base', T`$-1 - i\sqrt3$ is in quadrant III with reference angle $\dfrac{\pi}{3}$, so $\operatorname{Arg}(-1 - i\sqrt3) = -\pi + \dfrac{\pi}{3} = -\dfrac{2\pi}{3}$.`),
      st('Square', T`Squaring doubles the angle: $-\dfrac{4\pi}{3}$ is one argument of $(-1 - i\sqrt3)^2$.`, ['concept:de-moivre']),
      st('Bring it to the principal range', T`$-\dfrac{4\pi}{3}$ is not in $(-\pi, \pi]$. Add $2\pi$: $\operatorname{Arg} = -\dfrac{4\pi}{3} + 2\pi = \dfrac{2\pi}{3}$.`, ['concept:arg-vs-arg']),
      st('Check in Cartesian form', T`$(-1 - i\sqrt3)^2 = 1 + 2\sqrt3\,i - 3 = -2 + 2\sqrt3\,i$: quadrant II, reference angle $\dfrac{\pi}{3}$, so $\operatorname{Arg} = \dfrac{2\pi}{3}$.`),
    ],
    answer: { tex: T`(-1 - i\sqrt3)^2 = -2 + 2\sqrt3\,i, \quad \operatorname{Arg} = \frac{2\pi}{3}`, text: '(-1 - i sqrt(3))^2 = -2 + 2 sqrt(3) i, Arg = 2 pi/3' },
    traps: [T`Stopping at $-\dfrac{4\pi}{3}$. It is an argument, but $\operatorname{Arg}$ must lie in $(-\pi, \pi]$.`],
    check: [
      { type: 'value', expr: 'Arg((-1 - i*sqrt(3))^2)', expect: c(2 * PI / 3, 0) },
      { type: 'value', expr: '(-1 - i*sqrt(3))^2', expect: c(-2, 2 * S3) },
    ],
  }),
  pr('pr-1-4-1f', 2, '1.4', '#1(f)', {
    place: 'staircase', concepts: ['arg-vs-arg', 'conjugate'], topic: 'Arg of a quotient',
    statement: T`${EX14_1} (f) $\dfrac{2}{i - 1}$.`,
    idea: 'Put the quotient in the form a + ib first, then read the quadrant.',
    steps: [
      st('Divide', T`$\dfrac{2}{-1 + i} = \dfrac{2(-1 - i)}{(-1 + i)(-1 - i)} = \dfrac{2(-1 - i)}{1 + 1} = -1 - i$.`, ['concept:conjugate']),
      st('Find the quadrant', T`$x < 0$ and $y < 0$: quadrant III, reference angle $\dfrac{\pi}{4}$.`),
      st('State Arg', T`In quadrant III, $\operatorname{Arg} = -\pi + \dfrac{\pi}{4} = -\dfrac{3\pi}{4}$.`, ['concept:arg-vs-arg']),
    ],
    answer: { tex: T`\frac{2}{i - 1} = -1 - i, \quad \operatorname{Arg} = -\frac{3\pi}{4}`, text: '2/(i - 1) = -1 - i, Arg = -3 pi/4' },
    note: T`By angles: $\operatorname{Arg} 2 = 0$ and $\operatorname{Arg}(-1 + i) = \dfrac{3\pi}{4}$, and a quotient subtracts angles: $0 - \dfrac{3\pi}{4} = -\dfrac{3\pi}{4}$, already in $(-\pi, \pi]$.`,
    traps: [T`Answering $\dfrac{5\pi}{4}$. In quadrant III the principal value is negative.`],
    check: [
      { type: 'value', expr: '2/(i - 1)', expect: c(-1, -1) },
      { type: 'value', expr: 'Arg(2/(i - 1))', expect: c(-3 * PI / 4, 0) },
    ],
  }),
  pr('pr-1-4-5d', 2, '1.4', '#5(d)', {
    place: 'addresses', concepts: ['euler', 'polar-form'], topic: 'exponential form with a negative front factor',
    statement: T`${EX14_5} (d) $-2e^{i\frac{5\pi}{6}}$.`,
    idea: 'Use Euler’s formula, then multiply by −2.',
    steps: [
      st('Use Euler’s formula', T`$e^{i5\pi/6} = \cos\dfrac{5\pi}{6} + i\sin\dfrac{5\pi}{6} = -\dfrac{\sqrt3}{2} + \dfrac12\,i$.`, ['concept:euler']),
      st('Multiply by −2', T`$-2\left(-\dfrac{\sqrt3}{2} + \dfrac12\,i\right) = \sqrt3 - i$.`),
    ],
    answer: { tex: T`-2e^{i5\pi/6} = \sqrt3 - i`, text: '-2 e^(5 pi i/6) = sqrt(3) - i' },
    note: T`$-2$ is not a modulus. The polar form of the answer is $2e^{-i\pi/6}$: the factor $-1 = e^{i\pi}$ turns the angle by $\pi$.`,
    traps: [T`Reading off $r = -2$ and $\theta = \dfrac{5\pi}{6}$. A modulus is never negative; the point is in quadrant IV.`],
    check: { type: 'value', expr: '-2*exp(i*5*pi/6)', expect: c(S3, -1) },
  }),
  pr('pr-1-4-7', 2, '1.4', '#7', {
    place: 'staircase', concepts: ['arg-vs-arg', 'polar-form'], topic: 'Arg of a product is not always the sum',
    statement: T`Let $z_1 = -1 + i\sqrt{3}$ and $z_2 = -\sqrt{3} + i$. Show that the equation $\operatorname{Arg}(z_1z_2) = \operatorname{Arg} z_1 + \operatorname{Arg} z_2$ does not hold for the specific choice of $z_1$ and $z_2$. Why not?`,
    idea: 'Compute the three principal arguments. The sum of two of them leaves (−π, π], and Arg has to come back down one full turn.',
    steps: [
      st('Find the two principal arguments', T`Both points are in quadrant II. $\operatorname{Arg} z_1 = \pi - \dfrac{\pi}{3} = \dfrac{2\pi}{3}$ and $\operatorname{Arg} z_2 = \pi - \dfrac{\pi}{6} = \dfrac{5\pi}{6}$. Their sum is $\dfrac{3\pi}{2}$.`),
      st('Multiply', T`$z_1z_2 = (-1 + i\sqrt3)(-\sqrt3 + i) = \sqrt3 - i - 3i + i^2\sqrt3 = -4i$.`),
      st('Find Arg of the product', T`$-4i$ is on the negative imaginary axis: $\operatorname{Arg}(z_1z_2) = -\dfrac{\pi}{2}$.`, ['concept:arg-vs-arg']),
      st('Compare and explain', T`$-\dfrac{\pi}{2} \ne \dfrac{3\pi}{2}$; they differ by $2\pi$. The sum $\dfrac{3\pi}{2}$ is an argument of $z_1z_2$, but it is larger than $\pi$, so it is not the principal one. For the sets, $\arg(z_1z_2) = \arg z_1 + \arg z_2$ still holds.`),
    ],
    answer: { tex: T`\operatorname{Arg}(z_1z_2) = \operatorname{Arg}(-4i) = -\frac{\pi}{2}, \quad \operatorname{Arg} z_1 + \operatorname{Arg} z_2 = \frac{2\pi}{3} + \frac{5\pi}{6} = \frac{3\pi}{2}`, text: 'Arg(z1 z2) = Arg(-4i) = -pi/2, but Arg z1 + Arg z2 = 2 pi/3 + 5 pi/6 = 3 pi/2; they differ by 2 pi' },
    traps: [T`Concluding that Theorem 1.4.14 is wrong. The theorem is about the sets $\arg$; only the principal values $\operatorname{Arg}$ fail to add.`],
    check: [
      { type: 'value', expr: '(-1 + i*sqrt(3))*(-sqrt(3) + i)', expect: c(0, -4) },
      { type: 'value', expr: 'Arg((-1 + i*sqrt(3))*(-sqrt(3) + i))', expect: c(-PI / 2, 0) },
      { type: 'value', expr: 'Arg(-1 + i*sqrt(3)) + Arg(-sqrt(3) + i)', expect: c(3 * PI / 2, 0) },
    ],
  }),
  pr('pr-1-5-1b', 2, '1.5', '#1(b)', {
    place: 'powers', concepts: ['de-moivre', 'polar-form'], topic: 'a quotient of powers in polar form',
    statement: T`${EX15_1} (b) $\dfrac{(1 + i)^3}{(1 - i)^5}$.`,
    idea: 'Polar form: a quotient divides the moduli and subtracts the angles.',
    steps: [
      st('Write both bases in polar form', T`$1 + i = \sqrt2\,e^{i\pi/4}$ and $1 - i = \sqrt2\,e^{-i\pi/4}$.`, ['concept:polar-form']),
      st('Take the powers', T`$(1 + i)^3 = (\sqrt2)^3 e^{i3\pi/4} = 2\sqrt2\,e^{i3\pi/4}$ and $(1 - i)^5 = (\sqrt2)^5 e^{-i5\pi/4} = 4\sqrt2\,e^{-i5\pi/4}$.`, ['concept:de-moivre']),
      st('Divide', T`$\dfrac{2\sqrt2}{4\sqrt2}\,e^{i(3\pi/4 + 5\pi/4)} = \dfrac12\,e^{i2\pi} = \dfrac12$.`),
    ],
    answer: { tex: T`\frac{(1 + i)^3}{(1 - i)^5} = \frac12\,e^{i2\pi} = \frac12`, text: '(1 + i)^3/(1 - i)^5 = (1/2) e^(2 pi i) = 1/2' },
    note: T`Check: $(1 + i)^3 = -2 + 2i$ and $(1 - i)^5 = (1 - i)^4(1 - i) = -4(1 - i) = -4 + 4i$, and $\dfrac{-2 + 2i}{-4 + 4i} = \dfrac12$.`,
    traps: [T`Subtracting the angles the wrong way: $\dfrac{3\pi}{4} - \left(-\dfrac{5\pi}{4}\right) = 2\pi$, not $-\dfrac{\pi}{2}$.`],
    check: { type: 'value', expr: '(1 + i)^3/(1 - i)^5', expect: c(0.5, 0) },
  }),
  pr('pr-1-5-5c', 2, '1.5', '#5(c)', {
    place: 'roots', concepts: ['nth-roots', 'polar-form'], topic: 'the four fourth roots of −64',
    statement: T`Find all the roots in both polar and Cartesian form for each expression: (c) $(-64)^{1/4}$.`,
    idea: 'Write −64 in polar form with every angle, π + 2πk. Take the fourth root of the modulus and divide the angles by 4.',
    steps: [
      st('Write −64 in polar form', T`$-64 = 64e^{i(\pi + 2\pi k)}$.`, ['concept:polar-form']),
      st('Take the fourth roots', T`Modulus: $64^{1/4} = \sqrt8 = 2\sqrt2$. Angles: $\dfrac{\pi + 2\pi k}{4} = \dfrac{\pi}{4} + \dfrac{\pi k}{2}$ for $k = 0, 1, 2, 3$, that is, $\dfrac{\pi}{4}$, $\dfrac{3\pi}{4}$, $\dfrac{5\pi}{4}$, $\dfrac{7\pi}{4}$.`, ['concept:nth-roots']),
      st('Convert to a + ib', T`$2\sqrt2\left(\cos\dfrac{\pi}{4} + i\sin\dfrac{\pi}{4}\right) = 2 + 2i$. The other three are a quarter turn apart: $-2 + 2i$, $-2 - 2i$, $2 - 2i$.`),
      st('Check one', T`$(2 + 2i)^2 = 8i$ and $(8i)^2 = -64$.`),
    ],
    answer: { tex: T`2\sqrt2\,e^{i(\pi/4 + \pi k/2)},\ k = 0, 1, 2, 3: \quad 2 + 2i, \quad -2 + 2i, \quad -2 - 2i, \quad 2 - 2i`, text: '2 sqrt(2) e^(i(pi/4 + pi k/2)), k = 0, 1, 2, 3: 2 + 2i, -2 + 2i, -2 - 2i, 2 - 2i' },
    traps: [
      T`Starting from the angle $0$. $-64$ is at the angle $\pi$, so no root is real.`,
      T`Taking the modulus as $64/4 = 16$. It is the fourth root, $2\sqrt2$.`,
    ],
    check: [
      { type: 'value', expr: '(2 + 2*i)^4', expect: c(-64, 0) },
      { type: 'value', expr: '(-2 + 2*i)^4', expect: c(-64, 0) },
      { type: 'value', expr: '(-2 - 2*i)^4', expect: c(-64, 0) },
      { type: 'value', expr: '(2 - 2*i)^4', expect: c(-64, 0) },
      { type: 'value', expr: '2*sqrt(2)*exp(i*pi/4)', expect: c(2, 2) },
    ],
  }),
];

export const HW_CH1_PROBLEMS = deepFreeze([
  ...HW1, ...LIKE1,
  ...HW2, ...LIKE2,
]);
