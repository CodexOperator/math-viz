// js/morph/lib/calculus.js — morphs of the limit moves: sin and cos from exponentials, derivatives, Cauchy-Riemann,
// integrals in t, contour integrals, the ML bound and Cauchy's integral formula.
// The shape of a morph is described at the top of ./base.js.
const R = String.raw;

export const CALCULUS = [
  {
    id: 'sin-from-exp', title: 'sin z from exponentials', family: 'periodic', node: 'sin-cos',
    blurb: 'Euler for $z$ and for $-z$, subtracted: the cosines cancel and the sine is left alone.',
    vars: { z: 'C' },
    steps: [
      { tex: R`\begin{aligned} «c1:\cos z» «s1:+ i\sin z» &= «a:e^{iz}» \\ «c2:\cos z» «s2:- i\sin z» &= «b:e^{-iz}» \end{aligned}`, say: 'Euler’s formula for $z$, and for $-z$ ($\\cos$ is even, $\\sin$ is odd).', eq: [['cos(z) + i*sin(z)', 'exp(i*z)'], ['cos(z) - i*sin(z)', 'exp(-i*z)']] },
      {
        beats: [{ tex: R`«c1:\cos z» «c2:- \cos z» «s1:+ i\sin z» «s2:+ i\sin z» «=:=» «a:e^{iz}» «b:- e^{-iz}»`, fresh: true, focus: ['c1', 'c2', 's1', 's2', 'a', 'b'], act: 'Subtract the second line from the first', eq: ['cos(z) + i*sin(z) - (cos(z) - i*sin(z))', 'exp(i*z) - exp(-i*z)'] }],
        tex: R`«s1:i\sin z» «s2:+ i\sin z» «=:=» «a:e^{iz}» «b:- e^{-iz}»`, cancel: [['c1', 'c2']], focus: ['c1', 'c2', 's1'], pair: true, act: 'The cosines cancel', eq: ['cos(z) - cos(z)', '0'], say: 'Subtract the second line from the first. The cosines cancel; the minus in front of the second sine flips to a plus.' },
      { tex: R`«t:2i»\,«s:\sin z» «=:=» «a:e^{iz}» «b:- e^{-iz}»`, from: { t: ['s1', 's2'], s: ['s1', 's2'] }, say: 'Like terms merge: two of the same.', eq: ['2*i*sin(z)', 'exp(i*z) - exp(-i*z)'] },
      { tex: R`«s:\sin z» «=:=» «F:\frac{«a:e^{iz}» «b:- e^{-iz}»}{«t:2i»}»`, focus: ['t', 'F'], pair: true, act: R`Divide by $2i$: it drops underneath`, say: 'Divide by $2i$: the factor crosses and drops underneath. This is the exponential form of $\\sin z$, true for every complex $z$.', eq: ['sin(z)', '(exp(i*z) - exp(-i*z))/(2*i)'] },
    ],
  },
  {
    id: 'cos-from-exp', title: 'cos z from exponentials, and cosh', family: 'periodic', node: 'cosh-sinh',
    blurb: 'Add instead of subtract. On the imaginary axis the cosine turns into a hyperbolic cosine.',
    vars: { z: 'C', y: 'real' },
    steps: [
      { tex: R`\begin{aligned} «c1:\cos z» «s1:+ i\sin z» &= «a:e^{iz}» \\ «c2:\cos z» «s2:- i\sin z» &= «b:e^{-iz}» \end{aligned}`, say: 'The same two lines: Euler for $z$ and for $-z$.' },
      {
        beats: [{ tex: R`«c1:\cos z» «c2:+ \cos z» «s1:+ i\sin z» «s2:- i\sin z» «=:=» «a:e^{iz}» «b:+ e^{-iz}»`, fresh: true, focus: ['c1', 'c2', 's1', 's2', 'a', 'b'], act: 'Add the two lines', eq: ['cos(z) + i*sin(z) + cos(z) - i*sin(z)', 'exp(i*z) + exp(-i*z)'] }],
        tex: R`«c1:\cos z» «c2:+ \cos z» «=:=» «a:e^{iz}» «b:+ e^{-iz}»`, cancel: [['s1', 's2']], focus: ['s1', 's2'], pair: true, act: 'The sines cancel', eq: ['i*sin(z) - i*sin(z)', '0'], say: 'Add the lines. This time the sines are opposites and cancel.' },
      {
        beats: [{ tex: R`«t:2»\,«c:\cos z» «=:=» «a:e^{iz}» «b:+ e^{-iz}»`, from: { c: ['c1', 'c2'], t: ['c1', 'c2'] }, focus: ['t', 'c', 'c1', 'c2'], act: 'Like terms merge: two cosines', eq: ['2*cos(z)', 'exp(i*z) + exp(-i*z)'] }],
        tex: R`«c:\cos z» «=:=» «F:\frac{«a:e^{iz}» «b:+ e^{-iz}»}{«t:2»}»`, focus: ['t', 'F'], pair: true, act: 'Divide by 2: it drops underneath', say: 'Two cosines merge; the 2 crosses and drops underneath.', eq: ['cos(z)', '(exp(i*z) + exp(-i*z))/2'] },
      { tex: R`«c:\cos(iy)» «=:=» \frac{«a:e^{-y}» «b:+ e^{y}»}{«t:2»}`, every: true, focus: ['c', 'a', 'b'], act: R`Put $z = iy$ in every place`, say: 'Now walk up the imaginary axis: put $z = iy$. Then $iz = -y$ and the exponentials are real.', eq: ['cos(i*y)', '(exp(-y) + exp(y))/2'] },
      { tex: R`«c:\cos(iy)» «=:=» «h:\cosh y»`, from: { h: ['a', 'b', 't'] }, say: 'That is $\\cosh y$. It grows without bound, so $\\cos z$ is **not** bounded on $\\mathbb{C}$.', eq: ['cos(i*y)', 'cosh(y)'] },
    ],
  },
  {
    id: 'derivative-zn', title: 'The derivative of zⁿ from the limit', family: 'calculus', node: 'derivative',
    blurb: 'The difference quotient, expanded. The same algebra as in real calculus, and $h$ may come in from any direction.',
    vars: { z: 'C', n: 'int' },
    steps: [
      { tex: R`f'(z) «=:=» \lim_{h\to 0}\frac{«a:(z + h)^n» «b:- z^n»}{«h:h»}`, say: 'The definition of the derivative for $f(z) = z^n$. Here $h$ is complex.', eq: ['((z + h)^n - z^n)/h', 'n*z^(n - 1)'], at: { h: 1e-6 }, tol: 1e-4 },
      { tex: R`f'(z) «=:=» \lim_{h\to 0}\frac{«a0:z^n» «a1:+ n z^{n-1}h» «a2:+ h^2(\cdots)» «b:- z^n»}{«h:h»}`, from: { a0: ['a'], a1: ['a'], a2: ['a'] }, say: 'Expand $(z + h)^n$ with the binomial theorem. Only the first two terms matter; the rest all carry $h^2$.' },
      { tex: R`f'(z) «=:=» «L:\lim_{h\to 0}«Q:\frac{«a1:n z^{n-1}h» «a2:+ h^2(\cdots)»}{«h:h»}»»`, cancel: [['a0', 'b']], focus: ['a0', 'b', 'a1'], pair: true, act: R`Cancel $z^n$ with $-z^n$`, eq: ['z^n - z^n', '0'], say: '$z^n$ and $-z^n$ cancel.' },
      { tex: R`f'(z) «=:=» «L:\lim_{h\to 0}«Q:\left(«a1:n z^{n-1}» «a2:+ h(\cdots)»\right)»»`, every: true, focus: ['Q', 'a1', 'a2', 'h'], act: R`Divide every term by $h$`, eq: ['n*z^(n - 1)*0.37/0.37', 'n*z^(n - 1)'], say: 'Every term on top has a factor $h$: divide it out.' },
      { tex: R`f'(z) «=:=» «L:«a1:n z^{n-1}»»`, focus: ['L', 'Q', 'a2'], act: R`Let $h \to 0$: what carries $h$ vanishes`, say: 'Let $h \\to 0$. What still carries an $h$ vanishes, from every direction alike.', eq: ['d(z, z^n)', 'n*z^(n - 1)'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['a', 'b'] }, { sym: 'n', int: true, keys: ['a1'] }],
      presets: [{ z: '1+i', n: '3' }, { z: '2', n: '2' }, { z: 'i', n: '4' }],
      ok: (v) => (v.n.re >= 2 && v.n.re <= 12 ? true : 'Choose n from 2 to 12.'),
      steps: (v, F) => {
        const X = F.X;
        const n = v.n.re;
        const zn = X.pow(v.z, n);
        const d = X.scale(X.pow(v.z, n - 1), n);
        return [
          R`f'(${F.c(v.z)}) «=:=» \lim_{h\to 0}\frac{«a:(${F.c(v.z)} + h)^{${n}}» «b:- ${F.b(v.z)}^{${n}}»}{«h:h»}`,
          R`f'(${F.c(v.z)}) «=:=» \lim_{h\to 0}\frac{«a0:${F.g(zn)}» «a1:${F.t(d)}\,h» «a2:+ h^2(\cdots)» «b:- ${F.p(zn)}»}{«h:h»}`,
          R`f'(${F.c(v.z)}) «=:=» \lim_{h\to 0}\frac{«a1:${F.g(d)}\,h» «a2:+ h^2(\cdots)»}{«h:h»}`,
          R`f'(${F.c(v.z)}) «=:=» \lim_{h\to 0}\left(«a1:${F.g(d)}» «a2:+ h(\cdots)»\right)`,
          R`f'(${F.c(v.z)}) «=:=» «a1:${n}\cdot ${F.b(v.z)}^{${n - 1}} = ${F.c(d)}»`,
        ];
      },
    },
  },
  {
    id: 'cr-two-directions', title: 'Cauchy-Riemann from two directions', family: 'calculus', node: 'cauchy-riemann',
    blurb: 'One limit, approached two ways. The two answers must agree, and that agreement is the Cauchy-Riemann equations.',
    vars: { x: 'real', y: 'real' },
    steps: [
      { tex: R`f'(z) = \lim_{\Delta z\to 0}\frac{f(z + \Delta z) - f(z)}{\Delta z}, \qquad f = «u:u» + i\,«v:v»`, say: 'The derivative is one limit, and $\\Delta z$ may come in from any direction. Split $f$ into real and imaginary parts.' },
      { tex: R`\Delta z = \Delta x:\quad f' = «ux:u_x» + i\,«vx:v_x»`, from: { ux: ['u'], vx: ['v'] }, fresh: true, focus: ['ux', 'vx'], act: 'Come in horizontally', eq: ['d(x, re(exp(x + i*y))) + i*d(x, im(exp(x + i*y)))', 'exp(x + i*y)'], say: 'Come in horizontally. The quotient becomes the partial derivatives in $x$.' },
      { tex: R`\begin{aligned} \Delta z = \Delta x:&\quad f' = «ux:u_x» + i\,«vx:v_x» \\ \Delta z = i\,\Delta y:&\quad f' = \frac{«uy:u_y» + i\,«vy:v_y»}{«ii:i»} \end{aligned}`, fresh: true, focus: ['uy', 'vy', 'ii'], act: 'Come in vertically', eq: ['(d(y, re(exp(x + i*y))) + i*d(y, im(exp(x + i*y))))/i', 'exp(x + i*y)'], say: 'Come in vertically. The top has the partials in $y$, but $\\Delta z = i\\,\\Delta y$ leaves an $i$ underneath.' },
      { tex: R`\begin{aligned} \Delta z = \Delta x:&\quad f' = «ux:u_x» + i\,«vx:v_x» \\ \Delta z = i\,\Delta y:&\quad f' = «vy:v_y» «uy:- i\,u_y» \end{aligned}`, say: 'Divide by $i$, using $\\tfrac1i = -i$: the $i$ on $v_y$ cancels, and $u_y$ picks up $-i$.' },
      { tex: R`«ux:u_x» + i\,«vx:v_x» «=:=» «vy:v_y» «uy:- i\,u_y»`, fresh: true, focus: ['ux', 'vx', 'vy', 'uy'], act: 'One limit: the two answers are equal', eq: ['d(x, re(exp(x + i*y))) + i*d(x, im(exp(x + i*y)))', 'd(y, im(exp(x + i*y))) - i*d(y, re(exp(x + i*y)))'], say: 'The limit is a single number, so the two answers are equal.' },
      { tex: R`«ux:u_x» = «vy:v_y», \qquad «uy:u_y» = «vx:-v_x»`, fresh: true, focus: ['ux', 'vy', 'uy', 'vx'], act: 'Match real with real, imaginary with imaginary', say: 'Match real with real and imaginary with imaginary. These are the Cauchy-Riemann equations.', eq: [['d(x, re(exp(x + i*y)))', 'd(y, im(exp(x + i*y)))'], ['d(y, re(exp(x + i*y)))', '-d(x, im(exp(x + i*y)))'], ['d(x, re((x + i*y)^3))', 'd(y, im((x + i*y)^3))']] },
    ],
  },
  {
    id: 'int-eit', title: 'Integrate e^{it}: split into Re and Im', family: 'calculus', node: 'integral',
    blurb: 'A complex-valued integral in $t$ is two real integrals glued with $i$.',
    vars: {},
    steps: [
      { tex: R`\int_0^{\pi} «e:e^{it}»\,dt`, say: 'A complex function of a real variable $t$.' },
      { tex: R`\int_0^{\pi}\left(«c:\cos t» + i\,«s:\sin t»\right)dt`, from: { c: ['e'], s: ['e'] }, say: 'Euler splits it into a real part and an imaginary part.' },
      { tex: R`\int_0^{\pi} «c:\cos t»\,dt + i\int_0^{\pi} «s:\sin t»\,dt`, say: 'The integral is linear: integrate the two parts separately and keep $i$ outside as a constant.', eq: ['int(t, 0, pi, exp(i*t))', 'int(t, 0, pi, cos(t)) + i*int(t, 0, pi, sin(t))'] },
      { tex: R`\Big[«c:\sin t»\Big]_0^{\pi} + i\,\Big[«s:-\cos t»\Big]_0^{\pi}`, say: 'Two real antiderivatives.' },
      { tex: R`«c:0» + i\cdot«s:2»`, say: '$\\sin\\pi - \\sin 0 = 0$ and $-\\cos\\pi + \\cos 0 = 2$.', eq: ['int(t, 0, pi, exp(i*t))', '2*i'] },
      { tex: R`\left[\frac{e^{it}}{i}\right]_0^{\pi} = \frac{-1 - 1}{i} = «s:2»\,i`, say: 'Check with the other route: an antiderivative, with $i$ treated as a constant. Both routes agree.', eq: ['(exp(i*pi) - exp(0))/i', '2*i'] },
    ],
  },
  {
    id: 'two-pi-i', title: 'The model loop: ∮ dz/(z − z₀) = 2πi', family: 'calculus', node: 'contour',
    blurb: 'Parameterize the circle and everything that depends on the circle cancels.',
    vars: { z0: 'C', r: 'pos' },
    steps: [
      { tex: R`\oint_{|z - z_0| = r}\frac{«dz:dz»}{«zz:z - z_0»}`, say: 'Once counterclockwise round a circle centred at the bad point.' },
      { tex: R`\int_0^{2\pi}\frac{«dz:i\,re^{it}\,dt»}{«zz:re^{it}»}`, say: 'Parameterize: $z = z_0 + re^{it}$, so $z - z_0 = re^{it}$ and $dz = i\\,re^{it}\\,dt$.', eq: ['loop(z, z0, r, 1/(z - z0))', 'int(t, 0, 2*pi, i*r*exp(i*t)/(r*exp(i*t)))'] },
      { tex: R`\int_0^{2\pi}\frac{«i:i»\,«n:re^{it}»\,«dt:dt»}{«zz:re^{it}»}`, from: { i: ['dz'], n: ['dz'], dt: ['dz'] }, say: 'Look at the pieces of $dz$.' },
      { tex: R`\int_0^{2\pi} «i:i»\,«dt:dt»`, cancel: [['n', 'zz']], say: '$re^{it}$ on top meets $re^{it}$ underneath. They cancel: the radius and the angle are both gone.' },
      { tex: R`«i:i»\cdot«two:2\pi»`, from: { two: ['dt'] }, say: 'A constant integrated over an interval of length $2\\pi$.' },
      { tex: R`«two:2\pi»\,«i:i»`, say: 'The answer does not depend on $r$ or on $z_0$: every such loop gives $2\\pi i$.', eq: ['loop(z, z0, r, 1/(z - z0))', '2*pi*i'] },
    ],
  },
  {
    id: 'u-sub', title: 'An antiderivative by substitution', family: 'calculus', node: 'chain-sub',
    blurb: 'For an entire integrand only the endpoints matter. Substitution finds the antiderivative.',
    vars: {},
    steps: [
      { tex: R`\int_{«lo:0»}^{«hi:i»} «z:z»\,e^{«u:z^2»}\,«dz:dz»`, say: 'An entire integrand, so the path from $0$ to $i$ does not matter.', v: 'int(t, 0, 1, (i*t)*exp((i*t)^2)*i)' },
      {
        // The owner's u-substitution, one act per beat: look, name, see what is now wrong, fix each leftover.
        beats: [
          { tex: R`\int_{«lo:0»}^{«hi:i»} «z:z»\,e^{«u:z^2»}\,«dz:dz»`, look: true, focus: ['u'], act: 'Look at the $z^2$ in the exponent', v: 'int(t, 0, 1, (i*t)*exp((i*t)^2)*i)' },
          { tex: R`\int_{«lo:0»}^{«hi:i»} «z:z»\,e^{«u:u»}\,«dz:dz»`, focus: ['u'], stale: ['z', 'dz', 'lo', 'hi'], act: 'Call $z^2$ by the name $u$' },
          { tex: R`\int_{«lo:0»}^{«hi:i»} «z:z»\,e^{«u:u»}\,«dz:dz»`, look: true, focus: ['z', 'dz', 'lo', 'hi'], stale: ['z', 'dz', 'lo', 'hi'], act: 'These still speak in $z$: not true yet' },
          { tex: R`\int_{«lo:0»}^{«hi:i»} «z:z»\,e^{«u:u»}\,«dz:dz»«dd:, \qquad du = 2z\,dz»`, focus: ['dd'], stale: ['z', 'dz', 'lo', 'hi'], act: R`Differentiate $u = z^2$: $du = 2z\,dz$`, eq: ['d(z, z^2)', '2*z'], vars: { z: 'C' } },
          { tex: R`\int_{«lo:0»}^{«hi:i»} «z:z»\,e^{«u:u»}\,«dz:dz»«dd:, \qquad z\,dz = \tfrac12\,du»`, focus: ['dd'], stale: ['z', 'dz', 'lo', 'hi'], act: R`Halve both sides: $z\,dz = \tfrac12\,du$` },
          { tex: R`\int_{«lo:0»}^{«hi:i»} e^{«u:u»}\,«z:z»\,«dz:dz»«dd:, \qquad z\,dz = \tfrac12\,du»`, focus: ['z'], pair: true, stale: ['z', 'dz', 'lo', 'hi'], act: 'Slide $z$ next to $dz$' },
          { tex: R`\int_{«lo:0»}^{«hi:i»} e^{«u:u»}\,«du:\tfrac12\,du»`, focus: ['z', 'dz', 'dd', 'du'], from: { du: ['z', 'dz', 'dd'] }, pair: true, stale: ['lo', 'hi'], act: R`Swap $z\,dz$ for $\tfrac12\,du$` },
        ],
        tex: R`\int_{«lo:0»}^{«hi:-1»} e^{«u:u»}\,«du:\tfrac12\,du»`, focus: ['hi', 'lo'], act: 'The ends move too: $0^2 = 0$, $i^2 = -1$', v: 'int(t, 0, 1, exp(-t)*(-1)/2)', say: 'Substitute $u = z^2$. Then $du = 2z\\,dz$, so $z\\,dz$ becomes $\\tfrac12\\,du$. The ends move too: $0^2 = 0$ and $i^2 = -1$.',
      },
      {
        beats: [
          { tex: R`«du:\tfrac12»«I:\int_{«lo:0»}^{«hi:-1»} e^{«u:u»}\,du»`, focus: ['du'], pair: true, act: R`Take the constant $\tfrac12$ out front`, v: 'int(t, 0, 1, exp(-t)*(-1)/2)' },
        ],
        tex: R`«du:\tfrac12»«I:\Big[e^{«u:u»}\Big]_{«lo:0»}^{«hi:-1»}»`, focus: ['I'], act: 'The antiderivative of $e^u$ is $e^u$', say: 'The antiderivative of $e^u$ is $e^u$.', v: '(exp(-1) - exp(0))/2',
      },
      { tex: R`«du:\tfrac12»\left(«a:e^{-1}» «b:- e^{0}»\right)`, from: { a: ['u'], b: ['u'] }, say: 'Top end minus bottom end.' },
      { tex: R`«du:\tfrac12»\left(«a:\tfrac{1}{e}» «b:- 1»\right)`, say: 'Simplify.', eq: ['int(t, 0, 1, (i*t)*exp((i*t)^2)*i)', '(1/e - 1)/2'] },
    ],
  },
  {
    id: 'ml-bound', title: 'An ML bound', family: 'calculus', node: 'ml',
    blurb: 'Bound the size of the integrand, find the length, multiply. No integration needed.',
    vars: { theta: 'angle' },
    steps: [
      { tex: R`\left|\oint_{|z| = 2}\frac{dz}{z^2 + 1}\right| \le «M:M»\cdot«L:L»`, say: 'The ML inequality: (the most $|f|$ can be on the path) times (the length of the path).' },
      { tex: R`\left|\oint_{|z| = 2}\frac{dz}{z^2 + 1}\right| \le «M:\max_{|z| = 2}\frac{1}{|z^2 + 1|}»\cdot«L:L»`, say: 'First $M$. A fraction is biggest where its bottom is smallest, so the bottom needs a **lower** bound.' },
      { tex: R`\left|\oint_{|z| = 2}\frac{dz}{z^2 + 1}\right| \le «M:\frac{1}{|z|^2 - 1}»\cdot«L:L»`, say: 'Reverse triangle inequality: $|z^2 + 1| \\ge |z|^2 - 1$.', le: ['abs(2*exp(i*theta))^2 - 1', 'abs((2*exp(i*theta))^2 + 1)'] },
      { tex: R`\left|\oint_{|z| = 2}\frac{dz}{z^2 + 1}\right| \le «M:\frac{1}{3}»\cdot«L:L»`, say: 'On the path $|z| = 2$, so the bottom is at least $4 - 1 = 3$.', le: ['abs(1/((2*exp(i*theta))^2 + 1))', '1/3'] },
      { tex: R`\left|\oint_{|z| = 2}\frac{dz}{z^2 + 1}\right| \le «M:\frac{1}{3}»\cdot«L:2\pi\cdot 2»`, say: 'Then $L$: the circumference of a circle of radius 2.' },
      { tex: R`\left|\oint_{|z| = 2}\frac{dz}{z^2 + 1}\right| \le «R:\frac{4\pi}{3}»`, from: { R: ['M', 'L'] }, say: 'Multiply. (The true value is 0, well under the bound: ML only promises a ceiling.)', le: ['abs(loop(z, 0, 2, 1/(z^2 + 1)))', '4*pi/3'] },
    ],
  },
  {
    id: 'cif-apply', title: 'Cauchy’s integral formula, applied', family: 'calculus', node: 'cif',
    blurb: 'Factor, find the one bad point inside, call everything else $f$, and read off $2\\pi i\\,f(z_0)$.',
    vars: {},
    steps: [
      { tex: R`\oint_{|z - 1| = 1}\frac{«e:e^{z}»}{«d:z^2 - 1»}\,dz`, say: 'A closed loop and a fraction: check the bottom for bad points.' },
      { tex: R`\oint_{|z - 1| = 1}\frac{«e:e^{z}»}{«d1:(z - 1)»«d2:(z + 1)»}\,dz`, from: { d1: ['d'], d2: ['d'] }, say: 'Factor the denominator. Bad points: $z = 1$ (the centre, inside) and $z = -1$ (distance 2 from the centre, outside).' },
      { tex: R`\oint_{|z - 1| = 1}\frac{\ \dfrac{«e:e^{z}»}{«d2:z + 1»}\ }{«d1:z - 1»}\,dz`, fresh: true, focus: ['e', 'd1', 'd2'], act: R`Keep only $z - 1$ underneath`, eq: ['(exp(0.3)/(0.3 + 1))/(0.3 - 1)', 'exp(0.3)/((0.3 - 1)*(0.3 + 1))'], say: 'Keep only $z - z_0$ underneath. Everything else moves up and becomes $f(z) = \\dfrac{e^z}{z + 1}$, analytic on and inside the loop.' },
      { tex: R`«tp:2\pi i»\cdot\frac{«e:e^{z}»}{«d2:z + 1»}\,\Bigg|_{«d1:z = 1»}`, fresh: true, focus: ['tp', 'd1'], act: R`Cauchy: the loop gives $2\pi i\,f(1)$`, eq: ['loop(z, 1, 1, exp(z)/(z^2 - 1))', '2*pi*i*exp(1)/(1 + 1)'], say: 'Cauchy’s integral formula: the loop integral is $2\\pi i\\,f(z_0)$. The loop and the $z - 1$ dissolve into "evaluate at $z = 1$".' },
      { tex: R`«tp:2\pi i»\cdot\frac{«e:e^{1}»}{«d2:1 + 1»}`, say: 'Plug in $z_0 = 1$.' },
      { tex: R`«r:\pi i\,e»`, from: { r: ['tp', 'e', 'd2'] }, say: 'Simplify. An integral was computed without integrating.', eq: ['loop(z, 1, 1, exp(z)/(z^2 - 1))', '2*pi*i*exp(1)/(1 + 1)', 'pi*i*e'] },
    ],
  },
];
