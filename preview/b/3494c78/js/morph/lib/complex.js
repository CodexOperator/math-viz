// js/morph/lib/complex.js — morphs of the complex forms: polar form, powers and roots, exp and Log, conjugates, modulus.
// The shape of a morph is described at the top of ./base.js.
import { finish } from './tex-util.js';

const R = String.raw;

export const COMPLEX = finish([
  {
    id: 'polar-form', title: 'From x + iy to r e^{iθ}', family: 'complex', node: 'polar',
    blurb: 'One point, two addresses: the Cartesian pieces fold into a length and an angle.',
    vars: { r: 'pos', theta: 'angle' }, let: { x: 'r*cos(theta)', y: 'r*sin(theta)' },
    steps: [
      { tex: R`z «=:=» «x:x» + i\,«y:y»`, say: 'The Cartesian address: across $x$, up $y$.' },
      { tex: R`z «=:=» «x:r\cos\theta» + i\,«y:r\sin\theta»`, say: 'The same point at distance $r = |z|$ and angle $\\theta$: $x = r\\cos\\theta$ and $y = r\\sin\\theta$.', eq: ['x + i*y', 'r*cos(theta) + i*r*sin(theta)'] },
      { tex: R`z «=:=» «r:r»«B:\left(«x:\cos\theta» + i\,«y:\sin\theta»\right)»`, from: { r: ['x', 'y'] }, focus: ['r', 'B', 'x', 'y'], pair: true, act: R`Take the common $r$ out of both terms`, eq: ['r*cos(theta) + i*r*sin(theta)', 'r*(cos(theta) + i*sin(theta))'], say: 'Factor out the common $r$.' },
      { tex: R`z «=:=» «r:r»\,«e:e^{i\theta}»`, from: { e: ['x', 'y'] }, say: 'Euler’s formula packs the bracket into one exponential. This is the polar address.', eq: ['x + i*y', 'r*exp(i*theta)'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['x', 'y'] }],
      presets: [{ z: '1+i' }, { z: '-1+sqrt(3)i' }, { z: '-2' }, { z: '3-3i' }],
      ok: (v) => (v.z.re || v.z.im ? true : '0 has no angle.'),
      steps: (v, F) => {
        const { re: x, im: y } = v.z;
        const r = F.root(x * x + y * y);
        const t = F.angp(Math.atan2(y, x));
        return [
          R`z «=:=» «x:${F.n(x)}» «y:${F.si(y)}»`,
          R`z «=:=» «x:${r}\cos ${t}» + i\,«y:${r}\sin ${t}»`,
          R`z «=:=» «r:${r}»\left(«x:\cos ${t}» + i\,«y:\sin ${t}»\right)`,
          R`z «=:=» «r:${r}»\,«e:e^{\,i\,${t}}»`,
        ];
      },
    },
  },
  {
    id: 'de-moivre', title: 'De Moivre: a power in polar form', family: 'power', node: 'de-moivre',
    blurb: 'Raising to the $n$-th power raises the modulus to the $n$ and multiplies the angle by $n$.',
    vars: { r: 'pos', theta: 'angle', n: 'int' },
    steps: [
      { tex: R`z^{n} «=:=» \left(«r:r»\,e^{i«t:\theta»}\right)^{«n:n»}`, say: 'Write $z$ in polar form first. Powers are a polar job.' },
      { tex: R`z^{n} «=:=» «r:r»^{«n:n»}«P:\left(e^{i«t:\theta»}\right)^{«n2:n»}»`, from: { n2: 'n' }, say: 'A power of a product is the product of the powers: the exponent is copied onto each factor.', eq: ['(r*exp(i*theta))^n', 'r^n*exp(i*theta)^n'] },
      { tex: R`z^{n} «=:=» «r:r»^{«n:n»}\,«P:e^{i«n2:n»«t:\theta»}»`, focus: ['P', 'n2', 't'], act: 'A power of a power: multiply the exponents', say: 'A power of a power multiplies the exponents: $n$ drops in beside the angle.', eq: ['(r*exp(i*theta))^n', 'r^n*exp(i*n*theta)'] },
      { tex: R`z^{n} «=:=» «r:r»^{«n:n»}\left(\cos «n2:n»«t:\theta» + i\sin «n3:n»«t2:\theta»\right)`, from: { n3: 'n2', t2: 't' }, say: 'Euler again, to read off the Cartesian form: modulus $r^n$, angle $n\\theta$.', eq: ['(r*exp(i*theta))^n', 'r^n*(cos(n*theta) + i*sin(n*theta))'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['r', 't'] }, { sym: 'n', int: true, keys: ['n'] }],
      presets: [{ z: '1+i', n: '8' }, { z: 'sqrt(3)+i', n: '3' }, { z: 'i', n: '5' }, { z: '1-i', n: '4' }],
      ok: (v) => (!(v.z.re || v.z.im) ? 'Choose z other than 0.' : Math.abs(v.n.re) > 30 ? 'Keep n between -30 and 30.' : true),
      steps: (v, F) => {
        const X = F.X;
        const n = v.n.re;
        const r2 = X.abs2(v.z);
        const r = F.root(r2);
        const th = X.Arg(v.z);
        const t = F.angp(th);
        const rn = F.n(Math.pow(r2, n / 2));
        const nt = F.angp(n * th);
        const out = X.pow(v.z, n);
        return [
          R`z^{${n}} «=:=» \left(«r:${r}»\,e^{i\,«t:${t}»}\right)^{«n:${n}»}`,
          R`z^{${n}} «=:=» «r:${F.rootb(r2)}»^{«n:${n}»}\left(e^{i\,«t:${t}»}\right)^{«n2:${n}»}`,
          R`z^{${n}} «=:=» «r:${rn}»\,e^{i\,«t:${nt}»}`,
          R`z^{${n}} «=:=» «r:${rn}»\left(\cos «t:${nt}» + i\sin «t2:${nt}»\right) «out:= ${F.c(out)}»`,
        ];
      },
    },
  },
  {
    id: 'roots-unity', title: 'Roots of unity: solve zⁿ = 1', family: 'complex', node: 'roots-unity',
    blurb: 'Match modulus with modulus and angle with angle, remembering that an angle is only known up to $2k\\pi$.',
    vars: { n: 'int', k: 'int' },
    steps: [
      { tex: R`«L:«z:z»^{«n:n»}» «=:=» «one:1»`, say: 'Find every $z$ whose $n$-th power is 1.' },
      { tex: R`«L:\left(«r:r»e^{i«t:\theta»}\right)^{«n:n»}» «=:=» «one:1\cdot e^{i\,0}»`, from: { r: ['z'], t: ['z'] }, focus: ['L', 'z', 'r', 't', 'one'], pair: true, act: 'Polar form on both sides', eq: ['abs(exp(i*0))', '1'], say: 'Write both sides in polar form.' },
      {
        beats: [{ from: { n2: 'n' }, focus: ['L', 'r', 'n', 'n2', 't'], act: 'De Moivre on the left', eq: ['(2*exp(i*0.3))^n', '2^n*exp(i*n*0.3)'] }],
        tex: R`«L:«r:r»^{«n:n»}e^{i«n2:n»«t:\theta»}» «=:=» «one:1\cdot e^{i(0 + 2k\pi)}»`, focus: ['one'], act: R`On the right, the angle could be any $2k\pi$`, eq: ['exp(i*(0 + 2*k*pi))', '1'], say: 'De Moivre on the left. On the right, be honest: the angle $0$ could be any $2k\\pi$.' },
      { tex: R`«E:«r:r»^{«n:n»} = 1», \qquad «A:«n2:n»«t:\theta» «=:=» «k:2k\pi»»`, from: { k: ['one'] }, fresh: true, focus: ['E', 'A'], act: 'Match modulus with modulus, angle with angle', eq: ['abs(exp(i*2*k*pi))', '1'], say: 'Two polar forms are equal when the moduli match and the angles match.' },
      {
        beats: [{ focus: ['E', 'r', 'n'], act: R`A positive $r$ with $r^n = 1$ is 1`, eq: ['1^n', '1'] }],
        tex: R`«E:«r:r» = 1», \qquad «A:«t:\theta» «=:=» \frac{«k:2k\pi»}{«n2:n»}»`, focus: ['A', 'n2', 't', 'k'], act: R`Divide the angle by $n$`, eq: ['n*(2*k*pi/n)', '2*k*pi'], say: 'The modulus is a positive real, so $r = 1$. The factor $n$ crosses and drops under the angle.' },
      { tex: R`«z:z_k» «=:=» e^{\,i\,«k:2k\pi»/«n2:n»}, \qquad k = 0, 1, \dots, n - 1`, from: { z: ['r', 't'] }, fresh: true, focus: ['z', 'k', 'n2'], act: R`Put $r$ and $\theta$ back into $z$`, say: 'The $n$ roots of unity: $n$ points evenly spaced round the unit circle. After $k = n - 1$ they repeat.', eq: ['exp(i*2*k*pi/n)^n', '1'] },
    ],
    sub: {
      vars: [{ sym: 'n', int: true, keys: ['n', 'n2'] }],
      presets: [{ n: '3' }, { n: '4' }, { n: '6' }, { n: '5' }],
      ok: (v) => (v.n.re >= 2 && v.n.re <= 12 ? true : 'Choose n from 2 to 12.'),
      steps: (v, F) => {
        const X = F.X;
        const n = v.n.re;
        const roots = [];
        for (let k = 0; k < Math.min(n, 4); k++) roots.push(F.c(X.expi((2 * Math.PI * k) / n)));
        return [
          R`«z:z»^{«n:${n}»} «=:=» «one:1»`,
          R`\left(«r:r»e^{i«t:\theta»}\right)^{«n:${n}»} «=:=» «one:1\cdot e^{i\,0}»`,
          R`«r:r»^{«n:${n}»}e^{i\,«n2:${n}»«t:\theta»} «=:=» «one:1\cdot e^{i(0 + 2k\pi)}»`,
          R`«r:r»^{«n:${n}»} = 1, \qquad «n2:${n}»«t:\theta» «=:=» «k:2k\pi»`,
          R`«r:r» = 1, \qquad «t:\theta» «=:=» \frac{«k:2k\pi»}{«n2:${n}»}`,
          R`«z:z_k» «=:=» e^{\,i\,«k:2k\pi»/«n2:${n}»}: \quad ${roots.join(',\\ \\ ')}${n > 4 ? ',\\ \\dots' : ''}`,
        ];
      },
      S: (v) => ({ n: `${v.n.re}` }),
    },
    sym: { n: 'n' },
    lines: (S) => ({
      2: [R`«L:«r:r»^{«n:${S.n}»}e^{i«n2:${S.n}»«t:\theta»}» «=:=» «one:1\cdot e^{i\,0}»`],
      4: [R`«E:«r:r» = 1», \qquad «A:«n2:${S.n}»«t:\theta» «=:=» «k:2k\pi»»`],
    }),
  },
  {
    id: 'solve-exp', title: 'Solve e^z = w by matching modulus and angle', family: 'complex', node: 'exp-z',
    blurb: 'The left side is already in polar form once the exponent is peeled. Infinitely many answers come out, $2\\pi i$ apart.',
    vars: { w: 'C', k: 'int' },
    steps: [
      { tex: R`e^{«z:z»} «=:=» «w:w»`, say: 'Solve for $z$, with $w \\ne 0$.' },
      { tex: R`«P:e^{«x:x» + i«y:y»}» «=:=» «w:w»`, from: { x: ['z'], y: ['z'] }, say: 'Write $z = x + iy$.' },
      {
        beats: [{ from: { ex: ['x'], ey: ['y'] }, focus: ['P', 'x', 'y', 'ex', 'ey'], act: 'Peel the left side: the sum upstairs splits', eq: ['exp(ln(abs(w)) + i*Arg(w))', 'exp(ln(abs(w)))*exp(i*Arg(w))'] }],
        tex: R`«P:«ex:e^{x}»\,«ey:e^{iy}»» «=:=» «m:|w|»\,«a:e^{i\Arg w}»`, from: { m: ['w'], a: ['w'] }, focus: ['w', 'm', 'a'], act: R`Write $w$ in polar form too`, say: 'Peel the left side: $e^{x+iy} = e^x e^{iy}$. Write the right side in polar form too. Now both sides are a modulus times a turn.', eq: ['abs(w)*exp(i*Arg(w))', 'w'] },
      { tex: R`«ex:e^{x}» = «m:|w|», \qquad «ey:y» = «a:\Arg w + 2k\pi»`, say: 'Match modulus with modulus and angle with angle. The angle is only known up to $2k\\pi$.' },
      { tex: R`«ex:x» = «m:\ln|w|», \qquad «ey:y» = «a:\Arg w + 2k\pi»`, say: 'The real $\\ln$ undoes the real $e^x$: one answer for $x$.' },
      { tex: R`«z:z» «=:=» «m:\ln|w|» + i\left(«a:\Arg w + 2k\pi»\right)`, from: { z: ['ex', 'ey'] }, fresh: true, focus: ['z', 'm', 'a'], act: R`Glue $x + iy$ back together`, say: 'Glue $x + iy$ back together. These are all the values of $\\log w$: one for each integer $k$.', eq: ['exp(ln(abs(w)) + i*(Arg(w) + 2*k*pi))', 'w'] },
    ],
    sub: {
      vars: [{ sym: 'w', keys: ['w', 'm', 'a'] }],
      presets: [{ w: '-1' }, { w: '1+i' }, { w: '-2i' }, { w: '3' }],
      ok: (v) => (v.w.re || v.w.im ? true : 'e^z is never 0: choose another w.'),
      steps: (v, F) => {
        const X = F.X;
        const m2 = X.abs2(v.w);
        const m = F.root(m2);
        const th = X.Arg(v.w);
        const t = F.ang(th);
        const ang = th === 0 ? R`2k\pi` : R`${t} + 2k\pi`;
        const ln = F.n(Math.log(m2) / 2);
        const lnm = /^\d.*sqrt/.test(m) ? R`\ln\left(${m}\right)` : R`\ln ${m}`;
        return [
          R`e^{«z:z»} «=:=» «w:${F.c(v.w)}»`,
          R`e^{«x:x» + i«y:y»} «=:=» «w:${F.c(v.w)}»`,
          R`«ex:e^{x}»\,«ey:e^{iy}» «=:=» «m:${m}»\,«a:e^{\,i\,${F.angp(th)}}»`,
          R`«ex:e^{x}» = «m:${m}», \qquad «ey:y» = «a:${ang}»`,
          R`«ex:x» = «m:${lnm} = ${ln}», \qquad «ey:y» = «a:${ang}»`,
          R`«z:z» «=:=» «m:${ln}» + i\left(«a:${ang}»\right)`,
        ];
      },
      S: (v, F) => ({ w: F.c(v.w) }),
    },
    sym: { w: 'w' },
    lines: (S) => ({ 2: [R`«P:«ex:e^{x}»\,«ey:e^{iy}»» «=:=» «w:${S.w}»`] }),
  },
  {
    id: 'log-def', title: 'Log z = ln|z| + i Arg z', family: 'complex', node: 'log-z',
    blurb: 'The logarithm reads the polar address: the modulus goes through the real $\\ln$, the angle is kept.',
    vars: { r: 'pos', theta: 'angle' },
    steps: [
      { tex: R`\operatorname{Log} z «=:=» «S:\operatorname{Log}\left(«r:r»\,«e:e^{i\theta}»\right)»`, say: 'Write $z$ in polar form with the **principal** angle, $-\\pi < \\theta \\le \\pi$.' },
      { tex: R`\operatorname{Log} z «=:=» «S:\ln «r:r» + \operatorname{Log} «e:e^{i\theta}»»`, focus: ['S', 'r', 'e'], act: 'Log of a product: a sum of logs', say: 'A logarithm turns a product into a sum. (Safe here: $r > 0$ and $\\theta$ is the principal angle.)', eq: ['Log(r*exp(i*theta))', 'ln(r) + Log(exp(i*theta))'] },
      { tex: R`\operatorname{Log} z «=:=» \ln «r:r» + «e:i\theta»`, say: 'Log undoes exp when the angle is in $(-\\pi, \\pi]$: the exponent drops out.', eq: ['Log(exp(i*theta))', 'i*theta'] },
      { tex: R`\operatorname{Log} z «=:=» \ln «r:|z|» + «e:i\Arg z»`, say: 'Name the pieces: real part $\\ln|z|$, imaginary part $\\operatorname{Arg} z$.', eq: ['Log(r*exp(i*theta))', 'ln(abs(r*exp(i*theta))) + i*Arg(r*exp(i*theta))'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['r', 'e'] }],
      presets: [{ z: '-1+i' }, { z: '1+i' }, { z: '-2' }, { z: '-i' }],
      ok: (v) => (v.z.re || v.z.im ? true : 'Log 0 is not defined.'),
      steps: (v, F) => {
        const X = F.X;
        const r2 = X.abs2(v.z);
        const r = F.root(r2);
        const th = X.Arg(v.z);
        const t = F.angp(th);
        const it = th === 0 ? '0' : R`i\,${t}`;
        const lnr = /^\d.*sqrt/.test(r) ? R`\ln\left(«r:${r}»\right)` : R`\ln «r:${r}»`;
        return [
          R`\operatorname{Log}(${F.c(v.z)}) «=:=» \operatorname{Log}\left(«r:${r}»\,«e:e^{\,i\,${t}}»\right)`,
          R`\operatorname{Log}(${F.c(v.z)}) «=:=» ${lnr} + \operatorname{Log} «e:e^{\,i\,${t}}»`,
          R`\operatorname{Log}(${F.c(v.z)}) «=:=» ${lnr} + «e:${it}»`,
          R`\operatorname{Log}(${F.c(v.z)}) «=:=» «r:${F.n(Math.log(r2) / 2)}» «e:${F.s(th)}\,i»`,
        ];
      },
    },
  },
  {
    id: 'complex-power', title: 'z^c = e^{c Log z}', family: 'complex', node: 'z-to-c',
    blurb: 'A power with a complex exponent is defined through exp and Log.',
    vars: { z: 'C', c: 'C' },
    steps: [
      { tex: R`«z:z»^{«c:c»}`, say: 'What should a complex power mean? Repeated multiplication makes no sense for $c = i$.' },
      { tex: R`«P:\left(e^{«L:\operatorname{Log}»\,«z:z»}\right)^{«c:c»}»`, say: 'Rewrite the base: $z = e^{\\operatorname{Log} z}$. exp undoes Log, always.', eq: ['z', 'exp(Log(z))'] },
      { tex: R`«P:e^{«c:c»\,«L:\operatorname{Log}»\,«z:z»}»`, focus: ['P', 'c'], act: R`Define $z^c$: the power $c$ moves upstairs`, say: '**Define** $z^c$ to be $e^{c\\operatorname{Log} z}$: the principal value. It copies the real rule $(e^a)^b = e^{ab}$, but in $\\mathbb{C}$ that rule is not a theorem: $(e^{2\\pi i})^{1/2} = 1$ while $e^{\\pi i} = -1$.', eq: ['z^c', 'exp(c*Log(z))'] },
      { tex: R`e^{«c:c»«L:\left(\ln|z| + i\Arg z\right)»}`, focus: ['L', 'z'], act: R`Open the Log: $\ln|z| + i\operatorname{Arg} z$`, say: 'Open the Log. Everything is now made of things you can compute.', eq: ['z^c', 'exp(c*(ln(abs(z)) + i*Arg(z)))'] },
    ],
    sub: {
      vars: [{ sym: 'z' }, { sym: 'c' }],
      presets: [{ z: 'i', c: 'i' }, { z: '-1', c: '1/2' }, { z: '1+i', c: '2' }, { z: '2', c: 'i' }],
      ok: (v) => (v.z.re || v.z.im ? true : 'Choose z other than 0.'),
      steps: (v, F) => {
        const X = F.X;
        const L = X.log(v.z);
        const e = X.mul(v.c, L);
        const logTex = `${F.n(L.re)} ${L.im < 0 ? '-' : '+'} ${F.ang(Math.abs(L.im))}\\,i`;
        return [
          R`«z:${F.b(v.z)}»^{«c:${F.c(v.c)}»}`,
          R`\left(e^{«L:\operatorname{Log}»\,«z:${F.b(v.z)}»}\right)^{«c:${F.c(v.c)}»}`,
          R`e^{«c:${F.p(v.c)}»\,«L:\operatorname{Log}»\,«z:${F.b(v.z)}»}`,
          R`e^{«c:${F.p(v.c)}»\left(«L:${logTex}»\right)} «out:= e^{${F.c(e)}} = ${F.c(X.exp(e))}»`,
        ];
      },
    },
  },
  {
    id: 'exp-cartesian', title: 'Write e^{a+ib} as x + iy', family: 'complex', node: 'exp-z',
    blurb: 'Peel the exponent, then Euler. The real part of the exponent sets the size, the imaginary part sets the angle.',
    vars: { a: 'real', b: 'real' },
    steps: [
      { tex: R`e^{«a:a» «b:+ ib»}`, say: 'A sum in the exponent.' },
      { tex: R`e^{«a:a»}\,e^{«b:ib»}`, say: 'Peel it: exp turns a sum into a product. Now there is a size $e^a$ and a turn $e^{ib}$.', eq: ['exp(a + i*b)', 'exp(a)*exp(i*b)'] },
      { tex: R`e^{«a:a»}«B:\left(«c:\cos b» + i\,«s:\sin b»\right)»`, from: { c: ['b'], s: ['b'] }, say: 'Euler on the turn.', eq: ['exp(i*b)', 'cos(b) + i*sin(b)'] },
      { tex: R`«re:e^{a}\cos b» + i\,«im:e^{a}\sin b»`, from: { re: ['a', 'c'], im: ['a', 's'] }, focus: ['a', 'B', 'c', 's', 're', 'im'], pair: true, act: R`Multiply $e^a$ into both terms`, say: 'Multiply out: the Cartesian form.', eq: ['exp(a + i*b)', 'exp(a)*cos(b) + i*exp(a)*sin(b)'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['a', 'b'] }],
      presets: [{ z: 'ln(2)+i*pi/3' }, { z: '2+i*pi' }, { z: '-1+i*pi/2' }, { z: '1+i' }],
      steps: (v, F) => {
        const X = F.X;
        const a = v.z.re;
        const b = v.z.im;
        const t = F.angp(b);
        const ea = F.n(Math.exp(a));
        const w = X.exp(v.z);
        return [
          R`e^{«a:${F.n(a)}» «b:${b < 0 ? '-' : '+'} i\,${F.ang(Math.abs(b))}»}`,
          R`e^{«a:${F.n(a)}»}\,e^{«b:i\,${t}»}`,
          R`«a:${ea}»\left(«c:\cos ${t}» + i\,«s:\sin ${t}»\right)`,
          R`«re:${F.n(w.re)}» «im:${F.si(w.im)}»`,
        ];
      },
    },
  },
  {
    id: 'exp-period', title: 'e^z repeats every 2πi', family: 'periodic', node: 'exp-period',
    blurb: 'Adding $2\\pi i$ to the exponent is one full turn, which changes nothing.',
    vars: { z: 'C' },
    steps: [
      { tex: R`e^{«z:z» «p:+ 2\pi i»}`, say: 'Shift $z$ straight up by $2\\pi$.' },
      { tex: R`e^{«z:z»}\,e^{«p:2\pi i»}`, say: 'Peel the exponent.', eq: ['exp(z + 2*pi*i)', 'exp(z)*exp(2*pi*i)'] },
      { tex: R`e^{«z:z»}\left(«c:\cos 2\pi» + i\,«s:\sin 2\pi»\right)`, from: { c: ['p'], s: ['p'] }, say: 'Euler: $e^{2\\pi i}$ is the point at angle $2\\pi$ on the unit circle.' },
      { tex: R`e^{«z:z»}\cdot«one:1»`, from: { one: ['c', 's'] }, say: 'A full turn lands back on 1.', eq: ['cos(2*pi) + i*sin(2*pi)', '1'] },
      { tex: R`e^{«z:z»}`, say: 'So $e^{z + 2\\pi i} = e^z$. The exponential is periodic with period $2\\pi i$, and that is why $\\log$ has many values.', eq: ['exp(z + 2*pi*i)', 'exp(z)'] },
    ],
  },
  {
    id: 'conj-product', title: 'The conjugate of a product', family: 'complex', node: 'conjugate',
    blurb: 'The bar passes through a product: multiply first or reflect first, the result is the same.',
    vars: { a: 'real', b: 'real', c: 'real', d: 'real' },
    steps: [
      { tex: R`\overline{«z:z»\,«w:w»}`, say: 'Reflect a product in the real axis.' },
      { tex: R`\overline{«z:(a + bi)»«w:(c + di)»}`, say: 'Write both factors in Cartesian form.' },
      { tex: R`«O:\overline{«re:(ac - bd)» + «im:(ad + bc)»\,i}»`, from: { re: ['z', 'w'], im: ['z', 'w'] }, say: 'Multiply out with $i^2 = -1$.', eq: ['(a + b*i)*(c + d*i)', '(a*c - b*d) + (a*d + b*c)*i'] },
      { tex: R`«re:(ac - bd)» «sg:-» «im:(ad + bc)»\,i`, focus: ['O', 'sg'], act: 'The bar flips the sign of the imaginary part', say: 'The bar flips the sign of the imaginary part.', eq: ['conj((a + b*i)*(c + d*i))', '(a*c - b*d) - (a*d + b*c)*i'] },
      { tex: R`«z:(a - bi)»«w:(c - di)»`, from: { z: ['re', 'im', 'sg'], w: ['re', 'im'] }, say: 'And that is exactly what this product multiplies out to.', eq: ['(a - b*i)*(c - d*i)', '(a*c - b*d) - (a*d + b*c)*i'] },
      { tex: R`«z:\bar z»\,«w:\bar w»`, say: 'So $\\overline{zw} = \\bar z\\,\\bar w$.', eq: ['conj((a + b*i)*(c + d*i))', 'conj(a + b*i)*conj(c + d*i)'] },
    ],
    sub: {
      vars: [{ sym: 'z' }, { sym: 'w' }],
      presets: [{ z: '1+2i', w: '3-i' }, { z: 'i', w: '1+i' }, { z: '2-i', w: '2+i' }],
      steps: (v, F) => {
        const X = F.X;
        const p = X.mul(v.z, v.w);
        return [
          R`\overline{«z:(${F.c(v.z)})»\,«w:(${F.c(v.w)})»}`,
          R`\overline{«z:(${F.c(v.z)})»«w:(${F.c(v.w)})»}`,
          R`\overline{«re:${F.n(p.re)}» ${p.im < 0 ? '-' : '+'} «im:${F.ci(Math.abs(p.im))}»}`,
          R`«re:${F.n(p.re)}» «sg:${p.im < 0 ? '+' : '-'}» «im:${F.ci(Math.abs(p.im))}»`,
          R`«z:(${F.c(X.conj(v.z))})»«w:(${F.c(X.conj(v.w))})»`,
          R`«z:\overline{(${F.c(v.z)})}»\,«w:\overline{(${F.c(v.w)})}» «out:= ${F.c(X.conj(p))}»`,
        ];
      },
    },
  },
  {
    id: 'modulus-product', title: '|zw| = |z||w|', family: 'multiplicative', node: 'mod-product',
    blurb: 'The modulus of a product is the product of the moduli. The proof is one reordering.',
    vars: { z: 'C', w: 'C' },
    steps: [
      { tex: R`|zw|^2 «=:=» «zw:(zw)»\,«bar:\overline{(zw)}»`, say: 'A modulus squared is the number times its conjugate.', eq: ['abs(z*w)^2', 'z*w*conj(z*w)'] },
      { tex: R`|zw|^2 «=:=» «z:z»\,«w:w»\,«zb:\bar z»\,«wb:\bar w»`, from: { z: ['zw'], w: ['zw'], zb: ['bar'], wb: ['bar'] }, say: 'The conjugate of a product is the product of the conjugates.', eq: ['z*w*conj(z*w)', 'z*w*conj(z)*conj(w)'] },
      { tex: R`|zw|^2 «=:=» «z:z»\,«zb:\bar z»\,«w:w»\,«wb:\bar w»`, say: 'Multiplication commutes: let $w$ and $\\bar z$ swap places.' },
      { tex: R`«Q:|zw|^2» «=:=» «zz:|z|^2»\,«ww:|w|^2»`, from: { zz: ['z', 'zb'], ww: ['w', 'wb'] }, say: 'Each number meets its own conjugate.', eq: ['abs(z*w)^2', 'abs(z)^2*abs(w)^2'] },
      { tex: R`«Q:|zw|» «=:=» «zz:|z|»\,«ww:|w|»`, every: true, focus: ['Q', 'zz', 'ww'], act: 'Take the square root of every factor', say: 'Both sides are non-negative reals, so take square roots.', eq: ['abs(z*w)', 'abs(z)*abs(w)'] },
    ],
    sub: {
      vars: [{ sym: 'z' }, { sym: 'w' }],
      presets: [{ z: '3+4i', w: '1-i' }, { z: '2i', w: '1+i' }, { z: '1+2i', w: '2-i' }],
      steps: (v, F) => {
        const X = F.X;
        const { z, w } = v;
        const p = X.mul(z, w);
        return [
          R`|zw|^2 «=:=» «zw:(${F.c(p)})»\,«bar:\overline{(${F.c(p)})}»`,
          R`|zw|^2 «=:=» «z:(${F.c(z)})»\,«w:(${F.c(w)})»\,«zb:(${F.c(X.conj(z))})»\,«wb:(${F.c(X.conj(w))})»`,
          R`|zw|^2 «=:=» «z:(${F.c(z)})»\,«zb:(${F.c(X.conj(z))})»\,«w:(${F.c(w)})»\,«wb:(${F.c(X.conj(w))})»`,
          R`|zw|^2 «=:=» «zz:${F.n(X.abs2(z))}»\cdot«ww:${F.n(X.abs2(w))}»`,
          R`|zw| «=:=» «zz:${F.root(X.abs2(z))}»\cdot«ww:${F.root(X.abs2(w))}» «out:= ${F.n(X.abs(p))}»`,
        ];
      },
    },
  },
  {
    id: 'times-i', title: 'Multiplying by i is a quarter turn', family: 'periodic', node: 'times-i',
    blurb: 'The rotation thread at its smallest: $\\times i$ swaps the coordinates and flips one sign.',
    vars: { x: 'real', y: 'real', r: 'pos', theta: 'angle' },
    steps: [
      { tex: R`«i:i»«B:\left(«x:x» + «iy:i\,y»\right)»`, say: 'Multiply $z = x + iy$ by $i$.' },
      { tex: R`«ix:i\,x» + «iy:i^2\,y»`, from: { ix: ['i', 'x'] }, focus: ['i', 'B', 'x', 'ix', 'iy'], pair: true, act: R`Multiply $i$ into both terms`, say: 'Distribute: the $i$ reaches both terms.', eq: ['i*(x + i*y)', 'i*x + i^2*y'] },
      { tex: R`«ix:i\,x» «iy:- y»`, say: '$i^2 = -1$: the second term becomes real and negative.' },
      { tex: R`«iy:-y» + «ix:i\,x»`, say: 'Put the real part first. The point $(x, y)$ has become $(-y, x)$: a quarter turn counterclockwise.', eq: ['i*(x + i*y)', '-y + i*x'] },
      { tex: R`i\cdot re^{i\theta} = e^{i\pi/2}\,re^{i\theta} = re^{i\left(\theta + \frac{\pi}{2}\right)}`, say: 'The polar address says it in one line: same length, angle plus $\\tfrac{\\pi}{2}$.', eq: ['i*r*exp(i*theta)', 'exp(i*pi/2)*r*exp(i*theta)', 'r*exp(i*(theta + pi/2))'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['x', 'iy'] }],
      presets: [{ z: '3+2i' }, { z: '1-i' }, { z: '-2+i' }],
      steps: (v, F) => {
        const { re: x, im: y } = v.z;
        return [
          R`«i:i»\left(«x:${F.n(x)}» «iy:${F.si(y)}»\right)`,
          R`«ix:${F.ci(x)}» «iy:${F.s(y)}\,i^2»`,
          R`«ix:${F.ci(x)}» «iy:${F.s(-y)}»`,
          R`«iy:${F.n(-y)}» «ix:${F.si(x)}»`,
          null,
        ];
      },
    },
  },
  {
    id: 'triangle-reverse', title: 'The reverse triangle inequality', family: 'additive', node: 'triangle',
    blurb: 'A lower bound for $|a + b|$, from the triangle inequality and one crossing.',
    vars: { a: 'C', b: 'C' },
    steps: [
      { tex: R`«A:|a|» = |(a + b) - b|`, say: 'Add $b$ and take it away again: nothing has changed.' },
      { tex: R`«A:|a|» «=:\le» «S:|a + b|» «B:+ |{-b}|»`, say: 'The triangle inequality splits the bars over the two pieces.', le: ['abs(a)', 'abs(a + b) + abs(-b)'] },
      { tex: R`«A:|a|» «=:\le» «S:|a + b|» «B:+ |b|»`, say: '$|{-b}| = |b|$.' },
      { tex: R`«A:|a|» «B:- |b|» «=:\le» «S:|a + b|»`, say: 'Move $|b|$ across. The term flips its sign and the inequality keeps its direction.', le: ['abs(a) - abs(b)', 'abs(a + b)'] },
      { tex: R`«S:|a + b|» «=:\ge» «A:|a|» «B:- |b|»`, say: 'Read it from the other side. This is the bound to use on the **bottom** of a fraction.', le: ['abs(a) - abs(b)', 'abs(a + b)'] },
    ],
    sub: {
      vars: [{ sym: 'a' }, { sym: 'b' }],
      presets: [{ a: '3+4i', b: '1' }, { a: '4', b: '-1+i' }, { a: '2i', b: '2' }],
      steps: (v, F) => {
        const X = F.X;
        const A = F.n(X.abs(v.a));
        const B = F.n(X.abs(v.b));
        const S = F.n(X.abs(X.add(v.a, v.b)));
        return [
          R`«A:|${F.c(v.a)}|» = |${F.g(X.add(v.a, v.b))} - ${F.p(v.b)}|`,
          R`«A:${A}» «=:\le» «S:${S}» «B:+ ${B}»`,
          R`«A:${A}» «=:\le» «S:${S}» «B:+ ${B}»`,
          R`«A:${A}» «B:- ${B}» «=:\le» «S:${S}»`,
          R`«S:${S}» «=:\ge» «A:${A}» «B:- ${B}» «out:= ${F.n(X.abs(v.a) - X.abs(v.b))}»`,
        ];
      },
    },
  },
  {
    id: 'exp-as-power', title: 'a^x = e^{x ln a}', family: 'explog', node: 'a-to-x',
    blurb: 'Every exponential is $e$ to something: the base hides inside a logarithm.',
    vars: { a: 'pos', x: 'real' },
    steps: [
      { tex: R`«a:a»^{«x:x»}`, say: 'A power with any positive base.' },
      { tex: R`\left(e^{\ln «a:a»}\right)^{«x:x»}`, say: 'exp and $\\ln$ are inverses, so $a = e^{\\ln a}$.', eq: ['a', 'exp(ln(a))'] },
      { tex: R`e^{«x:x»\,\ln «a:a»}`, say: 'A power of a power multiplies the exponents: $x$ drops in beside $\\ln a$.', eq: ['a^x', 'exp(x*ln(a))'] },
    ],
    sub: {
      vars: [{ sym: 'a', real: true }, { sym: 'x', real: true }],
      presets: [{ a: '2', x: '10' }, { a: '10', x: '1/2' }, { a: '3', x: '-1' }],
      ok: (v) => (v.a.re > 0 ? true : 'a must be positive.'),
      steps: (v, F) => {
        const a = v.a.re;
        const x = v.x.re;
        return [
          R`«a:${F.n(a)}»^{«x:${F.n(x)}»}`,
          R`\left(e^{\ln «a:${F.n(a)}»}\right)^{«x:${F.n(x)}»}`,
          R`e^{«x:${F.p(x)}»\,\ln «a:${F.n(a)}»} «out:= e^{${F.n(x * Math.log(a))}} = ${F.n(Math.pow(a, x))}»`,
        ];
      },
    },
  },
  {
    id: 'log-product', title: 'ln(ab) = ln a + ln b', family: 'explog', node: 'ln-x',
    blurb: 'The log rule is the exponent rule read backwards: the inverse thread.',
    vars: { a: 'pos', b: 'pos' },
    steps: [
      { tex: R`\ln\left(«a:a»\,«b:b»\right)`, say: 'The logarithm of a product of positive numbers.' },
      { tex: R`\ln\left(e^{\ln «a:a»}\,e^{\ln «b:b»}\right)`, say: 'Write each factor as $e$ to its own logarithm.' },
      { tex: R`«W:\ln\left(e^{\ln «a:a» + \ln «b:b»}\right)»`, say: 'exp turns a sum into a product. Read backwards: the product folds into one exponential with a sum upstairs.', eq: ['exp(ln(a))*exp(ln(b))', 'exp(ln(a) + ln(b))'] },
      { tex: R`«W:\ln «a:a» + \ln «b:b»»`, focus: ['W'], act: R`$\ln$ undoes $e$: the exponent drops out`, say: '$\\ln$ undoes $e^{\\ldots}$ and the exponent drops out. A product has become a sum.', eq: ['ln(a*b)', 'ln(a) + ln(b)'] },
    ],
  },
]);
