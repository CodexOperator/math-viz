// js/cosmos/lod.js — level of detail for "Inside the Map". Pure: arrays in, arrays out.
//
// A body is "open" when it is large on screen (or the eye is inside it). An open body shows its children and fades
// to a faint rim; a closed one is a soft sphere that stands for everything inside it. Children leave the centre of
// their parent as it opens. An edge ends on the surface of the coarsest body that is showing at each end, and aims
// part of the way at the true node inside, so a bundle between two closed bodies has width and fans out as they open.
//
//   createLod(graph, rad) -> lod
//   lod.update(pos, eye, focalPx, minDim, dt) -> settled (true when nothing is still easing)
//   lod.open, lod.vis        Float32Array(n)       0..1
//   lod.eff                  Float32Array(3n)      where each node is drawn now
//   lod.shell, lod.core      Float32Array(n)       the alphas the scene takes
//   lod.edges(pos, cols, out, outCol, hot)         fill 6 numbers and 8 colour numbers per edge
export function createLod(graph, rad) {
  const N = graph.nodes;
  const n = N.length;
  const open = new Float32Array(n);
  const vis = new Float32Array(n);
  const eff = new Float32Array(3 * n);
  const surf = new Float32Array(n);
  const shell = new Float32Array(n);
  const core = new Float32Array(n);
  const rep = new Int32Array(n);                // the coarsest body showing for each node
  const bundle = new Map();
  const parent = Int32Array.from(N, (nd) => nd.parent);
  const body = Uint8Array.from(N, (nd) => (nd.children.length ? 1 : 0));
  open[0] = 1;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function update(pos, eye, focalPx, minDim, dt) {
    const k = dt <= 0 ? 1 : 1 - Math.exp(-dt / 0.22);
    const lo = 0.12 * minDim;
    const hi = 0.23 * minDim;
    let settled = true;
    vis[0] = 1;
    eff[0] = pos[0]; eff[1] = pos[1]; eff[2] = pos[2];
    surf[0] = rad[0];
    for (let i = 1; i < n; i++) {
      const p = parent[i];
      const o = p === 0 ? 1 : open[p];
      vis[i] = p === 0 ? 1 : vis[p] * o;
      rep[i] = p === 0 || o > 0.5 ? i : rep[p];
      const x = pos[3 * i]; const y = pos[3 * i + 1]; const z = pos[3 * i + 2];
      if (p === 0) { eff[3 * i] = x; eff[3 * i + 1] = y; eff[3 * i + 2] = z; }
      else {
        eff[3 * i] = eff[3 * p] + (x - eff[3 * p]) * o;
        eff[3 * i + 1] = eff[3 * p + 1] + (y - eff[3 * p + 1]) * o;
        eff[3 * i + 2] = eff[3 * p + 2] + (z - eff[3 * p + 2]) * o;
      }
      const own = body[i] ? rad[i] : 0.55 * rad[i];
      surf[i] = p === 0 ? own : surf[p] + (own - surf[p]) * o;
      if (body[i]) {
        let target = 0;
        if (vis[i] > 0.02) {
          const d = Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
          target = d < rad[i] * 1.05 ? 1 : ss(lo, hi, (rad[i] / d) * focalPx);
        }
        const next = open[i] + (target - open[i]) * k;
        if (Math.abs(target - next) > 0.004) settled = false;
        open[i] = Math.abs(target - next) < 0.002 ? target : next;
        shell[i] = vis[i] * (1 - 0.7 * open[i]);
        core[i] = 0;
      } else {
        shell[i] = 0;
        core[i] = vis[i];
      }
    }
    return settled;
  }

  // cols: 3 per edge (rgb). hot: Uint8Array per node (1 = an end to light up) or null. base: the resting alpha.
  function edges(pos, cols, out, outCol, hot, base = 0.16) {
    const E = graph.edges;
    // edges that run between the same two showing bodies share their light, so a bundle glows without burning out
    bundle.clear();
    for (let e = 0; e < E.length; e++) { const k = rep[E[e].a] * n + rep[E[e].b]; bundle.set(k, (bundle.get(k) || 0) + 1); }
    for (let e = 0; e < E.length; e++) {
      const a = E[e].a; const b = E[e].b;
      const ax = eff[3 * a]; const ay = eff[3 * a + 1]; const az = eff[3 * a + 2];
      const bx = eff[3 * b]; const by = eff[3 * b + 1]; const bz = eff[3 * b + 2];
      // aim half way between the body that shows and the true node inside it
      let tx = (bx + pos[3 * b]) / 2 - ax; let ty = (by + pos[3 * b + 1]) / 2 - ay; let tz = (bz + pos[3 * b + 2]) / 2 - az;
      let ux = (ax + pos[3 * a]) / 2 - bx; let uy = (ay + pos[3 * a + 1]) / 2 - by; let uz = (az + pos[3 * a + 2]) / 2 - bz;
      const tl = Math.hypot(tx, ty, tz) || 1;
      const ul = Math.hypot(ux, uy, uz) || 1;
      const gap = Math.hypot(bx - ax, by - ay, bz - az);
      let alpha = gap > (surf[a] + surf[b]) * 1.02 ? (base * (0.3 + 0.7 * Math.max(vis[a], vis[b]))) / Math.pow(bundle.get(rep[a] * n + rep[b]), 0.6) : 0;
      if (hot && alpha > 0 && (hot[a] || hot[b])) alpha = Math.min(0.95, alpha * 4.5);
      tx /= tl; ty /= tl; tz /= tl; ux /= ul; uy /= ul; uz /= ul;
      const o = 6 * e;
      out[o] = ax + tx * surf[a]; out[o + 1] = ay + ty * surf[a]; out[o + 2] = az + tz * surf[a];
      out[o + 3] = bx + ux * surf[b]; out[o + 4] = by + uy * surf[b]; out[o + 5] = bz + uz * surf[b];
      const c = 8 * e;
      outCol[c] = outCol[c + 4] = cols[3 * e]; outCol[c + 1] = outCol[c + 5] = cols[3 * e + 1]; outCol[c + 2] = outCol[c + 6] = cols[3 * e + 2];
      outCol[c + 3] = outCol[c + 7] = alpha;
    }
  }

  return { open, vis, eff, surf, shell, core, update, edges };
}
