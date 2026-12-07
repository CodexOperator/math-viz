// POST /api/account/delete { confirm: "DELETE" }: closes the account. Needs a recent sign-in.
import { route } from '../../_lib/route.js';
import { HttpError, SESSION_COOKIE, clearCookie, json, readJson } from '../../_lib/http.js';
import { requireReauth } from '../../_lib/session.js';
import { deleteAccount } from '../../_lib/users.js';

export const onRequestPost = route(async ({ request, env, session, now }) => {
  const { value } = await readJson(request, 500);
  if (value.confirm !== 'DELETE') throw new HttpError(400, 'confirm', 'Type DELETE to confirm.');
  requireReauth(env, session, now);
  const out = await deleteAccount(env, session.userId, now);
  return json({ ok: true, forfeited: out.forfeited || 0 }, 200, { 'set-cookie': clearCookie(SESSION_COOKIE) });
}, { write: 'csrf' });
