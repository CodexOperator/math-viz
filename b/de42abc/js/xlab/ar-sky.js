// js/xlab/ar-sky.js — where the stars go. Pure data in, pure data out: no DOM, no three.js, imports nothing.
// Used by js/xlab/ar.js ("Star map walk"). It imports in Node, so the layout can be checked there.
//
//   buildSky({ nodes, edges, threads, families, concepts, levels }) ->
//     { R, stars, lines, groups }
//     stars   [{ i, id, kind: 'algebra' | 'concept', group, name, tex, text, pos: [x, y, z], deg }]
//     lines   [{ a, b, dash: [on, off, on, off], inner }]     a, b are star indexes; inner = both ends in one group
//     groups  [{ i, id, kind, name, light, dark, pos: [x, y, z], count }]   one constellation each
//
// The viewer starts at the origin. +y is up and azimuth 0 looks along -z (the three.js camera's rest direction).
// The Algebra Map's 8 families sit on a low ring, like the zodiac. The mind map's levels sit on a higher ring.
// Inside a constellation the first form is the middle star and the rest stand on two rings around it. Each star is
// pushed a little nearer or farther, so walking changes the picture.

export const SKY_RADIUS = 12;          // metres from the start point to a constellation
const DEG = Math.PI / 180;

// A small steady hash, so the layout is the same on every visit.
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10007) / 10007;
}

export function dirOf(azimuth, elevation) {
  const c = Math.cos(elevation);
  return [Math.sin(azimuth) * c, Math.sin(elevation), -Math.cos(azimuth) * c];
}

/** The azimuth and elevation (radians) of the direction from `from` to `to`. */
export function aimAt(from, to) {
  const x = to[0] - from[0];
  const y = to[1] - from[1];
  const z = to[2] - from[2];
  return { yaw: Math.atan2(x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}

// Place the members of one constellation around the direction (az, el).
function place(ids, az, el, spread) {
  const d = dirOf(az, el);
  const right = [Math.cos(az), 0, Math.sin(az)];
  const up = [d[1] * right[2] - d[2] * right[1], d[2] * right[0] - d[0] * right[2], d[0] * right[1] - d[1] * right[0]];
  const upFix = up[1] < 0 ? up.map((v) => -v) : up;
  const n = ids.length;
  const innerN = n <= 8 ? n - 1 : Math.min(6, n - 1);
  const out = [];
  for (let k = 0; k < n; k++) {
    let ang = 0;
    let rad = 0;
    if (k > 0 && k <= innerN) {
      ang = (2 * Math.PI * (k - 1)) / innerN + 0.4;
      rad = (n <= 8 ? spread : spread * 0.52) * (0.85 + 0.3 * hash01(ids[k] + ':r'));
    } else if (k > innerN) {
      const m = n - 1 - innerN;
      ang = (2 * Math.PI * (k - innerN - 1)) / m + 0.9;
      rad = spread * (0.9 + 0.2 * hash01(ids[k] + ':r'));
    }
    const t = SKY_RADIUS * Math.tan(rad);
    const depth = 1 + 0.14 * (hash01(ids[k] + ':d') - 0.5) * 2;
    const p = [0, 1, 2].map((j) => (d[j] * SKY_RADIUS + (Math.cos(ang) * right[j] + Math.sin(ang) * upFix[j]) * t) * depth);
    out.push(p);
  }
  return { center: d.map((v) => v * SKY_RADIUS), points: out };
}

// '9 6' -> [9, 6, 0, 0]; '12 5 2 5' -> [12, 5, 2, 5]; '' -> [0, 0, 0, 0] (a solid line). Units: metres.
export function dashOf(str, scale = 0.022) {
  const v = String(str || '').trim().split(/[\s,]+/).map(Number).filter((x) => Number.isFinite(x) && x > 0);
  if (v.length < 2) return [0, 0, 0, 0];
  return [v[0] * scale, v[1] * scale, (v[2] || 0) * scale, (v[3] || 0) * scale];
}

// Colours for the levels of the mind map, light and dark, around the wheel from teal to rose. Hex, like the families.
function hslHex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
function levelColour(k, n) {
  const hue = (170 + (200 * k) / Math.max(1, n - 1)) % 360;
  return { light: hslHex(hue, 0.55, 0.3), dark: hslHex(hue, 0.6, 0.74) };
}

export function buildSky({ nodes = [], edges = [], threads = [], families = [], concepts = [], levels = [] } = {}) {
  const stars = [];
  const lines = [];
  const groups = [];
  const index = new Map();          // 'algebra:<id>' | 'concept:<id>' -> star index
  const dashByThread = new Map(threads.map((t) => [t.id, dashOf(t.dash)]));

  // ---- the Algebra Map: one constellation for each family, on the low ring
  const fams = families.filter((f) => nodes.some((n) => n.family === f.id));
  fams.forEach((f, i) => {
    const mine = nodes.filter((n) => n.family === f.id);
    const az = (2 * Math.PI * i) / fams.length;
    const el = (i % 2 ? 3 : 15) * DEG;
    const { center, points } = place(mine.map((n) => n.id), az, el, 12 * DEG);
    const g = { i: groups.length, id: f.id, kind: 'algebra', name: f.name, light: f.light, dark: f.dark, pos: center, count: mine.length };
    groups.push(g);
    mine.forEach((n, k) => {
      index.set(`algebra:${n.id}`, stars.length);
      stars.push({ i: stars.length, id: n.id, kind: 'algebra', group: g.i, name: n.name, tex: n.tex || '', text: n.blurb || '', pos: points[k], deg: 0 });
    });
  });
  for (const e of edges) {
    const a = index.get(`algebra:${e.from}`);
    const b = index.get(`algebra:${e.to}`);
    if (a === undefined || b === undefined || a === b) continue;
    stars[a].deg++;
    stars[b].deg++;
    lines.push({ a, b, dash: dashByThread.get(e.thread) || [0, 0, 0, 0], inner: stars[a].group === stars[b].group });
  }

  // ---- the mind map: one constellation for each level, on the high ring
  const used = levels.filter((l) => concepts.some((c) => c.level === l.level));
  used.forEach((l, i) => {
    const mine = concepts.filter((c) => c.level === l.level);
    // the best-connected idea of the level goes in the middle
    const links = (c) => (c.needs || []).length + concepts.filter((o) => (o.needs || []).includes(c.id)).length;
    const order = [...mine].sort((p, q) => links(q) - links(p));
    const az = (2 * Math.PI * (i + 0.5)) / used.length;
    const { center, points } = place(order.map((c) => c.id), az, 50 * DEG, 10 * DEG);
    const col = levelColour(i, used.length);
    const g = { i: groups.length, id: `level-${l.level}`, kind: 'concept', name: l.title, light: col.light, dark: col.dark, pos: center, count: mine.length };
    groups.push(g);
    order.forEach((c, k) => {
      index.set(`concept:${c.id}`, stars.length);
      stars.push({ i: stars.length, id: c.id, kind: 'concept', group: g.i, name: c.title, tex: c.formula || '', text: c.plain || c.short || '', pos: points[k], deg: 0 });
    });
  });
  for (const c of concepts) {
    const b = index.get(`concept:${c.id}`);
    if (b === undefined) continue;
    for (const need of c.needs || []) {
      const a = index.get(`concept:${need}`);
      if (a === undefined || a === b) continue;
      stars[a].deg++;
      stars[b].deg++;
      lines.push({ a, b, dash: [0, 0, 0, 0], inner: stars[a].group === stars[b].group });
    }
  }
  return { R: SKY_RADIUS, stars, lines, groups };
}
