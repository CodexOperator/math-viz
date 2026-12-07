// js/data/plan.js — which datasets a page needs before it is drawn. Pure: no DOM, no data. Importable from Node.
// Used by the router (js/app.js) and checked by tools/check-data.mjs.
//
// The content tables come in four groups (js/data/index.js loads them):
//   core  concepts, Test 2 places, tricks, procedures, proof types, the guide, topics      always there (static imports)
//   t2p   the Test 2 problems (js/data/t2/problems*.js)
//   t1    the Test 1 review problems, their solutions and proof formats, the homework from the book
//   rh    the Riemann Hypothesis tables (js/data/rh/*, except places.js, which the registry needs)
//
// planFor() answers with the groups to load before a station is mounted:
//   null         the station draws no course item: do not even load js/data/index.js
//   []           the core group only
//   ['t2p', …]   the core group and these
// The rule is "everything, unless this page is known to need less". A station is on a short list only when
// tools/check-data.mjs can show that every lookup it makes gives the same answer with the smaller set. A page that is
// not listed gets every group, which is what the site did for every page before.

export const GROUPS = ['t2p', 't1', 'rh'];
const ALL = GROUPS;

// Stations whose modules never import js/data/index.js (tools/check-data.mjs checks this list against the import graph).
// 'home' here is the Test 1 home; the other focus homes are course pages (see planFor).
export const NO_DATA = ['home', 'addresses', 'arithmetic', 'distance', 'staircase', 'powers', 'roots', 'curves', 'sets', 'mappings', 'linear',
  'powermap', 'principal-root', 'branches', 'reciprocal', 'limits', 'derivative', 'cauchy-riemann', 'lab', 'graph4d', 'volume', 'flow', 'xlab', 'grow'];

// The Test 1 places that get the homework fold after they are drawn (the router adds it). The fold needs HOMEWORK.
export const HOMEWORK = ['t1'];

// Course pages: they show the items of the focus they are opened in, and link only to items of that focus.
export const COURSE = ['home', 'sequences', 'series', 'disk', 'exp', 'log', 'tintegral', 'contour', 'ml', 'goursat', 'ftc', 'cif', 'liouville',
  'tricks', 'procedures', 'proofs', 'guide'];
// What a course page needs, by focus. Test 2 pages never show a Test 1 or an RH row; the whole-class pages never show an RH row.
export const COURSE_BY_FOCUS = { t1: ['t2p', 't1'], t2: ['t2p'], all: ['t2p', 't1'], rh: ALL };

// An address that names an RH item ('tricks-rh-mirror', 'guide-grh3') always gets the RH tables, whatever the focus.
const RH_TOKEN = /(?:^|[-.~])g?rh(?:-|\d)/;
// An address that names a Test 1 item ('bank-t1-1-4-2', 'proofs-t1-…', a homework id) gets the Test 1 tables.
const T1_TOKEN = /(?:^|[-.~])(?:t1|hw|pr)-/;

// planFor({ focus: 't2', station: 'tricks', route: 'tricks-ml' }) -> ['t2p']
export function planFor({ focus, station, route = '' } = {}) {
  const raw = String(route || '');
  let plan;
  if (station === 'home') plan = focus === 't1' ? null : (COURSE_BY_FOCUS[focus] || ALL);
  else if (station === 'problems') plan = ['t1'];                 // the Test 1 Problem Index adds the homework itself
  else if (NO_DATA.includes(station)) plan = null;
  else if (COURSE.includes(station)) plan = COURSE_BY_FOCUS[focus] || ALL;
  else plan = ALL;                                                // the bank, the mind map, the explore maps, the RH places, anything new
  if (plan === null) return null;
  if (focus === 'rh' || plan.length === ALL.length) return ALL;       // the RH focus adds RH rows to every list
  const extra = [];
  if (RH_TOKEN.test(raw) && !plan.includes('rh')) extra.push('rh');
  if (T1_TOKEN.test(raw) && !plan.includes('t1')) extra.push('t1');
  return extra.length ? GROUPS.filter((g) => plan.includes(g) || extra.includes(g)) : plan;
}
