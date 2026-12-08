// js/motion/scenes/story-kit.js — small drawing helpers the story scenes share. Pure: no DOM (the canvas comes in).
//
//   card(g, i, n, lines, o)   panel i of n as a card of text lines: { t, c: colour token, size, weight, a: alpha, gap }
//   rectOf(g)                  the pixel rectangle of the current panel
//   storyScene(spec)           defScene plus the story fields:
//       facts(p)  -> { name: text }   the numbers the chapter words print, computed from the scene's numbers
//       live(p)   -> text             one line of the scene's numbers, shown under the words
//       drag      [{ key, panel, at(p) -> [re, im], set(p, z) -> { ...numbers }, label }]   what the student can grab
//       chips     [{ key, label, options: [{ label, value }] }]                            what the student can pick
//       still     the time of the chapter's finished frame (reduced motion shows it)
import { defScene } from '../scene.js';
import { color } from '../paint.js';

export const storyScene = (spec) => defScene({ panels: 2, ...spec, story: true });

export function rectOf(g) {
  const b = g.bounds();
  const [x0, y0] = g.px([b.x0, b.y1]);
  const [x1, y1] = g.px([b.x1, b.y0]);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// A panel of text. Lines fade in by their own alpha; a line with no text keeps its place.
export function card(g, i, n, lines, o = {}) {
  g.panel(i, n, { c: [0, 0], r: 1 }, o.title || null);
  if (g.mini) return;
  const R = rectOf(g);
  const c = g.ctx;
  const base = Math.max(14, Math.min(19, R.w / 21));
  let y = R.y + (o.title ? 30 : 16);
  c.textAlign = 'left';
  c.textBaseline = 'top';
  for (const L of lines) {
    if (!L) continue;
    const size = (L.size || 1) * base;
    if (L.gap) y += L.gap * base;
    const a = L.a == null ? 1 : L.a;
    if (L.t && a > 0.01) {
      let s = size;
      c.font = `${L.weight || 500} ${s}px ${FONT}`;
      const tw = c.measureText(L.t).width;
      if (tw > R.w - 24) { s = Math.max(11, (s * (R.w - 24)) / tw); c.font = `${L.weight || 500} ${s}px ${FONT}`; }
      c.fillStyle = color(L.c || 'text', a);
      c.fillText(L.t, R.x + 12, y);
    }
    y += size * 1.45;
  }
  return y; // where the text ends, so a scene can draw below it
}

// A word in a fixed pixel size at a plane point, with the house plate behind it.
export const big = (g, z, text, o = {}) => g.label(z, text, { size: 14, ...o });
