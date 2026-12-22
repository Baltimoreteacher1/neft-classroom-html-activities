// Fraction Food Truck — how an order, a cook's card and a hint are put into words. No DOM,
// so a test can read every line of every order in both languages.
//
// Amounts always carry their unit: 1/3 cup of soup is one thing, 1/2 of a bowl another.

import { add, div, eq, F, lcm, mul, portions, sub, text } from "./math.js";
import { STRINGS } from "./strings.js";
import { answers } from "./orders.js";

/** Each food with its container, vessel and unit. Spanish containers are all masculine. */
export const NOUNS = {
  soup: { en: ["soup", "bowl", "bowls", "the pot", "cup", "cups"], es: ["sopa", "tazón", "tazones", "la olla", "taza", "tazas"] },
  pizza: { en: ["pizza", "plate", "plates", "the oven", "pizza", "pizzas"], es: ["pizza", "plato", "platos", "el horno", "pizza", "pizzas"] },
  lemon: { en: ["lemonade", "glass", "glasses", "the cooler", "cup", "cups"], es: ["limonada", "vaso", "vasos", "la jarra", "taza", "tazas"] },
  sauce: { en: ["sauce", "jar", "jars", "the pot", "cup", "cups"], es: ["salsa", "frasco", "frascos", "la olla", "taza", "tazas"] },
  cake: { en: ["batter", "tin", "tins", "the mixer", "cup", "cups"], es: ["masa", "molde", "moldes", "la batidora", "taza", "tazas"] },
};
const SCOOP = { en: ["scoop", "scoops"], es: ["cucharón", "cucharones"] };

/** 3/4 cup, 1 cup, 2 1/4 cups; 3/4 de taza, 1 taza, 2 1/4 tazas. `t` is the number as written. */
const measured = (f, t, [one, many], lang) =>
  f.n > f.d ? `${t} ${many}` : lang === "es" && f.n < f.d ? `${t} de ${one}` : `${t} ${one}`;

/** One value of a sentence: an amount, an amount of food, a count of servings, or a number. */
export function word(x, food, lang) {
  const n = NOUNS[food][lang];
  if (x.amt) return measured(x.amt, x.as || text(x.amt), [n[4], n[5]], lang);
  if (x.of) {
    const s = measured(x.of, text(x.of), [n[4], n[5]], lang);
    return food === "pizza" ? s : `${s} ${lang === "es" ? "de" : "of"} ${n[0]}`;
  }
  if (x.cnt) return measured(x.cnt, text(x.cnt), [n[1], n[2]], lang);
  if (x.of1) return lang === "es" ? `${text(x.of1)} de un ${n[1]}` : `${text(x.of1)} of a ${n[1]}`;
  if (x.scoops) return measured(x.scoops, text(x.scoops), SCOOP[lang], lang);
  if (x.num) return text(x.num);
  return String(x);
}
export function blanks(vars, food, lang) {
  const [stuff, v, V, pot, , units] = NOUNS[food][lang];
  const out = { food: stuff, v, V, pot, units, in: lang === "es" ? "en" : food === "pizza" ? "on" : "in" };
  for (const k in vars) out[k] = vars[k] && typeof vars[k] === "object" ? word(vars[k], food, lang) : vars[k];
  return out;
}
const cap = (s) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
export function say(key, vars, food, lang) {
  const b = blanks(vars, food, lang);
  const s = STRINGS[lang][key];
  if (s === undefined) throw new Error(`fraction-food-truck: missing string "${key}" (${lang})`);
  return cap(s.replace(/\{(\w+)\}/g, (_, k) => (b[k] === undefined ? `{${k}}` : b[k])).replace(/([.!?]\s+)(\p{Ll})/gu, (_, a, c) => a + c.toUpperCase()));
}

const facts = (o) => ({
  T: { of: o.total },
  t: { amt: o.total },
  p: o.portion && { amt: o.portion },
  s: o.small && { amt: o.small },
  sc: o.scoop && { amt: o.scoop },
  n: o.plates && { cnt: F(o.plates) },
  had: o.had && { cnt: F(o.had) },
  c: o.cook && { cnt: F(o.cook) },
  k: o.k && { num: F(o.k) },
  K: o.k && { cnt: F(o.k) },
  f: o.portion && { num: o.portion },
});

/** The order in short sentences: what there is, then what is asked. */
export function ticket(o, food, lang) {
  const v = facts(o);
  const key = o.kind === "setup" && o.flip ? "tk_setup2" : `tk_${o.kind}`;
  const out = [say(key, v, food, lang), say(`q_${o.kind}`, v, food, lang)];
  if (o.wish) out[1] = say(`wish_${o.wish}`, v, food, lang);
  return out;
}

/** What the cook chalked on the board: the lesson's own mistake, or sound work to check. */
export function cookNote(o, food, lang) {
  const { total: t, portion: p } = o;
  const so = (c) => say("noteSo", { c: { cnt: c } }, food, lang);
  switch (o.kind) {
    case "more":
      return [`${text(t)} ÷ ${p.d} = ${text(div(t, F(p.d)))}`, so(F(o.had))];
    case "note":
      // Unfinished on purpose: the turned-over answer of a turned-over card is the count.
      return [`${text(t)} ÷ ${text(p)}`, `${text(div(F(1), t), false)} × ${text(p)}`];
    case "check":
      return [o.way ? `${text(t)} × ${p.d} = ${o.cook}` : `${text(t)} × ${text(p)} = ${text(mul(t, p))}`, so(F(o.cook))];
    case "rescue": {
      const [a, b] = [Math.floor(t.n / t.d), Math.floor(p.n / p.d)];
      const [x, y] = [sub(t, F(a)), sub(p, F(b))];
      return [`${a} ÷ ${b} = ${text(F(a, b))}`, `${text(x)} ÷ ${text(y)} = ${text(div(x, y))}`, so(F(o.cook))];
    }
    case "setup":
      return [`${text(p)} ÷ ${text(t)}`];
  }
  return null;
}

/**
 * Help on a retry. Step 1 is the method, step 2 is one concrete move with these
 * numbers. Neither shows an answer; levels.js throws away any order where one would.
 */
export function hint(o, step, food, lang) {
  const v = facts(o);
  const { total: t, portion: p } = o;
  if (step < 2) return say(`h1_${o.kind}`, v, food, lang);
  /** Pieces of one size that both amounts are made of. The student counts them. */
  const d = p && lcm(t.d, p.d);
  const u = p && { amt: F(1, d) };
  switch (o.kind) {
    case "count":
    case "full":
    case "top":
      return say("h2_pieces", { ...v, u, m: String((p.n * d) / p.d) }, food, lang);
    case "share":
      return say("h2_share", { ...v, u: { amt: F(1, t.d) }, m: String(o.plates) }, food, lang);
    case "ladle": {
      // One to try, never one that works: the same test sorts out the others.
      const right = answers(o).map((a) => a.ladle);
      const l = o.rack.find((x) => !right.some((r) => eq(r, x)));
      return say("h2_ladle", { ...v, l: { amt: l }, w: { amt: F(l.n) } }, food, lang);
    }
    case "more":
      return say("h2_more", { ...v, one: { cnt: F(p.d) } }, food, lang);
    case "mix":
      return say("h2_mix", { ...v, r: { amt: sub(t, p) } }, food, lang);
    case "note":
      return say("h2_note", v, food, lang);
    case "one":
      return say("h2_one", { ...v, w: `${p.d}/${p.d}` }, food, lang);
    case "whole":
      return say(p.n === 1 ? "h2_whole1" : "h2_whole", { ...v, m: String(p.n), u: String(p.d) }, food, lang);
    case "check":
      return say("h2_check", { ...v, two: { cnt: F(2) }, tp: { amt: add(p, p) } }, food, lang);
    case "scoops":
      return say("h2_scoops", { ...v, one: { scoops: div(F(1), o.scoop) } }, food, lang);
    case "model":
      return say("h2_model", { ...v, u: String(t.d) }, food, lang);
    case "rescue":
      return say("h2_rescue", { ...v, u }, food, lang);
    default:
      return say("h2_setup", v, food, lang);
  }
}

/** Every number in a line, as a value. 12/4 is one number, not a 12 and a 4. */
export const numbers = (s) =>
  (s.match(/\d+ \d+\/\d+|\d+\/\d+|\d+/g) || []).map((m) => {
    const x = /^(?:(\d+) )?(\d+)(?:\/(\d+))?$/.exec(m);
    return F(Number(x[1] || 0) * Number(x[3] || 1) + Number(x[2]), Number(x[3] || 1));
  });

/** After a full order: what stays, in its own unit and as a part of a serving. */
export const leftOver = (o) => portions(o.total, o.portion).left;
