// Corner Kitchen Arcade — order generation and checks. Pure: no DOM, injectable rng.
export const SHIFTS = 3;
export const ORDERS_PER_SHIFT = 3; // matches the kitchen-oven Rive "orders" range 0..3
export const TASTE_MAX = 10;
export const SHELF_KINDS = ["x2", "x", "y", ""];

const rand = (lo, hi, rng) => lo + Math.floor(rng() * (hi - lo + 1));
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

export function shuffle(items, rng = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** One term as text: coefficient 1 is written as the bare variable. */
export function term(coef, kind) {
  if (!kind) return String(coef);
  const v = kind === "x2" ? "x²" : kind;
  return coef === 1 ? v : `${coef}${v}`;
}

/** Tips for a finished order: 3 with no slips, never below 1. */
export const tipsFor = (misses) => Math.max(1, 3 - misses);

// ---- Pantry Sort: like terms -------------------------------------------------
const PANTRY_SPEC = {
  1: { x: 2, y: 1, "": 2, x2: 0 },
  2: { x: 3, y: 2, "": 2, x2: 0 },
  3: { x: 2, y: 1, "": 2, x2: 2 },
};

export function pantryOrder(shift, rng = Math.random) {
  const spec = PANTRY_SPEC[shift];
  const raw = [];
  for (const kind of SHELF_KINDS) {
    for (let i = 0; i < spec[kind]; i++) {
      // From shift 2 on, the first variable term of each kind has coefficient 1 ("x", not "1x").
      const coef = shift >= 2 && kind && i === 0 ? 1 : rand(2, 9, rng);
      raw.push({ coef, kind });
    }
  }
  const terms = shuffle(raw, rng).map((t, id) => ({ ...t, id, text: term(t.coef, t.kind) }));
  const shelves = SHELF_KINDS.filter((k) => spec[k] > 0);
  const totals = Object.fromEntries(shelves.map((k) => [k, terms.filter((t) => t.kind === k).reduce((s, t) => s + t.coef, 0)]));
  return {
    station: "sort", phase: "sort", terms, shelves, totals, placed: new Set(), selected: null,
    expr: terms.map((t) => t.text).join(" + "),
    result: shelves.map((k) => term(totals[k], k)).join(" + "),
  };
}

// ---- Tray Builder: distributive property and factoring ------------------------
export function trayOrder(shift, index, rng = Math.random) {
  const reverse = shift === 3 || (shift === 2 && index === ORDERS_PER_SHIFT - 1);
  if (!reverse) {
    const a = shift === 1 ? rand(2, 4, rng) : rand(3, 6, rng);
    const b = shift === 1 ? rand(1, 3, rng) : rand(2, 4, rng);
    const c = rand(1, shift === 1 ? 5 : 8, rng);
    return { station: "trays", reverse, phase: "pack", a, b, c, packX: 0, packU: 0, trays: 1,
      expr: `${a}(${term(b, "x")} + ${c})`, result: `${term(a * b, "x")} + ${a * c}` };
  }
  let g; let b; let c;
  do {
    g = rand(2, 6, rng);
    b = rand(1, 4, rng);
    c = rand(1, 5, rng);
  } while (gcd(b, c) !== 1);
  return { station: "trays", reverse, phase: "split", a: g, b, c, trays: 2, split: null,
    expr: `${term(g * b, "x")} + ${g * c}`, result: `${g}(${term(b, "x")} + ${c})` };
}

/** Result of splitting X x tiles and U units into n trays. */
export function splitInto(n, X, U) {
  return { n, perX: Math.floor(X / n), perU: Math.floor(U / n), leftX: X % n, leftU: U % n, even: X % n === 0 && U % n === 0 };
}

// ---- Taste Test: equivalent or not -----------------------------------------
// Each maker returns two recipes, their totals as functions of x, and why they match or differ.
const lin = (m, k) => (x) => m * x + k;
const EQUIVALENT = [
  (rng) => { const a = rand(2, 6, rng); const b = rand(1, 7, rng);
    return { left: `${a}(x + ${b})`, right: `${a}x + ${a * b}`, L: lin(a, a * b), R: lin(a, a * b),
      why: [`${a}(x + ${b}) = ${a}·x + ${a}·${b} = ${a}x + ${a * b}`, `${a}(x + ${b}) = ${a}·x + ${a}·${b} = ${a}x + ${a * b}`] }; },
  (rng) => { const b = rand(1, 9, rng);
    return { left: `x + x + ${b}`, right: `2x + ${b}`, L: lin(2, b), R: lin(2, b), why: [`x + x = 2x`, `x + x = 2x`] }; },
  (rng) => { const a = rand(2, 5, rng); const b = rand(1, 4, rng); const c = rand(2, 5, rng);
    return { left: `${a}(x + ${b}) + ${c}x`, right: `${a + c}x + ${a * b}`, L: lin(a + c, a * b), R: lin(a + c, a * b),
      why: [`${a}(x + ${b}) + ${c}x = ${a}x + ${a * b} + ${c}x = ${a + c}x + ${a * b}`, `${a}(x + ${b}) + ${c}x = ${a}x + ${a * b} + ${c}x = ${a + c}x + ${a * b}`] }; },
  (rng) => { const a = rand(2, 4, rng); const b = rand(2, 4, rng); const c = rand(1, 5, rng);
    return { left: `${a}(${b}x + ${c})`, right: `${a * b}x + ${a * c}`, L: lin(a * b, a * c), R: lin(a * b, a * c),
      why: [`${a}(${b}x + ${c}) = ${a}·${b}x + ${a}·${c} = ${a * b}x + ${a * c}`, `${a}(${b}x + ${c}) = ${a}·${b}x + ${a}·${c} = ${a * b}x + ${a * c}`] }; },
];
const DIFFERENT = [
  (rng) => { const a = rand(2, 6, rng); const b = rand(1, 7, rng);
    return { left: `${a}(x + ${b})`, right: `${a}x + ${b}`, L: lin(a, a * b), R: lin(a, b),
      why: [`${a}(x + ${b}) = ${a}x + ${a * b}, not ${a}x + ${b}`, `${a}(x + ${b}) = ${a}x + ${a * b}, no ${a}x + ${b}`] }; },
  (rng) => { const b = rand(2, 6, rng); const c = rand(2, 6, rng);
    return { left: `${b}x + ${c}`, right: `${b + c}x`, L: lin(b, c), R: lin(b + c, 0),
      why: [`${b}x and ${c} are not like terms`, `${b}x y ${c} no son términos semejantes`] }; },
  (rng) => { const a = rand(2, 5, rng); const b = rand(2, 5, rng);
    return { left: `${a}x + ${b}x`, right: `${a + b}x²`, L: lin(a + b, 0), R: (x) => (a + b) * x * x,
      why: [`${a}x + ${b}x = ${a + b}x, not ${a + b}x²`, `${a}x + ${b}x = ${a + b}x, no ${a + b}x²`] }; },
  (rng) => { const a = rand(2, 5, rng); const b = rand(2, 6, rng); const m = rand(1, Math.min(5, a * b - 1), rng);
    return { left: `${a}(x + ${b})`, right: `${a + 1}x + ${a * b - m}`, L: lin(a, a * b), R: lin(a + 1, a * b - m),
      why: [`${a}(x + ${b}) = ${a}x + ${a * b}. The recipes only match when x = ${m}`, `${a}(x + ${b}) = ${a}x + ${a * b}. Las recetas solo coinciden cuando x = ${m}`] }; },
];

/** Which taste orders in a shift are equivalent: always at least one of each. Drawn once per shift. */
export const tastePlan = (rng = Math.random) => shuffle([true, false, rng() < 0.5], rng);

export function tasteOrder(shift, index, rng = Math.random, plan = tastePlan(rng)) {
  // Earlier shifts use the gentler makers; shift 3 adds the sneaky ones that match at some x.
  const span = shift === 1 ? 2 : shift === 2 ? 3 : 4;
  const equivalent = plan[index % plan.length];
  const pool = (equivalent ? EQUIVALENT : DIFFERENT).slice(0, span);
  const pair = pool[shift === 3 && !equivalent && index === 0 ? pool.length - 1 : rand(0, pool.length - 1, rng)](rng);
  const [left, right, L, R] = rng() < 0.5 ? [pair.left, pair.right, pair.L, pair.R] : [pair.right, pair.left, pair.R, pair.L];
  let top = 1;
  for (let x = 0; x <= TASTE_MAX; x++) top = Math.max(top, L(x), R(x));
  return { station: "test", phase: "taste", equivalent, left, right, why: pair.why, at: (x) => [L(x), R(x)],
    top, x: 0, log: new Map(), expr: `${left}  ?  ${right}` };
}

export function makeOrder(station, shift, index, rng = Math.random, plan = undefined) {
  if (station === "sort") return pantryOrder(shift, rng);
  if (station === "trays") return trayOrder(shift, index, rng);
  return tasteOrder(shift, index, rng, plan);
}

export const RANKS = [
  ["New Cook", "Cocinero nuevo"],
  ["Prep Cook", "Ayudante de cocina"],
  ["Line Cook", "Cocinero de línea"],
  ["Head Chef", "Chef principal"],
];
