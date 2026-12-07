// Wallet sign-in (Sign-In with Ethereum). The wallet is asked for exactly three things:
//   eth_requestAccounts   which address
//   eth_chainId           which network
//   personal_sign         a signature on one plain-text message written by this site
// It is never asked to send a transaction, approve a token, sign typed data or switch network.
// tools/check-platform.mjs fails if any other wallet method appears in this folder.

const found = new Map();   // rdns or name -> { name, provider }

function remember(detail) {
  if (!detail || !detail.provider || typeof detail.provider.request !== 'function') return;
  const info = detail.info || {};
  const name = typeof info.name === 'string' && info.name ? info.name.slice(0, 40) : 'Browser wallet';
  found.set(typeof info.rdns === 'string' && info.rdns ? info.rdns : name, { name, provider: detail.provider });
}

// EIP-6963: wallets announce themselves; window.ethereum is the older fallback.
export function discoverWallets(waitMs = 250) {
  return new Promise((resolve) => {
    const onAnnounce = (e) => remember(e.detail);
    window.addEventListener('eip6963:announceProvider', onAnnounce);
    try { window.dispatchEvent(new Event('eip6963:requestProvider')); } catch { /* old browser */ }
    setTimeout(() => {
      window.removeEventListener('eip6963:announceProvider', onAnnounce);
      if (!found.size && window.ethereum && typeof window.ethereum.request === 'function') remember({ info: { name: 'Browser wallet' }, provider: window.ethereum });
      resolve([...found.values()]);
    }, waitMs);
  });
}

function utf8Hex(text) {
  let out = '0x';
  for (const b of new TextEncoder().encode(text)) out += b.toString(16).padStart(2, '0');
  return out;
}

export class WalletError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// post(path, body) -> parsed JSON answer of the site's own API. Returns the server's final answer.
export async function signInWithWallet(wallet, { post, chainIds, intent = 'login', ref = null, turnstile = null }) {
  const p = wallet.provider;
  let accounts;
  try {
    accounts = await p.request({ method: 'eth_requestAccounts' });
  } catch (err) {
    throw new WalletError('rejected', err && err.code === 4001 ? 'You closed the wallet request. Nothing was signed.' : 'The wallet did not share an address.');
  }
  const address = Array.isArray(accounts) ? accounts[0] : null;
  if (typeof address !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(address)) throw new WalletError('no_address', 'The wallet did not share an address.');
  const chainId = parseInt(await p.request({ method: 'eth_chainId' }), 16);
  if (!chainIds.includes(chainId)) {
    throw new WalletError('wrong_chain', `Your wallet is on another network. Switch it to ${chainIds.includes(1) ? 'Ethereum mainnet' : `chain ${chainIds[0]}`} in the wallet, then try again. This site will not ask the wallet to switch.`);
  }
  const issued = await post('/auth/siwe/nonce', { address, chainId, intent, ref, turnstile });
  if (!issued.ok) throw new WalletError(issued.error.code, issued.error.message);
  const message = issued.message;
  // Show-your-work check: only sign text that names this very site.
  if (typeof message !== 'string' || !message.includes(`${location.host} wants you to sign in with your Ethereum account:`)) throw new WalletError('bad_message', 'The sign-in message looked wrong, so nothing was signed.');
  let signature;
  try {
    signature = await p.request({ method: 'personal_sign', params: [utf8Hex(message), address] });
  } catch (err) {
    throw new WalletError('rejected', err && err.code === 4001 ? 'You declined to sign. You are not signed in.' : 'The wallet could not sign the message.');
  }
  const done = await post('/auth/siwe/verify', { message, signature });
  if (!done.ok) throw new WalletError(done.error.code, done.error.message);
  return done;
}

// Every sentence the wallet sign-in shows. Wallet sign-in is OFF at launch (AUTH_PROVIDERS); the
// words are kept here, not in account.js, so the screens about credits never use the word.
export const WALLET_TEXT = {
  heading: 'Or use a wallet',
  providerName: 'Ethereum wallet',
  none: 'No Ethereum wallet was found in this browser.',
  check: 'Check your wallet: it should show a message to sign that begins with this site’s address.',
  failed: 'Wallet sign-in did not finish.',
  note: ['Signing in with a wallet asks you to sign one short text message. It is free and it is ', 'not a transaction', ': it cannot move, spend or approve anything. If your wallet shows a request to send, approve or switch network, decline it. This site never asks for that, and never for a seed phrase or private key.'],
};
