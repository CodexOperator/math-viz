// js/motion/scene.js — what a scene is. Pure: no DOM. Importable from Node.
//
// A scene is a pure function of time:
//   id         kebab id, used by js/data/moments.js
//   title      a few words
//   duration   seconds on the scene's own clock
//   beats      [[t, 'name'], ...]: the named moments, in order (the time ruler draws them)
//   defaults   the numbers the scene uses when a moment gives none
//   presets    { name: { ...numbers } }: named sets of numbers; a moment's `preset` is a name, an object of numbers,
//              or { use: 'name', ...overrides }
//   draw(g, t, p)       the frame at time t for numbers p, on a painter from paint.js
//   focusAt(t, p)       optional: { at: [re, im], r, panel } = where the action is at t (the player can zoom there)
//   aspect     optional width / height the scene likes (default 1.6; two-panel scenes 2)
export function defScene(s) {
  const beats = (s.beats || []).map(([t, name]) => Object.freeze({ t, name }));
  return Object.freeze({ aspect: s.panels === 2 ? 2 : 1.6, presets: {}, defaults: {}, ...s, beats: Object.freeze(beats) });
}

// The numbers a moment asks for, merged over the scene's defaults. An unknown preset name throws.
export function resolvePreset(scene, preset) {
  const named = (name) => {
    if (!Object.prototype.hasOwnProperty.call(scene.presets, name)) throw new Error(`scene ${scene.id} has no preset "${name}"`);
    return scene.presets[name];
  };
  if (preset == null) return { ...scene.defaults };
  if (typeof preset === 'string') return { ...scene.defaults, ...named(preset) };
  const { use, ...rest } = preset;
  return { ...scene.defaults, ...(use ? named(use) : {}), ...rest };
}

// The beat that is on at time t (the last beat that has started).
export function beatAt(scene, t) {
  let cur = scene.beats[0] || null;
  for (const b of scene.beats) if (b.t <= t + 1e-9) cur = b;
  return cur;
}
