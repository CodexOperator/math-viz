// js/morph/lib/elementary.js — morphs of the worked-problem moves with elementary functions and with x + iy:
// computing Log z by the tan method, exp against Log, moduli and images under e^z and Log, the induction steps,
// u + iv form, the Cauchy-Riemann check with four partials, difference quotients, limits along paths, n-th roots,
// and multiplying or squaring in Cartesian form.
// The shape of a morph is described at the top of ./base.js. The display rules are in docs/research/step-algebra.md.
import { isZero, tm, realOnly, surd, csurd, finish } from './tex-util.js';

const R = String.raw;
const LOGZ = R`\operatorname{Log}`;

export const ELEMENTARY = finish([
  // ------------------------------------------------------------------------------------------ Log and exp
  {
    id: 'log-compute', title: 'Compute Log z: modulus, reference angle, quadrant', family: 'complex', node: 'log-z',
    blurb: 'The tan method. The modulus goes through the real $\\ln$; the angle comes from a reference angle and the quadrant.',
    vars: { p: 'pos', q: 'pos' }, let: { x: '-p', y: 'q' },
    steps: [
      { tex: R`${LOGZ}(«x:x» + i\,«y:y»)`, say: R`$\operatorname{Log} z = \ln|z| + i\operatorname{Arg} z$ needs two things: the modulus and the principal angle.` },
      { tex: R`«m:|z|» «=:=» \sqrt{«x:x»^2 + «y:y»^2}`, say: R`**Modulus.** The distance from $0$.`, eq: ['abs(x + i*y)', 'sqrt(x^2 + y^2)'] },
      { tex: R`\tan\theta_{\text{ref}} «=:=» \frac{|«y:y»|}{|«x:x»|}`, say: R`**Reference angle.** The acute angle between $z$ and the real axis. Drop the signs here; the quadrant puts them back.`, eq: ['tan(Arg(abs(x) + i*abs(y)))', 'abs(y)/abs(x)'] },
      { tex: R`«a:\operatorname{Arg} z» «=:=» \begin{cases} \theta_{\text{ref}} & \text{quadrant I} \\ \pi - \theta_{\text{ref}} & \text{quadrant II} \\ -\pi + \theta_{\text{ref}} & \text{quadrant III} \\ -\theta_{\text{ref}} & \text{quadrant IV} \end{cases}`, fresh: true, focus: ['a'], act: 'Put the angle in its quadrant', say: R`**Quadrant correction.** The signs of $x$ and $y$ name the quadrant. The answer must lie in $(-\pi, \pi]$.`, eq: [['Arg(-p + i*q)', 'pi - Arg(p + i*q)'], ['Arg(-p - i*q)', '-pi + Arg(p + i*q)'], ['Arg(p - i*q)', '-Arg(p + i*q)']] },
      { tex: R`${LOGZ}\,z «=:=» «m:\ln|z|» + i\,«a:\operatorname{Arg} z»`, fresh: true, focus: ['m', 'a'], act: 'Put the modulus and the angle into Log', say: R`**Write Log.** The real $\ln$ of the modulus, plus $i$ times the principal angle. One value.`, eq: ['Log(x + i*y)', 'ln(abs(x + i*y)) + i*Arg(x + i*y)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'Log(z)', answer: (v, F) => F.X.log(v.z),
      vars: [{ sym: 'z', keys: ['x', 'y'] }],
      presets: [{ z: '-sqrt(3)+i' }, { z: 'sqrt(3)-i' }, { z: '-1+sqrt(3)i' }, { z: '-sqrt(2)+sqrt(2)i' }, { z: '-3' }],
      ok: (v) => (isZero(v.z) ? 'Log 0 is not defined.' : true),
      steps: (v, F) => {
        const { re: x, im: y } = v.z;
        const Z = csurd(v.z, F);
        const m2 = x * x + y * y;
        const mod = F.root(m2);
        const whole = Math.abs(Math.sqrt(m2) - Math.round(Math.sqrt(m2))) < 1e-9;
        const arg = Math.atan2(y, x);
        const onAxis = Math.abs(x) < 5e-10 || Math.abs(y) < 5e-10;
        const ref = onAxis ? 0 : Math.atan(Math.abs(y) / Math.abs(x));
        const quad = x > 0 && y > 0 ? 'I' : x < 0 && y > 0 ? 'II' : x < 0 && y < 0 ? 'III' : 'IV';
        const signs = `x ${x > 0 ? '>' : '<'} 0,\\ y ${y > 0 ? '>' : '<'} 0`;
        const how = { I: F.ang(ref), II: `\\pi - ${F.ang(ref)}`, III: `-\\pi + ${F.ang(ref)}`, IV: `-${F.ang(ref)}` }[quad];
        const axis = Math.abs(y) < 5e-10 ? (x > 0 ? 'the positive real axis' : 'the negative real axis') : (y > 0 ? 'the positive imaginary axis' : 'the negative imaginary axis');
        const lnm = /sqrt/.test(mod) ? `\\ln\\left(${mod}\\right)` : `\\ln ${mod}`;
        const imPart = Math.abs(arg) < 5e-10 ? '' : ` ${arg < 0 ? '-' : '+'} ${F.ang(Math.abs(arg))}\\,i`;
        return [
          R`${LOGZ}(«x:${Z}»)`,
          R`«m:|z|» «=:=» \sqrt{«x:(${surd(x, F)})»^2 + «y:(${surd(y, F)})»^2} = ${whole ? `\\sqrt{${F.n(m2)}} = ` : ''}${mod}`,
          onAxis
            ? R`z \text{ lies on ${axis}: no triangle is needed}`
            : R`\tan\theta_{\text{ref}} «=:=» \frac{«y:${surd(Math.abs(y), F)}»}{«x:${surd(Math.abs(x), F)}»} \quad\Longrightarrow\quad \theta_{\text{ref}} = ${F.ang(ref)}`,
          onAxis
            ? R`«a:\operatorname{Arg} z» «=:=» ${F.ang(arg)}`
            : R`${signs}:\ \text{quadrant ${quad}} \quad\Longrightarrow\quad «a:\operatorname{Arg} z» «=:=» ${how}${quad === 'II' || quad === 'III' ? ` = ${F.ang(arg)}` : ''}`,
          R`${LOGZ}\,z «=:=» «m:${lnm}»${imPart ? R` «a:${imPart.trim()}»` : ''} \approx ${F.c(F.X.log(v.z))}`,
        ];
      },
    },
  },
  {
    id: 'exp-log-cancel', title: 'exp of a Log plus an angle', family: 'complex', node: 'log-z',
    blurb: 'Peel the exponent, let exp undo Log, then Euler and one multiplication.',
    vars: { w: 'C', theta: 'angle' },
    steps: [
      { tex: R`\exp\!\left(«L:${LOGZ}\,w» + «t:i\theta»\right)`, say: R`A sum in the exponent.` },
      { tex: R`«L:\exp(${LOGZ}\,w)»\cdot«t:e^{i\theta}»`, say: R`**Split the exponent:** $\exp(a + b) = \exp(a)\exp(b)$.`, eq: ['exp(Log(w) + i*theta)', 'exp(Log(w))*exp(i*theta)'] },
      { tex: R`«L:w»\cdot«t:e^{i\theta}»`, say: R`**exp undoes Log:** $e^{\operatorname{Log} w} = w$ for every $w \ne 0$.`, eq: ['exp(Log(w))', 'w'] },
      { tex: R`«L:w»«B:\left(«c:\cos\theta» + i\,«s:\sin\theta»\right)»`, from: { c: ['t'], s: ['t'] }, say: R`**Euler** on the turn.`, eq: ['exp(i*theta)', 'cos(theta) + i*sin(theta)'] },
      { tex: R`«c:w\cos\theta» + «s:i\,w\sin\theta»`, focus: ['L', 'B', 'c', 's'], pair: true, act: R`Multiply $w$ into the bracket`, say: R`**Multiply** $w$ into the bracket, then use $i^2 = -1$ and collect to read $x + iy$.`, eq: ['exp(Log(w) + i*theta)', 'w*cos(theta) + i*w*sin(theta)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'exp(Log(w) + i*theta)', answer: (v, F) => F.X.mul(v.w, { re: Math.cos(v.theta.re), im: Math.sin(v.theta.re) }),
      vars: [{ sym: 'w', keys: ['L'] }, { sym: 'theta', tex: R`\theta`, real: true, keys: ['t'] }],
      presets: [{ w: '2i', theta: 'pi/4' }, { w: '1+i', theta: 'pi/2' }, { w: '-2', theta: 'pi/3' }],
      ok: (v) => (isZero(v.w) ? 'Log 0 is not defined.' : !realOnly(v.theta) ? 'θ must be real.' : true),
      steps: (v, F) => {
        const X = F.X;
        const w = v.w;
        const th = v.theta.re;
        const T = F.angp(th);
        const cs = { re: Math.cos(th), im: Math.sin(th) };
        const out = X.mul(w, cs);
        const W = F.c(w);
        return [
          R`\exp\!\left(«L:${LOGZ}(${W})» + «t:i\,${T}»\right)`,
          R`«L:\exp(${LOGZ}(${W}))»\cdot«t:e^{\,i\,${T}}»`,
          R`«L:${F.p(w)}»\cdot«t:e^{\,i\,${T}}»`,
          R`«L:${F.p(w)}»\left(«c:\cos ${T}» + i\,«s:\sin ${T}»\right) = ${F.p(w)}\left(${csurd({ re: cs.re * 2, im: 0 }, F) === F.n(cs.re * 2) ? F.c(cs) : R`\tfrac12(${csurd({ re: cs.re * 2, im: cs.im * 2 }, F)})`}\right)`,
          R`«c:${F.p(w)}\cos ${T}» + «s:i\cdot ${F.p(w)}\sin ${T}» = ${csurd(out, F)}`,
        ];
      },
    },
  },
  {
    id: 'exp-modulus', title: 'The modulus of an exponential, and an iff', family: 'complex', node: 'exp-z',
    blurb: 'Peel the exponent: the real part gives the size, the imaginary part only turns. Then compare exponents.',
    vars: { x: 'real', y: 'real', p: 'pos' },
    steps: [
      { tex: R`|e^{-z}|, \qquad z = «x:x» + i\,«y:y»`, say: R`Write $z$ in parts, so that $-z = -x - iy$.` },
      { tex: R`|e^{-z}| «rel:=» \left|«a:e^{-x}»\,«b:e^{-iy}»\right|`, from: { a: 'x', b: 'y' }, say: R`**Peel the exponent:** a sum upstairs is a product downstairs.`, eq: ['abs(exp(-(x + i*y)))', 'abs(exp(-x)*exp(-i*y))'] },
      { tex: R`|e^{-z}| «rel:=» «a:|e^{-x}|»\cdot«b:|e^{-iy}|»`, say: R`The modulus of a product is the product of the moduli.`, eq: ['abs(exp(-x)*exp(-i*y))', 'abs(exp(-x))*abs(exp(-i*y))'] },
      { tex: R`|e^{-z}| «rel:=» «a:e^{-x}»\cdot«b:1»`, say: R`$e^{-x}$ is a positive real number. And $e^{-iy}$ is on the unit circle because $y$ is real.`, eq: [['abs(exp(-i*y))', '1'], ['abs(exp(-(x + i*y)))', 'exp(-x)']] },
      { tex: R`|e^{-z}| < 1 \iff «a:e^{-x}» < e^{0} \iff -x < 0 \iff x > 0`, fresh: true, focus: ['a'], act: 'Compare with 1 through the exponents', say: R`$e^{t}$ is strictly increasing, so two exponentials compare the same way as their exponents. Each step can be read in both directions: that is the "if and only if".`, le: [['exp(-p)', '1'], ['1', 'exp(p)']] },
    ],
  },
  {
    id: 'exp-image-rect', title: 'The image of a rectangle under e^z', family: 'complex', node: 'exp-z',
    blurb: 'In $w = e^x e^{iy}$ the $x$-range becomes a range of moduli and the $y$-range becomes a range of angles.',
    vars: { x: 'real', y: 'angle', a: 'real', h: 'pos', s: 'angle' }, let: { b: 'a + h', u: 'a + h*sin(s)^2' },
    steps: [
      { tex: R`w «=:=» e^{«x:x» + i\,«y:y»}, \qquad a \le x \le b, \quad c \le y \le d`, say: R`A rectangle in the $z$-plane, sides parallel to the axes.` },
      { tex: R`w «=:=» «x:e^{x}»\,«y:e^{iy}»`, say: R`**Peel the exponent.** This is already a polar form.`, eq: ['exp(x + i*y)', 'exp(x)*exp(i*y)'] },
      { tex: R`«x:|w| = e^{x}», \qquad «y:\arg w = y»`, fresh: true, focus: ['x', 'y'], act: 'Read off the modulus and an angle', say: R`Read it off: the modulus is $e^x$, an angle is $y$.`, eq: [['abs(exp(x + i*y))', 'exp(x)'], ['exp(i*Arg(exp(x + i*y)))', 'exp(i*y)']] },
      { tex: R`a \le x \le b \quad\Longrightarrow\quad «x:e^{a} \le |w| \le e^{b}»`, say: R`**The $x$-range.** $e^t$ is strictly increasing, so it keeps the order of the two ends.`, le: [['exp(a)', 'exp(u)'], ['exp(u)', 'exp(b)']] },
      { tex: R`c \le y \le d \quad\Longrightarrow\quad «y:c \le \arg w \le d»`, say: R`**The $y$-range.** The angle of $w$ is $y$ itself.` },
      { tex: R`\left\{\,w : «x:e^{a} \le |w| \le e^{b}»,\ \ «y:c \le \arg w \le d»\,\right\}`, fresh: true, focus: ['x', 'y'], act: 'Put both ranges into one set', le: [['exp(a)', 'abs(exp(u + i*y))'], ['abs(exp(u + i*y))', 'exp(b)']], say: R`The image: the part of a ring between two rays. Vertical sides go to arcs, horizontal sides go to pieces of rays.` },
    ],
    sub: {
      vars: [{ sym: 'a', real: true }, { sym: 'b', real: true }, { sym: 'c', real: true }, { sym: 'd', real: true }],
      presets: [{ a: '0', b: 'ln(2)', c: '0', d: 'pi/2' }, { a: '-1', b: '1', c: '0', d: 'pi' }, { a: '0', b: '1', c: '-pi/4', d: 'pi/4' }],
      ok: (v) => (![v.a, v.b, v.c, v.d].every(realOnly) ? 'All four ends must be real.' : !(v.a.re < v.b.re && v.c.re < v.d.re) ? 'Need a < b and c < d.' : v.d.re - v.c.re > 2 * Math.PI + 1e-9 ? 'Keep d − c at most 2π.' : true),
      steps: (v, F) => {
        const [a, b, c, d] = [v.a.re, v.b.re, v.c.re, v.d.re];
        const xr = R`${F.n(a)} \le x \le ${F.n(b)}`;
        const yr = R`${F.ang(c)} \le y \le ${F.ang(d)}`;
        const mr = R`${F.n(Math.exp(a))} \le |w| \le ${F.n(Math.exp(b))}`;
        const ar = R`${F.ang(c)} \le \arg w \le ${F.ang(d)}`;
        return [
          R`w «=:=» e^{«x:x» + i\,«y:y»}, \qquad ${xr}, \quad ${yr}`,
          R`w «=:=» «x:e^{x}»\,«y:e^{iy}»`,
          R`«x:|w| = e^{x}», \qquad «y:\arg w = y»`,
          R`${xr} \quad\Longrightarrow\quad «x:e^{${F.n(a)}} \le |w| \le e^{${F.n(b)}}», \ \text{ that is } \ ${mr}`,
          R`${yr} \quad\Longrightarrow\quad «y:${ar}»`,
          R`\left\{\,w : «x:${mr}»,\ \ «y:${ar}»\,\right\}`,
        ];
      },
    },
  },
  {
    id: 'log-image-halfplane', title: 'The image of the right half-plane under Log', family: 'complex', node: 'log-z',
    blurb: 'Describe the region by $r$ and $\\theta$. Log turns $r$ into $u = \\ln r$ and keeps $\\theta$ as $v$.',
    vars: { r: 'pos', t: 'angle' }, let: { th: 't/2' },
    steps: [
      { tex: R`\operatorname{Re} z > 0: \qquad z «=:=» «r:r»\,e^{i«t:\theta»}, \quad r > 0, \quad -\tfrac{\pi}{2} < \theta < \tfrac{\pi}{2}`, say: R`**Describe the region in polar form.** The right half-plane is every distance, with angles strictly between $-\tfrac{\pi}{2}$ and $\tfrac{\pi}{2}$.` },
      { tex: R`w «=:=» ${LOGZ}\,z = «r:\ln r» + i\,«t:\theta»`, say: R`**Apply Log.** These $\theta$ are principal angles, so $\operatorname{Arg} z = \theta$.`, eq: ['Log(r*exp(i*th))', 'ln(r) + i*th'] },
      { tex: R`«r:u = \ln r», \qquad «t:v = \theta»`, fresh: true, focus: ['r', 't'], act: 'Read off u and v', eq: [['re(Log(r*exp(i*th)))', 'ln(r)'], ['im(Log(r*exp(i*th)))', 'th']], say: R`Read off the real and imaginary parts of $w = u + iv$.` },
      { tex: R`«r:r \in (0, \infty) \ \Longrightarrow\ u \in (-\infty, \infty)», \qquad «t:-\tfrac{\pi}{2} < v < \tfrac{\pi}{2}»`, say: R`**Translate the ranges.** The real $\ln$ takes $(0, \infty)$ onto all of $\mathbb{R}$. The angle range carries over unchanged.` },
      { tex: R`\left\{\,u + iv : «t:-\tfrac{\pi}{2} < v < \tfrac{\pi}{2}»\,\right\}`, fresh: true, focus: ['t'], act: 'Write the image as one set', le: [['-pi/2', 'im(Log(r*exp(i*th)))'], ['im(Log(r*exp(i*th)))', 'pi/2']], say: R`The image: an infinite horizontal strip, edges not included.` },
    ],
  },
  {
    id: 'exp-induction', title: 'The inductive step for (exp z)ⁿ = exp(nz)', family: 'complex', node: 'exp-z',
    blurb: 'Split off one factor, use the hypothesis on the rest, and add the exponents.',
    vars: { z: 'C', k: 'int' },
    steps: [
      { tex: R`(\exp z)^{«k:k + 1»}`, say: R`The step from $k$ to $k + 1$. Assume $(\exp z)^k = \exp(kz)$.` },
      { tex: R`«a:(\exp z)^{k}»\cdot«b:\exp z»`, from: { a: 'k', b: 'k' }, say: R`Split off one factor.`, eq: ['exp(z)^(k + 1)', 'exp(z)^k*exp(z)'] },
      { tex: R`«a:\exp(kz)»\cdot«b:\exp z»`, say: R`**Use the inductive hypothesis** on the first factor.`, eq: ['exp(z)^k', 'exp(k*z)'] },
      { tex: R`\exp\left(«a:kz» + «b:z»\right)`, say: R`$\exp(z_1)\exp(z_2) = \exp(z_1 + z_2)$ with $z_1 = kz$ and $z_2 = z$.`, eq: ['exp(k*z)*exp(z)', 'exp(k*z + z)'] },
      { tex: R`\exp\big(«k:(k + 1)»\,z\big)`, from: { k: ['a', 'b'] }, say: R`Factor out $z$. That is the statement for $k + 1$.`, eq: ['exp(z)^(k + 1)', 'exp((k + 1)*z)'] },
    ],
  },
  {
    id: 'demoivre-induction', title: 'The inductive step for De Moivre’s formula', family: 'power', node: 'de-moivre',
    blurb: 'Split off one factor, use the hypothesis, and let Euler turn the product into a sum of angles.',
    vars: { theta: 'angle', k: 'int' },
    steps: [
      { tex: R`(\cos\theta + i\sin\theta)^{«k:k + 1»}`, say: R`The step from $k$ to $k + 1$. Assume $(\cos\theta + i\sin\theta)^k = \cos k\theta + i\sin k\theta$.` },
      { tex: R`«a:(\cos\theta + i\sin\theta)^{k}»\,«b:(\cos\theta + i\sin\theta)»`, from: { a: 'k', b: 'k' }, say: R`Split off one factor.` },
      { tex: R`«a:(\cos k\theta + i\sin k\theta)»\,«b:(\cos\theta + i\sin\theta)»`, say: R`**Use the inductive hypothesis** on the first factor.`, eq: ['(cos(theta) + i*sin(theta))^k', 'cos(k*theta) + i*sin(k*theta)'] },
      { tex: R`«a:e^{ik\theta}»\,«b:e^{i\theta}»`, say: R`**Euler** on each factor.`, eq: ['(cos(k*theta) + i*sin(k*theta))*(cos(theta) + i*sin(theta))', 'exp(i*k*theta)*exp(i*theta)'] },
      {
        beats: [{ tex: R`e^{«S:«a:ik\theta» + «b:i\theta»»}`, focus: ['a', 'b', 'S'], act: 'Add the exponents', eq: ['exp(i*k*theta)*exp(i*theta)', 'exp(i*k*theta + i*theta)'] }],
        tex: R`e^{«S:«a:ik\theta» + «b:i\theta»»} «F:= e^{i«k:(k + 1)»\theta}»`, focus: ['F'], act: R`Take out $i\theta$`, say: R`$\exp(z_1)\exp(z_2) = \exp(z_1 + z_2)$: the angles add.`, eq: ['exp(i*k*theta)*exp(i*theta)', 'exp(i*(k + 1)*theta)'] },
      { tex: R`\cos«k:(k + 1)»\theta + i\sin(k + 1)\theta`, say: R`Euler again, backwards. That is the formula for $k + 1$.`, eq: ['(cos(theta) + i*sin(theta))^(k + 1)', 'cos((k + 1)*theta) + i*sin((k + 1)*theta)'] },
    ],
  },
  // ------------------------------------------------------------------------------------------ x + iy algebra
  {
    id: 'mult-cartesian', title: 'Multiply two complex numbers', family: 'complex', node: 'z-xy',
    blurb: 'Four products, then $i^2 = -1$ moves one of them to the real side.',
    vars: { a: 'real', b: 'real', c: 'real', d: 'real' },
    steps: [
      { tex: R`«p:(a + bi)»«q:(c + di)»`, say: R`Two numbers in Cartesian form.` },
      { tex: R`«t1:ac» «t2:+ ad\,i» «t3:+ bc\,i» «t4:+ bd\,i^2»`, from: { t1: ['p', 'q'], t2: ['p', 'q'], t3: ['p', 'q'], t4: ['p', 'q'] }, say: R`**Multiply out:** each part of the first times each part of the second.`, eq: ['(a + b*i)*(c + d*i)', 'a*c + a*d*i + b*c*i + b*d*i^2'] },
      { tex: R`«t1:ac» «t2:+ ad\,i» «t3:+ bc\,i» «t4:- bd»`, say: R`**Use $i^2 = -1$:** the last product changes sign and becomes real.` },
      {
        beats: [
          { focus: ['t4'], act: 'Bring the two real terms together', v: 'a*c - b*d + a*d*i + b*c*i' },
          { focus: ['R'], act: 'Bracket the real part', v: '(a*c - b*d) + a*d*i + b*c*i' },
        ],
        tex: R`«R:\left(«t1:ac» «t4:- bd»\right)» + «I:\left(«t2:ad» «t3:+ bc»\right)i»`, focus: ['I', 't2', 't3'], act: R`Take $i$ out of the other two`, say: R`**Collect** the real terms and the imaginary terms.`, eq: ['(a + b*i)*(c + d*i)', '(a*c - b*d) + (a*d + b*c)*i'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'z*w', answer: (v, F) => F.X.mul(v.z, v.w),
      vars: [{ sym: 'z', keys: ['p'] }, { sym: 'w', keys: ['q'] }],
      presets: [{ z: '3-2i', w: '-1+4i' }, { z: '1+i', w: '1-i' }, { z: '2+i', w: '3+4i' }],
      steps: (v, F) => {
        const { re: a, im: b } = v.z;
        const { re: c, im: d } = v.w;
        return [
          R`«p:(${F.c(v.z)})»«q:(${F.c(v.w)})»`,
          R`«t1:${F.n(a * c)}» «t2:${tm(a * d, 'i', false, F)}» «t3:${tm(b * c, 'i', false, F)}» «t4:${tm(b * d, 'i^2', false, F)}»`,
          R`«t1:${F.n(a * c)}» «t2:${tm(a * d, 'i', false, F)}» «t3:${tm(b * c, 'i', false, F)}» «t4:${F.s(-b * d)}»`,
          R`«R:\left(«t1:${F.n(a * c)}» «t4:${F.s(-b * d)}»\right)» + «I:\left(«t2:${F.n(a * d)}» «t3:${F.s(b * c)}»\right)i» = ${F.c(F.X.mul(v.z, v.w))}`,
        ];
      },
      S: (v, F) => {
        const { re: a, im: b } = v.z;
        const { re: c, im: d } = v.w;
        return { t1: F.n(a * c), t2: tm(a * d, 'i', false, F), t3: tm(b * c, 'i', false, F), t4: F.s(-b * d) };
      },
    },
    sym: { t1: 'ac', t2: R`+ ad\,i`, t3: R`+ bc\,i`, t4: '- bd' },
    lines: (S) => ({
      3: [
        R`«t1:${S.t1}» «t4:${S.t4}» «t2:${S.t2}» «t3:${S.t3}»`,
        R`«R:\left(«t1:${S.t1}» «t4:${S.t4}»\right)» «t2:${S.t2}» «t3:${S.t3}»`,
      ],
    }),
  },
  {
    id: 'square-cartesian', title: 'Square a complex number', family: 'power', node: 'binomial',
    blurb: 'First squared, twice the product, last squared, and $i^2 = -1$ turns the last one negative.',
    vars: { a: 'real', b: 'real' },
    steps: [
      { tex: R`«p:(a + bi)^2»`, say: R`A square of a sum.` },
      { tex: R`«s1:a^2» «s2:+ 2ab\,i» «s3:+ b^2i^2»`, from: { s1: ['p'], s2: ['p'], s3: ['p'] }, say: R`**Expand:** first squared, twice the product, last squared.`, eq: ['(a + b*i)^2', 'a^2 + 2*a*b*i + b^2*i^2'] },
      { tex: R`«s1:a^2» «s2:+ 2ab\,i» «s3:- b^2»`, say: R`**Use $i^2 = -1$.**` },
      {
        beats: [{ focus: ['s3'], act: 'Bring the two real terms together', v: 'a^2 - b^2 + 2*a*b*i' }],
        tex: R`«R:\left(«s1:a^2» «s3:- b^2»\right)» + «s2:2ab»\,i`, focus: ['R'], act: 'Bracket the real part', say: R`**Collect.** The real part is $a^2 - b^2$, not $a^2 + b^2$.`, eq: ['(a + b*i)^2', '(a^2 - b^2) + 2*a*b*i'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: 'z^2', answer: (v, F) => F.X.mul(v.z, v.z),
      vars: [{ sym: 'z', keys: ['p'] }],
      presets: [{ z: '2+4i' }, { z: '1+2i' }, { z: '2+i' }, { z: '1-i' }, { z: '2+2i' }],
      steps: (v, F) => {
        const { re: a, im: b } = v.z;
        return [
          R`«p:(${F.c(v.z)})^2»`,
          R`«s1:${F.n(a * a)}» «s2:${tm(2 * a * b, 'i', false, F)}» «s3:${tm(b * b, 'i^2', false, F)}»`,
          R`«s1:${F.n(a * a)}» «s2:${tm(2 * a * b, 'i', false, F)}» «s3:- ${F.n(b * b)}»`,
          R`«R:\left(«s1:${F.n(a * a)}» «s3:- ${F.n(b * b)}»\right)» «s2:${tm(2 * a * b, 'i', false, F)}» = ${F.c(F.X.mul(v.z, v.z))}`,
        ];
      },
      S: (v, F) => {
        const { re: a, im: b } = v.z;
        return { s1: F.n(a * a), s2: tm(2 * a * b, 'i', false, F), s3: `- ${F.n(b * b)}` };
      },
    },
    sym: { s1: 'a^2', s2: R`+ 2ab\,i`, s3: '- b^2' },
    lines: (S) => ({ 3: [R`«s1:${S.s1}» «s3:${S.s3}» «s2:${S.s2}»`] }),
  },
  {
    id: 'uv-split', title: 'Write f(z) as u + iv', family: 'complex', node: 'z-xy',
    blurb: 'Substitute $z = x + iy$, multiply out with $i^2 = -1$, and sort the terms by whether they carry an $i$.',
    vars: { x: 'real', y: 'real' },
    steps: [
      { tex: R`f(z) «=:=» «a:z^2» «b:+ i\,z»`, say: R`A function of $z$.` },
      { tex: R`f(z) «=:=» «a:(x + iy)^2» «b:+ i\,(x + iy)»`, focus: ['a', 'b'], every: true, act: R`Put $z = x + iy$ in both places`, v: '(x + i*y)^2 + i*(x + i*y)', say: R`**Substitute** $z = x + iy$.` },
      {
        beats: [
          { tex: R`f(z) «=:=» «a1:x^2» «a3:+ 2xy\,i» «a2:+ i^2y^2» «b:+ i\,(x + iy)»`, from: { a1: ['a'], a2: ['a'], a3: ['a'] }, focus: ['a', 'a1', 'a2', 'a3'], act: 'Expand the square', eq: ['(x + i*y)^2', 'x^2 + 2*x*y*i + i^2*y^2'] },
          { tex: R`f(z) «=:=» «a1:x^2» «a3:+ 2xy\,i» «a2:- y^2» «b:+ i\,(x + iy)»`, focus: ['a2'], act: R`$i^2 = -1$`, eq: ['i^2*y^2', '-y^2'] },
          { tex: R`f(z) «=:=» «a1:x^2» «a2:- y^2» «a3:+ 2xy\,i» «b:+ i\,(x + iy)»`, focus: ['a2', 'a3'], act: 'Real term first', eq: ['x^2 + 2*x*y*i - y^2', 'x^2 - y^2 + 2*x*y*i'] },
          { tex: R`f(z) «=:=» «a1:x^2» «a2:- y^2» «a3:+ 2xy\,i» «b1:+ x\,i» «b2:+ i^2y»`, from: { b1: ['b'], b2: ['b'] }, focus: ['b', 'b1', 'b2'], act: R`Multiply $i$ into the bracket`, eq: ['i*(x + i*y)', 'x*i + i^2*y'] },
        ],
        tex: R`f(z) «=:=» «a1:x^2» «a2:- y^2» «a3:+ 2xy\,i» «b1:+ x\,i» «b2:- y»`, focus: ['b2'], act: R`$i^2 = -1$ again`, say: R`**Multiply out.** In the square $i^2y^2 = -y^2$. In the second term $i\cdot iy = -y$.`, eq: ['(x + i*y)^2 + i*(x + i*y)', 'x^2 - y^2 + 2*x*y*i + x*i - y'] },
      {
        beats: [
          { tex: R`f(z) «=:=» «a1:x^2» «a2:- y^2» «b2:- y» «a3:+ 2xy\,i» «b1:+ x\,i»`, focus: ['b2'], act: 'Bring the real terms together', eq: ['x^2 - y^2 + 2*x*y*i + x*i - y', 'x^2 - y^2 - y + 2*x*y*i + x*i'] },
          { tex: R`f(z) «=:=» «R:\left(«a1:x^2» «a2:- y^2» «b2:- y»\right)» «a3:+ 2xy\,i» «b1:+ x\,i»`, focus: ['R'], act: 'Bracket the real part', eq: ['x^2 - y^2 - y + 2*x*y*i + x*i', '(x^2 - y^2 - y) + 2*x*y*i + x*i'] },
        ],
        tex: R`f(z) «=:=» «R:\left(«a1:x^2» «a2:- y^2» «b2:- y»\right)» «I:+ i\left(«a3:2xy» «b1:+ x»\right)»`, focus: ['I', 'a3', 'b1'], act: R`Take $i$ out of the other two`, say: R`**Collect:** terms without $i$ first, then the terms with $i$, with the $i$ taken out.`, eq: ['(x + i*y)^2 + i*(x + i*y)', '(x^2 - y^2 - y) + i*(2*x*y + x)'] },
      { tex: R`«u:u(x, y) = x^2 - y^2 - y», \qquad «v:v(x, y) = 2xy + x»`, fresh: true, focus: ['u', 'v'], act: 'Name the two brackets u and v', from: { u: ['a1', 'a2', 'b2'], v: ['a3', 'b1'] }, say: R`The first bracket is $u$. The second is $v$: it does **not** include the $i$.`, eq: [['re((x + i*y)^2 + i*(x + i*y))', 'x^2 - y^2 - y'], ['im((x + i*y)^2 + i*(x + i*y))', '2*x*y + x']] },
    ],
  },
  {
    id: 'uv-cube', title: 'Write z³ as u + iv', family: 'complex', node: 'z-xy',
    blurb: 'The binomial pattern $1, 3, 3, 1$, then the powers of $i$ sort the four terms into two real and two imaginary.',
    vars: { x: 'real', y: 'real' },
    steps: [
      { tex: R`«p:(x + iy)^3»`, say: R`Substitute $z = x + iy$ into $z^3$.` },
      { tex: R`«t3:x^3» «t2:+ 3x^2(iy)» «t1:+ 3x(iy)^2» «t0:+ (iy)^3»`, from: { t3: ['p'], t2: ['p'], t1: ['p'], t0: ['p'] }, say: R`**Expand** with the binomial pattern $1, 3, 3, 1$.`, eq: ['(x + i*y)^3', 'x^3 + 3*x^2*(i*y) + 3*x*(i*y)^2 + (i*y)^3'] },
      { tex: R`«t3:x^3» «t2:+ 3x^2y\,i» «t1:- 3xy^2» «t0:- y^3\,i»`, say: R`**Powers of $i$:** $(iy)^2 = -y^2$ and $(iy)^3 = -iy^3$.`, eq: ['(x + i*y)^3', 'x^3 + 3*x^2*y*i - 3*x*y^2 - y^3*i'] },
      {
        beats: [
          { tex: R`«t3:x^3» «t1:- 3xy^2» «t2:+ 3x^2y\,i» «t0:- y^3\,i»`, focus: ['t1', 't2'], act: 'Bring the real terms together', eq: ['x^3 + 3*x^2*y*i - 3*x*y^2 - y^3*i', 'x^3 - 3*x*y^2 + 3*x^2*y*i - y^3*i'] },
          { tex: R`«R:\left(«t3:x^3» «t1:- 3xy^2»\right)» «t2:+ 3x^2y\,i» «t0:- y^3\,i»`, focus: ['R'], act: 'Bracket the real part', eq: ['x^3 - 3*x*y^2 + 3*x^2*y*i - y^3*i', '(x^3 - 3*x*y^2) + 3*x^2*y*i - y^3*i'] },
        ],
        tex: R`«R:\left(«t3:x^3» «t1:- 3xy^2»\right)» «I:+ i\left(«t2:3x^2y» «t0:- y^3»\right)»`, focus: ['I', 't2', 't0'], act: R`Take $i$ out of the other two`, say: R`**Collect.** $u = x^3 - 3xy^2$ and $v = 3x^2y - y^3$.`, eq: ['(x + i*y)^3', '(x^3 - 3*x*y^2) + i*(3*x^2*y - y^3)'] },
    ],
  },
  // ------------------------------------------------------------------------------------------ derivatives
  {
    id: 'cr-check-exp', title: 'Check Cauchy-Riemann: four partials, two equations', family: 'calculus', node: 'cauchy-riemann',
    blurb: 'Name $u$ and $v$, take the four partial derivatives, compare them in pairs, and then $f\' = u_x + i\\,v_x$.',
    vars: { x: 'real', y: 'real' },
    steps: [
      { tex: R`f(z) «=:=» «u:e^{x}\cos y» + i\,«v:e^{x}\sin y»`, say: R`**Name $u$ and $v$:** the real part, and what multiplies $i$.` },
      {
        beats: [
          { tex: R`\begin{aligned} «ux:u_x = e^{x}\cos y» \end{aligned}`, from: { ux: 'u' }, fresh: true, focus: ['ux'], act: R`$u_x$: hold $y$ fixed`, eq: ['d(x, exp(x)*cos(y))', 'exp(x)*cos(y)'] },
          { tex: R`\begin{aligned} «ux:u_x = e^{x}\cos y» &\qquad «uy:u_y = -e^{x}\sin y» \end{aligned}`, focus: ['uy'], act: R`$u_y$: hold $x$ fixed`, eq: ['d(y, exp(x)*cos(y))', '-exp(x)*sin(y)'] },
          { tex: R`\begin{aligned} «ux:u_x = e^{x}\cos y» &\qquad «uy:u_y = -e^{x}\sin y» \\ «vx:v_x = e^{x}\sin y» \end{aligned}`, focus: ['vx'], act: R`$v_x$: hold $y$ fixed`, eq: ['d(x, exp(x)*sin(y))', 'exp(x)*sin(y)'] },
        ],
        tex: R`\begin{aligned} «ux:u_x = e^{x}\cos y» &\qquad «uy:u_y = -e^{x}\sin y» \\ «vx:v_x = e^{x}\sin y» &\qquad «vy:v_y = e^{x}\cos y» \end{aligned}`, focus: ['vy'], act: R`$v_y$: hold $x$ fixed`, say: R`**Four partials.** For $\partial_x$ hold $y$ fixed; for $\partial_y$ hold $x$ fixed.`, eq: [['d(x, exp(x)*cos(y))', 'exp(x)*cos(y)'], ['d(y, exp(x)*cos(y))', '-exp(x)*sin(y)'], ['d(x, exp(x)*sin(y))', 'exp(x)*sin(y)'], ['d(y, exp(x)*sin(y))', 'exp(x)*cos(y)']] },
      {
        beats: [{ tex: R`«ux:u_x = e^{x}\cos y» = «vy:v_y»`, fresh: true, focus: ['ux', 'vy'], act: R`Compare $u_x$ with $v_y$`, eq: ['d(x, exp(x)*cos(y))', 'd(y, exp(x)*sin(y))'] }],
        tex: R`«ux:u_x = e^{x}\cos y» = «vy:v_y»«P:, \qquad «uy:u_y = -e^{x}\sin y» = «vx:-v_x»»`, focus: ['P'], act: R`Compare $u_y$ with $-v_x$`, say: R`**Compare in pairs.** $u_x$ with $v_y$, and $u_y$ with $-v_x$. Both hold at every point.`, eq: [['d(x, exp(x)*cos(y))', 'd(y, exp(x)*sin(y))'], ['d(y, exp(x)*cos(y))', '-d(x, exp(x)*sin(y))']] },
      { tex: R`f'(z) «=:=» «ux:u_x» + i\,«vx:v_x»`, say: R`The partials are continuous and satisfy Cauchy-Riemann everywhere, so $f$ is entire. Its derivative is read along the $x$ direction.` },
      { tex: R`f'(z) «=:=» «ux:e^{x}\cos y» + i\,«vx:e^{x}\sin y» = f(z)`, say: R`Plug in the two partials. This function is its own derivative: it is $e^z$.`, eq: ['exp(x)*cos(y) + i*exp(x)*sin(y)', 'exp(x + i*y)'] },
    ],
  },
  {
    id: 'diff-quotient-poly', title: 'A derivative from the definition: z² + z', family: 'calculus', node: 'derivative',
    blurb: 'Expand, cancel what does not carry an $h$, divide by $h$, then let $h \\to 0$.',
    vars: { z: 'C', h: 'C' },
    steps: [
      { tex: R`\frac{f(z + h) - f(z)}{h} «=:=» \frac{«a:(z + h)^2» «b:+ (z + h)» «c:- z^2» «d:- z»}{«h:h»}`, say: R`The difference quotient for $f(z) = z^2 + z$. Here $h$ is complex.` },
      {
        beats: [{ tex: R`\frac{f(z + h) - f(z)}{h} «=:=» \frac{«a1:z^2» «a2:+ 2zh» «a3:+ h^2» «b:+ (z + h)» «c:- z^2» «d:- z»}{«h:h»}`, from: { a1: ['a'], a2: ['a'], a3: ['a'] }, focus: ['a', 'a1', 'a2', 'a3'], act: 'Expand the square', eq: ['((z + h)^2 + (z + h) - z^2 - z)/h', '(z^2 + 2*z*h + h^2 + (z + h) - z^2 - z)/h'] }],
        tex: R`\frac{f(z + h) - f(z)}{h} «=:=» \frac{«a1:z^2» «a2:+ 2zh» «a3:+ h^2» «b1:+ z» «b2:+ h» «c:- z^2» «d:- z»}{«h:h»}`, from: { b1: ['b'], b2: ['b'] }, focus: ['b', 'b1', 'b2'], act: 'Open the bracket', say: R`**Expand** the square and open the bracket.`, eq: ['((z + h)^2 + (z + h) - z^2 - z)/h', '(z^2 + 2*z*h + h^2 + z + h - z^2 - z)/h'] },
      {
        beats: [{ tex: R`\frac{f(z + h) - f(z)}{h} «=:=» \frac{«a1:z^2» «a2:+ 2zh» «a3:+ h^2» «b2:+ h» «c:- z^2»}{«h:h»}`, cancel: [['b1', 'd']], focus: ['b1', 'b2', 'd'], pair: true, act: R`Cancel $z$ with $-z$`, eq: ['((z + h)^2 + (z + h) - z^2 - z)/h', '(z^2 + 2*z*h + h^2 + h - z^2)/h'] }],
        tex: R`\frac{f(z + h) - f(z)}{h} «=:=» \frac{«a2:2zh» «a3:+ h^2» «b2:+ h»}{«h:h»}`, cancel: [['a1', 'c']], focus: ['a1', 'a2', 'c'], pair: true, act: R`Cancel $z^2$ with $-z^2$`, say: R`**Cancel.** Everything without an $h$ goes: $z^2$ with $-z^2$, and $z$ with $-z$.`, eq: ['((z + h)^2 + (z + h) - z^2 - z)/h', '(2*z*h + h^2 + h)/h'] },
      { tex: R`\frac{f(z + h) - f(z)}{h} «=:=» «a2:2z» «a3:+ h» «b2:+ 1»`, say: R`**Divide by $h$:** every term on top has one. (Allowed, because $h \ne 0$.)`, eq: ['(2*z*h + h^2 + h)/h', '2*z + h + 1'] },
      {
        beats: [{ tex: R`f'(z) «=:=» \lim_{h\to 0}\left(«a2:2z» «a3:+ h» «b2:+ 1»\right)`, fresh: true, focus: ['a2', 'a3', 'b2'], act: R`Let $h \to 0$`, eq: ['((z + h)^2 + (z + h) - z^2 - z)/h', '2*z + h + 1'] }],
        tex: R`f'(z) «=:=» \lim_{h\to 0}\left(«a2:2z» «a3:+ h» «b2:+ 1»\right) «L:= 2z + 1»`, focus: ['L'], act: R`The lone $h$ goes to $0$`, say: R`**Take the limit.** The lone $h$ vanishes, from every direction alike. The limit exists for every $z$.`, eq: ['((z + h)^2 + (z + h) - z^2 - z)/h', '2*z + 1'], at: { h: 1e-7 }, tol: 1e-5 },
    ],
  },
  {
    id: 'quotient-modsq', title: 'The difference quotient of |z|²', family: 'calculus', node: 'derivative',
    blurb: 'The quotient keeps a factor $\\bar h / h$, and that factor depends on the direction of $h$.',
    vars: { z: 'C', h: 'C', k: 'real' },
    steps: [
      { tex: R`\frac{«a:(z + h)(\bar z + \bar h)» «b:- z\bar z»}{«h:h»}`, say: R`The difference quotient for $f(z) = |z|^2 = z\bar z$.` },
      { tex: R`\frac{«a1:z\bar z» «a2:+ z\bar h» «a3:+ h\bar z» «a4:+ h\bar h» «b:- z\bar z»}{«h:h»}`, from: { a1: ['a'], a2: ['a'], a3: ['a'], a4: ['a'] }, say: R`**Multiply out:** four products.`, eq: ['((z + h)*conj(z + h) - z*conj(z))/h', '(z*conj(z) + z*conj(h) + h*conj(z) + h*conj(h) - z*conj(z))/h'] },
      { tex: R`\frac{«a2:z\bar h» «a3:+ h\bar z» «a4:+ h\bar h»}{«h:h»}`, cancel: [['a1', 'b']], focus: ['a1', 'a2', 'b'], pair: true, act: R`Cancel $z\bar z$ with $-z\bar z$`, eq: ['((z + h)*conj(z + h) - z*conj(z))/h', '(z*conj(h) + h*conj(z) + h*conj(h))/h'], say: R`$z\bar z$ cancels.` },
      { tex: R`«a3:\bar z» + «a2:z\,\frac{\bar h}{h}» + «a4:\bar h»`, say: R`**Divide each term by $h$.** One term keeps $\dfrac{\bar h}{h}$: it has modulus 1 and does not shrink.`, eq: ['((z + h)*conj(z + h) - z*conj(z))/h', 'conj(z) + z*conj(h)/h + conj(h)'] },
      {
        beats: [{ tex: R`\begin{aligned} h \text{ real}:&\quad \tfrac{\bar h}{h} = 1 &&\Longrightarrow\quad «r1:\bar z + z» \end{aligned}`, from: { r1: ['a3', 'a2'] }, fresh: true, focus: ['r1'], act: R`Let $h \to 0$ along the real axis`, eq: ['conj(k)/k', '1'] }],
        tex: R`\begin{aligned} h \text{ real}:&\quad \tfrac{\bar h}{h} = 1 &&\Longrightarrow\quad «r1:\bar z + z» \\ h = ik:&\quad \tfrac{\bar h}{h} = -1 &&\Longrightarrow\quad «r2:\bar z - z» \end{aligned}`, fresh: true, focus: ['r2'], act: 'Now along the imaginary axis', say: R`**Two directions**, with $h \to 0$ so that $\bar h \to 0$. Along the real axis the factor is $1$; along the imaginary axis it is $-1$.`, eq: [['conj(k)/k', '1'], ['conj(i*k)/(i*k)', '-1']] },
      { tex: R`«r1:\bar z + z» «=:=» «r2:\bar z - z» \iff z = 0`, fresh: true, focus: ['r1', 'r2'], act: 'Ask when the two agree', eq: ['conj(0) + 0', 'conj(0) - 0'], say: R`A derivative needs the two answers to agree. They agree only at $z = 0$: differentiable there, and nowhere else.` },
    ],
  },
  // ------------------------------------------------------------------------------------------ limits along paths
  {
    id: 'limit-along-line', title: 'A limit along the line y = mx', family: 'calculus', node: 'limit',
    blurb: 'Substitute the path, factor $x^2$ top and bottom, cancel. What is left depends on the slope, so there is no limit.',
    vars: { x: 'real', m: 'real' }, let: { y: 'm*x' },
    steps: [
      { tex: R`f(z) «=:=» \frac{«a:x^2 - y^2» + i\,«b:2xy»}{«c:x^2 + y^2»}«P:, \qquad y = mx»`, say: R`$f(z) = \dfrac{z^2}{|z|^2}$, and $z \to 0$ along a line through $0$.`, eq: ['(x + i*y)^2/abs(x + i*y)^2', '(x^2 - y^2 + i*2*x*y)/(x^2 + y^2)'] },
      { tex: R`f(z) «=:=» \frac{«a:x^2 - m^2x^2» + i\,«b:2m\,x^2»}{«c:x^2 + m^2x^2»}`, every: true, focus: ['a', 'b', 'c', 'P'], act: R`Put $y = mx$ in every place`, say: R`**Substitute the path:** every $y$ becomes $mx$.`, eq: ['(x^2 - y^2 + i*2*x*y)/(x^2 + y^2)', '(x^2 - m^2*x^2 + i*2*m*x^2)/(x^2 + m^2*x^2)'] },
      { tex: R`f(z) «=:=» \frac{«T:«k1:x^2»\left(«a:1 - m^2» + i\,«b:2m»\right)»}{«B:«k2:x^2»\left(«c:1 + m^2»\right)»}`, focus: ['T', 'B', 'a', 'b', 'c'], pair: true, act: R`Take out $x^2$, top and bottom`, eq: ['(x^2 - m^2*x^2 + i*2*m*x^2)/(x^2 + m^2*x^2)', '(x^2*((1 - m^2) + i*2*m))/(x^2*(1 + m^2))'], from: { k1: ['a', 'b'], k2: ['c'] }, say: R`Every term has a factor $x^2$. Take it out, top and bottom.` },
      { tex: R`f(z) «=:=» \frac{«a:1 - m^2» + i\,«b:2m»}{«c:1 + m^2»}`, cancel: [['k1', 'k2']], focus: ['T', 'B'], pair: true, act: R`Cancel $x^2$ against $x^2$`, say: R`**Cancel** $x^2$ (allowed, because $x \ne 0$ on the way to $0$). No $x$ is left.`, eq: ['(x^2 - y^2 + i*2*x*y)/(x^2 + y^2)', '((1 - m^2) + i*2*m)/(1 + m^2)'] },
      { tex: R`\lim_{\substack{z \to 0 \\ y = mx}} f(z) «=:=» \frac{«a:1 - m^2» + i\,«b:2m»}{«c:1 + m^2»}`, fresh: true, focus: ['a', 'b', 'c'], act: 'No x is left: this is the limit', eq: ['(x^2 - y^2 + i*2*x*y)/(x^2 + y^2)', '((1 - m^2) + i*2*m)/(1 + m^2)'], say: R`$f$ is constant along the line, so that constant is the limit. It changes with the slope $m$: two lines, two limits, so $\lim_{z\to 0} f(z)$ does not exist.` },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: '(1 + i*m)^2/abs(1 + i*m)^2', answer: (v, F) => ({ re: (1 - v.m.re ** 2) / (1 + v.m.re ** 2), im: (2 * v.m.re) / (1 + v.m.re ** 2) }),
      vars: [{ sym: 'm', real: true, keys: ['a', 'b', 'c'] }],
      presets: [{ m: '1' }, { m: '2' }, { m: '-1' }],
      ok: (v) => (realOnly(v.m) ? true : 'The slope m must be real.'),
      steps: (v, F) => {
        const m = v.m.re;
        const m2 = m * m;
        const line = m === 0 ? 'y = 0' : `y = ${tm(m, 'x', true, F)}`;
        const top = { re: 1 - m2, im: 2 * m };
        const res = { re: (1 - m2) / (1 + m2), im: (2 * m) / (1 + m2) };
        const ax = `x^2 ${tm(-m2, 'x^2', false, F)}`;
        const cx = `x^2 ${tm(m2, 'x^2', false, F)}`;
        return [
          R`f(z) «=:=» \frac{«a:x^2 - y^2» + i\,«b:2xy»}{«c:x^2 + y^2»}, \qquad ${line}`,
          R`f(z) «=:=» \frac{«a:${ax}» + i\,«b:${tm(2 * m, 'x^2', true, F)}»}{«c:${cx}»}`,
          R`f(z) «=:=» \frac{«k1:x^2»\left(«a:${F.n(1 - m2)}» + i\cdot«b:${F.p({ re: 2 * m, im: 0 })}»\right)}{«k2:x^2»\cdot«c:${F.n(1 + m2)}»}`,
          R`f(z) «=:=» \frac{«a:${F.n(top.re)}» «b:${F.si(top.im)}»}{«c:${F.n(1 + m2)}»}`,
          R`\lim_{\substack{z \to 0 \\ ${line}}} f(z) «=:=» \frac{«a:${F.n(top.re)}» «b:${F.si(top.im)}»}{«c:${F.n(1 + m2)}»} = ${F.c(res)}`,
        ];
      },
    },
  },
  {
    id: 'limit-along-parabola', title: 'A limit along the parabola y = x²', family: 'calculus', node: 'limit',
    blurb: 'The same three moves on a curved path: substitute, cancel the common power, let $x \\to 0$.',
    vars: { x: 'real' }, let: { y: 'x^2' },
    steps: [
      { tex: R`f(z) «=:=» \frac{«a:x^2 - y^2» + i\,«b:2xy»}{«c:x^2 + y^2»}«P:, \qquad y = x^2»`, say: R`$f(z) = \dfrac{z^2}{|z|^2}$, and $z \to 0$ along the parabola.` },
      { tex: R`f(z) «=:=» \frac{«a:x^2 - x^4» + i\,«b:2x^3»}{«c:x^2 + x^4»}`, every: true, focus: ['a', 'b', 'c', 'P'], act: R`Put $y = x^2$ in every place`, say: R`**Substitute the curve:** every $y$ becomes $x^2$.`, eq: ['(x^2 - y^2 + i*2*x*y)/(x^2 + y^2)', '(x^2 - x^4 + i*2*x^3)/(x^2 + x^4)'] },
      { tex: R`f(z) «=:=» \frac{«T:«k1:x^2»\left(«a:1 - x^2» + i\,«b:2x»\right)»}{«B:«k2:x^2»\left(«c:1 + x^2»\right)»}`, focus: ['T', 'B', 'a', 'b', 'c'], pair: true, act: R`Take out $x^2$, top and bottom`, eq: ['(x^2 - x^4 + i*2*x^3)/(x^2 + x^4)', '(x^2*(1 - x^2 + i*2*x))/(x^2*(1 + x^2))'], from: { k1: ['a', 'b'], k2: ['c'] }, say: R`The lowest power everywhere is $x^2$. Take it out, top and bottom.` },
      { tex: R`f(z) «=:=» \frac{«a:1 - x^2» + i\,«b:2x»}{«c:1 + x^2»}`, cancel: [['k1', 'k2']], focus: ['T', 'B'], pair: true, act: R`Cancel $x^2$ against $x^2$`, say: R`**Cancel $x^2$** (for $x \ne 0$).`, eq: ['(x^2 - x^4 + i*2*x^3)/(x^2 + x^4)', '(1 - x^2 + i*2*x)/(1 + x^2)'] },
      {
        beats: [
          { tex: R`\lim_{x\to 0} f «=:=» «l:\lim_{x\to 0}»\frac{«N:«a:1 - x^2» + i«b:\,2x»»}{«c:1 + x^2»}`, fresh: true, focus: ['a', 'b', 'c'], act: R`Let $x \to 0$`, eq: ['(1 - x^2 + i*2*x)/(1 + x^2)', '1'], at: { x: 1e-7 }, tol: 1e-5 },
          { tex: R`\lim_{x\to 0} f «=:=» \frac{«N:«a:1 - 0» + i«b:\cdot 0»»}{«c:1 + 0»}`, every: true, focus: ['l', 'N', 'a', 'b', 'c'], act: R`Nothing is $\tfrac00$ now: put $x = 0$`, eq: ['(1 - 0 + i*0)/(1 + 0)', '1'] },
        ],
        tex: R`\lim_{x\to 0} f «=:=» \frac{«N:«a:1 - 0» + i«b:\cdot 0»»}{«c:1 + 0»} «E:= 1»`, focus: ['E'], act: 'Work it out', say: R`**Take the limit.** Now nothing is $\tfrac00$: plug in $x = 0$. Along the line $y = x$ the limit was $i$, so the two paths disagree.`, eq: ['(1 - x^2 + i*2*x)/(1 + x^2)', '1'], at: { x: 1e-7 }, tol: 1e-5 },
    ],
  },
  // ------------------------------------------------------------------------------------------ roots
  {
    id: 'nth-roots', title: 'All n-th roots of w', family: 'power', node: 'root-x',
    blurb: 'Write both sides in polar form, with every angle on the right. Match modulus with modulus and angle with angle.',
    vars: { rho: 'pos', phi: 'angle', n: 'int', k: 'int' },
    steps: [
      { tex: R`«z:z»^{«n:n»} «=:=» «w:w»`, say: R`Find every $z$ whose $n$-th power is $w$, with $w \ne 0$.` },
      { tex: R`«P:\left(«r:r»e^{i«t:\theta»}\right)^{«n:n»}» «=:=» «w:\rho\,e^{i(\varphi + 2k\pi)}»`, from: { r: ['z'], t: ['z'] }, say: R`**Polar form on both sides.** On the right $\rho = |w|$, and the angle is written with **every** $2k\pi$: that is where the $n$ roots come from.` },
      { tex: R`«P:«r:r»^{«n:n»}e^{i«n2:n»«t:\theta»}» «=:=» «w:\rho\,e^{i(\varphi + 2k\pi)}»`, from: { n2: 'n' }, focus: ['P', 'r', 'n', 'n2', 't'], act: 'De Moivre: power on the modulus, times on the angle', say: R`De Moivre on the left: the modulus is raised to the $n$, the angle is multiplied by $n$.`, eq: ['(rho*exp(i*phi))^n', 'rho^n*exp(i*n*phi)'] },
      { tex: R`«E:«r:r»^{«n:n»} = «m:\rho»», \qquad «A:«n2:n»«t:\theta» «=:=» «a:\varphi + 2k\pi»»`, from: { m: ['w'], a: ['w'] }, fresh: true, focus: ['m', 'a'], act: 'Match modulus with modulus, angle with angle', eq: ['abs(rho*exp(i*(phi + 2*k*pi)))', 'rho'], say: R`**Match** modulus with modulus and angle with angle.` },
      {
        beats: [{ focus: ['E', 'r', 'n', 'm'], act: R`Take the real $n$-th root of $\rho$`, eq: ['(rho^(1/n))^n', 'rho'] }],
        tex: R`«E:«r:r» = «m:\rho^{1/n}»», \qquad «A:«t:\theta» «=:=» \frac{«a:\varphi + 2k\pi»}{«n2:n»}»`, focus: ['A', 'n2', 't', 'a'], eq: ['n*((phi + 2*k*pi)/n)', 'phi + 2*k*pi'], act: R`Divide the angle by $n$`, say: R`The modulus is the positive real $n$-th root. The factor $n$ crosses and drops under the angle.` },
      { tex: R`«z:z_k» «=:=» «m:\rho^{1/n}»\,e^{\,i\,(«a:\varphi + 2k\pi»)/«n2:n»}, \qquad k = 0, 1, \dots, n - 1`, from: { z: ['r', 't'] }, fresh: true, focus: ['z', 'm', 'a'], act: R`Put $r$ and $\theta$ back into $z$`, say: R`The $n$ roots: evenly spaced on a circle of radius $\rho^{1/n}$, an angle $\tfrac{2\pi}{n}$ apart. After $k = n - 1$ they repeat.`, eq: ['(rho^(1/n)*exp(i*(phi + 2*k*pi)/n))^n', 'rho*exp(i*phi)'] },
    ],
    sub: {
      // The last line's number, worked out a second way: `expr` goes through the checker's calculator.
      expr: '(abs(w)^(1/n)*exp(i*Arg(w)/n))^n - w', answer: (v, F) => ({ re: 0, im: 0 }),
      vars: [{ sym: 'w', keys: ['w'] }, { sym: 'n', int: true, keys: ['n', 'n2'] }],
      presets: [{ w: '-16', n: '4' }, { w: '-64', n: '4' }, { w: '64i', n: '3' }, { w: '2i', n: '2' }, { w: '1', n: '5' }],
      ok: (v) => (isZero(v.w) ? 'Choose w other than 0.' : !(realOnly(v.n) && Number.isInteger(v.n.re) && v.n.re >= 2 && v.n.re <= 12) ? 'Choose n from 2 to 12.' : true),
      steps: (v, F) => {
        const X = F.X;
        const n = v.n.re;
        const rho = X.abs(v.w);
        const phi = X.Arg(v.w);
        const ang = Math.abs(phi) < 5e-10 ? R`2k\pi` : R`${F.ang(phi)} + 2k\pi`;
        const RHO = F.root(rho * rho);
        const pol = R`${RHO}\,e^{i(${ang})}`;
        const r = Math.pow(rho, 1 / n);
        const rTex = surd(r, F);
        const roots = [];
        for (let k = 0; k < Math.min(n, 4); k++) roots.push(csurd(X.scale(X.expi((phi + 2 * Math.PI * k) / n), r), F));
        return [
          R`«z:z»^{«n:${n}»} «=:=» «w:${F.c(v.w)}»`,
          R`\left(«r:r»e^{i«t:\theta»}\right)^{«n:${n}»} «=:=» «w:${pol}»`,
          R`«r:r»^{«n:${n}»}e^{i\,«n2:${n}»«t:\theta»} «=:=» «w:${pol}»`,
          R`«r:r»^{«n:${n}»} = «m:${RHO}», \qquad «n2:${n}»«t:\theta» «=:=» «a:${ang}»`,
          R`«r:r» = «m:${F.rootb(rho * rho)}^{1/${n}} = ${rTex}», \qquad «t:\theta» «=:=» \frac{«a:${ang}»}{«n2:${n}»}`,
          R`«z:z_k» «=:=» «m:${rTex}»\,e^{\,i\,(«a:${ang}»)/«n2:${n}»}: \quad ${roots.join(',\\ \\ ')}${n > 4 ? ',\\ \\dots' : ''}`,
        ];
      },
      S: (v, F) => {
        const n = v.n.re;
        const rho = F.X.abs(v.w);
        const phi = F.X.Arg(v.w);
        return { n: `${n}`, m: `${F.rootb(rho * rho)}^{1/${n}} = ${surd(Math.pow(rho, 1 / n), F)}`, ang: Math.abs(phi) < 5e-10 ? R`2k\pi` : R`${F.ang(phi)} + 2k\pi` };
      },
    },
    sym: { n: 'n', m: R`\rho^{1/n}`, ang: R`\varphi + 2k\pi` },
    lines: (S) => ({ 4: [R`«E:«r:r» = «m:${S.m}»», \qquad «A:«n2:${S.n}»«t:\theta» «=:=» «a:${S.ang}»»`] }),
  },
]);
