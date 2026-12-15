// Worked answers, for the teacher's own page and for tests. Never imported by the player.
import { parseNumber, round } from "./ratio.js";
export const fmtNum = (n) => String(round(n));
/** The correct amount for a transfer problem. */
export function solve(scene) {
  const give = parseNumber(scene.give);
  const [p, q] = scene.world.base;
  return give ? round(scene.ask === "b" ? (give * q) / p : (give * p) / q) : null;
}
