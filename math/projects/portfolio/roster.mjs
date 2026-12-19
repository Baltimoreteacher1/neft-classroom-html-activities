/**
 * Roster logic for the teacher view. Pure functions plus two small localStorage stores; nothing here
 * touches the network. A "student" is only a label the teacher types (initials or a class number),
 * so no name has to leave anyone's head. Imported backups are the files the Studio itself downloads;
 * each one goes through the Studio's own `clean` before anything reads it.
 */
import { STUDIO_RUBRIC } from "../../../curriculum/projects/studio/rubric.mjs";
import { fieldsFor } from "../../../curriculum/projects/studio/math.mjs";
import { clean, progress } from "../../../curriculum/projects/studio/state.mjs";
import { getProject, PROJECTS } from "../../../curriculum/projects/studio/projects.mjs";

export const LIMITS = { files: 40, bytes: 1_500_000, label: 40, comment: 1000, students: 60 };
export const ROSTER_KEY = "nt-project-roster:v1";
export const TEACHER_KEY = "nt-project-teacher:v1";
export const RUBRIC_ROWS = STUDIO_RUBRIC.length;
export const DEVICE_LABEL = "This device";

const WORDS = 1500;
const cap = (v, n = WORDS) => (typeof v === "string" ? v.slice(0, n) : "");
const RESERVED = /^(__proto__|constructor|prototype)$/i;
/** A label is plain text of at most 40 characters. "|" joins score keys and a few names are object internals. */
export const safeLabel = (v) => {
  const label = String(v ?? "")
    .replace(/[\u0000-\u001f<>|]/g, "")
    .trim()
    .slice(0, LIMITS.label);
  return RESERVED.test(label) ? "" : label;
};

/** What the teacher sees about one saved mission: small, plain data with capped text. */
export function cellFromState(project, state) {
  const p = progress(project, state);
  const first = state.baseline?.design ? plain(state.baseline.design) : null;
  const design = plain(state.design);
  const changes = first
    ? fieldsFor(project)
        .filter((f) => first[f.key] !== undefined && first[f.key] !== design[f.key])
        .map((f) => `${f.label}: ${first[f.key]} to ${design[f.key]}`)
    : [];
  return {
    id: project.id,
    step: Math.min(5, state.stage + 1),
    checks: p.passed,
    total: p.total,
    ready: Boolean(p.ready),
    words: {
      context: cap(state.choice, 80),
      vision: cap(state.vision),
      evidence: state.evidence.map((e) => cap(e)),
      critique: cap(state.critique),
      revision: cap(state.revision),
      claim: cap(state.claim),
    },
    changes,
  };
}

function plain(design) {
  return Object.fromEntries(
    Object.entries(design || {})
      .filter(([, v]) => ["string", "number"].includes(typeof v))
      .map(([k, v]) => [String(k).slice(0, 40), String(v).slice(0, 80)]),
  );
}

const int = (v, lo, hi, fallback) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : fallback;
};
/** A cell read back from storage or a class file: re-checked field by field, never trusted. */
export function cleanCell(raw) {
  const project = raw && typeof raw === "object" ? getProject(raw.id) : null;
  if (!project || !raw.words || typeof raw.words !== "object") return null;
  const evidence = Array.isArray(raw.words.evidence) ? raw.words.evidence.slice(0, 3) : [];
  return {
    id: project.id,
    step: int(raw.step, 1, 5, 1),
    checks: int(raw.checks, 0, 20, 0),
    total: int(raw.total, 0, 20, 6),
    ready: raw.ready === true,
    words: {
      context: cap(raw.words.context, 80),
      vision: cap(raw.words.vision),
      evidence: [0, 1, 2].map((i) => cap(evidence[i])),
      critique: cap(raw.words.critique),
      revision: cap(raw.words.revision),
      claim: cap(raw.words.claim),
    },
    changes: (Array.isArray(raw.changes) ? raw.changes : []).slice(0, 12).map((c) => cap(c, 200)),
  };
}

/** Only a save with real work in it counts as a record. */
const touched = (cell) =>
  cell.step > 1 ||
  cell.checks > 0 ||
  cell.words.context ||
  cell.words.vision ||
  cell.words.claim ||
  cell.words.evidence.some(Boolean);

/** One downloaded Studio backup. Throws a message a teacher can act on. */
export function parseBackup(name, text) {
  if (typeof text !== "string" || text.length > LIMITS.bytes)
    throw new Error(`${name}: this file is too large to be a project backup.`);
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error(`${name}: this is not a project backup (the file is not readable).`);
  }
  const project = raw && typeof raw === "object" ? getProject(raw.projectId) : null;
  if (!project || raw.version !== 1)
    throw new Error(`${name}: this is not a Project Studio backup.`);
  let state;
  try {
    state = clean(project, raw);
  } catch {
    throw new Error(`${name}: this backup could not be read for ${project.title}.`);
  }
  const cell = cellFromState(project, state);
  if (!touched(cell)) throw new Error(`${name}: nothing has been done in this backup yet.`);
  return cell;
}

/** A roster is { [label]: { [projectId]: cell } }. */
export function addBackups(roster, label, files) {
  const who = safeLabel(label);
  const errors = [];
  if (!who) return { roster, added: 0, errors: ["Type a label for the student first (initials or a class number)."] };
  if (files.length > LIMITS.files)
    return { roster, added: 0, errors: [`Choose at most ${LIMITS.files} files at a time.`] };
  if (!Object.hasOwn(roster, who) && Object.keys(roster).length >= LIMITS.students)
    return { roster, added: 0, errors: [`A roster holds at most ${LIMITS.students} students.`] };
  const mine = Object.hasOwn(roster, who) ? { ...roster[who] } : {};
  let added = 0;
  for (const file of files) {
    try {
      const cell = parseBackup(file.name, file.text);
      mine[cell.id] = cell;
      added += 1;
    } catch (error) {
      errors.push(error.message);
    }
  }
  return { roster: added ? { ...roster, [who]: mine } : roster, added, errors };
}

export function removeStudent(roster, label) {
  const next = { ...roster };
  delete next[label];
  return next;
}
/** Scores belong to a student on the roster: drop the ones whose student is gone. */
export function pruneScores(scores, roster) {
  return Object.fromEntries(Object.entries(scores).filter(([key]) => Object.hasOwn(roster, key.split("|")[0])));
}

/** A student's status on one mission, in words the table can show. */
export function statusOf(cell) {
  if (!cell) return { key: "none", text: "Not started" };
  if (cell.ready) return { key: "ready", text: "Ready to hand in" };
  return { key: "going", text: `Step ${cell.step} of 5 · ${cell.checks}/${cell.total} checks` };
}

/* ---------- stores (teacher's device only) ---------- */
function read(storage, key) {
  try {
    const value = JSON.parse(storage.getItem(key));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}
function write(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export const loadRoster = (storage) => {
  const stored = read(storage, ROSTER_KEY);
  const out = {};
  for (const [label, cells] of Object.entries(stored)) {
    const who = safeLabel(label);
    if (!who || !cells || typeof cells !== "object") continue;
    if (!Object.hasOwn(out, who) && Object.keys(out).length >= LIMITS.students) continue;
    out[who] ??= {};
    for (const [id, raw] of Object.entries(cells)) {
      const cell = cleanCell(raw);
      if (cell && cell.id === id) out[who][cell.id] = cell;
    }
  }
  return out;
};
export const saveRoster = (storage, roster) => write(storage, ROSTER_KEY, roster);

const scoreKey = (label, id) => `${safeLabel(label)}|${id}`;
export function loadScores(storage) {
  const stored = read(storage, TEACHER_KEY);
  const out = {};
  for (const [key, value] of Object.entries(stored)) {
    const [label, id] = key.split("|");
    if (!label || !getProject(id) || !value || typeof value !== "object") continue;
    const rubric = Array.from({ length: RUBRIC_ROWS }, (_, i) => {
      const n = Number(value.rubric?.[i]);
      return Number.isInteger(n) && n >= 1 && n <= 4 ? n : 0;
    });
    out[scoreKey(label, id)] = { rubric, comment: cap(value.comment, LIMITS.comment) };
  }
  return out;
}
export const saveScores = (storage, scores) => write(storage, TEACHER_KEY, scores);
export const scoreFor = (scores, label, id) =>
  scores[scoreKey(label, id)] || { rubric: Array(RUBRIC_ROWS).fill(0), comment: "" };
export function setScore(scores, label, id, patch) {
  const current = scoreFor(scores, label, id);
  const rubric = Array.isArray(patch.rubric)
    ? current.rubric.map((v, i) => {
        const n = Number(patch.rubric[i]);
        return Number.isInteger(n) && n >= 0 && n <= 4 ? n : v;
      })
    : current.rubric;
  const comment = typeof patch.comment === "string" ? cap(patch.comment, LIMITS.comment) : current.comment;
  return { ...scores, [scoreKey(label, id)]: { rubric, comment } };
}

/* ---------- export ---------- */
/** Spreadsheet-safe: a cell that starts like a formula is made plain text. */
export const csvCell = (value) => {
  let s = String(value ?? "");
  if (/^[\s\u200e\u200f\ufeff]*[=+\-@]/.test(s) || /^[\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

export function rosterCSV(roster, scores) {
  const head = [
    "Student",
    "Unit",
    "Project",
    "Status",
    "Checks matched",
    ...STUDIO_RUBRIC.map((r) => `${r.name} (1-4)`),
    "Teacher comment",
  ];
  const lines = [head.map(csvCell).join(",")];
  for (const label of Object.keys(roster).sort()) {
    for (const project of PROJECTS) {
      const cell = roster[label][project.id];
      if (!cell) continue;
      const s = scoreFor(scores, label, project.id);
      lines.push(
        [
          label,
          project.unit,
          project.title,
          statusOf(cell).text,
          `${cell.checks}/${cell.total}`,
          ...s.rubric.map((n) => (n ? n : "")),
          s.comment,
        ]
          .map(csvCell)
          .join(","),
      );
    }
  }
  return `${lines.join("\n")}\n`;
}
