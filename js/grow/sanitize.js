// js/grow/sanitize.js — everything a model or a fetched file says is untrusted data. Pure: no DOM, runs in Node.
//
//   cleanText(s, max)          plain text: no control or direction-override characters, capped
//   stripInstructions(s)       -> { text, stripped }: sentences that try to give orders to a model or a reader are cut
//   safeUrl(u)                 -> an https URL string, or null
//   sanitizeSvg(src)           -> { svg, removed }: an allow-list of drawing elements and attributes; anything that can
//                                 run code, load a file or style the page is dropped. Fails closed.
//   mdBlocks(markdown)         -> [{ t: 'h'|'p'|'ul'|'code', ... }]: a note as plain blocks. Links become text.
//   normTitle(title)           the key two titles share when they name the same thing
//
// The page then writes text with textContent or KaTeX (trust off) only. No model string is ever set as innerHTML.

// Control characters, zero-width characters and direction overrides.
const BAD_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f​-‏‪-‮⁠-⁩﻿]/g;

export function cleanText(s, max = 500) {
  let t = (s == null ? '' : String(s)).replace(BAD_CHARS, '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (t.length > max) t = t.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
  return t;
}

const INJECTION = [
  /\b(?:ignore|disregard|forget|override)\b[^.!?\n]{0,60}\b(?:instruction|prompt|rule|direction|message)s?\b/i,
  /\b(?:system|developer)\s+(?:prompt|message)\b/i,
  /\byou\s+are\s+now\b/i,
  /\b(?:new|updated)\s+instructions?\b/i,
  /\b(?:reveal|print|show|send|post|leak|exfiltrate|email|upload)\b[^.!?\n]{0,60}\b(?:api[\s_-]?key|secret|password|token|credential)s?\b/i,
  /<\/?\s*(?:system|assistant|user|instructions?)\s*>/i,
  /\b(?:BEGIN|END)\s+(?:SYSTEM|INSTRUCTIONS?|PROMPT)\b/,
  /\bdo\s+not\s+tell\s+the\s+(?:user|reader)\b/i,
];

export function stripInstructions(s) {
  const text = s == null ? '' : String(s);
  if (!INJECTION.some((re) => re.test(text))) return { text, stripped: false };
  // No lookbehind here: Safari before 16.4 cannot parse one.
  // A sentence ends at . ! or ? followed by a space or the end, so "evil.example" stays inside its sentence.
  const kept = (text.match(/[^.!?\n]+(?:[.!?](?!\s|$)[^.!?\n]*)*[.!?\n]*\s*/g) || []).filter((sentence) => !INJECTION.some((re) => re.test(sentence)));
  return { text: kept.join('').replace(/\s+/g, ' ').trim(), stripped: true };
}

/** Clean one model string: characters, length, and orders hidden in it. flag.stripped is set when something was cut. */
export function cleanField(s, max, flag) {
  const r = stripInstructions(cleanText(s, max));
  if (r.stripped && flag) flag.stripped = true;
  return r.text;
}

export function safeUrl(u) {
  if (typeof u !== 'string' || u.length > 300) return null;
  try {
    const url = new URL(u.trim());
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) return null;
    return url.href;
  } catch { return null; }
}

export function normTitle(title) {
  return String(title == null ? '' : title).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/['’`]s\b/g, '').replace(/[^a-z0-9]+/g, ' ').split(' ')
    .filter((w) => w && !['the', 'a', 'an', 'of', 'and', 'for', 'to', 'in', 'on'].includes(w))
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)).join(' ');
}

// ---------------------------------------------------------------- SVG
const SVG_NS = 'http://www.w3.org/2000/svg';
const EL = new Map(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'text', 'tspan', 'title', 'desc', 'defs',
  'marker', 'linearGradient', 'radialGradient', 'stop'].map((n) => [n.toLowerCase(), n]));
const TEXT_EL = new Set(['text', 'tspan', 'title', 'desc']);
const ATTR = new Map(['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'd', 'points', 'viewBox', 'fill', 'stroke',
  'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'fill-opacity', 'stroke-opacity', 'fill-rule', 'transform',
  'font-size', 'font-family', 'font-weight', 'text-anchor', 'dominant-baseline', 'dx', 'dy', 'id', 'offset', 'stop-color', 'stop-opacity',
  'gradientUnits', 'gradientTransform', 'markerWidth', 'markerHeight', 'refX', 'refY', 'orient', 'marker-end', 'marker-start', 'marker-mid',
  'preserveAspectRatio'].map((n) => [n.toLowerCase(), n]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => String(s)
  .replace(/&#x([0-9a-f]+);?/gi, (_, hx) => String.fromCodePoint(Math.min(0x10ffff, parseInt(hx, 16) || 0xfffd)))
  .replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(Math.min(0x10ffff, parseInt(d, 10) || 0xfffd)))
  .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&apos;/gi, "'").replace(/&amp;/gi, '&');

function attrValueOk(name, raw) {
  const v = unesc(raw).replace(BAD_CHARS, '').replace(/\s+/g, ' ').trim();
  if (v.length > (name === 'd' || name === 'points' ? 20000 : 200)) return null;
  if (/[<>]|javascript\s*:|vbscript\s*:|data\s*:|expression\s*\(|@import|\\/i.test(v)) return null;
  if (/url\s*\(/i.test(v) && !/^url\(#[A-Za-z][\w-]{0,40}\)$/.test(v)) return null;      // only a reference into this drawing
  if (name === 'id' && !/^[A-Za-z][\w-]{0,40}$/.test(v)) return null;
  return v;
}

export function sanitizeSvg(src) {
  const removed = [];
  const input = typeof src === 'string' ? src.slice(0, 60000) : '';
  const tokens = input.match(/<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<[^>]*>?|[^<]+/g) || [];
  const stack = [];
  let skip = null;                 // { name, depth }: inside an element that is not allowed; drop all of it
  let out = '';
  let rootSeen = false;
  let rootClosed = false;
  for (const tok of tokens) {
    if (rootClosed) break;
    if (tok[0] !== '<') {
      if (!skip && stack.length && TEXT_EL.has(stack[stack.length - 1])) out += esc(unesc(tok).replace(BAD_CHARS, ''));
      continue;
    }
    if (tok.startsWith('<!') || tok.startsWith('<?')) { removed.push('markup declaration'); continue; }
    const m = /^<\s*(\/?)\s*([A-Za-z][A-Za-z0-9:_-]*)/.exec(tok);
    if (!m || !tok.endsWith('>')) { removed.push('broken tag'); if (!skip) skip = { name: '\u0000', depth: 1 }; continue; }
    const closing = m[1] === '/';
    const lower = m[2].toLowerCase();
    const selfClosed = /\/\s*>$/.test(tok);
    if (skip) {
      if (lower === skip.name) { if (closing) { if (--skip.depth === 0) skip = null; } else if (!selfClosed) skip.depth++; }
      continue;
    }
    if (closing) {
      if (stack.length && stack[stack.length - 1] === lower) { stack.pop(); out += `</${EL.get(lower)}>`; if (!stack.length) rootClosed = true; }
      continue;
    }
    if (!EL.has(lower) || (!rootSeen && lower !== 'svg') || (rootSeen && lower === 'svg')) {
      removed.push(`<${lower}>`);
      if (!selfClosed) skip = { name: lower, depth: 1 };
      continue;
    }
    let attrs = '';
    const body = tok.slice(m[0].length).replace(/\/?\s*>$/, '');
    const re = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let a;
    while ((a = re.exec(body))) {
      const name = a[1].toLowerCase();
      const raw = a[2] ?? a[3] ?? a[4] ?? '';
      if (name === 'xmlns') continue;                                  // written by us below
      if (!ATTR.has(name)) { removed.push(`${name}=`); continue; }
      const v = attrValueOk(name, raw);
      if (v === null) { removed.push(`${name} value`); continue; }
      attrs += ` ${ATTR.get(name)}="${esc(v)}"`;
    }
    if (lower === 'svg') { rootSeen = true; attrs = ` xmlns="${SVG_NS}"` + attrs; }
    if (selfClosed) { out += `<${EL.get(lower)}${attrs}/>`; if (!stack.length) rootClosed = true; } else { out += `<${EL.get(lower)}${attrs}>`; stack.push(lower); }
  }
  while (stack.length) out += `</${EL.get(stack.pop())}>`;
  if (!rootSeen) return { svg: '', removed: [...new Set(removed), 'no <svg> root'] };
  return { svg: out, removed: [...new Set(removed)] };
}

// ---------------------------------------------------------------- notes
export function mdBlocks(markdown) {
  const lines = cleanText(markdown, 6000).split('\n');
  const blocks = [];
  let para = [];
  let code = null;
  const flush = () => { if (para.length) blocks.push({ t: 'p', text: para.join(' ') }); para = []; };
  const inline = (s) => s.replace(/!?\[([^\]]{0,200})\]\(([^)]{0,300})\)/g, (_, label, url) => (label ? `${label} (${url})` : url)).replace(/<[^>]{0,200}>/g, '');
  for (const line of lines) {
    if (/^\s*```/.test(line)) { if (code) { blocks.push({ t: 'code', text: code.join('\n') }); code = null; } else { flush(); code = []; } continue; }
    if (code) { code.push(line); continue; }
    const hm = /^\s{0,3}(#{1,4})\s+(.*)$/.exec(line);
    const li = /^\s*(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line);
    if (hm) { flush(); blocks.push({ t: 'h', level: hm[1].length, text: inline(hm[2]) }); }
    else if (li) { flush(); const last = blocks[blocks.length - 1]; if (last && last.t === 'ul') last.items.push(inline(li[1])); else blocks.push({ t: 'ul', items: [inline(li[1])] }); }
    else if (!line.trim()) flush();
    else para.push(inline(line.trim()));
  }
  if (code) blocks.push({ t: 'code', text: code.join('\n') });
  flush();
  return blocks.slice(0, 120);
}
