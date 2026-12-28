// Factory Run — the questions (Lesson 6-5). Pure: no DOM.
//
// Nothing is offered to pick from: the student stamps an expression, a
// substitution, a product and a value. Each question is made from (stage, place,
// seed, deal); the next deal always has other numbers.

import { frac, parseExpr, eqFrac } from "../math.js";
import { judge, refuse } from "../rules.js";

export const STAGE_KINDS = [
  ["more", "sum", "increased", "takeAway", "fewer", "decreased", "difference", "plus"],
  ["product", "triple", "divided", "split", "half", "times", "quotient"],
  ["subAdd", "subTake", "subTimes", "subShare", "subAdd", "subTake", "subTimes", "subShare"],
  ["twoPlus", "twoMinus", "twoShare", "twoPlus", "twoMinus", "twoShare"],
  ["fewer", "quotient", "subTimes", "twoPlus", "difference", "divided", "subShare", "twoMinus"],
];

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const pairs = (p, q) => p.flatMap((a) => q.map((b) => [a, b]));
const LETTERS = ["y", "m", "n", "p", "t", "k", "x", "b"];
const byLetter = pairs(range(3, 12), LETTERS);

const words = (letter, en, es, ans, xs = [13, 17, 19]) => ({
  kind: "words",
  letter,
  phrase: { en, es },
  ans: ans.replace(/[-+*/]/, " $& "),
  xs,
  steps: ["expr"],
});
const evaluation = (letter, n, show, sub, value, parts, extra = {}) => ({
  kind: "eval",
  letter,
  n,
  show,
  sub,
  value,
  parts,
  steps: ["sub", "value"],
  ...extra,
});

const WORD = (make, pick = byLetter) => ({ pick, make });
export const KINDS = {
  more: WORD(([a, l]) => words(l, `${a} more than ${l}`, `${a} más que ${l}`, `${l}+${a}`)),
  sum: WORD(([a, l]) => words(l, `The sum of ${l} and ${a}`, `La suma de ${l} y ${a}`, `${l}+${a}`)),
  increased: WORD(([a, l]) => words(l, `${l} increased by ${a}`, `${l} aumentado en ${a}`, `${l}+${a}`)),
  plus: WORD(([a, l]) => words(l, `A number plus ${a}`, `Un número más ${a}`, `${l}+${a}`)),
  takeAway: WORD(([a, l]) => words(l, `Take away ${a} from ${l}`, `Quita ${a} de ${l}`, `${l}-${a}`)),
  fewer: WORD(([a, l]) => words(l, `${l} fewer than ${a + 20}`, `${l} menos que ${a + 20}`, `${a + 20}-${l}`)),
  decreased: WORD(([a, l]) => words(l, `${l} decreased by ${a}`, `${l} disminuido en ${a}`, `${l}-${a}`)),
  difference: WORD(([a, l]) => words(l, `The difference between ${l} and ${a}`, `La diferencia entre ${l} y ${a}`, `${l}-${a}`)),
  product: WORD(([a, l]) => words(l, `The product of ${a} and ${l}`, `El producto de ${a} y ${l}`, `${a}*${l}`)),
  times: WORD(([a, l]) => words(l, `${a} times ${l}`, `${a} veces ${l}`, `${a}*${l}`)),
  triple: WORD(
    ([a, l]) =>
      a % 2 ? words(l, `Triple ${l}`, `El triple de ${l}`, `3*${l}`) : words(l, `Double ${l}`, `El doble de ${l}`, `2*${l}`),
  ),
  half: WORD(([a, l]) =>
    a % 2
      ? words(l, `Half of ${l}`, `La mitad de ${l}`, `${l}/2`)
      : words(l, `One third of ${l}`, `Un tercio de ${l}`, `${l}/3`),
  ),
  divided: WORD(([a, l]) => words(l, `${l} divided by ${a}`, `${l} dividido entre ${a}`, `${l}/${a}`)),
  split: WORD(([a, l]) => words(l, `${l} split into ${a} equal groups`, `${l} repartido en ${a} grupos iguales`, `${l}/${a}`)),
  quotient: WORD(([a, l]) => words(l, `The quotient of ${l} and ${a}`, `El cociente de ${l} y ${a}`, `${l}/${a}`)),
  subAdd: WORD(([n, b]) => evaluation("n", n, `n + ${b}`, `${n}+${b}`, n + b, [n, b]), pairs(range(3, 9), range(4, 12))),
  subTake: WORD(([n, b]) => evaluation("w", n, `${b} − w`, `${b}-${n}`, b - n, [b, n]), pairs(range(2, 8), range(11, 19))),
  subTimes: WORD(([n, a]) => evaluation("k", n, `${a}k`, `${a}*${n}`, a * n, [a, n], { slip: a + n }), pairs(range(4, 9), range(3, 8))),
  subShare: WORD(([q, a]) => evaluation("t", q * a, `t ÷ ${a}`, `${q * a}/${a}`, q, [q * a, a]), pairs(range(3, 9), range(2, 6))),
  twoPlus: WORD(
    ([n, [a, b]]) =>
      evaluation("x", n, `${a}x + ${b}`, `${a}*${n}+${b}`, a * n + b, [a, n, b], {
        steps: ["sub", "mult", "value"],
        partial: a * n,
        rest: b,
        slip: a * (n + b),
      }),
    pairs(range(3, 8), pairs(range(3, 6), range(2, 9))),
  ),
  twoMinus: WORD(
    ([n, [a, b]]) =>
      evaluation("m", n, `${a}m − ${b}`, `${a}*${n}-${b}`, a * n - b, [a, n, b], {
        steps: ["sub", "mult", "value"],
        partial: a * n,
        rest: b,
        slip: a * (n - b),
      }),
    pairs(range(4, 9), pairs(range(3, 7), range(2, 3))),
  ),
  twoShare: WORD(
    ([q, [a, b]]) =>
      evaluation("t", q * a, `${b} + t ÷ ${a}`, `${b}+${q * a}/${a}`, b + q, [b, q * a, a], {
        steps: ["sub", "mult", "value"],
        partial: q,
        rest: b,
        slip: (b + q * a) / a,
      }),
    pairs(range(3, 9), pairs(range(2, 5), range(2, 9))),
  ),
};

function mix(...n) {
  let h = 0x811c9dc5;
  for (const v of n) h = Math.imul(h ^ (v | 0), 0x01000193) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

export function makeItem(stage, at, seed, deal = 0) {
  const key = STAGE_KINDS[stage][at];
  const k = KINDS[key];
  const n = k.pick.length;
  const stride = n % 31 ? 31 : 37;
  return { key, deal, ...k.make(k.pick[(mix(seed, stage, at) + deal * stride) % n]) };
}

export const mechanicOf = (item) => (item.kind === "words" ? "words-to-symbols" : "evaluate-expression");

/** What to stamp to pass a step (for tests and the browser driver). */
export function solutionOf(item, step) {
  const ask = item.steps[step];
  const signs = (s) => s.replaceAll(" ", "").replaceAll("-", "−").replaceAll("*", "×").replaceAll("/", "÷");
  if (ask === "expr") return signs(item.ans);
  if (ask === "sub") return signs(item.sub);
  if (ask === "value") return String(item.value);
  return signs(`${item.partial}${item.key === "twoMinus" ? "-" : "+"}${item.rest}`).replace(
    /^(\d+)\+(\d+)$/,
    item.key === "twoShare" ? "$2+$1" : "$1+$2",
  );
}

const ORDER = "order-of-operations-left-to-right";

/**
 * Judge one stamp. { refuse: key } means it could not be read (not a miss);
 * otherwise { ok, misconception }.
 */
export function check(item, step, text) {
  const ask = item.steps[step];
  const said = String(text).trim();
  if (ask === "expr") {
    const no = refuse(item, [said]);
    if (no) return { refuse: no.key };
    const r = judge(item, [said]);
    return { ok: r.ok, misconception: r.ok ? undefined : r.slip };
  }
  if (!said) return { refuse: "needAll" };
  const slipped = (v) => Number.isInteger(item.slip) && !!v && eqFrac(v, frac(item.slip));
  if (ask === "value") {
    if (!/^\d{1,4}$/.test(said)) return { refuse: "badNumber" };
    const v = frac(Number(said));
    const ok = eqFrac(v, frac(item.value));
    return { ok, misconception: !ok && slipped(v) ? ORDER : undefined };
  }
  // After the × or ÷, its number alone says it as well as the whole new line does.
  if (ask === "mult" && /^\d{1,4}$/.test(said)) {
    const v = frac(Number(said));
    const ok = Number(said) === item.partial || Number(said) === item.value;
    return { ok, misconception: !ok && slipped(v) ? ORDER : undefined };
  }
  const e = parseExpr(said, item.letter);
  if (!e) return { refuse: "badExpr" };
  if (e.usesLetter) return { refuse: "putNumber" };
  if (ask === "mult" && /[×*÷/]/.test(said)) return { refuse: "doProduct" };
  if (!e.ops) return { refuse: "showSteps" };
  const v = e.at(0);
  const need = ask === "sub" ? item.parts : [item.rest];
  const ok = !!v && eqFrac(v, frac(item.value)) && need.every((n) => e.numbers.includes(n));
  return { ok, misconception: !ok && slipped(v) ? ORDER : undefined };
}
