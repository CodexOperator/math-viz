// js/mindmap/panel.js — what the side panel (bottom sheet on a phone) shows for a concept, a contrast pair, or nothing.
// Owner: UI-C (mind-map). Data strings only go through rich() / textContent / KaTeX.
import { h, rich, richEl, titleEl, refChip, trapList, plainOf, safe } from '../core/rich.js';
import { tex } from '../core/katex.js';
import { splitTex } from '../core/fitmath.js';
import { get, usesOfConcept, problems, inFocus, routeOf } from '../data/index.js';
import { focusById } from '../data/focus.js';
import { joinHash } from '../core/focus.js';
import { stationById } from '../registry.js';
import { contrastsOf } from './contrasts.js';

export const KIND_WORD = { rule: 'Rule', definition: 'Definition', theorem: 'Theorem', fact: 'Fact', skill: 'Skill' };
const FOLLOW_WORD = { yes: 'You can follow this', mostly: 'Mostly within reach', 'idea-only': 'Idea only at this level', no: 'Beyond this course' };

function shortSource(p) {
  const s = p.source || {};
  if (s.kind === 'review' && !p.t1) return `Review: ${String(s.cat || '').replace(/^Complex /, '')} #${s.n ?? ''}`.trim();
  return s.label || p.id;
}

// A chip that selects another concept on the map. It is a real link (deep link), intercepted by the station.
export function conceptChip(c, env, opts = {}) {
  const node = env.graph.byId.get(c.id);
  const a = h('a', { class: 'mm-cchip', href: env.ctx.href(routeOf('concept', c.id)), 'data-concept': c.id, 'data-tone': env.toneOf(c), 'data-state': node ? node.state : 'hidden', title: c.short || null });
  a.append(titleEl('span', null, c.title));
  if (opts.level !== false) a.append(h('span', { class: 'mm-cchip-level', 'aria-label': `level ${c.level}` }, String(c.level)));
  return a;
}

// ---- the headline formula. The panel is narrow (a phone sheet is 328 px), so the formula is fitted here, the way place
// headlines are: break it at its main arrow, then shrink it down to 0.74, and only then let it scroll with an edge fade.
// It is measured again when the maths fonts arrive and when the panel changes width.
const ARROWS = ['\\Longleftrightarrow', '\\Leftrightarrow', '\\iff', '\\Longrightarrow', '\\Rightarrow', '\\implies', '\\longmapsto', '\\mapsto'];
function splitAtArrow(src) {
  const s = String(src);
  if (/\\\\|\\begin\{/.test(s)) return null;
  let depth = 0;
  const hits = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === '\\') {
      const m = /^\\[a-zA-Z]+/.exec(s.slice(i));
      if (!m) { i++; continue; }
      if (m[0] === '\\left') depth++;
      else if (m[0] === '\\right') depth--;
      else if (depth === 0 && ARROWS.includes(m[0])) hits.push(i);
      i += m[0].length - 1;
    }
  }
  const ok = hits.filter((i) => i > 4 && i < s.length - 4);
  if (!ok.length) return safe(() => splitTex(s), null);
  const mid = s.length / 2;
  ok.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  const a = s.slice(0, ok[0]).replace(/(\\[ ,;:!]|\\quad|\\qquad|[,\s])+$/, '');
  return `\\begin{gathered} ${a} \\\\ {}${s.slice(ok[0])} \\end{gathered}`;
}
function fitFormula(d) {
  const src = d.dataset.tex;
  if (!src || !d.isConnected) return;
  const cs = getComputedStyle(d);
  const avail = d.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  if (avail <= 0) return;
  if (d.dataset.fitw === String(Math.round(avail)) && d.dataset.fonts === fontsKey()) return;
  const wide = () => { let w = 0; for (const b of d.querySelectorAll('.katex-display > .katex > .katex-html > .base')) w = Math.max(w, b.offsetLeft + b.offsetWidth - (b.parentElement.firstElementChild || b).offsetLeft); return w; };
  d.style.setProperty('--fit', '1');
  d.classList.remove('is-scroll');
  if (d.dataset.split) { delete d.dataset.split; tex(d, src, { display: true }); }
  let nat = wide();
  if (nat > avail) {
    const two = splitAtArrow(src);
    if (two) {
      tex(d, two, { display: true });
      if (d.classList.contains('tex-error')) tex(d, src, { display: true }); else { d.dataset.split = '1'; nat = wide(); }
    }
  }
  if (nat > avail) {
    const ratio = avail / nat;
    if (ratio >= 0.74) d.style.setProperty('--fit', String(Math.floor(ratio * 98) / 100));
    else { d.style.setProperty('--fit', '0.76'); d.classList.add('is-scroll'); }
  }
  d.dataset.fitw = String(Math.round(avail));
  d.dataset.fonts = fontsKey();
}
const fontsKey = () => { try { return document.fonts.status; } catch { return 'x'; } };
let formulaRO = null;
let fontsHooked = false;
export function formulaEl(src, env) {
  const d = h('div', { class: 'mm-formula' });
  try { tex(d, src, { display: true }); d.dataset.tex = String(src); } catch { d.textContent = String(src); return d; }
  const run = () => safe(() => { fitFormula(d); if (env && env.formulaFitted) env.formulaFitted(); });
  // The maths fonts are fetched the first time a formula is drawn, so widths change after the first frame: fit again
  // each time a batch of fonts lands.
  const refit = () => { delete d.dataset.fitw; run(); };
  try { requestAnimationFrame(() => { run(); try { document.fonts.ready.then(() => { if (d.isConnected) refit(); }); } catch { /* no font API */ } }); } catch { /* no frame clock */ }
  try { if (!fontsHooked) { fontsHooked = true; document.fonts.addEventListener('loadingdone', () => { for (const x of document.querySelectorAll('.mm-formula[data-tex]')) { delete x.dataset.fitw; safe(() => fitFormula(x)); } }); } } catch { /* no font API */ }
  try {
    if (!formulaRO) formulaRO = new ResizeObserver((list) => { for (const e of list) safe(() => fitFormula(e.target)); });
    formulaRO.observe(d);
  } catch { /* no ResizeObserver: the first fit stands */ }
  return d;
}

function section(title, body, cls) {
  if (!body) return null;
  return h('section', { class: `mm-sec${cls ? ' ' + cls : ''}` }, h('h3', { class: 'kicker' }, title), body);
}
function chipList(items, make, label) {
  const chips = items.map(make).filter(Boolean);
  if (!chips.length) return null;
  return h('div', { class: 'mm-chiprow', role: 'group', 'aria-label': label }, chips);
}

function headRow(env, onClose) {
  const row = h('div', { class: 'mm-panel-top' });
  const grow = h('button', { type: 'button', class: 'mm-sheet-grip', id: 'mindmap-panel-grow', 'aria-expanded': 'false', 'aria-label': 'Show the details', title: 'Open or shrink the sheet' },
    h('span', { class: 'mm-sheet-bar', 'aria-hidden': 'true' }), h('span', { class: 'mm-sheet-word', 'aria-hidden': 'true' }, 'Details'));
  grow.addEventListener('click', () => env.toggleSheet());
  const close = h('button', { type: 'button', class: 'mm-x', id: 'mindmap-panel-close', 'aria-label': 'Close the panel', title: 'Close' }, '×');
  close.addEventListener('click', onClose);
  row.append(grow, close);
  return row;
}

// ---- the chain: direct prerequisites as a ladder, a "trace to" picker with the shortest chain, what it powers.
function needRow(x, env) {
  const { graph } = env;
  const li = h('li', { class: 'mm-need' });
  const a = conceptChip(x, env);
  a.classList.add('mm-need-link');
  if (x.short) a.append(titleEl('span', { class: 'mm-need-short' }, x.short));
  li.append(a);
  const deeper = graph.byId.has(x.id) ? graph.needs(x.id).map((id) => graph.byId.get(id).c) : [];
  if (deeper.length) {
    const d = h('details', { class: 'mm-then', id: `mindmap-then-${x.id}` }, h('summary', null, `then needs ${deeper.length}`),
      h('div', { class: 'mm-chiprow' }, deeper.map((y) => conceptChip(y, env))));
    li.append(d);
  }
  return li;
}

function traceBlock(c, env) {
  const { graph } = env;
  const anc = [...graph.ancestors(c.id)].map((id) => graph.byId.get(id)).filter(Boolean);
  const desc = [...graph.descendants(c.id)].map((id) => graph.byId.get(id)).filter(Boolean);
  if (!anc.length && !desc.length) return null;
  const tr = env.trace();
  const onPath = !!tr && tr.path.includes(c.id);
  const box = h('div', { class: 'mm-trace', id: 'mindmap-trace' });
  const sel = h('select', { id: 'mindmap-trace-to', class: 'mm-trace-select', 'aria-label': 'Trace a chain from this concept to another one' }, h('option', { value: '' }, 'Pick a concept…'));
  // One group per level, nearest level first, so 99 options read as a short list of rows of the map.
  const group = (word, rows, order) => {
    const byLevel = new Map();
    rows.slice().sort((a, b) => order * (a.level - b.level) || a.index - b.index).forEach((n) => { if (!byLevel.has(n.level)) byLevel.set(n.level, []); byLevel.get(n.level).push(n); });
    for (const [level, ns] of byLevel) {
      const L = graph.levels.find((x) => x.level === level);
      const og = h('optgroup', { label: `${word} · Level ${level}${L ? `: ${plainOf(L.title)}` : ''}` });
      ns.forEach((n) => og.append(h('option', { value: n.id }, plainOf(n.c.title))));
      sel.append(og);
    }
  };
  group('Rests on', anc, -1);
  group('Powers', desc, 1);
  sel.addEventListener('change', () => { if (sel.value) env.setTrace(c.id, sel.value); });
  box.append(h('label', { class: 'mm-trace-label', for: 'mindmap-trace-to' }, 'Trace to'), sel);
  if (!onPath) return box;

  // The chain itself: dependent on top, foundation at the bottom, the way the map is drawn.
  const [top, bottom] = [tr.path[0], tr.path[tr.path.length - 1]];
  const ends = [graph.byId.get(top), graph.byId.get(bottom)];
  const hops = tr.path.length - 1;
  const same = (p, q) => !!p && !!q && p.length === q.length && p.every((x, i) => x === q[i]);
  const main = safe(() => graph.route(top, bottom), null) || { path: null, proof: false };
  const shortest = graph.path(top, bottom);
  const kind = same(tr.path, main.path) && main.proof ? 'the route through its proof'
    : same(tr.path, shortest) ? 'the shortest chain' : `by way of ${plainOf(graph.byId.get(tr.path[1]).c.title)}`;
  box.append(h('p', { class: 'mm-trace-head', id: 'mindmap-trace-head' },
    titleEl('strong', null, `${ends[0].c.title} back to ${ends[1].c.title}`), ` · ${hops} step${hops === 1 ? '' : 's'}, ${kind}`));
  // Other routes sit above the ladder: one per direct prerequisite of the top concept that also reaches the bottom one,
  // plus the shortest chain when none of those is it.
  const routes = graph.needs(top).map((v) => ({ v, path: v === bottom ? [top, bottom] : graph.path(top, bottom, v) })).filter((r) => r.path && r.path[1] === r.v);
  if (shortest && !routes.some((r) => same(r.path, shortest))) routes.push({ v: 'shortest', path: shortest });
  if (routes.length > 1) {
    const row = h('div', { class: 'mm-routes', id: 'mindmap-routes', role: 'group', 'aria-label': 'Other routes between the same two concepts' }, h('span', { class: 'mm-routes-label' }, 'Other routes'));
    for (const r of routes) {
      const on = same(tr.path, r.path);
      const b = h('button', { type: 'button', class: 'mm-route', 'aria-pressed': String(on), 'data-via': r.v, 'data-proof': main.proof && same(r.path, main.path) ? 'true' : null });
      b.append(titleEl('span', null, r.v === 'shortest' ? 'shortest' : `via ${graph.byId.get(r.v).c.title}`), h('span', { class: 'mm-route-n' }, ` · ${r.path.length - 1}`));
      if (main.proof && same(r.path, main.path)) b.append(h('span', { class: 'mm-route-tag' }, ' proof'));
      b.addEventListener('click', () => env.setTrace(top, bottom, r.v));
      row.append(b);
    }
    box.append(row);
  }
  const ol = h('ol', { class: 'mm-ladder', id: 'mindmap-ladder', 'aria-label': 'The chain, from the result down to the foundation' });
  tr.path.forEach((id, i) => {
    const n = graph.byId.get(id);
    const a = h('a', { class: 'mm-rung', href: env.ctx.href(routeOf('concept', id)), 'data-concept': id, 'data-tone': env.toneOf(n.c), 'aria-current': id === c.id ? 'step' : null });
    a.append(h('span', { class: 'mm-rung-no', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'mm-rung-level', 'aria-label': `level ${n.level}` }, `L${n.level}`), titleEl('span', { class: 'mm-rung-title' }, n.c.title));
    if (n.c.short) a.append(titleEl('span', { class: 'mm-rung-short' }, n.c.short));
    ol.append(h('li', { class: 'mm-rung-li', 'data-last': i === tr.path.length - 1 ? 'true' : null }, a, i < tr.path.length - 1 ? h('span', { class: 'mm-rung-arrow', 'aria-hidden': 'true' }, 'needs ↓') : null));
  });
  box.append(ol);
  const clear = h('button', { type: 'button', class: 'btn btn-quiet mm-trace-clear', id: 'mindmap-trace-clear' }, 'Clear the trace');
  clear.addEventListener('click', () => env.clearTrace());
  box.append(clear);
  return box;
}

function depthToggle(env, anc, desc) {
  const deep = env.depth() === 'all';
  const b = h('button', { type: 'button', class: 'mm-depth', id: 'mindmap-depth', 'aria-pressed': String(deep), title: 'On the map: light only the direct links, or the whole chain' },
    deep ? 'Map shows the whole chain. Show direct links only' : `Light the whole chain on the map (${anc} below, ${desc} above)`);
  b.addEventListener('click', () => env.setDepth(deep ? 'one' : 'all'));
  return b;
}

// ---- a concept
export function renderConcept(host, node, env) {
  const { graph, ctx, pairs } = env;
  const c = node.c;
  const uses = safe(() => usesOfConcept(c.id, ctx.focus), null) || { needs: [], feeds: [], tricks: [], procedures: [], proofs: [], problems: [], places: [] };
  const level = graph.levels.find((L) => L.level === c.level);
  host.replaceChildren();
  host.dataset.tone = env.toneOf(c);
  host.append(headRow(env, () => env.select(null)));

  const meta = h('div', { class: 'mm-meta' },
    h('span', { class: 'mm-kind', 'data-kind': c.kind }, KIND_WORD[c.kind] || c.kind),
    h('button', { type: 'button', class: 'mm-level-btn', id: 'mindmap-panel-level', title: 'Show this level on the map' }, `Level ${c.level}${level ? ` · ${level.title}` : ''}`));
  meta.querySelector('#mindmap-panel-level').addEventListener('click', () => env.showLevel(c.level));
  if (c.section) meta.append(h('span', { class: 'section-chip' }, `Howell ${c.section}`));
  if (node.state === 'faded' && ctx.focus === 't2') meta.append(h('span', { class: 'mm-tag' }, 'Test 1 groundwork'));
  if (node.state === 'faded' && ctx.focus === 'rh') meta.append(h('span', { class: 'mm-tag' }, 'Not used by the RH ladder'));
  if (c.follow && FOLLOW_WORD[c.follow]) meta.append(h('span', { class: 'mm-tag', 'data-follow': c.follow }, FOLLOW_WORD[c.follow]));
  host.append(meta, titleEl('h2', { class: 'mm-title', id: 'mindmap-panel-title', tabindex: '-1' }, c.title));

  // While a chain is being traced the ladder comes first, so tapping a rung keeps it under the thumb.
  const tracing = !!(env.trace() && env.trace().path.includes(c.id));
  const trace = safe(() => traceBlock(c, env), null);
  if (trace && tracing) host.append(section('Chain', trace, 'mm-sec-trace'));

  if (tracing) {
    const tr = env.trace();
    const i = tr.path.indexOf(c.id);
    host.append(h('p', { class: 'mm-peek-chain' }, h('strong', null, `Rung ${i + 1} of ${tr.path.length}`), titleEl('span', null, ` on the chain down to ${graph.byId.get(tr.path[tr.path.length - 1]).c.title}. The numbers on the map are the rungs.`)));
  } else if (c.formula) host.append(formulaEl(c.formula, env));

  if (tracing && c.formula) host.append(formulaEl(c.formula, env));
  // The statement. When it is on the professor's sheet, say so: this is the wording to memorize.
  const cite = [c.cite, c.book ? `book: ${c.book}` : null].filter(Boolean);
  const st = h('div', { class: `mm-statement${c.sheet ? ' is-sheet' : ''}` });
  st.append(h('div', { class: 'mm-statement-head' },
    h('span', { class: 'kicker' }, c.sheet ? 'Professor’s sheet wording' : KIND_WORD[c.kind] || 'Statement'),
    cite.length ? h('span', { class: 'mm-cite' }, cite[0] + (cite[1] ? ` (${cite[1]})` : '')) : null));
  st.append(richEl('p', null, c.statement || ''));
  host.append(st);

  if (c.plain) host.append(section('In plain words', richEl('p', { class: 'mm-plain' }, c.plain)));
  // The chain: what it needs directly (a ladder), a trace to any concept it rests on, what it powers directly.
  const anc = graph.ancestors(c.id).size;
  const desc = graph.descendants(c.id).size;
  const hiddenNeeds = (c.needs || []).map((id) => get('concept', id)).filter((x) => x && !graph.byId.has(x.id));
  const needs = [...graph.needs(c.id).map((id) => graph.byId.get(id).c), ...hiddenNeeds];
  const feeds = graph.feeds(c.id).map((id) => graph.byId.get(id).c);
  host.append(section(`Needs directly · ${needs.length}`,
    needs.length ? h('ul', { class: 'mm-needs', 'aria-label': 'Direct prerequisites' }, needs.map((x) => needRow(x, env))) : h('p', { class: 'muted' }, 'Nothing on this map. It is a starting point.'), 'mm-sec-needs'));
  if (trace && !tracing) host.append(section('Chain', trace, 'mm-sec-trace'));
  host.append(section(`Powers directly · ${feeds.length}`,
    chipList(feeds, (x) => conceptChip(x, env), 'What it powers') || h('p', { class: 'muted' }, ctx.focus === 't1' ? 'Nothing further in Test 1.' : 'Nothing further on this map. It is an end point.'), 'mm-sec-feeds'));
  if (anc > needs.length || desc > feeds.length) host.append(depthToggle(env, anc, desc));

  if (c.costume) host.append(section('Same tool, new costume', richEl('p', null, c.costume)));
  if ((c.traps || []).length) host.append(section('Traps', trapList(c.traps)));

  // Contrast callouts.
  for (const pair of contrastsOf(c.id, pairs)) {
    const others = pair.members.filter((m) => m.id !== c.id);
    const box = h('section', { class: 'mm-callout' }, h('h3', { class: 'kicker' }, others.length ? 'Do not mix up with' : 'Two things in one node'));
    if (others.length) box.append(chipList(others, (m) => conceptChip(m, env), 'Easy to mix up with'));
    const note = pair.notes.find((n) => n.trap) || pair.notes.find((n) => n.from.id === c.id) || pair.notes[0];
    if (note) box.append(richEl('p', null, note.text));
    const b = h('button', { type: 'button', class: 'btn mm-compare-btn', id: `mindmap-compare-${pair.id}` }, `Compare: ${pair.label}`);
    b.addEventListener('click', () => env.compare(pair.id));
    box.append(b);
    host.append(box);
  }

  const feeds0 = uses.feeds;
  const laterFeeds = feeds0.filter((x) => !graph.byId.has(x.id));
  if (laterFeeds.length && ctx.focus === 't1') {
    host.append(section('Later, in Test 2', chipList(laterFeeds, (x) => {
      const a = conceptChip(x, env);
      a.setAttribute('href', joinHash('all', routeOf('concept', x.id)));
      a.removeAttribute('data-concept');
      return a;
    }, 'What it powers after Test 1')));
  }

  // Tricks, procedures, proofs.
  const trickIds = [...new Set([...uses.tricks.map((t) => t.id), ...(c.tricks || []), ...(c.newTricks || [])])];
  const tricks = chipList(trickIds, (id) => refChip(`trick:${id}`, ctx), 'Tricks that use it');
  if (tricks) host.append(section('Tricks that use it', tricks));
  const how = chipList([...uses.procedures.map((p) => `proc:${p.id}`), ...uses.proofs.map((p) => `proof:${p.id}`)], (r) => refChip(r, ctx), 'Procedures and proofs that cite it');
  if (how) host.append(section('Procedures and proofs that cite it', how));

  // Problems. Test 1 problems are not tagged by concept, so for those list the problems at the concept's place.
  let probs = uses.problems.filter((p) => inFocus(p, ctx.focus));
  let probTitle = 'Problems that use it';
  if (!probs.length && c.place && (ctx.focus === 't1' || (c.focus || []).includes('t1'))) {
    probs = safe(() => problems({ place: c.place, focus: 't1' }), []);
    if (probs.length) probTitle = 'Test 1 problems at its place';
  }
  if (probs.length) {
    const ul = h('ul', { class: 'mm-problems' });
    const LIMIT = 8;
    probs.forEach((p, i) => {
      const li = h('li', { hidden: i >= LIMIT ? true : null },
        h('a', { href: ctx.href(routeOf('problem', p.id)), 'data-problem': p.id, title: plainOf(p.statement).slice(0, 160) },
          h('span', { class: 'source-badge', 'data-source': (p.source || {}).kind || 'text' }, p.kind === 'proof' ? 'proof' : (p.source || {}).kind === 'hw' ? 'HW' : (p.source || {}).kind || 'problem'),
          h('span', null, shortSource(p))));
      ul.append(li);
    });
    const body = h('div', null, ul);
    if (probs.length > LIMIT) {
      const more = h('button', { type: 'button', class: 'btn btn-quiet mm-more', id: 'mindmap-problems-more' }, `Show all ${probs.length}`);
      more.addEventListener('click', () => { for (const li of ul.children) li.hidden = false; more.remove(); });
      body.append(more);
    }
    host.append(section(`${probTitle} · ${probs.length}`, body));
  }

  // Where it is taught.
  if (c.place) {
    const chip = refChip(`place:${c.place}`, ctx, { class: 'btn mm-place' });
    const st2 = chip ? null : stationById(c.place);
    const link = chip || (st2 ? h('a', { class: 'btn mm-place', href: ctx.href(st2.id) }, st2.title) : null);
    if (link) host.append(section('Taught at', link));
  }
  if (c.read) host.append(section('Where to read it', h('p', { class: 'mm-read' }, String(c.read))));
  if (c.status && c.follow) host.append(h('p', { class: 'mm-foot muted' }, `Status of this node: ${c.status}.`));
}

// ---- a contrast pair
export function renderPair(host, pair, env) {
  host.replaceChildren();
  host.dataset.tone = 'warn';
  host.append(headRow(env, () => env.compare(null)));
  host.append(h('div', { class: 'mm-meta' }, h('span', { class: 'mm-kind', 'data-kind': 'contrast' }, 'Easy to mix up')),
    titleEl('h2', { class: 'mm-title', id: 'mindmap-panel-title', tabindex: '-1' }, pair.label));
  const grid = h('div', { class: 'mm-versus', 'data-n': String(pair.members.length) });
  for (const c of pair.members) {
    const card = h('article', { class: 'mm-versus-card', 'data-tone': env.toneOf(c) });
    const open = h('a', { class: 'mm-versus-title', href: env.ctx.href(routeOf('concept', c.id)), 'data-concept': c.id });
    open.append(titleEl('span', null, c.title));
    card.append(open);
    if (c.formula) card.append(formulaEl(c.formula, env));
    card.append(richEl('p', { class: 'mm-versus-statement' }, c.statement || ''));
    grid.append(card);
  }
  host.append(grid);
  if (pair.sides.length > 1 && pair.members.length === 1) {
    host.append(h('ul', { class: 'mm-sides' }, pair.sides.map((s) => titleEl('li', null, s.label))));
  }
  if (pair.notes.length) {
    const ul = h('ul', { class: 'mm-diff' });
    for (const n of pair.notes) {
      const li = h('li', { 'data-trap': n.trap ? 'true' : null });
      if (pair.members.length > 1) li.append(titleEl('strong', null, `${n.from.title}: `));
      rich(li, n.text, { append: true });
      ul.append(li);
    }
    host.append(section('The difference', ul));
  }
}

// ---- nothing selected: how to read the map
export function renderEmpty(host, env) {
  const { graph, ctx } = env;
  const f = focusById(ctx.focus);
  host.replaceChildren();
  host.dataset.tone = '';
  const lit = graph.nodes.filter((n) => n.state === 'lit').length;
  const faded = graph.nodes.length - lit;
  const what = ctx.focus === 't1' ? `${lit} Test 1 concepts.`
    : ctx.focus === 't2' ? `${lit} Test 2 concepts. The ${faded} faint ones are the Test 1 groundwork they stand on.`
      : ctx.focus === 'rh' ? `${lit} concepts: the RH ladder and the course concepts it rests on.${faded ? ` ${faded} more are faint.` : ''}`
        : `${lit} concepts, the whole class.`;
  host.append(h('h2', { class: 'mm-title', id: 'mindmap-howto-title' }, f ? `${f.label}: how to read this` : 'How to read this'),
    h('p', null, what),
    h('ol', { class: 'mm-howto' },
      h('li', null, 'Foundations sit at the bottom. Each row rests on the rows under it.'),
      h('li', null, 'Arrows run up and to the right: from what you need to what it gives you.'),
      h('li', null, 'Pick a concept. Green marks what it needs directly, purple what it powers directly.'),
      h('li', null, 'Use “Trace to” in the panel to walk the chain from a result down to any foundation, one step at a time.')));
}

// ---- a deep link to a concept this focus does not draw
export function renderHidden(host, id, env) {
  const c = get('concept', id);
  if (!c) return false;
  host.replaceChildren();
  host.dataset.tone = '';
  host.append(headRow(env, () => env.select(null)));
  const where = (c.focus || []).includes('rh') ? 'rh' : 'all';
  const f = focusById(where);
  host.append(titleEl('h2', { class: 'mm-title', id: 'mindmap-panel-title', tabindex: '-1' }, c.title),
    h('p', null, 'This concept is not on the map for this focus.'),
    h('a', { class: 'btn btn-primary', id: 'mindmap-open-elsewhere', href: joinHash(f && f.enabled ? where : 'all', routeOf('concept', c.id)) }, f && f.enabled ? `Open it in the ${f.label} map` : 'Open it in the Final map'));
  return true;
}
