// The Opposite of Falling — twelve levels, three acts each. No DOM.
//
// An act is plain data: who flies, what is called, what the student has to set.
// Each act has the numbers it was written with and a generator for new ones (after a
// miss, or for a level played again), fed by the world's own random numbers.
//
//   type  fly    flyers let go together; the student sets bars, catchers, a hoop
//         rope   the student pays out a length; the swing touches what is in reach
//         spot   the light crosses from left to right; the student stands Tejo
//         cue    the student writes four numbers in the order the light meets them

import { randInt } from "../../runtime/sim.js";
import { abs, cmp, eq, fr, lcm, neg, num, onMark, say } from "./math.js";

const level = (id, lesson, standard, en, es, foundEn, foundEs) => ({ id, lesson, standard, title: { en, es }, discovery: { en: foundEn, es: foundEs } });
export const CATALOG = [
  level("7-1-meet", "7-1", "6.NOS.5", "The First Catch", "La primera atrapada",
    "A swing from a number arrives at its opposite: the same distance from 0, on the other side.",
    "Un columpio que sale de un número llega a su opuesto: a la misma distancia de 0, del otro lado."),
  level("7-1-stretch", "7-1", "6.NOS.5", "Voices in the Dark", "Voces en la oscuridad",
    "The opposite of the opposite is the number you started with.",
    "El opuesto del opuesto es el número del comienzo."),
  level("7-1-catch", "7-1", "6.NOS.5", "The Wrong Side of the Ladder", "El lado equivocado",
    "−(−7) is the opposite of −7, so it is 7. Each minus outside changes the side, never the distance.",
    "−(−7) es el opuesto de −7, así que es 7. Cada menos de afuera cambia el lado, nunca la distancia."),
  level("7-2-meet", "7-2", "6.NOS.6", "Chalk Between the Marks", "Tiza entre las marcas",
    "Fractions and decimals have opposites too. Cut each whole into equal parts to find them.",
    "Las fracciones y los decimales también tienen opuestos. Divide cada entero en partes iguales para hallarlos."),
  level("7-2-stretch", "7-2", "6.NOS.6", "Everyone Lets Go", "Todos se sueltan",
    "One set of marks can fit several numbers, if the parts suit every one of them.",
    "Un solo juego de marcas sirve para varios números, si las partes sirven para todos."),
  level("7-2-catch", "7-2", "6.NOS.6", "The Gentle Hop", "El saltito",
    "−3/4 is one number, between 0 and −1. It is not −3 and then 4 more.",
    "−3/4 es un solo número, entre 0 y −1. No es −3 y luego 4 más."),
  level("7-3-meet", "7-3", "6.NOS.8", "The Rope Drum", "El tambor de cuerda",
    "Absolute value is a distance from 0. It tells how far, never which side.",
    "El valor absoluto es una distancia desde 0. Dice qué tan lejos, nunca de qué lado."),
  level("7-3-stretch", "7-3", "6.NOS.8", "On, Then Off Again", "Se enciende y se apaga",
    "A swing reaches every place whose distance from 0 is no more than the rope.",
    "El columpio alcanza todo lugar cuya distancia a 0 no pasa de la cuerda."),
  level("7-3-catch", "7-3", "6.NOS.8", "Who the Light Meets", "A quién alumbra la luz",
    "−8 is farther from 0 than −3, and −8 is less than −3. Distance and order are two different questions.",
    "−8 está más lejos de 0 que −3, y −8 es menor que −3. La distancia y el orden son dos preguntas distintas."),
  level("7-4-meet", "7-4", "6.NOS.8", "Left to Right", "De izquierda a derecha",
    "On the line, numbers grow from left to right. The farthest left is the least.",
    "En la recta, los números crecen de izquierda a derecha. El de más a la izquierda es el menor."),
  level("7-4-stretch", "7-4", "6.NOS.8", "The Order Turns Over", "El orden se da vuelta",
    "Opposites arrive in the opposite order: the least start makes the greatest finish.",
    "Los opuestos llegan en el orden opuesto: el comienzo menor da la llegada mayor."),
  level("7-4-catch", "7-4", "6.NOS.8", "The Last Night", "La última noche",
    "−15 is less than −8, although 15 is more than 8. Look at the line, not at the digits.",
    "−15 es menor que −8, aunque 15 es mayor que 8. Mira la recta, no los dígitos."),
];

/* ---------- building acts ---------- */
const flyer = (who, start, ask) => ({ who, start, call: ask });
/** ask "cat": the start is called, place the catcher. "bar": the catcher is known, pull the bar.
 *  "to": the bar must be pulled to the called number. "given": nothing to set for this one. */
const fly = (key, range, flyers, more = {}) => ({ type: "fly", key, range, dark: 0, chalk: 0, flyers, ...more });
const pickWho = ["brasa", "rana", "luz", "tejo"];

/* ---------- random helpers (w is the world: its own generator) ---------- */
const sign = (w) => (randInt(w, 0, 1) ? 1 : -1);
const one = (w, list) => list[randInt(w, 0, list.length - 1)];
function some(w, list, n) {
  const rest = list.slice();
  const out = [];
  while (out.length < n) out.push(rest.splice(randInt(w, 0, rest.length - 1), 1)[0]);
  return out;
}
const span = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/* ---------- the acts: [as written, new numbers] ---------- */
const catchAt = (key, range, n, more) => fly(key, range, [flyer("brasa", say(n), "cat")], more);
/** The sign says −(…(n)): from n, one swing for each minus outside the brackets. */
const turns = (n, k) => fly("own", 16, [{ ...flyer("brasa", say(n), "cat"), turns: k }], { dark: 1 });
const twoCall = (a, b) => fly("two", 12, [flyer("brasa", say(a), "cat"), flyer("rana", say(b), "cat")], { dark: 1 });
const hoop = (a) => fly("hoop", 12, [flyer("brasa", say(a), "back")], { dark: 1 });
const trap = (h, traps) => fly("trap", 12, [flyer("brasa", null, "free")], { traps: traps.map((t) => say(t)), reach: say(h) });
const catchFr = (key, range, v, more) => fly(key, range, [flyer("brasa", v, "cat")], { chalk: 1, dark: 1, ...more });
/** Tejo waits out of sight: the place has to come from the number, not from Tejo. */
const pullTo = (range, v, more) => fly("pullTo", range, [flyer("brasa", v, "to")], { chalk: 1, wait: 1, ...more });
const everyone = (vs) => fly("all", 3, vs.map((v, i) => flyer(pickWho[i], v, "cat")), { chalk: 1, dark: 1 });
const target = (v, step = 2) => ({ type: "rope", key: "target", range: 10, dark: 0, chalk: 0, step, target: v });
const bells = (range, ring, spare, what, step, dark) => ({ type: "rope", key: what === "lion" ? "bells" : "glass", range, dark, chalk: 0, step, ring, spare, what, side: dark ? 0 : -1 });
const lamps = (all, goal) => ({ type: "rope", key: "lamps", range: 9, dark: 1, chalk: 0, step: 4, lamps: all, goal, side: 0 });
const spot = (key, range, cast, more) => ({ type: "spot", key, range, dark: 1, chalk: 0, cast, ...more });
const cue = (range, vs, order = [0, 1, 2, 3]) => ({ type: "cue", key: "cue", range, dark: 1, chalk: 0, cast: vs.map((v, i) => ({ who: pickWho[order[i]], at: v })) });
const plan = (r, limit) => fly("plan", 12, [flyer("rana", say(r), "given"), flyer("brasa", null, "free"), flyer("luz", null, "free")], { limit: say(limit), dark: 1 });
const middle = (a, b) => fly("middle", 3, [flyer("rana", a, "given"), flyer("luz", b, "given"), flyer("brasa", null, "free")], { chalk: 1, dark: 1 });

/** Negative or positive d-ths that are not whole: k/d with 1 <= k <= max. */
const parts = (d, max) => span(1, max).filter((k) => k % d && fr(k, d).d === d);
const mixedSigns = (w, n) => {
  const s = Array.from({ length: n }, () => sign(w));
  if (s.every((x) => x === s[0])) s[randInt(w, 0, n - 1)] *= -1;
  return s;
};
function cueOf(w, range, ints) {
  // Two negatives at least, whose digits run the other way; one positive; often a 0.
  const cast = some(w, [0, 1, 2, 3], 4);
  for (;;) {
    const negs = some(w, ints, 3).map((n) => -n);
    const last = randInt(w, 0, 1) && range < 12 ? 0 : negs.pop();
    const pos = randInt(w, 1, Math.min(9, range));
    const vs = some(w, [...negs, last, pos], 4);
    const up = vs.every((v, i) => !i || vs[i - 1] < v);
    const dist = vs.map(Math.abs);
    if (up || new Set(dist).size < 4) continue;
    return cue(range, vs.map((v) => say(v)), cast);
  }
}

export const ACTS = [
  // 7-1 Meet
  [
    { was: () => catchAt("catch", 8, -4), gen: (w) => catchAt("catch", 8, sign(w) * randInt(w, 2, 7)) },
    { was: () => fly("pull", 8, [flyer("brasa", say(-6), "bar")]), gen: (w) => fly("pull", 8, [flyer("brasa", say(sign(w) * randInt(w, 2, 8)), "bar")]) },
    { was: () => catchAt("zero", 8, 0), gen: () => catchAt("zero", 8, 0), only: 1 },
  ],
  // 7-1 Stretch
  [
    { was: () => twoCall(-9, 5), gen: (w) => { const [a, b] = some(w, span(3, 12), 2); return randInt(w, 0, 1) ? twoCall(-a, b) : twoCall(a, -b); } },
    { was: () => hoop(-7), gen: (w) => hoop(sign(w) * randInt(w, 4, 11)) },
    {
      was: () => trap(6, [-8, -3, 5]),
      gen: (w) => {
        const h = randInt(w, 4, 8);
        const [big] = some(w, span(h, 12), 1);
        const [a, b] = some(w, span(2, 12).filter((x) => x !== big), 2);
        const s = mixedSigns(w, 3);
        return trap(h, [big * s[0], a * s[1], b * s[2]].sort((x, y) => x - y));
      },
    },
  ],
  // 7-1 Catch: the start is a number in brackets, and every minus outside is one more swing.
  // Now and then the flyer's own side is the right one, so the signs have to be read.
  [
    { was: () => turns(-7, 1), gen: (w) => turns(-randInt(w, 3, 14), 1) },
    { was: () => turns(-12, 2), gen: (w) => turns(-randInt(w, 5, 14), 2) },
    { was: () => turns(8, 3), gen: (w) => turns(sign(w) * randInt(w, 3, 14), randInt(w, 2, 3)) },
  ],
  // 7-2 Meet
  [
    { was: () => pullTo(3, say(-1, 2)), gen: (w) => { const [n, d] = one(w, [[1, 2], [3, 2], [5, 2], [1, 3], [2, 3], [4, 3], [5, 3], [7, 3]]); return pullTo(3, say(-n, d)); } },
    { was: () => catchFr("call", 3, say(-5, 2, "d")), gen: (w) => catchFr("call", 3, say(sign(w) * one(w, [1, 3, 5]), 2, "d")) },
    { was: () => catchFr("call", 3, say(3, 4)), gen: (w) => catchFr("call", 3, say(sign(w) * one(w, parts(4, 11)), 4)) },
  ],
  // 7-2 Stretch
  [
    {
      was: () => everyone([say(-5, 4, "d"), say(3, 4), say(-5, 2)]),
      gen: (w) => {
        const s = mixedSigns(w, 3);
        const [a, b] = some(w, parts(4, 11), 2);
        return everyone([say(s[0] * a, 4, "d"), say(s[1] * b, 4), say(s[2] * one(w, [1, 3, 5]), 2)]);
      },
    },
    {
      was: () => everyone([say(-2, 3), say(1, 2)]),
      gen: (w) => {
        const s = mixedSigns(w, 2);
        return everyone(some(w, [say(s[0] * one(w, parts(3, 8)), 3), say(s[1] * one(w, [1, 3, 5]), 2)], 2));
      },
    },
    {
      was: () => everyone([say(1, 5, "d"), say(-1, 2), say(17, 10, "d")]),
      gen: (w) => {
        const s = mixedSigns(w, 3);
        const [a, b] = some(w, span(1, 29).filter((k) => k % 5), 2);
        return everyone(some(w, [say(s[0] * a, 10, "d"), say(s[1] * one(w, [1, 3, 5]), 2), say(s[2] * b, 10, "d")], 3));
      },
    },
  ],
  // 7-2 Catch
  [
    {
      was: () => pullTo(8, say(-3, 4)),
      gen: (w) => { const [a, b] = one(w, [[3, 4], [2, 3], [1, 4], [1, 3], [3, 5], [2, 5], [1, 6], [1, 5]]); return pullTo(8, say(-a, b)); },
    },
    {
      was: () => pullTo(8, say(-7, 3)),
      gen: (w) => { const [r, d] = one(w, [[1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5]]); return pullTo(8, say(-(randInt(w, 1, 5) * d + r), d)); },
    },
    {
      was: () => catchFr("call", 8, say(5, 2, "p")),
      gen: (w) => { const [n, d] = one(w, [[5, 2], [7, 2], [4, 3], [5, 3], [7, 3], [8, 3], [5, 4], [7, 4], [9, 4], [9, 2], [6, 5]]); return catchFr("call", 8, say(one(w, [1, 1, -1]) * n, d, "p")); },
    },
  ],
  // 7-3 Meet
  [
    { was: () => target(say(-8)), gen: (w) => target(say(-randInt(w, 3, 9))) },
    { was: () => target(say(-5, 2, "d")), gen: (w) => target(say(sign(w) * (2 * randInt(w, 1, 8) + 1), 2, "d")) },
    {
      was: () => bells(10, [say(-6), say(4)], say(-9), "lion", 2, 0),
      gen: (w) => {
        const far = randInt(w, 4, 7);
        const s = sign(w);
        return bells(10, some(w, [say(s * far), say(-s * randInt(w, 2, far - 1))], 2), say(sign(w) * randInt(w, far + 2, 10)), "lion", 2, 0);
      },
    },
  ],
  // 7-3 Stretch
  [
    {
      was: () => bells(9, [say(-9, 2), say(15, 4)], say(-25, 4), "glass", 4, 1),
      gen: (w) => {
        const far = one(w, [14, 18, 22].flatMap((k) => [k, k + 1])); // quarters
        const near = one(w, span(6, far - 2).filter((k) => k % 4));
        const s = sign(w);
        return bells(9, some(w, [say(s * far, 4), say(-s * near, 4)], 2), say(sign(w) * one(w, span(far + 4, 34).filter((k) => k % 4)), 4), "glass", 4, 1);
      },
    },
    {
      was: () => lamps([say(-2), say(3), say(5), say(-6), say(8)], [2, 3]),
      gen: (w) => lampSet(w, some(w, span(1, 9), 5).map((n) => [n, 1]), "i", 2),
    },
    {
      was: () => lamps([say(-5, 2, "d"), say(7, 2, "d"), say(-5, 1), say(13, 2, "d")], [1, 2]),
      gen: (w) => lampSet(w, some(w, span(2, 17), 4).map((n) => [n, 2]), "d", 2),
    },
  ],
  // 7-3 Catch: order and distance pull apart
  [
    { was: () => before(8, 3), gen: (w) => before(randInt(w, 3, 12), randInt(w, 1, 3)) },
    { was: () => pastNet(1, 8, 2, -5), gen: (w) => { const r = randInt(w, 3, 9); return pastNet(sign(w), r, randInt(w, 1, 11 - r > 3 ? 3 : 11 - r), sign(w) * randInt(w, 1, r - 1)); } },
    { was: () => onRope(-1, 6, 3, 3), gen: (w) => { const r = randInt(w, 4, 10); return onRope(sign(w), r, randInt(w, 1, 3), randInt(w, 1, 12 - r)); } },
  ],
  // 7-4 Meet
  [
    { was: () => spot("between", 8, frogStork(-7, -3), { after: 0, before: 1 }), gen: (w) => { const a = randInt(w, 5, 8); return spot("between", 8, frogStork(-a, -(a - randInt(w, 3, 4))), { after: 0, before: 1 }); } },
    { was: () => spot("between", 16, frogStork(-15, -9), { after: 0, before: 1 }), gen: (w) => { const a = randInt(w, 10, 16); return spot("between", 16, frogStork(-a, -(a - randInt(w, 3, 6))), { after: 0, before: 1 }); } },
    { was: () => cue(8, [say(-3), say(2), say(-7), say(0)]), gen: (w) => cueOf(w, 8, span(1, 8)) },
  ],
  // 7-4 Stretch
  [
    { was: () => plan(-9, -5), gen: (w) => { const r = randInt(w, 5, 10); return plan(-r, -Math.max(1, r - randInt(w, 2, 4))); } },
    {
      was: () => middle(say(-5, 2), say(-9, 4, "d")),
      gen: (w) => {
        // Neighbours a quarter, a third or a half apart: always room for a finer split.
        const [a, b] = one(w, [[[5, 2, "m"], [9, 4, "d"]], [[3, 2, "d"], [5, 4, "m"]], [[7, 4, "m"], [3, 2, "d"]], [[11, 4, "d"], [5, 2, "m"]], [[2, 3, "m"], [1, 2, "d"]], [[9, 4, "m"], [7, 4, "d"]], [[5, 3, "m"], [3, 2, "d"]]]);
        return middle(say(-a[0], a[1], a[2]), say(-b[0], b[1], b[2]));
      },
    },
    {
      was: () => cue(3, [say(1, 2), say(-9, 4), say(-2), say(-5, 2, "d")]),
      gen: (w) => {
        const q = randInt(w, 1, 2);
        const [close, far] = one(w, [[say(-(4 * q + 1), 4), say(-(2 * q + 1), 2, "d")], [say(-(2 * q + 1), 2), say(-(4 * q + 3), 4, "d")], [say(-(4 * q + 1), 4, "d"), say(-(2 * q + 1), 2, "d")], [say(-(3 * q + 1), 3), say(-(2 * q + 1), 2, "d")]]);
        const pos = one(w, [say(1, 2), say(1, 4), say(3, 4, "d"), say(3, 2, "d")]);
        const vs = [close, far, say(-q), pos];
        let mixed = some(w, vs, 4);
        while (mixed.every((v, i) => !i || cmp(mixed[i - 1], v) < 0)) mixed = some(w, vs, 4);
        return cue(3, mixed, some(w, [0, 1, 2, 3], 4));
      },
    },
  ],
  // 7-4 Catch, then the finale
  [
    { was: () => cue(16, [say(-8), say(6), say(-15), say(-3)]), gen: (w) => cueOf(w, 16, span(2, 16)) },
    { was: () => spot("between", 16, frogStork(-15, -8), { after: 0, before: 1 }), gen: (w) => { const a = randInt(w, 11, 16); return spot("between", 16, frogStork(-a, -(a - randInt(w, 4, 7))), { after: 0, before: 1 }); } },
    {
      was: () => spot("tight", 1, [{ who: "rana", at: say(-3, 4) }, { who: "luz", at: say(-1, 2) }], { after: 0, before: 1, chalk: 1 }),
      gen: (w) => {
        const [a, b] = one(w, [[[3, 4], [1, 2]], [[2, 3], [1, 2]], [[1, 2], [1, 4]], [[1, 2], [1, 3]], [[3, 4], [1, 3]], [[4, 5], [1, 2]], [[2, 3], [1, 3]]]);
        return spot("tight", 1, [{ who: "rana", at: say(-a[0], a[1]) }, { who: "luz", at: say(-b[0], b[1]) }], { after: 0, before: 1, chalk: 1 });
      },
    },
  ],
];
function frogStork(a, b) {
  return [{ who: "rana", at: say(a) }, { who: "luz", at: say(b) }];
}
/* Order and distance together leave Tejo only `room` marks, and where they are depends on both numbers. */
const both = { after: 0, before: 1 };
/** Rana stands at the rope's end, on the left. */
function before(r, room) {
  return spot("before", 12, frogStork(-r, room + 1 - r), { before: 1, inside: say(r) });
}
/** Between the two and outside the net: past its edge on one side, never the other. */
function pastNet(side, r, room, near) {
  const far = side * (r + room + 1);
  return spot("outside", 12, frogStork(Math.min(far, near), Math.max(far, near)), { ...both, outside: say(r) });
}
/** Between the two and within the rope: the farther one stands `extra` past its end. */
function onRope(side, r, room, extra) {
  const far = side * (r + extra);
  const near = side * (r - room - 1);
  return spot("after", 12, frogStork(Math.min(far, near), Math.max(far, near)), { ...both, inside: say(r) });
}
/** Lamps at different distances; the goal is a run of neighbours by distance, never the nearest or the farthest. */
function lampSet(w, places, as, n) {
  const list = places.map(([k, d]) => say(sign(w) * k, d, fr(k, d).d === 1 ? "i" : as));
  const byDist = list.map((_, i) => i).sort((i, j) => cmp(abs(list[i]), abs(list[j])));
  const from = randInt(w, 1, list.length - 1 - n);
  return lamps(list, byDist.slice(from, from + n).sort((i, j) => i - j));
}

/* ---------- worlds ---------- */
export const keyOf = (act) => JSON.stringify(act);
/** New numbers for act i of a level: never the ones on stage now, nor (keys) any already played out. */
export function freshAct(w, level, i, now, avoid = []) {
  const a = ACTS[level][i];
  const was = now ? keyOf(now) : "";
  let spare = null;
  for (let k = 0; k < 80; k++) {
    const act = a.gen(w);
    if (a.only) return act;
    if (!fair(act) || keyOf(act) === was) continue;
    if (!avoid.includes(keyOf(act))) return act;
    spare ||= act;
  }
  return spare || a.was();
}
/** 0 has only itself for an opposite: that act never changes. */
export const fixedAct = (level, i) => !!ACTS[level][i].only;

/** salt 0: the numbers the level was written with. Anything else: new ones from the world's seed. */
export function createWorld(level, seed, salt = 0, avoid = []) {
  const w = {
    level,
    rng: (seed + salt * 7919) >>> 0,
    acts: [],
    i: 0,
    phase: "set",
    misses: 0,
    run: null,
    lit: [],
    swings: 0,
    over: 0,
    p: { x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, face: 1, ground: 1 },
  };
  for (let i = 0; i < 3; i++) w.acts.push(salt ? freshAct(w, level, i, ACTS[level][i].was(), avoid) : ACTS[level][i].was());
  return w;
}

/* ---------- what there is to set ---------- */
/** The things a student places in this act: { id, role, who }. */
export function slots(act) {
  const out = [];
  if (act.type === "spot") return [{ id: "tejo", role: "stand", who: "tejo" }];
  if (act.type !== "fly") return out;
  for (const f of act.flyers) {
    const cat = { id: `cat-${f.who}`, role: "cat", who: f.who };
    const bar = { id: `bar-${f.who}`, role: "bar", who: f.who };
    if (f.call === "cat") out.push(cat);
    else if (f.call === "bar" || f.call === "to") out.push(bar);
    else if (f.call === "back") out.push({ id: "hoop", role: "hoop", who: f.who }, cat);
    else if (f.call === "free") out.push(bar, cat);
  }
  return out;
}

/** Where the pieces wait before the student moves them: never a place that would be accepted. */
export function startSet(act) {
  const set = { at: {}, chalk: 1, rope: null, side: act.side || (act.target && act.target.n > 0 ? 1 : -1), cue: ["", "", "", ""] };
  const s = slots(act);
  const right = solution(act);
  const spare = act.range < 2 ? [1, 0, -1] : [2, -1, 3, 1, -2, 0, -3];
  for (const x of s) {
    if (x.role === "bar") {
      // A second bar waits to one side, so that two flyers never start as one.
      set.at[x.id] = fr(Object.keys(set.at).length ? 4 : 0);
      continue;
    }
    const taken = Object.values(set.at);
    const k = spare.find((n) => !(right.at[x.id] && eq(fr(n), right.at[x.id])) && !(act.type === "spot" && spotOk(act, fr(n))) && !taken.some((t) => eq(t, fr(n)) && x.role !== "bar"));
    set.at[x.id] = fr(k ?? -act.range);
  }
  return set;
}

/* ---------- what is right ---------- */
/** Where a called flyer ends: across 0 once for every swing. */
export const endOf = (f) => ((f.turns || 1) % 2 ? neg(f.start) : fr(f.start.n, f.start.d));
const inTrap = (act, v) => act.traps?.some((t) => eq(t, v));
/** Beyond the last mark a catcher has walked out through the tent wall. */
export const outside = (act, v) => num(abs(v)) > act.range;

/** Where the light may find Tejo, exactly. */
export function spotOk(act, v) {
  if (outside(act, v)) return false;
  if (act.after !== undefined && cmp(v, act.cast[act.after].at) <= 0) return false;
  if (act.before !== undefined && cmp(v, act.cast[act.before].at) >= 0) return false;
  if (act.inside && cmp(abs(v), act.inside) >= 0) return false;
  if (act.outside && cmp(abs(v), act.outside) <= 0) return false;
  return !act.cast.some((c) => eq(c.at, v));
}
/** Which lamps change for a rope of length L. */
export const touched = (list, L) => list.map((v) => cmp(abs(v), L) <= 0);

/** One set that works, for bots and for the title show. */
export function solution(act, parts = 0) {
  const set = { at: {}, chalk: 1, rope: null, side: -1, cue: [] };
  if (act.type === "fly") {
    if (act.chalk) set.chalk = parts || chalkFor(act);
    for (const f of act.flyers) {
      if (f.call === "cat") set.at[`cat-${f.who}`] = endOf(f);
      else if (f.call === "bar" || f.call === "to") set.at[`bar-${f.who}`] = fr(f.start.n, f.start.d);
      else if (f.call === "back") Object.assign(set.at, { hoop: neg(f.start), [`cat-${f.who}`]: fr(f.start.n, f.start.d) });
    }
    if (act.key === "trap") {
      for (let d = act.reach.n; d <= act.range; d++)
        if (!inTrap(act, fr(d)) && !inTrap(act, fr(-d))) {
          set.at["bar-brasa"] = fr(-d);
          set.at["cat-brasa"] = fr(d);
          break;
        }
    } else if (act.key === "plan") {
      const r = act.flyers[0].start.n;
      set.at["bar-brasa"] = fr(r + 1);
      set.at["cat-brasa"] = fr(-r - 1);
      set.at["bar-luz"] = fr(r - 1);
      set.at["cat-luz"] = fr(1 - r);
    } else if (act.key === "middle") {
      const [a, b] = [act.flyers[0].start, act.flyers[1].start];
      const v = between(a, b, set.chalk);
      set.at["bar-brasa"] = v;
      set.at["cat-brasa"] = neg(v);
    }
  } else if (act.type === "spot") {
    if (act.chalk) set.chalk = parts || chalkFor(act);
    for (let k = -act.range * set.chalk; k <= act.range * set.chalk; k++)
      if (spotOk(act, fr(k, set.chalk))) {
        set.at.tejo = fr(k, set.chalk);
        break;
      }
  } else if (act.type === "cue") set.cue = act.cast.map((c) => c.at).sort(cmp);
  else if (act.target) set.rope = abs(act.target);
  else if (act.ring) set.rope = act.ring.map(abs).sort(cmp).at(-1);
  else {
    const d = act.goal.map((i) => abs(act.lamps[i])).sort(cmp);
    set.rope = d.at(-1);
    set.next = act.lamps.map(abs).filter((v) => cmp(v, d[0]) < 0).sort(cmp).at(-1);
  }
  return set;
}
function between(a, b, n) {
  for (let k = -40 * n; k < 40 * n; k++) {
    const v = fr(k, n);
    if (cmp(v, a) > 0 && cmp(v, b) < 0) return v;
  }
  return null;
}
/** The fewest equal parts that suit an act, 1 to 12. */
export function chalkFor(act) {
  for (let n = 1; n <= 12; n++) if (chalkFits(act, n)) return n;
  return 0;
}
export function chalkFits(act, n) {
  if (act.type === "spot") {
    for (let k = -act.range * n; k <= act.range * n; k++) if (spotOk(act, fr(k, n))) return true;
    return false;
  }
  if (act.key === "middle") return !!between(act.flyers[0].start, act.flyers[1].start, n);
  return act.flyers.every((f) => !f.start || onMark(f.start, n));
}
/** Every number in an act that must sit on one chalk line. */
export const commonParts = (act) => act.flyers.filter((f) => f.start).reduce((n, f) => lcm(n, f.start.d), 1);

/** A generated act is worth playing: solvable, nobody on one mark, nothing that answers itself. */
export function fair(act) {
  if (act.type === "fly") {
    const starts = act.flyers.filter((f) => f.start).map((f) => f.start);
    if (starts.some((v) => v.n === 0 && act.key !== "zero")) return false;
    for (let i = 0; i < starts.length; i++) for (let j = 0; j < i; j++) if (eq(abs(starts[i]), abs(starts[j]))) return false;
    if (act.chalk && (!chalkFor(act) || chalkFor(act) < 2)) return false;
    if (act.key === "all" && act.flyers.length === 3 && ![4, 10].includes(commonParts(act))) return false;
    if (act.key === "trap") {
      let ways = 0;
      let caught = 0;
      for (let d = act.reach.n; d <= act.range; d++) {
        const [l, r] = [inTrap(act, fr(-d)), inTrap(act, fr(d))];
        if (!l && !r) ways++;
        if (l !== r) caught++;
      }
      const dist = act.traps.map((t) => Math.abs(t.n));
      return ways >= 3 && caught >= 1 && new Set(dist).size === 3;
    }
    return true;
  }
  if (act.ring) return act.ring.every((b) => cmp(abs(b), abs(act.spare)) < 0) && !eq(abs(act.ring[0]), abs(act.ring[1]));
  if (act.lamps) {
    // Room for the two ropes, as a share of every pair in half steps: too much and guessing works.
    const by = act.lamps.map((v, i) => [Math.abs(num(v)), act.goal.includes(i)]).sort((a, b) => a[0] - b[0]);
    const k = by.findIndex((x) => x[1]);
    const inner = by[k][0] - by[k - 1][0];
    const outer = by[k + 2][0] - by[k + 1][0];
    return by.every((x, i) => !i || x[0] > by[i - 1][0]) && (8 * inner * outer) / (2 * act.range + 1) ** 2 < 0.13;
  }
  if (act.type === "spot") return chalkFor({ ...act, chalk: 1 }) > 0;
  return true;
}
