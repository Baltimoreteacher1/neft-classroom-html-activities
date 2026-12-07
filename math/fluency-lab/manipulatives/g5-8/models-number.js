// Number and proportion models (Grades 5-7): decimal place value, fraction × and ÷, ratio tables, double number
// lines, tape diagrams, percent grids, better buy, signed numbers. Pure: problem and state are plain JSON.
import { L, R, clamp, fmt, fmtDec, parseNumber, q, right, rng, say, wrong } from "./model-kit.js";

const typedValue = (response) => parseNumber(response);
const GENERAL = L(
  "Not yet. Look at the model again and compare it with your answer.",
  "Todavía no. Mira el modelo otra vez y compáralo con tu respuesta.",
);

// ── 1. Decimal place value ────────────────────────────────────────────────
const PLACES = [
  { key: "p2", pow: 2, en: "hundreds", es: "centenas" },
  { key: "p1", pow: 1, en: "tens", es: "decenas" },
  { key: "p0", pow: 0, en: "ones", es: "unidades" },
  { key: "m1", pow: -1, en: "tenths", es: "décimos" },
  { key: "m2", pow: -2, en: "hundredths", es: "centésimos" },
  { key: "m3", pow: -3, en: "thousandths", es: "milésimos" },
];
const placeValue = (pow) => (pow >= 0 ? q(10 ** pow) : q(1, 10 ** -pow));
const builtValue = (s) =>
  PLACES.reduce((sum, p) => R.add(sum, R.mul(q(s[p.key] || 0), placeValue(p.pow))), R.ZERO);

export const decimalPlaceValue = {
  id: "decimal-place-value",
  grade: 5,
  title: L("Decimal place value", "Valor posicional decimal"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const digits = [r.int(1, 9), r.int(0, 9), r.int(1, 9)];
    const op = r.pick(["×", "÷"]);
    const factor = r.pick([10, 100]);
    return { seed, n: digits[0] * 100 + digits[1] * 10 + digits[2], d: 100, op, factor };
  },
  value: (p) => q(p.n, p.d),
  solution(p) {
    const v = this.value(p);
    return p.op === "×" ? R.mul(v, q(p.factor)) : R.div(v, q(p.factor));
  },
  start: () => Object.fromEntries(PLACES.map((p) => [p.key, 0])),
  controls: (p, s) =>
    PLACES.map((pl) => ({ key: pl.key, label: L(pl.en, pl.es), min: 0, max: 9, value: s[pl.key] })),
  set: (p, s, key, v) => ({ ...s, [key]: clamp(v, 0, 9) }),
  prompt: (p) => {
    const v = fmtDec(q(p.n, p.d));
    return L(
      `Build ${v} with place-value blocks. Then find ${v} ${p.op} ${p.factor}.`,
      `Construye ${v} con bloques de valor posicional. Luego halla ${v} ${p.op} ${p.factor}.`,
    );
  },
  predict: L(
    "Will the answer be greater or less than the number you start with? About how much?",
    "¿La respuesta será mayor o menor que el número inicial? ¿Más o menos cuánto?",
  ),
  check(p, s, response) {
    const t = typedValue(response);
    if (!t) return wrong("unreadable");
    const ans = this.solution(p);
    if (R.eq(t, ans)) return right();
    const v = this.value(p);
    const f = q(p.factor);
    if (R.eq(t, v)) return wrong("append-zero");
    if (R.eq(t, p.op === "×" ? R.div(v, f) : R.mul(v, f))) return wrong("wrong-direction");
    if (R.eq(t, R.mul(ans, q(10))) || R.eq(t, R.div(ans, q(10)))) return wrong("one-place-off");
    return wrong();
  },
  explain(p, s, lang) {
    const used = PLACES.filter((pl) => s[pl.key] > 0).map(
      (pl) => `${s[pl.key]} ${lang === "es" ? pl.es : pl.en}`,
    );
    const total = fmtDec(builtValue(s));
    if (!used.length)
      return say(
        L("No blocks yet. The model shows 0.", "Aún no hay bloques. El modelo muestra 0."),
        lang,
      );
    return lang === "es"
      ? `Tienes ${used.join(", ")}. Eso vale ${total}.`
      : `You have ${used.join(", ")}. That is ${total}.`;
  },
  builtValue,
  places: PLACES,
  feedback: {
    "append-zero": L(
      "That is the same number. Writing a zero at the end of a decimal does not change its value. Multiplying by 10 moves every digit one place.",
      "Es el mismo número. Escribir un cero al final de un decimal no cambia su valor. Multiplicar por 10 mueve cada dígito un lugar.",
    ),
    "wrong-direction": L(
      "Check the direction. Multiplying by 10 or 100 makes a number greater; dividing makes it less.",
      "Revisa la dirección. Multiplicar por 10 o 100 hace un número mayor; dividir lo hace menor.",
    ),
    "one-place-off": L(
      "Close. Count the places again: 10 moves digits one place, 100 moves them two places.",
      "Casi. Cuenta los lugares otra vez: 10 mueve los dígitos un lugar y 100 los mueve dos lugares.",
    ),
  },
  hints: [
    L(
      "Build the number first. Then move each block to the place 10 or 100 times as big (or small).",
      "Primero construye el número. Luego mueve cada bloque al lugar 10 o 100 veces mayor (o menor).",
    ),
    L(
      "Each place is 10 times the place to its right.",
      "Cada lugar vale 10 veces el lugar a su derecha.",
    ),
  ],
  frame: L(
    "When I ___ by ___, each digit moves ___ because ___.",
    "Cuando ___ entre/por ___, cada dígito se mueve ___ porque ___.",
  ),
};

// ── 2. Fraction × and ÷ (area model and strip model) ───────────────────────
export const fractionOps = {
  id: "fraction-ops",
  grade: 6,
  title: L("Fraction multiplication and division", "Multiplicación y división de fracciones"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    if (r.next() < 0.5) {
      const b = r.int(2, 6);
      const d = r.int(2, 6);
      return { seed, op: "×", a: r.int(1, b - 1), b, c: r.int(1, d - 1), d };
    }
    const d = r.pick([2, 3, 4, 6]);
    const b = r.pick([1, 2, 3, 4, 6].filter((x) => (d % x === 0 || x % d === 0) && x <= 6));
    const c = r.int(1, d - 1);
    const a = r.int(1, 2 * b);
    return { seed, op: "÷", a, b, c, d };
  },
  solution: (p) =>
    p.op === "×" ? R.mul(q(p.a, p.b), q(p.c, p.d)) : R.div(q(p.a, p.b), q(p.c, p.d)),
  start: (p) =>
    p.op === "×" ? { cols: 1, colsShaded: 0, rows: 1, rowsShaded: 0 } : { cut: 1, group: 1 },
  controls(p, s) {
    if (p.op === "×")
      return [
        { key: "cols", label: L("Columns", "Columnas"), min: 1, max: 8, value: s.cols },
        {
          key: "colsShaded",
          label: L("Columns shaded", "Columnas sombreadas"),
          min: 0,
          max: s.cols,
          value: s.colsShaded,
        },
        { key: "rows", label: L("Rows", "Filas"), min: 1, max: 8, value: s.rows },
        {
          key: "rowsShaded",
          label: L("Rows shaded", "Filas sombreadas"),
          min: 0,
          max: s.rows,
          value: s.rowsShaded,
        },
      ];
    return [
      {
        key: "cut",
        label: L("Pieces in each whole", "Partes en cada entero"),
        min: 1,
        max: 12,
        value: s.cut,
      },
      {
        key: "group",
        label: L("Pieces in one group", "Partes en un grupo"),
        min: 1,
        max: 12,
        value: s.group,
      },
    ];
  },
  set(p, s, key, v) {
    const n = { ...s, [key]: clamp(v, 0, 12) };
    if (p.op === "×") {
      n.cols = clamp(n.cols, 1, 8);
      n.rows = clamp(n.rows, 1, 8);
      n.colsShaded = clamp(n.colsShaded, 0, n.cols);
      n.rowsShaded = clamp(n.rowsShaded, 0, n.rows);
    } else {
      n.cut = clamp(n.cut, 1, 12);
      n.group = clamp(n.group, 1, 12);
    }
    return n;
  },
  prompt: (p) =>
    p.op === "×"
      ? L(
          `Use the area model to find ${p.a}/${p.b} × ${p.c}/${p.d}.`,
          `Usa el modelo de área para hallar ${p.a}/${p.b} × ${p.c}/${p.d}.`,
        )
      : L(
          `How many groups of ${p.c}/${p.d} are in ${fmt(q(p.a, p.b))}? Find ${fmt(q(p.a, p.b))} ÷ ${p.c}/${p.d}.`,
          `¿Cuántos grupos de ${p.c}/${p.d} hay en ${fmt(q(p.a, p.b))}? Halla ${fmt(q(p.a, p.b))} ÷ ${p.c}/${p.d}.`,
        ),
  predict: L(
    "Will the answer be greater than or less than the first number? Why?",
    "¿La respuesta será mayor o menor que el primer número? ¿Por qué?",
  ),
  check(p, s, response) {
    const t = typedValue(response);
    if (!t) return wrong("unreadable");
    const ans = this.solution(p);
    if (R.eq(t, ans)) return right();
    const x = q(p.a, p.b);
    const y = q(p.c, p.d);
    if (p.op === "×") {
      if (R.eq(t, q(p.a + p.c, p.b + p.d))) return wrong("add-across");
      if (R.eq(t, R.div(x, y)) || R.eq(t, R.div(y, x))) return wrong("divided");
      if (R.cmp(t, x) >= 0 && R.cmp(t, y) >= 0) return wrong("product-bigger");
      return wrong();
    }
    if (R.eq(t, R.mul(x, y))) return wrong("multiplied");
    if (R.eq(t, R.div(y, x))) return wrong("flipped");
    return wrong();
  },
  explain(p, s, lang) {
    if (p.op === "×") {
      const total = s.cols * s.rows;
      const both = s.colsShaded * s.rowsShaded;
      return lang === "es"
        ? `Columnas: ${s.cols}. Filas: ${s.rows}. Eso da ${total} partes iguales. Sombreado: ${s.colsShaded} de las columnas y ${s.rowsShaded} de las filas. La parte donde se cruzan es ${both} de ${total} partes, o sea ${both}/${total}.`
        : `Columns: ${s.cols}. Rows: ${s.rows}. That makes ${total} equal parts. Shaded: ${s.colsShaded} of the columns and ${s.rowsShaded} of the rows. The overlap is ${both} of ${total} parts, which is ${both}/${total}.`;
    }
    const pieces = R.mul(q(p.a, p.b), q(s.cut));
    const groups = R.div(pieces, q(s.group));
    const pieceText = fmt(pieces);
    return lang === "es"
      ? `Cada entero tiene ${s.cut} partes. ${fmt(q(p.a, p.b))} son ${pieceText} partes. En grupos de ${s.group} partes hay ${fmt(groups)} grupos.`
      : `Each whole has ${s.cut} pieces. ${fmt(q(p.a, p.b))} is ${pieceText} pieces. In groups of ${s.group} pieces there are ${fmt(groups)} groups.`;
  },
  feedback: {
    "add-across": L(
      "It looks like the tops and bottoms were added. Multiplying fractions finds a part of a part; look at the overlap in the square.",
      "Parece que sumaste los numeradores y los denominadores. Multiplicar fracciones halla una parte de una parte; mira dónde se cruzan en el cuadrado.",
    ),
    divided: L(
      "That is a quotient, not a product. Shade one fraction as columns and the other as rows.",
      "Eso es un cociente, no un producto. Sombrea una fracción en columnas y la otra en filas.",
    ),
    "product-bigger": L(
      "When you multiply by a fraction less than 1, the product is less than the other factor. Your answer is too big.",
      "Cuando multiplicas por una fracción menor que 1, el producto es menor que el otro factor. Tu respuesta es demasiado grande.",
    ),
    multiplied: L(
      "That is the product. Division asks how many groups of the second number fit in the first.",
      "Ese es el producto. La división pregunta cuántos grupos del segundo número caben en el primero.",
    ),
    flipped: L(
      "The order is switched. Count how many groups of the divisor fit in the dividend, not the other way.",
      "El orden está al revés. Cuenta cuántos grupos del divisor caben en el dividendo, no al revés.",
    ),
  },
  hints: [
    L(
      "Cut the model so both fractions use the same size pieces.",
      "Corta el modelo para que las dos fracciones usen partes del mismo tamaño.",
    ),
    L(
      "Count the pieces you need, then write the fraction or the number of groups.",
      "Cuenta las partes que necesitas y escribe la fracción o el número de grupos.",
    ),
  ],
  frame: L(
    "The model shows ___ parts out of ___, so the answer is ___.",
    "El modelo muestra ___ partes de ___, así que la respuesta es ___.",
  ),
};

// ── 3. Ratio table ───────────────────────────────────────────────────────
const CONTEXTS = [
  { a: L("cups of flour", "tazas de harina"), b: L("cups of milk", "tazas de leche") },
  { a: L("red beads", "cuentas rojas"), b: L("blue beads", "cuentas azules") },
  { a: L("laps", "vueltas"), b: L("minutes", "minutos") },
];
export const ratioTable = {
  id: "ratio-table",
  grade: 6,
  title: L("Ratio table", "Tabla de razones"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const a = r.int(2, 7);
    let b = r.int(2, 9);
    if (b === a) b += 1;
    return { seed, a, b, k: r.int(3, 9), ctx: r.int(0, CONTEXTS.length - 1) };
  },
  solution: (p) => q(p.b * p.k),
  start: () => ({ scale: 1 }),
  controls: (p, s) => [
    {
      key: "scale",
      label: L("Multiply both by", "Multiplica ambos por"),
      min: 1,
      max: 12,
      value: s.scale,
    },
  ],
  set: (p, s, key, v) => ({ ...s, scale: clamp(v, 1, 12) }),
  prompt(p) {
    const c = CONTEXTS[p.ctx];
    return L(
      `A recipe uses ${p.a} ${c.a.en} for every ${p.b} ${c.b.en}. How many ${c.b.en} go with ${p.a * p.k} ${c.a.en}?`,
      `Una receta usa ${p.a} ${c.a.es} por cada ${p.b} ${c.b.es}. ¿Cuántas ${c.b.es} van con ${p.a * p.k} ${c.a.es}?`,
    );
  },
  predict: L(
    "Will the answer be more or less than the starting amount? About how many times as much?",
    "¿La respuesta será más o menos que la cantidad inicial? ¿Más o menos cuántas veces?",
  ),
  check(p, s, response) {
    const t = typedValue(response);
    if (!t) return wrong("unreadable");
    if (R.eq(t, this.solution(p))) return right();
    if (R.eq(t, q(p.b + p.a * p.k - p.a))) return wrong("additive");
    if (R.eq(t, R.div(q(p.a * p.k * p.a), q(p.b)))) return wrong("inverted");
    return wrong();
  },
  explain(p, s, lang) {
    const c = CONTEXTS[p.ctx];
    const cols = [1, s.scale]
      .filter((v, i, a) => a.indexOf(v) === i)
      .map((m) => `${p.a * m} : ${p.b * m}`);
    return lang === "es"
      ? `La tabla muestra ${c.a.es} : ${c.b.es} = ${cols.join(" y ")}. Las dos filas se multiplicaron por ${s.scale}.`
      : `The table shows ${c.a.en} : ${c.b.en} = ${cols.join(" and ")}. Both rows were multiplied by ${s.scale}.`;
  },
  contexts: CONTEXTS,
  feedback: {
    additive: L(
      "It looks like the same amount was added to both quantities. Equivalent ratios multiply both quantities by the same number.",
      "Parece que sumaste la misma cantidad a las dos. Las razones equivalentes multiplican las dos cantidades por el mismo número.",
    ),
    inverted: L(
      "Check which quantity goes with which. The ratio may be turned around.",
      "Revisa qué cantidad va con cuál. Es posible que la razón esté al revés.",
    ),
  },
  hints: [
    L(
      "What number times the first amount gives the new amount?",
      "¿Qué número por la primera cantidad da la nueva cantidad?",
    ),
    L(
      "Multiply the other quantity by that same number.",
      "Multiplica la otra cantidad por ese mismo número.",
    ),
  ],
  frame: L(
    "I multiplied both quantities by ___ because ___.",
    "Multipliqué las dos cantidades por ___ porque ___.",
  ),
};

// ── 4. Double number line ────────────────────────────────────────────────
export const doubleNumberLine = {
  id: "double-number-line",
  grade: 6,
  title: L("Double number line", "Recta numérica doble"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const a = r.int(2, 6);
    const u = r.int(2, 9);
    let c = r.int(2, 12);
    if (c === a) c += 1;
    return { seed, a, u, price: a * u, c };
  },
  solution: (p) => q(p.c * p.u),
  start: (p) => ({ parts: 1, count: p.a }),
  controls: (p, s) => [
    {
      key: "parts",
      label: L(`Split ${p.a} items into parts`, `Divide ${p.a} artículos en partes`),
      min: 1,
      max: p.a,
      value: s.parts,
    },
    {
      key: "count",
      label: L("Items to show", "Artículos a mostrar"),
      min: 1,
      max: 12,
      value: s.count,
    },
  ],
  set: (p, s, key, v) => ({ ...s, [key]: key === "parts" ? clamp(v, 1, p.a) : clamp(v, 1, 12) }),
  prompt: (p) =>
    L(
      `${p.a} notebooks cost $${p.price}. How much do ${p.c} notebooks cost?`,
      `${p.a} cuadernos cuestan $${p.price}. ¿Cuánto cuestan ${p.c} cuadernos?`,
    ),
  predict: L(
    "Will the cost be more or less than the price you see now? Estimate first.",
    "¿El costo será más o menos de lo que ves ahora? Estima primero.",
  ),
  marks(p, s) {
    const step = q(p.a, s.parts);
    const out = [];
    for (let i = 0; i <= 24; i += 1) {
      const items = R.mul(step, q(i));
      if (R.cmp(items, q(Math.max(s.count, p.a))) > 0) break;
      out.push({ items, cost: R.mul(items, q(p.u)) });
    }
    return out;
  },
  check(p, s, response) {
    const t = typedValue(response);
    if (!t) return wrong("unreadable");
    if (R.eq(t, this.solution(p))) return right();
    if (R.eq(t, q(p.price + p.c - p.a))) return wrong("additive");
    if (R.eq(t, q(p.price * p.c))) return wrong("whole-price");
    return wrong();
  },
  explain(p, s, lang) {
    const m = this.marks(p, s);
    const pairs = m.slice(1, 7).map((x) => `${fmt(x.items)} → $${fmtDec(x.cost)}`);
    return lang === "es"
      ? `Cada marca es ${fmt(q(p.a, s.parts))} cuadernos. Pares: ${pairs.join("; ")}.`
      : `Each mark is ${fmt(q(p.a, s.parts))} notebooks. Pairs: ${pairs.join("; ")}.`;
  },
  feedback: {
    additive: L(
      "It looks like the cost went up by the same number as the items. On a double number line both lines grow by multiplying.",
      "Parece que el costo subió lo mismo que los artículos. En una recta doble, las dos rectas crecen multiplicando.",
    ),
    "whole-price": L(
      "That multiplies by the price of the whole group, not the price of one item.",
      "Eso multiplica por el precio de todo el grupo, no por el precio de un artículo.",
    ),
  },
  hints: [
    L(
      "Split the first group into single items. What does one cost?",
      "Divide el primer grupo en artículos sueltos. ¿Cuánto cuesta uno?",
    ),
    L(
      "Count marks up to the number of items you need.",
      "Cuenta marcas hasta el número de artículos que necesitas.",
    ),
  ],
  frame: L(
    "One item costs ___, so ___ items cost ___.",
    "Un artículo cuesta ___, así que ___ artículos cuestan ___.",
  ),
};

// ── 5. Tape diagram ──────────────────────────────────────────────────────
export const tapeDiagram = {
  id: "tape-diagram",
  grade: 6,
  title: L("Tape diagram", "Diagrama de cinta"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const a = r.int(1, 5);
    let b = r.int(1, 5);
    if (b === a) b = (b % 5) + 1;
    const u = r.int(2, 9);
    return { seed, a, b, u, total: (a + b) * u };
  },
  solution: (p) => q(p.b * p.u),
  start: () => ({ aUnits: 1, bUnits: 1, unit: 1 }),
  controls: (p, s) => [
    { key: "aUnits", label: L("Red units", "Unidades rojas"), min: 1, max: 6, value: s.aUnits },
    { key: "bUnits", label: L("Blue units", "Unidades azules"), min: 1, max: 6, value: s.bUnits },
    {
      key: "unit",
      label: L("Value of one unit", "Valor de una unidad"),
      min: 1,
      max: 12,
      value: s.unit,
    },
  ],
  set: (p, s, key, v) => ({ ...s, [key]: key === "unit" ? clamp(v, 1, 12) : clamp(v, 1, 6) }),
  prompt: (p) =>
    L(
      `The ratio of red to blue marbles is ${p.a} : ${p.b}. There are ${p.total} marbles in all. How many are blue?`,
      `La razón de canicas rojas a azules es ${p.a} : ${p.b}. Hay ${p.total} canicas en total. ¿Cuántas son azules?`,
    ),
  predict: L(
    "Will there be more blue or more red marbles? How do you know?",
    "¿Habrá más canicas azules o rojas? ¿Cómo lo sabes?",
  ),
  check(p, s, response) {
    const t = typedValue(response);
    if (!t) return wrong("unreadable");
    if (R.eq(t, this.solution(p))) return right();
    if (R.eq(t, q(p.u))) return wrong("unit-value");
    if (R.eq(t, q(p.a * p.u))) return wrong("other-part");
    if (R.eq(t, R.div(q(p.total), q(p.b)))) return wrong("one-part");
    return wrong();
  },
  explain: (p, s, lang) => {
    const tot = (s.aUnits + s.bUnits) * s.unit;
    return lang === "es"
      ? `Cinta roja: ${s.aUnits} unidades. Cinta azul: ${s.bUnits} unidades. Cada unidad vale ${s.unit}. Total: ${tot}.`
      : `Red tape: ${s.aUnits} units. Blue tape: ${s.bUnits} units. Each unit is ${s.unit}. Total: ${tot}.`;
  },
  feedback: {
    "unit-value": L(
      "That is the value of one unit. The question asks for all of the blue units.",
      "Ese es el valor de una unidad. La pregunta pide todas las unidades azules.",
    ),
    "other-part": L(
      "That is the red amount. Check which tape the question asks about.",
      "Esa es la cantidad roja. Revisa de qué cinta pregunta.",
    ),
    "one-part": L(
      "The total was split by only one part of the ratio. The total is shared by all the units of both tapes.",
      "Dividiste el total entre una sola parte de la razón. El total se reparte entre todas las unidades de las dos cintas.",
    ),
  },
  hints: [
    L(
      "Make the tapes match the ratio. How many units are there in all?",
      "Haz que las cintas coincidan con la razón. ¿Cuántas unidades hay en total?",
    ),
    L(
      "Change the unit value until the total matches.",
      "Cambia el valor de la unidad hasta que el total coincida.",
    ),
  ],
  frame: L(
    "There are ___ units in all, each worth ___, so blue is ___.",
    "Hay ___ unidades en total, cada una vale ___, así que azul es ___.",
  ),
};

// ── 6. 10 × 10 percent grid ──────────────────────────────────────────────
export const percentGrid = {
  id: "percent-grid",
  grade: 6,
  title: L("Percent grid", "Cuadrícula de porcentajes"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    return { seed, p: 5 * r.int(1, 19), whole: 20 * r.int(1, 10) };
  },
  solution: (p) => R.div(q(p.p * p.whole), q(100)),
  start: () => ({ shaded: 0 }),
  set: (p, s, key, v) => ({ ...s, shaded: clamp(v, 0, 100) }),
  controls: (p, s) => [
    {
      key: "shaded",
      label: L("Squares shaded", "Cuadros sombreados"),
      min: 0,
      max: 100,
      value: s.shaded,
    },
  ],
  prompt: (p) =>
    L(
      `Shade ${p.p}% of the grid. The whole grid stands for ${p.whole}. What is ${p.p}% of ${p.whole}?`,
      `Sombrea el ${p.p}% de la cuadrícula. Toda la cuadrícula representa ${p.whole}. ¿Cuánto es el ${p.p}% de ${p.whole}?`,
    ),
  predict: L(
    "Is the answer more or less than half of the whole?",
    "¿La respuesta es más o menos que la mitad del total?",
  ),
  check(p, s, response) {
    const t = typedValue(response);
    if (!t) return wrong("unreadable");
    const ans = this.solution(p);
    if (R.eq(t, ans)) return right();
    if (R.eq(t, q(p.p))) return wrong("percent-as-amount");
    if (R.eq(t, R.sub(q(p.whole), ans))) return wrong("complement");
    return wrong();
  },
  explain: (p, s, lang) => {
    const worth = R.div(q(p.whole), q(100));
    const val = R.mul(worth, q(s.shaded));
    return lang === "es"
      ? `${s.shaded} de 100 cuadros sombreados: ${s.shaded}%. Cada cuadro vale ${fmtDec(worth)}, así que lo sombreado vale ${fmtDec(val)}.`
      : `${s.shaded} of 100 squares shaded: ${s.shaded}%. Each square is worth ${fmtDec(worth)}, so the shaded part is worth ${fmtDec(val)}.`;
  },
  feedback: {
    "percent-as-amount": L(
      "That is the percent, not the amount. The whole grid is worth more than 100 here, so each square is worth something else.",
      "Ese es el porcentaje, no la cantidad. Aquí toda la cuadrícula vale otra cosa, así que cada cuadro vale otro número.",
    ),
    complement: L(
      "That is the unshaded part. The question asks about the shaded part.",
      "Esa es la parte sin sombrear. La pregunta es sobre la parte sombreada.",
    ),
  },
  hints: [
    L(
      "The grid has 100 squares. What is one square worth?",
      "La cuadrícula tiene 100 cuadros. ¿Cuánto vale un cuadro?",
    ),
    L(
      "Multiply the value of one square by the squares you shaded.",
      "Multiplica el valor de un cuadro por los cuadros que sombreaste.",
    ),
  ],
  frame: L(
    "Each square is worth ___, and I shaded ___ squares, so ___.",
    "Cada cuadro vale ___ y sombreé ___ cuadros, así que ___.",
  ),
};

// ── 7. Unit rate: better buy ─────────────────────────────────────────────
export const unitRate = {
  id: "unit-rate",
  grade: 6,
  title: L("Better buy", "La mejor compra"),
  answer: "choice",
  generate(seed) {
    const r = rng(seed);
    const na = r.int(2, 8);
    let nb = r.int(2, 8);
    if (nb === na) nb = na === 8 ? 3 : na + 1;
    const ua = r.int(3, 12);
    let ub = r.int(3, 12);
    if (ub === ua) ub = ua === 12 ? 5 : ua + 1;
    return { seed, na, nb, ua, ub };
  },
  // Unit prices are in quarters of a dollar, so every total is exact money.
  price: (n, u) => R.mul(q(n), q(u, 4)),
  solution: (p) => (p.ua < p.ub ? "A" : "B"),
  choices: () => [
    { value: "A", label: L("Store A", "Tienda A") },
    { value: "B", label: L("Store B", "Tienda B") },
  ],
  start: () => ({ items: 1 }),
  controls: (p, s) => [
    {
      key: "items",
      label: L("Compare the cost of this many items", "Compara el costo de esta cantidad"),
      min: 1,
      max: 24,
      value: s.items,
    },
  ],
  set: (p, s, key, v) => ({ items: clamp(v, 1, 24) }),
  prompt(p) {
    const a = fmtDec(this.price(p.na, p.ua));
    const b = fmtDec(this.price(p.nb, p.ub));
    return L(
      `Store A sells ${p.na} pens for $${a}. Store B sells ${p.nb} pens for $${b}. Which is the better buy?`,
      `La tienda A vende ${p.na} bolígrafos por $${a}. La tienda B vende ${p.nb} bolígrafos por $${b}. ¿Cuál es la mejor compra?`,
    );
  },
  predict: L(
    "Which store do you think is cheaper per pen? Why?",
    "¿Qué tienda crees que es más barata por bolígrafo? ¿Por qué?",
  ),
  check(p, s, response) {
    const pick = String(response || "")
      .trim()
      .toUpperCase();
    if (pick !== "A" && pick !== "B") return wrong("unreadable");
    if (pick === this.solution(p)) return right();
    const mine = pick === "A" ? this.price(p.na, p.ua) : this.price(p.nb, p.ub);
    const other = pick === "A" ? this.price(p.nb, p.ub) : this.price(p.na, p.ua);
    if (R.cmp(mine, other) < 0) return wrong("total-price");
    const myItems = pick === "A" ? p.na : p.nb;
    if (myItems > (pick === "A" ? p.nb : p.na)) return wrong("more-items");
    return wrong();
  },
  explain(p, s, lang) {
    const a = fmtDec(R.mul(q(s.items), q(p.ua, 4)));
    const b = fmtDec(R.mul(q(s.items), q(p.ub, 4)));
    return lang === "es"
      ? `Al mismo precio por bolígrafo, ${s.items} bolígrafos cuestan $${a} en la tienda A y $${b} en la tienda B.`
      : `At each store's price per pen, ${s.items} pens cost $${a} at Store A and $${b} at Store B.`;
  },
  feedback: {
    "total-price": L(
      "That store has the lower total, but it also sells fewer pens. Compare the price of the same number of pens.",
      "Esa tienda tiene el total más bajo, pero vende menos bolígrafos. Compara el precio de la misma cantidad.",
    ),
    "more-items": L(
      "More pens in a pack does not always mean a better deal. Compare the cost of one pen.",
      "Más bolígrafos en un paquete no siempre es mejor. Compara el costo de un bolígrafo.",
    ),
  },
  hints: [
    L(
      "Set the slider to 1 pen. Which store charges less?",
      "Pon el control en 1 bolígrafo. ¿Qué tienda cobra menos?",
    ),
    L(
      "Divide each total by its number of pens.",
      "Divide cada total entre su número de bolígrafos.",
    ),
  ],
  frame: L(
    "One pen costs ___ at A and ___ at B, so ___ is the better buy.",
    "Un bolígrafo cuesta ___ en A y ___ en B, así que ___ es la mejor compra.",
  ),
};

// ── 8. Signed numbers on a number line ───────────────────────────────────
export const signedNumbers = {
  id: "signed-numbers",
  grade: 7,
  title: L("Adding and subtracting integers", "Sumar y restar enteros"),
  answer: "state",
  generate(seed) {
    const r = rng(seed);
    const a = r.int(-9, 9);
    const op = r.pick(["+", "−"]);
    const b = r.sign() * r.int(1, 9);
    return { seed, a, op, b };
  },
  solution: (p) => (p.op === "+" ? p.a + p.b : p.a - p.b),
  start: (p) => ({ pos: p.a }),
  controls: (p, s) => [
    {
      key: "pos",
      label: L("Marker position", "Posición del marcador"),
      min: -20,
      max: 20,
      value: s.pos,
    },
  ],
  set: (p, s, key, v) => ({ pos: clamp(v, -20, 20) }),
  prompt: (p) => {
    const b = p.b < 0 ? `(−${-p.b})` : String(p.b);
    const a = p.a < 0 ? `−${-p.a}` : String(p.a);
    return L(
      `Start at ${a}. Move the marker to show ${a} ${p.op} ${b}.`,
      `Empieza en ${a}. Mueve el marcador para mostrar ${a} ${p.op} ${b}.`,
    );
  },
  predict: L(
    "Will you move right or left? How far?",
    "¿Te moverás a la derecha o a la izquierda? ¿Cuánto?",
  ),
  check(p, s) {
    const ans = this.solution(p);
    if (s.pos === ans) return right();
    const eff = p.op === "+" ? p.b : -p.b;
    if (s.pos === p.a - eff)
      return wrong(p.op === "−" && p.b < 0 ? "minus-negative" : "wrong-direction");
    if (s.pos === -ans) return wrong("sign");
    if (s.pos === p.a) return wrong("no-move");
    return wrong();
  },
  explain(p, s, lang) {
    const moved = s.pos - p.a;
    const dir = moved > 0 ? L("right", "a la derecha") : L("left", "a la izquierda");
    if (moved === 0)
      return say(
        L(`The marker is at ${p.a}, the start.`, `El marcador está en ${p.a}, el inicio.`),
        lang,
      );
    return lang === "es"
      ? `El marcador empezó en ${p.a} y se movió ${Math.abs(moved)} ${dir.es}. Ahora está en ${s.pos}.`
      : `The marker started at ${p.a} and moved ${Math.abs(moved)} ${dir.en}. It is now at ${s.pos}.`;
  },
  feedback: {
    "minus-negative": L(
      "Subtracting a negative number moves the other way from subtracting a positive one. Think: taking away a debt.",
      "Restar un número negativo te mueve al revés que restar uno positivo. Piensa: quitar una deuda.",
    ),
    "wrong-direction": L(
      "You moved the right distance in the wrong direction.",
      "Te moviste la distancia correcta en la dirección equivocada.",
    ),
    sign: L(
      "The distance from 0 is right, but check which side of 0 you should be on.",
      "La distancia desde 0 es correcta, pero revisa de qué lado de 0 debes estar.",
    ),
    "no-move": L(
      "The marker is still at the start. Move it.",
      "El marcador sigue en el inicio. Muévelo.",
    ),
  },
  hints: [
    L(
      "Adding a positive moves right. Adding a negative moves left.",
      "Sumar un positivo mueve a la derecha. Sumar un negativo mueve a la izquierda.",
    ),
    L("Subtracting is adding the opposite.", "Restar es sumar el opuesto."),
  ],
  frame: L(
    "I started at ___ and moved ___ units to the ___, so I landed on ___.",
    "Empecé en ___ y me moví ___ unidades a la ___, así que llegué a ___.",
  ),
};

export const generalFeedback = GENERAL;
