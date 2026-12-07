// The static site ships js/account/probe/status.json saying {"platform": false}. On Cloudflare
// Pages this function answers the same address instead and says true, which is how the page
// learns, without a failed request, that the account service exists.

import { configured } from '../../../_lib/http.js';

export function onRequestGet(context) {
  if (context.params.file !== 'status.json') return context.next();
  return new Response(JSON.stringify({ platform: configured(context.env), v: 1 }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
