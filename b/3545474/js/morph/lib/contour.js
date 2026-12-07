// js/morph/lib/contour.js — morphs of the integral moves on worked problems: parameterize a contour and substitute
// z(t), dz = z'(t) dt; integrals in t by parts; antiderivatives at the two ends; ML bounds with the triangle
// inequality; Cauchy's integral formula for f and for its derivatives.
// The shape of a morph is described at the top of ./base.js. The display rules are in docs/research/step-algebra.md.
const R = String.raw;

import { isZero, isOne, co, tm, cpi, zMinus, piC, realOnly, cterm, same } from './tex-util.js';

const ML_C = R`\left|\int_C f(z)\,dz\right|`;

export const CONTOUR = [
  // ------------------------------------------------------------------------------------------ parameterize
  {
    id: 'param-circle-zbar', title: 'Parameterize a circle: ∮ z̄ dz', family: 'calculus', node: 'contour',
    blurb: 'The four moves of every contour integral: name $z(t)$, differentiate, substitute, integrate in $t$.',
    vars: { r: 'pos', theta: 'angle' },
    steps: [
      { tex: R`\oint_{|z| = r} «f:\bar z»\,«dz:dz»`, say: R`Once counterclockwise round the circle $|z| = r$. The integrand $\bar z$ is not analytic, so no theorem gives the answer: parameterize.` },
      { tex: R`\oint_{|z| = r} «f:\bar z»\,«dz:dz», \qquad «zt:z(t) = r e^{it}», \quad 0 \le t \le 2\pi`, say: R`**Parameterize.** A circle of radius $r$ about $0$, once counterclockwise.` },
      { tex: R`\oint_{|z| = r} «f:\bar z»\,«dz:dz», \qquad «zt:z(t) = r e^{it}», \quad «zp:z'(t) = i\,r e^{it}»`, from: { zp: 'zt' }, say: R`**Differentiate** $z(t)$ in $t$. The constant $i$ comes down from the exponent.` },
      { tex: R`\int_0^{2\pi} «f:r e^{-it}»\cdot«dz:i\,r e^{it}\,dt»`, say: R`**Substitute.** $z$ becomes $z(t)$, so $\bar z = r e^{-it}$. And $dz$ becomes $z'(t)\,dt$.`, eq: ['loop(z, 0, r, conj(z))', 'int(t, 0, 2*pi, r*exp(-i*t)*i*r*exp(i*t))'] },
      { tex: R`\int_0^{2\pi} «k:i\,r^2»\,dt`, from: { k: ['f', 'dz'] }, say: R`$e^{-it}e^{it} = 1$. What is left is a constant.`, eq: ['r*exp(-i*theta)*i*r*exp(i*theta)', 'i*r^2'] },
      { tex: R`«k:i\,r^2»\cdot 2\pi = 2\pi i\,r^2`, say: R`**Integrate** a constant over an interval of length $2\pi$. The answer is not $0$: $\bar z$ is not analytic.`, eq: ['loop(z, 0, r, conj(z))', '2*pi*i*r^2'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'loop(z, 0, r, conj(z))', answer: (v, F) => ({ re: 0, im: 2 * Math.PI * v.r.re * v.r.re }),
      vars: [{ sym: 'r', keys: ['zt'] }],
      presets: [{ r: '4' }, { r: '1' }, { r: '2' }],
      ok: (v) => (realOnly(v.r) && v.r.re > 0 ? true : 'r must be a positive real number.'),
      steps: (v, F) => {
        const r = v.r.re;
        const k = co(v.r, F);
        const head = R`\oint_{|z| = ${F.n(r)}} «f:\bar z»\,«dz:dz»`;
        return [
          head,
          R`${head}, \qquad «zt:z(t) = ${k}e^{it}», \quad 0 \le t \le 2\pi`,
          R`${head}, \qquad «zt:z(t) = ${k}e^{it}», \quad «zp:z'(t) = ${k}i\,e^{it}»`,
          R`\int_0^{2\pi} «f:${k}e^{-it}»\cdot«dz:${k}i\,e^{it}\,dt»`,
          R`\int_0^{2\pi} «k:${co({ re: r * r, im: 0 }, F)}i»\,dt`,
          R`«k:${co({ re: r * r, im: 0 }, F)}i»\cdot 2\pi = ${piC({ re: 0, im: 2 * r * r }, F)}`,
        ];
      },
    },
  },
  {
    id: 'param-circle-clockwise', title: 'A clockwise circle: ∫ dz/z', family: 'calculus', node: 'contour',
    blurb: 'Clockwise means the angle runs backwards. The sign of the answer flips.',
    vars: { r: 'pos', theta: 'angle' },
    steps: [
      { tex: R`\int_{C_r^-(0)} \frac{«dz:dz»}{«z:z»}`, say: R`The circle $|z| = r$, once **clockwise**.` },
      { tex: R`\int_{C_r^-(0)} \frac{«dz:dz»}{«z:z»}, \qquad «zt:z(t) = r e^{-it}», \quad 0 \le t \le 2\pi`, say: R`**Parameterize.** A minus in the exponent makes the angle run backwards.` },
      { tex: R`\int_{C_r^-(0)} \frac{«dz:dz»}{«z:z»}, \qquad «zt:z(t) = r e^{-it}», \quad «zp:z'(t) = -i\,r e^{-it}»`, from: { zp: 'zt' }, say: R`**Differentiate.** The constant $-i$ comes down.` },
      { tex: R`\int_0^{2\pi} \frac{«dz:-i\,r e^{-it}\,dt»}{«z:r e^{-it}»}`, say: R`**Substitute** $z = z(t)$ and $dz = z'(t)\,dt$.`, eq: ['int(t, 0, 2*pi, -i*r*exp(-i*t)/(r*exp(-i*t)))', '-2*pi*i'] },
      { tex: R`\int_0^{2\pi} «m:-i»\,dt`, from: { m: ['dz', 'z'] }, say: R`$r e^{-it}$ on top meets $r e^{-it}$ underneath and cancels.`, eq: ['-i*r*exp(-i*theta)/(r*exp(-i*theta))', '-i'] },
      { tex: R`«m:-i»\cdot 2\pi = -2\pi i`, say: R`**Integrate.** Counterclockwise gives $2\pi i$. Clockwise gives the opposite.`, eq: ['-loop(z, 0, r, 1/z)', '-2*pi*i'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: '-loop(z, 0, r, 1/z)', answer: (v, F) => ({ re: 0, im: -2 * Math.PI }),
      vars: [{ sym: 'r', keys: ['zt'] }],
      presets: [{ r: '2' }, { r: '1' }, { r: '5' }],
      ok: (v) => (realOnly(v.r) && v.r.re > 0 ? true : 'r must be a positive real number.'),
      steps: (v, F) => {
        const k = co(v.r, F);
        const head = R`\int_{C_{${F.n(v.r.re)}}^-(0)} \frac{«dz:dz»}{«z:z»}`;
        return [
          head,
          R`${head}, \qquad «zt:z(t) = ${k}e^{-it}», \quad 0 \le t \le 2\pi`,
          R`${head}, \qquad «zt:z(t) = ${k}e^{-it}», \quad «zp:z'(t) = -${k}i\,e^{-it}»`,
          R`\int_0^{2\pi} \frac{«dz:-${k}i\,e^{-it}\,dt»}{«z:${k}e^{-it}»}`,
          R`\int_0^{2\pi} «m:-i»\,dt`,
          R`«m:-i»\cdot 2\pi = -2\pi i`,
        ];
      },
    },
  },
  {
    id: 'param-segment-zbar', title: 'Parameterize a segment: ∫ z̄ dz from a to b', family: 'calculus', node: 'contour',
    blurb: 'A straight line from $a$ to $b$ is $a + t(b - a)$. Then $dz$ is the constant $b - a$ times $dt$.',
    vars: { a: 'C', b: 'C' },
    steps: [
      { tex: R`\int_C «f:\bar z»\,«dz:dz», \qquad C:\ «a:a» \to «b:b»`, say: R`The straight line from $a$ to $b$.` },
      { tex: R`z(t) «=:=» «a:a» + t\,«d:(b - a)», \qquad 0 \le t \le 1`, from: { d: 'b' }, say: R`**Parameterize.** Start, plus $t$ times (end minus start). At $t = 0$ it is $a$, at $t = 1$ it is $b$.` },
      { tex: R`z'(t) «=:=» «d:b - a»`, say: R`**Differentiate.** Only the $t$ term survives: a constant.` },
      { tex: R`\int_0^1 «f:\overline{a + t(b - a)}»\;«dz:(b - a)\,dt»`, say: R`**Substitute** $z = z(t)$ and $dz = z'(t)\,dt$.`, eq: ['int(t, 0, 1, conj(a + t*(b - a))*(b - a))', '(b - a)*conj(a + b)/2'] },
      { tex: R`«dz:(b - a)»\int_0^1 «f:\left(\bar a + t\,\overline{(b - a)}\right)»dt`, say: R`The conjugate of a sum is the sum of the conjugates, and $t$ is real. The constant $b - a$ comes out in front.` },
      { tex: R`«dz:(b - a)»\left[«f:\bar a\,t + \overline{(b - a)}\,\tfrac{t^2}{2}»\right]_0^1`, say: R`**Integrate** in $t$: constants are complex, $t$ is real, the rules are the usual ones.` },
      { tex: R`«dz:(b - a)»\left(«f:\bar a + \tfrac12\,\overline{(b - a)}»\right) = (b - a)\cdot\frac{\overline{a + b}}{2}`, say: R`Top end minus bottom end. The bracket is the conjugate of the midpoint.`, eq: ['(b - a)*(conj(a) + conj(b - a)/2)', '(b - a)*conj(a + b)/2'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, conj(a + t*(b - a))*(b - a))', answer: (v, F) => F.X.mul(F.X.sub(v.b, v.a), F.X.add(F.X.conj(v.a), F.X.scale(F.X.conj(F.X.sub(v.b, v.a)), 0.5))),
      vars: [{ sym: 'a', keys: ['a'] }, { sym: 'b', keys: ['b'] }],
      presets: [{ a: '1+i', b: '2-i' }, { a: '0', b: '1+i' }, { a: 'i', b: '1' }],
      ok: (v) => (same(v.a, v.b) ? 'a and b must be different.' : true),
      steps: (v, F) => {
        const X = F.X;
        const { a, b } = v;
        const d = X.sub(b, a);
        const ab = X.conj(a);
        const db = X.conj(d);
        const br = X.add(ab, X.scale(db, 0.5));
        return [
          R`\int_C «f:\bar z»\,«dz:dz», \qquad C:\ «a:${F.c(a)}» \to «b:${F.c(b)}»`,
          R`z(t) «=:=» «a:${F.g(a)}» + t\,«d:(${F.c(d)})», \qquad 0 \le t \le 1`,
          R`z'(t) «=:=» «d:${F.c(d)}»`,
          R`\int_0^1 «f:\overline{${F.g(a)} + t\,(${F.c(d)})}»\;«dz:${F.p(d)}\,dt»`,
          R`«dz:${F.p(d)}»\int_0^1 «f:\left(${F.g(ab)} + t\,(${F.c(db)})\right)»dt`,
          R`«dz:${F.p(d)}»\left[«f:${F.p(ab)}\,t + (${F.c(db)})\,\tfrac{t^2}{2}»\right]_0^1`,
          R`«dz:${F.p(d)}»\cdot«f:${F.p(br)}» = ${F.c(X.mul(d, br))}`,
        ];
      },
    },
  },
  {
    id: 'param-segment-exp', title: 'Parameterize a segment: ∫ e^z dz from a to b', family: 'calculus', node: 'contour',
    blurb: 'The same four moves on an entire integrand. The answer is the antiderivative at the two ends, as it must be.',
    vars: { a: 'C', b: 'C' },
    steps: [
      { tex: R`\int_C e^{«z:z»}\,«dz:dz», \qquad C:\ a \to b`, say: R`The straight line from $a$ to $b$.` },
      { tex: R`z(t) «=:=» a + t\,«d:(b - a)», \qquad 0 \le t \le 1`, say: R`**Parameterize** the segment.` },
      { tex: R`z'(t) «=:=» «d:b - a»`, say: R`**Differentiate.**` },
      { tex: R`\int_0^1 e^{«z:a + t(b - a)»}\,«dz:(b - a)\,dt»`, say: R`**Substitute** $z = z(t)$ and $dz = z'(t)\,dt$.`, eq: ['int(t, 0, 1, exp(a + t*(b - a))*(b - a))', 'exp(b) - exp(a)'] },
      { tex: R`«ea:e^{a}»\int_0^1 «dz:(b - a)»\,e^{«z:t(b - a)»}\,dt`, from: { ea: 'z' }, say: R`A sum in the exponent peels into a product. $e^a$ is a constant and comes out.` },
      { tex: R`«ea:e^{a}»\Big[e^{«z:t(b - a)»}\Big]_0^1`, say: R`**Integrate.** $(b - a)\,e^{t(b - a)}$ is the $t$-derivative of $e^{t(b - a)}$.` },
      { tex: R`«ea:e^{a}»\left(e^{«z:b - a»} - 1\right) = e^{b} - e^{a}`, say: R`Top end minus bottom end. It is $e^z$ at $b$ minus $e^z$ at $a$: the antiderivative shortcut gives the same.`, eq: ['exp(a)*(exp(b - a) - 1)', 'exp(b) - exp(a)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, exp(a + t*(b - a))*(b - a))', answer: (v, F) => F.X.sub(F.X.exp(v.b), F.X.exp(v.a)),
      vars: [{ sym: 'a' }, { sym: 'b' }],
      presets: [{ a: '1', b: '1+pi*i' }, { a: '0', b: 'pi*i/2' }, { a: '0', b: '1+i' }],
      ok: (v) => (same(v.a, v.b) ? 'a and b must be different.' : true),
      steps: (v, F) => {
        const X = F.X;
        const { a, b } = v;
        const d = X.sub(b, a);
        const A = cpi(a, F);
        const D = cpi(d, F);
        const res = X.sub(X.exp(b), X.exp(a));
        return [
          R`\int_C e^{«z:z»}\,«dz:dz», \qquad C:\ ${A} \to ${cpi(b, F)}`,
          R`z(t) «=:=» ${A} + t\,«d:(${D})», \qquad 0 \le t \le 1`,
          R`z'(t) «=:=» «d:${D}»`,
          R`\int_0^1 e^{«z:${A} + t\,(${D})»}\,«dz:(${D})\,dt»`,
          R`«ea:e^{${A}}»\int_0^1 «dz:(${D})»\,e^{«z:t\,(${D})»}\,dt`,
          R`«ea:e^{${A}}»\Big[e^{«z:t\,(${D})»}\Big]_0^1`,
          R`«ea:e^{${A}}»\left(e^{«z:${D}»} - 1\right) = ${F.c(res)}`,
        ];
      },
    },
  },
  {
    id: 'param-segment-z2', title: 'Parameterize a segment: ∫ z² dz from a to b', family: 'calculus', node: 'contour',
    blurb: 'Substitute the segment, integrate in $t$, and the antiderivative $\\tfrac{z^3}{3}$ at the two ends appears.',
    vars: { a: 'C', b: 'C', t: 'real' },
    steps: [
      { tex: R`\int_C «f:z^2»\,«dz:dz», \qquad C:\ a \to b`, say: R`The straight line from $a$ to $b$.` },
      { tex: R`z(t) «=:=» a + t\,«d:(b - a)», \qquad 0 \le t \le 1`, say: R`**Parameterize** the segment.` },
      { tex: R`z'(t) «=:=» «d:b - a»`, say: R`**Differentiate.**` },
      { tex: R`\int_0^1 «f:\big(a + t(b - a)\big)^2»\,«dz:(b - a)\,dt»`, say: R`**Substitute** $z = z(t)$ and $dz = z'(t)\,dt$.`, eq: ['int(t, 0, 1, (a + t*(b - a))^2*(b - a))', '(b^3 - a^3)/3'] },
      { tex: R`\left[\frac{«f:\big(a + t(b - a)\big)^3»}{3}\right]_0^1`, say: R`**Integrate.** The chain rule backwards: the $t$-derivative of this bracket is the line above.`, eq: ['d(t, (a + t*(b - a))^3/3)', '(a + t*(b - a))^2*(b - a)'] },
      { tex: R`\frac{«f:b^3 - a^3»}{3}`, say: R`At $t = 1$ the point is $b$, at $t = 0$ it is $a$. This is $\tfrac{z^3}{3}$ at the two ends: the path did not matter.`, eq: ['int(t, 0, 1, (a + t*(b - a))^2*(b - a))', '(b^3 - a^3)/3'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, (a + t*(b - a))^2*(b - a))', answer: (v, F) => F.X.scale(F.X.sub(F.X.pow(v.b, 3), F.X.pow(v.a, 3)), 1 / 3),
      vars: [{ sym: 'a' }, { sym: 'b' }],
      presets: [{ a: '1', b: '1+i' }, { a: '1', b: 'i' }, { a: '0', b: '2+i' }],
      ok: (v) => (same(v.a, v.b) ? 'a and b must be different.' : true),
      steps: (v, F) => {
        const X = F.X;
        const { a, b } = v;
        const d = X.sub(b, a);
        const zt = R`${F.g(a)} + t\,(${F.c(d)})`;
        const a3 = X.pow(a, 3);
        const b3 = X.pow(b, 3);
        return [
          R`\int_C «f:z^2»\,«dz:dz», \qquad C:\ ${F.c(a)} \to ${F.c(b)}`,
          R`z(t) «=:=» ${F.g(a)} + t\,«d:(${F.c(d)})», \qquad 0 \le t \le 1`,
          R`z'(t) «=:=» «d:${F.c(d)}»`,
          R`\int_0^1 «f:\big(${zt}\big)^2»\,«dz:${F.p(d)}\,dt»`,
          R`\left[\frac{«f:\big(${zt}\big)^3»}{3}\right]_0^1`,
          R`\frac{«f:${F.b(b)}^3 - ${F.b(a)}^3»}{3} = \frac{${F.g(b3)} ${F.m(a3)}}{3} = ${F.c(X.scale(X.sub(b3, a3), 1 / 3))}`,
        ];
      },
    },
  },
  {
    id: 'param-speed', title: 'Two parameterizations, one answer: ∮ z dz', family: 'calculus', node: 'contour',
    blurb: 'The same circle walked at two speeds. The factor $z\'(t)$ pays for the speed, so the two lines end in the same number.',
    vars: {},
    steps: [
      { tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = \int_0^{2\pi} «a1:e^{it}»\cdot«b1:i\,e^{it}»\,dt \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = \int_0^{\pi} «a2:e^{2it}»\cdot«b2:2i\,e^{2it}»\,dt \end{aligned}`, say: R`The unit circle, twice. Each line substitutes its own $z(t)$ and its own $z'(t)\,dt$. The second walks twice as fast for half as long.`, eq: [['int(t, 0, 2*pi, exp(i*t)*i*exp(i*t))', '0'], ['int(t, 0, pi, exp(2*i*t)*2*i*exp(2*i*t))', '0']] },
      { tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «b1:i»\int_0^{2\pi} «a1:e^{2it}»\,dt \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «b2:2i»\int_0^{\pi} «a2:e^{4it}»\,dt \end{aligned}`, say: R`Multiply the exponentials: the exponents add. The constants come out in front.` },
      { tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «b1:i»\left[\frac{«a1:e^{2it}»}{2i}\right]_0^{2\pi} \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «b2:2i»\left[\frac{«a2:e^{4it}»}{4i}\right]_0^{\pi} \end{aligned}`, say: R`Integrate each exponential: divide by the constant in the exponent.`, eq: [['i*(exp(2*i*2*pi) - 1)/(2*i)', '0'], ['2*i*(exp(4*i*pi) - 1)/(4*i)', '0']] },
      { tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «a1:\frac{e^{4\pi i} - e^{0}}{2}» = 0 \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «a2:\frac{e^{4\pi i} - e^{0}}{2}» = 0 \end{aligned}`, say: R`The two lines have become the same expression. A contour integral depends on the curve and its direction, not on how fast it is walked.`, eq: ['(exp(4*pi*i) - exp(0))/2', '0', 'loop(z, 0, 1, z)'] },
    ],
  },
  {
    id: 'param-int-one', title: '∫_C 1 dz = z₁ − z₀ from the parameterization formula', family: 'calculus', node: 'contour',
    blurb: 'With $f = 1$ the formula leaves $\\int z\'(t)\\,dt$, and the real fundamental theorem does the rest, part by part.',
    vars: {},
    steps: [
      { tex: R`\int_C «one:1»\,«dz:dz»`, say: R`Any smooth contour $z(t)$, $a \le t \le b$, from $z_0 = z(a)$ to $z_1 = z(b)$.` },
      { tex: R`\int_a^b «one:1»\cdot«dz:z'(t)\,dt»`, say: R`The parameterization formula with $f(z) = 1$: $dz$ becomes $z'(t)\,dt$.` },
      { tex: R`\int_a^b «dz:\big(x'(t) + i\,y'(t)\big)\,dt»`, say: R`Write $z(t) = x(t) + i\,y(t)$. Then $z'(t) = x'(t) + i\,y'(t)$.` },
      { tex: R`\int_a^b «x:x'(t)»\,dt + i\int_a^b «y:y'(t)»\,dt`, from: { x: ['dz'], y: ['dz'] }, say: R`A complex integral in $t$ is two real integrals glued with $i$.`, eq: ['int(t, 0, 2, 1 + 2*i*t)', 'int(t, 0, 2, 1) + i*int(t, 0, 2, 2*t)'] },
      { tex: R`\big(«x:x(b) - x(a)»\big) + i\,\big(«y:y(b) - y(a)»\big)`, say: R`The real fundamental theorem of calculus, once for each part.`, eq: ['int(t, 0, 2, 1 + 2*i*t)', '(2 - 0) + i*(4 - 0)'] },
      { tex: R`\big(«zb:x(b) + i\,y(b)»\big) - \big(«za:x(a) + i\,y(a)»\big)`, from: { zb: ['x', 'y'], za: ['x', 'y'] }, say: R`Regroup: the two values at $b$ together, the two values at $a$ together.` },
      { tex: R`«zb:z(b)» - «za:z(a)» = z_1 - z_0`, say: R`End minus start. The path between them did not matter.` },
    ],
  },
  {
    id: 'param-int-z', title: '∫_C z dz = (z₁² − z₀²)/2 from the parameterization formula', family: 'calculus', node: 'contour',
    blurb: 'After substituting, the integrand is the $t$-derivative of $\\tfrac12 z(t)^2$.',
    vars: { t: 'real' },
    steps: [
      { tex: R`\int_C «z:z»\,«dz:dz»`, say: R`Any smooth contour $z(t)$, $a \le t \le b$, from $z_0$ to $z_1$.` },
      { tex: R`\int_a^b «z:z(t)»\,«dz:z'(t)\,dt»`, say: R`The parameterization formula: $z$ becomes $z(t)$ and $dz$ becomes $z'(t)\,dt$.` },
      { tex: R`\int_a^b «D:\frac{d}{dt}\left[\frac{z(t)^2}{2}\right]»dt`, from: { D: ['z', 'dz'] }, say: R`The product rule backwards: $\dfrac{d}{dt}\Big[\dfrac{z(t)^2}{2}\Big] = \dfrac{2\,z(t)\,z'(t)}{2} = z(t)\,z'(t)$.`, eq: ['d(t, (t + i*t^2)^2/2)', '(t + i*t^2)*(1 + 2*i*t)'] },
      { tex: R`«D:\frac{z(b)^2}{2} - \frac{z(a)^2}{2}»`, say: R`The fundamental theorem of calculus, on the real and imaginary parts of $\tfrac12 z(t)^2$.` },
      { tex: R`«D:\frac{z_1^2 - z_0^2}{2}»`, say: R`Since $z(a) = z_0$ and $z(b) = z_1$. Only the two ends are left.`, eq: ['int(t, 0, 2, (t + i*t^2)*(1 + 2*i*t))', '((2 + 4*i)^2 - 0^2)/2'] },
    ],
  },
  // ------------------------------------------------------------------------------------------ ML bounds
  {
    id: 'ml-proof', title: 'Why the ML bound holds', family: 'calculus', node: 'ml',
    blurb: 'Parameterize, move the bars inside, replace $|f|$ by its ceiling $M$, and what is left is the length.',
    vars: {},
    steps: [
      { tex: R`${ML_C} «rel:=» \left|\int_a^b «f:f(z(t))»\,«zp:z'(t)»\,dt\right|`, say: R`Parameterize the contour.` },
      { tex: R`${ML_C} «rel:\le» \int_a^b \left|«f:f(z(t))»\,«zp:z'(t)»\right|dt`, say: R`**The bars move inside.** The size of an integral is at most the integral of the size. This is the first $\le$.`, le: ['abs(int(t, 0, pi/2, (2*exp(i*t))^2*2*i*exp(i*t)))', 'int(t, 0, pi/2, abs((2*exp(i*t))^2*2*i*exp(i*t)))'] },
      { tex: R`${ML_C} «rel:\le» \int_a^b «f:|f(z(t))|»\,«zp:|z'(t)|»\,dt`, say: R`The modulus of a product is the product of the moduli. Nothing is lost here.`, eq: ['int(t, 0, pi/2, abs((2*exp(i*t))^2*2*i*exp(i*t)))', 'int(t, 0, pi/2, abs((2*exp(i*t))^2)*abs(2*i*exp(i*t)))'] },
      { tex: R`${ML_C} «rel:\le» \int_a^b «f:M»\,«zp:|z'(t)|»\,dt`, say: R`**Replace $|f|$ by its ceiling.** $z(t)$ is on $C$, where $|f| \le M$. This is the second $\le$.`, le: ['int(t, 0, pi/2, abs((2*exp(i*t))^2)*abs(2*i*exp(i*t)))', 'int(t, 0, pi/2, 4*abs(2*i*exp(i*t)))'] },
      { tex: R`${ML_C} «rel:\le» «f:M»\int_a^b «zp:|z'(t)|»\,dt`, say: R`$M$ is a constant: it comes out.` },
      { tex: R`${ML_C} «rel:\le» «f:M»\cdot«zp:L»`, say: R`$\int_a^b |z'(t)|\,dt$ is the length of the contour. (Checked here on $f = z^2$ over a quarter of $|z| = 2$: $M = 4$, $L = \pi$.)`, eq: ['int(t, 0, pi/2, abs(2*i*exp(i*t)))', 'pi'], le: ['abs(int(t, 0, pi/2, (2*exp(i*t))^2*2*i*exp(i*t)))', '4*pi'] },
    ],
  },
  {
    id: 'ml-triangle', title: 'An ML bound with the triangle inequality', family: 'calculus', node: 'ml',
    blurb: 'A sum on top: bound each piece by its size on the path, add, and multiply by the length.',
    vars: { theta: 'angle', r: 'pos', c: 'C', n: 'int' }, let: { z: 'r*exp(i*theta)' },
    steps: [
      { tex: R`\left|\oint_{|z| = r}\left(z^n + c\right)dz\right| \le «M:M»\cdot«L:L»`, say: R`The ML inequality. Find $M$, a ceiling for $|z^n + c|$ on the circle, and $L$, the length of the circle.` },
      { tex: R`|z^n + c| «rel:\le» «a:|z^n|» + «b:|c|»`, say: R`**Triangle inequality:** the size of a sum is at most the sum of the sizes.`, le: ['abs(z^n + c)', 'abs(z^n) + abs(c)'] },
      { tex: R`|z^n + c| «rel:\le» «a:|z|^n» + «b:|c|»`, say: R`The modulus of a power is the power of the modulus.`, eq: ['abs(z^n)', 'abs(z)^n'] },
      { tex: R`|z^n + c| «rel:\le» «a:r^n» + «b:|c|» = M`, say: R`On the path $|z| = r$. The right side no longer depends on $z$: that is $M$.`, le: ['abs(z^n + c)', 'r^n + abs(c)'] },
      { tex: R`«L:L» «=:=» 2\pi r`, say: R`The length of a circle of radius $r$.`, eq: ['int(t, 0, 2*pi, abs(i*r*exp(i*t)))', '2*pi*r'] },
      { tex: R`\left|\oint_{|z| = r}\left(z^n + c\right)dz\right| \le «M:\left(r^n + |c|\right)»\cdot«L:2\pi r»`, say: R`Multiply. ML gives a ceiling, not the value: here the true integral is $0$.`, le: ['abs(loop(w, 0, r, w^n + c))', '(r^n + abs(c))*2*pi*r'] },
    ],
    sub: {
      vars: [{ sym: 'n', int: true }, { sym: 'r' }, { sym: 'c' }],
      presets: [{ n: '1', r: '1', c: '1' }, { n: '2', r: '2', c: '1' }, { n: '2', r: '3', c: '2i' }],
      ok: (v) => (!(realOnly(v.r) && v.r.re > 0) ? 'r must be a positive real number.' : !(realOnly(v.n) && Number.isInteger(v.n.re) && v.n.re >= 1 && v.n.re <= 6) ? 'Choose n from 1 to 6.' : true),
      steps: (v, F) => {
        const n = v.n.re;
        const r = v.r.re;
        const ac = F.X.abs(v.c);
        const zn = n === 1 ? 'z' : `z^{${n}}`;
        const sum = `${zn} ${F.t(v.c)}`;
        const rn = n === 1 ? F.n(r) : `${F.n(r)}^{${n}}`;
        const M = Math.pow(r, n) + ac;
        const head = R`\left|\oint_{|z| = ${F.n(r)}}\left(${sum}\right)dz\right|`;
        return [
          R`${head} \le «M:M»\cdot«L:L»`,
          R`|${sum}| «rel:\le» «a:|${zn}|» + «b:|${F.c(v.c)}|»`,
          R`|${sum}| «rel:\le» «a:|z|${n === 1 ? '' : `^{${n}}`}» + «b:${F.n(ac)}»`,
          R`|${sum}| «rel:\le» «a:${rn}» + «b:${F.n(ac)}» = ${F.n(M)}`,
          R`«L:L» «=:=» 2\pi\cdot ${F.n(r)} = ${piC({ re: 2 * r, im: 0 }, F)}`,
          R`${head} \le «M:${F.n(M)}»\cdot«L:${piC({ re: 2 * r, im: 0 }, F)}» = ${piC({ re: 2 * r * M, im: 0 }, F)}`,
        ];
      },
    },
  },
  {
    id: 'ml-segment', title: 'An ML bound on a segment: distances underneath', family: 'calculus', node: 'ml',
    blurb: 'A fraction is largest where its bottom is smallest. Each factor underneath is a distance, and a distance has a least value on the path.',
    vars: { s: 'angle' }, let: { y: 'sin(s)^2', z: '2 + i*y' },
    steps: [
      { tex: R`\left|\int_C \frac{dz}{z^2 + 1}\right| \le «M:M»\cdot«L:L», \qquad C:\ 2 \to 2 + i`, say: R`The ML inequality on the vertical segment from $2$ to $2 + i$.` },
      { tex: R`\left|\frac{1}{z^2 + 1}\right| «=:=» \frac{1}{«p:|z + i|»\,«q:|z - i|»}`, say: R`Factor the bottom. $|z + i|$ is the distance from $z$ to $-i$, and $|z - i|$ is the distance from $z$ to $i$.`, eq: ['abs(1/(z^2 + 1))', '1/(abs(z + i)*abs(z - i))'] },
      { tex: R`z = 2 + iy,\ \ 0 \le y \le 1: \qquad «p:|z + i| = \sqrt{4 + (y + 1)^2} \ge \sqrt5»`, say: R`On the path the distance to $-i$ is smallest at the bottom end, $y = 0$.`, eq: ['abs(z + i)', 'sqrt(4 + (y + 1)^2)'], le: ['sqrt(5)', 'abs(z + i)'] },
      { tex: R`«p:|z + i| \ge \sqrt5», \qquad «q:|z - i| = \sqrt{4 + (y - 1)^2} \ge 2»`, say: R`The distance to $i$ is smallest at the top end, $y = 1$.`, eq: ['abs(z - i)', 'sqrt(4 + (y - 1)^2)'], le: ['2', 'abs(z - i)'] },
      { tex: R`\left|\frac{1}{z^2 + 1}\right| \le \frac{1}{«p:\sqrt5»\cdot«q:2»} = M`, say: R`A smaller bottom makes a larger fraction, so the two lower bounds underneath give an **upper** bound for the fraction.`, le: ['abs(1/(z^2 + 1))', '1/(2*sqrt(5))'] },
      { tex: R`«L:L» «=:=» |(2 + i) - 2| = |i| = 1`, say: R`The length of a segment is the distance between its ends.` },
      { tex: R`\left|\int_C \frac{dz}{z^2 + 1}\right| \le «M:\frac{1}{2\sqrt5}»\cdot«L:1» = \frac{1}{2\sqrt5}`, say: R`Multiply $M$ by $L$.`, le: ['abs(int(t, 0, 1, i/((2 + i*t)^2 + 1)))', '1/(2*sqrt(5))'] },
    ],
  },
  // ------------------------------------------------------------------------------------------ Cauchy's formula
  {
    id: 'cif-poly', title: 'Cauchy’s integral formula: name f, read off 2πi f(z₀)', family: 'calculus', node: 'cif',
    blurb: 'One bad point inside, $z - z_0$ alone underneath: the top is $f$, and the loop integral is $2\\pi i\\,f(z_0)$.',
    vars: { a: 'C', b: 'C', z0: 'C' },
    steps: [
      { tex: R`\oint_C \frac{«f:a z^2 + b z»}{«d:z - z_0»}\,dz`, say: R`A simple closed loop, counterclockwise, with $z_0$ inside. Underneath is $z - z_0$ alone.` },
      { tex: R`\oint_C \frac{«f:f(z)»}{«d:z - z_0»}\,dz, \qquad f(z) = a z^2 + b z`, say: R`**Name $f$:** everything except $z - z_0$. Here it is a polynomial, analytic everywhere.` },
      { tex: R`«tp:2\pi i»\,«f:f(z_0)»`, from: { tp: 'd' }, say: R`**Cauchy’s integral formula.** The loop and the $z - z_0$ become "evaluate $f$ at $z_0$, times $2\pi i$".` },
      { tex: R`«tp:2\pi i»\left(«f:a z_0^2 + b z_0»\right)`, say: R`Plug $z_0$ into $f$.`, eq: ['loop(z, z0, 1, (a*z^2 + b*z)/(z - z0))', '2*pi*i*(a*z0^2 + b*z0)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'loop(z, z0, 1, (a*z^2 + b*z)/(z - z0))', answer: (v, F) => F.X.mul({ re: 0, im: 2 * Math.PI }, F.X.add(F.X.mul(v.a, F.X.mul(v.z0, v.z0)), F.X.mul(v.b, v.z0))),
      vars: [{ sym: 'a' }, { sym: 'b' }, { sym: 'z0', tex: 'z_0', keys: ['d'] }],
      presets: [{ a: '-i', b: '1', z0: '1' }, { a: '1', b: '-2', z0: 'i' }, { a: '1', b: '0', z0: '1+i' }],
      steps: (v, F) => {
        const X = F.X;
        const { a, b, z0 } = v;
        const poly = [cterm(a, 'z^2', true, F), cterm(b, 'z', isZero(a), F)].filter(Boolean).join(' ') || '0';
        const fz = X.add(X.mul(a, X.mul(z0, z0)), X.mul(b, z0));
        const at = (k, pw) => (isZero(k) ? '' : `${F.p(k)}\\cdot ${F.b(z0)}${pw}`);
        const plugged = [at(a, '^2'), at(b, '')].filter(Boolean).join(' + ') || '0';
        return [
          R`\oint_C \frac{«f:${poly}»}{«d:${zMinus(z0, F)}»}\,dz`,
          R`\oint_C \frac{«f:f(z)»}{«d:${zMinus(z0, F)}»}\,dz, \qquad f(z) = ${poly}`,
          R`«tp:2\pi i»\,«f:f(${F.c(z0)})»`,
          R`«tp:2\pi i»\left(«f:${plugged}»\right) = 2\pi i\cdot ${F.p(fz)} = ${piC(X.mul({ re: 0, im: 2 }, fz), F)}`,
        ];
      },
    },
  },
  {
    id: 'cif-derivative', title: 'Cauchy’s formula for derivatives: a power underneath', family: 'calculus', node: 'cif',
    blurb: 'Match $(z - z_0)^{n+1}$, read off $n$, differentiate the top $n$ times, and evaluate at $z_0$.',
    vars: { a: 'C', z0: 'C', z: 'C' },
    steps: [
      { tex: R`\oint_C \frac{«f:e^{a z}»}{«d:(z - z_0)^{3}»}\,dz`, say: R`A simple closed loop, counterclockwise, with $z_0$ inside. Underneath is a **power** of $z - z_0$.` },
      { tex: R`\oint_C \frac{«f:f(z)»}{«d:(z - z_0)^{n+1}»}\,dz, \qquad «n:n + 1 = 3 \ \Rightarrow\ n = 2», \qquad f(z) = e^{a z}`, from: { n: 'd' }, say: R`**Match the shape.** The power underneath is $n + 1$, so $n$ is one less. The top is $f$.` },
      { tex: R`\frac{«tp:2\pi i»}{«n:n!»}\,«f:f^{(n)}(z_0)»`, from: { tp: 'd' }, say: R`**The formula for derivatives.** The loop integral is $\dfrac{2\pi i}{n!}$ times the $n$-th derivative of $f$ at $z_0$.` },
      { tex: R`\frac{«tp:2\pi i»}{«n:2!»}\,«f:f''(z_0)»`, say: R`Here $n = 2$: two derivatives, and $2! = 2$ underneath.` },
      { tex: R`f(z) = e^{a z} \ \ \Rightarrow\ \ f'(z) = a\,e^{a z} \ \ \Rightarrow\ \ «f:f''(z) = a^2 e^{a z}»`, say: R`**Differentiate twice.** Each derivative brings down one factor $a$.`, eq: [['d(z, exp(a*z))', 'a*exp(a*z)'], ['d(z, a*exp(a*z))', 'a^2*exp(a*z)']] },
      { tex: R`\frac{«tp:2\pi i»}{«n:2»}\cdot«f:a^2 e^{a z_0}»`, say: R`Evaluate the second derivative at $z_0$.` },
      { tex: R`«r:\pi i\,a^2 e^{a z_0}»`, from: { r: ['tp', 'n', 'f'] }, say: R`Simplify. No integration was done.`, eq: ['loop(w, z0, 1, exp(a*w)/(w - z0)^3)', 'pi*i*a^2*exp(a*z0)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'loop(z, z0, 1, exp(a*z)/(z - z0)^3)', answer: (v, F) => F.X.mul({ re: 0, im: Math.PI }, F.X.mul(F.X.mul(v.a, v.a), F.X.exp(F.X.mul(v.a, v.z0)))),
      vars: [{ sym: 'a', keys: ['f'] }, { sym: 'z0', tex: 'z_0', keys: ['d'] }],
      presets: [{ a: '2', z0: 'pi*i' }, { a: '1', z0: '0' }, { a: 'i', z0: '1' }],
      ok: (v) => (isZero(v.a) ? 'a must not be 0.' : true),
      steps: (v, F) => {
        const X = F.X;
        const { a, z0 } = v;
        const A = co(a, F);
        const ex = `e^{${A}z}`;
        const a2 = X.mul(a, a);
        const w = X.mul(a2, X.exp(X.mul(a, z0)));
        const zm = zMinus(z0, F);
        const at = isZero(z0) ? '0' : cpi(z0, F);
        const atB = at.includes(' ') || at.startsWith('-') ? `(${at})` : at;
        const piw = X.mul({ re: 0, im: 1 }, w);
        return [
          R`\oint_C \frac{«f:${ex}»}{«d:(${zm})^{3}»}\,dz`,
          R`\oint_C \frac{«f:f(z)»}{«d:(${zm})^{n+1}»}\,dz, \qquad «n:n + 1 = 3 \ \Rightarrow\ n = 2», \qquad f(z) = ${ex}`,
          R`\frac{«tp:2\pi i»}{«n:n!»}\,«f:f^{(n)}(${at})»`,
          R`\frac{«tp:2\pi i»}{«n:2!»}\,«f:f''(${at})»`,
          R`f(z) = ${ex} \ \ \Rightarrow\ \ f'(z) = ${A}${ex} \ \ \Rightarrow\ \ «f:f''(z) = ${co(a2, F)}${ex}»`,
          R`\frac{«tp:2\pi i»}{«n:2»}\cdot«f:${co(a2, F)}e^{${isOne(a) ? at : R`${F.p(a)}\cdot ${atB}`}} = ${F.c(w)}»`,
          R`«r:\pi i\cdot ${F.p(w)} = ${piC(piw, F)}»`,
        ];
      },
    },
  },
  {
    id: 'cif-deriv-chain', title: 'Cauchy’s formula for derivatives with a chain rule', family: 'calculus', node: 'cif',
    blurb: 'The same formula when the top needs the chain rule and then the product rule.',
    vars: { z: 'C' },
    steps: [
      { tex: R`\oint_{|z| = 3} \frac{«f:e^{z^2 - 1}»}{«d:(z - 2)^{3}»}\,dz`, say: R`The circle $|z| = 3$, counterclockwise. The bad point is $z_0 = 2$, and $|2| < 3$: inside.` },
      { tex: R`«d:n + 1 = 3 \ \Rightarrow\ n = 2», \qquad «f:f(z) = e^{z^2 - 1}»`, say: R`**Match the shape** $\dfrac{f(z)}{(z - z_0)^{n+1}}$. The top is entire.` },
      { tex: R`\oint_{|z| = 3} \frac{e^{z^2 - 1}}{(z - 2)^{3}}\,dz «=:=» \frac{«tp:2\pi i»}{«d:2!»}\,«f:f''(2)»`, say: R`**The formula for derivatives** with $n = 2$.` },
      { tex: R`f'(z) «=:=» «c:2z»\,«e:e^{z^2 - 1}»`, say: R`**First derivative:** the chain rule. The derivative of the exponent, $2z$, comes out in front.`, eq: ['d(z, exp(z^2 - 1))', '2*z*exp(z^2 - 1)'] },
      { tex: R`f''(z) «=:=» «p1:2\,e^{z^2 - 1}» + «p2:2z\cdot 2z\,e^{z^2 - 1}»`, from: { p1: ['c'], p2: ['c', 'e'] }, say: R`**Second derivative:** the product rule. Differentiate $2z$ and keep the exponential, then keep $2z$ and differentiate the exponential.`, eq: ['d(z, 2*z*exp(z^2 - 1))', '2*exp(z^2 - 1) + 2*z*2*z*exp(z^2 - 1)'] },
      { tex: R`f''(z) «=:=» «k:(4z^2 + 2)»\,e^{z^2 - 1}`, from: { k: ['p1', 'p2'] }, say: R`Factor out the exponential.`, eq: ['2*exp(z^2 - 1) + 2*z*2*z*exp(z^2 - 1)', '(4*z^2 + 2)*exp(z^2 - 1)'] },
      { tex: R`f''(2) «=:=» «k:(4\cdot 4 + 2)»\,e^{4 - 1} = 18\,e^{3}`, say: R`Evaluate at $z_0 = 2$.`, eq: ['(4*2^2 + 2)*exp(2^2 - 1)', '18*exp(3)'] },
      { tex: R`\oint_{|z| = 3} \frac{e^{z^2 - 1}}{(z - 2)^{3}}\,dz «=:=» \frac{2\pi i}{2}\cdot 18\,e^{3} = «r:18\pi i\,e^{3}»`, say: R`Put it into the formula.`, eq: ['loop(w, 0, 3, exp(w^2 - 1)/(w - 2)^3)', '18*pi*i*exp(3)'] },
    ],
  },
  {
    id: 'cif-two-inside', title: 'Two bad points inside: split, then Cauchy twice', family: 'calculus', node: 'cif',
    blurb: 'Partial fractions turn one loop integral with two bad points into two loop integrals with one each.',
    vars: { z: 'C' },
    steps: [
      { tex: R`\oint_{|z| = 2}\frac{e^z}{«d:z^2 + 1»}\,dz`, say: R`A closed loop and a fraction: look for the zeros of the bottom.` },
      { tex: R`\oint_{|z| = 2}\frac{e^z}{«d1:(z - i)»«d2:(z + i)»}\,dz`, from: { d1: ['d'], d2: ['d'] }, say: R`Factor. The bad points are $i$ and $-i$. Both have modulus $1 < 2$: both are inside.` },
      { tex: R`«k:\frac{1}{2i}»\left(\oint_{|z| = 2}\frac{e^z}{«d1:z - i»}\,dz - \oint_{|z| = 2}\frac{e^z}{«d2:z + i»}\,dz\right)`, say: R`**Partial fractions:** $\dfrac{1}{(z - i)(z + i)} = \dfrac{1}{2i}\left(\dfrac{1}{z - i} - \dfrac{1}{z + i}\right)$. Now each integral has one bad point.`, eq: ['1/((z - i)*(z + i))', '1/(2*i)*(1/(z - i) - 1/(z + i))'] },
      { tex: R`«k:\frac{1}{2i}»\left(«d1:2\pi i\,e^{i}» - «d2:2\pi i\,e^{-i}»\right)`, say: R`**Cauchy’s integral formula, twice,** with $f(z) = e^z$: once at $z_0 = i$, once at $z_0 = -i$.`, eq: [['loop(w, 0, 2, exp(w)/(w - i))', '2*pi*i*exp(i)'], ['loop(w, 0, 2, exp(w)/(w + i))', '2*pi*i*exp(-i)']] },
      { tex: R`«k:\pi»\left(«d1:e^{i}» - «d2:e^{-i}»\right)`, say: R`$\dfrac{2\pi i}{2i} = \pi$.` },
      { tex: R`«k:\pi»\cdot«s:2i\sin 1» = 2\pi i\sin 1`, from: { s: ['d1', 'd2'] }, say: R`$e^{i} - e^{-i} = 2i\sin 1$, the exponential form of the sine.`, eq: ['loop(w, 0, 2, exp(w)/(w^2 + 1))', 'pi*(exp(i) - exp(-i))', '2*pi*i*sin(1)'] },
    ],
  },
  // ------------------------------------------------------------------------------------------ integrals in t
  {
    id: 'int-t-cube', title: 'Integrate (t + bi)³: expand, split, integrate, glue', family: 'calculus', node: 'integral',
    blurb: 'A complex function of a real $t$: multiply out, sort into real and imaginary parts, and do two real integrals.',
    vars: { b: 'real', t: 'real' },
    steps: [
      { tex: R`\int_0^1 «p:(t + bi)^3»\,dt`, say: R`$t$ is real and $b$ is a real constant.` },
      { tex: R`\int_0^1\left(«t3:t^3» «t2:+ 3t^2(bi)» «t1:+ 3t(bi)^2» «t0:+ (bi)^3»\right)dt`, from: { t3: ['p'], t2: ['p'], t1: ['p'], t0: ['p'] }, say: R`**Expand** with the binomial pattern $1, 3, 3, 1$.`, eq: ['(t + b*i)^3', 't^3 + 3*t^2*(b*i) + 3*t*(b*i)^2 + (b*i)^3'] },
      { tex: R`\int_0^1\left(«t3:t^3» «t2:+ 3b\,i\,t^2» «t1:- 3b^2\,t» «t0:- b^3\,i»\right)dt`, say: R`Use $i^2 = -1$ and $i^3 = -i$. Two terms are real, two carry an $i$.`, eq: ['(t + b*i)^3', 't^3 + 3*b*i*t^2 - 3*b^2*t - b^3*i'] },
      { tex: R`\int_0^1\left(«t3:t^3» «t1:- 3b^2\,t»\right)dt + i\int_0^1\left(«t2:3b\,t^2» «t0:- b^3»\right)dt`, say: R`**Split.** Real terms in one integral, imaginary terms in the other, with $i$ outside.`, eq: ['(t + b*i)^3', '(t^3 - 3*b^2*t) + i*(3*b*t^2 - b^3)'] },
      { tex: R`\left[«t3:\frac{t^4}{4}» «t1:- \frac{3b^2t^2}{2}»\right]_0^1 + i\left[«t2:b\,t^3» «t0:- b^3\,t»\right]_0^1`, say: R`**Integrate each part:** two ordinary real integrals.`, eq: [['d(t, t^4/4 - 3*b^2*t^2/2)', 't^3 - 3*b^2*t'], ['d(t, b*t^3 - b^3*t)', '3*b*t^2 - b^3']] },
      { tex: R`\left(«t3:\frac14» «t1:- \frac{3b^2}{2}»\right) + i\left(«t2:b» «t0:- b^3»\right)`, say: R`**Glue:** real part plus $i$ times imaginary part.`, eq: ['int(s, 0, 1, (s + b*i)^3)', '(1/4 - 3*b^2/2) + i*(b - b^3)'] },
      { tex: R`\left[\frac{(t + bi)^4}{4}\right]_0^1 = \frac{(1 + bi)^4 - (bi)^4}{4}`, say: R`**Check** with the power rule, treating $i$ as a constant. It is the same number.`, eq: ['((1 + b*i)^4 - (b*i)^4)/4', '(1/4 - 3*b^2/2) + i*(b - b^3)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, (t + b*i)^3)', answer: (v, F) => ({ re: 0.25 - 1.5 * v.b.re * v.b.re, im: v.b.re - v.b.re ** 3 }),
      vars: [{ sym: 'b', real: true, keys: ['p'] }],
      presets: [{ b: '2' }, { b: '-1' }, { b: '1' }],
      ok: (v) => (realOnly(v.b) && v.b.re !== 0 ? true : 'b must be a real number other than 0.'),
      steps: (v, F) => {
        const X = F.X;
        const b = v.b.re;
        const bi = F.ci(b);
        const base = `t ${F.si(b)}`;
        const re = 0.25 - 1.5 * b * b;
        const im = b - b * b * b;
        const p4 = X.pow({ re: 1, im: b }, 4);
        const q4 = X.pow({ re: 0, im: b }, 4);
        return [
          R`\int_0^1 «p:(${base})^3»\,dt`,
          R`\int_0^1\left(«t3:t^3» «t2:+ 3t^2(${bi})» «t1:+ 3t(${bi})^2» «t0:+ (${bi})^3»\right)dt`,
          R`\int_0^1\left(«t3:t^3» «t2:${tm(3 * b, 'i\\,t^2', false, F)}» «t1:${tm(-3 * b * b, 't', false, F)}» «t0:${tm(-b * b * b, 'i', false, F)}»\right)dt`,
          R`\int_0^1\left(«t3:t^3» «t1:${tm(-3 * b * b, 't', false, F)}»\right)dt + i\int_0^1\left(«t2:${tm(3 * b, 't^2', true, F)}» «t0:${F.s(-b * b * b)}»\right)dt`,
          R`\left[«t3:\frac{t^4}{4}» «t1:${tm(-1.5 * b * b, 't^2', false, F)}»\right]_0^1 + i\left[«t2:${tm(b, 't^3', true, F)}» «t0:${tm(-b * b * b, 't', false, F)}»\right]_0^1`,
          R`\left(«t3:\tfrac14» «t1:${F.s(-1.5 * b * b)}»\right) + i\left(«t2:${F.n(b)}» «t0:${F.s(-b * b * b)}»\right) = ${F.c({ re, im })}`,
          R`\left[\frac{(${base})^4}{4}\right]_0^1 = \frac{(1 ${F.si(b)})^4 - (${bi})^4}{4} = \frac{${F.g(p4)} ${F.m(q4)}}{4} = ${F.c({ re, im })}`,
        ];
      },
    },
  },
  {
    id: 'int-t-square', title: 'Integrate (at + bi)²: expand, split, integrate, glue', family: 'calculus', node: 'integral',
    blurb: 'The same four moves on a square.',
    vars: { a: 'real', b: 'real', t: 'real' },
    steps: [
      { tex: R`\int_0^1 «p:(at + bi)^2»\,dt`, say: R`$t$ is real; $a$ and $b$ are real constants.` },
      { tex: R`\int_0^1\left(«s2:a^2t^2» «s1:+ 2ab\,i\,t» «s0:+ b^2i^2»\right)dt`, from: { s2: ['p'], s1: ['p'], s0: ['p'] }, say: R`**Expand** the square: first squared, twice the product, last squared.`, eq: ['(a*t + b*i)^2', 'a^2*t^2 + 2*a*b*i*t + b^2*i^2'] },
      { tex: R`\int_0^1\left(«s2:a^2t^2» «s0:- b^2»\right)dt + i\int_0^1 «s1:2ab\,t»\,dt`, say: R`$i^2 = -1$. **Split** into the real part and the imaginary part.`, eq: ['(a*t + b*i)^2', '(a^2*t^2 - b^2) + i*(2*a*b*t)'] },
      { tex: R`\left[«s2:\frac{a^2t^3}{3}» «s0:- b^2t»\right]_0^1 + i\,\Big[«s1:ab\,t^2»\Big]_0^1`, say: R`**Integrate each part.**`, eq: [['d(t, a^2*t^3/3 - b^2*t)', 'a^2*t^2 - b^2'], ['d(t, a*b*t^2)', '2*a*b*t']] },
      { tex: R`\left(«s2:\frac{a^2}{3}» «s0:- b^2»\right) + i\,«s1:ab»`, say: R`**Glue.**`, eq: ['int(s, 0, 1, (a*s + b*i)^2)', '(a^2/3 - b^2) + i*a*b'] },
      { tex: R`\left[\frac{(at + bi)^3}{3a}\right]_0^1 = \frac{(a + bi)^3 - (bi)^3}{3a}`, say: R`**Check** with the power rule. The extra $a$ underneath undoes the chain rule.`, eq: ['((a + b*i)^3 - (b*i)^3)/(3*a)', '(a^2/3 - b^2) + i*a*b'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, (a*t + b*i)^2)', answer: (v, F) => ({ re: (v.a.re * v.a.re) / 3 - v.b.re * v.b.re, im: v.a.re * v.b.re }),
      vars: [{ sym: 'a', real: true, keys: ['p'] }, { sym: 'b', real: true, keys: ['p'] }],
      presets: [{ a: '3', b: '-1' }, { a: '1', b: '2' }, { a: '2', b: '1' }],
      ok: (v) => (realOnly(v.a) && realOnly(v.b) && v.a.re !== 0 && v.b.re !== 0 ? true : 'a and b must be real numbers other than 0.'),
      steps: (v, F) => {
        const X = F.X;
        const a = v.a.re;
        const b = v.b.re;
        const at = tm(a, 't', true, F);
        const base = `${at} ${F.si(b)}`;
        const res = { re: (a * a) / 3 - b * b, im: a * b };
        const p3 = X.pow({ re: a, im: b }, 3);
        const q3 = X.pow({ re: 0, im: b }, 3);
        return [
          R`\int_0^1 «p:(${base})^2»\,dt`,
          R`\int_0^1\left(«s2:${tm(a * a, 't^2', true, F)}» «s1:${tm(2 * a * b, 'i\\,t', false, F)}» «s0:${tm(b * b, 'i^2', false, F)}»\right)dt`,
          R`\int_0^1\left(«s2:${tm(a * a, 't^2', true, F)}» «s0:- ${F.n(b * b)}»\right)dt + i\int_0^1 «s1:${tm(2 * a * b, 't', true, F)}»\,dt`,
          R`\left[«s2:${tm((a * a) / 3, 't^3', true, F)}» «s0:${tm(-b * b, 't', false, F)}»\right]_0^1 + i\,\Big[«s1:${tm(a * b, 't^2', true, F)}»\Big]_0^1`,
          R`\left(«s2:${F.n((a * a) / 3)}» «s0:- ${F.n(b * b)}»\right) + i\cdot«s1:${F.p({ re: a * b, im: 0 })}» = ${F.c(res)}`,
          R`\left[\frac{(${base})^3}{${F.n(3 * a)}}\right]_0^1 = \frac{(${F.c({ re: a, im: b })})^3 - (${F.ci(b)})^3}{${F.n(3 * a)}} = \frac{${F.g(p3)} ${F.m(q3)}}{${F.n(3 * a)}} = ${F.c(res)}`,
        ];
      },
    },
  },
  // ------------------------------------------------------------------------------------------ antiderivatives
  {
    id: 'ftc-ends', title: 'An antiderivative at the two ends of a path', family: 'calculus', node: 'integral',
    blurb: 'For an entire integrand the path is irrelevant: find the two ends, plug them into the antiderivative, subtract.',
    vars: { b: 'C', z: 'C' }, let: { p: 're(b^2)', q: 'im(b^2)' },
    steps: [
      { tex: R`\int_\gamma z\,e^{z^2}\,dz, \qquad \gamma:\ «s:0» \to «e:b»`, say: R`The integrand is entire. Only the two ends of $\gamma$ are needed: put the first and the last $t$ into $\gamma(t)$.` },
      { tex: R`F(z) = \tfrac12\,e^{z^2}, \qquad F'(z) = z\,e^{z^2}`, say: R`An antiderivative, from the substitution $u = z^2$. Check it by differentiating.`, eq: ['d(z, exp(z^2)/2)', 'z*exp(z^2)'] },
      { tex: R`\int_\gamma z\,e^{z^2}\,dz «=:=» F(«e:b») - F(«s:0»)`, say: R`**The fundamental theorem:** the antiderivative at the end, minus the antiderivative at the start.` },
      { tex: R`\int_\gamma z\,e^{z^2}\,dz «=:=» \tfrac12\,e^{«e:b^2»} - \tfrac12\,e^{«s:0»}`, say: R`Plug both ends into $F$.` },
      { tex: R`\int_\gamma z\,e^{z^2}\,dz «=:=» \tfrac12\left(e^{«e:b^2»} - 1\right)`, say: R`$e^0 = 1$. Square $b$ before going on.`, eq: ['int(t, 0, 1, (b*t)*exp((b*t)^2)*b)', '(exp(b^2) - 1)/2'] },
      { tex: R`\tfrac12\left(«re:e^{p}\cos q» - 1\right) + \tfrac{i}{2}\,«im:e^{p}\sin q», \qquad b^2 = p + iq`, from: { re: ['e'], im: ['e'] }, say: R`**Cartesian form:** peel the exponent, $e^{p + iq} = e^{p}(\cos q + i\sin q)$, and collect.`, eq: ['(exp(b^2) - 1)/2', '(exp(p)*cos(q) - 1)/2 + i/2*exp(p)*sin(q)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, (b*t)*exp((b*t)^2)*b)', answer: (v, F) => F.X.scale(F.X.sub(F.X.exp(F.X.mul(v.b, v.b)), F.X.ONE), 0.5),
      vars: [{ sym: 'b', keys: ['e'] }],
      presets: [{ b: '2+4i' }, { b: 'i' }, { b: '1+i' }],
      ok: (v) => (isZero(v.b) ? 'Choose an end other than 0.' : true),
      steps: (v, F) => {
        const X = F.X;
        const b = v.b;
        const b2 = X.mul(b, b);
        const res = X.scale(X.sub(X.exp(b2), X.ONE), 0.5);
        const head = R`\int_\gamma z\,e^{z^2}\,dz`;
        const p = F.n(b2.re);
        const sq = Math.abs(b.re) > 5e-10 && Math.abs(b.im) > 5e-10 ? `(${F.c(b)})^2` : `${F.b(b)}^2`;
        return [
          R`${head}, \qquad \gamma:\ «s:0» \to «e:${F.c(b)}»`,
          R`F(z) = \tfrac12\,e^{z^2}, \qquad F'(z) = z\,e^{z^2}`,
          R`${head} «=:=» F(«e:${F.c(b)}») - F(«s:0»)`,
          R`${head} «=:=» \tfrac12\,e^{«e:${sq}»} - \tfrac12\,e^{«s:0»}`,
          R`${head} «=:=» \tfrac12\left(e^{«e:${F.c(b2)}»} - 1\right)`,
          R`\tfrac12\left(«re:e^{${p}}\cos ${F.angp(b2.im)}» - 1\right) + \tfrac{i}{2}\,«im:e^{${p}}\sin ${F.angp(b2.im)}» \approx ${F.c(res, 6)}`,
        ];
      },
    },
  },
  {
    id: 'ftc-sum', title: 'An antiderivative term by term', family: 'calculus', node: 'integral',
    blurb: 'A sum of entire terms: one antiderivative for each, then end minus start.',
    vars: { a: 'C', b: 'C', z: 'C' },
    steps: [
      { tex: R`\int_a^b\left(«e:e^z» + «q:z^2» + «o:1»\right)dz`, say: R`Every term is entire, so any path from $a$ to $b$ gives the same value.` },
      { tex: R`\left[«e:e^z» + «q:\frac{z^3}{3}» + «o:z»\right]_a^b`, say: R`**An antiderivative, term by term.** Check: its derivative is the integrand.`, eq: ['d(z, exp(z) + z^3/3 + z)', 'exp(z) + z^2 + 1'] },
      { tex: R`\left(«e:e^b» + «q:\frac{b^3}{3}» + «o:b»\right) - \left(«e2:e^a» + «q2:\frac{a^3}{3}» + «o2:a»\right)`, from: { e2: 'e', q2: 'q', o2: 'o' }, say: R`**The fundamental theorem:** the value at the end minus the value at the start.` },
      { tex: R`\left(«e:e^b» «e2:- e^a»\right) + «q:\frac{b^3 - a^3}{3}» + \left(«o:b» «o2:- a»\right)`, from: { q: ['q', 'q2'] }, say: R`Pair like with like. Then work out the powers.`, eq: ['int(t, 0, 1, (exp(a + t*(b - a)) + (a + t*(b - a))^2 + 1)*(b - a))', '(exp(b) - exp(a)) + (b^3 - a^3)/3 + (b - a)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, (exp(a + t*(b - a)) + (a + t*(b - a))^2 + 1)*(b - a))', answer: (v, F) => F.X.add(F.X.add(F.X.sub(F.X.exp(v.b), F.X.exp(v.a)), F.X.scale(F.X.sub(F.X.pow(v.b, 3), F.X.pow(v.a, 3)), 1 / 3)), F.X.sub(v.b, v.a)),
      vars: [{ sym: 'a' }, { sym: 'b' }],
      presets: [{ a: '-i', b: '2+i' }, { a: '0', b: 'i' }, { a: '1', b: '1+i' }],
      steps: (v, F) => {
        const X = F.X;
        const { a, b } = v;
        const a3 = X.pow(a, 3);
        const b3 = X.pow(b, 3);
        const res = X.add(X.add(X.sub(X.exp(b), X.exp(a)), X.scale(X.sub(b3, a3), 1 / 3)), X.sub(b, a));
        const A = F.c(a);
        const B = F.c(b);
        return [
          R`\int_{${A}}^{${B}}\left(«e:e^z» + «q:z^2» + «o:1»\right)dz`,
          R`\left[«e:e^z» + «q:\frac{z^3}{3}» + «o:z»\right]_{${A}}^{${B}}`,
          R`\left(«e:e^{${B}}» + «q:\frac{${F.b(b)}^3}{3}» + «o:${F.g(b)}»\right) - \left(«e2:e^{${A}}» + «q2:\frac{${F.b(a)}^3}{3}» + «o2:${F.p(a)}»\right)`,
          R`\left(«e:e^{${B}}» «e2:- e^{${A}}»\right) + «q:\frac{${F.g(b3)} ${F.m(a3)}}{3}» + «o:${F.p(X.sub(b, a))}» \approx ${F.c(res, 4)}`,
        ];
      },
    },
  },
];
