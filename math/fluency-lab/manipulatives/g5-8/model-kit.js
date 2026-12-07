// Shared helpers for the Grades 5-8 manipulative models. No DOM. Exact arithmetic comes from the Balance
// Builder's rational module and its side parser (algebra-balance-scale/); nothing here re-implements them.
import { parseSide } from "../../../../algebra-balance-scale/balance-model.js";
import * as R from "../../../../algebra-balance-scale/rational.js";

export { R };

/** Deterministic generator (mulberry32) so a problem is reproducible from its seed. */
export function rng(seed) {
  let a = seed >>> 0 || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = (list) => list[Math.floor(next() * list.length)];
  const sign = () => (next() < 0.5 ? -1 : 1);
  return { next, int, pick, sign };
}

/** Bilingual text: L("Hi", "Hola"). */
export const L = (en, es) => ({ en, es });
export const say = (text, lang) =>
  text && typeof text === "object" ? text[lang] || text.en : text;

/**
 * Reads a typed number exactly: "12", "-3", "0.25", "3/4", "−7/2", "2 1/2". Returns a rational or null.
 * Built on parseSide so the number grammar matches the Balance Builder's.
 */
export function parseNumber(text) {
  const raw = String(text ?? "")
    .trim()
    .replace(/[−–—]/g, "-")
    .replace(/^\$/, "")
    .replace(/,/g, "");
  if (!raw) return null;
  const mixed = /^(-?)(\d+)\s+(\d+)\/(\d+)$/.exec(raw);
  if (mixed) {
    const [, s, w, n, d] = mixed;
    if (Number(d) === 0) return null;
    const v = R.add(R.rat(Number(w)), R.rat(Number(n), Number(d)));
    return s ? R.neg(v) : v;
  }
  if (/\d\s+\d/.test(raw)) return null;
  const negDen = /^(-?)([\d.]+)\/-(\d+)$/.exec(raw);
  if (negDen) {
    const v = parseNumber(`${negDen[2]}/${negDen[3]}`);
    return v && (negDen[1] ? v : R.neg(v));
  }
  const read = parseSide(raw, "x");
  if (!read.ok || read.xTerms !== 0 || read.numTerms !== 1) return null;
  return read.side.b;
}

/** Reads "(3, -2)" or "3,-2" or "3 -2" into [x, y] rationals, or null. */
export function parsePoint(text) {
  const raw = String(text ?? "")
    .replace(/[−–—]/g, "-")
    .replace(/[()[\]]/g, "")
    .trim();
  const parts = raw.split(/\s*[,;]\s*|\s+/).filter(Boolean);
  if (parts.length !== 2) return null;
  const xy = parts.map(parseNumber);
  return xy.every(Boolean) ? xy : null;
}

/** Reads a linear expression in x ("6x − 9") into { a, b } rationals and its term counts, or null. */
export function parseLinear(text) {
  const read = parseSide(text, "x");
  return read.ok ? { a: read.side.a, b: read.side.b, terms: read.xTerms + read.numTerms } : null;
}

export const q = (n, d = 1) => R.rat(n, d);
export const fmt = (x) => R.fmt(x);
/** Decimal text for a rational whose denominator divides a power of ten, else the fraction. */
export function fmtDec(x) {
  let d = x.d;
  let twos = 0;
  let fives = 0;
  while (d % 2 === 0) {
    d /= 2;
    twos += 1;
  }
  while (d % 5 === 0) {
    d /= 5;
    fives += 1;
  }
  const places = Math.max(twos, fives);
  if (d !== 1 || places > 6) return R.fmt(x);
  const value = (Math.abs(x.n) / x.d).toFixed(places);
  return x.n < 0 ? `\u2212${value}` : value;
}

/** Result of a check: never carries the answer. */
export const right = () => ({ ok: true, code: null });
export const wrong = (code = "general") => ({ ok: false, code });

/** Clamp an integer control value. */
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));

export const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
