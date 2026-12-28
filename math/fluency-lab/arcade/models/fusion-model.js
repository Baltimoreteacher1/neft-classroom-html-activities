// Fusion Drop: number blocks fall into columns; two touching blocks that complete the target fuse and vanish.
// A block's value is exact (whole units), and its label can be a fraction, decimal, percent, integer or power.
import { oneOf } from "../kit.js";

export const COLS = 5;
export const ROWS = 6;
export const NEED = 5;
const piece = (value, label) => ({ value, label: String(label) });
const range = (lo, hi, label = (n) => n) => Array.from({ length: hi - lo + 1 }, (_, i) => piece(lo + i, label(lo + i)));
const sumTo = (goal, goalText, pieces) => ({ op: "+", goal, goalText, pieces });
const timesTo = (goal, values) => ({ op: "×", goal, goalText: String(goal), pieces: values.map((v) => piece(v, v)) });
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸" };
const power = (n) => `10${[...String(n)].map((c) => SUP[c]).join("")}`;
const signedText = (n) => (n < 0 ? `−${-n}` : `${n}`);

const ROUNDS = {
  0: [sumTo(5, "5", range(1, 4)), sumTo(5, "5", range(1, 4)), sumTo(6, "6", range(1, 5))],
  1: [sumTo(10, "10", range(2, 8)), sumTo(10, "10", range(1, 9)), sumTo(12, "12", range(3, 9))],
  2: [sumTo(20, "20", range(6, 14)), sumTo(100, "100", range(1, 9, (n) => n * 10).map((p) => piece(p.value * 10, p.label))), sumTo(50, "50", [15, 35, 20, 30, 10, 40, 25].map((n) => piece(n, n)))],
  3: [timesTo(12, [2, 6, 3, 4]), timesTo(24, [3, 8, 4, 6, 2, 12]), timesTo(36, [4, 9, 6, 3, 12, 2, 18])],
  4: [
    sumTo(8, "1", [1, 2, 3, 4, 5, 6, 7].map((n) => piece(n, `${n}/8`))),
    sumTo(8, "1", [[1, "1/8"], [7, "7/8"], [2, "1/4"], [6, "3/4"], [4, "1/2"], [4, "2/4"], [6, "6/8"], [2, "2/8"]].map(([v, l]) => piece(v, l))),
    timesTo(48, [6, 8, 4, 12, 3, 16, 2, 24]),
  ],
  5: [
    sumTo(100, "1", [10, 20, 30, 40, 50, 60, 70, 80, 90].map((n) => piece(n, `0.${n / 10}`))),
    sumTo(100, "1", [25, 75, 35, 65, 45, 55, 15, 85].map((n) => piece(n, `0.${n}`))),
    sumTo(12, "1", [[6, "1/2"], [6, "3/6"], [4, "1/3"], [8, "4/6"], [8, "2/3"], [4, "2/6"], [3, "1/4"], [9, "3/4"]].map(([v, l]) => piece(v, l))),
  ],
  6: [
    sumTo(100, "1", [[50, "1/2"], [50, "0.5"], [25, "1/4"], [75, "0.75"], [20, "1/5"], [80, "0.8"], [40, "2/5"], [60, "0.6"]].map(([v, l]) => piece(v, l))),
    sumTo(100, "100%", [[50, "1/2"], [50, "50%"], [25, "25%"], [75, "3/4"], [20, "20%"], [80, "4/5"], [10, "0.1"], [90, "90%"], [40, "0.4"], [60, "3/5"]].map(([v, l]) => piece(v, l))),
    sumTo(0, "0", [-6, -5, -4, -3, 3, 4, 5, 6].map((n) => piece(n, signedText(n)))),
  ],
  7: [
    sumTo(0, "0", [-8, -7, -5, -3, 3, 5, 7, 8].map((n) => piece(n, signedText(n)))),
    sumTo(-4, "−4", [-9, 5, -7, 3, -1, -3, 2, -6].map((n) => piece(n, signedText(n)))),
    sumTo(0, "0", [[-2, "−1/2"], [2, "0.5"], [-3, "−3/4"], [3, "0.75"], [-1, "−0.25"], [1, "1/4"], [-6, "−1.5"], [6, "3/2"]].map(([v, l]) => piece(v, l))),
  ],
  8: [
    { op: "×", exponents: true, goal: 6, goalText: power(6), pieces: [1, 2, 3, 4, 5].map((n) => piece(n, power(n))) },
    { op: "×", exponents: true, goal: 4, goalText: power(4), pieces: [-2, 6, -1, 5, 1, 3, 2].map((n) => piece(n, power(n))) },
    sumTo(10, "10", [[3, "√9"], [7, "7"], [4, "√16"], [6, "6"], [1, "√1"], [9, "3²"], [2, "√4"], [8, "2³"], [5, "√25"]].map(([v, l]) => piece(v, l))),
  ],
};
export const roundsFor = (grade) => ROUNDS[grade];

// Multiplying powers of ten adds the exponents, so an exponent round compares sums.
export const completes = (rule, a, b) =>
  rule.op === "×" && !rule.exponents ? a.value * b.value === rule.goal : a.value + b.value === rule.goal;
export const partnersIn = (rule, p) => rule.pieces.filter((q) => completes(rule, p, q));

export const emptyBoard = () => Array.from({ length: COLS }, () => []);
export const canDrop = (board, col) => board[col].length < ROWS;
export const isFull = (board) => board.every((c) => c.length >= ROWS);

function touching(board, rule, from = null) {
  const spots = from ? [from] : board.flatMap((c, col) => c.map((_, row) => [col, row]));
  for (const [col, row] of spots)
    for (const [dc, dr] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const other = board[col + dc]?.[row + dr];
      if (other && completes(rule, board[col][row], other)) return [[col, row], [col + dc, row + dr]];
    }
  return null;
}
// Drops a block and returns every fusion it sets off, in order, so the picture can replay them.
export function drop(board, col, block, rule) {
  const next = board.map((c) => [...c]);
  next[col].push(block);
  const fusions = [];
  let pair = touching(next, rule, [col, next[col].length - 1]);
  while (pair) {
    fusions.push(pair.map(([c, r]) => ({ col: c, row: r, block: next[c][r] })));
    const gone = new Set(pair.map(([c, r]) => next[c][r]));
    for (let c = 0; c < COLS; c += 1) next[c] = next[c].filter((b) => !gone.has(b));
    pair = touching(next, rule);
  }
  return { board: next, fusions };
}
let serial = 0;
const fresh = (p) => ({ ...p, id: ++serial });
// Most of the time the next block has a partner on top of a column, so careful placing always pays off.
export function nextBlock(board, rule, queue = [], rng = Math.random) {
  const tops = [...board.map((c) => c.at(-1)).filter(Boolean), ...queue];
  const useful = tops.flatMap((top) => partnersIn(rule, top));
  return fresh(useful.length && rng() < 0.6 ? oneOf(useful, rng) : oneOf(rule.pieces, rng));
}
// A full board never ends the game: the two bottom rows melt away.
export const melt = (board) => board.map((c) => c.slice(2));
