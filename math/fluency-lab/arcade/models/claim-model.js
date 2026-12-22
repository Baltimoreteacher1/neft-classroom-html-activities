// City Claim: two mayors take turns covering a 10 by 10 city with rectangular buildings.
import { between, oneOf } from "../kit.js";

export const CITY = 10;
// Fewer turns where buildings are bigger, so the city rarely fills before the game is over.
export const turnsFor = (grade) => (grade <= 2 ? 6 : grade <= 5 ? 5 : 4);
export const modeFor = (grade) => (grade <= 2 ? "strip" : grade <= 5 ? "array" : "area");
export const emptyCity = () => Array.from({ length: CITY }, () => Array(CITY).fill(0));

export function fits(city, x, z, l, w) {
  if (x < 0 || z < 0 || x + l > CITY || z + w > CITY) return false;
  for (let i = x; i < x + l; i += 1) for (let j = z; j < z + w; j += 1) if (city[i][j]) return false;
  return true;
}
export function claim(city, x, z, l, w, who) {
  if (!fits(city, x, z, l, w)) throw new Error("That building does not fit there");
  return city.map((row, i) => row.map((v, j) => (i >= x && i < x + l && j >= z && j < z + w ? who : v)));
}
export const score = (city, who) => city.flat().filter((v) => v === who).length;

// The footprints a roll allows. In area mode the player finds a factor pair; both turns of a building are allowed.
export function footprints(roll) {
  // A footprint is [columns, rows]: "4 rows of 6" is 6 columns by 4 rows, and a K–2 row lies across.
  const pairs = roll.mode === "strip" ? [[roll.a + roll.b, 1]] : roll.mode === "array" ? [[roll.b, roll.a]] : factorPairs(roll.area);
  const out = [];
  for (const [l, w] of pairs)
    for (const [p, q] of l === w ? [[l, w]] : [[l, w], [w, l]]) out.push([p, q]);
  return out;
}
export function factorPairs(n) {
  const out = [];
  for (let a = 1; a * a <= n; a += 1) if (n % a === 0 && n / a <= CITY) out.push([a, n / a]);
  return out;
}
export function places(city, l, w) {
  const out = [];
  for (let x = 0; x + l <= CITY; x += 1) for (let z = 0; z + w <= CITY; z += 1) if (fits(city, x, z, l, w)) out.push([x, z]);
  return out;
}
export const canPlay = (city, roll) => footprints(roll).some(([l, w]) => places(city, l, w).length > 0);
export const rollArea = (roll) => (roll.mode === "strip" ? roll.a + roll.b : roll.mode === "array" ? roll.a * roll.b : roll.area);

const AREAS = { 6: [4, 6, 8, 9, 10, 12, 14, 15, 16], 7: [6, 8, 9, 10, 12, 14, 15, 16, 18], 8: [8, 9, 10, 12, 14, 15, 16, 18, 20] };
export function rollFor(grade, rng = Math.random) {
  const mode = modeFor(grade);
  if (mode === "area") return { mode, area: oneOf(AREAS[grade], rng) };
  if (mode === "strip") return { mode, a: between(1, grade === 0 ? 4 : 5, rng), b: between(1, grade === 0 ? 4 : 5, rng) };
  return { mode, a: between(2, 5, rng), b: between(grade === 3 ? 1 : 2, 5, rng) };
}
function everyRoll(grade) {
  const mode = modeFor(grade);
  if (mode === "area") return AREAS[grade].map((area) => ({ mode, area }));
  const top = mode === "strip" ? (grade === 0 ? 4 : 5) : 5;
  const first = mode === "strip" ? 1 : 2;
  const out = [];
  for (let a = first; a <= top; a += 1) for (let b = grade <= 3 ? 1 : 2; b <= top; b += 1) out.push({ mode, a, b });
  return out;
}
// Smaller buildings for a crowded city, so both sides keep getting the same number of turns.
function smallRolls(grade) {
  const mode = modeFor(grade);
  if (mode === "area") return [1, 2, 3, 4, 5, 6].map((area) => ({ mode, area }));
  return mode === "array" ? [1, 2, 3].flatMap((a) => [1, 2, 3].map((b) => ({ mode, a, b }))) : [];
}
// A roll that still fits the city, or null when nothing does.
export function fittingRoll(grade, city, rng = Math.random) {
  for (let i = 0; i < 12; i += 1) {
    const roll = rollFor(grade, rng);
    if (canPlay(city, roll)) return roll;
  }
  for (const rolls of [everyRoll(grade), smallRolls(grade)]) {
    const left = rolls.filter((roll) => canPlay(city, roll));
    if (left.length) return oneOf(left, rng);
  }
  return null;
}
// The robot mayor likes edges and neighbours, with some wandering so a careful player can win.
export function robotMove(city, roll, rng = Math.random) {
  let best = null;
  for (const [l, w] of footprints(roll))
    for (const [x, z] of places(city, l, w)) {
      let snug = 0;
      for (let i = x; i < x + l; i += 1) snug += Number(z === 0 || city[i][z - 1] > 0) + Number(z + w === CITY || city[i][z + w] > 0);
      for (let j = z; j < z + w; j += 1) snug += Number(x === 0 || city[x - 1][j] > 0) + Number(x + l === CITY || city[x + l][j] > 0);
      const value = snug / (2 * (l + w)) + rng() * 0.5;
      if (!best || value > best.value) best = { x, z, l, w, value };
    }
  return best;
}
