// PLC Data Prep: saved assessments in this browser. Student data never leaves the device.
// localStorage "nt-plc-prep-v1" holds an array of assessments (this key and shape are unchanged since v1):
//   { id, name, standard, date, max, threshold, students: [{ name, score }], strengths, gaps, actions, reteachNotes }
// Added later, all optional: cuts { ex, pr, ap }, items [{ key, label, skill, max }], students[].items / wida / lang / id,
// patterns, auto { <field>: true while the field is still the tool's own draft }.
import { FIELDS } from "./plc-protocol.js";
import { cutsOf, DEFAULT_CUTS } from "./plc-score.js";

export const KEY = "nt-plc-prep-v1";
export const NAMES_KEY = "nt-plc-prep-names";

export const uid = () => `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function blankAssessment() {
  return {
    id: uid(),
    name: "",
    standard: "",
    date: new Date().toISOString().slice(0, 10),
    max: 20,
    threshold: DEFAULT_CUTS.pr,
    cuts: { ...DEFAULT_CUTS },
    students: [],
    items: [],
    strengths: "",
    gaps: "",
    patterns: "",
    reteachNotes: "",
    actions: "",
    auto: Object.fromEntries(FIELDS.map((f) => [f.key, true])),
  };
}

/** Fills the fields older saves lack. A protocol field that already has text counts as the teacher's own. */
export function normalizeAssessment(raw) {
  const a = { ...blankAssessment(), ...raw };
  a.students = Array.isArray(raw.students) ? raw.students : [];
  a.items = Array.isArray(raw.items) ? raw.items : [];
  a.cuts = cutsOf(raw);
  a.threshold = a.cuts.pr;
  a.auto = Object.fromEntries(
    FIELDS.map((f) => [f.key, raw.auto ? raw.auto[f.key] !== false : !String(raw[f.key] ?? "").trim() || (f.key === "actions" && /^[-\s]*$/.test(raw.actions))]),
  );
  return a;
}

export function loadAll(storage = globalThis.localStorage) {
  try {
    const list = JSON.parse(storage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter((x) => x && typeof x === "object").map(normalizeAssessment) : [];
  } catch {
    return [];
  }
}

/** Returns false when the browser blocks or fills storage, so the page can say so. */
export function saveAll(list, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function loadMode(storage = globalThis.localStorage) {
  try {
    return storage.getItem(NAMES_KEY) === "initials" ? "initials" : "names";
  } catch {
    return "names";
  }
}
export function saveMode(mode, storage = globalThis.localStorage) {
  try {
    storage.setItem(NAMES_KEY, mode);
  } catch {
    /* the choice just does not persist */
  }
}
