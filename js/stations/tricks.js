// js/stations/tricks.js — the trick deck (ARCHITECTURE 4.7). Owner: UI-B.
// Every trick is a card: cue → move → why, a worked example, the same trick in other costumes, and links to every
// procedure, proof type, place, concept and problem that uses it. Drill mode shows only the cue; tap to see the move.
// Focus-aware: Test 2 / Final show the 16 course tricks; the RH focus adds tricks 17 to 24 and says which course
// trick each one generalizes. Routes: #tricks, #tricks-<id> (opens one), #tricks-drill (drill mode).
import { h, rich, richEl, titleEl, refChip, trapList, addStyle, safe, plainOf } from '../core/rich.js';
import { problemCard } from '../core/reveal.js';
import { stepExtras } from '../core/step-extras.js';
import { get, list, usesOfTrick, isRh, resolveRef } from '../data/index.js';
import { focusById } from '../data/focus.js';
import { ALL_THREADS, threadLabel } from '../registry.js';

const CSS = `
.tricks-bar { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-3); align-items: center; }
.tricks-bar .grow { flex: 1 1 auto; }
.tricks-status { color: var(--text-muted); font-size: 0.92rem; margin: 0; }
.tricks-grid { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr)); margin: 0; padding: 0; list-style: none; align-items: start; }
.tricks-grid > li { min-width: 0; }
.trick-card { display: grid; gap: var(--space-2); min-width: 0; padding: var(--space-3); border: 1px solid var(--border); border-top: 4px solid var(--tone, var(--border-strong)); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
.trick-card.is-target { outline: 3px solid var(--focus); outline-offset: 2px; }
.trick-card[data-open="true"] { grid-column: 1 / -1; }
.tricks-grid > li:has(> .trick-card[data-open="true"]) { grid-column: 1 / -1; }
.trick-head { display: flex; gap: var(--space-2); align-items: baseline; flex-wrap: wrap; }
.trick-num { font-family: var(--font-display); font-size: 1.5rem; font-weight: 700; color: var(--tone, var(--accent)); line-height: 1; min-width: 1.6rem; }
.trick-name { margin: 0; font-size: 1.15rem; flex: 1 1 10rem; min-width: 0; }
.trick-flow { margin: 0; display: grid; gap: var(--space-2); }
.trick-flow > div { min-width: 0; }
.trick-flow dt { font-size: 0.74rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.trick-flow dd { margin: 0; overflow-wrap: anywhere; }
.trick-flow dd.trick-move { font-weight: 600; font-size: 1.04rem; padding-left: var(--space-2); border-left: 3px solid var(--tone, var(--accent)); }
.trick-flow dd.trick-why { color: var(--text-muted); font-size: 0.95rem; }
.trick-flow .rich-math { max-width: 100%; display: inline-block; overflow-x: auto; overflow-y: hidden; vertical-align: middle; }
.trick-cover { width: 100%; min-height: 4.5rem; padding: var(--space-2) var(--space-3); border: 2px dashed var(--border-strong); border-radius: var(--radius-sm); background: var(--surface-2); color: var(--text); font: inherit; font-weight: 600; cursor: pointer; }
.trick-cover:hover { border-style: solid; }
.trick-more { display: grid; gap: var(--space-3); padding-top: var(--space-2); border-top: 1px solid var(--border); min-width: 0; }
.trick-more h4 { margin: 0 0 var(--space-1); font-size: 0.78rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted); }
.trick-more section { min-width: 0; }
.trick-costumes { margin: 0; padding-left: 1.2rem; display: grid; gap: var(--space-1); }
.trick-from { padding: var(--space-2) var(--space-3); border: 1px solid var(--border); border-left: 4px solid var(--polar); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface-2); }
.trick-from p { margin: 0 0 var(--space-1); }
.trick-whybox > summary { min-height: 2.25rem; display: inline-flex; align-items: center; color: var(--text-muted); font-size: 0.88rem; font-weight: 600; cursor: pointer; }
.trick-whybox > .trick-why { margin: 0 0 var(--space-1); color: var(--text-muted); font-size: 0.95rem; overflow-wrap: anywhere; }
.trick-whybox .rich-math { max-width: 100%; display: inline-block; overflow-x: auto; overflow-y: hidden; vertical-align: middle; }
.trick-uses { margin: 0; display: grid; gap: var(--space-1); }
.trick-uses > div { display: grid; grid-template-columns: minmax(0, 9.5rem) minmax(0, 1fr); gap: 0 var(--space-2); align-items: baseline; }
.trick-uses dt { font-size: 0.84rem; font-weight: 600; color: var(--text-muted); }
.trick-uses dd { margin: 0; font-size: 0.93rem; line-height: 1.7; }
.trick-uses .sep { color: var(--border-strong); }
.trick-link { color: var(--text); text-decoration: underline; text-decoration-color: var(--border-strong); text-underline-offset: 3px; padding: 0.15rem 0; }
.trick-link:hover { text-decoration-color: currentColor; }
.trick-problems > summary { min-height: 2.25rem; display: inline-flex; align-items: center; color: var(--text-muted); font-size: 0.88rem; font-weight: 600; cursor: pointer; }
@media (max-width: 30rem) { .trick-uses > div { grid-template-columns: minmax(0, 1fr); } #tricks-threads { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding-bottom: 4px; } #tricks-threads .chip { flex: none; white-space: nowrap; } }
.trick-actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.trick-actions .btn { min-height: 2.4rem; }
.trick-card .chips .chip { min-height: 1.9rem; font-size: 0.86rem; padding: 0 0.6rem; }
.tricks-group-title { margin: var(--space-4) 0 var(--space-2); }
@media print {
  .trick-card { box-shadow: none; break-inside: avoid; }
  .trick-cover { display: none; }
}
`;

// "Professor review: Cauchy's Integral Formula #1" -> "Review: Cauchy's Integral Formula #1"
const shortLabel = (p) => String((p.source && p.source.label) || p.id).replace(/^Professor review: /, 'Review: ');

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export function mount(el, ctx) {
  const off = [addStyle('tricks', CSS)];
  const focus = ctx.focus || 't2';
  const href = ctx.href;
  const all = safe(() => list('trick', focus), []) || [];
  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : null;
  let mode = token === 'drill' ? 'drill' : 'deck';
  let thread = 'all';
  let order = all.map((t) => t.id);
  const opened = new Set();
  const revealed = new Set();
  const whyOpen = new Set();
  let target = token && token !== 'drill' && all.some((t) => t.id === token) ? token : null;
  if (target) opened.add(target);

  const rhCount = all.filter((t) => isRh(t.id)).length;
  const courseCount = all.length - rhCount;
  const title = !all.length ? 'The Tricks' : rhCount ? `The ${all.length} Tricks: ${courseCount} from the course, ${rhCount} new` : `The ${all.length} Tricks`;
  const lede = rhCount
    ? 'The same small moves in new costumes. Tricks 1 to 16 are the course. Tricks 17 to 24 are what the Riemann Hypothesis map adds, and each one says which course trick it grows out of.'
    : 'A small set of moves that come back in different costumes. Learn the cue, say the move, know why it is legal.';
  el.append(h('header', { class: 'station-header' }, h('h1', null, title), h('p', { class: 'station-lede' }, lede)));

  if (!all.length) {
    el.append(emptyNote(ctx, 'tricks', 'The tricks belong to Test 2. Test 1 has its own spine on the map: one point, two addresses.'));
    return () => { for (const f of off.splice(0)) safe(f); };
  }

  // ---- toolbar
  const segDeck = h('button', { type: 'button', id: 'tricks-mode-deck', 'aria-pressed': 'true' }, 'Deck');
  const segDrill = h('button', { type: 'button', id: 'tricks-mode-drill', 'aria-pressed': 'false' }, 'Drill');
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Deck or drill' }, segDeck, segDrill);
  const shuffleBtn = h('button', { type: 'button', class: 'btn', id: 'tricks-shuffle' }, 'Shuffle');
  const resetBtn = h('button', { type: 'button', class: 'btn btn-quiet', id: 'tricks-order' }, 'In order');
  const hideBtn = h('button', { type: 'button', class: 'btn', id: 'tricks-hide-all' }, 'Cover all again');
  const status = h('p', { class: 'tricks-status', id: 'tricks-status', role: 'status' });

  const threadIds = [...new Set(all.map((t) => t.thread).filter(Boolean))];
  const threadChips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filter by story thread', id: 'tricks-threads' });
  const threadBtns = new Map();
  const addThread = (id, label, tone) => {
    const b = h('button', { type: 'button', class: 'chip', id: `tricks-thread-${id.toLowerCase()}`, 'aria-pressed': String(id === thread), 'data-thread': tone || null }, titleEl('span', null, label));
    b.addEventListener('click', () => { thread = id; paint(); });
    threadBtns.set(id, b);
    threadChips.append(b);
  };
  addThread('all', `All ${all.length}`);
  for (const id of threadIds) {
    const th = ALL_THREADS.find((t) => t.id === id);
    addThread(id, th ? threadLabel(th) : id, id);
  }
  if (rhCount) addThread('rh', `New for RH (${rhCount})`);

  el.append(h('section', { class: 'panel no-print', id: 'tricks-toolbar', 'aria-label': 'Deck controls' },
    h('div', { class: 'tricks-bar' }, seg, shuffleBtn, resetBtn, hideBtn, h('span', { class: 'grow' })),
    h('div', { style: 'margin-top: var(--space-2)' }, threadChips), status));

  const grid = h('ul', { class: 'tricks-grid', id: 'tricks-grid' });
  el.append(grid);

  // ---- one card
  function more(t) {
    const box = h('div', { class: 'trick-more', id: `tricks-${t.id}-more` });
    const uses = safe(() => usesOfTrick(t.id, focus), {}) || {};
    const sec = (titleText, ...kids) => { const k = kids.flat().filter(Boolean); if (k.length) box.append(h('section', null, h('h4', null, titleText), k)); };

    if (t.generalizes || (uses.from && uses.from.length && isRh(t.id))) {
      const from = h('div', { class: 'trick-from' });
      if (t.generalizes) from.append(richEl('p', null, t.generalizes));
      const chips = (uses.from || []).map((c) => refChip(`trick:${c.id}`, ctx, { class: 'chip', kind: false })).filter(Boolean);
      if (chips.length) from.append(h('div', { class: 'chips' }, chips));
      sec('Generalizes this course trick', from);
    }
    if (uses.grows && uses.grows.length && !isRh(t.id)) {
      sec('Grows into (Riemann Hypothesis map)', h('div', { class: 'chips' }, uses.grows.map((c) => refChip(`trick:${c.id}`, ctx, { class: 'chip', kind: false })).filter(Boolean)));
    }
    if (t.example && (t.example.text || t.example.problem)) {
      const kids = [];
      if (t.example.text) kids.push(richEl('p', { style: 'margin: 0 0 var(--space-2)' }, t.example.text));
      const p = t.example.problem ? get('problem', t.example.problem) : null;
      if (p) kids.push(safe(() => problemCard(p, ctx, { idPrefix: `tricks-${t.id}-ex`, compact: true })));
      sec('Worked example', kids);
    }
    if ((t.costumes || []).length) {
      const ul = h('ul', { class: 'trick-costumes' });
      for (const c of t.costumes) {
        const li = richEl('li', null, c.text || '');
        const p = c.problem ? get('problem', c.problem) : null;
        if (p) li.append(' ', h('a', { class: 'ref-chip', 'data-kind': 'problem', href: href(`bank-${p.id}`) }, (p.source && p.source.label) || p.id));
        ul.append(li);
      }
      sec('The same trick in other costumes', ul);
    }
    const traps = trapList(t.traps);
    if (traps) sec('Traps', traps);
    // Where it is used: one labelled line of text links per kind, not a wall of chips.
    const linksOf = (kind, rows) => (rows || []).map((r) => {
      const x = safe(() => resolveRef(`${kind}:${r.id || r}`), null);
      if (!x || !x.item) return null;
      const text = kind === 'place' ? (x.item.short || x.title) : kind === 'proof' ? (x.item.name || x.title) : x.title;
      return titleEl('a', { class: 'trick-link', href: href(x.route), 'data-ref': `${kind}:${x.id}`, 'data-kind': kind }, text);
    }).filter(Boolean);
    const placeIds = [...new Set([...(t.places || []), ...(uses.places || []).map((p) => p.id)])];
    const rows = [['Definitions and theorems', linksOf('concept', t.concepts)], ['Procedures', linksOf('proc', uses.procedures)], ['Proof types', linksOf('proof', uses.proofs)], ['Places', linksOf('place', placeIds)]].filter((r) => r[1].length);
    if (rows.length) {
      const dl = h('dl', { class: 'trick-uses' });
      for (const [name, links] of rows) {
        const dd = h('dd', null);
        links.forEach((a, i) => { if (i) dd.append(h('span', { class: 'sep', 'aria-hidden': 'true' }, ' · ')); dd.append(a); });
        dl.append(h('div', null, h('dt', null, name), dd));
      }
      sec('Where it is used', dl);
    }
    const probs = (uses.problems || []).filter((p) => focus === 'rh' || focus === 'all' || !Array.isArray(p.focus) || p.focus.includes(focus) || isRh(t.id));
    if (probs.length) {
      const chips = probs.map((p) => h('a', { class: 'chip problem-chip', href: href(`bank-${p.id}`), 'data-problem': p.id, title: plainOf(p.statement).slice(0, 140) }, shortLabel(p)));
      sec(`Problems that use it (${probs.length})`,
        h('p', { style: 'margin: 0 0 var(--space-2)' }, h('a', { class: 'btn', href: href(`bank-trick.${t.id}`) }, `Practice these ${probs.length} in the bank`)),
        h('details', { class: 'trick-problems', id: `tricks-${t.id}-problems` }, h('summary', null, 'List them'), h('div', { class: 'chips' }, chips)));
    }
    return box;
  }

  function card(t) {
    const drill = mode === 'drill';
    const shown = !drill || revealed.has(t.id);
    const isOpen = opened.has(t.id) && shown;
    const art = h('article', { class: `trick-card${t.id === target ? ' is-target' : ''}`, id: `tricks-card-${t.id}`, 'data-trick': t.id, 'data-thread': t.thread || null, 'data-open': String(isOpen), 'data-covered': String(!shown), 'aria-labelledby': `tricks-${t.id}-name` });
    const name = shown ? titleEl('h2', { class: 'trick-name', id: `tricks-${t.id}-name` }, t.name) : h('h2', { class: 'trick-name', id: `tricks-${t.id}-name` }, 'Which trick?');
    const head = h('div', { class: 'trick-head' }, shown ? h('span', { class: 'trick-num', 'aria-hidden': 'true' }, String(t.n ?? '')) : h('span', { class: 'trick-num', 'aria-hidden': 'true' }, '?'), name);
    if (shown && isRh(t.id)) head.append(h('span', { class: 'badge', 'data-tone': 'polar' }, 'New for RH'));
    art.append(head);
    const dl = h('dl', { class: 'trick-flow' });
    dl.append(h('div', null, h('dt', null, 'Cue: when you see'), richEl('dd', { class: 'trick-cue' }, t.cue || '')));
    if (shown) {
      dl.append(h('div', null, h('dt', null, 'Move: do this'), richEl('dd', { class: 'trick-move' }, t.move || '')));
      // The reason sits behind one tap, so a card is cue and move: the two lines to memorize.
      if (t.why) art.dataset.why = 'true';
    }
    art.append(dl);
    if (shown && t.why) {
      const why = h('details', { class: 'trick-whybox', id: `tricks-${t.id}-why` }, h('summary', { id: `tricks-${t.id}-why-toggle` }, 'Why it is legal'), richEl('p', { class: 'trick-why' }, t.why));
      if (whyOpen.has(t.id) || opened.has(t.id)) why.open = true;
      why.addEventListener('toggle', () => { if (why.open) whyOpen.add(t.id); else whyOpen.delete(t.id); });
      art.append(why);
    }
    if (!shown) {
      const cover = h('button', { type: 'button', class: 'trick-cover', id: `tricks-${t.id}-reveal` }, 'Say the move, then tap to check');
      cover.addEventListener('click', () => { revealed.add(t.id); swap(t, true); paintStatus(); });
      art.append(cover);
      return art;
    }
    const actions = h('div', { class: 'trick-actions no-print' });
    const toggle = h('button', { type: 'button', class: 'btn', id: `tricks-${t.id}-toggle`, 'aria-expanded': String(isOpen), 'aria-controls': `tricks-${t.id}-more` }, isOpen ? 'Close' : 'Example and uses');
    toggle.addEventListener('click', () => {
      if (opened.has(t.id)) opened.delete(t.id); else opened.add(t.id);
      setHash(ctx, opened.has(t.id) ? `tricks-${t.id}` : mode === 'drill' ? 'tricks-drill' : 'tricks');
      swap(t, true);
    });
    actions.append(toggle);
    if (drill) {
      const again = h('button', { type: 'button', class: 'btn btn-quiet', id: `tricks-${t.id}-cover` }, 'Cover');
      again.addEventListener('click', () => { revealed.delete(t.id); opened.delete(t.id); swap(t, true); paintStatus(); });
      actions.append(again);
    }
    art.append(actions);
    const extras = safe(() => stepExtras(`trick:${t.id}`, { ctx }));
    if (extras) art.append(extras);
    if (isOpen) art.append(safe(() => more(t)) || h('p', { class: 'muted' }, 'Nothing more here yet.'));
    return art;
  }

  const cells = new Map();
  function swap(t, keepFocus) {
    const li = cells.get(t.id);
    if (!li) return;
    const next = card(t);
    li.replaceChildren(next);
    if (keepFocus) {
      const f = next.querySelector('[id$="-toggle"]') || next.querySelector('button');
      if (f) safe(() => f.focus({ preventScroll: true }));
    }
  }
  function visible() {
    const byId = new Map(all.map((t) => [t.id, t]));
    return order.map((id) => byId.get(id)).filter(Boolean)
      .filter((t) => thread === 'all' || (thread === 'rh' ? isRh(t.id) : t.thread === thread));
  }
  function paintStatus() {
    const rows = visible();
    if (mode === 'drill') {
      const n = rows.filter((t) => revealed.has(t.id)).length;
      status.textContent = `Drill: only the cue shows. ${n} of ${rows.length} uncovered.`;
    } else status.textContent = `${rows.length} trick${rows.length === 1 ? '' : 's'}. Cue, then move. Open a card for why, the example and where it is used.`;
  }
  function paint() {
    segDeck.setAttribute('aria-pressed', String(mode === 'deck'));
    segDrill.setAttribute('aria-pressed', String(mode === 'drill'));
    hideBtn.hidden = mode !== 'drill';
    for (const [id, b] of threadBtns) b.setAttribute('aria-pressed', String(id === thread));
    cells.clear();
    grid.replaceChildren();
    const rows = visible();
    let lastGroup = null;
    const grouped = mode === 'deck' && rhCount > 0 && thread === 'all' && order.every((id, i) => id === all[i].id);
    for (const t of rows) {
      if (grouped) {
        const g = isRh(t.id) ? 'rh' : 'course';
        if (g !== lastGroup) {
          grid.append(h('li', { style: 'grid-column: 1 / -1', class: 'tricks-group' }, h('h2', { class: 'tricks-group-title' }, g === 'rh' ? 'New for the Riemann Hypothesis map' : 'The 16 course tricks')));
          lastGroup = g;
        }
      }
      const li = h('li', null);
      cells.set(t.id, li);
      li.append(safe(() => card(t)) || '');
      grid.append(li);
    }
    paintStatus();
  }

  segDeck.addEventListener('click', () => { mode = 'deck'; setHash(ctx, 'tricks'); paint(); });
  segDrill.addEventListener('click', () => { mode = 'drill'; revealed.clear(); opened.clear(); target = null; setHash(ctx, 'tricks-drill'); paint(); });
  shuffleBtn.addEventListener('click', () => { resetBtn.hidden = false; order = shuffle(order); if (mode === 'drill') { revealed.clear(); opened.clear(); } paint(); status.textContent += ' Shuffled.'; });
  resetBtn.addEventListener('click', () => { order = all.map((t) => t.id); resetBtn.hidden = true; paint(); });
  resetBtn.hidden = true;
  hideBtn.addEventListener('click', () => { revealed.clear(); opened.clear(); paint(); });

  paint();
  if (target) {
    const node = grid.querySelector(`[data-trick="${target}"]`);
    if (node) requestAnimationFrame(() => safe(() => node.scrollIntoView({ block: 'start' })));
  }
  return () => { for (const f of off.splice(0)) safe(f); };
}

// Keep the address bar linkable without remounting the station (replaceState fires no hashchange).
function setHash(ctx, route) {
  try { history.replaceState(history.state, '', ctx.href(route)); } catch { /* sandboxed history */ }
}

// Shown when the focus has nothing for this station (Test 1): say why, and offer the focuses that do.
function emptyNote(ctx, route, text) {
  const links = ['t2', 'all'].map((id) => focusById(id)).filter((f) => f && f.enabled)
    .map((f) => h('a', { class: 'btn', href: `#${f.id}/${route}` }, `Open in ${f.label} focus`));
  return h('section', { class: 'panel' }, h('p', { class: 'empty-note' }, text), h('div', { class: 'row', style: 'margin-top: var(--space-2)' }, links));
}
