// js/field/pulse.js — a burst of particles released from a shape, and where a function sends it.
// The particles live on the CPU and are drawn on a 2D canvas, so the same pulse works over the GPU picture and over
// the CPU one. No DOM beyond the 2D context handed to draw().
//
//   const pulse = createPulse({ max: 9000 });
//   pulse.emit({ points, mode, centre, f, fprime, still });
//       points   [{ re, im, hue }]  from pulseShape() below; hue in 0..1 names where on the shape the point began
//       mode     'flow'   carried by the field the station passes to step()
//                'map'    each particle travels in a straight line from z to f(z)
//                'deriv'  each particle at centre + h goes to centre + f'(centre)·h: the local turn and stretch
//       still    true: no animation (reduced motion). The particles are drawn where they end up, each joined to
//                where it started.
//   pulse.step(dt, { velocity(z) -> { re, im } | null })    advance; velocity is in units of z per second
//   pulse.draw(ctx, toPx, { dark })                         paint (the caller clears the canvas)
//   pulse.count                                             particles alive;   pulse.clear()
//
//   pulseShape(kind, { centre, radius, drop, contour, border, n })   the starting points of a burst
//       kind     'point'    a small drop of radius `drop` about the centre
//                'circle'   the circle of that centre and radius
//                'contour'  the points of a contour of js/field/contour.js
//                'disk'     the filled disk; border 'closed' adds the rim, 'open' leaves it out
//                'inside'   the inside of a closed contour; border 'closed' adds the contour itself
const TAU = 2 * Math.PI;
const HUES = 12;
const MAP_TIME = 2.6;      // seconds a particle takes from z to f(z)
const HOLD = 2.2;          // seconds it stays there
const FLOW_LIFE = 7;

export function pulseShape(kind, { centre, radius = 1, drop = 0.05, contour = null, border = 'closed', n = 1200 } = {}) {
  const out = [];
  const c = centre || { re: 0, im: 0 };
  const hueAt = (x, y) => ((Math.atan2(y - c.im, x - c.re) / TAU) % 1 + 1) % 1;
  if (kind === 'circle') {
    const m = Math.max(60, Math.round(n * 0.4));
    for (let k = 0; k < m; k++) { const a = k / m * TAU; out.push({ re: c.re + radius * Math.cos(a), im: c.im + radius * Math.sin(a), hue: k / m }); }
  } else if (kind === 'contour' && contour && contour.count) {
    for (const p of contour.points(Math.max(80, Math.round(n * 0.5)))) out.push({ re: p.re, im: p.im, hue: p.t % 1 });
  } else if (kind === 'disk') {
    // a sunflower: even cover, no grid lines
    const edge = border === 'open' ? 0.97 : 1;
    for (let k = 0; k < n; k++) {
      const r = radius * edge * Math.sqrt((k + 0.5) / n);
      const a = k * 2.399963229728653;
      out.push({ re: c.re + r * Math.cos(a), im: c.im + r * Math.sin(a), hue: ((a / TAU) % 1 + 1) % 1 });
    }
    if (border !== 'open') { const m = Math.round(n * 0.2); for (let k = 0; k < m; k++) { const a = k / m * TAU; out.push({ re: c.re + radius * Math.cos(a), im: c.im + radius * Math.sin(a), hue: k / m, rim: true }); } }
  } else if (kind === 'inside' && contour && contour.closed) {
    const poly = contour.polyline(48);
    const b = contour.bbox();
    const area = Math.max(1e-12, (b.x1 - b.x0) * (b.y1 - b.y0));
    const step = Math.sqrt(area / (n * 1.6));
    const mid = contour.centroid();
    const hue = (x, y) => ((Math.atan2(y - mid.im, x - mid.re) / TAU) % 1 + 1) % 1;
    const inside = (x, y) => {
      // non-zero winding, by crossings of a ray to the right
      let w = 0;
      for (let k = 0; k < poly.length - 1; k++) {
        const p = poly[k];
        const q = poly[k + 1];
        if ((p.im <= y) !== (q.im <= y)) {
          const t = (y - p.im) / (q.im - p.im);
          if (p.re + t * (q.re - p.re) > x) w += q.im > p.im ? 1 : -1;
        }
      }
      return w !== 0;
    };
    let row = 0;
    for (let y = b.y0 + step / 2; y < b.y1; y += step * 0.8660254, row++) {
      for (let x = b.x0 + (row % 2 ? step : step / 2); x < b.x1; x += step) {
        if (inside(x, y) && out.length < n * 2) out.push({ re: x, im: y, hue: hue(x, y) });
      }
    }
    if (border !== 'open') for (const p of contour.points(Math.round(n * 0.25))) out.push({ re: p.re, im: p.im, hue: hue(p.re, p.im), rim: true });
  } else {
    const m = Math.max(40, Math.round(n * 0.12));
    for (let k = 0; k < m; k++) {
      const r = drop * Math.sqrt((k + 0.5) / m);
      const a = k * 2.399963229728653;
      out.push({ re: c.re + r * Math.cos(a), im: c.im + r * Math.sin(a), hue: hueAt(c.re + Math.cos(a), c.im + Math.sin(a)) });
    }
  }
  return out;
}

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function createPulse({ max = 9000 } = {}) {
  // one particle: x0 y0 (start), x y (now), px py (a moment ago), age, life, hue bucket, mode, a b c d (per mode)
  const F = 14;
  const data = new Float64Array(max * F);
  let n = 0;
  const MODE = { flow: 0, map: 1, deriv: 2 };

  function emit({ points, mode = 'flow', centre = { re: 0, im: 0 }, f = null, fprime = null, still = false }) {
    let L = null;
    if (mode === 'deriv') {
      let d = null;
      try { d = fprime(centre); } catch { d = null; }
      if (!d || !Number.isFinite(d.re) || !Number.isFinite(d.im) || (d.re === 0 && d.im === 0)) return 0;
      L = { re: Math.log(Math.hypot(d.re, d.im)), im: Math.atan2(d.im, d.re) };
    }
    let made = 0;
    for (const p of points) {
      if (n >= max) {
        // make room: drop the oldest tenth
        const cut = Math.ceil(max / 10);
        data.copyWithin(0, cut * F, n * F);
        n -= cut;
      }
      const o = n * F;
      data[o] = p.re; data[o + 1] = p.im; data[o + 2] = p.re; data[o + 3] = p.im; data[o + 4] = p.re; data[o + 5] = p.im;
      data[o + 6] = 0;
      data[o + 8] = Math.min(HUES - 1, Math.floor(p.hue * HUES)) + (p.rim ? HUES : 0);
      data[o + 9] = MODE[mode] || 0;
      if (mode === 'map') {
        let w = null;
        try { w = f(p); } catch { w = null; }
        if (!w || !Number.isFinite(w.re) || !Number.isFinite(w.im)) continue;
        data[o + 10] = w.re; data[o + 11] = w.im;
        data[o + 7] = MAP_TIME + HOLD;
      } else if (mode === 'deriv') {
        data[o + 10] = centre.re; data[o + 11] = centre.im; data[o + 12] = L.re; data[o + 13] = L.im;
        data[o + 7] = MAP_TIME + HOLD;
      } else data[o + 7] = FLOW_LIFE * (0.85 + 0.3 * ((made * 0.618) % 1));
      if (still) data[o + 6] = mode === 'flow' ? -1 : MAP_TIME;      // flow: step() runs it ahead once
      n += 1;
      made += 1;
    }
    return made;
  }

  function place(o, age) {
    const mode = data[o + 9];
    if (mode === 1) {
      const t = ease(age / MAP_TIME);
      data[o + 2] = data[o] + (data[o + 10] - data[o]) * t;
      data[o + 3] = data[o + 1] + (data[o + 11] - data[o + 1]) * t;
    } else if (mode === 2) {
      // centre + exp(t·log f') · h: the turn and the stretch grow together
      const t = ease(age / MAP_TIME);
      const m = Math.exp(t * data[o + 12]);
      const a = t * data[o + 13];
      const hx = data[o] - data[o + 10];
      const hy = data[o + 1] - data[o + 11];
      data[o + 2] = data[o + 10] + m * (hx * Math.cos(a) - hy * Math.sin(a));
      data[o + 3] = data[o + 11] + m * (hx * Math.sin(a) + hy * Math.cos(a));
    }
  }

  function step(dt, { velocity }) {
    const z = { re: 0, im: 0 };
    let w = 0;
    for (let i = 0; i < n; i++) {
      const o = i * F;
      const mode = data[o + 9];
      if (data[o + 6] === -1) {
        // reduced motion, flow: run two seconds ahead in one go, then hold
        for (let k = 0; k < 40; k++) {
          z.re = data[o + 2]; z.im = data[o + 3];
          const v = velocity(z);
          if (!v) break;
          data[o + 2] += v.re * 0.05; data[o + 3] += v.im * 0.05;
        }
        data[o + 4] = data[o]; data[o + 5] = data[o + 1];
        data[o + 6] = 1e-6;
        data[o + 7] = HOLD + 1.5;
        data[o + 9] = 3;        // a held particle
      } else {
        data[o + 4] = data[o + 2]; data[o + 5] = data[o + 3];
        data[o + 6] += dt;
        if (mode === 0) {
          z.re = data[o + 2]; z.im = data[o + 3];
          const v = velocity(z);
          if (!v) data[o + 6] = data[o + 7] + 1;
          else { data[o + 2] += v.re * dt; data[o + 3] += v.im * dt; }
        } else if (mode !== 3) place(o, data[o + 6]);
        if (mode === 3 || (mode !== 0 && data[o + 6] >= MAP_TIME)) { data[o + 4] = data[o]; data[o + 5] = data[o + 1]; }
      }
      if (data[o + 6] < data[o + 7] && Number.isFinite(data[o + 2]) && Number.isFinite(data[o + 3])) {
        if (w !== i) data.copyWithin(w * F, o, o + F);
        w += 1;
      }
    }
    n = w;
  }

  const buckets = Array.from({ length: HUES * 2 }, () => []);
  const links = [];
  function draw(ctx, toPx, { dark = true } = {}) {
    if (!n) return;
    for (const b of buckets) b.length = 0;
    links.length = 0;
    for (let i = 0; i < n; i++) {
      const o = i * F;
      const a = toPx({ re: data[o + 4], im: data[o + 5] });
      const b = toPx({ re: data[o + 2], im: data[o + 3] });
      const left = data[o + 7] - data[o + 6];
      const fade = Math.max(0, Math.min(1, left / 0.8)) * Math.min(1, data[o + 6] / 0.12 + 0.35);
      const mode = data[o + 9];
      const landed = mode === 3 || (mode !== 0 && data[o + 6] >= MAP_TIME);
      if (landed) { if (i % 3 === 0) links.push(a.x, a.y, b.x, b.y, fade); buckets[data[o + 8]].push(b.x, b.y, b.x, b.y, fade); } else buckets[data[o + 8]].push(a.x, a.y, b.x, b.y, fade);
    }
    // faint threads from where a landed particle began
    if (links.length) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
      ctx.beginPath();
      for (let q = 0; q < links.length; q += 5) { ctx.moveTo(links[q], links[q + 1]); ctx.lineTo(links[q + 2], links[q + 3]); }
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      for (let h = 0; h < HUES * 2; h++) {
        const list = buckets[h];
        if (!list.length) continue;
        const rim = h >= HUES;
        const hue = Math.round(((h % HUES) + 0.5) / HUES * 360);
        // a dark (or pale) edge under every dot, so it reads over any colour of the picture
        const colour = pass === 0 ? (dark ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.75)') : `hsl(${hue} ${rim ? 100 : 95}% ${dark ? (rim ? 86 : 68) : (rim ? 22 : 40)}%)`;
        const size = (rim ? 3.4 : 2.6) + (pass === 0 ? 2 : 0);
        ctx.strokeStyle = colour;
        ctx.lineWidth = size;
        // three steps of fading, each one stroke
        for (let band = 0; band < 3; band++) {
          const lo = band / 3;
          const hi = (band + 1) / 3;
          let any = false;
          ctx.beginPath();
          for (let q = 0; q < list.length; q += 5) {
            const fd = list[q + 4];
            if (fd <= lo || (fd > hi && band < 2)) continue;
            any = true;
            ctx.moveTo(list[q], list[q + 1]);
            ctx.lineTo(list[q + 2] + 0.01, list[q + 3]);
          }
          if (!any) continue;
          ctx.globalAlpha = (band + 1) / 3;
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  return {
    emit, step, draw,
    get count() { return n; },
    clear() { n = 0; },
  };
}
