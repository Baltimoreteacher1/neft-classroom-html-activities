// Shared by the dashboard JSON route and the CSV export: read the query string, fetch the counters, build the report.
import { DAY_RETENTION_DAYS } from "../../../shared/signals/vocab.js";
import { buildReport, DEFAULT_SORT, SORTS } from "./report.js";
import { isMissingTable, readCounters, utcDay } from "./store.js";

export const WINDOWS = Object.freeze([7, 28, DAY_RETENTION_DAYS]);
const DAY_MS = 86_400_000;

/** { days, granularity, sort } from a URLSearchParams, or { error }. */
export function parseQuery(params) {
  const granularity = params.get("granularity") || "day";
  if (granularity !== "day" && granularity !== "week") return { error: "bad-granularity" };
  const days = Number(params.get("days") || 28);
  if (granularity === "day" && !WINDOWS.includes(days)) return { error: "bad-days" };
  const sort = params.get("sort") || DEFAULT_SORT;
  if (!(sort in SORTS)) return { error: "bad-sort" };
  return { days, granularity, sort };
}

/** Report for the query. `missing: true` when the migration has not been applied. */
export async function loadReport(db, query, now = Date.now()) {
  // The weekly archive holds what the day table rolled up; a year of it is the longest window offered.
  const span = query.granularity === "week" ? 366 : query.days;
  try {
    const counters = await readCounters(db, {
      since: utcDay(now - span * DAY_MS),
      granularity: query.granularity,
    });
    return { report: buildReport(counters, { sort: query.sort }), missing: false };
  } catch (error) {
    if (isMissingTable(error)) return { report: buildReport([]), missing: true };
    throw error;
  }
}
