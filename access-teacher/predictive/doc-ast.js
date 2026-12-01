// Neutral Document AST and the small helpers every section builder shares. Pure: no DOM, no storage.
//   Document = { meta, blocks: [heading | para | bullets | numbered | table | callout | pagebreak | field] }
// A `field` is a teacher-editable placeholder with prefilled text; the exporters turn it into plain text.
import { recordsOf } from "./records.js";
import { ASSESSMENTS } from "./rules.js";

export const MIN_GROUP = 10; // no group under 10 students is reported in an aggregate document
export const SUPPRESSED = "Suppressed (fewer than 10 students)";

export const H = (text, level = 2) => ({ type: "heading", level, text });
/** opts: label (bold lead-in), note (small italic), href */
export const P = (text, opts = {}) => ({ type: "para", text, ...opts });
export const UL = (items) => ({ type: "bullets", items });
export const OL = (items) => ({ type: "numbered", items });
export const TBL = (caption, header, rows, opts = {}) => ({
  type: "table",
  caption,
  header,
  rows,
  ...opts,
});
export const CALL = (text, kind = "note") => ({ type: "callout", kind, text });
export const PB = () => ({ type: "pagebreak" });
export const FIELD = (id, label, text = "", hint = "") => ({
  type: "field",
  id,
  label,
  text,
  prefill: text,
  hint,
});

export const isNum = (x) => typeof x === "number" && Number.isFinite(x);
export const clip = (x, n = 400) => String(x ?? "").slice(0, n);

/** The student as only verified official annual results: unverified and interim (MODEL) rows are dropped. */
export const verifiedView = (st) => ({
  ...st,
  official: (st.official || []).filter(
    (r) => r.verified !== false && (ASSESSMENTS[r.assessment]?.kind ?? "annual") === "annual",
  ),
  interim: [],
});
export const officialRecs = (st) => recordsOf(verifiedView(st));
export const latestOf = (st) => officialRecs(st).at(-1) || null;
export const recLabel = (r) =>
  `${ASSESSMENTS[r.assessmentType].short} ${r.academicYear}${r.administrationDate ? ` (${r.administrationDate})` : ""}`;

export const isoDate = (d) => new Date(d).toISOString().slice(0, 10);
export const addDays = (d, n) => new Date(new Date(d).getTime() + n * 86400000);
export const longDate = (d, lang = "en") =>
  new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(d));

/** Absolute link to a Language Page path; the path never carries a name or a score. */
export const absUrl = (ctx, href) =>
  /^https?:/.test(href) ? href : `${ctx.origin || "https://thelanguagepage.com"}${href}`;

/**
 * Everything a section needs, taken from the workspace once:
 * { kind: "student"|"group", students, student, groupName, lang, domain, today, origin, mode, state, forecast }.
 */
export function contextFrom(ws, sel) {
  const students = (sel.studentIds || [])
    .map((id) => ws.students.find((s) => s.id === id))
    .filter(Boolean);
  const kind = sel.kind === "student" ? "student" : "group";
  return {
    kind,
    students,
    student: kind === "student" ? students[0] || null : null,
    groupName:
      sel.groupName ||
      (students.length === ws.students.length
        ? "Whole class"
        : `Selected students (${students.length})`),
    lang: sel.lang || "en",
    domain: sel.domain || null,
    today: ws.today || new Date(),
    origin: sel.origin || "",
    mode: ws.mode,
    state: {
      notes: ws.state?.notes || {},
      goals: ws.state?.goals || {},
      evidence: ws.state?.evidence || {},
    },
    forecast: typeof ws.forecast === "function" ? ws.forecast : null,
  };
}
