// Just enough Ethereum to check a sign-in signature, with no dependencies:
// Keccak-256, secp256k1 public-key recovery, EIP-55 addresses, EIP-191 personal_sign hashing.
// Verification only. There is no signing code and no private key anywhere in the site.
// (tests/platform/eth.test.mjs checks this file against published vectors.)

import { bytesToHex, hexToBytes } from './util.js';

// ---- Keccak-256 (the original Keccak padding, not SHA-3) ---------------------------------------
const MASK64 = (1n << 64n) - 1n;
const RC = (() => {
  const out = [];
  let r = 1;
  for (let round = 0; round < 24; round += 1) {
    let c = 0n;
    for (let j = 0; j < 7; j += 1) {
      r = ((r << 1) ^ ((r >> 7) * 0x71)) & 0xff;
      if (r & 2) c ^= 1n << ((1n << BigInt(j)) - 1n);
    }
    out.push(c);
  }
  return out;
})();
const rotl = (x, n) => (n === 0 ? x : ((x << BigInt(n)) | (x >> BigInt(64 - n))) & MASK64);

function keccakF(s) {
  const C = new Array(5);
  for (let round = 0; round < 24; round += 1) {
    for (let x = 0; x < 5; x += 1) C[x] = s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20];
    for (let x = 0; x < 5; x += 1) {
      const d = C[(x + 4) % 5] ^ rotl(C[(x + 1) % 5], 1);
      for (let y = 0; y < 25; y += 5) s[x + y] ^= d;
    }
    let x = 1; let y = 0; let cur = s[1];
    for (let t = 0; t < 24; t += 1) {
      [x, y] = [y, (2 * x + 3 * y) % 5];
      const i = x + 5 * y;
      const tmp = s[i];
      s[i] = rotl(cur, (((t + 1) * (t + 2)) / 2) % 64);
      cur = tmp;
    }
    for (let yy = 0; yy < 25; yy += 5) {
      const row = [s[yy], s[yy + 1], s[yy + 2], s[yy + 3], s[yy + 4]];
      for (let xx = 0; xx < 5; xx += 1) s[yy + xx] = row[xx] ^ (~row[(xx + 1) % 5] & MASK64 & row[(xx + 2) % 5]);
    }
    s[0] ^= RC[round];
  }
}

export function keccak256(input) {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const rate = 136;
  const padded = new Uint8Array(Math.ceil((data.length + 1) / rate) * rate);
  padded.set(data);
  padded[data.length] ^= 0x01;
  padded[padded.length - 1] ^= 0x80;
  const s = new Array(25).fill(0n);
  const view = new DataView(padded.buffer);
  for (let off = 0; off < padded.length; off += rate) {
    for (let i = 0; i < rate / 8; i += 1) s[i] ^= view.getBigUint64(off + i * 8, true);
    keccakF(s);
  }
  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  for (let i = 0; i < 4; i += 1) ov.setBigUint64(i * 8, s[i], true);
  return out;
}

// ---- secp256k1 --------------------------------------------------------------------------------
export const P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
export const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n, 1n];

const mod = (a, m = P) => { const r = a % m; return r >= 0n ? r : r + m; };

function powMod(b, e, m) {
  let r = 1n; let x = mod(b, m); let k = e;
  while (k > 0n) { if (k & 1n) r = (r * x) % m; x = (x * x) % m; k >>= 1n; }
  return r;
}
const inv = (a, m) => powMod(a, m - 2n, m);

// Jacobian points [X, Y, Z]; Z = 0 is the point at infinity.
function dbl([X, Y, Z]) {
  if (Z === 0n || Y === 0n) return [0n, 1n, 0n];
  const A = (X * X) % P; const B = (Y * Y) % P; const C = (B * B) % P;
  const D = mod(2n * ((X + B) * (X + B) - A - C));
  const E = (3n * A) % P; const F = (E * E) % P;
  const X3 = mod(F - 2n * D);
  return [X3, mod(E * (D - X3) - 8n * C), (2n * Y * Z) % P];
}
function add(p, q) {
  if (p[2] === 0n) return q;
  if (q[2] === 0n) return p;
  const [X1, Y1, Z1] = p; const [X2, Y2, Z2] = q;
  const Z1Z1 = (Z1 * Z1) % P; const Z2Z2 = (Z2 * Z2) % P;
  const U1 = (X1 * Z2Z2) % P; const U2 = (X2 * Z1Z1) % P;
  const S1 = (Y1 * Z2 * Z2Z2) % P; const S2 = (Y2 * Z1 * Z1Z1) % P;
  if (U1 === U2) return S1 === S2 ? dbl(p) : [0n, 1n, 0n];
  const H = mod(U2 - U1); const R = mod(S2 - S1);
  const HH = (H * H) % P; const HHH = (H * HH) % P; const V = (U1 * HH) % P;
  const X3 = mod(R * R - HHH - 2n * V);
  return [X3, mod(R * (V - X3) - S1 * HHH), (H * Z1 * Z2) % P];
}
function affine([X, Y, Z]) {
  if (Z === 0n) return null;
  const zi = inv(Z, P); const zi2 = (zi * zi) % P;
  return [(X * zi2) % P, (Y * zi2 * zi) % P];
}
// a*A + b*B in one pass (Shamir's trick). Not constant time: every input here is public.
export function mulAdd(a, A, b, B) {
  const AB = add(A, B);
  let R = [0n, 1n, 0n];
  for (let i = 255; i >= 0; i -= 1) {
    R = dbl(R);
    const x = (a >> BigInt(i)) & 1n; const y = (b >> BigInt(i)) & 1n;
    if (x && y) R = add(R, AB); else if (x) R = add(R, A); else if (y) R = add(R, B);
  }
  return R;
}
export function publicKey(k) {
  return affine(mulAdd(mod(k, N), G, 0n, G));
}

const toBig = (bytes) => BigInt(`0x${bytesToHex(bytes) || '0'}`);
const to32 = (n) => hexToBytes(n.toString(16).padStart(64, '0'));

export function addressOfPoint([x, y]) {
  const pub = new Uint8Array(64);
  pub.set(to32(x), 0); pub.set(to32(y), 32);
  return `0x${bytesToHex(keccak256(pub).slice(12))}`;
}

// Recover the signer's address from a 32-byte hash and a 65-byte signature (r, s, v).
// Returns a lower-case 0x address, or null. High-s signatures are refused (EIP-2 style), so one
// signature has one accepted encoding.
export function recoverAddress(hash, sig) {
  if (!(hash instanceof Uint8Array) || hash.length !== 32 || !(sig instanceof Uint8Array) || sig.length !== 65) return null;
  const r = toBig(sig.slice(0, 32)); const s = toBig(sig.slice(32, 64));
  let v = sig[64];
  if (v === 27 || v === 28) v -= 27;
  if (v !== 0 && v !== 1) return null;
  if (r <= 0n || r >= N || s <= 0n || s > N / 2n) return null;
  if (r >= P) return null;
  const y2 = mod(r * r * r + 7n);
  let y = powMod(y2, (P + 1n) / 4n, P);
  if ((y * y) % P !== y2) return null;
  if (Number(y & 1n) !== v) y = P - y;
  const z = toBig(hash);
  const ri = inv(r, N);
  const u1 = mod(-z * ri, N); const u2 = mod(s * ri, N);
  const Q = affine(mulAdd(u1, G, u2, [r, y, 1n]));
  if (!Q) return null;
  return addressOfPoint(Q);
}

// ---- Addresses and messages --------------------------------------------------------------------
export function isAddress(text) {
  return typeof text === 'string' && /^0x[0-9a-fA-F]{40}$/.test(text);
}

export function toChecksum(address) {
  const lower = address.toLowerCase().slice(2);
  const h = bytesToHex(keccak256(lower));
  let out = '0x';
  for (let i = 0; i < 40; i += 1) out += parseInt(h[i], 16) >= 8 ? lower[i].toUpperCase() : lower[i];
  return out;
}

export function personalHash(message) {
  const body = new TextEncoder().encode(message);
  const head = new TextEncoder().encode(`\u0019Ethereum Signed Message:\n${body.length}`);
  const all = new Uint8Array(head.length + body.length);
  all.set(head); all.set(body, head.length);
  return keccak256(all);
}

// ---- Smart-contract wallets: ERC-1271 and ERC-6492, through a JSON-RPC endpoint ------------------
const MAGIC_1271 = '1626ba7e';
const SUFFIX_6492 = '6492649264926492649264926492649264926492649264926492649264926492';
const pad32 = (hex) => hex.padStart(64, '0');
const padRight = (hex) => hex + '0'.repeat((64 - (hex.length % 64)) % 64);

async function rpc(url, method, params, fetchFn) {
  const res = await fetchFn(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error('rpc_http');
  const j = await res.json();
  if (j.error) return { error: j.error };
  return { result: j.result };
}

function encode1271(hashHex, sigHex) {
  return `0x${MAGIC_1271}${hashHex}${pad32('40')}${pad32((sigHex.length / 2).toString(16))}${padRight(sigHex)}`;
}

// Is `sigHex` a valid signature of `hash` for the contract at `address`? Read-only eth_call.
export async function contractSignatureValid({ rpcUrl, address, hash, sigHex, validator, fetchFn = fetch }) {
  const hashHex = bytesToHex(hash);
  let sig = sigHex.toLowerCase().replace(/^0x/, '');
  const wrapped = sig.endsWith(SUFFIX_6492);
  if (wrapped && validator) {
    // ERC-6492 through a deployed UniversalSigValidator: isValidSig(address,bytes32,bytes) -> bool
    const selector = bytesToHex(keccak256('isValidSig(address,bytes32,bytes)').slice(0, 4));
    const data = `0x${selector}${pad32(address.slice(2).toLowerCase())}${hashHex}${pad32('60')}${pad32((sig.length / 2).toString(16))}${padRight(sig)}`;
    const out = await rpc(rpcUrl, 'eth_call', [{ to: validator, data }, 'latest'], fetchFn);
    return !out.error && typeof out.result === 'string' && /^0x0{63}1$/.test(out.result);
  }
  if (wrapped) {
    // No validator configured: accept only wallets that are already deployed, using the inner signature.
    // Layout: abi.encode(address factory, bytes calldata, bytes signature) ++ magic
    const body = sig.slice(0, -64);
    try {
      const off = Number(BigInt(`0x${body.slice(128, 192)}`)) * 2;
      const len = Number(BigInt(`0x${body.slice(off, off + 64)}`)) * 2;
      sig = body.slice(off + 64, off + 64 + len);
      if (sig.length !== len) return false;
    } catch { return false; }
  }
  const code = await rpc(rpcUrl, 'eth_getCode', [address, 'latest'], fetchFn);
  if (code.error || !code.result || code.result === '0x') return false;
  const out = await rpc(rpcUrl, 'eth_call', [{ to: address, data: encode1271(hashHex, sig) }, 'latest'], fetchFn);
  return !out.error && typeof out.result === 'string' && out.result.toLowerCase().startsWith(`0x${MAGIC_1271}`) && out.result.length === 66;
}

// The full check. An ordinary key signature is tried first (no network; also right for EIP-7702
// accounts, whose key still signs). Only if that fails, and an RPC endpoint is configured for the
// chain, the address is asked as a contract (ERC-1271, and ERC-6492 for wrapped signatures).
export async function verifyWalletSignature({ address, message, signature, chainId, env, fetchFn = fetch }) {
  const hash = personalHash(message);
  let sigHex = String(signature || '');
  if (!/^0x([0-9a-fA-F]{2})+$/.test(sigHex) || sigHex.length > 2 + 2 * 8192) return { ok: false, how: 'bad_signature' };
  sigHex = sigHex.slice(2);
  if (sigHex.length === 130) {
    const got = recoverAddress(hash, hexToBytes(sigHex));
    if (got && got === address.toLowerCase()) return { ok: true, how: 'eoa' };
  }
  const rpcUrl = env && env[`ETH_RPC_${chainId}`];
  if (!rpcUrl) return { ok: false, how: sigHex.length === 130 ? 'mismatch' : 'contract_wallets_off' };
  try {
    const okc = await contractSignatureValid({ rpcUrl, address, hash, sigHex, validator: env[`ERC6492_VALIDATOR_${chainId}`], fetchFn });
    return { ok: okc, how: okc ? 'erc1271' : 'mismatch' };
  } catch {
    return { ok: false, how: 'rpc_failed' };
  }
}
