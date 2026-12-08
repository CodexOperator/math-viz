// tools/check-turn.mjs — checks the Turn view's maths: the owner's table and the derived mixes (js/turn/embedding.js),
// the sides and the turns between them (js/turn/rotate.js). No browser needed.   node tools/check-turn.mjs [--quiet]
import { buildOne, inFocusItem } from '../js/one/items.js';
import { embed, parseHand, AXES, D, HAND } from '../js/turn/embedding.js';
import { sides, turn, project, tilt, relax, centroid, orthoErr, orthoErrM, apply, encodeToken, decodeToken, pca } from '../js/turn/rotate.js';
import { FOCUS_IDS } from '../js/data/focus.js';

const quiet = process.argv.includes('--quiet');
let n = 0;
const fails = [];
const ok = (cond, msg) => { n++; if (!cond) fails.push(msg); if (!quiet || !cond) console.log(`  ${cond ? 'ok' : 'FAIL'}  ${msg}`); };
const note = (msg) => { if (!quiet) console.log(`  note  ${msg}`); };
const TOL = 1e-9;
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const dist = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
const frameErr = (A, B) => Math.max(...A.flatMap((e, i) => e.map((x, k) => Math.abs(x - B[i][k]))));

const one = buildOne();
const E = embed(one);
const E2 = embed(buildOne());

// ---- the axes and the owner's table
{
  ok(AXES.length === D && D >= 3 && new Set(AXES.map((a) => a.id)).size === D, `${D} named axes, each id once (${AXES.map((a) => a.id).join(', ')})`);
  const rows = parseHand(HAND);
  const ids = rows.map((r) => r.id);
  ok(new Set(ids).size === ids.length, `every row of the table names a different concept (${rows.length} rows)`);
  const badId = rows.filter((r) => { const it = one.byId.get(`c-${r.id}`); return !it || it.kind !== 'concept'; });
  ok(badId.length === 0, `every row of the table names a real concept id${badId.length ? `: ${badId.map((r) => `line ${r.line} ${r.id}`).join(', ')}` : ''}`);
  const badN = rows.filter((r) => r.v.length !== D || r.v.some((x) => !Number.isFinite(x) || x < 0 || x > 1));
  ok(badN.length === 0, `every row has ${D} numbers, each from 0 to 1${badN.length ? `: ${badN.map((r) => `line ${r.line} ${r.id}`).join(', ')}` : ''}`);
  ok(rows.every((r) => r.reason.length >= 3 && !/^[\d.]+$/.test(r.reason)), 'every row ends with a reason in words');
  ok(E.large.size === rows.length, `every row of the table is a large concept on the map (${E.large.size})`);
  ok(E.large.size >= 30 && E.large.size <= 60, `between 30 and 60 large concepts (${E.large.size})`);
  ok(rows.every((r) => { const v = E.vec.get(`c-${r.id}`); return v && r.v.every((x, k) => v[k] === x); }), 'a large concept sits exactly where its row puts it');
  const atLeast10 = one.items.filter((it) => it.kind === 'concept' && one.usedBy(it.id).length >= 10).map((it) => it.id);
  const missing = atLeast10.filter((id) => !E.large.has(id));
  note(`the first draft took every concept that at least ten other items use; ${missing.length ? `not in the table now: ${missing.join(', ')}` : 'all of them are still in the table'}`);
  const dups = new Map();
  for (const r of rows) { const k = r.v.join(','); dups.set(k, [...(dups.get(k) || []), r.id]); }
  const same = [...dups.values()].filter((l) => l.length > 1);
  if (same.length) note(`rows with the same numbers (they sit on one point): ${same.map((l) => l.join(' = ')).join('; ')}`);
}

// ---- every item has a mix
for (const focus of FOCUS_IDS) {
  const mine = one.items.filter((it) => inFocusItem(it, focus));
  const bad = mine.filter((it) => { const v = E.vec.get(it.id); return !v || v.length !== D || [...v].some((x) => !Number.isFinite(x) || x < 0 || x > 1); });
  ok(bad.length === 0, `${focus}: every item on show has a finite mix in 0..1 (${mine.length} items)${bad.length ? `: ${bad.slice(0, 5).map((it) => it.id).join(', ')}` : ''}`);
}
{
  const same = one.items.every((it) => { const a = E.vec.get(it.id); const b = E2.vec.get(it.id); return a && b && a.every((x, k) => x === b[k]); });
  ok(same, 'the derived mixes are the same on a second build (deterministic)');
  // Two derived items with the very same links still land apart (the steady offset).
  let coincide = 0;
  const seen = new Map();
  for (const it of one.items) { if (E.large.has(it.id)) continue; const k = [...E.vec.get(it.id)].map((x) => x.toFixed(6)).join(','); if (seen.has(k)) coincide++; else seen.set(k, it.id); }
  ok(coincide === 0, `no two derived items sit on the same point (${coincide} pairs do)`);
  const derived = one.items.filter((it) => !E.large.has(it.id));
  const spread = (list) => { const vs = list.map((it) => [...E.vec.get(it.id)]); const m = centroid(vs); return Math.sqrt(vs.reduce((s, v) => s + dist(v, m) ** 2, 0) / vs.length); };
  note(`spread round the middle: large concepts ${spread(one.items.filter((it) => E.large.has(it.id))).toFixed(3)}, the rest ${spread(derived).toFixed(3)}`);
  const why = E.why(derived[0].id);
  ok(why && why.hand === false && Number.isFinite(why.links), 'a derived item says what it was worked out from');
}

// ---- the sides, the turns, the projection
for (const focus of FOCUS_IDS) {
  const mine = one.items.filter((it) => inFocusItem(it, focus));
  const vs = mine.map((it) => [...E.vec.get(it.id)]);
  const mean = centroid(vs);
  const S = sides(vs, AXES);
  const S2 = sides(mine.map((it) => [...E2.vec.get(it.id)]), AXES);
  ok(S.length === D + 1 && S[0].id === 'round' && S.slice(1).every((s, i) => s.id === AXES[i].id), `${focus}: ${S.length} sides: all round, then one per axis`);
  ok(S.every((s, i) => frameErr(s.frame, S2[i].frame) === 0), `${focus}: the sides are the same on a second build`);
  ok(S.every((s) => s.frame.length === 3 && orthoErr(s.frame) < TOL), `${focus}: every side is an orthonormal frame (to 1e-9)`);
  ok(S.slice(1).every((s) => s.frame[2].every((x, k) => x === (k === s.axis ? 1 : 0)) && Math.abs(s.frame[0][s.axis]) < TOL && Math.abs(s.frame[1][s.axis]) < TOL), `${focus}: at each axis's side that axis points at the reader and lies in neither screen direction`);
  {
    // All round: its plane holds at least as much spread as any other side's.
    const spreadIn = (F) => vs.reduce((s, v) => { const p = project(F, v, mean); return s + p[0] * p[0] + p[1] * p[1]; }, 0);
    const r = spreadIn(S[0].frame);
    ok(S.every((s) => spreadIn(s.frame) <= r + 1e-9), `${focus}: all round spreads the items most across the screen`);
    const top = pca(vs, 3);
    ok(top.every((e, i) => Math.abs(Math.abs(dot(e, S[0].frame[i])) - 1) < 1e-9), `${focus}: all round is the three directions of largest spread`);
  }
  // Projection at a side is the plain dot products.
  {
    let worst = 0;
    for (const s of S) for (const v of vs) { const p = project(s.frame, v, mean); for (let c = 0; c < 3; c++) { let q = 0; for (let k = 0; k < D; k++) q += s.frame[c][k] * (v[k] - mean[k]); worst = Math.max(worst, Math.abs(p[c] - q)); } }
    ok(worst < 1e-12, `${focus}: the place at a side is the dot products with its frame (worst ${worst.toExponential(1)})`);
  }
  // Every turn between two sides.
  let worstF = 0; let worstR = 0; let worstEnd = 0; let worstRigid = 0; let worstPath = 0; let worstAngle = 0; let worstStart = 0;
  const sample = vs.filter((_, i) => i % 3 === 0);
  for (const a of S) for (const b of S) {
    const T = turn(a.frame, b.frame);
    for (let i = 0; i <= 50; i++) {
      const t = i / 50;
      const M = T.rot(t);
      worstR = Math.max(worstR, orthoErrM(M));
      const F = a.frame.map((e) => apply(M, e));
      worstF = Math.max(worstF, orthoErr(F));
      if (i === 0) worstStart = Math.max(worstStart, frameErr(F, a.frame));
      if (i === 50) worstEnd = Math.max(worstEnd, frameErr(F, b.frame));
      if (i > 0 && i < 50) worstPath = Math.max(worstPath, frameErr(F, T.at(t)));
      if (i % 10 === 5 && a !== b) {
        // Rigid: the distance between any two items in the whole space is the same after the turn.
        const moved = sample.map((v) => apply(M, v.map((x, k) => x - mean[k])));
        for (let p = 0; p < sample.length; p += 2) for (let q = p + 1; q < sample.length; q += 5) worstRigid = Math.max(worstRigid, Math.abs(dist(moved[p], moved[q]) - dist(sample[p], sample[q])));
      }
    }
    worstAngle = Math.max(worstAngle, T.angle);
  }
  ok(worstR < TOL, `${focus}: the turn R(t) is a rotation at 51 times for all ${S.length ** 2} pairs of sides (worst ${worstR.toExponential(1)})`);
  ok(worstF < TOL, `${focus}: the frame on the way is orthonormal at every one of those times (worst ${worstF.toExponential(1)})`);
  ok(worstStart < TOL && worstEnd < TOL, `${focus}: R(0) leaves the first side as it is and R(1) brings it exactly to the second (worst ${Math.max(worstStart, worstEnd).toExponential(1)})`);
  ok(worstPath < TOL, `${focus}: the frame the view draws is R(t) applied to the first side (worst ${worstPath.toExponential(1)})`);
  ok(worstRigid < TOL, `${focus}: distances between items in the whole space do not change during a turn (worst ${worstRigid.toExponential(1)})`);
  note(`${focus}: the largest turn between two sides is ${((worstAngle * 180) / Math.PI).toFixed(0)}°`);
  // An even pace: the turn at t then at s is the turn at t + s (a one-parameter group).
  {
    const T = turn(S[1].frame, S[D].frame);
    const A = T.rot(0.3); const B = T.rot(0.45); const C = T.rot(0.75);
    let e = 0;
    for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) { let s = 0; for (let k = 0; k < D; k++) s += A[i][k] * B[k][j]; e = Math.max(e, Math.abs(s - C[i][j])); }
    ok(e < TOL, `${focus}: turning by 0.3 and then 0.45 is turning by 0.75 (worst ${e.toExponential(1)})`);
  }
  // A tilt by hand keeps the frame orthonormal.
  ok([-1.2, -0.4, 0.3, 1.2].every((a) => orthoErr(tilt(S[2].frame, a)) < TOL), `${focus}: a tilt keeps the frame orthonormal`);
}

// ---- the nudges at a side
{
  const boxes = Array.from({ length: 60 }, (_, i) => ({ x: (i % 7) * 3, y: Math.floor(i / 7) * 2, hw: 2, hh: 1.5, w: 1 + (i % 3) }));
  const a = relax(boxes, { iters: 40, cap: 5 }); const b = relax(boxes, { iters: 40, cap: 5 });
  ok(a.every((o, i) => o.dx === b[i].dx && o.dy === b[i].dy), 'the nudges are the same every time');
  ok(a.every((o) => Math.hypot(o.dx, o.dy) <= 5 + 1e-9), 'no box is nudged further than the cap');
  const before = overlap(boxes, boxes.map(() => ({ dx: 0, dy: 0 }))); const after = overlap(boxes, a);
  ok(after < before, `the nudges reduce the overlap (${before.toFixed(1)} to ${after.toFixed(1)})`);
}
function overlap(boxes, off) {
  let s = 0;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const A = boxes[i]; const B = boxes[j];
    const ox = A.hw + B.hw - Math.abs(A.x + off[i].dx - B.x - off[j].dx); const oy = A.hh + B.hh - Math.abs(A.y + off[i].dy - B.y - off[j].dy);
    if (ox > 0 && oy > 0) s += ox * oy;
  }
  return s;
}

// ---- the address
{
  const ids = ['round', ...AXES.map((a) => a.id)];
  const has = (id) => one.byId.has(id);
  let bad = 0;
  for (const side of ids) for (const open of [null, 'c-modulus', 'q-rev-ct-1', 'a-x-plus-a']) {
    if (open && !has(open)) continue;
    const t = encodeToken({ side, open }, ids);
    const back = decodeToken(t, ids, has);
    if (back.side !== side || back.open !== open) bad++;
    if (!/^[a-z0-9.~-]*$/.test(t)) bad++;
  }
  ok(bad === 0, 'every side, with or without an open item, survives the address and back');
  ok(encodeToken({ side: 'round', open: null }, ids) === '', "all round with nothing open is plain 'turn'");
  const junk = decodeToken('nowhere.c-nothing', ids, has);
  ok(junk.side === 'round' && junk.open === null, 'an address that names no side and no item opens all round with nothing open');
}

console.log(`check-turn: ${n - fails.length} of ${n} checks pass`);
if (fails.length) { for (const f of fails) console.log(`  FAILED: ${f}`); process.exit(1); }
