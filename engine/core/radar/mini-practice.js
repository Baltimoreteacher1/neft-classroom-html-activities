// Targeted mini-practice for a named misconception: three fresh problems, built from seeded templates and
// verified with the exact algebra engine before they are returned. Runs at build time (the page embeds the
// finished, verified sets), so no CAS ships to the browser and nothing needs a network.
//
// A problem is { id, stem:{en,es}, choices:[{en,es,tag,correct}], explanation:{en,es}, check:[...] }. Every
// wrong choice carries the radar tag it was written to catch, so the page can say "you picked the one that
// looks like <pattern>" with the same words the lesson feedback uses. The `check` block uses the same shape
// as the lesson gate (tools/lib/lesson-cas.mjs), so one verifier proves both.

import { check, evaluate } from "../algebra/index.js";
import { itemKey, MINI_PRACTICE_COUNT } from "./radar.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, list) => list[int(r, 0, list.length - 1)];
const LETTERS = ["x", "y", "n", "k", "m", "t", "a", "p"];
const sup2 = (s) => s.replace(/\^2/g, "²");
const show = (s) =>
  sup2(
    String(s)
      .replace(/\*/g, " × ")
      .replace(/\//g, " ÷ ")
      .replace(/(?<=\w) - (?=\w)/g, " − ")
      .replace(/\s+/g, " ")
      .trim(),
  );
// "6*y + 2*y" -> "6y + 2y": a number touching a letter is shown as a term.
const term = (s) => show(String(s).replace(/(\d)\*([a-z])/g, "$1$2"));

function witness(left, right, v) {
  for (let at = 1; at <= 9; at++) {
    const a = evaluate(left, { [v]: at });
    const b = evaluate(right, { [v]: at });
    if (a && b && (a.n !== b.n || a.d !== b.d)) return at;
  }
  return null;
}

/** Shuffle with the seeded rng so the right answer does not sit at one position. */
function shuffle(r, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(r, 0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Assemble a problem. `answer` and each wrong choice are { expr, en?, es?, tag? }: `expr` is the CAS form,
 * display text defaults to a readable form of it. `base` is the expression the stem is about (equivalence
 * problems); `value` selects a value-at problem instead. Returns null when the CAS rejects any choice.
 */
function make(r, spec) {
  const { stem, stemEs, why, whyEs, v, answer, wrongs, base, values } = spec;
  const all = [
    { ...answer, correct: true, tag: null },
    ...wrongs.map((w) => ({ ...w, correct: false })),
  ];
  const checks = [];
  for (const c of all) {
    if (values) {
      const want = evaluate(base, values);
      const have = evaluate(String(c.expr), values);
      if (!want || !have) return null;
      const same = want.n === have.n && want.d === have.d;
      if (same !== c.correct) return null;
      const at = values[v];
      c.spec = c.correct
        ? { role: "answer", kind: "value-at", expression: base, values, expected: String(c.expr) }
        : {
            role: "distractor",
            kind: "different",
            left: base,
            right: String(c.expr),
            variable: v,
            at,
          };
    } else {
      const res = check(base, String(c.expr));
      if (res.status !== (c.correct ? "equivalent" : "different")) return null;
      const at = c.correct ? null : witness(base, String(c.expr), v);
      if (!c.correct && at === null) return null;
      c.spec = c.correct
        ? { role: "answer", kind: "equivalent", left: base, right: String(c.expr) }
        : {
            role: "distractor",
            kind: "different",
            left: base,
            right: String(c.expr),
            variable: v,
            at,
          };
    }
  }
  const texts = new Set(all.map((c) => c.en ?? term(c.expr)));
  if (texts.size !== all.length) return null;
  const order = shuffle(r, all);
  order.forEach((c, i) => checks.push({ choiceIndex: i, ...c.spec }));
  return {
    stem: { en: stem, es: stemEs },
    choices: order.map((c) => ({
      en: c.en ?? term(c.expr),
      es: c.es ?? c.en ?? term(c.expr),
      tag: c.tag,
      correct: c.correct,
    })),
    explanation: { en: why, es: whyEs },
    check: checks,
  };
}

// ---- expression families -------------------------------------------------------------------------

const COMBINE_KINDS = {
  mul: (a, b, v) => ({ expr: `${a * b}*${v}`, tag: "expr-multiply-coefficients" }),
  join: (a, b, v) => ({ expr: `${a}${b}*${v}`, tag: "expr-join-coefficients" }),
  bare: (a, b) => ({ expr: `${a + b}`, tag: "expr-coefficients-without-letter" }),
  square: (a, b, v) => ({ expr: `${a + b}*${v}^2`, tag: "expr-variable-squared-when-added" }),
};
const COMBINE_PAIRS = {
  "expr-multiply-coefficients": ["mul", "bare"],
  "expr-join-coefficients": ["join", "mul"],
  "expr-coefficients-without-letter": ["bare", "join"],
  "expr-variable-squared-when-added": ["square", "bare"],
};

function combine(r, tag) {
  const [first, second] = COMBINE_PAIRS[tag];
  const v = pick(r, LETTERS);
  const a = int(r, 2, 9);
  const b = int(r, 2, 9);
  const base = `${a}*${v} + ${b}*${v}`;
  return make(r, {
    v,
    base,
    stem: `Which expression is equivalent to ${term(base)}?`,
    stemEs: `¿Qué expresión es equivalente a ${term(base)}?`,
    why: `${a} of something plus ${b} more of the same thing is ${a + b} of it: ${term(`${a + b}*${v}`)}.`,
    whyEs: `${a} de algo más ${b} más de lo mismo son ${a + b} de eso: ${term(`${a + b}*${v}`)}.`,
    answer: { expr: `${a + b}*${v}` },
    wrongs: [COMBINE_KINDS[first](a, b, v), COMBINE_KINDS[second](a, b, v)],
  });
}

function lone(r) {
  const v = pick(r, LETTERS);
  const a = int(r, 2, 8);
  const base = `${a}*${v} + ${v}`;
  return make(r, {
    v,
    base,
    stem: `Which expression is equivalent to ${term(base)}?`,
    stemEs: `¿Qué expresión es equivalente a ${term(base)}?`,
    why: `A lone ${v} is 1 of ${v}, so ${a} of them plus 1 more is ${a + 1}${v}.`,
    whyEs: `Una ${v} sola es 1 de ${v}, así que ${a} de ellas más 1 son ${a + 1}${v}.`,
    answer: { expr: `${a + 1}*${v}` },
    wrongs: [
      { expr: `${a}*${v}`, tag: "expr-variable-coefficient-one" },
      { expr: `${a + 1}`, tag: "expr-coefficients-without-letter" },
    ],
  });
}

function withConstant(r, tag) {
  const v = pick(r, LETTERS);
  const a = int(r, 2, 9);
  const b = int(r, 2, 9);
  const c = int(r, 2, 9);
  const base = `${a}*${v} + ${c} + ${b}*${v}`;
  const second =
    tag === "expr-drop-constant"
      ? { expr: `${a + b + c}*${v}`, tag: "expr-combine-unlike-terms" }
      : { expr: `${a + b}*${v}`, tag: "expr-drop-constant" };
  const first =
    tag === "expr-drop-constant"
      ? { expr: `${a + b}*${v}`, tag: "expr-drop-constant" }
      : { expr: `${a + b + c}*${v}`, tag: "expr-combine-unlike-terms" };
  return make(r, {
    v,
    base,
    stem: `Simplify ${term(base)}.`,
    stemEs: `Simplifica ${term(base)}.`,
    why: `Add the ${v}-terms: ${a}${v} + ${b}${v} = ${a + b}${v}. The ${c} has no letter, so it stays as its own term.`,
    whyEs: `Suma los términos con ${v}: ${a}${v} + ${b}${v} = ${a + b}${v}. El ${c} no tiene letra, así que queda como su propio término.`,
    answer: { expr: `${a + b}*${v} + ${c}` },
    wrongs: [first, second],
  });
}

function signFlip(r) {
  const v = pick(r, LETTERS);
  const a = int(r, 2, 8);
  const b = int(r, 2, 8);
  const c = int(r, 6, 9);
  const d = int(r, 2, 5);
  const base = `${a}*${v} + ${c} + ${b}*${v} - ${d}`;
  return make(r, {
    v,
    base,
    stem: `Simplify ${term(base)}.`,
    stemEs: `Simplifica ${term(base)}.`,
    why: `The ${v}-terms add to ${a + b}${v}. The plain numbers are ${c} and −${d}, which combine to ${c - d}.`,
    whyEs: `Los términos con ${v} suman ${a + b}${v}. Los números solos son ${c} y −${d}, que se combinan en ${c - d}.`,
    answer: { expr: `${a + b}*${v} + ${c - d}` },
    wrongs: [
      { expr: `${a + b}*${v} + ${c + d}`, tag: "expr-constant-sign-flip" },
      { expr: `${a + b}*${v} + ${c}`, tag: "expr-drop-constant" },
    ],
  });
}

function likeTerms(r) {
  const v = pick(r, LETTERS);
  const a = int(r, 2, 9);
  const b = int(r, 2, 9);
  const c = int(r, 2, 9);
  const expr = `${a}${v} + ${c} + ${b}${v}`;
  const choices = [
    {
      text: `${a}${v} and ${c}`,
      es: `${a}${v} y ${c}`,
      tag: "expr-like-terms-by-position",
      left: `${a}*${v}`,
      right: `${c}`,
      expected: false,
    },
    {
      text: `${a}${v} and ${b}${v}`,
      es: `${a}${v} y ${b}${v}`,
      tag: null,
      left: `${a}*${v}`,
      right: `${b}*${v}`,
      expected: true,
    },
    {
      text: `${a}${v} + ${c} and ${b}${v}`,
      es: `${a}${v} + ${c} y ${b}${v}`,
      tag: "expr-group-terms-as-like",
      left: `${a}*${v} + ${c}`,
      right: `${b}*${v}`,
      expected: false,
    },
  ];
  const order = shuffle(r, choices);
  return {
    stem: {
      en: `In ${expr}, which terms are like terms?`,
      es: `En ${expr}, ¿qué términos son semejantes?`,
    },
    choices: order.map((c2) => ({ en: c2.text, es: c2.es, tag: c2.tag, correct: c2.expected })),
    explanation: {
      en: `${a}${v} and ${b}${v} both have the letter ${v}. The ${c} has no letter.`,
      es: `${a}${v} y ${b}${v} tienen la letra ${v}. El ${c} no tiene letra.`,
    },
    check: order.map((c2, i) => ({
      choiceIndex: i,
      role: c2.expected ? "answer" : "distractor",
      kind: "like-terms",
      left: c2.left,
      right: c2.right,
      expected: c2.expected,
    })),
  };
}

function evaluateFamily(r, tag) {
  const v = pick(r, LETTERS);
  const a = int(r, 2, 6);
  const b = int(r, 2, 9);
  const k = int(r, 2, 7);
  const base = `${a}*${v} + ${b}`;
  const kinds = {
    "expr-substitute-concatenate": { expr: `${Number(`${a}${k}`) + b}`, tag },
    "expr-term-read-as-sum": { expr: `${a + k + b}`, tag },
    "expr-add-before-multiply": { expr: `${(a + b) * k}`, tag },
  };
  const others = {
    "expr-substitute-concatenate": "expr-term-read-as-sum",
    "expr-term-read-as-sum": "expr-substitute-concatenate",
    "expr-add-before-multiply": "expr-term-read-as-sum",
  };
  return make(r, {
    v,
    base,
    values: { [v]: k },
    stem: `What is the value of ${term(base)} when ${v} = ${k}?`,
    stemEs: `¿Cuál es el valor de ${term(base)} cuando ${v} = ${k}?`,
    why: `${a}${v} means ${a} × ${v}. With ${v} = ${k}: ${a} × ${k} + ${b} = ${a * k + b}.`,
    whyEs: `${a}${v} significa ${a} × ${v}. Con ${v} = ${k}: ${a} × ${k} + ${b} = ${a * k + b}.`,
    answer: { expr: `${a * k + b}` },
    wrongs: [kinds[tag], kinds[others[tag]]],
  });
}

function distribute(r) {
  const v = pick(r, LETTERS);
  const a = int(r, 2, 6);
  const b = int(r, 2, 8);
  const base = `${a}*(${v} + ${b})`;
  return make(r, {
    v,
    base,
    stem: `Which expression is equivalent to ${a}(${v} + ${b})?`,
    stemEs: `¿Qué expresión es equivalente a ${a}(${v} + ${b})?`,
    why: `The ${a} multiplies every term inside: ${a} × ${v} and ${a} × ${b}, so ${a}${v} + ${a * b}.`,
    whyEs: `El ${a} multiplica cada término de adentro: ${a} × ${v} y ${a} × ${b}, así que ${a}${v} + ${a * b}.`,
    answer: { expr: `${a}*${v} + ${a * b}` },
    wrongs: [
      { expr: `${a}*${v} + ${b}`, tag: "algebra-distributive-partial" },
      { expr: `${a + b}*${v}`, tag: "expr-combine-unlike-terms" },
    ],
  });
}

function swap(r) {
  const v = pick(r, LETTERS);
  const a = int(r, 2, 8);
  const c = int(r, 2, 8);
  const base = `${c} + ${a}*${v}`;
  return make(r, {
    v,
    base,
    stem: `Which expression is equivalent to ${c} + ${a}${v}?`,
    stemEs: `¿Qué expresión es equivalente a ${c} + ${a}${v}?`,
    why: `Addition can be reordered: ${c} + ${a}${v} = ${a}${v} + ${c}. The ${a} still belongs with the ${v}.`,
    whyEs: `La suma se puede reordenar: ${c} + ${a}${v} = ${a}${v} + ${c}. El ${a} sigue yendo con la ${v}.`,
    answer: { expr: `${a}*${v} + ${c}` },
    wrongs: [
      { expr: `${c}*${v} + ${a}`, tag: "expr-swap-coefficient-constant" },
      { expr: `${a + c}*${v}`, tag: "expr-combine-unlike-terms" },
    ],
  });
}

// ---- words to expressions ------------------------------------------------------------------------

const TRANSLATE = {
  "op-multiplied-instead-of-added": (r) => moreThan(r, "mul"),
  "expr-translate-subtract-for-more": (r) => moreThan(r, "sub"),
  "op-added-instead-of-multiplied": (r) => perHour(r, "add"),
  "op-divided-instead-of-multiplied": (r) => perHour(r, "div"),
  "op-reversed-subtraction": lessThan,
};

function moreThan(r, kind) {
  const v = pick(r, LETTERS);
  const k = int(r, 3, 9);
  const first =
    kind === "mul"
      ? { expr: `${k}*${v}`, tag: "op-multiplied-instead-of-added" }
      : { expr: `${v} - ${k}`, tag: "expr-translate-subtract-for-more" };
  const second =
    kind === "mul"
      ? { expr: `${v} - ${k}`, tag: "expr-translate-subtract-for-more" }
      : { expr: `${k}*${v}`, tag: "op-multiplied-instead-of-added" };
  return make(r, {
    v,
    base: `${v} + ${k}`,
    stem: `Which expression means "${k} more than a number ${v}"?`,
    stemEs: `¿Qué expresión significa "${k} más que un número ${v}"?`,
    why: `"More than" says the amount goes up, so ${k} is added to ${v}.`,
    whyEs: `"Más que" dice que la cantidad aumenta, así que ${k} se suma a ${v}.`,
    answer: { expr: `${v} + ${k}` },
    wrongs: [first, second],
  });
}

function lessThan(r) {
  const v = pick(r, LETTERS);
  const k = int(r, 3, 9);
  return make(r, {
    v,
    base: `${v} - ${k}`,
    stem: `Which expression means "${k} less than a number ${v}"?`,
    stemEs: `¿Qué expresión significa "${k} menos que un número ${v}"?`,
    why: `"Less than" takes ${k} away from the number, so the number comes first: ${v} − ${k}.`,
    whyEs: `"Menos que" quita ${k} al número, así que el número va primero: ${v} − ${k}.`,
    answer: { expr: `${v} - ${k}` },
    wrongs: [
      { expr: `${k} - ${v}`, tag: "op-reversed-subtraction" },
      { expr: `${v} + ${k}`, tag: "op-added-instead-of-multiplied" },
    ],
  });
}

function perHour(r, kind) {
  const v = "t";
  const k = int(r, 3, 12);
  const first =
    kind === "add"
      ? { expr: `${v} + ${k}`, tag: "op-added-instead-of-multiplied" }
      : { expr: `${v} / ${k}`, tag: "op-divided-instead-of-multiplied" };
  const second =
    kind === "add"
      ? { expr: `${v} / ${k}`, tag: "op-divided-instead-of-multiplied" }
      : { expr: `${v} + ${k}`, tag: "op-added-instead-of-multiplied" };
  return make(r, {
    v,
    base: `${k}*${v}`,
    stem: `A studio charges $${k} per hour. Which expression gives the cost of ${v} hours?`,
    stemEs: `Un estudio cobra $${k} por hora. ¿Qué expresión da el costo de ${v} horas?`,
    why: `Each hour costs $${k}, so ${v} hours cost ${k} × ${v}.`,
    whyEs: `Cada hora cuesta $${k}, así que ${v} horas cuestan ${k} × ${v}.`,
    answer: { expr: `${k}*${v}` },
    wrongs: [first, second],
  });
}

// ---- order of operations and testing values ------------------------------------------------------

function order(r, tag) {
  const a = int(r, 2, 8);
  const b = int(r, 2, 6);
  const c = int(r, 2, 4);
  const withExp = tag === "exponent-as-multiplication";
  const baseText = withExp ? `${a} + ${b} * ${c}^2` : `${a} + ${b} * ${c}`;
  const answer = withExp ? a + b * c * c : a + b * c;
  const targeted = withExp ? a + b * (c * 2) : (a + b) * c;
  const other = withExp ? (a + b) * c * c : a + b + c;
  const otherTag = withExp ? "expr-add-before-multiply" : "expr-term-read-as-sum";
  return make(r, {
    v: "n",
    base: baseText,
    values: { n: 1 },
    stem: `What is ${show(baseText)}?`,
    stemEs: `¿Cuánto es ${show(baseText)}?`,
    why: withExp
      ? `Work the power first (${c}² = ${c * c}), then multiply by ${b}, then add ${a}: ${answer}.`
      : `Multiplication comes before addition: ${b} × ${c} first, then add ${a}: ${answer}.`,
    whyEs: withExp
      ? `Primero la potencia (${c}² = ${c * c}), luego multiplica por ${b} y después suma ${a}: ${answer}.`
      : `La multiplicación va antes que la suma: primero ${b} × ${c}, luego suma ${a}: ${answer}.`,
    answer: { expr: `${answer}` },
    wrongs: [
      { expr: `${targeted}`, tag },
      { expr: `${other}`, tag: otherTag },
    ],
  });
}

function testValue(r, tag = "expr-test-value-ignored") {
  const p = int(r, 3, 6);
  const q = int(r, 1, 4);
  const s = p + 1;
  const x = int(r, 2, 4);
  const v1 = p * x + q;
  const v2 = s * x;
  if (v1 === v2) return null;
  const left = `${p}*x + ${q}`;
  const right = `${s}*x`;
  const at = x;
  const opts = [
    { en: "They are not equivalent", es: "No son equivalentes", tag: null, correct: true },
    {
      en: "They are equivalent",
      es: "Son equivalentes",
      tag: "expr-test-value-ignored",
      correct: false,
    },
    tag === "expr-counterexample-not-evidence"
      ? {
          en: "The test shows nothing at all",
          es: "La prueba no muestra nada",
          tag,
          correct: false,
        }
      : { en: `Both equal ${v1}`, es: `Ambas son iguales a ${v1}`, tag, correct: false },
  ];
  const ordered = shuffle(r, opts);
  return {
    stem: {
      en: `Sam tests x = ${x}. He finds ${p}x + ${q} = ${v1} and ${s}x = ${v2}. What does this show?`,
      es: `Sam prueba x = ${x}. Encuentra ${p}x + ${q} = ${v1} y ${s}x = ${v2}. ¿Qué muestra esto?`,
    },
    choices: ordered.map(({ en, es, tag, correct }) => ({ en, es, tag, correct })),
    explanation: {
      en: `At x = ${x} the two expressions give ${v1} and ${v2}. Different values for the same number mean they are not equivalent.`,
      es: `Con x = ${x} las dos expresiones dan ${v1} y ${v2}. Valores distintos para el mismo número significan que no son equivalentes.`,
    },
    check: ordered.map((o, i) => ({
      choiceIndex: i,
      role: o.correct ? "answer" : "distractor",
      kind: "different",
      left,
      right,
      variable: "x",
      at,
    })),
  };
}

// ---- naming a property ---------------------------------------------------------------------------

/**
 * Which property does an equation show? The equation itself is CAS-checked (both sides equal); that the name fits
 * the shape is by construction of the three shapes below, which is why only the answer carries a check.
 */
function propertyName(r) {
  const v = pick(r, LETTERS);
  const a = int(r, 2, 9);
  const b = int(r, 2, 9);
  const shapes = {
    dist: {
      en: "Distributive",
      es: "Distributiva",
      left: `${a}*(${v} + ${b})`,
      right: `${a}*${v} + ${a * b}`,
      why: `The ${a} is multiplied by each term inside the parentheses.`,
      whyEs: `El ${a} se multiplica por cada término dentro del paréntesis.`,
    },
    comm: {
      en: "Commutative",
      es: "Conmutativa",
      left: `${v} + ${a}`,
      right: `${a} + ${v}`,
      why: "The order of the terms changes, but the sum stays the same.",
      whyEs: "El orden de los términos cambia, pero la suma sigue igual.",
    },
    assoc: {
      en: "Associative",
      es: "Asociativa",
      left: `(${v} + ${a}) + ${b}`,
      right: `${v} + (${a} + ${b})`,
      why: "The grouping changes, but the order of the terms stays the same.",
      whyEs: "La agrupación cambia, pero el orden de los términos sigue igual.",
    },
  };
  const names = [...Object.keys(shapes), "ident"];
  const shown = shapes[pick(r, Object.keys(shapes))];
  const others = shuffle(
    r,
    names
      .map((n) => (n === "ident" ? { en: "Identity", es: "Identidad" } : shapes[n]))
      .filter((o) => o.en !== shown.en),
  ).slice(0, 2);
  const res = check(shown.left, shown.right);
  if (res.status !== "equivalent") return null;
  const all = shuffle(r, [
    { en: shown.en, es: shown.es, tag: null, correct: true },
    ...others.map((o) => ({ en: o.en, es: o.es, tag: "expr-property-by-surface", correct: false })),
  ]);
  return {
    stem: {
      en: `Which property is shown: ${term(shown.left)} = ${term(shown.right)}?`,
      es: `¿Qué propiedad se muestra: ${term(shown.left)} = ${term(shown.right)}?`,
    },
    choices: all,
    explanation: { en: shown.why, es: shown.whyEs },
    check: [
      {
        choiceIndex: all.findIndex((c) => c.correct),
        role: "answer",
        kind: "equivalent",
        left: shown.left,
        right: shown.right,
      },
    ],
  };
}

/** Which radar ids can be practised, and how. */
const BUILDERS = {
  ...Object.fromEntries(Object.keys(COMBINE_PAIRS).map((t) => [t, (r) => combine(r, t)])),
  "expr-variable-coefficient-one": lone,
  "expr-drop-constant": (r) => withConstant(r, "expr-drop-constant"),
  "expr-combine-unlike-terms": (r) => withConstant(r, "expr-combine-unlike-terms"),
  "expr-constant-sign-flip": signFlip,
  "expr-like-terms-by-position": (r) => likeTerms(r),
  "expr-group-terms-as-like": (r) => likeTerms(r),
  "expr-substitute-concatenate": (r) => evaluateFamily(r, "expr-substitute-concatenate"),
  "expr-term-read-as-sum": (r) => evaluateFamily(r, "expr-term-read-as-sum"),
  "expr-add-before-multiply": (r) => evaluateFamily(r, "expr-add-before-multiply"),
  "algebra-distributive-partial": distribute,
  "expr-swap-coefficient-constant": swap,
  "exponent-as-multiplication": (r) => order(r, "exponent-as-multiplication"),
  "order-of-operations-left-to-right": (r) => order(r, "order-of-operations-left-to-right"),
  "expr-property-by-surface": propertyName,
  "expr-test-value-ignored": (r) => testValue(r, "expr-test-value-ignored"),
  "expr-counterexample-not-evidence": (r) => testValue(r, "expr-counterexample-not-evidence"),
  ...TRANSLATE,
};

export const PRACTICE_TAGS = Object.freeze(Object.keys(BUILDERS));
export const canPractice = (tag) => Object.hasOwn(BUILDERS, tag);

/**
 * Three distinct, CAS-verified problems for one named misconception. `avoid` is a list of stems (the lesson's
 * own problems) the set must not repeat. Returns null for a tag with no template, and throws if a template
 * cannot produce a valid problem, so a broken template fails the build instead of reaching a family.
 */
export function buildMiniPractice(tag, seed, { avoid = [], count = MINI_PRACTICE_COUNT } = {}) {
  const builder = BUILDERS[tag];
  if (!builder) return null;
  const r = mulberry32(seed ^ hashTag(tag));
  const taken = new Set(avoid.map(itemKey));
  const problems = [];
  for (let tries = 0; tries < 400 && problems.length < count; tries++) {
    const p = builder(r);
    if (!p) continue;
    const key = itemKey(p.stem.en);
    if (taken.has(key)) continue;
    taken.add(key);
    problems.push({ id: `${tag}:${seed}:${problems.length + 1}`, ...p });
  }
  if (problems.length < count)
    throw new Error(`mini-practice for ${tag} could not build ${count} problems`);
  return { tag, seed, problems };
}

function hashTag(tag) {
  let h = 2166136261;
  for (const ch of tag) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
