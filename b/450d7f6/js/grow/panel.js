// js/grow/panel.js — the side panel (a bottom sheet on a phone) for the chosen node: what it says, who made it, why
// it is here, its sources, and what the reader can do with it. DOM only.
//
//   createPanel(host, { engine, ctx, onGrow(nodeId, axisId, depth), onAxes(nodeId, axes), onSelect(id), notify(text) })
//     -> { show(nodeId | null), refresh(), destroy() }
//
// Model text is written with textContent or the site's rich() (KaTeX with trust off). A model's drawing is shown
// inside a sandboxed frame with no scripts and no network. Nothing a model wrote is ever run on this page.
import { h, rich } from '../core/rich.js';
import { CLAIM_KINDS, ARTIFACT_TYPES } from './schema.js';
import { mdBlocks } from './sanitize.js';
import { buildModel, stlBinary, toOpenSCAD, midiFile, midiToHz } from './artifacts.js';
import { spotCheck, matchAtlas } from './check.js';
import { atlasNodes } from './seeds.js';
import { isSoundOn, setSoundOn, voice } from '../core/sound.js';

const ART_LABEL = { note: 'Note', diagram: 'Diagram', function: 'Function', model3d: '3D part', melody: 'Melody' };
const KIND_LABEL = { concept: 'Idea', method: 'Method', example: 'Example', mechanism: 'Mechanism', application: 'Use', question: 'Question', claim: 'Claim', conjecture: 'Conjecture', 'proof-sketch': 'Proof sketch', connection: 'Connection' };
const VERDICT = {
  'survives-this-attack': 'The model did not manage to break it. That is not a proof.', weakened: 'The model found a weakness.', broken: 'The model broke its own claim.', 'cannot-tell': 'The model could not tell either way.',
  agrees: 'Agrees at the sample points. Not a proof.', fails: 'Fails a numeric test.', 'not-checked': 'Could not be tested.', none: 'Not found in the Wider Map.',
};
const day = (iso) => String(iso || '').slice(0, 10);
const text = (tag, cls, s) => h(tag, { class: cls, text: s });
const richP = (cls, s) => { const p = h('p', { class: cls }); rich(p, s); return p; };

export function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = h('a', { href: url, download: name, hidden: '' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const slug = (s) => String(s || 'part').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'part';

/** A model's drawing or page, shown where it can do nothing: no scripts, no same-origin, no network, no forms. */
export function sandboxFrame(html, { title = 'Drawing', height = 220 } = {}) {
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><style>html,body{margin:0;height:100%;background:#fff;color:#111;font-family:system-ui,sans-serif}svg{display:block;width:100%;height:100%}</style></head><body>${html}</body></html>`;
  return h('iframe', { class: 'gw-frame', sandbox: '', referrerpolicy: 'no-referrer', loading: 'lazy', title, srcdoc: doc, style: `height:${height}px` });
}

// ---- the 3D preview (three.js from vendor/, loaded only when a part is opened)
async function preview3d(host, tris, reduced) {
  let THREE, OrbitControls;
  try { THREE = await import('../../vendor/three/three.module.min.js'); ({ OrbitControls } = await import('../../vendor/three/OrbitControls.js')); }
  catch { host.append(text('p', 'gw-muted', 'The 3D preview could not load. The files below still work.')); return () => {}; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch { host.append(text('p', 'gw-muted', 'This device cannot draw 3D here. The files below still work.')); return () => {}; }
  const pos = new Float32Array(tris.length * 9);
  tris.forEach((t, i) => t.forEach((v, j) => pos.set([v[0], v[2], -v[1]], i * 9 + j * 3)));       // z up in the part, y up on screen
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  const size = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z, 1);
  const scene = new THREE.Scene();
  const css = getComputedStyle(host);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(css.getPropertyValue('--cart').trim() || '#3b82c4'), roughness: 0.65, metalness: 0.05, flatShading: true }));
  scene.add(mesh);
  const grid = new THREE.GridHelper(Math.ceil(span / 10) * 20, Math.ceil(span / 10) * 2, 0x888888, 0x888888);   // 10 mm squares
  grid.position.set(mid.x, box.min.y, mid.z);
  grid.material.opacity = 0.35; grid.material.transparent = true;
  scene.add(grid, new THREE.HemisphereLight(0xffffff, 0x555566, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(1, 2, 1.5);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(35, 1, span / 100, span * 40);
  cam.position.set(mid.x + span * 1.5, mid.y + span * 1.2, mid.z + span * 1.7);
  const canvas = renderer.domElement;
  canvas.className = 'gw-3d';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `3D preview of the part, ${size.x.toFixed(0)} by ${size.z.toFixed(0)} by ${size.y.toFixed(0)} millimetres. Drag to turn it.`);
  host.append(canvas);
  const controls = new OrbitControls(cam, canvas);
  controls.target.copy(mid);
  controls.enableDamping = false;
  let raf = 0;
  const draw = () => { raf = 0; renderer.render(scene, cam); };
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const fitSize = () => {
    const w = host.clientWidth || 300, hh = Math.round(Math.min(320, Math.max(200, w * 0.7)));
    renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1));
    renderer.setSize(w, hh, false);
    canvas.style.width = '100%'; canvas.style.height = hh + 'px';
    cam.aspect = w / hh; cam.updateProjectionMatrix();
    ask();
  };
  controls.addEventListener('change', ask);
  const ro = new ResizeObserver(fitSize);
  ro.observe(host);
  fitSize();
  void reduced;
  return () => { ro.disconnect(); controls.dispose(); if (raf) cancelAnimationFrame(raf); geo.dispose(); mesh.material.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch { /* already lost */ } canvas.remove(); };
}

export function createPanel(host, { engine, ctx, onGrow, onAxes, onSelect, notify }) {
  let current = null;
  let cleanups = [];
  let openArtifact = null;        // `${nodeId}|${type}` whose body is open
  let playing = null;
  let wrongOpen = null;
  let removeArmed = null;
  const body = h('div', { class: 'gw-pbody' });
  const grip = h('button', { type: 'button', class: 'gw-grip', 'aria-expanded': 'true', 'aria-label': 'Fold the panel' }, h('span', { class: 'gw-grip-bar', 'aria-hidden': 'true' }), h('span', { class: 'gw-grip-title' }, 'Details'));
  grip.addEventListener('click', () => {
    const folded = host.classList.toggle('is-folded');
    grip.setAttribute('aria-expanded', String(!folded));
    grip.setAttribute('aria-label', folded ? 'Open the panel' : 'Fold the panel');
  });
  host.append(grip, body);
  const cleanup = () => { cleanups.forEach((f) => { try { f(); } catch { /* gone */ } }); cleanups = []; if (playing) { playing(); playing = null; } };
  const busy = (id, op) => engine.pending().some((p) => p.nodeId === id && (!op || p.op === op));
  const btn = (label, onclick, attrs = {}) => h('button', { type: 'button', class: 'btn gw-btn', onclick, ...attrs }, label);
  const madeBy = (o) => `${o.sample ? 'Sample text, not a real model' : `Made by ${o.model || 'a model'}`}${o.at ? `, ${day(o.at)}` : ''}`;

  function sources(list) {
    if (!list || !list.length) return null;
    return h('div', { class: 'gw-sources' }, text('h3', 'kicker', 'Sources the model named'),
      h('ul', null, list.map((s) => h('li', null, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer nofollow', text: s.title }), h('span', { class: 'gw-muted', text: ` (${new URL(s.url).hostname})` })))),
      text('p', 'gw-muted gw-small', 'Not checked by this site. A model can name a source that does not exist or does not say this. Open it and read it.'));
  }

  function artifactBody(n, a) {
    const box = h('div', { class: 'gw-art-body' });
    box.append(text('p', 'gw-muted gw-small', `${madeBy(a)}. Generated: it may be wrong.`));
    if (a.warnings && a.warnings.length) box.append(text('p', 'gw-warn gw-small', a.warnings.join(' · ')));
    if (a.type === 'note') {
      for (const b of mdBlocks(a.markdown)) {
        if (b.t === 'h') { const el = h(`h${Math.min(6, b.level + 3)}`, { class: 'gw-note-h' }); rich(el, b.text); box.append(el); }
        else if (b.t === 'p') box.append(richP('gw-note-p', b.text));
        else if (b.t === 'ul') box.append(h('ul', { class: 'gw-note-ul' }, b.items.map((it) => { const li = h('li'); rich(li, it); return li; })));
        else box.append(h('pre', { class: 'gw-code', text: b.text }));
      }
      box.append(h('div', { class: 'gw-row' }, btn('Download .md', () => download(`${slug(a.title)}.md`, a.markdown, 'text/markdown'))));
    } else if (a.type === 'diagram') {
      box.append(sandboxFrame(a.svg, { title: a.title }), text('p', 'gw-muted gw-small', 'Shown in a sealed frame: no scripts, no network. Unsafe parts were removed first.'),
        h('div', { class: 'gw-row' }, btn('Download .svg', () => download(`${slug(a.title)}.svg`, a.svg, 'image/svg+xml'))));
    } else if (a.type === 'function') {
      box.append(richP('gw-formula', `$f(z) = ${a.tex}$`), text('p', 'gw-mono', `f(z) = ${a.formula}`));
      if (a.note) box.append(richP('gw-note-p', a.note));
      box.append(h('div', { class: 'gw-row' },
        a.link ? h('a', { class: 'btn gw-btn', href: ctx.href(a.link) }, 'Open in Two Planes') : null,
        h('a', { class: 'btn gw-btn', href: ctx.href('flow') }, 'The Function as a Fluid')),
      text('p', 'gw-muted gw-small', 'In the Fluid, press “your own…” and type the formula.'));
    } else if (a.type === 'melody') {
      const total = a.notes.reduce((s, x) => s + x.beats, 0) * (60 / a.bpm);
      const play = btn('Play', () => {
        if (playing) { playing(); playing = null; play.textContent = 'Play'; return; }
        if (!isSoundOn()) setSoundOn(true);
        const v = voice({ freq: midiToHz(a.notes[0].pitch), gain: 0.5 });
        const timers = [];
        let t = 0;
        for (const note of a.notes) { timers.push(setTimeout(() => v.set({ freq: midiToHz(note.pitch), gain: 0.55 }), t * 1000)); t += note.beats * (60 / a.bpm); timers.push(setTimeout(() => v.set({ gain: 0.25 }), (t - 0.04) * 1000)); }
        timers.push(setTimeout(() => { if (playing) { playing(); playing = null; play.textContent = 'Play'; } }, t * 1000));
        playing = () => { timers.forEach(clearTimeout); v.stop(); };
        play.textContent = 'Stop';
      });
      box.append(text('p', 'gw-note-p', `${a.notes.length} notes, ${a.bpm} beats a minute, about ${total.toFixed(0)} seconds.`),
        h('div', { class: 'gw-notes', role: 'img', 'aria-label': 'The melody as bars: height is pitch, width is length' }, a.notes.map((x) => h('span', { style: `height:${6 + (x.pitch - 40) * 0.9}px;flex-grow:${x.beats}` }))),
        h('div', { class: 'gw-row' }, play, btn('Download .mid', () => download(`${slug(a.title)}.mid`, midiFile(a), 'audio/midi'))),
        text('p', 'gw-muted gw-small', 'Play turns the site’s sound on.'));
    } else if (a.type === 'model3d') {
      if (a.notes) box.append(richP('gw-note-p', a.notes));
      const stage = h('div', { class: 'gw-3d-host' });
      box.append(stage);
      let built = null;
      if (a.solids.length) { try { built = buildModel(a); } catch (err) { box.append(text('p', 'gw-warn', `This part could not be meshed here: ${String(err.message).slice(0, 140)}`)); } }
      if (built) {
        const r = built.report;
        preview3d(stage, built.tris).then((dispose) => { if (openArtifact === `${n.id}|${a.type}` && current === n.id) cleanups.push(dispose); else dispose(); });
        box.append(h('dl', { class: 'gw-facts' },
          h('dt', null, 'Size'), h('dd', null, `${r.size.map((x) => x.toFixed(1)).join(' × ')} mm`),
          h('dt', null, 'Volume'), h('dd', null, `${(r.volume / 1000).toFixed(2)} cm³`),
          h('dt', null, 'Mesh'), h('dd', null, `${r.triangles} triangles, ${r.closed ? 'closed' : `not closed (${r.openEdges} open edges)`}${r.outward ? '' : ', inside out'}`),
          h('dt', null, 'Pieces'), h('dd', null, String(r.pieces))));
        if (r.warnings.length) box.append(text('p', 'gw-warn gw-small', r.warnings.join(' · ')));
        box.append(h('details', { class: 'gw-fold' }, h('summary', null, 'What was checked, and what was not'),
          text('p', 'gw-small', 'Checked: ' + r.checked.join('; ') + '.'), text('p', 'gw-small', 'Not checked: ' + r.notChecked.join('; ') + '.')));
        box.append(h('div', { class: 'gw-row' },
          btn('Download STL', () => download(`${slug(a.title)}.stl`, stlBinary(built.tris, a.title), 'model/stl'), { 'data-act': 'stl' }),
          btn('Download OpenSCAD', () => download(`${slug(a.title)}.scad`, toOpenSCAD(a), 'text/plain'), { 'data-act': 'scad' })));
        box.append(text('p', 'gw-muted gw-small', 'The preview is meshed on this page with real boolean cuts. The STL is in millimetres. Open the OpenSCAD file to change sizes.'));
      }
      if (a.openscad) box.append(h('div', { class: 'gw-row' }, btn('Download the model’s own OpenSCAD text', () => download(`${slug(a.title)}-model.scad`, a.openscad, 'text/plain'))),
        text('p', 'gw-muted gw-small', 'That text is saved as a file only. It is never run here.'));
    }
    return box;
  }

  function checksBlock(n) {
    if (!n.checks.length) return null;
    const TITLE = { numeric: 'Numeric spot check', atlas: 'The Wider Map', model: 'The model tried to break it' };
    return h('div', { class: 'gw-checks' }, text('h3', 'kicker', 'Checks'), n.checks.map((c) => h('div', { class: `gw-check is-${c.verdict}` },
      text('strong', null, `${TITLE[c.kind] || 'Check'}${c.kind === 'model' && c.sample ? ' (sample)' : ''}: `), text('span', null, VERDICT[c.verdict] || ''),
      c.reasons && c.reasons.length ? h('ul', null, c.reasons.map((r) => { const li = h('li'); rich(li, r); return li; })) : null,
      c.text ? richP('gw-small', c.text) : null,
      c.route ? h('a', { href: ctx.href(c.route), class: 'gw-link' }, 'Open it in the Wider Map') : null)));
  }

  async function checkIt(n) {
    if (n.formula) engine.addCheck(n.id, spotCheck(n.formula));
    const hit = matchAtlas(n.title, await atlasNodes());
    engine.addCheck(n.id, hit ? { kind: 'atlas', verdict: hit.verdict, text: hit.text, route: hit.route } : { kind: 'atlas', verdict: 'none', text: 'No statement with this name is in the Wider Map, so there is no recorded status to compare with.' });
    await engine.critique(n.id);
  }

  function draw() {
    cleanup();
    const n = current && engine.node(current);
    host.classList.toggle('is-empty', !n);
    grip.querySelector('.gw-grip-title').textContent = n ? n.title : 'Details';
    if (!n) {
      body.replaceChildren(text('p', 'gw-muted', 'Choose a node to read it. Around it you will see its directions: press a + to grow the map that way, or drag one to steer.'));
      return;
    }
    const p = n.provenance;
    const out = [];
    out.push(h('h2', { class: 'gw-title', text: n.title }));
    const chips = h('div', { class: 'gw-chips' }, text('span', 'gw-chip', KIND_LABEL[n.kind] || 'Idea'));
    if (p.by === 'model') chips.append(text('span', 'gw-chip is-model', p.sample ? 'Sample, not a real model' : 'Made by a model'));
    if (p.by === 'reader') chips.append(text('span', 'gw-chip', 'Added by you'));
    if (p.by === 'seed') chips.append(text('span', 'gw-chip', p.site ? 'From this site' : 'Your starting idea'));
    if (n.unverified) chips.append(text('span', 'gw-chip is-unverified', 'Unverified idea'));
    if (n.status === 'disputed') chips.append(text('span', 'gw-chip is-disputed', 'Marked as wrong'));
    out.push(chips);
    out.push(richP('gw-summary', n.summary));
    if (n.formula) out.push(text('p', 'gw-mono', `${n.formula.lhs} = ${n.formula.rhs}`));
    if (n.unverified) out.push(text('p', 'gw-flag', CLAIM_KINDS.includes(n.kind) ? 'This is an idea from a language model. Nobody has checked it. It is not a result.' : 'This text talks about proof. It comes from a language model and has not been checked.'));
    if (n.flags && n.flags.cleaned) out.push(text('p', 'gw-warn gw-small', 'Some text that read like orders to a model was removed from this node.'));
    if (n.status === 'disputed') out.push(text('p', 'gw-flag is-bad', `Marked as wrong${n.disputeNote ? `: ${n.disputeNote}` : '.'} The model is told on its next turn.`));

    if (p.by === 'model') {
      out.push(h('div', { class: 'gw-why' }, text('h3', 'kicker', 'Why it is here'),
        n.why ? richP(null, n.why) : null,
        text('p', 'gw-muted gw-small', `${p.sample ? 'Sample text from the built-in stand-in, not from a real model' : `Made by ${p.model || 'a model'}`} on ${day(p.at)}${p.axis ? `, going “${p.axis}”` : ''}${p.confidence != null ? `. The model’s own confidence: ${Math.round(p.confidence * 100)}%` : ''}.`)));
    } else if (p.site) {
      const route = p.site.kind === 'algebra' ? `algebra-${p.site.id}` : p.site.kind === 'concept' ? `mindmap-${p.site.id}` : `frontier-${p.site.id}`;
      out.push(h('p', { class: 'gw-small' }, 'This node is real site data. ', h('a', { class: 'gw-link', href: ctx.href(route) }, 'Open its own page')));
    }
    const src = sources(p.sources);
    if (src) out.push(src);

    // directions
    const axes = engine.effectiveAxes(n.id);
    const own = !!(engine.graph.axes[n.id] && engine.graph.axes[n.id].length);
    const axisRows = axes.map((a) => {
      const input = h('input', { type: 'text', class: 'gw-input', value: a.label, maxlength: '60', 'aria-label': 'Name of this direction' });
      input.addEventListener('change', () => onAxes(n.id, axes.map((x) => (x.id === a.id ? { ...x, label: input.value } : x)).filter((x) => x.label.trim())));
      const asked = engine.wasAsked(engine.expandKey(n.id, a));
      const row = h('li', { class: 'gw-axis' }, h('span', { class: 'gw-dot', 'aria-hidden': 'true' }), input,
        btn(asked ? 'Further' : 'Grow', () => onGrow(n.id, a.id, asked ? 2 : 1), { 'aria-label': `${asked ? 'Grow further' : 'Grow'} toward ${a.label}`, disabled: busy(n.id, 'expand') || n.status === 'disputed' ? '' : null }),
        h('button', { type: 'button', class: 'gw-x', 'aria-label': `Remove the direction ${a.label}`, onclick: () => onAxes(n.id, axes.filter((x) => x.id !== a.id)) }, '×'));
      row.style.setProperty('--hue', String(Math.round(a.deg)));
      return row;
    });
    const add = h('input', { type: 'text', class: 'gw-input', placeholder: 'toward music, or simpler ↔ more rigorous', maxlength: '120', 'aria-label': 'A new direction' });
    const addAxis = () => {
      const raw = add.value.trim();
      if (!raw) return;
      const parts = raw.split(/\s*(?:↔|<->|<=>)\s*/).map((s) => s.trim()).filter(Boolean).slice(0, 2);
      // a new direction goes in the widest free gap of the compass; a pair goes on opposite sides
      const used = axes.map((a) => a.deg).sort((x, y) => x - y);
      let deg = 300;
      if (used.length) { let gap = -1; used.forEach((d, i) => { const next = i + 1 < used.length ? used[i + 1] : used[0] + 360; if (next - d > gap) { gap = next - d; deg = (d + (next - d) / 2) % 360; } }); }
      const fresh = parts.length === 2 ? [{ label: parts[0], deg: (deg + 180) % 360 }, { label: parts[1], deg }] : [{ label: parts[0], deg }];
      onAxes(n.id, [...axes, ...fresh]);
    };
    add.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addAxis(); } });
    out.push(h('div', { class: 'gw-axes' }, text('h3', 'kicker', 'Directions of meaning'),
      text('p', 'gw-muted gw-small', own ? 'These are this node’s own directions.' : 'Taken from the node it grew from. Change one and this node gets its own.'),
      h('ul', { class: 'gw-axis-list' }, axisRows), h('div', { class: 'gw-row' }, add, btn('Add', addAxis))));

    // actions
    const disabled = (op) => (busy(n.id, op) ? '' : null);
    out.push(h('div', { class: 'gw-actions' }, text('h3', 'kicker', 'This node'),
      h('div', { class: 'gw-row' },
        btn(engine.wasAsked(`refine|${n.id}`) ? 'Detail shown: zoom in' : 'Fill in detail', () => engine.refine(n.id).then((r) => { if (r.cached || (r.ids && r.ids.length)) onSelect(n.id, true); }), { disabled: disabled('refine') }),
        p.by === 'model' ? btn('Check it', () => checkIt(n), { disabled: disabled('critique'), 'data-act': 'check' }) : null,
        p.by === 'model' && n.status !== 'disputed' ? btn('This is wrong', () => { wrongOpen = wrongOpen === n.id ? null : n.id; draw(); }, { 'data-act': 'wrong', 'aria-expanded': String(wrongOpen === n.id) }) : null,
        n.status === 'disputed' ? btn('Not wrong after all', () => engine.undispute(n.id)) : null,
        n.id !== engine.graph.seed ? btn(removeArmed === n.id ? `Really remove${engine.childrenOf(n.id).length ? ` it and the ${engine.childrenOf(n.id).length} grown from it` : ''}?` : 'Remove', () => {
          if (removeArmed !== n.id) { removeArmed = n.id; draw(); return; }
          removeArmed = null; engine.prune(n.id);
        }, { 'data-act': 'remove' }) : null)));
    if (wrongOpen === n.id && n.status !== 'disputed') {
      const why = h('input', { type: 'text', class: 'gw-input', id: 'gw-wrong-why', placeholder: 'What is wrong with it? (optional)', maxlength: '240', 'aria-label': 'What is wrong with it' });
      const go = () => { wrongOpen = null; engine.dispute(n.id, why.value); };
      why.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      out.push(h('div', { class: 'gw-row' }, why, btn('Mark as wrong', go, { 'data-act': 'wrong-go' })), text('p', 'gw-muted gw-small', 'The model is told on its next turn, and asked not to repeat it.'));
    }

    const q = h('input', { type: 'text', class: 'gw-input', placeholder: 'Ask about this node', maxlength: '240', 'aria-label': 'A question about this node' });
    const askGo = () => { if (q.value.trim()) engine.ask(n.id, q.value); };
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); askGo(); } });
    out.push(h('div', { class: 'gw-ask' }, text('h3', 'kicker', 'Ask more'), h('div', { class: 'gw-row' }, q, btn('Ask', askGo, { disabled: disabled('ask') })),
      n.notes.map((x) => h('div', { class: 'gw-answer' }, text('p', 'gw-q', x.q), richP(null, x.a), text('p', 'gw-muted gw-small', `${madeBy(x)}. Generated: it may be wrong.`), sources(x.sources)))));

    const checks = checksBlock(n);
    if (checks) out.push(checks);

    // artifacts
    const made = new Map(n.artifacts.map((a) => [a.type, a]));
    const artBtns = ARTIFACT_TYPES.map((t) => btn(made.has(t) ? `${ART_LABEL[t]} ✓` : ART_LABEL[t], () => {
      const key = `${n.id}|${t}`;
      if (made.has(t)) { openArtifact = openArtifact === key ? null : key; draw(); return; }
      openArtifact = key;
      engine.artifact(n.id, t);
    }, { 'data-art': t, 'aria-pressed': String(openArtifact === `${n.id}|${t}`), disabled: busy(n.id, 'artifact') ? '' : null }));
    const artBox = h('div', { class: 'gw-arts' }, text('h3', 'kicker', 'Make something from it'), h('div', { class: 'gw-row' }, artBtns));
    if (busy(n.id, 'artifact')) artBox.append(text('p', 'gw-muted gw-pulse', 'Asking the model…'));
    for (const a of n.artifacts) if (openArtifact === `${n.id}|${a.type}`) artBox.append(h('h4', { class: 'gw-art-title', text: a.title }), artifactBody(n, a));
    out.push(artBox);

    if (engine.pending().some((x) => x.nodeId === n.id)) out.push(text('p', 'gw-muted gw-pulse', 'Waiting for the model…'));
    body.replaceChildren(...out.filter(Boolean));
  }

  return {
    show(id) { if (id !== current) { openArtifact = null; wrongOpen = null; removeArmed = null; body.scrollTop = 0; } current = id; if (id) { host.classList.remove('is-folded'); grip.setAttribute('aria-expanded', 'true'); } draw(); },
    refresh() {
      // Do not rebuild while the reader is typing in the panel.
      const a = document.activeElement;
      if (a && body.contains(a) && a.tagName === 'INPUT' && a.value) return;
      const top = body.scrollTop;
      draw();
      body.scrollTop = top;
    },
    destroy() { cleanup(); grip.remove(); body.remove(); },
  };
}

export const PANEL_CSS = `
.gw-panel{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius)}
.gw-pbody{flex:1;min-height:0;overflow:hidden auto;padding:.25rem .9rem 1rem;display:grid;grid-template-columns:minmax(0,1fr);gap:.7rem;align-content:start;overscroll-behavior:contain}
.gw-pbody>*{min-width:0}
.gw-summary,.gw-panel p{overflow-wrap:anywhere}
.gw-grip{display:none}
.gw-title{margin:.4rem 0 0;font:600 1.25rem/1.25 var(--font-display)}
.gw-chips{display:flex;flex-wrap:wrap;gap:.3rem}
.gw-chip{padding:.15rem .55rem;border:1px solid var(--border-strong);border-radius:999px;font-size:.78rem;font-weight:600}
.gw-chip.is-model{border-style:dashed}
.gw-chip.is-unverified{border-color:var(--warn);color:var(--warn);border-style:dashed}
.gw-chip.is-disputed{border-color:var(--danger);color:var(--danger)}
.gw-summary{margin:0;font-size:1.02rem}
.gw-panel p{margin:0}
.gw-panel h3{margin:0 0 .3rem}
.gw-muted{color:var(--text-muted)}
.gw-small{font-size:.85rem}
.gw-mono,.gw-code{font-family:var(--font-mono);font-size:.9rem;overflow-wrap:anywhere}
.gw-code{margin:0;padding:.5rem;background:var(--surface-2);border-radius:var(--radius-sm);white-space:pre-wrap}
.gw-flag{padding:.5rem .65rem;border-left:4px solid var(--warn);background:color-mix(in srgb,var(--warn) 10%,var(--surface));font-weight:600;font-size:.92rem}
.gw-flag.is-bad{border-color:var(--danger);background:color-mix(in srgb,var(--danger) 10%,var(--surface))}
.gw-warn{color:var(--warn)}
.gw-row{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
.gw-btn{min-height:var(--tap);padding:0 .75rem;font-size:.9rem}
.gw-btn[aria-pressed="true"]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.gw-input{flex:1 1 9rem;min-width:0;min-height:var(--tap);padding:0 .6rem;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font:inherit}
.gw-axis-list{list-style:none;margin:.3rem 0 .4rem;padding:0;display:grid;gap:.35rem}
.gw-axis{display:flex;gap:.35rem;align-items:center;min-width:0}
.gw-axis .gw-input{flex:1 1 4rem}
.gw-axis .gw-btn{flex:none}
.gw-dot{flex:none;width:.9rem;height:.9rem;border-radius:50%;background:hsl(var(--hue) 58% var(--gw-l))}
.gw-x{flex:none;width:var(--tap);height:var(--tap);border:0;background:transparent;color:var(--text-muted);font-size:1.3rem;cursor:pointer;border-radius:var(--radius-sm)}
.gw-x:hover{background:var(--surface-2)}
.gw-sources ul,.gw-check ul,.gw-note-ul{margin:.2rem 0;padding-left:1.2rem}
.gw-sources a,.gw-link{color:var(--cart);overflow-wrap:anywhere}
.gw-answer{margin-top:.5rem;padding:.5rem .65rem;background:var(--surface-2);border-radius:var(--radius-sm);display:grid;gap:.3rem}
.gw-q{font-weight:600}
.gw-check{padding:.45rem .6rem;border-left:4px solid var(--border-strong);background:var(--surface-2);margin-top:.35rem;font-size:.92rem}
.gw-check.is-fails,.gw-check.is-broken,.gw-check.is-refuted{border-color:var(--danger)}
.gw-check.is-open,.gw-check.is-conjecture,.gw-check.is-disputed,.gw-check.is-weakened,.gw-check.is-conditional{border-color:var(--warn)}
.gw-check.is-agrees,.gw-check.is-proved,.gw-check.is-proved-formalized{border-color:var(--ok)}
.gw-art-title{margin:.6rem 0 .2rem;font-size:1rem}
.gw-art-body{display:grid;gap:.45rem;min-width:0}
.gw-frame{width:100%;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:#fff}
.gw-3d-host{min-width:0}
.gw-3d{display:block;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--bg);touch-action:none;cursor:grab}
.gw-facts{display:grid;grid-template-columns:auto 1fr;gap:.15rem .7rem;margin:0;font-size:.9rem}
.gw-facts dt{color:var(--text-muted)}
.gw-facts dd{margin:0}
.gw-fold summary{cursor:pointer;min-height:var(--tap);display:flex;align-items:center;font-size:.9rem}
.gw-notes{display:flex;align-items:flex-end;gap:2px;height:70px;padding:.3rem;background:var(--surface-2);border-radius:var(--radius-sm)}
.gw-notes span{flex:1 1 0;min-width:3px;background:var(--polar);border-radius:2px 2px 0 0}
.gw-formula{font-size:1.1rem}
.gw-note-h{margin:.3rem 0 0;font-size:1rem}
.gw-pulse{animation:gw-pulse 1.4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.gw-pulse{animation:none}}
`;
