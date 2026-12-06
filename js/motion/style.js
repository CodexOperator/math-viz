// js/motion/style.js — the CSS of the moment player and of the "See it move" / "Watch the algebra" row.
// Injected once with addStyle('motion', CSS). Tokens only: both themes come for free.
export const CSS = `
.mo { display: grid; gap: var(--space-2); min-width: 0; max-width: 46rem; padding: var(--space-2); border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
.mo:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.mo-compact { max-width: 38rem; }
.mo-caption { margin: 0; font-size: 0.98rem; line-height: 1.4; }
.mo-stage { position: relative; min-width: 0; border-radius: var(--radius-sm); overflow: hidden; background: var(--surface); border: 1px solid var(--border); }
.mo-canvas { display: block; width: 100%; height: 14rem; cursor: pointer; touch-action: pan-y; }
.mo-beat { margin: 0; min-height: 1.3em; font-size: 0.9rem; font-weight: 600; color: var(--text); }
.mo-beat::before { content: "Now: "; font-weight: 700; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.mo-beat:empty::before { content: ""; }
.mo-ruler { display: grid; gap: 0; min-width: 0; user-select: none; -webkit-user-select: none; }
.mo-ruler-head, .mo-times { display: flex; justify-content: space-between; gap: var(--space-2); font-size: 0.74rem; font-weight: 600; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.mo-ruler-head { margin-bottom: 3px; }
.mo-times { margin-top: 3px; }
.mo-now { color: var(--text); }
.mo-track { position: relative; min-width: 0; cursor: ew-resize; touch-action: none; border-radius: 4px; }
.mo-track:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
.mo-whole { height: 14px; background: var(--surface-2); border: 1px solid var(--border); }
.mo-whole::after { content: ""; position: absolute; inset: -9px 0; }
.mo-lens { height: 30px; background: color-mix(in srgb, var(--output) 13%, var(--surface)); border: 1.5px solid var(--output); }
.mo-window { position: absolute; top: -1px; bottom: -1px; min-width: 3px; background: color-mix(in srgb, var(--output) 38%, transparent); border: 1.5px solid var(--output); border-radius: 3px; box-sizing: border-box; pointer-events: none; }
.mo-funnel { display: block; width: 100%; height: 14px; }
.mo-funnel polygon { fill: color-mix(in srgb, var(--output) 13%, transparent); stroke: var(--output); stroke-width: 1; vector-effect: non-scaling-stroke; stroke-dasharray: 3 3; }
.mo-tick, .mo-fine, .mo-mark, .mo-head { position: absolute; top: 0; bottom: 0; pointer-events: none; }
.mo-tick { width: 2px; margin-left: -1px; background: var(--text-muted); opacity: 0.75; }
.mo-fine { width: 1px; top: 60%; background: var(--border-strong); opacity: 0.7; }
.mo-mark { width: 0; margin-left: -1px; border-left: 2px dashed var(--polar); }
.mo-lens .mo-mark::after { content: "the moment"; position: absolute; left: 5px; top: 1px; font-size: 0.66rem; font-weight: 700; letter-spacing: 0.04em; color: var(--polar); white-space: nowrap; }
.mo-head { width: 3px; margin-left: -1.5px; top: -3px; bottom: -3px; border-radius: 2px; background: var(--text); box-shadow: 0 0 0 1.5px var(--surface); }
.mo-lens .mo-head { width: 4px; margin-left: -2px; }
.mo-lens .mo-head[data-out="true"] { opacity: 0.25; }
.mo-controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); min-width: 0; }
.mo-btn { min-height: 2.5rem; padding: 0 0.85rem; font-size: 0.92rem; }
.mo-btn[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.mo-speed > button { min-height: 2.2rem; padding: 0 0.7rem; font-size: 0.9rem; font-variant-numeric: tabular-nums; }
.mo[data-mode="whole"] .mo-window { opacity: 0.45; }
.mo-missing { margin: 0; }
@media (max-width: 30rem) {
  .mo { padding: var(--space-2) 0.4rem; }
  .mo-btn { padding: 0 0.7rem; }
  .mo-speed > button { padding: 0 0.6rem; }
}
@media print { .mo, .sx-row { display: none !important; } }

/* The row of extras under a step: "See it move", "Watch the algebra". */
.sx { display: grid; gap: var(--space-2); min-width: 0; margin-top: var(--space-2); }
.sx-row { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.sx-btn { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.3rem; padding: 0 0.8rem; border: 1.5px solid var(--border-strong); border-radius: 999px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.9rem; font-weight: 600; cursor: pointer; }
.sx-btn:hover { background: var(--surface-2); }
.sx-btn:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.sx-btn[aria-expanded="true"] { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.sx-btn svg { width: 1rem; height: 1rem; flex: none; }
.sx-btn[data-kind="move"] svg { color: var(--output); }
.sx-btn[data-kind="algebra"] svg { color: var(--polar); }
.sx-btn[aria-expanded="true"] svg { color: inherit; }
.sx-host { min-width: 0; }
.sx-host:empty { display: none; }
`;
