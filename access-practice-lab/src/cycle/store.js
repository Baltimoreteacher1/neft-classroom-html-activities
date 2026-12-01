// Learning Cycle records on this device. Nothing here is sent anywhere. The key sits under the lab's progress
// prefix, so the lab's existing backup, restore and "start fresh" already include it.
//
//   { v: 1, alias, lessons: { [lessonId]: { stage, level, events: [], drafts: { [taskId]: [{ t, text, kind, level }] },
//     transcript: { [taskId]: string }, reflections: [{ t, text }], teacherNotes: [] } } }
// The learner's words are kept for the learner's own portfolio and are removed by "Delete my work for this lesson".
import { appendEntry, loadLedger, saveLedger } from "../lang/ledger.js";
import { safeJson, storage } from "../util.js";

export const CYCLE_KEY = "accessPracticeLab:v1:cycle";
export const EXPORT_KIND = "lp.cycle.evidence/1";
export const MAX_EVENTS = 200;
export const MAX_DRAFTS = 12;
export const MAX_TEXT = 4000;

const uid = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const blankLesson = () => ({
  stage: "access",
  level: "",
  events: [],
  drafts: {},
  reflections: [],
  answers: {},
});

export function loadCycle(read = (k) => storage.get(k)) {
  const raw = safeJson(read(CYCLE_KEY), null);
  return {
    v: 1,
    alias: cleanAlias(raw?.alias),
    lessons: raw?.lessons && typeof raw.lessons === "object" ? raw.lessons : {},
  };
}

export function saveCycle(data, write = (k, v) => storage.set(k, v)) {
  return write(CYCLE_KEY, JSON.stringify(data));
}

const isMap = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const rows = (v) => (Array.isArray(v) ? v.filter(isMap) : []);

/** A stored lesson may come from a restored backup, so every field is checked for its shape before use. */
export function lessonRecord(data, lessonId) {
  const blank = blankLesson();
  const kept = isMap(data.lessons[lessonId]) ? data.lessons[lessonId] : {};
  data.lessons[lessonId] = {
    ...blank,
    ...kept,
    events: rows(kept.events),
    reflections: rows(kept.reflections),
    drafts: isMap(kept.drafts)
      ? Object.fromEntries(Object.entries(kept.drafts).map(([task, list]) => [task, rows(list).filter((d) => typeof d.text === "string")]))
      : {},
    answers: isMap(kept.answers) ? kept.answers : {},
  };
  return data.lessons[lessonId];
}

/** A code, never a name: capital letters, digits and hyphens, at most 12 characters. */
export const cleanAlias = (value) =>
  String(value || "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 12);

export function addEvent(record, partial, now = new Date()) {
  const event = { id: partial.id || uid(), t: partial.t || now.toISOString(), ...partial };
  record.events.push(event);
  if (record.events.length > MAX_EVENTS) record.events.splice(0, record.events.length - MAX_EVENTS);
  return event;
}

export function addDraft(record, taskId, draft, now = new Date()) {
  const list = (record.drafts[taskId] ||= []);
  list.push({ t: now.toISOString(), ...draft, text: String(draft.text || "").slice(0, MAX_TEXT) });
  // The first attempt is the evidence of growth, so it is the one never trimmed.
  if (list.length > MAX_DRAFTS) list.splice(1, list.length - MAX_DRAFTS);
  return list;
}

/**
 * Turn an analysis into evidence: one event for the cycle, one entry in the lab's shared evidence ledger so the
 * Growth Map and teacher views that already exist count this work too. The ledger holds numbers, never text.
 */
export function recordAttempt(
  {
    record,
    lesson,
    task,
    stage,
    context,
    analysis,
    level,
    kind,
    helped,
    supports = {},
    modality = "writing",
  },
  io = {},
) {
  const status = Object.fromEntries(Object.entries(analysis.dims).map(([k, v]) => [k, v.status]));
  const event = addEvent(record, {
    kind,
    stage,
    task: task.id,
    context,
    level,
    modality,
    language: analysis.language,
    words: analysis.words,
    contentOk: status.content === "not-checked" ? null : analysis.contentOk,
    reasoningOk: analysis.reasoningOk,
    languageOk: analysis.languageOk,
    misconception: analysis.misconceptions[0]?.id || null,
    dims: status,
    helped: Boolean(helped),
    supports: Object.keys(supports).filter((k) => supports[k]),
    checker: analysis.checker,
  });
  const ledger = loadLedger(io.read);
  appendEntry(ledger, {
    id: event.id,
    t: event.t,
    src: modality === "speaking" ? "speaking" : "writing",
    task: `cycle:${lesson.id}:${task.id}`,
    band: lesson.gradeBand,
    domain: modality === "speaking" ? "Speaking" : "Writing",
    use: task.klu,
    stage:
      level === "independent" ? "independent" : level === "substantial" ? "guided" : "supported",
    kind: kind === "revision" ? "revision" : context === "transfer" ? "transfer" : "first",
    supports: { ...supports, coach: kind === "revision" },
    m: analysis.ledger,
  });
  saveLedger(ledger, io.write);
  return event;
}

/** A copy for a teacher or an approved evaluation. Learner words travel only when the person ticks the box. */
export function exportEvidence(data, lessonId, { includeText = false, now = new Date() } = {}) {
  const record = lessonRecord(data, lessonId);
  const out = {
    kind: EXPORT_KIND,
    lesson: lessonId,
    exportedAt: now.toISOString(),
    alias: data.alias || "",
    events: record.events.map(({ supports, ...e }) => ({ ...e, supports: supports || [] })),
  };
  if (includeText) out.drafts = record.drafts;
  return out;
}

const EVENT_KEYS = [
  "id",
  "t",
  "kind",
  "stage",
  "task",
  "context",
  "level",
  "modality",
  "language",
  "words",
  "contentOk",
  "reasoningOk",
  "languageOk",
  "ok",
  "domain",
  "misconception",
  "dims",
  "helped",
  "supports",
  "checker",
];
const KINDS = new Set([
  "check",
  "attempt",
  "revision",
  "help",
  "rehearsal",
  "prediction",
  "explore",
  "reflection",
]);
const SAFE = /^[\w:.\-+]{0,80}$/;
const safeValue = (v) =>
  typeof v === "string"
    ? SAFE.test(v)
      ? v
      : ""
    : typeof v === "number" || typeof v === "boolean" || v === null
      ? v
      : undefined;

/**
 * Read an exported file. Untrusted input: only known keys survive, strings are limited to identifier characters,
 * and learner text in the file is never read into the class view.
 */
export function parseEvidence(text, knownLessons) {
  if (String(text).length > 400_000) throw new Error("That file is too large.");
  const raw = safeJson(text, null);
  if (raw?.kind !== EXPORT_KIND || !Array.isArray(raw.events))
    throw new Error("That is not a Learning Cycle evidence file.");
  if (knownLessons && !knownLessons.includes(raw.lesson))
    throw new Error("That file is for a lesson this page does not know.");
  const events = raw.events.slice(-MAX_EVENTS).flatMap((e) => {
    if (!e || !KINDS.has(e.kind)) return [];
    const clean = {};
    for (const key of EVENT_KEYS) {
      if (key === "dims")
        clean.dims = Object.fromEntries(
          Object.entries(e.dims || {}).filter(([k, v]) => SAFE.test(k) && SAFE.test(String(v))),
        );
      else if (key === "supports")
        clean.supports = (Array.isArray(e.supports) ? e.supports : [])
          .filter((s) => typeof s === "string" && SAFE.test(s))
          .slice(0, 12);
      else {
        const v = safeValue(e[key]);
        if (v !== undefined) clean[key] = v;
      }
    }
    return [clean];
  });
  return { lesson: String(raw.lesson), alias: cleanAlias(raw.alias), events };
}

export function deleteLesson(data, lessonId, io = {}) {
  delete data.lessons[lessonId];
  const ledger = loadLedger(io.read);
  ledger.entries = ledger.entries.filter(
    (e) => !String(e.task || "").startsWith(`cycle:${lessonId}:`),
  );
  saveLedger(ledger, io.write);
  return data;
}
