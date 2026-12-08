// js/morph/beats.js — beats: one algebraic act at a time. Pure: no DOM. Used by the player and by tools/check-morphs.mjs.
//
// A step of a morph keeps its number (links, the One Map and the algebra map name steps by number). A step may hold
// beats: lines that come BEFORE the step's own line, each one act. The player walks them in order, then the step's
// own line is the last beat of the step.
//   step = { tex, say, act, focus, from, cancel, eq, le, v, ..., beats: [beat, ...] }
//   beat = { tex, act, focus, from, cancel, stale, eq, le, v, at, tol, pair }
//     act    the act in at most about eight plain words: "Call z² by the name u"
//     focus  the keys of the piece the act works on. Each must be a «key:» of the line before or of this line.
//            Every token that changes must sit inside a focus key. The player lights the focus (the rest dims)
//            for a moment before anything moves.
//     stale  keys of THIS line that no longer agree with the rest (after naming a part, before fixing what it
//            touches). The player marks them in a quiet warning style. The checker skips the numeric check of a line
//            with stale keys and checks the next line without them against the last line without them.
//     v      a calculator expression for the value of the line (js/morph/calc.js). Each line's v must equal the v
//            of the last consistent line before it in the same step (and the step before), unless vnew is set.
//     pair   the one act is done in two places at once (both sides, top and bottom, two terms that cancel).
//     every  the one act is a substitution made at every place it applies (z = 2 in three places, both rows).
//     look   the line does not change: the beat only points at a piece.
//     fresh  the beat writes the next fact as a new line (an equation that is not a rewrite of the line before).
// A values track (sub.steps) gives, for a step with beats, an array: one line per beat and the step's own line last.
//
// frames(morph, numLines?) flattens all of this into the list the player walks:
//   { si, bi, nb, tex, act, focus, stale, spec, say, beat }   si step index, bi beat index in the step, nb beats in it

const SKIP = new Set(['\\,', '\\;', '\\:', '\\!', '\\quad', '\\qquad', '\\left', '\\right', '\\big', '\\Big', '\\bigl', '\\bigr', '\\Bigl', '\\Bigr', '\\displaystyle', '\\ ', '~']);

const LAYOUT = new Set(['{', '}', '&', '\\\\']);

// The tokens of a tagged line, each with the keys that hold it: [{ t, keys: [outer, ..., inner] }].
// braces: false drops TeX's grouping braces, which only say where a group ends (used for the diff, so that a group
// that grows does not count its closing brace as a second change), and the & and \\ of an aligned block, which only
// say where a piece sits.
export function tokens(src, { braces = true } = {}) {
  const s = String(src == null ? '' : src);
  const out = [];
  const stack = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '«') {
      const j = s.indexOf(':', i);
      stack.push(s.slice(i + 1, j) === '=' ? 'eq' : s.slice(i + 1, j));
      i = j;
      continue;
    }
    if (c === '»') { stack.pop(); continue; }
    if (/\s/.test(c)) continue;
    let t = c;
    if (c === '\\') {
      const m = /^\\(?:[A-Za-z]+|.)/.exec(s.slice(i));
      t = m ? m[0] : c;
      i += t.length - 1;
    }
    if (SKIP.has(t) || (!braces && LAYOUT.has(t))) continue;
    out.push({ t, keys: stack.slice() });
  }
  return out;
}

// Longest common subsequence of two token lists. Returns the matched index pairs in order.
function lcs(a, b) {
  const n = a.length;
  const m = b.length;
  // Score: 64 per matched token, plus 1 when the two tokens sit in the same innermost key. So the most tokens are
  // matched first, and among the longest matchings the one that keeps tokens in their own pieces wins (a cancelled
  // "- cd\,i" is not matched against the "- d^2" of the next piece).
  const W = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  const gain = (i, j) => (a[i].t !== b[j].t ? -1 : 64 + (a[i].keys[a[i].keys.length - 1] === b[j].keys[b[j].keys.length - 1] ? 1 : 0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const g = gain(i, j);
      W[i][j] = Math.max(W[i + 1][j], W[i][j + 1], g < 0 ? 0 : W[i + 1][j + 1] + g);
    }
  }
  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const g = gain(i, j);
    if (g >= 0 && W[i][j] === W[i + 1][j + 1] + g) { pairs.push([i, j]); i++; j++; } else if (W[i + 1][j] >= W[i][j + 1]) i++; else j++;
  }
  return pairs;
}

// What changes from line A to line B.
//   hunks: [{ del: [token indices of A], ins: [token indices of B] }], after joining hunks that are only
//          GAP matched tokens apart (so "r e^{-it} i r e^{it}" -> "i r^2" is one region, not five)
//   regions: hunks.length
export const GAP = 2;
export function diff(texA, texB) {
  const a = tokens(texA, { braces: false });
  const b = tokens(texB, { braces: false });
  const pairs = lcs(a, b);
  const raw = [];
  let pi = 0;
  let pj = 0;
  for (const [i, j] of [...pairs, [a.length, b.length]]) {
    if (i > pi || j > pj) raw.push({ del: range(pi, i), ins: range(pj, j), at: [pi, pj] });
    pi = i + 1;
    pj = j + 1;
  }
  // Join hunks separated by at most GAP matched tokens.
  const hunks = [];
  for (const hk of raw) {
    const prev = hunks[hunks.length - 1];
    if (prev) {
      const endA = prev.del.length ? prev.del[prev.del.length - 1] + 1 : prev.at[0];
      const endB = prev.ins.length ? prev.ins[prev.ins.length - 1] + 1 : prev.at[1];
      if (hk.at[0] - endA <= GAP && hk.at[1] - endB <= GAP) {
        prev.del.push(...range(endA, hk.at[0]), ...hk.del);
        prev.ins.push(...range(endB, hk.at[1]), ...hk.ins);
        continue;
      }
    }
    hunks.push({ del: hk.del.slice(), ins: hk.ins.slice(), at: hk.at });
  }
  return { a, b, hunks, regions: hunks.length, changed: hunks.reduce((s, h) => s + h.del.length + h.ins.length, 0) };
}
function range(lo, hi) { const r = []; for (let k = lo; k < hi; k++) r.push(k); return r; }

// Keys of a line (in order, without repeats).
export function keysOf(tex) {
  const out = [];
  const re = /«([^:«»]*):/g;
  let m;
  while ((m = re.exec(String(tex || '')))) out.push(m[1] === '=' ? 'eq' : m[1]);
  return out;
}
// The inner TeX of each key of a line: { key: 'tex' }.
export function piecesOf(tex) {
  const s = String(tex || '');
  const out = {};
  const open = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '«') { const j = s.indexOf(':', i); open.push({ k: s.slice(i + 1, j) === '=' ? 'eq' : s.slice(i + 1, j), at: j + 1 }); i = j; }
    else if (s[i] === '»') { const o = open.pop(); if (o && !(o.k in out)) out[o.k] = s.slice(o.at, i).replace(/«[^:«»]*:|»/g, ''); }
  }
  return out;
}
// The keys whose piece is new or different in B, and the keys of A that are gone: the default focus of a move.
export function changedKeys(texA, texB) {
  const A = piecesOf(texA);
  const B = piecesOf(texB);
  const norm = (x) => String(x).replace(/\s+/g, '');
  const now = Object.keys(B).filter((k) => !(k in A) || norm(A[k]) !== norm(B[k]));
  const gone = Object.keys(A).filter((k) => !(k in B));
  return { now, gone };
}

// Does every changed token sit inside a focus key? Returns null when it does, else a short reason.
export function focusCovers(texA, texB, focus) {
  const f = new Set([].concat(focus || []).map((k) => (k === '=' ? 'eq' : k)));
  const d = diff(texA, texB);
  const inF = (tok) => tok.keys.some((k) => f.has(k));
  for (const hk of d.hunks) {
    const outA = hk.del.filter((i) => !inF(d.a[i]));
    const outB = hk.ins.filter((j) => !inF(d.b[j]));
    if (outA.length || outB.length) {
      const show = (list, side) => list.map((i) => side[i].t).join(' ').slice(0, 40);
      return `changes outside the focus: ${outA.length ? `"${show(outA, d.a)}" leaves` : ''}${outA.length && outB.length ? ', ' : ''}${outB.length ? `"${show(outB, d.b)}" arrives` : ''}`;
    }
  }
  return null;
}

// One frame per line the player shows. numLines: the values track's lines (sub.steps output) or null.
export function frames(morph, numLines = null) {
  const out = [];
  morph.steps.forEach((st, si) => {
    const beats = st.beats || [];
    const nb = beats.length + 1;
    const num = numLines ? numLines[si] : null;
    const numAt = (bi) => (Array.isArray(num) ? num[bi] : bi === nb - 1 ? num : null);
    beats.forEach((bt, bi) => out.push({ si, bi, nb, tex: numAt(bi) || bt.tex, sym: bt.tex, act: bt.act || '', focus: [].concat(bt.focus || []), stale: [].concat(bt.stale || []), spec: bt, say: st.say || '', beat: bt }));
    out.push({ si, bi: nb - 1, nb, tex: numAt(nb - 1) || st.tex, sym: st.tex, act: st.act || '', focus: [].concat(st.focus || []), stale: [].concat(st.stale || []), spec: st, say: st.say || '', beat: st });
  });
  return out;
}

// A short label for a frame that has none of its own: the bold lead-in of the step's sentence, or nothing.
export function fallbackAct(say) {
  const m = /\*\*([^*]{2,60})\*\*/.exec(String(say || ''));
  return m ? m[1].replace(/[.:]\s*$/, '') : '';
}

// The number of separate focus regions a move changes: change regions (diff) that fall inside the same focus key are
// one region (integrating ∫ ... du into [ ... ] touches the front and the back of one piece: one region). Regions are
// joined when one change touches two focus keys. Changes outside every focus key count one region each.
export function focusRegions(texA, texB, focus) {
  const f = new Set([].concat(focus || []).map((k) => (k === '=' ? 'eq' : k)));
  const d = diff(texA, texB);
  const parent = new Map();
  const find = (x) => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  const join = (x, y) => { const a = find(x); const b = find(y); if (a !== b) parent.set(a, b); };
  const outer = (tok) => tok.keys.find((k) => f.has(k));
  // A focus key inside another focus key is part of the same piece.
  for (const tok of [...d.a, ...d.b]) {
    const ks = tok.keys.filter((k) => f.has(k));
    ks.forEach((k) => { if (!parent.has(k)) parent.set(k, k); });
    for (let i = 1; i < ks.length; i++) join(ks[0], ks[i]);
  }
  d.hunks.forEach((hk, n) => {
    const id = `#${n}`;
    parent.set(id, id);
    for (const tok of [...hk.del.map((i) => d.a[i]), ...hk.ins.map((j) => d.b[j])]) {
      const k = outer(tok);
      if (!k) continue;
      if (!parent.has(k)) parent.set(k, k);
      join(id, k);
    }
  });
  return new Set(d.hunks.map((_, n) => find(`#${n}`))).size;
}
