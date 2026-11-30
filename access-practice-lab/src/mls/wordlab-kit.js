// Word Problem Lab: the kit every word-problem kind builds on. Pure (no DOM), shared by the browser and the node checks.
// A kind is `(r, P) => spec` where `r` is a seeded rng from ./kit.js and `P` the params its skill gives it. The spec carries the
// problem in English and Spanish as MARKED text; compile() turns the marks into the spans the annotation tools compare against.
//
// Marks (write them with the helpers below, never by hand):
//   N(12) number   U("pencils") unit   C("altogether") clue word (signals the operation or relationship)
//   Q("How many ...?") the question sentence   X("It is a sunny day.") information the problem does not need
// Marks may nest (a unit or clue inside the question). Numbers, units and clues inside X are not counted as needed.
import { fr, gcd, lcm, makeRng, NAMES, num } from "./kit.js";
export { Fr, fr, gcd, lcm, makeRng, num } from "./kit.js";

const mark = (t) => (s) => `[${t} ${s}]`;
export const N = (v) => `[n ${typeof v === "number" ? num(v) : v}]`;
export const U = mark("u");
export const C = mark("c");
export const Q = mark("q");
export const X = mark("x");

const KEY = { n: "numbers", u: "units", c: "clues", q: "question", x: "extra" };
/** Marked text to { text, spans: [{ t, start, end }] }. Throws on an unclosed mark so a bad template fails loudly. */
export function compile(marked) {
  let text = "";
  const spans = [];
  const stack = [];
  for (let i = 0; i < marked.length; i++) {
    const ch = marked[i];
    if (ch === "[" && KEY[marked[i + 1]] && marked[i + 2] === " ") {
      stack.push({ t: marked[i + 1], start: text.length });
      i += 2;
    } else if (ch === "]" && stack.length) {
      const s = stack.pop();
      spans.push({ t: s.t, start: s.start, end: text.length });
    } else text += ch;
  }
  if (stack.length) throw new Error(`unclosed mark in: ${marked}`);
  return { text, spans };
}
/** Spans grouped by tool. Needed-information marks (numbers, units, clues) inside an X sentence do not count. */
export function groupSpans(spans) {
  const by = { numbers: [], units: [], clues: [], question: [], extra: [] };
  for (const s of spans) by[KEY[s.t]].push({ start: s.start, end: s.end });
  const inside = (s) => by.extra.some((x) => s.start >= x.start && s.end <= x.end);
  for (const k of ["numbers", "units", "clues"]) by[k] = by[k].filter((s) => !inside(s));
  for (const k of Object.keys(by)) by[k].sort((a, b) => a.start - b.start);
  return by;
}

// ---- people and things. Names are the Studio's own list. Texts use a name twice rather than a pronoun, so no
// sentence assumes a gender in either language.
export const names = (r, n = 2) => r.sample(NAMES, n);
/** Countable things in both languages. `g` is the Spanish grammatical gender (m or f), used for cuántos/cuántas. */
export const NOUNS = [
  { en: { one: "pencil", many: "pencils" }, es: { one: "lápiz", many: "lápices", g: "m" } },
  {
    en: { one: "notebook", many: "notebooks" },
    es: { one: "cuaderno", many: "cuadernos", g: "m" },
  },
  {
    en: { one: "sticker", many: "stickers" },
    es: { one: "calcomanía", many: "calcomanías", g: "f" },
  },
  { en: { one: "book", many: "books" }, es: { one: "libro", many: "libros", g: "m" } },
  { en: { one: "flower", many: "flowers" }, es: { one: "flor", many: "flores", g: "f" } },
  { en: { one: "apple", many: "apples" }, es: { one: "manzana", many: "manzanas", g: "f" } },
  { en: { one: "cookie", many: "cookies" }, es: { one: "galleta", many: "galletas", g: "f" } },
  { en: { one: "marble", many: "marbles" }, es: { one: "canica", many: "canicas", g: "f" } },
  { en: { one: "card", many: "cards" }, es: { one: "tarjeta", many: "tarjetas", g: "f" } },
  { en: { one: "balloon", many: "balloons" }, es: { one: "globo", many: "globos", g: "m" } },
  { en: { one: "ticket", many: "tickets" }, es: { one: "boleto", many: "boletos", g: "m" } },
  { en: { one: "seed", many: "seeds" }, es: { one: "semilla", many: "semillas", g: "f" } },
  { en: { one: "button", many: "buttons" }, es: { one: "botón", many: "botones", g: "m" } },
  { en: { one: "shell", many: "shells" }, es: { one: "concha", many: "conchas", g: "f" } },
  { en: { one: "block", many: "blocks" }, es: { one: "bloque", many: "bloques", g: "m" } },
  { en: { one: "crayon", many: "crayons" }, es: { one: "crayón", many: "crayones", g: "m" } },
];
export const nouns = (r, n = 1) => r.sample(NOUNS, n);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Spanish "how many" agreeing with a noun: cuántos / cuántas. */
export const cuantos = (nn) => (nn.es.g === "f" ? "cuántas" : "cuántos");
/** Spanish definite article for a plural noun: los / las. */
export const los = (nn) => (nn.es.g === "f" ? "las" : "los");
/** "1 pencil" / "5 pencils" as a marked number and unit: N(5) + " " + U("pencils"). */
export const countEn = (n, nn) => `${N(n)} ${U(n === 1 ? nn.en.one : nn.en.many)}`;
export const countEs = (n, nn) => `${N(n)} ${U(n === 1 ? nn.es.one : nn.es.many)}`;

/** Money text: $4 or $4.50 from whole cents. */
export const usd = (cents) => `$${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`;
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** An exponent as superscript digits (5 to ⁵). */
export const sup = (n) =>
  String(n)
    .split("")
    .map((d) => SUP[d] ?? d)
    .join("");

/** An exact decimal ("2.35") as a rational, without floating point. */
export const dec = (text) => {
  const [i, f = ""] = String(text).replace("-", "").split(".");
  const v = fr(Number(i + f), 10 ** f.length);
  return String(text).startsWith("-") ? fr(-v.n, v.d) : v;
};
/** A rational to its canonical text: 3, -2, 3/4. */
export const ratText = (v) => (v.d === 1 ? String(v.n) : `${v.n}/${v.d}`);

// ---- the "draw it" hint, by model. A kind names its model with a key.
export const MODELS = {
  tape: {
    en: "Draw a tape (one long bar). Label the whole. Split it into the parts the story tells you about.",
    es: "Dibuja una cinta (una barra larga). Escribe el total. Divídela en las partes de las que habla la historia.",
  },
  bars: {
    en: "Draw one bar for each amount. Make the bigger amount longer. Label each bar with its number and unit.",
    es: "Dibuja una barra para cada cantidad. Haz más larga la cantidad mayor. Escribe el número y la unidad en cada barra.",
  },
  groups: {
    en: "Draw equal groups (circles). Put the same number of dots in every group.",
    es: "Dibuja grupos iguales (círculos). Pon la misma cantidad de puntos en cada grupo.",
  },
  array: {
    en: "Draw rows and columns of dots or squares. Label how many rows and how many in each row.",
    es: "Dibuja filas y columnas de puntos o cuadros. Escribe cuántas filas hay y cuántos hay en cada fila.",
  },
  numberline: {
    en: "Draw a number line. Mark where you start. Show each change as a jump.",
    es: "Dibuja una recta numérica. Marca dónde empiezas. Muestra cada cambio como un salto.",
  },
  table: {
    en: "Make a table with two columns. Fill in the pairs you know. Look for what stays the same in every row.",
    es: "Haz una tabla con dos columnas. Escribe las parejas que conoces. Busca lo que se mantiene igual en cada fila.",
  },
  doubleline: {
    en: "Draw two number lines, one above the other, one for each quantity. Line up the pairs that go together.",
    es: "Dibuja dos rectas numéricas, una sobre la otra, una para cada cantidad. Alinea las parejas que van juntas.",
  },
  shape: {
    en: "Draw the shape. Label every side or measure you know, with its unit.",
    es: "Dibuja la figura. Escribe cada lado o medida que conoces, con su unidad.",
  },
  grid: {
    en: "Draw a coordinate grid. Plot the start. Show each move with an arrow.",
    es: "Dibuja una cuadrícula de coordenadas. Marca el punto de inicio. Muestra cada movimiento con una flecha.",
  },
  clock: {
    en: "Draw a clock face or a time line. Mark the start time and jump forward or back.",
    es: "Dibuja un reloj o una línea de tiempo. Marca la hora de inicio y salta hacia adelante o hacia atrás.",
  },
  fraction: {
    en: "Draw a bar split into equal parts. Shade the parts the story tells you about.",
    es: "Dibuja una barra dividida en partes iguales. Sombrea las partes de las que habla la historia.",
  },
  percent: {
    en: "Draw a bar for the whole, which is 100%. Mark the percent you know and what it matches.",
    es: "Dibuja una barra para el total, que es 100%. Marca el porcentaje que conoces y lo que le corresponde.",
  },
  balance: {
    en: "Draw a balance. Put what you know on each side so both sides are equal. Use a box for the unknown.",
    es: "Dibuja una balanza. Pon lo que conoces en cada lado para que ambos lados sean iguales. Usa un cuadro para lo desconocido.",
  },
  graph: {
    en: "Make a quick graph: put the amount that changes on one axis and the result on the other. Plot the points you know.",
    es: "Haz una gráfica rápida: pon la cantidad que cambia en un eje y el resultado en el otro. Marca los puntos que conoces.",
  },
  dots: {
    en: "Draw a dot plot or write the numbers in order from least to greatest.",
    es: "Dibuja un diagrama de puntos o escribe los números en orden, de menor a mayor.",
  },
  tenframe: {
    en: "Draw a ten frame: 2 rows of 5 boxes. Put one dot in a box for each thing. Count the dots and the empty boxes.",
    es: "Dibuja un marco de diez: 2 filas de 5 casillas. Pon un punto en una casilla por cada cosa. Cuenta los puntos y las casillas vacías.",
  },
  objects: {
    en: "Show it with counters or your fingers, or draw one circle for each thing. Move them as the story says.",
    es: "Muéstralo con fichas o con los dedos, o dibuja un círculo por cada cosa. Muévelos como dice la historia.",
  },
  sketch: {
    en: "Draw a labeled sketch of the situation. Label each quantity with its number and unit.",
    es: "Dibuja un bosquejo rotulado de la situación. Rotula cada cantidad con su número y su unidad.",
  },
};

/** Containers and places, same shape as NOUNS, for "in each bag" / "how many boxes" sentences. */
export const CONTAINERS = [
  { en: { one: "bag", many: "bags", prep: "in", buy: true }, es: { one: "bolsa", many: "bolsas", g: "f" } },
  { en: { one: "box", many: "boxes", prep: "in", buy: true }, es: { one: "caja", many: "cajas", g: "f" } },
  { en: { one: "basket", many: "baskets", prep: "in", buy: true }, es: { one: "canasta", many: "canastas", g: "f" } },
  { en: { one: "plate", many: "plates", prep: "on" }, es: { one: "plato", many: "platos", g: "m" } },
  { en: { one: "tray", many: "trays", prep: "on" }, es: { one: "bandeja", many: "bandejas", g: "f" } },
  { en: { one: "shelf", many: "shelves", prep: "on" }, es: { one: "estante", many: "estantes", g: "m" } },
];
/** Containers you can "buy N boxes of pencils" from (bag, box, basket). */
export const BUYABLE = CONTAINERS.filter((c) => c.en.buy);
export const pair = (en, es) => ({ en, es });
