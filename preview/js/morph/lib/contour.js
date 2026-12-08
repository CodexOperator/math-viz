// js/morph/lib/contour.js — morphs of the integral moves on worked problems: parameterize a contour and substitute
// z(t), dz = z'(t) dt; integrals in t by parts; antiderivatives at the two ends; ML bounds with the triangle
// inequality; Cauchy's integral formula for f and for its derivatives.
// The shape of a morph is described at the top of ./base.js. The display rules are in docs/research/step-algebra.md.
const R = String.raw;

import { isZero, isOne, co, tm, cpi, zMinus, piC, realOnly, cterm, same, finish } from './tex-util.js';

const ML_C = R`\left|\int_C f(z)\,dz\right|`;

export const CONTOUR = finish([
  // ------------------------------------------------------------------------------------------ parameterize
  {
    id: 'param-circle-zbar', title: 'Parameterize a circle: ∮ z̄ dz', family: 'calculus', node: 'contour',
    blurb: 'The four moves of every contour integral: name $z(t)$, differentiate, substitute, integrate in $t$.',
    vars: { r: 'pos', theta: 'angle' },
    steps: [
      { tex: R`«C:\oint_{|z| = r}» «f:\bar z»\,«dz:dz»`, say: R`Once counterclockwise round the circle $|z| = r$. The integrand $\bar z$ is not analytic, so no theorem gives the answer: parameterize.`, v: 'loop(z, 0, r, conj(z))' },
      { tex: R`«C:\oint_{|z| = r}» «f:\bar z»\,«dz:dz»«zt:, \qquad z(t) = r e^{it}»«tr:, \quad 0 \le t \le 2\pi»`, say: R`**Parameterize.** A circle of radius $r$ about $0$, once counterclockwise.`, act: R`Name the path: $z(t) = r e^{it}$`, focus: ['zt', 'tr'], v: 'loop(z, 0, r, conj(z))' },
      { tex: R`«C:\oint_{|z| = r}» «f:\bar z»\,«dz:dz»«zt:, \qquad z(t) = r e^{it}»«zp:, \quad z'(t) = i\,r e^{it}»`, from: { zp: 'zt' }, say: R`**Differentiate** $z(t)$ in $t$. The constant $i$ comes down from the exponent.`, act: R`Differentiate: $z'(t) = i\,r e^{it}$`, focus: ['zp', 'tr'], v: 'loop(z, 0, r, conj(z))', eq: ['d(theta, r*exp(i*theta))', 'i*r*exp(i*theta)'] },
      {
        // Substitute, one piece at a time: the interval, then z inside the integrand, then dz, then the notes go.
        beats: [
          { focus: ['C'], stale: ['f', 'dz'], act: R`The circle becomes $t$ from $0$ to $2\pi$` },
          { focus: ['f'], stale: ['dz'], act: R`Put $z = r e^{it}$ into $\bar z$` },
          { focus: ['f'], stale: ['dz'], act: R`Conjugate: $\overline{e^{it}} = e^{-it}$` },
          { focus: ['dz'], act: R`Now $dz$ becomes $z'(t)\,dt$`, v: 'int(t, 0, 2*pi, r*exp(-i*t)*i*r*exp(i*t))' },
        ],
        tex: R`«C:\int_0^{2\pi}» «f:r e^{-it}»«dz:\cdot i\,r e^{it}\,dt»`, focus: ['zt', 'zp'], act: 'The notes are used up', say: R`**Substitute.** $z$ becomes $z(t)$, so $\bar z = r e^{-it}$. And $dz$ becomes $z'(t)\,dt$.`, v: 'int(t, 0, 2*pi, r*exp(-i*t)*i*r*exp(i*t))', eq: ['loop(z, 0, r, conj(z))', 'int(t, 0, 2*pi, r*exp(-i*t)*i*r*exp(i*t))'] },
      {
        beats: [
          { focus: ['f', 'dz', 'c', 'ee', 'dt'], pair: true, act: R`Gather the constants: $r \cdot i\,r = i\,r^2$`, from: { c: ['f', 'dz'], ee: ['f', 'dz'] }, v: 'int(t, 0, 2*pi, i*r^2*exp(-i*t)*exp(i*t))' },
          { focus: ['ee'], act: R`Add the exponents: $-it + it = 0$`, v: 'int(t, 0, 2*pi, i*r^2*exp(0))' },
        ],
        tex: R`«C:\int_0^{2\pi}» «k:i\,r^2»«dt:\,dt»`, from: { k: ['c', 'ee'] }, focus: ['c', 'ee', 'k'], act: R`$e^0 = 1$: that factor drops`, say: R`$e^{-it}e^{it} = 1$. What is left is a constant.`, v: 'int(t, 0, 2*pi, i*r^2)', eq: ['r*exp(-i*theta)*i*r*exp(i*theta)', 'i*r^2'] },
      {
        beats: [
          { focus: ['C', 'dt', 'T'], pair: true, from: { T: 'C' }, act: R`Integrate a constant: times the length $2\pi$`, v: 'i*r^2*2*pi' },
        ],
        tex: R`«k:i\,r^2»«T:\cdot 2\pi» «res:= 2\pi i\,r^2»`, focus: ['res'], act: 'Tidy the product', say: R`**Integrate** a constant over an interval of length $2\pi$. The answer is not $0$: $\bar z$ is not analytic.`, v: '2*pi*i*r^2', eq: ['loop(z, 0, r, conj(z))', '2*pi*i*r^2'] },
    ],
    sym: { head: R`\oint_{|z| = r}`, K: 'r ', iK: R`i\,r `, K2i: R`i\,r^2`, res: R`2\pi i\,r^2` },
    // Beat lines, built once for both tracks from S.
    lines: (S) => ({
      3: [
        R`«C:\int_0^{2\pi}» «f:\bar z»\,«dz:dz»«zt:, \qquad z(t) = ${S.K}e^{it}»«zp:, \quad z'(t) = ${S.iK}e^{it}»`,
        R`«C:\int_0^{2\pi}» «f:\overline{${S.K}e^{it}}»\,«dz:dz»«zt:, \qquad z(t) = ${S.K}e^{it}»«zp:, \quad z'(t) = ${S.iK}e^{it}»`,
        R`«C:\int_0^{2\pi}» «f:${S.K}e^{-it}»\,«dz:dz»«zt:, \qquad z(t) = ${S.K}e^{it}»«zp:, \quad z'(t) = ${S.iK}e^{it}»`,
        R`«C:\int_0^{2\pi}» «f:${S.K}e^{-it}»«dz:\cdot ${S.iK}e^{it}\,dt»«zt:, \qquad z(t) = ${S.K}e^{it}»«zp:, \quad z'(t) = ${S.iK}e^{it}»`,
      ],
      4: [
        R`«C:\int_0^{2\pi}» «c:${S.K2i}»\,«ee:e^{-it}e^{it}»«dt:\,dt»`,
        R`«C:\int_0^{2\pi}» «c:${S.K2i}»\,«ee:e^{0}»«dt:\,dt»`,
      ],
      5: [
        R`«k:${S.K2i}»«T:\cdot 2\pi»`,
      ],
    }),
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'loop(z, 0, r, conj(z))', answer: (v, F) => ({ re: 0, im: 2 * Math.PI * v.r.re * v.r.re }),
      vars: [{ sym: 'r', keys: ['zt'] }],
      presets: [{ r: '4' }, { r: '1' }, { r: '2' }],
      ok: (v) => (realOnly(v.r) && v.r.re > 0 ? true : 'r must be a positive real number.'),
      S: (v, F) => { const k = co(v.r, F); return { K: k, iK: R`${k}i\,`, K2i: `${co({ re: v.r.re * v.r.re, im: 0 }, F)}i` }; },
      steps: (v, F) => {
        const r = v.r.re;
        const k = co(v.r, F);
        const head = R`«C:\oint_{|z| = ${F.n(r)}}» «f:\bar z»\,«dz:dz»`;
        return [
          head,
          R`${head}«zt:, \qquad z(t) = ${k}e^{it}»«tr:, \quad 0 \le t \le 2\pi»`,
          R`${head}«zt:, \qquad z(t) = ${k}e^{it}»«zp:, \quad z'(t) = ${k}i\,e^{it}»`,
          R`«C:\int_0^{2\pi}» «f:${k}e^{-it}»«dz:\cdot ${k}i\,e^{it}\,dt»`,
          R`«C:\int_0^{2\pi}» «k:${co({ re: r * r, im: 0 }, F)}i»«dt:\,dt»`,
          R`«k:${co({ re: r * r, im: 0 }, F)}i»«T:\cdot 2\pi» «res:= ${piC({ re: 0, im: 2 * r * r }, F)}»`,
        ];
      },
    },
  },
  {
    id: 'param-circle-clockwise', title: 'A clockwise circle: ∫ dz/z', family: 'calculus', node: 'contour',
    blurb: 'Clockwise means the angle runs backwards. The sign of the answer flips.',
    vars: { r: 'pos', theta: 'angle' },
    steps: [
      { tex: R`«C:\int_{C_r^-(0)}» \frac{«dz:dz»}{«z:z»}`, say: R`The circle $|z| = r$, once **clockwise**.`, v: '-loop(z, 0, r, 1/z)' },
      { tex: R`«C:\int_{C_r^-(0)}» \frac{«dz:dz»}{«z:z»}«zt:, \qquad z(t) = r e^{-it}»«tr:, \quad 0 \le t \le 2\pi»`, say: R`**Parameterize.** A minus in the exponent makes the angle run backwards.`, act: R`Name the path: $z(t) = r e^{-it}$`, focus: ['zt', 'tr'], v: '-loop(z, 0, r, 1/z)' },
      { tex: R`«C:\int_{C_r^-(0)}» \frac{«dz:dz»}{«z:z»}«zt:, \qquad z(t) = r e^{-it}»«zp:, \quad z'(t) = -i\,r e^{-it}»`, from: { zp: 'zt' }, say: R`**Differentiate.** The constant $-i$ comes down.`, act: R`Differentiate: $z'(t) = -i\,r e^{-it}$`, focus: ['zp', 'tr'], v: '-loop(z, 0, r, 1/z)', eq: ['d(theta, r*exp(-i*theta))', '-i*r*exp(-i*theta)'] },
      {
        beats: [
          { focus: ['C'], stale: ['dz', 'z'], act: R`The circle becomes $t$ from $0$ to $2\pi$` },
          { focus: ['z'], stale: ['dz'], act: R`Put $z = r e^{-it}$ underneath` },
          { focus: ['dz'], act: R`Now $dz$ becomes $z'(t)\,dt$`, v: 'int(t, 0, 2*pi, -i*r*exp(-i*t)/(r*exp(-i*t)))' },
        ],
        tex: R`«C:\int_0^{2\pi}» «Q:\frac{«dz:-i\,r e^{-it}\,dt»}{«z:r e^{-it}»}»`, focus: ['zt', 'zp'], act: 'The notes are used up', say: R`**Substitute** $z = z(t)$ and $dz = z'(t)\,dt$.`, v: 'int(t, 0, 2*pi, -i*r*exp(-i*t)/(r*exp(-i*t)))', eq: ['int(t, 0, 2*pi, -i*r*exp(-i*t)/(r*exp(-i*t)))', '-2*pi*i'] },
      {
        beats: [
          { focus: ['Q', 'm', 'q', 'dt'], pair: true, from: { m: 'dz', q: ['dz', 'z'] }, act: R`Split off the constant $-i$`, v: 'int(t, 0, 2*pi, -i*(r*exp(-i*t))/(r*exp(-i*t)))' },
        ],
        tex: R`«C:\int_0^{2\pi}» «m:-i»«dt:\,dt»`, cancel: [['q']], focus: ['q'], act: R`Top and bottom are equal: they cancel`, say: R`$r e^{-it}$ on top meets $r e^{-it}$ underneath and cancels.`, v: 'int(t, 0, 2*pi, -i)', eq: ['-i*r*exp(-i*theta)/(r*exp(-i*theta))', '-i'] },
      {
        beats: [
          { focus: ['C', 'dt', 'T', 'm'], pair: true, from: { T: 'C' }, act: R`Integrate a constant: times the length $2\pi$`, v: '-i*2*pi' },
        ],
        tex: R`«m:-i»«T:\cdot 2\pi» «res:= -2\pi i»`, focus: ['res'], act: 'Tidy the product', say: R`**Integrate.** Counterclockwise gives $2\pi i$. Clockwise gives the opposite.`, v: '-2*pi*i', eq: ['-loop(z, 0, r, 1/z)', '-2*pi*i'] },
    ],
    sym: { K: 'r ', mK: R`-i\,r ` },
    lines: (S) => ({
      3: [
        R`«C:\int_0^{2\pi}» \frac{«dz:dz»}{«z:z»}«zt:, \qquad z(t) = ${S.K}e^{-it}»«zp:, \quad z'(t) = ${S.mK}e^{-it}»`,
        R`«C:\int_0^{2\pi}» \frac{«dz:dz»}{«z:${S.K}e^{-it}»}«zt:, \qquad z(t) = ${S.K}e^{-it}»«zp:, \quad z'(t) = ${S.mK}e^{-it}»`,
        R`«C:\int_0^{2\pi}» «Q:\frac{«dz:${S.mK}e^{-it}\,dt»}{«z:${S.K}e^{-it}»}»«zt:, \qquad z(t) = ${S.K}e^{-it}»«zp:, \quad z'(t) = ${S.mK}e^{-it}»`,
      ],
      4: [
        R`«C:\int_0^{2\pi}» «m:-i»\,«q:\frac{${S.K}e^{-it}}{${S.K}e^{-it}}»«dt:\,dt»`,
      ],
      5: [
        R`«m:-i»«T:\cdot 2\pi»`,
      ],
    }),
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: '-loop(z, 0, r, 1/z)', answer: (v, F) => ({ re: 0, im: -2 * Math.PI }),
      vars: [{ sym: 'r', keys: ['zt'] }],
      presets: [{ r: '2' }, { r: '1' }, { r: '5' }],
      ok: (v) => (realOnly(v.r) && v.r.re > 0 ? true : 'r must be a positive real number.'),
      S: (v, F) => { const k = co(v.r, F); return { K: k, mK: R`-${k}i\,` }; },
      steps: (v, F) => {
        const k = co(v.r, F);
        const head = R`«C:\int_{C_{${F.n(v.r.re)}}^-(0)}» \frac{«dz:dz»}{«z:z»}`;
        return [
          head,
          R`${head}«zt:, \qquad z(t) = ${k}e^{-it}»«tr:, \quad 0 \le t \le 2\pi»`,
          R`${head}«zt:, \qquad z(t) = ${k}e^{-it}»«zp:, \quad z'(t) = -${k}i\,e^{-it}»`,
          R`«C:\int_0^{2\pi}» «Q:\frac{«dz:-${k}i\,e^{-it}\,dt»}{«z:${k}e^{-it}»}»`,
          R`«C:\int_0^{2\pi}» «m:-i»«dt:\,dt»`,
          R`«m:-i»«T:\cdot 2\pi» «res:= -2\pi i»`,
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
      { tex: R`«zp:z'(t) «=:=» «d:b - a»»`, fresh: true, focus: ['zp'], act: R`Differentiate: $z'(t) = b - a$`, eq: ['d(t, a + t*(b - a))', 'b - a'], vars: { t: 'real' }, say: R`**Differentiate.** Only the $t$ term survives: a constant.` },
      {
        // Substitute one piece at a time: the integral comes back with z'(t) beside it, then the interval, z, dz.
        beats: [
          { focus: ['C', 'f', 'dz', 'zp'], act: R`Back to the integral, $z'(t)$ beside it`, v: 'int(t, 0, 1, conj(a + t*(b - a))*(b - a))' },
          { focus: ['C'], stale: ['f', 'dz'], act: R`The path becomes $t$ from $0$ to $1$` },
          { focus: ['f'], stale: ['dz'], act: R`Put $z = a + t(b - a)$ into $\bar z$` },
          { focus: ['dz'], act: R`Now $dz$ becomes $z'(t)\,dt$`, v: 'int(t, 0, 1, conj(a + t*(b - a))*(b - a))' },
        ],
        tex: R`«C:\int_0^1» «f:\overline{a + t(b - a)}»\;«dz:(b - a)\,dt»`, focus: ['zp'], act: R`The note is used up`, say: R`**Substitute** $z = z(t)$ and $dz = z'(t)\,dt$.`, v: 'int(t, 0, 1, conj(a + t*(b - a))*(b - a))', eq: ['int(t, 0, 1, conj(a + t*(b - a))*(b - a))', '(b - a)*conj(a + b)/2'] },
      {
        beats: [
          { focus: ['dz'], pair: true, act: R`The constant $b - a$ comes out front`, v: '(b - a)*int(t, 0, 1, conj(a + t*(b - a)))' },
        ],
        tex: R`«dz:(b - a)»«I:«C:\int_0^1» «f:\left(\bar a + t\,\overline{(b - a)}\right)»dt»`, focus: ['f'], act: R`Conjugate each term; $t$ is real`, say: R`The conjugate of a sum is the sum of the conjugates, and $t$ is real. The constant $b - a$ comes out in front.`, v: '(b - a)*int(t, 0, 1, conj(a) + t*conj(b - a))' },
      { tex: R`«dz:(b - a)»«I:\left[«f:\bar a\,t + \overline{(b - a)}\,\tfrac{t^2}{2}»\right]_0^1»`, focus: ['I'], act: R`Integrate in $t$, term by term`, say: R`**Integrate** in $t$: constants are complex, $t$ is real, the rules are the usual ones.`, v: '(b - a)*((conj(a)*1 + conj(b - a)/2) - 0)' },
      {
        beats: [
          { focus: ['I'], act: R`Top end minus bottom end: $t = 1$, $t = 0$`, v: '(b - a)*(conj(a) + conj(b - a)/2)' },
        ],
        tex: R`«dz:(b - a)»«I:\left(«f:\bar a + \tfrac12\,\overline{(b - a)}»\right)» «res:= (b - a)\cdot\frac{\overline{a + b}}{2}»`, focus: ['res'], act: R`The bracket is $\overline{a + b}$ over $2$`, say: R`Top end minus bottom end. The bracket is the conjugate of the midpoint.`, v: '(b - a)*conj(a + b)/2', eq: ['(b - a)*(conj(a) + conj(b - a)/2)', '(b - a)*conj(a + b)/2'] },
    ],
    sym: { zt: 'a + t(b - a)', d: '(b - a)', dzt: R`(b - a)\,dt`, zp: 'b - a', br: R`\bar a + \tfrac12\,\overline{(b - a)}` },
    lines: (S) => ({
      3: [
        R`«C:\int_C» «f:\bar z»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «f:\bar z»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «f:\overline{${S.zt}}»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «f:\overline{${S.zt}}»\;«dz:${S.dzt}»«zp:, \qquad z'(t) = ${S.zp}»`,
      ],
      4: [R`«dz:${S.d}»«I:«C:\int_0^1» «f:\overline{${S.zt}}»\,dt»`],
      6: [R`«dz:${S.d}»«I:\left(«f:${S.br}»\right)»`],
    }),
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, conj(a + t*(b - a))*(b - a))', answer: (v, F) => F.X.mul(F.X.sub(v.b, v.a), F.X.add(F.X.conj(v.a), F.X.scale(F.X.conj(F.X.sub(v.b, v.a)), 0.5))),
      vars: [{ sym: 'a', keys: ['a'] }, { sym: 'b', keys: ['b'] }],
      presets: [{ a: '1+i', b: '2-i' }, { a: '0', b: '1+i' }, { a: 'i', b: '1' }],
      ok: (v) => (same(v.a, v.b) ? 'a and b must be different.' : true),
      S: (v, F) => {
        const d = F.X.sub(v.b, v.a);
        return { zt: R`${F.g(v.a)} + t\,(${F.c(d)})`, d: F.p(d), dzt: R`${F.p(d)}\,dt`, zp: F.c(d), br: R`${F.g(F.X.conj(v.a))} + \tfrac12\,(${F.c(F.X.conj(d))})` };
      },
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
          R`«zp:z'(t) «=:=» «d:${F.c(d)}»»`,
          R`«C:\int_0^1» «f:\overline{${F.g(a)} + t\,(${F.c(d)})}»\;«dz:${F.p(d)}\,dt»`,
          R`«dz:${F.p(d)}»«I:«C:\int_0^1» «f:\left(${F.g(ab)} + t\,(${F.c(db)})\right)»dt»`,
          R`«dz:${F.p(d)}»«I:\left[«f:${F.p(ab)}\,t + (${F.c(db)})\,\tfrac{t^2}{2}»\right]_0^1»`,
          R`«dz:${F.p(d)}»\cdot«f:${F.p(br)}» «res:= ${F.c(X.mul(d, br))}»`,
        ];
      },
    },
  },
  {
    id: 'param-segment-exp', title: 'Parameterize a segment: ∫ e^z dz from a to b', family: 'calculus', node: 'contour',
    blurb: 'The same four moves on an entire integrand. The answer is the antiderivative at the two ends, as it must be.',
    vars: { a: 'C', b: 'C' },
    steps: [
      { tex: R`\int_C «ez:e^{«z:z»}»\,«dz:dz», \qquad C:\ a \to b`, say: R`The straight line from $a$ to $b$.` },
      { tex: R`z(t) «=:=» a + t\,«d:(b - a)», \qquad 0 \le t \le 1`, say: R`**Parameterize** the segment.` },
      { tex: R`«zp:z'(t) «=:=» «d:b - a»»`, fresh: true, focus: ['zp'], act: R`Differentiate: $z'(t) = b - a$`, eq: ['d(t, a + t*(b - a))', 'b - a'], vars: { t: 'real' }, say: R`**Differentiate.**` },
      {
        beats: [
          { focus: ['C', 'ez', 'dz', 'zp'], act: R`Back to the integral, $z'(t)$ beside it`, v: 'int(t, 0, 1, exp(a + t*(b - a))*(b - a))' },
          { focus: ['C'], stale: ['z', 'dz'], act: R`The path becomes $t$ from $0$ to $1$` },
          { focus: ['z'], stale: ['dz'], act: R`Put $z = a + t(b - a)$ in the exponent` },
          { focus: ['dz'], act: R`Now $dz$ becomes $z'(t)\,dt$`, v: 'int(t, 0, 1, exp(a + t*(b - a))*(b - a))' },
        ],
        tex: R`«C:\int_0^1» «ez:e^{«z:a + t(b - a)»}»\,«dz:(b - a)\,dt»`, focus: ['zp'], act: R`The note is used up`, say: R`**Substitute** $z = z(t)$ and $dz = z'(t)\,dt$.`, v: 'int(t, 0, 1, exp(a + t*(b - a))*(b - a))', eq: ['int(t, 0, 1, exp(a + t*(b - a))*(b - a))', 'exp(b) - exp(a)'] },
      {
        beats: [
          { focus: ['ez', 'ea'], from: { ea: 'z' }, act: R`Peel the sum: $e^{a + w} = e^a e^w$`, v: 'int(t, 0, 1, exp(a)*exp(t*(b - a))*(b - a))' },
          { focus: ['ea', 'ez'], pair: true, act: R`$e^a$ is a constant: out front`, v: 'exp(a)*int(t, 0, 1, exp(t*(b - a))*(b - a))' },
        ],
        tex: R`«ea:e^{a}»«I:«C:\int_0^1» «dz:(b - a)»\,«ez:e^{«z:t(b - a)»}»\,dt»`, focus: ['dz', 'ez'], pair: true, act: R`Write the factor $b - a$ first`, say: R`A sum in the exponent peels into a product. $e^a$ is a constant and comes out.`, v: 'exp(a)*int(t, 0, 1, (b - a)*exp(t*(b - a)))' },
      { tex: R`«ea:e^{a}»«I:\Big[e^{«z:t(b - a)»}\Big]_0^1»`, focus: ['I'], act: R`Integrate in $t$`, say: R`**Integrate.** $(b - a)\,e^{t(b - a)}$ is the $t$-derivative of $e^{t(b - a)}$.`, v: 'exp(a)*(exp(b - a) - exp(0))', eq: ['d(t, exp(t*(b - a)))', '(b - a)*exp(t*(b - a))'], vars: { t: 'real' } },
      {
        beats: [
          { focus: ['I'], act: R`Top end minus bottom end`, v: 'exp(a)*(exp(b - a) - exp(0))' },
          { focus: ['one'], act: R`$e^0 = 1$`, v: 'exp(a)*(exp(b - a) - 1)' },
        ],
        tex: R`«ea:e^{a}»«I:\left(e^{«z:b - a»} - «one:1»\right)» «res:= e^{b} - e^{a}»`, focus: ['res'], act: R`Multiply out: $e^a e^{b - a} = e^b$`, say: R`Top end minus bottom end. It is $e^z$ at $b$ minus $e^z$ at $a$: the antiderivative shortcut gives the same.`, v: 'exp(b) - exp(a)', eq: ['exp(a)*(exp(b - a) - 1)', 'exp(b) - exp(a)'] },
    ],
    sym: { zt: 'a + t(b - a)', dzt: R`(b - a)\,dt`, zp: 'b - a', ea: 'e^{a}', d: '(b - a)', zz: 't(b - a)', D: 'b - a' },
    lines: (S) => ({
      3: [
        R`«C:\int_C» «ez:e^{«z:z»}»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «ez:e^{«z:z»}»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «ez:e^{«z:${S.zt}»}»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «ez:e^{«z:${S.zt}»}»\,«dz:${S.dzt}»«zp:, \qquad z'(t) = ${S.zp}»`,
      ],
      4: [
        R`«C:\int_0^1» «ea:${S.ea}»\,«ez:e^{«z:${S.zz}»}»\,«dz:${S.dzt}»`,
        R`«ea:${S.ea}»«C:\int_0^1» «ez:e^{«z:${S.zz}»}»\,«dz:${S.dzt}»`,
      ],
      6: [R`«ea:${S.ea}»«I:\left(e^{«z:${S.D}»} - «one:e^{0}»\right)»`, R`«ea:${S.ea}»«I:\left(e^{«z:${S.D}»} - «one:1»\right)»`],
    }),
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, exp(a + t*(b - a))*(b - a))', answer: (v, F) => F.X.sub(F.X.exp(v.b), F.X.exp(v.a)),
      vars: [{ sym: 'a' }, { sym: 'b' }],
      presets: [{ a: '1', b: '1+pi*i' }, { a: '0', b: 'pi*i/2' }, { a: '0', b: '1+i' }],
      ok: (v) => (same(v.a, v.b) ? 'a and b must be different.' : true),
      S: (v, F) => {
        const A = cpi(v.a, F);
        const D = cpi(F.X.sub(v.b, v.a), F);
        return { zt: R`${A} + t\,(${D})`, dzt: R`(${D})\,dt`, zp: D, ea: `e^{${A}}`, zz: R`t\,(${D})`, D };
      },
      steps: (v, F) => {
        const X = F.X;
        const { a, b } = v;
        const d = X.sub(b, a);
        const A = cpi(a, F);
        const D = cpi(d, F);
        const res = X.sub(X.exp(b), X.exp(a));
        return [
          R`\int_C «ez:e^{«z:z»}»\,«dz:dz», \qquad C:\ ${A} \to ${cpi(b, F)}`,
          R`z(t) «=:=» ${A} + t\,«d:(${D})», \qquad 0 \le t \le 1`,
          R`«zp:z'(t) «=:=» «d:${D}»»`,
          R`«C:\int_0^1» «ez:e^{«z:${A} + t\,(${D})»}»\,«dz:(${D})\,dt»`,
          R`«ea:e^{${A}}»«I:«C:\int_0^1» «dz:(${D})»\,«ez:e^{«z:t\,(${D})»}»\,dt»`,
          R`«ea:e^{${A}}»«I:\Big[e^{«z:t\,(${D})»}\Big]_0^1»`,
          R`«ea:e^{${A}}»«I:\left(e^{«z:${D}»} - «one:1»\right)» «res:= ${F.c(res)}»`,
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
      { tex: R`«zp:z'(t) «=:=» «d:b - a»»`, fresh: true, focus: ['zp'], act: R`Differentiate: $z'(t) = b - a$`, eq: ['d(t, a + t*(b - a))', 'b - a'], vars: { t: 'real' }, say: R`**Differentiate.**` },
      {
        beats: [
          { focus: ['C', 'f', 'dz', 'zp'], act: R`Back to the integral, $z'(t)$ beside it`, v: 'int(t, 0, 1, (a + t*(b - a))^2*(b - a))' },
          { focus: ['C'], stale: ['f', 'dz'], act: R`The path becomes $t$ from $0$ to $1$` },
          { focus: ['f'], stale: ['dz'], act: R`Put $z = a + t(b - a)$ into $z^2$` },
          { focus: ['dz'], act: R`Now $dz$ becomes $z'(t)\,dt$`, v: 'int(t, 0, 1, (a + t*(b - a))^2*(b - a))' },
        ],
        tex: R`«I:«C:\int_0^1» «f:\big(a + t(b - a)\big)^2»\,«dz:(b - a)\,dt»»`, focus: ['zp'], act: R`The note is used up`, say: R`**Substitute** $z = z(t)$ and $dz = z'(t)\,dt$.`, v: 'int(t, 0, 1, (a + t*(b - a))^2*(b - a))', eq: ['int(t, 0, 1, (a + t*(b - a))^2*(b - a))', '(b^3 - a^3)/3'] },
      { tex: R`«I:\left[\frac{«f:\big(a + t(b - a)\big)^3»}{3}\right]_0^1»`, focus: ['I'], act: R`Integrate: the chain rule backwards`, say: R`**Integrate.** The chain rule backwards: the $t$-derivative of this bracket is the line above.`, v: '((a + (b - a))^3 - a^3)/3', eq: ['d(t, (a + t*(b - a))^3/3)', '(a + t*(b - a))^2*(b - a)'] },
      { tex: R`«I:\frac{«f:b^3 - a^3»}{3}»`, focus: ['I'], act: R`Top end minus bottom end: $b$, then $a$`, say: R`At $t = 1$ the point is $b$, at $t = 0$ it is $a$. This is $\tfrac{z^3}{3}$ at the two ends: the path did not matter.`, v: '(b^3 - a^3)/3', eq: ['int(t, 0, 1, (a + t*(b - a))^2*(b - a))', '(b^3 - a^3)/3'] },
    ],
    sym: { zt: 'a + t(b - a)', dzt: R`(b - a)\,dt`, zp: 'b - a' },
    lines: (S) => ({
      3: [
        R`«C:\int_C» «f:z^2»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «f:z^2»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «f:\big(${S.zt}\big)^2»\,«dz:dz»«zp:, \qquad z'(t) = ${S.zp}»`,
        R`«C:\int_0^1» «f:\big(${S.zt}\big)^2»\,«dz:${S.dzt}»«zp:, \qquad z'(t) = ${S.zp}»`,
      ],
    }),
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'int(t, 0, 1, (a + t*(b - a))^2*(b - a))', answer: (v, F) => F.X.scale(F.X.sub(F.X.pow(v.b, 3), F.X.pow(v.a, 3)), 1 / 3),
      vars: [{ sym: 'a' }, { sym: 'b' }],
      presets: [{ a: '1', b: '1+i' }, { a: '1', b: 'i' }, { a: '0', b: '2+i' }],
      ok: (v) => (same(v.a, v.b) ? 'a and b must be different.' : true),
      S: (v, F) => {
        const d = F.X.sub(v.b, v.a);
        return { zt: R`${F.g(v.a)} + t\,(${F.c(d)})`, dzt: R`${F.p(d)}\,dt`, zp: F.c(d) };
      },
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
          R`«zp:z'(t) «=:=» «d:${F.c(d)}»»`,
          R`«I:«C:\int_0^1» «f:\big(${zt}\big)^2»\,«dz:${F.p(d)}\,dt»»`,
          R`«I:\left[\frac{«f:\big(${zt}\big)^3»}{3}\right]_0^1»`,
          R`«I:\frac{«f:${F.b(b)}^3 - ${F.b(a)}^3»}{3}» = \frac{${F.g(b3)} ${F.m(a3)}}{3} = ${F.c(X.scale(X.sub(b3, a3), 1 / 3))}`,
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
      {
        beats: [
          { tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «b1:i»\int_0^{2\pi} «a1:e^{it}»«e1:\cdot e^{it}»\,dt \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «b2:2i»\int_0^{\pi} «a2:e^{2it}»«e2:\cdot e^{2it}»\,dt \end{aligned}`, focus: ['b1', 'e1', 'b2', 'e2'], every: true, act: 'In each row: the constant out front', eq: [['i*int(t, 0, 2*pi, exp(i*t)*exp(i*t))', '0'], ['2*i*int(t, 0, pi, exp(2*i*t)*exp(2*i*t))', '0']] },
        ],
        tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «b1:i»\int_0^{2\pi} «a1:e^{2it}»\,dt \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «b2:2i»\int_0^{\pi} «a2:e^{4it}»\,dt \end{aligned}`, focus: ['a1', 'e1', 'a2', 'e2'], every: true, act: 'In each row: the exponents add', eq: [['i*int(t, 0, 2*pi, exp(2*i*t))', '0'], ['2*i*int(t, 0, pi, exp(4*i*t))', '0']], say: R`Multiply the exponentials: the exponents add. The constants come out in front.` },
      { tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «b1:i»\left[\frac{«a1:e^{2it}»}{2i}\right]_0^{2\pi} \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «b2:2i»\left[\frac{«a2:e^{4it}»}{4i}\right]_0^{\pi} \end{aligned}`, act: 'In each row: integrate the exponential', every: true, focus: ['a1', 'a2', 'b1', 'b2'], fresh: true, say: R`Integrate each exponential: divide by the constant in the exponent.`, eq: [['i*(exp(2*i*2*pi) - 1)/(2*i)', '0'], ['2*i*(exp(4*i*pi) - 1)/(4*i)', '0']] },
      {
        beats: [
          { tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «b1:i»«a1:\cdot\frac{e^{4\pi i} - e^{0}}{2i}» \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «b2:2i»«a2:\cdot\frac{e^{4\pi i} - e^{0}}{4i}» \end{aligned}`, focus: ['a1', 'a2'], every: true, fresh: true, act: 'In each row: top end minus bottom end', eq: [['i*(exp(4*pi*i) - exp(0))/(2*i)', '0'], ['2*i*(exp(4*pi*i) - exp(0))/(4*i)', '0']] },
          { tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «a1:\frac{e^{4\pi i} - e^{0}}{2}» \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «a2:\frac{e^{4\pi i} - e^{0}}{2}» \end{aligned}`, focus: ['b1', 'a1', 'b2', 'a2'], every: true, act: R`Cancel: $\tfrac{i}{2i} = \tfrac{2i}{4i} = \tfrac12$`, eq: [['(exp(4*pi*i) - exp(0))/2', '0']] },
        ],
        tex: R`\begin{aligned} z_1(t) = e^{it},\ 0 \le t \le 2\pi:&\quad \oint_C z\,dz = «a1:\frac{e^{4\pi i} - e^{0}}{2}» «z1:= 0» \\ z_2(t) = e^{2it},\ 0 \le t \le \pi:&\quad \oint_C z\,dz = «a2:\frac{e^{4\pi i} - e^{0}}{2}» «z2:= 0» \end{aligned}`, focus: ['z1', 'z2'], every: true, act: R`$e^{4\pi i} = 1 = e^0$: both are $0$`, say: R`The two lines have become the same expression. A contour integral depends on the curve and its direction, not on how fast it is walked.`, eq: ['(exp(4*pi*i) - exp(0))/2', '0', 'loop(z, 0, 1, z)'] },
    ],
  },
  {
    id: 'param-int-one', title: '∫_C 1 dz = z₁ − z₀ from the parameterization formula', family: 'calculus', node: 'contour',
    blurb: 'With $f = 1$ the formula leaves $\\int z\'(t)\\,dt$, and the real fundamental theorem does the rest, part by part.',
    vars: {},
    steps: [
      { tex: R`\int_C «one:1»\,«dz:dz»`, say: R`Any smooth contour $z(t)$, $a \le t \le b$, from $z_0 = z(a)$ to $z_1 = z(b)$.` },
      { tex: R`\int_a^b «one:1\cdot»«dz:z'(t)\,dt»`, say: R`The parameterization formula with $f(z) = 1$: $dz$ becomes $z'(t)\,dt$.` },
      {
        beats: [
          { tex: R`\int_a^b «dz:z'(t)\,dt»`, focus: ['one'], act: R`$1 \cdot$ anything is itself`, eq: ['int(t, 0, 2, 1 + 2*i*t)', 'int(t, 0, 2, 1*(1 + 2*i*t))'] },
        ],
        tex: R`\int_a^b «dz:\big(x'(t) + i\,y'(t)\big)\,dt»`, focus: ['dz'], act: R`$z' = x' + i\,y'$`, eq: ['d(t, t + i*t^2)', '1 + 2*i*t'], vars: { t: 'real' }, say: R`Write $z(t) = x(t) + i\,y(t)$. Then $z'(t) = x'(t) + i\,y'(t)$.` },
      { tex: R`\int_a^b «x:x'(t)»\,dt + i\int_a^b «y:y'(t)»\,dt`, from: { x: ['dz'], y: ['dz'] }, say: R`A complex integral in $t$ is two real integrals glued with $i$.`, eq: ['int(t, 0, 2, 1 + 2*i*t)', 'int(t, 0, 2, 1) + i*int(t, 0, 2, 2*t)'] },
      { tex: R`\big(«x:x(b) - x(a)»\big) + i\,\big(«y:y(b) - y(a)»\big)`, say: R`The real fundamental theorem of calculus, once for each part.`, eq: ['int(t, 0, 2, 1 + 2*i*t)', '(2 - 0) + i*(4 - 0)'] },
      { tex: R`«zb:\big(x(b) + i\,y(b)\big)» - «za:\big(x(a) + i\,y(a)\big)»`, from: { zb: ['x', 'y'], za: ['x', 'y'] }, say: R`Regroup: the two values at $b$ together, the two values at $a$ together.` },
      {
        beats: [
          { tex: R`«zb:z(b)» - «za:z(a)»`, focus: ['zb', 'za'], pair: true, fresh: true, act: R`$x + i\,y$ is $z$, at $b$ and at $a$`, eq: ['(2 + i*4) - (0 + i*0)', '2 + 4*i'] },
        ],
        tex: R`«zb:z(b)» - «za:z(a)» «res:= z_1 - z_0»`, focus: ['res'], act: 'End minus start', eq: ['(2 + i*4) - (0 + i*0)', '2 + 4*i'], say: R`End minus start. The path between them did not matter.` },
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
      { tex: R`${ML_C} «rel:\le» \int_a^b \left|«f:f(z(t))»\,«zp:z'(t)»\right|dt`, fresh: true, focus: ['rel'], act: R`Bars inside: $|\int g| \le \int |g|$`, say: R`**The bars move inside.** The size of an integral is at most the integral of the size. This is the first $\le$.`, le: ['abs(int(t, 0, pi/2, (2*exp(i*t))^2*2*i*exp(i*t)))', 'int(t, 0, pi/2, abs((2*exp(i*t))^2*2*i*exp(i*t)))'] },
      { tex: R`${ML_C} «rel:\le» \int_a^b «f:|f(z(t))|»\,«zp:|z'(t)|»\,dt`, say: R`The modulus of a product is the product of the moduli. Nothing is lost here.`, eq: ['int(t, 0, pi/2, abs((2*exp(i*t))^2*2*i*exp(i*t)))', 'int(t, 0, pi/2, abs((2*exp(i*t))^2)*abs(2*i*exp(i*t)))'] },
      { tex: R`${ML_C} «rel:\le» \int_a^b «f:M»\,«zp:|z'(t)|»\,dt`, say: R`**Replace $|f|$ by its ceiling.** $z(t)$ is on $C$, where $|f| \le M$. This is the second $\le$.`, le: ['int(t, 0, pi/2, abs((2*exp(i*t))^2)*abs(2*i*exp(i*t)))', 'int(t, 0, pi/2, 4*abs(2*i*exp(i*t)))'] },
      { tex: R`${ML_C} «rel:\le» «f:M»\int_a^b «zp:|z'(t)|»\,dt`, focus: ['f'], pair: true, act: R`$M$ is a constant: out front`, say: R`$M$ is a constant: it comes out.`, le: ['abs(int(t, 0, pi/2, (2*exp(i*t))^2*2*i*exp(i*t)))', '4*int(t, 0, pi/2, abs(2*i*exp(i*t)))'] },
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
      {
        beats: [
          { focus: ['a'], act: R`On the path $|z| = r$, so $|z|^n = r^n$`, le: ['abs(z^n + c)', 'r^n + abs(c)'] },
        ],
        tex: R`|z^n + c| «rel:\le» «a:r^n» + «b:|c|» «Mq:= M»`, focus: ['Mq'], act: R`No $z$ is left: call it $M$`, say: R`On the path $|z| = r$. The right side no longer depends on $z$: that is $M$.`, le: ['abs(z^n + c)', 'r^n + abs(c)'] },
      { tex: R`«L:L» «=:=» 2\pi r`, say: R`The length of a circle of radius $r$.`, eq: ['int(t, 0, 2*pi, abs(i*r*exp(i*t)))', '2*pi*r'] },
      {
        beats: [
          { focus: ['H', 'M', 'L'], fresh: true, act: R`Back to ML: put in $L = 2\pi r$`, le: ['abs(loop(w, 0, r, w^n + c))', '(r^n + abs(c))*2*pi*r'] },
        ],
        tex: R`«H:\left|\oint_{|z| = r}\left(z^n + c\right)dz\right| \le» «M:\left(r^n + |c|\right)»\cdot«L:2\pi r»`, focus: ['M'], act: R`Put in $M = r^n + |c|$`, say: R`Multiply. ML gives a ceiling, not the value: here the true integral is $0$.`, le: ['abs(loop(w, 0, r, w^n + c))', '(r^n + abs(c))*2*pi*r'] },
    ],
    sym: { sum: 'z^n + c', rn: 'r^n', b: '|c|', head: R`\left|\oint_{|z| = r}\left(z^n + c\right)dz\right|`, L: R`2\pi r` },
    lines: (S) => ({
      3: [R`|${S.sum}| «rel:\le» «a:${S.rn}» + «b:${S.b}»`],
      5: [R`«H:${S.head} \le» «M:M»\cdot«L:${S.L}»`],
    }),
    sub: {
      vars: [{ sym: 'n', int: true }, { sym: 'r' }, { sym: 'c' }],
      presets: [{ n: '1', r: '1', c: '1' }, { n: '2', r: '2', c: '1' }, { n: '2', r: '3', c: '2i' }],
      ok: (v) => (!(realOnly(v.r) && v.r.re > 0) ? 'r must be a positive real number.' : !(realOnly(v.n) && Number.isInteger(v.n.re) && v.n.re >= 1 && v.n.re <= 6) ? 'Choose n from 1 to 6.' : true),
      S: (v, F) => {
        const n = v.n.re;
        const r = v.r.re;
        const zn = n === 1 ? 'z' : `z^{${n}}`;
        const sum = `${zn} ${F.t(v.c)}`;
        return { sum, rn: n === 1 ? F.n(r) : `${F.n(r)}^{${n}}`, b: F.n(F.X.abs(v.c)), head: R`\left|\oint_{|z| = ${F.n(r)}}\left(${sum}\right)dz\right|`, L: piC({ re: 2 * r, im: 0 }, F) };
      },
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
          R`|${sum}| «rel:\le» «a:${rn}» + «b:${F.n(ac)}» «Mq:= ${F.n(M)}»`,
          R`«L:L» «=:=» 2\pi\cdot ${F.n(r)} = ${piC({ re: 2 * r, im: 0 }, F)}`,
          R`«H:${head} \le» «M:${F.n(M)}»\cdot«L:${piC({ re: 2 * r, im: 0 }, F)}» = ${piC({ re: 2 * r * M, im: 0 }, F)}`,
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
      {
        beats: [
          { tex: R`«lhs:\left|\frac{1}{z^2 + 1}\right|» «=:=» «B:\frac{1}{|z^2 + 1|}»`, focus: ['lhs', 'B'], fresh: true, act: R`Find $M$: the size of $\tfrac{1}{z^2 + 1}$`, vnew: true, v: 'abs(1/(z^2 + 1))' },
        ],
        tex: R`«lhs:\left|\frac{1}{z^2 + 1}\right|» «=:=» «B:\frac{1}{«p:|z + i|»\,«q:|z - i|»}»`, focus: ['B'], act: R`Factor: $z^2 + 1 = (z + i)(z - i)$`, v: '1/(abs(z + i)*abs(z - i))', say: R`Factor the bottom. $|z + i|$ is the distance from $z$ to $-i$, and $|z - i|$ is the distance from $z$ to $i$.`, eq: ['abs(1/(z^2 + 1))', '1/(abs(z + i)*abs(z - i))'] },
      {
        beats: [
          { tex: R`«zp:z = 2 + iy,\ \ 0 \le y \le 1:» \qquad «p:|z + i|»`, focus: ['lhs', 'eq', 'B', 'zp', 'p'], act: R`On the path: $z = 2 + iy$`, vnew: true, v: 'abs(z + i)' },
          { tex: R`«zp:z = 2 + iy,\ \ 0 \le y \le 1:» \qquad «p:|z + i| = \sqrt{4 + (y + 1)^2}»`, focus: ['p'], act: R`The distance from $2 + iy$ to $-i$`, v: 'sqrt(4 + (y + 1)^2)' },
        ],
        tex: R`«zp:z = 2 + iy,\ \ 0 \le y \le 1:» \qquad «p:|z + i| = \sqrt{4 + (y + 1)^2} \ge \sqrt5»`, focus: ['p'], act: R`Smallest at $y = 0$: $\sqrt5$`, say: R`On the path the distance to $-i$ is smallest at the bottom end, $y = 0$.`, eq: ['abs(z + i)', 'sqrt(4 + (y + 1)^2)'], le: ['sqrt(5)', 'abs(z + i)'] },
      {
        beats: [
          { tex: R`«zp:z = 2 + iy,\ \ 0 \le y \le 1:» \qquad «p:|z + i| = \sqrt{4 + (y + 1)^2} \ge \sqrt5»«q:, \qquad |z - i| = \sqrt{4 + (y - 1)^2}»`, focus: ['q'], act: R`The distance from $2 + iy$ to $i$`, eq: ['abs(z - i)', 'sqrt(4 + (y - 1)^2)'] },
          { tex: R`«zp:z = 2 + iy,\ \ 0 \le y \le 1:» \qquad «p:|z + i| = \sqrt{4 + (y + 1)^2} \ge \sqrt5»«q:, \qquad |z - i| = \sqrt{4 + (y - 1)^2} \ge 2»`, focus: ['q'], act: R`Smallest at $y = 1$: $2$`, le: ['2', 'abs(z - i)'] },
        ],
        tex: R`«p:|z + i| \ge \sqrt5»«q:, \qquad |z - i| = \sqrt{4 + (y - 1)^2} \ge 2»`, focus: ['zp', 'p'], pair: true, act: 'Keep just the two bounds', say: R`The distance to $i$ is smallest at the top end, $y = 1$.`, eq: ['abs(z - i)', 'sqrt(4 + (y - 1)^2)'], le: ['2', 'abs(z - i)'] },
      {
        beats: [
          { tex: R`«lhs:\left|\frac{1}{z^2 + 1}\right|» «rel:=» «FR:\frac{1}{«p:|z + i|»«q:\,|z - i|»}»`, focus: ['lhs', 'FR'], fresh: true, act: R`Back to $|f|$, factored`, vnew: true, v: '1/(abs(z + i)*abs(z - i))' },
          { tex: R`«lhs:\left|\frac{1}{z^2 + 1}\right|» «rel:\le» «FR:\frac{1}{«p:\sqrt5»«q:\,|z - i|»}»`, focus: ['rel', 'FR'], pair: true, act: R`Use $|z + i| \ge \sqrt5$: a smaller bottom`, le: ['abs(1/(z^2 + 1))', '1/(sqrt(5)*abs(z - i))'] },
        ],
        tex: R`«lhs:\left|\frac{1}{z^2 + 1}\right|» «rel:\le» «FR:\frac{1}{«p:\sqrt5»«q:\cdot 2»}» «Mq:= M»`, focus: ['FR', 'Mq'], pair: true, act: R`Use $|z - i| \ge 2$; call it $M$`, say: R`A smaller bottom makes a larger fraction, so the two lower bounds underneath give an **upper** bound for the fraction.`, le: ['abs(1/(z^2 + 1))', '1/(2*sqrt(5))'] },
      { tex: R`«L:L» «=:=» |(2 + i) - 2| = |i| = 1`, say: R`The length of a segment is the distance between its ends.` },
      {
        beats: [
          { tex: R`«H:\left|\int_C \frac{dz}{z^2 + 1}\right| \le» «M:\frac{1}{2\sqrt5}»\cdot«L:1»`, focus: ['H', 'M', 'L'], fresh: true, act: R`Back to ML: put in $M$ and $L$`, le: ['abs(int(t, 0, 1, i/((2 + i*t)^2 + 1)))', '1/(2*sqrt(5))'] },
        ],
        tex: R`«H:\left|\int_C \frac{dz}{z^2 + 1}\right| \le» «M:\frac{1}{2\sqrt5}»\cdot«L:1» «res:= \frac{1}{2\sqrt5}»`, focus: ['res'], act: 'Multiply', say: R`Multiply $M$ by $L$.`, le: ['abs(int(t, 0, 1, i/((2 + i*t)^2 + 1)))', '1/(2*sqrt(5))'] },
    ],
  },
  // ------------------------------------------------------------------------------------------ Cauchy's formula
  {
    id: 'cif-poly', title: 'Cauchy’s integral formula: name f, read off 2πi f(z₀)', family: 'calculus', node: 'cif',
    blurb: 'One bad point inside, $z - z_0$ alone underneath: the top is $f$, and the loop integral is $2\\pi i\\,f(z_0)$.',
    vars: { a: 'C', b: 'C', z0: 'C' },
    steps: [
      { tex: R`\oint_C \frac{«f:a z^2 + b z»}{«d:z - z_0»}\,dz`, say: R`A simple closed loop, counterclockwise, with $z_0$ inside. Underneath is $z - z_0$ alone.` },
      {
        beats: [
          { focus: ['d'], look: true, act: R`Underneath: $z - z_0$ alone`, v: 'loop(z, z0, 1, (a*z^2 + b*z)/(z - z0))' },
          { focus: ['fn'], act: R`Name the top: $f(z) = a z^2 + b z$`, v: 'loop(z, z0, 1, (a*z^2 + b*z)/(z - z0))' },
        ],
        tex: R`«L:\oint_C \frac{«f:f(z)»}{«d:z - z_0»}\,dz»«fn:, \qquad f(z) = a z^2 + b z»`, focus: ['f'], act: R`Write the top as $f(z)$`, say: R`**Name $f$:** everything except $z - z_0$. Here it is a polynomial, analytic everywhere.`, v: 'loop(z, z0, 1, (a*z^2 + b*z)/(z - z0))' },
      { tex: R`«tp:2\pi i»\,«f:f(z_0)»`, from: { tp: 'd' }, focus: ['L', 'fn', 'tp', 'f'], pair: true, act: R`Cauchy: the loop becomes $2\pi i\,f(z_0)$`, say: R`**Cauchy’s integral formula.** The loop and the $z - z_0$ become "evaluate $f$ at $z_0$, times $2\pi i$".`, v: '2*pi*i*(a*z0^2 + b*z0)' },
      { tex: R`«tp:2\pi i»«f:\left(a z_0^2 + b z_0\right)»`, focus: ['f'], act: R`Put $z_0$ into $f$`, say: R`Plug $z_0$ into $f$.`, v: '2*pi*i*(a*z0^2 + b*z0)', eq: ['loop(z, z0, 1, (a*z^2 + b*z)/(z - z0))', '2*pi*i*(a*z0^2 + b*z0)'] },
    ],
    sym: { poly: 'a z^2 + b z', zm: 'z - z_0' },
    lines: (S) => ({
      1: [
        R`«L:\oint_C \frac{«f:${S.poly}»}{«d:${S.zm}»}\,dz»`,
        R`«L:\oint_C \frac{«f:${S.poly}»}{«d:${S.zm}»}\,dz»«fn:, \qquad f(z) = ${S.poly}»`,
      ],
    }),
    sub: {
      S: (v, F) => ({ poly: [cterm(v.a, 'z^2', true, F), cterm(v.b, 'z', isZero(v.a), F)].filter(Boolean).join(' ') || '0', zm: zMinus(v.z0, F) }),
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
          R`«L:\oint_C \frac{«f:${poly}»}{«d:${zMinus(z0, F)}»}\,dz»`,
          R`«L:\oint_C \frac{«f:f(z)»}{«d:${zMinus(z0, F)}»}\,dz»«fn:, \qquad f(z) = ${poly}»`,
          R`«tp:2\pi i»\,«f:f(${F.c(z0)})»`,
          R`«tp:2\pi i»«f:\left(${plugged}\right)» = 2\pi i\cdot ${F.p(fz)} = ${piC(X.mul({ re: 0, im: 2 }, fz), F)}`,
        ];
      },
    },
  },
  {
    id: 'cif-derivative', title: 'Cauchy’s formula for derivatives: a power underneath', family: 'calculus', node: 'cif',
    blurb: 'Match $(z - z_0)^{n+1}$, read off $n$, differentiate the top $n$ times, and evaluate at $z_0$.',
    vars: { a: 'C', z0: 'C', z: 'C' },
    steps: [
      { tex: R`«L:\oint_C \frac{«f:e^{a z}»}{«d:(z - z_0)^{3}»}\,dz»`, v: 'loop(w, z0, 1, exp(a*w)/(w - z0)^3)', say: R`A simple closed loop, counterclockwise, with $z_0$ inside. Underneath is a **power** of $z - z_0$.` },
      {
        beats: [
          { focus: ['d'], look: true, act: R`Underneath: a power of $z - z_0$`, v: 'loop(w, z0, 1, exp(a*w)/(w - z0)^3)' },
          { focus: ['n'], act: R`The power is $n + 1 = 3$, so $n = 2$`, eq: ['3', '2 + 1'] },
          { focus: ['d'], act: R`Write the power as $n + 1$`, eq: ['3', '2 + 1'] },
        ],
        tex: R`«L:\oint_C \frac{«f:f(z)»}{«d:(z - z_0)^{n+1}»}\,dz»«n:, \qquad n + 1 = 3 \ \Rightarrow\ n = 2»«fn:, \qquad f(z) = e^{a z}»`, focus: ['f', 'fn'], pair: true, act: R`The top is $f(z) = e^{a z}$`, say: R`**Match the shape.** The power underneath is $n + 1$, so $n$ is one less. The top is $f$.`, eq: ['loop(w, z0, 1, exp(a*w)/(w - z0)^3)', 'loop(w, z0, 1, exp(a*w)/(w - z0)^(2 + 1))'] },
      { tex: R`«FR:\frac{«tp:2\pi i»}{«n:n!»}»\,«f:f^{(n)}(z_0)»`, from: { tp: 'd' }, focus: ['L', 'n', 'fn', 'FR', 'f'], every: true, act: R`The formula: $\tfrac{2\pi i}{n!}\,f^{(n)}(z_0)$`, say: R`**The formula for derivatives.** The loop integral is $\dfrac{2\pi i}{n!}$ times the $n$-th derivative of $f$ at $z_0$.`, eq: ['loop(w, z0, 1, exp(a*w)/(w - z0)^3)', '2*pi*i/fact(2)*a^2*exp(a*z0)'] },
      { tex: R`«FR:\frac{«tp:2\pi i»}{«n:2!»}»\,«f:f''(z_0)»`, focus: ['n', 'f'], every: true, act: R`Put in $n = 2$`, say: R`Here $n = 2$: two derivatives, and $2! = 2$ underneath.`, eq: ['loop(w, z0, 1, exp(a*w)/(w - z0)^3)', '2*pi*i/fact(2)*a^2*exp(a*z0)'] },
      {
        beats: [
          { focus: ['FR', 'f', 'f0', 'f1'], act: R`First derivative: $a$ comes down`, eq: ['d(z, exp(a*z))', 'a*exp(a*z)'] },
        ],
        tex: R`«f0:f(z) = e^{a z}»«f1: \ \ \Rightarrow\ \ f'(z) = a\,e^{a z}»«f2: \ \ \Rightarrow\ \ »«f:f''(z) = a^2 e^{a z}»`, focus: ['f2', 'f'], act: R`Second derivative: another $a$`, say: R`**Differentiate twice.** Each derivative brings down one factor $a$.`, eq: [['d(z, exp(a*z))', 'a*exp(a*z)'], ['d(z, a*exp(a*z))', 'a^2*exp(a*z)']] },
      {
        beats: [
          { focus: ['f0', 'f1', 'f2', 'f', 'FR'], act: R`Put $f''(z_0)$ into the formula`, v: '2*pi*i/fact(2)*a^2*exp(a*z0)' },
        ],
        tex: R`«FR:\frac{«tp:2\pi i»}{«n:2»}»«f:\cdot a^2 e^{a z_0}»`, focus: ['n'], act: R`$2! = 2$`, say: R`Evaluate the second derivative at $z_0$.`, v: '2*pi*i/2*a^2*exp(a*z0)' },
      { tex: R`«r:\pi i\,a^2 e^{a z_0}»`, from: { r: ['tp', 'n', 'f'] }, focus: ['FR', 'f', 'r'], act: R`Simplify: $\tfrac{2\pi i}{2} = \pi i$`, say: R`Simplify. No integration was done.`, v: 'pi*i*a^2*exp(a*z0)', eq: ['loop(w, z0, 1, exp(a*w)/(w - z0)^3)', 'pi*i*a^2*exp(a*z0)'] },
    ],
    sym: { ex: 'e^{a z}', zm: 'z - z_0', at: 'z_0', A: 'a', a2: 'a^2 ', fz0: 'a^2 e^{a z_0}' },
    lines: (S) => ({
      1: [
        R`«L:\oint_C \frac{«f:${S.ex}»}{«d:(${S.zm})^{3}»}\,dz»`,
        R`«L:\oint_C \frac{«f:${S.ex}»}{«d:(${S.zm})^{3}»}\,dz»«n:, \qquad n + 1 = 3 \ \Rightarrow\ n = 2»`,
        R`«L:\oint_C \frac{«f:${S.ex}»}{«d:(${S.zm})^{n+1}»}\,dz»«n:, \qquad n + 1 = 3 \ \Rightarrow\ n = 2»`,
      ],
      4: [R`«f0:f(z) = ${S.ex}»«f1: \ \ \Rightarrow\ \ f'(z) = ${S.A}${S.ex}»`],
      5: [R`«FR:\frac{«tp:2\pi i»}{«n:2!»}»«f:\cdot ${S.fz0}»`],
    }),
    sub: {
      S: (v, F) => {
        const { a, z0 } = v;
        const A = co(a, F);
        const at = isZero(z0) ? '0' : cpi(z0, F);
        const atB = at.includes(' ') || at.startsWith('-') ? `(${at})` : at;
        const a2 = F.X.mul(a, a);
        return { ex: `e^{${A}z}`, zm: zMinus(z0, F), at, A, fz0: `${co(a2, F)}e^{${isOne(a) ? at : R`${F.p(a)}\cdot ${atB}`}}` };
      },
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
          R`«L:\oint_C \frac{«f:${ex}»}{«d:(${zm})^{3}»}\,dz»`,
          R`«L:\oint_C \frac{«f:f(z)»}{«d:(${zm})^{n+1}»}\,dz»«n:, \qquad n + 1 = 3 \ \Rightarrow\ n = 2»«fn:, \qquad f(z) = ${ex}»`,
          R`«FR:\frac{«tp:2\pi i»}{«n:n!»}»\,«f:f^{(n)}(${at})»`,
          R`«FR:\frac{«tp:2\pi i»}{«n:2!»}»\,«f:f''(${at})»`,
          R`«f0:f(z) = ${ex}»«f1: \ \ \Rightarrow\ \ f'(z) = ${A}${ex}»«f2: \ \ \Rightarrow\ \ »«f:f''(z) = ${co(a2, F)}${ex}»`,
          R`«FR:\frac{«tp:2\pi i»}{«n:2»}»«f:\cdot ${co(a2, F)}e^{${isOne(a) ? at : R`${F.p(a)}\cdot ${atB}`}} = ${F.c(w)}»`,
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
      { tex: R`«L:\oint_{|z| = 3} \frac{«f:e^{z^2 - 1}»}{«d:(z - 2)^{3}»}\,dz»`, say: R`The circle $|z| = 3$, counterclockwise. The bad point is $z_0 = 2$, and $|2| < 3$: inside.` },
      {
        beats: [
          { tex: R`«L:\oint_{|z| = 3} \frac{«f:e^{z^2 - 1}»}{«d:(z - 2)^{3}»}\,dz»«nn:, \qquad n + 1 = 3 \ \Rightarrow\ n = 2»`, focus: ['nn'], act: R`The power is $n + 1 = 3$, so $n = 2$`, eq: ['3', '2 + 1'] },
          { tex: R`«L:\oint_{|z| = 3} \frac{«f:e^{z^2 - 1}»}{«d:(z - 2)^{3}»}\,dz»«nn:, \qquad n + 1 = 3 \ \Rightarrow\ n = 2»«fn:, \qquad f(z) = e^{z^2 - 1}»`, focus: ['fn'], act: R`The top is $f(z) = e^{z^2 - 1}$`, eq: ['3', '2 + 1'] },
        ],
        tex: R`«nn:n + 1 = 3 \ \Rightarrow\ n = 2»«fn:, \qquad f(z) = e^{z^2 - 1}»`, focus: ['L', 'nn'], act: 'Keep the two facts', say: R`**Match the shape** $\dfrac{f(z)}{(z - z_0)^{n+1}}$. The top is entire.`, eq: ['3', '2 + 1'] },
      { tex: R`«L:\oint_{|z| = 3} \frac{e^{z^2 - 1}}{(z - 2)^{3}}\,dz» «=:=» \frac{«tp:2\pi i»}{«d:2!»}\,«f:f''(2)»`, say: R`**The formula for derivatives** with $n = 2$.` },
      { tex: R`«lhs:f'(z)» «=:=» «c:2z»\,«e:e^{z^2 - 1}»`, say: R`**First derivative:** the chain rule. The derivative of the exponent, $2z$, comes out in front.`, eq: ['d(z, exp(z^2 - 1))', '2*z*exp(z^2 - 1)'] },
      {
        beats: [
          { tex: R`«lhs:f''(z)» «=:=» «p1:(2z)'\,e^{z^2 - 1}» «p2:+ 2z\,\big(e^{z^2 - 1}\big)'»`, from: { p1: ['c'], p2: ['c', 'e'] }, focus: ['lhs', 'p1', 'p2'], fresh: true, act: R`Product rule: $(uv)' = u'v + uv'$`, vnew: true, v: 'd(z, 2*z*exp(z^2 - 1))' },
          { tex: R`«lhs:f''(z)» «=:=» «p1:2\,e^{z^2 - 1}» «p2:+ 2z\,\big(e^{z^2 - 1}\big)'»`, focus: ['p1'], act: R`$(2z)' = 2$`, v: '2*exp(z^2 - 1) + 2*z*d(z, exp(z^2 - 1))' },
        ],
        tex: R`«lhs:f''(z)» «=:=» «p1:2\,e^{z^2 - 1}» «p2:+ 2z\cdot 2z\,e^{z^2 - 1}»`, focus: ['p2'], act: R`$\big(e^{z^2 - 1}\big)' = 2z\,e^{z^2 - 1}$`, v: '2*exp(z^2 - 1) + 2*z*2*z*exp(z^2 - 1)', say: R`**Second derivative:** the product rule. Differentiate $2z$ and keep the exponential, then keep $2z$ and differentiate the exponential.`, eq: ['d(z, 2*z*exp(z^2 - 1))', '2*exp(z^2 - 1) + 2*z*2*z*exp(z^2 - 1)'] },
      { tex: R`«lhs:f''(z)» «=:=» «k:(4z^2 + 2)»\,e^{«x:z^2 - 1»}`, from: { k: ['p1', 'p2'] }, focus: ['p1', 'p2', 'k'], act: R`Factor out $e^{z^2 - 1}$`, v: '(4*z^2 + 2)*exp(z^2 - 1)', say: R`Factor out the exponential.`, eq: ['2*exp(z^2 - 1) + 2*z*2*z*exp(z^2 - 1)', '(4*z^2 + 2)*exp(z^2 - 1)'] },
      {
        beats: [
          { tex: R`«lhs:f''(2)» «=:=» «k:(4\cdot 2^2 + 2)»\,e^{«x:2^2 - 1»}`, focus: ['lhs', 'k', 'x'], every: true, act: R`Put in $z = 2$ everywhere`, vnew: true, v: '(4*2^2 + 2)*exp(2^2 - 1)' },
          { tex: R`«lhs:f''(2)» «=:=» «k:(4\cdot 4 + 2)»\,e^{«x:4 - 1»}`, focus: ['k', 'x'], every: true, act: R`$2^2 = 4$`, v: '(4*4 + 2)*exp(4 - 1)' },
        ],
        tex: R`«lhs:f''(2)» «=:=» «k:(4\cdot 4 + 2)»\,e^{«x:4 - 1»} «res:= 18\,e^{3}»`, focus: ['res'], act: 'Work out the numbers', v: '18*exp(3)', say: R`Evaluate at $z_0 = 2$.`, eq: ['(4*2^2 + 2)*exp(2^2 - 1)', '18*exp(3)'] },
      {
        beats: [
          { tex: R`«L:\oint_{|z| = 3} \frac{e^{z^2 - 1}}{(z - 2)^{3}}\,dz» «=:=» «R:\frac{2\pi i}{2}\cdot 18\,e^{3}»`, focus: ['L', 'R'], fresh: true, act: R`Put $f''(2) = 18\,e^3$ into the formula`, vnew: true, v: '2*pi*i/2*18*exp(3)' },
        ],
        tex: R`«L:\oint_{|z| = 3} \frac{e^{z^2 - 1}}{(z - 2)^{3}}\,dz» «=:=» «R:\frac{2\pi i}{2}\cdot 18\,e^{3}» «r:= 18\pi i\,e^{3}»`, focus: ['r'], act: 'Simplify', v: '18*pi*i*exp(3)', say: R`Put it into the formula.`, eq: ['loop(w, 0, 3, exp(w^2 - 1)/(w - 2)^3)', '18*pi*i*exp(3)'] },
    ],
  },
  {
    id: 'cif-two-inside', title: 'Two bad points inside: split, then Cauchy twice', family: 'calculus', node: 'cif',
    blurb: 'Partial fractions turn one loop integral with two bad points into two loop integrals with one each.',
    vars: { z: 'C' },
    steps: [
      { tex: R`\oint_{|z| = 2}\frac{e^z}{«d:z^2 + 1»}\,dz`, v: 'loop(w, 0, 2, exp(w)/(w^2 + 1))', say: R`A closed loop and a fraction: look for the zeros of the bottom.` },
      { tex: R`«I:\oint_{|z| = 2}»«P:\frac{e^z}{«d1:(z - i)»«d2:(z + i)»}»«dz:\,dz»`, from: { d1: ['d'], d2: ['d'] }, v: 'loop(w, 0, 2, exp(w)/(w^2 + 1))', say: R`Factor. The bad points are $i$ and $-i$. Both have modulus $1 < 2$: both are inside.` },
      {
        beats: [
          { tex: R`«I:\oint_{|z| = 2}»«P:e^z\,«k:\frac{1}{2i}»\left(\frac{1}{z - i} - \frac{1}{z + i}\right)»«dz:\,dz»`, focus: ['P'], act: R`Partial fractions on $\tfrac{1}{(z - i)(z + i)}$`, v: 'loop(w, 0, 2, exp(w)/(2*i)*(1/(w - i) - 1/(w + i)))' },
          { tex: R`«k:\frac{1}{2i}»«I:\oint_{|z| = 2}»«P:e^z\left(\frac{1}{z - i} - \frac{1}{z + i}\right)»«dz:\,dz»`, focus: ['k'], pair: true, act: R`The constant $\tfrac{1}{2i}$ comes out front`, v: '1/(2*i)*loop(w, 0, 2, exp(w)*(1/(w - i) - 1/(w + i)))' },
        ],
        tex: R`«k:\frac{1}{2i}»«S:\left(«d1:\oint_{|z| = 2}\frac{e^z}{z - i}\,dz» - «d2:\oint_{|z| = 2}\frac{e^z}{z + i}\,dz»\right)»`, focus: ['I', 'P', 'S', 'dz'], act: R`One integral for each term`, v: '1/(2*i)*(loop(w, 0, 2, exp(w)/(w - i)) - loop(w, 0, 2, exp(w)/(w + i)))', say: R`**Partial fractions:** $\dfrac{1}{(z - i)(z + i)} = \dfrac{1}{2i}\left(\dfrac{1}{z - i} - \dfrac{1}{z + i}\right)$. Now each integral has one bad point.`, eq: ['1/((z - i)*(z + i))', '1/(2*i)*(1/(z - i) - 1/(z + i))'] },
      {
        beats: [
          { tex: R`«k:\frac{1}{2i}»«S:\left(«d1:2\pi i\,e^{i}» - «d2:\oint_{|z| = 2}\frac{e^z}{z + i}\,dz»\right)»`, focus: ['d1'], act: R`Cauchy at $z_0 = i$: $2\pi i\,e^{i}$`, v: '1/(2*i)*(2*pi*i*exp(i) - loop(w, 0, 2, exp(w)/(w + i)))' },
        ],
        tex: R`«k:\frac{1}{2i}»«S:\left(«d1:2\pi i\,e^{i}» - «d2:2\pi i\,e^{-i}»\right)»`, focus: ['d2'], act: R`Cauchy at $z_0 = -i$: $2\pi i\,e^{-i}$`, v: '1/(2*i)*(2*pi*i*exp(i) - 2*pi*i*exp(-i))', say: R`**Cauchy’s integral formula, twice,** with $f(z) = e^z$: once at $z_0 = i$, once at $z_0 = -i$.`, eq: [['loop(w, 0, 2, exp(w)/(w - i))', '2*pi*i*exp(i)'], ['loop(w, 0, 2, exp(w)/(w + i))', '2*pi*i*exp(-i)']] },
      {
        beats: [
          { tex: R`«k:\frac{1}{2i}»«tp:\cdot 2\pi i»«S:\left(«d1:e^{i}» - «d2:e^{-i}»\right)»`, focus: ['tp', 'S'], every: true, act: R`Take $2\pi i$ out of both terms`, v: '1/(2*i)*2*pi*i*(exp(i) - exp(-i))' },
        ],
        tex: R`«k:\pi»«S:\left(«d1:e^{i}» - «d2:e^{-i}»\right)»`, focus: ['k', 'tp'], act: R`$\tfrac{2\pi i}{2i} = \pi$`, v: 'pi*(exp(i) - exp(-i))', say: R`$\dfrac{2\pi i}{2i} = \pi$.` },
      {
        beats: [
          { tex: R`«k:\pi»«S:\cdot«s:2i\sin 1»»`, from: { s: ['d1', 'd2'] }, focus: ['S'], act: R`$e^{i} - e^{-i} = 2i\sin 1$`, v: 'pi*2*i*sin(1)' },
        ],
        tex: R`«k:\pi»«S:\cdot«s:2i\sin 1»» «res:= 2\pi i\sin 1»`, focus: ['res'], act: 'Tidy the product', v: '2*pi*i*sin(1)', say: R`$e^{i} - e^{-i} = 2i\sin 1$, the exponential form of the sine.`, eq: ['loop(w, 0, 2, exp(w)/(w^2 + 1))', 'pi*(exp(i) - exp(-i))', '2*pi*i*sin(1)'] },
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
      {
        beats: [
          { focus: ['t2'], act: R`$3t^2(bi) = 3b\,i\,t^2$`, v: 'int(t, 0, 1, (t + b*i)^3)' },
          { focus: ['t1'], act: R`$(bi)^2 = b^2 i^2 = -b^2$`, v: 'int(t, 0, 1, t^3 + 3*b*i*t^2 - 3*b^2*t + (b*i)^3)' },
        ],
        tex: R`\int_0^1\left(«t3:t^3» «t2:+ 3b\,i\,t^2» «t1:- 3b^2\,t» «t0:- b^3\,i»\right)dt`, focus: ['t0'], act: R`$(bi)^3 = b^3 i^3 = -b^3\,i$`, v: 'int(t, 0, 1, t^3 + 3*b*i*t^2 - 3*b^2*t - b^3*i)', say: R`Use $i^2 = -1$ and $i^3 = -i$. Two terms are real, two carry an $i$.`, eq: ['(t + b*i)^3', 't^3 + 3*b*i*t^2 - 3*b^2*t - b^3*i'] },
      {
        beats: [
          { focus: ['t2', 't1'], pair: true, act: R`Real terms first, terms with $i$ last`, v: 'int(t, 0, 1, t^3 - 3*b^2*t + 3*b*i*t^2 - b^3*i)' },
        ],
        tex: R`\int_0^1\left(«t3:t^3» «t1:- 3b^2\,t»\right)dt + i\int_0^1\left(«t2:3b\,t^2» «t0:- b^3»\right)dt`, focus: ['t2', 't0'], fresh: true, act: R`Split: real part, then $i$ times the rest`, v: 'int(t, 0, 1, t^3 - 3*b^2*t) + i*int(t, 0, 1, 3*b*t^2 - b^3)', say: R`**Split.** Real terms in one integral, imaginary terms in the other, with $i$ outside.`, eq: ['(t + b*i)^3', '(t^3 - 3*b^2*t) + i*(3*b*t^2 - b^3)'] },
      { tex: R`\left[«t3:\frac{t^4}{4}» «t1:- \frac{3b^2t^2}{2}»\right]_0^1 + i\left[«t2:b\,t^3» «t0:- b^3\,t»\right]_0^1`, fresh: true, every: true, focus: ['t3', 't1', 't2', 't0'], act: 'Integrate each part in $t$', say: R`**Integrate each part:** two ordinary real integrals.`, eq: [['d(t, t^4/4 - 3*b^2*t^2/2)', 't^3 - 3*b^2*t'], ['d(t, b*t^3 - b^3*t)', '3*b*t^2 - b^3']] },
      { tex: R`\left(«t3:\frac14» «t1:- \frac{3b^2}{2}»\right) + i\left(«t2:b» «t0:- b^3»\right)`, fresh: true, every: true, focus: ['t3', 't1', 't2', 't0'], act: 'Each part: top end minus bottom end', say: R`**Glue:** real part plus $i$ times imaginary part.`, eq: ['int(s, 0, 1, (s + b*i)^3)', '(1/4 - 3*b^2/2) + i*(b - b^3)'] },
      { tex: R`\left[\frac{(t + bi)^4}{4}\right]_0^1 = \frac{(1 + bi)^4 - (bi)^4}{4}`, say: R`**Check** with the power rule, treating $i$ as a constant. It is the same number.`, eq: ['((1 + b*i)^4 - (b*i)^4)/4', '(1/4 - 3*b^2/2) + i*(b - b^3)'] },
    ],
    sym: { t2o: '+ 3t^2(bi)', t1o: '+ 3t(bi)^2', t0o: '+ (bi)^3', t2: R`+ 3b\,i\,t^2`, t1: R`- 3b^2\,t`, t0: R`- b^3\,i` },
    lines: (S) => ({
      2: [
        R`\int_0^1\left(«t3:t^3» «t2:${S.t2}» «t1:${S.t1o}» «t0:${S.t0o}»\right)dt`,
        R`\int_0^1\left(«t3:t^3» «t2:${S.t2}» «t1:${S.t1}» «t0:${S.t0o}»\right)dt`,
      ],
      3: [R`\int_0^1\left(«t3:t^3» «t1:${S.t1}» «t2:${S.t2}» «t0:${S.t0}»\right)dt`],
    }),
    sub: {
      S: (v, F) => { const b = v.b.re; const bi = F.ci(b); return { t1o: `+ 3t(${bi})^2`, t0o: `+ (${bi})^3`, t2: tm(3 * b, 'i\\,t^2', false, F), t1: tm(-3 * b * b, 't', false, F), t0: tm(-b * b * b, 'i', false, F) }; },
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
      {
        beats: [
          { focus: ['s0'], act: R`$i^2 = -1$`, v: 'int(t, 0, 1, a^2*t^2 + 2*a*b*i*t - b^2)' },
          { focus: ['s1', 's0'], pair: true, act: R`Move the term with $i$ to the end`, v: 'int(t, 0, 1, a^2*t^2 - b^2 + 2*a*b*i*t)' },
        ],
        tex: R`\int_0^1\left(«s2:a^2t^2» «s0:- b^2»\right)dt + i\int_0^1 «s1:2ab\,t»\,dt`, focus: ['s1'], fresh: true, act: R`Split: real part, then $i$ times the rest`, v: 'int(t, 0, 1, a^2*t^2 - b^2) + i*int(t, 0, 1, 2*a*b*t)', say: R`$i^2 = -1$. **Split** into the real part and the imaginary part.`, eq: ['(a*t + b*i)^2', '(a^2*t^2 - b^2) + i*(2*a*b*t)'] },
      { tex: R`\left[«s2:\frac{a^2t^3}{3}» «s0:- b^2t»\right]_0^1 + i\,\Big[«s1:ab\,t^2»\Big]_0^1`, fresh: true, every: true, focus: ['s2', 's0', 's1'], act: 'Integrate each part in $t$', say: R`**Integrate each part.**`, eq: [['d(t, a^2*t^3/3 - b^2*t)', 'a^2*t^2 - b^2'], ['d(t, a*b*t^2)', '2*a*b*t']] },
      { tex: R`\left(«s2:\frac{a^2}{3}» «s0:- b^2»\right) + i\,«s1:ab»`, fresh: true, every: true, focus: ['s2', 's0', 's1'], act: 'Each part: top end minus bottom end', say: R`**Glue.**`, eq: ['int(s, 0, 1, (a*s + b*i)^2)', '(a^2/3 - b^2) + i*a*b'] },
      { tex: R`\left[\frac{(at + bi)^3}{3a}\right]_0^1 = \frac{(a + bi)^3 - (bi)^3}{3a}`, say: R`**Check** with the power rule. The extra $a$ underneath undoes the chain rule.`, eq: ['((a + b*i)^3 - (b*i)^3)/(3*a)', '(a^2/3 - b^2) + i*a*b'] },
    ],
    sym: { s2: 'a^2t^2', s1: R`+ 2ab\,i\,t`, s0o: 'b^2i^2', s0: '- b^2' },
    lines: (S) => ({
      2: [
        R`\int_0^1\left(«s2:${S.s2}» «s1:${S.s1}» «s0:${S.s0}»\right)dt`,
        R`\int_0^1\left(«s2:${S.s2}» «s0:${S.s0}» «s1:${S.s1}»\right)dt`,
      ],
    }),
    sub: {
      S: (v, F) => { const a = v.a.re; const b = v.b.re; return { s2: tm(a * a, 't^2', true, F), s1: tm(2 * a * b, 'i\\,t', false, F), s0: `- ${F.n(b * b)}` }; },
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
      { tex: R`F(z) = \tfrac12\,e^{z^2}, \qquad F'(z) = z\,e^{z^2}`, fresh: true, focus: ['e'], act: R`Find $F$ with $F' = z\,e^{z^2}$`, say: R`An antiderivative, from the substitution $u = z^2$. Check it by differentiating.`, eq: ['d(z, exp(z^2)/2)', 'z*exp(z^2)'] },
      { tex: R`\int_\gamma z\,e^{z^2}\,dz «=:=» F(«e:b») - F(«s:0»)`, fresh: true, focus: ['e', 's'], act: 'End minus start, in $F$', v: 'exp(b^2)/2 - exp(0)/2', say: R`**The fundamental theorem:** the antiderivative at the end, minus the antiderivative at the start.` },
      { tex: R`\int_\gamma z\,e^{z^2}\,dz «=:=» \tfrac12\,«E:e^{«e:b^2»}» «S0:- \tfrac12\,e^{«s:0»}»`, focus: ['e', 's'], fresh: true, act: R`Put $b$ and $0$ into $F$`, v: 'exp(b^2)/2 - exp(0)/2', say: R`Plug both ends into $F$.` },
      {
        beats: [
          { focus: ['S0'], act: R`$e^0 = 1$`, v: 'exp(b^2)/2 - 1/2' },
        ],
        tex: R`\int_\gamma z\,e^{z^2}\,dz «=:=» \tfrac12\left(«E:e^{«e:b^2»}» - 1\right)`, focus: ['S0', 'E'], fresh: true, act: R`Take $\tfrac12$ out of both terms`, v: '(exp(b^2) - 1)/2', say: R`$e^0 = 1$. Square $b$ before going on.`, eq: ['int(t, 0, 1, (b*t)*exp((b*t)^2)*b)', '(exp(b^2) - 1)/2'] },
      {
        beats: [
          { focus: ['bq'], act: R`Name the parts: $b^2 = p + iq$`, v: '(exp(b^2) - 1)/2' },
          { focus: ['E'], act: R`Peel: $e^{p + iq} = e^p(\cos q + i\sin q)$`, v: '(exp(p)*(cos(q) + i*sin(q)) - 1)/2' },
        ],
        tex: R`\tfrac12\left(«re:e^{p}\cos q» - 1\right) + \tfrac{i}{2}\,«im:e^{p}\sin q»«bq:, \qquad b^2 = p + iq»`, from: { re: ['E'], im: ['E'] }, focus: ['H', 'E', 're', 'im'], fresh: true, act: 'Multiply out; sort real from imaginary', v: '(exp(p)*cos(q) - 1)/2 + i/2*exp(p)*sin(q)', say: R`**Cartesian form:** peel the exponent, $e^{p + iq} = e^{p}(\cos q + i\sin q)$, and collect.`, eq: ['(exp(b^2) - 1)/2', '(exp(p)*cos(q) - 1)/2 + i/2*exp(p)*sin(q)'] },
    ],
    sym: { head: R`\int_\gamma z\,e^{z^2}\,dz`, sq: 'b^2', b2: 'b^2', bq: 'p + iq', p: 'p', q: 'q' },
    lines: (S) => ({
      4: [R`${S.head} «=:=» \tfrac12\,«E:e^{«e:${S.sq}»}» «S0:- \tfrac12\cdot 1»`],
      5: [
        R`«H:${S.head} «=:=»» \tfrac12\left(«E:e^{«e:${S.b2}»}» - 1\right)«bq:, \qquad b^2 = ${S.bq}»`,
        R`«H:${S.head} «=:=»» \tfrac12\left(«E:e^{${S.p}}\left(\cos ${S.q} + i\sin ${S.q}\right)» - 1\right)«bq:, \qquad b^2 = ${S.bq}»`,
      ],
    }),
    sub: {
      S: (v, F) => { const b2 = F.X.mul(v.b, v.b); const sq = Math.abs(v.b.re) > 5e-10 && Math.abs(v.b.im) > 5e-10 ? `(${F.c(v.b)})^2` : `${F.b(v.b)}^2`; return { head: R`\int_\gamma z\,e^{z^2}\,dz`, sq, b2: F.c(b2), bq: F.c(b2), p: F.n(b2.re), q: F.angp(b2.im) }; },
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
          R`${head} «=:=» \tfrac12\,«E:e^{«e:${sq}»}» «S0:- \tfrac12\,e^{«s:0»}»`,
          R`${head} «=:=» \tfrac12\left(«E:e^{«e:${F.c(b2)}»}» - 1\right)`,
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
      { tex: R`\left[«e:e^z» + «q:\frac{z^3}{3}» + «o:z»\right]_a^b`, fresh: true, every: true, focus: ['e', 'q', 'o'], act: 'An antiderivative for each term', say: R`**An antiderivative, term by term.** Check: its derivative is the integrand.`, eq: ['d(z, exp(z) + z^3/3 + z)', 'exp(z) + z^2 + 1'] },
      { tex: R`\left(«e:e^b» + «q:\frac{b^3}{3}» + «o:b»\right) - \left(«e2:e^a» + «q2:\frac{a^3}{3}» + «o2:a»\right)`, from: { e2: 'e', q2: 'q', o2: 'o' }, fresh: true, every: true, focus: ['e', 'q', 'o', 'e2', 'q2', 'o2'], act: 'End minus start', v: '(exp(b) + b^3/3 + b) - (exp(a) + a^3/3 + a)', say: R`**The fundamental theorem:** the value at the end minus the value at the start.` },
      {
        beats: [
          { from: { e2: 'e2', q2: 'q2' }, focus: ['e', 'e2', 'q', 'q2', 'o', 'o2'], fresh: true, act: R`Pair like with like`, v: '(exp(b) - exp(a)) + (b^3/3 - a^3/3) + (b - a)' },
        ],
        tex: R`\left(«e:e^b» «e2:- e^a»\right) + «Q:«q:\frac{b^3 - a^3}{3}»» + \left(«o:b» «o2:- a»\right)`, from: { q: ['q', 'q2'] }, focus: ['Q'], act: R`One fraction: $\tfrac{b^3 - a^3}{3}$`, v: '(exp(b) - exp(a)) + (b^3 - a^3)/3 + (b - a)', say: R`Pair like with like. Then work out the powers.`, eq: ['int(t, 0, 1, (exp(a + t*(b - a)) + (a + t*(b - a))^2 + 1)*(b - a))', '(exp(b) - exp(a)) + (b^3 - a^3)/3 + (b - a)'] },
    ],
    sym: { e: 'e^b', e2: '- e^a', q: R`\frac{b^3}{3}`, q2: R`- \frac{a^3}{3}`, o: 'b', o2: '- a' },
    lines: (S) => ({
      3: [R`\left(«e:${S.e}» «e2:${S.e2}»\right) + «Q:\left(«q:${S.q}» «q2:${S.q2}»\right)» + \left(«o:${S.o}» «o2:${S.o2}»\right)`],
    }),
    sub: {
      S: (v, F) => ({ e: `e^{${F.c(v.b)}}`, e2: `- e^{${F.c(v.a)}}`, q: R`\frac{${F.b(v.b)}^3}{3}`, q2: R`- \frac{${F.b(v.a)}^3}{3}`, o: F.g(v.b), o2: F.m(v.a) }),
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
          R`\left(«e:e^{${B}}» «e2:- e^{${A}}»\right) + «Q:«q:\frac{${F.g(b3)} ${F.m(a3)}}{3}»» + «o:${F.p(X.sub(b, a))}» \approx ${F.c(res, 4)}`,
        ];
      },
    },
  },
]);
