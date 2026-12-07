// Runs before every route under this folder: security headers on the way out, and a blanket
// rule that anything other than a read must come from this site. The Stripe webhook (signed by
// Stripe) and the admin routes (bearer token, no cookies) are the two exceptions.

import { fail, sameOrigin, securityHeaders } from '../_lib/http.js';

const OPEN = [/^\/api\/pay\/webhook$/, /^\/api\/admin\//];

export async function onRequest(context) {
  const { request, env } = context;
  const path = new URL(request.url).pathname;
  const read = request.method === 'GET' || request.method === 'HEAD';
  if (request.method === 'OPTIONS') return securityHeaders(new Response(null, { status: 204 }));   // no CORS: other origins get nothing
  if (!read && !OPEN.some((re) => re.test(path)) && !sameOrigin(env, request)) {
    return securityHeaders(fail(403, 'bad_origin', 'This request did not come from the site.'));
  }
  const res = await context.next();
  return securityHeaders(res);
}
