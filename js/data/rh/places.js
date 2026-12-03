// js/data/rh/places.js — the map of the experimental Riemann Hypothesis focus. Pure data, no DOM.
// Owner: CONTENT agent. Schema: ARCHITECTURE.md 3.2 (same fields as js/data/t2/places.js), so the generic place page
// can render an RH place. Ids start with 'rh-' and are meant to be registry station ids / routes.
//
// The story: "The Walk That Never Quite Closes".
//   Test 1 said: one point, two addresses. Test 2 said: every sum is a walk. Here the walk is zeta(s) = sum of n^(-s).
//   Each step n^(-s) is an arrow with two addresses: Re s sets its length, Im s sets its turn (the e^z trade again).
//   Right of Re s = 1 the walk settles. Left of it the walk spirals forever around a centre, and that centre is the
//   continued zeta(s). A zero is a height where the centre of the spiral is home (the origin).
//   The Riemann Hypothesis says that only happens on the line Re s = 1/2.
//
// Additive fields (the UI may ignore them):
//   walk      one sentence: this place in the walk story
//   reuses    course trick ids (js/data/t2/tricks.js) re-used here. `tricks` = reuses + the RH tricks, so a page that
//             lists place.tricks shows both.
//   from      course places (Test 1 or Test 2 station ids) this place grows out of, with a one-line reason
//   follow    'yes' | 'mostly' | 'idea-only' | 'no'
//   vizIdea   a sketch of the visual a UI agent could build (no module exists yet, so viz is null)
import { T, deepFreeze } from '../util.js';

export const RH_STORY = deepFreeze({
  id: 'rh',
  title: 'The Walk That Never Quite Closes',
  label: 'Riemann (experimental)',
  tagline: T`The same tricks, one more walk: add the arrows $n^{-s}$ and ask where the total is zero.`,
  lede: [
    T`Test 1: one point, two addresses. Test 2: every sum is a walk. Now walk $\zeta(s) = 1^{-s} + 2^{-s} + 3^{-s} + \dots$`,
    T`Each step $n^{-s}$ is an arrow. $\operatorname{Re} s$ sets its length $n^{-\sigma}$. $\operatorname{Im} s$ sets its turn $-t\ln n$. It is the $e^z$ address trade from Chapter 5.`,
    T`Right of $\operatorname{Re} s = 1$ the walk settles. Left of it the walk spirals around a centre and never closes. The centre is the continued $\zeta(s)$.`,
    T`A zero is a height where the centre of the spiral is home. The Riemann Hypothesis: that only happens on the line $\operatorname{Re} s = \tfrac12$.`,
  ],
  honesty: 'The 2026 proof is machine-checked in Lean. No refereed, human-written explanation exists yet. Places 1 to 9 are textbook mathematics. Place 10 is a reconstruction of the proof made by other people, mostly with AI help, from the Lean code. Read it as a map, not as a certificate.',
  levelWord: 'Floor',
  asOf: '2026-12-03',
});

// Menu parts for the RH focus (the UI agent copies these into FOCI.rh.parts in js/data/focus.js).
export const RH_PARTS = deepFreeze([
  { part: 'XI', title: 'Arrows', note: 'n^(−s), half-planes', stations: ['rh-arrows', 'rh-series'] },
  { part: 'XII', title: 'The walk and the wall', note: 'zeta, continuation, the mirror', stations: ['rh-zeta', 'rh-wall', 'rh-mirror'] },
  { part: 'XIII', title: 'Zeros and primes', note: 'counting loops, prime waves, characters', stations: ['rh-zeros', 'rh-count', 'rh-primes', 'rh-characters'] },
  { part: 'XIV', title: 'The proof and the trust', note: 'four steps; what Lean checked', stations: ['rh-proof', 'rh-trust'] },
]);

export const RH_SPINE = deepFreeze([
  { n: 1, label: 'Floor 1', thread: 'T5', title: 'Each arrow has two addresses',
    text: 'n^(−s) = e^(−s ln n). The real part of s is the length of the arrow, the imaginary part is its turn. Take the modulus first and only Re s is left, so regions of convergence are half-planes.',
    places: ['rh-arrows', 'rh-series'] },
  { n: 2, label: 'Floor 2', thread: 'T4', title: 'The walk settles, then spirals',
    text: 'For Re s > 1 the arrows shrink fast enough and the walk ends at ζ(s). Past the wall it spirals around a centre. A better formula names the centre, and a mirror pairs s with 1 − s.',
    places: ['rh-zeta', 'rh-wall', 'rh-mirror'] },
  { n: 3, label: 'Floor 3', thread: 'T6', title: 'Zeros are bad points, and loops count them',
    text: 'A zero of ζ is a simple pole of ζ′/ζ. A loop integral counts them, and moving a contour across them turns each zero into a wave in the count of primes.',
    places: ['rh-zeros', 'rh-count', 'rh-primes', 'rh-characters'] },
  { n: 4, label: 'Floor 4', thread: 'T6', title: 'Push the bad points away',
    text: 'The 2026 proof: mirror, a smoothed prime sum whose transform has poles at the zeros, a one-sided bound that pushes those poles off the right half, and an arithmetic squeeze that supplies the bound.',
    places: ['rh-proof', 'rh-trust'] },
]);

export const RH_PLACES = deepFreeze([
  {
    id: 'rh-arrows', n: 1, title: 'Spinning Arrows: n^(−s)', short: 'Arrows', section: '5.1, 5.3', part: 'XI',
    threads: ['T5'], line: 1,
    lede: T`For a positive integer $n$, the power $n^{-s}$ means $e^{-s\ln n}$. Write $s = \sigma + it$ and peel: a real stretch $n^{-\sigma}$ times a pure turn $e^{-it\ln n}$.`,
    say: [
      T`Length: $|n^{-s}| = n^{-\sigma}$. Only $\operatorname{Re} s$ sets it.`,
      T`Turn: the angle is $-t\ln n$. Only $\operatorname{Im} s$ sets it, and arrow $n$ spins at speed $\ln n$.`,
      T`It is $e^{x+iy} = e^x e^{iy}$ with $x = -\sigma\ln n$ and $y = -t\ln n$.`,
    ],
    formulas: [{ tex: T`n^{-s} = e^{-s\ln n} = n^{-\sigma}\,e^{-it\ln n}`, note: 'exp of a sum is a product: Chapter 5' }],
    concepts: ['rh-n-to-minus-s', 'exp-polar', 'exp-add-rule', 'modulus-multiplicative'],
    reuses: ['peel-exp', 'modulus-first', 'match-mod-angle'],
    tricks: ['peel-exp', 'modulus-first', 'match-mod-angle'],
    procedures: [], proofs: [], viz: null,
    walk: 'One step of the walk. The Cartesian address of s becomes the polar address of the arrow.',
    from: [{ place: 'exp', why: 'e^z turns (x, y) into (r, θ) = (e^x, y). Here z = −s ln n.' }, { place: 'addresses', why: 'One arrow, two addresses: length and turn.' }],
    follow: 'yes',
    vizIdea: 'Drag s in a small plane; show the arrows 1^(−s) … 12^(−s) from the origin, each with its length and angle.',
  },
  {
    id: 'rh-series', n: 2, title: 'From Disk to Half-Plane', short: 'Half-planes', section: '4.3, 4.4', part: 'XI',
    threads: ['T4', 'T5'], line: 1,
    lede: T`A power series $\sum c_n z^n$ converges in a disk. A Dirichlet series $\sum a_n n^{-s}$ converges in a half-plane $\operatorname{Re} s > \sigma_0$. The reason is one line: $|n^{-s}|$ only sees $\sigma$.`,
    say: [
      T`Modulus first: $\bigl|\sum a_n n^{-s}\bigr| \le \sum |a_n|\,n^{-\sigma}$. Then compare with a real series.`,
      T`$\sum n^{-\sigma}$ converges exactly when $\sigma > 1$. So $\sum n^{-s}$ converges absolutely for $\operatorname{Re} s > 1$.`,
      T`A vertical line plays the part of the circle of convergence.`,
    ],
    formulas: [{ tex: T`\sum_{k=0}^{\infty} 2^{-ks} = \frac{1}{1 - 2^{-s}}, \quad \operatorname{Re} s > 0`, note: 'a geometric series in z = 2^(−s): the disk |z| < 1 is the half-plane Re s > 0' }],
    concepts: ['rh-dirichlet-series', 'power-series', 'radius', 'geometric-series', 'abs-convergence'],
    reuses: ['modulus-first', 'geometric-disguise', 'ratio-radius', 'nearest-bad-point', 'triangle-bound'],
    tricks: ['modulus-first', 'geometric-disguise', 'ratio-radius', 'nearest-bad-point', 'triangle-bound', 'rh-half-plane'],
    procedures: [], proofs: [], viz: null,
    walk: 'Whether the walk settles depends on the lengths of its steps only, so on Re s only.',
    from: [{ place: 'disk', why: 'Same test, new shape: the region where the lengths are summable.' }, { place: 'series', why: 'Absolute convergence and the geometric series.' }],
    follow: 'yes',
    vizIdea: 'Side by side: the disk |z| < 1 and its image under z = 2^(−s), the half-plane Re s > 0, with the bad points 2πik/ln 2 on the edge.',
  },
  {
    id: 'rh-zeta', n: 3, title: 'Zeta: One Walk, Two Recipes', short: 'Zeta', section: '4.1, 4.3', part: 'XII',
    threads: ['T4'], line: 2,
    lede: T`$\zeta(s) = \sum n^{-s}$ for $\operatorname{Re} s > 1$. Euler: the same number is a product over primes, one geometric series per prime.`,
    say: [
      T`Sum over integers: $\zeta(2) = 1 + \tfrac14 + \tfrac19 + \dots = \pi^2/6$. The gap after $N$ terms is about $1/N$.`,
      T`Product over primes: $\zeta(s) = \prod_p \dfrac{1}{1 - p^{-s}}$, because every $n$ factors into primes in exactly one way.`,
      T`A convergent product of nonzero factors is not zero. So $\zeta(s) \ne 0$ for $\operatorname{Re} s > 1$.`,
    ],
    formulas: [
      { tex: T`\zeta(s) = \sum_{n=1}^{\infty} \frac{1}{n^{s}} = \prod_{p} \frac{1}{1 - p^{-s}}, \quad \operatorname{Re} s > 1`, note: 'the bridge between adding over integers and multiplying over primes' },
    ],
    concepts: ['rh-zeta-def', 'rh-euler-product', 'series-def', 'geometric-series'],
    reuses: ['modulus-first', 'triangle-bound', 'geometric-disguise', 'peel-exp'],
    tricks: ['modulus-first', 'triangle-bound', 'geometric-disguise', 'peel-exp', 'rh-half-plane'],
    procedures: [], proofs: [], viz: null,
    walk: 'Right of the wall the walk settles, and the product says it never settles at home.',
    from: [{ place: 'series', why: 'Partial sums and the geometric series.' }, { place: 'sequences', why: 'The partial sums are a sequence with a limit.' }],
    follow: 'yes',
    vizIdea: 'The walk of partial sums of ζ(s) for a draggable s with Re s > 1, next to the partial Euler products closing in on the same point.',
  },
  {
    id: 'rh-wall', n: 4, title: 'Past the Wall: The Walk That Never Quite Closes', short: 'Past the wall', section: '4.4', part: 'XII',
    threads: ['T4', 'T6'], line: 2,
    lede: T`At $s = 1$ the series is the harmonic series: a wall. Left of it the raw walk does not settle. It spirals. The function still makes sense there, by a better formula.`,
    say: [
      T`$\sum z^n$ dies at $|z| = 1$ but $\dfrac{1}{1 - z}$ does not. Same function, better formula. Only the bad point $z = 1$ is a real obstacle.`,
      T`For $\zeta$: the alternating series $\eta(s) = 1 - 2^{-s} + 3^{-s} - \dots$ converges for $\operatorname{Re} s > 0$, and $\zeta(s) = \dfrac{\eta(s)}{1 - 2^{1-s}}$.`,
      T`For $0 < \operatorname{Re} s < 1$ the partial sums circle the point $\zeta(s)$ on a spiral of radius about $N^{1-\sigma}/|1 - s|$. The walk never closes; $\zeta(s)$ is the centre.`,
    ],
    formulas: [
      { tex: T`\zeta(s) = \frac{1}{1 - 2^{1-s}} \sum_{n=1}^{\infty} \frac{(-1)^{n-1}}{n^{s}}, \quad \operatorname{Re} s > 0,\ s \ne 1`, note: 'one way past the wall (use a limit at the other points where 2^(1−s) = 1); the only bad point of ζ is a simple pole at s = 1' },
      { tex: T`\sum_{n=1}^{N} n^{-s} \approx \zeta(s) + \frac{N^{1-s}}{1 - s} + \frac{N^{-s}}{2}`, note: 'centre plus spiral, for 0 < Re s < 1' },
    ],
    concepts: ['rh-continuation', 'geometric-series', 'nearest-singularity', 'singularity', 'analytic'],
    reuses: ['geometric-disguise', 'nearest-bad-point', 'modulus-first'],
    tricks: ['geometric-disguise', 'nearest-bad-point', 'modulus-first', 'rh-new-formula'],
    procedures: [], proofs: [], viz: null,
    walk: 'The walk spirals around a centre it never reaches. Continuation is the art of naming the centre.',
    from: [{ place: 'disk', why: 'A series stops at the nearest bad point; the function goes on.' }, { place: 'series', why: 'The geometric series is the first example of one function with two formulas.' }],
    follow: 'yes',
    vizIdea: 'Partial sums of Σ n^(−s) for s in the strip: an outward spiral, with the centre ζ(s) marked. Slide t to a zero and the centre lands on the origin.',
  },
  {
    id: 'rh-mirror', n: 5, title: 'The Mirror and the Strip', short: 'The mirror', section: '1.2 (conjugates)', part: 'XII',
    threads: ['T5', 'T6'], line: 2,
    lede: T`Complete $\zeta$ with a Gamma factor: $\xi(s) = \pi^{-s/2}\,\Gamma(s/2)\,\zeta(s)$. Then $\xi(s) = \xi(1 - s)$. The point $\tfrac12$ is the centre of the mirror.`,
    say: [
      T`The Euler product keeps zeros out of $\operatorname{Re} s > 1$. The mirror then keeps them out of $\operatorname{Re} s < 0$, apart from the trivial zeros $-2, -4, -6, \dots$`,
      T`What is left is the critical strip $0 \le \operatorname{Re} s \le 1$. Its centre line $\operatorname{Re} s = \tfrac12$ is the critical line.`,
      T`Conjugate symmetry too: $\zeta(\bar s) = \overline{\zeta(s)}$. A zero off the line would come in a set of four: $\rho,\ \bar\rho,\ 1 - \rho,\ 1 - \bar\rho$.`,
    ],
    formulas: [{ tex: T`\pi^{-s/2}\,\Gamma\!\left(\tfrac{s}{2}\right)\zeta(s) = \pi^{-(1-s)/2}\,\Gamma\!\left(\tfrac{1-s}{2}\right)\zeta(1-s)`, note: 'the functional equation: taken as given in this course' }],
    concepts: ['rh-functional-equation', 'rh-gamma', 'rh-theta-note', 'conjugate', 'entire'],
    reuses: ['match-mod-angle', 'reversible'],
    tricks: ['match-mod-angle', 'reversible', 'rh-mirror'],
    procedures: [], proofs: [], viz: null,
    walk: 'A mirror through the point 1/2: prove something on the right half and the left half comes free.',
    from: [{ place: 'arithmetic', why: 'Conjugation is a reflection; so is s to 1 − s.' }, { place: 'mappings', why: 'A symmetry of the plane that the function respects.' }],
    follow: 'idea-only',
    vizIdea: 'The s-plane with the strip shaded; click a point and see its three mirror images.',
  },
  {
    id: 'rh-zeros', n: 6, title: 'Zeros: Where the Centre Is Home', short: 'Zeros', section: '4.4', part: 'XIII',
    threads: ['T6'], line: 3,
    lede: T`The Riemann Hypothesis: if $\zeta(s) = 0$ and $s$ is not a negative even integer, then $\operatorname{Re} s = \tfrac12$. Every zero in the strip is its own mirror image.`,
    say: [
      T`To see a zero, plot the modulus $|\zeta(\tfrac12 + it)|$ and look for where it touches 0.`,
      T`The first three: $t = 14.1347\dots,\ 21.0220\dots,\ 25.0109\dots$`,
      T`Checking billions of zeros was never a proof. A proof has to cover all of them.`,
    ],
    formulas: [{ tex: T`\zeta(\rho) = 0,\ \rho \notin \{-2, -4, \dots\} \ \Rightarrow\ \operatorname{Re}\rho = \tfrac12`, note: 'Riemann, 1859' }],
    concepts: ['rh-statement', 'modulus', 'analytic'],
    reuses: ['modulus-first', 'split-re-im'],
    tricks: ['modulus-first', 'split-re-im'],
    procedures: [], proofs: [], viz: null,
    walk: 'At a zero the spiral is centred on the origin. On the line, the arrows have length n^(−1/2), the balance point of the mirror.',
    from: [{ place: 'distance', why: 'A zero is where the modulus is 0.' }],
    follow: 'yes',
    vizIdea: 'Graph of |ζ(1/2 + it)| for 0 ≤ t ≤ 35 with the zeros marked; a slider for σ shows the dips lifting off 0 when σ ≠ 1/2.',
  },
  {
    id: 'rh-count', n: 7, title: 'Counting Zeros with a Loop', short: 'Zero counter', section: '6.3, 6.5', part: 'XIII',
    threads: ['T6'], line: 3,
    lede: T`Near a zero of order $k$, the quotient $f'/f$ looks like $\dfrac{k}{z - z_0}$. Each one adds $k \cdot 2\pi i$ to a loop integral. So $\dfrac{1}{2\pi i}\oint f'/f\,dz$ counts zeros minus poles inside the loop.`,
    say: [
      T`Zeros of $f$ are the bad points of $f'/f$. The loop check from Section 6.3 turns into a counter.`,
      T`It is $\oint \dfrac{dz}{z - z_0} = 2\pi i$, used once per zero. A pole of order $k$ counts as $-k$.`,
      T`For $\zeta$: the box $0 \le \operatorname{Re} s \le 1$, $10 \le \operatorname{Im} s \le 30$ gives exactly 3.`,
    ],
    formulas: [{ tex: T`\frac{1}{2\pi i}\oint_C \frac{f'(z)}{f(z)}\,dz = Z - P`, note: 'the argument principle (book: Theorem 8.8, beyond Test 2); proved with deformation and ∮ dz/(z − z₀) = 2πi' }],
    concepts: ['rh-argument-principle', 'rh-residue', 'rh-more-tools', 'cif', 'cauchy-goursat', 'deformation', 'two-pi-i'],
    reuses: ['loop-check', 'parameterize', 'nearest-bad-point'],
    tricks: ['loop-check', 'parameterize', 'nearest-bad-point', 'rh-log-derivative'],
    procedures: ['loop-integral'], proofs: [], viz: null,
    walk: 'Walk a loop in the s-plane and watch ζ(s): the number of times it winds around home is the number of zeros inside.',
    from: [{ place: 'goursat', why: 'Deform the loop into small circles around the bad points.' }, { place: 'cif', why: 'Each small circle gives 2πi times a number you can read off.' }],
    follow: 'yes',
    vizIdea: 'Draw a rectangle in the s-plane; show the image curve ζ(s) and its winding number around 0.',
  },
  {
    id: 'rh-primes', n: 8, title: 'Zeros Steer the Primes', short: 'Prime waves', section: '6.2, 6.3', part: 'XIII',
    threads: ['T4', 'T6'], line: 3,
    lede: T`Count primes with weights: $\psi(x)$ adds $\ln p$ for every prime power $p^k \le x$. Move a contour across the bad points of $\zeta'/\zeta$ and each zero $\rho$ leaves a wave $-x^{\rho}/\rho$.`,
    say: [
      T`$\psi(x) = x - \sum_\rho \dfrac{x^\rho}{\rho} - \ln 2\pi - \tfrac12\ln(1 - x^{-2})$. The pole at 1 gives $x$; each zero gives a wave.`,
      T`Modulus first: $|x^\rho| = x^{\operatorname{Re}\rho}$. The real part of a zero is the size of its wave.`,
      T`Because zeros exist in the strip, the mirror forces some real part to be at least $\tfrac12$. RH says none is larger: the error in counting primes is about $\sqrt{x}$, as small as it can be.`,
    ],
    formulas: [
      { tex: T`\psi(x) = x - \sum_{\rho} \frac{x^{\rho}}{\rho} - \ln 2\pi - \tfrac12\ln\left(1 - x^{-2}\right)`, note: 'the explicit formula (x > 1, not a prime power)' },
      { tex: T`|\pi(x) - \operatorname{li}(x)| < \frac{1}{8\pi}\sqrt{x}\,\ln x \quad (x \ge 2657)`, note: 'Schoenfeld 1976, a consequence of RH' },
    ],
    concepts: ['rh-explicit-formula', 'rh-pnt-error', 'rh-equivalents', 'rh-zero-free-line', 'rh-mellin-perron', 'ml-inequality', 'deformation'],
    reuses: ['loop-check', 'nearest-bad-point', 'ml', 'peel-exp', 'modulus-first', 'triangle-bound', 'reversible'],
    tricks: ['loop-check', 'nearest-bad-point', 'ml', 'peel-exp', 'modulus-first', 'triangle-bound', 'reversible', 'rh-log-derivative', 'rh-growth-pole'],
    procedures: [], proofs: [], viz: null,
    walk: 'Each zero is one more arrow x^ρ: length x^(Re ρ), turn (Im ρ) ln x. The prime count is a walk over the zeros.',
    from: [{ place: 'ml', why: 'The far pieces of the moved contour vanish by an ML bound.' }, { place: 'goursat', why: 'Moving a contour costs one residue per bad point crossed.' }],
    follow: 'mostly',
    vizIdea: 'The staircase ψ(x) for x ≤ 100 and the explicit formula with a slider for the number of zeros used.',
  },
  {
    id: 'rh-characters', n: 9, title: 'Characters: The Same Walk with Turned Arrows', short: 'Characters', section: '1.5', part: 'XIII',
    threads: ['T5'], line: 3,
    lede: T`Put a root of unity $\chi(n)$ in front of each arrow, in a repeating pattern: $L(s, \chi) = \sum \chi(n)\,n^{-s}$. Everything said about $\zeta$ carries over. GRH: the zeros in the strip are on the line for every such $L$.`,
    say: [
      T`$|\chi(n)| \le 1$, so modulus first gives the same half-plane.`,
      T`$\chi(mn) = \chi(m)\chi(n)$, so there is still one geometric series per prime.`,
      T`Example mod 4: $L(1, \chi_4) = 1 - \tfrac13 + \tfrac15 - \tfrac17 + \dots = \pi/4$. Its first zero is at $\tfrac12 + 6.0209\dots i$.`,
    ],
    formulas: [{ tex: T`L(s,\chi) = \sum_{n=1}^{\infty} \frac{\chi(n)}{n^{s}} = \prod_{p} \frac{1}{1 - \chi(p)\,p^{-s}}`, note: 'ζ is the case of modulus 1' }],
    concepts: ['rh-characters', 'nth-roots', 'polar-form', 'geometric-series'],
    reuses: ['geometric-disguise', 'match-mod-angle', 'modulus-first'],
    tricks: ['geometric-disguise', 'match-mod-angle', 'modulus-first', 'rh-half-plane'],
    procedures: [], proofs: [], viz: null,
    walk: 'Turn each arrow by a root of unity before adding it. A different walk, the same questions.',
    from: [{ place: 'roots', why: 'The values of χ are roots of unity: modulus 1, angles 2πj/k.' }],
    follow: 'yes',
    vizIdea: 'The walk of L(s, χ₄) beside the walk of ζ(s) for the same s.',
  },
  {
    id: 'rh-proof', n: 10, title: 'The 2026 Proof in Four Steps', short: 'The proof', section: '6.6', part: 'XIV',
    threads: ['T6'], line: 4,
    lede: T`As publicly reconstructed: (1) the mirror reduces everything to $\operatorname{Re} s > \tfrac12$; (2) a smoothed prime sum $G(y)$ has a transform whose poles are the zeros; (3) a one-sided bound on $G$ on some windows pushes those poles away; (4) an arithmetic squeeze supplies the bound, with $x/m + m$ balanced at $m = \sqrt{x}$. The four steps are this site's grouping of the public readings.`,
    say: [
      T`Steps 1 to 3 are complex analysis in the style of this course: modulus first, an antiderivative, Taylor coefficients, Cauchy's inequalities.`,
      T`Step 4 is research-level arithmetic geometry. Only the balance $x/m + m \ge 2\sqrt{x}$ is within reach.`,
      T`Lean checked all of it. People have not yet explained step 4.`,
    ],
    formulas: [
      { tex: T`\int_n^{\infty}\Bigl(\frac{y}{n} - 1\Bigr) y^{-s-1}\,dy = \frac{n^{-s}}{s(s-1)}`, note: 'step 2: one ramp transforms to one arrow' },
      { tex: T`\frac{x}{m} + m \ \ge\ 2\sqrt{x}, \quad \text{equality at } m = \sqrt{x}`, note: 'step 4: where the 1/2 comes from' },
    ],
    concepts: ['rh-proof-reflection', 'rh-proof-statistic', 'rh-proof-landau', 'rh-landau-theorem', 'rh-proof-arithmetic', 'cauchy-inequality', 'liouville', 'taylor-coeff'],
    reuses: ['modulus-first', 'antiderivative', 'peel-exp', 'loop-check', 'nearest-bad-point', 'ratio-radius', 'ml', 'triangle-bound'],
    tricks: ['modulus-first', 'antiderivative', 'peel-exp', 'loop-check', 'nearest-bad-point', 'ratio-radius', 'ml', 'triangle-bound',
      'rh-mirror', 'rh-log-derivative', 'rh-growth-pole', 'rh-positivity', 'rh-balance', 'rh-measure-twice'],
    procedures: [], proofs: ['rh-step-reflect', 'rh-step-statistic', 'rh-step-landau', 'rh-step-bound'], viz: null,
    walk: 'Show that no spiral left of the wall and right of the line can be centred on home.',
    from: [{ place: 'liouville', why: 'Cauchy’s inequalities bound Taylor coefficients; small coefficients mean no nearby bad point.' }, { place: 'disk', why: 'Radius of convergence = distance to the nearest bad point, read backwards.' }],
    follow: 'mostly', followLabel: 'Steps 1 to 3 within reach; step 4 is not',
    vizIdea: 'A four-step ladder; each step opens its course tools and a demo. A slider for m shows x/m + m bottoming out at √x.',
  },
  {
    id: 'rh-trust', n: 11, title: 'Trust: What the Machine Checked', short: 'Trust', section: 'outside the book', part: 'XIV',
    threads: ['T6'], line: 4,
    lede: 'In Lean a statement is a type and a proof is a term of that type. A small kernel checks the term. The archive proves Mathlib’s own statement of the Riemann Hypothesis from Lean’s three standard axioms.',
    say: [
      'Verified is not the same as understood. The kernel says the theorem holds. It does not say why.',
      'Three questions carry the trust: is the statement right, are there hidden assumptions, is the checker right.',
      'Names of files and lemmas inside the proof are not checked for meaning. Only the final statement is.',
    ],
    formulas: [],
    concepts: ['rh-lean', 'rh-status', 'contrapositive'],
    reuses: ['reversible'],
    tricks: ['reversible'],
    procedures: [], proofs: [], viz: null,
    walk: 'Your proof templates tie each line to the rule that justifies it. Lean enforces that for every line.',
    from: [],
    follow: 'yes',
    vizIdea: 'A trust ladder: statement, axioms, kernel, independent checkers, human understanding, each rung with its status and date.',
  },
]);
