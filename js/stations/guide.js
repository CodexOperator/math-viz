// js/stations/guide.js — the study guide (ARCHITECTURE 4.12). Owner: UI-B.
// Renders GUIDE (js/data/guide.js), the same data tools/build-guide.mjs turns into the Google Doc, with the same
// parts, section order, labels and wording. Parts are filtered by focus exactly as the build does: Test 1 = Part D,
// Test 2 = everything but Part D, Whole class = all parts, RH = the experimental part (course parts on request).
// The night-before sheet (GUIDE_META.night) comes first and prints on its own. Every section is an accordion row whose
// body is built when it is first opened (the page used to build 19,000 nodes up front). Contents: a sticky column on
// wide screens, a sheet behind a sticky "Contents" strip on narrow ones. Section anchors (#guide-<sectionId>), jump
// links between sections and parts, a self-test switch for the worked problems, print stylesheet.
import { h, rich, richEl, titleEl, texBlock, addStyle, safe } from '../core/rich.js';
import { problemCard, dataTable } from '../core/reveal.js';
import { get, resolveRef, GUIDE, GUIDE_META, RH_GUIDE, RH_GUIDE_META } from '../data/index.js';

const CSS = `
.guide-layout { display: grid; gap: var(--space-3); grid-template-columns: minmax(0, 1fr); align-items: start; }
.guide-toc { min-width: 0; }
.guide-toc-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
.guide-toc-head h2 { margin: 0; font-size: 1.05rem; }
.guide-toc h3 { margin: var(--space-3) 0 var(--space-1); font-family: var(--font); font-size: 0.76rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.guide-toc h3 a { border: 0; padding: 0.3rem 0; font-size: inherit; color: inherit; }
.guide-toc ol { margin: 0; padding: 0; list-style: none; display: grid; gap: 1px; }
.guide-toc a { display: block; padding: 0.45rem var(--space-2); border-left: 3px solid var(--border); color: var(--text); text-decoration: none; font-size: 0.93rem; line-height: 1.3; }
.guide-toc a:hover { background: var(--surface-2); }
.guide-toc a[aria-current="true"] { border-left-color: var(--accent); background: var(--surface-2); font-weight: 700; }
.guide-toc-close { display: none; }
/* the sticky strip under the header on narrow screens: Contents, where you are, back to the top */
.guide-bar { position: sticky; top: var(--header-h); z-index: 6; display: flex; align-items: center; gap: var(--space-2); margin: 0 calc(-1 * var(--space-2)); padding: 0.3rem var(--space-2); background: var(--bg); border-bottom: 1px solid var(--border); }
.guide-bar .btn { min-height: 2.5rem; flex: none; }
.guide-bar-where { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-muted); font-size: 0.88rem; }
@media (max-width: 79.99rem) {
  .guide-toc { display: none; }
  .guide-toc[data-open="true"] { display: block; position: fixed; z-index: 45; left: 0; right: 0; bottom: 0; top: var(--header-h); margin: 0; overflow-y: auto; overscroll-behavior: contain; border-radius: 0; padding-bottom: calc(var(--space-4) + env(safe-area-inset-bottom, 0px)); }
  .guide-toc[data-open="true"] .guide-toc-head { position: sticky; top: calc(-1 * var(--space-3)); z-index: 1; margin: calc(-1 * var(--space-3)) calc(-1 * var(--space-3)) 0; padding: var(--space-2) var(--space-3); background: var(--surface); border-bottom: 1px solid var(--border); }
  .guide-toc-close { display: inline-flex; min-height: 2.5rem; }
  .guide-toc a { padding: 0.65rem var(--space-2); }
}
@media (min-width: 80rem) {
  .guide-layout { grid-template-columns: 16rem minmax(0, 1fr); }
  .guide-toc { position: sticky; top: calc(var(--header-h) + var(--space-2)); max-height: calc(100vh - var(--header-h) - var(--space-4)); overflow-y: auto; }
  .guide-bar { display: none; }
}
.guide-doc { min-width: 0; max-width: 54rem; display: grid; gap: var(--space-3); }
.guide-head { display: grid; gap: var(--space-2); }
.guide-head p { margin: 0; }
.guide-about > summary { padding: 0.5rem 0; color: var(--text-muted); font-size: 0.92rem; font-weight: 600; cursor: pointer; }
.guide-about > p { margin: 0 0 var(--space-2); font-size: 0.93rem; }
.guide-tools .btn { min-height: 2.6rem; }
.guide-tools { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
.guide-jump { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-2); align-items: center; }
.guide-jump .kicker { margin-right: var(--space-1); }
.guide-jump a { display: inline-flex; align-items: center; min-height: 2.25rem; padding: 0 0.7rem; border: 1px solid var(--border-strong); border-radius: 999px; color: var(--text); text-decoration: none; font-size: 0.88rem; }
.guide-jump a:hover { background: var(--surface-2); }
.guide-jump a[data-night] { border-color: var(--accent); font-weight: 700; }
.guide-part { display: grid; gap: var(--space-2); min-width: 0; scroll-margin-top: calc(var(--header-h) + 3.5rem); }
.guide-part-head { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: baseline; justify-content: space-between; margin: var(--space-3) 0 0; padding-bottom: var(--space-1); border-bottom: 2px solid var(--border-strong); }
.guide-part-title { margin: 0; font-size: 1.35rem; }
.guide-part-tools { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.guide-part-tools .btn { min-height: 2.25rem; font-size: 0.88rem; }
.guide-part[data-night] .guide-part-head { border-bottom-color: var(--accent); }
.guide-section { min-width: 0; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); }
.guide-acc > summary { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 0.6rem; align-items: center; min-height: 3rem; padding: 0.45rem var(--space-3); cursor: pointer; list-style: none; }
.guide-acc > summary::-webkit-details-marker { display: none; }
.guide-acc > summary::before { content: "+"; grid-row: 1 / span 2; width: 1.5rem; height: 1.5rem; display: grid; place-items: center; border: 1.5px solid var(--border-strong); border-radius: 50%; color: var(--text-muted); font-weight: 700; line-height: 1; }
.guide-acc[open] > summary::before { content: "−"; background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.guide-acc > summary:hover { background: var(--surface-2); }
.guide-acc > summary h2 { margin: 0; font-size: 1.08rem; line-height: 1.3; }
.guide-acc[open] > summary { border-bottom: 1px solid var(--border); }
.guide-acc[open] > summary h2 { font-size: 1.2rem; }
.guide-sec-meta { grid-column: 2; color: var(--text-muted); font-size: 0.84rem; }
.guide-acc > .guide-body { padding: var(--space-3); }
@media (max-width: 47.99rem) { .guide-acc > .guide-body { padding: var(--space-2) 0.7rem var(--space-3); } .guide-acc > summary { padding-inline: 0.7rem; } .guide-secnav { padding-inline: 0.7rem; } .guide-body .data-table th, .guide-body .data-table td { min-width: 6.5rem; } }
.guide-secnav { display: flex; flex-wrap: wrap; gap: var(--space-2); justify-content: space-between; padding: 0 var(--space-3) var(--space-3); }
.guide-secnav .btn { min-height: 2.5rem; font-size: 0.9rem; max-width: 100%; }
.guide-secnav .btn span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 14rem; }
.guide-body { display: grid; gap: var(--space-2); min-width: 0; }
.guide-body[data-pending="true"] { min-height: 6rem; color: var(--text-muted); }
.guide-doc > *, .guide-body > *, .guide-item > *, .guide-section > * { min-width: 0; max-width: 100%; }
.guide-body > p, .guide-body > ul, .guide-body > ol { margin: 0; }
.guide-body > h3 { margin: var(--space-3) 0 0; }
.guide-body ul, .guide-body ol { padding-left: 1.4rem; display: grid; gap: 0.3rem; }
.guide-body li, .guide-body p { overflow-wrap: anywhere; line-height: 1.6; }
.guide-body .rich-math { max-width: 100%; display: inline-block; overflow-x: auto; overflow-y: hidden; vertical-align: middle; }
.guide-key { margin: 0; padding: var(--space-2) var(--space-3); border-left: 4px solid var(--polar); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface); border-top: 1px solid var(--border); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.guide-note { margin: 0; padding: var(--space-2) var(--space-3); border-left: 4px solid var(--border-strong); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface-2); }
.guide-example { margin: 0; padding: var(--space-2) var(--space-3); border-left: 4px solid var(--input); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface); border-top: 1px solid var(--border); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.guide-item { display: grid; gap: var(--space-2); min-width: 0; padding: var(--space-3); border: 1px solid var(--border); border-left: 4px solid var(--tone, var(--border-strong)); border-radius: var(--radius); background: var(--surface); }
.guide-item > h3, .guide-item > h4 { margin: 0; display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: baseline; font-size: 1.12rem; }
.guide-item > h3 .ref-chip, .guide-item > h4 .ref-chip { font-family: var(--font); font-weight: 400; }
.guide-item > h4 { font-family: var(--font-display); font-size: 1.05rem; }
.guide-night-lede { margin: var(--space-2) 0 0; font-size: 0.95rem; }
.guide-night-lede + .guide-night-lede { margin-top: 0.2rem; color: var(--text-muted); font-size: 0.88rem; }
.guide-more { color: var(--text-muted); font-size: 0.9rem; }
@media (max-width: 47.99rem) { .guide-header .station-lede { display: none; } .guide-header h1 { font-size: 1.35rem; margin-bottom: 0; } .guide-part[data-night] .guide-part-tools { width: 100%; } .guide-part[data-night] .guide-part-tools .btn-primary { flex: 1 1 auto; } }
.guide-item > p, .guide-item > ul, .guide-item > ol { margin: 0; }
.guide-item[data-kind="trick"] { --tone: var(--polar); }
.guide-item[data-kind="proc"] { --tone: var(--input); }
.guide-item[data-kind="proof"] { --tone: var(--output); }
.guide-item[data-kind="problem"] { --tone: var(--accent); }
.guide-item .tex-block { margin: 0; }
.guide-answer { padding: var(--space-2) var(--space-3); border: 1px solid var(--ok); border-radius: var(--radius-sm); }
.guide-answer > b { display: block; font-size: 0.78rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--ok); }
.guide-trap::marker { color: var(--bad); }
@media print {
  .guide-layout { display: block; }
  .guide-toc, .guide-bar, .guide-secnav, .guide-jump, .guide-part-tools, .guide-about > summary { display: none !important; }
  .guide-about:not([open]) { display: none; }
  .guide-doc { max-width: none; display: block; font-size: 10.5pt; color: #000; }
  .guide-part { display: block; break-before: page; }
  .guide-part:first-of-type { break-before: auto; }
  .guide-part-head { border-bottom: 1.5pt solid #000; margin: 0 0 6pt; }
  .guide-section { border: 0; background: none; }
  .guide-acc > summary { display: block; min-height: 0; padding: 0; break-after: avoid; margin-top: 12pt; border: 0 !important; }
  .guide-acc > summary::before, .guide-sec-meta { display: none !important; }
  .guide-acc > summary h2 { font-size: 13pt !important; }
  .guide-acc > .guide-body { padding: 0; }
  .guide-acc:not([open]) { display: none; }
  .guide-body > h3, .guide-item > h3, .guide-item > h4 { break-after: avoid; }
  .guide-body { display: block; }
  .guide-body > * { margin-bottom: 6pt !important; }
  .guide-item { display: block; border: 0; border-left: 2pt solid #666; border-radius: 0; padding: 0 0 0 8pt; background: none; break-inside: auto; }
  .guide-item > * { margin-bottom: 4pt !important; }
  .guide-key, .guide-note, .guide-example { background: none; border: 0; border-left: 2pt solid #666; border-radius: 0; break-inside: avoid; }
  .guide-answer { border: 1pt solid #666; break-inside: avoid; }
  .guide-up, .guide-item > h3 .ref-chip, .guide-item > h4 .ref-chip, .guide-more, .guide-example .ref-chip { display: none !important; }
  .data-table { break-inside: avoid; }
  a { color: inherit; text-decoration: none; }
  /* the night-before sheet on its own: only Part A, smaller type, tight lists */
  .guide-doc[data-print="night"] .guide-part:not([data-night]), .guide-doc[data-print="night"] .guide-about { display: none !important; }
  .guide-doc[data-print="night"] { font-size: 9pt; line-height: 1.3; }
  .guide-doc[data-print="night"] .guide-body li, .guide-doc[data-print="night"] .guide-body p { line-height: 1.32; }
  .guide-doc[data-print="night"] .guide-body > * { margin-bottom: 3pt !important; }
  .guide-doc[data-print="night"] .guide-body ul, .guide-doc[data-print="night"] .guide-body ol { gap: 1pt; }
}
`;

// Built section bodies outlive the page: a focus switch shows the same sections again, and typesetting the night-before
// sheet a second time cost 1.7 to 2.5 s on a slow phone (critic r2). Only the plain worked-out form is kept (no
// self-test cards, which hold live state). Links are re-pointed at the new focus when the nodes are adopted.
const KEEP = new Map();      // section id -> { focus, at, done, nodes }
// The kept bodies are for the next mount of this page (a focus switch). A reader who went somewhere else does not
// need some 18,000 typeset nodes held for the rest of the visit: let them go if the guide has not come back soon.
const KEEP_MS = 20000;
let keepTimer = 0;
let guidesUp = 0;
// titleEl, not a bare text node: a label such as "To write e^z as u + iv" gets its exponent raised like the headings do.
const label = (text) => { const b = titleEl('b', null, text); b.append(' '); return b; };
const srcLabel = (p) => (p.source && p.source.label) || p.id;
// The heading of a worked problem, exactly as tools/build-guide.mjs prints it (an h4 that carries the topic).
const probHead = (p) => (p.topic ? `${srcLabel(p)}: ${p.topic}` : srcLabel(p));
const cite = (c) => (c.cite ? c.cite + (c.book ? ` (book: ${c.book})` : '') : c.book || '');

export function mount(el, ctx) {
  const off = [addStyle('guide', CSS)];
  guidesUp += 1;
  clearTimeout(keepTimer);
  off.push(() => {         // the timer fires long after keep() (registered below) has stored the bodies
    guidesUp -= 1;
    clearTimeout(keepTimer);
    keepTimer = setTimeout(() => { if (guidesUp <= 0) KEEP.clear(); }, KEEP_MS);
  });
  const focus = ctx.focus || 't2';
  const href = ctx.href;
  const store = ctx.store;
  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : null;
  const read = (k, d) => { try { const v = store.get(k, d); return typeof v === typeof d ? v : d; } catch { return d; } };
  const save = (k, v) => { try { store.set(k, v, { persist: true }); } catch { /* memory only */ } };
  let selfTest = read('guide.selftest', false);
  const tokenIsCourse = !!token && GUIDE.some((g) => g.id === token);
  let withCourse = focus === 'rh' && tokenIsCourse;

  // ---- which parts, exactly as tools/build-guide.mjs chooses them
  function partsFor() {
    const course = (GUIDE_META.parts || []).filter((p) => focus === 'all' || focus === 'rh' || (p.focus || []).includes(focus));
    const out = [];
    const pick = (part, table, note) => {
      const sections = (part.sections || []).map((id) => table.find((g) => g.id === id)).filter(Boolean);
      if (sections.length) out.push({ id: part.id, title: part.title, note, sections });
    };
    if (focus === 'rh' && RH_GUIDE_META && RH_GUIDE_META.part) pick(RH_GUIDE_META.part, RH_GUIDE, RH_GUIDE_META.subtitle);
    if (focus !== 'rh' || withCourse) for (const p of course) pick(p, GUIDE);
    return out;
  }

  const rh = focus === 'rh';
  const docTitle = rh ? `${GUIDE_META.title}: ${RH_GUIDE_META.title}` : focus === 't2' ? `${GUIDE_META.title}: Test 2` : focus === 't1' ? `${GUIDE_META.title}: Test 1 review` : `${GUIDE_META.title}: Test 2 and the Final`;
  el.append(h('header', { class: 'station-header guide-header' }, h('h1', null, docTitle),
    h('p', { class: 'station-lede' }, rh ? RH_GUIDE_META.subtitle : GUIDE_META.subtitle)));

  // ---- tools
  const segShown = h('button', { type: 'button', id: 'guide-solutions-shown', 'aria-pressed': 'true' }, 'Solutions shown');
  const segTest = h('button', { type: 'button', id: 'guide-solutions-test', 'aria-pressed': 'false' }, 'Self-test');
  const nightId = (GUIDE_META.night && GUIDE_META.night.part) || null;
  const printBtn = h('button', { type: 'button', class: 'btn', id: 'guide-print' }, 'Print the whole guide');
  const expandBtn = h('button', { type: 'button', class: 'btn', id: 'guide-expand' }, 'Open all');
  const collapseBtn = h('button', { type: 'button', class: 'btn btn-quiet', id: 'guide-collapse' }, 'Close all');
  const courseBox = h('input', { type: 'checkbox', id: 'guide-with-course' });
  courseBox.checked = withCourse;
  const dist = `dist/study-guide${focus === 'all' ? '' : `-${focus}`}.html`;
  const tools = h('div', { class: 'guide-tools no-print', id: 'guide-tools' },
    expandBtn, collapseBtn,
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Worked problems: solutions shown, or hidden behind step-by-step reveals' }, segShown, segTest));
  const jump = h('nav', { class: 'guide-jump no-print', id: 'guide-jump', 'aria-label': 'Jump to a part' });
  // Rarely needed things sit behind one disclosure, so the night-before sheet starts on the first screen.
  const about = h('details', { class: 'guide-about', id: 'guide-about' }, h('summary', { id: 'guide-about-toggle' }, rh ? 'Print and the plain page' : 'Print, the Google Doc and how theorems are numbered'),
    h('p', { class: 'muted' }, rh
      ? `This page and the written guide are generated from the same data, so the two always match. Experimental, not on any test. Status as of ${RH_GUIDE_META.asOf || 'the last build'}.`
      : 'This page and the Google Doc are generated from the same data, so the two always match. Every worked answer has been checked numerically.'),
    !rh && GUIDE_META.numbering ? h('p', { class: 'muted' }, GUIDE_META.numbering) : null,
    h('div', { class: 'guide-tools no-print' }, printBtn,
      h('a', { class: 'btn btn-quiet', id: 'guide-plain', href: dist, target: '_blank', rel: 'noopener' }, 'Plain page'),
      !rh && GUIDE_META.docUrl ? h('a', { class: 'btn btn-quiet', id: 'guide-doc-link', href: GUIDE_META.docUrl, target: '_blank', rel: 'noopener' }, 'Google Doc') : null));
  const head = h('div', { class: 'guide-head' }, tools,
    rh ? h('label', { class: 'check no-print', for: 'guide-with-course' }, courseBox, h('span', null, 'Also show the course guide')) : null, jump, about);

  // Contents: a sticky column on wide screens; on narrow ones a sheet opened from the sticky strip under the header.
  const tocClose = h('button', { type: 'button', class: 'btn btn-quiet guide-toc-close', id: 'guide-toc-close' }, 'Close');
  const tocBody = h('div', { class: 'guide-toc-body' });
  const toc = h('nav', { class: 'panel guide-toc no-print', id: 'guide-toc', 'aria-label': 'Contents', 'data-open': 'false' },
    h('div', { class: 'guide-toc-head' }, h('h2', null, 'Contents'), tocClose), tocBody);
  const tocBtn = h('button', { type: 'button', class: 'btn', id: 'guide-toc-toggle', 'aria-expanded': 'false', 'aria-controls': 'guide-toc' }, 'Contents');
  const whereEl = h('span', { class: 'guide-bar-where', id: 'guide-where', 'aria-hidden': 'true' });
  const topBtn = h('button', { type: 'button', class: 'btn btn-quiet', id: 'guide-top', 'aria-label': 'Back to the top of the guide' }, '↑ Top');
  const bar = h('div', { class: 'guide-bar no-print', id: 'guide-bar' }, tocBtn, whereEl, topBtn);
  const doc = h('article', { class: 'guide-doc', id: 'guide-doc' });
  el.append(bar, h('div', { class: 'guide-layout' }, toc, doc));
  const wide = (() => { try { return matchMedia('(min-width: 80rem)'); } catch { return null; } })();
  const isWide = () => !!(wide && wide.matches);
  function openToc(open) {
    toc.dataset.open = String(open);
    tocBtn.setAttribute('aria-expanded', String(open));
    if (open) { const cur = toc.querySelector('a[aria-current="true"]') || toc.querySelector('a'); if (cur) safe(() => { cur.focus({ preventScroll: true }); cur.scrollIntoView({ block: 'center' }); }); }
    else if (!isWide()) safe(() => tocBtn.focus({ preventScroll: true }));
  }
  tocBtn.addEventListener('click', () => openToc(toc.dataset.open !== 'true'));
  tocClose.addEventListener('click', () => openToc(false));
  toc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && toc.dataset.open === 'true') { e.preventDefault(); openToc(false); } });
  topBtn.addEventListener('click', () => { safe(() => window.scrollTo({ top: 0 })); const t = el.querySelector('h1'); if (t) safe(() => { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }); });

  // ---- blocks (labels follow tools/build-guide.mjs so the page and the doc read the same)
  const para = (lab, text, cls) => { const p = h('p', cls ? { class: cls } : null, lab ? label(lab) : null); rich(p, text || '', { append: true }); return p; };
  const openChip = (route, text) => h('a', { class: 'ref-chip no-print', href: href(route) }, text);

  function trickBlock(id) {
    const t = get('trick', id);
    if (!t) return null;
    const box = h('div', { class: 'guide-item', 'data-kind': 'trick', id: `guide-trick-${t.id}` },
      h('h3', null, titleEl('span', null, `Trick ${t.n}: ${t.name}`), openChip(`tricks-${t.id}`, 'Open the card')),
      para('When you see:', t.cue), para('Do:', t.move), para('Why it works:', t.why));
    if (t.example && t.example.text) box.append(para('Cleanest example:', t.example.text));
    if ((t.costumes || []).length) {
      box.append(h('p', null, h('b', null, 'The same trick in other costumes:')));
      const ul = h('ul', null);
      for (const c of t.costumes) { const p = c.problem ? get('problem', c.problem) : null; ul.append(richEl('li', null, (c.text || '') + (p ? ` (${srcLabel(p)})` : ''))); }
      box.append(ul);
    }
    if ((t.traps || []).length) box.append(h('ul', null, t.traps.map((tr) => { const li = h('li', { class: 'guide-trap' }, label('Trap:')); rich(li, tr, { append: true }); return li; })));
    return box;
  }
  function procBlock(id) {
    const p = get('proc', id);
    if (!p) return null;
    const box = h('div', { class: 'guide-item', 'data-kind': 'proc', id: `guide-proc-${p.id}` },
      h('h3', null, titleEl('span', null, `Procedure: ${p.name}`), openChip(`procedures-${p.id}`, 'Open the procedure')), para('When:', p.when));
    box.append(h('ol', null, (p.steps || []).map((s) => { const li = richEl('li', null, s.do || ''); if (s.why) { li.append(' ', label('Why:')); rich(li, s.why, { append: true }); } return li; })));
    if (p.result) box.append(para('Result:', p.result));
    if (p.table && Array.isArray(p.table.rows)) box.append(dataTable(p.table));
    if ((p.traps || []).length) box.append(h('ul', null, p.traps.map((tr) => { const li = h('li', { class: 'guide-trap' }, label('Trap:')); rich(li, tr, { append: true }); return li; })));
    const ex = p.example ? get('problem', p.example) : null;
    if (ex) box.append(h('p', null, label('Worked example:'), titleEl('span', null, `${probHead(ex)}. `), openChip(`bank-${ex.id}`, 'Open it')));
    return box;
  }
  function proofBlock(id) {
    const p = get('proof', id);
    if (!p) return null;
    const box = h('div', { class: 'guide-item', 'data-kind': 'proof', id: `guide-proof-${p.id}` },
      h('h3', null, titleEl('span', null, `Proof format ${p.n}: ${p.name}`), openChip(`proofs-${p.id}.format`, 'Practice it')),
      para('When:', p.when), para('The idea:', p.idea), h('p', null, h('b', null, 'The format to memorize:')));
    for (const s of p.template || []) {
      const line = richEl('p', null, s.line || '');
      if (s.why) { line.append(' ', label('Why:')); rich(line, s.why, { append: true }); }
      const because = (s.refs || []).map((r) => safe(() => resolveRef(r))).filter((x) => x && x.item)
        .map((x) => (x.kind === 'concept' && cite(x.item) ? `${x.item.title}, ${cite(x.item)}` : x.title));
      if (because.length) line.append(' ', titleEl('span', null, `[${because.join('; ')}]`));
      box.append(line);
    }
    if ((p.traps || []).length) box.append(h('ul', null, p.traps.map((tr) => { const li = h('li', { class: 'guide-trap' }, label('Trap:')); rich(li, tr, { append: true }); return li; })));
    const w = p.worked ? get('problem', p.worked) : null;
    const more = (p.practice || []).map((x) => get('problem', x)).filter(Boolean).map(probHead);
    const tail = h('p', null, label('Worked example:'), titleEl('span', null, `${w ? probHead(w) : p.worked}.`));
    if (more.length) tail.append(' ', label('More practice:'), titleEl('span', null, `${more.join('; ')}.`));
    box.append(tail);
    return box;
  }
  function problemBlock(id, secId) {
    const p = get('problem', id);
    if (!p) return null;
    if (selfTest) {
      const card = problemCard(p, ctx, { idPrefix: `guide-${secId}`, compact: true });
      return card;
    }
    const box = h('div', { class: 'guide-item', 'data-kind': 'problem', id: `guide-${secId}-${p.id}`, 'data-problem': p.id },
      h('h4', null, titleEl('span', null, probHead(p)), openChip(`bank-${p.id}`, 'Open in the bank')), para('Problem.', p.statement));
    if (p.idea) box.append(para('The idea:', p.idea));
    (p.steps || []).forEach((s, k) => {
      box.append(para(p.t1 ? `${s.title || `Route ${k + 1}`}.` : `Step ${k + 1}: ${s.title || ''}.`.replace(': .', '.'), s.text));
      if (s.tex) box.append(texBlock(s.tex));
    });
    if (p.answer && (p.answer.tex || p.answer.text)) box.append(h('div', { class: 'guide-answer' }, h('b', null, 'Answer'), p.answer.tex ? texBlock(p.answer.tex) : h('p', null, String(p.answer.text))));
    if (p.note) box.append(para('Note:', p.note));
    if ((p.traps || []).length) box.append(h('ul', null, p.traps.map((tr) => { const li = h('li', { class: 'guide-trap' }, label('Trap:')); rich(li, tr, { append: true }); return li; })));
    return box;
  }
  function block(b, secId) {
    switch (b.t) {
      case 'p': return richEl('p', null, b.text || '');
      case 'h': return titleEl('h3', null, b.text || '');
      case 'h4': return titleEl('h4', null, b.text || '');
      case 'key': return para(`${b.label}:`, b.text, 'guide-key');
      case 'list': return h('ul', null, (b.items || []).map((it) => richEl('li', null, it)));
      case 'steps': return h('ol', null, (b.items || []).map((it) => richEl('li', null, it)));
      case 'example': {
        const p = para(`${b.label}:`, b.text, 'guide-example');
        if (b.problem && get('problem', b.problem)) p.append(' ', openChip(`bank-${b.problem}`, 'Worked in the bank'));
        return p;
      }
      case 'table': return dataTable(b);
      case 'note': return para('Note:', b.text, 'guide-note');
      case 'trick': return trickBlock(b.id);
      case 'proc': return procBlock(b.id);
      case 'proof': return proofBlock(b.id);
      case 'problem': return problemBlock(b.id, secId);
      default: return null;
    }
  }

  // ---- sections: an accordion. A section's body is built the first time it is opened, so the page starts light.
  let seq = 0;
  let timer = 0;
  const bodies = new Map();
  const openSet = new Set();           // which sections are open; survives a rebuild (self-test switch)
  let firstBuild = true;
  let printMode = 'all';
  // A section is built block by block. `budget` is how long the first slice may take (ms); the rest follows in short
  // slices between frames, so a tap, a focus switch or a scroll never waits for 9,000 nodes of typeset maths.
  // fill(job) with no budget builds everything at once (print, a jump to an item inside the section).
  const now = () => { try { return performance.now(); } catch { return Date.now(); } };
  function fill(job, budget = Infinity) {
    if (job.done) return;
    const blocks = job.sec.blocks || [];
    if (job.at === undefined || job.at === null) {
      job.at = 0;
      job.queue = null;
      job.body.replaceChildren();
      job.body.removeAttribute('data-pending');
      // Bodies typeset before (this focus or another) are adopted instead of being typeset again.
      const kept = selfTest ? null : KEEP.get(job.sec.id);
      if (kept && kept.nodes.length && kept.at <= blocks.length) {
        KEEP.delete(job.sec.id);
        if (kept.focus !== focus) {
          const from = `#${kept.focus}/`;
          for (const n of kept.nodes) for (const a of [n, ...n.querySelectorAll('a[href]')]) { const hr = a.getAttribute && a.getAttribute('href'); if (hr && hr.startsWith(from)) a.setAttribute('href', href(hr.slice(from.length))); }
        }
        job.queue = kept.nodes.slice();
        job.keptAt = kept.at;
      }
    }
    clearTimeout(job.timer);
    if (job.more) { job.more.remove(); job.more = null; }
    // A section that grows above the window must not push the reader's place down (Safari has no scroll anchoring).
    const above = job.at > 0 && job.body.getBoundingClientRect().bottom <= lineNow() + 4;
    const h0 = above ? job.section.offsetHeight : 0;
    const t0 = now();
    let adopted = 0;
    while (job.at < blocks.length || (job.queue && job.queue.length)) {
      if (job.queue) {
        // Adopting is cheap to do but not to lay out, so it also goes a few blocks at a time.
        const n = job.queue.shift();
        if (n) { job.body.append(n); adopted++; }
        if (!job.queue.length) { job.queue = null; job.at = job.keptAt; }
        if (budget !== Infinity && (adopted >= 6 || budget === 0)) break;
        continue;
      }
      const b = blocks[job.at++];
      const node = safe(() => block(b, job.sec.id));
      if (node) job.body.append(node);
      if (now() - t0 >= budget) break;
    }
    if (job.at < blocks.length || job.queue) {
      job.more = h('p', { class: 'guide-more', role: 'status' }, 'Loading the rest of this section…');
      job.body.append(job.more);
    } else job.done = true;
    if (above) { const d = job.section.offsetHeight - h0; if (d) safe(() => window.scrollBy({ top: d, behavior: 'instant' })); }
    if (job.done) return;
    const mine = seq;
    job.timer = setTimeout(() => { if (mine === seq && job.acc.open) fill(job, 10); }, 30);
  }
  function setOpen(job, open, budget) {
    if (open) fill(job, budget);
    job.acc.open = open;
    if (open) openSet.add(job.sec.id); else openSet.delete(job.sec.id);
  }
  const offsetTop = () => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 3.5;
    return hh * rem + (isWide() ? 0 : bar.offsetHeight) + 8;
  };
  // The bottom edge of the sticky chrome as it is right now (the phone header shrinks while scrolling down).
  const lineNow = () => {
    let y = 0;
    try { const hd = document.getElementById('site-header'); if (hd) y = Math.max(0, hd.getBoundingClientRect().bottom); } catch { y = 0; }
    if (!isWide()) { const r = bar.getBoundingClientRect(); if (r.height && r.top <= y + 2) y = Math.max(y, r.bottom); }
    return y || offsetTop();
  };
  // Put a node `off` px above the line, and look again for a few frames: the header changes height after a jump.
  let stopPlace = null;
  function placeUnder(node, off = 0) {
    if (stopPlace) stopPlace();
    let alive = true;
    const timers = [];
    const stop = () => { alive = false; for (const t of timers) clearTimeout(t); for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.removeEventListener(ev, stop, true); if (stopPlace === stop) stopPlace = null; };
    const step = () => {
      if (!alive || !node.isConnected) return;
      const dy = node.getBoundingClientRect().top - (lineNow() - off);
      if (Math.abs(dy) > 1) safe(() => window.scrollTo({ top: Math.max(0, (window.scrollY || 0) + dy), behavior: 'instant' }));
    };
    for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.addEventListener(ev, stop, { capture: true, passive: true });
    stopPlace = stop;
    step();
    requestAnimationFrame(() => { step(); requestAnimationFrame(step); });
    for (const ms of [120, 260, 420, 700, 1000, 1400, 1900, 2500, 3200]) timers.push(setTimeout(step, ms));
    timers.push(setTimeout(stop, 3260));
  }
  off.push(() => { if (stopPlace) stopPlace(); });
  const scrollToEl = (node) => safe(() => window.scrollTo({ top: Math.max(0, node.getBoundingClientRect().top + (window.scrollY || 0) - offsetTop()) }));
  function markCurrent(id) {
    for (const a of toc.querySelectorAll('a[data-sec]')) a.setAttribute('aria-current', String(a.dataset.sec === id));
    const job = bodies.get(id);
    whereEl.replaceChildren(...titleEl('span', null, job ? job.sec.title : '').childNodes);
  }
  function go(id, { focusTitle = false } = {}) {
    const job = bodies.get(id);
    if (!job) return false;
    setOpen(job, true, 24);
    markCurrent(id);
    scrollToEl(job.section);
    if (focusTitle) { const t = job.section.querySelector('summary'); if (t) safe(() => t.focus({ preventScroll: true })); }
    return true;
  }
  const KIND_COUNT = [['problem', 'worked problem'], ['trick', 'trick'], ['proc', 'procedure'], ['proof', 'proof format']];
  function metaOf(sec) {
    const bits = [];
    if (sec.section) bits.push(`Howell ${sec.section}`);
    for (const [k, word] of KIND_COUNT) { const n = (sec.blocks || []).filter((b) => b.t === k).length; if (n) bits.push(`${n} ${word}${n === 1 ? '' : 's'}`); }
    return bits.join(' · ');
  }
  function build(keepBodies = false) {
    if (keepBodies) safe(keep);
    ++seq;
    clearTimeout(timer);
    for (const j of bodies.values()) clearTimeout(j.timer);
    bodies.clear();
    doc.replaceChildren();
    tocBody.replaceChildren();
    jump.replaceChildren(h('span', { class: 'kicker' }, 'Jump to'));
    segShown.setAttribute('aria-pressed', String(!selfTest));
    segTest.setAttribute('aria-pressed', String(selfTest));
    const parts = partsFor();
    if (!parts.length) { doc.append(h('p', { class: 'empty-note' }, 'No guide sections are filed under this focus.')); return; }
    // The night-before sheet leads. In a focus without one, the first part does.
    const lead = parts.find((p) => p.id === nightId) || parts[0];
    const order = [lead, ...parts.filter((p) => p !== lead)];
    const flat = order.flatMap((p) => p.sections);
    // First visit: the night-before sheet itself is open (its last section: answer key, statements, cues, formats).
    // "The four lines and a plan" above it repeats the home page, so it stays one closed row.
    // A link to one section opens that section only, so nothing above it is still being built when it is read.
    if (firstBuild) { if (token && flat.some((x) => x.id === token)) openSet.add(token); else openSet.add((lead.id === nightId ? lead.sections[lead.sections.length - 1] : lead.sections[0]).id); }
    firstBuild = false;
    let headSlot = null;
    for (const part of order) {
      const night = part.id === nightId;
      const short = String(part.title).replace(/^Part\s+/, '').replace(/:.*$/, '');
      const jl = titleEl('a', { href: `#guide-part-${part.id}`, 'data-part': part.id, 'data-night': night ? 'true' : null }, short);
      const partTools = h('div', { class: 'guide-part-tools no-print' });
      const partEl = h('section', { class: 'guide-part', id: `guide-part-${part.id}`, 'data-part': part.id, 'data-night': night ? 'true' : null, 'aria-labelledby': `guide-part-${part.id}-title` },
        h('div', { class: 'guide-part-head' }, titleEl('h2', { class: 'guide-part-title', id: `guide-part-${part.id}-title`, tabindex: '-1' }, part.title), partTools));
      jl.addEventListener('click', (e) => { e.preventDefault(); scrollToEl(partEl); const t = partEl.querySelector('.guide-part-title'); if (t) safe(() => t.focus({ preventScroll: true })); });
      jump.append(jl);
      const jobs = [];
      if (night) {
        const pn = h('button', { type: 'button', class: 'btn btn-primary', id: 'guide-print-night' }, 'Print this sheet only');
        pn.addEventListener('click', () => doPrint('night'));
        partTools.append(pn);
      }
      const openPart = h('button', { type: 'button', class: 'btn btn-quiet', 'data-open-part': part.id }, 'Open this part');
      openPart.addEventListener('click', () => { const all = jobs.every((j) => j.acc.open); for (const j of jobs) setOpen(j, !all); openPart.textContent = all ? 'Open this part' : 'Close this part'; });
      if (part.sections.length > 1) partTools.append(openPart);
      if (night) {
        if (GUIDE_META.night.lede) partEl.append(h('p', { class: 'guide-night-lede' }, GUIDE_META.night.lede));
        if (GUIDE_META.notation) partEl.append(h('p', { class: 'guide-night-lede' }, h('b', null, 'Notation: '), titleEl('span', null, GUIDE_META.notation)));
      }
      doc.append(partEl);
      // The tools (open all, self-test, jump to a part, print the whole guide) come after the sheet, not before it.
      if (part === order[0]) headSlot = partEl;
      const th = h('h3', null);
      const ta = titleEl('a', { href: `#guide-part-${part.id}` }, part.title);
      ta.addEventListener('click', (e) => { e.preventDefault(); if (!isWide()) openToc(false); scrollToEl(partEl); });
      th.append(ta);
      tocBody.append(th);
      const ol = h('ol', null);
      for (const sec of part.sections) {
        const body = h('div', { class: 'guide-body', 'data-pending': 'true' });
        const meta = metaOf(sec);
        const sum = h('summary', { id: `guide-sec-${sec.id}-toggle` }, titleEl('h2', { id: `guide-sec-${sec.id}-title` }, sec.title), meta ? h('span', { class: 'guide-sec-meta' }, meta) : null);
        const nav = h('div', { class: 'guide-secnav no-print' });
        const acc = h('details', { class: 'guide-acc', id: `guide-acc-${sec.id}` }, sum, body, nav);
        const section = h('section', { class: 'guide-section', id: `guide-sec-${sec.id}`, 'data-sec': sec.id, 'aria-labelledby': `guide-sec-${sec.id}-title` }, acc);
        partEl.append(section);
        const job = { sec, body, section, acc, done: false, at: null, timer: 0, more: null, queue: null, keptAt: 0, stripped: false };
        bodies.set(sec.id, job);
        jobs.push(job);
        acc.addEventListener('toggle', () => {
          if (acc.open) { if (!job.done) fill(job, 24); openSet.add(sec.id); } else openSet.delete(sec.id);
        });
        // Build the body before the browser opens the row (no flash of an empty section); a tap also sets the link.
        sum.addEventListener('click', () => { if (!acc.open) { fill(job, 24); setHash(ctx, `guide-${sec.id}`); markCurrent(sec.id); } });
        // jump links at the foot of an open section: previous, contents, next
        const i = flat.indexOf(sec);
        const link = (to, text, id) => { const b = h('button', { type: 'button', class: 'btn btn-quiet', id }, titleEl('span', null, text)); b.addEventListener('click', () => { setHash(ctx, `guide-${to.id}`); go(to.id, { focusTitle: true }); }); return b; };
        const shut = h('button', { type: 'button', class: 'btn btn-quiet', id: `guide-sec-${sec.id}-close` }, 'Close this section');
        shut.addEventListener('click', () => { setOpen(job, false); scrollToEl(section); safe(() => sum.focus({ preventScroll: true })); });
        nav.append(i > 0 ? link(flat[i - 1], `← ${flat[i - 1].title}`, `guide-sec-${sec.id}-prev`) : h('span'), shut, i < flat.length - 1 ? link(flat[i + 1], `${flat[i + 1].title} →`, `guide-sec-${sec.id}-next`) : h('span'));
        const a = titleEl('a', { href: href(`guide-${sec.id}`), 'data-sec': sec.id, id: `guide-toc-${sec.id}` }, sec.title);
        a.addEventListener('click', (e) => {
          e.preventDefault();
          if (!isWide()) openToc(false);
          setHash(ctx, `guide-${sec.id}`);
          go(sec.id, { focusTitle: true });
        });
        ol.append(h('li', null, a));
      }
      tocBody.append(ol);
    }
    if (order[0].id === nightId && headSlot) headSlot.after(head); else doc.prepend(head);
    // Open what should be open. Only these sections are built now; the rest wait for a tap.
    // The first open section is built at once; any others a moment later, in turn, so the first paint is quick
    // (the night-before sheet alone is about 9,000 nodes of typeset maths).
    const mine = seq;
    const want = [...bodies.values()].filter((j) => openSet.has(j.sec.id));
    for (const id of [...openSet]) if (!bodies.has(id)) openSet.delete(id);
    const eager = want.filter((j, i) => i === 0 || j.sec.id === token);
    for (const job of want) { job.acc.open = true; if (eager.includes(job)) fill(job, 16); else job.body.textContent = 'Loading this section…'; }
    const later = want.filter((j) => !eager.includes(j));
    const step = () => { if (mine !== seq) return; const job = later.shift(); if (!job) return; fill(job, 12); timer = setTimeout(step, 60); };
    if (later.length) timer = setTimeout(step, 150);
  }
  const keep = () => {
    if (selfTest) return;
    for (const j of bodies.values()) {
      if (j.at === null || j.at === undefined || j.stripped) continue;
      const nodes = [...j.body.children].filter((n) => n !== j.more).concat(j.queue || []);
      if (nodes.length) KEEP.set(j.sec.id, { focus, at: j.queue ? j.keptAt : j.at, nodes });
    }
  };
  // The focus switch is slow while 13,000 typeset nodes are on the page: the browser restyles all of them before it
  // even starts the new page (0.8 s of the 1.7 to 2.5 s the critic measured). So the bodies are lifted out the moment
  // the switch is pressed; the new page adopts them. If no new page comes, they are put back.
  let stripTimer = 0;
  let snapKey = null;
  function strip() {
    if (selfTest) return;
    safe(keep);
    for (const j of bodies.values()) { if (j.at === null || j.at === undefined || j.stripped) continue; clearTimeout(j.timer); j.stripped = true; j.body.style.minHeight = `${j.body.offsetHeight}px`; }
    for (const j of bodies.values()) if (j.stripped) j.body.replaceChildren();
    clearTimeout(stripTimer);
    stripTimer = setTimeout(() => { for (const j of bodies.values()) if (j.stripped) { j.stripped = false; j.at = null; j.done = false; j.more = null; j.body.style.minHeight = ''; if (j.acc.open) fill(j, 24); } }, 1500);
  }
  const onSwitch = (e) => {
    const b = e.target instanceof Element ? e.target.closest('[id^="focus-"]') : null;
    if (!b || b.disabled || b.id === `focus-${focus}` || !/^focus-(t1|t2|all|rh)$/.test(b.id)) return;
    snapKey = (window.scrollY || 0) > 4 ? safe(snap, null) : null;
    strip();
  };
  document.addEventListener('click', onSwitch, true);
  off.push(() => { document.removeEventListener('click', onSwitch, true); clearTimeout(stripTimer); });
  off.push(() => { safe(keep); seq++; clearTimeout(timer); for (const j of bodies.values()) clearTimeout(j.timer); });

  // Open every section a few at a time, so a phone stays responsive while 20 sections are built.
  function openAll(then) {
    const mine = ++seq;
    clearTimeout(timer);
    for (const j of bodies.values()) clearTimeout(j.timer);
    const todo = [...bodies.values()].filter((j) => !j.acc.open || !j.done);
    const step = () => {
      if (mine !== seq) return;
      let job = todo[0];
      if (job && job.done) { todo.shift(); job = todo[0]; }
      if (job && job.acc.open && !job.done) { fill(job, 12); if (job.done) todo.shift(); clearTimeout(job.timer); timer = setTimeout(step, 16); return; }
      if (job) todo.shift();
      if (!job) { if (then) then(); return; }
      setOpen(job, true, 12);
      timer = setTimeout(step, 16);
    };
    step();
  }
  expandBtn.addEventListener('click', () => openAll());
  collapseBtn.addEventListener('click', () => { ++seq; clearTimeout(timer); for (const j of bodies.values()) { clearTimeout(j.timer); j.acc.open = false; openSet.delete(j.sec.id); } safe(() => window.scrollTo({ top: 0 })); });

  // Where you are: the section whose top last passed under the header. Drives the strip and the contents highlight.
  let tick = 0;
  const onScroll = () => {
    if (tick) return;
    tick = requestAnimationFrame(() => {
      tick = 0;
      const line = offsetTop() + 24;
      let cur = null;
      for (const j of bodies.values()) { if (j.section.getBoundingClientRect().top <= line) cur = j.sec.id; }
      if (cur) markCurrent(cur); else { whereEl.textContent = ''; }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  off.push(() => { window.removeEventListener('scroll', onScroll); if (tick) cancelAnimationFrame(tick); });

  segShown.addEventListener('click', () => { if (!selfTest) return; selfTest = false; save('guide.selftest', false); build(); });
  segTest.addEventListener('click', () => { if (selfTest) return; selfTest = true; save('guide.selftest', true); build(); });
  courseBox.addEventListener('change', () => { withCourse = courseBox.checked; build(true); });
  // Printing: the whole guide opens every section first; "this sheet only" prints Part A alone.
  const beforePrint = () => {
    ++seq;
    clearTimeout(timer);
    doc.dataset.print = printMode;
    for (const j of bodies.values()) {
      const inNight = !!j.section.closest('.guide-part[data-night]');
      if (printMode === 'all' || inNight) setOpen(j, true);
    }
    for (const c of doc.querySelectorAll('.pcard')) if (c.reveal) safe(() => c.reveal.showAll());
  };
  const afterPrint = () => { printMode = 'all'; delete doc.dataset.print; };
  function doPrint(mode) { printMode = mode; beforePrint(); setTimeout(() => safe(() => window.print()), 40); }
  printBtn.addEventListener('click', () => doPrint('all'));
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', afterPrint);
  off.push(() => { window.removeEventListener('beforeprint', beforePrint); window.removeEventListener('afterprint', afterPrint); });

  // Focus switch: the same sections are open, and the same block of the same section is under the header.
  let restored = false;
  safe(() => ctx.scrollAnchor({
    capture: () => {
      if (snapKey) { const k = snapKey; snapKey = null; return k; }
      const k = snap();
      safe(strip);
      return k;
    },
    restore: (key) => restoreKey(key),
  }));
  function snap() {
      const line = lineNow();
      let cur = null;
      for (const j of bodies.values()) { if (j.section.getBoundingClientRect().top <= line + 24) cur = j; }
      if (!cur) return null;
      const key = { sec: cur.sec.id, open: cur.acc.open, idx: -1, off: 0, openIds: [...bodies.values()].filter((j) => j.acc.open).map((j) => j.sec.id), selfTest };
      if (cur.acc.open) {
        const kids = [...cur.body.children].filter((n) => n !== cur.more);
        for (let i = 0; i < kids.length; i++) { const r = kids[i].getBoundingClientRect(); if (r.bottom > line) { key.idx = i; key.off = Math.round(line - r.top); break; } }
      }
      if (key.idx < 0) key.off = Math.round(line - cur.section.getBoundingClientRect().top);
      return key;
  }
  function restoreKey(key) {
      const job = key && bodies.get(key.sec);
      if (!job) return false;
      restored = true;
      const kids = () => [...job.body.children].filter((n) => n !== job.more);
      for (const j of bodies.values()) {
        const want = j === job ? !!key.open : (key.openIds || []).includes(j.sec.id);
        if (want === j.acc.open) continue;
        j.acc.open = want;                      // an opened row is built by its toggle handler, in slices
        if (want) openSet.add(j.sec.id); else openSet.delete(j.sec.id);
      }
      if (key.open) {
        fill(job, 24);
        while (!job.done && key.idx >= 0 && kids().length <= key.idx) fill(job, 0);     // only as far as the block that was in view
      }
      markCurrent(job.sec.id);
      const node = key.open && key.idx >= 0 ? kids()[key.idx] : null;
      placeUnder(node || job.section, Math.max(-40, Math.min(key.off | 0, (node || job.section).offsetHeight - 8)));
      return true;
  }

  build();
  if (token && bodies.has(token)) requestAnimationFrame(() => { if (!restored) go(token); });
  return () => { for (const f of off.splice(0)) safe(f); };
}

function setHash(ctx, route) {
  try { history.replaceState(history.state, '', ctx.href(route)); } catch { /* sandboxed history */ }
}
