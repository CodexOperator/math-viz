// tools/audit/collect.mjs — a tiny local receiver, so a sweep run in a real browser tab can hand its results to disk.
//
//   node tools/audit/collect.mjs <outDir> [port=8156]
//   then in the page:  await A.save('desktop-light-std')     (tools/audit/inpage.js posts to http://localhost:8156/<name>)
//
// Listens on 127.0.0.1 only. Writes <outDir>/<name>.json. Names are limited to letters, digits, dot, dash, underscore.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2];
const port = Number(process.argv[3] || 8156);
if (!out) { console.error('usage: node tools/audit/collect.mjs <outDir> [port]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  const name = decodeURIComponent(req.url.slice(1));
  if (req.method !== 'POST' || !/^[\w.-]{1,80}$/.test(name)) { res.writeHead(400); res.end('bad request'); return; }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    fs.writeFileSync(path.join(out, `${name}.json`), body);
    console.log(`${new Date().toISOString()} ${name}.json ${body.length} bytes`);
    res.writeHead(200); res.end('saved');
  });
}).listen(port, '127.0.0.1', () => console.log(`collecting into ${out} on http://127.0.0.1:${port}/`));
