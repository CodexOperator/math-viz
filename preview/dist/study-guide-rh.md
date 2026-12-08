# Complex Analysis Study Guide: Experimental: Riemann Hypothesis map

How the tools of MAT 412 point at the Riemann Hypothesis and at the 2026 Lean proof. Not on any test.

This document is generated from the same data as the study site, so the two always match. Every number in it has been recomputed (node tools/check-math.mjs --rh).

# Part R. Experimental: Riemann Hypothesis map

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
