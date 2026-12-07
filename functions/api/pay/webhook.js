// POST /api/pay/webhook: Stripe calls this. Authenticated by the Stripe-Signature header alone.
import { configured, fail, json, readBodyLimited } from '../../_lib/http.js';
import { errorResponse } from '../../_lib/route.js';
import { webhook } from '../../_lib/stripe.js';
import { nowSec } from '../../_lib/util.js';

export async function onRequestPost({ request, env }) {
  if (!configured(env)) return fail(503, 'not_configured', 'Not set up.');
  try {
    const raw = new TextDecoder().decode(await readBodyLimited(request, 1_000_000));   // the exact bytes Stripe signed
    return json({ ok: true, ...(await webhook(env, raw, request.headers.get('stripe-signature'), nowSec())) });
  } catch (err) {
    return errorResponse(err);
  }
}
