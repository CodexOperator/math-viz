// POST /api/admin/adjust { user, credits, reason, key }  (Authorization: Bearer ADMIN_TOKEN)
// Adds or removes credits by hand. Every adjustment is a journal row with its reason.
import { route, requireAdmin } from '../../_lib/route.js';
import { HttpError, readJson } from '../../_lib/http.js';
import { adjust, getBalances } from '../../_lib/ledger.js';

export const onRequestPost = route(async ({ request, env, now }) => {
  requireAdmin(env, request);
  const { value } = await readJson(request, 2000);
  const u = await env.DB.prepare('SELECT id FROM users WHERE id = ? OR code = ?').bind(String(value.user || ''), String(value.user || '').toUpperCase()).first();
  if (!u) throw new HttpError(404, 'no_account', 'No such account.');
  if (typeof value.key !== 'string' || value.key.length < 8) throw new HttpError(400, 'bad_key', 'Send a unique key so a retry is not applied twice.');
  const out = await adjust(env.DB, { userId: u.id, amount: Math.round(Number(value.credits) * 1e6), reason: value.reason, admin: 'admin', idem: value.key, now });
  return { duplicate: !!out.duplicate, balances: await getBalances(env.DB, u.id, now) };
});
