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
]);

export function storiesFor(stationId) {
  return STORIES.filter((s) => s.station === stationId);
}
export function storyById(id) {
  return STORIES.find((s) => s.id === id) || null;
}
