// js/morph/lib/series.js — morphs between an infinite sum and a finite function, and the ratio test that says where
// the trade is allowed. The shape of a morph is described at the top of ./base.js.
const R = String.raw;

// One ratio-test morph: term, next term, the flipped term, the regrouped ratio, what is left, the limit, the verdict.
// `lim`: [the ratio, its limit], checked at a large n.
function ratio({ id, title, node, blurb, term, next, flip, groups, left, leftFrom, limit, verdict, eq, lim, lastSay, limitSay }) {
  const big = { at: { n: 1e8 }, tol: 1e-6 };
  return {
    id, title, family: 'series', node, blurb, vars: { z: 'C', n: 'int' },
    steps: [
      { tex: R`\sum_{n} «t:${term}»`, say: 'Name the whole term $\\zeta_n$, with $z$ left in.' },
      {
        beats: [{ tex: R`\left|\frac{\zeta_{n+1}}{\zeta_n}\right| «=:=» \left|«nx:${next}»«fl:\div ${term}»\right|`, from: { nx: 't', fl: 't' }, fresh: true, focus: ['nx', 'fl'], act: 'Next term divided by this term', v: eq[0] }],
        tex: R`\left|\frac{\zeta_{n+1}}{\zeta_n}\right| «=:=» \left|«nx:${next}»«fl:\cdot${flip}»\right|`, focus: ['fl'], act: 'Dividing by a fraction: flip it', v: eq[0], say: 'Next term over this term. Dividing by a fraction multiplies by its inverse: the term flips upside down.' },
      { tex: R`\left|\frac{\zeta_{n+1}}{\zeta_n}\right| «=:=» \left|${groups}\right|`, fresh: true, focus: ['nx', 'fl', 'zt', 'zb', 'ft', 'fb'], act: 'Regroup: powers with powers', v: eq[0], say: 'Regroup: powers with powers, and the rest together.' },
      { tex: R`\left|\frac{\zeta_{n+1}}{\zeta_n}\right| «=:=» ${left}`, from: leftFrom, fresh: true, focus: ['zt', 'zb', 'ft', 'fb', 'az', 'n1'], act: 'Cancel like with like, in both pairs', say: 'Almost everything cancels: $\\dfrac{z^{n+1}}{z^n} = z$. Keep $|z|$.', eq },
      {
        beats: [{ tex: R`L «=:=» \lim_{n\to\infty} ${left}`, fresh: true, focus: ['az', 'n1'], act: R`Let $n \to \infty$`, eq: lim, ...big }],
        tex: R`L «=:=» \lim_{n\to\infty} ${left} «E:= «L:${limit}»»`, focus: ['E'], act: 'Read off the limit', eq: lim, ...big, say: limitSay },
      { tex: verdict, fresh: true, focus: ['L', 'rho'], act: 'Compare L with 1: the radius', eq: lim, ...big, say: lastSay },
    ],
  };
}

export const SERIES = [
  {
    id: 'geo-sum', title: 'The geometric sum: Σ dissolves into 1/(1 − z)', family: 'series', node: 'geometric',
    blurb: 'The trick $S - zS$: multiply by $z$, subtract, and everything in the middle cancels.',
    vars: { z: 'disk', n: 'int' }, let: { S: 'sum(k, 0, n, z^k)' },
    steps: [
      { tex: R`«S:S_n» «=:=» «sig:\sum_{k=0}^{n} z^k»`, say: 'A finite geometric sum: each term is $z$ times the one before.' },
      { tex: R`«S:S_n» «=:=» «t0:1» «t1:+ z» «t2:+ z^2» «d:+ \cdots» «tn:+ z^n»`, from: { t0: ['sig'], t1: ['sig'], t2: ['sig'], d: ['sig'], tn: ['sig'] }, say: 'The $\\Sigma$ is only shorthand. Dissolve it into its terms.' },
      { tex: R`\begin{aligned} «S:S_n» &«=:=» «t0:1» «t1:+ z» «t2:+ z^2» «d:+ \cdots» «tn:+ z^n» \\ «zS:zS_n» &= \phantom{1 +{}} «u1:z» «u2:+ z^2» «ud:+ \cdots» «un:+ z^n» «ul:+ z^{n+1}» \end{aligned}`, from: { zS: 'S', u1: 't0', u2: 't1', ud: 'd', un: 'd', ul: 'tn' }, fresh: true, focus: ['zS', 'u1', 'u2', 'ud', 'un', 'ul'], act: R`Multiply the whole line by $z$`, eq: ['z*S', 'sum(k, 1, n + 1, z^k)'], say: 'Multiply the whole line by $z$: every term slides one place to the right.' },
      { tex: R`«S:S_n» «zS:- zS_n» «=:=» «t0:1» «ul:- z^{n+1}»`, cancel: [['t1', 'u1'], ['t2', 'u2'], ['d', 'ud'], ['tn', 'un']], fresh: true, focus: ['S', 'zS', 't0', 'ul'], act: 'Subtract the lines: the twins cancel', say: 'Subtract the second line from the first. Each middle term meets its twin and they cancel. Only the two ends survive.', eq: ['S - z*S', '1 - z^(n + 1)'] },
      { tex: R`«f:(1 - z)»\,«S:S_n» «=:=» «t0:1» «ul:- z^{n+1}»`, from: { f: ['zS'] }, say: 'Factor $S_n$ out on the left.', eq: ['(1 - z)*S', '1 - z^(n + 1)'] },
      { tex: R`«S:S_n» «=:=» «F:\frac{«t0:1» «ul:- z^{n+1}»}{«f:1 - z»}»`, focus: ['f', 'F'], pair: true, act: R`Divide by $1 - z$: it drops underneath`, say: 'Divide by $1 - z$ (allowed while $z \\ne 1$). The factor crosses and drops underneath.', eq: ['S', '(1 - z^(n + 1))/(1 - z)'] },
      { tex: R`«S:\sum_{k=0}^{\infty} z^k» «=:=» \frac{«t0:1»}{«f:1 - z»} \qquad (|z| < 1)`, fresh: true, focus: ['S', 'ul'], act: R`Let $n \to \infty$: for $|z| < 1$, $z^{n+1} \to 0$`, say: 'Let $n \\to \\infty$. When $|z| < 1$, $z^{n+1} \\to 0$ and fades out. An infinite sum has become one finite fraction.', eq: ['sum(k, 0, 400, z^k)', '1/(1 - z)'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['t1', 'u1'] }, { sym: 'n', int: true, keys: ['tn'] }],
      presets: [{ z: '1/2', n: '4' }, { z: 'i/2', n: '4' }, { z: '-1/3', n: '3' }, { z: '0.9', n: '10' }],
      ok: (v) => (v.n.re < 3 || v.n.re > 40 ? 'Choose n from 3 to 40.' : Math.abs(v.z.re - 1) < 1e-12 && !v.z.im ? 'z = 1 would divide by 0.' : true),
      steps: (v, F) => {
        const X = F.X;
        const { z } = v;
        const n = v.n.re;
        const pw = (k) => X.pow(z, k);
        let S = X.ZERO;
        for (let k = 0; k <= n; k++) S = X.add(S, pw(k));
        const plus = (w) => F.t(w);
        const zp = F.b(z);
        const inside = X.abs(z) < 1;
        return [
          R`«S:S_{${n}}» «=:=» «sig:\sum_{k=0}^{${n}} ${zp}^k»`,
          R`«S:S_{${n}}» «=:=» «t0:1» «t1:${plus(z)}» «t2:${plus(pw(2))}» «d:+ \cdots» «tn:${plus(pw(n))}»`,
          R`\begin{aligned} «S:S_{${n}}» &«=:=» «t0:1» «t1:${plus(z)}» «t2:${plus(pw(2))}» «d:+ \cdots» «tn:${plus(pw(n))}» \\ «zS:${F.p(z)}\,S_{${n}}» &= \phantom{1 +{}} «u1:${F.g(z)}» «u2:${plus(pw(2))}» «ud:+ \cdots» «un:${plus(pw(n))}» «ul:${plus(pw(n + 1))}» \end{aligned}`,
          R`«S:S_{${n}}» «zS:- ${F.p(z)}\,S_{${n}}» «=:=» «t0:1» «ul:- ${F.p(pw(n + 1))}»`,
          R`«f:(${F.c(X.sub(X.ONE, z))})»\,«S:S_{${n}}» «=:=» «t0:1» «ul:- ${F.p(pw(n + 1))}»`,
          R`«S:S_{${n}}» «=:=» \frac{«t0:1» «ul:- ${F.p(pw(n + 1))}»}{«f:${F.c(X.sub(X.ONE, z))}»} «out:= ${F.c(S)}»`,
          inside
            ? R`«S:\sum_{k=0}^{\infty} ${zp}^k» «=:=» \frac{«t0:1»}{«f:${F.c(X.sub(X.ONE, z))}»} «out:= ${F.c(X.inv(X.sub(X.ONE, z)))}»`
            : R`«S:\sum_{k=0}^{\infty} ${zp}^k» \ \text{ diverges: } \ |z| = ${F.n(X.abs(z))} \ge 1`,
        ];
      },
    },
  },
  {
    id: 'geo-expand', title: 'The other way: 1/(1 − z) unfolds into Σ zⁿ', family: 'series', node: 'geometric',
    blurb: 'A finite fraction contains a copy of itself. Unfold it again and again and a power series pours out, as long as $|z| < 1$.',
    vars: { z: 'disk' },
    steps: [
      { tex: R`\frac{1}{1 - z} «=:=» «F:\frac{1}{1 - z}»`, say: 'Start from the function and go the other way: towards a series.' },
      { tex: R`\frac{1}{1 - z} «=:=» «one:1» + «z1:z»\cdot«F:\frac{1}{1 - z}»`, say: 'Because $1 = (1 - z) + z$, the fraction is 1 plus $z$ times **itself**.', eq: ['1/(1 - z)', '1 + z/(1 - z)'] },
      { tex: R`\frac{1}{1 - z} «=:=» «one:1» + «z1:z»«U:\left(«o2:1» + «z2:z»\cdot«F:\frac{1}{1 - z}»\right)»`, from: { o2: 'one', z2: 'z1' }, focus: ['U', 'F'], act: 'Unfold the copy by the same rule', say: 'So the copy inside can be unfolded by the same rule.', eq: ['1/(1 - z)', '1 + z*(1 + z/(1 - z))'] },
      { tex: R`\frac{1}{1 - z} «=:=» «one:1» «z1:+ z» «z2:+ z^2»\cdot«F:\frac{1}{1 - z}»`, from: { z1: ['o2'] }, focus: ['z1', 'U', 'o2', 'z2'], pair: true, act: R`Multiply $z$ into the bracket`, say: 'Multiply out. Two clean terms and a remainder that still holds the fraction.', eq: ['1/(1 - z)', '1 + z + z^2/(1 - z)'] },
      { tex: R`\frac{1}{1 - z} «=:=» «one:1» «z1:+ z» «z2:+ z^2» «d:+ \cdots» «zN:+ z^{N}» + «Rm:z^{N+1}»\cdot«F:\frac{1}{1 - z}»`, say: 'After $N + 1$ rounds: the terms $1$ to $z^N$ and the remainder $\\dfrac{z^{N+1}}{1 - z}$.', eq: ['1/(1 - z)', 'sum(k, 0, 7, z^k) + z^8/(1 - z)'] },
      { tex: R`\frac{1}{1 - z} «=:=» «S:\sum_{n=0}^{\infty} z^n» \qquad (|z| < 1)`, from: { S: ['one', 'z1', 'z2', 'd', 'zN'] }, say: 'For $|z| < 1$ the remainder shrinks to 0 and the terms gather under one $\\Sigma$. For $|z| \\ge 1$ it does not shrink: the unfolding stops being true at the circle.', eq: ['1/(1 - z)', 'sum(n, 0, 400, z^n)'] },
    ],
    sub: {
      vars: [{ sym: 'z', keys: ['z1', 'z2'] }],
      presets: [{ z: '1/2' }, { z: 'i/2' }, { z: '0.9' }, { z: '2' }],
      ok: (v) => (Math.abs(v.z.re - 1) < 1e-12 && !v.z.im ? 'z = 1 would divide by 0.' : true),
      steps: (v, F) => {
        const X = F.X;
        const { z } = v;
        const f = X.inv(X.sub(X.ONE, z));
        const lhs = R`\frac{1}{1 - ${F.p(z)}}`;
        const N = 5;
        const pw = (k) => X.pow(z, k);
        const rem = X.mul(pw(N + 1), f);
        const inside = X.abs(z) < 1;
        return [
          R`${lhs} «=:=» «F:${F.c(f)}»`,
          R`${lhs} «=:=» «one:1» + «z1:${F.p(z)}»\cdot«F:${F.p(f)}»`,
          R`${lhs} «=:=» «one:1» + «z1:${F.p(z)}»\left(«o2:1» + «z2:${F.p(z)}»\cdot«F:${F.p(f)}»\right)`,
          R`${lhs} «=:=» «one:1» «z1:${F.t(z)}» «z2:${F.t(pw(2))}»\cdot«F:${F.p(f)}»`,
          R`${lhs} «=:=» «one:1» «z1:${F.t(z)}» «z2:${F.t(pw(2))}» «d:+ \cdots» «zN:${F.t(pw(N))}» + «Rm:\underbrace{${F.p(rem)}}_{\text{remainder},\ N = ${N}}»`,
          inside
            ? R`${lhs} «=:=» «S:\sum_{n=0}^{\infty} ${F.b(z)}^n» = ${F.c(f)} \qquad (|z| = ${F.n(X.abs(z))} < 1)`
            : R`|z| = ${F.n(X.abs(z))} \ge 1:\quad «S:\text{the remainder does not shrink, so there is no series}»`,
        ];
      },
    },
  },
  ratio({
    id: 'ratio-exp', title: 'Ratio test: Σ zⁿ/n! converges everywhere', node: 'ratio-test',
    blurb: 'Why the series for $e^z$ works for every $z$: the factorial wins against any power.',
    term: R`\frac{z^n}{n!}`, next: R`\frac{z^{n+1}}{(n+1)!}`, flip: R`\frac{n!}{z^n}`,
    groups: R`\frac{«zt:z^{n+1}»}{«zb:z^{n}»}\cdot\frac{«ft:n!»}{«fb:(n+1)!»}`,
    left: R`«az:|z|»\cdot\frac{1}{«n1:n + 1»}`, leftFrom: { az: ['zt', 'zb'], n1: ['ft', 'fb'] },
    limit: '0', limitSay: 'Take $n \\to \\infty$ with $z$ fixed: the bottom grows without bound, so $L = 0$.',
    verdict: R`«L:L = 0 < 1»\ \text{ for every } z \quad\Longrightarrow\quad «rho:\rho = \infty»`,
    lastSay: '$L < 1$ whatever $z$ is: the series converges on the whole plane. That is why $e^z$ is entire, and why this series may be traded for the function everywhere.',
    eq: ['abs(z^(n + 1)/fact(n + 1)*(fact(n)/z^n))', 'abs(z)/(n + 1)'], lim: ['abs(z)/(n + 1)', '0'],
  }),
  ratio({
    id: 'ratio-nzn', title: 'Ratio test: Σ n zⁿ has radius 1', node: 'ratio-test',
    blurb: 'A coefficient that grows like $n$ does not change the radius.',
    term: R`n\,z^n`, next: R`(n+1)\,z^{n+1}`, flip: R`\frac{1}{n\,z^n}`,
    groups: R`\frac{«zt:z^{n+1}»}{«zb:z^{n}»}\cdot\frac{«ft:n + 1»}{«fb:n»}`,
    left: R`«az:|z|»\cdot«n1:\left(1 + \frac{1}{n}\right)»`, leftFrom: { az: ['zt', 'zb'], n1: ['ft', 'fb'] },
    limit: '|z|', limitSay: 'Take $n \\to \\infty$: $\\tfrac1n \\to 0$, so $L = |z|$.',
    verdict: R`«L:L = |z| < 1» \quad\Longrightarrow\quad «rho:\rho = 1»`,
    lastSay: 'Solve $L < 1$: the series converges for $|z| < 1$ and diverges for $|z| > 1$. Inside the disk it equals $\\dfrac{z}{(1 - z)^2}$.',
    eq: ['abs((n + 1)*z^(n + 1)*(1/(n*z^n)))', 'abs(z)*(1 + 1/n)'], lim: ['abs(z)*(1 + 1/n)', 'abs(z)'],
  }),
  ratio({
    id: 'ratio-zn-over-n', title: 'Ratio test: Σ zⁿ/n, and where the test goes silent', node: 'radius',
    blurb: 'Radius 1 again. On the circle itself the ratio test says nothing, and this series shows both behaviours there.',
    term: R`\frac{z^n}{n}`, next: R`\frac{z^{n+1}}{n+1}`, flip: R`\frac{n}{z^n}`,
    groups: R`\frac{«zt:z^{n+1}»}{«zb:z^{n}»}\cdot\frac{«ft:n»}{«fb:n + 1»}`,
    left: R`«az:|z|»\cdot«n1:\frac{n}{n + 1}»`, leftFrom: { az: ['zt', 'zb'], n1: ['ft', 'fb'] },
    limit: '|z|', limitSay: 'Take $n \\to \\infty$: $\\tfrac{n}{n+1} \\to 1$, so $L = |z|$.',
    verdict: R`«L:L = |z| < 1» \ \Longrightarrow\ «rho:\rho = 1», \qquad |z| = 1:\ \text{no verdict}`,
    lastSay: 'Inside $|z| < 1$ the series is the function $-\\operatorname{Log}(1 - z)$. On the circle $L = 1$ and the test stops: at $z = 1$ it is the harmonic series (diverges), at $z = -1$ it converges.',
    eq: ['abs(z^(n + 1)/(n + 1)*(n/z^n))', 'abs(z)*n/(n + 1)'], lim: ['abs(z)*n/(n + 1)', 'abs(z)'],
  }),
  {
    id: 'series-for-reciprocal', title: 'Geometric series in disguise: 1/(z − a) about α', family: 'series', node: 'geometric-disguise',
    blurb: 'Force the shape $\\dfrac{1}{1 - u}$, then unfold it. The radius is the distance from the centre to the bad point.',
    vars: { a: 'C', alpha: 'C', w: 'disk' }, let: { z: 'alpha + w*(a - alpha)' },
    steps: [
      { tex: R`\frac{1}{«z:z» «a:- a»}`, say: 'Wanted: a power series in $(z - \\alpha)$.' },
      { tex: R`\frac{1}{«z:(z - \alpha)» «a:- (a - \alpha)»}`, say: 'Make the centre appear: take $\\alpha$ away from both $z$ and $a$.', eq: ['1/(z - a)', '1/((z - alpha) - (a - alpha))'] },
      { tex: R`\frac{«m:-1»}{«a:a - \alpha»}«G:\cdot\frac{1}{1 - «u:\dfrac{z - \alpha}{a - \alpha}»}»`, from: { u: ['z'] }, say: 'Factor $-(a - \\alpha)$ out of the bottom. What is left is exactly $\\dfrac{1}{1 - u}$.', eq: ['1/(z - a)', '-1/(a - alpha)*(1/(1 - (z - alpha)/(a - alpha)))'] },
      { tex: R`\frac{«m:-1»}{«a:a - \alpha»}\,«G:«S:\sum_{n=0}^{\infty}»\left(«u:\frac{z - \alpha}{a - \alpha}»\right)^{n}»`, focus: ['G', 'u'], act: R`Unfold the geometric series in $u$`, eq: ['1/(1 - 0.4)', 'sum(n, 0, 200, 0.4^n)'], say: 'Unfold the geometric series in $u$. Allowed when $|u| < 1$.' },
      { tex: R`«m:-»«S:\sum_{n=0}^{\infty}»\,\frac{«u:(z - \alpha)^{n}»}{«a:(a - \alpha)^{n+1}»} \qquad |z - \alpha| < |a - \alpha|`, say: 'Tidy up. $|u| < 1$ says $|z - \\alpha| < |a - \\alpha|$: the disk reaches from the centre to the bad point $a$ and no further.', eq: ['1/(z - a)', '-sum(n, 0, 120, (z - alpha)^n/(a - alpha)^(n + 1))'] },
    ],
    sub: {
      vars: [{ sym: 'a' }, { sym: 'alpha', tex: '\\alpha', keys: ['z'] }],
      presets: [{ a: '2', alpha: '0' }, { a: '1', alpha: 'i' }, { a: '3', alpha: '1' }],
      ok: (v) => (F0(v.a, v.alpha) ? 'The centre must not be the bad point.' : true),
      steps: (v, F) => {
        const X = F.X;
        const { a, alpha } = v;
        const d = X.sub(a, alpha);
        const zm = X.eq(alpha, X.ZERO) ? 'z' : `z ${F.m(alpha)}`;
        const zmb = zm === 'z' ? 'z' : `(${zm})`;
        return [
          R`\frac{1}{«z:z» «a:${F.m(a)}»}`,
          R`\frac{1}{«z:${zmb}» «a:${F.m(d)}»}`,
          R`\frac{«m:-1»}{«a:${F.c(d)}»}\cdot\frac{1}{1 - «u:\dfrac{${zm}}{${F.c(d)}}»}`,
          R`\frac{«m:-1»}{«a:${F.c(d)}»}\,«S:\sum_{n=0}^{\infty}»\left(«u:\frac{${zm}}{${F.c(d)}}»\right)^{n}`,
          R`«m:-»«S:\sum_{n=0}^{\infty}»\,\frac{«u:${zmb}^{n}»}{«a:${F.b(d)}^{n+1}»} \qquad |${zm}| < ${F.n(X.abs(d))}`,
        ];
      },
    },
  },
  {
    id: 'term-by-term', title: 'Differentiate a series term by term', family: 'series', node: 'term-by-term',
    blurb: 'Inside the disk of convergence the derivative passes through the $\\Sigma$.',
    vars: { z: 'disk' },
    steps: [
      { tex: R`\frac{1}{1 - z} «=:=» «S:\sum_{n=0}^{\infty}» «t:z^{n}»`, say: 'A function and its series, equal for $|z| < 1$.', eq: ['1/(1 - z)', 'sum(n, 0, 400, z^n)'] },
      { tex: R`«Lh:«D:\frac{d}{dz}»\frac{1}{1 - z}» «=:=» «D2:\frac{d}{dz}»«S:\sum_{n=0}^{\infty}» «t:z^{n}»`, focus: ['Lh', 'D', 'D2'], pair: true, act: 'Differentiate both sides', eq: ['d(z, 1/(1 - z))', 'd(z, 1/(1 - z))'], say: 'Differentiate both sides.' },
      {
        beats: [{ tex: R`«Lh:\frac{1}{(1 - z)^2}» «=:=» «D2:\frac{d}{dz}»«S:\sum_{n=0}^{\infty}» «t:z^{n}»`, focus: ['Lh', 'D'], act: 'Left: the chain rule', eq: ['d(z, 1/(1 - z))', '1/(1 - z)^2'] }],
        tex: R`«Lh:\frac{1}{(1 - z)^2}» «=:=» «S:\sum_{n=0}^{\infty}» «D2:\frac{d}{dz}»«t:z^{n}»`, focus: ['D2', 'S'], act: R`Right: the derivative hops over the $\Sigma$`, say: 'Left: the chain rule. Right: inside the disk the derivative may hop over the $\\Sigma$ and act on each term.', eq: ['d(z, 1/(1 - z))', '1/(1 - z)^2'] },
      {
        beats: [{ tex: R`\frac{1}{(1 - z)^2} «=:=» «S:\sum_{n=0}^{\infty}» «nn:n»\,«t:z^{n-1}»`, from: { nn: ['D2'] }, focus: ['D2', 'nn', 't'], pair: true, act: 'Power rule on each term', eq: ['d(z, z^3)', '3*z^2'] }],
        tex: R`\frac{1}{(1 - z)^2} «=:=» «S:\sum_{n=1}^{\infty}» «nn:n»\,«t:z^{n-1}»`, focus: ['S'], act: R`The $n = 0$ term is 0: start at $n = 1$`, say: 'Power rule on each term: the exponent comes down in front. The $n = 0$ term was constant and is gone. Same radius.', eq: ['1/(1 - z)^2', 'sum(n, 1, 600, n*z^(n - 1))'] },
    ],
  },
  {
    id: 'exp-derivative', title: 'e^z is its own derivative', family: 'series', node: 'exp-series',
    blurb: 'Differentiate the exponential series term by term: a factorial cancels and the same series comes back.',
    vars: { z: 'C' },
    steps: [
      { tex: R`e^{z} «=:=» \sum_{n=0}^{\infty} \frac{«t:z^{n}»}{«f:n!»}`, say: 'The definition of $e^z$: a power series with radius $\\infty$.', eq: ['exp(z)', 'sum(n, 0, 60, z^n/fact(n))'] },
      { tex: R`\frac{d}{dz}e^{z} «=:=» \sum_{n=1}^{\infty} \frac{«nn:n»\,«t:z^{n-1}»}{«f:n!»}`, fresh: true, focus: ['nn', 't', 'f'], act: 'Differentiate both sides, term by term', eq: ['d(z, exp(z))', 'sum(n, 1, 60, n*z^(n - 1)/fact(n))'], say: 'Differentiate term by term: $n$ comes down, the power drops by one.' },
      { tex: R`\frac{d}{dz}e^{z} «=:=» \sum_{n=1}^{\infty} \frac{«nn:n»\,«t:z^{n-1}»}{«f:n\cdot»«f2:(n-1)!»}`, from: { f2: 'f' }, say: 'Open the factorial by one step: $n! = n\\cdot(n-1)!$.' },
      { tex: R`\frac{d}{dz}e^{z} «=:=» \sum_{«N:n=1»}^{\infty} \frac{«t:z^{n-1}»}{«f2:(n-1)!»}`, cancel: [['nn', 'f']], focus: ['nn', 'f'], pair: true, act: R`The $n$ on top cancels the $n$ below`, say: 'The $n$ on top meets the $n$ underneath. They cancel.', eq: ['sum(n, 1, 60, n*z^(n - 1)/fact(n))', 'sum(n, 1, 60, z^(n - 1)/fact(n - 1))'] },
      {
        beats: [{ tex: R`\frac{d}{dz}e^{z} «=:=» \sum_{«N:m=0»}^{\infty} \frac{«t:z^{m}»}{«f2:m!»}`, every: true, focus: ['N', 't', 'f2'], act: R`Rename $m = n - 1$`, eq: ['sum(n, 1, 60, z^(n - 1)/fact(n - 1))', 'sum(m, 0, 59, z^m/fact(m))'] }],
        tex: R`\frac{d}{dz}e^{z} «=:=» \sum_{«N:m=0»}^{\infty} \frac{«t:z^{m}»}{«f2:m!»} «E:= e^{z}»`, focus: ['E'], act: 'It is the series we started with', say: 'Rename $m = n - 1$. It is the series we started with.', eq: ['d(z, exp(z))', 'exp(z)'] },
    ],
  },
  {
    id: 'euler-series', title: 'Euler’s formula from the exponential series', family: 'periodic', node: 'euler',
    blurb: 'Feed $i\\theta$ into the series for $e^z$. The powers of $i$ sort the terms into a cosine and a sine.',
    vars: { theta: 'angle' },
    steps: [
      { tex: R`e^{i\theta} «=:=» «S:\sum_{n=0}^{\infty} \frac{(i\theta)^n}{n!}»`, say: 'Put $z = i\\theta$ into the series for $e^z$.', eq: ['exp(i*theta)', 'sum(n, 0, 60, (i*theta)^n/fact(n))'] },
      { tex: R`e^{i\theta} «=:=» «t0:1» «t1:+ i\theta» «t2:+ \frac{(i\theta)^2}{2!}» «t3:+ \frac{(i\theta)^3}{3!}» «t4:+ \frac{(i\theta)^4}{4!}» «t5:+ \frac{(i\theta)^5}{5!}» + \cdots`, from: { t0: ['S'], t1: ['S'], t2: ['S'], t3: ['S'], t4: ['S'], t5: ['S'] }, say: 'Dissolve the $\\Sigma$ into its first terms.' },
      { tex: R`e^{i\theta} «=:=» «t0:1» «t1:+ i\theta» «t2:- \frac{\theta^2}{2!}» «t3:- i\frac{\theta^3}{3!}» «t4:+ \frac{\theta^4}{4!}» «t5:+ i\frac{\theta^5}{5!}» + \cdots`, every: true, focus: ['t2', 't3', 't4', 't5'], act: R`Powers of $i$: a cycle of four`, say: 'The powers of $i$ go round a cycle of four: $i^2 = -1$, $i^3 = -i$, $i^4 = 1$, $i^5 = i$.', eq: [['(i*theta)^2/fact(2)', '-theta^2/fact(2)'], ['(i*theta)^3/fact(3)', '-i*theta^3/fact(3)'], ['(i*theta)^4/fact(4)', 'theta^4/fact(4)'], ['(i*theta)^5/fact(5)', 'i*theta^5/fact(5)']] },
      { tex: R`\begin{aligned} e^{i\theta} «=:=»\ &\left(«t0:1» «t2:- \frac{\theta^2}{2!}» «t4:+ \frac{\theta^4}{4!}» - \cdots\right) \\ &+ i\left(«t1:\theta» «t3:- \frac{\theta^3}{3!}» «t5:+ \frac{\theta^5}{5!}» - \cdots\right) \end{aligned}`, fresh: true, focus: ['t0', 't1', 't2', 't3', 't4', 't5'], act: R`Sort: terms without $i$, then $i$ times the rest`, eq: ['sum(n, 0, 60, (i*theta)^n/fact(n))', 'sum(k, 0, 30, (-1)^k*theta^(2*k)/fact(2*k)) + i*sum(k, 0, 30, (-1)^k*theta^(2*k + 1)/fact(2*k + 1))'], say: 'Sort them. Even powers are real. Odd powers each carry one $i$: pull it out.' },
      { tex: R`e^{i\theta} «=:=» «C:\cos\theta» + i\,«Sn:\sin\theta»`, fresh: true, focus: ['C', 'Sn'], act: 'Each bracket is a series you know', from: { C: ['t0', 't2', 't4'], Sn: ['t1', 't3', 't5'] }, say: 'Each bracket is a series you know: the first is $\\cos\\theta$, the second is $\\sin\\theta$. Two infinite sums have become two functions.', eq: [['exp(i*theta)', 'cos(theta) + i*sin(theta)'], ['cos(theta)', 'sum(k, 0, 30, (-1)^k*theta^(2*k)/fact(2*k))'], ['sin(theta)', 'sum(k, 0, 30, (-1)^k*theta^(2*k + 1)/fact(2*k + 1))']] },
    ],
    sub: {
      vars: [{ sym: 'theta', tex: '\\theta', real: true, keys: ['t1'] }],
      presets: [{ theta: 'pi' }, { theta: 'pi/2' }, { theta: '1' }, { theta: 'pi/3' }],
      ok: (v) => (Math.abs(v.theta.re) <= 7 ? true : 'Keep θ between -7 and 7.'),
      steps: (v, F) => {
        const X = F.X;
        const th = v.theta.re;
        const t = F.angp(th);
        const fact = [1, 1, 2, 6, 24, 120];
        const term = (k) => X.scale(X.pow(X.C(0, th), k), 1 / fact[k]);
        const sg = (w, first) => { const s = F.c(w); return first ? s : s.startsWith('-') ? `- ${s.slice(1)}` : `+ ${s}`; };
        const real = (k, first) => { const x = term(k).re; return first ? F.n(x) : F.s(x); };
        const imag = (k, first) => { const x = term(k).im; return first ? F.n(x) : F.s(x); };
        const lhs = R`e^{\,i\,${t}}`;
        return [
          R`${lhs} «=:=» «S:\sum_{n=0}^{\infty} \frac{(i\,${t})^n}{n!}»`,
          R`${lhs} «=:=» «t0:1» «t1:+ i\,${t}» «t2:+ \frac{(i\,${t})^2}{2!}» «t3:+ \frac{(i\,${t})^3}{3!}» «t4:+ \frac{(i\,${t})^4}{4!}» «t5:+ \frac{(i\,${t})^5}{5!}» + \cdots`,
          R`${lhs} «=:=» «t0:1» «t1:${sg(term(1))}» «t2:${sg(term(2))}» «t3:${sg(term(3))}» «t4:${sg(term(4))}» «t5:${sg(term(5))}» + \cdots`,
          R`\begin{aligned} ${lhs} «=:=»\ &\left(«t0:1» «t2:${real(2)}» «t4:${real(4)}» - \cdots\right) \\ &+ i\left(«t1:${imag(1, true)}» «t3:${imag(3)}» «t5:${imag(5)}» ${th < 0 ? '+' : '-'} \cdots\right) \end{aligned}`,
          R`${lhs} «=:=» «C:\cos ${t}» + i\,«Sn:\sin ${t}» «out:= ${F.c(X.expi(th))}»`,
        ];
      },
    },
  },
];
function F0(a, b) { return Math.abs(a.re - b.re) < 1e-12 && Math.abs(a.im - b.im) < 1e-12; }
