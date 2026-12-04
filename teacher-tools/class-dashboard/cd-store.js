// Class Dashboard: this tool's own saved data, kept in this browser only.
// localStorage "nt-class-dashboard-v1": { v: 1, settings, classes: { <classKey>: { people, assignments, scores, talk } } }
//   classKey is a My class id (assets/tt-kit/roster.js), "local" for a typed list, or "example".
//   assignments: [{ id, label, date, max }]   scores: [{ a, s, v }] (a = assignment id, s = student name)
//   talk: [{ s, date, n }]   people: [{ name, wida, lang }] (only for "local" and "example"; My class supplies its own)
// Lesson results that activities save on this device ("rma_gradebook" and two sibling keys) are read, never written,
// and are optional: the dashboard works with none of them.
import { nameKey } from "../plc-data-prep/plc-parse.js";
import { DEFAULT_SETTINGS, addDays } from "./cd-model.js";

export const KEY = "nt-class-dashboard-v1";
const LESSON_KEYS = ["rma_gradebook", "rma_game_results", "rma_activity_results"];

export const uid = () => `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const emptyClass = () => ({ people: [], assignments: [], scores: [], talk: [] });

function normalizeClass(c) {
  const arr = (x) => (Array.isArray(x) ? x.filter((v) => v && typeof v === "object") : []);
  return {
    people: arr(c?.people).filter((p) => p.name),
    assignments: arr(c?.assignments).filter((a) => a.id && a.label).map((a) => ({ id: String(a.id), label: String(a.label), date: String(a.date || ""), max: Number(a.max) > 0 ? Number(a.max) : 100 })),
    scores: arr(c?.scores).filter((s) => s.a && s.s),
    talk: arr(c?.talk).filter((t) => t.s && t.date && Number(t.n) > 0).map((t) => ({ s: t.s, date: t.date, n: Number(t.n) })),
  };
}

export function loadStore(storage = globalThis.localStorage) {
  let raw = null;
  try {
    raw = JSON.parse(storage.getItem(KEY) || "null");
  } catch {
    raw = null;
  }
  const classes = {};
  for (const [k, v] of Object.entries(raw?.classes || {})) classes[k] = normalizeClass(v);
  return { v: 1, settings: { ...DEFAULT_SETTINGS, ...(raw?.settings || {}) }, classes };
}

/** Returns false when the browser blocks or fills storage. */
export function saveStore(store, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export const classOf = (store, key) => (store.classes[key] ||= emptyClass());

export function addAssignment(cls, { label, date, max }) {
  const a = { id: uid(), label: String(label).trim() || "Assignment", date, max: Number(max) > 0 ? Number(max) : 100 };
  cls.assignments.push(a);
  return a;
}

/** Sets one score. null removes it, which makes the assignment count as missing once it is due. */
export function setScore(cls, assignmentId, name, v) {
  const key = nameKey(name);
  cls.scores = cls.scores.filter((s) => !(s.a === assignmentId && nameKey(s.s) === key));
  if (Number.isFinite(v)) cls.scores.push({ a: assignmentId, s: name, v });
}

export function setTalk(cls, name, date, n) {
  const key = nameKey(name);
  cls.talk = cls.talk.filter((t) => !(t.date === date && nameKey(t.s) === key));
  if (n > 0) cls.talk.push({ s: name, date, n });
}

/** Adds a pasted sheet. A column whose label matches an existing assignment updates it; others are new, dated `date`. */
export function applySheet(cls, sheet, date) {
  const ids = new Map();
  for (const col of sheet.assignments) {
    const found = cls.assignments.find((a) => a.label.toLowerCase() === col.label.toLowerCase());
    ids.set(col.label, found ? found.id : addAssignment(cls, { label: col.label, date, max: col.max }).id);
  }
  for (const s of sheet.scores) {
    if (Number.isFinite(s.v)) setScore(cls, ids.get(s.label), s.s, s.v);
  }
  return sheet.assignments.length;
}

/** Lesson results saved on this device, as assignments and scores. Empty when there are none. */
export function readLessonResults(storage = globalThis.localStorage) {
  const records = [];
  for (const k of LESSON_KEYS) {
    try {
      const list = JSON.parse(storage.getItem(k) || "[]");
      if (Array.isArray(list)) records.push(...list);
    } catch {
      /* a malformed key is ignored */
    }
  }
  const assignments = new Map();
  const scores = [];
  for (const r of records) {
    const name = String(r?.studentName ?? "").trim();
    const attempts = Number(r?.attempts) || 0;
    const pct = r?.pct != null ? Number(r.pct) : attempts > 0 ? ((Number(r.correct) || 0) / attempts) * 100 : null;
    if (!name || pct === null || Number.isNaN(pct)) continue;
    const label = String(r.lessonTitle || r.lessonId || "Lesson").trim();
    const id = `lesson:${r.lessonId || label}`;
    const date = String(r.date || "").slice(0, 10);
    if (!assignments.has(id)) assignments.set(id, { id, label, date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "", max: 100 });
    scores.push({ a: id, s: name, v: pct });
  }
  return { assignments: [...assignments.values()].filter((a) => a.date), scores };
}

/** Class data plus lesson results for the students already in the class (everyone when the class is empty). */
export function withLessonResults(cls, people, lessons) {
  const known = new Set([...people.map((p) => nameKey(p.name)), ...cls.scores.map((s) => nameKey(s.s))]);
  const keep = (s) => !known.size || known.has(nameKey(s.s));
  const scores = lessons.scores.filter(keep);
  const used = new Set(scores.map((s) => s.a));
  return {
    ...cls,
    assignments: [...cls.assignments, ...lessons.assignments.filter((a) => used.has(a.id))],
    scores: [...cls.scores, ...scores],
  };
}

const PEOPLE = [
  ["Ana Lopez", 2, "Spanish", 52],
  ["Ahmed Hassan", 3, "Arabic", 70],
  ["Linh Tran", 4, "Vietnamese", 84],
  ["Mateo Rivera", 1, "Spanish", 36],
  ["Fatima Noor", 2, "Somali", 50],
  ["Chen Wei", 5, "Mandarin", 92],
  ["Sofia Mendez", 3, "Spanish", 66],
  ["Yusuf Ali", 2, "Arabic", 58],
  ["Priya Nair", 5, "Malayalam", 90],
  ["Diego Herrera", 4, "Spanish", 78],
  ["Amira Khalil", 3, "Arabic", 72],
  ["Jun Park", 4, "Korean", 82],
  ["Camila Torres", 1, "Spanish", 40],
  ["Omar Said", 3, "Arabic", 62],
  ["Mai Nguyen", 5, "Vietnamese", 88],
  ["Nia Johnson", 6, "English", 94],
];
const WORK = [
  ["Vocabulary check", 10, -33, 0],
  ["Reading response", 20, -27, -4],
  ["Listening quiz", 10, -21, 6],
  ["Speaking rubric", 4, -14, -2],
  ["Writing sample", 20, -8, 3],
  ["Exit ticket", 5, -3, -6],
];
const MISSED = new Set(["3:4", "3:5", "7:4", "12:3", "12:4", "12:5", "5:5"]);
const SILENT = new Set([12]);
const TALK_DAYS = [-1, -2, -4, -8, -11];

/** A language class with typed scores and talk counts, dated back from `today`, with a few gaps to find. */
export function exampleClass(today) {
  const cls = emptyClass();
  cls.people = PEOPLE.map(([name, wida, lang]) => ({ name, wida, lang }));
  const ids = WORK.map(([label, max, ago]) => addAssignment(cls, { label, max, date: addDays(today, ago) }).id);
  PEOPLE.forEach(([name, , , strength], i) => {
    WORK.forEach(([, max, , shift], j) => {
      if (MISSED.has(`${i}:${j}`)) return;
      const pct = Math.max(8, Math.min(100, strength + shift + ((i * 7 + j * 11) % 15) - 7));
      setScore(cls, ids[j], name, Math.round((pct / 100) * max));
    });
    if (SILENT.has(i)) return;
    TALK_DAYS.forEach((ago, d) => {
      const n = Math.max(0, Math.round((strength / 100) * 3 + ((i + d) % 3) - 1));
      setTalk(cls, name, addDays(today, ago), i === 3 && d > 1 ? 0 : n);
    });
  });
  return cls;
}
