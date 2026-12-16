// Remembers the teacher's last view on this device only (localStorage through the lab's store helpers).
// Nothing here is sent anywhere. Roster ids are checked against the loaded roster before use.
import { read, write } from "../store.js";

const KEY = "accessTeacher:v1:mstar:prefs";
const TABS = ["easy", "workspace", "subject", "plan", "groups", "progress", "evidence", "methods"];
const SUBJECTS = ["math", "ela", "science", "social"];
const YEARS = ["2026-27", "2027-28", "2025-26"];
const WEEKS = [4, 6, 8];

/** Returns only values that are valid today; anything else is dropped. */
export function loadPrefs() {
  const p = read(KEY, {}) || {};
  const out = {};
  if (TABS.includes(p.tab) && p.tab !== "workspace") out.tab = p.tab; // the old default now opens the Easy plan
  if (SUBJECTS.includes(p.subject)) out.subject = p.subject;
  if (YEARS.includes(p.year)) out.year = p.year;
  if (WEEKS.includes(p.weeks)) out.weeks = p.weeks;
  if (typeof p.studentId === "string" && p.studentId.length < 80) out.studentId = p.studentId;
  return out;
}

export function savePrefs(ws) {
  write(KEY, { tab: ws.tab, subject: ws.subject, year: ws.year, weeks: ws.weeks, studentId: ws.studentId });
}
