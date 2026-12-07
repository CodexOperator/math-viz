// js/field/contour-editor.js — draw and reshape a contour of js/field/contour.js with a pointer, a finger or keys.
// Browser only. The host station owns the canvas, the window on the plane and the pointer events; the editor is told
// about them and answers whether it used them.
//
//   const ed = createContourEditor({
//     contour,                 // a createContour() object; the editor changes it in place
//     host,                    // a positioned element over the picture: the numbers popover is appended to it
//     toPx, toZ,               // z -> { x, y } in CSS pixels of the host, and back
//     onChange(why),           // called after every change: 'drag' | 'add' | 'close' | 'edit' | 'remove' | 'select'
//     announce(text),          // optional: a sentence for a live region
//     snapPx = 22,             // how near (in pixels) the end must come to the start to snap the contour shut
//   });
//   ed.tool = 'line' | 'bend' | 'arc' | 'circle' | null     the piece a tap or drag on empty space adds (null: none)
//   ed.pointerDown(q, e) -> true when the editor took the gesture (q = { x, y } in host pixels, e the PointerEvent);
//   ed.pointerMove(q); ed.pointerUp(q); ed.cancel()          the rest of that gesture
//   ed.draw(ctx, { ink, halo, handle, handle2, tint })       paint the contour, its handles and the closing cue
//   ed.willClose                                             true while letting go would snap the contour shut
//   ed.openPopover(i) / ed.closePopover() / ed.popoverOpen   the numbers of piece i
//   ed.addByKey() ed.nudge(dre, dim) ed.cycle(±1) ed.activeLabel() ed.clearActive()    the keyboard path
//   ed.handleKeys() ed.setActive(key) ed.activePiece()                                 (which handle the keys move)
//   ed.sync()                                                refresh the popover after the contour changed elsewhere
//   ed.destroy()
//
// Gestures: drag a vertex or a handle to move it; drag a piece to move the whole contour; tap a piece to open its
// numbers; with a tool chosen, tap or drag on empty space to add a piece from the end of the chain, and tap the
// start point to close the contour with one more piece.

const TAU = 2 * Math.PI;
const NAMES = { line: 'Line', bend: 'Bend', arc: 'Arc', circle: 'Circle' };

const CSS = `
.fc-pop { position: absolute; z-index: 6; box-sizing: border-box; width: 15.5rem; max-width: calc(100% - 1rem); max-height: calc(100% - 1rem); overflow: auto; padding: 0.5rem 0.6rem 0.6rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius, 10px); background: var(--surface); color: var(--text); box-shadow: var(--shadow); font-size: 0.85rem; cursor: default; touch-action: manipulation; }
.fc-pop:focus { outline: none; }
.fc-pop.is-sheet { left: 0.25rem !important; right: 0.25rem; top: auto !important; bottom: 0.25rem; width: auto; max-width: none; max-height: 72%; }
.fc-pop-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.25rem; font-weight: 700; }
.fc-pop-row { display: grid; grid-template-columns: 4.6rem 1fr 1fr; align-items: center; gap: 0.35rem; margin: 0.25rem 0; }
.fc-pop-row > span { font-weight: 600; color: var(--text-muted); cursor: ew-resize; touch-action: none; user-select: none; -webkit-user-select: none; min-height: 2rem; display: flex; align-items: center; }
.fc-pop-row > output { grid-column: 2 / 4; font-family: var(--font-mono); }
.fc-pop input { box-sizing: border-box; width: 100%; min-width: 0; min-height: var(--tap, 2.75rem); padding: 0 0.45rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm, 6px); background: var(--bg); color: var(--text); font: 1rem var(--font-mono); }
.fc-pop-acts { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.4rem; }
.fc-pop button { min-height: var(--tap, 2.75rem); padding: 0 0.7rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm, 6px); background: var(--surface-2); color: var(--text); font: inherit; font-weight: 600; cursor: pointer; }
.fc-pop button:hover { filter: brightness(1.06); }
.fc-pop button.fc-done { border-color: var(--accent); background: var(--accent); color: var(--on-accent); }
.fc-pop button.fc-x { min-width: var(--tap, 2.75rem); padding: 0; }
.fc-pop-hint { margin: 0.3rem 0 0; color: var(--text-muted); font-size: 0.78rem; }
`;
let styleUsers = 0;
let styleEl = null;

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  if (attrs) for (const k of Object.keys(attrs)) { if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, String(attrs[k])); }
  for (const c of kids) if (c !== null && c !== undefined && c !== false) n.append(c);
  return n;
}
const fmt = (x) => { const r = Number((Math.abs(x) < 5e-5 ? 0 : x).toFixed(4)); return String(r); };
const deg = (rad) => rad * 180 / Math.PI;

export function createContourEditor({ contour, host, toPx, toZ, onChange = () => {}, announce = () => {}, snapPx = 22 }) {
  if (!styleEl) { styleEl = document.createElement('style'); styleEl.setAttribute('data-for', 'field-contour'); styleEl.textContent = CSS; document.head.appendChild(styleEl); }
  styleUsers += 1;

  let tool = null;
  let drag = null;           // { kind: 'pt' | 'mid' | 'piece' | 'circle-new', ... }
  let will = false;          // letting go now would close the contour
  let nearClose = null;      // the vertex the dragged end is coming near
  let active = null;         // 'pt:2' | 'mid:1'
  let pop = null;            // { box, i, fields, off[] }
  const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const changed = (why) => { syncPop(); onChange(why); };

  function handles() {
    const out = [];
    contour.pts.forEach((p, j) => out.push({ key: `pt:${j}`, type: 'pt', j, z: p }));
    for (let i = 0; i < contour.count; i++) {
      const g = contour.piece(i);
      if (g.kind !== 'line' && g.handle) out.push({ key: `mid:${i}`, type: 'mid', i, z: g.handle, kind: g.kind });
    }
    return out;
  }
  const piecePx = (i, n = 28) => {
    const g = contour.piece(i);
    const m = g.kind === 'line' ? 8 : n;
    const out = [];
    for (let k = 0; k <= m; k++) out.push(toPx(g.z(k / m)));
    return out;
  };
  function distToPiece(i, q) {
    const pl = piecePx(i);
    let best = Infinity;
    for (let k = 0; k < pl.length - 1; k++) {
      const a = pl[k];
      const b = pl[k + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)) : 0;
      best = Math.min(best, Math.hypot(q.x - a.x - dx * t, q.y - a.y - dy * t));
    }
    return best;
  }

  // Move vertex j to z; an end of an open chain snaps onto the other end when it comes near.
  function movePt(j, z) {
    will = false;
    nearClose = null;
    if (contour.closable) {
      const s = contour.startIndex;
      const e = contour.endIndex;
      const other = j === e ? s : j === s ? e : -1;
      if (other >= 0 && other !== j) {
        const d = hyp(toPx(z), toPx(contour.pts[other]));
        if (d < snapPx * 3) nearClose = other;
        if (d <= snapPx) { will = true; z = contour.pts[other]; }
      }
    }
    contour.movePoint(j, z);
  }

  function pointerDown(q, e) {
    const mouse = e && e.pointerType === 'mouse';
    const tol = mouse ? 12 : 24;
    // 1. a vertex or a handle
    let best = null;
    for (const hd of handles()) {
      const d = hyp(toPx(hd.z), q);
      if (d <= tol && (!best || d < best.d)) best = { hd, d };
    }
    if (best) {
      const p = toPx(best.hd.z);
      active = best.hd.key;
      drag = best.hd.type === 'pt' ? { kind: 'pt', j: best.hd.j, dx: p.x - q.x, dy: p.y - q.y, q0: q, z0: { re: best.hd.z.re, im: best.hd.z.im }, moved: false } : { kind: 'mid', i: best.hd.i, dx: p.x - q.x, dy: p.y - q.y, q0: q, moved: false };
      onChange('select');
      return true;
    }
    // 2. a piece: a tap opens its numbers, a drag moves the whole contour
    for (let i = contour.count - 1; i >= 0; i--) {
      if (distToPiece(i, q) <= tol * 0.75) {
        drag = { kind: 'piece', i, q0: q, last: q, moved: false };
        return true;
      }
    }
    // 3. empty space with a tool: a new piece from the end of the chain
    if (tool && !contour.closed) {
      const z = toZ(q.x, q.y);
      const wasEmpty = contour.empty;
      if (wasEmpty) contour.setStart(z);
      if (tool === 'circle') {
        contour.add('circle', z);
        drag = { kind: 'circle-new', i: contour.count - 1, q0: q, moved: false, fresh: true, wasEmpty };
        active = `mid:${contour.count - 1}`;
      } else {
        contour.add(tool, z);
        const j = contour.endIndex;
        drag = { kind: 'pt', j, dx: 0, dy: 0, q0: q, moved: false, fresh: true, wasEmpty };
        active = `pt:${j}`;
        if (!wasEmpty) movePt(j, z);
      }
      changed('add');
      return true;
    }
    return false;
  }

  function pointerMove(q) {
    if (!drag) return;
    if (!drag.moved && hyp(q, drag.q0) < 5) return;
    drag.moved = true;
    if (drag.kind === 'pt') movePt(drag.j, toZ(q.x + drag.dx, q.y + drag.dy));
    else if (drag.kind === 'mid') contour.setHandle(drag.i, toZ(q.x + drag.dx, q.y + drag.dy));
    else if (drag.kind === 'circle-new') {
      const a = contour.piece(drag.i).a;
      const z = toZ(q.x, q.y);
      contour.setPiece(drag.i, { c: { re: (a.re + z.re) / 2, im: (a.im + z.im) / 2 } });
    } else if (drag.kind === 'piece') {
      const a = toZ(drag.last.x, drag.last.y);
      const b = toZ(q.x, q.y);
      contour.translate({ re: b.re - a.re, im: b.im - a.im });
      drag.last = q;
    }
    changed('drag');
  }

  function pointerUp() {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.fresh && !d.moved && d.wasEmpty) {
      // a tap on an empty plane only places the start
      contour.removeLast();
      active = 'pt:0';
      announce('Start placed. Tap or drag to add a piece.');
      changed('add');
    } else if (d.kind === 'piece' && !d.moved) {
      openPopover(d.i);
    } else if (d.kind === 'pt' && !d.moved && !d.fresh && tool && !contour.closed && d.j === contour.startIndex && contour.count >= (tool === 'line' ? 2 : 1)) {
      // a tap on the start point while drawing: one more piece, back to the start, and the contour is closed
      let done = false;
      if (tool === 'circle') done = contour.close({ line: true });
      else if (contour.add(tool, contour.start())) { done = contour.close(); if (!done) contour.removeLast(); }
      if (done) { active = null; announce('The contour is closed.'); changed('close'); }
    } else if (will) {
      will = false;
      nearClose = null;
      contour.close();
      active = null;
      announce('The contour is closed.');
      changed('close');
    } else if (d.fresh) {
      announce(`${NAMES[contour.kindOf(contour.count - 1)] || 'Piece'} added. ${contour.count} ${contour.count === 1 ? 'piece' : 'pieces'}.`);
      changed('add');
    } else changed('drag');
    will = false;
    nearClose = null;
  }

  function cancel() {
    if (!drag) return;
    const d = drag;
    const snapped = will;
    drag = null;
    will = false;
    nearClose = null;
    if (snapped && !d.fresh && d.z0) {
      // the end sat on the start, waiting to close: put it back, or the path would look shut and still be open
      contour.movePoint(d.j, d.z0);
      changed('drag');
    }
    if (d.fresh) {
      contour.removeLast();
      if (d.wasEmpty) contour.clear();
      active = null;
      changed('remove');
    }
  }

  // ----- the keyboard path ----------------------------------------------------------------------------------------
  function addByKey() {
    if (!tool || contour.closed) return false;
    const c = toZ(host.clientWidth / 2, host.clientHeight / 2);
    const unit = Math.abs(toZ(1, 0).re - toZ(0, 0).re) || 0.01;       // one pixel in units of z
    if (contour.empty) { contour.setStart({ re: c.re - 60 * unit, im: c.im }); active = 'pt:0'; }
    const a = contour.end();
    if (tool === 'circle') { contour.add('circle', { re: a.re + 50 * unit, im: a.im }); active = `mid:${contour.count - 1}`; } else {
      // turn left by a right angle each time, so four presses walk around a square
      const n = contour.count % 4;
      const dir = [[1, 0], [0, 1], [-1, 0], [0, -1]][n];
      contour.add(tool, { re: a.re + dir[0] * 80 * unit, im: a.im + dir[1] * 80 * unit });
      active = `pt:${contour.endIndex}`;
    }
    announce(`${NAMES[tool]} added. Arrow keys move its end.`);
    changed('add');
    return true;
  }
  function nudge(dre, dim) {
    const hd = handles().find((x) => x.key === active);
    if (!hd) return false;
    const z = { re: hd.z.re + dre, im: hd.z.im + dim };
    if (hd.type === 'pt') {
      movePt(hd.j, z);
      if (will) { will = false; nearClose = null; contour.close(); active = null; announce('The contour is closed.'); changed('close'); return true; }
    } else contour.setHandle(hd.i, z);
    changed('drag');
    return true;
  }
  function labelOf(hd) {
    if (!hd) return '';
    if (hd.type === 'pt') return hd.j === contour.startIndex ? 'Start point' : hd.j === contour.endIndex && !contour.closed ? 'End point' : `Corner ${hd.j + 1}`;
    return hd.kind === 'circle' ? `Centre of circle ${hd.i + 1}` : `${NAMES[hd.kind]} handle of piece ${hd.i + 1}`;
  }
  function cycle(step) {
    const list = handles();
    if (!list.length) { active = null; return ''; }
    const at = list.findIndex((x) => x.key === active);
    const next = list[((at < 0 ? (step > 0 ? -1 : 0) : at) + step + list.length) % list.length];
    active = next.key;
    onChange('select');
    return labelOf(next);
  }

  // ----- the numbers popover --------------------------------------------------------------------------------------
  function fieldsFor(i) {
    const g = () => contour.piece(i);
    const lone = () => contour.count === 1;
    const pt = (name, get, set) => ({ name, pair: true, get, set });
    const kind = contour.kindOf(i);
    if (kind === 'circle') {
      return [
        pt('Centre', () => g().centre, (z) => contour.setHandle(i, z)),
        { name: 'Radius', get: () => g().radius, set: (r) => {
          if (!(r > 0)) return;
          const q = g();
          const c = Math.cos(q.a0);
          const s = Math.sin(q.a0);
          if (lone()) contour.movePoint(q.i0, { re: q.centre.re + r * c, im: q.centre.im + r * s });
          else contour.setPiece(i, { c: { re: q.a.re - r * c, im: q.a.im - r * s } });
        } },
        { name: 'Start at', unit: '°', get: () => deg(g().a0), set: (d) => {
          const q = g();
          const t = d * Math.PI / 180;
          if (lone()) contour.movePoint(q.i0, { re: q.centre.re + q.radius * Math.cos(t), im: q.centre.im + q.radius * Math.sin(t) });
          else contour.setPiece(i, { c: { re: q.a.re - q.radius * Math.cos(t), im: q.a.im - q.radius * Math.sin(t) } });
        } },
      ];
    }
    const list = [
      pt('Start', () => g().a, (z) => contour.movePoint(g().i0, z)),
      pt('End', () => g().b, (z) => contour.movePoint(g().i1, z)),
    ];
    if (kind === 'bend') list.push(pt('Through', () => g().handle, (z) => contour.setHandle(i, z)));
    if (kind === 'arc') {
      list.push({ name: 'Turn', unit: '°', get: () => deg(g().sweep || 0), set: (d) => contour.setPiece(i, { bulge: Math.tan(Math.max(-350, Math.min(350, d)) * Math.PI / 720) }) });
      list.push({ name: 'Radius', get: () => g().radius, set: (r) => {
        const q = g();
        const L = Math.hypot(q.b.re - q.a.re, q.b.im - q.a.im);
        if (!(r >= L / 2) || !(L > 0)) return;
        let th = 2 * Math.asin(Math.min(1, L / (2 * r)));
        if (Math.abs(q.sweep || 0) > Math.PI) th = TAU - th;
        contour.setPiece(i, { bulge: ((q.sweep || 1) < 0 ? -1 : 1) * Math.tan(th / 4) });
      } });
      list.push({ name: 'Centre', readOnly: true, text: () => { const c = g().centre; return c ? `${fmt(c.re)} ${c.im < 0 ? '−' : '+'} ${fmt(Math.abs(c.im))}i` : 'straight'; } });
    }
    return list;
  }

  function openPopover(i) {
    closePopover();
    if (!contour.piece(i)) return;
    const kind = contour.kindOf(i);
    const box = el('div', { class: 'fc-pop', role: 'dialog', tabindex: '-1', 'aria-label': `${NAMES[kind]}, piece ${i + 1} of ${contour.count}: numbers` });
    const off = [];
    const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
    const x = el('button', { type: 'button', class: 'fc-x', 'aria-label': 'Close the numbers' }, '×');
    box.append(el('div', { class: 'fc-pop-head' }, el('span', null, `${NAMES[kind]} · piece ${i + 1}`), x));
    on(x, 'click', () => closePopover(true));
    const fields = fieldsFor(i);
    const unit = () => Math.abs(toZ(1, 0).re - toZ(0, 0).re) || 0.01;
    for (const f of fields) {
      const label = el('span', { title: f.readOnly ? null : 'Drag left or right to change' }, f.name + (f.unit ? ` ${f.unit}` : ''));
      const row = el('div', { class: 'fc-pop-row' }, label);
      if (f.readOnly) {
        f.out = el('output');
        row.append(f.out);
      } else {
        const mk = (part) => el('input', { type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': f.pair ? `${f.name}, ${part} part` : f.name + (f.unit ? ' in degrees' : '') });
        f.inputs = f.pair ? [mk('real'), mk('imaginary')] : [mk('')];
        const read = () => f.inputs.map((n) => Number(n.value.trim().replace('−', '-')));
        const apply = () => {
          const v = read();
          if (!v.every(Number.isFinite)) return;
          if (f.pair) f.set({ re: v[0], im: v[1] }); else f.set(v[0]);
          changed('edit');
        };
        f.inputs.forEach((n, k) => {
          row.append(n);
          on(n, 'change', apply);
          on(n, 'keydown', (e) => {
            if (e.key === 'Enter') { apply(); e.preventDefault(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              const v = read();
              if (!Number.isFinite(v[k])) return;
              const step = (f.unit ? 5 : 0.1) * (e.shiftKey ? 0.1 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
              n.value = fmt(v[k] + step);
              apply();
              e.preventDefault();
            }
            e.stopPropagation();
          });
        });
        if (!f.pair) row.append(el('span', { 'aria-hidden': 'true', style: 'cursor:default' }, ''));
        // drag the label to scrub the number (a pair scrubs its real part; hold Shift for the imaginary part)
        let scrub = null;
        on(label, 'pointerdown', (e) => {
          const v = f.get();
          scrub = { x: e.clientX, v: f.pair ? { re: v.re, im: v.im } : v, im: e.shiftKey };
          try { label.setPointerCapture(e.pointerId); } catch { /* an old browser */ }
          e.preventDefault();
        });
        on(label, 'pointermove', (e) => {
          if (!scrub) return;
          const d = (e.clientX - scrub.x) * (f.unit ? 1 : unit());
          if (f.pair) f.set(scrub.im ? { re: scrub.v.re, im: scrub.v.im + d } : { re: scrub.v.re + d, im: scrub.v.im }); else f.set(scrub.v + d);
          changed('edit');
        });
        const end = () => { scrub = null; };
        on(label, 'pointerup', end);
        on(label, 'pointercancel', end);
      }
      box.append(row);
    }
    const acts = el('div', { class: 'fc-pop-acts' });
    const btn = (text, label, fn, cls) => { const b = el('button', { type: 'button', class: cls || null, 'aria-label': label || null }, text); on(b, 'click', fn); acts.append(b); return b; };
    if (kind === 'circle') btn('Flip', 'Flip the direction of this circle', () => { contour.setPiece(i, { dir: -contour.piece(i).dir }); changed('edit'); });
    btn('Reverse', 'Reverse the direction of the whole contour', () => { const n = contour.count; contour.reverse(); closePopover(); changed('edit'); openPopover(n - 1 - i); });
    if (!contour.closed && contour.count >= 1) btn('Close loop', 'Close the contour with a straight piece', () => { if (contour.close({ line: true })) { announce('The contour is closed.'); changed('close'); } closePopover(true); });
    btn('Delete', 'Delete this piece', () => { contour.remove(i); closePopover(true); announce('Piece deleted.'); changed('remove'); });
    btn('Done', null, () => closePopover(true), 'fc-done');
    box.append(acts, el('p', { class: 'fc-pop-hint' }, 'Type a number, press ↑ or ↓, or drag a label sideways.'));
    on(box, 'keydown', (e) => { if (e.key === 'Escape') { closePopover(true); e.stopPropagation(); } });
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) on(box, type, (e) => e.stopPropagation());
    host.append(box);
    pop = { box, i, fields, off };
    syncPop();
    placePop();
    box.focus({ preventScroll: true });
    onChange('select');
  }
  function placePop() {
    if (!pop) return;
    const W = host.clientWidth;
    const H = host.clientHeight;
    const sheet = W < 480;
    pop.box.classList.toggle('is-sheet', sheet);
    if (sheet) { pop.box.style.left = ''; pop.box.style.top = ''; return; }
    const g = contour.piece(pop.i);
    if (!g) return;
    const p = toPx(g.z(0.5));
    const w = pop.box.offsetWidth;
    const hgt = pop.box.offsetHeight;
    let x = p.x + 18;
    if (x + w > W - 8) x = p.x - 18 - w;
    x = Math.max(8, Math.min(W - w - 8, x));
    const y = Math.max(8, Math.min(H - hgt - 8, p.y - hgt / 2));
    pop.box.style.left = `${x}px`;
    pop.box.style.top = `${y}px`;
  }
  function syncPop() {
    if (!pop) return;
    if (!contour.piece(pop.i)) { closePopover(); return; }
    for (const f of pop.fields) {
      if (f.readOnly) { f.out.textContent = f.text(); continue; }
      const v = f.get();
      const vals = f.pair ? [v.re, v.im] : [v];
      f.inputs.forEach((n, k) => { if (document.activeElement !== n) n.value = Number.isFinite(vals[k]) ? fmt(vals[k]) : ''; });
    }
  }
  function closePopover(refocus) {
    if (!pop) return;
    for (const fn of pop.off) fn();
    pop.box.remove();
    pop = null;
    if (refocus) { try { host.focus({ preventScroll: true }); } catch { /* not focusable */ } }
    onChange('select');
  }

  // ----- drawing --------------------------------------------------------------------------------------------------
  function draw(ctx, st) {
    if (contour.empty) return;
    const n = contour.count;
    const both = (path, width, dash) => {
      ctx.setLineDash(dash || []);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = width + 2.6; ctx.strokeStyle = st.halo; path(); ctx.stroke();
      ctx.lineWidth = width; ctx.strokeStyle = st.ink; path(); ctx.stroke();
      ctx.setLineDash([]);
    };
    if (n) {
      const path = () => {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const pl = piecePx(i, 56);
          if (i === 0) ctx.moveTo(pl[0].x, pl[0].y);
          for (let k = 1; k < pl.length; k++) ctx.lineTo(pl[k].x, pl[k].y);
        }
        if (contour.closed) ctx.closePath();
      };
      if (contour.closed && st.tint) { path(); ctx.fillStyle = st.tint; ctx.fill('evenodd'); }
      both(path, 2.4);
      // an arrowhead on every piece: the direction of travel
      for (let i = 0; i < n; i++) {
        const g = contour.piece(i);
        if (!(g.len > 0)) continue;
        const a = toPx(g.z(0.3));
        const b = toPx(g.z(0.3 + 1e-3));
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        if (hyp(toPx(g.z(0)), toPx(g.z(0.6))) < 26) continue;
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(ang);
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -6.5); ctx.lineTo(-6, 6.5); ctx.closePath();
        ctx.lineWidth = 2.4; ctx.strokeStyle = st.halo; ctx.stroke(); ctx.fillStyle = st.ink; ctx.fill();
        ctx.restore();
      }
    }
    // the closing cue
    if (nearClose !== null && contour.pts[nearClose]) {
      const p = toPx(contour.pts[nearClose]);
      both(() => { ctx.beginPath(); ctx.arc(p.x, p.y, snapPx, 0, TAU); }, will ? 2.6 : 1.2, will ? null : [4, 4]);
      if (will) {
        ctx.beginPath(); ctx.arc(p.x, p.y, snapPx, 0, TAU); ctx.fillStyle = st.tintStrong || st.tint || 'rgba(255,255,255,0.25)'; ctx.fill();
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const ty = p.y - snapPx - 12 < 10 ? p.y + snapPx + 12 : p.y - snapPx - 12;
        ctx.lineWidth = 3.5; ctx.strokeStyle = st.halo; ctx.lineJoin = 'round'; ctx.strokeText('let go to close', p.x, ty);
        ctx.fillStyle = st.ink; ctx.fillText('let go to close', p.x, ty);
      }
    }
    // vertices and handles
    for (const hd of handles()) {
      const p = toPx(hd.z);
      if (hd.type === 'pt') {
        const isStart = hd.j === contour.startIndex;
        if (isStart && !(n === 1 && contour.kindOf(0) === 'circle')) both(() => { ctx.beginPath(); ctx.arc(p.x, p.y, 9.5, 0, TAU); }, 1.3);
        ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, TAU);
        ctx.fillStyle = st.handle; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#fff'; ctx.stroke();
      } else if (hd.kind === 'circle') {
        ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, TAU);
        ctx.fillStyle = st.halo; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = st.handle2; ctx.stroke();
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, TAU); ctx.fillStyle = st.handle2; ctx.fill();
      } else {
        ctx.beginPath(); ctx.moveTo(p.x, p.y - 7); ctx.lineTo(p.x + 7, p.y); ctx.lineTo(p.x, p.y + 7); ctx.lineTo(p.x - 7, p.y); ctx.closePath();
        ctx.fillStyle = st.handle2; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#fff'; ctx.stroke();
      }
      if (hd.key === active) both(() => { ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, TAU); }, 1.4, [3, 3]);
    }
    if (pop) placePop();
  }

  return {
    get tool() { return tool; },
    set tool(v) { tool = NAMES[v] ? v : null; },
    get willClose() { return will; },
    get dragging() { return !!drag; },
    get active() { return active; },
    get popoverOpen() { return !!pop; },
    pointerDown, pointerMove, pointerUp, cancel,
    addByKey, nudge, cycle,
    activeLabel: () => labelOf(handles().find((x) => x.key === active)),
    activePiece() {
      const hd = handles().find((x) => x.key === active);
      if (!hd) return contour.count - 1;
      if (hd.type === 'mid') return hd.i;
      for (let i = contour.count - 1; i >= 0; i--) if (contour.piece(i).i1 === hd.j) return i;
      return 0;
    },
    clearActive() { active = null; },
    handleKeys: () => handles().map((x) => x.key),
    setActive(key) { active = key; return labelOf(handles().find((x) => x.key === key)); },
    openPopover, closePopover, sync: syncPop, draw,
    destroy() {
      closePopover();
      styleUsers -= 1;
      if (styleUsers <= 0 && styleEl) { styleEl.remove(); styleEl = null; styleUsers = 0; }
    },
  };
}
