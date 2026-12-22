// The Opposite of Falling — the idea behind a setting that did not work, from what
// was set and nothing else. { key, tag?, vars? }: key is a line for the troupe, tag a
// site misconception (data/misconception-labels.json). Where the site has no fitting
// tag, none is sent and the key stays in the event detail.

import { outside, slots } from "./levels.js";
import { abs, cmp, eq, fr, neg, num } from "./math.js";

const TAG = { sign: "sign-dropped", mag: "compare-negative-magnitude", digits: "compare-whole-number-bias" };

/** One place that should have been `want`. start: the called place it was read from. */
function place(act, got, want, start, role) {
  const B = role === "bar" ? "Bar" : "";
  if (outside(act, got)) return { key: "whyOut" };
  const tag = want.n < 0 && eq(got, neg(want)) ? TAG.sign : undefined;
  if (got.n === 0) return { key: `whyZero${B}` };
  if (eq(got, neg(want))) return { key: role === "bar" ? "whySideBar" : start && eq(got, start) ? "whySame" : "whySide", tag };
  const a = abs(want);
  const g = abs(got);
  if (a.d > 1) {
    const top = a.n % a.d;
    const whole = Math.floor(a.n / a.d);
    if (eq(g, fr(whole + top + a.d)) || eq(g, fr(a.n + a.d))) return { key: "whyParts" };
    if (whole && eq(g, fr(whole * a.d - top, a.d))) return { key: "whyToward" };
  }
  if (eq(g, fr(a.n * 2, a.d))) return { key: `whyDouble${B}` };
  if (Math.sign(got.n) !== Math.sign(want.n)) return { key: `whySide${B}` };
  return { key: `${cmp(g, a) < 0 ? "whyNear" : "whyFar"}${B}` };
}

/** Digits read as whole numbers: 2.25 beats 2.5, and 1/4 beats 1/2. */
const digits = (v) => {
  const a = Math.abs(v.n) / v.d;
  const w = Math.floor(a);
  if (v.as === "d") return [w, Number(String(Math.round(a * 1000) / 1000).split(".")[1] || 0), "d"];
  return [w, v.d === 1 ? 0 : v.d, "f"];
};

export function diagnose(act, set, res) {
  if (act.type === "fly") {
    if (act.key === "trap") {
      const f = res.flyers[0];
      if (f.sink || f.hole) return { key: "whyTrap" };
      if (f.short) return { key: "whyHoops" };
    }
    if (res.over?.includes(1)) return { key: "whyLimit", vars: { who: act.flyers[1 + res.over.indexOf(1)].who } };
    if (res.order?.includes(0)) {
      // A shared start is a shared landing: nobody is on a wrong side.
      if (act.key === "plan" && [1, 2].some((i) => !res.order[i - 1] && eq(res.flyers[i].start, res.flyers[0].start))) return { key: "whyShare" };
      const k = act.key === "middle" ? "whyMiddle" : res.order[0] ? "whyRight" : "whyLeft";
      return { key: k };
    }
    for (const s of slots(act)) {
      const f = act.flyers.find((x) => x.who === s.who);
      const o = res.flyers.find((x) => x.who === s.who);
      const want = s.role === "bar" ? f.start && fr(f.start.n, f.start.d) : s.role === "hoop" ? neg(o.start) : o.back % 2 ? o.start : neg(o.start);
      if (!want || eq(o[s.role === "hoop" ? "hoop" : s.role === "bar" ? "start" : "cat"], want)) continue;
      if (act.key === "zero") return { key: "whyStill" };
      if (f.turns > 1 && !outside(act, o.cat) && o.cat.n * want.n < 0) return { key: "whyTurns" };
      if (f.call === "back") return { key: s.role === "hoop" ? "whyHoop" : "whyBack", tag: want.n < 0 && eq(set.at[s.id], neg(want)) ? TAG.sign : undefined };
      return { vars: { who: s.who }, ...place(act, set.at[s.id], want, s.role === "cat" ? o.start : null, s.role) };
    }
    return { key: "whyFar" };
  }
  if (act.type === "rope") {
    if (res.back) return { key: "whyRope" };
    if (act.target) return { key: cmp(set.rope, abs(act.target)) < 0 ? "whyRopeShort" : "whyRopeLong" };
    if (act.ring) return { key: res.touched[2] ? (act.what === "lion" ? "whyLion" : "whyGlass") : res.touched[0] || res.touched[1] ? "whyBell" : "whyBells" };
    return { key: "whyLamps" };
  }
  if (act.type === "spot") {
    const v = res.at;
    if (res.out) return { key: "whyOut" };
    const [a, b] = [act.after, act.before].map((i) => (i === undefined ? null : act.cast[i]));
    if (act.cast.some((c) => eq(c.at, v))) return { key: "whyShare" };
    // "More" read as "more digits": on the wrong side, exactly where distance alone would send you.
    if (a && cmp(v, a.at) < 0) return { key: "whyEarly", vars: { who: a.who }, tag: cmp(abs(v), abs(a.at)) > 0 ? TAG.mag : undefined };
    if (b && cmp(v, b.at) > 0) return { key: "whyLate", vars: { who: b.who }, tag: cmp(abs(v), abs(b.at)) < 0 ? TAG.mag : undefined };
    if (act.inside) return { key: "whyTaut" };
    return { key: "whyNet" };
  }
  // The cue sheet.
  const own = set.cue.map((v) => act.cast.findIndex((c) => eq(c.at, v)));
  if (own.includes(-1)) {
    const flipped = set.cue.find((v) => !act.cast.some((c) => eq(c.at, v)) && act.cast.some((c) => c.at.n < 0 && eq(c.at, neg(v))));
    return flipped ? { key: "whySign", tag: TAG.sign } : { key: "whyWho" };
  }
  if (new Set(own).size < 4) return { key: "whyTwice" };
  const list = own.map((i) => act.cast[i].at);
  if (list.every((v, i) => !i || cmp(list[i - 1], v) > 0)) return { key: "whyBackward" };
  // A pair of negatives in the wrong order, in the same form, whose digits explain it.
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 4; j++) {
      const [a, b] = [list[i], list[j]];
      if (cmp(a, b) < 0 || a.n >= 0 || b.n >= 0) continue;
      const [p, q] = [digits(a), digits(b)];
      if (p[0] === q[0] && p[2] === q[2] && p[1] && q[1] && p[1] > q[1]) return { key: "whyDigits", tag: TAG.digits };
    }
  const negs = list.filter((v) => v.n < 0);
  const bySize = negs.length > 1 && negs.every((v, i) => !i || cmp(abs(negs[i - 1]), abs(v)) < 0);
  return bySize ? { key: "whyMagnitude", tag: TAG.mag } : { key: "whyOrder" };
}
