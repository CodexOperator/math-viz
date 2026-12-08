// js/motion/story-style.js — the CSS of the story player (js/motion/story.js). Injected once. Tokens only: both
// themes come for free. Phone first: every line of words is 15 px or more.
export const CSS = `
.story { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-3); min-width: 0; }
.story:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
.story-main, .story-side { display: grid; gap: var(--space-2); min-width: 0; align-content: start; }
.story-stage { min-width: 0; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid var(--border); background: var(--surface); }
.story-canvas { display: block; width: 100%; height: 20rem; touch-action: pan-y; }
.story-canvas.story-grab { cursor: default; }
.story-hint { margin: 0; font-size: 0.95rem; color: var(--text-muted); }
.story-chips { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
.story-chips-label { font-size: 0.95rem; font-weight: 700; color: var(--text-muted); }
.story-chips .chip { min-height: var(--tap); font-size: 0.95rem; }
.story-chips .chip[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.story-track { position: relative; display: flex; gap: 3px; height: 18px; cursor: ew-resize; touch-action: none; user-select: none; -webkit-user-select: none; border-radius: 4px; }
.story-track::after { content: ""; position: absolute; inset: -12px 0; }
.story-track:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
.story-seg { flex: 1 1 0; min-width: 4px; background: var(--surface-2); border: 1px solid var(--border-strong); border-radius: 3px; }
.story-head { position: absolute; top: -5px; bottom: -5px; width: 4px; margin-left: -2px; border-radius: 2px; background: var(--text); box-shadow: 0 0 0 2px var(--surface); pointer-events: none; }
.story-controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
.story-controls .btn { min-height: var(--tap); font-size: 1rem; }
.story-play { min-width: 7.5rem; }
.story-step { min-width: var(--tap); padding: 0 0.6rem; }
.story-time { font-size: 0.95rem; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.story-voice[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.story-now { padding: var(--space-3); border: 1px solid var(--border); border-left: 4px solid var(--accent); border-radius: var(--radius-sm); background: var(--surface-2); }
.story-count { margin: 0; font-size: 0.82rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); }
.story-title { margin: 0.2rem 0 0.4rem; font-size: 1.15rem; line-height: 1.3; }
.story-words { margin: 0; font-size: 1.05rem; line-height: 1.55; }
.story-num { font-weight: 700; font-variant-numeric: tabular-nums; }
.story-num-changed { color: var(--output); }
.story-live { margin: var(--space-2) 0 0; font-size: 0.95rem; line-height: 1.45; color: var(--text); }
.story-live-k { font-weight: 700; color: var(--text-muted); }
.story-rail { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.story-rail-btn { display: flex; gap: var(--space-2); align-items: baseline; width: 100%; min-height: var(--tap); padding: 0.35rem 0.6rem; text-align: left; font: inherit; font-size: 1rem; color: var(--text); background: transparent; border: 1px solid transparent; border-radius: var(--radius-sm); cursor: pointer; }
.story-rail-btn:hover { background: var(--surface-2); }
.story-rail-btn:focus-visible { outline: 3px solid var(--focus); outline-offset: 1px; }
.story-rail-btn[aria-current="step"] { background: var(--surface-2); border-color: var(--accent); font-weight: 700; }
.story-rail-n { flex: none; min-width: 1.4rem; font-variant-numeric: tabular-nums; color: var(--text-muted); }
@media (min-width: 60rem) {
  .story { grid-template-columns: minmax(0, 1fr) minmax(17rem, 21rem); align-items: start; }
}
@media print { .story { display: none !important; } }
`;
