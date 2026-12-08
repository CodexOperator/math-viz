// js/stations/explore.js — the Lab tab: every picture, tool and experiment of the site as one map of places.
// A bare station (contract: js/data/focus.js, TABS). The page is the map and nothing more until a place is opened.
//
// The tree comes from ../data/lab-tree.js (pure; built from the registry and the focus table, no course data):
// Course pictures by part, Toolkit, Experiments, Front pages. Drawing: ../map/engine.js with ../map/controls.js.
// A picked place opens inside its own circle (map.expand): its title, its one-line summary and one Open link.
// The same three things are repeated in a plain block below the map, which exists only while a place is open.
//
// Routes: #<focus>/explore · explore-<stationId> opens that place. (The Mapping Lab is the station 'lab'; this tab is
// 'explore'.)
import { h, addStyle, titleEl } from '../core/rich.js';
import { createMap } from '../map/engine.js';
import { mapControls } from '../map/controls.js';
import { hexPack, sizedPack } from '../map/pack.js';
import { renderContent } from '../map/content-view.js';
import { labTree, labLeaves } from '../data/lab-tree.js';

const PHONE = '(max-width: 47.99rem)';
const TONES = { 'g:pictures': 'var(--cart)', 'g:toolkit': 'var(--polar)', 'g:experiments': 'var(--output)', 'g:front': 'var(--input)' };
const CSS = `
.lab-root{display:block;min-width:0}
.lab-wrap{position:relative;width:100%;height:var(--bare-h,80vh);min-height:16rem;overflow:hidden;background:var(--bg)}
.lab-frame{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.lab-frame.is-dragging,.lab-frame.is-moving{cursor:grabbing}
.lab-frame:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
.lab-f{gap:6px;text-align:center}
.lab-f b{display:block;font:700 28px/1.08 var(--font-display);max-width:260px;text-wrap:balance}
.lab-f span{display:block;font:500 17px/1.2 var(--font);color:var(--text-muted);max-width:240px}
.lab-f-group{width:280px}
.lab-f-part{width:180px}
.lab-f-part b{font-size:21px;max-width:170px}
.lab-f-part span{font-size:14px;max-width:160px}
.lab-f-place{width:92px}
.lab-f-place b{font:600 10.5px/1.16 var(--font);max-width:90px;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.lab-f.is-brief span{display:none}
.lab-root .cv.is-bubble.is-wide,.lab-root .cv.is-flow.is-wide{grid-template-columns:minmax(0,1fr)}
.lab-root .cv.is-bubble{max-width:36rem;margin:0 auto;font-size:1.02rem}
.lab-root .cv-title{font-size:1.5rem}
.lab-root .cv-link{min-height:var(--tap);padding:0 1.4rem;border-color:var(--accent);background:var(--accent);color:var(--on-accent);font-size:1rem;font-weight:700}
.lab-root .cv-link:hover{background:var(--accent);border-color:var(--text);text-decoration:underline;text-underline-offset:.2em}
.lab-root .cv-link:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.lab-under{max-width:46rem;margin:0 auto;padding:var(--space-3) var(--gutter) var(--space-5)}
`;

// ---- where the circles sit. Every place has the same size: a group is as big as what it holds.
// A place alone in its group (the old home page) is drawn bigger, so its group can be read on a phone.
const placePack = (n) => (n === 1 ? { pts: [{ x: 0, y: 0, r: 1.7 }], R: 2.2 } : hexPack(n, { overlap: 0.02 }));
const holdsGroups = (g) => g.kids.some((k) => k.kids);
const packOf = (g) => {
  if (!holdsGroups(g)) return placePack(g.kids.length);
  const got = sizedPack(g.kids.map(radiusOf), { gap: 0.22 });
  return { pts: got.pts, R: got.R * 1.07 };      // a little room at the rim, for the name tags
};
const radiusOf = (g) => packOf(g).R;
// The groups in rows, the biggest on top: for a frame that is taller than it is wide (a phone).
function rowsPack(radii) {
  const n = radii.length;
  if (!n) return { pts: [], R: 1 };
  const gap = 0.1 * (radii.reduce((a, b) => a + b, 0) / n);
  const width = 2.1 * Math.max(...radii);
  const rows = [];
  for (const i of radii.map((r, k) => k).sort((a, b) => radii[b] - radii[a] || a - b)) {
    const last = rows[rows.length - 1];
    const w = 2 * radii[i];
    if (last && last.w + gap + w <= width) { last.ids.push(i); last.w += gap + w; } else rows.push({ ids: [i], w });
  }
  const pts = new Array(n);
  let y = 0;
  for (const row of rows) {
    const tall = Math.max(...row.ids.map((i) => radii[i]));
    let x = -row.w / 2;
    for (const i of row.ids) { pts[i] = { x: x + radii[i], y: y + tall, r: radii[i] }; x += 2 * radii[i] + gap; }
    y += 2 * tall + gap;
  }
  const cy = (y - gap) / 2;
  let R = 0;
  for (const p of pts) { p.y -= cy; R = Math.max(R, Math.hypot(p.x, p.y) + p.r); }
  return { pts, R };
}

// On a face a hyphen must not break the line: the map draws each word where the browser laid it out, in one piece.
const unbroken = (s) => String(s || '').replace(/-/g, '\u2011');
// 'z^n' and 'e^z' in a title or a summary are set as maths.
const mathy = (s) => String(s || '').replace(/\b([A-Za-z])\^(\{[^{}$]*\}|[A-Za-z0-9])/g, (m, a, b) => `$${a}^${b}$`);

export async function mount(el, ctx = {}) {
  const removeStyle = addStyle('lab-map', CSS);
  const href = ctx.href || ((r) => `#${r}`);
  const focus = ctx.focus || 't2';
  const reduced = () => {
    try { if (ctx.theme && ctx.theme.prefersReducedMotion && ctx.theme.prefersReducedMotion()) return true; } catch { /* fall through */ }
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  };

  const tree = labTree(focus);
  const leaves = new Map(labLeaves(tree).map((l) => [l.id, l]));
  const count = (g) => (g.kids ? g.kids.reduce((a, k) => a + count(k), 0) : 1);
  const toneOf = (N) => { let n = N; while (n.depth > 1) n = n.parent; return TONES[n.data.id] || 'var(--seam)'; };

  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token).toLowerCase() : '';
  const state = { open: leaves.has(token) ? token : null };

  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const say = (t) => { status.textContent = t; };
  const frame = h('div', { class: 'lab-frame', id: 'lab-frame', tabindex: '0', role: 'application', 'aria-label': 'The Lab: every picture, tool and experiment as a map. Drag to move, pinch or scroll to zoom. Tab moves through what is on screen, Enter opens it, Escape steps back out, 0 shows the whole map.' });
  const wrap = h('div', { class: 'lab-wrap' }, frame);
  const under = h('section', { class: 'lab-under', id: 'lab-under', 'aria-label': 'The open place' });
  const root = h('div', { class: 'lab-root' }, h('h1', { class: 'sr-only' }, 'The Lab'), wrap, status);
  el.append(root);

  const off = [];
  const on = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); off.push(() => target.removeEventListener(type, fn, opt)); };
  let dead = false;

  const setRoute = () => {
    const want = href(state.open ? `explore-${state.open}` : 'explore');
    try { if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
  };

  // ---- what an open place holds: its title, its summary, one link
  const describe = (leaf, tone) => ({
    tone, kicker: leaf.group, title: mathy(leaf.title), summary: mathy(leaf.summary),
    crumbs: [], players: [], tokens: [], where: '',
    blocks: [{ type: 'links', title: '', items: [{ text: 'Open', href: href(leaf.station), title: `Open ${leaf.title}` }] }],
  });
  const env = { reduced, out: () => close(), go: (id) => { if (id == null) close(); } };

  // ---- faces
  function faceOf(N) {
    const d = N.data;
    let b;
    if (d.kids) {
      const n = count(d);
      b = h('button', { type: 'button', class: `lab-f ${N.depth === 1 ? 'lab-f-group' : 'lab-f-part'}`, 'aria-label': `${d.title}: ${n} ${n === 1 ? 'place' : 'places'}. ${d.note || ''}` },
        titleEl('b', null, d.title), h('span', null, N.depth === 1 ? d.note || `${n} places` : `${n} ${n === 1 ? 'place' : 'places'}`));
    } else {
      b = h('button', { type: 'button', class: 'lab-f lab-f-place', 'data-id': d.id, 'aria-label': `${d.title}, in ${d.group}. ${d.summary}` }, titleEl('b', null, unbroken(d.title)));
    }
    b.addEventListener('click', (ev) => { if (ev.detail === 0) tapNode(N); });      // the keyboard; pointers go through the map
    return b;
  }

  // ---- the map
  let controls = null;
  const inset = () => (controls ? controls.inset() : { l: 0, t: 0, r: 0, b: 0 });
  const portrait = () => frame.clientHeight > 1.15 * frame.clientWidth;
  let wasPortrait = portrait();
  const map = createMap({
    frame, root: { id: 'root', kids: tree }, eager: 3,
    id: (d) => d.id,
    kids: (d) => d.kids || [],
    edges: [], kinds: {},
    face: faceOf, faceR: (N) => (N.data.kids ? (N.depth === 1 ? 150 : 96) : 50), briefAt: (N) => (N.data.kids ? (N.depth === 1 ? 38 : 30) : 20),
    pill: (N) => (N.data.kids ? N.data.title : ''),
    tone: (N) => `--tone:${toneOf(N)}`,
    // The four groups: packed round the biggest on a wide frame, in rows on a tall one. Inside a group: see packOf.
    arrange: (N) => (N.depth === 0 ? (wasPortrait ? rowsPack(tree.map(radiusOf)) : sizedPack(tree.map(radiusOf), { gap: 0.3 })) : packOf(N.data)),
    // A group opens when its places are big enough to read. Until then it shows its name and what it holds.
    openAt: (N) => (holdsGroups(N.data) ? 16 : 30),
    draggable: () => false,
    reduced, inset, maxK: 30,
    content: (N, box) => (N.data.kids ? null : renderContent(describe(N.data, toneOf(N)), { ...env, mode: 'bubble', box, lazy: true })),
    onNav: (N) => { if (N && !N.data.kids) open(N.data.id); else close(); },
    onTap: (N) => tapNode(N),
    onShown: (depth) => { if (controls) controls.shown(depth); },
  });
  controls = mapControls(map, { levels: ['Groups', 'Parts', 'Places'], reduced, say, id: 'lab', d3: false, loose: false, onAll: () => { close(); fit(true); } });
  wrap.append(controls.el);

  // Show the whole map: the box round the groups fills the free part of the frame, wide or tall.
  function fit(animate) {
    const cs = map.kidsOf(map.node('root')).map((N) => map.circleOf(N));
    if (!cs.length) { map.fitAll({ inset: inset(), animate }); return; }
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const c of cs) { x0 = Math.min(x0, c.x - c.r); y0 = Math.min(y0, c.y - c.r); x1 = Math.max(x1, c.x + c.r); y1 = Math.max(y1, c.y + c.r); }
    const box = inset();
    const aw = Math.max(40, frame.clientWidth - box.l - box.r);
    const ah = Math.max(40, frame.clientHeight - box.t - box.b);
    const k = 0.95 * Math.min(aw / (x1 - x0), ah / (y1 - y0));
    const r = Math.max(x1 - x0, y1 - y0) / 2;
    map.flyCircle({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0, r }, { rho: k * r, inset: box, animate: !!animate && !reduced() });
  }

  function tapNode(N) {
    if (!N.data.kids) { if (state.open === N.data.id) close(); else open(N.data.id); return; }
    if (state.open) close();
    map.flyNode(N, { fill: 0.9, inset: inset() });
    say(`${N.data.title}.`);
  }

  // ---- the plain block below the map: there only while a place is open
  let underView = null;
  function paintUnder() {
    if (underView) { underView.destroy(); underView = null; }
    const leaf = state.open ? leaves.get(state.open) : null;
    if (!leaf) { under.remove(); return; }
    const N = map.node(leaf.id);
    let wide = true;
    try { wide = !matchMedia(PHONE).matches; } catch { /* keep wide */ }
    underView = renderContent(describe(leaf, N ? toneOf(N) : 'var(--seam)'), { ...env, mode: 'flow', wide });
    under.replaceChildren(underView.el);
    if (!under.parentNode) root.append(under);
  }

  function open(id) {
    const leaf = leaves.get(id);
    if (!leaf) return;
    state.open = id;
    map.expand(map.node(id) || null);
    paintUnder(); setRoute();
    say(`${leaf.title}. ${leaf.summary} The Open link is in the map and below it.`);
  }
  function close() {
    if (!state.open) return;
    const N = map.node(state.open);
    state.open = null;
    map.expand(null);
    paintUnder(); setRoute();
    try { if (N && N.face && N.face.parentNode) N.face.focus({ preventScroll: true }); else frame.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  }

  on(frame, 'keydown', (e) => {
    if (e.target !== frame) return;
    if (e.key === '+' || e.key === '=') map.vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') map.vp.zoomBy(1 / 1.35);
    else if (e.key === '0') { close(); fit(true); }
    else if (e.key.startsWith('Arrow') && !state.open) map.vp.panBy(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
    else return;
    e.preventDefault();
  });
  // The frame follows the window (the bar's height, a phone's address bar): place the map again when it changes.
  let lastSize = `${frame.clientWidth}x${frame.clientHeight}`;
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const key = `${frame.clientWidth}x${frame.clientHeight}`;
    if (key === lastSize || dead) return;
    lastSize = key;
    if (portrait() !== wasPortrait) { wasPortrait = !wasPortrait; map.relayout(); }
    map.resize();
    if (!state.open) fit(false);
  }) : null;
  if (ro) ro.observe(frame);

  fit(false);
  if (state.open) map.expand(map.node(state.open) || null, { animate: false });
  paintUnder();
  setRoute();

  return () => {
    dead = true;
    if (ro) ro.disconnect();
    if (underView) underView.destroy();
    controls.destroy();
    map.destroy();
    off.forEach((f) => f());
    removeStyle();
    root.remove();
  };
}
