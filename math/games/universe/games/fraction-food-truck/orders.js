// Fraction Food Truck — the kinds of order. No DOM.
//
// Every kind says what the student types (asks), every answer that is right
// (answers), and what the kitchen does with any answer at all (plan). A plan is a
// pour: how much is in the vessel, what lands in each serving and what stays. It is
// true whether the answer was right or not, and it shows the first entry that is wrong.
//
//   count   how many servings of size p fill from t            t ÷ p
//   share   t split equally over n servings                    t ÷ n
//   full    only the full servings; something is left          whole part of t ÷ p
//   ladle   choose a ladle that empties the pot, and how often t ÷ (your choice)
//   more    the cook stopped early: how many more              t ÷ p, less what is done
//   mix     two sizes from one batch, nothing left             a·p + b·s = t
//   note    the cook flipped the wrong fraction                t × 1/p
//   one     what 1 cup fills, then what all of it fills        1 ÷ p, then t ÷ p
//   whole   a cups fill p of the cooler: how much fills all    a ÷ p
//   check   what the cook's glasses use, then the right number c × p, then t ÷ p
//   scoops  only a small scoop: scoops in all, per jar, jars   improper fractions
//   model   read the customer's drawing, then share it         t ÷ n
//   rescue  the cook set out too many jars                     t ÷ p, then t ÷ n
//   top     full tins, and how much more fills one more        remainder of t ÷ p
//   setup   say which amount is divided by which               t ÷ p, not p ÷ t

import { add, ceil, cmp, div, eq, F, floor, isZero, lcm, min, mul, portionOut, portions, serveCount, slip, sub, text } from "./math.js";

/** The counter holds this many servings; every one of them can be seen and counted. */
export const MOST = 16;
const ONE = F(1);
const list = (n, x) => Array.from({ length: n }, () => x);

/** What is typed, in order. `is`: "count" of servings, "amount" of food, "scoops", or a bare number. */
export const ASKS = {
  count: [["count", "count"]],
  share: [["each", "amount"]],
  full: [["count", "count"]],
  ladle: [["ladle", "rack"], ["count", "count"]],
  more: [["more", "count"]],
  mix: [["big", "big"], ["small", "small"]],
  note: [["keep", "bare"], ["flip", "bare"], ["count", "count"]],
  one: [["per", "count"], ["count", "count"]],
  whole: [["all", "amount"]],
  check: [["uses", "amount"], ["count", "count"]],
  scoops: [["pot", "scoops"], ["jar", "scoops"], ["count", "count"]],
  model: [["total", "amount"], ["each", "amount"]],
  rescue: [["count", "count"], ["each", "amount"]],
  top: [["count", "count"], ["add", "amount"]],
  setup: [["pot", "amount"], ["each", "amount"], ["count", "count"]],
};

const wishOk = (o, c) => (o.wish === "least" ? cmp(c, F(o.k)) >= 0 : o.wish === "most" ? cmp(c, F(o.k)) <= 0 : true);

/** Every answer that is right, each as { field: fraction }. */
export function answers(o) {
  const q = o.portion && div(o.total, o.portion);
  switch (o.kind) {
    case "count":
      return [{ count: q }];
    case "share":
      return [{ each: div(o.total, F(o.plates)) }];
    case "full":
      return [{ count: F(floor(q)) }];
    case "ladle":
      return o.rack
        .map((ladle) => ({ ladle, count: div(o.total, ladle) }))
        .filter((a) => a.count.d === 1 && a.count.n <= MOST && wishOk(o, a.count));
    case "more":
      return [{ more: sub(q, F(o.had)) }];
    case "mix": {
      const out = [];
      for (let b = 1; b < MOST; b++) {
        const s = div(sub(o.total, mul(F(b), o.portion)), o.small);
        if (s.n <= 0 || s.d !== 1 || s.n + b > MOST) continue;
        if (o.wish === "same" && s.n !== b) continue;
        if (o.wish === "big" && b !== o.k) continue;
        out.push({ big: F(b), small: s });
      }
      return out;
    }
    case "note":
      return [
        { keep: o.total, flip: div(ONE, o.portion), count: q },
        { keep: div(ONE, o.portion), flip: o.total, count: q },
      ];
    case "one":
      return [{ per: div(ONE, o.portion), count: q }];
    case "whole":
      return [{ all: q }];
    case "check":
      return [{ uses: mul(F(o.cook), o.portion), count: q }];
    case "scoops":
      return [{ pot: div(o.total, o.scoop), jar: div(o.portion, o.scoop), count: q }];
    case "model":
      return [{ total: o.total, each: div(o.total, F(o.plates)) }];
    case "rescue":
      return [{ count: q, each: div(o.total, F(o.cook)) }];
    case "top": {
      const { whole, left } = portions(o.total, o.portion);
      return [{ count: F(whole), add: sub(o.portion, left) }];
    }
    case "setup":
      return [{ pot: o.total, each: o.portion, count: q }];
  }
  return [];
}

/** The numbers no ticket, note or hint may show. What is already on the ticket is not a secret. */
export function secrets(o) {
  const a = answers(o);
  switch (o.kind) {
    case "ladle":
      return a.map((x) => x.count);
    case "mix":
      return o.wish === "same" ? [a[0].big] : o.wish === "big" ? [a[0].small] : [];
    case "note":
      return [a[0].flip, a[0].count];
    case "check":
      return Object.values(a[0]);
    case "setup":
      return [a[0].count];
    default:
      return Object.values(a[0]);
  }
}

/** What stands on the counter before anything is poured: { n, filled }. */
export function setOut(o) {
  if (o.kind === "more") return { n: o.had, filled: true };
  if (o.kind === "share") return { n: o.plates, filled: false };
  if (o.kind === "check" || o.kind === "rescue") return { n: o.cook, filled: false };
  return null;
}
/** How much is in the vessel before anything is poured. */
export const inVessel = (o) => (o.kind === "more" ? sub(o.total, mul(F(o.had), o.portion)) : o.total);

/** An answer the counter has no room for, before it is played. Says nothing about right or wrong. */
export function tooMany(o, a) {
  const n = (f) => (f ? ceil(f) : 0);
  if (o.kind === "mix") return n(a.big) + n(a.small) > MOST;
  return ASKS[o.kind].some(([key, is]) => (is === "count" || is === "scoops") && n(a[key]) + (key === "more" ? o.had : 0) > MOST);
}

const amt = (f) => ({ amt: f });
const cnt = (f) => ({ cnt: f });

/** t cups into c servings of p: the pour every count comes down to. */
function counted(o, t, p, c, only) {
  const r = portionOut(t, p, c);
  const base = { total: t, got: r.got, fulls: list(r.got.length, p), rest: r.rest, bad: "count" };
  const vars = { c: cnt(c), p: amt(p) };
  const whole = c.d === 1;
  if (cmp(mul(p, c), t) > 0) return { ...base, ok: false, key: "short", vars };
  if (!whole) return { ...base, ok: false, key: "part", vars };
  if (only) {
    if (cmp(r.rest, p) >= 0) return { ...base, ok: false, key: "fits", vars };
    return { ...base, ok: true, key: "fullOk", vars: { c: cnt(c), r: amt(r.rest), x: { of1: div(r.rest, p) } } };
  }
  return isZero(r.rest) ? { ...base, ok: true, key: "served", vars } : { ...base, ok: false, key: "leftover", vars };
}

function shared(t, e, n) {
  const r = serveCount(t, e, n);
  const base = { total: t, got: r.got, fulls: list(n, e), rest: r.rest, bad: "each" };
  const c = cmp(mul(e, F(n)), t);
  return { ...base, ok: c === 0, key: c === 0 ? "servedShare" : c > 0 ? "shortShare" : "leftShare", vars: { e: amt(e), n: cnt(F(n)) } };
}

/** What the kitchen does with this answer. */
export function plan(o, a) {
  const { total: t, portion: p } = o;
  switch (o.kind) {
    case "count":
      return counted(o, t, p, a.count);
    case "full":
      return counted(o, t, p, a.count, true);
    case "share":
      return shared(t, a.each, o.plates);
    case "ladle": {
      const r = counted(o, t, a.ladle, a.count);
      if (!r.ok || wishOk(o, a.count)) return r;
      return { ...r, ok: false, key: o.wish === "least" ? "wishLeast" : "wishMost", vars: { c: cnt(a.count), k: cnt(F(o.k)) } };
    }
    case "more": {
      const r = counted(o, inVessel(o), p, a.more);
      const had = list(o.had, p);
      return { ...r, bad: "more", total: t, had: o.had, got: [...had, ...r.got], fulls: [...had, ...r.fulls], key: r.key === "short" ? "shortMore" : r.key };
    }
    case "mix": {
      const fulls = [...list(ceil(a.big), p), ...list(ceil(a.small), o.small)];
      let rest = t;
      const got = fulls.map((f, i) => {
        const part = i < ceil(a.big) ? sub(a.big, F(i)) : sub(a.small, F(i - ceil(a.big)));
        const g = min(mul(f, min(part, ONE)), rest);
        rest = sub(rest, g);
        return g;
      });
      const c = cmp(sub(t, mul(a.big, p)), mul(a.small, o.small));
      const base = { total: t, got, fulls, rest, bad: "small", vars: { k: { num: F(o.k || 1) } } };
      if (a.big.d !== 1 || a.small.d !== 1) return { ...base, ok: false, key: "mixPart" };
      if (c) return { ...base, ok: false, key: c < 0 ? "mixShort" : "mixLeft" };
      if (o.wish === "same" && !eq(a.big, a.small)) return { ...base, ok: false, key: "mixSame" };
      if (o.wish === "big" && !eq(a.big, F(o.k))) return { ...base, ok: false, key: "mixBig" };
      return { ...base, ok: true, key: "mixOk" };
    }
    case "note": {
      const flip = div(ONE, p);
      const right = (eq(a.keep, t) && eq(a.flip, flip)) || (eq(a.keep, flip) && eq(a.flip, t));
      if (right) return counted(o, t, p, a.count);
      const c = mul(a.keep, a.flip);
      const r = counted(o, t, p, min(c, F(MOST)));
      // Blame the number that is wrong: the flip, the other one, or both.
      const flipped = eq(a.keep, flip) || eq(a.flip, flip);
      const kept = eq(a.keep, t) || eq(a.flip, t);
      return { ...r, ok: false, bad: "keep", key: r.ok ? "noteOdd" : flipped ? "noteKeep" : kept ? "noteProduct" : "noteBoth", vars: { a: { num: a.keep }, b: { num: a.flip }, c: cnt(c) } };
    }
    case "one": {
      if (eq(a.per, div(ONE, p))) return counted(o, t, p, a.count);
      const r = counted(o, ONE, p, a.per);
      return { ...r, ok: false, bad: "per", key: r.key === "short" ? "oneShort" : "oneLeft", vars: { c: cnt(a.per) } };
    }
    case "whole": {
      const to = div(mul(a.all, p), t);
      const c = cmp(to, ONE);
      return { total: t, got: [], fulls: [], rest: t, fill: { from: cmp(to, p) < 0 ? F(0) : p, to }, bad: "all", ok: c === 0, key: c === 0 ? "wholeOk" : c < 0 ? "wholeLow" : "wholeHigh", vars: { a: amt(a.all) } };
    }
    case "check": {
      if (eq(a.uses, mul(F(o.cook), p))) return counted(o, t, p, a.count);
      const r = counted(o, t, p, F(o.cook));
      return { ...r, ok: false, bad: "uses", key: isZero(r.rest) ? "usesShort" : "usesMiss", vars: { c: cnt(F(o.cook)), u: amt(a.uses) } };
    }
    case "scoops": {
      const s = o.scoop;
      const inPot = div(t, s);
      if (!eq(a.pot, inPot)) {
        const n = ceil(a.pot);
        // 9 1/2 scoops is nine full ones and half a scoop.
        const r = cmp(a.pot, inPot) > 0 ? serveCount(t, s, n) : portionOut(t, s, a.pot);
        return { total: t, got: r.got, fulls: list(n, s), rest: r.rest, bad: "pot", ok: false, key: cmp(a.pot, inPot) > 0 ? "scoopPotHigh" : "scoopPotLow", vars: { n: { scoops: a.pot } } };
      }
      const jar = div(p, s);
      if (!eq(a.jar, jar)) {
        const g = min(mul(a.jar, s), t);
        return { total: t, got: [g], fulls: [p], rest: sub(t, g), bad: "jar", ok: false, key: cmp(a.jar, jar) > 0 ? "scoopJarHigh" : "scoopJarLow", vars: { n: { scoops: a.jar } } };
      }
      return counted(o, t, p, a.count);
    }
    case "model":
      if (eq(a.total, t)) return shared(t, a.each, o.plates);
      return { ...shared(a.total, div(a.total, F(o.plates)), o.plates), ok: false, bad: "total", key: "modelTotal", vars: { t: amt(a.total) } };
    case "rescue":
      if (!eq(a.count, div(t, p))) return counted(o, t, p, a.count);
      return shared(t, a.each, o.cook);
    case "top": {
      const { whole } = portions(t, p);
      if (!eq(a.count, F(whole))) return counted(o, t, p, a.count, true);
      const all = add(t, a.add);
      const r = serveCount(all, p, whole + 1);
      const c = cmp(all, mul(p, F(whole + 1)));
      return { total: all, got: r.got, fulls: list(whole + 1, p), rest: r.rest, bad: "add", ok: c === 0, key: c === 0 ? "topOk" : c < 0 ? "addLow" : "addHigh", vars: { a: amt(a.add) } };
    }
    case "setup": {
      if (eq(a.pot, t) && eq(a.each, p)) return counted(o, t, p, a.count);
      const g = min(a.pot, a.each);
      const swap = eq(a.pot, p) && eq(a.each, t);
      return { total: a.pot, got: [g], fulls: [a.each], rest: sub(a.pot, g), bad: "pot", ok: false, key: swap ? "setupSwap" : "setupMiss", vars: { t: amt(a.pot), e: amt(a.each) } };
    }
  }
  return null;
}

/** The site's name for a wrong answer, when it has one. */
export function slipIn(o, a) {
  const { total: t, portion: p } = o;
  if (o.kind === "share") return slip(t, F(o.plates), a.each);
  if (o.kind === "whole") return slip(t, p, a.all);
  if (o.kind === "model") return eq(a.total, t) ? slip(t, F(o.plates), a.each) : undefined;
  if (o.kind === "note") {
    if (!eq(mul(a.keep, a.flip), div(t, p))) return slip(t, p, mul(a.keep, a.flip));
    return slip(t, p, a.count);
  }
  if (o.kind === "setup" && eq(a.pot, p) && eq(a.each, t)) return "op-reversed-division";
  if (o.kind === "one" && !eq(a.per, div(ONE, p))) return eq(a.per, p) ? "fraction-no-reciprocal" : undefined;
  if (o.kind === "ladle") return slip(t, a.ladle, a.count);
  if (o.kind === "mix" || o.kind === "more") return undefined;
  return a.count ? slip(t, p, a.count) : undefined;
}

/** What the turning point is called: the typed numbers, nothing else. */
export const typed = (o, a) => ASKS[o.kind].map(([k]) => text(a[k])).join(" · ");
export const pieces = (o) => lcm(o.total.d, o.portion.d);
