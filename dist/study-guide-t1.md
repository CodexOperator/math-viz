# Complex Analysis Study Guide: Test 1 review

MAT 412, Howell and Mathews. Test 2 (Chapters 4 to 6) and the Final (Chapters 1 to 6): the map, the tricks, the procedures, the proof formats, and every review problem worked.

Cite theorems by name. Numbers here are the Topics-sheet numbers; the Definitions sheet numbers Chapter 6 differently.

**Notation:** ζ is a limit (ζₙ in the ratio test is the n-th term), α the centre of a power series, ρ (or R) its radius, z₀ a singular point, c and r the centre and radius of a loop, log_α the branch of log with α < θ ≤ α + 2π.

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
