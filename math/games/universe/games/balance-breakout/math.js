// Balance Breakout — the mathematics. Pure functions, no DOM, no game state.
// Lessons 8-1 (equations and their solutions), 8-2 (solve with addition and
// subtraction), 8-3 (solve with multiplication and division).
//
// A pan holds items:
//   { k: "x" }             one mystery crate (weight x)
//   { k: "half" }          a mystery crate in a half-frame (weight x / 2)
//   { k: "part", n, d }    n/d of a crate, sawn (weight n·x / d)
//   { k: "w", v }          a known block of weight v
//   { k: "b", v }          a lift balloon pulling up v (weight −v)
//   { k: "nx" }            a crate-balloon pulling up one crate (weight −x)
//   { k: "inv", v }        the wafer v ÷ x (weight v / x)
// The last two exist only in the Clue Forge, where the words can be built the
// wrong way round and the beam has to say so truthfully.
//
// Crate amounts are kept as whole numbers of 1/720 of a crate, so halves,
// thirds, quarters, eighths and ninths are all exact.

import { rand, randInt } from "../../runtime/sim.js";

const UNIT = 720;

/** Crate content of a side, in 1/720 of a crate. */
export function units(items) {
  let u = 0;
  for (const it of items) {
    if (it.k === "x") u += UNIT;
    else if (it.k === "half") u += UNIT / 2;
    else if (it.k === "part") u += (UNIT * it.n) / it.d;
    else if (it.k === "nx") u -= UNIT;
  }
  return u;
}

/** The known weight on a side: blocks minus balloons. */
export function known(items) {
  let c = 0;
  for (const it of items) {
    if (it.k === "w") c += it.v;
    else if (it.k === "b") c -= it.v;
  }
  return c;
}

/** The side as { a2, c }: twice the coefficient of x, and the constant. */
export function side(items) {
  return { a2: units(items) / (UNIT / 2), c: known(items) };
}

function wafers(items, x) {
  let s = 0;
  for (const it of items) if (it.k === "inv") s += it.v / x;
  return s;
}

/** Weight of a side for a given x (what the beam actually feels). */
export function weight(items, x) {
  return (units(items) * x) / UNIT + known(items) + wafers(items, x);
}

/** −1, 0 or 1: the left side weighs less than, the same as, or more than the right. */
export function compare(left, right, x) {
  // Whole-number arithmetic, except for a wafer.
  const d =
    units(left) * x + (known(left) + wafers(left, x)) * UNIT -
    (units(right) * x + (known(right) + wafers(right, x)) * UNIT);
  return Math.abs(d) < 1e-6 ? 0 : d < 0 ? -1 : 1;
}

/** True when the two sides weigh the same for this x (the beam is level). */
export function balanced(left, right, x) {
  return compare(left, right, x) === 0;
}

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/** "x", "x/2", "3x", "3x/2", "x/9" for u/720 of a crate (u > 0). */
function crateText(u) {
  const g = gcd(u, UNIT);
  const n = u / g;
  const d = UNIT / g;
  return `${n === 1 ? "" : n}x${d === 1 ? "" : `/${d}`}`;
}

/**
 * Text for one side, block by block: "3x + 2", "x/2", "x − 2", "3 + 10". The
 * blocks are never added up here: the total is the student's to find.
 */
export function sideText(items) {
  let u = 0;
  let wafer = null;
  let negative = false;
  for (const it of items) {
    if (it.k === "x") u += UNIT;
    else if (it.k === "half") u += UNIT / 2;
    else if (it.k === "part") u += (UNIT * it.n) / it.d;
    else if (it.k === "nx") negative = true;
    else if (it.k === "inv") wafer = it.v;
  }
  if (wafer !== null) return `${wafer} ÷ x`;
  let out = u > 0 ? crateText(u) : "";
  for (const it of items) {
    if (it.k === "w") out += out ? ` + ${it.v}` : String(it.v);
    if (it.k === "b") out += out ? ` − ${it.v}` : `−${it.v}`;
  }
  if (negative) out = out ? `${out} − x` : "−x";
  return out || "0";
}

export function equationText(left, right, sign = "=") {
  return `${sideText(left)} ${sign} ${sideText(right)}`;
}

/** The sentence the beam is showing for this crate: =, < or >. */
export function beamText(left, right, x) {
  return equationText(left, right, "<=>"[compare(left, right, x) + 1]);
}

/** x is isolated: one side is exactly one crate, the other has no crate. */
export function isolated(left, right) {
  const alone = (a, b) => a.length === 1 && a[0].k === "x" && units(b) === 0 && b.every((it) => it.k === "w" || it.k === "b");
  return alone(left, right) || alone(right, left);
}

/** Solve a·x + c = d·x + e exactly (as a number), or null when it has no single solution. */
export function solve(left, right) {
  const da = units(left) - units(right);
  if (!da) return null;
  return ((known(right) - known(left)) * UNIT) / da;
}

function crateItems(u) {
  const out = Array.from({ length: Math.floor(u / UNIT) }, () => ({ k: "x" }));
  const rem = u % UNIT;
  if (rem === UNIT / 2) out.push({ k: "half" });
  else if (rem) {
    const g = gcd(rem, UNIT);
    out.push({ k: "part", n: rem / g, d: UNIT / g });
  }
  return out;
}

/** Items for (a2 / 2)·x + c: whole crates, what is left of one, one block or balloon. */
export function build(a2, c) {
  const out = crateItems(Math.round(a2 * (UNIT / 2)));
  if (c > 0) out.push({ k: "w", v: c });
  if (c < 0) out.push({ k: "b", v: -c });
  return out;
}

/** The smallest piece a room with a saw will cut a crate into. */
const FINEST = 36;

/**
 * Why a side cannot be sorted into k equal groups with the vault's pieces, or
 * null when it can. Crates may be cut in half (when `halves`), or as fine as the
 * room's saw goes (when `fine`); blocks are whole.
 */
export function groupProblem(items, k, halves, fine = false) {
  const u = units(items);
  if (fine) {
    if (u % k || (u && UNIT / gcd(u / k, UNIT) > FINEST)) return "crates";
  } else {
    const a2 = u / (UNIT / 2);
    if (a2 % k || (!halves && (a2 / k) % 2 && a2 % 2 === 0)) return "crates";
  }
  return known(items) % k ? "blocks" : null;
}

/** One of k equal groups of a side (assumes no groupProblem). */
export function oneGroup(items, k) {
  return build(units(items) / (UNIT / 2) / k, known(items) / k);
}

/** k copies of a side, with its blocks fused into one. */
export function copies(items, k) {
  return build((units(items) * k) / (UNIT / 2), known(items) * k);
}

/** The next useful move toward x alone, as a hint key with its numbers (never a result). */
export function nextMove(left, right) {
  const items = units(left) ? left : right;
  const u = units(items);
  const find = (k) => items.find((it) => it.k === k);
  const rem = u % UNIT;
  if (rem === UNIT / 2) return { key: "stepHalf" };
  if (rem) return { key: "stepParts", vars: { n: UNIT / gcd(u, UNIT) } };
  if (find("b")) return { key: "stepBalloon", vars: { v: find("b").v } };
  if (find("w")) return { key: "stepBlock", vars: { v: find("w").v } };
  if (u > UNIT) return { key: "stepGroups", vars: { n: u / UNIT } };
  return { key: "stepDoor" };
}

/** A known block and a balloon of the same size cancel (a zero pair). */
export function cancelPairs(items) {
  const out = items.slice();
  for (let i = 0; i < out.length; i++) {
    if (out[i]?.k !== "b") continue;
    const j = out.findIndex((it) => it.k === "w" && it.v === out[i].v);
    if (j >= 0) {
      const a = Math.max(i, j);
      const b = Math.min(i, j);
      out.splice(a, 1);
      out.splice(b, 1);
      i = -1;
    }
  }
  return out;
}

/* ---------- building an equation: the Clue Forge and the Lockmaker ---------- */

/**
 * The left pan for "first op second", where one of the two is the unknown:
 * `first` is "x" (x − n) or "n" (n − x).
 */
export function exprItems(op, first, n) {
  const x = { k: "x" };
  if (op === "+") return [x, { k: "w", v: n }];
  if (op === "-") return first === "x" ? [x, { k: "b", v: n }] : [{ k: "w", v: n }, { k: "nx" }];
  if (op === "*") return Array.from({ length: n }, () => ({ k: "x" }));
  if (first === "n") return [{ k: "inv", v: n }];
  return n === 1 ? [x] : n === 2 ? [{ k: "half" }] : [{ k: "part", n: 1, d: n }];
}

/** Whether a built sentence says the clue. Addition and multiplication may be turned round. */
export function saysClue(clue, op, first, n, total) {
  return op === clue.op && n === clue.n && total === clue.total && (op === "+" || op === "*" || first === "x");
}

/** The number a clue describes. */
export function clueValue({ op, n, total }) {
  return op === "+" ? total - n : op === "-" ? total + n : op === "*" ? total / n : total * n;
}

/* ---------- fresh numbers ---------- */

const pick = (g, list) => list[Math.floor(rand(g) * list.length)];
function shuffle(g, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand(g) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const X = { k: "x" };
const W = (v) => ({ k: "w", v });
const B = (v) => ({ k: "b", v });

/** Every weight some of these blocks can make together. */
export function subsetSums(blocks) {
  const sums = new Set([0]);
  for (const v of blocks) for (const s of [...sums]) sums.add(s + v);
  return sums;
}

/** Four different crate weights the racks can balance, the first being the room's own. */
function crateRun(g, racks, offset) {
  const sums = subsetSums(racks.flat());
  const ok = [];
  for (let x = 3; x <= 12; x++) if (sums.has(x + offset)) ok.push(x);
  return shuffle(g, ok).slice(0, 4);
}

function keypadRoom(g, offset, racks) {
  const xs = crateRun(g, racks, offset);
  return { x: xs[0], xs, left: offset ? [X, W(offset)] : [X], right: [], rackItems: racks.map((r) => r.map(W)) };
}

/** A lock the student builds: the crate's weight is stamped on it. */
function lockRoom(g, pool) {
  const xs = shuffle(g, pool).slice(0, 3);
  return { x: xs[0], xs, left: [], right: [] };
}

const isolate = (x, left, right) => ({ x, left, right });

/** x + a = b */
function plusRoom(g) {
  const x = randInt(g, 3, 12);
  const a = randInt(g, 2, 9);
  return isolate(x, [X, W(a)], [W(x + a)]);
}
/** x − a = b */
function minusRoom(g, lo = 2) {
  const a = randInt(g, lo, 7);
  const x = randInt(g, a + 3, 16);
  return isolate(x, [X, B(a)], [W(x - a)]);
}
/** kx = t */
function timesRoom(g, factors, lo = 3, hi = 9) {
  const k = pick(g, factors);
  const x = randInt(g, lo, hi);
  return isolate(x, Array.from({ length: k }, () => X), [W(k * x)]);
}
/** x ÷ d = q */
function shareRoom(g, divisors) {
  const d = pick(g, divisors);
  const q = randInt(g, 2, Math.min(9, Math.floor(36 / d)));
  return isolate(d * q, d === 2 ? [{ k: "half" }] : [{ k: "part", n: 1, d }], [W(q)]);
}

function clueRoom(g, op) {
  const clue = () => {
    if (op === "-") {
      const n = randInt(g, 3, 9);
      return { op, n, total: randInt(g, 2, 12), say: pick(g, ["clueDecreased", "clueLess", "clueTaken"]) };
    }
    if (op === "/") return { op, n: randInt(g, 2, 6), total: randInt(g, 2, 6), say: "clueDivided" };
    if (op === "*") return { op, n: randInt(g, 2, 6), total: 0, say: "clueTimes" };
    const n = randInt(g, 3, 9);
    return { op, n, total: n + randInt(g, 3, 12), say: "clueAdded" };
  };
  const clues = [];
  while (clues.length < 3) {
    const c = clue();
    if (c.op === "*") c.total = c.n * randInt(g, 3, 9);
    if (!clues.some((o) => clueValue(o) === clueValue(c))) clues.push(c);
  }
  return { x: clueValue(clues[0]), clues, left: [], right: [] };
}

const MAKERS = {
  counterweight: (g) => [
    keypadRoom(g, 0, [[1, 2], shuffle(g, [3, 5])]),
    keypadRoom(g, randInt(g, 1, 3), [[3, 4], shuffle(g, [1, 6])]),
  ],
  "twin-crane": (g) => {
    const x = randInt(g, 6, 11);
    const a = randInt(g, 3, 6);
    const p = randInt(g, 1, a - 1);
    return [plusRoom(g), isolate(x, [X, W(a)], [W(p), W(x + a - p)]), minusRoom(g)];
  },
  splitter: (g) => {
    const c = randInt(g, 1, 3);
    const x = randInt(g, 3, 8);
    return [timesRoom(g, [3, 4], 3, 8), shareRoom(g, [2]), isolate(x, [X, X, W(c)], [W(2 * x + c)])];
  },
  lockmaker: (g) => [lockRoom(g, [4, 5, 6, 7, 8, 9]), lockRoom(g, [6, 8, 9, 10, 12])],
  "clue-forge": (g) => [clueRoom(g, "-"), clueRoom(g, "/"), clueRoom(g, pick(g, ["-", "+", "*"]))],
  "far-side": (g) => {
    const x = randInt(g, 4, 11);
    const a = randInt(g, 3, 7);
    const y = randInt(g, 3, 8);
    const b = randInt(g, y + 1, y + 3);
    const c = randInt(g, 2, y);
    return [
      isolate(x, [W(x + a)], [X, W(a)]),
      lockRoom(g, [6, 7, 8, 9, 10, 11]),
      isolate(y, [X, W(b)], [W(c), W(y + b - c)]),
    ];
  },
  backfire: (g) => {
    const x = randInt(g, 8, 14);
    const a = randInt(g, 3, 6);
    const p = randInt(g, 2, x - a - 2);
    return [minusRoom(g, 3), plusRoom(g), isolate(x, [X, B(a)], [W(p), W(x - a - p)])];
  },
  "press-room": (g) => [timesRoom(g, [4]), lockRoom(g, [6, 8, 9, 10, 12]), shareRoom(g, [4])],
  overload: (g) => [shareRoom(g, [3, 4]), timesRoom(g, [4, 5], 3, 8), shareRoom(g, [2, 5, 6])],
};

/** What two sets of rooms must differ in to count as new numbers. */
export const roomSignature = (r) =>
  r.clues ? `${r.clues[0].op}${r.clues[0].n}=${r.clues[0].total}` : r.xs && !r.left.length ? `lock${r.xs}` : `${equationText(r.left, r.right)}@${r.x}`;

/**
 * Fresh numbers for one level: the same idea, a new decision. Pure: the same
 * level and run always give the same rooms. No two rooms in a set are alike.
 * @param {string} id level id @param {number} run any whole number but 0
 */
export function generate(id, run) {
  let salt = 2166136261;
  for (let i = 0; i < id.length; i++) salt = Math.imul(salt ^ id.charCodeAt(i), 16777619);
  const g = { rng: (salt ^ Math.imul(run | 0, 2654435761)) >>> 0 || 1 };
  for (;;) {
    const rooms = MAKERS[id](g);
    const locks = rooms.filter((r) => r.xs && !r.left.length);
    if (new Set(rooms.map(roomSignature)).size === rooms.length && new Set(locks.map((r) => r.x)).size === locks.length)
      return rooms;
  }
}
