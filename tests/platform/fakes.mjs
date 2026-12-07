// In-memory stand-ins for Cloudflare bindings and for the outside world. No npm packages:
// the D1 fake is node:sqlite (real SQLite, so CHECKs, triggers and UNIQUE behave as on D1).

import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');

// A seeded random number generator, so a failing interleaving can be replayed.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// D1 lookalike. Every call (first/all/run/batch) is one atomic step, as on D1. Before each step
// the fake awaits `db.gate()`, which tests replace to shuffle the order of concurrent requests.
export class FakeD1 {
  constructor() {
    this.sql = new DatabaseSync(':memory:');
    this.gate = async () => {};
    this.calls = 0;
    const dir = path.join(ROOT, 'migrations');
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) this.sql.exec(readFileSync(path.join(dir, f), 'utf8'));
  }

  prepare(text) { return new Stmt(this, text, []); }

  async batch(stmts) {
    await this.gate();
    this.calls += 1;
    this.sql.exec('BEGIN');
    try {
      const out = stmts.map((s) => s._exec());
      this.sql.exec('COMMIT');
      return out;
    } catch (err) {
      this.sql.exec('ROLLBACK');
      throw new Error(`D1_ERROR: ${err.message}`);
    }
  }

  async exec(text) { this.sql.exec(text); return { count: 1 }; }

  // Test helper: run SQL at once, outside the gate.
  q(text, ...binds) { return this.sql.prepare(text).all(...binds); }
}

class Stmt {
  constructor(db, text, binds) { this.db = db; this.text = text; this.binds = binds; }
  bind(...values) { return new Stmt(this.db, this.text, values.map((v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v))); }
  _exec() {
    const st = this.db.sql.prepare(this.text);
    if (/^\s*(SELECT|WITH)/i.test(this.text) || /\bRETURNING\b/i.test(this.text)) {
      return { success: true, results: st.all(...this.binds), meta: { changes: 0 } };
    }
    const r = st.run(...this.binds);
    return { success: true, results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  }
  async _step() {
    await this.db.gate();
    this.db.calls += 1;
    try { return this._exec(); } catch (err) { throw new Error(`D1_ERROR: ${err.message}`); }
  }
  async all() { return this._step(); }
  async run() { return this._step(); }
  async first(col) {
    const r = await this._step();
    const row = r.results[0];
    if (!row) return null;
    return col ? row[col] : row;
  }
}

// Runs the given async jobs "at once": each D1 step of each job waits its turn, and the turn
// order is drawn from the seeded generator. Returns the settled results in job order.
export async function interleave(db, rand, jobs) {
  const waiting = [];
  let running = 0;
  let wake = null;
  const prev = db.gate;
  db.gate = () => new Promise((resolve) => { waiting.push(resolve); if (wake) wake(); });
  const results = jobs.map((job) => {
    running += 1;
    return Promise.resolve().then(job).then(
      (value) => { running -= 1; if (wake) wake(); return { ok: true, value }; },
      (error) => { running -= 1; if (wake) wake(); return { ok: false, error }; },
    );
  });
  // Let every job reach its first gate (or finish), then release one waiter at a time.
  for (;;) {
    for (let i = 0; i < 6; i += 1) await new Promise((r) => setImmediate(r));
    if (running === 0 && waiting.length === 0) break;
    if (waiting.length === 0) { await new Promise((r) => { wake = r; }); wake = null; continue; }
    const i = Math.floor(rand() * waiting.length);
    const [go] = waiting.splice(i, 1);
    go();
  }
  db.gate = prev;
  return Promise.all(results);
}

export class FakeKV {
  constructor() { this.map = new Map(); }
  async get(key, type) { const v = this.map.get(key); if (v == null) return null; return type === 'json' ? JSON.parse(v) : v; }
  async put(key, value) { this.map.set(key, String(value)); }
  async delete(key) { this.map.delete(key); }
}

// A fake `fetch`: routes are [matcher, handler]. Unmatched URLs throw, so no test reaches the network.
export function fakeFetch(routes) {
  const log = [];
  const fn = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
    const headers = new Headers(init.headers || (typeof input === 'object' ? input.headers : undefined));
    const body = init.body == null ? '' : (typeof init.body === 'string' ? init.body : init.body instanceof URLSearchParams ? init.body.toString() : init.body);
    const call = { url, method, headers, body };
    log.push(call);
    for (const [match, handler] of routes) {
      const hit = typeof match === 'string' ? url.startsWith(match) : match.test(url);
      if (hit) {
        const out = await handler(call);
        if (out instanceof Response) return out;
        return new Response(JSON.stringify(out), { status: 200, headers: { 'content-type': 'application/json' } });
      }
    }
    throw new Error(`fakeFetch: no route for ${method} ${url}`);
  };
  fn.log = log;
  return fn;
}

// The launch defaults switch most sign-in providers off and use launch-sized money rules. The
// older suites exercise EVERY provider and small round amounts, so they opt in with these.
export const ALL_PROVIDERS = { AUTH_PROVIDERS: 'google,github,x,facebook,instagram,ethereum' };
export const NO_AGE_GATE = { AGE_GATE: '0' };          // the launch suite tests the gate; the older suites are about other things
export const SMALL_MONEY = {
  ...NO_AGE_GATE, MIN_PURCHASE_CENTS: '500', CLEARING_DAYS: '21', BOUNTY_CENTS: '500', BOUNTY_THRESHOLD_CENTS: '501', BOUNTY_EXPIRY_DAYS: '3650',
  GIFT_MAX_CENTS: '100000', GIFT_MONTH_CENTS: '10000', GIFT_IN_MONTH_CENTS: '10000000', MAX_BALANCE_CENTS: '100000000', GIFT_LINKS: '1',
  STRIPE_FEE_BPS: '0', STRIPE_FEE_FIXED_CENTS: '0', FIRST_PURCHASE_MAX_CENTS: '20000', NEW_ACCOUNT_DAY_CENTS: '50000', EFW_AUTO_REFUND_MAX_CENTS: '0',
};
// A made-up AWS identity for the Bedrock upstream. Not real credentials.
export const BEDROCK_ENV = { LLM_UPSTREAM: 'bedrock', BEDROCK_REGION: 'us-east-1', BEDROCK_ACCESS_KEY_ID: 'AKIDTESTTESTTESTTEST', BEDROCK_SECRET_ACCESS_KEY: 'test-secret-do-not-leak-0123456789abcdef' };
export const BEDROCK_URL = 'https://bedrock-mantle.us-east-1.api.aws/anthropic/v1/messages';

export function baseEnv(extra = {}) {
  return {
    DB: new FakeD1(),
    KV: new FakeKV(),
    HASH_SECRET: 'test-hash-secret-0123456789abcdef',
    SITE_ORIGIN: 'https://site.test',
    ...extra,
  };
}

// --- a tiny test runner -------------------------------------------------------------------------
const tests = [];
export function test(name, fn) { tests.push({ name, fn }); }

export async function runAll(label) {
  let pass = 0; const failed = [];
  for (const t of tests) {
    try { await t.fn(); pass += 1; } catch (err) { failed.push({ name: t.name, err }); }
  }
  for (const f of failed) console.error(`  FAIL ${label}: ${f.name}\n    ${String((f.err && f.err.stack) || f.err).split('\n').slice(0, 3).map((l) => l.replace(/file:\/\/.*\/(functions|tests)\//, '$1/')).join('\n    ')}`);
  return { label, pass, fail: failed.length, total: tests.length };
}

export function eq(a, b, msg) {
  const x = JSON.stringify(a); const y = JSON.stringify(b);
  if (x !== y) throw new Error(`${msg || 'not equal'}: got ${x}, want ${y}`);
}
export function ok(v, msg) { if (!v) throw new Error(msg || 'expected a truthy value'); }
export async function rejects(fn, code, msg) {
  try { await fn(); } catch (err) {
    if (code && err.code !== code) throw new Error(`${msg || 'wrong error'}: got ${err.code || err.message}, want ${code}`);
    return err;
  }
  throw new Error(`${msg || 'expected a rejection'}${code ? ` (${code})` : ''}`);
}
