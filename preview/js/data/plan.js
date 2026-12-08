// js/data/plan.js — which datasets a page needs before it is drawn. Pure: no DOM, no data. Importable from Node.
// Used by the router (js/app.js) and checked by tools/check-data.mjs.
//
// The content tables come in five groups (js/data/index.js loads them):
//   core   concepts, Test 2 places, tricks, procedures, proof types, topics      always there (static imports)
//   t2p    the Test 2 problems (js/data/t2/problems*.js)
//   t1     the Test 1 review problems, their solutions and proof formats, the homework from the book
//   guide  the study guide (js/data/guide.js). It builds its sections from the Test 2 problems and the Test 1
//          solutions and homework, so fetching it fetches those files too: only the pages that show guide text ask for it
//   rh     the Riemann Hypothesis tables (js/data/rh/*, except places.js, which the registry needs)
//
// planFor() answers with the groups to load before a station is mounted:
//   null         the station draws no course item: do not even load js/data/index.js
//   []           the core group only
//   ['t2p', …]   the core group and these
// The rule is "everything, unless this page is known to need less". A station is on a short list only when
// tools/check-data.mjs can show that every lookup it makes gives the same answer with the smaller set. A page that is
// not listed gets every group, which is what the site did for every page before.

export const GROUPS = ['t2p', 't1', 'guide', 'rh'];
const ALL = GROUPS;

// The files of each group, relative to js/data/ (tools/check-data.mjs checks the lists against the imports). The
// router uses them only as a hint: it asks the browser for all of them at once, instead of leaving it to find them one
// import level at a time. A wrong line here costs a wasted request, never a wrong page.
export const FILES = {
  core: ['index.js', 'plan.js', 'refs.js', 'concepts.js', 'topics.js', 'util.js', 't2/places.js', 't2/tricks.js', 't2/procedures.js', 't2/proofs.js', 'rh/places.js'],
  t2p: ['t2/problems.js', 't2/problems-review.js', 't2/problems-hw.js', 't2/problems-lecture.js', 't2/problems-practice.js', 't2/problems-coverage.js'],
  t1: ['problems.js', 't1/solutions.js', 't1/problems-hw-ch1.js', 't1/problems-hw-ch2.js'],
  guide: ['guide.js', 't2/problems.js', 't2/problems-review.js', 't2/problems-hw.js', 't2/problems-lecture.js', 't2/problems-practice.js', 't2/problems-coverage.js',
    't1/solutions.js', 't1/problems-hw-ch1.js', 't1/problems-hw-ch2.js'],
  rh: ['rh/index.js', 'rh/concepts.js', 'rh/tricks.js', 'rh/problems.js', 'rh/proof.js', 'rh/status.js', 'rh/guide.js'],
};

// Stations whose modules never import js/data/index.js (tools/check-data.mjs checks this list against the import graph).
// 'home' here is the Test 1 home; the other focus homes are course pages (see planFor).
// 'explore' is the Lab tab: its map of places is built from the registry and the focus table alone (js/data/lab-tree.js).
export const NO_DATA = ['home', 'addresses', 'arithmetic', 'distance', 'staircase', 'powers', 'roots', 'curves', 'sets', 'mappings', 'linear',
  'powermap', 'principal-root', 'branches', 'reciprocal', 'limits', 'derivative', 'cauchy-riemann', 'lab', 'graph4d', 'volume', 'flow', 'xlab', 'grow', 'explore'];

// The Test 1 places that get the homework fold after they are drawn (the router adds it). The fold needs HOMEWORK.
export const HOMEWORK = ['t1'];

// Course pages: they show the items of the focus they are opened in, and link only to items of that focus.
export const COURSE = ['home', 'sequences', 'series', 'disk', 'exp', 'log', 'tintegral', 'contour', 'ml', 'goursat', 'ftc', 'cif', 'liouville',
  'tricks', 'procedures', 'proofs', 'guide'];
// What a course page needs, by focus. Test 2 pages never show a Test 1 or an RH row; the whole-class pages never show an RH row.
export const COURSE_BY_FOCUS = { t1: ['t2p', 't1'], t2: ['t2p'], all: ['t2p', 't1'], rh: ALL };
// The course pages that read the guide's text, and in which focus: the guide itself, the procedures ("In the study
// guide" links) and the Test 2 home (its night-before plan and its "what kind of problem" table are guide blocks).
// The other course pages only link to the guide. tools/check-data.mjs checks that they do not read it.
export const GUIDE_PAGES = { guide: ['t1', 't2', 'all', 'rh'], procedures: ['t1', 't2', 'all', 'rh'], home: ['t2', 'rh'] };
const withGuide = (groups) => GROUPS.filter((g) => g === 'guide' || groups.includes(g));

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
  if ((GUIDE_PAGES[station] || []).includes(focus)) plan = withGuide(plan);
  if (focus === 'rh' || plan.length === ALL.length) return ALL;       // the RH focus adds RH rows to every list
  const extra = [];
  if (RH_TOKEN.test(raw) && !plan.includes('rh')) extra.push('rh');
  if (T1_TOKEN.test(raw) && !plan.includes('t1')) extra.push('t1');
  return extra.length ? GROUPS.filter((g) => plan.includes(g) || extra.includes(g)) : plan;
}
