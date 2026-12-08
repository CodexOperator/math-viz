// js/motion/story-num.js — numbers as a story prints them. Pure: no DOM.
//   exact(x)   a short exact name where there is one (√3, 2√2, 1/2, 120), else 2 decimals
//   exactC(z)  a + bi with exact parts: "−1 + i√3", "2 − i"
//   deg(rad)   an angle in degrees: whole when it is whole, else one decimal

const near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
const minus = (s) => s.replace(/^-/, '−');
function fixed(x, d = 2) {
  const v = Number(x.toFixed(d));
  return minus(String(Object.is(v, -0) ? 0 : v));
}
export function exact(x, d = 2) {
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '?';
  if (near(x, Math.round(x))) return fixed(Math.round(x), 0);
  for (const [root, name] of [[Math.SQRT2, '√2'], [Math.sqrt(3), '√3'], [Math.sqrt(5), '√5']]) {
    const k = x / root;
    if (near(k, Math.round(k)) && Math.abs(Math.round(k)) <= 12) {
      const n = Math.round(k);
      return `${n < 0 ? '−' : ''}${Math.abs(n) === 1 ? '' : Math.abs(n)}${name}`;
    }
    if (near(2 * k, Math.round(2 * k)) && Math.abs(Math.round(2 * k)) <= 12) {
      const n = Math.round(2 * k);
      return `${n < 0 ? '−' : ''}${Math.abs(n) === 1 ? '' : Math.abs(n)}${name}/2`;
    }
  }
  for (const q of [2, 3, 4, 5, 6, 8, 16]) {
    const p = x * q;
    if (near(p, Math.round(p)) && Math.abs(p) < 200) return `${p < 0 ? '−' : ''}${Math.abs(Math.round(p))}/${q}`;
  }
  return fixed(x, d);
}
// a + bi with exact parts where there are any: "−1 + i√3", "2 − i", "0.73i".
export function exactC(z, d = 2) {
  const [a, b] = z;
  const A = exact(a, d), B = exact(Math.abs(b), d);
  const zeroA = A === '0', zeroB = B === '0';
  let im;
  if (B === '1') im = 'i';
  else if (/\//.test(B)) { const cut = B.lastIndexOf('/'); const top = B.slice(0, cut), q = B.slice(cut + 1); im = top === '' || top === '1' ? `i/${q}` : /√/.test(top) ? `i${top}/${q}` : `${top}i/${q}`; }
  else im = /√/.test(B) ? `i${B}` : `${B}i`;
  if (zeroB) return A;
  if (zeroA) return `${b < 0 ? '−' : ''}${im}`;
  return `${A} ${b < 0 ? '−' : '+'} ${im}`;
}
// An angle in degrees, rounded to a tenth unless it is whole: 120, 26.6.
export const deg = (rad) => { const v = (rad * 180) / Math.PI; return near(v, Math.round(v)) || Math.abs(v - Math.round(v)) < 1e-6 ? fixed(Math.round(v), 0) : fixed(v, 1); };
