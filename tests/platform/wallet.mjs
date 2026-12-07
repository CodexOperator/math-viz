// TEST ONLY: a throwaway wallet that can sign, so the sign-in tests have something to verify.
// The site itself never signs anything and holds no keys; this file is not loaded by any route.

import crypto from 'node:crypto';
import * as E from '../../functions/_lib/eth.js';
import { bytesToHex } from '../../functions/_lib/util.js';

export function walletFromKey(key) {
  const point = E.publicKey(key);
  return { key, address: E.toChecksum(E.addressOfPoint(point)) };
}

const mod = (a, m) => { const r = a % m; return r >= 0n ? r : r + m; };
function inv(a, m) { let r = 1n; let x = mod(a, m); let e = m - 2n; while (e > 0n) { if (e & 1n) r = (r * x) % m; x = (x * x) % m; e >>= 1n; } return r; }

export function signHash(wallet, hash) {
  const z = BigInt(`0x${bytesToHex(hash)}`);
  for (;;) {
    const k = mod(BigInt(`0x${crypto.randomBytes(32).toString('hex')}`), E.N - 1n) + 1n;
    const [x, y] = E.publicKey(k);
    const r = mod(x, E.N);
    if (r === 0n || x >= E.N) continue;
    let s = mod(inv(k, E.N) * (z + r * wallet.key), E.N);
    if (s === 0n) continue;
    let v = Number(y & 1n);
    if (s > E.N / 2n) { s = E.N - s; v ^= 1; }
    return `0x${r.toString(16).padStart(64, '0')}${s.toString(16).padStart(64, '0')}${(27 + v).toString(16)}`;
  }
}

export function signPersonal(wallet, message) {
  return signHash(wallet, E.personalHash(message));
}
