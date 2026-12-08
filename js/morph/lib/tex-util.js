// js/morph/lib/tex-util.js — small formatters shared by the "plug in values" tracks of the newer libraries. Pure.
// F is js/morph/fmt.js, handed to every sub.steps(v, F).
export const isZero = (z) => Math.abs(z.re) < 5e-10 && Math.abs(z.im) < 5e-10;
export const isOne = (z) => Math.abs(z.re - 1) < 5e-10 && Math.abs(z.im) < 5e-10;
// A coefficient in front of a symbol: nothing for 1, "-" for -1, brackets round a sum.
export const co = (k, F) => (isOne(k) ? '' : isOne(F.X.neg(k)) ? '-' : F.p(k));
// A real coefficient times a tail, with its sign: "+ 6t^2", "- t", and "3t" when it leads.
export const tm = (x, tail, lead, F) => {
  const a = Math.abs(x);
  const body = `${Math.abs(a - 1) < 5e-10 && tail ? '' : F.n(a)}${tail}`;
  return lead ? `${x < 0 ? '-' : ''}${body}` : `${x < 0 ? '-' : '+'} ${body}`;
};
// A complex number whose imaginary part is a simple multiple of pi: "\pi i", "1 + \pi i", "-\tfrac{\pi}{2} i".
export const cpi = (z, F) => {
  const k = (z.im / Math.PI) * 12;
  if (Math.abs(z.im) < 1e-9 || Math.abs(k - Math.round(k)) > 1e-9) return F.c(z);
  const im = `${F.ang(Math.abs(z.im))}\\,i`;
  if (Math.abs(z.re) < 5e-10) return `${z.im < 0 ? '-' : ''}${im}`;
  return `${F.n(z.re)} ${z.im < 0 ? '-' : '+'} ${im}`;
};
// "z - z0" with the sign folded in: z - 1, z + i, z - (1 + i), z - \pi i, z.
export const zMinus = (z0, F) => {
  if (isZero(z0)) return 'z';
  const s = cpi(z0, F);
  const two = Math.abs(z0.re) > 5e-10 && Math.abs(z0.im) > 5e-10;
  if (two) return `z - (${s})`;
  return s.startsWith('-') ? `z + ${s.slice(1)}` : `z - ${s}`;
};
// w times pi, as "2\pi + 2\pi i", "4\pi i", "-\pi".
export const piC = (w, F) => {
  const part = (x, tail) => `${Math.abs(Math.abs(x) - 1) < 5e-10 ? '' : F.n(Math.abs(x))}\\pi${tail}`;
  const re = Math.abs(w.re) > 5e-10;
  const im = Math.abs(w.im) > 5e-10;
  if (!re && !im) return '0';
  let out = re ? `${w.re < 0 ? '-' : ''}${part(w.re, '')}` : '';
  if (im) out += re ? ` ${w.im < 0 ? '-' : '+'} ${part(w.im, ' i')}` : `${w.im < 0 ? '-' : ''}${part(w.im, ' i')}`;
  return out;
};
export const realOnly = (z) => Math.abs(z.im) < 5e-10;
// A complex coefficient times a tail inside a sum: "-iz^2" when it leads, "+ z", "- 2z", "+ (1 + i)z" after.
export const cterm = (k, tail, lead, F) => {
  if (isZero(k)) return '';
  if (lead) return `${isOne(k) ? '' : isOne(F.X.neg(k)) ? '-' : F.g(k)}${tail}`;
  const s = F.t(k);
  return /^[+-] 1$/.test(s) ? `${s[0]} ${tail}` : `${s}${tail}`;
};

export const same = (a, b) => Math.abs(a.re - b.re) < 1e-12 && Math.abs(a.im - b.im) < 1e-12;
// A real number that is a square root of a whole number: "\sqrt{3}", "-2\sqrt{2}", "1.5" (falls back to decimals).
export const surd = (x, F) => {
  const sq = x * x;
  if (Math.abs(x - Math.round(x)) < 1e-9 || Math.abs(sq - Math.round(sq)) > 1e-9 || sq > 1e6) return F.n(x);
  return `${x < 0 ? '-' : ''}${F.root(Math.round(sq))}`;
};
// A complex number with surds kept: "-\sqrt{3} + i", "\sqrt{2} - \sqrt{2}\,i", "2i".
export const csurd = (z, F) => {
  const re = Math.abs(z.re) > 5e-10;
  const im = Math.abs(z.im) > 5e-10;
  if (!re && !im) return '0';
  const a = Math.abs(z.im);
  const unit = Math.abs(a - 1) < 5e-10 ? 'i' : `${surd(a, F)}${surd(a, F).includes('sqrt') ? '\\,' : ''}i`;
  if (!re) return `${z.im < 0 ? '-' : ''}${unit}`;
  if (!im) return surd(z.re, F);
  return `${surd(z.re, F)} ${z.im < 0 ? '-' : '+'} ${unit}`;
};

// Beats (js/morph/beats.js) whose lines are built once for both tracks. A morph may carry
//   lines(S) -> { stepIndex: [tex of beat 1, tex of beat 2, ...] }   (step index from 0; the step's own line is not here)
//   sym      the S of the symbolic track
//   sub.S(v, F) -> the S of the values track
// finish(list) writes the symbolic beat lines into steps[i].beats[j].tex and makes sub.steps give, for each such
// step, [beat lines..., the step's own values line]. Call it once on a library's list.
export function finish(list) {
  for (const m of list) {
    if (!m.lines) continue;
    const L = m.lines(m.sym || {});
    for (const [i, arr] of Object.entries(L)) {
      const beats = m.steps[i].beats || [];
      if (beats.length !== arr.length) throw new Error(`${m.id} step ${Number(i) + 1}: ${beats.length} beats but ${arr.length} lines`);
      beats.forEach((bt, j) => { bt.tex = arr[j]; });
    }
    if (m.sub && m.sub.S && !m.sub.wrapped) {
      const own = m.sub.steps;
      m.sub.steps = (v, F) => {
        const out = own(v, F);
        const NL = m.lines(m.sub.S(v, F));
        for (const [i, arr] of Object.entries(NL)) out[i] = [...arr, out[i]];
        return out;
      };
      m.sub.wrapped = true;
    }
  }
  return list;
}
