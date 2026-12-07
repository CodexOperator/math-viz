// js/stations/rh-home.js — the experimental Riemann Hypothesis home: "The Walk That Never Quite Closes".
// Layout (LOG.md, RH CONTENT, note 4): experimental banner · lede · the staircase from the course tools up to the
// proof · the eleven places · same tricks, new costume · the proof in four steps · the status panel (what machines
// verified against what people understand, with dated sources) · what you can follow · tools.
// Everything said about the proof comes from js/data/rh/*; this file adds layout only.
import { h, rich, richEl, titleEl, refChip, safe } from '../core/rich.js';
import { chipLink, homeStyle, homeHeader, mapPanel, storyNodes, dotsFor, toolCards, moreLinks, heroGrid, heroPicture, jumpLink } from '../core/homekit.js';
import { get, list, routeOf, RH_STORY, RH_SPINE, RH_PLACES, RH_TRICKS, RH_PROOF, RH_PROOF_TYPES, RH_STATUS, RH_SOURCES } from '../data/index.js';
import { T2_TOOLS, focusById } from '../data/focus.js';
import { stationById } from '../registry.js';
import { shortName } from './all-home.js';

const FOLLOW_WORD = { yes: 'You can follow this', mostly: 'Mostly within reach', 'idea-only': 'The idea only', no: 'Beyond this course' };
const STATUS_WORD = { classical: 'Classical mathematics', reconstructed: 'Reconstructed from the Lean code' };
const BASIS_WORD = { secondary: 'second-hand report', exposition: 'third-party write-up', own: 'checked on this site', primary: 'primary source' };
const PART_LABELS_RH = { XI: 'Arrows', XII: 'The walk and the wall', XIII: 'Zeros and primes', XIV: 'The proof and the trust', X: 'The toolkit' };

const CSS = `
.rhh-banner { display: grid; gap: var(--space-1); margin-bottom: var(--space-3); padding: var(--space-2) var(--space-3); border: 1.5px dashed var(--output); border-radius: var(--radius); background: var(--surface); }
.rhh-banner-top { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
.rhh-exp { display: inline-flex; padding: 0.1rem 0.6rem; border-radius: 999px; background: var(--output); color: var(--on-accent); font-size: 0.76rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
.rhh-headline { margin: 0; font-family: var(--font-display); font-size: 1.05rem; font-weight: 700; }
.rhh-banner-more > summary { display: inline-flex; align-items: center; min-height: 2rem; cursor: pointer; color: var(--text-muted); font-size: 0.86rem; }
.rhh-banner-more[open] { display: grid; gap: var(--space-2); }
.rhh-banner p { margin: 0; }
.rhh-asof { color: var(--text-muted); font-size: 0.86rem; }
.rhh-lede { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); counter-reset: lede; }
.rhh-lede li { counter-increment: lede; position: relative; padding: var(--space-2) var(--space-3) var(--space-2) 3rem; border-radius: var(--radius-sm); background: var(--surface-2); font-size: 1.08rem; }
.rhh-lede li::before { content: counter(lede); position: absolute; left: var(--space-3); top: var(--space-2); font-family: var(--font-display); font-size: 1.3rem; font-weight: 700; color: var(--output); }

.rhh-stairs { display: grid; gap: var(--space-3); margin: 0; padding: 0; list-style: none; }
.rhh-step { display: grid; gap: var(--space-2); align-content: start; padding: var(--space-3); border: 1px solid var(--border); border-top: 4px solid var(--tone, var(--border-strong)); border-radius: var(--radius-sm); background: var(--surface); min-width: 0; }
.rhh-step h3 { margin: 0; font-size: 1.08rem; }
.rhh-step p { margin: 0; font-size: 0.95rem; }
.rhh-step-n { margin-right: 0.35rem; font-family: var(--font-mono); color: var(--tone); }
.rhh-places { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); }
.rhh-place { display: grid; gap: 0.2rem; padding: var(--space-2); border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface-2); }
.rhh-place > a { font-weight: 700; }
.rhh-place-top { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; justify-content: space-between; }
/* A long badge ("Steps 1 to 3 within reach; step 4 is not") wraps inside a narrow step instead of widening it. */
.rhh-floor-places, .rhh-places, .rhh-place, .rhh-place-top { min-width: 0; }
.rhh-place .follow-badge { white-space: normal; border-radius: 0.85rem; }
.rhh-place .follow-badge::before { flex: none; }
.rhh-from { display: flex; flex-wrap: wrap; gap: 0.3rem; align-items: center; color: var(--text-muted); font-size: 0.8rem; }
.rhh-from .chip { min-height: 1.6rem; padding: 0 0.5rem; font-size: 0.78rem; }
.rhh-ground { margin-top: var(--space-3); padding: var(--space-2) var(--space-3); border: 1px solid var(--border-strong); border-radius: var(--radius-sm); background: repeating-linear-gradient(135deg, var(--surface-2) 0 10px, var(--surface) 10px 20px); display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
.rhh-ground b { margin-right: var(--space-2); }
.rhh-ground .chip { background: var(--surface); }
.rhh-riser { display: none; }
.rhh-floor-places > summary, .rhh-fold > summary { display: flex; align-items: center; min-height: var(--tap); cursor: pointer; font-weight: 600; font-size: 0.92rem; color: var(--text-muted); }
.rhh-floor-places[open] > summary { margin-bottom: var(--space-1); }
.rhh-jump { display: flex; flex-wrap: nowrap; gap: var(--space-2); align-items: center; margin-top: var(--space-3); overflow-x: auto; scrollbar-width: none; }
.rhh-jump::-webkit-scrollbar { display: none; }
.rhh-jump .kicker { flex: none; }
.rhh-jump a { flex: none; display: inline-flex; align-items: center; min-height: var(--tap); padding: 0 0.8rem; border: 1px solid var(--border-strong); border-radius: 999px; background: var(--surface); color: var(--text); font-size: 0.9rem; font-weight: 600; text-decoration: none; }
.rhh-jump a:hover { background: var(--surface-2); }
@media (min-width: 62rem) { .rhh-floor-places > summary { display: none; } }
@media (min-width: 62rem) {
  /* Each step starts higher than the one before and stands on the ground floor. */
  .rhh-stairs { grid-template-columns: repeat(4, minmax(0, 1fr)); align-items: stretch; gap: 0; }
  .rhh-stairs > li { display: flex; flex-direction: column; min-width: 0; padding-top: calc((3 - var(--rise, 0)) * 3.2rem); }
  .rhh-step { flex: 1 1 auto; margin: 0; border-radius: 0; border-right-width: 0; border-bottom: 0; }
  .rhh-stairs > li:first-child .rhh-step { border-top-left-radius: var(--radius-sm); }
  .rhh-stairs > li:last-child .rhh-step { border-right-width: 1px; border-top-right-radius: var(--radius-sm); }
  .rhh-ground { margin-top: 0; border-top-left-radius: 0; border-top-right-radius: 0; }
}

.rhh-tricks { display: grid; gap: var(--space-3); }
.rhh-chips { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
.rhh-trick { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.2rem; padding: 0 0.7rem; border: 1px solid var(--border-strong); border-radius: 999px; background: var(--surface); color: var(--text); text-decoration: none; font-size: 0.9rem; }
.rhh-trick:hover { background: var(--surface-2); }
.rhh-trick[data-used="0"] { border-style: dashed; color: var(--text-muted); }
.rhh-count { display: inline-grid; place-items: center; min-width: 1.4rem; height: 1.4rem; padding: 0 0.3rem; border-radius: 999px; background: var(--accent); color: var(--on-accent); font-size: 0.76rem; font-weight: 700; }
.rhh-new { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); }
.rhh-new li { padding: var(--space-2) var(--space-3); border: 1px solid var(--border); border-left: 4px solid var(--output); border-radius: var(--radius-sm); background: var(--surface); min-width: 0; }
.rhh-new a { font-weight: 700; }
.rhh-new p { margin: 0.2rem 0 0; font-size: 0.92rem; }

.rhh-ladder { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); }
.rhh-rung { display: grid; grid-template-columns: 2.6rem minmax(0, 1fr); gap: var(--space-3); padding: var(--space-3); border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); }
.rhh-rung-n { display: grid; place-items: center; width: 2.4rem; height: 2.4rem; border-radius: 50%; background: var(--accent); color: var(--on-accent); font-family: var(--font-display); font-size: 1.2rem; font-weight: 700; }
.rhh-rung h3 { margin: 0 0 0.2rem; font-size: 1.05rem; }
.rhh-rung p { margin: 0 0 var(--space-2); }
.rhh-badges { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; margin-bottom: var(--space-2); }
.rhh-status { display: inline-flex; padding: 0 0.55rem; border: 1px solid var(--border-strong); border-radius: 4px; font-size: 0.76rem; font-weight: 700; line-height: 1.7; color: var(--text-muted); }
.rhh-status[data-status="reconstructed"] { border-style: dashed; border-color: var(--warn); color: var(--text); }
.rhh-callout { margin: var(--space-3) 0 0; padding: var(--space-2) var(--space-3); border-left: 4px solid var(--warn); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface-2); }

.rhh-trust { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr)); align-items: start; }
.rhh-col { display: grid; gap: var(--space-2); align-content: start; padding: var(--space-3); border: 1px solid var(--border); border-top: 5px solid var(--tone, var(--border-strong)); border-radius: var(--radius-sm); background: var(--surface); min-width: 0; }
.rhh-col[data-col="machine"] { --tone: var(--ok); }
.rhh-col[data-col="human"] { --tone: var(--cart); }
.rhh-col[data-col="notyet"] { --tone: var(--warn); }
.rhh-col h3 { margin: 0; font-size: 1.1rem; }
.rhh-col > p { margin: 0; color: var(--text-muted); font-size: 0.9rem; }
.rhh-claims { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); }
.rhh-claim { padding: var(--space-2) 0 0; border-top: 1px solid var(--border); min-width: 0; }
.rhh-claim:first-child { border-top: 0; padding-top: 0; }
.rhh-claim-head { display: grid; grid-template-columns: 1.3rem minmax(0, 1fr); gap: 0.4rem; font-weight: 600; }
.rhh-mark { font-weight: 800; color: var(--tone); }
.rhh-claim details { margin: 0.2rem 0 0 1.7rem; }
.rhh-claim summary { cursor: pointer; color: var(--text-muted); font-size: 0.86rem; min-height: 1.9rem; display: inline-flex; align-items: center; }
.rhh-claim details p { margin: 0.2rem 0; font-size: 0.92rem; }
.rhh-meta { color: var(--text-muted); font-size: 0.82rem; }
.rhh-sources { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.3rem; }
.rhh-src { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0 0.3rem; min-width: 0; max-width: 100%; min-height: 1.75rem; overflow-wrap: anywhere; padding: 0.05rem 0.5rem; border: 1px solid var(--border-strong); border-radius: 4px; background: var(--surface); color: var(--text); font-size: 0.78rem; text-decoration: none; }
.rhh-src:hover { background: var(--surface-2); }
.rhh-src[data-read="no"] { border-style: dashed; }
.rhh-src time { color: var(--text-muted); font-family: var(--font-mono); font-size: 0.74rem; }
.rhh-summary { margin: 0 0 var(--space-3); padding-left: 1.3rem; display: grid; gap: var(--space-1); }
.rhh-more { margin-top: var(--space-3); display: grid; gap: var(--space-2); }
.rhh-more > details { border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0 var(--space-3); background: var(--surface); }
.rhh-more > details > summary { cursor: pointer; min-height: var(--tap); display: flex; align-items: center; font-weight: 700; }
.rhh-more ul, .rhh-more ol { margin: 0 0 var(--space-3); padding-left: 1.2rem; display: grid; gap: var(--space-2); }
.rhh-more li { min-width: 0; }
.rhh-time { list-style: none; padding-left: 0 !important; }
.rhh-time li { display: grid; grid-template-columns: 6.2rem minmax(0, 1fr); gap: var(--space-2); }
.rhh-time time { font-family: var(--font-mono); font-size: 0.86rem; color: var(--text-muted); }
.rhh-srclist { list-style: none; padding-left: 0 !important; }
.rhh-srclist li { display: grid; gap: 0.1rem; }
.rhh-srclist a { overflow-wrap: anywhere; }
.rhh-follow td:nth-child(2) { white-space: nowrap; }
`;

// Spine text is typed the handout way (n^(−s)); set the exponents as superscripts.
const prose = (text) => titleEl('p', null, text);

const fmtDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return String(iso || '');
  return `${Number(m[3])} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m[2]) - 1]} ${m[1]}`;
};

function sourceChips(keys) {
  const box = h('div', { class: 'rhh-sources', 'aria-label': 'Sources' });
  for (const k of keys || []) {
    const s = RH_SOURCES[k];
    if (!s) continue;
    const short = String(s.title).split(':')[0];
    const a = h('a', { class: 'rhh-src', href: s.url, target: '_blank', rel: 'noopener noreferrer', 'data-read': s.read || 'yes',
      title: `${s.title}. ${s.kind}. Dated ${fmtDate(s.date)}.${s.read === 'no' ? ' Not opened for this site; known through other reports.' : ' Read for this site.'}` },
      h('span', null, short), h('time', { datetime: s.date }, fmtDate(s.date)));
    box.append(a);
  }
  return box.childNodes.length ? box : null;
}

function claimList(items, mark, idp) {
  const ul = h('ul', { class: 'rhh-claims' });
  (items || []).forEach((c, i) => {
    const li = h('li', { class: 'rhh-claim', id: `${idp}-${c.id || i + 1}` },
      h('div', { class: 'rhh-claim-head' }, h('span', { class: 'rhh-mark', 'aria-hidden': 'true' }, mark), richEl('span', null, c.claim)));
    const d = h('details', { id: `${idp}-${c.id || i + 1}-more` }, h('summary', { id: `${idp}-${c.id || i + 1}-toggle` }, 'detail and sources'));
    if (c.detail) d.append(richEl('p', null, c.detail));
    const meta = [c.when ? fmtDate(c.when) : null, c.who || null, c.basis ? BASIS_WORD[c.basis] || c.basis : null].filter(Boolean).join(' · ');
    if (meta) d.append(h('p', { class: 'rhh-meta' }, meta));
    const src = sourceChips(c.sources);
    if (src) d.append(src);
    li.append(d);
    ul.append(li);
  });
  return ul;
}

// The full status panel: three columns of claims, scope, caveats, timeline, reactions and every source. It lives on
// the place "What Lean checked" (rh-trust); the home shows the four-sentence summary and a link (critic r1, P1-13).
export function statusPanel(ctx, { id = 'home-status' } = {}) {
  const offStyle = homeStyle('rh-status', CSS);
  const summary = h('ul', { class: 'rhh-summary' });
  for (const sentence of RH_STATUS.summary || []) summary.append(richEl('li', null, sentence));
  const col = (key, title, sub, items, mark) => h('div', { class: 'rhh-col', 'data-col': key, id: `home-status-${key}` }, h('h3', null, title), h('p', null, sub), claimList(items, mark, `home-${key}`));
  const trust = h('div', { class: 'rhh-trust' },
    col('machine', 'Machine-verified', 'What proof checkers have confirmed. This is the strong part.', RH_STATUS.machine, '✓'),
    col('human', 'Human-understood', 'What people have checked or can explain.', RH_STATUS.human, '●'),
    col('notyet', 'Not yet', 'What has not happened.', RH_STATUS.notYet, '○'));
  const more = h('div', { class: 'rhh-more' });
  const det = (id, title, body) => more.append(h('details', { id: `home-${id}` }, h('summary', { id: `home-${id}-toggle` }, title), body));
  if (RH_STATUS.scope) {
    const box = h('div', null, h('p', null, h('b', null, 'Covers: ')), h('p', null, h('b', null, 'Does not cover: '), RH_STATUS.scope.doesNotCover || ''));
    rich(box.firstChild, RH_STATUS.scope.covers || '', { append: true });
    if (RH_STATUS.scope.certified) box.append(h('p', null, h('b', null, 'Certified by the joint statement: '), RH_STATUS.scope.certified));
    const src = sourceChips(RH_STATUS.scope.sources);
    if (src) box.append(src);
    box.append(h('p'));
    det('scope', 'What the theorem covers', box);
  }
  const cav = h('ul', null);
  for (const c of RH_STATUS.caveats || []) cav.append(richEl('li', null, c.text));
  det('caveats', `Caveats (${(RH_STATUS.caveats || []).length})`, cav);
  const tl = h('ol', { class: 'rhh-time' });
  for (const e of RH_STATUS.timeline || []) { const row = h('div', null, richEl('span', null, e.text)); const src = sourceChips(e.sources); if (src) row.append(src); tl.append(h('li', null, h('time', { datetime: e.date }, fmtDate(e.date)), row)); }
  det('timeline', 'Timeline', tl);
  const rx = h('ul', null);
  for (const r of RH_STATUS.reactions || []) { const li = h('li', null, h('b', null, `${r.who}: `), r.gist); const src = sourceChips(r.sources); if (src) li.append(src); rx.append(li); }
  det('reactions', 'What mathematicians said (paraphrased, second-hand)', rx);
  const sl = h('ul', { class: 'rhh-srclist' });
  for (const [k, s] of Object.entries(RH_SOURCES)) {
    sl.append(h('li', { id: `home-source-${k}` }, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title),
      h('span', { class: 'rhh-meta' }, `${s.kind} · dated ${fmtDate(s.date)} · ${s.read === 'no' ? `not opened for this site; known through ${(s.via || []).map((v) => (RH_SOURCES[v] ? String(RH_SOURCES[v].title).split(':')[0] : v)).join(', ')}` : `read ${fmtDate(s.readOn)}`}`)));
  }
  det('sources', `All sources, with dates (${Object.keys(RH_SOURCES).length})`, sl);
  const el = h('section', { class: 'panel', id, 'aria-labelledby': `${id}-title` },
    h('h2', { id: `${id}-title` }, 'Status: verified by machines, not yet explained by people'),
    h('p', { class: 'rhh-asof' }, `As of ${fmtDate(RH_STATUS.asOf)}. A dashed source chip means the page could not be opened for this site and is known only through other reports.`),
    summary, trust, more);
  return { el, destroy: offStyle };
}



export function mount(el, ctx) {
  const off = [homeStyle('rh-home', CSS)];
  const focus = ctx.focusInfo || focusById('rh') || {};
  const follow = (v, label) => (v ? h('span', { class: 'follow-badge', 'data-follow': v }, label || FOLLOW_WORD[v] || v) : null);
  const phone = safe(() => window.matchMedia('(max-width: 47.99rem)').matches, false);

  // ---- (a) hero: a two-line banner (the rest behind "more"), the title, and the spiral you can drag
  const banner = h('div', { class: 'rhh-banner', id: 'home-banner', role: 'note' },
    h('div', { class: 'rhh-banner-top' }, h('span', { class: 'rhh-exp' }, 'Experimental'), h('span', { class: 'rhh-headline' }, RH_STATUS.headline)),
    h('details', { class: 'rhh-banner-more', id: 'home-banner-more' }, h('summary', { id: 'home-banner-toggle' }, `Status as of ${fmtDate(RH_STATUS.asOf)} · news to ${fmtDate(RH_STATUS.latestNews).replace(/ \d{4}$/, '')} · more`),
      richEl('p', null, RH_STORY.honesty), h('p', { class: 'rhh-asof' }, `Latest news reflected: ${fmtDate(RH_STATUS.latestNews)}.`),
      h('p', null, jumpLink(ctx, 'home-status', 'Jump to the status card ↓', { id: 'home-banner-status' }))));
  const head = homeHeader(ctx, { title: RH_STORY.title, tagline: RH_STORY.tagline, before: banner });
  head.append(h('div', { class: 'hk-cta' },
    h('a', { class: 'btn btn-primary', id: 'home-start', href: ctx.href('rh-arrows') }, 'Start with the arrows'),
    h('a', { class: 'btn', id: 'home-open-proof', href: ctx.href('rh-proof') }, 'The proof in four steps'),
    h('a', { class: 'btn', id: 'home-open-trust', href: ctx.href('rh-trust') }, 'What Lean checked')));
  const pic = heroPicture(ctx, { id: 'home-walk', title: 'The walk that never quite closes',
    presets: [{ id: 'wall', label: 'At the first zero', say: 'The same arrows-tip-to-tail picture as Test 2. Slide σ past 1 and the walk stops settling. Jump to a zero and the centre of the spiral lands on home.' }],
    load: () => Promise.all([import('../viz/zeta.js'), import('../viz/kit.js')]).then(([m, kit]) => ({ mount: (host, o) => { const offViz = m.mount(host, o); kit.tidyViz(host); return offViz; } })) });
  off.push(pic.destroy);
  // A jump bar: the page is long, and these are its four parts (critic r2-rh, P2-9).
  const jumps = h('nav', { class: 'rhh-jump', id: 'home-jump', 'aria-label': 'On this page' }, h('span', { class: 'kicker' }, 'On this page'),
    jumpLink(ctx, 'home-story', 'Story', { id: 'home-jump-story' }), jumpLink(ctx, 'home-stairs-panel', 'Staircase', { id: 'home-jump-stairs' }),
    jumpLink(ctx, 'home-proof', 'Proof', { id: 'home-jump-proof' }), jumpLink(ctx, 'home-status', 'Status', { id: 'home-jump-status' }), jumpLink(ctx, 'home-tools-panel', 'Tools', { id: 'home-jump-tools' }));
  head.append(jumps);

  // ---- (b) the story in four lines
  const lede = h('ol', { class: 'rhh-lede', id: 'home-lede' });
  for (const line of RH_STORY.lede || []) lede.append(richEl('li', null, line));
  // On wide screens the story sits under the title, beside the picture, so no column stands empty (critic r2-rh, P2-7).
  const story = h('section', { class: 'panel', id: 'home-story', tabindex: '-1', 'aria-labelledby': 'home-story-title' }, h('h2', { id: 'home-story-title' }, 'The story in four lines'), lede);
  el.append(heroGrid({ id: 'home-hero', head, picture: pic.el, plan: story }));

  // ---- (c) the staircase
  const stairs = h('ol', { class: 'rhh-stairs', id: 'home-stairs' });
  RH_SPINE.forEach((line, i) => {
    const places = h('ul', { class: 'rhh-places' });
    for (const pid of line.places || []) {
      const pl = RH_PLACES.find((p) => p.id === pid);
      const st = stationById(pid);
      if (!pl || !st) continue;
      const item = h('li', { class: 'rhh-place' }, h('div', { class: 'rhh-place-top' }, titleEl('a', { href: ctx.href(pid) }, `${pl.n}. ${pl.title}`), follow(pl.follow, pl.followLabel)));
      const from = (pl.from || []).filter((f) => stationById(f.place));
      if (from.length) {
        const row = h('div', { class: 'rhh-from' }, h('span', null, 'grows out of'));
        for (const f of from) { row.append(chipLink({ class: 'chip', href: ctx.href(f.place), title: f.why }, shortName(f.place))); }
        item.append(row);
      }
      places.append(item);
    }
    // "Floor", not "step": the proof below has its own steps 1 to 4 (critic r2-rh, P1-7). Phones fold the places of
    // floors 2 to 4 so the staircase is four cards, not four screens.
    const count = places.childNodes.length;
    const fold = h('details', { class: 'rhh-floor-places', id: `home-floor-${line.n}-places` }, h('summary', { id: `home-floor-${line.n}-toggle` }, `${count} ${count === 1 ? 'place' : 'places'} on this floor`), places);
    fold.open = !phone || i === 0;
    stairs.append(h('li', { style: `--rise:${i}` },
      h('div', { class: 'rhh-step', id: `home-step-${line.n}`, 'data-thread': line.thread }, h('h3', null, h('span', { class: 'rhh-step-n' }, line.label || `${RH_STORY.levelWord || 'Floor'} ${line.n}`), titleEl('span', null, line.title)), prose(line.text), fold),
      h('div', { class: 'rhh-riser', 'aria-hidden': 'true' })));
  });
  const ground = h('div', { class: 'rhh-ground', id: 'home-ground' }, h('b', null, 'The ground floor: this course'),
    h('a', { class: 'chip', href: '#t1/home' }, 'Test 1: one point, two addresses'), h('a', { class: 'chip', href: '#t2/home' }, 'Test 2: every sum is a walk'), h('a', { class: 'chip', href: ctx.href('tricks') }, 'The 16 tricks'));
  el.append(h('section', { class: 'panel', id: 'home-stairs-panel', 'aria-labelledby': 'home-stairs-title' },
    h('h2', { id: 'home-stairs-title' }, 'The staircase: from the course up to the proof'),
    h('p', { class: 'muted' }, 'Four floors, eleven places. Each place says which course place it grows out of and how much of it a MAT 412 student can follow.'), stairs, ground));

  // ---- (d) same tricks, new costume
  const uses = new Map();
  for (const p of RH_PLACES) for (const t of p.reuses || []) uses.set(t, (uses.get(t) || 0) + 1);
  const course = h('ul', { class: 'rhh-chips', id: 'home-course-tricks' });
  for (const t of safe(() => list('trick', 't2'), [])) {
    const n = uses.get(t.id) || 0;
    const a = h('a', { class: 'rhh-trick', href: ctx.href(routeOf('trick', t.id)), 'data-used': String(n), title: n ? `Reused at ${n} place${n === 1 ? '' : 's'} on the Riemann map` : 'Not reused on this map' },
      h('span', { class: 'rhh-count', 'aria-hidden': 'true' }, String(n)), titleEl('span', null, `${t.n} · ${t.name}`), h('span', { class: 'sr-only' }, `, reused at ${n} places`));
    course.append(h('li', null, a));
  }
  const fresh = h('ul', { class: 'rhh-new', id: 'home-new-tricks' });
  for (const t of RH_TRICKS) {
    const li = h('li', null, titleEl('a', { href: ctx.href(routeOf('trick', t.id)) }, `${t.n} · ${t.name}`), richEl('p', null, t.move || t.cue || ''));
    const from = (t.from || []).map((id) => refChip(`trick:${id}`, ctx, { kindLabel: 'from' })).filter(Boolean);
    if (from.length) li.append(h('div', { class: 'why-row' }, from));
    fresh.append(li);
  }
  const used = [...uses.keys()].length;
  el.append(h('section', { class: 'panel', id: 'home-tricks-panel', 'aria-labelledby': 'home-tricks-title' },
    h('h2', { id: 'home-tricks-title' }, 'Same tricks, new costume'),
    h('p', { style: 'margin-top:0' }, `${used} of the 16 course tricks come back on this map, and ${RH_TRICKS.length} new ones grow out of them.`),
    h('div', { class: 'rhh-more' },
      h('details', { id: 'home-course-tricks-box' }, h('summary', { id: 'home-course-tricks-toggle' }, 'The 16 course tricks, with how many Riemann places reuse each'), course),
      h('details', { id: 'home-new-tricks-box' }, h('summary', { id: 'home-new-tricks-toggle' }, `The ${RH_TRICKS.length} new tricks, each with the course trick it grows out of`), fresh)),
    h('p', { style: 'margin: var(--space-3) 0 0' }, h('a', { class: 'btn', href: ctx.href('tricks') }, 'Open the tricks deck'))));

  // ---- (e) the proof in four steps
  const ladder = h('ol', { class: 'rhh-ladder', id: 'home-proof-ladder' });
  for (const sid of RH_PROOF.steps || []) {
    const s = RH_PROOF_TYPES.find((x) => x.id === sid);
    if (!s) continue;
    const body = h('div', null, titleEl('h3', null, String(s.name).replace(/^RH proof step \d+:\s*/, '').replace(/^./, (c) => c.toUpperCase())),
      h('div', { class: 'rhh-badges' }, follow(s.follow), s.status ? h('span', { class: 'rhh-status', 'data-status': s.status }, STATUS_WORD[s.status] || s.status) : null),
      h('p', null, s.plainIdea || ''),
      h('a', { class: 'chip', href: ctx.href(routeOf('proof', s.id)), id: `home-proof-${s.step}` }, 'Open the step'));
    ladder.append(h('li', { class: 'rhh-rung', id: `home-rung-${s.step}` }, h('span', { class: 'rhh-rung-n', 'aria-hidden': 'true' }, String(s.step)), body));
  }
  el.append(h('section', { class: 'panel', id: 'home-proof', 'aria-labelledby': 'home-proof-title' },
    h('h2', { id: 'home-proof-title' }, RH_PROOF.title), richEl('p', null, RH_PROOF.claim),
    h('p', { class: 'rhh-callout', id: 'home-proof-honesty', style: 'margin: 0 0 var(--space-3)' }, RH_PROOF.honesty), ladder));

  // ---- (f) status: the short card. The columns, timeline, reactions and sources are one tap away at "What Lean checked".
  const summary = h('ul', { class: 'rhh-summary' });
  for (const sentence of RH_STATUS.summary || []) summary.append(richEl('li', null, sentence));
  el.append(h('section', { class: 'panel', id: 'home-status', tabindex: '-1', 'aria-labelledby': 'home-status-title' },
    h('h2', { id: 'home-status-title' }, 'Status: verified by machines, not yet explained by people'),
    h('p', { class: 'rhh-asof' }, `As of ${fmtDate(RH_STATUS.asOf)}. Latest news reflected: ${fmtDate(RH_STATUS.latestNews)}.`), summary,
    h('p', { style: 'margin:0' }, h('a', { class: 'btn', id: 'home-status-full', href: ctx.href('rh-trust-status') }, 'The full status: who verified what, when, with sources'))));

  // ---- (g) what you can follow
  const table = h('table', { class: 'data-table rhh-follow', id: 'home-follow-table' },
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Layer'), h('th', { scope: 'col' }, 'Can you follow it?'), h('th', { scope: 'col' }, 'With what'))),
    h('tbody', null, (RH_STATUS.followTable || []).map((r) => h('tr', null, richEl('td', null, r.layer), h('td', null, follow(r.follow)), richEl('td', null, r.note)))));
  const followFold = h('details', { class: 'rhh-fold', id: 'home-follow-box' }, h('summary', { id: 'home-follow-toggle' }, 'Layer by layer: what you can follow, and with what'), h('div', { class: 'table-scroll' }, table));
  followFold.open = !phone;
  el.append(h('section', { class: 'panel', id: 'home-follow', 'aria-labelledby': 'home-follow-title' },
    h('h2', { id: 'home-follow-title' }, 'What a MAT 412 student can follow'), followFold));

  // ---- tools + links
  el.append(h('section', { class: 'panel', id: 'home-tools-panel', 'aria-labelledby': 'home-tools-title' },
    h('h2', { id: 'home-tools-title' }, 'The tools, pointed at ζ'), toolCards(ctx, T2_TOOLS, { id: 'home-tools',
      notes: { tricks: 'The 16 course tricks plus tricks 17 to 24, each with the course trick it grows out of.', proofs: 'The four steps of the 2026 proof as proof-type cards, beside the course formats.', bank: 'The course problems plus the Riemann demos, every number recomputed.', guide: 'The Riemann part of the study guide, built from the same data.', mindmap: 'Eighteen extra nodes on levels 9 to 16, wired down into the course.' } })));
  const links = moreLinks(ctx, [{ route: 'rh-arrows', label: (stationById('rh-arrows') || {}).title || 'Arrows', dir: 'next' }]);
  links.append(h('a', { class: 'station-link', href: '#t2/home', id: 'home-to-t2' }, 'Back to Test 2'), h('a', { class: 'station-link', href: '#all/home', id: 'home-to-all' }, 'Whole class'));
  el.append(links);

  void mapPanel; void storyNodes; void dotsFor; void PART_LABELS_RH; void get; void focus; void rich;
  return () => { for (const f of off.splice(0)) safe(f); };
}
