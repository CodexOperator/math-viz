// POST /api/admin/sweep  (Bearer ADMIN_TOKEN): housekeeping that a cron would do. Pages has no cron,
// so call this from any scheduler (a tiny cron Worker, or a monitoring ping) once an hour.
// It releases dead holds, pays due bounties, clears old rows and checks the ledger's invariants.
import { route, requireAdmin } from '../../_lib/route.js';
import { expirePromo, returnGiftLinks, sweepExpiredHolds, verifyLedger } from '../../_lib/ledger.js';
import { settleDue } from '../../_lib/stripe.js';

export const onRequestPost = route(async ({ request, env, now }) => {
  requireAdmin(env, request);
  const holds = await sweepExpiredHolds(env.DB, now, 100);
  const bounties = await settleDue(env, now);
  const promoExpired = await expirePromo(env.DB, now, { limit: 100 });
  const giftLinksReturned = await returnGiftLinks(env.DB, now, { limit: 100 });
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM auth_tx WHERE expires_at < ?').bind(now),
    env.DB.prepare("DELETE FROM rate WHERE (key LIKE '%:60' AND win < ?) OR (key LIKE '%:600' AND win < ?) OR (key LIKE '%:3600' AND win < ?) OR (key LIKE '%:86400' AND win < ?)")
      .bind(Math.floor(now / 60) - 2, Math.floor(now / 600) - 2, Math.floor(now / 3600) - 2, Math.floor(now / 86400) - 2),
    env.DB.prepare('DELETE FROM stripe_events WHERE received_at < ?').bind(now - 90 * 86400),
    env.DB.prepare('DELETE FROM audit WHERE at < ?').bind(now - 400 * 86400),
    env.DB.prepare('DELETE FROM invites WHERE redeemed_by IS NULL AND expires_at < ?').bind(now - 30 * 86400),
  ]);
  const problems = await verifyLedger(env.DB);
  return { holdsReleased: holds, bountiesChecked: bounties, promoExpired, giftLinksReturned, ledgerOk: problems.length === 0, problems };
});
