# Complex Analysis Study Guide: Night-before sheet (Test 2)

MAT 412, Test 2 (Chapters 4 to 6): the four lines, the chooser, the answer key, what to state, the 16 tricks, the proof formats and the traps.

**Notation:** ζ is a limit (ζₙ in the ratio test is the n-th term), α the centre of a power series, ρ (or R) its radius, z₀ a singular point, c and r the centre and radius of a loop, log_α the branch of log with α < θ ≤ α + 2π.

## The whole test in four lines, and a plan

Chapters 4 to 6 add up small complex steps and ask where the walk ends. A series is a walk of terms. A contour integral is a walk of steps f(z) Δz. Singular points (points where the function is not analytic) decide how far a power series reaches and what a loop integral equals.

### The four lines

1. **A limit is a target the terms get trapped near.** Past some N, every term stays inside the ε-disk. Check one address at a time: real parts, then imaginary parts.
2. **A series is a walk.** The partial sums are where you stand. A power series walks home only inside a disk. For the quotients on this test the disk reaches exactly to the nearest singular point.
3. **e^z trades the addresses.** It reads the Cartesian address of z and writes a polar one: x becomes the stretch e^x, y becomes the turn. Log trades back and brings the staircase of angles with it.
4. **An integral is a walk too.** Around a loop it comes home (0) unless a singular point is inside. The model one, 1/(z − z₀), leaves 2πi, and Cauchy's formula scales that by f(z₀).

### What kind of problem is it?

- **Cauchy's Theorem:** Read γ. Closed, and no singular point on or inside it: write "f is analytic in a simply connected domain containing γ, so ∮_γ f(z) dz = 0 by the Cauchy-Goursat theorem."
- **Fundamental Theorem of Calculus:** Open path, analytic integrand: find F with F′ = f, then F(end) − F(start).
- **Cauchy's Integral Formula:** Factor the denominator. Name z₀, n, f; check z₀ is inside; (2πi/n!) f⁽ⁿ⁾(z₀).
- **Complex Sequences:** Write three terms, split into real and imaginary parts, take two real limits.
- **Complex Series:** Terms → 0? If not, diverges. Geometric? Otherwise the ratio test.
- **Power Series:** Ratio test with |z − α| left in; solve L < 1. Cross-check with the nearest singular point.
- **Exponential & Logarithm:** e^(x+iy) = e^x(cos y + i sin y). Log z = ln|z| + i Arg z: quadrant first.
- **Complex Mappings:** e^z: x range becomes a modulus range, y range an angle range. Log: the reverse.
- **Proofs:** Recognise the type, then write its format: Step 1, Step 2, Step 3.

### The integral chooser

1. **Is the path closed?** Plug both ends of the t-interval into γ. Equal means closed.
2. **Closed.** Factor the denominator; find the singular points of the integrand and the loop's centre and radius. No singular point inside: 0 (Cauchy-Goursat). One, z₀, inside under a power (z − z₀)ⁿ⁺¹: (2πi/n!) f⁽ⁿ⁾(z₀) (Cauchy's formula). Two inside: partial fractions, or one small circle around each, and add. Integrand not analytic at all, such as z̄: parameterize.
3. **Open.** Integrand analytic with an antiderivative you can see: F(end) − F(start), ignore the shape of the path. Otherwise parameterize: ∫_C f(z) dz = ∫[a to b] f(z(t)) z′(t) dt.
4. **"Show that |∫| ≤ a number".** ML: bound, length, multiply.

### A night-before plan for Test 2 (about two hours)

1. Read the four lines above out loud. (5 min)
2. Read the 16 tricks: cue, then move. Cover the move and say it from the cue. (15 min)
3. Do the professor's 23 review problems in his order. For each: say the category, say the first move, then check it against the answer key below. Anything not instant, redo on paper. (60 min)
4. Write the six proof formats marked "memorize" from memory: ML bound, Liouville, radius comparison, parameterization formula, ε-N for a given sequence, ε-N for the parts (both directions of Theorem 4.1.4). Compare with Part D. (20 min)
5. Say the "State these" block out loud, then reread the traps. (10 min)
6. Morning of the test: the four lines, the quadrant table for Arg, and the integral chooser. (10 min)

## Answer key, statements, cues, formats and traps

### The 23 review problems: first move, then answer

- **Cauchy's Theorem 1.** Entire integrand, closed loop: 0.
- **FTC 1.** F = (1/2) e^(z²), ends 0 and 2 + 4i: (1/2) (e^(−12+16i) − 1).
- **CIF 1.** z₀ = 1 inside, f = z − iz², counterclockwise: 2πi(1 − i) = 2π + 2πi. **CIF 2.** n = 2, f′′ = 4e^(2z), |πi| = π < 2π so inside: 4πi. **CIF 3.** π > 1, outside: 0.
- **Sequences.** 1: limit 1. 2: e^(πin) = (−1)ⁿ, diverges. 3: limit 1.
- **Series.** 1: terms → 2i ≠ 0, diverges. 2: ratio 1/(3n) → 0 < 1 (ratios from n ≥ 1), converges absolutely.
- **Power series.** 1: ρ = ∞. 2: ρ = 3. 3: 1/(z − i) = −Σ(n=0 to ∞) (z + i)ⁿ/(2i)ⁿ⁺¹, ρ = 2 = |i − (−i)|; derivative −Σ(n=1 to ∞) (n(z + i)ⁿ⁻¹)/(2i)ⁿ⁺¹.
- **Exp and Log.** 1: e²/2 − (e²√3/2) i. 2: ln 2 + (5π/6) i. 3: 2i e^(iπ/4) = −√2 + √2 i.
- **Mappings.** 1: quarter annulus 1 ≤ |w| ≤ 2, 0 ≤ Arg w ≤ π/2. 2: strip −π/2 < Im w < π/2.
- **Proofs.** 1: M = 2, L = 2π. 2: |f| ≤ 3, f(0) ≠ f(1). 3: w = z², or ratio L = |z|²/R. 4: ρ ≤ |2 + i| = √5 < 3. 5: ∫[a to b] z′(t) dt = z(b) − z(a).

### State these (definitions and theorems, in the sheet’s wording)

- **Limit (Definition 4.1.1).** lim(n→∞) zₙ = ζ means: for any ε > 0 there is a positive integer N_ε such that |zₙ − ζ| < ε whenever n > N_ε.
- **Series.** Σ zₙ converges to S if the partial sums Sₙ → S. Absolutely convergent: Σ |zₙ| converges. If Σ zₙ converges, then zₙ → 0.
- **Geometric series.** If |z| < 1, Σ(n=0 to ∞) zⁿ = 1/(1 − z); if |z| ≥ 1 it diverges.
- **Ratio test.** If lim |ζₙ₊₁/ζₙ| = L, the series Σ ζₙ is absolutely convergent if L < 1 and divergent if L > 1.
- **Power series.** Σ cₙ(z − α)ⁿ converges at the single point α, or in the disk |z − α| < ρ with none, some or all of its circle, or in the entire plane. Inside the disk f is infinitely differentiable and cₖ = f⁽ᵏ⁾(α)/k!.
- **Exponential.** e^z = Σ(n=0 to ∞) zⁿ/n!; entire; e^(z₁ + z₂) = e^(z₁)e^(z₂); e^(iθ) = cos θ + i sin θ.
- **Logarithm.** log z = w iff z = e^w, so log z = ln|z| + i(Arg z + 2kπ). Log z = ln|z| + i Arg z.
- **Parameterization formula.** ∫_C f(z) dz = ∫[a to b] f(z(t)) z′(t) dt for f continuous on C.
- **ML inequality.** If |f(z)| ≤ M on C and C has length L, then |∫_C f(z) dz| ≤ ML.
- **Cauchy-Goursat theorem.** If f is analytic throughout a simply connected domain D, then ∮_C f(z) dz = 0 for every simple closed contour C in D.
- **Corollary 6.3.15.** For z₀ inside a positively oriented simple closed contour C and an integer n: ∮_C dz/(z − z₀)ⁿ = 2πi if n = 1, and 0 if n ≠ 1.
- **Fundamental theorem of contour integration.** f analytic in a simply connected domain D, F′ = f in D, C in D from z₁ to z₂: ∫_C f(z) dz = F(z₂) − F(z₁).
- **Cauchy's integral formulas.** f analytic in a simply connected domain D, C a simple closed positively oriented contour in D, z₀ interior to C: f⁽ⁿ⁾(z₀) = n!/(2πi) ∮_C f(z)/(z − z₀)ⁿ⁺¹ dz for n ≥ 0.
- **Liouville's theorem.** If f is entire and bounded for all z in the complex plane, then f is constant.

### Facts the recipes need

- **Exact values.** π/6: cos = √3/2, sin = 1/2. π/4: both √2/2. π/3: cos = 1/2, sin = √3/2. cos(−θ) = cos θ, sin(−θ) = −sin θ.
- **Exponential values.** e^(iπ) = −1, e^(iπ/2) = i, e^(2πik) = 1, |e^z| = e^x.
- **Parameterizations.** Segment: z(t) = z₀ + t(z₁ − z₀), 0 ≤ t ≤ 1. Circle: z(t) = c + re^(it), 0 ≤ t ≤ 2π. Graph: z(t) = t + ig(t).
- **Lengths for ML.** Circle 2πr, arc rθ (θ in radians), segment |z₁ − z₀|.
- **Geometric sums.** Σ(n=0 to ∞) arⁿ = a/(1 − r) and Σ(n=1 to ∞) arⁿ = ar/(1 − r), for |r| < 1.
- **Cancelling in a ratio.** n!/((n + 1)!) = 1/(n + 1) and 3ⁿ/(3ⁿ⁺¹) = 1/3.

### The 16 tricks: cue, then move

- **1. Split into Re and Im.** A limit, a sum or a dt-integral of something written u + iv. **Move:** Do the real part and the imaginary part separately, then glue them back with i.
- **2. Take the modulus first.** A question about size, convergence or a bound: zⁿ → ?, a ratio test, |e^z|. **Move:** Put bars on it. |zw| = |z||w| and |zⁿ| = |z|ⁿ turn the complex question into a real one.
- **3. Match modulus and angle.** An equation with e^… on one side: e^z = w, or "find all values of log w". **Move:** Write both sides in polar form. Set modulus equal to modulus, and angle equal to angle plus 2kπ.
- **4. Peel with exp(a + b) = exp(a) exp(b).** A sum in an exponent: e^(x+iy), exp(Log z + iπ/4), exp((n+1)z). **Move:** Split the exponent into a product of exponentials, then use e^(Log z) = z and Euler on the pieces.
- **5. Leg ≤ hypotenuse.** You know |w| is small and need Re w or Im w small. **Move:** |Re w| ≤ |w| and |Im w| ≤ |w|.
- **6. Triangle inequality to bound.** You need "|sum| ≤ something" on a circle or segment, or you need to join two small pieces (ε/2 + ε/2). **Move:** |a + b| ≤ |a| + |b| for a top; |a + b| ≥ ||a| − |b|| for a bottom.
- **7. Rename the messy part.** The pattern you know has z where the problem has z + 1, z², z − α or 2z. **Move:** Let w be the messy part, solve the clean problem in w, then translate back.
- **8. Geometric series in disguise.** A power series is wanted for 1/(z − a) (or anything of the shape 1/(1 − u)). **Move:** Force the shape 1/(1 − u) with u = (z − α)/(a − α), then write Σ uⁿ, valid for |u| < 1.
- **9. Ratio test gives the radius.** "Find the radius of convergence" or "does the series converge" with factorials or n-th powers. **Move:** Compute L = lim |next/this| with |z − α| left in; solve L < 1.
- **10. Compare the distance with the radius.** "Is this point inside?": the disk of a power series ("converges here, diverges there"), or a singular point and a circular loop. **Move:** Compute the distance from the centre and compare it with the radius. Series of a quotient: ρ is the distance from the centre to the nearest zero of the denominator. Loop: z₀ is inside |z − c| = r exactly when |z₀ − c| < r.
- **11. Parameterize: dz = z′(t) dt.** A contour integral with no shortcut: z̄, |z|, Re z, or a proof about a general contour. **Move:** Write z(t), differentiate, replace z by z(t) and dz by z′(t) dt, integrate in t.
- **12. Antiderivative beats path.** The integrand is analytic and you can see its antiderivative (e^z, polynomials, ze^(z²)). **Move:** Find F with F′ = f; the answer is F(end) − F(start). Ignore the shape of the path.
- **13. Loop value: 0, or 2πi f⁽ⁿ⁾(z₀)/n!** A closed contour (∮, or γ(a) = γ(b)). **Move:** Use line 2 of the integral chooser: none inside, one inside, two inside.
- **14. Bound, then multiply (ML).** "Show that |∫_C …| ≤ a number." **Move:** Bound |f| on the path by M, find the length L, multiply.
- **15. Reversible steps (monotone exp and ln).** An "if and only if" with e^… and an inequality, such as |e^(−z)| < 1 iff Re z > 0. **Move:** Apply e^t or ln t to both sides and say "strictly increasing", which makes the step run both ways.
- **16. Read γ(t): centre, radius, direction, closed?** The contour is given as a formula: γ(t) = 1 − e^(2πit), 2πe^(2πit), t + it². **Move:** Plug in both ends of the t-interval (equal means closed). Match c + re^(i(angle)): centre c, radius r. Angle increasing with t: counterclockwise.

### Nine recipes the tricks do not already give

- **Limit of a sequence.** Write three terms. Split into xₙ + iyₙ. Take the two real limits. Both exist: lim zₙ = u + iv. One fails: diverges.
- **Does the series converge?** Terms → 0? No: diverges (Theorem 4.1.17). Geometric with ratio |r| < 1: sum a/(1 − r) (a the first term). Otherwise ratio test: L < 1 converges absolutely, L > 1 diverges.
- **Power series of 1/(z − a) about α.** z − a = (z − α) − (a − α). Factor out −(a − α) to get 1/(1 − u), u = (z − α)/(a − α). Expand Σ uⁿ. Radius |a − α|. Derivative: term by term.
- **Write e^z as x + iy.** e^(x+iy) = e^x cos y + i e^x sin y. Radians. Watch the signs of cos and sin.
- **Image under w = e^z.** |w| = e^x, arg w = y. The x-range becomes a modulus range, the y-range an angle range. Sketch the piece of annulus.
- **Compute Log z (the tan method).** |z| first. Quadrant, then reference angle from tan, then Arg in (−π, π]. Log z = ln|z| + i Arg z: one value.
- **All values of log z.** log z = ln|z| + i(Arg z + 2kπ), k any integer.
- **Image under w = Log z.** w = ln r + iθ: the modulus range becomes a u-range (u = ln r), the Arg range a v-range inside (−π, π].
- **Integrate f(t) = u + iv.** Split f(t) = u(t) + iv(t) and integrate each part; or use an antiderivative in t, treating i as a constant.

### Arg by quadrant

- Find θ_ref from tan θ_ref = |y|/|x|: 1/√3 → π/6, 1 → π/4, √3 → π/3.
- Quadrant I: θ_ref. Quadrant II: π − θ_ref. Quadrant III: −(π − θ_ref). Quadrant IV: −θ_ref.
- Axes: positive real 0, positive imaginary π/2, negative real π (not −π), negative imaginary −π/2.

### Proof formats: the six to memorize

These are the six the professor's review uses.

- **ML bound.** Step 1: bound the integrand, |f(z)| ≤ M on C. Step 2: length L. Step 3: |∫_C f dz| ≤ ML.
- **Liouville contradiction.** Step 1: |f(z)| ≤ M for every z. Step 2: f(a) ≠ f(b), so not constant. Step 3: if f were entire, Liouville's theorem would make it constant. Step 4: contradiction, so f is not entire.
- **Radius comparison.** State: converges for |z − α| < ρ, diverges for |z − α| > ρ. **Pf3 type** (Σ cₙ z²ⁿ): rename w = z², so it converges iff |z|² < R; or the ratio test on the new series: L = lim|cₙ₊₁/cₙ||z|² = |z|²/R, and L < 1 iff |z| < √R. **Pf4 type**: f is not analytic at a, so ρ ≤ |a − α| < |the point − α|; the point is outside the disk, so the series diverges there.
- **Parameterization-formula proof.** ∫_C f dz = ∫[a to b] f(z(t)) z′(t) dt. Recognise the integrand as d/dt G(t). Integrate: G(b) − G(a). Substitute z(a) = z₀, z(b) = z₁.
- **ε-N limit of a given sequence.** Let ε > 0. Simplify |zₙ − ζ| to a real expression in n. Choose N that makes it < ε. Chain for n > N. Conclude by Definition 4.1.1.
- **ε-N for real and imaginary parts (Theorem 4.1.4).** Whole ⇒ part: same N, |yₙ − v| = |Im(zₙ − ζ)| ≤ |zₙ − ζ| < ε. Parts ⇒ whole: ε/2 each, N = max{N₁, N₂}, triangle inequality.

### Proof formats: also possible

- **If and only if.** Shared computation once; (⇐) then (⇒), each labelled; say "strictly increasing" where a step reverses.
- **Into, one-to-one, onto.** Three labelled claims: into, one-to-one (f(z₁) = f(z₂) ⇒ z₁ = z₂), onto (build z for any w).
- **Induction with a rule.** Base case; assume k; peel one factor and use e^ae^b = e^(a+b); conclude.
- **Cauchy-Goursat / deformation argument.** Read the contour, locate the singular points, then the Cauchy-Goursat sentence or a small circle.
- **Straight from the definition.** Write the definition in full, plug in, simplify, conclude.

### Traps that cost points

- γ(t) = 1 − e^(2πit) is **counterclockwise** (centre 1, radius 1). Clockwise is a minus sign in the exponent.
- 2πe^(2πit) has radius 2π; e^(2πit) has radius 1. Compare |z₀ − centre| with the radius before using Cauchy's formula; outside means 0.
- Power 3 underneath means n = 2: (2πi/2!) f′′(z₀). Divide by n!.
- "Closed, so 0" is not a reason. Write the Cauchy-Goursat sentence from the category list.
- Log has one value even if the problem says "find all values". log has + 2kπi.
- Arg lives in (−π, π]: quadrant first, then the reference angle. Arg(−1) = π.
- Solving e^z = w: x = ln|w|, not |w|; keep + 2kπ; match modulus and angle, not real and imaginary parts.
- |e^(iy)| = 1 only when y is real. |e^z| = e^(Re z).
- Terms tending to 0 prove nothing. Terms **not** tending to 0 prove divergence.
- Ratio test: next over this; L is not the radius. Solve L < 1. For Σ cₙ z²ⁿ the ratio carries |z|².
- Convergence at z₁ gives only ρ ≥ |z₁ − α|; divergence at z₂ gives only ρ ≤ |z₂ − α|. Distances from the centre, never directions.
- For 1/(z − a) about α the radius is |a − α|. In a proof write: f is not analytic at a, so ρ ≤ |a − α|.
- Analytic integrand on an open path (even a parabola t + it²): F(end) − F(start); do not parameterize. Not analytic (z̄, |z|, Re z): you must parameterize, and do not drop z′(t).

### On paper

- Write "singular point" or "f is not analytic at z₀" (the professor's notes also say "discontinuity").
- Cite theorems by name: "by the Cauchy-Goursat theorem", "by Cauchy's integral formula", "by the ML inequality", "by Liouville's theorem". His two handouts number them differently.
- Short labelled steps: "Step 1: … Step 2: … Step 3: …", each with the fact it uses, and a last line that restates what was shown.
