// GET /api/history: the signed-in user's ledger lines, newest first.
import { route } from '../_lib/route.js';
import { history } from '../_lib/ledger.js';

export const onRequestGet = route(async ({ env, session }) => {
  const purchases = await env.DB.prepare("SELECT id, amount_cents, currency, credits, status, created_at, receipt_url FROM purchases WHERE user_id = ? AND status <> 'created' ORDER BY created_at DESC LIMIT 50").bind(session.userId).all();
  return { history: await history(env.DB, session.userId, 100), purchases: purchases.results };
}, { auth: true });
