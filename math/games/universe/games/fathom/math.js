// Fathom — exact arithmetic and the units. No DOM.
//
// Amounts are reduced fractions [n, d]; equality is never tested with floats. A unit
// has an exact size in its family's base unit (an inch is exactly 2.54 cm). Between the
// systems a lesson also uses rounded plates, and each honest route has to be accepted.

const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};
export function frac(n, d = 1) {
  if (d < 0) [n, d] = [-n, -d];
  const g = gcd(n, d);
  return [n / g, d / g];
}
/** A decimal number with up to nine places, exactly. */
export function of(x) {
  if (Array.isArray(x)) return x;
  let d = 1;
  while (d < 1e9 && Math.abs(x * d - Math.round(x * d)) > 1e-7) d *= 10;
  return frac(Math.round(x * d), d);
}
export const val = (f) => f[0] / f[1];
export const mul = (p, q) => {
  const a = frac(p[0], q[1]);
  const b = frac(q[0], p[1]);
  return frac(a[0] * b[0], a[1] * b[1]);
};
export const div = (p, q) => mul(p, [q[1], q[0]]);
export const add = (p, q) => frac(p[0] * q[1] + q[0] * p[1], p[1] * q[1]);
export const same = (p, q) => p[0] === q[0] && p[1] === q[1];
export const cmp = (p, q) => Math.sign(p[0] * q[1] - q[0] * p[1]);
/** Nearest whole, tenth or hundredth (halves go up). */
export const round = (f, places) => {
  const k = 10 ** places;
  return frac(Math.floor((2 * f[0] * k + f[1]) / (2 * f[1])), k);
};

/**
 * A typed amount: "300", "6.5", "6,5", "13/2", "6 1/2", "1,234.5". Null when it is not one.
 */
export function parse(text) {
  let s = String(text ?? "").trim();
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  let m = s.match(/^(\d{1,7})(?:[.,](\d{0,6}))?$/) || null;
  if (m) {
    const d = 10 ** (m[2] || "").length;
    return frac(Number(m[1]) * d + Number(m[2] || 0), d);
  }
  m = s.match(/^[.,](\d{1,6})$/);
  if (m) return frac(Number(m[1]), 10 ** m[1].length);
  m = s.match(/^(?:(\d{1,5})\s+)?(\d{1,5})\s*\/\s*(\d{1,4})$/);
  if (m && Number(m[3])) return frac(Number(m[1] || 0) * Number(m[3]) + Number(m[2]), Number(m[3]));
  return null;
}

/** A number as it is written on a tag: decimals where they end, a fraction where they do not. */
export function show(f, lang = "en") {
  f = of(f);
  let d = f[1];
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  if (d !== 1) return `${f[0]}/${f[1]}`;
  const [whole, dec] = String(val(f)).split(".");
  const grouped = whole.length > 3 ? whole.replace(/\B(?=(\d{3})+$)/g, lang === "es" && whole.length < 5 ? "" : ",") : whole;
  return dec ? `${grouped}.${dec}` : grouped;
}

// ---------- units ----------
// size: how many base units (length: cm, weight: g, capacity: mL), exactly.
const U = (kind, system, size, en, ens, es, ess) => ({ kind, system, size: of(size), en: [en, ens], es: [es, ess] });
export const UNITS = {
  in: U("length", "us", 2.54, "inch", "inches", "pulgada", "pulgadas"),
  ft: U("length", "us", 30.48, "foot", "feet", "pie", "pies"),
  yd: U("length", "us", 91.44, "yard", "yards", "yarda", "yardas"),
  fathom: U("length", "us", 182.88, "fathom", "fathoms", "braza", "brazas"),
  mi: U("length", "us", 160934.4, "mile", "miles", "milla", "millas"),
  cm: U("length", "metric", 1, "centimeter", "centimeters", "centímetro", "centímetros"),
  m: U("length", "metric", 100, "meter", "meters", "metro", "metros"),
  km: U("length", "metric", 100000, "kilometer", "kilometers", "kilómetro", "kilómetros"),
  oz: U("weight", "us", 28.349523, "ounce", "ounces", "onza", "onzas"),
  lb: U("weight", "us", 453.592368, "pound", "pounds", "libra", "libras"),
  kg: U("weight", "metric", 1000, "kilogram", "kilograms", "kilogramo", "kilogramos"),
  qt: U("capacity", "us", 946.352946, "quart", "quarts", "cuarto de galón", "cuartos de galón"),
  gal: U("capacity", "us", 3785.411784, "gallon", "gallons", "galón", "galones"),
  mL: U("capacity", "metric", 1, "milliliter", "milliliters", "mililitro", "mililitros"),
  L: U("capacity", "metric", 1000, "liter", "liters", "litro", "litros"),
};
/** The symbol cast into iron or brass. */
export const sym = (u, lang = "en") => (u === "fathom" ? (lang === "es" ? "braza" : "fathom") : u);
/** "1 foot", "3 feet", "1 pie", "2.5 litros". */
export function amount(v, u, lang = "en") {
  const f = of(v);
  return `${show(f, lang)} ${UNITS[u][lang][same(f, [1, 1]) ? 0 : 1]}`;
}
export const unitName = (u, lang, plural = true) => UNITS[u][lang][plural ? 1 : 0];

/** How many `to` in 1 `from`, exactly (same kind of measure). */
export const factor = (from, to) => div(UNITS[from].size, UNITS[to].size);

// The rounded plates of 3-7. `mark` is what is engraved: one plate for both directions, so
// whether to multiply or divide comes from the units. `plate` is that fact applied this way.
const P = (a, b, mark, plate, ...others) => ({ from: a, to: b, mark, plate, routes: [plate, ...others] });
const KG_LB = ["kg", 2.2, "lb"];
const M_FT = ["m", 3.3, "ft"];
const L_QT = ["L", 1.06, "qt"];
export const PLATES = {
  "m-ft": P("m", "ft", M_FT, ["*", 3.3], ["*", 3.28], ["*", 3.28084], ["/", 0.3048], ["/", 0.3]),
  "ft-m": P("ft", "m", M_FT, ["/", 3.3], ["/", 3.28], ["/", 3.28084], ["*", 0.3048], ["*", 0.3]),
  "kg-lb": P("kg", "lb", KG_LB, ["*", 2.2], ["/", 0.45], ["/", 0.454], ["*", 2.204623]),
  "lb-kg": P("lb", "kg", KG_LB, ["/", 2.2], ["*", 0.45], ["*", 0.454], ["*", 0.453592]),
  "L-qt": P("L", "qt", L_QT, ["*", 1.06], ["/", 0.946], ["*", 1.056688]),
  "qt-L": P("qt", "L", L_QT, ["/", 1.06], ["*", 0.946], ["/", 1.056688]),
};
const by = (v, [op, k]) => (op === "*" ? mul(v, of(k)) : div(v, of(k)));

/**
 * What may be loaded for `tag` in `to`. Exact within a system (and by the inch plate);
 * between the rounded plates, every honest route rounded to a whole, tenth or hundredth.
 * @returns {{ exact: boolean, cross: boolean, need: number[], lo: number[], hi: number[], plate?: string }}
 */
export function target(tag, from, to) {
  const v = of(tag);
  const key = `${from}-${to}`;
  const cross = UNITS[from].system !== UNITS[to].system;
  const p = PLATES[key];
  if (p) {
    const all = p.routes.flatMap((r) => {
      const x = by(v, r);
      // Cut off after two places counts too: 23 ÷ 1.06 typed as 21.69 is the same work.
      return [x, round(x, 0), round(x, 1), round(x, 2), frac(Math.floor((100 * x[0]) / x[1]), 100)];
    });
    all.sort(cmp);
    return { exact: false, cross, need: by(v, p.plate), lo: all[0], hi: all[all.length - 1], plate: key };
  }
  const need = mul(v, factor(from, to));
  return { exact: true, cross, need, lo: need, hi: need, ...(cross ? { plate: "in-cm" } : {}) };
}

/** Would this amount be a fair rounding of an exact between-system conversion? */
export function fairRounding(x, need) {
  if (same(x, need)) return true;
  if (same(x, round(need, 1)) || same(x, round(need, 2))) return true;
  return same(x, round(need, 0)) && Math.abs(val(x) - val(need)) <= val(need) * 0.001;
}
