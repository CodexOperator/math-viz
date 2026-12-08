// js/field/dial.js — a small round dial: turn it with a finger, a mouse or the arrow keys. It is a slider to a screen
// reader (role="slider"). Browser only; styles itself from the site's tokens.
//
//   const dial = createDial({
//     label: 'Place along the contour',     // the accessible name
//     min: 0, max: 1, step: 0.01, value: 0,
//     wrap: false,                          // true: a full turn with no stop (0 and max meet)
//     text: (v) => '42%',                   // the short text in the middle (and aria-valuetext unless say is given)
//     say: (v) => '42 percent',             // optional aria-valuetext
//     onInput(v, { final }) {},             // while turning, and once more with final: true when let go
//     size: 52,                             // CSS pixels across (the tap target is never under 44)
//   });
//   dial.el          the element to place;   dial.value (get / set);   dial.destroy()
const SVGNS = 'http://www.w3.org/2000/svg';
const TAU = 2 * Math.PI;
const CSS = `
.fd-dial { position: relative; flex: 0 0 auto; display: inline-grid; place-items: center; border-radius: 50%; background: color-mix(in srgb, var(--surface) 88%, transparent); border: 1.5px solid var(--border-strong); color: var(--text); cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
.fd-dial:active { cursor: grabbing; }
.fd-dial:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.fd-dial svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.fd-dial .fd-track { fill: none; stroke: var(--border); stroke-width: 4; stroke-linecap: round; }
.fd-dial .fd-fill { fill: none; stroke: var(--polar); stroke-width: 4; stroke-linecap: round; }
.fd-dial .fd-knob { fill: var(--text); stroke: var(--surface); stroke-width: 1.5; }
.fd-dial .fd-text { position: relative; font-size: 0.68rem; font-weight: 700; line-height: 1; pointer-events: none; text-align: center; }
`;
let styleEl = null;
let users = 0;

export function createDial({ label, min = 0, max = 1, step = 0.01, value = 0, wrap = false, text = (v) => String(v), say = null, onInput = () => {}, size = 52 }) {
  if (!styleEl) { styleEl = document.createElement('style'); styleEl.setAttribute('data-for', 'field-dial'); styleEl.textContent = CSS; document.head.appendChild(styleEl); }
  users += 1;
  const el = document.createElement('div');
  el.className = 'fd-dial';
  el.tabIndex = 0;
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-label', label);
  el.setAttribute('aria-valuemin', String(min));
  el.setAttribute('aria-valuemax', String(max));
  el.style.width = `${Math.max(44, size)}px`;
  el.style.height = `${Math.max(44, size)}px`;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100');
  svg.setAttribute('aria-hidden', 'true');
  const mk = (tag, cls) => { const n = document.createElementNS(SVGNS, tag); n.setAttribute('class', cls); svg.append(n); return n; };
  const track = mk('path', 'fd-track');
  const fill = mk('path', 'fd-fill');
  const knob = mk('circle', 'fd-knob');
  knob.setAttribute('r', '7');
  const mid = document.createElement('span');
  mid.className = 'fd-text';
  el.append(svg, mid);

  // Angles are measured clockwise from the top. A wrapping dial uses the full turn; the other leaves a gap below.
  const A0 = wrap ? 0 : -0.75 * Math.PI;
  const SPAN = wrap ? TAU : 1.5 * Math.PI;
  const R = 40;
  const pt = (a) => [R * Math.sin(a), -R * Math.cos(a)];
  const arc = (a, b) => {
    if (b - a >= TAU - 1e-6) return `M0 ${-R}A${R} ${R} 0 1 1 -0.01 ${-R}Z`;
    const [x0, y0] = pt(a);
    const [x1, y1] = pt(b);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${R} ${R} 0 ${b - a > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  track.setAttribute('d', arc(A0, A0 + SPAN));
  let v = value;
  const clamp = (x) => {
    let y = x;
    if (wrap) { const span = max - min; y = min + ((((x - min) % span) + span) % span); } else y = Math.min(max, Math.max(min, x));
    return Math.round(y / step) * step;
  };
  function paint() {
    const f = (v - min) / (max - min);
    const a = A0 + SPAN * f;
    fill.setAttribute('d', f > 1e-4 ? arc(A0, a) : '');
    const [x, y] = pt(a);
    knob.setAttribute('cx', x.toFixed(2));
    knob.setAttribute('cy', y.toFixed(2));
    mid.textContent = text(v);
    el.setAttribute('aria-valuenow', String(Number(v.toFixed(4))));
    el.setAttribute('aria-valuetext', say ? say(v) : text(v));
  }
  const set = (x, final) => { const nv = clamp(x); if (nv !== v || final) { v = nv; paint(); onInput(v, { final: !!final }); } };

  let held = false;
  const fromEvent = (e) => {
    const r = el.getBoundingClientRect();
    let a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2)));   // clockwise from the top
    if (wrap) { if (a < 0) a += TAU; return min + (max - min) * a / TAU; }
    const f = Math.min(1, Math.max(0, (a - A0) / SPAN));
    return min + (max - min) * f;
  };
  const down = (e) => { held = true; try { el.setPointerCapture(e.pointerId); } catch { /* old */ } set(fromEvent(e)); e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true }); };
  const move = (e) => { if (held) { set(fromEvent(e)); e.stopPropagation(); } };
  const up = (e) => { if (held) { held = false; set(v, true); e.stopPropagation(); } };
  const key = (e) => {
    const big = (max - min) / 10;
    const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big }[e.key];
    if (d !== undefined) set(v + d * (e.shiftKey ? 5 : 1), true);
    else if (e.key === 'Home') set(min, true);
    else if (e.key === 'End') set(wrap ? max - step : max, true);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('keydown', key);
  v = clamp(v);
  paint();

  return {
    el,
    get value() { return v; },
    set value(x) { const nv = wrap ? Math.min(max, Math.max(min, x)) : clamp(x); if (nv !== v) { v = nv; paint(); } },
    destroy() {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('keydown', key);
      el.remove();
      users -= 1;
      if (users <= 0 && styleEl) { styleEl.remove(); styleEl = null; users = 0; }
    },
  };
}
