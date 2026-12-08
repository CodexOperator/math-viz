// js/morph/lib/base.js — morphs of the base moves: crossing the equals sign, repetition, fractions, powers.
// Shape of a morph (see js/morph/index.js):
//   { id, title, family, node, blurb, vars, let, steps: [{ tex, say, from, cancel, eq, le, at, tol }], sub }
//   tex    TeX with «key:piece» tags (js/morph/engine.js)        say   one Rich sentence for the step
//   eq     expressions that must all be equal at random values of `vars` (a list, or a list of lists)
//   le     [small, big]: small <= big as real numbers            at / tol   fixed values and a tolerance for a limit
//   sub    { vars: [{ sym, tex, keys, real, int }], presets: [{ sym: 'text' }], ok(v), steps(v, F) -> [tex | null] }
import { tm, finish } from './tex-util.js';

const R = String.raw;

export const BASE = finish([
  {
    id: 'solve-linear', title: 'Solve ax + b = c: two crossings', family: 'additive', node: 'linear-eq',
    blurb: 'The two base moves. A term crosses the equals sign and its sign flips. A factor crosses and drops underneath.',
    vars: { a: 'C', b: 'C', c: 'C' }, let: { x: '(c - b)/a' },
    steps: [
      { tex: R`«a:a»«x:x» «b:+ b» «=:=» «c:c»`, say: 'A term $+b$ and a factor $a$ stand between $x$ and the answer.', eq: ['a*x + b', 'c'] },
      { tex: R`«L:«a:a»«x:x»» «=:=» «c:c» «b:- b»`, say: 'Subtract $b$ from both sides. Seen as motion: the term crosses the equals sign and **its sign flips**.', eq: ['a*x', 'c - b'] },
      { tex: R`«L:«x:x»» «=:=» «F:\frac{«c:c» «b:- b»}{«a:a»}»`, focus: ['L', 'a', 'x', '=', 'F'], pair: true, act: R`Divide by $a$: it drops underneath`, say: 'Divide both sides by $a$. The factor crosses and **turns into its inverse**: it drops into the denominator.', eq: ['x', '(c - b)/a'] },
    ],
    sub: {
      vars: [{ sym: 'a' }, { sym: 'b' }, { sym: 'c' }],
      presets: [{ a: '2', b: '3', c: '11' }, { a: 'i', b: '1', c: '3+i' }, { a: '1+i', b: '-2', c: '4i' }],
      ok: (v) => (v.a.re || v.a.im ? true : 'a must not be 0.'),
      steps: (v, F) => {
        const { a, b, c } = v;
        const X = F.X;
        const x = X.div(X.sub(c, b), a);
        const mb = F.m(b);
        return [
          R`«a:${F.p(a)}»«x:x» «b:${F.t(b)}» «=:=» «c:${F.c(c)}»`,
          R`«a:${F.p(a)}»«x:x» «=:=» «c:${F.c(c)}» «b:${mb}»`,
          R`«x:x» «=:=» \frac{«c:${F.c(c)}» «b:${mb}»}{«a:${F.c(a)}»} «r:= ${F.c(x)}»`,
        ];
      },
    },
  },
  {
    id: 'repeat', title: 'Repetition: add, multiply, power', family: 'multiplicative', node: 'a-times-x',
    blurb: 'The repetition thread. Adding the same thing over and over is a product; multiplying it over and over is a power.',
    vars: { x: 'pos' },
    steps: [
      { tex: R`«x1:x» + «x2:x» + «x3:x» + «x4:x»`, say: 'The same number, added four times.' },
      { tex: R`«n:4»\cdot«x:x»`, from: { x: ['x1', 'x2', 'x3', 'x4'], n: ['x1', 'x2', 'x3', 'x4'] }, say: 'Repeated addition **is** multiplication: the count comes out in front.', eq: ['x + x + x + x', '4*x'] },
      { tex: R`«x1:x»\cdot«x2:x»\cdot«x3:x»\cdot«x4:x»`, from: { x1: ['x'], x2: ['x'], x3: ['x'], x4: ['x', 'n'] }, say: 'Now repeat the next operation up: the same number, multiplied four times.' },
      { tex: R`«x:x»^{«n:4»}`, from: { x: ['x1', 'x2', 'x3', 'x4'], n: ['x1', 'x2', 'x3', 'x4'] }, say: 'Repeated multiplication **is** a power: the count climbs into the exponent.', eq: ['x*x*x*x', 'x^4'] },
      { tex: R`e^{«n:4»\,\ln «x:x»}`, say: 'And $e^{\ldots}$ turns the power back into a product upstairs. This is how $x^y$ is defined when $y$ is not a count.', eq: ['x^4', 'exp(4*ln(x))'] },
    ],
  },
  {
    id: 'conj-divide', title: 'Divide by multiplying by the conjugate', family: 'multiplicative', node: 'x-over-y',
    blurb: 'A complex denominator is removed by multiplying top and bottom by its conjugate.',
    vars: { a: 'real', b: 'real', c: 'real', d: 'real' },
    steps: [
      { tex: R`\frac{«N:a + bi»}{«D:c + di»}`, say: 'A complex number underneath. The aim is a **real** denominator.' },
      { tex: R`\frac{«N:a + bi»}{«D:c + di»}\cdot\frac{«K1:c - di»}{«K2:c - di»}`, from: { K1: 'D', K2: 'D' }, say: 'Multiply top and bottom by the conjugate of the bottom. That is multiplying by 1.', eq: ['(a + b*i)/(c + d*i)', '(a + b*i)/(c + d*i)*((c - d*i)/(c - d*i))'] },
      { tex: R`\frac{«N:(a + bi)»«K1:(c - di)»}{«D:(c + di)»«K2:(c - di)»}`, say: 'Tops together, bottoms together.' },
      {
        beats: [
          { from: { m1: ['D', 'K2'], m2: ['D', 'K2'], m3: ['D', 'K2'], m4: ['D', 'K2'] }, focus: ['D', 'K2', 'm1', 'm2', 'm3', 'm4'], act: 'Multiply out the bottom: four products', eq: ['(c + d*i)*(c - d*i)', 'c^2 - c*d*i + c*d*i - d^2*i^2'] },
          { cancel: [['m2', 'm3']], focus: ['m2', 'm3', 'm4'], pair: true, act: 'The two cross terms cancel', eq: ['c^2 - c*d*i + c*d*i - d^2*i^2', 'c^2 - d^2*i^2'] },
        ],
        tex: R`\frac{«N:(a + bi)»«K1:(c - di)»}{«M:c^2 + d^2»}`, from: { M: ['m1', 'm4'] }, focus: ['M', 'm4'], act: R`$i^2 = -1$: the bottom is real`, say: 'Bottom: $(c + di)(c - di) = c^2 + d^2$. The cross terms cancel, so it is real.', eq: ['(c + d*i)*(c - d*i)', 'c^2 + d^2'] },
      {
        beats: [
          { from: { t1: ['N', 'K1'], t2: ['N', 'K1'], t3: ['N', 'K1'], t4: ['N', 'K1'] }, focus: ['N', 'K1', 't1', 't2', 't3', 't4'], act: 'Multiply out the top: four products', eq: ['(a + b*i)*(c - d*i)', 'a*c - a*d*i + b*c*i - b*d*i^2'] },
          { focus: ['t4'], act: R`$i^2 = -1$`, eq: ['-b*d*i^2', 'b*d'] },
          { focus: ['t4'], act: 'Bring the two real terms together', eq: ['a*c - a*d*i + b*c*i + b*d', 'a*c + b*d - a*d*i + b*c*i'] },
          { focus: ['R'], act: 'Bracket the real part', eq: ['a*c + b*d - a*d*i + b*c*i', '(a*c + b*d) - a*d*i + b*c*i'] },
          { focus: ['t2', 't3'], act: 'Put the plus term first', eq: ['(a*c + b*d) - a*d*i + b*c*i', '(a*c + b*d) + b*c*i - a*d*i'] },
        ],
        tex: R`\frac{«T:(ac + bd) + (bc - ad)\,i»}{«M:c^2 + d^2»}`, focus: ['T', 't2', 't3'], act: R`Take $i$ out of the last two`, say: 'Top: multiply out with $i^2 = -1$ and collect.', eq: ['(a + b*i)*(c - d*i)', '(a*c + b*d) + (b*c - a*d)*i'] },
      { tex: R`«re:\frac{ac + bd}{c^2 + d^2}» «im:+ \frac{bc - ad}{c^2 + d^2}\,i»`, from: { re: ['T', 'M'], im: ['T', 'M'] }, focus: ['T', 'M', 're', 'im'], pair: true, act: 'Share the real bottom between the two parts', say: 'Split over the real bottom: the answer in the form $x + iy$.', eq: ['(a + b*i)/(c + d*i)', '(a*c + b*d)/(c^2 + d^2) + (b*c - a*d)/(c^2 + d^2)*i'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['N'] }, { sym: 'w', keys: ['D'] }],
      presets: [{ z: '1+2i', w: '3-4i' }, { z: '2+i', w: '1-i' }, { z: '1', w: 'i' }],
      ok: (v) => (v.w.re || v.w.im ? true : 'w must not be 0.'),
      steps: (v, F) => {
        const X = F.X;
        const { z, w } = v;
        const wb = X.conj(w);
        const m = X.abs2(w);
        const t = X.mul(z, wb);
        const q = X.div(z, w);
        return [
          R`\frac{«N:${F.c(z)}»}{«D:${F.c(w)}»}`,
          R`\frac{«N:${F.c(z)}»}{«D:${F.c(w)}»}\cdot\frac{«K1:${F.c(wb)}»}{«K2:${F.c(wb)}»}`,
          R`\frac{«N:(${F.c(z)})»«K1:(${F.c(wb)})»}{«D:(${F.c(w)})»«K2:(${F.c(wb)})»}`,
          R`\frac{«N:(${F.c(z)})»«K1:(${F.c(wb)})»}{«M:${F.n(m)}»}`,
          R`\frac{«T:${F.c(t)}»}{«M:${F.n(m)}»}`,
          R`«re:${F.n(q.re)}» «im:${F.si(q.im)}»`,
        ];
      },
      S: (v, F) => {
        const { re: a, im: b } = v.z;
        const { re: c, im: d } = v.w;
        return {
          N: `(${F.c(v.z)})`, K1: `(${F.c(F.X.conj(v.w))})`, M: F.n(F.X.abs2(v.w)),
          m1: F.n(c * c), m2: tm(-c * d, 'i', false, F), m3: tm(c * d, 'i', false, F), m4: tm(-d * d, 'i^2', false, F),
          t1: F.n(a * c), t2: tm(-a * d, 'i', false, F), t3: tm(b * c, 'i', false, F), t4o: tm(-b * d, 'i^2', false, F), t4: F.s(b * d),
        };
      },
    },
    sym: {
      N: '(a + bi)', K1: '(c - di)', M: 'c^2 + d^2',
      m1: 'c^2', m2: R`- cd\,i`, m3: R`+ cd\,i`, m4: R`- d^2i^2`,
      t1: 'ac', t2: R`- ad\,i`, t3: R`+ bc\,i`, t4o: R`- bd\,i^2`, t4: '+ bd',
    },
    lines: (S) => ({
      3: [
        R`\frac{«N:${S.N}»«K1:${S.K1}»}{«m1:${S.m1}» «m2:${S.m2}» «m3:${S.m3}» «m4:${S.m4}»}`,
        R`\frac{«N:${S.N}»«K1:${S.K1}»}{«m1:${S.m1}» «m4:${S.m4}»}`,
      ],
      4: [
        R`\frac{«t1:${S.t1}» «t2:${S.t2}» «t3:${S.t3}» «t4:${S.t4o}»}{«M:${S.M}»}`,
        R`\frac{«t1:${S.t1}» «t2:${S.t2}» «t3:${S.t3}» «t4:${S.t4}»}{«M:${S.M}»}`,
        R`\frac{«t1:${S.t1}» «t4:${S.t4}» «t2:${S.t2}» «t3:${S.t3}»}{«M:${S.M}»}`,
        R`\frac{«R:\left(«t1:${S.t1}» «t4:${S.t4}»\right)» «t2:${S.t2}» «t3:${S.t3}»}{«M:${S.M}»}`,
        R`\frac{«R:\left(«t1:${S.t1}» «t4:${S.t4}»\right)» «t3:${S.t3}» «t2:${S.t2}»}{«M:${S.M}»}`,
      ],
    }),
  },
  {
    id: 'modulus-sq', title: 'z times its conjugate is |z|²', family: 'complex', node: 'modulus',
    blurb: 'Why $z\\bar z$ is real: the cross terms are opposites.',
    vars: { x: 'real', y: 'real' },
    steps: [
      { tex: R`z\,\bar z «=:=» «z:(x + iy)»«zb:(x - iy)»`, say: 'Write both in Cartesian form. The conjugate flips the sign of $y$.' },
      { tex: R`z\,\bar z «=:=» «xx:x^2» «c1:- ixy» «c2:+ ixy» «yy:- i^2y^2»`, from: { xx: ['z', 'zb'], c1: ['z', 'zb'], c2: ['z', 'zb'], yy: ['z', 'zb'] }, say: 'Multiply out: four products.', eq: ['(x + i*y)*(x - i*y)', 'x^2 - i*x*y + i*x*y - i^2*y^2'] },
      { tex: R`z\,\bar z «=:=» «xx:x^2» «yy:- i^2y^2»`, cancel: [['c1', 'c2']], say: 'The two cross terms are opposites. They fly together and cancel.' },
      { tex: R`z\,\bar z «=:=» «xx:x^2» «yy:+ y^2»`, say: '$i^2 = -1$ turns the minus into a plus.', eq: ['(x + i*y)*(x - i*y)', 'x^2 + y^2'] },
      { tex: R`z\,\bar z «=:=» «m:|z|^2»`, from: { m: ['xx', 'yy'] }, say: 'And $x^2 + y^2$ is the modulus squared. So $z\\bar z = |z|^2$: real and never negative.', eq: ['(x + i*y)*conj(x + i*y)', 'abs(x + i*y)^2'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['z', 'zb'] }],
      presets: [{ z: '3+4i' }, { z: '1-i' }, { z: '-2+i' }],
      steps: (v, F) => {
        const { re: x, im: y } = v.z;
        const X = F.X;
        const cross = F.c({ re: 0, im: Math.abs(x * y) });
        return [
          R`z\,\bar z «=:=» «z:(${F.c(v.z)})»«zb:(${F.c(X.conj(v.z))})»`,
          R`z\,\bar z «=:=» «xx:${F.n(x * x)}» «c1:${x * y >= 0 ? '-' : '+'} ${cross}» «c2:${x * y >= 0 ? '+' : '-'} ${cross}» «yy:- ${F.n(y * y)}\,i^2»`,
          R`z\,\bar z «=:=» «xx:${F.n(x * x)}» «yy:- ${F.n(y * y)}\,i^2»`,
          R`z\,\bar z «=:=» «xx:${F.n(x * x)}» «yy:+ ${F.n(y * y)}»`,
          R`z\,\bar z «=:=» «m:${F.n(x * x + y * y)} = ${F.rootb(x * x + y * y)}^{\,2}»`,
        ];
      },
    },
  },
  {
    id: 'quadratic', title: 'The quadratic formula, complex roots included', family: 'power', node: 'quadratic',
    blurb: 'Completing the square. In $\\mathbb{C}$ every number has square roots, so the formula always gives roots.',
    vars: { a: 'C', b: 'C', c: 'C' }, let: { z: '(-b + sqrt(b^2 - 4*a*c))/(2*a)' },
    steps: [
      { tex: R`«a:a»«z2:z^2» «bz:+ bz» «c:+ c» «=:=» «o:0»`, say: 'A quadratic with $a \\ne 0$. The coefficients may be complex.', eq: ['a*z^2 + b*z + c', '0'] },
      {
        beats: [{ focus: ['a', 'z2', 'bz', 'c'], every: true, act: R`Divide every term by $a$`, eq: ['z^2 + b/a*z + c/a', '0'] }],
        tex: R`«z2:z^2» «bz:+ \tfrac{b}{a}z» «=:=» «c:- \tfrac{c}{a}»`, focus: ['c', 'o', '='], pair: true, act: R`Move $\tfrac{c}{a}$ across: its sign flips`, say: 'Divide by $a$, then move the constant across: its sign flips.', eq: ['z^2 + b/a*z', '-c/a'] },
      { tex: R`«z2:z^2» «bz:+ \tfrac{b}{a}z» «k1:+ \tfrac{b^2}{4a^2}» «=:=» «k2:\tfrac{b^2}{4a^2}» «c:- \tfrac{c}{a}»`, say: 'Complete the square: add $\\left(\\tfrac{b}{2a}\\right)^2$ to **both** sides.', eq: ['z^2 + b/a*z + b^2/(4*a^2)', 'b^2/(4*a^2) - c/a'] },
      {
        beats: [{ from: { sq: ['z2', 'bz', 'k1'] }, focus: ['sq', 'z2', 'bz', 'k1'], act: 'Fold the left side into a square', eq: ['(z + b/(2*a))^2', 'b^2/(4*a^2) - c/a'] }],
        tex: R`«sq:\left(z + \tfrac{b}{2a}\right)^{2}» «=:=» «D:\frac{b^2 - 4ac}{4a^2}»`, from: { D: ['k2', 'c'] }, focus: ['D', 'k2', 'c'], act: 'Put the right side over one denominator', say: 'The left side folds into a perfect square. The right side goes over one denominator.', eq: ['(z + b/(2*a))^2', '(b^2 - 4*a*c)/(4*a^2)'] },
      { tex: R`«zz:z» «h:+ \tfrac{b}{2a}» «=:=» «D:\pm\frac{\sqrt{b^2 - 4ac}}{2a}»`, from: { zz: ['sq'], h: ['sq'] }, say: 'Take square roots: **both** of them. A negative or complex $b^2 - 4ac$ is no obstacle in $\\mathbb{C}$.' },
      { tex: R`«zz:z» «=:=» \frac{«h:-b» «D:\pm\sqrt{b^2 - 4ac}»}{2a}`, say: 'Move $\\tfrac{b}{2a}$ across (sign flips) and share the denominator.', eq: ['z', '(-b + sqrt(b^2 - 4*a*c))/(2*a)'] },
    ],
    sub: {
      vars: [{ sym: 'a' }, { sym: 'b', keys: ['bz'] }, { sym: 'c' }],
      presets: [{ a: '1', b: '2', c: '5' }, { a: '1', b: '-2', c: '2' }, { a: '1', b: '0', c: '-i' }, { a: '2', b: '-6', c: '4' }],
      ok: (v) => (v.a.re || v.a.im ? true : 'a must not be 0.'),
      steps: (v, F) => {
        const X = F.X;
        const { a, b, c } = v;
        const co = (k) => (X.eq(k, X.ONE) ? '' : F.p(k));
        // A term with its sign. A zero term is left out, so b = 0 does not print "+ 0z".
        const zero = (k) => F.c(k) === '0';
        const term = (k, tail) => {
          if (zero(k)) return '';
          const t = F.t(k);
          return tail && (t === '+ 1' || t === '- 1') ? `${t[0]} ${tail}` : `${t}${tail}`;
        };
        const piece = (key, tex) => (tex ? `«${key}:${tex}»` : '');
        const ba = X.div(b, a);
        const ca = X.div(c, a);
        const k = X.div(X.mul(b, b), X.scale(X.mul(a, a), 4));
        const disc = X.sub(X.mul(b, b), X.scale(X.mul(a, c), 4));
        const rhs = X.div(disc, X.scale(X.mul(a, a), 4));
        const s = X.sqrt(disc);
        const half = X.div(b, X.scale(a, 2));
        const r1 = X.div(X.add(X.neg(b), s), X.scale(a, 2));
        const r2 = X.div(X.sub(X.neg(b), s), X.scale(a, 2));
        return [
          R`«a:${co(a)}»«z2:z^2» ${piece('bz', term(b, 'z'))} ${piece('c', term(c, ''))} «=:=» «o:0»`,
          R`«z2:z^2» ${piece('bz', term(ba, 'z'))} «=:=» «c:${F.c(X.neg(ca))}»`,
          R`«z2:z^2» ${piece('bz', term(ba, 'z'))} ${piece('k1', term(k, ''))} «=:=» ${zero(k) ? R`«c:${F.c(X.neg(ca))}»` : R`«k2:${F.c(k)}» ${piece('c', term(X.neg(ca), ''))}`}`,
          R`«sq:${zero(half) ? 'z^{2}' : R`\left(z ${term(half, '')}\right)^{2}`}» «=:=» «D:${F.c(rhs)}»`,
          R`«zz:z» ${piece('h', term(half, ''))} «=:=» «D:\pm\,${F.p(X.sqrt(rhs))}»`,
          R`«zz:z» «=:=» ${zero(half) ? '' : R`«h:${F.c(X.neg(half))}»`} «D:\pm\,${F.p(X.sqrt(rhs))}» «r:\;=\; ${F.c(r1)} \ \text{ or } \ ${F.c(r2)}»`,
        ];
      },
      S: (v, F) => {
        const X = F.X;
        const { a, b, c } = v;
        const zero = (k) => F.c(k) === '0';
        const term = (k, tail) => {
          if (zero(k)) return '';
          const t = F.t(k);
          return tail && (t === '+ 1' || t === '- 1') ? `${t[0]} ${tail}` : `${t}${tail}`;
        };
        const piece = (key, tex) => (tex ? `«${key}:${tex}»` : '');
        const ba = X.div(b, a);
        const ca = X.div(c, a);
        const k = X.div(X.mul(b, b), X.scale(X.mul(a, a), 4));
        const half = X.div(b, X.scale(a, 2));
        return {
          l1: R`«z2:z^2» ${piece('bz', term(ba, 'z'))} ${piece('c', term(ca, ''))} «=:=» «o:0»`,
          l3: R`«sq:${zero(half) ? 'z^{2}' : R`\left(z ${term(half, '')}\right)^{2}`}» «=:=» ${zero(k) ? R`«c:${F.c(X.neg(ca))}»` : R`«k2:${F.c(k)}» ${piece('c', term(X.neg(ca), ''))}`}`,
        };
      },
    },
    sym: {
      l1: R`«z2:z^2» «bz:+ \tfrac{b}{a}z» «c:+ \tfrac{c}{a}» «=:=» «o:0»`,
      l3: R`«sq:\left(z + \tfrac{b}{2a}\right)^{2}» «=:=» «k2:\tfrac{b^2}{4a^2}» «c:- \tfrac{c}{a}»`,
    },
    lines: (S) => ({ 1: [S.l1], 3: [S.l3] }),
  },
  {
    id: 'partial-fractions', title: 'Partial fractions: split one fraction into two', family: 'multiplicative', node: 'partial-fractions',
    blurb: 'One fraction with two bad points becomes two fractions with one bad point each: one Cauchy formula per piece.',
    vars: { a: 'C', b: 'C', z: 'C' },
    steps: [
      { tex: R`\frac{«one:1»}{«fa:(z - a)»«fb:(z - b)»} «=:=» \frac{«A:A»}{«da:z - a»} + \frac{«B:B»}{«db:z - b»}`, say: 'Guess the shape: one simple fraction for each factor, with unknown tops $A$ and $B$.' },
      { tex: R`«one:1» «=:=» «A:A»«fb:(z - b)» + «B:B»«fa:(z - a)»`, cancel: [['da', 'db']], every: true, fresh: true, focus: ['one', 'fa', 'fb', 'A', 'B', 'da', 'db'], act: R`Multiply both sides by $(z - a)(z - b)$`, eq: ['1', '1/(a - b)*(z - b) - 1/(a - b)*(z - a)'], say: 'Multiply both sides by $(z - a)(z - b)$. Each factor crosses over and cancels its own denominator.' },
      { tex: R`«one:1» «=:=» «A:A»«fb:(a - b)» + «B:B»«fa:\cdot 0»`, every: true, focus: ['fa', 'fb'], act: R`Put $z = a$: the $B$ term vanishes`, eq: ['1/(a - b)*(a - b) + (-1/(a - b))*0', '1'], say: 'This holds for every $z$, so choose a clever one. Plug in $z = a$: the $B$ term vanishes.' },
      { tex: R`«A:A» «=:=» \frac{«one:1»}{«fb:a - b»}`, say: 'Divide: the factor crosses and drops underneath. $A$ is found.' },
      { tex: R`«A:A = \frac{1}{a - b}», \qquad «B:B = \frac{-1}{a - b}»`, say: 'Plug in $z = b$ the same way to get $B$. It is the opposite of $A$.' },
      { tex: R`\frac{1}{(z - a)(z - b)} «=:=» «A:\frac{1}{a - b}»\left(\frac{1}{z - a} «B:-» \frac{1}{z - b}\right)`, say: 'Put the tops back. One fraction has become two simple ones.', eq: ['1/((z - a)*(z - b))', '1/(a - b)*(1/(z - a) - 1/(z - b))'] },
    ],
    sub: {
      vars: [{ sym: 'a', keys: ['fa', 'da'] }, { sym: 'b', keys: ['fb', 'db'] }],
      presets: [{ a: '1', b: '-1' }, { a: 'i', b: '-i' }, { a: '2', b: '0' }],
      ok: (v) => (F0(v.a, v.b) ? 'a and b must be different.' : true),
      steps: (v, F) => {
        const X = F.X;
        const { a, b } = v;
        const m = (k) => (X.eq(k, X.ZERO) ? 'z' : `z ${F.m(k)}`);
        const mb = (k) => (X.eq(k, X.ZERO) ? 'z' : `(${m(k)})`);
        const d = X.sub(a, b);
        const A = X.inv(d);
        return [
          R`\frac{«one:1»}{«fa:${mb(a)}»\,«fb:${mb(b)}»} «=:=» \frac{«A:A»}{«da:${m(a)}»} + \frac{«B:B»}{«db:${m(b)}»}`,
          R`«one:1» «=:=» «A:A»\,«fb:${mb(b)}» + «B:B»\,«fa:${mb(a)}»`,
          R`«one:1» «=:=» «A:A»«fb:\cdot ${F.p(d)}» + «B:B»\cdot«fa:0»`,
          R`«A:A» «=:=» \frac{«one:1»}{«fb:${F.c(d)}»}`,
          R`«A:A = ${F.c(A)}», \qquad «B:B = ${F.c(X.neg(A))}»`,
          R`\frac{1}{${mb(a)}\,${mb(b)}} «=:=» «A:${F.p(A)}»\left(\frac{1}{${m(a)}} «B:-» \frac{1}{${m(b)}}\right)`,
        ];
      },
    },
  },
]);
function F0(a, b) { return Math.abs(a.re - b.re) < 1e-12 && Math.abs(a.im - b.im) < 1e-12; }
