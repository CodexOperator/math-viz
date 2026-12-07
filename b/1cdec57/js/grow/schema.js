// js/grow/schema.js — the shapes a model must answer in, and a small JSON-schema validator. Pure: no DOM, runs in Node.
//
// Everything a model returns is checked here before any of it reaches the graph or the page. Output that does not
// fit is repaired once (the engine asks again with the errors) or dropped. It is never drawn raw.
//
//   validate(schema, value) -> string[]        the errors, empty when the value fits
//   forProvider(schema) -> schema              the same schema without the keywords a provider's structured-output
//                                              mode rejects (lengths and numeric bounds). We still check them here.
//   parseJsonLoose(text) -> value | undefined  JSON, also when wrapped in a code fence or in prose
//   SCHEMAS                                    one schema per engine operation

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);

export function validate(schema, value, path = '$', errors = []) {
  if (!schema || typeof schema !== 'object' || errors.length > 24) return errors;
  if (schema.type) {
    const want = Array.isArray(schema.type) ? schema.type : [schema.type];
    const got = typeOf(value);
    const ok = want.includes(got) || (got === 'integer' && want.includes('number'));
    if (!ok) { errors.push(`${path}: expected ${want.join(' or ')}, got ${got}`); return errors; }
  }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: must be one of ${schema.enum.join(', ')}`);
  if (typeof value === 'string') {
    if (schema.maxLength != null && value.length > schema.maxLength) errors.push(`${path}: longer than ${schema.maxLength} characters`);
    if (schema.minLength != null && value.length < schema.minLength) errors.push(`${path}: shorter than ${schema.minLength} characters`);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) errors.push(`${path}: not a finite number`);
    if (schema.minimum != null && value < schema.minimum) errors.push(`${path}: below ${schema.minimum}`);
    if (schema.maximum != null && value > schema.maximum) errors.push(`${path}: above ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) errors.push(`${path}: fewer than ${schema.minItems} items`);
    if (schema.maxItems != null && value.length > schema.maxItems) errors.push(`${path}: more than ${schema.maxItems} items`);
    if (schema.items) value.forEach((v, i) => validate(schema.items, v, `${path}[${i}]`, errors));
  } else if (value && typeof value === 'object') {
    const props = schema.properties || {};
    for (const k of schema.required || []) if (!(k in value)) errors.push(`${path}.${k}: missing`);
    for (const k of Object.keys(value)) {
      if (k in props) validate(props[k], value[k], `${path}.${k}`, errors);
      else if (schema.additionalProperties === false) errors.push(`${path}.${k}: not allowed`);
    }
  }
  return errors;
}

const DROP = new Set(['maxLength', 'minLength', 'minimum', 'maximum', 'maxItems']);
export function forProvider(schema) {
  if (Array.isArray(schema)) return schema.map(forProvider);
  if (!schema || typeof schema !== 'object') return schema;
  const out = {};
  for (const [k, v] of Object.entries(schema)) {
    if (DROP.has(k)) continue;
    if (k === 'minItems') { out[k] = Math.min(1, v); continue; }
    out[k] = k === 'properties' ? Object.fromEntries(Object.entries(v).map(([p, s]) => [p, forProvider(s)])) : forProvider(v);
  }
  if (out.type === 'object' && !('additionalProperties' in out)) out.additionalProperties = false;
  return out;
}

export function parseJsonLoose(text) {
  if (typeof text !== 'string') return undefined;
  const tries = [text, text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '')];
  const a = text.indexOf('{');
  const b = text.lastIndexOf('}');
  if (a >= 0 && b > a) tries.push(text.slice(a, b + 1));
  for (const t of tries) { try { return JSON.parse(t); } catch { /* try the next reading */ } }
  return undefined;
}

// ---------------------------------------------------------------- the shapes
const str = (maxLength, minLength = 0) => ({ type: 'string', maxLength, ...(minLength ? { minLength } : {}) });
const conf = { type: 'number', minimum: 0, maximum: 1 };
const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });
const list = (items, maxItems, minItems = 0) => ({ type: 'array', items, maxItems, minItems });

export const NODE_KINDS = Object.freeze(['concept', 'method', 'example', 'mechanism', 'application', 'question', 'claim', 'conjecture', 'proof-sketch', 'connection']);
// The kinds that assert something. The page always labels these "unverified idea".
export const CLAIM_KINDS = Object.freeze(['claim', 'conjecture', 'proof-sketch', 'connection']);

const source = obj({ title: str(160, 1), url: str(300) });
const formula = obj({ lhs: str(200, 1), rhs: str(200, 1) });
const node = obj({
  title: str(80, 2),
  summary: str(480, 2),
  kind: { type: 'string', enum: [...NODE_KINDS] },
  why: str(260),
  confidence: conf,
  sources: list(source, 4),
  formula,
}, ['title', 'summary', 'kind', 'why', 'confidence', 'sources']);

const solid = obj({
  id: str(24, 1),
  type: { type: 'string', enum: ['box', 'cylinder', 'cone', 'sphere', 'extrude', 'union', 'difference', 'intersection'] },
  size: list({ type: 'number' }, 3),
  r: { type: 'number' }, r2: { type: 'number' }, h: { type: 'number' },
  points: list(list({ type: 'number' }, 2), 64),
  of: list(str(24, 1), 12),
  at: list({ type: 'number' }, 3),
  rot: list({ type: 'number' }, 3),
}, ['id', 'type']);

export const SCHEMAS = Object.freeze({
  nodes: obj({ nodes: list(node, 6, 1) }),
  links: obj({ links: list(obj({ from: str(16, 1), to: str(16, 1), relation: str(60, 2), note: str(220), confidence: conf }), 8) }),
  merge: obj({ pairs: list(obj({ a: str(16, 1), b: str(16, 1), same: { type: 'boolean' } }), 12) }),
  answer: obj({ answer: str(1400, 2), confidence: conf, sources: list(source, 4) }),
  critique: obj({
    verdict: { type: 'string', enum: ['survives-this-attack', 'weakened', 'broken', 'cannot-tell'] },
    reasons: list(str(300, 2), 5, 1),
    counterexample: str(400),
  }),
  note: obj({ title: str(80, 1), markdown: str(6000, 1) }),
  diagram: obj({ title: str(80, 1), svg: str(40000, 10) }),
  function: obj({ title: str(80, 1), formula: str(120, 1), note: str(400) }),
  melody: obj({ title: str(80, 1), bpm: { type: 'number', minimum: 30, maximum: 240 },
    notes: list(obj({ pitch: { type: 'integer', minimum: 24, maximum: 108 }, beats: { type: 'number', minimum: 0.125, maximum: 8 } }), 96, 1) }),
  model3d: obj({ title: str(80, 1), units: { type: 'string', enum: ['mm'] }, solids: list(solid, 40), result: str(24),
    openscad: str(12000), notes: str(600) }, ['title', 'units', 'solids', 'result', 'notes']),
});

export const ARTIFACT_TYPES = Object.freeze(['note', 'diagram', 'function', 'model3d', 'melody']);
