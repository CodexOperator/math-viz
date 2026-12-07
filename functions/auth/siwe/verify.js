// POST /auth/siwe/verify { message, signature } -> { notice }
import { route } from '../../_lib/route.js';
import { walletOn } from '../../_lib/config.js';
import { HttpError, readJson } from '../../_lib/http.js';
import { verifySiwe } from '../../_lib/siwe.js';

export const onRequestPost = route(async ({ context, request, env }) => {
  if (!walletOn(env)) throw new HttpError(404, 'no_provider', 'Wallet sign-in is off.');
  const { value } = await readJson(request, 24000);
  const done = await verifySiwe(context, value);
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  for (const c of done.cookies) headers.append('set-cookie', c);
  return new Response(JSON.stringify({ ok: true, notice: done.notice }), { status: 200, headers });
}, { write: 'origin' });
