// js/map/layouts.js — small parts around a node, in a flat picture. Pure maths, no DOM.
//
//   ringRadius(count, inner, r, gap, space)   the radius of a ring of `count` circles of radius r around a shape of
//                                             radius `inner`: at least inner + gap + r, and wide enough that neighbours
//                                             on the ring keep `space` between them
//   bestRotation(count, dirs)                 where to start the ring so its circles sit between the directions `dirs`
//                                             (the lines leaving the node), not on them
//   chainSlot(i, n, around, at, r, ring)      where step i of n sits: rows of small circles of radius r on arcs outside
//                                             the ring, centred on the angle `at`; `around` is how many chains share
//                                             the ring. -> { radius, angle } from the node's centre
export function ringRadius(count, inner, r, gap = 18, space = 10) {
  const need = count > 1 ? (r + space / 2) / Math.sin(Math.PI / count) : 0;
  return Math.max(inner + gap + r, need);
}

export function bestRotation(count, dirs) {
  const stepA = (2 * Math.PI) / Math.max(1, count);
  let best = -Math.PI / 2;
  let bestScore = -1;
  for (let k = 0; k < 8; k++) {
    const r0 = -Math.PI / 2 + (k * stepA) / 8;
    let score = Infinity;
    for (let j = 0; j < count; j++) for (const dir of dirs) { let a = Math.abs(r0 + j * stepA - dir) % (2 * Math.PI); if (a > Math.PI) a = 2 * Math.PI - a; score = Math.min(score, a); }
    if (score > bestScore) { bestScore = score; best = r0; }
  }
  return best;
}

export function chainSlot(i, n, around, at, r, ring, gap = 4) {
  const first = ring + r + gap;
  const pitch = 2 * r + gap;
  const perRow = Math.max(1, Math.floor(((2 * Math.PI * first) / Math.max(1, around)) / pitch));
  const row = Math.floor(i / perRow);
  const inRow = Math.min(perRow, n - row * perRow);
  const radius = first + row * pitch;
  return { radius, angle: at + ((i % perRow) - (inRow - 1) / 2) * (pitch / radius) };
}
