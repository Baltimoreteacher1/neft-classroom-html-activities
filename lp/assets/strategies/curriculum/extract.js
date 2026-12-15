// A Source (read-source.js) -> units and lessons with a source pointer on every fact. Pure and deterministic: it looks
// for labels and column names, and leaves blank whatever the file does not say.
import {
  FIELDS,
  fact,
  gradeNumber,
  lessonId,
  REQUIRED,
  standardCodes,
  subjectId,
  unitId,
} from "./facts.js";
import { clean, hashText } from "./limits.js";

const COLUMNS = [
  ["unit", /^(unit|module|chapter|theme|unidad|m[oó]dulo|tema)( (title|name|t[ií]tulo))?$/i],
  ["title", /^(lesson|session|topic|lecci[oó]n|sesi[oó]n)( (title|name|t[ií]tulo))?$|^title$|^t[ií]tulo$/i],
  ["grade", /^(grade|grade level|grado)$/i],
  ["subject", /^(subject|content area|materia|asignatura)$/i],
  ["course", /^(course|class|curso)$/i],
  ["dates", /^(dates?|weeks?|pacing|days?|duration|timing|when|fechas?|semanas?|d[ií]as?|ritmo)$/i],
  ["objective", /^((content |learning )?(objectives?|goals?|targets?)|objetivos?( de aprendizaje)?|meta)$/i],
  ["language", /^(language (objectives?|goals?|targets?)|objetivos? de(l)? lenguaje)$/i],
  ["standards", /^(standards?|ccss|ngss|est[aá]ndar(es)?)$/i],
  ["vocabulary", /^((key |academic )?(vocabulary|words|terms)|vocabulario|palabras clave)$/i],
];
/** The choices for "what is in this column", used by the review page. */
export const COLUMN_FIELDS = COLUMNS.map(([f]) => f);
export const columnField = (head) => COLUMNS.find(([, re]) => re.test(clean(head)))?.[0] || "";

/** The header row of a table: the first of the opening rows that names a lesson or objective and one more column. */
export function headerOf(rows) {
  for (let i = 0; i < Math.min(rows.length, 12); i++) {
    const fields = rows[i].map(columnField);
    const named = fields.filter(Boolean);
    if (named.length >= 2 && (named.includes("title") || named.includes("objective")))
      return { at: i, fields };
  }
  return null;
}

function newDraft(source) {
  return { source, units: [], seen: new Map(), issues: [], title: "" };
}
function openUnit(draft, title) {
  const id = unitId(title);
  let u = draft.units.find((x) => x.id === id);
  if (!u) {
    u = { id, title: clean(title).slice(0, 160), lessons: [] };
    draft.units.push(u);
  }
  return u;
}

/** Finish one lesson: blanks flagged, stable id, and a repeated row marked instead of merged away. */
function addLesson(draft, unitTitle, found) {
  const facts = {};
  for (const f of FIELDS) facts[f] = found[f] || fact("", null, REQUIRED.includes(f) ? ["missing"] : []);
  if (facts.grade.v && gradeNumber(facts.grade.v) == null) facts.grade.flags.push("ambiguous");
  if (facts.subject.v && !subjectId(facts.subject.v)) facts.subject.flags.push("ambiguous");
  const unit = openUnit(draft, unitTitle);
  const base = lessonId(unitTitle, facts.title.v, facts.objective.v);
  const times = (draft.seen.get(base) || 0) + 1;
  draft.seen.set(base, times);
  if (times > 1) facts.title.flags.push("duplicate");
  unit.lessons.push({ id: times > 1 ? `${base}-${times}` : base, facts, approved: false, map: null });
}

/** Grade and subject named in a line above or around the lessons ("Scope and sequence, Grade 2"). */
function context(text, src) {
  const out = {};
  const g = /\b(?:grade|grado)\s+(k|\d{1,2})\b(?!\s*[-–]\s*\d)|\b(kindergarten)\b/i.exec(text);
  if (g && gradeNumber(g[1] || g[2]) != null) out.grade = fact(g[1] || g[2], src, ["low"]);
  const s = subjectId(text);
  if (s && text.length < 80) out.subject = fact(s, src, ["low"]);
  return out;
}

function fromTable(draft, part, rows, columns) {
  const given = columns?.some(Boolean);
  const head = given ? { at: headerOf(rows)?.at ?? -1, fields: columns } : headerOf(rows);
  if (!head) return false;
  const src = (i, quote) => ({
    sourceId: draft.source.id,
    kind: "row",
    at: rows === part.tables[0] ? (part.rowNumbers?.[i] ?? i + 1) : i + 1,
    part: part.n,
    quote,
  });
  let around = {};
  for (let i = 0; i < head.at; i++) {
    const line = rows[i].filter(Boolean).join(" ");
    around = { ...around, ...context(line, src(i, line)) };
    draft.title ||= line;
  }
  if (!around.grade && !around.subject) around = context(part.title, src(0, part.title));
  let unit = "";
  for (let i = head.at + 1; i < rows.length; i++) {
    const cell = (f) => {
      const at = head.fields.indexOf(f);
      return at < 0 ? "" : clean(rows[i][at]);
    };
    unit = cell("unit") || unit; // a blank unit cell continues the unit above it
    if (head.fields.every((f, k) => !f || columnField(rows[i][k]) === f)) continue; // a repeated header
    if (!cell("title") && !cell("objective")) continue;
    const found = { ...around };
    for (const f of FIELDS) if (cell(f)) found[f] = fact(cell(f), src(i, cell(f)));
    const course = cell("course");
    if (course) {
      const c = context(course, src(i, course));
      for (const f of ["grade", "subject"])
        if (!cell(f) && c[f]) found[f] = { ...c[f], flags: [] };
    }
    addLesson(draft, unit, found);
  }
  return true;
}

const LABELS = [
  ["language", /^(?:language (?:objective|goal|target)s?|objetivos? de(?:l)? lenguaje)\s*(?:[:–-]\s*(.*))?$/i],
  ["objective", /^(?:(?:content |learning |lesson )?(?:objective|goal|target)s?|objetivos?(?: de aprendizaje)?)\s*(?:[:–-]\s*(.*))?$/i],
  ["standards", /^(?:standards?|est[aá]ndar(?:es)?)\s*(?:[:–-]\s*(.*))?$/i],
  ["vocabulary", /^(?:(?:key |academic )?vocabulary|key words|vocabulario|palabras clave)\s*(?:[:–-]\s*(.*))?$/i],
  ["dates", /^(?:dates?|pacing|week|duration|fechas?|semana|duraci[oó]n)\s*[:–-]\s*(.+)$/i],
  ["grade", /^(?:grade(?: level)?|grado)\s*[:–-]\s*(.+)$/i],
  ["subject", /^(?:subject|materia|asignatura)\s*[:–-]\s*(.+)$/i],
];
const UNIT_LINE = /^(?:unit|module|unidad|m[oó]dulo)\s+[\divx]+\b/i;
const LESSON_LINE = /^(?:lesson|session|lecci[oó]n|sesi[oó]n)\s+[\d.]+\b/i;

/** Running text: "Unit 2 ..." and "Lesson 3 ..." lines open units and lessons, labelled lines fill in the facts. */
function fromText(draft) {
  const kind = { pdf: "page", pptx: "slide" }[draft.source.kind] || "heading";
  let unit = "";
  let cur = null;
  let around = {};
  let waiting = "";
  const lines = [];
  for (const p of draft.source.parts)
    for (const [i, text] of [p.title, ...p.text].entries())
      if (text)
        lines.push({
          text,
          isTitle: i === 0,
          part: p.n,
          src: { sourceId: draft.source.id, kind, at: p.n, part: p.n, quote: text },
        });
  const many = lines.some((l) => LESSON_LINE.test(l.text) && l.text.length < 160);
  const flush = () => {
    if (cur) addLesson(draft, unit, { ...around, ...cur });
    cur = null;
  };
  const put = (f, text, src, flags = []) => {
    const target = cur || around;
    if (!target[f]?.v || target[f].flags.includes("low")) target[f] = fact(text, src, flags);
  };
  // Without "Lesson N" lines the file is one lesson, named by its first title.
  if (!many) {
    const first = lines.find((l) => l.isTitle) || lines[0];
    cur = first ? { title: fact(first.text, first.src, ["low"]) } : null;
  }
  for (const l of lines) {
    if (many && UNIT_LINE.test(l.text) && l.text.length < 160) {
      flush();
      unit = l.text;
      waiting = "";
      continue;
    }
    if (many && LESSON_LINE.test(l.text) && l.text.length < 160) {
      flush();
      cur = { title: fact(l.text, l.src) };
      waiting = "";
      continue;
    }
    const hit = LABELS.map(([f, re]) => [f, re.exec(l.text)]).find(([, m]) => m);
    if (hit) {
      const [f, m] = hit;
      if (m[1]) put(f, m[1], l.src);
      waiting = m[1] ? "" : f;
      continue;
    }
    if (waiting) {
      put(waiting, l.text, l.src);
      waiting = "";
      continue;
    }
    if (/^(students will|swbat|i can|los estudiantes|puedo)\b/i.test(l.text))
      put("objective", l.text, l.src, ["low"]);
    for (const [f, v] of Object.entries(context(l.text, l.src)))
      if (!(cur || around)[f]) put(f, v.v, l.src, ["low"]);
    const codes = standardCodes(l.text);
    if (codes.length) put("standards", codes.join("; "), l.src);
  }
  flush();
}

/**
 * {title, units, columns, issues}. `columns` (optional) is the teacher's answer to "what is in each column", per part
 * number. columns in the result describes each table so the page can ask: [{part, header, fields, rows}].
 */
export function extractUnits(source, { columns = {} } = {}) {
  const draft = newDraft(source);
  const tables = [];
  let read = false;
  for (const p of source.parts)
    for (const [k, rows] of p.tables.entries()) {
      const key = `${p.n}.${k}`;
      const ok = fromTable(draft, p, rows, columns[key]);
      read ||= ok;
      const head = headerOf(rows);
      if (ok || /^(csv|xlsx)$/.test(source.kind))
        tables.push({
          key,
          part: p.n,
          name: p.title,
          header: rows[head?.at ?? 0],
          fields: columns[key] || head?.fields || rows[0].map(() => ""),
          known: ok,
        });
    }
  if (!read) fromText(draft);
  if (!read && tables.length) draft.units = [];
  const title = draft.title || clean(source.name).replace(/\.[a-z0-9]{2,5}$/i, "");
  return { title: title.slice(0, 120), units: draft.units.filter((u) => u.lessons.length), tables };
}

/** A new curriculum record for the workspace store. Holds the extracted facts, never the file. */
export function makeCurriculum(extracted, source, { now, id, link = "", keepText = "" } = {}) {
  const lessons = extracted.units.flatMap((u) => u.lessons);
  const shared = (f) => {
    const vals = [...new Set(lessons.map((l) => l.facts[f].v).filter(Boolean))];
    return vals.length === 1 ? vals[0] : "";
  };
  return {
    id: id || `cur-${hashText(`${source?.id || ""}|${now}`)}`,
    title: extracted.title,
    grade: shared("grade"),
    subject: shared("subject"),
    sources: source ? [sourceRecord(source, { now, link, keepText })] : [],
    units: extracted.units,
    updated: now,
  };
}
export const sourceRecord = (source, { now, link = "", keepText = "" }) => ({
  id: source.id,
  name: clean(source.name).slice(0, 120),
  kind: source.kind,
  imported: now,
  ...(link ? { link } : {}),
  ...(keepText ? { text: String(keepText).slice(0, 200_000) } : {}),
});

/** An http(s) address a teacher saved as a reference, or "" when it is not one. Sign-in details are refused. */
export function cleanLink(raw) {
  try {
    const u = new URL(String(raw).trim());
    return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href.slice(0, 1000) : "";
  } catch {
    return "";
  }
}

/** Replace one finding everywhere in a source. */
export function redact(source, text) {
  const cut = (s) => (typeof s === "string" ? s.split(text).join("[removed]") : s);
  return {
    ...source,
    name: cut(source.name),
    parts: source.parts.map((p) => ({
      ...p,
      title: cut(p.title),
      text: p.text.map(cut),
      notes: p.notes.map(cut),
      tables: p.tables.map((t) => t.map((r) => r.map(cut))),
      images: p.images.map((i) => ({ ...i, alt: cut(i.alt) })),
    })),
  };
}
