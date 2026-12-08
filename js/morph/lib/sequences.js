// js/morph/lib/sequences.js — morphs of the sequence and series moves on worked problems: limits by parts, dividing by
// the highest power, epsilon chains, telescoping, geometric sums as x + iy, and the ratio and root tests with the
// cancellations each kind of coefficient needs.
// The shape of a morph is described at the top of ./base.js. The display rules are in docs/research/step-algebra.md.
import { isZero, zMinus, finish } from './tex-util.js';

const R = String.raw;
const RATIO = R`\left|\frac{\zeta_{n+1}}{\zeta_n}\right|`;
const CRATIO = R`\left|\frac{c_{n+1}}{c_n}\right|`;

export const SEQUENCES = finish([
  // ------------------------------------------------------------------------------------------ limits of sequences
  {
    id: 'seq-parts', title: 'A limit by real and imaginary parts', family: 'calculus', node: 'limit',
    blurb: 'A complex sequence converges exactly when its two real parts do. Sort the terms, take two real limits, glue.',
    vars: { n: 'int' },
    steps: [
      { tex: R`z_n «=:=» «one:1» + «p:2^{-n}» + «q:\frac{i}{n}»`, say: R`Three terms. Two are real, one carries an $i$.` },
      {
        beats: [{ tex: R`z_n «=:=» «R:\left(«one:1» + «p:2^{-n}»\right)» «Q:+ «q:\frac{i}{n}»»`, focus: ['R'], act: 'Bracket the two real terms', eq: ['1 + 2^(-n) + i/n', '(1 + 2^(-n)) + i/n'] }],
        tex: R`z_n «=:=» «R:\left(«one:1» + «p:2^{-n}»\right)» «Q:+ i\,«q:\frac{1}{n}»»`, focus: ['Q', 'q'], act: R`Take $i$ out of the last term`, say: R`**Split.** What has no $i$ is $x_n$. What multiplies $i$ is $y_n$.`, eq: ['1 + 2^(-n) + i/n', '(1 + 2^(-n)) + i*(1/n)'] },
      {
        beats: [{ tex: R`«x:x_n = 1 + 2^{-n} \to 1»`, from: { x: ['one', 'p'] }, fresh: true, focus: ['x'], act: 'The real part: its limit', eq: ['1 + 2^(-n)', '1'], at: { n: 1e7 }, tol: 1e-6 }],
        tex: R`«x:x_n = 1 + 2^{-n} \to 1»«y:, \qquad y_n = \frac1n \to 0»`, focus: ['y'], act: 'The imaginary part: its limit', say: R`**Two real limits.** $2^{-n} = \left(\tfrac12\right)^n \to 0$ and $\tfrac1n \to 0$.`, eq: [['1 + 2^(-n)', '1'], ['1/n', '0']], at: { n: 1e7 }, tol: 1e-6 },
      { tex: R`\lim_{n\to\infty} z_n «=:=» «x:1» + i\cdot«y:0» = 1`, say: R`**Glue** the two limits back together.` },
    ],
  },
  {
    id: 'seq-euler', title: 'A limit through Euler’s formula', family: 'calculus', node: 'limit',
    blurb: 'Euler splits $e^{i\\theta_n}$ into a cosine and a sine. Both are continuous, so the limit goes inside.',
    vars: { n: 'int' },
    steps: [
      { tex: R`z_n «=:=» e^{«a:\pi i/n»}`, say: R`A point on the unit circle at angle $\tfrac{\pi}{n}$.` },
      { tex: R`z_n «=:=» «x:\cos\frac{\pi}{n}» + i\,«y:\sin\frac{\pi}{n}»`, from: { x: ['a'], y: ['a'] }, say: R`**Euler** gives the real and imaginary parts.`, eq: ['exp(pi*i/n)', 'cos(pi/n) + i*sin(pi/n)'] },
      { tex: R`«x:x_n = \cos\frac{\pi}{n} \to \cos 0 = 1», \qquad «y:y_n = \sin\frac{\pi}{n} \to \sin 0 = 0»`, say: R`**Two real limits.** $\tfrac{\pi}{n} \to 0$, and $\cos$ and $\sin$ are continuous.`, eq: [['cos(pi/n)', '1'], ['sin(pi/n)', '0']], at: { n: 1e7 }, tol: 1e-6 },
      { tex: R`\lim_{n\to\infty} z_n «=:=» «x:1» + i\cdot«y:0» = 1`, say: R`**Glue.** The points slide along the circle to $1 = e^{0}$.` },
    ],
  },
  {
    id: 'seq-fraction', title: 'A limit of a fraction: split over the bottom', family: 'calculus', node: 'limit',
    blurb: 'One real bottom under a complex top: share it out, simplify each part, and take two real limits.',
    vars: { n: 'int' },
    steps: [
      { tex: R`z_n «=:=» \frac{«a:\sqrt n» + i\,«b:(n + 1)»}{«n:n»}`, say: R`The bottom is real. The top has a real part and an imaginary part.` },
      { tex: R`z_n «=:=» \frac{«a:\sqrt n»}{«n:n»} + i\,\frac{«b:n + 1»}{«n2:n»}`, from: { n2: 'n' }, say: R`**Split** over the common bottom: each part gets its own copy of $n$.`, eq: ['(sqrt(n) + i*(n + 1))/n', 'sqrt(n)/n + i*(n + 1)/n'] },
      { tex: R`z_n «=:=» «a:\frac{1}{\sqrt n}» + i\left(«b:1 + \frac1n»\right)`, say: R`Simplify each part: $\dfrac{\sqrt n}{n} = \dfrac{1}{\sqrt n}$ and $\dfrac{n + 1}{n} = 1 + \dfrac1n$.`, eq: ['(sqrt(n) + i*(n + 1))/n', '1/sqrt(n) + i*(1 + 1/n)'] },
      {
        beats: [{ tex: R`«a:\frac{1}{\sqrt n} \to 0»`, fresh: true, focus: ['a'], act: 'The real part: its limit', eq: ['1/sqrt(n)', '0'], at: { n: 1e13 }, tol: 1e-6 }],
        tex: R`«a:\frac{1}{\sqrt n} \to 0»«b:, \qquad 1 + \frac1n \to 1»`, focus: ['b'], act: 'The imaginary part: its limit', say: R`**Two real limits.**`, eq: [['1/sqrt(n)', '0'], ['1 + 1/n', '1']], at: { n: 1e13 }, tol: 1e-6 },
      { tex: R`\lim_{n\to\infty} z_n «=:=» «a:0» + i\cdot«b:1» = i`, say: R`**Glue.**` },
    ],
  },
  {
    id: 'divide-by-n', title: 'Divide top and bottom by n', family: 'calculus', node: 'limit',
    blurb: 'When $n$ grows on top and underneath, divide both by $n$. What is left over is something over $n$, and that goes to $0$.',
    vars: { a: 'C', b: 'C', n: 'int' },
    steps: [
      { tex: R`z_n «=:=» \frac{«a:a»\,«n1:n»}{«n2:n» «b:+ b»}`, say: R`$n$ on top and $n$ underneath: as it stands this is "$\infty$ over $\infty$".` },
      { tex: R`z_n «=:=» \frac{«a:a»\,«n1:n»«k1:\cdot\frac1n»}{«Bt:\left(«n2:n» «b:+ b»\right)»«k2:\cdot\frac1n»}`, focus: ['k1', 'k2', 'Bt'], pair: true, act: R`Multiply top and bottom by $\frac1n$`, say: R`Multiply top and bottom by $\tfrac1n$. That is multiplying by 1.`, eq: ['a*n/(n + b)', 'a*n*(1/n)/((n + b)*(1/n))'] },
      { tex: R`z_n «=:=» \frac{«a:a»}{«n2:1» «b:+ \frac{b}{n}»}`, cancel: [['n1', 'k1']], say: R`On top $n\cdot\tfrac1n = 1$. Underneath, $\tfrac1n$ goes onto each term.`, eq: ['a*n/(n + b)', 'a/(1 + b/n)'] },
      {
        beats: [
          { fresh: true, focus: ['a', 'n2', 'b'], act: R`Let $n \to \infty$`, eq: ['a*n/(n + b)', 'a'], at: { n: 1e8 }, tol: 1e-6 },
          { focus: ['l', 'b'], pair: true, act: R`$\tfrac{b}{n} \to 0$`, eq: ['a/(1 + 0)', 'a'] },
        ],
        tex: R`\lim_{n\to\infty} z_n «=:=» \frac{«a:a»}{«n2:1» «b:+ 0»} «E:= a»`, focus: ['E'], act: 'Work it out', say: R`Now let $n \to \infty$: $\tfrac{b}{n} \to 0$. If this limit is not $0$, a series with these terms **diverges**.`, eq: ['a*n/(n + b)', 'a'], at: { n: 1e8 }, tol: 1e-6 },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'a*100000000/(100000000 + b)', answer: (v, F) => v.a,
      vars: [{ sym: 'a', keys: ['a'] }, { sym: 'b', keys: ['b'] }],
      presets: [{ a: '2i', b: '-2+i' }, { a: '1', b: 'i' }, { a: '3', b: '-1' }],
      ok: (v) => (isZero(v.a) ? 'a must not be 0.' : true),
      steps: (v, F) => {
        const { a, b } = v;
        const A = F.p(a) === '1' ? '' : F.p(a);
        const neg = F.t(b).startsWith('-');
        const bn = isZero(b) ? '' : `${neg ? '-' : '+'} \\frac{${F.c(neg ? F.X.neg(b) : b)}}{n}`;
        return [
          R`z_n «=:=» \frac{«a:${A}»\,«n1:n»}{«n2:n» «b:${F.t(b)}»}`,
          R`z_n «=:=» \frac{«a:${A}»\,«n1:n»\cdot«k1:\frac1n»}{\left(«n2:n» «b:${F.t(b)}»\right)\cdot«k2:\frac1n»}`,
          R`z_n «=:=» \frac{«a:${F.c(a)}»}{«n2:1» «b:${bn}»}`,
          R`\lim_{n\to\infty} z_n «=:=» \frac{«a:${F.c(a)}»}{«n2:1» «b:+ 0»} «E:= ${F.c(a)}»`,
        ];
      },
      S: (v, F) => {
        const { a, b } = v;
        const neg = F.t(b).startsWith('-');
        return { a: F.c(a), bn: isZero(b) ? '' : `${neg ? '-' : '+'} \\frac{${F.c(neg ? F.X.neg(b) : b)}}{n}` };
      },
    },
    sym: { a: 'a', bn: R`+ \frac{b}{n}` },
    lines: (S) => ({
      3: [
        R`\lim_{n\to\infty} z_n «=:=» «l:\lim_{n\to\infty}»\frac{«a:${S.a}»}{«n2:1» «b:${S.bn}»}`,
        R`\lim_{n\to\infty} z_n «=:=» \frac{«a:${S.a}»}{«n2:1» «b:+ 0»}`,
      ],
    }),
  },
  // ------------------------------------------------------------------------------------------ epsilon chains
  {
    id: 'eps-conj', title: 'An ε chain: conjugates of a convergent sequence', family: 'calculus', node: 'limit',
    blurb: 'Rewrite the distance you want until it is the distance you were given. Each link is an identity; the last is the hypothesis.',
    vars: { z: 'C', w: 'C' },
    steps: [
      { tex: R`|«a:\overline{z_n}» - «b:\overline{z_0}»|`, say: R`The distance that must be made smaller than $\varepsilon$.` },
      { tex: R`|\overline{z_n} - \overline{z_0}| «rel:=» |«c:\overline{z_n - z_0}»|`, say: R`The difference of two conjugates is the conjugate of the difference.`, eq: ['abs(conj(z) - conj(w))', 'abs(conj(z - w))'] },
      { tex: R`|\overline{z_n} - \overline{z_0}| «rel:=» |«c:z_n - z_0»|`, say: R`A number and its conjugate have the same modulus: $|\overline{w}| = |w|$. The bar drops.`, eq: ['abs(conj(z - w))', 'abs(z - w)'] },
      { tex: R`|\overline{z_n} - \overline{z_0}| «rel:=» |«c:z_n - z_0»| «lt:< \varepsilon» \qquad \text{for } n > N_\varepsilon`, say: R`**Now use the hypothesis.** $z_n \to z_0$ gives an $N_\varepsilon$ beyond which $|z_n - z_0| < \varepsilon$. The same $N_\varepsilon$ works for the conjugates.` },
    ],
  },
  {
    id: 'eps-im', title: 'An ε chain: a leg is no longer than the hypotenuse', family: 'calculus', node: 'limit',
    blurb: 'The imaginary part of a difference is a leg of a right triangle whose hypotenuse is the modulus.',
    vars: { z: 'C', w: 'C' },
    steps: [
      { tex: R`|«a:y_n» - «b:v»|`, say: R`The distance that must be made smaller than $\varepsilon$. Here $z_n = x_n + iy_n$ and $\zeta = u + iv$.` },
      { tex: R`|y_n - v| «rel:=» |«c:\operatorname{Im}(z_n - \zeta)»|`, say: R`$z_n - \zeta = (x_n - u) + i(y_n - v)$, so $y_n - v$ is its imaginary part.`, eq: ['abs(im(z) - im(w))', 'abs(im(z - w))'] },
      { tex: R`|y_n - v| «rel:\le» |«c:z_n - \zeta»|`, say: R`**The one inequality:** $|\operatorname{Im} w| \le |w|$. A leg is no longer than the hypotenuse.`, le: ['abs(im(z - w))', 'abs(z - w)'] },
      { tex: R`|y_n - v| «rel:\le» |«c:z_n - \zeta»| «lt:< \varepsilon» \qquad \text{for } n > N_\varepsilon`, say: R`**Now use the hypothesis** $z_n \to \zeta$.` },
    ],
  },
  {
    id: 'eps-triangle', title: 'An ε chain: split with the triangle inequality', family: 'calculus', node: 'limit',
    blurb: 'Two things are small. The triangle inequality bounds their sum, and each gets half of $\\varepsilon$.',
    vars: { a: 'real', b: 'real' },
    steps: [
      { tex: R`|z_n - \zeta| «rel:=» |«a:(x_n - u)» + i\,«b:(y_n - v)»|`, say: R`Write the difference in parts.` },
      { tex: R`|z_n - \zeta| «rel:\le» |«a:x_n - u»| + |i\,«b:(y_n - v)»|`, say: R`**Triangle inequality:** the size of a sum is at most the sum of the sizes.`, le: ['abs(a + i*b)', 'abs(a) + abs(i*b)'] },
      { tex: R`|z_n - \zeta| «rel:\le» |«a:x_n - u»| + |«b:y_n - v»|`, say: R`$|i| = 1$, so the $i$ drops out of the second bar.`, eq: ['abs(i*b)', 'abs(b)'] },
      { tex: R`|z_n - \zeta| «rel:\le» |«a:x_n - u»| + |«b:y_n - v»| «lt:< \frac{\varepsilon}{2} + \frac{\varepsilon}{2} = \varepsilon» \qquad \text{for } n > N`, say: R`**Now use the hypotheses.** Each part is below $\tfrac{\varepsilon}{2}$ once $n > N = \max\{N_1, N_2\}$.` },
    ],
  },
  {
    id: 'eps-concrete', title: 'An ε-N proof for one sequence', family: 'calculus', node: 'limit',
    blurb: 'Simplify the distance to the limit first. Then the choice of $N$ can be read off.',
    vars: { n: 'int', N: 'int', k: 'int' },
    steps: [
      { tex: R`|z_n - 1| «rel:=» \left|«f:\frac{n + i}{n}» - 1\right|`, say: R`The distance from $z_n = \dfrac{n + i}{n}$ to the claimed limit $1$.` },
      { tex: R`|z_n - 1| «rel:=» \left|«f:\frac{i}{n}»\right|`, say: R`$\dfrac{n + i}{n} = 1 + \dfrac{i}{n}$, and the $1$s cancel.`, eq: ['abs((n + i)/n - 1)', 'abs(i/n)'] },
      { tex: R`|z_n - 1| «rel:=» «f:\frac{1}{n}»`, say: R`$|i| = 1$ and $n > 0$.`, eq: ['abs(i/n)', '1/n'] },
      { tex: R`|z_n - 1| «rel:=» «f:\frac{1}{n}» «lt:< \frac{1}{N} \le \varepsilon» \qquad \text{for } n > N \ge \tfrac{1}{\varepsilon}`, say: R`Choose a whole number $N \ge \tfrac1\varepsilon$. A bigger bottom makes a smaller fraction, so $n > N$ gives $\tfrac1n < \tfrac1N$.`, le: ['1/(N + k)', '1/N'] },
    ],
  },
  // ------------------------------------------------------------------------------------------ sums
  {
    id: 'telescope', title: 'A telescoping sum', family: 'series', node: 'sigma',
    blurb: 'Write out the partial sum and the middle terms cancel in pairs. Only the two ends are left.',
    vars: { N: 'int' },
    steps: [
      { tex: R`S_N «=:=» \sum_{n=0}^{N}\left(\frac{1}{n + 1 + i} - \frac{1}{n + i}\right)`, say: R`The sum of a series is the limit of its partial sums. Start with $S_N$.` },
      { tex: R`S_N «=:=» \left(«a1:\frac{1}{1 + i}» «b0:- \frac1i»\right) + \left(«a2:\frac{1}{2 + i}» «b1:- \frac{1}{1 + i}»\right) + \dots + \left(«aN:\frac{1}{N + 1 + i}» «bN:- \frac{1}{N + i}»\right)`, fresh: true, focus: ['a1', 'b0', 'a2', 'b1', 'aN', 'bN'], act: 'Write out the first terms and the last', eq: ['sum(n, 0, N, 1/(n + 1 + i) - 1/(n + i))', '(1/(1 + i) - 1/i) + sum(n, 1, N, 1/(n + 1 + i) - 1/(n + i))'], say: R`Write out the first terms and the last one.` },
      {
        beats: [
          { tex: R`S_N «=:=» \left(«b0:- \frac1i»\right) + \left(«a2:\frac{1}{2 + i}»\right) + \dots + \left(«aN:\frac{1}{N + 1 + i}» «bN:- \frac{1}{N + i}»\right)`, cancel: [['a1', 'b1']], focus: ['a1', 'b1'], pair: true, act: R`Cancel $\frac{1}{1 + i}$ with $-\frac{1}{1 + i}$`, eq: ['1/(1 + i) - 1/i + 1/(2 + i) - 1/(1 + i)', '-1/i + 1/(2 + i)'] },
          { tex: R`S_N «=:=» \left(«b0:- \frac1i»\right) + \dots + \left(«aN:\frac{1}{N + 1 + i}»\right)`, cancel: [['a2', 'bN']], fresh: true, focus: ['a2', 'bN'], act: 'The same in every later pair', eq: ['sum(n, 0, N, 1/(n + 1 + i) - 1/(n + i))', '-1/i + 1/(N + 1 + i)'] },
        ],
        tex: R`S_N «=:=» «aN:\frac{1}{N + 1 + i}» «b0:- \frac1i»`, fresh: true, focus: ['aN', 'b0'], act: 'Only the two ends are left', say: R`Every $\dfrac{1}{k + i}$ with $1 \le k \le N$ appears once with a plus and once with a minus. They cancel in pairs.`, eq: ['sum(n, 0, N, 1/(n + 1 + i) - 1/(n + i))', '1/(N + 1 + i) - 1/i'] },
      { tex: R`S_N «=:=» «b0:i» + «aN:\frac{1}{N + 1 + i}»`, say: R`$\dfrac1i = -i$, so $-\dfrac1i = i$.`, eq: ['1/(N + 1 + i) - 1/i', 'i + 1/(N + 1 + i)'] },
      { tex: R`\left|«aN:\frac{1}{N + 1 + i}»\right| = \frac{1}{\sqrt{(N + 1)^2 + 1}} \le \frac{1}{N + 1} \to 0`, fresh: true, focus: ['aN'], act: 'Bound the leftover term', say: R`The leftover term shrinks: its modulus is below $\tfrac{1}{N + 1}$.`, eq: ['abs(1/(N + 1 + i))', '1/sqrt((N + 1)^2 + 1)'], le: ['abs(1/(N + 1 + i))', '1/(N + 1)'] },
      { tex: R`\lim_{N\to\infty} S_N «=:=» «b0:i»`, say: R`So the series converges and its sum is $i$.`, eq: ['sum(n, 0, 20000, 1/(n + 1 + i) - 1/(n + i))', 'i'], tol: 1e-4 },
    ],
  },
  {
    id: 'geo-value', title: 'A geometric series, summed and written as x + iy', family: 'series', node: 'geometric',
    blurb: 'Check $|q| < 1$, use $\\dfrac{1}{1 - q}$, and clear the complex bottom with its conjugate.',
    vars: { q: 'disk' },
    steps: [
      { tex: R`\sum_{n=0}^{\infty} «q:q»^{\,n}`, say: R`A geometric series: each term is the one before times the ratio $q$.` },
      {
        beats: [{ fresh: true, focus: ['q'], act: R`Check the ratio: $|q| < 1$`, le: ['abs(q)', '1'] }],
        tex: R`|q| < 1 \quad\Longrightarrow\quad \sum_{n=0}^{\infty} «q:q»^{\,n} «S:«=:=» \frac{1}{«d:1 - q»}»`, focus: ['S'], act: R`Then the sum is $\frac{1}{1 - q}$`, say: R`**Check the ratio first.** Only for $|q| < 1$ does the series converge, and then its sum is $\dfrac{1}{1 - q}$.`, eq: ['sum(n, 0, 200, q^n)', '1/(1 - q)'] },
      { tex: R`\frac{1}{«d:1 - q»}\cdot\frac{«k1:\overline{1 - q}»}{«k2:\overline{1 - q}»}`, from: { k1: 'd', k2: 'd' }, say: R`A complex number underneath: multiply top and bottom by its conjugate.`, eq: ['1/(1 - q)', '1/(1 - q)*(conj(1 - q)/conj(1 - q))'] },
      {
        beats: [{ from: { m: ['d', 'k2'] }, fresh: true, focus: ['k1', 'm'], act: 'Multiply the two fractions', eq: ['1/(1 - q)', 'conj(1 - q)/((1 - q)*conj(1 - q))'] }],
        tex: R`\frac{«k1:\overline{1 - q}»}{«m:|1 - q|^2»}`, focus: ['m'], act: R`A number times its conjugate: $|1 - q|^2$`, say: R`The bottom is now real: a number times its conjugate is its modulus squared. Split to read $x + iy$.`, eq: ['1/(1 - q)', 'conj(1 - q)/abs(1 - q)^2'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'sum(n, 0, 400, q^n)', answer: (v, F) => F.X.inv(F.X.sub(F.X.ONE, v.q)),
      vars: [{ sym: 'q', keys: ['q'] }],
      presets: [{ q: '1/(2+i)' }, { q: '(1+i)/2' }, { q: 'i/2' }],
      ok: (v) => (Math.hypot(v.q.re, v.q.im) < 1 - 1e-9 ? true : '|q| must be less than 1, or the series diverges.'),
      steps: (v, F) => {
        const X = F.X;
        const q = v.q;
        const d = X.sub(X.ONE, q);
        const db = X.conj(d);
        const m = X.abs2(d);
        return [
          R`\sum_{n=0}^{\infty} «q:${F.b(q)}»^{\,n}`,
          R`|q| = ${F.n(X.abs(q))} < 1 \quad\Longrightarrow\quad \sum_{n=0}^{\infty} «q:${F.b(q)}»^{\,n} «=:=» \frac{1}{«d:1 ${F.m(q)}»} = \frac{1}{${F.c(d)}}`,
          R`\frac{1}{«d:${F.c(d)}»}\cdot\frac{«k1:${F.c(db)}»}{«k2:${F.c(db)}»}`,
          R`\frac{«k1:${F.c(db)}»}{«m:${F.n(m)}»} = ${F.c(X.inv(d))}`,
        ];
      },
      S: (v, F) => {
        const X = F.X;
        const d = X.sub(X.ONE, v.q);
        return { mod: `= ${F.n(X.abs(v.q))} `, q: F.b(v.q), k1: F.c(X.conj(d)), m: `(${F.c(d)})(${F.c(X.conj(d))})` };
      },
    },
    sym: { mod: '', q: 'q', k1: R`\overline{1 - q}`, m: R`(1 - q)\,\overline{1 - q}` },
    lines: (S) => ({
      1: [R`|q| ${S.mod}< 1 \quad\Longrightarrow\quad \sum_{n=0}^{\infty} «q:${S.q}»^{\,n}`],
      3: [R`\frac{«k1:${S.k1}»}{«m:${S.m}»}`],
    }),
  },
  {
    id: 'geo-negative', title: 'Negative powers: Σ z⁻ⁿ outside the unit circle', family: 'series', node: 'geometric',
    blurb: 'For $|z| > 1$ the ratio $\\tfrac1z$ is small. Rename it and the ordinary geometric series appears.',
    vars: { d: 'disk' }, let: { z: '1/d' },
    steps: [
      { tex: R`\sum_{n=1}^{\infty} «T:«z:z»^{-n}»«C:, \qquad |z| > 1»`, say: R`Negative powers, starting at $n = 1$.` },
      {
        beats: [{ from: { w: 'z' }, focus: ['T', 'z', 'w'], act: R`Write $z^{-n}$ as $\left(\frac1z\right)^n$`, eq: ['sum(n, 1, 200, z^(-n))', 'sum(n, 1, 200, (1/z)^n)'] }],
        tex: R`\sum_{n=1}^{\infty} «T:\left(«w:\frac1z»\right)^{«e:n»}»«C:, \qquad \left|\frac1z\right| < 1»`, focus: ['C'], act: 'So the ratio has modulus below 1', say: R`**Rename:** $z^{-n} = \left(\tfrac1z\right)^n$. The ratio is $\tfrac1z$, and its modulus is less than 1.`, eq: ['sum(n, 1, 200, z^(-n))', 'sum(n, 1, 200, (1/z)^n)'] },
      {
        beats: [
          { focus: ['C'], act: 'Keep the condition in mind; set it aside', v: 'sum(n, 1, 200, (1/z)^n)' },
          { from: { w1: 'w' }, focus: ['w1', 'e'], pair: true, act: R`Take one factor $\frac1z$ out of the power`, v: 'sum(n, 1, 200, (1/z)*(1/z)^(n - 1))' },
          { focus: ['w1'], act: 'Bring that factor in front of the sum', v: '(1/z)*sum(n, 1, 200, (1/z)^(n - 1))' },
        ],
        tex: R`«w1:\frac1z»«G:\sum_{«N:n=0»}^{\infty} \left(«w:\frac1z»\right)^{«e:n»}»`, focus: ['N', 'e'], pair: true, act: R`Shift the count: start at $n = 0$`, say: R`Take one factor out so that the sum starts at $n = 0$.`, eq: ['sum(n, 1, 200, (1/z)^n)', '1/z*sum(n, 0, 199, (1/z)^n)'] },
      { tex: R`«w1:\frac1z»«G:\cdot\frac{1}{1 - «w:\frac1z»}»`, focus: ['G', 'w', 'N', 'e'], act: R`Sum the geometric series: $\frac{1}{1 - \text{ratio}}$`, say: R`The geometric series with ratio $\tfrac1z$.`, eq: ['1/z*sum(n, 0, 200, (1/z)^n)', '1/z*(1/(1 - 1/z))'] },
      { tex: R`\frac{1}{«z:z» - 1}`, from: { z: ['w1', 'w'] }, say: R`Multiply the two bottoms: $z\left(1 - \tfrac1z\right) = z - 1$.`, eq: ['sum(n, 1, 200, z^(-n))', '1/(z - 1)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'sum(n, 1, 400, z^(-n))', answer: (v, F) => F.X.inv(F.X.sub(v.z, F.X.ONE)),
      vars: [{ sym: 'z', keys: ['z'] }],
      presets: [{ z: '2i' }, { z: '3' }, { z: '1+i' }],
      ok: (v) => (Math.hypot(v.z.re, v.z.im) > 1 + 1e-9 ? true : '|z| must be greater than 1.'),
      steps: (v, F) => {
        const X = F.X;
        const z = v.z;
        const w = R`\frac{1}{${F.c(z)}}`;
        return [
          R`\sum_{n=1}^{\infty} «T:«z:${F.b(z)}»^{-n}»«C:, \qquad |z| = ${F.n(X.abs(z))} > 1»`,
          R`\sum_{n=1}^{\infty} «T:\left(«w:${w}»\right)^{«e:n»}»«C:, \qquad \left|${w}\right| = ${F.n(1 / X.abs(z))} < 1»`,
          R`«w1:${w}»\sum_{«N:n=0»}^{\infty} \left(«w:${w}»\right)^{«e:n»}`,
          R`«w1:${w}»\cdot\frac{1}{1 - «w:${w}»}`,
          R`\frac{1}{«z:${F.g(z)}» - 1} = \frac{1}{${F.c(X.sub(z, X.ONE))}} = ${F.c(X.inv(X.sub(z, X.ONE)))}`,
        ];
      },
      S: (v, F) => ({ w: R`\frac{1}{${F.c(v.z)}}`, C: `|z| = ${F.n(F.X.abs(v.z))} > 1` }),
    },
    sym: { w: R`\frac1z`, C: '|z| > 1' },
    lines: (S) => ({
      1: [R`\sum_{n=1}^{\infty} «T:\left(«w:${S.w}»\right)^{«e:n»}»«C:, \qquad ${S.C}»`],
      2: [
        R`\sum_{«N:n=1»}^{\infty} «T:\left(«w:${S.w}»\right)^{«e:n»}»`,
        R`\sum_{«N:n=1»}^{\infty} «w1:${S.w}»\left(«w:${S.w}»\right)^{«e:n - 1»}`,
        R`«w1:${S.w}»\sum_{«N:n=1»}^{\infty} \left(«w:${S.w}»\right)^{«e:n - 1»}`,
      ],
    }),
  },
  // ------------------------------------------------------------------------------------------ ratio and root tests
  {
    id: 'ratio-geometric', title: 'Ratio test: Σ (z − α)ⁿ/cⁿ has radius |c|', family: 'series', node: 'radius',
    blurb: 'A geometric coefficient: the ratio has no $n$ left in it, and solving $L < 1$ gives the disk.',
    vars: { z: 'C', al: 'C', c: 'C', n: 'int' },
    steps: [
      { tex: R`\sum_{n=0}^{\infty} «t:\frac{(z - \alpha)^n}{c^n}»`, say: R`A power series with centre $\alpha$. Call the whole term $\zeta_n$, with $z$ left in.` },
      {
        beats: [{ from: { nx: 't', fl: 't' }, fresh: true, focus: ['nx', 'fl'], act: 'Next term divided by this term', v: 'abs(((z - al)^(n + 1)/c^(n + 1))/((z - al)^n/c^n))' }],
        tex: R`${RATIO} «=:=» \left|«nx:\frac{(z - \alpha)^{n+1}}{c^{n+1}}»«fl:\cdot\frac{c^n}{(z - \alpha)^n}»\right|`, focus: ['fl'], act: 'Dividing by a fraction: flip it', v: 'abs((z - al)^(n + 1)/c^(n + 1)*(c^n/(z - al)^n))', say: R`Next term over this term. Dividing by a fraction multiplies by its inverse: the term flips.` },
      { tex: R`${RATIO} «=:=» \left|\frac{«zt:(z - \alpha)^{n+1}»}{«zb:(z - \alpha)^{n}»}\cdot\frac{«ct:c^{n}»}{«cb:c^{n+1}»}\right|`, fresh: true, focus: ['nx', 'fl', 'zt', 'zb', 'ct', 'cb'], act: 'Regroup: like powers over like powers', v: 'abs((z - al)^(n + 1)/(z - al)^n*(c^n/c^(n + 1)))', say: R`Regroup: like powers over like powers.` },
      { tex: R`${RATIO} «=:=» \frac{«az:|z - \alpha|»}{«ac:|c|»}`, from: { az: ['zt', 'zb'], ac: ['ct', 'cb'] }, say: R`Each pair leaves one factor: $z - \alpha$ on top, $c$ underneath. Take the modulus of each.`, eq: ['abs((z - al)^(n + 1)/c^(n + 1)*(c^n/(z - al)^n))', 'abs(z - al)/abs(c)'] },
      { tex: R`L «=:=» \frac{«az:|z - \alpha|»}{«ac:|c|»}`, say: R`No $n$ is left, so the limit is the ratio itself.` },
      {
        beats: [{ fresh: true, focus: ['az', 'ac'], act: R`Solve $L < 1$: multiply by $|c|$`, eq: ['abs(z - al)/abs(c)*abs(c)', 'abs(z - al)'] }],
        tex: R`L < 1 \iff «az:|z - \alpha|» < «ac:|c|» «P:\quad\Longrightarrow\quad «rho:\rho = |c|»»`, focus: ['P'], act: 'Read off the radius', eq: ['abs(c)', 'abs(c)'], say: R`Solve $L < 1$. The positive number $|c|$ crosses the inequality and its direction stays. The series converges in the disk of radius $|c|$ about $\alpha$.` },
    ],
    sub: {
      vars: [{ sym: 'al', tex: R`\alpha`, value: '1' }, { sym: 'c', keys: ['ac'] }],
      presets: [{ al: '1', c: '3' }, { al: '-i', c: '2i' }, { al: 'i', c: '3+4i' }, { al: '-i', c: '2' }],
      ok: (v) => (isZero(v.c) ? 'c must not be 0.' : true),
      steps: (v, F) => {
        const zm = zMinus(v.al, F);
        const zb = zm === 'z' ? 'z' : `(${zm})`;
        const cb = F.b(v.c);
        const ac = F.n(F.X.abs(v.c));
        const mod = `|${zm}|`;
        const acTex = F.c(v.c) === ac ? ac : `|${F.c(v.c)}|`;
        return [
          R`\sum_{n=0}^{\infty} «t:\frac{${zb}^n}{${cb}^n}»`,
          R`${RATIO} «=:=» \left|«nx:\frac{${zb}^{n+1}}{${cb}^{n+1}}»«fl:\cdot\frac{${cb}^n}{${zb}^n}»\right|`,
          R`${RATIO} «=:=» \left|\frac{«zt:${zb}^{n+1}»}{«zb:${zb}^{n}»}\cdot\frac{«ct:${cb}^{n}»}{«cb:${cb}^{n+1}»}\right|`,
          R`${RATIO} «=:=» \frac{«az:${mod}»}{«ac:${acTex}»}${acTex === ac ? '' : R` = \frac{${mod}}{${ac}}`}`,
          R`L «=:=» \frac{«az:${mod}»}{«ac:${ac}»}`,
          R`L < 1 \iff «az:${mod}» < «ac:${ac}» «P:\quad\Longrightarrow\quad «rho:\rho = ${ac}»»`,
        ];
      },
      S: (v, F) => {
        const zm = zMinus(v.al, F);
        return { zb: zm === 'z' ? 'z' : `(${zm})`, cb: F.b(v.c), mod: `|${zm}|`, ac: F.n(F.X.abs(v.c)) };
      },
    },
    sym: { zb: R`(z - \alpha)`, cb: 'c', mod: R`|z - \alpha|`, ac: '|c|' },
    lines: (S) => ({
      1: [R`${RATIO} «=:=» \left|«nx:\frac{${S.zb}^{n+1}}{${S.cb}^{n+1}}»«fl:\div\frac{${S.zb}^n}{${S.cb}^n}»\right|`],
      5: [R`L < 1 \iff «az:${S.mod}» < «ac:${S.ac}»`],
    }),
  },
  {
    id: 'ratio-n-fact-c', title: 'Ratio test: Σ n/(n! cⁿ) converges', family: 'series', node: 'ratio-test',
    blurb: 'Three kinds of factor, three cancellations: the $n$s, the factorials and the powers.',
    vars: { c: 'C', n: 'int' },
    steps: [
      { tex: R`\sum_{n} «t:\frac{n}{n!\,c^n}»`, say: R`Name the term $\zeta_n$. (The $n = 0$ term is $0$, so take ratios from $n = 1$.)` },
      { tex: R`${RATIO} «=:=» \left|«nx:\frac{n + 1}{(n+1)!\,c^{n+1}}»\cdot«fl:\frac{n!\,c^n}{n}»\right|`, from: { nx: 't', fl: 't' }, say: R`Next term over this term: the term flips upside down.` },
      { tex: R`${RATIO} «=:=» \frac{«a1:n + 1»}{«a2:n»}\cdot\frac{«f1:n!»}{«f2:(n+1)!»}\cdot\left|\frac{«c1:c^{n}»}{«c2:c^{n+1}»}\right|`, fresh: true, focus: ['nx', 'fl', 'a1', 'a2', 'f1', 'f2', 'c1', 'c2'], act: 'Regroup: like with like', v: '(n + 1)/n*(fact(n)/fact(n + 1))*abs(c^n/c^(n + 1))', say: R`Regroup: like with like.` },
      { tex: R`${RATIO} «=:=» \frac{«a1:n + 1»}{«a2:n»}\cdot«f:\frac{1}{n + 1}»\cdot«cc:\frac{1}{|c|}»`, from: { f: ['f1', 'f2'], cc: ['c1', 'c2'] }, say: R`$(n+1)! = (n+1)\,n!$, so the factorials leave $\dfrac{1}{n+1}$. The powers of $c$ leave $\dfrac{1}{|c|}$.`, eq: [['fact(n)/fact(n + 1)', '1/(n + 1)'], ['abs(c^n/c^(n + 1))', '1/abs(c)']] },
      { tex: R`${RATIO} «=:=» \frac{1}{«a2:n»\,«cc:|c|»}`, cancel: [['a1', 'f']], say: R`$n + 1$ on top cancels $n + 1$ underneath.`, eq: ['abs((n + 1)/(fact(n + 1)*c^(n + 1))*(fact(n)*c^n/n))', '1/(n*abs(c))'] },
      {
        beats: [{ fresh: true, focus: ['a2', 'cc'], act: R`Let $n \to \infty$`, eq: ['1/(n*abs(c))', '0'], at: { n: 1e8 }, tol: 1e-6 }],
        tex: R`L «=:=» \lim_{n\to\infty}\frac{1}{«a2:n»\,«cc:|c|»} «E:= «L:0»»`, focus: ['E'], act: 'The bottom grows without bound', say: R`The bottom grows without bound.`, eq: ['1/(n*abs(c))', '0'], at: { n: 1e8 }, tol: 1e-6 },
      { tex: R`«L:L = 0 < 1» \quad\Longrightarrow\quad \text{the series converges absolutely}`, say: R`By the ratio test. Absolute convergence gives convergence.` },
    ],
    sub: {
      vars: [{ sym: 'c', keys: ['t'] }],
      presets: [{ c: '3i' }, { c: '2' }, { c: '1+i' }],
      ok: (v) => (isZero(v.c) ? 'c must not be 0.' : true),
      steps: (v, F) => {
        const cb = F.b(v.c);
        const ac = F.n(F.X.abs(v.c));
        return [
          R`\sum_{n} «t:\frac{n}{n!\,${cb}^n}»`,
          R`${RATIO} «=:=» \left|«nx:\frac{n + 1}{(n+1)!\,${cb}^{n+1}}»\cdot«fl:\frac{n!\,${cb}^n}{n}»\right|`,
          R`${RATIO} «=:=» \frac{«a1:n + 1»}{«a2:n»}\cdot\frac{«f1:n!»}{«f2:(n+1)!»}\cdot\left|\frac{«c1:${cb}^{n}»}{«c2:${cb}^{n+1}»}\right|`,
          R`${RATIO} «=:=» \frac{«a1:n + 1»}{«a2:n»}\cdot«f:\frac{1}{n + 1}»\cdot«cc:\frac{1}{${ac}}»`,
          R`${RATIO} «=:=» \frac{1}{«cc:${ac}»\,«a2:n»}`,
          R`L «=:=» \lim_{n\to\infty}\frac{1}{«cc:${ac}»\,«a2:n»} «E:= «L:0»»`,
          R`«L:L = 0 < 1» \quad\Longrightarrow\quad \text{the series converges absolutely}`,
        ];
      },
      S: (v, F) => ({ inner: R`«cc:${F.n(F.X.abs(v.c))}»\,«a2:n»` }),
    },
    sym: { inner: R`«a2:n»\,«cc:|c|»` },
    lines: (S) => ({ 5: [R`L «=:=» \lim_{n\to\infty}\frac{1}{${S.inner}}`] }),
  },
  {
    id: 'ratio-2n-fact', title: 'Ratio of coefficients with (2n)!', family: 'series', node: 'ratio-test',
    blurb: 'Raising $n$ by one raises $2n$ by two, so the bigger factorial unfolds by two factors.',
    vars: { n: 'int' },
    steps: [
      { tex: R`c_n «=:=» «t:\frac{(-1)^n}{(2n)!}»`, say: R`The coefficients of $\sum (-1)^n \dfrac{z^n}{(2n)!}$.` },
      {
        beats: [{ tex: R`${CRATIO} «=:=» \left|«nx:\frac{(-1)^{n+1}}{(2n+2)!}»«fl:\div\frac{(-1)^n}{(2n)!}»\right|`, from: { nx: 't', fl: 't' }, fresh: true, focus: ['nx', 'fl'], act: 'Next coefficient divided by this one', v: 'abs(((-1)^(n + 1)/fact(2*n + 2))/((-1)^n/fact(2*n)))' }],
        tex: R`${CRATIO} «=:=» \left|«nx:\frac{(-1)^{n+1}}{(2n+2)!}»«fl:\cdot\frac{(2n)!}{(-1)^n}»\right|`, focus: ['fl'], act: 'Dividing by a fraction: flip it', v: 'abs((-1)^(n + 1)/fact(2*n + 2)*(fact(2*n)/(-1)^n))', say: R`Next over this. In the next coefficient $n$ becomes $n + 1$, so $2n$ becomes $2n + 2$.` },
      { tex: R`${CRATIO} «=:=» \frac{«f1:(2n)!»}{«f2:(2n+2)!»}`, say: R`The signs have modulus 1 and drop out.`, eq: ['abs((-1)^(n + 1)/fact(2*n + 2)*(fact(2*n)/(-1)^n))', 'fact(2*n)/fact(2*n + 2)'] },
      { tex: R`${CRATIO} «=:=» \frac{«f1:(2n)!»}{«g:(2n+2)(2n+1)»\,«f2:(2n)!»}`, from: { g: 'f2' }, say: R`Unfold the bigger factorial **two** steps: $(2n+2)! = (2n+2)(2n+1)(2n)!$.`, eq: ['fact(2*n + 2)', '(2*n + 2)*(2*n + 1)*fact(2*n)'] },
      { tex: R`${CRATIO} «=:=» \frac{«o:1»}{«g:(2n+2)(2n+1)»}`, cancel: [['f1', 'f2']], focus: ['f1', 'f2', 'o'], pair: true, act: R`Cancel $(2n)!$ top and bottom`, say: R`$(2n)!$ cancels.`, eq: ['fact(2*n)/fact(2*n + 2)', '1/((2*n + 2)*(2*n + 1))'] },
      {
        beats: [{ tex: R`\lim_{n\to\infty}\frac{1}{«g:(2n+2)(2n+1)»} = «L:0»`, fresh: true, focus: ['g', 'L'], act: R`Let $n \to \infty$`, eq: ['1/((2*n + 2)*(2*n + 1))', '0'], at: { n: 1e5 }, tol: 1e-6 }],
        tex: R`\lim_{n\to\infty}\frac{1}{«g:(2n+2)(2n+1)»} = «L:0» «P:\quad\Longrightarrow\quad «rho:\rho = \infty»»`, focus: ['P'], act: 'Read off the radius', say: R`The limit is $0$, so $L = |z|\cdot 0 = 0 < 1$ for every $z$: the series converges on the whole plane.`, eq: ['1/((2*n + 2)*(2*n + 1))', '0'], at: { n: 1e5 }, tol: 1e-6 },
    ],
  },
  {
    id: 'ratio-n-fact', title: 'Ratio of coefficients n!: radius 0', family: 'series', node: 'radius',
    blurb: 'A factorial on top grows faster than any power can shrink.',
    vars: { n: 'int' },
    steps: [
      { tex: R`c_n «=:=» «t:n!»`, say: R`The coefficients of $\sum n!\,z^n$.` },
      { tex: R`${CRATIO} «=:=» \frac{«nx:(n+1)!»}{«fl:n!»}`, from: { nx: 't', fl: 't' }, fresh: true, focus: ['nx', 'fl'], act: 'Next coefficient over this one', v: 'fact(n + 1)/fact(n)', say: R`Next coefficient over this one.` },
      { tex: R`${CRATIO} «=:=» \frac{«g:(n+1)»\,«nx:n!»}{«fl:n!»}`, from: { g: 'nx' }, say: R`Unfold the bigger factorial one step: $(n+1)! = (n+1)\,n!$.`, eq: ['fact(n + 1)', '(n + 1)*fact(n)'] },
      { tex: R`${CRATIO} «=:=» «g:n + 1»`, cancel: [['nx', 'fl']], say: R`$n!$ cancels.`, eq: ['fact(n + 1)/fact(n)', 'n + 1'] },
      {
        beats: [{ tex: R`\lim_{n\to\infty}\left(«g:n + 1»\right) = «L:\infty»`, fresh: true, focus: ['g', 'L'], act: R`Let $n \to \infty$`, le: ['1000', 'n + 1'], at: { n: 1e7 } }],
        tex: R`\lim_{n\to\infty}\left(«g:n + 1»\right) = «L:\infty» «P:\quad\Longrightarrow\quad «rho:\rho = 0»»`, focus: ['P'], act: 'Read off the radius', le: ['1000', 'n + 1'], at: { n: 1e7 }, say: R`For any $z \ne 0$ the ratio of terms is $(n + 1)|z| \to \infty$, which is more than 1: the series diverges. It converges only at the centre.` },
    ],
  },
  {
    id: 'ratio-central', title: 'Ratio of coefficients (n!)²/(2n)!: radius 4', family: 'series', node: 'radius',
    blurb: 'Two factorials on top, a double one underneath. Unfold each, cancel, and a limit of $\\tfrac14$ is left.',
    vars: { n: 'int' },
    steps: [
      { tex: R`c_n «=:=» «t:\frac{(n!)^2}{(2n)!}»`, say: R`The coefficients of $\sum \dfrac{(n!)^2}{(2n)!}\,z^n$.` },
      {
        beats: [{ tex: R`\frac{c_{n+1}}{c_n} «=:=» «nx:\frac{((n+1)!)^2}{(2n+2)!}»«fl:\div\frac{(n!)^2}{(2n)!}»`, from: { nx: 't', fl: 't' }, fresh: true, focus: ['nx', 'fl'], act: 'Next coefficient divided by this one', v: '(fact(n + 1)^2/fact(2*n + 2))/(fact(n)^2/fact(2*n))' }],
        tex: R`\frac{c_{n+1}}{c_n} «=:=» «nx:\frac{((n+1)!)^2}{(2n+2)!}»«fl:\cdot\frac{(2n)!}{(n!)^2}»`, focus: ['fl'], act: 'Dividing by a fraction: flip it', v: 'fact(n + 1)^2/fact(2*n + 2)*(fact(2*n)/fact(n)^2)', say: R`Next over this: the coefficient flips.` },
      { tex: R`\frac{c_{n+1}}{c_n} «=:=» «a:\left(\frac{(n+1)!}{n!}\right)^{2}»\cdot«b:\frac{(2n)!}{(2n+2)!}»`, from: { a: ['nx', 'fl'], b: ['nx', 'fl'] }, fresh: true, focus: ['nx', 'fl', 'a', 'b'], act: 'Regroup: like factorials together', v: '(fact(n + 1)/fact(n))^2*(fact(2*n)/fact(2*n + 2))', say: R`Regroup: single factorials together, double factorials together.` },
      { tex: R`\frac{c_{n+1}}{c_n} «=:=» \frac{«a:(n+1)^2»}{«b:(2n+2)(2n+1)»}`, say: R`$(n+1)! = (n+1)\,n!$ and $(2n+2)! = (2n+2)(2n+1)(2n)!$.`, eq: ['fact(n + 1)^2/fact(2*n + 2)*(fact(2*n)/fact(n)^2)', '(n + 1)^2/((2*n + 2)*(2*n + 1))'] },
      {
        beats: [{ tex: R`\frac{c_{n+1}}{c_n} «=:=» \frac{«a:(n+1)^2»}{«b:2(n+1)(2n+1)»}`, focus: ['b'], act: R`Write $2n + 2$ as $2(n + 1)$`, eq: ['(2*n + 2)*(2*n + 1)', '2*(n + 1)*(2*n + 1)'] }],
        tex: R`\frac{c_{n+1}}{c_n} «=:=» \frac{«a:n + 1»}{«b:2(2n+1)»}`, focus: ['a', 'b'], pair: true, act: R`Cancel one $n + 1$`, say: R`$2n + 2 = 2(n + 1)$: one factor $n + 1$ cancels.`, eq: ['(n + 1)^2/((2*n + 2)*(2*n + 1))', '(n + 1)/(2*(2*n + 1))'] },
      {
        beats: [{ tex: R`\lim_{n\to\infty}\frac{«a:n + 1»}{«b:2(2n+1)»} = «L:\frac14»`, fresh: true, focus: ['a', 'b', 'L'], act: R`Let $n \to \infty$`, eq: ['(n + 1)/(2*(2*n + 1))', '1/4'], at: { n: 1e8 }, tol: 1e-6 }],
        tex: R`\lim_{n\to\infty}\frac{«a:n + 1»}{«b:2(2n+1)»} = «L:\frac14» «P:\quad\Longrightarrow\quad «rho:\rho = 4»»`, focus: ['P'], act: 'The radius is the reciprocal', say: R`Top and bottom both grow like $n$: the limit is the ratio of the leading coefficients, $\tfrac{1}{4}$. The radius is its reciprocal.`, eq: ['(n + 1)/(2*(2*n + 1))', '1/4'], at: { n: 1e8 }, tol: 1e-6 },
    ],
  },
  {
    id: 'ratio-nn', title: 'Ratio of coefficients nⁿ/n!: radius 1/e', family: 'series', node: 'radius',
    blurb: 'After the factorials cancel, the ratio is the sequence that defines $e$.',
    vars: { n: 'int' },
    steps: [
      { tex: R`c_n «=:=» «t:\frac{n^n}{n!}»`, say: R`The coefficients of $\sum \dfrac{n^n}{n!}\,z^n$.` },
      {
        beats: [{ tex: R`\frac{c_{n+1}}{c_n} «=:=» «nx:\frac{(n+1)^{n+1}}{(n+1)!}»«fl:\div\frac{n^n}{n!}»`, from: { nx: 't', fl: 't' }, fresh: true, focus: ['nx', 'fl'], act: 'Next coefficient divided by this one', v: '((n + 1)^(n + 1)/fact(n + 1))/(n^n/fact(n))' }],
        tex: R`\frac{c_{n+1}}{c_n} «=:=» «nx:\frac{(n+1)^{n+1}}{(n+1)!}»«fl:\cdot\frac{n!}{n^n}»`, focus: ['fl'], act: 'Dividing by a fraction: flip it', v: '(n + 1)^(n + 1)/fact(n + 1)*(fact(n)/n^n)', say: R`Next over this: the coefficient flips.` },
      { tex: R`\frac{c_{n+1}}{c_n} «=:=» \frac{«p:(n+1)^{n+1}»}{«q:(n+1)»\,«r:n^n»}`, from: { p: ['nx'], q: ['nx', 'fl'], r: ['fl'] }, say: R`$(n+1)! = (n+1)\,n!$: the factorials leave one factor $n + 1$ underneath.`, eq: ['(n + 1)^(n + 1)/fact(n + 1)*(fact(n)/n^n)', '(n + 1)^(n + 1)/((n + 1)*n^n)'] },
      { tex: R`\frac{c_{n+1}}{c_n} «=:=» «Q:\frac{«p:(n+1)^{n}»}{«r:n^n»}»`, say: R`That factor takes one off the power on top.`, eq: ['(n + 1)^(n + 1)/((n + 1)*n^n)', '(n + 1)^n/n^n'] },
      {
        beats: [{ tex: R`\frac{c_{n+1}}{c_n} «=:=» «p:\left(\frac{n + 1}{n}\right)^{n}»`, from: { p: ['r'] }, focus: ['Q', 'p', 'r'], act: 'Same power top and bottom: one power', eq: ['(n + 1)^n/n^n', '((n + 1)/n)^n'] }],
        tex: R`\frac{c_{n+1}}{c_n} «=:=» «p:\left(1 + \frac1n\right)^{n}»`, focus: ['p'], act: R`Split: $\frac{n + 1}{n} = 1 + \frac1n$`, say: R`Same power top and bottom: one power of the quotient, and $\dfrac{n + 1}{n} = 1 + \dfrac1n$.`, eq: ['(n + 1)^n/n^n', '(1 + 1/n)^n'] },
      {
        beats: [{ tex: R`\lim_{n\to\infty}«p:\left(1 + \frac1n\right)^{n}» = «L:e»`, fresh: true, focus: ['p', 'L'], act: R`Let $n \to \infty$: this is $e$`, eq: ['(1 + 1/n)^n', 'e'], at: { n: 1e7 }, tol: 1e-6 }],
        tex: R`\lim_{n\to\infty}«p:\left(1 + \frac1n\right)^{n}» = «L:e» «P:\quad\Longrightarrow\quad «rho:\rho = \frac1e»»`, focus: ['P'], act: 'The radius is the reciprocal', say: R`This limit is the definition of $e$. The radius is its reciprocal.`, eq: ['(1 + 1/n)^n', 'e'], at: { n: 1e7 }, tol: 1e-6 },
    ],
  },
  {
    id: 'root-test', title: 'Root test: an n-th power as coefficient', family: 'series', node: 'radius',
    blurb: 'When the whole coefficient is an $n$-th power, take the $n$-th root instead of a ratio.',
    vars: { n: 'int' },
    steps: [
      { tex: R`c_n «=:=» \left(«b:\frac{3n + 7}{4n + 2}»\right)^{«n:n»}`, say: R`The whole coefficient is an $n$-th power.` },
      {
        beats: [{ tex: R`|c_n|^{1/n} «=:=» «P:\left(\left(«b:\frac{3n + 7}{4n + 2}»\right)^{«n:n»}\right)^{1/n}»`, fresh: true, focus: ['P'], act: R`Take the $n$-th root of both sides`, v: '(((3*n + 7)/(4*n + 2))^n)^(1/n)' }],
        tex: R`|c_n|^{1/n} «=:=» «b:\frac{3n + 7}{4n + 2}»`, focus: ['P', 'b'], act: 'The root undoes the power', v: '(3*n + 7)/(4*n + 2)', say: R`**The $n$-th root undoes the $n$-th power.** The base is positive, so nothing else changes.`, eq: ['(((3*n + 7)/(4*n + 2))^n)^(1/n)', '(3*n + 7)/(4*n + 2)'] },
      { tex: R`|c_n|^{1/n} «=:=» \frac{«t:3 + \frac7n»}{«u:4 + \frac2n»}`, from: { t: ['b'], u: ['b'] }, say: R`Divide top and bottom by $n$.`, eq: ['(3*n + 7)/(4*n + 2)', '(3 + 7/n)/(4 + 2/n)'] },
      {
        beats: [{ tex: R`\lim_{n\to\infty}|c_n|^{1/n} «=:=» «l:\lim_{n\to\infty}»«Q:\frac{«t:3 + \frac7n»}{«u:4 + \frac2n»}»`, fresh: true, focus: ['t', 'u'], act: R`Let $n \to \infty$`, eq: ['(3 + 7/n)/(4 + 2/n)', '3/4'], at: { n: 1e8 }, tol: 1e-6 }],
        tex: R`\lim_{n\to\infty}|c_n|^{1/n} «=:=» «Q:\frac{«t:3»}{«u:4»}»`, every: true, focus: ['l', 'Q', 't', 'u'], act: R`$\tfrac7n \to 0$ and $\tfrac2n \to 0$`, say: R`$\tfrac7n \to 0$ and $\tfrac2n \to 0$.`, eq: ['(3 + 7/n)/(4 + 2/n)', '3/4'], at: { n: 1e8 }, tol: 1e-6 },
      {
        beats: [{ tex: R`«rho:\rho» «=:=» \frac{1}{\lim |c_n|^{1/n}}`, fresh: true, focus: ['rho'], act: 'Cauchy: the radius is one over the limit', eq: ['1/(3/4)', '4/3'] }],
        tex: R`«rho:\rho» «=:=» \frac{1}{\lim |c_n|^{1/n}} «E:= \frac{«u:4»}{«t:3»}»`, focus: ['E'], act: R`One over $\tfrac34$ is $\tfrac43$`, eq: ['1/(3/4)', '4/3'], say: R`**Cauchy’s root test:** the radius is the reciprocal of that limit.` },
    ],
  },
  {
    id: 'ratio-z2n', title: 'Ratio test for Σ cₙ z²ⁿ: the radius is √R', family: 'series', node: 'radius',
    blurb: 'The powers of $z$ now jump by two, so the ratio carries $|z|^2$ instead of $|z|$.',
    vars: { z: 'C', R: 'pos', n: 'int', d: 'disk' }, let: { w: 'sqrt(R)*d' },
    steps: [
      { tex: R`\sum_{n=0}^{\infty} «t:c_n z^{2n}», \qquad \lim_{n\to\infty}\left|\frac{c_{n+1}}{c_n}\right| = \frac1R`, say: R`The series $\sum c_n z^n$ has radius $R$ from the ratio test. The new terms are $\zeta_n = c_n z^{2n}$.` },
      { tex: R`${RATIO} «=:=» \left|\frac{«c1:c_{n+1}»\,«z1:z^{2n+2}»}{«c0:c_n»\,«z0:z^{2n}»}\right|`, from: { c1: 't', z1: 't', c0: 't', z0: 't' }, fresh: true, focus: ['c1', 'z1', 'c0', 'z0'], act: 'Next term over this term', v: 'abs(R^(-(n + 1))*z^(2*n + 2)/(R^(-n)*z^(2*n)))', say: R`Next term over this term. Raising $n$ by one raises $2n$ by **two**.` },
      {
        beats: [
          { tex: R`${RATIO} «=:=» «W:\left|\frac{«c1:c_{n+1}»}{«c0:c_n»}\cdot\frac{«z1:z^{2n+2}»}{«z0:z^{2n}»}\right|»`, fresh: true, focus: ['c1', 'z1', 'c0', 'z0'], act: 'Split: coefficients, then powers', v: 'abs(R^(-(n + 1))/R^(-n)*(z^(2*n + 2)/z^(2*n)))' },
          { tex: R`${RATIO} «=:=» «W:«c:\left|\frac{«c1:c_{n+1}»}{«c0:c_n»}\right|»\cdot«z:\left|\frac{«z1:z^{2n+2}»}{«z0:z^{2n}»}\right|»»`, focus: ['W', 'c', 'z'], act: 'The modulus of a product: one each', v: 'abs(R^(-(n + 1))/R^(-n))*abs(z^(2*n + 2)/z^(2*n))' },
        ],
        tex: R`${RATIO} «=:=» «c:\left|\frac{c_{n+1}}{c_n}\right|»\cdot«z:|z|^2»`, from: { z: ['z1', 'z0'] }, focus: ['z', 'z1', 'z0'], act: R`$z^{2n+2}$ over $z^{2n}$ is $z^2$`, say: R`$\dfrac{z^{2n+2}}{z^{2n}} = z^2$. The coefficients stay together.`, eq: ['abs(R^(-(n + 1))*z^(2*n + 2)/(R^(-n)*z^(2*n)))', 'abs(R^(-(n + 1))/R^(-n))*abs(z)^2'] },
      {
        beats: [{ tex: R`L «=:=» «c:\frac1R»\cdot«z:|z|^2»`, fresh: true, focus: ['c'], act: R`Let $n \to \infty$: the ratio tends to $\frac1R$`, eq: ['abs(R^(-(n + 1))/R^(-n))', '1/R'] }],
        tex: R`L «=:=» «c:\frac1R»\cdot«z:|z|^2» «E:= \frac{|z|^2}{R}»`, focus: ['E'], act: 'Write it as one fraction', say: R`Take $n \to \infty$: the coefficient ratio tends to $\tfrac1R$. (Checked on $c_n = R^{-n}$.)`, eq: ['abs(R^(-(n + 1))/R^(-n))*abs(z)^2', 'abs(z)^2/R'] },
      {
        beats: [
          { tex: R`L < 1 \iff «z:|z|^2» < «c:R»`, fresh: true, focus: ['z', 'c'], act: R`Solve $L < 1$: multiply by $R$`, le: ['abs(w)^2', 'R'] },
          { tex: R`L < 1 \iff «z:|z|^2» < «c:R» «S:\iff |z| < \sqrt R»`, focus: ['S'], act: 'Take the square root of both sides', le: ['abs(w)', 'sqrt(R)'] },
        ],
        tex: R`L < 1 \iff «z:|z|^2» < «c:R» «S:\iff |z| < \sqrt R» «P:\quad\Longrightarrow\quad «rho:\rho = \sqrt R»»`, focus: ['P'], act: 'Read off the radius', say: R`Solve $L < 1$. Squaring is increasing on numbers $\ge 0$, so taking the square root keeps the inequality.`, le: ['abs(w)^2/R', '1'] },
    ],
  },
  // ------------------------------------------------------------------------------------------ a two-line classic
  {
    id: 'newton-linear', title: 'Newton’s method on az + b: one step', family: 'additive', node: 'linear-eq',
    blurb: 'For a straight line the Newton step lands on the root at once: the $z$ cancels.',
    vars: { a: 'C', b: 'C', z: 'C' },
    steps: [
      { tex: R`N(z) «=:=» «z:z» - \frac{«f:f(z)»}{«fp:f'(z)»}`, say: R`The Newton step.` },
      { tex: R`N(z) «=:=» «z:z» - \frac{«f:a z + b»}{«fp:a»}`, say: R`Plug in $f(z) = az + b$ and $f'(z) = a$, with $a \ne 0$.` },
      { tex: R`N(z) «=:=» «z:z» «z2:- z» «b:- \frac{b}{a}»`, from: { z2: ['f', 'fp'], b: ['f', 'fp'] }, say: R`Split the fraction: $\dfrac{az}{a} = z$ and $\dfrac{b}{a}$ stays. The minus goes onto both.`, eq: ['z - (a*z + b)/a', 'z - z - b/a'] },
      { tex: R`N(z) «=:=» «b:-\frac{b}{a}»`, cancel: [['z', 'z2']], say: R`$z - z = 0$. Whatever the starting point, one step gives the root $-\tfrac{b}{a}$.`, eq: ['z - (a*z + b)/a', '-b/a'] },
    ],
  },
]);
