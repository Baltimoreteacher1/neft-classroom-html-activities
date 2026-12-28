// Small as a Giant — exact percent arithmetic. No DOM, no world.
//
// One law: thing x percent = you. Heights and percents are exact fractions
// {n, d} in lowest terms; nothing here is ever compared as a decimal. The
// integer work goes through BigInt so a chain of mirrors cannot lose a digit.

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function reduceBig(n, d) {
  const g = gcd(n, d) || 1n;
  return { n: Number(n / g), d: Number(d / g) };
}

/** An authored number with at most two decimals -> an exact fraction. */
export function frac(x) {
  return reduceBig(BigInt(Math.round(x * 100)), 100n);
}

/** a / b in lowest terms. */
export const ratio = (a, b) => reduceBig(BigInt(a), BigInt(b));

export const num = (f) => f.n / f.d;

/** -1, 0 or 1: exact comparison by cross-multiplying. */
export function cmp(a, b) {
  const l = BigInt(a.n) * BigInt(b.d);
  const r = BigInt(b.n) * BigInt(a.d);
  return l < r ? -1 : l > r ? 1 : 0;
}
export const within = (x, lo, hi) => cmp(x, lo) >= 0 && cmp(x, hi) <= 0;

/** p percent of a whole. */
export function percentOf(p, whole) {
  return reduceBig(BigInt(p.n) * BigInt(whole.n), BigInt(p.d) * BigInt(whole.d) * 100n);
}

/** The number x with (a / b) x 100 = x: the percent `a` is of `b`, or the whole `a` is b% of. */
export function percentFor(a, b) {
  return reduceBig(BigInt(a.n) * BigInt(b.d) * 100n, BigInt(a.d) * BigInt(b.n));
}

/**
 * What a student typed -> an exact fraction, or null when it is not a number
 * the game can use. Point or comma, a trailing % or cm, spaces, and zeros that
 * change nothing are all fine: 30, 30%, 30.0 and 30,00 are the same value.
 */
export function parseEntry(text) {
  const s = String(text).replace(/\s+|%|cm/gi, "").replace(",", ".");
  if (!/^(\d{1,5}(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null;
  const [w, f = ""] = s.split(".");
  const n = BigInt((w || "0") + f.padEnd(2, "0"));
  return n === 0n ? null : reduceBig(n, 100n);
}

/**
 * A part of one whole, as a fraction or a decimal, -> the same value as a
 * percent: 3/8, 0.375 and 0,3750 are all 37.5.
 */
export function parsePart(text) {
  const s = String(text).replace(/\s+/g, "").replace(",", ".");
  const f = /^(\d{1,4})\/(\d{1,4})$/.exec(s);
  if (f) return +f[1] && +f[2] ? ratio(+f[1] * 100, +f[2]) : null;
  if (!/^(\d{1,4}(\.\d{0,4})?|\.\d{1,4})$/.test(s)) return null;
  const [w, d = ""] = s.split(".");
  const n = BigInt((w || "0") + d.padEnd(4, "0"));
  return n === 0n ? null : reduceBig(n, 100n);
}

/** Text for a number with at most two decimals. */
export function show(x, lang = "en") {
  const s = String(Math.round(x * 100) / 100);
  return lang === "es" ? s.replace(".", ",") : s;
}

/** The largest percent step that builds both p% and 100%: 60 -> 20, 45 -> 5, 120 -> 20. */
export function stepFor(p) {
  let a = Math.round(p);
  let b = 100;
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * Name the idea behind a wrong size, from what was typed and nothing else.
 * Returns { key, tag? }; key is a line for Tuck, tag a site misconception.
 *   kind   "thing" | "mirror" (typed the percent) | "pot" (typed the whole)
 *   lo, hi the sizes that would have worked; prev: the whole used before a mirror
 *   back   the percent of the mirror just before this one
 *   label  { form, a, b, same } Bo's tag, and whether this is the thing it names
 *   rung   { k, m } when the target is a rung of the ladder being borrowed from
 *   dial   "one" when a part of one whole was typed, not a percent
 */
export function diagnose({ kind, p: pf, whole: wf, lo: lf, hi: hf, prev, back, label, rung, dial }) {
  const lo = num(lf);
  const hi = num(hf);
  const p = num(pf);
  const whole = num(wf);
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const fits = (v) => v >= lo - 1e-9 && v <= hi + 1e-9;
  if (fits((p * whole) / 100)) return { key: "" };
  if (kind === "pot") {
    // Typed the whole. Multiplying the part by the percent is the lesson's own mistake.
    if (fits((whole * 100) / p)) return { key: p < 100 ? "whyTimes" : "whyTimesOver" };
    if (fits(p * whole) || fits((p * whole) / 10000))
      return { key: "whyHundredPot", tag: "percent-scale-off-by-100" };
    if (fits(whole)) return { key: "whySame" };
    return { key: "" };
  }
  if (kind === "mirror" && back && near(p, 200 - num(back))) return { key: p > 100 ? "whyBack" : "whyBackDown" };
  if (kind === "mirror" && prev && fits((p * num(prev)) / 100)) return { key: "whyOldWhole" };
  if (label) {
    // 3/5 read as 35, 0.6 read as 6, or the right part of the wrong thing.
    const part = label.form === "f" ? (label.a / label.b) * 100 : label.form === "d" ? label.a * 100 : label.a;
    if (label.form === "f" && !dial && near(p, +`${label.a}${label.b}`)) return { key: "whyDigits" };
    if (near(p, part) && !label.same) return { key: "whyOtherWhole" };
    if (fits((p * whole) / 10) || fits((p * whole) / 1000))
      if (dial || label.form === "d") return { key: dial ? "whyPlaceOne" : "whyPlace", tag: "decimal-place-value" };
  }
  // 0.7 for 70%, or 7000 for 70%.
  if (fits(p * whole) || fits((p * whole) / 10000))
    return { key: dial ? "whyWholes" : "whyHundred", tag: "percent-scale-off-by-100" };
  if (dial) return { key: "" };
  if (rung && near(p, rung.k)) return { key: "whyRung" };
  if (rung && rung.m !== 10 && near(p, rung.k * 10)) return { key: "whyRungTen" };
  // The height itself, typed as if a percent were a number of centimeters.
  if (fits(p)) return { key: "whyCm", tag: "percent-used-as-whole-number" };
  if (kind === "mirror") return { key: "" };
  // 7 out of 10 read as 7%: only one part of the ratio was scaled.
  if (fits((p * whole) / 10)) return { key: "whyTenth" };
  // Past the top of the thing: gave only the extra part.
  if (lo > whole && fits(whole + (p * whole) / 100)) return { key: "whyExtra" };
  // As many bands off as centimeters off: added where the ratio multiplies.
  if (fits(whole + p - 100)) return { key: "whyAdd", tag: "ratio-scaled-additively" };
  return { key: "" };
}

/** The same for a door bar: the student typed the part, p% of the whole. */
export function diagnosePart(bf, pf, wf) {
  const b = num(bf);
  const p = num(pf);
  const w = num(wf);
  const near = (x) => Math.abs(b - x) < 1e-9;
  if (near(p * w) || near((p * w) / 10000)) return { key: "whyBarHundred", tag: "percent-scale-off-by-100" };
  if (near((p * w) / 10) || near((p * w) / 1000)) return { key: "whyBarTen", tag: "decimal-place-value" };
  if (near(p)) return { key: "whyBarCm", tag: "percent-used-as-whole-number" };
  if (near(w)) return { key: "whyBarWhole" };
  if (near(Math.abs(w - p))) return { key: "whyBarMinus", tag: "ratio-scaled-additively" };
  if (near(Math.abs(w - (p * w) / 100))) return { key: "whyBarRest" };
  return { key: "" };
}
