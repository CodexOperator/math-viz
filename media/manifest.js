// The narrated videos a place carries. js/core/media.js reads this list.
// A file loads only when the student opens its panel. Each mp4 must stay under 25 MiB (the host's per-file limit).
export const VIDEOS = [
  {
    "id": "staircase-roots",
    "title": "The staircase: many names for one turn",
    "summary": "One dot has many polar names for its angle. Little arg z is the whole staircase and capital Arg z is the home step; powers ignore the name, roots need all of them, and a branch is a continuous choice.",
    "station": "staircase",
    "src": "media/video/staircase-roots.mp4",
    "captions": "media/narration/staircase-roots.vtt",
    "poster": "media/video/staircase-roots.jpg",
    "seconds": 187,
    "narrated": true,
    "music": true
  },
  {
    "id": "motion-time",
    "title": "A function is a motion with a clock",
    "summary": "A stroke carries a clock and its image keeps it. Linear maps keep lines, the line x = 2 bends into a parabola under z squared, and the circle |z - 1| = 1 opens into the line Re w = 1/2 under 1/z. On paper: parametrize, push forward, eliminate.",
    "station": "mappings",
    "src": "media/video/motion-time.mp4",
    "captions": "media/narration/motion-time.vtt",
    "poster": "media/video/motion-time.jpg",
    "seconds": 137,
    "narrated": true,
    "music": true
  },
  {
    "id": "zoom-cr",
    "title": "The microscope, the direction circle, and no mirror",
    "summary": "Put a point under a microscope: a ring of directions, one turn and one stretch, the circle of difference quotients with centre A and radius the size of B, no mirror means Cauchy-Riemann, and |z|^2 is differentiable at 0 only.",
    "station": "derivative",
    "src": "media/video/zoom-cr.mp4",
    "captions": "media/narration/zoom-cr.vtt",
    "poster": "media/video/zoom-cr.jpg",
    "seconds": 148,
    "narrated": true,
    "music": true
  },
  {
    "id": "shadows-4d",
    "title": "The picture behind every picture",
    "summary": "The graph of w = f(z) needs four numbers; every picture on the site is one of its shadows: two planes tied by a clock, a painted plane, the real and imaginary surfaces, the root staircase and the sphere.",
    "station": "graph4d",
    "src": "media/video/shadows-4d.mp4",
    "captions": "media/narration/shadows-4d.vtt",
    "poster": "media/video/shadows-4d.jpg",
    "seconds": 150,
    "narrated": true,
    "music": true
  }
];

export const SITE_AUDIO = {};

// Recorded voices for the stories (js/data/stories.js), one file per chapter, read by recordedVoice() in
// js/motion/story.js. Empty: the "Read aloud" switch uses the browser's own voice. To use recordings, put the files in
// media/voice/ and list them here, for example
//   'two-addresses': ['media/voice/two-addresses-1.mp3', 'media/voice/two-addresses-2.mp3', ...]
// with null for a chapter that has none (that chapter falls back to the browser's voice).
export const STORY_AUDIO = {};
