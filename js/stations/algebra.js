// js/stations/algebra.js — station "The Algebra Map": every algebraic form of the course as one linked map.
// Owner: the algebra agent. Data: ../data/algebra/index.js (forms, operations, threads) and ../data/morph-links.js
// (the colour families). The moving algebra is ../morph/ (mountMorph).
//
// Three layers, one drawing. Far out: eight families, each a tinted disc. Closer: the forms inside a family and the
// operations (edges) between them. Open a form: its identities, its operations and the derivations that build it,
// in the side panel (a bottom sheet on a phone). Choosing an operation or a derivation plays it on the stage under
// the map. Picking a thread lights that kind of edge everywhere.
//
// Two arrangements of the same map. The wheel: seven families round one. The Mandelbrot set: the complex forms in the
// cardioid, the other families on its seven largest bulbs, each family's forms on that bulb's own bulbs, each form's
// parts on the next bulbs down, and the steps of a part on the bulbs after that. Either can be shown flat or in 3D.
//
// Detail has five levels: 0 families, 1 forms as tiles, 2 rounder shapes, 3 circles ringed by their smaller parts
// (identities, derivations, concepts, tricks, procedures, problems), 4 the parts opened into their steps. On the wheel
// the zoom picks one level for the whole map; on the set every form picks its own from how big its bulb is on screen.
// The Detail slider forces one level everywhere. A part or a step opens as a flash card with its moving algebra and
// picture; the arrows hop card to card and a breadcrumb says where you are.
// Forms and family names can be dragged. Lines end exactly on the border of the shape they reach.
//
// Shared pieces live in ../map/: mandelbrot.js (the set's geometry), project.js (flat and 3D projection, curves that
// stay smooth at any zoom, camera flights), levels.js (detail from size on screen), edges.js (line trimming, label
// placing), layouts.js (rings and chains), parts.js (the tree form -> parts -> steps). tools/check-map.mjs checks them.
//
// Routes: #<focus>/algebra · algebra-<node> · algebra-<node>.<morph> · algebra-<family> · algebra-thread.<thread> ·
//         algebra-morph.<morph>[.<step>]
import { h, sv, addStyle, rich, safe } from '../core/rich.js';
import { tex, texToHtml } from '../core/katex.js';
import { cue } from '../core/sound.js';
import { createViewport } from '../mindmap/viewport.js';
import { ALGEBRA_FAMILIES } from '../data/morph-links.js';
import { MOMENTS } from '../data/moments.js';
import { NODES, EDGES, THREADS } from '../data/algebra/index.js';
import { MORPHS, getMorph, mountMorph } from '../morph/index.js';
import { get } from '../data/index.js';
import { TAU, cardioid, subBulb, fractions, walkBulbs, arrange } from '../map/mandelbrot.js';
import { projector, ringD, circleD, flightAt } from '../map/project.js';
import { levelFromScale, approach, geoAt, reach, fitScale } from '../map/levels.js';
import { edgeGeom, labelSpot } from '../map/edges.js';
import { ringRadius, bestRotation, chainSlot } from '../map/layouts.js';
import { partsOf, stepsOf, morphsOfNode, plainText } from '../map/parts.js';

const PHONE = '(max-width: 47.99rem)';
const DISC = 330;
const NODE_W = 170;
const NODE_H = 86;
const LOD_FAR = 0.47;
// The shape of a form at each detail level: w, h and corner radius r. On the set a form that is still small is a dot.
const GEO = [
  { w: NODE_W, h: NODE_H, r: 22 },
  { w: NODE_W, h: NODE_H, r: 22 },
  { w: 156, h: 104, r: 52 },
  { w: 122, h: 122, r: 61 },
];
const GEO_M = [GEO[3], GEO[1], GEO[2], GEO[3]];
const GEO_S = [1, 1, 1.3, 2.3, 3.1];      // how far the wheel spreads at each level
const LEVELS = ['Families', 'Forms', 'Round', 'Parts', 'Steps'];
const AUTO_K = [LOD_FAR, 1.25, 1.9];      // a form's own scale at which it becomes a tile, a round shape, a circle with parts
const STEP_K = 2.9;                       // on the wheel: the zoom at which parts open into steps
const OPEN_RHO = 80;                      // on the set: the radius on screen at which a part opens into steps
const REACH1 = reach(GEO[1]);
const WHEEL_MAXK = 6;
const MANDEL_MAXK = 4e5;
const U = 1000;                           // one unit of the plane of the set, in map units
const MX = 1.5 * U;
const MY = U;
const LIFT = 2;                           // in 3D a thing floats this many of its own radii above what it hangs on
const HERO_W = DISC * 1.9;
const SAT_R = 25;
const STEP_R = 10;
const SAT_GAP = 18;
const POS_KEY = 'mv:algebra-pos';
const VIEW_KEY = 'mv:algebra-view';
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
.am-html{position:absolute;left:0;top:0;width:0;height:0}
.am-disc{fill:color-mix(in srgb,var(--tone) 9%,transparent);stroke:var(--tone);stroke-width:2;stroke-opacity:.55;transition:fill .3s,stroke-opacity .3s,opacity .3s;cursor:pointer}
.am-disc.is-on{fill:color-mix(in srgb,var(--tone) 17%,transparent);stroke-opacity:1;stroke-width:3.5}
.am-edge{fill:none;stroke:var(--tone);stroke-width:calc(2.6px*var(--ek,1));stroke-linecap:round;opacity:.42;transition:opacity .3s}
.am-edge[data-thread="same"]{opacity:.3;stroke-width:calc(1.8px*var(--ek,1))}
.am-edge[data-thread="otherway"]{stroke-width:calc(3.4px*var(--ek,1))}
.am-hit{fill:none;stroke:transparent;stroke-width:max(16px,calc(26px*var(--ek,1)));cursor:pointer;pointer-events:stroke}
.am-edge.is-lit{opacity:1;stroke-width:calc(4.4px*var(--ek,1))}
.am-edge.is-lit[data-thread="same"]{stroke-width:calc(3.4px*var(--ek,1))}
.am-edge.is-dim{opacity:.07}
.am-edge.is-flow{animation:am-flow 1.6s linear infinite}
@keyframes am-flow{to{stroke-dashoffset:-56}}
.am-arrow path{fill:var(--tone)}
.am-node,.am-sat,.am-stop,.am-spoke,.am-chain,.am-bulb,.am-card{--tone:${TONE}}
.am-root{--famw:100%}
.am-node[data-lv="2"]{--famw:62%}
.am-stop{--famw:50%}
.am-node[data-lv="3"],.am-sat,.am-spoke,.am-chain,.am-card{--famw:40%}
.am-stop{stop-color:var(--tone)}
.am-spoke,.am-chain{fill:none;stroke:var(--tone);stroke-width:2;opacity:.55;pointer-events:none}
.am-chain{stroke-width:1.5;stroke-dasharray:3 4}
.am-set{fill:color-mix(in srgb,var(--text) 5%,transparent);stroke:var(--text);stroke-opacity:.3;stroke-width:1;pointer-events:none}
.am-bulb{fill:color-mix(in srgb,var(--tone) 13%,transparent);stroke:var(--tone);stroke-opacity:.65;stroke-width:1.2;cursor:pointer}
.am-hit.is-far{pointer-events:none}
.am-edge.is-far{stroke-width:calc(5px*var(--ek,1));opacity:.5}
.am-root[data-layout="mandel"] .am-edge.is-far{stroke-width:calc(3px*var(--ek,1));opacity:.35}
.am-edge.is-far.is-dim,.am-root[data-layout="mandel"] .am-edge.is-far.is-dim{opacity:.06}
.am-edge.is-far.is-lit,.am-root[data-layout="mandel"] .am-edge.is-far.is-lit{stroke-width:calc(8px*var(--ek,1));opacity:1}
.am-node{position:absolute;left:0;top:0;display:grid;align-content:center;justify-items:center;gap:2px;width:var(--nw);height:var(--nh);margin:calc(var(--nh) / -2) 0 0 calc(var(--nw) / -2);padding:4px 8px;
  border:2.5px solid var(--tone);border-radius:var(--nr);touch-action:none;background:color-mix(in srgb,var(--tone) 13%,var(--surface));color:var(--text);font:inherit;cursor:pointer;
  box-shadow:0 2px 0 color-mix(in srgb,var(--tone) 35%,transparent);transition:opacity .3s,box-shadow .25s,background .25s}
.am-node:hover{background:color-mix(in srgb,var(--tone) 22%,var(--surface))}
.am-root.is-moving .am-node,.am-root.is-moving .am-fam{cursor:grabbing;transition:none}
.am-node:focus-visible{outline:4px solid var(--focus);outline-offset:4px}
.am-node-tex{display:block;font-size:25px;line-height:1.15;white-space:nowrap;transform-origin:50% 50%}
.am-node-tex .katex{font-size:1em}
.am-node-name{display:block;font:600 12.5px/1.15 var(--font);color:var(--text-muted);text-align:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.am-node.is-dim{opacity:.22}
.am-node.is-sel{background:color-mix(in srgb,var(--tone) 30%,var(--surface));box-shadow:0 0 0 7px color-mix(in srgb,var(--tone) 32%,transparent)}
.am-node.is-near{box-shadow:0 0 0 4px color-mix(in srgb,var(--tone) 22%,transparent)}
.am-node.has-morph::after{content:"";position:absolute;right:9px;top:9px;width:0;height:0;border-left:9px solid var(--tone);border-top:6px solid transparent;border-bottom:6px solid transparent;opacity:.8}
.am-node[data-lv="2"].has-morph::after,.am-node[data-lv="3"].has-morph::after{right:calc(50% - 4px);top:7px}
.am-node-brief{display:none;font:700 40px/1 var(--font-display);color:var(--text)}
.am-node.is-brief .am-node-tex,.am-node.is-brief .am-node-name,.am-node.is-brief.has-morph::after{display:none}
.am-node.is-brief .am-node-brief{display:block}
.am-node.is-brief{padding:0}
.am-node.is-off{pointer-events:none;opacity:0;visibility:hidden}
.am-root[data-layout="mandel"] .am-node.is-off{visibility:visible}
.am-node.is-out{pointer-events:none;opacity:0}
.am-sat{position:absolute;left:0;top:0;display:grid;place-items:center;align-content:center;width:${2 * SAT_R}px;height:${2 * SAT_R}px;margin:${-SAT_R}px 0 0 ${-SAT_R}px;padding:2px;border:2px solid var(--tone);border-radius:50%;
  background:color-mix(in srgb,var(--tone) 20%,var(--surface));color:var(--text);font:inherit;cursor:pointer;touch-action:none;transition:box-shadow .2s}
.am-sat.is-hid{display:none}
.am-sat.has-steps{border-style:double;border-width:5px}
.am-step b{font-size:19px}
.am-step span{font-size:5.5px}
.am-sat b{font:700 15px/1 var(--font)}
.am-sat span{display:block;max-width:42px;font:600 6.5px/1.1 var(--font);color:var(--text-muted);text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.am-sat:hover,.am-sat.is-on{box-shadow:0 0 0 4px color-mix(in srgb,var(--tone) 40%,transparent)}
.am-sat:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.am-fam{touch-action:none}
.am-fam{position:absolute;left:0;top:0;display:inline-flex;align-items:center;white-space:nowrap;padding:7px 20px;border:2px solid var(--tone);border-radius:999px;
  background:var(--surface);color:var(--text);font:700 25px/1.1 var(--font-display);cursor:pointer;transition:opacity .3s}
.am-hero{position:absolute;left:0;top:0;display:grid;justify-items:center;gap:14px;text-align:center;pointer-events:none;opacity:0;transition:opacity .3s;width:${DISC * 1.9}px}
.am-hero-tex{font-size:170px;line-height:1;color:var(--tone)}
.am-hero-tex .katex{font-size:1em}
.am-hero-name{font:700 66px/1.05 var(--font-display);color:var(--text);text-wrap:balance}
.am-hero-n{font:500 42px/1 var(--font);color:var(--text-muted)}
.am-hero.is-on{opacity:1}
.am-fam.is-off{display:none}
.am-disc.is-far{fill:color-mix(in srgb,var(--tone) 15%,var(--surface))}
.am-hero.is-on.is-dim{opacity:.3}
.am-fam.is-dim{opacity:.3}
.am-node.is-end{z-index:2}
.am-elabel.is-key{z-index:3}
.am-elabel.is-hid{display:none}
.am-elabel{position:absolute;left:0;top:0;padding:3px 10px;border-radius:999px;border:1.5px solid var(--tone);background:var(--surface);color:var(--text);
  font:500 14px/1.25 var(--font);white-space:nowrap;pointer-events:none;box-shadow:var(--shadow)}
.am-elabel .katex{font-size:1.02em}
.am-lod{position:absolute;left:.6rem;top:2.9rem;z-index:6;display:grid;justify-items:center;gap:.3rem;padding:.4rem .25rem;border:1px solid var(--border-strong);border-radius:999px;
  background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:var(--shadow)}
.am-lod-name{writing-mode:vertical-rl;transform:rotate(180deg);font:600 .72rem/1 var(--font);letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);min-height:4.2rem;text-align:center}
.am-lod-range{writing-mode:vertical-lr;direction:rtl;width:1.9rem;height:7.5rem;margin:0;accent-color:var(--accent);cursor:pointer;touch-action:none}
.am-lod-auto{min-width:2.5rem;min-height:2.5rem;padding:0 .3rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 .7rem/1 var(--font);cursor:pointer}
.am-lod-auto[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
.am-card{position:absolute;z-index:9;left:3.6rem;top:3.3rem;width:min(27rem,calc(100% - 4.2rem));max-height:calc(100% - 3.9rem);display:flex;flex-direction:column;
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
.am-hint{position:absolute;left:50%;bottom:.6rem;transform:translateX(-50%);z-index:5;margin:0;padding:.3rem .65rem;border-radius:999px;background:color-mix(in srgb,var(--surface) 86%,transparent);
  color:var(--text-muted);font-size:.8rem;pointer-events:none;transition:opacity .4s}
.am-view{position:absolute;left:.6rem;bottom:3.5rem;z-index:6;display:flex;gap:.3rem}
.am-view button{min-height:2.5rem;padding:0 .7rem;border:1px solid var(--border-strong);border-radius:999px;background:color-mix(in srgb,var(--surface) 92%,transparent);color:var(--text);font:600 .82rem/1 var(--font);cursor:pointer}
.am-view button:hover{background:var(--surface-2)}
.am-view button[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
.am-crumbs{position:absolute;left:3.6rem;top:.6rem;z-index:7;max-width:calc(100% - 4.2rem);display:flex;align-items:center;gap:.1rem;padding:.1rem .45rem;border:1px solid var(--border);border-radius:999px;
  background:color-mix(in srgb,var(--surface) 93%,transparent);overflow-x:auto;scrollbar-width:none;white-space:nowrap}
.am-crumbs[hidden]{display:none}
.am-crumb{display:inline-flex;align-items:center;min-height:2.1rem;padding:0 .35rem;border:0;border-radius:999px;background:none;color:var(--text);font:600 .82rem/1 var(--font)}
button.am-crumb{cursor:pointer}
button.am-crumb:hover{background:var(--surface-2)}
.am-crumb.is-here{color:var(--text-muted)}
.am-crumb-sep{color:var(--text-muted)}
.am-root[data-proj="3d"] .am-sat{z-index:200}
.am-root[data-proj="3d"] .am-elabel{z-index:300}
.am-root[data-proj="3d"] .am-frame{cursor:move}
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
  .am-hint{bottom:.5rem;left:.5rem;transform:none}
  .am-view{left:auto;right:.5rem;top:calc(.5rem + var(--tap) + .35rem);bottom:auto;flex-direction:column;align-items:flex-end}
  .am-view button{min-height:var(--tap);min-width:var(--tap)}
  .am-crumbs{top:calc(.5rem + var(--tap) + .35rem);left:3.4rem;max-width:calc(100% - 11rem)}
  .am-crumb{min-height:var(--tap)}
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
    level: 0, force: null, geo: { s: 1 }, inv: 1, off: new Map(), famOff: new Map(), tween: 0, raf: 0, last: 0, pivot: null, refly: null, card: null, cardSeq: 0,
    layout: 'wheel', d3: false, tour: null, fw: 1, fh: 1, shown: -1, setD: '', zOn: false };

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
  // Three sizes of arrowhead: a line picks the one that suits how big its ends are on screen.
  for (const t of THREADS) for (const [size, px] of [['s', '7'], ['m', '15'], ['l', '26']]) defs.append(sv('marker', { id: `am-arrow-${t.id}-${size}`, class: 'am-arrow', viewBox: '0 0 10 10', refX: '5', refY: '5', markerWidth: px, markerHeight: px, markerUnits: 'userSpaceOnUse', orient: 'auto', style: `--tone:var(${t.tone})` }, sv('path', { d: 'M1 1.5L9 5L1 8.5Z' })));
  const world = sv('g', null);
  const gDiscs = sv('g', null);
  const gEdges = sv('g', null);
  const gSpokes = sv('g', null);
  const gBulbs = sv('g', null);
  const gChains = sv('g', null);
  const setPath = sv('path', { class: 'am-set' });
  world.append(setPath, gDiscs, gBulbs, gEdges, gSpokes, gChains);
  svg.append(defs, world);
  const html = h('div', { class: 'am-html' });
  const frame = h('div', { class: 'am-frame', id: 'algebra-frame', tabindex: '0', role: 'application', 'aria-label': 'The algebra map. Drag to pan, pinch or scroll to zoom. Tab moves through the forms, Enter opens one, plus and minus zoom, 0 shows the whole map. The Mandelbrot button rearranges it on the Mandelbrot set.' }, svg, html);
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
  const layBtn = h('button', { type: 'button', id: 'algebra-layout', 'aria-pressed': 'false', title: 'Arrange the map on the Mandelbrot set' }, 'Mandelbrot');
  const d3Btn = h('button', { type: 'button', id: 'algebra-3d', 'aria-pressed': 'false', title: 'Lift the map into 3D. Drag to turn it, hold Shift to slide it.' }, '3D');
  const tourBtn = h('button', { type: 'button', id: 'algebra-tour', 'aria-pressed': 'false', title: 'Fly through the map: family by family, or along the thread that is lit' }, 'Tour');
  const viewBox = h('div', { class: 'am-view', role: 'group', 'aria-label': 'Picture' }, layBtn, d3Btn, tourBtn);
  const crumbsEl = h('nav', { class: 'am-crumbs', id: 'algebra-crumbs', 'aria-label': 'Where you are', hidden: true });
  const panel = h('aside', { class: 'am-panel', id: 'algebra-panel', hidden: true, 'aria-label': 'About the selection' });
  const wrap = h('div', { class: 'am-wrap' }, frame, hint, lodBox, h('div', { class: 'am-zoom', role: 'group', 'aria-label': 'Zoom' }, zIn, zOut, zFit, zTidy), viewBox, crumbsEl, card, panel);

  const stageTitle = h('h2', { id: 'algebra-stage-title' }, 'Watch the algebra');
  const whereBtn = h('button', { type: 'button', class: 'am-chip am-where', hidden: true }, 'Show on the map');
  const stageHost = h('div', { class: 'am-stage-host' });
  const stage = h('section', { class: 'am-stage', id: 'algebra-stage', 'aria-labelledby': 'algebra-stage-title' }, h('div', { class: 'am-stage-head' }, h('span', { class: 'kicker' }, 'Now playing'), stageTitle, whereBtn), stageHost);
  const gallery = h('details', { class: 'am-gallery', id: 'algebra-gallery' }, h('summary', null, `All ${MORPHS.length} derivations`));
  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const root = h('div', { class: 'am-root', 'data-lod': 'far', 'data-level': '0', 'data-layout': 'wheel', 'data-proj': 'flat' }, header, legend, wrap, stage, gallery, status);
  el.append(root);

  // ---------------------------------------------------------------- the drawing
  // Nothing in the picture is scaled as a whole. Each frame every visible thing gets its own place and size on screen
  // (render), so text stays sharp at any depth and the same code draws the flat map and the 3D one.
  const nodeEls = new Map();
  const discEls = new Map();
  const famEls = new Map();
  const heroEls = new Map();
  const fams = new Map();      // family id -> what render() last drew for it
  const recs = new Map();      // form id -> its record: element, level, shape on screen, parts
  const edgeEls = [];          // { e, i, path, hit, grad, label, inner, ... }

  // Each form's own hue: its direction from the middle of the wheel (from its family's middle, for the family in the centre).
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
    const disc = sv('path', { class: 'am-disc', 'data-family': f.id, style: `--tone:${toneOf(f.id)}` });
    discEls.set(f.id, disc);
    gDiscs.append(disc);
    const pill = h('div', { class: 'am-fam', 'data-family': f.id, style: `--tone:${toneOf(f.id)}` }, f.name);
    famEls.set(f.id, pill);
    const heroTex = h('div', { class: 'am-hero-tex' });
    kx(heroTex, f.hero);
    const hero = h('div', { class: 'am-hero', style: `--tone:${toneOf(f.id)}` }, heroTex, h('div', { class: 'am-hero-name' }, f.name), h('div', { class: 'am-hero-n' }, `${NODES.filter((n) => n.family === f.id).length} forms`));
    heroEls.set(f.id, hero);
    html.append(hero, pill);
    fams.set(f.id, { id: f.id, disc, pill, hero, d: '', heroOn: null, pillOn: null, far: null, maxWant: 0, x: 0, y: 0, rho: 0 });
  }
  EDGES.forEach((e, i) => {
    const t = threadById.get(e.thread);
    const inner = nodeById.get(e.from).family === nodeById.get(e.to).family;
    const path = sv('path', { class: 'am-edge', 'data-thread': e.thread, 'data-inner': inner ? 'true' : 'false', style: `--tone:var(${t.tone})`, 'stroke-dasharray': t.dash || null });
    const hit = sv('path', { class: 'am-hit', 'data-edge': String(i) });
    const grad = sv('linearGradient', { id: `am-grad-${i}`, gradientUnits: 'userSpaceOnUse' }, sv('stop', { class: 'am-stop', offset: '0', style: nodeTone(e.from) }), sv('stop', { class: 'am-stop', offset: '1', style: nodeTone(e.to) }));
    defs.append(grad);
    gEdges.append(path, hit);
    edgeEls.push({ e, i, path, hit, grad, label: null, inner, lit: false, hide: null, far: null, size: '', ek: 0, d: '', gradOn: false, labelOff: null });
  });
  for (const n of NODES) {
    const t = h('span', { class: 'am-node-tex' });
    kx(t, SHORT[n.id] || n.tex);
    const b = h('button', { type: 'button', class: `am-node${morphsOfNode(n).length ? ' has-morph' : ''}`, id: `algebra-node-${n.id}`, 'data-node': n.id, style: nodeTone(n.id), 'aria-label': `${n.name}, ${famById.get(n.family).name}` }, t, h('span', { class: 'am-node-name' }, n.name), h('span', { class: 'am-node-brief', 'aria-hidden': 'true' }, briefOf(n.name)));
    const bulb = sv('path', { class: 'am-bulb', 'data-node': n.id, style: nodeTone(n.id) });
    const spoke = sv('path', { class: 'am-spoke', style: nodeTone(n.id) });
    gBulbs.append(bulb);
    gSpokes.append(spoke);
    const R = { id: n.id, n, el: b, tex: t, bulb, spoke, lv: 0, want: 0, li: -1, gw: 0, gh: 0, gr: 0, texW: 0, st: '', zi: '', bd: '', sd: '', items: null, kids: null,
      shape: { x: 0, y: 0, hw: 1, hh: 1, r: 1 }, x: 0, y: 0, s: 1, ps: 1, rho: 0, vis: false, off: true, pok: true, depth: 0 };
    recs.set(n.id, R);
    b.addEventListener('click', (ev) => { if (ev.detail === 0) selectNode(n.id, { fly: true }); });   // keyboard; pointers go through the viewport
    b.addEventListener('focus', () => {
      if (document.activeElement !== b || !b.matches(':focus-visible')) return;
      if (!mandel() && state.lod === 'far') selectFamily(n.family, { quiet: true });
      else if (R.st === 'out' || R.st === 'off') flyNode(n.id);      // a form the keyboard reached while it was out of sight
    });
    nodeEls.set(n.id, b);
    html.append(b);
  }
  frame.addEventListener('scroll', () => { frame.scrollLeft = 0; frame.scrollTop = 0; });   // focus must never scroll the picture

  // ---------------------------------------------------------------- where things are (map units)
  const mandel = () => state.layout === 'mandel';
  // The Mandelbrot arrangement: families on the cardioid and its seven largest bulbs, forms on each bulb's own bulbs.
  function buildMandel() {
    const groups = ALGEBRA_FAMILIES.filter((f) => f.id !== 'complex').map((f) => ({ id: f.id, items: NODES.filter((n) => n.family === f.id).map((n) => n.id) }));
    const L = arrange(groups, { id: 'complex', items: NODES.filter((n) => n.family === 'complex').map((n) => n.id) });
    return { W: 2 * U, H: 2 * U, fam: L.family, node: L.item };
  }
  const toMap = (b) => ({ x: MX + U * b.x, y: MY - U * b.y, r: U * b.r, b });
  const famCircle = (id) => {
    const c = state.lay.fam.get(id);
    const o = state.famOff.get(id);
    const dx = o ? o.dx : 0;
    const dy = o ? o.dy : 0;
    if (mandel()) return { x: MX + U * c.x + dx, y: MY - U * c.y + dy, r: U * c.r };
    const k = state.geo.s;
    return { x: (c.x + dx) * k, y: (c.y + dy) * k, r: DISC * k };
  };
  // A form's circle: its bulb on the set, or its place on the wheel. z lifts it towards the reader in 3D.
  const nodeCircle = (id) => {
    const p = state.lay.node.get(id);
    const o = state.off.get(id);
    const fo = state.famOff.get(nodeById.get(id).family);
    const dx = (o ? o.dx : 0) + (fo ? fo.dx : 0);
    const dy = (o ? o.dy : 0) + (fo ? fo.dy : 0);
    if (mandel()) { const c = toMap({ x: p.x + dx / U, y: p.y - dy / U, r: p.r, root: p.root }); c.z = -LIFT * c.r; return c; }
    const k = state.geo.s;
    return { x: (p.x + dx) * k, y: (p.y + dy) * k, r: GEO[3].w / 2, z: -LIFT * GEO[3].w / 2 };
  };
  const nodePos = nodeCircle;
  const itemsOf = (R) => R.items || (R.items = partsOf(R.n, focus));
  const kidsOf = (part) => (part.kids === undefined ? (part.kids = stepsOf(part, focus)) : part.kids) || [];
  const stepFr = new Map();
  const stepFractions = (m) => { if (!stepFr.has(m)) stepFr.set(m, fractions(m).slice().sort((a, b) => a.p / a.q - b.p / b.q)); return stepFr.get(m); };
  // The wheel's ring of parts around a form: how wide, and turned so the parts sit between the lines that leave it.
  function partRing(R, c) {
    const dirs = [];
    for (const ed of edgeEls) { const o = ed.e.from === R.id ? ed.e.to : ed.e.to === R.id ? ed.e.from : null; if (o) { const q = nodeCircle(o); dirs.push(Math.atan2(q.y - c.y, q.x - c.x)); } }
    const n = itemsOf(R).length;
    return { ring: ringRadius(n, GEO[3].w / 2, SAT_R, SAT_GAP, 10) * state.inv, rot: bestRotation(n, dirs) };
  }
  function partCircle(R, c, j, pr) {
    const n = itemsOf(R).length;
    if (mandel()) { const f = fractions(n)[j]; const m = toMap(subBulb(c.b, f.p, f.q)); m.z = c.z - LIFT * m.r; return m; }
    const ring = pr || partRing(R, c);
    const a = ring.rot + (j * TAU) / n;
    const r = SAT_R * state.inv;
    return { x: c.x + ring.ring * Math.cos(a), y: c.y + ring.ring * Math.sin(a), r, z: c.z - LIFT * r, a, ring: ring.ring };
  }
  function stepCircle(R, c, pc, i, m) {
    if (mandel()) { const f = stepFractions(m)[i]; const b = toMap(subBulb(pc.b, f.p, f.q)); b.z = pc.z - LIFT * b.r; return b; }
    const r = STEP_R * state.inv;
    const s = chainSlot(i, m, itemsOf(R).length, pc.a, r, pc.ring + pc.r, 4 * state.inv);
    return { x: c.x + s.radius * Math.cos(s.angle), y: c.y + s.radius * Math.sin(s.angle), r, z: pc.z - LIFT * r };
  }

  // ---------------------------------------------------------------- parts and steps: built when asked for, removed when not
  function satEl(it, tone, key, label, step) {
    const plainStep = step && /^Step \d+$/.test(it.title);
    const el = h('button', { type: 'button', class: `am-sat${step ? ' am-step' : ''}`, 'data-sat': key, style: tone, 'aria-label': label, title: it.title }, h('b', { 'aria-hidden': 'true' }, it.glyph), plainStep ? null : h('span', { 'aria-hidden': 'true' }, it.title));
    el.addEventListener('click', (ev) => { if (ev.detail === 0) { const [node, j, i] = key.split('|'); openCard(node, Number(j), i === undefined ? -1 : Number(i)); } });
    return el;
  }
  function buildParts(R) {
    const items = itemsOf(R);
    let after = R.el;
    R.kids = items.map((it, j) => {
      const hue = (hueOf.get(R.id) + Math.round((j - (items.length - 1) / 2) * 16) + 360) % 360;
      const tone = `--fam:${famVar(R.n.family)};--hue:${hue}`;
      const el = satEl(it, tone, `${R.id}|${j}`, `${it.label}: ${it.title}, in ${R.n.name}${it.steps ? `. Opens into ${it.steps}.` : ''}`, false);
      if (it.steps) el.classList.add('has-steps');
      after.after(el);
      after = el;
      return { it, el, tone, vis: null, on: false, steps: null, chain: null, cd: '' };
    });
  }
  function buildSteps(R, j) {
    const K = R.kids[j];
    const list = kidsOf(K.it);
    let after = K.el;
    K.steps = list.map((it, i) => {
      const el = satEl(it, K.tone, `${R.id}|${j}|${i}`, `${it.label} ${i + 1} of ${list.length}: ${it.title}, in ${K.it.title}`, true);
      after.after(el);
      after = el;
      return { it, el, vis: null, on: false };
    });
    K.chain = sv('path', { class: 'am-chain', style: K.tone });
    gChains.append(K.chain);
  }
  function dropSteps(K) {
    if (!K.steps) return;
    for (const S of K.steps) S.el.remove();
    K.chain.remove();
    K.steps = null;
    K.chain = null;
    K.cd = '';
  }
  function dropParts(R) {
    if (!R.kids) return;
    for (const K of R.kids) { dropSteps(K); K.el.remove(); }
    R.kids = null;
    if (R.sd) { R.sd = ''; R.spoke.setAttribute('d', ''); }
  }
  const setT = (el, x, y, s) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`; };
  const setC = (el, x, y, s) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(3)})`; };
  function placeSat(K, p, rho, vis, on) {
    if (vis !== K.vis) { K.vis = vis; K.el.classList.toggle('is-hid', !vis); }
    if (vis) setT(K.el, p.x, p.y, rho / SAT_R);
    if (on !== K.on) { K.on = on; K.el.classList.toggle('is-on', on); }
  }
  function placeParts(R, c, p, P, M, w, fh, small) {
    const pr = M ? null : partRing(R, c);
    const cd = state.card && state.card.node === R.id ? state.card : null;
    const flat = !cam.yaw && !cam.pitch;
    let spokes = '';
    let open = false;
    R.kids.forEach((K, j) => {
      const pc = partCircle(R, c, j, pr);
      const pp = P(pc.x, pc.y, pc.z);
      const rho = pc.r * pp.s;
      const ext = M ? rho * 1.8 + 20 : rho + 230 * pp.s;
      const near = pp.ok && pp.x > -ext && pp.x < w + ext && pp.y > -ext && pp.y < fh + ext;
      // A part that has grown past the frame is drawn as its bare outline, so the steps on it are not covered.
      const giant = rho >= small * 0.6;
      const vis = near && rho >= 3 && !giant;
      placeSat(K, pp, rho, vis, !!cd && cd.j === j && cd.i < 0);
      if (M && near && giant) spokes += flat ? circleD(pp.x, pp.y, rho, w, fh) : ringD((t) => P(pc.x + pc.r * Math.cos(TAU * t), pc.y + pc.r * Math.sin(TAU * t), pc.z), 24, w, fh, { budget: 300 });
      if (!M && vis) {
        const dx = pp.x - p.x;
        const dy = pp.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        const r0 = R.shape.r + 1;
        if (d > r0 + rho) spokes += `M${(p.x + (dx / d) * r0).toFixed(1)} ${(p.y + (dy / d) * r0).toFixed(1)}L${(pp.x - (dx / d) * rho).toFixed(1)} ${(pp.y - (dy / d) * rho).toFixed(1)}`;
      }
      const want = K.it.steps > 0 && near && rho >= 3 && ((cd && cd.j === j && cd.i >= 0) || (M ? (state.force === 4 ? rho >= 14 : state.force == null && rho >= OPEN_RHO) : state.level >= 4 && state.inv <= 1.5));
      if (!want) { dropSteps(K); return; }
      if (!K.steps) buildSteps(R, j);
      open = true;
      const m = K.steps.length;
      let d = '';
      K.steps.forEach((S, i) => {
        const sc = stepCircle(R, c, pc, i, m);
        const sp = P(sc.x, sc.y, sc.z);
        const sr = sc.r * sp.s;
        const on = sp.ok && sr >= 2.5 && sr < small * 1.5 && sp.x > -sr && sp.x < w + sr && sp.y > -sr && sp.y < fh + sr;
        placeSat(S, sp, sr, on, !!cd && cd.j === j && cd.i === i);
        if (sp.ok) d += `${d ? 'L' : 'M'}${clamp(sp.x, -9999, 9999).toFixed(1)} ${clamp(sp.y, -9999, 9999).toFixed(1)}`;
      });
      if (d !== K.cd) { K.cd = d; K.chain.setAttribute('d', d); }
    });
    if (spokes !== R.sd) { R.sd = spokes; R.spoke.setAttribute('d', spokes); }
    return open;
  }

  // ---------------------------------------------------------------- one frame
  const cam = { yaw: 0, pitch: 0, toYaw: 0, toPitch: 0 };
  const invalidate = () => { if (!state.raf && !state.dead) state.raf = requestAnimationFrame(render); };
  const TIP = { s: 2.8, m: 6, l: 10.4 };
  function fitTex(R, li) {
    const room = (mandel() ? GEO_M : GEO)[li].w - (li >= 2 ? 30 : 22);
    R.tex.style.transform = R.texW > room ? `scale(${Math.max(0.45, room / R.texW).toFixed(3)})` : '';
  }
  function measureTex() {
    for (const R of recs.values()) { const wv = R.tex.scrollWidth || R.tex.offsetWidth; if (wv) R.texW = wv; fitTex(R, Math.max(0, R.li)); }
  }
  function showLevel(level) {
    if (level === state.shown) return;
    state.shown = level;
    hint.textContent = level === 0 ? 'Tap a family to open it' : level >= 3 ? 'Tap a small circle for its card. Zoom in for its steps.' : 'Tap a form, or a line. Drag a form to move it.';
    lodRange.value = String(level);
    lodRange.setAttribute('aria-valuetext', LEVELS[level]);
    lodName.textContent = LEVELS[level];
  }
  function render(now) {
    state.raf = 0;
    if (state.dead || !state.lay) return;
    now = now || performance.now();
    const dt = clamp(now - (state.last || now), 0, 64);
    state.last = now;
    const still = reduced();
    let busy = false;
    if (state.tour) { stepTour(dt); busy = true; }
    if (cam.yaw !== cam.toYaw || cam.pitch !== cam.toPitch) {
      const st = still ? 9 : dt * 0.0026;
      cam.yaw = approach(cam.yaw, cam.toYaw, st);
      cam.pitch = approach(cam.pitch, cam.toPitch, st * 1.8);
      busy = true;
    }
    const v = vp.get();
    const w = state.fw;
    const fh = state.fh;
    const small = Math.min(w, fh);
    const P = projector({ k: v.k, x: v.x, y: v.y, w, h: fh, yaw: cam.yaw, pitch: cam.pitch });
    const flat = !cam.yaw && !cam.pitch;
    const M = mandel();
    const sel = state.sel;
    const endA = sel && sel.kind === 'edge' ? edgeEls[sel.id].e.from : null;
    const endB = sel && sel.kind === 'edge' ? edgeEls[sel.id].e.to : null;
    const cardNode = state.card ? state.card.node : null;
    const ROWS = M ? GEO_M : GEO;

    // ---- forms
    for (const F of fams.values()) F.maxWant = 0;
    const shapes = [];
    let top = 0;
    let anyOpen = false;
    for (const R of recs.values()) {
      const c = nodeCircle(R.id);
      const p = P(c.x, c.y, c.z);
      const rho = c.r * p.s;
      const want = !M ? clamp(state.level, 0, 3) : state.force != null ? Math.min(3, state.force) : levelFromScale(rho / REACH1, AUTO_K, Math.min(3, R.want));
      R.want = want;
      const F = fams.get(R.n.family);
      if (want > F.maxWant) F.maxWant = want;
      if (R.lv !== want) { R.lv = approach(R.lv, want, still ? 9 : dt / 300); if (R.lv !== want) busy = true; }
      const g = geoAt(ROWS, R.lv);
      const isSel = !!sel && sel.kind === 'node' && sel.id === R.id;
      const isEnd = R.id === endA || R.id === endB;
      let s;
      let off = false;
      let brief = false;
      if (!M) {
        s = p.s * state.inv * (isSel ? 1.1 : isEnd && state.level === 0 ? 2.1 : 1);
        off = state.level === 0 && !isEnd;
        brief = state.inv > 1.5;
      } else {
        s = fitScale(rho, g);
        brief = want === 0 || s < 0.42;
        off = rho < 6 || rho > 0.8 * small || state.force === 0;
        if ((isEnd || isSel) && s < 0.55 && rho <= 0.8 * small) { s = 0.55; brief = false; off = false; }
      }
      const ext = M ? Math.max(rho * 1.8, reach(g) * s) + 40 : (reach(g) + (want >= 3 ? 320 : 0)) * s + 40;
      const vis = p.ok && p.x > -ext && p.x < w + ext && p.y > -ext && p.y < fh + ext;
      R.x = p.x; R.y = p.y; R.s = s; R.ps = p.s; R.rho = rho; R.vis = vis; R.off = off; R.pok = p.ok; R.depth = p.depth;
      const sh = R.shape;
      sh.x = p.x;
      sh.y = p.y;
      if (M && off) { sh.hw = sh.hh = sh.r = Math.max(rho, 1); } else { sh.hw = (g.w / 2) * s; sh.hh = (g.h / 2) * s; sh.r = g.r * s; }
      if (vis && !off) { shapes.push(sh); if (want > top) top = want; }
      const st = !vis ? 'out' : off ? 'off' : brief ? 'brief' : 'on';
      if (st !== R.st) {
        R.st = st;
        R.el.classList.toggle('is-out', st === 'out');
        R.el.classList.toggle('is-off', st === 'off');
        R.el.classList.toggle('is-brief', st === 'brief');
        if (st === 'out') setT(R.el, w / 2, fh / 2, 0.01);
      }
      if (st !== 'out') setT(R.el, p.x, p.y, Math.min(s, 60));
      if (g.w !== R.gw || g.h !== R.gh || g.r !== R.gr) {
        R.gw = g.w; R.gh = g.h; R.gr = g.r;
        R.el.style.setProperty('--nw', `${g.w.toFixed(1)}px`);
        R.el.style.setProperty('--nh', `${g.h.toFixed(1)}px`);
        R.el.style.setProperty('--nr', `${g.r.toFixed(1)}px`);
      }
      const li = Math.round(R.lv);
      if (li !== R.li) { R.li = li; R.el.dataset.lv = String(li); fitTex(R, li); }
      if (M) {
        const bd = !p.ok || rho < 1.5 ? '' : flat ? circleD(p.x, p.y, rho, w, fh) : ringD((t) => P(c.x + c.r * Math.cos(TAU * t), c.y + c.r * Math.sin(TAU * t), c.z), 24, w, fh, { budget: 400 });
        if (bd !== R.bd) { R.bd = bd; R.bulb.setAttribute('d', bd); }
      } else if (R.bd) { R.bd = ''; R.bulb.setAttribute('d', ''); }
      const parts = vis && ((M ? want >= 3 && rho >= 24 : st === 'on' && want >= 3 && R.lv > 2.6) || cardNode === R.id);
      if (parts) { if (!R.kids) buildParts(R); if (placeParts(R, c, p, P, M, w, fh, small)) anyOpen = true; } else if (R.kids) dropParts(R);
    }

    // ---- families
    const farW = !M && state.level === 0;
    for (const F of fams.values()) {
      const c = famCircle(F.id);
      const p = P(c.x, c.y, 0);
      const rho = c.r * p.s;
      const m = state.lay.fam.get(F.id);
      F.x = p.x; F.y = p.y; F.rho = rho;
      let d;
      if (M && m.inside) d = ringD((t) => { const q = cardioid(TAU * t); return P(c.x + U * (q.x - m.x), c.y - U * q.y, 0); }, 96, w, fh);
      else if (flat) d = circleD(p.x, p.y, rho, w, fh);
      else d = ringD((t) => P(c.x + c.r * Math.cos(TAU * t), c.y + c.r * Math.sin(TAU * t), 0), 40, w, fh, { budget: 600 });
      if (d !== F.d) { F.d = d; F.disc.setAttribute('d', d); }
      const far = M ? !!m.inside && F.maxWant === 0 : farW;
      let heroOn;
      let heroS;
      let pillOn;
      let pillS;
      let px = p.x;
      let py = p.y - rho;
      if (!M) { heroOn = far; pillOn = !far; heroS = p.s; pillS = p.s; }
      else {
        heroS = ((m.inside ? 1.15 : 1.7) * rho) / HERO_W;
        heroOn = (m.inside ? far : true) && heroS >= 0.2 && rho < 0.95 * small;
        pillOn = !heroOn && rho < 0.95 * small;
        pillS = 0.62;
        if (m.inside) py = p.y - 1.34 * rho;
        else if (Math.abs(Math.cos(m.root)) > 0.95) py = p.y - rho - 16;
        else { px = p.x - (rho + 16) * Math.cos(m.root); py = p.y + (rho + 16) * Math.sin(m.root); }
      }
      if (!p.ok) { heroOn = false; pillOn = false; }
      if (heroOn !== F.heroOn) { F.heroOn = heroOn; F.hero.classList.toggle('is-on', heroOn); }
      if (pillOn !== F.pillOn) { F.pillOn = pillOn; F.pill.classList.toggle('is-off', !pillOn); }
      if (far !== F.far) { F.far = far; F.disc.classList.toggle('is-far', far); }
      if (heroOn) setC(F.hero, p.x, p.y, heroS);
      if (pillOn) setC(F.pill, px, py, pillS);
    }

    // ---- lines
    for (const ed of edgeEls) {
      const A = recs.get(ed.e.from);
      const B = recs.get(ed.e.to);
      let hide = !A.pok || !B.pok || (ed.inner && A.off && B.off && !ed.lit) || (M && !ed.lit && Math.min(A.rho, B.rho) < 1.2);
      if (!hide) {
        const mg = 0.2 * Math.hypot(A.x - B.x, A.y - B.y) + 60;
        hide = Math.max(A.x, B.x) < -mg || Math.min(A.x, B.x) > w + mg || Math.max(A.y, B.y) < -mg || Math.min(A.y, B.y) > fh + mg;
      }
      if (hide !== ed.hide) { ed.hide = hide; ed.path.style.display = hide ? 'none' : ''; ed.hit.style.display = hide ? 'none' : ''; }
      const key = !!sel && sel.kind === 'edge' && sel.id === ed.i;
      if (ed.label) { const offL = hide || (farW && !key); if (offL !== ed.labelOff) { ed.labelOff = offL; ed.label.classList.toggle('is-hid', offL); } }
      if (hide) continue;
      const ek = M ? clamp(Math.min(A.rho, B.rho) / REACH1, 0.3, 1.6) : clamp(Math.min(A.ps, B.ps), 0.2, 4);
      const far = M ? ek < 0.5 : farW;
      const size = ek < 0.6 ? 's' : ek < 1.7 ? 'm' : 'l';
      if (size !== ed.size) { ed.size = size; ed.path.setAttribute('marker-end', `url(#am-arrow-${ed.e.thread}-${size})`); }
      if (far !== ed.far) { ed.far = far; ed.path.classList.toggle('is-far', far); ed.hit.classList.toggle('is-far', far); }
      const ekr = Math.round(ek * 40) / 40;
      if (ekr !== ed.ek) { ed.ek = ekr; ed.path.style.setProperty('--ek', String(ekr)); ed.hit.style.setProperty('--ek', String(ekr)); }
      const g = edgeGeom(A.shape, B.shape, ed.inner ? 0.1 : 0.13, ed.i % 2 === 1, TIP[size]);
      if (g.d !== ed.d) { ed.d = g.d; ed.path.setAttribute('d', g.d); ed.hit.setAttribute('d', g.d); }
      const grad = A.li >= 2 && B.li >= 2;
      if (grad) { ed.grad.setAttribute('x1', g.p.x.toFixed(1)); ed.grad.setAttribute('y1', g.p.y.toFixed(1)); ed.grad.setAttribute('x2', g.q.x.toFixed(1)); ed.grad.setAttribute('y2', g.q.y.toFixed(1)); }
      if (grad !== ed.gradOn) { ed.gradOn = grad; ed.path.style.stroke = grad ? `url(#am-grad-${ed.i})` : ''; }
      if (ed.label && !ed.labelOff) {
        const ls = key && far ? 1.5 : clamp(ek, 0.8, 1.25);
        const spot = labelSpot(g, shapes, 15 * ls);     // clear of every form on screen
        setC(ed.label, spot.x, spot.y, ls);
      }
    }

    // ---- the outline of the set, behind everything: the cardioid's bulbs and their bulbs, as deep as can be seen
    let setD = '';
    if (M) {
      let count = 0;
      walkBulbs((b) => {
        if (count > 420) return false;
        const mm = toMap(b);
        const p = P(mm.x, mm.y, 0);
        const rho = mm.r * p.s;
        if (!p.ok || rho < 1.2) return false;
        const far = rho * 1.8 + 4;
        if (p.x + far < 0 || p.x - far > w || p.y + far < 0 || p.y - far > fh) return false;
        const one = flat ? circleD(p.x, p.y, rho, w, fh) : ringD((t) => P(mm.x + mm.r * Math.cos(TAU * t), mm.y + mm.r * Math.sin(TAU * t), 0), 16, w, fh, { budget: 120 });
        if (one) { setD += one; count++; }
        return rho >= 5;
      }, 8);
    }
    if (setD !== state.setD) { state.setD = setD; setPath.setAttribute('d', setD); }

    // ---- 3D: nearer forms paint over further ones
    if (!flat) {
      const order = [...recs.values()].filter((R) => R.vis && !R.off).sort((a, b) => b.depth - a.depth);
      order.forEach((R, i) => { const z = String(10 + i); if (R.zi !== z) { R.zi = z; R.el.style.zIndex = z; } });
      state.zOn = true;
    } else if (state.zOn) {
      for (const R of recs.values()) if (R.zi) { R.zi = ''; R.el.style.zIndex = ''; }
      state.zOn = false;
    }
    if (M) showLevel(state.force != null ? state.force : anyOpen ? 4 : top);
    if (busy) invalidate();
  }

  // ---------------------------------------------------------------- detail levels (the wheel: one level for the whole map)
  // Spread the wheel to a new factor, keeping the point under the pivot (the pointer, else the middle) where it is.
  const setContent = () => { if (mandel()) vp.setContent(state.lay.W, state.lay.H); else vp.setContent(state.lay.W * state.geo.s, state.lay.H * state.geo.s); };
  function spreadTo(s) {
    const f = s / state.geo.s;
    state.geo.s = s;
    if (f !== 1) {
      const pv = state.pivot && performance.now() - state.pivot.t < 1500 ? state.pivot : null;
      if (pv) vp.rescale(f, pv.x, pv.y); else vp.rescale(f);
    }
    setContent();
  }
  function setLevel(level) {
    if (level === state.level) return;
    state.level = level;
    root.dataset.level = String(level);
    const lod = level === 0 ? 'far' : 'near';
    if (lod !== state.lod) { state.lod = lod; root.dataset.lod = lod; }
    showLevel(level);
    if (state.tween) cancelAnimationFrame(state.tween);
    state.tween = 0;
    const from = state.geo.s;
    const to = GEO_S[level];
    const done = () => { const again = state.refly; state.refly = null; if (again && performance.now() - again.t < 1200) again.fn(); };
    invalidate();
    if (reduced() || from === to) { spreadTo(to); done(); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / 340, 0, 1);
      spreadTo(from + (to - from) * t * t * (3 - 2 * t));
      invalidate();
      if (t < 1 && !state.dead) state.tween = requestAnimationFrame(step); else { state.tween = 0; done(); }
    };
    state.tween = requestAnimationFrame(step);
  }
  // From the zoom (or the slider) to a level, and to how much a form must grow to stay readable when forced small.
  function syncLevel(v) {
    const auto = v.k < AUTO_K[0] ? 0 : v.k < AUTO_K[1] ? 1 : v.k < AUTO_K[2] ? 2 : v.k < STEP_K ? 3 : 4;
    setLevel(state.force == null ? auto : state.force);
    const inv = state.force != null && state.level >= 1 ? clamp(26 / (v.k * GEO[Math.min(3, state.level)].h), 1, 6) : 1;
    if (Math.abs(inv - state.inv) > 0.02 * state.inv) state.inv = inv;
  }
  // Remember a flight, so it can be flown again once the level it lands on has settled.
  const flyTo = (fn) => { state.refly = { fn, t: performance.now() }; fn(); };

  // ---------------------------------------------------------------- viewport
  const is3d = () => state.d3 && !reduced();
  const vp = createViewport(frame, null, {
    reduced, maxK: WHEEL_MAXK, deep: true,
    onChange(v) {
      if (!mandel()) syncLevel(v);
      if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
      render(performance.now());
    },
    onGrab(target, ev) {
      if (state.tour) stopTour();
      if (!(target instanceof Element)) return null;
      const n = target.closest('.am-node');
      const f = n ? null : target.closest('.am-fam');
      if (is3d()) {
        // In 3D a drag turns the map. Two fingers, or a drag with Shift held, still pan.
        if (ev && ev.shiftKey) return null;
        const y0 = cam.toYaw;
        const p0 = cam.toPitch;
        return { move(dx, dy) { cam.yaw = cam.toYaw = clamp(y0 + dx * 0.006, -1.35, 1.35); cam.pitch = cam.toPitch = clamp(p0 + dy * 0.006, -1.25, -0.06); hint.style.opacity = '0'; invalidate(); }, end() {} };
      }
      if (state.lod === 'far' || (!n && !f)) return null;
      const map = n ? state.off : state.famOff;
      const id = n ? n.dataset.node : f.dataset.family;
      const start = map.get(id) || { dx: 0, dy: 0 };
      return {
        move(dx, dy) { const k = vp.get().k * (mandel() ? 1 : state.geo.s); map.set(id, { dx: start.dx + dx / k, dy: start.dy + dy / k }); root.classList.add('is-moving'); hint.style.opacity = '0'; invalidate(); },
        end() { root.classList.remove('is-moving'); savePos(); },
      };
    },
    onTap(target, ev) {
      if (!(target instanceof Element)) return;
      hint.style.opacity = '0';
      const sat = target.closest('[data-sat]');
      if (sat) { const [node, j, i] = sat.dataset.sat.split('|'); return openCard(node, Number(j), i === undefined ? -1 : Number(i)); }
      const n = target.closest('[data-node]');
      if (n && state.lod !== 'far') return selectNode(n.dataset.node, { fly: true });
      const ed = target.closest('[data-edge]');
      if (ed && state.lod !== 'far') return selectEdge(Number(ed.dataset.edge));
      const f = target.closest('[data-family]');
      if (f) return selectFamily(f.dataset.family);
      // A tap that landed on a line or a gap: the disc under the finger still counts (the smallest one, on the set).
      if (ev && Number.isFinite(ev.clientX)) {
        const r = frame.getBoundingClientRect();
        const x = ev.clientX - r.left;
        const y = ev.clientY - r.top;
        const hitF = [...fams.values()].filter((F) => Math.hypot(x - F.x, y - F.y) <= F.rho).sort((a, b) => a.rho - b.rho)[0];
        if (hitF && (!(state.sel && state.sel.kind === 'family' && state.sel.id === hitF.id) || state.lod === 'far')) selectFamily(hitF.id);
      }
      return null;
    },
  });
  const inset = () => {
    const l = isPhone() ? 0 : lodBox.offsetWidth + 14;   // the Detail slider sits over the left edge
    if (panel.hidden) return { l, t: 0, r: 0, b: 0 };
    return isPhone() ? { l: 0, t: 0, r: 0, b: Math.min(panel.offsetHeight, frame.clientHeight * 0.54) } : { l, t: 0, r: panel.offsetWidth + 12, b: 0 };
  };
  const fitAll = (animate = true) => (mandel()
    ? vp.fit({ x: MX - 1.43 * U, y: MY - 0.93 * U, w: 1.86 * U, h: 1.86 * U }, { inset: inset(), pad: 8, maxK: 50, animate })
    : vp.fit({ x: 0, y: 0, w: state.lay.W * state.geo.s, h: state.lay.H * state.geo.s }, { inset: inset(), pad: 8, maxK: 1, animate }));
  // Flights. On the set the zoom is chosen so the thing arrives at a readable size, however small its bulb is.
  function flyNode(id, animate = true) {
    flyTo(() => {
      const c = nodeCircle(id);
      const k0 = vp.get().k;
      if (mandel()) {
        const small = Math.min(state.fw, state.fh);
        const rho = c.r * k0;
        vp.centerOn(c.x, c.y, { k: rho >= 100 && rho <= small * 0.45 ? k0 : Math.min(135, small * 0.3) / c.r, inset: inset(), animate });
      } else vp.centerOn(c.x, c.y, { k: Math.max(isPhone() ? 0.6 : 0.82, k0), inset: inset(), animate });
    });
  }
  function flyFamily(id, animate = true) {
    flyTo(() => {
      const c = famCircle(id);
      if (mandel()) {
        const box = state.lay.fam.get(id).inside ? { x: c.x - 0.63 * U, y: c.y - 0.69 * U, w: 1.2 * U, h: 1.38 * U } : { x: c.x - 1.7 * c.r, y: c.y - 1.7 * c.r, w: 3.4 * c.r, h: 3.4 * c.r };
        vp.fit(box, { inset: inset(), pad: 6, maxK: 1e9, animate });
      } else {
        const R = c.r;
        vp.fit({ x: c.x - R - 20, y: c.y - R - 34, w: 2 * R + 40, h: 2 * R + 60 }, { inset: inset(), pad: 6, maxK: state.force == null ? 1.05 : 3, minK: state.force == null ? LOD_FAR + 0.03 : 0, animate });
      }
    });
  }
  function flyEdge(i, animate = true) {
    flyTo(() => {
      const ed = edgeEls[i];
      const a = nodeCircle(ed.e.from);
      const b = nodeCircle(ed.e.to);
      const M = mandel();
      const ax = M ? 1.8 * a.r : NODE_W;
      const ay = M ? 1.8 * a.r : NODE_H;
      const bx = M ? 1.8 * b.r : NODE_W;
      const by = M ? 1.8 * b.r : NODE_H;
      const x0 = Math.min(a.x - ax, b.x - bx);
      const y0 = Math.min(a.y - ay, b.y - by);
      const box = { x: x0, y: y0, w: Math.max(a.x + ax, b.x + bx) - x0, h: Math.max(a.y + ay, b.y + by) - y0 };
      vp.fit(box, { inset: inset(), pad: 14, maxK: M ? 1e9 : Math.max(1.05, Math.min(vp.get().k, 3)), animate });
    });
  }
  function relayout(force) {
    const tall = frame.clientHeight > frame.clientWidth * 1.05;
    state.fw = frame.clientWidth || 1;
    state.fh = frame.clientHeight || 1;
    if (state.lay && tall === state.tall && !force) return false;
    state.tall = tall;
    state.lay = mandel() ? buildMandel() : buildLayout(tall);
    loadPos();
    setContent();
    invalidate();
    return true;
  }
  // What the reader dragged, kept per picture: the wheel wide, the wheel tall, the set.
  const posKey = () => (mandel() ? 'mandel' : state.tall ? 'tall' : 'wide');
  function loadPos() {
    state.off.clear();
    state.famOff.clear();
    try {
      const all = JSON.parse(localStorage.getItem(POS_KEY) || '{}');
      const mine = all[posKey()] || {};
      for (const [id, o] of Object.entries(mine.n || {})) if (nodeById.has(id) && Number.isFinite(o[0]) && Number.isFinite(o[1])) state.off.set(id, { dx: o[0], dy: o[1] });
      for (const [id, o] of Object.entries(mine.f || {})) if (famById.has(id) && Number.isFinite(o[0]) && Number.isFinite(o[1])) state.famOff.set(id, { dx: o[0], dy: o[1] });
    } catch { /* nothing saved */ }
    zTidy.hidden = !(state.off.size || state.famOff.size);
  }
  function savePos() {
    zTidy.hidden = !(state.off.size || state.famOff.size);
    try {
      const all = JSON.parse(localStorage.getItem(POS_KEY) || '{}');
      const q = mandel() ? 1000 : 1;      // on the set a drag can be a thousandth of a unit
      const pack = (m) => Object.fromEntries([...m].map(([id, o]) => [id, [Math.round(o.dx * q) / q, Math.round(o.dy * q) / q]]));
      all[posKey()] = { n: pack(state.off), f: pack(state.famOff) };
      localStorage.setItem(POS_KEY, JSON.stringify(all));
    } catch { /* private mode */ }
  }

  // ---------------------------------------------------------------- the picture: wheel or set, flat or 3D, tours
  function saveView() { try { localStorage.setItem(VIEW_KEY, JSON.stringify({ layout: state.layout, d3: state.d3 })); } catch { /* private mode */ } }
  function refocus(animate) {
    const s = state.sel;
    if (state.card) flyCard(animate);
    else if (s && s.kind === 'node') flyNode(s.id, animate);
    else if (s && s.kind === 'family') flyFamily(s.id, animate);
    else if (s && s.kind === 'edge') flyEdge(s.id, animate);
    else fitAll(animate);
  }
  function setLayout(name, { quiet = false } = {}) {
    if (name === state.layout) return;
    stopTour();
    state.layout = name;
    root.dataset.layout = name;
    layBtn.setAttribute('aria-pressed', name === 'mandel' ? 'true' : 'false');
    for (const R of recs.values()) { dropParts(R); R.want = 0; R.li = -1; }
    if (state.tween) cancelAnimationFrame(state.tween);
    state.tween = 0;
    state.geo.s = 1;
    state.inv = 1;
    state.shown = -1;
    state.level = name === 'mandel' ? 1 : 0;
    state.lod = name === 'mandel' ? 'near' : 'far';
    root.dataset.lod = state.lod;
    root.dataset.level = String(state.level);
    vp.setMaxK(name === 'mandel' ? MANDEL_MAXK : WHEEL_MAXK);
    relayout(true);
    refocus(false);
    if (name !== 'mandel') syncLevel(vp.get());
    if (!quiet) { saveView(); status.textContent = name === 'mandel' ? 'The map is now arranged on the Mandelbrot set. Zoom into a bulb to open it.' : 'The map is now arranged as a wheel.'; }
  }
  function set3d(on, { quiet = false } = {}) {
    if (on && reduced()) { status.textContent = '3D is off while reduced motion is on.'; on = false; }
    state.d3 = on;
    root.dataset.proj = on ? '3d' : 'flat';
    d3Btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    cam.toYaw = on ? 0.42 : 0;
    cam.toPitch = on ? -0.8 : 0;
    if (!quiet) { saveView(); if (on) { status.textContent = '3D. Drag to turn the map.'; hint.textContent = 'Drag to turn the map'; hint.style.opacity = '1'; } }
    invalidate();
  }
  // A tour: the camera flies from stop to stop. With a thread lit it follows that thread's lines; otherwise it goes
  // family by family.
  const poseNow = () => { const v = vp.get(); return { x: (state.fw / 2 - v.x) / v.k, y: (state.fh / 2 - v.y) / v.k, k: v.k, yaw: cam.toYaw, pitch: cam.toPitch }; };
  function startTour() {
    if (reduced()) { status.textContent = 'Tours are off while reduced motion is on.'; return; }
    const stops = [];
    const small = Math.min(state.fw, state.fh);
    const turn = (i) => (state.d3 ? 0.5 * (i % 2 ? -1 : 1) : 0);
    const atNode = (id, label, i) => stops.push({ label, get: () => { const c = nodeCircle(id); return { x: c.x, y: c.y, k: mandel() ? Math.min(125, small * 0.28) / c.r : 1.05, yaw: turn(i), pitch: cam.toPitch }; } });
    if (state.thread) {
      const list = edgeEls.filter((ed) => ed.e.thread === state.thread).slice(0, 8);
      list.forEach((ed, i) => {
        atNode(ed.e.from, `${nodeById.get(ed.e.from).name}.`, i);
        atNode(ed.e.to, `${plainText(ed.e.op)}: ${nodeById.get(ed.e.to).name}.`, i);
      });
    } else {
      ALGEBRA_FAMILIES.forEach((f, i) => stops.push({ label: `${f.name}.`, get: () => { const c = famCircle(f.id); return { x: c.x, y: c.y, k: (small * 0.42) / (c.r * (mandel() ? 1.5 : 1)), yaw: turn(i), pitch: cam.toPitch }; } }));
    }
    const home = poseNow();
    stops.push({ label: 'Back where the tour began.', get: () => home });
    state.tour = { stops, leg: 0, t: 0, hold: 0, from: home, to: stops[0].get(), ms: 0 };
    state.tour.ms = legMs(state.tour.from, state.tour.to);
    tourBtn.setAttribute('aria-pressed', 'true');
    tourBtn.textContent = 'Stop';
    status.textContent = state.thread ? 'Tour: following the thread.' : 'Tour: family by family.';
    invalidate();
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
    const z = flightAt(T.from, T.to, T.t, T.to.k / T.from.k < 4 && T.from.k / T.to.k < 4 ? 0.3 : 0);
    if (state.d3) cam.yaw = cam.toYaw = z.yaw;
    vp.set({ k: z.k, x: state.fw / 2 - z.x * z.k, y: state.fh / 2 - z.y * z.k });
    if (T.t < 1) return;
    status.textContent = T.stops[T.leg].label;
    T.leg++;
    if (T.leg >= T.stops.length) { stopTour(); return; }
    T.from = poseNow();
    T.to = T.stops[T.leg].get();
    T.ms = legMs(T.from, T.to);
    T.t = 0;
    T.hold = 1100;
  }
  layBtn.addEventListener('click', () => setLayout(mandel() ? 'wheel' : 'mandel'));
  d3Btn.addEventListener('click', () => set3d(!state.d3));
  tourBtn.addEventListener('click', () => (state.tour ? stopTour() : startTour()));
  frame.addEventListener('wheel', () => stopTour(), { passive: true });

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
      ed.lit = on;
      ed.path.classList.toggle('is-lit', on);
      ed.path.classList.toggle('is-dim', any && !on);
      ed.path.classList.toggle('is-flow', on && !!threadById.get(ed.e.thread).dash && !reduced() && lit.size <= 40);
      const want = on && (lit.size <= 14 || (sel && sel.kind === 'edge'));
      if (want && !ed.label) {
        ed.label = h('div', { class: 'am-elabel', style: `--tone:var(${threadById.get(ed.e.thread).tone})` });
        ed.labelOff = null;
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
    crumbs();
    invalidate();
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
    if (fly) flyNode(id);
    if (!quiet) { cue('open'); status.textContent = `${n.name}, in ${famById.get(n.family).name}.`; }
    setRoute(routeNow());
  }
  function selectFamily(id, { quiet = false } = {}) {
    const f = famById.get(id);
    if (!f) return;
    state.sel = { kind: 'family', id };
    if (isPhone()) panel.hidden = true; else familyPanel(f);   // on a phone the family itself is the picture
    paint();
    flyFamily(id);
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
    flyEdge(i);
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

  // ---------------------------------------------------------------- flash cards: a part, or a step inside a part
  // A card is addressed by { node, j, i }: part j of the form, and step i inside it (-1 for the part itself). The data
  // is always there (itemsOf, kidsOf); the small circles on the map are only built while they can be seen.
  const satOf = (cd) => { const R = recs.get(cd.node); const K = R && R.kids && R.kids[cd.j]; return !K ? null : cd.i < 0 ? K.el : K.steps && K.steps[cd.i] ? K.steps[cd.i].el : K.el; };
  function closeCard(refocusIt) {
    const c = state.card;
    state.cardSeq++;
    if (!c) return;
    for (const d of c.live) { try { d.destroy(); } catch { /* already gone */ } }
    const back = refocusIt ? satOf(c) || nodeEls.get(c.node) : null;
    state.card = null;
    card.hidden = true;
    card.replaceChildren();
    crumbs();
    invalidate();
    if (back) { try { back.focus({ preventScroll: true }); } catch { /* nothing to focus */ } }
  }
  function flyCard(animate = true) {
    const cd = state.card;
    if (!cd) return;
    const R = recs.get(cd.node);
    const part = itemsOf(R)[cd.j];
    const ins = isPhone() ? { l: 0, t: 0, r: 0, b: state.fh * 0.6 } : { l: Math.min(card.offsetWidth + 60, state.fw * 0.6), t: 0, r: 0, b: 0 };
    if (mandel()) {
      flyTo(() => {
        const c = nodeCircle(cd.node);
        const pc = partCircle(R, c, cd.j, null);
        const t = cd.i >= 0 ? stepCircle(R, c, pc, cd.i, kidsOf(part).length) : pc;
        const room = Math.min(state.fw - ins.l, state.fh - ins.b);
        const rho = Math.min(cd.i >= 0 ? 46 : part.steps ? 112 : 64, room * (part.steps && cd.i < 0 ? 0.26 : 0.3));
        vp.centerOn(t.x, t.y, { k: rho / t.r, inset: ins, animate });
      });
      return;
    }
    const need = cd.i >= 0 ? STEP_K + 0.15 : AUTO_K[2] + 0.1;
    if (state.force == null && vp.get().k < need) vp.set({ k: need });
    flyTo(() => { const p = nodeCircle(cd.node); vp.centerOn(p.x, p.y, { k: vp.get().k, inset: ins, animate }); });
  }
  function openCard(node, j, i = -1, { fly: doFly = true } = {}) {
    const R = recs.get(node);
    if (!R) return;
    const items = itemsOf(R);
    const part = items[j];
    if (!part) return;
    const kids = kidsOf(part);
    const it = i >= 0 ? kids[i] : part;
    if (!it) return;
    closeCard(false);
    const seq = state.cardSeq;
    const live = [];
    state.card = { node, j, i, live };
    const hue = (hueOf.get(node) + Math.round((j - (items.length - 1) / 2) * 16) + 360) % 360;
    card.setAttribute('style', `--fam:${famVar(R.n.family)};--hue:${hue}`);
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
      h('div', { class: 'am-panel-head' }, h('div', null, h('p', { class: 'kicker' }, `${it.label} · ${i >= 0 ? plainText(part.title) : R.n.name}`), title), close),
      body,
      h('div', { class: 'am-card-foot' }, prev, h('span', null, where), next));
    card.hidden = false;
    if (momentHost) import('../motion/index.js').then((m) => m.mountMoment(momentHost, it.ref, { compact: true })).then((p) => { if (seq !== state.cardSeq || state.dead) p.destroy(); else live.push(p); }).catch(() => {});
    if (morphHost) mountMorph(morphHost, it.morph, { step: it.step || undefined, compact: true, autoplay: !momentHost && !reduced() }).then((p) => { if (seq !== state.cardSeq || state.dead) p.destroy(); else live.push(p); }).catch(() => {});
    crumbs();
    invalidate();
    if (doFly) flyCard(true);
    status.textContent = `${it.label}: ${plainText(it.title)}. Card ${where}.`;
    cue('open');
    try { card.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  }
  // The arrows walk in order: step to step inside a part, then on to the next part, then on to the next form.
  function hop(dir) {
    const cd = state.card;
    if (!cd) return;
    if (cd.i >= 0) {
      const m = kidsOf(itemsOf(recs.get(cd.node))[cd.j]).length;
      const i = cd.i + dir;
      if (i >= 0 && i < m) return openCard(cd.node, cd.j, i);
      if (i < 0) return openCard(cd.node, cd.j, -1);
    }
    let at = NODES.findIndex((n) => n.id === cd.node);
    let j = cd.j + dir;
    for (let guard = 0; guard <= NODES.length; guard++) {
      const n = itemsOf(recs.get(NODES[at].id)).length;
      if (j >= 0 && j < n) return openCard(NODES[at].id, j, -1);
      at = (at + dir + NODES.length) % NODES.length;
      j = dir > 0 ? 0 : itemsOf(recs.get(NODES[at].id)).length - 1;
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
      const part = itemsOf(recs.get(cd.node))[cd.j];
      list.push({ text: `${part.label}: ${plainText(part.title)}`, go: () => openCard(cd.node, cd.j, -1) });
      if (cd.i >= 0) { const st = kidsOf(part)[cd.i]; list.push({ text: /^Step \d+$/.test(st.title) ? st.title : `${st.label} ${cd.i + 1}: ${plainText(st.title)}`, go: null }); }
    }
    if (!fam && s && s.kind === 'edge') { const e = edgeEls[s.id].e; list.push({ text: `${nodeById.get(e.from).name} → ${nodeById.get(e.to).name}`, go: null }); }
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
  frame.addEventListener('pointermove', (e) => { const r = frame.getBoundingClientRect(); state.pivot = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; });
  frame.addEventListener('wheel', (e) => { const r = frame.getBoundingClientRect(); state.pivot = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; }, { passive: true });
  const setForce = (level) => {
    state.force = level;
    state.pivot = null;
    lodAuto.setAttribute('aria-pressed', level == null ? 'true' : 'false');
    if (!mandel()) syncLevel(vp.get());
    invalidate();
    status.textContent = level == null ? 'Detail follows the zoom.' : `Detail: ${LEVELS[level]}.`;
  };
  lodRange.addEventListener('input', () => setForce(Number(lodRange.value)));
  lodAuto.addEventListener('click', () => setForce(state.force == null ? Math.max(0, state.shown) : null));
  zTidy.addEventListener('click', () => { state.off.clear(); state.famOff.clear(); savePos(); invalidate(); });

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
    if (state.tour) stopTour();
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
      setContent();
      invalidate();
      if (changed || !state.sel) { if (!state.sel && !state.thread) fitAll(false); else if (state.sel && state.sel.kind === 'node') { const p = nodePos(state.sel.id); vp.centerOn(p.x, p.y, { inset: inset() }); } }
    });
    ro.observe(frame);
  } catch { /* no ResizeObserver */ }

  // ---------------------------------------------------------------- first paint and the route
  relayout();
  lastSize = `${frame.clientWidth}x${frame.clientHeight}`;
  const fitAllTex = () => { if (!state.dead) { measureTex(); invalidate(); } };
  fitAllTex();
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAllTex); } catch { /* no font loading API */ }
  fitAll(false);
  paint();
  // The picture the reader chose last time: the wheel is the default.
  try {
    const saved = JSON.parse(localStorage.getItem(VIEW_KEY) || '{}');
    if (saved.layout === 'mandel') setLayout('mandel', { quiet: true });
    if (saved.d3) set3d(true, { quiet: true });
  } catch { /* nothing saved */ }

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
    if (state.raf) cancelAnimationFrame(state.raf);
    state.tour = null;
    if (ro) ro.disconnect();
    vp.destroy();
    root.remove();
    for (const fn of off) fn();
  };
}
