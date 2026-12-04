// Intervention Log: constants, small helpers and the record shape. Pure; no DOM, no storage.
//
// A record is one intervention for one student (localStorage "nt-mtss-log-v1" holds an array of them).
// Original fields, kept as they were: id, student, grade, tier, area, concern, baseline, goal, unit, strategy,
// frequency, startDate, reviewDate, status, points [{date, score}], notes.
// Added later (all optional, older records load without them): wida (1-6, 0 = not set), lang, measure,
// rule (points below the aim line that trigger a change), sample (true on example data).
export const KEY = "nt-mtss-log-v1";
export const TIERS = ["Tier 2", "Tier 3"];
export const AREAS = [
  "Vocabulary",
  "Reading",
  "Oral language",
  "Writing",
  "Behavior",
  "Attendance",
  "Other",
];
export const STATUSES = ["Active", "Monitoring", "Met goal", "Discontinued", "Referred"];
export const DEFAULT_RULE = 4;
export const DAY = 86400000;

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ENTITIES[c]);
export const uid = () => `iv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
export const pad = (n) => String(n).padStart(2, "0");

export function num(v) {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

export function toTime(d) {
  const t = Date.parse(d);
  return Number.isFinite(t) ? t : null;
}

/** Local calendar date as YYYY-MM-DD (not UTC, so an evening entry is not dated tomorrow). */
export const isoDate = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function addDays(iso, n) {
  const t = toTime(iso);
  if (t == null) return "";
  const d = new Date(t + n * DAY);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Accepts YYYY-MM-DD and M/D/YY or M/D/YYYY; returns YYYY-MM-DD or "". */
export function normalizeDate(s) {
  const v = String(s ?? "").trim();
  let y;
  let mo;
  let d;
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) [, y, mo, d] = m;
  else if ((m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))) {
    mo = m[1];
    d = m[2];
    y = m[3].length === 2 ? `20${m[3]}` : m[3];
  } else return "";
  const t = Date.UTC(Number(y), Number(mo) - 1, Number(d));
  const back = new Date(t);
  if (back.getUTCMonth() + 1 !== Number(mo) || back.getUTCDate() !== Number(d)) return "";
  return `${y}-${pad(mo)}-${pad(d)}`;
}

/** "Dec 4" for a YYYY-MM-DD string or a timestamp. */
export function fmtDate(v) {
  const t = typeof v === "number" ? v : toTime(v);
  if (t == null) return String(v ?? "");
  return new Date(t).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Up to one decimal, no trailing zero. */
export const fmt = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 10) / 10));

const byDate = (a, b) => (toTime(a.date) ?? Infinity) - (toTime(b.date) ?? Infinity);

function normalizePoint(p) {
  const point = { date: String(p?.date ?? "").trim(), score: num(p?.score) };
  if (p?.note) point.note = String(p.note).slice(0, 200);
  return point;
}

const intIn = (v, lo, hi, fallback) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : fallback;
};

/** Fills defaults and coerces types. Unknown fields on the record are kept. */
export function normalizeRecord(r) {
  const text = (v) => String(v ?? "").trim();
  return {
    ...r,
    id: r.id ? String(r.id) : uid(),
    student: text(r.student),
    grade: text(r.grade),
    tier: r.tier === "Tier 3" ? "Tier 3" : "Tier 2",
    area: text(r.area) || "Other",
    concern: text(r.concern),
    measure: text(r.measure),
    baseline: num(r.baseline) ?? "",
    goal: num(r.goal) ?? "",
    unit: text(r.unit),
    strategy: text(r.strategy),
    frequency: text(r.frequency),
    startDate: text(r.startDate),
    reviewDate: text(r.reviewDate),
    status: STATUSES.includes(r.status) ? r.status : "Active",
    notes: text(r.notes),
    lang: text(r.lang),
    wida: intIn(r.wida, 1, 6, 0),
    rule: intIn(r.rule, 2, 10, DEFAULT_RULE),
    points: (Array.isArray(r.points) ? r.points : [])
      .map(normalizePoint)
      .filter((p) => p.date && p.score != null)
      .sort(byDate),
  };
}

export const normalizeAll = (list) =>
  (Array.isArray(list) ? list : []).filter((r) => r && typeof r === "object").map(normalizeRecord);

export const sameName = (a, b) =>
  String(a ?? "")
    .trim()
    .toLowerCase() ===
  String(b ?? "")
    .trim()
    .toLowerCase();
