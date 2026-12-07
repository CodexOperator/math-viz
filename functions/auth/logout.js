// POST /auth/logout { everywhere?: true }
import { route } from '../_lib/route.js';
import { json } from '../_lib/http.js';
import { destroyAllSessions, destroySession } from '../_lib/session.js';
import { audit } from '../_lib/users.js';

export const onRequestPost = route(async ({ request, env, session, now }) => {
  let everywhere = false;
  try { everywhere = (await request.json()).everywhere === true; } catch { /* no body: this device only */ }
  const cookie = everywhere ? await destroyAllSessions(env, session.userId) : await destroySession(env, session);
  await audit(env, session.userId, everywhere ? 'logout_all' : 'logout', null, now);
  return json({ ok: true }, 200, { 'set-cookie': cookie });
}, { write: 'csrf' });
