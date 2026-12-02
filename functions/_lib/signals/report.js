// The numbers behind the activity dashboard and its CSV export. Pure: rows in, rows out.
//
// Input rows are counters { activity_id, event, step, day, n }; `day` is a UTC date (or the Monday of a week).
// PRIVACY RULES, applied here and nowhere else:
//   1. A day (or week) cell counts only when that activity logged at least `k` events in it. Smaller cells are
//      dropped before any number is computed, so a small class's visit cannot be read from the report.
//   2. An activity is listed only when the counted cells hold at least `k` starts.
//   3. The drop-off step is named only when at least `k` quits were counted; otherwise it is null.
//   4. Activities that did not qualify are reported only as a count, never by id.
import { K_THRESHOLD } from "../../../shared/signals/vocab.js";

export const SORTS = Object.freeze({
  "completion-asc": (a, b) =>
    (a.completionRate ?? 2) - (b.completionRate ?? 2) || b.starts - a.starts,
  "completion-desc": (a, b) =>
    (b.completionRate ?? -1) - (a.completionRate ?? -1) || b.starts - a.starts,
  "hints-desc": (a, b) => b.hintsPerStart - a.hintsPerStart || b.starts - a.starts,
  "quit-desc": (a, b) => b.quitRate - a.quitRate || b.starts - a.starts,
  "starts-desc": (a, b) => b.starts - a.starts || a.activityId.localeCompare(b.activityId),
});
export const DEFAULT_SORT = "completion-asc";

export const surfaceOf = (id) =>
  ({ lp: "Front practice", lab: "Practice Lab", cycle: "Learning Cycle" })[id.split(":")[0]] ||
  "Other";

const round = (x, places = 3) => Math.round(x * 10 ** places) / 10 ** places;

/**
 * @returns {{ k:number, rows:object[], hidden:number }}
 *   hidden = activities that had counts in range but did not qualify to be listed.
 */
export function buildReport(counters, { k = K_THRESHOLD, sort = DEFAULT_SORT } = {}) {
  const cells = new Map(); // activity -> day -> { total, rows[] }
  for (const row of counters) {
    const byDay = cells.get(row.activity_id) ?? new Map();
    const cell = byDay.get(row.day) ?? { total: 0, rows: [] };
    cell.total += row.n;
    cell.rows.push(row);
    byDay.set(row.day, cell);
    cells.set(row.activity_id, byDay);
  }
  const rows = [];
  let hidden = 0;
  for (const [activityId, byDay] of cells) {
    const sum = { start: 0, hint: 0, complete: 0, quit: 0 };
    const quitBy = Array(10).fill(0);
    let days = 0;
    for (const cell of byDay.values()) {
      if (cell.total < k) continue;
      days++;
      for (const r of cell.rows) {
        if (r.event in sum) sum[r.event] += r.n;
        if (r.event === "quit") quitBy[r.step] += r.n;
      }
    }
    if (sum.start < k) {
      hidden++;
      continue;
    }
    const dropOff = sum.quit >= k ? quitBy.indexOf(Math.max(...quitBy)) : null;
    rows.push({
      activityId,
      surface: surfaceOf(activityId),
      daysCounted: days,
      starts: sum.start,
      completes: sum.complete,
      hints: sum.hint,
      quits: sum.quit,
      completionRate: round(Math.min(1, sum.complete / sum.start)),
      hintsPerStart: round(sum.hint / sum.start),
      quitRate: round(Math.min(1, sum.quit / sum.start)),
      dropOffStep: dropOff,
    });
  }
  rows.sort(SORTS[sort] ?? SORTS[DEFAULT_SORT]);
  return { k, rows, hidden };
}

export const CSV_COLUMNS = Object.freeze([
  "activity_id",
  "surface",
  "periods_counted",
  "starts",
  "completes",
  "hints",
  "quits",
  "completion_rate",
  "hints_per_start",
  "quit_rate",
  "drop_off_step",
]);

const guard = (s) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);
const cell = (v) => {
  const s = guard(v === null || v === undefined ? "" : String(v));
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Report rows as RFC 4180 CSV, header first, LF line ends. */
export function reportCsv(report) {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of report.rows)
    lines.push(
      [
        r.activityId,
        r.surface,
        r.daysCounted,
        r.starts,
        r.completes,
        r.hints,
        r.quits,
        r.completionRate,
        r.hintsPerStart,
        r.quitRate,
        r.dropOffStep,
      ]
        .map(cell)
        .join(","),
    );
  return `${lines.join("\n")}\n`;
}
