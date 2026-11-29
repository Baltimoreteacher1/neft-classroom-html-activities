// Word Problem Lab: grade 7 and grade 8 problem kinds (all 22 skills). Every kind draws numbers from the seeded rng so the answer is exact.
// A kind is (r, P) => spec; see wordlab-kit.js for the marks and wordlab.js for the pipeline. Names here carry the g78_ tag.
import { C, fr, N, names, Q, sup, U, usd } from "./wordlab-kit.js";

// ---- small helpers: units, amounts, money, answers
const u = (e1, e2, s1, s2, g = "m") => ({ en: [e1, e2], es: [s1, s2], g });
const MI = u("mile", "miles", "milla", "millas", "f");
const HR = u("hour", "hours", "hora", "horas", "f");
const MN = u("minute", "minutes", "minuto", "minutos");
const WK = u("week", "weeks", "semana", "semanas", "f");
const DAY = u("day", "days", "día", "días");
const CM = u("centimeter", "centimeters", "centímetro", "centímetros");
const KM = u("kilometer", "kilometers", "kilómetro", "kilómetros");
const FT = u("foot", "feet", "pie", "pies");
const IN = u("inch", "inches", "pulgada", "pulgadas", "f");
const LT = u("liter", "liters", "litro", "litros");
const PG = u("page", "pages", "página", "páginas", "f");
const PT = u("point", "points", "punto", "puntos");
const amt = (n, un) => {
  const i = n === 1 ? 0 : 1;
  return { en: `${N(n)} ${U(un.en[i])}`, es: `${N(n)} ${U(un.es[i])}` };
};
const Cu = (un) => (un.g === "f" ? "Cuántas" : "Cuántos");
const pl = (un) => ({ en: un.en[1], es: un.es[1] });
const per = (a, b) => ({ en: `${a.en[1]} per ${b.en[0]}`, es: `${a.es[1]} por ${b.es[0]}` });
const D = (n) => N(`$${n}`);
const ans = (value, unit, show) => ({ kind: "number", value, unit, show });
const cash = (c) => ({ kind: "number", value: fr(c, 100), unit: "", show: usd(c) });
const whole = (v) => ({ kind: "number", value: v, unit: "", show: v < 0 ? `−$${-v}` : `$${v}` });
const YN = (yes) => ({
  kind: "choice",
  options: [
    { en: "Yes", es: "Sí" },
    { en: "No", es: "No" },
  ],
  index: yes ? 0 : 1,
});
const WHO = (a, b, i) => ({
  kind: "choice",
  options: [
    { en: a, es: a },
    { en: b, es: b },
  ],
  index: i,
});
const listEn = (xs) =>
  xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")}, and ${xs.at(-1)}`;
const listEs = (xs) =>
  xs.length === 2 ? `${xs[0]} y ${xs[1]}` : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`;
const S = (en, es, answer, solution, gloss, plan, model, more = {}) => ({
  en,
  es,
  answer,
  solution,
  gloss,
  plan,
  model,
  ...more,
});
const pt = (x, y) => `(${N(x)}, ${N(y)})`;
const ITEMS = [
  { en: "jacket", es: "chaqueta", A: "Una", a: "una", the: "la", de: "de la" },
  { en: "backpack", es: "mochila", A: "Una", a: "una", the: "la", de: "de la" },
  { en: "helmet", es: "casco", A: "Un", a: "un", the: "el", de: "del" },
  { en: "lamp", es: "lámpara", A: "Una", a: "una", the: "la", de: "de la" },
  { en: "keyboard", es: "teclado", A: "Un", a: "un", the: "el", de: "del" },
];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// ================================================================================================ grade 7
// ---- proportional relationships
const RATE = [
  {
    a: ["A cyclist rides", "Un ciclista recorre"],
    q: ["does the cyclist ride", "recorre el ciclista"],
    y: MI,
    x: HR,
  },
  {
    a: ["A printer prints", "Una impresora imprime"],
    q: ["does the printer print", "imprime la impresora"],
    y: PG,
    x: MN,
  },
  {
    a: ["A pump moves", "Una bomba mueve"],
    q: ["does the pump move", "mueve la bomba"],
    y: LT,
    x: MN,
  },
  {
    a: ["A bakery makes", "Una panadería hace"],
    q: ["does the bakery make", "hace la panadería"],
    y: u("roll", "rolls", "panecillo", "panecillos"),
    x: HR,
  },
  {
    a: ["A hiker walks", "Un excursionista camina"],
    q: ["does the hiker walk", "camina el excursionista"],
    y: KM,
    x: HR,
  },
];
/** A steady rate: unit rate (mode "unit") or the amount for a new time (mode "scale"). */
function rate(r, P = {}) {
  const c = r.pick(RATE);
  const half = r.chance(0.35);
  const b = half ? 2 * r.int(1, 4) : r.int(2, 8);
  const k = half ? fr(2 * r.int(1, 6) + 1, 2) : fr(r.int(2, 12));
  const a = (k.n * b) / k.d;
  const ya = amt(a, c.y);
  const xb = amt(b, c.x);
  const en = `${c.a[0]} ${ya.en} in ${xb.en} at a ${C("constant rate")}.`;
  const es = `${c.a[1]} ${ya.es} en ${xb.es} a un ${C("ritmo constante")}.`;
  if (P.mode === "unit")
    return S(
      `${en} ${Q(`How many ${U(c.y.en[1])} ${c.q[0]} ${C("per")} ${U(c.x.en[0])}?`)}`,
      `${es} ${Q(`¿${Cu(c.y)} ${U(c.y.es[1])} ${c.q[1]} ${C("por")} ${U(c.x.es[0])}?`)}`,
      ans(k, per(c.y, c.x)),
      { expr: `${a}/${b}` },
      [
        "Something happens at a steady rate. You know the total for a few units of time.",
        "Algo ocurre a un ritmo constante. Conoces el total para algunas unidades de tiempo.",
      ],
      [
        "Divide the total by the time to find the amount for one unit of time.",
        "Divide el total entre el tiempo para hallar la cantidad en una unidad de tiempo.",
      ],
      "doubleline",
    );
  const n = r.int(2, 14);
  return S(
    `${en} ${Q(`How many ${U(c.y.en[1])} ${c.q[0]} in ${amt(n, c.x).en}?`)}`,
    `${es} ${Q(`¿${Cu(c.y)} ${U(c.y.es[1])} ${c.q[1]} en ${amt(n, c.x).es}?`)}`,
    ans(fr(a * n, b), pl(c.y)),
    { expr: `${a}*${n}/${b}` },
    [
      "Something happens at a steady rate. You know the total for one amount of time and want it for another.",
      "Algo ocurre a un ritmo constante. Conoces el total para un tiempo y lo quieres para otro.",
    ],
    [
      "Find the amount for one unit of time, then multiply by the new time.",
      "Halla la cantidad para una unidad de tiempo y luego multiplica por el nuevo tiempo.",
    ],
    "doubleline",
  );
}

const TBL = [
  {
    lead: ["A studio lists its prices:", "Un estudio anuncia sus precios:"],
    steady: [
      "A studio charges the same price for every class:",
      "Un estudio cobra el mismo precio por cada clase:",
    ],
    x: u("class", "classes", "clase", "clases", "f"),
    y: "$",
    pair: (X, Y, one) => [
      `${X.en} ${one ? "costs" : "cost"} ${Y.en}`,
      `${X.es} ${one ? "cuesta" : "cuestan"} ${Y.es}`,
    ],
    subj: ["the cost", "el costo"],
    rest: ["to the number of classes", "al número de clases"],
    kq: [`How much does ${C("each")} class cost?`, `¿Cuánto cuesta ${C("cada")} clase?`],
    ku: null,
  },
  {
    lead: ["A car trip is recorded:", "Se anota un viaje en auto:"],
    steady: ["A car travels at a steady speed:", "Un auto viaja a una velocidad constante:"],
    x: HR,
    y: MI,
    pair: (X, Y) => [`${Y.en} in ${X.en}`, `${Y.es} en ${X.es}`],
    subj: ["the distance", "la distancia"],
    rest: ["to the time", "al tiempo"],
    kq: [
      `How many ${U("miles")} does the car go ${C("per")} hour?`,
      `¿Cuántas ${U("millas")} recorre el auto ${C("por")} hora?`,
    ],
    ku: per(MI, HR),
  },
  {
    lead: ["A tank fills with water:", "Un tanque se llena de agua:"],
    steady: ["A tank fills at a steady rate:", "Un tanque se llena a un ritmo constante:"],
    x: MN,
    y: LT,
    pair: (X, Y) => [`after ${X.en} it holds ${Y.en}`, `después de ${X.es} tiene ${Y.es}`],
    subj: ["the amount of water", "la cantidad de agua"],
    rest: ["to the time", "al tiempo"],
    kq: [
      `How many ${U("liters")} does the tank gain ${C("per")} minute?`,
      `¿Cuántos ${U("litros")} gana el tanque ${C("por")} minuto?`,
    ],
    ku: per(LT, MN),
  },
];
const rows = (c, xs, ys) => {
  const prs = xs.map((x, i) =>
    c.pair(amt(x, c.x), c.y === "$" ? { en: D(ys[i]), es: D(ys[i]) } : amt(ys[i], c.y), x === 1),
  );
  return [listEn(prs.map((p) => p[0])), listEs(prs.map((p) => p[1]))];
};
/** Is y proportional to x? Three table rows (or two with a claim). Yes/No. P: { claim } */
function propTable(r, P = {}) {
  const c = r.pick(TBL);
  const [A] = names(r, 1);
  const xs = r.sample([1, 2, 3, 4, 5, 6, 7, 8], P.claim ? 2 : 3).sort((p, q) => p - q);
  const k = r.int(2, 9);
  const yes = r.chance(0.5);
  const f = yes ? 0 : r.int(2, 6);
  const ys = xs.map((x) => k * x + f);
  const [lx, lxs] = rows(c, xs, ys);
  const prop = C("proportional");
  const propEs = C("proportional");
  const claim = P.claim;
  return S(
    claim
      ? `${A} claims that ${c.subj[0]} is ${prop} ${c.rest[0]}. ${c.lead[0]} ${lx}. ${Q(`Is ${A} correct?`)}`
      : `${c.lead[0]} ${lx}. ${Q(`Is ${c.subj[0]} ${prop} ${c.rest[0]}?`)}`,
    claim
      ? `${A} afirma que ${c.subj[1]} es ${propEs} ${c.rest[1]}. ${c.lead[1]} ${lxs}. ${Q(`¿Tiene razón ${A}?`)}`
      : `${c.lead[1]} ${lxs}. ${Q(`¿Es ${c.subj[1]} ${propEs} ${c.rest[1]}?`)}`,
    YN(yes),
    { truth: `${ys[0]}/${xs[0]}==${ys[1]}/${xs[1]}` },
    [
      "A table gives pairs of values for two quantities that change together.",
      "Una tabla da parejas de valores de dos cantidades que cambian juntas.",
    ],
    [
      "Divide each second value by its first value. If every ratio is the same, the relationship is proportional.",
      "Divide cada segundo valor entre su primer valor. Si todas las razones son iguales, la relación es proporcional.",
    ],
    "table",
  );
}
/** The constant of proportionality from a table of a proportional relationship. */
function kFromTable(r) {
  const c = r.pick(TBL);
  const xs = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort((p, q) => p - q);
  const k = r.int(2, 9);
  const ys = xs.map((x) => k * x);
  const [lx, lxs] = rows(c, xs, ys);
  return S(
    `${c.steady[0]} ${lx}. ${Q(c.kq[0])}`,
    `${c.steady[1]} ${lxs}. ${Q(c.kq[1])}`,
    c.ku ? ans(k, c.ku) : { kind: "number", value: k, unit: "", show: `$${k}` },
    { expr: `${ys[1]}/${xs[1]}` },
    [
      "A table shows a steady relationship: every row has the same amount for one unit.",
      "Una tabla muestra una relación constante: cada fila tiene la misma cantidad para una unidad.",
    ],
    [
      "Divide any second value by its first value to find the amount for one.",
      "Divide cualquier segundo valor entre su primer valor para hallar la cantidad por una unidad.",
    ],
    "table",
  );
}

// ---- percent applications
/** Percent of a price. P: { mode: "sale" | "tip" | "tax" } */
function percentOf(r, P = {}) {
  const [A] = names(r, 1);
  const it = r.pick(ITEMS);
  if (P.mode === "tip") {
    const B = r.pick([20, 30, 40, 50, 60, 80]);
    const t = r.pick([10, 15, 20, 25]);
    const total = r.chance(0.5);
    const c = total ? B * (100 + t) : B * t;
    return S(
      `${A} and friends eat at a restaurant. The bill is ${D(B)} before the tip. ${A} wants to leave a ${N(`${t}%`)} ${C("tip")}. ${Q(total ? `What is the ${C("total")} with the tip?` : "How much is the tip?")}`,
      `${A} y sus amigos comen en un restaurante. La cuenta es de ${D(B)} antes de la propina. ${A} quiere dejar una ${C("propina")} de ${N(`${t}%`)}. ${Q(total ? `¿Cuál es el ${C("total")} con la propina?` : "¿De cuánto es la propina?")}`,
      cash(c),
      { expr: total ? `${B}*(100+${t})/100` : `${B}*${t}/100` },
      [
        "A percent of a bill is added as a tip.",
        "Un porcentaje de la cuenta se agrega como propina.",
      ],
      total
        ? [
            "Find the percent of the bill for the tip, then add it to the bill.",
            "Halla el porcentaje de la cuenta para la propina y súmalo a la cuenta.",
          ]
        : [
            "Find the percent of the bill: multiply the bill by the percent written as a fraction of 100.",
            "Halla el porcentaje de la cuenta: multiplica la cuenta por el porcentaje escrito como fracción de 100.",
          ],
      "percent",
      { constants: [100] },
    );
  }
  if (P.mode === "tax") {
    const price = r.pick([20, 30, 40, 50, 60, 80, 100, 120]);
    const t = r.pick([5, 6, 8, 10]);
    return S(
      `A ${it.en} costs ${D(price)}. The sales ${C("tax")} is ${N(`${t}%`)}. ${Q(`What is the ${C("total")} cost with tax?`)}`,
      `${it.A} ${it.es} cuesta ${D(price)}. El ${C("impuesto")} sobre la venta es de ${N(`${t}%`)}. ${Q(`¿Cuál es el costo ${C("total")} con el impuesto?`)}`,
      cash(price * (100 + t)),
      { expr: `${price}*(100+${t})/100` },
      ["A price has sales tax added on top.", "A un precio se le suma el impuesto sobre la venta."],
      [
        "Find the tax as a percent of the price, then add it to the price.",
        "Halla el impuesto como porcentaje del precio y súmalo al precio.",
      ],
      "percent",
      { constants: [100] },
    );
  }
  const price = r.pick([20, 30, 40, 50, 60, 80, 100, 120, 150, 200]);
  const d = r.pick([10, 15, 20, 25, 30, 40, 50, 60]);
  const sale = r.chance(0.5);
  return S(
    sale
      ? `A ${it.en} costs ${D(price)}. This week the store takes ${N(`${d}%`)} ${C("off")}. ${Q(`What is the ${C("sale price")} of the ${it.en}?`)}`
      : `The regular price of a ${it.en} is ${D(price)}. The store gives a ${N(`${d}%`)} ${C("discount")}. ${Q(`How much does the ${it.en} cost ${C("after")} the discount?`)}`,
    sale
      ? `${it.A} ${it.es} cuesta ${D(price)}. Esta semana la tienda ${C("descuenta")} ${N(`${d}%`)}. ${Q(`¿Cuál es el ${C("precio de oferta")} ${it.de} ${it.es}?`)}`
      : `El precio normal ${it.de} ${it.es} es ${D(price)}. La tienda hace un ${C("descuento")} de ${N(`${d}%`)}. ${Q(`¿Cuánto cuesta ${it.the} ${it.es} ${C("después")} del descuento?`)}`,
    cash(price * (100 - d)),
    { expr: `${price}*(100-${d})/100` },
    ["A store lowers a price by a percent.", "Una tienda baja un precio en un porcentaje."],
    [
      "The price after the discount is what is left: take the percent off 100% and use what remains.",
      "El precio con descuento es lo que queda: quita el porcentaje del 100% y usa lo que queda.",
    ],
    "percent",
    { constants: [100] },
  );
}
/** Percent increase or decrease from an old and a new amount. */
function percentChange(r) {
  let a;
  let p;
  do {
    a = r.pick([20, 25, 40, 50, 60, 80, 100, 120, 150, 200]);
    p = r.pick([10, 15, 20, 25, 30, 40, 50]);
  } while ((a * p) % 100);
  const up = r.chance(0.5);
  const b = (a * (100 + (up ? p : -p))) / 100;
  const f = r.pick(["price", "club", "plant"]);
  const qEn = `What is the ${U("percent")} ${up ? "increase" : "decrease"}?`;
  const qEs = `¿Cuál es el ${U("porcentaje")} de ${up ? "aumento" : "disminución"}?`;
  const t =
    f === "price"
      ? [
          `The price of a concert ticket ${C(up ? "rises" : "falls")} from ${N(a)} ${U("dollars")} to ${N(b)} ${U("dollars")}.`,
          `El precio de un boleto de concierto ${C(up ? "sube" : "baja")} de ${N(a)} ${U("dólares")} a ${N(b)} ${U("dólares")}.`,
        ]
      : f === "club"
        ? [
            `A school club ${C(up ? "grows" : "shrinks")} from ${N(a)} ${U("members")} to ${N(b)} ${U("members")}.`,
            `Un club escolar ${C(up ? "crece" : "se reduce")} de ${N(a)} ${U("miembros")} a ${N(b)} ${U("miembros")}.`,
          ]
        : [
            `A bean plant ${C(up ? "grows" : "shrinks")} from ${N(a)} ${U("centimeters")} to ${N(b)} ${U("centimeters")}.`,
            `Una planta de frijol ${C(up ? "crece" : "se encoge")} de ${N(a)} ${U("centímetros")} a ${N(b)} ${U("centímetros")}.`,
          ];
  return S(
    `${t[0]} ${Q(qEn)}`,
    `${t[1]} ${Q(qEs)}`,
    ans(p, "%"),
    { expr: up ? `(${b}-${a})/${a}*100` : `(${a}-${b})/${a}*100` },
    [
      "An amount changes from an old value to a new value.",
      "Una cantidad cambia de un valor anterior a un valor nuevo.",
    ],
    [
      "Find the change, then compare it with the original amount: divide the change by the original and write it as a percent.",
      "Halla el cambio y compáralo con la cantidad original: divide el cambio entre la original y escríbelo como porcentaje.",
    ],
    "percent",
    { constants: [100] },
  );
}

// ---- rational number operations (negative answers)
/** A repeated drop that ends below zero: temperature, game score, or a bank balance. */
function drops(r) {
  const [A] = names(r, 1);
  const f = r.pick(["temp", "score", "bank"]);
  let s;
  let d;
  let n;
  do {
    [s, d, n] =
      f === "temp"
        ? [r.int(2, 9), r.int(2, 6), r.int(3, 6)]
        : f === "score"
          ? [r.int(5, 20), r.int(3, 8), r.int(4, 8)]
          : [r.int(5, 25), r.int(8, 15), r.int(2, 4)];
  } while (s - d * n >= 0);
  const v = s - d * n;
  const T = {
    temp: [
      `At sunrise the temperature is ${N(s)} ${U("degrees")}. The temperature ${C("drops")} ${N(d)} degrees ${C("each")} hour for ${N(n)} hours. ${Q("What is the temperature at the end?")}`,
      `Al amanecer la temperatura es de ${N(s)} ${U("grados")}. La temperatura ${C("baja")} ${N(d)} grados ${C("cada")} hora durante ${N(n)} horas. ${Q("¿Cuál es la temperatura al final?")}`,
      ans(v, { en: "degrees", es: "grados" }),
    ],
    score: [
      `${A} starts a game with ${N(s)} ${U("points")}. Each wrong answer ${C("takes away")} ${N(d)} points. ${A} gives ${N(n)} wrong answers in a row. ${Q(`What is ${A}'s score now?`)}`,
      `${A} empieza un juego con ${N(s)} ${U("puntos")}. Cada respuesta incorrecta ${C("quita")} ${N(d)} puntos. ${A} da ${N(n)} respuestas incorrectas seguidas. ${Q(`¿Cuál es el puntaje de ${A} ahora?`)}`,
      ans(v, { en: "points", es: "puntos" }),
    ],
    bank: [
      `${A} has ${D(s)} in an account. The bank ${C("takes out")} ${D(d)} ${C("each")} month for ${N(n)} months. ${Q(`What is ${A}'s balance at the end?`)}`,
      `${A} tiene ${D(s)} en una cuenta. El banco ${C("cobra")} ${D(d)} ${C("cada")} mes durante ${N(n)} meses. ${Q(`¿Cuál es el saldo de ${A} al final?`)}`,
      whole(v),
    ],
  }[f];
  return S(
    T[0],
    T[1],
    T[2],
    { expr: `${s}-${d}*${n}` },
    [
      "A starting amount goes down by the same amount again and again, and it can end below zero.",
      "Una cantidad inicial baja la misma cantidad una y otra vez y puede terminar por debajo de cero.",
    ],
    [
      "Multiply the drop by the number of times, then subtract it from the start. Use a negative number when you pass zero.",
      "Multiplica la bajada por el número de veces y réstala del inicio. Usa un número negativo cuando pases de cero.",
    ],
    "numberline",
  );
}
/** Debts and earnings as a balance. P: { mode: "total" | "net" } */
function debts(r, P = {}) {
  const [A, B, E] = names(r, 3);
  if (P.mode === "total") {
    const a = r.int(5, 30);
    const b = r.int(5, 30);
    return S(
      `${A} ${C("owes")} ${D(a)} to ${B} and ${D(b)} to ${E}. ${Q(`What is ${A}'s balance?`)}`,
      `${A} ${C("le debe")} ${D(a)} a ${B} y ${D(b)} a ${E}. ${Q(`¿Cuál es el saldo de ${A}?`)}`,
      whole(-a - b),
      { expr: `-${a}-${b}` },
      [
        "A balance is the money a person has. Money owed counts as a negative amount.",
        "El saldo es el dinero que una persona tiene. El dinero que se debe cuenta como cantidad negativa.",
      ],
      [
        "Each debt is a negative number, so add the two negative numbers.",
        "Cada deuda es un número negativo, así que suma los dos números negativos.",
      ],
      "numberline",
    );
  }
  let a;
  let b;
  do {
    a = r.int(10, 40);
    b = r.int(5, 50);
  } while (a === b);
  return S(
    `${A} ${C("owes")} ${D(a)} to a neighbor. Then ${A} ${C("earns")} ${D(b)} washing cars. ${Q(`What is ${A}'s balance now?`)}`,
    `${A} ${C("le debe")} ${D(a)} a un vecino. Luego ${A} ${C("gana")} ${D(b)} lavando autos. ${Q(`¿Cuál es el saldo de ${A} ahora?`)}`,
    whole(b - a),
    { expr: `-${a}+${b}` },
    [
      "A balance is the money a person has. Money owed counts as a negative amount, and money earned is positive.",
      "El saldo es el dinero que una persona tiene. El dinero que se debe es negativo y el dinero ganado es positivo.",
    ],
    [
      "Start from the negative debt and add the money earned. Say which direction you move on the number line.",
      "Empieza con la deuda negativa y suma el dinero ganado. Di en qué dirección te mueves en la recta numérica.",
    ],
    "numberline",
  );
}
/** A total loss shared evenly over several equal steps: a negative rate. */
function evenLoss(r) {
  const [A] = names(r, 1);
  const k = r.int(2, 9);
  const n = r.int(3, 8);
  const T = k * n;
  const f = r.pick(["temp", "pond", "game"]);
  const t = {
    temp: [
      `The temperature ${C("falls")} ${N(T)} ${U("degrees")} in ${N(n)} ${U("hours")}. It falls the ${C("same")} amount each hour. ${Q("What number shows the change in temperature each hour?")}`,
      `La temperatura ${C("baja")} ${N(T)} ${U("grados")} en ${N(n)} ${U("horas")}. Baja la ${C("misma")} cantidad cada hora. ${Q("¿Qué número muestra el cambio de temperatura cada hora?")}`,
      { en: "degrees per hour", es: "grados por hora" },
    ],
    pond: [
      `The water level of a pond ${C("falls")} ${N(T)} ${U("centimeters")} in ${N(n)} ${U("days")}. It falls the ${C("same")} amount each day. ${Q("What number shows the change in the water level each day?")}`,
      `El nivel del agua de un estanque ${C("baja")} ${N(T)} ${U("centímetros")} en ${N(n)} ${U("días")}. Baja la ${C("misma")} cantidad cada día. ${Q("¿Qué número muestra el cambio del nivel del agua cada día?")}`,
      { en: "centimeters per day", es: "centímetros por día" },
    ],
    game: [
      `${A} ${C("loses")} ${N(T)} ${U("points")} in ${N(n)} rounds of a game. ${A} loses the ${C("same")} number of points each round. ${Q(`What number shows the change in ${A}'s score each round?`)}`,
      `${A} ${C("pierde")} ${N(T)} ${U("puntos")} en ${N(n)} rondas de un juego. ${A} pierde la ${C("misma")} cantidad de puntos en cada ronda. ${Q(`¿Qué número muestra el cambio en el puntaje de ${A} en cada ronda?`)}`,
      { en: "points per round", es: "puntos por ronda" },
    ],
  }[f];
  return S(
    t[0],
    t[1],
    ans(-k, t[2]),
    { expr: `-${T}/${n}` },
    ["A total loss is split into equal steps.", "Una pérdida total se reparte en pasos iguales."],
    [
      "Divide the total change by the number of steps. A loss is negative, so the answer is negative.",
      "Divide el cambio total entre el número de pasos. Una pérdida es negativa, así que la respuesta es negativa.",
    ],
    "numberline",
  );
}

// ---- expressions and equations
/** Two-step stories a + b*x = c or b*x - a = c. P: { mode: "fee" | "profit" } */
function twoStepEq(r, P = {}) {
  const [A] = names(r, 1);
  const x = r.int(3, 12);
  if (P.mode === "profit") {
    const b = r.int(3, 9);
    const a = r.int(5, Math.min(40, b * x - 1));
    const c = b * x - a;
    const f = r.pick([
      [["bracelets", "pulseras", "f"], "bracelets", "pulseras"],
      [["cupcakes", "magdalenas", "f"], "cupcakes", "magdalenas"],
      [["plants", "plantas", "f"], "plants", "plantas"],
    ]);
    return S(
      `A club pays ${D(a)} for supplies. Then the club sells ${f[1]} for ${D(b)} ${C("each")}. After paying for the supplies, the club has ${D(c)} in ${C("profit")}. ${Q(`How many ${U(f[1])} does the club sell?`)}`,
      `Un club paga ${D(a)} por los materiales. Luego el club vende ${f[2]} a ${D(b)} ${C("cada una")}. Después de pagar los materiales, el club tiene ${D(c)} de ${C("ganancia")}. ${Q(`¿Cuántas ${U(f[2])} vende el club?`)}`,
      ans(x, { en: f[1], es: f[2] }),
      { expr: `(${c}+${a})/${b}` },
      [
        "A club earns money from sales but first paid for supplies.",
        "Un club gana dinero con las ventas, pero primero pagó los materiales.",
      ],
      [
        "Money from sales minus the cost of supplies is the profit. Add the supplies back, then divide by the price of one.",
        "El dinero de las ventas menos el costo de los materiales es la ganancia. Suma de nuevo los materiales y divide entre el precio de uno.",
      ],
      "balance",
    );
  }
  const b = r.int(2, 9);
  const a = r.int(3, 15);
  const c = a + b * x;
  const f = r.pick(["arcade", "taxi", "bike"]);
  const t = {
    arcade: [
      `${A} pays a ${D(a)} entry ${C("fee")} plus ${D(b)} ${C("for each")} game. ${A} pays ${D(c)} in all. ${Q(`How many ${U("games")} does ${A} play?`)}`,
      `${A} paga una ${C("tarifa")} de entrada de ${D(a)} más ${D(b)} ${C("por cada")} juego. ${A} paga ${D(c)} en total. ${Q(`¿Cuántos ${U("juegos")} juega ${A}?`)}`,
      { en: "games", es: "juegos" },
    ],
    taxi: [
      `A taxi ride costs a ${D(a)} starting ${C("fee")} plus ${D(b)} ${C("per")} mile. ${A}'s ride costs ${D(c)}. ${Q(`How many ${U("miles")} is ${A}'s ride?`)}`,
      `Un viaje en taxi cuesta una ${C("tarifa")} inicial de ${D(a)} más ${D(b)} ${C("por")} milla. El viaje de ${A} cuesta ${D(c)}. ${Q(`¿Cuántas ${U("millas")} tiene el viaje de ${A}?`)}`,
      { en: "miles", es: "millas" },
    ],
    bike: [
      `A shop rents bikes for a ${D(a)} ${C("fee")} plus ${D(b)} ${C("for each")} hour. ${A} pays ${D(c)}. ${Q(`How many ${U("hours")} does ${A} rent the bike?`)}`,
      `Una tienda alquila bicicletas por una ${C("tarifa")} de ${D(a)} más ${D(b)} ${C("por cada")} hora. ${A} paga ${D(c)}. ${Q(`¿Cuántas ${U("horas")} alquila ${A} la bicicleta?`)}`,
      { en: "hours", es: "horas" },
    ],
  }[f];
  return S(
    t[0],
    t[1],
    ans(x, t[2]),
    { expr: `(${c}-${a})/${b}` },
    [
      "A cost has a fixed fee and a price for each one.",
      "Un costo tiene una tarifa fija y un precio por cada uno.",
    ],
    [
      "Take away the fixed fee first, then divide what is left by the price for each.",
      "Primero quita la tarifa fija y luego divide lo que queda entre el precio de cada uno.",
    ],
    "balance",
  );
}
/** Friends share a bill that includes a tip or a fee; find the amount before it. */
function splitEq(r) {
  const n = r.int(3, 6);
  const e = r.int(8, 15);
  const t = r.int(4, 10);
  const v = n * e - t;
  const f = r.chance(0.5);
  return S(
    f
      ? `${N(n)} ${U("friends")} share a restaurant bill ${C("equally")}. The bill includes a ${D(t)} tip. ${C("Each")} friend pays ${D(e)}. ${Q("What was the cost of the food before the tip?")}`
      : `${N(n)} ${U("neighbors")} share a pizza order ${C("equally")}. The order includes a ${D(t)} delivery fee. ${C("Each")} neighbor pays ${D(e)}. ${Q("What was the cost of the pizzas before the delivery fee?")}`,
    f
      ? `${N(n)} ${U("amigos")} pagan una cuenta de restaurante en ${C("partes iguales")}. La cuenta incluye ${D(t)} de propina. ${C("Cada")} amigo paga ${D(e)}. ${Q("¿Cuánto costó la comida antes de la propina?")}`
      : `${N(n)} ${U("vecinos")} pagan un pedido de pizzas en ${C("partes iguales")}. El pedido incluye ${D(t)} de envío. ${C("Cada")} vecino paga ${D(e)}. ${Q("¿Cuánto costaron las pizzas antes del envío?")}`,
    cash(v * 100),
    { expr: `${n}*${e}-${t}` },
    [
      "A group splits a total that already has an extra charge inside it.",
      "Un grupo reparte un total que ya incluye un cargo extra.",
    ],
    [
      "Find the whole bill by multiplying what each pays by the number of people, then take out the extra charge.",
      "Halla la cuenta completa multiplicando lo que paga cada uno por el número de personas y luego quita el cargo extra.",
    ],
    "tape",
  );
}

// ---- inequalities
/** The fewest or the most whole number that fits a limit. P: { mode: "atLeast" | "atMost" } */
function threshold(r, P = {}) {
  const [A] = names(r, 1);
  const x = r.int(3, 12);
  if (P.mode === "atMost") {
    const b = r.int(3, 9);
    const a = r.int(10, 30);
    const c = a + b * x;
    const f = r.chance(0.5);
    return S(
      f
        ? `${A} has ${D(c)} to spend at the fair. Entry costs ${D(a)}. ${C("Each")} ride ticket costs ${D(b)}. ${Q(`What is the ${C("greatest")} number of ride ${U("tickets")} ${A} can buy?`)}`
        : `A class has ${D(c)} for a field trip. The bus costs ${D(a)}. ${C("Each")} museum ticket costs ${D(b)}. ${Q(`What is the ${C("greatest")} number of ${U("tickets")} the class can buy?`)}`,
      f
        ? `${A} tiene ${D(c)} para gastar en la feria. La entrada cuesta ${D(a)}. ${C("Cada")} boleto para los juegos cuesta ${D(b)}. ${Q(`¿Cuál es el ${C("mayor")} número de ${U("boletos")} que ${A} puede comprar?`)}`
        : `Una clase tiene ${D(c)} para una excursión. El autobús cuesta ${D(a)}. ${C("Cada")} boleto del museo cuesta ${D(b)}. ${Q(`¿Cuál es el ${C("mayor")} número de ${U("boletos")} que la clase puede comprar?`)}`,
      ans(x, { en: "tickets", es: "boletos" }),
      { expr: `(${c}-${a})/${b}` },
      [
        "There is a limit on how much can be spent, and some money goes to a fixed cost first.",
        "Hay un límite de dinero para gastar y una parte se va primero en un costo fijo.",
      ],
      [
        "Write an inequality: the fixed cost plus the tickets must be at most the money. Solve it and keep the greatest whole number that works.",
        "Escribe una desigualdad: el costo fijo más los boletos debe ser como máximo el dinero. Resuélvela y quédate con el mayor número entero que funcione.",
      ],
      "balance",
    );
  }
  const f = r.chance(0.5);
  const b = f ? r.int(5, 12) : r.int(3, 9);
  const a = f ? r.int(10, 40) : r.int(5, 30);
  const c = a + b * x;
  return S(
    f
      ? `${A} has ${D(a)} saved. ${A} saves ${D(b)} ${C("each")} week and wants to have ${C("at least")} ${D(c)}. ${Q(`What is the ${C("fewest")} number of ${U("weeks")} ${A} must save?`)}`
      : `A plant is ${N(a)} ${U("centimeters")} tall. It grows ${N(b)} centimeters ${C("each")} week. ${A} wants it to be ${C("at least")} ${N(c)} centimeters tall. ${Q(`What is the ${C("fewest")} number of ${U("weeks")} ${A} must wait?`)}`,
    f
      ? `${A} tiene ${D(a)} ahorrados. ${A} ahorra ${D(b)} ${C("cada")} semana y quiere tener ${C("al menos")} ${D(c)}. ${Q(`¿Cuál es el ${C("menor")} número de ${U("semanas")} que ${A} debe ahorrar?`)}`
      : `Una planta mide ${N(a)} ${U("centímetros")}. Crece ${N(b)} centímetros ${C("cada")} semana. ${A} quiere que mida ${C("al menos")} ${N(c)} centímetros. ${Q(`¿Cuál es el ${C("menor")} número de ${U("semanas")} que ${A} debe esperar?`)}`,
    ans(x, { en: "weeks", es: "semanas" }),
    { expr: `(${c}-${a})/${b}` },
    [
      "Something starts at an amount and grows by the same amount each week until it reaches a target.",
      "Algo empieza con una cantidad y crece la misma cantidad cada semana hasta llegar a una meta.",
    ],
    [
      "Write an inequality: the start plus the weekly gain must be at least the target. Solve it and keep the fewest whole weeks that work.",
      "Escribe una desigualdad: el inicio más la ganancia semanal debe ser al menos la meta. Resuélvela y quédate con el menor número entero de semanas que funcione.",
    ],
    "balance",
  );
}
/** Does a purchase fit the budget? Yes/No from a sum compared with the money. */
function ineqYN(r) {
  const [A] = names(r, 1);
  const n = r.int(2, 6);
  const p = r.int(3, 9);
  const f = r.int(2, 8);
  const d = r.int(1, 8) * (r.chance(0.5) ? 1 : -1);
  const c = n * p + f + d;
  const it = r.pick([
    ["sandwiches", "sándwiches"],
    ["books", "libros"],
    ["tickets", "boletos"],
  ]);
  return S(
    `${A} has ${D(c)}. ${A} wants ${N(n)} ${U(it[0])} at ${D(p)} each. Shipping costs ${D(f)}. ${Q(`Is ${C("enough")} money to pay for all of it?`.replace("Is ", `Does ${A} have `).replace("Does " + A + " have " + C("enough") + " money", `Does ${A} have ${C("enough")} money`))}`,
    `${A} tiene ${D(c)}. ${A} quiere ${N(n)} ${U(it[1])} a ${D(p)} ${C("cada uno")}. El envío cuesta ${D(f)}. ${Q(`¿Tiene ${A} ${C("suficiente")} dinero para pagar todo?`)}`,
    YN(true && n * p + f <= c),
    { truth: `${n}*${p}+${f}<=${c}` },
    [
      "A person has a limited amount of money and wants to buy several things plus a shipping charge.",
      "Una persona tiene una cantidad limitada de dinero y quiere comprar varias cosas más un cargo de envío.",
    ],
    [
      "Find the full cost, then compare it with the money. The cost must be less than or equal to the money.",
      "Halla el costo total y compáralo con el dinero. El costo debe ser menor o igual que el dinero.",
    ],
    "balance",
  );
}

// ---- scale drawings
const SCALES = [
  {
    scene: ["On a map", "En un mapa"],
    on: ["on the map", "en el mapa"],
    obj: ["trail", "sendero", "Un", "el"],
    small: CM,
    big: KM,
    ks: [2, 5, 10, 20, 25],
  },
  {
    scene: ["On a floor plan", "En un plano"],
    on: ["on the plan", "en el plano"],
    obj: ["room", "habitación", "Una", "la"],
    small: IN,
    big: FT,
    ks: [2, 3, 4, 5, 6],
  },
];
/** Map or plan length with a scale of 1 small unit = k big units. P: { mode: "map" | "draw" } */
function scaleLength(r, P = {}) {
  const f = r.pick(SCALES);
  const k = r.pick(f.ks);
  const o = f.obj;
  const sent = [
    `${f.scene[0]}, ${N(1)} ${U(f.small.en[0])} ${C("stands for")} ${N(k)} ${U(f.big.en[1])}.`,
    `${f.scene[1]}, ${N(1)} ${U(f.small.es[0])} ${C("representa")} ${N(k)} ${U(f.big.es[1])}.`,
  ];
  if (P.mode === "draw") {
    const L = k * r.int(2, 9);
    return S(
      `${sent[0]} A ${o[0]} is ${N(L)} ${U(f.big.en[1])} long in real life. ${Q(`How many ${U(f.small.en[1])} long is the ${o[0]} ${f.on[0]}?`)}`,
      `${sent[1]} ${o[2]} ${o[1]} mide ${N(L)} ${U(f.big.es[1])} en la vida real. ${Q(`¿${Cu(f.small)} ${U(f.small.es[1])} mide ${o[3]} ${o[1]} ${f.on[1]}?`)}`,
      ans(L / k, pl(f.small)),
      { expr: `${L}/${k}` },
      [
        "A scale tells how a length on a drawing matches a real length.",
        "Una escala dice cómo una longitud en un dibujo corresponde a una longitud real.",
      ],
      [
        "The real length is bigger. Divide the real length by the amount one drawing unit stands for.",
        "La longitud real es mayor. Divide la longitud real entre lo que representa una unidad del dibujo.",
      ],
      "doubleline",
    );
  }
  const d = r.int(2, 12);
  return S(
    `${sent[0]} A ${o[0]} is ${N(d)} ${U(f.small.en[1])} long ${f.on[0]}. ${Q(`How many ${U(f.big.en[1])} long is the ${o[0]} in real life?`)}`,
    `${sent[1]} ${o[2]} ${o[1]} mide ${N(d)} ${U(f.small.es[1])} ${f.on[1]}. ${Q(`¿${Cu(f.big)} ${U(f.big.es[1])} mide ${o[3]} ${o[1]} en la vida real?`)}`,
    ans(d * k, pl(f.big)),
    { expr: `${d}*${k}` },
    [
      "A scale tells how a length on a drawing matches a real length.",
      "Una escala dice cómo una longitud en un dibujo corresponde a una longitud real.",
    ],
    [
      "Each drawing unit stands for the same real length, so multiply the drawing length by that amount.",
      "Cada unidad del dibujo representa la misma longitud real, así que multiplica la longitud del dibujo por esa cantidad.",
    ],
    "doubleline",
  );
}
/** Scale factor and area: the area of the bigger copy, or how many times as large the area is. P: { mode: "area" | "ratio" } */
function scaleArea(r, P = {}) {
  const w = r.int(2, 8);
  const l = w + r.int(1, 5);
  const k = r.int(2, 5);
  const photo = r.chance(0.5);
  const un = photo ? IN : CM;
  const sq = photo
    ? { en: "square inches", es: "pulgadas cuadradas" }
    : { en: "square centimeters", es: "centímetros cuadrados" };
  const en = photo
    ? `A photo is ${N(w)} ${U("inches")} wide and ${N(l)} inches tall. Every length of a poster is ${N(k)} ${C("times as long")} as the matching length of the photo.`
    : `A tile is ${N(w)} ${U("centimeters")} wide and ${N(l)} centimeters long. A bigger tile has the same shape, and every length is ${N(k)} ${C("times as long")}.`;
  const es = photo
    ? `Una foto mide ${N(w)} ${U("pulgadas")} de ancho y ${N(l)} pulgadas de alto. Cada medida de un cartel es ${N(k)} ${C("veces")} la medida correspondiente de la foto.`
    : `Una baldosa mide ${N(w)} ${U("centímetros")} de ancho y ${N(l)} centímetros de largo. Una baldosa más grande tiene la misma forma y cada medida es ${N(k)} ${C("veces")} más larga.`;
  const big = photo ? ["poster", "cartel"] : ["bigger tile", "baldosa más grande"];
  if (P.mode === "ratio")
    return S(
      `${en} ${Q(`How many times as large as the area of the ${photo ? "photo" : "tile"} is the area of the ${big[0]}?`)}`,
      `${es} ${Q(`¿Cuántas veces mayor que el área ${photo ? "de la foto" : "de la baldosa"} es el área ${photo ? "del" : "de la"} ${big[1]}?`)}`,
      { kind: "number", value: k * k, unit: "", show: String(k * k) },
      { expr: `${k}*${k}` },
      [
        "A shape is enlarged by a scale factor, so both its length and its width change.",
        "Una figura se agranda con un factor de escala, así que cambian su largo y su ancho.",
      ],
      [
        "Length grows by the scale factor and width grows by the scale factor, so the area grows by the scale factor times itself.",
        "El largo crece por el factor de escala y el ancho crece por el factor de escala, así que el área crece por el factor de escala multiplicado por sí mismo.",
      ],
      "shape",
    );
  void un;
  return S(
    `${en} ${Q(`What is the ${C("area")} of the ${big[0]} in ${U(sq.en)}?`)}`,
    `${es} ${Q(`¿Cuál es el ${C("área")} ${photo ? "del cartel" : "de la baldosa más grande"} en ${U(sq.es)}?`)}`,
    ans(w * k * l * k, sq),
    { expr: `${w}*${k}*${l}*${k}` },
    [
      "A shape is enlarged by a scale factor, so both its length and its width change.",
      "Una figura se agranda con un factor de escala, así que cambian su largo y su ancho.",
    ],
    [
      "Multiply each side by the scale factor to get the new length and width, then multiply them to find the area.",
      "Multiplica cada lado por el factor de escala para hallar el nuevo largo y ancho, y luego multiplícalos para hallar el área.",
    ],
    "shape",
  );
}

// ---- geometry and measurement (pi is 3.14)
/** Circles with pi = 3.14. P: { mode: "circ" | "area" | "wheel" } */
function circle(r, P = {}) {
  const [A] = names(r, 1);
  const pi = `Use ${N("3.14")} for π.`;
  const piEs = `Usa ${N("3.14")} para π.`;
  if (P.mode === "area") {
    const rr = r.int(2, 10);
    return S(
      `A circular rug has a ${C("radius")} of ${N(rr)} ${U("feet")}. ${pi} ${Q(`What is the ${C("area")} of the rug in ${U("square feet")}?`)}`,
      `Una alfombra circular tiene un ${C("radio")} de ${N(rr)} ${U("pies")}. ${piEs} ${Q(`¿Cuál es el ${C("área")} de la alfombra en ${U("pies cuadrados")}?`)}`,
      ans(fr(314 * rr * rr, 100), { en: "square feet", es: "pies cuadrados" }),
      { expr: `3.14*${rr}*${rr}` },
      [
        "A rug is a circle, and you know the distance from its center to its edge.",
        "Una alfombra es un círculo y conoces la distancia de su centro a su borde.",
      ],
      [
        "Area of a circle is pi times the radius times the radius.",
        "El área de un círculo es pi por el radio por el radio.",
      ],
      "shape",
    );
  }
  if (P.mode === "wheel") {
    const d = r.int(10, 28);
    const n = r.int(5, 20);
    return S(
      `A bicycle wheel has a ${C("diameter")} of ${N(d)} ${U("inches")}. The wheel makes ${N(n)} full turns. ${pi} ${Q(`How many ${U("inches")} does the bicycle ${C("travel")}?`)}`,
      `Una rueda de bicicleta tiene un ${C("diámetro")} de ${N(d)} ${U("pulgadas")}. La rueda da ${N(n)} vueltas completas. ${piEs} ${Q(`¿Cuántas ${U("pulgadas")} ${C("avanza")} la bicicleta?`)}`,
      ans(fr(314 * d * n, 100), pl(IN)),
      { expr: `3.14*${d}*${n}` },
      [
        "A wheel rolls forward one circumference with every full turn.",
        "Una rueda avanza una circunferencia con cada vuelta completa.",
      ],
      [
        "Find the distance around the wheel (the circumference), then multiply by the number of turns.",
        "Halla la distancia alrededor de la rueda (la circunferencia) y multiplícala por el número de vueltas.",
      ],
      "shape",
    );
  }
  const useR = r.chance(0.4);
  const v = useR ? r.int(3, 12) : r.int(4, 20);
  return S(
    `A round flower bed has a ${C(useR ? "radius" : "diameter")} of ${N(v)} ${U("meters")}. ${A} puts a border ${C("around")} the edge. ${pi} ${Q(`How many ${U("meters")} of border does ${A} need?`)}`,
    `Un jardín circular tiene un ${C(useR ? "radio" : "diámetro")} de ${N(v)} ${U("metros")}. ${A} pone un borde ${C("alrededor")} del contorno. ${piEs} ${Q(`¿Cuántos ${U("metros")} de borde necesita ${A}?`)}`,
    ans(fr(useR ? 628 * v : 314 * v, 100), pl(u("meter", "meters", "metro", "metros"))),
    { expr: useR ? `2*3.14*${v}` : `3.14*${v}` },
    ["A border goes once around a circle.", "Un borde rodea una vez un círculo."],
    [
      useR
        ? "The distance around is pi times the diameter, and the diameter is twice the radius."
        : "The distance around a circle (the circumference) is pi times the diameter.",
      useR
        ? "La distancia alrededor es pi por el diámetro, y el diámetro es el doble del radio."
        : "La distancia alrededor de un círculo (la circunferencia) es pi por el diámetro.",
    ],
    "shape",
    { constants: [2] },
  );
}

// ---- probability
/** Chance of one colour or flavour from a bag or jar. */
function probSimple(r) {
  const [A] = names(r, 1);
  const [a, b, c] = [r.int(2, 9), r.int(2, 9), r.int(2, 9)];
  const t = r.int(0, 2);
  const cnt = [a, b, c][t];
  const tot = a + b + c;
  const f = fr(cnt, tot);
  const marbles = r.chance(0.5);
  const col = [
    ["red", "roja"],
    ["blue", "azul"],
    ["green", "verde"],
  ][t];
  const fl = [
    ["lemon", "limón"],
    ["mint", "menta"],
    ["cherry", "cereza"],
  ][t];
  return S(
    marbles
      ? `A bag holds ${N(a)} red, ${N(b)} blue and ${N(c)} green ${U("marbles")}. Without looking, ${A} picks one marble. ${Q(`What is the ${C("probability")} that ${A} picks a ${col[0]} marble?`)}`
      : `A jar holds ${N(a)} lemon, ${N(b)} mint and ${N(c)} cherry ${U("candies")}. Without looking, ${A} takes one candy. ${Q(`What is the ${C("probability")} that ${A} takes a ${fl[0]} candy?`)}`,
    marbles
      ? `Una bolsa tiene ${N(a)} ${U("canicas")} rojas, ${N(b)} azules y ${N(c)} verdes. Sin mirar, ${A} saca una canica. ${Q(`¿Cuál es la ${C("probabilidad")} de que ${A} saque una canica ${col[1]}?`)}`
      : `Un frasco tiene ${N(a)} ${U("caramelos")} de limón, ${N(b)} de menta y ${N(c)} de cereza. Sin mirar, ${A} toma un caramelo. ${Q(`¿Cuál es la ${C("probabilidad")} de que ${A} tome un caramelo de ${fl[1]}?`)}`,
    { kind: "number", value: f, unit: "", show: `${f.n}/${f.d}` },
    { expr: `${cnt}/(${a}+${b}+${c})` },
    [
      "One item is chosen at random from a group with different kinds.",
      "Se elige un objeto al azar de un grupo con diferentes clases.",
    ],
    [
      "Probability is the number of items you want divided by the number of all the items.",
      "La probabilidad es el número de objetos que quieres dividido entre el número de todos los objetos.",
    ],
    "fraction",
    {
      work: [
        `${cnt} ÷ (${a} + ${b} + ${c}) = ${f.n}/${f.d}`,
        `${cnt} ÷ (${a} + ${b} + ${c}) = ${f.n}/${f.d}`,
      ],
    },
  );
}
/** How many times to expect an event, from a fraction or percent probability. */
function probExpected(r) {
  const [A] = names(r, 1);
  const f = r.pick(["spin", "seed", "shot"]);
  if (f === "seed") {
    const p = r.pick([20, 25, 40, 60, 75, 80]);
    const n = 20 * r.int(2, 8);
    return S(
      `Each bean seed has a ${N(`${p}%`)} ${C("chance")} of sprouting. ${A} plants ${N(n)} ${U("seeds")}. ${Q(`How many seeds should ${A} ${C("expect")} to sprout?`)}`,
      `Cada semilla de frijol tiene una ${C("probabilidad")} de ${N(`${p}%`)} de germinar. ${A} siembra ${N(n)} ${U("semillas")}. ${Q(`¿Cuántas semillas debería ${A} ${C("esperar")} que germinen?`)}`,
      ans((p * n) / 100, { en: "seeds", es: "semillas" }),
      { expr: `${p}%*${n}` },
      [
        "Each seed has the same chance of sprouting.",
        "Cada semilla tiene la misma probabilidad de germinar.",
      ],
      [
        "The expected number is the probability times the number of tries.",
        "El número esperado es la probabilidad por el número de intentos.",
      ],
      "percent",
    );
  }
  const [num, den] =
    f === "spin"
      ? r.pick([
          [1, 4],
          [3, 8],
          [1, 5],
          [2, 5],
          [3, 5],
          [5, 8],
        ])
      : r.pick([
          [1, 2],
          [2, 3],
          [3, 4],
          [4, 5],
          [3, 5],
        ]);
  const n = den * r.int(2, 9);
  const fra = `${num}/${den}`;
  return S(
    f === "spin"
      ? `The ${C("probability")} that a spinner lands on green is ${N(fra)}. ${A} spins it ${N(n)} ${U("times")}. ${Q(`How many times should ${A} ${C("expect")} the spinner to land on green?`)}`
      : `A player makes ${N(fra)} of all free throws on average. In one game, the player takes ${N(n)} ${U("free throws")}. ${Q(`How many free throws should the player ${C("expect")} to make?`)}`,
    f === "spin"
      ? `La ${C("probabilidad")} de que una ruleta caiga en verde es ${N(fra)}. ${A} gira la ruleta ${N(n)} ${U("veces")}. ${Q(`¿Cuántas veces debería ${A} ${C("esperar")} que la ruleta caiga en verde?`)}`
      : `Un jugador encesta ${N(fra)} de sus tiros libres en promedio. En un partido, el jugador lanza ${N(n)} ${U("tiros libres")}. ${Q(`¿Cuántos tiros libres se ${C("espera")} que enceste el jugador?`)}`,
    ans(
      (num * n) / den,
      f === "spin" ? { en: "times", es: "veces" } : { en: "free throws", es: "tiros libres" },
    ),
    { expr: `${num}/${den}*${n}` },
    [
      "An event has a known chance each time, and it is tried many times.",
      "Un suceso tiene una probabilidad conocida cada vez y se intenta muchas veces.",
    ],
    [
      "The expected number is the probability times the number of tries.",
      "El número esperado es la probabilidad por el número de intentos.",
    ],
    "fraction",
  );
}
/** Probability that an event does not happen. P: { frac } */
function probComplement(r, P = {}) {
  if (P.frac) {
    const [n, d] = r.pick([
      [1, 4],
      [3, 10],
      [2, 5],
      [3, 8],
      [7, 20],
      [1, 6],
    ]);
    const f = fr(d - n, d);
    return S(
      `The ${C("probability")} that a spinner lands on red is ${N(`${n}/${d}`)}. ${Q("What is the probability that it does not land on red?")}`,
      `La ${C("probabilidad")} de que una ruleta caiga en rojo es ${N(`${n}/${d}`)}. ${Q("¿Cuál es la probabilidad de que no caiga en rojo?")}`,
      { kind: "number", value: f, unit: "", show: `${f.n}/${f.d}` },
      { expr: `1-${n}/${d}` },
      [
        "The chance of one event is known, and we want the chance that it does not happen.",
        "Se conoce la probabilidad de un suceso y queremos la probabilidad de que no ocurra.",
      ],
      [
        "All the chances together make 1. Subtract the known probability from 1.",
        "Todas las probabilidades juntas suman 1. Resta la probabilidad conocida de 1.",
      ],
      "fraction",
      { constants: [1], work: [`1 − ${n}/${d} = ${f.n}/${f.d}`, `1 − ${n}/${d} = ${f.n}/${f.d}`] },
    );
  }
  const p = r.pick([10, 15, 20, 25, 30, 35, 40, 45, 60]);
  const rain = r.chance(0.5);
  return S(
    rain
      ? `The forecast gives a ${N(p)} ${U("percent")} ${C("chance")} of rain tomorrow. ${Q("What is the chance that it does not rain?")}`
      : `A city bus is late ${N(p)} ${U("percent")} of the time. ${Q(`What ${U("percent")} of the time is the bus ${C("not")} late?`)}`,
    rain
      ? `El pronóstico da una ${C("probabilidad")} de ${N(p)} ${U("por ciento")} de lluvia mañana. ${Q("¿Cuál es la probabilidad de que no llueva?")}`
      : `Un autobús de la ciudad llega tarde ${N(p)} ${U("por ciento")} de las veces. ${Q(`¿Qué ${U("porcentaje")} de las veces el autobús ${C("no")} llega tarde?`)}`,
    ans(100 - p, "%"),
    { expr: `100-${p}` },
    [
      "The chance of one event is known, and we want the chance that it does not happen.",
      "Se conoce la probabilidad de un suceso y queremos la probabilidad de que no ocurra.",
    ],
    [
      "All the chances together make 100%. Subtract the known percent from 100.",
      "Todas las probabilidades juntas suman 100%. Resta el porcentaje conocido de 100.",
    ],
    "percent",
    { constants: [100] },
  );
}

// ---- sampling
/** Predict a count for the whole population from a random sample. P: { pct } */
function predictPop(r, P = {}) {
  const [A] = names(r, 1);
  const soccer = r.chance(0.5);
  if (P.pct) {
    const p = r.pick([10, 20, 25, 30, 40, 60, 75]);
    const pop = 20 * r.int(10, 40);
    return S(
      `In a ${C("random sample")} of students, ${N(`${p}%`)} ${soccer ? "say soccer is their favorite sport" : "read a book last week"}. The school has ${N(pop)} ${U("students")}. ${Q(`About how many students in the ${C("whole")} school ${soccer ? "would say soccer is their favorite sport" : "read a book last week"}?`)}`,
      `En una ${C("muestra aleatoria")} de estudiantes, ${N(`${p}%`)} ${soccer ? "dice que el fútbol es su deporte favorito" : "leyó un libro la semana pasada"}. La escuela tiene ${N(pop)} ${U("estudiantes")}. ${Q(`¿Aproximadamente cuántos estudiantes de toda la escuela ${soccer ? "dirían que el fútbol es su deporte favorito" : "leyeron un libro la semana pasada"}?`)}`,
      ans((p * pop) / 100, { en: "students", es: "estudiantes" }),
      { expr: `${p}%*${pop}` },
      [
        "A random sample is used to learn about a whole school.",
        "Se usa una muestra aleatoria para conocer a toda una escuela.",
      ],
      [
        "Use the sample percent as an estimate for the whole group: take that percent of the whole school.",
        "Usa el porcentaje de la muestra como estimación para todo el grupo: toma ese porcentaje de toda la escuela.",
      ],
      "percent",
    );
  }
  const s = r.pick([20, 25, 40, 50]);
  const pop = s * r.int(6, 15);
  const k = r.int(3, s - 4);
  return S(
    `${A} asks a ${C("random sample")} of ${N(s)} ${U("students")} at a school with ${N(pop)} students. In the sample, ${N(k)} students ${soccer ? "walk to school" : "bring lunch from home"}. ${Q(`About how many students at the ${C("whole")} school ${soccer ? "walk to school" : "bring lunch from home"}?`)}`,
    `${A} le pregunta a una ${C("muestra aleatoria")} de ${N(s)} ${U("estudiantes")} de una escuela con ${N(pop)} estudiantes. En la muestra, ${N(k)} estudiantes ${soccer ? "caminan a la escuela" : "llevan almuerzo de casa"}. ${Q(`¿Aproximadamente cuántos estudiantes de toda la escuela ${soccer ? "caminan a la escuela" : "llevan almuerzo de casa"}?`)}`,
    ans((k * pop) / s, { en: "students", es: "estudiantes" }),
    { expr: `${k}/${s}*${pop}` },
    [
      "A small random sample stands for a whole school.",
      "Una muestra aleatoria pequeña representa a toda una escuela.",
    ],
    [
      "Find the part of the sample that answered yes, then use the same part of the whole school.",
      "Halla la parte de la muestra que respondió que sí y usa la misma parte de toda la escuela.",
    ],
    "fraction",
  );
}
/** What percent of a random sample answered yes. */
function samplePercent(r) {
  const [A] = names(r, 1);
  const s = r.pick([20, 25, 40, 50]);
  let k = r.int(3, s - 3);
  if (s === 40 && k % 2) k += 1;
  const bus = r.chance(0.5);
  return S(
    `${A} asks ${N(s)} ${U("students")} chosen ${C("at random")} ${bus ? "whether they ride the bus" : "whether they have a pet"}. ${N(k)} students say yes. ${Q(`What ${U("percent")} of the sample say yes?`)}`,
    `${A} le pregunta a ${N(s)} ${U("estudiantes")} elegidos ${C("al azar")} ${bus ? "si viajan en autobús" : "si tienen una mascota"}. ${N(k)} estudiantes dicen que sí. ${Q(`¿Qué ${U("porcentaje")} de la muestra dice que sí?`)}`,
    ans((k * 100) / s, "%"),
    { expr: `${k}/${s}*100` },
    [
      "A sample is a small part of a group, chosen at random.",
      "Una muestra es una parte pequeña de un grupo, elegida al azar.",
    ],
    [
      "Write the part that said yes as a fraction of the sample, then change it to a percent.",
      "Escribe la parte que dijo que sí como fracción de la muestra y cámbiala a porcentaje.",
    ],
    "percent",
    { constants: [100] },
  );
}
/** Which random sample is likely to give the better estimate (the larger one). Choice between two names. */
function betterSample(r) {
  const [A, B] = names(r, 2);
  const [s1, s2] = r.sample([10, 15, 20, 25, 30, 40, 50, 60], 2);
  const pop = r.int(3, 8) * 100;
  return S(
    `${A} and ${B} each want to estimate how many of the ${N(pop)} students in a school like the new lunch menu. ${A} asks ${N(s1)} students chosen ${C("at random")}. ${B} asks ${N(s2)} students chosen ${C("at random")}. ${Q(`Whose sample is likely to give a ${C("better")} estimate?`)}`,
    `${A} y ${B} quieren estimar a cuántos de los ${N(pop)} estudiantes de una escuela les gusta el menú nuevo del almuerzo. ${A} le pregunta a ${N(s1)} estudiantes elegidos ${C("al azar")}. ${B} le pregunta a ${N(s2)} estudiantes elegidos ${C("al azar")}. ${Q(`¿La muestra de quién probablemente dará una ${C("mejor")} estimación?`)}`,
    WHO(A, B, s1 > s2 ? 0 : 1),
    { pick: { values: [String(s1), String(s2)], rule: "max" } },
    [
      "Two people each study a random sample from the same school.",
      "Dos personas estudian cada una una muestra aleatoria de la misma escuela.",
    ],
    [
      "When samples are chosen the same fair way, the larger sample usually gives a better estimate of the whole group.",
      "Cuando las muestras se eligen de la misma manera justa, la muestra más grande suele dar una mejor estimación de todo el grupo.",
    ],
    "sketch",
  );
}

// ---- compare representations
const WR = [
  { v: ["reads", "lee"], y: PG, x: HR, fast: ["faster", "más rápido"] },
  {
    v: ["types", "escribe"],
    y: u("word", "words", "palabra", "palabras", "f"),
    x: MN,
    fast: ["faster", "más rápido"],
  },
  { v: ["walks", "camina"], y: KM, x: HR, fast: ["faster", "más rápido"] },
];
/** Which rate is greater: one from a table row, one from an equation y = kx. Choice between two names. */
function whichRate(r) {
  const [A, B] = names(r, 2);
  const c = r.pick(WR);
  const k = r.int(2, 9);
  const rr = k + r.pick([-3, -2, -1, 1, 2, 3]);
  const h = r.int(2, 6);
  const p = rr * h;
  return S(
    `${A}'s table shows that ${A} ${c.v[0]} ${amt(p, c.y).en} in ${amt(h, c.x).en}. ${B}'s equation is y = ${N(k)}x, where y is the number of ${c.y.en[1]} and x is the number of ${c.x.en[1]}. ${Q(`Who ${c.v[0]} ${C("faster")}?`)}`,
    `La tabla de ${A} muestra que ${A} ${c.v[1]} ${amt(p, c.y).es} en ${amt(h, c.x).es}. La ecuación de ${B} es y = ${N(k)}x, donde y es el número de ${c.y.es[1]} y x es el número de ${c.x.es[1]}. ${Q(`¿Quién ${c.v[1]} ${C("más rápido")}?`)}`,
    WHO(A, B, rr > k ? 0 : 1),
    { pick: { values: [`${p}/${h}`, `${k}`], rule: "max" } },
    [
      "One rate is in a table and the other is in an equation.",
      "Una razón está en una tabla y la otra está en una ecuación.",
    ],
    [
      "Find the unit rate in the table by dividing, and read the unit rate from the equation. Then compare.",
      "Halla la tasa por unidad en la tabla dividiendo y lee la tasa por unidad en la ecuación. Luego compara.",
    ],
    "table",
  );
}
/** Read a value from y = kx. */
function valueFromEq(r) {
  const [A] = names(r, 1);
  const k = r.int(3, 12);
  const n = r.int(2, 9);
  const f = r.pick(["dog", "tank", "read"]);
  const t = {
    dog: [
      `${A} earns money walking dogs. The equation y = ${N(k)}x ${C("gives")} the dollars y that ${A} earns in x hours. ${Q(`How much does ${A} earn in ${amt(n, HR).en}?`)}`,
      `${A} gana dinero paseando perros. La ecuación y = ${N(k)}x ${C("da")} los dólares y que gana ${A} en x horas. ${Q(`¿Cuánto gana ${A} en ${amt(n, HR).es}?`)}`,
      { kind: "number", value: k * n, unit: "", show: `$${k * n}` },
    ],
    tank: [
      `A pump fills a tank. The equation y = ${N(k)}x ${C("gives")} the liters y in the tank after x minutes. ${Q(`How many ${U("liters")} are in the tank after ${amt(n, MN).en}?`)}`,
      `Una bomba llena un tanque. La ecuación y = ${N(k)}x ${C("da")} los litros y que hay en el tanque después de x minutos. ${Q(`¿Cuántos ${U("litros")} hay en el tanque después de ${amt(n, MN).es}?`)}`,
      ans(k * n, pl(LT)),
    ],
    read: [
      `${A} reads at a steady pace. The equation y = ${N(k)}x ${C("gives")} the pages y that ${A} reads in x days. ${Q(`How many ${U("pages")} does ${A} read in ${amt(n, DAY).en}?`)}`,
      `${A} lee a un ritmo constante. La ecuación y = ${N(k)}x ${C("da")} las páginas y que lee ${A} en x días. ${Q(`¿Cuántas ${U("páginas")} lee ${A} en ${amt(n, DAY).es}?`)}`,
      ans(k * n, pl(PG)),
    ],
  }[f];
  return S(
    t[0],
    t[1],
    t[2],
    { expr: `${k}*${n}` },
    [
      "An equation of the form y = kx tells how y depends on x. Here k is the amount for one.",
      "Una ecuación de la forma y = kx dice cómo y depende de x. Aquí k es la cantidad por una unidad.",
    ],
    [
      "Put the given value in place of x and multiply by k.",
      "Pon el valor dado en lugar de x y multiplica por k.",
    ],
    "table",
  );
}

// ---- construct arguments
const BUY = [
  { many: ["pens", "bolígrafos"], one: ["pen", "bolígrafo"] },
  { many: ["granola bars", "barras de granola"], one: ["bar", "barra"] },
  { many: ["juice boxes", "cajas de jugo"], one: ["box", "caja"] },
  { many: ["folders", "carpetas"], one: ["folder", "carpeta"] },
];
/** Two stores, a claim about the lower price per item. Yes/No. */
function betterBuy(r) {
  const [A] = names(r, 1);
  const it = r.pick(BUY);
  let n1;
  let n2;
  let p1;
  let p2;
  do {
    [n1, n2] = [r.int(2, 12), r.int(2, 12)];
    [p1, p2] = [r.int(3, 30), r.int(3, 30)];
  } while (p1 * n2 === p2 * n1 || p1 / n1 < 0.4 || p2 / n2 < 0.4 || p1 / n1 > 5 || p2 / n2 > 5);
  const x = r.chance(0.5) ? "A" : "B";
  const yes = x === "A" ? p1 * n2 < p2 * n1 : p2 * n1 < p1 * n2;
  return S(
    `Store A sells ${N(n1)} ${U(it.many[0])} for ${D(p1)}. Store B sells ${N(n2)} ${U(it.many[0])} for ${D(p2)}. ${A} says Store ${x} has the ${C("lower")} price ${C("per")} ${it.one[0]}. ${Q(`Is ${A} right?`)}`,
    `La tienda A vende ${N(n1)} ${U(it.many[1])} por ${D(p1)}. La tienda B vende ${N(n2)} ${U(it.many[1])} por ${D(p2)}. ${A} dice que la tienda ${x} tiene el precio ${C("más bajo")} ${C("por")} ${it.one[1]}. ${Q(`¿Tiene razón ${A}?`)}`,
    YN(yes),
    { truth: x === "A" ? `${p1}/${n1}<${p2}/${n2}` : `${p2}/${n2}<${p1}/${n1}` },
    [
      "Two stores sell different amounts for different prices, and someone makes a claim.",
      "Dos tiendas venden cantidades distintas a precios distintos y alguien hace una afirmación.",
    ],
    [
      "To test the claim, find the price of one item at each store by dividing, then compare.",
      "Para probar la afirmación, halla el precio de un artículo en cada tienda dividiendo y luego compara.",
    ],
    "table",
  );
}
/** A price after two successive percent discounts. */
function successiveDiscount(r) {
  const it = r.pick(ITEMS);
  let price;
  let a;
  let b;
  do {
    price = r.pick([40, 60, 80, 100, 120, 200]);
    [a, b] = [r.pick([10, 20, 25, 30, 40, 50]), r.pick([10, 20, 25, 30, 40, 50])];
  } while ((price * (100 - a) * (100 - b)) % 100);
  return S(
    `A ${it.en} costs ${D(price)}. The store takes ${N(`${a}%`)} ${C("off")}. Then the store takes ${N(`${b}%`)} ${C("off")} the new price. ${Q(`What is the final price of the ${it.en}?`)}`,
    `${it.A} ${it.es} cuesta ${D(price)}. La tienda ${C("descuenta")} ${N(`${a}%`)}. Luego la tienda ${C("descuenta")} ${N(`${b}%`)} del precio nuevo. ${Q(`¿Cuál es el precio final ${it.de} ${it.es}?`)}`,
    cash((price * (100 - a) * (100 - b)) / 100),
    { expr: `${price}*(100-${a})/100*(100-${b})/100` },
    [
      "A price goes down twice. The second discount is taken from the new price, not the first one.",
      "Un precio baja dos veces. El segundo descuento se toma del precio nuevo, no del primero.",
    ],
    [
      "Find the price after the first discount. Then take the second percent off that new price.",
      "Halla el precio después del primer descuento. Luego quita el segundo porcentaje de ese precio nuevo.",
    ],
    "percent",
    { constants: [100] },
  );
}
/** A claim about two discounts. Yes/No. */
function discountClaim(r) {
  const [A] = names(r, 1);
  const a = r.pick([10, 20, 25, 30, 40]);
  let b;
  do b = r.pick([10, 20, 25, 30, 40]);
  while (b === a);
  const sum = r.chance(0.5);
  return S(
    sum
      ? `A store takes ${N(`${a}%`)} ${C("off")} a price. Then the store takes ${N(`${b}%`)} off the new price. ${A} says this is the same as taking ${N(`${a + b}%`)} off the original price. ${Q(`Is ${A} right?`)}`
      : `${A} says that taking ${N(`${a}%`)} ${C("off")} a price and then ${N(`${b}%`)} off the new price gives the same price as taking ${N(`${b}%`)} off first and then ${N(`${a}%`)} off. ${Q(`Is ${A} right?`)}`,
    sum
      ? `Una tienda ${C("descuenta")} ${N(`${a}%`)} de un precio. Luego descuenta ${N(`${b}%`)} del precio nuevo. ${A} dice que eso es lo mismo que descontar ${N(`${a + b}%`)} del precio original. ${Q(`¿Tiene razón ${A}?`)}`
      : `${A} dice que ${C("descontar")} ${N(`${a}%`)} de un precio y luego ${N(`${b}%`)} del precio nuevo da el mismo precio que descontar primero ${N(`${b}%`)} y luego ${N(`${a}%`)}. ${Q(`¿Tiene razón ${A}?`)}`,
    YN(!sum),
    {
      truth: sum
        ? `(100-${a})*(100-${b})/100==100-${a + b}`
        : `(100-${a})*(100-${b})==(100-${b})*(100-${a})`,
    },
    [
      "A claim is made about taking two percents off a price.",
      "Se hace una afirmación sobre quitar dos porcentajes de un precio.",
    ],
    [
      "Test the claim with a price of 100: work out each way and compare the final prices.",
      "Prueba la afirmación con un precio de 100: calcula de cada manera y compara los precios finales.",
    ],
    "percent",
    { constants: [100] },
  );
}

// ================================================================================================ grade 8
// ---- linear equations
const COSTS = [
  {
    ent: ["Gym", "Gimnasio"],
    pl: ["gyms", "gimnasios"],
    un: u("visit", "visits", "visita", "visitas", "f"),
  },
  { ent: ["Taxi", "Taxi"], pl: ["taxis", "taxis"], un: MI },
  {
    ent: ["Bike shop", "Tienda de bicicletas"],
    pl: ["bike shops", "tiendas de bicicletas"],
    un: HR,
  },
];
/** Two plans, each a fee plus a rate: when are they equal? */
function equalCost(r) {
  const c = r.pick(COSTS);
  const x = r.int(3, 10);
  const b2 = r.int(2, 6);
  const db = r.int(1, 4);
  const a1 = r.int(5, 20);
  const a2 = a1 + db * x;
  const b1 = b2 + db;
  return S(
    `${c.ent[0]} A charges a ${D(a1)} starting fee plus ${D(b1)} ${C("per")} ${c.un.en[0]}. ${c.ent[0]} B charges a ${D(a2)} starting fee plus ${D(b2)} ${C("per")} ${c.un.en[0]}. ${Q(`After how many ${U(c.un.en[1])} do the two ${c.pl[0]} cost the ${C("same")}?`)}`,
    `${c.ent[1]} A cobra un cargo inicial de ${D(a1)} más ${D(b1)} ${C("por")} ${c.un.es[0]}. ${c.ent[1]} B cobra un cargo inicial de ${D(a2)} más ${D(b2)} ${C("por")} ${c.un.es[0]}. ${Q(`¿Después de cuántas ${U(c.un.es[1])} cuestan lo ${C("mismo")} los dos ${c.pl[1]}?`.replace("cuántas", c.un.g === "f" ? "cuántas" : "cuántos"))}`,
    ans(x, pl(c.un)),
    { expr: `(${a2}-${a1})/(${b1}-${b2})` },
    [
      "Two plans each have a starting fee and a price for each one. We want the point where they cost the same.",
      "Dos planes tienen un cargo inicial y un precio por cada uno. Queremos el punto donde cuestan lo mismo.",
    ],
    [
      "Write the cost of each plan with a variable and set them equal. Solve by collecting the variable on one side.",
      "Escribe el costo de cada plan con una variable e igualalos. Resuelve juntando la variable en un lado.",
    ],
    "balance",
  );
}
/** A rectangle's perimeter with an unknown width. P: { mode: "more" | "times" } */
function perimeterEq(r, P = {}) {
  const rug = r.chance(0.5);
  const un = rug ? FT : u("meter", "meters", "metro", "metros");
  const nm = rug ? ["rug", "alfombra"] : ["garden", "jardín"];
  const times = P.mode === "times";
  const a = times ? r.int(2, 3) : r.int(2, 8);
  const x = r.int(2, 9);
  const per_ = times ? 2 * x * (1 + a) : 4 * x + 2 * a;
  return S(
    times
      ? `The length of a rectangular ${nm[0]} is ${N(a)} ${C("times")} its width. The ${C("perimeter")} is ${amt(per_, un).en}. ${Q("What is the width?")}`
      : `The length of a rectangular ${nm[0]} is ${amt(a, un).en} ${C("more than")} its width. The ${C("perimeter")} is ${amt(per_, un).en}. ${Q("What is the width?")}`,
    times
      ? `El largo de ${rug ? "una alfombra rectangular" : "un jardín rectangular"} es ${N(a)} ${C("veces")} su ancho. El ${C("perímetro")} es de ${amt(per_, un).es}. ${Q("¿Cuál es el ancho?")}`
      : `El largo de ${rug ? "una alfombra rectangular" : "un jardín rectangular"} mide ${amt(a, un).es} ${C("más que")} su ancho. El ${C("perímetro")} es de ${amt(per_, un).es}. ${Q("¿Cuál es el ancho?")}`,
    ans(x, pl(un)),
    { expr: times ? `${per_}/(2*(1+${a}))` : `(${per_}-2*${a})/4` },
    [
      "The sides of a rectangle are described with the width as the unknown.",
      "Los lados de un rectángulo se describen con el ancho como incógnita.",
    ],
    [
      "Write the length using the width, then write the perimeter as an equation with the width. Solve the equation.",
      "Escribe el largo usando el ancho y luego escribe el perímetro como una ecuación con el ancho. Resuelve la ecuación.",
    ],
    "shape",
    { constants: times ? [2, 1] : [2, 4] },
  );
}
/** Friends each use a coupon; find the price before the coupon. */
function couponGroup(r) {
  const n = r.int(3, 6);
  const x = r.int(8, 20);
  const c = r.int(1, 4);
  const it = r.pick([
    ["ticket", "boleto"],
    ["notebook", "cuaderno"],
    ["game", "juego"],
    ["book", "libro"],
  ]);
  return S(
    `${N(n)} ${U("friends")} ${C("each")} use a ${D(c)} coupon on one ${it[0]}. The friends pay ${D(n * (x - c))} in all. ${Q(`How much does one ${it[0]} cost before the coupon?`)}`,
    `${N(n)} ${U("amigos")} usan ${C("cada uno")} un cupón de ${D(c)} en un ${it[1]}. Los amigos pagan ${D(n * (x - c))} en total. ${Q(`¿Cuánto cuesta un ${it[1]} antes del cupón?`)}`,
    cash(x * 100),
    { expr: `${n * (x - c)}/${n}+${c}` },
    [
      "Each friend pays the price minus the coupon, and all the payments add up to the total.",
      "Cada amigo paga el precio menos el cupón y todos los pagos suman el total.",
    ],
    [
      "Write an equation: the number of friends times (price minus coupon) equals the total. Solve for the price.",
      "Escribe una ecuación: el número de amigos por (precio menos cupón) es igual al total. Resuelve para hallar el precio.",
    ],
    "balance",
  );
}

// ---- systems of equations
const det = (a1, b1, a2, b2) => a1 * b2 - a2 * b1;
/** Two kinds of items with a total count and a total value. P: { ctx: "tickets" | "coins" | "farm" } */
function system2(r, P = {}) {
  const [A] = names(r, 1);
  const first = r.chance(0.5);
  const ctx = P.ctx ?? "tickets";
  if (ctx === "coins") {
    const nk = r.int(2, 14);
    const dm = r.int(2, 14);
    const T = nk + dm;
    const R = 5 * nk + 10 * dm;
    return S(
      `${A} has ${N(T)} ${U("coins")}. Each coin is a nickel (${N(5)} cents) or a dime (${N(10)} cents). The coins are worth ${N(R)} cents in ${C("all")}. ${Q(`How many ${U(first ? "nickels" : "dimes")} does ${A} have?`)}`,
      `${A} tiene ${N(T)} ${U("monedas")}. Cada moneda es de ${N(5)} centavos o de ${N(10)} centavos. Las monedas valen ${N(R)} centavos en ${C("total")}. ${Q(`¿Cuántas ${U("monedas")} de ${first ? 5 : 10} centavos tiene ${A}?`)}`,
      ans(
        first ? nk : dm,
        first
          ? { en: "nickels", es: "monedas de 5 centavos" }
          : { en: "dimes", es: "monedas de 10 centavos" },
      ),
      { system: { a1: 1, b1: 1, c1: T, a2: 5, b2: 10, c2: R, ask: first ? "x" : "y" } },
      [
        "There are two kinds of coins. You know how many coins there are and what they are worth together.",
        "Hay dos clases de monedas. Conoces cuántas monedas hay y cuánto valen juntas.",
      ],
      [
        "Write two equations: one for the number of coins and one for their value. Solve the system.",
        "Escribe dos ecuaciones: una para el número de monedas y otra para su valor. Resuelve el sistema.",
      ],
      "table",
    );
  }
  if (ctx === "farm") {
    const ch = r.int(2, 12);
    const cw = r.int(2, 10);
    const H = ch + cw;
    const L = 2 * ch + 4 * cw;
    return S(
      `A farm has ${N(H)} animals. Every animal is a chicken or a cow. ${C("Each")} chicken has ${N(2)} legs, and each cow has ${N(4)} legs. The animals have ${N(L)} legs in ${C("all")}. ${Q(`How many ${U(first ? "chickens" : "cows")} are on the farm?`)}`,
      `Una granja tiene ${N(H)} animales. Cada animal es una gallina o una vaca. ${C("Cada")} gallina tiene ${N(2)} patas y cada vaca tiene ${N(4)} patas. Los animales tienen ${N(L)} patas en ${C("total")}. ${Q(`¿Cuántas ${U(first ? "gallinas" : "vacas")} hay en la granja?`)}`,
      ans(
        first ? ch : cw,
        first ? { en: "chickens", es: "gallinas" } : { en: "cows", es: "vacas" },
      ),
      { system: { a1: 1, b1: 1, c1: H, a2: 2, b2: 4, c2: L, ask: first ? "x" : "y" } },
      [
        "A farm has two kinds of animals with different numbers of legs.",
        "Una granja tiene dos clases de animales con distinto número de patas.",
      ],
      [
        "Write one equation for the number of animals and one for the number of legs. Solve the system.",
        "Escribe una ecuación para el número de animales y otra para el número de patas. Resuelve el sistema.",
      ],
      "table",
    );
  }
  const x = r.int(10, 40);
  const y = r.int(10, 40);
  const p = r.int(8, 12);
  const q = r.int(4, 7);
  return S(
    `A school play sells ${N(x + y)} ${U("tickets")}. Adult tickets cost ${D(p)} and student tickets cost ${D(q)}. The play makes ${D(p * x + q * y)} in ${C("all")}. ${Q(`How many ${first ? "adult" : "student"} ${U("tickets")} were sold?`)}`,
    `Una obra escolar vende ${N(x + y)} ${U("boletos")}. Los boletos de adulto cuestan ${D(p)} y los de estudiante cuestan ${D(q)}. La obra recauda ${D(p * x + q * y)} en ${C("total")}. ${Q(`¿Cuántos ${U("boletos")} de ${first ? "adulto" : "estudiante"} se vendieron?`)}`,
    ans(
      first ? x : y,
      first
        ? { en: "adult tickets", es: "boletos de adulto" }
        : { en: "student tickets", es: "boletos de estudiante" },
    ),
    {
      system: { a1: 1, b1: 1, c1: x + y, a2: p, b2: q, c2: p * x + q * y, ask: first ? "x" : "y" },
    },
    [
      "There are two kinds of tickets with different prices. You know the total number sold and the total money.",
      "Hay dos clases de boletos con distintos precios. Conoces el número total vendido y el dinero total.",
    ],
    [
      "Write two equations: one for the number of tickets and one for the money. Solve the system.",
      "Escribe dos ecuaciones: una para el número de boletos y otra para el dinero. Resuelve el sistema.",
    ],
    "table",
  );
}
/** Two quantities with a known sum and difference. */
function sumDiff(r) {
  const [A, B] = names(r, 2);
  const y = r.int(6, 20);
  const d = r.int(2, 8);
  const s = 2 * y + d;
  const older = r.chance(0.5);
  const age = r.chance(0.5);
  return S(
    age
      ? `The ages of ${A} and ${B} add up to ${N(s)} ${U("years")}. ${A} is ${N(d)} years ${C("older")} than ${B}. ${Q(`How old is ${older ? A : B}?`)}`
      : `${A} and ${B} score ${N(s)} ${U("points")} together in a game. ${A} scores ${N(d)} points ${C("more")} than ${B}. ${Q(`How many points does ${older ? A : B} score?`)}`,
    age
      ? `Las edades de ${A} y ${B} suman ${N(s)} ${U("años")}. ${A} tiene ${N(d)} años ${C("más")} que ${B}. ${Q(`¿Cuántos años tiene ${older ? A : B}?`)}`
      : `${A} y ${B} anotan ${N(s)} ${U("puntos")} juntos en un juego. ${A} anota ${N(d)} puntos ${C("más")} que ${B}. ${Q(`¿Cuántos puntos anota ${older ? A : B}?`)}`,
    ans(older ? y + d : y, age ? { en: "years", es: "años" } : { en: "points", es: "puntos" }),
    { system: { a1: 1, b1: 1, c1: s, a2: 1, b2: -1, c2: d, ask: older ? "x" : "y" } },
    [
      "Two people have amounts that add to a known total and differ by a known number.",
      "Dos personas tienen cantidades que suman un total conocido y difieren en un número conocido.",
    ],
    [
      "Write one equation for the sum and one for the difference. Add them to remove one variable.",
      "Escribe una ecuación para la suma y otra para la diferencia. Súmalas para eliminar una variable.",
    ],
    "bars",
  );
}
const PAIRS = [
  {
    a: [
      ["notebook", "notebooks", "cuaderno", "cuadernos"],
      ["pen", "pens", "bolígrafo", "bolígrafos"],
    ],
  },
  {
    a: [
      ["sandwich", "sandwiches", "sándwich", "sándwiches"],
      ["juice", "juices", "jugo", "jugos"],
    ],
  },
];
/** Two purchases of the same two items: find one price. */
function bundle(r) {
  const [A, B] = names(r, 2);
  const [i1, i2] = r.pick(PAIRS).a;
  const x = r.int(2, 8);
  const y = r.int(1, 5);
  let m;
  do m = [r.int(1, 4), r.int(1, 4), r.int(1, 4), r.int(1, 4)];
  while (det(...m) === 0);
  const [a1, b1, a2, b2] = m;
  const c1 = a1 * x + b1 * y;
  const c2 = a2 * x + b2 * y;
  const first = r.chance(0.5);
  const un = (n, it, lang) => `${N(n)} ${U(it[(lang === "en" ? 0 : 2) + (n === 1 ? 0 : 1)])}`;
  const it = first ? i1 : i2;
  return S(
    `${A} buys ${un(a1, i1, "en")} and ${un(b1, i2, "en")} for ${D(c1)}. ${B} buys ${un(a2, i1, "en")} and ${un(b2, i2, "en")} for ${D(c2)}. The prices are the same in both purchases. ${Q(`How much does ${C("one")} ${it[0]} cost?`)}`,
    `${A} compra ${un(a1, i1, "es")} y ${un(b1, i2, "es")} por ${D(c1)}. ${B} compra ${un(a2, i1, "es")} y ${un(b2, i2, "es")} por ${D(c2)}. Los precios son los mismos en las dos compras. ${Q(`¿Cuánto cuesta ${C("un")} ${it[2]}?`)}`,
    { kind: "number", value: first ? x : y, unit: "", show: `$${first ? x : y}` },
    { system: { a1, b1, c1, a2, b2, c2, ask: first ? "x" : "y" } },
    [
      "Two shoppers buy different mixes of the same two items.",
      "Dos compradores compran mezclas distintas de los mismos dos artículos.",
    ],
    [
      "Write an equation for each purchase with the two prices as unknowns. Solve the system.",
      "Escribe una ecuación para cada compra con los dos precios como incógnitas. Resuelve el sistema.",
    ],
    "table",
  );
}

// ---- functions
const MACH = [
  {
    en: (a, b) => `${C("multiplies")} each input by ${N(a)} and then ${C("adds")} ${N(b)}`,
    es: (a, b) => `${C("multiplica")} cada entrada por ${N(a)} y luego ${C("suma")} ${N(b)}`,
    out: (a, b, x) => `${a}*${x}+${b}`,
    back: (a, b, y) => `(${y}-${b})/${a}`,
    val: (a, b, x) => a * x + b,
  },
  {
    en: (a, b) => `${C("multiplies")} each input by ${N(a)} and then ${C("subtracts")} ${N(b)}`,
    es: (a, b) => `${C("multiplica")} cada entrada por ${N(a)} y luego ${C("resta")} ${N(b)}`,
    out: (a, b, x) => `${a}*${x}-${b}`,
    back: (a, b, y) => `(${y}+${b})/${a}`,
    val: (a, b, x) => a * x - b,
  },
  {
    en: (a, b) => `${C("adds")} ${N(b)} to each input and then ${C("multiplies")} by ${N(a)}`,
    es: (a, b) => `${C("suma")} ${N(b)} a cada entrada y luego ${C("multiplica")} por ${N(a)}`,
    out: (a, b, x) => `(${x}+${b})*${a}`,
    back: (a, b, y) => `${y}/${a}-${b}`,
    val: (a, b, x) => (x + b) * a,
  },
];
/** A function machine: find the output (mode "out") or the input (mode "in"). */
function ruleOutput(r, P = {}) {
  const m = r.pick(MACH);
  const a = r.int(2, 7);
  const b = r.int(1, 9);
  const x = r.int(3, 12);
  const y = m.val(a, b, x);
  const name = r.chance(0.5)
    ? ["function machine", "máquina de funciones"]
    : ["number machine", "máquina de números"];
  const back = P.mode === "in";
  return S(
    `A ${name[0]} ${m.en(a, b)}. ${back ? `The output is ${N(y)}.` : `The input is ${N(x)}.`} ${Q(back ? "What was the input?" : "What is the output?")}`,
    `Una ${name[1]} ${m.es(a, b)}. ${back ? `La salida es ${N(y)}.` : `La entrada es ${N(x)}.`} ${Q(back ? "¿Cuál fue la entrada?" : "¿Cuál es la salida?")}`,
    { kind: "number", value: back ? x : y, unit: "", show: String(back ? x : y) },
    { expr: back ? m.back(a, b, y) : m.out(a, b, x) },
    [
      "A function machine follows one rule: each input gives exactly one output.",
      "Una máquina de funciones sigue una regla: cada entrada da exactamente una salida.",
    ],
    [
      back
        ? "Work backward: undo the steps of the rule in the opposite order, using the opposite operations."
        : "Follow the rule one step at a time, in order, starting from the input.",
      back
        ? "Trabaja hacia atrás: deshaz los pasos de la regla en el orden contrario, con las operaciones opuestas."
        : "Sigue la regla un paso a la vez, en orden, empezando por la entrada.",
    ],
    "table",
  );
}
/** Find the output of a rule that is only shown in a table. */
function ruleFromTable(r) {
  const m = r.int(2, 6);
  const b = r.int(1, 9);
  const s = r.int(1, 4);
  const st = r.int(1, 2);
  const [x1, x2, x3] = [s, s + st, s + 2 * st];
  const n = x3 + r.int(3, 7);
  const f = (x) => m * x + b;
  return S(
    `A function machine follows a ${C("rule")}. Input ${N(x1)} gives output ${N(f(x1))}, input ${N(x2)} gives output ${N(f(x2))}, and input ${N(x3)} gives output ${N(f(x3))}. ${Q(`What output does the machine give for input ${N(n)}?`)}`,
    `Una máquina de funciones sigue una ${C("regla")}. La entrada ${N(x1)} da la salida ${N(f(x1))}, la entrada ${N(x2)} da la salida ${N(f(x2))} y la entrada ${N(x3)} da la salida ${N(f(x3))}. ${Q(`¿Qué salida da la máquina para la entrada ${N(n)}?`)}`,
    { kind: "number", value: f(n), unit: "", show: String(f(n)) },
    { expr: `${f(x3)}+(${n}-${x3})*(${f(x3)}-${f(x2)})/(${x3}-${x2})` },
    [
      "A rule is hidden, but a table shows some inputs with their outputs.",
      "Una regla está oculta, pero una tabla muestra algunas entradas con sus salidas.",
    ],
    [
      "Find how much the output changes for each step in the input. Keep adding that change from the last row.",
      "Halla cuánto cambia la salida por cada paso de la entrada. Sigue sumando ese cambio desde la última fila.",
    ],
    "table",
  );
}
/** Is the output a function of the input? Yes/No: a repeated input must give the same output. */
function isFunction(r) {
  const [c1, c2] = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 2);
  const y1 = r.int(2, 30);
  let y2;
  do y2 = r.int(2, 30);
  while (y2 === y1);
  const yes = r.chance(0.5);
  let y3;
  do y3 = r.int(2, 30);
  while (y3 === y1);
  if (yes) y3 = y1;
  const scan = r.chance(0.5);
  return S(
    scan
      ? `A scanner records the price for each item code. Code ${N(c1)} costs ${D(y1)}, code ${N(c2)} costs ${D(y2)}, and code ${N(c1)} is scanned again and costs ${D(y3)}. ${Q(`Is the price a ${C("function")} of the code?`)}`
      : `A rule machine gives these results: input ${N(c1)} gives output ${N(y1)}, input ${N(c2)} gives output ${N(y2)}, and input ${N(c1)} gives output ${N(y3)}. ${Q(`Is the output a ${C("function")} of the input?`)}`,
    scan
      ? `Un escáner registra el precio de cada código de artículo. El código ${N(c1)} cuesta ${D(y1)}, el código ${N(c2)} cuesta ${D(y2)} y el código ${N(c1)} se escanea otra vez y cuesta ${D(y3)}. ${Q(`¿Es el precio una ${C("función")} del código?`)}`
      : `Una máquina de reglas da estos resultados: la entrada ${N(c1)} da la salida ${N(y1)}, la entrada ${N(c2)} da la salida ${N(y2)} y la entrada ${N(c1)} da la salida ${N(y3)}. ${Q(`¿Es la salida una ${C("función")} de la entrada?`)}`,
    YN(yes),
    { truth: `${y1}==${y3}` },
    [
      "Some inputs and outputs are listed, and one input appears twice.",
      "Se enumeran algunas entradas y salidas, y una entrada aparece dos veces.",
    ],
    [
      "In a function, each input has exactly one output. Check whether the repeated input always gives the same output.",
      "En una función, cada entrada tiene exactamente una salida. Revisa si la entrada repetida siempre da la misma salida.",
    ],
    "table",
  );
}

// ---- slope and rate of change
/** Rate of change between two measurements: growth, draining, or saving. */
function rateOfChange(r) {
  const [A] = names(r, 1);
  const x1 = r.int(2, 4);
  const x2 = x1 + r.int(2, 4);
  const f = r.pick(["plant", "tank", "save"]);
  if (f === "tank") {
    const d = r.int(3, 9);
    const b = r.int(60, 90);
    return S(
      `A tank holds ${N(b - d * x1)} ${U("liters")} of water after ${N(x1)} ${U("minutes")} of draining. It holds ${N(b - d * x2)} liters after ${N(x2)} minutes. Use a negative number when the amount goes down. ${Q(`What is the ${C("rate of change")} in liters per minute?`)}`,
      `Un tanque tiene ${N(b - d * x1)} ${U("litros")} de agua después de ${N(x1)} ${U("minutos")} de vaciarse. Tiene ${N(b - d * x2)} litros después de ${N(x2)} minutos. Usa un número negativo cuando la cantidad baja. ${Q(`¿Cuál es la ${C("razón de cambio")} en litros por minuto?`)}`,
      ans(-d, per(LT, MN)),
      { expr: `(${b - d * x2}-${b - d * x1})/(${x2}-${x1})` },
      [
        "A tank drains at a steady rate, and the water level is known at two times.",
        "Un tanque se vacía a un ritmo constante y se conoce el nivel de agua en dos momentos.",
      ],
      [
        "The rate of change is the change in the amount divided by the change in time. A decrease is negative.",
        "La razón de cambio es el cambio en la cantidad dividido entre el cambio en el tiempo. Una disminución es negativa.",
      ],
      "graph",
    );
  }
  const m = r.int(2, 6);
  const b = r.int(1, 8);
  const [y1, y2] = [b + m * x1, b + m * x2];
  const T =
    f === "plant"
      ? [
          `A plant is ${N(y1)} ${U("centimeters")} tall after ${N(x1)} ${U("weeks")}. It is ${N(y2)} centimeters tall after ${N(x2)} weeks. ${Q(`How many centimeters does the plant grow ${C("per")} week?`)}`,
          `Una planta mide ${N(y1)} ${U("centímetros")} después de ${N(x1)} ${U("semanas")}. Mide ${N(y2)} centímetros después de ${N(x2)} semanas. ${Q(`¿Cuántos centímetros crece la planta ${C("por")} semana?`)}`,
          per(CM, WK),
        ]
      : [
          `${A} saves the same amount each week. ${A} has ${D(y1)} after ${N(x1)} ${U("weeks")} and ${D(y2)} after ${N(x2)} weeks. ${Q(`How many dollars does ${A} save ${C("per")} week?`)}`,
          `${A} ahorra la misma cantidad cada semana. ${A} tiene ${D(y1)} después de ${N(x1)} ${U("semanas")} y ${D(y2)} después de ${N(x2)} semanas. ${Q(`¿Cuántos dólares ahorra ${A} ${C("por")} semana?`)}`,
          { en: "dollars per week", es: "dólares por semana" },
        ];
  return S(
    T[0],
    T[1],
    ans(m, T[2]),
    { expr: `(${y2}-${y1})/(${x2}-${x1})` },
    [
      "Something changes at a steady rate, and its value is known at two times.",
      "Algo cambia a un ritmo constante y se conoce su valor en dos momentos.",
    ],
    [
      "The rate of change is the change in the amount divided by the change in time.",
      "La razón de cambio es el cambio en la cantidad dividido entre el cambio en el tiempo.",
    ],
    "graph",
  );
}
/** Slope of a ramp or road as rise over run, in lowest terms. */
function rampSlope(r) {
  const [p, q] = r.pick([
    [1, 12],
    [1, 8],
    [1, 10],
    [1, 6],
    [1, 4],
    [2, 5],
    [3, 4],
    [2, 3],
    [3, 5],
    [1, 5],
  ]);
  const t = r.int(1, 5);
  const [a, b] = [p * t, q * t];
  const f = fr(p, q);
  const ramp = r.chance(0.5);
  const un = ramp ? FT : u("meter", "meters", "metro", "metros");
  return S(
    ramp
      ? `A ramp ${C("rises")} ${amt(a, un).en} over a horizontal ${C("run")} of ${amt(b, un).en}. ${Q("What is the slope of the ramp?")}`
      : `A mountain road ${C("rises")} ${amt(a, un).en} over a horizontal ${C("distance")} of ${amt(b, un).en}. ${Q("What is the slope of the road?")}`,
    ramp
      ? `Una rampa ${C("sube")} ${amt(a, un).es} en un ${C("recorrido")} horizontal de ${amt(b, un).es}. ${Q("¿Cuál es la pendiente de la rampa?")}`
      : `Un camino de montaña ${C("sube")} ${amt(a, un).es} en una ${C("distancia")} horizontal de ${amt(b, un).es}. ${Q("¿Cuál es la pendiente del camino?")}`,
    { kind: "number", value: f, unit: "", show: `${f.n}/${f.d}` },
    { expr: `${a}/${b}` },
    [
      "A ramp goes up while it goes across. The slope compares the two.",
      "Una rampa sube mientras avanza. La pendiente compara las dos medidas.",
    ],
    [
      "Slope is the rise divided by the run. Write it as a fraction in lowest terms.",
      "La pendiente es la altura dividida entre el recorrido. Escríbela como fracción simplificada.",
    ],
    "graph",
    { work: [`${a}/${b} = ${f.n}/${f.d}`, `${a}/${b} = ${f.n}/${f.d}`] },
  );
}
/** The starting value of a steady change, from two later measurements. */
function valueAtStart(r) {
  const [A] = names(r, 1);
  const x1 = r.int(2, 4);
  const x2 = x1 + r.int(2, 4);
  if (r.chance(0.5)) {
    const d = r.int(2, 6);
    const b = r.int(30, 60);
    return S(
      `A candle is ${N(b - d * x1)} ${U("centimeters")} tall after burning for ${N(x1)} ${U("hours")}. It is ${N(b - d * x2)} centimeters tall after ${N(x2)} hours. The candle burns down the same amount each hour. ${Q(`How tall was the candle ${C("at the start")}?`)}`,
      `Una vela mide ${N(b - d * x1)} ${U("centímetros")} después de arder ${N(x1)} ${U("horas")}. Mide ${N(b - d * x2)} centímetros después de ${N(x2)} horas. La vela se consume la misma cantidad cada hora. ${Q(`¿Cuánto medía la vela ${C("al principio")}?`)}`,
      ans(b, pl(CM)),
      { expr: `${b - d * x1}-(${b - d * x2}-${b - d * x1})/(${x2}-${x1})*${x1}` },
      [
        "A candle burns down at a steady rate. Its height is known at two times.",
        "Una vela se consume a un ritmo constante. Se conoce su altura en dos momentos.",
      ],
      [
        "Find the rate of change first. Then go back to time zero by undoing the change that happened before the first measurement.",
        "Primero halla la razón de cambio. Luego vuelve al tiempo cero deshaciendo el cambio que ocurrió antes de la primera medida.",
      ],
      "graph",
    );
  }
  const m = r.int(3, 9);
  const b = r.int(5, 30);
  return S(
    `${A} saves the same amount each week. ${A} has ${D(b + m * x1)} after ${N(x1)} ${U("weeks")} and ${D(b + m * x2)} after ${N(x2)} weeks. ${Q(`How much money did ${A} have ${C("at the start")}?`)}`,
    `${A} ahorra la misma cantidad cada semana. ${A} tiene ${D(b + m * x1)} después de ${N(x1)} ${U("semanas")} y ${D(b + m * x2)} después de ${N(x2)} semanas. ${Q(`¿Cuánto dinero tenía ${A} ${C("al principio")}?`)}`,
    { kind: "number", value: b, unit: "", show: `$${b}` },
    { expr: `${b + m * x1}-(${b + m * x2}-${b + m * x1})/(${x2}-${x1})*${x1}` },
    [
      "A person saves the same amount each week. The savings are known at two times.",
      "Una persona ahorra la misma cantidad cada semana. Se conocen sus ahorros en dos momentos.",
    ],
    [
      "Find the amount saved each week first. Then go back to week zero by taking away what was saved before the first measurement.",
      "Primero halla la cantidad ahorrada cada semana. Luego vuelve a la semana cero quitando lo ahorrado antes de la primera medida.",
    ],
    "graph",
  );
}
/** Slope from two points. */
function slopePoints(r) {
  let m = 0;
  while (m === 0) m = r.int(-4, 5);
  const x1 = r.int(0, 4);
  const x2 = x1 + r.int(1, 4);
  const y1 = m < 0 ? r.int(10, 20) : r.int(0, 8);
  const y2 = y1 + m * (x2 - x1);
  return S(
    `A line passes through the points ${pt(x1, y1)} and ${pt(x2, y2)}. ${Q(`What is the ${C("slope")} of the line?`)}`,
    `Una recta pasa por los puntos ${pt(x1, y1)} y ${pt(x2, y2)}. ${Q(`¿Cuál es la ${C("pendiente")} de la recta?`)}`,
    { kind: "number", value: m, unit: "", show: String(m) },
    { expr: `(${y2}-${y1})/(${x2}-${x1})` },
    ["Two points on a line are given.", "Se dan dos puntos de una recta."],
    [
      "Slope is the change in y divided by the change in x. Subtract the coordinates in the same order.",
      "La pendiente es el cambio en y dividido entre el cambio en x. Resta las coordenadas en el mismo orden.",
    ],
    "grid",
  );
}

// ---- exponents and scientific notation
/** A quantity that doubles or triples at each step. P: { base: 2 | 3 } */
function doubling(r, P = {}) {
  const base = P.base ?? 2;
  const a = r.int(2, 6);
  const n = base === 3 ? r.int(2, 4) : r.int(3, 7);
  const f = base === 3 ? "club" : r.pick(["dish", "video"]);
  const t = {
    dish: [
      `A petri dish starts with ${N(a)} ${U("bacteria")}. The number ${C("doubles")} every hour. ${Q(`How many bacteria are in the dish after ${N(n)} ${U("hours")}?`)}`,
      `Una caja de Petri empieza con ${N(a)} ${U("bacterias")}. El número se ${C("duplica")} cada hora. ${Q(`¿Cuántas bacterias hay en la caja después de ${N(n)} ${U("horas")}?`)}`,
      { en: "bacteria", es: "bacterias" },
    ],
    video: [
      `A video has ${N(a)} ${U("views")} on the first day. The number of views ${C("doubles")} each day. ${Q(`How many views does the video have after ${N(n)} more ${U("days")}?`)}`,
      `Un video tiene ${N(a)} ${U("vistas")} el primer día. El número de vistas se ${C("duplica")} cada día. ${Q(`¿Cuántas vistas tiene el video después de ${N(n)} ${U("días")} más?`)}`,
      { en: "views", es: "vistas" },
    ],
    club: [
      `A club starts with ${N(a)} ${U("members")}. The number of members ${C("triples")} each month. ${Q(`How many members does the club have after ${N(n)} ${U("months")}?`)}`,
      `Un club empieza con ${N(a)} ${U("miembros")}. El número de miembros se ${C("triplica")} cada mes. ${Q(`¿Cuántos miembros tiene el club después de ${N(n)} ${U("meses")}?`)}`,
      { en: "members", es: "miembros" },
    ],
  }[f];
  return S(
    t[0],
    t[1],
    ans(a * base ** n, t[2]),
    { expr: `${a}*${base}^${n}` },
    [
      "A starting amount is multiplied by the same number again and again.",
      "Una cantidad inicial se multiplica por el mismo número una y otra vez.",
    ],
    [
      "Multiply the start by the same number once for each step. Use an exponent to count the steps.",
      "Multiplica el inicio por el mismo número una vez en cada paso. Usa un exponente para contar los pasos.",
    ],
    "table",
    { constants: [base] },
  );
}
/** Scientific notation to standard form, with a positive or a negative power of 10. */
function sciToStd(r) {
  const m10 = r.pick([12, 15, 23, 25, 34, 45, 48, 56, 65, 72, 85, 91]);
  const m = (m10 / 10).toFixed(1);
  const neg = r.chance(0.4);
  const n = neg ? r.int(2, 4) : r.int(2, 5);
  const sci = N(`${m} × 10${neg ? "⁻" : ""}${sup(n)}`);
  const q = (en, es) => [`${Q(en)}`, `${Q(es)}`];
  const f = neg ? r.pick(["sand", "fiber"]) : r.pick(["stadium", "town"]);
  const t = {
    stadium: [
      `A stadium has about ${sci} ${U("seats")}.`,
      `Un estadio tiene unos ${sci} ${U("asientos")}.`,
      ...q(
        `What is that number of seats written in ${C("standard form")}?`,
        `¿Cuál es ese número de asientos escrito en ${C("forma estándar")}?`,
      ),
      { en: "seats", es: "asientos" },
    ],
    town: [
      `A town has about ${sci} ${U("people")}.`,
      `Un pueblo tiene unas ${sci} ${U("personas")}.`,
      ...q(
        `What is that number of people written in ${C("standard form")}?`,
        `¿Cuál es ese número de personas escrito en ${C("forma estándar")}?`,
      ),
      { en: "people", es: "personas" },
    ],
    sand: [
      `A grain of sand is about ${sci} ${U("centimeters")} wide.`,
      `Un grano de arena mide unos ${sci} ${U("centímetros")} de ancho.`,
      ...q(
        `What is that width written in ${C("standard form")}?`,
        `¿Cuál es ese ancho escrito en ${C("forma estándar")}?`,
      ),
      pl(CM),
    ],
    fiber: [
      `A cotton fiber is about ${sci} ${U("meters")} thick.`,
      `Una fibra de algodón mide unos ${sci} ${U("metros")} de grosor.`,
      ...q(
        `What is that thickness written in ${C("standard form")}?`,
        `¿Cuál es ese grosor escrito en ${C("forma estándar")}?`,
      ),
      { en: "meters", es: "metros" },
    ],
  }[f];
  const value = neg ? fr(m10, 10 ** (1 + n)) : fr(m10 * 10 ** (n - 1));
  return S(
    `${t[0]} ${t[2]}`,
    `${t[1]} ${t[3]}`,
    ans(value, t[4]),
    { expr: neg ? `${m}*10^-${n}` : `${m}*10^${n}` },
    [
      "A very large or very small measurement is written in scientific notation.",
      "Una medida muy grande o muy pequeña se escribe en notación científica.",
    ],
    [
      neg
        ? "A negative power of 10 moves the decimal point to the left. Move it as many places as the exponent says."
        : "A positive power of 10 moves the decimal point to the right. Move it as many places as the exponent says.",
      neg
        ? "Una potencia negativa de 10 mueve el punto decimal a la izquierda. Muévelo tantos lugares como dice el exponente."
        : "Una potencia positiva de 10 mueve el punto decimal a la derecha. Muévelo tantos lugares como dice el exponente.",
    ],
    "sketch",
    { constants: [10, n] },
  );
}
/** Product or quotient of powers with the same base: the exponent of the result. */
function powerProduct(r) {
  const b = r.pick([2, 3, 5, 10]);
  const quot = r.chance(0.4);
  const n = r.int(2, 3);
  const m = quot ? n + r.int(1, 4) : r.int(2, 5);
  const pw = (e) => N(`${b}${sup(e)}`);
  return S(
    quot
      ? `A warehouse has ${pw(m)} ${U("boxes")}. ${C("Each")} shelf holds ${pw(n)} boxes. The number of full shelves can be written as one power of ${N(b)}. ${Q("What is the exponent of that power?")}`
      : `A crate holds ${pw(m)} ${U("marbles")}. A truck carries ${pw(n)} ${U("crates")}. The ${C("total")} number of marbles can be written as one power of ${N(b)}. ${Q("What is the exponent of that power?")}`,
    quot
      ? `Un almacén tiene ${pw(m)} ${U("cajas")}. ${C("Cada")} estante guarda ${pw(n)} cajas. El número de estantes llenos se puede escribir como una sola potencia de ${N(b)}. ${Q("¿Cuál es el exponente de esa potencia?")}`
      : `Una caja contiene ${pw(m)} ${U("canicas")}. Un camión lleva ${pw(n)} ${U("cajas")}. El ${C("total")} de canicas se puede escribir como una sola potencia de ${N(b)}. ${Q("¿Cuál es el exponente de esa potencia?")}`,
    { kind: "number", value: quot ? m - n : m + n, unit: "", show: String(quot ? m - n : m + n) },
    { expr: quot ? `${m}-${n}` : `${m}+${n}` },
    [
      "Two amounts are written as powers of the same base.",
      "Dos cantidades se escriben como potencias de la misma base.",
    ],
    [
      quot
        ? "Dividing powers with the same base: keep the base and subtract the exponents."
        : "Multiplying powers with the same base: keep the base and add the exponents.",
      quot
        ? "Al dividir potencias de la misma base: conserva la base y resta los exponentes."
        : "Al multiplicar potencias de la misma base: conserva la base y suma los exponentes.",
    ],
    "sketch",
    { constants: [m, n] },
  );
}

// ---- irrational numbers and square roots
/** Side of a square from its area, or edge of a cube from its volume. P: { cube } */
function root(r, P = {}) {
  if (P.cube) {
    const s = r.int(2, 9);
    const tank = r.chance(0.5);
    return S(
      tank
        ? `A cube-shaped tank has a ${C("volume")} of ${N(s ** 3)} ${U("cubic meters")}. ${Q("How long is each edge of the tank?")}`
        : `A cube-shaped box has a ${C("volume")} of ${N(s ** 3)} ${U("cubic centimeters")}. ${Q("How long is each edge of the box?")}`,
      tank
        ? `Un tanque con forma de cubo tiene un ${C("volumen")} de ${N(s ** 3)} ${U("metros cúbicos")}. ${Q("¿Cuánto mide cada arista del tanque?")}`
        : `Una caja con forma de cubo tiene un ${C("volumen")} de ${N(s ** 3)} ${U("centímetros cúbicos")}. ${Q("¿Cuánto mide cada arista de la caja?")}`,
      ans(s, tank ? { en: "meters", es: "metros" } : pl(CM)),
      { expr: `${s ** 3}`, power: 3 },
      [
        "A cube has the same length for every edge, and its volume is known.",
        "Un cubo tiene la misma longitud en cada arista y se conoce su volumen.",
      ],
      [
        "The volume is the edge times the edge times the edge. Find the number that multiplies by itself three times to make the volume.",
        "El volumen es la arista por la arista por la arista. Halla el número que multiplicado por sí mismo tres veces da el volumen.",
      ],
      "shape",
    );
  }
  const s = r.int(3, 15);
  const f = r.pick([
    ["garden", "jardín", "Un jardín cuadrado", "A square garden", "meters", "metros"],
    ["patio", "patio", "Un patio cuadrado", "A square patio", "feet", "pies"],
  ]);
  return S(
    `${f[3]} has an ${C("area")} of ${N(s * s)} ${U(`square ${f[4]}`)}. ${Q(`How long is each side of the ${f[0]}?`)}`,
    `${f[2]} tiene un ${C("área")} de ${N(s * s)} ${U(f[4] === "feet" ? "pies cuadrados" : "metros cuadrados")}. ${Q(`¿Cuánto mide cada lado del ${f[1]}?`)}`,
    ans(s, { en: f[4], es: f[5] }),
    { expr: `${s * s}`, power: 2 },
    [
      "A square has four equal sides, and its area is known.",
      "Un cuadrado tiene cuatro lados iguales y se conoce su área.",
    ],
    [
      "The area is the side times the side. Find the number that multiplies by itself to make the area (the square root).",
      "El área es el lado por el lado. Halla el número que multiplicado por sí mismo da el área (la raíz cuadrada).",
    ],
    "shape",
  );
}
const NONSQ = Array.from({ length: 110 }, (_, i) => i + 10).filter((n) => {
  const s = Math.sqrt(n);
  return !Number.isInteger(s) && Math.abs((s % 1) - 0.5) > 0.07;
});
/** Whole-number estimate of a square root, as the side of a square. */
function nearestRoot(r) {
  const n = r.pick(NONSQ);
  const rug = r.chance(0.5);
  return S(
    rug
      ? `A square rug has an area of ${N(n)} ${U("square feet")}. ${Q(`About how long is each side, to the ${C("nearest")} whole foot?`)}`
      : `A square playground has an area of ${N(n)} ${U("square meters")}. ${Q(`About how long is each side, to the ${C("nearest")} whole meter?`)}`,
    rug
      ? `Una alfombra cuadrada tiene un área de ${N(n)} ${U("pies cuadrados")}. ${Q(`¿Aproximadamente cuánto mide cada lado, al pie entero más ${C("cercano")}?`)}`
      : `Un patio de recreo cuadrado tiene un área de ${N(n)} ${U("metros cuadrados")}. ${Q(`¿Aproximadamente cuánto mide cada lado, al metro entero más ${C("cercano")}?`)}`,
    ans(
      Math.round(Math.sqrt(n)),
      rug ? { en: "feet", es: "pies" } : { en: "meters", es: "metros" },
    ),
    { nearestSqrt: n },
    [
      "The side of a square is the square root of its area, but this area is not a perfect square.",
      "El lado de un cuadrado es la raíz cuadrada de su área, pero esta área no es un cuadrado perfecto.",
    ],
    [
      "Find the two perfect squares the area sits between. The square root is between their roots. Pick the whole number it is closer to.",
      "Halla los dos cuadrados perfectos entre los que está el área. La raíz cuadrada está entre sus raíces. Elige el número entero al que está más cerca.",
    ],
    "numberline",
  );
}
/** Is the side length of a square a rational number? Yes/No. */
function rationalYN(r) {
  const perfect = r.chance(0.5);
  const n = perfect ? r.int(4, 15) ** 2 : r.pick(NONSQ.filter((v) => v > 20));
  const s = Math.round(Math.sqrt(n));
  return S(
    `A square patio has an area of ${N(n)} ${U("square feet")}. The side length is the ${C("square root")} of the area. ${Q("Is the side length a rational number?")}`,
    `Un patio cuadrado tiene un área de ${N(n)} ${U("pies cuadrados")}. La longitud del lado es la ${C("raíz cuadrada")} del área. ${Q("¿Es la longitud del lado un número racional?")}`,
    YN(perfect),
    { truth: `${s}*${s}==${n}` },
    [
      "A square patio has a known area, and the side is the square root of that area.",
      "Un patio cuadrado tiene un área conocida y el lado es la raíz cuadrada de esa área.",
    ],
    [
      "A square root of a whole number is rational only when the number is a perfect square. Check whether the area is one.",
      "La raíz cuadrada de un número entero es racional solo cuando el número es un cuadrado perfecto. Revisa si el área lo es.",
    ],
    "numberline",
  );
}

// ---- transformations (pair answers)
const SHIFT = [
  ["right", "a la derecha", 1],
  ["left", "a la izquierda", -1],
];
const LIFT = [
  ["up", "hacia arriba", 1],
  ["down", "hacia abajo", -1],
];
const gridPlan = (en, es) => [en, es];
/** Translate a point right or left and up or down. */
function translate(r) {
  const [A] = names(r, 1);
  const [x, y] = [r.int(-4, 6), r.int(-4, 6)];
  const [a, b] = [r.int(1, 7), r.int(1, 7)];
  const h = r.pick(SHIFT);
  const v = r.pick(LIFT);
  return S(
    `Point P is at ${pt(x, y)} on a coordinate grid. ${A} slides it ${N(a)} units ${C(h[0])} and ${N(b)} units ${C(v[0])}. ${Q("What are the new coordinates of P?")}`,
    `El punto P está en ${pt(x, y)} en una cuadrícula de coordenadas. ${A} lo desliza ${N(a)} unidades ${C(h[1])} y ${N(b)} unidades ${C(v[1])}. ${Q("¿Cuáles son las nuevas coordenadas de P?")}`,
    { kind: "pair", value: [x + h[2] * a, y + v[2] * b] },
    { pair: [`${x}${h[2] > 0 ? "+" : "-"}${a}`, `${y}${v[2] > 0 ? "+" : "-"}${b}`] },
    gridPlan(
      "A point slides across a coordinate grid without turning.",
      "Un punto se desliza por una cuadrícula de coordenadas sin girar.",
    ),
    [
      "Moving right or left changes the x-coordinate. Moving up or down changes the y-coordinate.",
      "Moverse a la derecha o a la izquierda cambia la coordenada x. Moverse hacia arriba o hacia abajo cambia la coordenada y.",
    ],
    "grid",
  );
}
/** Reflect a point across the x-axis or the y-axis. */
function reflect(r) {
  const [A] = names(r, 1);
  const x = r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
  const y = r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
  const ax = r.chance(0.5) ? "x" : "y";
  return S(
    `Point P is at ${pt(x, y)}. ${A} ${C("reflects")} P across the ${ax}-axis. ${Q("What are the coordinates of the image of P?")}`,
    `El punto P está en ${pt(x, y)}. ${A} ${C("refleja")} P respecto del eje ${ax}. ${Q("¿Cuáles son las coordenadas de la imagen de P?")}`,
    { kind: "pair", value: ax === "x" ? [x, -y] : [-x, y] },
    { pair: ax === "x" ? [`${x}`, `0-(${y})`] : [`0-(${x})`, `${y}`] },
    gridPlan(
      "A point is flipped over an axis. The image is where the point lands.",
      "Un punto se voltea sobre un eje. La imagen es donde cae el punto.",
    ),
    ax === "x"
      ? [
          "Reflecting across the x-axis keeps x the same and changes the sign of y.",
          "Reflejar respecto del eje x mantiene x igual y cambia el signo de y.",
        ]
      : [
          "Reflecting across the y-axis keeps y the same and changes the sign of x.",
          "Reflejar respecto del eje y mantiene y igual y cambia el signo de x.",
        ],
    "grid",
  );
}
/** Dilate a point from the origin by a whole or half scale factor. */
function dilate(r) {
  const [A] = names(r, 1);
  const half = r.chance(0.35);
  const k = half ? "1/2" : r.int(2, 4);
  const [x, y] = half ? [2 * r.int(-4, 5), 2 * r.int(-4, 5)] : [r.int(-4, 5), r.int(-4, 5)];
  return S(
    `Point P is at ${pt(x, y)}. ${A} ${C("dilates")} P from the origin with a scale factor of ${N(k)}. ${Q("What are the coordinates of the new point?")}`,
    `El punto P está en ${pt(x, y)}. ${A} ${C("dilata")} P desde el origen con un factor de escala de ${N(k)}. ${Q("¿Cuáles son las coordenadas del nuevo punto?")}`,
    { kind: "pair", value: half ? [x / 2, y / 2] : [x * k, y * k] },
    { pair: [`${x}*${k}`, `${y}*${k}`] },
    gridPlan(
      "A point is stretched or shrunk from the origin.",
      "Un punto se estira o se encoge desde el origen.",
    ),
    [
      "A dilation from the origin multiplies both coordinates by the scale factor.",
      "Una dilatación desde el origen multiplica las dos coordenadas por el factor de escala.",
    ],
    "grid",
  );
}
/** Rotate a point about the origin by 90 or 180 degrees. */
function rotate(r) {
  const [A] = names(r, 1);
  const x = r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
  const y = r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
  const mode = r.pick(["ccw", "cw", "half"]);
  const dirEn = { ccw: "counterclockwise", cw: "clockwise", half: "" }[mode];
  const dirEs = {
    ccw: "en sentido contrario a las agujas del reloj",
    cw: "en el sentido de las agujas del reloj",
    half: "",
  }[mode];
  const deg = mode === "half" ? 180 : 90;
  return S(
    `Point P is at ${pt(x, y)}. ${A} ${C("rotates")} P ${N(deg)} degrees ${dirEn ? C(dirEn) : "in either direction"} about the origin. ${Q("What are the coordinates of the new point?")}`,
    `El punto P está en ${pt(x, y)}. ${A} ${C("gira")} P ${N(deg)} grados ${dirEs ? C(dirEs) : "en cualquier sentido"} alrededor del origen. ${Q("¿Cuáles son las coordenadas del nuevo punto?")}`,
    { kind: "pair", value: mode === "ccw" ? [-y, x] : mode === "cw" ? [y, -x] : [-x, -y] },
    {
      pair:
        mode === "ccw"
          ? [`0-(${y})`, `${x}`]
          : mode === "cw"
            ? [`${y}`, `0-(${x})`]
            : [`0-(${x})`, `0-(${y})`],
    },
    gridPlan(
      "A point turns around the origin by a quarter turn or a half turn.",
      "Un punto gira alrededor del origen un cuarto de vuelta o media vuelta.",
    ),
    [
      mode === "ccw"
        ? "A quarter turn counterclockwise sends (x, y) to (−y, x)."
        : mode === "cw"
          ? "A quarter turn clockwise sends (x, y) to (y, −x)."
          : "A half turn sends (x, y) to (−x, −y).",
      mode === "ccw"
        ? "Un cuarto de vuelta en sentido contrario a las agujas del reloj lleva (x, y) a (−y, x)."
        : mode === "cw"
          ? "Un cuarto de vuelta en el sentido de las agujas del reloj lleva (x, y) a (y, −x)."
          : "Media vuelta lleva (x, y) a (−x, −y).",
    ],
    "grid",
  );
}

// ---- congruence and similarity
/** Similar triangles from shadows. */
function shadowSimilar(r) {
  const [p, q] = r.pick([
    [3, 2],
    [4, 3],
    [5, 4],
    [2, 1],
    [3, 1],
    [5, 2],
    [6, 5],
  ]);
  const t = r.int(1, 3);
  const [h1, s1] = [p * t, q * t];
  const s2 = q * r.int(3, 9);
  const post = r.chance(0.5);
  return S(
    post
      ? `A post that is ${N(h1)} ${U("feet")} tall casts a shadow ${N(s1)} feet long. ${C("At the same time")}, a tree casts a shadow ${N(s2)} feet long. ${Q("How tall is the tree?")}`
      : `A student who is ${N(h1)} ${U("feet")} tall casts a shadow ${N(s1)} feet long. ${C("At the same time")}, a flagpole casts a shadow ${N(s2)} feet long. ${Q("How tall is the flagpole?")}`,
    post
      ? `Un poste de ${N(h1)} ${U("pies")} de altura proyecta una sombra de ${N(s1)} pies. ${C("A la misma hora")}, un árbol proyecta una sombra de ${N(s2)} pies. ${Q("¿Qué altura tiene el árbol?")}`
      : `Un estudiante que mide ${N(h1)} ${U("pies")} proyecta una sombra de ${N(s1)} pies. ${C("A la misma hora")}, un asta de bandera proyecta una sombra de ${N(s2)} pies. ${Q("¿Qué altura tiene el asta de bandera?")}`,
    ans((h1 * s2) / s1, pl(FT)),
    { expr: `${h1}*${s2}/${s1}` },
    [
      "An object and its shadow, and a second object and its shadow, make similar triangles at the same time of day.",
      "Un objeto y su sombra, y un segundo objeto y su sombra, forman triángulos semejantes a la misma hora.",
    ],
    [
      "Similar triangles have equal ratios. Set height over shadow for one equal to height over shadow for the other and solve.",
      "Los triángulos semejantes tienen razones iguales. Iguala altura sobre sombra de uno con altura sobre sombra del otro y resuelve.",
    ],
    "sketch",
  );
}
/** A missing side of a similar figure. */
function similarSide(r) {
  const w1 = r.int(2, 6);
  const k = r.int(2, 4);
  const h1 = r.int(3, 9);
  const photo = r.chance(0.5);
  return S(
    photo
      ? `A photo is ${N(w1)} ${U("inches")} wide and ${N(h1)} inches tall. It is enlarged to a ${C("similar")} photo that is ${N(w1 * k)} inches wide. ${Q("How many inches tall is the enlarged photo?")}`
      : `A small triangle has a shortest side of ${N(w1)} ${U("centimeters")} and a longest side of ${N(h1)} centimeters. A ${C("similar")} triangle has a shortest side of ${N(w1 * k)} centimeters. ${Q("How many centimeters long is its longest side?")}`,
    photo
      ? `Una foto mide ${N(w1)} ${U("pulgadas")} de ancho y ${N(h1)} pulgadas de alto. Se agranda a una foto ${C("semejante")} de ${N(w1 * k)} pulgadas de ancho. ${Q("¿Cuántas pulgadas de alto mide la foto agrandada?")}`
      : `Un triángulo pequeño tiene un lado más corto de ${N(w1)} ${U("centímetros")} y un lado más largo de ${N(h1)} centímetros. Un triángulo ${C("semejante")} tiene un lado más corto de ${N(w1 * k)} centímetros. ${Q("¿Cuántos centímetros mide su lado más largo?")}`,
    ans(h1 * k, photo ? pl(IN) : pl(CM)),
    { expr: `${h1}*${w1 * k}/${w1}` },
    [
      "Two similar figures have matching sides in the same ratio.",
      "Dos figuras semejantes tienen lados correspondientes en la misma razón.",
    ],
    [
      "Find the scale factor by comparing the matching sides you know. Multiply the other side by it.",
      "Halla el factor de escala comparando los lados correspondientes que conoces. Multiplica el otro lado por ese factor.",
    ],
    "shape",
  );
}
/** The missing angle of a triangle. P: { mode: "two" | "iso" } */
function angleSum(r, P = {}) {
  if (P.mode === "iso") {
    const base = r.int(25, 80);
    const t = 180 - 2 * base;
    return S(
      `A triangular flag is isosceles. The top angle measures ${N(t)} ${U("degrees")}. The two base angles are ${C("equal")}. ${Q("What is the measure of each base angle?")}`,
      `Una bandera triangular es isósceles. El ángulo superior mide ${N(t)} ${U("grados")}. Los dos ángulos de la base son ${C("iguales")}. ${Q("¿Cuánto mide cada ángulo de la base?")}`,
      ans(base, { en: "degrees", es: "grados" }),
      { expr: `(180-${t})/2` },
      [
        "An isosceles triangle has two equal base angles.",
        "Un triángulo isósceles tiene dos ángulos iguales en la base.",
      ],
      [
        "The three angles of a triangle add to 180 degrees. Subtract the top angle, then split what is left into two equal parts.",
        "Los tres ángulos de un triángulo suman 180 grados. Resta el ángulo superior y reparte lo que queda en dos partes iguales.",
      ],
      "shape",
      { constants: [180, 2] },
    );
  }
  const a = r.int(30, 80);
  const b = r.int(30, 80);
  const sail = r.chance(0.5);
  return S(
    `${sail ? "A triangular sail" : "A triangular garden"} has two ${C("angles")} that measure ${N(a)} ${U("degrees")} and ${N(b)} degrees. ${Q(`What is the measure of the ${C("third")} angle?`)}`,
    `${sail ? "Una vela triangular" : "Un jardín triangular"} tiene dos ${C("ángulos")} que miden ${N(a)} ${U("grados")} y ${N(b)} grados. ${Q(`¿Cuánto mide el ${C("tercer")} ángulo?`)}`,
    ans(180 - a - b, { en: "degrees", es: "grados" }),
    { expr: `180-${a}-${b}` },
    ["Two angles of a triangle are known.", "Se conocen dos ángulos de un triángulo."],
    [
      "The three angles of a triangle add to 180 degrees. Subtract the two known angles from 180.",
      "Los tres ángulos de un triángulo suman 180 grados. Resta los dos ángulos conocidos de 180.",
    ],
    "shape",
    { constants: [180] },
  );
}

// ---- Pythagorean theorem
const TRIPLES = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
  [9, 40, 41],
];
const triple = (r) => {
  const t = r.pick(TRIPLES);
  const k = t[2] <= 20 ? r.int(1, 3) : 1;
  return t.map((v) => v * k);
};
/** A ladder against a wall: a leg from the hypotenuse and the other leg. */
function ladder(r) {
  const [a, b, c] = triple(r);
  const [foot, high] = r.chance(0.5) ? [a, b] : [b, a];
  return S(
    `A ${N(c)} ${U("foot")} ladder ${C("leans against")} a wall. The bottom of the ladder is ${N(foot)} feet from the wall. ${Q("How high up the wall does the ladder reach?")}`,
    `Una escalera de ${N(c)} ${U("pies")} ${C("se apoya en")} una pared. La base de la escalera está a ${N(foot)} pies de la pared. ${Q("¿A qué altura de la pared llega la escalera?")}`,
    ans(high, pl(FT)),
    { expr: `${c}^2-${foot}^2`, power: 2 },
    [
      "A ladder, the wall and the ground make a right triangle. The ladder is the longest side.",
      "Una escalera, la pared y el suelo forman un triángulo rectángulo. La escalera es el lado más largo.",
    ],
    [
      "Use the Pythagorean theorem: the legs squared add to the longest side squared. Subtract the known leg squared from the ladder squared.",
      "Usa el teorema de Pitágoras: los catetos al cuadrado suman el lado más largo al cuadrado. Resta el cateto conocido al cuadrado del cuadrado de la escalera.",
    ],
    "shape",
    { constants: [2] },
  );
}
/** The diagonal of a rectangle: a screen, a field, or the straight path across a park. P: { frame } */
function diagonal(r, P = {}) {
  const [a, b, c] = triple(r);
  const f = P.frame ?? r.pick(["tv", "field"]);
  const t = {
    tv: [
      `A TV screen is ${N(a)} ${U("inches")} wide and ${N(b)} inches tall. ${Q(`How long is the ${C("diagonal")} of the screen?`)}`,
      `La pantalla de un televisor mide ${N(a)} ${U("pulgadas")} de ancho y ${N(b)} pulgadas de alto. ${Q(`¿Cuánto mide la ${C("diagonal")} de la pantalla?`)}`,
      pl(IN),
    ],
    field: [
      `A rectangular field is ${N(a)} ${U("meters")} long and ${N(b)} meters wide. ${Q(`How long is the ${C("diagonal")} of the field?`)}`,
      `Un campo rectangular mide ${N(a)} ${U("metros")} de largo y ${N(b)} metros de ancho. ${Q(`¿Cuánto mide la ${C("diagonal")} del campo?`)}`,
      pl(u("meter", "meters", "metro", "metros")),
    ],
    path: [
      `Mei walks ${N(a)} ${U("meters")} east and then ${N(b)} meters north along the edges of a park. A path cuts straight across from the start to the end. ${Q(`How many meters long is the ${C("straight")} path?`)}`,
      `Mei camina ${N(a)} ${U("metros")} hacia el este y luego ${N(b)} metros hacia el norte por los bordes de un parque. Un sendero cruza en línea recta del inicio al final. ${Q(`¿Cuántos metros mide el sendero ${C("recto")}?`)}`,
      pl(u("meter", "meters", "metro", "metros")),
    ],
  }[f];
  void c;
  return S(
    t[0],
    t[1],
    ans(c, t[2]),
    { expr: `${a}^2+${b}^2`, power: 2 },
    [
      "The two sides meet at a right angle, so the diagonal is the longest side of a right triangle.",
      "Los dos lados forman un ángulo recto, así que la diagonal es el lado más largo de un triángulo rectángulo.",
    ],
    [
      "Use the Pythagorean theorem: add the squares of the two legs. The diagonal is the number that, squared, makes that sum.",
      "Usa el teorema de Pitágoras: suma los cuadrados de los dos catetos. La diagonal es el número que al elevarse al cuadrado da esa suma.",
    ],
    "shape",
    { constants: [2] },
  );
}
/** Is a triangle a right triangle? Yes/No. */
function rightYN(r) {
  const [a, b, c0] = triple(r);
  const yes = r.chance(0.5);
  const c = yes ? c0 : c0 + r.pick([-1, 1]);
  const sides = r.shuffle([a, b, c]);
  return S(
    `A triangle has sides of ${N(sides[0])}, ${N(sides[1])} and ${N(sides[2])} ${U("centimeters")}. ${Q(`Is it a ${C("right")} triangle?`)}`,
    `Un triángulo tiene lados de ${N(sides[0])}, ${N(sides[1])} y ${N(sides[2])} ${U("centímetros")}. ${Q(`¿Es un triángulo ${C("rectángulo")}?`)}`,
    YN(yes),
    { truth: `${a}^2+${b}^2==${c}^2` },
    [
      "Three side lengths are given, and we want to know if they make a right triangle.",
      "Se dan tres longitudes de lados y queremos saber si forman un triángulo rectángulo.",
    ],
    [
      "Square the two shorter sides and add them. A right triangle has that sum equal to the longest side squared.",
      "Eleva al cuadrado los dos lados más cortos y súmalos. Un triángulo rectángulo tiene esa suma igual al cuadrado del lado más largo.",
    ],
    "shape",
  );
}

// ---- scatter plots
const mean = (xs) => xs.reduce((t, v) => t + v, 0) / xs.length;
const corr = (pts) => {
  const mx = mean(pts.map((p) => p[0]));
  const my = mean(pts.map((p) => p[1]));
  const cov = pts.reduce((t, p) => t + (p[0] - mx) * (p[1] - my), 0);
  const sx = pts.reduce((t, p) => t + (p[0] - mx) ** 2, 0);
  const sy = pts.reduce((t, p) => t + (p[1] - my) ** 2, 0);
  return cov / Math.sqrt(sx * sy);
};
const TF = [
  {
    x: ["hours of practice", "horas de práctica"],
    y: ["free throws made", "tiros libres anotados"],
  },
  {
    x: ["hours of sleep", "horas de sueño"],
    y: ["minutes to finish a puzzle", "minutos para terminar un rompecabezas"],
  },
  {
    x: ["shoe size", "talla de zapato"],
    y: ["score on a math quiz", "puntos en una prueba de matemáticas"],
  },
  {
    x: ["outdoor temperature", "temperatura exterior"],
    y: ["cups of hot chocolate sold", "tazas de chocolate caliente vendidas"],
  },
];
/** What kind of association do the pairs show? Choice: positive, negative, none. */
function trendChoice(r) {
  const kind = r.pick(["pos", "neg", "none"]);
  const f = r.pick(TF);
  let pts = [];
  for (let tries = 0; tries < 400; tries++) {
    const a = r.int(20, 50);
    const b = r.int(4, 9);
    pts = Array.from({ length: 7 }, (_, i) => [
      i + 1,
      kind === "none"
        ? r.int(20, 80)
        : kind === "pos"
          ? a + b * (i + 1) + r.int(-5, 5)
          : a + b * 8 - b * (i + 1) + r.int(-5, 5),
    ]);
    const c = corr(pts);
    if (
      (kind === "pos" && c >= 0.85) ||
      (kind === "neg" && c <= -0.85) ||
      (kind === "none" && Math.abs(c) < 0.25)
    )
      break;
  }
  const list = pts.map((p) => `(${N(p[0])}, ${N(p[1])})`).join(", ");
  return S(
    `A class collects pairs of data in the form (${f.x[0]}, ${f.y[0]}): ${list}. ${Q(`Which kind of ${C("association")} does a scatter plot of these pairs show?`)}`,
    `Una clase reúne pares de datos en la forma (${f.x[1]}, ${f.y[1]}): ${list}. ${Q(`¿Qué tipo de ${C("asociación")} muestra un diagrama de dispersión de estos pares?`)}`,
    {
      kind: "choice",
      options: [
        { en: "Positive association", es: "Asociación positiva" },
        { en: "Negative association", es: "Asociación negativa" },
        { en: "No association", es: "Sin asociación" },
      ],
      index: ["pos", "neg", "none"].indexOf(kind),
    },
    { trend: pts },
    [
      "Pairs of data are given, and we look at how the second value changes as the first value grows.",
      "Se dan pares de datos y miramos cómo cambia el segundo valor cuando crece el primero.",
    ],
    [
      "Picture the points on a graph. If they rise from left to right the association is positive. If they fall it is negative. If there is no pattern there is no association.",
      "Imagina los puntos en una gráfica. Si suben de izquierda a derecha, la asociación es positiva. Si bajan, es negativa. Si no hay patrón, no hay asociación.",
    ],
    "graph",
    { noExtra: true },
  );
}
const LF = [
  {
    line: (m, b) => [
      `The ${C("line of best fit")} for a class's data is y = ${N(m)}x + ${N(b)}, where x is the number of ${U("hours")} studied and y is the quiz score in ${U("points")}.`,
      `La ${C("recta de mejor ajuste")} de los datos de una clase es y = ${N(m)}x + ${N(b)}, donde x es el número de ${U("horas")} de estudio y y es la puntuación de la prueba en ${U("puntos")}.`,
    ],
    fx: (A, x) => [`${A} studies for ${N(x)} hours.`, `${A} estudia durante ${N(x)} horas.`],
    qy: (A) => [
      `What score does the line predict for ${A}?`,
      `¿Qué puntuación predice la recta para ${A}?`,
    ],
    yu: PT,
    fy: (A, y) => [`${A} wants a score of ${N(y)} points.`, `${A} quiere obtener ${N(y)} puntos.`],
    qx: (A) => [
      `How many hours should ${A} study, according to the line?`,
      `¿Cuántas horas debería estudiar ${A}, según la recta?`,
    ],
    xu: HR,
    act: (A, x, t) => [
      `${A} studied ${N(x)} hours and scored ${N(t)} points.`,
      `${A} estudió ${N(x)} horas y obtuvo ${N(t)} puntos.`,
    ],
    qr: (A, up) => [
      `How many points ${up ? C("above") : C("below")} the line's prediction is ${A}'s score?`,
      `¿Cuántos puntos ${up ? C("por encima") : C("por debajo")} de lo que predice la recta es la puntuación de ${A}?`,
    ],
  },
  {
    line: (m, b) => [
      `The ${C("line of best fit")} for a plant's growth is y = ${N(m)}x + ${N(b)}, where x is the number of ${U("days")} since planting and y is the height in ${U("centimeters")}.`,
      `La ${C("recta de mejor ajuste")} del crecimiento de una planta es y = ${N(m)}x + ${N(b)}, donde x es el número de ${U("días")} desde la siembra y y es la altura en ${U("centímetros")}.`,
    ],
    fx: (_A, x) => [
      `A plant has grown for ${N(x)} days.`,
      `Una planta ha crecido durante ${N(x)} días.`,
    ],
    qy: () => [
      "What height does the line predict for the plant?",
      "¿Qué altura predice la recta para la planta?",
    ],
    yu: CM,
    fy: (_A, y) => [`A plant is ${N(y)} centimeters tall.`, `Una planta mide ${N(y)} centímetros.`],
    qx: () => [
      "How many days has the plant grown, according to the line?",
      "¿Cuántos días ha crecido la planta, según la recta?",
    ],
    xu: DAY,
    act: (_A, x, t) => [
      `A plant was ${N(t)} centimeters tall after ${N(x)} days.`,
      `Una planta medía ${N(t)} centímetros después de ${N(x)} días.`,
    ],
    qr: (_A, up) => [
      `How many centimeters ${up ? C("above") : C("below")} the line's prediction is the plant's height?`,
      `¿Cuántos centímetros ${up ? C("por encima") : C("por debajo")} de lo que predice la recta es la altura de la planta?`,
    ],
  },
];
/** Predict y from x (mode "y") or x from y (mode "x") using the line of best fit. */
function predictLine(r, P = {}) {
  const [A] = names(r, 1);
  const f = r.pick(LF);
  const b = r.int(5, 40);
  const planWork = [
    "The line gives a rule that links x and y.",
    "La recta da una regla que une x con y.",
  ];
  if (P.mode === "x") {
    const m = r.int(2, 6);
    const x = r.int(2, 12);
    const [l, fy, qx] = [f.line(m, b), f.fy(A, m * x + b), f.qx(A)];
    return S(
      `${l[0]} ${fy[0]} ${Q(qx[0])}`,
      `${l[1]} ${fy[1]} ${Q(qx[1])}`,
      ans(x, pl(f.xu)),
      { expr: `(${m * x + b}-${b})/${m}` },
      planWork,
      [
        "Put the known y in the equation. Subtract the number added to the x-term, then divide by the slope.",
        "Pon el valor conocido de y en la ecuación. Resta el número que se suma al término con x y luego divide entre la pendiente.",
      ],
      "graph",
    );
  }
  const m10 = r.pick([20, 30, 40, 50, 15, 25, 35]);
  const x = r.int(2, 9);
  const [l, fx, qy] = [f.line(m10 / 10, b), f.fx(A, x), f.qy(A)];
  return S(
    `${l[0]} ${fx[0]} ${Q(qy[0])}`,
    `${l[1]} ${fx[1]} ${Q(qy[1])}`,
    ans(fr(m10 * x + b * 10, 10), pl(f.yu)),
    { expr: `${m10 / 10}*${x}+${b}` },
    planWork,
    [
      "Put the known x in the equation: multiply by the slope, then add the number.",
      "Pon el valor conocido de x en la ecuación: multiplica por la pendiente y luego suma el número.",
    ],
    "graph",
  );
}
/** How far a data point is above or below the line's prediction. */
function residual(r) {
  const [A] = names(r, 1);
  const f = r.pick(LF);
  const m = r.int(2, 6);
  const b = r.int(5, 30);
  const x = r.int(2, 9);
  const d = r.int(2, 9);
  const up = r.chance(0.5);
  const pred = m * x + b;
  const act = up ? pred + d : pred - d;
  const [l, ac, qr] = [f.line(m, b), f.act(A, x, act), f.qr(A, up)];
  return S(
    `${l[0]} ${ac[0]} ${Q(qr[0])}`,
    `${l[1]} ${ac[1]} ${Q(qr[1])}`,
    ans(d, pl(f.yu)),
    { expr: up ? `${act}-(${m}*${x}+${b})` : `(${m}*${x}+${b})-${act}` },
    [
      "A real data point is compared with what the line predicts.",
      "Un dato real se compara con lo que predice la recta.",
    ],
    [
      "Use the line to find the predicted value. Then subtract the smaller value from the larger to find how far apart they are.",
      "Usa la recta para hallar el valor predicho. Luego resta el valor menor del mayor para hallar la distancia entre ambos.",
    ],
    "graph",
  );
}

// ---- mathematical modeling
/** A cost or a draining amount with a decimal rate. P: { mode: "cost" | "drain" } */
function costModel(r, P = {}) {
  if (P.mode === "drain") {
    const [a, r10, n] = [r.int(30, 60), r.pick([15, 25, 35, 5, 45]), r.int(4, 10)];
    return S(
      `A tank holds ${N(a)} ${U("liters")} of water. A pump removes ${N(r10 / 10)} liters ${C("each")} minute. ${Q(`How many liters are left after ${N(n)} ${U("minutes")}?`)}`,
      `Un tanque tiene ${N(a)} ${U("litros")} de agua. Una bomba saca ${N(r10 / 10)} litros ${C("cada")} minuto. ${Q(`¿Cuántos litros quedan después de ${N(n)} ${U("minutos")}?`)}`,
      ans(fr(a * 10 - r10 * n, 10), pl(LT)),
      { expr: `${a}-${r10 / 10}*${n}` },
      [
        "A tank loses the same amount of water each minute. The rate is a decimal.",
        "Un tanque pierde la misma cantidad de agua cada minuto. La razón es un decimal.",
      ],
      [
        "Write the model: start minus rate times minutes. Multiply the decimal rate by the minutes, then subtract from the start.",
        "Escribe el modelo: inicio menos razón por minutos. Multiplica la razón decimal por los minutos y réstala del inicio.",
      ],
      "graph",
    );
  }
  const truck = r.chance(0.5);
  const a = r.int(10, 40);
  const rc = r.pick([75, 50, 25, 125]);
  const n = 4 * r.int(3, 12);
  const rate = (rc / 100)
    .toString()
    .padEnd(4, "0")
    .slice(0, 4)
    .replace(/0+$/, "")
    .replace(/\.$/, "");
  return S(
    truck
      ? `A truck rental charges ${D(a)} plus ${D((rc / 100).toFixed(2))} ${C("per")} mile. ${Q(`What is the cost to drive ${N(n)} ${U("miles")}?`)}`
      : `A print shop charges a ${D(a)} setup fee plus ${D((rc / 100).toFixed(2))} ${C("per")} photo. ${Q(`What is the cost to print ${N(n)} ${U("photos")}?`)}`,
    truck
      ? `Una compañía de alquiler de camiones cobra ${D(a)} más ${D((rc / 100).toFixed(2))} ${C("por")} milla. ${Q(`¿Cuál es el costo de manejar ${N(n)} ${U("millas")}?`)}`
      : `Una imprenta cobra ${D(a)} de cargo inicial más ${D((rc / 100).toFixed(2))} ${C("por")} foto. ${Q(`¿Cuál es el costo de imprimir ${N(n)} ${U("fotos")}?`)}`,
    cash(a * 100 + rc * n),
    { expr: `${a}+${(rc / 100).toFixed(2)}*${n}` },
    [
      "A cost has a fixed charge plus a decimal price for each unit.",
      "Un costo tiene un cargo fijo más un precio decimal por cada unidad.",
    ],
    [
      "Write the model: fixed charge plus rate times the number of units. Multiply the decimal rate first, then add.",
      "Escribe el modelo: cargo fijo más razón por el número de unidades. Multiplica primero la razón decimal y luego suma.",
    ],
    "graph",
  );
  void rate;
}
/** Use a linear model C = r*n + f to find n for a budget. */
function solveModel(r) {
  const rr = r.int(4, 15);
  const f = r.int(50, 200);
  const n = r.int(10, 40);
  const bus = r.chance(0.5);
  return S(
    bus
      ? `A bus trip costs C = ${N(rr)}n + ${N(f)}, where n is the number of ${U("students")} and C is the cost in dollars. The ${C("budget")} is ${D(rr * n + f)}. ${Q("How many students can go?")}`
      : `A caterer's price is C = ${N(rr)}g + ${N(f)}, where g is the number of ${U("guests")} and C is the price in dollars. A family can ${C("spend")} ${D(rr * n + f)}. ${Q("How many guests can the family invite?")}`,
    bus
      ? `Un viaje en autobús cuesta C = ${N(rr)}n + ${N(f)}, donde n es el número de ${U("estudiantes")} y C es el costo en dólares. El ${C("presupuesto")} es de ${D(rr * n + f)}. ${Q("¿Cuántos estudiantes pueden ir?")}`
      : `El precio de un servicio de comida es C = ${N(rr)}g + ${N(f)}, donde g es el número de ${U("invitados")} y C es el precio en dólares. Una familia puede ${C("gastar")} ${D(rr * n + f)}. ${Q("¿Cuántos invitados puede invitar la familia?")}`,
    ans(n, bus ? { en: "students", es: "estudiantes" } : { en: "guests", es: "invitados" }),
    { expr: `(${rr * n + f}-${f})/${rr}` },
    [
      "A linear model links the cost to the number of people. The cost is known.",
      "Un modelo lineal une el costo con el número de personas. Se conoce el costo.",
    ],
    [
      "Put the known cost in the model for C. Subtract the fixed amount, then divide by the amount per person.",
      "Pon el costo conocido en el modelo en lugar de C. Resta la cantidad fija y luego divide entre la cantidad por persona.",
    ],
    "balance",
  );
}
/** Which of two linear cost models is cheaper for a given amount? Choice between two companies. */
function compareModels(r) {
  let a1;
  let a2;
  let b1;
  let b2;
  let n;
  do {
    [a1, a2] = [r.int(50, 150), r.int(50, 150)];
    [b1, b2] = [r.int(3, 9), r.int(3, 9)];
    n = r.int(10, 40);
  } while (a1 + b1 * n === a2 + b2 * n);
  const bus = r.chance(0.5);
  return S(
    bus
      ? `Company A charges ${D(a1)} plus ${D(b1)} ${C("per")} rider. Company B charges ${D(a2)} plus ${D(b2)} per rider. ${Q(`For ${N(n)} ${U("riders")}, which company costs ${C("less")}?`)}`
      : `Shop A rents a bike for ${D(a1)} plus ${D(b1)} ${C("per")} hour. Shop B rents a bike for ${D(a2)} plus ${D(b2)} per hour. ${Q(`For ${N(n)} ${U("hours")}, which shop costs ${C("less")}?`)}`,
    bus
      ? `La empresa A cobra ${D(a1)} más ${D(b1)} ${C("por")} pasajero. La empresa B cobra ${D(a2)} más ${D(b2)} por pasajero. ${Q(`¿Qué empresa cuesta ${C("menos")} para ${N(n)} ${U("pasajeros")}?`)}`
      : `La tienda A alquila una bicicleta por ${D(a1)} más ${D(b1)} ${C("por")} hora. La tienda B alquila una bicicleta por ${D(a2)} más ${D(b2)} por hora. ${Q(`¿Qué tienda cuesta ${C("menos")} para ${N(n)} ${U("horas")}?`)}`,
    {
      kind: "choice",
      options: bus
        ? [
            { en: "Company A", es: "Empresa A" },
            { en: "Company B", es: "Empresa B" },
          ]
        : [
            { en: "Shop A", es: "Tienda A" },
            { en: "Shop B", es: "Tienda B" },
          ],
      index: a1 + b1 * n < a2 + b2 * n ? 0 : 1,
    },
    { pick: { values: [`${a1}+${b1}*${n}`, `${a2}+${b2}*${n}`], rule: "min" } },
    [
      "Two companies charge a fixed amount plus an amount for each one.",
      "Dos empresas cobran una cantidad fija más una cantidad por cada uno.",
    ],
    [
      "Work out the total cost for each company at the number given, then compare the two totals.",
      "Calcula el costo total de cada empresa para el número dado y luego compara los dos totales.",
    ],
    "table",
  );
}

export const KINDS = {
  g78_rate: rate,
  g78_propTable: propTable,
  g78_kFromTable: kFromTable,
  g78_percentOf: percentOf,
  g78_percentChange: percentChange,
  g78_drops: drops,
  g78_debts: debts,
  g78_evenLoss: evenLoss,
  g78_twoStepEq: twoStepEq,
  g78_splitEq: splitEq,
  g78_threshold: threshold,
  g78_ineqYN: ineqYN,
  g78_scaleLength: scaleLength,
  g78_scaleArea: scaleArea,
  g78_circle: circle,
  g78_probSimple: probSimple,
  g78_probExpected: probExpected,
  g78_probComplement: probComplement,
  g78_predictPop: predictPop,
  g78_samplePercent: samplePercent,
  g78_betterSample: betterSample,
  g78_whichRate: whichRate,
  g78_valueFromEq: valueFromEq,
  g78_betterBuy: betterBuy,
  g78_successiveDiscount: successiveDiscount,
  g78_discountClaim: discountClaim,
  g78_equalCost: equalCost,
  g78_perimeterEq: perimeterEq,
  g78_couponGroup: couponGroup,
  g78_system2: system2,
  g78_sumDiff: sumDiff,
  g78_bundle: bundle,
  g78_ruleOutput: ruleOutput,
  g78_ruleFromTable: ruleFromTable,
  g78_isFunction: isFunction,
  g78_rateOfChange: rateOfChange,
  g78_rampSlope: rampSlope,
  g78_valueAtStart: valueAtStart,
  g78_slopePoints: slopePoints,
  g78_doubling: doubling,
  g78_sciToStd: sciToStd,
  g78_powerProduct: powerProduct,
  g78_root: root,
  g78_nearestRoot: nearestRoot,
  g78_rationalYN: rationalYN,
  g78_translate: translate,
  g78_reflect: reflect,
  g78_dilate: dilate,
  g78_rotate: rotate,
  g78_shadowSimilar: shadowSimilar,
  g78_similarSide: similarSide,
  g78_angleSum: angleSum,
  g78_ladder: ladder,
  g78_diagonal: diagonal,
  g78_rightYN: rightYN,
  g78_trendChoice: trendChoice,
  g78_predictLine: predictLine,
  g78_residual: residual,
  g78_costModel: costModel,
  g78_solveModel: solveModel,
  g78_compareModels: compareModels,
};

export const SKILLS = {
  "g7.proportional": [
    ["g78_rate", { mode: "unit" }],
    ["g78_rate", { mode: "scale" }],
    ["g78_propTable", {}],
    ["g78_kFromTable", {}],
  ],
  "g7.percentapps": [
    ["g78_percentOf", { mode: "sale" }],
    ["g78_percentOf", { mode: "tip" }],
    ["g78_percentOf", { mode: "tax" }],
    ["g78_percentChange", {}],
  ],
  "g7.rationalops": [
    ["g78_drops", {}],
    ["g78_debts", { mode: "total" }],
    ["g78_debts", { mode: "net" }],
    ["g78_evenLoss", {}],
  ],
  "g7.expreq": [
    ["g78_twoStepEq", { mode: "fee" }],
    ["g78_twoStepEq", { mode: "profit" }],
    ["g78_splitEq", {}],
  ],
  "g7.inequalities": [
    ["g78_threshold", { mode: "atLeast" }],
    ["g78_threshold", { mode: "atMost" }],
    ["g78_ineqYN", {}],
  ],
  "g7.scale": [
    ["g78_scaleLength", { mode: "map" }],
    ["g78_scaleLength", { mode: "draw" }],
    ["g78_scaleArea", { mode: "area" }],
    ["g78_scaleArea", { mode: "ratio" }],
  ],
  "g7.geometry": [
    ["g78_circle", { mode: "circ" }],
    ["g78_circle", { mode: "area" }],
    ["g78_circle", { mode: "wheel" }],
  ],
  "g7.probability": [
    ["g78_probSimple", {}],
    ["g78_probExpected", {}],
    ["g78_probComplement", {}],
    ["g78_probComplement", { frac: true }],
  ],
  "g7.sampling": [
    ["g78_predictPop", {}],
    ["g78_predictPop", { pct: true }],
    ["g78_samplePercent", {}],
    ["g78_betterSample", {}],
  ],
  "g7.representations": [
    ["g78_whichRate", {}],
    ["g78_kFromTable", {}],
    ["g78_valueFromEq", {}],
  ],
  "g7.arguments": [
    ["g78_betterBuy", {}],
    ["g78_propTable", { claim: true }],
    ["g78_successiveDiscount", {}],
    ["g78_discountClaim", {}],
  ],
  "g8.lineareq": [
    ["g78_equalCost", {}],
    ["g78_perimeterEq", { mode: "more" }],
    ["g78_perimeterEq", { mode: "times" }],
    ["g78_couponGroup", {}],
  ],
  "g8.systems": [
    ["g78_system2", { ctx: "tickets" }],
    ["g78_system2", { ctx: "coins" }],
    ["g78_system2", { ctx: "farm" }],
    ["g78_sumDiff", {}],
    ["g78_bundle", {}],
  ],
  "g8.functions": [
    ["g78_ruleOutput", { mode: "out" }],
    ["g78_ruleOutput", { mode: "in" }],
    ["g78_ruleFromTable", {}],
    ["g78_isFunction", {}],
  ],
  "g8.slope": [
    ["g78_rateOfChange", {}],
    ["g78_rampSlope", {}],
    ["g78_valueAtStart", {}],
    ["g78_slopePoints", {}],
  ],
  "g8.exponents": [
    ["g78_doubling", { base: 2 }],
    ["g78_doubling", { base: 3 }],
    ["g78_sciToStd", {}],
    ["g78_powerProduct", {}],
  ],
  "g8.irrational": [
    ["g78_root", {}],
    ["g78_root", { cube: true }],
    ["g78_nearestRoot", {}],
    ["g78_rationalYN", {}],
  ],
  "g8.transformations": [
    ["g78_translate", {}],
    ["g78_reflect", {}],
    ["g78_dilate", {}],
    ["g78_rotate", {}],
  ],
  "g8.congruence": [
    ["g78_shadowSimilar", {}],
    ["g78_similarSide", {}],
    ["g78_angleSum", { mode: "two" }],
    ["g78_angleSum", { mode: "iso" }],
  ],
  "g8.pythagorean": [
    ["g78_ladder", {}],
    ["g78_diagonal", { frame: "tv" }],
    ["g78_diagonal", { frame: "path" }],
    ["g78_rightYN", {}],
  ],
  "g8.scatter": [
    ["g78_trendChoice", {}],
    ["g78_predictLine", { mode: "y" }],
    ["g78_predictLine", { mode: "x" }],
    ["g78_residual", {}],
  ],
  "g8.modeling": [
    ["g78_costModel", { mode: "cost" }],
    ["g78_costModel", { mode: "drain" }],
    ["g78_solveModel", {}],
    ["g78_compareModels", {}],
  ],
};
