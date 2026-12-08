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
//     players: [{ type, id, step }],   live pieces: type 'morph' (an animated derivation), 'moment' ("see it move") or
//                                      'ladder' (a problem's step-by-step reveal; id is the problem's id)
//     blocks: [{ title, type, items }] type 'idents': items [{ tex, note }]
//                                      type 'moves':  items [{ text, sub, tone, dash, go, play, step, edge }]
//                                                     go = a node id to expand; play = a morph id; edge = an edge index
//                                      type 'links':  items [{ text, href, title }]
//                                      type 'prose':  items [{ text }]
//     tokens: [{ from, tex, text }],   values that travel in along a line from another node (from = its node id)
//     where,                           '2 of 5 in ...' for the hop arrows; '' when there is nothing beside it
//     hops: { prev, next, word },      optional: which hop arrow has somewhere to go (false: greyed), and what one hop
//                                      is called in the arrows' names ('step': "Next step")
//   }
// level: 0 = a name only, 1 = name and headline, 2 = everything (the default).
//
//   algebraContent(d, ctx, level)      d = the node's data in the Algebra Map's tree ({ t: 'fam' | 'form' | 'part' | 'step', ... })
//       ctx = { nodes, edges, threads, families, short, itemsOf(n), stepsOf(part), idOf(d), toneOf(d), morph(id), hasMoment(ref),
//               concept(id) -> { title, short, href } | null, wider(id) -> [{ name, href }], places(n) -> [{ label, href }] }
//   atlasContent(n, ctx, level)        n = a statement, area or field of the Wider Map
//       ctx = { byId, fieldOf(n), statusOf(n) -> { word, cls, note }, kindWord, linksOf(n) -> [{ id, name, verb }],
//               sources(n) -> [{ text, href }], course(n) -> [{ text, href }], kids(n) -> [n], toneOf(n) }
//   oneContent(it, ctx, level)         it = an item of the One Map (js/one/items.js): a concept, trick, procedure, proof
//                                      format, problem or algebra form
//       ctx = { byId, uses(id), usedBy(id) -> [{ from, to, kind }], shown(item) -> is it in the focus, kindWord(item),
//               toneOf(item), crumbs(item) -> [{ id, text }], where(item), links(item) -> [{ text, href }], hasMoment(ref),
//               pathLen(item) -> how many steps its walk-through has (0: none) }
//       A move whose go is 'path:<item id>' starts that item's walk-through.
//   onePathContent(path, i, ctx)       step i (from 0) of a walk-through (pathOf in js/one/items.js), shown in the item
//                                      the step stands on: the step's own words, its algebra and its picture where the
//                                      data has them, and a value travelling in from the step before
const plain = (s) => String(s == null ? '' : s).replace(/\$([^$]*)\$/g, '$1').replace(/\\[a-zA-Z]+|[{}]/g, ' ').replace(/\s+/g, ' ').trim();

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
  out.summary = ctx.blurb ? ctx.blurb(n) : n.blurb || '';
  const st = ctx.statusOf(n);
  if (st) { out.badge = { text: st.word, cls: st.cls }; out.note = st.note || ''; }
  if (level < 2) return out;
  const kids = ctx.kids(n);
  block(n.level === 0 ? 'Areas' : n.level === 1 ? 'Statements' : 'Inside', 'moves', kids.map((k) => ({ text: k.name, sub: ctx.statusOf(k) ? ctx.statusOf(k).word : '', go: k.id })));
  block('Linked statements', 'moves', ctx.linksOf(n).map((l) => ({ text: l.name, sub: l.verb || '', go: l.id })));
  block('In this course', 'links', ctx.course(n));
  block('Sources', 'links', ctx.sources(n));
  for (const l of ctx.linksOf(n)) if (l.into && out.tokens.length < 3) out.tokens.push({ from: l.id, tex: l.tex || '', text: l.name });
  return out;
}

// What an item of the One Map shows. The words are the rows' own; the blocks are its relations, sorted by layer:
// what it uses above, what uses it below. Every line of a block is a move that opens that item.
const ONE_OUT = { needs: 'Needs', 'uses:ideas': 'Ideas it uses', 'uses:moves': 'Moves it uses', 'uses:practice': 'Problems it uses', 'uses:forms': 'Forms it uses', example: 'Shown on these problems', form: 'Written in these forms', op: 'Built from' };
const ONE_IN = { needs: 'Feeds', 'uses:ideas': 'Ideas that use it', 'uses:moves': 'Moves that use it', 'uses:practice': 'Problems that use it', 'uses:forms': 'Forms that use it', example: 'Tricks and formats it shows', 'form:ideas': 'Ideas written in it', 'form:moves': 'Moves written in it', 'form:practice': 'Problems written in it', op: 'Leads to' };
export function oneContent(it, ctx, level = 2) {
  const row = it.row;
  const out = { id: it.id, kind: it.kind, tone: ctx.toneOf(it), kicker: ctx.kindWord(it), title: it.title, crumbs: ctx.crumbs ? ctx.crumbs(it) : [], tex: '', summary: '', why: '', note: '', badge: null, players: [], blocks: [], tokens: [], where: ctx.where ? ctx.where(it) : '' };
  const block = (title, type, items) => { if (items && items.length) out.blocks.push({ title, type, items }); };
  if (it.kind === 'concept') { out.tex = row.formula || ''; out.summary = row.statement || ''; out.note = row.plain || ''; }
  else if (it.kind === 'trick') { out.summary = row.cue ? `**Cue.** ${row.cue}` : ''; out.note = row.move ? `**Move.** ${row.move}` : ''; out.why = row.why ? `Why: ${row.why}` : ''; }
  else if (it.kind === 'proc') { out.summary = row.when ? `**When you see** ${row.when}` : ''; out.note = row.recipe || ''; }
  else if (it.kind === 'proof') { out.summary = row.when ? `**When you see** ${row.when}` : ''; out.note = row.idea || ''; }
  else if (it.kind === 'problem') { out.kicker = `${ctx.kindWord(it)} · ${it.title}`; out.title = it.short || it.title; out.summary = row.statement || ''; }
  else if (it.kind === 'form') { out.tex = row.tex || ''; out.summary = row.blurb || ''; }
  if (level < 2) return out;
  if (it.kind === 'concept' && ctx.hasMoment && ctx.hasMoment(`concept:${row.id}`)) out.players.push({ type: 'moment', id: `concept:${row.id}` });
  if (it.kind === 'trick') {
    if (ctx.hasMoment && ctx.hasMoment(`trick:${row.id}`)) out.players.push({ type: 'moment', id: `trick:${row.id}` });
    if (row.example && row.example.text) block('Example', 'prose', [{ text: row.example.text }]);
  }
  if (it.kind === 'proc') {
    block('Steps', 'prose', (row.steps || []).map((s, i) => ({ text: `**${i + 1}.** ${s.do || ''}${s.why ? ` Why: ${s.why}` : ''}` })));
    if (row.result) block('You end with', 'prose', [{ text: row.result }]);
  }
  if (it.kind === 'proof') {
    if (row.skeleton) block('The format in one line', 'prose', [{ text: row.skeleton }]);
    block('The format, line by line', 'prose', (row.template || []).map((s) => ({ text: `${s.line || ''}${s.why ? ` Why: ${s.why}` : ''}` })));
  }
  if (it.kind === 'problem') out.players.push({ type: 'ladder', id: row.id });
  if (it.kind === 'form') block('Identities', 'idents', (row.identities || []).map((x) => ({ tex: x.tex, note: x.note || '' })));
  const steps = ctx.pathLen ? ctx.pathLen(it) : 0;
  if (steps) block('On the map', 'moves', [{ text: 'Step through it on the map', sub: `${steps} steps, each on the idea or move it uses`, go: `path:${it.id}` }]);
  if (it.kind !== 'problem' && Array.isArray(row.traps) && row.traps.length) block('Traps', 'prose', row.traps.map((t) => ({ text: String(t) })));
  // Where it lives elsewhere on the site, before the long lists.
  block('Elsewhere on the site', 'links', ctx.links ? ctx.links(it) : []);
  // Its column through the layers: what it uses, then what uses it.
  const move = (o) => ({ text: o.title, sub: `${ctx.kindWord(o)}${o.kind === 'problem' && o.short ? ` · ${o.short}` : ''}`, tone: ctx.toneOf(o), go: o.id });
  const groups = new Map();
  const put = (title, o) => { if (!title || !o || (ctx.shown && !ctx.shown(o))) return; if (!groups.has(title)) groups.set(title, []); groups.get(title).push(move(o)); };
  for (const r of ctx.uses(it.id)) { const o = ctx.byId.get(r.to); put(ONE_OUT[r.kind === 'uses' ? `uses:${o.layer}` : r.kind], o); }
  for (const r of ctx.usedBy(it.id)) { const o = ctx.byId.get(r.from); put(ONE_IN[r.kind === 'uses' || r.kind === 'form' ? `${r.kind}:${o.layer}` : r.kind], o); }
  for (const title of [...Object.values(ONE_OUT), ...Object.values(ONE_IN)]) if (groups.has(title)) block(title, 'moves', groups.get(title));
  // What travels in along the lines: the formula of an idea or a form it uses.
  for (const r of ctx.uses(it.id)) {
    const o = ctx.byId.get(r.to);
    if (out.tokens.length >= 3 || (ctx.shown && !ctx.shown(o))) continue;
    const t = o.kind === 'form' ? o.row.tex : o.kind === 'concept' ? o.row.formula : '';
    if (t) out.tokens.push({ from: o.id, tex: t, text: plain(o.title) });
  }
  return out;
}

export function onePathContent(path, i, ctx) {
  const st = path.steps[i];
  const owner = ctx.byId.get(path.id);
  const at = ctx.byId.get(ctx.standsOn ? ctx.standsOn(st) : st.at);
  const out = { id: at.id, kind: 'step', tone: ctx.toneOf(at), kicker: `Step ${st.n} of ${path.steps.length} · ${plain(owner.title)}`, title: st.title, crumbs: [{ id: owner.id, text: plain(owner.kind === 'problem' && owner.short ? owner.short : owner.title) }],
    tex: st.tex || '', summary: st.text, why: '', note: '', badge: null, players: [], blocks: [], tokens: [], where: `Step ${st.n} of ${path.steps.length}`,
    hops: { prev: i > 0, next: i < path.steps.length - 1, word: 'step' } };
  // The step's own animations first; if it has none, the ones of the idea it stands on.
  const own = st.morph || st.moment;
  const morph = own ? st.morph : st.lent.morph;
  const moment = own ? st.moment : st.lent.moment;
  if (moment) out.players.push({ type: 'moment', id: moment });
  if (morph) out.players.push({ type: 'morph', id: morph.id, step: morph.step || 0 });
  if (!own && (morph || moment)) out.note = `The moving picture is the one for ${plain(at.title)}, which this step uses.`;
  const rests = st.rests.map((id) => ctx.byId.get(id)).filter((o) => o && (!ctx.shown || ctx.shown(o)));
  if (rests.length) out.blocks.push({ title: 'This step rests on', type: 'moves', items: rests.map((o) => ({ text: o.title, sub: ctx.kindWord(o), tone: ctx.toneOf(o), go: o.id })) });
  out.blocks.push({ title: 'The whole walk', type: 'moves', items: [{ text: plain(owner.kind === 'problem' && owner.short ? owner.short : owner.title), sub: `Back to the ${ctx.kindWord(owner).toLowerCase()} itself`, tone: ctx.toneOf(owner), go: owner.id }] });
  // What travels in: from where the step before stood, else from the item being walked through.
  const prev = i > 0 ? ctx.byId.get(ctx.standsOn ? ctx.standsOn(path.steps[i - 1]) : path.steps[i - 1].at) : null;
  const from = prev && prev.id !== at.id ? prev : owner.id !== at.id ? owner : null;
  if (from) out.tokens.push({ from: from.id, tex: from.kind === 'concept' ? from.row.formula || '' : from.kind === 'form' ? from.row.tex || '' : '', text: i > 0 ? `Step ${st.n - 1}` : plain(owner.title) });
  return out;
}
