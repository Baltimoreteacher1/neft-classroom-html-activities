// The Final Reality — help after a miss: the method, then one step with this wheel's numbers.
// The answer itself is never in a hint.

import { gcd, num, sum, train } from "./math.js";

/** Which words a task uses: the kinds that come in two forms have two sets. */
export const form = (k) => {
  if (k.kind === "mean") return k.h.includes(0) ? "meanZero" : "mean";
  if (k.kind === "gear") return k.know ? "gearGold" : "gear";
  if (k.kind === "fill") return k.empty ? "fillEmpty" : "fill";
  if (k.kind === "fold") return `fold${k.axis.toUpperCase()}`;
  if (k.kind === "weigh") return k.b < 0 ? "weighLift" : k.b ? "weighPlus" : "weigh";
  if (k.kind === "rule") return k.two ? "ruleTwo" : "rule";
  return k.kind;
};
/** Kept on one line by spaces that do not break. */
export const equation = (k) => `${k.a}x${k.b ? ` ${k.b < 0 ? "−" : "+"} ${Math.abs(k.b)}` : ""} = ${k.c}`.replaceAll(" ", "\u00a0");

/** Every number the words may name. */
export function facts(k) {
  switch (k.kind) {
    case "mean":
      return { n: k.h.length, s: sum(k.h) };
    case "tower":
      return { n: k.h.length + 1, m: k.m, s: sum(k.h) };
    case "gear": {
      const g = gcd(k.p[0], k.p[1]);
      return { n: k.n, a: k.p[0], b: k.p[1], from: k.p[k.know], to: k.p[1 - k.know], r: k.p[k.know] / g, q: k.p[1 - k.know] / g };
    }
    case "fill":
    case "mark":
      return { W: k.W, p: k.p, g: k.g, ten: k.W / 10 };
    case "box":
      return { l: k.l, w: k.w2 / 2, V: k.V };
    case "sail":
      return { A: k.A, b: k.b, r: 2 * k.A };
    case "fold": {
      const x = k.axis === "x" ? k.x : -k.x;
      return { x: num(k.x), y: num(k.y), d: Math.abs(k.axis === "x" ? k.y : k.x), x1: num(x), y1: num(k.y) };
    }
    case "chain":
      return { a: Math.abs(k.x1), b: Math.abs(k.x2) };
    case "weigh":
      return { a: k.a, b: Math.abs(k.b), c: k.c, eq: equation(k) };
    case "rule": {
      const [x, x2] = k.xs;
      return { x, y: k.m * x + k.b, x2, y2: k.m * x2 + k.b };
    }
    default: {
      const [A, B] = train(k);
      return { k: k.k, c: k.c, A, B };
    }
  }
}
export const hintKeys = (k) => [`h1_${form(k)}`, `h2_${form(k)}`];
