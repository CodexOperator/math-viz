// GET /auth/<provider>/callback: the redirect URI registered with each provider.
import { finishOAuth } from '../../_lib/oauth.js';
import { configured, fail } from '../../_lib/http.js';
import { errorResponse } from '../../_lib/route.js';

export async function onRequestGet(context) {
  if (!configured(context.env)) return fail(503, 'not_configured', 'The account service is not set up.');
  try { return await finishOAuth(context, context.params.provider); } catch (err) { return errorResponse(err); }
}
