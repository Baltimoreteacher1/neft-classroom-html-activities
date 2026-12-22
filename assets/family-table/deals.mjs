// Math at the table: the rounds a pair of players is dealt, and what a wrong answer means.
//
// Pure ES module (no DOM). A table number (10 to 99) always deals the same three rounds, so two phones that hold the
// same number show matching cards without ever talking to each other or to a server.

export const TABLE_MIN = 10;
export const TABLE_MAX = 99;
export const isTable = (n) => Number.isInteger(n) && n >= TABLE_MIN && n <= TABLE_MAX;
/** A typed number. "2,5" is two and a half; "1,000" is one thousand. null for anything else. */
export function parseNumber(text) {
  let raw = String(text).trim();
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw)) raw = raw.replace(/,/g, "");
  else raw = raw.replace(/^(\d+),(\d{1,2})$/, "$1.$2");
  return /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : null;
}
export const newTable = (random = Math.random) =>
  TABLE_MIN + Math.floor(random() * (TABLE_MAX - TABLE_MIN + 1));

/** Small seeded generator (mulberry32): the same table number gives the same sequence on every device. */
export function seeded(seed) {
  let a = (seed * 0x9e3779b1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];

/* ---------------------------------------------------------------- vault (powers and expressions) -- */

/** Powers that would give away a practice answer (6⁴, 5²) or hide the usual mistake (2² = 2 × 2) are left out. */
const BANNED_POWERS = new Set(["6^4", "5^2", "2^2", "3^4"]);
function power(r, bases, exps) {
  for (;;) {
    const base = int(r, bases[0], bases[1]);
    const exponent = int(r, exps[0], exps[1]);
    if (!BANNED_POWERS.has(`${base}^${exponent}`)) return { base, exponent };
  }
}

/** Token rows drive the picture of the lock: { slot } is a hole the Builder fills, { text } is printed. */
export function vaultDeal(table) {
  const r = seeded(table);
  const p1 = power(r, [3, 6], [3, 4]);
  const p2 = power(r, [2, 5], [2, 3]);
  const factor = int(r, 2, 5);
  const inside = int(r, 2, 5);
  const second = int(r, 2, 4);
  const coefficient = int(r, 3, 9);
  const x = int(r, 2, 6);
  const constant = int(r, 2, 9);
  return [
    {
      kind: "power",
      parts: { ...p1 },
      tokens: [{ slot: "base" }, { slot: "exponent", sup: true }],
      value: p1.base ** p1.exponent,
    },
    {
      kind: "order",
      parts: { ...p2, factor, first: inside + second, second },
      tokens: [
        { slot: "base" },
        { slot: "exponent", sup: true },
        { text: "+" },
        { slot: "factor" },
        { text: "× (" },
        { slot: "first" },
        { text: "−" },
        { slot: "second" },
        { text: ")" },
      ],
      value: p2.base ** p2.exponent + factor * inside,
    },
    {
      kind: "evaluate",
      parts: { coefficient, constant, x },
      tokens: [
        { slot: "coefficient" },
        { text: "x" },
        { text: "+" },
        { slot: "constant" },
        { text: "x =", gap: true },
        { slot: "x" },
      ],
      value: coefficient * x + constant,
    },
  ];
}

/** Which slots do not match the Guide's card. */
export const wrongSlots = (round, entered) =>
  Object.keys(round.parts).filter((k) => entered[k] !== round.parts[k]);

/** Names the thinking behind a wrong total, so the page can ask a useful question. "" when it is right. */
export function vaultMistake(round, answer) {
  if (answer === round.value) return "";
  const p = round.parts;
  if (round.kind === "power") return answer === p.base * p.exponent ? "multiplied" : "again";
  if (round.kind === "order") {
    const inside = p.first - p.second;
    const pow = p.base ** p.exponent;
    if (answer === p.base * p.exponent + p.factor * inside) return "multiplied";
    if (answer === (pow + p.factor) * inside) return "leftToRight";
    if (answer === pow + p.factor * p.first - p.second) return "skippedParens";
    return "again";
  }
  if (answer === Number(`${p.coefficient}${p.x}`) + p.constant) return "digits";
  if (answer === (p.coefficient + p.constant) * p.x) return "joined";
  if (answer === p.coefficient + p.x + p.constant) return "added";
  return "again";
}

/* ---------------------------------------------------------------- pitcher (equivalent ratios) -- */

/** 2:3, 3:5 and 1:4 are the lesson's own practice numbers, so no table deals them. */
export const RECIPES = Object.freeze([
  [3, 4],
  [1, 3],
  [2, 5],
  [1, 2],
  [4, 5],
]);
export function pitcherDeal(table) {
  const r = seeded(table);
  const pool = [...RECIPES];
  const take = () => pool.splice(Math.floor(r() * pool.length), 1)[0];
  return ["batches", "total", "mix"].map((ask, i) => {
    const [mix, milk] = take();
    const batches = int(r, 2 + (i > 0 ? 1 : 0), 4);
    return { ask, mix, milk, batches, goalMix: mix * batches, goalMilk: milk * batches };
  });
}
/** What the Builder is told to make (the Guide's card holds the recipe). */
export function pitcherOrder(round) {
  if (round.ask === "batches") return round.batches;
  return round.ask === "total" ? round.goalMix + round.goalMilk : round.goalMix;
}
export function pitcherMistake(round, mix, milk) {
  if (mix === round.goalMix && milk === round.goalMilk) return "";
  if (!mix || !milk) return "empty";
  if (mix * round.milk === milk * round.mix) return "amount";
  if (mix * round.mix === milk * round.milk) return "swapped";
  if (mix > round.mix && mix - round.mix === milk - round.milk) return "added";
  return mix * round.milk > milk * round.mix ? "strong" : "weak";
}

/* ---------------------------------------------------------------- blueprint (triangle area) -- */

export const GRID = Object.freeze({ w: 12, h: 8 });
/** Base and height pairs used in the lesson's practice problems. */
const USED = new Set(["10x6", "12x7", "5x8", "9x4"]);
function triangle(r) {
  for (;;) {
    const base = int(r, 5, 10);
    const height = int(r, 3, 7);
    if ((base * height) % 2 === 0 && base !== height && !USED.has(`${base}x${height}`))
      return { base, height };
  }
}
/** Whole-number right triangles, so every slanted side printed on a card is exactly true. */
const LEANS = [
  { run: 3, height: 4, slant: 5 },
  { run: 4, height: 3, slant: 5 },
  { run: 6, height: 8, slant: 10 },
];
export function blueprintDeal(table) {
  const r = seeded(table);
  const one = triangle(r);
  let two = triangle(r);
  while (two.base === one.base && two.height === one.height) two = triangle(r);
  const lean = pick(r, LEANS);
  const bases = [6, 7, 8, 9, 10, 11].filter(
    (b) =>
      b >= lean.run &&
      (b * lean.height) % 2 === 0 &&
      b !== lean.slant &&
      b !== lean.height &&
      !USED.has(`${b}x${lean.height}`),
  );
  const base = pick(r, bases);
  return [
    { ask: "area", ...one, top: int(r, 1, one.base - 1), area: (one.base * one.height) / 2 },
    { ask: "height", ...two, top: int(r, 1, two.base - 1), area: (two.base * two.height) / 2 },
    {
      ask: "slant",
      base,
      height: lean.height,
      top: lean.run,
      slant: lean.slant,
      area: (base * lean.height) / 2,
    },
  ];
}
/** Checks the drawn triangle. The top point may be anywhere: that is the point of the game. */
export function shapeMistake(round, base, height) {
  if (base === round.base && height === round.height) return "";
  if (base === round.height && height === round.base) return "swapped";
  if (round.slant && height === round.slant) return "slant";
  if (base !== round.base) return "base";
  return base * height === round.area ? "noHalf" : "height";
}
export function areaMistake(round, answer) {
  if (answer === round.area) return "";
  if (answer === round.base * round.height) return "noHalf";
  if (round.slant && answer === (round.base * round.slant) / 2) return "slant";
  if (answer === round.base + round.height) return "added";
  return "again";
}

export const DEALS = Object.freeze({
  vault: vaultDeal,
  pitcher: pitcherDeal,
  blueprint: blueprintDeal,
});
