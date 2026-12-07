// POST /api/account/unlink { provider }: removes one sign-in. The last one cannot be removed.
import { route } from '../../_lib/route.js';
import { readJson } from '../../_lib/http.js';
import { requireReauth } from '../../_lib/session.js';
import { listIdentities, unlinkIdentity } from '../../_lib/users.js';

export const onRequestPost = route(async ({ request, env, session, now }) => {
  const { value } = await readJson(request, 500);
  requireReauth(env, session, now);
  await unlinkIdentity(env, session.userId, String(value.provider || ''), now);
  return { identities: await listIdentities(env, session.userId) };
}, { write: 'csrf' });
