import { normalizeBand } from "../bands.js";
import { UNITS } from "./curriculum.js";

export const DOMAINS = ["Listening", "Reading", "Speaking", "Writing"];
export const SUPPORTS = ["scaffold", "guided", "independent"];
export const ROLES = ["student", "family", "teacher"];
export const TOTAL_LESSONS = 32;
import { cleanLesson } from "../store.js";
export { cleanLesson, cleanSequence, mergeSequence } from "../store.js";
export const unitById = (id) => UNITS.find((u) => u.id === id) || null;
export const lessonKey = (unit, week) => `${unit}:${week}`;

export function optionsFrom(query = {}) {
  const get = (key) => query instanceof URLSearchParams ? query.get(key) : query[key];
  const week = Number(get("week"));
  return {
    band: normalizeBand(get("grades")),
    role: ROLES.includes(get("for")) ? get("for") : "student",
    focus: DOMAINS.includes(get("focus")) ? get("focus") : "",
    support: SUPPORTS.includes(get("support")) ? get("support") : "guided",
    unit: unitById(get("unit"))?.id || "",
    week: Number.isInteger(week) && week >= 1 && week <= 4 ? week : 1,
  };
}

/** Share only instructional choices. Never carry arbitrary query fields or learner data. */
export function pathHref(options = {}) {
  const o = optionsFrom(options);
  const q = new URLSearchParams({ for: o.role });
  if (o.band) q.set("grades", o.band === "3-5" ? "4-5" : o.band);
  else q.set("choose", "1");
  if (o.unit) { q.set("unit", o.unit); q.set("week", String(o.week)); }
  if (o.focus) q.set("focus", o.focus);
  q.set("support", o.support);
  return `/access-practice-lab/learning-path?${q}`;
}

export const lessonRecord = (state, band, unit, week) => cleanLesson(state?.bands?.[band]?.lessons?.[lessonKey(unit, week)]);
export function readyToFinish(record) {
  const r = cleanLesson(record);
  return Boolean(r.checks.listening?.correct && r.checks.reading?.correct && r.spoken && r.draft.trim() && r.reviewed.length === 3);
}
export const isFinished = (record) => Boolean(record?.completedAt && readyToFinish(record));
export function nextLesson(state, band) {
  const plan = state?.bands?.[band]?.plan;
  if (plan?.unit && unitById(plan.unit)) {
    const start = UNITS.findIndex((u) => u.id === plan.unit) * 4 + plan.week - 1;
    for (let i = start; i < TOTAL_LESSONS; i++) {
      const unit = UNITS[Math.floor(i / 4)], week = i % 4 + 1;
      if (!isFinished(lessonRecord(state, band, unit.id, week))) return { unit: unit.id, week };
    }
  }
  for (const unit of UNITS) for (let week = 1; week <= 4; week++)
    if (!isFinished(lessonRecord(state, band, unit.id, week))) return { unit: unit.id, week };
  return null;
}
export function completedCount(state, band) {
  return UNITS.reduce((n, u) => n + [1, 2, 3, 4].filter((w) => isFinished(lessonRecord(state, band, u.id, w))).length, 0);
}
