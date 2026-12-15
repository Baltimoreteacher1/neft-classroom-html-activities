// One value read from a teacher's file, with where it came from. Pure. A value that was not found stays blank and is
// flagged; nothing here fills one in.
import { clean, hashText } from "./limits.js";

export const FIELDS = [
  "title",
  "grade",
  "subject",
  "dates",
  "objective",
  "standards",
  "vocabulary",
  "language",
];
/** A lesson needs these before a language map means anything; the rest may be absent from a file. */
export const REQUIRED = ["title", "grade", "subject", "objective"];
export const FLAGS = ["missing", "duplicate", "ambiguous", "low"];

/** {v, src, flags, by, note}. src is null for something a teacher typed. */
export const fact = (v, src = null, flags = []) => ({
  v: clean(v).slice(0, 600),
  src: src && { ...src, quote: clean(src.quote).slice(0, 120) },
  flags: [...new Set(flags)],
  by: src ? "file" : "",
  note: "",
});

const ORDINAL = /^(?:grade|gr\.?|grado|grados|grades)?\s*(k|pk|\d{1,2})(?:st|nd|rd|th|\.?º)?(?:\s*grade)?$/i;
/** K-12 as a number, or null when the text is not exactly one grade. */
export function gradeNumber(v) {
  const s = clean(v);
  if (/^kinder(garten)?$/i.test(s)) return 0;
  const m = ORDINAL.exec(s);
  if (!m) return null;
  if (/^k$/i.test(m[1])) return 0;
  const n = Number(m[1]);
  return n >= 1 && n <= 12 ? n : null;
}

const SUBJECTS = [
  ["math", /\b(math\w*|matem[aá]ticas?|algebra|geometry)\b/i],
  ["science", /\b(science|ciencias?(?! sociales)|biology|chemistry|physics)\b/i],
  ["social-studies", /\b(social studies|history|civics|geography|ciencias sociales|historia)\b/i],
  ["ela", /\b(ela|english|language arts|reading|literacy|lengua|lectura)\b/i],
];
/** The site's subject id, or "" when the words name none or more than one of them. */
export function subjectId(v) {
  const hits = SUBJECTS.filter(([, re]) => re.test(v || "")).map(([id]) => id);
  return hits.length === 1 ? hits[0] : "";
}

/** Standard codes written in a text, as written. A code is copied from the file or it does not exist. */
export function standardCodes(text) {
  const re =
    /\b(?:[A-Z]{2,5}[.-])*(?:(?:K|\d{1,2})\.[A-Z]{1,3}\.[A-Z]\.\d+[a-z]?|(?:K|\d{1,2}|MS|HS)-(?:PS|LS|ESS|ETS)\d-\d|(?:RL|RI|RF|W|SL|L)\.(?:K|\d{1,2})\.\d+[a-z]?)(?![\w.]*\w)/g;
  return [...new Set(String(text || "").match(re) || [])];
}

const UNIT_PREFIX = /^(?:unit|module|chapter|unidad|m[oó]dulo|cap[ií]tulo)\s+[\divx]+\s*[:.–-]?\s*|^\d+\s*[.):–-]\s+/i;
const LESSON_PREFIX = /^(?:lesson|session|day|lecci[oó]n|sesi[oó]n|d[ií]a)\s+[\d.]+\s*[:.–-]?\s*|^\d+(?:\.\d+)*\s*[.):–-]\s+/i;
const fold = (s) =>
  clean(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
/** A name without its number, so a lesson that moves from 2 to 3 keeps its identity. */
export const unitKey = (title) => fold(clean(title).replace(UNIT_PREFIX, "")) || fold(title);
export const lessonKey = (title) => fold(clean(title).replace(LESSON_PREFIX, "")) || fold(title);
export const unitId = (title) => `u-${hashText(unitKey(title))}`;
export const lessonId = (unitTitle, title, objective = "") =>
  `l-${hashText(`${unitKey(unitTitle)}|${lessonKey(title) || `objective ${fold(objective)}`}`)}`;

export const value = (lesson, field) => {
  const v = lesson?.facts?.[field]?.v;
  return typeof v === "string" ? v : "";
};
export const words = (lesson) =>
  value(lesson, "vocabulary")
    .split(/[;,•|\n]/)
    .map(clean)
    .filter(Boolean)
    .slice(0, 12);

/** A teacher's own value. It replaces the file's value and is kept when a newer file is imported. */
export function editFact(lesson, field, v, note) {
  const old = lesson.facts[field] || fact("");
  const next = clean(v).slice(0, 600);
  const changed = next !== old.v;
  lesson.facts[field] = {
    ...old,
    v: next,
    ...(changed ? { by: "teacher", file: old.file ?? { v: old.v, src: old.src }, src: null } : {}),
    flags: changed ? (next || !REQUIRED.includes(field) ? [] : ["missing"]) : old.flags,
    note: note === undefined ? old.note : clean(note).slice(0, 200),
  };
  if (changed) lesson.approved = false;
  return changed;
}
