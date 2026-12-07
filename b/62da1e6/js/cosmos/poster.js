// js/cosmos/poster.js — the still pictures of "Inside the Map", drawn on a 2D canvas. No GPU, no data needed.
//
//   drawPoster(canvas, theme)                 before Start: the ground plan alone, the Mandelbrot set as soft discs
//   drawStill(canvas, theme, graph, lay)      where WebGL2 is missing: the same plan with the real bodies and names
import { cardioid, walkBulbs, TAU } from '../map/mandelbrot.js';

function prep(canvas, theme) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, canvas.clientWidth);
  const h = Math.max(1, canvas.clientHeight);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dark = theme !== 'light';
  g.fillStyle = dark ? '#060912' : '#f3f0e8';
  g.fillRect(0, 0, w, h);
  // the plan spans x in [-2.05, 0.75], y in [-1.25, 1.25]
  const k = Math.min(w / 3.0, h / 2.7);
  const X = (x) => w / 2 + (x + 0.6) * k;
  const Y = (y) => h / 2 - y * k;
  return { g, w, h, k, X, Y, dark };
}

function glowDisc(g, x, y, r, hue, dark, a = 1) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  const c = (l, al) => `hsla(${hue}, 70%, ${l}%, ${al * a})`;
  if (dark) { grd.addColorStop(0, c(62, 0.1)); grd.addColorStop(0.8, c(62, 0.2)); grd.addColorStop(0.97, c(70, 0.55)); grd.addColorStop(1, c(70, 0)); }
  else { grd.addColorStop(0, c(40, 0.08)); grd.addColorStop(0.8, c(40, 0.16)); grd.addColorStop(0.97, c(34, 0.5)); grd.addColorStop(1, c(34, 0)); }
  g.fillStyle = grd;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

function plan(p) {
  const { g, X, Y, k, dark } = p;
  g.strokeStyle = dark ? 'rgba(160,180,235,0.35)' : 'rgba(60,70,110,0.35)';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i <= 240; i++) { const c = cardioid((i / 240) * TAU); if (i) g.lineTo(X(c.x), Y(c.y)); else g.moveTo(X(c.x), Y(c.y)); }
  g.stroke();
  walkBulbs((b, depth) => {
    if (b.r * k < 0.7) return false;
    glowDisc(g, X(b.x), Y(b.y), b.r * k, 215 + ((b.q * 37 + b.p * 61 + depth * 80) % 150), dark, depth ? 0.6 : 0.9);
    return depth < 1;
  }, 12);
}

export function drawPoster(canvas, theme) {
  const p = prep(canvas, theme);
  glowDisc(p.g, p.X(-0.15), p.Y(0), 0.5 * p.k, 222, p.dark, 0.9);
  plan(p);
}

export function drawStill(canvas, theme, graph, lay) {
  const p = prep(canvas, theme);
  const { g, X, Y, k, dark } = p;
  plan(p);
  const N = graph.nodes;
  for (const n of N) {
    if (n.depth < 1 || n.depth > 2 || !n.children.length) continue;
    glowDisc(g, X(lay.pos[3 * n.i]), Y(lay.pos[3 * n.i + 1]), lay.rad[n.i] * k, n.hue, dark, n.depth === 1 ? 1 : 0.7);
  }
  g.font = '600 12px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = dark ? '#e9edf5' : '#1a2230';
  const used = [];
  for (const n of N.filter((x) => x.depth === 1).sort((a, b) => lay.rad[b.i] - lay.rad[a.i])) {
    const x = X(lay.pos[3 * n.i]);
    const y = Y(lay.pos[3 * n.i + 1]) - lay.rad[n.i] * k - 5;
    const wd = g.measureText(n.title).width / 2 + 4;
    if (used.some((u) => Math.abs(u.x - x) < u.w + wd && Math.abs(u.y - y) < 15)) continue;
    used.push({ x, y, w: wd });
    g.fillText(n.title, Math.min(p.w - wd, Math.max(wd, x)), Math.max(12, y));
  }
}
