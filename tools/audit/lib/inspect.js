// tools/audit/lib/inspect.js — runs in the page (Playwright addInitScript, or a <script> tag in a real browser).
// window.__auditInspect(isPhone) returns the layout and accessibility findings of what is on screen now:
// sideways overflow, controls with no accessible name, tap targets under 44 px, text with low contrast.
window.__auditInspect = function inspect(isPhone) {
  const out = { overflow: null, unnamed: [], small: [], contrast: [] };
  const de = document.documentElement;
  if (de.scrollWidth > window.innerWidth + 1) {
    // the widest offenders
    const wide = [];
    for (const n of document.querySelectorAll('#view *, header *, footer *')) {
      const r = n.getBoundingClientRect();
      if (r.width && r.right > window.innerWidth + 1 && !n.closest('[inert]')) {
        let p = n.parentElement, clipped = false;
        while (p && p !== document.body) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) { clipped = true; break; } p = p.parentElement; }
        if (!clipped) wide.push({ el: desc(n), right: Math.round(r.right) });
      }
    }
    wide.sort((a, b) => b.right - a.right);
    out.overflow = { scrollWidth: de.scrollWidth, inner: window.innerWidth, worst: wide.slice(0, 3) };
  }
  function desc(n) {
    const id = n.id ? `#${n.id}` : '';
    const cls = typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return `${n.tagName.toLowerCase()}${id}${cls}`.slice(0, 80);
  }
  const visible = (n) => {
    if (n.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
    const r = n.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    const s = getComputedStyle(n); if (s.visibility !== 'visible' || s.display === 'none' || Number(s.opacity) === 0) return false;
    for (let p = n.parentElement; p; p = p.parentElement) { if (p.tagName === 'DETAILS' && !p.open && !n.closest('summary')) return false; }
    return true;
  };
  const name = (n) => {
    const lb = n.getAttribute('aria-labelledby');
    if (lb) { const t = lb.split(/\s+/).map((id) => (document.getElementById(id) || {}).textContent || '').join(' ').trim(); if (t) return t; }
    const al = n.getAttribute('aria-label'); if (al && al.trim()) return al;
    if (n.labels && n.labels.length) { const t = [...n.labels].map((l) => l.textContent).join(' ').trim(); if (t) return t; }
    if (n.tagName === 'IMG') return n.getAttribute('alt') || '';
    const t = (n.textContent || '').trim(); if (t) return t;
    const img = n.querySelector && n.querySelector('img[alt], svg[aria-label], [aria-label]'); if (img) return img.getAttribute('alt') || img.getAttribute('aria-label') || '';
    const tt = n.getAttribute('title'); if (tt && tt.trim()) return tt;
    if (n.tagName === 'INPUT' && /^(button|submit|reset)$/.test(n.type) && n.value) return n.value;
    return '';
  };
  const SEL = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=slider], [role=tab], [role=radio], [role=checkbox], [role=switch], [role=link], [role=menuitem], [role=option], [tabindex]:not([tabindex="-1"])';
  for (const n of document.querySelectorAll(SEL)) {
    if (!visible(n)) continue;
    const role = n.getAttribute('role');
    const interactive = n.matches('a[href], button, input, select, textarea, summary') || /^(button|slider|tab|radio|checkbox|switch|link|menuitem|option)$/.test(role || '');
    if (interactive && !name(n)) out.unnamed.push(desc(n));
    if (!interactive && n.matches('[tabindex]') && !name(n) && !/^(main|region|group|img|application|figure|document)$/.test(role || '') && n.id !== 'view') out.unnamed.push(desc(n) + ' (tab stop)');
    if (isPhone && interactive && !n.disabled) {
      const r = n.getBoundingClientRect();
      // a link inside a sentence is exempt (WCAG 2.5.8 inline exception)
      const inline = n.tagName === 'A' && getComputedStyle(n).display === 'inline' && n.parentElement && (n.parentElement.textContent || '').trim().length > (n.textContent || '').trim().length + 12;
      // a small native control inside a label the size of a target is fine
      const lab = n.closest('label'); const lr = lab ? lab.getBoundingClientRect() : null;
      const w = lr ? Math.max(r.width, lr.width) : r.width; const h = lr ? Math.max(r.height, lr.height) : r.height;
      if (!inline && (w < 43.5 || h < 43.5)) out.small.push({ el: desc(n), w: Math.round(w), h: Math.round(h) });
    }
  }
  for (const n of document.querySelectorAll('img:not([alt]), svg[role=img]:not([aria-label]):not([aria-labelledby]), canvas[role=img]:not([aria-label]):not([aria-labelledby])')) {
    if (visible(n) && !(n.tagName === 'svg' && n.querySelector('title'))) out.unnamed.push(desc(n) + ' (image)');
  }
  // contrast: text nodes against the nearest opaque background colour
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const bgOf = (n) => {
    const stack = [];
    for (let p = n; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;       // a gradient or picture: not judged
      const c = parse(s.backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; }
    }
    let c = parse(getComputedStyle(document.documentElement).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    if (c.a < 1) c = { r: 255, g: 255, b: 255, a: 1 };
    if (!stack.length || stack[stack.length - 1].a < 1) stack.push(c);
    let acc = stack.pop(); while (stack.length) acc = over(stack.pop(), acc);
    return acc;
  };
  const seen = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let t;
  while ((t = walker.nextNode())) {
    if (!t.nodeValue.trim()) continue;
    const n = t.parentElement;
    if (!n || n.closest('svg, canvas, .katex, [aria-hidden="true"], [inert], [hidden], script, style, .sr-only, .visually-hidden')) continue;
    if (!visible(n)) continue;
    if (n.disabled || n.closest('[disabled], [aria-disabled="true"]')) continue;
    const s = getComputedStyle(n);
    const fg0 = parse(s.color); const bg = bgOf(n);
    if (!fg0 || !bg || fg0.a === 0) continue;       // transparent text is hidden on purpose (kept for screen readers)
    let op = 1; for (let p = n; p; p = p.parentElement) op *= Number(getComputedStyle(p).opacity);
    const fg = over({ ...fg0, a: fg0.a * op }, bg);
    const l1 = lum(fg), l2 = lum(bg); const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const px = parseFloat(s.fontSize); const big = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700);
    if (ratio < (big ? 3 : 4.5) - 0.05) {
      const key = desc(n);
      const prev = seen.get(key);
      if (!prev || ratio < prev.ratio) seen.set(key, { el: key, ratio: +ratio.toFixed(2), text: t.nodeValue.trim().slice(0, 30), n: (prev ? prev.n : 0) + 1 });
      else prev.n++;
    }
  }
  out.contrast = [...seen.values()].sort((a, b) => a.ratio - b.ratio).slice(0, 12);
  out.unnamed = [...new Set(out.unnamed)].slice(0, 20);
  const sm = new Map(); for (const x of out.small) { const k = x.el.replace(/#[^.]+/, '#*'); const p = sm.get(k); if (p) p.n++; else sm.set(k, { ...x, el: k, n: 1 }); }
  out.small = [...sm.values()].slice(0, 25);
  return out;
};
