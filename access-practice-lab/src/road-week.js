import { todayISO } from "./util.js";

/** Select the current plan week, honoring a teacher's explicit choice. */
export function currentWeek(plan, override = null) {
  const weeks = plan?.weeks || [];
  if (!weeks.length) return null;
  const set = Number.isInteger(override) ? weeks.find((w) => w.n === override) : null;
  if (set) return set;
  const today = todayISO();
  let pick = weeks[0];
  for (const w of weeks) if (w.start <= today) pick = w;
  return pick;
}
