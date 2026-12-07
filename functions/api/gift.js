// POST /api/gift { to: "<account code>", credits: <number>, key: "<idempotency key>" }
import { route } from '../_lib/route.js';
import { HttpError, readJson } from '../_lib/http.js';
import { limit } from '../_lib/guardrails.js';
import { gift, getBalances } from '../_lib/ledger.js';

export const onRequestPost = route(async ({ request, env, session, now, c }) => {
  const { value } = await readJson(request, 1000);
  const credits = Number(value.credits);
  if (!Number.isFinite(credits) || credits <= 0 || credits > 1e9) throw new HttpError(400, 'bad_amount', 'Enter how many credits to send.');
  const key = typeof value.key === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(value.key) ? value.key : null;
  if (!key) throw new HttpError(400, 'bad_key', 'Missing request key.');
  await limit(env, `gift:${session.userId}`, 20, 3600, now);
  const amount = Math.round(credits * 1e6);
  const out = await gift(env.DB, c, { fromId: session.userId, toCode: String(value.to || '').trim().toUpperCase(), amount, idem: key, now });
  return { sent: amount, duplicate: !!out.duplicate, balances: await getBalances(env.DB, session.userId, now) };
}, { write: 'csrf' });
