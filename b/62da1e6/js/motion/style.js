// js/motion/style.js — the CSS of the moment player.
// Injected once with addStyle('motion', CSS). Tokens only: both themes come for free.
export const CSS = `
.mom { display: grid; gap: var(--space-2); min-width: 0; max-width: 46rem; padding: var(--space-2); border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
.mom:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.mom-compact { max-width: 38rem; }
.mom-caption { margin: 0; font-size: 0.98rem; line-height: 1.4; }
.mom-stage { position: relative; min-width: 0; border-radius: var(--radius-sm); overflow: hidden; background: var(--surface); border: 1px solid var(--border); }
.mom-canvas { display: block; width: 100%; height: 14rem; cursor: pointer; touch-action: pan-y; }
.mom-beat { margin: 0; min-height: 1.3em; font-size: 0.9rem; font-weight: 600; color: var(--text); }
.mom-beat::before { content: "Now: "; font-weight: 700; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.mom-beat:empty::before { content: ""; }
.mom-ruler { display: grid; gap: 0; min-width: 0; user-select: none; -webkit-user-select: none; }
.mom-ruler-head, .mom-times { display: flex; justify-content: space-between; gap: var(--space-2); font-size: 0.74rem; font-weight: 600; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.mom-ruler-head { margin-bottom: 3px; }
.mom-times { margin-top: 3px; }
.mom-now { color: var(--text); }
.mom-track { position: relative; min-width: 0; cursor: ew-resize; touch-action: none; border-radius: 4px; }
.mom-track:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
.mom-whole { height: 14px; background: var(--surface-2); border: 1px solid var(--border); }
.mom-whole::after { content: ""; position: absolute; inset: -9px 0; }
.mom-lens { height: 30px; background: color-mix(in srgb, var(--output) 13%, var(--surface)); border: 1.5px solid var(--output); }
.mom-window { position: absolute; top: -1px; bottom: -1px; min-width: 3px; background: color-mix(in srgb, var(--output) 38%, transparent); border: 1.5px solid var(--output); border-radius: 3px; box-sizing: border-box; pointer-events: none; }
.mom-funnel { display: block; width: 100%; height: 14px; }
.mom-funnel polygon { fill: color-mix(in srgb, var(--output) 13%, transparent); stroke: var(--output); stroke-width: 1; vector-effect: non-scaling-stroke; stroke-dasharray: 3 3; }
.mom-tick, .mom-fine, .mom-mark, .mom-head { position: absolute; top: 0; bottom: 0; pointer-events: none; }
.mom-tick { width: 2px; margin-left: -1px; background: var(--text-muted); opacity: 0.75; }
.mom-fine { width: 1px; top: 60%; background: var(--border-strong); opacity: 0.7; }
.mom-mark { width: 0; margin-left: -1px; border-left: 2px dashed var(--polar); }
.mom-lens .mom-mark::after { content: "the moment"; position: absolute; left: 5px; top: 1px; font-size: 0.66rem; font-weight: 700; letter-spacing: 0.04em; color: var(--polar); white-space: nowrap; }
.mom-head { width: 3px; margin-left: -1.5px; top: -3px; bottom: -3px; border-radius: 2px; background: var(--text); box-shadow: 0 0 0 1.5px var(--surface); }
.mom-lens .mom-head { width: 4px; margin-left: -2px; }
.mom-lens .mom-head[data-out="true"] { opacity: 0.25; }
.mom-controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); min-width: 0; }
.mom-btn { min-height: 2.5rem; padding: 0 0.85rem; font-size: 0.92rem; }
.mom-btn[aria-pressed="true"], .mom-btn[data-on="true"] { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.mom-speed > button { min-height: 2.2rem; padding: 0 0.7rem; font-size: 0.9rem; font-variant-numeric: tabular-nums; }
.mom[data-mode="whole"] .mom-window { opacity: 0.45; }
.mom-missing { margin: 0; }
@media (max-width: 47.99rem) {
  .mom-whole::after { inset: -22px 0 -8px; }
  .mom-lens::after { content: ""; position: absolute; inset: -6px 0 -8px; }
}
@media (max-width: 30rem) {
  .mom { padding: var(--space-2) 0.4rem; }
  .mom-btn { padding: 0 0.7rem; }
  .mom-speed > button { padding: 0 0.6rem; }
}
@media print { .mom { display: none !important; } }

`;
