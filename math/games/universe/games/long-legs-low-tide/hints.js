// Long Legs, Low Tide — what the bench says to help. No DOM, so a test can read every line.
//
// First the method, then one concrete step. Neither line ever holds a value the student
// still has to supply: `step` takes the first wording that is free of every accepted answer.

import { coils, digitsAt, duos, fits, measures, need, patches, settled, sides, suits, treads } from "./acts.js";
import { metres, places, show, squares } from "./math.js";

/** Plain numbers that would be right in one of this act's boxes now. */
export function answers(a, set) {
  if (a.k === "legs") {
    if (!set.n) return fits(a);
    const i = set.deals.length;
    if (i < a.sizes.length) return [Math.floor(set.have[i] / set.n), Math.floor(set.have[i] / set.n) * set.n];
    return [set.deals.reduce((s, d, j) => s + d.each * a.sizes[j], 0)];
  }
  if (a.k === "strides") return a.pick ? treads(a).flatMap(([s, q]) => [s / 1000, q]) : [need(a), ...measures(a).flatMap((e) => [a.S / e, a.C / e])];
  if (a.k === "spine") return a.from && !a.need ? duos(a).map(([i, j]) => (a.from[i] + a.from[j]) / 100) : a.way === "join" ? [a.need / 100] : a.way === "saw" ? [a.x / 100] : [(a.need - a.spar) / 100, (a.mast - a.need) / 100];
  if (a.A || !a.a) return [];
  return [patches(a), (a.a * a.b) / 1e6];
}
const numbers = (s) => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
export const leaks = (line, a, set) => numbers(line).some((n) => answers(a, set).some((x) => Math.abs(x - n) < 1e-9));

/** say(key, vars) puts a line into words. */
export function hintLines(act, set, say) {
  const a = settled(act, set);
  if (a.k === "legs") {
    if (!set.n) {
      // A trial that is clearly too many legs or too few, never one that works.
      const t = [10, 20, 5, 8, 25].find((x) => !fits(a).includes(x));
      return [say("h1Suit"), say("h2Suit", { t, depth: a.depth, u: t * a.depth, N: a.N })];
    }
    const i = set.deals.length;
    if (i >= a.sizes.length) return [say("h2Card")];
    return [say("h1Legs"), say("h2LegsRound", { size: a.sizes[i], n: set.n })];
  }
  if (a.k === "strides") {
    const v = { C: metres(a.C), S: metres(a.S) };
    if (a.calf) return [say("h1Calf"), say("h2Calf", v)];
    if (a.pick) {
      // One board fewer than the longest strides would need.
      const q = Math.ceil(a.C / a.hi) - 1;
      return [say("h1Pick"), say("h2Pick", { q })];
    }
    if (a.room) return [say("h1Room"), say("h2Room", { S: v.S, s: a.S / 10 })];
    // The coarsest cord that measures the stride.
    return [say("h1Strides"), say("h2Strides", { ...v, e: metres(coils(a).find((e) => a.S % e === 0)) })];
  }
  if (a.k === "spine") {
    const m = (cm) => metres(cm * 10);
    const full = (cm) => (cm / 100).toFixed(2);
    if (a.from) return [say("h1Parts", { lo: m(a.lo), hi: m(a.hi) }), say("h2Join", { num: m(a.from[2]) })];
    if (a.way === "join") return [say("h1Join"), say("h2Join", { num: m(a.parts.find((p) => digitsAt(p, 10))) })];
    if (a.way === "saw") return [say("h1Saw"), say("h2Saw", { pole: m(a.pole), full: full(a.pole) })];
    return [say("h1Choose"), say("h2Choose", { mast: m(a.mast), full: full(a.mast), spar: m(a.spar), need: m(a.need) })];
  }
  if (a.A) {
    // A length whose width does not fit the rocks, or does not come out: the method, not a pair.
    const good = sides(a).map(([x]) => x);
    const t = [2000, 1000, 3000].find((x) => !good.includes(x));
    return [say("h1Suited"), say("h2Suited", { t: metres(t), A: squares(a.A) })];
  }
  if (a.frames) {
    // A frame that does not suit: how to find its area, not which one to take.
    const [x, y] = a.frames.find((f) => !suits(a).includes(f));
    return [say("h1Frames", { lo: show(a.lo), hi: show(a.hi) }), say("h2Frames", { a: metres(x), b: metres(y) })];
  }
  const cut = (mm) => show(10 ** (3 - places(mm)) * 1000);
  return [say("h1Mat"), say("h2Mat", { e: cut(a.a), f: cut(a.b) })];
}
