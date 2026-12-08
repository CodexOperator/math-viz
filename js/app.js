// js/app.js
// The router and the shell behaviour. index.html calls start() once.
// No top-level DOM access: parseRoute, groupStations and documentTitle are pure and are
// imported by the unit tests in Node.
//
// Imports are limited to the registry and the three shell helpers (theme, store, ids) on purpose.
// The content tables (js/data/index.js) are never a static import here: the menu must not wait for them. The router
// loads them, and only the groups a page needs (js/data/plan.js), while it loads the station's own module.

import { STATIONS, THREADS, ALL_STATIONS, ALL_THREADS, stationById, stationForProblem, stationForTopic } from './registry.js';
import { focusById, enabledFoci, focusStations, TABS, LANDING, EXPERIMENTAL_EVENT, tabFor } from './data/focus.js';
import { planFor, HOMEWORK, FILES as DATA_FILES } from './data/plan.js';
import { splitHash, joinHash, resolveFocus, getFocus, setCurrentFocus, storedFocus, mountFocusSwitch } from './core/focus.js';
import { cssVar, getTheme, setTheme, onThemeChange, prefersReducedMotion, initTheme } from './core/theme.js';
import { mountSettingsMenu, experimentalOn } from './core/settings-menu.js';
import { createStore } from './core/store.js';
import { watchIds } from './core/ids.js';
import { watchWideMath } from './core/fitmath.js';
import { watchRangeFill } from './core/rangefill.js';
import { captureAnchor, restoreAnchor, restoreScrollY } from './core/anchor.js';
import { scrollMemory } from './core/scroll-memory.js';

export const SITE_TITLE = 'One Point, Two Addresses';

// The registry only carries the part letters; the names live here.
export const PART_TITLES = {
  I: { title: 'The point', note: 'Chapter 1' },
  II: { title: 'Curves and sets', note: 'Chapter 1' },
  III: { title: 'Motions', note: 'Chapter 2' },
  IV: { title: 'Zoom', note: 'Chapter 3' },
  V: { title: 'The diary and the index', note: 'Lab, 4D, problems' },
};

const TOKEN_RE = /^[A-Za-z0-9._~-]+$/;
const MAX_TOKEN = 120;
const LOADING_DELAY_MS = 150;

// The content tables a page needs, fetched on demand. groups: null (none: the data module is not even loaded), or a list
// of group names (js/data/plan.js). Resolves when they are in the tables; rejects when a file did not arrive.
// The files are asked for all at once first (modulepreload), so the browser does not discover them level by level.
// A hint only: a wrong or missing one changes nothing but the timing.
const hinted = new Set();
function hint(rel) {
  if (typeof document === 'undefined' || hinted.has(rel)) return;
  hinted.add(rel);
  try {
    const link = document.createElement('link');
    link.rel = 'modulepreload';
    link.href = new URL(rel, import.meta.url).href;
    document.head.append(link);
  } catch { /* a hint only */ }
}
function hintData(groups) {
  for (const g of ['core', ...groups]) for (const f of DATA_FILES[g] || []) hint(`./data/${f}`);
}
// A deployed page carries the import closure of every station module (index.html #mv-preload, written by
// tools/stamp-build.mjs). In the repo and on a plain static server there is none, and nothing is hinted.
let preloadList;
function hintStation(spec) {
  if (preloadList === undefined) {
    preloadList = null;
    try {
      const node = typeof document === 'undefined' ? null : document.getElementById('mv-preload');
      const list = node ? JSON.parse(node.textContent) : null;
      if (list && Array.isArray(list.files) && list.stations && typeof list.stations === 'object') preloadList = list;
    } catch { /* no list */ }
  }
  const at = preloadList && preloadList.stations[spec];
  if (!Array.isArray(at)) return;
  for (const i of at) if (typeof preloadList.files[i] === 'string') hint(`./${preloadList.files[i]}`);
}
function loadData(groups) {
  if (!groups) return Promise.resolve();
  hintData(groups);
  return import('./data/index.js').then((m) => m.ensureData(groups));
}

// ---------------------------------------------------------------- pure helpers

export function documentTitle(label, siteTitle = SITE_TITLE) {
  return label ? `${label} · ${siteTitle}` : siteTitle;
}

// Stations grouped by registry part, in Story Map order.
export function groupStations(stations = STATIONS) {
  const sorted = [...stations].sort((a, b) => a.order - b.order);
  const groups = [];
  for (const st of sorted) {
    let g = groups.find((x) => x.part === st.part);
    if (!g) {
      const meta = PART_TITLES[st.part] || { title: `Part ${st.part}`, note: '' };
      g = { part: st.part, title: meta.title, note: meta.note, stations: [] };
      groups.push(g);
    }
    g.stations.push(st);
  }
  return groups;
}

// hash is location.hash ('#roots'), or any string with or without the leading '#'.
// An empty address is the landing page: the Map tab (LANDING, js/data/focus.js). The old home pages stay at 'home'.
export function parseRoute(hash) {
  let raw = typeof hash === 'string' ? hash : '';
  if (raw.charAt(0) === '#') raw = raw.slice(1);
  if (raw === '') return { station: LANDING, preset: null, raw: '' };
  const miss = { station: null, preset: null, raw };
  if (raw.length > MAX_TOKEN || !TOKEN_RE.test(raw)) return miss;

  const lower = raw.toLowerCase();

  // problem-1-4-2 -> 1.4.2 ; problem-P3 -> P3
  if (lower.startsWith('problem-')) {
    const dotted = raw.slice('problem-'.length).replace(/-/g, '.');
    for (const id of [dotted, dotted.toUpperCase()]) {
      const st = stationForProblem(id);
      if (st) return { station: st.id, preset: { kind: 'problem', id }, raw };
    }
    return miss;
  }

  // topic-T2-4 -> T2.4
  if (lower.startsWith('topic-')) {
    const dotted = raw.slice('topic-'.length).replace(/-/g, '.');
    for (const id of [dotted, dotted.toUpperCase()]) {
      const st = stationForTopic(id);
      if (st) return { station: st.id, preset: { kind: 'topic', id }, raw };
    }
    return miss;
  }

  const exact = stationById(lower);
  if (exact) return { station: exact.id, preset: null, raw };

  // <station-id>-<rest>: the longest station id that is a prefix followed by '-'
  let best = null;
  for (const st of ALL_STATIONS) {
    if (lower.length > st.id.length + 1 && lower.startsWith(st.id + '-') && (!best || st.id.length > best.id.length)) best = st;
  }
  if (best) return { station: best.id, preset: { kind: 'token', token: raw.slice(best.id.length + 1) }, raw };

  return miss;
}

// ---------------------------------------------------------------- DOM helpers (browser only)

function el(tag, attrs, children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined && v !== false) node.setAttribute(k, v === true ? '' : String(v));
  for (const c of [].concat(children === undefined ? [] : children)) node.append(c);
  return node;
}

function shorten(text, max) {
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}

// A station title may write an exponent the handout way, z^n. The menu sets it as a superscript, the way the station's
// own page does with prose() from katex.js. app.js imports no other core module (ARCHITECTURE section 1), so this is
// the same rule in miniature: a '^' after a non-space character takes {...}, (...) or one signed number or letter.
// (No lookbehind for the non-space: Safari before 16.4 cannot parse one, and a parse error would blank the whole site.)
const EXPONENT = /\^(?:\{([^{}]*)\}|\(([^()]*)\)|([+\-\u2212]?(?:\d+(?:\.\d+)?|[A-Za-z\u0370-\u03ff])))/g;

function titleNodes(title) {
  const text = String(title);
  const out = [];
  let at = 0;
  for (const m of text.matchAll(EXPONENT)) {
    const inner = m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3];
    if (inner === '' || m.index === 0 || /\s/.test(text[m.index - 1])) continue;
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push(el('sup', { class: 'prose-sup' }, inner));
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

// ---------------------------------------------------------------- the colour key (rebuilt per focus)

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
  return n;
}
function keyLine(children) {
  const svg = svgEl('svg', { class: 'key-line', viewBox: '0 0 52 18', 'aria-hidden': 'true', focusable: 'false' });
  for (const c of children) svg.append(svgEl(c[0], c[1]));
  return svg;
}
const THREAD_WORDS = {
  T1: 'T1 a blue disc', T2: 'T2 an orange dashed ring', T3: 'T3 a purple diamond',
  T4: 'T4 a green square', T5: 'T5 a disc that is half blue, half orange', T6: 'T6 a red ring with a cross',
};
function keySwatch(key, focus) {
  switch (key) {
    case 'arg-home':
      return keyLine([['path', { class: 'key-axis', d: 'M4 16H50M12 16L24.86 0.68' }], ['path', { class: 'arg-home', d: 'M24 16A12 12 0 0 0 19.71 6.81' }]]);
    case 'arg-ghost':
      if (focus.id !== 't1') {
        return keyLine([['circle', { class: 'ghost-dot', cx: 26, cy: 2.5, r: 2.5 }], ['circle', { class: 'solid-dot', cx: 26, cy: 9, r: 3 }], ['circle', { class: 'ghost-dot', cx: 26, cy: 15.5, r: 2.5 }]]);
      }
      return keyLine([['path', { class: 'key-axis', d: 'M4 16H50M12 16L24.86 0.68' }],
        ['path', { class: 'arg-ghost', d: 'M18 16A6 6 0 0 0 15.86 11.4M26 16A14 14 0 0 0 21.0 5.28M30 16A18 18 0 0 0 23.57 2.21' }],
        ['path', { class: 'arg-home', d: 'M22 16A10 10 0 0 0 18.43 8.34' }]]);
    case 'seam':
      return keyLine([['line', { class: 'seam-line', x1: 2, y1: 9, x2: 50, y2: 9 }]]);
    case 'threads': {
      const box = el('span', { class: 'nav-threads key-threads', 'aria-hidden': 'true' });
      for (const t of focus.threads || []) box.append(el('i', { class: 'thread-dot', 'data-thread': t }));
      return box;
    }
    default:
      return el('span', { class: 'key-swatch', 'data-key': key });
  }
}
function keyText(item, focus) {
  if (item.key !== 'threads') return item.text;
  const words = (focus.threads || []).map((t) => THREAD_WORDS[t]).filter(Boolean);
  return words.length ? `${item.text} ${words.join(', ')}.` : item.text;
}

const THEME_API = Object.freeze({ cssVar, getTheme, setTheme, onThemeChange, prefersReducedMotion });

let running = null;

export function start() {
  if (running) return running.stop;

  const view = document.getElementById('view');
  const nav = document.getElementById('site-nav');
  const navToggle = document.getElementById('nav-toggle');
  const themeToggle = document.getElementById('theme-toggle');
  const skipLink = document.getElementById('skip-link');
  const footer = document.getElementById('site-footer');
  const routeStatus = document.getElementById('route-status');
  const brandLink = document.getElementById('site-title');
  const tabsHost = document.getElementById('tabs');
  const focusPick = document.getElementById('focus-pick');
  const rootEl = document.documentElement;
  const footerLine = footer ? footer.querySelector('p') : null;
  const keyList = footer ? footer.querySelector('.colour-key-list') : null;
  const switchHost = document.getElementById('focus-switch');
  if (!view || !nav) throw new Error('index.html must contain #view and #site-nav');

  const store = createStore('mv:');
  const state = { seq: 0, current: null, first: true, loadingTimer: 0, stopIds: null, shellFocus: null, route: LANDING, announceFocus: false, anchor: null, anchorHook: null, stopAnchor: null, entry: null };
  const cleanups = [];
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    cleanups.push(() => target.removeEventListener(type, fn, opts));
  };

  try {
    history.scrollRestoration = 'manual';
  } catch {
    /* not available */
  }

  // Back and Forward return to where the reader was. Every history entry gets a key in history.state; the scroll offset
  // of the entry on screen is kept under that key (js/core/scroll-memory.js: in memory, and in sessionStorage so that a
  // reload finds it too) and put back when the browser returns to it.
  const scrollMemo = scrollMemory();
  cleanups.push(scrollMemo.dispose);
  let entrySeq = 0;
  function entryKey() {
    try {
      const s = history.state;
      if (s && typeof s === 'object' && typeof s.mvEntry === 'string') return s.mvEntry;
      const key = `${Date.now().toString(36)}-${++entrySeq}`;
      history.replaceState({ ...(s && typeof s === 'object' ? s : {}), mvEntry: key }, '');
      return key;
    } catch {
      return null;
    }
  }
  // A scroll that arrives after the address changed but before the new page is drawn belongs to no entry: skip it.
  listen(window, 'scroll', () => {
    let s = null;
    try { s = history.state; } catch { /* sandboxed history */ }
    if (state.entry && s && s.mvEntry === state.entry) scrollMemo.set(state.entry, window.scrollY || 0);
  }, { passive: true });

  // ------------------------------------------------------------ navigation list

  // The menu of the current focus: its parts, its stations in order, numbered by position (home is the dot).
  function focusGroups(focus) {
    let n = 0;
    return (focus.parts || []).map((p) => ({
      part: p.part, title: p.title, note: p.note,
      // The tab stations are in the top bar, not in the list of places.
      stations: (p.stations || []).map((id) => stationById(id)).filter((st) => st && !st.bare).map((st) => ({ st, num: st.id === 'home' ? '·' : String(++n) })),
    })).filter((g) => g.stations.length);
  }

  function buildNav(focus) {
    nav.replaceChildren();
    const groups = focusGroups(focus);
    if (groups.length === 0) {
      nav.append(el('p', { class: 'muted' }, 'No places are registered.'));
      return;
    }
    const lit = new Set(focus.threads || []);
    for (const g of groups) {
      const titleId = `nav-part-${g.part}`;
      const list = el('ul', { class: 'nav-list', 'aria-labelledby': titleId });
      for (const { st, num } of g.stations) {
        const dots = el('span', { class: 'nav-threads', 'aria-hidden': 'true' });
        for (const t of st.threads || []) if (lit.has(t)) dots.append(el('i', { class: 'thread-dot', 'data-thread': t }));
        const link = el('a', { class: 'nav-link', id: `nav-${st.id}`, href: joinHash(focus.id, st.id), 'data-station': st.id }, [
          el('span', { class: 'nav-num', 'aria-hidden': 'true' }, num),
          el('span', { class: 'nav-title' }, titleNodes(st.title)),
          dots,
        ]);
        list.append(el('li', {}, link));
      }
      nav.append(
        el('section', { class: 'nav-part', 'data-part': g.part }, [
          el('p', { class: 'nav-part-title', id: titleId }, [
            el('span', { class: 'nav-part-roman' }, g.part),
            el('span', { class: 'nav-part-name' }, g.title),
            el('span', { class: 'nav-part-note' }, titleNodes(g.note || '')),
          ]),
          list,
        ]),
      );
    }
  }

  // ------------------------------------------------------------ the tabs of the thin top bar (TABS, js/data/focus.js)

  // One link for each tab. The experimental tab is there only while "Experimental views" is on.
  function buildTabs(focus) {
    if (!tabsHost) return;
    const showAll = experimentalOn();
    tabsHost.replaceChildren(...TABS.filter((t) => showAll || !t.experimental).map((t) => el('a', {
      class: 'tab', id: `tab-${t.id}`, href: joinHash(focus.id, t.route), title: t.hint, 'data-tab': t.id, 'data-experimental': t.experimental ? 'true' : null,
    }, t.label)));
    tabsHost.dataset.count = String(tabsHost.children.length);      // css/shell.css packs four tabs tighter on a phone
    markTab(view.dataset.station || '');
  }
  // A tab is lit when the station on screen is in its `match`. On any other page none is lit.
  function markTab(stationId) {
    if (!tabsHost) return;
    const lit = tabFor(stationId);
    for (const a of tabsHost.querySelectorAll('a.tab')) {
      if (lit && a.dataset.tab === lit.id) {
        a.setAttribute('aria-current', 'page');
        // On a narrow phone the row of tabs may scroll sideways: keep the lit one in sight.
        try { const r = a.getBoundingClientRect(); const hr = tabsHost.getBoundingClientRect(); if (r.left < hr.left || r.right > hr.right) tabsHost.scrollLeft += r.left - hr.left; } catch { /* no layout */ }
      } else a.removeAttribute('aria-current');
    }
  }

  // A bare station (registry: bare) is the bar and a map: no places menu, no footer, no padding (css/shell.css).
  function setBare(on) {
    if (on) rootEl.setAttribute('data-bare', 'true'); else rootEl.removeAttribute('data-bare');
  }
  // --bare-h, the height of the window below the bar, is plain CSS where the browser has dvh (css/theme.css). Where
  // it has not, 100vh on a phone includes the part under the address bar, so measure the window instead.
  let noDvh = false;
  try { noDvh = !(window.CSS && CSS.supports && CSS.supports('height', '100dvh')); } catch { noDvh = true; }
  function measureBare() {
    if (!noDvh) return;
    const header = document.getElementById('site-header');
    const bar = header ? header.getBoundingClientRect().height : 0;
    rootEl.style.setProperty('--bare-h', `${Math.max(0, Math.round(window.innerHeight - bar))}px`);
  }

  // Everything in the shell that depends on the focus: menu, tabs, brand link, footer line, colour key, the switch.
  function applyShell(focus) {
    if (state.shellFocus === focus.id) return;
    state.shellFocus = focus.id;
    buildNav(focus);
    buildTabs(focus);
    if (brandLink) {
      brandLink.setAttribute('href', joinHash(focus.id, LANDING));
      brandLink.setAttribute('aria-label', `The map: ${focus.title}`);
      brandLink.setAttribute('title', `The map: ${focus.title}`);
    }
    if (focusPick) focusPick.value = focus.id;
    if (footerLine) footerLine.textContent = focus.footer;
    if (keyList) {
      keyList.replaceChildren();
      for (const item of focus.colourKey || []) keyList.append(el('li', {}, [keySwatch(item.key, focus), el('span', {}, keyText(item, focus))]));
    }
    if (focusSwitch) focusSwitch.sync(focus.id);
  }

  // The places before and after this one in the current focus, in menu order.
  function neighbours(focus, id) {
    const ids = focusStations(focus.id).filter((x) => { const s = stationById(x); return s && !s.bare; });
    const i = ids.indexOf(id);
    return i < 0 ? { prev: null, next: null } : { prev: stationById(ids[i - 1]) || null, next: stationById(ids[i + 1]) || null };
  }
  function pagerLink(focus, st, dir, cls, id) {
    return el('a', { class: cls, id, href: joinHash(focus.id, st.id), 'data-dir': dir }, el('span', {}, titleNodes(st.title)));
  }
  // A station that ends without its own "where next" links (the toolkit pages) gets the previous and the next place.
  function addPager(section, st, focus) {
    if (st.id === 'home' || st.bare) return;
    const { prev, next } = neighbours(focus, st.id);
    if (!prev && !next) return;
    // The pages are long and the list of places is shut: the same two links also sit above the page.
    const top = el('nav', { class: 'stop-pager no-print', id: 'pager-top', 'aria-label': 'Previous and next place' });
    if (prev) top.append(pagerLink(focus, prev, 'prev', 'stop-pager-link', 'pager-top-prev'));
    if (next) top.append(pagerLink(focus, next, 'next', 'stop-pager-link', 'pager-top-next'));
    view.insertBefore(top, section);
    if (!section.querySelector('.station-links')) {
      const end = el('nav', { class: 'station-links', id: 'pager-end', 'aria-label': 'Neighbouring places' });
      if (prev) end.append(pagerLink(focus, prev, 'prev', 'station-link', 'pager-end-prev'));
      if (next) end.append(pagerLink(focus, next, 'next', 'station-link', 'pager-end-next'));
      section.append(end);
    }
  }

  function revealActive() {
    const a = nav.querySelector('a[aria-current="page"]');
    if (!a || nav.scrollHeight <= nav.clientHeight) return;
    const nr = nav.getBoundingClientRect();
    const ar = a.getBoundingClientRect();
    if (ar.top < nr.top || ar.bottom > nr.bottom) nav.scrollTop += ar.top - nr.top - (nr.height - ar.height) / 2;
  }

  function markCurrent(id) {
    for (const a of nav.querySelectorAll('a.nav-link')) {
      if (a.dataset.station === id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    revealActive();
  }

  function navIsOpen() {
    return document.body.dataset.navOpen === 'true';
  }

  function setNavOpen(open, { restoreFocus = false } = {}) {
    if (open === navIsOpen()) return;
    const hadFocus = nav.contains(document.activeElement);
    document.body.dataset.navOpen = String(open);
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('title', open ? 'Hide the places' : 'Show the places');
    }
    // While the drawer of places is open, the page behind it must not take Tab stops
    // (the CSS also stops it scrolling). The header and the drawer stay live.
    for (const node of [view, footer]) if (node) node.toggleAttribute('inert', open);
    if (open) revealActive();
    else if (restoreFocus && navToggle && hadFocus) navToggle.focus();
  }

  // ------------------------------------------------------------ router panels

  function buildNoSuchPlace(raw, focus) {
    const list = el('ol', { class: 'place-list', id: 'no-such-place-list' });
    for (const { st, num } of focusGroups(focus).flatMap((g) => g.stations)) {
      list.append(
        el('li', {}, [
          el('a', { class: 'place-link', href: joinHash(focus.id, st.id) }, [
            el('span', { class: 'place-num' }, num),
            el('span', { class: 'place-title' }, st.title),
          ]),
          el('span', { class: 'place-summary' }, st.summary || ''),
        ]),
      );
    }
    return el('div', { class: 'panel no-such-place', id: 'no-such-place' }, [
      el('h1', { class: 'panel-title' }, 'No such place'),
      el('p', { class: 'lede' }, ['Nothing lives at ', el('code', { class: 'route-token' }, `#${shorten(raw, 60)}`), '.']),
      el('p', {}, 'The link may be mistyped or from an older version. Pick a place below, or go back to the map.'),
      focus.id === 't1'
        ? el('p', { class: 'muted' }, ['Problem links look like ', el('code', {}, '#problem-1-4-2'), ' or ', el('code', {}, '#problem-P3'), '. Topic links look like ', el('code', {}, '#topic-T2-4'), '.'])
        : el('p', { class: 'muted' }, ['Links in this focus look like ', el('code', {}, `#${focus.id}/one`), ', ', el('code', {}, `#${focus.id}/tricks`), ' or ', el('code', {}, `#${focus.id}/bank`), '.']),
      el('div', { class: 'row' }, el('a', { class: 'btn btn-primary', id: 'no-such-place-home', href: joinHash(focus.id, LANDING) }, 'Back to the map')),
      el('h2', { class: 'panel-subtitle' }, 'All the places'),
      list,
    ]);
  }

  function buildUnderConstruction(st, err) {
    // A reload, not a second import(): Chromium keeps a failed module, and a failed module that
    // the station itself imports, in its module map for the life of the page, so only a fresh
    // page can recover from a dropped connection. The hash stays, so the same place comes back.
    // The reload first fetches the page and its modules again, past the browser cache (window.__mvRecover, index.html),
    // so a stale cached module cannot come back.
    const retry = el('button', { type: 'button', class: 'btn', id: 'under-construction-retry' }, 'Reload the page');
    retry.addEventListener('click', () => { if (typeof window.__mvRecover === 'function') window.__mvRecover('asked', true); else location.reload(); });
    // No role="status" here: the router already announces this state through #route-status.
    return el('div', { class: 'panel under-construction', 'data-station-error': st.id }, [
      el('h1', { class: 'panel-title' }, st.title),
      el('p', { class: 'lede' }, 'This station is under construction.'),
      el('p', {}, 'It did not load. If your connection dropped, reload the page. If not, there is nothing to draw here yet. The rest of the map still works.'),
      el('div', { class: 'row' }, [el('a', { class: 'btn btn-primary', id: 'under-construction-home', href: joinHash(getFocus(), LANDING) }, 'Back to the map'), retry]),
      el('details', { class: 'error-details' }, [
        el('summary', {}, 'What went wrong'),
        el('pre', { id: 'under-construction-detail' }, String(err && err.message ? err.message : err)),
      ]),
    ]);
  }

  // ------------------------------------------------------------ mounting

  // navigate('roots') keeps the current focus; navigate('t2/exp') names one.
  function navigate(token) {
    const sp = splitHash(String(token));
    const hash = joinHash(sp.focus || getFocus(), sp.route);
    if (location.hash === hash) renderSafe();
    else location.hash = hash;
  }

  // The switch: stay on the place when the new focus has it (a tab page always stays on its tab), otherwise go to
  // the Map tab of the new focus.
  function setFocus(id) {
    const focus = focusById(id);
    if (!focus || !focus.enabled) return;
    const here = view.dataset.station || '';
    const stays = here && focusStations(id).includes(here);
    state.announceFocus = true;
    // Same place in the new focus: keep the item in the address (the mind-map rewrites it without telling the router)
    // and keep the reader's scroll position (critic r1, P1-11).
    const liveRoute = splitHash(location.hash).route || state.route;
    // Critic r2, N4: a pixel offset means nothing on a page of another height. Same station: remember WHAT was at the
    // top of the window (the station's own answer through ctx.scrollAnchor, else the topmost element with an id) and
    // put that back under the header after the new focus has rendered. Another station (home to home): start at the top.
    state.anchor = null;
    // Every focus has its own page at 'home', so home to home counts as another station.
    if (stays && here !== 'home' && window.scrollY > 4) {
      let own = null;
      const hook = state.anchorHook;
      if (hook && typeof hook.capture === 'function') { try { own = hook.capture(); } catch (err) { console.warn('[mv] scrollAnchor.capture threw', err); } }
      state.anchor = { station: here, own: own == null ? null : own, dom: captureAnchor(view) };
    }
    const hash = joinHash(id, stays ? liveRoute : LANDING);
    if (location.hash === hash) renderSafe();
    else location.hash = hash;
  }

  const T1_IDS = new Set(STATIONS.map((x) => x.id));

  function makeCtx(route, st, focus, seq) {
    // Legacy contract: a Test 1 station sees exactly the Test 1 lists it was written against.
    const legacy = T1_IDS.has(st.id) && !(st.id === 'home' && focus.id !== 't1');
    const lit = new Set(focus.threads || []);
    return Object.freeze({
      navigate,
      route: route.raw || LANDING,
      station: st,
      stations: legacy ? STATIONS : focusStations(focus.id).map((id) => stationById(id)).filter(Boolean),
      threads: legacy ? THREADS : ALL_THREADS.filter((t) => lit.has(t.id)),
      preset: route.preset,
      store,
      theme: THEME_API,
      focus: focus.id,
      focusInfo: focus,
      setFocus,
      href: (r) => joinHash(focus.id, r),
      // Focus-switch scroll hook (optional). A station calls ctx.scrollAnchor({ capture, restore }) during mount.
      //   capture()    -> any small value naming what the reader is looking at (an item id, an open section), or null
      //   restore(key) -> put that item back under the header in THIS mount; return true when handled (may be async:
      //                   return a Promise of true). Anything else falls back to the router's own id-based re-anchor.
      // Only called when the focus switch keeps the same station.
      // A mount that was overtaken by a newer navigation while it was still loading must not install its hook.
      scrollAnchor: (hook) => { if (hook && typeof hook === 'object' && seq === state.seq) state.anchorHook = hook; },
    });
  }

  function runUnmount(id, fn) {
    if (typeof fn !== 'function') return;
    try {
      fn();
    } catch (err) {
      console.error(`[mv] unmount of station "${id}" threw`, err);
    }
  }

  function teardown() {
    const cur = state.current;
    state.current = null;
    state.anchorHook = null;
    if (state.stopAnchor) { state.stopAnchor(); state.stopAnchor = null; }
    if (state.stopIds) { state.stopIds(); state.stopIds = null; }
    if (cur) runUnmount(cur.id, cur.unmount);
  }

  function finish(first, label) {
    if (routeStatus) {
      const f = focusById(getFocus());
      routeStatus.textContent = state.announceFocus && f ? `${f.label} focus. ${label}` : label;
    }
    state.announceFocus = false;
    // Someone working the focus switch from the keyboard keeps their place in it (Left/Right again, Home, End).
    const inSwitch = !!((switchHost && switchHost.contains(document.activeElement)) || (focusPick && document.activeElement === focusPick));
    if (!first && !inSwitch) view.focus({ preventScroll: true });
  }

  async function render() {
    const seq = ++state.seq;
    clearTimeout(state.loadingTimer);
    teardown();
    const first = state.first;
    state.first = false;
    const anchor = state.anchor || null;
    state.anchor = null;

    const split = splitHash(location.hash);
    const route = parseRoute(split.route);
    // '#problem-hw-1-2-4a': a homework problem from the book. Its station is in the homework data, which this file
    // does not load, so look it up and go to '<station>-<id>' in the focus the reader is in.
    const hw = route.station ? null : /^problem-((?:hw|pr)-[a-z0-9-]+)$/i.exec(split.route);
    if (hw) {
      // The old station was unmounted above. Take its page off the screen while the homework data loads, so the
      // reader is not left looking at (and pressing) a page whose listeners are gone.
      view.replaceChildren();
      view.dataset.state = 'loading';
      // The homework module reads the Test 1 tables when it is first evaluated: they must be there before it.
      const to = await loadData(HOMEWORK).then(() => import('./core/homework.js')).then((m) => m.homeworkRouteById(hw[1].toLowerCase()), () => null);
      if (seq !== state.seq) return;
      if (to) {
        try { history.replaceState(history.state, '', joinHash(split.focus, to)); } catch { /* sandboxed history */ }
        if (splitHash(location.hash).route === to) { state.first = first; return render(); }
      }
    }
    const st = route.station ? stationById(route.station) : null;
    const before = getFocus();
    const focusId = setCurrentFocus(resolveFocus({ hashFocus: split.focus, stored: storedFocus(store), stationId: st ? st.id : null }), store);
    const focus = focusById(focusId) || enabledFoci()[0];
    if (state.shellFocus && before !== focusId) state.announceFocus = true;
    applyShell(focus);
    state.route = route.raw || LANDING;
    // Keep the address bar linkable: '#roots' becomes '#t1/roots'. replaceState fires no hashchange.
    if (st) {
      const canon = joinHash(focusId, state.route);
      if (location.hash !== canon) {
        try { history.replaceState(history.state, '', canon); } catch { /* sandboxed history */ }
      }
    }
    // A different history entry that was on screen before (Back, Forward): remember where it was scrolled to.
    const entry = entryKey();
    const backTo = entry && entry !== state.entry && !anchor ? scrollMemo.get(entry) || 0 : 0;
    state.entry = entry;

    setNavOpen(false);
    view.replaceChildren();
    view.dataset.route = route.raw || LANDING;
    view.dataset.station = st ? st.id : '';
    setBare(!!(st && st.bare));
    window.scrollTo(0, 0);
    markCurrent(st ? st.id : null);
    markTab(st ? st.id : '');

    if (!st) {
      view.dataset.state = 'nosuchplace';
      document.title = documentTitle('No such place', focus.title);
      view.append(buildNoSuchPlace(location.hash.replace(/^#/, ''), focus));
      finish(first, 'No such place');
      return;
    }

    view.dataset.state = 'loading';
    document.title = documentTitle(st.title, focus.title);
    const section = el('section', { class: 'station', id: `station-${st.id}`, 'data-station': st.id });
    view.append(section);
    state.stopIds = watchIds(section, st.id);          // every link and tab stop the station builds gets a stable id (js/core/ids.js)
    let placeholder = null;
    state.loadingTimer = setTimeout(() => {
      if (seq !== state.seq || view.dataset.state !== 'loading') return;
      placeholder = el('div', { class: 'loading', role: 'status' }, [el('span', { class: 'spinner', 'aria-hidden': 'true' }), 'Loading...']);
      section.append(placeholder);
    }, LOADING_DELAY_MS);

    let arrived = false;
    try {
      // The station's module and the content tables it needs are fetched side by side; mount() waits for both, so the
      // station reads the tables as plain synchronous lookups.
      const spec = st.id === 'home' && focus.home ? focus.home : st.module;
      hintStation(spec);
      const [mod] = await Promise.all([
        import(spec),
        loadData(planFor({ focus: focus.id, station: st.id, route: state.route })),
      ]);
      arrived = true;
      if (seq !== state.seq) return;
      if (typeof mod.mount !== 'function') throw new Error(`station module ${st.module} has no mount() export`);
      clearTimeout(state.loadingTimer);
      if (placeholder) placeholder.remove();
      section.replaceChildren();
      const ctx = makeCtx(route, st, focus, seq);
      const unmount = await mod.mount(section, ctx);
      if (seq !== state.seq) {
        runUnmount(st.id, unmount);
        return;
      }
      state.current = { id: st.id, unmount: typeof unmount === 'function' ? unmount : null };
      // The Watch panels (a video or a short film, on the places that have one). Loaded after the station is up;
      // the panel removes itself when this section leaves the page (js/core/media.js).
      import('./core/media.js').then((m) => m.mountMedia(section, st.id)).catch((err) => console.warn('[mv] media panel skipped', err));
      view.dataset.state = 'ready';
      addPager(section, st, focus);
      // The homework from the book that lives at a Test 1 place, as one fold above its closing links (js/core/homework.js).
      if (T1_IDS.has(st.id) && st.id !== 'home' && st.id !== 'problems') {
        loadData(HOMEWORK).then(() => import('./core/homework.js')).then((m) => { if (seq === state.seq) m.mountHomework(section, ctx); }).catch((err) => console.warn('[mv] homework skipped', err));
      }
      finish(first, st.title);
      if (anchor && anchor.station === st.id) {
        const hook = state.anchorHook;
        let handled = false;
        if (anchor.own != null && hook && typeof hook.restore === 'function') {
          try { handled = await hook.restore(anchor.own); } catch (err) { console.warn('[mv] scrollAnchor.restore threw', err); }
          if (seq !== state.seq) return;
        }
        if (handled !== true && anchor.dom) state.stopAnchor = restoreAnchor(view, anchor.dom);
      } else if (backTo > 4) {
        state.stopAnchor = restoreScrollY(backTo);
      }
    } catch (err) {
      // A superseded navigation must not touch the timer: it now belongs to the newer one.
      if (seq !== state.seq) return;
      clearTimeout(state.loadingTimer);
      console.error(`[mv] station "${st.id}" failed to load: ${err && err.message ? err.message : err}`, err);
      // The module or its data did not arrive or did not link: most often a file from another deploy in the browser
      // cache, or a deploy that is no longer kept. Fetch fresh files and reload, once (index.html: __mvRecover; it
      // answers false when it already reloaded lately or the browser is offline, and then the panel below shows).
      if (!arrived && typeof window.__mvRecover === 'function' && window.__mvRecover(`station "${st.id}" did not load: ${err && err.message ? err.message : err}`)) {
        if (routeStatus) routeStatus.textContent = 'Loading the newest version of the page.';
        return;
      }
      section.replaceChildren(buildUnderConstruction(st, err));
      view.dataset.state = 'error';
      finish(first, `${st.title}: under construction`);
    }
  }

  // ------------------------------------------------------------ wiring

  const disposeTheme = initTheme();

  if (themeToggle) {
    const syncToggle = () => themeToggle.setAttribute('aria-pressed', String(getTheme() === 'dark'));
    syncToggle();
    listen(themeToggle, 'click', () => setTheme(getTheme() === 'dark' ? 'light' : 'dark'));
    cleanups.push(onThemeChange(syncToggle));
  }

  cleanups.push(mountSettingsMenu());      // the header's Picture and sound popover: render mode, sound, experimental views
  // "Experimental views" was switched: the Turn tab comes or goes.
  listen(window, EXPERIMENTAL_EVENT, () => { const f = focusById(getFocus()); if (f) buildTabs(f); });
  measureBare();
  listen(window, 'resize', measureBare);
  if (window.visualViewport) listen(window.visualViewport, 'resize', measureBare);

  if (navToggle) {
    listen(navToggle, 'click', () => setNavOpen(!navIsOpen()));
  }
  // Choosing a place closes the drawer. The router closes it on every navigation, but a link to
  // the place already showing fires no hashchange, so close it here too. In that case nothing
  // re-renders, so put focus on the page rather than leave it on a link that just disappeared.
  listen(nav, 'click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a.nav-link') : null;
    if (!link) return;
    const staysHere = link.getAttribute('href') === location.hash;
    setNavOpen(false);
    if (staysHere) view.focus({ preventScroll: true });
  });
  listen(document, 'keydown', (e) => {
    if (e.key === 'Escape' && navIsOpen()) setNavOpen(false, { restoreFocus: true });
  });
  listen(document, 'pointerdown', (e) => {
    if (navIsOpen() && !nav.contains(e.target) && !(navToggle && navToggle.contains(e.target))) setNavOpen(false);
  });
  // The skip link must not leave '#view' in the address bar: every '#token' is a route.
  if (skipLink) {
    listen(skipLink, 'click', (e) => {
      e.preventDefault();
      setNavOpen(false);
      view.focus();
    });
  }

  const focusSwitch = mountFocusSwitch(switchHost, { onChange: setFocus });
  cleanups.push(() => focusSwitch.destroy());
  // The same choice as a small select: the bar shows it instead of the switch where there is no room (css/shell.css).
  if (focusPick) {
    focusPick.replaceChildren(...enabledFoci().map((f) => el('option', { value: f.id, title: f.label }, f.short || f.label)));
    focusPick.value = getFocus();
    listen(focusPick, 'change', () => setFocus(focusPick.value));
  }
  cleanups.push(watchWideMath(view));
  cleanups.push(watchRangeFill(document.body));
  // render() catches a station that fails to load. Anything else that throws (the shell, a panel) is logged here
  // rather than left as an unhandled rejection.
  const renderSafe = () => render().catch((err) => console.error('[mv] the router failed to render', err));
  listen(window, 'hashchange', renderSafe);

  const mv = (window.__mv = window.__mv || { planes: new Map() });
  if (!mv.planes) mv.planes = new Map();
  mv.app = { render, navigate, setFocus, focus: getFocus, state: () => view.dataset.state };

  function stop() {
    for (const fn of cleanups.splice(0)) fn();
    clearTimeout(state.loadingTimer);
    state.seq++;
    teardown();
    setNavOpen(false);
    setBare(false);
    disposeTheme();
    if (window.__mv && window.__mv.app) delete window.__mv.app;
    running = null;
  }

  running = { stop };
  renderSafe();
  return stop;
}
