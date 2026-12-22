// City Claim: two mayors take turns covering a 10 by 10 city with rectangular buildings.
import { between, oneOf } from "../kit.js";

export const CITY = 10;
export const TURNS = 6;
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
  const pairs = roll.mode === "strip" ? [[1, roll.a + roll.b]] : roll.mode === "array" ? [[roll.a, roll.b]] : factorPairs(roll.area);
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

const AREAS = { 6: [6, 8, 9, 10, 12, 14, 15, 16, 18], 7: [8, 12, 14, 15, 16, 18, 20, 21, 24], 8: [12, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28] };
export function rollFor(grade, rng = Math.random) {
  const mode = modeFor(grade);
  if (mode === "area") return { mode, area: oneOf(AREAS[grade], rng) };
  if (mode === "strip") return { mode, a: between(1, grade === 0 ? 4 : 5, rng), b: between(1, grade === 0 ? 4 : 5, rng) };
  return { mode, a: between(2, 6, rng), b: between(grade === 3 ? 1 : 2, 6, rng) };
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
