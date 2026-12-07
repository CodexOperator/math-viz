// The only account code every visitor loads. It asks one small static file whether an account
// service exists behind this site. On plain static hosting (GitHub Pages, a local file server) the
// file says no, and nothing else happens: no button, no further requests, no errors.
// On Cloudflare Pages a function answers for the same address and says yes; only then is the
// account code (js/account/account.js) and its stylesheet loaded.
//
// CONTRACT for other code on the site (all optional, all safe on static hosting):
//   window.mvAccount            undefined until the service is found; then
//   mvAccount.state()           -> the last /api/me answer ({ signedIn, balances, csrf, ... })
//   mvAccount.open(view?)       -> opens the account sheet ('buy', 'spread', 'invite', ...)
//   mvAccount.state().llm       -> false when the site pays for no model calls: use the visitor's own key, in the browser
//   mvAccount.refresh()         -> re-reads /api/me (call after a metered request)
//   mvAccount.llm(body, opts?)  -> fetch('/api/llm') with the CSRF header set; see docs/platform/api.md
//   document event 'mv:account' -> fired with detail = state whenever it changes

const mount = document.getElementById('account-mount');

async function serviceExists() {
  try {
    const res = await fetch(new URL('./probe/status.json', import.meta.url), { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) return false;
    const answer = await res.json();
    return !!answer && answer.platform === true;
  } catch {
    return false;
  }
}

if (mount && location.protocol !== 'file:') {
  serviceExists().then((yes) => {
    if (!yes) return;
    import('./account.js').then((m) => m.start(mount)).catch(() => { /* the site works without accounts */ });
  });
}
