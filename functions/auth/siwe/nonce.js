// POST /auth/siwe/nonce { address, chainId, intent?, ref?, turnstile? } -> { message }
import { route } from '../../_lib/route.js';
import { walletOn } from '../../_lib/config.js';
import { HttpError, json, readJson } from '../../_lib/http.js';
import { issueNonce } from '../../_lib/siwe.js';

export const onRequestPost = route(async ({ context, request, env }) => {
  if (!walletOn(env)) throw new HttpError(404, 'no_provider', 'Wallet sign-in is off.');
  const { value } = await readJson(request, 2000);
  const { message, cookie } = await issueNonce(context, value);
  return json({ ok: true, message }, 200, { 'set-cookie': cookie });
}, { write: 'origin' });
