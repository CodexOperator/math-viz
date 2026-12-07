// POST /api/pay/checkout { cents, turnstile? } -> { url }: a Stripe-hosted, one-time payment page.
import { route } from '../../_lib/route.js';
import { readJson } from '../../_lib/http.js';
import { createCheckout } from '../../_lib/stripe.js';

export const onRequestPost = route(async ({ request, env, session, now }) => {
  const { value } = await readJson(request, 4000);
  return createCheckout(env, request, session, value, now);
}, { write: 'csrf' });
