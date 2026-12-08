// js/mindmap/style.js — the mind-map's CSS, injected by the station as <style data-for="mindmap">. Tokens only.
// Owner: UI-C (mind-map).
export const CSS = `
.mm-root { display: grid; gap: var(--space-2); min-width: 0; --mm-anc: var(--input); --mm-desc: var(--output); --mm-vs: var(--warn); }
.mm-root [data-tone="seam"] { --tone: var(--seam); }
.mm-root [data-tone="cart"] { --tone: var(--cart); }
.mm-root [data-tone="polar"] { --tone: var(--polar); }
.mm-root [data-tone="output"] { --tone: var(--output); }
.mm-root [data-tone="input"] { --tone: var(--input); }
.mm-root [data-tone="bad"] { --tone: var(--bad); }
.mm-root [data-tone="warn"] { --tone: var(--warn); }
.mm-header h1 { margin-bottom: 0.15rem; }
.mm-header .station-lede { margin-bottom: 0; font-size: 1rem; }

/* ---- bar: search, sheet filter, list view */
.mm-bar { display: flex; gap: var(--space-2); align-items: center; flex-wrap: wrap; }
.mm-search { position: relative; flex: 1 1 13rem; min-width: 0; max-width: 28rem; }
.mm-search-input { width: 100%; min-height: var(--tap); padding: 0 0.85rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); font: inherit; }
.mm-search-input::placeholder { color: var(--text-muted); opacity: 1; }
.mm-results { position: absolute; z-index: 20; left: 0; right: 0; top: calc(100% + 4px); margin: 0; padding: 0.25rem; list-style: none; max-height: min(22rem, 60vh); overflow: auto; border: 1px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); box-shadow: var(--shadow); }
.mm-result { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 0.6rem; padding: 0.4rem 0.6rem 0.4rem 0.7rem; border-left: 4px solid var(--tone, var(--border-strong)); border-radius: 4px; cursor: pointer; }
.mm-result + .mm-result { margin-top: 2px; }
.mm-result:hover { background: var(--surface-2); }
.mm-result[aria-selected="true"] { background: var(--surface-2); outline: 2px solid var(--focus); outline-offset: -2px; }
.mm-result[aria-selected="true"] .mm-result-title::after { content: " ↵"; color: var(--text-muted); font-weight: 400; }
.mm-result-title { font-weight: 650; min-width: 0; }
.mm-result-short { grid-column: 1; color: var(--text-muted); font-size: 0.86rem; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mm-result-level { grid-column: 2; grid-row: 1 / span 2; align-self: center; color: var(--text-muted); font-size: 0.8rem; font-weight: 700; font-family: var(--font-mono); }
.mm-result-none { padding: 0.5rem 0.7rem; color: var(--text-muted); }
.mm-tool { flex: none; }
.mm-view { flex: none; }
.mm-view > button { min-width: 3.6rem; }
.mm-pairs-toggle { display: none; }

/* ---- contrast pairs */
.mm-pairs { display: flex; flex-wrap: wrap; gap: 0.4rem var(--space-2); align-items: center; padding: 2px; }
.mm-pairs-label { flex: none; }
.mm-pair-chip { flex: none; --tone: var(--mm-vs); min-height: 2.4rem !important; white-space: nowrap; }
.mm-neq-mark { font-weight: 800; color: var(--mm-vs); }

/* ---- stage */
.mm-stage { position: relative; min-width: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); overflow: hidden; height: clamp(24rem, calc(100vh - var(--header-h) - 14.5rem), 64rem); height: clamp(24rem, calc(100dvh - var(--header-h) - 14.5rem), 64rem); }
.mm-stage[data-panel="open"] { grid-template-columns: auto minmax(0, 1fr) min(25.5rem, 42%); }
.mm-main { position: relative; min-width: 0; min-height: 0; }
.mm-frame { position: absolute; inset: 0; }
.mm-frame[hidden], .mm-list[hidden], .mm-zoom[hidden] { display: none; }
.mm-svg { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; background: var(--bg); }
.mm-svg.is-dragging { cursor: grabbing; }
.mm-svg text { font-family: var(--font); pointer-events: none; }

.mm-band rect { fill: var(--surface); stroke: var(--border); stroke-width: 1; }
.mm-band[data-odd] rect { fill: var(--surface-2); }
.mm-band[data-rh] rect { stroke: var(--output); stroke-dasharray: 5 5; }
.mm-band-no { font-size: 10.5px; font-weight: 800; letter-spacing: 0.08em; fill: var(--text-muted); }
.mm-band-title { font-family: var(--font-display); font-size: 16px; font-weight: 700; fill: var(--text); }
.mm-band-note { font-family: var(--font); font-size: 12px; font-weight: 400; fill: var(--text-muted); }
.mm-band-big { display: none; font-family: var(--font-display); font-weight: 700; font-size: var(--mm-big, 40px); fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 0.28em; stroke-linejoin: round; }

.mm-edge { fill: none; stroke: var(--border-strong); stroke-width: 1.1; opacity: 0.42; marker-end: url(#mm-arrow); }
.mm-edge[data-long] { opacity: 0.24; }
.mm-edge[data-faint] { opacity: 0.16; }
.mm-arrowhead path { fill: var(--border-strong); }
.mm-arrowhead-anc path { fill: var(--mm-anc); }
.mm-arrowhead-desc path { fill: var(--mm-desc); }
.mm-edge.is-anc { stroke: var(--mm-anc); stroke-width: 2.2; opacity: 1; marker-end: url(#mm-arrow-anc); }
.mm-edge.is-desc { stroke: var(--mm-desc); stroke-width: 2.2; opacity: 1; marker-end: url(#mm-arrow-desc); }
.mm-svg.has-sel .mm-edge:not(.is-anc):not(.is-desc) { opacity: 0.07; }
.mm-svg[data-depth="trace"] .mm-edge.is-anc { stroke-width: 4; }
.mm-svg[data-depth="trace"] .mm-edge:not(.is-anc) { opacity: 0.05; }
.mm-svg[data-depth="trace"][data-lod="far"] .mm-edge.is-anc { stroke-width: 7; }
.mm-svg[data-depth="trace"][data-lod="mid"] .mm-edge.is-anc { stroke-width: 5; }
.mm-svg[data-depth="trace"] .mm-band-big { opacity: 0.45; }
.mm-step circle { fill: var(--mm-anc); stroke: var(--surface); stroke-width: 1.5; }
.mm-step text { fill: var(--surface); font-size: 12.5px; font-weight: 800; font-family: var(--font-mono); }
.mm-step.is-sel circle { fill: var(--focus); }

.mm-node { cursor: pointer; outline: none; }
.mm-box { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.2; }
.mm-node[data-kind="theorem"] .mm-box { stroke: var(--tone); stroke-width: 2.4; }
.mm-node[data-kind="rule"] .mm-box, .mm-node[data-kind="fact"] .mm-box, .mm-node[data-kind="skill"] .mm-box { stroke-dasharray: 4 3; }
.mm-stripe { fill: var(--tone); }
.mm-corner { fill: var(--accent); }
.mm-t { fill: var(--text); font-weight: 650; font-size: 13.5px; }
.mm-s { fill: var(--text-muted); font-size: 11.5px; }
.mm-t-far { display: none; font-size: 17.5px; font-weight: 700; }
.mm-node[data-state="faded"] .mm-box { stroke-opacity: 0.45; }
.mm-node[data-state="faded"] .mm-stripe, .mm-node[data-state="faded"] .mm-corner { opacity: 0.4; }
.mm-node[data-state="faded"] text { opacity: 0.6; }
.mm-node:hover .mm-box { fill: var(--surface-2); }
.mm-node:focus-visible .mm-box { stroke: var(--focus); stroke-width: 3.5; stroke-dasharray: none; }
.mm-node.is-sel .mm-box { stroke: var(--focus); stroke-width: 3.5; stroke-dasharray: none; }
.mm-svg.has-sel .mm-node:not(.is-on) { opacity: 0.16; }
.mm-svg.has-sel[data-depth="one"] .mm-node:not(.is-on) { opacity: 0.36; }
.mm-node.is-path .mm-box { stroke: var(--mm-anc); stroke-width: 4; stroke-dasharray: none; }
.mm-svg[data-depth="trace"] .mm-node:not(.is-on) { opacity: 0.22; }
.mm-node.is-path.is-sel .mm-box { stroke: var(--focus); stroke-width: 3.5; }
.mm-svg.has-sel .mm-node.is-on { opacity: 1; }
.mm-svg.has-sel .mm-band-no, .mm-svg.has-sel .mm-band-title { opacity: 0.55; }
.mm-svg[data-sheet="on"]:not(.has-sel) .mm-node:not([data-sheet]) { opacity: 0.2; }

.mm-neq { cursor: pointer; }
.mm-neq circle { fill: var(--mm-vs); stroke: var(--surface); stroke-width: 1.5; }
.mm-neq text { fill: var(--surface); font-size: 13px; font-weight: 800; }
.mm-vs-link { fill: none; stroke: var(--mm-vs); stroke-width: 1.6; stroke-dasharray: 2 5; stroke-linecap: round; opacity: 0.75; }
.mm-svg.has-sel .mm-vs-link { opacity: 0.12; }
.mm-svg.has-sel .mm-vs-link.is-on { opacity: 1; stroke-width: 2.6; }

/* semantic zoom: mid = big titles only; far = coloured blocks and level names */
.mm-svg[data-lod="mid"] .mm-t-near, .mm-svg[data-lod="mid"] .mm-s { display: none; }
.mm-svg[data-lod="mid"] .mm-t-far { display: block; }
.mm-svg[data-lod="far"] .mm-t, .mm-svg[data-lod="far"] .mm-s, .mm-svg[data-lod="far"] .mm-band-no, .mm-svg[data-lod="far"] .mm-band-title, .mm-svg[data-lod="far"] .mm-neq text { display: none; }
.mm-svg[data-lod="far"] .mm-band-big { display: block; }
.mm-svg[data-lod="far"] .mm-box { fill: var(--tone); stroke: none; opacity: 0.4; }
.mm-svg[data-lod="far"] .mm-node[data-kind="theorem"] .mm-box { opacity: 0.75; }
.mm-svg[data-lod="far"] .mm-stripe, .mm-svg[data-lod="far"] .mm-corner { display: none; }
.mm-svg[data-lod="far"] .mm-edge { stroke-width: 2; }
.mm-svg[data-lod="far"] .mm-node.is-sel .mm-box { stroke: var(--focus); stroke-width: 8; opacity: 1; }
.mm-svg[data-lod="far"] .mm-node.is-path .mm-box { fill: var(--mm-anc); stroke: var(--mm-anc); stroke-width: 8; opacity: 1; }
.mm-svg[data-lod="far"] .mm-node.is-path.is-sel .mm-box { stroke: var(--focus); }
.mm-svg[data-lod="mid"] .mm-node.is-path .mm-box { stroke-width: 6; }

/* ---- zoom buttons and level rail: their own column beside the map, so they never sit on a concept */
.mm-side { grid-column: 1; width: 3.25rem; padding: 0.4rem 0.3rem 0.4rem 0.4rem; display: flex; flex-direction: column; gap: 0.5rem; min-height: 0; border-right: 1px solid var(--border); background: var(--surface); }
.mm-zoom { display: flex; flex-direction: column; gap: 0.25rem; flex: none; }
.mm-zbtn { width: 100%; min-height: 2.5rem; padding: 0; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); font: inherit; font-weight: 700; font-size: 1.2rem; line-height: 1; cursor: pointer; }
.mm-zfit { font-size: 0.85rem; }
.mm-zbtn:hover { background: var(--surface-2); }
.mm-rail { display: flex; flex-direction: column; gap: 2px; flex: 0 1 auto; min-height: 0; }
.mm-rail-btn { flex: 0 1 2.1rem; min-height: 1.5rem; padding: 0; border: 1px solid var(--border-strong); border-radius: 5px; background: var(--surface); color: var(--text-muted); font: inherit; font-size: 0.82rem; font-weight: 700; font-family: var(--font-mono); line-height: 1; cursor: pointer; }
.mm-rail-btn[data-rh] { border-style: dashed; }
.mm-rail-btn:hover { background: var(--surface-2); color: var(--text); }
.mm-rail-btn[aria-current="true"] { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.mm-level-select { display: none; }

/* ---- panel: a docked column on wide screens, a bottom sheet on phones */
.mm-panel { grid-column: 3; min-width: 0; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 0.6rem var(--space-3) var(--space-3); border-left: 1px solid var(--border-strong); border-top: 5px solid var(--tone, var(--border-strong)); background: var(--surface); }
.mm-panel[hidden] { display: none; }
.mm-panel-top { display: flex; justify-content: flex-end; align-items: center; height: 0; position: sticky; top: 0; z-index: 1; }
.mm-x { position: relative; top: 1.15rem; right: -0.4rem; width: 2.5rem; height: 2.5rem; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); color: var(--text); font-size: 1.4rem; line-height: 1; cursor: pointer; }
.mm-x:hover { background: var(--surface-2); }
.mm-sheet-grip { display: none; }
.mm-meta { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; margin: 0.2rem 3rem 0.4rem 0; min-height: 2.2rem; }
.mm-kind { padding: 0.1rem 0.5rem; border-radius: 4px; background: var(--tone, var(--accent)); color: var(--surface); font-size: 0.74rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
.mm-level-btn { padding: 0.15rem 0.5rem; border: 1px solid var(--border-strong); border-radius: 4px; background: var(--surface); color: var(--text-muted); font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.mm-level-btn:hover { background: var(--surface-2); color: var(--text); }
.mm-tag { padding: 0.1rem 0.45rem; border: 1px dashed var(--border-strong); border-radius: 4px; color: var(--text-muted); font-size: 0.78rem; font-weight: 600; }
.mm-tag[data-follow="yes"] { border-style: solid; border-color: var(--ok); color: var(--ok); }
.mm-tag[data-follow="no"] { border-style: solid; border-color: var(--bad); color: var(--bad); }
.mm-title { margin: 0 0 0.3rem; font-size: 1.4rem; line-height: 1.2; outline: none; }
.mm-panel .mm-formula { margin: 0.5rem 0; padding: 0.55rem 0.6rem; border-radius: var(--radius-sm); background: var(--surface-2); font-size: 0.95rem; overflow-x: hidden; overflow-y: hidden; }
.mm-formula .katex-display { margin: 0; }
.mm-formula .katex-display > .katex { font-size: calc(1.21em * var(--fit, 1)); }
.mm-formula.is-scroll { overflow-x: auto; scrollbar-width: thin; -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 2.2rem), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 2.2rem), transparent); }
.mm-formula.is-scroll .katex-display { text-align: left; }
.mm-peek-chain { display: none; }
.mm-read { font-size: 0.93rem; }
.mm-statement { margin: 0.5rem 0; padding: 0.5rem 0.75rem; border-left: 4px solid var(--tone, var(--border-strong)); background: transparent; }
.mm-statement.is-sheet { border: 1.5px solid var(--accent); border-left-width: 4px; border-radius: var(--radius-sm); }
.mm-statement p { margin: 0.25rem 0 0; }
.mm-statement-head { display: flex; flex-wrap: wrap; gap: 0.2rem 0.6rem; align-items: baseline; justify-content: space-between; }
.mm-cite { color: var(--text-muted); font-size: 0.84rem; font-weight: 600; }
.mm-sec { margin-top: 0.85rem; }
.mm-sec > h3, .mm-callout > h3 { margin: 0 0 0.3rem; }
.mm-sec p { margin: 0; }
.mm-plain { font-size: 1.03rem; }
.mm-chiprow { display: flex; flex-wrap: wrap; gap: 0.35rem; }
.mm-cchip { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.1rem; padding: 0.15rem 0.55rem 0.15rem 0.6rem; border: 1px solid var(--border-strong); border-left: 5px solid var(--tone, var(--border-strong)); border-radius: 6px; background: var(--surface); color: var(--text); font-size: 0.92rem; font-weight: 600; line-height: 1.2; text-decoration: none; }
.mm-cchip:hover { background: var(--surface-2); }
.mm-cchip[data-state="faded"] { border-style: dashed; border-left-style: solid; }
.mm-cchip[data-state="hidden"] { border-style: dotted; border-left-style: solid; color: var(--text-muted); }
.mm-cchip-level { color: var(--text-muted); font-size: 0.72rem; font-weight: 700; font-family: var(--font-mono); }
.mm-needs { margin: 0; padding: 0; list-style: none; display: grid; gap: 0.35rem; }
.mm-need { display: grid; gap: 0.25rem; padding-left: 0.6rem; border-left: 3px solid var(--mm-anc); }
.mm-need-link { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 0.5rem; min-height: 2.75rem; align-items: center; }
.mm-need-short { grid-column: 1 / -1; color: var(--text-muted); font-size: 0.82rem; font-weight: 400; }
.mm-then > summary { min-height: 1.75rem; display: inline-flex; align-items: center; gap: 0.3rem; color: var(--text-muted); font-size: 0.85rem; font-weight: 600; cursor: pointer; }
.mm-then[open] > summary { margin-bottom: 0.3rem; }
.mm-then .mm-cchip { font-size: 0.86rem; font-weight: 500; }
.mm-trace { display: grid; gap: 0.5rem; padding: 0.6rem 0.7rem; border: 1.5px solid var(--mm-anc); border-radius: var(--radius-sm); background: var(--surface-2); }
.mm-trace-label { font-weight: 700; font-size: 0.95rem; }
.mm-trace-select { width: 100%; min-height: var(--tap); padding: 0 0.6rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); font: inherit; }
.mm-trace-head { margin: 0; font-size: 0.93rem; }
.mm-ladder { margin: 0; padding: 0; list-style: none; display: grid; }
.mm-rung-li { display: grid; justify-items: start; }
.mm-rung { display: grid; grid-template-columns: auto auto minmax(0, 1fr); gap: 0 0.5rem; align-items: baseline; width: 100%; min-height: 2.75rem; padding: 0.35rem 0.6rem; border: 1px solid var(--border-strong); border-left: 5px solid var(--tone, var(--border-strong)); border-radius: 6px; background: var(--surface); color: var(--text); text-decoration: none; }
.mm-rung:hover { background: var(--surface-2); }
.mm-rung[aria-current="step"] { outline: 3px solid var(--focus); outline-offset: -1px; }
.mm-rung-level { color: var(--text-muted); font-family: var(--font-mono); font-size: 0.74rem; font-weight: 700; }
.mm-rung-title { font-weight: 650; }
.mm-rung-no { display: inline-grid; place-items: center; width: 1.35rem; height: 1.35rem; align-self: center; border-radius: 999px; background: var(--mm-anc); color: var(--surface); font-family: var(--font-mono); font-size: 0.74rem; font-weight: 800; }
.mm-rung[aria-current="step"] .mm-rung-no { background: var(--focus); }
.mm-rung-short { grid-column: 3; color: var(--text-muted); font-size: 0.84rem; }
.mm-rung-arrow { margin: 0.1rem 0 0.1rem 1.1rem; padding-left: 0.6rem; border-left: 2.5px solid var(--mm-anc); color: var(--mm-anc); font-size: 0.78rem; font-weight: 700; line-height: 1.5; }
.mm-routes { display: flex; flex-wrap: wrap; gap: 0.35rem; align-items: center; }
.mm-routes-label { font-size: 0.74rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.mm-route { min-height: 2.2rem; padding: 0.15rem 0.6rem; border: 1px solid var(--border-strong); border-radius: 999px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.86rem; cursor: pointer; }
.mm-route[aria-pressed="true"] { border-color: var(--mm-anc); box-shadow: inset 0 0 0 1px var(--mm-anc); font-weight: 700; }
.mm-route-tag { color: var(--mm-anc); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; }
.mm-route-n { color: var(--text-muted); font-family: var(--font-mono); font-size: 0.78rem; }
.mm-trace-clear { justify-self: start; min-height: 2.2rem; font-size: 0.9rem; }
.mm-depth { margin-top: 0.7rem; min-height: 2.2rem; padding: 0.2rem 0.7rem; border: 1px dashed var(--border-strong); border-radius: 6px; background: transparent; color: var(--text-muted); font: inherit; font-size: 0.86rem; text-align: left; cursor: pointer; }
.mm-depth:hover { color: var(--text); background: var(--surface-2); }
.mm-depth[aria-pressed="true"] { border-style: solid; color: var(--text); }
.mm-sec-needs .kicker { color: var(--mm-anc); }
.mm-sec-feeds .kicker { color: var(--mm-desc); }
.mm-callout { margin-top: 0.85rem; padding: 0.6rem 0.75rem; border: 1.5px dashed var(--mm-vs); border-radius: var(--radius-sm); }
.mm-callout .kicker { color: var(--mm-vs); }
.mm-callout p { margin: 0.4rem 0; }
.mm-compare-btn { min-height: 2.3rem; font-size: 0.9rem; border-color: var(--mm-vs); }
.mm-problems { margin: 0; padding: 0; list-style: none; display: grid; gap: 0.25rem; }
.mm-problems li[hidden] { display: none; }
.mm-problems a { display: flex; gap: 0.5rem; align-items: center; min-height: 2.1rem; padding: 0.2rem 0.5rem; border: 1px solid var(--border); border-radius: 6px; color: var(--text); text-decoration: none; font-size: 0.93rem; }
.mm-problems a:hover { background: var(--surface-2); }
.mm-more { min-height: 2.2rem; margin-top: 0.3rem; font-size: 0.9rem; }
.mm-place { min-height: 2.3rem; font-size: 0.95rem; }
.mm-foot { margin: 0.8rem 0 0; font-size: 0.85rem; }
.mm-versus { display: grid; gap: 0.5rem; margin-top: 0.5rem; }
.mm-versus-card { min-width: 0; padding: 0.55rem 0.7rem; border: 1px solid var(--border-strong); border-top: 4px solid var(--tone, var(--border-strong)); border-radius: var(--radius-sm); }
.mm-versus-title { font-weight: 700; font-size: 1.02rem; color: var(--text); }
.mm-versus-statement { margin: 0.3rem 0 0; font-size: 0.95rem; }
.mm-sides { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0.6rem 0 0; padding: 0; list-style: none; }
.mm-sides li { padding: 0.25rem 0.6rem; border: 1.5px solid var(--mm-vs); border-radius: 6px; font-weight: 650; }
.mm-diff { margin: 0; padding: 0; list-style: none; display: grid; gap: 0.4rem; }
.mm-diff li { padding-left: 0.7rem; border-left: 3px solid var(--border-strong); }
.mm-diff li[data-trap] { border-left-color: var(--bad); }

/* ---- list view */
.mm-list { position: absolute; inset: 0; overflow: auto; padding: 0.75rem 0.9rem 1rem; background: var(--bg); }
.mm-list-level + .mm-list-level { margin-top: 1rem; }
.mm-list-head { margin: 0 0 0.4rem; font-size: 1.1rem; }
.mm-list-note { margin-left: 0.6rem; color: var(--text-muted); font-family: var(--font); font-size: 0.85rem; font-weight: 400; }
.mm-list-items { margin: 0; padding: 0; list-style: none; display: grid; gap: 0.35rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr)); }
.mm-list-item { display: grid; gap: 0.05rem; height: 100%; padding: 0.4rem 0.6rem; border: 1px solid var(--border-strong); border-left: 5px solid var(--tone, var(--border-strong)); border-radius: 6px; background: var(--surface); color: var(--text); text-decoration: none; }
.mm-list-item:hover { background: var(--surface-2); }
.mm-list-item[aria-current="true"] { outline: 3px solid var(--focus); outline-offset: 1px; }
.mm-list-item[data-state="faded"] { border-style: dashed; border-left-style: solid; background: transparent; }
.mm-list-tag { justify-self: start; color: var(--text-muted); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
.mm-list-item[data-rel="need"], .mm-list-item[data-rel="path"] { box-shadow: inset 0 0 0 2px var(--mm-anc); }
.mm-list-item[data-rel="feed"] { box-shadow: inset 0 0 0 2px var(--mm-desc); }
.mm-list-item[data-rel="need"] .mm-list-title::before, .mm-list-item[data-rel="path"] .mm-list-title::before { content: "needs · "; color: var(--mm-anc); font-size: 0.74rem; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; }
.mm-list-item[data-rel="path"] .mm-list-title::before { content: "chain · "; }
.mm-list-item[data-rel="feed"] .mm-list-title::before { content: "powers · "; color: var(--mm-desc); font-size: 0.74rem; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; }
.mm-list[data-sheet="on"] .mm-list-item:not([data-sheet]) { opacity: 0.3; }
.mm-list-title { font-weight: 650; }
.mm-list-short { color: var(--text-muted); font-size: 0.86rem; }

/* ---- legend */
.mm-legend { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); padding: var(--space-3); border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
.mm-legend .mm-title { font-size: 1.15rem; }
.mm-legend p { margin: 0 0 0.4rem; }
.mm-howto { margin: 0 0 0.5rem; padding-left: 1.2rem; display: grid; gap: 0.2rem; }
.mm-keys-note { font-size: 0.9rem; }
.mm-keys h2 { margin: 0 0 0.35rem; }
.mm-key { margin: 0 0 0.8rem; padding: 0; list-style: none; display: grid; gap: 0.3rem; font-size: 0.93rem; }
.mm-key li { display: grid; grid-template-columns: 2.2rem minmax(0, 1fr); gap: 0.5rem; align-items: center; }
.mm-key-swatch { width: 2.2rem; height: 1rem; border-radius: 4px; border: 1px solid var(--border-strong); border-left: 0.6rem solid var(--tone); background: var(--surface); }
.mm-key-box { width: 2.2rem; height: 1rem; border-radius: 4px; border: 1.2px solid var(--border-strong); background: var(--surface); position: relative; overflow: hidden; }
.mm-key-box[data-kind="theorem"] { border: 2.4px solid var(--bad); }
.mm-key-box[data-kind="rule"] { border-style: dashed; }
.mm-key-box[data-sheet]::after { content: ""; position: absolute; top: 0; right: 0; border-style: solid; border-width: 0 0.6rem 0.6rem 0; border-color: transparent var(--accent) transparent transparent; }
.mm-key-box[data-state="faded"] { opacity: 0.5; }
.mm-key-neq { justify-self: center; display: inline-grid; place-items: center; width: 1.25rem; height: 1.25rem; border-radius: 999px; background: var(--mm-vs); color: var(--surface); font-weight: 800; font-size: 0.85rem; }
.mm-key-line { height: 0; border-top: 3px solid var(--mm-anc); }
.mm-key-line[data-chain="desc"] { border-top-color: var(--mm-desc); }

/* ---- phones: tighter chrome, controls in a strip above the map, bottom sheet with a peek height */
@media (max-width: 47.99rem) {
  .mm-header .station-lede { display: none; }
  .mm-header h1 { font-size: 1.3rem; margin: 0; }
  .mm-root { gap: 0.4rem; }
  .mm-bar { position: relative; }
  .mm-search { flex: 1 1 6rem; position: static; }
  .mm-tool-n { display: none; }
  .mm-pairs-toggle { display: inline-flex; }
  .mm-pairs-label { display: none; }
  .mm-pairs[data-open="false"] { display: none; }
  .mm-stage, .mm-stage[data-panel="open"] { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .mm-side { grid-column: 1; grid-row: 1; width: auto; flex-direction: row; align-items: center; gap: 0.25rem; padding: 0.3rem; border-right: 0; border-bottom: 1px solid var(--border); overflow-x: auto; scrollbar-width: none; }
  .mm-main { grid-column: 1; grid-row: 2; }
  .mm-zoom { flex-direction: row; gap: 0.25rem; }
  .mm-zbtn { width: 2.3rem; min-height: 2.5rem; }
  .mm-pairs-word { display: none; }
  .mm-pairs-toggle { min-width: var(--tap); min-height: var(--tap); justify-content: center; }
  .mm-rail { display: none; }
  .mm-level-select { display: block; flex: 1 1 3.6rem; min-width: 3.6rem; min-height: var(--tap); padding: 0 0.4rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); font: inherit; font-size: 1rem; }
  .mm-side .mm-tool { flex: none; min-height: var(--tap) !important; padding: 0 0.6rem !important; font-size: 0.86rem; }
  .mm-stage[data-panel="open"] .mm-list { padding-bottom: 9.5rem; }
  .mm-panel { position: fixed; z-index: 40; top: auto; left: 0; right: 0; bottom: 0; width: auto; display: flex; flex-direction: column; padding: 0 var(--space-3) calc(var(--space-3) + env(safe-area-inset-bottom, 0px)); border-radius: 16px 16px 0 0; border-width: 1px 0 0; border-top: 5px solid var(--tone, var(--border-strong)); box-shadow: 0 -6px 24px rgb(0 0 0 / 0.28); max-height: var(--mm-sheet-max, 62vh); }
  .mm-panel > * { flex: none; }
  .mm-panel[data-sheet="peek"] { max-height: var(--mm-peek, 7.9rem); overflow: hidden; cursor: pointer; }
  .mm-panel > .mm-peek-chain { display: block; order: -2; margin: 0 0 0.6rem; font-size: 0.9rem; color: var(--text-muted); }
  .mm-panel > .mm-peek-chain strong { color: var(--mm-anc); }
  .mm-panel[data-sheet="open"] > .mm-peek-chain { display: none; }
  .mm-panel-top { order: -4; height: 1.6rem; justify-content: center; background: var(--surface); }
  .mm-panel .mm-title { order: -3; font-size: 1.15rem; margin: 0 2.6rem 0.2rem 0; }
  .mm-panel > .mm-formula { order: -2; margin: 0.2rem 0 0.5rem; padding: 0.4rem 0.5rem; }
  .mm-panel[data-sheet="peek"] > .mm-formula { overflow: hidden; }
  .mm-sheet-grip { display: flex; align-items: center; justify-content: center; gap: 0.5rem; width: 100%; height: 1.6rem; padding: 0 3rem; border: 0; background: transparent; color: var(--text-muted); font: inherit; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; cursor: pointer; touch-action: none; }
  .mm-sheet-bar { width: 2.4rem; height: 0.28rem; border-radius: 999px; background: var(--border-strong); }
  .mm-x { position: absolute; top: 0.2rem; right: -0.3rem; width: 2.75rem; height: 2.75rem; }
  .mm-meta { margin: 0.1rem 0 0.4rem; }
}
@media (min-width: 48rem) {
  .mm-versus[data-n="2"] { grid-template-columns: minmax(0, 1fr); }
}
@media (prefers-reduced-motion: no-preference) {
  .mm-node, .mm-edge, .mm-vs-link { transition: opacity 140ms ease; }
}

/* ---- lenses: Ideas, Motion, Algebra (js/mindmap/lenses.js) */
.mm-lens-row { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; min-width: 0; }
.mm-lens-label { flex: none; }
.mm-lens { flex: none; }
.mm-lens > button { min-width: 4.5rem; }
.mm-lens > button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.mm-lens-hint { flex: 1 1 12rem; min-width: 0; margin: 0; color: var(--text-muted); font-size: 0.92rem; line-height: 1.3; }
.mm-poster-bg { fill: var(--surface); }
.mm-poster { pointer-events: none; }
.mm-poster-frame { fill: none; stroke: var(--border); stroke-width: 1; pointer-events: none; }
.mm-poster-none { fill: var(--text-muted); font-size: 11px; }
.mm-node:hover .mm-poster-frame, .mm-node.is-sel .mm-poster-frame { stroke: var(--output); stroke-width: 2; }
.mm-node[data-state="faded"] .mm-poster { opacity: 0.5; }
.mm-svg[data-lod="far"] .mm-poster, .mm-svg[data-lod="far"] .mm-poster-bg, .mm-svg[data-lod="far"] .mm-poster-frame, .mm-svg[data-lod="far"] .mm-poster-none { display: none; }
.mm-live { position: absolute; z-index: 2; left: 0; top: 0; pointer-events: none; border-radius: 5px; background: var(--surface); box-shadow: 0 0 0 2px var(--output), 0 6px 18px rgb(0 0 0 / 0.18); }
.mm-live[hidden] { display: none; }
.mm-svg[data-lens="algebra"] .mm-node[data-alg="none"] { --tone: var(--border-strong); }
.mm-svg[data-lens="algebra"] .mm-node[data-alg="none"] .mm-box { stroke: var(--border-strong); stroke-width: 1.2; stroke-dasharray: 1.5 4; }
.mm-svg[data-lens="algebra"] .mm-node[data-alg="none"] .mm-t { fill-opacity: 0.72; }
.mm-svg[data-lens="algebra"] .mm-node[data-alg="on"] .mm-box { fill: color-mix(in srgb, var(--tone) 13%, var(--surface)); stroke: var(--tone); stroke-width: 2; stroke-dasharray: none; }
.mm-svg[data-lens="algebra"] .mm-node[data-alg="on"] .mm-alg-s { fill: var(--text); font-weight: 600; }
.mm-svg[data-lens="algebra"] .mm-node.is-sel .mm-box, .mm-svg[data-lens="algebra"] .mm-node:focus-visible .mm-box { stroke: var(--focus); stroke-width: 3.5; stroke-dasharray: none; }
.mm-alg-jump { cursor: pointer; }
.mm-alg-jump circle { fill: var(--tone); stroke: var(--surface); stroke-width: 1.5; }
.mm-alg-jump path { fill: none; stroke: var(--surface); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.mm-svg[data-lod="far"] .mm-alg-jump { display: none; }
.mm-list-item.has-poster { grid-template-columns: 6.2rem minmax(0, 1fr); column-gap: 0.6rem; align-content: center; }
.mm-list-item.has-poster > * { grid-column: 2; }
.mm-list-item.has-poster > .mm-list-poster { grid-column: 1; grid-row: 1 / span 3; align-self: center; width: 6.2rem; height: auto; aspect-ratio: 168 / 72; border: 1px solid var(--border); border-radius: 4px; background: var(--surface); }
.mm-list-poster-none { display: block; border-style: dashed !important; }
.mm-list-item[data-alg="none"] { --tone: var(--border-strong); border-style: dotted; border-left-style: solid; }
.mm-list-item[data-alg="none"] .mm-list-short { font-style: italic; }
.mm-list-item[data-alg="on"] { background: color-mix(in srgb, var(--tone) 10%, var(--surface)); }
.mm-lensbox { min-width: 0; margin: 0.5rem 0 0.8rem; }
.mm-lensbox .mom { max-width: none; }
.mm-lensbox .sx { margin-top: 0; }
.mm-alg-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-bottom: 0.3rem; }
.mm-alg-chip { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.1rem 0.6rem; border: 1.5px solid var(--tone, var(--border-strong)); border-radius: 999px; font-size: 0.88rem; font-weight: 650; }
.mm-alg-dot { width: 0.65rem; height: 0.65rem; border-radius: 50%; background: var(--tone, var(--border-strong)); }
.mm-alg-caption, .mm-alg-none { margin: 0.2rem 0 0.5rem; }
.mm-alg-go { display: inline-flex; align-items: center; min-height: 2.4rem; margin: 0 0 0.5rem; text-decoration: none; }
.mm-key-box[data-alg="none"] { border: 1.5px dotted var(--border-strong); }
.mm-key-blurb { color: var(--text-muted); }
.mm-lens-note { margin: 0 0 0.6rem; font-size: 0.93rem; }
@media (max-width: 47.99rem) {
  .mm-lens-label { display: none; }
  .mm-lens { display: flex; width: 100%; }
  .mm-lens > button { flex: 1 1 0; min-width: 0; }
  .mm-lens-hint { flex-basis: 100%; font-size: 0.84rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mm-list-item.has-poster { grid-template-columns: 7.4rem minmax(0, 1fr); min-height: 3.6rem; }
  .mm-list-item.has-poster > .mm-list-poster { width: 7.4rem; }
}
/* ---- nothing sits over or beside the map: the details are a plain block below it (and, in Circles, inside the picked circle) */
.mm-stage[data-panel="open"] { grid-template-columns: auto minmax(0, 1fr); }
.mm-panel { grid-column: auto; overflow: visible; margin-top: 0.7rem; border: 1px solid var(--border-strong); border-top: 5px solid var(--tone, var(--border-strong)); border-radius: var(--radius); }
.mm-panel.mm-inmap { margin: 0; padding: 0.1rem 0.2rem; border: 0; border-radius: 0; background: none; text-align: left; font-size: 0.92rem; }
.mm-panel.mm-inmap .mm-panel-top { height: 0; }
.mm-level-list { display: flex; flex-wrap: wrap; gap: 0.35rem; margin: 0.5rem 0 0; padding: 0; list-style: none; }
.mm-level-list button { min-height: 2.3rem; padding: 0 0.7rem; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.86rem; cursor: pointer; }
.mm-level-list button:hover { background: var(--surface-2); border-color: var(--border-strong); }
@media (max-width: 47.99rem) {
  .mm-stage, .mm-stage[data-panel="open"] { grid-template-columns: minmax(0, 1fr); }
  .mm-stage[data-panel="open"] .mm-list { padding-bottom: 1rem; }
  .mm-panel, .mm-panel[data-sheet="peek"] { position: static; z-index: auto; max-height: none; overflow: visible; cursor: auto; box-shadow: none; border-width: 1px; border-top-width: 5px; border-radius: var(--radius); padding: 0.6rem var(--space-3) var(--space-3); }
  .mm-panel-top { height: 0; background: none; }
  .mm-sheet-grip { display: none; }
}
`;
