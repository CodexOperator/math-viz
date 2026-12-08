// js/data/lab-tree.js — the tree of the Lab tab: every place of a focus, in groups. Pure: no DOM. Importable from Node.
// Used by js/stations/explore.js (it draws the tree as a map) and by tools/check-shell.mjs.
//
//   labTree('t2') -> [group]
//   group = { id, title, note, kids: [group | leaf] }
//   leaf  = { id, station, title, summary, group }      id is the station id; group is the name of the group it sits in
//
// The groups:
//   Course pictures   the place stations of the focus, one group for each part
//   Toolkit           tricks, procedures, proofs, the bank, the guide, the mind map, the problem index
//   Experiments       the algebra map, Two Planes, the fluid, the wider map, Inside the Map, Grow, the experimental lab
//   Front pages       the old home page of the focus
// The tab stations (Map, Tracks, Lab, Turn) are not nodes: the top bar opens them.
// Every other station of the focus is in the tree exactly once (tools/check-shell.mjs checks it).
import { ALL_STATIONS } from '../registry.js';
import { TABS, EXPLORE, T2_TOOLS, focusById } from './focus.js';

const TAB_IDS = new Set(TABS.flatMap((t) => [t.route, ...t.match]));
const TOOL_IDS = new Set([...T2_TOOLS, 'problems']);
const EXPERIMENT_IDS = new Set(EXPLORE.filter((id) => !TAB_IDS.has(id)));
// A part of the old menu that holds a tool or an experiment is not a course part. A picture found in one (the Mapping
// Lab, the 4D graph) goes to "Any function".
const mixed = (id) => TOOL_IDS.has(id) || EXPERIMENT_IDS.has(id) || TAB_IDS.has(id);

const byId = new Map(ALL_STATIONS.map((s) => [s.id, s]));

export function labTree(focusId) {
  const focus = focusById(focusId);
  if (!focus) return [];
  const seen = new Set();
  const leaf = (id, group, over = {}) => {
    const st = byId.get(id);
    return { id, station: id, title: over.title || st.title, summary: over.summary || st.summary || '', group };
  };
  const free = (id) => !seen.has(id) && !TAB_IDS.has(id) && byId.has(id);
  const take = (ids, group) => ids.filter(free).map((id) => { seen.add(id); return leaf(id, group); });
  const all = focus.parts.flatMap((p) => p.stations);

  const tools = take(all.filter((id) => TOOL_IDS.has(id)), 'Toolkit');
  const experiments = take(all.filter((id) => EXPERIMENT_IDS.has(id)), 'Experiments');
  const front = [];
  if (all.includes('home')) { seen.add('home'); front.push(leaf('home', 'Front pages', { title: focus.title, summary: focus.tagline })); }

  const parts = [];
  const loose = [];
  for (const p of focus.parts) {
    const ids = p.stations.filter(free);
    if (!ids.length) continue;
    if (p.stations.some(mixed)) { loose.push(...ids); continue; }
    parts.push({ id: `g:part:${p.part}`, title: p.title, note: p.note || '', kids: take(ids, p.title) });
  }
  if (loose.length) parts.push({ id: 'g:part:any', title: 'Any function', note: 'Draw your own', kids: take(loose, 'Any function') });

  return [
    { id: 'g:pictures', title: 'Course pictures', note: 'The places of the course, part by part', kids: parts },
    { id: 'g:toolkit', title: 'Toolkit', note: 'Tricks, procedures, proofs, problems', kids: tools },
    { id: 'g:experiments', title: 'Experiments', note: 'Maps, fluid, 3D, a language model', kids: experiments },
    { id: 'g:front', title: 'Front pages', note: 'The old home page', kids: front },
  ].filter((g) => g.kids.length);
}

// Every leaf of a tree, in order.
export function labLeaves(tree) {
  const out = [];
  const walk = (n) => { if (n.kids) n.kids.forEach(walk); else out.push(n); };
  tree.forEach(walk);
  return out;
}

// The groups above a station, outermost first. [] when the station is not in the tree.
export function labPath(tree, stationId) {
  const walk = (nodes, trail) => {
    for (const n of nodes) {
      if (!n.kids) { if (n.station === stationId) return trail; continue; }
      const got = walk(n.kids, [...trail, n]);
      if (got) return got;
    }
    return null;
  };
  return walk(tree, []) || [];
}
