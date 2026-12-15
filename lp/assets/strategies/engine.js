// Strategy Studio rules. Pure functions only (no DOM, no storage, no network), so node tests prove them
// (tools/lp/strategies.test.mjs) and every page shares one implementation.
//
// Data provenance is part of every level: "official" (a typed ACCESS result from the Teacher Hub store), "teacher"
// (a teacher's own observation) and "estimate" (a practice-based estimate a teacher chose to bring in). A practice
// estimate is never relabelled as an official level.

export const DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];
export const TIERS = ["high", "moderate", "light"];
export const TIER_LEVELS = { high: "1–2", moderate: "3", light: "4+" };

/* ---------- levels and tiers ---------- */

/** A WIDA-style proficiency level 1.0-6.0 with at most one decimal, or null. */
export function parseLevel(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const s = String(raw).trim();
  if (!/^\d(\.\d)?$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 6 ? n : null;
}

/** Support tier from a domain level: floor 1-2 high, 3 moderate, 4+ light. Unscored is null. */
export function tierOf(level) {
  if (typeof level !== "number" || Number.isNaN(level)) return null;
  const f = Math.floor(level);
  if (f <= 2) return "high";
  if (f === 3) return "moderate";
  return "light";
}

/** "2025-26" -> the date the school year's results arrive (end of June of the second year), for recency. */
export function yearDate(year) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(year || ""));
  return m ? `${m[1].slice(0, 2)}${m[2]}-06-30` : "";
}

/**
 * The level used for one domain, with its source. The newest dated value among the official result and the teacher's
 * observation wins; a practice estimate is used only when neither exists, and stays labelled as an estimate.
 */
export function domainLevel(student, domain) {
  const latestOfficial = [...(student.official || [])]
    .sort((a, b) => a.year.localeCompare(b.year))
    .at(-1);
  const off = latestOfficial?.levels?.[domain];
  const t = student.profile?.teacherLevels?.[domain];
  const est = student.profile?.estimates?.[domain];
  const cands = [];
  if (typeof off === "number")
    cands.push({
      value: off,
      source: "official",
      date: yearDate(latestOfficial.year),
      year: latestOfficial.year,
    });
  if (t && typeof t.value === "number")
    cands.push({ value: t.value, source: "teacher", date: t.date || "" });
  if (cands.length) return cands.sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0];
  if (est && typeof est.value === "number")
    return { value: est.value, source: "estimate", date: est.date || "" };
  return null;
}

/**
 * Overall level: the official overall, else the teacher's overall, else the mean of the official and teacher-observed
 * domain levels. Practice estimates never count toward an overall level (or the newcomer flag built on it).
 */
export function overallLevel(student) {
  const latest = [...(student.official || [])].sort((a, b) => a.year.localeCompare(b.year)).at(-1);
  if (typeof latest?.overall === "number") return { value: latest.overall, source: "official" };
  const t = student.profile?.overall;
  if (typeof t === "number") return { value: t, source: "teacher" };
  const vals = DOMAINS.map((d) => domainLevel(student, d))
    .filter((l) => l && l.source !== "estimate" && typeof l.value === "number")
    .map((l) => l.value);
  if (!vals.length) return null;
  return {
    value: Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10,
    source: "mean",
  };
}

/* ---------- program rules ---------- */

const DAY = 86400000;
const daysBetween = (fromIso, toIso) => Math.round((Date.parse(toIso) - Date.parse(fromIso)) / DAY);

/** Exited on or before today. */
export function isExited(p, today) {
  return Boolean(p?.exitDate && p.exitDate <= today);
}
/** Recently exited and in monitoring: exit date on or after the same calendar date two years ago. */
export function isRecentlyExited(p, today) {
  if (!isExited(p, today)) return false;
  return p.exitDate >= `${Number(today.slice(0, 4)) - 2}${today.slice(4)}`;
}
/** Approaching long-term: 4 or 5 years in ESOL. Long-term: 6 or more. Exited students are neither. */
export function isApproachingLongTerm(p, today) {
  return (
    !isExited(p, today) && typeof p?.yearsEsol === "number" && p.yearsEsol >= 4 && p.yearsEsol < 6
  );
}
export function isLongTerm(p, today) {
  return !isExited(p, today) && typeof p?.yearsEsol === "number" && p.yearsEsol >= 6;
}
/** Newcomer: overall level 1.0-1.7 AND at most one year in US schools. */
export function isNewcomer(student, today) {
  const p = student.profile || {};
  if (isExited(p, today)) return false;
  const o = overallLevel(student);
  return Boolean(
    o && o.value >= 1 && o.value <= 1.7 && typeof p.yearsUs === "number" && p.yearsUs <= 1,
  );
}

/** The class snapshot's counts. Students are {id, alias, section, profile, official}. */
export function snapshot(students, today) {
  const active = students.filter((s) => !isExited(s.profile, today));
  return {
    total: students.length,
    active: active.length,
    refusals: students.filter((s) => s.profile?.refusal).length,
    approachingLongTerm: students.filter((s) => isApproachingLongTerm(s.profile, today)).length,
    longTerm: students.filter((s) => isLongTerm(s.profile, today)).length,
    recentlyExited: students.filter((s) => isRecentlyExited(s.profile, today)).length,
    newcomers: students.filter((s) => isNewcomer(s, today)).length,
    interrupted: students.filter((s) => s.profile?.interrupted).length,
  };
}
export const TILE_FILTERS = {
  active: (s, t) => !isExited(s.profile, t),
  refusals: (s) => Boolean(s.profile?.refusal),
  approachingLongTerm: (s, t) => isApproachingLongTerm(s.profile, t),
  longTerm: (s, t) => isLongTerm(s.profile, t),
  recentlyExited: (s, t) => isRecentlyExited(s.profile, t),
  newcomers: (s, t) => isNewcomer(s, t),
  interrupted: (s) => Boolean(s.profile?.interrupted),
};

/** Students in each support tier for one domain, plus the unscored. Active students only. */
export function tierGroups(students, domain, today) {
  const out = { high: [], moderate: [], light: [], unscored: [] };
  for (const s of students) {
    if (isExited(s.profile, today)) continue;
    const t = tierOf(domainLevel(s, domain)?.value);
    out[t || "unscored"].push(s);
  }
  return out;
}

/** Percent of active students at each floor level 1-6 (and unscored) for one domain: the 100% stacked bar. */
export function levelDistribution(students, domain, today) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, none: 0 };
  for (const s of students) {
    if (isExited(s.profile, today)) continue;
    const v = domainLevel(s, domain)?.value;
    counts[typeof v === "number" ? Math.min(6, Math.floor(v)) : "none"]++;
  }
  return counts;
}

/** Home languages, largest first; optionally without the top language (so smaller groups are visible). */
export function languageBreakdown(students, { withoutTop = false } = {}) {
  const m = new Map();
  for (const s of students) {
    const l = (s.profile?.homeLanguage || "").trim();
    if (!l) continue;
    const k = l[0].toUpperCase() + l.slice(1).toLowerCase();
    m.set(k, (m.get(k) || 0) + 1);
  }
  const list = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return withoutTop ? list.slice(1) : list;
}

/* ---------- CSV roster import ---------- */

export const CSV_COLUMNS = [
  "nickname",
  "class",
  "grade",
  "overall",
  "listening",
  "speaking",
  "reading",
  "writing",
  "score_year",
  "years_us",
  "years_esol",
  "interrupted",
  "home_language",
  "exit_date",
  "parent_refusal",
];
export const CSV_TEMPLATE = `${CSV_COLUMNS.join(",")}\nA.R.,Period 2,7,2.4,3.1,2.0,2.2,1.9,2025-26,1,1,N,Spanish,,N\nKai,Period 2,7,4.6,5.0,4.2,4.4,4.1,2025-26,6,6,N,Vietnamese,,N\n`;

/** A name with two or more capitalised words of three or more letters looks like a full name. */
export function looksLikeFullName(s) {
  const words = String(s || "")
    .trim()
    .split(/\s+/);
  return words.length >= 2 && words.filter((w) => /^[A-ZÀ-Ý][a-zà-ÿ'-]{2,}$/.test(w)).length >= 2;
}

/** Split CSV text into rows of cells (quotes and commas inside quotes are handled). */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let q = false;
  const s = String(text || "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === "," || c === "\t") {
      row.push(cell.trim());
      cell = "";
    } else if (c === "\n") {
      row.push(cell.trim());
      if (row.some((x) => x)) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell.trim());
  if (row.some((x) => x)) rows.push(row);
  return rows;
}

const yn = (v) => {
  const s = String(v || "")
    .trim()
    .toLowerCase();
  if (!s) return { ok: true, value: false };
  if (["y", "yes", "true", "1", "s", "sí", "si"].includes(s)) return { ok: true, value: true };
  if (["n", "no", "false", "0"].includes(s)) return { ok: true, value: false };
  return { ok: false };
};
const years = (v) => {
  if (v === "" || v == null) return { ok: true, value: null };
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 15 && /^\d+(\.\d)?$/.test(String(v).trim())
    ? { ok: true, value: n }
    : { ok: false };
};
export function parseGrade(v) {
  const s = String(v ?? "")
    .trim()
    .toUpperCase();
  if (s === "K" || s === "KG" || s === "0") return 0;
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}
const isoDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;

/**
 * Validate a roster CSV. Returns {rows: [record], errors: [{line, field, code}]}: a row with any error is not imported.
 * Error codes are i18n keys (ss.csv.<code>). Line numbers count the header as line 1.
 */
export function validateRosterCsv(text) {
  const table = parseCsv(text);
  const errors = [];
  if (!table.length) return { rows: [], errors: [{ line: 1, field: "", code: "empty" }] };
  const head = table[0].map((h) => h.toLowerCase().replace(/[\s-]+/g, "_"));
  if (!head.includes("nickname"))
    return { rows: [], errors: [{ line: 1, field: "nickname", code: "noNickname" }] };
  for (const h of head)
    if (h && !CSV_COLUMNS.includes(h)) errors.push({ line: 1, field: h, code: "unknownColumn" });
  const rows = [];
  const seen = new Set();
  table.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const get = (k) => (head.indexOf(k) >= 0 ? (cells[head.indexOf(k)] ?? "") : "");
    const rowErr = [];
    const nick = get("nickname");
    if (!nick) rowErr.push({ field: "nickname", code: "required" });
    else if (nick.length > 24) rowErr.push({ field: "nickname", code: "tooLong" });
    else if (looksLikeFullName(nick)) rowErr.push({ field: "nickname", code: "fullName" });
    const section = get("class") || "My class";
    const key = `${section.toLowerCase()}|${nick.toLowerCase()}`;
    if (nick && seen.has(key)) rowErr.push({ field: "nickname", code: "duplicate" });
    seen.add(key);
    const gradeRaw = get("grade");
    const grade = gradeRaw === "" ? null : parseGrade(gradeRaw);
    if (gradeRaw !== "" && grade === null) rowErr.push({ field: "grade", code: "grade" });
    const levels = {};
    for (const d of DOMAINS) {
      const raw = get(d.toLowerCase());
      if (raw === "") continue;
      const n = parseLevel(raw);
      if (n === null) rowErr.push({ field: d.toLowerCase(), code: "level" });
      else levels[d] = n;
    }
    const overallRaw = get("overall");
    const overall = overallRaw === "" ? null : parseLevel(overallRaw);
    if (overallRaw !== "" && overall === null) rowErr.push({ field: "overall", code: "level" });
    const year = get("score_year");
    if (year && !/^\d{4}-\d{2}$/.test(year)) rowErr.push({ field: "score_year", code: "year" });
    if ((Object.keys(levels).length || overall !== null) && !year)
      rowErr.push({ field: "score_year", code: "yearNeeded" });
    const yUs = years(get("years_us"));
    if (!yUs.ok) rowErr.push({ field: "years_us", code: "years" });
    const yEsol = years(get("years_esol"));
    if (!yEsol.ok) rowErr.push({ field: "years_esol", code: "years" });
    const inter = yn(get("interrupted"));
    if (!inter.ok) rowErr.push({ field: "interrupted", code: "yesNo" });
    const refusal = yn(get("parent_refusal"));
    if (!refusal.ok) rowErr.push({ field: "parent_refusal", code: "yesNo" });
    const exit = get("exit_date");
    if (exit && !isoDate(exit)) rowErr.push({ field: "exit_date", code: "date" });
    const lang = get("home_language");
    if (lang.length > 40) rowErr.push({ field: "home_language", code: "tooLong" });
    if (rowErr.length) {
      errors.push(...rowErr.map((e) => ({ line, ...e })));
      return;
    }
    rows.push({
      alias: nick,
      section,
      official: Object.keys(levels).length || overall !== null ? { year, levels, overall } : null,
      profile: {
        grade,
        yearsUs: yUs.value,
        yearsEsol: yEsol.value,
        interrupted: inter.value,
        homeLanguage: lang,
        exitDate: exit || "",
        refusal: refusal.value,
      },
    });
  });
  return { rows, errors };
}

/** Roster rows back to CSV text, same columns as the template (for the export wizard and backups). */
export function toCsv(header, rows) {
  const cell = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    // A leading = + - @ would be read as a formula by a spreadsheet: prefix it so it stays text.
    const safe = /^[\t\r ]*[=+\-@]|^[\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `${[header, ...rows].map((r) => r.map(cell).join(",")).join("\n")}\n`;
}

/** Hub band for a grade: K, 1, 2-3, 3-5 (grades 4-5), 6-8 (grades 6-12; the lab has no 9-12 band). */
export function bandForGrade(g) {
  if (g === 0) return "K";
  if (g === 1) return "1";
  if (g === 2 || g === 3) return "2-3";
  if (g === 4 || g === 5) return "3-5";
  return "6-8";
}

/* ---------- catalog filters <-> URL ---------- */

export const FILTER_KEYS = ["domain", "grade", "practice", "klu", "phase", "focus", "format"];

/** Read filter state from a query string. Unknown values are dropped, so a link can never inject anything. */
export function filtersFromQuery(search, allowed) {
  const p = new URLSearchParams(search || "");
  const out = { q: (p.get("q") || "").slice(0, 80), saved: p.get("show") === "saved" };
  for (const k of FILTER_KEYS) {
    const ok = allowed[k] || new Set();
    out[k] = (p.get(k) || "").split(",").filter((v) => ok.has(v));
  }
  return out;
}
/** Filter state to a query string (stable order, empty parts left out). */
export function filtersToQuery(f) {
  const p = new URLSearchParams();
  if (f.q?.trim()) p.set("q", f.q.trim());
  for (const k of FILTER_KEYS) if (f[k]?.length) p.set(k, [...f[k]].sort().join(","));
  if (f.saved) p.set("show", "saved");
  const s = p.toString();
  return s ? `?${s}` : "";
}

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
/** Grade-band filter ids (WIDA clusters) to inclusive grade ranges. */
export const BAND_RANGES = {
  K: [0, 0],
  1: [1, 1],
  "2-3": [2, 3],
  "4-5": [4, 5],
  "6-8": [6, 8],
  "9-12": [9, 12],
};

/** Apply filters: OR within a facet, AND across facets. Index rows use the compact shape from the build. */
export function applyFilters(rows, f, savedIds = new Set()) {
  const q = norm(f.q).split(/\s+/).filter(Boolean);
  return rows.filter((a) => {
    if (f.saved && !savedIds.has(a.slug)) return false;
    if (f.domain?.length && !a.domains.some((d) => f.domain.includes(d))) return false;
    if (
      f.grade?.length &&
      !f.grade.some(
        (b) => BAND_RANGES[b] && a.g[0] <= BAND_RANGES[b][1] && a.g[1] >= BAND_RANGES[b][0],
      )
    )
      return false;
    if (f.practice?.length && !f.practice.includes(a.practice)) return false;
    if (f.klu?.length && !a.klu.some((k) => f.klu.includes(k))) return false;
    if (f.phase?.length && !f.phase.some((p) => p === a.best || a.also.includes(p))) return false;
    if (f.focus?.length && !a.focus.some((x) => f.focus.includes(x))) return false;
    if (f.format?.length && !f.format.includes(a.format)) return false;
    if (q.length) {
      const hay = norm(
        `${a.title.en} ${a.title.es} ${a.objective.en} ${a.practiceLabel} ${a.subLabel} ${a.tags || ""}`,
      );
      if (!q.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

/* ---------- family letters ---------- */

/** Fill {{field}} merge fields. Empty values become a blank line to write on, never the raw placeholder. */
export function mergeLetter(paragraphs, values = {}) {
  return paragraphs.map((p) =>
    p.replace(/\{\{(\w+)\}\}/g, (_, k) => {
      const v = String(values[k] ?? "").trim();
      return v || "__________";
    }),
  );
}

/* ---------- goals and evidence ---------- */

export const RATINGS = ["not-yet", "approaching", "meets", "exceeds"];
const RATING_SCORE = { "not-yet": 0, approaching: 1, meets: 2, exceeds: 3 };

/**
 * Status of one goal from teacher-rated evidence only (never from activity completion or time on site):
 *   met       teacher marked it met, or the two newest ratings meet or exceed the success criteria
 *   at-risk   the two newest ratings are "not yet", or there is no evidence for 21+ days with the due date within 30
 *   on-track  otherwise (including a new goal with no evidence yet and time left)
 */
export function goalStatus(goal, today) {
  if (goal.met) return "met";
  const ev = [...(goal.evidence || [])]
    .filter((e) => RATINGS.includes(e.rating))
    .sort((a, b) => a.date.localeCompare(b.date));
  const last2 = ev.slice(-2);
  if (last2.length === 2 && last2.every((e) => RATING_SCORE[e.rating] >= 2)) return "met";
  if (last2.length === 2 && last2.every((e) => e.rating === "not-yet")) return "at-risk";
  const lastDate = ev.at(-1)?.date || goal.created || today;
  const quiet = daysBetween(lastDate, today) >= 21;
  const dueIn = goal.due ? daysBetween(today, goal.due) : 999;
  if (quiet && dueIn <= 30) return "at-risk";
  if (dueIn < 0) return "at-risk";
  return "on-track";
}
export function dueSoon(goal, today, days = 14) {
  if (!goal.due || goalStatus(goal, today) === "met") return false;
  const d = daysBetween(today, goal.due);
  return d >= 0 && d <= days;
}

/**
 * The next instructional step for a goal, from the newest rated evidence. Returns an i18n key and the support tier to
 * teach at next. The cycle: goal -> instruction -> evidence -> feedback -> revision -> new attempt.
 */
export function nextStep(goal, today) {
  // Only teacher-rated evidence moves a goal; an unrated practice entry never does.
  const ev = [...(goal.evidence || [])].filter((e) => RATINGS.includes(e.rating)).sort((a, b) => a.date.localeCompare(b.date));
  const status = goalStatus(goal, today);
  if (status === "met") return { key: "ss.next.met", tier: "light" };
  const last = ev.at(-1);
  if (!last) return { key: "ss.next.baseline", tier: null };
  if (last.rating === "not-yet")
    return { key: last.revisionOf ? "ss.next.reteach" : "ss.next.revise", tier: "high" };
  if (last.rating === "approaching") return { key: "ss.next.practice", tier: "moderate" };
  return { key: "ss.next.confirm", tier: "light" };
}

/* ---------- usage insights (this device only) ---------- */

export const EVENT_TYPES = ["view", "save", "print", "plan"];
export const MAX_EVENTS = 2000;
/** Append one event, keeping only timestamp, type and activity id, newest MAX_EVENTS. */
export function logEvent(events, type, id, at = new Date().toISOString()) {
  if (!EVENT_TYPES.includes(type) || !/^[a-z0-9-]+$/.test(id || "")) return events;
  return [...events, { t: at, type, id }].slice(-MAX_EVENTS);
}
/** Counts per activity in a date range (inclusive ISO dates) and optional primary domain. */
export function insightRows(events, index, { from = "", to = "", domain = "" } = {}) {
  const bySlug = new Map(index.map((a) => [a.slug, a]));
  const rows = new Map();
  for (const e of events) {
    const day = e.t.slice(0, 10);
    if ((from && day < from) || (to && day > to)) continue;
    const a = bySlug.get(e.id);
    if (!a || (domain && a.domains[0] !== domain)) continue;
    const r = rows.get(e.id) || {
      slug: e.id,
      title: a.title,
      practice: a.practice,
      practiceLabel: a.practiceLabel,
      domains: a.domains,
      view: 0,
      save: 0,
      print: 0,
      plan: 0,
    };
    r[e.type]++;
    rows.set(e.id, r);
  }
  return [...rows.values()];
}
export function atAGlance(rows) {
  const top = (key) => {
    const m = new Map();
    for (const r of rows) for (const k of [r[key]].flat()) m.set(k, (m.get(k) || 0) + r.view);
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0] || null;
  };
  const topActivity = [...rows].sort((a, b) => b.view - a.view)[0] || null;
  return {
    practice: top("practice"),
    domain: (() => {
      const m = new Map();
      for (const r of rows) m.set(r.domains[0], (m.get(r.domains[0]) || 0) + r.view);
      return [...m.entries()].sort((a, b) => b[1] - a[1])[0] || null;
    })(),
    activity: topActivity && topActivity.view ? topActivity : null,
  };
}
export function sortRows(rows, key, dir = "desc") {
  const val = (r) =>
    key === "title"
      ? r.title.en.toLowerCase()
      : key === "practice"
        ? r.practiceLabel
        : key === "domains"
          ? r.domains.join()
          : r[key];
  return [...rows].sort((a, b) => {
    const x = val(a);
    const y = val(b);
    const c = typeof x === "number" ? x - y : String(x).localeCompare(String(y));
    return dir === "asc" ? c : -c;
  });
}
export function paginate(rows, size, page) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(Math.max(1, page), pages);
  return { rows: rows.slice((p - 1) * size, p * size), page: p, pages };
}
