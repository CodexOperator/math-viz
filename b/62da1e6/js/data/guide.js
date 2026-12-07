// js/data/guide.js — the study guide, single-sourced. The site's Guide station renders these sections and
// tools/build-guide.mjs emits dist/study-guide.md, .html and .json from the same data, so the site and the
// Google Doc match. Pure data. Owner: CONTENT agent. Schema: ARCHITECTURE.md section 3.7.
//
// Every tip of the original Google Doc (sections 1 to 9, resources/study-guide-current.md) lives in g1 to g9, which keep
// their ids and numbers. tools/guide-checklist.mjs holds a key phrase per tip and the build fails if one goes missing.
// Block types: p, h, key, list, steps, example, table, note, and the reference blocks trick, proc, proof, problem
// (which pull their text from the other data files, so nothing is written twice).
//
// Order. GUIDE_META.parts (additive field) names the groups and their order; the build prints one part heading per
// group: A the night-before sheet (g-plan + g-night, also emitted alone as dist/night-before.*), B Test 2 place by
// place, C the 16 tricks, D writing the proofs, E every worked problem, F Test 1 for the Final (review, proof formats,
// worked solutions, a plan). `n` stays equal to the number in the id. The night-before sheet and the Test 1 sections
// are generated from the other data files (tricks, procedures, proof types, Test 1 solutions), so nothing is typed twice.
import { T, deepFreeze } from './util.js';
import { TRICKS } from './t2/tricks.js';
import { PROOF_TYPES } from './t2/proofs.js';
import { PROCEDURES } from './t2/procedures.js';
import { PROBLEMS_T2 } from './t2/problems.js';
import { T1_SOLUTIONS, PROOF_TYPES_T1 } from './t1/solutions.js';
import { HW_CH1_PROBLEMS } from './t1/problems-hw-ch1.js';
import { T1_HW_CH2 } from './t1/problems-hw-ch2.js';

export const GUIDE_META = deepFreeze({
  title: 'Complex Analysis Study Guide',
  subtitle: 'MAT 412, Howell and Mathews. Test 2 (Chapters 4 to 6) and the Final (Chapters 1 to 6): the map, the tricks, the procedures, the proof formats, and every review problem worked.',
  docUrl: 'https://docs.google.com/document/d/1Zjeiw27223MUBqbt3hF04-4YOGb9Wxk-u9u3jQcO3FM/edit',
  numbering: 'Cite theorems by name. Numbers here are the Topics-sheet numbers; the Definitions sheet numbers Chapter 6 differently.',
  printNote: 'Part A is the night-before sheet; print it separately. Practice problems marked "in outline" have every step written out in the problem bank of the study site.',
  notation: 'ζ is a limit (ζₙ in the ratio test is the n-th term), α the centre of a power series, ρ (or R) its radius, z₀ a singular point, c and r the centre and radius of a loop, log_α the branch of log with α < θ ≤ α + 2π.',
  site: 'the study site (Test 2 focus: "Every Sum Is a Walk"; Test 1 focus: "One Point, Two Addresses")',
  night: { part: 'pa', title: 'Night-before sheet', file: 'night-before', lede: 'MAT 412, Test 2 (Chapters 4 to 6): the four lines, the chooser, the answer key, what to state, the 16 tricks, the proof formats and the traps.' },
  parts: [
    { id: 'pa', title: 'Part A. Night-before sheet', focus: ['t2'], sections: ['g-plan', 'g-night'] },
    { id: 'pb', title: 'Part B. Test 2, place by place', focus: ['t2'], sections: ['g10', 'g11', 'g1', 'g2', 'g3', 'g4', 'g8', 'g9', 'g12', 'g13', 'g14'] },
    { id: 'pc', title: 'Part C. The 16 tricks', focus: ['t2'], sections: ['g15'] },
    { id: 'pe', title: 'Part D. Writing the proofs', focus: ['t2'], sections: ['g7', 'g5', 'g6', 'g16'] },
    { id: 'pf', title: 'Part E. Worked problems', focus: ['t2'], sections: ['g17', 'g21'] },
    { id: 'pd', title: 'Part F. Test 1 for the Final: review, proof formats, worked problems', focus: ['t1'], sections: ['g-final', 'g18', 'g19', 'g20', 'g23', 'g22', 'g24', 'g25'] },
  ],
});

const byPlace = (place) => PROBLEMS_T2.filter((p) => p.source.kind !== 'review' && p.place === place).map((p) => ({ t: 'problem', id: p.id }));
// ---- generated blocks ---------------------------------------------------------------------------------------------------
const dot = (name) => (/[.?!]$/.test(name) ? name : name + '.');
const NIGHT_TRICKS = TRICKS.map((t) => `**${t.n}. ${dot(t.name)}** ${t.cue} **Move:** ${t.nightMove || t.move}`);
// The night-before sheet prints only the recipes that no trick already states (review r2): nine of the eighteen.
const NIGHT_RECIPES = ['seq-limit', 'series-test', 'series-for-reciprocal', 'exp-cartesian', 'exp-image', 'compute-log', 'all-logs', 'log-image', 'integrate-t'];
const NIGHT_PROCS = NIGHT_RECIPES.map((id) => PROCEDURES.find((p) => p.id === id)).map((p) => `**${dot(p.name)}** ${p.recipe}`);
// The six formats the professor's review uses, in the order of the plan; then the rest in a few words each.
const NIGHT_FIVE_IDS = ['ml-bound', 'liouville', 'radius-compare', 'param-formula', 'eps-n', 'eps-parts'];
const NIGHT_FIVE = NIGHT_FIVE_IDS.map((id) => PROOF_TYPES.find((p) => p.id === id)).map((p) => `**${dot(p.name)}** ${p.skeleton}`);
const NIGHT_ALSO = PROOF_TYPES.filter((p) => !NIGHT_FIVE_IDS.includes(p.id)).map((p) => `**${dot(p.name)}** ${p.short || p.skeleton}`);
const T1_SECTIONS = [
  ['Chapter 1', (x) => /^1\./.test(x.t1)], ['Chapter 2', (x) => /^2\./.test(x.t1)], ['Chapter 3', (x) => /^3\./.test(x.t1)], ['Proof Examples', (x) => /^P/.test(x.t1)],
];
// The Chapter 1 homework sets: the assigned problems of each set, then the practice problems like them.
const HW_SETS_CH1 = [[1, 'Section 1.2'], [2, 'Sections 1.3 to 1.5'], [3, 'Section 1.6']];
const hwSet = (rows, n, practice) => rows.filter((p) => p.hw === n && !!p.practice === practice).map((p) => ({ t: 'problem', id: p.id }));
const reviewCat = (cat) => PROBLEMS_T2.filter((p) => p.source.kind === 'review' && p.source.cat === cat).map((p) => ({ t: 'problem', id: p.id }));

export const GUIDE = deepFreeze([
  // =====================================================================================================  Part A
  {
    id: 'g-plan', n: 0, title: 'The whole test in four lines, and a plan', focus: ['t2'], section: null, place: null,
    blocks: [
      { t: 'p', text: T`Chapters 4 to 6 add up small complex steps and ask where the walk ends. A series is a walk of terms. A contour integral is a walk of steps $f(z)\,\Delta z$. Singular points (points where the function is not analytic) decide how far a power series reaches and what a loop integral equals.` },
      { t: 'h', text: 'The four lines' },
      { t: 'steps', items: [
        T`**A limit is a target the terms get trapped near.** Past some $N$, every term stays inside the ε-disk. Check one address at a time: real parts, then imaginary parts.`,
        T`**A series is a walk.** The partial sums are where you stand. A power series walks home only inside a disk. For the quotients on this test the disk reaches exactly to the nearest singular point.`,
        T`**$e^z$ trades the addresses.** It reads the Cartesian address of $z$ and writes a polar one: $x$ becomes the stretch $e^x$, $y$ becomes the turn. $\operatorname{Log}$ trades back and brings the staircase of angles with it.`,
        T`**An integral is a walk too.** Around a loop it comes home ($0$) unless a singular point is inside. The model one, $\dfrac{1}{z - z_0}$, leaves $2\pi i$, and Cauchy's formula scales that by $f(z_0)$.`,
      ] },
      { t: 'h', text: 'What kind of problem is it?' },
      { t: 'table', head: ['The professor’s category', 'What to do'], rows: [
        [T`Cauchy's Theorem`, T`Read $\gamma$. Closed, and no singular point on or inside it: write "$f$ is analytic in a simply connected domain containing $\gamma$, so $\oint_\gamma f(z)\,dz = 0$ by the Cauchy-Goursat theorem."`],
        [T`Fundamental Theorem of Calculus`, T`Open path, analytic integrand: find $F$ with $F' = f$, then $F(\text{end}) - F(\text{start})$.`],
        [T`Cauchy's Integral Formula`, T`Factor the denominator. Name $z_0$, $n$, $f$; check $z_0$ is inside; $\dfrac{2\pi i}{n!}\,f^{(n)}(z_0)$.`],
        [T`Complex Sequences`, T`Write three terms, split into real and imaginary parts, take two real limits.`],
        [T`Complex Series`, T`Terms $\to 0$? If not, diverges. Geometric? Otherwise the ratio test.`],
        [T`Power Series`, T`Ratio test with $|z - \alpha|$ left in; solve $L < 1$. Cross-check with the nearest singular point.`],
        [T`Exponential & Logarithm`, T`$e^{x+iy} = e^x(\cos y + i\sin y)$. $\operatorname{Log} z = \ln|z| + i\operatorname{Arg} z$: quadrant first.`],
        [T`Complex Mappings`, T`$e^z$: $x$ range becomes a modulus range, $y$ range an angle range. $\operatorname{Log}$: the reverse.`],
        [T`Proofs`, T`Recognise the type, then write its format: Step 1, Step 2, Step 3.`],
      ] },
      { t: 'h', text: 'The integral chooser' },
      { t: 'steps', items: [
        T`**Is the path closed?** Plug both ends of the $t$-interval into $\gamma$. Equal means closed.`,
        T`**Closed.** Factor the denominator; find the singular points of the integrand and the loop's centre and radius. No singular point inside: $0$ (Cauchy-Goursat). One, $z_0$, inside under a power $(z - z_0)^{n+1}$: $\dfrac{2\pi i}{n!}\,f^{(n)}(z_0)$ (Cauchy's formula). Two inside: partial fractions, or one small circle around each, and add. Integrand not analytic at all, such as $\bar z$: parameterize.`,
        T`**Open.** Integrand analytic with an antiderivative you can see: $F(\text{end}) - F(\text{start})$, ignore the shape of the path. Otherwise parameterize: $\int_C f(z)\,dz = \int_a^b f(z(t))\,z'(t)\,dt$.`,
        T`**"Show that $|\int| \le$ a number".** ML: bound, length, multiply.`,
      ] },
      { t: 'h', text: 'A night-before plan for Test 2 (about two hours)' },
      { t: 'steps', items: [
        T`Read the four lines above out loud. (5 min)`,
        T`Read the 16 tricks: cue, then move. Cover the move and say it from the cue. (15 min)`,
        T`Do the professor's 23 review problems in his order. For each: say the category, say the first move, then check it against the answer key below. Anything not instant, redo on paper. (60 min)`,
        T`Write the six proof formats marked "memorize" from memory: ML bound, Liouville, radius comparison, parameterization formula, ε-N for a given sequence, ε-N for the parts (both directions of Theorem 4.1.4). Compare with Part D. (20 min)`,
        T`Say the "State these" block out loud, then reread the traps. (10 min)`,
        T`Morning of the test: the four lines, the quadrant table for $\operatorname{Arg}$, and the integral chooser. (10 min)`,
      ] },
    ],
  },
  {
    id: 'g-night', n: 0, title: 'Answer key, statements, cues, formats and traps', focus: ['t2'], section: null, place: null,
    blocks: [
      { t: 'h', text: 'The 23 review problems: first move, then answer' },
      { t: 'list', items: [
        T`**Cauchy's Theorem 1.** Entire integrand, closed loop: $0$.`,
        T`**FTC 1.** $F = \tfrac12 e^{z^2}$, ends $0$ and $2 + 4i$: $\tfrac12\left(e^{-12+16i} - 1\right)$.`,
        T`**CIF 1.** $z_0 = 1$ inside, $f = z - iz^2$, counterclockwise: $2\pi i(1 - i) = 2\pi + 2\pi i$. **CIF 2.** $n = 2$, $f'' = 4e^{2z}$, $|\pi i| = \pi < 2\pi$ so inside: $4\pi i$. **CIF 3.** $\pi > 1$, outside: $0$.`,
        T`**Sequences.** 1: limit $1$. 2: $e^{\pi in} = (-1)^n$, diverges. 3: limit $1$.`,
        T`**Series.** 1: terms $\to 2i \ne 0$, diverges. 2: ratio $\dfrac{1}{3n} \to 0 < 1$ (ratios from $n \ge 1$), converges absolutely.`,
        T`**Power series.** 1: $\rho = \infty$. 2: $\rho = 3$. 3: $\dfrac{1}{z - i} = -\sum_{n=0}^{\infty} \dfrac{(z + i)^n}{(2i)^{n+1}}$, $\rho = 2 = |i - (-i)|$; derivative $-\sum_{n=1}^{\infty} \dfrac{n(z + i)^{n-1}}{(2i)^{n+1}}$.`,
        T`**Exp and Log.** 1: $\dfrac{e^2}{2} - \dfrac{e^2\sqrt3}{2}\,i$. 2: $\ln 2 + \dfrac{5\pi}{6}\,i$. 3: $2i\,e^{i\pi/4} = -\sqrt2 + \sqrt2\,i$.`,
        T`**Mappings.** 1: quarter annulus $1 \le |w| \le 2$, $0 \le \operatorname{Arg} w \le \dfrac{\pi}{2}$. 2: strip $-\dfrac{\pi}{2} < \operatorname{Im} w < \dfrac{\pi}{2}$.`,
        T`**Proofs.** 1: $M = 2$, $L = 2\pi$. 2: $|f| \le 3$, $f(0) \ne f(1)$. 3: $w = z^2$, or ratio $L = \dfrac{|z|^2}{R}$. 4: $\rho \le |2 + i| = \sqrt5 < 3$. 5: $\int_a^b z'(t)\,dt = z(b) - z(a)$.`,
      ] },
      { t: 'h', text: 'State these (definitions and theorems, in the sheet’s wording)' },
      { t: 'list', items: [
        T`**Limit (Definition 4.1.1).** $\lim_{n\to\infty} z_n = \zeta$ means: for any $\varepsilon > 0$ there is a positive integer $N_\varepsilon$ such that $|z_n - \zeta| < \varepsilon$ whenever $n > N_\varepsilon$.`,
        T`**Series.** $\sum z_n$ converges to $S$ if the partial sums $S_n \to S$. Absolutely convergent: $\sum |z_n|$ converges. If $\sum z_n$ converges, then $z_n \to 0$.`,
        T`**Geometric series.** If $|z| < 1$, $\sum_{n=0}^{\infty} z^n = \dfrac{1}{1 - z}$; if $|z| \ge 1$ it diverges.`,
        T`**Ratio test.** If $\lim \left|\dfrac{\zeta_{n+1}}{\zeta_n}\right| = L$, the series $\sum \zeta_n$ is absolutely convergent if $L < 1$ and divergent if $L > 1$.`,
        T`**Power series.** $\sum c_n(z - \alpha)^n$ converges at the single point $\alpha$, or in the disk $|z - \alpha| < \rho$ with none, some or all of its circle, or in the entire plane. Inside the disk $f$ is infinitely differentiable and $c_k = \dfrac{f^{(k)}(\alpha)}{k!}$.`,
        T`**Exponential.** $e^z = \sum_{n=0}^{\infty} \dfrac{z^n}{n!}$; entire; $e^{z_1 + z_2} = e^{z_1}e^{z_2}$; $e^{i\theta} = \cos\theta + i\sin\theta$.`,
        T`**Logarithm.** $\log z = w$ iff $z = e^w$, so $\log z = \ln|z| + i(\operatorname{Arg} z + 2k\pi)$. $\operatorname{Log} z = \ln|z| + i\operatorname{Arg} z$.`,
        T`**Parameterization formula.** $\int_C f(z)\,dz = \int_a^b f(z(t))\,z'(t)\,dt$ for $f$ continuous on $C$.`,
        T`**ML inequality.** If $|f(z)| \le M$ on $C$ and $C$ has length $L$, then $\left|\int_C f(z)\,dz\right| \le ML$.`,
        T`**Cauchy-Goursat theorem.** If $f$ is analytic throughout a simply connected domain $D$, then $\oint_C f(z)\,dz = 0$ for every simple closed contour $C$ in $D$.`,
        T`**Corollary 6.3.15.** For $z_0$ inside a positively oriented simple closed contour $C$ and an integer $n$: $\oint_C \dfrac{dz}{(z - z_0)^n} = 2\pi i$ if $n = 1$, and $0$ if $n \ne 1$.`,
        T`**Fundamental theorem of contour integration.** $f$ analytic in a simply connected domain $D$, $F' = f$ in $D$, $C$ in $D$ from $z_1$ to $z_2$: $\int_C f(z)\,dz = F(z_2) - F(z_1)$.`,
        T`**Cauchy's integral formulas.** $f$ analytic in a simply connected domain $D$, $C$ a simple closed positively oriented contour in $D$, $z_0$ interior to $C$: $f^{(n)}(z_0) = \dfrac{n!}{2\pi i}\oint_C \dfrac{f(z)}{(z - z_0)^{n+1}}\,dz$ for $n \ge 0$.`,
        T`**Liouville's theorem.** If $f$ is entire and bounded for all $z$ in the complex plane, then $f$ is constant.`,
      ] },
      { t: 'h', text: 'Facts the recipes need' },
      { t: 'list', items: [
        T`**Exact values.** $\dfrac{\pi}{6}$: $\cos = \dfrac{\sqrt3}{2}$, $\sin = \dfrac12$. $\dfrac{\pi}{4}$: both $\dfrac{\sqrt2}{2}$. $\dfrac{\pi}{3}$: $\cos = \dfrac12$, $\sin = \dfrac{\sqrt3}{2}$. $\cos(-\theta) = \cos\theta$, $\sin(-\theta) = -\sin\theta$.`,
        T`**Exponential values.** $e^{i\pi} = -1$, $e^{i\pi/2} = i$, $e^{2\pi ik} = 1$, $|e^z| = e^x$.`,
        T`**Parameterizations.** Segment: $z(t) = z_0 + t(z_1 - z_0)$, $0 \le t \le 1$. Circle: $z(t) = c + re^{it}$, $0 \le t \le 2\pi$. Graph: $z(t) = t + ig(t)$.`,
        T`**Lengths for ML.** Circle $2\pi r$, arc $r\theta$ ($\theta$ in radians), segment $|z_1 - z_0|$.`,
        T`**Geometric sums.** $\sum_{n=0}^{\infty} ar^n = \dfrac{a}{1 - r}$ and $\sum_{n=1}^{\infty} ar^n = \dfrac{ar}{1 - r}$, for $|r| < 1$.`,
        T`**Cancelling in a ratio.** $\dfrac{n!}{(n + 1)!} = \dfrac{1}{n + 1}$ and $\dfrac{3^n}{3^{n+1}} = \dfrac13$.`,
      ] },
      { t: 'h', text: 'The 16 tricks: cue, then move' },
      { t: 'list', items: NIGHT_TRICKS },
      { t: 'h', text: 'Nine recipes the tricks do not already give' },
      { t: 'list', items: NIGHT_PROCS },
      { t: 'h', text: 'Arg by quadrant' },
      { t: 'list', items: [
        T`Find $\theta_{\text{ref}}$ from $\tan\theta_{\text{ref}} = \dfrac{|y|}{|x|}$: $\dfrac{1}{\sqrt3} \to \dfrac{\pi}{6}$, $1 \to \dfrac{\pi}{4}$, $\sqrt3 \to \dfrac{\pi}{3}$.`,
        T`Quadrant I: $\theta_{\text{ref}}$. Quadrant II: $\pi - \theta_{\text{ref}}$. Quadrant III: $-(\pi - \theta_{\text{ref}})$. Quadrant IV: $-\theta_{\text{ref}}$.`,
        T`Axes: positive real $0$, positive imaginary $\dfrac{\pi}{2}$, negative real $\pi$ (not $-\pi$), negative imaginary $-\dfrac{\pi}{2}$.`,
      ] },
      { t: 'h', text: 'Proof formats: the six to memorize' },
      { t: 'p', text: T`These are the six the professor's review uses.` },
      { t: 'list', items: NIGHT_FIVE },
      { t: 'h', text: 'Proof formats: also possible' },
      { t: 'list', items: NIGHT_ALSO },
      { t: 'h', text: 'Traps that cost points' },
      { t: 'list', items: [
        T`$\gamma(t) = 1 - e^{2\pi it}$ is **counterclockwise** (centre $1$, radius $1$). Clockwise is a minus sign in the exponent.`,
        T`$2\pi e^{2\pi it}$ has radius $2\pi$; $e^{2\pi it}$ has radius $1$. Compare $|z_0 - \text{centre}|$ with the radius before using Cauchy's formula; outside means $0$.`,
        T`Power $3$ underneath means $n = 2$: $\dfrac{2\pi i}{2!}\,f''(z_0)$. Divide by $n!$.`,
        T`"Closed, so $0$" is not a reason. Write the Cauchy-Goursat sentence from the category list.`,
        T`$\operatorname{Log}$ has one value even if the problem says "find all values". $\log$ has $+\,2k\pi i$.`,
        T`$\operatorname{Arg}$ lives in $(-\pi, \pi]$: quadrant first, then the reference angle. $\operatorname{Arg}(-1) = \pi$.`,
        T`Solving $e^z = w$: $x = \ln|w|$, not $|w|$; keep $+\,2k\pi$; match modulus and angle, not real and imaginary parts.`,
        T`$|e^{iy}| = 1$ only when $y$ is real. $|e^z| = e^{\operatorname{Re} z}$.`,
        T`Terms tending to $0$ prove nothing. Terms **not** tending to $0$ prove divergence.`,
        T`Ratio test: next over this; $L$ is not the radius. Solve $L < 1$. For $\sum c_n z^{2n}$ the ratio carries $|z|^2$.`,
        T`Convergence at $z_1$ gives only $\rho \ge |z_1 - \alpha|$; divergence at $z_2$ gives only $\rho \le |z_2 - \alpha|$. Distances from the centre, never directions.`,
        T`For $\dfrac{1}{z - a}$ about $\alpha$ the radius is $|a - \alpha|$. In a proof write: $f$ is not analytic at $a$, so $\rho \le |a - \alpha|$.`,
        T`Analytic integrand on an open path (even a parabola $t + it^2$): $F(\text{end}) - F(\text{start})$; do not parameterize. Not analytic ($\bar z$, $|z|$, $\operatorname{Re} z$): you must parameterize, and do not drop $z'(t)$.`,
      ] },
      { t: 'h', text: 'On paper' },
      { t: 'list', items: [
        T`Write "singular point" or "$f$ is not analytic at $z_0$" (the professor's notes also say "discontinuity").`,
        T`Cite theorems by name: "by the Cauchy-Goursat theorem", "by Cauchy's integral formula", "by the ML inequality", "by Liouville's theorem". His two handouts number them differently.`,
        T`Short labelled steps: "Step 1: … Step 2: … Step 3: …", each with the fact it uses, and a last line that restates what was shown.`,
      ] },
    ],
  },
  // =====================================================================================================  Part B
  {
    id: 'g10', n: 10, title: 'Sequences and series', focus: ['t2'], section: '4.1, 4.3', place: 'sequences',
    blocks: [
      { t: 'key', label: 'Limit of a sequence (Definition 4.1.1)', text: T`$\lim_{n\to\infty} z_n = \zeta$ means: for every $\varepsilon > 0$ there is an $N_\varepsilon$ such that $|z_n - \zeta| < \varepsilon$ whenever $n > N_\varepsilon$. Past $N_\varepsilon$, every term is trapped in the ε-disk around $\zeta$.` },
      { t: 'key', label: 'Part by part (Theorem 4.1.4; book: Theorem 4.1)', text: T`With $z_n = x_n + iy_n$ and $\zeta = u + iv$: $z_n \to \zeta$ if and only if $x_n \to u$ and $y_n \to v$.` },
      { t: 'proc', id: 'seq-limit' },
      { t: 'list', items: [
        T`A convergent sequence is bounded (Theorem 4.1.8; book: Theorem 4.2). So an unbounded sequence diverges.`,
      ] },
      { t: 'example', label: 'Lecture example', text: T`$\lim_{n\to\infty} \dfrac{\sqrt n + i(n + 1)}{n} = \lim \dfrac{\sqrt n}{n} + i\lim \dfrac{n + 1}{n} = 0 + i\cdot 1 = i$.`, problem: 'lec-seq-limit' },
      { t: 'h', text: 'Series' },
      { t: 'key', label: 'Series (Definitions 4.1.11 to 4.1.14; book: 4.4 to 4.7)', text: T`$\sum_{n=1}^{\infty} z_n = S$ means the partial sums $S_n = z_1 + \dots + z_n$ converge to $S$. A series is absolutely convergent if $\sum |z_n|$ converges; absolute convergence implies convergence.` },
      { t: 'list', items: [
        T`**Divergence test** (Theorem 4.1.17; book: Theorem 4.5): if $\sum z_n$ converges then $z_n \to 0$. Use it backwards: terms that do not tend to $0$ mean the series diverges. Terms that do tend to $0$ prove nothing.`,
        T`**Geometric series** (Theorem 4.3.1; book: Theorem 4.12): $\sum_{n=0}^{\infty} z^n = \dfrac{1}{1 - z}$ when $|z| < 1$; it diverges when $|z| \ge 1$.`,
        T`**Ratio test** (Theorem 4.3.7; book: Theorem 4.13): $L = \lim \left|\dfrac{\zeta_{n+1}}{\zeta_n}\right|$. $L < 1$: converges absolutely. $L > 1$: diverges. $L = 1$: no verdict.`,
        T`**Part by part** (Theorem 4.1.16; book: Theorem 4.4): $\sum z_n = U + iV$ if and only if $\sum x_n = U$ and $\sum y_n = V$.`,
        T`**Linearity** (Theorem 4.1.21; book: Theorem 4.6): constants pull out and convergent series add term by term.`,
      ] },
      { t: 'proc', id: 'series-test' },
      { t: 'note', text: T`Why the geometric sum is $\dfrac{1}{1 - z}$: with $S_n = 1 + z + \dots + z^{n-1}$, $S_n - zS_n = 1 - z^n$, so $S_n = \dfrac{1 - z^n}{1 - z} \to \dfrac{1}{1 - z}$ because $z^n \to 0$. The full proof is worked in Part E.` },
    ],
  },
  {
    id: 'g11', n: 11, title: 'Power series: the disk and the nearest singular point', focus: ['t2'], section: '4.4', place: 'disk',
    blocks: [
      { t: 'key', label: 'Where a power series converges (Theorem 4.4.1; book: Theorem 4.15)', text: T`$\sum_{n=0}^{\infty} c_n (z - \alpha)^n$ converges at the single point $\alpha$, or in a disk $|z - \alpha| < \rho$ (plus none, some or all of the circle $|z - \alpha| = \rho$), or everywhere. $\rho$ is the radius of convergence.` },
      { t: 'list', items: [
        T`Inside the disk it converges. Outside it diverges. On the circle there is no verdict.`,
        T`Only the distance $|z - \alpha|$ matters, never the direction.`,
        T`Radius by the ratio test (Theorem 4.4.3; book: Theorem 4.16): $L = |z - \alpha|\cdot\lim\left|\dfrac{c_{n+1}}{c_n}\right|$, and $\rho = \lim\left|\dfrac{c_n}{c_{n+1}}\right|$. $L = 0$ for every $z$ means $\rho = \infty$.`,
        T`Inside the disk you may differentiate term by term, and the radius does not change (Theorem 4.4.7; book: Theorem 4.17): $f'(z) = \sum_{n=1}^{\infty} n\,c_n (z - \alpha)^{n-1}$.`,
        T`The coefficients are the derivatives: $c_k = \dfrac{f^{(k)}(\alpha)}{k!}$. So $f^{(k)}(\alpha) = k!\,c_k$, and a function has only one power series about a given centre.`,
        T`Radius and singular points. Professor's note: the radius of convergence cannot be larger than the distance from the centre $\alpha$ to the nearest point where $f$ is not analytic (his word: discontinuity); it turns out to be equal. So for $\dfrac{1}{z - a}$ about $\alpha$ the radius is $|a - \alpha|$. In a proof write: "$f$ is not analytic at $a$, so $\rho \le |a - \alpha|$".`,
        T`Beyond this test: the other half, $\rho$ at least that distance, is Taylor's theorem (book: Theorem 7.4), and across a branch cut a series can reach farther: $\operatorname{Log} z$ about $-1 + i$ has radius $\sqrt2$ although the cut is at distance $1$.`,
        T`Convergence at a point $z_1$ gives only $\rho \ge |z_1 - \alpha|$. Divergence at $z_2$ gives only $\rho \le |z_2 - \alpha|$.`,
      ] },
      { t: 'proc', id: 'radius' },
      { t: 'proc', id: 'series-for-reciprocal' },
      { t: 'example', label: 'Lecture example', text: T`$f(z) = \sum n z^n$: the ratio is $\dfrac{n + 1}{n}|z| \to |z|$, so $\rho = 1$. The coefficient of $z^3$ is $3 = \dfrac{f^{(3)}(0)}{3!}$, so $f^{(3)}(0) = 3\cdot 3! = 18$.`, problem: 'lec-nzn' },
      { t: 'example', label: 'HW 4.4 #6', text: T`No power series about $0$ converges at $4 - i$ and diverges at $2 + 3i$: it would need $\sqrt{17} = |4 - i| \le \rho \le |2 + 3i| = \sqrt{13}$.`, problem: 'hw-4-4-6' },
      { t: 'note', text: T`$e^z = \sum \dfrac{z^n}{n!}$ has $\rho = \infty$: $e^z$ is entire, with no singular points.` },
    ],
  },
  {
    id: 'g1', n: 1, title: 'The exponential in polar form', focus: ['t2'], section: '5.1', place: 'exp',
    blocks: [
      { t: 'key', label: 'Key formula', text: T`$e^{x+iy} = e^x(\cos y + i\sin y) = e^x e^{iy}$.` },
      { t: 'list', items: [
        T`$e^x$ is a positive real number, so it is the **modulus** of $e^z$.`,
        T`$e^{iy}$ has length 1 and points at angle $y$, so $y$ is an **argument** of $e^z$.`,
        T`So $|e^z| = e^{\operatorname{Re} z}$ and $\arg(e^z) = \operatorname{Im} z + 2k\pi$.`,
      ] },
      { t: 'example', label: 'To write e^z as u + iv (5.1 #4c)', text: T`Plug into the formula: $e^{-4+5i} = e^{-4}\cos 5 + i\,e^{-4}\sin 5$, which is about $0.00520 - 0.01756i$. The angle 5 is in radians.`, problem: 'hw-5-1-4c' },
      { t: 'proc', id: 'exp-cartesian' },
      { t: 'h', text: 'More about e^z (Test 2 topics)' },
      { t: 'list', items: [
        T`Definition 5.1.1: $e^z = \sum_{n=0}^{\infty} \dfrac{z^n}{n!}$. It is entire and $\dfrac{d}{dz}e^z = e^z$ (Theorem 5.1.2(1); book: Theorem 5.1).`,
        T`$e^{z_1 + z_2} = e^{z_1}e^{z_2}$ (Theorem 5.1.2(2)). Euler: $e^{i\theta} = \cos\theta + i\sin\theta$ for real $\theta$ (Theorem 5.1.2(3)).`,
        T`Period $2\pi i$: $e^{z + 2n\pi i} = e^z$. And $e^z = 1$ exactly when $z = 2n\pi i$.`,
        T`$e^z$ is never $0$, and it takes every other value infinitely often: $re^{i\theta} = \exp(\ln r + i\theta)$.`,
        T`The fundamental period strip $-\pi < y \le \pi$ maps one-to-one and onto the nonzero complex numbers.`,
        T`Mapping: vertical lines $x = a$ go to circles $|w| = e^a$; horizontal lines $y = b$ go to rays at angle $b$.`,
      ] },
      { t: 'proc', id: 'exp-image' },
    ],
  },
  {
    id: 'g2', n: 2, title: 'Solving e^z = w: match modulus and angle, not real and imaginary parts', focus: ['t2'], section: '5.1', place: 'exp',
    blocks: [
      { t: 'p', text: T`Two nonzero complex numbers are equal exactly when their moduli are equal and their angles agree up to a multiple of $2\pi$. Think of it as matching coordinates $(r, \theta)$ the way $(a, b) = (c, d)$ means $a = c$ and $b = d$. It is not a dot product.` },
      { t: 'proc', id: 'solve-exp' },
      { t: 'example', label: 'Example (5.1 #5b)', text: T`$e^z = 2 + 2i$. $|2 + 2i| = 2\sqrt2$ and $\operatorname{Arg} = \pi/4$, so $z = \tfrac32\ln 2 + i(\pi/4 + 2k\pi)$.`, problem: 'hw-5-1-5b' },
      { t: 'example', label: 'Shifted exponent (5.2 #3d)', text: T`For $e^{z+1} = i$, set $w = z + 1$, solve $e^w = i$ to get $w = i(\pi/2 + 2k\pi)$, then subtract: $z = -1 + i(\pi/2 + 2k\pi)$.`, problem: 'hw-5-2-3d' },
      { t: 'note', text: T`In your own words: "align the input representation and the output representation". $e^z$ becomes $e^x \cdot e^{iy}$, $w$ becomes $|w| \cdot e^{i\operatorname{Arg} w}$, then match the pieces. The correction: it matches modulus with modulus and angle with angle (up to $2\pi$), not real and imaginary parts, and it is component matching, not a dot product.` },
    ],
  },
  {
    id: 'g3', n: 3, title: 'Why |e^(iy)| = 1', focus: ['t2'], section: '5.1', place: 'exp',
    blocks: [
      { t: 'list', items: [
        T`The reason is Euler's formula, not "it is 1 times $e^{iy}$": $|e^{iy}| = |\cos y + i\sin y| = \sqrt{\cos^2 y + \sin^2 y} = 1$.`,
        T`This only works when $y$ is **real**. If the exponent hides a real part, such as $e^{i(2+3i)} = e^{-3+2i}$, the modulus is not 1.`,
        T`Modulus is multiplicative: $|zw| = |z||w|$. That is what lets you split $|e^x e^{iy}| = e^x \cdot 1$.`,
      ] },
    ],
  },
  {
    id: 'g4', n: 4, title: 'Log versus log', focus: ['t2'], section: '5.2', place: 'log',
    blocks: [
      { t: 'list', items: [
        T`**Log z** (capital L) is the principal value: $\operatorname{Log} z = \ln|z| + i\operatorname{Arg} z$, with $\operatorname{Arg} z$ in $(-\pi, \pi]$. It has exactly one value, even if the problem says "find all values."`,
        T`**log z** (lowercase) is multivalued: $\ln|z| + i(\operatorname{Arg} z + 2k\pi)$.`,
        T`To find $\operatorname{Arg}$, locate the quadrant first, then use the reference angle.`,
      ] },
      { t: 'example', label: 'Example (5.2 #1b)', text: T`$\sqrt3 - i$ is in quadrant IV with $\tan\theta = -1/\sqrt3$, so $\operatorname{Arg} = -\pi/6$ and $\operatorname{Log}(\sqrt3 - i) = \ln 2 - i\pi/6$.`, problem: 'hw-5-2-1b' },
      { t: 'proc', id: 'compute-log' },
      { t: 'example', label: 'Example', text: T`$\operatorname{Log}(-1 + i\sqrt3)$. $|z| = \sqrt{1 + 3} = 2$. $\tan\theta_{\text{ref}} = \sqrt3/1$, so $\theta_{\text{ref}} = \pi/3$. The point is in quadrant II, so $\operatorname{Arg} = \pi - \pi/3 = 2\pi/3$. Therefore $\operatorname{Log}(-1 + i\sqrt3) = \ln 2 + i\,2\pi/3$.`, problem: 'ex-log-quad2' },
      { t: 'proc', id: 'all-logs' },
      { t: 'h', text: 'Properties of log and Log' },
      { t: 'p', text: T`The multivalued log follows the familiar rules, read as sets of values (book: Theorem 5.3):` },
      { t: 'list', items: [
        T`$\log(z_1z_2) = \log z_1 + \log z_2$`,
        T`$\log(z_1/z_2) = \log z_1 - \log z_2$`,
        T`$\log(1/z) = -\log z$`,
      ] },
      { t: 'p', text: T`The principal Log follows them only when the angles do not wrap past $\pm\pi$:` },
      { t: 'list', items: [
        T`$\operatorname{Log}(z_1z_2) = \operatorname{Log} z_1 + \operatorname{Log} z_2$ if and only if $-\pi < \operatorname{Arg} z_1 + \operatorname{Arg} z_2 \le \pi$ (Theorem 5.2.6; book: Theorem 5.2).`,
        T`Counterexample (Example 5.5): $z_1 = -\sqrt3 + i$ and $z_2 = -1 + i\sqrt3$. $\operatorname{Log}(z_1z_2) = \operatorname{Log}(-4i) = \ln 4 - i\pi/2$, but $\operatorname{Log} z_1 + \operatorname{Log} z_2 = \ln 4 + i\,3\pi/2$, because $5\pi/6 + 2\pi/3 = 3\pi/2$ is past $\pi$.`,
      ] },
      { t: 'p', text: 'Other facts:' },
      { t: 'list', items: [
        T`$\exp(\operatorname{Log} z) = z$ for every $z \ne 0$, but $\operatorname{Log}(\exp z) = z$ only when $-\pi < \operatorname{Im} z \le \pi$ (Equations 5.15 and 5.16). In general $\log(e^z) = z + 2k\pi i$.`,
        T`$\dfrac{d}{dz}\operatorname{Log} z = \dfrac1z$ everywhere except the branch cut, the part of the real axis with $x \le 0$. Log is discontinuous on that cut because Arg jumps from $\pi$ to values near $-\pi$.`,
        T`$\operatorname{Log} 0$ is undefined.`,
        T`Other branches: $\log_\alpha z = \ln r + i\theta$ with $\alpha < \theta \le \alpha + 2\pi$. Its branch cut is the ray at angle $\alpha$, and its derivative is also $1/z$ off the cut.`,
        T`$\operatorname{Log}$ extends the real $\ln$: for $x > 0$, $\operatorname{Log}(x) = \ln x$.`,
      ] },
      { t: 'h', text: 'Mapping with Log' },
      { t: 'proc', id: 'log-image' },
    ],
  },
  {
    id: 'g8', n: 8, title: 'Integrating complex-valued functions of t', focus: ['t2'], section: '6.1', place: 'tintegral',
    blocks: [
      { t: 'p', text: T`For $f(t) = u(t) + iv(t)$, integrate the real and imaginary parts separately: $\int_a^b f(t)\,dt = \int_a^b u(t)\,dt + i\int_a^b v(t)\,dt$ (Definition 6.1.1; Equations 6.1 and 6.2).` },
      { t: 'key', label: 'Power rule shortcut', text: T`The usual antiderivative rules still work with complex constants, because $i$ is just a constant. If $F'(t) = f(t)$, then $\int_a^b f(t)\,dt = F(b) - F(a)$. For example, $\int (t + c)^n\,dt = \dfrac{(t + c)^{n+1}}{n + 1}$ (for $n \ne -1$) even when $c$ is complex.` },
      { t: 'example', label: 'Example (6.1 #1b)', text: T`$\int_0^1 (t + 2i)^3\,dt$. Expand and split: $(t + 2i)^3 = t^3 + 6it^2 - 12t - 8i$, so $u = t^3 - 12t$ and $v = 6t^2 - 8$. Integrate each part: $\int_0^1 u\,dt = 1/4 - 6 = -23/4$ and $\int_0^1 v\,dt = 2 - 8 = -6$, so the answer is $-23/4 - 6i$. Check with the power rule: $\left[(t + 2i)^4/4\right]$ from 0 to 1. $(1 + 2i)^4 = (-3 + 4i)^2 = -7 - 24i$ and $(2i)^4 = 16$, so $(-7 - 24i - 16)/4 = -23/4 - 6i$.`, problem: 'hw-6-1-1b' },
      { t: 'proc', id: 'integrate-t' },
    ],
  },
  {
    id: 'g9', n: 9, title: 'Contour integrals', focus: ['t2'], section: '6.2', place: 'contour',
    blocks: [
      { t: 'p', text: T`Every contour integral in 6.2 uses the same four steps. They are the parameterization formula (Theorem 6.2.11; book: Theorem 6.1) read from left to right.` },
      { t: 'proc', id: 'contour-param' },
      { t: 'example', label: 'Example (6.2 #7b)', text: T`$\int \bar z\,dz$ over the circle $|z| = 4$, counterclockwise. $z(t) = 4e^{it}$, $z'(t) = 4ie^{it}$, and $\bar z = 4e^{-it}$. The integrand becomes $4e^{-it}\cdot 4ie^{it} = 16i$, so the integral is $\int_0^{2\pi} 16i\,dt = 32\pi i$. Contrast with $\int z\,dz = 0$ over the same circle: $z$ is analytic, but $\bar z$ is not, so its loop integral need not be 0. In general $\int \bar z\,dz$ over a circle of radius $r$ is $2\pi i\cdot r^2$.`, problem: 'hw-6-2-7b' },
      { t: 'example', label: 'Example (6.2 #13)', text: T`$\int e^z\,dz$ on the segment from 1 to $1 + i\pi$. $z(t) = 1 + i\pi t$, $z'(t) = i\pi$, so the integral is $e\int_0^1 i\pi\,e^{i\pi t}\,dt = e\left[e^{i\pi t}\right]_0^1 = e(-1 - 1) = -2e$. Shortcut check: $e^z$ has antiderivative $e^z$, so the answer is $e^{1+i\pi} - e^1 = -e - e = -2e$. When $f$ has an antiderivative, the path does not matter: only the endpoints do.`, problem: 'hw-6-2-13' },
      { t: 'h', text: 'Reading a contour that is given as a formula' },
      { t: 'proc', id: 'read-gamma' },
      { t: 'h', text: 'Definitions for 6.2' },
      { t: 'list', items: [
        T`Simple: does not cross itself. Closed: $z(b) = z(a)$. Smooth: $z'(t)$ continuous and nonzero (no corners). Contour: finitely many smooth curves joined end to end.`,
        T`Length: $L = \int_a^b |z'(t)|\,dt$. Circle of radius $r$: $2\pi r$. Segment: $|z_1 - z_0|$.`,
        T`The contour integral is the limit of the Riemann sums $\sum f(c_k)\,\Delta z_k$ (Definition 6.2.7): each small step $\Delta z_k$ is turned and stretched by $f$, then added.`,
        T`$\int_{-C} f\,dz = -\int_C f\,dz$; $\int_{C_1 + C_2} = \int_{C_1} + \int_{C_2}$; the value does not depend on the parameterization, only on the curve and its direction.`,
      ] },
    ],
  },
  {
    id: 'g12', n: 12, title: 'The ML bound', focus: ['t2'], section: '6.2', place: 'ml',
    blocks: [
      { t: 'key', label: 'ML inequality (Theorem 6.2.19; book: Theorem 6.3)', text: T`If $|f(z)| \le M$ for every $z$ on $C$ and $C$ has length $L$, then $\left|\int_C f(z)\,dz\right| \le ML$. A walk cannot end farther away than the total length of its steps.` },
      { t: 'proc', id: 'ml-estimate' },
      { t: 'list', items: [
        T`A sum on top: triangle inequality, $|a + b| \le |a| + |b|$. On $|z| = r$ use $|z^k| = r^k$.`,
        T`A denominator: you need it bounded **below**. Reverse triangle inequality $|a + b| \ge \big||a| - |b|\big|$, or factor it and read each factor $|z - a|$ as a distance.`,
        T`ML gives a ceiling, not the value. $\left|\oint_{|z|=2} (z^2 + 1)\,dz\right| \le 20\pi$ and the integral is $0$.`,
        T`Behind it: $\left|\int_a^b f(t)\,dt\right| \le \int_a^b |f(t)|\,dt$ (Theorem 6.2.18; book: Theorem 6.2).`,
      ] },
      { t: 'example', label: 'Lecture example', text: T`$\left|\int_C \dfrac{dz}{z^2 + 1}\right| \le \dfrac{1}{2\sqrt5}$ on the segment from $2$ to $2 + i$: $L = 1$, and $|z^2 + 1| = |z + i||z - i| \ge \sqrt5\cdot 2$ on the segment, so $M = \dfrac{1}{2\sqrt5}$.`, problem: 'lec-ml-segment' },
    ],
  },
  {
    id: 'g13', n: 13, title: 'Loops and singular points: Cauchy-Goursat, antiderivatives, Cauchy’s formula', focus: ['t2'], section: '6.3 to 6.5', place: 'goursat',
    blocks: [
      { t: 'key', label: 'Cauchy-Goursat theorem (6.3.6 on the Topics sheet; Theorem 6.3 in the 6.3 block of the Definitions sheet; book: Theorem 6.5)', text: T`If $f$ is analytic throughout a simply connected domain $D$, then $\oint_C f(z)\,dz = 0$ for every simple closed contour $C$ in $D$. In practice: no singular point on or inside the loop means the integral is $0$.` },
      { t: 'list', items: [
        T`Simply connected means no holes: the inside of every loop in $D$ is in $D$.`,
        T`Positive orientation is counterclockwise (interior on the left). A clockwise loop gives the negative.`,
        T`**Deformation of contour** (6.3.12 on the Topics sheet; Theorem 6.4 on the Definitions sheet; book: Theorem 6.6): you may slide a loop across any region where $f$ is analytic without changing the integral. Only the singular points it encloses matter.`,
        T`**The model integrals** (Corollary 6.3.15; book: Corollary 6.1): for a positively oriented loop around $z_0$, $\oint \dfrac{dz}{z - z_0} = 2\pi i$ and $\oint \dfrac{dz}{(z - z_0)^n} = 0$ for $n \ne 1$.`,
        T`Why Cauchy-Goursat is true: Green's theorem (Theorem 6.3.4; book: Theorem 6.4) turns the loop integral into two area integrals, and the Cauchy-Riemann equations make both integrands $0$.`,
        T`It does not apply to integrands that are not analytic: $\oint_{|z|=4} \bar z\,dz = 32\pi i$.`,
      ] },
      { t: 'proc', id: 'loop-integral' },
      { t: 'h', text: 'Antiderivatives (6.4)' },
      { t: 'key', label: 'Fundamental theorem of contour integration (6.4.5 on the Topics sheet; Theorem 6.2 in the 6.4 block of the Definitions sheet; book: Theorem 6.9)', text: T`If $f$ is analytic in a simply connected domain $D$ and $F' = f$ in $D$, then $\int_C f(z)\,dz = F(z_2) - F(z_1)$ for every contour in $D$ from $z_1$ to $z_2$.` },
      { t: 'list', items: [
        T`Path independence (Remark 6.4.4): the integral depends only on the endpoints, so an awkward path can be swapped for an easy one.`,
        T`An analytic function on a simply connected domain always has an antiderivative: $F(z) = \int_{z_0}^{z} f(\xi)\,d\xi$ (6.4.1 on the Topics sheet; Theorem 6.1 in the 6.4 block of the Definitions sheet; book: Theorem 6.8).`,
        T`For $\dfrac1z$ the antiderivative $\operatorname{Log} z$ works only on a path that stays off the cut. Around a full loop the answer is $2\pi i$.`,
        T`Lecture: $\dfrac{d}{dz}\sqrt z = \dfrac{1}{2\sqrt z}$ for the principal branch, so $\int_4^{8+6i} \dfrac{dz}{2\sqrt z} = \sqrt{8 + 6i} - \sqrt4 = (3 + i) - 2 = 1 + i$ along a path that stays off the cut $x \le 0$.`,
      ] },
      { t: 'proc', id: 'ftc-integral' },
      { t: 'h', text: 'Cauchy’s integral formula (6.5)' },
      { t: 'key', label: 'Cauchy’s integral formulas (6.5.1 and 6.5.7 on the Topics sheet; Theorems 6.1 and 6.2 in the 6.5 block of the Definitions sheet; book: Theorems 6.10 and 6.12)', text: T`Let $f$ be analytic in a simply connected domain containing the positively oriented simple closed contour $C$, with $z_0$ inside $C$. Then $\oint_C \dfrac{f(z)}{z - z_0}\,dz = 2\pi i\,f(z_0)$ and $\oint_C \dfrac{f(z)}{(z - z_0)^{n+1}}\,dz = \dfrac{2\pi i}{n!}\,f^{(n)}(z_0)$.` },
      { t: 'proc', id: 'apply-cif' },
      { t: 'list', items: [
        T`Corollary 6.5.10 (book: Corollary 6.2): an analytic function has derivatives of every order, and they are analytic.`,
        T`Factorable denominators (the Topics sheet: Examples 6.5.3 to 6.5.5). Factor first. A factor whose zero is outside the loop goes into $f$: $\oint_{|z - i| = 1} \dfrac{dz}{z^2 + 1} = 2\pi i\cdot\dfrac{1}{2i} = \pi$ with $f(z) = \dfrac{1}{z + i}$. Two zeros inside: partial fractions, or one small circle around each: $\oint_{|z| = 2} \dfrac{e^z}{z^2 + 1}\,dz = 2\pi i\sin 1$.`,
        T`A loop that is not a circle (lecture: a triangle): sketch it. If the integrand is entire the answer is $0$ whatever the shape.`,
        T`Lecture examples: $\oint_{|z|=2} \dfrac{e^z}{z - 1}\,dz = 2\pi i e$; the same integrand on $|z + 1| = 1$ gives $0$; $\oint_{|z|=3} \dfrac{z^2 - 2z}{z - i}\,dz = 2\pi i(-1 - 2i)$; $\oint_{|z|=3} \dfrac{e^{z^2 - 1}}{(z - 2)^3}\,dz = 18e^3\pi i$.`,
      ] },
    ],
  },
  {
    id: 'g14', n: 14, title: 'Liouville, Morera and the fundamental theorem of algebra', focus: ['t2'], section: '6.6', place: 'liouville',
    blocks: [
      { t: 'key', label: 'Liouville’s Theorem (6.6.8 on the Topics sheet; Theorem 6.3 in the 6.6 block of the Definitions sheet; book: Theorem 6.18)', text: T`If $f$ is entire and bounded on the whole plane, then $f$ is constant. Used backwards: a function that is bounded and not constant is not entire.` },
      { t: 'proc', id: 'liouville-argument' },
      { t: 'list', items: [
        T`Why it is true: Cauchy's formula for $f'$ on a circle of radius $R$ plus ML gives $|f'(z_0)| \le \dfrac{M}{R}$. $R$ can be as large as you like, so $f'(z_0) = 0$ for every $z_0$.`,
        T`$\sin z$ and $\cos z$ are entire and not constant, so they are not bounded: $|\sin(iy)| = \sinh|y|$.`,
        T`Morera's theorem (6.6.1 on the Topics sheet; Theorem 6.1 in the 6.6 block of the Definitions sheet; book: Theorem 6.13): if $f$ is continuous in a simply connected $D$ and $\oint_C f(z)\,dz = 0$ for every closed contour in $D$, then $f$ is analytic in $D$. It is the converse of Cauchy-Goursat.`,
        T`Maximum modulus principle (Theorem 6.2 in the 6.6 block of the Definitions sheet; not numbered on the Topics sheet; book: Theorem 6.15): if $f$ is analytic and not constant in a domain $D$, then $|f|$ has no maximum at any point of $D$. So on a closed disk the maximum is on the boundary circle: on $|z| \le 2$ the maximum of $|z^2 + 1|$ is $5$, at $z = \pm 2$.`,
        T`Fundamental theorem of algebra (Theorem 6.6.10 and Corollary 6.6.11; book: Theorem 6.19, Corollary 6.4): a polynomial of degree $n \ge 1$ has a zero, so it factors as $A(z - z_1)\cdots(z - z_n)$. Proof idea: with no zero, $1/P$ would be entire and bounded, so constant by Liouville's theorem. The proof is worked in Part E.`,
      ] },
    ],
  },
  // =====================================================================================================  Part C
  {
    id: 'g15', n: 15, title: 'The 16 tricks: when you see this, do that', focus: ['t2'], section: null, place: null,
    blocks: [
      { t: 'p', text: T`Cue, move, reason.` },
      ...TRICKS.map((t) => ({ t: 'trick', id: t.id })),
    ],
  },
  // =====================================================================================================  Part D
  {
    id: 'g18', n: 18, title: 'Test 1 review: the point and its two addresses (Chapter 1)', focus: ['t1'], section: '1.1 to 1.6', place: 'addresses',
    blocks: [
      { t: 'p', text: T`A complex number has two addresses. Cartesian, $z = x + iy$: where it sits. Polar, $z = re^{i\theta}$: how to reach it (turn by $\theta$, stretch by $r$). Adding is easy in Cartesian; multiplying, powers and roots are easy in polar.` },
      { t: 'list', items: [
        T`Arithmetic: $(x_1 + iy_1)(x_2 + iy_2) = (x_1x_2 - y_1y_2) + i(x_1y_2 + x_2y_1)$. To divide, multiply top and bottom by the conjugate of the bottom.`,
        T`Conjugate: $\bar z = x - iy$; $\overline{z_1z_2} = \bar z_1\bar z_2$; $z\bar z = |z|^2$; $\operatorname{Re} z = \dfrac{z + \bar z}{2}$, $\operatorname{Im} z = \dfrac{z - \bar z}{2i}$.`,
        T`Modulus: $|z| = \sqrt{x^2 + y^2}$; $|z_1 - z_2|$ is the distance between two points; $|z - a| = r$ is a circle; $|zw| = |z||w|$.`,
        T`Triangle inequality: $|z_1 + z_2| \le |z_1| + |z_2|$; lower bound $|z_1 + z_2| \ge \big||z_1| - |z_2|\big|$.`,
        T`$\arg z$ is the set of all angles of $z$; $\operatorname{Arg} z$ is the one in $(-\pi, \pi]$. $\arg(z_1z_2) = \arg z_1 + \arg z_2$ as sets; $\operatorname{Arg}$ may be off by $2\pi$.`,
        T`Multiplying multiplies moduli and adds angles. Powers: $(re^{i\theta})^n = r^ne^{in\theta}$. Example: $(\sqrt3 + i)^{10} = (2e^{i\pi/6})^{10} = 1024e^{i5\pi/3} = 512 - 512\sqrt3\,i$.`,
        T`Roots: $z^n = \rho e^{i\phi}$ has the $n$ solutions $\rho^{1/n}e^{i(\phi + 2k\pi)/n}$, $k = 0, \dots, n - 1$, equally spaced on a circle. Example: the 4th roots of $-16$ are $\pm\sqrt2 \pm i\sqrt2$.`,
        T`The quadratic formula works over the complex numbers: $z^2 - 4z + 13 = 0$ gives $z = 2 \pm 3i$.`,
        T`Parameterizations: segment $z(t) = z_0 + t(z_1 - z_0)$, $0 \le t \le 1$; circle $z(t) = a + re^{it}$. Positive orientation is counterclockwise.`,
        T`Sets: $D_\varepsilon(z_0) = \{|z - z_0| < \varepsilon\}$. Interior, exterior and boundary points. Open: every point is interior. Closed: contains its boundary. Bounded: fits in a disk. Domain: open and connected.`,
      ] },
      { t: 'note', text: T`Bridges into Test 2: the two addresses become the two sides of $e^z$; the staircase of angles becomes $\log z = \ln|z| + i\arg z$; solving $z^n = c$ and solving $e^z = w$ are the same move (match modulus and angle, keep every $2k\pi$).` },
    ],
  },
  {
    id: 'g19', n: 19, title: 'Test 1 review: functions as motions (Chapter 2)', focus: ['t1'], section: '2.1 to 2.5', place: 'mappings',
    blocks: [
      { t: 'list', items: [
        T`Write $f(z) = u(x, y) + iv(x, y)$, or in polar form. Example: $z^2 + iz$ has $u = x^2 - y^2 - y$, $v = 2xy + x$.`,
        T`To find an image, write the input in the address the function reads. Linear maps $az + b$: rotate by $\operatorname{Arg} a$, stretch by $|a|$, then translate by $b$. The composition of two linear maps is linear.`,
        T`$w = z^n$ multiplies angles by $n$ and raises moduli to the $n$: the sector $0 < \arg z < \pi/4$ goes to $0 < \arg w < 3\pi/4$ under $z^3$. Under $z^2$ the vertical line $x = 2$ goes to the parabola $u = 4 - v^2/16$.`,
        T`Principal square root: $z^{1/2} = \sqrt r\,e^{i\operatorname{Arg} z/2}$. Example: $(2i)^{1/2} = \sqrt2\,e^{i\pi/4} = 1 + i$.`,
        T`A branch is a continuous single-valued choice; its cut is where the choice jumps. To be continuous across the negative real axis, choose the angle in $(0, 2\pi)$ and put the cut on the positive real axis.`,
        T`$w = 1/z$ sends circles and lines to circles and lines. A circle through $0$ goes to a line: $|z - 1| = 1$ goes to $\operatorname{Re} w = \tfrac12$.`,
        T`Limits: $\lim_{z\to z_0} f(z)$ must be the same along every path. To show a limit does not exist, find two paths with different limits (real axis versus imaginary axis).`,
        T`Continuous at $z_0$: $\lim_{z\to z_0} f(z) = f(z_0)$.`,
      ] },
      { t: 'note', text: T`Bridges into Test 2: the seam of a root branch is the branch cut of $\operatorname{Log}$; a parameterization $z(t)$ is the path you integrate along; the ε-disk of a limit is the ε-disk that traps a sequence.` },
    ],
  },
  {
    id: 'g20', n: 20, title: 'Test 1 review: derivatives and Cauchy-Riemann (Chapter 3)', focus: ['t1'], section: '3.1, 3.2', place: 'derivative',
    blocks: [
      { t: 'list', items: [
        T`$f'(z_0) = \lim_{z\to z_0} \dfrac{f(z) - f(z_0)}{z - z_0}$, the same limit from every direction. The calculus rules hold. Example: for $z^2 + z$ the difference quotient is $2z + h + 1 \to 2z + 1$.`,
        T`Not differentiable: $\operatorname{Re} z$ (the quotient is $1$ for real $h$ and $0$ for imaginary $h$) and $\bar z$. $|z|^2$ is differentiable only at $0$, so it is analytic nowhere.`,
        T`Cauchy-Riemann: $u_x = v_y$ and $u_y = -v_x$, and then $f' = u_x + iv_x$. If the partials are continuous and satisfy the equations, $f$ is differentiable there.`,
        T`Analytic at $z_0$: differentiable on a whole disk around $z_0$. Entire: analytic on the whole plane.`,
        T`$e^x(\cos y + i\sin y)$ satisfies Cauchy-Riemann everywhere, so it is entire and equals its own derivative. That function is $e^z$.`,
        T`If $f$ is entire and $u$ is constant, then $u_x = u_y = 0$, so $v_y = v_x = 0$ and $f$ is constant.`,
      ] },
      { t: 'note', text: T`Bridges into Test 2: analytic means Cauchy-Riemann, and Cauchy-Riemann with Green's theorem is the proof of Cauchy-Goursat. A power series can be differentiated term by term inside its disk, so it is analytic there. $1/z$ is analytic except at $0$, the model singular point, whose loop integral is $2\pi i$.` },
    ],
  },
  // =====================================================================================================  Part E
  {
    id: 'g7', n: 7, title: 'General proof habits', focus: ['t2'], section: null, place: null,
    blocks: [
      { t: 'list', items: [
        T`Start by naming your sets and variables (let $z = x + iy$, let $A = \dots$).`,
        T`Write the definition you are using, including details like the range of Arg.`,
        T`Do a shared computation once and refer back to it.`,
        T`Justify each step with the fact it uses ("ln is one-to-one," "$e^t$ is strictly increasing," "$\pi/3$ is in $(-\pi, \pi]$"). That is what makes a step valid instead of only plausible.`,
        T`End with a sentence restating what was proved.`,
        T`Use the professor's words: "singular point", "$f$ is not analytic at $z_0$", "analytic except at $z = z_0$". Not "bad point".`,
        T`Cite a theorem by its name (Cauchy-Goursat theorem, Cauchy's integral formula, ML inequality, Liouville's theorem). The two handouts number the Chapter 6 theorems differently, so a bare number can be read as the wrong theorem.`,
      ] },
      { t: 'note', text: T`The professor's style is short labelled steps: "Step 1: Bound the integrand. Step 2: Find the arc length. Step 3: Apply the ML estimate." Keep the write-up compact; name the fact in a few words instead of quoting a theorem at length. Each format below links every line to the definition or theorem that justifies it, so you can fall back on the format when the idea will not come.` },
    ],
  },
  {
    id: 'g5', n: 5, title: 'Writing "if and only if" proofs', focus: ['t2'], section: '5.1', place: 'exp',
    blocks: [
      { t: 'p', text: T`An iff statement is two claims, so prove both directions and label them.` },
      { t: 'list', items: [
        T`**($\Leftarrow$)** Assume the right side and derive the left.`,
        T`**($\Rightarrow$)** Assume the left side and derive the right.`,
        T`Alternative: write one chain of steps joined by $\iff$, but only if every step really is reversible, and say why.`,
      ] },
      { t: 'key', label: 'Monotonic functions make steps reversible', text: T`Because $e^t$ and $\ln t$ are strictly increasing, $a < b$ if and only if $e^a < e^b$. Say this out loud in the proof whenever you exponentiate or take a log of an inequality.` },
      { t: 'example', label: 'Example (5.1 #10): |e^(−z)| < 1 iff Re z > 0', text: T`1. Let $z = x + iy$. Then $|e^{-z}| = |e^{-x}||e^{-iy}| = e^{-x}$, since $y$ is real. 2. ($\Leftarrow$) If $x > 0$, then $-x < 0$, and since $e^t$ is strictly increasing, $e^{-x} < e^0 = 1$. 3. ($\Rightarrow$) If $e^{-x} < 1 = e^0$, take $\ln$ (strictly increasing) to get $-x < 0$, so $x > 0$.`, problem: 'hw-5-1-10' },
      { t: 'note', text: T`5.1 #10 was worked in both directions. "How do I work it backwards?" The key is that $e^t$ and $\ln$ are strictly increasing, so each step is reversible.` },
    ],
  },
  {
    id: 'g6', n: 6, title: 'Proving "f maps A one-to-one and onto B"', focus: ['t2'], section: '5.2', place: 'log',
    blocks: [
      { t: 'p', text: T`This is three separate claims. Name each one in your write-up.` },
      { t: 'steps', items: [
        T`**Into:** every point of $A$ lands in $B$.`,
        T`**One-to-one:** template "Suppose $f(a) = f(b)$. ... Therefore $a = b$."`,
        T`**Onto:** template "Take any $w$ in $B$. Here is a point $z$ in $A$ with $f(z) = w$." The work is in constructing $z$.`,
      ] },
      { t: 'example', label: 'Example (5.2 #12a)', text: T`Log maps the ray $A = \{re^{i\pi/3} : r > 0\}$ one-to-one and onto the line $B = \{v = \pi/3\}$. **Shared computation:** for $z = re^{i\pi/3}$, $|z| = r$ and $\operatorname{Arg} z = \pi/3$ (since $\pi/3$ is in $(-\pi, \pi]$), so $\operatorname{Log} z = \ln r + i\pi/3$. **Into:** the imaginary part is $\pi/3$, so $\operatorname{Log} z$ is in $B$. **One-to-one:** $\ln r_1 + i\pi/3 = \ln r_2 + i\pi/3$ gives $\ln r_1 = \ln r_2$, and ln is one-to-one on $(0, \infty)$, so $r_1 = r_2$. **Onto:** given $w = u + i\pi/3$, choose $r = e^u > 0$. Then $\operatorname{Log}(e^u e^{i\pi/3}) = u + i\pi/3 = w$.`, problem: 'hw-5-2-12a' },
    ],
  },
  {
    id: 'g16', n: 16, title: 'The proof formats', focus: ['t2'], section: null, place: null,
    blocks: [
      { t: 'p', text: T`One format per proof type. ⟨Angle brackets⟩ mark a slot you fill in. Under each line is the reason it is allowed. The worked example for each format, and more practice, are in Part E. The Test 1 proof formats are in Part F.` },
      ...PROOF_TYPES.map((p) => ({ t: 'proof', id: p.id })),
    ],
  },
  // =====================================================================================================  Part F
  {
    id: 'g17', n: 17, title: 'The professor’s 23 review problems, worked', focus: ['t2'], section: null, place: null,
    blocks: [
      { t: 'p', text: T`In the professor's nine categories and his order, in his step style.` },
      { t: 'h', text: 'Cauchy’s Theorem' }, ...reviewCat('Cauchy’s Theorem'),
      { t: 'h', text: 'Fundamental Theorem of Calculus' }, ...reviewCat('Fundamental Theorem of Calculus'),
      { t: 'h', text: 'Cauchy’s Integral Formula' }, ...reviewCat('Cauchy’s Integral Formula'),
      { t: 'h', text: 'Complex Sequences' }, ...reviewCat('Complex Sequences'),
      { t: 'h', text: 'Complex Series' }, ...reviewCat('Complex Series'),
      { t: 'h', text: 'Power Series' }, ...reviewCat('Power Series'),
      { t: 'h', text: 'Complex Exponential & Logarithm' }, ...reviewCat('Complex Exponential & Logarithm'),
      { t: 'h', text: 'Complex Mappings' }, ...reviewCat('Complex Mappings'),
      { t: 'h', text: 'Proofs' }, ...reviewCat('Proofs'),
    ],
  },
  {
    id: 'g21', n: 21, title: 'Homework, lecture examples and extra practice, worked', focus: ['t2'], section: null, place: null,
    blocks: [
      { t: 'p', text: T`Grouped by place on the map. Homework problems carry the traps that came up in tutoring.` },
      { t: 'h', text: 'More worked problems: Sequences (4.1, 4.2)' }, ...byPlace('sequences'),
      { t: 'h', text: 'More worked problems: Series (4.3)' }, ...byPlace('series'),
      { t: 'h', text: 'More worked problems: Power series (4.4)' }, ...byPlace('disk'),
      { t: 'h', text: 'More worked problems: e^z (5.1)' }, ...byPlace('exp'),
      { t: 'h', text: 'More worked problems: Log (5.2)' }, ...byPlace('log'),
      { t: 'h', text: 'More worked problems: Integrals in t (6.1)' }, ...byPlace('tintegral'),
      { t: 'h', text: 'More worked problems: Contour integrals (6.2)' }, ...byPlace('contour'),
      { t: 'h', text: 'More worked problems: ML bounds (6.2)' }, ...byPlace('ml'),
      { t: 'h', text: 'More worked problems: Cauchy-Goursat (6.3)' }, ...byPlace('goursat'),
      { t: 'h', text: 'More worked problems: Antiderivatives (6.4)' }, ...byPlace('ftc'),
      { t: 'h', text: 'More worked problems: Cauchy’s formula (6.5)' }, ...byPlace('cif'),
      { t: 'h', text: 'More worked problems: Liouville (6.6)' }, ...byPlace('liouville'),
    ],
  },
  // =====================================================================================================  Part F (Test 1)
  {
    id: 'g-final', n: 0, title: 'A plan for the Final', focus: ['t1'], section: null, place: null,
    blocks: [
      { t: 'p', text: T`The final uses the Test 1 and Test 2 review sets together. About three hours, in two sittings: steps 1 to 3, then steps 4 to 8.` },
      { t: 'h', text: 'A plan for the final (about three hours, in two sittings)' },
      { t: 'steps', items: [
        T`Read the night-before sheet (Part A) and the three Test 1 summaries below out loud. (10 min)`,
        T`Test 2 is the newest and the largest part. Redo the professor's 23 Test 2 review problems in his order: say the category, say the first step, then check. (60 min)`,
        T`Test 1 pass: the 29 Test 1 review problems, worked at the end of this part. For each, say the first step before you read it. (40 min)`,
        T`Walk the bridges between the tests: roots and $e^z = w$ (match modulus and angle), branches of roots and of $\log$, parameterizations and contour integrals, Cauchy-Riemann and Cauchy-Goursat. (15 min)`,
        T`Drill the 16 tricks: read the cue, cover the move, say it. (15 min)`,
        T`Write the proof formats from memory: both ε-N formats, iff, into / one-to-one / onto, radius comparison, ML bound, parameterization formula, Liouville; then the five Test 1 formats. Compare. (25 min)`,
        T`Reread the quadrant table for $\operatorname{Arg}$ and the integral chooser. (5 min)`,
        T`Morning of the final: Part A once more.`,
      ] },
    ],
  },
  {
    id: 'g23', n: 23, title: 'Test 1 proof formats', focus: ['t1'], section: null, place: null,
    blocks: [
      { t: 'p', text: T`Five formats cover the Test 1 "Proof Examples" and the proof topics of Chapters 1 to 3. The image-of-a-set proof (Proof Example 4) is the into and onto format of Part D. In one line each:` },
      { t: 'list', items: PROOF_TYPES_T1.map((p) => `**${dot(p.name)}** ${p.skeleton}`) },
      ...PROOF_TYPES_T1.map((p) => ({ t: 'proof', id: p.id })),
    ],
  },
  {
    id: 'g22', n: 22, title: 'The 29 Test 1 review problems, worked', focus: ['t1'], section: null, place: null,
    blocks: [
      { t: 'p', text: T`In the order of the Test 1 review sheet, in the same step style as the Test 2 solutions. The site's Test 1 map shows each problem a second way (Cartesian route and polar route).` },
      ...T1_SECTIONS.flatMap(([title, pick]) => [{ t: 'h', text: title }, ...T1_SOLUTIONS.filter(pick).map((x) => ({ t: 'problem', id: x.id }))]),
    ],
  },
  {
    id: 'g24', n: 24, title: 'Chapter 1 homework (HW1 to HW3), worked, with practice like it', focus: ['t1'], section: '1.2 to 1.6', place: 'addresses',
    blocks: [
      { t: 'p', text: T`The assigned problems from Howell and Mathews, Chapter 1, in the same step style, each with its traps. After each set come practice problems taken from the same exercise sets of the book ("Like HW"). Numbers are those of the book's HTML edition.` },
      ...HW_SETS_CH1.flatMap(([n, where]) => [
        { t: 'h', text: `HW${n}: ${where}` }, ...hwSet(HW_CH1_PROBLEMS, n, false),
        { t: 'h', text: `Like HW${n}: practice from the same exercises` }, ...hwSet(HW_CH1_PROBLEMS, n, true),
      ]),
    ],
  },
  {
    id: 'g25', n: 25, title: 'Chapter 2 homework (HW4, HW5) and practice like it, worked', focus: ['t1'], section: '2.1 to 2.5', place: null,
    blocks: [
      { t: 'p', text: T`The assigned problems of HW4 (Sections 2.1, 2.2) and HW5 (Sections 2.3 to 2.5), then practice problems taken from the same exercise sets of the book.` },
      ...[['2.1', 'Functions and linear mappings (2.1)'], ['2.2', 'The mappings w = zⁿ and w = z^(1/n) (2.2)'], ['2.3', 'Limits and continuity (2.3)'], ['2.4', 'Branches of functions (2.4)'], ['2.5', 'The reciprocal transformation (2.5)']]
        .flatMap(([sec, title]) => [{ t: 'h', text: title }, ...T1_HW_CH2.filter((p) => p.source.section === sec).map((p) => ({ t: 'problem', id: p.id }))]),
    ],
  },
]);
