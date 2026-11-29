// Small pieces every investigation model shares. A model is { kind, init(params), actions(state), act(state, id, params),
// view(state, ctx) } over ONE JSON state. view() returns { svg, text, facts }: the picture is decoration (aria-hidden) and
// `text` is the single accessible description of the same state, so a screen reader hears each state exactly once.
import { C, esc, text } from "../shell/authored/lm-kit.js";

export { C, esc, text };
export const box = (w, h, body) =>
  `<svg viewBox="0 0 ${w} ${h}" class="inv-svg" aria-hidden="true" focusable="false">${body}</svg>`;
export const pick = (lang, en, es) => (lang === "es" ? es : en);
/** An action descriptor: a button the learner can press; `act` may still refuse it with a reason. */
export const action = (id, en, es) => ({ id, label: { en, es } });
/** Result of a refused move: nothing changes and the learner is told why. */
export const refuse = (en, es) => ({ refused: { en, es } });
/** Noun for a count in the scene the learner chose. */
export const noun = (setting, n, lang) =>
  pick(
    lang,
    n === 1 ? setting.one.en : setting.many.en,
    n === 1 ? setting.one.es : setting.many.es,
  );
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const PARTS_EN = { 2: "halves", 3: "thirds", 4: "fourths", 5: "fifths", 6: "sixths", 8: "eighths", 10: "tenths", 12: "twelfths" };
const PARTS_ES = { 2: "mitades", 3: "tercios", 4: "cuartos", 5: "quintos", 6: "sextos", 8: "octavos", 10: "décimos", 12: "doceavos" };
/** The name of equal parts: 4 → "fourths" / "cuartos". Other sizes fall back to "parts of 7". */
export const partName = (d, lang) => (lang === "es" ? (PARTS_ES[d] ?? `partes de 1/${d}`) : (PARTS_EN[d] ?? `parts of 1/${d}`));
/** "3/4 mile", "1 mile", "1 1/2 miles" (and "3/4 de milla" in Spanish): `value` is an exact fraction {n,d}. */
export const qty = (shown, value, one, many, lang) => {
  const small = value.n <= value.d;
  if (lang === "es") return value.d !== 1 && value.n < value.d ? `${shown} de ${one}` : `${shown} ${value.n === value.d ? one : many}`;
  return `${shown} ${small ? one : many}`;
};
