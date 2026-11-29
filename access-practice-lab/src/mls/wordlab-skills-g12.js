// Word Problem Lab: kinds and skill map for grades 1 and 2 (every kind here is tagged g12_). Texts are very short, concrete and
// decodable. The pipeline adds no unneeded sentence below grade 3. Core kinds (join, separate, ...) are reused by name with params.
import { BUYABLE, C, cap, cuantos, fr, los, N, names, nouns, Q, U } from "./wordlab-kit.js";

// ---------------------------------------------------------------------------------------------------------------- helpers
const YES_NO = [
  { en: "Yes", es: "Sí" },
  { en: "No", es: "No" },
];
const many = (nn) => ({ en: nn.en.many, es: nn.es.many });
const pl = (n, nn) => (n === 1 ? { en: nn.en.one, es: nn.es.one } : many(nn));
const fem = (o) => (o.es?.g ?? o.g) === "f";
const un = (o) => (fem(o) ? "una" : "un");
const el = (o) => (fem(o) ? "la" : "el");
const del = (o) => (fem(o) ? "de la" : "del");
const algunos = (nn) => (fem(nn) ? "algunas" : "algunos");
const llenos = (nn) => (fem(nn) ? "llenas" : "llenos");
const sueltos = (nn) => (fem(nn) ? "sueltas" : "sueltos");
const opts = (list) => list.map((x) => ({ en: x, es: x }));
const clock = (h, m) => `${h}:${String(m).padStart(2, "0")}`;
const aLas = (h) => (h === 1 ? "a la" : "a las");
const esHora = (h) => (h === 1 ? "es la" : "son las");
const addMin = (h, m, d) => {
  const t = ((((h % 12) * 60 + m + d) % 720) + 720) % 720;
  return clock(Math.floor(t / 60) || 12, t % 60);
};
const distinct = (r, n, lo, hi) => {
  const s = new Set();
  while (s.size < n) s.add(r.int(lo, hi));
  return [...s];
};
const seq = (list) => list.map((v) => N(v)).join(", ");
/** Two different numbers in [lo, hi], often sharing their tens (or hundreds) digit so the learner must look at the next place. */
function closePair(r, lo, hi) {
  const a = r.int(lo, hi);
  let b = r.int(lo, hi);
  if (r.chance(0.5)) {
    const step = lo >= 100 ? 100 : 10;
    b = a - (a % step) + r.int(0, step - 1);
  }
  return a === b || b < lo || b > hi ? closePair(r, lo, hi) : [a, b];
}
const JOINED = [
  ["got", "recibió"],
  ["found", "encontró"],
  ["bought", "compró"],
  ["collected", "recogió"],
];
const JOINED_NOW = [
  ["gets", "recibe"],
  ["finds", "encuentra"],
  ["buys", "compra"],
  ["collects", "recoge"],
];
const LOST = [
  ["gives away", "regala", "give away", "regaló", "gave away"],
  ["loses", "pierde", "lose", "perdió", "lost"],
  ["sells", "vende", "sell", "vendió", "sold"],
];

// ---------------------------------------------------------------------------------------------------------------- counting
/** Count up or back by ones: what comes next. P: { mode: "up" | "down", max } */
function g12_countNext(r, P = {}) {
  const up = (P.mode ?? "up") === "up";
  const max = P.max ?? 20;
  const [A] = names(r, 1);
  const a = up ? r.int(1, max - 3) : r.int(4, max);
  const list = seq([0, 1, 2].map((i) => (up ? a + i : a - i)));
  const rocket = !up && r.chance(0.5);
  const stairs = up && r.chance(0.5);
  return {
    en: up
      ? `${A} ${stairs ? `walks ${C("up")} the steps and says` : `${C("counts up")}`}: ${list}. ${Q(`What number comes ${C("next")}?`)}`
      : `${A} ${C("counts back")}${rocket ? " for a rocket" : ""}: ${list}. ${Q(`What number comes ${C("next")}?`)}`,
    es: up
      ? `${A} ${stairs ? `${C("sube")} las escaleras y dice` : `${C("cuenta hacia adelante")}`}: ${list}. ${Q(`¿Qué número viene ${C("después")}?`)}`
      : `${A} ${C("cuenta hacia atrás")}${rocket ? " para un cohete" : ""}: ${list}. ${Q(`¿Qué número viene ${C("después")}?`)}`,
    answer: { kind: "number", value: up ? a + 3 : a - 3, unit: null },
    solution: { expr: up ? `${a + 2}+1` : `${a - 2}-1` },
    constants: [1],
    gloss: [
      `${A} says numbers in order, one after the other.`,
      `${A} dice números en orden, uno tras otro.`,
    ],
    plan: up
      ? [
          "The numbers go up by one each time. Count on one more from the last number.",
          "Los números suben de uno en uno. Sigue contando uno más desde el último número.",
        ]
      : [
          "The numbers go down by one each time. Count back one more from the last number.",
          "Los números bajan de uno en uno. Sigue contando hacia atrás uno más desde el último número.",
        ],
    model: "numberline",
  };
}

/** Skip counting: what comes next. P: { by: [2, 5, 10], max, free } (free: start anywhere, not only on a multiple) */
function g12_countSkip(r, P = {}) {
  const by = r.pick(P.by ?? [2, 5, 10]);
  const max = P.max ?? 60;
  const s = P.free ? r.int(1, max - 3 * by) : by * r.int(1, Math.floor(max / by) - 3);
  const [A] = names(r, 1);
  const list = seq([0, 1, 2].map((i) => s + i * by));
  return {
    en: `${A} ${C(`counts by ${N(by)}s`)}: ${list}. ${Q(`What number comes ${C("next")}?`)}`,
    es: `${A} ${C(`cuenta de ${N(by)} en ${N(by)}`)}: ${list}. ${Q(`¿Qué número ${C("sigue")}?`)}`,
    answer: { kind: "number", value: s + 3 * by, unit: null },
    solution: { expr: `${s + 2 * by}+${by}` },
    gloss: [
      `${A} counts in jumps that are all the same size.`,
      `${A} cuenta con saltos que son todos del mismo tamaño.`,
    ],
    plan: [
      "Find the size of one jump. Add one more jump to the last number.",
      "Halla el tamaño de un salto. Suma un salto más al último número.",
    ],
    model: "numberline",
  };
}

// ---------------------------------------------------------------------------------------------------------------- relationships and stories
const REL_PLAN = (more, step) => {
  if (step === 10)
    return more
      ? [
          "Ten more: the tens digit goes up by one and the ones stay the same.",
          "Diez más: la cifra de las decenas sube una y las unidades no cambian.",
        ]
      : [
          "Ten less: the tens digit goes down by one and the ones stay the same.",
          "Diez menos: la cifra de las decenas baja una y las unidades no cambian.",
        ];
  return more
    ? [
        "More means add. Start with the amount you know and count on.",
        "Más significa sumar. Empieza con la cantidad que conoces y sigue contando.",
      ]
    : [
        "Fewer means take away. Start with the amount you know and count back.",
        "Menos significa quitar. Empieza con la cantidad que conoces y cuenta hacia atrás.",
      ];
};

/** Some more or fewer than a known amount. P: { step: 1 | 10 | "any", dir: "more" | "less" | "mix", max } */
function g12_numRel(r, P = {}) {
  const step = P.step === "any" ? r.int(2, 9) : (P.step ?? 1);
  const max = P.max ?? 100;
  const more = (P.dir ?? "mix") === "mix" ? r.chance(0.5) : P.dir === "more";
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  const a = more ? r.int(step === 10 ? 11 : 3, max - step) : r.int(step + 3, max);
  const b = more ? a + step : a - step;
  const card = P.step !== "any" && r.chance(0.5);
  const [mEn, mEs] = more ? ["more", "más"] : ["fewer", "menos"];
  const [cEn, cEs] = more ? ["more", "más"] : ["less", "menos"];
  return {
    en: card
      ? `${A}'s card shows ${N(a)}. ${B}'s card shows a number that is ${N(step)} ${C(cEn)} than ${A}'s number. ${Q(`What number is on ${B}'s card?`)}`
      : `${A} has ${N(a)} ${U(many(nn).en)}. ${B} has ${N(step)} ${C(mEn)} ${U(pl(step, nn).en)} than ${A}. ${Q(`How many ${U(many(nn).en)} does ${B} have?`)}`,
    es: card
      ? `La tarjeta de ${A} muestra ${N(a)}. La tarjeta de ${B} muestra un número que es ${N(step)} ${C(cEs)} que el de ${A}. ${Q(`¿Qué número hay en la tarjeta de ${B}?`)}`
      : `${A} tiene ${N(a)} ${U(many(nn).es)}. ${B} tiene ${N(step)} ${U(pl(step, nn).es)} ${C(mEs)} que ${A}. ${Q(`¿${cap(cuantos(nn))} ${U(many(nn).es)} tiene ${B}?`)}`,
    answer: { kind: "number", value: b, unit: card ? null : many(nn) },
    solution: { expr: `${a}${more ? "+" : "-"}${step}` },
    gloss: [
      "Two amounts are compared. One is a little bigger or smaller than the other.",
      "Se comparan dos cantidades. Una es un poco mayor o menor que la otra.",
    ],
    plan: REL_PLAN(more, step),
    model: "numberline",
  };
}

/** The change is the unknown: some more come or some go. P: { max, dir: "gain" | "lose" | "mix" } */
function g12_changeUnknown(r, P = {}) {
  const max = P.max ?? 20;
  const gain = (P.dir ?? "mix") === "mix" ? r.chance(0.5) : P.dir === "gain";
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const T = many(nn);
  const [ve, vs, base, past] = r.pick(LOST);
  const a = gain ? r.int(3, max - 4) : r.int(8, max);
  const d = gain ? r.int(2, Math.min(9, max - a)) : r.int(2, Math.min(9, a - 2));
  const e = gain ? a + d : a - d;
  return {
    en: gain
      ? `${A} has ${N(a)} ${U(T.en)}. ${A} gets ${C("more")}. Now ${A} has ${N(e)} ${U(T.en)}. ${Q(`How many ${U(T.en)} did ${A} get?`)}`
      : `${A} has ${N(a)} ${U(T.en)}. ${A} ${C(ve)} some. Now ${A} has ${N(e)} ${U(T.en)}. ${Q(`How many ${U(T.en)} did ${A} ${base}?`)}`,
    es: gain
      ? `${A} tiene ${N(a)} ${U(T.es)}. ${A} recibe ${C("más")}. Ahora ${A} tiene ${N(e)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} recibió ${A}?`)}`
      : `${A} tiene ${N(a)} ${U(T.es)}. ${A} ${C(vs)} ${algunos(nn)}. Ahora ${A} tiene ${N(e)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} ${past} ${A}?`)}`,
    answer: { kind: "number", value: d, unit: T },
    solution: { expr: gain ? `${e}-${a}` : `${a}-${e}` },
    gloss: gain
      ? [
          `${A} starts with some ${T.en} and gets more. We know the start and the end.`,
          `${A} empieza con ${T.es} y recibe más. Conocemos el inicio y el final.`,
        ]
      : [
          `${A} starts with some ${T.en} and some go away. We know the start and the end.`,
          `${A} empieza con ${T.es} y se van algunos. Conocemos el inicio y el final.`,
        ],
    plan: gain
      ? [
          "Find how many were added: count on from the start to the end, or subtract.",
          "Halla cuántos se agregaron: cuenta desde el inicio hasta el final, o resta.",
        ]
      : [
          "Find how many went away: count back from the start to the end, or subtract.",
          "Halla cuántos se fueron: cuenta hacia atrás desde el inicio hasta el final, o resta.",
        ],
    model: "tape",
  };
}

/** The start is the unknown. P: { max, dir: "gain" | "lose" | "mix" } */
function g12_startUnknown(r, P = {}) {
  const max = P.max ?? 20;
  const gain = (P.dir ?? "mix") === "mix" ? r.chance(0.5) : P.dir === "gain";
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const T = many(nn);
  const b = r.int(2, 9);
  const e = gain ? r.int(b + 2, max) : r.int(2, max - b);
  const [gotEn, gotEs] = r.pick(JOINED);
  const [, , , pastEs, pastEn] = r.pick(LOST);
  return {
    en: gain
      ? `${A} had some ${U(T.en)}. Then ${A} ${gotEn} ${N(b)} ${C("more")}. Now ${A} has ${N(e)} ${U(T.en)}. ${Q(`How many ${U(T.en)} did ${A} have ${C("at first")}?`)}`
      : `${A} had some ${U(T.en)}. Then ${A} ${C(pastEn)} ${N(b)}. Now ${A} has ${N(e)} ${U(T.en)}. ${Q(`How many ${U(T.en)} did ${A} have ${C("at first")}?`)}`,
    es: gain
      ? `${A} tenía ${algunos(nn)} ${U(T.es)}. Luego ${A} ${gotEs} ${N(b)} ${C("más")}. Ahora ${A} tiene ${N(e)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tenía ${A} ${C("al principio")}?`)}`
      : `${A} tenía ${algunos(nn)} ${U(T.es)}. Luego ${A} ${C(pastEs)} ${N(b)}. Ahora ${A} tiene ${N(e)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tenía ${A} ${C("al principio")}?`)}`,
    answer: { kind: "number", value: gain ? e - b : e + b, unit: T },
    solution: { expr: gain ? `${e}-${b}` : `${e}+${b}` },
    gloss: [
      `${A} had some ${T.en} at the start. Then the number changed.`,
      `${A} tenía ${T.es} al inicio. Luego la cantidad cambió.`,
    ],
    plan: gain
      ? [
          "Work backward. More were added, so take them away from the end amount.",
          "Trabaja hacia atrás. Se agregaron más, así que quítalos de la cantidad final.",
        ]
      : [
          "Work backward. Some went away, so put them back with the end amount.",
          "Trabaja hacia atrás. Se fueron algunos, así que júntalos otra vez con la cantidad final.",
        ],
    model: "tape",
  };
}

// ---------------------------------------------------------------------------------------------------------------- place value
const PACKS = [
  { en: { one: "bundle", many: "bundles" }, es: { one: "paquete", many: "paquetes", g: "m" } },
  { en: { one: "box", many: "boxes" }, es: { one: "caja", many: "cajas", g: "f" } },
  { en: { one: "bag", many: "bags" }, es: { one: "bolsa", many: "bolsas", g: "f" } },
];

/** Full groups of ten and some loose ones: how many in all. */
function g12_bundles(r) {
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const pk = r.pick(PACKS);
  const t = r.int(1, 9);
  const o = r.int(1, 9);
  const T = many(nn);
  return {
    en: `${A} has ${N(t)} ${pl(t, pk).en} of ${N(10)} ${U(T.en)}. ${A} also has ${N(o)} ${C("loose")} ${U(pl(o, nn).en)}. ${Q(`How many ${U(T.en)} does ${A} have ${C("in all")}?`)}`,
    es: `${A} tiene ${N(t)} ${pl(t, pk).es} de ${N(10)} ${U(T.es)}. ${A} también tiene ${N(o)} ${U(pl(o, nn).es)} ${C(sueltos(nn))}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tiene ${A} ${C("en total")}?`)}`,
    answer: { kind: "number", value: t * 10 + o, unit: T },
    solution: { expr: `${t}*10+${o}` },
    gloss: [
      `${A} has full groups of ten and some single ones.`,
      `${A} tiene grupos completos de diez y algunos sueltos.`,
    ],
    plan: [
      "Count the tens first. Then count on the ones.",
      "Cuenta primero las decenas. Luego sigue contando las unidades.",
    ],
    model: "groups",
  };
}

/** Tens and ones build a number. */
function g12_blocksNumber(r) {
  const [A] = names(r, 1);
  const t = r.int(1, 9);
  const o = r.int(0, 9);
  const [tEn, tEs] = t === 1 ? ["ten", "decena"] : ["tens", "decenas"];
  const [oEn, oEs] = o === 1 ? ["one", "unidad"] : ["ones", "unidades"];
  return {
    en: `${A} builds a number with ${N(t)} ${C(tEn)} and ${N(o)} ${C(oEn)}. ${Q(`What number does ${A} build?`)}`,
    es: `${A} forma un número con ${N(t)} ${C(tEs)} y ${N(o)} ${C(oEs)}. ${Q(`¿Qué número forma ${A}?`)}`,
    answer: { kind: "number", value: t * 10 + o, unit: null },
    solution: { expr: `${t}*10+${o}` },
    constants: [10],
    gloss: [
      `${A} puts tens and ones together to make one number.`,
      `${A} junta decenas y unidades para formar un número.`,
    ],
    plan: [
      "Each ten is worth ten. Add the tens, then the ones.",
      "Cada decena vale diez. Suma las decenas y luego las unidades.",
    ],
    model: "groups",
  };
}

/** Put into groups of ten: how many full groups, or how many are left over. P: { ask: "tens" | "ones" } */
function g12_fullTens(r, P = {}) {
  const tens = (P.ask ?? "tens") === "tens";
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const [box] = r.sample(BUYABLE, 1);
  const t = r.int(1, 9);
  const o = r.int(1, 9);
  const n = t * 10 + o;
  const T = many(nn);
  return {
    en: `${A} has ${N(n)} ${U(T.en)}. ${A} puts ${N(10)} ${U(T.en)} in ${C("each")} ${box.en.one}. ${Q(tens ? `How many ${C("full")} ${box.en.many} does ${A} have?` : `How many ${U(T.en)} are ${C("left over")}?`)}`,
    es: `${A} tiene ${N(n)} ${U(T.es)}. ${A} pone ${N(10)} ${U(T.es)} en ${C("cada")} ${box.es.one}. ${Q(tens ? `¿${cap(cuantos(box))} ${box.es.many} ${C(llenos(box))} tiene ${A}?` : `¿${cap(cuantos(nn))} ${U(T.es)} ${C("sobran")}?`)}`,
    answer: { kind: "number", value: tens ? t : o, unit: tens ? pl(t, box) : pl(o, nn) },
    solution: { expr: tens ? `(${n}-${o})/10` : `${n}-${t}*10` },
    constants: [tens ? o : t],
    gloss: [
      `${A} makes groups of ten. Some are left over.`,
      `${A} hace grupos de diez. Sobran algunos.`,
    ],
    plan: tens
      ? [
          "Count the groups of ten you can make. The leftover ones do not make a full group.",
          "Cuenta los grupos de diez que puedes hacer. Los sueltos que sobran no forman un grupo completo.",
        ]
      : [
          "Take away the full groups of ten. What is left are the ones.",
          "Quita los grupos completos de diez. Lo que queda son las unidades.",
        ],
    model: "groups",
  };
}

/** Hundreds, tens and ones build a number. */
function g12_hto(r) {
  const [A] = names(r, 1);
  const h = r.int(1, 9);
  const t = r.int(0, 9);
  const o = r.int(0, 9);
  const words = (n, one, plural, oneEs, pluralEs) => (n === 1 ? [one, oneEs] : [plural, pluralEs]);
  const [hEn, hEs] = words(h, "hundred", "hundreds", "centena", "centenas");
  const [tEn, tEs] = words(t, "ten", "tens", "decena", "decenas");
  const [oEn, oEs] = words(o, "one", "ones", "unidad", "unidades");
  return {
    en: `${A} builds a number with ${N(h)} ${C(hEn)}, ${N(t)} ${C(tEn)} and ${N(o)} ${C(oEn)}. ${Q(`What number does ${A} build?`)}`,
    es: `${A} forma un número con ${N(h)} ${C(hEs)}, ${N(t)} ${C(tEs)} y ${N(o)} ${C(oEs)}. ${Q(`¿Qué número forma ${A}?`)}`,
    answer: { kind: "number", value: h * 100 + t * 10 + o, unit: null },
    solution: { expr: `${h}*100+${t}*10+${o}` },
    constants: [100, 10],
    gloss: [
      `${A} puts hundreds, tens and ones together to make one number.`,
      `${A} junta centenas, decenas y unidades para formar un número.`,
    ],
    plan: [
      "Each hundred is worth one hundred and each ten is worth ten. Add the three parts.",
      "Cada centena vale cien y cada decena vale diez. Suma las tres partes.",
    ],
    model: "table",
  };
}

/** The value of one digit in a 3-digit number. */
function g12_digitValue(r) {
  const [A] = names(r, 1);
  const [h, t, o] = distinct(r, 3, 1, 9);
  const at = r.pick([0, 1]);
  const d = at === 0 ? h : t;
  const place = at === 0 ? 100 : 10;
  const n = h * 100 + t * 10 + o;
  return {
    en: `${A} writes the number ${N(n)} on a card. ${Q(`What is the ${C("value")} of the digit ${N(d)} in that number?`)}`,
    es: `${A} escribe el número ${N(n)} en una tarjeta. ${Q(`¿Cuál es el ${C("valor")} del dígito ${N(d)} en ese número?`)}`,
    answer: { kind: "number", value: d * place, unit: null },
    solution: { expr: `${d}*${place}` },
    constants: [place],
    gloss: [
      `${A} writes a number. We look at what one digit is worth.`,
      `${A} escribe un número. Miramos cuánto vale uno de sus dígitos.`,
    ],
    plan: [
      "A digit is worth its number times its place. Find the place of the digit.",
      "Un dígito vale su número por su lugar. Halla el lugar del dígito.",
    ],
    model: "table",
  };
}

/** Bags of ten from a number of tens: how many bags. */
function g12_tensIn(r) {
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const [box] = r.sample(BUYABLE, 1);
  const t = r.int(12, 99);
  const T = many(nn);
  return {
    en: `${A} has ${N(t * 10)} ${U(T.en)}. ${A} puts ${N(10)} ${U(T.en)} in ${C("each")} ${box.en.one}. ${Q(`How many ${U(box.en.many)} does ${A} ${C("fill")}?`)}`,
    es: `${A} tiene ${N(t * 10)} ${U(T.es)}. ${A} pone ${N(10)} ${U(T.es)} en ${C("cada")} ${box.es.one}. ${Q(`¿${cap(cuantos(box))} ${U(box.es.many)} ${C("llena")} ${A}?`)}`,
    answer: { kind: "number", value: t, unit: many(box) },
    solution: { expr: `${t * 10}/10` },
    gloss: [
      `${A} puts a large group into ${box.en.many} of ten.`,
      `${A} pone un grupo grande en ${box.es.many} de diez.`,
    ],
    plan: [
      "Each group holds ten. See how many groups of ten fit in the total.",
      "Cada grupo tiene diez. Mira cuántos grupos de diez caben en el total.",
    ],
    model: "groups",
  };
}

// ---------------------------------------------------------------------------------------------------------------- comparing
/** Who has more or fewer, or whose card shows the greater number. P: { ask: "more" | "fewer", lo, max } */
function g12_whoHas(r, P = {}) {
  const more = (P.ask ?? "more") === "more";
  const [A, B] = names(r, 2);
  const [a, b] = closePair(r, P.lo ?? 11, P.max ?? 99);
  const [nn] = nouns(r);
  const T = many(nn);
  const card = r.chance(0.4);
  const win = more ? Math.max(a, b) : Math.min(a, b);
  return {
    en: card
      ? `${A}'s card shows ${N(a)}. ${B}'s card shows ${N(b)}. ${Q(`Whose card shows the ${C(more ? "greater" : "smaller")} number?`)}`
      : `${A} has ${N(a)} ${U(T.en)}. ${B} has ${N(b)} ${U(T.en)}. ${Q(`Who has ${C(more ? "more" : "fewer")} ${U(T.en)}?`)}`,
    es: card
      ? `La tarjeta de ${A} muestra ${N(a)}. La tarjeta de ${B} muestra ${N(b)}. ${Q(`¿La tarjeta de quién muestra el número ${C(more ? "mayor" : "menor")}?`)}`
      : `${A} tiene ${N(a)} ${U(T.es)}. ${B} tiene ${N(b)} ${U(T.es)}. ${Q(`¿Quién tiene ${C(more ? "más" : "menos")} ${U(T.es)}?`)}`,
    answer: { kind: "choice", options: opts([A, B]), index: win === a ? 0 : 1 },
    solution: { pick: { values: [String(a), String(b)], rule: more ? "max" : "min" } },
    work: [
      `Compare ${a} and ${b}. The ${more ? "greater" : "smaller"} number is ${win}.`,
      `Compara ${a} y ${b}. El número ${more ? "mayor" : "menor"} es ${win}.`,
    ],
    gloss: [
      `Two people each have an amount. We find who has the ${more ? "bigger" : "smaller"} number.`,
      `Dos personas tienen una cantidad cada una. Buscamos quién tiene el número ${more ? "mayor" : "menor"}.`,
    ],
    plan: [
      "Compare the biggest place first. If those are the same, compare the next place.",
      "Compara primero el lugar más grande. Si son iguales, compara el lugar siguiente.",
    ],
    model: "bars",
  };
}

/** Is a comparing statement right? P: { dir: "greater" | "less", lo, max } */
function g12_yesNoCompare(r, P = {}) {
  const greater = (P.dir ?? "greater") === "greater";
  const [A] = names(r, 1);
  const [a, b] = closePair(r, P.lo ?? 11, P.max ?? 99);
  const right = greater ? a > b : a < b;
  return {
    en: `${A} says ${N(a)} is ${C(greater ? "greater than" : "less than")} ${N(b)}. ${Q(`Is ${A} right?`)}`,
    es: `${A} dice que ${N(a)} es ${C(greater ? "mayor que" : "menor que")} ${N(b)}. ${Q(`¿Tiene ${A} razón?`)}`,
    answer: { kind: "choice", options: YES_NO, index: right ? 0 : 1 },
    solution: { truth: `${a}${greater ? ">" : "<"}${b}` },
    work: [
      `${a} is ${a > b ? "greater" : "less"} than ${b}, so ${A} is ${right ? "right" : "not right"}.`,
      `${a} es ${a > b ? "mayor" : "menor"} que ${b}, así que ${A} ${right ? "tiene razón" : "no tiene razón"}.`,
    ],
    gloss: [
      `${A} compares two numbers. We check if ${A} is right.`,
      `${A} compara dos números. Revisamos si ${A} tiene razón.`,
    ],
    plan: [
      "Compare the biggest place first. Then say if the sentence is true.",
      "Compara primero el lugar más grande. Luego di si la oración es verdadera.",
    ],
    model: "numberline",
  };
}

/** Three people with 3-digit amounts: who has the most or fewest. P: { ask: "most" | "fewest" } */
function g12_greatest3(r, P = {}) {
  const most = (P.ask ?? "most") === "most";
  const list = names(r, 3);
  const [nn] = nouns(r);
  const T = many(nn);
  const h = r.int(1, 9);
  const vals = r.chance(0.6) ? distinct(r, 3, h * 100, h * 100 + 99) : distinct(r, 3, 100, 999);
  const win = most ? Math.max(...vals) : Math.min(...vals);
  const parts = (k) =>
    list
      .map((nm, i) => `${nm} ${k === "en" ? "has" : "tiene"} ${N(vals[i])} ${U(T[k])}.`)
      .join(" ");
  return {
    en: `${parts("en")} ${Q(`Who has the ${C(most ? "most" : "fewest")} ${U(T.en)}?`)}`,
    es: `${parts("es")} ${Q(`¿Quién tiene ${C(most ? "más" : "menos")} ${U(T.es)}?`)}`,
    answer: { kind: "choice", options: opts(list), index: vals.indexOf(win) },
    solution: { pick: { values: vals.map(String), rule: most ? "max" : "min" } },
    work: [
      `The ${most ? "greatest" : "least"} number is ${win}.`,
      `El número ${most ? "mayor" : "menor"} es ${win}.`,
    ],
    gloss: [
      `Three people each have some ${T.en}. We look for the ${most ? "most" : "fewest"}.`,
      `Tres personas tienen ${T.es}. Buscamos quién tiene ${most ? "más" : "menos"}.`,
    ],
    plan: [
      "Compare the hundreds first. If they are the same, compare the tens, then the ones.",
      "Compara primero las centenas. Si son iguales, compara las decenas y luego las unidades.",
    ],
    model: "bars",
  };
}

// ---------------------------------------------------------------------------------------------------------------- equality
/** Add to one side of a balance so both sides are equal. */
function g12_balanceAdd(r, P = {}) {
  const max = P.max ?? 20;
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const T = many(nn);
  const a = r.int(2, max - 5);
  const b = r.int(2, max - a);
  const c = r.int(3, a + b - 1);
  return {
    en: `${A} puts ${N(a)} ${U(T.en)} and ${N(b)} ${U(T.en)} on one side of a balance. ${A} puts ${N(c)} ${U(T.en)} on the other side. ${Q(`How many ${C("more")} ${U(T.en)} must ${A} add so both sides are ${C("equal")}?`)}`,
    es: `${A} pone ${N(a)} ${U(T.es)} y ${N(b)} ${U(T.es)} en un lado de una balanza. ${A} pone ${N(c)} ${U(T.es)} en el otro lado. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} ${C("más")} debe agregar ${A} para que los dos lados sean ${C("iguales")}?`)}`,
    answer: { kind: "number", value: a + b - c, unit: T },
    solution: { expr: `${a}+${b}-${c}` },
    gloss: [
      "A balance is level when both sides hold the same amount.",
      "Una balanza está nivelada cuando los dos lados tienen la misma cantidad.",
    ],
    plan: [
      "Find the total on the first side. Then find how many more the other side needs to match it.",
      "Halla el total del primer lado. Luego halla cuántos más necesita el otro lado para igualarlo.",
    ],
    model: "balance",
  };
}

/** Two people with the same total: find the missing part. */
function g12_sameTotal(r, P = {}) {
  const max = P.max ?? 20;
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  const T = many(nn);
  const a = r.int(2, max - 6);
  const b = r.int(2, max - a - 2);
  const c = r.int(2, a + b - 2);
  return {
    en: `${A} puts ${N(a)} ${U(T.en)} in a red cup and ${N(b)} ${U(T.en)} in a blue cup. ${B} puts ${N(c)} ${U(T.en)} in a red cup and some in a blue cup. ${A} and ${B} have the ${C("same")} number ${C("in all")}. ${Q(`How many ${U(T.en)} are in ${B}'s blue cup?`)}`,
    es: `${A} pone ${N(a)} ${U(T.es)} en un vaso rojo y ${N(b)} ${U(T.es)} en un vaso azul. ${B} pone ${N(c)} ${U(T.es)} en un vaso rojo y ${algunos(nn)} en un vaso azul. ${A} y ${B} tienen la ${C("misma")} cantidad ${C("en total")}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} hay en el vaso azul de ${B}?`)}`,
    answer: { kind: "number", value: a + b - c, unit: T },
    solution: { expr: `${a}+${b}-${c}` },
    gloss: [
      "Both people end up with the same total. One part is missing.",
      "Las dos personas terminan con el mismo total. Falta una parte.",
    ],
    plan: [
      "Find the first total. The other total is the same, so find the part that is missing.",
      "Halla el primer total. El otro total es igual, así que halla la parte que falta.",
    ],
    model: "balance",
  };
}

/** Is a number sentence true? Both sides are sums or a sum and a difference. */
function g12_isEqual(r, P = {}) {
  const max = P.max ?? 20;
  const [A] = names(r, 1);
  const a = r.int(2, max - 8);
  const b = r.int(2, max - a - 1);
  const total = a + b;
  const right = r.chance(0.5);
  const target = right ? total : Math.max(4, total + r.pick([-3, -2, -1, 1, 2, 3]));
  const sub = r.chance(0.4);
  const d = r.int(2, max - target);
  const c = sub ? target + d : r.int(2, target - 2);
  const e = sub ? d : target - c;
  const op = sub ? "−" : "+";
  const left = `${N(a)} + ${N(b)}`;
  const rightText = `${N(c)} ${op} ${N(e)}`;
  const same = c + (sub ? -e : e) === total;
  return {
    en: `${A} says ${left} is the ${C("same")} as ${rightText}. ${Q(`Is ${A} right?`)}`,
    es: `${A} dice que ${left} es ${C("igual")} a ${rightText}. ${Q(`¿Tiene ${A} razón?`)}`,
    answer: { kind: "choice", options: YES_NO, index: same ? 0 : 1 },
    solution: { truth: `${a}+${b}==${c}${sub ? "-" : "+"}${e}` },
    work: [
      `${a} + ${b} = ${total} and ${c} ${op} ${e} = ${c + (sub ? -e : e)}, so ${A} is ${same ? "right" : "not right"}.`,
      `${a} + ${b} = ${total} y ${c} ${op} ${e} = ${c + (sub ? -e : e)}, así que ${A} ${same ? "tiene razón" : "no tiene razón"}.`,
    ],
    gloss: [
      `${A} says two number sentences have the same value.`,
      `${A} dice que dos operaciones valen lo mismo.`,
    ],
    plan: [
      "Work out each side by itself. Then see if the two answers match.",
      "Resuelve cada lado por separado. Luego mira si las dos respuestas coinciden.",
    ],
    model: "balance",
  };
}

// ---------------------------------------------------------------------------------------------------------------- length
const LEN_UNITS = {
  ns: [
    { en: { one: "paper clip", many: "paper clips" }, es: { one: "clip", many: "clips", g: "m" } },
    { en: { one: "cube", many: "cubes" }, es: { one: "cubo", many: "cubos", g: "m" } },
    { en: { one: "block", many: "blocks" }, es: { one: "bloque", many: "bloques", g: "m" } },
  ],
  cm: [
    {
      en: { one: "centimeter", many: "centimeters" },
      es: { one: "centímetro", many: "centímetros", g: "m" },
    },
  ],
  in: [{ en: { one: "inch", many: "inches" }, es: { one: "pulgada", many: "pulgadas", g: "f" } }],
};
const OBJS = [
  { en: "pencil", es: "lápiz", g: "m" },
  { en: "ribbon", es: "cinta", g: "f" },
  { en: "string", es: "cuerda", g: "f" },
  { en: "stick", es: "palito", g: "m" },
  { en: "leaf", es: "hoja", g: "f" },
  { en: "book", es: "libro", g: "m" },
  { en: "rope", es: "soga", g: "f" },
  { en: "crayon", es: "crayón", g: "m" },
];
const lenGloss = [
  [
    "Two things are measured with the same unit. We use the numbers to compare or join them.",
    "Dos cosas se miden con la misma unidad. Usamos los números para compararlas o juntarlas.",
  ],
];
const objsFor = (P) => (P.units && P.units !== "ns" ? OBJS.slice(0, 5) : OBJS);
const lenUnit = (r, P) => r.pick(LEN_UNITS[P.units ?? "ns"]);

/** How many longer or shorter one thing is. P: { units: "ns" | "cm" | "in", max } */
function g12_lengthDiff(r, P = {}) {
  const u = lenUnit(r, P);
  const max = P.max ?? 12;
  const [o1, o2] = r.sample(objsFor(P), 2);
  const b = r.int(3, max - 3);
  const a = r.int(b + 2, max);
  const longer = r.chance(0.5);
  const T = many(u);
  return {
    en: `A ${o1.en} is ${N(a)} ${U(T.en)} long. A ${o2.en} is ${N(b)} ${U(T.en)} long. ${Q(longer ? `How many ${U(T.en)} ${C("longer")} is the ${o1.en} than the ${o2.en}?` : `How many ${U(T.en)} ${C("shorter")} is the ${o2.en} than the ${o1.en}?`)}`,
    es: `${cap(un(o1))} ${o1.es} mide ${N(a)} ${U(T.es)} de largo. ${cap(un(o2))} ${o2.es} mide ${N(b)} ${U(T.es)} de largo. ${Q(longer ? `¿${cap(cuantos(u))} ${U(T.es)} ${C("más")} mide ${el(o1)} ${o1.es} que ${el(o2)} ${o2.es}?` : `¿${cap(cuantos(u))} ${U(T.es)} ${C("menos")} mide ${el(o2)} ${o2.es} que ${el(o1)} ${o1.es}?`)}`,
    answer: { kind: "number", value: a - b, unit: T },
    solution: { expr: `${a}-${b}` },
    gloss: lenGloss[0],
    plan: [
      "To find how much longer or shorter, find the difference: subtract the smaller length from the larger.",
      "Para hallar cuánto más largo o más corto, halla la diferencia: resta la longitud menor de la mayor.",
    ],
    model: "bars",
  };
}

/** One length from another: some longer or shorter than a known length. */
function g12_lengthFrom(r, P = {}) {
  const u = lenUnit(r, P);
  const max = P.max ?? 12;
  const [o1, o2] = r.sample(objsFor(P), 2);
  const longer = r.chance(0.5);
  const d = r.int(2, 8);
  const a = longer ? r.int(3, max - d) : r.int(d + 3, max);
  const T = many(u);
  return {
    en: `A ${o1.en} is ${N(a)} ${U(T.en)} long. A ${o2.en} is ${N(d)} ${U(T.en)} ${C(longer ? "longer" : "shorter")} than the ${o1.en}. ${Q(`How many ${U(T.en)} long is the ${o2.en}?`)}`,
    es: `${cap(un(o1))} ${o1.es} mide ${N(a)} ${U(T.es)} de largo. ${cap(un(o2))} ${o2.es} mide ${N(d)} ${U(T.es)} ${C(longer ? "más" : "menos")} que ${el(o1)} ${o1.es}. ${Q(`¿${cap(cuantos(u))} ${U(T.es)} de largo mide ${el(o2)} ${o2.es}?`)}`,
    answer: { kind: "number", value: longer ? a + d : a - d, unit: T },
    solution: { expr: `${a}${longer ? "+" : "-"}${d}` },
    gloss: lenGloss[0],
    plan: longer
      ? [
          "Longer means more length, so add to the length you know.",
          "Más largo significa más longitud, así que suma a la longitud que conoces.",
        ]
      : [
          "Shorter means less length, so take away from the length you know.",
          "Más corto significa menos longitud, así que resta a la longitud que conoces.",
        ],
    model: "bars",
  };
}

/** Two things placed end to end. */
function g12_endToEnd(r, P = {}) {
  const u = lenUnit(r, P);
  const max = P.max ?? 12;
  const [A] = names(r, 1);
  const [o1, o2] = r.sample(objsFor(P), 2);
  const a = r.int(3, max - 3);
  const b = r.int(3, max - a);
  const T = many(u);
  return {
    en: `A ${o1.en} is ${N(a)} ${U(T.en)} long. A ${o2.en} is ${N(b)} ${U(T.en)} long. ${A} puts them ${C("end to end")}. ${Q(`How many ${U(T.en)} long is the line?`)}`,
    es: `${cap(un(o1))} ${o1.es} mide ${N(a)} ${U(T.es)} de largo. ${cap(un(o2))} ${o2.es} mide ${N(b)} ${U(T.es)} de largo. ${A} los pone ${C("extremo con extremo")}. ${Q(`¿${cap(cuantos(u))} ${U(T.es)} de largo mide la línea?`)}`,
    answer: { kind: "number", value: a + b, unit: T },
    solution: { expr: `${a}+${b}` },
    gloss: [
      "Two lengths are placed in one line, so the line is as long as both together.",
      "Dos longitudes se ponen en una línea, así que la línea mide lo que miden las dos juntas.",
    ],
    plan: [
      "Put the two lengths together, so add them.",
      "Junta las dos longitudes, así que súmalas.",
    ],
    model: "tape",
  };
}

/** Which of three things is the longest or shortest. P: { ask: "longest" | "shortest", units, max } */
function g12_longest(r, P = {}) {
  const longest = (P.ask ?? "longest") === "longest";
  const u = lenUnit(r, P);
  const objs = r.sample(objsFor(P), 3);
  const vals = distinct(r, 3, 3, P.max ?? 12);
  const T = many(u);
  const win = longest ? Math.max(...vals) : Math.min(...vals);
  const line = (k) =>
    objs
      .map((o, i) =>
        k === "en"
          ? `A ${o.en} is ${N(vals[i])} ${U(T.en)} long.`
          : `${cap(un(o))} ${o.es} mide ${N(vals[i])} ${U(T.es)} de largo.`,
      )
      .join(" ");
  return {
    en: `${line("en")} ${Q(`Which one is the ${C(longest ? "longest" : "shortest")}?`)}`,
    es: `${line("es")} ${Q(`¿Cuál mide ${C(longest ? "más" : "menos")}?`)}`,
    answer: {
      kind: "choice",
      options: objs.map((o) => ({ en: `The ${o.en}`, es: `${cap(el(o))} ${o.es}` })),
      index: vals.indexOf(win),
    },
    solution: { pick: { values: vals.map(String), rule: longest ? "max" : "min" } },
    work: [
      `The ${longest ? "greatest" : "least"} length is ${win}.`,
      `La longitud ${longest ? "mayor" : "menor"} es ${win}.`,
    ],
    gloss: [
      "Three things are measured with the same unit. We compare the lengths.",
      "Tres cosas se miden con la misma unidad. Comparamos las longitudes.",
    ],
    plan: [
      `Compare the numbers. ${longest ? "The greatest" : "The least"} number is ${longest ? "the longest" : "the shortest"}.`,
      `Compara los números. El número ${longest ? "mayor" : "menor"} es el ${longest ? "más largo" : "más corto"}.`,
    ],
    model: "bars",
  };
}

/** Read a length from a ruler that does not start at zero. P: { units: "cm" | "in", max } */
function g12_rulerSpan(r, P = {}) {
  const u = r.pick(LEN_UNITS[P.units ?? "cm"]);
  const [o] = r.sample(objsFor(P), 1);
  const s = r.int(1, 5);
  const e = r.int(s + 3, P.max ?? 12);
  const T = many(u);
  return {
    en: `A ${o.en} is on a ruler. The ${C("left end")} is at the ${N(s)} mark. The ${C("right end")} is at the ${N(e)} mark. ${Q(`How many ${U(T.en)} long is the ${o.en}?`)}`,
    es: `${cap(un(o))} ${o.es} está sobre una regla. El ${C("extremo izquierdo")} está en la marca ${N(s)}. El ${C("extremo derecho")} está en la marca ${N(e)}. ${Q(`¿${cap(cuantos(u))} ${U(T.es)} de largo mide ${el(o)} ${o.es}?`)}`,
    answer: { kind: "number", value: e - s, unit: T },
    solution: { expr: `${e}-${s}` },
    gloss: [
      "A ruler shows where something starts and where it ends.",
      "Una regla muestra dónde empieza algo y dónde termina.",
    ],
    plan: [
      "The length is the distance from one end to the other, so subtract the smaller mark from the larger.",
      "La longitud es la distancia de un extremo al otro, así que resta la marca menor de la mayor.",
    ],
    model: "numberline",
  };
}

// ---------------------------------------------------------------------------------------------------------------- time
const DURATION = {
  hours: (r) => {
    const d = r.int(1, 3);
    return {
      min: d * 60,
      en: `${N(d)} ${U(d === 1 ? "hour" : "hours")}`,
      es: `${N(d)} ${U(d === 1 ? "hora" : "horas")}`,
    };
  },
  half: () => ({ min: 30, en: `${N(30)} ${U("minutes")}`, es: `${N(30)} ${U("minutos")}` }),
  five: (r) => {
    const d = r.int(1, 11) * 5;
    return { min: d, en: `${N(d)} ${U("minutes")}`, es: `${N(d)} ${U("minutos")}` };
  },
};
const startTime = (r, mode) => [r.int(1, 12), mode === "five" ? r.int(0, 11) * 5 : r.pick([0, 30])];
const timePlan = (mode, later) => {
  const unit = mode === "hours" ? ["hours", "las horas"] : ["minutes", "los minutos"];
  const unitEs =
    mode === "hours" ? "Los minutos no cambian." : "Pasa a la hora siguiente si hace falta.";
  return later
    ? [
        `Count on the ${unit[0]} from the start time.${mode === "hours" ? " The minutes stay the same." : " Go to the next hour if you need to."}`,
        `Cuenta ${unit[1]} desde la hora de inicio. ${unitEs}`,
      ]
    : [
        `Count back the ${unit[0]} from the time now.${mode === "hours" ? " The minutes stay the same." : " Go to the hour before if you need to."}`,
        `Cuenta hacia atrás ${unit[1]} desde la hora de ahora. ${mode === "hours" ? unitEs : "Pasa a la hora anterior si hace falta."}`,
      ];
};
const LATER = [
  (T, D, h) => ({
    en: `The bus leaves at ${T}. The ride ${C("takes")} ${D.en}. ${Q("What time does the bus arrive?")}`,
    es: `El autobús sale ${aLas(h)} ${T}. El viaje ${C("dura")} ${D.es}. ${Q("¿A qué hora llega el autobús?")}`,
  }),
  (T, D, h) => ({
    en: `Class starts at ${T}. Class ${C("lasts")} ${D.en}. ${Q("What time does class end?")}`,
    es: `La clase empieza ${aLas(h)} ${T}. La clase ${C("dura")} ${D.es}. ${Q("¿A qué hora termina la clase?")}`,
  }),
  (T, D, h) => ({
    en: `The movie starts at ${T}. The movie ${C("lasts")} ${D.en}. ${Q("What time does the movie end?")}`,
    es: `La película empieza ${aLas(h)} ${T}. La película ${C("dura")} ${D.es}. ${Q("¿A qué hora termina la película?")}`,
  }),
  (T, D, h, A) => ({
    en: `${A} leaves home at ${T}. The walk ${C("takes")} ${D.en}. ${Q(`What time does ${A} get to school?`)}`,
    es: `${A} sale de casa ${aLas(h)} ${T}. La caminata ${C("dura")} ${D.es}. ${Q(`¿A qué hora llega ${A} a la escuela?`)}`,
  }),
];
const AGO = [
  (T, D, h, A) => ({
    en: `It is ${T} now. ${A} started reading ${D.en} ${C("ago")}. ${Q(`What time did ${A} start reading?`)}`,
    es: `Ahora ${esHora(h)} ${T}. ${A} empezó a leer ${C("hace")} ${D.es}. ${Q(`¿A qué hora empezó ${A} a leer?`)}`,
  }),
  (T, D, h, A) => ({
    en: `It is ${T} now. ${A} left home ${D.en} ${C("ago")}. ${Q(`What time did ${A} leave home?`)}`,
    es: `Ahora ${esHora(h)} ${T}. ${A} salió de casa ${C("hace")} ${D.es}. ${Q(`¿A qué hora salió ${A} de casa?`)}`,
  }),
  (T, D, h, A) => ({
    en: `It is ${T} now. ${A} woke up ${D.en} ${C("ago")}. ${Q(`What time did ${A} wake up?`)}`,
    es: `Ahora ${esHora(h)} ${T}. ${A} se despertó ${C("hace")} ${D.es}. ${Q(`¿A qué hora se despertó ${A}?`)}`,
  }),
  (T, D, h) => ({
    en: `It is ${T} now. The game started ${D.en} ${C("ago")}. ${Q("What time did the game start?")}`,
    es: `Ahora ${esHora(h)} ${T}. El juego empezó ${C("hace")} ${D.es}. ${Q("¿A qué hora empezó el juego?")}`,
  }),
];

/** The time something ends. P: { mode: "hours" | "half" | "five" } */
function g12_timeLater(r, P = {}) {
  const mode = P.mode ?? "hours";
  const [h, m] = startTime(r, mode);
  const D = DURATION[mode](r);
  const t = clock(h, m);
  const end = addMin(h, m, D.min);
  const [A] = names(r, 1);
  return {
    ...r.pick(LATER)(N(t), D, h, A),
    answer: { kind: "time", value: end },
    solution: { time: { start: t, plus: D.min } },
    work: [`${t} plus ${D.min} minutes is ${end}.`, `${t} más ${D.min} minutos es ${end}.`],
    gloss: [
      "Something starts at one time and lasts a while. We want the time it ends.",
      "Algo empieza a una hora y dura un rato. Queremos la hora en que termina.",
    ],
    plan: timePlan(mode, true),
    model: "clock",
    noExtra: true,
  };
}

/** The time something started, from the time now. P: { mode: "hours" | "half" | "five" } */
function g12_timeAgo(r, P = {}) {
  const mode = P.mode ?? "hours";
  const [h, m] = startTime(r, mode);
  const D = DURATION[mode](r);
  const t = clock(h, m);
  const start = addMin(h, m, -D.min);
  const [A] = names(r, 1);
  return {
    ...r.pick(AGO)(N(t), D, h, A),
    answer: { kind: "time", value: start },
    solution: { time: { start: t, minus: D.min } },
    work: [`${t} minus ${D.min} minutes is ${start}.`, `${t} menos ${D.min} minutos es ${start}.`],
    gloss: [
      "We know the time now and how long ago something began. We want the time it began.",
      "Sabemos la hora de ahora y hace cuánto empezó algo. Queremos la hora en que empezó.",
    ],
    plan: timePlan(mode, false),
    model: "clock",
    noExtra: true,
  };
}

/** Read the time from the two hands. P: { mode: "half" | "five" } */
function g12_clockRead(r, P = {}) {
  const five = (P.mode ?? "half") === "five";
  const h = r.int(1, 12);
  const m = five ? r.int(0, 11) * 5 : r.pick([0, 30]);
  const next = (h % 12) + 1;
  const long = m === 0 ? 12 : m / 5;
  const value = clock(h, m);
  return {
    en: `The ${C("short hand")} ${m === 0 ? `points to ${N(h)}` : `is between ${N(h)} and ${N(next)}`}. The ${C("long hand")} points to ${N(long)}. ${Q("What time is it?")}`,
    es: `La manecilla ${C("corta")} ${m === 0 ? `señala el ${N(h)}` : `está entre el ${N(h)} y el ${N(next)}`}. La manecilla ${C("larga")} señala el ${N(long)}. ${Q("¿Qué hora es?")}`,
    answer: { kind: "time", value },
    solution: { time: { start: value, plus: 0 } },
    work: [
      `The hour is ${h}. The minutes are ${m}. The time is ${value}.`,
      `La hora es ${h}. Los minutos son ${m}. La hora es ${value}.`,
    ],
    gloss: [
      "A clock has a short hand for the hour and a long hand for the minutes.",
      "Un reloj tiene una manecilla corta para la hora y una larga para los minutos.",
    ],
    plan: five
      ? [
          "The short hand tells the hour. For the long hand, count by fives around the clock.",
          "La manecilla corta dice la hora. Para la larga, cuenta de cinco en cinco alrededor del reloj.",
        ]
      : [
          "The short hand tells the hour. The long hand at the top is o'clock, and at the bottom is half past.",
          "La manecilla corta dice la hora. La larga arriba es en punto, y abajo es y media.",
        ],
    model: "clock",
    noExtra: true,
  };
}

const EVENTS = [
  { en: "movie", es: "película", g: "f" },
  { en: "class", es: "clase", g: "f" },
  { en: "game", es: "juego", g: "m" },
  { en: "party", es: "fiesta", g: "f" },
];
/** Minutes between a start and an end time in the same hour. */
function g12_elapsed(r) {
  const h = r.int(1, 12);
  const m1 = r.int(0, 10) * 5;
  const m2 = r.int(m1 / 5 + 1, 11) * 5;
  const ev = r.pick(EVENTS);
  const [t1, t2] = [clock(h, m1), clock(h, m2)];
  return {
    en: `The ${ev.en} ${C("starts at")} ${N(t1)} and ${C("ends at")} ${N(t2)}. ${Q(`How many ${U("minutes")} does the ${ev.en} last?`)}`,
    es: `${cap(el(ev))} ${ev.es} ${C("empieza")} ${aLas(h)} ${N(t1)} y ${C("termina")} ${aLas(h)} ${N(t2)}. ${Q(`¿Cuántos ${U("minutos")} dura ${el(ev)} ${ev.es}?`)}`,
    answer: { kind: "number", value: m2 - m1, unit: { en: "minutes", es: "minutos" } },
    solution: { expr: `${m2}-${m1}` },
    gloss: [
      "Something starts and ends in the same hour. We want how long it lasts.",
      "Algo empieza y termina en la misma hora. Queremos saber cuánto dura.",
    ],
    plan: [
      "Find how many minutes pass from the start to the end, so subtract the start minutes from the end minutes.",
      "Halla cuántos minutos pasan del inicio al final, así que resta los minutos del inicio a los del final.",
    ],
    model: "clock",
    noExtra: true,
  };
}

// ---------------------------------------------------------------------------------------------------------------- shapes
const SHAPES = [
  { en: ["triangle", "triangles"], es: ["triángulo", "triángulos"], k: 3 },
  { en: ["square", "squares"], es: ["cuadrado", "cuadrados"], k: 4 },
  { en: ["rectangle", "rectangles"], es: ["rectángulo", "rectángulos"], k: 4 },
  { en: ["hexagon", "hexagons"], es: ["hexágono", "hexágonos"], k: 6 },
];
const PARTS = {
  sides: { en: "sides", es: { many: "lados", g: "m" } },
  corners: { en: "corners", es: { many: "esquinas", g: "f" } },
};
const shapeGloss = [
  [
    "Shapes have sides and corners. We count the parts.",
    "Las figuras tienen lados y esquinas. Contamos las partes.",
  ],
];

/** How many sides or corners in a group of one kind of shape. P: { part: "sides" | "corners" } */
function g12_partsTotal(r, P = {}) {
  const part = PARTS[P.part ?? r.pick(["sides", "corners"])];
  const sh = r.pick(SHAPES);
  const n = r.int(2, 5);
  const [A] = names(r, 1);
  const f = r.int(0, 2);
  return {
    en: `${[`${A} draws`, `${A} makes a picture with`, `${A} cuts`][f]} ${N(n)} ${sh.en[1]}${f === 2 ? " out of paper" : ""}. ${Q(`How many ${U(part.en)} do the ${sh.en[1]} have ${C("in all")}?`)}`,
    es: `${[`${A} dibuja`, `${A} hace un dibujo con`, `${A} recorta`][f]} ${N(n)} ${sh.es[1]}${f === 2 ? " de papel" : ""}. ${Q(`¿${cap(cuantos(part))} ${U(part.es.many)} tienen los ${sh.es[1]} ${C("en total")}?`)}`,
    answer: { kind: "number", value: n * sh.k, unit: { en: part.en, es: part.es.many } },
    solution: { expr: `${n}*${sh.k}` },
    constants: [sh.k],
    gloss: shapeGloss[0],
    plan: [
      "Every shape has the same number of parts. Count the groups of parts, so multiply or add.",
      "Cada figura tiene la misma cantidad de partes. Cuenta los grupos de partes, así que multiplica o suma.",
    ],
    model: "shape",
  };
}

/** Sides or corners of two kinds of shape together. P: { part } */
function g12_partsMix(r, P = {}) {
  const part = PARTS[P.part ?? r.pick(["sides", "corners"])];
  const [s1, s2] = r.sample(SHAPES, 2);
  const n1 = r.int(1, 4);
  const n2 = r.int(1, 4);
  const [A] = names(r, 1);
  const pick = (s, n, k) => s[k][n === 1 ? 0 : 1];
  return {
    en: `${A} draws ${N(n1)} ${pick(s1, n1, "en")} and ${N(n2)} ${pick(s2, n2, "en")}. ${Q(`How many ${U(part.en)} are there ${C("in all")}?`)}`,
    es: `${A} dibuja ${N(n1)} ${pick(s1, n1, "es")} y ${N(n2)} ${pick(s2, n2, "es")}. ${Q(`¿${cap(cuantos(part))} ${U(part.es.many)} hay ${C("en total")}?`)}`,
    answer: {
      kind: "number",
      value: n1 * s1.k + n2 * s2.k,
      unit: { en: part.en, es: part.es.many },
    },
    solution: { expr: `${n1}*${s1.k}+${n2}*${s2.k}` },
    constants: [s1.k, s2.k],
    gloss: shapeGloss[0],
    plan: [
      "Count the parts of each kind of shape. Then put the two totals together.",
      "Cuenta las partes de cada clase de figura. Luego junta los dos totales.",
    ],
    model: "shape",
  };
}

/** Whose shape has more or fewer sides or corners. P: { part, ask } */
function g12_whoseShape(r, P = {}) {
  const part = PARTS[P.part ?? r.pick(["sides", "corners"])];
  const more = (P.ask ?? "more") === "more";
  const [A, B] = names(r, 2);
  const [a, b] = distinct(r, 2, 3, 8);
  const win = more ? Math.max(a, b) : Math.min(a, b);
  return {
    en: `${A} draws a shape with ${N(a)} ${U(part.en)}. ${B} draws a shape with ${N(b)} ${U(part.en)}. ${Q(`Whose shape has ${C(more ? "more" : "fewer")} ${part.en}?`)}`,
    es: `${A} dibuja una figura con ${N(a)} ${U(part.es.many)}. ${B} dibuja una figura con ${N(b)} ${U(part.es.many)}. ${Q(`¿La figura de quién tiene ${C(more ? "más" : "menos")} ${part.es.many}?`)}`,
    answer: { kind: "choice", options: opts([A, B]), index: win === a ? 0 : 1 },
    solution: { pick: { values: [String(a), String(b)], rule: more ? "max" : "min" } },
    work: [
      `${win} is the ${more ? "greater" : "smaller"} number.`,
      `${win} es el número ${more ? "mayor" : "menor"}.`,
    ],
    gloss: [
      "Two people draw shapes. We compare how many parts each shape has.",
      "Dos personas dibujan figuras. Comparamos cuántas partes tiene cada figura.",
    ],
    plan: ["Compare the two numbers of parts.", "Compara los dos números de partes."],
    model: "shape",
  };
}

/** Is a statement about a shape right? */
function g12_shapeRight(r) {
  const part = PARTS[r.pick(["sides", "corners"])];
  const sh = r.pick(SHAPES);
  const [A] = names(r, 1);
  const k = r.chance(0.5) ? sh.k : r.pick([3, 4, 5, 6, 7, 8].filter((x) => x !== sh.k));
  return {
    en: `${A} says a ${C(sh.en[0])} has ${N(k)} ${U(part.en)}. ${Q(`Is ${A} right?`)}`,
    es: `${A} dice que un ${C(sh.es[0])} tiene ${N(k)} ${U(part.es.many)}. ${Q(`¿Tiene ${A} razón?`)}`,
    answer: { kind: "choice", options: YES_NO, index: k === sh.k ? 0 : 1 },
    solution: { truth: `${sh.k}==${k}` },
    work: [
      `A ${sh.en[0]} has ${sh.k} ${part.en}, so ${A} is ${k === sh.k ? "right" : "not right"}.`,
      `Un ${sh.es[0]} tiene ${sh.k} ${part.es.many}, así que ${A} ${k === sh.k ? "tiene razón" : "no tiene razón"}.`,
    ],
    gloss: [
      `${A} says how many parts a shape has. We check it.`,
      `${A} dice cuántas partes tiene una figura. Lo revisamos.`,
    ],
    plan: [
      "Picture the shape and count its parts. Then compare with what is said.",
      "Imagina la figura y cuenta sus partes. Luego compara con lo que se dice.",
    ],
    model: "shape",
  };
}

// ---------------------------------------------------------------------------------------------------------------- strategies and groups
const FRAME_BOX = BUYABLE;

/** Doubles: the same number twice. P: { max } */
function g12_doubles(r, P = {}) {
  const a = r.int(2, P.max ?? 9);
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  const T = many(nn);
  const f = r.int(0, 2);
  const en = [
    `${A} has ${N(a)} ${U(T.en)}. ${B} has the ${C("same")} number. ${Q(`How many ${U(T.en)} do ${A} and ${B} have ${C("in all")}?`)}`,
    `${A} holds ${N(a)} ${U(T.en)} in ${C("each")} hand. ${Q(`How many ${U(T.en)} does ${A} hold ${C("in all")}?`)}`,
    `${A} puts ${N(a)} ${U(T.en)} on one plate and ${N(a)} ${U(T.en)} on ${C("another")} plate. ${Q(`How many ${U(T.en)} are on the plates ${C("in all")}?`)}`,
  ][f];
  const es = [
    `${A} tiene ${N(a)} ${U(T.es)}. ${B} tiene la ${C("misma")} cantidad. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tienen ${A} y ${B} ${C("en total")}?`)}`,
    `${A} sostiene ${N(a)} ${U(T.es)} en ${C("cada")} mano. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} sostiene ${A} ${C("en total")}?`)}`,
    `${A} pone ${N(a)} ${U(T.es)} en un plato y ${N(a)} ${U(T.es)} en ${C("otro")} plato. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} hay en los platos ${C("en total")}?`)}`,
  ][f];
  return {
    en,
    es,
    answer: { kind: "number", value: 2 * a, unit: T },
    solution: { expr: `${a}+${a}` },
    gloss: [
      "There are two equal amounts. We want the total.",
      "Hay dos cantidades iguales. Queremos el total.",
    ],
    plan: [
      "Both amounts are the same, so double the number, or add it to itself.",
      "Las dos cantidades son iguales, así que dobla el número, o súmalo a sí mismo.",
    ],
    model: "tape",
  };
}

/** Near doubles: two numbers that are one apart. */
function g12_nearDoubles(r) {
  const a = r.int(3, 9);
  const [x, y] = r.chance(0.5) ? [a, a + 1] : [a + 1, a];
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  const T = many(nn);
  const f = r.chance(0.5);
  return {
    en: f
      ? `${A} has ${N(x)} ${U(T.en)}. ${B} has ${N(y)} ${U(T.en)}. ${Q(`How many ${U(T.en)} do ${A} and ${B} have ${C("in all")}?`)}`
      : `${A} finds ${N(x)} ${U(T.en)} on Monday and ${N(y)} ${U(T.en)} on Tuesday. ${Q(`How many ${U(T.en)} does ${A} find ${C("in all")}?`)}`,
    es: f
      ? `${A} tiene ${N(x)} ${U(T.es)}. ${B} tiene ${N(y)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tienen ${A} y ${B} ${C("en total")}?`)}`
      : `${A} encuentra ${N(x)} ${U(T.es)} el lunes y ${N(y)} ${U(T.es)} el martes. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} encuentra ${A} ${C("en total")}?`)}`,
    answer: { kind: "number", value: x + y, unit: T },
    solution: { expr: `${x}+${y}` },
    gloss: [
      "Two amounts are almost the same. We want the total.",
      "Dos cantidades son casi iguales. Queremos el total.",
    ],
    plan: [
      "The numbers are one apart. Double the smaller one, then add one more.",
      "Los números se llevan uno de diferencia. Dobla el menor y luego suma uno más.",
    ],
    model: "tape",
  };
}

/** How many more to make ten. */
function g12_makeTen(r) {
  const a = r.int(1, 9);
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const T = many(nn);
  const frame = r.chance(0.5);
  const U2 = frame ? { en: "counters", es: "fichas" } : T;
  return {
    en: frame
      ? `A ${C("ten frame")} holds ${N(10)} ${U(U2.en)}. ${A} has ${N(a)} ${U(U2.en)} on the frame. ${Q(`How many ${C("more")} ${U(U2.en)} fill the frame?`)}`
      : `${A} has ${N(a)} ${U(T.en)}. ${A} wants ${N(10)} ${U(T.en)}. ${Q(`How many ${C("more")} ${U(T.en)} does ${A} need?`)}`,
    es: frame
      ? `Un ${C("marco de diez")} tiene lugar para ${N(10)} ${U(U2.es)}. ${A} tiene ${N(a)} ${U(U2.es)} en el marco. ${Q(`¿Cuántas ${U(U2.es)} ${C("más")} llenan el marco?`)}`
      : `${A} tiene ${N(a)} ${U(T.es)}. ${A} quiere ${N(10)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} ${C("más")} necesita ${A}?`)}`,
    answer: { kind: "number", value: 10 - a, unit: 10 - a === 1 ? (frame ? { en: "counter", es: "ficha" } : pl(1, nn)) : U2 },
    solution: { expr: `10-${a}` },
    gloss: [
      "We know how many there are and how many we want.",
      "Sabemos cuántos hay y cuántos queremos.",
    ],
    plan: [
      "Count on from what you have up to ten. Think of the pair of numbers that make ten.",
      "Cuenta desde lo que tienes hasta diez. Piensa en la pareja de números que forman diez.",
    ],
    model: "tape",
  };
}

/** Ten and some more (a teen number). */
function g12_teen(r) {
  const o = r.int(2, 9);
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const [b1, b2] = r.sample(FRAME_BOX, 2);
  const T = many(nn);
  return {
    en: `${A} has ${N(10)} ${U(T.en)} in one ${b1.en.one}. ${A} has ${N(o)} ${U(T.en)} in ${C("another")} ${b2.en.one}. ${Q(`How many ${U(T.en)} does ${A} have ${C("in all")}?`)}`,
    es: `${A} tiene ${N(10)} ${U(T.es)} en ${un(b1)} ${b1.es.one}. ${A} tiene ${N(o)} ${U(T.es)} en ${C("otra")} ${b2.es.one}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tiene ${A} ${C("en total")}?`)}`,
    answer: { kind: "number", value: 10 + o, unit: T },
    solution: { expr: `10+${o}` },
    gloss: [
      "One group is a full ten. Another group has some more.",
      "Un grupo es un diez completo. Otro grupo tiene algunos más.",
    ],
    plan: [
      "Start with the ten, then count on the other ones.",
      "Empieza con el diez y sigue contando los otros.",
    ],
    model: "groups",
  };
}

/** Rows or columns of things. P: { max } (largest rows or columns) */
function g12_arrayRows(r, P = {}) {
  const rows = r.int(2, P.max ?? 5);
  const cols = r.int(2, P.max ?? 5);
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const T = many(nn);
  const f = r.int(0, 2);
  const en = [
    `${A} puts ${U(T.en)} in ${N(rows)} ${C("rows")}. There are ${N(cols)} ${U(T.en)} in ${C("each")} row. ${Q(`How many ${U(T.en)} are there ${C("in all")}?`)}`,
    `${A}'s tray has ${N(rows)} ${C("rows")} of ${U(T.en)}. ${C("Each")} row has ${N(cols)} ${U(T.en)}. ${Q(`How many ${U(T.en)} are on the tray ${C("in all")}?`)}`,
    `${A} puts ${U(T.en)} in ${N(cols)} ${C("columns")}. There are ${N(rows)} ${U(T.en)} in ${C("each")} column. ${Q(`How many ${U(T.en)} are there ${C("in all")}?`)}`,
  ][f];
  const es = [
    `${A} pone ${U(T.es)} en ${N(rows)} ${C("filas")}. Hay ${N(cols)} ${U(T.es)} en ${C("cada")} fila. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} hay ${C("en total")}?`)}`,
    `La bandeja de ${A} tiene ${N(rows)} ${C("filas")} de ${U(T.es)}. ${C("Cada")} fila tiene ${N(cols)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} hay en la bandeja ${C("en total")}?`)}`,
    `${A} pone ${U(T.es)} en ${N(cols)} ${C("columnas")}. Hay ${N(rows)} ${U(T.es)} en ${C("cada")} columna. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} hay ${C("en total")}?`)}`,
  ][f];
  return {
    en,
    es,
    answer: { kind: "number", value: rows * cols, unit: T },
    solution: { expr: `${rows}*${cols}` },
    gloss: [
      "The things are in equal rows or columns, like an array.",
      "Las cosas están en filas o columnas iguales, como en un arreglo.",
    ],
    plan: [
      "Every row has the same number. Add the rows together, or multiply the rows by the number in each.",
      "Cada fila tiene la misma cantidad. Suma las filas, o multiplica las filas por la cantidad en cada una.",
    ],
    model: "array",
  };
}

/** Put things in pairs: is one left over? (odd and even) */
function g12_pairsLeft(r) {
  const n = r.int(7, 19);
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const T = many(nn);
  const odd = n % 2 === 1;
  const one = nn.es.g === "f" ? "una" : "un";
  return {
    en: `${A} has ${N(n)} ${U(T.en)}. ${A} puts them in ${C("pairs")}. ${Q(`Is there one ${U(nn.en.one)} ${C("left over")}?`)}`,
    es: `${A} tiene ${N(n)} ${U(T.es)}. ${A} ${los(nn)} pone en ${C("parejas")}. ${Q(`¿Sobra ${one} ${U(nn.es.one)}?`)}`,
    answer: { kind: "choice", options: YES_NO, index: odd ? 0 : 1 },
    solution: { truth: `${n}-2*${Math.floor(n / 2)}>0` },
    work: [
      `Pairs use two at a time. ${n} ${odd ? "leaves one over" : "leaves none over"}.`,
      `Las parejas usan dos a la vez. Con ${n} ${odd ? "sobra uno" : "no sobra ninguno"}.`,
    ],
    gloss: [
      `${A} makes pairs from a group of ${T.en}.`,
      `${A} hace parejas con un grupo de ${T.es}.`,
    ],
    plan: [
      "Make pairs. If every one has a partner, none are left over.",
      "Haz parejas. Si cada uno tiene compañero, no sobra ninguno.",
    ],
    model: "groups",
  };
}

// ---------------------------------------------------------------------------------------------------------------- add and subtract within 100
/** Add two 2-digit numbers with regrouping. */
function g12_addRegroup(r) {
  const oa = r.int(3, 9);
  const ob = r.int(10 - oa, 9);
  const ta = r.int(1, 4);
  const tb = r.int(1, 8 - ta);
  const a = ta * 10 + oa;
  const b = tb * 10 + ob;
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  const T = many(nn);
  const [gEn, gEs] = r.pick(JOINED_NOW);
  const f = r.int(0, 2);
  const en = [
    `${A} has ${N(a)} ${U(T.en)}. Then ${A} ${gEn} ${N(b)} ${C("more")}. ${Q(`How many ${U(T.en)} does ${A} have ${C("now")}?`)}`,
    `${A} has ${N(a)} ${U(T.en)}. ${B} has ${N(b)} ${U(T.en)}. ${Q(`How many ${U(T.en)} do ${A} and ${B} have ${C("in all")}?`)}`,
    `${A} puts ${N(a)} ${U(T.en)} in one box and ${N(b)} ${U(T.en)} in another box. ${Q(`How many ${U(T.en)} are in the two boxes ${C("in all")}?`)}`,
  ][f];
  const es = [
    `${A} tiene ${N(a)} ${U(T.es)}. Luego ${A} ${gEs} ${N(b)} ${C("más")}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tiene ${A} ${C("ahora")}?`)}`,
    `${A} tiene ${N(a)} ${U(T.es)}. ${B} tiene ${N(b)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tienen ${A} y ${B} ${C("en total")}?`)}`,
    `${A} pone ${N(a)} ${U(T.es)} en una caja y ${N(b)} ${U(T.es)} en otra caja. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} hay en las dos cajas ${C("en total")}?`)}`,
  ][f];
  return {
    en,
    es,
    answer: { kind: "number", value: a + b, unit: T },
    solution: { expr: `${a}+${b}` },
    gloss: [
      "Two amounts are put together. The ones make more than a ten.",
      "Se juntan dos cantidades. Las unidades forman más de una decena.",
    ],
    plan: [
      "Put the amounts together: add the ones, then the tens. Trade ten ones for one ten.",
      "Junta las cantidades: suma las unidades y luego las decenas. Cambia diez unidades por una decena.",
    ],
    model: "tape",
  };
}

/** Subtract two 2-digit numbers with regrouping. */
function g12_subRegroup(r) {
  const oa = r.int(0, 6);
  const ob = r.int(oa + 1, 9);
  const ta = r.int(3, 9);
  const tb = r.int(1, ta - 1);
  const a = ta * 10 + oa;
  const b = tb * 10 + ob;
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  const [box] = r.sample(BUYABLE, 1);
  const T = many(nn);
  const [ve, vs] = r.pick(LOST);
  const f = r.int(0, 2);
  const en = [
    `${A} has ${N(a)} ${U(T.en)}. ${A} ${C(ve)} ${N(b)}. ${Q(`How many ${U(T.en)} ${C("are left")}?`)}`,
    `${A} has ${N(a)} ${U(T.en)}. ${B} has ${N(b)} ${U(T.en)}. ${Q(`How many ${C("fewer")} ${U(T.en)} does ${B} have than ${A}?`)}`,
    `A ${box.en.one} has ${N(a)} ${U(T.en)}. ${A} ${C("takes out")} ${N(b)} ${U(T.en)}. ${Q(`How many ${U(T.en)} are in the ${box.en.one} ${C("now")}?`)}`,
  ][f];
  const es = [
    `${A} tiene ${N(a)} ${U(T.es)}. ${A} ${C(vs)} ${N(b)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} ${C("quedan")}?`)}`,
    `${A} tiene ${N(a)} ${U(T.es)}. ${B} tiene ${N(b)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} ${C("menos")} tiene ${B} que ${A}?`)}`,
    `${cap(un(box))} ${box.es.one} tiene ${N(a)} ${U(T.es)}. ${A} ${C("saca")} ${N(b)} ${U(T.es)}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} hay ${C("ahora")} en ${el(box)} ${box.es.one}?`)}`,
  ][f];
  return {
    en,
    es,
    answer: { kind: "number", value: a - b, unit: T },
    solution: { expr: `${a}-${b}` },
    gloss: [
      "Some are taken away, or two amounts are compared. There are not enough ones to take from.",
      "Se quitan algunos, o se comparan dos cantidades. No hay suficientes unidades para quitar.",
    ],
    plan: [
      "Take away or find the difference. Trade one ten for ten ones when you need more ones.",
      "Quita o halla la diferencia. Cambia una decena por diez unidades cuando necesites más unidades.",
    ],
    model: "tape",
  };
}

// ---------------------------------------------------------------------------------------------------------------- money
const COINS = [
  { v: 25, en: ["quarter", "quarters"] },
  { v: 10, en: ["dime", "dimes"] },
  { v: 5, en: ["nickel", "nickels"] },
  { v: 1, en: ["penny", "pennies"] },
];
const ITEMS = [
  { en: "book", es: "libro", g: "m" },
  { en: "pen", es: "bolígrafo", g: "m" },
  { en: "toy", es: "juguete", g: "m" },
  { en: "ball", es: "pelota", g: "f" },
  { en: "hat", es: "gorra", g: "f" },
  { en: "kite", es: "cometa", g: "f" },
  { en: "game", es: "juego", g: "m" },
  { en: "notebook", es: "cuaderno", g: "m" },
];
const CHEAP = [
  { en: "sticker", es: "calcomanía", g: "f" },
  { en: "pencil", es: "lápiz", g: "m" },
  { en: "ruler", es: "regla", g: "f" },
  { en: "cookie", es: "galleta", g: "f" },
  { en: "balloon", es: "globo", g: "m" },
];
const CENTS = { en: "cents", es: "centavos" };
const moneyGloss = [
  [
    "Money is counted by adding or taking away its value.",
    "El dinero se cuenta sumando o quitando su valor.",
  ],
];

/** Two kinds of coins: how many cents in all. */
function g12_coinsTotal(r) {
  const [A] = names(r, 1);
  const [c1, c2] = r.sample(COINS, 2);
  const n1 = r.int(1, 4);
  const n2 = r.int(1, 4);
  const total = n1 * c1.v + n2 * c2.v;
  const coin = (c, n) => (n === 1 ? c.en[0] : c.en[1]);
  return {
    en: `${A} has ${N(n1)} ${U(coin(c1, n1))} and ${N(n2)} ${U(coin(c2, n2))}. A ${c1.en[0]} is ${N(`${c1.v}¢`)}. A ${c2.en[0]} is ${N(`${c2.v}¢`)}. ${Q(`How many ${U("cents")} does ${A} have ${C("in all")}?`)}`,
    es: `${A} tiene ${N(n1)} ${U(n1 === 1 ? "moneda" : "monedas")} de ${N(`${c1.v}¢`)} y ${N(n2)} ${U(n2 === 1 ? "moneda" : "monedas")} de ${N(`${c2.v}¢`)}. ${Q(`¿Cuántos ${U("centavos")} tiene ${A} ${C("en total")}?`)}`,
    answer: { kind: "number", value: total, unit: CENTS },
    solution: { expr: `${n1}*${c1.v}+${n2}*${c2.v}` },
    gloss: moneyGloss[0],
    plan: [
      "Find the value of each kind of coin. Then add the values together.",
      "Halla el valor de cada clase de moneda. Luego suma los valores.",
    ],
    model: "tape",
  };
}

/** Change from a dollar bill. */
function g12_change(r) {
  const [A] = names(r, 1);
  const p = r.pick([5, 10, 20]);
  const c = r.int(2, p - 1);
  const it = r.pick(ITEMS);
  return {
    en: `${A} has a ${N(`$${p}`)} bill. ${A} buys a ${it.en} for ${N(`$${c}`)}. ${Q(`How much ${C("change")} does ${A} get?`)}`,
    es: `${A} tiene un billete de ${N(`$${p}`)}. ${A} compra ${un(it)} ${it.es} por ${N(`$${c}`)}. ${Q(`¿Cuánto ${C("cambio")} recibe ${A}?`)}`,
    answer: { kind: "number", value: p - c, unit: null, show: `$${p - c}` },
    solution: { expr: `${p}-${c}` },
    gloss: [
      "Someone pays with a bill that is worth more than the price. Change is what comes back.",
      "Alguien paga con un billete que vale más que el precio. El cambio es lo que le devuelven.",
    ],
    plan: [
      "Change is the money paid minus the price, so subtract the price from the bill.",
      "El cambio es el dinero que se paga menos el precio, así que resta el precio al billete.",
    ],
    model: "tape",
  };
}

/** Two prices in dollars: how much in all. */
function g12_dollarTotal(r) {
  const [A] = names(r, 1);
  const [i1, i2] = r.sample(ITEMS, 2);
  const p1 = r.int(2, 15);
  const p2 = r.int(2, 15);
  return {
    en: `${A} buys a ${i1.en} for ${N(`$${p1}`)} and a ${i2.en} for ${N(`$${p2}`)}. ${Q(`How much does ${A} spend ${C("in all")}?`)}`,
    es: `${A} compra ${un(i1)} ${i1.es} por ${N(`$${p1}`)} y ${un(i2)} ${i2.es} por ${N(`$${p2}`)}. ${Q(`¿Cuánto gasta ${A} ${C("en total")}?`)}`,
    answer: { kind: "number", value: p1 + p2, unit: null, show: `$${p1 + p2}` },
    solution: { expr: `${p1}+${p2}` },
    gloss: [
      "Someone buys two things. Each has its own price.",
      "Alguien compra dos cosas. Cada una tiene su precio.",
    ],
    plan: ["Put the two prices together, so add them.", "Junta los dos precios, así que súmalos."],
    model: "tape",
  };
}

/** Cents left after a purchase, or how many cents more one person has. P: { mode: "left" | "more" } */
function g12_centsStory(r, P = {}) {
  const left = (P.mode ?? "left") === "left";
  const [A, B] = names(r, 2);
  const it = r.pick(CHEAP);
  const a = r.int(6, 19) * 5;
  const c = r.int(1, a / 5 - 2) * 5;
  return {
    en: left
      ? `${A} has ${N(`${a}¢`)}. ${A} buys a ${it.en} for ${N(`${c}¢`)}. ${Q(`How many ${U("cents")} does ${A} have ${C("left")}?`)}`
      : `${A} has ${N(`${a}¢`)}. ${B} has ${N(`${c}¢`)}. ${Q(`How many ${U("cents")} ${C("more")} does ${A} have than ${B}?`)}`,
    es: left
      ? `${A} tiene ${N(`${a}¢`)}. ${A} compra ${un(it)} ${it.es} por ${N(`${c}¢`)}. ${Q(`¿Cuántos ${U("centavos")} le ${C("quedan")} a ${A}?`)}`
      : `${A} tiene ${N(`${a}¢`)}. ${B} tiene ${N(`${c}¢`)}. ${Q(`¿Cuántos ${U("centavos")} ${C("más")} tiene ${A} que ${B}?`)}`,
    answer: { kind: "number", value: a - c, unit: CENTS },
    solution: { expr: `${a}-${c}` },
    gloss: moneyGloss[0],
    plan: left
      ? [
          "Some money is spent, so subtract the price from the money you started with.",
          "Se gasta dinero, así que resta el precio al dinero con el que empezaste.",
        ]
      : [
          "To compare money, find the difference: subtract the smaller amount from the larger.",
          "Para comparar dinero, halla la diferencia: resta la cantidad menor de la mayor.",
        ],
    model: left ? "tape" : "bars",
  };
}

// ---------------------------------------------------------------------------------------------------------------- bar graphs (written as a list)
const TOPICS = [
  [
    ["apples", "manzanas"],
    ["pears", "peras"],
    ["plums", "ciruelas"],
    ["grapes", "uvas"],
    ["bananas", "plátanos"],
  ],
  [
    ["dogs", "perros"],
    ["cats", "gatos"],
    ["fish", "peces"],
    ["birds", "pájaros"],
    ["rabbits", "conejos"],
  ],
  [
    ["soccer", "fútbol"],
    ["tennis", "tenis"],
    ["swimming", "natación"],
    ["baseball", "béisbol"],
    ["basketball", "baloncesto"],
  ],
];
const STUDENTS = { en: "students", es: "estudiantes" };
const students = (n) => (n === 1 ? { en: "student", es: "estudiante" } : STUDENTS);
/** A bar graph as text: 3 or 4 choices with different counts. */
function graph(r) {
  const items = r.sample(r.pick(TOPICS), r.int(3, 4)).map(([en, es]) => ({ en, es }));
  const counts = distinct(r, items.length, 2, 12);
  const list = (k) => items.map((it, i) => `${it[k]} ${N(counts[i])}`).join(", ");
  return {
    items,
    counts,
    en: `The bar graph shows what ${U("students")} chose: ${list("en")}.`,
    es: `La gráfica de barras muestra lo que eligieron los ${U("estudiantes")}: ${list("es")}.`,
  };
}
const graphGloss = [
  "A bar graph shows how many students chose each thing.",
  "Una gráfica de barras muestra cuántos estudiantes eligieron cada cosa.",
];

/** How many more or fewer chose one thing than another. */
function g12_graphDiff(r) {
  const g = graph(r);
  const [i, j] = r
    .sample(
      [...g.items.keys()].sort((p, q) => g.counts[q] - g.counts[p]),
      2,
    )
    .sort((p, q) => g.counts[q] - g.counts[p]);
  const [x, y] = [g.items[i], g.items[j]];
  const fewer = r.chance(0.5);
  return {
    en: `${g.en} ${Q(fewer ? `How many ${C("fewer")} ${U("students")} chose ${y.en} than ${x.en}?` : `How many ${C("more")} ${U("students")} chose ${x.en} than ${y.en}?`)}`,
    es: `${g.es} ${Q(fewer ? `¿Cuántos ${U("estudiantes")} ${C("menos")} eligieron ${y.es} que ${x.es}?` : `¿Cuántos ${U("estudiantes")} ${C("más")} eligieron ${x.es} que ${y.es}?`)}`,
    answer: { kind: "number", value: g.counts[i] - g.counts[j], unit: students(g.counts[i] - g.counts[j]) },
    solution: { expr: `${g.counts[i]}-${g.counts[j]}` },
    gloss: graphGloss,
    plan: [
      "Find the two bars. To compare them, subtract the smaller number from the larger.",
      "Halla las dos barras. Para compararlas, resta el número menor del mayor.",
    ],
    model: "bars",
  };
}

/** Total of two choices, or of all the choices. P: { scope: "two" | "all" } */
function g12_graphTotal(r, P = {}) {
  const g = graph(r);
  const two = (P.scope ?? "two") === "two";
  const pickIdx = two ? r.sample([...g.items.keys()], 2) : [...g.items.keys()];
  const names2 = (k) => pickIdx.map((i) => g.items[i][k]);
  return {
    en: `${g.en} ${Q(two ? `How many ${U("students")} chose ${names2("en").join(" and ")} ${C("in all")}?` : `How many ${U("students")} chose ${C("in all")}?`)}`,
    es: `${g.es} ${Q(two ? `¿Cuántos ${U("estudiantes")} eligieron ${names2("es").join(" y ")} ${C("en total")}?` : `¿Cuántos ${U("estudiantes")} respondieron ${C("en total")}?`)}`,
    answer: { kind: "number", value: pickIdx.reduce((t, i) => t + g.counts[i], 0), unit: STUDENTS },
    solution: { expr: pickIdx.map((i) => g.counts[i]).join("+") },
    gloss: graphGloss,
    plan: two
      ? [
          "Find the two bars. Put their numbers together, so add.",
          "Halla las dos barras. Junta sus números, así que suma.",
        ]
      : [
          "Every bar counts. Put all the numbers together, so add them all.",
          "Cada barra cuenta. Junta todos los números, así que súmalos todos.",
        ],
    model: "bars",
  };
}

/** Which choice got the most or the fewest. P: { ask: "most" | "fewest" } */
function g12_graphMost(r, P = {}) {
  const g = graph(r);
  const most = (P.ask ?? "most") === "most";
  const win = most ? Math.max(...g.counts) : Math.min(...g.counts);
  return {
    en: `${g.en} ${Q(`Which one did the ${C(most ? "most" : "fewest")} ${U("students")} choose?`)}`,
    es: `${g.es} ${Q(`¿Cuál eligieron ${C(most ? "más" : "menos")} ${U("estudiantes")}?`)}`,
    answer: { kind: "choice", options: g.items, index: g.counts.indexOf(win) },
    solution: { pick: { values: g.counts.map(String), rule: most ? "max" : "min" } },
    work: [
      `The ${most ? "greatest" : "least"} number is ${win}.`,
      `El número ${most ? "mayor" : "menor"} es ${win}.`,
    ],
    gloss: graphGloss,
    plan: [
      `Look at all the numbers. The ${most ? "tallest" : "shortest"} bar has the ${most ? "greatest" : "least"} number.`,
      `Mira todos los números. La barra ${most ? "más alta" : "más baja"} tiene el número ${most ? "mayor" : "menor"}.`,
    ],
    model: "bars",
  };
}

// ---------------------------------------------------------------------------------------------------------------- partitioning shapes
const WHOLES = [
  { en: "pizza", es: "pizza", g: "f" },
  { en: "sandwich", es: "sándwich", g: "m" },
  { en: "cake", es: "pastel", g: "m" },
  { en: "ribbon", es: "cinta", g: "f" },
  { en: "sheet of paper", es: "hoja de papel", g: "f" },
];
const FRACTIONS = [
  [2, [1]],
  [3, [1, 2]],
  [4, [1, 3]],
];
const partGloss = [
  "A whole is cut into equal parts. Equal parts are the same size.",
  "Un entero se corta en partes iguales. Las partes iguales tienen el mismo tamaño.",
];

/** What fraction of the whole is taken. */
function g12_fractionTaken(r) {
  const [n, ks] = r.pick(FRACTIONS);
  const k = r.pick(ks);
  const [A] = names(r, 1);
  const o = r.pick(WHOLES);
  return {
    en: `${A} cuts a ${o.en} into ${N(n)} ${C("equal")} parts. ${A} takes ${N(k)} ${k === 1 ? "part" : "parts"}. ${Q(`What ${C("fraction")} of the ${o.en} does ${A} take?`)}`,
    es: `${A} corta ${un(o)} ${o.es} en ${N(n)} partes ${C("iguales")}. ${A} toma ${N(k)} ${k === 1 ? "parte" : "partes"}. ${Q(`¿Qué ${C("fracción")} ${del(o)} ${o.es} toma ${A}?`)}`,
    answer: { kind: "number", value: fr(k, n), unit: null, show: `${k}/${n}` },
    solution: { expr: `${k}/${n}` },
    work: [`${k} of ${n} equal parts is ${k}/${n}.`, `${k} de ${n} partes iguales es ${k}/${n}.`],
    gloss: partGloss,
    plan: [
      "The bottom number is how many equal parts in all. The top number is how many parts are taken.",
      "El número de abajo es cuántas partes iguales hay en total. El de arriba es cuántas partes se toman.",
    ],
    model: "fraction",
  };
}

/** Cut the equal parts in half again: how many equal parts now. */
function g12_cutAgain(r) {
  const n = r.pick([2, 3, 4]);
  const [A] = names(r, 1);
  const o = r.pick(WHOLES);
  const P2 = { en: "equal parts", es: "partes iguales" };
  return {
    en: `${A} cuts a ${o.en} into ${N(n)} ${C("equal")} parts. Then ${A} cuts ${C("each")} part ${C("in half")}. ${Q(`How many ${U(P2.en)} does the ${o.en} have ${C("now")}?`)}`,
    es: `${A} corta ${un(o)} ${o.es} en ${N(n)} partes ${C("iguales")}. Luego ${A} corta ${C("cada")} parte ${C("por la mitad")}. ${Q(`¿Cuántas ${U(P2.es)} tiene ${C("ahora")} ${el(o)} ${o.es}?`)}`,
    answer: { kind: "number", value: n * 2, unit: P2 },
    solution: { expr: `${n}*2` },
    constants: [2],
    gloss: [
      "A whole is cut into parts, then each part is cut again.",
      "Un entero se corta en partes y luego cada parte se corta otra vez.",
    ],
    plan: [
      "Each part becomes two parts. Count how many parts there are now, so multiply or double.",
      "Cada parte se convierte en dos partes. Cuenta cuántas partes hay ahora, así que multiplica o dobla.",
    ],
    model: "fraction",
  };
}

/** Whose parts are bigger: fewer equal parts means bigger parts. */
function g12_biggerParts(r) {
  const [n1, n2] = r.sample([2, 3, 4], 2);
  const [A, B] = names(r, 2);
  const o = r.pick(WHOLES);
  const otra = fem(o) ? "otra" : "otro";
  return {
    en: `${A} cuts a ${o.en} into ${N(n1)} equal parts. ${B} cuts another ${o.en} of the same size into ${N(n2)} equal parts. ${Q(`Whose parts are ${C("larger")}?`)}`,
    es: `${A} corta ${un(o)} ${o.es} en ${N(n1)} partes iguales. ${B} corta ${otra} ${o.es} del mismo tamaño en ${N(n2)} partes iguales. ${Q(`¿De quién son ${C("más grandes")} las partes?`)}`,
    answer: { kind: "choice", options: opts([A, B]), index: n1 < n2 ? 0 : 1 },
    solution: { pick: { values: [`1/${n1}`, `1/${n2}`], rule: "max" } },
    work: [
      `${Math.min(n1, n2)} parts make bigger parts than ${Math.max(n1, n2)} parts.`,
      `${Math.min(n1, n2)} partes hacen partes más grandes que ${Math.max(n1, n2)} partes.`,
    ],
    gloss: [
      "Two wholes of the same size are cut into different numbers of equal parts.",
      "Dos enteros del mismo tamaño se cortan en distinta cantidad de partes iguales.",
    ],
    plan: [
      "The more equal parts a whole is cut into, the smaller each part is.",
      "Mientras más partes iguales tiene un entero, más pequeña es cada parte.",
    ],
    model: "fraction",
  };
}

/** Share one whole equally: what fraction does each get. */
function g12_unitShare(r) {
  const n = r.pick([2, 3, 4]);
  const [A] = names(r, 1);
  const o = r.pick(WHOLES);
  return {
    en: `${A} shares a ${o.en} ${C("equally")} among ${N(n)} friends. ${Q(`What ${C("fraction")} of the ${o.en} does ${C("each")} friend get?`)}`,
    es: `${A} reparte ${un(o)} ${o.es} en ${C("partes iguales")} entre ${N(n)} amigos. ${Q(`¿Qué ${C("fracción")} ${del(o)} ${o.es} recibe ${C("cada")} amigo?`)}`,
    answer: { kind: "number", value: fr(1, n), unit: null, show: `1/${n}` },
    solution: { expr: `1/${n}` },
    constants: [1],
    work: [
      `Each friend gets 1 of ${n} equal parts, which is 1/${n}.`,
      `Cada amigo recibe 1 de ${n} partes iguales, que es 1/${n}.`,
    ],
    gloss: [
      "One whole is shared into equal parts, one part for each friend.",
      "Un entero se reparte en partes iguales, una parte para cada amigo.",
    ],
    plan: [
      "There is one part for each friend. The number of friends is the number of equal parts.",
      "Hay una parte para cada amigo. El número de amigos es el número de partes iguales.",
    ],
    model: "fraction",
  };
}

// ---------------------------------------------------------------------------------------------------------------- two-step stories
/** Someone has more or fewer than another: find both together. */
function g12_moreThenTotal(r) {
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  const T = many(nn);
  const more = r.chance(0.6);
  const d = r.int(5, 20);
  const a = more ? r.int(20, 50) : r.int(d + 15, 55);
  return {
    en: `${A} has ${N(a)} ${U(T.en)}. ${B} has ${N(d)} ${C(more ? "more" : "fewer")} ${U(T.en)} than ${A}. ${Q(`How many ${U(T.en)} do ${A} and ${B} have ${C("in all")}?`)}`,
    es: `${A} tiene ${N(a)} ${U(T.es)}. ${B} tiene ${N(d)} ${U(T.es)} ${C(more ? "más" : "menos")} que ${A}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} tienen ${A} y ${B} ${C("en total")}?`)}`,
    answer: { kind: "number", value: more ? 2 * a + d : 2 * a - d, unit: T },
    solution: { expr: `${a}+${a}${more ? "+" : "-"}${d}` },
    gloss: [
      "First we find how many the second person has. Then we find the total.",
      "Primero hallamos cuántos tiene la segunda persona. Luego hallamos el total.",
    ],
    plan: [
      `Step 1: ${more ? "more means add" : "fewer means subtract"}, to find the second amount. Step 2: add both amounts.`,
      `Paso 1: ${more ? "más significa sumar" : "menos significa restar"}, para hallar la segunda cantidad. Paso 2: suma las dos cantidades.`,
    ],
    model: "tape",
  };
}

/** Add what was collected, then find how many more are needed. */
function g12_goalLeft(r) {
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const T = many(nn);
  const a = r.int(10, 40);
  const b = r.int(10, 35);
  const g = a + b + r.int(5, 25);
  return {
    en: `${A} collects ${N(a)} ${U(T.en)} on Saturday and ${N(b)} ${U(T.en)} on Sunday. ${A} wants ${N(g)} ${U(T.en)} ${C("in all")}. ${Q(`How many ${C("more")} ${U(T.en)} does ${A} need?`)}`,
    es: `${A} recoge ${N(a)} ${U(T.es)} el sábado y ${N(b)} ${U(T.es)} el domingo. ${A} quiere ${N(g)} ${U(T.es)} ${C("en total")}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} ${C("más")} necesita ${A}?`)}`,
    answer: { kind: "number", value: g - a - b, unit: T },
    solution: { expr: `${g}-${a}-${b}` },
    gloss: [
      "Some are collected on two days. There is a goal to reach.",
      "Se recogen algunos en dos días. Hay una meta que alcanzar.",
    ],
    plan: [
      "Step 1: add what was collected. Step 2: subtract it from the goal.",
      "Paso 1: suma lo que se recogió. Paso 2: réstalo de la meta.",
    ],
    model: "tape",
  };
}

/** Give some to one friend and some to another: how many are left. */
function g12_giveTwice(r) {
  const [A, B, D] = names(r, 3);
  const [nn] = nouns(r);
  const T = many(nn);
  const b = r.int(5, 25);
  const c = r.int(5, 25);
  const a = b + c + r.int(5, 40);
  return {
    en: `${A} has ${N(a)} ${U(T.en)}. ${A} ${C("gives")} ${N(b)} to ${B}. ${A} ${C("gives")} ${N(c)} to ${D}. ${Q(`How many ${U(T.en)} does ${A} have ${C("left")}?`)}`,
    es: `${A} tiene ${N(a)} ${U(T.es)}. ${A} ${C("da")} ${N(b)} a ${B}. ${A} ${C("da")} ${N(c)} a ${D}. ${Q(`¿${cap(cuantos(nn))} ${U(T.es)} le ${C("quedan")} a ${A}?`)}`,
    answer: { kind: "number", value: a - b - c, unit: T },
    solution: { expr: `${a}-${b}-${c}` },
    gloss: [
      "Someone gives some away two times. We want what is left.",
      "Alguien regala dos veces. Queremos lo que queda.",
    ],
    plan: [
      "Take away the first gift. Then take away the second gift from what is left.",
      "Quita el primer regalo. Luego quita el segundo regalo de lo que queda.",
    ],
    model: "tape",
  };
}

export const KINDS = {
  g12_countNext,
  g12_countSkip,
  g12_numRel,
  g12_changeUnknown,
  g12_startUnknown,
  g12_bundles,
  g12_blocksNumber,
  g12_fullTens,
  g12_hto,
  g12_digitValue,
  g12_tensIn,
  g12_whoHas,
  g12_yesNoCompare,
  g12_greatest3,
  g12_balanceAdd,
  g12_sameTotal,
  g12_isEqual,
  g12_lengthDiff,
  g12_lengthFrom,
  g12_endToEnd,
  g12_longest,
  g12_rulerSpan,
  g12_timeLater,
  g12_timeAgo,
  g12_clockRead,
  g12_elapsed,
  g12_partsTotal,
  g12_partsMix,
  g12_whoseShape,
  g12_shapeRight,
  g12_doubles,
  g12_nearDoubles,
  g12_makeTen,
  g12_teen,
  g12_arrayRows,
  g12_pairsLeft,
  g12_addRegroup,
  g12_subRegroup,
  g12_coinsTotal,
  g12_change,
  g12_dollarTotal,
  g12_centsStory,
  g12_graphDiff,
  g12_graphTotal,
  g12_graphMost,
  g12_fractionTaken,
  g12_cutAgain,
  g12_biggerParts,
  g12_unitShare,
  g12_moreThenTotal,
  g12_goalLeft,
  g12_giveTwice,
};

export const SKILLS = {
  "g1.count": [
    ["g12_countNext", { mode: "up", max: 20 }],
    ["g12_countNext", { mode: "down", max: 20 }],
    ["g12_countSkip", { by: [2, 5, 10], max: 60 }],
    ["join", { max: 10 }],
  ],
  "g1.relationships": [
    ["g12_numRel", { step: 1, dir: "more", max: 100 }],
    ["g12_numRel", { step: 1, dir: "less", max: 100 }],
    ["g12_numRel", { step: 10, dir: "more", max: 100 }],
    ["g12_numRel", { step: 10, dir: "less", max: 100 }],
  ],
  "g1.addsub": [
    ["join", { max: 20 }],
    ["separate", { max: 20 }],
    ["partWhole", { max: 20 }],
    ["compareMore", { max: 20 }],
  ],
  "g1.placevalue": [
    ["g12_bundles", {}],
    ["g12_blocksNumber", {}],
    ["g12_fullTens", { ask: "tens" }],
    ["g12_fullTens", { ask: "ones" }],
  ],
  "g1.compare": [
    ["g12_whoHas", { ask: "more", lo: 11, max: 99 }],
    ["g12_whoHas", { ask: "fewer", lo: 11, max: 99 }],
    ["g12_yesNoCompare", { dir: "greater", lo: 11, max: 99 }],
    ["g12_yesNoCompare", { dir: "less", lo: 11, max: 99 }],
  ],
  "g1.equality": [
    ["g12_balanceAdd", { max: 20 }],
    ["g12_sameTotal", { max: 20 }],
    ["g12_isEqual", { max: 20 }],
    ["g12_changeUnknown", { max: 20, dir: "gain" }],
  ],
  "g1.measure": [
    ["g12_lengthDiff", { units: "ns", max: 12 }],
    ["g12_lengthFrom", { units: "ns", max: 12 }],
    ["g12_endToEnd", { units: "ns", max: 12 }],
    ["g12_longest", { units: "ns", max: 12, ask: "longest" }],
  ],
  "g1.time": [
    ["g12_timeLater", { mode: "hours" }],
    ["g12_timeLater", { mode: "half" }],
    ["g12_timeAgo", { mode: "hours" }],
    ["g12_clockRead", { mode: "half" }],
  ],
  "g1.shapes": [
    ["g12_partsTotal", { part: "sides" }],
    ["g12_partsTotal", { part: "corners" }],
    ["g12_partsMix", {}],
    ["g12_whoseShape", { ask: "more" }],
    ["g12_shapeRight", {}],
  ],
  "g1.stories": [
    ["join", { max: 20 }],
    ["separate", { max: 20 }],
    ["g12_changeUnknown", { max: 20, dir: "mix" }],
    ["g12_startUnknown", { max: 20, dir: "mix" }],
    ["g12_numRel", { step: "any", dir: "mix", max: 20 }],
  ],
  "g1.strategies": [
    ["g12_doubles", { max: 9 }],
    ["g12_nearDoubles", {}],
    ["g12_makeTen", {}],
    ["g12_teen", {}],
  ],
  "g2.placevalue": [
    ["g12_hto", {}],
    ["g12_digitValue", {}],
    ["g12_tensIn", {}],
    ["g12_countSkip", { by: [5, 10, 100], max: 999, free: true }],
  ],
  "g2.addsub": [
    ["g12_addRegroup", {}],
    ["g12_subRegroup", {}],
    ["compareMore", { max: 100 }],
    ["partWhole", { max: 100, find: "part" }],
  ],
  "g2.compare": [
    ["g12_whoHas", { ask: "more", lo: 100, max: 999 }],
    ["g12_whoHas", { ask: "fewer", lo: 100, max: 999 }],
    ["g12_greatest3", { ask: "most" }],
    ["g12_greatest3", { ask: "fewest" }],
    ["g12_yesNoCompare", { dir: "greater", lo: 100, max: 999 }],
  ],
  "g2.groups": [
    ["equalGroups", { max: 5 }],
    ["g12_arrayRows", { max: 5 }],
    ["g12_pairsLeft", {}],
    ["g12_doubles", { max: 10 }],
  ],
  "g2.measure": [
    ["g12_lengthDiff", { units: "cm", max: 40 }],
    ["g12_lengthFrom", { units: "in", max: 20 }],
    ["g12_endToEnd", { units: "cm", max: 40 }],
    ["g12_rulerSpan", { units: "cm", max: 15 }],
    ["g12_longest", { units: "in", max: 20, ask: "shortest" }],
  ],
  "g2.time": [
    ["g12_timeLater", { mode: "five" }],
    ["g12_timeAgo", { mode: "five" }],
    ["g12_clockRead", { mode: "five" }],
    ["g12_elapsed", {}],
  ],
  "g2.money": [
    ["g12_coinsTotal", {}],
    ["g12_change", {}],
    ["g12_dollarTotal", {}],
    ["g12_centsStory", { mode: "left" }],
    ["g12_centsStory", { mode: "more" }],
  ],
  "g2.graphs": [
    ["g12_graphDiff", {}],
    ["g12_graphTotal", { scope: "two" }],
    ["g12_graphTotal", { scope: "all" }],
    ["g12_graphMost", { ask: "most" }],
  ],
  "g2.partition": [
    ["g12_fractionTaken", {}],
    ["g12_cutAgain", {}],
    ["g12_biggerParts", {}],
    ["g12_unitShare", {}],
  ],
  "g2.stories": [
    ["twoStep", { mode: "addSub", max: 100 }],
    ["twoStep", { mode: "subAdd", max: 100 }],
    ["g12_moreThenTotal", {}],
    ["g12_goalLeft", {}],
    ["g12_giveTwice", {}],
  ],
};
