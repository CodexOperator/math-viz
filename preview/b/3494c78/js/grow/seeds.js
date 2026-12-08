// js/grow/seeds.js — a place on the site as the seed of a grown map: any Algebra Map form, mind-map concept or
// Wider Map statement, with its real data as context for the model. The data files load only when asked for.
//
//   siteIndex() -> Promise<[{ kind: 'algebra' | 'concept' | 'atlas', id, label }]>
//   siteSeed(kind, id) -> Promise<{ title, summary, context, site: { kind, id, sources } } | null>
//   atlasNodes() -> Promise<[atlas node]>        for "Check it" (js/grow/check.js)

import { STATUS_WORDS } from './check.js';

const plain = (s) => String(s == null ? '' : s).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
let indexP = null;
let atlasP = null;

export function atlasNodes() {
  if (!atlasP) atlasP = import('../data/atlas/index.js').then((m) => m.loadAll()).then((a) => a.nodes).catch(() => []);
  return atlasP;
}
const algebra = () => import('../data/algebra/index.js');
const concepts = () => import('../data/concepts.js');

export function siteIndex() {
  if (!indexP) indexP = Promise.all([algebra(), concepts(), atlasNodes()]).then(([alg, con, atlas]) => [
    ...alg.NODES.map((n) => ({ kind: 'algebra', id: n.id, label: `${plain(n.name)} (Algebra Map)` })),
    ...con.CONCEPTS.map((c) => ({ kind: 'concept', id: c.id, label: `${plain(c.title)} (Mind-Map)` })),
    ...atlas.map((n) => ({ kind: 'atlas', id: n.id, label: `${plain(n.name)} (Wider Map)` })),
  ]).catch(() => []);
  return indexP;
}

export async function siteSeed(kind, id) {
  try {
    if (kind === 'algebra') {
      const n = (await algebra()).NODES.find((x) => x.id === id);
      if (!n) return null;
      const ids = (n.identities || []).slice(0, 4).map((i) => `$${i.tex}$`).join('; ');
      return { title: plain(n.name), summary: plain(n.blurb), site: { kind, id, sources: [] },
        context: `A form on the site's Algebra Map. Form: $${n.tex}$. Family: ${n.family}. ${ids ? `Identities shown there: ${ids}.` : ''}` };
    }
    if (kind === 'concept') {
      const c = (await concepts()).CONCEPTS.find((x) => x.id === id);
      if (!c) return null;
      return { title: plain(c.title), summary: plain(c.plain || c.statement), site: { kind, id, sources: [] },
        context: `A concept on the site's Mind-Map of a first course in complex analysis. Statement: ${plain(c.statement)}${c.formula ? ` Formula: $${c.formula}$.` : ''}${(c.needs || []).length ? ` It needs: ${c.needs.join(', ')}.` : ''}` };
    }
    if (kind === 'atlas') {
      const n = (await atlasNodes()).find((x) => x.id === id);
      if (!n) return null;
      return { title: plain(n.name), summary: `${plain(n.blurb)} Recorded in the Wider Map as: ${STATUS_WORDS[n.status] || n.status}.`, site: { kind, id, sources: (n.sources || []).slice(0, 4).map((s) => ({ title: s.title, url: s.url })) },
        context: `A statement on the site's Wider Map. Kind: ${n.kind}. Recorded status: ${n.status}. ${plain(n.statusNote)}${n.tex ? ` Statement: $${n.tex}$.` : ''} The recorded status is the truth for this page: do not contradict it.`,
        status: n.status, statusNote: plain(n.statusNote) };
    }
  } catch { /* the data file did not load */ }
  return null;
}
