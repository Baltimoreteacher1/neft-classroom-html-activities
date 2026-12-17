// Deterministic grading. `grade(item, response)` returns { ok, code }, where code names the misconception
// behind a wrong answer. Nothing here touches the page, the 3D scene or the clock.
import { cmp, eq, eqPt, parsePair, parseRational } from "../math/rational.mjs";

const asQ = (v) => (Array.isArray(v) ? v : parseRational(v));
const asPt = (v) => (Array.isArray(v) ? v : parsePair(v));
const wrong = (code = "check") => ({ ok: false, code });
const right = { ok: true, code: null };

function diagnose(item, same) {
  const hit = (item.traps ?? []).find((t) => same(t.v));
  return wrong(hit?.code ?? item.fallback);
}

const graders = {
  number(item, v) {
    const a = asQ(v);
    if (!a) return wrong("not-a-number");
    return eq(a, item.answer) ? right : diagnose(item, (w) => eq(w, a));
  },
  pair(item, v) {
    const p = asPt(v);
    if (!p) return wrong("not-a-pair");
    return eqPt(p, item.answer) ? right : diagnose(item, (w) => eqPt(w, p));
  },
  choice(item, id) {
    if (id == null) return wrong("empty");
    if (id === item.answer) return right;
    return wrong(item.options.find((o) => o.id === id)?.code ?? item.fallback);
  },
  order(item, list) {
    if (!Array.isArray(list) || list.length !== item.answer.length) return wrong("empty");
    if (list.every((v, i) => eq(v, item.answer[i]))) return right;
    const reversed = list.every((v, i) => eq(v, item.answer[item.answer.length - 1 - i]));
    // A reversed list with several negatives is usually the "bigger digits are greater" idea, not a misread end.
    if (reversed) return wrong(list.filter((v) => v[0] < 0).length > 1 ? "order-magnitude" : "reversed");
    const dir = cmp(item.answer[0], item.answer.at(-1));
    const negatives = list.filter((v) => v[0] < 0);
    const flipped = negatives.some((v, i) => i && cmp(negatives[i - 1], v) !== dir);
    return wrong(flipped ? "order-magnitude" : "order-scan");
  },
  sort(item, marks) {
    if (!marks || item.cards.some((c) => typeof marks[c.id] !== "boolean")) return wrong("empty");
    const missed = item.cards.filter((c) => marks[c.id] !== c.truth);
    // A card's own hint names the mistake of calling a FALSE claim true; a true claim called false gets the general one.
    const first = missed[0];
    return missed.length ? { ok: false, code: first.truth ? "claims" : (first.code ?? "claims"), missed: missed.map((c) => c.id) } : right;
  },
  design(item, points) {
    return gradeRectangle(item.spec, points);
  },
};
graders.place = graders.number;
graders.plot = graders.pair;

export function grade(item, response) {
  const g = graders[item.type];
  if (!g) throw new Error(`no grader for ${item.type}`);
  return g(item, response);
}

/** Has the student given a complete response yet? Empty responses are never logged as tries. */
export const isBlank = (result) => ["empty", "not-a-number", "not-a-pair"].includes(result.code);

/** Four vertices, in any order, must be the corners of a grid-aligned rectangle that meets the plan. */
export function gradeRectangle(spec, points) {
  if (!Array.isArray(points) || points.length !== 4) return wrong("empty");
  const n = points.map(([x, y]) => [x[0] / x[1], y[0] / y[1]]);
  const xs = [...new Set(n.map((p) => p[0]))];
  const ys = [...new Set(n.map((p) => p[1]))];
  const corners = new Set(n.map((p) => p.join()));
  if (xs.length !== 2 || ys.length !== 2 || corners.size !== 4) return wrong("not-rectangle");
  const w = Math.abs(xs[0] - xs[1]);
  const h = Math.abs(ys[0] - ys[1]);
  const inside = {
    1: (x, y) => x > 0 && y > 0,
    2: (x, y) => x < 0 && y > 0,
    3: (x, y) => x < 0 && y < 0,
    4: (x, y) => x > 0 && y < 0,
  }[spec.quadrant];
  if (inside && !n.every(([x, y]) => inside(x, y))) return wrong("wrong-quadrant");
  if (spec.crosses === "y" && !(Math.min(...xs) < 0 && Math.max(...xs) > 0)) return wrong("must-cross");
  if (w * h !== spec.area) return wrong(2 * (w + h) === spec.area ? "perimeter-area" : "wrong-area");
  return right;
}
