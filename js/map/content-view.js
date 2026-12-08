// js/map/content-view.js — a description from ./content.js as HTML. The same call draws it inside the expanded bubble
// on the map and as a plain block below the map.
//
//   const view = renderContent(desc, {
//     mode,                      'bubble' (inside the node: compact, with the way out and the hop arrows) or 'flow'
//     box: { w, h },             the room in the bubble, in px (bubble mode)
//     go(id),                    expand another node of the same map
//     edge(i), play(id, step),   an operation was picked (the station may light its line); a derivation was started
//     hop(dir), out(),           the arrows and the way out (bubble mode)
//     mountMorph(host, id, opts) -> Promise<{ destroy }>, mountMoment(host, ref, opts) -> Promise<{ destroy }>
//     ladder(id) -> element,     a problem's step-by-step reveal (the One Map; js/core/reveal.js builds it)
//     reduced(),                 is reduced motion on
//     lazy,                      true: the live pieces (a derivation that moves, a moment) are mounted by view.start(),
//                                not now. The map builds content ahead of a click and starts it when it is on show.
//   })
//   view.el · view.destroy() · view.tokens ([{ from, el }], what travels in along the lines) · view.land()   land: a value that travelled in along a line has arrived (a short flash)
import { h, sv, addStyle, rich, safe } from '../core/rich.js';
import { tex } from '../core/katex.js';

const CSS = `
.cv{display:grid;gap:.5rem;align-content:start;min-width:0;font-size:.92rem;line-height:1.35;text-align:left}
.cv>*{min-width:0}
.cv p{margin:0}
.cv-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:.1rem .15rem;font-size:.78rem;color:var(--text-muted)}
.cv-crumb{min-height:1.7rem;padding:0 .4rem;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);font:600 .76rem/1 var(--font);cursor:pointer}
.cv-crumb:hover{background:var(--surface-2)}
.cv-head{display:flex;align-items:flex-start;gap:.5rem}
.cv-head>div{flex:1;min-width:0}
.cv-kicker{margin:0;font:700 .7rem/1.2 var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--tone,var(--text-muted))}
.cv-title{margin:.1rem 0 0;font:700 1.1rem/1.2 var(--font-display);text-wrap:balance}
.cv-x{flex:none;width:2.2rem;height:2.2rem;border:1px solid var(--border);border-radius:50%;background:var(--surface);color:var(--text);font-size:1.2rem;line-height:1;cursor:pointer}
.cv-x:hover{background:var(--surface-2)}
.cv-badge{display:inline-flex;align-items:center;gap:.3rem;padding:.1rem .5rem;border:1.5px solid var(--st,var(--border-strong));border-radius:999px;font:600 .76rem/1.4 var(--font)}
.cv-big{padding:.4rem .35rem;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--tone,var(--seam)) 10%,transparent);text-align:center;font-size:1.1rem;overflow-x:auto;overflow-y:hidden;transition:box-shadow .5s}
.cv-big.is-landed{box-shadow:0 0 0 2px var(--tone,var(--accent))}
.cv-big .katex-display{margin:0}
.cv-muted{color:var(--text-muted)}
.cv-sec{display:grid;gap:.3rem}
.cv-sec>h4{margin:0;font:700 .7rem/1 var(--font);letter-spacing:.07em;text-transform:uppercase;color:var(--text-muted)}
.cv-ident{padding:.3rem .45rem;border-left:3px solid var(--tone,var(--seam));background:var(--surface-2);border-radius:0 var(--radius-sm) var(--radius-sm) 0;overflow-x:auto;overflow-y:hidden}
.cv-ident .katex-display{margin:.1rem 0;text-align:left}
.cv-ident .katex-display>.katex{text-align:left}
.cv-ident small{display:block;color:var(--text-muted)}
.cv-move{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.45rem;width:100%;min-height:2.3rem;padding:.25rem .5rem;text-align:left;border:1px solid var(--border);border-radius:var(--radius-sm);
  background:var(--surface);color:var(--text);font:inherit;cursor:pointer}
.cv-move:hover{border-color:var(--tone,var(--border-strong));background:var(--surface-2)}
.cv-move small{display:block;color:var(--text-muted);font-size:.78rem}
.cv-move svg{width:1.6rem;height:.8rem;overflow:visible}
.cv-move svg path{fill:none;stroke:var(--tone,var(--text-muted));stroke-width:2.6;stroke-linecap:round}
.cv-dot{width:.65rem;height:.65rem;border-radius:50%;background:var(--tone,var(--seam))}
.cv-play{display:inline-grid;place-items:center;width:1.5rem;height:1.5rem;border-radius:50%;background:var(--tone,var(--accent));color:var(--surface);font-size:.62rem}
.cv-go{color:var(--text-muted)}
.cv-links{display:flex;flex-wrap:wrap;gap:.3rem}
.cv-link{display:inline-flex;align-items:center;min-height:2rem;padding:0 .6rem;border:1px solid var(--border);border-radius:999px;color:var(--text);text-decoration:none;font-size:.82rem;background:var(--surface)}
.cv-link:hover{background:var(--surface-2);border-color:var(--border-strong)}
.cv-player{min-width:0}
.cv-foot{display:flex;align-items:center;gap:.5rem;position:sticky;bottom:0;padding:.25rem 0 0;background:linear-gradient(transparent,color-mix(in srgb,var(--tone,var(--seam)) 6%,var(--surface)) 35%)}
.cv-foot span{flex:1;text-align:center;font-size:.78rem;color:var(--text-muted)}
.cv-hop{min-width:2.4rem;min-height:2.4rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 1.05rem/1 var(--font);cursor:pointer}
.cv-hop:hover{background:var(--surface-2)}
.cv-hop[disabled]{opacity:.4;cursor:default}
.cv.is-bubble{padding:.15rem .1rem}
.cv.is-bubble.is-wide{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);column-gap:.9rem}
.cv.is-bubble.is-wide>.cv-crumbs,.cv.is-bubble.is-wide>.cv-head,.cv.is-bubble.is-wide>.cv-foot{grid-column:1/-1}
.cv.is-bubble.is-wide>.cv-main,.cv.is-bubble.is-wide>.cv-side{display:grid;gap:.5rem;align-content:start;min-width:0}
.cv-main,.cv-side{display:grid;gap:.5rem;align-content:start;min-width:0}
.cv.is-flow{padding:.7rem .8rem;border:1px solid var(--border-strong);border-top:5px solid var(--tone,var(--border-strong));border-radius:var(--radius);background:var(--surface)}
.cv.is-flow.is-wide{grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:1.2rem}
.cv.is-flow.is-wide>.cv-head{grid-column:1/-1}
@media (max-width:47.99rem){.cv-move{min-height:2.75rem}.cv-link,.cv-crumb{min-height:2.3rem}.cv-hop,.cv-x{min-width:2.75rem;min-height:2.75rem}}
`;

const sample = (dash) => sv('svg', { viewBox: '0 0 32 12', 'aria-hidden': 'true', focusable: 'false' }, sv('path', { d: 'M2 6H30', 'stroke-dasharray': dash || null }));
const texBox = (src, display = true) => { const d = h(display ? 'div' : 'span', null); safe(() => tex(d, src, { display })); return d; };

export function renderContent(desc, env = {}) {
  const off = addStyle('map-content', CSS);
  const bubble = env.mode !== 'flow';
  const live = [];
  let dead = false;
  const keep = (p) => Promise.resolve(p).then((x) => { if (!x) return; if (dead) { try { x.destroy(); } catch { /* gone */ } } else live.push(x); }).catch(() => {});
  const wide = bubble ? !!(env.box && env.box.w >= 500) : !!env.wide;
  const el = h('article', { class: `cv ${bubble ? 'is-bubble' : 'is-flow'}${wide ? ' is-wide' : ''}`, style: desc.tone ? `--tone:${desc.tone}` : null, tabindex: '-1', 'aria-label': String(desc.title || '').replace(/\$/g, '') });
  if (bubble && desc.crumbs.length) {
    const nav = h('nav', { class: 'cv-crumbs', 'aria-label': 'Where you are' });
    const all = h('button', { type: 'button', class: 'cv-crumb' }, 'All');
    all.addEventListener('click', () => env.go && env.go(null));
    nav.append(all);
    for (const c of desc.crumbs) {
      const b = h('button', { type: 'button', class: 'cv-crumb', title: c.text }, c.text.length > 26 ? `${c.text.slice(0, 24)}…` : c.text);
      b.addEventListener('click', () => env.go && env.go(c.id));
      nav.append(h('span', { 'aria-hidden': 'true' }, '›'), b);
    }
    el.append(nav);
  }
  const title = rich(h('h3', { class: 'cv-title' }), desc.title || '');
  const head = h('header', { class: 'cv-head' }, h('div', null, h('p', { class: 'cv-kicker' }, desc.kicker || ''), title, desc.badge ? h('span', { class: `cv-badge ${desc.badge.cls || ''}` }, desc.badge.text) : null));
  if (bubble) { const x = h('button', { type: 'button', class: 'cv-x', 'aria-label': 'Step back out', title: 'Step back out (Esc)' }, '×'); x.addEventListener('click', () => env.out && env.out()); head.append(x); }
  el.append(head);
  const main = h('div', { class: 'cv-main' });
  const side = h('div', { class: 'cv-side' });
  let big = null;
  if (desc.tex) { big = h('div', { class: 'cv-big' }, texBox(desc.tex)); main.append(big); }
  if (desc.summary) main.append(rich(h('p', null), String(desc.summary)));
  if (desc.note) main.append(rich(h('p', { class: 'cv-muted' }), String(desc.note)));
  if (desc.why) main.append(rich(h('p', { class: 'cv-muted' }), String(desc.why)));
  // The live pieces: a derivation that moves, a moment that plays.
  const playerHost = h('div', { class: 'cv-player' });
  let playing = null;
  const playMorph = (id, step, auto) => {
    if (!env.mountMorph) return;
    if (playing) { try { playing.destroy(); } catch { /* gone */ } live.splice(live.indexOf(playing), 1); playing = null; }
    Promise.resolve(env.mountMorph(playerHost, id, { step: step || undefined, compact: true, autoplay: !!auto && !(env.reduced && env.reduced()) })).then((p) => { if (dead) { try { p.destroy(); } catch { /* gone */ } } else { playing = p; live.push(p); } }).catch(() => {});
  };
  let hasPlayer = false;
  let started = false;
  const start = () => {
    if (started || dead) return;
    started = true;
    for (const p of desc.players) {
      if (p.type === 'ladder' && env.ladder) { const made = env.ladder(p.id); if (made) main.append(h('div', { class: 'cv-player cv-ladder' }, made)); }
      else if (p.type === 'moment' && env.mountMoment) { const host = h('div', { class: 'cv-player' }); main.append(host); keep(env.mountMoment(host, p.id, { compact: true })); }
      else if (p.type === 'morph' && !hasPlayer) { hasPlayer = true; main.append(playerHost); playMorph(p.id, p.step, bubble && !desc.players.some((q) => q.type === 'moment')); }
    }
  };
  if (!env.lazy) start();
  for (const b of desc.blocks) {
    const sec = h('div', { class: 'cv-sec' }, b.title ? h('h4', null, b.title) : null);
    if (b.type === 'idents') for (const it of b.items) sec.append(h('div', { class: 'cv-ident' }, texBox(it.tex), it.note ? rich(h('small', null), it.note) : null));
    else if (b.type === 'prose') for (const it of b.items) sec.append(rich(h('p', null), String(it.text)));
    else if (b.type === 'links') sec.append(h('div', { class: 'cv-links' }, b.items.map((it) => h('a', { class: 'cv-link', href: it.href, title: it.title || null, target: it.ext ? '_blank' : null, rel: it.ext ? 'noopener noreferrer' : null }, it.text))));
    else if (b.type === 'moves') {
      for (const it of b.items) {
        const label = rich(h('span', null), String(it.text));
        const btn = h('button', { type: 'button', class: 'cv-move', style: it.tone ? `--tone:${it.tone}` : null, 'data-go': it.go || null, 'data-play': it.play || null },
          it.dash !== undefined ? sample(it.dash) : it.play ? h('span', { class: 'cv-play', 'aria-hidden': 'true' }, '▶') : h('span', { class: 'cv-dot' }),
          h('span', null, label, it.sub ? h('small', null, it.sub) : null),
          it.tex ? texBox(it.tex, false) : h('span', { class: 'cv-go', 'aria-hidden': 'true' }, it.play ? '▶' : '→'));
        btn.addEventListener('click', () => {
          if (it.edge != null && env.edge) env.edge(it.edge, it);
          if (it.play) { if (!hasPlayer) { hasPlayer = true; main.append(playerHost); } playMorph(it.play, it.step, true); if (env.play) env.play(it.play, it.step || 0); }
          else if (it.go && env.go) env.go(it.go);
        });
        sec.append(btn);
      }
    }
    side.append(sec);
  }
  el.append(main, side);
  if (bubble && desc.where) {
    const hops = desc.hops || { prev: true, next: true, word: '' };
    const word = hops.word ? ` ${hops.word}` : '';
    const prev = h('button', { type: 'button', class: 'cv-hop', 'aria-label': `Previous${word}`, title: `Previous${word} (←)`, disabled: hops.prev ? null : true }, '←');
    const next = h('button', { type: 'button', class: 'cv-hop', 'aria-label': `Next${word}`, title: `Next${word} (→)`, disabled: hops.next ? null : true }, '→');
    prev.addEventListener('click', () => env.hop && env.hop(-1));
    next.addEventListener('click', () => env.hop && env.hop(1));
    el.append(h('footer', { class: 'cv-foot' }, prev, h('span', null, desc.where), next));
  }
  let landT = 0;
  // What travels in along the lines, as small typeset tokens the map can carry (bubble mode only).
  const tokens = bubble ? (desc.tokens || []).map((t) => ({ from: t.from, el: t.tex ? texBox(t.tex, false) : h('span', null, String(t.text || '').slice(0, 28)) })) : [];
  return {
    el,
    tokens,
    start,
    land() { const t = big || title; t.classList.add('is-landed'); clearTimeout(landT); landT = setTimeout(() => t.classList.remove('is-landed'), 700); },
    destroy() { dead = true; clearTimeout(landT); for (const p of live) { try { p.destroy(); } catch { /* gone */ } } live.length = 0; el.remove(); if (typeof off === 'function') off(); },
  };
}
