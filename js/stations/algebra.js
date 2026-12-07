// js/stations/algebra.js — station "The Algebra Map": every algebraic form of the course as one linked map.
// Owner: the algebra agent. Data: ../data/algebra/index.js (forms, operations, threads) and ../data/morph-links.js
// (the colour families). The moving algebra is ../morph/ (mountMorph).
//
// Three layers, one drawing. Far out: eight families, each a tinted disc. Closer: the forms inside a family and the
// operations (edges) between them. Open a form: its identities, its operations and the derivations that build it,
// in the side panel (a bottom sheet on a phone). Choosing an operation or a derivation plays it on the stage under
// the map. Picking a thread lights that kind of edge everywhere.
//
// Detail has four levels: 0 families, 1 forms as tiles, 2 forms as rounder shapes on a wider map, 3 circles, each ringed
// by its smaller parts (identities, derivations, linked steps and concepts). Zooming picks the level; the Detail slider
// on the left forces one. A part opens as a flash card with its moving algebra and picture; the arrows hop card to card.
// Forms and family names can be dragged. Lines end exactly on the border of the shape they reach.
//
// Routes: #<focus>/algebra · algebra-<node> · algebra-<node>.<morph> · algebra-<family> · algebra-thread.<thread> ·
//         algebra-morph.<morph>[.<step>]
import { h, sv, addStyle, rich, safe } from '../core/rich.js';
import { tex, texToHtml } from '../core/katex.js';
import { cue } from '../core/sound.js';
import { createViewport } from '../mindmap/viewport.js';
import { ALGEBRA_FAMILIES, MORPH_LINKS } from '../data/morph-links.js';
import { MOMENTS } from '../data/moments.js';
import { NODES, EDGES, THREADS } from '../data/algebra/index.js';
import { MORPHS, getMorph, mountMorph } from '../morph/index.js';
import { get } from '../data/index.js';

const PHONE = '(max-width: 47.99rem)';
const DISC = 330;
const NODE_W = 170;
const NODE_H = 86;
const LOD_FAR = 0.47;
// One row per detail level: s spreads the whole map, w, h and r are the shape of a form.
const GEO = [
  { s: 1, w: NODE_W, h: NODE_H, r: 22 },
  { s: 1, w: NODE_W, h: NODE_H, r: 22 },
  { s: 1.3, w: 156, h: 104, r: 52 },
  { s: 2.3, w: 122, h: 122, r: 61 },
];
const LEVELS = ['Families', 'Forms', 'Round', 'Parts'];
const AUTO_K = [LOD_FAR, 1.25, 1.9];
const SAT_R = 25;
const SAT_GAP = 18;
const ARROW = 6;          // from the centre of an arrowhead to its tip
const POS_KEY = 'mv:algebra-pos';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const TONE = 'color-mix(in oklch,var(--fam) var(--famw,100%),oklch(.7 .15 calc(var(--hue,0)*1deg)))';
const RING = ['additive', 'multiplicative', 'power', 'explog', 'periodic', 'series', 'calculus'];
// What a form shows on its small tile when its full formula is too long for one.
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
.am-wrap{position:relative;height:clamp(25rem,64vh,46rem);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;
  background:radial-gradient(120% 90% at 50% 40%,var(--surface) 0%,var(--bg) 100%)}
.am-frame{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.am-frame.is-dragging{cursor:grabbing}
.am-svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.am-html{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0;will-change:transform}
.am-disc{fill:color-mix(in srgb,var(--tone) 9%,transparent);stroke:var(--tone);stroke-width:2;stroke-opacity:.55;transition:fill .3s,stroke-opacity .3s,opacity .3s;cursor:pointer}
.am-disc.is-on{fill:color-mix(in srgb,var(--tone) 17%,transparent);stroke-opacity:1;stroke-width:3.5}
.am-edge{fill:none;stroke:var(--tone);stroke-width:2.6;stroke-linecap:round;opacity:.42;transition:opacity .3s,stroke-width .3s}
.am-edge[data-thread="same"]{opacity:.3;stroke-width:1.8}
.am-edge[data-thread="otherway"]{stroke-width:3.4}
.am-hit{fill:none;stroke:transparent;stroke-width:26;cursor:pointer;pointer-events:stroke}
.am-edge.is-lit{opacity:1;stroke-width:4.4}
.am-edge.is-lit[data-thread="same"]{stroke-width:3.4}
.am-edge.is-dim{opacity:.07}
.am-edge.is-flow{animation:am-flow 1.6s linear infinite}
@keyframes am-flow{to{stroke-dashoffset:-56}}
.am-arrow path{fill:var(--tone)}
.am-node,.am-sat,.am-stop,.am-spoke,.am-card{--tone:${TONE}}
.am-root{--famw:100%}
.am-root[data-level="2"]{--famw:62%}
.am-root[data-level="3"]{--famw:40%}
.am-stop{stop-color:var(--tone)}
.am-spoke{stroke:var(--tone);stroke-width:2;opacity:.55;display:none}
.am-root[data-lod="far"] .am-hit{pointer-events:none}
.am-root[data-lod="far"] .am-edge{stroke-width:5;opacity:.5}
.am-root[data-lod="far"] .am-edge[data-inner="true"]{opacity:0}
.am-root[data-lod="far"] .am-edge.is-dim{opacity:.06}
.am-root[data-lod="far"] .am-edge.is-lit{stroke-width:8;opacity:1}
.am-node{position:absolute;display:grid;align-content:center;justify-items:center;gap:2px;width:var(--nw);height:var(--nh);margin:calc(var(--nh) / -2) 0 0 calc(var(--nw) / -2);padding:4px 8px;
  border:2.5px solid var(--tone);border-radius:var(--nr);transform:scale(calc(var(--inv,1) * var(--sc,1)));touch-action:none;background:color-mix(in srgb,var(--tone) 13%,var(--surface));color:var(--text);font:inherit;cursor:pointer;
  box-shadow:0 2px 0 color-mix(in srgb,var(--tone) 35%,transparent);transition:opacity .3s,transform .25s,box-shadow .25s,background .25s}
.am-node:hover{background:color-mix(in srgb,var(--tone) 22%,var(--surface))}
.am-root.is-moving .am-node,.am-root.is-moving .am-fam{cursor:grabbing;transition:none}
.am-node:focus-visible{outline:4px solid var(--focus);outline-offset:4px}
.am-node-tex{display:block;font-size:25px;line-height:1.15;white-space:nowrap;transform-origin:50% 50%}
.am-node-tex .katex{font-size:1em}
.am-node-name{display:block;font:600 12.5px/1.15 var(--font);color:var(--text-muted);text-align:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.am-node.is-dim{opacity:.22}
.am-node.is-sel{background:color-mix(in srgb,var(--tone) 30%,var(--surface));box-shadow:0 0 0 7px color-mix(in srgb,var(--tone) 32%,transparent);--sc:1.1}
.am-node.is-near{box-shadow:0 0 0 4px color-mix(in srgb,var(--tone) 22%,transparent)}
.am-node.has-morph::after{content:"";position:absolute;right:9px;top:9px;width:0;height:0;border-left:9px solid var(--tone);border-top:6px solid transparent;border-bottom:6px solid transparent;opacity:.8}
.am-root[data-level="2"] .am-node.has-morph::after,.am-root[data-level="3"] .am-node.has-morph::after{right:calc(50% - 4px);top:7px}
.am-node-brief{display:none;font:700 40px/1 var(--font-display);color:var(--text)}
.am-root[data-brief] .am-node-tex,.am-root[data-brief] .am-node-name,.am-root[data-brief] .am-node.has-morph::after{display:none}
.am-root[data-brief] .am-node-brief{display:block}
.am-root[data-brief] .am-node{padding:0}
.am-root[data-lod="far"] .am-node{pointer-events:none;opacity:0;visibility:hidden}
.am-sat{position:absolute;display:none;place-items:center;align-content:center;width:${2 * SAT_R}px;height:${2 * SAT_R}px;margin:${-SAT_R}px 0 0 ${-SAT_R}px;padding:2px;border:2px solid var(--tone);border-radius:50%;
  background:color-mix(in srgb,var(--tone) 20%,var(--surface));color:var(--text);font:inherit;cursor:pointer;transition:opacity .3s,box-shadow .2s}
.am-sat b{font:700 15px/1 var(--font)}
.am-sat span{display:block;max-width:42px;font:600 6.5px/1.1 var(--font);color:var(--text-muted);text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.am-sat:hover,.am-sat.is-on{box-shadow:0 0 0 4px color-mix(in srgb,var(--tone) 40%,transparent)}
.am-sat:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.am-root[data-level="3"]:not([data-brief]) .am-sat{display:grid}
.am-root[data-level="3"]:not([data-brief]) .am-spoke{display:block}
.am-fam{touch-action:none}
.am-fam{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;white-space:nowrap;padding:7px 20px;border:2px solid var(--tone);border-radius:999px;
  background:var(--surface);color:var(--text);font:700 25px/1.1 var(--font-display);cursor:pointer;transition:opacity .3s}
.am-hero{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:14px;text-align:center;pointer-events:none;opacity:0;transition:opacity .3s;width:${DISC * 1.9}px}
.am-hero-tex{font-size:170px;line-height:1;color:var(--tone)}
.am-hero-tex .katex{font-size:1em}
.am-hero-name{font:700 66px/1.05 var(--font-display);color:var(--text);text-wrap:balance}
.am-hero-n{font:500 42px/1 var(--font);color:var(--text-muted)}
.am-root[data-lod="far"] .am-hero{opacity:1}
.am-root[data-lod="far"] .am-fam{display:none}
.am-root[data-lod="far"] .am-disc{fill:color-mix(in srgb,var(--tone) 15%,var(--surface))}
.am-root[data-lod="far"] .am-hero.is-dim{opacity:.3}
.am-fam.is-dim{opacity:.3}
.am-root[data-lod="far"] .am-node.is-end{visibility:visible;opacity:1;pointer-events:auto;--sc:2.1;z-index:2}
.am-root[data-lod="far"] .am-elabel.is-key{display:block;transform:translate(-50%,-50%) scale(1.9);z-index:3}
.am-elabel{position:absolute;transform:translate(-50%,-50%);padding:3px 10px;border-radius:999px;border:1.5px solid var(--tone);background:var(--surface);color:var(--text);
  font:500 14px/1.25 var(--font);white-space:nowrap;pointer-events:none;box-shadow:var(--shadow)}
.am-elabel .katex{font-size:1.02em}
.am-root[data-lod="far"] .am-elabel{display:none}
.am-lod{position:absolute;left:.6rem;top:2.9rem;z-index:6;display:grid;justify-items:center;gap:.3rem;padding:.4rem .25rem;border:1px solid var(--border-strong);border-radius:999px;
  background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:var(--shadow)}
.am-lod-name{writing-mode:vertical-rl;transform:rotate(180deg);font:600 .72rem/1 var(--font);letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);min-height:4.2rem;text-align:center}
.am-lod-range{writing-mode:vertical-lr;direction:rtl;width:1.9rem;height:7.5rem;margin:0;accent-color:var(--accent);cursor:pointer;touch-action:none}
.am-lod-auto{min-width:2.5rem;min-height:2.5rem;padding:0 .3rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 .7rem/1 var(--font);cursor:pointer}
.am-lod-auto[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
.am-card{position:absolute;z-index:9;left:3.6rem;top:.6rem;width:min(27rem,calc(100% - 4.2rem));max-height:calc(100% - 1.2rem);display:flex;flex-direction:column;
  border:1px solid var(--border-strong);border-top:5px solid var(--tone);border-radius:var(--radius);background:var(--surface);box-shadow:var(--shadow);outline:none}
.am-card[hidden]{display:none}
.am-card-body{overflow:auto;padding:0 .75rem .6rem;display:grid;gap:.6rem;align-content:start;overscroll-behavior:contain;min-width:0}
.am-card-body>*{min-width:0}
.am-card .am-big{overflow-x:auto;overflow-y:hidden}
.am-card-foot{display:flex;align-items:center;gap:.5rem;padding:.45rem .6rem;border-top:1px solid var(--border)}
.am-card-foot span{flex:1;text-align:center;font-size:.82rem;color:var(--text-muted)}
.am-hop{min-width:var(--tap);min-height:var(--tap);border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 1.1rem/1 var(--font);cursor:pointer}
.am-hop:hover{background:var(--surface-2)}
.am-zoom{position:absolute;left:.6rem;bottom:.6rem;z-index:6;display:flex;gap:.3rem}
.am-zoom button{min-width:2.5rem;min-height:2.5rem;padding:0 .6rem;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:600 1rem/1 var(--font);cursor:pointer}
.am-zoom button:hover{background:var(--surface-2)}
.am-hint{position:absolute;left:.75rem;top:.6rem;z-index:5;margin:0;padding:.3rem .65rem;border-radius:999px;background:color-mix(in srgb,var(--surface) 86%,transparent);
  color:var(--text-muted);font-size:.8rem;pointer-events:none;transition:opacity .4s}
.am-panel{position:absolute;z-index:8;top:.6rem;right:.6rem;bottom:.6rem;width:min(23.5rem,calc(100% - 1.2rem));display:flex;flex-direction:column;
  border:1px solid var(--border-strong);border-top:5px solid var(--tone,var(--border-strong));border-radius:var(--radius);background:var(--surface);box-shadow:var(--shadow);
  transition:transform .3s cubic-bezier(.2,.8,.2,1),opacity .3s}
.am-panel[hidden]{display:none}
.am-panel-head{display:flex;align-items:flex-start;gap:.5rem;padding:.65rem .75rem .35rem}
.am-panel-head .kicker{margin:0 0 .15rem;color:var(--tone,var(--text-muted))}
.am-panel-title{margin:0;font:700 1.15rem/1.2 var(--font-display)}
.am-close{flex:none;margin-left:auto;width:2.5rem;height:2.5rem;border:0;border-radius:50%;background:none;color:var(--text);font-size:1.4rem;line-height:1;cursor:pointer}
.am-close:hover{background:var(--surface-2)}
.am-panel-body{overflow:auto;padding:0 .75rem .8rem;display:grid;gap:.7rem;align-content:start;overscroll-behavior:contain}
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
  .am-wrap{height:min(72vh,36rem)}
  .am-head .station-lede{display:none}
  .am-search{flex:1 1 100%}
  .am-zoom button{min-width:var(--tap);min-height:var(--tap)}
  .am-chip,.am-link{min-height:var(--tap)}
  .am-close{width:var(--tap);height:var(--tap)}
  .am-panel{top:auto;left:0;right:0;bottom:0;width:auto;max-height:54%;border-radius:var(--radius) var(--radius) 0 0;border-left:0;border-right:0;border-bottom:0}
  .am-zoom{top:.5rem;right:.5rem;left:auto;bottom:auto}
  .am-lod{top:.5rem;left:.4rem}
  .am-lod-range{height:6rem}
  .am-lod-auto{min-width:var(--tap);min-height:var(--tap)}
  .am-card{left:0;right:0;top:auto;bottom:0;width:auto;max-height:70%;border-radius:var(--radius) var(--radius) 0 0;border-left:0;border-right:0;border-bottom:0}
  .am-hint{top:auto;bottom:.5rem;left:.5rem}
  .am-legend-row .kicker{min-width:0}
}
@media (prefers-reduced-motion:reduce){.am-edge.is-flow{animation:none}.am-node,.am-panel{transition:none}}
`;

const famById = new Map(ALGEBRA_FAMILIES.map((f) => [f.id, f]));
const nodeById = new Map(NODES.map((n) => [n.id, n]));
const threadById = new Map(THREADS.map((t) => [t.id, t]));
const toneOf = (familyId) => `var(${(famById.get(familyId) || {}).tone || '--seam'})`;

// ---------------------------------------------------------------------------------------------------- layout
// Seven families on an ellipse, complex forms in the middle. On a tall frame the picture is transposed.
function buildLayout(tall) {
  const RX = 1150;
  const RY = 800;
  const pad = 70;
  const W = 2 * (RX + DISC + pad);
  const H = 2 * (RY + DISC + pad);
  const place = (x, y) => (tall ? { x: y, y: x } : { x, y });
  const fam = new Map();
  RING.forEach((id, k) => {
    const a = Math.PI + (k * 2 * Math.PI) / RING.length;
    fam.set(id, place(W / 2 + RX * Math.cos(a), H / 2 + RY * Math.sin(a)));
  });
  fam.set('complex', place(W / 2, H / 2));
  const node = new Map();
  for (const f of ALGEBRA_FAMILIES) {
    const c = fam.get(f.id);
    const list = NODES.filter((n) => n.family === f.id);
    const ring = list.slice(1);
    const r = ring.length >= 7 ? 232 : ring.length >= 5 ? 212 : 196;
    if (list[0]) node.set(list[0].id, { x: c.x, y: c.y + 8 });
    ring.forEach((n, i) => {
      const a = -Math.PI / 2 + Math.PI / ring.length + (i * 2 * Math.PI) / ring.length;
      node.set(n.id, { x: c.x + r * Math.cos(a), y: c.y + 8 + r * Math.sin(a) });
    });
  }
  return { W: tall ? H : W, H: tall ? W : H, fam, node };
}
// Signed distance from a point to a rounded box { x, y, hw, hh, r }: a tile, a stadium or a circle, by its numbers.
const sdf = (x, y, c) => {
  const qx = Math.abs(x - c.x) - (c.hw - c.r);
  const qy = Math.abs(y - c.y) - (c.hh - c.r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - c.r;
};
// The curved line from shape a to shape b. It starts on a's border and stops where its arrowhead's tip meets b's border.
function edgeGeom(a, b, inner, i) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const bend = (inner ? 0.1 : 0.13) * d * (i % 2 ? -1 : 1);
  const cx = (a.x + b.x) / 2 - (dy / d) * bend;
  const cy = (a.y + b.y) / 2 + (dx / d) * bend;
  const at = (t) => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y }; };
  const cross = (shape, gap, inside, outside) => {
    let lo = inside;
    let hi = outside;
    for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; const p = at(m); if (sdf(p.x, p.y, shape) < gap) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const t0 = cross(a, 1, 0, 0.5);
  const t1 = Math.max(t0 + 0.001, cross(b, ARROW + 0.5, 1, 0.5));
  const p = at(t0);
  const q = at(t1);
  const kx = (1 - t0) * (1 - t1) * a.x + (t0 * (1 - t1) + t1 * (1 - t0)) * cx + t0 * t1 * b.x;
  const ky = (1 - t0) * (1 - t1) * a.y + (t0 * (1 - t1) + t1 * (1 - t0)) * cy + t0 * t1 * b.y;
  const m = at((t0 + t1) / 2);
  return { d: `M${p.x.toFixed(1)} ${p.y.toFixed(1)}Q${kx.toFixed(1)} ${ky.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`, mx: m.x, my: m.y, p, q };
}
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
  const state = { sel: null, thread: null, morph: null, player: null, playSeq: 0, lay: null, tall: false, lod: 'far', dead: false,
    level: 0, force: null, geo: { ...GEO[0] }, inv: 1, off: new Map(), famOff: new Map(), tween: 0, placeRaf: 0, pivot: null, refly: null, card: null, cardSeq: 0, sats: null };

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

  const svg = sv('svg', { class: 'am-svg', 'aria-hidden': 'true', focusable: 'false' });
  const defs = sv('defs', null);
  for (const t of THREADS) defs.append(sv('marker', { id: `am-arrow-${t.id}`, class: 'am-arrow', viewBox: '0 0 10 10', refX: '5', refY: '5', markerWidth: '15', markerHeight: '15', markerUnits: 'userSpaceOnUse', orient: 'auto', style: `--tone:var(${t.tone})` }, sv('path', { d: 'M1 1.5L9 5L1 8.5Z' })));
  const world = sv('g', null);
  const gDiscs = sv('g', null);
  const gEdges = sv('g', null);
  const gSpokes = sv('g', null);
  world.append(gDiscs, gEdges, gSpokes);
  svg.append(defs, world);
  const html = h('div', { class: 'am-html' });
  const frame = h('div', { class: 'am-frame', id: 'algebra-frame', tabindex: '0', role: 'application', 'aria-label': 'The algebra map. Drag to pan, pinch or scroll to zoom. Tab moves through the forms, Enter opens one, plus and minus zoom, 0 shows the whole map.' }, svg, html);
  const zIn = h('button', { type: 'button', 'aria-label': 'Zoom in', title: 'Zoom in (+)' }, '+');
  const zOut = h('button', { type: 'button', 'aria-label': 'Zoom out', title: 'Zoom out (−)' }, '−');
  const zFit = h('button', { type: 'button', 'aria-label': 'Show the whole map', title: 'Show the whole map (0)' }, 'All');
  const zTidy = h('button', { type: 'button', hidden: true, 'aria-label': 'Put the forms back where they were', title: 'Put the forms back' }, 'Tidy');
  const lodName = h('span', { class: 'am-lod-name', 'aria-hidden': 'true' }, LEVELS[0]);
  const lodRange = h('input', { type: 'range', class: 'am-lod-range', id: 'algebra-lod', min: '0', max: String(LEVELS.length - 1), step: '1', value: '0', 'aria-label': 'Detail', 'aria-valuetext': LEVELS[0], 'aria-orientation': 'vertical' });
  const lodAuto = h('button', { type: 'button', class: 'am-lod-auto', id: 'algebra-lod-auto', 'aria-pressed': 'true', title: 'Let the zoom choose the detail' }, 'Auto');
  const lodBox = h('div', { class: 'am-lod', role: 'group', 'aria-label': 'Detail' }, lodName, lodRange, lodAuto);
  const card = h('section', { class: 'am-card', id: 'algebra-card', hidden: true, tabindex: '-1', role: 'group', 'aria-label': 'Flash card' });
  const hint = h('p', { class: 'am-hint' }, 'Tap a family to open it');
  const panel = h('aside', { class: 'am-panel', id: 'algebra-panel', hidden: true, 'aria-label': 'About the selection' });
  const wrap = h('div', { class: 'am-wrap' }, frame, hint, lodBox, h('div', { class: 'am-zoom', role: 'group', 'aria-label': 'Zoom' }, zIn, zOut, zFit, zTidy), card, panel);

  const stageTitle = h('h2', { id: 'algebra-stage-title' }, 'Watch the algebra');
  const whereBtn = h('button', { type: 'button', class: 'am-chip am-where', hidden: true }, 'Show on the map');
  const stageHost = h('div', { class: 'am-stage-host' });
  const stage = h('section', { class: 'am-stage', id: 'algebra-stage', 'aria-labelledby': 'algebra-stage-title' }, h('div', { class: 'am-stage-head' }, h('span', { class: 'kicker' }, 'Now playing'), stageTitle, whereBtn), stageHost);
  const gallery = h('details', { class: 'am-gallery', id: 'algebra-gallery' }, h('summary', null, `All ${MORPHS.length} derivations`));
  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const root = h('div', { class: 'am-root', 'data-lod': 'far', 'data-level': '0' }, header, legend, wrap, stage, gallery, status);
  el.append(root);

  // ---------------------------------------------------------------- the drawing
  const nodeEls = new Map();
  const discEls = new Map();
  const famEls = new Map();
  const heroEls = new Map();
  const edgeEls = [];   // { e, path, hit, label, mx, my, inner }
  const morphsOfNode = (n) => { const out = new Set(n.morphs || []); for (const e of EDGES) if (e.morph && (e.from === n.id || e.to === n.id)) out.add(e.morph); return [...out]; };

  // Each form's own hue: its direction from the middle of the map (from its family's middle, for the family in the centre).
  const hueOf = new Map();
  {
    const L = buildLayout(false);
    for (const n of NODES) {
      const p = L.node.get(n.id);
      const c = n.family === 'complex' ? L.fam.get('complex') : { x: L.W / 2, y: L.H / 2 };
      hueOf.set(n.id, Math.round(((Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI + 360) % 360));
    }
  }
  const famVar = (familyId) => toneOf(familyId);
  const nodeTone = (id) => `--fam:${famVar(nodeById.get(id).family)};--hue:${hueOf.get(id)}`;
  for (const f of ALGEBRA_FAMILIES) {
    const disc = sv('circle', { class: 'am-disc', r: DISC, 'data-family': f.id, style: `--tone:${toneOf(f.id)}` });
    discEls.set(f.id, disc);
    gDiscs.append(disc);
    const pill = h('div', { class: 'am-fam', 'data-family': f.id, style: `--tone:${toneOf(f.id)}` }, f.name);
    famEls.set(f.id, pill);
    const heroTex = h('div', { class: 'am-hero-tex' });
    kx(heroTex, f.hero);
    const hero = h('div', { class: 'am-hero', style: `--tone:${toneOf(f.id)}` }, heroTex, h('div', { class: 'am-hero-name' }, f.name), h('div', { class: 'am-hero-n' }, `${NODES.filter((n) => n.family === f.id).length} forms`));
    heroEls.set(f.id, hero);
    html.append(hero, pill);
  }
  EDGES.forEach((e, i) => {
    const t = threadById.get(e.thread);
    const inner = nodeById.get(e.from).family === nodeById.get(e.to).family;
    const path = sv('path', { class: 'am-edge', 'data-thread': e.thread, 'data-inner': inner ? 'true' : 'false', style: `--tone:var(${t.tone})`, 'stroke-dasharray': t.dash || null, 'marker-end': `url(#am-arrow-${e.thread})` });
    const hit = sv('path', { class: 'am-hit', 'data-edge': String(i) });
    const grad = sv('linearGradient', { id: `am-grad-${i}`, gradientUnits: 'userSpaceOnUse' }, sv('stop', { class: 'am-stop', offset: '0', style: nodeTone(e.from) }), sv('stop', { class: 'am-stop', offset: '1', style: nodeTone(e.to) }));
    defs.append(grad);
    gEdges.append(path, hit);
    edgeEls.push({ e, i, path, hit, grad, label: null, mx: 0, my: 0, inner });
  });
  for (const n of NODES) {
    const t = h('span', { class: 'am-node-tex' });
    kx(t, SHORT[n.id] || n.tex);
    const b = h('button', { type: 'button', class: `am-node${morphsOfNode(n).length ? ' has-morph' : ''}`, id: `algebra-node-${n.id}`, 'data-node': n.id, style: nodeTone(n.id), 'aria-label': `${n.name}, ${famById.get(n.family).name}` }, t, h('span', { class: 'am-node-name' }, n.name), h('span', { class: 'am-node-brief', 'aria-hidden': 'true' }, briefOf(n.name)));
    b.addEventListener('click', (ev) => { if (ev.detail === 0) selectNode(n.id, { fly: true }); });   // keyboard; pointers go through the viewport
    b.addEventListener('focus', () => { if (state.lod === 'far' && document.activeElement === b && b.matches(':focus-visible')) selectFamily(n.family, { quiet: true }); });
    nodeEls.set(n.id, b);
    html.append(b);
  }
  function fitNodeTex() {
    for (const b of nodeEls.values()) {
      const t = b.firstChild;
      t.style.transform = '';
      const w = t.scrollWidth || t.offsetWidth;
      const room = state.geo.w - (state.level >= 2 ? 30 : 22);
      if (w > room) t.style.transform = `scale(${Math.max(0.45, room / w).toFixed(3)})`;
    }
  }
  // Where things are now: the layout, plus what the reader dragged, spread by the level's factor.
  const famPos = (id) => { const c = state.lay.fam.get(id); const o = state.famOff.get(id); const k = state.geo.s; return { x: (c.x + (o ? o.dx : 0)) * k, y: (c.y + (o ? o.dy : 0)) * k }; };
  const nodePos = (id) => {
    const p = state.lay.node.get(id);
    const o = state.off.get(id);
    const fo = state.famOff.get(nodeById.get(id).family);
    const k = state.geo.s;
    return { x: (p.x + (o ? o.dx : 0) + (fo ? fo.dx : 0)) * k, y: (p.y + (o ? o.dy : 0) + (fo ? fo.dy : 0)) * k };
  };
  const scaleOf = (id) => {
    const sel = state.sel;
    if (sel && sel.kind === 'node' && sel.id === id) return 1.1 * state.inv;
    if (state.lod === 'far' && sel && sel.kind === 'edge' && (edgeEls[sel.id].e.from === id || edgeEls[sel.id].e.to === id)) return 2.1 * state.inv;
    return state.inv;
  };
  const shapeOf = (id) => { const p = nodePos(id); const g = state.geo; const k = scaleOf(id); return { x: p.x, y: p.y, hw: (g.w / 2) * k, hh: (g.h / 2) * k, r: g.r * k }; };
  const disc = () => DISC * state.geo.s;
  function place() {
    state.placeRaf = 0;
    if (state.dead || !state.lay) return;
    const R = disc();
    for (const f of ALGEBRA_FAMILIES) {
      const c = famPos(f.id);
      const dEl = discEls.get(f.id);
      dEl.setAttribute('cx', c.x);
      dEl.setAttribute('cy', c.y);
      dEl.setAttribute('r', R);
      famEls.get(f.id).style.left = `${c.x}px`;
      famEls.get(f.id).style.top = `${c.y - R}px`;
      heroEls.get(f.id).style.left = `${c.x}px`;
      heroEls.get(f.id).style.top = `${c.y}px`;
    }
    const shapes = new Map();
    for (const n of NODES) { const sh = shapeOf(n.id); shapes.set(n.id, sh); const b = nodeEls.get(n.id); b.style.left = `${sh.x}px`; b.style.top = `${sh.y}px`; }
    for (const ed of edgeEls) {
      const g = edgeGeom(shapes.get(ed.e.from), shapes.get(ed.e.to), ed.inner, ed.i);
      ed.path.setAttribute('d', g.d);
      ed.hit.setAttribute('d', g.d);
      ed.grad.setAttribute('x1', g.p.x.toFixed(1));
      ed.grad.setAttribute('y1', g.p.y.toFixed(1));
      ed.grad.setAttribute('x2', g.q.x.toFixed(1));
      ed.grad.setAttribute('y2', g.q.y.toFixed(1));
      ed.mx = g.mx;
      ed.my = g.my;
      if (ed.label) { ed.label.style.left = `${g.mx}px`; ed.label.style.top = `${g.my}px`; }
    }
    if (state.sats && state.level === 3) placeSats(shapes);
  }
  const schedulePlace = () => { if (!state.placeRaf) state.placeRaf = requestAnimationFrame(place); };

  // ---------------------------------------------------------------- the smaller parts of a form (level 3)
  const KIND = { identity: ['=', 'Identity'], morph: ['▶', 'Derivation'], step: ['↦', 'Step'], concept: ['◎', 'Concept'] };
  const plainText = (str) => String(str || '').replace(/\$[^$]*\$/g, ' ').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  function refTitle(ref) {
    const [kind, rest] = ref.split(':');
    const [id, n] = rest.split('/');
    const row = safe(() => get(kind === 'proc' ? 'procedure' : kind, id), null);
    const name = row ? plainText(row.short || row.title || row.name || id) : id;
    return kind === 'proc' ? `${name}: step ${n}` : kind === 'problem' ? `Problem ${id}: step ${n}` : name;
  }
  function itemsOf(n) {
    const out = [];
    (n.identities || []).forEach((idn, i) => out.push({ kind: 'identity', title: plainText(idn.note) || `Identity ${i + 1}`, tex: idn.tex, note: idn.note }));
    const seen = new Set();
    for (const id of morphsOfNode(n)) { const m = getMorph(id); if (m) { seen.add(id); out.push({ kind: 'morph', title: m.title, morph: id, note: m.blurb }); } }
    for (const [ref, link] of Object.entries(MORPH_LINKS)) {
      if (link.node !== n.id || ref.startsWith('concept:')) continue;
      out.push({ kind: 'step', title: refTitle(ref), ref, morph: link.morph, step: link.step, note: link.caption });
    }
    for (const id of n.concepts || []) {
      const c = safe(() => get('concept', id), null);
      if (!c) continue;
      const ref = `concept:${id}`;
      const link = MORPH_LINKS[ref];
      const f = (c.focus || []).includes(focus) || focus === 'all' ? focus : 'all';
      out.push({ kind: 'concept', title: plainText(c.title || c.short), ref, morph: link && link.morph, step: link && link.step, note: c.summary || c.blurb || (link && link.caption), href: `#${f}/mindmap-${id}` });
    }
    return out.slice(0, 12);
  }
  // Built the first time level 3 is reached: one small circle per part, and a spoke to it.
  function ensureSats() {
    if (state.sats) return;
    state.sats = [];
    for (const n of NODES) {
      const items = itemsOf(n);
      items.forEach((it, j) => {
        const hue = (hueOf.get(n.id) + Math.round((j - (items.length - 1) / 2) * 16) + 360) % 360;
        const tone = `--fam:${famVar(n.family)};--hue:${hue}`;
        const el = h('button', { type: 'button', class: 'am-sat', 'data-sat': String(state.sats.length), style: tone, 'aria-label': `${KIND[it.kind][1]}: ${it.title}, in ${n.name}`, title: it.title }, h('b', { 'aria-hidden': 'true' }, KIND[it.kind][0]), h('span', { 'aria-hidden': 'true' }, it.title));
        const k = state.sats.length;
        el.addEventListener('click', (ev) => { if (ev.detail === 0) openCard(k); });
        const spoke = sv('line', { class: 'am-spoke', style: tone });
        gSpokes.append(spoke);
        html.append(el);
        state.sats.push({ node: n.id, j, count: items.length, item: it, el, spoke, tone, x: 0, y: 0 });
      });
    }
  }
  function placeSats(shapes) {
    const g = GEO[3];
    const ring = g.w / 2 + SAT_GAP + SAT_R;
    const rot = new Map();
    const pick = (id, count) => {
      if (rot.has(id)) return rot.get(id);
      const c = shapes.get(id);
      const dirs = [];
      for (const ed of edgeEls) { const o = ed.e.from === id ? ed.e.to : ed.e.to === id ? ed.e.from : null; if (o) { const q = shapes.get(o); dirs.push(Math.atan2(q.y - c.y, q.x - c.x)); } }
      let best = 0;
      let bestScore = -1;
      const stepA = (2 * Math.PI) / count;
      for (let k = 0; k < 8; k++) {
        const r0 = -Math.PI / 2 + (k * stepA) / 8;
        let score = Infinity;
        for (let j = 0; j < count; j++) for (const dir of dirs) { let a = Math.abs(r0 + j * stepA - dir) % (2 * Math.PI); if (a > Math.PI) a = 2 * Math.PI - a; score = Math.min(score, a); }
        if (score > bestScore) { bestScore = score; best = r0; }
      }
      rot.set(id, best);
      return best;
    };
    for (const sat of state.sats) {
      const c = shapes.get(sat.node);
      const a = pick(sat.node, sat.count) + (sat.j * 2 * Math.PI) / sat.count;
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      sat.x = c.x + ring * ux;
      sat.y = c.y + ring * uy;
      sat.el.style.left = `${sat.x.toFixed(1)}px`;
      sat.el.style.top = `${sat.y.toFixed(1)}px`;
      sat.spoke.setAttribute('x1', (c.x + (c.r + 1) * ux).toFixed(1));
      sat.spoke.setAttribute('y1', (c.y + (c.r + 1) * uy).toFixed(1));
      sat.spoke.setAttribute('x2', (c.x + (ring - SAT_R) * ux).toFixed(1));
      sat.spoke.setAttribute('y2', (c.y + (ring - SAT_R) * uy).toFixed(1));
    }
  }

  // ---------------------------------------------------------------- detail levels
  const applyGeo = () => { const g = state.geo; html.style.setProperty('--nw', `${g.w.toFixed(1)}px`); html.style.setProperty('--nh', `${g.h.toFixed(1)}px`); html.style.setProperty('--nr', `${g.r.toFixed(1)}px`); };
  applyGeo();
  // Move the geometry to new numbers, keeping the point under the pivot (the pointer, else the middle) where it is.
  function geoTo(next) {
    const f = next.s / state.geo.s;
    Object.assign(state.geo, next);
    if (f !== 1) {
      const pv = state.pivot && performance.now() - state.pivot.t < 1500 ? state.pivot : null;
      if (pv) vp.rescale(f, pv.x, pv.y); else vp.rescale(f);
    }
    vp.setContent(state.lay.W * state.geo.s, state.lay.H * state.geo.s);
    applyGeo();
    place();
  }
  function setLevel(level) {
    if (level === state.level) return;
    state.level = level;
    root.dataset.level = String(level);
    const lod = level === 0 ? 'far' : 'near';
    if (lod !== state.lod) { state.lod = lod; root.dataset.lod = lod; }
    hint.textContent = level === 0 ? 'Tap a family to open it' : level === 3 ? 'Tap a small circle for its card. Drag a form to move it.' : 'Tap a form, or a line. Drag a form to move it.';
    lodRange.value = String(level);
    lodRange.setAttribute('aria-valuetext', LEVELS[level]);
    lodName.textContent = LEVELS[level];
    for (const ed of edgeEls) ed.path.style.stroke = level >= 2 ? `url(#am-grad-${ed.i})` : '';
    if (level === 3) ensureSats();
    if (state.tween) cancelAnimationFrame(state.tween);
    state.tween = 0;
    const from = { ...state.geo };
    const to = GEO[level];
    const done = () => { fitNodeTex(); const again = state.refly; state.refly = null; if (again && performance.now() - again.t < 1200) again.fn(); };
    if (reduced()) { geoTo(to); done(); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / 340, 0, 1);
      const e = t * t * (3 - 2 * t);
      geoTo({ s: from.s + (to.s - from.s) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e, r: from.r + (to.r - from.r) * e });
      if (t < 1 && !state.dead) state.tween = requestAnimationFrame(step); else { state.tween = 0; done(); }
    };
    state.tween = requestAnimationFrame(step);
  }
  // From the zoom (or the slider) to a level, and to how much a form must grow to stay readable when forced small.
  function syncLevel(v) {
    const auto = v.k < AUTO_K[0] ? 0 : v.k < AUTO_K[1] ? 1 : v.k < AUTO_K[2] ? 2 : 3;
    setLevel(state.force == null ? auto : state.force);
    const inv = state.force != null && state.level >= 1 ? clamp(26 / (v.k * state.geo.h), 1, 6) : 1;
    if (Math.abs(inv - state.inv) > 0.02 * state.inv) {
      state.inv = inv;
      html.style.setProperty('--inv', inv.toFixed(3));
      root.toggleAttribute('data-brief', inv > 1.5);
      schedulePlace();
    }
  }
  // Remember a flight, so it can be flown again once the level it lands on has settled.
  const flyTo = (fn) => { state.refly = { fn, t: performance.now() }; fn(); };

  // ---------------------------------------------------------------- viewport
  const vp = createViewport(frame, world, {
    reduced, maxK: 3.4,
    onChange(v) {
      html.style.transform = `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px) scale(${v.k.toFixed(4)})`;
      syncLevel(v);
    },
    onGrab(target) {
      if (!(target instanceof Element) || state.lod === 'far') return null;
      const n = target.closest('[data-node]');
      const f = n ? null : target.closest('.am-fam');
      if (!n && !f) return null;
      const map = n ? state.off : state.famOff;
      const id = n ? n.dataset.node : f.dataset.family;
      const start = map.get(id) || { dx: 0, dy: 0 };
      return {
        move(dx, dy) { const k = vp.get().k * state.geo.s; map.set(id, { dx: start.dx + dx / k, dy: start.dy + dy / k }); root.classList.add('is-moving'); hint.style.opacity = '0'; schedulePlace(); },
        end() { root.classList.remove('is-moving'); savePos(); },
      };
    },
    onTap(target, ev) {
      if (!(target instanceof Element)) return;
      hint.style.opacity = '0';
      const sat = target.closest('[data-sat]');
      if (sat) return openCard(Number(sat.dataset.sat));
      const n = target.closest('[data-node]');
      if (n && state.lod !== 'far') return selectNode(n.dataset.node, { fly: true });
      const ed = target.closest('[data-edge]');
      if (ed && state.lod !== 'far') return selectEdge(Number(ed.dataset.edge));
      const f = target.closest('[data-family]');
      if (f) return selectFamily(f.dataset.family);
      // A tap that landed on a line or a gap: the disc under the finger still counts.
      if (ev && Number.isFinite(ev.clientX)) {
        const r = frame.getBoundingClientRect();
        const v = vp.get();
        const wx = (ev.clientX - r.left - v.x) / v.k;
        const wy = (ev.clientY - r.top - v.y) / v.k;
        for (const id of state.lay.fam.keys()) { const c = famPos(id); if (Math.hypot(wx - c.x, wy - c.y) > disc()) continue; if (!(state.sel && state.sel.kind === 'family' && state.sel.id === id) || state.lod === 'far') selectFamily(id); return null; }
      }
      return null;
    },
  });
  const inset = () => {
    const l = isPhone() ? 0 : lodBox.offsetWidth + 14;   // the Detail slider sits over the left edge
    if (panel.hidden) return { l, t: 0, r: 0, b: 0 };
    return isPhone() ? { l: 0, t: 0, r: 0, b: Math.min(panel.offsetHeight, frame.clientHeight * 0.54) } : { l, t: 0, r: panel.offsetWidth + 12, b: 0 };
  };
  const fitAll = (animate = true) => vp.fit({ x: 0, y: 0, w: state.lay.W * state.geo.s, h: state.lay.H * state.geo.s }, { inset: inset(), pad: 8, maxK: 1, animate });
  function relayout() {
    const tall = frame.clientHeight > frame.clientWidth * 1.05;
    if (state.lay && tall === state.tall) return false;
    state.tall = tall;
    state.lay = buildLayout(tall);
    loadPos();
    vp.setContent(state.lay.W * state.geo.s, state.lay.H * state.geo.s);
    place();
    return true;
  }
  // What the reader dragged, kept per orientation of the map.
  function loadPos() {
    state.off.clear();
    state.famOff.clear();
    try {
      const all = JSON.parse(localStorage.getItem(POS_KEY) || '{}');
      const mine = all[state.tall ? 'tall' : 'wide'] || {};
      for (const [id, o] of Object.entries(mine.n || {})) if (nodeById.has(id) && Number.isFinite(o[0]) && Number.isFinite(o[1])) state.off.set(id, { dx: o[0], dy: o[1] });
      for (const [id, o] of Object.entries(mine.f || {})) if (famById.has(id) && Number.isFinite(o[0]) && Number.isFinite(o[1])) state.famOff.set(id, { dx: o[0], dy: o[1] });
    } catch { /* nothing saved */ }
    zTidy.hidden = !(state.off.size || state.famOff.size);
  }
  function savePos() {
    zTidy.hidden = !(state.off.size || state.famOff.size);
    try {
      const all = JSON.parse(localStorage.getItem(POS_KEY) || '{}');
      const pack = (m) => Object.fromEntries([...m].map(([id, o]) => [id, [Math.round(o.dx), Math.round(o.dy)]]));
      all[state.tall ? 'tall' : 'wide'] = { n: pack(state.off), f: pack(state.famOff) };
      localStorage.setItem(POS_KEY, JSON.stringify(all));
    } catch { /* private mode */ }
  }

  // ---------------------------------------------------------------- highlighting
  function paint() {
    const sel = state.sel;
    const lit = new Set();      // edge indices
    const nodesOn = new Set();
    let any = false;
    if (state.thread) { any = true; for (const ed of edgeEls) if (ed.e.thread === state.thread) { lit.add(ed.i); nodesOn.add(ed.e.from); nodesOn.add(ed.e.to); } }
    if (sel && sel.kind === 'node') { any = true; nodesOn.add(sel.id); for (const ed of edgeEls) if ((ed.e.from === sel.id || ed.e.to === sel.id) && (!state.thread || ed.e.thread === state.thread)) { lit.add(ed.i); nodesOn.add(ed.e.from); nodesOn.add(ed.e.to); } }
    if (sel && sel.kind === 'edge') { any = true; const ed = edgeEls[sel.id]; lit.clear(); lit.add(ed.i); nodesOn.add(ed.e.from); nodesOn.add(ed.e.to); }
    if (sel && sel.kind === 'family') {
      any = true;
      for (const n of NODES) if (n.family === sel.id) nodesOn.add(n.id);
      for (const ed of edgeEls) if ((nodeById.get(ed.e.from).family === sel.id || nodeById.get(ed.e.to).family === sel.id) && (!state.thread || ed.e.thread === state.thread)) { lit.add(ed.i); nodesOn.add(ed.e.from); nodesOn.add(ed.e.to); }
    }
    const famOn = new Set([...nodesOn].map((id) => nodeById.get(id).family));
    for (const [id, b] of nodeEls) {
      b.classList.toggle('is-dim', any && !nodesOn.has(id));
      b.classList.toggle('is-sel', !!sel && sel.kind === 'node' && sel.id === id);
      b.classList.toggle('is-end', !!sel && sel.kind === 'edge' && (edgeEls[sel.id].e.from === id || edgeEls[sel.id].e.to === id));
      b.classList.toggle('is-near', any && nodesOn.has(id) && !(sel && sel.kind === 'node' && sel.id === id));
    }
    for (const ed of edgeEls) {
      const on = lit.has(ed.i);
      ed.path.classList.toggle('is-lit', on);
      ed.path.classList.toggle('is-dim', any && !on);
      ed.path.classList.toggle('is-flow', on && !!threadById.get(ed.e.thread).dash && !reduced() && lit.size <= 40);
      const want = on && (lit.size <= 14 || (sel && sel.kind === 'edge'));
      if (want && !ed.label) {
        ed.label = h('div', { class: 'am-elabel', style: `--tone:var(${threadById.get(ed.e.thread).tone});left:${ed.mx}px;top:${ed.my}px` });
        mini(ed.label, ed.e.op);
        html.append(ed.label);
      } else if (!want && ed.label) { ed.label.remove(); ed.label = null; }
      if (ed.label) ed.label.classList.toggle('is-key', !!sel && sel.kind === 'edge' && sel.id === ed.i);
    }
    for (const f of ALGEBRA_FAMILIES) {
      const on = !any || famOn.has(f.id);
      discEls.get(f.id).classList.toggle('is-on', !!sel && ((sel.kind === 'family' && sel.id === f.id) || (sel.kind === 'node' && nodeById.get(sel.id).family === f.id)));
      discEls.get(f.id).style.opacity = on ? '' : '0.45';
      heroEls.get(f.id).classList.toggle('is-dim', !on);
      famEls.get(f.id).classList.toggle('is-dim', !on);
      famChips.get(f.id).setAttribute('aria-pressed', sel && sel.kind === 'family' && sel.id === f.id ? 'true' : 'false');
    }
    for (const [id, b] of threadChips) b.setAttribute('aria-pressed', state.thread === id ? 'true' : 'false');
    schedulePlace();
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
      const back = s && s.kind === 'node' ? nodeEls.get(s.id) : s && s.kind === 'family' ? famChips.get(s.id) : state.thread ? threadChips.get(state.thread) : null;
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
    const places = (n.stations || []).map((s) => h('a', { class: 'am-link', href: focusStations.has(s.id) ? href(s.id) : `#all/${s.id}` }, s.label));
    openPanel(tone, famById.get(n.family).name, n.name, [big, blurb, section('Identities', idents), section('Operations from here', moves), section('Derivations that build it', builds), section('In the mind map', h('div', { class: 'am-links' }, concepts)), section('Places', h('div', { class: 'am-links' }, places))].filter(Boolean));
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

  // ---------------------------------------------------------------- selecting
  function setRoute(token) {
    const want = `#${focus}/${token ? `algebra-${token}` : 'algebra'}`;
    try { if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
  }
  const routeNow = () => {
    const s = state.sel;
    // The derivation on the stage stays in the address when it belongs to the form: its home, one it lists, or a move from it.
    if (s && s.kind === 'node') return state.morph && (morphHome(state.morph) === s.id || morphsOfNode(nodeById.get(s.id)).includes(state.morph)) ? `${s.id}.${state.morph}` : s.id;
    if (s && s.kind === 'family') return s.id;
    if (s && s.kind === 'edge') { const e = edgeEls[s.id].e; return e.morph ? `${e.from}.${e.morph}` : e.from; }
    if (state.thread) return `thread.${state.thread}`;
    return state.morph && state.morph !== 'solve-linear' ? `morph.${state.morph}` : '';
  };
  const morphHome = (id) => { const m = getMorph(id); return m ? m.node : null; };
  function selectNode(id, { fly = true, quiet = false } = {}) {
    const n = nodeById.get(id);
    if (!n) return;
    state.sel = { kind: 'node', id };
    nodePanel(n);
    paint();
    if (fly) flyTo(() => { const p = nodePos(id); const lo = isPhone() ? 0.6 : 0.82; vp.centerOn(p.x, p.y, { k: Math.max(lo, vp.get().k), inset: inset(), animate: true }); });
    if (!quiet) { cue('open'); status.textContent = `${n.name}, in ${famById.get(n.family).name}.`; }
    setRoute(routeNow());
  }
  function selectFamily(id, { quiet = false } = {}) {
    const f = famById.get(id);
    if (!f) return;
    state.sel = { kind: 'family', id };
    if (isPhone()) panel.hidden = true; else familyPanel(f);   // on a phone the family itself is the picture
    paint();
    flyTo(() => { const c = famPos(id); const R = disc(); vp.fit({ x: c.x - R - 20, y: c.y - R - 34, w: 2 * R + 40, h: 2 * R + 60 }, { inset: inset(), pad: 6, maxK: state.force == null ? 1.05 : 3, minK: state.force == null ? LOD_FAR + 0.03 : 0, animate: true }); });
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
    state.sel = { kind: 'edge', id: i };
    edgePanel(ed);
    paint();
    flyTo(() => {
      const a = nodePos(ed.e.from);
      const b = nodePos(ed.e.to);
      const box = { x: Math.min(a.x, b.x) - NODE_W, y: Math.min(a.y, b.y) - NODE_H, w: Math.abs(a.x - b.x) + 2 * NODE_W, h: Math.abs(a.y - b.y) + 2 * NODE_H };
      vp.fit(box, { inset: inset(), pad: 14, maxK: Math.max(1.05, Math.min(vp.get().k, 3)), animate: true });
    });
    status.textContent = `${nodeById.get(ed.e.from).name} to ${nodeById.get(ed.e.to).name}.`;
    if (ed.e.morph && autoplay) play(ed.e.morph, ed.e.step || 0, { scroll: isPhone(), auto: !ed.e.step });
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

  // ---------------------------------------------------------------- flash cards
  function closeCard(refocus) {
    const c = state.card;
    state.cardSeq++;
    if (!c) return;
    for (const d of c.live) { try { d.destroy(); } catch { /* already gone */ } }
    state.sats[c.k].el.classList.remove('is-on');
    state.card = null;
    card.hidden = true;
    card.replaceChildren();
    if (refocus) { try { state.sats[c.k].el.focus({ preventScroll: true }); } catch { /* nothing to focus */ } }
  }
  function openCard(k, { fly: doFly = true } = {}) {
    ensureSats();
    const sat = state.sats[k];
    if (!sat) return;
    closeCard(false);
    const seq = state.cardSeq;
    const it = sat.item;
    const n = nodeById.get(sat.node);
    const live = [];
    state.card = { k, live };
    sat.el.classList.add('is-on');
    card.setAttribute('style', sat.tone);
    const close = h('button', { type: 'button', class: 'am-close', 'aria-label': 'Close the card' }, '×');
    close.addEventListener('click', () => closeCard(true));
    const title = rich(h('h3', { class: 'am-panel-title' }), it.kind === 'identity' ? `Identity ${sat.j + 1}` : it.title);
    const body = h('div', { class: 'am-card-body' });
    if (it.tex) body.append(h('div', { class: 'am-big' }, texBox(it.tex)));
    if (it.note) body.append(rich(h('p', null), String(it.note)));
    const momentHost = it.ref && MOMENTS[it.ref] ? h('div', null) : null;
    const morphHost = it.morph && getMorph(it.morph) ? h('div', null) : null;
    if (momentHost) body.append(momentHost);
    if (morphHost) body.append(morphHost);
    if (it.href) body.append(h('div', { class: 'am-links' }, h('a', { class: 'am-link', href: it.href }, 'Open in the mind map')));
    const prev = h('button', { type: 'button', class: 'am-hop', 'aria-label': 'Previous card' }, '←');
    const next = h('button', { type: 'button', class: 'am-hop', 'aria-label': 'Next card' }, '→');
    const total = state.sats.length;
    prev.addEventListener('click', () => openCard((k - 1 + total) % total));
    next.addEventListener('click', () => openCard((k + 1) % total));
    card.replaceChildren(
      h('div', { class: 'am-panel-head' }, h('div', null, h('p', { class: 'kicker' }, `${KIND[it.kind][1]} · ${n.name}`), title), close),
      body,
      h('div', { class: 'am-card-foot' }, prev, h('span', null, `${sat.j + 1} of ${sat.count} in this form`), next));
    card.hidden = false;
    if (momentHost) import('../motion/index.js').then((m) => m.mountMoment(momentHost, it.ref, { compact: true })).then((p) => { if (seq !== state.cardSeq || state.dead) p.destroy(); else live.push(p); }).catch(() => {});
    if (morphHost) mountMorph(morphHost, it.morph, { step: it.step || undefined, compact: true, autoplay: !momentHost && !reduced() }).then((p) => { if (seq !== state.cardSeq || state.dead) p.destroy(); else live.push(p); }).catch(() => {});
    if (doFly) {
      if (state.force == null && state.level < 3) vp.set({ k: Math.max(vp.get().k, AUTO_K[2] + 0.1) });
      flyTo(() => { const p = nodePos(sat.node); const phone = isPhone(); vp.centerOn(p.x, p.y, { k: vp.get().k, inset: phone ? { l: 0, t: 0, r: 0, b: frame.clientHeight * 0.6 } : { l: Math.min(card.offsetWidth + 60, frame.clientWidth * 0.6), t: 0, r: 0, b: 0 }, animate: true }); });
    }
    status.textContent = `${KIND[it.kind][1]}: ${it.title}. Card ${sat.j + 1} of ${sat.count} in ${n.name}.`;
    cue('open');
    try { card.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  }
  card.addEventListener('keydown', (e) => {
    if (!state.card || (e.target instanceof Element && e.target.closest('.mo, .mom, input, textarea'))) { if (e.key === 'Escape' && state.card) { closeCard(true); e.preventDefault(); } return; }
    const total = state.sats.length;
    if (e.key === 'ArrowRight') openCard((state.card.k + 1) % total);
    else if (e.key === 'ArrowLeft') openCard((state.card.k - 1 + total) % total);
    else if (e.key === 'Escape') closeCard(true);
    else return;
    e.preventDefault();
  });

  // ---------------------------------------------------------------- the detail slider, tidy
  frame.addEventListener('pointermove', (e) => { const r = frame.getBoundingClientRect(); state.pivot = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; });
  frame.addEventListener('wheel', (e) => { const r = frame.getBoundingClientRect(); state.pivot = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; }, { passive: true });
  const setForce = (level) => {
    state.force = level;
    state.pivot = null;
    lodAuto.setAttribute('aria-pressed', level == null ? 'true' : 'false');
    syncLevel(vp.get());
    status.textContent = level == null ? 'Detail follows the zoom.' : `Detail: ${LEVELS[level]}.`;
  };
  lodRange.addEventListener('input', () => setForce(Number(lodRange.value)));
  lodAuto.addEventListener('click', () => setForce(state.force == null ? state.level : null));
  zTidy.addEventListener('click', () => { state.off.clear(); state.famOff.clear(); savePos(); place(); });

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
    else { selectNode(morphHome(hit.id), { fly: true }); play(hit.id, 0, { scroll: true }); }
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
  zIn.addEventListener('click', () => vp.zoomBy(1.35));
  zOut.addEventListener('click', () => vp.zoomBy(1 / 1.35));
  zFit.addEventListener('click', () => clearSel(true));
  frame.addEventListener('keydown', (e) => {
    if (e.target !== frame && !(e.target instanceof Element && e.target.closest('.am-node'))) return;
    if (e.key === '+' || e.key === '=') vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') vp.zoomBy(1 / 1.35);
    else if (e.key === '0') clearSel(true);
    else if (e.key === 'Escape') clearSel(false);
    else if (e.target === frame && e.key.startsWith('Arrow')) vp.panBy(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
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
      const changed = relayout();
      vp.setContent(state.lay.W * state.geo.s, state.lay.H * state.geo.s);
      if (changed || !state.sel) { if (!state.sel && !state.thread) fitAll(false); else if (state.sel && state.sel.kind === 'node') { const p = nodePos(state.sel.id); vp.centerOn(p.x, p.y, { inset: inset() }); } }
    });
    ro.observe(frame);
  } catch { /* no ResizeObserver */ }

  // ---------------------------------------------------------------- first paint and the route
  relayout();
  lastSize = `${frame.clientWidth}x${frame.clientHeight}`;
  fitAll(false);
  paint();
  const fitTex = () => { if (!state.dead) fitNodeTex(); };
  fitTex();
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTex); } catch { /* no font loading API */ }

  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
  const [first, second, third] = token.split('.');
  let startMorph = 'solve-linear';
  let startStep = 0;
  if (first === 'thread' && threadById.has(second)) selectThread(second);
  else if (first === 'morph' && getMorph(second)) { startMorph = second; startStep = Number(third) || 0; selectNode(morphHome(second), { fly: true, quiet: true }); }
  else if (nodeById.has(first)) {
    selectNode(first, { fly: true, quiet: true });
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
    if (state.tween) cancelAnimationFrame(state.tween);
    if (state.placeRaf) cancelAnimationFrame(state.placeRaf);
    if (ro) ro.disconnect();
    vp.destroy();
    root.remove();
    for (const fn of off) fn();
  };
}
