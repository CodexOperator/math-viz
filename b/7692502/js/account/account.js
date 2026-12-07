// The account button and sheet. Loaded only when the account service exists (see boot.js).
// Everything is built with textContent: nothing from the server is ever parsed as HTML.

import { WALLET_TEXT, discoverWallets, signInWithWallet } from './wallet.js';

const MICRO = 1_000_000;
let mountEl = null;
let state = null;
let dialog = null;
let view = 'home';
let turnstileToken = null;

// ---- small helpers ------------------------------------------------------------------------------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}

function svg(pathD) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', pathD);
  s.append(p);
  return s;
}

export function credits(micro) {
  const n = (micro || 0) / MICRO;
  return n.toLocaleString(undefined, { maximumFractionDigits: n >= 100 ? 0 : 2 });
}

const money = (cents, currency = 'usd') => new Intl.NumberFormat(undefined, { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (method !== 'GET' && state && state.csrf) headers['x-csrf-token'] = state.csrf;
  try {
    const res = await fetch(path, { method, headers, credentials: 'same-origin', cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await res.json();
    if (data && typeof data === 'object') return data;
  } catch { /* fall through */ }
  return { ok: false, error: { code: 'network', message: 'The site could not be reached. Check your connection and try again.' } };
}

function requestKey() {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

const here = () => `${location.pathname}${location.search}${location.hash}`;
const savedRef = () => { try { return localStorage.getItem('mv:ref') || ''; } catch { return ''; } };

function startUrl(provider, intent = 'login') {
  const q = new URLSearchParams({ return: here() });
  if (intent !== 'login') q.set('intent', intent);
  if (intent === 'login' && savedRef()) q.set('ref', savedRef());
  if (turnstileToken) q.set('ts', turnstileToken);
  return `/auth/${provider}/start?${q}`;
}

const NOTICES = {
  welcome: 'You are signed in. Welcome.',
  signed_in: 'You are signed in.',
  linked: 'That sign-in is now linked to your account.',
  confirmed: 'Thanks. That confirms it is you.',
  cancelled: 'Sign-in cancelled.',
  failed: "Sign-in didn't finish. Try again.",
  identity_in_use: 'That sign-in already belongs to another account. Accounts are never merged automatically.',
  wrong_identity: 'That is not one of the sign-ins on this account.',
  reauth_required: 'Confirm it is you first, then try again.',
  link_session: 'Sign in again, then link the account.',
  account_closed: 'That account was closed.',
  rate_limited: 'Too many tries. Wait a few minutes.',
  paid: 'Thank you. Your credits appear here as soon as the payment is confirmed.',
  pay_cancelled: 'Payment cancelled. Nothing was charged.',
  age_blocked: 'Accounts are for adults. The study material is open to everyone and needs no account.',
};

// The one sentence about what credits are. It is on every screen that mentions them.
const TERMS = 'Credits are for use on this site only. They have no cash value except where the law requires, and they may not be sold or traded.';
// Preset notes: the only words one person can attach for another. There is no free text.
const NOTE_LABEL = { thanks: 'Thank you', keep_going: 'Keep going', good_luck: 'Good luck', welcome: 'Welcome', well_done: 'Well done' };
const pending = (name) => { try { return sessionStorage.getItem(`mv:${name}`) || ''; } catch { return ''; } };
const setPending = (name, v) => { try { if (v) sessionStorage.setItem(`mv:${name}`, v); else sessionStorage.removeItem(`mv:${name}`); } catch { /* private mode */ } };

// ---- state --------------------------------------------------------------------------------------
async function refresh() {
  const next = await api('/api/me');
  if (!next.ok || next.platform !== 1) return state;
  state = next;
  paintButton();
  document.dispatchEvent(new CustomEvent('mv:account', { detail: state }));
  if (dialog && dialog.open) render();
  return state;
}

function paintButton() {
  mountEl.replaceChildren();
  const signedIn = state.signedIn;
  const label = signedIn ? `Account: ${state.user.name}, ${credits(state.balances.available)} credits` : 'Sign in';
  const btn = h('button', { type: 'button', class: 'icon-btn acct-btn', 'aria-label': label, title: label, 'aria-haspopup': 'dialog', 'data-signed-in': signedIn ? 'true' : null, onclick: () => open() },
    svg('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0'));
  if (signedIn) btn.append(h('span', { class: 'acct-btn-bal', 'aria-hidden': 'true', text: credits(state.balances.available) }));
  mountEl.append(btn);
  mountEl.hidden = false;
  document.documentElement.dataset.account = 'on';
}

// ---- the sheet ----------------------------------------------------------------------------------
function ensureDialog() {
  if (dialog) return dialog;
  dialog = h('dialog', { class: 'acct-sheet', 'aria-labelledby': 'acct-title' });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });   // tap outside closes
  dialog.addEventListener('close', () => { const b = mountEl.querySelector('button'); if (b) b.focus(); });
  document.body.append(dialog);
  return dialog;
}

export function open(which = 'home') {
  view = which;
  ensureDialog();
  render();
  if (!dialog.open) dialog.showModal();
}

let flash = null;
function say(text, kind = 'info') { flash = text ? { text, kind } : null; if (dialog && dialog.open) render(); }

function section(title, ...kids) {
  return h('section', { class: 'acct-section' }, h('h3', { class: 'acct-h', text: title }), ...kids);
}

function busyButton(label, fn, cls = 'btn') {
  const b = h('button', { type: 'button', class: cls, text: label });
  b.addEventListener('click', async () => {
    if (b.disabled) return;
    b.disabled = true; b.setAttribute('aria-busy', 'true');
    try { await fn(b); } finally { b.disabled = false; b.removeAttribute('aria-busy'); }
  });
  return b;
}

function render() {
  const d = ensureDialog();
  const title = !state.signedIn ? 'Sign in' : view === 'home' ? 'Your account' : needsAge() ? 'One question first' : { buy: 'Buy credits', spread: 'Spread the knowledge', gift: 'Spread the knowledge', invite: 'Invite a friend', history: 'History', manage: 'Sign-ins and data' }[view] || 'Your account';
  const head = h('header', { class: 'acct-head' },
    state.signedIn && view !== 'home' && !needsAge() ? h('button', { type: 'button', class: 'acct-back', 'aria-label': 'Back to your account', onclick: () => { view = 'home'; flash = null; render(); } }, svg('M15 5l-7 7 7 7')) : null,
    h('h2', { class: 'acct-title', id: 'acct-title', text: title }),
    h('button', { type: 'button', class: 'acct-close', 'aria-label': 'Close', onclick: () => d.close() }, svg('M6 6l12 12M18 6L6 18')));
  const body = h('div', { class: 'acct-body' });
  if (flash) body.append(h('p', { class: `acct-flash acct-flash-${flash.kind}`, role: flash.kind === 'bad' ? 'alert' : 'status', text: flash.text }));
  const views = { home: viewHome, buy: viewBuy, spread: viewSpread, gift: viewSpread, invite: viewInvite, history: viewHistory, manage: viewManage };
  body.append(...(!state.signedIn ? viewSignIn() : needsAge() ? viewAge() : (views[view] || viewHome)()));
  d.replaceChildren(head, body);
}

// ---- signed out ---------------------------------------------------------------------------------
function turnstileBox(onToken) {
  if (!state.turnstileSitekey) return null;
  const box = h('div', { class: 'acct-turnstile' });
  const mountWidget = () => { try { window.turnstile.render(box, { sitekey: state.turnstileSitekey, callback: (t) => { turnstileToken = t; onToken(); }, 'expired-callback': () => { turnstileToken = null; onToken(); } }); } catch { /* shown as "check unavailable" below */ } };
  if (window.turnstile) mountWidget();
  else {
    const s = h('script', { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true });
    s.addEventListener('load', mountWidget);
    document.head.append(s);
  }
  return box;
}

function providerLinks(intent, onlyIds = null) {
  const list = h('div', { class: 'acct-providers' });
  const needCheck = !!state.turnstileSitekey && intent === 'login';
  for (const p of state.providers) {
    if (onlyIds && !onlyIds.includes(p.id)) continue;
    const verb = intent === 'link' ? 'Link' : intent === 'reauth' ? 'Confirm with' : 'Continue with';
    const a = h('a', { class: 'btn acct-provider', href: startUrl(p.id, intent), 'data-provider': p.id, rel: 'nofollow' },
      h('span', { text: `${verb} ${p.label}` }),
      p.professionalOnly ? h('small', { text: 'Professional (business or creator) accounts only' }) : null);
    a.addEventListener('click', (e) => {
      if (needCheck && !turnstileToken) { e.preventDefault(); say('Complete the check first.', 'bad'); return; }
      a.href = startUrl(p.id, intent);     // pick up the current page and check token
    });
    list.append(a);
  }
  return list;
}

function walletBlock(intent) {
  if (!state.wallet || !state.wallet.enabled) return null;
  const wrap = h('div', { class: 'acct-signer' });
  const note = h('p', { class: 'acct-note' }, WALLET_TEXT.note[0], h('strong', { text: WALLET_TEXT.note[1] }), WALLET_TEXT.note[2]);
  const list = h('div', { class: 'acct-providers' });
  const status = h('p', { class: 'acct-note', role: 'status' });
  discoverWallets().then((wallets) => {
    if (!wallets.length) { status.textContent = WALLET_TEXT.none; return; }
    for (const w of wallets.slice(0, 6)) {
      const verb = intent === 'link' ? 'Link' : intent === 'reauth' ? 'Confirm with' : 'Sign in with';
      list.append(busyButton(`${verb} ${w.name}`, async () => {
        if (state.turnstileSitekey && intent === 'login' && !turnstileToken) { say('Complete the check first.', 'bad'); return; }
        status.textContent = WALLET_TEXT.check;
        try {
          const done = await signInWithWallet(w, { post: (path, body) => api(path, { method: 'POST', body }), chainIds: state.wallet.chainIds, intent, ref: intent === 'login' ? savedRef() || null : null, turnstile: turnstileToken });
          flash = { text: NOTICES[done.notice] || 'Done.', kind: 'ok' };
          view = intent === 'login' ? 'home' : 'manage';
          await refresh();
        } catch (err) {
          status.textContent = '';
          say(err && err.message ? err.message : WALLET_TEXT.failed, 'bad');
        }
      }, 'btn acct-provider'));
    }
  });
  wrap.append(list, status, note);
  return wrap;
}

// The age screen. Neutral on purpose: one question, no hint of which answer does what.
const needsAge = () => !!(state && state.signedIn && state.age && state.age.required && !state.user.adult);

function viewAge() {
  const year = h('input', { type: 'text', id: 'acct-year', inputmode: 'numeric', autocomplete: 'off', maxlength: '4', pattern: '[0-9]{4}', placeholder: 'YYYY' });
  return [
    h('form', { class: 'acct-form', onsubmit: async (e) => {
      e.preventDefault();
      const y = Number(year.value);
      if (!/^[0-9]{4}$/.test(year.value)) { say('Enter the year as four digits.', 'bad'); return; }
      const r = await api('/api/account/age', { method: 'POST', body: { birthYear: y } });
      if (!r.ok) { say(r.error.message, 'bad'); return; }
      flash = r.adult ? null : { text: NOTICES.age_blocked + ' Your account was removed and nothing about you was kept.', kind: 'info' };
      view = 'home';
      await refresh();
      if (r.adult) await claimPending();
    } },
    h('label', { for: 'acct-year', text: 'What year were you born?' }), year,
    h('button', { type: 'submit', class: 'btn', text: 'Continue' })),
    h('p', { class: 'acct-note', text: 'The year is not stored.' }),
    h('div', { class: 'acct-row' }, busyButton('Sign out', async () => { await api('/auth/logout', { method: 'POST', body: {} }); flash = null; await refresh(); }, 'btn')),
  ];
}

function viewSignIn() {
  const out = [];
  out.push(h('p', { class: 'acct-lead', text: 'Sign in to buy credits and use the tools that cost credits. Everything else on this site works without an account, and your study progress stays on this device either way.' }));
  if (state.region === false) { out.push(h('p', { class: 'acct-note', text: 'Accounts and credits are not available in your country yet. The study material is open to everyone.' })); return out; }
  if (pending('gift') || pending('invite')) out.push(h('p', { class: 'acct-flash acct-flash-info', role: 'status', text: pending('invite') ? 'Someone shared a free trial with you. Sign in with a new account to use it.' : 'Someone sent you credits. Sign in to receive them.' }));
  const hasAny = state.providers.length || (state.wallet && state.wallet.enabled);
  if (!hasAny) { out.push(h('p', { class: 'acct-note', text: 'Sign-in is not switched on yet.' })); return out; }
  out.push(h('p', { class: 'acct-note', text: 'Accounts are for adults (18 or over).' }));
  const box = turnstileBox(() => {});
  if (box) out.push(box);
  if (state.providers.length) out.push(providerLinks('login'));
  const w = walletBlock('login');
  if (w) out.push(section(WALLET_TEXT.heading, w));
  out.push(h('p', { class: 'acct-note', text: 'We keep the id your sign-in provider gives us and a display name. No email address, no contacts, no posting rights. You can export or delete your account at any time.' }));
  return out;
}

// ---- signed in ----------------------------------------------------------------------------------
function navButton(label, hint, target) {
  return h('button', { type: 'button', class: 'acct-nav', onclick: () => { view = target; flash = null; render(); } }, h('span', { class: 'acct-nav-label', text: label }), hint ? h('span', { class: 'acct-nav-hint', text: hint }) : null);
}

function viewHome() {
  const b = state.balances;
  const out = [];
  out.push(h('p', { class: 'acct-who' }, h('span', { text: state.user.name }), ' ', h('span', { class: 'acct-code', title: 'Your account code. A friend needs it to send you credits.', text: state.user.code })));
  const rows = h('dl', { class: 'acct-bal' });
  const row = (k, v, hint) => rows.append(h('div', { class: 'acct-bal-row' }, h('dt', { text: k }), h('dd', {}, h('span', { text: v }), hint ? h('small', { text: hint }) : null)));
  row('Credits you can spend', credits(b.available));
  const gifts = state.features && state.features.gifts;
  if (b.pending && gifts) row('of which still clearing', credits(b.pending), `Bought in the last ${state.limits.clearingDays} days. You can spend them now; you can send them to a friend once they clear.`);
  if (b.giftable && gifts) row('Can be sent to a friend', credits(b.giftable));
  if (b.bonus) row('Received, trial and reward credits', credits(b.bonus), 'For use here. They cannot be sent on, and trial and reward credits expire.');
  if (b.held) row('Reserved by a running request', credits(b.held));
  out.push(rows);
  if (b.debt) out.push(h('p', { class: 'acct-flash acct-flash-bad', role: 'alert', text: `This account owes ${credits(b.debt)} credits after a refund or a payment dispute. Your next purchase pays that first.` }));
  if (state.user.frozen) out.push(h('p', { class: 'acct-flash acct-flash-bad', role: 'alert', text: state.user.frozen === 'locked' ? 'This account is locked. Contact support.' : 'Sending credits and buying are paused on this account while a payment is being looked at.' }));
  if (state.user.trial) out.push(h('p', { class: 'acct-flash acct-flash-info', role: 'status', text: 'This is a trial account: the free credits are for trying the tools, and they expire. Buy credits once and it becomes an ordinary account.' }));
  out.push(h('p', { class: 'acct-note', text: `Credits pay for this site's own tools, such as growing a map or making an explainer. ${TERMS} ${state.llm ? 'Using your own API key costs no credits.' : 'Right now the tools run on your own API key only: it stays in this browser and is never sent to this site.'}` }));
  const nav = h('div', { class: 'acct-navs' });
  if (state.payments) nav.append(navButton('Buy credits', 'One-time purchase. No subscription.', 'buy'));
  const f = state.features || {};
  if (f.gifts || f.invites) nav.append(navButton('Spread the knowledge', f.gifts && f.invites ? 'Send credits to a friend, or share a free trial' : f.gifts ? 'Send credits to a friend' : 'Share a free trial', 'spread'));
  if (f.referral) nav.append(navButton('Invite a friend', `Earn ${credits(state.limits.bounty)} reward credits once`, 'invite'));
  nav.append(navButton('History', null, 'history'));
  nav.append(navButton('Sign-ins and data', 'Link, export, delete', 'manage'));
  out.push(nav);
  out.push(h('div', { class: 'acct-row' }, busyButton('Sign out', async () => { await api('/auth/logout', { method: 'POST', body: {} }); flash = null; await refresh(); }, 'btn')));
  return out;
}

function viewBuy() {
  const p = state.payments;
  const out = [];
  if (!p) return [h('p', { class: 'acct-note', text: 'Buying credits is not switched on yet.' })];
  out.push(h('p', { class: 'acct-lead', text: 'Credits are bought once and used as you go. There is no subscription and nothing renews. The price on each button is everything you pay: the credits plus card processing.' }));
  const go = async (cents) => {
    const r = await api('/api/pay/checkout', { method: 'POST', body: { cents, turnstile: turnstileToken } });
    if (!r.ok) { say(r.error.message, 'bad'); return; }
    let host = '';
    try { const u = new URL(r.url); host = u.protocol === 'https:' ? u.hostname : ''; } catch { /* handled below */ }
    if (!(host === 'stripe.com' || host.endsWith('.stripe.com'))) { say('The payment page address looked wrong, so it was not opened.', 'bad'); return; }
    location.assign(r.url);
  };
  const box = turnstileBox(() => {});
  if (box) out.push(box);
  const packs = h('div', { class: 'acct-packs' });
  const first = !!state.firstPurchase;
  for (const pack of p.packs) {
    if (first && pack.cents > p.firstPurchaseMaxCents) continue;         // a first purchase is one of the smaller packs
    packs.append(busyButton(`${credits(pack.credits * MICRO)} credits for ${money(pack.chargeCents, p.currency)}`, () => go(pack.cents), 'btn acct-pack'));
  }
  out.push(packs);
  if (first && p.packs.some((x) => x.cents > p.firstPurchaseMaxCents)) out.push(h('p', { class: 'acct-note', text: 'Larger packs are offered after your first purchase.' }));
  out.push(h('p', { class: 'acct-note', text: `You pay on Stripe's page; this site never sees your card. New credits can be spent at once${state.features && state.features.gifts ? ` and can be sent to a friend after ${p.clearingDays} days` : ''}. ${TERMS}` }));
  return out;
}

// "Spread the knowledge": send credits you bought to a friend, or share a free trial.
function viewSpread() {
  const f = state.features || {};
  const out = [];
  if (f.gifts) out.push(spreadGift());
  if (f.invites) out.push(spreadTrial());
  out.push(h('p', { class: 'acct-note', text: TERMS }));
  return out;
}

function noteSelect(id) {
  const sel = h('select', { id });
  sel.append(h('option', { value: '', text: 'No note' }));
  for (const n of (state.limits.gift.notes || [])) if (NOTE_LABEL[n]) sel.append(h('option', { value: n, text: NOTE_LABEL[n] }));
  return sel;
}

function spreadGift() {
  const b = state.balances; const G = state.limits.gift;
  const to = h('input', { type: 'text', id: 'acct-gift-to', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '16', placeholder: 'Their account code' });
  const amount = h('input', { type: 'number', id: 'acct-gift-n', inputmode: 'decimal', min: String(G.min / MICRO), max: String(G.max / MICRO), step: '1', placeholder: String(G.min / MICRO) });
  const note = noteSelect('acct-gift-note');
  let key = requestKey();
  const box = turnstileBox(() => {});
  const form = h('form', { class: 'acct-form', onsubmit: async (e) => {
    e.preventDefault();
    const n = Number(amount.value);
    if (!to.value.trim() || !(n > 0)) { say('Enter their account code and how many credits to send.', 'bad'); return; }
    const r = await api('/api/gift', { method: 'POST', body: { to: to.value.trim(), credits: n, key, note: note.value || undefined, turnstile: turnstileToken || undefined } });
    if (!r.ok) { say(r.error.message, 'bad'); return; }
    key = requestKey();
    flash = { text: `Sent ${credits(r.sent)} credits.`, kind: 'ok' };
    await refresh();
  } },
  h('label', { for: 'acct-gift-to', text: 'Send to (their account code)' }), to,
  h('label', { for: 'acct-gift-n', text: `Credits (${credits(G.min)} to ${credits(G.max)})` }), amount,
  h('label', { for: 'acct-gift-note', text: 'Note' }), note,
  box,
  h('button', { type: 'submit', class: 'btn', text: 'Send credits' }));
  const kids = [
    h('p', { class: 'acct-lead', text: b.giftable ? `You can send ${credits(b.giftable)} credits right now.` : `Nothing to send yet. Credits you buy can be sent ${G.clearingDays} days after the purchase.` }),
    form,
    h('p', { class: 'acct-note', text: `The rules, plainly: only credits you bought yourself can be sent${G.clearingDays ? `, ${G.clearingDays} days after you bought them,` : ''} to someone who already has an account here. Free, trial and reward credits cannot be sent. Limits: ${credits(G.max)} credits at a time, ${credits(G.day)} a day, ${credits(G.month)} a month; nobody can receive more than ${credits(G.inMonth)} a month. There is no fee. Sent credits cannot be undone or passed on by the person who gets them. If the purchase behind them is refunded or disputed, they are taken back.` }),
  ];
  if (G.links) kids.push(spreadLinks());
  return section('Send credits to a friend', ...kids);
}

// Claim links (off unless the site switches them on): a single-use link instead of an account code.
function spreadLinks() {
  const G = state.limits.gift;
  const wrap = h('div', { class: 'acct-links-box' });
  const amount = h('input', { type: 'number', id: 'acct-link-n', inputmode: 'decimal', min: String(G.min / MICRO), max: String(G.max / MICRO), step: '1', placeholder: String(G.min / MICRO) });
  const made = h('div', {});
  let key = requestKey();
  const list = h('ul', { class: 'acct-ids' });
  const load = () => api('/api/gift').then((r) => {
    list.replaceChildren();
    if (!r.ok) return;
    for (const l of r.links) {
      list.append(h('li', {}, h('span', { text: `${credits(l.amount)} credits, unclaimed until ${new Date(l.expiresAt * 1000).toLocaleDateString()}` }),
        busyButton('Take back', async () => { const c = await api('/api/gift/cancel', { method: 'POST', body: { id: l.id } }); if (!c.ok) say(c.error.message, 'bad'); else { flash = { text: 'Taken back.', kind: 'ok' }; await refresh(); } }, 'btn acct-small')));
    }
  });
  wrap.append(h('form', { class: 'acct-form', onsubmit: async (e) => {
    e.preventDefault();
    const n = Number(amount.value);
    if (!(n > 0)) { say('Enter how many credits the link should carry.', 'bad'); return; }
    const r = await api('/api/gift/link', { method: 'POST', body: { credits: n, key, turnstile: turnstileToken || undefined } });
    if (!r.ok) { say(r.error.message, 'bad'); return; }
    key = requestKey();
    if (r.link) made.replaceChildren(shownOnce(r.link, `This link carries ${credits(r.sent)} credits. Whoever opens it first, signed in, receives them. Unclaimed, it comes back to you after ${G.linkDays} days.`));
    load();
  } }, h('label', { for: 'acct-link-n', text: 'Or make a link (credits)' }), h('div', { class: 'acct-row' }, amount, h('button', { type: 'submit', class: 'btn', text: 'Make link' }))), made, list);
  load();
  return wrap;
}

// A link that is shown exactly once (the site keeps only a fingerprint of it).
function shownOnce(link, words) {
  const field = h('input', { type: 'text', readonly: true, value: link, 'aria-label': 'Link to share', onfocus: (e) => e.target.select() });
  const copied = h('span', { class: 'acct-note', role: 'status' });
  return h('div', { class: 'acct-once' },
    h('div', { class: 'acct-row' }, field, busyButton('Copy', async () => { try { await navigator.clipboard.writeText(link); copied.textContent = 'Copied.'; } catch { field.select(); copied.textContent = 'Press copy on your keyboard.'; } })),
    copied,
    h('p', { class: 'acct-note', text: `${words} Copy it now: it is shown only this once.` }));
}

const INVITE_WHY = {
  off: 'Free trials are switched off.',
  frozen: 'This account cannot share trials right now.',
  trial: 'A trial account cannot share trials. Buy credits once and you can.',
  no_purchase: 'Sharing a trial is for people who have bought credits at least once.',
  too_new: 'This account is a little too new. Try tomorrow.',
  none_left: 'You have shared all your trials.',
  daily_limit: 'That is all for today. You can share another tomorrow.',
};

function spreadTrial() {
  const wrap = h('div', {});
  wrap.append(h('p', { class: 'acct-note', text: 'Loading…' }));
  const made = h('div', {});
  const load = () => api('/api/invite').then((r) => {
    if (!r.ok) { wrap.replaceChildren(h('p', { class: 'acct-note', text: r.error.message })); return; }
    const R = r.rules;
    const box = r.canMint ? turnstileBox(() => {}) : null;
    wrap.replaceChildren(...[
      h('p', { class: 'acct-lead', text: `Give a friend ${credits(R.trialCredits * MICRO)} free credits to try the tools. It costs you nothing: the site pays for the trial.` }),
      r.canMint
        ? h('div', { class: 'acct-row' }, busyButton('Make a trial link', async () => {
          const m = await api('/api/invite', { method: 'POST', body: { turnstile: turnstileToken || undefined } });
          if (!m.ok) { say(m.error.message, 'bad'); return; }
          made.replaceChildren(shownOnce(m.link, `A new account that opens this link within ${R.inviteDays} days gets the trial.`));
          load();
        }))
        : h('p', { class: 'acct-note', text: INVITE_WHY[r.why] || 'Not available right now.' }),
      box, made,
      h('p', { class: 'acct-note', text: `Left to share: ${r.left}. Waiting to be opened: ${r.open}. Used: ${r.redeemed}.` }),
      h('p', { class: 'acct-note', text: `The rules, plainly: you can share ${R.perUser} trials in all, ${R.perDay} a day. A trial is for a brand-new account, once. Trial credits last ${R.trialDays} days, cannot be sent to anyone, and a trial account cannot share trials or earn invite rewards. You earn nothing from sharing one.` }),
    ].filter(Boolean));
  });
  load();
  return section('Share a free trial', wrap);
}

function viewInvite() {
  const wrap = h('div', {});
  wrap.append(h('p', { class: 'acct-note', text: 'Loading…' }));
  api('/api/referral').then((r) => {
    if (!r.ok) { wrap.replaceChildren(h('p', { class: 'acct-note', text: r.error.message })); return; }
    const field = h('input', { type: 'text', readonly: true, id: 'acct-ref', value: r.link, onfocus: (e) => e.target.select() });
    const copied = h('span', { class: 'acct-note', role: 'status' });
    wrap.replaceChildren(
      h('p', { class: 'acct-lead', text: `When someone signs up with your link and goes on to buy ${money(r.rules.thresholdCents)} of credits in all, you get ${credits(r.rules.rewardCredits * MICRO)} reward credits. Once per friend.` }),
      h('label', { for: 'acct-ref', text: 'Your link' }),
      h('div', { class: 'acct-row' }, field, busyButton('Copy', async () => { try { await navigator.clipboard.writeText(r.link); copied.textContent = 'Copied.'; } catch { field.select(); copied.textContent = 'Press copy on your keyboard.'; } })),
      copied,
      h('p', { class: 'acct-note', text: `Waiting: ${r.counts.pending + r.counts.qualified}. Rewarded: ${r.counts.paid}.` }),
      h('p', { class: 'acct-note', text: `The rules, plainly: purchases count ${r.rules.clearingDays} days after they are made, and only if they were not refunded or disputed. Credits a friend receives from someone else do not count. Reward credits are for use here, cannot be sent to anyone, and expire if unused. Only people you invite yourself count: nobody earns anything from their friends' invitations. Inviting yourself with a second account does not count. ${TERMS}` }));
  });
  return [wrap];
}

const KIND_LABEL = { purchase: 'Bought credits', capture: 'Used', gift: 'Credits from a friend', gift_link: 'Link made for a friend', gift_claim: 'Credits from a friend', gift_return: 'Unclaimed link returned', refund: 'Refund', dispute: 'Payment dispute', restore: 'Dispute resolved', bounty: 'Invite reward', bounty_void: 'Invite reward withdrawn', trial: 'Free trial', promo_expire: 'Trial or reward credits expired', adjust: 'Adjustment', settle: 'Debt paid', forfeit: 'Account closed', release: 'Released' };

function viewHistory() {
  const wrap = h('div', {});
  wrap.append(h('p', { class: 'acct-note', text: 'Loading…' }));
  api('/api/history').then((r) => {
    if (!r.ok) { wrap.replaceChildren(h('p', { class: 'acct-note', text: r.error.message })); return; }
    if (!r.history.length) { wrap.replaceChildren(h('p', { class: 'acct-note', text: 'Nothing yet.' })); return; }
    const list = h('ul', { class: 'acct-hist' });
    for (const row of r.history) {
      const when = new Date(row.at * 1000).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      const label = row.kind === 'gift' ? (row.delta < 0 ? 'Sent to a friend' : 'Credits from a friend') : (KIND_LABEL[row.kind] || row.kind);
      list.append(h('li', {}, h('span', { class: 'acct-hist-what' }, h('span', { text: label }), h('small', { text: row.memo ? `${when} · ${row.memo}` : when })),
        h('span', { class: `acct-hist-n ${row.delta < 0 ? 'neg' : 'pos'}`, text: `${row.delta < 0 ? '−' : '+'}${credits(Math.abs(row.delta))}` })));
    }
    const receipts = r.purchases.filter((p) => typeof p.receipt_url === 'string' && p.receipt_url.startsWith('https://'));
    wrap.replaceChildren(list, receipts.length ? section('Receipts', h('ul', { class: 'acct-links' }, receipts.map((p) => h('li', {}, h('a', { href: p.receipt_url, target: '_blank', rel: 'noopener noreferrer', text: `${money(p.amount_cents, p.currency)} on ${new Date(p.created_at * 1000).toLocaleDateString()}` }))))) : '');
  });
  return [wrap];
}

const PROVIDER_NAME = { google: 'Google', github: 'GitHub', x: 'X', facebook: 'Facebook', instagram: 'Instagram', ethereum: WALLET_TEXT.providerName };

function viewManage() {
  const out = [];
  const list = h('ul', { class: 'acct-ids' });
  for (const id of state.identities) {
    const li = h('li', {}, h('span', {}, h('strong', { text: PROVIDER_NAME[id.provider] || id.provider }), ' ', h('span', { text: id.display })));
    if (state.identities.length > 1 && state.confirmedRecently) {
      li.append(busyButton('Remove', async () => {
        const r = await api('/api/account/unlink', { method: 'POST', body: { provider: id.provider } });
        if (!r.ok) say(r.error.message, 'bad'); else { flash = { text: 'Removed.', kind: 'ok' }; await refresh(); }
      }, 'btn acct-small'));
    }
    list.append(li);
  }
  out.push(section('Ways you sign in', list));
  const linked = state.identities.map((i) => i.provider);
  if (!state.confirmedRecently) {
    out.push(section('Confirm it is you',
      h('p', { class: 'acct-note', text: 'Before linking another sign-in, removing one, or deleting the account, sign in once more with a method already on this account.' }),
      providerLinks('reauth', linked),
      linked.includes('ethereum') ? walletBlock('reauth') : null));
  } else {
    const others = state.providers.filter((p) => !linked.includes(p.id)).map((p) => p.id);
    out.push(section('Link another sign-in',
      h('p', { class: 'acct-note', text: 'Linking lets you reach this same account another way. Two existing accounts are never merged.' }),
      others.length ? providerLinks('link', others) : null,
      walletBlock('link')));
  }
  out.push(section('Your data',
    h('div', { class: 'acct-row' },
      h('a', { class: 'btn', href: '/api/account/export', download: 'my-account.json', text: 'Download my data' }),
      busyButton('Sign out everywhere', async () => { await api('/auth/logout', { method: 'POST', body: { everywhere: true } }); flash = null; await refresh(); }))));
  const confirm = h('input', { type: 'text', id: 'acct-del', autocomplete: 'off', spellcheck: 'false', placeholder: 'DELETE' });
  out.push(h('details', { class: 'acct-danger' },
    h('summary', { text: 'Delete my account' }),
    h('p', { class: 'acct-note', text: `This removes your sign-ins and profile for good. Any credits left (${credits(state.balances.available)}) are given up and cannot be restored from here. Records of past payments are kept as accounting records, with nothing that names you.` }),
    h('form', { class: 'acct-form', onsubmit: async (e) => {
      e.preventDefault();
      if (confirm.value !== 'DELETE') { say('Type DELETE in capital letters to confirm.', 'bad'); return; }
      const r = await api('/api/account/delete', { method: 'POST', body: { confirm: 'DELETE' } });
      if (!r.ok) { say(r.error.message, 'bad'); return; }
      flash = { text: 'Your account is deleted.', kind: 'ok' };
      view = 'home';
      await refresh();
    } }, h('label', { for: 'acct-del', text: 'Type DELETE to confirm' }), confirm, h('button', { type: 'submit', class: 'btn acct-danger-btn', text: 'Delete account' }))));
  return out;
}

// ---- start --------------------------------------------------------------------------------------
function readLanding() {
  const url = new URL(location.href);
  const ref = url.searchParams.get('ref');
  const note = url.searchParams.get('account');
  if (ref && /^[A-Za-z0-9]{6,16}$/.test(ref)) { try { localStorage.setItem('mv:ref', ref.toUpperCase()); } catch { /* private mode */ } }
  const gift = url.searchParams.get('gift'); const invite = url.searchParams.get('invite');
  if (gift && /^[A-Za-z2-9]{20}$/.test(gift)) setPending('gift', gift.toUpperCase());
  if (invite && /^[A-Za-z2-9]{16}$/.test(invite)) setPending('invite', invite.toUpperCase());
  if (ref || note || gift || invite) {
    url.searchParams.delete('ref'); url.searchParams.delete('account'); url.searchParams.delete('gift'); url.searchParams.delete('invite');
    history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }
  return note && Object.prototype.hasOwnProperty.call(NOTICES, note) ? note : null;
}

// A trial or credits link that was opened before signing in is used as soon as the account can.
async function claimPending() {
  if (!state || !state.signedIn || needsAge()) return;
  const invite = pending('invite'); const gift = pending('gift');
  if (invite) {
    setPending('invite', '');
    const r = await api('/api/invite/redeem', { method: 'POST', body: { code: invite } });
    flash = r.ok ? { text: `Your free trial is here: ${credits(r.granted)} credits, good until ${new Date(r.expiresAt * 1000).toLocaleDateString()}.`, kind: 'ok' } : { text: r.error.message, kind: 'bad' };
  }
  if (gift) {
    setPending('gift', '');
    const r = await api('/api/gift/claim', { method: 'POST', body: { code: gift } });
    flash = r.ok ? { text: `You received ${credits(r.received)} credits${r.note && NOTE_LABEL[r.note] ? `. Note: ${NOTE_LABEL[r.note]}` : ''}.`, kind: 'ok' } : { text: r.error.message, kind: 'bad' };
  }
  if (invite || gift) { view = 'home'; await refresh(); open('home'); }
}

export async function start(mount) {
  mountEl = mount;
  const me = await api('/api/me');
  if (!me.ok || me.platform !== 1) return;                 // no service after all: stay hidden
  state = me;
  if (!document.querySelector('link[data-account-css]')) {
    document.head.append(h('link', { rel: 'stylesheet', href: new URL('../../css/account.css', import.meta.url).href, 'data-account-css': true }));
  }
  const note = readLanding();
  paintButton();
  window.mvAccount = {
    state: () => state,
    open,
    refresh,
    llm: (body, opts = {}) => fetch('/api/llm', { method: 'POST', credentials: 'same-origin', signal: opts.signal, headers: { 'content-type': 'application/json', 'x-csrf-token': (state && state.csrf) || '' }, body: JSON.stringify(body) }),
  };
  document.dispatchEvent(new CustomEvent('mv:account', { detail: state }));
  if (state.signedIn && needsAge()) open('home');
  else if (!note && (pending('gift') || pending('invite'))) { if (state.signedIn) await claimPending(); else open('home'); }
  if (note) {
    const bad = !['welcome', 'signed_in', 'linked', 'confirmed', 'paid', 'age_blocked'].includes(note);
    flash = { text: NOTICES[note], kind: bad ? 'bad' : 'ok' };
    open(['linked', 'confirmed', 'identity_in_use', 'wrong_identity', 'reauth_required', 'link_session'].includes(note) && state.signedIn ? 'manage' : 'home');
    if (note === 'paid') setTimeout(refresh, 4000);         // the webhook usually lands within seconds
    if (state.signedIn && !needsAge() && (pending('gift') || pending('invite'))) await claimPending();
  }
}
