// POST /api/admin/freeze { user, state }  state: null | "admin" | "locked"   (Bearer ADMIN_TOKEN)
// "admin" pauses gifts, purchases and bounties. "locked" also stops spending.
import { route, requireAdmin } from '../../_lib/route.js';
import { HttpError, readJson } from '../../_lib/http.js';
import { audit } from '../../_lib/users.js';

export const onRequestPost = route(async ({ request, env, now }) => {
  requireAdmin(env, request);
  const { value } = await readJson(request, 1000);
  if (![null, 'admin', 'locked'].includes(value.state)) throw new HttpError(400, 'bad_state', 'state must be null, "admin" or "locked".');
  const u = await env.DB.prepare('SELECT id FROM users WHERE id = ? OR code = ?').bind(String(value.user || ''), String(value.user || '').toUpperCase()).first();
  if (!u) throw new HttpError(404, 'no_account', 'No such account.');
  await env.DB.prepare('UPDATE users SET frozen = ? WHERE id = ?').bind(value.state, u.id).run();
  await audit(env, u.id, 'admin_freeze', String(value.state), now);
  return { user: u.id, frozen: value.state };
});
