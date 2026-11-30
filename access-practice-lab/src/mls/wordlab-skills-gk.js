// Word Problem Lab: kinds and skill map for Kindergarten (every kind here is tagged gk_). These are read-aloud problems: one or two
// short sentences about things a child can hold or see, numbers within 10 (teen numbers up to 19), and a question a child can answer
// out loud or by pointing. Core kinds (join, separate, partWhole) and grade 1 kinds (counting on, who has more) are reused by name
// with Kindergarten params. Nothing is timed. The same question words ("now", "more") appear with different operations.
import { C, cap, cuantos, N, names, nouns, Q, U } from "./wordlab-kit.js";

const opts2 = (pairs) => pairs.map(([en, es]) => ({ en, es }));
const many = (n, nn) =>
  n === 1 ? { en: nn.en.one, es: nn.es.one } : { en: nn.en.many, es: nn.es.many };
const objects = (r) => nouns(r)[0];
const twoDifferent = (r, lo, hi) => {
  const a = r.int(lo, hi);
  let b = r.int(lo, hi);
  while (b === a) b = r.int(lo, hi);
  return [a, b];
};

// ---------------------------------------------------------------------------------------------------------------- teen numbers
/** Ten and some more (K.NBT.A.1). */
function gk_teenOnes(r) {
  const [A] = names(r, 1);
  const nn = objects(r);
  const k = r.int(1, 9);
  return {
    en: `${A} has ${N(10)} ${U(nn.en.many)} in a cup and ${N(k)} ${C("more")} ${U(many(k, nn).en)}. ${Q(`How many ${U(nn.en.many)} does ${A} have?`)}`,
    es: `${A} tiene ${N(10)} ${U(nn.es.many)} en un vaso y ${N(k)} ${U(many(k, nn).es)} ${C("más")}. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} tiene ${A}?`)}`,
    answer: { kind: "number", value: 10 + k, unit: { en: nn.en.many, es: nn.es.many } },
    solution: { expr: `10+${k}` },
    gloss: [
      `${A} has one full ten and some more.`,
      `${A} tiene una decena completa y algunos más.`,
    ],
    plan: [
      "Start at 10. Count on one number for each extra one.",
      "Empieza en 10. Sigue contando un número por cada uno de más.",
    ],
    model: "tenframe",
  };
}
/** A teen number split into ten and some ones (K.NBT.A.1). */
function gk_teenTake(r) {
  const [A] = names(r, 1);
  const k = r.int(1, 9);
  const n = 10 + k;
  return {
    en: `${A} has ${N(n)} ${U("beads")}. ${A} puts ${N(10)} beads on a string. ${Q(`How many beads are ${C("not on the string")}?`)}`,
    es: `${A} tiene ${N(n)} ${U("cuentas")}. ${A} pone ${N(10)} cuentas en un hilo. ${Q(`¿Cuántas cuentas ${C("no están en el hilo")}?`)}`,
    answer: { kind: "number", value: k, unit: { en: "beads", es: "cuentas" } },
    solution: { expr: `${n}-10` },
    gloss: [
      `${A} makes one ten. Some beads are left over.`,
      `${A} forma una decena. Sobran algunas cuentas.`,
    ],
    plan: [
      "A teen number is 10 and some more. Find the some more.",
      "Un número del 11 al 19 es 10 y algunos más. Halla cuántos más.",
    ],
    model: "tenframe",
  };
}

// ---------------------------------------------------------------------------------------------------------------- partners of 10
/** The rest of 10 (K.OA.A.4). */
function gk_restOfTen(r) {
  const [A] = names(r, 1);
  const a = r.int(1, 9);
  return {
    en: `${A} has ${N(10)} ${U("cubes")}. ${N(a)} are red. ${C("The rest")} are blue. ${Q(`How many cubes are blue?`)}`,
    es: `${A} tiene ${N(10)} ${U("cubos")}. ${N(a)} son rojos. ${C("Los demás")} son azules. ${Q(`¿Cuántos cubos son azules?`)}`,
    answer: { kind: "number", value: 10 - a, unit: { en: "cubes", es: "cubos" } },
    solution: { expr: `10-${a}` },
    gloss: [`Ten cubes are two colors.`, `Diez cubos son de dos colores.`],
    plan: [
      "The two colors together make 10. Count up from the red ones to 10.",
      "Los dos colores juntos son 10. Cuenta desde los rojos hasta 10.",
    ],
    model: "tenframe",
  };
}
/** How many more to make 10 (K.OA.A.4). */
function gk_needTen(r) {
  const [A] = names(r, 1);
  const nn = objects(r);
  const a = r.int(1, 9);
  return {
    en: `${A} needs ${N(10)} ${U(nn.en.many)}. ${A} has ${N(a)} ${U(many(a, nn).en)}. ${Q(`How many ${C("more")} ${U(nn.en.many)} does ${A} need?`)}`,
    es: `${A} necesita ${N(10)} ${U(nn.es.many)}. ${A} tiene ${N(a)} ${U(many(a, nn).es)}. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} ${C("más")} necesita ${A}?`)}`,
    answer: { kind: "number", value: 10 - a, unit: { en: nn.en.many, es: nn.es.many } },
    solution: { expr: `10-${a}` },
    gloss: [`${A} wants 10 and has some now.`, `${A} quiere 10 y ahora tiene algunos.`],
    plan: [
      "Fill a ten frame with what you have. Count the empty boxes.",
      "Llena un marco de diez con lo que tienes. Cuenta las casillas vacías.",
    ],
    model: "tenframe",
  };
}

// ---------------------------------------------------------------------------------------------------------------- shapes
const KSHAPES = [
  { en: ["triangle", "triangles"], es: ["triángulo", "triángulos"], k: 3 },
  { en: ["square", "squares"], es: ["cuadrado", "cuadrados"], k: 4 },
  { en: ["rectangle", "rectangles"], es: ["rectángulo", "rectángulos"], k: 4 },
];
const KPARTS = { sides: { en: "sides", es: "lados" }, corners: { en: "corners", es: "esquinas" } };
/** Sides or corners of one or two shapes (K.G.B.4): counting, never multiplying. P: { part } */
function gk_shapeParts(r, P = {}) {
  const part = KPARTS[P.part ?? "sides"];
  const sh = r.pick(KSHAPES);
  const n = r.int(1, 2);
  const [A] = names(r, 1);
  const fem = part === KPARTS.corners;
  return {
    en: `${A} draws ${N(n)} ${sh.en[n - 1]}. ${Q(`How many ${U(part.en)} ${C(n === 1 ? "does it have" : "do they have")}?`)}`,
    es: `${A} dibuja ${N(n)} ${sh.es[n - 1]}. ${Q(`¿${fem ? "Cuántas" : "Cuántos"} ${U(part.es)} ${C(n === 1 ? "tiene" : "tienen")}?`)}`,
    answer: { kind: "number", value: n * sh.k, unit: { en: part.en, es: part.es } },
    solution: { expr: n === 1 ? `${sh.k}` : `${sh.k}+${sh.k}` },
    constants: [sh.k],
    work:
      n === 1
        ? [
            `Touch and count: a ${sh.en[0]} has ${sh.k} ${part.en}.`,
            `Toca y cuenta: un ${sh.es[0]} tiene ${sh.k} ${part.es}.`,
          ]
        : [
            `Count all of them: ${sh.k} + ${sh.k} = ${2 * sh.k}.`,
            `Cuenta todos: ${sh.k} + ${sh.k} = ${2 * sh.k}.`,
          ],
    gloss: [`${A} draws flat shapes.`, `${A} dibuja figuras planas.`],
    plan: [
      "Draw the shapes. Touch each one and count.",
      "Dibuja las figuras. Toca cada una y cuenta.",
    ],
    model: "shape",
  };
}

// ---------------------------------------------------------------------------------------------------------------- position
const PLACES = {
  updown: [
    ["above", "encima de"],
    ["below", "debajo de"],
  ],
  frontback: [
    ["in front of", "delante de"],
    ["behind", "detrás de"],
  ],
};
const REFS = [
  { en: "shelf", es: "estante", g: "m" },
  { en: "box", es: "caja", g: "f" },
  { en: "table", es: "mesa", g: "f" },
];
const REFS_FRONT = [
  { en: "house", es: "casa", g: "f" },
  { en: "tree", es: "árbol", g: "m" },
  { en: "box", es: "caja", g: "f" },
];
const deEl = (prep, ref) =>
  `${prep.replace(/ de$/, "")} ${ref.g === "m" ? "del" : "de la"} ${ref.es}`;
/** Where are there more? Position words with counting (K.G.A.1 with K.CC.C.6). P: { pair: "updown" | "frontback" } */
function gk_wherePick(r, P = {}) {
  const pair = PLACES[P.pair ?? "updown"];
  const ref = r.pick(P.pair === "frontback" ? REFS_FRONT : REFS);
  const nn = objects(r);
  const [A] = names(r, 1);
  const [a, b] = twoDifferent(r, 1, 6);
  const more = r.chance(0.5);
  return {
    en: `${A} puts ${N(a)} ${U(many(a, nn).en)} ${C(pair[0][0])} the ${ref.en}. ${A} puts ${N(b)} ${U(many(b, nn).en)} ${C(pair[1][0])} the ${ref.en}. ${Q(`Where are there ${C(more ? "more" : "fewer")} ${U(nn.en.many)}?`)}`,
    es: `${A} pone ${N(a)} ${U(many(a, nn).es)} ${C(deEl(pair[0][1], ref))}. ${A} pone ${N(b)} ${U(many(b, nn).es)} ${C(deEl(pair[1][1], ref))}. ${Q(`¿Dónde hay ${C(more ? "más" : "menos")} ${U(nn.es.many)}?`)}`,
    answer: {
      kind: "choice",
      options: opts2([
        [pair[0][0], pair[0][1].replace(/ de$/, "")],
        [pair[1][0], pair[1][1].replace(/ de$/, "")],
      ]),
      index: more ? (a > b ? 0 : 1) : a < b ? 0 : 1,
    },
    solution: { pick: { values: [String(a), String(b)], rule: more ? "max" : "min" } },
    work: [
      `${a} ${pair[0][0]} and ${b} ${pair[1][0]}. Count and compare.`,
      `${a} ${pair[0][1].replace(/ de$/, "")} y ${b} ${pair[1][1].replace(/ de$/, "")}. Cuenta y compara.`,
    ],
    gloss: [
      `Some things are in one place and some are in another place.`,
      `Algunas cosas están en un lugar y otras en otro lugar.`,
    ],
    plan: [
      "Find each place word. Count the things in each place. Compare.",
      "Busca cada palabra de lugar. Cuenta las cosas de cada lugar. Compara.",
    ],
    model: "objects",
  };
}

// ---------------------------------------------------------------------------------------------------------------- sorting
/** Sort into two groups, find the other group (K.MD.B.3). */
function gk_sortRest(r) {
  const [A] = names(r, 1);
  const total = r.int(4, 10);
  const big = r.int(2, total - 2); // at least 2 in each group, so "are big" and "the rest are small" stay true
  return {
    en: `${A} sorts ${N(total)} ${U("buttons")}. ${N(big)} are big. ${C("The rest")} are small. ${Q(`How many small buttons are there?`)}`,
    es: `${A} clasifica ${N(total)} ${U("botones")}. ${N(big)} son grandes. ${C("Los demás")} son pequeños. ${Q(`¿Cuántos botones pequeños hay?`)}`,
    answer: { kind: "number", value: total - big, unit: { en: "buttons", es: "botones" } },
    solution: { expr: `${total}-${big}` },
    gloss: [
      `${A} puts the buttons in two groups: big and small.`,
      `${A} pone los botones en dos grupos: grandes y pequeños.`,
    ],
    plan: [
      "Show all the buttons. Move the big ones away. Count the ones left.",
      "Muestra todos los botones. Aparta los grandes. Cuenta los que quedan.",
    ],
    model: "objects",
  };
}
/** Which group has more after sorting (K.MD.B.3). */
function gk_sortMore(r) {
  const [A] = names(r, 1);
  const nn = objects(r);
  const [a, b] = twoDifferent(r, 2, 8);
  const more = r.chance(0.6);
  return {
    en: `${A} sorts ${U(nn.en.many)} into two groups. There are ${N(a)} big ones and ${N(b)} small ones. ${Q(`Which group has ${C(more ? "more" : "fewer")}?`)}`,
    es: `${A} clasifica ${U(nn.es.many)} en dos grupos. Hay ${N(a)} grandes y ${N(b)} pequeños. ${Q(`¿Qué grupo tiene ${C(more ? "más" : "menos")}?`)}`,
    answer: {
      kind: "choice",
      options: opts2([
        ["the big ones", "los grandes"],
        ["the small ones", "los pequeños"],
      ]),
      index: more ? (a > b ? 0 : 1) : a < b ? 0 : 1,
    },
    solution: { pick: { values: [String(a), String(b)], rule: more ? "max" : "min" } },
    gloss: [
      `${A} made a group of big ones and a group of small ones.`,
      `${A} hizo un grupo de grandes y un grupo de pequeños.`,
    ],
    plan: [
      "Count each group. The greater number is more.",
      "Cuenta cada grupo. El número mayor es más.",
    ],
    model: "objects",
  };
}

// ---------------------------------------------------------------------------------------------------------------- measurement
/** Cube trains and towers: the one with more cubes is longer or taller (K.MD.A.2). P: { attr: "length" | "height" } */
function gk_cubes(r, P = {}) {
  const tall = P.attr === "height";
  const [A, B] = names(r, 2);
  const [a, b] = twoDifferent(r, 2, 10);
  const more = r.chance(0.5);
  const thing = tall ? ["tower", "torre"] : ["train", "tren"];
  const word = tall
    ? more
      ? ["taller", "más alta"]
      : ["shorter", "más baja"]
    : more
      ? ["longer", "más largo"]
      : ["shorter", "más corto"];
  return {
    en: `${A} makes a cube ${thing[0]} with ${N(a)} ${U("cubes")}. ${B} makes one with ${N(b)} ${U("cubes")}. All the cubes are the same size. ${Q(`Whose ${thing[0]} is ${C(word[0])}?`)}`,
    es: `${A} hace ${tall ? "una torre" : "un tren"} de ${N(a)} ${U("cubos")}. ${B} hace ${tall ? "una" : "uno"} de ${N(b)} ${U("cubos")}. Todos los cubos son del mismo tamaño. ${Q(`¿De quién es ${tall ? "la torre" : "el tren"} ${C(word[1])}?`)}`,
    answer: {
      kind: "choice",
      options: opts2([
        [A, A],
        [B, B],
      ]),
      index: more ? (a > b ? 0 : 1) : a < b ? 0 : 1,
    },
    solution: { pick: { values: [String(a), String(b)], rule: more ? "max" : "min" } },
    gloss: [
      `Two children build with cubes of the same size.`,
      `Dos niños construyen con cubos del mismo tamaño.`,
    ],
    plan: [
      tall
        ? "Stand the towers side by side on the table. Look at the tops."
        : "Line up the trains at one end. Look at the other end.",
      tall
        ? "Pon las torres juntas sobre la mesa. Mira las puntas."
        : "Alinea los trenes por un extremo. Mira el otro extremo.",
    ],
    model: "objects",
  };
}
/** Same-size rocks in two bags: more rocks is heavier (K.MD.A.2). */
function gk_heavy(r) {
  const [A, B] = names(r, 2);
  const [a, b] = twoDifferent(r, 1, 9);
  const heavier = r.chance(0.5);
  return {
    en: `${A}'s bag has ${N(a)} ${U(a === 1 ? "rock" : "rocks")}. ${B}'s bag has ${N(b)} ${U(b === 1 ? "rock" : "rocks")}. The rocks are all the same. ${Q(`Whose bag is ${C(heavier ? "heavier" : "lighter")}?`)}`,
    es: `La bolsa de ${A} tiene ${N(a)} ${U(a === 1 ? "piedra" : "piedras")}. La bolsa de ${B} tiene ${N(b)} ${U(b === 1 ? "piedra" : "piedras")}. Las piedras son todas iguales. ${Q(`¿De quién es la bolsa ${C(heavier ? "más pesada" : "más liviana")}?`)}`,
    answer: {
      kind: "choice",
      options: opts2([
        [A, A],
        [B, B],
      ]),
      index: heavier ? (a > b ? 0 : 1) : a < b ? 0 : 1,
    },
    solution: { pick: { values: [String(a), String(b)], rule: heavier ? "max" : "min" } },
    gloss: [
      `Two bags hold rocks that weigh the same.`,
      `Dos bolsas tienen piedras que pesan lo mismo.`,
    ],
    plan: [
      "The bag with more of the same rocks weighs more. Compare the numbers.",
      "La bolsa con más piedras iguales pesa más. Compara los números.",
    ],
    model: "objects",
  };
}

// ---------------------------------------------------------------------------------------------------------------- patterns
const COLORS = [
  ["red", "rojo"],
  ["blue", "azul"],
  ["yellow", "amarillo"],
  ["green", "verde"],
];
const MOVES = [
  ["clap", "palmada"],
  ["stomp", "pisada"],
  ["jump", "salto"],
];
const FORMS = [
  ["A", "B"],
  ["A", "A", "B"],
  ["A", "B", "B"],
  ["A", "B", "C"],
];
/** What comes next in a repeating pattern (Mathematical Practice 7). P: { kind: "beads" | "moves" } */
function gk_pattern(r, P = {}) {
  const moves = P.kind === "moves";
  const form = r.pick(FORMS);
  const letters = [...new Set(form)];
  const pool = r.sample(moves ? MOVES : COLORS, letters.length);
  const unit = form.map((L) => pool[letters.indexOf(L)]);
  const shown = unit.length * 2;
  const seq = Array.from({ length: shown }, (_, i) => unit[i % unit.length]);
  const [A] = names(r, 1);
  const options = pool.map(([en, es]) => ({ en, es }));
  const next = unit[shown % unit.length][0];
  return {
    en: moves
      ? `${A} makes a pattern with ${N(shown)} moves: ${seq.map((x) => x[0]).join(", ")}. ${Q(`What move comes ${C("next")}?`)}`
      : `${A} puts ${N(shown)} ${U("beads")} on a string: ${seq.map((x) => x[0]).join(", ")}. ${Q(`What color is the ${C("next")} bead?`)}`,
    es: moves
      ? `${A} hace un patrón con ${N(shown)} movimientos: ${seq.map((x) => x[1]).join(", ")}. ${Q(`¿Qué movimiento viene ${C("después")}?`)}`
      : `${A} pone ${N(shown)} ${U("cuentas")} en un hilo: ${seq.map((x) => x[1]).join(", ")}. ${Q(`¿De qué color es la ${C("siguiente")} cuenta?`)}`,
    answer: { kind: "choice", options, index: options.findIndex((o) => o.en === next) },
    solution: { pattern: { unit: unit.map((x) => x[0]), shown } },
    work: [
      `The part that repeats is ${unit.map((x) => x[0]).join(", ")}. Next comes ${next}.`,
      `La parte que se repite es ${unit.map((x) => x[1]).join(", ")}. Después viene ${unit[shown % unit.length][1]}.`,
    ],
    gloss: [`${A} makes a pattern that repeats.`, `${A} hace un patrón que se repite.`],
    plan: [
      "Say the pattern out loud. Find the part that repeats. Keep going one more.",
      "Di el patrón en voz alta. Busca la parte que se repite. Sigue uno más.",
    ],
    model: "objects",
  };
}

export const KINDS = {
  gk_teenOnes,
  gk_teenTake,
  gk_restOfTen,
  gk_needTen,
  gk_shapeParts,
  gk_wherePick,
  gk_sortRest,
  gk_sortMore,
  gk_cubes,
  gk_heavy,
  gk_pattern,
};

export const SKILLS = {
  "g0.count": [
    ["g12_countNext", { mode: "up", max: 10 }],
    ["g12_countNext", { mode: "up", max: 20 }],
  ],
  "g0.compare": [
    ["g12_whoHas", { ask: "more", lo: 1, max: 10 }],
    ["g12_whoHas", { ask: "fewer", lo: 1, max: 10 }],
    ["g12_yesNoCompare", { dir: "greater", lo: 1, max: 10 }],
    ["g12_yesNoCompare", { dir: "less", lo: 1, max: 10 }],
  ],
  "g0.teens": [["gk_teenOnes"], ["gk_teenTake"]],
  "g0.addsub": [
    ["join", { max: 5 }],
    ["separate", { max: 10 }],
    ["partWhole", { max: 10, find: "whole" }],
    ["join", { max: 10 }],
  ],
  "g0.partners": [["gk_restOfTen"], ["gk_needTen"]],
  "g0.shapes": [
    ["gk_shapeParts", { part: "sides" }],
    ["gk_shapeParts", { part: "corners" }],
  ],
  "g0.position": [
    ["gk_wherePick", { pair: "updown" }],
    ["gk_wherePick", { pair: "frontback" }],
  ],
  "g0.sort": [["gk_sortRest"], ["gk_sortMore"]],
  "g0.measure": [["gk_cubes", { attr: "length" }], ["gk_cubes", { attr: "height" }], ["gk_heavy"]],
  "g0.patterns": [
    ["gk_pattern", { kind: "beads" }],
    ["gk_pattern", { kind: "moves" }],
  ],
};
