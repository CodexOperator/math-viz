// js/core/rich.js — rendering of data strings. Owner: UI agent (ARCHITECTURE 4.3).
// A Rich string is prose with inline $TeX$, **bold** and ⟨slots⟩. Nothing here ever assigns a data string to innerHTML:
// text goes through textContent, maths through KaTeX (core/katex.js).
import { tex, proseParts } from './katex.js';
// resolveRef comes through js/data/refs.js, not js/data/index.js: importing the tables here would make every page that
// draws text fetch every dataset. The data module hands its resolver over when it is loaded.
import { resolveRef } from '../data/refs.js';

const SVGNS = 'http://www.w3.org/2000/svg';

function fill(n, attrs, kids, setter) {
  if (attrs) {
    for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'text') n.textContent = String(v);
      else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else setter(k, v === true ? '' : String(v));
    }
  }
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    n.append(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return n;
}
// h('a', { class, href, onclick }, ...children)
export function h(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  return fill(n, attrs, kids, (k, v) => n.setAttribute(k, v));
}
export function sv(tag, attrs, ...kids) {
  const n = document.createElementNS(SVGNS, tag);
  return fill(n, attrs, kids, (k, v) => n.setAttribute(k, v));
}

// One <style data-for="..."> per station, removed by the returned function.
export function addStyle(name, css) {
  const style = document.createElement('style');
  style.setAttribute('data-for', name);
  style.textContent = css;
  document.head.appendChild(style);
  return () => style.remove();
}

// Split on unescaped single $ ... $.
export function richParts(str) {
  const s = str == null ? '' : String(str);
  const out = [];
  let i = 0;
  let buf = '';
  while (i < s.length) {
    const c = s[i];
    if (c === '\\' && s[i + 1] === '$') { buf += '$'; i += 2; continue; }
    if (c === '$') {
      const j = s.indexOf('$', i + 1);
      if (j > i) {
        if (buf) out.push({ math: false, text: buf });
        buf = '';
        out.push({ math: true, text: s.slice(i + 1, j) });
        i = j + 1;
        continue;
      }
    }
    buf += c;
    i++;
  }
  if (buf) out.push({ math: false, text: buf });
  return out;
}

function appendProse(host, text) {
  // ⟨slots⟩ are highlighted; '^' exponents become superscripts (the handout way: e^z).
  const re = /⟨[^⟩]*⟩/g;
  let at = 0;
  const plain = (t) => {
    for (const p of proseParts(t)) {
      if (p.sup) { const sup = document.createElement('sup'); sup.className = 'prose-sup'; sup.textContent = p.text; host.append(sup); }
      else host.append(document.createTextNode(p.text));
    }
  };
  for (const m of text.matchAll(re)) {
    if (m.index > at) plain(text.slice(at, m.index));
    const slot = document.createElement('span');
    slot.className = 'slot';
    slot.textContent = m[0].slice(1, -1);
    host.append(slot);
    at = m.index + m[0].length;
  }
  if (at < text.length) plain(text.slice(at));
}

// **bold** may begin, end or contain $maths$: the markers are found across the whole string (outside maths), so
// "**$e^z$ trades the addresses.**" is bold from end to end. An unmatched last marker stays as typed.
function boldRuns(parts) {
  let marks = 0;
  for (const p of parts) if (!p.math) marks += (p.text.match(/\*\*/g) || []).length;
  let usable = marks - (marks % 2);
  const out = [];
  let bold = false;
  for (const p of parts) {
    if (p.math) { out.push({ math: true, text: p.text, bold }); continue; }
    const bits = p.text.split('**');
    bits.forEach((b, i) => {
      if (i > 0) { if (usable > 0) { bold = !bold; usable--; } else b = `**${b}`; }
      if (b !== '') out.push({ math: false, text: b, bold });
    });
  }
  return out;
}

// Punctuation that follows inline maths stays on the maths' line: the last piece of the formula and the marks after it
// sit in one no-wrap span, so a line never starts with "." or ", or".
const TAIL = /^[.,;:!?)\]’”]+/;
function keepTail(span, tail) {
  const bases = span.querySelectorAll('.katex-html > .base');
  const last = bases[bases.length - 1];
  if (!last) { span.append(tail); return; }
  const wrap = document.createElement('span');
  wrap.className = 'math-tail';
  last.replaceWith(wrap);
  wrap.append(last, tail);
}

// rich(el, 'Take $M = 2$ on **every** point') -> el (cleared first unless opts.append)
export function rich(el, str, opts = {}) {
  if (!el) return el;
  if (!opts.append) el.replaceChildren();
  if (el.classList) el.classList.add('rich');
  const runs = boldRuns(richParts(str));
  let strong = null;
  for (let i = 0; i < runs.length; i++) {
    const p = runs[i];
    let host = el;
    if (p.bold) { if (!strong) { strong = document.createElement('strong'); el.append(strong); } host = strong; } else strong = null;
    if (p.math) {
      const span = document.createElement('span');
      span.className = 'rich-math';
      try { tex(span, p.text, { display: false }); } catch { span.textContent = p.text; }
      host.append(span);
      const next = runs[i + 1];
      const m = next && !next.math ? TAIL.exec(next.text) : null;
      if (m) { keepTail(span, m[0]); runs[i + 1] = { ...next, text: next.text.slice(m[0].length) }; }
    } else if (p.text) appendProse(host, p.text);
  }
  return el;
}
export function richEl(tag, attrs, str) {
  return rich(h(tag, attrs), str);
}
// Display TeX in its own scrolling block.
export function texBlock(src, cls) {
  const d = h('div', { class: `tex-block${cls ? ' ' + cls : ''}` });
  if (!src) return d;
  try { tex(d, src, { display: true }); d.dataset.tex = String(src); } catch { d.textContent = String(src); }
  return d;
}
// A short title that may carry e^z style exponents.
export function titleEl(tag, attrs, text) {
  const n = h(tag, attrs);
  appendProse(n, String(text == null ? '' : text));
  return n;
}
// Rich string -> plain text (search index, aria-labels).
export function plainOf(str) {
  return richParts(str).map((p) => (p.math ? p.text.replace(/\\(?:operatorname|text|mathbb)\s*\{([^}]*)\}/g, '$1').replace(/\\[,;!]/g, ' ').replace(/\\([a-zA-Z]+)/g, '$1 ').replace(/[{}$]/g, ' ') : p.text.replace(/\*\*/g, '')))
    .join(' ').replace(/\s+/g, ' ').trim();
}

const KIND_WORD = { concept: 'concept', trick: 'trick', proc: 'procedure', proof: 'proof', problem: 'problem', place: 'place', guide: 'guide' };

// A chip that links to whatever a Ref names. A dangling ref renders nothing (returns null).
export function refChip(ref, ctx, opts = {}) {
  let r;
  try { r = resolveRef(ref); } catch { return null; }
  if (!r || !r.item) return null;
  const href = ctx && ctx.href ? ctx.href(r.route) : `#${r.route}`;
  const a = h('a', { class: opts.class || 'ref-chip', href, 'data-kind': r.kind, 'data-ref': `${r.kind}:${r.id}`, title: `${KIND_WORD[r.kind] || r.kind}: ${plainOf(r.title)}` });
  if (opts.kind !== false && r.kind !== 'place') a.append(h('span', { class: 'ref-kind', 'aria-hidden': 'true' }, opts.kindLabel || KIND_WORD[r.kind] || r.kind));
  const label = h('span', null);
  let text = opts.label || r.title;
  if (r.kind === 'trick' && r.item.n && !opts.label) text = `${r.item.n} · ${r.title}`;
  if (r.kind === 'place' && r.item.short && !opts.label) text = r.item.short;
  appendProse(label, String(text));
  a.append(label);
  return a;
}
// A row of ref chips; returns null when every ref dangles (so callers can skip the wrapper).
export function refRow(refs, ctx, { label = 'Why', kind } = {}) {
  const chips = (refs || []).map((r) => refChip(kind ? `${kind}:${r}` : r, ctx)).filter(Boolean);
  if (!chips.length) return null;
  return h('div', { class: 'why-row' }, label ? h('span', { class: 'kicker' }, label) : null, chips);
}
export function trapList(traps) {
  if (!Array.isArray(traps) || !traps.length) return null;
  return h('ul', { class: 'trap-list', 'aria-label': 'Traps' }, traps.map((t) => richEl('li', null, t)));
}
export function safe(fn, fallback = null) {
  try { return fn(); } catch (err) { console.warn('[mv] a part of the page was skipped', err); return fallback; }
}
export function prefersReduced(ctx) {
  try { return !!(ctx && ctx.theme && ctx.theme.prefersReducedMotion && ctx.theme.prefersReducedMotion()); } catch { return false; }
}
