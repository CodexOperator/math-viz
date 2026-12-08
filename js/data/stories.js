// js/data/stories.js — the stories: silent animations with words, one per place that had a narrated video.
// Pure data: no DOM, no imports, no side effects.
//
// A story is a list of chapters. Each chapter is one scene (js/motion/story-scenes.js), a pure function of time, and
// the words for it. The words are the narration of the old video (its script is media/narration/<id>.vtt), with the
// spoken filler trimmed so it reads well. The meaning is the course's: nothing is added or changed.
//
//   station   the place that carries the story (a registry id)
//   chapters  [{ scene, title, cues, text, trimmed }]
//     cues     the caption cues of the script this chapter covers (tools/check-stories.mjs checks that every content
//              word of those cues is in `text`, or listed in `trimmed`)
//     text     the words. {name} is a number the scene computes from its numbers (scene.facts); with the story's own
//              numbers it reads as the script did. Marks: x_y is x with y below (u_x), ′ is prime.
//     trimmed  spoken words left out on purpose (filler, or a word the picture now says)
//
// The js/core/media.js "Watch" fold shows a story; js/motion/story.js plays it.

export const STORIES = Object.freeze([
  Object.freeze({
    id: 'two-addresses',
    station: 'addresses',
    title: 'One point, two addresses',
    summary: 'One dot, −1 + i√3, reached two ways: a slide in Cartesian and a turn and stretch in polar. Adding is easy in one address and multiplying in the other.',
    chapters: Object.freeze([
      { scene: 'ta-dot', title: 'One dot', cues: [1],
        text: 'This is one dot: the complex number {z}. It is a single place in the plane, and it never moves. What changes is how we tell someone where it is. There are two ways to give its address, and the whole test comes down to choosing between them.' },
      { scene: 'ta-cart', title: 'The Cartesian address', cues: [2],
        text: 'The Cartesian address says where the dot sits. Start at zero. Slide {xmove}, then {ymove}. That is x = {x} and y = {y}. Two numbers, and the dot is found. Everything Cartesian is blue: the drop lines, the axes, the grid.' },
      { scene: 'ta-polar', title: 'The polar address', cues: [3],
        text: 'The polar address says how to make the dot. Take the number one, turn it {deg}°, then stretch it to length {r}. That is the angle θ = {thetaPi}, and the length r = {r}. Everything polar is orange: the ray, the arc, the circles.' },
      { scene: 'ta-both', title: 'Both at once', cues: [4],
        text: 'Now both at once. One dot, drawn one time. Cartesian says: {xmove}, {ymove}. Polar says: turn {deg}°, stretch to length {r}. They agree because x = r cos θ and y = r sin θ. Same dot, two ways of reaching it.' },
      { scene: 'ta-add', title: 'Adding is a slide', cues: [5],
        text: 'Adding is a slide. Add {w} to the dot and the whole plane slides, with the dot riding along. In Cartesian that is easy: add the x parts, add the y parts. In polar there is no simple rule for the new length and angle. Slides belong to Cartesian.' },
      { scene: 'ta-mul', title: 'Multiplying is a move', cues: [6],
        text: 'Multiplying is a move. Multiply the dot by {w}, which has length {rw} and angle {aw}°. The whole plane turns {aw}° and stretches by {rw}. In polar that is easy: add the angles, {az}° + {aw}° = {sum}°, and multiply the lengths.' },
      { scene: 'ta-choose', title: 'Which address?', cues: [7],
        text: 'So every question starts with one choice: which address makes this easy? Sums, differences and distances are slides, so use Cartesian. Products, powers and roots are moves, so use polar. Do the work there, then translate back. Small whole numbers can go either way.' },
      { scene: 'ta-euler', title: "Euler's formula", cues: [8],
        text: "The dictionary between the two addresses is Euler's formula. e^{iθ} is the point on the unit circle at angle θ, and its Cartesian address is cos θ, sin θ. Stretch it to length 2 at 120° and you are back at −1 + i√3. Same dot." },
    ].map(Object.freeze)),
  }),
  Object.freeze({
    id: 'staircase-roots',
    station: 'staircase',
    title: 'The staircase: many names for one turn',
    summary: 'One dot has many polar names for its angle. Little arg z is the whole staircase and capital Arg z is the home step. Powers ignore the name, roots need all of them, and a branch is a continuous choice.',
    chapters: Object.freeze([
      { scene: 'sr-dot', title: 'Same dot, harder question', cues: [1],
        text: 'Same dot, harder question. It is one place, with one Cartesian address. But its polar address is not unique: the length is {r}, yet the angle can be many numbers. That one fact explains roots, branches, and half the test.' },
      { scene: 'sr-turns', title: 'Three names for one move', cues: [2],
        text: 'Turn {a}° from the real axis and you reach the dot. Turn {a2}°, one full turn more, and you reach it again. Turn {a3}°, one full turn back, and again. Three correct angles: three names for one move.' },
      { scene: 'sr-stairs', title: 'Little arg z: the staircase', cues: [3],
        text: 'Little arg z is the whole set of names. Above the dot stands a staircase, one step for every full turn: {a3}, {a}, {a2}, and on and on. The dot sits on the floor and never moves.' },
      { scene: 'sr-home', title: 'Capital Arg z: the home step', cues: [4],
        text: 'Capital Arg z is the one step we call home: above −180°, up to and including 180°. For our dot, {home}°. Capital Arg z is one number, little arg z is all of them, and the dot is neither.' },
      { scene: 'sr-jump', title: 'The home step jumps', cues: [5],
        text: 'Watch the home step as the dot crosses the negative real axis. It jumps, from 180° to −180°. Over a whole lap the dot and the staircase move smoothly, but the home step jumps once. A name that keeps climbing cannot stay home.' },
      { scene: 'sr-powers', title: 'Powers ignore the name', cues: [6],
        text: 'Powers do not care which name you use. Take √3 + i: length 2, angle 30°. {n} × 30° = {n30}°. Use the name 390°, and {n} × 390° = {n390}°, {n} full turns more: the same dot. The {nth} power has length {len} and angle {home}°.' },
      { scene: 'sr-roots', title: 'Roots need every name', cues: [7],
        text: 'Roots need every name. For the {nth} roots of one, the names of its angle are 0, 360, 720 and up. Divide by {n}: {list} degrees. {n} dots, {step} degrees apart, and step {n} is step zero again. The fourth roots of −16 work the same way.' },
      { scene: 'sr-principal', title: 'The principal root', cues: [8],
        text: 'The principal root uses the home name only. The square root of {w} has length {rr}. The home angle is {home}°, so half of it is {half}°. That is {rr} at {half}°: {root}. The other root, {other}, uses the next step up.' },
      { scene: 'sr-branch', title: 'A branch', cues: [9],
        text: 'A branch is a continuous choice of step; the seam is where it must jump. The principal seam is the negative real axis. To be continuous there, slide the seam to the positive real axis, so angles run from 0 to 360°. Then {zname} has angle {ang}°, and its cube root, {cube}°.' },
    ].map(Object.freeze)),
  }),
  Object.freeze({
    id: 'motion-time',
    station: 'mappings',
    title: 'A function is a motion with a clock',
    summary: 'A stroke carries a clock and its image keeps it. Linear maps keep lines, the line x = 2 bends into a parabola under z², and the circle |z − 1| = 1 opens into the line Re w = 1/2 under 1/z. On paper: parametrize, push forward, eliminate.',
    chapters: Object.freeze([
      { scene: 'mt-motion', title: 'A function is a motion', cues: [1],
        text: 'A function picks up every point of the plane and puts it down somewhere else. On the left is the input, the z-plane. On the right is the output, the w-plane. Every question in this chapter asks one thing: where does this shape land, and why there?' },
      { scene: 'mt-stroke', title: 'A stroke carries a clock', cues: [2],
        text: 'Now draw a stroke. A stroke is a point moving: z(t), with t running from 0 to 1. Colour it by the clock, dark at the start and light at the end. Push every point through the function, and the image keeps the clock. Same shades, same dots, so when matches where.' },
      { scene: 'mt-linear', title: 'Linear: one turn, one slide', cues: [3],
        text: 'Linear maps are the simplest motions. The map w = iz − 2i turns the whole plane a quarter turn, then slides it down 2. Lines stay lines. Watch the vertical line x = 2: it lands flat on the real axis. One turn and one slide, for every point at once.' },
      { scene: 'mt-square', title: 'z²: a line bends', cues: [4],
        text: 'Now square it. Push the line x = 2 forward, with y as the clock, and it bends into a parabola with its focus at 0. Why? In polar, z² squares the length and doubles the angle, so circles stay circles and rays stay rays. In Cartesian, a straight line is not so lucky.' },
      { scene: 'mt-inverse', title: '1/z: a circle opens into a line', cues: [5],
        text: 'One over z inverts the length and flips the angle. The circle through 0 is z = 2 cos θ · e^{iθ}, so 1/z = 1/2 − (i/2) tan θ. Real part one half: Re w = 1/2. Zero goes to infinity, so the circle opens into a line.' },
      { scene: 'mt-paper', title: 'On paper: three steps', cues: [6],
        text: 'On paper it is three steps. Parametrize: z = 2 + iy, with y as the clock. Push forward: u = 4 − y², and v = 4y. Eliminate y: y = v/4, so u = 4 − v²/16. Same parabola. Every image question goes parametrize, push forward, eliminate.' },
    ].map(Object.freeze)),
  }),
  Object.freeze({
    id: 'zoom-cr',
    station: 'derivative',
    title: 'The microscope, the direction circle, and no mirror',
    summary: 'Put a point under a microscope: a ring of directions, one turn and one stretch, the circle of difference quotients with centre A and radius |B|. No mirror means Cauchy-Riemann, and |z|² is differentiable at 0 only.',
    chapters: Object.freeze([
      { scene: 'cr-zoom', title: 'Zoom in', cues: [1],
        text: 'Put a point under a microscope. Far away, a function bends the plane. Up close, the bending disappears, and the grid comes out straight, only turned and stretched. That is what differentiable will mean: one move, up close.' },
      { scene: 'cr-ring', title: 'A ring of directions', cues: [2],
        text: 'Around the point z₀, draw a tiny ring of directions. Each arrow is a step, Δz, with length ρ and angle φ. Now ask where the function sends each step. The ring goes in on the left, and its image comes out on the right.' },
      { scene: 'cr-move', title: 'One move up close', cues: [3],
        text: 'If the ring comes out as a ring, turned and stretched by one number, then up close the function is one move: multiplication by f′(z₀). That number is complex, so it has two addresses. In Cartesian, u_x + i v_x. In polar, a stretch and a turn.' },
      { scene: 'cr-dots', title: 'One dot per direction', cues: [4],
        text: 'A move treats every direction alike, so divide each image step by its input step. The quotient tends to A + B · e^{−2iφ}: one dot per direction, tracing a circle. Its centre A is the move part. Its radius is the size of B, the mirror part. Opposite directions share a dot.' },
      { scene: 'cr-mirror', title: 'B is the mirror part', cues: [5],
        text: 'B is the mirror part. Conjugation is pure mirror: its circle has radius 1 and never shrinks, however closely you look. The real part squashes the plane, with radius one half: same story. But z² + z has no mirror. Its circle shrinks to a single point, the derivative, 2z + 1.' },
      { scene: 'cr-cr', title: 'Cauchy-Riemann', cues: [6],
        text: 'In x and y, no mirror reads: u_x = v_y, and u_y = −v_x. That is Cauchy-Riemann. It says the four partials make the matrix (a, −b; b, a): a turn and a stretch, nothing else. Then the derivative is u_x + i v_x.' },
      { scene: 'cr-abs', title: 'Absolute value squared', cues: [7],
        text: 'Now the absolute value of z, squared. Its circle has centre the conjugate of z₀ and radius the length of z₀. It shrinks to a point only when z₀ reaches 0. So it is differentiable at 0, with derivative 0, and nowhere else. Analytic nowhere.' },
    ].map(Object.freeze)),
  }),
  Object.freeze({
    id: 'shadows-4d',
    station: 'graph4d',
    title: 'The picture behind every picture',
    summary: 'The graph of w = f(z) needs four numbers. Every picture on the site is one of its shadows: two planes tied by a clock, a painted plane, the real and imaginary surfaces, the root staircase and the sphere.',
    chapters: Object.freeze([
      { scene: 'sh-four', title: 'Four numbers', cues: [1],
        text: 'The graph of w = f(z) needs four numbers: x and y for where z sits, u and v for where w lands. Nobody can draw four dimensions. So every picture in this course is a shadow of that one object, seen from a different side. Here are five.' },
      { scene: 'sh-side', title: 'First shadow: side by side', cues: [2],
        text: 'First shadow: two flat planes, tied by a clock. Draw a stroke on the z-plane, and its image appears on the w-plane, point for point. Dark is early, bright is late, so matching dots match in time. Zoom in on one dot: where f has a derivative, a tiny square stays a tiny square, turned and stretched.' },
      { scene: 'sh-paint', title: 'Second shadow: the painted plane', cues: [3],
        text: 'Second shadow: keep only the z-plane, and paint the missing numbers onto it. Where you stand is the Cartesian address of z. The colour there is the polar address of w: hue is its angle, brightness is its length. Red means along the positive real axis, black means zero. For z², the colours go round twice.' },
      { scene: 'sh-surf', title: 'Third shadow: the surfaces', cues: [4],
        text: 'Third shadow: height u gives the real surface. Turn it a quarter turn inside four dimensions, and the height becomes v: the imaginary surface. The colour is the number we left out, and it trades places with the height. Same object, seen from a new side.' },
      { scene: 'sh-root', title: 'Fourth shadow: a root', cues: [5],
        text: 'Fourth shadow: a root. The cube root has three values at every point, and this surface holds all three. Walk once round the origin and you land on the next sheet; three laps bring you home. A branch is one sheet, cut along the positive real axis, so the root is smooth across the negative one.' },
      { scene: 'sh-sphere', title: 'Fifth shadow: the sphere', cues: [6],
        text: 'Fifth shadow: wrap the plane onto a sphere, so infinity becomes one point, the north pole. The circle through zero, centre one, radius one, lands on a circle through the south pole. Now 1/z is a half-turn about the axis through 1 and −1. Zero and infinity swap, and the circle opens into a line.' },
      { scene: 'sh-five', title: 'Five pictures, one object', cues: [7],
        text: 'That is five pictures, one object: two planes tied by a clock, a painted plane, the real and imaginary surfaces, the staircase, the sphere. When a question asks for the image of a shape, you are reading one shadow. Turn the object, and you can see the others.' },
    ].map(Object.freeze)),
  }),
]);

export function storiesFor(stationId) {
  return STORIES.filter((s) => s.station === stationId);
}
export function storyById(id) {
  return STORIES.find((s) => s.id === id) || null;
}
