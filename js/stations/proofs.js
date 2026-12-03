// js/stations/proofs.js — the proof gym (ARCHITECTURE 4.9). Owner: UI-B.
// Every proof type two ways:
//   The idea          how to recognise it, the plain idea, the explainer example (reveal ladder), and idea practice
//                     (prompt → hint → idea → full solution).
//   Memorized format  the fill-in template, every line with its justification and chips to the concept behind it;
//                     "Write it from memory" covers the lines and uncovers one at a time, and keeps the filled-in
//                     example shut until every line is uncovered or the student opens it; print and copy views.
// The professor's 3-step ML style (review Proofs #1) is the model and the default. The RH focus adds the four steps
// of the 2026 proof as proof types 11 to 14, with their status. The Final adds the Test 1 proof examples.
// Routes: #proofs, #proofs-<id>, #proofs-<id>.format, #proofs-<id>.write
import { h, rich, richEl, titleEl, refChip, refRow, trapList, addStyle, safe } from '../core/rich.js';
import { problemCard, ladder, problemRungs } from '../core/reveal.js';
import { get, list, problems, isRh, RH_PROOF } from '../data/index.js';
import { focusById } from '../data/focus.js';

const MODEL = 'ml-bound';
const T1_SET = 't1-examples';

const CSS = `
.proofs-model { display: grid; gap: var(--space-2); }
.proofs-model ol { margin: 0; padding-left: 1.4rem; display: grid; gap: 0.15rem; }
.proofs-picker { display: grid; gap: var(--space-2); }
.proofs-picker-box > summary { display: grid; gap: 0.1rem; min-height: var(--tap); align-content: center; cursor: pointer; list-style: none; position: relative; padding-right: 2.2rem; }
.proofs-picker-box > summary::-webkit-details-marker { display: none; }
.proofs-picker-box > summary::after { content: "+"; position: absolute; right: 0; top: 50%; translate: 0 -50%; width: 1.6rem; height: 1.6rem; display: grid; place-items: center; border: 1.5px solid var(--border-strong); border-radius: 50%; color: var(--text-muted); font-weight: 700; line-height: 1; }
.proofs-picker-box[open] > summary::after { content: "−"; }
.proofs-picker-q { font-family: var(--font-display); font-size: 1.15rem; font-weight: 700; }
.proofs-picker-now { color: var(--text-muted); font-size: 0.93rem; }
.proofs-picker-box[open] > summary .proofs-picker-now { display: none; }
.proofs-picker-box[open] > summary { margin-bottom: var(--space-1); }
@media (min-width: 48rem) { .proofs-picker-box > summary { pointer-events: none; cursor: default; min-height: 0; padding-right: 0; } .proofs-picker-box > summary::after { display: none; } }
@media (max-width: 47.99rem) { .proofs-model ol { display: none; } .proofs-model { gap: var(--space-1); } }
.proofs-picker h3 { margin: var(--space-2) 0 0; font-family: var(--font); font-size: 0.76rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.proofs-types { display: grid; gap: var(--space-2); grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr)); margin: 0; padding: 0; list-style: none; }
.proofs-type { display: flex; gap: var(--space-2); align-items: baseline; width: 100%; min-height: var(--tap); padding: var(--space-2) var(--space-3); border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.proofs-type:hover { background: var(--surface-2); }
.proofs-type[aria-pressed="true"] { border-color: var(--output); box-shadow: inset 0 0 0 1px var(--output); background: var(--surface-2); font-weight: 700; }
.proofs-type-words { display: grid; gap: 0.1rem; min-width: 0; }
.proofs-type-sub { color: var(--text-muted); font-size: 0.84rem; font-weight: 400; line-height: 1.35; }
@media (max-width: 47.99rem) { .proofs-type-sub { display: none; } }
.proofs-traps[hidden] { display: none; }
.proofs-type-n { font-family: var(--font-display); font-weight: 700; color: var(--output); min-width: 1.3rem; }
.proofs-stage { display: grid; gap: var(--space-3); min-width: 0; }
.proofs-stage > header { display: grid; gap: var(--space-2); }
.proofs-stage > header h2 { margin: 0; }
.proofs-badges { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
.proofs-body { display: grid; gap: var(--space-3); min-width: 0; }
.proofs-body section { min-width: 0; }
.proofs-body h3 { margin: 0 0 var(--space-2); font-size: 0.8rem; font-family: var(--font); font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted); }
.proofs-recognise { margin: 0; padding: var(--space-2) var(--space-3); border-left: 4px solid var(--output); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface-2); font-size: 1.05rem; }
.proofs-idea { margin: 0; font-size: 1.08rem; line-height: 1.55; }
.proofs-body .rich-math { max-width: 100%; display: inline-block; overflow-x: auto; overflow-y: hidden; vertical-align: middle; }
.proof-lines { margin: 0; padding: 0; list-style: none; counter-reset: pline; display: grid; gap: var(--space-2); }
.proof-line { counter-increment: pline; position: relative; padding: var(--space-2) var(--space-3) var(--space-2) 3.1rem; border: 1px solid var(--border); border-left: 4px solid var(--output); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface); min-width: 0; }
.proof-line::before { content: counter(pline); position: absolute; left: var(--space-2); top: var(--space-2); width: 1.9rem; height: 1.9rem; display: grid; place-items: center; border-radius: 50%; border: 1.5px solid var(--output); color: var(--output); font-weight: 700; font-size: 0.95rem; }
.proof-line-text { font-size: 1.04rem; line-height: 1.6; overflow-wrap: anywhere; }
.proof-line-why { margin: 0.3rem 0 0; color: var(--text-muted); font-size: 0.93rem; overflow-wrap: anywhere; }
.proof-line-why b { font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; margin-right: 0.35rem; }
.proof-line-cover { display: none; color: var(--text-muted); font-style: italic; min-height: 2rem; align-items: center; }
.proof-line[data-covered="true"] { border-style: dashed; border-left-style: solid; background: var(--surface-2); }
.proof-line[data-covered="true"] .proof-line-body { display: none; }
.proof-line[data-covered="true"] .proof-line-cover { display: flex; }
.proof-line.is-new { animation: step-in 200ms ease-out; }
.proofs-tools { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
.proofs-tools .btn { min-height: 2.5rem; }
.proofs-filled-box > summary { padding: 0.65rem 0; font-weight: 600; cursor: pointer; }
.proofs-filled-box[data-locked="true"] > summary { color: var(--text-muted); font-weight: 500; }
.proofs-copy { width: 100%; min-height: 9rem; font-family: var(--font-mono); font-size: 0.85rem; }
.proofs-filled { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); }
.proofs-practice { display: grid; gap: var(--space-3); margin: 0; padding: 0; list-style: none; }
.proofs-claim { padding: var(--space-2) var(--space-3); border: 1px solid var(--border); border-left: 4px solid var(--polar); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; }
.proofs-claim p { margin: 0; }
.proofs-verify { margin: 0; padding-left: 1.2rem; display: grid; gap: var(--space-1); }
.proofs-stage .seg { display: grid; width: min(100%, 26rem); }
.proofs-stage .seg > button { padding: 0.2rem 0.6rem; white-space: normal; line-height: 1.15; }
.proofs-stage .chips .chip { min-height: 1.9rem; font-size: 0.86rem; padding: 0 0.6rem; }
@media (prefers-reduced-motion: reduce) { .proof-line.is-new { animation: none; } }
@media print {
  .proofs-stage { border: 0 !important; box-shadow: none !important; padding: 0 !important; }
  .proof-line { break-inside: avoid; border-color: #999; }
  .proof-line[data-covered="true"] { background: #fff; border-style: solid; }
  .proof-line[data-covered="true"] .proof-line-body { display: block !important; }
  .proof-line[data-covered="true"] .proof-line-cover { display: none !important; }
  .proofs-filled .step-card { break-inside: avoid; }
  .proofs-copy { display: none; }
}
`;

const FOLLOW = { yes: 'You can follow this', mostly: 'You can follow most of this', 'idea-only': 'Idea only', no: 'Beyond MAT 412' };

export function mount(el, ctx) {
  const off = [addStyle('proofs', CSS)];
  const focus = ctx.focus || 't2';
  const href = ctx.href;
  const types = safe(() => list('proof', focus), []) || [];
  const t1Proofs = (safe(() => problems({ focus, kind: 'proof' }), []) || []).filter((p) => p.t1);
  const raw = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
  const dot = raw.lastIndexOf('.');
  const tokId = dot > 0 ? raw.slice(0, dot) : raw;
  const tokMode = dot > 0 ? raw.slice(dot + 1) : '';
  const known = (id) => types.some((t) => t.id === id) || (id === T1_SET && t1Proofs.length > 0);
  let current = known(tokId) ? tokId : known(MODEL) ? MODEL : (types[0] || {}).id || (t1Proofs.length ? T1_SET : null);
  let mode = tokMode === 'format' || tokMode === 'write' ? 'format' : 'idea';
  let writing = tokMode === 'write';
  let uncovered = 0;

  const rhTypes = types.filter((t) => isRh(t.id));
  el.append(h('header', { class: 'station-header' }, h('h1', null, 'Proof Practice'),
    h('p', { class: 'station-lede' }, 'Each proof type two ways. The idea, for when you see why it works. The memorized format, to fall back on when the idea will not come: write the lines, fill the slots.')));

  if (!current) {
    const links = ['t2', 'all'].map((id) => focusById(id)).filter((f) => f && f.enabled).map((f) => h('a', { class: 'btn', href: `#${f.id}/proofs` }, `Open in ${f.label} focus`));
    el.append(h('section', { class: 'panel' }, h('p', { class: 'empty-note' }, 'No proof types are filed under this focus.'), h('div', { class: 'row', style: 'margin-top: var(--space-2)' }, links)));
    return () => { for (const f of off.splice(0)) safe(f); };
  }

  // ---- the model: the professor's 3-step ML style
  const model = get('proof', MODEL);
  const modelEx = model ? get('problem', model.worked) : null;
  if (model && known(MODEL) && modelEx) {
    const ol = h('ol', null, (modelEx.steps || []).map((s, i) => h('li', null, h('b', null, `Step ${i + 1}: `), titleEl('span', null, s.title || ''))));
    const open = h('button', { type: 'button', class: 'btn', id: 'proofs-open-model' }, 'Open the ML format');
    open.addEventListener('click', () => { select(MODEL, 'format', true); });
    el.append(h('section', { class: 'callout proofs-model no-print', id: 'proofs-model', style: '--tone: var(--output)', 'aria-label': 'The model proof' },
      h('p', { style: 'margin: 0' }, h('b', null, 'The model: '), 'the professor writes proofs as numbered steps, each one justified. His ML proof (review Proofs #1) is the pattern for every format here.'),
      ol, h('div', null, open)));
  }

  // ---- picker
  // On a phone the picker is a disclosure that names the current type, so the proof itself starts on the first
  // screen; on wider screens it is always open.
  const pickNow = h('span', { class: 'proofs-picker-now', id: 'proofs-picker-now' });
  const pickBox = h('details', { class: 'proofs-picker-box', id: 'proofs-picker-box' }, h('summary', { id: 'proofs-picker-toggle' }, h('span', { class: 'proofs-picker-q', id: 'proofs-picker-title' }, 'Which kind of proof is it?'), pickNow));
  const pickerNav = h('nav', { class: 'panel proofs-picker no-print', id: 'proofs-picker', 'aria-labelledby': 'proofs-picker-title' }, pickBox);
  const picker = pickBox;
  const wideMq = (() => { try { return matchMedia('(min-width: 48rem)'); } catch { return null; } })();
  const isWide = () => !wideMq || wideMq.matches;
  const syncPicker = () => { if (isWide()) pickBox.open = true; };
  pickBox.open = isWide();
  if (wideMq) { safe(() => wideMq.addEventListener('change', syncPicker)); off.push(() => safe(() => wideMq.removeEventListener('change', syncPicker))); }
  const picks = new Map();
  const addGroup = (title, rows, note) => {
    if (!rows.length) return;
    if (title) picker.append(h('h3', null, title));
    if (note) picker.append(richEl('p', { class: 'muted', style: 'margin: 0; font-size: 0.92rem' }, note));
    const ul = h('ul', { class: 'proofs-types' });
    for (const t of rows) {
      const b = h('button', { type: 'button', class: 'proofs-type', id: `proofs-pick-${t.id}`, 'data-proof': t.id, 'aria-pressed': 'false' },
        h('span', { class: 'proofs-type-n', 'aria-hidden': 'true' }, String(t.n ?? '·')));
      // The label is the type's name. Its format summary (data: `short`, which may carry maths) is a muted second line.
      const words = h('span', { class: 'proofs-type-words' }, titleEl('span', { class: 'proofs-type-name' }, t.label || t.name));
      if (t.short && t.short !== (t.label || t.name)) words.append(richEl('span', { class: 'proofs-type-sub' }, t.short));
      b.append(words);
      b.addEventListener('click', () => { if (!isWide()) pickBox.open = false; select(t.id, mode, true); });
      picks.set(t.id, b);
      ul.append(h('li', null, b));
    }
    picker.append(ul);
  };
  const isT1Type = (t) => Array.isArray(t.focus) && t.focus.includes('t1') && !t.focus.includes('t2');
  const courseTypes = types.filter((t) => !isRh(t.id) && !isT1Type(t));
  const t1Types = types.filter((t) => !isRh(t.id) && isT1Type(t));
  addGroup(rhTypes.length || t1Proofs.length || t1Types.length ? 'Test 2 proof types' : '', courseTypes);
  const t1Rows = t1Types.map((t) => ({ ...t, label: String(t.name).replace(/^Test 1:\s*/, '') }));
  if (t1Proofs.length) t1Rows.push({ id: T1_SET, n: 'T1', name: `Test 1 proof examples (${t1Proofs.length})` });
  addGroup('Test 1 proof types', t1Rows);
  addGroup('The 2026 proof, step by step (experimental)', rhTypes.map((t) => ({ ...t, label: String(t.name).replace(/^RH proof step \d+:\s*/, '') })), safe(() => RH_PROOF.honesty, ''));
  el.append(pickerNav);

  const stage = h('section', { class: 'panel proofs-stage', id: 'proofs-stage', 'data-tone': 'output', style: '--tone: var(--output)' });
  el.append(stage);

  // ---- idea practice: prompt → hint → idea → full solution
  function practiceCard(p, type, k) {
    const uid = `proofs-${type.id}-pr-${p.id}`;
    const card = h('article', { class: 'pcard', id: uid, 'data-problem': p.id, 'aria-label': (p.source && p.source.label) || p.id });
    card.append(h('div', { class: 'pcard-head' }, h('span', { class: 'source-badge', 'data-source': p.t1 ? 'text' : (p.source || {}).kind || 'text' }, (p.source && p.source.label) || p.id), h('span', { class: 'kicker' }, `Practice ${k}`)),
      richEl('p', { class: 'pcard-statement' }, p.statement || ''));
    const rungs = [];
    const first = (p.steps || [])[0];
    const hintBits = [];
    if (type.name && type.id !== T1_SET) hintBits.push(`This is a "${type.name}" proof.`);
    if (first && first.title) hintBits.push(`${p.t1 ? 'Try the' : 'Start with:'} ${String(first.title).toLowerCase()}.`);
    if (p.steps && p.steps.length > 1) hintBits.push(`${p.steps.length} ${p.t1 ? 'routes' : 'steps'} in all.`);
    if (hintBits.length) rungs.push({ kind: 'note', label: 'Hint', button: 'Show a hint', render: (li) => li.append(h('p', null, hintBits.join(' '))) });
    const full = problemRungs(p, ctx);
    const idea = full.find((r) => r.kind === 'idea');
    if (idea) rungs.push(idea);
    const rest = full.filter((r) => r.kind !== 'idea');
    if (rest.length) {
      rungs.push({ kind: 'answer', label: 'Full solution', button: 'Show the full solution', render: (li) => {
        const ol = h('ol', { class: 'proofs-filled' });
        for (const r of rest) { const item = h('li', { class: 'step-card', 'data-kind': r.kind }, titleEl('span', { class: 'step-label' }, r.label || '')); safe(() => r.render(item)); ol.append(item); }
        li.append(ol);
      } });
    }
    card.append(ladder(rungs, { id: `${uid}-ladder` }).el);
    card.append(h('div', { class: 'pcard-foot' }, h('a', { class: 'chip', href: href(`bank-${p.id}`) }, 'Open in the problem bank')));
    return card;
  }

  function ideaView(t) {
    const body = h('div', { class: 'proofs-body', id: 'proofs-idea' });
    const sec = (title, ...kids) => { const k = kids.flat().filter(Boolean); if (k.length) body.append(h('section', null, h('h3', null, title), k)); };
    if (t.when) sec('How to recognise it', richEl('p', { class: 'proofs-recognise' }, t.when));
    if (t.claim) sec('What this step claims', h('div', { class: 'proofs-claim' }, richEl('p', null, t.claim)));
    const ideaKids = [];
    if (t.plainIdea) ideaKids.push(richEl('p', { class: 'proofs-idea' }, `**${t.plainIdea}**`));
    if (t.idea) ideaKids.push(richEl('p', { class: 'proofs-idea' }, t.idea));
    sec('The idea', ideaKids);
    if (Array.isArray(t.verify) && t.verify.length) {
      const ul = h('ul', { class: 'proofs-verify' });
      for (const v of t.verify) {
        const li = richEl('li', null, v.text || '');
        if (v.problem && get('problem', v.problem)) li.append(' ', h('a', { class: 'ref-chip', 'data-kind': 'problem', href: href(`bank-${v.problem}`) }, 'worked'));
        ul.append(li);
      }
      sec('What you can check yourself', ul);
    }
    if (t.beyond) sec('What is beyond this course', richEl('p', { style: 'margin: 0' }, t.beyond));
    const tricks = (t.tricks || []).map((id) => refChip(`trick:${id}`, ctx, { class: 'chip', kind: false })).filter(Boolean);
    if (tricks.length) sec('Tricks inside it', h('div', { class: 'chips' }, tricks));
    const worked = t.worked ? get('problem', t.worked) : null;
    if (worked) sec(t.id === MODEL ? 'Explainer example: the professor’s Proofs #1' : 'Explainer example', safe(() => problemCard(worked, ctx, { idPrefix: `proofs-${t.id}-ex`, compact: true })));
    const practice = (t.practice || []).map((id) => get('problem', id)).filter(Boolean);
    if (practice.length) {
      const ul = h('ul', { class: 'proofs-practice' });
      practice.forEach((p, i) => ul.append(h('li', null, safe(() => practiceCard(p, t, i + 1)) || '')));
      sec('Practice the idea: prompt, hint, idea, full solution', ul);
    }
    const traps = trapList(t.traps);
    if (traps) sec('Traps', traps);
    return body;
  }

  function copyText(t) {
    const out = [`${t.name}: the memorized format`, ''];
    (t.template || []).forEach((l, i) => {
      out.push(`${i + 1}. ${String(l.line || '').replace(/\*\*/g, '')}`);
      if (l.why) out.push(`   Why: ${String(l.why).replace(/\*\*/g, '')}`);
    });
    if ((t.traps || []).length) { out.push('', 'Traps:'); for (const x of t.traps) out.push(`- ${String(x).replace(/\*\*/g, '')}`); }
    return out.join('\n');
  }

  function formatView(t) {
    const body = h('div', { class: 'proofs-body', id: 'proofs-format' });
    const lines = t.template || [];
    const segRead = h('button', { type: 'button', id: 'proofs-format-read', 'aria-pressed': String(!writing) }, 'Read it');
    const segWrite = h('button', { type: 'button', id: 'proofs-format-write', 'aria-pressed': String(writing) }, 'Write it from memory');
    const next = h('button', { type: 'button', class: 'btn btn-primary', id: 'proofs-line-next' });
    const allBtn = h('button', { type: 'button', class: 'btn', id: 'proofs-line-all' }, 'Uncover all');
    const cover = h('button', { type: 'button', class: 'btn btn-quiet', id: 'proofs-line-cover' }, 'Cover again');
    const printBtn = h('button', { type: 'button', class: 'btn', id: 'proofs-print' }, 'Print');
    const copyBtn = h('button', { type: 'button', class: 'btn', id: 'proofs-copy' }, 'Copy as text');
    const note = h('span', { class: 'muted', id: 'proofs-format-status', role: 'status' });
    const area = h('textarea', { class: 'proofs-copy', id: 'proofs-copy-text', readonly: true, hidden: true, 'aria-label': 'The format as plain text, with maths in TeX' });

    const ol = h('ol', { class: 'proof-lines', id: 'proofs-lines', 'aria-label': 'The memorized format, line by line' });
    const items = lines.map((l, i) => {
      const inner = h('div', { class: 'proof-line-body' }, richEl('div', { class: 'proof-line-text' }, l.line || ''));
      if (l.why) { const w = h('p', { class: 'proof-line-why' }, h('b', null, 'Why')); rich(w, l.why, { append: true }); inner.append(w); }
      const chips = refRow(l.refs, ctx, { label: 'Justified by' });
      if (chips) inner.append(chips);
      const li = h('li', { class: 'proof-line', id: `proofs-line-${i + 1}`, 'data-covered': 'false' }, inner,
        h('div', { class: 'proof-line-cover' }, `Line ${i + 1} of ${lines.length}: write it on paper from memory, then uncover.`));
      ol.append(li);
      return li;
    });
    let det = null;            // the filled-in example: shut while lines are still covered
    let detSummary = null;
    let trapSec = null;
    function sync(animateIdx) {
      segRead.setAttribute('aria-pressed', String(!writing));
      segWrite.setAttribute('aria-pressed', String(writing));
      items.forEach((li, i) => {
        li.dataset.covered = String(writing && i >= uncovered);
        li.classList.toggle('is-new', i === animateIdx);
      });
      const left = lines.length - uncovered;
      next.hidden = !writing || left <= 0;
      allBtn.hidden = !writing || left <= 0;
      cover.hidden = !writing || uncovered === 0;
      if (!next.hidden) next.textContent = `Uncover line ${uncovered + 1}`;
      note.textContent = writing ? (left > 0 ? `${uncovered} of ${lines.length} lines showing.${trapSec ? ' The traps show after the last line.' : ''}` : 'All lines showing. Check yours against the filled-in example, then cover again and write it once more.') : '';
      if (trapSec) trapSec.hidden = writing && left > 0;
      if (det) {
        const locked = writing && left > 0;
        if (locked && det.dataset.user !== 'true') det.open = false;
        else if (!locked && det.dataset.user !== 'true') det.open = true;
        det.dataset.locked = String(locked);
        detSummary.textContent = locked ? 'Check against the filled-in example (this shows the answer)' : 'The format filled in';
      }
    }
    segRead.addEventListener('click', () => { writing = false; if (det) delete det.dataset.user; setHash(ctx, `proofs-${t.id}.format`); sync(); });
    segWrite.addEventListener('click', () => { writing = true; uncovered = 0; if (det) delete det.dataset.user; setHash(ctx, `proofs-${t.id}.write`); sync(); });
    next.addEventListener('click', () => { uncovered = Math.min(lines.length, uncovered + 1); sync(uncovered - 1); if (uncovered >= lines.length) safe(() => cover.focus()); });
    allBtn.addEventListener('click', () => { uncovered = lines.length; sync(); safe(() => cover.focus()); });
    cover.addEventListener('click', () => { uncovered = 0; if (det) delete det.dataset.user; sync(); safe(() => next.focus()); });
    printBtn.addEventListener('click', () => safe(() => window.print()));
    copyBtn.addEventListener('click', () => {
      const text = copyText(t);
      area.value = text;
      area.hidden = false;
      const done = (ok) => { note.textContent = ok ? 'Copied. Maths is written in TeX between $ signs.' : 'Select the text below and copy it. Maths is written in TeX between $ signs.'; };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => { safe(() => area.select()); done(false); });
        else { area.select(); done(false); }
      } catch { safe(() => area.select()); done(false); }
    });

    body.append(h('div', { class: 'proofs-tools no-print' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'Read the format or practice writing it' }, segRead, segWrite), printBtn, copyBtn));
    body.append(h('section', null, h('h3', null, 'The format: write these lines, fill the ⟨slots⟩'), ol,
      h('div', { class: 'proofs-tools no-print', style: 'margin-top: var(--space-2)' }, next, allBtn, cover, note), area));

    const worked = t.worked ? get('problem', t.worked) : null;
    if (worked) {
      const fl = h('ol', { class: 'proofs-filled', id: 'proofs-filled' });
      for (const r of problemRungs(worked, ctx).filter((x) => x.kind !== 'idea')) {
        const item = h('li', { class: 'step-card', 'data-kind': r.kind }, titleEl('span', { class: 'step-label' }, r.label || ''));
        safe(() => r.render(item));
        fl.append(item);
      }
      detSummary = h('summary', { id: 'proofs-filled-toggle' }, 'The format filled in');
      det = h('details', { id: 'proofs-filled-box', class: 'proofs-filled-box' }, detSummary, richEl('p', { class: 'pcard-statement', style: 'margin-top: var(--space-2)' }, worked.statement || ''), fl);
      // Only a tap on the summary itself counts as "the student chose to look".
      detSummary.addEventListener('click', () => { det.dataset.user = 'true'; });
      det.open = !writing;
      body.append(h('section', null, h('h3', null, t.id === MODEL ? 'The format, filled in: the professor’s Proofs #1 in his 3-step style' : `The format, filled in: ${(worked.source && worked.source.label) || 'worked example'}`), det));
    }
    // The traps name the steps ("Leaving out Step 2"), so in write mode they stay hidden until every line is showing.
    const traps = trapList(t.traps);
    if (traps) { trapSec = h('section', { class: 'proofs-traps', id: 'proofs-traps' }, h('h3', null, 'Traps'), traps); body.append(trapSec); }
    sync();
    return body;
  }

  function t1View() {
    const body = h('div', { class: 'proofs-body', id: 'proofs-idea' });
    body.append(h('p', { class: 'proofs-idea' }, 'The proof examples from the Test 1 review. Each can be done in the Cartesian address or the polar one. Pick the address that makes it short.'));
    const ul = h('ul', { class: 'proofs-practice' });
    t1Proofs.forEach((p, i) => ul.append(h('li', null, safe(() => practiceCard(p, { id: T1_SET, name: '' }, i + 1)) || '')));
    body.append(ul);
    return body;
  }

  function paint() {
    for (const [id, b] of picks) b.setAttribute('aria-pressed', String(id === current));
    { const cur = picks.get(current); const nm = cur ? cur.querySelector('.proofs-type-name') : null; const no = cur ? cur.querySelector('.proofs-type-n') : null; pickNow.textContent = nm ? `Now: ${no ? `${no.textContent} · ` : ''}${nm.textContent}` : ''; }
    stage.replaceChildren();
    if (current === T1_SET) {
      stage.append(h('header', null, h('h2', { id: 'proofs-title' }, 'Test 1 proof examples')), t1View());
      return;
    }
    const t = types.find((x) => x.id === current);
    if (!t) return;
    const badges = h('div', { class: 'proofs-badges' });
    if (t.n != null) badges.append(h('span', { class: 'badge', 'data-tone': 'output' }, isRh(t.id) ? `RH proof step ${t.step ?? ''}`.trim() : `Proof type ${t.n}`));
    if (t.id === MODEL) badges.append(h('span', { class: 'badge' }, 'The model'));
    if (t.status) badges.append(h('span', { class: 'badge' }, `Status: ${t.status}`));
    if (t.follow) badges.append(h('span', { class: 'badge', 'data-tone': 'polar' }, FOLLOW[t.follow] || `Follow: ${t.follow}`));
    const place = refChip(`place:${t.place}`, ctx, { class: 'chip' });
    if (place) badges.append(h('span', { class: 'kicker' }, 'Place'), place);
    const segIdea = h('button', { type: 'button', id: 'proofs-mode-idea', 'aria-pressed': String(mode === 'idea') }, 'The idea');
    const segFormat = h('button', { type: 'button', id: 'proofs-mode-format', 'aria-pressed': String(mode === 'format') }, 'Memorized format');
    segIdea.addEventListener('click', () => select(t.id, 'idea', false));
    segFormat.addEventListener('click', () => select(t.id, 'format', false));
    stage.append(h('header', null, badges, titleEl('h2', { id: 'proofs-title', tabindex: '-1' }, t.name),
      h('div', { class: 'no-print' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'The idea or the memorized format' }, segIdea, segFormat))));
    stage.append(safe(() => (mode === 'format' ? formatView(t) : ideaView(t))) || h('p', { class: 'muted' }, 'This proof type could not be drawn.'));
  }

  function select(id, m, scroll) {
    const changed = id !== current;
    current = id;
    if (m !== mode || changed) { writing = false; uncovered = 0; }
    mode = id === T1_SET ? 'idea' : m;
    setHash(ctx, id === T1_SET ? `proofs-${id}` : mode === 'format' ? `proofs-${id}.format` : `proofs-${id}`);
    paint();
    if (scroll) {
      safe(() => stage.scrollIntoView({ block: 'start' }));
      const t = stage.querySelector('#proofs-title');
      if (t) safe(() => t.focus({ preventScroll: true }));
    } else {
      const b = stage.querySelector(mode === 'format' ? '#proofs-mode-format' : '#proofs-mode-idea');
      if (b) safe(() => b.focus({ preventScroll: true }));
    }
  }

  // Focus switch: keep the write-from-memory progress; the router's own re-anchor then finds the same line by id.
  safe(() => ctx.scrollAnchor({
    capture: () => ({ id: current, mode, writing, uncovered }),
    restore: (key) => {
      if (!key || key.id !== current || key.mode !== mode || mode !== 'format') return false;
      if (key.writing === writing && key.uncovered === uncovered) return false;
      writing = !!key.writing;
      uncovered = key.uncovered | 0;
      paint();
      return false;
    },
  }));

  paint();
  if (known(tokId)) requestAnimationFrame(() => safe(() => stage.scrollIntoView({ block: 'start' })));
  return () => { for (const f of off.splice(0)) safe(f); };
}

function setHash(ctx, route) {
  try { history.replaceState(history.state, '', ctx.href(route)); } catch { /* sandboxed history */ }
}
