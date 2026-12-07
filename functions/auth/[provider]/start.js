// GET /auth/<provider>/start?intent=login|link|reauth&return=/path&ref=CODE&ts=<turnstile token>
import { beginOAuth } from '../../_lib/oauth.js';
import { configured, fail } from '../../_lib/http.js';
import { errorResponse } from '../../_lib/route.js';

export async function onRequestGet(context) {
  if (!configured(context.env)) return fail(503, 'not_configured', 'The account service is not set up.');
  try { return await beginOAuth(context, context.params.provider); } catch (err) { return errorResponse(err); }
}
