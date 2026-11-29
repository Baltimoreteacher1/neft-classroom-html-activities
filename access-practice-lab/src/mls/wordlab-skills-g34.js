// Word Problem Lab: problem kinds for grades 3 and 4 (names start with g34_). See wordlab-kit.js for the spec and marks.
import {
  BUYABLE,
  C,
  cap,
  cuantos,
  fr,
  gcd,
  los,
  N,
  names,
  NOUNS,
  Q,
  U,
  usd,
} from "./wordlab-kit.js";

const T = (nn) => ({ en: nn.en.many, es: nn.es.many });
const YESNO = [
  { en: "Yes", es: "Sí" },
  { en: "No", es: "No" },
];
/** [en, es] texts + answer + solution + [gloss] + [plan] + model, as a spec. */
const mk = (t, answer, solution, gloss, plan, model, more = {}) => ({
  en: t[0],
  es: t[1],
  answer,
  solution,
  gloss,
  plan,
  model,
  ...more,
});
const ask = (nn) => cap(cuantos(nn));
const ART = NOUNS.filter((n) =>
  [
    "sticker",
    "flower",
    "apple",
    "cookie",
    "marble",
    "card",
    "button",
    "shell",
    "block",
    "seed",
  ].includes(n.en.one),
);
const WHOLES = [
  { en: "pizza", es: "pizza", g: "f" },
  { en: "sandwich", es: "sándwich", g: "m" },
  { en: "pan of cornbread", es: "pan de maíz", g: "m" },
  { en: "melon", es: "melón", g: "m" },
  { en: "granola bar", es: "barra de granola", g: "f" },
];
const otr = (g) => (g === "f" ? "otra" : "otro");
const the = (g) => (g === "f" ? "la" : "el");
const del = (g) => (g === "f" ? "de la" : "del");
const ind = (g) => (g === "f" ? "una" : "un");
const simp = (n, d) => {
  const v = fr(n, d);
  return v.d === 1 ? String(v.n) : `${v.n}/${v.d}`;
};
/** ", or 3/4" when a fraction can be written more simply (or is a whole number). */
const orSimple = (n, d, en = "or", es = "o") => {
  const s = simp(n, d);
  return s === `${n}/${d}` ? ["", ""] : [`, ${en} ${s}`, `, ${es} ${s}`];
};
const dstr = (cents) => String(Number((cents / 100).toFixed(2)));
const pad2 = (m) => String(m).padStart(2, "0");

// ------------------------------------------------------------------------------------------------ grade 3: arrays, properties
function g34_arrayTotal(r, P = {}) {
  const max = P.max ?? 10;
  const [A] = names(r, 1);
  const [nn] = r.sample(ART, 1);
  const rows = r.int(2, max);
  const per = r.int(2, max);
  const body =
    r.int(0, 1) === 0
      ? [
          `${A} arranges ${U(nn.en.many)} in ${N(rows)} rows. There are ${N(per)} ${nn.en.many} in ${C("each")} row.`,
          `${A} acomoda ${U(nn.es.many)} en ${N(rows)} filas. Hay ${N(per)} ${nn.es.many} en ${C("cada")} fila.`,
        ]
      : [
          `${A} makes an ${C("array")} of ${U(nn.en.many)} with ${N(rows)} rows and ${N(per)} columns.`,
          `${A} forma un ${C("arreglo")} de ${U(nn.es.many)} con ${N(rows)} filas y ${N(per)} columnas.`,
        ];
  return mk(
    [
      `${body[0]} ${Q(`How many ${U(nn.en.many)} are there ${C("in all")}?`)}`,
      `${body[1]} ${Q(`¿${ask(nn)} ${U(nn.es.many)} hay ${C("en total")}?`)}`,
    ],
    { kind: "number", value: rows * per, unit: T(nn) },
    { expr: `${rows}*${per}` },
    [`${A} lines up ${nn.en.many} in equal rows.`, `${A} alinea ${nn.es.many} en filas iguales.`],
    [
      "An array has equal rows, so multiply the number of rows by the number in each row.",
      "Un arreglo tiene filas iguales, así que multiplica el número de filas por la cantidad en cada fila.",
    ],
    "array",
  );
}

function g34_arrayMissing(r, P = {}) {
  const max = P.max ?? 10;
  const [A] = names(r, 1);
  const [nn] = r.sample(ART, 1);
  const rows = r.int(2, max);
  const per = r.int(2, max);
  const total = rows * per;
  const find = P.find ?? r.pick(["per", "rows"]);
  if (find === "per")
    return mk(
      [
        `${A} puts ${N(total)} ${U(nn.en.many)} in an array with ${N(rows)} rows. Every row has the same number. ${Q(`How many ${U(nn.en.many)} are in ${C("each")} row?`)}`,
        `${A} pone ${N(total)} ${U(nn.es.many)} en un arreglo con ${N(rows)} filas. Cada fila tiene la misma cantidad. ${Q(`¿${ask(nn)} ${U(nn.es.many)} hay en ${C("cada")} fila?`)}`,
      ],
      { kind: "number", value: per, unit: T(nn) },
      { expr: `${total}/${rows}` },
      [
        `${A} shares ${nn.en.many} into equal rows of an array.`,
        `${A} reparte ${nn.es.many} en filas iguales de un arreglo.`,
      ],
      [
        "You know the total and the number of rows, so divide the total by the number of rows.",
        "Conoces el total y el número de filas, así que divide el total entre el número de filas.",
      ],
      "array",
    );
  return mk(
    [
      `${A} puts ${N(total)} ${U(nn.en.many)} in an array. The array has ${N(per)} ${C("columns")}. ${Q(`How many ${U("rows")} are in the array?`)}`,
      `${A} pone ${N(total)} ${U(nn.es.many)} en un arreglo. El arreglo tiene ${N(per)} ${C("columnas")}. ${Q(`¿Cuántas ${U("filas")} hay en el arreglo?`)}`,
    ],
    { kind: "number", value: rows, unit: { en: "rows", es: "filas" } },
    { expr: `${total}/${per}` },
    [`${A} makes an array and counts its columns.`, `${A} forma un arreglo y cuenta sus columnas.`],
    [
      "You know the total and the number in each row, so divide the total by that number.",
      "Conoces el total y la cantidad en cada fila, así que divide el total entre esa cantidad.",
    ],
    "array",
  );
}

function g34_swapSame(r) {
  const [A, B] = names(r, 2);
  const [nn] = r.sample(ART, 1);
  const a = r.int(3, 9);
  const b = r.pick([2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
  const d = r.chance(0.5) ? a : a + r.pick([-1, 1]);
  return mk(
    [
      `${A} makes an array with ${N(a)} rows of ${N(b)} ${U(nn.en.many)}. ${B} makes an array with ${N(b)} rows of ${N(d)} ${nn.en.many}. ${Q(`Do the two arrays have the ${C("same")} number of ${U(nn.en.many)}?`)}`,
      `${A} forma un arreglo con ${N(a)} filas de ${N(b)} ${U(nn.es.many)}. ${B} forma un arreglo con ${N(b)} filas de ${N(d)} ${nn.es.many}. ${Q(`¿Tienen los dos arreglos la ${C("misma")} cantidad de ${U(nn.es.many)}?`)}`,
    ],
    { kind: "choice", options: YESNO, index: a === d ? 0 : 1 },
    { truth: `${a}*${b}==${b}*${d}` },
    [
      `Two friends build arrays and we compare them.`,
      `Dos amigos forman arreglos y los comparamos.`,
    ],
    [
      "Find the total of each array by multiplying its rows by the number in each row, then compare the totals.",
      "Halla el total de cada arreglo multiplicando sus filas por la cantidad en cada fila, y compara los totales.",
    ],
    "array",
    {
      work: [
        `${a} × ${b} = ${a * b} and ${b} × ${d} = ${b * d}`,
        `${a} × ${b} = ${a * b} y ${b} × ${d} = ${b * d}`,
      ],
    },
  );
}

function g34_swapTotal(r) {
  const [A, B] = names(r, 2);
  const [nn] = r.sample(ART, 1);
  const a = r.int(3, 9);
  const b = r.pick([2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
  return mk(
    [
      `${A} builds an array with ${N(a)} rows of ${N(b)} ${U(nn.en.many)}. Then ${B} turns the array on its side. Now there are ${N(b)} rows with ${N(a)} in ${C("each")} row. ${Q(`How many ${U(nn.en.many)} are in the array ${C("now")}?`)}`,
      `${A} forma un arreglo con ${N(a)} filas de ${N(b)} ${U(nn.es.many)}. Luego ${B} gira el arreglo de lado. Ahora hay ${N(b)} filas con ${N(a)} en ${C("cada")} fila. ${Q(`¿${ask(nn)} ${U(nn.es.many)} hay en el arreglo ${C("ahora")}?`)}`,
    ],
    { kind: "number", value: a * b, unit: T(nn) },
    { expr: `${a}*${b}` },
    [
      `An array of ${nn.en.many} is turned so its rows and columns trade places.`,
      `Un arreglo de ${nn.es.many} se gira y sus filas y columnas se intercambian.`,
    ],
    [
      "Turning an array does not add or remove anything. Multiply the rows by the number in each row in either order.",
      "Girar un arreglo no agrega ni quita nada. Multiplica las filas por la cantidad en cada fila, en cualquier orden.",
    ],
    "array",
  );
}

function g34_splitArray(r, P = {}) {
  const mode = P.mode ?? "rest";
  const [A] = names(r, 1);
  const [nn] = r.sample(ART, 1);
  const rows = r.int(3, 8);
  const per = r.int(6, 9);
  const c1 = r.int(2, per - 2);
  if (mode === "parts") {
    const left = r.int(2, 5);
    const right = r.int(2, 5);
    return mk(
      [
        `${A} sets ${U(nn.en.many)} on a tray with ${N(rows)} rows. The left side has ${N(left)} in ${C("each")} row. The right side has ${N(right)} in each row. ${Q(`How many ${U(nn.en.many)} are on the tray ${C("in all")}?`)}`,
        `${A} coloca ${U(nn.es.many)} en una bandeja con ${N(rows)} filas. El lado izquierdo tiene ${N(left)} en ${C("cada")} fila. El lado derecho tiene ${N(right)} en cada fila. ${Q(`¿${ask(nn)} ${U(nn.es.many)} hay en la bandeja ${C("en total")}?`)}`,
      ],
      { kind: "number", value: rows * (left + right), unit: T(nn) },
      { expr: `${rows}*${left}+${rows}*${right}` },
      [
        `A tray is made of two parts that have the same rows.`,
        `Una bandeja tiene dos partes con las mismas filas.`,
      ],
      [
        "Find the total of each part (rows times the number in each row), then add the two parts.",
        "Halla el total de cada parte (filas por la cantidad en cada fila) y suma las dos partes.",
      ],
      "array",
    );
  }
  return mk(
    [
      `${A} arranges ${N(rows)} rows of ${U(nn.en.many)} with ${N(per)} in ${C("each")} row. ${A} puts ${N(c1)} from each row in a red bag and ${C("the rest")} in a blue bag. ${Q(`How many ${U(nn.en.many)} go in the blue bag?`)}`,
      `${A} acomoda ${N(rows)} filas de ${U(nn.es.many)} con ${N(per)} en ${C("cada")} fila. ${A} pone ${N(c1)} de cada fila en una bolsa roja y ${C("el resto")} en una bolsa azul. ${Q(`¿${ask(nn)} ${U(nn.es.many)} van en la bolsa azul?`)}`,
    ],
    { kind: "number", value: rows * (per - c1), unit: T(nn) },
    { expr: `${rows}*(${per}-${c1})` },
    [
      `An array is split into two parts, one for each bag.`,
      `Un arreglo se divide en dos partes, una para cada bolsa.`,
    ],
    [
      "Find how many are left in each row, then multiply by the number of rows.",
      "Halla cuántos quedan en cada fila y multiplica por el número de filas.",
    ],
    "array",
  );
}

// ------------------------------------------------------------------------------------------------ grade 3: fractions
const FRAC_GLOSS = (A, w) => [
  `${A} cuts a ${w.en} into equal pieces.`,
  `${A} corta ${ind(w.g)} ${w.es} en partes iguales.`,
];
function g34_fracWhole(r, P = {}) {
  const mode = P.mode ?? "eaten";
  const [A] = names(r, 1);
  const w = r.pick(WHOLES);
  const d = mode === "unit" ? r.pick([3, 4, 5, 6, 8]) : r.pick([4, 5, 6, 8]);
  const n = r.int(2, d - 1);
  const first = [
    `${A} cuts a ${w.en} into ${N(d)} ${C("equal")} ${U("pieces")}.`,
    `${A} corta ${ind(w.g)} ${w.es} en ${N(d)} partes ${C("iguales")}.`,
  ];
  if (mode === "unit")
    return mk(
      [
        `${first[0]} Every piece is the same size. ${Q(`What fraction of the ${w.en} is ${C("one")} piece?`)}`,
        `${first[1]} Cada parte tiene el mismo tamaño. ${Q(`¿Qué fracción ${del(w.g)} ${w.es} es ${C("una")} parte?`)}`,
      ],
      { kind: "number", value: fr(1, d), show: `1/${d}` },
      { expr: `1/${d}` },
      FRAC_GLOSS(A, w),
      [
        "One piece of the equal pieces is a unit fraction. The bottom number tells how many equal pieces make the whole.",
        "Una de las partes iguales es una fracción unitaria. El número de abajo dice cuántas partes iguales forman el entero.",
      ],
      "fraction",
      {
        constants: [1],
        work: [
          `1 piece out of ${d} equal pieces is 1/${d}`,
          `1 parte de ${d} partes iguales es 1/${d}`,
        ],
      },
    );
  const left = mode === "left";
  const top = left ? d - n : n;
  return mk(
    [
      `${first[0]} ${A} eats ${N(n)} pieces. ${Q(left ? `What fraction of the ${w.en} is ${C("left")}?` : `What ${C("fraction")} of the ${w.en} does ${A} eat?`)}`,
      `${first[1]} ${A} come ${N(n)} partes. ${Q(left ? `¿Qué fracción ${del(w.g)} ${w.es} ${C("queda")}?` : `¿Qué ${C("fracción")} ${del(w.g)} ${w.es} come ${A}?`)}`,
    ],
    { kind: "number", value: fr(top, d), show: `${top}/${d}` },
    { expr: left ? `(${d}-${n})/${d}` : `${n}/${d}` },
    FRAC_GLOSS(A, w),
    left
      ? [
          "First find how many pieces are left. Then write that number over the number of equal pieces in the whole.",
          "Primero halla cuántas partes quedan. Luego escribe ese número sobre la cantidad de partes iguales del entero.",
        ]
      : [
          "The top number counts the pieces eaten. The bottom number counts all the equal pieces.",
          "El número de arriba cuenta las partes que se comen. El número de abajo cuenta todas las partes iguales.",
        ],
    "fraction",
    {
      work: left
        ? [
            `${d} − ${n} = ${d - n} pieces are left, so ${d - n}/${d}`,
            `${d} − ${n} = ${d - n} partes quedan, así que ${d - n}/${d}`,
          ]
        : [`${n} of ${d} equal pieces is ${n}/${d}`, `${n} de ${d} partes iguales es ${n}/${d}`],
    },
  );
}

// ------------------------------------------------------------------------------------------------ grade 3: number lines
function g34_lineMark(r) {
  const [A] = names(r, 1);
  const d = r.pick([3, 4, 5, 6, 8]);
  const n = r.int(2, d - 1);
  return mk(
    [
      `${A} draws a number line from zero to one. ${A} splits it into ${N(d)} ${C("equal")} parts and puts a dot ${N(n)} parts from zero. ${Q(`What ${C("fraction")} names the dot?`)}`,
      `${A} dibuja una recta numérica de cero a uno. ${A} la divide en ${N(d)} partes ${C("iguales")} y pone un punto a ${N(n)} partes de cero. ${Q(`¿Qué ${C("fracción")} representa el punto?`)}`,
    ],
    { kind: "number", value: fr(n, d), show: `${n}/${d}` },
    { expr: `${n}/${d}` },
    [
      `A number line from 0 to 1 is cut into equal parts and one point is marked.`,
      `Una recta numérica de 0 a 1 se divide en partes iguales y se marca un punto.`,
    ],
    [
      "The bottom number is how many equal parts make the whole line. The top number is how many parts the dot is from zero.",
      "El número de abajo es cuántas partes iguales forman toda la recta. El número de arriba es a cuántas partes de cero está el punto.",
    ],
    "numberline",
    { work: [`${n} parts out of ${d} is ${n}/${d}`, `${n} partes de ${d} es ${n}/${d}`] },
  );
}

function g34_lineJumps(r) {
  const [A] = names(r, 1);
  const d = r.pick([4, 5, 6, 8]);
  const n = r.int(2, d - 1);
  return mk(
    [
      `${A} hops along a number line from zero to one. ${C("Each")} hop is ${N(`1/${d}`)} long. ${Q(`What fraction names where ${A} is after ${N(n)} ${C("hops")}?`)}`,
      `${A} salta por una recta numérica de cero a uno. ${C("Cada")} salto mide ${N(`1/${d}`)}. ${Q(`¿Qué fracción indica dónde está ${A} después de ${N(n)} ${C("saltos")}?`)}`,
    ],
    { kind: "number", value: fr(n, d), show: `${n}/${d}` },
    { expr: `${n}*(1/${d})` },
    [
      `${A} makes equal jumps along a number line.`,
      `${A} da saltos iguales por una recta numérica.`,
    ],
    [
      "Each hop is one equal part, so count the hops: that many unit fractions make the fraction.",
      "Cada salto es una parte igual, así que cuenta los saltos: esa cantidad de fracciones unitarias forma la fracción.",
    ],
    "numberline",
    {
      work: [`${n} hops of 1/${d} is ${n}/${d}`, `${n} saltos de 1/${d} es ${n}/${d}`],
    },
  );
}

function g34_hopsToOne(r) {
  const [A] = names(r, 1);
  const d = r.pick([5, 6, 8, 10]);
  const n = r.int(2, d - 3);
  return mk(
    [
      `${A} is at ${N(`${n}/${d}`)} on a number line. ${A} wants to reach one. ${C("Each")} hop is ${N(`1/${d}`)} long. ${Q(`How many more ${U("hops")} does ${A} need?`)}`,
      `${A} está en ${N(`${n}/${d}`)} en una recta numérica. ${A} quiere llegar a uno. ${C("Cada")} salto mide ${N(`1/${d}`)}. ${Q(`¿Cuántos ${U("saltos")} más necesita ${A}?`)}`,
    ],
    { kind: "number", value: d - n, unit: { en: "hops", es: "saltos" } },
    { expr: `${d}-${n}` },
    [
      `${A} hops along a number line toward one.`,
      `${A} salta por una recta numérica hacia el uno.`,
    ],
    [
      "One whole is as many unit fractions as the bottom number. Subtract the hops already made from that.",
      "Un entero tiene tantas fracciones unitarias como dice el número de abajo. Réstale los saltos que ya se dieron.",
    ],
    "numberline",
    {
      work: [
        `${d}/${d} is one whole, so ${d} − ${n} = ${d - n} hops`,
        `${d}/${d} es un entero, así que ${d} − ${n} = ${d - n} saltos`,
      ],
    },
  );
}

function g34_compareSameDen(r, P = {}) {
  const [A, B] = names(r, 2);
  const d = r.pick([4, 5, 6, 8]);
  const [n1, n2] = r.sample(
    Array.from({ length: d - 1 }, (_, i) => i + 1),
    2,
  );
  const more = P.rule ? P.rule === "max" : r.chance(0.5);
  const f1 = N(`${n1}/${d}`);
  const f2 = N(`${n2}/${d}`);
  const walk = r.chance(0.5);
  const t = walk
    ? [
        `${A} walks ${f1} of a ${U("mile")}. ${B} walks ${f2} of a mile. ${Q(more ? `Who walks ${C("farther")}?` : `Who walks the ${C("shorter")} distance?`)}`,
        `${A} camina ${f1} de ${U("milla")}. ${B} camina ${f2} de milla. ${Q(more ? `¿Quién camina ${C("más lejos")}?` : `¿Quién camina la distancia ${C("menor")}?`)}`,
      ]
    : [
        `${A} pours ${f1} of a ${U("liter")} of water into a jug. ${B} pours ${f2} of a liter into a second jug. ${Q(`Who pours ${more ? C("more") : C("less")} water?`)}`,
        `${A} vierte ${f1} de ${U("litro")} de agua en una jarra. ${B} vierte ${f2} de litro en otra jarra. ${Q(`¿Quién vierte ${more ? C("más") : C("menos")} agua?`)}`,
      ];
  const bigger = n1 > n2 ? 0 : 1;
  return mk(
    t,
    {
      kind: "choice",
      options: [
        { en: A, es: A },
        { en: B, es: B },
      ],
      index: more ? bigger : 1 - bigger,
    },
    { pick: { values: [`${n1}/${d}`, `${n2}/${d}`], rule: more ? "max" : "min" } },
    [
      `Two people have fractions of the same whole.`,
      `Dos personas tienen fracciones del mismo entero.`,
    ],
    [
      "The bottom numbers are the same, so the pieces are the same size. Compare the top numbers.",
      "Los números de abajo son iguales, así que las partes tienen el mismo tamaño. Compara los números de arriba.",
    ],
    "numberline",
  );
}

// ------------------------------------------------------------------------------------------------ grade 3: fraction comparison
function g34_unitCompare(r) {
  const [A, B] = names(r, 2);
  const w = r.pick(WHOLES);
  const [d1, d2] = r.sample([2, 3, 4, 5, 6, 8], 2);
  const more = r.chance(0.5);
  return mk(
    [
      `${A} cuts a ${w.en} into ${N(d1)} ${C("equal")} pieces and takes ${N(1)} piece. ${B} cuts another ${w.en} of the same size into ${N(d2)} equal pieces and takes ${N(1)} piece. ${Q(`Who has ${more ? C("more") : C("less")} of the ${w.en}?`)}`,
      `${A} corta ${ind(w.g)} ${w.es} en ${N(d1)} partes ${C("iguales")} y toma ${N(1)} parte. ${B} corta ${otr(w.g)} ${w.es} del mismo tamaño en ${N(d2)} partes iguales y toma ${N(1)} parte. ${Q(`¿Quién tiene ${more ? C("más") : C("menos")} ${del(w.g)} ${w.es}?`)}`,
    ],
    {
      kind: "choice",
      options: [
        { en: A, es: A },
        { en: B, es: B },
      ],
      index: (d1 < d2) === more ? 0 : 1,
    },
    { pick: { values: [`1/${d1}`, `1/${d2}`], rule: more ? "max" : "min" } },
    [
      `Two friends cut equal wholes into different numbers of equal pieces.`,
      `Dos amigos cortan enteros iguales en diferente cantidad de partes iguales.`,
    ],
    [
      "The more pieces a whole is cut into, the smaller each piece is. Compare the unit fractions.",
      "Mientras más partes iguales tiene un entero, más pequeña es cada parte. Compara las fracciones unitarias.",
    ],
    "fraction",
  );
}

// ------------------------------------------------------------------------------------------------ grade 3: area and perimeter
const MET = { en: "meters", es: "metros", sq: { en: "square meters", es: "metros cuadrados" } };
const FOOT = { en: "feet", es: "pies", sq: { en: "square feet", es: "pies cuadrados" } };
const SPACES = [
  { en: "garden", es: "jardín", g: "m", lo: 4, hi: 15, u: [MET, FOOT] },
  { en: "rug", es: "alfombra", g: "f", lo: 3, hi: 9, u: [FOOT, MET] },
  { en: "poster", es: "póster", g: "m", lo: 3, hi: 8, u: [FOOT] },
  { en: "table", es: "mesa", g: "f", lo: 3, hi: 9, u: [FOOT] },
  { en: "playground", es: "patio de juegos", g: "m", lo: 8, hi: 20, u: [MET] },
];
function rect(r) {
  const s = r.pick(SPACES);
  const u = r.pick(s.u);
  const l = r.int(s.lo, s.hi);
  let w = r.int(s.lo, s.hi);
  if (w === l) w = l === s.hi ? l - 1 : l + 1;
  return { s, u, l, w };
}
const intro = (A, s, u, l, w) => [
  `${A} has a rectangular ${s.en}. The ${s.en} is ${N(l)} ${U(u.en)} long and ${N(w)} ${u.en} wide.`,
  `${A} tiene ${ind(s.g)} ${s.es} rectangular. ${cap(the(s.g))} ${s.es} mide ${N(l)} ${U(u.es)} de largo y ${N(w)} ${u.es} de ancho.`,
];
function g34_area(r) {
  const [A] = names(r, 1);
  const { s, u, l, w } = rect(r);
  const t = intro(A, s, u, l, w);
  return mk(
    [
      `${t[0]} ${Q(`What is the ${C("area")} of the ${s.en}?`)}`,
      `${t[1]} ${Q(`¿Cuál es el ${C("área")} ${del(s.g)} ${s.es}?`)}`,
    ],
    { kind: "number", value: l * w, unit: u.sq },
    { expr: `${l}*${w}` },
    [`A rectangle covers a flat space.`, `Un rectángulo cubre un espacio plano.`],
    [
      "Area counts the square units that cover the shape. Multiply the length by the width.",
      "El área cuenta los cuadrados que cubren la figura. Multiplica el largo por el ancho.",
    ],
    "shape",
  );
}
function g34_perimeter(r) {
  const [A] = names(r, 1);
  const { s, u, l, w } = rect(r);
  const t = intro(A, s, u, l, w);
  return mk(
    [
      `${t[0]} ${Q(`What is the ${C("perimeter")} of the ${s.en}?`)}`,
      `${t[1]} ${Q(`¿Cuál es el ${C("perímetro")} ${del(s.g)} ${s.es}?`)}`,
    ],
    { kind: "number", value: 2 * (l + w), unit: u },
    { expr: `2*(${l}+${w})`, constants: [2] },
    [
      `A rectangle has two long sides and two short sides.`,
      `Un rectángulo tiene dos lados largos y dos lados cortos.`,
    ],
    [
      "Perimeter is the distance around. Add the length and the width, then double it.",
      "El perímetro es la distancia alrededor. Suma el largo y el ancho, y duplica el resultado.",
    ],
    "shape",
    { constants: [2] },
  );
}
function g34_sideMissing(r, P = {}) {
  const mode = P.mode ?? "area";
  const [A] = names(r, 1);
  const { s, u, l, w } = rect(r);
  const tail = (en, es) => [
    `${A} has a rectangular ${s.en} with ${en} The ${s.en} is ${N(l)} ${U(u.en)} long. ${Q(`How many ${U(u.en)} ${C("wide")} is the ${s.en}?`)}`,
    `${A} tiene ${ind(s.g)} ${s.es} rectangular con ${es} ${cap(the(s.g))} ${s.es} mide ${N(l)} ${U(u.es)} de largo. ${Q(`¿Cuántos ${U(u.es)} de ${C("ancho")} mide ${the(s.g)} ${s.es}?`)}`,
  ];
  if (mode === "perimeter")
    return mk(
      tail(
        `a ${C("perimeter")} of ${N(2 * (l + w))} ${U(u.en)}.`,
        `un ${C("perímetro")} de ${N(2 * (l + w))} ${U(u.es)}.`,
      ),
      { kind: "number", value: w, unit: u },
      { expr: `${2 * (l + w)}/2-${l}`, constants: [2] },
      [`A rectangle has two lengths and two widths.`, `Un rectángulo tiene dos largos y dos anchos.`],
      [
        "Half of the perimeter is one length plus one width. Subtract the length from that half.",
        "La mitad del perímetro es un largo más un ancho. Réstale el largo a esa mitad.",
      ],
      "shape",
      { constants: [2] },
    );
  return mk(
    tail(
      `an ${C("area")} of ${N(l * w)} ${U(u.sq.en)}.`,
      `un ${C("área")} de ${N(l * w)} ${U(u.sq.es)}.`,
    ),
    { kind: "number", value: w, unit: u },
    { expr: `${l * w}/${l}` },
    [`A rectangle has a known area and one known side.`, `Un rectángulo tiene un área conocida y un lado conocido.`],
    [
      "Area is length times width, so divide the area by the side you know.",
      "El área es largo por ancho, así que divide el área entre el lado que conoces.",
    ],
    "shape",
  );
}
function g34_lShape(r) {
  const [A] = names(r, 1);
  const u = r.pick([MET, FOOT]);
  const [l1, w1, l2, w2] = [r.int(4, 10), r.int(3, 8), r.int(3, 9), r.int(2, 7)];
  return mk(
    [
      `${A} builds a patio from two rectangles. One rectangle is ${N(l1)} ${U(u.en)} by ${N(w1)} ${u.en}. The other rectangle is ${N(l2)} ${u.en} by ${N(w2)} ${u.en}. ${Q(`What is the ${C("area")} of the whole patio?`)}`,
      `${A} construye un patio con dos rectángulos. Un rectángulo mide ${N(l1)} ${U(u.es)} por ${N(w1)} ${u.es}. El otro rectángulo mide ${N(l2)} ${u.es} por ${N(w2)} ${u.es}. ${Q(`¿Cuál es el ${C("área")} de todo el patio?`)}`,
    ],
    { kind: "number", value: l1 * w1 + l2 * w2, unit: u.sq },
    { expr: `${l1}*${w1}+${l2}*${w2}` },
    [`A patio is made of two rectangles joined together.`, `Un patio está hecho de dos rectángulos unidos.`],
    [
      "Find the area of each rectangle, then add the two areas.",
      "Halla el área de cada rectángulo y suma las dos áreas.",
    ],
    "shape",
  );
}

// ------------------------------------------------------------------------------------------------ grade 3: time, measurement, data
const ACTS = [
  { en: "piano practice", es: "práctica de piano" },
  { en: "art class", es: "clase de arte" },
  { en: "soccer practice", es: "práctica de fútbol" },
  { en: "swim class", es: "clase de natación" },
];
function g34_elapsed(r) {
  const [A] = names(r, 1);
  const act = r.pick(ACTS);
  const h1 = r.int(2, 5);
  const m1 = r.pick([0, 5, 10, 15, 20, 30, 40, 45, 50]);
  const mins = r.pick([25, 35, 40, 45, 50, 55, 65, 70, 75, 85]);
  const end = h1 * 60 + m1 + mins;
  const [h2, m2] = [Math.floor(end / 60), end % 60];
  return mk(
    [
      `${A} goes to ${act.en} after school. The ${act.en} starts at ${N(`${h1}:${pad2(m1)}`)} p.m. and ${C("ends")} at ${N(`${h2}:${pad2(m2)}`)} p.m. ${Q(`How many ${U("minutes")} does the ${act.en} ${C("last")}?`)}`,
      `${A} va a ${act.es} después de la escuela. La ${act.es} empieza a las ${N(`${h1}:${pad2(m1)}`)} p. m. y ${C("termina")} a las ${N(`${h2}:${pad2(m2)}`)} p. m. ${Q(`¿Cuántos ${U("minutos")} ${C("dura")} la ${act.es}?`)}`,
    ],
    { kind: "number", value: mins, unit: { en: "minutes", es: "minutos" } },
    { expr: `(${h2}*60+${m2})-(${h1}*60+${m1})`, constants: [60] },
    [`An activity has a start time and an end time.`, `Una actividad tiene una hora de inicio y una hora de fin.`],
    [
      "Find the time from the start to the end. Count up to the next hour, then add the rest of the minutes.",
      "Halla el tiempo desde el inicio hasta el fin. Cuenta hasta la siguiente hora y suma los minutos que faltan.",
    ],
    "clock",
    { constants: [60] },
  );
}
function g34_timeEnds(r) {
  const [A] = names(r, 1);
  const h1 = r.int(3, 8);
  const m1 = r.pick([0, 5, 10, 15, 20, 30, 40, 45, 50]);
  const mins = r.pick([20, 25, 35, 40, 45, 50, 55, 65, 70, 75]);
  const end = h1 * 60 + m1 + mins;
  const t1 = `${h1}:${pad2(m1)}`;
  return mk(
    [
      `${A} starts homework at ${N(t1)} p.m. The homework ${C("takes")} ${N(mins)} ${U("minutes")}. ${Q(`At what time does ${A} ${C("finish")}?`)}`,
      `${A} empieza la tarea a las ${N(t1)} p. m. La tarea ${C("toma")} ${N(mins)} ${U("minutos")}. ${Q(`¿A qué hora ${C("termina")} ${A}?`)}`,
    ],
    { kind: "time", value: `${Math.floor(end / 60)}:${pad2(end % 60)}` },
    { time: { start: t1, plus: mins } },
    [`${A} works for some minutes starting at a given time.`, `${A} trabaja unos minutos desde una hora dada.`],
    [
      "Add the minutes to the start time. Jump to the next hour first if you can, then add what is left.",
      "Suma los minutos a la hora de inicio. Salta primero hasta la siguiente hora si puedes y luego suma lo que falta.",
    ],
    "clock",
    {
      noExtra: true,
      work: [
        `${t1} plus ${mins} minutes is ${Math.floor(end / 60)}:${pad2(end % 60)}`,
        `${t1} más ${mins} minutos es ${Math.floor(end / 60)}:${pad2(end % 60)}`,
      ],
    },
  );
}
function g34_pictureGraph(r, P = {}) {
  const [A, B] = names(r, 2);
  const [nn] = r.sample(ART, 1);
  const s = r.pick([2, 5, 10]);
  const k2 = r.int(2, 6);
  const k1 = P.ask === "more" ? k2 + r.int(1, 4) : r.int(3, 9);
  const key = [
    `A picture graph shows how many ${nn.en.many} each student collects. ${C("Each")} picture stands for ${N(s)} ${U(nn.en.many)}. ${A}'s row has ${N(k1)} pictures.`,
    `Un pictograma muestra cuántas ${nn.es.many} recoge cada estudiante. ${C("Cada")} dibujo representa ${N(s)} ${U(nn.es.many)}. La fila de ${A} tiene ${N(k1)} dibujos.`,
  ];
  if (P.ask === "more")
    return mk(
      [
        `${key[0]} ${B}'s row has ${N(k2)} pictures. ${Q(`How many ${C("more")} ${U(nn.en.many)} does ${A} collect than ${B}?`)}`,
        `${key[1]} La fila de ${B} tiene ${N(k2)} dibujos. ${Q(`¿${ask(nn)} ${U(nn.es.many)} ${C("más")} recoge ${A} que ${B}?`)}`,
      ],
      { kind: "number", value: s * (k1 - k2), unit: T(nn) },
      { expr: `${s}*${k1}-${s}*${k2}` },
      [`A picture graph compares two rows.`, `Un pictograma compara dos filas.`],
      [
        "Each picture is worth more than one. Find how many pictures more, then multiply by what each picture stands for.",
        "Cada dibujo vale más de uno. Halla cuántos dibujos más hay y multiplica por lo que representa cada dibujo.",
      ],
      "graph",
    );
  return mk(
    [
      `${key[0]} ${Q(`How many ${U(nn.en.many)} does ${A} collect?`)}`,
      `${key[1]} ${Q(`¿${ask(nn)} ${U(nn.es.many)} recoge ${A}?`)}`,
    ],
    { kind: "number", value: s * k1, unit: T(nn) },
    { expr: `${s}*${k1}` },
    [`A picture graph shows amounts with pictures.`, `Un pictograma muestra cantidades con dibujos.`],
    [
      "Each picture stands for a number of things. Multiply the number of pictures by that number.",
      "Cada dibujo representa una cantidad de cosas. Multiplica el número de dibujos por esa cantidad.",
    ],
    "graph",
  );
}
const MEAS = [
  { en: "grams", es: "gramos", mass: true, step: 50, lo: 2, hi: 18, lo2: 2, hi2: 6 },
  { en: "kilograms", es: "kilogramos", mass: true, step: 1, lo: 2, hi: 20, lo2: 2, hi2: 9 },
  { en: "liters", es: "litros", mass: false, step: 1, lo: 2, hi: 12, lo2: 2, hi2: 9 },
  { en: "milliliters", es: "mililitros", mass: false, step: 50, lo: 2, hi: 18, lo2: 2, hi2: 6 },
];
function g34_measure(r, P = {}) {
  const mode = P.mode ?? "add";
  const [A] = names(r, 1);
  const u = r.pick(MEAS);
  const x = () => u.step * r.int(u.lo, u.hi);
  let a = x();
  let b = x();
  if (b === a) b = a + u.step;
  if (a < b) [a, b] = [b, a];
  if (a - b < 2 * u.step) a = b + 2 * u.step;
  const ans = { en: u.en, es: u.es };
  if (mode === "groups") {
    const per = u.step * r.int(u.lo2, u.hi2);
    const k = r.int(2, 9);
    const t = u.mass
      ? [
          `${A} stacks ${N(k)} boxes. ${C("Each")} box weighs ${N(per)} ${U(u.en)}. ${Q(`How many ${U(u.en)} do the boxes weigh ${C("in all")}?`)}`,
          `${A} apila ${N(k)} cajas. ${C("Cada")} caja pesa ${N(per)} ${U(u.es)}. ${Q(`¿Cuántos ${U(u.es)} pesan las cajas ${C("en total")}?`)}`,
        ]
      : [
          `${A} fills ${N(k)} jugs. ${C("Each")} jug holds ${N(per)} ${U(u.en)} of water. ${Q(`How many ${U(u.en)} of water are in the jugs ${C("in all")}?`)}`,
          `${A} llena ${N(k)} jarras. ${C("Cada")} jarra contiene ${N(per)} ${U(u.es)} de agua. ${Q(`¿Cuántos ${U(u.es)} de agua hay en las jarras ${C("en total")}?`)}`,
        ];
    return mk(
      t,
      { kind: "number", value: per * k, unit: ans },
      { expr: `${k}*${per}` },
      [`Equal containers all hold or weigh the same amount.`, `Recipientes iguales pesan o contienen la misma cantidad.`],
      [
        "The containers are equal, so multiply the number of containers by the amount in each one.",
        "Los recipientes son iguales, así que multiplica el número de recipientes por la cantidad en cada uno.",
      ],
      "groups",
    );
  }
  const add = mode === "add";
  const t = u.mass
    ? add
      ? [
          `${A} has two packages. One package ${C("weighs")} ${N(a)} ${U(u.en)}. The other package weighs ${N(b)} ${u.en}. ${Q(`How many ${U(u.en)} do the two packages weigh ${C("together")}?`)}`,
          `${A} tiene dos paquetes. Un paquete ${C("pesa")} ${N(a)} ${U(u.es)}. El otro paquete pesa ${N(b)} ${u.es}. ${Q(`¿Cuántos ${U(u.es)} pesan los dos paquetes ${C("juntos")}?`)}`,
        ]
      : [
          `${A} weighs two bags. The red bag weighs ${N(a)} ${U(u.en)}. The blue bag weighs ${N(b)} ${u.en}. ${Q(`How many ${C("more")} ${U(u.en)} does the red bag weigh than the blue bag?`)}`,
          `${A} pesa dos bolsas. La bolsa roja pesa ${N(a)} ${U(u.es)}. La bolsa azul pesa ${N(b)} ${u.es}. ${Q(`¿Cuántos ${U(u.es)} ${C("más")} pesa la bolsa roja que la bolsa azul?`)}`,
        ]
    : add
      ? [
          `${A} fills two jugs with water. One jug holds ${N(a)} ${U(u.en)}. The other jug holds ${N(b)} ${u.en}. ${Q(`How many ${U(u.en)} of water do the two jugs hold ${C("together")}?`)}`,
          `${A} llena dos jarras con agua. Una jarra contiene ${N(a)} ${U(u.es)}. La otra jarra contiene ${N(b)} ${u.es}. ${Q(`¿Cuántos ${U(u.es)} de agua contienen las dos jarras ${C("juntas")}?`)}`,
        ]
      : [
          `A pitcher holds ${N(a)} ${U(u.en)} of juice. ${A} pours out ${N(b)} ${u.en}. ${Q(`How many ${U(u.en)} of juice ${C("are left")}?`)}`,
          `Una jarra tiene ${N(a)} ${U(u.es)} de jugo. ${A} sirve ${N(b)} ${u.es}. ${Q(`¿Cuántos ${U(u.es)} de jugo ${C("quedan")}?`)}`,
        ];
  return mk(
    t,
    { kind: "number", value: add ? a + b : a - b, unit: ans },
    { expr: add ? `${a}+${b}` : `${a}-${b}` },
    [`Two amounts are measured in the same unit.`, `Dos cantidades se miden con la misma unidad.`],
    add
      ? [
          "Put the two amounts together, so add them.",
          "Junta las dos cantidades, así que súmalas.",
        ]
      : [
          "Find the difference or what is left, so subtract the smaller amount from the larger.",
          "Halla la diferencia o lo que queda, así que resta la cantidad menor de la mayor.",
        ],
    add ? "tape" : "bars",
  );
}

// ------------------------------------------------------------------------------------------------ grade 3: equations and strategies
const PRICED = [
  { en: "notebooks", es: "cuadernos", g: "m" },
  { en: "folders", es: "carpetas", g: "f" },
  { en: "markers", es: "marcadores", g: "m" },
  { en: "erasers", es: "borradores", g: "m" },
];
const cadaUno = (g) => (g === "f" ? "cada una" : "cada uno");
function g34_twoPurchases(r) {
  const [A] = names(r, 1);
  const [x, y] = r.sample(PRICED, 2);
  const [a, b, p, q] = [r.int(2, 6), r.int(2, 6), r.int(2, 9), r.int(2, 9)];
  return mk(
    [
      `${A} buys ${N(a)} ${U(x.en)} for ${N(`$${p}`)} ${C("each")} and ${N(b)} ${U(y.en)} for ${N(`$${q}`)} each. ${Q(`How much money does ${A} spend ${C("in all")}?`)}`,
      `${A} compra ${N(a)} ${U(x.es)} a ${N(`$${p}`)} ${C(cadaUno(x.g))} y ${N(b)} ${U(y.es)} a ${N(`$${q}`)} ${cadaUno(y.g)}. ${Q(`¿Cuánto dinero gasta ${A} ${C("en total")}?`)}`,
    ],
    { kind: "number", value: a * p + b * q, unit: null, show: `$${a * p + b * q}` },
    { expr: `${a}*${p}+${b}*${q}` },
    [`${A} buys two kinds of school supplies at different prices.`, `${A} compra dos clases de útiles escolares con distintos precios.`],
    [
      "Find the cost of each kind (number times price), then add the two costs.",
      "Halla el costo de cada clase (cantidad por precio) y suma los dos costos.",
    ],
    "tape",
  );
}
function g34_divAdd(r) {
  const [A, B] = names(r, 2);
  const [nn] = r.sample(ART, 1);
  const g = r.int(2, 6);
  const each = r.int(2, 9);
  const c = r.int(2, 6);
  return mk(
    [
      `${A} ${C("shares")} ${N(g * each)} ${U(nn.en.many)} ${C("equally")} among ${N(g)} friends. Then ${B} gives ${C("each")} friend ${N(c)} ${C("more")}. ${Q(`How many ${U(nn.en.many)} does each friend have ${C("now")}?`)}`,
      `${A} ${C("reparte")} ${N(g * each)} ${U(nn.es.many)} en ${C("partes iguales")} entre ${N(g)} amigos. Luego ${B} le da ${N(c)} ${C("más")} a ${C("cada")} amigo. ${Q(`¿${ask(nn)} ${U(nn.es.many)} tiene ${C("ahora")} cada amigo?`)}`,
    ],
    { kind: "number", value: each + c, unit: T(nn) },
    { expr: `${g * each}/${g}+${c}` },
    [`${A} shares ${nn.en.many} equally, then each friend gets more.`, `${A} reparte ${nn.es.many} en partes iguales y luego cada amigo recibe más.`],
    [
      "Step 1: share equally, so divide. Step 2: each friend gets more, so add.",
      "Paso 1: reparte en partes iguales, así que divide. Paso 2: cada amigo recibe más, así que suma.",
    ],
    "tape",
  );
}
function g34_threeFactors(r) {
  const [A] = names(r, 1);
  const [nn] = r.sample(ART, 1);
  const [s, b, c] = [r.int(2, 4), r.int(2, 5), r.int(2, 5)];
  return mk(
    [
      `${A} has ${N(s)} shelves. ${C("Each")} shelf has ${N(b)} boxes. ${C("Each")} box has ${N(c)} ${U(nn.en.many)}. ${Q(`How many ${U(nn.en.many)} are there ${C("in all")}?`)}`,
      `${A} tiene ${N(s)} estantes. ${C("Cada")} estante tiene ${N(b)} cajas. ${C("Cada")} caja tiene ${N(c)} ${U(nn.es.many)}. ${Q(`¿${ask(nn)} ${U(nn.es.many)} hay ${C("en total")}?`)}`,
    ],
    { kind: "number", value: s * b * c, unit: T(nn) },
    { expr: `${s}*${b}*${c}` },
    [`Shelves hold boxes and boxes hold ${nn.en.many}.`, `Los estantes tienen cajas y las cajas tienen ${nn.es.many}.`],
    [
      "Multiply the three numbers. You can multiply any two first, because the order of grouping does not change the product.",
      "Multiplica los tres números. Puedes multiplicar primero dos cualesquiera, porque la forma de agrupar no cambia el producto.",
    ],
    "groups",
  );
}
function g34_doubleSetup(r) {
  const [A] = names(r, 1);
  const [nn] = r.sample(ART, 1);
  const [rows, per] = [r.int(3, 8), r.int(3, 8)];
  return mk(
    [
      `${A} sets out ${N(rows)} rows of ${U(nn.en.many)} with ${N(per)} in ${C("each")} row on a table. ${A} sets out the same array on a second table. ${Q(`How many ${U(nn.en.many)} are on ${C("both")} tables?`)}`,
      `${A} pone ${N(rows)} filas de ${U(nn.es.many)} con ${N(per)} en ${C("cada")} fila en una mesa. ${A} pone el mismo arreglo en una segunda mesa. ${Q(`¿${ask(nn)} ${U(nn.es.many)} hay en ${C("ambas")} mesas?`)}`,
    ],
    { kind: "number", value: 2 * rows * per, unit: T(nn) },
    { expr: `2*(${rows}*${per})`, constants: [2] },
    [`Two tables have the same array.`, `Dos mesas tienen el mismo arreglo.`],
    [
      "Find one table with a multiplication fact. The second table is the same, so double it.",
      "Halla una mesa con un hecho de multiplicación. La segunda mesa es igual, así que duplícalo.",
    ],
    "array",
    { constants: [2] },
  );
}
function g34_tenMinus(r) {
  const [A] = names(r, 1);
  const [nn] = r.sample(ART, 1);
  const [box] = r.sample(BUYABLE, 1);
  const c = r.int(3, 9);
  return mk(
    [
      `${A} fills ${N(10)} ${U(box.en.many)} with ${N(c)} ${U(nn.en.many)} ${box.en.prep} ${C("each")} ${box.en.one}. Then ${A} ${C("gives away")} ${N(1)} ${box.en.one}. ${Q(`How many ${U(nn.en.many)} does ${A} have ${C("left")}?`)}`,
      `${A} llena ${N(10)} ${U(box.es.many)} con ${N(c)} ${U(nn.es.many)} en ${C("cada")} ${box.es.one}. Luego ${A} ${C("regala")} ${N(1)} ${box.es.one}. ${Q(`¿${ask(nn)} ${U(nn.es.many)} le ${C("quedan")} a ${A}?`)}`,
    ],
    { kind: "number", value: 9 * c, unit: T(nn) },
    { expr: `10*${c}-1*${c}` },
    [`${A} fills ten containers and then gives one away.`, `${A} llena diez recipientes y luego regala uno.`],
    [
      "Ten groups are easy to find. Then take away the one group that goes away.",
      "Diez grupos son fáciles de hallar. Luego quita el grupo que se va.",
    ],
    "groups",
  );
}
function g34_factFamilyTruth(r) {
  const [A] = names(r, 1);
  const a = r.int(3, 9);
  const b = r.pick([2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
  const ok = r.chance(0.5);
  const c = ok ? a : a + r.pick([-1, 1]);
  return mk(
    [
      `${A} knows the multiplication fact ${N(a)} × ${N(b)} = ${N(a * b)}. ${A} says the ${C("division")} fact ${N(a * b)} ÷ ${N(b)} = ${N(c)} is also true. ${Q(`Is ${A} ${C("right")}?`)}`,
      `${A} sabe el hecho de multiplicación ${N(a)} × ${N(b)} = ${N(a * b)}. ${A} dice que el hecho de ${C("división")} ${N(a * b)} ÷ ${N(b)} = ${N(c)} también es verdadero. ${Q(`¿Tiene ${C("razón")} ${A}?`)}`,
    ],
    { kind: "choice", options: YESNO, index: ok ? 0 : 1 },
    { truth: `${a * b}/${b}==${c}` },
    [`A multiplication fact and a division fact are in the same fact family.`, `Un hecho de multiplicación y uno de división están en la misma familia de operaciones.`],
    [
      "Divide the product by the factor and see if you get the other factor.",
      "Divide el producto entre el factor y comprueba si obtienes el otro factor.",
    ],
    "array",
    {
      work: [
        `${a * b} ÷ ${b} = ${a}, so the claim ${c === a ? "is true" : "is not true"}`,
        `${a * b} ÷ ${b} = ${a}, así que lo que dice ${c === a ? "es verdadero" : "no es verdadero"}`,
      ],
    },
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: multidigit
const BIG = [
  { t: { en: "books", es: "libros", g: "m" }, S: ["The school library", "La biblioteca de la escuela"], V: ["lends", "presta"], Vq: ["lend", "presta"] },
  { t: { en: "cans", es: "latas", g: "f" }, S: ["The food drive", "La colecta de alimentos"], V: ["collects", "recoge"], Vq: ["collect", "recoge"] },
  { t: { en: "tickets", es: "boletos", g: "m" }, S: ["The theater", "El teatro"], V: ["sells", "vende"], Vq: ["sell", "vende"] },
];
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
function g34_bigSum(r, P = {}) {
  const sub = P.mode === "sub";
  const f = r.pick(BIG);
  const b = r.int(1200, 49000);
  const a = sub ? b + r.int(500, 40000) : r.int(1200, 49000);
  const body = [
    `${f.S[0]} ${f.V[0]} ${N(a)} ${U(f.t.en)} in the fall. ${f.S[0]} ${f.V[0]} ${N(b)} ${f.t.en} in the spring.`,
    `${f.S[1]} ${f.V[1]} ${N(a)} ${U(f.t.es)} en el otoño. ${f.S[1]} ${f.V[1]} ${N(b)} ${f.t.es} en la primavera.`,
  ];
  const q = sub
    ? [
        `How many ${C("more")} ${U(f.t.en)} does ${lower(f.S[0])} ${f.Vq[0]} in the fall than in the spring?`,
        `¿${ask({ es: f.t })} ${U(f.t.es)} ${C("más")} ${f.Vq[1]} ${lower(f.S[1])} en el otoño que en la primavera?`,
      ]
    : [
        `How many ${U(f.t.en)} does ${lower(f.S[0])} ${f.Vq[0]} ${C("in all")}?`,
        `¿${ask({ es: f.t })} ${U(f.t.es)} ${f.Vq[1]} ${lower(f.S[1])} ${C("en total")}?`,
      ];
  return mk(
    [`${body[0]} ${Q(q[0])}`, `${body[1]} ${Q(q[1])}`],
    { kind: "number", value: sub ? a - b : a + b, unit: { en: f.t.en, es: f.t.es } },
    { expr: sub ? `${a}-${b}` : `${a}+${b}` },
    [`Two big amounts are counted in two seasons.`, `Se cuentan dos cantidades grandes en dos estaciones.`],
    sub
      ? [
          "To find how many more, subtract the smaller amount from the larger. Regroup when you need to.",
          "Para hallar cuántos más, resta la cantidad menor de la mayor. Reagrupa cuando haga falta.",
        ]
      : [
          "Put the two amounts together, so add. Line up the place values and regroup.",
          "Junta las dos cantidades, así que suma. Alinea el valor posicional y reagrupa.",
        ],
    "tape",
  );
}
function g34_mulBig(r, P = {}) {
  const [A] = names(r, 1);
  const [nn] = r.sample(NOUNS.slice(0, 5).concat(NOUNS.slice(15)), 1);
  const [box] = r.sample(BUYABLE, 1);
  const [gl, gh, nl, nh] = P.range ?? [12, 48, 11, 39];
  const g = r.int(gl, gh);
  const n = r.int(nl, nh);
  return mk(
    [
      `${A} orders ${N(g)} ${U(box.en.many)} of ${U(nn.en.many)}. ${C("Each")} ${box.en.one} has ${N(n)} ${nn.en.many}. ${Q(`How many ${U(nn.en.many)} does ${A} order ${C("in all")}?`)}`,
      `${A} pide ${N(g)} ${U(box.es.many)} de ${U(nn.es.many)}. ${C("Cada")} ${box.es.one} tiene ${N(n)} ${nn.es.many}. ${Q(`¿${ask(nn)} ${U(nn.es.many)} pide ${A} ${C("en total")}?`)}`,
    ],
    { kind: "number", value: g * n, unit: T(nn) },
    { expr: `${g}*${n}` },
    [`${A} orders equal boxes of ${nn.en.many}.`, `${A} pide cajas iguales de ${nn.es.many}.`],
    [
      "The boxes are equal, so multiply. Break the numbers into tens and ones, or use the area model, then add the partial products.",
      "Las cajas son iguales, así que multiplica. Separa los números en decenas y unidades, o usa el modelo de área, y suma los productos parciales.",
    ],
    "array",
  );
}
function g34_divBoxes(r, P = {}) {
  const ask1 = P.ask ?? "full";
  const [A] = names(r, 1);
  const per = P.big ? r.int(11, 24) : r.int(3, 9);
  const q = r.int(P.big ? 8 : 12, P.big ? 30 : 60);
  const rem = r.int(1, per - 1);
  const total = per * q + rem;
  const work = [
    `${total} ÷ ${per} = ${q} remainder ${rem}`,
    `${total} ÷ ${per} = ${q} con residuo ${rem}`,
  ];
  const gl = [`Things are put into equal groups and some are left over.`, `Se ponen cosas en grupos iguales y sobran algunas.`];
  if (ask1 === "need")
    return mk(
      [
        `A school trip has ${N(total)} ${U("students")}. ${C("Each")} van holds ${N(per)} students. ${Q(`How many ${U("vans")} are needed so every student has a seat?`)}`,
        `Una excursión escolar tiene ${N(total)} ${U("estudiantes")}. ${C("Cada")} camioneta lleva ${N(per)} estudiantes. ${Q(`¿Cuántas ${U("camionetas")} se necesitan para que cada estudiante tenga un asiento?`)}`,
      ],
      { kind: "number", value: q + 1, unit: { en: "vans", es: "camionetas" } },
      { expr: `(${total}-${rem})/${per}+1`, constants: [rem, 1] },
      gl,
      [
        "Divide to find the full vans. Some students are left over, so they need one more van.",
        "Divide para hallar las camionetas llenas. Sobran estudiantes, así que necesitan una camioneta más.",
      ],
      "groups",
      { constants: [rem, 1], work: [`${work[0]}, so ${q} + 1 = ${q + 1} vans`, `${work[1]}, así que ${q} + 1 = ${q + 1} camionetas`] },
    );
  const [nn] = r.sample(ART, 1);
  const body = [
    `${A} has ${N(total)} ${U(nn.en.many)}. ${A} puts ${N(per)} ${nn.en.many} in ${C("each")} box. ${A} ${C("fills")} as many boxes as possible.`,
    `${A} tiene ${N(total)} ${U(nn.es.many)}. ${A} pone ${N(per)} ${nn.es.many} en ${C("cada")} caja. ${A} ${C("llena")} todas las cajas que puede.`,
  ];
  if (ask1 === "left")
    return mk(
      [
        `${body[0]} ${Q(`How many ${U(nn.en.many)} are ${C("left over")}?`)}`,
        `${body[1]} ${Q(`¿${ask(nn)} ${U(nn.es.many)} ${C("sobran")}?`)}`,
      ],
      { kind: "number", value: rem, unit: T(nn) },
      { expr: `${total}-${per}*${q}`, constants: [q] },
      gl,
      [
        "Divide the total by the number in each box. The remainder is what is left over.",
        "Divide el total entre la cantidad de cada caja. El residuo es lo que sobra.",
      ],
      "groups",
      { constants: [q], work },
    );
  return mk(
    [
      `${body[0]} ${Q(`How many ${U("boxes")} are ${C("full")}?`)}`,
      `${body[1]} ${Q(`¿Cuántas ${U("cajas")} quedan ${C("llenas")}?`)}`,
    ],
    { kind: "number", value: q, unit: { en: "boxes", es: "cajas" } },
    { expr: `(${total}-${rem})/${per}`, constants: [rem] },
    gl,
    [
      "Divide the total by the number in each box. The whole-number part tells how many boxes are full.",
      "Divide el total entre la cantidad de cada caja. La parte entera dice cuántas cajas quedan llenas.",
    ],
    "groups",
    { constants: [rem], work },
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: multiplicative comparison
const STRIPS = [
  { en: "ribbon", es: "cinta" },
  { en: "rope", es: "cuerda" },
  { en: "strip of paper", es: "tira de papel" },
];
function g34_timesAsMany(r, P = {}) {
  const [A, B] = names(r, 2);
  const [nn] = r.sample(ART, 1);
  const [k, b] = [r.int(2, 9), r.int(3, 12)];
  const len = P.frame === "length";
  const [st] = r.sample(STRIPS, 1);
  const cm = { en: "centimeters", es: "centímetros" };
  return mk(
    len
      ? [
          `${A} has a ${st.en} that is ${N(b)} ${U(cm.en)} long. ${B} has a ${st.en} that is ${N(k)} ${C("times as long")}. ${Q(`How many ${U(cm.en)} long is ${B}'s ${st.en}?`)}`,
          `${A} tiene ${ind("f")} ${st.es} de ${N(b)} ${U(cm.es)} de largo. La ${st.es} de ${B} tiene ${N(k)} ${C("veces")} esa longitud. ${Q(`¿Cuántos ${U(cm.es)} de largo mide la ${st.es} de ${B}?`)}`,
        ]
      : [
          `${A} has ${N(b)} ${U(nn.en.many)}. ${B} has ${N(k)} ${C("times as many")} ${nn.en.many} as ${A}. ${Q(`How many ${U(nn.en.many)} does ${B} have?`)}`,
          `${A} tiene ${N(b)} ${U(nn.es.many)}. ${B} tiene ${N(k)} ${C("veces")} la cantidad de ${nn.es.many} que ${A}. ${Q(`¿${ask(nn)} ${U(nn.es.many)} tiene ${B}?`)}`,
        ],
    { kind: "number", value: k * b, unit: len ? cm : T(nn) },
    { expr: `${k}*${b}` },
    [`Two people have amounts and one is a multiple of the other.`, `Dos personas tienen cantidades y una es múltiplo de la otra.`],
    [
      "“Times as many” means multiply the smaller amount by the number of times.",
      "“Veces la cantidad” significa multiplicar la cantidad menor por el número de veces.",
    ],
    "bars",
  );
}
function g34_findSmaller(r) {
  const [A, B] = names(r, 2);
  const [nn] = r.sample(ART, 1);
  const [k, b] = [r.int(2, 9), r.int(3, 12)];
  return mk(
    [
      `${B} has ${N(k * b)} ${U(nn.en.many)}. That is ${N(k)} ${C("times as many")} as ${A} has. ${Q(`How many ${U(nn.en.many)} does ${A} have?`)}`,
      `${B} tiene ${N(k * b)} ${U(nn.es.many)}. Esa cantidad es ${N(k)} ${C("veces")} la cantidad que tiene ${A}. ${Q(`¿${ask(nn)} ${U(nn.es.many)} tiene ${A}?`)}`,
    ],
    { kind: "number", value: b, unit: T(nn) },
    { expr: `${k * b}/${k}` },
    [`One amount is a number of times as big as another. The bigger amount is known.`, `Una cantidad es varias veces la otra. Se conoce la cantidad mayor.`],
    [
      "The big amount is the small amount times the number of times, so divide the big amount by the number of times.",
      "La cantidad mayor es la menor por el número de veces, así que divide la cantidad mayor entre el número de veces.",
    ],
    "bars",
  );
}
function g34_timesMore(r) {
  const [A, B] = names(r, 2);
  const [nn] = r.sample(ART, 1);
  const [k, b] = [r.int(2, 6), r.int(3, 12)];
  return mk(
    [
      `${A} has ${N(b)} ${U(nn.en.many)}. ${B} has ${N(k)} ${C("times as many")} ${nn.en.many} as ${A}. ${Q(`How many ${C("more")} ${U(nn.en.many)} does ${B} have than ${A}?`)}`,
      `${A} tiene ${N(b)} ${U(nn.es.many)}. ${B} tiene ${N(k)} ${C("veces")} la cantidad de ${nn.es.many} que ${A}. ${Q(`¿${ask(nn)} ${U(nn.es.many)} ${C("más")} tiene ${B} que ${A}?`)}`,
    ],
    { kind: "number", value: k * b - b, unit: T(nn) },
    { expr: `${k}*${b}-${b}` },
    [`One person has a number of times as many as another. We compare them.`, `Una persona tiene varias veces la cantidad de otra. Las comparamos.`],
    [
      "Step 1: multiply to find the bigger amount. Step 2: subtract the smaller amount to find how many more.",
      "Paso 1: multiplica para hallar la cantidad mayor. Paso 2: resta la cantidad menor para hallar cuántos más.",
    ],
    "bars",
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: factors and multiples
const FP_NUMS = [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 60];
const LCM_PAIRS = [[4, 6], [3, 4], [6, 8], [4, 10], [5, 6], [6, 9], [8, 12], [3, 5], [4, 5], [6, 10], [9, 12], [2, 7], [3, 8], [5, 4], [10, 15]];
function g34_factorPairs(r) {
  const [A] = names(r, 1);
  const n = r.pick(FP_NUMS);
  const pairs = [];
  for (let i = 1; i * i <= n; i++) if (n % i === 0) pairs.push(`${i} × ${n / i}`);
  return mk(
    [
      `${A} has ${N(n)} square tiles. ${A} wants to use all the tiles to make an ${C("array")} with equal rows. Turning an array on its side does not make a new array. ${Q(`How many different ${U("arrays")} can ${A} make?`)}`,
      `${A} tiene ${N(n)} fichas cuadradas. ${A} quiere usar todas las fichas para formar un ${C("arreglo")} con filas iguales. Girar un arreglo de lado no forma un arreglo nuevo. ${Q(`¿Cuántos ${U("arreglos")} diferentes puede formar ${A}?`)}`,
    ],
    { kind: "number", value: pairs.length, unit: { en: "arrays", es: "arreglos" } },
    { factorPairs: n },
    [`${A} arranges tiles into rectangles with equal rows.`, `${A} acomoda fichas en rectángulos con filas iguales.`],
    [
      "Each array matches a pair of factors of the number. List the pairs in order and count them.",
      "Cada arreglo corresponde a una pareja de factores del número. Anota las parejas en orden y cuéntalas.",
    ],
    "array",
    { work: [`Pairs of factors of ${n}: ${pairs.join(", ")}. That is ${pairs.length} arrays`, `Parejas de factores de ${n}: ${pairs.join(", ")}. Son ${pairs.length} arreglos`] },
  );
}
function g34_commonMultiple(r) {
  const [A, B] = names(r, 2);
  let [a, b] = r.pick(LCM_PAIRS);
  if (r.chance(0.5)) [a, b] = [b, a];
  const L = (a * b) / gcd(a, b);
  const bus = r.chance(0.5);
  return mk(
    bus
      ? [
          `A red bus leaves the station every ${N(a)} ${U("minutes")}. A blue bus leaves the station every ${N(b)} minutes. Both buses leave together now. ${Q(`In how many ${U("minutes")} will both buses leave together ${C("again")}?`)}`,
          `Un autobús rojo sale de la estación cada ${N(a)} ${U("minutos")}. Un autobús azul sale de la estación cada ${N(b)} minutos. Los dos autobuses salen juntos ahora. ${Q(`¿Dentro de cuántos ${U("minutos")} saldrán juntos ${C("otra vez")} los dos autobuses?`)}`,
        ]
      : [
          `${A} waters the garden every ${N(a)} ${U("days")}. ${B} cleans the pond every ${N(b)} days. They both do their job today. ${Q(`In how many ${U("days")} will they both do their job on the same day ${C("again")}?`)}`,
          `${A} riega el jardín cada ${N(a)} ${U("días")}. ${B} limpia el estanque cada ${N(b)} días. Hoy los dos hacen su tarea. ${Q(`¿Dentro de cuántos ${U("días")} harán su tarea ${C("otra vez")} el mismo día?`)}`,
        ],
    { kind: "number", value: L, unit: bus ? { en: "minutes", es: "minutos" } : { en: "days", es: "días" } },
    { lcm: [a, b] },
    [`Two things happen again and again on different schedules.`, `Dos cosas ocurren una y otra vez con horarios distintos.`],
    [
      "Find the smallest number that is a multiple of both numbers, the least common multiple.",
      "Halla el menor número que es múltiplo de los dos números, el mínimo común múltiplo.",
    ],
    "numberline",
    { work: [`The smallest multiple of both ${a} and ${b} is ${L}`, `El menor múltiplo de ${a} y de ${b} es ${L}`] },
  );
}
function g34_primeNumber(r) {
  const [A] = names(r, 1);
  const n = r.pick([13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 51, 57, 21, 27, 33, 35, 39, 49, 55, 63]);
  let prime = n > 1;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) prime = false;
  return mk(
    [
      `${A} writes the number ${N(n)} on a card. A ${C("prime")} number has exactly two factors. Those factors are one and the number itself. ${Q(`Is ${n} a prime number?`)}`,
      `${A} escribe el número ${N(n)} en una tarjeta. Un número ${C("primo")} tiene exactamente dos factores. Esos factores son uno y el mismo número. ${Q(`¿Es ${n} un número primo?`)}`,
    ],
    { kind: "choice", options: YESNO, index: prime ? 0 : 1 },
    { isPrime: n },
    [`${A} thinks about the factors of a number.`, `${A} piensa en los factores de un número.`],
    [
      "Look for a factor other than one and the number itself. If you find one, the number is not prime.",
      "Busca un factor distinto de uno y del mismo número. Si lo encuentras, el número no es primo.",
    ],
    "array",
    {
      noExtra: true,
      work: [
        prime ? `${n} has no factors except 1 and ${n}, so it is prime` : `${n} has another factor, so it is not prime`,
        prime ? `${n} no tiene más factores que 1 y ${n}, así que es primo` : `${n} tiene otro factor, así que no es primo`,
      ],
    },
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: equivalent fractions
function g34_equivPieces(r) {
  const [A, B] = names(r, 2);
  const w = r.pick(WHOLES);
  const d = r.pick([2, 3, 4, 5, 6]);
  const k = r.pick([2, 3, 4].filter((x) => d * x <= 12));
  const n = r.int(1, d - 1);
  return mk(
    [
      `${A} cuts a ${w.en} into ${N(d)} ${C("equal")} pieces and eats ${N(n)} of them. ${B} cuts another ${w.en} of the same size into ${N(d * k)} equal pieces. ${Q(`How many ${U("pieces")} must ${B} eat to eat the ${C("same")} amount as ${A}?`)}`,
      `${A} corta ${ind(w.g)} ${w.es} en ${N(d)} partes ${C("iguales")} y se come ${N(n)} de ellas. ${B} corta ${otr(w.g)} ${w.es} del mismo tamaño en ${N(d * k)} partes iguales. ${Q(`¿Cuántas ${U("partes")} debe comer ${B} para comer la ${C("misma")} cantidad que ${A}?`)}`,
    ],
    { kind: "number", value: n * k, unit: { en: "pieces", es: "partes" } },
    { expr: `${n}*${d * k}/${d}` },
    [`Two equal wholes are cut into different numbers of equal pieces.`, `Dos enteros iguales se cortan en diferente cantidad de partes iguales.`],
    [
      "Make an equivalent fraction. Multiply the top and bottom numbers by the same number so the bottom matches the second whole.",
      "Forma una fracción equivalente. Multiplica el número de arriba y el de abajo por el mismo número para que el de abajo sea el del segundo entero.",
    ],
    "fraction",
    { work: [`${n}/${d} = ${n * k}/${d * k}, so ${n * k} pieces`, `${n}/${d} = ${n * k}/${d * k}, así que ${n * k} partes`] },
  );
}
function g34_fracCompare(r, P = {}) {
  const [A, B] = names(r, 2);
  const w = r.pick(WHOLES);
  const more = P.rule ? P.rule === "max" : r.chance(0.5);
  const d1 = r.pick([2, 3, 4, 5, 6]);
  const k = r.pick([2, 3].filter((x) => d1 * x <= 12));
  const n1 = r.int(1, d1 - 1);
  let n2 = r.int(1, d1 * k - 1);
  if (n2 === n1 * k) n2 = n2 === d1 * k - 1 ? n2 - 1 : n2 + 1;
  const [nA, dA, nB, dB] = r.chance(0.5) ? [n1, d1, n2, d1 * k] : [n2, d1 * k, n1, d1];
  const [fA, fB] = [N(`${nA}/${dA}`), N(`${nB}/${dB}`)];
  const aBigger = nA * dB > nB * dA;
  const eat = r.chance(0.5);
  return mk(
    eat
      ? [
          `${A} eats ${fA} of a ${w.en}. ${B} eats ${fB} of another ${w.en} of the same size. ${Q(`Who eats ${more ? C("more") : C("less")}?`)}`,
          `${A} come ${fA} de ${ind(w.g)} ${w.es}. ${B} come ${fB} de ${otr(w.g)} ${w.es} del mismo tamaño. ${Q(`¿Quién come ${more ? C("más") : C("menos")}?`)}`,
        ]
      : [
          `${A} has a ribbon ${fA} of a ${U("meter")} long. ${B} has a ribbon ${fB} of a meter long. ${Q(`Whose ribbon is ${more ? C("longer") : C("shorter")}?`)}`,
          `${A} tiene una cinta de ${fA} de ${U("metro")}. ${B} tiene una cinta de ${fB} de metro. ${Q(`¿De quién es la cinta ${more ? C("más larga") : C("más corta")}?`)}`,
        ],
    {
      kind: "choice",
      options: [
        { en: A, es: A },
        { en: B, es: B },
      ],
      index: aBigger === more ? 0 : 1,
    },
    { pick: { values: [`${nA}/${dA}`, `${nB}/${dB}`], rule: more ? "max" : "min" } },
    [`Two people have fractions of equal-size wholes.`, `Dos personas tienen fracciones de enteros del mismo tamaño.`],
    [
      "The bottom numbers are different. Rewrite one fraction so both have the same bottom number, then compare the top numbers.",
      "Los números de abajo son diferentes. Reescribe una fracción para que ambas tengan el mismo número de abajo y compara los números de arriba.",
    ],
    "fraction",
  );
}
function g34_fracHalf(r) {
  const [A] = names(r, 1);
  const d = r.pick([3, 4, 5, 6, 8, 10, 12]);
  let n = r.int(1, d - 1);
  if (2 * n === d) n += 1;
  const more = r.chance(0.5);
  const f = `${n}/${d}`;
  return mk(
    [
      `${A} drinks ${N(f)} of a ${U("liter")} of milk. ${Q(`Is that ${more ? C("more") : C("less")} than ${N("1/2")} of a liter?`)}`,
      `${A} bebe ${N(f)} de ${U("litro")} de leche. ${Q(`¿Es eso ${more ? C("más") : C("menos")} que ${N("1/2")} de litro?`)}`,
    ],
    { kind: "choice", options: YESNO, index: (2 * n > d) === more ? 0 : 1 },
    { truth: `${f}${more ? ">" : "<"}1/2` },
    [`${A} drinks a fraction of a liter and we compare it with one half.`, `${A} bebe una fracción de litro y la comparamos con un medio.`],
    [
      "Compare with one half. Half of the bottom number tells how many pieces make one half.",
      "Compara con un medio. La mitad del número de abajo dice cuántas partes forman un medio.",
    ],
    "fraction",
    { constants: [1, 2], work: [`1/2 = ${d / 2}/${d}, and ${n}/${d} is ${n > d / 2 ? "more" : "less"} than that`, `1/2 = ${d / 2}/${d}, y ${n}/${d} es ${n > d / 2 ? "más" : "menos"} que eso`] },
  );
}
function g34_fracSame(r) {
  const [A, B] = names(r, 2);
  const w = r.pick(WHOLES);
  const d = r.pick([2, 3, 4, 5]);
  const k = r.pick([2, 3, 4]);
  const n = r.int(1, d - 1);
  const same = r.chance(0.5);
  let a = n * k;
  if (!same) a += r.pick([-1, 1]);
  return mk(
    [
      `${A} eats ${N(`${n}/${d}`)} of a ${w.en}. ${B} eats ${N(`${a}/${d * k}`)} of another ${w.en} of the same size. ${Q(`Do ${A} and ${B} eat the ${C("same")} amount?`)}`,
      `${A} come ${N(`${n}/${d}`)} de ${ind(w.g)} ${w.es}. ${B} come ${N(`${a}/${d * k}`)} de ${otr(w.g)} ${w.es} del mismo tamaño. ${Q(`¿Comen ${A} y ${B} la ${C("misma")} cantidad?`)}`,
    ],
    { kind: "choice", options: YESNO, index: a === n * k ? 0 : 1 },
    { truth: `${n}/${d}==${a}/${d * k}` },
    [`Two people eat fractions of equal wholes.`, `Dos personas comen fracciones de enteros iguales.`],
    [
      "Write both fractions with the same bottom number. If the top numbers match too, the amounts are equal.",
      "Escribe las dos fracciones con el mismo número de abajo. Si los números de arriba también coinciden, las cantidades son iguales.",
    ],
    "fraction",
    { work: [`${n}/${d} = ${n * k}/${d * k}, and ${a}/${d * k} is ${a === n * k ? "the same" : "not the same"}`, `${n}/${d} = ${n * k}/${d * k}, y ${a}/${d * k} ${a === n * k ? "es igual" : "no es igual"}`] },
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: fraction operations
const UNITS = {
  mile: { en: { many: "miles", of: "of a mile" }, es: { many: "millas", of: "de milla" } },
  liter: { en: { many: "liters", of: "of a liter" }, es: { many: "litros", of: "de litro" } },
  meter: { en: { many: "meters", of: "of a meter" }, es: { many: "metros", of: "de metro" } },
  inch: { en: { many: "inches", of: "of an inch" }, es: { many: "pulgadas", of: "de pulgada" } },
  foot: { en: { many: "feet", of: "of a foot" }, es: { many: "pies", of: "de pie" } },
};
/** The unit words after a fraction: "of a mile" below one whole, "miles" at one or more. */
const amt = (v, u) => (v.n < v.d ? { en: u.en.of, es: u.es.of } : { en: u.en.many, es: u.es.many });
const mixed = (v) =>
  v.d === 1 ? String(v.n) : v.n > v.d ? `${Math.floor(v.n / v.d)} ${v.n % v.d}/${v.d}` : `${v.n}/${v.d}`;
function g34_fracAdd(r) {
  const [A] = names(r, 1);
  const d = r.pick([4, 5, 6, 8, 10, 12]);
  const n1 = r.int(1, d - 2);
  const n2 = r.int(1, d - 1 - n1);
  const [f1, f2] = [`${n1}/${d}`, `${n2}/${d}`];
  const v = fr(n1 + n2, d);
  const os = orSimple(n1 + n2, d);
  const w = r.pick(WHOLES);
  const walk = r.chance(0.5);
  return mk(
    walk
      ? [
          `${A} walks ${N(f1)} of a ${U("mile")} to school. Then ${A} walks ${N(f2)} of a mile to the library. ${Q(`How far, in ${U("miles")}, does ${A} walk ${C("in all")}?`)}`,
          `${A} camina ${N(f1)} de ${U("milla")} hasta la escuela. Luego ${A} camina ${N(f2)} de milla hasta la biblioteca. ${Q(`¿Qué distancia, en ${U("millas")}, camina ${A} ${C("en total")}?`)}`,
        ]
      : [
          `${A} eats ${N(f1)} of a ${w.en} at lunch. ${A} eats ${N(f2)} of the ${w.en} at dinner. ${Q(`What ${C("fraction")} of the ${w.en} does ${A} eat ${C("in all")}?`)}`,
          `${A} come ${N(f1)} de ${ind(w.g)} ${w.es} en el almuerzo. ${A} come ${N(f2)} ${del(w.g)} ${w.es} en la cena. ${Q(`¿Qué ${C("fracción")} ${del(w.g)} ${w.es} come ${A} ${C("en total")}?`)}`,
        ],
    { kind: "number", value: v, unit: walk ? amt(v, UNITS.mile) : null, show: mixed(v) },
    { expr: `${f1}+${f2}` },
    [`${A} uses two fractions of the same whole.`, `${A} usa dos fracciones del mismo entero.`],
    [
      "The pieces are the same size, so add the top numbers and keep the bottom number the same.",
      "Las partes tienen el mismo tamaño, así que suma los números de arriba y deja igual el número de abajo.",
    ],
    "fraction",
    { work: [`${f1} + ${f2} = ${n1 + n2}/${d}${os[0]}`, `${f1} + ${f2} = ${n1 + n2}/${d}${os[1]}`] },
  );
}
function g34_fracSub(r, P = {}) {
  const [A] = names(r, 1);
  const d = r.pick([4, 5, 6, 8, 10, 12]);
  if (P.from === "whole") {
    const w = r.pick(WHOLES);
    const n = r.int(1, d - 1);
    const os = orSimple(d - n, d);
    return mk(
      [
        `${A} has a ${w.en}. ${A} eats ${N(`${n}/${d}`)} of the ${w.en}. ${Q(`What ${C("fraction")} of the ${w.en} is ${C("left")}?`)}`,
        `${A} tiene ${ind(w.g)} ${w.es}. ${A} come ${N(`${n}/${d}`)} ${del(w.g)} ${w.es}. ${Q(`¿Qué ${C("fracción")} ${del(w.g)} ${w.es} ${C("queda")}?`)}`,
      ],
      { kind: "number", value: fr(d - n, d), show: mixed(fr(d - n, d)) },
      { expr: `1-${n}/${d}`, constants: [1] },
      [`${A} eats part of one whole.`, `${A} come parte de un entero.`],
      [
        "The whole is 1, which is the same as all the pieces. Write 1 with the same bottom number, then subtract.",
        "El entero es 1, que es igual a todas las partes. Escribe 1 con el mismo número de abajo y resta.",
      ],
      "fraction",
      { constants: [1], work: [`1 − ${n}/${d} = ${d}/${d} − ${n}/${d} = ${d - n}/${d}${os[0]}`, `1 − ${n}/${d} = ${d}/${d} − ${n}/${d} = ${d - n}/${d}${os[1]}`] },
    );
  }
  const n1 = r.int(2, d - 1);
  const n2 = r.int(1, n1 - 1);
  const v = fr(n1 - n2, d);
  const os = orSimple(n1 - n2, d);
  const [f1, f2] = [`${n1}/${d}`, `${n2}/${d}`];
  return mk(
    [
      `${A} has ${N(f1)} of a ${U("meter")} of ribbon. ${A} ${C("uses")} ${N(f2)} of a meter. ${Q(`How much ribbon, in ${U("meters")}, is ${C("left")}?`)}`,
      `${A} tiene ${N(f1)} de ${U("metro")} de cinta. ${A} ${C("usa")} ${N(f2)} de metro. ${Q(`¿Cuánta cinta, en ${U("metros")}, ${C("queda")}?`)}`,
    ],
    { kind: "number", value: v, unit: amt(v, UNITS.meter), show: mixed(v) },
    { expr: `${f1}-${f2}` },
    [`${A} has some ribbon and uses part of it.`, `${A} tiene cinta y usa una parte.`],
    [
      "The pieces are the same size, so subtract the top numbers and keep the bottom number the same.",
      "Las partes tienen el mismo tamaño, así que resta los números de arriba y deja igual el número de abajo.",
    ],
    "fraction",
    { work: [`${f1} − ${f2} = ${n1 - n2}/${d}${os[0]}`, `${f1} − ${f2} = ${n1 - n2}/${d}${os[1]}`] },
  );
}
function g34_fracTimes(r) {
  const [A] = names(r, 1);
  const [n, d] = r.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [3, 8], [5, 8]]);
  let k = r.int(3, 8);
  while (k % d === 0) k = r.int(3, 8);
  const v = fr(k * n, d);
  const milk = r.chance(0.5);
  const u = milk ? UNITS.liter : UNITS.mile;
  const f = `${n}/${d}`;
  return mk(
    milk
      ? [
          `${A} drinks ${N(f)} of a liter of milk ${C("each")} day. ${Q(`How many ${U("liters")} of milk does ${A} drink in ${N(k)} days?`)}`,
          `${A} bebe ${N(f)} de litro de leche ${C("cada")} día. ${Q(`¿Cuántos ${U("litros")} de leche bebe ${A} en ${N(k)} días?`)}`,
        ]
      : [
          `${A} runs ${N(k)} laps around a track. ${C("Each")} lap is ${N(f)} of a ${U("mile")}. ${Q(`How many ${U("miles")} does ${A} run ${C("in all")}?`)}`,
          `${A} corre ${N(k)} vueltas a una pista. ${C("Cada")} vuelta mide ${N(f)} de ${U("milla")}. ${Q(`¿Cuántas ${U("millas")} corre ${A} ${C("en total")}?`)}`,
        ],
    { kind: "number", value: v, unit: amt(v, u), show: mixed(v) },
    { expr: `${k}*(${f})` },
    [`${A} repeats the same fraction of a unit many times.`, `${A} repite varias veces la misma fracción de una unidad.`],
    [
      "Repeating a fraction is multiplying a whole number by a fraction. Multiply the whole number by the top number and keep the bottom number.",
      "Repetir una fracción es multiplicar un número entero por una fracción. Multiplica el número entero por el número de arriba y deja igual el de abajo.",
    ],
    "numberline",
    { work: [`${k} × ${f} = ${k * n}/${d} = ${mixed(v)}`, `${k} × ${f} = ${k * n}/${d} = ${mixed(v)}`] },
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: decimals and money
const ITEMS = [
  { en: "notebook", es: "cuaderno", g: "m" },
  { en: "ruler", es: "regla", g: "f" },
  { en: "folder", es: "carpeta", g: "f" },
  { en: "eraser", es: "borrador", g: "m" },
  { en: "marker", es: "marcador", g: "m" },
];
const p5 = (r, lo, hi) => 5 * r.int(lo / 5, hi / 5);
const money = (c) => `$${(c / 100).toFixed(2)}`;
function g34_moneyAdd(r) {
  const [A] = names(r, 1);
  const [x, y] = r.sample(ITEMS, 2);
  const [p1, p2] = [p5(r, 150, 950), p5(r, 150, 950)];
  return mk(
    [
      `${A} buys a ${x.en} for ${N(usd(p1))} and a ${y.en} for ${N(usd(p2))}. ${Q(`How much money does ${A} spend ${C("in all")}?`)}`,
      `${A} compra ${ind(x.g)} ${x.es} por ${N(usd(p1))} y ${ind(y.g)} ${y.es} por ${N(usd(p2))}. ${Q(`¿Cuánto dinero gasta ${A} ${C("en total")}?`)}`,
    ],
    { kind: "number", value: dstr(p1 + p2), unit: null, show: money(p1 + p2) },
    { expr: `${dstr(p1)}+${dstr(p2)}` },
    [`${A} buys two items with prices in dollars and cents.`, `${A} compra dos artículos con precios en dólares y centavos.`],
    [
      "Put the two prices together, so add. Line up the decimal points.",
      "Junta los dos precios, así que suma. Alinea los puntos decimales.",
    ],
    "tape",
  );
}
function g34_moneyChange(r) {
  const [A] = names(r, 1);
  const [x] = r.sample(ITEMS, 1);
  const bill = r.pick([5, 10, 20]);
  const price = p5(r, 105, bill * 100 - 105);
  return mk(
    [
      `${A} buys a ${x.en} for ${N(usd(price))}. ${A} pays with a ${N(`$${bill}`)} bill. ${Q(`How much ${C("change")} does ${A} get?`)}`,
      `${A} compra ${ind(x.g)} ${x.es} por ${N(usd(price))}. ${A} paga con un billete de ${N(`$${bill}`)}. ${Q(`¿Cuánto ${C("cambio")} recibe ${A}?`)}`,
    ],
    { kind: "number", value: dstr(bill * 100 - price), unit: null, show: money(bill * 100 - price) },
    { expr: `${bill}-${dstr(price)}` },
    [`${A} pays with a bill and gets money back.`, `${A} paga con un billete y recibe dinero de vuelta.`],
    [
      "The change is what is left of the bill, so subtract the price from the bill.",
      "El cambio es lo que queda del billete, así que resta el precio del billete.",
    ],
    "numberline",
  );
}
function g34_decCompare(r, P = {}) {
  const [A, B] = names(r, 2);
  const t = r.int(1, 9);
  let h = r.int(11, 99);
  if (h % 10 === 0 || h === t * 10) h += 1;
  const f = [`0.${t}`, `0.${pad2(h)}`];
  const flip = r.chance(0.5);
  const [v1, v2] = flip ? [f[1], f[0]] : f;
  const more = P.rule ? P.rule === "max" : r.chance(0.5);
  const run = r.chance(0.5);
  const bigIsFirst = (t * 10 > h) !== flip;
  return mk(
    run
      ? [
          `${A} runs ${N(v1)} ${U("kilometers")}. ${B} runs ${N(v2)} kilometers. ${Q(`Who runs ${more ? C("farther") : `a ${C("shorter")} distance`}?`)}`,
          `${A} corre ${N(v1)} ${U("kilómetros")}. ${B} corre ${N(v2)} kilómetros. ${Q(`¿Quién corre ${more ? C("más lejos") : `una distancia ${C("menor")}`}?`)}`,
        ]
      : [
          `${A} pours ${N(v1)} ${U("liters")} of juice. ${B} pours ${N(v2)} liters of juice. ${Q(`Who pours ${more ? C("more") : C("less")} juice?`)}`,
          `${A} sirve ${N(v1)} ${U("litros")} de jugo. ${B} sirve ${N(v2)} litros de jugo. ${Q(`¿Quién sirve ${more ? C("más") : C("menos")} jugo?`)}`,
        ],
    {
      kind: "choice",
      options: [
        { en: A, es: A },
        { en: B, es: B },
      ],
      index: more === bigIsFirst ? 0 : 1,
    },
    { pick: { values: [v1, v2], rule: more ? "max" : "min" } },
    [`Two people have decimal amounts with different numbers of places.`, `Dos personas tienen cantidades decimales con distinta cantidad de lugares.`],
    [
      "Write both decimals with the same number of places, like tenths and hundredths. Then compare.",
      "Escribe los dos decimales con la misma cantidad de lugares, como décimos y centésimos. Luego compara.",
    ],
    "numberline",
  );
}
function g34_decAdd(r) {
  const [A] = names(r, 1);
  const t = r.int(1, 9);
  let h = r.int(11, 89);
  if (h % 10 === 0) h += 1;
  const [f1, f2] = [`0.${t}`, `0.${pad2(h)}`];
  return mk(
    [
      `${A} pours ${N(f1)} ${U("liters")} of water into a tank. Then ${A} pours ${N(f2)} liters. ${Q(`How many ${U("liters")} are in the tank ${C("now")}?`)}`,
      `${A} vierte ${N(f1)} ${U("litros")} de agua en un tanque. Luego ${A} vierte ${N(f2)} litros. ${Q(`¿Cuántos ${U("litros")} hay en el tanque ${C("ahora")}?`)}`,
    ],
    { kind: "number", value: dstr(t * 10 + h), unit: { en: "liters", es: "litros" } },
    { expr: `${f1}+${f2}` },
    [`${A} adds water twice, in tenths and hundredths of a liter.`, `${A} agrega agua dos veces, en décimos y centésimos de litro.`],
    [
      "Put the amounts together, so add. Write tenths as hundredths first so the places line up.",
      "Junta las cantidades, así que suma. Escribe primero los décimos como centésimos para que los lugares queden alineados.",
    ],
    "tape",
  );
}
function g34_coinsDecimal(r) {
  const [A] = names(r, 1);
  const [d, p] = [r.int(1, 9), r.int(1, 9)];
  return mk(
    [
      `${A} has ${N(d)} ${U("dimes")} and ${N(p)} ${U("pennies")}. A dime is worth one tenth of a dollar. A penny is worth one hundredth of a dollar. Write the amount as a decimal. ${Q(`How many ${U("dollars")} does ${A} have ${C("in all")}?`)}`,
      `${A} tiene ${N(d)} ${U("monedas de diez centavos")} y ${N(p)} ${U("monedas de un centavo")}. Una moneda de diez centavos vale un décimo de dólar. Una moneda de un centavo vale un centésimo de dólar. Escribe la cantidad como decimal. ${Q(`¿Cuántos ${U("dólares")} tiene ${A} ${C("en total")}?`)}`,
    ],
    { kind: "number", value: dstr(d * 10 + p), unit: { en: "dollars", es: "dólares" } },
    { expr: `${d}*0.1+${p}*0.01`, constants: [0.1, 0.01] },
    [`${A} has coins that are tenths and hundredths of a dollar.`, `${A} tiene monedas que son décimos y centésimos de dólar.`],
    [
      "Dimes are tenths and pennies are hundredths. Write each as a decimal, then add.",
      "Las monedas de diez centavos son décimos y las de un centavo son centésimos. Escribe cada una como decimal y suma.",
    ],
    "tape",
    { constants: [0.1, 0.01] },
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: conversions
const UN = {
  m: { en: ["meter", "meters"], es: ["metro", "metros"] },
  cm: { en: ["centimeter", "centimeters"], es: ["centímetro", "centímetros"] },
  km: { en: ["kilometer", "kilometers"], es: ["kilómetro", "kilómetros"] },
  kg: { en: ["kilogram", "kilograms"], es: ["kilogramo", "kilogramos"] },
  g: { en: ["gram", "grams"], es: ["gramo", "gramos"] },
  L: { en: ["liter", "liters"], es: ["litro", "litros"] },
  mL: { en: ["milliliter", "milliliters"], es: ["mililitro", "mililitros"] },
  h: { en: ["hour", "hours"], es: ["hora", "horas"] },
  min: { en: ["minute", "minutes"], es: ["minuto", "minutos"] },
  s: { en: ["second", "seconds"], es: ["segundo", "segundos"] },
  yd: { en: ["yard", "yards"], es: ["yarda", "yardas"] },
  ft: { en: ["foot", "feet"], es: ["pie", "pies"] },
  inch: { en: ["inch", "inches"], es: ["pulgada", "pulgadas"] },
  lb: { en: ["pound", "pounds"], es: ["libra", "libras"] },
  oz: { en: ["ounce", "ounces"], es: ["onza", "onzas"] },
  wk: { en: ["week", "weeks"], es: ["semana", "semanas"] },
  d: { en: ["day", "days"], es: ["día", "días"] },
};
/** big unit, small unit, how many small in one big, and the sentence about the thing measured ("%" is the amount). */
const CONV = [
  ["m", "cm", 100, ["A ribbon is % long.", "long is the ribbon?"], ["Una cinta mide %.", "mide la cinta?"]],
  ["km", "m", 1000, ["A trail is % long.", "long is the trail?"], ["Un sendero mide %.", "mide el sendero?"]],
  ["kg", "g", 1000, ["A bag of flour weighs %.", "does the bag weigh?"], ["Una bolsa de harina pesa %.", "pesa la bolsa?"]],
  ["L", "mL", 1000, ["A bottle holds % of juice.", "does the bottle hold?"], ["Una botella contiene % de jugo.", "contiene la botella?"]],
  ["h", "min", 60, ["A movie lasts %.", "does the movie last?"], ["Una película dura %.", "dura la película?"]],
  ["min", "s", 60, ["A song lasts %.", "does the song last?"], ["Una canción dura %.", "dura la canción?"]],
  ["yd", "ft", 3, ["A rope is % long.", "long is the rope?"], ["Una cuerda mide %.", "mide la cuerda?"]],
  ["ft", "inch", 12, ["A shelf is % long.", "long is the shelf?"], ["Un estante mide %.", "mide el estante?"]],
  ["lb", "oz", 16, ["A pumpkin weighs %.", "does the pumpkin weigh?"], ["Una calabaza pesa %.", "pesa la calabaza?"]],
  ["wk", "d", 7, ["A camp lasts %.", "does the camp last?"], ["Un campamento dura %.", "dura el campamento?"]],
];
const cuU = (u) => (["m", "cm", "km", "kg", "g", "L", "mL", "min", "s", "ft", "d"].includes(u) ? "Cuántos" : "Cuántas");
function g34_convert(r, P = {}) {
  const mode = P.mode ?? "up";
  const [bk, sk, k, enT, esT] = r.pick(CONV);
  const [B, S] = [UN[bk], UN[sk]];
  const q = r.int(2, 9);
  const fact = [
    `${N(1)} ${U(B.en[0])} is ${C("the same as")} ${N(k)} ${U(S.en[1])}.`,
    `${N(1)} ${U(B.es[0])} ${C("equivale a")} ${N(k)} ${U(S.es[1])}.`,
  ];
  const say = (amount) => [
    enT[0].replace("%", amount[0]),
    esT[0].replace("%", amount[1]),
  ];
  const ask1 = (u) => [
    Q(`How many ${U(UN[u].en[1])} ${enT[1]}`),
    Q(`¿${cuU(u)} ${U(UN[u].es[1])} ${esT[1]}`),
  ];
  const gl = [`A measurement is given in one unit and we need it in another.`, `Una medida está dada en una unidad y la necesitamos en otra.`];
  if (mode === "down") {
    const a = say([`${N(q * k)} ${U(S.en[1])}`, `${N(q * k)} ${U(S.es[1])}`]);
    const [qe, qs] = ask1(bk);
    return mk(
      [`${a[0]} ${fact[0]} ${qe}`, `${a[1]} ${fact[1]} ${qs}`],
      { kind: "number", value: q, unit: { en: B.en[1], es: B.es[1] } },
      { expr: `${q * k}/${k}` },
      gl,
      [
        "A big unit is made of many small units, so changing small units to big units means divide.",
        "Una unidad grande está formada por muchas unidades pequeñas, así que pasar de unidades pequeñas a grandes significa dividir.",
      ],
      "doubleline",
    );
  }
  if (mode === "mixed") {
    const step = k >= 60 ? 5 : 1;
    const rest = step * r.int(1, Math.floor((k - 1) / step));
    const a = say([
      `${N(q)} ${U(B.en[1])} and ${N(rest)} ${S.en[1]}`,
      `${N(q)} ${U(B.es[1])} y ${N(rest)} ${S.es[1]}`,
    ]);
    const [qe, qs] = ask1(sk);
    return mk(
      [`${a[0]} ${fact[0]} ${qe}`, `${a[1]} ${fact[1]} ${qs}`],
      { kind: "number", value: q * k + rest, unit: { en: S.en[1], es: S.es[1] } },
      { expr: `${q}*${k}+${rest}` },
      gl,
      [
        "Change the big units to small units by multiplying. Then add the small units that are already there.",
        "Pasa las unidades grandes a pequeñas multiplicando. Luego suma las unidades pequeñas que ya hay.",
      ],
      "doubleline",
    );
  }
  const a = say([`${N(q)} ${U(B.en[q === 1 ? 0 : 1])}`, `${N(q)} ${U(B.es[1])}`]);
  const [qe, qs] = ask1(sk);
  return mk(
    [`${a[0]} ${fact[0]} ${qe}`, `${a[1]} ${fact[1]} ${qs}`],
    { kind: "number", value: q * k, unit: { en: S.en[1], es: S.es[1] } },
    { expr: `${q}*${k}` },
    gl,
    [
      "A big unit is made of many small units, so changing big units to small units means multiply.",
      "Una unidad grande está formada por muchas unidades pequeñas, así que pasar de unidades grandes a pequeñas significa multiplicar.",
    ],
    "doubleline",
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: angles
function g34_angleLine(r, P = {}) {
  const [A] = names(r, 1);
  const right = P.mode === "right";
  const whole = right ? 90 : 180;
  const a = right ? 5 * r.int(2, 16) : 5 * r.int(5, 31);
  const deg = { en: "degrees", es: "grados" };
  return mk(
    right
      ? [
          `${A} cuts a square corner of paper into two angles. A square corner is a ${C("right")} angle, which measures ${N(90)} ${U("degrees")}. One of the angles measures ${N(a)} degrees. ${Q(`How many degrees does the ${C("other")} angle measure?`)}`,
          `${A} corta una esquina cuadrada de papel en dos ángulos. Una esquina cuadrada es un ángulo ${C("recto")}, que mide ${N(90)} ${U("grados")}. Uno de los ángulos mide ${N(a)} grados. ${Q(`¿Cuántos grados mide el ${C("otro")} ángulo?`)}`,
        ]
      : [
          `${A} draws two angles that share a side. Together they make a straight ${C("line")}, which measures ${N(180)} ${U("degrees")}. One angle measures ${N(a)} degrees. ${Q(`How many degrees does the ${C("other")} angle measure?`)}`,
          `${A} dibuja dos ángulos que comparten un lado. Juntos forman una ${C("línea")} recta, que mide ${N(180)} ${U("grados")}. Un ángulo mide ${N(a)} grados. ${Q(`¿Cuántos grados mide el ${C("otro")} ángulo?`)}`,
        ],
    { kind: "number", value: whole - a, unit: deg },
    { expr: `${whole}-${a}` },
    [`Two angles fit together to make a bigger angle.`, `Dos ángulos encajan para formar un ángulo mayor.`],
    [
      `The two angles add up to the whole angle, so subtract the angle you know from ${whole}.`,
      `Los dos ángulos suman el ángulo completo, así que réstale a ${whole} el ángulo que conoces.`,
    ],
    "sketch",
  );
}
function g34_turn(r) {
  const [n, d] = r.pick([[1, 4], [1, 2], [3, 4], [1, 3], [2, 3], [1, 6], [5, 6], [1, 8], [3, 8], [5, 8]]);
  const f = `${n}/${d}`;
  return mk(
    [
      `The arrow on a spinner turns ${N(f)} of a full turn. A full turn is ${N(360)} ${U("degrees")}. ${Q(`How many degrees does the arrow ${C("turn")}?`)}`,
      `La flecha de una ruleta gira ${N(f)} de una vuelta completa. Una vuelta completa mide ${N(360)} ${U("grados")}. ${Q(`¿Cuántos grados ${C("gira")} la flecha?`)}`,
    ],
    { kind: "number", value: (360 * n) / d, unit: { en: "degrees", es: "grados" } },
    { expr: `360*(${f})` },
    [`An arrow turns part of a circle.`, `Una flecha gira una parte de un círculo.`],
    [
      "A fraction of a full turn is a fraction of 360 degrees. Divide 360 by the bottom number, then multiply by the top number.",
      "Una fracción de vuelta completa es una fracción de 360 grados. Divide 360 entre el número de abajo y multiplica por el número de arriba.",
    ],
    "fraction",
  );
}
function g34_angleAdd(r) {
  const [A] = names(r, 1);
  const [a, b] = [r.int(10, 70), r.int(10, 70)];
  return mk(
    [
      `A gate opens ${N(a)} ${U("degrees")}. Then ${A} pushes it ${N(b)} degrees ${C("more")}. ${Q(`How many degrees is the gate open ${C("now")}?`)}`,
      `Una puerta se abre ${N(a)} ${U("grados")}. Luego ${A} la empuja ${N(b)} grados ${C("más")}. ${Q(`¿Cuántos grados está abierta la puerta ${C("ahora")}?`)}`,
    ],
    { kind: "number", value: a + b, unit: { en: "degrees", es: "grados" } },
    { expr: `${a}+${b}` },
    [`A gate opens in two steps and the angles join.`, `Una puerta se abre en dos pasos y los ángulos se unen.`],
    [
      "The two turns share a side and do not overlap, so add the two angle measures.",
      "Los dos giros comparten un lado y no se traslapan, así que suma las dos medidas de ángulo.",
    ],
    "sketch",
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: line plots
const THINGS = [
  { en: { one: "pencil", many: "pencils" }, es: { one: "lápiz", many: "lápices", g: "m" }, u: [UNITS.inch] },
  { en: { one: "leaf", many: "leaves" }, es: { one: "hoja", many: "hojas", g: "f" }, u: [UNITS.inch] },
  { en: { one: "ribbon", many: "ribbons" }, es: { one: "cinta", many: "cintas", g: "f" }, u: [UNITS.foot, UNITS.meter] },
  { en: { one: "rope", many: "ropes" }, es: { one: "cuerda", many: "cuerdas", g: "f" }, u: [UNITS.foot, UNITS.meter] },
];
const listOf = (items, and) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`);
const longer = (g) => (g === "f" ? "más larga" : "más largo");
const shorter = (g) => (g === "f" ? "más corta" : "más corto");
const longerP = (g) => (g === "f" ? "más largas" : "más largos");
const shorterP = (g) => (g === "f" ? "más cortas" : "más cortos");
const cuG = (g) => (g === "f" ? "Cuántas" : "Cuántos");
const someEs = (g) => (g === "f" ? "varias" : "varios");
function plotVals(r, d, count) {
  let ns;
  do ns = Array.from({ length: count }, () => r.int(1, d - 1));
  while (new Set(ns).size < 2);
  return ns;
}
function g34_plotList(r, P = {}) {
  const [A] = names(r, 1);
  const th = r.pick(THINGS);
  const u = r.pick(th.u);
  const d = r.pick([4, 8]);
  const ns = plotVals(r, d, P.ask === "range" ? r.int(4, 5) : r.int(3, 4));
  const fs = ns.map((n) => N(`${n}/${d}`));
  const head = [
    `${A} measures some ${th.en.many}. The lengths, in ${U(u.en.many)}, are ${listOf(fs, "and")}.`,
    `${A} mide ${someEs(th.es.g)} ${th.es.many}. Las longitudes, en ${U(u.es.many)}, son ${listOf(fs, "y")}.`,
  ];
  if (P.ask === "range") {
    const v = fr(Math.max(...ns) - Math.min(...ns), d);
    return mk(
      [
        `${head[0]} ${Q(`What is the ${C("difference")} between the ${C("longest")} and the ${C("shortest")} ${th.en.one}?`)}`,
        `${head[1]} ${Q(`¿Cuál es la ${C("diferencia")} entre ${the(th.es.g)} ${th.es.one} ${C(longer(th.es.g))} y ${the(th.es.g)} ${th.es.one} ${C(shorter(th.es.g))}?`)}`,
      ],
      { kind: "number", value: v, unit: amt(v, u), show: mixed(v) },
      { expr: `${Math.max(...ns)}/${d}-${Math.min(...ns)}/${d}` },
      [`${A} lists measurements that are fractions of a unit.`, `${A} anota medidas que son fracciones de una unidad.`],
      [
        "Find the longest and the shortest. The difference is a subtraction of fractions with the same bottom number.",
        "Halla la más larga y la más corta. La diferencia es una resta de fracciones con el mismo número de abajo.",
      ],
      "dots",
      { work: [`${Math.max(...ns)}/${d} − ${Math.min(...ns)}/${d} = ${mixed(v)}`, `${Math.max(...ns)}/${d} − ${Math.min(...ns)}/${d} = ${mixed(v)}`] },
    );
  }
  const total = fr(ns.reduce((t, n) => t + n, 0), d);
  return mk(
    [
      `${head[0]} ${Q(`What is the ${C("total")} length of all the ${th.en.many}, in ${U(u.en.many)}?`)}`,
      `${head[1]} ${Q(`¿Cuál es la longitud ${C("total")} de ${los({ es: th.es })} ${th.es.many}, en ${U(u.es.many)}?`)}`,
    ],
    { kind: "number", value: total, unit: amt(total, u), show: mixed(total) },
    { expr: ns.map((n) => `${n}/${d}`).join("+") },
    [`${A} lists measurements that are fractions of a unit.`, `${A} anota medidas que son fracciones de una unidad.`],
    [
      "Put all the lengths together, so add. The pieces are the same size, so add the top numbers.",
      "Junta todas las longitudes, así que suma. Las partes tienen el mismo tamaño, así que suma los números de arriba.",
    ],
    "dots",
    { work: [`${ns.map((n) => `${n}/${d}`).join(" + ")} = ${ns.reduce((t, n) => t + n, 0)}/${d} = ${mixed(total)}`, `${ns.map((n) => `${n}/${d}`).join(" + ")} = ${ns.reduce((t, n) => t + n, 0)}/${d} = ${mixed(total)}`] },
  );
}
function g34_plotTally(r, P = {}) {
  const [A] = names(r, 1);
  const th = r.pick(THINGS);
  const u = r.pick(th.u);
  const d = r.pick([4, 8]);
  const ns = r.sample(Array.from({ length: d - 1 }, (_, i) => i + 1), 3).sort((a, b) => a - b);
  const cs = [r.int(2, 5), r.int(2, 5), r.int(2, 5)];
  const f = ns.map((n) => `${n}/${d}`);
  const head = [
    `A line plot shows the lengths of ${th.en.many}, in ${U(u.en.many)}. ${N(cs[0])} are ${N(f[0])} long. ${N(cs[1])} are ${N(f[1])} long. ${N(cs[2])} are ${N(f[2])} long.`,
    `Un diagrama de puntos muestra las longitudes de ${th.es.many}, en ${U(u.es.many)}. ${N(cs[0])} miden ${N(f[0])}. ${N(cs[1])} miden ${N(f[1])}. ${N(cs[2])} miden ${N(f[2])}.`,
  ];
  const gl = [`A line plot counts how many items have each length.`, `Un diagrama de puntos cuenta cuántos objetos tienen cada longitud.`];
  const thUnit = { en: th.en.many, es: th.es.many };
  if (P.ask === "total") {
    const v = fr(ns.reduce((t, n, i) => t + n * cs[i], 0), d);
    const expr = ns.map((n, i) => `${cs[i]}*(${n}/${d})`).join("+");
    return mk(
      [
        `${head[0]} ${Q(`What is the ${C("total")} length of all the ${th.en.many}, in ${U(u.en.many)}?`)}`,
        `${head[1]} ${Q(`¿Cuál es la longitud ${C("total")} de ${los({ es: th.es })} ${th.es.many}, en ${U(u.es.many)}?`)}`,
      ],
      { kind: "number", value: v, unit: amt(v, u), show: mixed(v) },
      { expr },
      gl,
      [
        "For each length, multiply how many there are by that length. Then add all the lengths.",
        "Para cada longitud, multiplica cuántos hay por esa longitud. Luego suma todas las longitudes.",
      ],
      "dots",
      { work: [`${ns.map((n, i) => `${cs[i]} × ${n}/${d}`).join(" + ")} = ${mixed(v)}`, `${ns.map((n, i) => `${cs[i]} × ${n}/${d}`).join(" + ")} = ${mixed(v)}`] },
    );
  }
  const low = P.ask === "shorter";
  return mk(
    [
      `${head[0]} ${Q(low ? `How many ${U(th.en.many)} are ${C("shorter")} than ${f[2]}?` : `How many ${U(th.en.many)} are ${C("longer")} than ${f[0]}?`)}`,
      `${head[1]} ${Q(low ? `¿${cuG(th.es.g)} ${U(th.es.many)} son ${C(shorterP(th.es.g))} que ${f[2]}?` : `¿${cuG(th.es.g)} ${U(th.es.many)} son ${C(longerP(th.es.g))} que ${f[0]}?`)}`,
    ],
    { kind: "number", value: low ? cs[0] + cs[1] : cs[1] + cs[2], unit: thUnit },
    { expr: low ? `${cs[0]}+${cs[1]}` : `${cs[1]}+${cs[2]}` },
    gl,
    [
      "Look only at the lengths the question asks about. Add how many there are at those lengths.",
      "Mira solo las longitudes que pregunta el problema. Suma cuántos hay en esas longitudes.",
    ],
    "dots",
  );
}

// ------------------------------------------------------------------------------------------------ grade 4: multistep
function g34_addDiv(r) {
  const [A, B] = names(r, 2);
  const [nn] = r.sample(ART, 1);
  const g = r.int(3, 8);
  const each = r.int(4, 15);
  const a = r.int(5, g * each - 5);
  return mk(
    [
      `${A} has ${N(a)} ${U(nn.en.many)}. ${B} has ${N(g * each - a)} ${nn.en.many}. They put their ${nn.en.many} together and share the total ${C("equally")} among ${N(g)} friends. ${Q(`How many ${U(nn.en.many)} does ${C("each")} friend get?`)}`,
      `${A} tiene ${N(a)} ${U(nn.es.many)}. ${B} tiene ${N(g * each - a)} ${nn.es.many}. Juntan sus ${nn.es.many} y reparten el total en ${C("partes iguales")} entre ${N(g)} amigos. ${Q(`¿${ask(nn)} ${U(nn.es.many)} recibe ${C("cada")} amigo?`)}`,
    ],
    { kind: "number", value: each, unit: T(nn) },
    { expr: `(${a}+${g * each - a})/${g}` },
    [`Two people put ${nn.en.many} together and then share them.`, `Dos personas juntan ${nn.es.many} y luego las reparten.`],
    [
      "Step 1: put the amounts together, so add. Step 2: share equally, so divide the total.",
      "Paso 1: junta las cantidades, así que suma. Paso 2: reparte en partes iguales, así que divide el total.",
    ],
    "tape",
  );
}
function g34_budget(r) {
  const [A] = names(r, 1);
  const x = r.pick(PRICED);
  const [k, p] = [r.int(2, 5), r.int(4, 15)];
  const m = r.pick([20, 25, 30, 40, 50, 60, 75, 100]);
  if (k * p >= m) return g34_budget(r);
  return mk(
    [
      `${A} has ${N(`$${m}`)}. ${A} buys ${N(k)} ${U(x.en)} for ${N(`$${p}`)} ${C("each")}. ${Q(`How much money does ${A} have ${C("left")}?`)}`,
      `${A} tiene ${N(`$${m}`)}. ${A} compra ${N(k)} ${U(x.es)} a ${N(`$${p}`)} ${C(cadaUno(x.g))}. ${Q(`¿Cuánto dinero le ${C("queda")} a ${A}?`)}`,
    ],
    { kind: "number", value: m - k * p, unit: null, show: `$${m - k * p}` },
    { expr: `${m}-${k}*${p}` },
    [`${A} spends some of ${A}'s money on equal-priced items.`, `${A} gasta parte de su dinero en artículos del mismo precio.`],
    [
      "Step 1: find the cost of all the items, so multiply. Step 2: subtract that cost from the money at the start.",
      "Paso 1: halla el costo de todos los artículos, así que multiplica. Paso 2: réstale ese costo al dinero que había.",
    ],
    "tape",
  );
}
function g34_mulDiv(r) {
  const [A] = names(r, 1);
  const [nn] = r.sample(ART, 1);
  const [c1, c2] = r.sample(BUYABLE, 2);
  const n = r.pick([6, 8, 12]);
  const per = r.pick([2, 3, 4, 6].filter((x) => n % x === 0 && x !== n));
  const g = r.int(2, 9);
  return mk(
    [
      `${A} fills ${N(g)} ${U(c1.en.many)} with ${N(n)} ${nn.en.many} in ${C("each")}. Then ${A} packs the ${nn.en.many} into ${U(c2.en.many)}, with ${N(per)} in each ${c2.en.one}. ${Q(`How many ${U(c2.en.many)} does ${A} fill?`)}`,
      `${A} llena ${N(g)} ${U(c1.es.many)} con ${N(n)} ${nn.es.many} en ${C("cada")} una. Luego ${A} empaca ${los(nn)} ${nn.es.many} en ${U(c2.es.many)}, con ${N(per)} en cada ${c2.es.one}. ${Q(`¿Cuántas ${U(c2.es.many)} llena ${A}?`)}`,
    ],
    { kind: "number", value: (g * n) / per, unit: { en: c2.en.many, es: c2.es.many } },
    { expr: `${g}*${n}/${per}` },
    [`${A} puts ${nn.en.many} in equal groups, then regroups them.`, `${A} pone ${nn.es.many} en grupos iguales y luego los reagrupa.`],
    [
      "Step 1: find how many there are in all, so multiply. Step 2: put them in new equal groups, so divide.",
      "Paso 1: halla cuántos hay en total, así que multiplica. Paso 2: ponlos en nuevos grupos iguales, así que divide.",
    ],
    "tape",
  );
}

export const KINDS = {
  g34_arrayTotal,
  g34_arrayMissing,
  g34_swapSame,
  g34_swapTotal,
  g34_splitArray,
  g34_fracWhole,
  g34_lineMark,
  g34_lineJumps,
  g34_hopsToOne,
  g34_compareSameDen,
  g34_unitCompare,
  g34_area,
  g34_perimeter,
  g34_sideMissing,
  g34_lShape,
  g34_elapsed,
  g34_timeEnds,
  g34_pictureGraph,
  g34_measure,
  g34_twoPurchases,
  g34_divAdd,
  g34_threeFactors,
  g34_doubleSetup,
  g34_tenMinus,
  g34_factFamilyTruth,
  g34_bigSum,
  g34_mulBig,
  g34_divBoxes,
  g34_timesAsMany,
  g34_findSmaller,
  g34_timesMore,
  g34_factorPairs,
  g34_commonMultiple,
  g34_primeNumber,
  g34_equivPieces,
  g34_fracCompare,
  g34_fracHalf,
  g34_fracSame,
  g34_fracAdd,
  g34_fracSub,
  g34_fracTimes,
  g34_moneyAdd,
  g34_moneyChange,
  g34_decCompare,
  g34_decAdd,
  g34_coinsDecimal,
  g34_convert,
  g34_angleLine,
  g34_turn,
  g34_angleAdd,
  g34_plotList,
  g34_plotTally,
  g34_addDiv,
  g34_budget,
  g34_mulDiv,
};

const E = (kind, params = {}) => [kind, params];
export const SKILLS = {
  "g3.muldiv": [E("equalGroups", { max: 10 }), E("shareEqually", { max: 10 }), E("howManyGroups", { max: 10 })],
  "g3.arrays": [E("g34_arrayTotal", { max: 10 }), E("g34_arrayMissing", { find: "per" }), E("g34_arrayMissing", { find: "rows" })],
  "g3.properties": [E("g34_swapSame"), E("g34_swapTotal"), E("g34_splitArray", { mode: "rest" }), E("g34_threeFactors")],
  "g3.fractions": [E("g34_fracWhole", { mode: "eaten" }), E("g34_fracWhole", { mode: "left" }), E("g34_fracWhole", { mode: "unit" }), E("g34_unitCompare")],
  "g3.numberlines": [E("g34_lineMark"), E("g34_lineJumps"), E("g34_hopsToOne"), E("g34_compareSameDen")],
  "g3.areaperim": [E("g34_area"), E("g34_perimeter"), E("g34_sideMissing", { mode: "area" }), E("g34_sideMissing", { mode: "perimeter" }), E("g34_lShape")],
  "g3.measdata": [
    E("g34_elapsed"),
    E("g34_timeEnds"),
    E("g34_pictureGraph", { ask: "total" }),
    E("g34_pictureGraph", { ask: "more" }),
    E("g34_measure", { mode: "add" }),
    E("g34_measure", { mode: "sub" }),
    E("g34_measure", { mode: "groups" }),
  ],
  "g3.represent": [E("twoStep", { mode: "mulSub", max: 81 }), E("twoStep", { mode: "mulAdd", max: 81 }), E("g34_divAdd"), E("g34_twoPurchases")],
  "g3.strategies": [E("g34_splitArray", { mode: "parts" }), E("g34_doubleSetup"), E("g34_tenMinus")],
  "g3.relationships": [E("howManyGroups", { max: 10 }), E("shareEqually", { max: 10 }), E("g34_factFamilyTruth"), E("g34_arrayMissing", { find: "rows" })],
  "g4.multidigit": [
    E("g34_bigSum", { mode: "add" }),
    E("g34_bigSum", { mode: "sub" }),
    E("g34_mulBig", { range: [12, 48, 11, 39] }),
    E("g34_mulBig", { range: [3, 9, 120, 990] }),
    E("g34_divBoxes", { ask: "full" }),
    E("g34_divBoxes", { ask: "left", big: true }),
    E("g34_divBoxes", { ask: "need", big: true }),
  ],
  "g4.multcompare": [E("g34_timesAsMany", { frame: "count" }), E("g34_timesAsMany", { frame: "length" }), E("g34_findSmaller"), E("g34_timesMore")],
  "g4.factors": [E("g34_factorPairs"), E("g34_commonMultiple"), E("g34_primeNumber"), E("g34_arrayMissing", { find: "rows", max: 12 })],
  "g4.fracequiv": [E("g34_equivPieces"), E("g34_fracCompare", { rule: "max" }), E("g34_fracCompare", { rule: "min" }), E("g34_fracHalf"), E("g34_fracSame")],
  "g4.fracops": [E("g34_fracAdd"), E("g34_fracSub", { from: "frac" }), E("g34_fracSub", { from: "whole" }), E("g34_fracTimes")],
  "g4.decimals": [E("g34_moneyAdd"), E("g34_moneyChange"), E("g34_decCompare", { rule: "max" }), E("g34_decCompare", { rule: "min" }), E("g34_decAdd"), E("g34_coinsDecimal")],
  "g4.conversions": [E("g34_convert", { mode: "up" }), E("g34_convert", { mode: "down" }), E("g34_convert", { mode: "mixed" })],
  "g4.angles": [E("g34_angleLine", { mode: "line" }), E("g34_angleLine", { mode: "right" }), E("g34_turn"), E("g34_angleAdd")],
  "g4.data": [E("g34_plotList", { ask: "range" }), E("g34_plotList", { ask: "total" }), E("g34_plotTally", { ask: "shorter" }), E("g34_plotTally", { ask: "longer" }), E("g34_plotTally", { ask: "total" })],
  "g4.multistep": [E("twoStep", { mode: "mulSub", max: 81 }), E("twoStep", { mode: "mulAdd", max: 81 }), E("g34_addDiv"), E("g34_budget"), E("g34_mulDiv")],
};
