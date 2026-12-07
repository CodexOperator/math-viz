// js/grow/storage.js — keeping maps: IndexedDB on this device, one JSON file to export or import, and a share link.
// Local first: nothing here talks to a server. A map never contains a key, so neither does a file or a link.
//
//   createMapStore({ indexedDB }) -> { list(), get(id), put(graph), remove(id), available }
//   exportFile(graph) -> string;  importFile(text) -> graph (cleaned)          format 'mv-grow-map', version 1
//   encodeShare(graph) -> Promise<string>;  decodeShare(code) -> Promise<graph>   a small map, compressed
//   contribution(graph, { licence }) -> Promise<envelope>      the envelope of docs/platform/grow.md (not sent anywhere)
//
// Everything read back (a file, a link, the database) goes through cleanGraph: stored text is untrusted too.

import { cleanGraph } from './engine.js';
import { normTitle } from './sanitize.js';

const DB = 'mv-grow';
const STORE = 'maps';
export const SHARE_MAX = 6000;         // characters of share code; a bigger map must travel as a file

export function createMapStore({ indexedDB = globalThis.indexedDB } = {}) {
  const memory = new Map();
  let dbp = null;
  const open = () => {
    if (!indexedDB) return Promise.resolve(null);
    if (!dbp) dbp = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' }); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch { resolve(null); }
    });
    return dbp;
  };
  const tx = async (mode, fn) => {
    const db = await open();
    if (!db) return undefined;
    return new Promise((resolve) => {
      try {
        const t = db.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        t.oncomplete = () => resolve(req ? req.result : undefined);
        t.onerror = t.onabort = () => resolve(undefined);
      } catch { resolve(undefined); }
    });
  };
  const head = (g) => ({ id: g.id, title: g.title, updated: g.updated, nodes: Object.keys(g.nodes || {}).length });
  return {
    get available() { return !!indexedDB; },
    async list() {
      const rows = (await tx('readonly', (s) => s.getAll())) || [...memory.values()];
      return rows.map(head).sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
    },
    async get(id) { const row = (await tx('readonly', (s) => s.get(id))) || memory.get(id); return row ? cleanGraph(row) : null; },
    async put(graph) { const row = JSON.parse(JSON.stringify(graph)); memory.set(row.id, row); await tx('readwrite', (s) => s.put(row)); return row.id; },
    async remove(id) { memory.delete(id); await tx('readwrite', (s) => s.delete(id)); },
  };
}

export function exportFile(graph) {
  return JSON.stringify({ format: 'mv-grow-map', version: 1, exported: new Date().toISOString(), note: 'Model-made content. It may be wrong. Check sources.', map: graph }, null, 1);
}
export function importFile(text) {
  let data;
  try { data = JSON.parse(String(text).slice(0, 4e6)); } catch { throw new Error('That file is not JSON.'); }
  if (!data || data.format !== 'mv-grow-map' || !data.map) throw new Error('That file is not a Grow a Map file.');
  const g = cleanGraph(data.map);
  if (!g.seed) throw new Error('That file has no usable map in it.');
  return g;
}

// ---- share link: a compact form of the map, deflated, in base64url
const b64 = (bytes) => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (str) => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pipe(bytes, stream, cap = 4e6) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > cap) { try { reader.cancel(); } catch { /* closed */ } throw new Error('The shared map is too large.'); }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

function compact(g) {
  const ids = Object.keys(g.nodes);
  const ix = new Map(ids.map((id, i) => [id, i]));
  return {
    t: g.title, s: ix.get(g.seed),
    n: ids.map((id) => {
      const n = g.nodes[id];
      const p = n.provenance;
      return [n.title, n.summary, n.kind, n.level, n.parent == null ? -1 : ix.get(n.parent), Math.round(n.x), Math.round(n.y), n.hue == null ? -1 : Math.round(n.hue), n.status === 'disputed' ? 1 : 0,
        p.by[0], p.model, String(p.at).slice(0, 10), p.axis, p.confidence == null ? -1 : +p.confidence.toFixed(2), p.sources.map((x) => [x.title, x.url]), p.sample ? 1 : 0, n.formula ? [n.formula.lhs, n.formula.rhs] : 0];
    }),
    e: g.edges.map((e) => [ix.get(e.from), ix.get(e.to), e.kind[0], e.rel]),
    a: Object.entries(g.axes).map(([id, axes]) => [ix.get(id), axes.map((a) => [a.label, Math.round(a.deg)])]),
  };
}
function expandCompact(c) {
  const BY = { s: 'seed', m: 'model', r: 'reader' };
  const KIND = { t: 'tree', c: 'cross', b: 'broader' };
  const id = (i) => 'n' + Number(i).toString(36);
  const nodes = (Array.isArray(c.n) ? c.n : []).map((r, i) => ({
    id: id(i), title: r[0], summary: r[1], kind: r[2], level: r[3], parent: r[4] >= 0 ? id(r[4]) : null, x: r[5], y: r[6], hue: r[7] >= 0 ? r[7] : null, status: r[8] ? 'disputed' : 'ok',
    provenance: { by: BY[r[9]] || 'model', model: r[10], at: r[11], axis: r[12], sample: !!r[15] }, confidence: r[13] >= 0 ? r[13] : null,
    sources: (Array.isArray(r[14]) ? r[14] : []).map((s) => ({ title: s[0], url: s[1] })), ...(r[16] ? { formula: { lhs: r[16][0], rhs: r[16][1] } } : {}),
  }));
  return {
    id: 'm' + Date.now().toString(36), title: c.t, seed: id(c.s || 0), nodes,
    edges: (Array.isArray(c.e) ? c.e : []).map((e) => ({ from: id(e[0]), to: id(e[1]), kind: KIND[e[2]] || 'cross', rel: e[3] })),
    axes: Object.fromEntries((Array.isArray(c.a) ? c.a : []).map(([i, axes]) => [id(i), (Array.isArray(axes) ? axes : []).map((a, k) => ({ id: 'a' + k, label: a[0], deg: a[1] }))])),
  };
}

export async function encodeShare(graph) {
  const bytes = new TextEncoder().encode(JSON.stringify(compact(graph)));
  let code;
  if (typeof CompressionStream === 'function') code = 'g1.' + b64(await pipe(bytes, new CompressionStream('deflate-raw')));
  else code = 'g0.' + b64(bytes);
  if (code.length > SHARE_MAX) throw new Error('This map is too big for a link. Export it as a file instead.');
  return code;
}
export async function decodeShare(code) {
  const m = /^g([01])\.([A-Za-z0-9_-]{1,20000})$/.exec(String(code || '').trim());
  if (!m) throw new Error('That is not a share link for a map.');
  let bytes;
  try { bytes = unb64(m[2]); } catch { throw new Error('The share link is damaged.'); }
  if (m[1] === '1') {
    if (typeof DecompressionStream !== 'function') throw new Error('This browser cannot open compressed share links.');
    try { bytes = await pipe(bytes, new DecompressionStream('deflate-raw'), 1.5e6); } catch { throw new Error('The share link is damaged.'); }
  }
  let c;
  try { c = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new Error('The share link is damaged.'); }
  const g = cleanGraph(expandCompact(c && typeof c === 'object' ? c : {}));
  if (!g.seed) throw new Error('The share link has no usable map in it.');
  g.created = g.updated = new Date().toISOString();
  return g;
}

// ---- the contribution envelope (docs/platform/grow.md). Built here so the server side has a real example. Never sent.
async function sha256(text) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const dedupeText = (node, parentTitle) => `v1|${normTitle(parentTitle || '')}|${normTitle(node.title)}`;
export async function contribution(graph, { licence = 'CC-BY-4.0' } = {}) {
  const nodes = [];
  for (const n of Object.values(graph.nodes)) {
    if (n.status === 'disputed') continue;
    const parent = n.parent ? graph.nodes[n.parent] : null;
    nodes.push({ localId: n.id, key: await sha256(dedupeText(n, parent && parent.title)), title: n.title, summary: n.summary, kind: n.kind, level: n.level, parent: n.parent,
      unverified: !!n.unverified, formula: n.formula || null,
      provenance: { by: n.provenance.by, model: n.provenance.model, provider: n.provenance.provider, at: n.provenance.at, op: n.provenance.op, axis: n.provenance.axis, confidence: n.provenance.confidence, sources: n.provenance.sources, site: n.provenance.site || null } });
  }
  const sent = new Set(nodes.map((n) => n.localId));
  return {
    envelope: 'mv-grow-contribution', version: 1, client: 'math-viz/grow', licence, createdAt: new Date().toISOString(),
    map: { id: graph.id, title: graph.title, seed: graph.seed },
    nodes,
    edges: graph.edges.filter((e) => sent.has(e.from) && sent.has(e.to)).map((e) => ({ from: e.from, to: e.to, kind: e.kind, rel: e.rel, note: e.note, by: (e.provenance && e.provenance.by) || 'model' })),
  };
}
