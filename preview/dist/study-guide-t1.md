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
