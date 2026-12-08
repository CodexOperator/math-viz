# Complex Analysis Study Guide: Test 2 and the Final

MAT 412, Howell and Mathews. Test 2 (Chapters 4 to 6) and the Final (Chapters 1 to 6): the map, the tricks, the procedures, the proof formats, and every review problem worked.

Cite theorems by name. Numbers here are the Topics-sheet numbers; the Definitions sheet numbers Chapter 6 differently.

Part A is the night-before sheet; print it separately. Practice problems marked "in outline" have every step written out in the problem bank of the study site.

**Notation:** ζ is a limit (ζₙ in the ratio test is the n-th term), α the centre of a power series, ρ (or R) its radius, z₀ a singular point, c and r the centre and radius of a loop, log_α the branch of log with α < θ ≤ α + 2π.

# Part A. Night-before sheet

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

# Part B. Test 2, place by place

## Sequences and series (Howell 4.1, 4.3)

**Limit of a sequence (Definition 4.1.1):** lim(n→∞) zₙ = ζ means: for every ε > 0 there is an N_ε such that |zₙ − ζ| < ε whenever n > N_ε. Past N_ε, every term is trapped in the ε-disk around ζ.

**Part by part (Theorem 4.1.4; book: Theorem 4.1):** With zₙ = xₙ + iyₙ and ζ = u + iv: zₙ → ζ if and only if xₙ → u and yₙ → v.

### Procedure: Limit of a sequence

**When:** "Write out the first few terms of zₙ and find its limit or state that it diverges."

1. Write out terms: plug in n = 1, 2, 3 and simplify each to x + iy. **Why:** The question asks for them, and they show you the pattern (settling, hopping, growing).
2. Put zₙ in the form xₙ + iyₙ. For e^(iθₙ) use Euler: cos θₙ + i sin θₙ. **Why:** The limit theorem is stated for real and imaginary parts.
3. Take the two real limits u = lim xₙ and v = lim yₙ. Use 1/n → 0, rⁿ → 0 for |r| < 1, and "divide by the highest power of n". **Why:** These are real limits from calculus.
4. If both exist, the limit is u + iv. If either fails to exist, the sequence diverges. **Why:** zₙ → ζ iff xₙ → u and yₙ → v (Theorem 4.1.4).
5. To show divergence, name two sets of terms that stay apart (odd n and even n), or show |zₙ| is unbounded. **Why:** A limit would have to be within ε of both sets at once; and a convergent sequence is bounded (Theorem 4.1.8).

**Result:** A limit ζ = u + iv with the two real limits shown, or "diverges" with the reason.

- **Trap:** e^(πin) and e^(πi/n) look alike. The first is (−1)ⁿ and hops forever; the second has angle π/n → 0 and tends to e⁰ = 1.
- **Trap:** |zₙ| converging is not enough. (−1)ⁿ has |zₙ| = 1 for all n and diverges.
- **Trap:** Shortcut for powers: zⁿ → 0 when |z| < 1, because |zⁿ| = |z|ⁿ → 0.

**Worked example:** Professor review: Complex Sequences #1: limit of 1 + 2^(−n) + i/n (in Part E).

- A convergent sequence is bounded (Theorem 4.1.8; book: Theorem 4.2). So an unbounded sequence diverges.

**Lecture example:** lim(n→∞) (√n + i(n + 1))/n = lim √n/n + i lim (n + 1)/n = 0 + i · 1 = i.

### Series

**Series (Definitions 4.1.11 to 4.1.14; book: 4.4 to 4.7):** Σ(n=1 to ∞) zₙ = S means the partial sums Sₙ = z₁ + … + zₙ converge to S. A series is absolutely convergent if Σ |zₙ| converges; absolute convergence implies convergence.

- **Divergence test** (Theorem 4.1.17; book: Theorem 4.5): if Σ zₙ converges then zₙ → 0. Use it backwards: terms that do not tend to 0 mean the series diverges. Terms that do tend to 0 prove nothing.
- **Geometric series** (Theorem 4.3.1; book: Theorem 4.12): Σ(n=0 to ∞) zⁿ = 1/(1 − z) when |z| < 1; it diverges when |z| ≥ 1.
- **Ratio test** (Theorem 4.3.7; book: Theorem 4.13): L = lim |ζₙ₊₁/ζₙ|. L < 1: converges absolutely. L > 1: diverges. L = 1: no verdict.
- **Part by part** (Theorem 4.1.16; book: Theorem 4.4): Σ zₙ = U + iV if and only if Σ xₙ = U and Σ yₙ = V.
- **Linearity** (Theorem 4.1.21; book: Theorem 4.6): constants pull out and convergent series add term by term.

### Procedure: Does the series converge?

**When:** "Determine whether the series Σ ζₙ converges or diverges."

1. Check the terms first: find lim ζₙ (divide top and bottom by the highest power of n). If the limit is not 0, or does not exist, stop: the series diverges. **Why:** A convergent series has terms tending to 0 (Theorem 4.1.17), so terms that do not tend to 0 force divergence.
2. Is it geometric, Σ c rⁿ with a fixed ratio r? Then it converges exactly when |r| < 1, to c/(1 − r) (sum from n = 0). **Why:** Geometric series (Theorem 4.3.1) and linearity (Theorem 4.1.21).
3. Otherwise use the ratio test, which is the tool for factorials and n-th powers. Write |ζₙ₊₁/ζₙ|, cancel (n!/((n+1)!) = 1/(n+1), aⁿ/aⁿ⁺¹ = 1/a, bars remove i), and take the limit L. **Why:** d'Alembert's ratio test (Theorem 4.3.7), with |zw| = |z||w|.
4. Conclude: L < 1 converges absolutely; L > 1 diverges; L = 1 no verdict from this test. **Why:** The statement of the ratio test. Absolute convergence implies convergence.

**Result:** "Diverges by the divergence test", "converges (geometric, |r| < 1)", or "converges absolutely by the ratio test, L = … < 1".

- **Trap:** Terms → 0 does not prove convergence. It only lets you go on to the next test.
- **Trap:** A single zero term (such as the n = 0 term) does not matter. Convergence is about the tail.
- **Trap:** In the ratio, the next term goes on top.

**Worked example:** Professor review: Complex Series #1: Σ 2in/(n − 2 + i), divergence test (in Part E).

**Note:** Why the geometric sum is 1/(1 − z): with Sₙ = 1 + z + … + zⁿ⁻¹, Sₙ − zSₙ = 1 − zⁿ, so Sₙ = (1 − zⁿ)/(1 − z) → 1/(1 − z) because zⁿ → 0. The full proof is worked in Part E.

## Power series: the disk and the nearest singular point (Howell 4.4)

**Where a power series converges (Theorem 4.4.1; book: Theorem 4.15):** Σ(n=0 to ∞) cₙ (z − α)ⁿ converges at the single point α, or in a disk |z − α| < ρ (plus none, some or all of the circle |z − α| = ρ), or everywhere. ρ is the radius of convergence.

- Inside the disk it converges. Outside it diverges. On the circle there is no verdict.
- Only the distance |z − α| matters, never the direction.
- Radius by the ratio test (Theorem 4.4.3; book: Theorem 4.16): L = |z − α| · lim|cₙ₊₁/cₙ|, and ρ = lim|cₙ/cₙ₊₁|. L = 0 for every z means ρ = ∞.
- Inside the disk you may differentiate term by term, and the radius does not change (Theorem 4.4.7; book: Theorem 4.17): f′(z) = Σ(n=1 to ∞) n cₙ (z − α)ⁿ⁻¹.
- The coefficients are the derivatives: cₖ = f⁽ᵏ⁾(α)/k!. So f⁽ᵏ⁾(α) = k! cₖ, and a function has only one power series about a given centre.
- Radius and singular points. Professor's note: the radius of convergence cannot be larger than the distance from the centre α to the nearest point where f is not analytic (his word: discontinuity); it turns out to be equal. So for 1/(z − a) about α the radius is |a − α|. In a proof write: "f is not analytic at a, so ρ ≤ |a − α|".
- Beyond this test: the other half, ρ at least that distance, is Taylor's theorem (book: Theorem 7.4), and across a branch cut a series can reach farther: Log z about −1 + i has radius √2 although the cut is at distance 1.
- Convergence at a point z₁ gives only ρ ≥ |z₁ − α|. Divergence at z₂ gives only ρ ≤ |z₂ − α|.

### Procedure: Radius of convergence

**When:** "Find the radius of convergence of Σ cₙ (z − α)ⁿ."

1. Name the centre α and the coefficient cₙ. Write the whole term ζₙ = cₙ (z − α)ⁿ. **Why:** The disk is centred at α.
2. Form |ζₙ₊₁/ζₙ| = |cₙ₊₁/cₙ| |z − α| and simplify. Leave |z − α| in. **Why:** Ratio test, with the modulus splitting the product.
3. Take n → ∞ to get L (it contains |z − α|). **Why:** |z − α| does not depend on n, so it comes out of the limit.
4. Solve L < 1 for |z − α|. If L = |z − α|/ρ, the radius is ρ. If L = 0 for every z, ρ = ∞. If L = ∞ for every z ≠ α, ρ = 0. **Why:** The series converges where L < 1 and diverges where L > 1 (Theorems 4.4.1 and 4.4.3).
5. State it: "converges for |z − α| < ρ, diverges for |z − α| > ρ". **Why:** The ratio test gives no verdict on the circle itself.

**Result:** ρ = lim |cₙ/cₙ₊₁|, with the disk |z − α| < ρ.

- **Trap:** Giving lim |cₙ₊₁/cₙ| as the radius. The radius is its reciprocal.
- **Trap:** L = 0 means the series converges everywhere: ρ = ∞.
- **Trap:** Cross-check with the nearest singular point when you know the function: Σ (z−1)ⁿ/(3ⁿ) = 3/(4 − z), not analytic at 4, distance 3 from the centre 1.

**Worked example:** Professor review: Power Series #2: radius of Σ (z − 1)ⁿ/3ⁿ (in Part E).

### Procedure: Power series of 1/(z − a) about α

**When:** "Write the power series for 1/(z − a) centred at α", often followed by "find the radius" and "differentiate to get the series for −1/(z − a)²".

1. Make the centre appear: z − a = (z − α) − (a − α). **Why:** A series about α is in powers of (z − α).
2. Factor out −(a − α): 1/(z − a) = (−1)/(a − α) · 1/(1 − u) with u = (z − α)/(a − α). **Why:** This forces the shape 1/(1 − u).
3. Expand: 1/(1 − u) = Σ(n=0 to ∞) uⁿ, so 1/(z − a) = −Σ(n=0 to ∞) (z − α)ⁿ/(a − α)ⁿ⁺¹. **Why:** Geometric series, valid for |u| < 1 (Theorem 4.3.1); the constant comes out by linearity.
4. Radius by the ratio test: L = |z − α|/|a − α|, so ρ = |a − α|. **Why:** Ratio test (Theorem 4.3.7).
5. Cross-check: f is analytic except at z = a, at distance |a − α| from the centre. The two answers agree. **Why:** For a quotient the disk of convergence reaches exactly to the nearest zero of the denominator: it cannot be larger (a power series is analytic inside its disk) and it is not smaller (Taylor's theorem).
6. Differentiate both sides term by term: −1/(z − a)² = −Σ(n=1 to ∞) (n (z − α)ⁿ⁻¹)/(a − α)ⁿ⁺¹, same radius. **Why:** Inside its disk a power series may be differentiated term by term (Theorem 4.4.7).

**Result:** 1/(z − a) = −Σ(n=0 to ∞) (z − α)ⁿ/(a − α)ⁿ⁺¹ for |z − α| < |a − α|.

- **Trap:** The derivative series starts at n = 1.
- **Trap:** Check with z = α: the series gives −1/(a − α), and so does 1/(α − a).

**Worked example:** Professor review: Power Series #3: series of 1/(z − i) about −i, its radius and derivative (in Part E).

**Lecture example:** f(z) = Σ n zⁿ: the ratio is (n + 1)/n|z| → |z|, so ρ = 1. The coefficient of z³ is 3 = f⁽³⁾(0)/3!, so f⁽³⁾(0) = 3 · 3! = 18.

**Worked in Part E:** HW 4.4 #6: converges at 4 − i, diverges at 2 + 3i?.

**Note:** e^z = Σ zⁿ/n! has ρ = ∞: e^z is entire, with no singular points.

## The exponential in polar form (Howell 5.1)

**Key formula:** e^(x+iy) = e^x(cos y + i sin y) = e^x e^(iy).

- e^x is a positive real number, so it is the **modulus** of e^z.
- e^(iy) has length 1 and points at angle y, so y is an **argument** of e^z.
- So |e^z| = e^(Re z) and arg(e^z) = Im z + 2kπ.

**To write e^z as u + iv (5.1 #4c):** Plug into the formula: e^(−4+5i) = e⁻⁴ cos 5 + i e⁻⁴ sin 5, which is about 0.00520 − 0.01756i. The angle 5 is in radians.

### Procedure: Write e^z as x + iy

**When:** "Evaluate e^(a + ib) (or an exp expression), writing your final answer in Cartesian form x + iy."

1. Peel the exponent: e^(a + ib) = e^a e^(ib). If a Log sits in the exponent, peel it off too and cancel: e^(Log w) = w. **Why:** exp(z₁ + z₂) = exp(z₁) exp(z₂) (Theorem 5.1.2(2)); exp undoes Log.
2. Euler on the imaginary piece: e^(ib) = cos b + i sin b. For a negative angle, cos(−b) = cos b and sin(−b) = −sin b. **Why:** Euler's formula (Theorem 5.1.2(3)); b is real, in radians.
3. Multiply out and collect: e^a cos b + i e^a sin b. **Why:** Ordinary complex multiplication, i² = −1.

**Result:** e^(a+ib) = e^a cos b + i e^a sin b.

- **Trap:** Forgetting the factor e^a.
- **Trap:** The sign of sin(−π/4).
- **Trap:** The angle is in radians.

**Worked example:** Professor review: Complex Exponential & Logarithm #1: e^(2 − iπ/3) in Cartesian form (in Part E).

### More about e^z (Test 2 topics)

- Definition 5.1.1: e^z = Σ(n=0 to ∞) zⁿ/n!. It is entire and d/dz e^z = e^z (Theorem 5.1.2(1); book: Theorem 5.1).
- e^(z₁ + z₂) = e^(z₁)e^(z₂) (Theorem 5.1.2(2)). Euler: e^(iθ) = cos θ + i sin θ for real θ (Theorem 5.1.2(3)).
- Period 2πi: e^(z + 2nπi) = e^z. And e^z = 1 exactly when z = 2nπi.
- e^z is never 0, and it takes every other value infinitely often: re^(iθ) = exp(ln r + iθ).
- The fundamental period strip −π < y ≤ π maps one-to-one and onto the nonzero complex numbers.
- Mapping: vertical lines x = a go to circles |w| = e^a; horizontal lines y = b go to rays at angle b.

### Procedure: Image under w = e^z

**When:** "Determine and sketch the image of the rectangle a ≤ x ≤ b, c ≤ y ≤ d (or a line) under w = e^z."

1. Write w = e^(x+iy) = e^x e^(iy) and read off |w| = e^x and arg w = y. **Why:** Cartesian in, polar out.
2. Turn the x-range into a modulus range: a ≤ x ≤ b gives e^a ≤ |w| ≤ e^b. **Why:** e^t is strictly increasing, so it keeps the inequalities.
3. Turn the y-range into an angle range: c ≤ y ≤ d gives c ≤ arg w ≤ d. **Why:** y is an argument of w. This needs d − c ≤ 2π (if d − c = 2π the two horizontal edges land on the same ray); a taller rectangle wraps over itself.
4. Sketch the piece of annulus: two arcs (images of the vertical sides) and two ray segments (images of the horizontal sides). Label the corners. **Why:** Vertical lines go to circles, horizontal lines go to rays.

**Result:** The annular sector {w: e^a ≤ |w| ≤ e^b, c ≤ arg w ≤ d}.

- **Trap:** Drawing a rectangle in the w-plane. The image is curved.
- **Trap:** 0 is never in the image: e^z ≠ 0.

**Worked example:** Professor review: Complex Mappings #1: image of a rectangle under e^z (in Part E).

## Solving e^z = w: match modulus and angle, not real and imaginary parts (Howell 5.1)

Two nonzero complex numbers are equal exactly when their moduli are equal and their angles agree up to a multiple of 2π. Think of it as matching coordinates (r, θ) the way (a, b) = (c, d) means a = c and b = d. It is not a dot product.

### Procedure: Solve e^z = w

**When:** An equation e^z = w (or e^(something) = w) and you are asked for all z.

1. Write the left side as e^x e^(iy). **Why:** The exponential splits a sum, and e^(iy) has modulus 1.
2. Write the right side in polar form |w| e^(i Arg w). Keep the i in the exponent. **Why:** Both sides must be in the same address before you compare them.
3. Match moduli: e^x = |w|, so x = ln|w|. **Why:** Equal numbers have equal moduli; ln undoes e^x for real x.
4. Match angles: y = Arg w + 2kπ, k any integer. **Why:** Angles of equal numbers agree only up to whole turns.

**Result:** z = ln|w| + i(Arg w + 2kπ), which is exactly log w.

- **Trap:** x = |w| instead of ln|w|.
- **Trap:** Omitting + 2kπ.
- **Trap:** A quadrant III angle because tan y = 1 there too.
- **Trap:** Shifted exponent: for e^(z+1) = i solve for w = z + 1 first, then subtract.
- **Trap:** e^z = 0 has no solution.

**Worked example:** HW 5.1 #5b: solve e^z = 2 + 2i (in Part E).

**Example (5.1 #5b):** e^z = 2 + 2i. |2 + 2i| = 2√2 and Arg = π/4, so z = (3/2) ln 2 + i(π/4 + 2kπ).

**Shifted exponent (5.2 #3d):** For e^(z+1) = i, set w = z + 1, solve e^w = i to get w = i(π/2 + 2kπ), then subtract: z = −1 + i(π/2 + 2kπ).

**Note:** In your own words: "align the input representation and the output representation". e^z becomes e^x · e^(iy), w becomes |w| · e^(i Arg w), then match the pieces. The correction: it matches modulus with modulus and angle with angle (up to 2π), not real and imaginary parts, and it is component matching, not a dot product.

## Why |e^(iy)| = 1 (Howell 5.1)

- The reason is Euler's formula, not "it is 1 times e^(iy)": |e^(iy)| = |cos y + i sin y| = √(cos² y + sin² y) = 1.
- This only works when y is **real**. If the exponent hides a real part, such as e^(i(2+3i)) = e^(−3+2i), the modulus is not 1.
- Modulus is multiplicative: |zw| = |z||w|. That is what lets you split |e^x e^(iy)| = e^x · 1.

## Log versus log (Howell 5.2)

- **Log z** (capital L) is the principal value: Log z = ln|z| + i Arg z, with Arg z in (−π, π]. It has exactly one value, even if the problem says "find all values."
- **log z** (lowercase) is multivalued: ln|z| + i(Arg z + 2kπ).
- To find Arg, locate the quadrant first, then use the reference angle.

**Example (5.2 #1b):** √3 − i is in quadrant IV with tan θ = −1/√3, so Arg = −π/6 and Log(√3 − i) = ln 2 − iπ/6.

### Procedure: Compute Log z (the tan method)

**When:** "Evaluate Log(x + iy)" (capital L: exactly one value, even if the problem says "find all values").

1. Modulus: |z| = √(x² + y²). **Why:** The real part of Log z is ln|z|.
2. Reference angle from tan = opposite/adjacent: θ_ref = arctan(|y|/|x|). Using absolute values keeps θ_ref between 0 and π/2. **Why:** Reference angles to memorize: tan θ = 1/√3 gives π/6, tan θ = 1 gives π/4, and tan θ = √3 gives π/3.
3. Quadrant correction, using the table, so that Arg lands in (−π, π]. **Why:** Arg z is the angle of z in (−π, π]; a calculator arctan only covers quadrants I and IV.
4. Write Log z = ln|z| + i Arg z. **Why:** Definition 5.2.2.

**Result:** Log z = ln|z| + i Arg z, one value.

**Where z is / Arg z:**

- Quadrant I (x > 0, y > 0): Arg z = θ_ref
- Quadrant II (x < 0, y > 0): Arg z = π − θ_ref
- Quadrant III (x < 0, y < 0): Arg z = −(π − θ_ref)
- Quadrant IV (x > 0, y < 0): Arg z = −θ_ref
- On an axis: Arg z = positive real 0, positive imaginary π/2, negative real π, negative imaginary −π/2
- **Trap:** Why not just arctan(y/x)? A calculator's arctan only returns angles in (−π/2, π/2), which covers quadrants I and IV. When x < 0 the answer is off by π, so correct it with the table.
- **Trap:** Log 0 is undefined.
- **Trap:** Only the modulus goes inside ln: ln 2, never ln(−√3 + i).

**Worked example:** Professor review: Complex Exponential & Logarithm #2: Log(−√3 + i) (in Part E).

**Example:** Log(−1 + i√3). |z| = √(1 + 3) = 2. tan θ_ref = √3/1, so θ_ref = π/3. The point is in quadrant II, so Arg = π − π/3 = 2π/3. Therefore Log(−1 + i√3) = ln 2 + i 2π/3.

### Procedure: All values of log z

**When:** "Find all values of log z" (lowercase), or "solve e^w = z".

1. Compute Log z = ln|z| + i Arg z with the tan method. **Why:** One value first.
2. Add every multiple of 2πi: log z = ln|z| + i(Arg z + 2kπ), k any integer. **Why:** log z = w iff e^w = z (Definition 5.2.1), and e^w has period 2πi.

**Result:** A column of values 2π apart: ln|z| + i(Arg z + 2kπ).

- **Trap:** Lowercase log needs + 2kπ. Capital Log must not have it.

**Worked example:** Lecture example: log(1 + i) and Log(i) (in Part E).

### Properties of log and Log

The multivalued log follows the familiar rules, read as sets of values (book: Theorem 5.3):

- log(z₁z₂) = log z₁ + log z₂
- log(z₁/z₂) = log z₁ − log z₂
- log(1/z) = −log z

The principal Log follows them only when the angles do not wrap past ±π:

- Counterexample (Example 5.5): z₁ = −√3 + i and z₂ = −1 + i√3. Log(z₁z₂) = Log(−4i) = ln 4 − iπ/2, but Log z₁ + Log z₂ = ln 4 + i 3π/2, because 5π/6 + 2π/3 = 3π/2 is past π.

Other facts:

- exp(Log z) = z for every z ≠ 0, but Log(exp z) = z only when −π < Im z ≤ π (Equations 5.15 and 5.16). In general log(e^z) = z + 2kπi.
- d/dz Log z = 1/z everywhere except the branch cut, the part of the real axis with x ≤ 0. Log is discontinuous on that cut because Arg jumps from π to values near −π.
- Other branches: log_α z = ln r + iθ with α < θ ≤ α + 2π. Its branch cut is the ray at angle α, and its derivative is also 1/z off the cut.
- Log extends the real ln: for x > 0, Log(x) = ln x.

### Mapping with Log

### Procedure: Image under w = Log z

**When:** "Determine and sketch the image of a region (half-plane, sector, annulus, ray) under w = Log z."

1. Describe the region in polar coordinates: which r = |z| and which θ = Arg z occur? Use θ in (−π, π]. **Why:** Log reads the polar address.
2. Write w = u + iv = ln r + iθ, so u = ln r and v = θ. **Why:** Definition 5.2.2.
3. Translate the ranges: r₁ < r < r₂ becomes ln r₁ < u < ln r₂ (r > 0 with no other limit gives every real u); the θ-range becomes the v-range unchanged. **Why:** ln is strictly increasing and maps (0, ∞) onto (−∞, ∞).
4. Sketch the rectangle or strip in the w-plane. Use dashed edges for strict inequalities. **Why:** Rays go to horizontal lines, circles go to vertical segments.

**Result:** A rectangle or strip {u + iv: ln r₁ < u < ln r₂, θ₁ < v < θ₂}.

- **Trap:** Describing the region in x and y and getting stuck. Switch to r and θ.
- **Trap:** Forgetting that u runs over all reals when r runs over (0, ∞).

**Worked example:** Professor review: Complex Mappings #2: image of the right half-plane under Log (in Part E).

## Integrating complex-valued functions of t (Howell 6.1)

For f(t) = u(t) + iv(t), integrate the real and imaginary parts separately: ∫[a to b] f(t) dt = ∫[a to b] u(t) dt + i ∫[a to b] v(t) dt (Definition 6.1.1; Equations 6.1 and 6.2).

**Power rule shortcut:** The usual antiderivative rules still work with complex constants, because i is just a constant. If F′(t) = f(t), then ∫[a to b] f(t) dt = F(b) − F(a). For example, ∫ (t + c)ⁿ dt = (t + c)ⁿ⁺¹/(n + 1) (for n ≠ −1) even when c is complex.

**Example (6.1 #1b):** ∫₀¹ (t + 2i)³ dt. Expand and split: (t + 2i)³ = t³ + 6it² − 12t − 8i, so u = t³ − 12t and v = 6t² − 8. Integrate each part: ∫₀¹ u dt = 1/4 − 6 = −23/4 and ∫₀¹ v dt = 2 − 8 = −6, so the answer is −23/4 − 6i. Check with the power rule: [(t + 2i)⁴/4] from 0 to 1. (1 + 2i)⁴ = (−3 + 4i)² = −7 − 24i and (2i)⁴ = 16, so (−7 − 24i − 16)/4 = −23/4 − 6i.

### Procedure: Integrate f(t) = u + iv

**When:** ∫[a to b] f(t) dt where t is real and f(t) is complex, such as ∫₀¹ (t + 2i)³ dt or ∫[0 to π] e^(it) dt.

1. Route 1, split: expand (using i² = −1, i³ = −i) or use Euler, and collect f(t) = u(t) + iv(t). **Why:** The integral is defined part by part.
2. Integrate u and v as real integrals and glue: ∫[a to b] u dt + i ∫[a to b] v dt. **Why:** Definition 6.1.1.
3. Route 2, antiderivative: find F with F′(t) = f(t), treating i as a constant, and compute F(b) − F(a). **Why:** The usual antiderivative rules work with complex constants (Equations 6.1.8 and 6.1.9).
4. Do both and compare. **Why:** Working a problem both ways is a quick self-check on a test.

**Result:** A complex number U + iV.

- **Trap:** To raise a + bi to the 4th power, square it twice.
- **Trap:** ∫ e^(ct) dt = e^(ct)/c for a complex constant c ≠ 0, and 1/i = −i.

**Worked example:** HW 6.1 #1b: ∫₀¹ (t + 2i)³ dt (in Part E).

## Contour integrals (Howell 6.2)

Every contour integral in 6.2 uses the same four steps. They are the parameterization formula (Theorem 6.2.11; book: Theorem 6.1) read from left to right.

### Procedure: Contour integral by parameterization

**When:** A contour integral where no shortcut applies (z̄, |z|, Re z), or the problem says "parameterize", or a proof about a general contour.

1. Parameterize the curve as z(t) for a ≤ t ≤ b. The segment from z₀ to z₁ is z(t) = z₀ + t(z₁ − z₀) for 0 ≤ t ≤ 1. The circle of radius r centered at a, counterclockwise, is z(t) = a + re^(it) for 0 ≤ t ≤ 2π. An arc: the same formula with t running over the angles seen from the centre. **Why:** For clockwise, use e^(−it) or reverse the limits, which flips the sign.
2. Differentiate to get z′(t). **Why:** i is a constant: d/dt e^(it) = ie^(it).
3. Substitute: ∫_C f(z) dz = ∫[a to b] f(z(t)) z′(t) dt. Think of it as replacing dz with z′(t) dt. **Why:** The parameterization formula (Theorem 6.2.11).
4. Integrate in t, treating i as a constant. **Why:** It is now an integral of a complex-valued function of t (Section 6.1).

**Result:** A complex number. On a circle, simplify first: z̄ = re^(−it) and |z| = r when the centre is 0.

- **Trap:** Dropping z′(t).
- **Trap:** Contrast: ∮ z dz = 0 over a circle because z is analytic, but z̄ is not, so its loop integral need not be 0. In general ∮[|z| = r] z̄ dz = 2πi r².
- **Trap:** When f has an antiderivative, the path does not matter: only the endpoints do. Use that as a check.

**Worked example:** HW 6.2 #7b: ∮ z̄ dz on the circle |z| = 4 (in Part E).

**Example (6.2 #7b):** ∫ z̄ dz over the circle |z| = 4, counterclockwise. z(t) = 4e^(it), z′(t) = 4ie^(it), and z̄ = 4e^(−it). The integrand becomes 4e^(−it) · 4ie^(it) = 16i, so the integral is ∫[0 to 2π] 16i dt = 32πi. Contrast with ∫ z dz = 0 over the same circle: z is analytic, but z̄ is not, so its loop integral need not be 0. In general ∫ z̄ dz over a circle of radius r is 2πi · r².

**Example (6.2 #13):** ∫ e^z dz on the segment from 1 to 1 + iπ. z(t) = 1 + iπt, z′(t) = iπ, so the integral is e ∫₀¹ iπ e^(iπt) dt = e[e^(iπt)]₀¹ = e(−1 − 1) = −2e. Shortcut check: e^z has antiderivative e^z, so the answer is e^(1+iπ) − e¹ = −e − e = −2e. When f has an antiderivative, the path does not matter: only the endpoints do.

### Reading a contour that is given as a formula

### Procedure: Read a given γ(t)

**When:** The contour is handed to you as a formula: γ(t) = 1 − e^(2πit), 0 ≤ t ≤ 1; γ(t) = t + it², 0 ≤ t ≤ 2.

1. Endpoints: compute γ(a) and γ(b). Equal means closed. **Why:** C is closed if z(b) = z(a) (the sheet's definition of a closed curve, Section 6.2). Closed unlocks the loop theorems; open needs the endpoints.
2. Shape: match c + re^(i(angle)). Then c is the centre and r > 0 the radius. Absorb a minus sign into the angle: −e^(iφ) = e^(i(φ + π)). **Why:** |γ(t) − c| = r for all t is the circle of radius r about c.
3. Direction: is the angle increasing with t (counterclockwise, positive) or decreasing (clockwise, negative)? How many times around: total change of angle divided by 2π. **Why:** The loop theorems are stated for positive orientation.
4. For a loop, list the integrand's singular points and test each: inside a circle exactly when |z₀ − c| < r. For a polygon (a triangle, a square) there is no formula: sketch it and mark each point. **Why:** Distance from the centre.

**Result:** A sentence such as: "γ is the circle |z − 1| = 1, once counterclockwise, starting and ending at 0."

- **Trap:** 1 − e^(2πit) is **counterclockwise**: −e^(2πit) = e^(i(2πt + π)), and the angle 2πt + π increases. The minus sign moves the starting point to the other side of the circle; it does not reverse the direction.
- **Trap:** Clockwise looks like e^(−it): a minus sign in the exponent.
- **Trap:** 2πe^(2πit) has radius 2π; e^(2πit) has radius 1. The same integrand can give different answers.

**Worked example:** Professor review: Cauchy’s Integral Formula #1: ∮ (z − iz²)/(z − 1) dz, z₀ = 1 inside (in Part E).

### Definitions for 6.2

- Simple: does not cross itself. Closed: z(b) = z(a). Smooth: z′(t) continuous and nonzero (no corners). Contour: finitely many smooth curves joined end to end.
- Length: L = ∫[a to b] |z′(t)| dt. Circle of radius r: 2πr. Segment: |z₁ − z₀|.
- The contour integral is the limit of the Riemann sums Σ f(cₖ) Δzₖ (Definition 6.2.7): each small step Δzₖ is turned and stretched by f, then added.
- ∫[−C] f dz = −∫_C f dz; ∫[C₁ + C₂] = ∫[C₁] + ∫[C₂]; the value does not depend on the parameterization, only on the curve and its direction.

## The ML bound (Howell 6.2)

**ML inequality (Theorem 6.2.19; book: Theorem 6.3):** If |f(z)| ≤ M for every z on C and C has length L, then |∫_C f(z) dz| ≤ ML. A walk cannot end farther away than the total length of its steps.

### Procedure: ML estimate

**When:** "Show that |∫_C f(z) dz| ≤ a number."

1. Bound the integrand: find M with |f(z)| ≤ M for every z on C. Use what C tells you about |z|. **Why:** Triangle inequality for a sum on top; reverse triangle inequality (or distances) for a denominator.
2. Find the length L of C: 2πr for a circle, |z₁ − z₀| for a segment. **Why:** L = ∫[a to b] |z′(t)| dt.
3. Apply the ML estimate: |∫_C f(z) dz| ≤ ML. **Why:** The ML inequality (Theorem 6.2.19).

**Result:** The bound ML. It is an upper bound, not the value of the integral.

- **Trap:** Bounding at one point of the path instead of at every point.
- **Trap:** Using the area instead of the length.
- **Trap:** For a fraction: make the top big and the bottom small. |1/g(z)| ≤ 1/m needs |g(z)| ≥ m on C.

**Worked example:** Professor review: Proofs #1: ML bound, |∮ (z + 1) dz| ≤ 4π (in Part E).

- A sum on top: triangle inequality, |a + b| ≤ |a| + |b|. On |z| = r use |zᵏ| = rᵏ.
- A denominator: you need it bounded **below**. Reverse triangle inequality |a + b| ≥ ||a| − |b||, or factor it and read each factor |z − a| as a distance.
- ML gives a ceiling, not the value. |∮[|z|=2] (z² + 1) dz| ≤ 20π and the integral is 0.
- Behind it: |∫[a to b] f(t) dt| ≤ ∫[a to b] |f(t)| dt (Theorem 6.2.18; book: Theorem 6.2).

**Worked in Part E:** Lecture example: ML bound for ∫ dz/(z² + 1) on a segment.

## Loops and singular points: Cauchy-Goursat, antiderivatives, Cauchy’s formula (Howell 6.3 to 6.5)

**Cauchy-Goursat theorem (6.3.6 on the Topics sheet; Theorem 6.3 in the 6.3 block of the Definitions sheet; book: Theorem 6.5):** If f is analytic throughout a simply connected domain D, then ∮_C f(z) dz = 0 for every simple closed contour C in D. In practice: no singular point on or inside the loop means the integral is 0.

- Simply connected means no holes: the inside of every loop in D is in D.
- Positive orientation is counterclockwise (interior on the left). A clockwise loop gives the negative.
- **Deformation of contour** (6.3.12 on the Topics sheet; Theorem 6.4 on the Definitions sheet; book: Theorem 6.6): you may slide a loop across any region where f is analytic without changing the integral. Only the singular points it encloses matter.
- **The model integrals** (Corollary 6.3.15; book: Corollary 6.1): for a positively oriented loop around z₀, ∮ dz/(z − z₀) = 2πi and ∮ dz/(z − z₀)ⁿ = 0 for n ≠ 1.
- Why Cauchy-Goursat is true: Green's theorem (Theorem 6.3.4; book: Theorem 6.4) turns the loop integral into two area integrals, and the Cauchy-Riemann equations make both integrands 0.
- It does not apply to integrands that are not analytic: ∮[|z|=4] z̄ dz = 32πi.

### Procedure: Closed-loop integral: the decision

**When:** ∮_γ f(z) dz over a closed contour, or "use Cauchy's Theorem", or "use Cauchy's Integral Formula (or Cauchy's Theorem)".

1. Read the contour: closed? centre c, radius r, direction. A polygon: sketch it. **Why:** The loop theorems need a simple closed contour and are stated for positive orientation.
2. List the singular points of the integrand (where it is not analytic): zeros of the denominator, so **factor the denominator**; the cut of any Log; everywhere for z̄, |z|, Re z. **Why:** The theorems apply where the integrand is analytic.
3. Test each singular point: inside the loop exactly when |z₀ − c| < r. **Why:** Distance from the centre.
4. No singular point on or inside: the integral is 0. Write: "f is analytic in the disk |z − c| < r′ with r′ slightly larger than r, a simply connected domain containing γ, so ∮_γ f(z) dz = 0 by the Cauchy-Goursat theorem." (For an entire f the domain is the whole plane.) **Why:** Cauchy-Goursat (Theorem 6.3.6).
5. One singular point z₀ inside, integrand f(z)/(z − z₀)ⁿ⁺¹ with f analytic on and inside: the integral is (2πi/n!) f⁽ⁿ⁾(z₀). A factor of the denominator whose zero is **outside** the loop belongs to f. **Why:** Cauchy's integral formulas (Theorems 6.5.1 and 6.5.7).
6. Two singular points inside: split the fraction with partial fractions and do one Cauchy formula per piece, or put one small circle around each point (deformation of contour) and add the two answers. **Why:** Linearity of the integral; deformation of contour. (The professor's topic sheet: "factoring denominators to isolate interior singularities", Examples 6.5.3 to 6.5.5.)
7. Integrand not analytic anywhere (z̄, |z|, Re z): parameterize. **Why:** The parameterization formula always works.

**Result:** 0, or (2πi/n!) f⁽ⁿ⁾(z₀), or a parameterized computation. Multiply by −1 if the loop is clockwise.

- **Trap:** Using Cauchy's formula when the singular point is outside the loop.
- **Trap:** Writing "= 0 because the curve is closed". Closed is not enough: the integrand must be analytic inside.
- **Trap:** ∮ dz/(z − z₀)ⁿ = 0 for n ≠ 1 even though z₀ is inside. Only the first power leaves 2πi.

**Worked example:** Professor review: Cauchy’s Theorem #1: ∮ z e^(2z−1) dz on γ(t) = 1 − e^(2πit) (in Part E).

### Antiderivatives (6.4)

**Fundamental theorem of contour integration (6.4.5 on the Topics sheet; Theorem 6.2 in the 6.4 block of the Definitions sheet; book: Theorem 6.9):** If f is analytic in a simply connected domain D and F′ = f in D, then ∫_C f(z) dz = F(z₂) − F(z₁) for every contour in D from z₁ to z₂.

- Path independence (Remark 6.4.4): the integral depends only on the endpoints, so an awkward path can be swapped for an easy one.
- An analytic function on a simply connected domain always has an antiderivative: F(z) = ∫[z₀ to z] f(ξ) dξ (6.4.1 on the Topics sheet; Theorem 6.1 in the 6.4 block of the Definitions sheet; book: Theorem 6.8).
- For 1/z the antiderivative Log z works only on a path that stays off the cut. Around a full loop the answer is 2πi.
- Lecture: d/dz √z = 1/(2√z) for the principal branch, so ∫[4 to 8+6i] dz/(2√z) = √(8 + 6i) − √4 = (3 + i) − 2 = 1 + i along a path that stays off the cut x ≤ 0.

### Procedure: Open-path integral with an antiderivative

**When:** ∫_γ f(z) dz along an open path, with f analytic (entire is the usual case), or "use the Fundamental Theorem of Calculus".

1. Check that f is analytic in a simply connected domain containing the path. Entire functions always pass. **Why:** The hypothesis of Theorem 6.4.5.
2. Find an antiderivative F with F′(z) = f(z). Use the calculus rules; for a product like z e^(z²) substitute u = z². **Why:** The derivative rules are the same as in real calculus, so the antiderivative rules are too.
3. Get the endpoints from the path: z₁ = γ(a), z₂ = γ(b). **Why:** Only the endpoints matter.
4. Evaluate F(z₂) − F(z₁) and simplify. **Why:** Fundamental theorem of contour integration (Theorem 6.4.5).

**Result:** ∫_γ f(z) dz = F(γ(b)) − F(γ(a)).

- **Trap:** Parameterizing anyway and drowning in algebra. The parabola t + it² is a decoy.
- **Trap:** Checking F: differentiate it. d/dz (1/2) e^(z²) = 1/2 · 2z e^(z²) = z e^(z²).
- **Trap:** For 1/z use Log only on a path that stays off the negative real axis.
- **Trap:** The same care for √z (principal branch): d/dz √z = 1/(2√z) off the cut x ≤ 0. Lecture: ∫[4 to 8+6i] dz/(2√z) = √(8 + 6i) − √4 = (3 + i) − 2 = 1 + i along a path that stays off the cut.

**Worked example:** Professor review: Fundamental Theorem of Calculus #1: ∫ z e^(z²) dz along t + it² (in Part E).

### Cauchy’s integral formula (6.5)

**Cauchy’s integral formulas (6.5.1 and 6.5.7 on the Topics sheet; Theorems 6.1 and 6.2 in the 6.5 block of the Definitions sheet; book: Theorems 6.10 and 6.12):** Let f be analytic in a simply connected domain containing the positively oriented simple closed contour C, with z₀ inside C. Then ∮_C f(z)/(z − z₀) dz = 2πi f(z₀) and ∮_C f(z)/(z − z₀)ⁿ⁺¹ dz = (2πi/n!) f⁽ⁿ⁾(z₀).

### Procedure: Apply Cauchy’s integral formula

**When:** ∮_γ (something analytic)/(z − z₀)ᵏ dz over a closed contour, or "use Cauchy's Integral Formula".

1. Read the contour: centre, radius, direction. **Why:** The formula needs a simple closed positively oriented contour.
2. Factor the denominator. Name z₀ (the zero of the denominator that is inside the loop), the power k = n + 1 underneath, and f (everything else, including any factor whose zero is outside the loop). Two zeros inside: partial fractions, or one small circle around each, and add. **Why:** The formula's shape is f(z)/(z − z₀)ⁿ⁺¹ with f analytic on and inside the loop.
3. Check: z₀ is inside the loop (|z₀ − c| < r), and f is analytic on and inside it. **Why:** The hypotheses of Theorems 6.5.1 and 6.5.7. If z₀ is outside, the answer is 0 by Cauchy-Goursat.
4. Differentiate f n times and plug in z₀. **Why:** n = 0 means no derivative: just f(z₀).
5. Answer: ∮_γ f(z)/(z − z₀)ⁿ⁺¹ dz = (2πi/n!) f⁽ⁿ⁾(z₀). **Why:** Cauchy's integral formula solved for the integral.

**Result:** 2πi f(z₀) for power 1; 2πi f′(z₀) for power 2; πi f′′(z₀) for power 3.

- **Trap:** Power 3 underneath means n = 2, not n = 3.
- **Trap:** Forgetting to divide by n!.
- **Trap:** Chain rule slips: (d²/(dz²)) e^(2z) = 4e^(2z).
- **Trap:** e^(2πi) = 1: simplify the value of f⁽ⁿ⁾(z₀).
- **Trap:** 1/(z² + 1) on a loop around i only: f(z) = 1/(z + i), not 1. The factor with its zero outside goes into f.

**Worked example:** Professor review: Cauchy’s Integral Formula #2: ∮ e^(2z)/(z − πi)³ dz on radius 2π (inside, n = 2) (in Part E).

- Corollary 6.5.10 (book: Corollary 6.2): an analytic function has derivatives of every order, and they are analytic.
- Factorable denominators (the Topics sheet: Examples 6.5.3 to 6.5.5). Factor first. A factor whose zero is outside the loop goes into f: ∮[|z − i| = 1] dz/(z² + 1) = 2πi · 1/(2i) = π with f(z) = 1/(z + i). Two zeros inside: partial fractions, or one small circle around each: ∮[|z| = 2] e^z/(z² + 1) dz = 2πi sin 1.
- A loop that is not a circle (lecture: a triangle): sketch it. If the integrand is entire the answer is 0 whatever the shape.
- Lecture examples: ∮[|z|=2] e^z/(z − 1) dz = 2πi e; the same integrand on |z + 1| = 1 gives 0; ∮[|z|=3] (z² − 2z)/(z − i) dz = 2πi(−1 − 2i); ∮[|z|=3] (e^(z² − 1))/(z − 2)³ dz = 18e³πi.

## Liouville, Morera and the fundamental theorem of algebra (Howell 6.6)

**Liouville’s Theorem (6.6.8 on the Topics sheet; Theorem 6.3 in the 6.6 block of the Definitions sheet; book: Theorem 6.18):** If f is entire and bounded on the whole plane, then f is constant. Used backwards: a function that is bounded and not constant is not entire.

### Procedure: Liouville: bounded and not constant, so not entire

**When:** "Show that f is not analytic (not entire) using Liouville's Theorem."

1. Show f is bounded on all of ℂ: find M with |f(z)| ≤ M for every z. **Why:** Triangle inequality, and a fraction with a positive numerator and a denominator at least 1 is at most its numerator.
2. Show f is not constant: evaluate at two points and get two different values. **Why:** A constant function takes one value.
3. Suppose f were entire. Bounded and entire means constant. **Why:** Liouville's theorem (Theorem 6.6.8).
4. That contradicts step 2. So f is not entire: it fails to be analytic somewhere in the plane. **Why:** Proof by contradiction.

**Result:** "f is bounded and not constant, so by Liouville's theorem it is not entire."

- **Trap:** Bounding on the real axis only. The bound must hold for every complex z.
- **Trap:** Skipping "not constant". A constant function is bounded and entire.

**Worked example:** Professor review: Proofs #2: Liouville, 1/(x² + y² + 1) + 2i is not analytic (in Part E).

- Why it is true: Cauchy's formula for f′ on a circle of radius R plus ML gives |f′(z₀)| ≤ M/R. R can be as large as you like, so f′(z₀) = 0 for every z₀.
- sin z and cos z are entire and not constant, so they are not bounded: |sin(iy)| = sinh|y|.
- Morera's theorem (6.6.1 on the Topics sheet; Theorem 6.1 in the 6.6 block of the Definitions sheet; book: Theorem 6.13): if f is continuous in a simply connected D and ∮_C f(z) dz = 0 for every closed contour in D, then f is analytic in D. It is the converse of Cauchy-Goursat.
- Maximum modulus principle (Theorem 6.2 in the 6.6 block of the Definitions sheet; not numbered on the Topics sheet; book: Theorem 6.15): if f is analytic and not constant in a domain D, then |f| has no maximum at any point of D. So on a closed disk the maximum is on the boundary circle: on |z| ≤ 2 the maximum of |z² + 1| is 5, at z = ±2.
- Fundamental theorem of algebra (Theorem 6.6.10 and Corollary 6.6.11; book: Theorem 6.19, Corollary 6.4): a polynomial of degree n ≥ 1 has a zero, so it factors as A(z − z₁)⋯(z − zₙ). Proof idea: with no zero, 1/P would be entire and bounded, so constant by Liouville's theorem. The proof is worked in Part E.

# Part C. The 16 tricks

## The 16 tricks: when you see this, do that

Cue, move, reason.

### Trick 1: Split into Re and Im

**When you see:** A limit, a sum or a dt-integral of something written u + iv.

**Do:** Do the real part and the imaginary part separately, then glue them back with i.

**Why it works:** A complex limit exists exactly when both real limits exist (Theorems 4.1.4 and 4.1.16), and ∫ (u + iv) dt is defined part by part (Definition 6.1.1).

**Cleanest example:** zₙ = 1 + 2⁻ⁿ + i/n: the real part 1 + 2⁻ⁿ → 1, the imaginary part 1/n → 0, so zₙ → 1.

**Used in:** Review Complex Sequences #1; Review Complex Sequences #2; Review Complex Sequences #3; Review Complex Series #1; Review Proofs #5; HW 6.1 #1b; Lecture example; Lecture proof: Cauchy-Goursat; Like HW6: 4.1 #1c; Like HW8: 6.1 #1a; Practice: a series by real and imaginary parts (Theorem 4.1.16); Practice: converges, or converges absolutely?; and 1 more in Part E.

- **Trap:** It is the wrong tool for e^z = w: there you match modulus and angle.
- **Trap:** Im z is the real number y, not iy. Put the i back only when you glue.

### Trick 2: Take the modulus first

**When you see:** A question about size, convergence or a bound: zⁿ → ?, a ratio test, |e^z|.

**Do:** Put bars on it. |zw| = |z||w| and |zⁿ| = |z|ⁿ turn the complex question into a real one.

**Why it works:** The modulus is multiplicative, and zₙ → 0 exactly when the real sequence |zₙ| → 0 (the definition of the limit with ζ = 0 reads |zₙ| < ε). Size questions never need the angle.

**Cleanest example:** Does zⁿ → 0 when |z| < 1? |zⁿ| = |z|ⁿ → 0 because |z| is a real number below 1. So zⁿ → 0.

**Used in:** Review Complex Sequences #2; Review Complex Series #1; Review Complex Series #2; Review Power Series #1; Review Complex Mappings #1; Review Proofs #4; HW 4.1 #3; HW 4.2 #4; HW 4.3 #1b; HW 4.3 #2; HW 4.4 #6; HW 5.1 #10; and 13 more in Part E.

- **Trap:** |z + w| = |z| + |w| is false. Bars split products, not sums.
- **Trap:** |zₙ| → 1 does not make zₙ converge: (−1)ⁿ has modulus 1 and diverges. Only |zₙ| → 0 settles the limit.
- **Trap:** |e^(iy)| = 1 needs y real. If the exponent hides a real part, such as e^(i(2+3i)) = e^(−3+2i), the modulus is not 1.

### Trick 3: Match modulus and angle

**When you see:** An equation with e^… on one side: e^z = w, or "find all values of log w".

**Do:** Write both sides in polar form. Set modulus equal to modulus, and angle equal to angle plus 2kπ.

**Why it works:** Two nonzero complex numbers are equal exactly when their moduli are equal and their angles agree up to a multiple of 2π. It is matching coordinates (r, θ), the way (a, b) = (c, d) means a = c and b = d. It is not a dot product.

**Cleanest example:** e^z = 2 + 2i: left side e^x e^(iy), right side 2√2 e^(iπ/4). So e^x = 2√2 and y = π/4 + 2kπ: z = (3/2) ln 2 + i(π/4 + 2kπ).

**Used in:** Review Complex Exponential & Logarithm #2; Review Complex Mappings #2; HW 5.1 #5b; HW 5.2 #1b; HW 5.2 #3d; HW 5.2 #12a; Study guide example: the tan method; Howell Example 5.5; Lecture example; Like HW7: 5.1 #5c; Like HW8: 5.1 #5a; Like HW8: 5.2 #1c; and 5 more in Part E.

- **Trap:** Matching real and imaginary parts instead of modulus and angle.
- **Trap:** Writing x = |w| instead of x = ln|w|.
- **Trap:** Dropping the i in the exponent of |w|e^(i Arg w).
- **Trap:** Forgetting + 2kπ, or picking the wrong quadrant because tan y is the same in two of them (tan y = 1 in quadrants I and III).

### Trick 4: Peel with exp(a + b) = exp(a) exp(b)

**When you see:** A sum in an exponent: e^(x+iy), exp(Log z + iπ/4), exp((n+1)z).

**Do:** Split the exponent into a product of exponentials, then use e^(Log z) = z and Euler on the pieces.

**Why it works:** exp(z₁ + z₂) = exp(z₁) exp(z₂) is Theorem 5.1.2(2). Euler's formula (Theorem 5.1.2(3)) turns the piece e^(iy) into cos y + i sin y, and e^(Log z) = z because Log z is one of the solutions w of e^w = z.

**Cleanest example:** e^(2 − iπ/3) = e² e^(−iπ/3) = e²(cos π/3 − i sin π/3) = e²/2 − i e²√3/2.

**Used in:** Review Complex Exponential & Logarithm #1; Review Complex Exponential & Logarithm #3; Review Complex Mappings #1; HW 5.1 #4b; HW 5.1 #4c; HW 5.1 #10; HW 5.1 #14a; Practice; Like HW7: 5.1 #4e; Like HW7: 5.1 #14b; Like HW8: 5.2 #3a.

- **Trap:** Forgetting the factor e^x and writing only cos y + i sin y.
- **Trap:** The sign of sin for a negative angle: e^(−iπ/4) = cos π/4 − i sin π/4.
- **Trap:** The angle is in radians: e^(−4+5i) uses cos 5 and sin 5 with 5 radians.
- **Trap:** Log(e^z) = z is only true for −π < Im z ≤ π. The safe direction is e^(Log z) = z.

### Trick 5: Leg ≤ hypotenuse

**When you see:** You know |w| is small and need Re w or Im w small.

**Do:** |Re w| ≤ |w| and |Im w| ≤ |w|.

**Why it works:** For w = a + ib, |b| = √(b²) ≤ √(a² + b²) = |w|. In the picture, a and b are the legs of a right triangle and |w| is its hypotenuse.

**Cleanest example:** If zₙ → ζ then yₙ → v: |yₙ − v| = |Im(zₙ − ζ)| ≤ |zₙ − ζ| < ε for n > N_ε. One N, no ε/2.

**Used in:** HW 4.1 #13; Lecture proof: the ML inequality.

- **Trap:** This is not the triangle inequality. The triangle inequality goes the other way: from the parts to the whole.
- **Trap:** Splitting ε into ε/2 + ε/2 here. That belongs to the other direction (parts ⇒ whole).
- **Trap:** Swapping hypothesis and conclusion: here you are **given** |zₙ − ζ| < ε and **want** |yₙ − v| < ε.

### Trick 6: Triangle inequality to bound

**When you see:** You need "|sum| ≤ something" on a circle or segment, or you need to join two small pieces (ε/2 + ε/2).

**Do:** |a + b| ≤ |a| + |b| for a top; |a + b| ≥ ||a| − |b|| for a bottom.

**Why it works:** Theorem 1.3.8. On a circle |z| = r each term's modulus is known exactly (|zᵏ| = rᵏ), so the right side becomes a number. Under a fraction bar you need the denominator to be at least something, which is the reverse form.

**Cleanest example:** On |z| = 1: |z + 1| ≤ |z| + 1 = 2. So M = 2.

**Used in:** Review Proofs #1; Review Proofs #2; HW 4.1 #13; Lecture example; Practice: the other half of Theorem 4.1.4; Lecture proof: Cauchy’s integral formula; Practice; Practice: proof of Theorem 4.1.8 (convergent implies bounded); Practice: the fundamental theorem of algebra from Liouville’s theorem; Practice: the maximum modulus principle.

- **Trap:** Using |a + b| ≤ |a| + |b| on a denominator. A bigger bottom makes the fraction smaller, so that bound goes the wrong way.
- **Trap:** Confusing it with leg ≤ hypotenuse, which goes from the whole to a part.

### Trick 7: Rename the messy part

**When you see:** The pattern you know has z where the problem has z + 1, z², z − α or 2z.

**Do:** Let w be the messy part, solve the clean problem in w, then translate back.

**Why it works:** A statement that is true for every complex number is true for the number w. Renaming changes nothing: it only lets you see the pattern. The translation back is one line of algebra.

**Cleanest example:** e^(z+1) = i: let w = z + 1. e^w = i gives w = i(π/2 + 2kπ), so z = −1 + i(π/2 + 2kπ).

**Used in:** Review Fundamental Theorem of Calculus #1; Review Cauchy’s Integral Formula #2; Review Power Series #3; Review Proofs #3; HW 4.3 #2; HW 5.2 #3d; Lecture example; Like HW7: 4.4 #12; Practice: negative powers (Corollary 4.3.2); Practice: factor, and move the outside factor into f.

- **Trap:** Forgetting to translate back: the answer must be in z, not w.
- **Trap:** Translating the condition wrongly: |z²| < R means |z| < √R, not |z| < R².

### Trick 8: Geometric series in disguise

**When you see:** A power series is wanted for 1/(z − a) (or anything of the shape 1/(1 − u)).

**Do:** Force the shape 1/(1 − u) with u = (z − α)/(a − α), then write Σ uⁿ, valid for |u| < 1.

**Why it works:** Σ(n=0 to ∞) uⁿ = 1/(1 − u) for |u| < 1 (Theorem 4.3.1). Write z − a = (z − α) − (a − α) and factor out −(a − α): 1/(z − a) = (−1)/(a − α) · 1/(1 − u). The condition |u| < 1 is |z − α| < |a − α|: the disk reaching to the singular point a.

**Cleanest example:** 1/(z − i) about −i: z − i = (z + i) − 2i, so 1/(z − i) = (−1)/(2i) · 1/(1 − (z+i)/(2i)) = −Σ(n=0 to ∞) (z + i)ⁿ/(2i)ⁿ⁺¹ for |z + i| < 2.

**Used in:** Review Power Series #2; Review Power Series #3; Review Proofs #4; Lecture proof; Like HW7: 4.4 #12; Practice: a series by real and imaginary parts (Theorem 4.1.16); Practice: negative powers (Corollary 4.3.2); Practice: read derivatives off a series (Theorem 4.4.7).

- **Trap:** Factoring out the wrong constant. Check by setting z = α: both sides must give 1/(α − a).
- **Trap:** Losing the minus sign: 1/(z − a) = −1/(a − z).
- **Trap:** A power series about α must be in powers of (z − α), not powers of z.

### Trick 9: Ratio test gives the radius

**When you see:** "Find the radius of convergence" or "does the series converge" with factorials or n-th powers.

**Do:** Compute L = lim |next/this| with |z − α| left in; solve L < 1.

**Why it works:** d'Alembert's ratio test (Theorem 4.3.7): L < 1 converges absolutely, L > 1 diverges. For a power series L = |z − α| · lim|cₙ₊₁/cₙ|, so L < 1 is a disk |z − α| < ρ (Theorems 4.4.1 and 4.4.3).

**Cleanest example:** Σ (z − 2i)ⁿ/n!: |(z − 2i)ⁿ⁺¹/((n+1)!) · n!/(z − 2i)ⁿ| = |z − 2i|/(n + 1) → 0 < 1 for every z. So ρ = ∞.

**Used in:** Review Complex Series #2; Review Power Series #1; Review Power Series #2; Review Power Series #3; Review Proofs #3; HW 4.4 #3a; HW 4.4 #3b; Lecture example; Like HW6: 4.3 #5c; Like HW7: 4.4 #3d; Like HW7: 4.4 #3g; Like HW7: 4.4 #3j; and 1 more in Part E.

- **Trap:** Flipping the ratio. It is next over this: ζₙ₊₁/ζₙ.
- **Trap:** Reporting L as the radius. The radius is where L = 1: ρ = 1/lim|cₙ₊₁/cₙ|.
- **Trap:** L = 1 gives no verdict: on the circle |z − α| = ρ the test is silent.
- **Trap:** L = 0 for every z means ρ = ∞, not ρ = 0.

### Trick 10: Compare the distance with the radius

**When you see:** "Is this point inside?": the disk of a power series ("converges here, diverges there"), or a singular point and a circular loop.

**Do:** Compute the distance from the centre and compare it with the radius. Series of a quotient: ρ is the distance from the centre to the nearest zero of the denominator. Loop: z₀ is inside |z − c| = r exactly when |z₀ − c| < r.

**Why it works:** A power series converges inside |z − α| < ρ and diverges outside (Theorem 4.4.1), so only the distance |z − α| matters. Professor's note: ρ cannot be larger than the distance from α to the nearest point where f is not analytic (his word: discontinuity), because a power series is analytic inside its disk; it turns out to be equal. In a proof write the half he proved: "f is not analytic at a, so ρ ≤ |a − α|". Beyond this test: the other half (ρ is at least that distance) is Taylor's theorem, and a series can reach across a branch cut.

**Cleanest example:** 1/(z − i) about −i: the only singular point is i, and |i − (−i)| = 2. So ρ = 2, which matches the ratio test.

**Used in:** Review Cauchy’s Integral Formula #3; Review Power Series #3; Review Proofs #4; HW 4.4 #6; Lecture example; Practice: Cauchy’s formula with two singular points inside; Practice: factor, and move the outside factor into f.

- **Trap:** Thinking the direction matters. Only the distance from the centre does.
- **Trap:** Claiming ρ = |z₁| because the series converges at z₁. Convergence at z₁ only gives ρ ≥ |z₁|.
- **Trap:** Ignoring that z₁ may lie on the boundary circle, where a series can converge or diverge.
- **Trap:** Measuring the distance from 0 instead of from the centre α.
- **Trap:** Quoting the equality as a theorem in a proof. Write the half the professor proved: "f is not analytic at a, so ρ ≤ |a − α|".
- **Trap:** On paper write "singular point" or "not analytic at z₀", not "bad point".

### Trick 11: Parameterize: dz = z′(t) dt

**When you see:** A contour integral with no shortcut: z̄, |z|, Re z, or a proof about a general contour.

**Do:** Write z(t), differentiate, replace z by z(t) and dz by z′(t) dt, integrate in t.

**Why it works:** Theorem 6.2.11 (the parameterization formula): ∫_C f(z) dz = ∫[a to b] f(z(t)) z′(t) dt whenever f is continuous on C. It needs nothing about analyticity, so it always works.

**Cleanest example:** ∮[|z|=4] z̄ dz: z(t) = 4e^(it), z′(t) = 4ie^(it), z̄ = 4e^(−it). The integrand is 4e^(−it) · 4ie^(it) = 16i, so the integral is ∫[0 to 2π] 16i dt = 32πi.

**Used in:** Review Proofs #5; HW 6.2 #7b; HW 6.2 #13; Lecture example; Practice; Lecture proof: the ML inequality; Lecture proof: Corollary 6.3.15; Like HW8: 6.2 #7c; Like HW8: 6.2 #11; Lecture “refresh”: three parameterizations; Practice: arc length from the integral; Practice: a contour made of two pieces.

- **Trap:** Forgetting the factor z′(t).
- **Trap:** Clockwise versus counterclockwise: e^(−it), or reversed limits, flips the sign.
- **Trap:** Using it when a shortcut exists. If the integrand is analytic, try an antiderivative or the loop check first.

### Trick 12: Antiderivative beats path

**When you see:** The integrand is analytic and you can see its antiderivative (e^z, polynomials, ze^(z²)).

**Do:** Find F with F′ = f; the answer is F(end) − F(start). Ignore the shape of the path.

**Why it works:** Theorem 6.4.5: if f is analytic in a simply connected domain D and F′ = f in D, then ∫_C f(z) dz = F(z₂) − F(z₁) for every contour in D from z₁ to z₂. For an integral in t the same holds by Equations 6.1.8 and 6.1.9.

**Cleanest example:** ∫_C e^z dz from 1 to 1 + iπ: F(z) = e^z, so the answer is e^(1 + iπ) − e¹ = −e − e = −2e.

**Used in:** Review Fundamental Theorem of Calculus #1; Review Proofs #5; HW 6.1 #1b; HW 6.2 #13; Lecture example; Practice; Lecture proof: Corollary 6.3.15; Like HW8: 6.1 #1a; Like HW8: 6.2 #11; Lecture example: an antiderivative with a branch cut.

- **Trap:** Using it for z̄, |z| or Re z. They are not analytic and have no antiderivative: parameterize.
- **Trap:** Start minus end instead of end minus start.
- **Trap:** 1/z: its antiderivative Log z is valid only on a path that stays off the cut. Around a full loop the answer is 2πi, not 0.

### Trick 13: Loop value: 0, or 2πi f⁽ⁿ⁾(z₀)/n!

**When you see:** A closed contour (∮, or γ(a) = γ(b)).

**Do:** Factor the denominator and find the singular points. None inside: 0 by Cauchy-Goursat. One inside, under (z − z₀)ⁿ⁺¹: (2πi/n!) f⁽ⁿ⁾(z₀). Two inside: partial fractions, or one small circle around each, and add.

**Why it works:** Cauchy-Goursat (Theorem 6.3.6) gives 0 when the integrand is analytic on and inside the loop. If one singular point z₀ is inside and the integrand is f(z)/(z − z₀)ⁿ⁺¹ with f analytic, the Cauchy integral formulas (Theorems 6.5.1 and 6.5.7) give the value. Useful values when you simplify: e^(2πik) = 1 and e^(iπ) = −1. Deciding inside or outside is trick 10. With two singular points inside, deformation of contour (Theorem 6.3.12) replaces the loop by one small circle around each.

**Cleanest example:** ∮ e^(2z)/(z − πi)³ dz. On |z| = 2π: |πi| = π < 2π, inside, so 2πi/2! · 4e^(2πi) = 4πi. On |z| = 1: π > 1, outside, so 0.

**Used in:** Review Cauchy’s Theorem #1; Review Cauchy’s Integral Formula #1; Review Cauchy’s Integral Formula #2; Review Cauchy’s Integral Formula #3; Lecture example; Lecture proof: Corollary 6.3.15; Lecture proof: Cauchy’s integral formula; Lecture proof: Liouville’s theorem; Lecture example: a loop that is not a circle; Lecture proof: deformation of contour; Practice: Cauchy’s formula with two singular points inside; Practice: factor, and move the outside factor into f; and 1 more in Part E.

- **Trap:** Applying Cauchy's formula when z₀ is outside the loop. Then the answer is 0.
- **Trap:** Comparing |z₀| with the radius when the circle is not centred at 0. Compare |z₀ − centre|.
- **Trap:** Not reading the direction of γ. A clockwise loop gives minus the formula.
- **Trap:** Using the loop theorems on a non-analytic integrand such as z̄.

### Trick 14: Bound, then multiply (ML)

**When you see:** "Show that |∫_C …| ≤ a number."

**Do:** Bound |f| on the path by M, find the length L, multiply.

**Why it works:** The ML inequality (Theorem 6.2.19): |∫_C f(z) dz| = |∫[a to b] f(z(t))z′(t) dt| ≤ ∫[a to b] |f(z(t))||z′(t)| dt ≤ M ∫[a to b] |z′(t)| dt = ML.

**Cleanest example:** |∮[|z|=1] (z + 1) dz| ≤ 4π: M = 2, L = 2π, ML = 4π.

**Used in:** Review Proofs #1; Lecture example; Lecture proof: the ML inequality; Lecture proof: Cauchy’s integral formula; Lecture proof: Liouville’s theorem.

- **Trap:** Thinking ML is the value of the integral. It is only a ceiling.

### Trick 15: Reversible steps (monotone exp and ln)

**When you see:** An "if and only if" with e^… and an inequality, such as |e^(−z)| < 1 iff Re z > 0.

**Do:** Apply e^t or ln t to both sides and say "strictly increasing", which makes the step run both ways.

**Why it works:** e^t and ln t are strictly increasing real functions, so a < b if and only if e^a < e^b, and for positive s, t: s < t if and only if ln s < ln t. A step justified by a strictly increasing function can be undone by its inverse.

**Cleanest example:** e^(−x) < 1 ⟺ e^(−x) < e⁰ ⟺ −x < 0 ⟺ x > 0. The middle step is reversible because e^t is strictly increasing.

**Used in:** Review Complex Mappings #1; Review Complex Mappings #2; Review Proofs #3; HW 5.1 #10; HW 5.2 #12a; Practice; Practice: proof of Theorem 5.2.6 (when Log of a product splits).

- **Trap:** Writing ⟺ without saying why the step reverses.

### Trick 16: Read γ(t): centre, radius, direction, closed?

**When you see:** The contour is given as a formula: γ(t) = 1 − e^(2πit), 2πe^(2πit), t + it².

**Do:** Plug in both ends of the t-interval (equal means closed). Match c + re^(i(angle)): centre c, radius r. Angle increasing with t: counterclockwise.

**Why it works:** |γ(t) − c| = r for every t is the circle of radius r about c. A curve is closed when z(b) = z(a) (the sheet's definition, Section 6.2). The loop theorems (Cauchy-Goursat, Cauchy's integral formula) are stated for simple closed contours with positive orientation, and an open path needs only its endpoints when the integrand has an antiderivative. So the reading decides which theorem applies.

**Cleanest example:** γ(t) = 1 − e^(2πit), 0 ≤ t ≤ 1: γ(0) = γ(1) = 0, closed; −e^(2πit) = e^(i(2πt + π)), so it is the circle |z − 1| = 1, once counterclockwise.

**Used in:** Review Cauchy’s Theorem #1; Review Fundamental Theorem of Calculus #1; Review Cauchy’s Integral Formula #1; Review Cauchy’s Integral Formula #2; Review Cauchy’s Integral Formula #3; Lecture “refresh”: three parameterizations; Lecture example: a loop that is not a circle.

- **Trap:** Reading 1 − e^(2πit) as clockwise because of the minus sign. The minus sign moves the starting point; clockwise is a minus sign in the exponent, e^(−it).
- **Trap:** Mixing up 2πe^(2πit) (radius 2π) and e^(2πit) (radius 1).
- **Trap:** Testing "inside" with |z₀| when the centre is not 0. Use |z₀ − c|. For a triangle or a square, sketch it.

# Part D. Writing the proofs

## General proof habits

- Start by naming your sets and variables (let z = x + iy, let A = …).
- Write the definition you are using, including details like the range of Arg.
- Do a shared computation once and refer back to it.
- Justify each step with the fact it uses ("ln is one-to-one," "e^t is strictly increasing," "π/3 is in (−π, π]"). That is what makes a step valid instead of only plausible.
- End with a sentence restating what was proved.
- Use the professor's words: "singular point", "f is not analytic at z₀", "analytic except at z = z₀". Not "bad point".
- Cite a theorem by its name (Cauchy-Goursat theorem, Cauchy's integral formula, ML inequality, Liouville's theorem). The two handouts number the Chapter 6 theorems differently, so a bare number can be read as the wrong theorem.

**Note:** The professor's style is short labelled steps: "Step 1: Bound the integrand. Step 2: Find the arc length. Step 3: Apply the ML estimate." Keep the write-up compact; name the fact in a few words instead of quoting a theorem at length. Each format below links every line to the definition or theorem that justifies it, so you can fall back on the format when the idea will not come.

## Writing "if and only if" proofs (Howell 5.1)

An iff statement is two claims, so prove both directions and label them.

- **(⇐)** Assume the right side and derive the left.
- **(⇒)** Assume the left side and derive the right.
- Alternative: write one chain of steps joined by ⟺, but only if every step really is reversible, and say why.

**Monotonic functions make steps reversible:** Because e^t and ln t are strictly increasing, a < b if and only if e^a < e^b. Say this out loud in the proof whenever you exponentiate or take a log of an inequality.

**Example (5.1 #10): |e^(−z)| < 1 iff Re z > 0:** 1. Let z = x + iy. Then |e^(−z)| = |e^(−x)||e^(−iy)| = e^(−x), since y is real. 2. (⇐) If x > 0, then −x < 0, and since e^t is strictly increasing, e^(−x) < e⁰ = 1. 3. (⇒) If e^(−x) < 1 = e⁰, take ln (strictly increasing) to get −x < 0, so x > 0.

**Note:** 5.1 #10 was worked in both directions. "How do I work it backwards?" The key is that e^t and ln are strictly increasing, so each step is reversible.

## Proving "f maps A one-to-one and onto B" (Howell 5.2)

This is three separate claims. Name each one in your write-up.

1. **Into:** every point of A lands in B.
2. **One-to-one:** template "Suppose f(a) = f(b). ... Therefore a = b."
3. **Onto:** template "Take any w in B. Here is a point z in A with f(z) = w." The work is in constructing z.

**Example (5.2 #12a):** Log maps the ray A = {re^(iπ/3): r > 0} one-to-one and onto the line B = {v = π/3}. **Shared computation:** for z = re^(iπ/3), |z| = r and Arg z = π/3 (since π/3 is in (−π, π]), so Log z = ln r + iπ/3. **Into:** the imaginary part is π/3, so Log z is in B. **One-to-one:** ln r₁ + iπ/3 = ln r₂ + iπ/3 gives ln r₁ = ln r₂, and ln is one-to-one on (0, ∞), so r₁ = r₂. **Onto:** given w = u + iπ/3, choose r = e^u > 0. Then Log(e^u e^(iπ/3)) = u + iπ/3 = w.

## The proof formats

One format per proof type. ⟨Angle brackets⟩ mark a slot you fill in. Under each line is the reason it is allowed. The worked example for each format, and more practice, are in Part E. The Test 1 proof formats are in Part F.

### Proof format 1: ε-N limit of a given sequence

**When:** "Use the definition to prove that lim zₙ = ζ" for a sequence given by a formula, or any short claim that must go back to the definition with ε and N (such as "a convergent sequence is bounded").

**The idea:** Trap the terms. You are handed an ε > 0; you must name one N and then show |zₙ − ζ| < ε for every n > N. Every ε-N proof has the same skeleton: **let ε be given; get an N (from a formula, or from a limit you are given); write the chain "distance you want ≤ … < ε"; conclude by the definition.** The format below is that skeleton filled in for a sequence given by a formula. The next format is the skeleton filled in for Theorem 4.1.4.

**The format to memorize:**

Step 1: Let ε > 0 be given. **Why:** The definition starts "for any real number ε > 0". You do not choose ε. [Limit of a sequence, Definition 4.1.1]

Step 2: Simplify the distance. |zₙ − ζ| = ⟨algebra⟩ = ⟨a real expression in n, such as 1/n⟩. **Why:** Subtract, combine, and take the modulus: |i| = 1, |zw| = |z||w|. [Modulus is multiplicative]

Step 3: Choose an integer N ≥ ⟨what solving "expression < ε" for n gives, such as 1/ε⟩. **Why:** Solve the inequality on scratch paper; the write-up only states N. [Inequality rules]

Step 4: For n > N: |zₙ − ζ| = ⟨expression in n⟩ < ⟨the same expression at N⟩ ≤ ε (the expression is decreasing in n). **Why:** The expression decreases as n grows, so past N it is below its value at N. [Inequality rules]

Step 5: So |zₙ − ζ| < ε whenever n > N. By Definition 4.1.1, lim(n→∞) zₙ = ζ. **Why:** You have produced exactly what the definition asks for. [Limit of a sequence, Definition 4.1.1]

- **Trap:** Choosing N before simplifying the distance.
- **Trap:** Writing "let ε = …". ε is given to you; N is what you choose.
- **Trap:** An N that depends on n. N may depend only on ε.

**Worked example:** Practice: an ε-N proof for one sequence. **More practice:** Practice: proof of Theorem 4.1.8 (convergent implies bounded).

### Proof format 2: ε-N for real and imaginary parts (Theorem 4.1.4)

**When:** "Complete the proof of Theorem 4.1.4": zₙ → ζ if and only if xₙ → u and yₙ → v. The test asks for one direction. Write down first which limit you are **given** and which you **want**.

**The idea:** Two directions, each with its own tool. **Whole ⇒ part** (given zₙ → ζ, want yₙ → v): a leg is no longer than the hypotenuse, |Im w| ≤ |w|, so the same N works. **Parts ⇒ whole** (given xₙ → u and yₙ → v, want zₙ → ζ): give each part ε/2, take N as the larger of the two, and join them with the triangle inequality. Each direction is three lines; memorize both.

**The format to memorize:**

**Whole ⇒ part.** Step 1: Let ε > 0 be given. Since lim zₙ = ζ, there is an N such that |zₙ − ζ| < ε whenever n > N. **Why:** Definition 4.1.1 applied to the hypothesis. One N, the full ε. [Limit of a sequence, Definition 4.1.1]

Step 2: zₙ − ζ = (xₙ − u) + i(yₙ − v), so for n > N: |yₙ − v| = |Im(zₙ − ζ)| ≤ |zₙ − ζ| < ε. **Why:** A leg is no longer than the hypotenuse: |Im w| ≤ |w|. (For xₙ use |Re w| ≤ |w|.) [Leg ≤ hypotenuse; Real and imaginary parts, Definitions 1.2.8 and 1.2.9]

Step 3: So |yₙ − v| < ε whenever n > N. By the definition of the limit, lim yₙ = v. **Why:** Exactly what Definition 4.1.1 asks for, for the real sequence yₙ. [Limit of a sequence, Definition 4.1.1; A sequence converges part by part, Theorem 4.1.4]

**Parts ⇒ whole.** Step 1: Let ε > 0 be given. Since xₙ → u, there is an N₁ with |xₙ − u| < ε/2 whenever n > N₁. Since yₙ → v, there is an N₂ with |yₙ − v| < ε/2 whenever n > N₂. Let N = max{N₁, N₂}. **Why:** Definition 4.1.1 applied to each hypothesis with ε/2 in place of ε. Past the larger index both estimates hold. [Limit of a sequence, Definition 4.1.1]

Step 2: For n > N: |zₙ − ζ| = |(xₙ − u) + i(yₙ − v)| ≤ |xₙ − u| + |yₙ − v| < ε/2 + ε/2 = ε. **Why:** Triangle inequality, and |i(yₙ − v)| = |yₙ − v|. [Triangle inequality, Theorem 1.3.8; Modulus is multiplicative]

Step 3: So |zₙ − ζ| < ε whenever n > N. By the definition of the limit, lim zₙ = ζ. **Why:** Exactly what Definition 4.1.1 asks for. [Limit of a sequence, Definition 4.1.1; A sequence converges part by part, Theorem 4.1.4]

- **Trap:** Using ε/2 in the whole ⇒ part direction. It is not needed: one N and leg ≤ hypotenuse finish it.
- **Trap:** Reversing hypothesis and conclusion: write down first which limit you are **given** and which you **want**.
- **Trap:** Calling |Im w| ≤ |w| "the triangle inequality". It is leg ≤ hypotenuse.
- **Trap:** Key identity people skip: Im(zₙ − ζ) = yₙ − v.
- **Trap:** Using one of N₁, N₂ instead of the larger.

**Worked example:** HW 4.1 #13: proof of Theorem 4.1.4, whole ⇒ parts. **More practice:** Practice: the other half of Theorem 4.1.4.

### Proof format 3: If and only if

**When:** The statement says "if and only if" (iff, ⟺).

**The idea:** An iff is two claims. Prove each direction and label it. One chain of ⟺ steps is allowed only when every step is reversible, and you must say why: e^t and ln t are strictly increasing, so they keep inequalities in both directions.

**The format to memorize:**

Step 1: Let ⟨z = x + iy⟩. Shared computation: ⟨simplify the complicated side once⟩. **Why:** Do the common work once and refer back to it. For |e^…|: split with e^(a+b) = e^ae^b, then |e^(iy)| = 1 for real y. [e^z in polar form, Theorem 5.1.2(2) and (3); Modulus is multiplicative]

Step 2: (⇐) Assume ⟨right side⟩. Then ⟨steps⟩, so ⟨left side⟩. **Why:** Each step names the fact it uses, such as "e^t is strictly increasing". [e^t and ln t are strictly increasing]

Step 3: (⇒) Assume ⟨left side⟩. Then ⟨steps⟩, so ⟨right side⟩. **Why:** The same steps backwards; say "strictly increasing" where you undo e^t with ln. [e^t and ln t are strictly increasing; Inequality rules]

Step 4: Therefore ⟨left side⟩ if and only if ⟨right side⟩. **Why:** End by restating what was proved.

- **Trap:** Proving one direction twice.
- **Trap:** Writing ⟺ between steps that only go one way.
- **Trap:** Forgetting to flip the inequality when multiplying by −1.

**Worked example:** HW 5.1 #10: |e^(−z)| < 1 iff Re z > 0. **More practice:** Practice: |e^(iz)| > 1 iff Im z < 0; Practice: proof of Theorem 5.2.6 (when Log of a product splits).

### Proof format 4: Into, one-to-one, onto

**When:** "Show that f maps A one-to-one and onto B."

**The idea:** This is three separate claims, and you name each one in the write-up. Do one shared computation of f(z) for a general point of A; then **into** reads it off, **one-to-one** sets two outputs equal and cancels, and **onto** runs it backwards to build a z for a given w. The work is in constructing z.

**The format to memorize:**

Step 1: Name the sets and do the shared computation. Let A = ⟨…⟩ and B = ⟨…⟩. For z in A, write z = ⟨general point with a parameter⟩; then f(z) = ⟨simplified⟩. **Why:** Write the definition you are using, including details like the range of Arg. [The principal logarithm, Definition 5.2.2; arg z versus Arg z, Definitions 1.4.4 and 1.4.6, Theorem 1.4.14]

Step 2: Into. By the shared computation, f(z) satisfies ⟨the condition that defines B⟩, so f(z) is in B. **Why:** "Maps A onto B" includes f(A) ⊆ B. [Function as a mapping]

Step 3: One-to-one. Suppose f(z₁) = f(z₂) with z₁, z₂ in A. Then ⟨equate the computed forms⟩, so ⟨parameters equal⟩ because ⟨ln / e^t is one-to-one⟩. Therefore z₁ = z₂. **Why:** The definition of one-to-one. ln and e^t are strictly increasing, hence one-to-one. [One-to-one; e^t and ln t are strictly increasing]

Step 4: Onto. Take any w in B, say w = ⟨general point of B⟩. Choose z = ⟨constructed from w⟩. Then z is in A because ⟨…⟩, and f(z) = ⟨…⟩ = w. **Why:** The definition of onto. You must check that your z really lies in A. [Onto]

Step 5: Therefore f maps A one-to-one and onto B. **Why:** Restate what was proved.

- **Trap:** Leaving out "into".
- **Trap:** In onto, starting from z instead of from an arbitrary w in B.
- **Trap:** Not justifying Arg z = π/3: it holds because π/3 is in (−π, π].

**Worked example:** HW 5.2 #12a: Log maps a ray one-to-one and onto a line. **More practice:** Practice: e^z maps a horizontal line one-to-one and onto a ray.

### Proof format 5: Induction with a rule

**When:** "Let n be a positive integer. Show that ⟨formula with n⟩."

**The idea:** Dominoes. Check n = 1. Then assume the formula for one value k and reach k + 1 by peeling off a single factor: aᵏ⁺¹ = aᵏ · a. The inductive hypothesis replaces aᵏ, and one rule, here exp(z₁) exp(z₂) = exp(z₁ + z₂), glues the pieces back.

**The format to memorize:**

Step 1: Base case. For n = 1: ⟨left side⟩ = ⟨right side⟩, so the statement holds. **Why:** The first domino. [Mathematical induction]

Step 2: Inductive hypothesis. Assume the statement holds for some k ≥ 1: ⟨formula with n = k⟩. **Why:** One fixed k, not all n. [Mathematical induction]

Step 3: Inductive step. ⟨left side at k + 1⟩ = ⟨left side at k⟩ · ⟨one more factor⟩ = ⟨use the hypothesis⟩ = ⟨use the rule⟩ = ⟨right side at k + 1⟩. **Why:** Peel one factor, substitute the hypothesis, then exp(z₁) exp(z₂) = exp(z₁ + z₂). [exp turns sums into products, Theorem 5.1.2(2)]

Step 4: Conclude. By induction the statement holds for every positive integer n. **Why:** Base case plus inductive step. [Mathematical induction]

- **Trap:** Assuming the statement for k + 1 (the thing to be proved) instead of for k.
- **Trap:** Not saying where the inductive hypothesis is used. Mark that equals sign.
- **Trap:** Skipping the base case.

**Worked example:** HW 5.1 #14a: (exp z)ⁿ = exp(nz) by induction. **More practice:** Practice: De Moivre’s formula by induction.

### Proof format 6: Radius comparison

**When:** A proof about where a power series converges: "prove the radius is √R", "prove Σ cₙ 3ⁿ does not converge", "can it converge at z₁ and diverge at z₂?"

**The idea:** A power series about α with radius ρ converges when |z − α| < ρ and diverges when |z − α| > ρ. Nothing else matters: not the direction, only the distance. So every such proof is the same three moves: write that sentence down, turn the given information into an inequality between a distance and ρ, and compare. If the series is a known one in disguise, rename (w = z²) so the known radius applies. There are three versions of the middle step; use the one the problem calls for. A fourth route, when the radius came from the ratio test: run the ratio test on the new series (see the worked example, Method 2).

**The format to memorize:**

Step 1: State what the radius means. ⟨The series⟩ converges when ⟨|z − α| < ρ⟩ and diverges when ⟨|z − α| > ρ⟩. **Why:** The convergence theorem for power series. [Radius of convergence, Theorems 4.4.1 and 4.4.3]

Step 2 (rename version): ⟨new series⟩ = Σ cₙ wⁿ with w = ⟨z²⟩, and |w| = ⟨|z|²⟩. So it converges when ⟨|z|² < R⟩ and diverges when ⟨|z|² > R⟩. **Why:** A statement true for every w is true for w = z². |z²| = |z|². [Radius of convergence, Theorems 4.4.1 and 4.4.3; Modulus is multiplicative]

Step 2 (two-points version): convergence at z₁ gives ρ ≥ |z₁ − α| = ⟨number⟩; divergence at z₂ gives ρ ≤ |z₂ − α| = ⟨number⟩. **Why:** A series diverges outside its disk and converges inside it; on the circle it may do either, hence ≥ and ≤. [Distance between two points; Radius of convergence, Theorems 4.4.1 and 4.4.3; Inequality rules]

Step 2 (singular-point version): f is not analytic at z = ⟨a⟩, so ρ ≤ |a − α| = ⟨number⟩. **Why:** A power series is analytic at every point inside its disk of convergence, so a point where f is not analytic (where |f| → ∞) cannot be inside. [Radius and the nearest singular point, Class note after Theorem 4.4.7 (ρ cannot be larger than the distance; it turns out equal); Differentiate term by term, Theorem 4.4.7(1), (2)]

Step 3: Compare and conclude. Since ⟨distance⟩ ⟨< or >⟩ ⟨ρ⟩, the series ⟨converges / diverges⟩ there. Therefore ⟨what was asked⟩. **Why:** Inside the disk converges, outside diverges. For a contradiction: two inequalities that cannot both hold. [Radius of convergence, Theorems 4.4.1 and 4.4.3; Contrapositive and contradiction]

- **Trap:** Thinking direction matters. 4 − i and 2 + 3i point different ways; only √17 and √13 matter.
- **Trap:** Claiming ρ = |z₁| from convergence at z₁. You only get ρ ≥ |z₁|.
- **Trap:** Forgetting the boundary: on |z − α| = ρ a series may do either, so use ≤ and ≥, not < and >, when you turn "converges at z₁" into an inequality.
- **Trap:** For the radius of a new series you need both halves: converges inside **and** diverges outside.

**Worked example:** Professor review: Proofs #3: radius of Σ cₙ z²ⁿ is √R. **More practice:** Professor review: Proofs #4: Σ cₙ 3ⁿ diverges for the series of 1/(z − (2 + i)); HW 4.4 #6: converges at 4 − i, diverges at 2 + 3i?.

### Proof format 7: ML bound

**When:** "Show that |∫_C f(z) dz| ≤ ⟨number⟩."

**The idea:** A walk cannot end farther from its start than the total length of its steps. Each step f(z) Δz has length at most M |Δz|, and the |Δz| add up to L.

**The format to memorize:**

Step 1: Bound the integrand. For every z on C, ⟨triangle inequality chain⟩, so |f(z)| ≤ ⟨M⟩. Thus we can take M = ⟨M⟩. **Why:** What C says about |z|, plus the triangle inequality (reverse form for a denominator). [Triangle inequality, Theorem 1.3.8; Reverse triangle inequality]

Step 2: Find the length. C is ⟨circle of radius r / segment from z₀ to z₁⟩, so L = ⟨2πr / |z₁ − z₀|⟩. **Why:** Arc length. [Length of a curve, Equation 6.2.2]

Step 3: Apply the ML estimate. |∫_C f(z) dz| ≤ ML = ⟨M⟩ · ⟨L⟩ = ⟨number⟩. **Why:** The ML inequality. [ML inequality, Theorem 6.2.19]

- **Trap:** The bound must hold at every point of C, so use |z| = r on the whole circle, not one convenient point.
- **Trap:** Stopping after M and L without the final line that multiplies them.

**Worked example:** Professor review: Proofs #1: ML bound, |∮ (z + 1) dz| ≤ 4π. **More practice:** Lecture example: ML bound for ∫ dz/(z² + 1) on a segment; Lecture example: ML bound for ∮ (z² + 1) dz on a circle; Lecture proof: the ML inequality.

### Proof format 8: Parameterization-formula proof

**When:** "Let C be any smooth contour parameterized by z(t), a ≤ t ≤ b … use the parameterization formula to prove …" A statement about every contour at once.

**The idea:** You cannot compute with a specific curve, so let z(t) stay a letter. The parameterization formula turns the contour integral into an ordinary t-integral whose integrand is f(z(t)) z′(t). Recognise that integrand as the t-derivative of something (chain rule backwards), and the real fundamental theorem of calculus, applied to the real and imaginary parts, gives "end minus start".

**The format to memorize:**

Step 1: Apply the parameterization formula. ∫_C ⟨f(z)⟩ dz = ∫[a to b] ⟨f(z(t))⟩ z′(t) dt. **Why:** f is continuous on C, so the formula applies. [The parameterization formula, Theorem 6.2.11]

Step 2: Recognise a derivative. ⟨f(z(t))⟩ z′(t) = d/dt⟨G(t)⟩. **Why:** Chain rule read backwards. For f = 1: z′(t) is the derivative of z(t). [Substitution and the chain rule]

Step 3: Integrate. ∫[a to b] d/dt⟨G(t)⟩ dt = ⟨G(b)⟩ − ⟨G(a)⟩. **Why:** Write G = U + iV; the integral is ∫ U′ dt + i ∫ V′ dt, and the real fundamental theorem of calculus applies to each. [Integral of f(t) = u + iv, Definition 6.1.1; Fundamental theorem of calculus (real); Antiderivatives in t, Equations 6.1.8 and 6.1.9]

Step 4: Substitute the endpoints. Since z(a) = z₀ and z(b) = z₁, this equals ⟨answer in z₀, z₁⟩. **Why:** The definition of initial and terminal point. [Simple, closed, smooth, contour, Sheet, 6.2: Definitions 6.1 to 6.3]

- **Trap:** Choosing a particular curve (a segment or a circle). The statement is about every contour, so z(t) must stay general.
- **Trap:** Quoting the fundamental theorem of contour integration (Theorem 6.4.5) when the question says "use the parameterization formula". That is the theorem you are in effect proving.
- **Trap:** Writing ∫[a to b] 1 dt = b − a: the factor z′(t) was dropped.

**Worked example:** Professor review: Proofs #5: ∫_C 1 dz = z₁ − z₀ by the parameterization formula. **More practice:** Practice: ∫_C z dz = (z₁² − z₀²)/2; Practice: reversing the path changes the sign.

### Proof format 9: Cauchy-Goursat / deformation argument

**When:** A closed contour and a request to justify the value: "evaluate using Cauchy's Theorem", "explain why the integral is 0", "show ∮ dz/(z − z₀)ⁿ is 2πi or 0", or the proof of Cauchy's formula.

**The idea:** Only singular points inside the loop can stop the walk from coming home. So: find the singular points, say where the integrand is analytic, and then either conclude 0 (nothing inside) or slide the loop, without crossing a singular point, to a small circle where you can compute. The picture is a loop shrinking through a region where nothing goes wrong.

**The format to memorize:**

Step 1: Read the contour. γ is ⟨the circle |z − c| = r⟩, a simple closed contour, traversed ⟨once counterclockwise⟩. **Why:** The theorems are about simple closed contours, positively oriented. [Simple, closed, smooth, contour, Sheet, 6.2: Definitions 6.1 to 6.3; Orientation, Test 1 sheet: Positive and Negative Orientation]

Step 2: Find the singular points. The integrand ⟨f⟩ is analytic everywhere except ⟨at z = z₀⟩. ⟨Or: is entire.⟩ **Why:** Polynomials, e^z and their products and compositions are entire; a quotient fails only where the denominator is 0. [Entire; Singular point ("bad point")]

Step 3: Locate them. ⟨|z₀ − c| = … > r, so z₀ is outside γ / < r, so inside⟩. **Why:** Distance from the centre against the radius. [Distance between two points]

Step 4: Conclude. ⟨Outside or none: the integrand is analytic in a simply connected domain containing γ, so ∮_γ f(z) dz = 0 by the Cauchy-Goursat theorem.⟩ ⟨Inside: by deformation of contour replace γ with a small circle C_r(z₀), then compute or apply Cauchy's formula.⟩ **Why:** Cauchy-Goursat when nothing is inside; deformation of contour to move the loop through a region where the integrand is analytic. [Cauchy-Goursat theorem, Theorem 6.3.6; Simply connected domain, Sheet, 6.3: Definitions 6.1 and 6.2; Deformation of contour, Theorem 6.3.12; Cauchy integral formula, Theorem 6.5.1]

- **Trap:** "The curve is closed, so the integral is 0." Not a proof: say the integrand is analytic on and inside it.
- **Trap:** Naming the domain. A disk slightly larger than the loop that still misses the singular point is simply connected and works. Do not write the domain as "on and inside γ": that set is closed, and a domain is open.
- **Trap:** Deforming across a singular point.

**Worked example:** Professor review: Cauchy’s Integral Formula #3: ∮ e^(2z)/(z − πi)³ dz on radius 1 (outside). **More practice:** Professor review: Cauchy’s Theorem #1: ∮ z e^(2z−1) dz on γ(t) = 1 − e^(2πit); Lecture example: ∮ e^z/(z − 1) dz on |z + 1| = 1 (outside); Lecture example: a loop that is not a circle; Lecture proof: Corollary 6.3.15; Lecture proof: deformation of contour; Lecture proof: Cauchy’s integral formula; Lecture proof: Cauchy-Goursat; Practice: proof of Corollary 6.5.10 (derivatives of every order).

### Proof format 10: Liouville contradiction

**When:** "Show that f is not analytic using Liouville's Theorem", or "show that an entire function with ⟨some bound⟩ is constant".

**The idea:** An entire function that stays bounded has no room to change. So a function that is bounded on the whole plane and still takes two different values cannot be entire. The proof is a contradiction in four lines: bounded; not constant; if it were entire it would be constant; so it is not entire.

**The format to memorize:**

Step 1: Show f is bounded. For every z: |f(z)| ≤ ⟨triangle inequality chain⟩ ≤ ⟨M⟩. **Why:** Triangle inequality; a fraction with a positive numerator and a denominator at least 1 is at most its numerator. [Triangle inequality, Theorem 1.3.8; Bounded]

Step 2: Show f is not constant. f(⟨a⟩) = ⟨value⟩ and f(⟨b⟩) = ⟨different value⟩. **Why:** Two inputs, two outputs.

Step 3: Apply Liouville's theorem. Suppose f were entire. Since f is bounded, f would be constant. **Why:** Liouville: a bounded entire function is constant. [Liouville’s theorem, Theorem 6.6.8; Entire]

Step 4: Contradiction. This contradicts Step 2, so f is not entire: f is not analytic on all of ℂ. **Why:** Proof by contradiction. [Contrapositive and contradiction]

- **Trap:** A bound that only holds on part of the plane.
- **Trap:** Leaving out Step 2.
- **Trap:** Used forwards (prove constant): you must build a function that is entire **and** bounded, such as e^f when Re f ≤ M.

**Worked example:** Professor review: Proofs #2: Liouville, 1/(x² + y² + 1) + 2i is not analytic. **More practice:** Practice: sin z is not bounded; Practice: the fundamental theorem of algebra from Liouville’s theorem; Practice: entire with Re f ≤ M is constant; Lecture proof: Liouville’s theorem.

### Proof format 11: Straight from the definition

**When:** "Using Definition …, explain why …", "prove the formula for the sum", or any short claim where the only tool is the definition itself.

**The idea:** Write the definition out in full, plug in the specific thing, and simplify. For a series that means writing the first few terms or the partial sum Sₙ: exp(0) is a series whose terms after the first are all 0; the geometric sum comes from Sₙ − zSₙ, where everything in the middle cancels.

**The format to memorize:**

Step 1: Write the definition. ⟨object⟩ = ⟨its definition, in full⟩. **Why:** The definition is the only thing you are allowed to assume. [The complex exponential, Definition 5.1.1; Series and partial sums, Definitions 4.1.11 to 4.1.14]

Step 2: Plug in. With ⟨the specific input⟩ this reads ⟨the definition with the input substituted; for a series, write out the first terms or Sₙ⟩. **Why:** Seeing the terms shows what cancels or vanishes. Conventions: 0⁰ = 1, 0! = 1. [Factorials cancel]

Step 3: Simplify. ⟨cancel / subtract / take the limit⟩ = ⟨result⟩. **Why:** For a geometric sum: multiply Sₙ by z, subtract, solve for Sₙ, let n → ∞. [Finite geometric sum; Limit of a sequence, Definition 4.1.1]

Step 4: Conclude. Therefore ⟨the claim⟩. **Why:** Restate what was proved.

- **Trap:** Using a property (such as e⁰ = 1 for real exponents) that the question wants you to derive.
- **Trap:** In the geometric sum, forgetting to say why zⁿ → 0: |zⁿ| = |z|ⁿ → 0 because |z| < 1.

**Worked example:** HW 5.1 #1: why exp(0) = 1 from the definition. **More practice:** Lecture proof: the geometric series Σ zⁿ = 1/(1 − z); Practice: proof of Theorem 4.1.17 (terms tend to 0); HW 4.2 #3: Newton’s method for a degree 1 polynomial.

# Part E. Worked problems

## The professor’s 23 review problems, worked

In the professor's nine categories and his order, in his step style.

### Cauchy’s Theorem

#### Professor review: Cauchy’s Theorem #1: ∮ z e^(2z−1) dz on γ(t) = 1 − e^(2πit)

**Problem.** Evaluate ∮_γ z e^(2z−1) dz using Cauchy’s Theorem, where γ(t) = 1 − e^(2πit) for 0 ≤ t ≤ 1.

**The idea:** The contour is a closed circle and the integrand is entire (no singular points anywhere), so the walk comes home: 0.

**Step 1: Read the contour.** γ(0) = 1 − 1 = 0 and γ(1) = 1 − e^(2πi) = 0, so γ is closed. Since |γ(t) − 1| = |e^(2πit)| = 1, it is the circle |z − 1| = 1, traversed once: a simple closed contour.

**Step 2: Check where the integrand is analytic.** f(z) = z e^(2z−1) is a product of the polynomial z and the exponential of the polynomial 2z − 1. Both are entire, so f is entire: analytic on the whole plane, which is a simply connected domain containing γ.

**Step 3: Apply the Cauchy-Goursat theorem.** f is analytic throughout a simply connected domain containing the simple closed contour γ, so ∮_γ z e^(2z−1) dz = 0.

**Answer:** ∮_γ z e^(2z−1) dz = 0

**Note:** You never need the direction of γ here: 0 is 0 either way. Do not parameterize.

- **Trap:** Writing "closed, so 0" without saying the integrand is analytic inside.

### Fundamental Theorem of Calculus

#### Professor review: Fundamental Theorem of Calculus #1: ∫ z e^(z²) dz along t + it²

**Problem.** Evaluate ∫_γ z e^(z²) dz using the Fundamental Theorem of Calculus, where γ(t) = t + it² for 0 ≤ t ≤ 2.

**The idea:** The integrand is entire with antiderivative ½e^(z²). Ignore the parabola: plug in the endpoints 0 and 2 + 4i.

**Step 1: Find an antiderivative.** Let u = z², so du = 2z dz. Then z e^(z²) dz = (1/2) e^u du, and an antiderivative is F(z) = (1/2) e^(z²). Check: F′(z) = 1/2 · 2z e^(z²) = z e^(z²). The integrand is entire, so the theorem applies on any path.

**Step 2: Find the endpoints.** γ(0) = 0 and γ(2) = 2 + i · 2² = 2 + 4i.

**Step 3: Apply the Fundamental Theorem.** ∫_γ z e^(z²) dz = F(2 + 4i) − F(0) = (1/2) e^((2+4i)²) − (1/2) e⁰. Now (2 + 4i)² = 4 + 16i + 16i² = −12 + 16i, so the integral is (1/2) (e^(−12 + 16i) − 1).

**Step 4: Write it as x + iy (if asked).** e^(−12+16i) = e⁻¹²(cos 16 + i sin 16), so the integral is (1/2) (e⁻¹² cos 16 − 1) + (i/2) e⁻¹² sin 16, which is about −0.500003 − 0.0000009i.

**Answer:** (1/2) (e^(−12+16i) − 1) = (1/2) (e⁻¹² cos 16 − 1) + (i/2) e⁻¹² sin 16

- **Trap:** Parameterizing the parabola. It works but takes a page.
- **Trap:** (2 + 4i)² ≠ 4 + 16: the cross term is 16i and (4i)² = −16.
- **Trap:** Forgetting the 1/2.

### Cauchy’s Integral Formula

#### Professor review: Cauchy’s Integral Formula #1: ∮ (z − iz²)/(z − 1) dz, z₀ = 1 inside

**Problem.** Use Cauchy’s Integral Formula to evaluate ∮_γ (z − iz²)/(z − 1) dz where γ(t) = 1 − e^(2πit) for 0 ≤ t ≤ 1.

**The idea:** γ is the circle of radius 1 about z₀ = 1, counterclockwise. The answer is 2πi·f(1) with f(z) = z − iz².

**Step 1: Read the contour.** γ(t) = 1 − e^(2πit) = 1 + e^(i(2πt + π)) is the circle |z − 1| = 1. It starts at 0 and the angle 2πt + π increases, so it runs once counterclockwise (positively oriented).

**Step 2: Name z₀ and f.** The denominator is z − 1, so z₀ = 1, the centre of the circle, which is inside γ. Take f(z) = z − iz², a polynomial, analytic everywhere.

**Step 3: Apply the formula.** ∮_γ f(z)/(z − 1) dz = 2πi f(1) = 2πi(1 − i) = 2πi − 2πi² = 2π + 2πi.

**Answer:** 2πi (1 − i) = 2π + 2πi

**Note:** Here the direction matters. If the same circle were traversed clockwise, the answer would be the negative: −2π − 2πi. Misreading 1 − e^(2πit) as clockwise is the main risk in this problem.

- **Trap:** Reading 1 − e^(2πit) as clockwise because of the minus sign. It is counterclockwise; a clockwise circle would be 1 + e^(−2πit).
- **Trap:** f(1) = 1 − i · 1² = 1 − i, not 1 − 1.

#### Professor review: Cauchy’s Integral Formula #2: ∮ e^(2z)/(z − πi)³ dz on radius 2π (inside, n = 2)

**Problem.** Use Cauchy’s Integral Formula to evaluate ∮_γ e^(2z)/(z − πi)³ dz where γ(t) = 2πe^(2πit) for 0 ≤ t ≤ 1.

**The idea:** Singular point πi, distance π from 0, inside the circle of radius 2π. Power 3 means n = 2: (2πi/2!)·f″(πi) with f = e^(2z).

**Step 1: Read the contour.** γ(t) = 2πe^(2πit) is the circle |z| = 2π, centre 0, radius 2π, once counterclockwise.

**Step 2: Name z₀, n and f, and check inside.** The denominator is (z − πi)³: z₀ = πi and n + 1 = 3, so n = 2. Since |πi| = π < 2π, z₀ is inside γ. Take f(z) = e^(2z), which is entire.

**Step 3: Differentiate.** f′(z) = 2e^(2z) and f′′(z) = 4e^(2z). So f′′(πi) = 4e^(2πi) = 4 · 1 = 4.

**Step 4: Apply the formula.** ∮_γ e^(2z)/(z − πi)³ dz = (2πi/2!) f′′(πi) = πi · 4 = 4πi.

**Answer:** 2πi/2! · 4e^(2πi) = 4πi

- **Trap:** Taking n = 3 from the cube. The power is n + 1.
- **Trap:** Forgetting 2! = 2 underneath.
- **Trap:** Leaving e^(2πi) unsimplified: it is 1.

#### Professor review: Cauchy’s Integral Formula #3: ∮ e^(2z)/(z − πi)³ dz on radius 1 (outside)

**Problem.** Use Cauchy’s Integral Formula (or Cauchy’s Theorem) to evaluate ∮_γ e^(2z)/(z − πi)³ dz where γ(t) = e^(2πit) for 0 ≤ t ≤ 1.

**The idea:** Same integrand as #2, but the circle now has radius 1 and the singular point πi is at distance π > 1: outside. So 0.

**Step 1: Read the contour.** γ(t) = e^(2πit) is the unit circle |z| = 1, once counterclockwise: a simple closed contour.

**Step 2: Find the singular points.** e^(2z) is entire, so the integrand e^(2z)/(z − πi)³ is analytic everywhere except at z = πi, where the denominator is 0.

**Step 3: Locate the singular point.** |πi| = π ≈ 3.14 > 1, so πi lies outside γ.

**Step 4: Apply the Cauchy-Goursat theorem.** The integrand is analytic in the disk |z| < 2, a simply connected domain that contains γ and misses πi. So ∮_γ e^(2z)/(z − πi)³ dz = 0.

**Answer:** ∮_γ e^(2z)/(z − πi)³ dz = 0

**Note:** Problems #2 and #3 are a pair. The integrand is the same; only the radius changes. Always compare |z₀ − centre| with the radius before reaching for the formula. The direction of γ is never needed here: 0 is 0 either way.

- **Trap:** Copying the answer 4πi from #2. Cauchy's formula needs z₀ inside the loop.

### Complex Sequences

#### Professor review: Complex Sequences #1: limit of 1 + 2^(−n) + i/n

**Problem.** Write out the first few terms of the sequence zₙ = 1 + 2⁻ⁿ + i/n (n ≥ 1), and find its limit or state that it diverges.

**The idea:** Real part 1 + 2⁻ⁿ → 1, imaginary part 1/n → 0. Limit 1.

**Step 1: Write out terms.** z₁ = 1 + 1/2 + i = 3/2 + i, z₂ = 1 + 1/4 + i/2 = 5/4 + (1/2) i, z₃ = 1 + 1/8 + i/3 = 9/8 + (1/3) i.

**Step 2: Split into real and imaginary parts.** xₙ = 1 + 2⁻ⁿ and yₙ = 1/n.

**Step 3: Take the two real limits.** 2⁻ⁿ = (1/2)ⁿ → 0, so xₙ → 1. And yₙ = 1/n → 0.

**Step 4: Combine.** Since xₙ → 1 and yₙ → 0, the sequence converges and lim(n→∞) zₙ = 1 + 0i = 1.

**Answer:** z₁ = 3/2 + i, z₂ = 5/4 + (1/2) i, z₃ = 9/8 + (1/3) i; lim(n→∞) zₙ = 1

#### Professor review: Complex Sequences #2: e^(πin) diverges

**Problem.** Write out the first few terms of the sequence zₙ = e^(πin) (n ≥ 1), and find its limit or state that it diverges.

**The idea:** e^(πin) = (e^(πi))ⁿ = (−1)ⁿ. It hops between −1 and 1 forever: diverges.

**Step 1: Write out terms.** By Euler, e^(πin) = cos(πn) + i sin(πn) = (−1)ⁿ. So z₁ = −1, z₂ = 1, z₃ = −1, z₄ = 1.

**Step 2: Split into real and imaginary parts.** xₙ = (−1)ⁿ and yₙ = 0.

**Step 3: Test the real parts.** The odd terms are −1 and the even terms are 1, so the sequence xₙ = (−1)ⁿ has no limit. (In ε language: the two values are a distance 2 apart, so no single number is within ε = 1 of both.)

**Step 4: Conclude.** A complex sequence converges only if its real parts converge. They do not, so {zₙ} diverges.

**Answer:** zₙ = (−1)ⁿ: −1, 1, −1, 1, … The sequence diverges.

**Note:** |zₙ| = 1 for every n, so the moduli converge. That is not enough: the angle πn keeps moving.

- **Trap:** Answering "1" because |zₙ| = 1.
- **Trap:** Confusing it with e^(πi/n) (the next problem), which does converge.

#### Professor review: Complex Sequences #3: limit of e^(πi/n)

**Problem.** Write out the first few terms of the sequence zₙ = e^(πi/n) (n ≥ 1), and find its limit or state that it diverges.

**The idea:** The angle π/n shrinks to 0, so the points slide along the unit circle to e⁰ = 1.

**Step 1: Write out terms.** z₁ = e^(πi) = −1, z₂ = e^(πi/2) = i, z₃ = e^(πi/3) = 1/2 + (√3/2) i, z₄ = e^(πi/4) = √2/2 + (√2/2) i.

**Step 2: Split into real and imaginary parts.** By Euler, zₙ = cos π/n + i sin π/n, so xₙ = cos π/n and yₙ = sin π/n.

**Step 3: Take the two real limits.** π/n → 0, and cos and sin are continuous, so xₙ → cos 0 = 1 and yₙ → sin 0 = 0.

**Step 4: Combine.** lim(n→∞) zₙ = 1 + 0i = 1. (That is e⁰.)

**Answer:** z₁ = −1, z₂ = i, z₃ = 1/2 + (√3/2) i; lim(n→∞) zₙ = e⁰ = 1

### Complex Series

#### Professor review: Complex Series #1: Σ 2in/(n − 2 + i), divergence test

**Problem.** Determine whether the series Σ(n=0 to ∞) 2in/(n − 2 + i) converges or diverges.

**The idea:** Check the terms first. They tend to 2i, not 0, so the series diverges.

**Step 1: Find the limit of the terms.** Divide top and bottom by n: zₙ = 2in/(n − 2 + i) = 2i/(1 + (−2 + i)/n). As n → ∞, (−2 + i)/n → 0, so zₙ → 2i/1 = 2i.

**Step 2: Compare with 0.** lim(n→∞) zₙ = 2i ≠ 0.

**Step 3: Apply the divergence test.** If a series converges, its terms tend to 0. Here they do not, so the series Σ(n=0 to ∞) 2in/(n − 2 + i) diverges.

**Answer:** lim(n→∞) 2in/(n − 2 + i) = 2i ≠ 0, so the series diverges.

**Note:** The n = 0 term is 0, and the denominator n − 2 + i is never 0 (its imaginary part is 1). Neither affects convergence.

- **Trap:** Starting a ratio test. The ratio tends to 1 and tells you nothing; the divergence test finishes in one line.

#### Professor review: Complex Series #2: Σ n/(n!(3i)ⁿ), ratio test

**Problem.** Determine whether the series Σ(n=0 to ∞) n/(n! (3i)ⁿ) converges or diverges.

**The idea:** Factorial and n-th power: ratio test. The ratio is 1/(3n) → 0 < 1, so it converges absolutely.

**Step 1: Set up the ratio.** Let ζₙ = n/(n! (3i)ⁿ). The n = 0 term is 0 and a single zero term does not matter, so take ratios for n ≥ 1: |ζₙ₊₁/ζₙ| = |(n+1)/((n+1)! (3i)ⁿ⁺¹) · (n! (3i)ⁿ)/n|.

**Step 2: Cancel.** n!/((n+1)!) = 1/(n+1) and |(3i)ⁿ/(3i)ⁿ⁺¹| = 1/|3i| = 1/3. So the ratio is (n+1)/n · 1/(n+1) · 1/3 = 1/(3n).

**Step 3: Take the limit.** L = lim(n→∞) 1/(3n) = 0.

**Step 4: Apply the ratio test.** L = 0 < 1, so the series converges absolutely, and therefore converges.

**Answer:** L = lim(n→∞) 1/(3n) = 0 < 1, so the series converges (absolutely).

**Note:** Not asked, but the sum is known: Σ (n wⁿ)/n! = w e^w with w = 1/(3i) = −i/3, so the sum is −(i/3) e^(−i/3) ≈ −0.1091 − 0.3150i.

- **Trap:** Leaving i inside the ratio. Bars remove it: |3i| = 3.
- **Trap:** The n = 0 term is 0; start the ratio at n = 1.

### Power Series

#### Professor review: Power Series #1: radius of Σ (z − 2i)ⁿ/n!

**Problem.** Find the radius of convergence for the power series Σ(n=0 to ∞) (z − 2i)ⁿ/n!.

**The idea:** Ratio test with z left in: |z − 2i|/(n + 1) → 0 for every z. Converges everywhere: ρ = ∞.

**Step 1: Set up the ratio.** The centre is α = 2i and cₙ = 1/n!. |(z − 2i)ⁿ⁺¹/((n+1)!) · n!/(z − 2i)ⁿ| = |z − 2i|/(n + 1).

**Step 2: Take the limit.** For any fixed z, L = lim(n→∞) |z − 2i|/(n + 1) = 0.

**Step 3: Read off the radius.** L = 0 < 1 for every z, so the series converges for all z. The radius of convergence is ρ = ∞.

**Answer:** ρ = ∞

**Note:** This is e^(z − 2i): the exponential series with z − 2i in place of z. It is entire, so there is no singular point to stop the disk.

- **Trap:** Writing ρ = 0 because the limit is 0. L = 0 means it always converges.

#### Professor review: Power Series #2: radius of Σ (z − 1)ⁿ/3ⁿ

**Problem.** Find the radius of convergence for the power series Σ(n=0 to ∞) (z − 1)ⁿ/(3ⁿ).

**The idea:** Ratio test: L = |z − 1|/3 < 1 exactly when |z − 1| < 3. So ρ = 3.

**Step 1: Set up the ratio.** The centre is α = 1 and cₙ = 1/(3ⁿ). |(z − 1)ⁿ⁺¹/(3ⁿ⁺¹) · 3ⁿ/(z − 1)ⁿ| = |z − 1|/3.

**Step 2: Take the limit.** The ratio does not depend on n: L = |z − 1|/3.

**Step 3: Solve L < 1.** |z − 1|/3 < 1 ⟺ |z − 1| < 3. The series converges for |z − 1| < 3 and diverges for |z − 1| > 3, so ρ = 3.

**Answer:** ρ = 3 (converges for |z − 1| < 3)

**Note:** Cross-check: this is a geometric series with ratio u = (z − 1)/3, so it equals 1/(1 − u) = 3/(4 − z) for |u| < 1. The only singular point is z = 4, at distance |4 − 1| = 3 from the centre.

- **Trap:** Answering 1/3. lim|cₙ₊₁/cₙ| = 1/3, and the radius is its reciprocal.

#### Professor review: Power Series #3: series of 1/(z − i) about −i, its radius and derivative

**Problem.** Write out the power series for f(z) = 1/(z − i) centered at z = −i. Use the ratio test to determine the radius of convergence, and compare it to what the theorem says the radius should be. Then, take the derivative of the power series to find the power series for g(z) = −1/(z − i)².

**The idea:** Force 1/(1 − u) with u = (z + i)/(2i). The radius is 2, the distance from −i to the singular point i. Then differentiate term by term.

**Step 1: Force the geometric shape.** Make the centre appear: z − i = (z + i) − 2i = −2i(1 − (z + i)/(2i)). So 1/(z − i) = (−1)/(2i) · 1/(1 − u) with u = (z + i)/(2i).

**Step 2: Write the series.** For |u| < 1, 1/(1 − u) = Σ(n=0 to ∞) uⁿ. Therefore 1/(z − i) = −1/(2i) Σ(n=0 to ∞) (z + i)ⁿ/(2i)ⁿ = −Σ(n=0 to ∞) (z + i)ⁿ/(2i)ⁿ⁺¹. The first terms are −1/(2i) − (z + i)/(2i)² − (z + i)²/(2i)³ − … = i/2 + (z + i)/4 − (i(z + i)²)/8 − …

**Step 3: Ratio test for the radius.** |(z + i)ⁿ⁺¹/(2i)ⁿ⁺² · (2i)ⁿ⁺¹/(z + i)ⁿ| = |z + i|/|2i| = |z + i|/2. This is less than 1 exactly when |z + i| < 2, so ρ = 2.

**Step 4: Compare with the theorem.** f is analytic everywhere except at z = i. The distance from the centre −i to that singular point is |i − (−i)| = |2i| = 2. For a quotient like this one the radius equals that distance, so the radius should be 2. It matches.

**Step 5: Differentiate term by term.** f′(z) = −1/(z − i)² = g(z). Inside the disk, differentiate each term: g(z) = −Σ(n=1 to ∞) (n (z + i)ⁿ⁻¹)/(2i)ⁿ⁺¹, valid for |z + i| < 2. The n = 0 term is a constant, so it drops out.

**Answer:** 1/(z − i) = −Σ(n=0 to ∞) (z+i)ⁿ/(2i)ⁿ⁺¹, ρ = 2 = |i − (−i)|; −1/(z−i)² = −Σ(n=1 to ∞) (n (z+i)ⁿ⁻¹)/(2i)ⁿ⁺¹

**Note:** Reindexed, the derivative series is −Σ(m=0 to ∞) ((m + 1)(z + i)ᵐ)/(2i)ᵐ⁺². Either form is fine. Quick check at the centre: the series for f gives −1/(2i) = i/2, and f(−i) = 1/(−2i) = i/2.

- **Trap:** Expanding in powers of z instead of (z + i).
- **Trap:** Losing the overall minus sign.
- **Trap:** Starting the derivative series at n = 0.

### Complex Exponential & Logarithm

#### Professor review: Complex Exponential & Logarithm #1: e^(2 − iπ/3) in Cartesian form

**Problem.** Evaluate e^(2 − iπ/3), writing your final answer in Cartesian form x + iy.

**The idea:** Peel: e²·e^(−iπ/3). Modulus e², angle −π/3.

**Step 1: Split the exponent.** e^(2 − iπ/3) = e² e^(−iπ/3), using e^(a + b) = e^a e^b.

**Step 2: Use Euler.** e^(−iπ/3) = cos(−π/3) + i sin(−π/3) = cos π/3 − i sin π/3 = 1/2 − i √3/2.

**Step 3: Multiply.** e^(2 − iπ/3) = e²(1/2 − i √3/2) = e²/2 − i e²√3/2, about 3.6945 − 6.3991i.

**Answer:** e²/2 − i e²√3/2

- **Trap:** Forgetting e².
- **Trap:** The sign: sin(−π/3) = −√3/2, so the imaginary part is negative.

#### Professor review: Complex Exponential & Logarithm #2: Log(−√3 + i)

**Problem.** Evaluate Log(−√3 + i), writing your final answer in Cartesian form x + iy.

**The idea:** Modulus 2. Quadrant II with reference angle π/6, so Arg = 5π/6.

**Step 1: Modulus.** |−√3 + i| = √((√3)² + 1²) = √4 = 2.

**Step 2: Reference angle.** tan θ_ref = |y|/|x| = 1/√3, so θ_ref = π/6.

**Step 3: Quadrant correction.** x = −√3 < 0 and y = 1 > 0: quadrant II. So Arg z = π − π/6 = 5π/6, which is in (−π, π].

**Step 4: Write Log.** Log(−√3 + i) = ln 2 + i 5π/6, about 0.6931 + 2.6180i.

**Answer:** ln 2 + i 5π/6

- **Trap:** A calculator gives arctan(1/(−√3)) = −π/6, which is quadrant IV. Add π.
- **Trap:** Adding + 2kπ. Capital Log has one value.

#### Professor review: Complex Exponential & Logarithm #3: exp(Log(2i) + iπ/4)

**Problem.** Evaluate exp(Log(2i) + iπ/4), writing your final answer in Cartesian form x + iy.

**The idea:** Peel the sum in the exponent into a product; exp undoes Log.

**Step 1: Split the exponent.** Use exp(a + b) = exp(a) exp(b): exp(Log(2i) + iπ/4) = exp(Log(2i)) · e^(iπ/4).

**Step 2: Cancel exp against Log.** e^(Log z) = z for every z ≠ 0, so the first factor is 2i.

**Step 3: Use Euler and multiply.** e^(iπ/4) = √2/2 + i√2/2, so 2i(√2/2 + i√2/2) = i√2 + i²√2 = −√2 + i√2.

**Answer:** −√2 + i√2

**Note:** Polar check: 2i = 2e^(iπ/2), and multiplying by e^(iπ/4) turns it to 2e^(i3π/4), which is −√2 + i√2.

- **Trap:** Computing Log(2i) = ln 2 + iπ/2 first is fine but slower. Do not then forget to exponentiate.

### Complex Mappings

#### Professor review: Complex Mappings #1: image of a rectangle under e^z

**Problem.** Determine and sketch the image of the rectangular region 0 ≤ x ≤ ln(2), 0 ≤ y ≤ π/2 under the exponential mapping w = e^z.

**The idea:** x becomes the modulus, y becomes the angle: 1 ≤ |w| ≤ 2 and 0 ≤ Arg w ≤ π/2. A quarter of an annulus in the first quadrant.

**Step 1: Write w in polar form.** w = e^(x + iy) = e^x e^(iy), so |w| = e^x and arg w = y.

**Step 2: Map the x-range to a modulus range.** e^t is strictly increasing, so 0 ≤ x ≤ ln 2 gives e⁰ ≤ e^x ≤ e^(ln 2), that is 1 ≤ |w| ≤ 2.

**Step 3: Map the y-range to an angle range.** 0 ≤ y ≤ π/2 gives 0 ≤ Arg w ≤ π/2: the first quadrant, axes included.

**Step 4: Describe and sketch.** The image is {w: 1 ≤ |w| ≤ 2, 0 ≤ Arg w ≤ π/2}: the quarter annulus in the first quadrant between the circles of radius 1 and 2. Edges: the left side x = 0 goes to the arc |w| = 1; the right side x = ln 2 goes to the arc |w| = 2; the bottom y = 0 goes to the real segment [1, 2]; the top y = π/2 goes to the imaginary segment from i to 2i. Corners: 0 ↦ 1, ln 2 ↦ 2, ln 2 + iπ/2 ↦ 2i, iπ/2 ↦ i. Every point of the quarter annulus is hit: w = ρe^(iφ) comes from z = ln ρ + iφ.

**Answer:** {w: 1 ≤ |w| ≤ 2, 0 ≤ Arg w ≤ π/2}

- **Trap:** Drawing a rectangle in the w-plane.
- **Trap:** Using |w| = x instead of |w| = e^x.

#### Professor review: Complex Mappings #2: image of the right half-plane under Log

**Problem.** Determine and sketch the image of the right half-plane Re(z) > 0 under the principal logarithm mapping w = Log(z).

**The idea:** In polar terms the half-plane is r > 0, −π/2 < θ < π/2. Log sends r to u = ln r (all reals) and θ to v: the strip −π/2 < v < π/2.

**Step 1: Describe the region in polar form.** Re z > 0 is the set of z = re^(iθ) with r > 0 and −π/2 < θ < π/2, where θ = Arg z.

**Step 2: Apply Log.** w = Log z = ln r + iθ, so u = ln r and v = θ.

**Step 3: Translate the ranges.** As r runs over (0, ∞), u = ln r runs over all real numbers. And v = θ runs over −π/2 < v < π/2.

**Step 4: Describe and sketch.** The image is the infinite horizontal strip {u + iv: −π/2 < v < π/2}, with dashed edges v = ±π/2 (not included). Each ray from 0 at angle θ goes to the horizontal line v = θ; the positive real axis goes to the real axis; each half circle |z| = r goes to a vertical segment u = ln r. Every point of the strip is hit: w = u + iv comes from z = e^u e^(iv), which has Re z = e^u cos v > 0.

**Answer:** {w = u + iv: −π/2 < v < π/2} (all real u)

- **Trap:** Stopping at u > 0. ln r is negative for 0 < r < 1, so u takes every real value.
- **Trap:** Including the edges. Re z > 0 is strict, so v = ±π/2 are left out.

### Proofs

#### Professor review: Proofs #1: ML bound, |∮ (z + 1) dz| ≤ 4π

**Problem.** Show that |∮_γ (z + 1) dz| ≤ 4π when γ is the closed unit circle.

**The idea:** Bound the integrand by 2 on the circle, the circle has length 2π, multiply.

**Step 1: Bound the integrand.** On the unit circle |z| = 1. By the triangle inequality, for every z on γ: |z + 1| ≤ |z| + 1 = 1 + 1 = 2. Thus we can take M = 2.

**Step 2: Find the arc length.** The unit circle has radius r = 1, so its circumference is L = 2π(1) = 2π.

**Step 3: Apply the ML estimate.** |∮_γ (z + 1) dz| ≤ ML = 2 · 2π = 4π.

**Answer:** |∮_γ (z+1) dz| ≤ ML = 2 · 2π = 4π

**Note:** The integral itself is 0 (z + 1 is entire, Cauchy-Goursat). A bound does not have to be tight.

#### Professor review: Proofs #2: Liouville, 1/(x² + y² + 1) + 2i is not analytic

**Problem.** Show that the function given by f(x + iy) = 1/(x² + y² + 1) + 2i is not analytic using Liouville’s Theorem.

**The idea:** f is bounded by 3 everywhere but takes two different values. A bounded entire function is constant, so f cannot be entire.

**Step 1: Show f is bounded.** For every z = x + iy, x² + y² + 1 ≥ 1, so 0 < 1/(x² + y² + 1) ≤ 1. By the triangle inequality, |f(z)| ≤ |1/(x² + y² + 1)| + |2i| ≤ 1 + 2 = 3. So |f(z)| ≤ 3 on the whole plane.

**Step 2: Show f is not constant.** f(0) = 1/(0 + 0 + 1) + 2i = 1 + 2i and f(1) = 1/(1 + 0 + 1) + 2i = 1/2 + 2i. These are different, so f is not constant.

**Step 3: Apply Liouville’s theorem.** Suppose f were analytic on all of ℂ, that is, entire. By Step 1 it is bounded, so by Liouville's theorem f would be constant.

**Step 4: Contradiction.** That contradicts Step 2. Therefore f is not entire: f is not analytic.

**Answer:** |f(z)| ≤ 3 for all z, f(0) = 1 + 2i ≠ 1/2 + 2i = f(1) ⇒ f is not entire.

**Note:** Liouville gives "not analytic on the whole plane". In fact this f is analytic nowhere: u = 1/(x² + y² + 1), v = 2, and Cauchy-Riemann needs u_x = v_y = 0 and u_y = −v_x = 0, which holds only at z = 0. That is a different proof; the question asks for Liouville.

- **Trap:** Forgetting Step 2. Without "not constant" there is no contradiction.
- **Trap:** Bounding by 1 + 2i. A bound is a real number: |2i| = 2.

#### Professor review: Proofs #3: radius of Σ cₙ z²ⁿ is √R

**Problem.** Suppose a power series f(z) = Σ(n=0 to ∞) cₙ zⁿ has a known radius of convergence R. Prove that the composed power series Σ(n=0 to ∞) cₙ z²ⁿ has a radius of convergence of √R.

**The idea:** Method 1: rename w = z². The new series is the old one evaluated at w, so it converges when |z|² < R and diverges when |z|² > R. Method 2 (the professor’s ratio test): L = |z|²/R, and L < 1 exactly when |z| < √R.

**Step 1: State what the radius R means.** Since Σ cₙ wⁿ has radius of convergence R, it converges for every w with |w| < R and diverges for every w with |w| > R.

**Step 2: Rename.** Σ(n=0 to ∞) cₙ z²ⁿ = Σ(n=0 to ∞) cₙ (z²)ⁿ. This is the original series evaluated at w = z², and |w| = |z²| = |z|².

**Step 3: Translate the two conditions.** Squaring is strictly increasing on nonnegative reals, so |z| < √R ⟺ |z|² < R and |z| > √R ⟺ |z|² > R. Hence: if |z| < √R then |w| < R and the series converges; if |z| > √R then |w| > R and the series diverges.

**Step 4: Conclude.** Σ cₙ z²ⁿ converges inside the disk |z| < √R and diverges outside it. That is exactly what it means for its radius of convergence to be √R.

**Step 5: Method 2, the ratio test: set up the ratio.** (Use this when the radius comes from the ratio test, as in class: lim|cₙ₊₁/cₙ| = 1/R.) The terms of the new series are ζₙ = cₙ z²ⁿ. For z ≠ 0: |ζₙ₊₁/ζₙ| = |(cₙ₊₁ z²ⁿ⁺²)/(cₙ z²ⁿ)| = |cₙ₊₁/cₙ| |z|².

**Step 6: Method 2: take the limit.** L = lim(n→∞) |ζₙ₊₁/ζₙ| = |z|²/R.

**Step 7: Method 2: solve L < 1 and L > 1.** By the ratio test the series converges when L < 1, that is |z|² < R, that is |z| < √R. It diverges when L > 1, that is |z| > √R. So the radius of convergence is √R.

**Answer:** Σ cₙ z²ⁿ = Σ cₙ (z²)ⁿ converges for |z|² < R and diverges for |z|² > R, so its radius is √R. Ratio test: L = |z|²/R < 1 ⟺ |z| < √R.

**Note:** Either method is a complete answer; write one. Steps 1 to 4 are Method 1 (rename). Steps 5 to 7 are Method 2, the ratio-test version in the professor's style. In Method 2 the ratio is taken between consecutive nonzero **terms** ζₙ = cₙ z²ⁿ, so it is |z|²/R, not |z|/R. Method 2 is valid when lim|cₙ₊₁/cₙ| = 1/R exists. Method 1 needs no such limit and also covers R = 0 and R = ∞.

- **Trap:** Proving only "converges for |z| < √R". A radius needs the divergence half too.
- **Trap:** Getting R²: |z|² < R solves to |z| < √R.
- **Trap:** In the ratio test, writing z²ⁿ⁺¹/z²ⁿ. The next term has z^(2(n+1)) = z²ⁿ⁺², so the ratio carries |z|².

#### Professor review: Proofs #4: Σ cₙ 3ⁿ diverges for the series of 1/(z − (2 + i))

**Problem.** Let f(z) = Σ(n=0 to ∞) cₙ zⁿ be a power series representation of f(z) = 1/(z − (2 + i)). Prove that the series Σ(n=0 to ∞) cₙ 3ⁿ does not converge.

**The idea:** Σ cₙ3ⁿ is the series at z = 3. f is not analytic at 2 + i, at distance √5 from the centre 0, so ρ ≤ √5 < 3: z = 3 is outside the disk. Method 2: |cₙ3ⁿ| = 3ⁿ/√5ⁿ⁺¹ → ∞.

**Step 1: Bound the radius.** Let ρ be the radius of convergence of Σ cₙ zⁿ. A power series is analytic at every point inside its disk of convergence |z| < ρ, and equals f there. But f is not analytic at z = 2 + i (the denominator is 0 there and |f(z)| → ∞; this is the professor's "nearest discontinuity"). So 2 + i is not inside the disk: ρ ≤ |2 + i| = √(4 + 1) = √5.

**Step 2: Locate z = 3.** Σ cₙ 3ⁿ is the power series evaluated at z = 3, and |3| = 3 > √5 ≥ ρ (since 9 > 5). So z = 3 lies outside the disk of convergence.

**Step 3: Conclude.** A power series diverges at every point with |z| > ρ. Therefore Σ(n=0 to ∞) cₙ 3ⁿ does not converge.

**Also on the site:** Method 2 (explicit coefficients): find the coefficients; Method 2: take the modulus of the terms; Method 2: show the terms do not tend to 0; Method 2: apply the divergence test.

**Answer:** ρ ≤ |2 + i| = √5 < 3 = |3|, so z = 3 is outside the disk of convergence and Σ cₙ 3ⁿ diverges. (Method 2: |cₙ 3ⁿ| = (1/√5) (3/√5)ⁿ → ∞.)

**Note:** Steps 1 to 3 are the whole proof and use only the half proved in class: the radius cannot be larger than the distance to a point where f is not analytic. You never need the coefficients. Steps 4 to 7 are a second, independent proof (Method 2): with the coefficients of Method 2 the ratio test gives ρ = √5 exactly, and the terms cₙ 3ⁿ do not tend to 0.

- **Trap:** Saying "f(3) = 1/(1 − i) exists, so the series converges". The function is fine at 3; the **series about 0** does not reach that far.
- **Trap:** Comparing 3 with |2 + i| computed as 2 + 1 = 3. The modulus is √5.

#### Professor review: Proofs #5: ∫_C 1 dz = z₁ − z₀ by the parameterization formula

**Problem.** Let C be any smooth contour defined by a parameterization z(t) for a ≤ t ≤ b, starting at z₀ = z(a) and ending at z₁ = z(b). Use the parameterization formula for a contour integral to prove that ∫_C 1 dz = z₁ − z₀.

**The idea:** With f = 1 the formula gives ∫ z′(t) dt, and the integral of a derivative is end minus start.

**Step 1: Apply the parameterization formula.** With f(z) = 1, which is continuous on C: ∫_C 1 dz = ∫[a to b] 1 · z′(t) dt = ∫[a to b] z′(t) dt.

**Step 2: Split into real and imaginary parts.** Write z(t) = x(t) + iy(t), so z′(t) = x′(t) + iy′(t) and ∫[a to b] z′(t) dt = ∫[a to b] x′(t) dt + i ∫[a to b] y′(t) dt.

**Step 3: Use the Fundamental Theorem of Calculus.** C is smooth, so x′ and y′ are continuous, and the real fundamental theorem gives ∫[a to b] x′(t) dt = x(b) − x(a) and ∫[a to b] y′(t) dt = y(b) − y(a).

**Step 4: Recombine.** ∫_C 1 dz = (x(b) − x(a)) + i(y(b) − y(a)) = (x(b) + iy(b)) − (x(a) + iy(a)) = z(b) − z(a) = z₁ − z₀.

**Answer:** ∫_C 1 dz = ∫[a to b] z′(t) dt = z(b) − z(a) = z₁ − z₀

**Note:** Short version, as on the board: ∫_C 1 dz = ∫[a to b] z′(t) dt = z(b) − z(a) by the fundamental theorem for complex-valued functions of t (if F′(t) = f(t) then ∫[a to b] f(t) dt = F(b) − F(a); here F = z). Steps 2 to 4 are the justification of that theorem, done by splitting into x and y. Meaning: adding up all the small steps Δz of a walk gives the net displacement. For a closed contour z₁ = z₀ and the integral is 0. If C is made of several smooth pieces, do this on each piece and the middle endpoints cancel.

- **Trap:** Dropping z′(t) and getting b − a.
- **Trap:** Picking a specific curve. The proof must work for any z(t).

## Homework, lecture examples and extra practice, worked

Grouped by place on the map. Homework problems carry the traps that came up in tutoring.

### More worked problems: Sequences (4.1, 4.2)

#### HW 4.1 #3: the conjugates of a convergent sequence converge

**Problem.** Suppose that lim(n→∞) zₙ = z₀. Show that lim(n→∞) conj(zₙ) = z̄₀.

**The idea:** Conjugation is a mirror: it does not change distances. |z̄ₙ − z̄₀| = |zₙ − z₀|, so the same N works.

**Step 1: Let ε be given.** Let ε > 0 be given. We want an N such that |conj(zₙ) − z̄₀| < ε whenever n > N.

**Step 2: Use the hypothesis.** Since lim zₙ = z₀, there is a positive integer N_ε such that |zₙ − z₀| < ε whenever n > N_ε.

**Step 3: The chain.** The conjugate of a difference is the difference of the conjugates, and |w̄| = |w|. So for n > N_ε: |conj(zₙ) − z̄₀| = |conj(zₙ − z₀)| = |zₙ − z₀| < ε.

**Step 4: Conclude.** So |conj(zₙ) − z̄₀| < ε whenever n > N_ε. By Definition 4.1.1, lim(n→∞) conj(zₙ) = z̄₀.

**Answer:** |conj(zₙ) − z̄₀| = |conj(zₙ − z₀)| = |zₙ − z₀| < ε for n > N_ε

**Note:** Second way, by parts (Theorem 4.1.4): if zₙ = xₙ + iyₙ → x₀ + iy₀, then xₙ → x₀ and yₙ → y₀, so −yₙ → −y₀, and conj(zₙ) = xₙ − iyₙ → x₀ − iy₀. Why |w̄| = |w|: √(a² + (−b)²) = √(a² + b²).

- **Trap:** Looking for a new N. The distances are equal, so the N_ε of the hypothesis works as it is.
- **Trap:** Using the two facts without naming them: conj(z − w) = z̄ − w̄ and |w̄| = |w|.
- **Trap:** Reversing hypothesis and conclusion: you are given zₙ → z₀.

#### HW 4.1 #13: proof of Theorem 4.1.4, whole ⇒ parts

**Problem.** Complete the proof of Theorem 4.1.4 (book: Theorem 4.1). In other words, suppose that lim(n→∞) zₙ = ζ, where zₙ = xₙ + iyₙ and ζ = u + iv. Prove that lim(n→∞) yₙ = v.

**The idea:** yₙ − v is the imaginary part of zₙ − ζ, and a leg is no longer than the hypotenuse. The same N works.

**Step 1: Let ε be given.** Let ε > 0 be given. We want an N such that |yₙ − v| < ε whenever n > N.

**Step 2: Use the hypothesis.** Since lim zₙ = ζ, there is a positive integer N_ε such that |zₙ − ζ| < ε whenever n > N_ε.

**Step 3: The chain.** zₙ − ζ = (xₙ − u) + i(yₙ − v), so Im(zₙ − ζ) = yₙ − v. A leg of a right triangle is no longer than its hypotenuse, |Im w| ≤ |w|. So for n > N_ε: |yₙ − v| = |Im(zₙ − ζ)| ≤ |zₙ − ζ| < ε.

**Step 4: Conclude.** So |yₙ − v| < ε whenever n > N_ε. By the definition of the limit, lim(n→∞) yₙ = v.

**Answer:** |yₙ − v| = |Im(zₙ − ζ)| ≤ |zₙ − ζ| < ε for n > N_ε

**Note:** This fills the "similarly" in the book's proof, which does the real part. Why |Im w| ≤ |w|: for w = a + ib, |b| = √(b²) ≤ √(a² + b²).

- **Trap:** Splitting into ε/2 pieces. That belongs to the other direction (parts ⇒ whole). Here a single N does it.
- **Trap:** Reversing hypothesis and conclusion: you are given zₙ → ζ and must prove yₙ → v.
- **Trap:** Calling |Im w| ≤ |w| the triangle inequality. It is leg ≤ hypotenuse.

#### HW 4.2 #3: Newton’s method for a degree 1 polynomial

**Problem.** Prove that Newton’s method always works for polynomials having degree 1 (functions of the form f(z) = az + b, where a ≠ 0). How many iterations are necessary before Newton’s method produces the solution z = −b/a to f(z) = 0?

**The idea:** Write the Newton step and plug in. The z cancels: N(z) = −b/a for every start. One iteration.

**Step 1: Write the definition.** Newton's method iterates N(z) = z − f(z)/f′(z): zₖ₊₁ = N(zₖ).

**Step 2: Plug in.** For f(z) = az + b, f′(z) = a ≠ 0. So N(z) = z − (az + b)/a = z − z − b/a = −b/a.

**Step 3: Conclude.** N(z₀) = −b/a for every starting point z₀, and N(−b/a) = −b/a. So z₁ = z₂ = … = −b/a: the sequence converges to the root, and one iteration is enough.

**Answer:** N(z) = z − (az + b)/a = −b/a for every z: one iteration.

**Note:** Picture: Newton's method follows the tangent line to where it crosses zero. For a line, the tangent line is the line itself.

#### HW 4.2 #4: iterates of z² (inside, outside and on the unit circle)

**Problem.** Consider the function f₀(z) = z² and an initial point z₀. Let {zₖ} be the sequence of iterates of z₀ generated by f₀. (a) Show that, if |z₀| < 1, the sequence {zₖ} converges to 0. (b) Show that, if |z₀| > 1, the sequence {zₖ} is unbounded. (c) Show that, if |z₀| = 1, the sequence {zₖ} either converges to 1 or oscillates around the unit circle. Give a simple criterion that you can apply to z₀ that will reveal which of these two paths {zₖ} takes.

**The idea:** zₖ = z₀^(2ᵏ). Take the modulus: |zₖ| = |z₀|^(2ᵏ). On the unit circle the angle doubles each step.

**Step 1: Find a formula for zₖ.** z₁ = z₀², z₂ = z₁² = z₀⁴, and in general zₖ = z₀^(2ᵏ). Taking the modulus, |zₖ| = |z₀|^(2ᵏ), because |zw| = |z||w|.

**Step 2: (a) |z₀| < 1.** |zₖ − 0| = |z₀|^(2ᵏ) → 0, since rᵐ → 0 for a real 0 ≤ r < 1 and 2ᵏ → ∞. So zₖ → 0.

**Step 3: (b) |z₀| > 1.** |zₖ| = |z₀|^(2ᵏ) → ∞, so no R has |zₖ| < R for all large k: the sequence is unbounded (and so it diverges).

**Step 4: (c) |z₀| = 1.** |zₖ| = 1^(2ᵏ) = 1: every iterate stays on the unit circle. Write z₀ = e^(iθ); then zₖ = e^(i2ᵏθ): the angle doubles each step. If z₀^(2ⁿ) = 1 for some n, then zₙ = 1 and every later iterate is 1² = 1: the sequence converges to 1. Otherwise it never lands on 1, and it cannot converge: a limit L would satisfy L = L² with |L| = 1, so L = 1, but near 1 squaring doubles the small angle and pushes the point away. So it keeps moving around the circle.

**Step 5: The criterion.** {zₖ} converges to 1 if and only if z₀ is a 2ⁿ-th root of unity for some n ≥ 0, that is, z₀ = e^(2πi m/2ⁿ).

**Answer:** |zₖ| = |z₀|^(2ᵏ): → 0 (|z₀| < 1), → ∞ (|z₀| > 1), = 1 (|z₀| = 1); zₖ → 1 ⟺ z₀^(2ⁿ) = 1 for some n.

**Note:** The only way to arrive at 1 is to land on it exactly, and that happens exactly for the 2ⁿ-th roots of unity.

#### HW 4.2 #5: the Julia set of z² − 2 is connected

**Problem.** Show that the Julia set for f₋₂(z) is connected.

**The idea:** Theorem 4.2.11: the Julia set for f_c is connected exactly when the orbit of 0 is bounded. For c = −2 the orbit is 0, −2, 2, 2, 2, …

**Step 1: State the tool.** Here f_c(z) = z² + c, so f₋₂(z) = z² − 2. Theorem 4.2.11: the Julia set for f_c is connected if and only if the orbit of 0 is bounded (that is, 0 ∈ K_c).

**Step 2: Compute the orbit of 0.** z₀ = 0. z₁ = f₋₂(0) = 0² − 2 = −2. z₂ = f₋₂(−2) = 4 − 2 = 2. z₃ = f₋₂(2) = 4 − 2 = 2. Since f₋₂(2) = 2, every later iterate is 2.

**Step 3: Check it is bounded.** The orbit is {0, −2, 2, 2, 2, …}. Every term has |zₖ| ≤ 2, so the orbit is bounded.

**Step 4: Conclude.** By Theorem 4.2.11, the Julia set for f₋₂ is connected.

**Answer:** The orbit of 0 under f₋₂(z) = z² − 2 is {0, −2, 2, 2, 2, …}, bounded by 2; so the Julia set is connected (Theorem 4.2.11).

**Note:** 2 is a fixed point of f₋₂: 2² − 2 = 2. The same computation shows c = −2 is in the Mandelbrot set. (The book's printed solution says "under f₂"; it means f₋₂.)

- **Trap:** Iterating z² + 2. The subscript is c = −2, so f₋₂(z) = z² − 2.
- **Trap:** Starting the orbit at some other point. The theorem is about the orbit of 0.
- **Trap:** Stopping after "−2, 2" without saying why it stays bounded: 2 is a fixed point.

#### Lecture example: limit of (√n + i(n + 1))/n

**Problem.** Find lim(n→∞) (√n + i(n + 1))/n.

**The idea:** Split the fraction: √n/n → 0 and (n + 1)/n → 1. Limit i.

**Steps in outline:** (1) Split into real and imaginary parts; (2) Take the two real limits; (3) Combine. Full steps: the site's problem bank.

**Answer:** i

#### Lecture proof: zⁿ → 0 when |z| < 1

**Problem.** Prove that if |z| < 1 then lim(n→∞) zⁿ = 0.

**The idea:** Take the modulus: |zⁿ − 0| = |z|ⁿ = rⁿ, a real geometric sequence with ratio below 1.

**Step 1: Write z in polar form.** Write z = re^(iθ) with r = |z| < 1. Then zⁿ = rⁿ e^(inθ), so |zⁿ| = rⁿ.

**Step 2: Take the real limit.** r is a real number with 0 ≤ r < 1, so lim(n→∞) |zⁿ| = lim(n→∞) rⁿ = 0.

**Step 3: Conclude.** |zⁿ − 0| = |zⁿ| → 0, and if lim |zⁿ| = 0 then lim zⁿ = 0. So lim(n→∞) zⁿ = 0.

**Answer:** |zⁿ − 0| = |z|ⁿ → 0 since 0 ≤ |z| < 1, so zⁿ → 0.

#### Practice: the other half of Theorem 4.1.4

**Problem.** Let zₙ = xₙ + iyₙ and ζ = u + iv. Suppose lim(n→∞) xₙ = u and lim(n→∞) yₙ = v. Prove that lim(n→∞) zₙ = ζ.

**The idea:** Parts to whole: give each part ε/2, take the larger N, and join with the triangle inequality.

**Step 1: Let ε be given.** Let ε > 0 be given. We want an N such that |zₙ − ζ| < ε whenever n > N.

**Step 2: Use the hypotheses.** Since xₙ → u, there is an N₁ with |xₙ − u| < ε/2 whenever n > N₁. Since yₙ → v, there is an N₂ with |yₙ − v| < ε/2 whenever n > N₂. Let N = max{N₁, N₂}.

**Step 3: The chain.** For n > N: |zₙ − ζ| = |(xₙ − u) + i(yₙ − v)| ≤ |xₙ − u| + |i(yₙ − v)| = |xₙ − u| + |yₙ − v| < ε/2 + ε/2 = ε.

**Step 4: Conclude.** So |zₙ − ζ| < ε whenever n > N: lim(n→∞) zₙ = ζ.

**Answer:** |zₙ − ζ| ≤ |xₙ − u| + |yₙ − v| < ε/2 + ε/2 = ε for n > max{N₁, N₂}

**Note:** Compare with HW 4.1 #13, the opposite direction. There: one N, leg ≤ hypotenuse. Here: two N's, ε/2 each, triangle inequality.

- **Trap:** Using one of N₁, N₂ instead of the larger. Past the larger, both estimates hold.
- **Trap:** |i(yₙ − v)| = |i||yₙ − v| = |yₙ − v|: say it.

#### Like HW6: 4.1 #1c: limit of (n² + i2ⁿ)/2ⁿ

**Problem.** Find the following limit: lim(n→∞) (n² + i2ⁿ)/(2ⁿ).

**The idea:** Split the fraction: n²/2ⁿ + i. The real part goes to 0 (an exponential beats a power), the imaginary part is exactly 1.

**Steps in outline:** (1) Split into real and imaginary parts; (2) Limit of the real part; (3) Limit of the imaginary part; (4) Glue. Full steps: the site's problem bank.

**Answer:** i

#### Like HW6: 4.1 #7: ((1 + i)/√2)ⁿ has no limit

**Problem.** Does lim(n→∞) ((1+i)/√2)ⁿ exist? Why or why not?

**The idea:** The base is e^(iπ/4): modulus 1, angle π/4. Its powers walk around the unit circle in eight steps for ever.

**Steps in outline:** (1) Write the base in polar form; (2) Take the power; (3) Find two subsequences; (4) Conclude. Full steps: the site's problem bank.

**Answer:** No: zₙ = e^(inπ/4) cycles through the eight 8th roots of unity; z₈ₖ = 1, z₈ₖ₊₄ = −1.

#### Like HW6: 4.2 #9: c in the Mandelbrot set with −c outside

**Problem.** Find a value for c that is in the Mandelbrot set such that its negative, −c, is not in the Mandelbrot set.

**The idea:** c is in the Mandelbrot set when the orbit of 0 under z² + c is bounded. Try c = −2 (orbit 0, −2, 2, 2, …) and −c = 2 (orbit 0, 2, 6, 38, …).

**Steps in outline:** (1) Write the definition; (2) c = −2 is in M; (3) −c = 2 is not in M; (4) Conclude. Full steps: the site's problem bank.

**Answer:** c = −2: orbit 0, −2, 2, 2, … (bounded); −c = 2: orbit 0, 2, 6, 38, 1446, … (unbounded)

#### Practice: an ε-N proof for one sequence

**Problem.** Use Definition 4.1.1 to prove that lim(n→∞) (n + i)/n = 1.

**The idea:** The distance to the limit is |zₙ − 1| = |i/n| = 1/n. Make 1/n smaller than ε by taking n past 1/ε.

**Step 1: Let ε be given.** Let ε > 0 be given.

**Step 2: Simplify the distance.** |zₙ − 1| = |(n + i)/n − 1| = |i/n| = |i|/n = 1/n.

**Step 3: Choose N.** Choose an integer N ≥ 1/ε.

**Step 4: The chain.** For n > N: |zₙ − 1| = 1/n < 1/N ≤ ε.

**Step 5: Conclude.** So |zₙ − 1| < ε whenever n > N. By Definition 4.1.1, lim(n→∞) (n + i)/n = 1.

**Answer:** |zₙ − 1| = 1/n < ε whenever n > N ≥ 1/ε

**Note:** This is the ε-N format for a given sequence: simplify the distance until it is a real expression in n, solve "distance < ε" for n on scratch paper, and that tells you N.

- **Trap:** Choosing N before simplifying |zₙ − ζ|. Simplify first; N comes out of the inequality.
- **Trap:** Leaving i inside the bars: |i/n| = 1/n.

#### Practice: proof of Theorem 4.1.8 (convergent implies bounded)

**Problem.** Prove Theorem 4.1.8: if {zₙ} is a convergent sequence, then {zₙ} is bounded.

**The idea:** Use the definition with ε = 1: past N every term is within 1 of the limit. Only finitely many terms come before N.

**Steps in outline:** (1) Use the definition with ε = 1; (2) Bound the tail; (3) Bound the first N terms; (4) Conclude. Full steps: the site's problem bank.

**Answer:** |zₙ| < R = |z₁| + … + |z_N| + 1 + |ζ| for all n

### More worked problems: Series (4.3)

#### HW 4.3 #1b: the geometric series Σ (1/(2 + i))ⁿ

**Problem.** Evaluate Σ(n=0 to ∞) (1/(2+i))ⁿ.

**The idea:** A geometric series with ratio 1/(2 + i). Check that the modulus of the ratio is below 1, then use 1/(1 − z).

**Step 1: Recognize the series.** It is Σ(n=0 to ∞) zⁿ with z = 1/(2 + i).

**Step 2: Check the modulus of the ratio.** |z| = 1/|2 + i| = 1/√5 < 1. So the series converges, by Theorem 4.3.1.

**Step 3: Apply the formula.** Σ(n=0 to ∞) zⁿ = 1/(1 − z) = 1/(1 − 1/(2 + i)) = (2 + i)/((2 + i) − 1) = (2 + i)/(1 + i).

**Step 4: Write as x + iy.** (2 + i)/(1 + i) = ((2 + i)(1 − i))/((1 + i)(1 − i)) = (2 − 2i + i − i²)/2 = (3 − i)/2.

**Answer:** (2 + i)/(1 + i) = 3/2 − (1/2) i

- **Trap:** Skipping the check |z| < 1. The formula 1/(1 − z) is false outside the unit disk.
- **Trap:** |2 + i| = √5, not 3.
- **Trap:** Leaving 1/(1 − 1/(2 + i)) unsimplified: multiply top and bottom by 2 + i first.

#### HW 4.3 #2: Σ (z + i)ⁿ/2ⁿ converges exactly in the disk |z + i| < 2

**Problem.** Show that Σ(n=0 to ∞) (z+i)ⁿ/(2ⁿ) converges for all values of z in the disk D₂(−i) = {z: |z+i| < 2} and diverges if |z+i| > 2.

**The idea:** Rename w = (z + i)/2. The series is the geometric series Σ wⁿ, which converges for |w| < 1 and diverges for |w| ≥ 1.

**Step 1: Rename.** (z + i)ⁿ/(2ⁿ) = ((z + i)/2)ⁿ. Let w = (z + i)/2. The series is Σ(n=0 to ∞) wⁿ.

**Step 2: Quote the geometric series theorem.** Theorem 4.3.1: Σ(n=0 to ∞) wⁿ converges (to 1/(1 − w)) if |w| < 1, and diverges if |w| ≥ 1.

**Step 3: Translate the condition.** |w| = |z + i|/2. So |w| < 1 ⟺ |z + i| < 2, and |w| > 1 ⟺ |z + i| > 2.

**Step 4: Conclude.** If |z + i| < 2 the series converges; if |z + i| > 2 it diverges. Inside the disk its sum is 1/(1 − (z + i)/2) = 2/(2 − i − z).

**Answer:** Σ(n=0 to ∞) ((z+i)/2)ⁿ: geometric with |w| = |z+i|/2; converges ⟺ |z + i| < 2, to 2/(2 − i − z).

**Note:** Second way, the ratio test (Theorem 4.3.7): |ζₙ₊₁/ζₙ| = |z + i|/2 = L; L < 1 converges, L > 1 diverges. The disk is centred at −i because z + i = z − (−i), and the radius of convergence is 2. On the circle |z + i| = 2 the series also diverges: every term has modulus 1, so the terms do not tend to 0.

- **Trap:** Centre +i. The series is in powers of z − (−i).
- **Trap:** Proving only the convergence half. The problem also asks for divergence outside.

#### Lecture proof: the geometric series Σ zⁿ = 1/(1 − z)

**Problem.** Prove that Σ(n=0 to ∞) zⁿ converges to 1/(1 − z) when |z| < 1, and diverges when |z| ≥ 1.

**The idea:** Multiply the partial sum by z and subtract: everything in the middle cancels. Then zⁿ → 0.

**Step 1: Write the partial sum.** By definition the series converges to S if Sₙ → S, where Sₙ = 1 + z + z² + … + zⁿ⁻¹.

**Step 2: Multiply by z and subtract.** zSₙ = z + z² + … + zⁿ. Subtracting, Sₙ − zSₙ = 1 − zⁿ. For z ≠ 1, Sₙ = (1 − zⁿ)/(1 − z).

**Step 3: Take the limit when |z| < 1.** If |z| < 1 then |zⁿ| = |z|ⁿ → 0, so zⁿ → 0 and lim(n→∞) Sₙ = (1 − 0)/(1 − z) = 1/(1 − z).

**Step 4: The case |z| ≥ 1.** If |z| ≥ 1 then |zⁿ| = |z|ⁿ ≥ 1, so zⁿ ↛ 0. A series whose terms do not tend to 0 diverges.

**Answer:** Sₙ = (1 − zⁿ)/(1 − z) → (1/(1 − z)) (|z| < 1); |zⁿ| ≥ 1 ⇒ diverges (|z| ≥ 1)

- **Trap:** Dividing by 1 − z without noting z ≠ 1.
- **Trap:** Not justifying zⁿ → 0.

#### Like HW6: 4.1 #5: a telescoping series with sum i

**Problem.** Show that Σ(n=0 to ∞) (1/(n+1+i) − 1/(n+i)) = i.

**The idea:** Write the partial sum. Everything cancels in pairs except the first −1/i and the last 1/(N + 1 + i). And −1/i = i.

**Steps in outline:** (1) Write the definition; (2) Telescope; (3) Simplify; (4) Take the limit; (5) Conclude. Full steps: the site's problem bank.

**Answer:** S_N = 1/(N + 1 + i) − 1/i = i + 1/(N + 1 + i) ⟶ i

#### Like HW6: 4.1 #6: the conjugate of a sum of a series

**Problem.** Suppose that Σ(n=1 to ∞) zₙ = S. Show that Σ(n=1 to ∞) conj(zₙ) = S̄.

**The idea:** A series is the sequence of its partial sums. The partial sums of the new series are the conjugates of the old ones, and Exercise 3 handles conjugates of a convergent sequence.

**Steps in outline:** (1) Write the definition; (2) Partial sums of the new series; (3) Use Exercise 3; (4) Conclude. Full steps: the site's problem bank.

**Answer:** T_N = z̄₁ + … + conj(z_N) = conj(S_N) ⟶ S̄

#### Like HW6: 4.3 #1a: the geometric series Σ (1 + i)ⁿ/2ⁿ

**Problem.** Evaluate Σ(n=0 to ∞) (1+i)ⁿ/(2ⁿ).

**The idea:** A geometric series with ratio (1 + i)/2, of modulus √2/2 < 1. Its sum is 1/(1 − z).

**Steps in outline:** (1) Recognize the series; (2) Check the modulus of the ratio; (3) Apply the formula; (4) Write as x + iy. Full steps: the site's problem bank.

**Answer:** 2/(1 − i) = 1 + i

#### Like HW6: 4.3 #3: Σ (4i)ⁿ/n! converges, ratio test

**Problem.** Is the series Σ(n=0 to ∞) (4i)ⁿ/n! convergent? Why or why not?

**The idea:** A factorial: use the ratio test. The ratio of moduli is 4/(n + 1), which goes to 0.

**Steps in outline:** (1) Name the terms; (2) Form the ratio; (3) Take the limit; (4) Conclude. Full steps: the site's problem bank.

**Answer:** Yes: |ζₙ₊₁|/|ζₙ| = 4/(n + 1) → 0 < 1, so it converges absolutely.

#### Like HW6: 4.3 #5c: the disk where Σ (z − i)ⁿ/(3 + 4i)ⁿ converges

**Problem.** Use the ratio test to find a disk in which the following series converges: Σ(n=0 to ∞) (z−i)ⁿ/(3+4i)ⁿ.

**The idea:** Ratio of consecutive terms: |z − i|/|3 + 4i| = |z − i|/5. It is below 1 exactly in the disk of radius 5 about i.

**Steps in outline:** (1) Name the terms; (2) Form the ratio; (3) Solve L < 1; (4) Name the disk. Full steps: the site's problem bank.

**Answer:** D₅(i) = {z: |z − i| < 5}

#### Practice: proof of Theorem 4.1.17 (terms tend to 0)

**Problem.** Prove Theorem 4.1.17: if Σ(n=1 to ∞) zₙ is a convergent complex series, then lim(n→∞) zₙ = 0.

**The idea:** A term is the difference of two consecutive partial sums: zₙ = Sₙ − Sₙ₋₁. Both partial sums tend to S.

**Steps in outline:** (1) Write the definition; (2) Write a term as a difference; (3) Take the limit. Full steps: the site's problem bank.

**Answer:** zₙ = Sₙ − Sₙ₋₁ → S − S = 0

#### Practice: a series by real and imaginary parts (Theorem 4.1.16)

**Problem.** Find the sum of Σ(n=0 to ∞) (1/(2ⁿ) + i/(3ⁿ)).

**The idea:** Split into the real series Σ 1/2ⁿ and the imaginary series Σ 1/3ⁿ. Each is geometric.

**Steps in outline:** (1) Split into real and imaginary parts; (2) Sum the real parts; (3) Sum the imaginary parts; (4) Recombine. Full steps: the site's problem bank.

**Answer:** 2 + (3/2) i

#### Practice: converges, or converges absolutely?

**Problem.** (a) Show that Σ(n=1 to ∞) iⁿ/n² converges absolutely. (b) Show that Σ(n=1 to ∞) iⁿ/n converges but does not converge absolutely.

**The idea:** Absolute convergence: put bars on the terms and test the real series Σ|zₙ|. Here |iⁿ| = 1. For (b) split into real and imaginary parts: two alternating series.

**Steps in outline:** (1) (a) Take the modulus of the terms; (2) (b) Not absolutely; (3) (b) Split into real and imaginary parts; (4) (b) Both real series converge. Full steps: the site's problem bank.

**Answer:** (a) Σ |iⁿ/n²| = Σ 1/n² converges: absolutely convergent. (b) converges (to −(1/2) ln 2 + (π/4) i), but Σ 1/n diverges: not absolutely.

#### Practice: negative powers (Corollary 4.3.2)

**Problem.** Find the sum of Σ(n=1 to ∞) (2i)⁻ⁿ.

**The idea:** Corollary 4.3.2: for |z| > 1, Σ z⁻ⁿ (from n = 1) = 1/(z − 1). Here z = 2i and |2i| = 2 > 1.

**Steps in outline:** (1) Check the condition; (2) Substitute; (3) Write it as x + iy. Full steps: the site's problem bank.

**Answer:** 1/(2i − 1) = −1/5 − (2/5) i

### More worked problems: Power series (4.4)

#### HW 4.4 #3a: radius of Σ (−1)ⁿ zⁿ/(2n)!

**Problem.** Find the radius of convergence of g(z) = Σ(n=0 to ∞) (−1)ⁿ zⁿ/((2n)!).

**The idea:** Ratio test. The factorials cancel down to 1/((2n + 2)(2n + 1)), which goes to 0: the series converges for every z.

**Step 1: Name the coefficients.** cₙ = (−1)ⁿ/((2n)!) and the centre is α = 0.

**Step 2: Form the ratio.** |cₙ₊₁/cₙ| = (2n)!/((2n + 2)!) = 1/((2n + 2)(2n + 1)), because (2n + 2)! = (2n + 2)(2n + 1)(2n)!.

**Step 3: Take the limit.** lim(n→∞) 1/((2n + 2)(2n + 1)) = 0.

**Step 4: Read the radius.** By d'Alembert's ratio test (Theorem 4.4.3), ρ = 1/(lim |cₙ₊₁/cₙ|), and ρ = ∞ when the limit is 0. Equivalently, for every z: L = |z| · 0 = 0 < 1. The series converges for all z.

**Answer:** ρ = ∞

**Note:** This series is cos w with w² = z: cos w = Σ (−1)ⁿ w²ⁿ/((2n)!). So g(z) = cos √z, an entire function.

- **Trap:** (2(n + 1))! = (2n + 2)!, which is two factors beyond (2n)!, not one.
- **Trap:** Answering ρ = 0 because "the limit is 0". The radius is the reciprocal of the limit.

#### HW 4.4 #3b: radius of Σ n! zⁿ

**Problem.** Find the radius of convergence of h(z) = Σ(n=0 to ∞) n! zⁿ.

**The idea:** Ratio test. (n + 1)!/n! = n + 1, which goes to infinity: the series converges only at its centre z = 0.

**Step 1: Name the coefficients.** cₙ = n! and the centre is α = 0.

**Step 2: Form the ratio.** |cₙ₊₁/cₙ| = ((n + 1)!)/n! = n + 1.

**Step 3: Take the limit.** lim(n→∞) (n + 1) = ∞.

**Step 4: Read the radius.** By d'Alembert's ratio test (Theorem 4.4.3), ρ = 0 when the limit is ∞. Directly: for z ≠ 0, |((n + 1)! zⁿ⁺¹)/(n! zⁿ)| = (n + 1)|z| → ∞ > 1, so the series diverges. It converges only at z = 0, where it is 1 + 0 + 0 + … = 1.

**Answer:** ρ = 0

**Note:** This is case (i) of Theorem 4.4.1: the set of convergence is the single point z = α. Parts (a) and (b) are the two extremes: 1/((2n)!) shrinks fast enough to beat every zⁿ, and n! grows fast enough to beat every nonzero zⁿ.

- **Trap:** Answering ρ = ∞ because "the limit is infinity". The radius is the reciprocal of the limit.
- **Trap:** Saying the series converges nowhere. Every power series converges at its centre.

#### HW 4.4 #6: converges at 4 − i, diverges at 2 + 3i?

**Problem.** Does there exist a power series Σ(n=0 to ∞) cₙ zⁿ that converges at z₁ = 4 − i and diverges at z₂ = 2 + 3i? Why or why not?

**The idea:** No. Only the distance from the centre matters, and the point where it converges (√17) is farther out than the point where it diverges (√13).

**Step 1: State what the radius means.** Suppose such a series exists, with radius of convergence ρ. The centre is 0. The series converges when |z| < ρ and diverges when |z| > ρ.

**Step 2: Translate the two facts.** It converges at z₁, so z₁ is not outside the disk: |z₁| ≤ ρ. (If |z₁| > ρ it would diverge there.) It diverges at z₂, so z₂ is not inside the disk: |z₂| ≥ ρ. (If |z₂| < ρ it would converge there.)

**Step 3: Compute the distances.** |z₁| = |4 − i| = √(16 + 1) = √17 and |z₂| = |2 + 3i| = √(4 + 9) = √13.

**Step 4: Compare and conclude.** Step 2 gives √17 ≤ ρ ≤ √13, which is impossible because √17 > √13. So no such power series exists.

**Answer:** No: it would need √17 = |z₁| ≤ ρ ≤ |z₂| = √13.

- **Trap:** Thinking direction matters. Only |z − α| does.
- **Trap:** Claiming ρ = |z₁|. Convergence at z₁ only gives ρ ≥ |z₁|.
- **Trap:** Ignoring that z₁ may lie on the boundary circle: that is why the inequalities are ≤ and ≥.

#### Lecture example: Σ n zⁿ, radius and f‴(0)

**Problem.** Let f(z) = Σ(n=0 to ∞) n zⁿ = z + 2z² + 3z³ + 4z⁴ + …. Find the radius of convergence, and find f⁽³⁾(0).

**The idea:** Ratio test: (n + 1)/n · |z| → |z|, so ρ = 1. The coefficient of z³ is c₃ = f‴(0)/3!.

**Steps in outline:** (1) Ratio test; (2) Read off the radius; (3) Use cₖ = f⁽ᵏ⁾(α)/k!. Full steps: the site's problem bank.

**Answer:** ρ = 1, f⁽³⁾(0) = 3 · 3! = 18

#### Like HW7: 4.4 #3d: radius of Σ (n!)² zⁿ/(2n)!

**Problem.** Find the radius of convergence of g(z) = Σ(n=0 to ∞) ((n!)²/((2n)!)) zⁿ.

**The idea:** Ratio test. The factorials cancel to (n + 1)²/((2n + 2)(2n + 1)), which tends to 1/4. So ρ = 4.

**Steps in outline:** (1) Name the coefficients; (2) Form the ratio; (3) Take the limit; (4) Read the radius. Full steps: the site's problem bank.

**Answer:** ρ = 4

#### Like HW7: 4.4 #3g: radius of Σ ((3n + 7)/(4n + 2))ⁿ zⁿ

**Problem.** Find the radius of convergence of g(z) = Σ(n=0 to ∞) ((3n+7)/(4n+2))ⁿ zⁿ.

**The idea:** The coefficient is an n-th power, so use the root test: the n-th root is (3n + 7)/(4n + 2), which tends to 3/4.

**Steps in outline:** (1) Name the coefficients; (2) Take the n-th root; (3) Take the limit; (4) Read the radius. Full steps: the site's problem bank.

**Answer:** ρ = 4/3

#### Like HW7: 4.4 #3j: radius of Σ nⁿ zⁿ/n!

**Problem.** Find the radius of convergence of g(z) = Σ(n=0 to ∞) (nⁿ/n!) zⁿ. (Hint: lim(n→∞) (1+1/n)ⁿ = e.)

**The idea:** Ratio test. After cancelling, the ratio is ((n + 1)/n)ⁿ = (1 + 1/n)ⁿ, which tends to e. So ρ = 1/e.

**Steps in outline:** (1) Name the coefficients; (2) Form the ratio; (3) Take the limit; (4) Read the radius. Full steps: the site's problem bank.

**Answer:** ρ = 1/e

#### Like HW7: 4.4 #12: the series of 1/(1 − z) about i

**Problem.** Show that, for |z−i| < √2, 1/(1−z) = Σ(n=0 to ∞) (z−i)ⁿ/(1−i)ⁿ⁺¹.

**The idea:** Force the centre i into the denominator: 1 − z = (1 − i) − (z − i). Factor out 1 − i and use the geometric series.

**Steps in outline:** (1) Make z − i appear; (2) Factor out 1 − i; (3) Check the condition; (4) Use the geometric series; (5) Conclude. Full steps: the site's problem bank.

**Answer:** 1/(1−z) = 1/(1−i) · 1/(1 − (z−i)/(1−i)) = Σ(n=0 to ∞) (z−i)ⁿ/(1−i)ⁿ⁺¹, |(z−i)/(1−i)| < 1 ⟺ |z − i| < √2

#### Practice: read derivatives off a series (Theorem 4.4.7)

**Problem.** Let f(z) = 1/(1 − z) = Σ(n=0 to ∞) zⁿ for |z| < 1. (a) Find f⁽⁵⁾(0) from the series. (b) Differentiate the series twice and use it to find Σ(n=2 to ∞) n(n − 1)(1/2)ⁿ⁻².

**The idea:** cₖ = f⁽ᵏ⁾(α)/k!, so f⁽ᵏ⁾(α) = k!·cₖ. And inside the disk the derivative of the sum is the sum of the derivatives.

**Steps in outline:** (1) (a) Read the coefficient; (2) (b) Differentiate term by term; (3) (b) Differentiate the closed form; (4) (b) Evaluate at z = 1/2. Full steps: the site's problem bank.

**Answer:** f⁽⁵⁾(0) = 5! = 120, Σ(n=2 to ∞) n(n−1)(1/2)ⁿ⁻² = 2/(1 − 1/2)³ = 16

### More worked problems: e^z (5.1)

#### HW 5.1 #1: why exp(0) = 1 from the definition

**Problem.** Using Definition 5.1.1 (book: Definition 5.1), explain why exp(0) = e⁰ = 1.

**The idea:** Plug z = 0 into the series. Only the n = 0 term survives, and it is 0⁰/0! = 1.

**Step 1: Write the definition.** exp(z) = Σ(n=0 to ∞) zⁿ/n! = 1 + z + z²/2! + z³/3! + …

**Step 2: Plug in z = 0.** exp(0) = 0⁰/0! + 0¹/1! + 0²/2! + …. With the conventions 0⁰ = 1 and 0! = 1 the first term is 1. Every other term is 0ⁿ/n! = 0.

**Step 3: Simplify.** Every partial sum is Sₙ = 1 + 0 + … + 0 = 1, so the series converges to 1.

**Step 4: Conclude.** Therefore exp(0) = 1.

**Answer:** exp(0) = 0⁰/0! + 0 + 0 + … = 1

- **Trap:** Answering "because e⁰ = 1". The question wants it from the series.
- **Trap:** The convention 0⁰ = 1 is what makes the constant term of a power series equal c₀.

#### HW 5.1 #4b: e^(1/2 − iπ/4) as u + iv

**Problem.** Express e^z in the form u + iv for z = 1/2 − iπ/4.

**The idea:** Modulus e^(1/2) = √e, angle −π/4.

**Step 1: Split the exponent.** e^(1/2 − iπ/4) = e^(1/2) e^(−iπ/4) = √e e^(−iπ/4).

**Step 2: Use Euler.** e^(−iπ/4) = cos π/4 − i sin π/4 = √2/2 − i √2/2.

**Step 3: Multiply.** e^z = √e(√2/2 − i √2/2) = √(2e)/2 − i √(2e)/2, about 1.1658 − 1.1658i.

**Answer:** √e(cos π/4 − i sin π/4) = √(2e)/2 − i √(2e)/2

- **Trap:** Forgetting the factor e^x = √e.
- **Trap:** The sign of sin(−π/4): the imaginary part is negative.

#### HW 5.1 #4c: e^(−4 + 5i) as u + iv

**Problem.** Express e^z in the form u + iv for z = −4 + 5i.

**The idea:** Plug into e^x(cos y + i sin y) with x = −4 and y = 5 radians.

**Step 1: Split the exponent.** e^(−4 + 5i) = e⁻⁴ e^(5i).

**Step 2: Use Euler.** e^(5i) = cos 5 + i sin 5. The angle 5 is in radians and is not a special angle, so leave it.

**Step 3: Multiply.** e^(−4+5i) = e⁻⁴ cos 5 + i e⁻⁴ sin 5 ≈ 0.00520 − 0.01756i.

**Answer:** e⁻⁴ cos 5 + i e⁻⁴ sin 5 ≈ 0.00520 − 0.01756i

- **Trap:** A calculator in degree mode. The angle 5 is in radians.

#### HW 5.1 #5b: solve e^z = 2 + 2i

**Problem.** Find all values of z for which e^z = 2 + 2i.

**The idea:** Both sides in polar form, then match modulus with modulus and angle with angle.

**Step 1: Write the left side in polar form.** Let z = x + iy. Then e^z = e^x e^(iy): modulus e^x, angle y.

**Step 2: Write the right side in polar form.** |2 + 2i| = √(4 + 4) = 2√2. The point is in quadrant I with tan θ = 1, so Arg(2 + 2i) = π/4. So 2 + 2i = 2√2 e^(iπ/4).

**Step 3: Match moduli.** e^x = 2√2, so x = ln(2√2) = ln(2^(3/2)) = (3/2) ln 2.

**Step 4: Match angles.** y = π/4 + 2kπ for any integer k.

**Answer:** z = (3/2) ln 2 + i(π/4 + 2kπ), k ∈ ℤ

**Note:** This is exactly log(2 + 2i).

- **Trap:** x = |w| instead of x = ln|w|.
- **Trap:** A quadrant III angle because tan y = 1 there too. Look at the signs of the real and imaginary parts: both positive, quadrant I.

#### HW 5.1 #10: |e^(−z)| < 1 iff Re z > 0

**Problem.** Show that |e^(−z)| < 1 iff Re(z) > 0.

**The idea:** |e^(−z)| = e^(−x). Then e^(−x) < 1 = e⁰ exactly when −x < 0, because e^t is strictly increasing.

**Step 1: Shared computation.** Let z = x + iy. Then |e^(−z)| = |e^(−x)e^(−iy)| = |e^(−x)| |e^(−iy)| = e^(−x), since y is real (so |e^(−iy)| = 1) and e^(−x) > 0.

**Step 2: (⇐) Assume Re z > 0.** If x > 0, then −x < 0, and since e^t is strictly increasing, e^(−x) < e⁰ = 1. So |e^(−z)| < 1.

**Step 3: (⇒) Assume |e^(−z)| < 1.** If e^(−x) < 1 = e⁰, take ln (strictly increasing) to get −x < 0, so x > 0. That is Re z > 0.

**Step 4: Conclude.** Therefore |e^(−z)| < 1 if and only if Re(z) > 0.

**Answer:** |e^(−z)| = e^(−x) < 1 = e⁰ ⟺ −x < 0 ⟺ x > 0

**Note:** "How do I work it backwards?" The key is that e^t and ln t are strictly increasing, so each step is reversible. Say it out loud in the proof whenever you exponentiate or take a log of an inequality.

- **Trap:** Proving only one direction.
- **Trap:** Writing |e^(−iy)| = 1 without saying y is real.

#### HW 5.1 #14a: (exp z)ⁿ = exp(nz) by induction

**Problem.** Let n be a positive integer. Show that (exp z)ⁿ = exp(nz).

**The idea:** Induction on n. Peel one factor of exp z off the power, use the hypothesis, then exp(a)exp(b) = exp(a + b).

**Step 1: Base case.** For n = 1: (exp z)¹ = exp z = exp(1 · z). The statement holds.

**Step 2: Inductive hypothesis.** Assume the statement holds for some k ≥ 1: (exp z)ᵏ = exp(kz).

**Step 3: Inductive step.** (exp z)ᵏ⁺¹ = (exp z)ᵏ · exp z = exp(kz) · exp(z) by the hypothesis. By exp(z₁) exp(z₂) = exp(z₁ + z₂) with z₁ = kz and z₂ = z, this is exp(kz + z) = exp((k+1)z).

**Step 4: Conclude.** By induction, (exp z)ⁿ = exp(nz) for every positive integer n.

**Answer:** (exp z)ᵏ⁺¹ = (exp z)ᵏ exp z = exp(kz) exp(z) = exp((k+1)z)

- **Trap:** The structure of weak induction: base case, assume for one k, prove for k + 1. Do not assume the formula for k + 1.
- **Trap:** Not naming the rule used in the inductive step: Theorem 5.1.2(2).

#### Practice: |e^(iz)| > 1 iff Im z < 0

**Problem.** Show that |e^(iz)| > 1 if and only if Im(z) < 0.

**The idea:** iz = −y + ix, so |e^(iz)| = e^(−y). The i in front does not make the modulus 1, because z is not real.

**Steps in outline:** (1) Shared computation; (2) (⇐) Assume Im z < 0; (3) (⇒) Assume |e^(iz)| > 1; (4) Conclude. Full steps: the site's problem bank.

**Answer:** |e^(iz)| = e^(−y) > 1 = e⁰ ⟺ −y > 0 ⟺ y < 0

#### Practice: e^z maps a horizontal line one-to-one and onto a ray

**Problem.** Show that w = e^z maps the horizontal line A = {x + iπ/4: x ∈ ℝ} one-to-one and onto the ray B = {ρe^(iπ/4): ρ > 0}.

**The idea:** Shared computation e^(x+iπ/4) = e^x e^(iπ/4): modulus e^x > 0, angle π/4. Then three claims.

**Steps in outline:** (1) Shared computation; (2) Into; (3) One-to-one; (4) Onto; (5) Conclude. Full steps: the site's problem bank.

**Answer:** e^(x + iπ/4) = e^x e^(iπ/4): into (ρ = e^x > 0), one−to−one (e^(x₁) = e^(x₂) ⇒ x₁ = x₂), onto (x = ln ρ).

#### Practice: De Moivre’s formula by induction

**Problem.** Let n be a positive integer and θ a real number. Use exp(z₁) exp(z₂) = exp(z₁ + z₂) and Euler’s formula to prove that (cos θ + i sin θ)ⁿ = cos nθ + i sin nθ.

**The idea:** Same proof as (exp z)ⁿ = exp(nz) with z = iθ: peel one factor, use the hypothesis, add exponents.

**Steps in outline:** (1) Base case; (2) Inductive hypothesis; (3) Inductive step; (4) Conclude. Full steps: the site's problem bank.

**Answer:** (cos θ + i sin θ)ᵏ⁺¹ = e^(ikθ)e^(iθ) = e^(i(k+1)θ) = cos(k+1)θ + i sin(k+1)θ

#### Like HW7: 5.1 #4e: e^(1 + i5π/4) in the form u + iv

**Problem.** Express e^z in the form u + iv for z = 1 + i5π/4.

**The idea:** Modulus e¹ = e, angle 5π/4 (quadrant III, both parts negative).

**Steps in outline:** (1) Split the exponent; (2) Use Euler; (3) Multiply. Full steps: the site's problem bank.

**Answer:** e(cos 5π/4 + i sin 5π/4) = −e√2/2 − i e√2/2

#### Like HW7: 5.1 #5c: all solutions of e^z = √3 − i

**Problem.** Find all values of z for which e^z = √3 − i.

**The idea:** Both sides in polar form. √3 − i has modulus 2 and sits in quadrant IV at angle −π/6.

**Steps in outline:** (1) Write the left side in polar form; (2) Write the right side in polar form; (3) Match moduli; (4) Match angles. Full steps: the site's problem bank.

**Answer:** z = ln 2 + i(−π/6 + 2nπ), n ∈ ℤ

#### Like HW7: 5.1 #14b: 1/(exp z)ⁿ = exp(−nz)

**Problem.** Let n be a positive integer. Show that 1/(exp z)ⁿ = exp(−nz).

**The idea:** By part (a), (exp z)ⁿ = exp(nz). And exp(nz)·exp(−nz) = exp(0) = 1, so exp(−nz) is the reciprocal.

**Steps in outline:** (1) Use part (a); (2) Multiply the two exponentials; (3) Divide; (4) Conclude. Full steps: the site's problem bank.

**Answer:** exp(nz) exp(−nz) = exp(0) = 1 ⟹ 1/(exp z)ⁿ = 1/(exp(nz)) = exp(−nz)

#### Like HW8: 5.1 #5a: all solutions of e^z = −4

**Problem.** Find all values of z for which e^z = −4.

**The idea:** A negative real number has modulus 4 and angle π. Match modulus and angle.

**Steps in outline:** (1) Write the left side in polar form; (2) Write the right side in polar form; (3) Match moduli; (4) Match angles. Full steps: the site's problem bank.

**Answer:** z = ln 4 + i(2n + 1)π, n ∈ ℤ

#### Practice: the solution in the fundamental period strip

**Problem.** Find all solutions of e^z = −2. Which one lies in the fundamental period strip −π < Im z ≤ π?

**The idea:** Match modulus and angle: eˣ = 2, y = π + 2kπ. The strip keeps exactly one k, and that solution is Log(−2).

**Steps in outline:** (1) Write both sides in polar form; (2) Match moduli; (3) Match angles; (4) Pick the one in the strip. Full steps: the site's problem bank.

**Answer:** z = ln 2 + i(π + 2kπ); in the strip: z = ln 2 + iπ = Log(−2)

### More worked problems: Log (5.2)

#### HW 5.2 #1b: Log(√3 − i)

**Problem.** Find all values for Log(√3 − i).

**The idea:** Capital Log has exactly one value. Modulus 2, quadrant IV, reference angle π/6.

**Step 1: Modulus.** |√3 − i| = √(3 + 1) = 2.

**Step 2: Reference angle.** tan θ_ref = |−1|/|√3| = 1/√3, so θ_ref = π/6.

**Step 3: Quadrant correction.** x > 0 and y < 0: quadrant IV, so Arg = −π/6.

**Step 4: Write Log.** Log(√3 − i) = ln 2 − i π/6. That is the only value.

**Answer:** ln 2 − i π/6

- **Trap:** Adding 2kπ because the problem says "all values". Log is single-valued.

#### HW 5.2 #3d: solve exp(z + 1) = i

**Problem.** Find all the values of z for which exp(z + 1) = i.

**The idea:** Rename w = z + 1, solve e^w = i, then subtract 1.

**Step 1: Rename.** Let w = z + 1. The equation is e^w = i.

**Step 2: Polar form of the right side.** |i| = 1 and Arg i = π/2, so i = 1 · e^(iπ/2).

**Step 3: Match modulus and angle.** With w = a + ib: e^a = 1 gives a = ln 1 = 0, and b = π/2 + 2kπ. So w = i(π/2 + 2kπ).

**Step 4: Translate back.** z = w − 1 = −1 + i(π/2 + 2kπ), k any integer.

**Answer:** z = −1 + i(π/2 + 2kπ), k ∈ ℤ

- **Trap:** Forgetting to subtract the 1 at the end.

#### HW 5.2 #12a: Log maps a ray one-to-one and onto a line

**Problem.** Show that the mapping w = Log(z) maps the ray {z = re^(iθ): r > 0, θ = π/3} one-to-one and onto the horizontal line {(u, v): v = π/3}.

**The idea:** One shared computation: Log(re^(iπ/3)) = ln r + iπ/3. Then three labelled claims.

**Step 1: Name the sets; shared computation.** Let A = {re^(iπ/3): r > 0} and B = {u + iv: v = π/3}. For z = re^(iπ/3) in A: |z| = r and Arg z = π/3 (since π/3 is in (−π, π]), so Log z = ln r + i π/3.

**Step 2: Into.** The imaginary part of Log z is π/3, so Log z is in B.

**Step 3: One-to-one.** Suppose Log(r₁e^(iπ/3)) = Log(r₂e^(iπ/3)). Then ln r₁ + iπ/3 = ln r₂ + iπ/3, which gives ln r₁ = ln r₂, and ln is one-to-one on (0, ∞), so r₁ = r₂. Therefore the two points are equal.

**Step 4: Onto.** Take any w in B, say w = u + iπ/3 with u real. Choose r = e^u > 0 and z = e^u e^(iπ/3), which is in A. Then Log z = ln(e^u) + iπ/3 = u + iπ/3 = w.

**Step 5: Conclude.** Therefore Log maps the ray A one-to-one and onto the line B.

**Answer:** Log(re^(iπ/3)) = ln r + iπ/3: into (v = π/3), one−to−one (ln r₁ = ln r₂ ⇒ r₁ = r₂), onto (r = e^u).

- **Trap:** Skipping "into".
- **Trap:** In onto, forgetting to say r = e^u > 0, which is why z is on the ray.

#### Study guide example: the tan method: Log(−1 + i√3)

**Problem.** Compute Log(−1 + i√3).

**The idea:** Modulus 2, reference angle π/3, quadrant II: Arg = π − π/3.

**Steps in outline:** (1) Modulus; (2) Reference angle; (3) Quadrant correction; (4) Write Log. Full steps: the site's problem bank.

**Answer:** ln 2 + i 2π/3

#### Howell Example 5.5: Log(z₁z₂) against Log z₁ + Log z₂

**Problem.** Let z₁ = −√3 + i and z₂ = −1 + i√3. Compare Log(z₁z₂) with Log z₁ + Log z₂.

**The idea:** The moduli multiply to 4 either way. The angles 5π/6 and 2π/3 add to 3π/2, which is past π, so Arg wraps and the two sides differ by 2πi.

**Steps in outline:** (1) Each Log; (2) The sum; (3) The product; (4) Compare. Full steps: the site's problem bank.

**Answer:** Log(z₁z₂) = ln 4 − iπ/2 but Log z₁ + Log z₂ = ln 4 + i3π/2

#### Lecture example: log(1 + i) and Log(i)

**Problem.** Evaluate log(1 + i) and Log(i).

**The idea:** Lowercase log: every angle. Capital Log: the principal angle only.

**Step 1: Polar form of 1 + i.** |1 + i| = √2 and the angle is π/4 (quadrant I), so 1 + i = √2 e^(i(π/4 + 2πk)).

**Step 2: All values of log.** log(1 + i) = ln √2 + i(π/4 + 2πk) for k ∈ ℤ. (ln √2 = (1/2) ln 2.)

**Step 3: Log(i).** |i| = 1 and Arg i = π/2, so Log(i) = ln 1 + iπ/2 = i π/2. One value.

**Answer:** log(1 + i) = ln √2 + i(π/4 + 2πk), Log(i) = i π/2

**Note:** Log extends the real ln: for x > 0, Log(x + 0i) = ln x + i · 0 = ln x.

#### Like HW8: 5.2 #1c: Log(i√2 − √2)

**Problem.** Find all values for Log(i√2 − √2).

**The idea:** Capital Log has one value. The point is −√2 + i√2: modulus 2, quadrant II, angle 3π/4.

**Steps in outline:** (1) Write the point as x + iy; (2) Modulus; (3) Reference angle and quadrant; (4) Write Log. Full steps: the site's problem bank.

**Answer:** ln 2 + i 3π/4

#### Like HW8: 5.2 #1e: all values of log(−3)

**Problem.** Find all values for log(−3).

**The idea:** Lower-case log is every solution of e^w = −3: ln of the modulus, plus i times every angle of −3.

**Steps in outline:** (1) Modulus; (2) All the angles; (3) Write log. Full steps: the site's problem bank.

**Answer:** ln 3 + i(1 + 2n)π, n ∈ ℤ

#### Like HW8: 5.2 #3a: solve Log(z) = 1 − iπ/4

**Problem.** Find all the values of z for which the equation holds: Log(z) = 1 − iπ/4.

**The idea:** Apply exp to both sides: z = e^(1 − iπ/4). Then check that the imaginary part −π/4 is in (−π, π], so Log really returns it.

**Steps in outline:** (1) Apply exp to both sides; (2) Compute it; (3) Check the candidate. Full steps: the site's problem bank.

**Answer:** z = e^(1 − iπ/4) = (e√2/2) (1 − i)

#### Like HW8: 5.2 #12b: Log maps a semicircle onto a vertical segment

**Problem.** Show that the function w = Log(z) maps the semicircle {z = 2e^(iθ): −π/2 ≤ θ ≤ π/2} one-to-one and onto the vertical line segment {(ln 2, v): −π/2 ≤ v ≤ π/2}.

**The idea:** One shared computation: Log(2e^(iθ)) = ln 2 + iθ, because these θ are principal. Then into, one-to-one, onto.

**Steps in outline:** (1) Name the sets; shared computation; (2) Into; (3) One-to-one; (4) Onto; (5) Conclude. Full steps: the site's problem bank.

**Answer:** Log(2e^(iθ)) = ln 2 + iθ: into (u = ln 2, v = θ), one−to−one (θ₁ = θ₂), onto (z = 2e^(iv)).

#### Practice: another branch of the logarithm, log_α

**Problem.** Let log₀ be the branch of the logarithm with α = 0: log₀ z = ln r + iθ where z = re^(iθ) and 0 < θ ≤ 2π. Compute log₀(−i) and compare it with Log(−i). Where is the branch cut of log₀?

**The idea:** Same modulus, a different window for the angle. −i has angle 3π/2 in (0, 2π] and −π/2 in (−π, π].

**Steps in outline:** (1) Modulus; (2) Angle in the window of the branch; (3) Compare with Log; (4) The branch cut. Full steps: the site's problem bank.

**Answer:** log₀(−i) = (3π/2) i, Log(−i) = −(π/2) i, cut of log₀: the ray θ = 0

#### Practice: proof of Theorem 5.2.6 (when Log of a product splits)

**Problem.** Prove Theorem 5.2.6: for nonzero z₁, z₂, Log(z₁z₂) = Log z₁ + Log z₂ if and only if −π < Arg z₁ + Arg z₂ ≤ π.

**The idea:** The real parts always agree (ln of a product). The imaginary parts agree exactly when the sum of the two Args is still in (−π, π], because then it is the Arg of the product.

**Steps in outline:** (1) Shared computation; (2) (⇐) Assume −π < θ₁ + θ₂ ≤ π; (3) (⇒) Assume the identity; (4) Conclude. Full steps: the site's problem bank.

**Answer:** Log z₁ + Log z₂ = ln|z₁z₂| + i(θ₁ + θ₂), which equals Log(z₁z₂) ⟺ θ₁ + θ₂ = Arg(z₁z₂) ⟺ −π < θ₁ + θ₂ ≤ π

### More worked problems: Integrals in t (6.1)

#### HW 6.1 #1b: ∫₀¹ (t + 2i)³ dt

**Problem.** Use Equations (6.1) and (6.2) to find ∫₀¹ (t + 2i)³ dt.

**The idea:** Expand and split into u + iv, integrate each. Check with the power rule.

**Step 1: Expand and split.** (t + 2i)³ = t³ + 3t²(2i) + 3t(2i)² + (2i)³ = t³ + 6it² − 12t − 8i, using i² = −1 and i³ = −i. So u = t³ − 12t and v = 6t² − 8.

**Step 2: Integrate each part.** ∫₀¹ u dt = [t⁴/4 − 6t²]₀¹ = 1/4 − 6 = −23/4 and ∫₀¹ v dt = [2t³ − 8t]₀¹ = 2 − 8 = −6.

**Step 3: Glue.** ∫₀¹ (t + 2i)³ dt = −23/4 − 6i.

**Step 4: Check with the power rule.** [(t + 2i)⁴/4]₀¹. (1 + 2i)² = −3 + 4i, so (1 + 2i)⁴ = (−3 + 4i)² = −7 − 24i, and (2i)⁴ = 16. So (−7 − 24i − 16)/4 = −23/4 − 6i. Same answer.

**Answer:** −23/4 − 6i

**Note:** Tips: use i² = −1 and i³ = −i when expanding. To raise a + bi to the 4th power, square it twice. Working a problem both ways is a quick self-check on a test.

#### Lecture example: ∫₀¹ (t − i)³ dt

**Problem.** Evaluate ∫₀¹ (t − i)³ dt.

**The idea:** Expand, split, integrate each part. Or power rule: [(t − i)⁴/4].

**Steps in outline:** (1) Expand and split; (2) Integrate each part; (3) Glue; (4) Check with the power rule. Full steps: the site's problem bank.

**Answer:** −5/4

#### Lecture example: ∫ e^(it) dt from 0 to π

**Problem.** Calculate ∫[0 to π] e^(it) dt.

**The idea:** Euler, then two real integrals. Or the antiderivative e^(it)/i.

**Steps in outline:** (1) Split with Euler; (2) Integrate each part; (3) Glue; (4) Check with an antiderivative. Full steps: the site's problem bank.

**Answer:** 2i

#### Like HW8: 6.1 #1a: ∫₀¹ (3t − i)² dt

**Problem.** Use Equations (6.1.1) and (6.1.2) to evaluate the following integral: ∫₀¹ (3t − i)² dt.

**The idea:** Expand and split into u + iv, integrate each part. Check with the power rule.

**Steps in outline:** (1) Expand and split; (2) Integrate each part; (3) Glue; (4) Check with the power rule. Full steps: the site's problem bank.

**Answer:** 2 − 3i

### More worked problems: Contour integrals (6.2)

#### HW 6.2 #7b: ∮ z̄ dz on the circle |z| = 4

**Problem.** Recall C_r⁺(a) is the circle of radius r that is centered at a and oriented counter-clockwise. Evaluate ∫[C₄⁺(0)] z̄ dz.

**The idea:** z̄ is not analytic, so no shortcut: parameterize. On the circle z̄·z′ collapses to the constant 16i.

**Step 1: Parameterize.** z(t) = 4e^(it), 0 ≤ t ≤ 2π.

**Step 2: Differentiate.** z′(t) = 4ie^(it).

**Step 3: Substitute.** z̄ = 4e^(−it), so the integrand becomes z̄ z′(t) = 4e^(−it) · 4ie^(it) = 16i.

**Step 4: Integrate.** ∫[0 to 2π] 16i dt = 32πi.

**Answer:** 32πi

**Note:** Contrast with ∮ z dz = 0 over the same circle: z is analytic, but z̄ is not, so its loop integral need not be 0. In general ∮[|z| = r] z̄ dz = 2πi r².

- **Trap:** Answering 0 "by Cauchy". Cauchy-Goursat needs an analytic integrand.

#### HW 6.2 #13: ∫ e^z dz on the segment from 1 to 1 + iπ

**Problem.** Evaluate ∫_C exp z dz, where C is the straight-line segment joining 1 to 1 + iπ.

**The idea:** Parameterize the segment, or use the antiderivative e^z: e^(1+iπ) − e = −2e.

**Step 1: Parameterize.** z(t) = 1 + iπt, 0 ≤ t ≤ 1.

**Step 2: Differentiate.** z′(t) = iπ.

**Step 3: Substitute.** ∫_C e^z dz = ∫₀¹ e^(1 + iπt) iπ dt = e ∫₀¹ iπ e^(iπt) dt.

**Step 4: Integrate.** e[e^(iπt)]₀¹ = e(e^(iπ) − 1) = e(−1 − 1) = −2e.

**Step 5: Shortcut check.** e^z has antiderivative e^z, so the answer is e^(1 + iπ) − e¹ = −e − e = −2e.

**Answer:** −2e

**Note:** When f has an antiderivative, the path does not matter: only the endpoints do.

#### Lecture example: ∮ z dz on the unit circle, two parameterizations

**Problem.** Compute ∫_C z dz over the circle of radius 1 centered at 0 using the following two parameterizations: z₁(t) = e^(it), 0 ≤ t ≤ 2π, and z₂(t) = e^(2it), 0 ≤ t ≤ π.

**The idea:** Both give 0. A contour integral does not care how fast you walk the path.

**Steps in outline:** (1) First parameterization; (2) Second parameterization; (3) Compare. Full steps: the site's problem bank.

**Answer:** ∮[|z|=1] z dz = 0 (both parameterizations)

#### Lecture example: ∫ z̄ dz on the line from 1 + i to 2 − i

**Problem.** Evaluate ∫_C z̄ dz where C is the line from 1 + i to 2 − i.

**The idea:** z̄ is not analytic: parameterize the segment and grind.

**Step 1: Parameterize.** z(t) = (1 + i) + t((2 − i) − (1 + i)) = (1 + t) + i(1 − 2t), 0 ≤ t ≤ 1.

**Step 2: Differentiate.** z′(t) = 1 − 2i.

**Step 3: Substitute.** conj(z(t)) = (1 + t) − i(1 − 2t). So conj(z(t)) z′(t) = ((1 + t) − i(1 − 2t))(1 − 2i) = (1 + t) − 2(1 − 2t) + i(−2(1 + t) − (1 − 2t)) = (−1 + 5t) − 3i.

**Step 4: Integrate.** ∫₀¹ ((−1 + 5t) − 3i) dt = [−t + 5t²/2 − 3it]₀¹ = −1 + 5/2 − 3i = 3/2 − 3i.

**Answer:** 3/2 − 3i

#### Lecture example: ∫ z² dz from 1 to i along two paths

**Problem.** Calculate ∫_C z² dz where C is the line from 1 to i. Then calculate it along the quarter circle z(t) = e^(it), 0 ≤ t ≤ π/2.

**The idea:** Two different paths from 1 to i, same answer, because z² has the antiderivative z³/3.

**Steps in outline:** (1) The segment; (2) The quarter circle; (3) Why they agree. Full steps: the site's problem bank.

**Answer:** −1/3 − i/3 (both paths)

#### Practice: ∫_C z dz = (z₁² − z₀²)/2

**Problem.** Let C be any smooth contour parameterized by z(t), a ≤ t ≤ b, from z₀ = z(a) to z₁ = z(b). Use the parameterization formula to prove that ∫_C z dz = (z₁² − z₀²)/2.

**The idea:** The integrand z(t)z′(t) is the t-derivative of z(t)²/2.

**Steps in outline:** (1) Apply the parameterization formula; (2) Recognise a derivative; (3) Integrate; (4) Substitute the endpoints. Full steps: the site's problem bank.

**Answer:** ∫_C z dz = ∫[a to b] d/dt[z(t)²/2]dt = (z₁² − z₀²)/2

#### Practice: reversing the path changes the sign

**Problem.** Let C be parameterized by z(t), a ≤ t ≤ b, and let −C be the same curve traversed in the opposite direction. Use the parameterization formula to prove that ∫[−C] f(z) dz = −∫_C f(z) dz.

**The idea:** Parameterize −C by w(t) = z(a + b − t). The chain rule puts a minus sign on w′.

**Steps in outline:** (1) Parameterize −C; (2) Apply the parameterization formula; (3) Substitute s = a + b − t; (4) Conclude. Full steps: the site's problem bank.

**Answer:** ∫[−C] f(z) dz = ∫[b to a] f(z(s)) z′(s) ds = −∫_C f(z) dz

#### Like HW8: 6.2 #7c: ∫ dz/z on a clockwise circle

**Problem.** Recall C_r⁺(a) is the circle of radius r that is centered at a and oriented counter-clockwise. Evaluate ∫[C₂⁻(0)] 1/z dz. (The minus sign means clockwise orientation.)

**The idea:** Parameterize the circle clockwise, z = 2e^(−it). The integrand collapses to the constant −i.

**Steps in outline:** (1) Parameterize; (2) Differentiate; (3) Substitute; (4) Integrate. Full steps: the site's problem bank.

**Answer:** −2πi

#### Like HW8: 6.2 #11: ∫ z² dz on the segment from 1 to 1 + i

**Problem.** Evaluate ∫_C z² dz, where C is the line segment from 1 to 1 + i.

**The idea:** Parameterize the vertical segment, z = 1 + it. Or use the antiderivative z³/3 at the two endpoints.

**Steps in outline:** (1) Parameterize; (2) Differentiate; (3) Substitute; (4) Integrate; (5) Shortcut check. Full steps: the site's problem bank.

**Answer:** −1 + (2/3) i

#### Lecture “refresh”: three parameterizations

**Problem.** Parameterize: (a) the line segment from 1 + i to −3i; (b) the arc of the circle of radius 3 centred at −i, starting at 2i and going counterclockwise to −4i; (c) the curve y = √x starting at the origin.

**The idea:** Segment: start + t(end − start). Circle: centre + r·e^(it), and the t-interval is the range of angles seen from the centre. Graph y = g(x): z = t + i g(t).

**Steps in outline:** (1) (a) Segment; (2) (b) Arc: centre and radius; (3) (b) Arc: the range of t; (4) (c) A graph. Full steps: the site's problem bank.

**Answer:** (a) z(t) = (1 − t) + i(1 − 4t), 0 ≤ t ≤ 1 (b) z(t) = 3e^(it) − i, π/2 ≤ t ≤ 3π/2 (c) z(t) = t + i√t, t ≥ 0

#### Practice: arc length from the integral

**Problem.** Use L = ∫[a to b] |z′(t)| dt to find the length of (a) the arc z(t) = 3e^(it) − i, π/2 ≤ t ≤ 3π/2; (b) the parabola z(t) = t + it², 0 ≤ t ≤ 1.

**The idea:** Differentiate, take the modulus (a real function of t), integrate.

**Steps in outline:** (1) (a) Differentiate and take the modulus; (2) (a) Integrate; (3) (b) Differentiate and take the modulus; (4) (b) Integrate. Full steps: the site's problem bank.

**Answer:** (a) L = 3π (b) L = √5/2 + (1/4) ln(2 + √5) ≈ 1.479

#### Practice: a contour made of two pieces

**Problem.** Let C = C₁ + C₂, where C₁ is the segment from 0 to 1 and C₂ is the segment from 1 to 1 + i. Evaluate ∫_C z̄ dz. Compare with ∫_S z̄ dz, where S is the straight segment from 0 to 1 + i.

**The idea:** A contour is smooth pieces joined end to end: integrate over each piece and add. z̄ is not analytic, so expect the two routes to disagree.

**Steps in outline:** (1) Split the contour; (2) First piece; (3) Second piece; (4) Add; (5) The straight segment. Full steps: the site's problem bank.

**Answer:** ∫[C₁ + C₂] z̄ dz = 1 + i, ∫_S z̄ dz = 1

### More worked problems: ML bounds (6.2)

#### Lecture example: ML bound for ∫ dz/(z² + 1) on a segment

**Problem.** Show that |∫_C 1/(z² + 1) dz| ≤ 1/(2√5) where C is the line segment from 2 to 2 + i.

**The idea:** Factor z² + 1 = (z + i)(z − i) and read each factor as a distance. On the segment those distances are at least √5 and 2.

**Step 1: Bound the integrand.** |1/(z² + 1)| = 1/(|z + i| |z − i|), where |z + i| is the distance from z to −i and |z − i| is the distance from z to i. A point of C is z = 2 + iy with 0 ≤ y ≤ 1. Then |z + i| = √(4 + (y + 1)²) ≥ √5 (smallest at z = 2) and |z − i| = √(4 + (y − 1)²) ≥ 2 (smallest at z = 2 + i). So |1/(z² + 1)| ≤ 1/(√5 · 2). Take M = 1/(2√5).

**Step 2: Find the length.** L = |(2 + i) − 2| = |i| = 1.

**Step 3: Apply the ML estimate.** |∫_C 1/(z² + 1) dz| ≤ ML = 1/(2√5) · 1 = 1/(2√5).

**Answer:** M = 1/(2√5), L = 1, |∫_C dz/(z² + 1)| ≤ 1/(2√5)

**Note:** To make a fraction big, make its bottom small: you need **lower** bounds for the two distances. The two minimums happen at different points of C, which is fine for an upper bound.

#### Lecture example: ML bound for ∮ (z² + 1) dz on a circle

**Problem.** Use the ML-estimate to bound |∮_C (z² + 1) dz| where C is a circle of radius 2 (centered at 0).

**The idea:** On |z| = 2, |z² + 1| ≤ 4 + 1 = 5. Length 4π. Bound 20π.

**Steps in outline:** (1) Bound the integrand; (2) Find the length; (3) Apply the ML estimate. Full steps: the site's problem bank.

**Answer:** |∮_C (z² + 1) dz| ≤ 5 · 4π = 20π

#### Lecture proof: the ML inequality

**Problem.** Let f be continuous on a contour C of length L, with |f(z)| ≤ M for all z on C. Using |∫[a to b] g(t) dt| ≤ ∫[a to b] |g(t)| dt, prove that |∫_C f(z) dz| ≤ ML.

**The idea:** Parameterize, push the bars inside the integral, split |f·z′| = |f||z′|, bound |f| by M, and what is left is the length.

**Steps in outline:** (1) Parameterize; (2) Move the bars inside; (3) Bound the integrand; (4) Recognise the length. Full steps: the site's problem bank.

**Answer:** |∫_C f dz| = |∫[a to b] f(z(t))z′(t) dt| ≤ ∫[a to b] |f(z(t))||z′(t)| dt ≤ M ∫[a to b] |z′(t)| dt = ML

### More worked problems: Cauchy-Goursat (6.3)

#### Lecture example: ∮ e^z/(z − 1) dz on |z + 1| = 1 (outside)

**Problem.** Evaluate ∮_C e^z/(z − 1) dz where C = C₁⁺(−1), the circle of radius 1 about −1.

**The idea:** The singular point 1 is at distance 2 from the centre −1, and the radius is 1: outside. So 0.

**Steps in outline:** (1) Read the contour; (2) Find the singular points; (3) Locate the singular point; (4) Apply the Cauchy-Goursat theorem. Full steps: the site's problem bank.

**Answer:** 0

#### Lecture proof: Cauchy-Goursat

**Problem.** Let f = u + iv be analytic (with continuous partial derivatives) on and inside a simple closed positively oriented contour C that bounds the region R. Use Green’s theorem and the Cauchy-Riemann equations to show that ∮_C f(z) dz = 0.

**The idea:** Split f dz into two real line integrals. Green turns each into a double integral, and Cauchy-Riemann makes each integrand 0.

**Steps in outline:** (1) Split into real line integrals; (2) Apply Green’s theorem to each; (3) Use Cauchy-Riemann; (4) Conclude. Full steps: the site's problem bank.

**Answer:** ∮_C f dz = ∬_R (−v_x − u_y) dA + i ∬_R (u_x − v_y) dA = 0 + i · 0 = 0

#### Lecture proof: Corollary 6.3.15

**Problem.** Let z₀ be a fixed complex number and C a positively oriented simple closed contour with z₀ in its interior. Show that ∮_C dz/(z − z₀) = 2πi and ∮_C dz/(z − z₀)ⁿ = 0 for every integer n ≠ 1.

**The idea:** Slide the loop to a small circle around z₀, then parameterize. For n = 1 the integrand becomes the constant i; for n ≠ 1 it is a full period of an exponential.

**Step 1: Find the singular point.** If n ≤ 0, 1/(z − z₀)ⁿ is a polynomial, entire, and the integral is 0 by Cauchy-Goursat. If n ≥ 1 the integrand is analytic except at z₀, which is inside C.

**Step 2: Slide the loop.** Choose r > 0 so small that the circle C_r: |z − z₀| = r lies inside C. The integrand is analytic on both curves and between them, so by deformation of contour ∮_C = ∮[C_r].

**Step 3: Parameterize the circle.** z(t) = z₀ + re^(it), 0 ≤ t ≤ 2π, z′(t) = ire^(it). Then ∮[C_r] dz/(z − z₀)ⁿ = ∫[0 to 2π] ire^(it)/(rⁿe^(int)) dt = i/rⁿ⁻¹ ∫[0 to 2π] e^(i(1−n)t) dt.

**Step 4: The case n = 1.** The integrand is i: ∫[0 to 2π] i dt = 2πi.

**Step 5: The case n ≠ 1.** i/rⁿ⁻¹[(e^(i(1−n)t))/i(1−n)]₀^(2π) = i/rⁿ⁻¹ · (e^(2πi(1−n)) − 1)/i(1−n) = 0, because e^(2πi(1−n)) = 1.

**Answer:** ∮_C dz/(z − z₀) = ∫[0 to 2π] i dt = 2πi; ∮_C dz/(z − z₀)ⁿ = i/rⁿ⁻¹ ∫[0 to 2π] e^(i(1−n)t) dt = 0 (n ≠ 1)

**Note:** Why only n = 1 survives: for n ≠ 1 the integrand has the antiderivative (z − z₀)¹⁻ⁿ/(1 − n) away from z₀, so a closed loop gives end minus start = 0. For n = 1 the antiderivative would be log(z − z₀), which gains 2πi each time around: one step of the staircase.

#### Lecture example: a loop that is not a circle

**Problem.** Evaluate ∮_C (e^(z² + 2z + 1) − (z sin z)³)dz, where C is the triangle with vertices 0, 1 and 1 + i, traversed once counterclockwise.

**The idea:** An ugly integrand on a closed contour. Do not parameterize: the integrand is entire, so the answer is 0.

**Steps in outline:** (1) Read the contour; (2) Check where the integrand is analytic; (3) Apply the Cauchy-Goursat theorem. Full steps: the site's problem bank.

**Answer:** ∮_C (e^(z² + 2z + 1) − (z sin z)³)dz = 0

#### Lecture proof: deformation of contour

**Problem.** Let C₁ and C₂ be simple closed positively oriented contours with C₁ interior to C₂. Suppose f is analytic in a domain D that contains both contours and the region between them. Prove that ∮[C₁] f(z) dz = ∮[C₂] f(z) dz.

**The idea:** Cut the ring between the two loops with two short segments. That makes two closed contours K₁ and K₂ with f analytic on and inside each, so each integral is 0. Added together, the cuts cancel and what is left is C₂ minus C₁.

**Steps in outline:** (1) Cut the region; (2) Apply the Cauchy-Goursat theorem to each piece; (3) Add the two; (4) Conclude. Full steps: the site's problem bank.

**Answer:** 0 = ∮[K₁] f dz + ∮[K₂] f dz = ∮[C₂] f dz − ∮[C₁] f dz

### More worked problems: Antiderivatives (6.4)

#### Lecture example: ∫ (e^z + z² + 1) dz from −i to 2 + i

**Problem.** Evaluate ∫_C (e^z + z² + 1) dz where C is the straight line from −i to 2 + i.

**The idea:** Entire integrand: antiderivative e^z + z³/3 + z, then endpoints.

**Steps in outline:** (1) Find an antiderivative; (2) Apply the Fundamental Theorem; (3) Simplify. Full steps: the site's problem bank.

**Answer:** e^(2+i) − e^(−i) + 8/3 + (16/3) i

#### Lecture example: an antiderivative with a branch cut

**Problem.** Evaluate ∫[4 to 8 + 6i] dz/(2√z), where √z is the principal branch and the path is the straight segment from 4 to 8 + 6i.

**The idea:** d/dz √z = 1/(2√z) off the cut, so the integral is √(8 + 6i) − √4. The square root of 8 + 6i is 3 + i.

**Steps in outline:** (1) Check the hypotheses; (2) Apply the fundamental theorem; (3) Compute the square root; (4) Subtract. Full steps: the site's problem bank.

**Answer:** √(8 + 6i) − √4 = (3 + i) − 2 = 1 + i

### More worked problems: Cauchy’s formula (6.5)

#### Lecture example: ∮ e^z/(z − 1) dz on |z| = 2 (inside)

**Problem.** Evaluate ∮_C e^z/(z − 1) dz where C = C₂⁺(0), the circle of radius 2 about 0, counterclockwise.

**The idea:** z₀ = 1 is inside |z| = 2. f = e^z. Answer 2πi·e.

**Steps in outline:** (1) Name z₀ and f, and check inside; (2) Apply the formula. Full steps: the site's problem bank.

**Answer:** 2πi e

#### Lecture example: ∮ (z² − 2z)/(z − i) dz on |z| = 3

**Problem.** Evaluate ∮_C (z² − 2z)/(z − i) dz where C = C₃⁺(0).

**The idea:** z₀ = i is inside |z| = 3. f(i) = i² − 2i = −1 − 2i.

**Steps in outline:** (1) Name z₀ and f, and check inside; (2) Evaluate f(z₀); (3) Apply the formula. Full steps: the site's problem bank.

**Answer:** 2πi (−1 − 2i) = 4π − 2πi

#### Lecture example: ∮ e^(z² − 1)/(z − 2)³ dz on |z| = 3

**Problem.** Evaluate ∮_C (e^(z² − 1))/(z − 2)³ dz where C = C₃⁺(0).

**The idea:** z₀ = 2 is inside |z| = 3, power 3 so n = 2: (2πi/2!)·f″(2) with f = e^(z²−1).

**Step 1: Name z₀, n and f, and check inside.** z₀ = 2, |2| < 3: inside. Power 3 = n + 1, so n = 2. f(z) = e^(z² − 1) is entire.

**Step 2: Differentiate twice.** f′(z) = 2z e^(z² − 1). f′′(z) = 2e^(z² − 1) + 2z · 2z e^(z² − 1) = (4z² + 2)e^(z² − 1). So f′′(2) = 18e³.

**Step 3: Apply the formula.** ∮_C (e^(z² − 1))/(z − 2)³ dz = (2πi/2!) f′′(2) = πi · 18e³ = 18e³πi.

**Answer:** 2πi/2! · 18e³ = 18e³πi

- **Trap:** Product rule on 2z e^(z² − 1): two terms.

#### Lecture proof: Cauchy’s integral formula

**Problem.** Let f be analytic in a simply connected domain D, let C be a positively oriented simple closed contour in D, and let z₀ be inside C. Explain why 1/(2πi) ∮_C f(z)/(z − z₀) dz = f(z₀).

**The idea:** Shrink the loop to a tiny circle around z₀. There f(z) is almost f(z₀), and (1/2πi)∮ f(z₀)/(z − z₀) dz is exactly f(z₀). ML shows the leftover is smaller than any ε.

**Steps in outline:** (1) Shrink the loop; (2) Write f(z₀) as an integral; (3) Subtract; (4) Bound the error with ML; (5) Conclude. Full steps: the site's problem bank.

**Answer:** |1/(2πi) ∮[C_r] (f(z) − f(z₀))/(z − z₀) dz| ≤ 1/(2π) · ε/r · 2πr = ε for every ε > 0

#### Practice: Cauchy’s formula with two singular points inside

**Problem.** Evaluate ∮_C e^z/(z² + 1) dz, where C is the circle |z| = 2, positively oriented.

**The idea:** Factor: z² + 1 = (z − i)(z + i). Both ±i are inside |z| = 2. Split with partial fractions and use Cauchy’s formula once for each piece.

**Step 1: Factor the denominator and find the singular points.** z² + 1 = (z − i)(z + i), so the integrand is analytic except at z = i and z = −i.

**Step 2: Locate them.** |i| = |−i| = 1 < 2: both are inside C.

**Step 3: Split with partial fractions.** 1/((z − i)(z + i)) = (1/(2i)) (1/(z − i) − 1/(z + i)). So ∮_C e^z/(z² + 1) dz = (1/(2i)) (∮_C e^z/(z − i) dz − ∮_C e^z/(z + i) dz).

**Step 4: Apply Cauchy’s integral formula to each piece.** f(z) = e^z is entire. ∮_C e^z/(z − i) dz = 2πi e^i and ∮_C e^z/(z + i) dz = 2πi e^(−i).

**Step 5: Combine.** 1/(2i) · 2πi(e^i − e^(−i)) = π(e^i − e^(−i)) = π · 2i sin 1 = 2πi sin 1.

**Answer:** ∮[|z|=2] e^z/(z² + 1) dz = π(e^i − e^(−i)) = 2πi sin 1 ≈ 5.287 i

**Note:** Second method, two small circles (deformation of contour): ∮_C = ∮[C₁] + ∮[C₂] with C₁ a small circle around i and C₂ a small circle around −i. On C₁ take f(z) = e^z/(z + i): 2πi e^i/(2i) = πe^i. On C₂ take f(z) = e^z/(z − i): 2πi (e^(−i))/(−2i) = −πe^(−i). The sum is the same. sin 1 means 1 radian.

- **Trap:** Applying Cauchy's formula once with f(z) = e^z/(z + i) on the big circle. That f is not analytic inside C: it fails at −i.
- **Trap:** Sign in the partial fractions: the piece at −i comes with a minus.

#### Practice: factor, and move the outside factor into f

**Problem.** Evaluate ∮_C dz/(z² + 1), where C is the circle |z − i| = 1, positively oriented.

**The idea:** z² + 1 = (z − i)(z + i). Only i is inside this circle; −i is at distance 2. So f(z) = 1/(z + i) and the answer is 2πi·f(i).

**Step 1: Factor the denominator and find the singular points.** z² + 1 = (z − i)(z + i): the integrand is analytic except at z = i and z = −i.

**Step 2: Locate them.** The centre is i and the radius is 1. |i − i| = 0 < 1: inside. |−i − i| = 2 > 1: outside.

**Step 3: Name z₀ and f.** Write the integrand as f(z)/(z − i) with f(z) = 1/(z + i). f is analytic except at −i, so it is analytic in the disk |z − i| < 2, a simply connected domain containing C.

**Step 4: Apply Cauchy’s integral formula.** ∮_C f(z)/(z − i) dz = 2πi f(i) = 2πi · 1/(2i) = π.

**Answer:** ∮[|z − i| = 1] dz/(z² + 1) = 2πi · 1/(2i) = π

**Note:** On the circle |z + i| = 1 the roles swap: f(z) = 1/(z − i), f(−i) = 1/(−2i), and the integral is −π. On |z| = 2 both are inside and the two answers add to 0.

- **Trap:** Taking f(z) = 1. Everything that is not (z − z₀) belongs to f.
- **Trap:** Testing "inside" with |−i| = 1 instead of the distance to the centre, |−i − i| = 2.

#### Practice: proof of Corollary 6.5.10 (derivatives of every order)

**Problem.** Prove Corollary 6.5.10: if f is analytic in the domain D, then for every integer n ≥ 0 the derivative f⁽ⁿ⁾(z) exists for all z in D (and so every f⁽ⁿ⁾ is analytic in D).

**The idea:** Around any point of D there is a small disk inside D. Put a circle in that disk and use Cauchy’s formula for the n-th derivative.

**Steps in outline:** (1) Pick a point and a circle; (2) Check the hypotheses; (3) Apply Cauchy’s integral formulas; (4) Conclude. Full steps: the site's problem bank.

**Answer:** f⁽ⁿ⁾(z₀) = n!/(2πi) ∮[|z − z₀| = r/2] f(z)/(z − z₀)ⁿ⁺¹ dz exists for every z₀ ∈ D, n ≥ 0

### More worked problems: Liouville (6.6)

#### Practice: sin z is not bounded

**Problem.** Use Liouville’s theorem to show that sin z is not a bounded function on ℂ.

**The idea:** Liouville the other way round: sin is entire and not constant, so it cannot be bounded.

**Steps in outline:** (1) sin z is entire; (2) sin z is not constant; (3) Apply Liouville’s theorem; (4) Contradiction. Full steps: the site's problem bank.

**Answer:** sin z is entire and not constant, so by Liouville it is not bounded.

#### Practice: entire with Re f ≤ M is constant

**Problem.** Suppose f is entire and Re f(z) ≤ M for all z, where M is a real constant. Prove that f is constant.

**The idea:** f itself may not be bounded, so build a function that is: g = e^f has |g| = e^(Re f) ≤ e^M.

**Steps in outline:** (1) Build a bounded entire function; (2) Apply Liouville’s theorem; (3) Go back to f; (4) Conclude. Full steps: the site's problem bank.

**Answer:** g = e^f: |g| = e^(Re f) ≤ e^M ⇒ g constant ⇒ f′e^f = 0 ⇒ f′ = 0

#### Lecture proof: Liouville’s theorem

**Problem.** Let f be entire with |f(z)| ≤ M for all z. Explain why f must be constant.

**The idea:** Cauchy’s formula for f′(z₀) on a circle of radius R, bounded by ML, gives |f′(z₀)| ≤ M/R. R can be as large as you like.

**Steps in outline:** (1) Write f′(z₀) as a loop integral; (2) Bound it with ML; (3) Let R grow; (4) Conclude. Full steps: the site's problem bank.

**Answer:** |f′(z₀)| ≤ 1/(2π) · M/R² · 2πR = M/R → 0 (R → ∞) ⇒ f′ = 0

#### Practice: the fundamental theorem of algebra from Liouville’s theorem

**Problem.** Use Liouville's theorem to prove the fundamental theorem of algebra: if P is a polynomial of degree n ≥ 1, then P has at least one zero.

**The idea:** Liouville used forwards. If P had no zero, 1/P would be entire, and bounded because |P(z)| → ∞. Then 1/P is constant, so P is constant: contradiction.

**Steps in outline:** (1) Suppose not; (2) Show f is bounded far away; (3) Show f is bounded nearby; (4) Apply Liouville’s theorem; (5) Contradiction. Full steps: the site's problem bank.

**Answer:** P has no zero ⇒ 1/P entire and bounded ⇒ 1/P constant ⇒ P constant: contradiction.

#### Practice: the maximum modulus principle

**Problem.** Find the maximum value of |z² + 1| on the closed disk |z| ≤ 2, and say where it is attained.

**The idea:** An analytic, non-constant function has no maximum of |f| inside a domain, so the maximum on the closed disk is on the boundary circle. There the triangle inequality gives 5.

**Steps in outline:** (1) Move to the boundary; (2) Bound on the circle; (3) Show the bound is reached. Full steps: the site's problem bank.

**Answer:** maximum 5, attained at z = ±2 (on the boundary)

# Part F. Test 1 for the Final: review, proof formats, worked problems

## A plan for the Final

The final uses the Test 1 and Test 2 review sets together. About three hours, in two sittings: steps 1 to 3, then steps 4 to 8.

### A plan for the final (about three hours, in two sittings)

1. Read the night-before sheet (Part A) and the three Test 1 summaries below out loud. (10 min)
2. Test 2 is the newest and the largest part. Redo the professor's 23 Test 2 review problems in his order: say the category, say the first step, then check. (60 min)
3. Test 1 pass: the 29 Test 1 review problems, worked at the end of this part. For each, say the first step before you read it. (40 min)
4. Walk the bridges between the tests: roots and e^z = w (match modulus and angle), branches of roots and of log, parameterizations and contour integrals, Cauchy-Riemann and Cauchy-Goursat. (15 min)
5. Drill the 16 tricks: read the cue, cover the move, say it. (15 min)
6. Write the proof formats from memory: both ε-N formats, iff, into / one-to-one / onto, radius comparison, ML bound, parameterization formula, Liouville; then the five Test 1 formats. Compare. (25 min)
7. Reread the quadrant table for Arg and the integral chooser. (5 min)
8. Morning of the final: Part A once more.

## Test 1 review: the point and its two addresses (Chapter 1) (Howell 1.1 to 1.6)

A complex number has two addresses. Cartesian, z = x + iy: where it sits. Polar, z = re^(iθ): how to reach it (turn by θ, stretch by r). Adding is easy in Cartesian; multiplying, powers and roots are easy in polar.

- Arithmetic: (x₁ + iy₁)(x₂ + iy₂) = (x₁x₂ − y₁y₂) + i(x₁y₂ + x₂y₁). To divide, multiply top and bottom by the conjugate of the bottom.
- Conjugate: z̄ = x − iy; conj(z₁z₂) = z̄₁z̄₂; zz̄ = |z|²; Re z = (z + z̄)/2, Im z = (z − z̄)/(2i).
- Modulus: |z| = √(x² + y²); |z₁ − z₂| is the distance between two points; |z − a| = r is a circle; |zw| = |z||w|.
- Triangle inequality: |z₁ + z₂| ≤ |z₁| + |z₂|; lower bound |z₁ + z₂| ≥ ||z₁| − |z₂||.
- arg z is the set of all angles of z; Arg z is the one in (−π, π]. arg(z₁z₂) = arg z₁ + arg z₂ as sets; Arg may be off by 2π.
- Multiplying multiplies moduli and adds angles. Powers: (re^(iθ))ⁿ = rⁿe^(inθ). Example: (√3 + i)¹⁰ = (2e^(iπ/6))¹⁰ = 1024e^(i5π/3) = 512 − 512√3 i.
- Roots: zⁿ = ρe^(iφ) has the n solutions ρ^(1/n)e^(i(φ + 2kπ)/n), k = 0, …, n − 1, equally spaced on a circle. Example: the 4th roots of −16 are ±√2 ±i√2.
- The quadratic formula works over the complex numbers: z² − 4z + 13 = 0 gives z = 2 ±3i.
- Parameterizations: segment z(t) = z₀ + t(z₁ − z₀), 0 ≤ t ≤ 1; circle z(t) = a + re^(it). Positive orientation is counterclockwise.
- Sets: D_ε(z₀) = {|z − z₀| < ε}. Interior, exterior and boundary points. Open: every point is interior. Closed: contains its boundary. Bounded: fits in a disk. Domain: open and connected.

**Note:** Bridges into Test 2: the two addresses become the two sides of e^z; the staircase of angles becomes log z = ln|z| + i arg z; solving zⁿ = c and solving e^z = w are the same move (match modulus and angle, keep every 2kπ).

## Test 1 review: functions as motions (Chapter 2) (Howell 2.1 to 2.5)

- Write f(z) = u(x, y) + iv(x, y), or in polar form. Example: z² + iz has u = x² − y² − y, v = 2xy + x.
- To find an image, write the input in the address the function reads. Linear maps az + b: rotate by Arg a, stretch by |a|, then translate by b. The composition of two linear maps is linear.
- w = zⁿ multiplies angles by n and raises moduli to the n: the sector 0 < arg z < π/4 goes to 0 < arg w < 3π/4 under z³. Under z² the vertical line x = 2 goes to the parabola u = 4 − v²/16.
- Principal square root: z^(1/2) = √r e^(i Arg z/2). Example: (2i)^(1/2) = √2 e^(iπ/4) = 1 + i.
- A branch is a continuous single-valued choice; its cut is where the choice jumps. To be continuous across the negative real axis, choose the angle in (0, 2π) and put the cut on the positive real axis.
- w = 1/z sends circles and lines to circles and lines. A circle through 0 goes to a line: |z − 1| = 1 goes to Re w = 1/2.
- Limits: lim(z→z₀) f(z) must be the same along every path. To show a limit does not exist, find two paths with different limits (real axis versus imaginary axis).
- Continuous at z₀: lim(z→z₀) f(z) = f(z₀).

**Note:** Bridges into Test 2: the seam of a root branch is the branch cut of Log; a parameterization z(t) is the path you integrate along; the ε-disk of a limit is the ε-disk that traps a sequence.

## Test 1 review: derivatives and Cauchy-Riemann (Chapter 3) (Howell 3.1, 3.2)

- f′(z₀) = lim(z→z₀) (f(z) − f(z₀))/(z − z₀), the same limit from every direction. The calculus rules hold. Example: for z² + z the difference quotient is 2z + h + 1 → 2z + 1.
- Not differentiable: Re z (the quotient is 1 for real h and 0 for imaginary h) and z̄. |z|² is differentiable only at 0, so it is analytic nowhere.
- Cauchy-Riemann: u_x = v_y and u_y = −v_x, and then f′ = u_x + iv_x. If the partials are continuous and satisfy the equations, f is differentiable there.
- Analytic at z₀: differentiable on a whole disk around z₀. Entire: analytic on the whole plane.
- e^x(cos y + i sin y) satisfies Cauchy-Riemann everywhere, so it is entire and equals its own derivative. That function is e^z.
- If f is entire and u is constant, then u_x = u_y = 0, so v_y = v_x = 0 and f is constant.

**Note:** Bridges into Test 2: analytic means Cauchy-Riemann, and Cauchy-Riemann with Green's theorem is the proof of Cauchy-Goursat. A power series can be differentiated term by term inside its disk, so it is analytic there. 1/z is analytic except at 0, the model singular point, whose loop integral is 2πi.

## Test 1 proof formats

Five formats cover the Test 1 "Proof Examples" and the proof topics of Chapters 1 to 3. The image-of-a-set proof (Proof Example 4) is the into and onto format of Part D. In one line each:

- **Test 1: write z = x + iy and compute both sides.** Let z = x + iy. Compute the left side. Compute the right side. They are the same expression, so the identity holds.
- **Test 1: two paths, two limits (a limit or derivative does not exist).** Simplify. Path 1 (real axis): limit L₁. Path 2 (imaginary axis): limit L₂. L₁ ≠ L₂, so the limit does not exist. For "not differentiable": the same with the difference quotient and h.
- **Test 1: derivative from the limit definition.** Write (f(z + h) − f(z))/h. Expand and cancel h. Let h → 0. The limit exists for every z, so f′(z) = that limit.
- **Test 1: Cauchy-Riemann with continuous partials (differentiable, analytic, entire).** Name u, v. Compute u_x, u_y, v_x, v_y. Check u_x = v_y and u_y = −v_x. The partials are continuous and satisfy the equations on ⟨the set⟩, so f is differentiable there. f′ = u_x + iv_x.
- **Test 1: Cauchy-Riemann to show a function is constant.** Hypothesis gives two partials equal to 0. Cauchy-Riemann gives the other two equal to 0. So f′ = u_x + iv_x = 0 on a domain, and f is constant.

### Proof format 12: Test 1: write z = x + iy and compute both sides

**When:** "Show that ⟨an identity about conjugates, moduli, real and imaginary parts⟩", or "prove that ⟨a composition / sum⟩ has ⟨a form⟩".

**The idea:** An identity between complex expressions is proved by writing every number in Cartesian form and simplifying each side separately until the two sides are visibly the same. Do not start from the equation you want and work on both sides at once.

**The format to memorize:**

Step 1: Name the variables. Let z₁ = x₁ + iy₁ and z₂ = x₂ + iy₂ ⟨or: let T₁(z) = az + b, T₂(z) = cz + d with a, c ≠ 0⟩. **Why:** Every complex number has a Cartesian form with real x and y. [Complex number, Definitions 1.2.1 to 1.2.6; Real and imaginary parts, Definitions 1.2.8 and 1.2.9]

Step 2: Compute the left side. ⟨left side⟩ = ⟨multiply out, use i² = −1⟩ = ⟨real part⟩ + i⟨imaginary part⟩. **Why:** The definitions: z̄ = x − iy, |z| = √(x² + y²), and the product rule. [Conjugate, Definition 1.2.10, Theorem 1.2.12; Modulus, Definition 1.3.4; Powers of i]

Step 3: Compute the right side. ⟨right side⟩ = ⟨the same kind of simplification⟩. **Why:** The same definitions. [Conjugate, Definition 1.2.10, Theorem 1.2.12]

Step 4: Compare. The two sides are the same expression. Therefore ⟨the identity⟩. **Why:** Two complex numbers are equal when their real parts and their imaginary parts are equal. [Real and imaginary parts, Definitions 1.2.8 and 1.2.9]

- **Trap:** Writing the claim as the first line and manipulating both sides. Work on one side at a time.
- **Trap:** For a composition: forgetting the condition ac ≠ 0 that makes the result a linear transformation.

**Worked example:** Test 1 review P1: conjugate of a product. **More practice:** Test 1 review P2: |z| = √(z z̄); Test 1 review P3: composition of two linear transformations.

### Proof format 13: Test 1: two paths, two limits (a limit or derivative does not exist)

**When:** "Show that lim(z→z₀) f(z) does not exist", or "show that f is not differentiable" for Re z, z̄, |z|².

**The idea:** A complex limit must give the same value along every path into the point. So one pair of paths with different limits kills it. The standard pair is the real axis (y = 0, or h real) and the imaginary axis (x = 0, or h = ik). "Not differentiable" is the same proof applied to the difference quotient (f(z + h) − f(z))/h.

**The format to memorize:**

Step 1: Simplify. With z = x + iy ⟨or: the difference quotient is (f(z + h) − f(z))/h = …⟩, the expression is ⟨simplified form⟩. **Why:** Definition of the limit, or of the derivative. [Limit of a function; Complex derivative]

Step 2: First path. Along the real axis ⟨y = 0 / h real⟩ the expression is ⟨…⟩ → ⟨L₁⟩. **Why:** A path into the point. [Limit of a function]

Step 3: Second path. Along the imaginary axis ⟨x = 0 / h = ik⟩ the expression is ⟨…⟩ → ⟨L₂⟩. **Why:** A second path into the same point. [Limit of a function]

Step 4: Conclude. L₁ ≠ L₂, and a limit must be the same along every path. Therefore the limit does not exist ⟨so f is not differentiable at z⟩. **Why:** If the limit existed, every path would give it. [Limit of a function; Contrapositive and contradiction]

- **Trap:** Two paths that agree prove nothing. To show a limit exists you need an argument that covers every path.
- **Trap:** For "not differentiable" there is a second route: show the Cauchy-Riemann equations fail (u_x ≠ v_y).

**Worked example:** Test 1 review P5: a limit that does not exist. **More practice:** Test 1 review P6: Re z is not differentiable; Test 1 review 3.1.2: |z|² is differentiable only at 0.

### Proof format 14: Test 1: derivative from the limit definition

**When:** "Use the limit definition of the derivative to show f is differentiable and find f′(z)."

**The idea:** Write the difference quotient, expand the top, and cancel the factor h. What is left has no h underneath, so the limit is found by setting h = 0, and it does not depend on the direction of h.

**The format to memorize:**

Step 1: Write the difference quotient. (f(z + h) − f(z))/h = ⟨substitute⟩. **Why:** Definition of the derivative: f′(z) = lim(h→0) (f(z + h) − f(z))/h. [Complex derivative]

Step 2: Simplify. = ⟨expand, cancel, divide by h⟩ = ⟨expression with no h in a denominator⟩. **Why:** Algebra; h ≠ 0 while the limit is being taken. [Complex number, Definitions 1.2.1 to 1.2.6]

Step 3: Take the limit. As h → 0 this tends to ⟨f′(z)⟩, for every z and from every direction. **Why:** A polynomial in h is continuous. [Limit of a function; Continuity]

Step 4: Conclude. So f is differentiable everywhere and f′(z) = ⟨…⟩. **Why:** The limit exists at every point. [Complex derivative]

- **Trap:** Plugging in h = 0 before cancelling: that gives 0/0.

**Worked example:** Test 1 review 3.1.1: derivative of z² + z from the limit definition.

### Proof format 15: Test 1: Cauchy-Riemann with continuous partials (differentiable, analytic, entire)

**When:** "Use the Cauchy-Riemann equations to verify that f is entire (or differentiable at …), then compute f′(z)."

**The idea:** Cauchy-Riemann is a test on the real and imaginary parts. Where the four first partials are continuous and satisfy u_x = v_y, u_y = −v_x, the function is differentiable, and f′ = u_x + iv_x. Differentiable on the whole plane is entire. Differentiable only on a line or at a point is not analytic there, because analytic needs a whole disk.

**The format to memorize:**

Step 1: Name u and v. f(z) = u(x, y) + iv(x, y) with u = ⟨…⟩ and v = ⟨…⟩. **Why:** Real and imaginary parts. [Real and imaginary parts, Definitions 1.2.8 and 1.2.9]

Step 2: Compute the four partials. u_x = ⟨…⟩, u_y = ⟨…⟩, v_x = ⟨…⟩, v_y = ⟨…⟩. **Why:** Partial derivatives from calculus. [Cauchy-Riemann equations]

Step 3: Check the equations. u_x = v_y and u_y = −v_x hold ⟨at every point / exactly on the set …⟩. **Why:** The Cauchy-Riemann equations. [Cauchy-Riemann equations]

Step 4: Conclude. The partials are continuous and satisfy the Cauchy-Riemann equations ⟨everywhere⟩, so f is differentiable ⟨everywhere: f is entire⟩. **Why:** The sufficient conditions: continuous partials plus Cauchy-Riemann give differentiability. Entire means analytic on the whole plane. [Cauchy-Riemann equations; Analytic; Entire]

Step 5: The derivative. f′(z) = u_x + iv_x = ⟨…⟩. **Why:** The derivative taken in the x direction. [Complex derivative]

- **Trap:** Leaving out "continuous partials".
- **Trap:** Sign: u_y = −v_x, with the minus.
- **Trap:** Concluding "analytic" at a point where the equations hold only at that point (such as |z|² at 0). Practice on exactly this: Test 1 review 3.1.2.
- **Trap:** Quick self-test: f(z) = z² has u = x² − y², v = 2xy, so u_x = 2x = v_y and u_y = −2y = −v_x everywhere: entire, with f′ = 2x + 2iy = 2z.

**Worked example:** Test 1 review 3.2.1: Cauchy-Riemann for e^x(cos y + i sin y).

### Proof format 16: Test 1: Cauchy-Riemann to show a function is constant

**When:** "Suppose f = u + iv is analytic (entire) and ⟨u is constant / v is constant / f is real-valued / |f| is constant⟩. Prove f is constant."

**The idea:** The hypothesis kills two of the four partial derivatives. The Cauchy-Riemann equations tie the other two to them, so all four vanish. Then f′ = u_x + iv_x = 0 everywhere, and a function with zero derivative on a domain is constant.

**The format to memorize:**

Step 1: Differentiate the hypothesis. ⟨u = c⟩ everywhere, so ⟨u_x = 0 and u_y = 0⟩. **Why:** The partial derivatives of a constant are 0. [Real and imaginary parts, Definitions 1.2.8 and 1.2.9]

Step 2: Apply Cauchy-Riemann. f is analytic, so u_x = v_y and u_y = −v_x. Hence ⟨v_y = 0 and v_x = 0⟩. **Why:** An analytic function satisfies the Cauchy-Riemann equations. [Cauchy-Riemann equations; Analytic]

Step 3: Compute the derivative. f′(z) = u_x + iv_x = 0 for every z. **Why:** The formula for f′ in terms of the partials. [Complex derivative]

Step 4: Conclude. f′ = 0 throughout a domain, so f is constant. **Why:** Zero derivative on a domain (open and connected) means constant. [Domain]

- **Trap:** Using only one Cauchy-Riemann equation. You need both to kill both partials of v.
- **Trap:** For |f| constant: differentiate u² + v² = c in x and in y, then use Cauchy-Riemann to solve the two equations.

**Worked example:** Test 1 review P7: entire with constant real part is constant.

## The 29 Test 1 review problems, worked

In the order of the Test 1 review sheet, in the same step style as the Test 2 solutions. The site's Test 1 map shows each problem a second way (Cartesian route and polar route).

### Chapter 1

#### Test 1 review 1.1.1: product and quotient in the form x + iy

**Problem.** Let z₁ = 3 − 2i and z₂ = −1 + 4i. Compute z₁z₂ and z₁/z₂ in the form x + iy.

**The idea:** Multiply by the definition; the polar column checks the modulus √13·√17 = √221 and Arg(z₁z₂). For division, multiply top and bottom by the mirror of z₂ so the spins cancel.

**Step 1: Multiply out.** z₁z₂ = (3 − 2i)(−1 + 4i) = −3 + 12i + 2i − 8i².

**Step 2: Use i² = −1.** −8i² = 8, so z₁z₂ = 5 + 14i.

**Step 3: Divide: multiply by the conjugate of the bottom.** z₁/z₂ = ((3 − 2i)(−1 − 4i))/((−1 + 4i)(−1 − 4i)) = (−3 − 12i + 2i + 8i²)/(1 + 16) = (−11 − 10i)/17.

**Step 4: Write as x + iy.** z₁/z₂ = −11/17 − (10/17) i.

**Answer:** z1 z2 = 5 + 14i; z1/z2 = -11/17 - (10/17)i

- **Trap:** Forgetting that zz̄ = x² + y² is real: the bottom is 1 + 16 = 17, not 1 − 16.

#### Test 1 review 1.1.2: imaginary part of a conjugate

**Problem.** Find Im(conj(z₁ − z₂)) for z₁ = 3 − 2i and z₂ = −1 + 4i.

**The idea:** Two slides and a mirror: 4 − 6i mirrored is 4 + 6i.

**Step 1: Subtract.** z₁ − z₂ = (3 + 1) + (−2 − 4)i = 4 − 6i.

**Step 2: Conjugate.** conj(4 − 6i) = 4 + 6i.

**Step 3: Read the imaginary part.** Im(4 + 6i) = 6.

**Answer:** Im(conj(z1 - z2)) = Im(4 + 6i) = 6

- **Trap:** Im is the real number 6, not 6i.

#### Test 1 review 1.2.1: sketch the circle |z − (1 + 2i)| = 3

**Problem.** Sketch the set of points in the complex plane that satisfy |z − (1 + 2i)| = 3.

**The idea:** "Distance from 1 + 2i equals 3" is a circle; no algebra.

**Step 1: Read the modulus as a distance.** |z − (1 + 2i)| is the distance from z to the point 1 + 2i.

**Step 2: Name the set.** The points at distance 3 from 1 + 2i form the circle with centre 1 + 2i and radius 3.

**Step 3: Cartesian equation and sketch.** With z = x + iy: (x − 1)² + (y − 2)² = 9. Sketch: centre (1, 2); the circle passes through (4, 2), (−2, 2), (1, 5), (1, −1).

**Answer:** circle, center 1 + 2i, radius 3: (x - 1)^2 + (y - 2)^2 = 9

- **Trap:** Centre −(1 + 2i). The form is |z − a| = r with a = 1 + 2i.

#### Test 1 review 1.2.2: distance between two points

**Problem.** Find the distance between 4 + 3i and −1 + i.

**The idea:** Distance is the length of one slide: |5 + 2i|.

**Step 1: Subtract.** (4 + 3i) − (−1 + i) = 5 + 2i.

**Step 2: Take the modulus.** Distance = |5 + 2i| = √(25 + 4) = √29 ≈ 5.385.

**Answer:** distance = |5 + 2i| = sqrt(29) = 5.385

#### Test 1 review 1.3.1: polar and exponential form of −1 + i√3

**Problem.** Write z = −1 + i√3 in polar form r(cos θ + i sin θ) and exponential form re^(iθ). What is Arg(z)?

**The idea:** Read the polar address of the dot at (−1, √3): length 2, second quadrant, Arg z = 120°.

**Step 1: Modulus.** r = |z| = √((−1)² + (√3)²) = √4 = 2.

**Step 2: Quadrant and reference angle.** x < 0 and y > 0: quadrant II. tan θ_ref = √3/1, so θ_ref = π/3 and θ = π − π/3 = 2π/3.

**Step 3: Write both forms.** z = 2(cos 2π/3 + i sin 2π/3) = 2e^(i2π/3).

**Step 4: State Arg.** 2π/3 lies in (−π, π], so Arg z = 2π/3. (And arg z = {2π/3 + 2πk}.)

**Answer:** z = 2(cos(2pi/3) + i sin(2pi/3)) = 2e^(i 2pi/3); Arg z = 2pi/3; arg z = {2pi/3 + 2 pi k}

- **Trap:** Taking arctan(−√3) = −π/3 as the angle. That is quadrant IV; locate the quadrant first.

#### Test 1 review 1.3.2: (√3 + i)¹⁰ by polar form

**Problem.** Use polar form to compute (√3 + i)¹⁰. Express the final answer in Cartesian form x + iy.

**The idea:** The same move (turn π/6, stretch 2) ten times; wrap 10π/6 onto the home step −π/3.

**Step 1: Polar form of the base.** |√3 + i| = √(3 + 1) = 2 and the point is in quadrant I with tan θ = 1/√3, so θ = π/6: √3 + i = 2e^(iπ/6).

**Step 2: Raise to the power (De Moivre).** (2e^(iπ/6))¹⁰ = 2¹⁰e^(i10π/6) = 1024 e^(i5π/3).

**Step 3: Convert back.** cos 5π/3 = 1/2 and sin 5π/3 = −√3/2, so (√3 + i)¹⁰ = 1024(1/2 − (√3/2) i) = 512 − 512√3 i.

**Answer:** (sqrt(3) + i)^10 = 1024 e^(i 5pi/3) = 512 - 512 sqrt(3) i (about 512 - 886.81i); Arg = -pi/3

**Note:** 5π/3 is the same direction as −π/3, which is the Arg of the answer.

- **Trap:** Multiplying the modulus by 10 instead of raising it: 2¹⁰ = 1024, not 20.

#### Test 1 review 1.4.1: the 5th roots of unity

**Problem.** Find and sketch the 5th roots of unity.

**The idea:** Divide the staircase of 1 (arg 1 = {2πk}) by 5: five points 72° apart on the unit circle.

**Step 1: Write 1 in polar form with every angle.** 1 = e^(i2πk), k any integer.

**Step 2: Take fifth roots.** z⁵ = 1 gives |z| = 1 and 5θ = 2πk, so zₖ = e^(i2πk/5) for k = 0, 1, 2, 3, 4. (k = 5 repeats k = 0.)

**Step 3: List and sketch.** 1, e^(i2π/5) ≈ 0.309 + 0.951i, e^(i4π/5) ≈ −0.809 + 0.588i, e^(i6π/5) ≈ −0.809 − 0.588i, e^(i8π/5) ≈ 0.309 − 0.951i. Sketch: five points on the unit circle, 72 degrees apart, starting at 1: a regular pentagon.

**Answer:** z_k = e^(i 2 pi k/5), k = 0..4: 1; 0.309 + 0.951i; -0.809 + 0.588i; -0.809 - 0.588i; 0.309 - 0.951i; all but 1 are primitive

- **Trap:** Stopping at one root. An n-th root problem has n answers.

#### Test 1 review 1.4.2: the 4th roots of −16

**Problem.** Find all the 4th roots of −16. Express answers in both exponential and Cartesian forms.

**The idea:** −16 is 16 at Arg π; divide the staircase arg(−16) by 4: radius 2, angles π/4 + kπ/2.

**Step 1: Polar form of −16 with every angle.** −16 = 16e^(i(π + 2πk)).

**Step 2: Take fourth roots.** |z| = 16^(1/4) = 2 and θ = (π + 2πk)/4, k = 0, 1, 2, 3: 2e^(iπ/4), 2e^(i3π/4), 2e^(i5π/4), 2e^(i7π/4).

**Step 3: Convert to Cartesian.** 2 cos π/4 = 2 sin π/4 = √2, so the roots are √2 + √2 i, −√2 + √2 i, −√2 − √2 i, √2 − √2 i.

**Answer:** 2e^(i pi/4), 2e^(i 3pi/4), 2e^(i 5pi/4), 2e^(i 7pi/4) = sqrt(2) + sqrt(2)i, -sqrt(2) + sqrt(2)i, -sqrt(2) - sqrt(2)i, sqrt(2) - sqrt(2)i; as Arg values the angles are pi/4, 3pi/4, -3pi/4, -pi/4

- **Trap:** Using angle 0 for −16. A negative real number has angle π.

#### Test 1 review 1.4.3: solve z² − 4z + 13 = 0

**Problem.** Use the quadratic formula to solve z² − 4z + 13 = 0.

**The idea:** (z − 2)² = −9, so z − 2 is a square root of −9 (±3i), then slide by 2; the roots are a mirror pair.

**Step 1: Quadratic formula.** z = (4 ±√(16 − 52))/2 = (4 ±√(−36))/2.

**Step 2: Square root of a negative number.** √(−36) = 6i (the two square roots of −36 are ±6i, and the ± covers both).

**Step 3: Simplify.** z = (4 ±6i)/2 = 2 ±3i.

**Answer:** z = (4 +- sqrt(-36))/2 = 2 + 3i or 2 - 3i

**Note:** Check: (2 + 3i)² − 4(2 + 3i) + 13 = (−5 + 12i) − 8 − 12i + 13 = 0. Real coefficients give a conjugate pair.

#### Test 1 review 1.5.1: parameterize a line segment

**Problem.** Find a parameterization of the line from 2 + i to −3 − 3i.

**The idea:** A slide that grows with time: start + t·(end − start).

**Step 1: Write the formula.** The segment from z₀ to z₁ is z(t) = z₀ + t(z₁ − z₀), 0 ≤ t ≤ 1.

**Step 2: Direction.** z₁ − z₀ = (−3 − 3i) − (2 + i) = −5 − 4i.

**Step 3: Substitute.** z(t) = (2 + i) + t(−5 − 4i) = (2 − 5t) + i(1 − 4t), 0 ≤ t ≤ 1. Check: z(0) = 2 + i, z(1) = −3 − 3i.

**Answer:** z(t) = (2 - 5t) + i(1 - 4t), 0 <= t <= 1

- **Trap:** Leaving out the interval 0 ≤ t ≤ 1. Without it the formula is the whole line.

#### Test 1 review 1.5.2: open, closed, connected, bounded?

**Problem.** Consider S = {z ∈ ℂ: 1 < |z + i| ≤ 3}. Is S open, closed, or neither? Is S bounded? What are the boundary points of S? Is S a domain? Why or why not?

**The idea:** An annulus around −i; the inner circle is left out, the outer circle is kept in; decide each word by looking at a tiny disk.

**Step 1: Describe the set.** |z + i| = |z − (−i)| is the distance to −i. S is the ring (annulus) around −i between radius 1 and radius 3; the inner circle is left out, the outer circle is included.

**Step 2: Open? Closed?.** Not open: a point on the outer circle |z + i| = 3 is in S, but every disk around it contains points outside S. Not closed: the points of the inner circle |z + i| = 1 are boundary points of S that are not in S. So S is neither.

**Step 3: Bounded? Boundary?.** Bounded: S lies inside the disk |z| < 5. Boundary points: the two circles |z + i| = 1 and |z + i| = 3.

**Step 4: Domain?.** A domain is an open connected set. S is connected but not open, so it is not a domain. (It is a region.)

**Answer:** neither open nor closed; bounded; boundary = {|z + i| = 1} union {|z + i| = 3}; not a domain (not open); it is a region (connected)

- **Trap:** "Not open, so closed." A set can be neither.

### Chapter 2

#### Test 1 review 2.1.1: u + iv form of z² + iz

**Problem.** Express f(z) = z² + iz in the form u(x, y) + iv(x, y) and u(r, θ) + iv(r, θ).

**The idea:** Expand (x + iy)² + i(x + iy); or, with θ a name for arg z, r²e^(2iθ) + re^(i(θ + π/2)) because i is a quarter turn.

**Step 1: Substitute z = x + iy.** f(z) = (x + iy)² + i(x + iy) = x² − y² + 2ixy + ix − y.

**Step 2: Collect real and imaginary parts.** u(x, y) = x² − y² − y and v(x, y) = 2xy + x.

**Step 3: Substitute z = re^(iθ).** z² = r²(cos 2θ + i sin 2θ) and iz = ir(cos θ + i sin θ) = −r sin θ + ir cos θ.

**Step 4: Collect.** u(r, θ) = r² cos 2θ − r sin θ and v(r, θ) = r² sin 2θ + r cos θ.

**Answer:** u = x^2 - y^2 - y, v = 2xy + x; u = r^2 cos(2 theta) - r sin(theta), v = r^2 sin(2 theta) + r cos(theta)

**Note:** Check at z = 1 + i: f = 2i + i − 1 = −1 + 3i, and u = 1 − 1 − 1 = −1, v = 2 + 1 = 3.

#### Test 1 review 2.1.2: image of the line x = 2 under z²

**Problem.** Determine the image of the vertical line x = 2 under w = z². Describe the resulting curve in the w-plane.

**The idea:** Push the line forward with y as the clock: u = 4 − y², v = 4y; eliminate y.

**Step 1: Parameterize the line.** Points of the line are z = 2 + iy, y real.

**Step 2: Apply the map.** w = z² = (2 + iy)² = (4 − y²) + 4iy, so u = 4 − y² and v = 4y.

**Step 3: Eliminate the parameter.** y = v/4, so u = 4 − v²/16.

**Step 4: Describe.** A parabola in the w-plane with vertex at w = 4, opening to the left, crossing the v-axis at v = ±8.

**Answer:** parabola u = 4 - v^2/16 (vertex 4, opens left, focus 0)

#### Test 1 review 2.1.3: image of the line x = 2 under iz − 2i

**Problem.** Find the image of the line x = 2 under f(z) = iz − 2i. What does this linear transformation do to the plane in general?

**The idea:** i(z − 2): slide left 2, quarter turn; the line x = 2 lands on the real axis.

**Step 1: Parameterize the line.** z = 2 + iy, y real.

**Step 2: Apply the map.** f(z) = i(2 + iy) − 2i = 2i − y − 2i = −y.

**Step 3: Describe the image.** −y takes every real value, so the image is the real axis v = 0.

**Step 4: In general.** f(z) = iz − 2i with i = e^(iπ/2): rotate the plane by π/2 counterclockwise about 0 (no stretch, since |i| = 1), then translate by −2i. Equivalently f(z) = i(z − 2): translate by −2, then rotate.

**Answer:** the real axis (v = 0); in general: rotate by pi/2 (a quarter turn) counterclockwise, then slide by -2i

#### Test 1 review 2.2.1: image of a sector under z³

**Problem.** Find the image of the sector 0 < arg(z) < π/4 under w = z³.

**The idea:** zⁿ multiplies every name of arg z by n; the fan opens three times wider.

**Step 1: Write z in polar form.** z = re^(iθ) with r > 0 and 0 < θ < π/4.

**Step 2: Apply the map.** w = z³ = r³e^(i3θ): the modulus is cubed and the angle is tripled.

**Step 3: Translate the conditions.** r³ takes every positive value, and 0 < 3θ < 3π/4.

**Step 4: Describe the image.** The sector 0 < arg w < 3π/4.

**Answer:** the sector 0 < arg w < 3pi/4

- **Trap:** Cubing the angle bound instead of tripling it.

#### Test 1 review 2.2.2: principal square root of 2i

**Problem.** Compute the principal value of the square root of 2i, i.e. (2i)^(1/2) on the principal branch.

**The idea:** |2i| = 2 and Arg(2i) = π/2; take the square root of the length and halve the angle.

**Step 1: Polar form with the principal angle.** 2i = 2e^(iπ/2), and Arg(2i) = π/2.

**Step 2: Principal square root.** z^(1/2) = √r e^(i Arg z/2), so (2i)^(1/2) = √2 e^(iπ/4).

**Step 3: Convert.** √2(√2/2 + (√2/2) i) = 1 + i.

**Answer:** (2i)^(1/2) = sqrt(2) e^(i Arg(2i)/2) = sqrt(2) e^(i pi/4) = 1 + i, using Arg(2i) = pi/2 (the other square root is -1 - i)

**Note:** Check: (1 + i)² = 1 + 2i − 1 = 2i. The other square root is −1 − i; it is not the principal value.

#### Test 1 review 2.3.1: a limit along two paths

**Problem.** Find lim(z→0) (x² − y² + i2xy)/(x² + y²) as z → 0 along the curve y = x².

**The idea:** The expression is z/conj z = e^(2iθ) (θ a name for arg z): it remembers only the direction; y = x² arrives tangent to the real axis.

**Step 1: Substitute the curve.** On y = x²: (x² − x⁴ + 2ix³)/(x² + x⁴).

**Step 2: Cancel x².** For x ≠ 0 this is (1 − x² + 2ix)/(1 + x²).

**Step 3: Take the limit.** As x → 0: (1 − 0 + 0)/(1 + 0) = 1.

**Answer:** 1 along y = x^2 (the full limit at 0 does not exist)

**Note:** The expression is z²/(|z|²) = z/(z̄). Along the imaginary axis (x = 0) it is (−y²)/y² = −1. Two paths give 1 and −1, so the full limit at 0 does not exist; the problem only asks for the one path.

#### Test 1 review 2.4.1: a cube-root branch continuous on the negative axis

**Problem.** Find a branch of the cube root of z that is continuous along the negative x-axis.

**The idea:** Choose a window of steps whose seam is not the negative real axis.

**Step 1: See the problem.** The principal cube root r^(1/3)e^(i Arg z/3) uses −π < Arg z ≤ π. Arg jumps across the negative real axis, so that branch is not continuous there.

**Step 2: Move the cut.** Choose the angle in a window whose ends are not at the negative real axis: write z = re^(iθ) with 0 < θ ≤ 2π (the professor's log_α convention, α < θ ≤ α + 2π, with α = 0). The cut is now the positive real axis.

**Step 3: Define the branch.** f(z) = r^(1/3)e^(iθ/3), 0 < θ ≤ 2π.

**Step 4: Check.** The negative real axis is θ = π, in the middle of the window, so θ and f are continuous there. For example f(−1) = e^(iπ/3) = 1/2 + (√3/2) i, and f(−1)³ = e^(iπ) = −1.

**Answer:** f(z) = r^(1/3) e^(i theta/3), with theta the name of arg z chosen in 0 < theta < 2pi (cut on the positive real axis); f(-1) = e^(i pi/3) = 1/2 + (sqrt(3)/2) i

**Note:** The same idea returns on Test 2 as the branches log_α of the logarithm: choosing a branch is choosing where the cut goes.

#### Test 1 review 2.5.1: image of the circle |z − 1| = 1 under 1/z

**Problem.** Find the image of the circle |z − 1| = 1 under w = 1/z.

**The idea:** z = 2cos θ e^(iθ) on the circle (θ = Arg z), so 1/z = ½ − (i/2)tan θ; 0 goes to ∞ so the circle must open into a line.

**Step 1: Write the circle in x and y.** |z − 1| = 1 is (x − 1)² + y² = 1, that is x² + y² = 2x.

**Step 2: Write the map.** w = 1/z = z̄/(|z|²) = (x − iy)/(x² + y²), so u = x/(x² + y²) and v = (−y)/(x² + y²).

**Step 3: Use the circle.** On the circle (with z ≠ 0): u = x/(2x) = 1/2, while v = (−y)/(2x) takes every real value.

**Step 4: Describe the image.** The vertical line Re w = 1/2. The point z = 0 of the circle goes to ∞, which is why a circle through 0 opens into a line.

**Answer:** the line Re w = 1/2

### Chapter 3

#### Test 1 review 3.1.1: derivative of z² + z from the limit definition

**Problem.** Use the limit definition of the derivative to show f(z) = z² + z is differentiable everywhere and find f′(z).

**The idea:** The quotient is 2z + 1 + Δz, no direction in sight.

**Step 1: Write the difference quotient.** (f(z + h) − f(z))/h = ((z + h)² + (z + h) − z² − z)/h.

**Step 2: Simplify.** = (2zh + h² + h)/h = 2z + h + 1 for h ≠ 0.

**Step 3: Take the limit.** As h → 0 (from any direction) this tends to 2z + 1. The limit exists for every z.

**Step 4: Conclude.** So f is differentiable everywhere and f′(z) = 2z + 1.

**Answer:** f'(z) = 2z + 1, for every z

#### Test 1 review 3.1.2: |z|² is differentiable only at 0

**Problem.** Let f(z) = |z|². Show f is differentiable only at z = 0, and thus nowhere analytic.

**The idea:** The quotient tends to conj z + z e^(−2iφ) (φ names arg h): a circle of radius |z|, a point only at 0.

**Step 1: Write the difference quotient.** With |z|² = zz̄: ((z + h)(z̄ + h̄) − zz̄)/h = z̄ + z h̄/h + h̄.

**Step 2: Approach along the real axis.** For real h: h̄/h = 1, and the quotient tends to z̄ + z.

**Step 3: Approach along the imaginary axis.** For h = ik with k real: h̄/h = −1, and the quotient tends to z̄ − z.

**Step 4: Compare.** The two limits agree only if z̄ + z = z̄ − z, that is z = 0. So f is not differentiable at any z ≠ 0. At z = 0 the quotient is h̄ → 0, so f′(0) = 0.

**Step 5: Conclude.** Analytic at a point means differentiable on a whole disk around it. f is differentiable only at the single point 0, so it is analytic nowhere.

**Answer:** differentiable only at z = 0 (f'(0) = 0); nowhere analytic

- **Trap:** Stopping at "differentiable at 0, so analytic at 0". Analytic needs a neighbourhood.

#### Test 1 review 3.2.1: Cauchy-Riemann for e^x(cos y + i sin y)

**Problem.** Given f(z) = e^x(cos y + i sin y), use the Cauchy–Riemann equations to verify f is entire. Then compute f′(z).

**The idea:** u_x = v_y = e^x cos y, u_y = −v_x = −e^x sin y, continuous everywhere: no mirror part.

**Step 1: Name u and v.** u(x, y) = e^x cos y and v(x, y) = e^x sin y.

**Step 2: Compute the four partials.** u_x = e^x cos y, u_y = −e^x sin y, v_x = e^x sin y, v_y = e^x cos y.

**Step 3: Check the Cauchy-Riemann equations.** u_x = v_y and u_y = −v_x at every point (x, y).

**Step 4: Check continuity and conclude.** The four partials are continuous everywhere and satisfy the Cauchy-Riemann equations everywhere, so f is differentiable at every point: f is entire.

**Step 5: Compute the derivative.** f′(z) = u_x + iv_x = e^x cos y + ie^x sin y = f(z).

**Answer:** entire; f'(z) = e^x cos y + i e^x sin y = f(z)

**Note:** This function is e^z; the computation is the proof that e^z is entire and equals its own derivative.

- **Trap:** Leaving out "the partials are continuous". The Cauchy-Riemann equations alone are not enough for differentiability.

### Proof Examples

#### Test 1 review P1: conjugate of a product

**Problem.** Show that z̄₁ · z̄₂ = conj(z₁z₂).

**The idea:** Mirror negates names of arg, and −θ₁ − θ₂ = −(θ₁ + θ₂); in C, expand both sides.

**Step 1: Name the variables.** Let z₁ = x₁ + iy₁ and z₂ = x₂ + iy₂.

**Step 2: Compute the left side.** z̄₁ · z̄₂ = (x₁ − iy₁)(x₂ − iy₂) = (x₁x₂ − y₁y₂) − i(x₁y₂ + x₂y₁).

**Step 3: Compute the right side.** z₁z₂ = (x₁x₂ − y₁y₂) + i(x₁y₂ + x₂y₁), so conj(z₁z₂) = (x₁x₂ − y₁y₂) − i(x₁y₂ + x₂y₁).

**Step 4: Compare.** The two sides are the same expression. Therefore z̄₁ · z̄₂ = conj(z₁z₂).

**Answer:** conj(z1) conj(z2) = (x1 x2 - y1 y2) - i(x1 y2 + x2 y1) = conj(z1 z2)

#### Test 1 review P2: |z| = √(z z̄)

**Problem.** Show that |z| = √(z · z̄).

**The idea:** Spin and unspin cancel: re^(iθ)·re^(−iθ) = r² (θ a name for arg z).

**Step 1: Name the variables.** Let z = x + iy, so z̄ = x − iy and |z| = √(x² + y²) by definition.

**Step 2: Compute z·z̄.** zz̄ = (x + iy)(x − iy) = x² − ixy + ixy − i²y² = x² + y².

**Step 3: Take the square root.** x² + y² is a nonnegative real number, so √(zz̄) = √(x² + y²) = |z|.

**Answer:** z conj(z) = x^2 + y^2 = |z|^2, so |z| = sqrt(z conj(z)); for z = 3 - 2i that is sqrt(13)

#### Test 1 review P3: composition of two linear transformations

**Problem.** Prove that the composition of two linear transformations is a linear transformation.

**The idea:** a(cz + d) + b = (ac)z + (ad + b): spins add, stretches multiply.

**Step 1: Name the maps.** A linear transformation has the form T(z) = az + b with a ≠ 0. Let T₁(z) = az + b and T₂(z) = cz + d with a ≠ 0 and c ≠ 0.

**Step 2: Compose.** T₁(T₂(z)) = a(cz + d) + b = (ac)z + (ad + b).

**Step 3: Check the form.** This is Az + B with A = ac and B = ad + b, and A ≠ 0 because a ≠ 0 and c ≠ 0.

**Step 4: Conclude.** Therefore the composition of two linear transformations is a linear transformation.

**Answer:** a(cz + d) + b = (ac) z + (ad + b): linear with coefficient ac and shift ad + b

- **Trap:** Forgetting to say why ac ≠ 0.

#### Test 1 review P4: image of the unit circle under (1 + i)z

**Problem.** Show that the image of the circle of radius 1 centered at 0 under f(z) = (1 + i)z is the circle of radius √2 centered at 0.

**The idea:** 1 + i = √2e^(iπ/4): stretch by √2, spin by Arg = 45°; and every point of the big circle is hit.

**Step 1: Name the sets.** Let A = {z: |z| = 1} and B = {w: |w| = √2}. "The image of A is B" is two claims: every point of A lands in B, and every point of B is hit.

**Step 2: Into.** If |z| = 1 then |f(z)| = |(1 + i)z| = |1 + i||z| = √2 · 1 = √2. So f(z) is in B.

**Step 3: Onto.** Take any w with |w| = √2. Choose z = w/(1 + i). Then |z| = |w|/|1 + i| = √2/√2 = 1, so z is in A, and f(z) = (1 + i) · w/(1 + i) = w.

**Step 4: Conclude.** Therefore the image of the unit circle under f is the circle of radius √2 centred at 0.

**Answer:** (1 + i) = sqrt(2) e^(i pi/4): w = sqrt(2) e^(i(t + pi/4)) covers the whole circle |w| = sqrt(2)

**Note:** This is the "into, onto" format of Test 2 without the one-to-one claim. Geometrically 1 + i = √2e^(iπ/4): stretch by √2, rotate by π/4.

- **Trap:** Proving only |f(z)| = √2. That shows the image is inside the circle, not that it is the whole circle.

#### Test 1 review P5: a limit that does not exist

**Problem.** Show that lim(z→0) (Re(1 + z) − 1)/z does not exist.

**The idea:** x/z = cos θ e^(−iθ) (θ a name for arg z) depends on direction: 1 along the real axis, 0 along the imaginary axis.

**Step 1: Simplify.** With z = x + iy: Re(1 + z) − 1 = (1 + x) − 1 = x. So the expression is x/z = x/(x + iy).

**Step 2: First path: the real axis.** z = x, y = 0: x/x = 1 → 1 as x → 0.

**Step 3: Second path: the imaginary axis.** z = iy, x = 0: 0/(iy) = 0 → 0 as y → 0.

**Step 4: Conclude.** The two paths give different limits, 1 ≠ 0. A limit must be the same along every path, so the limit does not exist.

**Answer:** x/z -> 1 along the real axis and 0 along the imaginary axis, so the limit does not exist

#### Test 1 review P6: Re z is not differentiable

**Problem.** Show that f(z) = Re(z) is not differentiable.

**The idea:** Same quotient as P5 at every point; or CR: u_x = 1 ≠ 0 = v_y; or: Re is a squash, not a spin-and-stretch.

**Step 1: Write the difference quotient.** At any point z: (f(z + h) − f(z))/h = (Re(z + h) − Re z)/h = (Re h)/h.

**Step 2: First path: real h.** h real: h/h = 1 → 1.

**Step 3: Second path: imaginary h.** h = ik, k real: 0/(ik) = 0 → 0.

**Step 4: Conclude.** The limit of the difference quotient does not exist, at any z. So f(z) = Re z is differentiable nowhere.

**Answer:** (Re(z + h) - Re z)/h = Re(h)/h is 1 for real h and 0 for imaginary h, so f is differentiable nowhere

**Note:** Second proof by the Cauchy-Riemann equations: u = x, v = 0, so u_x = 1 ≠ 0 = v_y at every point. A function that is differentiable at a point must satisfy the equations there.

#### Test 1 review P7: entire with constant real part is constant

**Problem.** Suppose f = u + iv is entire and u(x, y) = c (a real constant) everywhere. Use Cauchy–Riemann to prove f is constant.

**The idea:** u_x = u_y = 0, so CR forces v_x = v_y = 0, so f′ = 0 and f is constant.

**Step 1: Differentiate the hypothesis.** u(x, y) = c everywhere, so u_x = 0 and u_y = 0 everywhere.

**Step 2: Apply the Cauchy-Riemann equations.** f is entire, so u_x = v_y and u_y = −v_x at every point. Hence v_y = 0 and v_x = 0 everywhere.

**Step 3: Compute the derivative.** f′(z) = u_x + iv_x = 0 + i · 0 = 0 for every z.

**Step 4: Conclude.** A function whose derivative is 0 throughout a domain is constant there. The plane is a domain, so f is constant.

**Answer:** u = c gives u_x = u_y = 0; CR gives v_y = v_x = 0; so f' = 0 and f is constant

**Note:** Directly: v_x = v_y = 0 everywhere means v is a real constant k, so f = c + ik.

- **Trap:** Stopping at v_x = v_y = 0 without the last line that says why that makes f constant.

## Chapter 1 homework (HW1 to HW3), worked, with practice like it (Howell 1.2 to 1.6)

The assigned problems from Howell and Mathews, Chapter 1, in the same step style, each with its traps. After each set come practice problems taken from the same exercise sets of the book ("Like HW"). Numbers are those of the book's HTML edition.

### HW1: Section 1.2

#### HW1 · 1.2 #4(a): the conjugate of the conjugate

**Problem.** Verify Identity (1.2.4): conj(z̄) = z.

**The idea:** The conjugate is the mirror across the real axis. Mirror twice and you are back where you started.

**Step 1: Write z in parts.** Let z = x + iy be an arbitrary complex number, with x and y real.

**Step 2: Conjugate once.** By Definition 1.2.10 the conjugate changes the sign of the imaginary part: z̄ = x − iy.

**Step 3: Conjugate again.** z̄ = x + i(−y) has imaginary part −y. Changing its sign: conj(z̄) = x − i(−y) = x + iy.

**Step 4: Conclude.** x + iy = z, so conj(z̄) = z for every complex number z.

**Answer:** conj(z̄) = conj(x − iy) = x + iy = z

**Note:** The HTML edition prints Exercise 4 as one line, "Verify Identities (1.2.4)–(1.2.9)". Part (a) is taken as the first of the six numbered identities of Theorem 1.2.12.

- **Trap:** Checking one number, such as z = 2 + 3i. A proof needs an arbitrary z = x + iy.
- **Trap:** Changing the sign of the real part. The mirror is across the real axis, so only y changes sign.

#### HW1 · 1.2 #4(c) and (1.2.6): the conjugate of a product

**Problem.** Verify Identity (1.2.6): conj(z₁z₂) = z̄₁ z̄₂.

**The idea:** Write both numbers in parts, compute the left side, compute the right side, and see the same two parts.

**Step 1: Write both numbers in parts.** Let z₁ = x₁ + iy₁ and z₂ = x₂ + iy₂, with x₁, y₁, x₂, y₂ real.

**Step 2: Compute the left side.** z₁z₂ = (x₁x₂ − y₁y₂) + i(x₁y₂ + x₂y₁), so conj(z₁z₂) = (x₁x₂ − y₁y₂) − i(x₁y₂ + x₂y₁).

**Step 3: Compute the right side.** z̄₁ z̄₂ = (x₁ − iy₁)(x₂ − iy₂) = x₁x₂ − ix₁y₂ − ix₂y₁ + i²y₁y₂ = (x₁x₂ − y₁y₂) − i(x₁y₂ + x₂y₁).

**Step 4: Compare.** The two sides have the same real part and the same imaginary part, so conj(z₁z₂) = z̄₁ z̄₂.

**Answer:** conj(z₁z₂) = (x₁x₂ − y₁y₂) − i(x₁y₂ + x₂y₁) = z̄₁ z̄₂

**Note:** This is Exercise 4(c), the third identity of Theorem 1.2.12, and it is also the "(1.2.6)" that the assignment lists next to property (P5). If your sheet meant property (P6) there, (P6) is worked under "Like HW1".

- **Trap:** The sign of the last term: (−iy₁)(−iy₂) = i²y₁y₂ = −y₁y₂, not +y₁y₂.
- **Trap:** Starting from the equation you want and changing both sides until you reach 0 = 0. Compute each side on its own, then compare.

#### HW1 · 1.2 #4(e): Im z from z and its conjugate

**Problem.** Verify Identity (1.2.8): Im(z) = (z − z̄)/(2i).

**The idea:** Subtracting the mirror image cancels the real part and doubles the imaginary part.

**Step 1: Write z in parts.** Let z = x + iy with x and y real. Then z̄ = x − iy and Im(z) = y.

**Step 2: Subtract.** z − z̄ = (x + iy) − (x − iy) = 2iy.

**Step 3: Divide by 2i.** (z − z̄)/(2i) = 2iy/(2i) = y.

**Step 4: Conclude.** y = Im(z), so Im(z) = (z − z̄)/(2i).

**Answer:** (z − z̄)/(2i) = 2iy/(2i) = y = Im(z)

**Note:** Part (e) is taken as the fifth numbered identity, (1.2.8). If your sheet counts the two unnumbered lines of the theorem as well, the fifth line is (1.2.7), Re(z) = (z + z̄)/2, which is worked under "Like HW1".

- **Trap:** Dividing by 2 only. (z − z̄)/2 = iy, and Im(z) is the real number y, not iy.
- **Trap:** Writing z − z̄ = 2y. The i stays: iy − (−iy) = 2iy.

#### HW1 · 1.2 #5(a): roots of a real polynomial come in conjugate pairs

**Problem.** Let P(z) = aₙzⁿ + aₙ₋₁zⁿ⁻¹ + ⋯ + a₁z + a₀ be a polynomial of degree n. (a) Suppose that aₙ, aₙ₋₁, …, a₁, a₀ are all real. Show that, if z₁ is a root of P, then z̄₁ is also a root. In other words, the roots must be complex conjugates, something you likely learned without proof in high school.

**The idea:** Conjugate the whole equation P(z₁) = 0. The bar passes through sums and products, and it does nothing to a real coefficient.

**Step 1: Write the hypothesis.** z₁ is a root: P(z₁) = aₙz₁ⁿ + aₙ₋₁z₁ⁿ⁻¹ + ⋯ + a₁z₁ + a₀ = 0.

**Step 2: Conjugate both sides.** conj(P(z₁)) = conj(0) = 0.

**Step 3: Move the bar inside.** By (1.2.5) the conjugate of a sum is the sum of the conjugates, and by (1.2.6) the conjugate of a product is the product of the conjugates. Using (1.2.6) k − 1 times gives conj(z₁ᵏ) = (z̄₁)ᵏ. So conj(P(z₁)) = conj(aₙ) (z̄₁)ⁿ + conj(aₙ₋₁) (z̄₁)ⁿ⁻¹ + ⋯ + ā₁ z̄₁ + ā₀.

**Step 4: Use that the coefficients are real.** A real number is its own conjugate: conj(aₖ) = aₖ for every k. So conj(P(z₁)) = aₙ(z̄₁)ⁿ + aₙ₋₁(z̄₁)ⁿ⁻¹ + ⋯ + a₁z̄₁ + a₀ = P(z̄₁).

**Step 5: Conclude.** P(z̄₁) = conj(P(z₁)) = 0, so z̄₁ is a root of P.

**Answer:** P(z̄₁) = conj(P(z₁)) = conj(0) = 0

**Note:** Example: P(z) = z³ − 2z + 4 = (z + 2)(z² − 2z + 2) has the roots −2, 1 + i and 1 − i.

- **Trap:** Not saying where "real" is used. It is used exactly once, in conj(aₖ) = aₖ. With a non-real coefficient the claim is false: z − i has the root i and not −i.
- **Trap:** Reading the result as "there are always two roots". If z₁ is real, then z̄₁ = z₁ and the statement gives nothing new.

#### HW1 · 1.2 #5(b): a polynomial with an unpaired root

**Problem.** Let P(z) = aₙzⁿ + aₙ₋₁zⁿ⁻¹ + ⋯ + a₁z + a₀ be a polynomial of degree n. (b) Find an example of a polynomial that has some roots occurring as complex conjugates, and some not.

**The idea:** By part (a) the coefficients cannot all be real. Take a factor with a conjugate pair and multiply it by z − c with c not real.

**Step 1: Build a conjugate pair.** (z − i)(z + i) = z² + 1 has the roots i and −i, which are conjugates of each other.

**Step 2: Add a root without its conjugate.** Multiply by z − (1 + i): let P(z) = (z² + 1)(z − 1 − i). Its roots are i, −i and 1 + i.

**Step 3: Multiply out.** P(z) = z³ − (1 + i)z² + z − (1 + i).

**Step 4: Check that the conjugate of 1 + i is not a root.** P(1 − i) = ((1 − i)² + 1)((1 − i) − 1 − i) = (1 − 2i)(−2i) = −4 − 2i ≠ 0.

**Answer:** P(z) = (z² + 1)(z − 1 − i) = z³ − (1 + i)z² + z − (1 + i): roots i, −i (a pair) and 1 + i (alone)

**Note:** Many answers are right. Every one of them has at least one coefficient that is not real, as part (a) demands. This is the book's hint: multiply two well-chosen polynomials together.

- **Trap:** Choosing a real extra root, such as the factor z − 2. A real root is its own conjugate, so every root would still occur with its conjugate.
- **Trap:** Stopping at the factored form without checking that 1 − i is not a root.

#### HW1 · 1.2 #6(c): Im of a sum

**Problem.** Let z₁ = (x₁, y₁) and z₂ = (x₂, y₂) be arbitrary complex numbers. Prove or disprove the following. (c) Im(z₁ + z₂) = Im(z₁) + Im(z₂).

**The idea:** True. Addition adds the two addresses part by part, so the imaginary parts add.

**Step 1: Add by the definition.** By Definition 1.2.1, z₁ + z₂ = (x₁, y₁) + (x₂, y₂) = (x₁ + x₂, y₁ + y₂).

**Step 2: Read the left side.** The imaginary part is the second entry: Im(z₁ + z₂) = y₁ + y₂.

**Step 3: Read the right side.** Im(z₁) = y₁ and Im(z₂) = y₂, so Im(z₁) + Im(z₂) = y₁ + y₂.

**Step 4: Conclude.** Both sides equal y₁ + y₂. The statement is true for all z₁ and z₂.

**Answer:** True: Im(z₁ + z₂) = y₁ + y₂ = Im(z₁) + Im(z₂)

- **Trap:** "Proving" it with one pair of numbers. An example can only disprove; a true statement needs arbitrary z₁ and z₂.
- **Trap:** Writing Im(z₁) = iy₁. The imaginary part is the real number y₁.

#### HW1 · 1.2 #6(d): Im of a product (false)

**Problem.** Let z₁ = (x₁, y₁) and z₂ = (x₂, y₂) be arbitrary complex numbers. Prove or disprove the following. (d) Im(z₁z₂) = Im(z₁) Im(z₂).

**The idea:** False. Multiplication mixes the parts: Im(z₁z₂) = x₁y₂ + x₂y₁. One counterexample settles it: z₁ = z₂ = i.

**Step 1: Compute the left side in general.** By Definition 1.2.4, z₁z₂ = (x₁x₂ − y₁y₂, x₁y₂ + x₂y₁), so Im(z₁z₂) = x₁y₂ + x₂y₁.

**Step 2: Compute the right side.** Im(z₁) Im(z₂) = y₁y₂. The two expressions look different, so look for numbers where they differ.

**Step 3: Give a counterexample.** Take z₁ = z₂ = i = (0, 1). Then z₁z₂ = i² = −1, so Im(z₁z₂) = 0. But Im(z₁) Im(z₂) = 1 · 1 = 1.

**Step 4: Conclude.** 0 ≠ 1, so the statement is false.

**Answer:** False: for z₁ = z₂ = i, Im(i · i) = Im(−1) = 0 ≠ 1 = Im(i) Im(i)

- **Trap:** Stopping at "the formulas look different". Two different-looking formulas can still be equal; a disproof needs one explicit counterexample.
- **Trap:** Testing with real numbers, or with z₁ = z₂ = 1. Then both sides are 0 and nothing is shown.

#### HW1 · 1.2 (P5): the commutative law for multiplication

**Problem.** Prove property (P5), the commutative law for multiplication: z₁z₂ = z₂z₁.

**The idea:** Follow the book’s proof of (P1): write the ordered pairs, use the definition, use the commutative laws for real numbers, use the definition backwards.

**Step 1: Name the numbers.** Let z₁ = (x₁, y₁) and z₂ = (x₂, y₂) be arbitrary complex numbers.

**Step 2: Use the definition of multiplication.** z₁z₂ = (x₁, y₁)(x₂, y₂) = (x₁x₂ − y₁y₂, x₁y₂ + x₂y₁), by Definition 1.2.4, Equation (1.2.2).

**Step 3: Use the commutative laws for real numbers.** x₁x₂ = x₂x₁, y₁y₂ = y₂y₁ and x₁y₂ + x₂y₁ = x₂y₁ + x₁y₂. So z₁z₂ = (x₂x₁ − y₂y₁, x₂y₁ + x₁y₂).

**Step 4: Read the definition backwards.** By Definition 1.2.4 again, (x₂x₁ − y₂y₁, x₂y₁ + x₁y₂) = (x₂, y₂)(x₁, y₁) = z₂z₁.

**Step 5: Conclude.** z₁z₂ = z₂z₁ for all complex numbers z₁ and z₂.

**Answer:** z₁z₂ = (x₁x₂ − y₁y₂, x₁y₂ + x₂y₁) = (x₂x₁ − y₂y₁, x₂y₁ + x₁y₂) = z₂z₁

**Note:** (P5) is the fifth of the nine field properties (P1) to (P9) listed in Section 1.2.

- **Trap:** Citing "multiplication is commutative" for the complex numbers. That is the statement being proved; only the laws for real numbers may be cited.
- **Trap:** Leaving a line without a reason. Each equals sign is either "by definition of multiplication" or "by the commutative law for real numbers".

### Like HW1: practice from the same exercises

#### Like HW1 · 1.2 #4(b): the conjugate of a sum

**Problem.** Verify Identity (1.2.5): conj(z₁ + z₂) = z̄₁ + z̄₂.

**The idea:** Write both numbers in parts and compute each side.

**Steps in outline:** (1) Write both numbers in parts; (2) Compute the left side; (3) Compute the right side; (4) Compare. Full steps: the site's problem bank.

**Answer:** conj(z₁ + z₂) = (x₁ + x₂) − i(y₁ + y₂) = z̄₁ + z̄₂

#### Like HW1 · 1.2 #4, the quotient line: the conjugate of a quotient

**Problem.** Verify the unnumbered identity of Theorem 1.2.12: conj((z₁/z₂)) = z̄₁/(z̄₂) (if z₂ ≠ 0).

**The idea:** Do not divide in parts. Write z₁ = (z₁/z₂)·z₂ and use the product identity (1.2.6).

**Steps in outline:** (1) Write z₁ as a product; (2) Conjugate and use (1.2.6); (3) Divide by the conjugate of z₂. Full steps: the site's problem bank.

**Answer:** z̄₁ = conj((z₁/z₂)) · z̄₂ ⇒ conj((z₁/z₂)) = z̄₁/(z̄₂)

#### Like HW1 · 1.2 #4(d): Re z from z and its conjugate

**Problem.** Verify Identity (1.2.7): Re(z) = (z + z̄)/2.

**The idea:** Adding the mirror image cancels the imaginary part and doubles the real part.

**Steps in outline:** (1) Write z in parts; (2) Add; (3) Divide by 2. Full steps: the site's problem bank.

**Answer:** (z + z̄)/2 = 2x/2 = x = Re(z)

#### Like HW1 · 1.2 #4(f): Re and Im of iz

**Problem.** Verify Identity (1.2.9), Im(iz) = Re(z), and the unnumbered line above it, Re(iz) = −Im(z).

**The idea:** Multiplying by i is a quarter turn: (x, y) goes to (−y, x). Read the two parts.

**Steps in outline:** (1) Write z in parts; (2) Multiply by i; (3) Read the parts. Full steps: the site's problem bank.

**Answer:** iz = −y + ix: Re(iz) = −y = −Im(z), Im(iz) = x = Re(z)

#### Like HW1 · 1.2 #6(a): Re of a sum

**Problem.** Let z₁ = (x₁, y₁) and z₂ = (x₂, y₂) be arbitrary complex numbers. Prove or disprove the following. (a) Re(z₁ + z₂) = Re(z₁) + Re(z₂).

**The idea:** True. Addition works part by part, so the real parts add.

**Steps in outline:** (1) Add by the definition; (2) Read both sides; (3) Conclude. Full steps: the site's problem bank.

**Answer:** True: Re(z₁ + z₂) = x₁ + x₂ = Re(z₁) + Re(z₂)

#### Like HW1 · 1.2 #6(b): Re of a product (false)

**Problem.** Let z₁ = (x₁, y₁) and z₂ = (x₂, y₂) be arbitrary complex numbers. Prove or disprove the following. (b) Re(z₁z₂) = Re(z₁) Re(z₂).

**The idea:** False. Re(z₁z₂) = x₁x₂ − y₁y₂: the imaginary parts leak into the real part through i² = −1.

**Steps in outline:** (1) Compute the left side in general; (2) Give a counterexample; (3) Conclude. Full steps: the site's problem bank.

**Answer:** False: for z₁ = z₂ = i, Re(i · i) = −1 ≠ 0 = Re(i) Re(i)

#### Like HW1 · 1.2 (P6): the associative law for multiplication

**Problem.** Prove property (P6), the associative law for multiplication: z₁(z₂z₃) = (z₁z₂)z₃.

**The idea:** Compute both sides with the ordered-pair definition. Each side has the same eight real products.

**Steps in outline:** (1) Name the numbers; (2) Compute the left side; (3) Compute the right side; (4) Expand and compare; (5) Conclude. Full steps: the site's problem bank.

**Answer:** z₁(z₂z₃) = (x₁x₂x₃ − x₁y₂y₃ − y₁x₂y₃ − y₁y₂x₃, x₁x₂y₃ + x₁y₂x₃ + y₁x₂x₃ − y₁y₂y₃) = (z₁z₂)z₃

#### Like HW1 · 1.2 #3: z times its conjugate is real

**Problem.** Show that zz̄ is always a real number.

**The idea:** Multiply out (x + iy)(x − iy): the cross terms cancel.

**Steps in outline:** (1) Write z in parts; (2) Multiply; (3) Conclude. Full steps: the site's problem bank.

**Answer:** zz̄ = (x + iy)(x − iy) = x² + y²

#### Like HW1 · 1.2 #7: (1, 0) is the multiplicative identity

**Problem.** Prove that the complex number (1, 0) (which we identify with the real number 1) is the multiplicative identity for complex numbers.

**The idea:** Property (P7) asks for a number ζ with zζ = z for all z. Put (1, 0) into the definition of multiplication.

**Steps in outline:** (1) Name the number; (2) Use the definition of multiplication; (3) Conclude. Full steps: the site's problem bank.

**Answer:** (x, y)(1, 0) = (x · 1 − y · 0, x · 0 + 1 · y) = (x, y)

### HW2: Sections 1.3 to 1.5

#### HW2 · 1.3 #1(a): the modulus of a product

**Problem.** Evaluate the following quantities. Put your answer in the form a + ib and show your work. (a) |(1 + i)(2 + i)|.

**The idea:** The modulus of a product is the product of the moduli. No need to multiply out first.

**Step 1: Split the modulus.** By Identity (1.3.6), |(1 + i)(2 + i)| = |1 + i| |2 + i|.

**Step 2: Take each modulus.** |1 + i| = √(1² + 1²) = √2 and |2 + i| = √(2² + 1²) = √5.

**Step 3: Multiply.** √2 · √5 = √10 ≈ 3.162.

**Step 4: Check the other way.** (1 + i)(2 + i) = 2 + i + 2i + i² = 1 + 3i, and |1 + 3i| = √(1 + 9) = √10.

**Answer:** |(1 + i)(2 + i)| = √2 · √5 = √10 ≈ 3.162

**Note:** A modulus is a real number, so in the form a + ib the answer is √10 + 0i.

- **Trap:** Squaring i inside the root: |1 + i| = √(1² + i²) = 0. The modulus squares the real numbers x and y: √(1² + 1²).
- **Trap:** Adding the moduli. |z₁z₂| = |z₁| |z₂|; the sum |z₁| + |z₂| belongs to the triangle inequality.

#### HW2 · 1.3 #2(c): adding and subtracting vectors

**Problem.** Plot z₁ and z₂ as vectors, then find and plot z₁ + z₂ and z₁ − z₂ when (c) z₁ = 1 + i√3 and z₂ = −1 + i√3.

**The idea:** Add and subtract part by part. The sum is the diagonal of the parallelogram; the difference is the arrow from z₂ to z₁.

**Step 1: Plot the two vectors.** z₁ = (1, √3) ≈ (1, 1.73) is in quadrant I and z₂ = (−1, √3) ≈ (−1, 1.73) is in quadrant II. Both have length √(1 + 3) = 2; they are mirror images across the imaginary axis, at the angles π/3 and 2π/3.

**Step 2: Add part by part.** z₁ + z₂ = (1 − 1) + i(√3 + √3) = 2√3 i ≈ 3.46i. Plot it straight up the imaginary axis: it is the diagonal of the parallelogram (here a rhombus) with sides z₁ and z₂.

**Step 3: Subtract part by part.** z₁ − z₂ = (1 − (−1)) + i(√3 − √3) = 2. Plot it along the positive real axis: it is the arrow from the tip of z₂ to the tip of z₁, moved so that it starts at the origin.

**Step 4: Check the picture.** The arrow from z₂ = (−1, √3) to z₁ = (1, √3) is horizontal, points right and has length 2. That agrees with z₁ − z₂ = 2.

**Answer:** z₁ + z₂ = 2√3 i, z₁ − z₂ = 2

- **Trap:** Drawing z₁ − z₂ from z₁ to z₂. It points from z₂ to z₁ (add it to z₂ and you must land on z₁).
- **Trap:** i√3 + i√3 = 2√3 i, not i√6.

#### HW2 · 1.3 #3(b): inside, on or outside a circle

**Problem.** Which of the following points lie inside the circle |z − i| = 2? Explain. (b) √2 + i(√2 + 1).

**The idea:** |z − i| is the distance from z to the centre i. Inside means that distance is less than 2. Here it is exactly 2.

**Step 1: Read the circle.** |z − i| = 2 is the circle with centre i and radius 2. A point is inside when |z − i| < 2.

**Step 2: Subtract the centre.** z − i = √2 + i(√2 + 1) − i = √2 + i√2.

**Step 3: Take the modulus.** |z − i| = √((√2)² + (√2)²) = √4 = 2.

**Step 4: Compare with the radius.** The distance equals the radius, so the point lies on the circle. It is not inside (and not outside).

**Answer:** |z − i| = |√2 + i√2| = 2: on the circle, so not inside

- **Trap:** Only two cases. There are three: < 2 inside, = 2 on the circle, > 2 outside.
- **Trap:** Using the centre −i. The form is |z − a| with a = i.

#### HW2 · 1.3 #4(a): a leg is no longer than the hypotenuse

**Problem.** Prove the following Identities for z = x + iy: (a) Identity (1.3.2): |x| = |Re(z)| ≤ |z| and |y| = |Im(z)| ≤ |z|.

**The idea:** |x|, |y| and |z| are the two legs and the hypotenuse of a right triangle. Compare the squares, then take square roots.

**Step 1: Write the definitions.** For z = x + iy: Re(z) = x, so |x| = |Re(z)|, and |z| = √(x² + y²).

**Step 2: Compare the squares.** y² ≥ 0, so x² ≤ x² + y².

**Step 3: Take square roots.** The square root is increasing on [0, ∞), so √(x²) ≤ √(x² + y²). Since √(x²) = |x|, this says |x| ≤ |z|.

**Step 4: Repeat for y.** Im(z) = y, so |y| = |Im(z)|. And x² ≥ 0 gives y² ≤ x² + y², so |y| = √(y²) ≤ √(x² + y²) = |z|.

**Answer:** |x| = √(x²) ≤ √(x² + y²) = |z|, |y| = √(y²) ≤ √(x² + y²) = |z|

**Note:** Equality |x| = |z| holds exactly when y = 0. This inequality comes back in Test 2 as "leg ≤ hypotenuse" in the limit proofs.

- **Trap:** Writing √(x²) = x. It is |x|; x may be negative.
- **Trap:** Calling this the triangle inequality. The triangle inequality is |z₁ + z₂| ≤ |z₁| + |z₂|.
- **Trap:** Taking square roots without saying that the square root is increasing (that is why the inequality keeps its direction).

#### HW2 · 1.3 #6(a): a circle from a modulus equation

**Problem.** Sketch the sets of points determined by the following relations. (a) |z + 1 − 2i| = 2.

**The idea:** Write it as |z − a| = r. It is the circle of points at distance r from a.

**Step 1: Write it as a distance.** |z + 1 − 2i| = |z − (−1 + 2i)| is the distance from z to the point −1 + 2i.

**Step 2: Name the set.** The points at distance 2 from −1 + 2i form the circle with centre −1 + 2i and radius 2.

**Step 3: Cartesian equation.** With z = x + iy: (x + 1)² + (y − 2)² = 4.

**Step 4: Sketch.** Centre (−1, 2). The circle passes through (1, 2), (−3, 2), (−1, 4) and (−1, 0); it touches the real axis at −1. Draw only the curve; the inside is not part of the set.

**Answer:** the circle with centre −1 + 2i and radius 2: (x + 1)² + (y − 2)² = 4

- **Trap:** Centre 1 − 2i. Read the signs from |z − a|: here a = −1 + 2i.
- **Trap:** Shading the disk. With = the set is the curve only; ≤ would add the inside.

#### HW2 · 1.3 #6(b): a vertical line from Re

**Problem.** Sketch the sets of points determined by the following relations. (b) Re(z + 1) = 0.

**The idea:** Write z = x + iy and read the real part. One equation in x alone is a vertical line.

**Step 1: Write z in parts.** z + 1 = (x + 1) + iy, so Re(z + 1) = x + 1.

**Step 2: Solve.** x + 1 = 0 gives x = −1. There is no condition on y.

**Step 3: Sketch.** The vertical line x = −1: all points −1 + iy with y real. It passes through −1 on the real axis and is parallel to the imaginary axis.

**Answer:** the vertical line x = −1: {−1 + iy: y real}

- **Trap:** Answering with the single point z = −1. Nothing restricts y, so the set is a whole line.
- **Trap:** Drawing the horizontal line y = −1. Re fixes x, so the line is vertical.

#### HW2 · 1.4 #1(b): Arg in quadrant II

**Problem.** Find Arg z for the following values of z: (b) −√3 + i.

**The idea:** Find the quadrant first, then the reference angle. Quadrant II: θ = π − reference angle.

**Step 1: Find the quadrant.** x = −√3 < 0 and y = 1 > 0: quadrant II.

**Step 2: Find the reference angle.** tan θ_ref = |y|/|x| = 1/√3, so θ_ref = π/6.

**Step 3: Place the angle.** In quadrant II, θ = π − π/6 = 5π/6.

**Step 4: State Arg.** 5π/6 lies in (−π, π], so Arg(−√3 + i) = 5π/6. (Also |z| = 2, so z = 2e^(i5π/6).)

**Answer:** Arg(−√3 + i) = 5π/6

- **Trap:** Typing arctan y/x = arctan(−1/√3) = −π/6. That angle is in quadrant IV and belongs to the opposite point √3 − i.
- **Trap:** Giving the set arg z when the capital Arg asks for one number in (−π, π].

#### HW2 · 1.4 #1(d): Arg of a power

**Problem.** Find Arg z for the following values of z: (d) (1 − i)³.

**The idea:** A power multiplies the angle. Triple Arg(1 − i), then make sure the result is still in (−π, π].

**Step 1: Find Arg of the base.** 1 − i is in quadrant IV with reference angle π/4, so Arg(1 − i) = −π/4 and 1 − i = √2 e^(−iπ/4).

**Step 2: Cube.** (1 − i)³ = (√2)³ e^(−i3π/4), so −3π/4 is one argument of (1 − i)³.

**Step 3: Bring it to the principal range.** −3π/4 already lies in (−π, π], so Arg((1 − i)³) = −3π/4.

**Step 4: Check in Cartesian form.** (1 − i)² = −2i and (1 − i)³ = −2i(1 − i) = −2 − 2i: quadrant III, reference angle π/4, so Arg = −π + π/4 = −3π/4.

**Answer:** (1 − i)³ = −2 − 2i, Arg((1 − i)³) = −3π/4

- **Trap:** Believing Arg(zⁿ) = n Arg z always. It worked here only because −3π/4 is still in (−π, π]. In part (c) the doubled angle is −4π/3 and you must add 2π.
- **Trap:** Answering 5π/4. It is an argument of −2 − 2i but not the principal one.

#### HW2 · 1.4 #4: arg z₁ + arg z₂ is inside arg(z₁z₂)

**Problem.** Show that arg z₁ + arg z₂ ⊆ arg z₁z₂, thus completing the proof of Theorem 1.4.14.

**The idea:** To show a set is inside another, take an arbitrary element of the first and show it is in the second. Multiply the two exponential forms.

**Step 1: Take an arbitrary element.** Let θ ∈ arg z₁ + arg z₂. By the definition of the sum of two sets, θ = φ₁ + φ₂ for some φ₁ ∈ arg z₁ and some φ₂ ∈ arg z₂.

**Step 2: Write the exponential forms.** By (1.4.11), φ₁ ∈ arg z₁ means z₁ = r₁e^(iφ₁) with r₁ = |z₁|, and φ₂ ∈ arg z₂ means z₂ = r₂e^(iφ₂) with r₂ = |z₂|.

**Step 3: Multiply.** z₁z₂ = r₁e^(iφ₁) r₂e^(iφ₂) = r₁r₂ e^(i(φ₁ + φ₂)) = r₁r₂ e^(iθ), and r₁r₂ = |z₁z₂| > 0.

**Step 4: Read off the membership.** By (1.4.11) again, z₁z₂ = |z₁z₂| e^(iθ) says θ ∈ arg(z₁z₂).

**Step 5: Conclude.** θ was an arbitrary element of arg z₁ + arg z₂, so arg z₁ + arg z₂ ⊆ arg(z₁z₂).

**Answer:** θ = φ₁ + φ₂ ⇒ z₁z₂ = r₁r₂ e^(i(φ₁ + φ₂)) = |z₁z₂| e^(iθ) ⇒ θ ∈ arg(z₁z₂)

**Note:** Theorem 1.4.14 (HTML numbering): if z₁ ≠ 0 and z₂ ≠ 0, then arg(z₁z₂) = arg z₁ + arg z₂ as sets. The book proves arg(z₁z₂) ⊆ arg z₁ + arg z₂; this exercise is the other inclusion.

- **Trap:** Taking the theorem's own θ₁ and θ₂ as the element. An arbitrary element of the sum is φ₁ + φ₂ with any φ₁ ∈ arg z₁ and any φ₂ ∈ arg z₂, so use new letters.
- **Trap:** Writing = between an angle and a set. θ ∈ arg z; the angle belongs to the set.
- **Trap:** Carrying the result over to Arg. For principal values it can fail (Exercise 7 of this section).

#### HW2 · 1.4 #5(b): exponential form to a + ib

**Problem.** Express the following in a + ib form: (b) 4e^(−iπ/2).

**The idea:** Euler’s formula: re^(iθ) = r(cos θ + i sin θ). The angle −π/2 points straight down.

**Step 1: Use Euler’s formula.** 4e^(−iπ/2) = 4(cos(−π/2) + i sin(−π/2)).

**Step 2: Evaluate.** cos(−π/2) = 0 and sin(−π/2) = −1.

**Step 3: Write a + ib.** 4(0 − i) = −4i, that is, 0 − 4i.

**Answer:** 4e^(−iπ/2) = 4(0 − i) = −4i

- **Trap:** A sign slip: sin(−π/2) = −1, so the point is on the negative imaginary axis, not at 4i.
- **Trap:** Treating e^(−iπ/2) as a real exponential and reaching for a calculator. Its modulus is 1; it is the point at angle −π/2 on the unit circle.

#### HW2 · 1.5 #1(a): a product of powers in polar form

**Problem.** Calculate the following: (a) (1 − i√3)³(√3 + i)².

**The idea:** Go to polar form. A power raises the modulus to the power and multiplies the angle; a product multiplies moduli and adds angles.

**Step 1: Write both bases in polar form.** 1 − i√3: r = √(1 + 3) = 2, quadrant IV, reference angle π/3, so 1 − i√3 = 2e^(−iπ/3). And √3 + i: r = 2, quadrant I, angle π/6, so √3 + i = 2e^(iπ/6).

**Step 2: Take the powers.** (2e^(−iπ/3))³ = 8e^(−iπ) = −8 and (2e^(iπ/6))² = 4e^(iπ/3).

**Step 3: Multiply.** 8e^(−iπ) · 4e^(iπ/3) = 32e^(−i2π/3).

**Step 4: Convert to a + ib.** 32(cos 2π/3 − i sin 2π/3) = 32(−1/2 − i√3/2) = −16 − 16√3 i.

**Answer:** (1 − i√3)³(√3 + i)² = 32e^(−i2π/3) = −16 − 16√3 i

**Note:** Check: (√3 + i)² = 2 + 2√3 i, and −8(2 + 2√3 i) = −16 − 16√3 i.

- **Trap:** The angle of 1 − i√3 is −π/3 (quadrant IV), not π/3 or 2π/3.
- **Trap:** Multiplying the modulus by the exponent. 2³ = 8 and 2² = 4; it is the angle that gets multiplied.

#### HW2 · 1.5 #9: solving a fractional-power equation

**Problem.** Find the three solutions to z^(3/2) = 4√2 + i4√2.

**The idea:** Square both sides to clear the fraction: z³ = (right side)². Then take the three cube roots.

**Step 1: Write the right side in polar form.** w = 4√2 + i4√2: r = √(32 + 32) = 8, quadrant I, angle π/4. So w = 8e^(iπ/4).

**Step 2: Clear the fraction.** Raise both sides of z^(3/2) = w to the power 2: z³ = w² = 64e^(iπ/2) = 64i.

**Step 3: Take the cube roots.** Write z = ρe^(iφ). Then ρ³ = 64 and 3φ = π/2 + 2πk, so ρ = 4 and φ = π/6 + 2πk/3 for k = 0, 1, 2: the angles π/6, 5π/6, 3π/2.

**Step 4: Convert to a + ib.** 4e^(iπ/6) = 2√3 + 2i, 4e^(i5π/6) = −2√3 + 2i, 4e^(i3π/2) = −4i.

**Step 5: Check.** Each has modulus 4, so its cube has modulus 64. The cubed angles are π/2, 5π/2 = π/2 + 2π and 9π/2 = π/2 + 4π: each cube is 64i = w².

**Answer:** z = 4e^(i(π/6 + 2πk/3)), k = 0, 1, 2: 2√3 + 2i, −2√3 + 2i, −4i

**Note:** z^(3/2) has two values, (z^(1/2))³ for the two square roots of z, and they differ by a sign. "Solution" means that one of the two values is w, and that is the same as z³ = w². With the principal square root only 2√3 + 2i gives w; the other two give −w.

- **Trap:** Finding one solution only, from (8e^(iπ/4))^(2/3) = 4e^(iπ/6). Add 2πk to the angle before dividing by 3.
- **Trap:** Spacing the solutions by π or by π/3. Three cube roots are 2π/3 apart.
- **Trap:** Using k = 3 as a fourth solution. It gives the angle π/6 + 2π, the same point as k = 0.

### Like HW2: practice from the same exercises

#### Like HW2 · 1.3 #1(c): the modulus of a high power

**Problem.** Evaluate the following quantities. Put your answer in the form a + ib and show your work. (c) |(1 + i)⁵⁰|.

**The idea:** Never expand a 50th power. The modulus of a power is the power of the modulus.

**Steps in outline:** (1) Move the power outside; (2) Take the modulus; (3) Simplify. Full steps: the site's problem bank.

**Answer:** |(1 + i)⁵⁰| = (√2)⁵⁰ = 2²⁵

#### Like HW2 · 1.3 #2(a): adding and subtracting vectors

**Problem.** Plot z₁ and z₂ as vectors, then find and plot z₁ + z₂ and z₁ − z₂ when (a) z₁ = 2 + 3i and z₂ = 4 + i.

**The idea:** Add and subtract part by part; the sum is the diagonal of the parallelogram, the difference points from z₂ to z₁.

**Steps in outline:** (1) Plot the two vectors; (2) Add part by part; (3) Subtract part by part. Full steps: the site's problem bank.

**Answer:** z₁ + z₂ = 6 + 4i, z₁ − z₂ = −2 + 2i

#### Like HW2 · 1.3 #3(d): inside, on or outside a circle

**Problem.** Which of the following points lie inside the circle |z − i| = 2? Explain. (d) (−1)/2 + i√3.

**The idea:** Compute the distance to the centre i and compare with the radius 2.

**Steps in outline:** (1) Subtract the centre; (2) Take the modulus; (3) Compare with the radius. Full steps: the site's problem bank.

**Answer:** |z − i| = √(17/4 − 2√3) ≈ 0.886 < 2: inside

#### Like HW2 · 1.3 #4(c): the modulus of a quotient

**Problem.** Prove the following Identities for z = x + iy: (c) Identity (1.3.7): |z₁/z₂| = |z₁|/|z₂|, provided z₂ ≠ 0.

**The idea:** Write z₁ = (z₁/z₂)·z₂ and use the product identity (1.3.6).

**Steps in outline:** (1) Write z₁ as a product; (2) Take the modulus and use (1.3.6); (3) Divide by |z₂|. Full steps: the site's problem bank.

**Answer:** |z₁| = |z₁/z₂| |z₂| ⇒ |z₁/z₂| = |z₁|/|z₂|

#### Like HW2 · 1.3 #6(c): a closed disk

**Problem.** Sketch the sets of points determined by the following relations. (c) |z + 2i| ≤ 1.

**The idea:** |z − a| ≤ r is the circle of radius r about a together with everything inside it.

**Steps in outline:** (1) Write it as a distance; (2) Name the set; (3) Sketch. Full steps: the site's problem bank.

**Answer:** the closed disk with centre −2i and radius 1: x² + (y + 2)² ≤ 1

#### Like HW2 · 1.3 #6(d): a half-plane from Im

**Problem.** Sketch the sets of points determined by the following relations. (d) Im(z − 2i) > 6.

**The idea:** Write z = x + iy and read the imaginary part. One inequality in y alone is a half-plane.

**Steps in outline:** (1) Write z in parts; (2) Solve; (3) Sketch. Full steps: the site's problem bank.

**Answer:** y > 8: the open half−plane above the line y = 8

#### Like HW2 · 1.4 #1(c): Arg of a square: back to the home step

**Problem.** Find Arg z for the following values of z: (c) (−1 − i√3)².

**The idea:** Double Arg of the base. The result leaves (−π, π], so add 2π to come back.

**Steps in outline:** (1) Find Arg of the base; (2) Square; (3) Bring it to the principal range; (4) Check in Cartesian form. Full steps: the site's problem bank.

**Answer:** (−1 − i√3)² = −2 + 2√3 i, Arg = 2π/3

#### Like HW2 · 1.4 #1(f): Arg of a quotient

**Problem.** Find Arg z for the following values of z: (f) 2/(i − 1).

**The idea:** Put the quotient in the form a + ib first, then read the quadrant.

**Steps in outline:** (1) Divide; (2) Find the quadrant; (3) State Arg. Full steps: the site's problem bank.

**Answer:** 2/(i − 1) = −1 − i, Arg = −3π/4

#### Like HW2 · 1.4 #5(d): exponential form with a negative front factor

**Problem.** Express the following in a + ib form: (d) −2e^(i5π/6).

**The idea:** Use Euler’s formula, then multiply by −2.

**Steps in outline:** (1) Use Euler’s formula; (2) Multiply by −2. Full steps: the site's problem bank.

**Answer:** −2e^(i5π/6) = √3 − i

#### Like HW2 · 1.4 #7: Arg of a product is not always the sum

**Problem.** Let z₁ = −1 + i√3 and z₂ = −√3 + i. Show that the equation Arg(z₁z₂) = Arg z₁ + Arg z₂ does not hold for the specific choice of z₁ and z₂. Why not?

**The idea:** Compute the three principal arguments. The sum of two of them leaves (−π, π], and Arg has to come back down one full turn.

**Steps in outline:** (1) Find the two principal arguments; (2) Multiply; (3) Find Arg of the product; (4) Compare and explain. Full steps: the site's problem bank.

**Answer:** Arg(z₁z₂) = Arg(−4i) = −π/2, Arg z₁ + Arg z₂ = 2π/3 + 5π/6 = 3π/2

#### Like HW2 · 1.5 #1(b): a quotient of powers in polar form

**Problem.** Calculate the following: (b) (1 + i)³/(1 − i)⁵.

**The idea:** Polar form: a quotient divides the moduli and subtracts the angles.

**Steps in outline:** (1) Write both bases in polar form; (2) Take the powers; (3) Divide. Full steps: the site's problem bank.

**Answer:** (1 + i)³/(1 − i)⁵ = (1/2) e^(i2π) = 1/2

#### Like HW2 · 1.5 #5(c): the four fourth roots of −64

**Problem.** Find all the roots in both polar and Cartesian form for each expression: (c) (−64)^(1/4).

**The idea:** Write −64 in polar form with every angle, π + 2πk. Take the fourth root of the modulus and divide the angles by 4.

**Steps in outline:** (1) Write −64 in polar form; (2) Take the fourth roots; (3) Convert to a + ib; (4) Check one. Full steps: the site's problem bank.

**Answer:** 2√2 e^(i(π/4 + πk/2)), k = 0, 1, 2, 3: 2 + 2i, −2 + 2i, −2 − 2i, 2 − 2i

### HW3: Section 1.6

#### HW3 · 1.6 #1(a): a segment from the origin

**Problem.** In each of the following cases, find a parameterization of the line that (a) joins the origin to the point 1 + i.

**The idea:** Start point plus t times (end − start), for 0 ≤ t ≤ 1.

**Step 1: Write the segment formula.** By Equation (1.6.2), the segment from z₀ to z₁ is z(t) = z₀ + (z₁ − z₀)t for 0 ≤ t ≤ 1.

**Step 2: Plug in.** z₀ = 0 and z₁ = 1 + i: z(t) = 0 + (1 + i)t = t + it.

**Step 3: Check the ends.** z(0) = 0 and z(1) = 1 + i.

**Answer:** z(t) = (1 + i)t = t + it, 0 ≤ t ≤ 1

**Note:** A parameterization is not unique, but every correct one starts at 0 and ends at 1 + i.

- **Trap:** Leaving out the interval 0 ≤ t ≤ 1. Without it the formula describes the whole line y = x.
- **Trap:** Running the wrong way. z(t) = (1 + i)(1 − t) joins 1 + i to the origin; that is −C.

#### HW3 · 1.6 #1(b): a vertical segment

**Problem.** In each of the following cases, find a parameterization of the line that (b) joins the point 1 to the point 1 + i.

**The idea:** Start point plus t times (end − start). Here end − start = i, so only the imaginary part moves.

**Step 1: Write the segment formula.** z(t) = z₀ + (z₁ − z₀)t for 0 ≤ t ≤ 1, by Equation (1.6.2).

**Step 2: Plug in.** z₀ = 1 and z₁ = 1 + i, so z₁ − z₀ = i and z(t) = 1 + it.

**Step 3: Check the ends.** z(0) = 1 and z(1) = 1 + i. The real part stays 1: a vertical segment.

**Answer:** z(t) = 1 + it, 0 ≤ t ≤ 1

- **Trap:** Using the end point as the direction: z(t) = 1 + (1 + i)t ends at 2 + i. The direction is z₁ − z₀ = i.
- **Trap:** Writing z(t) = t + i. That is the horizontal segment from i to 1 + i, part (c).

#### HW3 · 1.6 #2(a): a parabola arc from its parameterization

**Problem.** Sketch the curve z(t) = t² + 2t + i(t + 1) given the following bounds for t: (a) −1 ≤ t ≤ 0.

**The idea:** Read x(t) and y(t), eliminate t to see the curve, then use the bounds for t to find which piece and which direction.

**Step 1: Read the parts.** x = t² + 2t and y = t + 1.

**Step 2: Eliminate t.** Complete the square: x = (t + 1)² − 1 = y² − 1. The curve lies on the parabola x = y² − 1, which opens to the right and has its vertex at (−1, 0).

**Step 3: Find the ends.** z(−1) = 1 − 2 + i · 0 = −1 and z(0) = 0 + i = i. As t goes from −1 to 0, y goes from 0 to 1.

**Step 4: Sketch.** Draw the arc of x = y² − 1 from the vertex −1 up to i, with an arrow toward i. A point in between: z(−1/2) = −3/4 + (1/2) i.

**Answer:** x = y² − 1, 0 ≤ y ≤ 1: the arc from z(−1) = −1 to z(0) = i

- **Trap:** Drawing the whole parabola. The bounds on t keep only 0 ≤ y ≤ 1.
- **Trap:** Drawing a parabola that opens upward. Here x is the square: x = y² − 1 opens to the right.
- **Trap:** No arrow. A parameterized curve has a direction: from −1 to i.

#### HW3 · 1.6 #5(b): the left semicircle from −i to i

**Problem.** Find a parameterization of the curve that is a portion of the circle |z| = 1 that joins the point −i to i if (b) the curve is the left semicircle.

**The idea:** The right semicircle is cos t + i sin t for −π/2 ≤ t ≤ π/2. Mirror it across the imaginary axis: change the sign of the real part.

**Step 1: Start from the right semicircle.** Part (a): z(t) = cos t + i sin t for −π/2 ≤ t ≤ π/2 goes from −i through 1 to i.

**Step 2: Mirror across the imaginary axis.** Change the sign of the real part: z(t) = −cos t + i sin t for −π/2 ≤ t ≤ π/2.

**Step 3: Check the ends and the middle.** z(−π/2) = 0 − i = −i, z(0) = −1 and z(π/2) = 0 + i = i. The curve passes through −1, so it is the left semicircle.

**Step 4: Check it stays on the circle.** |z(t)|² = cos² t + sin² t = 1.

**Answer:** z(t) = −cos t + i sin t, −π/2 ≤ t ≤ π/2

**Note:** The same curve: z(t) = e^(−it) for π/2 ≤ t ≤ 3π/2. Going from −i to i through −1 is clockwise.

- **Trap:** Writing z(t) = e^(it) for −π/2 ≤ t ≤ π/2. That passes through 1: the right semicircle.
- **Trap:** Writing z(t) = e^(it) for t "from 3π/2 down to π/2". The parameter must increase from a to b; to reverse the direction, replace t by −t.

#### HW3 · 1.6 #9(a): sketching seven sets

**Problem.** Consider the following sets: (i) {z: Re(z) > 1}; (ii) {z: −1 < Im(z) ≤ 2}; (iii) {z: |z − 2 − i| ≤ 2}; (iv) {z: |z + 3i| > 1}; (v) {re^(iθ): 0 < r < 1 and −π/2 < θ < π/2}; (vi) {re^(iθ): r > 1 and π/4 < θ < π/3}; (vii) {z: |z| < 1 or |z − 4| < 1}. (a) Sketch each set.

**The idea:** Read each condition as a line, a circle or a ray. Strict inequalities leave the edge out (dashed); ≤ puts it in (solid).

**Step 1: (i) A half-plane.** Re(z) > 1 is x > 1: everything to the right of the vertical line x = 1. The line is dashed.

**Step 2: (ii) A strip.** −1 < Im(z) ≤ 2 is −1 < y ≤ 2: the horizontal strip between y = −1 (dashed, left out) and y = 2 (solid, included).

**Step 3: (iii) A closed disk.** |z − (2 + i)| ≤ 2: the disk with centre 2 + i and radius 2, circle included (solid). It touches the imaginary axis at i.

**Step 4: (iv) The outside of a disk.** |z − (−3i)| > 1: everything outside the circle with centre −3i and radius 1. The circle is dashed.

**Step 5: (v) An open half-disk.** 0 < r < 1 and −π/2 < θ < π/2: the right half of the unit disk, that is, |z| < 1 and Re(z) > 0. The semicircle and the segment from −i to i are dashed.

**Step 6: (vi) A wedge outside the unit circle.** r > 1 and π/4 < θ < π/3: the part of the wedge between the rays at the angles π/4 and π/3 (45 and 60 degrees) that lies outside the unit circle. It runs off to infinity; the two rays and the arc are dashed.

**Step 7: (vii) Two disks.** |z| < 1 or |z − 4| < 1: two open disks of radius 1, centred at 0 and at 4. They do not touch: there is a gap from 1 to 3 on the real axis. Both circles are dashed.

**Answer:** (i) half−plane x > 1; (ii) strip −1 < y ≤ 2; (iii) closed disk, centre 2 + i, radius 2; (iv) outside of the disk, centre −3i, radius 1

**Note:** And: (v) the open right half of the unit disk; (vi) the wedge between the rays at π/4 and π/3, outside the unit circle; (vii) two separate open disks of radius 1, centred at 0 and 4.

- **Trap:** Drawing every edge solid. Which edges belong to the set decides open, closed and region in part (b).
- **Trap:** In (iv), centre 3i. z + 3i = z − (−3i): the centre is −3i.
- **Trap:** In (v), including the origin or the segment on the imaginary axis. r > 0 and the strict angle bounds leave them out.

#### HW3 · 1.6 #9(b): open, connected, domain, region, closed region, bounded

**Problem.** Consider the following sets: (i) {z: Re(z) > 1}; (ii) {z: −1 < Im(z) ≤ 2}; (iii) {z: |z − 2 − i| ≤ 2}; (iv) {z: |z + 3i| > 1}; (v) {re^(iθ): 0 < r < 1 and −π/2 < θ < π/2}; (vi) {re^(iθ): r > 1 and π/4 < θ < π/3}; (vii) {z: |z| < 1 or |z − 4| < 1}. (b) State, with reasons, which of the following terms apply to the above sets: open; connected; domain; region; closed region; bounded.

**The idea:** Go term by term with the definitions. Strict inequalities give open sets; "or" between far-apart pieces breaks connectedness; a domain is open and connected.

**Step 1: Open.** A set is open if every one of its points is an interior point, so it contains none of its boundary points. (i), (iv), (v), (vi), (vii) are given by strict inequalities only: open. (ii) contains the boundary line y = 2 and (iii) contains its circle: not open.

**Step 2: Connected.** A set is connected if any two of its points can be joined by a curve inside the set. In (i), (ii), (iii), (v) the straight segment between two points stays in the set. In (iv) and (vi) move one point straight away from the centre (−3i, respectively 0) until both are at the same distance, then follow the circular arc. So (i) to (vi) are connected. (vii) is not: on a curve from 0 to 4 the real part must pass through 2, and a point with x = 2 has |z| ≥ 2 and |z − 4| ≥ 2, so it is not in the set.

**Step 3: Domain.** A domain is an open connected set: (i), (iv), (v), (vi). (ii) and (iii) are not open; (vii) is not connected.

**Step 4: Region.** A region is a domain together with some, none or all of its boundary points. (i), (iv), (v), (vi) are domains with none added. (ii) is the domain −1 < y < 2 with part of its boundary (the line y = 2). (iii) is the open disk with all of its boundary. So (i) to (vi) are regions; (vii) is not.

**Step 5: Closed region.** A closed region is a domain together with all of its boundary: only (iii).

**Step 6: Bounded.** A set is bounded if it lies in some disk |z| ≤ R. (iii): |z| ≤ |2 + i| + 2 = √5 + 2. (v): |z| < 1. (vii): |z| < 5. So (iii), (v), (vii) are bounded; (i), (ii), (iv), (vi) contain points as far from 0 as you like.

**Answer:** open: i, iv, v, vi, vii; connected: i to vi; domain: i, iv, v, vi; region: i to vi; closed region: iii; bounded: iii, v, vii

**Note:** This agrees with the book's answer. Set by set: (i) open, connected, domain, region. (ii) connected, region. (iii) connected, region, closed region, bounded. (iv) open, connected, domain, region. (v) open, connected, domain, region, bounded. (vi) open, connected, domain, region. (vii) open, bounded.

- **Trap:** "Not open, so closed." (ii) is neither: it contains the line y = 2 but not the line y = −1.
- **Trap:** Calling (vii) a domain because it is open. The "or" gives two separate pieces; a domain must also be connected.
- **Trap:** Mixing up bounded and boundary. (i) has a boundary (the line x = 1) and is unbounded.
- **Trap:** In (vi), joining two points by a straight segment. Near the unit circle the segment can dip inside it; use a radial piece and an arc.

#### HW3 · 1.6 #10: the open unit disk is connected

**Problem.** Show that D₁(0) is connected.

**The idea:** Join two points of the disk by the straight segment, and use the triangle inequality to show the segment never leaves the disk.

**Step 1: Say what must be shown.** Connected means: any two points z₁, z₂ ∈ D₁(0) can be joined by a curve that lies entirely in D₁(0). So let |z₁| < 1 and |z₂| < 1.

**Step 2: Choose the curve.** Take the straight segment of Equation (1.6.2): z(t) = z₁ + (z₂ − z₁)t = (1 − t)z₁ + tz₂ for 0 ≤ t ≤ 1. It is continuous, z(0) = z₁ and z(1) = z₂.

**Step 3: Bound the modulus.** For 0 ≤ t ≤ 1 both 1 − t and t are ≥ 0. By the triangle inequality, |z(t)| ≤ (1 − t)|z₁| + t|z₂|. With M = max(|z₁|, |z₂|) < 1: (1 − t)|z₁| + t|z₂| ≤ (1 − t)M + tM = M < 1.

**Step 4: Conclude.** |z(t)| < 1 for every t in [0, 1], so the whole segment lies in D₁(0). Any two points of D₁(0) are joined by a curve in D₁(0): the set is connected.

**Answer:** |(1 − t)z₁ + tz₂| ≤ (1 − t)|z₁| + t|z₂| ≤ max(|z₁|, |z₂|) < 1 for 0 ≤ t ≤ 1

**Note:** This is the book's hint: show that the straight-line segment joining z₁ and z₂ lies entirely in D₁(0). Together with "open" (Example 1.6.9) it makes D₁(0) a domain.

- **Trap:** "It is clearly one piece." The picture is not a proof; use the definition with a curve.
- **Trap:** Pulling 1 − t and t out of the modulus without saying they are ≥ 0: |(1 − t)z₁| = (1 − t)|z₁| needs 0 ≤ t ≤ 1.
- **Trap:** Ending with ≤ 1. The disk is open, so the bound must be strict: < 1.

### Like HW3: practice from the same exercises

#### Like HW3 · 1.6 #1(d): a slanted segment

**Problem.** In each of the following cases, find a parameterization of the line that (d) joins the point 2 to the point 1 + i.

**The idea:** Start point plus t times (end − start), for 0 ≤ t ≤ 1.

**Steps in outline:** (1) Write the segment formula; (2) Plug in; (3) Check the ends. Full steps: the site's problem bank.

**Answer:** z(t) = 2 + (−1 + i)t = (2 − t) + it, 0 ≤ t ≤ 1

#### Like HW3 · 1.6 #2(b): another arc of the same parabola

**Problem.** Sketch the curve z(t) = t² + 2t + i(t + 1) given the following bounds for t: (b) 1 ≤ t ≤ 2.

**The idea:** Same parabola x = y² − 1 as in part (a); the new bounds pick a different arc.

**Steps in outline:** (1) Eliminate t; (2) Find the ends; (3) Sketch. Full steps: the site's problem bank.

**Answer:** x = y² − 1, 2 ≤ y ≤ 3: the arc from z(1) = 3 + 2i to z(2) = 8 + 3i

#### Like HW3 · 1.6 #3(b): an arc of y = x²

**Problem.** Find a parameterization of the curve that is a portion of the parabola y = x² that (b) joins the point −1 + i to the origin.

**The idea:** On y = x² use x itself as the parameter: z(t) = t + it². Choose the t-interval from the x-coordinates of the ends.

**Steps in outline:** (1) Parameterize the parabola; (2) Choose the interval; (3) Check the ends. Full steps: the site's problem bank.

**Answer:** z(t) = t + it², −1 ≤ t ≤ 0

#### Like HW3 · 1.6 #7(b): clockwise from 1 to i

**Problem.** Find a parameterization of the curve that is a portion of the circle C₁(0) that joins the point 1 to i if (b) the parameterization is clockwise.

**The idea:** e^(−it) runs clockwise from 1. Clockwise from 1 to i is the long way round: three quarters of the circle.

**Steps in outline:** (1) Run clockwise; (2) Find where to stop; (3) State the parameterization. Full steps: the site's problem bank.

**Answer:** z(t) = e^(−it) = cos t − i sin t, 0 ≤ t ≤ 3π/2

#### Like HW3 · 1.6 #4: the right half-plane is open

**Problem.** This exercise completes Example 1.6.12: Suppose that Re(z₀) > 0. Show that Re(z) > 0 for all z ∈ D_ε(z₀), where ε = Re(z₀).

**The idea:** A point of the disk is closer to z₀ than ε, and a real part cannot change by more than the distance moved (leg ≤ hypotenuse).

**Steps in outline:** (1) Write the hypothesis; (2) Use leg ≤ hypotenuse; (3) Split the real part; (4) Conclude. Full steps: the site's problem bank.

**Answer:** Re(z₀) − Re(z) = Re(z₀ − z) ≤ |z₀ − z| < Re(z₀) ⇒ Re(z) > 0

#### Like HW3 · 1.6 #6: the open disk is a domain, the closed disk is not

**Problem.** Show that D₁(0) is a domain and that D̄₁(0) = {z: |z| ≤ 1} is not a domain.

**The idea:** A domain is an open connected set. The open disk is both. The closed disk fails to be open at every point of its circle.

**Steps in outline:** (1) Recall the definition; (2) The open disk is open; (3) The open disk is connected; (4) The closed disk is not open. Full steps: the site's problem bank.

**Answer:** D₁(0) is open and connected; D̄₁(0) is not open: 1 + ε/2 ∈ D_ε(1) but |1 + ε/2| > 1

#### Like HW3 · 1.6 #13: two separate disks are not connected

**Problem.** Let S be the open set consisting of all points z such that |z + 2| < 1 or |z − 2| < 1. Show that S is not connected.

**The idea:** Any curve from −2 to 2 must cross the imaginary axis, and no point of the imaginary axis is in S.

**Steps in outline:** (1) Pick two points; (2) Take any curve joining them; (3) Use the intermediate value theorem; (4) Show that point is not in S; (5) Conclude. Full steps: the site's problem bank.

**Answer:** x(t^*) = 0 ⇒ |z(t^*) + 2| = |z(t^*) − 2| = √(4 + (y^*)²) ≥ 2 ⇒ z(t^*) ∉ S

## Chapter 2 homework (HW4, HW5) and practice like it, worked (Howell 2.1 to 2.5)

The assigned problems of HW4 (Sections 2.1, 2.2) and HW5 (Sections 2.3 to 2.5), then practice problems taken from the same exercise sets of the book.

### Functions and linear mappings (2.1)

#### HW 2.1 #3b: z̄² + (2 − 3i)z as u + iv

**Problem.** Express the following function in the form u(x,y) + iv(x,y): f(z) = z̄² + (2−3i)z.

**The idea:** Put z = x + iy and z̄ = x − iy, multiply out, and collect the terms without i and the terms with i.

**Step 1: Write z and its conjugate.** Let z = x + iy. Then z̄ = x − iy.

**Step 2: Square the conjugate.** z̄² = (x − iy)² = x² − 2ixy + i²y² = (x² − y²) − 2xy i.

**Step 3: Multiply the second term.** (2 − 3i)(x + iy) = 2x + 2iy − 3ix − 3i²y = (2x + 3y) + (2y − 3x) i.

**Step 4: Collect real and imaginary parts.** f(z) = (x² − y² + 2x + 3y) + i(−2xy − 3x + 2y). So u(x,y) = x² − y² + 2x + 3y and v(x,y) = −2xy − 3x + 2y.

**Answer:** u(x,y) = x² − y² + 2x + 3y, v(x,y) = −2xy − 3x + 2y

**Note:** Quick test at z = 1: f(1) = 1 + 2 − 3i = 3 − 3i, and the formulas give u(1,0) = 3, v(1,0) = −3.

- **Trap:** The sign of the cross term: z̄² has −2xy i, while z² has +2xy i.
- **Trap:** −3i · iy = −3i²y = +3y: it lands in the real part.
- **Trap:** v is a real function. Write v = −2xy − 3x + 2y, without the i.

#### HW 2.1 #4b: z⁵ + z̄³ in polar form

**Problem.** Express the following function in the polar coordinate form u(r, θ) + iv(r, θ): f(z) = z⁵ + z̄³.

**The idea:** In polar form a power multiplies the angle, and the conjugate flips the sign of the angle.

**Step 1: Write z and its conjugate in polar form.** Let z = re^(iθ). Then z̄ = re^(−iθ).

**Step 2: Take the powers.** z⁵ = r⁵e^(i5θ) and z̄³ = r³e^(−i3θ).

**Step 3: Use Euler.** z⁵ = r⁵(cos 5θ + i sin 5θ) and z̄³ = r³(cos 3θ − i sin 3θ), because cos(−3θ) = cos 3θ and sin(−3θ) = −sin 3θ.

**Step 4: Collect real and imaginary parts.** f(z) = (r⁵ cos 5θ + r³ cos 3θ) + i(r⁵ sin 5θ − r³ sin 3θ).

**Answer:** u(r,θ) = r⁵ cos 5θ + r³ cos 3θ, v(r,θ) = r⁵ sin 5θ − r³ sin 3θ

**Note:** Part (c) of the exercise asks where this is valid: for every z. At z = 0 take r = 0; then u = v = 0 for any θ.

- **Trap:** The minus sign in v: the conjugate turns the other way, so its sine comes with a minus.
- **Trap:** Expanding (x + iy)⁵. The polar address does it in one line.

#### HW 2.1 #12a: the disk |z − 1| < 1 under (3 + 4i)z − 2 + i

**Problem.** Let w = f(z) = (3+4i)z − 2 + i. Find the image of the disk |z−1| < 1.

**The idea:** A linear map turns, stretches by |3 + 4i| = 5, and slides. A disk goes to a disk: the centre goes to f(centre), the radius is multiplied by 5.

**Step 1: Read the map.** f(z) = az + b with a = 3 + 4i and b = −2 + i. |a| = √(9 + 16) = 5 and Arg a = arctan 4/3 ≈ 0.927 (about 53.1 degrees). So f rotates by arctan 4/3, stretches by 5, then slides by −2 + i.

**Step 2: Send the centre.** f(1) = (3 + 4i) − 2 + i = 1 + 5i.

**Step 3: Compare distances.** w − (1 + 5i) = f(z) − f(1) = (3 + 4i)(z − 1), so |w − (1 + 5i)| = 5 |z − 1|.

**Step 4: Conclude, both directions.** If |z − 1| < 1 then |w − (1 + 5i)| < 5. Conversely, if |w − (1 + 5i)| < 5, then z = (w + 2 − i)/(3 + 4i) has |z − 1| = |w − (1 + 5i)|/5 < 1 and f(z) = w. So the image is exactly the disk |w − (1 + 5i)| < 5.

**Answer:** {w: |w − (1 + 5i)| < 5}: the open disk with centre 1 + 5i and radius 5

**Note:** For the sketch (part d): z₁ = 0 ↦ −2 + i, z₂ = 1 − i ↦ 5 + 2i and z₃ = 2 ↦ 4 + 9i. All three lie on the circle |z − 1| = 1, and their images lie on the circle |w − (1 + 5i)| = 5.

- **Trap:** Using f(0) or b as the new centre. The centre of the image is f(centre) = f(1).
- **Trap:** Radius 3 + 4i, or 7. The radius is multiplied by the modulus |3 + 4i| = 5.
- **Trap:** The disk is open (<), so the image is open too.

#### HW 2.1 #12c: the half-plane Im z > 1 under (3 + 4i)z − 2 + i

**Problem.** Let w = f(z) = (3+4i)z − 2 + i. Find the image of the half-plane Im(z) > 1.

**The idea:** Solve w = f(z) for z, take the imaginary part, and turn Im z > 1 into an inequality in u and v. A half-plane goes to a half-plane.

**Step 1: Solve for z.** w = (3 + 4i)z − 2 + i gives z = (w + 2 − i)/(3 + 4i) = ((w + 2 − i)(3 − 4i))/25.

**Step 2: Take the imaginary part.** With w = u + iv: (u + 2 + i(v − 1))(3 − 4i) = (3(u + 2) + 4(v − 1)) + i(3(v − 1) − 4(u + 2)). So Im z = (3(v − 1) − 4(u + 2))/25 = (3v − 4u − 11)/25.

**Step 3: Translate the condition.** Im z > 1 ⟺ 3v − 4u − 11 > 25 ⟺ 3v − 4u > 36 ⟺ v > (4/3) u + 12.

**Step 4: Describe the image.** The image is the open half-plane above the line v = (4/3) u + 12. Every step is an "if and only if", so the image is exactly this half-plane. The boundary line y = 1 goes to the line 3v − 4u = 36, which passes through f(i) = −6 + 4i in the direction of 3 + 4i.

**Answer:** {u + iv: 3v − 4u > 36} = {u + iv: v > (4/3) u + 12}

**Note:** Check the side with one point: z = 2i has Im z > 1, and f(2i) = −10 + 7i has 3(7) − 4(−10) = 61 > 36.

- **Trap:** Finding the boundary line and then guessing the side. Test one point, or keep the inequality as in Step 3.
- **Trap:** Forgetting the slide −2 + i: the line does not pass through 0.
- **Trap:** Dividing by 3 + 4i without multiplying by the conjugate 3 − 4i (and |3 + 4i|² = 25).

#### HW 2.1 #17: a composition of linear maps is linear

**Problem.** Prove that the composition of two linear transformations is a linear transformation.

**The idea:** Name the two maps, plug one into the other, and read off the new A and B.

**Step 1: Name the maps.** A linear transformation has the form w = Az + B with A ≠ 0. Let f(z) = Az + B and g(z) = Cz + E, with A ≠ 0 and C ≠ 0.

**Step 2: Compose.** h(z) = f(g(z)) = f(Cz + E) = A(Cz + E) + B = (AC)z + (AE + B).

**Step 3: Check the form.** This is A′z + B′ with A′ = AC and B′ = AE + B, and A′ ≠ 0 because A ≠ 0 and C ≠ 0.

**Step 4: Conclude.** Therefore the composition of two linear transformations is a linear transformation.

**Answer:** f(g(z)) = A(Cz + E) + B = (AC)z + (AE + B), AC ≠ 0

**Note:** This is the professor's review problem P3. The book's printed solution ends with "ACz + (E + B)": the A in front of E is missing there. The constant term is AE + B.

- **Trap:** Writing the constant as E + B. The A multiplies both terms of Cz + E.

#### Like HW4: 2.1 #3a: z³ as u + iv

**Problem.** Express the following function in the form u(x,y) + iv(x,y): f(z) = z³.

**The idea:** Expand (x + iy)³ with the binomial pattern 1, 3, 3, 1 and use i² = −1, i³ = −i.

**Steps in outline:** (1) Expand; (2) Use the powers of i; (3) Collect real and imaginary parts. Full steps: the site's problem bank.

**Answer:** u(x,y) = x³ − 3xy², v(x,y) = 3x²y − y³

#### Like HW4: 2.1 #3c: 1/z² as u + iv

**Problem.** Express the following function in the form u(x,y) + iv(x,y): f(z) = 1/z².

**The idea:** Clear the denominator with the conjugate: 1/z² = z̄²/|z|⁴.

**Steps in outline:** (1) Multiply by the conjugate; (2) Write top and bottom in x and y; (3) Collect real and imaginary parts. Full steps: the site's problem bank.

**Answer:** u(x,y) = (x² − y²)/(x² + y²)², v(x,y) = ((−2xy)/(x² + y²)²) (z ≠ 0)

#### Like HW4: 2.1 #4a: z⁵ + z̄⁵ in polar form

**Problem.** Express the following function in the polar coordinate form u(r, θ) + iv(r, θ): f(z) = z⁵ + z̄⁵.

**The idea:** z⁵ and z̄⁵ are conjugates of each other, so the imaginary parts cancel.

**Steps in outline:** (1) Write z and its conjugate in polar form; (2) Take the powers; (3) Add. Full steps: the site's problem bank.

**Answer:** u(r,θ) = 2r⁵ cos 5θ, v(r,θ) = 0

#### Like HW4: 2.1 #12b: a line under (3 + 4i)z − 2 + i

**Problem.** Let w = f(z) = (3+4i)z − 2 + i. Find the image of the line x = t, y = 1 − 2t for −∞ < t < ∞.

**The idea:** Plug z(t) = t + i(1 − 2t) into the map, read u(t) and v(t), and eliminate t. A line goes to a line.

**Steps in outline:** (1) Write the line as z(t); (2) Apply the map; (3) Eliminate the parameter; (4) Describe. Full steps: the site's problem bank.

**Answer:** u = 11t − 6, v = 4 − 2t (−∞ < t < ∞): the line 2u + 11v = 32

#### Like HW4: 2.1 #13: a triangle under (2 + i)z − 2i

**Problem.** Let w = (2+i)z − 2i. Find the triangle onto which the triangle with vertices z₁ = −2+i, z₂ = −2+2i, and z₃ = 2+i is mapped.

**The idea:** A linear map sends segments to segments, so a triangle goes to the triangle on the images of the three vertices.

**Steps in outline:** (1) Say why vertices are enough; (2) Map z₁; (3) Map z₂; (4) Map z₃. Full steps: the site's problem bank.

**Answer:** the triangle with vertices −5 − 2i, −6, 3 + 2i

#### Like HW4: 2.1 #15a: the linear map through two given points

**Problem.** Find the linear transformation w = f(z) that satisfies the following condition: the points z₁ = 2 and z₂ = −3i map onto w₁ = 1+i and w₂ = 1.

**The idea:** Write f(z) = Az + B. Two points give two equations; subtract them to get A, then plug back for B.

**Steps in outline:** (1) Write the two equations; (2) Subtract to find A; (3) Find B; (4) Check the other point. Full steps: the site's problem bank.

**Answer:** w = f(z) = ((3 + 2i)/13) z + (7 + 9i)/13

### The mappings w = zⁿ and w = z^(1/n) (2.2)

#### HW 2.2 #1b: the line x = 2 under z²

**Problem.** Find the image of the mapping w = z², and sketch the mapping: the vertical line {(x, y): x = 2}.

**The idea:** Put z = 2 + iy into z², read u and v, and eliminate y. A vertical line becomes a parabola that opens to the left.

**Step 1: Parameterize the line.** Points of the line are z = 2 + iy, with y any real number.

**Step 2: Apply the map.** w = (2 + iy)² = 4 + 4iy + i²y² = (4 − y²) + 4y i. So u = 4 − y² and v = 4y.

**Step 3: Eliminate the parameter.** y = v/4, so u = 4 − v²/16. As y runs over all real numbers so does v, so the whole curve is covered.

**Step 4: Describe and sketch.** A parabola in the w plane: vertex at w = 4, opening to the left, crossing the v axis at v = ±8 (the images of 2 ±2i), with focus at w = 0. As y increases the image point moves upward along it.

**Answer:** u = 4 − v²/16: a parabola with vertex 4, opening left

**Note:** This is the professor's review problem 2.1.2. In general the line x = a goes to u = a² − v²/(4a²) (Equations (2.2.4) of the book).

- **Trap:** (iy)² = −y²: the real part is 4 − y², not 4 + y².
- **Trap:** Stopping at u = 4 − y², v = 4y. Eliminate y to name the curve.

#### HW 2.2 #1c: the rectangle 0 < x < 2, 0 < y < 1 under z²

**Problem.** Find the image of the mapping w = z², and sketch the mapping: the rectangle {(x, y): 0 < x < 2, 0 < y < 1}.

**The idea:** Map the four sides. The sides x = 2 and y = 1 become two parabolas, the sides on the axes land on the real axis, and the inside goes between them.

**Step 1: Write the map in u and v.** w = (x + iy)² = (x² − y²) + 2xy i, so u = x² − y² and v = 2xy. Inside the rectangle x > 0 and y > 0, so v > 0: the image lies in the upper half-plane.

**Step 2: Map the four sides.** Bottom (y = 0, 0 < x < 2): w = x², the segment from 0 to 4. Left (x = 0, 0 < y < 1): w = −y², the segment from 0 to −1. Right (x = 2, 0 < y < 1): u = 4 − y², v = 4y, the arc of u = 4 − v²/16 from 4 to 3 + 4i. Top (y = 1, 0 < x < 2): u = x² − 1, v = 2x, the arc of u = v²/4 − 1 from −1 to 3 + 4i.

**Step 3: Decide which side is the inside.** The four image curves enclose one region. The point z = 1 + (1/2) i of the rectangle goes to w = 3/4 + i, which is inside it: 1/4 − 1 < 3/4 < 4 − 1/16.

**Step 4: Show it is exactly that region.** Take w = u + iv with v > 0. It has exactly one square root z = x + iy in the first quadrant, with x² = (|w| + u)/2 and y² = (|w| − u)/2. Then x < 2 ⟺ |w| < 8 − u ⟺ u < 4 − v²/16, and y < 1 ⟺ |w| < u + 2 ⟺ u > v²/4 − 1. So w is in the image exactly when it lies between the two parabolas.

**Answer:** {u + iv: v > 0, v²/4 − 1 < u < 4 − v²/16}

**Note:** The two parabolas meet at 3 + 4i = (2 + i)², the image of the corner 2 + i. The right angle at the corner z = 0 opens to the straight angle at w = 0, because squaring doubles angles at 0. In the book this answer is printed at the end of the solution to part (a).

- **Trap:** Answering "a rectangle". Squaring bends the straight sides x = 2 and y = 1 into parabolas.
- **Trap:** Mapping only the corners and joining them with straight lines.
- **Trap:** Forgetting v > 0: without it the region between the full parabolas also has a lower half.

#### HW 2.2 #2: when (z²)^(1/2) = z

**Problem.** For what values of z does (z²)^(1/2) = z hold if the principal value of the square root is to be used?

**The idea:** The principal root halves Arg(z²). That gives back Arg z only when doubling the angle did not leave the home step (−π, π].

**Step 1: Write z in polar form.** For z ≠ 0 let z = re^(iθ) with θ = Arg z, so −π < θ ≤ π. Then z² = r²e^(i2θ).

**Step 2: Write the principal root.** The principal square root is w^(1/2) = |w|^(1/2)e^(i Arg(w)/2). So (z²)^(1/2) = r e^(i Arg(z²)/2).

**Step 3: Case 1: the doubled angle is still on the home step.** If −π < 2θ ≤ π, that is −π/2 < θ ≤ π/2, then Arg(z²) = 2θ and (z²)^(1/2) = re^(iθ) = z.

**Step 4: Case 2: it is not.** If θ > π/2 then Arg(z²) = 2θ − 2π, and if θ ≤ −π/2 then Arg(z²) = 2θ + 2π. Either way the halved angle is θ − π or θ + π, and e^(±iπ) = −1, so (z²)^(1/2) = −re^(iθ) = −z ≠ z.

**Step 5: Conclude.** (z²)^(1/2) = z exactly when −π/2 < Arg z ≤ π/2: the right half-plane Re z > 0 together with the positive imaginary axis. (It also holds at z = 0 if we set 0^(1/2) = 0.)

**Answer:** −π/2 < Arg z ≤ π/2: Re z > 0, or z = iy with y > 0 (and z = 0)

**Note:** Examples: z = i works, since (i²)^(1/2) = (−1)^(1/2) = i. z = −i fails: ((−i)²)^(1/2) = (−1)^(1/2) = i = −z. The real version is √(x²) = |x|, which equals x only for x ≥ 0.

- **Trap:** Answering "all z". The principal root always lands in −π/2 < Arg ≤ π/2, so it cannot return a z outside that set.
- **Trap:** The two ends are different: Arg z = π/2 is included, Arg z = −π/2 is not.

#### HW 2.2 #4b: a sector piece under the principal square root

**Problem.** Find and illustrate the image of the following set under the mapping w = z^(1/2): {re^(iθ): 1 < r < 9 and 0 < θ < 2π/3}.

**The idea:** The principal square root takes the square root of the modulus and halves the angle.

**Step 1: Write the map in polar form.** For z = re^(iθ) with −π < θ ≤ π, w = z^(1/2) = r^(1/2)e^(iθ/2). So w = ρe^(iφ) with ρ = √r and φ = θ/2.

**Step 2: Check the angles are principal.** 0 < θ < 2π/3 lies inside (−π, π], so these θ are the principal arguments and the formula applies as written.

**Step 3: Map the two conditions.** 1 < r < 9 ⟺ 1 < √r < 3 ⟺ 1 < ρ < 3. 0 < θ < 2π/3 ⟺ 0 < φ < π/3.

**Step 4: Describe and sketch.** The image is {ρe^(iφ): 1 < ρ < 3, 0 < φ < π/3}: the piece of the ring between the circles |w| = 1 and |w| = 3 that lies between the positive real axis and the ray at angle π/3. Every point of it is w = (w²)^(1/2) with w² in the given set, so the map is onto it.

**Answer:** {ρe^(iφ): 1 < ρ < 3 and 0 < φ < π/3}

- **Trap:** Halving the radius. The modulus gets a square root: 9 ↦ 3, not 4.5.
- **Trap:** Squaring instead of taking the root (that would be the image under w = z²).

#### HW 2.2 #9: the fallacy 1 = −1

**Problem.** Use your knowledge of the principal square root function to explain the fallacy in the following logic: 1 = √1 = √((−1)(−1)) = √((−1))√((−1)) = (i)(i) = i² = −1.

**The idea:** The third equals sign uses √(z₁z₂) = √z₁ √z₂. For the principal root that needs Arg(z₁z₂) = Arg z₁ + Arg z₂, and for z₁ = z₂ = −1 the sum is 2π.

**Step 1: Find the false step.** 1 = √1, √1 = √((−1)(−1)), √(−1) = i and i · i = i² = −1 are all true. The false step is √((−1)(−1)) = √((−1))√((−1)): the left side is √1 = 1 and the right side is i · i = −1.

**Step 2: Write both sides with the principal root.** √(z₁z₂) = |z₁z₂|^(1/2)e^(i Arg(z₁z₂)/2), and √(z₁)√(z₂) = |z₁|^(1/2)|z₂|^(1/2)e^(i(Arg z₁ + Arg z₂)/2). The moduli agree.

**Step 3: Compare the angles.** Arg(z₁z₂) = Arg z₁ + Arg z₂ + 2πk with k = 0, 1 or −1 (whatever brings the sum back into (−π, π]). Halving gives angles that differ by πk. So √(z₁z₂) = √(z₁)√(z₂) when k = 0, and √(z₁z₂) = −√(z₁)√(z₂) when k = ±1.

**Step 4: Apply to −1 and −1.** Arg(−1) + Arg(−1) = π + π = 2π, which is not in (−π, π], while Arg((−1)(−1)) = Arg(1) = 0. Here k = −1, so √((−1)(−1)) = −√(−1)√(−1).

**Step 5: Conclude.** The rule √(z₁z₂) = √(z₁)√(z₂) holds exactly when −π < Arg z₁ + Arg z₂ ≤ π. It was used where it does not hold.

**Answer:** √(z₁z₂) = √(z₁)√(z₂) ⟺ −π < Arg z₁ + Arg z₂ ≤ π; for z₁ = z₂ = −1 the sum is 2π.

**Note:** Same idea as Exercise 2.2.2: (z²)^(1/2) = z only when −π/2 < Arg z ≤ π/2, and z = −1 is outside that set.

- **Trap:** Blaming √(−1) = i or i² = −1. Both are correct.
- **Trap:** Saying only "you cannot split square roots of negative numbers". Say when the rule holds: the two principal arguments must add up to an angle in (−π, π].

#### Like HW4: 2.2 #1a: the line y = 1 under z²

**Problem.** Find the image of the mapping w = z², and sketch the mapping: the horizontal line {(x, y): y = 1}.

**The idea:** Put z = x + i into z² and eliminate x. A horizontal line becomes a parabola that opens to the right.

**Steps in outline:** (1) Parameterize the line; (2) Apply the map; (3) Eliminate the parameter; (4) Describe and sketch. Full steps: the site's problem bank.

**Answer:** u = v²/4 − 1: a parabola with vertex −1, opening right

#### Like HW4: 2.2 #4a: an unbounded sector under the principal square root

**Problem.** Find and illustrate the image of the following set under the mapping w = z^(1/2): {re^(iθ): r > 1 and π/3 < θ < π/2}.

**The idea:** Square root of the modulus, half of the angle.

**Steps in outline:** (1) Write the map in polar form; (2) Map the two conditions; (3) Describe and sketch. Full steps: the site's problem bank.

**Answer:** {ρe^(iφ): ρ > 1 and π/6 < φ < π/4}

#### Like HW4: 2.2 #4c: three quarters of a disk under the principal square root

**Problem.** Find and illustrate the image of the following set under the mapping w = z^(1/2): {re^(iθ): r < 4 and −π < θ < π/2}.

**The idea:** Square root of the modulus, half of the angle. The angles from −π to π/2 are all principal, so nothing wraps.

**Steps in outline:** (1) Write the map in polar form; (2) Map the two conditions; (3) Describe and sketch. Full steps: the site's problem bank.

**Answer:** {ρe^(iφ): 0 < ρ < 2 and −π/2 < φ < π/4}

#### Like HW4: 2.2 #5: Re z > 1 under z² + 2z + 1

**Problem.** Find the image of the right half-plane Re(z) > 1 under the mapping w = z²+2z+1.

**The idea:** z² + 2z + 1 = (z + 1)². First slide by 1, then square: the half-plane Re Z > 2 goes to the right of the parabola that the line X = 2 becomes.

**Steps in outline:** (1) Complete the square; (2) Map the boundary line; (3) Find the side; (4) Show it is exactly that region. Full steps: the site's problem bank.

**Answer:** {u + iv: u > 4 − v²/16}: the region to the right of the parabola u = 4 − v²/16

#### Like HW4: 2.2 #7a: an unbounded sector under z³

**Problem.** Find the image of {re^(iθ): r > 2 and π/4 < θ < π/3} under the mapping w = z³.

**The idea:** Cubing cubes the modulus and triples the angle.

**Steps in outline:** (1) Write the map in polar form; (2) Map the two conditions; (3) Describe. Full steps: the site's problem bank.

**Answer:** {ρe^(iφ): ρ > 8 and 3π/4 < φ < π}

### Limits and continuity (2.3)

#### HW 2.3 #7a: z²/|z|² along the line y = x

**Problem.** Let f(z) = z²/(|z|²) = (x²−y²+i2xy)/(x²+y²). Find lim(z→0) f(z) as z → 0 along the line y = x.

**The idea:** Substitute y = x. The x² cancels and the value does not depend on x at all.

**Step 1: Substitute the path.** On y = x (with x ≠ 0): f = (x² − x² + i2x · x)/(x² + x²) = 2ix²/(2x²).

**Step 2: Cancel.** For x ≠ 0 this is i.

**Step 3: Take the limit.** f is the constant i on the line (away from 0), so the limit along y = x is i.

**Answer:** i

**Note:** In polar form f(z) = r²e^(i2θ)/r² = e^(i2θ): the value depends only on the direction. On y = x, θ = π/4 or −3π/4, and e^(i2θ) = i for both.

- **Trap:** Plugging in x = 0, y = 0 directly: that gives 0/0. Substitute the path first, then cancel.

#### HW 2.3 #7c: z²/|z|² along the parabola y = x²

**Problem.** Let f(z) = z²/(|z|²) = (x²−y²+i2xy)/(x²+y²). Find lim(z→0) f(z) as z → 0 along the parabola y = x².

**The idea:** Substitute y = x², cancel x², then let x → 0.

**Step 1: Substitute the path.** On y = x²: f = (x² − x⁴ + i2x³)/(x² + x⁴).

**Step 2: Cancel x².** For x ≠ 0: f = (1 − x² + 2ix)/(1 + x²).

**Step 3: Take the limit.** As x → 0: (1 − 0 + 0)/(1 + 0) = 1.

**Answer:** 1

**Note:** This is the professor's review problem 2.3.1. The parabola is tangent to the x axis at 0, so it gives the same value as the x axis (y = 0): x²/x² = 1.

- **Trap:** Stopping at 0/0. Cancel the common factor x² first.
- **Trap:** Here the value does depend on x, so a limit as x → 0 is really needed (unlike part (a)).

#### HW 2.3 #7d: z²/|z|² has no limit at 0

**Problem.** Let f(z) = z²/(|z|²) = (x²−y²+i2xy)/(x²+y²). What can you conclude about the limit of f(z) as z → 0? Why?

**The idea:** Two paths into 0 give two different values (i and 1). A limit has to be the same along every path, so there is none.

**Step 1: State what a limit requires.** If lim(z→0) f(z) = L existed, then f(z) → L along every path into 0, with the same L.

**Step 2: Path 1.** Along the line y = x: f(z) = i, so the limit along this path is i (part a).

**Step 3: Path 2.** Along the parabola y = x²: f(z) → 1 (part c).

**Step 4: Compare and conclude.** i ≠ 1. Two paths give two different values, so lim(z→0) f(z) does not exist.

**Answer:** lim(z→0) z²/(|z|²) does not exist: along y = x it is i, along y = x² it is 1.

**Note:** The reason in one line: f(re^(iθ)) = e^(i2θ) depends on the direction θ and not on r. (Along y = 2x, part (b), the value is −3/5 + (4/5) i.) So f cannot be made continuous at 0, whatever value f(0) is given.

- **Trap:** Concluding the limit exists because each path has a limit. The path limits must all agree.
- **Trap:** Concluding from one path. One path can show a limit fails only together with a second path that disagrees.

#### Like HW5: 2.3 #7b: z²/|z|² along the line y = 2x

**Problem.** Let f(z) = z²/(|z|²) = (x²−y²+i2xy)/(x²+y²). Find lim(z→0) f(z) as z → 0 along the line y = 2x.

**The idea:** Substitute y = 2x. The x² cancels and a constant is left.

**Steps in outline:** (1) Substitute the path; (2) Cancel; (3) Take the limit. Full steps: the site's problem bank.

**Answer:** −3/5 + (4/5) i

#### Like HW5: 2.3 #9: z̄/z has no limit at 0

**Problem.** For z ≠ 0, let f(z) = z̄/z. Does f(z) have a limit as z → 0?

**The idea:** No. Come in along the real axis and along the imaginary axis: the values are 1 and −1.

**Steps in outline:** (1) Along the real axis; (2) Along the imaginary axis; (3) Compare and conclude. Full steps: the site's problem bank.

**Answer:** No: along the real axis z̄/z = 1, along the imaginary axis z̄/z = −1.

#### Like HW5: 2.3 #1e: a 0/0 limit by factoring

**Problem.** Find the following limit: lim(z→1+i) (z²+z−1−3i)/(z²−2z+2) (by factoring).

**The idea:** Top and bottom are both 0 at 1 + i, so z − (1 + i) is a factor of each. Cancel it, then plug in.

**Steps in outline:** (1) See the 0/0; (2) Factor the bottom; (3) Factor the top; (4) Cancel and plug in. Full steps: the site's problem bank.

**Answer:** 1 − (3/2) i

### Branches of functions (2.4)

#### HW 2.4 #1a: quadrant II under the principal square root f₁

**Problem.** Let f₁(z) and f₂(z) be the two branches of the square root function given by Equations (2.4.1) and (2.4.2), respectively. Use the polar coordinate formulas in Section 2.2 to find the image of the following region: Quadrant II, x < 0 and y > 0, under the mapping w = f₁(z).

**The idea:** f₁ is the principal square root: ρ = √r and φ = θ/2 with θ = Arg z. Quadrant II is π/2 < θ < π.

**Step 1: Write the branch.** Equation (2.4.1): f₁(z) = r^(1/2)e^(iθ/2), where r = |z| and θ = Arg z, −π < θ ≤ π. So w = ρe^(iφ) with ρ = √r and φ = θ/2.

**Step 2: Describe the region in polar form.** Quadrant II is r > 0, π/2 < θ < π.

**Step 3: Map the two conditions.** r > 0 ⟺ ρ > 0. π/2 < θ < π ⟺ π/4 < φ < π/2.

**Step 4: Describe.** The image is the sector ρ > 0, π/4 < φ < π/2: the upper half of quadrant I, between the line v = u and the positive imaginary axis.

**Answer:** {ρe^(iφ): ρ > 0, π/4 < φ < π/2}

- **Trap:** Using θ between π/2 and π is right for f₁ because these are principal arguments. For another branch the same region has other angles.
- **Trap:** A quarter-plane goes to an eighth-plane: the opening is halved.

#### HW 2.4 #1b: quadrant II under the other branch f₂

**Problem.** Let f₁(z) and f₂(z) be the two branches of the square root function given by Equations (2.4.1) and (2.4.2), respectively. Use the polar coordinate formulas in Section 2.2 to find the image of the following region: Quadrant II, x < 0 and y > 0, under the mapping w = f₂(z).

**The idea:** f₂ = −f₁: the same root pushed half a turn. Add π to the angles of part (a).

**Step 1: Write the branch.** Equation (2.4.2): f₂(z) = r^(1/2)e^(i(θ + 2π)/2), with θ = Arg z. So ρ = √r and φ = θ/2 + π. Since e^(iπ) = −1, f₂(z) = −f₁(z).

**Step 2: Describe the region in polar form.** Quadrant II is r > 0, π/2 < θ < π.

**Step 3: Map the two conditions.** ρ > 0, and π/2 < θ < π ⟺ π/4 + π < φ < π/2 + π, that is 5π/4 < φ < 3π/2.

**Step 4: Describe.** The image is the sector ρ > 0, 5π/4 < φ < 3π/2: the lower half of quadrant III, between the line v = u and the negative imaginary axis. It is the image of part (a) reflected through the origin.

**Answer:** {ρe^(iφ): ρ > 0, 5π/4 < φ < 3π/2}

**Note:** The same sector written with principal angles is −3π/4 < φ < −π/2.

- **Trap:** Adding 2π to φ. The 2π is added to θ before halving, so φ moves by π.
- **Trap:** Giving the answer of part (a) again. The two branches have different ranges.

#### Like HW5: 2.4 #1c: the right half-plane under f₁

**Problem.** Let f₁(z) and f₂(z) be the two branches of the square root function given by Equations (2.4.1) and (2.4.2), respectively. Use the polar coordinate formulas in Section 2.2 to find the image of the following region: the right half-plane Re(z) > 0 under the mapping w = f₁(z).

**The idea:** The right half-plane is −π/2 < θ < π/2 in principal angles. f₁ halves them.

**Steps in outline:** (1) Write the branch; (2) Describe the region in polar form; (3) Map the two conditions. Full steps: the site's problem bank.

**Answer:** {ρe^(iφ): ρ > 0, −π/4 < φ < π/4}

#### Like HW5: 2.4 #1d: the right half-plane under f₂

**Problem.** Let f₁(z) and f₂(z) be the two branches of the square root function given by Equations (2.4.1) and (2.4.2), respectively. Use the polar coordinate formulas in Section 2.2 to find the image of the following region: the right half-plane Re(z) > 0 under the mapping w = f₂(z).

**The idea:** f₂ = −f₁, so take the answer for f₁ and add π to the angles.

**Steps in outline:** (1) Write the branch; (2) Describe the region in polar form; (3) Map the two conditions. Full steps: the site's problem bank.

**Answer:** {ρe^(iφ): ρ > 0, 3π/4 < φ < 5π/4}

#### Like HW5: 2.4 #2: the range of the branch with α = 0

**Problem.** Let α = 0 in Equation (2.4.3). Find the range of the function w = f_α(z).

**The idea:** With α = 0 the angle of z is taken in (0, 2π]. Halving gives (0, π]: the upper half-plane and the negative real axis.

**Steps in outline:** (1) Write the branch; (2) Find the possible angles of w; (3) Describe the range. Full steps: the site's problem bank.

**Answer:** {w: Im w > 0} together with {w: w real, w < 0}

### The reciprocal transformation (2.5)

#### HW 2.5 #3a: 1/z → 0 as z → ∞, from the definition

**Problem.** The function f(z) is said to have the limit L as z approaches ∞, and we write lim(z→∞) f(z) = L iff for every ε > 0 there exists an R > 0 such that f(z) ∈ D_ε(L) (i.e., |f(z) − L| < ε) whenever |z| > R. Use this definition to show that lim(z→∞) 1/z = 0.

**The idea:** We need |1/z| < ε. Since |1/z| = 1/|z|, that happens as soon as |z| > 1/ε. So R = 1/ε.

**Step 1: Let ε be given.** Let ε > 0 be given. We want an R > 0 such that |1/z − 0| < ε whenever |z| > R.

**Step 2: Choose R.** Choose R = 1/ε. (Scratch work: 1/|z| < ε ⟺ |z| > 1/ε.)

**Step 3: The chain.** Suppose |z| > R. Then |1/z − 0| = 1/|z| < 1/R = ε.

**Step 4: Conclude.** So 1/z ∈ D_ε(0) whenever |z| > R. By the definition, lim(z→∞) 1/z = 0.

**Answer:** R = 1/ε: |z| > R ⟹ |1/z − 0| = 1/|z| < 1/R = ε

**Note:** "z → ∞" means |z| → ∞ in any direction: z leaves every disk. On the Riemann sphere it is one point, the north pole.

- **Trap:** Choosing a δ. For a limit at ∞ the definition asks for an R, and the condition is |z| > R.
- **Trap:** Flipping the inequality the wrong way: |z| > R gives 1/|z| < 1/R.
- **Trap:** Writing the proof backwards (starting from |1/z| < ε). The scratch work finds R; the proof starts from |z| > R.

#### Like HW5: 2.5 #3b: 1/z → ∞ as z → 0, from the definition

**Problem.** lim(z→z₀) f(z) = ∞ iff for every R > 0 there exists δ > 0 such that |f(z)| > R whenever z ∈ D_δ^*(z₀) (i.e., 0 < |z−z₀| < δ). Use this definition to show that lim(z→0) 1/z = ∞.

**The idea:** We need |1/z| > R. Since |1/z| = 1/|z|, that happens as soon as |z| < 1/R. So δ = 1/R.

**Steps in outline:** (1) Let R be given; (2) Choose δ; (3) The chain; (4) Conclude. Full steps: the site's problem bank.

**Answer:** δ = 1/R: 0 < |z| < δ ⟹ |1/z| = 1/|z| > 1/δ = R

#### Like HW5: 2.5 #13: (z + 1)/(z − 1) → 1 as z → ∞, from the definition

**Problem.** Use the definition in Exercise 2.5.3 to prove that lim(z→∞) (z+1)/(z−1) = 1.

**The idea:** f(z) − 1 = 2/(z − 1). To make it small, bound |z − 1| from below by |z| − 1 (reverse triangle inequality).

**Steps in outline:** (1) Let ε be given; (2) Simplify the distance; (3) Choose R; (4) The chain; (5) Conclude. Full steps: the site's problem bank.

**Answer:** R = 2/ε + 1: |z| > R ⟹ |(z+1)/(z−1) − 1| = 2/|z − 1| ≤ 2/(|z| − 1) < ε

#### Like HW5: 2.5 #1a: the line Im z = 1/5 under 1/z

**Problem.** Find the image of the given circle or line under the reciprocal transformation w = 1/z: the horizontal line Im(z) = 1/5.

**The idea:** Write z = 1/w in terms of u and v, put it into Im z = 1/5, and complete the square. A line that misses 0 becomes a circle through 0.

**Steps in outline:** (1) Write z in terms of w; (2) Put it into the equation of the line; (3) Complete the square; (4) Describe. Full steps: the site's problem bank.

**Answer:** {w: |w + (5/2) i| = 5/2} = C[5/2](−(5/2) i) (the point w = 0 corresponds to z = ∞)

# Part R. Experimental: Riemann Hypothesis map

How the tools of MAT 412 point at the Riemann Hypothesis and at the 2026 Lean proof. Not on any test.

## Read this first: what is proved and what is not

**Status:** Checked by machines. Not yet explained by people. Last checked 2026-12-03; latest news reflected: 2026-11-30.

- A Lean proof of the Riemann Hypothesis, and of the generalized hypothesis for all Dirichlet L-functions, was released on 20 November 2026 by Levent Alpöge of Anthropic, working with Claude.
- Independent people have compiled it and run it through several independent proof checkers. On 21 November the Lean FRO and the Mathlib Initiative certified the statement and proof of the Riemann Hypothesis (Mathlib’s definition). The Dirichlet L-function theorems are covered by the independent checks (compile, kernels, statement comparison of all five theorems), not, as far as reports say, by that statement.
- There is no refereed, human-written proof. The strategy is known only from third-party readings of the Lean code, most of them drafted with AI help.
- It is not "accepted" in the traditional sense: no journal publication, and the Clay prize rules are reported not to have been met.

**What it covers:** RH for ζ, and GRH for Dirichlet L-functions: every modulus, every character.

**What it does not cover:** Dedekind zeta functions, Hecke L-functions, general automorphic L-functions. The author is reported to expect the method to extend with more time; that is a hope, not a result.

**Note:** The 2026 proof is machine-checked in Lean. No refereed, human-written explanation exists yet. Places 1 to 9 are textbook mathematics. Place 10 is a reconstruction of the proof made by other people, mostly with AI help, from the Lean code. Read it as a map, not as a certificate.

### What you can and cannot follow

- **What RH and GRH say; why zeros control primes:** you can follow it (Note: Chapters 4 to 6 tools plus the Euler product.)
- **Step 1, reflection:** you can follow it (Note: Once the functional equation is taken as given.)
- **Step 2, the statistic and its transform:** you can follow most of it (Note: An antiderivative, modulus first, and residues (Chapter 8; see the rung "Laurent series and residues").)
- **Step 3, the localized Landau theorem:** you can follow most of it (Note: Taylor coefficients, Cauchy’s inequalities, nearest bad point.)
- **Step 4, why the bound holds:** beyond this course (Note: Research-level arithmetic geometry. Only the balance x/m + m is within reach.)
- **What Lean verification means:** you can follow it (Note: It is type checking. A CS student has a head start.)

## The story: The Walk That Never Quite Closes

- Test 1: one point, two addresses. Test 2: every sum is a walk. Now walk ζ(s) = 1^(−s) + 2^(−s) + 3^(−s) + …
- Each step n^(−s) is an arrow. Re s sets its length n^(−σ). Im s sets its turn −t ln n. It is the e^z address trade from Chapter 5.
- Right of Re s = 1 the walk settles. Left of it the walk spirals around a centre and never closes. The centre is the continued ζ(s).
- A zero is a height where the centre of the spiral is home. The Riemann Hypothesis: that only happens on the line Re s = 1/2.

### The four lines of the map

1. **Each arrow has two addresses.** n^(−s) = e^(−s ln n). The real part of s is the length of the arrow, the imaginary part is its turn. Take the modulus first and only Re s is left, so regions of convergence are half-planes.
2. **The walk settles, then spirals.** For Re s > 1 the arrows shrink fast enough and the walk ends at ζ(s). Past the wall it spirals around a centre. A better formula names the centre, and a mirror pairs s with 1 − s.
3. **Zeros are bad points, and loops count them.** A zero of ζ is a simple pole of ζ′/ζ. A loop integral counts them, and moving a contour across them turns each zero into a wave in the count of primes.
4. **Push the bad points away.** The 2026 proof: mirror, a smoothed prime sum whose transform has poles at the zeros, a one-sided bound that pushes those poles off the right half, and an arithmetic squeeze that supplies the bound.

### The places, and the course tricks each one re-uses

- **1. Arrows:** Peel with exp(a + b) = exp(a) exp(b); Take the modulus first; Match modulus and angle
- **2. Half-planes:** Take the modulus first; Geometric series in disguise; Ratio test gives the radius; Compare the distance with the radius; Triangle inequality to bound (New moves: Disk becomes half-plane)
- **3. Zeta:** Take the modulus first; Triangle inequality to bound; Geometric series in disguise; Peel with exp(a + b) = exp(a) exp(b) (New moves: Disk becomes half-plane)
- **4. Past the wall:** Geometric series in disguise; Compare the distance with the radius; Take the modulus first (New moves: Same function, new formula)
- **5. The mirror:** Match modulus and angle; Reversible steps (monotone exp and ln) (New moves: Mirror)
- **6. Zeros:** Take the modulus first; Split into Re and Im
- **7. Zero counter:** Loop value: 0, or 2πi f⁽ⁿ⁾(z₀)/n!; Parameterize: dz = z′(t) dt; Compare the distance with the radius (New moves: Log-derivative: zeros become simple poles)
- **8. Prime waves:** Loop value: 0, or 2πi f⁽ⁿ⁾(z₀)/n!; Compare the distance with the radius; Bound, then multiply (ML); Peel with exp(a + b) = exp(a) exp(b); Take the modulus first; Triangle inequality to bound; Reversible steps (monotone exp and ln) (New moves: Log-derivative: zeros become simple poles; Growth of a function = position of the poles of its transform)
- **9. Characters:** Geometric series in disguise; Match modulus and angle; Take the modulus first (New moves: Disk becomes half-plane)
- **10. The proof:** Take the modulus first; Antiderivative beats path; Peel with exp(a + b) = exp(a) exp(b); Loop value: 0, or 2πi f⁽ⁿ⁾(z₀)/n!; Compare the distance with the radius; Ratio test gives the radius; Bound, then multiply (ML); Triangle inequality to bound (New moves: Mirror; Log-derivative: zeros become simple poles; Growth of a function = position of the poles of its transform; Positive terms cannot cancel; Balance two errors; Measure one thing two ways)
- **11. Trust:** Reversible steps (monotone exp and ln)

## Arrows and half-planes (Howell 5.1, 4.4)

### Place 1: Spinning Arrows: n^(−s)

For a positive integer n, the power n^(−s) means e^(−s ln n). Write s = σ + it and peel: a real stretch n^(−σ) times a pure turn e^(−it ln n).

- Length: |n^(−s)| = n^(−σ). Only Re s sets it.
- Turn: the angle is −t ln n. Only Im s sets it, and arrow n spins at speed ln n.
- It is e^(x+iy) = e^x e^(iy) with x = −σ ln n and y = −t ln n.

**Key formula:** n^(−s) = e^(−s ln n) = n^(−σ) e^(−it ln n) (exp of a sum is a product: Chapter 5)

**In the walk story:** One step of the walk. The Cartesian address of s becomes the polar address of the arrow.

**Grows out of:** e^z turns (x, y) into (r, θ) = (e^x, y). Here z = −s ln n. (from the place "exp") One arrow, two addresses: length and turn. (from the place "addresses")

**Can a MAT 412 student follow it:** you can follow it

#### RH demo: the arrow 2^(−s) at the first zero

**Problem.** Let s = 1/2 + 14.1347i (the first zero of ζ). Find the modulus and the angle of 2^(−s), then write it as a + bi.

**The idea:** A power of a positive number is exp of (exponent times ln). Peel the exponent into real part (length) and imaginary part (turn).

**Step 1: Rewrite the power.** 2^(−s) = e^(−s ln 2) = e^(−(1/2) ln 2) e^(−14.1347 i ln 2).

**Step 2: Read the length.** |2^(−s)| = e^(−(1/2) ln 2) = 2^(−1/2) = 0.7071. Only Re s was used.

**Step 3: Read the turn.** The angle is −14.1347 ln 2 = −9.7974. Add 4π to land in (−π, π]: 2.7689.

**Step 4: Convert.** 2^(−s) = 0.7071(cos 2.7689 + i sin 2.7689) = −0.6586 + 0.2575i.

**Answer:** 2^(−s) = 2^(−1/2) e^(2.7689i) ≈ −0.6586 + 0.2575i

**Note:** Arrow n turns at speed ln n as t grows. The arrows for different n never stay in step, which is why the walk is hard to predict.

### Place 2: From Disk to Half-Plane

A power series Σ cₙ zⁿ converges in a disk. A Dirichlet series Σ aₙ n^(−s) converges in a half-plane Re s > σ₀. The reason is one line: |n^(−s)| only sees σ.

- Modulus first: |Σ aₙ n^(−s)| ≤ Σ |aₙ| n^(−σ). Then compare with a real series.
- Σ n^(−σ) converges exactly when σ > 1. So Σ n^(−s) converges absolutely for Re s > 1.
- A vertical line plays the part of the circle of convergence.

**Key formula:** Σ(k=0 to ∞) 2^(−ks) = 1/(1 − 2^(−s)), Re s > 0 (a geometric series in z = 2^(−s): the disk |z| < 1 is the half-plane Re s > 0)

**In the walk story:** Whether the walk settles depends on the lengths of its steps only, so on Re s only.

**Grows out of:** Same test, new shape: the region where the lengths are summable. (from the place "disk") Absolute convergence and the geometric series. (from the place "series")

**Can a MAT 412 student follow it:** you can follow it

#### RH idea: a geometric series in 2^(−s)

**Problem.** Sum Σ(k=0 to ∞) 2^(−ks). For which s does it converge? Where are the bad points of the sum?

**The idea:** Rename z = 2^(−s). It is the geometric series, and |z| < 1 is a condition on Re s alone.

**Step 1: Rename.** Put z = 2^(−s). Then 2^(−ks) = zᵏ and the series is Σ zᵏ.

**Step 2: Sum it.** Σ(k ≥ 0) zᵏ = 1/(1 − z) = 1/(1 − 2^(−s)) when |z| < 1, and it diverges when |z| ≥ 1.

**Step 3: Modulus first.** |z| = |2^(−s)| = 2^(−σ). So |z| < 1 exactly when σ = Re s > 0: a half-plane.

**Step 4: Find the bad points.** 1 − 2^(−s) = 0 means e^(−s ln 2) = 1, so −s ln 2 = 2πi k: s = (2πi k)/(ln 2), k an integer. They sit on the edge line Re s = 0, spaced 9.0647 apart.

**Answer:** Σ(k=0 to ∞) 2^(−ks) = 1/(1 − 2^(−s)) for Re s > 0; poles at s = (2πi k)/(ln 2)

**Note:** The disk |z| < 1 has become the half-plane Re s > 0, and the one bad point z = 1 has become a column of bad points on its edge. This is one factor of the Euler product.

#### RH idea: the half-plane of convergence by comparison

**Problem.** Show that Σ(n=1 to ∞) n^(−s) converges absolutely for Re s > 1. Then find the half-plane of absolute convergence of Σ(n=1 to ∞) n · n^(−s).

**The idea:** Take the modulus of each term. What is left is a real p-series, and you know when that converges.

**Step 1: Modulus of one term.** |n^(−s)| = |e^(−s ln n)| = e^(−σ ln n) = n^(−σ), where σ = Re s.

**Step 2: Compare.** Σ |n^(−s)| = Σ n^(−σ) is the real p-series with p = σ. It converges exactly when σ > 1.

**Step 3: Conclude.** Absolute convergence implies convergence. So Σ n^(−s) converges for Re s > 1.

**Step 4: The second series.** |n · n^(−s)| = n^(1−σ), a p-series with p = σ − 1. It converges exactly when σ − 1 > 1: Re s > 2. (The sum is ζ(s − 1).)

**Answer:** Σ n^(−s): Re s > 1; Σ n · n^(−s): Re s > 2

**Note:** Numbers: at σ = 1.5 the partial sums settle at 2.6124. At σ = 1 they are the harmonic sums, 14.39 after a million terms and still growing like ln N.

- **Trap:** The ratio test is the wrong tool: |((n+1)^(−s))/(n^(−s))| → 1 for every s, and a limit of 1 decides nothing.

## Zeta, the wall and the mirror

### Place 3: Zeta: One Walk, Two Recipes

ζ(s) = Σ n^(−s) for Re s > 1. Euler: the same number is a product over primes, one geometric series per prime.

- Sum over integers: ζ(2) = 1 + 1/4 + 1/9 + … = π²/6. The gap after N terms is about 1/N.
- Product over primes: ζ(s) = Π_p 1/(1 − p^(−s)), because every n factors into primes in exactly one way.
- A convergent product of nonzero factors is not zero. So ζ(s) ≠ 0 for Re s > 1.

**Key formula:** ζ(s) = Σ(n=1 to ∞) 1/(n^s) = Π_p 1/(1 − p^(−s)), Re s > 1 (the bridge between adding over integers and multiplying over primes)

**In the walk story:** Right of the wall the walk settles, and the product says it never settles at home.

**Grows out of:** Partial sums and the geometric series. (from the place "series") The partial sums are a sequence with a limit. (from the place "sequences")

**Can a MAT 412 student follow it:** you can follow it

#### RH demo: partial sums of ζ(2) against π²/6

**Problem.** Add 1/n² for n up to N = 10, 100, 1000, 10000. Compare with π²/6 = 1.644934. How fast does the gap shrink, and why?

**The idea:** The partial sums are a walk along the real axis with steps 1/n². The part not yet walked is about 1/N.

**Step 1: Compute.** S₁₀ = 1.549768, S₁₀₀ = 1.634984, S₁₀₀₀ = 1.643935, S₁₀₀₀₀ = 1.644834.

**Step 2: Measure the gap.** π²/6 − S_N = 0.0952, 0.00995, 0.0009995, 0.0001000. The gap is about 1/N.

**Step 3: Explain it.** The tail is Σ(n > N) 1/n², which sits between ∫[N+1 to ∞] dx/x² = 1/(N+1) and ∫[N to ∞] dx/x² = 1/N.

**Answer:** S_N → π²/6 = 1.644934…, π²/6 − S_N ≈ 1/N

**Note:** Slow: each extra digit costs ten times as many terms. Proving that the limit is exactly π²/6 takes more than this course (Euler, 1735).

#### RH demo: build π²/6 out of primes

**Problem.** Multiply 1/(1 − p⁻²) over the primes p ≤ 10, then p ≤ 100, p ≤ 1000. Compare with π²/6. Why does a product over primes equal a sum over all integers?

**The idea:** Each factor is a geometric series in p^(−2). Multiply the series out: every 1/n² appears exactly once.

**Step 1: One factor is a geometric series.** 1/(1 − p⁻²) = 1 + p⁻² + p⁻⁴ + … since |p⁻²| < 1.

**Step 2: Multiply two of them.** (1 + 2⁻² + 4⁻² + …)(1 + 3⁻² + 9⁻² + …) contains (2^a 3^b)⁻² once for each pair a, b: every n built from 2 and 3.

**Step 3: All primes.** Every n factors into primes in exactly one way. So the product over all primes contains each n⁻² exactly once: it is Σ n⁻².

**Step 4: Compute.** Primes up to 10 (2, 3, 5, 7): 4/3 · 9/8 · 25/24 · 49/48 = 1.595052. Up to 100: 1.641945. Up to 1000: 1.644725. Up to 10⁴: 1.644918.

**Answer:** Π[p ≤ 10] 1/(1 − p⁻²) = 1.595052, p ≤ 100: 1.641945, p ≤ 1000: 1.644725 → π²/6

**Note:** Four primes already give 1.595. The same identity holds for every s with Re s > 1, and it is why ζ has no zeros there.

### Place 4: Past the Wall: The Walk That Never Quite Closes

At s = 1 the series is the harmonic series: a wall. Left of it the raw walk does not settle. It spirals. The function still makes sense there, by a better formula.

- Σ zⁿ dies at |z| = 1 but 1/(1 − z) does not. Same function, better formula. Only the bad point z = 1 is a real obstacle.
- For ζ: the alternating series η(s) = 1 − 2^(−s) + 3^(−s) − … converges for Re s > 0, and ζ(s) = η(s)/(1 − 2^(1−s)).
- For 0 < Re s < 1 the partial sums circle the point ζ(s) on a spiral of radius about N^(1−σ)/|1 − s|. The walk never closes; ζ(s) is the centre.

**Key formula:** ζ(s) = 1/(1 − 2^(1−s)) Σ(n=1 to ∞) (−1)ⁿ⁻¹/(n^s), Re s > 0, s ≠ 1 (one way past the wall (use a limit at the other points where 2^(1−s) = 1); the only bad point of ζ is a simple pole at s = 1)

**Key formula:** Σ(n=1 to N) n^(−s) ≈ ζ(s) + (N^(1−s))/(1 − s) + (N^(−s))/2 (centre plus spiral, for 0 < Re s < 1)

**In the walk story:** The walk spirals around a centre it never reaches. Continuation is the art of naming the centre.

**Grows out of:** A series stops at the nearest bad point; the function goes on. (from the place "disk") The geometric series is the first example of one function with two formulas. (from the place "series")

**Can a MAT 412 student follow it:** you can follow it

#### RH demo: step past the wall with the alternating series

**Problem.** Let η(s) = 1 − 2^(−s) + 3^(−s) − 4^(−s) + … Show that η(s) = (1 − 2^(1−s)) ζ(s) for Re s > 1. Then use η to compute ζ(1/2), where the series for ζ diverges.

**The idea:** Subtract twice the even terms from ζ to flip their signs. The new series converges further left, so it names the same function there.

**Step 1: Even terms.** Σ(n even) n^(−s) = Σ(m) (2m)^(−s) = 2^(−s)ζ(s).

**Step 2: Flip their signs.** η(s) = ζ(s) − 2 · 2^(−s)ζ(s) = (1 − 2^(1−s)) ζ(s) for Re s > 1.

**Step 3: Use it past the wall.** The alternating series converges for Re s > 0. So ζ(s) = η(s)/(1 − 2^(1−s)) defines ζ there, except where 2^(1−s) = 1.

**Step 4: Compute.** At s = 1/2: average the partial sums of η at N = 999 and N = 1000 to get η(1/2) ≈ 0.60490. Divide by 1 − √2 = −0.41421: ζ(1/2) ≈ −1.46036.

**Answer:** ζ(1/2) = η(1/2)/(1 − √2) = −1.4603545…

**Note:** The same route gives ζ(1/2 + 10i) = 1.544895 − 0.115336i. Other formulas reach the whole plane: ζ(0) = −1/2, ζ(−1) = −1/12, ζ(−2) = 0. The only bad point is a simple pole at s = 1.

- **Trap:** ζ(1/2) is negative although every term n^(−1/2) is positive. The series is not valid there; the continued function is.

#### RH demo: the walk that never closes

**Problem.** Take s = 1/2 + 10i. Walk the partial sums S_N = Σ(n ≤ N) n^(−s) for N = 10, 100, 1000. They do not settle. Subtract the spiral (N^(1−s))/(1−s) and the half step (1/2) N^(−s) and look again. Then repeat at the first zero s = 1/2 + 14.134725i.

**The idea:** Left of the wall the partial sums circle a centre on a growing spiral. Remove the spiral and the centre is ζ(s).

**Step 1: Walk.** S₁₀ = 1.2087 − 0.1146i, S₁₀₀ = 2.3725 − 0.6796i, S₁₀₀₀ = 1.6001 + 3.0433i. No limit.

**Step 2: Size of the spiral.** |(N^(1−s))/(1−s)| = (N^(1/2))/|1 − s|: 0.316, 0.999, 3.158. It grows like √N.

**Step 3: Remove it.** S_N − (N^(1−s))/(1−s) − (N^(−s))/2 = 1.5687 − 0.1030i, 1.54418 − 0.11490i, 1.544895 − 0.115363i. These converge to ζ(1/2 + 10i) = 1.544895 − 0.115336i.

**Step 4: At a zero.** At s = 1/2 + 14.134725i the centre is 0. The walk is a pure spiral around home: |S₁₀₀| = 0.7094 against radius 0.7070; |S₁₀₀₀₀| = 7.0705 against 7.0704.

**Answer:** S_N ≈ ζ(s) + (N^(1−s))/(1−s) + (N^(−s))/2: centre ζ(s), radius ≈ (N^(1−σ))/|1−s|

**Note:** This is the picture for the whole focus. The walk never quite closes. The number it circles is ζ(s). A zero is a height where it circles the origin.

### Place 5: The Mirror and the Strip

Complete ζ with a Gamma factor: ξ(s) = π^(−s/2) Γ(s/2) ζ(s). Then ξ(s) = ξ(1 − s). The point 1/2 is the centre of the mirror.

- The Euler product keeps zeros out of Re s > 1. The mirror then keeps them out of Re s < 0, apart from the trivial zeros −2, −4, −6, …
- What is left is the critical strip 0 ≤ Re s ≤ 1. Its centre line Re s = 1/2 is the critical line.
- Conjugate symmetry too: ζ(s̄) = conj(ζ(s)). A zero off the line would come in a set of four: ρ, conj(ρ), 1 − ρ, 1 − conj(ρ).

**Key formula:** π^(−s/2) Γ(s/2)ζ(s) = π^(−(1−s)/2) Γ((1−s)/2)ζ(1−s) (the functional equation: taken as given in this course)

**In the walk story:** A mirror through the point 1/2: prove something on the right half and the left half comes free.

**Grows out of:** Conjugation is a reflection; so is s to 1 − s. (from the place "arithmetic") A symmetry of the plane that the function respects. (from the place "mappings")

**Can a MAT 412 student follow it:** idea only

#### RH demo: test the mirror at one point

**Problem.** With software that has Γ and ζ, evaluate ξ(s) = π^(−s/2) Γ(s/2) ζ(s) at s = 0.3 + 7i and at 1 − s = 0.7 − 7i. Also evaluate ζ(−2) and ζ(−4).

**The idea:** The functional equation says the two values are the same complex number. Check both addresses.

**Step 1: Evaluate on the left.** ξ(0.3 + 7i) = −0.0061331 + 0.0007886i.

**Step 2: Evaluate at the mirror point.** ξ(0.7 − 7i) = −0.0061331 + 0.0007886i. Same real part, same imaginary part.

**Step 3: Trivial zeros.** ζ(−2) = ζ(−4) = 0. The mirror image of s = −2 is s = 3, where ζ(3) = 1.2021 is not 0; the factor Γ(s/2) has a pole at s = −2 that the zero cancels.

**Answer:** ξ(0.3 + 7i) = ξ(0.7 − 7i) = −0.0061331 + 0.0007886i

**Note:** The proof of the functional equation needs tools beyond MAT 412. Here it is a fact you can test.

#### RH idea: a zero off the line comes in fours

**Problem.** Given ξ(s) = ξ(1 − s) and ζ(s̄) = conj(ζ(s)). Suppose ρ = β + iγ is a zero of ζ with 0 < β < 1. Show that 1 − conj(ρ) is also a zero, and that if β < 1/2 then Re(1 − conj(ρ)) > 1/2. Conclude: if ζ has no zero with real part > 1/2 in the strip, every zero in the strip is on the line.

**The idea:** Two reflections: conjugation flips the sign of Im, the mirror sends Re to 1 − Re. Apply both to a zero.

**Step 1: Conjugate.** ζ(conj(ρ)) = conj(ζ(ρ)) = conj(0) = 0. So conj(ρ) = β − iγ is a zero.

**Step 2: Mirror.** In the strip the factor π^(−s/2)Γ(s/2) is finite and not 0, so ξ and ζ have the same zeros there. ξ(1 − conj(ρ)) = ξ(conj(ρ)) = 0, so 1 − conj(ρ) = (1 − β) + iγ is a zero.

**Step 3: Compare real parts.** If β < 1/2 then 1 − β > 1/2. A zero left of the line forces one right of the line, at the same height.

**Step 4: Contrapositive.** No zero with real part > 1/2 implies no zero with real part < 1/2. So every zero in the strip has real part exactly 1/2.

**Answer:** ρ a zero ⇒ conj(ρ), 1 − ρ, 1 − conj(ρ) zeros; Re(1 − conj(ρ)) = 1 − β

**Note:** Check of the symmetry: ζ(0.3 + 7i) = 1.01713 + 0.43944i and ζ(0.3 − 7i) = 1.01713 − 0.43944i.

#### RH rung: the Gamma function and its poles

**Problem.** (a) Integrate by parts to show Γ(s + 1) = s Γ(s) for Re s > 0. (b) Find Γ(1) and Γ(5). (c) Use the rule backwards to get Γ(−1/2) from Γ(1/2) = √π, and say what happens at s = 0. (d) Check the theta identity θ(1/2) = √2 θ(2) for θ(t) = Σ(n=−∞ to ∞) e^(−πn² t).

**The idea:** One integration by parts gives the rule. The rule read backwards carries Gamma to the left and shows the poles.

**Step 1: By parts.** Γ(s + 1) = ∫[0 to ∞] t^se^(−t) dt = [−t^se^(−t)]₀^∞ + s ∫[0 to ∞] t^(s−1)e^(−t) dt = 0 + s Γ(s). The bracket vanishes at both ends: |t^s| = t^σ with σ > 0.

**Step 2: Values.** Γ(1) = ∫[0 to ∞] e^(−t) dt = 1. Then Γ(5) = 4 · 3 · 2 · 1 · Γ(1) = 24.

**Step 3: Backwards.** Γ(−1/2) = Γ(1/2)/(−1/2) = −2√π = −3.5449. Near s = 0: Γ(s) = Γ(s + 1)/s ≈ 1/s, a simple pole with residue 1. The same happens at −1, −2, …

**Step 4: Theta.** θ(1/2) = 1 + 2(e^(−π/2) + e^(−2π) + …) = 1.41950 and √2 θ(2) = √2(1 + 2e^(−2π) + …) = 1.41950.

**Answer:** Γ(s + 1) = s Γ(s); Γ(1) = 1, Γ(5) = 24, Γ(−1/2) = −2√π; θ(1/2) = √2 θ(2) = 1.41950

**Note:** In ξ(s) = π^(−s/2) Γ(s/2) ζ(s) the poles of Γ(s/2) at s = −2, −4, … are cancelled by zeros of ζ: the trivial zeros.

## Zeros, counting loops, primes and characters

### Place 6: Zeros: Where the Centre Is Home

The Riemann Hypothesis: if ζ(s) = 0 and s is not a negative even integer, then Re s = 1/2. Every zero in the strip is its own mirror image.

- To see a zero, plot the modulus |ζ(1/2 + it)| and look for where it touches 0.
- The first three: t = 14.1347…, 21.0220…, 25.0109…
- Checking billions of zeros was never a proof. A proof has to cover all of them.

**Key formula:** ζ(ρ) = 0, ρ ∉ {−2, −4, …} ⇒ Re ρ = 1/2 (Riemann, 1859)

**In the walk story:** At a zero the spiral is centred on the origin. On the line, the arrows have length n^(−1/2), the balance point of the mirror.

**Grows out of:** A zero is where the modulus is 0. (from the place "distance")

**Can a MAT 412 student follow it:** you can follow it

#### RH demo: find the first zeros

**Problem.** Plot |ζ(1/2 + it)| for 0 ≤ t ≤ 35 and read off where it touches 0 (the chart on the home page runs to t = 50 and shows ten zeros; the first five are below 35). Then move off the line: what is |ζ(σ + 14.134725i)| for σ = 0.4 and σ = 0.6?

**The idea:** A zero is where the modulus is 0. On the line the graph touches down; off the line it lifts.

**Step 1: Sample.** |ζ(1/2 + it)| at t = 0, 5, 10, 18, 30: 1.4604, 0.7389, 1.5492, 2.3368, 0.5960.

**Step 2: Find the touch-downs.** The graph reaches 0 at t = 14.134725, 21.022040, 25.010858, 30.424876, 32.935062.

**Step 3: Step off the line.** At height 14.134725: |ζ| = 0.0826 at σ = 0.4 and 0.0762 at σ = 0.6. The zero is on the line and nowhere else at that height.

**Answer:** t₁ = 14.1347…, t₂ = 21.0220…, t₃ = 25.0109…

**Note:** Zeros of an analytic function are isolated points, so they can be listed one by one. Computers had checked trillions of them before 2026. That was evidence, never a proof.

### Place 7: Counting Zeros with a Loop

Near a zero of order k, the quotient f′/f looks like k/(z − z₀). Each one adds k · 2πi to a loop integral. So 1/(2πi) ∮ f′/f dz counts zeros minus poles inside the loop.

- Zeros of f are the bad points of f′/f. The loop check from Section 6.3 turns into a counter.
- It is ∮ dz/(z − z₀) = 2πi, used once per zero. A pole of order k counts as −k.
- For ζ: the box 0 ≤ Re s ≤ 1, 10 ≤ Im s ≤ 30 gives exactly 3.

**Key formula:** 1/(2πi) ∮_C f′(z)/f(z) dz = Z − P (the argument principle (book: Theorem 8.8, beyond Test 2); proved with deformation and ∮ dz/(z − z₀) = 2πi)

**In the walk story:** Walk a loop in the s-plane and watch ζ(s): the number of times it winds around home is the number of zeros inside.

**Grows out of:** Deform the loop into small circles around the bad points. (from the place "goursat") Each small circle gives 2πi times a number you can read off. (from the place "cif")

**Can a MAT 412 student follow it:** you can follow it

#### RH idea: count the zeros of a polynomial with a loop

**Problem.** Let f(z) = z²(z − 3). Evaluate 1/(2πi) ∮_C f′(z)/f(z) dz for C: |z| = 2 counterclockwise, and again for |z| = 4. What is it counting?

**The idea:** f′/f splits into one simple fraction per zero. Each bad point inside the loop gives 2πi times its numerator.

**Step 1: Compute the quotient.** f′ = 2z(z − 3) + z², so f′/f = 2/z + 1/(z − 3). (Or: Log f = 2 Log z + Log(z − 3), then differentiate.)

**Step 2: Loop check on |z| = 2.** 0 is inside, 3 is outside. ∮ 2/z dz = 2 · 2πi and ∮ dz/(z − 3) = 0.

**Step 3: Divide.** 1/(2πi) · 4πi = 2: the double zero at 0, counted twice.

**Step 4: The bigger loop.** On |z| = 4 both bad points are inside: (1/(2πi)) (4πi + 2πi) = 3, all three zeros.

**Answer:** 1/(2πi) ∮[|z|=2] f′/f dz = 2, 1/(2πi) ∮[|z|=4] f′/f dz = 3

**Note:** The integral counts zeros inside the loop, with multiplicity. Nothing about polynomials was used except that f′/f has a simple pole at each zero.

#### RH demo: count the zeros of ζ in a box

**Problem.** Integrate ζ′/ζ numerically around the rectangle 0 ≤ Re s ≤ 1, 10 ≤ Im s ≤ T (four straight sides, counterclockwise) for T = 20, 23, 30. Divide by 2πi. Then do the box −1 ≤ Re s ≤ 2, |Im s| ≤ 5.

**The idea:** Parameterize each side as a straight segment and add the four integrals. The answer must be an integer: zeros minus poles inside.

**Step 1: Parameterize.** Each side is z(t) = a + t(b − a), 0 ≤ t ≤ 1, with dz = (b − a) dt. Use Simpson's rule on each.

**Step 2: Boxes in the strip.** T = 20: 1.0000. T = 23: 2.0000. T = 30: 3.0000. The zeros at heights 14.13, 21.02, 25.01 enter one at a time.

**Step 3: A box around s = 1.** Result −1.0000: no zeros inside and one simple pole, which counts as −1.

**Step 4: Compare with the smooth count.** The number of zeros with 0 < Im s ≤ T is close to (T/(2π)) ln T/(2π) − T/(2π) + 7/8. At T = 100 that is 29.00; the true count is 29.

**Answer:** 1/(2πi) ∮ ζ′/ζ ds = 1, 2, 3 (T = 20, 23, 30); −1 around s = 1

- **Trap:** The contour must not pass through a zero or the pole. That is why the box starts at height 10 and not on the real axis next to s = 1.
- **Trap:** The count says how many zeros are in the box, not where. Showing they are on the line needs a second argument (a sign change of a real function on the line).

### Place 8: Zeros Steer the Primes

Count primes with weights: ψ(x) adds ln p for every prime power pᵏ ≤ x. Move a contour across the bad points of ζ′/ζ and each zero ρ leaves a wave −x^ρ/ρ.

- ψ(x) = x − Σ(ρ) x^ρ/ρ − ln 2π − (1/2) ln(1 − x⁻²). The pole at 1 gives x; each zero gives a wave.
- Modulus first: |x^ρ| = x^(Re ρ). The real part of a zero is the size of its wave.
- Because zeros exist in the strip, the mirror forces some real part to be at least 1/2. RH says none is larger: the error in counting primes is about √x, as small as it can be.

**Key formula:** ψ(x) = x − Σ(ρ) x^ρ/ρ − ln 2π − (1/2) ln(1 − x⁻²) (the explicit formula (x > 1, not a prime power))

**Key formula:** |π(x) − li(x)| < (1/(8π)) √x ln x (x ≥ 2657) (Schoenfeld 1976, a consequence of RH)

**In the walk story:** Each zero is one more arrow x^ρ: length x^(Re ρ), turn (Im ρ) ln x. The prime count is a walk over the zeros.

**Grows out of:** The far pieces of the moved contour vanish by an ML bound. (from the place "ml") Moving a contour costs one residue per bad point crossed. (from the place "goursat")

**Can a MAT 412 student follow it:** you can follow most of it

#### RH demo: π(x) against li(x)

**Problem.** Let π(x) be the number of primes up to x and li(x) = ∫[0 to x] dt/(ln t). Tabulate π(x), li(x) − π(x), π(x) − x/ln x and (√x ln x)/(8π) for x = 10⁴, 10⁶, 10⁸.

**The idea:** li(x) is the smooth guess. The error is the sum of the waves from the zeros, and RH says each wave has size √x.

**Step 1: Count primes.** π(10⁴) = 1229, π(10⁶) = 78498, π(10⁸) = 5761455.

**Step 2: The good guess.** li(x) − π(x) = 17.1, 129.5, 754.4.

**Step 3: The cruder guess.** π(x) − x/ln x = 143, 6116, 332774. Much worse.

**Step 4: The RH scale.** (√x ln x)/(8π) = 36.6, 549.7, 7329.4. The error of li is inside it in every row.

**Answer:** |li(x) − π(x)| = 17.1, 129.5, 754.4 < (√x ln x)/(8π) = 36.6, 549.7, 7329.4

**Note:** With x = 10⁸ the count of primes is right to 4 digits out of 7. The number of correct digits is about half: that is what an error of size √x means.

- **Trap:** li(x) > π(x) in every row, but not for all x: the sign changes somewhere astronomically far out.
- **Trap:** Schoenfeld's bound is stated for x ≥ 2657. At x = 1000 the error is 9.6 and the formula gives 8.7; that is not a contradiction.

#### RH demo: rebuild the prime staircase from zeros

**Problem.** ψ(x) adds ln p for every prime power pᵏ ≤ x. Compute ψ(100.5) directly. Then evaluate x − Σ(ρ) x^ρ/ρ − ln 2π − (1/2) ln(1 − x⁻²) using the first 0, 1, 10, 50, 200 pairs of zeros ρ = (1/2) ±iγ.

**The idea:** Each pair of zeros adds one wave. A pair ρ, conj(ρ) contributes twice the real part of x^ρ/ρ.

**Step 1: Direct count.** Add ln p over pᵏ ≤ 100.5: ψ(100.5) = 94.0453.

**Step 2: One wave.** x^ρ = x^(1/2)e^(iγ ln x): length √x, turn γ ln x. A conjugate pair gives 2 Re x^ρ/ρ.

**Step 3: Add waves.** With 0, 1, 10, 50, 200 pairs: 98.66, 97.67, 95.78, 94.91, 93.91.

**Step 4: Read it.** The smooth guess x = 100.5 is off by 6.45; with the constant terms and no zeros the formula gives 98.66, off by about 4.6. The zeros pull it onto the staircase, slowly, and then wobble around it.

**Answer:** ψ(100.5) = 94.0453; formula with 0, 1, 10, 50, 200 pairs: 98.66, 97.67, 95.78, 94.91, 93.91

- **Trap:** The sum over zeros converges only conditionally. Pair ρ with conj(ρ) and add in order of height.

#### RH demo: Robin's inequality by hand

**Problem.** Robin (1984): RH is true exactly when σ(n) < e^γ n ln ln n for every n > 5040, where σ(n) is the sum of the divisors of n and e^γ = 1.78107. Compute both sides for n = 5040 and n = 10080.

**The idea:** σ is multiplicative: factor n into prime powers and multiply the sums of the powers.

**Step 1: Factor.** 5040 = 2⁴ · 3² · 5 · 7 and 10080 = 2⁵ · 3² · 5 · 7.

**Step 2: Sum of divisors.** σ(5040) = 31 · 13 · 6 · 8 = 19344. σ(10080) = 63 · 13 · 6 · 8 = 39312.

**Step 3: The other side.** e^γ · 5040 · ln ln 5040 = 19237.1 and e^γ · 10080 · ln ln 10080 = 39877.5.

**Step 4: Compare.** 19344 > 19237.1: n = 5040 breaks the inequality (it is the last exception). 39312 < 39877.5: n = 10080 obeys it.

**Answer:** σ(5040) = 19344 > 19237.1, σ(10080) = 39312 < 39877.5

**Note:** This form of RH only mentions divisors, exp and log. People checking the Lean proof used statements like it to confirm that Mathlib's definition of RH means what it should.

#### RH rung: the residue at s = 1, and the term subtracted in G

**Problem.** Near s = 1, ζ(s) = 1/(s − 1) + γ + … with γ = 0.5772. Find the residue at s = 1 of −ζ′(s)/ζ(s) · y^s/s(s − 1). It is the term subtracted in G(y).

**The idea:** Write w = s − 1 and expand each factor to first order in w. The residue is the coefficient of 1/w. The pole is double, so two factors feed it.

**Step 1: Log derivative near 1.** With w = s − 1: ζ(s) = (1/w) (1 + γw + …), so ln ζ = −ln w + γw + … and −(ζ′/ζ) (s) = 1/w − γ + …

**Step 2: Expand the other factor.** y^s = y e^(w ln y) = y(1 + w ln y + …) and 1/s = 1/(1 + w) = 1 − w + … So y^s/s(s − 1) = (y/w) (1 + w(ln y − 1) + …).

**Step 3: Multiply and collect 1/w.** (1/w − γ) · (y/w) (1 + w(ln y − 1)) = y/w² + y(ln y − 1 − γ)/w + … The residue is y(ln y − 1 − γ).

**Step 4: Check with numbers.** For y = 10: 10 (2.302585 − 1 − 0.577216) = 7.2537. A numerical loop integral around s = 1, divided by 2πi, gives 7.2537 too.

**Answer:** Res[s=1] = y(ln y − 1 − γ), 7.2537 at y = 10

**Note:** Moving the contour of the inverse transform across s = 1 pays this residue. It is the smooth main term. G(y) is what is left after subtracting it: a constant and one wave per zero.

- **Trap:** The pole is double (one factor from −ζ′/ζ, one from 1/(s − 1)), so the residue is not just the leading coefficient y.

#### RH rung: no zeros on Re s = 1 (the 3-4-1 trick)

**Problem.** (a) Show that 3 + 4 cos θ + cos 2θ ≥ 0 for every real θ. (b) Check that ζ(σ)³ |ζ(σ + it)|⁴ |ζ(σ + 2it)| ≥ 1 at σ = 1.1, t = 14.134725. (c) Explain why the inequality forbids a zero of ζ at 1 + it.

**The idea:** A double-angle identity makes the weights 3, 4, 1 a perfect square. Modulus first on the Euler product turns each prime power into a cosine. Then a pole of order 3 cannot balance a zero of order 4.

**Step 1: The inequality.** cos 2θ = 2 cos²θ − 1, so 3 + 4 cos θ + cos 2θ = 2 + 4 cos θ + 2 cos²θ = 2(1 + cos θ)² ≥ 0.

**Step 2: Modulus of the Euler product.** For σ > 1: ln|ζ(σ + it)| = Σ(p) Σ(k ≥ 1) (cos(kt ln p))/(k p^(kσ)). So 3 ln ζ(σ) + 4 ln|ζ(σ + it)| + ln|ζ(σ + 2it)| = Σ(p) Σ(k) (3 + 4 cos θ + cos 2θ)/(k p^(kσ)) with θ = kt ln p. Every term is ≥ 0, so the sum is ≥ 0; exponentiate.

**Step 3: Numbers.** ζ(1.1) = 10.5844, |ζ(1.1 + 14.134725i)| = 0.3771, |ζ(1.1 + 28.269450i)| = 1.8494. The product 10.5844³ × 0.3771⁴ × 1.8494 is 44.35 ≥ 1.

**Step 4: Why no zero.** Suppose ζ(1 + it) = 0. As σ → 1: ζ(σ)³ grows like (σ − 1)⁻³ (simple pole), |ζ(σ + it)|⁴ ≤ C(σ − 1)⁴ (a zero), and |ζ(σ + 2it)| stays bounded. The product would be at most C′(σ − 1) → 0, against ≥ 1. So there is no such zero.

**Answer:** 3 + 4 cos θ + cos 2θ = 2(1 + cos θ)² ≥ 0; ζ(1.1)³ |ζ(1.1 + it)|⁴ |ζ(1.1 + 2it)| ≈ 44.35 ≥ 1

**Note:** This argument is from 1896 to 1898 (Hadamard, de la Vallée Poussin, Mertens). Step 3 of the 2026 proof uses the same idea in a stronger form: combine with non-negative weights so that nothing can cancel.

#### RH rung: a Mellin transform is a Laplace transform after y = e^u

**Problem.** Substitute y = e^u in the ramp integral ∫[n to ∞] (y/n − 1) y^(−s−1) dy (Re s > 1). Show that it becomes ∫[ln n to ∞] (e^u/n − 1)e^(−su) du, and evaluate it in this form.

**The idea:** Rename y = e^u. Powers of y become exponentials in u, and each exponential has an antiderivative.

**Step 1: Substitute.** y = e^u gives dy = e^u du and y^(−s−1) dy = e^(−(s+1)u)e^u du = e^(−su) du. The limit y = n becomes u = ln n.

**Step 2: Integrate.** ∫[ln n to ∞] ((e^((1−s)u))/n − e^(−su))du = [(e^((1−s)u))/n(1 − s) + (e^(−su))/s][ln n]^∞. At ∞ both terms vanish because |e^((1−s)u)| = e^((1−σ)u) → 0.

**Step 3: Lower limit.** At u = ln n: −(n^(1−s))/n(1 − s) − (n^(−s))/s = n^(−s)(1/(s − 1) − 1/s) = (n^(−s))/s(s − 1). For n = 3, s = 2.5: 0.0171067, the same as before.

**Answer:** ∫[ln n to ∞] (e^u/n − 1)e^(−su) du = (n^(−s))/s(s−1)

**Note:** This is why the book's chapter on the Laplace transform is the right place to read about inverse transforms: the inverse of a Laplace transform is an integral up a vertical line, which is a contour integral, and Perron's formula is that integral for a Dirichlet series.

### Place 9: Characters: The Same Walk with Turned Arrows

Put a root of unity χ(n) in front of each arrow, in a repeating pattern: L(s, χ) = Σ χ(n) n^(−s). Everything said about ζ carries over. GRH: the zeros in the strip are on the line for every such L.

- |χ(n)| ≤ 1, so modulus first gives the same half-plane.
- χ(mn) = χ(m)χ(n), so there is still one geometric series per prime.
- Example mod 4: L(1, χ₄) = 1 − 1/3 + 1/5 − 1/7 + … = π/4. Its first zero is at 1/2 + 6.0209… i.

**Key formula:** L(s,χ) = Σ(n=1 to ∞) χ(n)/(n^s) = Π_p 1/(1 − χ(p) p^(−s)) (ζ is the case of modulus 1)

**In the walk story:** Turn each arrow by a root of unity before adding it. A different walk, the same questions.

**Grows out of:** The values of χ are roots of unity: modulus 1, angles 2πj/k. (from the place "roots")

**Can a MAT 412 student follow it:** you can follow it

#### RH demo: the character mod 4

**Problem.** Let χ₄(n) = 1, 0, −1, 0 for n ≡ 1, 2, 3, 0 (mod 4). (a) Check that χ₄(mn) = χ₄(m)χ₄(n) for m = 3, n = 7. (b) Sum L(1, χ₄) = 1 − 1/3 + 1/5 − 1/7 + … (c) Where does |L(1/2 + it, χ₄)| first touch 0?

**The idea:** The values of χ₄ are 0 and the square roots of 1. Same walk as ζ, with some arrows flipped and some removed.

**Step 1: Multiplicative.** χ₄(3)χ₄(7) = (−1)(−1) = 1 and 21 ≡ 1 (mod 4), so χ₄(21) = 1.

**Step 2: The value at 1.** 1 − 1/3 + 1/5 − … = arctan 1 = π/4 = 0.7853982 (Leibniz).

**Step 3: As a product.** Π[p odd] 1/(1 − χ₄(p)/p) over primes below 10⁵ gives 0.78566: one geometric series per prime again.

**Step 4: Zeros.** |L(1/2 + it, χ₄)| touches 0 first at t = 6.0209489, then at t = 10.2437703.

**Answer:** L(1, χ₄) = π/4; first zeros at 1/2 + 6.0209489 i, 1/2 + 10.2437703 i

**Note:** L(s, χ₄) controls how primes split between 1 mod 4 and 3 mod 4. GRH for Dirichlet L-functions says all such zeros in the strip are on the line. The 2026 proof covers every modulus and every character.

- **Trap:** "GRH" can mean several families. The 2026 proof covers Dirichlet L-functions. It does not cover Dedekind zeta functions, Hecke L-functions or general automorphic L-functions.

## The missing rungs, and what to read next

The map uses a few tools that MAT 412 stops just short of. Each one is stated here once, with the place to read it properly. Their problems are worked under places 5, 8 and 10.

### Rung: Laurent series and residues

Near an isolated singular point z₀ a function has a Laurent series f(z) = Σ(n=−∞ to ∞) cₙ (z − z₀)ⁿ: a power series plus negative powers. A pole of order k means the negative powers stop at (z − z₀)⁻ᵏ; a simple pole is k = 1. The residue is the one coefficient c₋₁. Residue theorem: if f is analytic on and inside a positively oriented simple closed contour C except at finitely many points z_j inside, then ∮_C f(z) dz = 2πi Σ(j) Res(f, z_j).

**In plain words:** It is Corollary 6.3.15 used term by term: around z₀ every power (z − z₀)ⁿ integrates to 0 except n = −1, which gives 2πi. So a loop integral only sees c₋₁. Cauchy's integral formula is the case of a simple pole: the residue of f(z)/(z − z₀) is f(z₀). For zeta: ζ(s) = 1/(s − 1) + γ + … near s = 1, a simple pole with residue 1 (γ = 0.5772… is Euler's constant).

**Where it is used:** Place 7, Zero counter. You can follow it.

**Read it in:** Howell and Mathews, sections 7.3, 7.4 and 8.1 (Chapters 7 and 8, after Test 2).

### Rung: No zeros on the line Re s = 1: the 3-4-1 trick

ζ(1 + it) ≠ 0 for every real t ≠ 0. The proof rests on one inequality: for σ > 1, ζ(σ)³ |ζ(σ + it)|⁴ |ζ(σ + 2it)| ≥ 1, which holds because 3 + 4 cos θ + cos 2θ = 2(1 + cos θ)² ≥ 0.

**In plain words:** Modulus first on the Euler product: ln|ζ(σ + it)| = Σ(p) Σ(k ≥ 1) (cos(kt ln p))/(k p^(kσ)). Combine three heights with weights 3, 4, 1 and every term is a non-negative multiple of 3 + 4 cos θ + cos 2θ. If ζ(1 + it) were 0, then as σ → 1 the pole gives ζ(σ)³ of size (σ − 1)⁻³, the zero gives |ζ(σ + it)|⁴ of size at most (σ − 1)⁴, and the product would tend to 0 instead of staying ≥ 1. This is the key step of the prime number theorem, and the classical ancestor of the positive weights in step 3 of the 2026 proof.

**Where it is used:** Place 8, Prime waves. You can follow it.

**Read it in:** Apostol, Introduction to Analytic Number Theory, chapter 13; Stein and Shakarchi, Complex Analysis, chapter 7.

### Rung: Landau's theorem: with terms ≥ 0 the wall is on the real axis

Let F(s) = Σ aₙ n^(−s) with every aₙ ≥ 0, convergent for Re s > σ_c and no further. Then F is not analytic at the real point s = σ_c. The power-series twin (Pringsheim): if f(z) = Σ aₙ zⁿ has every aₙ ≥ 0 and radius R, then f is not analytic at z = R.

**In plain words:** Why, for power series. Suppose f were analytic at z = R. Re-expand f about a point c with 0 < c < R. By Taylor's theorem the new series converges in a disk that reaches a little past R. Its coefficients f⁽ᵏ⁾(c)/k! are sums of non-negative terms, so at a real x slightly larger than R everything can be regrouped, and the regrouped sum is Σ aₙ xⁿ. The original series would then converge past its own radius. Contradiction. Used backwards: with non-negative terms, if nothing goes wrong on the real axis, nothing goes wrong anywhere on the edge. Step 3 of the 2026 proof is a localized version that needs its bound only on some windows.

**Where it is used:** Place 10, The proof. You can follow most of it.

**Read it in:** Apostol, Introduction to Analytic Number Theory, Theorem 11.13; Montgomery and Vaughan, Multiplicative Number Theory I, Theorem 1.7. Taylor's theorem: Howell and Mathews, Theorem 7.4.

### Rung: Mellin transform and Perron's formula: Laplace after y = e^u

The Mellin transform of g is ∫[1 to ∞] g(y) y^(−s−1) dy. With y = e^u it is the Laplace transform ∫[0 to ∞] g(e^u) e^(−su) du. A Dirichlet series is the transform of its running total: Σ aₙ n^(−s) = s ∫[1 to ∞] A(y) y^(−s−1) dy with A(y) = Σ(n ≤ y) aₙ. Perron's formula inverts it: A(y) = 1/(2πi) ∫[c − i∞ to c + i∞] F(s) y^s/s ds for y not an integer and c to the right of the wall.

**In plain words:** Forward: a sum over n becomes a function of s. Backward: an integral up a vertical line recovers the sum, so the inverse transform is a contour integral. Move that line to the left across the poles of F(s) y^s/s and each pole pays a residue. That is how the explicit formula and the formula for G(y) are found. The ramp integral of step 2 is a Mellin transform done by hand.

**Where it is used:** Place 8, Prime waves. You can follow most of it.

**Read it in:** Howell and Mathews, sections 11.5 and 11.9 (the Laplace transform and its inversion); Apostol, chapter 11 (Perron's formula).

### Rung: The Gamma function

Γ(s) = ∫[0 to ∞] t^(s−1)e^(−t) dt for Re s > 0. Integration by parts gives Γ(s + 1) = s Γ(s), so Γ(n + 1) = n!. Read backwards, Γ(s) = Γ(s + 1)/s continues Γ to the whole plane, with simple poles at s = 0, −1, −2, … and no zeros.

**In plain words:** The factorial made into an analytic function. In ξ(s) = π^(−s/2) Γ(s/2) ζ(s) the factor Γ(s/2) has poles at s = −2, −4, …, while ξ is finite there (by the mirror, ξ(−2k) = ξ(1 + 2k)). So ζ must vanish at those points: that is where the trivial zeros come from. One value worth knowing: Γ(1/2) = √π.

**Where it is used:** Place 5, The mirror. You can follow it.

**Read it in:** Stein and Shakarchi, Complex Analysis, chapter 6.

### Rung: How the mirror is proved (a note)

Let θ(t) = Σ(n=−∞ to ∞) e^(−πn² t) for t > 0. Poisson summation, a tool of Fourier analysis, gives θ(1/t) = √t θ(t). A Mellin transform of θ produces π^(−s/2) Γ(s/2) ζ(s), and the symmetry t ↔ 1/t becomes the mirror s ↔ 1 − s.

**In plain words:** On this map the functional equation stays a given. This note only says where it comes from. The theta identity can be tested on a calculator: θ(1/2) = 1.41950 and √2 θ(2) = 1.41950. The word "theta" in the theta lifts of step 4 is a distant descendant of this function.

**Where it is used:** Place 5, The mirror. Idea only.

**Read it in:** Stein and Shakarchi, Complex Analysis, chapter 6; Edwards, Riemann's Zeta Function, chapter 1.

### Rung: Three more tools, by name: Hadamard, Jensen, Rouché

Hadamard product: an entire function of finite order is, up to an exponential factor, a product of factors (1 − s/ρ) over its zeros ρ. That is why a sum over zeros appears in the explicit formula. Jensen's formula: the size of an analytic function on a circle bounds the number of its zeros inside; it is behind the count N(T). Rouché's theorem: if |g| < |f| on a loop, then f and f + g have the same number of zeros inside.

**In plain words:** Mentions only. None of the three is needed to read this map. Rouché sits next to the zero counter: both come from the argument principle.

**Where it is used:** Place 7, Zero counter. Idea only.

**Read it in:** Rouché: Howell and Mathews, section 8.7. Hadamard and Jensen: Titchmarsh, The Theory of the Riemann Zeta-Function, chapters 2 and 9; Davenport, Multiplicative Number Theory, chapters 11 to 17.

### Read next

- **Stein and Shakarchi, Complex Analysis, chapters 6 and 7.** The Gamma function, zeta and the prime number theorem. The closest to the level of MAT 412.
- **Apostol, Introduction to Analytic Number Theory.** A first course: Dirichlet series (chapter 11), zeta and L-functions (chapter 12), the prime number theorem (chapter 13).
- **Edwards, Riemann’s Zeta Function.** The history, and Riemann’s own paper read line by line.
- **Davenport, Multiplicative Number Theory.** Dirichlet L-functions and the explicit formula.

## The eight new moves

Each one is a course trick in a new costume. The line "Grows out of" names the course trick.

### Trick 17: Disk becomes half-plane

**When you see:** A series in n^(−s) instead of zⁿ.

**Do:** Take the modulus first: |n^(−s)| = n^(−Re s). Compare with the real series Σ |aₙ| n^(−σ). The answer is a half-plane Re s > σ₀.

**Why it works:** |e^w| = e^(Re w) with w = −s ln n, and absolute convergence implies convergence. The ratio test says nothing here (the ratio tends to 1), so compare with the p-series: Σ n^(−σ) converges exactly when σ > 1.

**Cleanest example:** Σ n^(−s): |n^(−s)| = n^(−σ) and Σ n^(−σ) converges for σ > 1. Half-plane Re s > 1.

**The same move in other places:**

- Σ 2^(−ks) is geometric in z = 2^(−s); |z| < 1 means Re s > 0. (RH idea: a geometric series in 2^(−s))
- L(s, χ): |χ(n)| ≤ 1, so the same comparison gives the same half-plane. (RH demo: the character mod 4)
- 1 − 3^(−s) ≠ 0 for Re s > 0, because |3^(−s)| = 3^(−σ) < 1. (RH proof step 1: the extra factors are harmless)
- **Trap:** |n^(−s)| = n^(−σ) needs ln n real. It is the same reason |e^(iy)| = 1 needs y real.
- **Trap:** The half-plane of absolute convergence can be smaller than the region where the series converges: η(s) converges for Re s > 0 but absolutely only for Re s > 1.

**Grows out of:** Take the modulus first; Ratio test gives the radius. Course: take the modulus of cₙ zⁿ and the test only sees |z|, so the region is a disk. Here the modulus of aₙ n^(−s) only sees Re s, so the region is a half-plane.

### Trick 18: Log-derivative: zeros become simple poles

**When you see:** You want to find or count the zeros of f.

**Do:** Look at f′/f. A zero of order k becomes a simple pole with residue k; a pole of order k gives −k. Then 1/(2πi) ∮ f′/f dz is a count.

**Why it works:** Near a zero, f(z) = (z − z₀)ᵏ g(z) with g(z₀) ≠ 0. Then f′/f = k/(z − z₀) + g′/g, and g′/g is analytic near z₀. Deform the loop to small circles and use ∮ dz/(z − z₀) = 2πi.

**Cleanest example:** f(z) = z²(z − 3) on |z| = 2: f′/f = 2/z + 1/(z − 3). Only 0 is inside, so the count is 2.

**The same move in other places:**

- ζ′/ζ around a box in the critical strip counts the zeros of ζ in the box. (RH demo: count the zeros of ζ in a box)
- −ζ′/ζ = Σ Λ(n) n^(−s): the Euler product makes the log-derivative a sum over prime powers. Its poles are the zeros, and each gives a wave in ψ(x). (RH demo: rebuild the prime staircase from zeros)
- The ramp transform turns the smoothed prime sum into −(ζ′/ζ) (s) · 1/s(s−1). (RH proof step 2: one ramp transforms to one arrow)
- **Trap:** The loop must not pass through a zero or a pole of f.
- **Trap:** Zeros are counted with multiplicity: a double zero counts 2.

**Grows out of:** Loop value: 0, or 2πi f⁽ⁿ⁾(z₀)/n!. Course: a loop integral is decided by the bad points inside. Here you manufacture the bad points: every zero of f becomes a simple pole of f′/f, so the loop check counts zeros.

### Trick 19: Same function, new formula

**When you see:** A series stops converging but the function looks fine beyond the edge.

**Do:** Find another formula that agrees with the series where both work. Use it where the series fails. There is only one analytic function that can do that.

**Why it works:** Identity theorem (book: Corollary 7.10, beyond Test 2): two analytic functions on a domain that agree on a small disk agree everywhere on the domain. So a continuation, if it exists, is unique.

**Cleanest example:** ζ(s) = η(s)/(1 − 2^(1−s)) with η(s) = 1 − 2^(−s) + 3^(−s) − … gives ζ(1/2) = −1.4603545…, where Σ n^(−1/2) diverges.

**The same move in other places:**

- Subtract the spiral: Σ(n ≤ N) n^(−s) − (N^(1−s))/(1−s) tends to ζ(s) for 0 < Re s < 1. (RH demo: the walk that never closes)
- Σ 2^(−ks) converges for Re s > 0; 1/(1 − 2^(−s)) makes sense everywhere except at its poles. (RH idea: a geometric series in 2^(−s))
- **Trap:** ζ(−1) = −1/12 does not mean 1 + 2 + 3 + … = −1/12. The series formula is not valid at s = −1; the continued function is.

**Grows out of:** Geometric series in disguise; Compare the distance with the radius. Course: Σ zⁿ = 1/(1−z) inside the disk, and the disk stops at the nearest bad point. Here you keep the right-hand side and walk past the edge of the disk.

### Trick 20: Mirror

**When you see:** A symmetry s ↔ 1 − s (or s ↔ s̄).

**Do:** Use the symmetry to move the question to the side where you have a good formula. Prove it on the right half, get the left half free.

**Why it works:** ξ(s) = ξ(1 − s) and ξ(s̄) = conj(ξ(s)). The factor π^(−s/2)Γ(s/2) has no zeros, so in the strip the zeros of ξ are the zeros of ζ: if ρ is one, so are 1 − ρ, conj(ρ) and 1 − conj(ρ).

**Cleanest example:** ξ(0.3 + 7i) = ξ(0.7 − 7i) = −0.0061331 + 0.0007886i.

**The same move in other places:**

- A zero with Re ρ < 1/2 has the mirror image 1 − conj(ρ) with real part > 1/2. So an empty right half means an empty left half. (RH idea: a zero off the line comes in fours)
- Step 1 of the 2026 proof is this move, done for every Dirichlet L-function. (RH proof step 1: the extra factors are harmless)
- **Trap:** The mirror is through the point 1/2, not through the imaginary axis: s ↦ 1 − s.
- **Trap:** The functional equation itself is beyond MAT 412. Use it as a given.

**Grows out of:** Match modulus and angle. Course: two complex numbers are equal when modulus and angle match, and conjugation mirrors the plane. Here a function has a mirror symmetry, and a zero on one side must match a zero on the other.

### Trick 21: Growth of a function = position of the poles of its transform

**When you see:** You know how fast g(y) grows and want the poles of ∫[1 to ∞] g(y) y^(−s−1) dy, or the reverse.

**Do:** |g(y)| ≤ C y^θ makes the transform converge for Re s > θ: no poles there. A pole at ρ forces |g(y)| to exceed y^(Re ρ − ε) for some arbitrarily large y (not for every y).

**Why it works:** Modulus first: |y^(−s−1)| = y^(−σ−1), and ∫[1 to ∞] y^(θ − σ − 1) dy converges exactly when σ > θ. It is the half-plane trick for an integral instead of a sum.

**Cleanest example:** 1/(d − z) = Σ zᵏ/dᵏ⁺¹: coefficients of size d⁻ᵏ mean the bad point is at distance d.

**The same move in other places:**

- A zero ρ adds a wave of size x^(Re ρ) to ψ(x). Zeros on the line mean waves of size √x. (RH demo: rebuild the prime staircase from zeros)
- If every zero is on the line, |G(y) − ln 2π| ≤ 0.0462√y. (RH proof step 2: compute the statistic G(y))
- |π(x) − li(x)| stays below √x ln x/(8π) in the table. (RH demo: π(x) against li(x))
- **Trap:** The proof needs the hard direction with weak hypotheses: only an upper bound, and only on some windows. That is what step 3 supplies.

**Grows out of:** Compare the distance with the radius. Course: the size of the coefficients cₙ sets the radius, and the radius is the distance to the nearest bad point. Here the size of g(y) sets a half-plane, and its edge is where the first pole of the transform sits.

### Trick 22: Positive terms cannot cancel

**When you see:** A series or integral whose coefficients are all ≥ 0.

**Do:** Look on the real axis. There every term points the same way, so the first singularity is on the real axis (Landau's theorem for Dirichlet series; Pringsheim's for power series).

**Why it works:** |Σ aₙ zⁿ| ≤ Σ aₙ |z|ⁿ with equality at z = |z| when all aₙ ≥ 0. If the function stayed analytic at the real point of the edge, the series would converge past the edge.

**Cleanest example:** Σ zⁿ has all coefficients 1 ≥ 0 and radius 1. Its bad point is at z = 1, on the positive real axis.

**The same move in other places:**

- Σ n^(−s) has positive coefficients. Its wall is at the real point s = 1: the harmonic series. (RH demo: partial sums of ζ(2) against π²/6)
- Step 3: combine characters with positive weights. Each one contributes a non-negative multiple of the same number −1/ρ(ρ − 1), so the contributions add and the pole at ρ cannot cancel. (RH proof step 3: a high derivative looks through a window)
- The classical ancestor: 3 + 4 cos θ + cos 2θ = 2(1 + cos θ)² ≥ 0 shows ζ has no zero on Re s = 1. (RH rung: no zeros on Re s = 1 (the 3-4-1 trick))
- **Trap:** With signs or complex coefficients the first singularity can be anywhere on the edge.

**Grows out of:** Triangle inequality to bound. Course: the triangle inequality is an equality when all the arrows point the same way. Here that case is forced: with terms ≥ 0 the worst point is on the positive real axis, where nothing cancels.

### Trick 23: Balance two errors

**When you see:** An error of the form x/m + m with a free parameter m.

**Do:** One term falls as m grows, the other rises. Set them equal: m = √x, total 2√x.

**Why it works:** AM-GM: x/m + m ≥ 2√(x/m · m) = 2√x, with equality when x/m = m. Or calculus: the derivative −x/m² + 1 is 0 at m = √x. In the proof the write-ups list further error terms (one gives x/m + m + xm/k + k/n²); x/m + m is the pair that sets the exponent.

**Cleanest example:** x = 10⁶: m = 100 gives 10100, m = 1000 gives 2000, m = 10⁴ gives 10100.

**The same move in other places:**

- Liouville: the bound M/R gets better as R grows, so let R → ∞. There only one term depends on the free letter.
- Reported for step 4: gains grow like m, costs like m²; the best m is about √x and the exponent 1/2 of RH is this balance point. (RH proof step 4: why 1/2 — balance x/m + m)
- **Trap:** The balance explains where an exponent 1/2 can come from. It does not prove the bound: both terms have to be established first.

**Grows out of:** Bound, then multiply (ML). Course: when you may choose a letter (the radius R in an ML bound, the N in an ε-N proof), choose it to make the bound best. Here the choice is the length m of a chain.

### Trick 24: Measure one thing two ways

**When you see:** An object you can bound from below one way and from above another way.

**Do:** Write both. The unknown middle cancels, and what is left is an inequality between things you can compute.

**Why it works:** If A ≤ Q and Q ≤ B then A ≤ B, whatever Q is. The art is choosing Q so that both sides are computable and the inequality says something.

**Cleanest example:** Cauchy's inequality: f′(z₀) = 1/(2πi) ∮ f(z)/(z − z₀)² dz exactly, and ≤ M/R by ML. Two measurements of one number.

**The same move in other places:**

- Count the zeros of z²(z − 3) inside |z| = 2 by factoring, then by the loop integral. Both give 2. (RH idea: count the zeros of a polynomial with a loop)
- ζ(2) as a sum over integers and as a product over primes. (RH demo: build π²/6 out of primes)
- Reported for step 4: one lattice measured at the primes (divisibility) and at infinity (size), linked by the product formula.
- **Trap:** Step 4 of the 2026 proof is this shape, but the objects are research level. Nobody has yet published a checked human account of it.

**Grows out of:** Bound, then multiply (ML). Course: Liouville's theorem measures f′(z₀) exactly (Cauchy's formula) and from above (ML). Comparing the two gives the result. Here the object measured twice is arithmetic.

## The 2026 proof in four steps

### Place 10: The 2026 Proof in Four Steps

As publicly reconstructed: (1) the mirror reduces everything to Re s > 1/2; (2) a smoothed prime sum G(y) has a transform whose poles are the zeros; (3) a one-sided bound on G on some windows pushes those poles away; (4) an arithmetic squeeze supplies the bound, with x/m + m balanced at m = √x. The four steps are this site's grouping of the public readings.

- Steps 1 to 3 are complex analysis in the style of this course: modulus first, an antiderivative, Taylor coefficients, Cauchy's inequalities.
- Step 4 is research-level arithmetic geometry. Only the balance x/m + m ≥ 2√x is within reach.
- Lean checked all of it. People have not yet explained step 4.

**Key formula:** ∫[n to ∞] (y/n − 1) y^(−s−1) dy = (n^(−s))/s(s−1) (step 2: one ramp transforms to one arrow)

**Key formula:** x/m + m ≥ 2√x, equality at m = √x (step 4: where the 1/2 comes from)

**In the walk story:** Show that no spiral left of the wall and right of the line can be centred on home.

**Grows out of:** Cauchy’s inequalities bound Taylor coefficients; small coefficients mean no nearby bad point. (from the place "liouville") Radius of convergence = distance to the nearest bad point, read backwards. (from the place "disk")

**Can a MAT 412 student follow it:** you can follow most of it

**What is proved:** For every Dirichlet character χ, the zeros of L(s, χ) with 0 < Re s < 1 have Re s = 1/2. The case of the trivial character is the Riemann Hypothesis for ζ.

**The chain:** Mirror: it is enough to clear Re s > 1/2. Transform: a smoothed prime sum G has a transform whose poles are the zeros. Landau: an upper bound G(x) ≤ x^(1/2 + small) on some long windows leaves no room for a pole with Re s > 1/2. Squeeze: arithmetic geometry supplies that bound, with an error whose leading pair x/m + m is balanced at m ≈ √x.

**Note:** This outline is a reconstruction. The author has published the Lean code and a short note, not a written proof. The outline below follows third-party readings of the code. The four steps are this site’s grouping; the readings use between 8 and 20 steps, agree on the overall shape and disagree on details. Lean has checked the whole proof. No person has yet published a checked account of step 4.

### Proof format 11: RH proof step 1: reflect, so only Re s > 1/2 needs clearing

**When:** A function has a mirror symmetry s ↔ 1 − s and you want to show its zeros lie on the mirror line.

**The idea:** A zero left of the line has a mirror image right of the line. So an empty right side means an empty left side. Characters that are not primitive only add factors 1 − χ(p)p^(−s), which have no zeros for Re s > 0.

**The format to memorize:**

Step 1: Strip the extra factors. L(s, χ) = L(s, ψ) · Π[p | N](1 − ψ(p)p^(−s)) with ψ primitive, and |ψ(p)p^(−s)| ≤ p^(−σ) < 1 for σ > 0. **Why:** A number of modulus less than 1 is not 1, so no factor vanishes: same zeros for Re s > 0. [e^z in polar form, Theorem 5.1.2(2) and (3); Modulus is multiplicative; Dirichlet characters and L-functions (GRH)]

Step 2: Mirror. The completed function satisfies Λ(s, ψ) = W Λ(1 − s, conj(ψ)) with |W| = 1. **Why:** The functional equation. Taken as given: its proof is beyond this course. [The mirror: functional equation and the critical strip]

Step 3: Move a zero across. If L(ρ, ψ) = 0 with 0 < Re ρ < 1/2, then L(1 − ρ, conj(ψ)) = 0 and Re(1 − ρ) > 1/2. **Why:** The completing factor is finite and not zero in the strip, so both sides vanish together. [The mirror: functional equation and the critical strip; Inequality rules]

Step 4: Conclude by the contrapositive. No zeros with Re s > 1/2 for every primitive character implies every zero in the strip has Re s = 1/2. **Why:** If "left of the line" forces "right of the line", then "nothing right" forces "nothing left". [Contrapositive and contradiction; Proof step 1: clear only the right half]

- **Trap:** The mirror image of a zero of L(s, ψ) is a zero of L(s, conj(ψ)), the conjugate character. That is why the right half must be cleared for every primitive character, not one at a time.

**Worked example:** RH proof step 1: the extra factors are harmless. **More practice:** RH idea: a zero off the line comes in fours.

**What the step establishes:** It is enough to prove: for every primitive character ψ, L(s, ψ) ≠ 0 whenever Re s > 1/2.

**Course tools it rests on:** e^z in polar form; Modulus is multiplicative; Conjugate; Contrapositive and contradiction; Inequality rules. Tricks: Take the modulus first; Match modulus and angle; Reversible steps (monotone exp and ln).

**What you can verify:** 1 − 3^(−s) ≠ 0 for Re s > 0; its zeros are on Re s = 0. A zero of ζ off the line would come in a set of four. ξ(0.3 + 7i) = ξ(0.7 − 7i) numerically.

**Beyond this course:** The functional equation (Riemann for ζ, Hecke for characters) uses a theta function, the Gamma function and Fourier analysis (see the rungs "The Gamma function" and "How the mirror is proved"). Here it is a given. The definitions of primitive character and conductor are number theory, not complex analysis.

**Status:** classical mathematics; you can follow it [NASG, ZH]

### Proof format 12: RH proof step 2: a smoothed prime sum whose transform has poles at the zeros

**When:** You want to turn "where are the zeros of L" into "how big is a sum over primes".

**The idea:** Count prime powers up to y with a ramp weight (y/n − 1) instead of a hard cut-off. One ramp transforms to n^(−s)/(s(s−1)). Adding over n gives −(L′/L) (s) · 1/s(s−1), whose poles are the zeros of L. So the size of the prime sum and the position of the zeros are tied together.

**The format to memorize:**

Step 1: Transform one ramp. ∫[n to ∞] (y/n − 1) y^(−s−1) dy = (n^(−s))/s(s−1) for Re s > 1. **Why:** Two powers of y, two antiderivatives; the upper limit vanishes because |y^(1−s)| = y^(1−σ). [Antiderivatives in t, Equations 6.1.8 and 6.1.9; e^z in polar form, Theorem 5.1.2(2) and (3); RH proof step 2: one ramp transforms to one arrow]

Step 2: Add over prime powers. Σ(n) Λ(n) n^(−s) = −ζ′(s)/ζ(s), from the logarithm of the Euler product. **Why:** log of a product is a sum of logs; differentiate one geometric series per prime. [Euler product: one geometric series per prime; Log of a product, Theorem 5.2.6; Geometric series, Theorem 4.3.1, Corollary 4.3.2]

Step 3: Read the poles. −(ζ′/ζ) (s) · 1/s(s−1) has a simple pole at each zero ρ of ζ; the subtracted term y(ln y − 1 − γ) removes the pole at s = 1. **Why:** A zero of order k of f is a simple pole of f′/f with residue k. [Counting zeros with a loop; The model loop integrals, Corollary 6.3.15]

Step 4: Read it backwards. Each pole ρ contributes a term −y^ρ/ρ(ρ−1) to G(y), of size y^(Re ρ). **Why:** Moving the contour of the inverse transform across a pole costs one residue; |y^ρ| = y^(Re ρ). [The explicit formula: each zero is a wave in the primes; Deformation of contour, Theorem 6.3.12; e^z in polar form, Theorem 5.1.2(2) and (3)]

- **Trap:** Expositions differ in the exact weight: a ramp (y/n − 1) in two of them, a sharp cut-off with weight (1/n − 1/y) in a third. The idea is the same.
- **Trap:** For a character χ the sum uses Λ(n)χ(n) and the correction term changes; the mechanism does not.

**Worked example:** RH proof step 2: one ramp transforms to one arrow. **More practice:** RH proof step 2: compute the statistic G(y).

**What the step establishes:** With G(y) = Σ(n ≤ y) Λ(n)(y/n − 1) − y(ln y − 1 − γ): the transform ∫[1 to ∞] G(y) y^(−s−1) dy continues to Re s > 0 with simple poles exactly at the zeros ρ of ζ, and G(y) = ln 2π − Σ(ρ) y^ρ/ρ(ρ − 1) + O(y⁻²).

**Course tools it rests on:** Integral of f(t) = u + iv; Antiderivatives in t; e^z in polar form; Geometric series; Log of a product; The model loop integrals; Deformation of contour. Tricks: Antiderivative beats path; Peel with exp(a + b) = exp(a) exp(b); Take the modulus first; Loop value: 0, or 2πi f⁽ⁿ⁾(z₀)/n!.

**What you can verify:** The ramp integral, by hand, and numerically for n = 3, s = 2.5: 0.0171067. G(10) = 1.8608 by hand; G(y) stays within 0.0462√y of ln 2π at y = 10, 100, 1000, 10⁴. The zeros rebuild a prime count: ψ(100.5) from 200 pairs of zeros.

**Beyond this course:** Residues and the residue theorem are Chapter 8, after Test 2 (see the rung "Laurent series and residues"). The transform is a Mellin transform, and reading it backwards is Perron's formula (see the rung "Mellin and Perron"). Justifying the contour shift needs growth bounds on ζ′/ζ in vertical strips. The continuation of ζ itself is taken as given.

**Status:** classical mathematics; you can follow most of it [NASG, ZH, SLJ]

### Proof format 13: RH proof step 3: a one-sided bound on some windows pushes the poles away

**When:** You have only an upper bound on a function, only on some stretches, and you want to show its transform has no pole in a region.

**The idea:** Three moves. Combine characters with positive weights (the g of a complex character is complex-valued, and an upper bound needs a real function). Each character then contributes a non-negative multiple of the same number −1/ρ(ρ − 1) at a zero ρ, so the contributions add: nothing cancels. The k-th Taylor coefficient of the transform averages g against a bump centred at k/β with relative width about k^(−1/2), so a high coefficient only sees one window. A bound on the window bounds the coefficient; a pole too close would make the coefficients too big. Contradiction.

**The format to memorize:**

Step 1: Suppose a zero ρ with Re ρ > 1/2. Choose θ with 1/2 < θ < Re ρ, then ε with 1/2 + 9ε ≤ θ. **Why:** Proof by contradiction. The order matters: first the zero, then θ, then ε. [Contrapositive and contradiction; Inequality rules]

Step 2: Positive weights. In G_ψ each character contributes a non-negative multiple of the same number −1/ρ(ρ − 1) to the residue at ρ, so the contributions add and the pole at ρ cannot cancel. **Why:** Non-negative multiples of one complex number all point the same way: the equality case of the triangle inequality. Characters are combined at all because an upper bound needs a real-valued function. [Triangle inequality, Theorem 1.3.8; Laurent series and residues; Landau's theorem: with terms ≥ 0 the wall is on the real axis]

Step 3: Localize. ((−1)ᵏ/k!) ĝ⁽ᵏ⁾(s) = ∫[0 to ∞] g(u) (uᵏ/k!) e^(−su) du, and the weight is a bump at u = k/β of relative width about k^(−1/2). Choose k so the bump sits in the window. **Why:** Differentiating e^(−su) k times in s brings down (−u)^k. The peak is where the derivative of u^k e^(−βu) is zero. [The coefficients are the derivatives, Theorem 4.4.7(3); RH proof step 3: a high derivative looks through a window]

Step 4: Bound the coefficients. The window bound g ≤ e^(θu) gives Taylor coefficients of size at most about (β − θ)⁻ᵏ. **Why:** Bound the integrand, then integrate: the same shape as an ML estimate. [ML inequality, Theorem 6.2.19; Cauchy’s inequality, Cauchy’s inequalities (lecture, proof of Liouville)]

Step 5: Contradiction. A pole at distance d < β − θ from s forces coefficients of size about d⁻ᵏ, larger than (β − θ)⁻ᵏ for large k. So there is no such zero. **Why:** Radius of convergence = distance to the nearest bad point, read backwards. [Radius of convergence, Theorems 4.4.1 and 4.4.3; Radius and the nearest singular point, Class note after Theorem 4.4.7 (ρ cannot be larger than the distance; it turns out equal); RH proof step 3: coefficients know where the pole is]

- **Trap:** The bound is one-sided (only G ≤ …) and holds only on some windows. The classical Landau theorem needs more. Making do with less is the point of this step.
- **Trap:** The constants (9ε, the window [Y, Y^(3/2)], the weights) come from one AI-assisted guide to the Lean code. Another write-up has different constants. Treat them as illustrative.
- **Trap:** There is a second route to this step. The AI-written account hosted by Rubinstein also derives the window criterion from the Kaczorowski-Pintz theorem on sign changes.

**Worked example:** RH proof step 3: coefficients know where the pole is. **More practice:** RH proof step 3: a high derivative looks through a window.

**What the step establishes:** Combine the G of the characters in a family with positive weights into G_ψ. Suppose that for every small ε > 0 there are arbitrarily large Y with G_ψ(x) ≤ x^(1/2 + 9ε) for all x in [Y, Y^(3/2)]. Then L(s, ψ) has no zero with Re s > 1/2.

**Course tools it rests on:** The coefficients are the derivatives; Radius of convergence; Radius and the nearest singular point; Cauchy’s inequality; Liouville’s theorem; ML inequality; Triangle inequality; Contrapositive and contradiction. Tricks: Compare the distance with the radius; Ratio test gives the radius; Bound, then multiply (ML); Triangle inequality to bound.

**What you can verify:** 1/(d − z) has coefficients d⁻ᵏ⁻¹ and radius d; coefficients bounded by Cr⁻ᵏ mean no bad point within r. The bump uᵏ e^(−βu)/k! peaks at k/β with relative width 1/√(k+1).

**Beyond this course:** Making "about" precise: the two-sided size of the coefficients near a pole, how the one-sided bound controls the integral (it uses |g| + g = 2 max(g, 0)), and uniformity in k. The Laplace transform is Chapter 11 of the book. The idea is Liouville-style; the bookkeeping is graduate analytic number theory. The classical theorem behind it is Landau's theorem (see the rung "Landau's theorem").

**Status:** reconstructed from the Lean code by third parties, not refereed; you can follow most of it [NASG, ZH, SLJ, RUBZ, WP]

### Proof format 14: RH proof step 4: the bound, from theta lifts and a balance at √x

**When:** A bound has to come from outside analysis: from arithmetic.

**The idea:** Reported outline. Build an arithmetic object using a chain of m theta lifts. Measure it at the primes (how divisible it is, which is a weighted prime sum like G) and at infinity (how big it is). The product formula links the two measurements and leaves an error whose leading pair has the shape x/m + m. Choose m ≈ √x.

**The format to memorize:**

Step 1: Build. A lattice of automorphic forms over a CM field, using a chain of m theta lifts between unitary groups. (Modelled on Stepanov's method for curves over finite fields, where the chain plays the part of "vanishing to order m".) **Why:** Reported by third-party readings of the Lean code. Research level; not explained here. [Proof step 4: where the bound comes from]

Step 2: Measure twice. At the finite primes each lift adds divisibility, and the total is a weighted prime sum. At infinity the sizes of periods give the other side. The product formula (or a slope inequality) links them. **Why:** If A ≤ Q and Q ≤ B then A ≤ B: an inequality between two computable things. An ML bound has the same shape. [Proof step 4: where the bound comes from; ML inequality, Theorem 6.2.19]

Step 3: Balance. The comparison leaves an error with a pair of terms x/m + m. Take m ≈ √x: that pair is about 2√x. **Why:** One term falls with m, one rises; they are equal at m = √x. This is where the 1/2 of RH comes from. The write-ups list further error terms (one gives x/m + m + xm/k + k/n²); x/m + m is the pair that sets the exponent, provided the others are no larger. [Inequality rules; RH proof step 4: why 1/2 — balance x/m + m]

Step 4: Hand over. The result is G_ψ(x) ≤ x^(1/2 + 9ε) on the windows where the arithmetic costs are under control. Step 3 turns that into "no zero with Re s > 1/2". **Why:** The costs (denominators) are reported to be controlled only on some windows, which is why step 3 was built to need no more. [Proof step 3: a one-sided bound on some windows is enough]

- **Trap:** A MAT 412 student cannot follow this step, and as of 1 December 2026 no person has published a checked account of it. Lean has checked it.
- **Trap:** Every public description was read out of the Lean code by other people, mostly with AI help, and each author says it is unverified. Names inside the code are not checked for meaning.
- **Trap:** The write-ups disagree on details. The main term: one says it is computed (Chowla-Selberg formula), one says it cancels, and a third writes it out explicitly but rests the match on inputs quoted from Lean. The constants differ too.
- **Trap:** "Four steps" is this site's grouping. The sources split the argument into 8 to 20 steps.

**Worked example:** RH proof step 4: why 1/2 — balance x/m + m.

**What the step establishes:** For each primitive ψ and small ε, there are arbitrarily large Y with G_ψ(x) ≤ x^(1/2 + 9ε) on [Y, Y^(3/2)]. This is the hypothesis of step 3.

**Course tools it rests on:** Inequality rules; ML inequality. Tricks: Bound, then multiply (ML); Rename the messy part.

**What you can verify:** minₘ (x/m + m) = 2√x at m = √x; at x = 10⁶: 10100, 2000, 10100.

**Beyond this course:** Almost all of it: automorphic forms on unitary groups, theta lifts, CM fields, Galois representations, Iwasawa theory (reported: Ferrero-Washington, Euler systems), Arakelov geometry and slope inequalities. This is the frontier of number theory. One expert's first read was that it draws on much of the last fifty years of the subject.

**Status:** reconstructed from the Lean code by third parties, not refereed; beyond this course [NASG, ZH, SLJ, VIN, RUBZ, ETO, WP]

### Problems for the four steps

#### RH proof step 1: the extra factors are harmless

**Problem.** Show that 1 − 3^(−s) ≠ 0 whenever Re s > 0. Where are its zeros? Why does this let the proof work with primitive characters only?

**The idea:** A number of modulus less than 1 cannot equal 1. Take the modulus of 3^(−s) first.

**Step 1: Modulus first.** |3^(−s)| = 3^(−σ). If σ > 0 this is less than 1.

**Step 2: Cannot be 1.** 1 − 3^(−s) = 0 would need 3^(−s) = 1, which has modulus 1. So there is no zero with Re s > 0. The same holds for 1 − χ(p)p^(−s), since |χ(p)| ≤ 1.

**Step 3: Where the zeros are.** e^(−s ln 3) = 1 gives −s ln 3 = 2πi k: s = (2πi k)/(ln 3), on the line Re s = 0, spaced 5.7192 apart.

**Step 4: Why it matters.** A non-primitive L(s, χ) is a primitive one times finitely many such factors. For Re s > 0 the factors are never 0, so the two have the same zeros there.

**Answer:** |3^(−s)| = 3^(−σ) < 1 ⇒ 1 − 3^(−s) ≠ 0 (Re s > 0); zeros at s = (2πi k)/(ln 3)

#### RH proof step 2: one ramp transforms to one arrow

**Problem.** For a positive integer n and Re s > 1, show that ∫[n to ∞] (y/n − 1) y^(−s−1) dy = (n^(−s))/s(s−1). Check it numerically for n = 3, s = 2.5.

**The idea:** Multiply out: two powers of y. Each has an antiderivative, and the upper limit vanishes because Re s > 1.

**Step 1: Multiply out.** (y/n − 1) y^(−s−1) = (y^(−s))/n − y^(−s−1).

**Step 2: Antiderivatives.** ∫ y^(−s) dy = (y^(1−s))/(1−s) and ∫ y^(−s−1) dy = (y^(−s))/(−s).

**Step 3: Limits.** At y → ∞ both vanish: |y^(1−s)| = y^(1−σ) → 0 since σ > 1. At y = n: −1/n · (n^(1−s))/(1−s) − (n^(−s))/s = n^(−s)(1/(s−1) − 1/s).

**Step 4: Combine.** 1/(s−1) − 1/s = 1/s(s−1). Result: (n^(−s))/s(s−1). For n = 3, s = 2.5: (3^(−2.5))/3.75 = 0.0171067.

**Answer:** ∫[n to ∞] (y/n − 1) y^(−s−1) dy = (n^(−s))/s(s−1)

**Note:** Weight each prime power n by Λ(n) and add: the smoothed prime sum transforms to 1/s(s−1) Σ Λ(n) n^(−s) = −ζ′(s)/ζ(s) · 1/s(s−1). Its poles in the strip are the zeros of ζ.

#### RH proof step 2: compute the statistic G(y)

**Problem.** Let Λ(n) = ln p if n = pᵏ and 0 otherwise, and G(y) = Σ(n ≤ y) Λ(n)(y/n − 1) − y(ln y − 1 − γ) with γ = 0.5772157. Compute G(10) by hand. Then (by machine) G(100), G(1000), G(10⁴), and compare |G(y) − ln 2π|/√y with 0.0462.

**The idea:** A prime count with a ramp weight instead of a hard cut-off. If every zero is on the line, G stays within 0.0462√y of ln 2π.

**Step 1: By hand at y = 10.** Prime powers up to 10: 2, 3, 4, 5, 7, 8, 9 with Λ = ln 2, ln 3, ln 2, ln 5, ln 7, ln 2, ln 3. Σ Λ(n)(10/n − 1) = 9.1145. Subtract 10(ln 10 − 1 − γ) = 7.2537: G(10) = 1.8608.

**Step 2: By machine.** G(100) = 1.7217, G(1000) = 1.5309, G(10⁴) = 1.7493. Compare ln 2π = 1.8379.

**Step 3: Scale by √y.** |G(y) − ln 2π|/√y = 0.0072, 0.0116, 0.0097, 0.0009. All below 0.0462.

**Step 4: Where 0.0462 comes from.** G(y) = ln 2π − Σ(ρ) y^ρ/ρ(ρ − 1) + O(y⁻²). If every Re ρ = 1/2, then |y^ρ| = √y and Σ(ρ) 1/|ρ(ρ−1)| = 2 + γ − ln 4π = 0.04619.

**Answer:** G(10) = 1.8608, G(100) = 1.7217, G(1000) = 1.5309, G(10⁴) = 1.7493; ln 2π = 1.8379

**Note:** The proof runs this backwards. It bounds G from above (on some windows) and concludes that no zero has real part > 1/2. Expositions differ in the exact weight; the idea is the same.

#### RH proof step 3: coefficients know where the pole is

**Problem.** Expand f(z) = 1/(d − z) (with d > 0) in powers of z. How big is the k-th coefficient, and what is the radius of convergence? Now run it backwards: if a function has Taylor coefficients with |cₖ| ≤ C r⁻ᵏ for all k, what can you say about its bad points?

**The idea:** Geometric series. Coefficients of size d^(−k) and a bad point at distance d are the same fact read in two directions.

**Step 1: Geometric series.** 1/(d − z) = 1/d · 1/(1 − z/d) = Σ(k ≥ 0) zᵏ/dᵏ⁺¹ for |z| < d.

**Step 2: Read the size.** cₖ = d⁻ᵏ⁻¹. The ratio |cₖ/cₖ₊₁| = d, so the radius is d: the distance to the bad point z = d.

**Step 3: Backwards.** If |cₖ| ≤ C r⁻ᵏ then Σ cₖ zᵏ converges for |z| < r (compare with a geometric series). So the function is analytic in |z| < r: no bad point is closer than r.

**Step 4: The contradiction pattern.** A simple pole at distance d < r would force coefficients of size about d⁻ᵏ, which beats C r⁻ᵏ for large k. So small coefficients push the poles away.

**Answer:** 1/(d − z) = Σ(k=0 to ∞) zᵏ/dᵏ⁺¹, |cₖ| ≤ C r⁻ᵏ ⇒ no bad point in |z| < r

**Note:** Step 3 of the proof does this for the transform of G. A bound on G gives a bound on the Taylor coefficients of its transform at a point s. A zero of L too close to s would be a pole of the transform and would break the bound.

#### RH proof step 3: a high derivative looks through a window

**Problem.** The k-th Taylor coefficient of a transform ĝ(s) = ∫[0 to ∞] g(u) e^(−su) du is, up to sign, ∫[0 to ∞] g(u) wₖ(u) du with weight wₖ(u) = (uᵏ e^(−βu))/k!. For β = 2, find where wₖ peaks. Then compute its mean and its relative width (standard deviation over mean) for k = 10, 100, 1000.

**The idea:** Differentiate the weight to find its peak. The weight is a bump that gets relatively narrower as k grows, so a high coefficient only sees g near u = k/β.

**Step 1: Why this weight.** Differentiating e^(−su) k times in s brings down (−u)ᵏ. So ((−1)ᵏ/k!) ĝ⁽ᵏ⁾(s) = ∫[0 to ∞] g(u) (uᵏ/k!) e^(−su) du.

**Step 2: Peak.** d/du (uᵏ e^(−βu)) = uᵏ⁻¹e^(−βu)(k − βu) = 0 at u = k/β. For β = 2: u = 5, 50, 500.

**Step 3: Mean and width.** Using ∫[0 to ∞] u^j e^(−βu) du = j!/(β^(j+1)): the mean is (k+1)/β and the relative width is 1/(√(k+1)): 0.3015, 0.0995, 0.0316.

**Step 4: Read it.** Width over centre shrinks like k^(−1/2). Choose k and the bump sits inside any window you like. A bound on g inside the window is then enough to bound the k-th coefficient.

**Answer:** peak at u = k/β, mean (k+1)/β, width/(mean) = 1/(√(k+1))

**Note:** This is why the proof can live with a bound that holds only on some windows [Y, Y^(3/2)]: high derivatives localize. The exponents come from one AI-assisted reading of the Lean code; other readings use different constants.

#### RH proof step 4: why 1/2 — balance x/m + m

**Problem.** For x > 0, minimize E(m) = x/m + m over m > 0. Evaluate E at m = 100, 1000, 10⁴ for x = 10⁶. What power of x is the minimum?

**The idea:** One term falls as m grows, the other rises. The best m makes them equal.

**Step 1: Try values.** x = 10⁶: E(100) = 10100, E(1000) = 2000, E(10⁴) = 10100.

**Step 2: Calculus.** E′(m) = −x/m² + 1 = 0 at m = √x, and E′′ = 2x/m³ > 0: a minimum.

**Step 3: Or an inequality.** (√(x/m) − √m)² ≥ 0 expands to x/m + m ≥ 2√x, with equality when x/m = m.

**Step 4: Read the exponent.** min E = 2√x = 2x^(1/2). The exponent 1/2 appears because the two costs trade off evenly.

**Answer:** min[m > 0](x/m + m) = 2√x at m = √x

**Note:** In the reconstructions of the proof, m is the length of a chain of theta lifts and the bound on the smoothed prime sum has an error whose leading pair has this shape. The write-ups list further error terms (one gives x/m + m + xm/k + k/n²); x/m + m is the pair that sets the exponent. Choosing m ≈ √x gives x^(1/2), the exponent that step 3 needs. This is the one part of step 4 a MAT 412 student can check; the reason the error has this shape is research-level arithmetic geometry.

#### RH rung: Landau's theorem for a power series

**Problem.** (a) f(z) = Σ(n=0 to ∞) zⁿ/(2ⁿ) has coefficients ≥ 0. Find its radius R and show that f is not analytic at z = R. (b) g(z) = Σ(n=0 to ∞) ((−1)ⁿ zⁿ)/(2ⁿ) has the same radius. Is g analytic at z = R? Where is its singular point?

**The idea:** Both are geometric series. Sum them and look for the zero of the denominator: with terms ≥ 0 it sits on the positive real axis.

**Step 1: Radius.** Ratio test: |(zⁿ⁺¹/2ⁿ⁺¹)/(zⁿ/2ⁿ)| = |z|/2, and |z|/2 < 1 iff |z| < 2. So R = 2 for both series.

**Step 2: Sum f.** f(z) = 1/(1 − z/2) = 2/(2 − z). It is not analytic at z = 2 = R, the positive real point of the circle, as Landau's theorem says it must be.

**Step 3: Sum g.** g(z) = 1/(1 + z/2) = 2/(2 + z). Its singular point is z = −2. At z = 2 it is analytic, with g(2) = 1/2.

**Step 4: Read it.** With coefficients ≥ 0 the terms all point the same way on the positive real axis, so that is where the series first fails. With signs that alternate the theorem does not apply, and the singular point can be elsewhere on the circle.

**Answer:** R = 2; f(z) = 2/(2 − z) is not analytic at 2; g(z) = 2/(2 + z) is analytic at 2, g(2) = 1/2

**Note:** For Dirichlet series the picture is the same with half-planes: Σ n^(−s) has terms ≥ 0 and its wall is at the real point s = 1.

## Trust and status

### Place 11: Trust: What the Machine Checked

In Lean a statement is a type and a proof is a term of that type. A small kernel checks the term. The archive proves Mathlib’s own statement of the Riemann Hypothesis from Lean’s three standard axioms.

- Verified is not the same as understood. The kernel says the theorem holds. It does not say why.
- Three questions carry the trust: is the statement right, are there hidden assumptions, is the checker right.
- Names of files and lemmas inside the proof are not checked for meaning. Only the final statement is.

**In the walk story:** Your proof templates tie each line to the rule that justifies it. Lean enforces that for every line.

**Can a MAT 412 student follow it:** you can follow it

### What machines have verified

- **The theorem proved is Mathlib's own definition of the Riemann Hypothesis, not one written for this proof.** Comparison tools confirm the proof does not redefine the statement. Five headline theorems: RH in Mathlib’s form, zeros of ζ on the line, and three forms of the result for Dirichlet L-functions. (2026-11-20 to 2026-11-25; Sutherland; the Lean community; others) [WP, TNW2, NAS, RHS]
- **The original archive (175,187 Lean modules, about 17 million lines) compiles with no errors.** First independent compile by Andrew Sutherland (MIT) on 20 November; then by others. Rebuilds on separate machines produce the same proof export. (2026-11-20; Sutherland; DeDeo; Rubinstein; Arledge; others) [TNW1, TNW2, LDS, NAS, RHS]
- **Only Lean's three standard axioms are used: propext, Classical.choice, Quot.sound.** The archive declares no axioms of its own. (2026-11-20; Sutherland; Naskręcki’s reading project) [NAS, RHS]
- **Several independent proof checkers accept the proof.** Lean’s own kernel replay (all 175,187 modules), the independent Rust kernel nanoda (about 1.48 million declarations), lean4lean, and the checkers con-leche and con-ron, which come with a formal proof of their own soundness. (2026-11-20 to 2026-11-25; Sutherland; Rubinstein; Arledge; Teżewski) [TNW2, LDS, NAS, RHS]
- **The end-to-end comparator run on the original proof export passed.** Statement, axiom and kernel checks. It was still pending on 21 November and is reported as passed on 25 November. (2026-11-25; Sutherland) [TNW1, RHS]
- **The Lean FRO and the Mathlib Initiative issued a joint statement certifying the statement and the proof of the Riemann Hypothesis (Mathlib’s definition).** Reported with a direct quotation by The Next Web. A second report lists the four checks behind it and notes that the statement does not mention the generalized hypothesis: the Dirichlet L-function theorems are covered by the independent checks above, not, as far as reports say, by this statement. We could not open the statement itself. (2026-11-21; Lean FRO; Mathlib Initiative) [TNW2, OC2, WP, RHS]
- **Two shorter Lean versions by Luke Sernau (about 300,000 and 76,000 lines) also pass.** Released 25 November; Sutherland confirmed both on 26 November. In the 300,000-line version about 177,000 lines are a library of known results and about 122,000 are the new argument. One run of the longer version stopped at a memory limit with no verdict; other runs passed. (2026-11-25 to 2026-11-27; Sernau; Sutherland; Rubinstein; Sonoda; Molnár) [WP, RHS]
- **Cross-checks on the meaning of the statement passed.** A Lean equivalence between RH and Schoenfeld’s explicit prime-counting bound was accepted (reported 27 November). Statements like these only mention primes, exp and log. (2026-11-27; Sutherland) [RHS]

### What people have checked

- **People checked that the statement is right.** Mathlib’s definition of the Riemann Hypothesis was written and reviewed by Lean and number-theory experts before this proof existed. It is short. This is the one place where human judgement carries the weight. [TNW2, WP]
- **The analytic front end (steps 1 to 3) is classical in style and has been written out by several people.** Written out in third-party guides. Those guides are mostly AI-assisted or AI-written and say they are not refereed. The fullest one for the zeta case, hosted by Rubinstein, credits three AI models on its title page. [NASG, ZH, SLJ, RUBZ, ETO, ADR, RHG]
- **Every number on this map was recomputed for this site.** tools/check-rh.mjs computes ζ two independent ways in double precision and agrees with mpmath (rh/compute-output.txt).

### What has not happened yet

- **No refereed paper, and no complete human-written proof.** The author’s only write-up is the four-page note. He is reported to say he has not mastered all the mathematics involved and intends to understand it, simplify it and write it up. [RHS, TNW1, TC, WP]
- **The arithmetic core (step 4) has not been explained in a checked human account.** Community outlines exist; the tracker reports that one leaves several steps unproven and another is conditional on estimates not yet established. The fullest account of the zeta case says its main estimate is not proved there and takes a list of inputs from Lean on trust. [RHS, RHG, WP, RUBZ]
- **The Clay Millennium Prize rules have not been met.** Reported from an interview with Clay’s president on 30 November: publication, a two-year wait and general acceptance are required, a Lean certificate alone is not enough, and credit for AI-assisted work is undecided. [RHS]

### Caveats

- Verified is not understood. The kernel says the theorem follows from the axioms. It does not say why.
- Names of files and definitions inside the proof are not checked for meaning. Some readers have reported odd-looking intermediate definitions; we could not trace these reports to a source we could open. Such a thing cannot make the final theorem false, but it is why descriptions inferred from names cannot be fully trusted.
- Every description of the strategy is a third-party reading of the code, mostly AI-drafted, and each author says it is unverified. They agree on the overall shape, which this site groups into four steps (the sources use 8 to 20), and disagree on details: the exact smoothing weight, the constants, and the main term (one says it is computed, one says it cancels, and a third writes it out explicitly but rests the match on inputs quoted from Lean).
- The remaining risk in the statement is that Mathlib’s definitions of ζ and its dependencies must mean what mathematicians mean. The cross-checks against elementary equivalent statements reduce that risk.
- A bug in one checker is covered by the others: several independent kernels, two with soundness proofs. Checks that share one kernel count as one witness.
- Early reports of a "250,000 page" human-readable draft: the author later said this was a joke. It is not a page count.
- How the work divides between the author and the model is not documented. One report says the model did not work autonomously and was guided throughout.
- Reports disagree on small points, for example how the night the result was reached relates to the date of Anthropic’s stock listing. Only dates that several sources agree on are used here.
- We could not open the author’s note, the MIT verification record, the Lean statement, Tao’s post or Quanta’s articles from the build environment. What is said about them here comes from pages that quote or summarize them.
- This page was last checked on 3 December 2026; the latest news it reflects is dated 30 November.

### Timeline

- **2026-10-06.** Start of the work, according to a timeline in the author’s note. [TNW1, WP, LDS]
- **2026-11-16.** The proof is finished, in the early hours, according to the note’s timeline. [WP, LDS]
- **2026-11-20.** Alpöge posts a four-page note and the Lean archive. Sutherland (MIT) compiles it independently the same day. [TNW1, TC, LDS]
- **2026-11-21.** Joint statement from the Lean FRO and the Mathlib Initiative. Rubinstein (Waterloo) publishes an independent check. [TNW2, WP]
- **2026-11-23.** Alpöge says the "250,000 pages" remark was a joke. [WP]
- **2026-11-25.** Sernau releases two much shorter Lean versions. The full comparator run on the original archive passes. [WP, RHS]
- **2026-11-26.** Sutherland confirms both shorter versions. [WP, RHS]
- **2026-11-28.** A kernel-replay failure on the community repository’s main branch is fixed. The original archive and the shorter versions were not affected. [RHS]
- **2026-11-30.** Clay’s president is reported to say the institute will follow its existing rules (one tracker’s account of an interview; no formal Clay decision has been published). [RHS]

#### RH status: sort the claims

**Problem.** For each claim say: machine-checked, checked by people, both, or neither. (a) The final theorem is Mathlib's statement of RH. (b) The proof uses no axioms beyond Lean's three standard ones. (c) The proof uses a chain of theta lifts. (d) The exponent 1/2 comes from balancing x/m + m. (e) min(x/m + m) = 2√x.

**The idea:** Lean checks the final statement and every inference. It does not check what a file is "about". That part is a reading by people.

**Step 1: (a) Both.** Tools compared the theorem's type with Mathlib's definition, and people wrote and reviewed that definition before the proof existed.

**Step 2: (b) Machine-checked.** The axiom audit is run by the tools and reports the three standard axioms.

**Step 3: (c) and (d) Neither, yet.** These are readings of the Lean code, made by other people mostly with AI help. Several write-ups agree, and each says it is unverified. The kernel checks inferences, not descriptions.

**Step 4: (e) You can check it.** It is a calculus fact: see the balance problem.

**Answer:** (a) both (b) machine (c), (d) neither yet (e) by hand

### Sources

- **WP.** Wikipedia (a fast-changing page): Alpöge's proof of the Riemann hypothesis. encyclopedia, 2026-11-29. Read 2026-12-03. en.wikipedia.org/wiki/Alp%C3%B6ge%27s_proof_of_the_Riemann_hypothesis
- **TNW1.** The Next Web: the announcement. news, 2026-11-21. Read 2026-12-03. thenextweb.com/news/anthropic-alpoge-claude-riemann-hypothesis-proof-lean
- **TNW2.** The Next Web: Lean and Mathlib certify the proof. news, 2026-11-23. Read 2026-12-03. thenextweb.com/news/lean-mathlib-certify-riemann-hypothesis-proof-alpoge-claude
- **TC.** TechCrunch: two claimed solutions in one day. news, 2026-11-20. Read 2026-12-03. techcrunch.com/2026/11/20/ai-claimed-a-solution-to-the-167-year-old-riemann-hypothesis-and-a-human-did-too/
- **AJ.** Al Jazeera: has the most famous maths problem been cracked?. news, 2026-11-21. Read 2026-12-03. www.aljazeera.com/news/2026/11/21/riemann-hypothesis-has-the-worlds-most-famous-maths-problem-been-cracked
- **LDS.** Let's Data Science: the proof checks out in Lean. news, 2026-11-23. Read 2026-12-03. letsdatascience.com/blog/riemann-proof-checks-out-in-lean-nobody-can-explain-it
- **SW.** Simon Willison: excerpt of Alpöge's note. excerpt of the primary note, 2026-11-20. Read 2026-12-03. simonwillison.net/2026/nov/20/levent-alpoge
- **RHS.** riemannhypothesissolved.com: status tracker (one independent author). tracker, 2026-12-01. Read 2026-12-03. riemannhypothesissolved.com/status/
- **RHG.** riemannhypothesissolved.com: list of guides. tracker, 2026-12-01. Read 2026-12-03. riemannhypothesissolved.com/guides/
- **GRO.** Groundy: what each Lean check rules out. news, 2026-11-22. Read 2026-12-03. groundy.com/articles/how-lean-verified-the-riemann-hypothesis-what-each-check-rules-out/
- **NAS.** Naskręcki: status record and map of the formal proof (README). AI-assisted exposition, 2026-11-20. Read 2026-12-03. github.com/nasqret/riemann-rev
- **NASG.** Naskręcki: a guide to the architecture of the proof (PDF). AI-assisted exposition, 2026-11-24. Read 2026-12-03. nasqret.github.io/riemann-rev/guide/proof-guide.pdf
- **VIN.** vincitamore: an account of the argument of the formal proof (README). AI-written exposition, 2026-11-23. Read 2026-12-03. github.com/vincitamore/riemann-lean-account
- **ZH.** Robin Zhang (IHES): a preliminary note on the proposed proof. AI-assisted exposition, 2026-11-22. Read 2026-12-03. www.ihes.fr/~rzhang/files/GRH%20note.pdf
- **SLJ.** Siniša Slijepčević (Zagreb): an account of the proof for Dirichlet L-functions. AI-assisted exposition, 2026-11-27. Read 2026-12-03. www.pmf.unizg.hr/_news/82685/grh.pdf
- **REMARK.** Levent Alpöge: Remark (the four-page announcement). primary, 2026-11-20. Not opened; known through SW, TNW1, WP, LDS. alpo.ge/remark.pdf
- **MIT.** Andrew Sutherland (MIT): verification record. primary, 2026-11-26. Not opened; known through TNW2, RHS, NAS, GRO. math.mit.edu/~drew/grh/
- **LEANBLOG.** Lean FRO and Mathlib Initiative: joint statement. primary, 2026-11-21. Not opened; known through TNW2, WP, RHS. leanprover-community.github.io/blog/posts/riemann-hypothesis/
- **TAO.** Terence Tao: blog post of 20 November 2026. primary, 2026-11-20. Not opened; known through TNW1, WP, LDS. terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/
- **QUANTA.** Quanta Magazine: coverage of the verification. news, 2026-11-20. Not opened; known through LDS. www.quantamagazine.org/
- **RUB.** Michael Rubinstein (Waterloo): independent check, guide and outline (index page). primary, 2026-11-29. Not opened; known through RHS, RHG, WP, RUBZ. www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/
- **RUBZ.** Rubinstein (Waterloo): the proof explained for the zeta function, v2 (AI-written working draft). AI-written exposition, 2026-11-22. Read 2026-12-03. www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/zeta-paper_v2.pdf
- **OC2.** OfficeChai: the Lean community certifies the proof of the Riemann Hypothesis. news, 2026-11-21. Read 2026-12-03. officechai.com/ai/lean-community-certifies-levent-alpoges-claude-assisted-proof-of-the-riemann-hypothesis-as-correct/
- **ETO.** Tokuhiro Eto: Reading Alpöge’s proof of the Riemann hypothesis (Hexagon preprint). AI-written exposition, 2026-11-26. Read 2026-12-03. hexagonmath.org/2611.01087v1
- **ADR.** Jimmie Adriazola (Arizona State): a reconstruction of the argument (repository README). AI-assisted exposition, 2026-12-03. Read 2026-12-03. github.com/jimjamzola/RH-Alpoge-Reconstruction
