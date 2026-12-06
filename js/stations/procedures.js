// js/stations/procedures.js — "When you see X" (ARCHITECTURE 4.8). Owner: UI-B.
// A chooser by problem type (grouped by place). Each procedure: numbered steps, the justification under every step
// with chips to the concept that licenses it, the lookup table if it has one, what you end with, common traps, the
// worked example with a reveal ladder, and every problem that uses it. "All" lays every procedure out for printing.
// Routes: #procedures, #procedures-<id>, #procedures-all.
import { h, rich, richEl, titleEl, refChip, refRow, trapList, addStyle, safe, plainOf } from '../core/rich.js';
import { problemCard, dataTable } from '../core/reveal.js';
import { stepExtras } from '../core/step-extras.js';
import { get, list, problems, resolveRef } from '../data/index.js';
import { focusById } from '../data/focus.js';

const CSS = `
.procs-layout { display: grid; gap: var(--space-3); grid-template-columns: minmax(0, 1fr); align-items: start; }
@media (min-width: 64rem) {
  .procs-layout[data-view="one"] { grid-template-columns: minmax(16rem, 22rem) minmax(0, 1fr); }
  .procs-layout[data-view="one"] .procs-chooser { position: sticky; top: calc(var(--header-h) + var(--space-2)); max-height: calc(100vh - var(--header-h) - var(--space-4)); overflow-y: auto; }
  .procs-back { display: none !important; }
}
.procs-layout[data-view="all"] .procs-chooser { display: none; }
.procs-menu > summary { font-family: var(--font-display); font-size: 1.1rem; font-weight: 700; min-height: var(--tap); display: flex; align-items: center; gap: 0.5rem; cursor: pointer; list-style: none; }
.procs-menu > summary::-webkit-details-marker { display: none; }
.procs-menu > summary::before { content: "+"; width: 1.5rem; height: 1.5rem; flex: none; display: grid; place-items: center; border: 1.5px solid var(--border-strong); border-radius: 50%; font-family: var(--font); font-size: 1rem; color: var(--text-muted); line-height: 1; }
.procs-menu[open] > summary::before { content: "−"; }
@media (min-width: 64rem) { .procs-menu > summary { pointer-events: none; cursor: default; min-height: 0; margin-bottom: var(--space-2); } .procs-menu > summary::before { display: none; } }
@media (max-width: 63.99rem) { .procs-pick-when { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; } .procs-chooser { padding-block: var(--space-2); } }
.proc-refs { font-size: 0.88rem; }
.proc-refs-label { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
.proc-ref { color: var(--text); text-decoration: underline; text-decoration-color: var(--border-strong); text-underline-offset: 3px; padding: 0.15rem 0; }
.proc-ref:hover { text-decoration-color: currentColor; }
.procs-group { margin: var(--space-3) 0 var(--space-1); font-family: var(--font); font-size: 0.76rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.procs-list { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-1); }
.procs-pick { display: block; width: 100%; min-height: var(--tap); padding: var(--space-2) var(--space-2) var(--space-2) var(--space-3); border: 1px solid var(--border); border-left: 4px solid var(--border-strong); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.procs-pick:hover { background: var(--surface-2); }
.procs-pick[aria-current="true"] { border-left-color: var(--input); background: var(--surface-2); box-shadow: inset 0 0 0 1px var(--input); }
.procs-pick-name { display: block; font-weight: 700; }
.procs-pick-when { display: block; color: var(--text-muted); font-size: 0.88rem; line-height: 1.35; overflow-wrap: anywhere; }
.procs-detail { display: grid; gap: var(--space-3); min-width: 0; }
.proc-full { display: grid; gap: var(--space-3); min-width: 0; }
.proc-full > header h2 { margin: 0 0 var(--space-1); }
.proc-full .proc-meta { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
.proc-full .proc-meta .chip { min-height: 1.9rem; font-size: 0.86rem; padding: 0 0.6rem; }
.proc-see { margin: 0; padding: var(--space-2) var(--space-3); border-left: 4px solid var(--input); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface-2); font-size: 1.05rem; }
.proc-see b { display: block; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.proc-numbered { margin: 0; padding: 0; list-style: none; counter-reset: pstep; display: grid; gap: var(--space-2); }
.proc-numbered > li { counter-increment: pstep; position: relative; padding: var(--space-2) var(--space-3) var(--space-2) 3.1rem; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); min-width: 0; }
.proc-numbered > li::before { content: counter(pstep); position: absolute; left: var(--space-2); top: var(--space-2); width: 1.9rem; height: 1.9rem; display: grid; place-items: center; border-radius: 50%; background: var(--accent); color: var(--on-accent); font-weight: 700; font-size: 0.95rem; }
.proc-numbered .proc-do { font-weight: 600; overflow-wrap: anywhere; }
.proc-numbered .proc-because { margin: 0.25rem 0 0; color: var(--text-muted); font-size: 0.93rem; overflow-wrap: anywhere; }
.proc-numbered .proc-because b { font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; margin-right: 0.35rem; }
.proc-numbered .rich-math, .proc-see .rich-math, .procs-pick .rich-math { max-width: 100%; display: inline-block; overflow-x: auto; overflow-y: hidden; vertical-align: middle; }
.proc-full h3 { margin: 0 0 var(--space-2); font-size: 0.8rem; font-family: var(--font); font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted); }
.proc-full section { min-width: 0; }
.procs-bar { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-3); align-items: center; }
.procs-all { display: grid; gap: var(--space-4); }
@media print {
  .procs-chooser { display: none !important; }
  .procs-layout { display: block; }
  .proc-full { break-inside: avoid-page; margin-bottom: 1.2rem; }
  .proc-numbered > li { break-inside: avoid; border-color: #999; }
  .proc-numbered > li::before { background: #fff; color: #000; border: 1px solid #000; }
  .procs-all > .panel { border: 0; padding: 0; }
  .pcard { display: none; }
  a.chip, a.ref-chip { border-color: #999; }
}
`;

export function mount(el, ctx) {
  const off = [addStyle('procedures', CSS)];
  const focus = ctx.focus || 't2';
  const href = ctx.href;
  const all = safe(() => list('proc', focus), []) || [];
  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : null;
  let view = token === 'all' ? 'all' : 'one';
  let current = token && all.some((p) => p.id === token) ? token : (all[0] || {}).id || null;

  el.append(h('header', { class: 'station-header' }, h('h1', null, 'Procedures: When You See X'),
    h('p', { class: 'station-lede' }, focus === 'rh'
      ? 'One named procedure per problem type. The Riemann Hypothesis map adds no new procedures: it reuses these.'
      : 'One named procedure per problem type. Find the problem type, follow the numbered steps. Under every step is what makes it legal.')));

  if (!all.length) {
    const links = ['t2', 'all'].map((id) => focusById(id)).filter((f) => f && f.enabled).map((f) => h('a', { class: 'btn', href: `#${f.id}/procedures` }, `Open in ${f.label} focus`));
    el.append(h('section', { class: 'panel' }, h('p', { class: 'empty-note' }, 'The procedures belong to Test 2. For Test 1, each station on the map shows its own method.'), h('div', { class: 'row', style: 'margin-top: var(--space-2)' }, links)));
    return () => { for (const f of off.splice(0)) safe(f); };
  }

  // ---- toolbar
  const segOne = h('button', { type: 'button', id: 'procedures-view-one', 'aria-pressed': 'true' }, 'One at a time');
  const segAll = h('button', { type: 'button', id: 'procedures-view-all', 'aria-pressed': 'false' }, `All ${all.length}`);
  const printBtn = h('button', { type: 'button', class: 'btn', id: 'procedures-print' }, 'Print');
  printBtn.addEventListener('click', () => { if (view !== 'all') setView('all'); setTimeout(() => safe(() => window.print()), 60); });
  el.append(h('div', { class: 'procs-bar no-print', id: 'procedures-toolbar' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'One procedure or all of them' }, segOne, segAll), printBtn));

  // ---- chooser
  // On a phone the chooser is a disclosure: open when you arrive with no problem type picked, shut once one is open,
  // so the steps start on the first screen. On a wide screen it is always open, as a sticky column.
  const menu = h('details', { class: 'procs-menu', id: 'procedures-menu' }, h('summary', { id: 'procedures-menu-toggle' }, h('span', { id: 'procedures-chooser-title' }, `When you see… (${all.length} problem types)`)));
  const chooserNav = h('nav', { class: 'panel procs-chooser no-print', id: 'procedures-chooser', 'aria-labelledby': 'procedures-chooser-title' }, menu);
  const chooser = menu;
  const wideMq = (() => { try { return matchMedia('(min-width: 64rem)'); } catch { return null; } })();
  const isWide = () => !!(wideMq && wideMq.matches);
  const syncMenu = () => { if (isWide()) menu.open = true; };
  menu.open = isWide() || !(token && token !== 'all' && all.some((p) => p.id === token));
  if (wideMq) { safe(() => wideMq.addEventListener('change', syncMenu)); off.push(() => safe(() => wideMq.removeEventListener('change', syncMenu))); }
  const picks = new Map();
  const groups = [];
  for (const p of all) {
    let g = groups.find((x) => x.place === p.place);
    if (!g) { g = { place: p.place, rows: [] }; groups.push(g); }
    g.rows.push(p);
  }
  for (const g of groups) {
    const place = get('place', g.place);
    chooser.append(titleEl('h2', { class: 'procs-group' }, place ? place.short || place.title : 'Other'));
    const ul = h('ul', { class: 'procs-list' });
    for (const p of g.rows) {
      const b = h('button', { type: 'button', class: 'procs-pick', id: `procedures-pick-${p.id}`, 'data-proc': p.id, 'aria-current': 'false' },
        richEl('span', { class: 'procs-pick-when' }, p.when || ''), titleEl('span', { class: 'procs-pick-name' }, `→ ${p.name}`));
      b.addEventListener('click', () => { select(p.id, true); });
      picks.set(p.id, b);
      ul.append(h('li', null, b));
    }
    chooser.append(ul);
  }

  const detail = h('div', { class: 'procs-detail', id: 'procedures-detail', 'aria-live': 'polite' });
  const layout = h('div', { class: 'procs-layout', 'data-view': view }, chooserNav, detail);
  el.append(layout);

  const refLinks = (refs) => (refs || []).map((ref) => {
    const r = safe(() => resolveRef(ref), null);
    if (!r || !r.item) return null;
    return titleEl('a', { class: 'proc-ref', href: href(r.route), 'data-ref': `${r.kind}:${r.id}`, 'data-kind': r.kind }, r.kind === 'trick' && r.item.n ? `Trick ${r.item.n}: ${r.title}` : r.title);
  }).filter(Boolean);

  // ---- one procedure, in full
  function full(p, { example = true, heading = 'h2' } = {}) {
    const uid = `procedures-${p.id}`;
    const art = h('article', { class: 'proc-full', id: `${uid}-card`, 'data-proc': p.id, 'aria-labelledby': `${uid}-title` });
    const meta = h('div', { class: 'proc-meta' });
    const place = refChip(`place:${p.place}`, ctx, { class: 'chip' });
    if (place) meta.append(h('span', { class: 'kicker' }, 'Place'), place);
    if (p.guide && get('guide', p.guide)) meta.append(h('a', { class: 'chip', href: href(`guide-${p.guide}`) }, 'In the study guide'));
    art.append(h('header', null, titleEl(heading, { id: `${uid}-title` }, p.name), meta));
    if (p.when) { const w = h('p', { class: 'proc-see' }, h('b', null, 'When you see')); rich(w, p.when, { append: true }); art.append(w); }

    const ol = h('ol', { class: 'proc-numbered', id: `${uid}-steps`, 'aria-label': 'Steps' });
    (p.steps || []).forEach((s, i) => {
      const li = h('li', null, richEl('div', { class: 'proc-do' }, s.do || ''));
      // One quiet line per step: why it is legal, then the definitions and theorems behind it as text links.
      const links = refLinks(s.refs);
      if (s.why || links.length) {
        const because = h('p', { class: 'proc-because' }, h('b', null, 'Because'));
        if (s.why) rich(because, s.why, { append: true });
        if (links.length) { const span = h('span', { class: 'proc-refs' }, s.why ? ' ' : '', h('span', { class: 'proc-refs-label' }, 'See ')); links.forEach((a, i) => { if (i) span.append(' · '); span.append(a); }); because.append(span); }
        li.append(because);
      }
      const extras = safe(() => stepExtras(`proc:${p.id}/${i + 1}`, { ctx }));
      if (extras) li.append(extras);
      ol.append(li);
    });
    art.append(h('section', null, h('h3', null, 'Do this'), ol));
    if (p.table && Array.isArray(p.table.rows)) art.append(h('section', null, h('h3', null, 'Lookup table'), dataTable(p.table)));
    if (p.result) { const r = h('p', { class: 'proc-result' }, h('span', { class: 'kicker' }, 'You end with '), ' '); rich(r, p.result, { append: true }); art.append(r); }
    const traps = trapList(p.traps);
    if (traps) art.append(h('section', null, h('h3', null, 'Common traps'), traps));
    const tricks = (p.tricks || []).map((t) => refChip(`trick:${t}`, ctx, { class: 'chip', kind: false })).filter(Boolean);
    if (tricks.length) art.append(h('section', null, h('h3', null, 'Tricks inside it'), h('div', { class: 'chips' }, tricks)));

    const ex = p.example ? get('problem', p.example) : null;
    if (ex && example) art.append(h('section', { class: 'no-print' }, h('h3', null, 'Worked example, with exactly these steps'), safe(() => problemCard(ex, ctx, { idPrefix: `${uid}-ex`, compact: true }))));
    const users = (safe(() => problems({ procedure: p.id, focus }), []) || []);
    if (users.length) {
      const chips = users.map((q) => h('a', { class: 'chip problem-chip', href: href(`bank-${q.id}`), 'data-problem': q.id, title: plainOf(q.statement).slice(0, 140) }, (q.source && q.source.label) || q.id));
      art.append(h('section', { class: 'no-print' }, h('h3', null, `Problems that use it (${users.length})`), h('div', { class: 'chips' }, chips),
        h('p', { style: 'margin: var(--space-2) 0 0' }, h('a', { class: 'btn', href: href(`bank-proc.${p.id}`) }, 'Practice these in the problem bank'))));
    }
    return art;
  }

  function paint() {
    layout.dataset.view = view;
    segOne.setAttribute('aria-pressed', String(view === 'one'));
    segAll.setAttribute('aria-pressed', String(view === 'all'));
    for (const [id, b] of picks) b.setAttribute('aria-current', String(view === 'one' && id === current));
    detail.replaceChildren();
    if (view === 'all') {
      const box = h('div', { class: 'procs-all', id: 'procedures-all' });
      for (const g of groups) for (const p of g.rows) box.append(h('div', { class: 'panel' }, safe(() => full(p, { example: false })) || ''));
      detail.append(box);
      return;
    }
    const p = all.find((x) => x.id === current);
    if (!p) return;
    const back = h('button', { type: 'button', class: 'btn btn-quiet procs-back no-print', id: 'procedures-back' }, '↑ All problem types');
    back.addEventListener('click', () => { menu.open = true; safe(() => chooserNav.scrollIntoView({ block: 'start' })); const b = picks.get(current); if (b) safe(() => b.focus({ preventScroll: true })); });
    const i = all.indexOf(p);
    const nav = h('div', { class: 'row no-print' });
    const step = (q, label, id) => { if (!q) return; const b = h('button', { type: 'button', class: 'btn', id }, titleEl('span', null, `${label}: ${q.name}`)); b.addEventListener('click', () => select(q.id, true)); nav.append(b); };
    step(all[i - 1], 'Previous', 'procedures-prev');
    step(all[i + 1], 'Next', 'procedures-next');
    detail.append(h('div', { class: 'panel', 'data-tone': 'input', style: '--tone: var(--input)' }, back, safe(() => full(p)) || ''), nav);
  }
  function setView(v) {
    view = v;
    setHash(ctx, v === 'all' ? 'procedures-all' : current ? `procedures-${current}` : 'procedures');
    paint();
  }
  function select(id, scroll) {
    current = id;
    view = 'one';
    setHash(ctx, `procedures-${id}`);
    paint();
    if (scroll) {
      if (!isWide()) menu.open = false;
      safe(() => detail.scrollIntoView({ block: 'start' }));
      const t = detail.querySelector('h2');
      if (t) { t.setAttribute('tabindex', '-1'); safe(() => t.focus({ preventScroll: true })); }
    }
  }
  segOne.addEventListener('click', () => setView('one'));
  segAll.addEventListener('click', () => setView('all'));

  paint();
  if (token && token !== 'all' && current === token) requestAnimationFrame(() => safe(() => detail.scrollIntoView({ block: 'start' })));
  return () => { for (const f of off.splice(0)) safe(f); };
}

function setHash(ctx, route) {
  try { history.replaceState(history.state, '', ctx.href(route)); } catch { /* sandboxed history */ }
}
