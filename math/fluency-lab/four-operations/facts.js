// Four Operations: basic facts. Pure (no page, no storage), so the fact map, the rounds and the tests agree.
// A fact is the pair (a, b). Subtraction and division are the same pair read backwards, so each operation
// keeps its own record: knowing 3 × 4 does not mean a learner is ready for 12 ÷ 3.
import { T } from "./core.js";

const SIGNS = { addition: "+", subtraction: "−", multiplication: "×", division: "÷" };
export const SOLID = 3;

export const factTop = (op, grade) => (op === "addition" || op === "subtraction" ? (grade === 0 ? 5 : 10) : grade !== null && grade <= 3 ? 10 : 12);
export const factKey = (a, b) => `${a},${b}`;

export function fact(op, a, b) {
  const [prompt, answer] =
    op === "addition" ? [`${a} + ${b}`, a + b]
    : op === "subtraction" ? [`${a + b} − ${a}`, b]
    : op === "multiplication" ? [`${a} × ${b}`, a * b]
    : [`${a * b} ÷ ${a}`, b];
  return { op, a, b, key: factKey(a, b), prompt, answer };
}

// The same fact with a number missing (adding and multiplying only; the others are already the reverse).
export const canHide = (op, a) => op === "addition" || (op === "multiplication" && a !== 0);
export const asked = (f, missing) =>
  missing && canHide(f.op, f.a) ? { ...f, prompt: `${f.a} ${SIGNS[f.op]} ? = ${f.answer}`, answer: f.b } : { ...f, prompt: `${f.prompt} = ?` };

export function allFacts(op, top, family = null) {
  const out = [];
  for (let a = op === "division" ? 1 : 0; a <= top; a += 1)
    for (let b = 0; b <= top; b += 1) {
      // A family is every fact built on one number: either factor or addend, or the part you remove / divide by.
      if (family !== null && a !== family && !((op === "addition" || op === "multiplication") && b === family)) continue;
      out.push(fact(op, a, b));
    }
  return out;
}

// state: [times tried, times right on the first try, right-in-a-row]
export function status(state) {
  if (!state || !state[0]) return "new";
  if (state[2] >= SOLID) return "solid";
  return state[2] >= 1 ? "growing" : "shaky";
}

export function noteFact(state, correct) {
  const [n, ok, streak] = state || [0, 0, 0];
  return [n + 1, ok + (correct ? 1 : 0), correct ? Math.min(streak + 1, 9) : 0];
}

export function factCounts(op, records, top) {
  const counts = { new: 0, shaky: 0, growing: 0, solid: 0, total: 0 };
  for (const f of allFacts(op, top)) {
    counts[status(records?.[f.key])] += 1;
    counts.total += 1;
  }
  return counts;
}

// New facts arrive easiest first: the ones with a pattern to lean on, then the rest by size.
const ease = (f) => {
  const has = (n) => f.a === n || f.b === n;
  if (has(0) || has(1)) return 0;
  if (has(2) || has(10)) return 1;
  if (has(5) || f.a === f.b) return 2;
  return 3;
};

// A short round: shaky facts first, then growing ones, a few solid ones to keep them, and new facts to fill.
export function nextRound(op, records, { top, family = null, size = 12, random = Math.random }) {
  const pool = allFacts(op, top, family).map((f) => ({ f, state: records?.[f.key], tie: random() }));
  const of = (name) => pool.filter((x) => status(x.state) === name).sort((x, y) => x.tie - y.tie);
  const fresh = of("new").sort((x, y) => ease(x.f) - ease(y.f) || x.tie - y.tie);
  const solid = of("solid");
  const picked = [...of("shaky").slice(0, Math.ceil(size / 2)), ...of("growing").slice(0, Math.ceil(size / 3))];
  picked.push(...solid.slice(0, Math.min(Math.floor(size / 4), size - picked.length)));
  picked.push(...fresh.slice(0, Math.max(0, size - picked.length)));
  const used = new Set(picked.map((x) => x.f.key));
  for (const x of [...pool].sort((p, q) => p.tie - q.tie)) {
    if (picked.length >= size) break;
    if (!used.has(x.f.key)) picked.push(x);
  }
  return picked.slice(0, size).map((x) => ({ x, order: random() })).sort((p, q) => p.order - q.order).map((p) => p.x.f);
}

// A missed fact comes back once, a few facts later, while the strategy is still fresh.
export function bringBack(queue, index, gap = 3) {
  const f = queue[index];
  if (queue.filter((q) => q.key === f.key).length > 1) return queue;
  const at = Math.min(queue.length, index + 1 + gap);
  return [...queue.slice(0, at), f, ...queue.slice(at)];
}

export function tip(f) {
  const { op, a, b } = f;
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  if (op === "addition") {
    if (small === 0) return T("Adding 0 keeps the number the same.", "Sumar 0 deja el número igual.");
    if (small <= 2) return T(`Start at ${big} and count on ${small}.`, `Empieza en ${big} y cuenta ${small} más.`);
    if (a === b) return T(`This is a double: two groups of ${a}.`, `Es un doble: dos grupos de ${a}.`);
    if (big - small === 1) return T(`Near double: ${small} + ${small} = ${small * 2}, then 1 more.`, `Casi doble: ${small} + ${small} = ${small * 2}, y 1 más.`);
    if (a + b > 10 && big < 10) return T(`Make ten: ${big} + ${10 - big} = 10, then add the other ${small - (10 - big)}.`, `Forma diez: ${big} + ${10 - big} = 10, y suma los otros ${small - (10 - big)}.`);
    return T(`Start at ${big} and count on ${small}.`, `Empieza en ${big} y cuenta ${small} más.`);
  }
  if (op === "subtraction") return T(`Think addition: ${a} + what number = ${a + b}?`, `Piensa en la suma: ¿${a} + qué número = ${a + b}?`);
  if (op === "division") return T(`Think multiplication: ${a} × what number = ${a * b}?`, `Piensa en la multiplicación: ¿${a} × qué número = ${a * b}?`);
  if (small === 0) return T("Zero groups, or groups of zero, make 0.", "Cero grupos, o grupos de cero, dan 0.");
  if (small === 1) return T("One group of a number is that number.", "Un grupo de un número es ese número.");
  const other = (n) => (a === n ? b : a);
  if (a === 2 || b === 2) return T(`Double ${other(2)}.`, `El doble de ${other(2)}.`);
  if (a === 10 || b === 10) return T(`${other(10)} tens.`, `${other(10)} decenas.`);
  if (a === 5 || b === 5) return T(`Half of ${other(5)} × 10.`, `La mitad de ${other(5)} × 10.`);
  if (a === 9 || b === 9) return T(`Ten groups, take one group away: ${other(9)} × 10 − ${other(9)}.`, `Diez grupos, quita un grupo: ${other(9)} × 10 − ${other(9)}.`);
  if (a === 4 || b === 4) return T(`Double, then double again: ${other(4)} → ${other(4) * 2} → ?`, `El doble y otra vez el doble: ${other(4)} → ${other(4) * 2} → ?`);
  const part = small > 5 ? 5 : Math.ceil(small / 2);
  return T(`Split it: ${big} × ${part} and ${big} × ${small - part}, then add.`, `Sepáralo: ${big} × ${part} y ${big} × ${small - part}, y suma.`);
}

// One suggestion for what to do next on a skill, from the learner's own first tries.
export function suggest({ tries = 0, right = 0, missed = 0, hasNext = false }) {
  if (missed >= 3) return "review";
  if (tries < 6) return "guided";
  if (right / tries < 0.8) return "guided";
  if (tries < 16) return "independent";
  return hasNext ? "next" : "mixed";
}
