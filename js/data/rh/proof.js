// js/data/rh/proof.js — the 2026 proof, as publicly reconstructed, grouped by this site into four steps (the sources
// themselves use 8 to 20 steps). Pure data, no DOM.
// Owner: CONTENT agent.
//
// RH_PROOF_TYPES uses the ProofType schema (ARCHITECTURE.md 3.5), one entry per step, so the proofs station can render
// each step as "idea + template lines, each tied to what justifies it + worked problem + practice".
// RH_PROOF is the overview that orders them.
//
// HONESTY. Steps 1 to 3 are classical in style and a MAT 412 student can follow the ideas. Step 4 is research-level
// arithmetic geometry. All four are described here from third-party readings of the Lean code (most of them drafted
// with AI help and not refereed), not from a paper by the author. See js/data/rh/status.js for sources and dates.
//
// Additive fields on each step:
//   step        1..4
//   claim       Rich: what the step establishes
//   plainIdea   plain-language idea, no symbols needed
//   courseTools { concepts: course concept ids, tricks: course trick ids } the step rests on
//   newTricks   RH trick ids
//   verify      [{ text, problem }] things a student can check, with the problem that does it
//   beyond      Rich: what is beyond this course, said plainly
//   status      'classical' | 'reconstructed'
//   follow      'yes' | 'mostly' | 'idea-only' | 'no'
//   sources     keys of RH_SOURCES
import { T, deepFreeze } from '../util.js';

export const RH_PROOF = deepFreeze({
  id: 'rh-proof-2026',
  title: 'The 2026 proof in four steps',
  claim: T`For every Dirichlet character $\chi$, the zeros of $L(s, \chi)$ with $0 < \operatorname{Re} s < 1$ have $\operatorname{Re} s = \tfrac12$. The case of the trivial character is the Riemann Hypothesis for $\zeta$.`,
  chain: T`Mirror: it is enough to clear $\operatorname{Re} s > \tfrac12$. Transform: a smoothed prime sum $G$ has a transform whose poles are the zeros. Landau: an upper bound $G(x) \le x^{1/2 + \text{small}}$ on some long windows leaves no room for a pole with $\operatorname{Re} s > \tfrac12$. Squeeze: arithmetic geometry supplies that bound, with an error whose leading pair $x/m + m$ is balanced at $m \approx \sqrt{x}$.`,
  steps: ['rh-step-reflect', 'rh-step-statistic', 'rh-step-landau', 'rh-step-bound'],
  honesty: 'This outline is a reconstruction. The author has published the Lean code and a short note, not a written proof. The outline below follows third-party readings of the code. The four steps are this site’s grouping; the readings use between 8 and 20 steps, agree on the overall shape and disagree on details. Lean has checked the whole proof. No person has yet published a checked account of step 4.',
  asOf: '2026-12-03',
});

export const RH_PROOF_TYPES = deepFreeze([
  {
    id: 'rh-step-reflect', n: 11, step: 1, name: 'RH proof step 1: reflect, so only Re s > 1/2 needs clearing', place: 'rh-proof', focus: ['rh'],
    when: T`A function has a mirror symmetry $s \leftrightarrow 1 - s$ and you want to show its zeros lie on the mirror line.`,
    idea: T`A zero left of the line has a mirror image right of the line. So an empty right side means an empty left side. Characters that are not primitive only add factors $1 - \chi(p)p^{-s}$, which have no zeros for $\operatorname{Re} s > 0$.`,
    claim: T`It is enough to prove: for every primitive character $\psi$, $L(s, \psi) \ne 0$ whenever $\operatorname{Re} s > \tfrac12$.`,
    plainIdea: 'Use the mirror to halve the work. Whatever is impossible on the right of the line is then impossible on the left.',
    template: [
      { line: T`Step 1: Strip the extra factors. $L(s, \chi) = L(s, \psi)\cdot\prod_{p \mid N}\bigl(1 - \psi(p)p^{-s}\bigr)$ with $\psi$ primitive, and $|\psi(p)p^{-s}| \le p^{-\sigma} < 1$ for $\sigma > 0$.`, why: 'A number of modulus less than 1 is not 1, so no factor vanishes: same zeros for Re s > 0.', refs: ['concept:exp-polar', 'concept:modulus-multiplicative', 'concept:rh-characters'] },
      { line: T`Step 2: Mirror. The completed function satisfies $\Lambda(s, \psi) = W\,\Lambda(1 - s, \bar\psi)$ with $|W| = 1$.`, why: 'The functional equation. Taken as given: its proof is beyond this course.', refs: ['concept:rh-functional-equation'] },
      { line: T`Step 3: Move a zero across. If $L(\rho, \psi) = 0$ with $0 < \operatorname{Re}\rho < \tfrac12$, then $L(1 - \rho, \bar\psi) = 0$ and $\operatorname{Re}(1 - \rho) > \tfrac12$.`, why: 'The completing factor is finite and not zero in the strip, so both sides vanish together.', refs: ['concept:rh-functional-equation', 'concept:inequality-rules'] },
      { line: T`Step 4: Conclude by the contrapositive. No zeros with $\operatorname{Re} s > \tfrac12$ for every primitive character implies every zero in the strip has $\operatorname{Re} s = \tfrac12$.`, why: 'If "left of the line" forces "right of the line", then "nothing right" forces "nothing left".', refs: ['concept:contrapositive', 'concept:rh-proof-reflection'] },
    ],
    worked: 'rh-factor-nonzero', practice: ['rh-four-zeros'],
    tricks: ['modulus-first', 'match-mod-angle', 'reversible', 'rh-mirror', 'rh-half-plane'],
    traps: [T`The mirror image of a zero of $L(s, \psi)$ is a zero of $L(s, \bar\psi)$, the conjugate character. That is why the right half must be cleared for every primitive character, not one at a time.`],
    courseTools: { concepts: ['exp-polar', 'modulus-multiplicative', 'conjugate', 'contrapositive', 'inequality-rules'], tricks: ['modulus-first', 'match-mod-angle', 'reversible'] },
    newTricks: ['rh-mirror', 'rh-half-plane'],
    verify: [
      { text: T`$1 - 3^{-s} \ne 0$ for $\operatorname{Re} s > 0$; its zeros are on $\operatorname{Re} s = 0$.`, problem: 'rh-factor-nonzero' },
      { text: T`A zero of $\zeta$ off the line would come in a set of four.`, problem: 'rh-four-zeros' },
      { text: T`$\xi(0.3 + 7i) = \xi(0.7 - 7i)$ numerically.`, problem: 'rh-mirror-test' },
    ],
    beyond: T`The functional equation (Riemann for $\zeta$, Hecke for characters) uses a theta function, the Gamma function and Fourier analysis (see the rungs "The Gamma function" and "How the mirror is proved"). Here it is a given. The definitions of primitive character and conductor are number theory, not complex analysis.`,
    status: 'classical', follow: 'yes', sources: ['NASG', 'ZH'],
  },
  {
    id: 'rh-step-statistic', n: 12, step: 2, name: 'RH proof step 2: a smoothed prime sum whose transform has poles at the zeros', place: 'rh-proof', focus: ['rh'],
    when: T`You want to turn "where are the zeros of $L$" into "how big is a sum over primes".`,
    idea: T`Count prime powers up to $y$ with a ramp weight $(y/n - 1)$ instead of a hard cut-off. One ramp transforms to $n^{-s}/(s(s-1))$. Adding over $n$ gives $-\dfrac{L'}{L}(s)\cdot\dfrac{1}{s(s-1)}$, whose poles are the zeros of $L$. So the size of the prime sum and the position of the zeros are tied together.`,
    claim: T`With $G(y) = \sum_{n \le y} \Lambda(n)\Bigl(\dfrac{y}{n} - 1\Bigr) - y(\ln y - 1 - \gamma)$: the transform $\int_1^\infty G(y)\,y^{-s-1}\,dy$ continues to $\operatorname{Re} s > 0$ with simple poles exactly at the zeros $\rho$ of $\zeta$, and $G(y) = \ln 2\pi - \sum_\rho \dfrac{y^\rho}{\rho(\rho - 1)} + O(y^{-2})$.`,
    plainIdea: 'Build a quantity from the primes whose growth rate is set by the zero furthest to the right. Then bounding the quantity bounds the zeros.',
    template: [
      { line: T`Step 1: Transform one ramp. $\int_n^\infty \Bigl(\dfrac{y}{n} - 1\Bigr) y^{-s-1}\,dy = \dfrac{n^{-s}}{s(s-1)}$ for $\operatorname{Re} s > 1$.`, why: 'Two powers of y, two antiderivatives; the upper limit vanishes because |y^(1−s)| = y^(1−σ).', refs: ['concept:int-t-ftc', 'concept:exp-polar', 'problem:rh-ramp-transform'] },
      { line: T`Step 2: Add over prime powers. $\sum_n \Lambda(n)\,n^{-s} = -\dfrac{\zeta'(s)}{\zeta(s)}$, from the logarithm of the Euler product.`, why: 'log of a product is a sum of logs; differentiate one geometric series per prime.', refs: ['concept:rh-euler-product', 'concept:log-product', 'concept:geometric-series'] },
      { line: T`Step 3: Read the poles. $-\dfrac{\zeta'}{\zeta}(s)\cdot\dfrac{1}{s(s-1)}$ has a simple pole at each zero $\rho$ of $\zeta$; the subtracted term $y(\ln y - 1 - \gamma)$ removes the pole at $s = 1$.`, why: 'A zero of order k of f is a simple pole of f′/f with residue k.', refs: ['concept:rh-argument-principle', 'concept:two-pi-i'] },
      { line: T`Step 4: Read it backwards. Each pole $\rho$ contributes a term $-\dfrac{y^\rho}{\rho(\rho-1)}$ to $G(y)$, of size $y^{\operatorname{Re}\rho}$.`, why: 'Moving the contour of the inverse transform across a pole costs one residue; |y^ρ| = y^(Re ρ).', refs: ['concept:rh-explicit-formula', 'concept:deformation', 'concept:exp-polar'] },
    ],
    worked: 'rh-ramp-transform', practice: ['rh-g-of-y'],
    tricks: ['antiderivative', 'peel-exp', 'modulus-first', 'loop-check', 'rh-log-derivative', 'rh-growth-pole'],
    traps: [T`Expositions differ in the exact weight: a ramp $(y/n - 1)$ in two of them, a sharp cut-off with weight $(1/n - 1/y)$ in a third. The idea is the same.`,
      T`For a character $\chi$ the sum uses $\Lambda(n)\chi(n)$ and the correction term changes; the mechanism does not.`],
    courseTools: { concepts: ['int-t-def', 'int-t-ftc', 'exp-polar', 'geometric-series', 'log-product', 'two-pi-i', 'deformation'], tricks: ['antiderivative', 'peel-exp', 'modulus-first', 'loop-check'] },
    newTricks: ['rh-log-derivative', 'rh-growth-pole'],
    verify: [
      { text: T`The ramp integral, by hand, and numerically for $n = 3$, $s = 2.5$: $0.0171067$.`, problem: 'rh-ramp-transform' },
      { text: T`$G(10) = 1.8608$ by hand; $G(y)$ stays within $0.0462\sqrt{y}$ of $\ln 2\pi$ at $y = 10, 100, 1000, 10^4$.`, problem: 'rh-g-of-y' },
      { text: T`The zeros rebuild a prime count: $\psi(100.5)$ from 200 pairs of zeros.`, problem: 'rh-psi-waves' },
    ],
    beyond: T`Residues and the residue theorem are Chapter 8, after Test 2 (see the rung "Laurent series and residues"). The transform is a Mellin transform, and reading it backwards is Perron's formula (see the rung "Mellin and Perron"). Justifying the contour shift needs growth bounds on $\zeta'/\zeta$ in vertical strips. The continuation of $\zeta$ itself is taken as given.`,
    status: 'classical', follow: 'mostly', sources: ['NASG', 'ZH', 'SLJ'],
  },
  {
    id: 'rh-step-landau', n: 13, step: 3, name: 'RH proof step 3: a one-sided bound on some windows pushes the poles away', place: 'rh-proof', focus: ['rh'],
    when: T`You have only an upper bound on a function, only on some stretches, and you want to show its transform has no pole in a region.`,
    idea: T`Three moves. Combine characters with positive weights (the $g$ of a complex character is complex-valued, and an upper bound needs a real function). Each character then contributes a non-negative multiple of the same number $-\dfrac{1}{\rho(\rho - 1)}$ at a zero $\rho$, so the contributions add: nothing cancels. The $k$-th Taylor coefficient of the transform averages $g$ against a bump centred at $k/\beta$ with relative width about $k^{-1/2}$, so a high coefficient only sees one window. A bound on the window bounds the coefficient; a pole too close would make the coefficients too big. Contradiction.`,
    claim: T`Combine the $G$ of the characters in a family with positive weights into $G_\psi$. Suppose that for every small $\varepsilon > 0$ there are arbitrarily large $Y$ with $G_\psi(x) \le x^{1/2 + 9\varepsilon}$ for all $x$ in $[Y, Y^{3/2}]$. Then $L(s, \psi)$ has no zero with $\operatorname{Re} s > \tfrac12$.`,
    plainIdea: 'Small Taylor coefficients mean no nearby bad point. Arrange for the coefficients to be controlled by the part of the prime sum you can bound.',
    template: [
      { line: T`Step 1: Suppose a zero $\rho$ with $\operatorname{Re}\rho > \tfrac12$. Choose $\theta$ with $\tfrac12 < \theta < \operatorname{Re}\rho$, then $\varepsilon$ with $\tfrac12 + 9\varepsilon \le \theta$.`, why: 'Proof by contradiction. The order matters: first the zero, then θ, then ε.', refs: ['concept:contrapositive', 'concept:inequality-rules'] },
      { line: T`Step 2: Positive weights. In $G_\psi$ each character contributes a non-negative multiple of the same number $-\dfrac{1}{\rho(\rho - 1)}$ to the residue at $\rho$, so the contributions add and the pole at $\rho$ cannot cancel.`, why: 'Non-negative multiples of one complex number all point the same way: the equality case of the triangle inequality. Characters are combined at all because an upper bound needs a real-valued function.', refs: ['concept:triangle-inequality', 'concept:rh-residue', 'concept:rh-landau-theorem'] },
      { line: T`Step 3: Localize. $\dfrac{(-1)^k}{k!}\hat g^{(k)}(s) = \int_0^\infty g(u)\,\dfrac{u^k}{k!}\,e^{-su}\,du$, and the weight is a bump at $u = k/\beta$ of relative width about $k^{-1/2}$. Choose $k$ so the bump sits in the window.`, why: 'Differentiating e^(−su) k times in s brings down (−u)^k. The peak is where the derivative of u^k e^(−βu) is zero.', refs: ['concept:taylor-coeff', 'problem:rh-bump'] },
      { line: T`Step 4: Bound the coefficients. The window bound $g \le e^{\theta u}$ gives Taylor coefficients of size at most about $(\beta - \theta)^{-k}$.`, why: 'Bound the integrand, then integrate: the same shape as an ML estimate.', refs: ['concept:ml-inequality', 'concept:cauchy-inequality'] },
      { line: T`Step 5: Contradiction. A pole at distance $d < \beta - \theta$ from $s$ forces coefficients of size about $d^{-k}$, larger than $(\beta - \theta)^{-k}$ for large $k$. So there is no such zero.`, why: 'Radius of convergence = distance to the nearest bad point, read backwards.', refs: ['concept:radius', 'concept:nearest-singularity', 'problem:rh-coeff-pole'] },
    ],
    worked: 'rh-coeff-pole', practice: ['rh-bump'],
    tricks: ['nearest-bad-point', 'ratio-radius', 'ml', 'triangle-bound', 'rh-positivity', 'rh-growth-pole'],
    traps: [T`The bound is one-sided (only $G \le \dots$) and holds only on some windows. The classical Landau theorem needs more. Making do with less is the point of this step.`,
      T`The constants ($9\varepsilon$, the window $[Y, Y^{3/2}]$, the weights) come from one AI-assisted guide to the Lean code. Another write-up has different constants. Treat them as illustrative.`,
      T`There is a second route to this step. The AI-written account hosted by Rubinstein also derives the window criterion from the Kaczorowski-Pintz theorem on sign changes.`],
    courseTools: { concepts: ['taylor-coeff', 'radius', 'nearest-singularity', 'cauchy-inequality', 'liouville', 'ml-inequality', 'triangle-inequality', 'contrapositive'], tricks: ['nearest-bad-point', 'ratio-radius', 'ml', 'triangle-bound'] },
    newTricks: ['rh-positivity', 'rh-growth-pole'],
    verify: [
      { text: T`$\dfrac{1}{d - z}$ has coefficients $d^{-k-1}$ and radius $d$; coefficients bounded by $Cr^{-k}$ mean no bad point within $r$.`, problem: 'rh-coeff-pole' },
      { text: T`The bump $u^k e^{-\beta u}/k!$ peaks at $k/\beta$ with relative width $1/\sqrt{k+1}$.`, problem: 'rh-bump' },
    ],
    beyond: T`Making "about" precise: the two-sided size of the coefficients near a pole, how the one-sided bound controls the integral (it uses $|g| + g = 2\max(g, 0)$), and uniformity in $k$. The Laplace transform is Chapter 11 of the book. The idea is Liouville-style; the bookkeeping is graduate analytic number theory. The classical theorem behind it is Landau's theorem (see the rung "Landau's theorem").`,
    status: 'reconstructed', follow: 'mostly', sources: ['NASG', 'ZH', 'SLJ', 'RUBZ', 'WP'],
  },
  {
    id: 'rh-step-bound', n: 14, step: 4, name: 'RH proof step 4: the bound, from theta lifts and a balance at √x', place: 'rh-proof', focus: ['rh'],
    when: T`A bound has to come from outside analysis: from arithmetic.`,
    idea: T`Reported outline. Build an arithmetic object using a chain of $m$ theta lifts. Measure it at the primes (how divisible it is, which is a weighted prime sum like $G$) and at infinity (how big it is). The product formula links the two measurements and leaves an error whose leading pair has the shape $x/m + m$. Choose $m \approx \sqrt{x}$.`,
    claim: T`For each primitive $\psi$ and small $\varepsilon$, there are arbitrarily large $Y$ with $G_\psi(x) \le x^{1/2 + 9\varepsilon}$ on $[Y, Y^{3/2}]$. This is the hypothesis of step 3.`,
    plainIdea: 'Measure one thing two ways and compare. A free parameter trades one error against another, and the best trade is at the square root.',
    template: [
      { line: T`Step 1: Build. A lattice of automorphic forms over a CM field, using a chain of $m$ theta lifts between unitary groups. (Modelled on Stepanov's method for curves over finite fields, where the chain plays the part of "vanishing to order $m$".)`, why: 'Reported by third-party readings of the Lean code. Research level; not explained here.', refs: ['concept:rh-proof-arithmetic'] },
      { line: T`Step 2: Measure twice. At the finite primes each lift adds divisibility, and the total is a weighted prime sum. At infinity the sizes of periods give the other side. The product formula (or a slope inequality) links them.`, why: 'If A ≤ Q and Q ≤ B then A ≤ B: an inequality between two computable things. An ML bound has the same shape.', refs: ['concept:rh-proof-arithmetic', 'concept:ml-inequality'] },
      { line: T`Step 3: Balance. The comparison leaves an error with a pair of terms $\dfrac{x}{m} + m$. Take $m \approx \sqrt{x}$: that pair is about $2\sqrt{x}$.`, why: 'One term falls with m, one rises; they are equal at m = √x. This is where the 1/2 of RH comes from. The write-ups list further error terms (one gives x/m + m + xm/k + k/n²); x/m + m is the pair that sets the exponent, provided the others are no larger.', refs: ['concept:inequality-rules', 'problem:rh-balance'] },
      { line: T`Step 4: Hand over. The result is $G_\psi(x) \le x^{1/2 + 9\varepsilon}$ on the windows where the arithmetic costs are under control. Step 3 turns that into "no zero with $\operatorname{Re} s > \tfrac12$".`, why: 'The costs (denominators) are reported to be controlled only on some windows, which is why step 3 was built to need no more.', refs: ['concept:rh-proof-landau'] },
    ],
    worked: 'rh-balance', practice: [],
    tricks: ['ml', 'rename', 'rh-balance', 'rh-measure-twice'],
    traps: [T`A MAT 412 student cannot follow this step, and as of 1 December 2026 no person has published a checked account of it. Lean has checked it.`,
      T`Every public description was read out of the Lean code by other people, mostly with AI help, and each author says it is unverified. Names inside the code are not checked for meaning.`,
      T`The write-ups disagree on details. The main term: one says it is computed (Chowla-Selberg formula), one says it cancels, and a third writes it out explicitly but rests the match on inputs quoted from Lean. The constants differ too.`,
      T`"Four steps" is this site's grouping. The sources split the argument into 8 to 20 steps.`],
    courseTools: { concepts: ['inequality-rules', 'ml-inequality'], tricks: ['ml', 'rename'] },
    newTricks: ['rh-balance', 'rh-measure-twice'],
    verify: [
      { text: T`$\min_m (x/m + m) = 2\sqrt{x}$ at $m = \sqrt{x}$; at $x = 10^6$: $10100,\ 2000,\ 10100$.`, problem: 'rh-balance' },
    ],
    beyond: T`Almost all of it: automorphic forms on unitary groups, theta lifts, CM fields, Galois representations, Iwasawa theory (reported: Ferrero-Washington, Euler systems), Arakelov geometry and slope inequalities. This is the frontier of number theory. One expert's first read was that it draws on much of the last fifty years of the subject.`,
    status: 'reconstructed', follow: 'no', sources: ['NASG', 'ZH', 'SLJ', 'VIN', 'RUBZ', 'ETO', 'WP'],
  },
]);
