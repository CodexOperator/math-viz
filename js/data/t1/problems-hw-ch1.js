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

export const HW_CH1_PROBLEMS = deepFreeze([
  ...HW1, ...LIKE1,
]);
