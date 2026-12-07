#!/usr/bin/env node
// tools/perf/slow-server.mjs — a static server that behaves like a phone on a fast 4G link, for first-load timing.
//
//   node tools/perf/slow-server.mjs <dir> [--port 8174] [--rtt 150] [--kbps 1600] [--no-gzip] [--cache 600]
//
// Every response waits one round trip (--rtt, ms) and all responses share one link of --kbps kilobits a second.
// Text is gzipped, as GitHub Pages and Cloudflare do. Nothing may be cached (Cache-Control: no-store), so every load
// is a first visit. Use it with tools/perf/measure.html:  await measure({ base: 'http://localhost:8174/' })  is not
// possible across origins, so open http://localhost:8174/tools/perf/measure.html when <dir> is the repo, or pass
// --tools <repo>/tools to serve the measuring page next to another tree (a copy of an older commit, a stamped copy).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const dir = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : '.');
const tools = val('tools', null) ? path.resolve(val('tools', null)) : null;
const port = Number(val('port', 8174));
const rtt = Number(val('rtt', 150));
const bytesPerMs = (Number(val('kbps', 1600)) * 1000) / 8 / 1000;
const gzip = !args.includes('--no-gzip');
// --cache 600 answers like GitHub Pages (Cache-Control: max-age=600) instead of no-store: for trying what a stale
// browser cache does after a deploy.
const cacheControl = val('cache', null) ? `max-age=${Number(val('cache', 0))}` : 'no-store';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
const TEXT = /\.(?:html|m?js|css|json|svg|webmanifest)$/;

// One shared link: each chunk is sent when the link is next free.
let linkFree = 0;
function send(res, body) {
  const CHUNK = 2048;
  let at = 0;
  const step = () => {
    if (at >= body.length) { res.end(); return; }
    const piece = body.subarray(at, at + CHUNK);
    at += piece.length;
    const now = Date.now();
    linkFree = Math.max(linkFree, now) + piece.length / bytesPerMs;
    setTimeout(() => { res.write(piece); step(); }, Math.max(0, linkFree - now));
  };
  step();
}

http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  let file = path.join(dir, rel);
  if (tools && rel.startsWith('/tools/')) file = path.join(tools, rel.slice('/tools/'.length));
  if (!file.startsWith(dir) && !(tools && file.startsWith(tools))) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, raw) => {
    setTimeout(() => {
      if (err) { res.writeHead(404, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }); res.end('not found'); return; }
      const head = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': cacheControl };
      let body = raw;
      if (gzip && TEXT.test(file) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(raw); head['Content-Encoding'] = 'gzip'; }
      head['Content-Length'] = body.length;
      res.writeHead(200, head);
      send(res, body);
    }, rtt);
  });
}).listen(port, '127.0.0.1', () => console.log(`slow server: ${dir} on http://localhost:${port}/  (${rtt} ms per request, ${val('kbps', 1600)} kbit/s, gzip ${gzip ? 'on' : 'off'})`));
