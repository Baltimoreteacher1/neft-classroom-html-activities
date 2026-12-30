// Math Studio core: the validated contracts, the deterministic support ladder, answer checking, the model <-> practice
// adapters and the saved state. No DOM here, so tools/math-studio.test.mjs runs every rule in Node.
import { controls, evaluate, numericAnswer, puzzle } from '../../curriculum/learning-labs/shared/math.mjs';

export { verifyHandoff, verifySolve } from '../../curriculum/learning-labs/shared/practice-model.mjs';

export const STAGES = ['properties', 'explore', 'understand', 'practice', 'apply', 'reflect', 'mstar', 'games'];
export const STAGE_NAMES = {
  properties: ['Properties', 'Propiedades'],
  explore: ['Explore', 'Explora'],
  understand: ['Understand', 'Comprende'],
  practice: ['Practice', 'Practica'],
  apply: ['Apply', 'Aplica'],
  reflect: ['Reflect', 'Reflexiona'],
  mstar: ['MSTAR Practice', 'Práctica MSTAR'],
  games: ['Games', 'Juegos'],
};
export const STORE_PREFIX = 'ewl:math-studio:v1:';
const LESSON_ID = /^\d+-\d+$/;

// ---- Contracts ------------------------------------------------------------------------------------------------------
// Each field names a check; a trailing ? makes it optional. validate() throws a TypeError naming every bad field, so a
// broken hand-off fails loudly instead of opening a model on the wrong numbers.
const CHECKS = {
  lesson: (v) => typeof v === 'string' && LESSON_ID.test(v),
  str: (v) => typeof v === 'string' && v.length > 0,
  int: (v) => Number.isInteger(v) && v >= 0,
  num: (v) => typeof v === 'number' && Number.isFinite(v),
  nums: (v) => Array.isArray(v) && v.length > 0 && v.every((n) => typeof n === 'number' && Number.isFinite(n)),
  strs: (v) => Array.isArray(v) && v.every((s) => typeof s === 'string'),
  stage: (v) => STAGES.includes(v),
  any: () => true,
};
export const CONTRACTS = {
  // Practice -> model: the question's own quantities, verified at build time against the model's evaluation.
  handoff: { lessonId: 'lesson', conceptId: 'str', modelId: 'str', problemId: 'str', params: 'nums', response: 'any?', misconception: 'str?', hintLevel: 'int', supports: 'strs', returnTo: 'stage' },
  // Model -> practice: a fresh item built from the model's current state.
  transfer: { lessonId: 'lesson', conceptId: 'str', modelId: 'str', problemId: 'str', start: 'nums', free: 'int', target: 'num', metric: 'str', tolerance: 'num' },
  item: { id: 'str', kind: 'str', prompt: 'str' },
};
export function validate(kind, obj) {
  const spec = CONTRACTS[kind];
  if (!spec) throw new TypeError(`Unknown contract: ${kind}`);
  if (!obj || typeof obj !== 'object') throw new TypeError(`${kind}: expected an object`);
  const bad = Object.entries(spec).filter(([field, rule]) => {
    const optional = rule.endsWith('?');
    const value = obj[field];
    if (value === undefined || value === null) return !optional;
    return !CHECKS[rule.replace('?', '')](value);
  }).map(([field]) => field);
  if (bad.length) throw new TypeError(`${kind}: invalid ${bad.join(', ')}`);
  return obj;
}

// ---- Answer checking ------------------------------------------------------------------------------------------------
/** A multiple-choice answer. Feedback and the misconception come only from what was authored for that choice. */
export function checkChoice(item, choice, misconceptions = {}) {
  const correct = choice === item.correct;
  const tag = correct ? null : item.tags?.[choice] || null;
  const trap = tag && misconceptions[tag] ? { id: tag, ...misconceptions[tag] } : null;
  return { correct, feedback: correct ? '' : item.feedback?.[choice] || '', feedbackEs: correct ? '' : item.feedbackEs?.[choice] || '', misconception: trap };
}

/** A numeric answer: fractions and mixed numbers are accepted; a known slip gets its authored feedback. */
export function checkNumber(item, text) {
  const value = numericAnswer(text);
  if (!Number.isFinite(value)) return { correct: false, parsed: false, feedback: '' };
  const tol = item.tolerance ?? 1e-6;
  const correct = Math.abs(value - item.answer) <= tol;
  const slip = correct ? null : (item.mistakes || []).find((m) => Math.abs(m.answer - value) <= Math.max(tol, 1e-6));
  return { correct, parsed: true, value, feedback: slip?.feedback || '' };
}

/**
 * One Apply blank. A key is one value or a list of accepted forms; any of them is right. Numbers compare by value
 * ("$9" and "Tuesday" compare as text), and a key that is a number plus a unit ("4 GB") accepts the number alone.
 * A percent is not a unit ("60 percent" is not 60), and a fraction already printed in the sentence frame is the
 * given, not the answer ("3/5 = ___").
 */
export function checkBlank(key, text, frame = '') {
  const norm = (v) => String(v ?? '').trim().toLowerCase().replace(/[−–]/g, '-').replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ').replace(/ ?([(),/]) ?/g, '$1');
  const typed = norm(text);
  const forms = [key].flat().map(norm);
  if (forms.includes(typed)) return true;
  if (typed.includes('/') && norm(frame).includes(typed)) return false;
  return forms.some((form) => {
    const number = numericAnswer(form.replace(/^(-?[\d.,]+) (?!percent\b|por ciento\b)[a-z]+$/, '$1'));
    return Number.isFinite(number) && checkNumber({ answer: number }, text).correct;
  });
}

/** Error analysis: the student names the step where the mistake happens. */
export const checkStep = (item, step) => ({ correct: step === item.errorStep });

/** Keywords a written explanation mentions. Reported as evidence, never as a grade. */
export function keywordEvidence(text, keywords = []) {
  const t = String(text || '').toLowerCase();
  const used = keywords.filter((k) => t.includes(String(k).toLowerCase()));
  return { used, missing: keywords.filter((k) => !used.includes(k)) };
}

// ---- Support ladder -------------------------------------------------------------------------------------------------
// Decisions use only what happened on this item: wrong attempts, hints opened, whether the model was used. Three levels
// of help, then a complete worked example, then a DIFFERENT question. Language settings never change the mathematics.
export const SUPPORT_LEVELS = ['cue', 'visual', 'guide', 'worked'];
export function freshRecord() {
  return { attempts: 0, wrong: 0, hints: 0, model: false, worked: false, result: null, response: null };
}
/** The help to offer next. `hasModel` is true only when the item has a verified model hand-off. */
export function nextSupport(rec, item, hasModel) {
  if (rec.result) return { level: null };
  const hints = item.hints || [];
  if (rec.wrong >= 3 || rec.hints >= 4) return { level: 'worked' };
  const step = Math.max(rec.wrong, rec.hints);
  if (step === 0) return { level: 'cue', text: hints[0] || '' };
  if (step === 1) return hasModel ? { level: 'visual', text: hints[1] || hints[0] || '' } : { level: 'guide', text: hints[1] || hints[0] || '' };
  return { level: 'guide', text: hints[2] || hints[hints.length - 1] || '' };
}
/** Fold one attempt into the record. Independent = right first time with no hints, no model and no worked example. */
export function recordAttempt(rec, correct, response) {
  const next = { ...rec, attempts: rec.attempts + 1, response };
  if (correct) next.result = rec.wrong === 0 && rec.hints === 0 && !rec.model && !rec.worked ? 'independent' : 'supported';
  else next.wrong = rec.wrong + 1;
  return next;
}
export const revealWorked = (rec) => ({ ...rec, worked: true, result: rec.result || 'revealed' });

/** The next item to offer after one is finished: an unanswered item, preferring one that shares a misconception tag. */
export function pickNext(items, records, current) {
  const open = items.filter((it) => it.id !== current?.id && !records[it.id]?.result);
  if (!open.length) return null;
  const tags = new Set((current?.tags || []).filter(Boolean));
  return open.find((it) => (it.tags || []).some((t) => t && tags.has(t))) || open[0];
}

// ---- Model adapters -------------------------------------------------------------------------------------------------
const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(4)))).replace('-', '−');
const usedFields = (model) => controls(model).map((f, i) => ({ ...f, i })).filter((f) => f.label !== 'Unused');
export const conceptId = (model) => `${model.kind}:${model.mode}`;

/** The model's settings in words, e.g. "Juice (cups) = 3, Water (cups) = 2". */
export function describeSettings(model, values, skip = -1) {
  return usedFields(model).filter((f) => f.i !== skip).map((f) => `${f.label} = ${fmt(values[f.i])}`).join(', ');
}

/** Model -> practice: ask for the readout the student just watched, with the model hidden. Null when not meaningful. */
export function predictItem(model, values, lessonId) {
  if (model.kind === 'inequality') return null; // the readout is the test value itself
  let r;
  try { r = evaluate(model, values); } catch { return null; }
  if (!Number.isFinite(r.value)) return null;
  const tolerance = Number.isInteger(r.value) ? 1e-9 : 0.006;
  return validate('item', {
    id: `predict-${conceptId(model)}-${values.join('_')}`,
    kind: 'num',
    lessonId,
    prompt: `The model is set to ${describeSettings(model, values)}. Without the model, what is the ${r.label.toLowerCase()}?`,
    answer: r.value,
    tolerance,
    unit: r.unit || '',
    explanation: `${r.equation}. ${r.note}`,
    hints: [
      `Use the same relationship the readout used: ${r.label.toLowerCase()}.`,
      // A data readout lists the statistics themselves, so its second hint orders the values instead.
      model.kind === 'data'
        ? `Put the values in order: ${[...values].sort((a, b) => a - b).map(fmt).join(', ')}.`
        : `Work it out: ${r.equation.split(/[=≈]/)[0].trim()}.`,
    ],
    mistakes: [],
  });
}

/** Model -> practice transfer: a new target the student must reach by reasoning about one quantity. */
export function transferTask(model, lessonId, round = 1, level = 1) {
  let p;
  try { p = puzzle(model, round, level); } catch { return null; }
  const fields = controls(model);
  const field = fields[p.free];
  if (!field || field.label === 'Unused') return null;
  return validate('transfer', {
    lessonId,
    conceptId: conceptId(model),
    modelId: `${model.kind}`,
    problemId: `transfer-${conceptId(model)}-${round}-${level}`,
    start: p.start,
    free: p.free,
    target: p.target,
    metric: p.metric,
    tolerance: Math.max(p.tolerance, Number.isInteger(p.target) ? 1e-9 : 0.006),
    prompt: `New problem, no model. Keep ${describeSettings(model, p.start, p.free) || 'everything else the same'}. What value of “${field.label}” makes the ${p.metric.toLowerCase()} equal ${fmt(p.target)}?`,
    field: field.label,
  });
}
/** A transfer answer is right when it produces the target: checked through the relationship, so every valid value counts. */
export function checkTransfer(model, task, text) {
  const value = numericAnswer(text);
  if (!Number.isFinite(value)) return { correct: false, parsed: false };
  const values = task.start.map((v, i) => (i === task.free ? value : v));
  let r;
  try { r = evaluate(model, values); } catch { return { correct: false, parsed: true, value }; }
  return { correct: Math.abs(r.value - task.target) <= task.tolerance, parsed: true, value, got: r.value };
}

// ---- Saved state ----------------------------------------------------------------------------------------------------
export function freshState(lessonId) {
  return {
    version: 1, lessonId, stage: 'explore', visited: [], updatedAt: 0,
    explore: { started: false, prediction: '', notes: '', values: null, checks: {} },
    understand: { step: 0, answer: '', checks: {} },
    practice: { level: 'regular', current: { regular: null, challenge: null }, items: {} },
    apply: { responses: {}, compared: {}, checks: {}, hints: {}, blanks: [], rubric: [] },
    reflect: { items: {}, writing: '', revised: {} },
    mstar: { at: {}, items: {} },
    games: {},
    background: {},
    handoff: null,
  };
}
const isRecord = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
/** One stage's saved work over its fresh shape. A damaged field falls back to fresh; everything else is kept. */
function mergeStage(fresh, saved) {
  if (!isRecord(saved)) return fresh;
  const out = { ...fresh, ...saved };
  for (const [key, value] of Object.entries(fresh)) {
    if (isRecord(value) && !isRecord(out[key])) out[key] = value;
    if (Array.isArray(value) && !Array.isArray(out[key])) out[key] = value;
  }
  if (isRecord(out.items)) out.items = Object.fromEntries(Object.entries(out.items).filter(([, item]) => isRecord(item)));
  return out;
}
/** Additive load: unknown or older fields never erase valid work, and a different version starts fresh. */
export function loadState(storage, lessonId) {
  const base = freshState(lessonId);
  let saved = null;
  try { saved = JSON.parse(storage.getItem(STORE_PREFIX + lessonId) || 'null'); } catch { saved = null; }
  if (!saved || saved.version !== 1 || saved.lessonId !== lessonId) return base;
  const merged = { ...base, ...saved };
  for (const key of ['explore', 'understand', 'practice', 'apply', 'reflect', 'mstar', 'games']) merged[key] = mergeStage(base[key], saved[key]);
  if (!Array.isArray(merged.visited)) merged.visited = [];
  merged.practice.current = { ...base.practice.current, ...(saved.practice?.current || {}) };
  if (!STAGES.includes(merged.stage)) merged.stage = 'explore';
  return merged;
}
// A first visit also writes a timestamp. Keep it from replacing a lesson in progress.
export function hasLessonProgress(state) {
  const first = state.lessonId === '6-6' ? 'properties' : 'understand';
  const beyondStart = (stage) => STAGES.includes(stage) && stage !== first && stage !== 'explore';
  return Number.isFinite(state.updatedAt) && state.updatedAt > 0 && Boolean(
    beyondStart(state.stage) || (Array.isArray(state.visited) && state.visited.some(beyondStart)) ||
    state.understand.step > 0 || state.understand.answer ||
    [state.understand.checks, state.practice.items, state.reflect.items].some((items) =>
      Object.values(items || {}).some((item) => item?.attempts || item?.result || item?.hints)) ||
    Object.values(state.practice.studio || {}).some((level) => level?.done > 0)
  );
}
export function saveState(storage, state) {
  state.updatedAt = Date.now();
  try { storage.setItem(STORE_PREFIX + state.lessonId, JSON.stringify(state)); return true; } catch { return false; }
}

// ---- Evidence -------------------------------------------------------------------------------------------------------
/** Participation, completion, supported correctness and independent understanding, kept apart. */
export function evidence(state, data) {
  const recs = { ...state.practice.items };
  const practice = (level) => {
    const ids = (data.practice[level] || []).map((it) => it.id);
    const r = ids.map((id) => recs[id]).filter(Boolean);
    return {
      total: ids.length,
      tried: r.filter((x) => x.attempts > 0 || x.result).length,
      independent: r.filter((x) => x.result === 'independent').length,
      supported: r.filter((x) => x.result === 'supported').length,
      revealed: r.filter((x) => x.result === 'revealed').length,
      hints: r.reduce((a, x) => a + (x.hints || 0), 0),
      attempts: r.reduce((a, x) => a + (x.attempts || 0), 0),
      model: r.filter((x) => x.model).length,
    };
  };
  const reflectIds = (data.reflect.checks || []).map((it) => it.id);
  const rr = reflectIds.map((id) => state.reflect.items[id]).filter(Boolean);
  const errors = {};
  for (const r of [...Object.values(recs), ...rr]) for (const tag of r.tags || []) errors[tag] = (errors[tag] || 0) + 1;
  return {
    explored: Boolean(state.explore.prediction || state.explore.notes || Object.keys(state.explore.checks).length),
    understood: state.visited.includes('understand'),
    regular: practice('regular'),
    challenge: practice('challenge'),
    applied: Object.values(state.apply.responses).filter((t) => String(t).trim().length >= 15).length,
    reflect: {
      total: reflectIds.length,
      independent: rr.filter((x) => x.result === 'independent').length,
      revised: rr.filter((x) => x.result === 'supported').length,
      notYet: rr.filter((x) => x.result === 'revealed' || (x.attempts && !x.result)).length,
      wrote: String(state.reflect.writing || '').trim().length >= 15,
    },
    errors,
  };
}

/**
 * Safe arithmetic and simple algebraic evaluator for the Apply quick test bench.
 * Supports +, -, *, /, ^, parentheses, implicit multiplication (3p, 2(4)), and var=val pairs.
 */
export function evalMathExpr(exprText, varsText = '') {
  const vars = {};
  for (const part of String(varsText || '').split(/[,;\s]+/)) {
    const m = /^([a-zA-Z])\s*=\s*(-?\d+(?:\.\d+)?)$/.exec(part.trim());
    if (m) vars[m[1].toLowerCase()] = Number(m[2]);
  }
  const src = String(exprText || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\$/g, '').trim();
  if (!src) return { ok: false, error: 'empty' };
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/\d|\./.test(ch)) {
      let num = '';
      while (i < src.length && /[\d.]/.test(src[i])) num += src[i++];
      if (isNaN(Number(num))) return { ok: false, error: 'number' };
      tokens.push({ t: 'num', v: Number(num) });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      const name = ch.toLowerCase();
      if (!(name in vars)) return { ok: false, error: 'var', name };
      tokens.push({ t: 'num', v: vars[name] });
      i++;
      continue;
    }
    if ('+-*/^()'.includes(ch)) { tokens.push({ t: 'op', v: ch }); i++; continue; }
    return { ok: false, error: 'char', ch };
  }
  // Insert implicit multiplication: num followed by '(' or '(' followed by num? Wait: num + var already became num + num!
  const norm = [];
  for (let k = 0; k < tokens.length; k++) {
    const cur = tokens[k], prev = norm[norm.length - 1];
    if (prev && ((prev.t === 'num' && cur.t === 'num') || (prev.t === 'num' && cur.v === '(') || (prev.v === ')' && (cur.t === 'num' || cur.v === '(')))) {
      norm.push({ t: 'op', v: '*' });
    }
    norm.push(cur);
  }
  let pos = 0;
  const peek = () => norm[pos];
  const eat = () => norm[pos++];
  const parsePrimary = () => {
    const tk = peek();
    if (!tk) throw new Error('eof');
    if (tk.t === 'op' && tk.v === '-') { eat(); return -parsePrimary(); }
    if (tk.t === 'op' && tk.v === '+') { eat(); return parsePrimary(); }
    if (tk.t === 'num') { eat(); return tk.v; }
    if (tk.t === 'op' && tk.v === '(') {
      eat();
      const val = parseExpr();
      if (!peek() || peek().v !== ')') throw new Error('paren');
      eat();
      return val;
    }
    throw new Error('token');
  };
  const parsePow = () => {
    let left = parsePrimary();
    while (peek()?.t === 'op' && peek().v === '^') { eat(); left = Math.pow(left, parsePow()); }
    return left;
  };
  const parseTerm = () => {
    let left = parsePow();
    while (peek()?.t === 'op' && (peek().v === '*' || peek().v === '/')) {
      const op = eat().v;
      const right = parsePow();
      if (op === '/' && right === 0) throw new Error('div0');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };
  const parseExpr = () => {
    let left = parseTerm();
    while (peek()?.t === 'op' && (peek().v === '+' || peek().v === '-')) {
      const op = eat().v;
      left = op === '+' ? left + parseTerm() : left - parseTerm();
    }
    return left;
  };
  try {
    const value = parseExpr();
    if (pos !== norm.length || !Number.isFinite(value)) return { ok: false, error: 'syntax' };
    return { ok: true, value: Math.round(value * 1e6) / 1e6 };
  } catch (e) {
    return { ok: false, error: e.message || 'syntax' };
  }
}

/** 3-pillar coaching check for Apply written responses. */
export function analyzeReasoning(text, keywords = []) {
  const s = String(text || '');
  const hasMathEvidence = /\d/.test(s);
  const kw = keywordEvidence(s, keywords);
  const hasKeywords = !keywords.length || kw.used.length > 0;
  const hasExplanation = /\b(because|since|means|represents|therefore|so|for each|per|equals|porque|ya que|significa|representa|por cada|entonces|igual)\b/i.test(s) || s.trim().length >= 45;
  return { hasMathEvidence, hasKeywords, hasExplanation, kw };
}
