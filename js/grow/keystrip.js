// js/grow/keystrip.js — bring your own key, in one calm strip on the page. No dialog, no questions.
//   1  open the provider's key page (a link, new tab)      2  paste the key      3  done
// The paste is the whole action: the provider is read off the key's shape, one tiny real call tests it, and the page
// switches from sample answers to the real model. A failure says what happened and the one thing to fix.
//
// The key never sits in the DOM after the paste: the field shows a mask and the key goes to the key store (memory, or
// localStorage when "remember on this device" is ticked). Nothing here logs, and no text shown contains the key.
//
//   SETTINGS (no secret in them): { provider: 'mock' | 'anthropic' | 'openai' | 'openrouter' | 'custom' | 'site',
//     models: { [provider]: id }, customBase, priceIn, priceOut, budget, remember, tested: 'provider|model|address' }
//   providerConfig(settings, keys) -> the cfg for createProvider          (pure)
//   liveProvider(settings, keys, deps) -> a tested key provider, or null  (pure; null means: use sample answers)
//   createKeyStrip(host, { settings, keep(), keys, meter, onChange(), say(text, kind), fetchFn?, origin? })
//     -> { paint(), destroy() }
import { h } from '../core/rich.js';
import { PROVIDERS, MODELS, MAP_STEPS, connectKey, createProvider, defaultModel, detectProvider, about, estimateCost, looksLikeKey, maskKey, money, probeSite } from './providers.js';

const KEYED = ['anthropic', 'openai', 'openrouter', 'custom'];
export const isKeyed = (p) => KEYED.includes(p);
export const modelOf = (settings, p = settings.provider) => (settings.models && settings.models[p]) || defaultModel(p);
const signature = (settings) => `${settings.provider}|${modelOf(settings)}|${settings.provider === 'custom' ? settings.customBase || '' : ''}`;

export function providerConfig(settings, keys) {
  const p = settings.provider;
  const pin = parseFloat(settings.priceIn), pout = parseFloat(settings.priceOut);
  return {
    key: keys.get(p), model: modelOf(settings), baseUrl: p === 'custom' ? settings.customBase || '' : '',
    workspace: p === 'anthropic' ? keys.get('anthropic.workspace') : '',
    price: p === 'custom' && pin >= 0 && pout >= 0 ? { in: pin, out: pout } : null,
  };
}
/** The real provider, only when a key is held and its tiny test passed for this very provider, model and address. */
export function liveProvider(settings, keys, deps) {
  const p = settings.provider;
  if (!isKeyed(p) || settings.tested !== signature(settings)) return null;
  if (!keys.get(p) && p !== 'custom') return null;
  return createProvider(p, providerConfig(settings, keys), deps);
}
/** Settings saved by the first build (anthropicModel, openaiBase, openaiModel) read into today's shape. */
export function migrateSettings(saved = {}) {
  const s = { provider: 'mock', models: {}, customBase: '', priceIn: '', priceOut: '', budget: 60000, remember: false, auto: true, tested: '', ...saved };
  if (!s.models || typeof s.models !== 'object') s.models = {};
  if (saved.openaiBase && !/api\.openai\.com/.test(saved.openaiBase) && !s.customBase) { s.customBase = saved.openaiBase; if (saved.openaiModel) s.models.custom = saved.openaiModel; if (s.provider === 'openai') s.provider = 'custom'; }
  for (const k of ['anthropicModel', 'openaiBase', 'openaiModel']) delete s[k];
  if (!['mock', 'site', ...KEYED].includes(s.provider)) s.provider = 'mock';
  return s;
}

export function createKeyStrip(host, { settings, keep, keys, meter, onChange, say = () => {}, fetchFn, origin = '' }) {
  let phase = 'idle';                   // idle | testing | failed
  let fail = null;                      // the last connectKey answer that was not ok
  let ac = null;
  let site = null;
  let dead = false;
  const info = () => PROVIDERS[settings.provider] || null;
  const held = () => isKeyed(settings.provider) && (!!keys.get(settings.provider) || (settings.provider === 'custom' && !!settings.customBase));
  const live = () => held() && settings.tested === signature(settings);

  const link = (p) => h('a', { class: 'gw-keylink', href: PROVIDERS[p].keyUrl, target: '_blank', rel: 'noopener noreferrer', 'data-provider': p }, PROVIDERS[p].label, h('span', { class: 'sr-only' }, ' key page, opens in a new tab'));
  const title = h('h2', { class: 'gw-key-title', id: 'gw-key-title' });
  const lede = h('p', { class: 'gw-key-lede' });
  const input = h('input', { type: 'password', class: 'gw-input gw-key-input', id: 'gw-key-input', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'data-1p-ignore': '', 'data-lpignore': 'true', placeholder: 'Paste the key here', 'aria-describedby': 'gw-key-note' });
  const keyLabel = h('label', { class: 'gw-key-label', for: 'gw-key-input' }, 'Paste the key');
  const forget = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-forget' }, 'Forget key');
  const result = h('div', { class: 'gw-key-result', id: 'gw-key-result', role: 'status', 'aria-live': 'polite' });
  const model = h('select', { class: 'gw-key-select', id: 'gw-model', 'aria-label': 'Model' });
  const retry = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-test' }, 'Test again');
  const cost = h('span', { class: 'gw-key-cost', id: 'gw-key-cost' });
  const controls = h('div', { class: 'gw-row gw-key-controls' }, model, retry, cost);
  const remember = h('input', { type: 'checkbox', id: 'gw-remember' });
  remember.checked = !!settings.remember;
  const note = h('div', { class: 'gw-key-foot' },
    h('p', { class: 'gw-key-note', id: 'gw-key-note' }, 'Your key stays in this page’s memory and goes only to the provider’s own API. It is gone when you close or reload the page.'),
    h('label', { class: 'gw-key-remember', for: 'gw-remember' }, remember, 'Remember on this device'));

  // Only when needed: an address for a key we do not recognise (or a local server), a workspace for a wide key.
  const base = h('input', { type: 'url', class: 'gw-input', id: 'gw-custom-base', placeholder: 'https://…/v1', value: settings.customBase || '', autocomplete: 'off', spellcheck: 'false' });
  const customModel = h('input', { type: 'text', class: 'gw-input', id: 'gw-custom-model', placeholder: 'the model’s name', value: (settings.models && settings.models.custom) || '', autocomplete: 'off', spellcheck: 'false' });
  const customBox = h('div', { class: 'gw-key-extra', id: 'gw-custom', hidden: '' },
    h('label', null, 'Address of the OpenAI-compatible API', base), h('label', null, 'Model', customModel));
  const workspace = h('input', { type: 'text', class: 'gw-input', id: 'gw-workspace', placeholder: 'wrkspc_…', autocomplete: 'off', spellcheck: 'false' });
  const workspaceBox = h('div', { class: 'gw-key-extra', id: 'gw-workspace-box', hidden: '' },
    h('label', null, 'Workspace ID (optional)', workspace),
    h('p', { class: 'gw-muted gw-small' }, 'or ', h('a', { href: PROVIDERS.anthropic.keyUrl, target: '_blank', rel: 'noopener noreferrer' }, 'create a key scoped to a workspace', h('span', { class: 'sr-only' }, ', opens in a new tab')), ' and paste that instead.'));

  const budget = h('input', { type: 'number', class: 'gw-input', id: 'gw-budget', min: '0', step: '1000', value: String(settings.budget) });
  const priceIn = h('input', { type: 'number', class: 'gw-input', id: 'gw-price-in', min: '0', step: 'any', value: settings.priceIn, placeholder: 'optional' });
  const priceOut = h('input', { type: 'number', class: 'gw-input', id: 'gw-price-out', min: '0', step: 'any', value: settings.priceOut, placeholder: 'optional' });
  const other = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-other' }, 'Use another service or a local server');
  const siteBtn = h('button', { type: 'button', class: 'btn gw-btn', id: 'gw-site', hidden: '' }, 'Use my site account');
  const siteNote = h('span', { class: 'gw-muted gw-small', id: 'gw-site-note' });
  const prices = h('div', { class: 'gw-row', id: 'gw-prices', hidden: '' }, h('label', null, '$ per million tokens in', priceIn), h('label', null, '$ per million tokens out', priceOut));
  const more = h('details', { class: 'gw-key-more', id: 'gw-more' }, h('summary', null, 'More options'),
    h('div', { class: 'gw-key-moregrid' },
      h('label', null, 'Stop after this many tokens in one session (0 means no limit)', budget),
      prices, h('div', { class: 'gw-row' }, other, siteBtn, siteNote),
      h('p', { class: 'gw-muted gw-small' }, 'A key in a browser can be read by anyone who uses this browser profile, and by extensions. Use a key with a spending limit. What you ask (the nodes and directions of your map) is sent to the provider you chose; their terms apply.')));

  const steps = h('ol', { class: 'gw-steps' },
    h('li', { class: 'gw-step', id: 'gw-step-1' }, h('span', { class: 'gw-step-n', 'aria-hidden': 'true' }, '1'), h('div', { class: 'gw-step-body' }, h('span', null, 'Open a key page: '), link('anthropic'), link('openai'), link('openrouter'))),
    h('li', { class: 'gw-step', id: 'gw-step-2' }, h('span', { class: 'gw-step-n', 'aria-hidden': 'true' }, '2'), h('div', { class: 'gw-step-body gw-row' }, keyLabel, input, forget)),
    h('li', { class: 'gw-step', id: 'gw-step-3' }, h('span', { class: 'gw-step-n', 'aria-hidden': 'true' }, '3'), h('div', { class: 'gw-step-body' }, result, controls, customBox, workspaceBox)));
  const root = h('section', { class: 'gw-key', id: 'gw-key', 'aria-labelledby': 'gw-key-title' }, title, lede, steps, note, more);
  host.append(root);

  const line = (cls, ...kids) => h('p', { class: `gw-key-line ${cls}` }, ...kids);
  const pageLink = (href, text) => (href ? h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text, h('span', { class: 'sr-only' }, ', opens in a new tab')) : null);

  function paint() {
    if (dead) return;
    const p = settings.provider, i = info(), has = held(), on = live(), siteOn = p === 'site';
    root.dataset.state = phase === 'testing' ? 'testing' : on ? 'live' : phase === 'failed' ? 'failed' : siteOn ? 'site' : 'sample';
    title.textContent = on ? `Connected to ${i.id === 'custom' ? 'your service' : i.label}` : siteOn ? 'Using your site account' : 'Sample answers are on';
    lede.textContent = on ? 'Real answers now. Calls go straight from this browser to the provider.' : siteOn ? 'Answers are paid from your site tokens. To use your own key instead:' : 'Everything on this page already works, with filler text. For real answers, three steps:';
    root.querySelector('#gw-step-1').hidden = on;
    forget.hidden = !has && !siteOn;
    forget.textContent = siteOn && !has ? 'Back to sample answers' : 'Forget key';
    input.readOnly = !!keys.get(p) && isKeyed(p);
    input.type = input.readOnly ? 'text' : 'password';
    if (input.readOnly) input.value = maskKey(keys.get(p)); else if (/•/.test(input.value)) input.value = '';
    keyLabel.textContent = input.readOnly ? 'Your key' : 'Paste the key';
    input.setAttribute('aria-label', input.readOnly ? `Your ${i.label} key, hidden` : 'API key');

    const list = MODELS[p] || [];
    model.hidden = !has || !list.length;
    if (!model.hidden) model.replaceChildren(...list.map((m) => { const o = h('option', { value: m.id }, `${m.label} · $${m.in} in, $${m.out} out per million tokens`); o.selected = m.id === modelOf(settings); return o; }));
    customBox.hidden = p !== 'custom';
    prices.hidden = p !== 'custom';
    workspaceBox.hidden = !(p === 'anthropic' && has && ((fail && fail.code === 'workspace') || keys.get('anthropic.workspace')));
    if (document.activeElement !== workspace) workspace.value = keys.get('anthropic.workspace');
    retry.hidden = !has || phase === 'testing' || (on && phase !== 'failed');
    retry.textContent = phase === 'failed' ? 'Test again' : 'Test';
    for (const el of [model, retry, base, customModel, workspace]) el.disabled = phase === 'testing';

    const price = on ? liveProvider(settings, keys).price : null;
    const perMap = estimateCost(price, MAP_STEPS);
    cost.textContent = !on ? '' : perMap == null ? 'Cost unknown for this model. Add its prices under More options.' : `A map costs ${about(perMap)} (${MAP_STEPS} steps, ${money(estimateCost(price))} each). An estimate.`;

    if (phase === 'testing') result.replaceChildren(line('is-wait', 'Testing the key with one tiny call…'));
    else if (phase === 'failed' && fail) {
      result.replaceChildren(
        line('is-bad', h('span', { class: 'gw-key-mark', 'aria-hidden': 'true' }, '!'), h('strong', null, fail.message), ' ', fail.fix, ' ',
          fail.code === 'credit' ? pageLink(i && i.billingUrl, 'Open the billing page') : fail.code === 'auth' || fail.code === 'permission' ? pageLink(i && i.keyUrl, 'Open the key page') : null),
        fail.detail ? line('gw-muted gw-small', `${fail.who || (i && i.id !== 'custom' ? i.label : 'The service')} said: “${fail.detail}”`) : null);
    } else if (on) result.replaceChildren(line('is-ok', h('span', { class: 'gw-key-mark', 'aria-hidden': 'true' }, '✓'), h('strong', null, 'The key works.'), ` ${liveProvider(settings, keys).label} answers from now on.`));
    else if (has) result.replaceChildren(line('', p === 'custom' && !settings.customBase ? 'Give the address of the service, then press Test.' : 'Press Test to check it with one tiny call.'));
    else result.replaceChildren(line('gw-muted', 'Done. The page tests the key with one tiny call and switches over.'));
  }

  async function test() {
    if (!held()) return;
    if (ac) ac.abort();
    const mine = (ac = new AbortController());
    phase = 'testing'; fail = null; settings.tested = ''; keep();
    paint(); onChange();
    let out;
    try { out = await connectKey({ provider: settings.provider, ...providerConfig(settings, keys) }, { fetchFn, signal: mine.signal }); }
    catch { return; }                                         // aborted: a newer test or "forget" took over
    if (dead || mine !== ac) return;
    ac = null;
    if (out.ok) {
      phase = 'idle'; settings.tested = signature(settings); keep();
      meter.add(out.usage, out.price);
      onChange(); paint();
      say(`The key works. ${out.label} answers from now on. The test used ${out.usage.input + out.usage.output} tokens.`);
    } else {
      phase = 'failed'; fail = out;
      // A key the provider refuses is of no use: drop it, so the field is open for the next paste straight away.
      if (out.code === 'auth') { keys.forgetAll(); settings.provider = 'mock'; keep(); onChange(); }
      paint();
      if (out.code === 'auth') input.focus();
      if (out.code === 'workspace') workspace.focus(); else if (out.code === 'need-address') base.focus();
    }
  }

  function accept(raw) {
    const k = String(raw || '').trim();
    if (!k || input.readOnly) return;
    input.value = '';
    if (!looksLikeKey(k)) { phase = 'failed'; fail = { code: 'not-a-key', message: 'That does not look like an API key.', fix: 'Copy the whole key from the key page and paste it again.', detail: '' }; paint(); return; }
    const p = detectProvider(k);
    keys.forgetAll();
    keys.set(p, k, { remember: !!settings.remember });
    settings.provider = p; settings.tested = ''; keep();
    if (p === 'custom' && !settings.customBase) { phase = 'failed'; fail = { code: 'need-address', message: 'This is not an Anthropic, OpenAI or OpenRouter key.', fix: 'Give the address of the service it belongs to, then press Test again.', detail: '' }; paint(); onChange(); base.focus(); return; }
    test();
  }

  function forgetAll() {
    if (ac) { ac.abort(); ac = null; }
    keys.forgetAll();
    settings.provider = 'mock'; settings.tested = ''; keep();
    phase = 'idle'; fail = null; input.value = '';
    paint(); onChange();
    say('Sample answers are on. No key is held or stored in this browser.');
    input.focus();
  }

  input.addEventListener('paste', (e) => {
    const t = e.clipboardData && e.clipboardData.getData('text');
    if (!t || input.readOnly) return;
    e.preventDefault();
    accept(t);
  });
  input.addEventListener('change', () => accept(input.value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); accept(input.value); } });
  forget.addEventListener('click', forgetAll);
  retry.addEventListener('click', test);
  model.addEventListener('change', () => { settings.models = { ...settings.models, [settings.provider]: model.value }; keep(); test(); });
  remember.addEventListener('change', () => { settings.remember = remember.checked; keep(); keys.remember(settings.remember); say(settings.remember ? 'The key is now kept on this device until you press “Forget key”.' : 'The key is back in this page’s memory only. It goes when you close or reload the page.'); });
  base.addEventListener('change', () => { settings.customBase = base.value.trim(); settings.tested = ''; keep(); if (settings.customBase && modelOf(settings)) test(); else { paint(); onChange(); } });
  customModel.addEventListener('change', () => { settings.models = { ...settings.models, custom: customModel.value.trim() }; settings.tested = ''; keep(); if (settings.customBase && modelOf(settings)) test(); else { paint(); onChange(); } });
  workspace.addEventListener('change', () => { keys.set('anthropic.workspace', workspace.value, { remember: !!settings.remember }); test(); });
  for (const el of [base, customModel, workspace]) el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
  budget.addEventListener('change', () => { settings.budget = Math.max(0, Math.floor(Number(budget.value) || 0)); keep(); meter.setBudget(settings.budget); });
  for (const el of [priceIn, priceOut]) el.addEventListener('change', () => { settings.priceIn = priceIn.value; settings.priceOut = priceOut.value; keep(); paint(); onChange(); });
  other.addEventListener('click', () => {
    if (settings.provider !== 'custom') { if (ac) { ac.abort(); ac = null; } keys.forgetAll(); settings.provider = 'custom'; settings.tested = ''; keep(); phase = 'idle'; fail = null; }
    paint(); onChange();
    base.focus();
  });
  // Is there a site account? Asked only when the reader opens "More options", so a static host logs no 404 per visit.
  more.addEventListener('toggle', () => {
    if (!more.open || site !== null) return;
    site = false;
    probeSite(fetchFn, origin).then((me) => {
      if (dead || !me) return;
      site = me; siteBtn.hidden = false;
      siteNote.textContent = `Signed in${me.user.name ? ` as ${me.user.name}` : ''}.${me.tokens ? ` Balance: ${me.tokens.balance.toLocaleString('en-US')} tokens.` : ''}`;
    });
  });
  siteBtn.addEventListener('click', () => { if (ac) { ac.abort(); ac = null; } keys.forgetAll(); settings.provider = 'site'; settings.tested = ''; keep(); phase = 'idle'; fail = null; paint(); onChange(); say('Using your site account.'); });

  paint();
  return { paint, destroy() { dead = true; if (ac) ac.abort(); root.remove(); } };
}

export const KEY_CSS = `
.gw-key{display:grid;gap:.5rem;padding:.75rem .9rem;border:1px solid var(--border-strong);border-radius:var(--radius);background:var(--surface);min-width:0}
.gw-key[data-state="live"]{border-color:var(--ok)}
.gw-key[data-state="failed"]{border-color:var(--danger)}
.gw-key-title{margin:0;font:600 1.05rem/1.25 var(--font-display)}
.gw-key-lede,.gw-key-note,.gw-key-line{margin:0;font-size:.92rem}
.gw-key-note{color:var(--text-muted)}
.gw-steps{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.gw-step{display:flex;gap:.6rem;align-items:flex-start;min-width:0}
.gw-step[hidden]{display:none}
.gw-step-n{flex:none;display:grid;place-items:center;width:1.7rem;height:1.7rem;margin-top:.5rem;border:1.5px solid var(--border-strong);border-radius:50%;font:700 .85rem/1 var(--font);font-variant-numeric:tabular-nums}
.gw-key[data-state="live"] .gw-step-n{display:none}
.gw-step-body{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:.4rem .6rem;align-items:center;min-height:var(--tap)}
#gw-step-3 .gw-step-body{display:grid;gap:.45rem;align-items:start;padding-top:.6rem}
.gw-keylink{display:inline-flex;align-items:center;min-height:var(--tap);padding:0 .7rem;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);color:var(--text);font-weight:600;text-decoration:none}
.gw-keylink::after{content:"↗";margin-left:.35rem;font-weight:400}
.gw-keylink:hover{background:var(--surface-2)}
.gw-key-label{font-size:.92rem}
.gw-key-input{flex:1 1 16rem;max-width:30rem;font-family:var(--font-mono)}
.gw-key-input[readonly]{background:var(--surface-2);color:var(--text-muted)}
.gw-key-mark{display:inline-grid;place-items:center;width:1.35rem;height:1.35rem;margin-right:.4rem;border-radius:50%;color:var(--surface);font:700 .85rem/1 var(--font);vertical-align:-.15rem}
.gw-key-line.is-ok .gw-key-mark{background:var(--ok)}
.gw-key-line.is-bad .gw-key-mark{background:var(--danger)}
.gw-key-foot{display:flex;flex-wrap:wrap;gap:.2rem 1rem;align-items:center}
.gw-key-foot .gw-key-note{flex:1 1 18rem}
.gw-key-select{min-height:var(--tap);max-width:100%;padding:0 .6rem;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font:inherit;font-size:.9rem}
.gw-key-cost{font-size:.9rem;color:var(--text-muted)}
.gw-key-extra{display:grid;gap:.45rem;max-width:32rem}
.gw-key-extra[hidden]{display:none}
.gw-key label{font-size:.9rem}
.gw-key-extra label,.gw-key-moregrid label{display:grid;gap:.2rem;min-width:0}
.gw-key-extra .gw-input,.gw-key-moregrid .gw-input{flex:none;width:100%}
.gw-key-remember{display:inline-flex;align-items:center;gap:.4rem;min-height:var(--tap);cursor:pointer;white-space:nowrap}
.gw-key-remember input{width:1.15rem;height:1.15rem}
.gw-key-more summary{display:inline-flex;align-items:center;min-height:var(--tap);font-size:.9rem;cursor:pointer}
.gw-key-moregrid{display:grid;gap:.6rem;max-width:36rem;padding:.3rem 0 .2rem}
.gw-key-moregrid .gw-row label{flex:1 1 9rem}
.gw-key-moregrid p{margin:0}
@media (max-width:520px){.gw-key{padding:.65rem .7rem}.gw-key-input{flex-basis:100%;max-width:none}.gw-key-select{width:100%}}
`;
