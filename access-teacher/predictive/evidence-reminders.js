// Reminders for classroom evidence collection (pure, no DOM): normalize, add, mark done, list due and upcoming,
// and suggest new ones from the 4-week monitoring cadence, cycle review dates and domains with no recent evidence.
import {
  addDays,
  asIso,
  cyclesOf,
  DOMAINS,
  daysBetween,
  defaultId,
  evidenceOf,
  idOrNull,
  isIsoDate,
  isObj,
  REMINDER_KINDS,
  str,
  CADENCE_DAYS,
} from "./evidence.js";

// ---------- reminders ----------
export function normalizeReminder(raw) {
  if (!isObj(raw) || typeof raw.id !== "string" || !raw.id) return null;
  const studentId = idOrNull(raw.studentId);
  const groupId = idOrNull(raw.groupId);
  const text = str(raw.text, 300);
  if (
    !studentId === !groupId ||
    !isIsoDate(raw.dueDate) ||
    !REMINDER_KINDS.includes(raw.kind) ||
    !text
  )
    return null;
  const out = { id: raw.id, dueDate: raw.dueDate, kind: raw.kind, text, done: raw.done === true };
  return studentId ? { id: out.id, studentId, ...out } : { id: out.id, groupId, ...out };
}
export const remindersOf = (state) =>
  (Array.isArray(state?.reminders) ? state.reminders : []).map(normalizeReminder).filter(Boolean);

export function addReminder(state, raw, { makeId = () => defaultId("rm") } = {}) {
  const r = normalizeReminder({ ...raw, id: raw?.id || makeId(), done: false });
  if (!r)
    return {
      ok: false,
      errors: ["A reminder needs a student or group, a real due date, a kind and some text."],
      state,
      reminder: null,
    };
  return {
    ok: true,
    errors: [],
    state: {
      ...state,
      reminders: [...(Array.isArray(state?.reminders) ? state.reminders : []), r],
    },
    reminder: r,
  };
}
export function setReminderDone(state, id, done = true) {
  const list = Array.isArray(state?.reminders) ? state.reminders : [];
  if (!list.some((r) => r?.id === id)) return { ok: false, errors: ["Reminder not found."], state };
  return {
    ok: true,
    errors: [],
    state: {
      ...state,
      reminders: list.map((r) => (r?.id === id ? { ...r, done: Boolean(done) } : r)),
    },
  };
}

const byDue = (a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id);
export const dueReminders = (state, today) =>
  remindersOf(state)
    .filter((r) => !r.done && r.dueDate <= asIso(today))
    .sort(byDue);
export const upcomingReminders = (state, today, withinDays = 14) => {
  const t = asIso(today);
  return remindersOf(state)
    .filter((r) => !r.done && r.dueDate > t && r.dueDate <= addDays(t, withinDays))
    .sort(byDue);
};

/**
 * Suggested reminders that are not already open. One 'collect' per student combines the 4-week monitoring
 * cadence with any domain that has had no evidence for `missingWeeks`; one 'review' per unreviewed cycle whose
 * review date is within a week (or past). Suggestions are not stored until the teacher adds them.
 */
export function suggestReminders(
  state,
  students,
  today,
  { cadenceDays = CADENCE_DAYS, missingWeeks = 6, reviewLeadDays = 7 } = {},
) {
  const t = asIso(today);
  const open = remindersOf(state).filter((r) => !r.done);
  const openFor = (key, id, kind) => open.some((r) => r[key] === id && r.kind === kind);
  const out = [];
  for (const s of students || []) {
    if (openFor("studentId", s.id, "collect")) continue;
    const entries = evidenceOf(state, s.id);
    if (!entries.length) {
      out.push({
        studentId: s.id,
        kind: "collect",
        dueDate: t,
        text: "No classroom evidence recorded yet. Collect one short sample.",
      });
      continue;
    }
    const dates = entries.map((e) => e.date).sort();
    const due = addDays(dates.at(-1), cadenceDays);
    const first = dates[0];
    const missing = DOMAINS.filter((d) => {
      const last =
        entries
          .filter((e) => e.domain === d)
          .map((e) => e.date)
          .sort()
          .at(-1) || first;
      return daysBetween(last, t) >= missingWeeks * 7;
    });
    const cadenceDue = due <= addDays(t, 7);
    if (!cadenceDue && !missing.length) continue;
    const parts = [];
    if (cadenceDue)
      parts.push(`Progress check due ${due} (every ${Math.round(cadenceDays / 7)} weeks).`);
    if (missing.length)
      parts.push(`No evidence in ${missing.join(", ")} for ${missingWeeks}+ weeks.`);
    out.push({
      studentId: s.id,
      kind: "collect",
      dueDate: missing.length && due > t ? t : due,
      text: parts.join(" "),
    });
  }
  for (const c of cyclesOf(state)) {
    if (
      c.status === "reviewed" ||
      c.reviewDate > addDays(t, reviewLeadDays) ||
      openFor("groupId", c.id, "review")
    )
      continue;
    out.push({
      groupId: c.id,
      kind: "review",
      dueDate: c.reviewDate,
      text: `Review cycle "${c.label}": compare the evidence from its first and last weeks.`,
    });
  }
  return out.sort(
    (a, b) =>
      a.dueDate.localeCompare(b.dueDate) ||
      (a.studentId || a.groupId).localeCompare(b.studentId || b.groupId),
  );
}

