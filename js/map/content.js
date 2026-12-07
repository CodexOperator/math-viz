// js/map/content.js — what a node of a map shows when it is opened, as plain data. Pure: no DOM, no imports.
//
// One description, several renderers. js/map/content-view.js turns a description into HTML: inside the expanded bubble
// on the map (engine.js, spec.content) and again as a plain block below the map. Another renderer (the 3D "Inside the
// Map" view, say) can draw the same description its own way: nothing here knows about the page.
//
// A description:
//   { id, kind, tone,                  the node's id in its map, what it is ('family', 'form', 'part', 'step', 'field',
//                                      'area', 'statement' ...), a CSS colour expression for its border
//     kicker, title,                   a short line above the title; the title (may hold $...$ maths)
//     crumbs: [{ id, text }],          the way down to it, outermost first (ids are node ids of the same map)
//     tex, summary, why, note,         the headline formula (TeX); prose (may hold $...$)
//     badge: { text, cls },            a status mark (the Wider Map's "proved", "open" ...)
//     players: [{ type, id, step }],   live pieces: type 'morph' (an animated derivation) or 'moment' ("see it move")
//     blocks: [{ title, type, items }] type 'idents': items [{ tex, note }]
//                                      type 'moves':  items [{ text, sub, tone, dash, go, play, step, edge }]
//                                                     go = a node id to expand; play = a morph id; edge = an edge index
//                                      type 'links':  items [{ text, href, title }]
//                                      type 'prose':  items [{ text }]
//     tokens: [{ from, tex, text }],   values that travel in along a line from another node (from = its node id)
//     where,                           '2 of 5 in ...' for the hop arrows; '' when there is nothing beside it
//   }
// level: 0 = a name only, 1 = name and headline, 2 = everything (the default).
//
//   algebraContent(d, ctx, level)      d = the node's data in the Algebra Map's tree ({ t: 'fam' | 'form' | 'part' | 'step', ... })
//       ctx = { nodes, edges, threads, families, short, itemsOf(n), stepsOf(part), idOf(d), toneOf(d), morph(id), hasMoment(ref),
//               concept(id) -> { title, short, href } | null, wider(id) -> [{ name, href }], places(n) -> [{ label, href }] }
//   atlasContent(n, ctx, level)        n = a statement, area or field of the Wider Map
//       ctx = { byId, fieldOf(n), statusOf(n) -> { word, cls, note }, kindWord, linksOf(n) -> [{ id, name, verb }],
//               sources(n) -> [{ text, href }], course(n) -> [{ text, href }], kids(n) -> [n], toneOf(n) }
const plain = (s) => String(s == null ? '' : s).replace(/\$([^$]*)\$/g, '$1').replace(/\\[a-zA-Z]+|[{}]/g, ' ').replace(/\s+/g, ' ').trim();
const cap = (s) => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };

export function algebraContent(d, ctx, level = 2) {
  const fam = (id) => ctx.families.find((f) => f.id === id);
  const node = (id) => ctx.nodes.find((n) => n.id === id);
  const out = { id: ctx.idOf(d), kind: d.t, tone: ctx.toneOf(d), kicker: '', title: '', crumbs: [], tex: '', summary: '', why: '', note: '', badge: null, players: [], blocks: [], tokens: [], where: '' };
  const block = (title, type, items) => { if (items && items.length) out.blocks.push({ title, type, items }); };
  const moveOf = (e, i, here) => {
    const t = ctx.threads.find((x) => x.id === e.thread) || {};
    const other = node(here == null || e.from === here ? e.to : e.from);
    const sub = here == null ? `${node(e.from).name} → ${node(e.to).name}` : `${e.from === here ? 'to' : 'from'} ${other.name} · ${String(t.name || '').toLowerCase()}`;
    return { text: e.op, sub, tone: t.tone ? `var(${t.tone})` : '', dash: t.dash || '', edge: i, play: e.morph || null, step: e.step || 0, go: e.morph ? null : other.id };
  };
  if (d.t === 'fam') {
    const f = d.f;
    const forms = ctx.nodes.filter((n) => n.family === f.id);
    out.kicker = 'Family'; out.title = f.name; out.tex = f.hero || ''; out.summary = f.blurb || '';
    if (level < 2) return out;
    block('Forms', 'moves', forms.map((n) => ({ text: n.name, tex: ctx.short[n.id] || n.tex, go: n.id })));
    block('Derivations', 'moves', ctx.morphsIn(f.id).map((m) => ({ text: m.title, sub: `${m.steps.length} steps${m.sub ? ' · plug in values' : ''}`, play: m.id })));
    return out;
  }
  const n = d.n;
  const F = fam(n.family);
  out.crumbs.push({ id: `f:${F.id}`, text: F.name });
  if (d.t === 'form') {
    out.kicker = F.name; out.title = n.name; out.tex = n.tex; out.summary = n.blurb || '';
    if (level < 2) return out;
    const mine = [];
    ctx.edges.forEach((e, i) => { if (e.from === n.id || e.to === n.id) mine.push({ e, i }); });
    mine.sort((a, b) => (b.e.morph ? 1 : 0) - (a.e.morph ? 1 : 0));
    const edgeMorphs = new Set(mine.map((x) => x.e.morph).filter(Boolean));
    const builds = (n.morphs || []).filter((id) => !edgeMorphs.has(id) && ctx.morph(id));
    const first = builds[0] || [...edgeMorphs].find((id) => ctx.morph(id));
    if (first) out.players.push({ type: 'morph', id: first, step: 0 });
    block('Identities', 'idents', (n.identities || []).map((x) => ({ tex: x.tex, note: x.note || '' })));
    block('Operations from here', 'moves', mine.map((x) => moveOf(x.e, x.i, n.id)));
    block('Derivations that build it', 'moves', builds.map((id) => { const m = ctx.morph(id); return { text: m.title, sub: `${m.steps.length} steps${m.sub ? ' · plug in values' : ''}`, play: id }; }));
    const parts = ctx.itemsOf(n);
    block('Inside this form', 'moves', parts.map((it, j) => ({ text: `${it.label}: ${it.kind === 'identity' ? `Identity ${j + 1}` : it.title}`, sub: it.steps || '', go: `${n.id}|${j}` })));
    block('In the mind map', 'links', (n.concepts || []).map((id) => ctx.concept(id)).filter(Boolean).map((c) => ({ text: c.short || c.title, href: c.href, title: 'Open in the mind map' })));
    block('Places', 'links', ctx.places(n).map((s) => ({ text: s.label, href: s.href })));
    block('In the Wider Map', 'links', ctx.wider(n.id).map((w) => ({ text: w.name, href: w.href, title: 'Open in the Wider Map' })));
    // What arrives along the lines: the form each operation starts from, on its way in.
    for (const { e } of mine) if (e.to === n.id && out.tokens.length < 4) out.tokens.push({ from: e.from, tex: ctx.short[e.from] || node(e.from).tex, text: plain(e.op) });
    return out;
  }
  // A part of a form, or a step inside a part.
  const items = ctx.itemsOf(n);
  const part = items[d.j];
  const steps = ctx.stepsOf(part);
  const step = d.t === 'step';
  const it = step ? steps[d.i] : part;
  out.crumbs.push({ id: n.id, text: n.name });
  if (step) out.crumbs.push({ id: `${n.id}|${d.j}`, text: `${part.label}: ${plain(part.title)}` });
  out.kicker = `${it.label} · ${step ? plain(part.title) : n.name}`;
  out.title = it.kind === 'identity' ? `Identity ${d.j + 1}` : it.title;
  out.tex = it.tex || '';
  out.summary = it.note ? String(it.note) : '';
  out.why = it.why ? `Why: ${it.why}` : '';
  out.where = step ? `${d.i + 1} of ${steps.length} in ${plain(part.title)}` : `${d.j + 1} of ${items.length} in this form`;
  if (level < 2) return out;
  if (it.ref && ctx.hasMoment(it.ref)) out.players.push({ type: 'moment', id: it.ref });
  if (it.morph && ctx.morph(it.morph)) out.players.push({ type: 'morph', id: it.morph, step: it.step || 0 });
  if (!step) block(part.kind === 'concept' ? 'Where it is used' : 'Its steps, one by one', 'moves', steps.map((s, i) => ({ text: /^Step \d+$/.test(s.title) ? s.title : `${s.label} ${i + 1}: ${s.title}`, go: `${n.id}|${d.j}|${i}` })));
  if (it.href) block('', 'links', [{ text: it.kind === 'concept' ? 'Open in the mind map' : 'Open its own page', href: it.href }]);
  // A step that plays a derivation homed on another form: that form's formula travels in.
  const m = it.morph ? ctx.morph(it.morph) : null;
  if (m && m.node && m.node !== n.id && node(m.node)) out.tokens.push({ from: m.node, tex: ctx.short[m.node] || node(m.node).tex, text: plain(m.title) });
  return out;
}

export function atlasContent(n, ctx, level = 2) {
  const out = { id: n.id, kind: n.level === 0 ? 'field' : n.level === 1 ? 'area' : 'statement', tone: ctx.toneOf(n), kicker: '', title: n.name, crumbs: [], tex: n.tex || '', summary: '', why: '', note: '', badge: null, players: [], blocks: [], tokens: [], where: '' };
  const block = (title, type, items) => { if (items && items.length) out.blocks.push({ title, type, items }); };
  const up = [];
  for (let p = ctx.parentOf(n); p; p = ctx.parentOf(p)) up.unshift({ id: p.id, text: p.name });
  out.crumbs = up;
  const f = ctx.fieldOf(n);
  out.kicker = n.level === 0 ? 'Field' : `${f ? f.name : ''}${ctx.kindWord(n) ? ` · ${ctx.kindWord(n)}` : ''}`;
  out.summary = n.statement || n.blurb || n.note || '';
  const st = ctx.statusOf(n);
  if (st) { out.badge = { text: st.word, cls: st.cls }; out.note = st.note || ''; }
  if (level < 2) return out;
  if (n.plain && n.plain !== out.summary) block('In plain words', 'prose', [{ text: n.plain }]);
  const kids = ctx.kids(n);
  block(n.level === 0 ? 'Areas' : n.level === 1 ? 'Statements' : 'Inside', 'moves', kids.map((k) => ({ text: k.name, sub: ctx.statusOf(k) ? ctx.statusOf(k).word : '', go: k.id })));
  block('Linked statements', 'moves', ctx.linksOf(n).map((l) => ({ text: l.name, sub: l.verb || '', go: l.id })));
  block('In this course', 'links', ctx.course(n));
  block('Sources', 'links', ctx.sources(n));
  for (const l of ctx.linksOf(n)) if (l.into && l.tex && out.tokens.length < 3) out.tokens.push({ from: l.id, tex: l.tex, text: cap(l.verb || '') });
  return out;
}
