// One worked example per gallery, shown before any question is scored. Text lives in i18n; the drawing
// for each step is here so the words and the model always describe the same numbers.
import { q } from "../math/rational.mjs";
import { dot, line, m, mark, plane } from "./kit.mjs";

const p = (x, y, d = 1) => [q(x, d), q(y, d)];
const tower = (marks, beams = []) => ({ ...line(-10, 10, q(1), { label: 2, marks }), beams });
const halves = (marks) => line(-3, 3, q(1, 4), { marks });
const step = (id, n, show) => ({ text: m(`w${id}.${n}`), show });

const R = [p(-4, 2), p(3, 2), p(3, -1), p(-4, -1)];
const box = (opts = {}) => plane(6, { points: R.map((v, i) => dot(v, "given", m(`pt.${"ABCD"[i]}`))), polys: [{ pts: R, kind: "shape" }], ...opts });

export const WORKED = {
  "7-1": [step(1, 1, tower([])), step(1, 2, tower([mark(q(-6))])), step(1, 3, tower([mark(q(-6)), mark(q(6), "twin")]))],
  "7-2": [step(2, 1, halves([])), step(2, 2, halves([mark(q(-1), "ghost")])), step(2, 3, halves([mark(q(-7, 4), "answer")]))],
  "7-3": [step(3, 1, tower([mark(q(-7))])), step(3, 2, tower([mark(q(-7))], [q(-7)])), step(3, 3, tower([mark(q(-7)), mark(q(4), "twin")], [q(-7), q(4)]))],
  "7-4": [step(4, 1, tower([mark(q(-5)), mark(q(-3, 2)), mark(q(2))])), step(4, 2, tower([mark(q(-5), "answer"), mark(q(-3, 2)), mark(q(2))])), step(4, 3, tower([mark(q(-5), "answer"), mark(q(-3, 2), "answer"), mark(q(2), "answer")]))],
  "7-5": [step(5, 1, plane(5, { snap: q(1, 2) })), step(5, 2, plane(5, { snap: q(1, 2), points: [dot(p(-5, 0, 2), "ghost")] })), step(5, 3, plane(5, { snap: q(1, 2), points: [dot(p(-5, 6, 2), "answer")], path: p(-5, 6, 2) }))],
  "7-6": [
    step(6, 1, plane(6, { points: [dot(p(-4, 2), "given", m("pt.A")), dot(p(3, 2), "given", m("pt.B"))] })),
    step(6, 2, plane(6, { points: [dot(p(-4, 2), "given", m("pt.A")), dot(p(3, 2), "given", m("pt.B"))], segs: [{ a: p(-4, 2), b: p(0, 2), kind: "path" }] })),
    step(6, 3, plane(6, { points: [dot(p(-4, 2), "given", m("pt.A")), dot(p(3, 2), "given", m("pt.B"))], segs: [{ a: p(-4, 2), b: p(0, 2), kind: "path" }, { a: p(0, 2), b: p(3, 2), kind: "path2" }] })),
  ],
  "7-7": [step(7, 1, box({ polys: [] })), step(7, 2, box({ segs: [{ a: R[0], b: R[1], kind: "path" }] })), step(7, 3, box({ segs: [{ a: R[0], b: R[1], kind: "path" }, { a: R[1], b: R[2], kind: "path2" }] }))],
  "7-8": [step(8, 1, plane(6)), step(8, 2, plane(6, { points: [dot(p(-4, 0), "ghost")] })), step(8, 3, plane(6, { points: [dot(p(-4, -3), "answer")], path: p(-4, -3) }))],
  "7-9": [step(9, 1, plane(6, { points: [dot(p(-3, 2))], mirror: "x" })), step(9, 2, plane(6, { points: [dot(p(-3, 2))], mirror: "x", segs: [{ a: p(-3, 2), b: p(-3, 0), kind: "path" }] })), step(9, 3, plane(6, { points: [dot(p(-3, 2)), dot(p(-3, -2), "twin")], mirror: "x" }))],
};
