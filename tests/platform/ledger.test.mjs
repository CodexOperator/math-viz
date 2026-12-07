// Ledger: fixed cases, then random interleavings that must keep every invariant.

import { FakeD1, SMALL_MONEY, interleave, rng, test, runAll, eq, ok, rejects } from './fakes.mjs';
import { cfg } from '../../functions/_lib/config.js';
import * as L from '../../functions/_lib/ledger.js';

const DAY = 86400;
const T0 = 1_800_000_000;
const c = cfg(SMALL_MONEY);
const CENT = c.microPerCent;

let seqNo = 0;
function mkUser(db, id, { at = T0 - 100 * DAY, ip = `ip-${id}`, referredBy = null, frozen = null, provider = 'google' } = {}) {
  db.q('INSERT INTO users (id, code, display_name, created_at, referred_by, signup_ip_hash, frozen) VALUES (?, ?, ?, ?, ?, ?, ?)', id, `CODE${id}`.toUpperCase(), id, at, referredBy, ip, frozen);
  db.q('INSERT INTO identities (provider, subject, user_id, display, created_at) VALUES (?, ?, ?, ?, ?)', provider, `sub-${id}`, id, id, at);
  if (referredBy) db.q('INSERT INTO referrals (referee_id, referrer_id, state, created_at) VALUES (?, ?, ?, ?)', id, referredBy, 'pending', at);
}
function mkPurchase(db, userId, cents, { card = null, pi = null, ip = null } = {}) {
  seqNo += 1;
  const id = `p${seqNo}`;
  db.q('INSERT INTO purchases (id, user_id, amount_cents, currency, credits, payment_intent, card_hash, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id, userId, cents, 'usd', cents * CENT, pi || `pi_${id}`, card || `card-${id}`, ip, T0);
  return id;
}
async function buy(db, userId, cents, now = T0, opts) {
  const id = mkPurchase(db, userId, cents, opts);
  await L.creditPurchase(db, c, id, now);
  return id;
}
async function clean(db) { eq(await L.verifyLedger(db), [], 'ledger invariants'); }
const bal = (db, u, now = T0) => L.getBalances(db, u, now);

test('a purchase issues pending credits and is idempotent', async () => {
  const db = new FakeD1(); mkUser(db, 'a');
  const id = await buy(db, 'a', 1000);
  const again = await L.creditPurchase(db, c, id, T0 + 5);
  ok(again.duplicate, 'second fulfilment is a no-op');
  const b = await bal(db, 'a');
  eq([b.available, b.pending, b.giftable], [1000 * CENT, 1000 * CENT, 0]);
  const later = await bal(db, 'a', T0 + c.clearingSec + 1);
  eq([later.pending, later.giftable], [0, 1000 * CENT]);
  await clean(db);
});

test('hold then capture charges the actual cost and releases the rest', async () => {
  const db = new FakeD1(); mkUser(db, 'a'); await buy(db, 'a', 1000);
  const h = await L.placeHold(db, { userId: 'a', amount: 300 * CENT, idem: 'r1', now: T0 });
  eq((await bal(db, 'a')).available, 700 * CENT);
  eq((await bal(db, 'a')).held, 300 * CENT);
  const cap = await L.captureHold(db, { holdId: h.holdId, actual: 120 * CENT, now: T0 + 1 });
  eq([cap.captured, cap.released], [120 * CENT, 180 * CENT]);
  eq((await bal(db, 'a')).available, 880 * CENT);
  ok((await L.captureHold(db, { holdId: h.holdId, actual: 300 * CENT, now: T0 + 2 })).duplicate, 'a second capture changes nothing');
  eq((await bal(db, 'a')).available, 880 * CENT);
  const same = await L.placeHold(db, { userId: 'a', amount: 300 * CENT, idem: 'r1', now: T0 + 3 });
  ok(same.duplicate && same.holdId === h.holdId, 'the same idempotency key returns the same hold');
  await clean(db);
});

test('a capture can never exceed its hold, and a hold can never exceed the balance', async () => {
  const db = new FakeD1(); mkUser(db, 'a'); await buy(db, 'a', 500);
  await rejects(() => L.placeHold(db, { userId: 'a', amount: 501 * CENT, idem: 'x', now: T0 }), 'insufficient');
  const h = await L.placeHold(db, { userId: 'a', amount: 100 * CENT, idem: 'y', now: T0 });
  const cap = await L.captureHold(db, { holdId: h.holdId, actual: 150 * CENT, now: T0 });
  eq([cap.captured, cap.short], [100 * CENT, 50 * CENT]);
  eq((await bal(db, 'a')).available, 400 * CENT);
  await clean(db);
});

test('expired holds are released by the sweep', async () => {
  const db = new FakeD1(); mkUser(db, 'a'); await buy(db, 'a', 500);
  await L.placeHold(db, { userId: 'a', amount: 200 * CENT, idem: 'z', now: T0, ttlSec: 60 });
  eq(await L.sweepExpiredHolds(db, T0 + 30), 0);
  eq(await L.sweepExpiredHolds(db, T0 + 61), 1);
  eq((await bal(db, 'a')).available, 500 * CENT);
  await clean(db);
});

test('pending credits cannot be gifted; cleared purchased credits can', async () => {
  const db = new FakeD1(); mkUser(db, 'a'); mkUser(db, 'b'); await buy(db, 'a', 2000);
  await rejects(() => L.gift(db, c, { fromId: 'a', toCode: 'CODEB', amount: 500 * CENT, idem: 'g1', now: T0 + DAY }), 'not_giftable');
  const now = T0 + c.clearingSec + 1;
  await L.gift(db, c, { fromId: 'a', toCode: 'codeb', amount: 500 * CENT, idem: 'g1', now });
  eq((await bal(db, 'a', now)).available, 1500 * CENT);
  const b = await bal(db, 'b', now);
  eq([b.available, b.giftable, b.bonus], [500 * CENT, 0, 500 * CENT]);
  ok((await L.gift(db, c, { fromId: 'a', toCode: 'CODEB', amount: 500 * CENT, idem: 'g1', now })).duplicate, 'a repeated gift request is not sent twice');
  eq((await bal(db, 'b', now)).available, 500 * CENT);
  await clean(db);
});

test('gifted credits cannot be gifted on, and bounty credits cannot be gifted', async () => {
  const db = new FakeD1(); mkUser(db, 'a'); mkUser(db, 'b'); mkUser(db, 'x');
  await buy(db, 'a', 2000);
  const now = T0 + c.clearingSec + 1;
  await L.gift(db, c, { fromId: 'a', toCode: 'CODEB', amount: 1000 * CENT, idem: 'g', now });
  await rejects(() => L.gift(db, c, { fromId: 'b', toCode: 'CODEX', amount: 500 * CENT, idem: 'g2', now: now + 40 * DAY }), 'not_giftable');
  await L.adjust(db, { userId: 'x', amount: 900 * CENT, reason: 'test grant', admin: 'ops', idem: 'adj1', now });
  await rejects(() => L.gift(db, c, { fromId: 'x', toCode: 'CODEA', amount: 500 * CENT, idem: 'g3', now: now + 40 * DAY }), 'not_giftable');
  await clean(db);
});

test('gift rules: caps, self, new accounts, frozen accounts, wallet-only recipients', async () => {
  const db = new FakeD1();
  mkUser(db, 'a'); mkUser(db, 'b'); mkUser(db, 'new', { at: T0 + c.clearingSec }); mkUser(db, 'fz', { frozen: 'dispute' }); mkUser(db, 'w', { provider: 'ethereum' });
  await buy(db, 'a', 20000);
  const now = T0 + c.clearingSec + DAY;
  const g = (to, cents, idem, t = now) => L.gift(db, c, { fromId: 'a', toCode: to, amount: cents * CENT, idem, now: t });
  await rejects(() => g('CODEA', 500, '1'), 'self');
  await rejects(() => g('NOPE', 500, '2'), 'no_recipient');
  await rejects(() => g('CODENEW', 500, '3'), 'recipient_too_new');
  await rejects(() => g('CODEFZ', 500, '4'), 'recipient_unavailable');
  await rejects(() => g('CODEW', 500, '5'), 'recipient_unavailable');
  await rejects(() => g('CODEB', 50, '6'), 'too_small');
  await rejects(() => g('CODEB', 2001, '7'), 'gift_cap');
  await g('CODEB', 1500, '8');
  await rejects(() => g('CODEB', 600, '9'), 'gift_cap');
  for (let d = 1; d <= 4; d += 1) await g('CODEB', 2000, `d${d}`, now + d * DAY + 10);
  await rejects(() => g('CODEB', 1000, 'm', now + 6 * DAY), 'gift_cap');   // 9500 sent in 30 days, cap 10000
  db.q("UPDATE users SET frozen = 'dispute' WHERE id = 'a'");
  await rejects(() => g('CODEB', 100, 'f', now + 7 * DAY), 'frozen');
  await clean(db);
});

test('a refund takes back the unspent part; spending first leaves a debt', async () => {
  const db = new FakeD1(); mkUser(db, 'a');
  const p = await buy(db, 'a', 1000);
  const h = await L.placeHold(db, { userId: 'a', amount: 800 * CENT, idem: 's', now: T0 });
  await L.captureHold(db, { holdId: h.holdId, actual: 800 * CENT, now: T0 });
  const r = await L.clawback(db, { purchaseId: p, kind: 'refund', target: 1000 * CENT, now: T0 + 10 });
  eq([r.delta, r.debt], [1000 * CENT, 800 * CENT]);
  const b = await bal(db, 'a');
  eq([b.available, b.debt], [0, 800 * CENT]);
  await rejects(() => L.placeHold(db, { userId: 'a', amount: CENT, idem: 's2', now: T0 + 11 }), 'debt');
  eq((await L.clawback(db, { purchaseId: p, kind: 'refund', target: 1000 * CENT, now: T0 + 12 })).duplicate, true);
  // the next purchase pays the debt first
  await buy(db, 'a', 1000, T0 + 20);
  const after = await bal(db, 'a', T0 + 20);
  eq([after.available, after.debt], [200 * CENT, 0]);
  await clean(db);
});

test('partial refunds are cumulative and proportional', async () => {
  const db = new FakeD1(); mkUser(db, 'a');
  const p = await buy(db, 'a', 1000);
  await L.clawback(db, { purchaseId: p, kind: 'refund', target: 250 * CENT, now: T0 });
  await L.clawback(db, { purchaseId: p, kind: 'refund', target: 250 * CENT, now: T0 });
  eq((await bal(db, 'a')).available, 750 * CENT);
  await L.clawback(db, { purchaseId: p, kind: 'refund', target: 600 * CENT, now: T0 });
  eq((await bal(db, 'a')).available, 400 * CENT);
  await L.clawback(db, { purchaseId: p, kind: 'refund', target: 5000 * CENT, now: T0 });   // never more than was bought
  eq((await bal(db, 'a')).available, 0);
  eq((await bal(db, 'a')).debt, 0);
  await clean(db);
});

test('a dispute follows credits into gifts, and winning it gives the buyer the credits back', async () => {
  const db = new FakeD1(); mkUser(db, 'a'); mkUser(db, 'b');
  const p = await buy(db, 'a', 2000);
  const now = T0 + c.clearingSec + 1;
  await L.gift(db, c, { fromId: 'a', toCode: 'CODEB', amount: 1500 * CENT, idem: 'g', now });
  const hb = await L.placeHold(db, { userId: 'b', amount: 400 * CENT, idem: 'b1', now });
  await L.captureHold(db, { holdId: hb.holdId, actual: 400 * CENT, now });
  const d = await L.clawback(db, { purchaseId: p, kind: 'dispute', target: 2000 * CENT, now: now + 5 });
  eq([d.delta, d.fromGifts, d.debt], [2000 * CENT, 1100 * CENT, 400 * CENT]);
  eq((await bal(db, 'b', now + 5)).available, 0);
  eq((await bal(db, 'a', now + 5)).debt, 400 * CENT);
  const r = await L.restoreDispute(db, p, now + 50);
  eq(r.restored, 2000 * CENT);
  const a = await bal(db, 'a', now + 50);
  eq([a.available, a.debt], [1600 * CENT, 0]);
  ok((await L.restoreDispute(db, p, now + 60)).duplicate, 'restore happens once');
  await clean(db);
});

test('bounty: paid once, only after clearing, in credits that cannot be gifted', async () => {
  const db = new FakeD1(); mkUser(db, 'ref'); mkUser(db, 'kid', { referredBy: 'ref' });
  await buy(db, 'kid', 501);
  eq((await L.payBounty(db, c, 'kid', T0 + DAY)).wait, 'clearing');
  const now = T0 + c.clearingSec + 1;
  const paid = await L.payBounty(db, c, 'kid', now);
  eq([paid.paid, paid.amount], [true, 500 * CENT]);
  eq((await L.payBounty(db, c, 'kid', now + 1)).paid, false);
  await buy(db, 'kid', 5000, now + 2);                       // later purchases earn nothing more
  eq((await L.settleBounties(db, c, now + 60 * DAY)).length, 0);
  const b = await bal(db, 'ref', now + 60 * DAY);
  eq([b.available, b.giftable, b.bonus], [500 * CENT, 0, 500 * CENT]);
  eq(db.q("SELECT COUNT(*) AS n FROM journal WHERE kind = 'bounty'")[0].n, 1);
  await clean(db);
});

test('bounty: purchases add up; below the threshold nothing starts, reaching it starts the clock', async () => {
  const db = new FakeD1(); mkUser(db, 'ref'); mkUser(db, 'kid', { referredBy: 'ref' });
  await buy(db, 'kid', 500);
  eq(db.q("SELECT state FROM referrals WHERE referee_id = 'kid'")[0].state, 'pending');
  await buy(db, 'kid', 600, T0 + 10);
  eq(db.q("SELECT state FROM referrals WHERE referee_id = 'kid'")[0].state, 'qualified');
});

test('bounty: refunded or disputed qualifying purchases never pay', async () => {
  const db = new FakeD1(); mkUser(db, 'ref'); mkUser(db, 'k1', { referredBy: 'ref' }); mkUser(db, 'k2', { referredBy: 'ref' }); mkUser(db, 'k3', { referredBy: 'ref' });
  const p1 = await buy(db, 'k1', 501); const p2 = await buy(db, 'k2', 501); const p3 = await buy(db, 'k3', 501);
  await L.clawback(db, { purchaseId: p1, kind: 'refund', target: 100 * CENT, now: T0 + DAY });
  await L.clawback(db, { purchaseId: p2, kind: 'dispute', target: 501 * CENT, now: T0 + DAY });
  db.q("INSERT INTO pi_facts (payment_intent, refunded_cents, dispute_status, updated_at) VALUES (?, 0, 'open', ?)", `pi_${p3}`, T0);
  const now = T0 + c.clearingSec + 1;
  eq((await L.payBounty(db, c, 'k1', now)).wait, 'below_threshold', 'a refunded purchase does not count');
  eq((await L.payBounty(db, c, 'k2', now)).void, 'disputed');
  eq((await L.payBounty(db, c, 'k3', now)).wait, 'dispute');
  eq((await bal(db, 'ref', now)).available, 0);
  // a disputed referee is void for good, whatever they buy later
  await buy(db, 'k2', 900, now);
  eq((await L.payBounty(db, c, 'k2', now + 60 * DAY)).paid, false);
  // a refunded one can still qualify, but only with new purchases that clear and stand
  await buy(db, 'k1', 400, now);
  eq((await L.payBounty(db, c, 'k1', now + 60 * DAY)).paid, false, '$4 of clean purchases is under the threshold');
  await buy(db, 'k1', 200, now + 61 * DAY);
  eq((await L.payBounty(db, c, 'k1', now + 62 * DAY)).wait, 'clearing');
  eq((await L.payBounty(db, c, 'k1', now + 61 * DAY + c.clearingSec + 1)).paid, true);
  await clean(db);
});

test('bounty: self-referral signals block the payout', async () => {
  const db = new FakeD1();
  mkUser(db, 'ref', { ip: 'net1' });
  mkUser(db, 'sameip', { referredBy: 'ref', ip: 'net1' });
  mkUser(db, 'samecard', { referredBy: 'ref' });
  mkUser(db, 'sock1', { referredBy: 'ref' }); mkUser(db, 'sock2', { referredBy: 'ref' });
  mkUser(db, 'wallet', { referredBy: 'ref', provider: 'ethereum' });
  mkUser(db, 'buyip', { referredBy: 'ref' });
  mkUser(db, 'honest', { referredBy: 'ref' });
  await buy(db, 'ref', 1000, T0, { card: 'CARD-REF' });
  await buy(db, 'sameip', 600);
  await buy(db, 'samecard', 600, T0, { card: 'CARD-REF' });
  await buy(db, 'sock1', 600, T0, { card: 'CARD-S' }); await buy(db, 'sock2', 600, T0, { card: 'CARD-S' });
  await buy(db, 'wallet', 600);
  await buy(db, 'buyip', 600, T0, { ip: 'net1' });
  await buy(db, 'honest', 600);
  const now = T0 + c.clearingSec + 1;
  eq((await L.payBounty(db, c, 'sameip', now)).void, 'same_network');
  eq((await L.payBounty(db, c, 'samecard', now)).void, 'same_card');
  eq((await L.payBounty(db, c, 'sock1', now)).void, 'same_card');
  eq((await L.payBounty(db, c, 'sock2', now)).void, 'same_card');
  eq((await L.payBounty(db, c, 'wallet', now)).void, 'wallet_only');
  eq((await L.payBounty(db, c, 'buyip', now)).void, 'same_network');
  eq((await L.payBounty(db, c, 'honest', now)).paid, true);
  db.q("UPDATE purchases SET card_hash = NULL WHERE user_id = 'honest'");
  await clean(db);
});

test('bounty: per-period cap holds payouts back, and a late dispute takes back what is left', async () => {
  const db = new FakeD1(); mkUser(db, 'ref');
  const cc = { ...c, bountyPer30d: 2 };
  const ps = {};
  for (const k of ['k1', 'k2', 'k3']) { mkUser(db, k, { referredBy: 'ref' }); ps[k] = await buy(db, k, 700); }
  const now = T0 + c.clearingSec + 1;
  const res = await L.settleBounties(db, cc, now);
  eq(res.filter((r) => r.paid).length, 2);
  eq(res.filter((r) => r.wait === 'period_cap').length, 1);
  eq((await L.settleBounties(db, cc, now + 31 * DAY)).filter((r) => r.paid).length, 1);
  const h = await L.placeHold(db, { userId: 'ref', amount: 300 * CENT, idem: 'u', now: now + 32 * DAY });
  await L.captureHold(db, { holdId: h.holdId, actual: 300 * CENT, now: now + 32 * DAY });
  const first = db.q("SELECT referee_id FROM referrals WHERE state = 'paid' ORDER BY paid_at LIMIT 1")[0].referee_id;
  const before = (await bal(db, 'ref', now + 33 * DAY)).available;
  const v = await L.voidBounty(db, first, 'disputed', now + 33 * DAY);
  ok(v.void && v.taken > 0 && v.taken <= 500 * CENT);
  eq((await bal(db, 'ref', now + 33 * DAY)).available, before - v.taken);
  eq((await bal(db, 'ref', now + 33 * DAY)).debt, 0);
  await clean(db);
});

test('admin adjustments need a reason and are logged', async () => {
  const db = new FakeD1(); mkUser(db, 'a');
  await rejects(() => L.adjust(db, { userId: 'a', amount: 100 * CENT, reason: '', admin: 'ops', idem: '1', now: T0 }), 'no_reason');
  await L.adjust(db, { userId: 'a', amount: 100 * CENT, reason: 'goodwill after outage', admin: 'ops', idem: '1', now: T0 });
  await L.adjust(db, { userId: 'a', amount: -40 * CENT, reason: 'correction', admin: 'ops', idem: '2', now: T0 });
  await rejects(() => L.adjust(db, { userId: 'a', amount: -100 * CENT, reason: 'too much', admin: 'ops', idem: '3', now: T0 }), 'insufficient');
  eq((await bal(db, 'a')).available, 60 * CENT);
  const j = db.q("SELECT memo, ref FROM journal WHERE kind = 'adjust' ORDER BY created_at, rowid");
  eq(j.map((r) => r.memo), ['goodwill after outage', 'correction']);
  eq(j[0].ref, 'ops');
  await clean(db);
});

test('the journal and postings cannot be edited or deleted', async () => {
  const db = new FakeD1(); mkUser(db, 'a'); await buy(db, 'a', 500);
  for (const sql of ['UPDATE postings SET amount = amount * 2', 'DELETE FROM postings', "UPDATE journal SET kind = 'x'", 'DELETE FROM journal']) {
    let threw = false;
    try { db.q(sql); } catch (e) { threw = /append-only/.test(e.message); }
    ok(threw, `blocked: ${sql}`);
  }
});

test('closing an account leaves no user balance behind', async () => {
  const db = new FakeD1(); mkUser(db, 'a'); await buy(db, 'a', 500);
  await L.placeHold(db, { userId: 'a', amount: 100 * CENT, idem: 'h', now: T0 });
  await L.forfeitAll(db, 'a', T0 + 5);
  const b = await bal(db, 'a');
  eq([b.available, b.held, b.debt], [0, 0, 0]);
  await clean(db);
});

test('concurrent holds cannot spend the same credits twice', async () => {
  for (let seed = 1; seed <= 25; seed += 1) {
    const db = new FakeD1(); mkUser(db, 'a'); await buy(db, 'a', 1000);
    const jobs = [];
    for (let i = 0; i < 8; i += 1) jobs.push(() => L.placeHold(db, { userId: 'a', amount: 300 * CENT, idem: `h${i}`, now: T0 }));
    const res = await interleave(db, rng(seed), jobs);
    const won = res.filter((r) => r.ok).length;
    eq(won, 3, `seed ${seed}: exactly three holds of 300 fit in 1000`);
    ok(res.filter((r) => !r.ok).every((r) => r.error.code === 'insufficient' || r.error.code === 'busy'), 'the rest are refused');
    eq((await bal(db, 'a')).available, 100 * CENT);
    await clean(db);
  }
});

test('the same request arriving twice at once is applied once', async () => {
  for (let seed = 1; seed <= 25; seed += 1) {
    const db = new FakeD1(); mkUser(db, 'a'); mkUser(db, 'b');
    const p = mkPurchase(db, 'a', 1000);
    await interleave(db, rng(seed), [0, 1, 2, 3].map(() => () => L.creditPurchase(db, c, p, T0)));
    eq((await bal(db, 'a')).available, 1000 * CENT, 'credited once');
    const now = T0 + c.clearingSec + 1;
    await interleave(db, rng(seed + 99), [0, 1, 2].map(() => () => L.gift(db, c, { fromId: 'a', toCode: 'CODEB', amount: 400 * CENT, idem: 'same', now })));
    eq((await bal(db, 'b', now)).available, 400 * CENT, 'gifted once');
    const h = await L.placeHold(db, { userId: 'a', amount: 200 * CENT, idem: 'hh', now });
    await interleave(db, rng(seed + 7), [100, 150, 200].map((x) => () => L.captureHold(db, { holdId: h.holdId, actual: x * CENT, now })));
    eq(db.q("SELECT COUNT(*) AS n FROM journal WHERE idem_key = ?", `close:${h.holdId}`)[0].n, 1, 'captured once');
    await clean(db);
  }
});

// ---- property test: random interleavings of everything ------------------------------------------
test('random interleavings of buy, spend, gift, refund, dispute and bounty keep every invariant', async () => {
  const SEEDS = Number(process.env.LEDGER_SEEDS || 60);
  let opsRun = 0;
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const rand = rng(seed * 7919);
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const db = new FakeD1();
    const users = ['u0', 'u1', 'u2', 'u3', 'u4', 'u5'];
    mkUser(db, 'u0'); mkUser(db, 'u1');
    mkUser(db, 'u2', { referredBy: 'u0' }); mkUser(db, 'u3', { referredBy: 'u0' }); mkUser(db, 'u4', { referredBy: 'u1' }); mkUser(db, 'u5', { referredBy: 'u2' });
    let now = T0;
    const purchases = [];
    const holds = [];
    let n = 0;
    for (let round = 0; round < 14; round += 1) {
      now += Math.floor(rand() * 12 * DAY);
      const jobs = [];
      const width = 2 + Math.floor(rand() * 6);
      for (let k = 0; k < width; k += 1) {
        const t = now;
        const roll = rand();
        n += 1;
        const tag = `s${seed}n${n}`;
        if (roll < 0.22) {
          const u = pick(users); const cents = pick([500, 501, 700, 1000, 2500]);
          const p = mkPurchase(db, u, cents); purchases.push(p);
          jobs.push(() => L.creditPurchase(db, c, p, t));
          if (rand() < 0.3) jobs.push(() => L.creditPurchase(db, c, p, t));          // duplicate webhook
        } else if (roll < 0.47) {
          const u = pick(users); const amt = Math.floor(rand() * 900 * CENT) + 1;
          jobs.push(async () => { const h = await L.placeHold(db, { userId: u, amount: amt, idem: tag, now: t }); holds.push({ id: h.holdId, amt }); return h; });
        } else if (roll < 0.62 && holds.length) {
          const h = holds.splice(Math.floor(rand() * holds.length), 1)[0];
          const actual = Math.floor(rand() * h.amt * 1.2);
          jobs.push(() => L.captureHold(db, { holdId: h.id, actual, now: t }));
          if (rand() < 0.3) jobs.push(() => L.releaseHold(db, { holdId: h.id, now: t }));  // racing release
        } else if (roll < 0.76) {
          const a = pick(users); const b = pick(users);
          jobs.push(() => L.gift(db, c, { fromId: a, toCode: `CODE${b}`.toUpperCase(), amount: pick([100, 300, 800, 1500]) * CENT, idem: tag, now: t }));
        } else if (roll < 0.86 && purchases.length) {
          const p = pick(purchases); const row = db.q('SELECT credits FROM purchases WHERE id = ?', p)[0];
          const target = Math.floor(row.credits * pick([0.25, 0.5, 1]));
          jobs.push(async () => { const r = await L.clawback(db, { purchaseId: p, kind: 'refund', target, now: t }); await voidFor(db, p, 'refunded', t); return r; });
        } else if (roll < 0.92 && purchases.length) {
          const p = pick(purchases); const row = db.q('SELECT credits FROM purchases WHERE id = ?', p)[0];
          jobs.push(async () => { const r = await L.clawback(db, { purchaseId: p, kind: 'dispute', target: row.credits, now: t }); await voidFor(db, p, 'disputed', t); return r; });
        } else if (roll < 0.95 && purchases.length) {
          const p = pick(purchases);
          jobs.push(() => L.restoreDispute(db, p, t));
        } else {
          jobs.push(() => L.settleBounties(db, c, t));
          jobs.push(() => L.payBounty(db, c, pick(['u2', 'u3', 'u4', 'u5']), t));
        }
      }
      const res = await interleave(db, rand, jobs);
      opsRun += jobs.length;
      for (const r of res) {
        if (!r.ok && !(r.error instanceof L.LedgerError)) throw new Error(`seed ${seed} round ${round}: unexpected error ${r.error && r.error.stack}`);
      }
      const problems = await L.verifyLedger(db);
      if (problems.length) throw new Error(`seed ${seed} round ${round}: ${problems.join('; ')}`);
      checkWorld(db, seed, round);
    }
  }
  ok(opsRun > 2000, `ran ${opsRun} operations`);
});

async function voidFor(db, purchaseId, reason, now) {
  const r = db.q('SELECT referee_id FROM referrals WHERE purchase_id = ?', purchaseId)[0];
  if (r) await L.voidBounty(db, r.referee_id, reason, now);
}

function checkWorld(db, seed, round) {
  const where = `seed ${seed} round ${round}`;
  const one = (sql, ...b) => db.q(sql, ...b)[0];
  // Units are only created by purchases, bounties and adjustments, and only leave through usage, clawbacks and forfeits.
  const sys = Object.fromEntries(db.q("SELECT account, SUM(amount) AS s FROM postings WHERE account LIKE 'sys:%' GROUP BY account").map((r) => [r.account, r.s]));
  const userSide = one("SELECT COALESCE(SUM(amount), 0) AS s FROM postings WHERE account LIKE 'u:%'").s;
  const sysSide = Object.values(sys).reduce((a, b) => a + b, 0);
  if (userSide + sysSide !== 0) throw new Error(`${where}: units were created or destroyed`);
  const issued = one("SELECT COALESCE(SUM(credits), 0) AS s FROM purchases WHERE status = 'paid'").s;
  const restored = one("SELECT COALESCE(SUM(p.amount), 0) AS s FROM postings p JOIN journal j ON j.id = p.journal_id WHERE j.kind = 'restore' AND p.account = 'sys:dispute'").s;
  if (-(sys['sys:stripe'] || 0) !== issued) throw new Error(`${where}: issued ${-(sys['sys:stripe'] || 0)} for purchases worth ${issued}`);
  // Usage revenue equals what closed holds captured: nothing was spent twice.
  const captured = one('SELECT COALESCE(SUM(captured), 0) AS s FROM holds').s;
  if ((sys['sys:revenue'] || 0) !== captured) throw new Error(`${where}: revenue ${sys['sys:revenue']} vs captured ${captured}`);
  // No purchase was clawed for more than it issued.
  const over = one('SELECT COUNT(*) AS n FROM purchases WHERE clawed_refund + clawed_dispute > credits OR clawed_refund < 0 OR clawed_dispute < 0').n;
  if (over) throw new Error(`${where}: a purchase was clawed back for more than it was worth`);
  const clawed = one('SELECT COALESCE(SUM(clawed_refund), 0) AS r, COALESCE(SUM(clawed_dispute), 0) AS d FROM purchases');
  if ((sys['sys:refund'] || 0) !== clawed.r) throw new Error(`${where}: refund account ${sys['sys:refund']} vs purchases ${clawed.r}`);
  if ((sys['sys:dispute'] || 0) !== clawed.d) throw new Error(`${where}: dispute account ${sys['sys:dispute']} vs purchases ${clawed.d} (restored ${restored})`);
  // Every gift came out of a purchase lot that had cleared when the gift was made.
  const badGift = one("SELECT COUNT(*) AS n FROM lots g JOIN lots s ON s.id = g.parent_lot_id WHERE g.kind = 'gift' AND (s.kind <> 'purchase' OR s.clears_at > g.created_at)").n;
  if (badGift) throw new Error(`${where}: a gift was made from pending or non-purchased credits`);
  // Bounty: at most one per referee, and no paid bounty stands on a refunded or disputed purchase.
  const twice = one("SELECT COUNT(*) AS n FROM (SELECT ref FROM journal WHERE kind = 'bounty' GROUP BY ref HAVING COUNT(*) > 1)").n;
  if (twice) throw new Error(`${where}: a bounty was paid twice`);
  const badBounty = one("SELECT COUNT(*) AS n FROM referrals r JOIN purchases p ON p.id = r.purchase_id WHERE r.state = 'paid' AND (p.clawed_refund > 0 OR p.clawed_dispute > 0)").n;
  if (badBounty) throw new Error(`${where}: a bounty stands on a refunded or disputed purchase`);
  const lotsBounty = one("SELECT COUNT(*) AS n FROM lots WHERE kind = 'bounty'").n;
  const paidEver = one("SELECT COUNT(*) AS n FROM journal WHERE kind = 'bounty'").n;
  if (lotsBounty !== paidEver) throw new Error(`${where}: bounty lots and bounty journal rows differ`);
  // Balances never go negative; debt and spendable credits never coexist after settling.
  const neg = one('SELECT COUNT(*) AS n FROM lots WHERE remaining < 0 OR remaining > amount').n;
  if (neg) throw new Error(`${where}: a lot went out of range`);
}

const out = await runAll('ledger');
console.log(JSON.stringify(out));
process.exit(out.fail ? 1 : 0);
