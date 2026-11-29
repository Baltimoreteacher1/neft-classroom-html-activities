// Word Problem Lab: problem kinds for grades 5 and 6 (names start with g56_). See wordlab-kit.js for the spec and marks.
import {
  BUYABLE,
  C,
  CONTAINERS,
  cap,
  cuantos,
  fr,
  gcd,
  lcm,
  los,
  N,
  names,
  nouns,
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
/** Integer count in 10^-places units to its exact decimal text (2.35, 7.2, 4). */
const dc = (v, places = 2) => String(Number((v / 10 ** places).toFixed(places)));
const nz = (v) => (v % 10 === 0 ? v + 1 : v);
const uno = (g) => (g === "f" ? "una" : "uno");
const la = (g) => (g === "f" ? "la" : "el");
const las = (g) => (g === "f" ? "las" : "los");
const money = (v) => `$${v}`;
/** 17/4 as "4 1/4"; proper fractions and whole numbers unchanged. */
const mix = (v) =>
  v.d === 1
    ? String(v.n)
    : v.n > v.d
      ? `${Math.trunc(v.n / v.d)} ${v.n % v.d}/${v.d}`
      : `${v.n}/${v.d}`;
const MATS = [
  { en: "ribbon", es: "listón", u: { en: "meters", es: "metros" } },
  { en: "rope", es: "cuerda", u: { en: "meters", es: "metros" } },
  { en: "juice", es: "jugo", u: { en: "liters", es: "litros" } },
  { en: "paint", es: "pintura", u: { en: "liters", es: "litros" } },
  { en: "rice", es: "arroz", u: { en: "kilograms", es: "kilogramos" } },
  { en: "flour", es: "harina", u: { en: "kilograms", es: "kilogramos" } },
];
const FOODS = [
  { en: "pizza", es: "pizza", g: "f" },
  { en: "melon", es: "melón", g: "m" },
  { en: "pie", es: "pastel", g: "m" },
];
const DEN = [
  [2, 3],
  [2, 4],
  [3, 4],
  [3, 6],
  [4, 6],
  [2, 5],
  [3, 5],
  [4, 8],
  [6, 8],
  [5, 10],
];
const MINUS = "−";
const ONE = { miles: ["mile", "de milla"], cups: ["cup", "de taza"], meters: ["meter", "de metro"] };
/** A unit for an answer: a proper fraction takes the singular ("3/4 mile", "3/4 de milla"). */
const fu = (v, u) => {
  const one = ONE[u.en];
  return v.d > 1 && v.n < v.d && one ? { en: one[0], es: one[1] } : u;
};

// ------------------------------------------------------------------------------------------------ grade 5: decimals
function g56_decAddSub(r, P = {}) {
  const sub = P.op === "sub";
  const pl = P.places ?? 2;
  const s = 10 ** pl;
  const [A, B] = names(r, 2);
  const m = r.pick(MATS);
  const u = m.u;
  const a = nz(r.int(3 * s, 9 * s));
  const b = nz(sub ? r.int(s, a - s) : r.int(s + 3, 5 * s));
  const [x, y] = [dc(a, pl), dc(b, pl)];
  const frame = r.int(0, 1);
  let t;
  if (!sub)
    t =
      frame === 0
        ? [
            `${A} has ${N(x)} ${U(u.en)} of ${m.en}. ${A} gets ${N(y)} ${C("more")} ${U(u.en)} of ${m.en}. ${Q(`How many ${U(u.en)} of ${m.en} does ${A} have ${C("in all")}?`)}`,
            `${A} tiene ${N(x)} ${U(u.es)} de ${m.es}. ${A} consigue ${N(y)} ${U(u.es)} de ${m.es} ${C("más")}. ${Q(`¿Cuántos ${U(u.es)} de ${m.es} tiene ${A} ${C("en total")}?`)}`,
          ]
        : [
            `${A} uses ${N(x)} ${U(u.en)} of ${m.en} on Monday and ${N(y)} ${U(u.en)} on Tuesday. ${Q(`How many ${U(u.en)} of ${m.en} does ${A} use ${C("altogether")}?`)}`,
            `${A} usa ${N(x)} ${U(u.es)} de ${m.es} el lunes y ${N(y)} ${U(u.es)} el martes. ${Q(`¿Cuántos ${U(u.es)} de ${m.es} usa ${A} ${C("en total")}?`)}`,
          ];
  else
    t =
      frame === 0
        ? [
            `${A} has ${N(x)} ${U(u.en)} of ${m.en}. ${A} uses ${N(y)} ${U(u.en)}. ${Q(`How many ${U(u.en)} of ${m.en} ${C("are left")}?`)}`,
            `${A} tiene ${N(x)} ${U(u.es)} de ${m.es}. ${A} usa ${N(y)} ${U(u.es)}. ${Q(`¿Cuántos ${U(u.es)} de ${m.es} ${C("quedan")}?`)}`,
          ]
        : [
            `${A} has ${N(x)} ${U(u.en)} of ${m.en}. ${B} has ${N(y)} ${U(u.en)} of ${m.en}. ${Q(`How many ${C("more")} ${U(u.en)} of ${m.en} does ${A} have than ${B}?`)}`,
            `${A} tiene ${N(x)} ${U(u.es)} de ${m.es}. ${B} tiene ${N(y)} ${U(u.es)} de ${m.es}. ${Q(`¿Cuántos ${U(u.es)} de ${m.es} ${C("más")} tiene ${A} que ${B}?`)}`,
          ];
  return mk(
    t,
    { kind: "number", value: dc(sub ? a - b : a + b, pl), unit: u },
    { expr: `${x}${sub ? "-" : "+"}${y}` },
    sub
      ? [
          `Two decimal amounts of ${m.en}. We want what is left or the difference.`,
          `Dos cantidades decimales de ${m.es}. Queremos lo que queda o la diferencia.`,
        ]
      : [
          `Two decimal amounts of ${m.en} are put together.`,
          `Se juntan dos cantidades decimales de ${m.es}.`,
        ],
    sub
      ? [
          "Line up the decimal points, then subtract the smaller amount from the larger.",
          "Alinea los puntos decimales y resta la cantidad menor de la mayor.",
        ]
      : [
          "Line up the decimal points, then add the two amounts.",
          "Alinea los puntos decimales y suma las dos cantidades.",
        ],
    sub && frame === 1 ? "bars" : "tape",
  );
}

function g56_decMulWhole(r, P = {}) {
  const [A] = names(r, 1);
  const k = r.int(3, 9);
  if ((P.frame ?? "price") === "price") {
    const [nn] = nouns(r);
    let c = 5 * r.int(7, 99);
    if (c % 100 === 0) c += 5;
    return mk(
      [
        `${A} buys ${N(k)} ${U(nn.en.many)}. ${C("Each")} ${nn.en.one} costs ${N(usd(c))}. ${Q(`How much does ${A} pay ${C("in all")}?`)}`,
        `${A} compra ${N(k)} ${U(nn.es.many)}. ${C("Cada")} ${nn.es.one} cuesta ${N(usd(c))}. ${Q(`¿Cuánto paga ${A} ${C("en total")}?`)}`,
      ],
      { kind: "number", value: dc(c * k), unit: null, show: usd(c * k) },
      { expr: `${k}*${dc(c)}` },
      [
        `${A} buys several ${nn.en.many} that all cost the same.`,
        `${A} compra ${nn.es.g === "f" ? "varias" : "varios"} ${nn.es.many} que cuestan lo mismo.`,
      ],
      [
        "Every one costs the same, so multiply the number bought by the price of one.",
        "Todos cuestan lo mismo, así que multiplica la cantidad comprada por el precio de uno.",
      ],
      "groups",
    );
  }
  const m = r.pick(MATS);
  const [box] = r.sample(BUYABLE, 1);
  const x = nz(r.int(120, 480));
  const g = uno(box.es.g);
  return mk(
    [
      `${A} puts ${N(dc(x))} ${U(m.u.en)} of ${m.en} in ${C("each")} of ${N(k)} ${box.en.many}. ${Q(`How many ${U(m.u.en)} of ${m.en} does ${A} use ${C("in all")}?`)}`,
      `${A} pone ${N(dc(x))} ${U(m.u.es)} de ${m.es} en ${C("cada")} ${g} de ${N(k)} ${box.es.many}. ${Q(`¿Cuántos ${U(m.u.es)} de ${m.es} usa ${A} ${C("en total")}?`)}`,
    ],
    { kind: "number", value: dc(x * k), unit: m.u },
    { expr: `${k}*${dc(x)}` },
    [
      `${A} fills equal ${box.en.many} with the same decimal amount of ${m.en}.`,
      `${A} llena ${box.es.many} iguales con la misma cantidad decimal de ${m.es}.`,
    ],
    [
      "The amounts are equal, so multiply the number of containers by the amount in one.",
      "Las cantidades son iguales, así que multiplica el número de recipientes por la cantidad de uno.",
    ],
    "groups",
  );
}

function g56_decDivWhole(r) {
  const [A] = names(r, 1);
  const k = r.int(2, 8);
  const e = nz(r.int(12, 190));
  const t = dc(e * k);
  const cut = r.chance(0.5);
  const m = r.pick(MATS);
  const u = cut ? { en: "meters", es: "metros" } : m.u;
  return mk(
    cut
      ? [
          `${A} has a ribbon that is ${N(t)} ${U("meters")} long. ${A} ${C("cuts")} it into ${N(k)} ${C("equal")} pieces. ${Q(`How many ${U("meters")} long is ${C("each")} piece?`)}`,
          `${A} tiene un listón de ${N(t)} ${U("metros")} de largo. ${A} lo ${C("corta")} en ${N(k)} trozos ${C("iguales")}. ${Q(`¿Cuántos ${U("metros")} de largo mide ${C("cada")} trozo?`)}`,
        ]
      : [
          `${A} has ${N(t)} ${U(u.en)} of ${m.en}. ${A} ${C("shares")} it ${C("equally")} among ${N(k)} friends. ${Q(`How many ${U(u.en)} of ${m.en} does ${C("each")} friend get?`)}`,
          `${A} tiene ${N(t)} ${U(u.es)} de ${m.es}. ${A} lo ${C("reparte")} en ${C("partes iguales")} entre ${N(k)} amigos. ${Q(`¿Cuántos ${U(u.es)} de ${m.es} recibe ${C("cada")} amigo?`)}`,
        ],
    { kind: "number", value: dc(e), unit: u },
    { expr: `${t}/${k}` },
    [
      `A decimal amount is split into equal parts.`,
      `Una cantidad decimal se divide en partes iguales.`,
    ],
    [
      "The total is split into equal parts, so divide the total by the number of parts.",
      "El total se divide en partes iguales, así que divide el total entre el número de partes.",
    ],
    "tape",
  );
}

// ------------------------------------------------------------------------------------------------ grade 5: fractions
function g56_fracAddSub(r, P = {}) {
  const sub = P.op === "sub";
  const [A, B] = names(r, 2);
  const food = r.pick(FOODS);
  const frame = r.int(0, 2);
  let [d1, d2, n1, n2, s] = [2, 3, 1, 1, fr(5, 6)];
  for (let i = 0; i < 200; i++) {
    [d1, d2] = r.pick(DEN);
    if (r.chance(0.5)) [d1, d2] = [d2, d1];
    n1 = r.int(1, d1 - 1);
    n2 = r.int(1, d2 - 1);
    s = sub ? fr(n1, d1).sub(fr(n2, d2)) : fr(n1, d1).add(fr(n2, d2));
    if (s.n > 0 && (sub || frame < 2 || s.n < s.d)) break;
  }
  const l = lcm(d1, d2);
  const [p, q] = [(n1 * l) / d1, (n2 * l) / d2];
  const sg = sub ? MINUS : "+";
  const raw = sub ? p - q : p + q;
  const work = `${n1}/${d1} ${sg} ${n2}/${d2} = ${p}/${l} ${sg} ${q}/${l} = ${raw}/${l}${s.n === raw ? "" : ` = ${mix(s)}`}`;
  const [f1, f2] = [`${n1}/${d1}`, `${n2}/${d2}`];
  const miles = { en: "miles", es: "millas" };
  const cups = { en: "cups", es: "tazas" };
  const fd = { en: `of the ${food.en}`, es: `${food.g === "f" ? "de la" : "del"} ${food.es}` };
  let t;
  let unit = miles;
  if (!sub && frame === 0)
    t = [
      `${A} walks ${N(f1)} ${U("mile")} to school and then ${N(f2)} mile to the library. ${Q(`How many ${U("miles")} does ${A} walk ${C("in all")}?`)}`,
      `${A} camina ${N(f1)} de ${U("milla")} hasta la escuela y luego ${N(f2)} de milla hasta la biblioteca. ${Q(`¿Cuántas ${U("millas")} camina ${A} ${C("en total")}?`)}`,
    ];
  else if (!sub && frame === 1) {
    unit = cups;
    t = [
      `A recipe uses ${N(f1)} ${U("cup")} of milk and ${N(f2)} cup of water. ${Q(`How many ${U("cups")} of liquid are used ${C("in all")}?`)}`,
      `Una receta usa ${N(f1)} de ${U("taza")} de leche y ${N(f2)} de taza de agua. ${Q(`¿Cuántas ${U("tazas")} de líquido se usan ${C("en total")}?`)}`,
    ];
  } else if (!sub) {
    unit = fd;
    t = [
      `${A} eats ${N(f1)} of a ${U(food.en)}. ${B} eats ${N(f2)} of the same ${food.en}. ${Q(`What fraction of the ${food.en} do they eat ${C("in all")}?`)}`,
      `${A} come ${N(f1)} de ${ind(food.g)} ${U(food.es)}. ${B} come ${N(f2)} ${food.g === "f" ? "de la misma" : "del mismo"} ${food.es}. ${Q(`¿Qué fracción ${fd.es} comen ${C("en total")}?`)}`,
    ];
  } else if (frame === 0)
    t = [
      `${A} runs ${N(f1)} ${U("mile")}. ${B} runs ${N(f2)} mile. ${Q(`How much ${C("farther")} does ${A} run than ${B}?`)}`,
      `${A} corre ${N(f1)} de ${U("milla")}. ${B} corre ${N(f2)} de milla. ${Q(`¿Cuánto ${C("más lejos")} corre ${A} que ${B}?`)}`,
    ];
  else {
    unit = cups;
    t = [
      `${A} has ${N(f1)} ${U("cup")} of milk. ${A} uses ${N(f2)} cup in a recipe. ${Q(`How many ${U("cups")} of milk ${C("are left")}?`)}`,
      `${A} tiene ${N(f1)} de ${U("taza")} de leche. ${A} usa ${N(f2)} de taza en una receta. ${Q(`¿Cuántas ${U("tazas")} de leche ${C("quedan")}?`)}`,
    ];
  }
  return mk(
    t,
    { kind: "number", value: s, unit: fu(s, unit), show: mix(s) },
    { expr: `${f1}${sub ? "-" : "+"}${f2}` },
    sub
      ? [
          "Two fractions with different denominators. We want what is left or the difference.",
          "Dos fracciones con denominadores distintos. Queremos lo que queda o la diferencia.",
        ]
      : [
          "Two fractions with different denominators are put together.",
          "Se juntan dos fracciones con denominadores distintos.",
        ],
    [
      `Rewrite both fractions with a common denominator, then ${sub ? "subtract" : "add"} the numerators.`,
      `Escribe ambas fracciones con un denominador común y luego ${sub ? "resta" : "suma"} los numeradores.`,
    ],
    "fraction",
    { work: [work, work] },
  );
}
const ind = (g) => (g === "f" ? "una" : "un");

function g56_mixedAddSub(r, P = {}) {
  const sub = P.op === "sub";
  const [A] = names(r, 1);
  let [d1, d2, n1, n2, w1, w2] = [2, 4, 1, 1, 3, 1];
  let v1 = fr(7, 2);
  let v2 = fr(5, 4);
  for (let i = 0; i < 200; i++) {
    d1 = r.pick([2, 3, 4, 5, 6, 8]);
    d2 = r.pick([2, 3, 4, 5, 6, 8]);
    n1 = r.int(1, d1 - 1);
    n2 = r.int(1, d2 - 1);
    w1 = r.int(1, 4);
    w2 = r.int(1, 3);
    v1 = fr(w1 * d1 + n1, d1);
    v2 = fr(w2 * d2 + n2, d2);
    if (d1 !== d2 && gcd(n1, d1) === 1 && gcd(n2, d2) === 1 && (!sub || v1.cmp(v2) > 0)) break;
  }
  const s = sub ? v1.sub(v2) : v1.add(v2);
  const l = lcm(d1, d2);
  const sg = sub ? MINUS : "+";
  const [m1, m2] = [`${w1} ${n1}/${d1}`, `${w2} ${n2}/${d2}`];
  const work = `${m1} ${sg} ${m2} = ${(v1.n * l) / v1.d}/${l} ${sg} ${(v2.n * l) / v2.d}/${l} = ${mix(s)}`;
  const t = sub
    ? [
        `${A} has a board that is ${N(m1)} ${U("meters")} long. ${A} cuts off ${N(m2)} ${U("meters")}. ${Q(`How many ${U("meters")} of board ${C("are left")}?`)}`,
        `${A} tiene una tabla de ${N(m1)} ${U("metros")} de largo. ${A} corta ${N(m2)} ${U("metros")}. ${Q(`¿Cuántos ${U("metros")} de tabla ${C("quedan")}?`)}`,
      ]
    : [
        `${A} buys ${N(m1)} ${U("pounds")} of apples and ${N(m2)} ${U("pounds")} of pears. ${Q(`How many ${U("pounds")} of fruit does ${A} buy ${C("in all")}?`)}`,
        `${A} compra ${N(m1)} ${U("libras")} de manzanas y ${N(m2)} ${U("libras")} de peras. ${Q(`¿Cuántas ${U("libras")} de fruta compra ${A} ${C("en total")}?`)}`,
      ];
  return mk(
    t,
    {
      kind: "number",
      value: s,
      unit: sub ? fu(s, { en: "meters", es: "metros" }) : { en: "pounds", es: "libras" },
      show: mix(s),
    },
    { expr: `(${w1}+${n1}/${d1})${sub ? "-" : "+"}(${w2}+${n2}/${d2})` },
    [
      `Two mixed numbers are ${sub ? "subtracted" : "added"}.`,
      `Se ${sub ? "restan" : "suman"} dos números mixtos.`,
    ],
    [
      `Write each mixed number as a fraction with the same denominator, ${sub ? "subtract" : "add"}, then write the result as a mixed number.`,
      `Escribe cada número mixto como fracción con el mismo denominador, ${sub ? "resta" : "suma"} y escribe el resultado como número mixto.`,
    ],
    "fraction",
    { work: [work, work] },
  );
}

function g56_fracRest(r) {
  const [A] = names(r, 1);
  let [d1, d2, n1, n2] = [4, 3, 1, 1];
  for (let i = 0; i < 200; i++) {
    [d1, d2] = r.pick(DEN);
    n1 = r.int(1, d1 - 1);
    n2 = r.int(1, d2 - 1);
    if (d1 !== d2 && fr(n1, d1).add(fr(n2, d2)).cmp(fr(1)) < 0) break;
  }
  const l = lcm(d1, d2);
  const rest = fr(l, l).sub(fr(n1, d1)).sub(fr(n2, d2));
  const [f1, f2] = [`${n1}/${d1}`, `${n2}/${d2}`];
  const work = `1 ${MINUS} ${f1} ${MINUS} ${f2} = ${l}/${l} ${MINUS} ${(n1 * l) / d1}/${l} ${MINUS} ${(n2 * l) / d2}/${l} = ${rest}`;
  const field = r.chance(0.5);
  return mk(
    field
      ? [
          `${A} plants ${N(f1)} of a field with corn and ${N(f2)} of the field with beans. ${A} plants wheat in ${C("the rest")}. ${Q(`What fraction of the ${U("field")} is wheat?`)}`,
          `${A} siembra ${N(f1)} de un campo con maíz y ${N(f2)} del campo con frijoles. ${A} siembra trigo en ${C("el resto")}. ${Q(`¿Qué fracción del ${U("campo")} es de trigo?`)}`,
        ]
      : [
          `${N(f1)} of the students in a class walk to school and ${N(f2)} ride a bus. ${C("The rest")} are driven by family. ${Q(`What fraction of the ${U("students")} are driven by family?`)}`,
          `${N(f1)} de los estudiantes de una clase caminan a la escuela y ${N(f2)} van en autobús. ${C("Los demás")} llegan en auto con su familia. ${Q(`¿Qué fracción de los ${U("estudiantes")} llega en auto con su familia?`)}`,
        ],
    {
      kind: "number",
      value: rest,
      show: mix(rest),
      unit: field
        ? { en: "of the field", es: "del campo" }
        : { en: "of the students", es: "de los estudiantes" },
    },
    { expr: `1-${f1}-${f2}` },
    [
      "A whole is split into three parts. Two parts are known.",
      "Un entero se divide en tres partes. Se conocen dos partes.",
    ],
    [
      "The whole is 1. Subtract both known fractions from 1, using a common denominator.",
      "El entero es 1. Resta de 1 las dos fracciones conocidas, con un denominador común.",
    ],
    "fraction",
    { work: [work, work], constants: [1] },
  );
}

// ------------------------------------------------------------------------------------------------ grade 5: expressions, patterns
function g56_costExpr(r, P = {}) {
  const coupon = P.mode === "coupon";
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const k = r.int(3, 8);
  const p = r.int(2, 9);
  const c = r.int(3, coupon ? Math.min(12, k * p - 2) : 20);
  const v = coupon ? k * p - c : k * p + c;
  return mk(
    coupon
      ? [
          `${A} buys ${N(k)} ${U(nn.en.many)} for ${N(money(p))} ${C("each")}. ${A} uses a ${N(money(c))} ${C("coupon")}. ${Q(`How much does ${A} pay ${C("in all")}?`)}`,
          `${A} compra ${N(k)} ${U(nn.es.many)} a ${N(money(p))} ${C("cada")} ${nn.es.one}. ${A} usa un ${C("cupón")} de ${N(money(c))}. ${Q(`¿Cuánto paga ${A} ${C("en total")}?`)}`,
        ]
      : [
          `${A} buys ${N(k)} ${U(nn.en.many)} for ${N(money(p))} ${C("each")}. ${A} also pays ${N(money(c))} for a bag. ${Q(`How much does ${A} spend ${C("in all")}?`)}`,
          `${A} compra ${N(k)} ${U(nn.es.many)} a ${N(money(p))} ${C("cada")} ${nn.es.one}. ${A} también paga ${N(money(c))} por una bolsa. ${Q(`¿Cuánto gasta ${A} ${C("en total")}?`)}`,
        ],
    { kind: "number", value: v, unit: null, show: money(v) },
    { expr: `${k}*${p}${coupon ? "-" : "+"}${c}` },
    [
      `${A} buys several ${nn.en.many} at one price and has one more amount to ${coupon ? "take off" : "add"}.`,
      `${A} compra ${nn.es.g === "f" ? "varias" : "varios"} ${nn.es.many} al mismo precio y hay otra cantidad para ${coupon ? "quitar" : "agregar"}.`,
    ],
    [
      `First multiply to find the cost of the ${nn.en.many}. Then ${coupon ? "subtract the coupon" : "add the other cost"}.`,
      `Primero multiplica para hallar el costo de ${los(nn)} ${nn.es.many}. Luego ${coupon ? "resta el cupón" : "suma el otro costo"}.`,
    ],
    "tape",
  );
}

function g56_groupsParen(r, P = {}) {
  const sub = P.mode === "sub";
  const [nn, n2] = nouns(r, 2);
  const [box] = r.sample(BUYABLE, 1);
  const g = r.int(3, 9);
  const a = r.int(sub ? 5 : 2, 9);
  const b = r.int(2, sub ? a - 2 : 8);
  const v = (sub ? a - b : a + b) * g;
  if (sub)
    return mk(
      [
        `Each of ${N(g)} groups starts with ${N(a)} ${U(nn.en.many)} and ${C("loses")} ${N(b)}. ${Q(`How many ${U(nn.en.many)} are ${C("left")} in all the groups?`)}`,
        `Cada uno de los ${N(g)} grupos empieza con ${N(a)} ${U(nn.es.many)} y ${C("pierde")} ${N(b)}. ${Q(`¿${ask(nn)} ${U(nn.es.many)} ${C("quedan")} en total entre todos los grupos?`)}`,
      ],
      { kind: "number", value: v, unit: T(nn) },
      { expr: `(${a}-${b})*${g}` },
      [
        "Every group has the same start and the same loss.",
        "Cada grupo tiene el mismo inicio y la misma pérdida.",
      ],
      [
        "Find what is left in one group first, then multiply by the number of groups.",
        "Halla primero lo que queda en un grupo y luego multiplica por el número de grupos.",
      ],
      "groups",
    );
  return mk(
    [
      `Each of ${N(g)} ${box.en.many} holds ${N(a)} ${U(nn.en.many)} and ${N(b)} ${U(n2.en.many)}. ${Q(`How many ${U("things")} are there ${C("in all")}?`)}`,
      `${C("Cada")} ${uno(box.es.g)} de ${las(box.es.g)} ${N(g)} ${box.es.many} contiene ${N(a)} ${U(nn.es.many)} y ${N(b)} ${U(n2.es.many)}. ${Q(`¿Cuántas ${U("cosas")} hay ${C("en total")}?`)}`,
    ],
    { kind: "number", value: v, unit: { en: "things", es: "cosas" } },
    { expr: `(${a}+${b})*${g}` },
    [
      `Every ${box.en.one} holds the same two kinds of things.`,
      `Cada ${box.es.one} contiene las mismas dos clases de cosas.`,
    ],
    [
      `Add to find how many are in one ${box.en.one}, then multiply by the number of ${box.en.many}.`,
      `Suma para hallar cuántas hay en ${la(box.es.g)} ${box.es.one} y luego multiplica por el número de ${box.es.many}.`,
    ],
    "groups",
  );
}

function g56_exprTwoProducts(r) {
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const [box] = r.sample(BUYABLE, 1);
  const k = r.int(3, 6);
  const per = r.int(6, 12);
  const m = r.int(3, 6);
  const q = r.int(2, Math.max(2, Math.floor((k * per - 2) / m)));
  return mk(
    [
      `${A} buys ${N(k)} ${box.en.many} of ${U(nn.en.many)}. There are ${N(per)} ${nn.en.many} in ${C("each")} ${box.en.one}. ${A} gives ${N(q)} ${nn.en.many} to ${C("each")} of ${N(m)} friends. ${Q(`How many ${U(nn.en.many)} does ${A} have ${C("left")}?`)}`,
      `${A} compra ${N(k)} ${box.es.many} de ${U(nn.es.many)}. Hay ${N(per)} ${nn.es.many} en ${C("cada")} ${box.es.one}. ${A} da ${N(q)} ${nn.es.many} a ${C("cada")} uno de ${N(m)} amigos. ${Q(`¿${ask(nn)} ${U(nn.es.many)} le ${C("quedan")} a ${A}?`)}`,
    ],
    { kind: "number", value: k * per - m * q, unit: T(nn) },
    { expr: `${k}*${per}-${m}*${q}` },
    [
      `${A} gets equal groups, then gives the same amount to each of several friends.`,
      `${A} recibe grupos iguales y luego da la misma cantidad a cada uno de varios amigos.`,
    ],
    [
      "Multiply to find how many came in. Multiply to find how many went out. Then subtract.",
      "Multiplica para hallar cuántos entraron. Multiplica para hallar cuántos salieron. Luego resta.",
    ],
    "tape",
  );
}

const PATTERN = [
  (a, d, n) => [
    [
      `Figure 1 of a tile pattern has ${N(a)} tiles. Each next figure has ${N(d)} ${C("more")} tiles than the one before. ${Q(`How many ${U("tiles")} are in Figure ${N(n)}?`)}`,
      `La figura 1 de un patrón de baldosas tiene ${N(a)} baldosas. Cada figura siguiente tiene ${N(d)} baldosas ${C("más")} que la anterior. ${Q(`¿Cuántas ${U("baldosas")} hay en la figura ${N(n)}?`)}`,
    ],
    { en: "tiles", es: "baldosas" },
  ],
  (a, d, n) => [
    [
      `On day 1, a plant is ${N(a)} ${U("centimeters")} tall. It grows ${N(d)} centimeters ${C("every day")}. ${Q(`How many ${U("centimeters")} tall is the plant on day ${N(n)}?`)}`,
      `El día 1, una planta mide ${N(a)} ${U("centímetros")} de alto. Crece ${N(d)} centímetros ${C("cada día")}. ${Q(`¿Cuántos ${U("centímetros")} de alto mide la planta el día ${N(n)}?`)}`,
    ],
    { en: "centimeters", es: "centímetros" },
  ],
  (a, d, n) => [
    [
      `One table seats ${N(a)} people. ${C("Each")} table added to the end seats ${N(d)} ${C("more")} people. ${Q(`How many ${U("people")} can sit at ${N(n)} tables in a row?`)}`,
      `Una mesa tiene lugar para ${N(a)} personas. ${C("Cada")} mesa que se agrega al final da lugar a ${N(d)} personas ${C("más")}. ${Q(`¿Cuántas ${U("personas")} pueden sentarse en ${N(n)} mesas en fila?`)}`,
    ],
    { en: "people", es: "personas" },
  ],
];
function g56_patternNth(r, P = {}) {
  const a = r.int(3, 9);
  const d = r.int(2, 6);
  const n = r.int(6, 12);
  const [t, unit] = PATTERN[P.story ?? 0](a, d, n);
  return mk(
    t,
    { kind: "number", value: a + (n - 1) * d, unit },
    { expr: `${a}+(${n}-1)*${d}` },
    [
      "A pattern starts at one number and grows by the same amount each step.",
      "Un patrón empieza en un número y crece la misma cantidad en cada paso.",
    ],
    [
      "From the first term, there are one fewer steps than the term number. Multiply the steps by the growth and add the start.",
      "Desde el primer término hay un paso menos que el número del término. Multiplica los pasos por el aumento y suma el inicio.",
    ],
    "table",
    { constants: [1] },
  );
}

function g56_patternDouble(r) {
  const s = r.int(2, 5);
  const m = r.pick([2, 3]);
  const n = m === 2 ? r.int(5, 7) : r.int(4, 5);
  return mk(
    [
      `A colony has ${N(s)} cells at hour 1. Every hour, the number of cells is ${C("multiplied by")} ${N(m)}. ${Q(`How many ${U("cells")} are there at hour ${N(n)}?`)}`,
      `Una colonia tiene ${N(s)} células en la hora 1. Cada hora, el número de células se ${C("multiplica por")} ${N(m)}. ${Q(`¿Cuántas ${U("células")} hay en la hora ${N(n)}?`)}`,
    ],
    { kind: "number", value: s * m ** (n - 1), unit: { en: "cells", es: "células" } },
    { expr: `${s}*${m}^(${n}-1)` },
    [
      "The colony is multiplied by the same number every hour.",
      "La colonia se multiplica por el mismo número cada hora.",
    ],
    [
      "Multiply by the same number once for each step after the first hour. Repeated multiplication is a power.",
      "Multiplica por el mismo número una vez por cada paso después de la primera hora. La multiplicación repetida es una potencia.",
    ],
    "table",
    { constants: [1] },
  );
}

function g56_patternWhich(r) {
  const [A] = names(r, 1);
  const a = r.int(3, 9);
  const d = r.int(2, 5);
  const n = r.int(6, 12);
  const goal = a + (n - 1) * d;
  return mk(
    [
      `${A} saves ${N(money(a))} in week 1. Each week ${A} saves ${N(money(d))} ${C("more")} than the week before. ${Q(`In which ${U("week")} does ${A} save ${N(money(goal))}?`)}`,
      `${A} ahorra ${N(money(a))} en la semana 1. Cada semana ${A} ahorra ${N(money(d))} ${C("más")} que la semana anterior. ${Q(`¿En qué ${U("semana")} ahorra ${A} ${N(money(goal))}?`)}`,
    ],
    { kind: "number", value: n, unit: null, show: { en: `week ${n}`, es: `semana ${n}` } },
    { expr: `(${goal}-${a})/${d}+1` },
    [
      `${A} saves a little more each week. We want the week with a given amount.`,
      `${A} ahorra un poco más cada semana. Buscamos la semana con una cantidad dada.`,
    ],
    [
      "Find how much the amount grew from week 1, divide by the growth per week, then count week 1 too.",
      "Halla cuánto creció la cantidad desde la semana 1, divide entre el aumento por semana y cuenta también la semana 1.",
    ],
    "table",
    { constants: [1] },
  );
}

// ------------------------------------------------------------------------------------------------ grade 5: volume, coordinates
const VU = [
  {
    en: "centimeters",
    es: "centímetros",
    cu: { en: "cubic centimeters", es: "centímetros cúbicos" },
    sq: { en: "square centimeters", es: "centímetros cuadrados" },
  },
  { en: "inches", es: "pulgadas", cu: { en: "cubic inches", es: "pulgadas cúbicas" },
    q: "Cuántas",
    sq: { en: "square inches", es: "pulgadas cuadradas" } },
  { en: "feet", es: "pies", cu: { en: "cubic feet", es: "pies cúbicos" },
    sq: { en: "square feet", es: "pies cuadrados" } },
  { en: "meters", es: "metros", cu: { en: "cubic meters", es: "metros cúbicos" },
    sq: { en: "square meters", es: "metros cuadrados" } },
];
const BOXES = [
  { en: "box", es: "caja", a: "una", d: "de la" },
  { en: "fish tank", es: "pecera", a: "una", d: "de la" },
  { en: "storage bin", es: "contenedor", a: "un", d: "del" },
  { en: "toy chest", es: "baúl de juguetes", a: "un", d: "del" },
];
const dims = (u, l, w, h) => [
  `${N(l)} ${U(u.en)} long, ${N(w)} ${U(u.en)} wide and ${N(h)} ${U(u.en)} tall`,
  `${N(l)} ${U(u.es)} de largo, ${N(w)} ${U(u.es)} de ancho y ${N(h)} ${U(u.es)} de alto`,
];
function g56_prismVolume(r, P = {}) {
  const u = r.pick(VU);
  const b = r.pick(BOXES);
  const [l, w, h] = [r.int(3, 9), r.int(2, 6), r.int(2, 7)];
  const d = dims(u, l, w, h);
  const missing = P.mode === "missing";
  const tall = missing ? r.int(2, 7) : h;
  const unit = missing ? u : u.cu;
  return mk(
    missing
      ? [
          `A ${b.en} has a ${C("volume")} of ${N(l * w * tall)} ${U(u.cu.en)}. The base is ${N(l)} ${U(u.en)} long and ${N(w)} ${U(u.en)} wide. ${Q(`How many ${U(u.en)} tall is the ${b.en}?`)}`,
          `${cap(b.a)} ${b.es} tiene un ${C("volumen")} de ${N(l * w * tall)} ${U(u.cu.es)}. La base mide ${N(l)} ${U(u.es)} de largo y ${N(w)} ${U(u.es)} de ancho. ${Q(`¿${u.q ?? "Cuántos"} ${U(u.es)} de alto mide ${b.d === "de la" ? "la" : "el"} ${b.es}?`)}`,
        ]
      : [
          `A ${b.en} is ${d[0]}. ${Q(`What is the ${C("volume")} of the ${b.en}, in ${U(u.cu.en)}?`)}`,
          `${cap(b.a)} ${b.es} mide ${d[1]}. ${Q(`¿Cuál es el ${C("volumen")} ${b.d} ${b.es}, en ${U(u.cu.es)}?`)}`,
        ],
    { kind: "number", value: missing ? tall : l * w * h, unit },
    { expr: missing ? `${l * w * tall}/(${l}*${w})` : `${l}*${w}*${h}` },
    missing
      ? [
          "We know the volume and two edges of a box. We want the third edge.",
          "Conocemos el volumen y dos aristas de una caja. Queremos la tercera arista.",
        ]
      : [
          `A ${b.en} has three edge lengths. We want how much space it holds.`,
          `${cap(b.a)} ${b.es} tiene tres medidas. Queremos saber cuánto espacio ocupa.`,
        ],
    missing
      ? [
          "Volume is length times width times height, so divide the volume by the base area.",
          "El volumen es largo por ancho por alto, así que divide el volumen entre el área de la base.",
        ]
      : [
          "Volume of a rectangular prism is length times width times height. Multiply the three edges.",
          "El volumen de un prisma rectangular es largo por ancho por alto. Multiplica las tres medidas.",
        ],
    "shape",
  );
}

function g56_twoPrisms(r, P = {}) {
  const u = r.pick(VU);
  const rest = P.mode === "tank";
  const [l, w] = [r.int(3, 9), r.int(2, 6)];
  if (rest) {
    const H = r.int(5, 9);
    const h = r.int(2, H - 2);
    return mk(
      [
        `A fish tank is ${N(l)} ${U(u.en)} long, ${N(w)} ${U(u.en)} wide and ${N(H)} ${U(u.en)} tall. The water is ${N(h)} ${U(u.en)} deep. ${Q(`How many ${U(u.cu.en)} of water must be added to ${C("fill")} the tank?`)}`,
        `Una pecera mide ${N(l)} ${U(u.es)} de largo, ${N(w)} ${U(u.es)} de ancho y ${N(H)} ${U(u.es)} de alto. El agua tiene ${N(h)} ${U(u.es)} de profundidad. ${Q(`¿${u.q ?? "Cuántos"} ${U(u.cu.es)} de agua hay que agregar para ${C("llenar")} la pecera?`)}`,
      ],
      { kind: "number", value: l * w * (H - h), unit: u.cu },
      { expr: `${l}*${w}*(${H}-${h})` },
      [
        "The tank is partly full. We want the empty space left.",
        "La pecera está llena a medias. Queremos el espacio vacío que queda.",
      ],
      [
        "Find the height that is still empty, then multiply it by length and width.",
        "Halla la altura que aún está vacía y multiplícala por el largo y el ancho.",
      ],
      "shape",
    );
  }
  const [l2, w2, h1, h2] = [r.int(2, 8), r.int(2, 5), r.int(2, 6), r.int(2, 6)];
  return mk(
    [
      `The first box is ${N(l)} ${U(u.en)} long, ${N(w)} ${U(u.en)} wide and ${N(h1)} ${U(u.en)} tall. The second box is ${N(l2)} ${U(u.en)} long, ${N(w2)} ${U(u.en)} wide and ${N(h2)} ${U(u.en)} tall. ${Q(`What is the ${C("total volume")} of the two boxes, in ${U(u.cu.en)}?`)}`,
      `La primera caja mide ${N(l)} ${U(u.es)} de largo, ${N(w)} ${U(u.es)} de ancho y ${N(h1)} ${U(u.es)} de alto. La segunda caja mide ${N(l2)} ${U(u.es)} de largo, ${N(w2)} ${U(u.es)} de ancho y ${N(h2)} ${U(u.es)} de alto. ${Q(`¿Cuál es el ${C("volumen total")} de las dos cajas, en ${U(u.cu.es)}?`)}`,
    ],
    { kind: "number", value: l * w * h1 + l2 * w2 * h2, unit: u.cu },
    { expr: `${l}*${w}*${h1}+${l2}*${w2}*${h2}` },
    [
      "Two boxes each have their own three measures.",
      "Dos cajas tienen cada una sus tres medidas.",
    ],
    [
      "Find the volume of each box by multiplying its three edges, then add the two volumes.",
      "Halla el volumen de cada caja multiplicando sus tres medidas y luego suma los dos volúmenes.",
    ],
    "shape",
  );
}

const PIECES = [
  { en: "robot", es: "robot", a: "Un" },
  { en: "game piece", es: "ficha", a: "Una" },
  { en: "toy car", es: "carrito", a: "Un" },
];
const pt = (x, y) => `(${N(x)}, ${N(y)})`;
function g56_gridMove(r, P = {}) {
  const th = r.pick(PIECES);
  const [x, y] = [r.int(1, 6), r.int(1, 6)];
  const back = P.back === true;
  const dx = back ? r.int(1, x) : r.int(1, 5);
  const dy = back ? r.int(1, y) : r.int(1, 5);
  const sx = back ? -dx : dx;
  const sy = back ? -dy : dy;
  const horiz = back ? ["left", "izquierda"] : ["right", "derecha"];
  const vert = back ? ["down", "abajo"] : ["up", "arriba"];
  return mk(
    [
      `A ${th.en} starts at the point ${pt(x, y)} on a coordinate grid. It moves ${N(dx)} ${U(dx === 1 ? "unit" : "units")} to the ${C(horiz[0])} and ${N(dy)} ${dy === 1 ? "unit" : "units"} ${C(vert[0])}. ${Q("At which point does it stop?")}`,
      `${th.a} ${th.es} empieza en el punto ${pt(x, y)} de una cuadrícula de coordenadas. Se mueve ${N(dx)} ${U(dx === 1 ? "unidad" : "unidades")} hacia la ${C(horiz[1])} y ${N(dy)} ${dy === 1 ? "unidad" : "unidades"} hacia ${C(vert[1])}. ${Q("¿En qué punto termina?")}`,
    ],
    { kind: "pair", value: [x + sx, y + sy] },
    { pair: [`${x}${back ? "-" : "+"}${dx}`, `${y}${back ? "-" : "+"}${dy}`] },
    [
      "A moving object changes its x-coordinate or y-coordinate, not both with one move.",
      "Un objeto que se mueve cambia su coordenada x o su coordenada y, no ambas con un solo movimiento.",
    ],
    [
      "Moving right or left changes the first number. Moving up or down changes the second number.",
      "Moverse a la derecha o a la izquierda cambia el primer número. Moverse hacia arriba o hacia abajo cambia el segundo.",
    ],
    "grid",
  );
}

const PLACES = [
  { en: "library", es: "biblioteca", a: "La", b: "la" },
  { en: "park", es: "parque", a: "El", b: "el" },
  { en: "school", es: "escuela", a: "La", b: "la" },
  { en: "market", es: "mercado", a: "El", b: "el" },
];
function g56_gridDistance(r, P = {}) {
  const [p1, p2] = r.sample(PLACES, 2);
  const vert = P.axis === "v";
  const a = r.int(1, 5);
  const b = r.int(a + 3, 12);
  const c = r.int(1, 9);
  const [s, e] = vert ? [pt(c, a), pt(c, b)] : [pt(a, c), pt(b, c)];
  return mk(
    [
      `On a map grid, the ${p1.en} is at ${s} and the ${p2.en} is at ${e}. ${Q(`How many ${U("units")} ${C("apart")} are the ${p1.en} and the ${p2.en}?`)}`,
      `En una cuadrícula de mapa, ${p1.b} ${p1.es} está en ${s} y ${p2.b} ${p2.es} está en ${e}. ${Q(`¿A cuántas ${U("unidades")} ${C("de distancia")} están ${p1.b} ${p1.es} y ${p2.b} ${p2.es}?`)}`,
    ],
    { kind: "number", value: b - a, unit: { en: "units", es: "unidades" } },
    { expr: `${b}-${a}` },
    [
      `Two places on a map grid are on the same ${vert ? "vertical" : "horizontal"} line.`,
      `Dos lugares de una cuadrícula están en la misma línea ${vert ? "vertical" : "horizontal"}.`,
    ],
    [
      `The ${vert ? "x" : "y"}-coordinates match, so subtract the ${vert ? "y" : "x"}-coordinates.`,
      `Las coordenadas ${vert ? "x" : "y"} son iguales, así que resta las coordenadas ${vert ? "y" : "x"}.`,
    ],
    "grid",
  );
}

function g56_gridPath(r) {
  const [x1, y1] = [r.int(1, 4), r.int(1, 4)];
  const [x2, y2] = [r.int(x1 + 2, 10), r.int(y1 + 2, 10)];
  return mk(
    [
      `A bike path goes east from ${pt(x1, y1)} to ${pt(x2, y1)}. Then it goes north to ${pt(x2, y2)}. Each ${U("unit")} on the grid is 1 block. ${Q(`How many ${U("units")} long is the path ${C("in all")}?`)}`,
      `Un sendero para bicicletas va hacia el este desde ${pt(x1, y1)} hasta ${pt(x2, y1)}. Luego va hacia el norte hasta ${pt(x2, y2)}. Cada ${U("unidad")} de la cuadrícula es 1 cuadra. ${Q(`¿Cuántas ${U("unidades")} mide el sendero ${C("en total")}?`)}`,
    ],
    { kind: "number", value: x2 - x1 + (y2 - y1), unit: { en: "units", es: "unidades" } },
    { expr: `(${x2}-${x1})+(${y2}-${y1})` },
    [
      "A path has one straight part going across and one going up.",
      "Un sendero tiene un tramo recto horizontal y otro hacia arriba.",
    ],
    [
      "Find the length of each straight part by subtracting coordinates, then add the two lengths.",
      "Halla la longitud de cada tramo restando coordenadas y luego suma las dos longitudes.",
    ],
    "grid",
  );
}

// ------------------------------------------------------------------------------------------------ grade 5: measurement
const CONV = [
  {
    big: { en: "meters", es: "metros", one: { en: "meter", es: "metro" } },
    small: { en: "centimeters", es: "centímetros" },
    k: 100,
    say: (A, v, u) => [
      `${A} has a ribbon that is ${N(v)} ${U(u.en)} long.`,
      `${A} tiene un listón de ${N(v)} ${U(u.es)} de largo.`,
    ],
    cmp: (P, v, u) => [
      `${P} jumped ${N(v)} ${U(u.en)}.`,
      `${P} saltó ${N(v)} ${U(u.es)}.`,
    ],
    qc: [`Who jumped ${C("farther")}?`, `¿Quién saltó ${C("más lejos")}?`],
    tot: (A, x, y) => [
      `${A} cuts a rope that is ${N(x)} ${U("meters")} long and another rope that is ${N(y)} ${U("centimeters")} long.`,
      `${A} corta una cuerda de ${N(x)} ${U("metros")} de largo y otra cuerda de ${N(y)} ${U("centímetros")} de largo.`,
    ],
    qt: [
      `How many ${U("centimeters")} of rope is that ${C("in all")}?`,
      `¿Cuántos ${U("centímetros")} de cuerda son ${C("en total")}?`,
    ],
  },
  {
    big: { en: "liters", es: "litros", one: { en: "liter", es: "litro" } },
    small: { en: "milliliters", es: "mililitros" },
    k: 1000,
    say: (A, v, u) => [
      `${A} pours ${N(v)} ${U(u.en)} of juice into a jug.`,
      `${A} vierte ${N(v)} ${U(u.es)} de jugo en una jarra.`,
    ],
    cmp: (P, v, u) => [
      `${P} drank ${N(v)} ${U(u.en)} of water.`,
      `${P} bebió ${N(v)} ${U(u.es)} de agua.`,
    ],
    qc: [`Who drank ${C("more")}?`, `¿Quién bebió ${C("más")}?`],
    tot: (A, x, y) => [
      `${A} mixes ${N(x)} ${U("liters")} of juice with ${N(y)} ${U("milliliters")} of lemonade.`,
      `${A} mezcla ${N(x)} ${U("litros")} de jugo con ${N(y)} ${U("mililitros")} de limonada.`,
    ],
    qt: [
      `How many ${U("milliliters")} of drink is that ${C("in all")}?`,
      `¿Cuántos ${U("mililitros")} de bebida son ${C("en total")}?`,
    ],
  },
  {
    big: { en: "kilograms", es: "kilogramos", one: { en: "kilogram", es: "kilogramo" } },
    small: { en: "grams", es: "gramos" },
    k: 1000,
    say: (A, v, u) => [
      `${A} buys ${N(v)} ${U(u.en)} of rice.`,
      `${A} compra ${N(v)} ${U(u.es)} de arroz.`,
    ],
    cmp: (P, v, u) => [
      `The backpack of ${P} weighs ${N(v)} ${U(u.en)}.`,
      `La mochila de ${P} pesa ${N(v)} ${U(u.es)}.`,
    ],
    qc: [
      `Whose backpack weighs ${C("more")}?`,
      `¿De quién es la mochila que pesa ${C("más")}?`,
    ],
    tot: (A, x, y) => [
      `${A} buys ${N(x)} ${U("kilograms")} of apples and ${N(y)} ${U("grams")} of grapes.`,
      `${A} compra ${N(x)} ${U("kilogramos")} de manzanas y ${N(y)} ${U("gramos")} de uvas.`,
    ],
    qt: [
      `How many ${U("grams")} of fruit is that ${C("in all")}?`,
      `¿Cuántos ${U("gramos")} de fruta son ${C("en total")}?`,
    ],
  },
  {
    big: { en: "kilometers", es: "kilómetros", one: { en: "kilometer", es: "kilómetro" } },
    small: { en: "meters", es: "metros" },
    k: 1000,
    say: (A, v, u) => [
      `${A} walks ${N(v)} ${U(u.en)} to school.`,
      `${A} camina ${N(v)} ${U(u.es)} hasta la escuela.`,
    ],
  },
];
const fact = (c) => [
  `${N(1)} ${U(c.big.one.en)} ${C("equals")} ${N(c.k)} ${U(c.small.en)}.`,
  `${N(1)} ${U(c.big.one.es)} ${C("equivale a")} ${N(c.k)} ${U(c.small.es)}.`,
];
function g56_convertDec(r, P = {}) {
  const [A] = names(r, 1);
  const c = r.pick(CONV);
  const f = fact(c);
  const step = c.k / 100;
  if (P.dir === "down") {
    let s = nz(r.int(120, 4800));
    if (s % c.k === 0) s += 1;
    const places = c.k === 100 ? 2 : 3;
    const [a, b] = c.say(A, num3(s), c.small);
    return mk(
      [
        `${a} ${f[0]} ${Q(`How many ${U(c.big.en)} is that?`)}`,
        `${b} ${f[1]} ${Q(`¿Cuántos ${U(c.big.es)} son?`)}`,
      ],
      { kind: "number", value: dc(s, places), unit: c.big },
      { expr: `${s}/${c.k}` },
      [
        `${A} has a measurement in a small unit. We want it in a bigger unit.`,
        `${A} tiene una medida en una unidad pequeña. La queremos en una unidad mayor.`,
      ],
      [
        "A bigger unit needs fewer of them, so divide by the number of small units in one big unit.",
        "Una unidad mayor necesita menos, así que divide entre el número de unidades pequeñas que hay en una grande.",
      ],
      "numberline",
    );
  }
  const x = nz(r.int(120, 980));
  const [a, b] = c.say(A, dc(x), c.big);
  return mk(
    [
      `${a} ${f[0]} ${Q(`How many ${U(c.small.en)} is that?`)}`,
      `${b} ${f[1]} ${Q(`¿Cuántos ${U(c.small.es)} son?`)}`,
    ],
    { kind: "number", value: x * step, unit: c.small },
    { expr: `${dc(x)}*${c.k}` },
    [
      `${A} has a measurement in a big unit. We want it in a smaller unit.`,
      `${A} tiene una medida en una unidad grande. La queremos en una unidad menor.`,
    ],
    [
      "A smaller unit needs more of them, so multiply by the number of small units in one big unit.",
      "Una unidad menor necesita más, así que multiplica por el número de unidades pequeñas que hay en una grande.",
    ],
    "numberline",
  );
}
const num3 = (s) => (s >= 1000 ? `${Math.trunc(s / 1000)},${String(s % 1000).padStart(3, "0")}` : String(s));

function g56_whichLonger(r) {
  const [A, B] = names(r, 2);
  const c = r.pick(CONV.slice(0, 3));
  const f = fact(c);
  const step = c.k / 100;
  const xh = nz(r.int(110, 480));
  const xs = xh * step;
  const y = xs + r.pick([-1, 1]) * r.int(8, 60);
  const bigIdx = r.int(0, 1);
  const [a, b] = [
    c.cmp(A, bigIdx === 0 ? dc(xh) : num3(y), bigIdx === 0 ? c.big : c.small),
    c.cmp(B, bigIdx === 1 ? dc(xh) : num3(y), bigIdx === 1 ? c.big : c.small),
  ];
  const bigWins = xs > y;
  const exprs = [`${dc(xh)}*${c.k}`, `${y}`];
  return mk(
    [
      `${a[0]} ${b[0]} ${f[0]} ${Q(c.qc[0])}`,
      `${a[1]} ${b[1]} ${f[1]} ${Q(c.qc[1])}`,
    ],
    { kind: "choice", options: [A, B], index: bigWins ? bigIdx : 1 - bigIdx },
    { pick: { values: bigIdx === 0 ? exprs : [exprs[1], exprs[0]], rule: "max" } },
    [
      "Two people measured with different units, so the numbers cannot be compared yet.",
      "Dos personas midieron con unidades distintas, así que todavía no se pueden comparar los números.",
    ],
    [
      "Change both measures to the same unit, then compare the two numbers.",
      "Convierte ambas medidas a la misma unidad y luego compara los dos números.",
    ],
    "bars",
    { constants: [c.k] },
  );
}

function g56_convertTotal(r) {
  const [A] = names(r, 1);
  const c = r.pick(CONV.slice(0, 3));
  const f = fact(c);
  const xh = nz(r.int(120, 480));
  const y = r.int(15, 90) * (c.k === 100 ? 1 : 5) + 1;
  const [a, b] = c.tot(A, dc(xh), y);
  return mk(
    [`${a} ${f[0]} ${Q(c.qt[0])}`, `${b} ${f[1]} ${Q(c.qt[1])}`],
    { kind: "number", value: xh * (c.k / 100) + y, unit: c.small },
    { expr: `${dc(xh)}*${c.k}+${y}` },
    [
      "Two amounts are given in different units and we want them put together.",
      "Dos cantidades están en unidades distintas y queremos juntarlas.",
    ],
    [
      "Change the big unit to the small unit first, then add the two amounts.",
      "Primero cambia la unidad grande a la pequeña y luego suma las dos cantidades.",
    ],
    "tape",
  );
}

// ------------------------------------------------------------------------------------------------ grade 5: data
const listEn = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
const listEs = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} y ${a.at(-1)}`);
const marked = (arr) => arr.map((v) => N(v));
function g56_meanLevel(r, P = {}) {
  const n = P.n ?? r.int(3, 5);
  const [nn] = nouns(r);
  const [box] = r.sample(CONTAINERS, 1);
  const [A] = names(r, 1);
  const m = r.int(4, 9);
  let vals = [];
  for (let i = 0; i < 100; i++) {
    vals = Array.from({ length: n - 1 }, () => r.int(2, 2 * m - 2));
    const last = m * n - vals.reduce((t, v) => t + v, 0);
    vals.push(last);
    if (last >= 2 && last <= 2 * m + 3 && !vals.includes(m) && new Set(vals).size > 1) break;
  }
  return mk(
    [
      `${N(n)} ${box.en.many} hold ${listEn(marked(vals))} ${nn.en.many}. ${A} moves ${nn.en.many} so that ${C("each")} ${box.en.one} has the same number. ${Q(`How many ${U(nn.en.many)} are in each ${box.en.one} then?`)}`,
      `${N(n)} ${box.es.many} tienen ${listEs(marked(vals))} ${nn.es.many}. ${A} mueve ${nn.es.many} para que ${C("cada")} ${box.es.one} tenga la misma cantidad. ${Q(`¿${ask(nn)} ${U(nn.es.many)} hay en cada ${box.es.one} entonces?`)}`,
    ],
    { kind: "number", value: m, unit: T(nn) },
    { expr: `(${vals.join("+")})/${n}` },
    [
      `Several ${box.en.many} have different numbers of ${nn.en.many}. They are leveled out to be equal.`,
      `${box.es.g === "f" ? "Varias" : "Varios"} ${box.es.many} tienen cantidades distintas de ${nn.es.many}. Se nivelan para que sean iguales.`,
    ],
    [
      "Leveling out means finding the mean: add all the amounts, then divide by how many there are.",
      "Nivelar es hallar la media: suma todas las cantidades y divide entre cuántas hay.",
    ],
    "dots",
  );
}

function g56_meanMissing(r) {
  const [A] = names(r, 1);
  const n = r.int(4, 5);
  const m = r.int(8, 15);
  let vals = [];
  let need = 0;
  for (let i = 0; i < 200; i++) {
    vals = Array.from({ length: n - 1 }, () => r.int(m - 4, m + 4));
    need = m * n - vals.reduce((t, v) => t + v, 0);
    if (need >= m - 4 && need <= m + 4 && need !== m) break;
  }
  return mk(
    [
      `${A} scored ${listEn(marked(vals))} ${U("points")} in the first ${N(n - 1)} games. ${A} wants a ${C("mean")} of ${N(m)} points over ${N(n)} games. ${Q(`How many ${U("points")} must ${A} score in the last game?`)}`,
      `${A} anotó ${listEs(marked(vals))} ${U("puntos")} en los primeros ${N(n - 1)} juegos. ${A} quiere una ${C("media")} de ${N(m)} puntos en ${N(n)} juegos. ${Q(`¿Cuántos ${U("puntos")} debe anotar ${A} en el último juego?`)}`,
    ],
    { kind: "number", value: need, unit: { en: "points", es: "puntos" } },
    { expr: `${m}*${n}-(${vals.join("+")})` },
    [
      `${A} knows some scores and the mean ${A} wants. One score is missing.`,
      `${A} conoce algunos puntajes y la media que quiere. Falta un puntaje.`,
    ],
    [
      "Find the total points needed for that mean (mean times number of games), then subtract the points already scored.",
      "Halla el total de puntos que se necesita para esa media (media por número de juegos) y resta los puntos ya anotados.",
    ],
    "tape",
  );
}

const FR_SETS = [
  [fr(1, 4), fr(1, 2), fr(3, 4)],
  [fr(1, 8), fr(1, 4), fr(3, 8), fr(1, 2)],
];
function g56_linePlotTotal(r) {
  const set = r.sample(r.pick(FR_SETS), 3);
  const cnt = [r.int(1, 4), r.int(2, 4), r.int(1, 3)];
  const f = set.map((v) => `${v.n}/${v.d}`);
  const total = set.reduce((t, v, i) => t.add(fr(v.n * cnt[i], v.d)), fr(0));
  const part = (n, fs, i) => {
    const en = `${N(n)} ${n === 1 ? "ribbon is" : "ribbons are"} ${N(fs)} ${U("meter")} long`;
    const es = `${N(n)} ${n === 1 ? "listón mide" : "listones miden"} ${N(fs)} de ${U("metro")}`;
    return [en, es][i];
  };
  return mk(
    [
      `A line plot shows ribbon lengths. ${cap(part(cnt[0], f[0], 0))}, ${part(cnt[1], f[1], 0)} and ${part(cnt[2], f[2], 0)}. ${Q(`How many ${U("meters")} of ribbon are there ${C("in all")}?`)}`,
      `Un diagrama de puntos muestra longitudes de listones. ${cap(part(cnt[0], f[0], 1))}, ${part(cnt[1], f[1], 1)} y ${part(cnt[2], f[2], 1)}. ${Q(`¿Cuántos ${U("metros")} de listón hay ${C("en total")}?`)}`,
    ],
    { kind: "number", value: total, unit: { en: "meters", es: "metros" }, show: mix(total) },
    { expr: cnt.map((n, i) => `${n}*(${f[i]})`).join("+") },
    [
      "A line plot shows how many ribbons have each length. We want all the ribbon together.",
      "Un diagrama de puntos muestra cuántos listones tienen cada longitud. Queremos todo el listón junto.",
    ],
    [
      "Multiply each length by how many ribbons have it, then add the three results.",
      "Multiplica cada longitud por cuántos listones la tienen y suma los tres resultados.",
    ],
    "dots",
    { work: [cnt.map((n, i) => `${n} × ${f[i]}`).join(" + ") + ` = ${mix(total)}`, cnt.map((n, i) => `${n} × ${f[i]}`).join(" + ") + ` = ${mix(total)}`] },
  );
}

// ------------------------------------------------------------------------------------------------ grade 5: modeling, justify
const FOODS_CUP = [
  { en: "oats", es: "avena" },
  { en: "flour", es: "harina" },
  { en: "milk", es: "leche" },
  { en: "sugar", es: "azúcar" },
  { en: "rice", es: "arroz" },
];
const fracPick = (r, ds = [2, 3, 4, 5, 6, 8]) => {
  const d = r.pick(ds);
  return [r.int(1, d - 1), d];
};
function g56_scaleRecipe(r, P = {}) {
  const [A] = names(r, 1);
  const f = r.pick(FOODS_CUP);
  const [n, d] = fracPick(r);
  const cups = { en: "cups", es: "tazas" };
  if (P.mode === "part") {
    const [n2, d2] = fracPick(r, [2, 3, 4]);
    const v = fr(n, d).mul(fr(n2, d2));
    const w = `${n}/${d} × ${n2}/${d2} = ${n * n2}/${d * d2}${v.n * d * d2 === n * n2 * v.d ? "" : ` = ${v}`}`;
    return mk(
      [
        `A recipe uses ${N(`${n}/${d}`)} ${U("cup")} of ${f.en}. ${A} makes ${N(`${n2}/${d2}`)} ${C("of")} the recipe. ${Q(`How many ${U("cups")} of ${f.en} does ${A} use?`)}`,
        `Una receta usa ${N(`${n}/${d}`)} de ${U("taza")} de ${f.es}. ${A} prepara ${N(`${n2}/${d2}`)} ${C("de")} la receta. ${Q(`¿Cuántas ${U("tazas")} de ${f.es} usa ${A}?`)}`,
      ],
      { kind: "number", value: v, unit: fu(v, cups), show: mix(v) },
      { expr: `(${n}/${d})*(${n2}/${d2})` },
      [
        "A recipe is made smaller, so we need a fraction of a fraction.",
        "Una receta se hace más pequeña, así que necesitamos una fracción de una fracción.",
      ],
      [
        "Taking a fraction of an amount means multiplying: multiply the numerators and the denominators.",
        "Tomar una fracción de una cantidad significa multiplicar: multiplica los numeradores y los denominadores.",
      ],
      "fraction",
      { work: [w, w] },
    );
  }
  const k = r.int(3, 8);
  const v = fr(n * k, d);
  const w = `${k} × ${n}/${d} = ${k * n}/${d}${v.d === 1 || v.n === k * n ? "" : ` = ${mix(v)}`}`;
  return mk(
    [
      `One batch of a recipe uses ${N(`${n}/${d}`)} ${U("cup")} of ${f.en}. ${A} makes ${N(k)} ${C("batches")}. ${Q(`How many ${U("cups")} of ${f.en} does ${A} need ${C("in all")}?`)}`,
      `Una tanda de una receta usa ${N(`${n}/${d}`)} de ${U("taza")} de ${f.es}. ${A} prepara ${N(k)} ${C("tandas")}. ${Q(`¿Cuántas ${U("tazas")} de ${f.es} necesita ${A} ${C("en total")}?`)}`,
    ],
    { kind: "number", value: v, unit: fu(v, cups), show: mix(v) },
    { expr: `${k}*(${n}/${d})` },
    [
      "A recipe amount is repeated for several batches.",
      "La cantidad de una receta se repite en varias tandas.",
    ],
    [
      "Each batch uses the same fraction, so multiply the number of batches by the fraction.",
      "Cada tanda usa la misma fracción, así que multiplica el número de tandas por la fracción.",
    ],
    "fraction",
    { work: [w, w] },
  );
}

function g56_moneyTotal(r, P = {}) {
  const [A] = names(r, 1);
  const [n1, n2] = nouns(r, 2);
  const [k1, k2] = [r.int(2, 5), r.int(2, 4)];
  const change = P.change === true;
  const bill = 20;
  let [c1, c2] = [125, 85];
  for (let i = 0; i < 100; i++) {
    [c1, c2] = [5 * r.int(5, 39), 5 * r.int(5, 39)];
    if (!change || k1 * c1 + k2 * c2 <= bill * 100 - 25) break;
  }
  const total = k1 * c1 + k2 * c2;
  const buy = [
    `${A} buys ${N(k1)} ${U(n1.en.many)} for ${N(usd(c1))} ${C("each")} and ${N(k2)} ${U(n2.en.many)} for ${N(usd(c2))} each.`,
    `${A} compra ${N(k1)} ${U(n1.es.many)} a ${N(usd(c1))} ${C("cada")} ${uno(n1.es.g)} y ${N(k2)} ${U(n2.es.many)} a ${N(usd(c2))} cada ${uno(n2.es.g)}.`,
  ];
  if (change)
    return mk(
      [
        `${buy[0]} ${A} pays with a ${N(money(bill))} bill. ${Q(`How much ${C("change")} does ${A} get back?`)}`,
        `${buy[1]} ${A} paga con un billete de ${N(money(bill))}. ${Q(`¿Cuánto ${C("cambio")} recibe ${A}?`)}`,
      ],
      { kind: "number", value: dc(bill * 100 - total), unit: null, show: usd(bill * 100 - total) },
      { expr: `${bill}-(${k1}*${dc(c1)}+${k2}*${dc(c2)})` },
      [
        `${A} buys two kinds of things and pays with a bill.`,
        `${A} compra dos clases de cosas y paga con un billete.`,
      ],
      [
        "Find what each kind costs, add them for the total, then subtract the total from the bill.",
        "Halla lo que cuesta cada clase, súmalas para el total y resta el total del billete.",
      ],
      "tape",
    );
  return mk(
    [
      `${buy[0]} ${Q(`How much does ${A} spend ${C("in all")}?`)}`,
      `${buy[1]} ${Q(`¿Cuánto gasta ${A} ${C("en total")}?`)}`,
    ],
    { kind: "number", value: dc(total), unit: null, show: usd(total) },
    { expr: `${k1}*${dc(c1)}+${k2}*${dc(c2)}` },
    [
      `${A} buys two kinds of things, each kind at its own price.`,
      `${A} compra dos clases de cosas, cada clase con su precio.`,
    ],
    [
      "Multiply to find what each kind costs, then add the two costs.",
      "Multiplica para hallar lo que cuesta cada clase y suma los dos costos.",
    ],
    "tape",
  );
}

const FOF = [
  (a, f1, f2) => [
    [
      `A club has ${N(a)} ${U("members")}. ${N(f1)} of the members are new members. ${N(f2)} ${C("of")} the new members play soccer. ${Q(`How many ${U("members")} play soccer?`)}`,
      `Un club tiene ${N(a)} ${U("miembros")}. ${N(f1)} de los miembros son miembros nuevos. ${N(f2)} ${C("de")} los miembros nuevos juegan fútbol. ${Q(`¿Cuántos ${U("miembros")} juegan fútbol?`)}`,
    ],
    { en: "members", es: "miembros" },
  ],
  (a, f1, f2) => [
    [
      `A garden has ${N(a)} ${U("plants")}. ${N(f1)} of the plants are vegetables. ${N(f2)} ${C("of")} the vegetables are tomato plants. ${Q(`How many ${U("tomato plants")} are in the garden?`)}`,
      `Un jardín tiene ${N(a)} ${U("plantas")}. ${N(f1)} de las plantas son verduras. ${N(f2)} ${C("de")} las verduras son matas de tomate. ${Q(`¿Cuántas ${U("matas de tomate")} hay en el jardín?`)}`,
    ],
    { en: "tomato plants", es: "matas de tomate" },
  ],
  (a, f1, f2) => [
    [
      `A bakery bakes ${N(a)} ${U("muffins")}. ${N(f1)} of the muffins are blueberry. ${N(f2)} ${C("of")} the blueberry muffins sell before noon. ${Q(`How many ${U("blueberry muffins")} sell before noon?`)}`,
      `Una panadería hornea ${N(a)} ${U("magdalenas")}. ${N(f1)} de las magdalenas son de arándanos. ${N(f2)} ${C("de")} las magdalenas de arándanos se venden antes del mediodía. ${Q(`¿Cuántas ${U("magdalenas de arándanos")} se venden antes del mediodía?`)}`,
    ],
    { en: "blueberry muffins", es: "magdalenas de arándanos" },
  ],
];
function g56_fracOfFrac(r) {
  const [d1, d2] = [r.pick([2, 3, 4, 5]), r.pick([2, 3, 4, 5])];
  const [n1, n2] = [r.int(1, d1 - 1), r.int(1, d2 - 1)];
  const a = d1 * d2 * r.int(1, 3);
  const [t, unit] = r.pick(FOF)(a, `${n1}/${d1}`, `${n2}/${d2}`);
  return mk(
    t,
    { kind: "number", value: (((a * n1) / d1) * n2) / d2, unit },
    { expr: `${a}*(${n1}/${d1})*(${n2}/${d2})` },
    [
      "A group is split by one fraction, and then part of that part is split by another fraction.",
      "Un grupo se divide con una fracción y luego una parte de esa parte se divide con otra fracción.",
    ],
    [
      "Find the first part of the whole, then find the second fraction of that part.",
      "Halla la primera parte del total y luego halla la segunda fracción de esa parte.",
    ],
    "fraction",
  );
}

function g56_timesYesNo(r, P = {}) {
  const more = P.mode !== "less";
  let [n, d] = [3, 2];
  do {
    d = r.int(2, 8);
    n = r.int(1, 2 * d - 1);
  } while (gcd(n, d) !== 1 || n === d);
  const a = r.int(4, 12) * 5;
  const f = `${n}/${d}`;
  const yes = (n > d) === more;
  const t = r.pick([
    [
      `Last month, the class reading goal was ${N(a)} ${U("pages")}. This month, the goal is ${N(f)} ${C("times as many")} pages. ${Q(`Is this month's goal ${C(more ? "greater than" : "less than")} last month's goal?`)}`,
      `El mes pasado, la meta de lectura de la clase fue de ${N(a)} ${U("páginas")}. Este mes, la meta es ${N(f)} ${C("veces")} la meta del mes pasado. ${Q(`¿Es la meta de este mes ${C(more ? "mayor que" : "menor que")} la meta del mes pasado?`)}`,
    ],
    [
      `A rope is ${N(a)} ${U("meters")} long. A new rope is ${N(f)} ${C("times as long")}. ${Q(`Is the new rope ${C(more ? "longer than" : "shorter than")} the first rope?`)}`,
      `Una cuerda mide ${N(a)} ${U("metros")} de largo. Una cuerda nueva mide ${N(f)} ${C("veces")} lo que mide la primera. ${Q(`¿Es la cuerda nueva ${C(more ? "más larga que" : "más corta que")} la primera?`)}`,
    ],
  ]);
  return mk(
    t,
    { kind: "choice", options: YESNO, index: yes ? 0 : 1 },
    { truth: `${a}*(${n}/${d})${more ? ">" : "<"}${a}` },
    [
      "A number is multiplied by a fraction. We compare the result with the number we started with.",
      "Un número se multiplica por una fracción. Comparamos el resultado con el número del que partimos.",
    ],
    [
      "Multiplying by a fraction greater than 1 makes the amount larger. Multiplying by a fraction less than 1 makes it smaller. Check the fraction.",
      "Multiplicar por una fracción mayor que 1 agranda la cantidad. Multiplicar por una fracción menor que 1 la achica. Revisa la fracción.",
    ],
    "numberline",
  );
}

const SCALED = [
  (a, f) => [
    [
      `A statue is ${N(f)} ${C("as tall as")} a building that is ${N(a)} ${U("feet")} tall. ${Q(`How many ${U("feet")} tall is the statue?`)}`,
      `Una estatua mide ${N(f)} ${C("de la altura")} de un edificio de ${N(a)} ${U("pies")} de alto. ${Q(`¿Cuántos ${U("pies")} de alto mide la estatua?`)}`,
    ],
    { en: "feet", es: "pies" },
  ],
  (a, f) => [
    [
      `A model ship is ${N(f)} ${C("as long as")} a real ship that is ${N(a)} ${U("meters")} long. ${Q(`How many ${U("meters")} long is the model ship?`)}`,
      `Un barco a escala mide ${N(f)} ${C("de la longitud")} de un barco real de ${N(a)} ${U("metros")} de largo. ${Q(`¿Cuántos ${U("metros")} de largo mide el barco a escala?`)}`,
    ],
    { en: "meters", es: "metros" },
  ],
  (a, f) => [
    [
      `A small garden is ${N(f)} ${C("as wide as")} a field that is ${N(a)} ${U("meters")} wide. ${Q(`How many ${U("meters")} wide is the garden?`)}`,
      `Un jardín pequeño mide ${N(f)} ${C("del ancho")} de un campo de ${N(a)} ${U("metros")} de ancho. ${Q(`¿Cuántos ${U("metros")} de ancho mide el jardín?`)}`,
    ],
    { en: "meters", es: "metros" },
  ],
];
function g56_scaleDown(r) {
  let [n, d] = [2, 3];
  do {
    d = r.int(3, 8);
    n = r.int(2, d - 1);
  } while (gcd(n, d) !== 1);
  const a = d * r.int(2, 8);
  const [t, unit] = r.pick(SCALED)(a, `${n}/${d}`);
  return mk(
    t,
    { kind: "number", value: (a * n) / d, unit },
    { expr: `${a}*(${n}/${d})` },
    [
      "One thing is a fraction of the size of another thing.",
      "Una cosa tiene una fracción del tamaño de otra.",
    ],
    [
      "A fraction less than 1 of a length makes it shorter. Multiply the length by the fraction.",
      "Una fracción menor que 1 de una longitud la hace más corta. Multiplica la longitud por la fracción.",
    ],
    "fraction",
  );
}

function g56_whoMore(r) {
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  let [d1, d2, n1, n2] = [4, 6, 3, 5];
  for (let i = 0; i < 100; i++) {
    d1 = r.pick([3, 4, 5, 6, 8]);
    d2 = r.pick([3, 4, 5, 6, 8]);
    n1 = r.int(1, d1 - 1);
    n2 = r.int(1, d2 - 1);
    if (fr(n1, d1).cmp(fr(n2, d2)) !== 0 && gcd(n1, d1) === 1 && gcd(n2, d2) === 1) break;
  }
  const a = lcm(d1, d2) * r.int(1, 3);
  const [f1, f2] = [`${n1}/${d1}`, `${n2}/${d2}`];
  const first = fr(n1, d1).cmp(fr(n2, d2)) > 0 ? 0 : 1;
  return mk(
    [
      `${A} and ${B} each have ${N(a)} ${U(nn.en.many)}. ${A} gives away ${N(f1)} of ${A}'s ${nn.en.many}. ${B} gives away ${N(f2)} of ${B}'s ${nn.en.many}. ${Q(`Who gives away ${C("more")} ${U(nn.en.many)}?`)}`,
      `${A} y ${B} tienen ${N(a)} ${U(nn.es.many)} cada uno. ${A} regala ${N(f1)} de ${los(nn)} ${nn.es.many} de ${A}. ${B} regala ${N(f2)} de ${los(nn)} ${nn.es.many} de ${B}. ${Q(`¿Quién regala ${C("más")} ${U(nn.es.many)}?`)}`,
    ],
    { kind: "choice", options: [A, B], index: first },
    { pick: { values: [`${a}*(${f1})`, `${a}*(${f2})`], rule: "max" } },
    [
      "Two people start with the same amount and each gives away a different fraction of it.",
      "Dos personas empiezan con la misma cantidad y cada una regala una fracción distinta.",
    ],
    [
      "Find each fraction of the amount, then compare the two results.",
      "Halla cada fracción de la cantidad y compara los dos resultados.",
    ],
    "bars",
  );
}

// ------------------------------------------------------------------------------------------------ grade 6: ratios, rates, percents
const coprime = (r, lo, hi) => {
  let [a, b] = [2, 3];
  do {
    a = r.int(lo, hi);
    b = r.int(lo, hi);
  } while (a === b || gcd(a, b) !== 1);
  return [a, b];
};
const CUPS = { en: "cups", es: "tazas" };
const MIXES = [
  [{ en: "blue paint", es: "pintura azul" }, { en: "yellow paint", es: "pintura amarilla" }],
  [{ en: "peanuts", es: "cacahuates" }, { en: "raisins", es: "pasas" }],
  [{ en: "juice", es: "jugo" }, { en: "sparkling water", es: "agua con gas" }],
];
function g56_ratioEquiv(r, P = {}) {
  const [A] = names(r, 1);
  const [a, b] = coprime(r, 2, 7);
  const k = r.int(2, 6);
  const [m1, m2] = r.pick(MIXES);
  const intro =
    P.style === "ratio"
      ? [
          `The ${C("ratio")} of ${m1.en} to ${m2.en} in a mix is ${N(a)} to ${N(b)}.`,
          `La ${C("razón")} de ${m1.es} a ${m2.es} en una mezcla es de ${N(a)} a ${N(b)}.`,
        ]
      : [
          `A mix uses ${N(a)} ${U("cups")} of ${m1.en} ${C("for every")} ${N(b)} cups of ${m2.en}.`,
          `Una mezcla usa ${N(a)} ${U("tazas")} de ${m1.es} ${C("por cada")} ${N(b)} tazas de ${m2.es}.`,
        ];
  return mk(
    [
      `${intro[0]} ${A} uses ${N(a * k)} cups of ${m1.en} in a big batch. ${Q(`How many ${U("cups")} of ${m2.en} does ${A} use to make the ${C("same mix")}?`)}`,
      `${intro[1]} ${A} usa ${N(a * k)} tazas de ${m1.es} en una tanda grande. ${Q(`¿Cuántas ${U("tazas")} de ${m2.es} usa ${A} para hacer la ${C("misma mezcla")}?`)}`,
    ],
    { kind: "number", value: k * b, unit: CUPS },
    { expr: `${a * k}*${b}/${a}` },
    [
      "Two amounts are mixed in a fixed ratio. A bigger batch keeps the same ratio.",
      "Dos cantidades se mezclan en una razón fija. Una tanda más grande mantiene la misma razón.",
    ],
    [
      "Find how many times bigger the batch is than the ratio, then multiply the other part by that same number.",
      "Halla cuántas veces mayor es la tanda que la razón y multiplica la otra parte por ese mismo número.",
    ],
    "table",
  );
}

const PAIRS = [
  { p1: { en: "cats", es: "gatos", g: "m" }, p2: { en: "dogs", es: "perros", g: "m" }, tot: { en: "animals", es: "animales" }, at: { en: "at a shelter", es: "en un refugio" } },
  { p1: { en: "apples", es: "manzanas", g: "f" }, p2: { en: "pears", es: "peras", g: "f" }, tot: { en: "pieces of fruit", es: "frutas" }, at: { en: "in a basket", es: "en una canasta" } },
  { p1: { en: "boys", es: "niños", g: "m" }, p2: { en: "girls", es: "niñas", g: "f" }, tot: { en: "students", es: "estudiantes" }, at: { en: "in a class", es: "en una clase" } },
];
function g56_ratioParts(r, P = {}) {
  const ask = P.ask ?? "first";
  let [a, b] = coprime(r, 1, 7);
  if (ask === "more" && a < b) [a, b] = [b, a];
  const T = (a + b) * r.int(2, 6);
  const f = r.pick(PAIRS);
  const target = ask === "second" ? f.p2 : f.p1;
  const cu = target.g === "f" ? "Cuántas" : "Cuántos";
  const q =
    ask === "more"
      ? [
          `How many ${C("more")} ${U(f.p1.en)} than ${f.p2.en} are there?`,
          `¿${cu} ${U(f.p1.es)} ${C("más")} que ${f.p2.es} hay?`,
        ]
      : [`How many ${U(target.en)} are there?`, `¿${cu} ${U(target.es)} hay?`];
  const v = ask === "more" ? (T * (a - b)) / (a + b) : (T * (ask === "first" ? a : b)) / (a + b);
  const top = ask === "more" ? `${T}*(${a}-${b})` : `${T}*${ask === "first" ? a : b}`;
  return mk(
    [
      `The ${C("ratio")} of ${f.p1.en} to ${f.p2.en} ${f.at.en} is ${N(a)} to ${N(b)}. There are ${N(T)} ${U(f.tot.en)} ${C("in all")}. ${Q(q[0])}`,
      `La ${C("razón")} de ${f.p1.es} a ${f.p2.es} ${f.at.es} es de ${N(a)} a ${N(b)}. Hay ${N(T)} ${U(f.tot.es)} ${C("en total")}. ${Q(q[1])}`,
    ],
    { kind: "number", value: v, unit: target },
    { expr: `${top}/(${a}+${b})` },
    [
      "A group is split into two parts in a given ratio. The total is known.",
      "Un grupo se divide en dos partes con una razón dada. Se conoce el total.",
    ],
    [
      "Add the parts of the ratio to get the number of equal shares. Divide the total by that, then multiply by the parts you need.",
      "Suma las partes de la razón para obtener el número de partes iguales. Divide el total entre ese número y multiplica por las partes que necesitas.",
    ],
    "tape",
  );
}

const MPH = { en: "miles per hour", es: "millas por hora" };
function g56_unitRate(r, P = {}) {
  const [A] = names(r, 1);
  const t = r.int(2, 8);
  const frame = P.frame ?? "speed";
  if (frame === "speed") {
    const rate = 5 * r.int(8, 16);
    return mk(
      [
        `A train travels ${N(rate * t)} ${U("miles")} in ${N(t)} ${U("hours")} at a steady speed. ${Q(`How many miles does the train travel ${C("per")} hour?`)}`,
        `Un tren recorre ${N(rate * t)} ${U("millas")} en ${N(t)} ${U("horas")} a una velocidad constante. ${Q(`¿Cuántas millas recorre el tren ${C("por")} hora?`)}`,
      ],
      { kind: "number", value: rate, unit: MPH },
      { expr: `${rate * t}/${t}` },
      [
        "A train goes a distance in an amount of time at one steady speed.",
        "Un tren recorre una distancia en cierto tiempo a una velocidad constante.",
      ],
      [
        "A rate per one unit of time means dividing the distance by the time.",
        "Una tasa por una unidad de tiempo significa dividir la distancia entre el tiempo.",
      ],
      "doubleline",
    );
  }
  if (frame === "typing") {
    const rate = r.int(20, 60);
    return mk(
      [
        `${A} types ${N(rate * t)} ${U("words")} in ${N(t)} ${U("minutes")} at a steady pace. ${Q(`How many words does ${A} type ${C("per")} minute?`)}`,
        `${A} escribe ${N(rate * t)} ${U("palabras")} en ${N(t)} ${U("minutos")} a un ritmo constante. ${Q(`¿Cuántas palabras escribe ${A} ${C("por")} minuto?`)}`,
      ],
      { kind: "number", value: rate, unit: { en: "words per minute", es: "palabras por minuto" } },
      { expr: `${rate * t}/${t}` },
      [
        `${A} types a number of words in a number of minutes.`,
        `${A} escribe cierta cantidad de palabras en cierta cantidad de minutos.`,
      ],
      [
        "Divide the number of words by the number of minutes to get the words for one minute.",
        "Divide las palabras entre los minutos para obtener las palabras de un minuto.",
      ],
      "doubleline",
    );
  }
  const [nn] = nouns(r);
  const c = 5 * r.int(4, 40);
  return mk(
    [
      `A pack of ${N(t)} ${U(nn.en.many)} costs ${N(usd(c * t))}. ${Q(`How much does ${C("each")} ${nn.en.one} cost?`)}`,
      `Un paquete de ${N(t)} ${U(nn.es.many)} cuesta ${N(usd(c * t))}. ${Q(`¿Cuánto cuesta ${C("cada")} ${nn.es.one}?`)}`,
    ],
    { kind: "number", value: dc(c), unit: null, show: usd(c) },
    { expr: `${dc(c * t)}/${t}` },
    [
      `A pack of ${nn.en.many} has one total price.`,
      `Un paquete de ${nn.es.many} tiene un precio total.`,
    ],
    [
      "The unit price is the cost of one. Divide the total cost by the number in the pack.",
      "El precio unitario es el costo de uno. Divide el costo total entre la cantidad del paquete.",
    ],
    "doubleline",
  );
}

function g56_rateTotal(r, P = {}) {
  const [A] = names(r, 1);
  const frame = P.frame ?? "hose";
  if (frame === "hose") {
    const rt = nz(r.int(11, 48));
    const t = r.int(3, 9);
    return mk(
      [
        `A hose fills ${N(dc(rt, 1))} ${U("liters")} of water ${C("per")} minute. ${Q(`How many liters of water does the hose fill in ${N(t)} ${U("minutes")}?`)}`,
        `Una manguera llena ${N(dc(rt, 1))} ${U("litros")} de agua ${C("por")} minuto. ${Q(`¿Cuántos litros de agua llena la manguera en ${N(t)} ${U("minutos")}?`)}`,
      ],
      { kind: "number", value: dc(rt * t, 1), unit: { en: "liters", es: "litros" } },
      { expr: `${dc(rt, 1)}*${t}` },
      [
        "A hose fills at a steady rate of water for some minutes.",
        "Una manguera llena agua a un ritmo constante durante varios minutos.",
      ],
      [
        "The rate is for one minute, so multiply the rate by the number of minutes.",
        "La tasa es para un minuto, así que multiplica la tasa por el número de minutos.",
      ],
      "doubleline",
    );
  }
  if (frame === "pages") {
    const [rate, t] = [r.int(12, 30), r.int(3, 8)];
    return mk(
      [
        `${A} reads ${N(rate)} ${U("pages")} ${C("each")} hour. ${Q(`How many pages does ${A} read in ${N(t)} ${U("hours")}?`)}`,
        `${A} lee ${N(rate)} ${U("páginas")} ${C("cada")} hora. ${Q(`¿Cuántas páginas lee ${A} en ${N(t)} ${U("horas")}?`)}`,
      ],
      { kind: "number", value: rate * t, unit: { en: "pages", es: "páginas" } },
      { expr: `${rate}*${t}` },
      [`${A} reads at a steady pace.`, `${A} lee a un ritmo constante.`],
      [
        "The rate is for one hour, so multiply the rate by the number of hours.",
        "La tasa es para una hora, así que multiplica la tasa por el número de horas.",
      ],
      "doubleline",
    );
  }
  const c = 25 * r.int(5, 15);
  const k = r.int(2, 8);
  return mk(
    [
      `Apples cost ${N(usd(c))} ${C("per")} pound. ${Q(`How much do ${N(k)} ${U("pounds")} of apples cost?`)}`,
      `Las manzanas cuestan ${N(usd(c))} ${C("por")} libra. ${Q(`¿Cuánto cuestan ${N(k)} ${U("libras")} de manzanas?`)}`,
    ],
    { kind: "number", value: dc(c * k), unit: null, show: usd(c * k) },
    { expr: `${dc(c)}*${k}` },
    [
      "Apples have a price for one pound. We want the price of several pounds.",
      "Las manzanas tienen un precio por una libra. Queremos el precio de varias libras.",
    ],
    [
      "The price is for one pound, so multiply the unit price by the number of pounds.",
      "El precio es por una libra, así que multiplica el precio unitario por el número de libras.",
    ],
    "doubleline",
  );
}

const RTIME = [
  (n, t, tot) => [
    [
      `A machine makes ${N(n)} ${U("toys")} ${C("per")} minute. ${Q(`How many ${U("minutes")} does it take to make ${N(tot)} toys?`)}`,
      `Una máquina hace ${N(n)} ${U("juguetes")} ${C("por")} minuto. ${Q(`¿Cuántos ${U("minutos")} tarda en hacer ${N(tot)} juguetes?`)}`,
    ],
    { en: "minutes", es: "minutos" },
  ],
  (n, t, tot) => [
    [
      `A reader reads ${N(n)} ${U("pages")} ${C("per")} hour. A book has ${N(tot)} pages. ${Q(`How many ${U("hours")} does it take to read the book?`)}`,
      `Un lector lee ${N(n)} ${U("páginas")} ${C("por")} hora. Un libro tiene ${N(tot)} páginas. ${Q(`¿Cuántas ${U("horas")} tarda en leer el libro?`)}`,
    ],
    { en: "hours", es: "horas" },
  ],
  (n, t, tot) => [
    [
      `A hiker walks ${N(n)} ${U("miles")} ${C("per")} hour. A trail is ${N(tot)} miles long. ${Q(`How many ${U("hours")} does the hike take?`)}`,
      `Una excursionista camina ${N(n)} ${U("millas")} ${C("por")} hora. Un sendero mide ${N(tot)} millas de largo. ${Q(`¿Cuántas ${U("horas")} tarda la caminata?`)}`,
    ],
    { en: "hours", es: "horas" },
  ],
];
function g56_rateTime(r) {
  const n = r.int(3, 12);
  const t = r.int(3, 9);
  const [text, unit] = r.pick(RTIME)(n, t, n * t);
  return mk(
    text,
    { kind: "number", value: t, unit },
    { expr: `${n * t}/${n}` },
    [
      "We know a steady rate and a total amount. We want the time.",
      "Conocemos una tasa constante y una cantidad total. Queremos el tiempo.",
    ],
    [
      "Divide the total amount by the rate to find how many units of time it takes.",
      "Divide la cantidad total entre la tasa para hallar cuántas unidades de tiempo se necesitan.",
    ],
    "doubleline",
  );
}

function g56_bestBuy(r) {
  const [nn] = nouns(r);
  let [q1, q2, p1, p2] = [4, 6, 3, 4];
  do {
    [q1, q2] = [r.int(2, 12), r.int(2, 12)];
    [p1, p2] = [r.int(2, 20), r.int(2, 20)];
  } while (p1 * q2 === p2 * q1);
  const better = p1 * q2 < p2 * q1 ? 0 : 1;
  return mk(
    [
      `Store A sells ${N(q1)} ${U(nn.en.many)} for ${N(money(p1))}. Store B sells ${N(q2)} ${nn.en.many} for ${N(money(p2))}. ${Q(`Which store has the ${C("better buy")}?`)}`,
      `La tienda A vende ${N(q1)} ${U(nn.es.many)} por ${N(money(p1))}. La tienda B vende ${N(q2)} ${nn.es.many} por ${N(money(p2))}. ${Q(`¿Cuál tienda tiene la ${C("mejor compra")}?`)}`,
    ],
    {
      kind: "choice",
      options: [
        { en: "Store A", es: "Tienda A" },
        { en: "Store B", es: "Tienda B" },
      ],
      index: better,
    },
    { pick: { values: [`${p1}/${q1}`, `${p2}/${q2}`], rule: "min" } },
    [
      "Two stores sell different amounts for different prices.",
      "Dos tiendas venden cantidades distintas a precios distintos.",
    ],
    [
      "Find the price of one item at each store (divide price by number), then compare. The lower unit price is the better buy.",
      "Halla el precio de uno en cada tienda (divide el precio entre la cantidad) y compara. El precio unitario menor es la mejor compra.",
    ],
    "doubleline",
  );
}

const pct = (v) => ({ kind: "number", value: v, unit: "%", show: `${v}%` });
const PCTS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75];
const wholeFor = (r, p, lo, hi) => {
  const step = 100 / gcd(p, 100);
  return step * r.int(Math.ceil(lo / step), Math.floor(hi / step));
};
const PERCENT_OF = [
  (w, p) => [
    [
      `A school has ${N(w)} ${U("students")}. ${N(`${p}%`)} ${C("of")} the students walk to school. ${Q(`How many ${U("students")} walk to school?`)}`,
      `Una escuela tiene ${N(w)} ${U("estudiantes")}. El ${N(`${p}%`)} ${C("de")} los estudiantes camina a la escuela. ${Q(`¿Cuántos ${U("estudiantes")} caminan a la escuela?`)}`,
    ],
    { en: "students", es: "estudiantes" },
  ],
  (w, p) => [
    [
      `A theater has ${N(w)} ${U("seats")}. ${N(`${p}%`)} ${C("of")} the seats are taken. ${Q(`How many ${U("seats")} are taken?`)}`,
      `Un teatro tiene ${N(w)} ${U("asientos")}. El ${N(`${p}%`)} ${C("de")} los asientos está ocupado. ${Q(`¿Cuántos ${U("asientos")} están ocupados?`)}`,
    ],
    { en: "seats", es: "asientos" },
  ],
  (w, p) => [
    [
      `A garden has ${N(w)} ${U("plants")}. ${N(`${p}%`)} ${C("of")} the plants have flowers. ${Q(`How many ${U("plants")} have flowers?`)}`,
      `Un jardín tiene ${N(w)} ${U("plantas")}. El ${N(`${p}%`)} ${C("de")} las plantas tiene flores. ${Q(`¿Cuántas ${U("plantas")} tienen flores?`)}`,
    ],
    { en: "plants", es: "plantas" },
  ],
];
function g56_percentOf(r) {
  const p = r.pick(PCTS);
  const w = wholeFor(r, p, 40, 300);
  const [t, unit] = r.pick(PERCENT_OF)(w, p);
  return mk(
    t,
    { kind: "number", value: (w * p) / 100, unit },
    { expr: `${p}%*${w}` },
    [
      "A percent of a whole group is described. We want how many that is.",
      "Se describe un porcentaje de un grupo completo. Queremos saber cuántos son.",
    ],
    [
      "A percent is a rate per 100. Write the percent as a fraction of 100, then multiply by the whole.",
      "Un porcentaje es una tasa por cada 100. Escribe el porcentaje como fracción de 100 y multiplica por el total.",
    ],
    "percent",
  );
}

const PERCENT_WHAT = [
  (w, k) => [
    [
      `In a class of ${N(w)} students, ${N(k)} students have a pet. ${Q(`What ${U("percent")} of the ${C("students")} have a pet?`)}`,
      `En una clase de ${N(w)} estudiantes, ${N(k)} estudiantes tienen una mascota. ${Q(`¿Qué ${U("porcentaje")} de los ${C("estudiantes")} tiene una mascota?`)}`,
    ],
  ],
  (w, k) => [
    [
      `A player took ${N(w)} free throws and made ${N(k)}. ${Q(`What ${U("percent")} of the ${C("free throws")} did the player make?`)}`,
      `Una jugadora lanzó ${N(w)} tiros libres y encestó ${N(k)}. ${Q(`¿Qué ${U("porcentaje")} de los ${C("tiros libres")} encestó la jugadora?`)}`,
    ],
  ],
  (w, k) => [
    [
      `A survey asked ${N(w)} people about lunch. ${N(k)} people chose pizza. ${Q(`What ${U("percent")} of the ${C("people")} chose pizza?`)}`,
      `Una encuesta preguntó a ${N(w)} personas sobre el almuerzo. ${N(k)} personas eligieron pizza. ${Q(`¿Qué ${U("porcentaje")} de las ${C("personas")} eligió pizza?`)}`,
    ],
  ],
];
function g56_percentWhat(r) {
  let [w, p] = [20, 5];
  do {
    w = r.pick([20, 25, 40, 50, 80, 200]);
    p = r.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 75, 80]);
  } while (!Number.isInteger((w * p) / 100));
  const k = (w * p) / 100;
  const [t] = r.pick(PERCENT_WHAT)(w, k);
  const work = `${k} ÷ ${w} × 100 = ${p}%`;
  return mk(
    t,
    pct(p),
    { expr: `${k}/${w}*100` },
    [
      "A part and a whole are given. We want to say the part as a percent of the whole.",
      "Se dan una parte y un total. Queremos decir la parte como porcentaje del total.",
    ],
    [
      "Divide the part by the whole to get a fraction, then multiply by 100 to write it as a percent.",
      "Divide la parte entre el total para obtener una fracción y multiplica por 100 para escribirla como porcentaje.",
    ],
    "percent",
    { work: [work, work], constants: [100] },
  );
}

const PERCENT_WHOLE = [
  (p, k) => [
    [
      `${N(`${p}%`)} ${C("of")} the seats in a theater are filled. ${N(k)} ${U("seats")} are filled. ${Q(`How many ${U("seats")} are in the theater ${C("in all")}?`)}`,
      `El ${N(`${p}%`)} ${C("de")} los asientos de un teatro está lleno. ${N(k)} ${U("asientos")} están llenos. ${Q(`¿Cuántos ${U("asientos")} tiene el teatro ${C("en total")}?`)}`,
    ],
    { en: "seats", es: "asientos" },
  ],
  (p, k) => [
    [
      `${N(`${p}%`)} ${C("of")} the players on a team are new. ${N(k)} ${U("players")} are new. ${Q(`How many ${U("players")} are on the team ${C("in all")}?`)}`,
      `El ${N(`${p}%`)} ${C("de")} los jugadores de un equipo es nuevo. ${N(k)} ${U("jugadores")} son nuevos. ${Q(`¿Cuántos ${U("jugadores")} tiene el equipo ${C("en total")}?`)}`,
    ],
    { en: "players", es: "jugadores" },
  ],
  (p, k) => [
    [
      `${N(`${p}%`)} ${C("of")} the books on a shelf are about animals. ${N(k)} ${U("books")} are about animals. ${Q(`How many ${U("books")} are on the shelf ${C("in all")}?`)}`,
      `El ${N(`${p}%`)} ${C("de")} los libros de un estante trata de animales. ${N(k)} ${U("libros")} tratan de animales. ${Q(`¿Cuántos ${U("libros")} hay en el estante ${C("en total")}?`)}`,
    ],
    { en: "books", es: "libros" },
  ],
];
function g56_percentWhole(r) {
  const p = r.pick([10, 20, 25, 30, 40, 50, 60, 75]);
  const w = wholeFor(r, p, 20, 200);
  const [t, unit] = r.pick(PERCENT_WHOLE)(p, (w * p) / 100);
  return mk(
    t,
    { kind: "number", value: w, unit },
    { expr: `${(w * p) / 100}/(${p}%)` },
    [
      "A part and its percent are given. We want the whole.",
      "Se dan una parte y su porcentaje. Queremos el total.",
    ],
    [
      "The part is a percent of the whole. Divide the part by the percent (written as a fraction of 100) to find the whole.",
      "La parte es un porcentaje del total. Divide la parte entre el porcentaje (escrito como fracción de 100) para hallar el total.",
    ],
    "percent",
  );
}

function g56_percentMoney(r, P = {}) {
  const [A] = names(r, 1);
  const p = r.pick([10, 15, 20, 25, 30, 40, 50]);
  const w = 20 * r.int(1, 10);
  const off = (w * p) / 100;
  if (P.mode === "sale")
    return mk(
      [
        `A jacket costs ${N(money(w))}. It is on sale for ${N(`${p}%`)} ${C("off")}. ${Q(`What is the ${C("sale price")} of the jacket?`)}`,
        `Una chaqueta cuesta ${N(money(w))}. Está en oferta con ${N(`${p}%`)} de ${C("descuento")}. ${Q(`¿Cuál es el ${C("precio de oferta")} de la chaqueta?`)}`,
      ],
      { kind: "number", value: w - off, unit: null, show: money(w - off) },
      { expr: `${w}-${p}%*${w}` },
      [
        "A price drops by a percent. We want the new price.",
        "Un precio baja un porcentaje. Queremos el precio nuevo.",
      ],
      [
        "Find the percent of the price that is taken off, then subtract it from the original price.",
        "Halla el porcentaje del precio que se descuenta y réstalo del precio original.",
      ],
      "percent",
    );
  return mk(
    [
      `The bill for a meal is ${N(money(w))}. ${A} leaves a ${N(`${p}%`)} ${C("tip")}. ${Q(`How much is the ${C("tip")}?`)}`,
      `La cuenta de una comida es de ${N(money(w))}. ${A} deja una ${C("propina")} del ${N(`${p}%`)}. ${Q(`¿Cuánto es la ${C("propina")}?`)}`,
    ],
    { kind: "number", value: off, unit: null, show: money(off) },
    { expr: `${p}%*${w}` },
    [
      "A tip is a percent of the bill.",
      "Una propina es un porcentaje de la cuenta.",
    ],
    [
      "Write the percent as a fraction of 100, then multiply it by the amount of the bill.",
      "Escribe el porcentaje como fracción de 100 y multiplícalo por el monto de la cuenta.",
    ],
    "percent",
  );
}

// ------------------------------------------------------------------------------------------------ grade 6: fractions and decimals
function g56_wholeDivFrac(r, P = {}) {
  const [A] = names(r, 1);
  const d = r.pick([2, 3, 4, 5, 8]);
  let n = r.int(1, d - 1);
  while (gcd(n, d) !== 1) n = r.int(1, d - 1);
  const t = r.int(2, Math.max(2, Math.floor(24 / n)));
  const w = n * t;
  const f = `${n}/${d}`;
  const servings = P.frame === "servings";
  return mk(
    servings
      ? [
          `${A} has ${N(w)} ${U("liters")} of juice. Each serving is ${N(f)} liter. ${Q(`How many ${U("servings")} can ${A} ${C("pour")}?`)}`,
          `${A} tiene ${N(w)} ${U("litros")} de jugo. Cada porción es de ${N(f)} de litro. ${Q(`¿Cuántas ${U("porciones")} puede ${C("servir")} ${A}?`)}`,
        ]
      : [
          `${A} has a board that is ${N(w)} ${U("meters")} long. ${A} ${C("cuts")} it into pieces that are ${N(f)} meter long. ${Q(`How many ${U("pieces")} does ${A} get?`)}`,
          `${A} tiene una tabla de ${N(w)} ${U("metros")} de largo. ${A} la ${C("corta")} en trozos de ${N(f)} de metro de largo. ${Q(`¿Cuántos ${U("trozos")} obtiene ${A}?`)}`,
        ],
    {
      kind: "number",
      value: t * d,
      unit: servings ? { en: "servings", es: "porciones" } : { en: "pieces", es: "trozos" },
    },
    { expr: `${w}/(${f})` },
    [
      `${A} splits a whole amount into pieces that are a fraction in size.`,
      `${A} divide una cantidad entera en partes del tamaño de una fracción.`,
    ],
    [
      "How many pieces of a given size fit? Divide the whole amount by the size of one piece.",
      "¿Cuántas partes de cierto tamaño caben? Divide la cantidad entera entre el tamaño de una parte.",
    ],
    "tape",
    { work: [`${w} ÷ ${f} = ${w} × ${d}/${n} = ${t * d}`, `${w} ÷ ${f} = ${w} × ${d}/${n} = ${t * d}`] },
  );
}

const SPLITS = [
  [
    { en: "pound", es: "libra" },
    { en: "pounds", es: "libras" },
    { en: "cheese", es: "queso" },
    { en: "sandwiches", es: "sándwiches" },
    { en: "sandwich", es: "sándwich" },
    "Cuántos",
  ],
  [
    { en: "cup", es: "taza" },
    { en: "cups", es: "tazas" },
    { en: "flour", es: "harina" },
    { en: "muffins", es: "magdalenas" },
    { en: "muffin", es: "magdalena" },
    "Cuántas",
  ],
];
function g56_fracDivFrac(r) {
  const [A] = names(r, 1);
  const [one, many, food, outs, out, cu] = r.pick(SPLITS);
  const d1 = r.pick([2, 3, 4]);
  const m = r.pick([2, 3]);
  const n1 = r.int(1, d1 - 1);
  const e = d1 * m;
  const [f1, f2] = [`${n1}/${d1}`, `1/${e}`];
  return mk(
    [
      `${A} has ${N(f1)} ${U(one.en)} of ${food.en}. ${C("Each")} ${out.en} uses ${N(f2)} ${one.en}. ${Q(`How many ${U(outs.en)} can ${A} make?`)}`,
      `${A} tiene ${N(f1)} de ${U(one.es)} de ${food.es}. ${C("Cada")} ${out.es} usa ${N(f2)} de ${one.es}. ${Q(`¿${cu} ${U(outs.es)} puede hacer ${A}?`)}`,
    ],
    { kind: "number", value: n1 * m, unit: { en: outs.en, es: outs.es } },
    { expr: `(${f1})/(${f2})` },
    [
      `${A} has a fraction of an amount and uses a smaller fraction each time.`,
      `${A} tiene una fracción de una cantidad y usa una fracción menor cada vez.`,
    ],
    [
      "How many small amounts fit into the big amount? Divide the fractions: multiply by the reciprocal of the second one.",
      "¿Cuántas cantidades pequeñas caben en la grande? Divide las fracciones: multiplica por el recíproco de la segunda.",
    ],
    "fraction",
    { work: [`${f1} ÷ ${f2} = ${f1} × ${e}/1 = ${n1 * m}`, `${f1} ÷ ${f2} = ${f1} × ${e}/1 = ${n1 * m}`] },
  );
}

function g56_fracDivWhole(r) {
  const food = r.pick(FOODS);
  const d = r.pick([2, 3, 4, 5, 6]);
  const k = r.pick([2, 3, 4, 5]);
  let n = r.int(1, d - 1);
  while (gcd(n, d) !== 1) n = r.int(1, d - 1);
  const f = `${n}/${d}`;
  const v = fr(n, d * k);
  const of = food.g === "f" ? "de la" : "del";
  return mk(
    [
      `${N(f)} of a ${U(food.en)} is left. ${N(k)} friends ${C("share")} it ${C("equally")}. ${Q(`What fraction of the ${food.en} does each friend get?`)}`,
      `Queda ${N(f)} ${of} ${U(food.es)}. Los ${N(k)} amigos lo ${C("reparten")} en ${C("partes iguales")}. ${Q(`¿Qué fracción ${of} ${food.es} recibe cada amigo?`)}`,
    ],
    { kind: "number", value: v, unit: { en: `of the ${food.en}`, es: `${of} ${food.es}` }, show: mix(v) },
    { expr: `(${f})/${k}` },
    [
      "A fraction of a whole is split into equal shares.",
      "Una fracción de un entero se reparte en partes iguales.",
    ],
    [
      "Sharing equally means dividing. Divide the fraction by the number of friends.",
      "Repartir en partes iguales es dividir. Divide la fracción entre el número de amigos.",
    ],
    "fraction",
    { work: [`${f} ÷ ${k} = ${f} × 1/${k} = ${v}`, `${f} ÷ ${k} = ${f} × 1/${k} = ${v}`] },
  );
}

function g56_decDiv(r) {
  const [A] = names(r, 1);
  const m = r.pick(MATS);
  const [box] = r.sample(BUYABLE, 1);
  const hundredths = r.chance(0.4);
  const e = hundredths ? r.pick([15, 25, 35, 45, 75]) : r.int(2, 9);
  const t = r.int(3, 12);
  const [pl, wt] = hundredths ? [2, e * t] : [1, e * t];
  return mk(
    [
      `${A} has ${N(dc(wt, pl))} ${U(m.u.en)} of ${m.en}. ${A} puts ${N(dc(e, pl))} ${m.u.en} of ${m.en} in ${C("each")} ${box.en.one}. ${Q(`How many ${U(box.en.many)} does ${A} ${C("fill")}?`)}`,
      `${A} tiene ${N(dc(wt, pl))} ${U(m.u.es)} de ${m.es}. ${A} pone ${N(dc(e, pl))} ${m.u.es} de ${m.es} en ${C("cada")} ${box.es.one}. ${Q(`¿${cap(cuantos(box))} ${U(box.es.many)} ${C("llena")} ${A}?`)}`,
    ],
    { kind: "number", value: t, unit: { en: box.en.many, es: box.es.many } },
    { expr: `${dc(wt, pl)}/${dc(e, pl)}` },
    [
      `${A} has a decimal amount and uses a decimal amount each time.`,
      `${A} tiene una cantidad decimal y usa una cantidad decimal cada vez.`,
    ],
    [
      "How many equal amounts fit in the total? Divide the total by the amount in one, moving the decimal points the same number of places.",
      "¿Cuántas cantidades iguales caben en el total? Divide el total entre la cantidad de una, moviendo los puntos decimales el mismo número de lugares.",
    ],
    "tape",
  );
}

// ------------------------------------------------------------------------------------------------ grade 6: rational numbers
const DEG = { en: "degrees", es: "grados" };
const deg = (n) => (Math.abs(n) === 1 ? { en: "degree", es: "grado" } : DEG);
function g56_tempChange(r, P = {}) {
  const rise = P.mode === "rise";
  let [s, d] = [4, 9];
  do {
    s = rise ? r.int(-12, -3) : r.int(1, 8);
    d = rise ? r.int(4, 16) : r.int(s + 2, s + 12);
  } while (rise ? s + d === 0 : s - d === 0);
  const v = rise ? s + d : s - d;
  return mk(
    [
      `At 6 a.m., the temperature was ${N(s)} ${U(deg(s).en)}. By noon it ${rise ? C("rose") : C("dropped")} ${N(d)} ${deg(d).en}. ${Q(`What was the temperature at noon, in ${U("degrees")}?`)}`,
      `A las 6 a. m., la temperatura era de ${N(s)} ${U(deg(s).es)}. Al mediodía ${rise ? C("subió") : C("bajó")} ${N(d)} ${deg(d).es}. ${Q(`¿Cuál era la temperatura al mediodía, en ${U("grados")}?`)}`,
    ],
    { kind: "number", value: v, unit: deg(v) },
    { expr: `${s}${rise ? "+" : "-"}${d}` },
    [
      "A temperature starts at one number and changes. Negative numbers are below zero.",
      "Una temperatura empieza en un número y cambia. Los números negativos están bajo cero.",
    ],
    [
      `Use a number line: start at the temperature and move ${rise ? "up" : "down"} by the change.`,
      `Usa una recta numérica: empieza en la temperatura y ${rise ? "sube" : "baja"} según el cambio.`,
    ],
    "numberline",
  );
}

const signed = (v) => `${v < 0 ? MINUS : ""}$${Math.abs(v)}`;
function g56_debtBalance(r, P = {}) {
  const [A, B] = names(r, 2);
  if (P.frame === "owes") {
    const o = r.int(10, 30);
    const back = r.int(4, o - 2);
    const more = r.int(3, 12);
    return mk(
      [
        `${A} owes ${B} ${N(money(o))}. ${A} pays back ${N(money(back))}. Then ${A} borrows ${N(money(more))} ${C("more")}. ${Q(`How many ${U("dollars")} does ${A} ${C("owe")} ${B} now?`)}`,
        `${A} le debe ${N(money(o))} a ${B}. ${A} le devuelve ${N(money(back))}. Luego ${A} le pide prestados ${N(money(more))} ${C("más")}. ${Q(`¿Cuántos ${U("dólares")} le ${C("debe")} ${A} a ${B} ahora?`)}`,
      ],
      { kind: "number", value: o - back + more, unit: { en: "dollars", es: "dólares" } },
      { expr: `${o}-${back}+${more}` },
      [
        `${A} owes money. Paying back lowers the debt and borrowing raises it.`,
        `${A} debe dinero. Devolver baja la deuda y pedir prestado la sube.`,
      ],
      [
        "Start with the debt. Paying back takes away from it. Borrowing more adds to it.",
        "Empieza con la deuda. Devolver la reduce. Pedir más prestado la aumenta.",
      ],
      "numberline",
    );
  }
  const b0 = -r.int(5, 30);
  const dep = r.int(10, 40);
  const sp = r.int(5, 35);
  const v = b0 + dep - sp;
  return mk(
    [
      `${A}'s account balance is ${N(signed(b0))}. ${A} ${C("deposits")} ${N(money(dep))}. Then ${A} ${C("spends")} ${N(money(sp))}. ${Q(`What is ${A}'s account balance ${C("now")}?`)}`,
      `El saldo de la cuenta de ${A} es de ${N(signed(b0))}. ${A} ${C("deposita")} ${N(money(dep))}. Luego ${A} ${C("gasta")} ${N(money(sp))}. ${Q(`¿Cuál es el saldo de la cuenta de ${A} ${C("ahora")}?`)}`,
    ],
    { kind: "number", value: v, unit: null, show: signed(v) },
    { expr: `${b0}+${dep}-${sp}` },
    [
      "A balance below zero means money is owed. Deposits raise it and spending lowers it.",
      "Un saldo bajo cero significa que se debe dinero. Los depósitos lo suben y los gastos lo bajan.",
    ],
    [
      "Start at the balance on a number line. Move up for a deposit and down for spending.",
      "Empieza en el saldo de una recta numérica. Sube con un depósito y baja con un gasto.",
    ],
    "numberline",
  );
}

function g56_heightDepth(r, P = {}) {
  const [x, y] = [r.int(10, 45), r.int(10, 45)];
  const m = { en: "meters", es: "metros" };
  if (P.mode === "same") {
    const [lo, hi] = x < y ? [x, y] : [y, x];
    if (lo === hi) return g56_heightDepth(r, P);
    return mk(
      [
        `A diver is ${N(lo)} ${U("meters")} below sea level. A submarine is ${N(hi)} meters below sea level. ${Q(`How many ${U("meters")} ${C("deeper")} is the submarine than the diver?`)}`,
        `Un buzo está a ${N(lo)} ${U("metros")} bajo el nivel del mar. Un submarino está a ${N(hi)} metros bajo el nivel del mar. ${Q(`¿Cuántos ${U("metros")} ${C("más profundo")} está el submarino que el buzo?`)}`,
      ],
      { kind: "number", value: hi - lo, unit: m },
      { expr: `${hi}-${lo}` },
      [
        "Two things are both below sea level. Depths are written as distances below zero.",
        "Dos cosas están bajo el nivel del mar. Las profundidades son distancias bajo cero.",
      ],
      [
        "Both are on the same side of zero, so find the difference between the two distances.",
        "Ambos están del mismo lado del cero, así que halla la diferencia entre las dos distancias.",
      ],
      "numberline",
    );
  }
  return mk(
    [
      `A bird flies ${N(x)} ${U("meters")} above sea level. A fish swims ${N(y)} meters below sea level. ${Q(`How many ${U("meters")} ${C("apart")} are the bird and the fish?`)}`,
      `Un ave vuela a ${N(x)} ${U("metros")} sobre el nivel del mar. Un pez nada a ${N(y)} metros bajo el nivel del mar. ${Q(`¿A cuántos ${U("metros")} ${C("de distancia")} están el ave y el pez?`)}`,
    ],
    { kind: "number", value: x + y, unit: m },
    { expr: `${x}+${y}` },
    [
      "One thing is above zero and the other is below zero on a vertical number line.",
      "Una cosa está sobre cero y la otra bajo cero en una recta numérica vertical.",
    ],
    [
      "They are on opposite sides of zero, so add the two distances from zero.",
      "Están en lados opuestos del cero, así que suma las dos distancias desde el cero.",
    ],
    "numberline",
  );
}

function g56_orderTemps(r, P = {}) {
  const [A, B] = names(r, 2);
  const warm = P.mode === "warmer";
  let [x, y] = [-4, -9];
  do {
    [x, y] = [r.int(-12, 8), r.int(-12, 8)];
  } while (x === y || (x >= 0 && y >= 0));
  const idx = (x > y) === warm ? 0 : 1;
  return mk(
    [
      `The temperature in ${A}'s town is ${N(x)} ${U(deg(x).en)}. The temperature in ${B}'s town is ${N(y)} ${deg(y).en}. ${Q(`Whose town is ${C(warm ? "warmer" : "colder")}?`)}`,
      `La temperatura en el pueblo de ${A} es de ${N(x)} ${U(deg(x).es)}. La temperatura en el pueblo de ${B} es de ${N(y)} ${deg(y).es}. ${Q(`¿En el pueblo de quién hace ${C(warm ? "más calor" : "más frío")}?`)}`,
    ],
    { kind: "choice", options: [A, B], index: idx },
    { pick: { values: [`${x}`, `${y}`], rule: warm ? "max" : "min" } },
    [
      "Two temperatures are compared. Some may be below zero.",
      "Se comparan dos temperaturas. Algunas pueden estar bajo cero.",
    ],
    [
      "On a number line, the number farther to the right is greater. A negative number farther from zero is colder.",
      "En una recta numérica, el número más a la derecha es mayor. Un número negativo más lejos del cero es más frío.",
    ],
    "numberline",
  );
}

// ------------------------------------------------------------------------------------------------ grade 6: expressions, equations, inequalities
const FORMULA = [
  (a, b, n) => [
    [
      `A skating rink charges ${N(money(a))} to get in, plus ${N(money(b))} ${C("for each")} hour. ${Q(`How much does it cost to skate for ${N(n)} ${U("hours")}?`)}`,
      `Una pista de patinaje cobra ${N(money(a))} por entrar, más ${N(money(b))} ${C("por cada")} hora. ${Q(`¿Cuánto cuesta patinar durante ${N(n)} ${U("horas")}?`)}`,
    ],
  ],
  (a, b, n) => [
    [
      `A taxi ride costs ${N(money(a))} to start, plus ${N(money(b))} ${C("for each")} mile. ${Q(`How much does a ride of ${N(n)} ${U("miles")} cost?`)}`,
      `Un viaje en taxi cuesta ${N(money(a))} de arranque, más ${N(money(b))} ${C("por cada")} milla. ${Q(`¿Cuánto cuesta un viaje de ${N(n)} ${U("millas")}?`)}`,
    ],
  ],
  (a, b, n) => [
    [
      `A party room costs ${N(money(a * 5))} to rent, plus ${N(money(b))} ${C("for each")} guest. ${Q(`How much does a party with ${N(n)} ${U("guests")} cost?`)}`,
      `Una sala de fiestas cuesta ${N(money(a * 5))} de alquiler, más ${N(money(b))} ${C("por cada")} invitado. ${Q(`¿Cuánto cuesta una fiesta con ${N(n)} ${U("invitados")}?`)}`,
    ],
  ],
];
function g56_costFormula(r, P = {}) {
  const frame = P.frame ?? 0;
  const [a, b, n] = [r.int(3, 9), r.int(2, 8), r.int(3, 9)];
  const fixed = frame === 2 ? a * 5 : a;
  const [t] = FORMULA[frame](a, b, n);
  return mk(
    t,
    { kind: "number", value: fixed + b * n, unit: null, show: money(fixed + b * n) },
    { expr: `${fixed}+${b}*${n}` },
    [
      "A cost has a fixed part and a part that grows with each hour, mile or guest.",
      "Un costo tiene una parte fija y una parte que crece con cada hora, milla o invitado.",
    ],
    [
      "The rule is the fixed cost plus the rate times the number. Multiply first, then add.",
      "La regla es el costo fijo más la tasa por el número. Multiplica primero y luego suma.",
    ],
    "table",
  );
}

function g56_squareArea(r, P = {}) {
  const cube = P.pow === 3;
  const u = r.pick(VU);
  const s = cube ? r.int(2, 6) : r.int(3, 12);
  const unit = cube ? u.cu : u.sq;
  return mk(
    cube
      ? [
          `A cube-shaped box has edges that are ${N(s)} ${U(u.en)} long. ${Q(`What is the ${C("volume")} of the box, in ${U(u.cu.en)}?`)}`,
          `Una caja en forma de cubo tiene aristas de ${N(s)} ${U(u.es)} de largo. ${Q(`¿Cuál es el ${C("volumen")} de la caja, en ${U(u.cu.es)}?`)}`,
        ]
      : [
          `A square garden has sides that are ${N(s)} ${U(u.en)} long. ${Q(`What is the ${C("area")} of the garden, in ${U(u.sq.en)}?`)}`,
          `Un jardín cuadrado tiene lados de ${N(s)} ${U(u.es)} de largo. ${Q(`¿Cuál es el ${C("área")} del jardín, en ${U(u.sq.es)}?`)}`,
        ],
    { kind: "number", value: s ** (cube ? 3 : 2), unit },
    { expr: `${s}^${cube ? 3 : 2}` },
    [
      `All the edges of the ${cube ? "cube" : "square"} are the same length.`,
      `Todas las aristas ${cube ? "del cubo" : "del cuadrado"} miden lo mismo.`,
    ],
    [
      `${cube ? "Volume" : "Area"} multiplies the edge by itself ${cube ? "three times" : "two times"}. That is an exponent: the edge to the power ${cube ? "3" : "2"}.`,
      `${cube ? "El volumen" : "El área"} multiplica la arista por sí misma ${cube ? "tres veces" : "dos veces"}. Eso es un exponente: la arista elevada a la ${cube ? "3" : "2"}.`,
    ],
    "shape",
    { constants: [cube ? 3 : 2] },
  );
}

function g56_distributiveArea(r) {
  const u = r.pick(VU);
  const [w, a, b] = [r.int(3, 9), r.int(2, 8), r.int(2, 8)];
  return mk(
    [
      `A hallway is ${N(w)} ${U(u.en)} wide. The first section is ${N(a)} ${U(u.en)} long and the second section is ${N(b)} ${U(u.en)} long. ${Q(`What is the ${C("total area")} of the hallway, in ${U(u.sq.en)}?`)}`,
      `Un pasillo mide ${N(w)} ${U(u.es)} de ancho. La primera sección mide ${N(a)} ${U(u.es)} de largo y la segunda sección mide ${N(b)} ${U(u.es)} de largo. ${Q(`¿Cuál es el ${C("área total")} del pasillo, en ${U(u.sq.es)}?`)}`,
    ],
    { kind: "number", value: w * (a + b), unit: u.sq },
    { expr: `${w}*(${a}+${b})` },
    [
      "A rectangle is made of two sections side by side with the same width.",
      "Un rectángulo está formado por dos secciones lado a lado con el mismo ancho.",
    ],
    [
      "Use the distributive property: the width times the sum of the lengths equals the width times each length, added.",
      "Usa la propiedad distributiva: el ancho por la suma de los largos es igual al ancho por cada largo, sumados.",
    ],
    "shape",
  );
}

function g56_splitCost(r) {
  const k = r.int(3, 8);
  const total = k * r.int(8, 25);
  const tip = r.int(2, Math.floor(total / 6));
  const bill = total - tip;
  const share = total / k;
  const trip = r.chance(0.5);
  return mk(
    trip
      ? [
          `A class trip has a bus cost of ${N(money(bill))} and a lunch cost of ${N(money(tip))}. The ${N(k)} teachers ${C("share")} the total ${C("equally")}. ${Q(`How much does each teacher pay?`)}`,
          `Un paseo de la clase tiene un costo de autobús de ${N(money(bill))} y un costo de almuerzo de ${N(money(tip))}. Los ${N(k)} maestros ${C("reparten")} el total en ${C("partes iguales")}. ${Q(`¿Cuánto paga cada maestro?`)}`,
        ]
      : [
          `A dinner bill is ${N(money(bill))}. The tip is ${N(money(tip))}. The ${N(k)} friends ${C("share")} the total ${C("equally")}. ${Q(`How much does each friend pay?`)}`,
          `La cuenta de una cena es de ${N(money(bill))}. La propina es de ${N(money(tip))}. Los ${N(k)} amigos ${C("reparten")} el total en ${C("partes iguales")}. ${Q(`¿Cuánto paga cada amigo?`)}`,
        ],
    { kind: "number", value: share, unit: null, show: money(share) },
    { expr: `(${bill}+${tip})/${k}` },
    [
      "Two costs are added and then shared equally.",
      "Se suman dos costos y luego se reparten en partes iguales.",
    ],
    [
      "Add the costs first, using parentheses, then divide by the number of people.",
      "Suma primero los costos, usando paréntesis, y luego divide entre el número de personas.",
    ],
    "tape",
  );
}

const ONE_STEP = {
  add: [
    (A, a, b, nn) => [
      [
        `${A} had some ${nn.en.many}. ${A} got ${N(a)} ${C("more")}. Now ${A} has ${N(b)} ${U(nn.en.many)}. ${Q(`How many ${U(nn.en.many)} did ${A} have ${C("at first")}?`)}`,
        `${A} tenía ${nn.es.g === "f" ? "algunas" : "algunos"} ${nn.es.many}. ${A} recibió ${N(a)} ${C("más")}. Ahora ${A} tiene ${N(b)} ${U(nn.es.many)}. ${Q(`¿${ask(nn)} ${U(nn.es.many)} tenía ${A} ${C("al principio")}?`)}`,
      ],
      T(nn),
    ],
    (A, a, b) => [
      [
        `A shelf held some books. Then ${N(a)} books were ${C("added")}. Now the shelf holds ${N(b)} ${U("books")}. ${Q(`How many ${U("books")} were on the shelf ${C("at first")}?`)}`,
        `Un estante tenía algunos libros. Luego se ${C("agregaron")} ${N(a)} libros. Ahora el estante tiene ${N(b)} ${U("libros")}. ${Q(`¿Cuántos ${U("libros")} había en el estante ${C("al principio")}?`)}`,
      ],
      { en: "books", es: "libros" },
    ],
  ],
  sub: [
    (A, a, b) => [
      [
        `A tank had some water. After ${N(a)} ${U("liters")} were ${C("used")}, ${N(b)} liters ${C("were left")}. ${Q(`How many ${U("liters")} were in the tank ${C("at first")}?`)}`,
        `Un tanque tenía algo de agua. Después de ${C("usar")} ${N(a)} ${U("litros")}, ${C("quedaron")} ${N(b)} litros. ${Q(`¿Cuántos ${U("litros")} había en el tanque ${C("al principio")}?`)}`,
      ],
      { en: "liters", es: "litros" },
    ],
    (A, a, b) => [
      [
        `Some students were on a bus. ${N(a)} students ${C("got off")}. ${N(b)} ${U("students")} ${C("stayed")} on the bus. ${Q(`How many ${U("students")} were on the bus ${C("at first")}?`)}`,
        `Algunos estudiantes iban en un autobús. ${N(a)} estudiantes ${C("se bajaron")}. ${C("Se quedaron")} ${N(b)} ${U("estudiantes")} en el autobús. ${Q(`¿Cuántos ${U("estudiantes")} iban en el autobús ${C("al principio")}?`)}`,
      ],
      { en: "students", es: "estudiantes" },
    ],
  ],
  mul: [
    (A, a, b) => [
      [
        `${C("Each")} ticket costs ${N(money(a))}. ${A} spends ${N(money(b))} on tickets. ${Q(`How many ${U("tickets")} does ${A} buy?`)}`,
        `${C("Cada")} boleto cuesta ${N(money(a))}. ${A} gasta ${N(money(b))} en boletos. ${Q(`¿Cuántos ${U("boletos")} compra ${A}?`)}`,
      ],
      { en: "tickets", es: "boletos" },
    ],
    (A, a, b) => [
      [
        `A bakery packs ${N(a)} muffins in ${C("each")} box. It packs ${N(b)} ${U("muffins")} in all. ${Q(`How many ${U("boxes")} does the bakery fill?`)}`,
        `Una panadería empaca ${N(a)} magdalenas en ${C("cada")} caja. Empaca ${N(b)} ${U("magdalenas")} en total. ${Q(`¿Cuántas ${U("cajas")} llena la panadería?`)}`,
      ],
      { en: "boxes", es: "cajas" },
    ],
  ],
  div: [
    (A, a, b) => [
      [
        `${A} ${C("shares")} some markers ${C("equally")} among ${N(a)} groups. ${C("Each")} group gets ${N(b)} ${U("markers")}. ${Q(`How many ${U("markers")} did ${A} share?`)}`,
        `${A} ${C("reparte")} algunos marcadores en ${C("partes iguales")} entre ${N(a)} grupos. ${C("Cada")} grupo recibe ${N(b)} ${U("marcadores")}. ${Q(`¿Cuántos ${U("marcadores")} repartió ${A}?`)}`,
      ],
      { en: "markers", es: "marcadores" },
    ],
    (A, a, b) => [
      [
        `A rope is cut into ${N(a)} ${C("equal")} pieces. ${C("Each")} piece is ${N(b)} ${U("meters")} long. ${Q(`How many ${U("meters")} long was the rope ${C("at first")}?`)}`,
        `Una cuerda se corta en ${N(a)} trozos ${C("iguales")}. ${C("Cada")} trozo mide ${N(b)} ${U("metros")} de largo. ${Q(`¿Cuántos ${U("metros")} de largo medía la cuerda ${C("al principio")}?`)}`,
      ],
      { en: "meters", es: "metros" },
    ],
  ],
};
const EQ_PLAN = {
  add: ["Write x + a = b, where x is the start. Undo the addition by subtracting a from b.", "Escribe x + a = b, donde x es lo que había al principio. Deshaz la suma restando a de b."],
  sub: ["Write x − a = b, where x is the start. Undo the subtraction by adding a to b.", "Escribe x − a = b, donde x es lo que había al principio. Deshaz la resta sumando a a b."],
  mul: ["Write a × x = b. Undo the multiplication by dividing b by a.", "Escribe a × x = b. Deshaz la multiplicación dividiendo b entre a."],
  div: ["Write x ÷ a = b. Undo the division by multiplying b by a.", "Escribe x ÷ a = b. Deshaz la división multiplicando b por a."],
};
function g56_oneStep(r, P = {}) {
  const mode = P.mode ?? "add";
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  if (P.dec) {
    const w = nz(r.int(700, 1400));
    const g = nz(r.int(11, 60));
    const [x, y] = [dc(w, 2), dc(g, 1)];
    return mk(
      [
        `A puppy gained ${N(y)} ${U("kilograms")}. Now the puppy weighs ${N(x)} kilograms. ${Q(`How many ${U("kilograms")} did the puppy weigh ${C("before")} gaining weight?`)}`,
        `Un cachorro aumentó ${N(y)} ${U("kilogramos")}. Ahora el cachorro pesa ${N(x)} kilogramos. ${Q(`¿Cuántos ${U("kilogramos")} pesaba el cachorro ${C("antes")} de aumentar de peso?`)}`,
      ],
      { kind: "number", value: dc(w - g * 10, 2), unit: { en: "kilograms", es: "kilogramos" } },
      { expr: `${x}-${y}` },
      [
        "The puppy gained weight, so the weight now is the old weight plus the gain.",
        "El cachorro aumentó de peso, así que el peso de ahora es el peso anterior más el aumento.",
      ],
      [
        "Write an equation: the old weight plus the gain equals the weight now. Undo the addition by subtracting the gain.",
        "Escribe una ecuación: el peso anterior más el aumento es igual al peso de ahora. Deshaz la suma restando el aumento.",
      ],
      "balance",
    );
  }
  const a = r.int(3, 12);
  const unknown = { add: r.int(5, 30), sub: r.int(15, 40), mul: r.int(3, 9), div: a * r.int(3, 9) }[mode];
  const shown = { add: unknown + a, sub: unknown - a, mul: unknown * a, div: unknown / a }[mode];
  const [t, unit] = r.pick(ONE_STEP[mode])(A, a, shown, nn);
  const expr = { add: `${shown}-${a}`, sub: `${shown}+${a}`, mul: `${shown}/${a}`, div: `${shown}*${a}` };
  return mk(
    t,
    { kind: "number", value: unknown, unit },
    { expr: expr[mode] },
    [
      "Part of the story is unknown. We can use a letter for the unknown amount.",
      "Una parte de la historia se desconoce. Podemos usar una letra para la cantidad desconocida.",
    ],
    EQ_PLAN[mode],
    "balance",
  );
}

const MONEY_THINGS = [
  ["notebooks", "cuadernos"],
  ["pens", "bolígrafos"],
  ["tickets", "boletos"],
];
function g56_ineqAfford(r) {
  const [A] = names(r, 1);
  const [en, es] = r.pick(MONEY_THINGS);
  const [k, p] = [r.int(3, 8), r.int(2, 9)];
  const have = Math.max(5, k * p + r.pick([-8, -5, -3, -1, 0, 2, 4, 7]));
  const yes = k * p <= have;
  return mk(
    [
      `${A} has ${N(money(have))}. ${A} wants to buy ${N(k)} ${U(en)} that cost ${N(money(p))} ${C("each")}. ${Q(`Does ${A} have ${C("enough")} money?`)}`,
      `${A} tiene ${N(money(have))}. ${A} quiere comprar ${N(k)} ${U(es)} que cuestan ${N(money(p))} ${C("cada")} uno. ${Q(`¿Tiene ${A} dinero ${C("suficiente")}?`)}`,
    ],
    { kind: "choice", options: YESNO, index: yes ? 0 : 1 },
    { truth: `${k}*${p}<=${have}` },
    [
      "We compare what something costs with the money someone has.",
      "Comparamos lo que cuesta algo con el dinero que alguien tiene.",
    ],
    [
      "Find the total cost by multiplying. She has enough if the cost is less than or equal to the money she has.",
      "Halla el costo total multiplicando. Tiene suficiente si el costo es menor o igual que el dinero que tiene.",
    ],
    "numberline",
  );
}

const NEED = [
  (A, m, h) => [
    [
      `To ride a roller coaster, you must be ${C("at least")} ${N(m)} ${U("inches")} tall. ${A} is ${N(h)} inches tall. ${Q(`How many more ${U("inches")} does ${A} need to be tall enough?`)}`,
      `Para subir a una montaña rusa hay que medir ${C("al menos")} ${N(m)} ${U("pulgadas")}. ${A} mide ${N(h)} pulgadas. ${Q(`¿Cuántas ${U("pulgadas")} más necesita ${A} para tener la altura suficiente?`)}`,
    ],
    { en: "inches", es: "pulgadas" },
  ],
  (A, m, h) => [
    [
      `To pass a test, a student needs ${C("at least")} ${N(m)} ${U("points")}. ${A} has ${N(h)} points so far. ${Q(`How many more ${U("points")} does ${A} need to pass?`)}`,
      `Para aprobar un examen, un estudiante necesita ${C("al menos")} ${N(m)} ${U("puntos")}. ${A} tiene ${N(h)} puntos hasta ahora. ${Q(`¿Cuántos ${U("puntos")} más necesita ${A} para aprobar?`)}`,
    ],
    { en: "points", es: "puntos" },
  ],
];
function g56_ineqAtLeast(r, P = {}) {
  const [A] = names(r, 1);
  const m = P.frame === 1 ? r.pick([60, 70, 75, 80, 90]) : r.int(40, 54);
  const h = m - r.int(2, 12);
  const [t, unit] = NEED[P.frame ?? 0](A, m, h);
  return mk(
    t,
    { kind: "number", value: m - h, unit },
    { expr: `${m}-${h}` },
    [
      "There is a minimum, and someone is below it.",
      "Hay un mínimo y alguien está por debajo.",
    ],
    [
      "At least means the minimum or more. Subtract what you have from the minimum to see how much is missing.",
      "Al menos significa el mínimo o más. Resta lo que tienes del mínimo para ver cuánto falta.",
    ],
    "numberline",
  );
}

function g56_ineqAtMost(r) {
  const lim = r.pick([400, 500, 600, 800]);
  const k = r.int(3, 6);
  const w = 5 * r.int(8, 20);
  if (k * w >= lim - 20) return g56_ineqAtMost(r);
  return mk(
    [
      `An elevator can carry ${C("at most")} ${N(lim)} ${U("kilograms")}. ${N(k)} people ride it. ${C("Each")} person weighs ${N(w)} kilograms. ${Q(`How many more ${U("kilograms")} can the elevator carry before it reaches the limit?`)}`,
      `Un ascensor puede cargar ${C("como máximo")} ${N(lim)} ${U("kilogramos")}. Suben ${N(k)} personas. ${C("Cada")} persona pesa ${N(w)} kilogramos. ${Q(`¿Cuántos ${U("kilogramos")} más puede cargar el ascensor antes de llegar al límite?`)}`,
    ],
    { kind: "number", value: lim - k * w, unit: { en: "kilograms", es: "kilogramos" } },
    { expr: `${lim}-${k}*${w}` },
    [
      "There is a maximum weight, and some weight is already on the elevator.",
      "Hay un peso máximo y ya hay algo de peso en el ascensor.",
    ],
    [
      "At most means the maximum or less. Find the weight already there, then subtract it from the maximum.",
      "Como máximo significa el máximo o menos. Halla el peso que ya hay y réstalo del máximo.",
    ],
    "tape",
  );
}

const RULES = {
  least: { op: ">=", en: "at least", es: "al menos" },
  most: { op: "<=", en: "at most", es: "como máximo" },
  more: { op: ">", en: "more than", es: "más de" },
  fewer: { op: "<", en: "fewer than", es: "menos de" },
};
function g56_ineqMeets(r, P = {}) {
  const [A] = names(r, 1);
  const key = r.pick(P.kind === "cap" ? ["most", "fewer"] : ["least", "more"]);
  const rule = RULES[key];
  const t = r.int(8, 30);
  const v = t + r.pick([-4, -2, -1, 0, 1, 3, 5]);
  const truth = `${v}${rule.op}${t}`;
  const yes = { ">=": v >= t, "<=": v <= t, ">": v > t, "<": v < t }[rule.op];
  const isCap = P.kind === "cap";
  return mk(
    isCap
      ? [
          `A bus can carry ${C(rule.en)} ${N(t)} ${U("riders")}. ${N(v)} students are on the bus. ${Q(`Is the number of riders ${C("allowed")}?`)}`,
          `Un autobús puede llevar ${C(rule.es)} ${N(t)} ${U("pasajeros")}. Hay ${N(v)} estudiantes en el autobús. ${Q(`¿Está ${C("permitido")} ese número de pasajeros?`)}`,
        ]
      : [
          `A club needs ${C(rule.en)} ${N(t)} ${U("members")} to start. ${N(v)} people have joined. ${A} wants to know if the club can start. ${Q(`Does the club have ${C("enough")} members?`)}`,
          `Un club necesita ${C(rule.es)} ${N(t)} ${U("miembros")} para empezar. Se han unido ${N(v)} personas. ${A} quiere saber si el club puede empezar. ${Q(`¿Tiene el club ${C("suficientes")} miembros?`)}`,
        ],
    { kind: "choice", options: YESNO, index: yes ? 0 : 1 },
    { truth },
    [
      "A rule gives a limit. We check whether a number fits the rule.",
      "Una regla da un límite. Revisamos si un número cumple la regla.",
    ],
    [
      "Write the comparison with the number and the limit. Pay attention to whether the limit itself is included.",
      "Escribe la comparación con el número y el límite. Fíjate si el límite mismo está incluido.",
    ],
    "numberline",
  );
}

// ------------------------------------------------------------------------------------------------ grade 6: variables, geometry, statistics
const TABLES = [
  (c, h, H) => [
    [
      `A dog walker earns ${N(money(c[0]))} for ${N(h[0])} ${U("hours")}, ${N(money(c[1]))} for ${N(h[1])} hours and ${N(money(c[2]))} for ${N(h[2])} hours at a ${C("steady rate")}. ${Q(`How much does the dog walker earn for ${N(H)} ${U("hours")}?`)}`,
      `Un paseador de perros gana ${N(money(c[0]))} por ${N(h[0])} ${U("horas")}, ${N(money(c[1]))} por ${N(h[1])} horas y ${N(money(c[2]))} por ${N(h[2])} horas a un ${C("ritmo constante")}. ${Q(`¿Cuánto gana el paseador por ${N(H)} ${U("horas")}?`)}`,
    ],
    null,
  ],
  (c, h, H) => [
    [
      `A printer prints ${N(c[0])} ${U("pages")} in ${N(h[0])} minutes, ${N(c[1])} pages in ${N(h[1])} minutes and ${N(c[2])} pages in ${N(h[2])} minutes at a ${C("steady rate")}. ${Q(`How many ${U("pages")} does it print in ${N(H)} minutes?`)}`,
      `Una impresora imprime ${N(c[0])} ${U("páginas")} en ${N(h[0])} minutos, ${N(c[1])} páginas en ${N(h[1])} minutos y ${N(c[2])} páginas en ${N(h[2])} minutos a un ${C("ritmo constante")}. ${Q(`¿Cuántas ${U("páginas")} imprime en ${N(H)} minutos?`)}`,
    ],
    { en: "pages", es: "páginas" },
  ],
  (c, h, H) => [
    [
      `A plant grows ${N(c[0])} ${U("centimeters")} in ${N(h[0])} weeks, ${N(c[1])} centimeters in ${N(h[1])} weeks and ${N(c[2])} centimeters in ${N(h[2])} weeks at a ${C("steady rate")}. ${Q(`How many ${U("centimeters")} does it grow in ${N(H)} weeks?`)}`,
      `Una planta crece ${N(c[0])} ${U("centímetros")} en ${N(h[0])} semanas, ${N(c[1])} centímetros en ${N(h[1])} semanas y ${N(c[2])} centímetros en ${N(h[2])} semanas a un ${C("ritmo constante")}. ${Q(`¿Cuántos ${U("centímetros")} crece en ${N(H)} semanas?`)}`,
    ],
    { en: "centimeters", es: "centímetros" },
  ],
];
function g56_tableRate(r, P = {}) {
  const frame = P.frame ?? 0;
  const rate = r.int(3, 12);
  const h = r.sample([2, 3, 4, 5, 6], 3).sort((x, y) => x - y);
  const c = h.map((x) => x * rate);
  const H = r.int(7, 12);
  const [t, unit] = TABLES[frame](c, h, H);
  const v = (c[0] / h[0]) * H;
  return mk(
    t,
    frame === 0 ? { kind: "number", value: v, unit: null, show: money(v) } : { kind: "number", value: v, unit },
    { expr: `${c[0]}/${h[0]}*${H}` },
    [
      "A table pairs an input with an output. The output grows at a steady rate.",
      "Una tabla relaciona una entrada con una salida. La salida crece a un ritmo constante.",
    ],
    [
      "Find the output for one input (divide an output by its input). Then multiply by the new input.",
      "Halla la salida para una entrada (divide una salida entre su entrada). Luego multiplica por la nueva entrada.",
    ],
    "table",
  );
}

function g56_variableValue(r, P = {}) {
  const [a, b, n] = [r.int(3, 9), r.int(2, 8), r.int(3, 9)];
  if (P.frame === 1)
    return mk(
      [
        `A plant is ${N(a)} ${U("centimeters")} tall and grows ${N(b)} centimeters ${C("each")} week. Its height h, in centimeters, is found with the equation h = ${N(a)} + ${N(b)}w, where w is the number of weeks. ${Q(`How tall is the plant after ${N(n)} weeks?`)}`,
        `Una planta mide ${N(a)} ${U("centímetros")} de alto y crece ${N(b)} centímetros ${C("cada")} semana. Su altura h, en centímetros, se halla con la ecuación h = ${N(a)} + ${N(b)}w, donde w es el número de semanas. ${Q(`¿Cuánto mide la planta después de ${N(n)} semanas?`)}`,
      ],
      { kind: "number", value: a + b * n, unit: { en: "centimeters", es: "centímetros" } },
      { expr: `${a}+${b}*${n}` },
      [
        "An equation uses letters for two quantities that change together: the weeks and the height.",
        "Una ecuación usa letras para dos cantidades que cambian juntas: las semanas y la altura.",
      ],
      [
        "Substitute the number of weeks for the letter w, then multiply and add.",
        "Sustituye la letra w por el número de semanas, y luego multiplica y suma.",
      ],
      "table",
    );
  return mk(
    [
      `A school trip costs ${N(money(a))} plus ${N(money(b))} ${C("for each")} student. The cost c, in dollars, is found with the equation c = ${N(a)} + ${N(b)}n, where n is the number of students. ${Q(`What is the cost of the trip for ${N(n)} ${U("students")}?`)}`,
      `Un paseo escolar cuesta ${N(money(a))} más ${N(money(b))} ${C("por cada")} estudiante. El costo c, en dólares, se halla con la ecuación c = ${N(a)} + ${N(b)}n, donde n es el número de estudiantes. ${Q(`¿Cuál es el costo del paseo para ${N(n)} ${U("estudiantes")}?`)}`,
    ],
    { kind: "number", value: a + b * n, unit: null, show: money(a + b * n) },
    { expr: `${a}+${b}*${n}` },
    [
      "An equation uses letters for two quantities that change together: the number of students and the cost.",
      "Una ecuación usa letras para dos cantidades que cambian juntas: el número de estudiantes y el costo.",
    ],
    [
      "Substitute the number of students for the letter n, then multiply and add.",
      "Sustituye la letra n por el número de estudiantes, y luego multiplica y suma.",
    ],
    "table",
  );
}

function g56_reverseVariable(r, P = {}) {
  const t = r.int(2, 9);
  if (P.frame === 1) {
    const a = r.int(8, 15);
    return mk(
      [
        `${C("Each")} hour of work earns ${N(money(a))}. The earnings e, in dollars, are e = ${N(a)}h, where h is the number of hours worked. A worker earns ${N(money(a * t))}. ${Q(`For how many ${U("hours")} did the worker work?`)}`,
        `${C("Cada")} hora de trabajo gana ${N(money(a))}. Las ganancias e, en dólares, son e = ${N(a)}h, donde h es el número de horas trabajadas. Un trabajador gana ${N(money(a * t))}. ${Q(`¿Durante cuántas ${U("horas")} trabajó el trabajador?`)}`,
      ],
      { kind: "number", value: t, unit: { en: "hours", es: "horas" } },
      { expr: `${a * t}/${a}` },
      [
        "We know the output of an equation and want the input.",
        "Conocemos la salida de una ecuación y queremos la entrada.",
      ],
      [
        "The equation multiplies the hours by the rate. Undo it by dividing the earnings by the rate.",
        "La ecuación multiplica las horas por la tasa. Deshazla dividiendo las ganancias entre la tasa.",
      ],
      "table",
    );
  }
  const a = r.pick([40, 45, 50, 55, 60]);
  return mk(
    [
      `A driver travels at a steady speed. The distance d, in miles, is d = ${N(a)}t, where t is the time in hours. The driver travels ${N(a * t)} miles. ${Q(`For how many ${U("hours")} did the driver ${C("travel")}?`)}`,
      `Un conductor viaja a una velocidad constante. La distancia d, en millas, es d = ${N(a)}t, donde t es el tiempo en horas. El conductor recorre ${N(a * t)} millas. ${Q(`¿Durante cuántas ${U("horas")} ${C("viajó")} el conductor?`)}`,
    ],
    { kind: "number", value: t, unit: { en: "hours", es: "horas" } },
    { expr: `${a * t}/${a}` },
    [
      "We know the output of an equation and want the input.",
      "Conocemos la salida de una ecuación y queremos la entrada.",
    ],
    [
      "The equation multiplies the time by the speed. Undo it by dividing the distance by the speed.",
      "La ecuación multiplica el tiempo por la velocidad. Deshazla dividiendo la distancia entre la velocidad.",
    ],
    "table",
  );
}

function g56_triangleArea(r) {
  const u = r.pick(VU);
  const b = 2 * r.int(2, 8);
  const h = r.int(3, 11);
  const flag = r.chance(0.5);
  return mk(
    [
      `A triangular ${flag ? "flag" : "garden bed"} has a base of ${N(b)} ${U(u.en)} and a height of ${N(h)} ${U(u.en)}. ${Q(`What is the ${C("area")} of the ${flag ? "flag" : "garden bed"}, in ${U(u.sq.en)}?`)}`,
      `${flag ? "Una bandera triangular tiene" : "Un cantero triangular tiene"} una base de ${N(b)} ${U(u.es)} y una altura de ${N(h)} ${U(u.es)}. ${Q(`¿Cuál es el ${C("área")} ${flag ? "de la bandera" : "del cantero"}, en ${U(u.sq.es)}?`)}`,
    ],
    { kind: "number", value: (b * h) / 2, unit: u.sq },
    { expr: `${b}*${h}/2` },
    [
      "A triangle has a base and a height. It is half of a rectangle with the same base and height.",
      "Un triángulo tiene una base y una altura. Es la mitad de un rectángulo con la misma base y altura.",
    ],
    [
      "Multiply the base by the height, then take half.",
      "Multiplica la base por la altura y luego toma la mitad.",
    ],
    "shape",
    { constants: [2] },
  );
}

function g56_cubeSurface(r) {
  const u = r.pick(VU);
  const s = r.int(2, 9);
  return mk(
    [
      `A cube-shaped gift box has edges that are ${N(s)} ${U(u.en)} long. ${Q(`What is the ${C("surface area")} of the box, in ${U(u.sq.en)}?`)}`,
      `Una caja de regalo en forma de cubo tiene aristas de ${N(s)} ${U(u.es)} de largo. ${Q(`¿Cuál es el ${C("área de la superficie")} de la caja, en ${U(u.sq.es)}?`)}`,
    ],
    { kind: "number", value: 6 * s * s, unit: u.sq },
    { expr: `6*${s}^2` },
    [
      "A cube has 6 faces, and every face is a square of the same size.",
      "Un cubo tiene 6 caras y cada cara es un cuadrado del mismo tamaño.",
    ],
    [
      "Find the area of one square face, then multiply by 6.",
      "Halla el área de una cara cuadrada y multiplícala por 6.",
    ],
    "shape",
    { constants: [6, 2] },
  );
}

function g56_boxSurface(r) {
  const u = r.pick(VU);
  const [l, w, h] = [r.int(4, 9), r.int(3, 6), r.int(2, 5)];
  const d = dims(u, l, w, h);
  return mk(
    [
      `A closed box is ${d[0]}. ${Q(`How many ${U(u.sq.en)} of paper are needed to cover the ${C("surface")} of the box?`)}`,
      `Una caja cerrada mide ${d[1]}. ${Q(`¿${u.q ?? "Cuántos"} ${U(u.sq.es)} de papel se necesitan para cubrir la ${C("superficie")} de la caja?`)}`,
    ],
    { kind: "number", value: 2 * (l * w + l * h + w * h), unit: u.sq },
    { expr: `2*(${l}*${w}+${l}*${h}+${w}*${h})` },
    [
      "A box has 6 faces, in 3 pairs of matching rectangles.",
      "Una caja tiene 6 caras, en 3 pares de rectángulos iguales.",
    ],
    [
      "Find the area of one face from each pair (length × width, length × height, width × height), add them, then double the total.",
      "Halla el área de una cara de cada par (largo × ancho, largo × alto, ancho × alto), súmalas y duplica el total.",
    ],
    "shape",
    { constants: [2] },
  );
}

function g56_fracVolume(r) {
  const u = r.pick(VU.filter((x) => x.en !== "centimeters"));
  const [w0, w, h] = [r.int(1, 4), 2 * r.int(1, 3), r.int(2, 5)];
  const len = `${w0} 1/2`;
  return mk(
    [
      `A box is ${N(len)} ${U(u.en)} long, ${N(w)} ${U(u.en)} wide and ${N(h)} ${U(u.en)} tall. ${Q(`What is the ${C("volume")} of the box, in ${U(u.cu.en)}?`)}`,
      `Una caja mide ${N(len)} ${U(u.es)} de largo, ${N(w)} ${U(u.es)} de ancho y ${N(h)} ${U(u.es)} de alto. ${Q(`¿Cuál es el ${C("volumen")} de la caja, en ${U(u.cu.es)}?`)}`,
    ],
    { kind: "number", value: fr(2 * w0 + 1, 2).mul(fr(w * h)), unit: u.cu },
    { expr: `(${w0}+1/2)*${w}*${h}` },
    [
      "A box has one edge that is a mixed number. We want how much space it holds.",
      "Una caja tiene una arista que es un número mixto. Queremos saber cuánto espacio ocupa.",
    ],
    [
      "Volume is length × width × height. Write the mixed number as a fraction before you multiply.",
      "El volumen es largo × ancho × alto. Escribe el número mixto como fracción antes de multiplicar.",
    ],
    "shape",
  );
}

const SURVEYS = [
  {
    ask: (A, w) => [`${A} asked ${N(w)} ${U("classmates")} which sport they like best.`, `${A} le preguntó a ${N(w)} ${U("compañeros")} qué deporte les gusta más.`],
    pick: (k) => [`${N(k)} classmates chose soccer.`, `${N(k)} compañeros eligieron el fútbol.`],
    who: { en: "classmates", es: "compañeros", of: { en: "of the classmates", es: "de los compañeros" } },
  },
  {
    ask: (A, w) => [`${A} asked ${N(w)} ${U("neighbors")} which pet they like best.`, `${A} le preguntó a ${N(w)} ${U("vecinos")} qué mascota les gusta más.`],
    pick: (k) => [`${N(k)} neighbors chose dogs.`, `${N(k)} vecinos eligieron los perros.`],
    who: { en: "neighbors", es: "vecinos", of: { en: "of the neighbors", es: "de los vecinos" } },
  },
];
function g56_statShare(r, P = {}) {
  const [A] = names(r, 1);
  const s = r.pick(SURVEYS);
  if (P.as === "percent") {
    const w = r.pick([20, 25, 40, 50]);
    let p = 0;
    do p = r.pick([10, 15, 20, 24, 25, 30, 36, 40, 45, 60, 75]);
    while (!Number.isInteger((w * p) / 100));
    const k = (w * p) / 100;
    const a = s.ask(A, w);
    const b = s.pick(k);
    const work = `${k} ÷ ${w} × 100 = ${p}%`;
    return mk(
      [
        `${a[0]} ${b[0]} ${Q(`What ${U("percent")} of the ${C(s.who.en)} chose that answer?`)}`,
        `${a[1]} ${b[1]} ${Q(`¿Qué ${U("porcentaje")} de los ${C(s.who.es)} eligió esa respuesta?`)}`,
      ],
      pct(p),
      { expr: `${k}/${w}*100` },
      [
        "A survey collects answers that can differ from person to person. We look at one answer.",
        "Una encuesta reúne respuestas que pueden ser distintas de una persona a otra. Miramos una respuesta.",
      ],
      [
        "Divide the number who chose it by the number asked, then multiply by 100 to write a percent.",
        "Divide el número que la eligió entre el número de personas encuestadas y multiplica por 100 para escribir un porcentaje.",
      ],
      "percent",
      { work: [work, work], constants: [100] },
    );
  }
  const w = r.pick([20, 24, 30, 36, 40, 48, 50]);
  const k = r.int(3, w - 3);
  const a = s.ask(A, w);
  const b = s.pick(k);
  const v = fr(k, w);
  return mk(
    [
      `${a[0]} ${b[0]} ${Q(`What fraction of the ${C(s.who.en)} chose that answer?`)}`,
      `${a[1]} ${b[1]} ${Q(`¿Qué fracción de los ${C(s.who.es)} eligió esa respuesta?`)}`,
    ],
    { kind: "number", value: v, unit: s.who.of, show: mix(v) },
    { expr: `${k}/${w}` },
    [
      "A survey collects answers that can differ from person to person. We look at one answer.",
      "Una encuesta reúne respuestas que pueden ser distintas de una persona a otra. Miramos una respuesta.",
    ],
    [
      "Write the number who chose it over the number asked. That is the fraction of the data set.",
      "Escribe el número que la eligió sobre el número de personas encuestadas. Esa es la fracción del conjunto de datos.",
    ],
    "fraction",
  );
}

const FRUITS = [
  [{ en: "apples", es: "manzanas" }, { en: "bananas", es: "bananas" }, { en: "grapes", es: "uvas" }, { en: "favorite fruit", es: "fruta favorita" }],
  [{ en: "dogs", es: "perros" }, { en: "cats", es: "gatos" }, { en: "fish", es: "peces" }, { en: "favorite pet", es: "mascota favorita" }],
];
function g56_statCounts(r, P = {}) {
  const [x, y, z, thing] = r.pick(FRUITS);
  let [a, b, c] = [8, 5, 7];
  do [a, b, c] = [r.int(4, 15), r.int(3, 12), r.int(3, 12)];
  while (a - b < 2);
  const more = P.ask === "more";
  return mk(
    [
      `A survey asked students to name a ${thing.en}. ${N(a)} students chose ${x.en}, ${N(b)} chose ${y.en} and ${N(c)} chose ${z.en}. ${Q(more ? `How many ${C("more")} ${U("students")} chose ${x.en} than ${y.en}?` : `How many ${U("students")} answered the survey ${C("in all")}?`)}`,
      `Una encuesta pidió a los estudiantes nombrar su ${thing.es}. ${N(a)} estudiantes eligieron ${x.es}, ${N(b)} eligieron ${y.es} y ${N(c)} eligieron ${z.es}. ${Q(more ? `¿Cuántos ${U("estudiantes")} ${C("más")} eligieron ${x.es} que ${y.es}?` : `¿Cuántos ${U("estudiantes")} respondieron la encuesta ${C("en total")}?`)}`,
    ],
    { kind: "number", value: more ? a - b : a + b + c, unit: { en: "students", es: "estudiantes" } },
    { expr: more ? `${a}-${b}` : `${a}+${b}+${c}` },
    [
      "A survey question has answers that vary. The counts tell how many chose each answer.",
      "Una pregunta de encuesta tiene respuestas que varían. Los conteos dicen cuántos eligieron cada respuesta.",
    ],
    more
      ? [
          "Compare two counts: subtract the smaller count from the larger.",
          "Compara dos conteos: resta el conteo menor del mayor.",
        ]
      : [
          "Every student gave one answer, so add all the counts.",
          "Cada estudiante dio una respuesta, así que suma todos los conteos.",
        ],
    "dots",
  );
}

const DATA = [
  (n, l) => [
    [`The heights, in ${U("centimeters")}, of ${N(n)} plants are ${l[0]}.`, `Las alturas, en ${U("centímetros")}, de ${N(n)} plantas son ${l[1]}.`],
    { en: "of the plant heights", es: "de las alturas de las plantas" },
    { en: "centimeters", es: "centímetros" },
  ],
  (n, l) => [
    [`Kai practiced piano for ${l[0]} ${U("minutes")} over ${N(n)} days.`, `Kai practicó piano durante ${l[1]} ${U("minutos")} en ${N(n)} días.`],
    { en: "of the practice times", es: "de los tiempos de práctica" },
    { en: "minutes", es: "minutos" },
  ],
  (n, l) => [
    [`A team scored ${l[0]} ${U("points")} in ${N(n)} games.`, `Un equipo anotó ${l[1]} ${U("puntos")} en ${N(n)} juegos.`],
    { en: "of the scores", es: "de los puntajes" },
    { en: "points", es: "puntos" },
  ],
];
const STATS = {
  mean: { en: "mean", es: "media", art: "la" },
  median: { en: "median", es: "mediana", art: "la" },
  range: { en: "range", es: "rango", art: "el" },
  mode: { en: "mode", es: "moda", art: "la" },
};
function drawData(r, stat) {
  if (stat === "mean") {
    const [n, m] = [r.int(4, 6), r.int(6, 16)];
    for (let i = 0; i < 200; i++) {
      const v = Array.from({ length: n - 1 }, () => r.int(m - 5, m + 5));
      v.push(m * n - v.reduce((t, x) => t + x, 0));
      if (v.at(-1) >= 1 && Math.abs(v.at(-1) - m) <= 6 && !v.includes(m) && new Set(v).size > 2) return v;
    }
  }
  if (stat === "mode") {
    const base = r.sample([3, 5, 8, 10, 12, 15, 18, 20, 24, 30], 5);
    return r.shuffle([base[0], base[0], base[0], ...base.slice(1, 5)]);
  }
  const n = stat === "median" ? r.int(5, 8) : r.int(5, 7);
  return r.sample(Array.from({ length: 38 }, (_, i) => i + 3), n);
}
function g56_dataStat(r, P = {}) {
  const stat = P.stat ?? "mean";
  const v = drawData(r, stat);
  const n = v.length;
  const sorted = [...v].sort((p, q) => p - q);
  const [mn, mx] = [sorted[0], sorted.at(-1)];
  const mid = n % 2 ? fr(sorted[(n - 1) / 2]) : fr(sorted[n / 2 - 1] + sorted[n / 2], 2);
  const l = [listEn(marked(v)), listEs(marked(v))];
  const [text, thing, unit] = r.pick(DATA)(n, l);
  const S = STATS[stat];
  const value = { mean: v.reduce((t, x) => t + x, 0) / n, median: mid, range: mx - mn, mode: v.find((x) => v.filter((y) => y === x).length === 3) }[stat];
  const solution = { mean: { expr: `(${v.join("+")})/${n}` }, median: { median: v }, range: { expr: `${mx}-${mn}` }, mode: { mode: v } }[stat];
  const plan = {
    mean: ["Add all the values, then divide by how many values there are.", "Suma todos los valores y divide entre cuántos valores hay."],
    median: ["Put the values in order from least to greatest. The median is the middle value, or halfway between the two middle values.", "Ordena los valores de menor a mayor. La mediana es el valor del medio, o el punto medio entre los dos valores centrales."],
    range: ["The range is the greatest value minus the least value. Find both, then subtract.", "El rango es el valor mayor menos el valor menor. Halla ambos y resta."],
    mode: ["The mode is the value that appears most often. Count how many times each value appears.", "La moda es el valor que aparece más veces. Cuenta cuántas veces aparece cada valor."],
  }[stat];
  return mk(
    [
      `${text[0]} ${Q(`What is the ${C(S.en)} ${thing.en}, in ${U(unit.en)}?`)}`,
      `${text[1]} ${Q(`¿Cuál es ${S.art} ${C(S.es)} ${thing.es}, en ${U(unit.es)}?`)}`,
    ],
    { kind: "number", value, unit },
    solution,
    [
      "A short list of numbers tells how a group of measurements varies.",
      "Una lista corta de números dice cómo varía un grupo de medidas.",
    ],
    plan,
    "dots",
    stat === "median" || stat === "mode"
      ? {
          work: [
            `${stat === "median" ? "In order" : "Values"}: ${(stat === "median" ? sorted : v).join(", ")}. ${S.en} = ${mix(fr(value.n ?? value, value.d ?? 1))}`,
            `${stat === "median" ? "En orden" : "Valores"}: ${(stat === "median" ? sorted : v).join(", ")}. ${S.es} = ${mix(fr(value.n ?? value, value.d ?? 1))}`,
          ],
        }
      : {},
  );
}

function g56_spread(r) {
  const wide = r.int(9, 16);
  const narrow = r.int(3, 6);
  const mk5 = (range) => {
    const lo = r.int(5, 20);
    return r.shuffle([lo, lo + range, ...Array.from({ length: 3 }, () => lo + r.int(0, range))]);
  };
  const aWide = r.chance(0.5);
  const [a, b] = [mk5(aWide ? wide : narrow), mk5(aWide ? narrow : wide)];
  const rng = (v) => Math.max(...v) - Math.min(...v);
  return mk(
    [
      `Team A scored ${listEn(marked(a))} ${U("points")} in 5 games. Team B scored ${listEn(marked(b))} points in 5 games. ${Q(`Which team's scores have the greater ${C("range")}?`)}`,
      `El equipo A anotó ${listEs(marked(a))} ${U("puntos")} en 5 juegos. El equipo B anotó ${listEs(marked(b))} puntos en 5 juegos. ${Q(`¿Cuál equipo tiene el ${C("rango")} mayor en sus puntajes?`)}`,
    ],
    {
      kind: "choice",
      options: [
        { en: "Team A", es: "Equipo A" },
        { en: "Team B", es: "Equipo B" },
      ],
      index: rng(a) > rng(b) ? 0 : 1,
    },
    { pick: { values: [`${Math.max(...a)}-${Math.min(...a)}`, `${Math.max(...b)}-${Math.min(...b)}`], rule: "max" } },
    [
      "Two teams each have a list of scores. The range tells how spread out each list is.",
      "Dos equipos tienen cada uno una lista de puntajes. El rango dice qué tan dispersa está cada lista.",
    ],
    [
      "Find the range of each list (greatest minus least), then compare the two ranges.",
      "Halla el rango de cada lista (mayor menos menor) y compara los dos rangos.",
    ],
    "dots",
  );
}

export const KINDS = {
  g56_decAddSub,
  g56_decMulWhole,
  g56_decDivWhole,
  g56_fracAddSub,
  g56_mixedAddSub,
  g56_fracRest,
  g56_costExpr,
  g56_groupsParen,
  g56_exprTwoProducts,
  g56_patternNth,
  g56_patternDouble,
  g56_patternWhich,
  g56_prismVolume,
  g56_twoPrisms,
  g56_gridMove,
  g56_gridDistance,
  g56_gridPath,
  g56_convertDec,
  g56_whichLonger,
  g56_convertTotal,
  g56_meanLevel,
  g56_meanMissing,
  g56_linePlotTotal,
  g56_scaleRecipe,
  g56_moneyTotal,
  g56_fracOfFrac,
  g56_timesYesNo,
  g56_scaleDown,
  g56_whoMore,
  g56_ratioEquiv,
  g56_ratioParts,
  g56_unitRate,
  g56_rateTotal,
  g56_rateTime,
  g56_bestBuy,
  g56_percentOf,
  g56_percentWhat,
  g56_percentWhole,
  g56_percentMoney,
  g56_wholeDivFrac,
  g56_fracDivFrac,
  g56_fracDivWhole,
  g56_decDiv,
  g56_tempChange,
  g56_debtBalance,
  g56_heightDepth,
  g56_orderTemps,
  g56_costFormula,
  g56_squareArea,
  g56_distributiveArea,
  g56_splitCost,
  g56_oneStep,
  g56_ineqAfford,
  g56_ineqAtLeast,
  g56_ineqAtMost,
  g56_ineqMeets,
  g56_tableRate,
  g56_variableValue,
  g56_reverseVariable,
  g56_triangleArea,
  g56_cubeSurface,
  g56_boxSurface,
  g56_fracVolume,
  g56_statShare,
  g56_statCounts,
  g56_dataStat,
  g56_spread,
};
export const SKILLS = {
  "g5.decimals": [
    ["g56_decAddSub", { op: "add", places: 2 }],
    ["g56_decAddSub", { op: "sub", places: 3 }],
    ["g56_decMulWhole", { frame: "price" }],
    ["g56_decMulWhole", { frame: "fill" }],
    ["g56_decDivWhole", {}],
  ],
  "g5.fracops": [
    ["g56_fracAddSub", { op: "add" }],
    ["g56_fracAddSub", { op: "sub" }],
    ["g56_mixedAddSub", { op: "add" }],
    ["g56_mixedAddSub", { op: "sub" }],
    ["g56_fracRest", {}],
  ],
  "g5.expressions": [
    ["g56_costExpr", { mode: "add" }],
    ["g56_costExpr", { mode: "coupon" }],
    ["g56_groupsParen", { mode: "add" }],
    ["g56_groupsParen", { mode: "sub" }],
    ["g56_exprTwoProducts", {}],
  ],
  "g5.patterns": [
    ["g56_patternNth", { story: 0 }],
    ["g56_patternNth", { story: 1 }],
    ["g56_patternNth", { story: 2 }],
    ["g56_patternDouble", {}],
    ["g56_patternWhich", {}],
  ],
  "g5.volume": [
    ["g56_prismVolume", { mode: "find" }],
    ["g56_prismVolume", { mode: "missing" }],
    ["g56_twoPrisms", { mode: "two" }],
    ["g56_twoPrisms", { mode: "tank" }],
  ],
  "g5.coordinate": [
    ["g56_gridMove", {}],
    ["g56_gridMove", { back: true }],
    ["g56_gridDistance", { axis: "h" }],
    ["g56_gridDistance", { axis: "v" }],
    ["g56_gridPath", {}],
  ],
  "g5.measurement": [
    ["g56_convertDec", { dir: "up" }],
    ["g56_convertDec", { dir: "down" }],
    ["g56_convertTotal", {}],
    ["g56_whichLonger", {}],
  ],
  "g5.data": [
    ["g56_meanLevel", {}],
    ["g56_meanMissing", {}],
    ["g56_linePlotTotal", {}],
  ],
  "g5.modeling": [
    ["g56_scaleRecipe", { mode: "whole" }],
    ["g56_scaleRecipe", { mode: "part" }],
    ["g56_moneyTotal", {}],
    ["g56_moneyTotal", { change: true }],
    ["g56_fracOfFrac", {}],
  ],
  "g5.justify": [
    ["g56_timesYesNo", { mode: "greater" }],
    ["g56_timesYesNo", { mode: "less" }],
    ["g56_scaleDown", {}],
    ["g56_whoMore", {}],
  ],
  "g6.ratios": [
    ["g56_ratioEquiv", { style: "every" }],
    ["g56_ratioEquiv", { style: "ratio" }],
    ["g56_ratioParts", { ask: "first" }],
    ["g56_ratioParts", { ask: "second" }],
    ["g56_ratioParts", { ask: "more" }],
  ],
  "g6.unitrates": [
    ["g56_unitRate", { frame: "speed" }],
    ["g56_unitRate", { frame: "price" }],
    ["g56_rateTotal", { frame: "hose" }],
    ["g56_rateTotal", { frame: "price" }],
    ["g56_rateTime", {}],
    ["g56_bestBuy", {}],
  ],
  "g6.percents": [
    ["g56_percentOf", {}],
    ["g56_percentWhat", {}],
    ["g56_percentWhole", {}],
    ["g56_percentMoney", { mode: "tip" }],
    ["g56_percentMoney", { mode: "sale" }],
  ],
  "g6.fracdec": [
    ["g56_wholeDivFrac", { frame: "pieces" }],
    ["g56_wholeDivFrac", { frame: "servings" }],
    ["g56_fracDivFrac", {}],
    ["g56_fracDivWhole", {}],
    ["g56_decDiv", {}],
  ],
  "g6.rational": [
    ["g56_tempChange", { mode: "drop" }],
    ["g56_tempChange", { mode: "rise" }],
    ["g56_debtBalance", { frame: "account" }],
    ["g56_debtBalance", { frame: "owes" }],
    ["g56_heightDepth", { mode: "across" }],
    ["g56_heightDepth", { mode: "same" }],
    ["g56_orderTemps", { mode: "colder" }],
  ],
  "g6.expressions": [
    ["g56_costFormula", { frame: 0 }],
    ["g56_costFormula", { frame: 1 }],
    ["g56_squareArea", { pow: 2 }],
    ["g56_squareArea", { pow: 3 }],
    ["g56_distributiveArea", {}],
    ["g56_splitCost", {}],
  ],
  "g6.equations": [
    ["g56_oneStep", { mode: "add" }],
    ["g56_oneStep", { mode: "sub" }],
    ["g56_oneStep", { mode: "mul" }],
    ["g56_oneStep", { mode: "div" }],
    ["g56_oneStep", { mode: "add", dec: true }],
  ],
  "g6.inequalities": [
    ["g56_ineqAfford", {}],
    ["g56_ineqAtLeast", { frame: 0 }],
    ["g56_ineqAtLeast", { frame: 1 }],
    ["g56_ineqAtMost", {}],
    ["g56_ineqMeets", { kind: "min" }],
    ["g56_ineqMeets", { kind: "cap" }],
  ],
  "g6.variables": [
    ["g56_tableRate", { frame: 0 }],
    ["g56_tableRate", { frame: 1 }],
    ["g56_variableValue", { frame: 0 }],
    ["g56_variableValue", { frame: 1 }],
    ["g56_reverseVariable", { frame: 0 }],
    ["g56_reverseVariable", { frame: 1 }],
  ],
  "g6.geometry": [
    ["g56_triangleArea", {}],
    ["g56_cubeSurface", {}],
    ["g56_boxSurface", {}],
    ["g56_fracVolume", {}],
  ],
  "g6.statquestions": [
    ["g56_statShare", { as: "fraction" }],
    ["g56_statShare", { as: "percent" }],
    ["g56_statCounts", { ask: "total" }],
    ["g56_statCounts", { ask: "more" }],
  ],
  "g6.variability": [
    ["g56_dataStat", { stat: "mean" }],
    ["g56_dataStat", { stat: "median" }],
    ["g56_dataStat", { stat: "range" }],
    ["g56_dataStat", { stat: "mode" }],
    ["g56_spread", {}],
  ],
};
