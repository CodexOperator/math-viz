// Keccak, secp256k1 recovery and EIP-55 against published vectors and against Node's own curve code.

import crypto from 'node:crypto';
import { test, runAll, eq, ok } from './fakes.mjs';
import * as E from '../../functions/_lib/eth.js';
import { bytesToHex, hexToBytes } from '../../functions/_lib/util.js';
import { signPersonal, walletFromKey } from './wallet.mjs';

test('keccak256 matches the known vectors', () => {
  eq(bytesToHex(E.keccak256('')), 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
  eq(bytesToHex(E.keccak256('abc')), '4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45');
  // a function selector everybody knows: transfer(address,uint256) -> a9059cbb
  eq(bytesToHex(E.keccak256('transfer(address,uint256)')).slice(0, 8), 'a9059cbb');
  eq(bytesToHex(E.keccak256('isValidSignature(bytes32,bytes)')).slice(0, 8), '1626ba7e');
  // longer than one block (136 bytes), and exactly one block
  const big = 'a'.repeat(300);
  eq(bytesToHex(E.keccak256(big)).length, 64);
  ok(bytesToHex(E.keccak256('a'.repeat(136))) !== bytesToHex(E.keccak256('a'.repeat(135))));
});

test('public keys agree with Node for random private keys', () => {
  for (let i = 0; i < 12; i += 1) {
    const ecdh = crypto.createECDH('secp256k1');
    ecdh.generateKeys();
    const priv = BigInt(`0x${ecdh.getPrivateKey('hex')}`);
    const want = ecdh.getPublicKey('hex', 'uncompressed').slice(2);
    const [x, y] = E.publicKey(priv);
    eq(x.toString(16).padStart(64, '0') + y.toString(16).padStart(64, '0'), want);
  }
});

test('addresses: private key 1, and the EIP-55 examples', () => {
  eq(E.toChecksum(E.addressOfPoint(E.publicKey(1n))), '0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf');
  for (const a of ['0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed', '0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359', '0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB', '0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb']) {
    eq(E.toChecksum(a.toLowerCase()), a);
  }
});

test('recovers the signer of signatures made by OpenSSL (an independent signer)', () => {
  eq(walletFromKey(0x0123456789012345678901234567890123456789012345678901234567890123n).address, '0x14791697260E4c9A71f18484C9f997B308e59325');
  const b64u = (hex) => Buffer.from(hex, 'hex').toString('base64url');
  for (let i = 0; i < 10; i += 1) {
    const ecdh = crypto.createECDH('secp256k1');
    ecdh.generateKeys();
    const pub = ecdh.getPublicKey('hex', 'uncompressed').slice(2);
    const key = crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'secp256k1', d: b64u(ecdh.getPrivateKey('hex').padStart(64, '0')), x: b64u(pub.slice(0, 64)), y: b64u(pub.slice(64)) } });
    const msg = Buffer.from(`openssl message ${i}`);
    const rs = crypto.sign('sha256', msg, { key, dsaEncoding: 'ieee-p1363' });
    const digest = new Uint8Array(crypto.createHash('sha256').update(msg).digest());
    let s = BigInt(`0x${rs.subarray(32).toString('hex')}`);
    if (s > E.N / 2n) s = E.N - s;                       // the low-s form of the same signature
    const want = E.addressOfPoint([BigInt(`0x${pub.slice(0, 64)}`), BigInt(`0x${pub.slice(64)}`)]);
    const found = [27, 28].map((v) => {
      const sig = new Uint8Array(65);
      sig.set(rs.subarray(0, 32), 0); sig.set(hexToBytes(s.toString(16).padStart(64, '0')), 32); sig[64] = v;
      return E.recoverAddress(digest, sig);
    });
    ok(found.includes(want), `OpenSSL signature ${i} recovers to its key`);
  }
});

test('sign then recover round-trips, and any change breaks it', () => {
  for (let i = 1; i <= 8; i += 1) {
    const w = walletFromKey(BigInt(i) * 0x1234567890abcdef1234567890abcdefn + 7n);
    const msg = `message number ${i}`;
    const sig = signPersonal(w, msg);
    eq(E.recoverAddress(E.personalHash(msg), hexToBytes(sig)), w.address.toLowerCase());
    ok(E.recoverAddress(E.personalHash(`${msg}!`), hexToBytes(sig)) !== w.address.toLowerCase(), 'other message');
    const bytes = hexToBytes(sig); bytes[40] ^= 1;
    ok(E.recoverAddress(E.personalHash(msg), bytes) !== w.address.toLowerCase(), 'flipped bit');
    const v01 = hexToBytes(sig); v01[64] -= 27;
    eq(E.recoverAddress(E.personalHash(msg), v01), w.address.toLowerCase(), 'v as 0/1 is accepted');
  }
});

test('malformed and high-s signatures are refused', () => {
  const w = walletFromKey(99n);
  const sig = hexToBytes(signPersonal(w, 'x'));
  const hash = E.personalHash('x');
  eq(E.recoverAddress(hash, sig.slice(0, 64)), null);
  const badV = Uint8Array.from(sig); badV[64] = 5;
  eq(E.recoverAddress(hash, badV), null);
  // the other valid encoding of the same signature: s -> N - s, v flipped
  const s = BigInt(`0x${bytesToHex(sig.slice(32, 64))}`);
  const high = Uint8Array.from(sig);
  high.set(hexToBytes((E.N - s).toString(16).padStart(64, '0')), 32);
  high[64] = sig[64] === 27 ? 28 : 27;
  eq(E.recoverAddress(hash, high), null, 'high-s is refused');
  const zero = new Uint8Array(65); zero[64] = 27;
  eq(E.recoverAddress(hash, zero), null);
});

const out = await runAll('eth');
console.log(JSON.stringify(out));
process.exit(out.fail ? 1 : 0);
