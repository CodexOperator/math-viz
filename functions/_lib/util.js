// Small crypto and encoding helpers on Web Crypto, so Pages Functions and the Node tests share them.

const enc = new TextEncoder();

export function bytesToB64url(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < arr.length; i += 1) s += String.fromCharCode(arr[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function b64urlToBytes(text) {
  const pad = text.length % 4 === 0 ? '' : '='.repeat(4 - (text.length % 4));
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToHex(bytes) {
  let s = '';
  for (const b of bytes) s += b.toString(16).padStart(2, '0');
  return s;
}

export function hexToBytes(hex) {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (h.length % 2 || /[^0-9a-fA-F]/.test(h)) throw new Error('bad hex');
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function randomToken(bytes = 32) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return bytesToB64url(buf);
}

const ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0 O 1 I, so a code can be read aloud

export function randomCode(len = 10) {
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  let s = '';
  for (const b of buf) s += ALNUM[b % 32];
  return s;
}

export function randomAlnum(len = 24) {
  const set = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  while (s.length < len) {
    const buf = new Uint8Array(len * 2);
    crypto.getRandomValues(buf);
    for (const b of buf) { if (b < 248 && s.length < len) s += set[b % 62]; }
  }
  return s;
}

export async function sha256Hex(text) {
  const data = typeof text === 'string' ? enc.encode(text) : text;
  return bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
}

export async function sha256B64url(text) {
  return bytesToB64url(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

export async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return bytesToHex(new Uint8Array(await crypto.subtle.sign('HMAC', key, typeof text === 'string' ? enc.encode(text) : text)));
}

// Compares two strings without an early exit. Lengths may leak; the contents do not.
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i += 1) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

export function cleanName(raw, fallback = '') {
  const text = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60);
  return text || fallback;
}

export function nowSec() {
  return Math.floor(Date.now() / 1000);
}

// A keyed hash of something we must compare but should not keep (IP address, card fingerprint).
export async function keyedHash(env, kind, value) {
  if (!value || !env || !env.HASH_SECRET) return null;
  return (await hmacHex(env.HASH_SECRET, `${kind}:${value}`)).slice(0, 32);
}
