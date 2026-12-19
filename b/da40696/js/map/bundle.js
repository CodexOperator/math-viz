// js/map/bundle.js — many lines between the same two things become one line. Pure maths, no DOM.
//
// At any level of detail a line ends on the coarsest thing that is drawn as a unit. Lines whose two ends land on the
// same pair of units are one bundle; a line with both ends inside one unit is not drawn at all.
//
//   unitOf(node, isOpen)              walk down from the root: the first ancestor of `node` (or the node itself) that is
//                                     not open. node = { parent }, isOpen(node) -> boolean. The root is always open.
//   bundleEdges(edges, unit, group)   edges: [{ from, to }]; unit(id) -> the unit a line's end lands on, as an id
//                                     (or null to drop the line); group(i) (optional) -> a tag that keeps lines apart
//                                     (lit ones from the rest, say).
//       -> [{ key, a, b, fwd: [i...], back: [i...], n }]   a < b in string order; fwd run a -> b, back run b -> a;
//                                     in the order the bundles first appear, lines in index order
//   bundleWeight(n)                   how much thicker a bundle of n lines is drawn: 1 for one, slowly more, never over 4
//   bendOf(a, b)                      a steady signed bend for the pair, the same whichever way it is asked
export function unitOf(node, isOpen) {
  const chain = [];
  for (let x = node; x; x = x.parent) chain.push(x);
  for (let i = chain.length - 2; i >= 0; i--) if (!isOpen(chain[i + 1])) return chain[i + 1];
  return node;
}

export function bundleEdges(edges, unit, group = null) {
  const map = new Map();
  const out = [];
  edges.forEach((e, i) => {
    const ua = unit(e.from);
    const ub = unit(e.to);
    if (ua == null || ub == null || ua === ub) return;
    const flip = String(ua) > String(ub);
    const a = flip ? ub : ua;
    const b = flip ? ua : ub;
    const key = `${a}~${b}${group ? `~${group(i)}` : ''}`;
    let B = map.get(key);
    if (!B) { B = { key, a, b, fwd: [], back: [], n: 0 }; map.set(key, B); out.push(B); }
    (flip ? B.back : B.fwd).push(i);
    B.n++;
  });
  return out;
}

export const bundleWeight = (n) => (n <= 1 ? 1 : Math.min(4, 1 + 0.62 * Math.log2(n)));

export function bendOf(a, b, size = 0.12) {
  const s = String(a) < String(b) ? `${a}~${b}` : `${b}~${a}`;
  let hsh = 0;
  for (let i = 0; i < s.length; i++) hsh = (hsh * 31 + s.charCodeAt(i)) | 0;
  return (hsh & 1 ? size : -size) * (String(a) < String(b) ? 1 : -1);
}
