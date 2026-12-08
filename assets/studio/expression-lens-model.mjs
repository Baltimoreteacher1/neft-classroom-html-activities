// Expression Lens model: reads the one algebraic expression a Practice Studio stem is about and writes the worked
// steps the lens shows (distribute, multiply, then combine like terms). Pure (no DOM), so
// tools/expression-lens.test.mjs can prove every step is arithmetically right.
//
//   parseStem("Simplify 4(y + 3) + 2y.")  ->  { v: "y", text: "4(y + 3) + 2y", seq: [...], xT: 6, uT: 12, ... }
//
// It returns null (and the page shows no lens) for a stem with no expression, more than one variable letter,
// subtraction, nested or empty parentheses, or nothing to rewrite (no parentheses and no like terms to combine).

const TOKEN = /[A-Za-z]+|\d+|[()+\-−=]/g;
const MATH = new Set(["num", "var", "(", ")", "+", "minus"]);

function tokens(stem) {
  const out = [];
  for (const m of stem.matchAll(TOKEN)) {
    const s = m[0];
    const type = /^\d+$/.test(s)
      ? "num"
      : /^[A-Za-z]$/.test(s)
        ? "var"
        : /^[A-Za-z]/.test(s)
          ? "word"
          : s === "−" || s === "-"
            ? "minus"
            : s === "="
              ? "eq"
              : s;
    out.push({ s, type, start: m.index, end: m.index + s.length });
  }
  return out;
}

/** The longest run of math tokens separated by nothing but spaces. */
function longestRun(stem) {
  let best = [];
  let cur = [];
  for (const tok of tokens(stem)) {
    const prev = cur[cur.length - 1];
    const gapOk = !prev || /^\s*$/.test(stem.slice(prev.end, tok.start));
    if (!MATH.has(tok.type) || !gapOk) {
      if (cur.length > best.length) best = cur;
      cur = MATH.has(tok.type) ? [tok] : [];
    } else cur.push(tok);
  }
  if (cur.length > best.length) best = cur;
  while (best.length && ["+", "minus", "("].includes(best[best.length - 1].type)) best = best.slice(0, -1);
  return best;
}

/**
 * run -> the expression in written order:
 *   { kind: "group", a, inner: [term, ...] }   for a(...)
 *   { kind: "term", c, x }                     for a loose term (x true when it carries the variable)
 */
function toSeq(run) {
  if (!run.length || run.some((t) => t.type === "minus")) return null;
  const vars = new Set(run.filter((t) => t.type === "var").map((t) => t.s));
  if (vars.size !== 1) return null;
  let i = 0;
  const take = (type) => (run[i]?.type === type ? run[i++] : null);
  const simple = () => {
    const n = take("num");
    const x = take("var");
    if (!n && !x) return null;
    // "5 m" with a space is a measurement, not a term: a coefficient is written against its letter ("5m")
    if (n && x && x.start !== n.end) return undefined;
    return { kind: "term", c: n ? Number(n.s) : 1, x: Boolean(x) };
  };
  const seq = [];
  for (;;) {
    const start = i;
    const n = take("num");
    if (run[i]?.type === "(" && (!n || run[i].start !== n.end)) return null; // "(x)", "6 + (2n + 5)": no outside factor
    if (take("(")) {
      const inner = [];
      for (;;) {
        const part = simple();
        if (!part) return null;
        inner.push(part);
        if (take(")")) break;
        if (!take("+")) return null;
      }
      seq.push({ kind: "group", a: Number(n.s), inner });
    } else {
      i = start;
      const part = simple();
      if (!part) return null;
      seq.push(part);
    }
    if (i >= run.length) break;
    if (!take("+")) return null;
  }
  return { v: [...vars][0], seq };
}

/** One term as text: (3, x, "y") -> "3y", (1, x, "y") -> "y", (12, no x) -> "12". */
export function termText(c, x, v) {
  if (!x) return String(c);
  return c === 1 ? v : `${c}${v}`;
}

/** x variable count and u units as an expression: (6, 12) -> "6y + 12". */
export function termsText(v, x, u) {
  if (!x) return String(u);
  return u ? `${termText(x, true, v)} + ${u}` : termText(x, true, v);
}

const sumOf = (list) => list.reduce((s, t) => s + t.c, 0);

export function parseStem(stem) {
  if (typeof stem !== "string" || !stem.trim()) return null;
  // a stem that writes terms in two different letters ("4n and 4m") is about more than one expression: show neither
  const glued = new Set([...stem.matchAll(/\d([A-Za-z])(?![A-Za-z])/g)].map((g) => g[1]));
  if (glued.size > 1) return null;
  const run = longestRun(stem);
  const parsed = toSeq(run);
  if (!parsed) return null;
  const { v, seq } = parsed;
  // the terms after distributing, in written order: what the student combines
  const flat = seq.flatMap((s) => (s.kind === "group" ? s.inner.map((t) => ({ c: s.a * t.c, x: t.x })) : [s]));
  const xT = sumOf(flat.filter((t) => t.x));
  const uT = sumOf(flat.filter((t) => !t.x));
  const groups = seq.filter((s) => s.kind === "group");
  const likeToCombine = flat.filter((t) => t.x).length > 1 || flat.filter((t) => !t.x).length > 1;
  if (!xT || (!groups.length && !likeToCombine)) return null;
  // "multiply only the first term": each inner term after the first keeps its own coefficient
  const left = groups.flatMap((g) => g.inner.slice(1).map((t) => ({ c: (g.a - 1) * t.c, x: t.x })));
  return {
    v,
    seq,
    flat,
    xT,
    uT,
    xPartial: xT - sumOf(left.filter((t) => t.x)),
    uPartial: uT - sumOf(left.filter((t) => !t.x)),
    hasGroups: groups.length > 0,
    text: stem.slice(run[0].start, run[run.length - 1].end).replace(/\s+/g, " "),
  };
}

/** Combined form, shown only after the studio marks the item right: "6y + 12". */
export function combined({ v, xT, uT }) {
  return termsText(v, xT, uT);
}

/**
 * The steps the lens reveals, each a list of pieces { t: text, k: "x" | "u" | "op" | "f" (outside factor) }.
 *   distribute  4 × y + 4 × 3 + 2y     (only when there are parentheses)
 *   multiply    4y + 12 + 2y           (like terms marked by kind)
 *   combine     6y + 12                (the answer; the host shows it only after a right answer)
 */
export function steps(model) {
  const { v, seq, flat } = model;
  const plus = { t: " + ", k: "op" };
  const join = (parts) => parts.flatMap((p, i) => (i ? [plus, ...p] : p));
  const kind = (t) => (t.x ? "x" : "u");
  const out = [];
  if (model.hasGroups)
    out.push({
      id: "distribute",
      pieces: join(
        seq.flatMap((s) =>
          s.kind === "group"
            ? s.inner.map((t) => [
                { t: String(s.a), k: "f" },
                { t: " × ", k: "op" },
                { t: termText(t.c, t.x, v), k: kind(t) },
              ])
            : [[{ t: termText(s.c, s.x, v), k: kind(s) }]],
        ),
      ),
    });
  out.push({ id: "multiply", pieces: join(flat.map((t) => [{ t: termText(t.c, t.x, v), k: kind(t) }])) });
  const fin = [{ t: termText(model.xT, true, v), k: "x" }];
  if (model.uT) fin.push(plus, { t: String(model.uT), k: "u" });
  out.push({ id: "combine", pieces: fin });
  return out;
}

/** A choice like "6y + 3", "18y" or "6y" as {x, u} totals in the model's variable; null for anything else. */
export function readChoice(text, v) {
  const t = String(text || "").replace(/\s+/g, "");
  const m = t.match(new RegExp(`^(?:(\\d*)${v})?(?:\\+?(\\d+))?$`));
  if (!m || !t) return null;
  return { x: t.includes(v) ? Number(m[1] || 1) : 0, u: m[2] ? Number(m[2]) : 0 };
}

/**
 * Which step a wrong answer opens. The studio's own misconception tag wins; without one the host compares the chosen
 * answer with the two mistakes the steps can show, computed from the stem:
 *   miss_partial  only the first term inside the parentheses was multiplied -> open "distribute", mark the others
 *   miss_unlike   unlike terms were merged into one term (18y for 6y + 12) -> open "multiply", show the colours
 * Anything else changes nothing; the lens never names a mistake it cannot see.
 */
export function statusForMiss(tag, model, choiceText = "") {
  if (!model) return "exploring";
  const partialOk = model.hasGroups && (model.uPartial !== model.uT || model.xPartial !== model.xT);
  const unlikeOk = model.xT > 0 && model.uT > 0;
  if (tag) {
    if (/distributive-partial/.test(tag) && partialOk) return "miss_partial";
    if (tag === "combined-unlike-terms" && unlikeOk) return "miss_unlike";
    return "exploring";
  }
  const c = readChoice(choiceText, model.v);
  if (!c) return "exploring";
  if (partialOk && c.x === model.xPartial && c.u === model.uPartial) return "miss_partial";
  if (unlikeOk && c.u === 0 && c.x === model.xT + model.uT) return "miss_unlike";
  return "exploring";
}
