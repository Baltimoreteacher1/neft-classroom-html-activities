// Pure puzzle rules, shared by the page and the tests.

export const STEP = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

/** Walk a program on a grid. Returns the visited cells and whether every item was collected at the goal. */
export function runRoute(spec, program) {
  let [x, y] = spec.start;
  const path = [[x, y]];
  const need = new Set((spec.items || []).map(String));
  for (let i = 0; i < program.length; i++) {
    const [dx, dy] = STEP[program[i]];
    const nx = x + dx;
    const ny = y + dy;
    const blocked =
      nx < 0 || ny < 0 || nx >= spec.cols || ny >= spec.rows ||
      (spec.walls || []).some(([wx, wy]) => wx === nx && wy === ny);
    if (blocked) return { path, solved: false, bumpedAt: i, missing: need.size };
    x = nx;
    y = ny;
    path.push([x, y]);
    need.delete(String([x, y]));
  }
  const atGoal = x === spec.goal[0] && y === spec.goal[1];
  return { path, solved: atGoal && need.size === 0, atGoal, missing: need.size };
}

/** Cells that differ from the blueprint. "." is empty. */
export function buildErrors(spec, cells) {
  const want = spec.blueprint.join("").split("");
  return want.flatMap((c, i) => ((cells[i] || ".") === c ? [] : [i]));
}

/** Wrong positions against the closest accepted order. */
export const orderErrors = (spec, chosen) =>
  [spec.steps, ...(spec.also || [])]
    .map((steps) => steps.flatMap((s, i) => (chosen[i] === s ? [] : [i])))
    .sort((a, b) => a.length - b.length)[0];

export const pickSolved = (spec, chosen) =>
  spec.items.every((it, i) => Boolean(it.ok) === chosen.includes(i));

export const countSolved = (spec, values) => spec.items.every((it, i) => values[i] === it.answer);

export const patternSolved = (spec, chosen) =>
  chosen.length === spec.pattern.length && spec.pattern.every((p, i) => chosen[i] === p);

/** Hanukkiah positions are numbered 1 (rightmost) to 8 (leftmost). */
export const placeOrder = (night) => Array.from({ length: night }, (_, i) => i + 1);
export const lightOrder = (night) => placeOrder(night).reverse();

/** Stable shuffle so a puzzle looks the same every visit, with at most one card already in place. */
export function mix(list, seed) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const out = [...list];
    let n = (seed + attempt) * 9301 + 49297;
    for (let i = out.length - 1; i > 0; i--) {
      n = (n * 9301 + 49297) % 233280;
      const j = Math.floor((n / 233280) * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.filter((v, i) => v === list[i]).length <= 1) return out;
  }
  return [...list.slice(1), list[0]];
}
