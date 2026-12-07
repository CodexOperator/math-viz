// js/data/atlas/_h.js — small builders shared by the field files of the atlas. Pure data helpers, no DOM.
// The schema is documented at the top of ./index.js.

// The day every "could have changed" status was last checked on the web.
export const CHECKED = '2026-12-06';

// ---- sources
export const ax = (id, title, year) => ({ title: `${title} (arXiv:${id})`, url: `https://arxiv.org/abs/${id}`, year });
export const doi = (d, title, year) => ({ title, url: `https://doi.org/${d}`, year });
export const web = (title, url, year) => ({ title, url, year });
// A Wikipedia page, used as a pointer to the standard statement and its references. `year` is the year it was read.
export const wp = (page, label) => ({
  title: `Wikipedia: ${label || decodeURIComponent(page).replace(/_/g, ' ')}`,
  url: `https://en.wikipedia.org/wiki/${page}`,
  year: 2026,
});
export const clay = (slug, label) => ({ title: `Clay Mathematics Institute: ${label}`, url: `https://www.claymath.org/millennium/${slug}/`, year: 2026 });

// Sources that many nodes share (the fast-moving events of 2026).
export const SRC = Object.freeze({
  openaiRepo: web('OpenAI: public repository of AI-written manuscripts, released from September 2026 (claims, mostly unrefereed)', 'https://github.com/openai/math', 2026),
  openaiWiki: wp('OpenAI_bulk_release_of_mathematical_papers', 'OpenAI bulk release of mathematical papers'),
  openaiSciAm: web('Scientific American: The most exciting claims from OpenAI’s heap of new proofs (8 Oct 2026)', 'https://www.scientificamerican.com/article/the-most-exciting-claims-from-openais-heap-of-new-proofs/', 2026),
  rhLean: web('Lean FRO and Mathlib Initiative: joint statement on the Riemann Hypothesis (21 Nov 2026)', 'https://leanprover-community.github.io/blog/posts/riemann-hypothesis/', 2026),
  rhWiki: wp('Alp%C3%B6ge%27s_proof_of_the_Riemann_hypothesis', 'Alpöge’s proof of the Riemann hypothesis'),
  rhNature: web('Nature: Mathematicians astounded by AI and human-written proofs of iconic Riemann hypothesis (Nov 2026)', 'https://www.nature.com/articles/d41586-026-03812-7', 2026),
  tao2026: web('Terence Tao: Unforced Euler singularity, unforced Navier–Stokes singularity, and the generalized Riemann hypothesis (20 Nov 2026)', 'https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/', 2026),
  millennium: wp('Millennium_Prize_Problems', 'Millennium Prize Problems'),
});

// ---- nodes
// N('nt') returns three builders bound to a field:
//   root(name, blurb, source)                      the level-0 node; its id is the field id
//   area(id, name, blurb, source)                  a level-1 grouping node
//   node(id, parent, kind, status, name, blurb, statusNote, sources, extra)   level 2, or 3 when extra.level is 3
export function N(field) {
  const root = (name, blurb, source) => ({
    id: field, field, level: 0, kind: 'framework', status: 'not-a-theorem', name, blurb,
    statusNote: 'A field of study, not a statement.', sources: [source],
  });
  const area = (id, name, blurb, source) => ({
    id, field, level: 1, parent: field, kind: 'framework', status: 'not-a-theorem', name, blurb,
    statusNote: 'An area of the field, not a statement.', sources: [source],
  });
  const node = (id, parent, kind, status, name, blurb, statusNote, sources, extra = {}) => ({
    id, field, level: 2, parent, kind, status, name, blurb, statusNote, sources, ...extra,
  });
  return { root, area, node };
}

// ---- edges
export const E = (from, rel, to, note) => (note ? { from, to, rel, note } : { from, to, rel });
