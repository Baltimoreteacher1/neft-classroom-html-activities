/** Where a walker goes for one move, and which way it faces. Maps without a walker have no entry. */
export function walk(set, from, to) {
  const a = set.spots[from].at;
  const points = [a, ...(set.road?.(from, to) || []), set.spots[to].at];
  const last = points.at(-1);
  return { points, dir: last[0] < a[0] - 2 ? -1 : 1 };
}
