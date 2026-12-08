// Shared helpers for the Expression & Equation Lab models (no DOM).
// Numbers are exact rationals from the shared algebra engine, never floats.
import { check, evaluate, parse, toPoly } from "@eduwonderlab/engine/core/algebra/index.js";
import { format, parseNumber, q } from "@eduwonderlab/engine/core/algebra/rational.js";

export { check, evaluate, format, parse, parseNumber, q, toPoly };

/** Deterministic PRNG (mulberry32) so a seed always rebuilds the same problem. */
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
export const pick = (r, list) => list[Math.floor(r() * list.length)];
export const VARS = ["x", "n", "t", "s", "h", "k", "m", "p", "c", "y"];

/** Exact value of a typed number: "151", "151.00", "$151", "7/2"; Spanish may use a decimal comma. */
export function readNumber(text, lang = "en") {
  let s = String(text ?? "")
    .trim()
    .replace(/\$/g, "")
    .replace(/\s+/g, "")
    .replace(/−/g, "-");
  if (!s) return null;
  if (lang === "es" && s.includes(",") && !s.includes(".")) s = s.replace(",", ".");
  else s = s.replace(/,(?=\d{3}(\D|$))/g, "");
  return parseNumber(s);
}

export const same = (a, b) => a !== null && b !== null && a.n === b.n && a.d === b.d;
export const fmt = (r) => format(r);
/** Exact rational from a decimal string such as "4.25" or "-3". */
export const R = (text) => parseNumber(String(text));
/** Display text with typographic minus and multiplication signs. */
export const pretty = (text) =>
  String(text)
    .replace(/\*/g, " × ")
    .replace(/(\d)\s*-\s*/g, "$1 − ")
    .replace(/\s+/g, " ")
    .trim();

/** Engine-equivalence of two typed expressions/relations; true only on an exact proof or witness. */
export function equivalent(a, b) {
  return check(a, b).status === "equivalent";
}

/** A different seed that is stable for the same input (used for parallel worked examples). */
export const otherSeed = (seed, salt = 7919) => ((seed >>> 0) * 31 + salt) >>> 0 || 1;
