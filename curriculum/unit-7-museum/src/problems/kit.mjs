// Shared builders for problem items. An item is plain JSON:
//   type     number | pair | choice | order | sort | place | plot | design
//   prompt, help, why   messages { k, p } that i18n renders in English or Spanish
//   answer, traps       exact rationals; each trap names the misconception it reveals
//   show, reveal        what the number line or plane draws before and after the answer
//   verify              [{ a, op, b, truth }] statements SymPy checks independently of this code
import { abs, ascii, cmp, eq, eqPt, isInt, neg, q } from "../math/rational.mjs";

export const m = (k, p = {}) => ({ k, p });
export const val = (a, as) => ({ q: a, as });
export const pt = (p, as) => ({ pt: p, as });

export const holds = (a, op, b) => ({ a, op, b, truth: true });
export const fails = (a, op, b) => ({ a, op, b, truth: false });
export const same = (expr, a) => holds(expr, "==", ascii(a));
export const samePt = (ex, ey, p) => [same(ex, p[0]), same(ey, p[1])];
export const A = ascii;

/** Drop traps that equal the answer or repeat an earlier trap, so a diagnosis is never ambiguous. */
export function traps(answer, list, equal = eq) {
  const out = [];
  for (const [v, code] of list) if (!equal(v, answer) && !out.some((t) => equal(t.v, v))) out.push({ v, code });
  return out;
}
export const ptTraps = (answer, list) => traps(answer, list, eqPt);

/** Build choice options, dropping any that duplicate the correct one's value key. */
export function choices(r, correct, distractors, { fixed = false } = {}) {
  const seen = new Set([correct.key]);
  const rest = distractors.filter((d) => !seen.has(d.key) && seen.add(d.key));
  const all = [{ ...correct, right: true }, ...rest];
  const list = (fixed ? all.sort((a, b) => a.rank - b.rank) : r.shuffle(all)).map((o, i) => ({ id: "abcde"[i], text: o.text, code: o.code ?? null, right: !!o.right }));
  return { answer: list.find((o) => o.right).id, options: list.map(({ id, text, code }) => ({ id, text, code })) };
}

export const line = (min, max, tick = q(1), opts = {}) => ({ kind: "line", min, max, tick, snap: opts.snap ?? tick, label: opts.label ?? 1, marks: opts.marks ?? [], zero: opts.zero ?? null });
export const plane = (max = 6, opts = {}) => ({ kind: "plane", max, snap: opts.snap ?? q(1), points: [], segs: [], polys: [], mirror: null, ...opts });
export const mark = (v, kind = "given", label = null) => ({ v, kind, label });
export const dot = (p, kind = "given", label = null) => ({ p, kind, label });

export const ORIGIN = [q(0), q(0)];
export const CTX = ["temp", "elev", "money", "yards"];
export const NAMES = [["Ana", "Ben"], ["Mia", "Kai"], ["Rosa", "Leo"], ["Noor", "Sam"], ["Lena", "Omar"]];

/** A signed rational whose denominator comes from `dens`, with whole part between lo and hi. */
export function signed(r, dens, lo, hi, s = r.pick([-1, 1])) {
  const d = r.pick(dens);
  const w = r.int(lo, hi);
  const k = d === 1 ? 0 : r.int(1, d - 1);
  return q(s * (w * d + k), d);
}
export const styleFor = (r, a) => (isInt(a) ? undefined : [2, 4, 5, 10].includes(a[1]) ? r.pick(["dec", "mix"]) : "mix");

/** Several rationals with different values. */
export function distinct(make, n, differ = (a, b) => !eq(a, b)) {
  const out = [];
  for (let guard = 0; out.length < n && guard < 400; guard++) {
    const v = make(out.length);
    if (out.every((o) => differ(o, v))) out.push(v);
  }
  if (out.length < n) throw new Error("could not draw distinct values");
  return out;
}

/** Pick 4 claims with at least one true and one false, each with its own card id. */
export function claimCards(r, pool) {
  const list = r.shuffle(pool);
  const t = list.filter((c) => c.truth);
  const f = list.filter((c) => !c.truth);
  const picked = r.shuffle([t[0], f[0], ...r.sample([...t.slice(1), ...f.slice(1)], 2)]);
  return picked.map((c, i) => ({ id: `c${i}`, ...c }));
}
export const claim = (text, truth, code, verify) => ({ text, truth, code, verify: verify ?? null });
export const claimVerify = (cards) => cards.filter((c) => c.verify).map((c) => ({ ...c.verify, truth: c.truth }));

export const byValue = (a, b) => cmp(a, b);
export const flip = ([x, y], axis) => (axis === "x" ? [x, neg(y)] : [neg(x), y]);
export const mag = abs;

/** Wrap a lesson's generator table so each item carries its id, lesson, level and seed. */
export function lessonSet(lesson, table) {
  const gens = {};
  for (const [name, make] of Object.entries(table)) {
    gens[name] = (r, level = 2) => ({ lesson, gen: name, level, fallback: "check", ...make(r, level) });
  }
  return gens;
}
