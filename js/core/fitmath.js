// js/core/fitmath.js — keeps long maths from widening the page or looking cut off. Owner: UI agent.
// Inline maths normally wraps at its relations and operators. A piece that still cannot fit (one long unbreakable
// base) gets .is-wide, which lets it scroll sideways inside its line instead of widening the page. One watcher for
// the whole view: it re-checks after anything is added (reveals, lazy panels) and after a resize.
import { tex } from './katex.js';

// ---- display maths (.tex-block). A headline formula that is wider than its column used to scroll with nothing to show
// it, so it read as cut off. Now, in order: (1) break it at its main arrow or relation into two lines, (2) shrink it down
// to 0.74 of its size, (3) only then let it scroll, with a fade on the edge that still hides something.
const BREAKS = ['\\longmapsto', '\\mapsto', '\\Longrightarrow', '\\implies', '\\iff', '\\Longleftrightarrow', '\\quad', '\\qquad'];
const RELS = ['=', '\\le', '\\leq', '\\ge', '\\geq', '<', '>', '\\approx', '\\subset', '\\to'];
export function splitTex(src) {
  const s = String(src);
  if (/\\\\|\\begin\{/.test(s)) return null;
  const hits = [];
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === '\\') {
      const m = /^\\[a-zA-Z]+/.exec(s.slice(i));
      if (m) {
        if (m[0] === '\\left') depth++;
        else if (m[0] === '\\right') depth--;
        else if (depth === 0 && (BREAKS.includes(m[0]) || RELS.includes(m[0]))) hits.push({ at: i, tok: m[0], strong: BREAKS.includes(m[0]) });
        i += m[0].length - 1;
      } else i++;
    } else if (depth === 0 && (c === '=' || c === '<' || c === '>')) hits.push({ at: i, tok: c, strong: false });
  }
  const usable = hits.filter((x) => x.at > 4 && x.at < s.length - 4 && !/[_^]\s*$/.test(s.slice(0, x.at)));
  if (!usable.length) return null;
  const mid = s.length / 2;
  const pool = usable.some((x) => x.strong) ? usable.filter((x) => x.strong) : usable;
  pool.sort((a, b) => Math.abs(a.at - mid) - Math.abs(b.at - mid));
  const k = pool[0];
  const a = s.slice(0, k.at).replace(/[,\s]+$/, '');
  const spacer = k.tok === '\\quad' || k.tok === '\\qquad';
  const b = spacer ? s.slice(k.at + k.tok.length) : `{}${s.slice(k.at)}`;
  return `\\begin{gathered} ${a} \\\\ ${b} \\end{gathered}`;
}
// Maths that scrolls sideways must be reachable from the keyboard: it becomes a tab stop, and the arrow keys scroll it.
// Not inside a link or a button, which is already a tab stop and must not hold another one.
function setScrolls(el, on) {
  if (on) {
    if (!el.hasAttribute('tabindex') && !el.closest('a, button, summary, label, [role="button"], [role="tab"]')) { el.setAttribute('tabindex', '0'); el.dataset.fitTab = '1'; }
  } else if (el.dataset.fitTab) { el.removeAttribute('tabindex'); delete el.dataset.fitTab; }
}
function naturalWidth(d) {
  let wide = 0;
  for (const b of d.querySelectorAll('.katex-display > .katex > .katex-html > .base, .katex-display > .katex > .katex-html > .tag')) wide += b.offsetWidth;
  return wide;
}
function fitBlocks(root, everything) {
  const blocks = root.querySelectorAll(everything ? '.tex-block' : '.tex-block:not([data-fitb])');
  const jobs = [];
  for (const d of blocks) {
    if (everything) {
      d.style.removeProperty('--fit'); d.classList.remove('is-scroll', 'at-end'); setScrolls(d, false);
      if (d.dataset.split && d.dataset.tex) { delete d.dataset.split; tex(d, d.dataset.tex, { display: true }); }
    }
    jobs.push(d);
  }
  let again = false;
  const todo = [];
  for (const d of jobs) {                    // read
    const avail = d.clientWidth;
    if (!avail) continue;                    // hidden: look again when something changes
    todo.push({ d, avail, nat: naturalWidth(d) });
  }
  for (const { d, avail, nat } of todo) {    // write
    d.dataset.fitb = '1';
    if (nat <= avail + 1) continue;
    if (!d.dataset.split && d.dataset.tex) {
      const two = splitTex(d.dataset.tex);
      if (two) { d.dataset.split = '1'; tex(d, two, { display: true }); if (!d.classList.contains('tex-error')) { delete d.dataset.fitb; again = true; continue; } tex(d, d.dataset.tex, { display: true }); }
    }
    const ratio = avail / nat;
    if (ratio >= 0.74) d.style.setProperty('--fit', String(Math.floor(ratio * 98) / 100));
    else { d.style.setProperty('--fit', '0.8'); d.classList.add('is-scroll'); setScrolls(d, true); }
  }
  return again;
}

export function watchWideMath(root) {
  if (!root || typeof MutationObserver === 'undefined') return () => {};
  let raf = 0;
  let all = true;
  const blockOf = (n) => {
    let p = n.parentElement;
    while (p && p !== root) {
      const d = getComputedStyle(p).display;
      if (d !== 'inline' && d !== 'contents') return p;
      p = p.parentElement;
    }
    return root;
  };
  const check = () => {
    raf = 0;
    const spans = root.querySelectorAll(all ? '.rich-math' : '.rich-math:not([data-fit])');
    const widths = new Map();
    const todo = [];
    for (const sp of spans) {
      if (all) { sp.classList.remove('is-wide', 'at-end'); setScrolls(sp, false); }
      const k = sp.firstElementChild;
      if (!k) continue;
      todo.push(sp);
    }
    // read everything first, then write (one layout)
    const wide = [];
    for (const sp of todo) {
      const b = blockOf(sp);
      let w = widths.get(b);
      if (w === undefined) { const cs = getComputedStyle(b); w = b.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0); widths.set(b, w); }
      if (!w) continue;                       // hidden (a closed <details>): look again when something changes
      let max = 0;
      for (const base of sp.querySelectorAll('.katex-html .base')) { const bw = base.offsetWidth; if (bw > max) max = bw; }
      sp.dataset.fit = '1';
      if (max > w) wide.push(sp);
    }
    for (const sp of wide) { sp.classList.add('is-wide'); setScrolls(sp, true); }
    let more = false;
    try { more = fitBlocks(root, all); } catch { /* a formula that cannot be measured keeps its scroll */ }
    all = false;
    if (more && !raf) raf = requestAnimationFrame(check);
  };
  const kick = (everything) => { if (everything) all = true; if (!raf) raf = requestAnimationFrame(check); };
  const mo = new MutationObserver(() => kick(false));
  mo.observe(root, { childList: true, subtree: true });
  const onToggle = () => kick(false);
  const onResize = () => kick(true);
  const onScroll = (e) => { const d = e.target; if (d && d.classList && (d.classList.contains('is-scroll') || d.classList.contains('is-wide'))) d.classList.toggle('at-end', d.scrollLeft + d.clientWidth >= d.scrollWidth - 4); };
  root.addEventListener('scroll', onScroll, true);
  root.addEventListener('toggle', onToggle, true);
  window.addEventListener('resize', onResize);
  // The KaTeX fonts are separate files that arrive after the first measure: a formula measured in a fallback font
  // has the wrong width, so measure everything again each time a font lands.
  let fonts = null;
  try { fonts = document.fonts && document.fonts.addEventListener ? document.fonts : null; } catch { /* no font API */ }
  if (fonts) fonts.addEventListener('loadingdone', onResize);
  kick(true);
  return () => { if (fonts) fonts.removeEventListener('loadingdone', onResize); mo.disconnect(); root.removeEventListener('toggle', onToggle, true); root.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', onResize); if (raf) cancelAnimationFrame(raf); };
}
