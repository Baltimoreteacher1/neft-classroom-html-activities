// Class data core: the pure model behind the "Class data" destination (assessment scores by student, standard,
// assessment and class). No DOM. Rows come from an import or the sample class, records are built from a column
// mapping, and every summary the views and analyses use is computed here once. The ACCESS roster joins in as
// supplemental fields (level, section) by student name, so language level can be compared with any class score.
import { latestRecord } from "./records.js";

export const finite = (x) => typeof x === "number" && Number.isFinite(x);

export function toNumber(value) {
  if (value === null || value === undefined || value === "") return NaN;
  if (typeof value === "number") return value;
  const cleaned = String(value)
    .replace(/[%,$\s]/g, "")
    .replace(/[^\d.-]/g, "");
  if (cleaned === "" || cleaned === "." || cleaned === "-" || cleaned === "-.") return NaN;
  return Number(cleaned);
}
export const nums = (arr) => arr.filter(finite);
export function mean(arr) {
  const v = nums(arr);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN;
}
export function quantile(arr, q) {
  const v = nums(arr).sort((a, b) => a - b);
  if (!v.length) return NaN;
  const pos = (v.length - 1) * q;
  const base = Math.floor(pos);
  return v[base + 1] !== undefined ? v[base] + (pos - base) * (v[base + 1] - v[base]) : v[base];
}
export const median = (arr) => quantile(arr, 0.5);
export function sd(arr) {
  const v = nums(arr);
  if (v.length < 2) return 0;
  const m = mean(v);
  return Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1));
}
export const round = (n, digits = 1) => (finite(n) ? Number(n.toFixed(digits)) : "—");
export const pct = (n, digits = 0) => (finite(n) ? `${round(n, digits)}%` : "—");
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const unique = (arr) => [
  ...new Set(
    arr
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== "")
      .map((v) => String(v).trim()),
  ),
];
export const nameKey = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Four planning bands from a score and the class target. Labels are about the work, never the child. */
export function scoreBand(score, target = 70) {
  if (!finite(score)) return { id: "missing", label: "Missing" };
  if (score < Math.max(50, target - 20)) return { id: "urgent", label: "Urgent" };
  if (score < target) return { id: "reteach", label: "Reteach" };
  if (score < target + 15) return { id: "ontrack", label: "On track" };
  return { id: "extension", label: "Extension" };
}

export function sortAssessments(values) {
  return [...values].sort((a, b) => {
    const na = Number(String(a).match(/\d+/)?.[0]);
    const nb = Number(String(b).match(/\d+/)?.[0]);
    if (finite(na) && finite(nb) && na !== nb) return na - nb;
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  });
}

export function grouped(arr, keyFn) {
  const map = new Map();
  for (const item of arr) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

// ---------- column mapping ----------
export const FIELD_KINDS = [
  { id: "student", label: "Student", hint: "Name or alias", required: true },
  { id: "score", label: "Score (0–100)", hint: "Percent or points", required: true },
  { id: "standard", label: "Standard or skill", hint: "Optional" },
  { id: "assessment", label: "Assessment", hint: "Quiz, unit or window; optional" },
  { id: "className", label: "Class or period", hint: "Optional" },
  { id: "date", label: "Date", hint: "Optional" },
];
const CANDIDATES = {
  student: ["Student Name", "Student", "Name", "StudentName", "Full Name", "Scholar", "Alias"],
  score: [
    "Score (%)",
    "Score",
    "Percent",
    "Percentage",
    "Grade",
    "Result",
    "Points Earned",
    "Performance",
  ],
  standard: ["Standard", "Skill", "Objective", "Domain", "Learning Target", "Item Standard"],
  assessment: ["Assessment", "Test", "Quiz", "Assignment", "Window", "Unit", "Benchmark", "Date"],
  className: ["Class/Period", "Class", "Period", "Section", "Course", "Teacher"],
  date: ["Date", "Assessment Date", "Test Date", "Admin Date"],
};
export function inferField(headers, candidates) {
  const lower = headers.map((x) => String(x).trim().toLowerCase());
  for (const c of candidates) {
    const i = lower.indexOf(c.toLowerCase());
    if (i !== -1) return headers[i];
  }
  for (const c of candidates) {
    const i = lower.findIndex((x) => x.includes(c.toLowerCase()));
    if (i !== -1) return headers[i];
  }
  return "";
}
/**
 * Column guesses from headers; with the rows too, a score column whose values never pass 10 (a 0–10 rubric or points)
 * gives way to a percent column when the file has one, because the 70% target only makes sense on a 0–100 scale.
 */
export function inferFields(headers, rows = []) {
  const f = Object.fromEntries(Object.entries(CANDIDATES).map(([k, c]) => [k, inferField(headers, c)]));
  const maxOf = (col) => Math.max(...nums(rows.map((r) => toNumber(r[col]))), -Infinity);
  if (f.score && rows.length && maxOf(f.score) <= 10) {
    const alt = headers.find((hd) => hd !== f.score && /percent|%/i.test(hd) && maxOf(hd) > 10 && maxOf(hd) <= 100);
    if (alt) f.score = alt;
  }
  return f;
}

export const buildHeaders = (rows) => {
  const set = new Set();
  for (const r of rows) for (const k of Object.keys(r || {})) set.add(k);
  return [...set];
};
export const cleanRows = (rows) =>
  rows.filter((r) => r && Object.values(r).some((v) => String(v ?? "").trim() !== ""));

/** A table of arrays (first row = headers) -> row objects keyed by header. Duplicate headers get a suffix. */
export function tableToRows(table) {
  if (!table.length) return [];
  const seen = new Map();
  const heads = table[0].map((x, i) => {
    const base = String(x ?? "").trim() || `Column ${i + 1}`;
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base} (${n})`;
  });
  return table.slice(1).map((r) => Object.fromEntries(heads.map((x, i) => [x, r[i] ?? ""])));
}

// ---------- state ----------
export const DEFAULT_SELECTED = [
  "descriptive",
  "distribution",
  "standardPriority",
  "growth",
  "prediction",
  "intervention",
];
export const emptyState = () => ({
  rows: [],
  extraRows: [],
  fields: { student: "", score: "", standard: "", assessment: "", className: "", date: "" },
  filters: {
    className: "All",
    assessment: "All",
    focusStudent: "All",
    students: null,
    standards: null,
    target: 70,
  },
  advanced: {
    selected: [...DEFAULT_SELECTED],
    corrField: "",
    subgroupField: "className",
    projectionSteps: 1,
    minGroupSize: 2,
  },
  planning: {
    purpose: "reteach",
    minutes: 45,
    cycle: "Tomorrow",
    audience: "teacher",
    includeESOL: true,
    includeFamily: true,
  },
  analysisRun: false,
  sample: false,
});

/** Records from raw rows + mapping. Rows without a student or a readable score are skipped (and counted). */
export function buildRecords(rows, f) {
  const records = [];
  rows.forEach((r, idx) => {
    const score = toNumber(r[f.score]);
    const student = String(r[f.student] ?? "").trim();
    if (!student || !finite(score)) return;
    records.push({
      id: idx,
      student,
      score,
      standard: String(r[f.standard] ?? "").trim() || "General",
      assessment: String(r[f.assessment] ?? "").trim() || "Assessment",
      className: String(r[f.className] ?? "").trim() || "Class",
      dateRaw: f.date ? r[f.date] : "",
    });
  });
  return records;
}
export function available(records) {
  const by = (k) => unique(records.map((d) => d[k]));
  return {
    students: by("student").sort((a, b) => a.localeCompare(b)),
    standards: by("standard").sort((a, b) => a.localeCompare(b)),
    classes: by("className").sort((a, b) => a.localeCompare(b)),
    assessments: sortAssessments(by("assessment")),
  };
}
export function filtered(state, records) {
  const f = state.filters;
  const pickS =
    f.focusStudent !== "All" ? new Set([f.focusStudent]) : f.students ? new Set(f.students) : null;
  const pickT = f.standards ? new Set(f.standards) : null;
  return records.filter(
    (d) =>
      (f.className === "All" || d.className === f.className) &&
      (f.assessment === "All" || d.assessment === f.assessment) &&
      (!pickS || pickS.has(d.student)) &&
      (!pickT || pickT.has(d.standard)),
  );
}

// ---------- summaries ----------
export function studentSummaries(data) {
  return [...grouped(data, (d) => d.student).entries()]
    .map(([student, rows]) => {
      const scores = rows.map((r) => r.score);
      const ordered = sortAssessments(unique(rows.map((r) => r.assessment))).map((a) =>
        mean(rows.filter((r) => r.assessment === a).map((r) => r.score)),
      );
      const first = ordered.find(finite);
      const latest = [...ordered].reverse().find(finite);
      return {
        student,
        count: rows.length,
        avg: mean(scores),
        med: median(scores),
        min: Math.min(...scores),
        max: Math.max(...scores),
        spread: Math.max(...scores) - Math.min(...scores),
        sd: sd(scores),
        first,
        latest,
        growth: finite(first) && finite(latest) ? latest - first : NaN,
        rows,
      };
    })
    .sort((a, b) => a.avg - b.avg);
}
export function standardSummaries(data, target) {
  return [...grouped(data, (d) => d.standard).entries()]
    .map(([standard, rows]) => {
      const scores = rows.map((r) => r.score);
      const below = scores.filter((x) => x < target).length;
      return {
        standard,
        n: scores.length,
        avg: mean(scores),
        median: median(scores),
        sd: sd(scores),
        below,
        belowPct: scores.length ? (below / scores.length) * 100 : NaN,
        min: Math.min(...scores),
        max: Math.max(...scores),
      };
    })
    .sort((a, b) => b.belowPct - a.belowPct || a.avg - b.avg);
}
export function assessmentSummaries(data, target) {
  const by = grouped(data, (d) => d.assessment);
  return sortAssessments([...by.keys()]).map((assessment, i) => {
    const scores = (by.get(assessment) || []).map((r) => r.score);
    return {
      assessment,
      index: i + 1,
      n: scores.length,
      avg: mean(scores),
      median: median(scores),
      sd: sd(scores),
      target,
    };
  });
}

export function linearRegression(points) {
  const pts = points.filter((p) => finite(p.x) && finite(p.y));
  if (pts.length < 2) return null;
  const xbar = mean(pts.map((p) => p.x));
  const ybar = mean(pts.map((p) => p.y));
  const denom = pts.reduce((a, p) => a + (p.x - xbar) ** 2, 0);
  if (denom === 0) return null;
  const slope = pts.reduce((a, p) => a + (p.x - xbar) * (p.y - ybar), 0) / denom;
  const intercept = ybar - slope * xbar;
  const ssTot = pts.reduce((a, p) => a + (p.y - ybar) ** 2, 0);
  const ssRes = pts.reduce((a, p) => a + (p.y - (intercept + slope * p.x)) ** 2, 0);
  return {
    slope,
    intercept,
    r2: ssTot === 0 ? 1 : 1 - ssRes / ssTot,
    predict: (x) => intercept + slope * x,
    n: pts.length,
  };
}
export function pearson(xs, ys) {
  const pairs = xs.map((x, i) => ({ x, y: ys[i] })).filter((p) => finite(p.x) && finite(p.y));
  if (pairs.length < 3) return { r: NaN, n: pairs.length, pairs };
  const xbar = mean(pairs.map((p) => p.x));
  const ybar = mean(pairs.map((p) => p.y));
  const num = pairs.reduce((a, p) => a + (p.x - xbar) * (p.y - ybar), 0);
  const dx = Math.sqrt(pairs.reduce((a, p) => a + (p.x - xbar) ** 2, 0));
  const dy = Math.sqrt(pairs.reduce((a, p) => a + (p.y - ybar) ** 2, 0));
  return { r: dx && dy ? num / (dx * dy) : NaN, n: pairs.length, pairs };
}
export function describeCorrelation(r) {
  if (!finite(r)) return "not enough paired data";
  const a = Math.abs(r);
  const strength =
    a >= 0.75
      ? "very strong"
      : a >= 0.55
        ? "strong"
        : a >= 0.35
          ? "moderate"
          : a >= 0.2
            ? "weak"
            : "very weak";
  return `${strength} ${r > 0 ? "positive" : r < 0 ? "negative" : "flat"}`;
}

export function buildGroups(summaries, target) {
  return {
    urgent: summaries.filter((s) => s.avg < target - 15),
    strategic: summaries.filter((s) => s.avg >= target - 15 && s.avg < target),
    monitor: summaries.filter((s) => s.avg >= target && s.avg < target + 15),
    extension: summaries.filter((s) => s.avg >= target + 15),
  };
}
export function suggestMove(s, target) {
  if (s.avg < target - 15)
    return "Reteach the prerequisite skill with a visual model, a sentence frame and an immediate guided check.";
  if (s.avg < target)
    return "Use guided practice with feedback; check one misconception before independent work.";
  if (s.avg < target + 15)
    return "Continue grade-level practice; ask for a written explanation to confirm understanding.";
  return "Offer extension, error analysis, or a student-made example and non-example.";
}

// ---------- supplemental fields (uploaded file + the ACCESS roster) ----------
const STUDENT_HEADS = [
  "Student Name",
  "Student",
  "Name",
  "StudentName",
  "Full Name",
  "Scholar",
  "Alias",
];
const ID_LIKE = new Set(["student", "student name", "name", "id", "alias", "full name"]);

/** One supplemental row per ACCESS student: name, section and the latest official/interim levels. */
export function rosterRows(students = []) {
  const out = [];
  for (const st of students) {
    const rec = latestRecord(st);
    if (!rec) continue;
    const row = { "Student Name": st.name };
    if (st.section && st.section !== "Unsorted" && st.section !== "Imported history")
      row["Section"] = st.section;
    if (finite(rec.composites?.Overall?.level))
      row["ACCESS overall level"] = rec.composites.Overall.level;
    for (const d of ["Listening", "Speaking", "Reading", "Writing"])
      if (finite(rec.domains?.[d]?.level))
        row[`ACCESS ${d.toLowerCase()} level`] = rec.domains[d].level;
    out.push(row);
  }
  return out;
}

/** Merge uploaded supplemental rows and roster rows into one lookup by student name. */
export function supplement(state, students = []) {
  const heads = buildHeaders(state.extraRows);
  const field = inferField(heads, STUDENT_HEADS) || heads[0] || "";
  const byName = new Map();
  for (const r of state.extraRows) {
    const key = nameKey(r[field]);
    if (key) byName.set(key, { ...r, "Student Name": r[field] });
  }
  for (const r of rosterRows(students)) {
    const key = nameKey(r["Student Name"]);
    byName.set(key, { ...(byName.get(key) || {}), ...r });
  }
  const rows = [...byName.values()];
  const headers = buildHeaders(rows).filter((hd) => hd !== "Student Name");
  const numeric = headers.filter((hd) => {
    if (ID_LIKE.has(hd.toLowerCase())) return false;
    const vals = rows.map((r) => toNumber(r[hd])).filter(finite);
    return vals.length >= Math.max(3, Math.ceil(rows.length * 0.35));
  });
  const categorical = headers.filter((hd) => {
    if (ID_LIKE.has(hd.toLowerCase())) return false;
    const vals = unique(rows.map((r) => r[hd]));
    const n = rows.map((r) => toNumber(r[hd])).filter(finite).length;
    return (
      vals.length >= 2 && vals.length <= Math.max(12, rows.length * 0.45) && n < rows.length * 0.7
    );
  });
  // A level such as 3.4 is a number AND a useful group: offer ACCESS levels as both.
  for (const hd of headers.filter((x) => /^ACCESS .* level$/.test(x)))
    if (!categorical.includes(hd) && unique(rows.map((r) => r[hd])).length >= 2)
      categorical.push(hd);
  return { byName, rows, headers, numeric, categorical, field };
}
