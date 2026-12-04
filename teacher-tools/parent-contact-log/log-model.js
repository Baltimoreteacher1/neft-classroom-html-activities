// Pure logic for the Parent Contact Log: entries, follow-ups, filters, sorting, coverage. No DOM, no storage.
//
// Stored entry (localStorage "nt-parent-contact-log-v1" is an array of these):
//   { id, date "YYYY-MM-DD", student, guardian, method, reason, summary, followUp, followUpDate, outcome,
//     lang?, interpreter?, followUpDone? }
// lang, interpreter and followUpDone were added later and are optional, so older saved logs load unchanged.

export const METHODS = ["Phone", "Text", "Email", "In person", "Note home", "ClassDojo", "Other"];
export const REASONS = [
  "Positive",
  "Academic",
  "Language progress",
  "Missing work",
  "Attendance",
  "Behavior",
  "Conference",
  "Other",
];
export const INTERPRETERS = [
  "Phone interpreter",
  "In-person interpreter",
  "Bilingual staff",
  "Translated message",
  "Not needed",
];
export const LANGUAGES = [
  "English",
  "Spanish",
  "Arabic",
  "French",
  "Haitian Creole",
  "Portuguese",
  "Vietnamese",
  "Mandarin",
  "Cantonese",
  "Korean",
  "Russian",
  "Ukrainian",
  "Somali",
  "Amharic",
  "Tigrinya",
  "Swahili",
  "Pashto",
  "Dari",
  "Nepali",
];

const text = (v, n = 4000) =>
  String(v ?? "")
    .replace(/\r\n?/g, "\n")
    .trim()
    .slice(0, n);
const oneLine = (v, n = 120) => text(v, n).replace(/\s+/g, " ");
export const isISO = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const pad = (n) => String(n).padStart(2, "0");
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
const utcDay = (iso) => Math.round(Date.parse(`${iso}T12:00:00Z`) / 86400000);

export function addDays(iso, n) {
  const d = new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
/** Whole days from a to b (positive when b is later). */
export const daysBetween = (a, b) => utcDay(b) - utcDay(a);

export const studentKey = (name) => oneLine(name).toLowerCase();
export const newId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function normalizeEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const followUp = Boolean(raw.followUp);
  const followUpDate = isISO(raw.followUpDate) ? raw.followUpDate : "";
  const entry = {
    id: oneLine(raw.id, 40) || newId(),
    date: isISO(raw.date) ? raw.date : "",
    student: oneLine(raw.student, 80),
    guardian: oneLine(raw.guardian, 80),
    method: oneLine(raw.method, 40),
    reason: oneLine(raw.reason, 40),
    summary: text(raw.summary),
    followUp,
    followUpDate: followUp ? followUpDate : "",
    outcome: oneLine(raw.outcome, 400),
  };
  const lang = oneLine(raw.lang, 40);
  const interpreter = oneLine(raw.interpreter, 40);
  if (lang) entry.lang = lang;
  if (interpreter) entry.interpreter = interpreter;
  if (followUp && raw.followUpDone) entry.followUpDone = true;
  return entry;
}

export const normalizeLog = (arr) =>
  (Array.isArray(arr) ? arr : []).map(normalizeEntry).filter((e) => e?.student);

/** "none" | "done" | "overdue" | "today" | "upcoming" | "undated" */
export function followUpState(e, today) {
  if (!e.followUp) return "none";
  if (e.followUpDone) return "done";
  if (!e.followUpDate) return "undated";
  if (e.followUpDate < today) return "overdue";
  return e.followUpDate === today ? "today" : "upcoming";
}
/** Matches the original tool: a follow-up is "due" once its date has come, or when it has no date. */
export const isDue = (e, today) =>
  ["overdue", "today", "undated"].includes(followUpState(e, today));
export const isOpenFollowUp = (e, today) =>
  ["overdue", "today", "undated", "upcoming"].includes(followUpState(e, today));
export const usedInterpreter = (e) => Boolean(e.interpreter) && e.interpreter !== "Not needed";

export const SORTS = {
  newest: (a, b) => b.date.localeCompare(a.date),
  oldest: (a, b) => a.date.localeCompare(b.date),
  student: (a, b) => a.student.localeCompare(b.student) || b.date.localeCompare(a.date),
  followup: (a, b) => (a.followUpDate || "9999").localeCompare(b.followUpDate || "9999"),
};

export function filterEntries(list, f = {}, today = todayISO()) {
  const q = (f.q || "").trim().toLowerCase();
  return list.filter((e) => {
    if (f.method && e.method !== f.method) return false;
    if (f.reason && e.reason !== f.reason) return false;
    if (f.lang && (e.lang || "") !== f.lang) return false;
    if (f.interpreter && !usedInterpreter(e)) return false;
    if (f.open && !isOpenFollowUp(e, today)) return false;
    if (f.from && e.date < f.from) return false;
    if (f.to && e.date > f.to) return false;
    if (!q) return true;
    return [e.student, e.guardian, e.summary, e.outcome, e.lang, e.method, e.reason]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
}

export const sortEntries = (list, key = "newest") => list.slice().sort(SORTS[key] || SORTS.newest);

/** Follow-ups that still need action, grouped for the Follow-ups tab, soonest first inside each group. */
export function groupFollowUps(list, today) {
  const groups = { overdue: [], today: [], upcoming: [], undated: [] };
  for (const e of list) {
    const s = followUpState(e, today);
    if (groups[s]) groups[s].push(e);
  }
  for (const k of ["overdue", "today", "upcoming"])
    groups[k].sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
  return groups;
}

/** Start date for a coverage period. School year starts Aug 1. */
export function periodStart(kind, today, custom = "") {
  if (kind === "month") return `${today.slice(0, 7)}-01`;
  if (kind === "d30") return addDays(today, -29);
  if (kind === "d90") return addDays(today, -89);
  if (kind === "year") {
    const y = Number(today.slice(0, 4));
    return `${Number(today.slice(5, 7)) >= 8 ? y : y - 1}-08-01`;
  }
  return isISO(custom) ? custom : addDays(today, -29);
}

/**
 * One row per student on the list: contacts inside [from, to], the most recent contact ever, positive contacts
 * and interpreter use inside the period. Students never reached in the period sort first, then oldest contact.
 * students: [{ name, lang?, wida? }]
 */
export function coverage(students, entries, from, to, today = todayISO()) {
  const byKey = new Map();
  for (const e of entries) {
    const k = studentKey(e.student);
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(e);
  }
  const rows = students.map((s) => {
    const all = byKey.get(studentKey(s.name)) || [];
    const inPeriod = all.filter((e) => e.date >= from && e.date <= to);
    const last = all.reduce((m, e) => (e.date > m ? e.date : m), "");
    return {
      name: s.name,
      lang: s.lang || "",
      wida: s.wida || 0,
      count: inPeriod.length,
      positive: inPeriod.filter((e) => e.reason === "Positive").length,
      interpreter: inPeriod.filter(usedInterpreter).length,
      last,
      daysAgo: last ? daysBetween(last, today) : null,
    };
  });
  return rows.sort(
    (a, b) =>
      Number(a.count > 0) - Number(b.count > 0) ||
      (a.last || "").localeCompare(b.last || "") ||
      a.name.localeCompare(b.name),
  );
}

/** Logged names that are not on the student list (spelling differences, students who left). */
export function unlistedStudents(students, entries) {
  const known = new Set(students.map((s) => studentKey(s.name)));
  return [...new Set(entries.map((e) => e.student).filter((n) => !known.has(studentKey(n))))];
}

/** Distinct logged students, as roster-style objects, with the language last used for each family. */
export function loggedStudents(entries) {
  const map = new Map();
  for (const e of sortEntries(entries, "oldest")) {
    map.set(studentKey(e.student), { name: e.student, lang: e.lang || "", wida: 0 });
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export const familyEntries = (entries, name) =>
  sortEntries(
    entries.filter((e) => studentKey(e.student) === studentKey(name)),
    "newest",
  );

/** Guardian and language most recently logged for a student, to prefill the next entry. */
export function lastFamilyInfo(entries, name) {
  const [latest] = familyEntries(entries, name);
  const withGuardian = familyEntries(entries, name).find((e) => e.guardian);
  const withLang = familyEntries(entries, name).find((e) => e.lang);
  return {
    guardian: withGuardian?.guardian || "",
    lang: withLang?.lang || "",
    last: latest?.date || "",
  };
}

export function summaryStats(entries, studentCount, today = todayISO()) {
  const since = addDays(today, -6);
  const reached30 = new Set();
  let week = 0;
  let overdue = 0;
  let due = 0;
  for (const e of entries) {
    if (e.date >= since && e.date <= today) week++;
    if (e.date >= addDays(today, -29) && e.date <= today) reached30.add(studentKey(e.student));
    const s = followUpState(e, today);
    if (s === "overdue") overdue++;
    if (s === "overdue" || s === "today" || s === "undated") due++;
  }
  return { week, overdue, due, reached30: reached30.size, studentCount };
}
