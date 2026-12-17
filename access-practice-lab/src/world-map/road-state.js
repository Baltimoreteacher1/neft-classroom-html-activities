// Road to ACCESS as a path: what each week looks like on the map. Every week is always a link. "open" and "ahead" only
// choose the words and the picture, because teachers assign weeks and nobody should meet a locked door.
import { classRoadWeek } from "../class/support.js";
import { bandRows, loadRoad } from "../content.js";
import { currentWeek } from "../road-week.js";
import { loadRecord } from "../store.js";
import { todayISO } from "../util.js";

/**
 * [{ week, done, state }] where state is "done" | "now" | "open" | "ahead". A week opens on its date, when the week
 * before it is finished, or when it is the current week (by date or set by the teacher).
 */
export function roadStates(weeks = [], { isDone = () => false, nowN = 0, today = todayISO() } = {}) {
  return weeks.map((week, i) => {
    const done = isDone(week);
    const open = week.start <= today || week.n <= nowN || (i > 0 && isDone(weeks[i - 1]));
    return { week, done, isNow: week.n === nowN, state: week.n === nowN ? "now" : done ? "done" : open ? "open" : "ahead" };
  });
}

/** Whether every activity of a week is finished on this device. `rows` are the band's activity rows. */
export function weekDoneWith(band, rows, load = loadRecord) {
  const byId = new Map(rows.map((r) => [r.id, r]));
  return (week) => {
    const acts = (week.activities || []).map((id) => byId.get(id)).filter(Boolean);
    return acts.length > 0 && acts.every((a) => load(band, a.domain, a.level).complete.includes(a.id));
  };
}

/** How many weeks of the plan are finished on this device. */
export async function weeksFinished(band) {
  const [road, rows] = await Promise.all([loadRoad(), bandRows(band)]);
  return (road?.[band]?.weeks || []).filter(weekDoneWith(band, rows)).length;
}

export const nowWeek = (plan) => currentWeek(plan, classRoadWeek())?.n || 0;
