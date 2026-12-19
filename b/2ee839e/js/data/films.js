// js/data/films.js — the short animations a place carries. Pure data: no DOM, no imports, no side effects.
//
// A film is a page in films/: one paused GSAP timeline on window.__tl. The page has no play button of
// its own. The Watch panel (js/core/media.js) owns the clock and loads the page only when the student
// opens it. Every number on a film is computed by the page.
//
// `station` is the place that carries the film (a registry id). `links` are places where the same move
// shows up again: [hash, label]. Every hash is a station in js/registry.js. `params` are sent to the page
// once it loads. `choices` are the numbers the student can swap in: one chip each. `start` is the chip
// that is pressed first (0 when it is left out).

export const FILMS = Object.freeze([
  Object.freeze({
    id: 'multiply',
    station: 'arithmetic',
    src: 'films/film-multiply.html',
    title: 'Multiply: turn, then stretch',
    seconds: 10,
    lede: 'The arrow to z turns by the angle of w, then stretches by the length of w, and lands on zw. Lengths multiply and angles add.',
    choices: Object.freeze({
      label: 'Numbers',
      options: Object.freeze([
        Object.freeze({ label: '(√3 + i)(1 + i)', params: Object.freeze({}) }),
        Object.freeze({ label: '(3 − 2i)(−1 + 4i)', params: Object.freeze({ z1re: 3, z1im: -2, z2re: -1, z2im: 4 }) }),
      ]),
    }),
    links: Object.freeze([
      Object.freeze(['#addresses', 'The two addresses: why multiplying is easy in polar']),
      Object.freeze(['#roots', 'Roots: divide that angle by n']),
      Object.freeze(['#powers', 'Powers: the same turn and stretch, n times']),
    ]),
  }),
  Object.freeze({
    id: 'unity',
    station: 'roots',
    src: 'films/film-unity.html',
    title: 'Roots of unity: divide the staircase by n',
    seconds: 11.6,
    lede: 'The angles of 1 are 0, 2π, 4π, and so on. Divide each step by n. Steps 0 through n − 1 are n different points, and step n lands on step 0.',
    choices: Object.freeze({
      label: 'n',
      start: 2,
      options: Object.freeze([
        Object.freeze({ label: 'n = 3', params: Object.freeze({ n: 3 }) }),
        Object.freeze({ label: 'n = 4', params: Object.freeze({ n: 4 }) }),
        Object.freeze({ label: 'n = 5', params: Object.freeze({ n: 5 }) }),
        Object.freeze({ label: 'n = 6', params: Object.freeze({ n: 6 }) }),
      ]),
    }),
    links: Object.freeze([
      Object.freeze(['#arithmetic', 'Multiply: the turn this divide reverses']),
      Object.freeze(['#staircase', 'The staircase: every name of one angle']),
      Object.freeze(['#powers', 'Powers: each root, raised to n, turns back to 1']),
    ]),
  }),
  Object.freeze({
    id: 'seam',
    station: 'staircase',
    src: 'films/film-seam.html',
    title: 'Arg jumps at the seam',
    seconds: 8,
    lede: 'Walk once around 0. The point is smooth. Arg z jumps by a full turn when the walk crosses the seam.',
    params: Object.freeze({ step: 0.02 }),
    links: Object.freeze([
      Object.freeze(['#addresses', 'The two addresses of the same point']),
      Object.freeze(['#branches', 'The branch cut is this seam']),
      Object.freeze(['#roots', 'Roots: divide that turn by n']),
    ]),
  }),
  Object.freeze({
    id: 'approach',
    station: 'limits',
    src: 'films/film-approach.html',
    title: 'Every direction must agree',
    seconds: 8,
    lede: 'Walk toward 0 along one path. g(z) = z² / |z|². A straight arrival locks g(z) to one direction. The spiral keeps turning, so the values never settle.',
    choices: Object.freeze({
      label: 'Path',
      options: Object.freeze([
        Object.freeze({ label: 'Line y = x', params: Object.freeze({ path: 'line', m: 1 }) }),
        Object.freeze({ label: 'Imaginary axis', params: Object.freeze({ path: 'vertical' }) }),
        Object.freeze({ label: 'Parabola y = x²', params: Object.freeze({ path: 'parabola' }) }),
        Object.freeze({ label: 'Spiral', params: Object.freeze({ path: 'spiral' }) }),
      ]),
    }),
    links: Object.freeze([
      Object.freeze(['#derivative', 'The derivative asks this of the difference quotient']),
      Object.freeze(['#curves', 'A path is a walk in t']),
      Object.freeze(['#staircase', 'Arg is what the spiral refuses to settle']),
    ]),
  }),
  Object.freeze({
    id: 'settle',
    station: 'sequences',
    src: 'films/film-settle.html',
    title: 'The terms land, or they do not',
    seconds: 8,
    lede: 'The terms of zⁿ, one at a time. Inside the unit circle they settle at 0. On the circle they stay. Outside, they leave.',
    choices: Object.freeze({
      label: 'z',
      options: Object.freeze([
        Object.freeze({ label: 'Inside: 0.5 + 0.25i', params: Object.freeze({ re: 0.5, im: 0.25 }) }),
        Object.freeze({ label: 'On: 0.6 + 0.8i', params: Object.freeze({ re: 0.6, im: 0.8 }) }),
        Object.freeze({ label: 'Outside: 0.75 + 0.7i', params: Object.freeze({ re: 0.75, im: 0.7 }) }),
      ]),
    }),
    links: Object.freeze([
      Object.freeze(['#series', 'Series: the terms must settle before the sum can']),
      Object.freeze(['#powers', 'Test 1, Powers: one more turn and stretch']),
    ]),
  }),
]);

export function filmsFor(stationId) {
  return FILMS.filter((f) => f.station === stationId);
}

export function filmById(id) {
  return FILMS.find((f) => f.id === id) || null;
}
