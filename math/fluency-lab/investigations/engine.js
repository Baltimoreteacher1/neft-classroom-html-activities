// Exact arithmetic and answer reading shared by every investigation. Models compute with exact fractions
// (family/fm2/rational.js), never floating point, so "3/8", "0.375" and "375/1000" are the same value everywhere.
import { validateAnswer } from "../problem-bank.js";
import { eq, frac, parse, toMixedString, toString } from "../family/fm2/rational.js";

export { add, cmp, div, eq, frac, mul, sub, toNumber } from "../family/fm2/rational.js";
export { toMixedString, toString as fracText };

/** A typed value as an exact fraction, or null. Reads "1 1/4", "5/4", "1.25", "−3", "3,000". */
export const valueOf = (raw) => parse(String(raw ?? "").replaceAll(",", ""));

/** True when a typed answer names exactly the same number as `value` (a fraction object). */
export const sameAs = (raw, value) => {
  const got = valueOf(raw);
  return got !== null && eq(got, frac(value.n, value.d));
};

/** The transfer item in the shape the app's own `validateAnswer` grades, so the scoring contract is the original one. */
export const asItem = (fixture) => ({
  question: fixture.prompt.en,
  answers: fixture.answers,
  kind: fixture.kind,
});
export const grade = (raw, fixture) => validateAnswer(raw, asItem(fixture));

/** `{ en, es }` → the chosen language's text, with `{name}` slots filled. */
export const say = (copy, lang, vars = {}) =>
  String(copy?.[lang === "es" ? "es" : "en"] ?? copy?.en ?? "").replace(/\{(\w+)\}/g, (m, k) =>
    k in vars ? String(vars[k]) : m,
  );

export const bi = (en, es) => ({ en, es });

/** A fraction as "3/4", a whole number, or a mixed number ("1 1/2") when the numerator is the larger part. */
export const show = (f) => toMixedString(f);

/** Stable key for a pilot: "3:mul-0-5". */
export const keyOf = (def) => `${def.grade}:${def.skill}`;
