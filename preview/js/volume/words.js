// js/volume/words.js: the plain lines under "Two Planes, One Volume". Pure: strings in the site's Rich format
// ($TeX$ and **bold**), built from the function, the path and a few measured facts. No DOM.

const T = String.raw;
const num = (x, d = 2) => {
  if (!Number.isFinite(x)) return '∞';
  const s = (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace(/\.?0+$/, '');
  return (s === '-0' ? '0' : s).replace('-', '−');
};
const tnum = (x, d = 2) => num(x, d).replace('−', '-');

/** What the function does, in one or two sentences. */
export const ABOUT = Object.freeze({
  sq: T`$z^2$ squares the length and doubles the angle. Rays near 0 lean inward, rays outside the unit circle lean outward, and every ray turns its point to twice its angle.`,
  cube: T`$z^3$ cubes the length and triples the angle, so the rays twist more than they do for $z^2$.`,
  recip: T`$1/z$ turns a length $r$ into $1/r$ and an angle $\theta$ into $-\theta$: points inside the unit circle are thrown outside, and the upper half lands on the lower half. The point 0 has no ray, because $1/0$ is not on any map.`,
  exp: T`$e^z = e^x(\cos y + i\sin y)$: $x$ sets the length of $w$ and $y$ is its angle. Moving $z$ sideways slides $w$ along a ray from 0; moving $z$ up turns $w$ around 0.`,
  log: T`$\operatorname{Log} z = \ln|z| + i\operatorname{Arg} z$ undoes $e^z$: the length of $z$ becomes the $u$ of $w$ and its angle becomes the $v$. Because $-\pi < \operatorname{Arg} z \le \pi$, every image lies in the strip between the two dashed lines, and $\operatorname{Log}$ jumps by $2\pi i$ across the seam.`,
  sqrt: T`Every $z \ne 0$ has two square roots, so it sends up **two rays**. The bold ray ends at the principal root $\sqrt z$ (half of $\operatorname{Arg} z$, so it stays in the right half of the $w$-plane); the pale ray ends at the other root, $-\sqrt z$.`,
  sin: T`$\sin z = \sin x\cosh y + i\cos x\sinh y$. On the real axis it is the sine you know, folding the axis onto $[-1, 1]$; off the axis $\cosh y$ and $\sinh y$ stretch it.`,
  mobius: T`$\dfrac{z-1}{z+1}$ sends 1 to 0 and has a pole at $-1$. It maps the right half-plane onto the inside of the unit circle, and circles and lines to circles and lines.`,
  jouk: T`$z + \dfrac1z$ adds each point to its reciprocal. Outside the unit circle $1/z$ is small, so the rays are nearly upright; on the unit circle $1/z = \bar z$ and the image is real.`,
  custom: T`Your own formula. The seams and poles drawn on the $z$-plane are found numerically: a seam is where the value jumps as $z$ crosses it.`,
});

const SPECIFIC = {
  'sq:circle': (p) => T`Every point of the circle sends one ray up. The rays twist, so the image circle, of radius $${tnum(p * p)}$, is wrapped **twice**: $z^2$ doubles angles.`,
  'sq:ray': () => T`A ray from 0 at angle $\theta$ lands on the ray at angle $2\theta$. Turn the angle slider: the image turns twice as fast.`,
  'sq:vline': (p) => (Math.abs(p) < 1e-9 ? T`The imaginary axis is folded onto the negative real axis: $(iy)^2 = -y^2$.` : T`The vertical line $x = ${tnum(p)}$ bends into a parabola that opens to the left: $u = ${tnum(p * p)} - y^2$, $v = ${tnum(2 * p)}y$.`),
  'sq:hline': (p) => (Math.abs(p) < 1e-9 ? T`The real axis is folded onto the positive real axis: $x$ and $-x$ have the same square, so their two rays meet.` : T`The horizontal line $y = ${tnum(p)}$ bends into a parabola that opens to the right: $u = x^2 - ${tnum(p * p)}$.`),
  'sq:square': () => T`Straight sides land as arcs of parabolas (the two sides on the axes stay straight), and the corners away from 0 keep their right angles. At 0 the right angle doubles to a straight line.`,
  'sq:grid': () => T`The square grid lands as two families of parabolas that still cross at right angles, except at 0, where the angle doubles.`,
  'sq:spiral': () => T`The spiral turns twice as often and grows as the square of its radius.`,
  'cube:circle': (p) => T`The image circle, of radius $${tnum(p * p * p)}$, is wrapped **three times**: $z^3$ triples angles, so the curtain twists three times round.`,
  'cube:ray': () => T`A ray at angle $\theta$ lands on the ray at angle $3\theta$.`,
  'cube:grid': () => T`The grid lines still cross at right angles away from 0. At 0 the angle between them triples.`,
  'recip:circle': (p) => T`The circle of radius $${tnum(p)}$ lands on the circle of radius $${tnum(1 / p)}$, and the image runs **clockwise**: $1/z$ turns the angle $\theta$ into $-\theta$.`,
  'recip:vline': (p) => (Math.abs(p) < 1e-9 ? T`The imaginary axis lands on itself, upside down, and breaks where it passes the pole.` : T`The line $x = ${tnum(p)}$ lands on a **circle through 0** with centre $${tnum(1 / (2 * p))}$: the two far ends of the line both lean in toward 0.`),
  'recip:hline': (p) => (Math.abs(p) < 1e-9 ? T`The real axis lands on itself, with the inside and outside of $\pm 1$ swapped, and breaks at the pole.` : T`The line $y = ${tnum(p)}$ lands on a circle through 0 with centre $${tnum(-1 / (2 * p))}i$.`),
  'recip:ray': () => T`A ray at angle $\theta$ lands on the ray at angle $-\theta$, run backwards: far points come in close, near points fly out.`,
  'recip:grid': () => T`Every grid line that misses 0 becomes an arc of a circle through 0, and the arcs still cross at right angles.`,
  'exp:vline': (p) => T`The vertical line $x = ${tnum(p)}$ wraps onto the circle of radius $e^{${tnum(p)}} \approx ${tnum(Math.exp(p))}$. Every $2\pi$ of height is one more lap, so the curtain winds like a screw.`,
  'exp:hline': (p) => T`The horizontal line $y = ${tnum(p)}$ lands on the open ray from 0 at angle $${tnum(p)}$ radians. The left end crowds toward 0 and the right end races away.`,
  'exp:grid': () => T`The Cartesian grid lands as a polar grid: vertical lines become circles, horizontal lines become rays.`,
  'exp:square': () => T`The square lands as a piece of a ring: its vertical sides become arcs and its horizontal sides become pieces of rays.`,
  'exp:circle': () => T`The image never goes around 0, because $e^z$ is never 0.`,
  'log:circle': (p) => T`The circle lands on a vertical segment at $u = \ln ${tnum(p)} \approx ${tnum(Math.log(p))}$. Where the circle crosses the seam, the image **jumps** from the top of the strip to the bottom.`,
  'log:ray': (p) => T`A ray at angle $\theta$ lands on the horizontal line $v = \theta$${Math.abs(Math.abs(p) - 180) < 0.5 ? T` (here the ray lies along the seam, where $\operatorname{Arg} z = \pi$)` : ''}.`,
  'log:grid': () => T`The grid is cut along the seam: the two sides of the negative real axis land far apart, one near $v = \pi$ and the other near $v = -\pi$.`,
  'log:spiral': () => T`Each time the spiral crosses the seam the image drops by $2\pi$ and starts again a little further right.`,
  'sqrt:circle': () => T`The principal root only draws a **half circle** (angles are halved) and jumps at the seam. The other root draws the other half. The two rays together close the circle: neither root alone can go all the way round 0.`,
  'sqrt:ray': () => T`A ray at angle $\theta$ lands on the two rays at angles $\theta/2$ and $\theta/2 + \pi$.`,
  'sqrt:grid': () => T`The grid is cut along the seam. Its principal image fills part of the right half-plane; the pale copy is the same picture turned half a turn.`,
  'sqrt:spiral': () => T`Each time the spiral crosses the seam, the two roots swap places: the bold ray jumps to where the pale ray was.`,
  'sin:hline': (p) => (Math.abs(p) < 1e-9 ? T`The real axis is folded back and forth onto $[-1, 1]$: the rays lean left, then right, then left again.` : T`The horizontal line $y = ${tnum(p)}$ lands on an **ellipse** with half-axes $\cosh ${tnum(p)} \approx ${tnum(Math.cosh(p))}$ and $|\sinh ${tnum(p)}| \approx ${tnum(Math.abs(Math.sinh(p)))}$, once round for every $2\pi$ of $x$.`),
  'sin:vline': (p) => (Math.abs(p) < 1e-9 ? T`The imaginary axis lands on itself: $\sin(iy) = i\sinh y$, so the far ends race away.` : T`A vertical line lands on one branch of a hyperbola with foci $\pm 1$.`),
  'sin:grid': () => T`Horizontal lines become ellipses and vertical lines become hyperbolas, all with foci $\pm 1$, still crossing at right angles.`,
  'mobius:vline': (p) => (Math.abs(p + 1) < 1e-9 ? T`This line passes through the pole $-1$, so its image is a straight line too: $\operatorname{Re} w = 1$.` : Math.abs(p) < 1e-9 ? T`The imaginary axis lands on the **unit circle**: every point $iy$ is as far from 1 as from $-1$, so $|w| = 1$.` : T`A vertical line lands on a circle through $w = 1$ (the image of the point at infinity).`),
  'mobius:circle': (p) => (Math.abs(p - 1) < 0.026 ? T`The unit circle passes through the pole $-1$, so its image is a whole straight line: the imaginary axis.` : T`A circle that misses the pole lands on a circle.`),
  'mobius:hline': (p) => (Math.abs(p) < 1e-9 ? T`The real axis lands on itself, and breaks where it passes the pole $-1$.` : T`A horizontal line lands on a circle through $w = 1$.`),
  'mobius:grid': () => T`Every line of the grid becomes an arc of a circle (or a line) through $w = 1$, the image of the point at infinity.`,
  'jouk:circle': (p) => (Math.abs(p - 1) < 0.026 ? T`The unit circle is flattened onto the segment $[-2, 2]$, covered twice: $z$ and $\bar z$ have the same image.` : T`The circle of radius $${tnum(p)}$ lands on an **ellipse** with half-axes $${tnum(p + 1 / p)}$ and $${tnum(Math.abs(p - 1 / p))}$${p < 1 ? ', run clockwise' : ''}.`),
  'jouk:ray': () => T`A ray from 0 lands on half of a hyperbola with foci $\pm 2$.`,
};

/**
 * The lines for the current picture. facts: { kind, p, winds (number | null), breaks, closed, fastest: { z, stretch } | null,
 * off (the image leaves the window), values }.
 */
export function describe(fnId, facts) {
  const lines = [];
  const f = facts || {};
  if (f.region) {
    const name = { patch: 'patch', disk: 'disk', annulus: 'ring' }[f.kind] || 'region';
    lines.push(`Every sample point of the ${name} sends one ray up to its image, and a small disc with a spoke rides each ray. Press Pulse to watch them fly.`);
    lines.push(T`On the way up a disc turns by the angle of $f'(z)$ and grows by $|f'(z)|$. So the landed discs show what $f$ does near each point: where they are larger the map stretches, and their spokes show how far it turns.`);
    if (f.multi) lines.push('This function has two values, so every point sends two rays. The paler discs belong to the second value.');
    if (f.off) lines.push('Part of the image is outside the window: those rays leave through the side of the box.');
  } else if (f.kind && f.kind !== 'none') {
    const own = f.offCentre ? null : SPECIFIC[fnId + ':' + f.kind];
    if (own) lines.push(own(f.p));
    else if (f.kind === 'sketch') lines.push('Your path sends up one ray from every point. The top edge of the curtain is its image.');
    else if (f.kind === 'contour') lines.push(T`Your path lies on the $z$-plane and its image on the $w$-plane. Walk along it: at every small step $\Delta z$ the box adds the arrow $f(z)\,\Delta z$, and where the walk ends is $\int f\,dz$. Around a closed loop that is $2\pi i$ times the sum of the residues inside.`);
    else if (f.kind === 'lab') lines.push('The shapes you drew in the Mapping Lab, each point with its ray.');
    else if (f.kind === 'grid') lines.push('Every point of the grid rides its own ray up to the $w$-plane. Press Pulse to watch it lift.');
    else lines.push('Every point of the path sends one ray up. The curtain is the surface the rays sweep, and its top edge is the image path.');
    if (f.closed && Number.isInteger(f.winds) && !own) {
      lines.push(f.winds === 0 ? 'The image does not go around 0.' : `The image goes around 0 ${f.winds === 1 || f.winds === -1 ? 'once' : Math.abs(f.winds) + ' times'}, ${f.winds > 0 ? 'counterclockwise' : 'clockwise'}.`);
    }
    if (f.breaks > 0 && fnId !== 'sqrt' && fnId !== 'log' && f.kind !== 'grid' && f.kind !== 'lab') {
      lines.push(`The image breaks in ${f.breaks === 1 ? 'one place' : f.breaks + ' places'}: there the function jumps across a seam or runs off the map at a pole.`);
    }
    if (f.fastest && Number.isFinite(f.fastest.stretch) && f.kind !== 'grid') {
      lines.push(T`The image runs fastest where the path passes $z \approx ${tex(f.fastest.z)}$: there it moves about $${tnum(f.fastest.stretch)}$ times as fast as $z$ (that factor is $|f'(z)|$).`);
    }
    if (f.off) lines.push('Part of the image is outside the window: those rays leave through the side of the box.');
  } else {
    lines.push('Drag the green point: its ray shows where the function sends it. Pick a path or a region to see many rays at once.');
  }
  return lines;
}

/**
 * The lines about the marked points. marks: { singular: [{ kind, order }], critical: [...] } as the stage found them.
 */
export function describeMarks(marks) {
  const lines = [];
  const m = marks || {}, sing = m.singular || [], crit = m.critical || [];
  const poles = sing.filter((q) => q.kind === 'pole'), high = poles.filter((q) => q.order > 1);
  if (sing.some((q) => q.kind === 'essential')) {
    lines.push(T`The ring inside a broken ring marks an **essential singularity**. It is not a pole: near it $f$ is huge in some directions and tiny in others, so nearby rays point all over the plane.`);
  }
  if (high.length) lines.push(T`A pole of order $m$ is where $|f|$ grows like $1/r^m$ as you come within $r$ of it. The label gives $m$.`);
  if (sing.some((q) => q.kind === 'removable')) lines.push('The grey ring marks a hole: the formula has no value there, but the function stays bounded around it.');
  if (crit.length) {
    lines.push(T`${crit.length === 1 ? 'The diamond marks the point' : 'The diamonds mark the points'} where $f'(z) = 0$. There a small disc is squashed to nothing, and the map does not keep angles.`);
  }
  return lines;
}

/** What the derivative does to the disc around z, in a few words. d: f'(z) with ok, or null. */
export function frameWords(d) {
  if (!d) return { main: 'no derivative here', sub: 'f has no value around this point' };
  if (!d.ok) return { main: 'no derivative here', sub: 'f is not complex-differentiable at this point (a seam, or a function like conj z)' };
  const size = Math.hypot(d.re, d.im);
  if (size < 1e-6) return { main: '0', sub: 'a critical point: the disc is squashed to nothing' };
  const turn = Math.atan2(d.im, d.re) * 180 / Math.PI;
  return { main: null, sub: `turns the disc by ${num(turn, 1)}° and ${size >= 1 ? 'stretches' : 'shrinks'} it × ${num(size, 2)}` };
}

function tex(z) {
  const re = tnum(z.re), im = tnum(Math.abs(z.im));
  if (im === '0') return re;
  const i = im === '1' ? 'i' : im + 'i';
  if (re === '0') return (z.im < 0 ? '-' : '') + i;
  return `${re} ${z.im < 0 ? '-' : '+'} ${i}`;
}

export const RAY_LINE = 'Each ray is the straight line from a point z on the lower plane to f(z) on the upper plane. Both planes have the same scale, so a ray that stands upright marks a point the function leaves where it is. At height t the ray is at (1 − t) z + t f(z).';
export { num };
