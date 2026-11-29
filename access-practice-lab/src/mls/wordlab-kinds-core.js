// Word Problem Lab: the shared problem structures (join, separate, part-whole, compare, equal groups, sharing, two steps).
// Grade files reuse them with params, e.g. ["join", { max: 20 }]. Each kind returns a spec (see wordlab-kit.js and wordlab.js).
import { BUYABLE, C, CONTAINERS, cap, cuantos, N, names, nouns, Q, U } from "./wordlab-kit.js";

const take = (r, lo, hi) => r.int(lo, hi);
const THING = (nn) => ({ en: nn.en.many, es: nn.es.many });
const JOIN = [
  ["gets", "recibe"],
  ["finds", "encuentra"],
  ["buys", "compra"],
  ["collects", "recoge"],
];
const LOSE = [
  ["gives away", "regala"],
  ["loses", "pierde"],
  ["sells", "vende"],
];
const many = (n, nn) =>
  n === 1 ? { en: nn.en.one, es: nn.es.one } : { en: nn.en.many, es: nn.es.many };

/** Put more with what you have. P: { max } */
export function join(r, P = {}) {
  const max = P.max ?? 20;
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const b = take(r, 2, Math.max(3, Math.floor(max / 3)));
  const a = take(r, 2, max - b);
  const [ve, vs] = r.pick(JOIN);
  return {
    en: `${A} has ${N(a)} ${U(many(a, nn).en)}. Then ${A} ${ve} ${N(b)} ${C("more")}. ${Q(`How many ${U(nn.en.many)} does ${A} have ${C("now")}?`)}`,
    es: `${A} tiene ${N(a)} ${U(many(a, nn).es)}. Luego ${A} ${vs} ${N(b)} ${C("más")}. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} tiene ${A} ${C("ahora")}?`)}`,
    answer: { kind: "number", value: a + b, unit: THING(nn) },
    solution: { expr: `${a}+${b}` },
    gloss: [
      `${A} starts with some ${nn.en.many} and gets more.`,
      `${A} empieza con algunos ${nn.es.many} y recibe más.`,
    ],
    plan: [
      "More are added, so put the two amounts together.",
      "Se agregan más, así que junta las dos cantidades.",
    ],
    model: "tape",
  };
}

/** Take some away. P: { max } */
export function separate(r, P = {}) {
  const max = P.max ?? 20;
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const a = take(r, 6, max);
  const b = take(r, 2, a - 1);
  const [ve, vs] = r.pick(LOSE);
  return {
    en: `${A} has ${N(a)} ${U(nn.en.many)}. ${A} ${C(ve)} ${N(b)}. ${Q(`How many ${U(nn.en.many)} ${C("are left")}?`)}`,
    es: `${A} tiene ${N(a)} ${U(nn.es.many)}. ${A} ${C(vs)} ${N(b)}. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} ${C("quedan")}?`)}`,
    answer: { kind: "number", value: a - b, unit: THING(nn) },
    solution: { expr: `${a}-${b}` },
    gloss: [
      `${A} starts with some ${nn.en.many} and some go away.`,
      `${A} empieza con algunos ${nn.es.many} y algunos se van.`,
    ],
    plan: [
      "Some are taken away, so subtract them from the start.",
      "Se quitan algunos, así que réstalos de la cantidad inicial.",
    ],
    model: "tape",
  };
}

/** Two parts make a whole (find the whole or a missing part). P: { max, find: "whole" | "part" | "mix" } */
export function partWhole(r, P = {}) {
  const max = P.max ?? 20;
  const [A] = names(r, 1);
  const [n1, n2] = nouns(r, 2);
  const [box] = r.sample(CONTAINERS, 1);
  const a = take(r, 2, max - 3);
  const b = take(r, 2, max - a);
  const part = (P.find ?? "mix") === "mix" ? r.pick(["whole", "part"]) : P.find;
  const mid = {
    en: `${box.en.prep} ${A}'s ${box.en.one}`,
    es: `en ${box.es.g === "f" ? "la" : "el"} ${box.es.one} de ${A}`,
  };
  if (part === "whole") {
    return {
      en: `${A} puts ${N(a)} ${U(many(a, n1).en)} and ${N(b)} ${U(many(b, n2).en)} ${box.en.prep} one ${box.en.one}. ${Q(`How many ${U("things")} are there ${C("in all")}?`)}`,
      es: `${A} pone ${N(a)} ${U(many(a, n1).es)} y ${N(b)} ${U(many(b, n2).es)} en ${box.es.g === "f" ? "una" : "un"} ${box.es.one}. ${Q(`¿Cuántas ${U("cosas")} hay ${C("en total")}?`)}`,
      answer: { kind: "number", value: a + b, unit: { en: "things", es: "cosas" } },
      solution: { expr: `${a}+${b}` },
      gloss: [
        `${A} puts two kinds of things together ${box.en.prep} one ${box.en.one}.`,
        `${A} junta dos clases de cosas en ${box.es.g === "f" ? "una" : "un"} ${box.es.one}.`,
      ],
      plan: [
        "Two parts make one whole, so add the parts.",
        "Dos partes forman un todo, así que suma las partes.",
      ],
      model: "tape",
    };
  }
  return {
    en: `There are ${N(a + b)} things ${mid.en}. ${N(a)} are ${U(nn1(n1).en)}. ${C("The rest")} are ${U(nn1(n2).en)}. ${Q(`How many ${U(n2.en.many)} are there?`)}`,
    es: `Hay ${N(a + b)} cosas ${mid.es}. ${N(a)} son ${U(n1.es.many)}. ${C("Las demás")} son ${U(n2.es.many)}. ${Q(`¿${cap(cuantos(n2))} ${U(n2.es.many)} hay?`)}`,
    answer: { kind: "number", value: b, unit: THING(n2) },
    solution: { expr: `${a + b}-${a}` },
    gloss: [
      `A group of things is made of two kinds. One part is known.`,
      `Un grupo de cosas tiene dos clases. Se conoce una parte.`,
    ],
    plan: [
      "You know the whole and one part, so subtract the part from the whole.",
      "Conoces el total y una parte, así que resta la parte del total.",
    ],
    model: "tape",
  };
}
const nn1 = (nn) => ({ en: nn.en.many, es: nn.es.many });

/** Compare two amounts: how many more or fewer. P: { max } */
export function compareMore(r, P = {}) {
  const max = P.max ?? 20;
  const [A, B] = names(r, 2);
  const [nn] = nouns(r);
  const b = take(r, 3, Math.max(4, max - 6));
  const a = take(r, b + 2, max);
  const fewer = r.chance(0.5);
  const who = fewer ? [B, A] : [A, B];
  return {
    en: `${A} has ${N(a)} ${U(nn.en.many)}. ${B} has ${N(b)} ${U(nn.en.many)}. ${Q(`How many ${fewer ? C("fewer") : C("more")} ${U(nn.en.many)} does ${who[0]} have than ${who[1]}?`)}`,
    es: `${A} tiene ${N(a)} ${U(nn.es.many)}. ${B} tiene ${N(b)} ${U(nn.es.many)}. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} ${fewer ? C("menos") : C("más")} tiene ${who[0]} que ${who[1]}?`)}`,
    answer: { kind: "number", value: a - b, unit: THING(nn) },
    solution: { expr: `${a}-${b}` },
    gloss: [
      `Two people each have some ${nn.en.many}. We compare the two amounts.`,
      `Dos personas tienen ${nn.es.many}. Comparamos las dos cantidades.`,
    ],
    plan: [
      "To compare, find the difference: subtract the smaller amount from the larger.",
      "Para comparar, halla la diferencia: resta la cantidad menor de la mayor.",
    ],
    model: "bars",
  };
}

/** Equal groups: how many in all. P: { max } (largest factor) */
export function equalGroups(r, P = {}) {
  const max = P.max ?? 5;
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const [box] = r.sample(CONTAINERS, 1);
  const g = take(r, 2, max);
  const n = take(r, 2, max);
  return {
    en: `${A} has ${N(g)} ${U(box.en.many)}. ${A} puts ${N(n)} ${U(nn.en.many)} ${box.en.prep} ${C("each")} ${U(box.en.one)}. ${Q(`How many ${U(nn.en.many)} are there ${C("in all")}?`)}`,
    es: `${A} tiene ${N(g)} ${U(box.es.many)}. ${A} pone ${N(n)} ${U(nn.es.many)} en ${C("cada")} ${U(box.es.one)}. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} hay ${C("en total")}?`)}`,
    answer: { kind: "number", value: g * n, unit: THING(nn) },
    solution: { expr: `${g}*${n}` },
    gloss: [
      `${A} fills some ${box.en.many}. Every ${box.en.one} has the same number.`,
      `${A} llena ${box.es.many}. Cada ${box.es.one} tiene la misma cantidad.`,
    ],
    plan: [
      "The groups are equal, so multiply the number of groups by the number in each group.",
      "Los grupos son iguales, así que multiplica el número de grupos por la cantidad en cada grupo.",
    ],
    model: "groups",
  };
}

/** Share equally: how many does each get. P: { max } (largest share) */
export function shareEqually(r, P = {}) {
  const max = P.max ?? 5;
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const g = take(r, 2, Math.min(max, 9));
  const each = take(r, 2, max);
  return {
    en: `${A} ${C("shares")} ${N(g * each)} ${U(nn.en.many)} ${C("equally")} among ${N(g)} friends. ${Q(`How many ${U(nn.en.many)} does ${C("each")} friend get?`)}`,
    es: `${A} ${C("reparte")} ${N(g * each)} ${U(nn.es.many)} en ${C("partes iguales")} entre ${N(g)} amigos. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} recibe ${C("cada")} amigo?`)}`,
    answer: { kind: "number", value: each, unit: THING(nn) },
    solution: { expr: `${g * each}/${g}` },
    gloss: [
      `${A} splits a group of ${nn.en.many} into equal shares for friends.`,
      `${A} divide un grupo de ${nn.es.many} en partes iguales para amigos.`,
    ],
    plan: [
      "The total is split into equal shares, so divide the total by the number of friends.",
      "El total se reparte en partes iguales, así que divide el total entre el número de amigos.",
    ],
    model: "groups",
  };
}

/** How many groups fit. P: { max } */
export function howManyGroups(r, P = {}) {
  const max = P.max ?? 5;
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const [box] = r.sample(CONTAINERS, 1);
  const per = take(r, 2, max);
  const g = take(r, 2, max);
  return {
    en: `${A} has ${N(per * g)} ${U(nn.en.many)}. ${A} puts ${N(per)} ${U(nn.en.many)} ${box.en.prep} ${C("each")} ${U(box.en.one)}. ${Q(`How many ${U(box.en.many)} does ${A} ${C("fill")}?`)}`,
    es: `${A} tiene ${N(per * g)} ${U(nn.es.many)}. ${A} pone ${N(per)} ${U(nn.es.many)} en ${C("cada")} ${U(box.es.one)}. ${Q(`¿${cap(cuantos(box))} ${U(box.es.many)} ${C("llena")} ${A}?`)}`,
    answer: { kind: "number", value: g, unit: THING(box) },
    solution: { expr: `${per * g}/${per}` },
    gloss: [
      `${A} has a group of ${nn.en.many} to put into ${box.en.many}, the same number in each.`,
      `${A} tiene un grupo de ${nn.es.many} para poner en ${box.es.many}, la misma cantidad en cada una.`,
    ],
    plan: [
      "Find how many groups of the same size fit in the total, so divide the total by the size of one group.",
      "Halla cuántos grupos del mismo tamaño caben en el total, así que divide el total entre el tamaño de un grupo.",
    ],
    model: "groups",
  };
}

/** Two-step stories. P: { mode: "addSub" | "subAdd" | "mulSub" | "mulAdd", max } */
export function twoStep(r, P = {}) {
  const mode = P.mode ?? "addSub";
  const max = P.max ?? 100;
  const [A] = names(r, 1);
  const [nn] = nouns(r);
  const T = THING(nn);
  const gl = (en, es) => [en, es];
  if (mode === "mulSub" || mode === "mulAdd") {
    const [box] = r.sample(BUYABLE, 1);
    const g = take(r, 3, 9);
    const n = take(r, 3, Math.min(9, Math.floor(max / g)));
    const total = g * n;
    const c = mode === "mulSub" ? take(r, 2, total - 2) : take(r, 2, 12);
    const out = mode === "mulSub";
    return {
      en: `${A} buys ${N(g)} ${U(box.en.many)} of ${U(nn.en.many)}. There are ${N(n)} ${U(nn.en.many)} ${box.en.prep} ${C("each")} ${U(box.en.one)}. ${out ? `Then ${A} ${C("gives away")} ${N(c)}.` : `${A} also ${C("finds")} ${N(c)} more.`} ${Q(`How many ${U(nn.en.many)} does ${A} have ${out ? C("left") : C("now")}?`)}`,
      es: `${A} compra ${N(g)} ${U(box.es.many)} de ${U(nn.es.many)}. Hay ${N(n)} ${U(nn.es.many)} en ${C("cada")} ${U(box.es.one)}. ${out ? `Luego ${A} ${C("regala")} ${N(c)}.` : `${A} también ${C("encuentra")} ${N(c)} más.`} ${Q(out ? `¿${cap(cuantos(nn))} ${U(nn.es.many)} le ${C("quedan")} a ${A}?` : `¿${cap(cuantos(nn))} ${U(nn.es.many)} tiene ${A} ${C("ahora")}?`)}`,
      answer: { kind: "number", value: out ? total - c : total + c, unit: T },
      solution: { expr: out ? `${g}*${n}-${c}` : `${g}*${n}+${c}` },
      gloss: gl(
        `${A} gets equal groups of ${nn.en.many}, then some are ${out ? "given away" : "added"}.`,
        `${A} recibe grupos iguales de ${nn.es.many} y luego ${out ? "regala algunos" : "agrega más"}.`,
      ),
      plan: out
        ? [
            "Step 1: equal groups, so multiply. Step 2: some go away, so subtract.",
            "Paso 1: grupos iguales, así que multiplica. Paso 2: se van algunos, así que resta.",
          ]
        : [
            "Step 1: equal groups, so multiply. Step 2: more are added, so add.",
            "Paso 1: grupos iguales, así que multiplica. Paso 2: se agregan más, así que suma.",
          ],
      model: "tape",
    };
  }
  const a = take(r, 20, max - 25);
  const b = take(r, 5, 20);
  const c = mode === "addSub" ? take(r, 5, a + b - 5) : take(r, 5, a - 5);
  const add = mode === "addSub";
  return {
    en: add
      ? `${A} has ${N(a)} ${U(nn.en.many)}. ${A} ${C("gets")} ${N(b)} ${C("more")}. Then ${A} ${C("gives away")} ${N(c)}. ${Q(`How many ${U(nn.en.many)} does ${A} have ${C("left")}?`)}`
      : `${A} has ${N(a)} ${U(nn.en.many)}. ${A} ${C("gives away")} ${N(c)}. Then ${A} ${C("gets")} ${N(b)} ${C("more")}. ${Q(`How many ${U(nn.en.many)} does ${A} have ${C("now")}?`)}`,
    es: add
      ? `${A} tiene ${N(a)} ${U(nn.es.many)}. ${A} ${C("recibe")} ${N(b)} ${C("más")}. Luego ${A} ${C("regala")} ${N(c)}. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} le ${C("quedan")} a ${A}?`)}`
      : `${A} tiene ${N(a)} ${U(nn.es.many)}. ${A} ${C("regala")} ${N(c)}. Luego ${A} ${C("recibe")} ${N(b)} ${C("más")}. ${Q(`¿${cap(cuantos(nn))} ${U(nn.es.many)} tiene ${A} ${C("ahora")}?`)}`,
    answer: { kind: "number", value: a + b - c, unit: T },
    solution: { expr: `${a}+${b}-${c}` },
    gloss: gl(
      `${A} has ${nn.en.many}. Some are added and some are given away, in order.`,
      `${A} tiene ${nn.es.many}. Se agregan algunos y se regalan otros, en orden.`,
    ),
    plan: [
      "Do the story one step at a time, in order: add what comes in and subtract what goes out.",
      "Sigue la historia un paso a la vez, en orden: suma lo que entra y resta lo que sale.",
    ],
    model: "numberline",
  };
}

export const CORE = {
  join,
  separate,
  partWhole,
  compareMore,
  equalGroups,
  shareEqually,
  howManyGroups,
  twoStep,
};
