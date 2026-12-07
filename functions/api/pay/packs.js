// GET /api/pay/packs: what can be bought. Public.
import { route } from '../../_lib/route.js';
import { packs, stripeReady } from '../../_lib/stripe.js';

export const onRequestGet = route(async ({ env }) => ({ enabled: stripeReady(env), ...packs(env) }));
