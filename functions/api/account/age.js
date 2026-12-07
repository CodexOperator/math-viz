// POST /api/account/age { birthYear }: the neutral age screen. Stores one bit, never the year.
import { route } from '../../_lib/route.js';
import { readJson } from '../../_lib/http.js';
import { answerAge } from '../../_lib/age.js';

export const onRequestPost = route(async ({ request, env, session, now, c }) => {
  const { value } = await readJson(request, 200);
  return answerAge(env, c, session, value, now);
}, { write: 'csrf' });
