// GET /api/account/export: everything held about the signed-in account, as a JSON download.
import { route } from '../../_lib/route.js';
import { exportAccount } from '../../_lib/users.js';

export const onRequestGet = route(async ({ env, session, now }) => {
  const data = await exportAccount(env, session.userId, now);
  return new Response(JSON.stringify(data, null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-disposition': 'attachment; filename="my-account.json"' },
  });
}, { auth: true });
