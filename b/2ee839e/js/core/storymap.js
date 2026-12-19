// js/core/storymap.js — the serpentine / vertical story map, generalised from js/stations/home.js (layoutMap), which
// stays untouched. layoutStory is pure geometry; renderStory draws it into an <svg>. Owner: UI agent.
//
//   nodes:   [{ id, num, title, part, threads: ['T4'], dots: [problemId] }]   in map order
//   threads: [{ id, dash }]
//   parts:   { VI: 'Walks that settle (Ch 4)', … }
import { sv } from './rich.js';

export const STORY_WIDE_MIN = 680;
const K = Object.freeze({ PADX: 24, TOP: 64, PITCH: 164, BOTTOM: 104, LANE: 9, PILL_W: 28, PILL_H: 42, CHAR_W: 6.7,
  N_AXIS: 32, N_PITCH: 50, N_PART_H: 30, N_TOP: 8, N_BOTTOM: 12, DOT: 10, DOT_ROW: 8 });

// SVG text has no <sup>: write e^z the Unicode way.
const SUP = { z: 'ᶻ', n: 'ⁿ', x: 'ˣ', 2: '²', 3: '³' };
export const svgTitle = (t) => String(t ?? '').replace(/\^\(([^()]*)\)/g, (m, a) => (a === '−s' || a === '-s' ? '⁻ˢ' : m)).replace(/\^([znx23])/g, (m, c) => SUP[c] || m);

export function wrapLabel(text, maxChars, maxLines = 3) {
  const words = svgTitle(text).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const cand = cur === '' ? w : `${cur} ${w}`;
    if (cand.length <= maxChars || cur === '') cur = cand;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== '') lines.push(cur);
  if (lines.length > maxLines) {
    const keep = lines.slice(0, maxLines);
    keep[maxLines - 1] = keep[maxLines - 1].slice(0, Math.max(1, maxChars - 1)).replace(/[\s-]+$/, '') + '…';
    return keep;
  }
  return lines;
}

export function layoutStory({ nodes: list = [], threads = [], parts: partLabels = {}, width = 360, cols = 6 } = {}) {
  const W = Math.max(280, Math.round(Number(width) || 360));
  const mode = W >= STORY_WIDE_MIN ? 'wide' : 'narrow';
  const laneOf = (k) => ((threads.length - 1) / 2 - k) * K.LANE;
  const nodes = [];
  const parts = [];
  let height;
  let colW = null;
  const partText = (p) => (partLabels[p] ? `${p} · ${partLabels[p]}` : String(p));
  if (mode === 'wide') {
    colW = (W - 2 * K.PADX) / cols;
    const maxChars = Math.floor((colW - 14) / K.CHAR_W);
    list.forEach((s, i) => {
      const row = Math.floor(i / cols);
      const c = i % cols;
      const dir = row % 2 === 0 ? 1 : -1;
      const col = dir > 0 ? c : cols - 1 - c;
      const x = K.PADX + colW * (col + 0.5);
      const y = K.TOP + K.PITCH * row;
      const turn = c === cols - 1 && i + 1 < list.length;
      const ids = s.dots || [];
      const perRow = Math.max(3, Math.min(K.DOT_ROW, Math.floor((colW - 16) / K.DOT)));
      nodes.push({
        id: s.id, i, part: s.part, row, col, dir, x, y, threads: s.threads || [],
        pill: { x: x - K.PILL_W / 2, y: y - K.PILL_H / 2, w: K.PILL_W, h: K.PILL_H },
        num: { x, y: y - 28, anchor: 'middle', text: String(s.num ?? '') },
        label: { x, y: y + 38, anchor: 'middle', lines: wrapLabel(s.title, turn ? Math.min(maxChars - 3, 15) : maxChars) },
        // One row of dots, never two: a second row ran into the next row's headings. Past the row, "+n".
        ...(() => {
          const over = ids.length > perRow;
          const shown = over ? perRow - 2 : ids.length;
          const span = shown + (over ? 2.4 : 0);
          const x0 = x - ((span - 1) / 2) * K.DOT;
          return {
            dots: ids.slice(0, shown).map((pid, j) => ({ problem: pid, x: x0 + j * K.DOT, y: y + 88 })),
            more: over ? { x: x0 + shown * K.DOT - 2, y: y + 91.5, text: `+${ids.length - shown}`, ids: ids.slice(shown) } : null,
          };
        })(),
        hit: { x: x - colW / 2 + 2, y: y - 36, w: colW - 4, h: 136 },
      });
      const first = i === 0 || list[i - 1].part !== s.part;
      if (first || c === 0) {
        // A heading that starts in the last column of a row would run off the map: hang it from the edge instead.
        const atEdge = c === cols - 1;
        const anchor = atEdge ? (dir > 0 ? 'end' : 'start') : dir > 0 ? 'start' : 'end';
        const px = atEdge ? (dir > 0 ? W - 6 : 6) : x - dir * 13;
        parts.push({ part: s.part, text: partText(s.part) + (first ? '' : ' cont.'), cont: !first, x: px, y: y - 46, anchor, node: s.id });
      }
    });
    const rows = Math.ceil(list.length / cols);
    height = K.TOP + K.PITCH * (rows - 1) + K.BOTTOM;
  } else {
    let y = K.N_TOP;
    list.forEach((s, i) => {
      if (i === 0 || list[i - 1].part !== s.part) {
        parts.push({ part: s.part, text: partText(s.part), cont: false, x: 78, y: y + 20, anchor: 'start', node: s.id });
        y += K.N_PART_H;
      }
      const cy = y + K.N_PITCH / 2;
      const ids = s.dots || [];
      const perRow = Math.max(6, Math.floor((W - 90) / K.DOT));
      nodes.push({
        id: s.id, i, part: s.part, row: i, col: 0, dir: 1, x: K.N_AXIS, y: cy, threads: s.threads || [],
        pill: { x: K.N_AXIS - 16, y: cy - 18, w: 32, h: 36 },
        num: { x: 70, y: cy - 5, anchor: 'end', text: String(s.num ?? '') },
        label: { x: 78, y: cy - 5, anchor: 'start', lines: [svgTitle(s.title)] },
        dots: ids.slice(0, ids.length > perRow ? perRow - 3 : perRow).map((pid, j) => ({ problem: pid, x: 82 + j * K.DOT, y: cy + 12 })),
        more: ids.length > perRow ? { x: 82 + (perRow - 3) * K.DOT - 2, y: cy + 15.5, text: `+${ids.length - (perRow - 3)}`, ids: ids.slice(perRow - 3) } : null,
        hit: { x: 0, y: cy - K.N_PITCH / 2, w: W, h: K.N_PITCH },
      });
      y += K.N_PITCH;
    });
    height = y + K.N_BOTTOM;
  }
  const f = (v) => Number(v.toFixed(2));
  const out = threads.map((t, k) => {
    const s = laneOf(k);
    const members = nodes.filter((n) => n.threads.includes(t.id));
    if (!members.length) return { id: t.id, d: '', dash: !!t.dash, stops: [], lane: s };
    const first = members[0].i;
    const last = members[members.length - 1].i;
    const lanePt = (n) => (mode === 'wide' ? { x: n.x, y: n.y - n.dir * s } : { x: n.x - s, y: n.y });
    const seq = nodes.filter((n) => n.i >= first && n.i <= last);
    let d = '';
    seq.forEach((n, idx) => {
      const p = lanePt(n);
      d += (idx === 0 ? 'M' : 'L') + `${f(p.x)} ${f(p.y)}`;
      const nxt = seq[idx + 1];
      if (mode === 'wide' && nxt && nxt.row !== n.row) {
        const right = n.row % 2 === 0;
        const xT = n.x + n.dir * (K.PILL_W / 2 + 6);
        const sign = right ? 1 : -1;
        const rx = colW / 2 - 10 + sign * s;
        const ry = K.PITCH / 2 + sign * s;
        d += `L${f(xT)} ${f(n.y - n.dir * s)}A${f(rx)} ${f(ry)} 0 0 ${right ? 1 : 0} ${f(xT)} ${f(nxt.y - nxt.dir * s)}`;
      }
    });
    return { id: t.id, d, dash: !!t.dash, lane: s, stops: members.map((n) => ({ station: n.id, ...lanePt(n) })) };
  });
  return { mode, width: W, height, colW, nodes, parts, threads: out };
}

// The mark of a thread at a stop. Shape differs per thread so colour is never the only cue.
export function stopMark(threadId, x, y) {
  const g = sv('g', { class: 'stop', 'data-thread': threadId, transform: `translate(${x} ${y})` });
  switch (threadId) {
    case 'T2': g.append(sv('circle', { class: 'stop-ring', r: 4.2 })); break;
    case 'T3': g.append(sv('rect', { class: 'stop-fill', x: -3.6, y: -3.6, width: 7.2, height: 7.2, transform: 'rotate(45)' })); break;
    case 'T4': g.append(sv('rect', { class: 'stop-fill', x: -4, y: -4, width: 8, height: 8, rx: 1 })); break;
    case 'T5': g.append(sv('path', { class: 'stop-half-a', d: 'M0 -4.6A4.6 4.6 0 0 0 0 4.6Z' }), sv('path', { class: 'stop-half-b', d: 'M0 -4.6A4.6 4.6 0 0 1 0 4.6Z' })); break;
    case 'T6': g.append(sv('circle', { class: 'stop-ring', r: 4.4 }), sv('path', { class: 'stop-cross', d: 'M-2.3 -2.3L2.3 2.3M-2.3 2.3L2.3 -2.3' })); break;
    default: g.append(sv('circle', { class: 'stop-fill', r: 4.5 }));
  }
  return g;
}

export const STORY_CSS = `
.story-map { display: block; width: 100%; height: auto; overflow: hidden; }
.story-map .thread-line { fill: none; stroke: var(--tone); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
.story-map .thread-line[stroke-dasharray] { stroke-linecap: butt; }
.story-map .node-pill { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.5; }
.story-map a.map-station[data-kind="tool"] .node-pill { stroke-dasharray: 3 3; }
.story-map a.map-station:hover .node-pill { fill: var(--surface-2); }
.story-map a.map-station { cursor: pointer; outline: none; }
.story-map a.map-station .hit { fill: transparent; stroke: none; }
.story-map a.map-station:focus-visible .hit { stroke: var(--focus); stroke-width: 2.5; }
.story-map .stop .stop-fill { fill: var(--tone); stroke: var(--surface); stroke-width: 1.2; }
.story-map .stop .stop-ring { fill: var(--surface); stroke: var(--tone); stroke-width: 2.2; }
.story-map .stop .stop-cross { stroke: var(--tone); stroke-width: 1.6; stroke-linecap: round; fill: none; }
.story-map .stop .stop-half-a { fill: var(--cart); }
.story-map .stop .stop-half-b { fill: var(--polar); }
.story-map .pdot { fill: none; stroke: var(--text-muted); stroke-width: 1.4; }
.story-map .pdot.is-done { fill: var(--ok); stroke: var(--ok); }
.story-map .map-more { fill: var(--text-muted); font: 600 10.5px var(--font-mono); }
.story-map .map-num { fill: var(--text-muted); font: 600 11px var(--font-mono); }
.story-map .map-label { fill: var(--text); font: 600 12.5px var(--font); }
.story-map[data-mode="narrow"] .map-label { font-size: 13.5px; }
.story-map .map-part { fill: var(--text-muted); font: 700 12px var(--font); }
.story-map .map-tool-icon { fill: none; stroke: var(--text-muted); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.story-map .is-dim { opacity: 0.28; }
.story-map .thread-line.is-dim { opacity: 0.15; }
`;

// Draw a layout. opts: { href(id), ariaLabel(node) -> string, kindOf(id) -> 'place'|'tool', label }
export function renderStory(svg, g, opts = {}) {
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${g.width} ${g.height}`);
  svg.setAttribute('data-mode', g.mode);
  if (opts.label) svg.setAttribute('aria-label', opts.label);
  const gParts = sv('g', { class: 'map-parts' });
  for (const p of g.parts) gParts.append(sv('text', { class: 'map-part', x: p.x, y: p.y, 'text-anchor': p.anchor }, p.text));
  const gStrands = sv('g', { class: 'map-strands' });
  for (const t of g.threads) if (t.d) gStrands.append(sv('path', { class: 'thread-line', 'data-thread': t.id, d: t.d, 'stroke-dasharray': t.dash ? '8 6' : null }));
  const stopsOf = new Map();
  for (const t of g.threads) for (const s of t.stops) {
    if (!stopsOf.has(s.station)) stopsOf.set(s.station, []);
    stopsOf.get(s.station).push({ thread: t.id, x: s.x, y: s.y });
  }
  const gStations = sv('g', { class: 'map-stations' });
  for (const n of g.nodes) {
    const label = opts.ariaLabel ? opts.ariaLabel(n) : n.label.lines.join(' ');
    const a = sv('a', { class: 'map-station', 'data-station': n.id, 'data-threads': n.threads.join(' '), 'data-kind': opts.kindOf ? opts.kindOf(n.id) : 'place',
      href: opts.href ? opts.href(n.id) : `#${n.id}`, role: 'link', tabindex: '0', 'aria-label': label });
    a.append(sv('title', null, label),
      sv('rect', { class: 'hit', x: n.hit.x, y: n.hit.y, width: n.hit.w, height: n.hit.h, rx: 8 }),
      sv('rect', { class: 'node-pill', x: n.pill.x, y: n.pill.y, width: n.pill.w, height: n.pill.h, rx: 12 }));
    for (const s of stopsOf.get(n.id) || []) a.append(stopMark(s.thread, s.x, s.y));
    a.append(sv('text', { class: 'map-num', x: n.num.x, y: n.num.y, 'text-anchor': n.num.anchor }, n.num.text));
    const text = sv('text', { class: 'map-label', x: n.label.x, y: n.label.y, 'text-anchor': n.label.anchor });
    n.label.lines.forEach((line, i) => text.append(sv('tspan', i === 0 ? { x: n.label.x, y: n.label.y } : { x: n.label.x, dy: 14.5 }, line)));
    if (g.mode === 'narrow') {
      const est = n.label.lines[0].length * 7.2;
      const room = g.width - 78 - 8;
      if (est > room) { text.setAttribute('textLength', String(room)); text.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    }
    a.append(text);
    for (const d of n.dots) a.append(sv('circle', { class: 'pdot', 'data-problem': d.problem, cx: d.x, cy: d.y, r: 3.2, 'aria-hidden': 'true' }));
    if (n.more) a.append(sv('text', { class: 'map-more', x: n.more.x, y: n.more.y, 'aria-hidden': 'true' }, n.more.text));
    gStations.append(a);
  }
  svg.append(gParts, gStrands, gStations);
}

// Light one thread (or none): dims every stop and line that is not on it.
export function lightThread(svg, threadId) {
  for (const a of svg.querySelectorAll('a.map-station')) {
    a.classList.toggle('is-dim', !!threadId && !a.getAttribute('data-threads').split(' ').includes(threadId));
  }
  for (const p of svg.querySelectorAll('path.thread-line')) p.classList.toggle('is-dim', !!threadId && p.getAttribute('data-thread') !== threadId);
  for (const s of svg.querySelectorAll('.stop')) s.classList.toggle('is-dim', !!threadId && s.getAttribute('data-thread') !== threadId);
}
