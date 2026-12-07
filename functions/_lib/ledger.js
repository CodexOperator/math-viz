// The credit ledger: double entry, append only, integer micro-credits.
//
// HOW IT STAYS CORRECT ON D1
// D1 has no interactive transactions. A db.batch([...]) is one transaction: if any statement
// fails, nothing in the batch happens. So every operation here works in three steps:
//   1. read the user's state, including ledger_heads.seq (a per-user version number);
//   2. decide in JavaScript what should happen (which lots to draw from, and so on);
//   3. write one batch whose first statement inserts into `guard` the test "seq is still what I
//      read". If another request changed the user in between, that insert breaks a CHECK, the
//      whole batch rolls back, and the operation starts again from step 1.
// Every batch also bumps seq for each user it touches. journal.idem_key is UNIQUE, so the same
// operation cannot be applied twice even when two requests race.
//
// ACCOUNTS (postings.account). The postings of one journal row always sum to zero.
//   u:avail   what a user can spend; it is split into lots (table `lots`)
//   u:held    reserved by an open hold (a metered call in flight)
//   u:debt    zero or negative: what a clawback could not find
//   sys:stripe   money that came in through Stripe (goes negative as credits are issued)
//   sys:revenue  usage that was captured
//   sys:refund, sys:dispute   credits taken back
//   sys:bounty   referral rewards issued
//   sys:gift_escrow  credits of a gift link that nobody has claimed yet
//   sys:promo    the platform's promo account: trial allowances come out of it and go back when they expire
//   sys:adjust   admin adjustments
//   sys:forfeit  balances given up when an account is deleted
//
// LOTS. Credits live in lots so a refund or a chargeback takes back the right ones.
//   purchase  bought. Pending until clears_at, then cleared. Only cleared purchase lots can be gifted.
//   gift      received as a gift. Can be spent. Cannot be gifted on.
//   bounty    referral reward. Can be spent. Cannot be gifted.
//   adjust    added by an admin. Can be spent. Cannot be gifted.
//   trial     a trial allowance from sys:promo. Can be spent until expires_at. Cannot be gifted.
// 'bounty' and 'trial' are PROMO credits: spend-only, never giftable, never refundable, and they
// never count towards anyone's bounty (only card purchases do).
// Nothing can be turned back into money by this code.

import { randomToken } from './util.js';

export class LedgerError extends Error {
  constructor(code, message, extra) {
    super(message || code);
    this.code = code;
    this.extra = extra || null;
  }
}

const MAX_ATTEMPTS = 12;

function classify(err) {
  const m = String((err && err.message) || err);
  if (/UNIQUE constraint failed: (journal|holds)\.idem_key/.test(m)) return 'duplicate';
  if (/CHECK constraint failed/.test(m)) return 'conflict';
  if (/UNIQUE constraint failed/.test(m)) return 'conflict';
  return 'error';
}

function isInt(n) {
  return typeof n === 'number' && Number.isSafeInteger(n);
}

// ------------------------------------------------------------------------------------------------
// Reading
// ------------------------------------------------------------------------------------------------

export async function loadState(db, userId) {
  const [u, h, lots, holds] = await db.batch([
    db.prepare('SELECT id, created_at, frozen, deleted_at, referred_by, adult FROM users WHERE id = ?').bind(userId),
    db.prepare('SELECT seq, avail, held, debt FROM ledger_heads WHERE user_id = ?').bind(userId),
    db.prepare('SELECT * FROM lots WHERE user_id = ? AND remaining > 0').bind(userId),
    db.prepare("SELECT COUNT(*) AS n FROM holds WHERE user_id = ? AND state = 'open'").bind(userId),
  ]);
  const head = h.results[0] || { seq: 0, avail: 0, held: 0, debt: 0 };
  return {
    userId,
    user: u.results[0] || null,
    seq: head.seq,
    held: head.held,
    debt: head.debt,
    lots: lots.results.map((l) => ({ ...l })),
    openHolds: holds.results[0] ? holds.results[0].n : 0,
  };
}

const KIND_RANK = { trial: -1, bounty: 0, adjust: 0, gift: 1, purchase: 2 };

// A lot with an expiry date stops counting the moment it passes, whether or not it was swept yet.
export const expired = (lot, now) => lot.expires_at != null && lot.expires_at <= now;

// Spend order: the trial allowance first (it expires), then rewards and gifts, then pending
// purchases, then cleared purchases, oldest first inside each group. That keeps the giftable
// (cleared, purchased) part intact the longest. Expired lots are never spent.
export function spendOrder(lots, now) {
  return lots.filter((l) => l.remaining > 0 && !expired(l, now)).sort((a, b) => {
    const ka = KIND_RANK[a.kind] ?? 0;
    const kb = KIND_RANK[b.kind] ?? 0;
    if (ka !== kb) return ka - kb;
    const ca = a.kind === 'purchase' && a.clears_at <= now ? 1 : 0;
    const cb = b.kind === 'purchase' && b.clears_at <= now ? 1 : 0;
    if (ca !== cb) return ca - cb;
    if (a.created_at !== b.created_at) return a.created_at - b.created_at;
    return a.id < b.id ? -1 : 1;
  });
}

export function giftableLots(lots, now) {
  return lots
    .filter((l) => l.kind === 'purchase' && l.status === 'active' && l.clears_at <= now && l.remaining > 0)
    .sort((a, b) => (a.created_at - b.created_at) || (a.id < b.id ? -1 : 1));
}

export function balances(state, now) {
  let total = 0; let pending = 0; let giftable = 0; let bonus = 0;
  for (const l of state.lots) {
    if (expired(l, now)) continue;
    total += l.remaining;
    if (l.kind === 'purchase') {
      if (l.status === 'active' && l.clears_at <= now) giftable += l.remaining; else pending += l.remaining;
    } else bonus += l.remaining;
  }
  const frozen = state.user && state.user.frozen;
  return {
    available: state.debt > 0 ? 0 : total,   // what can be spent on usage right now
    pending,                                 // bought, still inside the clearing period: spend yes, gift no
    giftable: state.debt > 0 || frozen ? 0 : giftable,
    bonus,                                   // promo credits (trial, referral reward), gifts received, adjustments
    held: state.held,
    debt: state.debt,
  };
}

export async function getBalances(db, userId, now) {
  return balances(await loadState(db, userId), now);
}

// ------------------------------------------------------------------------------------------------
// Writing: a Plan collects the statements of one journal row and commits them as one batch.
// ------------------------------------------------------------------------------------------------

class Plan {
  constructor(db, now, { idem, kind, userId = null, ref = null, memo = null }) {
    this.db = db;
    this.now = now;
    this.jid = randomToken(12);
    this.meta = { idem, kind, userId, ref, memo };
    this.guards = [];
    this.posts = [];
    this.extra = [];
    this.heads = new Map();
    this.sum = 0;
  }

  head(userId) {
    if (!this.heads.has(userId)) this.heads.set(userId, { avail: 0, held: 0, debt: 0 });
    return this.heads.get(userId);
  }

  // The batch only commits if this SQL expression is still true.
  guard(expr, ...binds) {
    this.guards.push(this.db.prepare(`INSERT INTO guard (ok) SELECT COALESCE((${expr}), 0)`).bind(...binds));
  }

  expect(userId, seq) {
    this.guard('SELECT COALESCE((SELECT seq FROM ledger_heads WHERE user_id = ?), 0) = ?', userId, seq);
    this.head(userId);
  }

  post(account, amount, userId = null, lotId = null) {
    if (!isInt(amount)) throw new LedgerError('bad_amount', 'Amounts are whole micro-credits.');
    if (amount === 0) return;
    this.posts.push(this.db.prepare('INSERT INTO postings (journal_id, account, user_id, lot_id, amount) VALUES (?, ?, ?, ?, ?)')
      .bind(this.jid, account, userId, lotId, amount));
    this.sum += amount;
    if (account === 'u:avail') this.head(userId).avail += amount;
    else if (account === 'u:held') this.head(userId).held += amount;
    else if (account === 'u:debt') this.head(userId).debt -= amount;
  }

  sql(text, ...binds) {
    this.extra.push(this.db.prepare(text).bind(...binds));
  }

  lotDelta(lotId, delta) {
    if (delta) this.sql('UPDATE lots SET remaining = remaining + ? WHERE id = ?', delta, lotId);
  }

  newLot({ userId, kind, amount, clearsAt, purchaseId = null, parentLotId = null, fromUserId = null, expiresAt = null }) {
    const lot = {
      id: randomToken(12), user_id: userId, kind, amount, remaining: amount, clears_at: clearsAt, status: 'active',
      purchase_id: purchaseId, parent_lot_id: parentLotId, from_user_id: fromUserId, created_at: this.now, expires_at: expiresAt,
    };
    this.sql('INSERT INTO lots (id, user_id, kind, amount, remaining, clears_at, status, purchase_id, parent_lot_id, from_user_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      lot.id, userId, kind, amount, amount, clearsAt, 'active', purchaseId, parentLotId, fromUserId, this.now, expiresAt);
    return lot;
  }

  // Draw `amount` out of the given lots, in the order given. Returns what was drawn and what is left over.
  take(lots, amount) {
    let left = amount;
    const drawn = [];
    for (const lot of lots) {
      if (left <= 0) break;
      const part = Math.min(lot.remaining, left);
      if (part <= 0) continue;
      this.post('u:avail', -part, lot.user_id, lot.id);
      this.lotDelta(lot.id, -part);
      lot.remaining -= part;
      left -= part;
      drawn.push({ lot, amount: part });
    }
    return { drawn, left };
  }

  // If the user owes a debt and has credits, the credits pay the debt first.
  settle(state) {
    if (!(state.debt > 0)) return 0;
    const have = state.lots.reduce((s, l) => s + l.remaining, 0);
    const pay = Math.min(state.debt, have);
    if (pay <= 0) return 0;
    this.take(spendOrder(state.lots, this.now), pay);
    this.post('u:debt', pay, state.userId);
    state.debt -= pay;
    return pay;
  }

  async commit() {
    if (this.sum !== 0) throw new LedgerError('unbalanced', 'The postings of a journal row must sum to zero.');
    const m = this.meta;
    const stmts = [
      ...this.guards,
      this.db.prepare('INSERT INTO journal (id, idem_key, kind, user_id, ref, memo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(this.jid, m.idem, m.kind, m.userId, m.ref, m.memo, this.now),
      ...this.posts,
      ...this.extra,
    ];
    for (const [userId, d] of this.heads) {
      // Two statements, not an upsert: SQLite checks the CHECKs of the row it would insert first.
      stmts.push(this.db.prepare('INSERT OR IGNORE INTO ledger_heads (user_id) VALUES (?)').bind(userId));
      stmts.push(this.db.prepare('UPDATE ledger_heads SET seq = seq + 1, avail = avail + ?, held = held + ?, debt = debt + ? WHERE user_id = ?')
        .bind(d.avail, d.held, d.debt, userId));
    }
    // Belt and braces: the database checks the zero sum too.
    stmts.push(this.db.prepare('INSERT INTO guard (ok) SELECT COALESCE((SELECT SUM(amount) FROM postings WHERE journal_id = ?), 0) = 0').bind(this.jid));
    stmts.push(this.db.prepare('DELETE FROM guard'));
    await this.db.batch(stmts);
    return this.jid;
  }
}

// Runs build() until its batch commits. build() returns { plan, result } or { result } for a no-op,
// or throws a LedgerError for a business refusal.
async function run(db, idem, build, onDuplicate) {
  for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
    const dup = await db.prepare('SELECT id, kind, user_id, ref FROM journal WHERE idem_key = ?').bind(idem).first();
    if (dup) return onDuplicate ? onDuplicate(dup) : { duplicate: true, journal: dup.id };
    const out = await build();
    if (!out.plan) return out.result;
    try {
      const journal = await out.plan.commit();
      return { ...out.result, journal };
    } catch (err) {
      if (classify(err) === 'error') throw err;
    }
  }
  throw new LedgerError('busy', 'The ledger is busy. Try again.');
}

// ------------------------------------------------------------------------------------------------
// Purchases
// ------------------------------------------------------------------------------------------------

// Issue the credits of a paid purchase. Safe to call any number of times.
export async function creditPurchase(db, c, purchaseId, now) {
  const idem = `purchase:${purchaseId}`;
  return run(db, idem, async () => {
    const owner = await db.prepare('SELECT user_id FROM purchases WHERE id = ?').bind(purchaseId).first();
    if (!owner) throw new LedgerError('no_purchase', 'No such purchase.');
    const st = await loadState(db, owner.user_id);      // seq first; everything read after it is covered by the guard
    const p = await db.prepare('SELECT * FROM purchases WHERE id = ?').bind(purchaseId).first();
    const plan = new Plan(db, now, { idem, kind: 'purchase', userId: p.user_id, ref: p.id });
    plan.expect(p.user_id, st.seq);
    const lot = plan.newLot({ userId: p.user_id, kind: 'purchase', amount: p.credits, clearsAt: now + c.clearingSec, purchaseId: p.id });
    plan.post('sys:stripe', -p.credits);
    plan.post('u:avail', p.credits, p.user_id, lot.id);
    st.lots.push(lot);
    plan.settle(st);
    plan.sql("UPDATE purchases SET status = 'paid', lot_id = ?, paid_at = ? WHERE id = ?", lot.id, now, p.id);
    // When the referee's paid purchases (this one included) reach the threshold, the bounty clock
    // starts from THIS purchase. payBounty() counts again, strictly, once the clock runs out.
    // One row per referee, ever.
    plan.sql("UPDATE referrals SET state = 'qualified', purchase_id = ?, eligible_at = ? WHERE referee_id = ? AND state = 'pending' "
      + "AND (SELECT COALESCE(SUM(credits), 0) FROM purchases WHERE user_id = ? AND status = 'paid') >= ?",
      p.id, now + c.clearingSec, p.user_id, p.user_id, c.bountyThresholdCents * c.microPerCent);
    return { plan, result: { lotId: lot.id } };
  });
}

// Take credits back for a refund or a dispute. `target` is the total (in micro-credits) that
// should have been taken back for this reason so far; calling again with the same target does nothing.
export async function clawback(db, { purchaseId, kind, target, now }) {
  if (kind !== 'refund' && kind !== 'dispute') throw new LedgerError('bad_kind');
  const col = kind === 'refund' ? 'clawed_refund' : 'clawed_dispute';
  const idem = `${kind}:${purchaseId}:${target}`;
  return run(db, idem, async () => {
    const owner = await db.prepare('SELECT user_id FROM purchases WHERE id = ?').bind(purchaseId).first();
    if (!owner) return { result: { delta: 0 } };
    const st = await loadState(db, owner.user_id);      // seq first: the purchase row below cannot change unseen
    const p = await db.prepare('SELECT * FROM purchases WHERE id = ?').bind(purchaseId).first();
    if (!p.lot_id) return { result: { delta: 0 } };
    const other = kind === 'refund' ? p.clawed_dispute : p.clawed_refund;
    const delta = Math.min(target, p.credits - other) - p[col];
    if (delta <= 0) return { result: { delta: 0 } };
    const plan = new Plan(db, now, { idem, kind, userId: p.user_id, ref: p.id });
    plan.expect(p.user_id, st.seq);
    let left = delta;
    // 1. the lot this purchase created
    const own = st.lots.filter((l) => l.id === p.lot_id);
    left = plan.take(own, left).left;
    // 2. a refund or a dispute also follows the credits into gifts made from that lot, as far as
    //    the recipients have not spent them (open gift links are returned first: see reconcile)
    let fromGifts = 0;
    if (left > 0) {
      const derived = await db.prepare('SELECT * FROM lots WHERE parent_lot_id = ? AND remaining > 0 ORDER BY created_at').bind(p.lot_id).all();
      const before = left;
      left = plan.take(derived.results.map((l) => ({ ...l })), left).left;
      fromGifts = before - left;
    }
    // 3. the buyer's other credits
    if (left > 0) left = plan.take(spendOrder(st.lots, now).reverse(), left).left;
    // 4. what is still missing becomes a debt
    if (left > 0) { plan.post('u:debt', -left, p.user_id); }
    plan.post(`sys:${kind}`, delta);
    plan.sql(`UPDATE purchases SET ${col} = ${col} + ? WHERE id = ?`, delta, p.id);
    if (kind === 'dispute') plan.sql("UPDATE lots SET status = 'disputed' WHERE id = ?", p.lot_id);
    else if (p.clawed_refund + delta >= p.credits) plan.sql("UPDATE lots SET status = 'refunded' WHERE id = ?", p.lot_id);
    return { plan, result: { delta, debt: left, fromGifts } };
  });
}

// A dispute was won: give back what the dispute took.
export async function restoreDispute(db, purchaseId, now) {
  const idem = `restore:${purchaseId}`;
  return run(db, idem, async () => {
    const owner = await db.prepare('SELECT user_id FROM purchases WHERE id = ?').bind(purchaseId).first();
    if (!owner) return { result: { restored: 0 } };
    const st = await loadState(db, owner.user_id);
    const p = await db.prepare('SELECT * FROM purchases WHERE id = ?').bind(purchaseId).first();
    if (!p.lot_id || p.clawed_dispute <= 0) return { result: { restored: 0 } };
    const old = await db.prepare('SELECT clears_at FROM lots WHERE id = ?').bind(p.lot_id).first();
    const plan = new Plan(db, now, { idem, kind: 'restore', userId: p.user_id, ref: p.id });
    plan.expect(p.user_id, st.seq);
    const lot = plan.newLot({ userId: p.user_id, kind: 'purchase', amount: p.clawed_dispute, clearsAt: Math.max(now, old ? old.clears_at : now), purchaseId: p.id });
    plan.post('sys:dispute', -p.clawed_dispute);
    plan.post('u:avail', p.clawed_dispute, p.user_id, lot.id);
    st.lots.push(lot);
    plan.settle(st);
    plan.sql('UPDATE purchases SET clawed_dispute = 0 WHERE id = ?', p.id);
    plan.sql("UPDATE lots SET status = 'active' WHERE id = ? AND status = 'disputed'", p.lot_id);
    return { plan, result: { restored: p.clawed_dispute } };
  });
}

// ------------------------------------------------------------------------------------------------
// Metered spending: hold, then capture or release
// ------------------------------------------------------------------------------------------------

export async function placeHold(db, { userId, amount, idem, job = null, now, ttlSec = 900, maxOpen = 0 }) {
  if (!isInt(amount) || amount <= 0) throw new LedgerError('bad_amount', 'A hold needs a positive whole amount.');
  const jidem = `hold:${idem}`;
  const existing = async () => {
    const h = await db.prepare('SELECT id, amount, state FROM holds WHERE idem_key = ?').bind(idem).first();
    return { duplicate: true, holdId: h ? h.id : null, amount: h ? h.amount : 0, state: h ? h.state : null };
  };
  return run(db, jidem, async () => {
    const st = await loadState(db, userId);
    if (!st.user || st.user.deleted_at) throw new LedgerError('no_account', 'No such account.');
    if (st.user.frozen === 'locked') throw new LedgerError('frozen', 'This account is locked.');
    if (maxOpen && st.openHolds >= maxOpen) throw new LedgerError('too_many_holds', 'Too many requests are running at once.');
    const plan = new Plan(db, now, { idem: jidem, kind: 'hold', userId, ref: job });
    plan.expect(userId, st.seq);
    plan.settle(st);
    const have = spendOrder(st.lots, now).reduce((s, l) => s + l.remaining, 0);   // expired promo credits do not count
    if (st.debt > 0) throw new LedgerError('debt', 'This account owes credits after a refund or dispute.', { debt: st.debt });
    if (have < amount) throw new LedgerError('insufficient', 'Not enough credits.', { available: have, needed: amount });
    const holdId = randomToken(12);
    const { drawn } = plan.take(spendOrder(st.lots, now), amount);
    plan.post('u:held', amount, userId);
    plan.sql('INSERT INTO holds (id, user_id, amount, state, job, idem_key, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      holdId, userId, amount, 'open', job, idem, now, now + ttlSec);
    drawn.forEach((d, i) => plan.sql('INSERT INTO hold_lots (hold_id, lot_id, ord, amount) VALUES (?, ?, ?, ?)', holdId, d.lot.id, i, d.amount));
    return { plan, result: { holdId, amount } };
  }, existing);
}

// Close a hold. `actual` is what the work really cost; it is capped at the held amount and the
// rest goes back to the lots it came from (the last lots drawn are refilled first).
export async function closeHold(db, { holdId, actual = 0, now, state = 'captured', memo = null }) {
  if (!isInt(actual) || actual < 0) throw new LedgerError('bad_amount');
  const idem = `close:${holdId}`;
  const existing = async () => {
    const h = await db.prepare('SELECT captured, state FROM holds WHERE id = ?').bind(holdId).first();
    return { duplicate: true, captured: h ? h.captured : 0, state: h ? h.state : null };
  };
  return run(db, idem, async () => {
    const who = await db.prepare('SELECT user_id FROM holds WHERE id = ?').bind(holdId).first();
    if (!who) throw new LedgerError('no_hold', 'No such hold.');
    const st = await loadState(db, who.user_id);
    const h = await db.prepare('SELECT * FROM holds WHERE id = ?').bind(holdId).first();
    if (h.state !== 'open') return { result: await existing() };
    const allocs = (await db.prepare('SELECT lot_id, amount FROM hold_lots WHERE hold_id = ? ORDER BY ord').bind(holdId).all()).results;
    const used = Math.min(actual, h.amount);
    const plan = new Plan(db, now, { idem, kind: used > 0 ? 'capture' : 'release', userId: h.user_id, ref: h.job, memo });
    plan.expect(h.user_id, st.seq);
    plan.post('u:held', -h.amount, h.user_id);
    plan.post('sys:revenue', used);
    let left = used;
    for (const a of allocs) {
      const eat = Math.min(a.amount, left);
      left -= eat;
      const back = a.amount - eat;
      if (back > 0) {
        plan.post('u:avail', back, h.user_id, a.lot_id);
        plan.lotDelta(a.lot_id, back);
        const known = st.lots.find((l) => l.id === a.lot_id);
        if (known) known.remaining += back;
        else st.lots.push({ id: a.lot_id, user_id: h.user_id, kind: 'purchase', remaining: back, clears_at: 0, created_at: 0, status: 'active' });
      }
    }
    plan.settle(st);
    plan.sql('UPDATE holds SET state = ?, captured = ? WHERE id = ?', used > 0 ? state : (state === 'captured' ? 'released' : state), used, holdId);
    if (used > 0) {
      const day = Math.floor(now / 86400);
      for (const who of [h.user_id, '*']) {
        plan.sql('INSERT INTO usage_daily (user_id, day, micro, requests) VALUES (?, ?, ?, 1) ON CONFLICT(user_id, day) DO UPDATE SET micro = micro + excluded.micro, requests = requests + 1', who, day, used);
      }
    }
    return { plan, result: { captured: used, released: h.amount - used, short: actual - used } };
  }, existing);
}

export const captureHold = (db, args) => closeHold(db, { ...args, state: 'captured' });
export const releaseHold = (db, args) => closeHold(db, { ...args, actual: 0, state: 'released' });

// Holds whose request died are released. Pages has no cron, so this runs lazily and from /api/admin/sweep.
export async function sweepExpiredHolds(db, now, limit = 50, userId = null) {
  const rows = userId
    ? await db.prepare("SELECT id FROM holds WHERE state = 'open' AND expires_at < ? AND user_id = ? LIMIT ?").bind(now, userId, limit).all()
    : await db.prepare("SELECT id FROM holds WHERE state = 'open' AND expires_at < ? LIMIT ?").bind(now, limit).all();
  let n = 0;
  for (const r of rows.results) {
    await closeHold(db, { holdId: r.id, actual: 0, now, state: 'expired', memo: 'expired' });
    n += 1;
  }
  return n;
}

// ------------------------------------------------------------------------------------------------
// Gifts
// ------------------------------------------------------------------------------------------------

// The preset notes a gift may carry. Ids only: the words live in the page. There is NO free text
// between users anywhere on the site, and this list must stay a list of fixed ids.
export const GIFT_NOTES = ['thanks', 'keep_going', 'good_luck', 'welcome', 'well_done'];

// Everything that must be true of the SENDER, for a direct gift and for a gift link alike.
// Returns the lots the gift is drawn from: the sender's own purchases, past the clearing period.
// Promo credits (trial, bounty), received gifts and adjustments are never in that list.
async function senderLots(db, c, st, fromId, amount, now) {
  if (!st.user || st.user.deleted_at) throw new LedgerError('no_account', 'No such account.');
  if (st.user.frozen) throw new LedgerError('frozen', 'Gifts are paused on this account.');
  if (st.debt > 0) throw new LedgerError('debt', 'This account owes credits.');
  if (now - st.user.created_at < c.giftSenderAgeSec) throw new LedgerError('sender_too_new', 'This account is too new to send gifts.');
  const sent = await db.prepare(
    'SELECT COALESCE(SUM(CASE WHEN at > ? THEN amount ELSE 0 END), 0) AS day, COALESCE(SUM(amount), 0) AS month, COALESCE(SUM(CASE WHEN at > ? THEN 1 ELSE 0 END), 0) AS n FROM ('
    + 'SELECT amount, created_at AS at FROM gifts WHERE from_user = ? AND link_id IS NULL AND created_at > ? '
    + "UNION ALL SELECT amount, created_at AS at FROM gift_links WHERE from_user = ? AND state IN ('open', 'claimed') AND created_at > ?)",
  ).bind(now - 86400, now - 86400, fromId, now - 30 * 86400, fromId, now - 30 * 86400).first();
  if (sent.n >= c.giftsPerDay) throw new LedgerError('gift_cap', 'You have reached the number of gifts for today.');
  if (sent.day + amount > c.giftDayMicro) throw new LedgerError('gift_cap', 'That is over the daily gift limit.', { left: Math.max(0, c.giftDayMicro - sent.day) });
  if (sent.month + amount > c.giftMonthMicro) throw new LedgerError('gift_cap', 'That is over the monthly gift limit.', { left: Math.max(0, c.giftMonthMicro - sent.month) });
  const sources = giftableLots(st.lots, now);
  const giftable = sources.reduce((s, l) => s + l.remaining, 0);
  if (giftable < amount) throw new LedgerError('not_giftable', 'Only credits you bought, after the clearing period, can be gifted.', { giftable });
  return sources;
}

function giftAmount(c, amount) {
  if (!isInt(amount) || amount <= 0) throw new LedgerError('bad_amount', 'Enter a whole, positive amount.');
  if (amount < c.giftMinMicro) throw new LedgerError('too_small', 'That gift is below the minimum.', { min: c.giftMinMicro });
  if (amount > c.giftMaxMicro) throw new LedgerError('too_big', 'That is more than one gift may carry.', { max: c.giftMaxMicro });
}
const giftNote = (note) => (GIFT_NOTES.includes(note) ? note : null);

// Everything that must be true of whoever RECEIVES a gift (directly or by claiming a link).
// The recipient is always an existing account that has passed the age screen. Two caps protect
// it from being used as a pool: what it may receive in 30 days, and the most any account may hold.
async function recipientOk(db, c, to, fromId, amount, now) {
  if (!to || to.deleted_at) throw new LedgerError('no_recipient', 'No account has that code.');
  if (to.id === fromId) throw new LedgerError('self', 'You cannot send a gift to yourself.');
  if (to.frozen) throw new LedgerError('recipient_unavailable', 'That account cannot receive gifts right now.');
  if (c.ageGate && to.adult !== 1) throw new LedgerError('recipient_unavailable', 'That account cannot receive gifts yet.');
  if (c.walletOnlyRestricted && await walletOnlyUnproven(db, to.id)) throw new LedgerError('recipient_unavailable', 'That account cannot receive gifts yet.');
  const got = await db.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM gifts WHERE to_user = ? AND created_at > ?').bind(to.id, now - 30 * 86400).first();
  if (got.s + amount > c.giftInMonthMicro) throw new LedgerError('recipient_cap', 'That account has received as much as it may this month.');
  const head = await db.prepare('SELECT avail, held FROM ledger_heads WHERE user_id = ?').bind(to.id).first();
  if ((head ? head.avail + head.held : 0) + amount > c.maxBalanceMicro) throw new LedgerError('recipient_cap', 'That account already holds as many credits as an account may.');
}

// A gift straight to an existing account, named by its account code. Journal kind 'gift'.
export async function gift(db, c, { fromId, toCode, amount, idem, note = null, now }) {
  if (!c.giftsOn) throw new LedgerError('gifts_off', 'Gifts are switched off.');
  giftAmount(c, amount);
  const jidem = `gift:${fromId}:${idem}`;
  return run(db, jidem, async () => {
    const st = await loadState(db, fromId);
    const sources = await senderLots(db, c, st, fromId, amount, now);
    const to = await db.prepare('SELECT id, created_at, frozen, deleted_at, adult FROM users WHERE code = ?').bind(String(toCode || '').toUpperCase()).first();
    await recipientOk(db, c, to, fromId, amount, now);
    if (now - to.created_at < c.giftRecipientAgeSec) throw new LedgerError('recipient_too_new', 'That account is too new to receive gifts.');
    const plan = new Plan(db, now, { idem: jidem, kind: 'gift', userId: fromId, ref: to.id });
    plan.expect(fromId, st.seq);
    const { drawn } = plan.take(sources, amount);
    for (const d of drawn) {
      const lot = plan.newLot({ userId: to.id, kind: 'gift', amount: d.amount, clearsAt: now, purchaseId: d.lot.purchase_id, parentLotId: d.lot.id, fromUserId: fromId });
      plan.post('u:avail', d.amount, to.id, lot.id);
    }
    plan.sql('INSERT INTO gifts (id, from_user, to_user, amount, created_at, note) VALUES (?, ?, ?, ?, ?, ?)', plan.jid, fromId, to.id, amount, now, giftNote(note));
    return { plan, result: { to: to.id, amount } };
  });
}

// A gift link: the credits leave the sender now and wait in sys:gift_escrow for whoever opens the
// link first. Journal kind 'gift_link'. `codeHash` is the SHA-256 of the secret in the link.
export async function giftLink(db, c, { fromId, amount, idem, codeHash, note = null, now }) {
  if (!c.giftsOn || !c.giftLinksOn) throw new LedgerError('gifts_off', 'Gift links are switched off.');
  giftAmount(c, amount);
  const jidem = `gift_link:${fromId}:${idem}`;
  return run(db, jidem, async () => {
    const st = await loadState(db, fromId);
    const sources = await senderLots(db, c, st, fromId, amount, now);
    const open = await db.prepare("SELECT COUNT(*) AS n FROM gift_links WHERE from_user = ? AND state = 'open'").bind(fromId).first();
    if (open.n >= c.giftOpenLinks) throw new LedgerError('gift_cap', 'You have too many unclaimed gift links. Cancel one or wait for it to be claimed.');
    const plan = new Plan(db, now, { idem: jidem, kind: 'gift_link', userId: fromId });
    plan.expect(fromId, st.seq);
    const { drawn } = plan.take(sources, amount);
    plan.post('sys:gift_escrow', amount);
    plan.sql('INSERT INTO gift_links (id, code_hash, from_user, amount, note, state, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      plan.jid, codeHash, fromId, amount, giftNote(note), 'open', now, now + c.giftLinkSec);
    drawn.forEach((d, i) => plan.sql('INSERT INTO gift_link_lots (link_id, lot_id, ord, amount) VALUES (?, ?, ?, ?)', plan.jid, d.lot.id, i, d.amount));
    return { plan, result: { linkId: plan.jid, amount, expiresAt: now + c.giftLinkSec } };
  });
}

// Claim a gift link. Single use: the first signed-in account to present the code gets the
// credits, as gift lots (spend-only, cannot be gifted on). Journal kind 'gift_claim'.
export async function claimGiftLink(db, c, { codeHash, toId, now }) {
  if (!c.giftsOn || !c.giftLinksOn) throw new LedgerError('gifts_off', 'Gift links are switched off.');
  const gone = () => new LedgerError('bad_link', 'That gift link is not valid any more.');
  const link = await db.prepare('SELECT * FROM gift_links WHERE code_hash = ?').bind(codeHash).first();
  if (!link) throw gone();
  const idem = `gift_claim:${link.id}`;
  return run(db, idem, async () => {
    const st = await loadState(db, toId);
    const l = await db.prepare('SELECT * FROM gift_links WHERE id = ?').bind(link.id).first();
    if (l.state !== 'open' || l.expires_at <= now) throw gone();
    const sender = await db.prepare('SELECT frozen, deleted_at FROM users WHERE id = ?').bind(l.from_user).first();
    if (!sender || sender.deleted_at || sender.frozen) throw gone();
    await recipientOk(db, c, st.user, l.from_user, l.amount, now);
    const allocs = (await db.prepare('SELECT a.lot_id, a.amount, s.purchase_id FROM gift_link_lots a JOIN lots s ON s.id = a.lot_id WHERE a.link_id = ? ORDER BY a.ord').bind(l.id).all()).results;
    const plan = new Plan(db, now, { idem, kind: 'gift_claim', userId: toId, ref: l.from_user });
    plan.expect(toId, st.seq);
    plan.guard("SELECT state = 'open' FROM gift_links WHERE id = ?", l.id);
    plan.post('sys:gift_escrow', -l.amount);
    for (const a of allocs) {
      const lot = plan.newLot({ userId: toId, kind: 'gift', amount: a.amount, clearsAt: now, purchaseId: a.purchase_id, parentLotId: a.lot_id, fromUserId: l.from_user });
      plan.post('u:avail', a.amount, toId, lot.id);
      st.lots.push(lot);
    }
    plan.settle(st);
    plan.sql("UPDATE gift_links SET state = 'claimed', claimed_by = ?, claimed_at = ? WHERE id = ?", toId, now, l.id);
    plan.sql('INSERT INTO gifts (id, from_user, to_user, amount, created_at, note, link_id) VALUES (?, ?, ?, ?, ?, ?, ?)', plan.jid, l.from_user, toId, l.amount, now, l.note, l.id);
    return { plan, result: { amount: l.amount, note: l.note } };
  }, () => { throw gone(); });
}

// An unclaimed gift link goes back where it came from: the same lots of the sender.
// `state` records why: 'expired', 'cancelled' (by the sender) or 'returned' (refund or chargeback).
// Journal kind 'gift_return'.
export async function returnGiftLink(db, { linkId, now, state = 'cancelled', onlyUser = null }) {
  const idem = `gift_return:${linkId}`;
  return run(db, idem, async () => {
    const who = await db.prepare('SELECT from_user FROM gift_links WHERE id = ?').bind(linkId).first();
    if (!who || (onlyUser && who.from_user !== onlyUser)) throw new LedgerError('bad_link', 'No such gift link.');
    const st = await loadState(db, who.from_user);
    const l = await db.prepare('SELECT * FROM gift_links WHERE id = ?').bind(linkId).first();
    if (l.state !== 'open') return { result: { returned: 0, state: l.state } };
    const allocs = (await db.prepare('SELECT lot_id, amount FROM gift_link_lots WHERE link_id = ? ORDER BY ord').bind(linkId).all()).results;
    const plan = new Plan(db, now, { idem, kind: 'gift_return', userId: l.from_user, memo: state });
    plan.expect(l.from_user, st.seq);
    plan.guard("SELECT state = 'open' FROM gift_links WHERE id = ?", linkId);
    plan.post('sys:gift_escrow', -l.amount);
    for (const a of allocs) {
      plan.post('u:avail', a.amount, l.from_user, a.lot_id);
      plan.lotDelta(a.lot_id, a.amount);
      const known = st.lots.find((x) => x.id === a.lot_id);
      if (known) known.remaining += a.amount;
      else st.lots.push({ id: a.lot_id, user_id: l.from_user, kind: 'purchase', remaining: a.amount, clears_at: 0, created_at: 0, status: 'active' });
    }
    plan.settle(st);
    plan.sql('UPDATE gift_links SET state = ? WHERE id = ?', state, linkId);
    return { plan, result: { returned: l.amount, state } };
  }, () => ({ returned: 0, duplicate: true }));
}

// Return gift links that ran out of time (all of them, or one sender's), and, with lotId, every
// open link funded by one purchase lot (called before a refund or chargeback takes that lot back).
export async function returnGiftLinks(db, now, { userId = null, lotId = null, limit = 50 } = {}) {
  let rows;
  if (lotId) rows = await db.prepare("SELECT DISTINCT g.id FROM gift_links g JOIN gift_link_lots a ON a.link_id = g.id WHERE a.lot_id = ? AND g.state = 'open' LIMIT ?").bind(lotId, limit).all();
  else if (userId) rows = await db.prepare("SELECT id FROM gift_links WHERE from_user = ? AND state = 'open' AND expires_at <= ? LIMIT ?").bind(userId, now, limit).all();
  else rows = await db.prepare("SELECT id FROM gift_links WHERE state = 'open' AND expires_at <= ? LIMIT ?").bind(now, limit).all();
  let n = 0;
  for (const r of rows.results) { await returnGiftLink(db, { linkId: r.id, now, state: lotId ? 'returned' : 'expired' }); n += 1; }
  return n;
}

// True when the account's only identities are wallets and it has never had a purchase clear.
export async function walletOnlyUnproven(db, userId) {
  const row = await db.prepare(
    "SELECT (SELECT COUNT(*) FROM identities WHERE user_id = ? AND provider <> 'ethereum') AS other, "
    + "(SELECT COUNT(*) FROM identities WHERE user_id = ?) AS total",
  ).bind(userId, userId).first();
  return !!row && row.total > 0 && row.other === 0;
}

// ------------------------------------------------------------------------------------------------
// Referral bounty: one level, once per referee, paid in credits that cannot be gifted
// ------------------------------------------------------------------------------------------------

async function voidReferral(db, refereeId, reason) {
  await db.prepare("UPDATE referrals SET state = 'void', void_reason = ? WHERE referee_id = ? AND state IN ('pending', 'qualified')").bind(reason, refereeId).run();
  return { paid: false, void: reason };
}

// What a referee has really bought, for the bounty: purchases that are paid, older than the
// clearing period, and untouched by any refund, dispute or fraud warning. Promo credits, gifts
// and adjustments are not purchases and never count. Returns the total and the rows.
export async function cleanPurchases(db, c, refereeId, now) {
  const rows = (await db.prepare(
    'SELECT p.id, p.credits, p.paid_at, p.card_hash, p.ip_hash, p.clawed_refund, p.clawed_dispute, '
    + 'COALESCE(f.refunded_cents, 0) AS refunded_cents, f.dispute_status, COALESCE(f.fraud_warning, 0) AS fraud_warning '
    + "FROM purchases p LEFT JOIN pi_facts f ON f.payment_intent = p.payment_intent WHERE p.user_id = ? AND p.status = 'paid'",
  ).bind(refereeId).all()).results;
  const out = { total: 0, counted: [], pendingCents: 0, disputeOpen: false, fraud: false };
  for (const r of rows) {
    if (r.dispute_status === 'open') out.disputeOpen = true;
    if (r.clawed_dispute > 0 || r.dispute_status === 'lost' || r.fraud_warning) out.fraud = true;
    if (r.clawed_refund > 0 || r.clawed_dispute > 0 || r.refunded_cents > 0 || r.dispute_status === 'open' || r.dispute_status === 'lost' || r.fraud_warning) continue;
    const cents = r.credits / c.microPerCent;                 // the credits bought, not the all-in price with the card fee
    if (r.paid_at + c.clearingSec > now) { out.pendingCents += cents; continue; }
    out.total += cents;
    out.counted.push(r);
  }
  return out;
}

// A trial account: it redeemed an invite and has never had a purchase paid. It cannot mint
// invites and cannot earn a bounty.
export async function isTrialAccount(db, userId) {
  const row = await db.prepare("SELECT trial_at, (SELECT COUNT(*) FROM purchases WHERE user_id = users.id AND status = 'paid') AS paid FROM users WHERE id = ?").bind(userId).first();
  return !!row && row.trial_at != null && row.paid === 0;
}

// Decide one referral. Returns { paid: true } | { paid: false, wait: why } | { paid: false, void: why }.
// The reward is promo credit (lot kind 'bounty'): spend-only, and it earns nobody anything further.
export async function payBounty(db, c, refereeId, now) {
  const idem = `bounty:${refereeId}`;
  return run(db, idem, async () => {
    const r = await db.prepare('SELECT * FROM referrals WHERE referee_id = ?').bind(refereeId).first();
    if (!r || r.state !== 'qualified') return { result: { paid: false, wait: r ? r.state : 'none' } };
    if (r.eligible_at > now) return { result: { paid: false, wait: 'clearing' } };
    if (r.referrer_id === refereeId) return { result: await voidReferral(db, refereeId, 'self') };
    const bought = await cleanPurchases(db, c, refereeId, now);
    if (bought.disputeOpen) return { result: { paid: false, wait: 'dispute' } };
    if (bought.fraud) return { result: await voidReferral(db, refereeId, 'disputed') };
    if (bought.total < c.bountyThresholdCents) {
      // Not there (a refund took it under, or some purchases are still clearing).
      if (bought.total + bought.pendingCents >= c.bountyThresholdCents) return { result: { paid: false, wait: 'clearing' } };
      // Back to waiting: a later purchase can qualify it again.
      await db.prepare("UPDATE referrals SET state = 'pending', purchase_id = NULL, eligible_at = NULL WHERE referee_id = ? AND state = 'qualified'").bind(refereeId).run();
      return { result: { paid: false, wait: 'below_threshold' } };
    }
    const [referee, referrer] = await Promise.all([
      db.prepare('SELECT id, frozen, deleted_at, signup_ip_hash FROM users WHERE id = ?').bind(refereeId).first(),
      db.prepare('SELECT id, frozen, deleted_at, signup_ip_hash FROM users WHERE id = ?').bind(r.referrer_id).first(),
    ]);
    if (!referee || referee.deleted_at || !referrer || referrer.deleted_at) return { result: await voidReferral(db, refereeId, 'account_gone') };
    if (referee.frozen || referrer.frozen) return { result: { paid: false, wait: 'frozen' } };
    if (await isTrialAccount(db, r.referrer_id)) return { result: await voidReferral(db, refereeId, 'trial_referrer') };
    // Self-referral signals. Any one of them voids the bounty for good.
    if (referee.signup_ip_hash && referee.signup_ip_hash === referrer.signup_ip_hash) return { result: await voidReferral(db, refereeId, 'same_network') };
    if (bought.counted.some((p) => p.ip_hash && p.ip_hash === referrer.signup_ip_hash)) return { result: await voidReferral(db, refereeId, 'same_network') };
    if (bought.counted.some((p) => !p.card_hash)) return { result: { paid: false, wait: 'card_unknown' } };
    for (const card of new Set(bought.counted.map((p) => p.card_hash))) {
      const shared = await db.prepare(
        'SELECT COUNT(*) AS n FROM purchases q WHERE q.card_hash = ? AND q.user_id <> ? AND (q.user_id = ? OR q.user_id IN (SELECT referee_id FROM referrals WHERE referrer_id = ?))',
      ).bind(card, refereeId, r.referrer_id, r.referrer_id).first();
      if (shared.n > 0) return { result: await voidReferral(db, refereeId, 'same_card') };
    }
    if (c.walletOnlyRestricted && await walletOnlyUnproven(db, refereeId)) return { result: await voidReferral(db, refereeId, 'wallet_only') };
    const st = await loadState(db, r.referrer_id);
    const counts = await db.prepare("SELECT COUNT(*) AS life, COALESCE(SUM(CASE WHEN paid_at > ? THEN 1 ELSE 0 END), 0) AS recent FROM referrals WHERE referrer_id = ? AND state = 'paid'")
      .bind(now - 30 * 86400, r.referrer_id).first();
    if (c.bountyLifetime && counts.life >= c.bountyLifetime) return { result: await voidReferral(db, refereeId, 'lifetime_cap') };
    if (counts.recent >= c.bountyPer30d) return { result: { paid: false, wait: 'period_cap' } };
    if (c.bountyMicro <= 0) return { result: await voidReferral(db, refereeId, 'off') };
    const plan = new Plan(db, now, { idem, kind: 'bounty', userId: r.referrer_id, ref: refereeId });
    plan.expect(r.referrer_id, st.seq);
    plan.guard("SELECT state = 'qualified' FROM referrals WHERE referee_id = ?", refereeId);
    // none of the purchases that were counted has been refunded or disputed in the meantime
    plan.guard(`SELECT COUNT(*) = 0 FROM purchases WHERE id IN (${bought.counted.map(() => '?').join(', ')}) AND (clawed_refund > 0 OR clawed_dispute > 0)`, ...bought.counted.map((p) => p.id));
    const lot = plan.newLot({ userId: r.referrer_id, kind: 'bounty', amount: c.bountyMicro, clearsAt: now, expiresAt: c.bountySec ? now + c.bountySec : null });
    plan.post('sys:bounty', -c.bountyMicro);
    plan.post('u:avail', c.bountyMicro, r.referrer_id, lot.id);
    st.lots.push(lot);
    plan.settle(st);
    plan.sql("UPDATE referrals SET state = 'paid', paid_at = ?, lot_id = ? WHERE referee_id = ?", now, lot.id, refereeId);
    return { plan, result: { paid: true, amount: c.bountyMicro } };
  }, () => ({ paid: false, wait: 'already' }));
}

// A purchase the bounty stood on went bad after the bounty was paid: take back what is left of it.
// The referrer is never put into debt for someone else's chargeback.
export async function voidBounty(db, refereeId, reason, now) {
  const r = await db.prepare('SELECT * FROM referrals WHERE referee_id = ?').bind(refereeId).first();
  if (!r) return { void: false };
  if (r.state !== 'paid') { await voidReferral(db, refereeId, reason); return { void: true, taken: 0 }; }
  const idem = `bounty_void:${refereeId}`;
  return run(db, idem, async () => {
    const st = await loadState(db, r.referrer_id);
    const lot = st.lots.find((l) => l.id === r.lot_id);
    const plan = new Plan(db, now, { idem, kind: 'bounty_void', userId: r.referrer_id, ref: refereeId, memo: reason });
    plan.expect(r.referrer_id, st.seq);
    const taken = lot ? lot.remaining : 0;
    if (lot) plan.take([lot], taken);
    plan.post('sys:bounty', taken);
    plan.sql("UPDATE lots SET status = 'void' WHERE id = ?", r.lot_id);
    plan.sql("UPDATE referrals SET state = 'void', void_reason = ? WHERE referee_id = ?", reason, refereeId);
    return { plan, result: { void: true, taken } };
  });
}

// Pay every bounty that is due. With userId, only those where the user is the referrer or the referee.
export async function settleBounties(db, c, now, { userId = null, limit = 20 } = {}) {
  const rows = userId
    ? await db.prepare("SELECT referee_id FROM referrals WHERE state = 'qualified' AND eligible_at <= ? AND (referrer_id = ? OR referee_id = ?) LIMIT ?").bind(now, userId, userId, limit).all()
    : await db.prepare("SELECT referee_id FROM referrals WHERE state = 'qualified' AND eligible_at <= ? ORDER BY eligible_at LIMIT ?").bind(now, limit).all();
  const out = [];
  for (const r of rows.results) out.push({ referee: r.referee_id, ...(await payBounty(db, c, r.referee_id, now)) });
  return out;
}

// ------------------------------------------------------------------------------------------------
// Promo account: trial allowances ("Spread the knowledge")
// ------------------------------------------------------------------------------------------------

// Trial credit handed out in the last 30 days, net of what expired unused and came back.
export async function promoSpent30d(db, now) {
  const row = await db.prepare(
    "SELECT COALESCE(-SUM(p.amount), 0) AS s FROM postings p JOIN journal j ON j.id = p.journal_id WHERE p.account = 'sys:promo' AND j.created_at > ?",
  ).bind(now - 30 * 86400).first();
  return Math.max(0, row.s);
}

// Give the trial allowance of one invite to the account that redeems it. Once per account, once
// per invite, and only while the site's promo budget lasts: all three are checked again inside
// the batch, so two racing redemptions cannot both pass. The business rules about WHO may redeem
// are in functions/_lib/invites.js; this is only the money.
export async function grantTrial(db, c, { inviteId, userId, now }) {
  const idem = `trial:${userId}`;
  return run(db, idem, async () => {
    const st = await loadState(db, userId);
    if (!st.user || st.user.deleted_at) throw new LedgerError('no_account', 'No such account.');
    const inv = await db.prepare('SELECT * FROM invites WHERE id = ?').bind(inviteId).first();
    if (!inv || inv.redeemed_by || inv.expires_at <= now) throw new LedgerError('bad_invite', 'That invite is not valid any more.');
    const spent = await promoSpent30d(db, now);
    if (spent + c.trialMicro > c.promoBudget30dMicro) throw new LedgerError('promo_budget', 'Trial invites are paused for now. Try again later.');
    const plan = new Plan(db, now, { idem, kind: 'trial', userId, ref: inviteId });
    plan.expect(userId, st.seq);
    plan.guard('SELECT redeemed_by IS NULL AND expires_at > ? FROM invites WHERE id = ?', now, inviteId);
    plan.guard('SELECT trial_at IS NULL FROM users WHERE id = ?', userId);
    plan.guard("SELECT COALESCE(-SUM(p.amount), 0) + ? <= ? FROM postings p JOIN journal j ON j.id = p.journal_id WHERE p.account = 'sys:promo' AND j.created_at > ?",
      c.trialMicro, c.promoBudget30dMicro, now - 30 * 86400);
    const lot = plan.newLot({ userId, kind: 'trial', amount: c.trialMicro, clearsAt: now, fromUserId: inv.inviter_id, expiresAt: now + c.trialSec });
    plan.post('sys:promo', -c.trialMicro);
    plan.post('u:avail', c.trialMicro, userId, lot.id);
    st.lots.push(lot);
    plan.settle(st);
    plan.sql('UPDATE invites SET redeemed_by = ?, redeemed_at = ?, lot_id = ? WHERE id = ?', userId, now, lot.id, inviteId);
    plan.sql('UPDATE users SET trial_at = ?, invited_by = ? WHERE id = ?', now, inv.inviter_id, userId);
    return { plan, result: { granted: c.trialMicro, expiresAt: now + c.trialSec, lotId: lot.id } };
  }, () => { throw new LedgerError('already_trial', 'This account has already used an invite.'); });
}

// Promo credits past their date go back to sys:promo. Runs lazily (per user) and from the sweep.
// The key carries the user's version number, so a hold released into an expired lot later is
// swept again instead of being stranded.
export async function expirePromo(db, now, { userId = null, limit = 50 } = {}) {
  const rows = userId
    ? await db.prepare('SELECT id, user_id FROM lots WHERE user_id = ? AND expires_at IS NOT NULL AND expires_at <= ? AND remaining > 0 LIMIT ?').bind(userId, now, limit).all()
    : await db.prepare('SELECT id, user_id FROM lots WHERE expires_at IS NOT NULL AND expires_at <= ? AND remaining > 0 LIMIT ?').bind(now, limit).all();
  let taken = 0;
  for (const row of rows.results) {
    for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
      const st = await loadState(db, row.user_id);
      const lot = st.lots.find((l) => l.id === row.id);
      if (!lot || lot.remaining <= 0) break;
      const plan = new Plan(db, now, { idem: `promo_expire:${lot.id}:${st.seq}`, kind: 'promo_expire', userId: row.user_id, ref: lot.id });
      plan.expect(row.user_id, st.seq);
      const amount = lot.remaining;
      plan.take([lot], amount);
      plan.post(lot.kind === 'bounty' ? 'sys:bounty' : 'sys:promo', amount);   // back to the account it was issued from
      plan.sql("UPDATE lots SET status = 'expired' WHERE id = ?", lot.id);
      try { await plan.commit(); taken += amount; break; } catch (err) { if (classify(err) === 'error') throw err; }
    }
  }
  return taken;
}

// ------------------------------------------------------------------------------------------------
// Admin and account closing
// ------------------------------------------------------------------------------------------------

// A logged adjustment. Positive adds an 'adjust' lot; negative removes credits (never below zero).
export async function adjust(db, { userId, amount, reason, admin, idem, now }) {
  if (!isInt(amount) || amount === 0) throw new LedgerError('bad_amount');
  if (!reason || String(reason).trim().length < 3) throw new LedgerError('no_reason', 'An adjustment needs a reason.');
  const jidem = `adjust:${idem}`;
  return run(db, jidem, async () => {
    const st = await loadState(db, userId);
    if (!st.user) throw new LedgerError('no_account');
    const plan = new Plan(db, now, { idem: jidem, kind: 'adjust', userId, ref: String(admin || 'admin'), memo: String(reason).slice(0, 300) });
    plan.expect(userId, st.seq);
    if (amount > 0) {
      const lot = plan.newLot({ userId, kind: 'adjust', amount, clearsAt: now });
      plan.post('sys:adjust', -amount);
      plan.post('u:avail', amount, userId, lot.id);
      st.lots.push(lot);
      plan.settle(st);
    } else {
      const have = st.lots.reduce((s, l) => s + l.remaining, 0);
      if (have < -amount) throw new LedgerError('insufficient', 'The account has fewer credits than that.', { available: have });
      plan.take(spendOrder(st.lots, now), -amount);
      plan.post('sys:adjust', -amount);
    }
    return { plan, result: { amount } };
  });
}

// Closing an account gives up whatever is left and writes off any debt, so no user balance survives.
export async function forfeitAll(db, userId, now) {
  await sweepExpiredHolds(db, now + 10 ** 9, 100, userId);   // close every open hold first
  await returnGiftLinks(db, now + 10 ** 9, { userId, limit: 100 });   // and take back every unclaimed gift link
  const idem = `forfeit:${userId}`;
  return run(db, idem, async () => {
    const st = await loadState(db, userId);
    const have = st.lots.reduce((s, l) => s + l.remaining, 0);
    if (have === 0 && st.debt === 0) return { result: { forfeited: 0 } };
    const plan = new Plan(db, now, { idem, kind: 'forfeit', userId });
    plan.expect(userId, st.seq);
    plan.take(st.lots, have);
    if (st.debt > 0) plan.post('u:debt', st.debt, userId);
    plan.post('sys:forfeit', have - st.debt);
    return { plan, result: { forfeited: have, debtWrittenOff: st.debt } };
  });
}

export async function history(db, userId, limit = 50) {
  const rows = await db.prepare(
    'SELECT j.id, j.kind, j.created_at, j.ref, j.memo, SUM(p.amount) AS delta FROM postings p JOIN journal j ON j.id = p.journal_id '
    + "WHERE p.user_id = ? GROUP BY j.id HAVING delta <> 0 OR j.kind IN ('gift', 'gift_claim') ORDER BY j.created_at DESC, j.rowid DESC LIMIT ?",
  ).bind(userId, Math.min(Math.max(1, limit), 200)).all();
  return rows.results.map((r) => ({ id: r.id, kind: r.kind, at: r.created_at, delta: r.delta, memo: r.kind === 'adjust' || r.kind === 'gift_return' ? r.memo : null }));
}

// ------------------------------------------------------------------------------------------------
// Self-check: the invariants, straight from the tables. Used by the tests and by /api/admin/sweep.
// ------------------------------------------------------------------------------------------------
export async function verifyLedger(db) {
  const problems = [];
  const total = await db.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM postings').first();
  if (total.s !== 0) problems.push(`postings sum to ${total.s}, not 0`);
  const bad = await db.prepare('SELECT journal_id, SUM(amount) AS s FROM postings GROUP BY journal_id HAVING s <> 0 LIMIT 5').all();
  for (const r of bad.results) problems.push(`journal ${r.journal_id} sums to ${r.s}`);
  const users = await db.prepare(
    'SELECT h.user_id, h.avail, h.held, h.debt, '
    + '(SELECT COALESCE(SUM(remaining), 0) FROM lots WHERE user_id = h.user_id) AS lots, '
    + "(SELECT COALESCE(SUM(amount), 0) FROM holds WHERE user_id = h.user_id AND state = 'open') AS holds, "
    + "(SELECT COALESCE(SUM(amount), 0) FROM postings WHERE user_id = h.user_id AND account = 'u:avail') AS p_avail, "
    + "(SELECT COALESCE(SUM(amount), 0) FROM postings WHERE user_id = h.user_id AND account = 'u:held') AS p_held, "
    + "(SELECT COALESCE(SUM(amount), 0) FROM postings WHERE user_id = h.user_id AND account = 'u:debt') AS p_debt "
    + 'FROM ledger_heads h',
  ).all();
  for (const u of users.results) {
    if (u.avail !== u.lots || u.avail !== u.p_avail) problems.push(`user ${u.user_id}: avail head ${u.avail}, lots ${u.lots}, postings ${u.p_avail}`);
    if (u.held !== u.holds || u.held !== u.p_held) problems.push(`user ${u.user_id}: held head ${u.held}, holds ${u.holds}, postings ${u.p_held}`);
    if (u.debt !== -u.p_debt) problems.push(`user ${u.user_id}: debt head ${u.debt}, postings ${u.p_debt}`);
  }
  const lotSum = await db.prepare('SELECT lot_id, SUM(amount) AS s, (SELECT remaining FROM lots WHERE id = postings.lot_id) AS r FROM postings WHERE lot_id IS NOT NULL GROUP BY lot_id HAVING s <> r LIMIT 5').all();
  for (const r of lotSum.results) problems.push(`lot ${r.lot_id}: postings ${r.s}, remaining ${r.r}`);
  // credits waiting in gift links: the escrow account must hold exactly what the open links say
  const escrow = await db.prepare("SELECT (SELECT COALESCE(SUM(amount), 0) FROM postings WHERE account = 'sys:gift_escrow') AS held, (SELECT COALESCE(SUM(amount), 0) FROM gift_links WHERE state = 'open') AS open").first();
  if (escrow.held !== escrow.open) problems.push(`gift escrow holds ${escrow.held}, open links say ${escrow.open}`);
  const guard = await db.prepare('SELECT COUNT(*) AS n FROM guard').first();
  if (guard.n !== 0) problems.push('guard table is not empty');
  return problems;
}
