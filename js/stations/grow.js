// js/stations/grow.js — station "Grow a Map": pick a starting idea and your own directions of meaning, and a language
// model grows the map as you move. The reader brings their own key; it stays in this browser.
//
// Routes: #<focus>/grow                      the last map, or the start screen
//         #<focus>/grow-<mapId>              a saved map (ids look like m1a2b3c)
//         #<focus>/grow-algebra.<id> | grow-concept.<id> | grow-atlas.<id>     start from a place on the site
//         #<focus>/grow-shared               a map that arrived by share link (js/grow/share.html put it in sessionStorage)
//
// The parts: js/grow/engine.js (the graph and its operations, pure), providers.js (the model calls and the key),
// mock.js (sample answers, no key), view.js (the picture), panel.js (the chosen node), artifacts.js (3D part, melody…),
// storage.js (IndexedDB, files, share links), check.js ("Check it"). The server seam is in docs/platform/grow.md.
import { h, sv, addStyle } from '../core/rich.js';
import { prefersReducedMotion } from '../core/theme.js';
import { createEngine, DEFAULT_AXES } from '../grow/engine.js';
import { createProvider, createKeyStore, probeSite, MODELS } from '../grow/providers.js';
import { createMockProvider } from '../grow/mock.js';
import { createMapView, VIEW_CSS } from '../grow/view.js';
import { createPanel, PANEL_CSS, download } from '../grow/panel.js';
import { createMapStore, exportFile, importFile, encodeShare, decodeShare, contribution } from '../grow/storage.js';
import { siteIndex, siteSeed } from '../grow/seeds.js';

const CSS = `
.gw-root{display:grid;gap:.7rem;min-width:0;--gw-l:36%}
:root[data-theme="dark"] .gw-root{--gw-l:70%}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .gw-root{--gw-l:70%}}
.gw-standing{margin:0;padding:.55rem .75rem;border:1px dashed var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);font-size:.93rem}
.gw-standing strong{font-weight:700}
.gw-bar{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;min-width:0}
.gw-bar .gw-input{flex:1 1 14rem;max-width:30rem}
.gw-meter{font-size:.85rem;color:var(--text-muted);font-variant-numeric:tabular-nums}
.gw-meter.is-spent{color:var(--danger);font-weight:700}
.gw-check-label{display:inline-flex;align-items:center;gap:.4rem;min-height:var(--tap);font-size:.9rem;cursor:pointer}
.gw-check-label input{width:1.15rem;height:1.15rem}
.gw-main{display:grid;grid-template-columns:minmax(0,1fr) 23rem;gap:.7rem;height:min(76vh,46rem);min-height:26rem;min-width:0}
.gw-stage{position:relative;min-width:0;border:1px solid var(--border-strong);border-radius:var(--radius);overflow:hidden;background:var(--bg)}
.gw-empty{position:absolute;inset:0;display:grid;place-content:center;gap:.6rem;padding:1rem;text-align:center;background:var(--bg);z-index:3}
.gw-empty p{margin:0;max-width:34rem}
.gw-empty .gw-row{justify-content:center}
.gw-status{margin:0;min-height:1.4em;font-size:.92rem}
.gw-status.is-error,.gw-status.is-budget,.gw-status.is-dropped{color:var(--danger);font-weight:600}
.gw-legend{display:flex;flex-wrap:wrap;gap:.3rem 1rem;margin:0;padding:0;list-style:none;font-size:.82rem;color:var(--text-muted)}
.gw-legend li{display:inline-flex;align-items:center;gap:.35rem}
.gw-legend svg{flex:none}
.gw-dialog{width:min(34rem,calc(100vw - 1.5rem));max-height:calc(100dvh - 2rem);padding:0;border:1px solid var(--border-strong);border-radius:var(--radius);background:var(--surface);color:var(--text);box-shadow:var(--shadow)}
.gw-dialog::backdrop{background:rgb(0 0 0 / .45)}
.gw-dialog form,.gw-dialog .gw-dbody{display:grid;gap:.75rem;padding:1rem}
.gw-dialog h2{margin:0;font:600 1.2rem/1.2 var(--font-display)}
.gw-dialog fieldset{margin:0;padding:.6rem .75rem;border:1px solid var(--border);border-radius:var(--radius-sm);display:grid;gap:.45rem;min-width:0}
.gw-dialog legend{font-weight:700;padding:0 .3rem}
.gw-dialog label{display:grid;gap:.2rem;font-size:.9rem;min-width:0}
.gw-dialog label.gw-inline{display:flex;align-items:center;gap:.5rem;min-height:var(--tap);cursor:pointer}
.gw-dialog label.gw-inline input{width:1.15rem;height:1.15rem;flex:none}
.gw-dialog .gw-input,.gw-dialog select{flex:none;width:100%;min-height:var(--tap);padding:0 .6rem;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font:inherit}
.gw-privacy{padding:.55rem .7rem;background:var(--surface-2);border-radius:var(--radius-sm);font-size:.88rem}
.gw-privacy p{margin:0 0 .35rem}
.gw-maplist{list-style:none;margin:0;padding:0;display:grid;gap:.35rem}
.gw-maplist li{display:flex;gap:.4rem;align-items:center;min-width:0}
.gw-maplist .gw-mapname{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gw-share{width:100%;min-height:4.5rem;font:.8rem/1.3 var(--font-mono);background:var(--bg);color:var(--text);border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);overflow-wrap:anywhere}
@media (max-width:760px){
  .gw-main{display:block;position:relative;height:min(80vh,42rem)}
  .gw-stage{height:100%}
  .gw-panel{position:absolute;left:0;right:0;bottom:0;max-height:52%;z-index:4;border-radius:14px 14px 0 0;box-shadow:0 -6px 20px rgb(0 0 0 / .22)}
  .gw-panel .gw-grip{display:flex;align-items:center;gap:.6rem;flex:none;min-height:var(--tap);padding:0 .9rem;border:0;background:transparent;color:var(--text);font:600 .95rem/1.2 var(--font);text-align:left;cursor:pointer;width:100%}
  .gw-grip-bar{flex:none;width:2.2rem;height:.3rem;border-radius:999px;background:var(--border-strong)}
  .gw-grip-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .gw-panel.is-folded .gw-pbody{display:none}
  .gw-panel .gw-title{display:none}
  .gw-zoom{top:.4rem;right:.4rem}
}
`;

const EXAMPLES = ['Euler’s formula', 'The gear ratio', 'Fourier series', 'Why 0.999… = 1'];

export function mount(el, ctx) {
  const offStyle = addStyle('grow', CSS + VIEW_CSS + PANEL_CSS);
  const focus = ctx.focus || 'all';
  const store = ctx.store;
  const reduced = () => prefersReducedMotion();
  const offs = [];
  let dead = false;

  const saved = (store && store.get('grow.settings', null)) || {};
  const settings = { provider: 'mock', anthropicModel: 'claude-sonnet-5-5', openaiBase: 'https://api.openai.com/v1', openaiModel: '', priceIn: '', priceOut: '', budget: 60000, remember: false, auto: true, ...saved };
  const keep = () => { try { store && store.set('grow.settings', settings); } catch { /* not saved */ } };
  let session = null, local = null;
  try { session = globalThis.sessionStorage; } catch { /* blocked */ }
  try { local = globalThis.localStorage; } catch { /* blocked */ }
  const keys = createKeyStore({ session, local });
  let site = null;                      // { user, tokens } when /api/me answers

  function makeProvider() {
    if (settings.provider === 'anthropic') return createProvider('anthropic', { key: keys.get('anthropic'), model: settings.anthropicModel });
    if (settings.provider === 'openai') {
      const pin = parseFloat(settings.priceIn), pout = parseFloat(settings.priceOut);
      return createProvider('openai', { key: keys.get('openai'), model: settings.openaiModel, baseUrl: settings.openaiBase, price: pin >= 0 && pout >= 0 ? { in: pin, out: pout } : null });
    }
    if (settings.provider === 'site' && site) return createProvider('site', { origin: location.origin });
    return createMockProvider({ latency: reduced() ? 200 : 450 });
  }
  const engine = createEngine({ provider: makeProvider(), budget: settings.budget });
  engine.setAuto(settings.auto);
  const maps = createMapStore();

  // ---------------------------------------------------------------- the page
  const status = h('p', { class: 'gw-status', role: 'status', 'aria-live': 'polite' });
  const say = (text, kind = 'info') => { status.textContent = text; status.className = `gw-status is-${kind}`; };

  const startInput = h('input', { type: 'text', class: 'gw-input', id: 'gw-start', list: 'gw-site-list', placeholder: 'Any idea, or a place on this site', maxlength: '80', autocomplete: 'off', 'aria-label': 'The idea to start from' });
  const siteList = h('datalist', { id: 'gw-site-list' });
  const startBtn = h('button', { type: 'button', class: 'btn btn-primary gw-btn', id: 'gw-start-btn' }, 'Start a map');
  const modelBtn = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-model-btn', 'aria-haspopup': 'dialog' });
  const meterEl = h('span', { class: 'gw-meter', id: 'gw-meter' });
  const autoBox = h('input', { type: 'checkbox', id: 'gw-auto' });
  autoBox.checked = !!settings.auto;
  const broadenBtn = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-broaden' }, 'Broaden');
  const linkBtn = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-link' }, 'Find links');
  const mergeBtn = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-merge' }, 'Merge duplicates');
  const mapsBtn = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-maps-btn', 'aria-haspopup': 'dialog' }, 'Maps');
  const stage = h('div', { class: 'gw-stage' });
  const panelHost = h('aside', { class: 'gw-panel is-empty', 'aria-label': 'The chosen node' });
  const empty = h('div', { class: 'gw-empty' },
    h('p', null, h('strong', null, 'Start with one idea.'), ' Then choose a node and press a + on its compass to grow the map in that direction. Zoom in to fill in detail. Move past the edge to go further.'),
    h('div', { class: 'gw-row' }, EXAMPLES.map((t) => h('button', { type: 'button', class: 'chip', onclick: () => startFrom(t) }, t))),
    h('p', { class: 'gw-muted gw-small' }, 'With no key you get sample answers, so you can try everything first.'));
  stage.append(empty);

  const ring = (attrs, ...extra) => sv('svg', { width: '18', height: '18', viewBox: '0 0 18 18', 'aria-hidden': 'true' }, sv('circle', { cx: '9', cy: '9', r: '7', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', ...attrs }), ...extra);
  const legendItem = (icon, label) => h('li', null, icon, label);
  const legend = h('ul', { class: 'gw-legend', 'aria-label': 'What the marks mean' },
    legendItem(ring({}, sv('circle', { cx: '14', cy: '4', r: '2.4', fill: 'var(--surface)', stroke: 'currentColor', 'stroke-width': '1.2' })), 'small ring: made by a model'),
    legendItem(ring({ 'stroke-dasharray': '3 2' }), 'dashed: unverified idea'),
    legendItem(ring({}, sv('line', { x1: '4', y1: '14', x2: '14', y2: '4', stroke: 'var(--danger)', 'stroke-width': '1.8' })), 'struck: marked as wrong'),
    legendItem(ring({ 'stroke-dasharray': '3 2', opacity: '.5' }), 'faint and dashed: being asked for'),
    h('li', null, 'colour: the direction a node was grown along'));

  const root = h('div', { class: 'gw-root' },
    h('header', { class: 'station-header' }, h('h1', null, 'Grow a Map'),
      h('p', { class: 'station-lede' }, 'Pick a starting idea and your own directions of meaning. A language model grows the map as you move: outward when you pass the edge, inward when you zoom in.')),
    h('p', { class: 'gw-standing', id: 'gw-standing' }, h('strong', null, 'Generated, may be wrong, check sources. '), 'Everything marked with a small ring was written by a language model, not by this site. A model can state false things with confidence. Its new ideas are labelled “unverified idea”. Nothing here is a proof.'),
    h('div', { class: 'gw-bar' }, startInput, siteList, startBtn, mapsBtn),
    h('div', { class: 'gw-bar' }, modelBtn, meterEl, h('label', { class: 'gw-check-label', for: 'gw-auto' }, autoBox, 'Grow as I move'), broadenBtn, linkBtn, mergeBtn),
    status,
    h('div', { class: 'gw-main' }, stage, panelHost),
    legend);
  el.append(root);

  const isPhone = () => globalThis.matchMedia && matchMedia('(max-width:760px)').matches;
  const view = createMapView(stage, {
    engine, reduced,
    // On a phone the sheet covers the lower part of the picture: fit and centre in what is left above it.
    inset: () => ({ l: 0, t: 0, r: 0, b: isPhone() ? Math.min(panelHost.offsetHeight, stage.clientHeight * 0.6) : 0 }),
    onSelect(id) {
      panel.show(id);
      if (id && isPhone()) requestAnimationFrame(() => view.focusNode(id));
    },
    onGrow: (nodeId, axisId, depth) => grow(nodeId, axisId, depth),
    onAxes: (nodeId, axes) => engine.setAxes(nodeId, axes),
    onMoved: () => scheduleSave(),
  });
  const panel = createPanel(panelHost, {
    engine, ctx,
    onGrow: (nodeId, axisId, depth) => grow(nodeId, axisId, depth),
    onAxes: (nodeId, axes) => engine.setAxes(nodeId, axes),
    onSelect: (id, detail) => {
      view.select(id);
      const n = engine.node(id);
      const sz = view.viewport.size();
      // "detail": zoom so the node and the ring of finer nodes around it fill the picture
      view.focusNode(id, detail && n ? Math.max(0.5, (0.9 * Math.min(sz.w, sz.h)) / (n.r * 6.1)) : undefined);
    },
    notify: say,
  });

  function grow(nodeId, axisId, depth) {
    const axis = engine.effectiveAxes(nodeId).find((a) => a.id === axisId);
    const asked = axis && engine.wasAsked(engine.expandKey(nodeId, axis));
    say(axis ? `Asking for nodes “${axis.label}”…` : '');
    return engine.expand(nodeId, axisId, depth || (asked ? 2 : 1)).then((r) => {
      if (r.ids && r.ids.length) say(`${r.ids.length} node${r.ids.length === 1 ? '' : 's'} added${engine.provider.sample ? ' (sample text)' : ''}. Generated: may be wrong.`);
      else if (r.cached) say('That direction was already asked. Nothing new was requested.');
      return r;
    });
  }

  // ---------------------------------------------------------------- meter, saving, the address
  function paintMeter() {
    const m = engine.meter.read();
    const p = engine.provider;
    modelBtn.textContent = `Model: ${p.sample ? 'sample answers (no key)' : p.label}`;
    const cost = p.sample ? 'sample answers cost nothing' : m.cost == null ? 'cost unknown for this model' : `about $${m.cost < 0.01 ? m.cost.toFixed(4) : m.cost.toFixed(2)}`;
    meterEl.textContent = `${m.tokens.toLocaleString('en-US')} tokens this session · ${cost}${m.budget ? ` · budget ${m.budget.toLocaleString('en-US')}` : ' · no budget'}`;
    meterEl.classList.toggle('is-spent', engine.meter.spent());
  }
  let saveTimer = 0;
  function scheduleSave() {
    if (dead || !engine.graph.seed) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 400);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    if (dead || !engine.graph.seed) return;
    maps.put(engine.toJSON()).catch(() => {});
    try { store && store.set('grow.last', engine.graph.id); } catch { /* not saved */ }
  }
  function setAddress() {
    try { const want = `#${focus}/grow${engine.graph.seed ? '-' + engine.graph.id : ''}`; if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
  }
  function afterLoad({ fit = true } = {}) {
    empty.hidden = !!engine.graph.seed;
    view.render();
    view.select(engine.graph.seed);
    if (fit) requestAnimationFrame(() => view.fit({ animate: false }));
    setAddress();
    saveNow();
  }

  offs.push(engine.on('change', () => { if (dead) return; empty.hidden = !!engine.graph.seed; view.render(); panel.refresh(); paintMeter(); scheduleSave(); }));
  offs.push(engine.on('notice', (n) => say(n.text, n.kind)));
  offs.push(engine.meter.subscribe(paintMeter));
  globalThis.addEventListener('pagehide', saveNow);
  offs.push(() => globalThis.removeEventListener('pagehide', saveNow));

  // ---------------------------------------------------------------- starting a map
  let index = null;
  const loadIndex = () => {
    if (index) return index;
    index = siteIndex().then((list) => { if (!dead) siteList.replaceChildren(...list.map((x) => h('option', { value: x.label }))); return list; });
    return index;
  };
  async function startFrom(text) {
    const t = String(text || '').trim();
    if (!t) { startInput.focus(); return; }
    engine.cancelAll();
    const list = index ? await index : [];
    const hit = list.find((x) => x.label === t);
    const seed = hit ? await siteSeed(hit.kind, hit.id) : null;
    engine.seed(seed ? { ...seed, axes: DEFAULT_AXES } : { title: t, summary: 'Your starting idea.' });
    startInput.value = '';
    afterLoad();
    say(seed ? 'Started from a place on this site. Its text is real site data. Choose a direction to grow.' : 'Started. Choose a direction on the compass to grow the map.');
  }
  startInput.addEventListener('focus', loadIndex, { once: true });
  startInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); startFrom(startInput.value); } });
  startBtn.addEventListener('click', () => startFrom(startInput.value));
  autoBox.addEventListener('change', () => { settings.auto = autoBox.checked; engine.setAuto(settings.auto); keep(); });
  broadenBtn.addEventListener('click', () => { if (engine.graph.seed) engine.broaden().then((r) => { if (r.ids && r.ids.length) { say(`${r.ids.length} wider field${r.ids.length === 1 ? '' : 's'} added around the map.`); view.fit(); } else if (r.cached) say('The map has already been broadened twice.'); }); });
  linkBtn.addEventListener('click', () => { if (engine.graph.seed) engine.link(); });
  mergeBtn.addEventListener('click', () => { if (engine.graph.seed) engine.mergeDuplicates(); });

  // ---------------------------------------------------------------- the model dialog
  const dlg = h('dialog', { class: 'gw-dialog', id: 'gw-model-dialog', 'aria-labelledby': 'gw-model-title' });
  function buildModelDialog() {
    const radio = (value, label) => { const r = h('input', { type: 'radio', name: 'gw-provider', value }); r.checked = settings.provider === value; return h('label', { class: 'gw-inline' }, r, label); };
    const keyState = (p) => ({ device: 'A key is saved on this device.', tab: 'A key is saved for this tab only. It goes when the tab closes.', page: 'A key is held for this page only.', none: 'No key is saved.' }[keys.where(p)]);
    const aKey = h('input', { type: 'password', class: 'gw-input', id: 'gw-key-anthropic', autocomplete: 'off', spellcheck: 'false', placeholder: 'Paste a key to save it' });
    const aState = h('p', { class: 'gw-muted gw-small', id: 'gw-keystate-anthropic', text: keyState('anthropic') });
    const aModel = h('select', { id: 'gw-anthropic-model' }, MODELS.anthropic.map((m) => { const o = h('option', { value: m.id }, `${m.label}: $${m.in} in, $${m.out} out per million tokens`); o.selected = m.id === settings.anthropicModel; return o; }));
    const oBase = h('input', { type: 'url', class: 'gw-input', id: 'gw-openai-base', value: settings.openaiBase, placeholder: 'https://api.openai.com/v1' });
    const oModel = h('input', { type: 'text', class: 'gw-input', id: 'gw-openai-model', value: settings.openaiModel, placeholder: 'the model’s name' });
    const oKey = h('input', { type: 'password', class: 'gw-input', id: 'gw-key-openai', autocomplete: 'off', spellcheck: 'false', placeholder: 'Paste a key (a local server needs none)' });
    const oState = h('p', { class: 'gw-muted gw-small', text: keyState('openai') });
    const oIn = h('input', { type: 'number', class: 'gw-input', min: '0', step: 'any', value: settings.priceIn, placeholder: 'optional' });
    const oOut = h('input', { type: 'number', class: 'gw-input', min: '0', step: 'any', value: settings.priceOut, placeholder: 'optional' });
    const remember = h('input', { type: 'checkbox', id: 'gw-remember' });
    remember.checked = !!settings.remember;
    const budget = h('input', { type: 'number', class: 'gw-input', id: 'gw-budget', min: '0', step: '1000', value: String(settings.budget) });
    const forget = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-forget' }, 'Forget my keys');
    const siteRow = h('div', { id: 'gw-site-row', hidden: '' }, radio('site', 'Site account (spends your site tokens)'), h('p', { class: 'gw-muted gw-small', id: 'gw-site-note' }));
    const form = h('form', { method: 'dialog' },
      h('h2', { id: 'gw-model-title' }, 'Which model answers'),
      h('fieldset', null, h('legend', null, 'No key'), radio('mock', 'Sample answers. No key, no network. The text is filler that says so.')),
      h('fieldset', null, h('legend', null, 'Anthropic'), radio('anthropic', 'Claude, with your own API key'), h('label', null, 'Model', aModel), h('label', null, 'API key', aKey), aState),
      h('fieldset', null, h('legend', null, 'OpenAI-compatible'), radio('openai', 'OpenAI, OpenRouter, or a local server such as Ollama or LM Studio'),
        h('label', null, 'Address', oBase), h('label', null, 'Model', oModel), h('label', null, 'API key', oKey), oState,
        h('div', { class: 'gw-row' }, h('label', { style: 'flex:1 1 8rem' }, '$ per million tokens in', oIn), h('label', { style: 'flex:1 1 8rem' }, '$ per million tokens out', oOut))),
      siteRow,
      h('fieldset', null, h('legend', null, 'Limits and keys'),
        h('label', null, 'Budget for this session, in tokens (0 means no limit)', budget),
        h('label', { class: 'gw-inline' }, remember, 'Remember my key on this device'),
        forget),
      h('div', { class: 'gw-privacy', id: 'gw-privacy' },
        h('p', null, h('strong', null, 'Where your key goes. '), 'It stays in this browser. By default it is kept for this tab only and is gone when you close it. If you tick “remember”, it is kept on this device until you press “Forget my keys”.'),
        h('p', null, 'It is sent to one place: the provider you chose, with each request. It is never sent to this site, never put in an address, a saved map, an exported file or a share link.'),
        h('p', null, 'A key in a browser can be read by anyone who uses this browser profile, and by browser extensions. Use a key with a spending limit. On a shared computer, do not tick “remember”.'),
        h('p', null, 'What you ask (the nodes and directions of your map) is sent to that provider. Their terms apply.')),
      h('div', { class: 'gw-row' }, h('button', { type: 'submit', class: 'btn btn-primary gw-btn', value: 'save', id: 'gw-model-save' }, 'Use this'), h('button', { type: 'submit', class: 'btn gw-btn', value: 'cancel', formnovalidate: '' }, 'Cancel')));
    forget.addEventListener('click', () => {
      keys.forgetAll();
      aKey.value = ''; oKey.value = '';
      remember.checked = false; settings.remember = false; keep();
      aState.textContent = keyState('anthropic'); oState.textContent = keyState('openai');
      if (settings.provider !== 'mock' && settings.provider !== 'site') { settings.provider = 'mock'; keep(); form.querySelector('input[value="mock"]').checked = true; }
      engine.setProvider(makeProvider());
      paintMeter();
      say('Your keys are forgotten. Nothing is stored in this browser now.');
    });
    form.addEventListener('submit', (e) => {
      if (e.submitter && e.submitter.value !== 'save') return;
      const chosen = form.querySelector('input[name="gw-provider"]:checked');
      settings.provider = chosen ? chosen.value : 'mock';
      settings.anthropicModel = aModel.value;
      settings.openaiBase = oBase.value.trim() || 'https://api.openai.com/v1';
      settings.openaiModel = oModel.value.trim();
      settings.priceIn = oIn.value; settings.priceOut = oOut.value;
      settings.budget = Math.max(0, Math.floor(Number(budget.value) || 0));
      const rememberNow = remember.checked;
      for (const [p, input] of [['anthropic', aKey], ['openai', oKey]]) {
        const typed = input.value.trim();
        const have = keys.get(p);
        if (typed) keys.set(p, typed, { remember: rememberNow });
        else if (have && rememberNow !== !!settings.remember) keys.set(p, have, { remember: rememberNow });   // move it between the two stores
        input.value = '';
      }
      settings.remember = rememberNow;
      keep();
      engine.meter.setBudget(settings.budget);
      engine.setProvider(makeProvider());
      paintMeter();
      say(engine.provider.sample ? 'Using sample answers.' : `Using ${engine.provider.label}. Calls go straight from this browser to the provider.`);
    });
    dlg.replaceChildren(form);
    // Is there a site account? Asked only now, when the reader opens this dialog.
    probeSite().then((me) => {
      if (dead || !me) return;
      site = me;
      siteRow.hidden = false;
      siteRow.querySelector('#gw-site-note').textContent = `Signed in${me.user.name ? ` as ${me.user.name}` : ''}.${me.tokens ? ` Balance: ${me.tokens.balance.toLocaleString('en-US')} tokens.` : ''}`;
    });
  }
  modelBtn.addEventListener('click', () => { buildModelDialog(); dlg.showModal(); });

  // ---------------------------------------------------------------- the maps dialog
  const mapsDlg = h('dialog', { class: 'gw-dialog', id: 'gw-maps-dialog', 'aria-labelledby': 'gw-maps-title' });
  async function buildMapsDialog() {
    const list = await maps.list();
    const note = h('p', { class: 'gw-muted gw-small', role: 'status' });
    const shareBox = h('textarea', { class: 'gw-share', readonly: '', hidden: '', 'aria-label': 'The share link' });
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: '' });
    const close = () => mapsDlg.close();
    const rows = list.map((m) => {
      let armed = false;
      const del = h('button', { type: 'button', class: 'btn gw-btn' }, 'Delete');
      del.addEventListener('click', async () => {
        if (!armed) { armed = true; del.textContent = 'Really delete?'; return; }
        await maps.remove(m.id);
        if (engine.graph.id === m.id) { engine.load({}); try { store && store.remove('grow.last'); } catch { /* not saved */ } afterLoad({ fit: false }); }
        buildMapsDialog();
      });
      return h('li', null, h('span', { class: 'gw-mapname', text: `${m.title || 'Untitled'} · ${m.nodes} nodes · ${String(m.updated).slice(0, 10)}` }),
        h('button', { type: 'button', class: 'btn gw-btn', onclick: async () => { const g = await maps.get(m.id); if (g) { engine.load(g); afterLoad(); close(); } } }, m.id === engine.graph.id ? 'Open (current)' : 'Open'), del);
    });
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      if (!f) return;
      try { const g = importFile(await f.text()); g.id = 'm' + Date.now().toString(36); engine.load(g); afterLoad(); close(); say('Map imported. Its model-made text was cleaned on the way in.'); }
      catch (err) { note.textContent = String(err.message || err); }
    });
    const has = !!engine.graph.seed;
    mapsDlg.replaceChildren(h('div', { class: 'gw-dbody' },
      h('h2', { id: 'gw-maps-title' }, 'Your maps'),
      h('p', { class: 'gw-muted gw-small' }, maps.available ? 'Maps are saved in this browser as you go. They are not sent anywhere.' : 'This browser blocks storage, so maps last only while this page is open. Export a file to keep one.'),
      rows.length ? h('ul', { class: 'gw-maplist' }, rows) : h('p', null, 'No saved maps yet.'),
      h('div', { class: 'gw-row' },
        h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-new', onclick: () => { engine.load({}); try { store && store.remove('grow.last'); } catch { /* not saved */ } afterLoad({ fit: false }); close(); startInput.focus(); } }, 'New map'),
        h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-export', disabled: has ? null : '', onclick: () => download(`grow-map-${engine.graph.id}.json`, exportFile(engine.toJSON()), 'application/json') }, 'Export file'),
        h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-import', onclick: () => file.click() }, 'Import file'),
        h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-share', disabled: has ? null : '', onclick: async () => {
          try {
            const url = `${new URL('../grow/share.html', import.meta.url).href}#${await encodeShare(engine.graph)}`;
            shareBox.hidden = false; shareBox.value = url;
            try { await navigator.clipboard.writeText(url); note.textContent = 'Link copied. The whole map is inside the link, after the #. It carries no key.'; }
            catch { note.textContent = 'Copy this link. The whole map is inside it, after the #. It carries no key.'; shareBox.select(); }
          } catch (err) { note.textContent = String(err.message || err); }
        } }, 'Share link'),
        h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-contrib', disabled: has ? null : '', onclick: async () => download(`grow-contribution-${engine.graph.id}.json`, JSON.stringify(await contribution(engine.graph), null, 1), 'application/json') }, 'Contribution file')),
      h('p', { class: 'gw-muted gw-small' }, 'A contribution file is this map in the form a shared, public map would accept. Nothing is sent: there is no shared map yet.'),
      shareBox, file, note,
      h('div', { class: 'gw-row' }, h('button', { type: 'button', class: 'btn gw-btn', onclick: close }, 'Close'))));
  }
  mapsBtn.addEventListener('click', async () => { await buildMapsDialog(); mapsDlg.showModal(); });
  root.append(dlg, mapsDlg);

  // ---------------------------------------------------------------- what the route asks for
  (async () => {
    paintMeter();
    const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
    const m = /^(algebra|concept|atlas)\.([A-Za-z0-9_-]+)$/.exec(token);
    try {
      if (m) {
        const seed = await siteSeed(m[1], m[2]);
        if (dead) return;
        if (seed) { engine.seed({ ...seed, axes: DEFAULT_AXES }); afterLoad(); say('Started from a place on this site. Choose a direction to grow.'); return; }
        say('That place was not found on the site.', 'error');
      } else if (token === 'shared') {
        let code = '';
        try { code = session.getItem('mv:grow.incoming') || ''; session.removeItem('mv:grow.incoming'); } catch { /* blocked */ }
        if (code) { const g = await decodeShare(code); if (dead) return; engine.load(g); afterLoad(); say('A shared map. Its text was made by a model somewhere else: generated, may be wrong.'); return; }
      } else if (token) {
        const g = await maps.get(token);
        if (dead) return;
        if (g) { engine.load(g); afterLoad(); return; }
      }
      const last = store && store.get('grow.last', null);
      const g = last ? await maps.get(last) : null;
      if (dead) return;
      if (g) { engine.load(g); afterLoad(); } else setAddress();
    } catch (err) { say(String((err && err.message) || 'The map could not be opened.'), 'error'); }
  })();

  return () => {
    dead = true;
    clearTimeout(saveTimer);
    if (engine.graph.seed) maps.put(engine.toJSON()).catch(() => {});
    engine.cancelAll();
    engine.setAuto(false);
    offs.forEach((off) => off());
    try { if (dlg.open) dlg.close(); if (mapsDlg.open) mapsDlg.close(); } catch { /* not open */ }
    panel.destroy();
    view.destroy();
    root.remove();
    offStyle();
  };
}
