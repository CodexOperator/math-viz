// js/morph/lib/proofs.js — morphs of the short proof chains on the review set and in the lecture proofs: the bound
// in a Liouville argument, Liouville's theorem itself, terms that do not tend to 0, and the loop integral of
// (z − z₀)⁻ⁿ. The shape of a morph is described at the top of ./base.js; the rules are in docs/research/step-algebra.md.
import { finish } from './tex-util.js';

const R = String.raw;

export const PROOFS = finish([
  {
    id: 'liouville-bound', title: 'Bound a function on the whole plane', family: 'additive', node: 'triangle',
    blurb: 'The first half of a Liouville argument: a ceiling for $|f|$ that holds at every point.',
    vars: { x: 'real', y: 'real' },
    steps: [
      { tex: R`|f(z)| «rel:=» «S:\left|«a:\frac{1}{x^2 + y^2 + 1}» + «b:2i»\right|»`, say: R`$f$ is a sum of two pieces. Bound the size of the sum.` },
      { tex: R`|f(z)| «rel:\le» «S:«a:\left|\frac{1}{x^2 + y^2 + 1}\right|» + «b:|2i|»»`, focus: ['rel', 'S', 'a', 'b'], pair: true, act: 'Triangle inequality: split the size of the sum', say: R`**Triangle inequality:** the size of a sum is at most the sum of the sizes.`, le: ['abs(1/(x^2 + y^2 + 1) + 2*i)', 'abs(1/(x^2 + y^2 + 1)) + abs(2*i)'] },
      { tex: R`|f(z)| «rel:\le» «a:\frac{1}{x^2 + y^2 + 1}» + «b:2»`, say: R`The fraction is positive, so its bars drop. And $|2i| = 2$.`, eq: ['abs(1/(x^2 + y^2 + 1)) + abs(2*i)', '1/(x^2 + y^2 + 1) + 2'] },
      { tex: R`|f(z)| «rel:\le» «a:1» + «b:2» = 3`, say: R`The bottom is at least 1, because squares are never negative. A bottom of at least 1 makes the fraction at most 1. So $|f| \le 3$ at **every** point: $f$ is bounded.`, le: [['1/(x^2 + y^2 + 1)', '1'], ['abs(1/(x^2 + y^2 + 1) + 2*i)', '3']] },
    ],
  },
  {
    id: 'liouville-proof', title: 'Why a bounded entire function is constant', family: 'calculus', node: 'cif',
    blurb: 'Cauchy’s formula for $f\'$ on a circle of radius $R$, an ML bound, and then $R$ is sent to infinity.',
    vars: { z0: 'C', Rr: 'pos', M: 'pos' },
    steps: [
      { tex: R`f'(z_0) «rel:=» \frac{1}{2\pi i}\oint_{C_R(z_0)} \frac{«f:f(z)»}{«d:(z - z_0)^2»}\,dz`, say: R`$f$ is entire, so Cauchy’s formula for the first derivative holds on a circle of **any** radius $R$ about $z_0$.`, eq: ['d(z0, exp(z0))', '1/(2*pi*i)*loop(w, z0, Rr, exp(w)/(w - z0)^2)'] },
      { tex: R`|f'(z_0)| «rel:\le» \frac{1}{2\pi}\cdot«f:\max_{C_R}\left|\frac{f(z)}{(z - z_0)^2}\right|»\cdot«L:2\pi R»`, fresh: true, focus: ['rel', 'f', 'L'], act: 'ML: the biggest size times the length', le: ['abs(exp(z0))', '1/(2*pi)*(exp(re(z0) + Rr)/Rr^2)*(2*pi*Rr)'], say: R`**ML bound.** The size of the integral is at most (the most the integrand can be) times (the length of the circle).` },
      { tex: R`|f'(z_0)| «rel:\le» \frac{1}{2\pi}\cdot«f:\frac{M}{R^2}»\cdot«L:2\pi R»`, say: R`On the circle $|z - z_0| = R$, and $|f| \le M$ everywhere. (Checked on $f = e^z$ with its ceiling on the circle.)`, le: ['abs(exp(z0))', '1/(2*pi)*(exp(re(z0) + Rr)/Rr^2)*(2*pi*Rr)'] },
      { tex: R`|f'(z_0)| «rel:\le» \frac{«f:M»}{«L:R»}`, say: R`$2\pi$ cancels, and one $R$ cancels. This is Cauchy’s inequality.`, eq: ['1/(2*pi)*(M/Rr^2)*(2*pi*Rr)', 'M/Rr'] },
      { tex: R`|f'(z_0)| «rel:\le» \frac{«f:M»}{«L:R»} \to 0 \ \text{ as } R \to \infty \quad\Longrightarrow\quad f'(z_0) = 0`, say: R`The left side does not depend on $R$, and the right side can be made as small as we like. So $f'(z_0) = 0$ at every $z_0$, and $f$ is constant.` },
    ],
  },
  {
    id: 'terms-grow', title: 'Terms that grow: the series cannot converge', family: 'series', node: 'sigma',
    blurb: 'Take the modulus of the general term. A ratio bigger than 1, raised to the $n$, does not go to 0.',
    vars: { n: 'int' },
    steps: [
      { tex: R`|c_n 3^n| «=:=» \left|«c:-\frac{1}{(2 + i)^{n+1}}»\right|\cdot«t:3^n»`, say: R`The coefficients of $\dfrac{1}{z - (2 + i)}$ about $0$ are $c_n = -\dfrac{1}{(2 + i)^{n+1}}$.` },
      {
        beats: [{ tex: R`|c_n 3^n| «=:=» \frac{«t:3^n»}{«c:|(2 + i)^{n+1}|»}`, fresh: true, focus: ['t', 'c'], act: 'Modulus of a quotient: top over bottom', eq: ['abs(-1/(2 + i)^(n + 1))*3^n', '3^n/abs((2 + i)^(n + 1))'] }],
        tex: R`|c_n 3^n| «=:=» \frac{«t:3^n»}{«c:|2 + i|^{n+1}»}`, focus: ['c'], act: 'Modulus of a power: power of the modulus', say: R`The modulus of a quotient is the quotient of the moduli, and of a power the power of the modulus.`, eq: ['abs(-1/(2 + i)^(n + 1)*3^n)', '3^n/abs(2 + i)^(n + 1)'] },
      { tex: R`|c_n 3^n| «=:=» \frac{«t:3^n»}{«c:(\sqrt5)^{n+1}»}`, say: R`$|2 + i| = \sqrt{4 + 1} = \sqrt5$.`, eq: ['abs(2 + i)', 'sqrt(5)'] },
      { tex: R`|c_n 3^n| «=:=» «k:\frac{1}{\sqrt5}»\left(\frac{«t:3»}{«c:\sqrt5»}\right)^{n}`, from: { k: 'c' }, say: R`Take one $\sqrt5$ aside so that both powers are $n$.`, eq: ['3^n/sqrt(5)^(n + 1)', '1/sqrt(5)*(3/sqrt(5))^n'] },
      {
        beats: [
          { tex: R`\frac{«t:3»}{«c:\sqrt5»} > 1`, fresh: true, focus: ['t', 'c'], act: 'Compare the ratio with 1', le: ['1', '3/sqrt(5)'] },
          { tex: R`\frac{«t:3»}{«c:\sqrt5»} > 1 «A:\quad\Longrightarrow\quad |c_n 3^n| \to \infty»`, focus: ['A'], act: 'So its powers grow without bound', le: ['1e100', '1/sqrt(5)*(3/sqrt(5))^n'], at: { n: 1000 } },
        ],
        tex: R`\frac{«t:3»}{«c:\sqrt5»} > 1 «A:\quad\Longrightarrow\quad |c_n 3^n| \to \infty» «B:\quad\Longrightarrow\quad c_n 3^n \not\to 0»`, focus: ['B'], act: 'The terms do not go to 0', say: R`$3 > \sqrt5$ because $9 > 5$. A number bigger than 1 raised to the $n$ grows without bound. Terms that do not tend to $0$: the series diverges.`, le: ['1', '3/sqrt(5)'] },
    ],
  },
  {
    id: 'loop-power-n', title: 'The loop integral of (z − z₀)⁻ⁿ for n ≠ 1', family: 'calculus', node: 'contour',
    blurb: 'Parameterize the circle. For $n \\ne 1$ an exponential is left, and over a full turn it integrates to 0.',
    vars: { z0: 'C', r: 'pos', n: 'int', theta: 'angle' },
    steps: [
      { tex: R`\oint_{|z - z_0| = r}\frac{«dz:dz»}{«zz:(z - z_0)^n»}, \qquad n \ne 1`, say: R`Once counterclockwise round a circle centred at the bad point, with a power $n \ge 2$ underneath.` },
      { tex: R`\int_0^{2\pi}\frac{«dz:i\,re^{it}\,dt»}{«zz:r^n e^{int}»}`, say: R`**Parameterize:** $z = z_0 + re^{it}$, so $(z - z_0)^n = r^n e^{int}$ and $dz = i\,re^{it}\,dt$.`, eq: ['loop(z, z0, r, 1/(z - z0)^n)', 'int(t, 0, 2*pi, i*r*exp(i*t)/(r^n*exp(i*n*t)))'] },
      {
        beats: [
          { tex: R`«I:\int_0^{2\pi}»«k:\frac{i\,r}{r^n}\cdot»«E:\frac{«e1:e^{it}»}{«e2:e^{int}»}»\,dt`, from: { k: ['dz', 'zz'], e1: ['dz'], e2: ['zz'] }, fresh: true, focus: ['k', 'e1', 'e2'], act: 'Sort: constants, then exponentials', eq: ['i*r*exp(i*theta)/(r^n*exp(i*n*theta))', 'i*r/r^n*(exp(i*theta)/exp(i*n*theta))'] },
          { tex: R`«k:\frac{i\,r}{r^n}»«I:\int_0^{2\pi}»«E:\frac{«e1:e^{it}»}{«e2:e^{int}»}»\,dt`, focus: ['k', 'I'], act: 'Constants go out in front', eq: ['i*r/r^n*(exp(i*theta)/exp(i*n*theta))', 'i*r/r^n*(exp(i*theta)/exp(i*n*theta))'] },
          { tex: R`«k:\frac{i}{r^{n-1}}»«I:\int_0^{2\pi}»«E:\frac{«e1:e^{it}»}{«e2:e^{int}»}»\,dt`, focus: ['k'], act: R`Powers of $r$ subtract`, eq: ['i*r/r^n', 'i/r^(n - 1)'] },
        ],
        tex: R`«k:\frac{i}{r^{n-1}}»«I:\int_0^{2\pi} «e:e^{i(1-n)t}»\,dt»`, from: { e: ['e1', 'e2'] }, focus: ['I', 'E', 'e', 'e1', 'e2'], act: 'Exponents subtract', say: R`Powers of $r$ go out in front. The exponentials combine: the exponents subtract.`, eq: ['i*r*exp(i*theta)/(r^n*exp(i*n*theta))', 'i/r^(n - 1)*exp(i*(1 - n)*theta)'] },
      { tex: R`«k:\frac{i}{r^{n-1}}»«I:\left[\frac{«e:e^{i(1-n)t}»}{i(1-n)}\right]_0^{2\pi}»`, focus: ['I', 'e'], act: 'Integrate: divide by the constant in the exponent', eq: ['d(theta, exp(i*(1 - n)*theta)/(i*(1 - n)))', 'exp(i*(1 - n)*theta)'], say: R`**Integrate** the exponential: divide by the constant in the exponent. This is where $n \ne 1$ is needed.` },
      { tex: R`«k:\frac{i}{r^{n-1}}»«I:\cdot\frac{«U:«e:e^{2\pi i(1-n)}» - 1»}{i(1-n)}»`, focus: ['I', 'e'], act: 'Top end minus bottom end', say: R`Top end minus bottom end.`, eq: ['int(t, 0, 2*pi, exp(i*(1 - n)*t))', '(exp(2*pi*i*(1 - n)) - 1)/(i*(1 - n))'] },
      {
        beats: [{ tex: R`«k:\frac{i}{r^{n-1}}»\cdot\frac{«U:«e:1» - 1»}{i(1-n)}`, focus: ['U', 'e'], act: R`$e^{2\pi i m} = 1$ for a whole number $m$`, eq: ['exp(2*pi*i*(1 - n))', '1'] }],
        tex: R`«k:\frac{i}{r^{n-1}}»\cdot\frac{«U:«e:1» - 1»}{i(1-n)} «Z:= 0»`, focus: ['Z'], act: R`$1 - 1 = 0$`, say: R`$e^{2\pi i\,m} = 1$ for every whole number $m$. So the loop integral of $(z - z_0)^{-n}$ is $0$ whenever $n \ne 1$. Only $n = 1$ gives $2\pi i$.`, eq: [['exp(2*pi*i*(1 - n))', '1'], ['loop(z, z0, r, 1/(z - z0)^n)', '0']] },
    ],
  },
]);
