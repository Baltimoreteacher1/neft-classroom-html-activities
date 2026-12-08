// Distributive property (6-14) and equivalent expressions (6-6, 6-8, 6-15).
// Equivalence is always decided by the exact algebra engine, never by sampling in the UI.

import { mul, q } from "@eduwonderlab/engine/core/algebra/rational.js";
import {
  check,
  equivalent,
  evaluate,
  int,
  parse,
  pick,
  readNumber,
  rng,
  same,
  toPoly,
  VARS,
} from "./common.mjs";
import { parseTerms } from "./model-parts.mjs";

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const ascii = (s) => String(s).replace(/−/g, "-").replace(/×/g, "*");
const termCount = (text) => {
  try {
    return parseTerms(text).length;
  } catch {
    return Infinity;
  }
};

// ── distributive property ───────────────────────────────────────────────────
/** kind: numeric a(b + c) | variable a(v + c) | factor g·m v + g·n. */
export function makeDistribute(seed, params = {}) {
  const r = rng(seed);
  const kind = params.kind ?? pick(r, ["numeric", "variable", "factor"]);
  const v = params.v ?? pick(r, VARS);
  if (kind === "factor") {
    let m = params.m ?? int(r, 1, 5);
    let n = params.n ?? int(r, 1, 7);
    while (gcd(m, n) !== 1) n += 1;
    if (m === 1 && n === 1) m = 2;
    return { mode: "distribute", seed, kind, v, g: params.g ?? int(r, 2, 6), m, n };
  }
  return {
    mode: "distribute",
    seed,
    kind,
    v,
    a: params.a ?? int(r, 2, 9),
    b: params.b ?? int(r, 2, 15),
    c: params.c ?? int(r, 1, 9),
  };
}

export function distributeExpr(p) {
  if (p.kind === "factor") return `${p.g * p.m === 1 ? "" : p.g * p.m}${p.v} + ${p.g * p.n}`;
  return p.kind === "numeric" ? `${p.a}(${p.b} + ${p.c})` : `${p.a}(${p.v} + ${p.c})`;
}

/** Checks the area-model fields and the final expression, field by field. */
export function checkDistribute(p, fields, lang = "en") {
  const { area1 = "", area2 = "", final = "" } = fields;
  if (p.kind === "factor") return checkFactor(p, fields);
  const left = p.kind === "numeric" ? String(p.a * p.b) : `${p.a}${p.v}`;
  const right = String(p.a * p.c);
  if (!safeEq(area1, left)) {
    const added = p.kind === "numeric" ? String(p.a + p.b) : `${p.a} + ${p.v}`;
    return {
      ok: false,
      field: "area1",
      tag: safeEq(area1, added) ? "op-added-instead-of-multiplied" : null,
    };
  }
  if (!safeEq(area2, right)) {
    const tag = safeEq(area2, String(p.c))
      ? "algebra-distributive-partial"
      : safeEq(area2, String(p.a + p.c))
        ? "op-added-instead-of-multiplied"
        : null;
    return { ok: false, field: "area2", tag };
  }
  if (p.kind === "numeric") {
    const got = readNumber(final, lang);
    const want = q(p.a * (p.b + p.c));
    if (same(got, want)) return { ok: true };
    return {
      ok: false,
      field: "final",
      tag: same(got, q(p.a * p.b + p.c)) ? "algebra-distributive-partial" : null,
    };
  }
  const expected = `${p.a}(${p.v} + ${p.c})`;
  if (/[()]/.test(final) && safeEq(final, expected))
    return { ok: false, field: "final", tag: "distribute-not-expanded" };
  if (safeEq(final, expected) && termCount(final) === 2) return { ok: true };
  if (safeEq(final, `${p.a}${p.v} + ${p.c}`))
    return { ok: false, field: "final", tag: "algebra-distributive-partial" };
  return { ok: false, field: "final", tag: null };
}

function checkFactor(p, { area1 = "", final = "" }) {
  const width = Number(String(area1).trim());
  if (width !== p.g) {
    const tag =
      Number.isInteger(width) && width > 1 && p.g % width === 0
        ? "factorization-stopped-early"
        : null;
    return { ok: false, field: "area1", tag };
  }
  const expr = distributeExpr(p);
  if (!safeEq(final, expr)) return { ok: false, field: "final", tag: null };
  const k = leadingFactor(final);
  if (k === p.g) return { ok: true };
  if (k && p.g % k === 0) return { ok: false, field: "final", tag: "factorization-stopped-early" };
  return { ok: false, field: "final", tag: "distribute-not-factored" };
}

/** The number in front of a product such as 3(2x + 5); null when the expression is not one. */
export function leadingFactor(text) {
  try {
    const { ast } = parse(ascii(text));
    if (ast.t !== "mul") return null;
    const nums = ast.args.filter((a) => a.t === "num");
    const sums = ast.args.filter((a) => a.t === "add");
    if (nums.length !== 1 || sums.length !== 1) return null;
    return Number(nums[0].v.n) / Number(nums[0].v.d);
  } catch {
    return null;
  }
}

function safeEq(a, b) {
  if (!String(a).trim()) return false;
  try {
    return equivalent(ascii(a), ascii(b));
  } catch {
    return false;
  }
}

// ── equivalent expressions ──────────────────────────────────────────────────
/** kind: sort (mark each card) | simplify (type the simplest form) | property (name the property). */
export function makeEquivalent(seed, params = {}) {
  const r = rng(seed);
  const kind = params.kind ?? pick(r, ["sort", "simplify"]);
  if (kind === "property") return makeProperty(seed, params);
  const v = params.v ?? pick(r, VARS);
  const a = int(r, 2, 7);
  const b = int(r, 2, 6);
  const c = int(r, 2, 12);
  const d = int(r, 1, 9);
  const target =
    params.target ??
    (kind === "simplify"
      ? `${a}${v} + ${c} + ${b}${v} + ${d}`
      : pick(r, [`${a}${v} + ${b}${v} + ${c}`, `${a}(${v} + ${d})`, `${c} + ${a}${v} + ${b}${v}`]));
  if (kind === "simplify") return { mode: "equivalent", seed, kind, target };
  return { mode: "equivalent", seed, kind, target, cards: makeCards(target, r) };
}

/** Two equivalent and two non-equivalent cards; each wrong card carries the misconception it models. */
function makeCards(target, r) {
  const P = toPoly(parse(ascii(target)).ast);
  const v = [...String(target).matchAll(/[a-z]/g)][0][0];
  const k = P.get(`${v}:1`);
  const c = P.get("") ?? q(0);
  const K = Number(k.n) / Number(k.d);
  const C = Number(c.n) / Number(c.d);
  const isProduct = /\(/.test(target);
  const right = [`${K}${v} + ${C}`, `${C} + ${K}${v}`];
  if (!isProduct) right[1] = pick(r, [`${C} + ${K}${v}`, `${K - 1}${v} + ${C} + ${v}`]);
  const wrong = [
    { text: `${K + C}${v}`, tag: "expr-combine-unlike-terms" },
    isProduct
      ? {
          text: `${String(target).match(/^\d+/)[0]}${v} + ${C / Number(String(target).match(/^\d+/)[0])}`,
          tag: "algebra-distributive-partial",
        }
      : { text: `${K}${v} − ${C}`, tag: "expr-constant-sign-flip" },
  ];
  const cards = [...right.map((text) => ({ text, tag: null })), ...wrong];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards.map((card) => ({
    ...card,
    equivalent: equivalent(ascii(card.text), ascii(target)),
  }));
}

/** Values of the target and every card at a test value (exact). */
export function testPoint(p, x) {
  const v = [...String(p.target).matchAll(/[a-z]/g)][0]?.[0] ?? "x";
  const at = (text) => evaluate(ascii(text), { [v]: x });
  return { v, target: at(p.target), cards: (p.cards || []).map((card) => at(card.text)) };
}

/**
 * verdicts[i] = true (equivalent) | false. testedAt: the value the student last tried, if any.
 * Returns the first card that is judged wrong with a tag and a counterexample from the engine.
 */
export function checkSort(p, verdicts, testedAt = null) {
  for (let i = 0; i < p.cards.length; i++) {
    const card = p.cards[i];
    if (verdicts[i] === undefined) return { ok: false, card: i, reason: "unanswered" };
    if (verdicts[i] === card.equivalent) continue;
    if (card.equivalent) return { ok: false, card: i, tag: "expr-property-by-surface" };
    const res = check(ascii(card.text), ascii(p.target));
    let tag = card.tag;
    if (testedAt !== null) {
      const tp = testPoint(p, testedAt);
      if (same(tp.cards[i], tp.target)) tag = "expr-equivalent-by-one-value";
    }
    return { ok: false, card: i, tag, point: res.point ?? null };
  }
  return { ok: true };
}

export function checkSimplify(p, typed) {
  const t = String(typed).trim();
  if (!t) return { ok: false, reason: "unreadable" };
  let eqv = false;
  try {
    eqv = equivalent(ascii(t), ascii(p.target));
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  const size = toPoly(parse(ascii(p.target)).ast).size;
  if (eqv && termCount(t) === size && !/[()]/.test(t)) return { ok: true };
  if (eqv) return { ok: false, tag: "simplify-not-finished" };
  const P = toPoly(parse(ascii(p.target)).ast);
  const v = [...String(p.target).matchAll(/[a-z]/g)][0][0];
  const sum = mul(q(1), P.get(`${v}:1`));
  const total = Number(sum.n) / Number(sum.d) + Number((P.get("") ?? q(0)).n);
  if (safeEq(t, `${total}${v}`)) return { ok: false, tag: "expr-combine-unlike-terms" };
  return { ok: false, tag: null };
}

// ── properties of operations (6-8) ─────────────────────────────────────────
export const PROPERTIES = ["commutative", "associative", "distributive", "identity"];

function makeProperty(seed, params) {
  const r = rng(seed);
  const prop = params.property ?? pick(r, PROPERTIES);
  const [a, b, c] = [int(r, 2, 19), int(r, 2, 19), int(r, 2, 9)];
  const op = r() < 0.5 ? "+" : "×";
  const statements = {
    commutative: `${a} ${op} ${b} = ${b} ${op} ${a}`,
    associative: `(${a} ${op} ${b}) ${op} ${c} = ${a} ${op} (${b} ${op} ${c})`,
    distributive: `${c}(${a} + ${b}) = ${c} × ${a} + ${c} × ${b}`,
    identity: op === "+" ? `${a} + 0 = ${a}` : `${a} × 1 = ${a}`,
  };
  return {
    mode: "equivalent",
    seed,
    kind: "property",
    property: prop,
    statement: params.statement ?? statements[prop],
  };
}

/** Both sides of a property statement are equal numbers (exact). */
export function statementHolds(p) {
  const [l, rr] = p.statement.split("=");
  return check(ascii(l), ascii(rr)).status === "equivalent";
}

export function checkProperty(p, choice) {
  if (choice === p.property) return { ok: true };
  const swap = new Set([p.property, choice]);
  const tag =
    swap.has("commutative") && swap.has("associative") ? "property-order-vs-grouping" : null;
  return { ok: false, tag };
}
