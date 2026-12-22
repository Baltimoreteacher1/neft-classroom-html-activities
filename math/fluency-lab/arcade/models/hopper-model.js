// Island Hopper: a number line of islands, a hand of jump cards, storm islands to avoid. Positions are whole steps;
// `unit` says what one step is worth, so fractions and decimals stay exact.
import { L, between, fractionText, oneOf, shuffled } from "../kit.js";

export const LEVELS = 6;
const add = (v, label) => ({ kind: "add", v, label });
const mul = (v, label) => ({ kind: "mul", v, label });
export const applyCard = (pos, card) => (card.kind === "mul" ? pos * card.v : pos + card.v) || 0;

const signed = (v) => (v < 0 ? `− ${-v}` : `+ ${v}`);
const frac = (n, d, unit) => add((n * unit) / d, `+ ${n}/${d}`);

// Per grade: the line, how an island is labelled, and the cards that can turn up.
export function lineFor(grade, rng = Math.random) {
  if (grade === 0) return { min: 0, max: 10, text: String, cards: [1, 2, 3, 4, -1, -2].map((v) => add(v, signed(v))) };
  if (grade === 1) return { min: 0, max: 20, text: String, cards: [2, 3, 4, 5, 6, 9, 10, -1, -2, -3].map((v) => add(v, signed(v))) };
  if (grade === 2) return { min: 0, max: 20, text: (p) => String(p * 5), cards: [1, 2, 4, 5, 6, 8, -1, -2, -4].map((v) => add(v, signed(v * 5))) };
  if (grade === 3) {
    const f = oneOf([3, 4, 6, 7, 8], rng);
    return { min: 0, max: 20, text: (p) => String(p * f), cards: [2, 3, 4, 5, 6, 7, 8].map((v) => add(v, `+ ${v} × ${f}`)).concat([-1, -2].map((v) => add(v, `− ${-v} × ${f}`))) };
  }
  if (grade === 4) return { min: 0, max: 16, text: (p) => fractionText(p, 8), cards: [frac(1, 8, 8), frac(3, 8, 8), frac(5, 8, 8), frac(7, 8, 8), frac(1, 4, 8), frac(3, 4, 8), frac(1, 2, 8), add(-1, "− 1/8"), add(-3, "− 3/8")] };
  if (grade === 5) return { min: 0, max: 24, text: (p) => fractionText(p, 12), cards: [frac(1, 2, 12), frac(1, 3, 12), frac(2, 3, 12), frac(1, 4, 12), frac(3, 4, 12), frac(1, 6, 12), frac(5, 6, 12), add(-3, "− 1/4"), add(-4, "− 1/3")] };
  const whole = { min: -12, max: 12, text: (p) => String(p).replace("-", "−") };
  if (grade === 6) return { ...whole, words: true, cards: [add(2, "2 →"), add(3, "3 →"), add(5, "5 →"), add(7, "7 →"), add(-2, "← 2"), add(-4, "← 4"), add(-6, "← 6"), mul(-1, "±")] };
  const integers = [add(-3, "+ (−3)"), add(-5, "+ (−5)"), add(-8, "+ (−8)"), add(4, "− (−4)"), add(2, "− (−2)"), add(7, "− (−7)"), add(6, "+ 6"), add(-6, "− 6")];
  if (grade === 7) return { ...whole, cards: [...integers, mul(-1, "× (−1)")] };
  return { ...whole, cards: [...integers, mul(-1, "× (−1)"), mul(2, "× 2"), mul(-2, "× (−2)"), add(4, "+ √16"), add(-8, "− 2³"), add(9, "+ 3²")] };
}

// Follow a path of cards from the start. The trip ends early in open water or on a storm island.
export function travel(level, path) {
  const stops = [level.start];
  for (const index of path) {
    const next = applyCard(stops.at(-1), level.cards[index]);
    stops.push(next);
    if (next < level.min || next > level.max) return { stops, end: "water" };
    if (level.storms.includes(next)) return { stops, end: "storm" };
  }
  return { stops, end: stops.at(-1) === level.goal ? "goal" : "short" };
}

// Every path (each card once) that reaches the goal, shortest first.
export function solutions(level) {
  const found = [];
  const walk = (path) => {
    const { end } = travel(level, path);
    if (end === "goal" && path.length) found.push(path);
    if (end === "goal" || end === "water" || end === "storm") return;
    for (let i = 0; i < level.cards.length; i += 1) if (!path.includes(i)) walk([...path, i]);
  };
  walk([]);
  return found.sort((a, b) => a.length - b.length);
}

export function makeLevel(grade, number, rng = Math.random, line = lineFor(grade, rng)) {
  const need = number < 2 ? 2 : grade === 0 || number < 4 ? 2 + (number % 2) : 3;
  const hand = Math.min(line.cards.length, need + 1 + Math.min(1, Math.floor(number / 2)));
  for (let tries = 0; tries < 4000; tries += 1) {
    const cards = shuffled(line.cards, rng).slice(0, hand);
    const start = line.min < 0 ? between(-6, 6, rng) : between(0, Math.floor((line.max - line.min) / 4), rng);
    const secret = Array.from({ length: need }, (_, i) => i);
    const bare = { ...line, cards, start, goal: null, storms: [] };
    const { stops, end } = travel(bare, secret);
    const goal = stops.at(-1);
    if (end !== "short" || new Set(stops).size !== stops.length || Math.abs(goal - start) < 2) continue;
    const free = [];
    for (let p = line.min; p <= line.max; p += 1) if (!stops.includes(p)) free.push(p);
    // Storms sit first on islands a shorter or different route would use, so the order of the cards matters.
    const other = new Set(solutions({ ...bare, goal }).flatMap((path) => travel({ ...bare, goal }, path).stops.slice(1, -1)));
    const storms = [...shuffled(free.filter((p) => other.has(p)), rng), ...shuffled(free.filter((p) => !other.has(p)), rng)].slice(0, Math.min(4, number));
    const level = { ...line, cards: shuffled(cards, rng), start, goal, storms };
    const answer = solutions(level);
    if (answer.length && answer[0].length === need) return level;
  }
  throw new Error(`No island level found for grade ${grade}, level ${number}`);
}

export const cardSpoken = (card, line) =>
  line.words
    ? card.kind === "mul"
      ? L("Jump to the opposite number", "Salta al número opuesto")
      : card.v > 0
        ? L(`${card.v} right`, `${card.v} a la derecha`)
        : L(`${-card.v} left`, `${-card.v} a la izquierda`)
    : L(card.label, card.label);

// One jump, told as a true statement. Arrow cards are moves, not operations, so grade 6 reads them in words.
export function jumpTold(level, from, card, to) {
  const [a, b] = [level.text(from), level.text(to)];
  if (!level.words) return L(`${a} ${card.label} = ${b}`, `${a} ${card.label} = ${b}`);
  if (card.kind === "mul") return L(`The opposite of ${a} is ${b}`, `El opuesto de ${a} es ${b}`);
  const n = Math.abs(card.v);
  return L(`From ${a}, ${n} ${card.v > 0 ? "right" : "left"} is ${b}`, `Desde ${a}, ${n} a la ${card.v > 0 ? "derecha" : "izquierda"} es ${b}`);
}
