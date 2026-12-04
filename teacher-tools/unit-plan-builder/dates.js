// School-day date helpers for the Unit Plan Builder. Dates are "YYYY-MM-DD" strings; no time zones involved.

const noon = (iso) => new Date(`${iso}T12:00:00Z`);
export const isISO = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false;
  const d = noon(s);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
export const addDays = (iso, n) =>
  new Date(noon(iso).getTime() + n * 86400000).toISOString().slice(0, 10);
export const weekday = (iso) => noon(iso).getUTCDay();
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const MDY = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const toISO = (s) => {
  const m = MDY.exec(s);
  const iso = m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : s;
  return isISO(iso) ? iso : "";
};

/**
 * Reads a list of no-school days: one per line or comma separated; "2026-12-21 to 2027-01-01" is a range.
 * Accepts YYYY-MM-DD and M/D/YYYY. Returns { days: Set, bad: [text that was not understood] }.
 */
export function parseSkipDays(text) {
  const days = new Set();
  const bad = [];
  for (const raw of String(text ?? "").split(/[\n,;]+/)) {
    const part = raw.trim();
    if (!part) continue;
    const [a, b] = part.split(/\s+(?:to|through|-)\s+/i).map((x) => toISO(x.trim()));
    const range = /\s+(?:to|through|-)\s+/i.test(part);
    if (!a || (range && !b)) {
      bad.push(part);
      continue;
    }
    for (let d = a, n = 0; d <= (range ? b : a) && n < 400; d = addDays(d, 1), n++) days.add(d);
  }
  return { days, bad };
}

/** calendar: { weekdays: [1..5], skip: "text of no-school days" }. Weekdays use 0 = Sunday. */
export const makeCalendar = (cal = {}) => ({
  weekdays: new Set(Array.isArray(cal.weekdays) ? cal.weekdays : [1, 2, 3, 4, 5]),
  skip: parseSkipDays(cal.skip).days,
});

export const isSchoolDay = (iso, cal) => cal.weekdays.has(weekday(iso)) && !cal.skip.has(iso);

/** Moves one school day forward (dir 1) or back (dir -1); gives up after a year of non-school days. */
export function stepSchoolDay(iso, dir, cal) {
  let d = iso;
  for (let i = 0; i < 366; i++) {
    d = addDays(d, dir);
    if (isSchoolDay(d, cal)) return d;
  }
  return iso;
}

export const nextSchoolDay = (iso, cal) => stepSchoolDay(iso, 1, cal);

/** The date itself when it is a school day, otherwise the next one. */
export const onOrAfterSchoolDay = (iso, cal) =>
  isSchoolDay(iso, cal) ? iso : nextSchoolDay(iso, cal);

/** One date per lesson, one lesson per school day, starting on or after start. */
export function fillDates(count, start, cal) {
  const out = [];
  let d = onOrAfterSchoolDay(start, cal);
  for (let i = 0; i < count; i++) {
    out.push(d);
    d = nextSchoolDay(d, cal);
  }
  return out;
}

/** Moves a date by n school days (negative = earlier). Blank or invalid dates stay as they are. */
export function shiftDate(iso, n, cal) {
  if (!isISO(iso) || !n) return iso;
  let d = iso;
  for (let i = 0; i < Math.abs(n); i++) d = stepSchoolDay(d, n > 0 ? 1 : -1, cal);
  return d;
}

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const dayName = (iso) => DAY_NAMES[weekday(iso)];
