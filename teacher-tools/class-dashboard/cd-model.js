// Class Dashboard: turns a class's assignments, scores and talk counts into per-student metrics, flags,
// language-level groups and trends. Pure functions, no DOM, no storage. Dates are YYYY-MM-DD strings.
import { nameKey } from "../plc-data-prep/plc-parse.js";

export const DEFAULT_SETTINGS = { lowCut: 70, staleDays: 14, includeLessons: true };
export const TALK_WINDOW_DAYS = 14;

export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (iso, n) => {
  const [y, m, d] = iso.split("-").map(Number);
  return localDate(new Date(y, m - 1, d + n));
};
export const daysBetween = (from, to) => {
  const t = (s) => Date.UTC(...s.split("-").map((v, i) => (i === 1 ? v - 1 : Number(v))));
  return Math.round((t(to) - t(from)) / 86400000);
};

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const finite = (v) => typeof v === "number" && Number.isFinite(v);

/** People of a class: the given list plus any name that appears in the scores or talk counts. */
export function peopleOf(people, scores, talk) {
  const seen = new Map();
  for (const p of people) if (p.name && !seen.has(nameKey(p.name))) seen.set(nameKey(p.name), { name: p.name, wida: p.wida || 0, lang: p.lang || "" });
  for (const n of [...scores.map((s) => s.s), ...talk.map((t) => t.s)]) {
    if (n && !seen.has(nameKey(n))) seen.set(nameKey(n), { name: n, wida: 0, lang: "" });
  }
  return [...seen.values()];
}

/** The score of one student on one assignment, or null. The last entry wins. */
export function scoreOf(scores, assignmentId, name) {
  const key = nameKey(name);
  let found = null;
  for (const s of scores) if (s.a === assignmentId && nameKey(s.s) === key) found = finite(s.v) ? s.v : null;
  return found;
}

function studentMetrics(person, assignments, scores, talk, settings, today, graded) {
  const key = nameKey(person.name);
  const mine = new Map();
  for (const s of scores) if (nameKey(s.s) === key) mine.set(s.a, finite(s.v) ? s.v : null);
  const entries = [];
  const missing = [];
  for (const a of assignments) {
    const v = mine.get(a.id);
    if (finite(v) && a.max > 0) entries.push({ a, v, pct: (v / a.max) * 100 });
    else if (graded.has(a.id) && a.date <= today) missing.push(a);
  }
  const low = entries.filter((e) => e.pct < settings.lowCut);
  const pcts = entries.map((e) => e.pct);
  const last3 = pcts.slice(-3);
  const before = pcts.slice(0, -3);
  const change = before.length >= 2 && last3.length === 3 ? mean(last3) - mean(before) : null;
  const myTalk = talk.filter((t) => nameKey(t.s) === key);
  const since = addDays(today, -(TALK_WINDOW_DAYS - 1));
  const dates = [...entries.map((e) => e.a.date), ...myTalk.filter((t) => t.n > 0).map((t) => t.date)].sort();
  const lastDate = dates.at(-1) || null;
  return {
    ...person,
    key,
    entries,
    missing,
    low,
    avgPct: mean(pcts),
    latest: entries.at(-1) || null,
    change,
    talkRecent: myTalk.filter((t) => t.date >= since && t.date <= today).reduce((a, t) => a + t.n, 0),
    lastDate,
    idleDays: lastDate ? daysBetween(lastDate, today) : null,
  };
}

/** Plain-language reasons to check in with a student, most pressing first. */
export function flagsOf(m, ctx, settings) {
  const out = [];
  if (m.missing.length) out.push({ kind: "missing", text: `Missing ${m.missing.length}: ${m.missing.slice(0, 3).map((a) => a.label).join(", ")}${m.missing.length > 3 ? ` and ${m.missing.length - 3} more` : ""}` });
  if (m.avgPct !== null && m.avgPct < settings.lowCut) out.push({ kind: "low", text: `Average ${Math.round(m.avgPct)}%, under ${settings.lowCut}%` });
  else if (m.latest && m.latest.pct < settings.lowCut) out.push({ kind: "low", text: `Latest score ${Math.round(m.latest.pct)}% on ${m.latest.a.label}` });
  if (m.change !== null && m.change <= -10) out.push({ kind: "drop", text: `Recent scores are ${Math.round(-m.change)} points under earlier ones` });
  if (ctx.hasData && (m.idleDays === null || m.idleDays > settings.staleDays)) {
    out.push({ kind: "stale", text: m.idleDays === null ? "No scores or talk counts yet" : `No new data in ${m.idleDays} days` });
  }
  if (ctx.talkMedian >= 3 && m.talkRecent === 0) out.push({ kind: "quiet", text: `No talk counts in ${TALK_WINDOW_DAYS} days (class median ${ctx.talkMedian})` });
  return out;
}

const groupRows = (students, keyOf, assignedCount) => {
  const map = new Map();
  for (const s of students) {
    const k = keyOf(s);
    if (k === "" || k === 0) continue;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(s);
  }
  return [...map].map(([key, list]) => ({
    key,
    n: list.length,
    avgPct: mean(list.map((s) => s.avgPct).filter((v) => v !== null)),
    missingRate: assignedCount ? list.reduce((a, s) => a + s.missing.length, 0) / (assignedCount * list.length) : 0,
    talkAvg: mean(list.map((s) => s.talkRecent)),
    flagged: list.filter((s) => s.flags.length).length,
  }));
};

/** Everything the dashboard shows, from one class's raw data. */
export function buildOverview({ people = [], assignments = [], scores = [], talk = [] }, settings = DEFAULT_SETTINGS, today = localDate()) {
  const ordered = [...assignments].sort((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label));
  // An assignment counts toward missing work once at least one score is in, so a new empty one flags nobody.
  const graded = new Set(scores.filter((s) => finite(s.v)).map((s) => s.a));
  const students = peopleOf(people, scores, talk).map((p) => studentMetrics(p, ordered, scores, talk, settings, today, graded));
  const talkValues = students.map((s) => s.talkRecent).sort((a, b) => a - b);
  const talkMedian = talkValues.length ? talkValues[Math.floor(talkValues.length / 2)] : 0;
  const ctx = { hasData: ordered.length > 0 || talk.length > 0, talkMedian };
  for (const s of students) s.flags = flagsOf(s, ctx, settings);
  const dueCount = ordered.filter((a) => graded.has(a.id) && a.date <= today).length;
  const perAssignment = ordered.map((a) => {
    const got = students.map((s) => s.entries.find((e) => e.a.id === a.id)).filter(Boolean);
    return { ...a, avgPct: mean(got.map((e) => e.pct)), scored: got.length, missing: graded.has(a.id) && a.date <= today ? students.length - got.length : 0 };
  });
  const since = addDays(today, -(TALK_WINDOW_DAYS - 1));
  const talkDays = [...new Set(talk.filter((t) => t.date >= since && t.date <= today).map((t) => t.date))].sort().map((date) => ({
    date,
    total: talk.filter((t) => t.date === date).reduce((a, t) => a + t.n, 0),
  }));
  return {
    today,
    settings,
    students,
    assignments: perAssignment,
    flagged: students.filter((s) => s.flags.length).sort((a, b) => b.flags.length - a.flags.length || (a.avgPct ?? 101) - (b.avgPct ?? 101)),
    classAvg: mean(students.map((s) => s.avgPct).filter((v) => v !== null)),
    missingTotal: students.reduce((a, s) => a + s.missing.length, 0),
    missingRate: dueCount && students.length ? students.reduce((a, s) => a + s.missing.length, 0) / (dueCount * students.length) : 0,
    talkTotal: students.reduce((a, s) => a + s.talkRecent, 0),
    talkMedian,
    talkDays,
    wida: groupRows(students, (s) => s.wida, dueCount).sort((a, b) => a.key - b.key),
    langs: groupRows(students, (s) => s.lang.trim().toLowerCase(), dueCount)
      .map((g) => ({ ...g, label: students.find((s) => s.lang.trim().toLowerCase() === g.key).lang.trim() }))
      .sort((a, b) => b.n - a.n),
  };
}
