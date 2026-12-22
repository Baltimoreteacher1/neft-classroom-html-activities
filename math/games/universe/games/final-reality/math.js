// The Final Reality — the mathematics of the eight wheels. No DOM, whole numbers only.
//
// A task is what one wheel needs; `v` is what the student gave. judge() says whether the
// wheel turns true and, when it does not, by how much and in which direction, because the
// picture shows exactly that.

/** What each kind of task reviews. */
export const KINDS = {
  mean: { unit: 2, lesson: "2-8", standard: "6.DS.4", mechanic: "level-towers" },
  tower: { unit: 2, lesson: "2-8", standard: "6.DS.4", mechanic: "level-towers" },
  gear: { unit: 3, lesson: "3-9", standard: "6.AT.3", mechanic: "mesh-gears" },
  fill: { unit: 4, lesson: "4-4", standard: "6.AT.4", mechanic: "fill-tank" },
  mark: { unit: 4, lesson: "4-2", standard: "6.AT.4", mechanic: "fill-tank" },
  box: { unit: 5, lesson: "5-5", standard: "6.GR.2", mechanic: "volume" },
  sail: { unit: 5, lesson: "5-2", standard: "6.GR.1", mechanic: "triangle-area" },
  packs: { unit: 6, lesson: "6-14", standard: "6.AT.7", mechanic: "equivalent-expressions" },
  split: { unit: 6, lesson: "6-14", standard: "6.AT.7", mechanic: "equivalent-expressions" },
  mixed: { unit: 6, lesson: "6-15", standard: "6.AT.7", mechanic: "equivalent-expressions" },
  fold: { unit: 7, lesson: "7-9", standard: "6.NOS.7", mechanic: "fold-plate" },
  chain: { unit: 7, lesson: "7-6", standard: "6.NOS.9", mechanic: "measure-chain" },
  weigh: { unit: 8, lesson: "8-3", standard: "6.AT.8", mechanic: "solve-equation" },
  rule: { unit: 9, lesson: "9-3", standard: "6.AT.11", mechanic: "link-rule" },
};

export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export function median2(list) {
  const s = [...list].sort((a, b) => a - b);
  return s[(s.length - 1) >> 1] + s[s.length >> 1];
}

/** x-rods and unit beads in the train that is already there. */
export function train(k) {
  if (k.kind === "packs") return [k.k, k.k * k.c];
  if (k.kind === "split") return [k.A, k.B];
  return [sum(k.parts.map((p) => p[0])), sum(k.parts.map((p) => p[1]))];
}
/** x-rods and unit beads in the train the student makes. */
export const mine = (k, v) => (k.kind === "split" ? [k.k * v[0], k.k * v[1]] : [v[0], v[1]]);
/** The values x takes when the lever is thrown. */
export const X_LOW = 1;
export const X_HIGH = 5;

/** Where the point lands when the plate folds. */
export const folded = (k) => [k.axis === "x" ? k.x : -k.x, k.axis === "y" ? k.y : -k.y];

/** The two columns of the rule table. */
export const rows = (k) => k.xs.map((x) => [x, k.m * x + k.b]);

/** The dials of a task: how far each goes. Every legal setting is inside these. */
export function dials(k) {
  switch (k.kind) {
    case "mean":
      return [{ id: "level", lo: 0, hi: 12, step: 1, start: 0 }];
    case "tower":
      return [{ id: "tower", lo: 0, hi: 14, step: 1, start: 0 }];
    case "gear":
      return [{ id: k.know ? "gold" : "teal", lo: 4, hi: 24, step: 1, start: 4 }];
    case "fill":
      return [{ id: "litres", lo: 0, hi: k.W, step: 1, start: 0 }];
    case "mark":
      return [{ id: "percent", lo: 0, hi: 100, step: 5, start: 0 }];
    case "box":
      return [{ id: "height", lo: 1, hi: 9, step: 1, start: 1 }];
    case "sail":
      return [{ id: "height", lo: 1, hi: 12, step: 1, start: 1 }];
    case "packs":
    case "split":
    case "mixed":
      return [{ id: "rods", lo: 0, hi: 9, step: 1, start: 0 }, { id: "beads", lo: 0, hi: 24, step: 1, start: 0 }];
    case "fold":
      return [{ id: "x", lo: -6, hi: 6, step: 1, start: 0 }, { id: "y", lo: -6, hi: 6, step: 1, start: 0 }];
    case "chain":
      return [{ id: "links", lo: 0, hi: 12, step: 1, start: 0 }];
    case "weigh":
      return [{ id: "x", lo: 0, hi: 15, step: 1, start: 0 }];
    default:
      return k.two ? [{ id: "times", lo: 0, hi: 6, step: 1, start: 1 }, { id: "plus", lo: 0, hi: 12, step: 1, start: 0 }] : [{ id: "times", lo: 0, hi: 6, step: 1, start: 1 }];
  }
}
export const legal = (k, v) => Array.isArray(v) && dials(k).every((d, i) => Number.isInteger(v[i]) && v[i] >= d.lo && v[i] <= d.hi && (v[i] - d.lo) % d.step === 0) && v.length === dials(k).length;

/** The setting that is right. For tests, bots and the picture after the lever, never for a hint. */
export function answer(k) {
  switch (k.kind) {
    case "mean":
      return [sum(k.h) / k.h.length];
    case "tower":
      return [k.m * (k.h.length + 1) - sum(k.h)];
    case "gear":
      return [(k.n * k.p[1 - k.know]) / k.p[k.know]];
    case "fill":
      return [((k.empty ? 100 - k.p : k.p) * k.W) / 100];
    case "mark":
      return [(100 * k.g) / k.W];
    case "box":
      return [(2 * k.V) / (k.l * k.w2)];
    case "sail":
      return [(2 * k.A) / k.b];
    case "packs":
    case "mixed":
      return train(k);
    case "split":
      return [k.A / k.k, k.B / k.k];
    case "fold":
      return folded(k);
    case "chain":
      return [Math.abs(k.x1 - k.x2)];
    case "weigh":
      return [(k.c - k.b) / k.a];
    default:
      return k.two ? [k.m, k.b] : [k.m];
  }
}

/**
 * @returns {{ok: boolean, off: number, f: number, key: string, vars: any, tag?: string}}
 *   off: the miss in the task's own units (positive: too much). f: how far the wheel turns,
 *   1 = exactly one notch.
 */
export function judge(k, v) {
  const need = answer(k);
  const same = need.every((n, i) => n === v[i]);
  const out = { ok: same, off: 0, f: 1, key: same ? `${k.kind}Ok` : "", vars: {}, tag: undefined };
  const d = v[0] - need[0];
  const amount = (got, want) => {
    out.off = got - want;
    out.f = want ? got / want : got ? 2 : 1;
  };
  switch (k.kind) {
    case "mean": {
      const n = k.h.length;
      amount(v[0] * n, sum(k.h));
      out.vars = { n, k: Math.abs(out.off), v: v[0] };
      out.key ||= k.h.includes(0) && v[0] * (n - 1) === sum(k.h) ? "meanEmpty" : d > 0 ? "meanHigh" : "meanLow";
      if (!same && 2 * v[0] === median2(k.h)) out.tag = "stat-mean-vs-median";
      break;
    }
    case "tower":
      amount(sum(k.h) + v[0], k.m * (k.h.length + 1));
      out.vars = { m: k.m, k: Math.abs(d) };
      out.key ||= v[0] === k.m ? "towerSame" : d > 0 ? "towerHigh" : "towerLow";
      break;
    case "gear": {
      const [a, b] = [k.p[k.know], k.p[1 - k.know]];
      amount(v[0], need[0]);
      out.vars = { v: v[0], n: k.n, a, b };
      if (!same && v[0] === k.n + b - a) out.tag = "ratio-scaled-additively";
      else if (!same && v[0] * b === k.n * a) out.tag = "ratio-inverted";
      out.key ||= out.tag === "ratio-scaled-additively" ? "gearAdded" : d > 0 ? "gearBig" : "gearSmall";
      break;
    }
    case "fill":
      amount(v[0], need[0]);
      out.vars = { v: v[0], W: k.W, p: k.p, k: Math.abs(d) };
      if (!same && k.empty && v[0] === k.W - need[0]) out.key = "fillFlip";
      else if (!same && v[0] === k.p) out.tag = "percent-used-as-whole-number";
      out.key ||= d > 0 ? "fillHigh" : "fillLow";
      break;
    case "mark":
      amount(v[0], need[0]);
      out.vars = { v: v[0], g: k.g, W: k.W };
      if (!same && v[0] === k.g) out.tag = "percent-used-as-whole-number";
      out.key ||= out.tag ? "markSame" : d > 0 ? "markHigh" : "markLow";
      break;
    case "box":
      amount((k.l * k.w2 * v[0]) / 2, k.V);
      out.vars = { h: v[0], got: (k.l * k.w2 * v[0]) / 2, V: k.V, k: Math.abs(d) };
      out.key ||= d > 0 ? "boxTall" : "boxShort";
      if (!same && k.l + k.w2 / 2 + v[0] === k.V) out.tag = "geom-volume-added-dimensions";
      break;
    case "sail":
      amount((k.b * v[0]) / 2, k.A);
      out.vars = { h: v[0], b: k.b, A: k.A, k: Math.abs(out.off) };
      if (!same && k.b * v[0] === k.A) out.tag = "geom-triangle-area-no-half";
      out.key ||= out.tag ? "sailHalf" : d > 0 ? "sailTall" : "sailShort";
      break;
    case "packs":
    case "split":
    case "mixed": {
      const [A, B] = train(k);
      const [a, b] = mine(k, v);
      const gap = (x) => (a - A) * x + (b - B);
      // The two trains can match for one x and not another: the wheel answers to the larger gap.
      const x = Math.abs(gap(X_HIGH)) >= Math.abs(gap(X_LOW)) ? X_HIGH : X_LOW;
      amount(a * x + b, A * x + B);
      const g3 = [gap(X_LOW), gap(3), gap(X_HIGH)];
      const partial = k.kind === "packs" ? v[0] === k.k && v[1] === k.c : k.kind === "split" && v[0] === need[0] && v[1] === k.B;
      if (!same && partial) out.tag = "algebra-distributive-partial";
      out.vars = { x, k: Math.abs(out.off), a: v[0], ax: v[0] === 1 ? "x" : `${v[0]}x`, b: v[1], c: k.c, n: k.k };
      const mixes = g3.some((g) => g === 0) && !same;
      out.key ||= out.tag ? `${k.kind}Partial` : mixes ? "trainOnce" : out.off > 0 ? "trainLong" : "trainShort";
      break;
    }
    case "fold": {
      const far = Math.abs(d) + Math.abs(v[1] - need[1]);
      out.off = far;
      out.f = far ? 1 - Math.min(0.9, far / 14) : 1;
      out.vars = { x: num(v[0]), y: num(v[1]), k: far };
      const swap = v[0] === need[1] && v[1] === need[0];
      const signs = Math.abs(v[0]) === Math.abs(need[0]) && Math.abs(v[1]) === Math.abs(need[1]);
      if (!same && signs) out.tag = "sign-dropped";
      else if (!same && swap) out.tag = "coord-xy-swapped";
      out.key ||= signs ? (v[0] === k.x && v[1] === k.y ? "foldStay" : "foldSign") : swap ? "foldSwap" : "foldOff";
      break;
    }
    case "chain":
      amount(v[0], need[0]);
      out.vars = { v: v[0], k: Math.abs(d) };
      out.key ||= v[0] === Math.abs(Math.abs(k.x1) - Math.abs(k.x2)) ? "chainSub" : d > 0 ? "chainLong" : "chainShort";
      break;
    case "weigh": {
      const got = k.a * v[0] + k.b;
      amount(got, k.c);
      out.vars = { x: v[0], got, c: k.c, k: Math.abs(out.off) };
      if (!same && (v[0] === k.c || (k.b && v[0] === Math.abs(k.b)))) out.tag = "equation-answered-with-given-number";
      else if (!same && ((k.b && v[0] * k.a === k.c + k.b) || (!k.b && v[0] === k.c - k.a))) out.tag = "equation-not-inverse-operation";
      out.key ||= d > 0 ? "weighHeavy" : "weighLight";
      break;
    }
    default: {
      const y = (x) => v[0] * x + (k.two ? v[1] : 0);
      const list = rows(k);
      const hits = list.filter(([x, t]) => y(x) === t).length;
      let worst = 0;
      for (const [x, t] of list) if (Math.abs(y(x) - t) > Math.abs(worst)) worst = y(x) - t;
      const [x, t] = list.at(-1);
      amount(y(x), t);
      out.off = worst;
      out.vars = { x, y: y(x), t, n: hits, all: list.length };
      out.key ||= hits ? "ruleSome" : "ruleNone";
    }
  }
  if (out.ok) out.f = 1;
  else {
    out.f = Math.max(0, Math.min(1.9, out.f));
    // A miss never looks like a turn: the mark stays at least a finger away from the notch.
    if (Math.abs(out.f - 1) < 0.12) out.f = (out.off > 0 ? 1.12 : 0.88);
  }
  return out;
}

/** Whole numbers typed by hand, with a minus sign of either kind. */
export function parseInteger(text) {
  const s = String(text).trim().replace(/[−–]/g, "-");
  return /^-?\d{1,3}$/.test(s) ? Number(s) : null;
}
/** Numbers as written: a real minus sign, halves as decimals. */
export const num = (n) => String(n).replace("-", "−");
