// The site's recorded sound. The narrated videos were replaced by silent stories (js/data/stories.js),
// so there is no video list any more. tools/stamp-build.mjs stamps this file with the build.

export const SITE_AUDIO = {};

// Recorded voices for the stories (js/data/stories.js), one file per chapter, read by recordedVoice() in
// js/motion/story.js. Empty: the "Read aloud" switch uses the browser's own voice. To use recordings, put the files in
// media/voice/ and list them here, for example
//   'two-addresses': ['media/voice/two-addresses-1.mp3', 'media/voice/two-addresses-2.mp3', ...]
// with null for a chapter that has none (that chapter falls back to the browser's voice).
export const STORY_AUDIO = {};
