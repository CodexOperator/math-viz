// js/stations/algebra.js — station "The Algebra Map": every algebraic form of the course as one linked map.
// Owner: the algebra agent. Data: ../data/algebra/index.js (forms, operations, threads) and ../data/morph-links.js
// (the colour families). The moving algebra is ../morph/ (mountMorph). The drawing is ../map/engine.js.
//
// One tree, drawn as circles inside circles: the map -> eight families -> the forms of a family -> the parts of a form
// (identities, derivations, concepts, tricks, procedures, problems) -> the steps of a part. A circle that is small on
// screen is one unit with a face on it; zoom into it and it opens, with its children packed tightly inside. Detail is
// local: only what you zoom into opens. The Detail slider forces one level everywhere (Families, Forms, Parts, Steps).
//
// The lines are the operations between forms. A line ends on the border of whatever is drawn as a unit: far out, all
// the operations between two families are one thick line with a count (tap it for the list); as a family opens the
// line fans out to the forms inside. Picking a thread lights that kind of line everywhere.
//
// Two arrangements of the same tree. The wheel: seven families round one, everything inside packed like the flower of
// life. The Mandelbrot set: the complex forms in the cardioid, the other families on its seven largest bulbs, each
// family's forms on that bulb's own bulbs, parts and steps on the bulbs after that. Either can be shown flat or in 3D.
// A part or a step opens as a flash card with its moving algebra and picture; the arrows hop card to card and a
// breadcrumb says where you are. Forms and families can be dragged; the outline of a family follows its forms.
//
// Shared pieces live in ../map/: engine.js (the drawing), pack.js (the packing), bundle.js and route.js (lines),
// mandelbrot.js (the set's geometry), project.js (flat and 3D), edges.js (line trimming, label placing), parts.js (the
// tree form -> parts -> steps), graph.js (the map read as a graph). tools/check-map.mjs checks them.
//
// Routes: #<focus>/algebra · algebra-<node> · algebra-<node>.<morph> · algebra-<family> · algebra-thread.<thread> ·
//         algebra-morph.<morph>[.<step>] · algebra-<node>.card.<part>[.<step>] · algebra-graph
import { h, sv, addStyle, rich, safe } from '../core/rich.js';
import { tex, texToHtml } from '../core/katex.js';
import { cue } from '../core/sound.js';
import { ALGEBRA_FAMILIES } from '../data/morph-links.js';
import { MOMENTS } from '../data/moments.js';
import { NODES, EDGES, THREADS } from '../data/algebra/index.js';
import { MORPHS, getMorph, mountMorph } from '../morph/index.js';
import { get } from '../data/index.js';
import { TAU, cardioid, subBulb, fractions, walkBulbs, arrange } from '../map/mandelbrot.js';
import { ringD, circleD, flightAt } from '../map/project.js';
import { ringPack } from '../map/pack.js';
import { createMap } from '../map/engine.js';
import { looseButton } from '../map/controls.js';
import { partsOf, stepsOf, morphsOfNode, plainText } from '../map/parts.js';
import { graphLens } from '../map/lens.js';
import { throughLinks, arrive } from '../map/through.js';
import { algebraContent } from '../map/content.js';
import { renderContent } from '../map/content-view.js';

const PHONE = '(max-width: 47.99rem)';
const LEVELS = ['Families', 'Forms', 'Parts', 'Steps'];
const WHEEL_MAXK = 60;
const MANDEL_MAXK = 4e5;
const U = 1000;                           // one unit of the plane of the set, in map units
const MX = 1.5 * U;
const MY = U;
const LIFT = 2;                           // in 3D on the set a thing floats this many of its own radii above what it hangs on
const FACE_R = [1, 165, 61, 25, 25];      // the radius each face is designed for, by depth
const POS_KEY = 'mv:algebra-places';
const VIEW_KEY = 'mv:algebra-view';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const RING = ['additive', 'multiplicative', 'power', 'explog', 'periodic', 'series', 'calculus'];
// What a form shows on its face when its full formula is too long for one.
const SHORT = {
  triangle: '|a + b|', 'partial-fractions': '\\tfrac{1}{(z-a)(z-b)}', 'mod-product': '|zw|', quadratic: 'az^2 + bz + c', 'de-moivre': '(re^{i\\theta})^n',
  'a-to-x': 'a^x', monotone: 'a < b', euler: 'e^{i\\theta}', tan: '\\tan\\theta', 'exp-period': 'e^{z + 2\\pi i}', 'cauchy-riemann': 'u_x = v_y',
  'chain-sub': 'g(u(t))', ml: '\\le ML', goursat: '\\oint = 0', cif: '2\\pi i\\,f(z_0)', geometric: '\\sum z^n', 'ratio-test': '\\left|\\tfrac{\\zeta_{n+1}}{\\zeta_n}\\right|',
  'power-series': '\\sum c_n z^n', radius: '\\rho', 'term-by-term': '\\tfrac{d}{dz}\\sum', taylor: '\\tfrac{f^{(k)}(\\alpha)}{k!}', 'exp-series': '\\sum \\tfrac{z^n}{n!}',
  'geometric-disguise': '\\tfrac{1}{1 - u}', conjugate: '\\bar z', modulus: '|z|', 'log-z': '\\operatorname{Log} z', 'z-to-c': 'z^c', polar: 're^{i\\theta}',
  'z-xy': 'x + iy', sigma: '\\sum a_n', integral: '\\int_a^b', contour: '\\int_C f\\,dz', limit: '\\lim', derivative: '\\tfrac{d}{dz}', 'sin-cos': '\\sin,\\ \\cos',
  'cosh-sinh': '\\cosh,\\ \\sinh', 'one-over-x': '\\tfrac{1}{x}', 'x-over-y': '\\tfrac{x}{y}', 'distance-diff': '|z_1 - z_2|',
};

const CSS = `
.am-root{display:grid;gap:.75rem;min-width:0}
.am-root .station-lede{max-width:48rem}
.am-head{display:flex;flex-wrap:wrap;align-items:flex-end;gap:.5rem 1.5rem;margin:0}
.am-head-text{flex:1 1 22rem;min-width:0}
.am-head h1{margin-bottom:.15rem}
.am-head .station-lede{margin:0;font-size:1rem}
.am-search{position:relative;flex:0 1 20rem;min-width:min(100%,14rem)}
.am-search input{width:100%;min-height:var(--tap);padding:.35rem .8rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:inherit}
.am-results{position:absolute;z-index:30;left:0;right:0;top:calc(100% + 4px);margin:0;padding:.25rem;list-style:none;max-height:19rem;overflow:auto;
  background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius);box-shadow:var(--shadow)}
.am-results[hidden]{display:none}
.am-results li{display:flex;align-items:center;gap:.5rem;padding:.45rem .6rem;border-radius:var(--radius-sm);cursor:pointer;min-height:2.5rem}
.am-results li[aria-selected="true"],.am-results li:hover{background:var(--surface-2)}
.am-results .am-kind{margin-left:auto;font-size:.72rem;letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);white-space:nowrap}
.am-dot{flex:none;width:.7rem;height:.7rem;border-radius:50%;background:var(--tone,var(--seam))}
.am-legend{display:grid;gap:.4rem}
.am-legend-row{display:flex;align-items:center;gap:.4rem;overflow-x:auto;padding:.1rem 0 .3rem;scrollbar-width:thin}
.am-legend-row .kicker{flex:none;min-width:4.6rem;margin:0}
.am-chip{flex:none;display:inline-flex;align-items:center;gap:.4rem;min-height:2.4rem;padding:0 .75rem;border:1px solid var(--border);border-radius:999px;
  background:var(--surface);color:var(--text);font:500 .86rem/1 var(--font);cursor:pointer;white-space:nowrap}
.am-chip:hover{border-color:var(--tone,var(--border-strong));background:var(--surface-2)}
.am-chip[aria-pressed="true"]{border-color:var(--tone,var(--accent));background:color-mix(in srgb,var(--tone,var(--accent)) 16%,var(--surface));box-shadow:inset 0 0 0 1px var(--tone,var(--accent))}
.am-chip svg{flex:none;width:2rem;height:.8rem;overflow:visible}
.am-chip svg path{fill:none;stroke:var(--tone);stroke-width:2.6;stroke-linecap:round}
.am-wrap{position:relative;height:clamp(27rem,78vh,52rem);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;
  background:radial-gradient(120% 90% at 50% 40%,var(--surface) 0%,var(--bg) 100%)}
.am-frame{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.am-frame.is-dragging,.am-frame.is-moving{cursor:grabbing}
.am-frame.is-moving .mp-face{cursor:grabbing}
.am-frame .mp-c.d1{stroke-width:2.5}
.am-frame .mp-c.d1.is-open{stroke-width:2;stroke-opacity:.55}
.am-frame .mp-c.d1.is-sel{stroke-width:4}
.am-frame .mp-c.d3,.am-frame .mp-c.d4{stroke-width:1.5}
.am-frame .mp-c.d3.is-near,.am-frame .mp-c.d4.is-near{stroke-width:3.5}
.am-hero{width:300px;display:grid;justify-items:center;gap:8px;text-align:center}
.am-hero-tex{font-size:92px;line-height:1;color:var(--tone)}
.am-hero-tex .katex{font-size:1em}
.am-hero-name{font:700 36px/1.05 var(--font-display);color:var(--text);text-wrap:balance;max-width:280px}
.am-hero-n{font:500 24px/1 var(--font);color:var(--text-muted)}
.am-hero.is-brief .am-hero-name,.am-hero.is-brief .am-hero-n{display:none}
.am-hero.is-brief .am-hero-tex{font-size:150px}
.am-node{width:118px;height:118px;gap:3px;padding:6px}
.am-node-tex{display:block;font-size:24px;line-height:1.15;white-space:nowrap;transform-origin:50% 50%}
.am-node-tex .katex{font-size:1em}
.am-node-name{display:block;font:600 11.5px/1.15 var(--font);color:var(--text-muted);text-align:center;max-width:96px;overflow:hidden;text-wrap:balance;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.am-node.has-morph::after{content:"";position:absolute;left:calc(50% - 4px);top:9px;width:0;height:0;border-left:9px solid var(--tone);border-top:6px solid transparent;border-bottom:6px solid transparent;opacity:.8}
.am-node-brief{display:none;font:700 40px/1 var(--font-display);color:var(--text)}
.am-node.is-brief .am-node-tex,.am-node.is-brief .am-node-name,.am-node.is-brief.has-morph::after{display:none}
.am-node.is-brief .am-node-brief{display:block}
.am-sat{width:48px;height:48px;padding:2px}
.am-sat b{font:700 15px/1 var(--font)}
.am-sat span{display:block;max-width:40px;font:600 6.5px/1.1 var(--font);color:var(--text-muted);text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.am-sat.is-brief span{display:none}
.am-sat.is-brief b{font-size:24px}
.am-step b{font-size:19px}
.am-step span{font-size:5.5px}
.am-lod{position:absolute;left:.6rem;top:2.9rem;z-index:6;display:grid;justify-items:center;gap:.3rem;padding:.4rem .25rem;border:1px solid var(--border-strong);border-radius:999px;
  background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:var(--shadow)}
.am-lod-name{writing-mode:vertical-rl;transform:rotate(180deg);font:600 .72rem/1 var(--font);letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);min-height:4.2rem;text-align:center}
.am-lod-range{writing-mode:vertical-lr;direction:rtl;width:1.9rem;height:7.5rem;margin:0;accent-color:var(--accent);cursor:pointer;touch-action:none}
.am-lod-auto{min-width:2.5rem;min-height:2.5rem;padding:0 .3rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 .7rem/1 var(--font);cursor:pointer}
.am-lod-auto[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
.am-details{display:grid;gap:.6rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));align-items:start;min-width:0}
.am-details>.am-crumbs,.am-details>.am-none{grid-column:1/-1}
.am-none{margin:0;color:var(--text-muted);font-size:.9rem}
.am-card{display:flex;flex-direction:column;min-width:0;
  border:1px solid var(--border-strong);border-top:5px solid var(--tone);border-radius:var(--radius);background:var(--surface);outline:none}
.am-card[hidden]{display:none}
.am-card-body{padding:0 .75rem .6rem;display:grid;gap:.6rem;align-content:start;min-width:0}
.am-card-body>*{min-width:0}
.am-card .am-big{overflow-x:auto;overflow-y:hidden}
.am-card-foot{display:flex;align-items:center;gap:.5rem;padding:.45rem .6rem;border-top:1px solid var(--border)}
.am-card-foot span{flex:1;text-align:center;font-size:.82rem;color:var(--text-muted)}
.am-hop{min-width:var(--tap);min-height:var(--tap);border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 1.1rem/1 var(--font);cursor:pointer}
.am-hop:hover{background:var(--surface-2)}
.am-zoom{position:absolute;left:.6rem;bottom:.6rem;z-index:6;display:flex;gap:.3rem}
.am-zoom button{min-width:2.5rem;min-height:2.5rem;padding:0 .6rem;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:600 1rem/1 var(--font);cursor:pointer}
.am-zoom button:hover{background:var(--surface-2)}
.am-hint{position:absolute;left:50%;bottom:.6rem;transform:translateX(-50%);z-index:5;margin:0;padding:.3rem .65rem;border-radius:999px;background:color-mix(in srgb,var(--surface) 86%,transparent);
  color:var(--text-muted);font-size:.8rem;pointer-events:none;transition:opacity .4s;max-width:calc(100% - 1rem);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.am-view{display:flex;align-items:center;gap:.4rem;overflow-x:auto;padding:.1rem 0 .3rem;scrollbar-width:thin}
.am-view .kicker{flex:none;min-width:4.6rem;margin:0}
.am-view button{flex:none}
.am-view button{min-height:2.5rem;padding:0 .7rem;border:1px solid var(--border-strong);border-radius:999px;background:color-mix(in srgb,var(--surface) 92%,transparent);color:var(--text);font:600 .82rem/1 var(--font);cursor:pointer}
.am-view button:hover{background:var(--surface-2)}
.am-view button[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
.am-crumbs{max-width:100%;justify-self:start;display:flex;align-items:center;gap:.1rem;padding:.1rem .45rem;border:1px solid var(--border);border-radius:999px;
  background:color-mix(in srgb,var(--surface) 93%,transparent);overflow-x:auto;scrollbar-width:none;white-space:nowrap}
.am-crumbs[hidden]{display:none}
.am-crumb{display:inline-flex;align-items:center;min-height:2.1rem;padding:0 .35rem;border:0;border-radius:999px;background:none;color:var(--text);font:600 .82rem/1 var(--font)}
button.am-crumb{cursor:pointer}
button.am-crumb:hover{background:var(--surface-2)}
.am-crumb.is-here{color:var(--text-muted)}
.am-crumb-sep{color:var(--text-muted)}
.am-root[data-proj="3d"] .am-frame{cursor:move}
.am-panel{display:flex;flex-direction:column;min-width:0;
  border:1px solid var(--border-strong);border-top:5px solid var(--tone,var(--border-strong));border-radius:var(--radius);background:var(--surface)}
.am-panel[hidden]{display:none}
.am-panel-head{display:flex;align-items:flex-start;gap:.5rem;padding:.65rem .75rem .35rem}
.am-panel-head .kicker{margin:0 0 .15rem;color:var(--tone,var(--text-muted))}
.am-panel-title{margin:0;font:700 1.15rem/1.2 var(--font-display)}
.am-close{flex:none;margin-left:auto;width:2.5rem;height:2.5rem;border:0;border-radius:50%;background:none;color:var(--text);font-size:1.4rem;line-height:1;cursor:pointer}
.am-close:hover{background:var(--surface-2)}
.am-panel-body{padding:0 .75rem .8rem;display:grid;gap:.7rem;align-content:start;min-width:0}
.am-big{padding:.5rem .4rem;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--tone) 10%,transparent);text-align:center;font-size:1.2rem;min-width:0}
.am-big .katex-display{margin:0}
.am-panel p{margin:0}
.am-sec{display:grid;gap:.35rem}
.am-sec>h4{margin:0;font:700 .74rem/1 var(--font);letter-spacing:.07em;text-transform:uppercase;color:var(--text-muted)}
.am-ident{padding:.4rem .5rem;border-left:3px solid var(--tone);background:var(--surface-2);border-radius:0 var(--radius-sm) var(--radius-sm) 0;overflow-x:auto;overflow-y:hidden}
.am-ident .katex-display{margin:.1rem 0;text-align:left}
.am-ident .katex-display>.katex{text-align:left}
.am-ident-note{display:block;color:var(--text-muted);font-size:.85rem;margin-top:.15rem}
.am-move{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.5rem;width:100%;min-height:2.75rem;padding:.35rem .55rem;text-align:left;
  border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:inherit;cursor:pointer}
.am-move:hover{border-color:var(--tone,var(--border-strong));background:var(--surface-2)}
.am-move svg{width:1.7rem;height:.8rem;overflow:visible}
.am-move svg path{fill:none;stroke:var(--tone);stroke-width:2.6;stroke-linecap:round}
.am-move small{display:block;color:var(--text-muted);font-size:.8rem}
.am-play{display:inline-grid;place-items:center;width:1.7rem;height:1.7rem;border-radius:50%;background:var(--tone,var(--accent));color:var(--surface);font-size:.7rem}
.am-go{color:var(--text-muted);font-size:1.1rem}
.am-links{display:flex;flex-wrap:wrap;gap:.35rem}
.am-link{display:inline-flex;align-items:center;min-height:2.25rem;padding:0 .65rem;border:1px solid var(--border);border-radius:999px;color:var(--text);text-decoration:none;font-size:.85rem;background:var(--surface)}
.am-link:hover{background:var(--surface-2);border-color:var(--border-strong)}
button.am-link{font:inherit;font-size:.85rem;cursor:pointer}
.am-stage>*{min-width:0}
.am-stage{display:grid;gap:.5rem;min-width:0;scroll-margin-top:calc(var(--header-h) + .75rem)}
.am-stage-head{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem .75rem}
.am-stage-head h2{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.am-stage-head .kicker{margin:0}
.am-where{margin-left:auto}
.am-gallery{border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:.2rem .8rem}
.am-gallery>summary{cursor:pointer;min-height:var(--tap);display:flex;align-items:center;font-weight:600}
.am-gallery-grid{display:grid;gap:.7rem;padding:.3rem 0 .8rem}
.am-gallery-fam{display:grid;gap:.35rem}
.am-gallery-fam h4{margin:0;display:flex;align-items:center;gap:.4rem;font:700 .8rem/1 var(--font);letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted)}
@media ${PHONE}{
  .am-wrap{height:min(82vh,40rem)}
  .am-head .station-lede{display:none}
  .am-search{flex:1 1 100%}
  .am-zoom button{min-width:var(--tap);min-height:var(--tap)}
  .am-chip,.am-link{min-height:var(--tap)}
  .am-close{width:var(--tap);height:var(--tap)}
  .am-zoom{top:.5rem;right:.5rem;left:auto;bottom:auto}
  .am-lod{top:.5rem;left:.4rem}
  .am-lod-range{height:6rem}
  .am-lod-auto{min-width:var(--tap);min-height:var(--tap)}
  .am-hint{bottom:.5rem;left:.5rem;transform:none;max-width:calc(100% - 1rem)}
  .am-view .kicker{min-width:0}
  .am-view button{min-height:var(--tap);min-width:var(--tap)}
  .am-crumb{min-height:var(--tap)}
  .am-legend-row .kicker{min-width:0}
}
`;

const famById = new Map(ALGEBRA_FAMILIES.map((f) => [f.id, f]));
const nodeById = new Map(NODES.map((n) => [n.id, n]));
const threadById = new Map(THREADS.map((t) => [t.id, t]));
const toneOf = (familyId) => `var(${(famById.get(familyId) || {}).tone || '--seam'})`;
const FID = (familyId) => `f:${familyId}`;       // a family's id in the tree (a form may share its plain id)
const briefOf = (name) => { const w = String(name).replace(/^(the|a|an)\s+/i, '').split(/[\s:,]+/)[0] || '?'; return w.charAt(0).toUpperCase() + w.slice(1, 3); };
// Formulas that live inside the zoomed layer: plain KaTeX, none of the page's fit-to-width machinery.
const kx = (el, src, display = false) => { el.innerHTML = texToHtml(src, { display, mathml: false }); return el; };
const mini = (el, str) => {
  el.replaceChildren();
  String(str).split('$').forEach((part, i) => { if (!part) return; if (i % 2) el.append(kx(document.createElement('span'), part)); else el.append(part); });
  return el;
};
const sample = (dash) => { const s = sv('svg', { viewBox: '0 0 32 12', 'aria-hidden': 'true', focusable: 'false' }, sv('path', { d: 'M2 6H30', 'stroke-dasharray': dash || null })); return s; };

export function mount(el, ctx) {
  const off = [addStyle('algebra', CSS)];
  const focus = ctx.focus || 'all';
  const href = ctx.href || ((r) => `#${r}`);
  const reduced = () => {
    try { if (ctx.theme && ctx.theme.prefersReducedMotion && ctx.theme.prefersReducedMotion()) return true; } catch { /* fall through */ }
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  };
  const isPhone = () => { try { return matchMedia(PHONE).matches; } catch { return false; } };
  const focusStations = new Set((ctx.stations || []).map((s) => s.id));
  const state = { sel: null, thread: null, morph: null, player: null, playSeq: 0, dead: false, force: null, card: null, cardSeq: 0, layout: 'wheel', d3: false, want3d: false, tour: null, shown: -1, lens: null };

  // ---------------------------------------------------------------- skeleton
  const lede = h('p', { class: 'station-lede' }, 'Every form the course uses, as one map. Colours are families, lines are operations. Tap a line and watch the algebra move.');
  const search = h('input', { type: 'search', id: 'algebra-search', placeholder: 'Find a form or a derivation', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'algebra-results', 'aria-autocomplete': 'list', 'aria-label': 'Find a form or a derivation' });
  const results = h('ul', { class: 'am-results', id: 'algebra-results', role: 'listbox', hidden: true });
  const header = h('header', { class: 'station-header am-head' }, h('div', { class: 'am-head-text' }, h('h1', null, 'The Algebra Map'), lede), h('div', { class: 'am-search' }, search, results));

  const famChips = new Map();
  const famRow = h('div', { class: 'am-legend-row', role: 'group', 'aria-label': 'Families: the colours' }, h('span', { class: 'kicker' }, 'Families'));
  for (const f of ALGEBRA_FAMILIES) {
    const b = h('button', { type: 'button', class: 'am-chip', id: `algebra-family-${f.id}`, 'aria-pressed': 'false', style: `--tone:${toneOf(f.id)}`, title: f.blurb.replace(/\$|\\[a-z]+|[{}]/g, '') }, h('span', { class: 'am-dot' }), f.name);
    b.addEventListener('click', () => (state.sel && state.sel.kind === 'family' && state.sel.id === f.id ? clearSel(true) : selectFamily(f.id)));
    famChips.set(f.id, b);
    famRow.append(b);
  }
  const threadChips = new Map();
  const threadRow = h('div', { class: 'am-legend-row', role: 'group', 'aria-label': 'Threads: the line styles' }, h('span', { class: 'kicker' }, 'Threads'));
  for (const t of THREADS) {
    const b = h('button', { type: 'button', class: 'am-chip', id: `algebra-thread-${t.id}`, 'aria-pressed': 'false', style: `--tone:var(${t.tone})` }, sample(t.dash), t.name);
    b.addEventListener('click', () => selectThread(state.thread === t.id ? null : t.id));
    threadChips.set(t.id, b);
    threadRow.append(b);
  }
  const legend = h('section', { class: 'am-legend', 'aria-label': 'How to read the map' }, famRow, threadRow);
  const legendAdd = (row) => legend.append(row);

  const frame = h('div', { class: 'am-frame', id: 'algebra-frame', tabindex: '0', role: 'application', 'aria-label': 'The algebra map. Drag to pan, pinch or scroll to zoom. Tab moves through what is on screen, Enter opens it, plus and minus zoom, 0 shows the whole map. The Mandelbrot button rearranges it on the Mandelbrot set.' });
  const zIn = h('button', { type: 'button', 'aria-label': 'Zoom in', title: 'Zoom in (+)' }, '+');
  const zOut = h('button', { type: 'button', 'aria-label': 'Zoom out', title: 'Zoom out (−)' }, '−');
  const zFit = h('button', { type: 'button', 'aria-label': 'Show the whole map', title: 'Show the whole map (0)' }, 'All');
  const zTidy = h('button', { type: 'button', hidden: true, 'aria-label': 'Put everything back where it was', title: 'Put everything back' }, 'Tidy');
  const lodName = h('span', { class: 'am-lod-name', 'aria-hidden': 'true' }, LEVELS[0]);
  const lodRange = h('input', { type: 'range', class: 'am-lod-range', id: 'algebra-lod', min: '0', max: String(LEVELS.length - 1), step: '1', value: '0', 'aria-label': 'Detail', 'aria-valuetext': LEVELS[0], 'aria-orientation': 'vertical' });
  const lodAuto = h('button', { type: 'button', class: 'am-lod-auto', id: 'algebra-lod-auto', 'aria-pressed': 'true', title: 'Let the zoom choose the detail' }, 'Auto');
  const lodBox = h('div', { class: 'am-lod', role: 'group', 'aria-label': 'Detail' }, lodName, lodRange, lodAuto);
  const card = h('section', { class: 'am-card', id: 'algebra-card', hidden: true, tabindex: '-1', role: 'group', 'aria-label': 'Flash card' });
  const hint = h('p', { class: 'am-hint' }, 'Tap a family to open it');
  const layBtn = h('button', { type: 'button', id: 'algebra-layout', 'aria-pressed': 'false', title: 'Arrange the map on the Mandelbrot set' }, 'Mandelbrot');
  const d3Btn = h('button', { type: 'button', id: 'algebra-3d', 'aria-pressed': 'false', title: 'Lift the map into 3D: a turntable. Drag sideways to spin it about its own axis, up or down to tilt it; double-click to level it. Hold Shift to slide it.' }, '3D');
  const levelBtn = h('button', { type: 'button', id: 'algebra-level', hidden: true, title: 'Bring the tilt back (or double-click the background)' }, 'Level');
  const tourBtn = h('button', { type: 'button', id: 'algebra-tour', 'aria-pressed': 'false', title: 'Fly through the map: family by family, or along the thread that is lit' }, 'Tour');
  const graphBtn = h('button', { type: 'button', id: 'algebra-graph', 'aria-pressed': 'false', title: 'Read the picture as a graph: degrees, bridges, crossings, and one walk over every line' }, 'Graph');
  const viewBox = h('div', { class: 'am-view', role: 'group', 'aria-label': 'Picture' }, h('span', { class: 'kicker' }, 'Picture'), layBtn, d3Btn, levelBtn, tourBtn, graphBtn);
  const crumbsEl = h('nav', { class: 'am-crumbs', id: 'algebra-crumbs', 'aria-label': 'Where you are', hidden: true });
  const panel = h('section', { class: 'am-panel', id: 'algebra-panel', hidden: true, 'aria-label': 'About the selection' });
  // Nothing sits over the map but its small controls. What is picked opens inside its own circle on the map; the same
  // details are repeated here, below the map, as a plain block.
  const wrap = h('div', { class: 'am-wrap' }, frame, hint, lodBox, h('div', { class: 'am-zoom', role: 'group', 'aria-label': 'Zoom' }, zIn, zOut, zFit, zTidy));
  const none = h('p', { class: 'am-none' }, 'Tap a circle or a line. It opens on the map, and its details are repeated here.');
  const details = h('section', { class: 'am-details', id: 'algebra-details', 'aria-label': 'Details of what is picked' }, crumbsEl, none, card, panel);

  const stageTitle = h('h2', { id: 'algebra-stage-title' }, 'Watch the algebra');
  const whereBtn = h('button', { type: 'button', class: 'am-chip am-where', hidden: true }, 'Show on the map');
  const stageHost = h('div', { class: 'am-stage-host' });
  const stage = h('section', { class: 'am-stage', id: 'algebra-stage', 'aria-labelledby': 'algebra-stage-title' }, h('div', { class: 'am-stage-head' }, h('span', { class: 'kicker' }, 'Now playing'), stageTitle, whereBtn), stageHost);
  const gallery = h('details', { class: 'am-gallery', id: 'algebra-gallery' }, h('summary', null, `All ${MORPHS.length} derivations`));
  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const root = h('div', { class: 'am-root', 'data-level': '0', 'data-layout': 'wheel', 'data-proj': 'flat' }, header, legend, wrap, details, stage, gallery, status);
  legendAdd(viewBox);
  el.append(root);

  // ---------------------------------------------------------------- the tree: map -> families -> forms -> parts -> steps
  const edgeEls = EDGES.map((e, i) => ({ e, i }));
  const mandel = () => state.layout === 'mandel';
  const famOrder = ['complex', ...RING].map((id) => famById.get(id)).filter(Boolean);      // the hub first
  const formsIn = (familyId) => NODES.filter((n) => n.family === familyId);
  const partsCache = new Map();
  const itemsOf = (n) => { if (!partsCache.has(n.id)) partsCache.set(n.id, partsOf(n, focus)); return partsCache.get(n.id); };
  const kidsOf = (part) => (part.kids === undefined ? (part.kids = stepsOf(part, focus)) : part.kids) || [];
  const idOf = (d) => (d.t === 'root' ? 'root' : d.t === 'fam' ? FID(d.f.id) : d.t === 'form' ? d.n.id : d.t === 'part' ? `${d.n.id}|${d.j}` : `${d.n.id}|${d.j}|${d.i}`);
  const kidsData = (d) => {
    if (d.t === 'root') return famOrder.map((f) => ({ t: 'fam', f }));
    if (d.t === 'fam') return formsIn(d.f.id).map((n) => ({ t: 'form', n }));
    if (d.t === 'form') return itemsOf(d.n).map((it, j) => ({ t: 'part', n: d.n, j, it }));
    if (d.t === 'part') return kidsOf(d.it).map((it, i) => ({ t: 'step', n: d.n, j: d.j, i, it, part: d.it }));
    return [];
  };
  const hueOf = new Map();
  const partHue = (n, j) => (hueOf.get(n.id) + Math.round((j - (itemsOf(n).length - 1) / 2) * 16) + 360) % 360;
  const toneCss = (d) => {
    if (d.t === 'fam') return `--tone:${toneOf(d.f.id)}`;
    if (d.t === 'form') return `--tone:color-mix(in oklch,${toneOf(d.n.family)} 62%,oklch(.7 .15 ${hueOf.get(d.n.id) || 0}deg))`;
    return `--tone:color-mix(in oklch,${toneOf(d.n.family)} 40%,oklch(.7 .15 ${partHue(d.n, d.j)}deg))`;
  };

  // ---------------------------------------------------------------- faces: what a closed circle shows
  function activate(N) {
    const d = N.data;
    hint.style.opacity = '0';
    if (d.t === 'fam') { closeCard(false); return selectFamily(d.f.id); }
    if (d.t === 'form') { closeCard(false); return selectNode(d.n.id, { fly: true }); }
    if (d.t === 'part') return openCard(d.n.id, d.j, -1);
    if (d.t === 'step') return openCard(d.n.id, d.j, d.i);
    return null;
  }
  const keyClick = (b, N) => { b.addEventListener('click', (ev) => { if (ev.detail === 0) activate(N); }); return b; };      // the keyboard; pointers go through the map
  const formFaces = new Map();
  for (const n of NODES) {
    const t = h('span', { class: 'am-node-tex' });
    kx(t, SHORT[n.id] || n.tex);
    const b = h('button', { type: 'button', class: `am-node${morphsOfNode(n).length ? ' has-morph' : ''}`, id: `algebra-node-${n.id}`, 'data-node': n.id, 'aria-label': `${n.name}, ${famById.get(n.family).name}` }, t, h('span', { class: 'am-node-name' }, n.name), h('span', { class: 'am-node-brief', 'aria-hidden': 'true' }, briefOf(n.name)));
    formFaces.set(n.id, { b, t, w: 0 });
  }
  function faceOf(N) {
    const d = N.data;
    if (d.t === 'fam') {
      const heroTex = h('span', { class: 'am-hero-tex' });
      kx(heroTex, d.f.hero);
      const n = formsIn(d.f.id).length;
      return keyClick(h('button', { type: 'button', class: 'am-hero', 'data-family': d.f.id, 'aria-label': `${d.f.name}: ${n} forms` }, heroTex, h('span', { class: 'am-hero-name' }, d.f.name), h('span', { class: 'am-hero-n' }, `${n} forms`)), N);
    }
    if (d.t === 'form') { const F = formFaces.get(d.n.id); if (!F.wired) { F.wired = true; keyClick(F.b, N); } return F.b; }
    const it = d.it;
    const step = d.t === 'step';
    const plainStep = step && /^Step \d+$/.test(it.title);
    const label = step ? `${it.label} ${d.i + 1}: ${it.title}, in ${d.part.title}` : `${it.label}: ${it.title}, in ${d.n.name}${it.steps ? `. Opens into ${it.steps}.` : ''}`;
    return keyClick(h('button', { type: 'button', class: `am-sat${step ? ' am-step' : ''}${!step && it.steps ? ' has-steps' : ''}`, 'data-sat': N.id, 'aria-label': label, title: it.title }, h('b', { 'aria-hidden': 'true' }, it.glyph), plainStep ? null : h('span', { 'aria-hidden': 'true' }, it.title)), N);
  }
  // A form's formula is shrunk once to fit its circle: measured here, outside the drawing loop.
  const measure = h('div', { style: 'position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none', 'aria-hidden': 'true' });
  wrap.append(measure);
  function measureTex() {
    for (const F of formFaces.values()) {
      const home = F.b.parentNode;
      if (!home) measure.append(F.b);
      const wv = F.t.scrollWidth || F.t.offsetWidth;
      if (!home) F.b.remove();
      if (wv) { F.w = wv; F.t.style.transform = wv > 98 ? `scale(${Math.max(0.45, 98 / wv).toFixed(3)})` : ''; }
    }
  }

  // ---------------------------------------------------------------- the Mandelbrot arrangement
  let mlay = null;
  const stepFr = new Map();
  const stepFractions = (m) => { if (!stepFr.has(m)) stepFr.set(m, fractions(m).slice().sort((a, b) => a.p / a.q - b.p / b.q)); return stepFr.get(m); };
  const toMap = (b) => ({ x: MX + U * b.x, y: MY - U * b.y, r: U * b.r, b });
  function buildMandel() {
    const groups = ALGEBRA_FAMILIES.filter((f) => f.id !== 'complex').map((f) => ({ id: f.id, items: formsIn(f.id).map((n) => n.id) }));
    const L = arrange(groups, { id: 'complex', items: formsIn('complex').map((n) => n.id) });
    mlay = { fam: L.family, node: L.item };
  }
  const mandelLayout = {
    reach: 1.8,
    kidR: (N) => (N.data.t === 'fam' && mlay.fam.get(N.data.f.id).inside ? 0.176 : 0.25),
    circle(N) {
      if (N.mc) return N.mc;
      const d = N.data;
      let c;
      if (d.t === 'fam') { c = toMap(mlay.fam.get(d.f.id)); c.z = 0; }
      else if (d.t === 'form') { c = toMap(mlay.node.get(d.n.id)); c.z = -LIFT * c.r; }
      else {
        const pc = mandelLayout.circle(N.parent);
        const n = N.parent.kids.length;
        const f = d.t === 'part' ? fractions(n)[d.j] : stepFractions(n)[d.i];
        c = toMap(subBulb(pc.b, f.p, f.q));
        c.z = pc.z - LIFT * c.r;
      }
      N.mc = c;
      return c;
    },
    outline(N, P, w, fh) {
      const d = N.data;
      if (d.t === 'fam' && mlay.fam.get(d.f.id).inside) { const m = mlay.fam.get(d.f.id); return ringD((t) => { const q = cardioid(TAU * t); return P(N.wx + U * (q.x - m.x), N.wy - U * q.y, 0); }, 96, w, fh); }
      if (P.flat) return null;
      if (!N.ok || N.rho < 1.5) return '';
      return ringD((t) => P(N.wx + N.wr * Math.cos(TAU * t), N.wy + N.wr * Math.sin(TAU * t), N.wz), d.t === 'fam' ? 40 : 24, w, fh, { budget: d.t === 'fam' ? 600 : 300 });
    },
    // The outline of the set, behind everything: the cardioid's bulbs and their bulbs, as deep as can be seen.
    backdrop(P, w, fh) {
      let setD = '';
      let count = 0;
      walkBulbs((b) => {
        if (count > 420) return false;
        const mm = toMap(b);
        const p = P(mm.x, mm.y, 0);
        const rho = mm.r * p.s;
        if (!p.ok || rho < 1.2) return false;
        const far = rho * 1.8 + 4;
        if (p.x + far < 0 || p.x - far > w || p.y + far < 0 || p.y - far > fh) return false;
        const one = P.flat ? circleD(p.x, p.y, rho, w, fh) : ringD((t) => P(mm.x + mm.r * Math.cos(TAU * t), mm.y + mm.r * Math.sin(TAU * t), 0), 16, w, fh, { budget: 120 });
        if (one) { setD += one; count++; }
        return rho >= 5;
      }, 8);
      return setD;
    },
  };

  // ---------------------------------------------------------------- the map
  // Only the small controls sit over the picture: the Detail slider on the left, and on a phone the zoom buttons on top.
  const inset = () => (isPhone() ? { l: 50, t: 56, r: 6, b: 6 } : { l: lodBox.offsetWidth + 14, t: 0, r: 0, b: 0 });
  const small = () => { const s = map.frameSize(); return Math.min(s.w, s.h); };
  function showLevel(level) {
    if (level === state.shown) return;
    state.shown = level;
    root.dataset.level = String(level);
    hint.textContent = level === 0 ? 'Tap a family, or a line' : level >= 2 ? 'Tap a small circle for its card. Zoom in for its steps.' : 'Tap a form, or a line. Drag a form to move it.';
    lodRange.value = String(level);
    lodRange.setAttribute('aria-valuetext', LEVELS[level]);
    lodName.textContent = LEVELS[level];
  }
  const spec = {
    frame, root: { t: 'root' }, id: idOf, kids: kidsData, eager: 2, keep: 2, edges: EDGES.map((e) => ({ from: e.from, to: e.to, kind: e.thread })),
    kinds: Object.fromEntries(THREADS.map((t) => [t.id, { tone: `var(${t.tone})`, dash: t.dash || '' }])),
    face: faceOf, faceR: (N) => FACE_R[N.depth], briefAt: (N) => (N.depth === 1 ? 44 : N.depth === 2 ? 27 : 13),
    pill: (N) => { const d = N.data; return d.t === 'fam' ? d.f.name : d.t === 'form' ? d.n.name : plainText(d.it.title).slice(0, 36); },
    tone: (N) => toneCss(N.data),
    arrange: (N, n) => (N.depth === 0 ? ringPack(n, 0.5) : null),      // room between the families for the lines
    layout: null,
    home: () => (mandel() ? { x: MX - 0.5 * U, y: MY, z: 0, r: 0.95 * U } : null),
    // When a circle opens. On the wheel a family opens once it is a quarter of the frame, a form once it is about 105 px.
    openAt: (N) => {
      if (mandel()) return N.depth === 1 ? 14 : N.depth === 2 ? 24 : 20;
      if (N.depth === 1) return Math.max(22, 0.24 * small() * N.kidR);
      if (N.depth === 2) return Math.max(22, 105 * N.kidR);
      return 20;
    },
    // What an expanded circle holds (../map/content.js says what, ../map/content-view.js draws it).
    content: (N, box) => renderContent(algebraContent(N.data, contentCtx), { ...contentEnv, mode: 'bubble', box, lazy: true }),
    onNav: (N) => { if (N) activate(N); else { closeCard(false); clearSel(false); } },
    onOpen: () => panelFlush(),
    edgeLabel: (list) => {
      const d = h('div', { class: 'am-elabel' });
      if (list.length === 1) mini(d, EDGES[list[0]].op); else d.textContent = `${list.length} operations`;
      return d;
    },
    draggable: (N) => N.depth <= 2,
    reduced, inset,
    onTap: (N) => activate(N),
    onEdge: (i) => { hint.style.opacity = '0'; selectEdge(i); },
    onBundle: (list, a, b) => { hint.style.opacity = '0'; selectBundle(list, a, b); },
    onShown: (depth) => showLevel(clamp(depth - 1, 0, LEVELS.length - 1)),
    onGrab: () => { if (state.tour) stopTour(); },
    onDrag: () => { hint.style.opacity = '0'; },
    onDrop: () => { zTidy.hidden = !map.moved(); },
    tick: (dt) => { if (!state.tour) return false; stepTour(dt); return true; },
    storeKey: POS_KEY, posKey: () => state.layout, maxK: WHEEL_MAXK,
  };
  const contentCtx = {
    nodes: NODES, edges: EDGES, threads: THREADS, families: ALGEBRA_FAMILIES, short: SHORT, itemsOf, stepsOf: kidsOf, idOf, toneOf: (d) => toneCss(d).slice(7),
    morph: (id) => getMorph(id), morphsIn: (fid) => MORPHS.filter((m) => m.family === fid), hasMoment: (ref) => !!MOMENTS[ref],
    concept: (id) => { const c = safe(() => get('concept', id), null); if (!c) return null; const f = (c.focus || []).includes(focus) || focus === 'all' ? focus : 'all'; return { title: c.title, short: c.short, href: `#${f}/mindmap-${id}` }; },
    wider: (id) => (widerOf.get(id) || []).map((w) => ({ name: w.name, href: focusStations.has('frontier') ? href(`frontier-${w.id}`) : `#all/frontier-${w.id}` })),
    places: (n) => (n.stations || []).map((st) => ({ label: st.label, href: focusStations.has(st.id) ? href(st.id) : `#all/${st.id}` })),
  };
  const contentEnv = {
    reduced,
    go: (id) => { if (id == null) { closeCard(false); clearSel(true); return; } const N = map.node(id); if (N) activate(N); },
    out: () => map.nav('out'),
    hop: (dir) => map.nav(dir > 0 ? 'next' : 'prev'),
    play: (id, step) => play(id, step, { scroll: false }),
    mountMorph: (host, id, opts) => mountMorph(host, id, opts),
    mountMoment: (host, ref, opts) => import('../motion/index.js').then((m) => m.mountMoment(host, ref, opts)),
  };
  const widerOf = new Map();
  const map = createMap(spec);
  // Each form's own hue: its direction from the middle of the wheel (from its family's middle, for the family in the centre).
  for (const n of NODES) {
    const c = map.circleOf(map.node(n.id));
    const o = n.family === 'complex' ? map.circleOf(map.node(FID('complex'))) : map.circleOf(map.root);
    hueOf.set(n.id, Math.round(((Math.atan2(c.y - o.y, c.x - o.x) * 180) / Math.PI + 360) % 360));
  }
  frame.addEventListener('scroll', () => { frame.scrollLeft = 0; frame.scrollTop = 0; });   // focus must never scroll the picture

  // Statements of the Wider Map that point at a form here. Loaded after the first paint; a panel opened later lists them.
  import('../data/atlas/index.js').then((m) => m.loadAll()).then((atlas) => {
    if (state.dead) return;
    for (const w of atlas.nodes) if (w.course && w.course.algebra) { if (!widerOf.has(w.course.algebra)) widerOf.set(w.course.algebra, []); widerOf.get(w.course.algebra).push(w); }
    if (state.sel && state.sel.kind === 'node' && widerOf.has(state.sel.id) && !state.card) safe(() => nodePanel(nodeById.get(state.sel.id)));
  }, () => {});
  // Links in the panel that lead to the mind map or the Wider Map dive into the form first (../map/through.js).
  // Loose: the circles inside each group push apart and settle (../map/loose.js). The wheel only: the set's places are fixed.
  const looseBtn = looseButton(map, { id: 'algebra', reduced, say: (t) => { status.textContent = t; } });
  viewBox.append(looseBtn.el, looseBtn.dial);
  const offThrough = throughLinks(panel, map, { frame, here: 'algebra', reduced, from: () => (state.sel && state.sel.kind === 'node' ? map.node(state.sel.id) : null) });
  arrive(map, { reduced, frame });

  // ---------------------------------------------------------------- the map as a graph (one lens; ../map/lens.js)
  const nameOf = (N) => { const d = N.data; return d.t === 'fam' ? d.f.name : d.t === 'form' ? d.n.name : plainText(d.it.title); };
  const lens = graphLens(map, {
    name: nameOf, reduced, say: (t) => { status.textContent = t; },
    mark: (m) => map.mark({ any: true, isOn: (N) => { for (let x = N; x; x = x.parent) if (m.nodes.has(x.id)) return true; return false; }, sel: null, ends: m.nodes, lit: m.edges }),
    unmark: () => { if (!state.dead) paint(); },
  });
  function openLens() {
    const was = !!(state.sel && state.sel.kind === 'graph');
    closeCard(false);
    state.sel = { kind: 'graph' };
    state.thread = null;
    paint();
    const again = h('button', { type: 'button', class: 'am-move' }, h('span', { class: 'am-play', 'aria-hidden': 'true' }, '↻'), h('span', null, 'Count again', h('small', null, 'after you zoom, drag, or move the Detail slider')), h('span', null));
    again.addEventListener('click', openLens);
    openPanel('var(--accent)', 'A lens', 'The map as a graph', [lens.body(), again]);
    graphBtn.setAttribute('aria-pressed', 'true');
    status.textContent = 'The map as a graph.';
    setRoute(routeNow());
  }
  graphBtn.addEventListener('click', () => (state.sel && state.sel.kind === 'graph' ? clearSel(false) : openLens()));

  // ---------------------------------------------------------------- flights
  const formNode = (id) => map.node(id);
  const cardNode = (cd) => { const F = formNode(cd.node); const K = F && map.kidsOf(F)[cd.j]; return !K ? null : cd.i < 0 ? K : map.kidsOf(K)[cd.i] || K; };
  const fitAll = (animate = true) => map.fitAll({ inset: inset(), animate });
  function flyNode(id, animate = true) {
    const N = formNode(id);
    if (!N) return;
    const want = clamp(0.16 * small(), 62, 84);
    map.flyNode(N, { rho: want, keep: [56, 90], inset: inset(), animate, around: false });
  }
  function flyFamily(id, animate = true) {
    const N = map.node(FID(id));
    if (!N) return;
    const inside = mandel() && mlay.fam.get(id).inside;
    map.flyNode(N, { fill: inside ? 0.74 : 0.9, inset: inset(), animate, around: !inside });
  }
  function flyEdge(i, animate = true) {
    const e = EDGES[i];
    const a = formNode(e.from);
    const b = formNode(e.to);
    const r = Math.max(map.circleOf(a).r, map.circleOf(b).r);
    map.flyBox([a, b], { fill: 0.8, inset: inset(), animate, maxK: 88 / r });
  }
  function relayout() {
    if (mandel() && !mlay) buildMandel();
    spec.layout = mandel() ? mandelLayout : null;
    map.vp.setMaxK(mandel() ? MANDEL_MAXK : WHEEL_MAXK);
    map.relayout();
    zTidy.hidden = !map.moved();
  }

  // ---------------------------------------------------------------- the picture: wheel or set, flat or 3D, tours
  function saveView() { try { localStorage.setItem(VIEW_KEY, JSON.stringify({ layout: state.layout, d3: state.want3d })); } catch { /* private mode */ } }
  function refocus(animate) {
    const s = state.sel;
    if (s && s.kind === 'edge') flyEdge(s.id, animate);
    else if (!state.card && !(s && (s.kind === 'node' || s.kind === 'family'))) fitAll(animate);
  }
  function setLayout(name, { quiet = false } = {}) {
    if (name === state.layout) return;
    stopTour();
    state.layout = name;
    root.dataset.layout = name;
    layBtn.setAttribute('aria-pressed', name === 'mandel' ? 'true' : 'false');
    looseBtn.el.hidden = name === 'mandel'; looseBtn.sync();
    // The set is a flat picture: 3D steps aside while it is on, and comes back with the wheel if it was on before.
    d3Btn.hidden = name === 'mandel';
    apply3d(state.want3d && name !== 'mandel');
    state.shown = -1;
    map.expand(null, { animate: false });
    relayout();
    fitAll(false);
    paint();
    if (!quiet) { saveView(); status.textContent = name === 'mandel' ? 'The map is now arranged on the Mandelbrot set. Zoom into a bulb to open it.' : 'The map is now arranged as a wheel.'; }
  }
  function apply3d(on) {
    if (on === state.d3) return;
    state.d3 = on;
    root.dataset.proj = on ? '3d' : 'flat';
    d3Btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    levelBtn.hidden = !on;
    map.set3d(on);
  }
  function set3d(on, { quiet = false } = {}) {
    if (on && reduced()) { status.textContent = '3D is off while reduced motion is on.'; on = false; }
    state.want3d = on;
    apply3d(on && !mandel());
    if (!quiet) { saveView(); if (state.d3) { status.textContent = '3D: a turntable. Drag sideways to spin the map, up or down to tilt it. Double-click to level it.'; hint.textContent = 'Drag sideways to spin, up or down to tilt'; hint.style.opacity = '1'; } }
  }
  // A tour: the camera flies from stop to stop. With a thread lit it follows that thread's lines; otherwise it goes
  // family by family.
  function startTour() {
    if (reduced()) { status.textContent = 'Tours are off while reduced motion is on.'; return; }
    // A tour moves the camera: whatever is expanded steps back first (a lit thread stays lit).
    if (state.sel || state.card) { closeCard(false); state.sel = null; panel.hidden = true; paint(); }
    const stops = [];
    const sm = small();
    const spin0 = map.pose().yaw;
    const turn = (i) => (state.d3 ? spin0 + 0.5 * (i % 2 ? -1 : 1) : 0);
    const atNode = (id, label, i) => stops.push({ label, get: () => { const c = map.circleOf(formNode(id)); return { x: c.x, y: c.y, k: clamp(0.16 * sm, 62, 84) / c.r, yaw: turn(i), pitch: map.cam.toPitch }; } });
    if (state.thread) {
      const list = edgeEls.filter((ed) => ed.e.thread === state.thread).slice(0, 8);
      list.forEach((ed, i) => {
        atNode(ed.e.from, `${nodeById.get(ed.e.from).name}.`, i);
        atNode(ed.e.to, `${plainText(ed.e.op)}: ${nodeById.get(ed.e.to).name}.`, i);
      });
    } else {
      ALGEBRA_FAMILIES.forEach((f, i) => stops.push({ label: `${f.name}.`, get: () => { const c = map.circleOf(map.node(FID(f.id))); return { x: c.x, y: c.y, k: (sm * 0.42) / (c.r * (mandel() ? 1.5 : 1)), yaw: turn(i), pitch: map.cam.toPitch }; } }));
    }
    const home = map.pose();
    stops.push({ label: 'Back where the tour began.', get: () => home });
    state.tour = { stops, leg: 0, t: 0, hold: 0, from: home, to: stops[0].get(), ms: 0 };
    state.tour.ms = legMs(state.tour.from, state.tour.to);
    tourBtn.setAttribute('aria-pressed', 'true');
    tourBtn.textContent = 'Stop';
    status.textContent = state.thread ? 'Tour: following the thread.' : 'Tour: family by family.';
    map.invalidate();
  }
  const legMs = (a, b) => clamp(1500 + 330 * Math.abs(Math.log2(b.k / a.k)) + 0.5 * Math.hypot(b.x - a.x, b.y - a.y) * Math.min(a.k, b.k), 1500, 4200);
  function stopTour() {
    if (!state.tour) return;
    state.tour = null;
    tourBtn.setAttribute('aria-pressed', 'false');
    tourBtn.textContent = 'Tour';
  }
  function stepTour(dt) {
    const T = state.tour;
    if (T.hold > 0) { T.hold -= dt; return; }
    T.t = Math.min(1, T.t + dt / T.ms);
    map.setPose(flightAt(T.from, T.to, T.t, T.to.k / T.from.k < 4 && T.from.k / T.to.k < 4 ? 0.3 : 0));
    if (T.t < 1) return;
    status.textContent = T.stops[T.leg].label;
    T.leg++;
    if (T.leg >= T.stops.length) { stopTour(); return; }
    T.from = map.pose();
    T.to = T.stops[T.leg].get();
    T.ms = legMs(T.from, T.to);
    T.t = 0;
    T.hold = 1100;
  }
  layBtn.addEventListener('click', () => setLayout(mandel() ? 'wheel' : 'mandel'));
  d3Btn.addEventListener('click', () => set3d(!state.d3));
  levelBtn.addEventListener('click', () => map.level());
  tourBtn.addEventListener('click', () => (state.tour ? stopTour() : startTour()));
  frame.addEventListener('wheel', () => stopTour(), { passive: true });

  // ---------------------------------------------------------------- highlighting
  function paint() {
    const sel = state.sel;
    const lit = new Set();      // edge indices
    const nodesOn = new Set();
    const ends = new Set();
    let any = false;
    if (state.thread) { any = true; for (const ed of edgeEls) if (ed.e.thread === state.thread) { lit.add(ed.i); nodesOn.add(ed.e.from); nodesOn.add(ed.e.to); } }
    if (sel && sel.kind === 'node') { any = true; nodesOn.add(sel.id); for (const ed of edgeEls) if ((ed.e.from === sel.id || ed.e.to === sel.id) && (!state.thread || ed.e.thread === state.thread)) { lit.add(ed.i); nodesOn.add(ed.e.from); nodesOn.add(ed.e.to); } }
    if (sel && sel.kind === 'edge') { any = true; const ed = edgeEls[sel.id]; lit.clear(); lit.add(ed.i); nodesOn.add(ed.e.from); nodesOn.add(ed.e.to); ends.add(ed.e.from); ends.add(ed.e.to); }
    if (sel && sel.kind === 'bundle') { any = true; lit.clear(); for (const i of sel.list) { const e = EDGES[i]; lit.add(i); nodesOn.add(e.from); nodesOn.add(e.to); } }
    if (sel && sel.kind === 'family') {
      any = true;
      for (const n of NODES) if (n.family === sel.id) nodesOn.add(n.id);
      for (const ed of edgeEls) if ((nodeById.get(ed.e.from).family === sel.id || nodeById.get(ed.e.to).family === sel.id) && (!state.thread || ed.e.thread === state.thread)) { lit.add(ed.i); nodesOn.add(ed.e.from); nodesOn.add(ed.e.to); }
    }
    const famOn = new Set([...nodesOn].map((id) => nodeById.get(id).family));
    const cd = state.card;
    if (cd) ends.add(cd.i >= 0 ? `${cd.node}|${cd.j}|${cd.i}` : `${cd.node}|${cd.j}`);
    map.mark({ any, isOn: (N) => (N.data.t === 'fam' ? famOn.has(N.data.f.id) : nodesOn.has(N.data.n.id)), sel: sel && sel.kind === 'node' ? sel.id : sel && sel.kind === 'family' ? FID(sel.id) : null, ends, lit });
    for (const f of ALGEBRA_FAMILIES) famChips.get(f.id).setAttribute('aria-pressed', sel && sel.kind === 'family' && sel.id === f.id ? 'true' : 'false');
    for (const [id, b] of threadChips) b.setAttribute('aria-pressed', state.thread === id ? 'true' : 'false');
    if (!(sel && sel.kind === 'graph')) { lens.stop(true); graphBtn.setAttribute('aria-pressed', 'false'); }
    crumbs();
    // What is picked opens on the map itself: its circle grows to fill the frame and the related ones float round it.
    const open = cd ? cardNode(cd) : sel && sel.kind === 'node' ? formNode(sel.id) : sel && sel.kind === 'family' ? map.node(FID(sel.id)) : null;
    map.expand(open || null);
    none.hidden = !!(cd || !panel.hidden);
    const picked = !!(cd || sel || state.thread);
    if (picked) { hint.textContent = 'The same details are below the map'; hint.style.opacity = '1'; }
  }

  // ---------------------------------------------------------------- the panel
  const moveBtn = (ed, here) => {
    const t = threadById.get(ed.e.thread);
    const other = nodeById.get(ed.e.from === here ? ed.e.to : ed.e.from);
    const label = h('span', null);
    rich(label, ed.e.op);
    const sub = h('small', null, `${ed.e.from === here ? 'to' : 'from'} ${other.name} · ${t.name.toLowerCase()}`);
    const b = h('button', { type: 'button', class: 'am-move', style: `--tone:var(${t.tone})`, title: ed.e.morph ? 'Play this move' : `Go to ${other.name}` }, sample(t.dash), h('span', null, label, sub),
      ed.e.morph ? h('span', { class: 'am-play', 'aria-hidden': 'true' }, '▶') : h('span', { class: 'am-go', 'aria-hidden': 'true' }, '→'));
    b.addEventListener('click', () => (ed.e.morph ? selectEdge(ed.i) : selectNode(other.id, { fly: true })));
    return b;
  };
  const morphBtn = (id, tone) => {
    const m = getMorph(id);
    const b = h('button', { type: 'button', class: 'am-move', style: `--tone:${tone}`, 'data-morph': id }, h('span', { class: 'am-play', 'aria-hidden': 'true' }, '▶'), h('span', null, m.title, h('small', null, `${m.steps.length} steps${m.sub ? ' · plug in values' : ''}`)), h('span', null));
    b.addEventListener('click', () => play(id, 0, { scroll: true }));
    return b;
  };
  function openPanel(tone, kicker, title, body) {
    const close = h('button', { type: 'button', class: 'am-close', 'aria-label': 'Close' }, '×');
    close.addEventListener('click', () => {
      // The button goes away with the panel: hand the focus to what was picked (a form, a family or a thread), else the map.
      const s = state.sel;
      const back = s && s.kind === 'node' ? formFaces.get(s.id).b : s && s.kind === 'family' ? famChips.get(s.id) : state.thread ? threadChips.get(state.thread) : null;
      clearSel(false);
      try { if (back) back.focus({ preventScroll: true }); if (!back || document.activeElement !== back) frame.focus({ preventScroll: true }); } catch { /* no focus to give */ }
    });
    panel.style.setProperty('--tone', tone);
    panel.replaceChildren(h('div', { class: 'am-panel-head' }, h('div', null, h('p', { class: 'kicker' }, kicker), h('h3', { class: 'am-panel-title' }, title)), close), h('div', { class: 'am-panel-body' }, body));
    panel.hidden = false;
  }
  const texBox = (src) => { const d = h('div', null); safe(() => tex(d, src, { display: true })); return d; };
  const section = (title, ...kids) => { const k = kids.flat().filter(Boolean); return k.length ? h('div', { class: 'am-sec' }, h('h4', null, title), k) : null; };
  function nodePanel(n) {
    const tone = toneOf(n.family);
    const big = h('div', { class: 'am-big' }, texBox(n.tex));
    const blurb = rich(h('p', null), n.blurb);
    const idents = (n.identities || []).map((idn) => {
      const d = h('div', { class: 'am-ident', style: `--tone:${tone}` });
      const m = h('div', null);
      safe(() => tex(m, idn.tex, { display: true }));
      d.append(m);
      if (idn.note) d.append(rich(h('span', { class: 'am-ident-note' }, ''), idn.note));
      return d;
    });
    const moves = edgeEls.filter((ed) => ed.e.from === n.id || ed.e.to === n.id).sort((a, b) => (b.e.morph ? 1 : 0) - (a.e.morph ? 1 : 0)).map((ed) => moveBtn(ed, n.id));
    const edgeMorphs = new Set(EDGES.filter((e) => e.from === n.id || e.to === n.id).map((e) => e.morph).filter(Boolean));
    const builds = (n.morphs || []).filter((id) => !edgeMorphs.has(id)).map((id) => morphBtn(id, tone));
    const concepts = (n.concepts || []).map((id) => {
      const c = safe(() => get('concept', id), null);
      if (!c) return null;
      const f = (c.focus || []).includes(focus) || focus === 'all' ? focus : 'all';
      return h('a', { class: 'am-link', href: `#${f}/mindmap-${id}`, title: 'Open in the mind map' }, c.short || c.title);
    }).filter(Boolean);
    const wider = (widerOf.get(n.id) || []).map((w) => h('a', { class: 'am-link', href: focusStations.has('frontier') ? href(`frontier-${w.id}`) : `#all/frontier-${w.id}`, title: 'Open in the Wider Map' }, w.name));
    const places = (n.stations || []).map((s) => h('a', { class: 'am-link', href: focusStations.has(s.id) ? href(s.id) : `#all/${s.id}` }, s.label));
    openPanel(tone, famById.get(n.family).name, n.name, [big, blurb, section('Identities', idents), section('Operations from here', moves), section('Derivations that build it', builds), section('In the mind map', h('div', { class: 'am-links' }, concepts)), section('Places', h('div', { class: 'am-links' }, places)), section('In the Wider Map', h('div', { class: 'am-links' }, wider))].filter(Boolean));
  }
  function familyPanel(f) {
    const tone = toneOf(f.id);
    const forms = NODES.filter((n) => n.family === f.id).map((n) => {
      const t = h('span', null);
      safe(() => tex(t, SHORT[n.id] || n.tex));
      const b = h('button', { type: 'button', class: 'am-move', style: `--tone:${tone}` }, h('span', { class: 'am-dot' }), h('span', null, n.name), t);
      b.addEventListener('click', () => selectNode(n.id, { fly: true }));
      return b;
    });
    const ms = MORPHS.filter((m) => m.family === f.id).map((m) => morphBtn(m.id, tone));
    openPanel(tone, 'Family', f.name, [rich(h('p', null), f.blurb), section('Forms', forms), section('Derivations', ms)].filter(Boolean));
  }
  function threadPanel(t) {
    const moves = edgeEls.filter((ed) => ed.e.thread === t.id).sort((a, b) => (b.e.morph ? 1 : 0) - (a.e.morph ? 1 : 0)).map((ed) => {
      const b = moveBtn(ed, ed.e.from);
      b.querySelector('small').textContent = `${nodeById.get(ed.e.from).name} → ${nodeById.get(ed.e.to).name}`;
      return b;
    });
    openPanel(`var(${t.tone})`, 'Thread', t.name, [rich(h('p', null), t.blurb), section(`${moves.length} places it shows up`, moves)].filter(Boolean));
  }
  function edgePanel(ed) {
    const t = threadById.get(ed.e.thread);
    const a = nodeById.get(ed.e.from);
    const b = nodeById.get(ed.e.to);
    const line = h('div', { class: 'am-big' }, texBox(`${SHORT[a.id] || a.tex} \\ \\longrightarrow\\ ${SHORT[b.id] || b.tex}`));
    const ends = [a, b].map((n) => { const x = h('button', { type: 'button', class: 'am-move', style: `--tone:${toneOf(n.family)}` }, h('span', { class: 'am-dot' }), h('span', null, n.name, h('small', null, famById.get(n.family).name)), h('span', { class: 'am-go', 'aria-hidden': 'true' }, '→')); x.addEventListener('click', () => selectNode(n.id, { fly: true })); return x; });
    const thr = h('button', { type: 'button', class: 'am-move', style: `--tone:var(${t.tone})` }, sample(t.dash), h('span', null, `Thread: ${t.name}`, h('small', null, 'Light it up everywhere')), h('span', null));
    thr.addEventListener('click', () => selectThread(t.id));
    openPanel(`var(${t.tone})`, 'Operation', '', [line, rich(h('p', null), ed.e.op.charAt(0).toUpperCase() + ed.e.op.slice(1) + '.'), ed.e.morph ? section('Watch it', morphBtn(ed.e.morph, `var(${t.tone})`)) : null, section('Between', ends), section('Common thread', thr)].filter(Boolean));
    rich(panel.querySelector('.am-panel-title'), `${a.name} → ${b.name}`);
  }

  // A thick line stands for several operations: list them.
  function bundlePanel(list, a, b) {
    const name = (N) => (N.data.t === 'fam' ? N.data.f.name : N.data.n.name);
    const moves = list.map((i) => edgeEls[i]).sort((x, y) => (y.e.morph ? 1 : 0) - (x.e.morph ? 1 : 0)).map((ed) => {
      const btn = moveBtn(ed, ed.e.from);
      btn.querySelector('small').textContent = `${nodeById.get(ed.e.from).name} → ${nodeById.get(ed.e.to).name}`;
      return btn;
    });
    openPanel('var(--text-muted)', 'One line, several operations', `${name(a)} ↔ ${name(b)}`, [h('p', null, `This line stands for ${list.length} operations. Zoom in and it fans out into them.`), section('The operations', moves)].filter(Boolean));
  }

  // ---------------------------------------------------------------- selecting
  function setRoute(token) {
    const want = `#${focus}/${token ? `algebra-${token}` : 'algebra'}`;
    try { if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
  }
  const routeNow = () => {
    const s = state.sel;
    const cd = state.card;
    if (cd) return `${cd.node}.card.${cd.j}${cd.i >= 0 ? `.${cd.i}` : ''}`;
    // The derivation on the stage stays in the address when it belongs to the form: its home, one it lists, or a move from it.
    if (s && s.kind === 'node') return state.morph && (morphHome(state.morph) === s.id || morphsOfNode(nodeById.get(s.id)).includes(state.morph)) ? `${s.id}.${state.morph}` : s.id;
    if (s && s.kind === 'family') return s.id;
    if (s && s.kind === 'edge') { const e = edgeEls[s.id].e; return e.morph ? `${e.from}.${e.morph}` : e.from; }
    if (s && s.kind === 'bundle') return '';
    if (s && s.kind === 'graph') return 'graph';
    if (state.thread) return `thread.${state.thread}`;
    return state.morph && state.morph !== 'solve-linear' ? `morph.${state.morph}` : '';
  };
  const morphHome = (id) => { const m = getMorph(id); return m ? m.node : null; };
  // The details below the map are a copy of what opens on the map. They are typeset after the circle has grown (the
  // map says when), not in the frame of the tap: the growth starts at once.
  let panelJob = null;
  let panelTimer = 0;
  const panelFlush = () => { clearTimeout(panelTimer); const job = panelJob; panelJob = null; if (job && !state.dead && state.sel === job.sel) { safe(job.fn); none.hidden = !!(state.card || !panel.hidden); } };
  const panelLater = (fn) => { panelJob = { fn, sel: state.sel }; clearTimeout(panelTimer); panelTimer = setTimeout(panelFlush, 1500); };
  const panelNowIfStill = () => { const F = map.field(); if (!(F && F.awake)) panelFlush(); };
  function selectNode(id, { fly = true, quiet = false } = {}) {
    const n = nodeById.get(id);
    if (!n) return;
    if (state.card && state.card.node !== id) closeCard(false);
    state.sel = { kind: 'node', id };
    panelLater(() => nodePanel(n));
    paint();
    panelNowIfStill();
    if (!quiet) { cue('open'); status.textContent = `${n.name}, in ${famById.get(n.family).name}.`; }
    setRoute(routeNow());
  }
  function selectFamily(id, { quiet = false } = {}) {
    const f = famById.get(id);
    if (!f) return;
    if (state.card) closeCard(false);
    state.sel = { kind: 'family', id };
    panelLater(() => familyPanel(f));
    paint();
    panelNowIfStill();
    if (!quiet) { cue('open'); status.textContent = `${f.name}: ${NODES.filter((n) => n.family === id).length} forms.`; }
    setRoute(routeNow());
  }
  function selectThread(id) {
    state.thread = id && threadById.has(id) ? id : null;
    if (state.thread) {
      state.sel = null;
      threadPanel(threadById.get(state.thread));
      paint();
      fitAll(true);
      cue('open');
      status.textContent = `Thread: ${threadById.get(state.thread).name}.`;
    } else { panel.hidden = true; paint(); }
    setRoute(routeNow());
  }
  function selectEdge(i, { autoplay = true } = {}) {
    const ed = edgeEls[i];
    if (!ed) return;
    if (state.card) closeCard(false);
    state.sel = { kind: 'edge', id: i };
    edgePanel(ed);
    paint();
    flyEdge(i);
    status.textContent = `${nodeById.get(ed.e.from).name} to ${nodeById.get(ed.e.to).name}.`;
    if (ed.e.morph && autoplay) play(ed.e.morph, ed.e.step || 0, { scroll: false, auto: !ed.e.step });
    setRoute(routeNow());
  }
  function selectBundle(list, a, b) {
    state.sel = { kind: 'bundle', list };
    bundlePanel(list, a, b);
    paint();
    cue('open');
    status.textContent = `${list.length} operations on this line.`;
    setRoute(routeNow());
  }
  function clearSel(fit) {
    state.sel = null;
    state.thread = null;
    panel.hidden = true;
    paint();
    if (fit) fitAll(true);
    cue('close');
    setRoute(routeNow());
  }

  // ---------------------------------------------------------------- flash cards: a part, or a step inside a part
  // A card is addressed by { node, j, i }: part j of the form, and step i inside it (-1 for the part itself). The data
  // is always there (itemsOf, kidsOf); the small circles on the map are only built while they can be seen.
  const satOf = (cd) => { const N = cardNode(cd); return N && N.face && N.face.parentNode ? N.face : null; };
  function closeCard(refocusIt) {
    const c = state.card;
    state.cardSeq++;
    if (!c) return;
    for (const d of c.live) { try { d.destroy(); } catch { /* already gone */ } }
    const back = refocusIt ? satOf(c) || formFaces.get(c.node).b : null;
    state.card = null;
    card.hidden = true;
    card.replaceChildren();
    paint();
    setRoute(routeNow());
    if (back) { try { back.focus({ preventScroll: true }); } catch { /* nothing to focus */ } }
  }
  function flyCard(animate = true) {
    const cd = state.card;
    if (!cd) return;
    const N = cardNode(cd);
    if (!N) return;
    const part = itemsOf(nodeById.get(cd.node))[cd.j];
    const s = map.frameSize();
    const ins = isPhone() ? { l: 0, t: 0, r: 0, b: s.h * 0.6 } : { l: Math.min(card.offsetWidth + 60, s.w * 0.6), t: 0, r: 0, b: 0 };
    const room = Math.min(s.w - ins.l, s.h - ins.b);
    const rho = Math.min(cd.i >= 0 ? 46 : part.steps ? 100 : 64, room * (part.steps && cd.i < 0 ? 0.28 : 0.3));
    map.flyNode(N, { rho, inset: ins, animate, around: false });
  }
  function openCard(node, j, i = -1, { fly: doFly = true } = {}) {
    const n = nodeById.get(node);
    if (!n) return;
    const items = itemsOf(n);
    const part = items[j];
    if (!part) return;
    const kids = kidsOf(part);
    const it = i >= 0 ? kids[i] : part;
    if (!it) return;
    closeCard(false);
    const seq = state.cardSeq;
    const live = [];
    state.card = { node, j, i, live };
    card.setAttribute('style', toneCss({ t: 'part', n, j }));
    const close = h('button', { type: 'button', class: 'am-close', 'aria-label': 'Close the card' }, '×');
    close.addEventListener('click', () => closeCard(true));
    const title = rich(h('h3', { class: 'am-panel-title' }), it.kind === 'identity' ? `Identity ${j + 1}` : it.title);
    const body = h('div', { class: 'am-card-body' });
    if (it.tex) body.append(h('div', { class: 'am-big' }, texBox(it.tex)));
    if (it.note) body.append(rich(h('p', null), String(it.note)));
    if (it.why) body.append(rich(h('p', { class: 'muted' }, ''), `Why: ${it.why}`));
    const momentHost = it.ref && MOMENTS[it.ref] ? h('div', null) : null;
    const morphHost = it.morph && getMorph(it.morph) ? h('div', null) : null;
    if (momentHost) body.append(momentHost);
    if (morphHost) body.append(morphHost);
    if (i < 0 && kids.length) {
      const down = h('button', { type: 'button', class: 'am-move' }, h('span', { class: 'am-play', 'aria-hidden': 'true' }, '↓'), h('span', null, part.kind === 'concept' ? 'Where it is used' : 'Open its steps', h('small', null, `${kids.length} smaller cards, one by one`)), h('span', null));
      down.addEventListener('click', () => openCard(node, j, 0));
      body.append(down);
    }
    if (it.href) body.append(h('div', { class: 'am-links' }, h('a', { class: 'am-link', href: it.href }, it.kind === 'concept' ? 'Open in the mind map' : 'Open its own page')));
    const prev = h('button', { type: 'button', class: 'am-hop', 'aria-label': 'Previous card' }, '←');
    const next = h('button', { type: 'button', class: 'am-hop', 'aria-label': 'Next card' }, '→');
    prev.addEventListener('click', () => hop(-1));
    next.addEventListener('click', () => hop(1));
    const where = i >= 0 ? `${i + 1} of ${kids.length} in ${plainText(part.title)}` : `${j + 1} of ${items.length} in this form`;
    card.replaceChildren(
      h('div', { class: 'am-panel-head' }, h('div', null, h('p', { class: 'kicker' }, `${it.label} · ${i >= 0 ? plainText(part.title) : n.name}`), title), close),
      body,
      h('div', { class: 'am-card-foot' }, prev, h('span', null, where), next));
    card.hidden = false;
    if (momentHost) import('../motion/index.js').then((m) => m.mountMoment(momentHost, it.ref, { compact: true })).then((p) => { if (seq !== state.cardSeq || state.dead) p.destroy(); else live.push(p); }).catch(() => {});
    if (morphHost) mountMorph(morphHost, it.morph, { step: it.step || undefined, compact: true, autoplay: false }).then((p) => { if (seq !== state.cardSeq || state.dead) p.destroy(); else live.push(p); }).catch(() => {});
    paint();
    setRoute(routeNow());
    status.textContent = `${it.label}: ${plainText(it.title)}. Card ${where}.`;
    cue('open');
  }
  // The arrows walk in order: step to step inside a part, then on to the next part, then on to the next form.
  function hop(dir) {
    const cd = state.card;
    if (!cd) return;
    if (cd.i >= 0) {
      const m = kidsOf(itemsOf(nodeById.get(cd.node))[cd.j]).length;
      const i = cd.i + dir;
      if (i >= 0 && i < m) return openCard(cd.node, cd.j, i);
      if (i < 0) return openCard(cd.node, cd.j, -1);
    }
    let at = NODES.findIndex((n) => n.id === cd.node);
    let j = cd.j + dir;
    for (let guard = 0; guard <= NODES.length; guard++) {
      const n = itemsOf(NODES[at]).length;
      if (j >= 0 && j < n) return openCard(NODES[at].id, j, -1);
      at = (at + dir + NODES.length) % NODES.length;
      j = dir > 0 ? 0 : itemsOf(NODES[at]).length - 1;
    }
    return null;
  }
  card.addEventListener('keydown', (e) => {
    if (!state.card || (e.target instanceof Element && e.target.closest('.mo, .mom, input, textarea'))) { if (e.key === 'Escape' && state.card) { closeCard(true); e.preventDefault(); } return; }
    if (e.key === 'ArrowRight') hop(1);
    else if (e.key === 'ArrowLeft') hop(-1);
    else if (e.key === 'Escape') closeCard(true);
    else return;
    e.preventDefault();
  });

  // ---------------------------------------------------------------- where you are: Family › Form › Part › Step
  function crumbs() {
    const cd = state.card;
    const s = state.sel;
    const node = cd ? cd.node : s && s.kind === 'node' ? s.id : null;
    const fam = node ? nodeById.get(node).family : s && s.kind === 'family' ? s.id : null;
    const list = [];
    if (fam) list.push({ text: famById.get(fam).name, go: () => { closeCard(false); selectFamily(fam); } });
    if (node) list.push({ text: nodeById.get(node).name, go: () => { closeCard(false); selectNode(node, { fly: true }); } });
    if (cd) {
      const part = itemsOf(nodeById.get(cd.node))[cd.j];
      list.push({ text: `${part.label}: ${plainText(part.title)}`, go: () => openCard(cd.node, cd.j, -1) });
      if (cd.i >= 0) { const st = kidsOf(part)[cd.i]; list.push({ text: /^Step \d+$/.test(st.title) ? st.title : `${st.label} ${cd.i + 1}: ${plainText(st.title)}`, go: null }); }
    }
    if (!fam && s && s.kind === 'edge') { const e = edgeEls[s.id].e; list.push({ text: `${nodeById.get(e.from).name} → ${nodeById.get(e.to).name}`, go: null }); }
    if (s && s.kind === 'graph') list.push({ text: 'The map as a graph', go: null });
    if (!fam && s && s.kind === 'bundle') list.push({ text: `${s.list.length} operations on one line`, go: null });
    if (!list.length && state.thread) list.push({ text: `Thread: ${threadById.get(state.thread).name}`, go: null });
    crumbsEl.hidden = !list.length;
    if (!list.length) { crumbsEl.replaceChildren(); return; }
    const kids = [];
    const all = h('button', { type: 'button', class: 'am-crumb' }, 'All');
    all.addEventListener('click', () => { closeCard(false); clearSel(true); });
    kids.push(all);
    list.forEach((c, k) => {
      kids.push(h('span', { class: 'am-crumb-sep', 'aria-hidden': 'true' }, '›'));
      const last = k === list.length - 1;
      const text = c.text.length > 34 ? `${c.text.slice(0, 32)}…` : c.text;
      if (last || !c.go) kids.push(h('span', { class: 'am-crumb is-here', 'aria-current': last ? 'location' : null, title: c.text }, text));
      else { const b = h('button', { type: 'button', class: 'am-crumb', title: c.text }, text); b.addEventListener('click', c.go); kids.push(b); }
    });
    crumbsEl.replaceChildren(...kids);
    crumbsEl.scrollLeft = 1e6;
  }

  // ---------------------------------------------------------------- the detail slider, tidy
  const setForce = (level) => {
    state.force = level;
    lodAuto.setAttribute('aria-pressed', level == null ? 'true' : 'false');
    map.setForce(level == null ? null : level + 1);
    status.textContent = level == null ? 'Detail follows the zoom.' : `Detail: ${LEVELS[level]}.`;
  };
  lodRange.addEventListener('input', () => setForce(Number(lodRange.value)));
  lodAuto.addEventListener('click', () => setForce(state.force == null ? Math.max(0, state.shown) : null));
  zTidy.addEventListener('click', () => { map.tidy(); zTidy.hidden = true; });

  // ---------------------------------------------------------------- the stage
  async function play(id, step = 0, { scroll = false, auto = false } = {}) {
    const m = getMorph(id);
    if (!m) return;
    const seq = ++state.playSeq;
    if (state.player) { state.player.destroy(); state.player = null; }
    state.morph = id;
    stageTitle.textContent = m.title;
    stage.style.setProperty('--tone', toneOf(m.family));
    whereBtn.hidden = false;
    for (const b of root.querySelectorAll('[data-morph]')) b.classList.toggle('is-active', b.dataset.morph === id);
    const player = await mountMorph(stageHost, id, { step: step || undefined, autoplay: auto && !reduced() });
    if (seq !== state.playSeq || state.dead) { player.destroy(); return; }
    state.player = player;
    if (scroll) { try { stage.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }); } catch { /* old browser */ } }
    setRoute(routeNow());
  }
  whereBtn.addEventListener('click', () => { const home = morphHome(state.morph); if (home) { selectNode(home, { fly: true }); try { wrap.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }); } catch { /* old browser */ } } });

  // The gallery: every derivation, by family.
  {
    const grid = h('div', { class: 'am-gallery-grid' });
    for (const f of ALGEBRA_FAMILIES) {
      const ms = MORPHS.filter((m) => m.family === f.id);
      if (!ms.length) continue;
      const row = h('div', { class: 'am-links' });
      for (const m of ms) {
        const b = h('button', { type: 'button', class: 'am-chip', 'data-morph': m.id, style: `--tone:${toneOf(f.id)}` }, h('span', { class: 'am-dot' }), m.title);
        b.addEventListener('click', () => play(m.id, 0, { scroll: true }));
        row.append(b);
      }
      grid.append(h('div', { class: 'am-gallery-fam', style: `--tone:${toneOf(f.id)}` }, h('h4', null, h('span', { class: 'am-dot' }), f.name), row));
    }
    gallery.append(grid);
  }

  // ---------------------------------------------------------------- search
  const plain = (s) => String(s || '').toLowerCase().replace(/\\[a-z]+|[{}$^_\\]/g, ' ').replace(/\s+/g, ' ');
  const INDEX = [
    ...NODES.map((n) => ({ kind: 'form', id: n.id, label: n.name, tone: toneOf(n.family), text: plain(`${n.name} ${n.words || ''} ${n.tex} ${famById.get(n.family).name}`) })),
    ...MORPHS.map((m) => ({ kind: 'derivation', id: m.id, label: m.title, tone: toneOf(m.family), text: plain(`${m.title} ${m.blurb}`) })),
    ...ALGEBRA_FAMILIES.map((f) => ({ kind: 'family', id: f.id, label: f.name, tone: toneOf(f.id), text: plain(f.name) })),
    ...THREADS.map((t) => ({ kind: 'thread', id: t.id, label: t.name, tone: `var(${t.tone})`, text: plain(`${t.name} ${t.blurb}`) })),
  ];
  let hits = [];
  let cur = -1;
  function pick(hit) {
    results.hidden = true;
    search.setAttribute('aria-expanded', 'false');
    search.value = '';
    if (hit.kind === 'form') selectNode(hit.id, { fly: true });
    else if (hit.kind === 'family') selectFamily(hit.id);
    else if (hit.kind === 'thread') selectThread(hit.id);
    else { selectNode(morphHome(hit.id), { fly: true }); play(hit.id, 0, { scroll: false }); }
  }
  function runSearch() {
    const q = plain(search.value).trim();
    results.replaceChildren();
    cur = -1;
    if (!q) { results.hidden = true; search.setAttribute('aria-expanded', 'false'); return; }
    const words = q.split(' ');
    hits = INDEX.filter((it) => words.every((w) => it.text.includes(w))).sort((a, b) => (plain(a.label).startsWith(q) ? 0 : 1) - (plain(b.label).startsWith(q) ? 0 : 1)).slice(0, 12);
    if (!hits.length) results.append(h('li', { role: 'option', 'aria-disabled': 'true' }, 'Nothing matches.'));
    hits.forEach((hit, k) => {
      const li = h('li', { role: 'option', id: `algebra-hit-${k}`, 'aria-selected': 'false', style: `--tone:${hit.tone}` }, h('span', { class: 'am-dot' }), hit.label, h('span', { class: 'am-kind' }, hit.kind));
      li.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(hit); });
      results.append(li);
    });
    results.hidden = false;
    search.setAttribute('aria-expanded', 'true');
  }
  search.addEventListener('input', runSearch);
  search.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!hits.length) return;
      e.preventDefault();
      cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      [...results.children].forEach((li, k) => li.setAttribute('aria-selected', k === cur ? 'true' : 'false'));
      search.setAttribute('aria-activedescendant', `algebra-hit-${cur}`);
      if (results.children[cur]) results.children[cur].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { if (hits.length) { e.preventDefault(); pick(hits[Math.max(0, cur)]); } }
    else if (e.key === 'Escape') { results.hidden = true; search.setAttribute('aria-expanded', 'false'); }
  });
  search.addEventListener('blur', () => setTimeout(() => { results.hidden = true; search.setAttribute('aria-expanded', 'false'); }, 120));

  // ---------------------------------------------------------------- keys, buttons, resize
  zIn.addEventListener('click', () => map.vp.zoomBy(1.35));
  zOut.addEventListener('click', () => map.vp.zoomBy(1 / 1.35));
  zFit.addEventListener('click', () => clearSel(true));
  frame.addEventListener('keydown', (e) => {
    if (state.tour) stopTour();
    if (e.target !== frame && !(e.target instanceof Element && e.target.closest('.mp-face'))) return;
    if (e.key === '+' || e.key === '=') map.vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') map.vp.zoomBy(1 / 1.35);
    else if (e.key === '0') clearSel(true);
    else if (e.key === 'Escape') clearSel(false);
    else if (e.target === frame && e.key.startsWith('Arrow')) map.vp.panBy(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
    else return;
    e.preventDefault();
  });
  let ro = null;
  let lastSize = '';
  try {
    ro = new ResizeObserver(() => {
      const key = `${frame.clientWidth}x${frame.clientHeight}`;
      if (key === lastSize || state.dead) return;
      lastSize = key;
      map.resize();
      if (!state.sel && !state.thread && !state.card) fitAll(false);
    });
    ro.observe(frame);
  } catch { /* no ResizeObserver */ }

  // ---------------------------------------------------------------- first paint and the route
  lastSize = `${frame.clientWidth}x${frame.clientHeight}`;
  const fitAllTex = () => { if (!state.dead) { measureTex(); map.invalidate(); } };
  fitAllTex();
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAllTex); } catch { /* no font loading API */ }
  zTidy.hidden = !map.moved();
  fitAll(false);
  paint();
  // The picture the reader chose last time: the wheel is the default.
  try {
    const saved = JSON.parse(localStorage.getItem(VIEW_KEY) || '{}');
    if (saved.layout === 'mandel') setLayout('mandel', { quiet: true });
    if (saved.d3) set3d(true, { quiet: true });
  } catch { /* nothing saved */ }

  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
  const [first, second, third, fourth] = token.split('.');
  let startMorph = 'solve-linear';
  let startStep = 0;
  if (first === 'graph') requestAnimationFrame(() => requestAnimationFrame(() => { if (!state.dead) openLens(); }));
  else if (first === 'thread' && threadById.has(second)) selectThread(second);
  else if (first === 'morph' && getMorph(second)) { startMorph = second; startStep = Number(third) || 0; selectNode(morphHome(second), { fly: true, quiet: true }); }
  else if (nodeById.has(first)) {
    selectNode(first, { fly: true, quiet: true });
    if (second === 'card' && itemsOf(nodeById.get(first))[Number(third)]) openCard(first, Number(third), fourth === undefined || !kidsOf(itemsOf(nodeById.get(first))[Number(third)])[Number(fourth)] ? -1 : Number(fourth));
    if (second && getMorph(second)) { startMorph = second; startStep = Number(third) || 0; }
    else { const own = morphsOfNode(nodeById.get(first)); if (own.length) startMorph = (nodeById.get(first).morphs || [])[0] || own[0]; }
  } else if (famById.has(first)) selectFamily(first, { quiet: true });
  else if (first) { const byConcept = NODES.find((n) => (n.concepts || []).includes(first)); if (byConcept) selectNode(byConcept.id, { fly: true, quiet: true }); }
  play(startMorph, startStep, { scroll: false });
  if (!token) whereBtn.hidden = false;

  return () => {
    state.dead = true;
    state.playSeq++;
    if (state.player) state.player.destroy();
    closeCard(false);
    state.tour = null;
    if (ro) ro.disconnect();
    offThrough();
    lens.destroy();
    map.destroy();
    root.remove();
    for (const fn of off) fn();
  };
}
