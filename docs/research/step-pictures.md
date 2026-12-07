# Step pictures: what each picture is, where it comes from, and why

Written 2026-12-07 for loop 7 (`agent/pics7`). Scope: the geometric "moments" attached to single steps of worked
problems (`js/data/moments.js`, section "step pictures"), and the eight scenes built for them
(`js/motion/scenes/steps-*.js`). The algebra animations are a separate piece of work and are not covered here.

How to read the source marks:

- **[read]** the page or PDF was opened and the relevant part read during this round.
- **[contents only]** only a table of contents, abstract or publisher page was read.
- **[not verified]** taken from a secondary source or from general knowledge. Treat as unconfirmed.

No figure was copied. Every picture is computed from the mathematics of the step (its own contour, integrand,
sequence or series) and its numbers are checked by `node tools/check-moments.mjs` (section "Checks" below).

## 1. Rules taken from the research on learning

| Rule used here | Source | What it changed in the pictures |
|---|---|---|
| A picture must carry the content of the step, not decorate it | Höffler & Leutner 2007, meta-analysis of animation against static pictures: overall d = 0.37 for animation, larger for representational than for decorational animation **[contents only: publication record with abstract]** https://www.leibniz-ipn.de/en/research/publications/instructional-animation-versus-static-pictures-a-meta-analysis | A step gets a picture only when something in the step moves or can be measured: a point along a path, a total building up, terms arriving, a ratio settling. Pure algebra steps ("simplify", "collect terms") were left to the algebra animations or left without a picture. |
| Animate only what changes in time; keep it slow and simple enough to perceive | Tversky, Morrison & Bétrancourt 2002, "Animation: can it facilitate?", Int. J. Human-Computer Studies 57, 247–262: the congruence principle and the apprehension principle; reported advantages of animation often came from the animated version showing more information **[read: abstract and section 1]** https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf | Every scene is one process in real order (walk the path, then read the total). Each moment is a short forward-and-back loop round one beat, not the whole film. The same static frame is informative when motion is reduced, because each scene is a function of time with the numbers printed on it. |
| Break the lesson into learner-paced parts | Mayer, "Research-Based Principles for Designing Multimedia Instruction" (2023 chapter; medians from Mayer 2021): segmenting, median d = 0.67 in 7 of 7 tests **[read]** https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf | One scene serves the three or four steps of a problem at different times `t`: "read the contour" at 0.8 s, "locate the singular point" at 2.2 s, "apply the formula" at 7.6 s. The reader moves between them with the step buttons. |
| Point at the essential thing | Same chapter: signalling, median d = 0.70; visual signalling alone d = 0.71, best used sparingly **[read]** | One accent per beat: the cross for the singular point, a ring on the exact value, the bad colour for "outside" or "L > 1". Captions say what to look at in one or two sentences. |
| Put the words where the thing is, and at the same time | Same chapter: spatial contiguity median d = 0.82, temporal contiguity median d = 1.31 **[read]** | Numbers are printed in the picture next to their object (`|f| = 0.177` at the moving point, `M = 2` on its line, `2 > 1: outside` at the cross). The caption sits directly above the canvas. |
| Leave out what the step does not need | Same chapter: coherence, median d = 0.86 **[read]** | No phase-portrait colouring behind a contour, no grid distortion behind an integral. See "Rejected" under each family. |
| A worked example teaches best when text and diagram are one object | Sweller & Cooper 1985 (worked examples); Chandler & Sweller 1992 (split attention) **[not verified: read through the Wikipedia article "Worked-example effect" only]** https://en.wikipedia.org/wiki/Worked-example_effect | The picture uses the step's own numbers, so the reader does not have to translate from a generic picture to the problem in hand. This is the main reason "the same move on another function" captions were replaced where a step-specific picture now exists. |

Caveats that belong with the table: the effect sizes are Mayer's own lab medians; an independent re-analysis is
reported to find a smaller overall effect (about g = 0.37) **[not verified: search snippet only]**. The expertise
reversal effect (Kalyuga and others) says worked-example support can stop helping advanced learners
**[not verified]**; nothing here was tested on a learner.

## 2. The picture families

### 2.1 `path-int`: walk the path and add up f(z) dz

- **Serves** 60 step moments: every "apply Cauchy's formula", "apply Cauchy-Goursat", "integrate", "apply the
  fundamental theorem" step of the Test 2 review, lecture and homework integrals, and the practice ones.
- **Picture.** Left: the step's own path with its direction, the points where the integrand is not analytic, and (for a
  circle) the distance from the centre to each of them against the radius. Right: the running total
  ∫ f(z) dz from the start to the moving point, computed by Simpson's rule, ending in a ring at the closed-form answer.
- **Source.** Needham, *Visual Complex Analysis* (OUP 1997), ch. 8 §III "Complex Riemann Sums": the integral as a chain
  of small arrows laid head to tail; §IV, the 1/z integral on a circle, where the chain has no bends and the total is i
  times the angle turned **[read: contents pages and pp. 386–389 of a scanned copy]**
  https://homepages.uc.edu/~herronda/complex_analysis/Texts/VisualComplexAnalysis-Needham.pdf . The existing scene
  `contour-sum` already draws that chain for a few fixed integrands; `path-int` is its limit (the smooth running total)
  for any named integrand and any path made of segments and arcs.
- **Why it fits.** These steps end in a number such as 2πi·f(z₀). The reader sees the same number arrive by plain
  addition along the path, which is what the left-hand side of the formula means. For "outside" problems the total
  wanders and returns to 0, which is the content of Cauchy-Goursat.
- **Watch.** Where the total ends (the ring). For 1/(z − z₀) and for z̄ on a circle about 0: the total moves in a straight
  line, because every small contribution points the same way.
- **Two paths.** With `path2` both totals are drawn. For z² from 1 to i (segment and quarter circle) they end on the
  same point; for z̄ from 0 to 1 + i (two legs against the diagonal) they end on 1 + i and 1. Orloff's notes give the
  values ∮ z̄ dz = 2πi on the unit circle and ∫ z̄ dz = 1 on the segment from 0 to 1 + i, and the two-path figure for
  path independence, but no two-path example for z̄ **[read: §4.2; §4.4 and §4.5 through sibling pages]**
  https://math.libretexts.org/Bookshelves/Analysis/Complex_Variables_with_Applications_(Orloff)/04%3A_Line_Integrals_and_Cauchys_Theorem/4.02%3A_Complex_Line_Integrals
  — the comparison here is the course's own practice problem `pr-piecewise`.
- **Slid loops.** For e^(2z)/(z − πi)³ on |z| = 2π and e^(z² − 1)/(z − 2)³ on |z| = 3 the running total on the given
  circle swings through values thousands of times larger than the answer, so the end point cannot be read. The picture
  draws the given loop dashed and walks a small circle round the pole instead. That is the deformation theorem
  (Needham ch. 8 §VI.3 **[contents only]**; Brown & Churchill, "Multiply Connected Domains" **[contents only; the
  phrase "principle of deformation of paths" is not verified]**
  https://www.math.utoronto.ca/~jeffrey/matd34/churchillbrown.pdf ). The check tool integrates over both loops and
  requires the same value to 1e-6.
- **Rejected.** (a) A phase portrait behind the contour (Wegert): it shows where zeros and poles are, but it throws
  away the modulus and says nothing about a sum along a path; it would be extra material for these steps
  **[Wegert's book not opened; read instead: arXiv abstract 1007.2295 and Wikipedia "Domain coloring"]**
  https://arxiv.org/abs/1007.2295 . (b) The vector-field (Pólya) picture of circulation and flux: correct, but it needs
  f̄ rather than f and a second idea (work and flux) that the course does not teach. (c) Drawing every small arrow, as
  `contour-sum` does: kept there for the idea, dropped here because with a third-order pole the arrows overlap into
  a blot.

### 2.2 `ml-area`: |f| against distance walked, under the box M by L

- **Serves** 14 step moments (review `rev-pf-1`, lecture `lec-ml-segment` and `lec-ml-circle`, practice `pr-ml-proof`
  and `pr-max-modulus`).
- **Picture.** Left: the path and the moving point; for 1/(z² + 1) the two distances |z − i| and |z + i| are drawn and
  printed. Right: the height |f(z)| plotted against arc length; the line at M; the box M by L; then the three numbers
  |∫ f dz| ≤ ∫ |f| |dz| ≤ ML.
- **Source.** The inequality chain is the standard proof (Brown & Churchill ch. 4, "Upper Bounds for Moduli of Contour
  Integrals" **[contents only; wording of the theorem not read]**). Needham ch. 8 §III "A Useful Inequality" gets the
  same bound by straightening the bends of the Riemann chain **[read]**; the existing scene `ml` draws that.
- **Why this one too.** The step "bound the integrand" is a statement about a maximum along the path, and "find the
  length" is the width of the same graph. A graph of |f| over arc length shows both, and the middle quantity
  ∫ |f| |dz| is literally its area. The straightened-walk picture explains why the bound is true; this one shows how
  much room the bound leaves in the problem at hand (for `lec-ml-segment` the true maximum of |f| is 0.2, the bound
  used is 1/(2√5) ≈ 0.224).
- **Watch.** The curve never crosses the line at M; the shaded area sits inside the box.
- **Rejected.** A 3D modulus surface over the plane: heavier, and the path would be hard to see on it.

### 2.3 `seq-terms`: the terms of the step's own sequence

- **Serves** 45 step moments (review sequences 1 to 3, the divergence-test problem, lecture and homework limits,
  Julia and Mandelbrot orbits).
- **Picture.** The terms arrive one at a time and the first four are labelled. Then their shadows on the two axes.
  Then an ε-disk at the limit, with the first index from which every computed term (400 of them) stays inside; then
  half the ε. For a divergent bounded sequence: a small disk at each place the terms keep returning to. For the
  divergence test: the limit of the terms and a dashed disk round 0 that the later terms stay out of.
- **Source.** Needham ch. 2 §III, the figure of partial sums settling into a disc **[read: pp. 67–70]**. The
  "real and imaginary parts converge separately" step is the course's Theorem 4.1 (the homework problem `hw-4-1-13`
  proves half of it); the shadows are that theorem drawn.
- **Why it fits.** The review asks to "write out the first few terms" and then decide convergence. The picture does
  the first literally and makes the second visible. The existing `eps-disk` scene has ten fixed sequences, none of
  them the review's; three review steps used to say "a similar sequence".
- **Watch.** Whether the late dots stay in one disk.
- **Rejected.** A plot of |zₙ − L| against n: it hides the two-shadow argument that the course's method uses.

### 2.4 `ratio-test`: the test number against n, beside what it decides

- **Serves** 40 step moments (review `rev-ps-1`, `rev-ser-2`, `rev-pf-3`; lecture `lec-nzn`; homework and practice
  radius-of-convergence problems, one of them a root test).
- **Picture.** Right: |term n + 1| / |term n| (or the n-th root of |term n|) as bars against n, the line at 1, and the
  level L where the bars settle. Left, for a power series: the centre, a test point z, and the circle |z − α| = ρ; in
  the last beat z moves outward and L passes 1 exactly as z crosses the circle. Left, for a series of numbers: the
  walk of its partial sums.
- **Source.** Statement of the test and of the disk of convergence: Orloff §8.2 (no figure there) **[read]**
  https://math.libretexts.org/Bookshelves/Analysis/Complex_Variables_with_Applications_(Orloff)/08%3A_Taylor_and_Laurent_Series/8.02%3A_Convergence_of_Power_Series .
  The geometric side is Needham ch. 2 §III: a "ring of doubt" between a point where the series is known to converge
  and one where it is known to diverge, shrinking onto the circle of convergence, and the sentence that the radius of
  convergence is "the distance to the nearest singularity" (p. 67) **[read]**. 3Blue1Brown's "Taylor series" lesson
  shows partial sums behaving wildly outside the radius **[read: lesson page]**
  https://www.3blue1brown.com/lessons/taylor-series .
- **Why it fits.** The steps are "form the ratio", "take the limit", "solve L < 1". Each is one beat of the same
  picture: bars, level, the level against 1. Moving z ties L < 1 to a place in the plane, which is the step students
  skip.
- **Watch.** The bars against the dashed line at 1.
- **Rejected.** Phase portraits of partial sums (they show the natural boundary well but not the test); a table of
  ratios (no geometry).

### 2.5 `disc-points`: a distance against a radius

- **Serves** 11 step moments ("locate the singular point", "which point is inside the circle", `hw-4-4-6`,
  `rev-pf-4`).
- **Picture.** The centre, the circle, each point with the segment to it and its length; then "inside", "outside" or
  "on the circle". With `sweep` the radius grows, which settles `hw-4-4-6`: a disk about 0 reaches 2 + 3i before
  4 − i.
- **Source.** No outside source: it is the definition |z − c| < r drawn. The use for power series follows Needham's
  nearest-singularity statement above.
- **Rejected.** Nothing considered; it is the smallest picture that shows the comparison.

### 2.6 `curve-image`: move z along a curve, w = f(z) traces the image

- **Serves** 47 step moments (Test 1 review mapping problems: the line x = 2 under iz − 2i and under z², the circle
  |z − 1| = 1 under 1/z, the unit circle under (1 + i)z; Log of a ray and of a semicircle; e^z of a horizontal line;
  linear maps of a circle, a line and a triangle).
- **Picture.** Two planes. z moves along the given curve; its image moves at the same time and leaves a track; at the
  end the curve the answer names (a line, a circle, a ray, a parabola) is laid under the track.
- **Source.** The moving-point way of reading a mapping is Needham's throughout (ch. 2 on power maps and ch. 3 on
  inversion) **[contents only for those chapters]**. 3Blue1Brown's "Euler's formula with introductory group theory"
  shows e^z turning vertical slides into rotations **[read: lesson page]**
  https://www.3blue1brown.com/lessons/eulers-formula-via-group-theory .
- **Why it fits.** The course's method is "parameterize the curve, apply the map, eliminate the parameter". The picture
  is the first two steps in motion and the third as the highlighted curve. One-to-one and onto steps read off the same
  motion: w never stops or turns back, and it covers the whole target.
- **Watch.** The two printed coordinates, z and w, changing together.
- **Honesty notes in captions.** Unbounded curves are drawn on a finite piece and the caption says which. For the
  circle through 0 under 1/z a short arc near 0 is left out, and the caption says so.
- **Rejected.** A whole deformed grid (the existing `mapping`, `exp-map`, `log-map` scenes do that for regions): for a
  single curve it is extra material.

### 2.7 `approach`: come in along a path, where does the value go

- **Serves** 28 step moments (Test 1 review limits and derivative-by-definition problems, and the homework set on
  z²/|z|²).
- **Picture.** Left: up to three named paths into the point (real axis, imaginary axis, y = x, y = 2x, y = x², a
  spiral). Right: the value of the step's own quotient along each path, in the same colour, with a ring where it ends.
- **Source.** The definition of the limit and of the derivative (any direction of approach). Needham ch. 4, the
  "amplitwist": an analytic function does the same turn and stretch to every small arrow from a point, a non-analytic
  one does not **[read: pp. 196–198]**. For |z|² and Re z the quotient ends in different places along different paths;
  for z² + z a spiral, the real axis and the imaginary axis all end at 2z + 1.
- **Why it fits.** The steps are "first path", "second path", "compare". The existing `limit-paths` scene has four
  fixed functions; the review's difference quotients were not among them.
- **Rejected.** A domain-colouring picture of the quotient near 0: it shows all directions at once but is hard to read
  and adds colour that the step does not need.

### 2.8 `two-cuts`: why two nested loops give the same integral

- **Serves** the four steps of the lecture proof `lec-deformation-proof`.
- **Picture.** Two circles, one inside the other, and f = e^z/z, singular only inside the small one. Two cuts join the
  loops. The boundary of the upper piece is walked and its running total returns to 0; the same for the lower piece.
  Then the cuts fade, because each was walked once each way, and what is left is the outer loop counterclockwise and
  the inner loop clockwise.
- **Source.** The proof as given in the course lecture (cut the region, apply Cauchy-Goursat to each piece, add).
  Orloff §4.7 draws the same region with one cut walked both ways **[read]**
  https://math.libretexts.org/Bookshelves/Analysis/Complex_Variables_with_Applications_(Orloff)/04%3A_Line_Integrals_and_Cauchys_Theorem/4.07%3A_Extensions_of_Cauchy's_theorem .
  Stein & Shakarchi's keyhole "toy contour" is the same device **[not verified: publisher contents only]**.
- **Why it fits.** The proof is an argument about which pieces of path are walked and in which direction. That is
  motion along curves, which is what an animation shows well; the existing `deform` scene shows the result (the loop
  shrinking) but not the argument.
- **Watch.** Each piece's total coming back to 0, then the two walks along a cut running opposite ways.
- **Check.** Both pieces integrate to 0 and both loops to 2πi (1e-6).

### 2.9 Existing scenes pointed at with the step's numbers

230 further step moments reuse scenes that already existed, with a preset built from the step: `address`
(modulus, reference angle, quadrant), `multiply` (products, quotients as multiplication by 1/z₂, counterexamples such
as i·i), `add` (sums, differences as arrows, distances), `conjugate`, `powers`, `roots`, `param` (segments, arcs,
circles with their velocity arrow), `exp-point`, `log-map`, `mapping`, `tintegral` (four new integrands),
`series-walk`, `conv-disk`, `deform`, `liouville`, `cr-square`, `derivative`, `dominoes`, `monotone`, `staircase`.
Where the scene cannot take the step's numbers (the `sets` ring, `liouville` with M = 1, `powers` for 2¹⁰) the
caption says that the picture is an example of the same kind.

## 3. Checks

`node tools/check-moments.mjs` now ends with a line `step pictures: N numeric checks, 0 failed`. For every distinct
preset used by a moment it checks:

- `path-int`: Simpson's rule along the path (2,000 intervals per piece) equals the closed form printed in the picture
  to 1e-6, for both paths when two are drawn; the slid loop and the original loop give the same value; a closed loop
  with no marked point inside gives 0; the drawn running total ends at the integral.
- `ml-area`: max |f| on the path ≤ M; |∫ f dz| ≤ ∫ |f| |dz| ≤ ML; the printed labels for M and L equal the numbers.
- `seq-terms`: the terms approach the stated limit; for a divergent bounded sequence every stated resting place is
  visited and every term is at one of them; "leaves every disk" sequences are large by term 40.
- `ratio-test`: the test number at n = 4000 agrees with the stated limit; the drawn radius equals 1/L; for a series of
  numbers the walk ends at the closed-form sum and the bars equal the ratios of the steps.
- `disc-points`: printed distances (√5, √13, √17) equal the computed ones.
- `curve-image`: every one of 241 image points lies on the stated curve to 1e-9.
- `approach`: the quotient at step 1e-7 along each path equals the stated end to 1e-5.
- `tintegral`: every stored integrand integrates to its stated value to 1e-9.

Two deliberate wrong values (an integral changed by 0.1, a bound M lowered below the true maximum) were tried once and
were reported by the tool.

## 4. Not done, and why

- **Steps that are algebra only** ("simplify", "collect real and imaginary parts", "differentiate twice"): a picture
  would be decoration. They are left to the algebra animations.
- **Proof steps with general objects** ("let ε be given", "conclude"): shown with one example where an honest example
  exists (the caption starts "An example"), otherwise left without a picture.
- **Regions** (image of a rectangle under z², of a half-plane under a linear map, branches of the square root on
  sectors): the curve tracer does not fill regions, and the existing region scenes do not take these shapes.
- **Sets** (open, closed, connected, for specific sets): the `sets` scene is one fixed ring.

## 5. Sources consulted, in one list

Read: Mayer 2023 chapter (PDF); Tversky, Morrison & Bétrancourt 2002 (abstract and section 1); Needham 1997 (contents,
pp. 67–70, 196–198, 386–389, scanned copy); Orloff, MIT 18.04 notes on LibreTexts (§4.2, §4.7, §8.2); 3Blue1Brown
lesson pages for "Euler's formula with introductory group theory", "e^(iπ) in 3.14 minutes, using dynamics", "Taylor
series", "Visualizing the zeta function".

Contents or abstract only: Höffler & Leutner 2007; Brown & Churchill 8th ed. (contents); Stein & Shakarchi (publisher
contents); Wegert's arXiv abstract 1007.2295.

Could not be opened: Wegert, *Visual Complex Functions* (Springer login, MAA review down, AMS Notices refused);
ScienceDirect page of Höffler & Leutner; the body of Tversky et al. beyond section 1; 3Blue1Brown "Winding numbers and
domain coloring" (title only). Sweller & Cooper 1985, Chandler & Sweller 1992 and Renkl were read only through
Wikipedia. No 3Blue1Brown lesson on contour integration or Cauchy's theorem was found.
