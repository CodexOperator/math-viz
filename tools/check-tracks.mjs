// tools/check-tracks.mjs — checks the Tracks tab's data (js/one/tracks.js) against the course data, a second way.
// No browser needed.   node tools/check-tracks.mjs [--quiet]
import { buildOne, inFocusItem, pathOf } from '../js/one/items.js';
import { buildTracks, trackById, stopsOf, pairsFor, progressOf, courseKey, encodeTrackToken, decodeTrackToken, ORDERS, GROUPS, FINAL_FORMATS, FINAL_MINUTES } from '../js/one/tracks.js';
import { TRICKS, PROCEDURES, list, get, resolveRef } from '../js/data/index.js';
import { BRIDGES, FOCUS_IDS, TABS, focusStations } from '../js/data/focus.js';
import { ALL_STATIONS, STATIONS } from '../js/registry.js';
import { FINAL_PLAN } from '../js/stations/all-home.js';

const quiet = process.argv.includes('--quiet');
let n = 0;
const fails = [];
const ok = (cond, msg) => { n++; if (!cond) fails.push(msg); if (!quiet || !cond) console.log(`  ${cond ? 'ok' : 'FAIL'}  ${msg}`); };
const note = (msg) => { if (!quiet) console.log(`  note  ${msg}`); };

const one = buildOne();
const problems = list('problem', 'all');
const rowOf = (itemId) => one.byId.get(itemId).row;
const review = (focusTag) => problems.filter((p) => p.source && p.source.kind === 'review' && (p.focus || []).includes(focusTag));
const isT1 = (row) => Array.isArray(row.focus) && row.focus.includes('t1');
const PREFIX = { concept: 'c', trick: 't', proc: 'p', proof: 'f', problem: 'q' };
// Everything a raw problem row cites, read from the row itself (not from the One Map's relations).
function citedBy(p) {
  const out = new Set();
  for (const c of p.concepts || []) out.add(`c-${c}`);
  for (const t of p.tricks || []) out.add(`t-${t}`);
  if (p.procedure) out.add(`p-${p.procedure}`);
  if (p.proofType) out.add(`f-${p.proofType}`);
  for (const s of p.steps || []) for (const ref of s.refs || []) { const r = resolveRef(ref); if (r.item && PREFIX[r.kind]) out.add(`${PREFIX[r.kind]}-${r.id}`); }
  return out;
}
// The problems a move's own row names: a trick's example and costumes, a procedure's example, a proof format's worked and practice.
function namedBy(moveId) {
  const row = rowOf(moveId);
  const kind = one.byId.get(moveId).kind;
  const ids = kind === 'trick' ? [row.example && row.example.problem, ...(row.costumes || []).map((c) => c.problem)] : kind === 'proc' ? [row.example] : kind === 'proof' ? [row.worked, ...(row.practice || [])] : [];
  return new Set(ids.filter(Boolean).map((id) => `q-${id}`));
}
const tied = (problemId, moveId) => citedBy(rowOf(problemId)).has(moveId) || namedBy(moveId).has(problemId);

// ---- every focus: the groups and tracks
const all = buildTracks(one, { focus: 'all' });
for (const focus of FOCUS_IDS) {
  const groups = buildTracks(one, { focus });
  const tracks = groups.flatMap((g) => g.tracks);
  const ids = tracks.map((t) => t.id);
  ok(groups.length > 0 && groups.every((g) => g.tracks.length > 0 && GROUPS.some((G) => G.id === g.id)), `${focus}: every group is a known group and holds a track (${groups.length} groups, ${tracks.length} tracks)`);
  ok(new Set(ids).size === ids.length && ids.every((id) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)), `${focus}: track ids are unique and safe in an address`);
  ok(tracks.every((t) => t.stops.length > 0 && String(t.title).trim() && typeof t.blurb === 'string' && t.group), `${focus}: no track is empty; each has a title and a group`);
  let bad = 0;
  for (const t of tracks) {
    const orders = t.orders || [''];
    for (const order of orders) for (const s of stopsOf(one, t, { order })) { const it = one.byId.get(s.item); if (!it || !inFocusItem(it, focus)) bad++; }
    if (t.head && t.stops[0].item !== t.head) bad++;
  }
  ok(bad === 0, `${focus}: every stop, in every order, is an item of the One Map and is in focus`);
  ok(tracks.some((t) => t.id === 'final'), `${focus}: the final is there`);
}
{
  const tracks = all.flatMap((g) => g.tracks);
  ok(all.map((g) => g.id).join() === GROUPS.map((g) => g.id).join(), 'whole class: every group is on show, in order');
  ok(tracks.filter((t) => t.group === 'procs').length === PROCEDURES.length, `one track for each procedure (${PROCEDURES.length})`);
  ok(tracks.filter((t) => t.group === 'proofs').length === list('proof', 'all').length, `one track for each proof format (${list('proof', 'all').length})`);
  ok(tracks.filter((t) => t.group === 'tricks').length === TRICKS.length, `one track for each trick (${TRICKS.length})`);
  note(`whole class: ${tracks.length} tracks, ${tracks.reduce((a, t) => a + t.stops.length, 0)} stops; by group: ${all.map((g) => `${g.title} ${g.tracks.length}`).join(', ')}`);
}

// ---- the source tracks keep the data's own order
{
  const idsOf = (id) => trackById(all, id).stops.map((s) => s.item).join(' ');
  ok(idsOf('rev-t1') === review('t1').map((p) => `q-${p.id}`).join(' '), `Test 1 review: the ${review('t1').length} problems in handout order`);
  ok(idsOf('rev-t2') === review('t2').map((p) => `q-${p.id}`).join(' '), `Test 2 review: the ${review('t2').length} problems in the professor's order`);
  let bad = 0; let seen = 0;
  for (const t of all.find((g) => g.id === 'homework').tracks) {
    const num = Number(t.id.slice(3));
    const ids = t.stops.map((s) => s.item);
    seen += ids.length;
    const order = ids.map((id) => problems.findIndex((p) => `q-${p.id}` === id));
    if (order.some((x, i) => x < 0 || (i && x < order[i - 1])) || ids.some((id) => rowOf(id).source.kind !== 'hw')) bad++;
    if (ids.some((id) => { const p = rowOf(id); const m = /HW(\d+)/.exec(p.source.label || ''); const own = p.hw || (m ? Number(m[1]) : 0); return own && own !== num; })) bad++;
  }
  ok(bad === 0 && seen === problems.filter((p) => p.source.kind === 'hw').length, `homework: every assigned problem is in its own set, in the data's order (${seen})`);
  const prac = ['prac-t1', 'prac-t2'].flatMap((id) => trackById(all, id).stops.map((s) => s.item));
  ok(prac.length === problems.filter((p) => p.source.kind === 'practice').length && prac.every((id) => rowOf(id).source.kind === 'practice'), `practice: every practice problem is in a track (${prac.length})`);
}

// ---- a move's track: the move, then problems its rows really link to it
{
  let bad = 0; let stops = 0; let firstOk = 0; let withFirst = 0;
  for (const g of all.filter((x) => ['procs', 'proofs', 'tricks'].includes(x.id))) for (const t of g.tracks) {
    const rest = t.stops.slice(1);
    stops += rest.length;
    for (const s of rest) if (one.byId.get(s.item).kind !== 'problem' || !tied(s.item, t.head)) bad++;
    if (new Set(t.stops.map((s) => s.item)).size !== t.stops.length) bad++;
    const row = rowOf(t.head);
    const own = one.byId.get(t.head).kind === 'trick' ? row.example && row.example.problem : one.byId.get(t.head).kind === 'proc' ? row.example : row.worked;
    if (own && one.byId.has(`q-${own}`)) { withFirst++; if (rest[0] && rest[0].item === `q-${own}`) firstOk++; }
  }
  ok(bad === 0, `procedures, proof formats, tricks: every problem stop is linked to its move in the rows themselves (${stops} stops)`);
  ok(firstOk === withFirst, `the row's own worked example comes first (${firstOk} of ${withFirst})`);
}

// ---- the drills
{
  const drill = trackById(all, 'tricks');
  ok(drill.stops.map((s) => s.item).join() === TRICKS.map((t) => `t-${t.id}`).join(), `the tricks drill is the ${TRICKS.length} tricks in their own order`);
  const br = trackById(all, 'bridges');
  let bad = 0;
  for (let i = 0; i < br.stops.length; i += 2) {
    const a = br.stops[i]; const z = br.stops[i + 1];
    const b = BRIDGES.find((x) => `${x.from}>${x.to}` === a.bridge);
    if (!b || !z || z.bridge !== a.bridge || rowOf(a.item).place !== b.from || rowOf(z.item).place !== b.to || !a.why.includes(b.why) || !z.why.includes(b.why) || !isT1(rowOf(a.item))) bad++;
  }
  ok(bad === 0 && br.stops.length === 2 * BRIDGES.length, `the bridges: ${BRIDGES.length} bridges, each a Test 1 end at its start place and a Test 2 end at its end place, with the bridge's own words`);
}

// ---- the final
{
  const fin = trackById(all, 'final');
  const t1Order = stopsOf(one, fin, { order: 't1' });
  const halves = { t1: t1Order.filter((s) => s.half === 't1'), t2: t1Order.filter((s) => s.half === 't2'), memory: t1Order.filter((s) => s.half === 'memory') };
  const want = [...review('t1'), ...review('t2')].map((p) => `q-${p.id}`);
  const got = t1Order.filter((s) => one.byId.get(s.item).kind === 'problem').map((s) => s.item);
  ok(got.length === want.length && new Set(got).size === got.length && want.every((id) => got.includes(id)), `the final holds every review problem of both tests exactly once (${review('t1').length} + ${review('t2').length})`);
  ok(t1Order.indexOf(halves.t2[0]) === halves.t1.length && t1Order.indexOf(halves.memory[0]) === halves.t1.length + halves.t2.length, '"Test 1 first": the Test 1 half, then the Test 2 half, then what is said from memory');
  // Course order a second way: the chapter. A Test 1 review problem's chapter is its station's; a Test 2 one's is its section's.
  const chapter = (id) => { const p = rowOf(id); if (p.t1) { const st = STATIONS.find((s) => s.id === p.place); return st ? st.chapter : NaN; } return Number(String(p.source.section || '').split('.')[0]); };
  const mono = (list, f) => list.every((s, i) => !i || f(s.item) >= f(list[i - 1].item));
  ok(mono(halves.t1, (id) => courseKey(one, id)) && mono(halves.t2, (id) => courseKey(one, id)), 'each half is in course order by the map’s own key');
  ok(mono(halves.t1, chapter) && mono(halves.t2, chapter) && halves.t1.every((s) => chapter(s.item) >= 1 && chapter(s.item) <= 3) && halves.t2.every((s) => chapter(s.item) >= 4 && chapter(s.item) <= 6), 'and by chapter, read from the stations and the section numbers: 1 to 3, then 4 to 6');
  ok(halves.memory.map((s) => s.item).join() === [...TRICKS.map((t) => `t-${t.id}`), ...FINAL_FORMATS.map((id) => `f-${id}`)].join(), 'from memory: the tricks, then the proof formats the old plan names');
  const t2Order = stopsOf(one, fin, { order: 't2' });
  ok(t2Order.length === t1Order.length && t2Order[0].half === 't2' && t2Order.map((s) => s.item).sort().join() === t1Order.map((s) => s.item).sort().join() && mono(t2Order.filter((s) => s.half === 't2'), chapter) && mono(t2Order.filter((s) => s.half === 't1'), chapter), '"Test 2 first" holds the same stops, the Test 2 half first, each half still in course order');
  const ticked = new Set(got.filter((_, i) => i % 3 === 0));
  const fresh = stopsOf(one, fin, { order: 'new', isTicked: (it) => ticked.has(it.id) });
  ok(fresh.every((s) => !ticked.has(s.item)) && fresh.length === t1Order.length - ticked.size && stopsOf(one, fin, { order: 'new' }).length === t1Order.length, '"Not ticked yet" drops the ticked problems and nothing else');
  const prog = progressOf(one, t1Order, (it) => ticked.has(it.id));
  ok(prog.of === want.length && prog.done === ticked.size, 'progress counts the problems once each');
  const pair = stopsOf(one, fin, { order: 'pair' });
  ok(pair.map((s) => s.item).join() === halves.t2.map((s) => s.item).join() && pair.every((s) => Array.isArray(s.pairs)), `"Side by side" is the ${halves.t2.length} Test 2 review problems in course order, each with its pairs`);
  ok(fin.orders.join() === ORDERS.map((o) => o.id).join() && stopsOf(one, fin, { order: 'nonsense' }).length === t1Order.length, 'the final offers the four orders; a wrong order falls back to the first');
  // The old plan: the minutes and the proof formats it names.
  const minutes = (i) => Number((/\((\d+) min\)/.exec(FINAL_PLAN[i].text) || [])[1]);
  ok(FINAL_MINUTES === minutes(1) + minutes(2) + minutes(4) + minutes(5), `the final's minutes are the old plan's for the same parts (${FINAL_MINUTES})`);
  ok(FINAL_FORMATS.every((id) => get('proof', id)) && FINAL_FORMATS.length === 7, 'the proof formats the old plan names all exist');
  const chips = new Set(FINAL_PLAN.flatMap((st) => st.chips.map((c) => c[0])));
  ok(fin.links.every((l) => l.route === 'home' || chips.has(l.route)) && fin.links.every((l) => l.route === 'home' || ALL_STATIONS.some((s) => l.route === s.id || l.route.startsWith(`${s.id}-`))), 'its links are pages the old plan pointed at');
  const single = trackById(buildTracks(one, { focus: 't2' }), 'final');
  ok(single.orders.join() === 't2,new' && single.stops.every((s) => s.half !== 't1'), 'in the Test 2 focus the final is the Test 2 half, with two orders');
}

// ---- pairsFor: every candidate rechecked from the raw rows and the bridges
{
  const kinds = { easier: 0, bridge: 0, idea: 0, setup: 0 };
  const have = { easier: 0, bridge: 0, idea: 0, setup: 0, none: 0 };
  let bad = 0; let total = 0;
  const badWhy = [];
  for (const p of review('t2')) {
    const id = `q-${p.id}`;
    const cited = citedBy(p);
    const pairs = pairsFor(one, id);
    if (!pairs.length) have.none++;
    for (const k of Object.keys(kinds)) if (pairs.some((x) => x.kind === k)) have[k]++;
    for (const c of pairs) {
      total++; kinds[c.kind]++;
      const it = one.byId.get(c.item);
      let good = !!it && typeof c.because === 'string' && c.because.length > 10;
      if (good && c.kind === 'idea') good = it.kind === 'concept' && isT1(it.row) && cited.has(c.item) && c.steps.every((k) => (p.steps[k - 1].refs || []).some((ref) => { const r = resolveRef(ref); return r.item && `${PREFIX[r.kind]}-${r.id}` === c.item; }));
      if (good && c.kind === 'bridge') { const b = BRIDGES.find((x) => x.from === c.from && x.to === c.to); good = !!b && p.place === b.to && it.row.place === b.from && isT1(it.row) && c.because.includes(b.why); }
      if (good && c.kind === 'easier') good = it.kind === 'problem' && isT1(it.row) && c.shared.length > 0 && c.shared.every((s) => tied(id, s) && tied(c.item, s));
      if (good && c.kind === 'setup') {
        const first = (p.steps[0].refs || []).map((ref) => resolveRef(ref)).filter((r) => r.item && PREFIX[r.kind]).map((r) => `${PREFIX[r.kind]}-${r.id}`).find((x) => x !== id && one.byId.has(x));
        good = first === c.item && pathOf(one, id).steps[0].at === c.item;
      }
      if (!good) { bad++; badWhy.push(`${id} ${c.kind} ${c.item}`); }
    }
  }
  ok(bad === 0, `every pair is backed by the raw rows or a bridge (${total} candidates for ${review('t2').length} problems)${bad ? `: ${badWhy.slice(0, 5).join('; ')}` : ''}`);
  ok(pairsFor(one, `q-${review('t1')[0].id}`).length === 0 && pairsFor(one, 'q-not-there').length === 0 && pairsFor(one, 'c-euler').length === 0, 'a Test 1 problem, a wrong id and an idea get no pairs');
  let all2 = 0; let bad2 = 0;
  for (const p of problems.filter((x) => !isT1(x))) for (const c of pairsFor(one, `q-${p.id}`)) { all2++; if (!one.byId.has(c.item) || (c.kind !== 'setup' && !isT1(one.byId.get(c.item).row))) bad2++; }
  ok(bad2 === 0, `for every Test 2 problem, each partner but the first step is Test 1 material (${all2} candidates)`);
  console.log(`  pairs  of ${review('t2').length} Test 2 review problems: ${have.easier} have a Test 1 problem with the same idea, ${have.bridge} a bridge, ${have.idea} a Test 1 idea, ${have.setup} a first step, ${have.none} none`);
}

// ---- the address
{
  let bad = 0; let tried = 0;
  for (const focus of ['all', 't2', 't1']) {
    const groups = buildTracks(one, { focus });
    for (const t of groups.flatMap((g) => g.tracks)) for (const order of t.orders || ['']) {
      const len = stopsOf(one, t, { order }).length;
      for (const stop of [0, 1, len]) {
        tried++;
        const tok = encodeTrackToken({ track: t.id, order, stop });
        const d = decodeTrackToken(tok, groups);
        if (d.track !== t.id || d.order !== order || d.stop !== stop || !/^[A-Za-z0-9._~-]+$/.test(`tracks-${tok}`) || `tracks-${tok}`.length > 120) bad++;
      }
    }
  }
  ok(bad === 0, `every track, order and stop survives the address (${tried} tokens)`);
  ok(encodeTrackToken({}) === '' && decodeTrackToken('', all).track === null && decodeTrackToken('nonsense~zz.9', all).track === null, 'nothing open is the plain address; a wrong token opens nothing');
  const d = decodeTrackToken('final~zz.4', all);
  ok(d.track === 'final' && d.order === 't1' && d.stop === 4 && decodeTrackToken('rev-t2~pair.2', all).order === '', 'a wrong order falls back; a track with one order ignores it');
  ok(encodeTrackToken({ track: 'final', order: 'pair', stop: 3 }) === 'final~pair.3', 'the final in Side by side at stop 3 is tracks-final~pair.3');
}

// ---- the station is registered and is a tab
{
  const st = ALL_STATIONS.find((s) => s.id === 'tracks');
  ok(!!st && st.module === './stations/tracks.js' && st.bare === true, 'the station "tracks" is in the registry, as a bare station');
  ok(TABS.some((t) => t.route === 'tracks') && FOCUS_IDS.every((f) => focusStations(f).includes('tracks')), 'it is a tab and on the menu of every focus');
}

console.log(`check-tracks: ${n - fails.length} of ${n} checks pass`);
if (fails.length) { for (const f of fails) console.log(`  FAILED: ${f}`); process.exit(1); }
