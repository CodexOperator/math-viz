// tools/lib/tex-unicode.mjs — turns the TeX subset used in the data files into plain Unicode maths that reads well
// in a Google Doc: z₀, e^(iπ/4), ∮_γ f(z) dz, Σ(n=0 to ∞) zⁿ/n!. No dependencies. Owner: CONTENT agent.
// Throws on anything it does not know, so a bad conversion can never slip into the guide.

const SYMBOL = {
  pi: 'π', theta: 'θ', alpha: 'α', rho: 'ρ', zeta: 'ζ', xi: 'ξ', varepsilon: 'ε', epsilon: 'ε', phi: 'φ', delta: 'δ',
  gamma: 'γ', Delta: 'Δ', infty: '∞', sum: 'Σ', int: '∫', oint: '∮', iint: '∬',
  dots: '…', cdots: '⋯', ldots: '…', pm: '±',
  // added for the Riemann Hypothesis focus (js/data/rh/**); nothing in the Test 1 / Test 2 data uses these
  sigma: 'σ', eta: 'η', beta: 'β', psi: 'ψ', chi: 'χ', lambda: 'λ', mu: 'μ', Gamma: 'Γ', Lambda: 'Λ', prod: 'Π',
};
const RELATION = {
  to: '→', mapsto: '↦', le: '≤', ge: '≥', ne: '≠', approx: '≈', in: '∈', notin: '∉', iff: '⟺', Rightarrow: '⇒',
  Leftarrow: '⇐', subseteq: '⊆', setminus: '∖', longrightarrow: '⟶', cdot: '·', times: '×',
  Longrightarrow: '⟹', leftrightarrow: '↔', equiv: '≡', mid: '|', bmod: 'mod',
};
const FUNC = new Set(['ln', 'log', 'cos', 'sin', 'tan', 'arctan', 'exp', 'arg', 'sinh', 'cosh', 'min', 'max', 'lim']);
const QUANT = { forall: '∀', exists: '∃' };
const DROP = new Set(['left', 'right', 'big', 'Big', 'bigl', 'bigr', 'Bigl', 'Bigr', 'displaystyle', '!']);
const SPACE = new Set([',', ';', ':', ' ', 'quad', 'qquad']);
const BB = { C: 'ℂ', R: 'ℝ', Z: 'ℤ', N: 'ℕ', Q: 'ℚ' };
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '−': '⁻', '-': '⁻', '(': '⁽', ')': '⁾', n: 'ⁿ', k: 'ᵏ', m: 'ᵐ' };
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '−': '₋', '-': '₋', n: 'ₙ', k: 'ₖ', m: 'ₘ' };
const SUPCHARS = new Set(Object.values(SUP));
const SUBCHARS = new Set(Object.values(SUB));

function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      const m = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
      if (!m) throw new Error(`tex: stray backslash in "${src}"`);
      out.push({ t: 'cmd', v: m[1] }); i += m[0].length;
    } else if (ch === '{') { out.push({ t: '{' }); i += 1; }
    else if (ch === '}') { out.push({ t: '}' }); i += 1; }
    else if (ch === '^' || ch === '_') { out.push({ t: ch }); i += 1; }
    else if (/\s/.test(ch)) { while (i < src.length && /\s/.test(src[i])) i += 1; out.push({ t: 'sp' }); }
    else { out.push({ t: 'ch', v: ch }); i += 1; }
  }
  return out;
}

// Parse into a tree: nodes are { k: 'text'|'sym'|'rel'|'func'|'space'|'frac'|'sqrt'|'sup'|'sub'|'group'|'op', ... }.
function parse(src) {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  function arg() { // one argument: a braced group or a single token
    while (peek() && peek().t === 'sp') p += 1;
    const tk = peek();
    if (!tk) throw new Error(`tex: missing argument in "${src}"`);
    if (tk.t === '{') { p += 1; const g = seq(true); return { k: 'group', items: g }; }
    return atom();
  }
  function atom() {
    const tk = toks[p]; p += 1;
    if (tk.t === 'ch') return { k: 'text', v: tk.v === '-' ? '−' : tk.v === "'" ? '′' : tk.v };
    if (tk.t === 'sp') return { k: 'space' };
    if (tk.t === '{') { const g = seq(true); return { k: 'group', items: g }; }
    if (tk.t === '^') return { k: 'sup', arg: arg() };
    if (tk.t === '_') return { k: 'sub', arg: arg() };
    if (tk.t === 'cmd') {
      const v = tk.v;
      if (v in SYMBOL) return { k: 'sym', v: SYMBOL[v], op: ['sum', 'int', 'oint', 'iint'].includes(v) ? v : null };
      if (v in RELATION) return { k: 'rel', v: RELATION[v] };
      if (v in QUANT) return { k: 'sym', v: QUANT[v] };
      if (FUNC.has(v)) return { k: 'func', v };
      if (DROP.has(v)) return { k: 'text', v: '' };
      if (SPACE.has(v)) return { k: 'space', hard: true };   // \, \; \quad: an explicit space, always kept
      if (v === 'frac' || v === 'dfrac' || v === 'tfrac') { const a = arg(); const b = arg(); return { k: 'frac', a, b }; }
      if (v === 'sqrt') return { k: 'sqrt', arg: arg() };
      if (v === 'operatorname' || v === 'text' || v === 'mathrm') { const a = arg(); return { k: v === 'text' ? 'plain' : 'func', v: rawText(a), named: true }; }
      if (v === 'mathbb') { const a = rawText(arg()); if (!(a in BB)) throw new Error(`tex: \\mathbb{${a}}`); return { k: 'sym', v: BB[a] }; }
      if (v === 'overline' || v === 'bar') return { k: 'bar', arg: arg() };
      if (v === 'hat') { const a = rawText(arg()); return { k: 'text', v: `${a}̂` }; }                       // \hat g
      if (v === 'pmod') { const a = rawText(arg()); return { k: 'plain', v: ` (mod ${a})` }; }                 // \pmod 4
      if (v === 'xrightarrow') { const a = rawText(arg()).trim(); return { k: 'rel', v: `→ (${a})` }; }       // \xrightarrow{text}
      if (v === 'not') { // \not\to, \not=
        while (peek() && peek().t === 'sp') p += 1;
        const nx = toks[p]; p += 1;
        if (nx && nx.t === 'cmd' && nx.v === 'to') return { k: 'rel', v: '↛' };
        if (nx && nx.t === 'ch' && nx.v === '=') return { k: 'rel', v: '≠' };
        if (nx && nx.t === 'cmd' && nx.v === 'in') return { k: 'rel', v: '∉' };
        throw new Error(`tex: \\not before something unknown in "${src}"`);
      }
      if (v === '{' || v === '}' || v === '|' || v === '%' || v === '#' || v === '&') return { k: 'text', v };
      throw new Error(`tex: unknown command \\${v} in "${src}"`);
    }
    throw new Error(`tex: unexpected token in "${src}"`);
  }
  function seq(inGroup) {
    const items = [];
    while (p < toks.length) {
      if (toks[p].t === '}') { if (!inGroup) throw new Error(`tex: unbalanced } in "${src}"`); p += 1; return items; }
      items.push(atom());
    }
    if (inGroup) throw new Error(`tex: unbalanced { in "${src}"`);
    return items;
  }
  function rawText(node) {
    if (node.k === 'group') return node.items.map(rawText).join('');
    if (node.k === 'text' || node.k === 'plain') return node.v;
    if (node.k === 'space') return ' ';
    if (node.k === 'sym') return node.v;
    throw new Error(`tex: cannot read plain text in "${src}"`);
  }
  return seq(false);
}

const isWordStart = (s) => /^[A-Za-z0-9α-ωΑ-Ωℂℝℤ√∫∮∬Σ(|∞]/u.test(s);
const endsWord = (s) => /[A-Za-z0-9α-ωΑ-Ω!)\]|′⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵏᵐ⁺⁻⁾₀-₉ₙₖₘ∞]$/u.test(s);

function mapAll(s, table) {
  let out = '';
  for (const ch of s) { if (!(ch in table)) return null; out += table[ch]; }
  return out;
}
// Is the string one tight factor (safe as a numerator or denominator without brackets)?
function tight(s, forDenominator) {
  if (/^\(.*\)[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵏᵐ⁺⁻⁽⁾]*$/u.test(s) && balancedOuter(s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵏᵐ⁺⁻⁽⁾]*$/u, ''))) return true;
  if (/^\|[^|]*\|$/u.test(s)) return true;
  if (/^\d+(\.\d+)?$/.test(s)) return true;
  if (/^d[a-z]$/.test(s) || /^\d+!$/.test(s)) return true;                                                           // dz, dt in d/dz
  const scripts = '[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵏᵐ⁺⁻⁽⁾₀₁₂₃₄₅₆₇₈₉ₙₖₘ₊₋′]*';
  if (new RegExp(`^√?[A-Za-zα-ωΑ-Ω]${scripts}!?$`, 'u').test(s)) return true;                 // z, n!, R², √e
  if (new RegExp(`^√\\d+${scripts}$`, 'u').test(s)) return true;                               // √3, √5ⁿ⁺¹
  if (new RegExp(`^[A-Za-zα-ωΑ-Ω]${scripts}\\([^()]*\\)$`, 'u').test(s)) return true;                    // f(z), f′(z): fine on either side
  if (!forDenominator) {
    if (new RegExp(`^\\d*[A-Za-zα-ωΑ-Ω]${scripts}(√\\d+)?$`, 'u').test(s)) return true;        // 3π, 5π, e²√3
    if (new RegExp(`^[A-Za-zα-ωΑ-Ω]${scripts}\\([^()]*\\)$`, 'u').test(s)) return true;        // f(z), f⁽ⁿ⁾(α)
    if (/^[^\s+−=<>≤≥·]+$/u.test(s) && !/[/]/.test(s)) return true;                            // any run with no top-level operator
  }
  return false;
}
function balancedOuter(s) { // true when the first "(" closes at the very end
  let d = 0;
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '(') d += 1;
    if (s[i] === ')') { d -= 1; if (d === 0 && i < s.length - 1) return false; }
  }
  return d === 0;
}

function render(items) {
  let out = '';
  let lastKind = null;
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    const nextNonSpace = () => { let j = i + 1; while (j < items.length && (items[j].k === 'space' || (items[j].k === 'text' && items[j].v === ''))) j += 1; return items[j]; };
    let piece = ''; let kind = it.k;
    switch (it.k) {
      case 'text': piece = it.v; break;
      case 'plain': piece = it.v; break;
      case 'space': {
        // TeX ignores a space after a command name. Keep it only where it separates words or follows an operator.
        const prev = items[i - 1]; const nx = nextNonSpace();
        const afterSym = prev && prev.k === 'sym';
        const nxIsWord = nx && (nx.k === 'sym' || nx.k === 'frac' || nx.k === 'sqrt' || (nx.k === 'text' && /^[A-Za-z0-9(|]/.test(nx.v)));
        if (!it.hard && afterSym && nxIsWord && !(prev.op) && !/[∀∃…⋯]/u.test(prev.v)) piece = '';
        else piece = ' ';
        break;
      }
      case 'sym': {
        piece = it.v;
        if (it.op) { // big operator with limits: collect _ and ^ that follow
          let lo = null; let hi = null; let j = i + 1;
          while (j < items.length && (items[j].k === 'sub' || items[j].k === 'sup')) { if (items[j].k === 'sub') lo = renderNode(items[j].arg); else hi = renderNode(items[j].arg); j += 1; }
          i = j - 1;
          lo = lo === null ? null : lo.trim(); hi = hi === null ? null : hi.trim();
          if (it.op === 'sum') piece = lo !== null && hi !== null ? `Σ(${lo.replace(/\s*=\s*/, '=')} to ${hi}) ` : lo !== null ? `Σ(${lo}) ` : 'Σ ';
          else if (lo !== null && hi !== null) {
            const a = mapAll(lo, SUB); const b = mapAll(hi, SUP);
            piece = a && b ? `${it.v}${a}${b} ` : `${it.v}[${lo} to ${hi}] `;
          } else if (lo !== null) piece = /^[A-Za-zα-ω]$/u.test(lo) ? `${it.v}_${lo} ` : `${it.v}[${lo}] `;
          else piece = it.v;
          kind = 'bigop';
        }
        break;
      }
      case 'rel': piece = ` ${it.v} `; break;
      case 'func': {
        piece = it.v;
        if (it.v === 'lim') { // \lim_{n\to\infty}
          const nx = items[i + 1];
          if (nx && nx.k === 'sub') { piece = `lim(${renderNode(nx.arg).replace(/\s+/g, '')}) `; i += 1; kind = 'bigop'; }
        }
        break;
      }
      case 'frac': {
        const a = renderNode(it.a).trim(); const b = renderNode(it.b).trim();
        piece = `${tight(a, false) ? a : `(${a})`}/${tight(b, true) ? b : `(${b})`}`;
        { // a fraction that multiplies what follows gets its own brackets: (3/2) ln 2, (2πi/n!) f(z₀)
          const nx = nextNonSpace();
          const multiplies = nx && ((nx.k === 'text' && /^[A-Za-z0-9(]/.test(nx.v)) || nx.k === 'func' || nx.k === 'sqrt' || nx.k === 'group' || (nx.k === 'sym' && !nx.op && !/[…⋯∀∃]/u.test(nx.v)));
          if (multiplies && a !== 'd' && !(nx.k === 'text' && nx.v === 'd')) piece = `(${piece})`;
        }
        break;
      }
      case 'sqrt': { const a = renderNode(it.arg).trim(); piece = /^(\d+|[A-Za-zα-ω])$/u.test(a) ? `√${a}` : `√(${a})`; break; }
      case 'bar': { const a = renderNode(it.arg).trim(); piece = /^[A-Za-z]$/.test(a) ? `${a}̄` : /^[A-Za-z][₀-₉]$/u.test(a) ? `${a[0]}̄${a[1]}` : `conj(${a})`; break; }
      case 'group': piece = render(it.items); break;
      case 'sup': {
        const a = renderNode(it.arg).replace(/\s+/g, ' ').trim();
        const compact = a.replace(/\s/g, '');
        const m = compact.length <= 5 ? mapAll(compact, SUP) : null;
        if (m) piece = m;
        else if ([...a].length === 1) piece = `^${a}`;
        else piece = `^(${a})`;
        break;
      }
      case 'sub': {
        const a = renderNode(it.arg).replace(/\s+/g, ' ').trim();
        const compact = a.replace(/\s/g, '');
        const m = compact.length <= 5 ? mapAll(compact, SUB) : null;
        if (m) piece = m;
        else if (/^[A-Za-zα-ω]+$/u.test(a)) piece = `_${a}`;
        else piece = `[${a}]`;
        break;
      }
      default: throw new Error(`tex: cannot render node ${it.k}`);
    }
    // spacing fixes between neighbours
    if (piece) {
      const afterFracOrFunc = lastKind === 'frac' || lastKind === 'func';
      const opensBar = piece[0] === '|';
      if (afterFracOrFunc && !/\s$/.test(out) && isWordStart(piece) && it.k !== 'sup' && it.k !== 'sub' && !opensBar && !(lastKind === 'func' && piece[0] === '(')) out += ' ';
      if ((it.k === 'func' || kind === 'bigop') && out && endsWord(out) && !/[\s|]$/.test(out)) out += ' ';
      out += piece;
      if (!(it.k === 'space')) lastKind = kind;
      else if (piece === ' ') lastKind = null;
    }
  }
  return out;
}
function renderNode(node) { return node.k === 'group' ? render(node.items) : render([node]); }

export function texToUnicode(src) {
  let s = render(parse(String(src)));
  s = s.replace(/[ \t]+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/ ,/g, ',').replace(/ ([;:])/g, '$1').trim();
  s = s.replace(/\{ /g, '{').replace(/ \}/g, '}');
  if (/[\\$]/.test(s)) throw new Error(`tex: conversion left a backslash or dollar in "${s}" (from "${src}")`);
  return s;
}

// A Rich string: prose with $inline TeX$ and **bold**. Returns { text, bold: [substrings] } with the TeX converted.
export function richToPlain(rich) {
  const parts = String(rich).split('$');
  if (parts.length % 2 === 0) throw new Error(`rich: odd number of $ in "${rich}"`);
  let marked = '';
  parts.forEach((seg, k) => { marked += k % 2 ? texToUnicode(seg) : seg; });
  const bold = [];
  const text = marked.replace(/\*\*(.+?)\*\*/g, (_, inner) => { bold.push(inner); return inner; });
  if (/[\\$]/.test(text)) throw new Error(`rich: conversion left a backslash or dollar in "${text}"`);
  return { text, bold, marked };
}
