// Data sources, step 1: profile a table of rows (any CSV / TSV / XLSX already read by cd-import.js) and suggest
// which column plays which role. Pure and deterministic; no DOM, storage or network. The teacher always sees the
// suggestion in plain words and can change any role before anything is saved. Nothing here fills in a missing
// value: blanks and tokens such as "absent" or "N/A" are counted as missing and stay missing.
import { buildHeaders, finite, nameKey, toNumber } from "./cd-core.js";

/** Roles a column can play in a source. Exactly the values ms-analysis.js and ms-link.js understand. */
export const ROLES = Object.freeze({
  ignore: "Ignore this column",
  id: "Student ID",
  name: "Student name",
  first: "First name",
  last: "Last name",
  date: "Date",
  scale: "Score (points or scale score)",
  percent: "Percent",
  ordinal: "Level or band (ordered, rank only)",
  category: "Group or label",
});
export const NUMERIC_ROLES = Object.freeze(["scale", "percent", "ordinal"]);
export const SINGLE_ROLES = Object.freeze(["id", "name", "date"]);

const MISSING_RE =
  /^(|n\/?a|na|nan|null|none|nil|absent|abs|ab|excused|exempt|incomplete|inc|missing|unknown|\?+|-+|—|–|tbd|not assessed|not tested|no score|dnt|did not test)$/i;
export const isMissingToken = (v) => MISSING_RE.test(String(v ?? "").trim());

const NUM_RE = /^[-+]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?\s*%?$/;
const FRACTION_RE = /^(\d+(\.\d+)?)\s*\/\s*(\d+(\.\d+)?)$/;

/** A cell as a number, or null. "85%" -> 85, "1,200" -> 1200, "17/20" -> 85. A zero is a value. Never a guess. */
export function cellNumber(raw) {
  if (typeof raw === "number") return finite(raw) ? raw : null;
  const t = String(raw ?? "").trim();
  if (isMissingToken(t)) return null;
  const f = FRACTION_RE.exec(t);
  if (f) return Number(f[3]) > 0 ? (Number(f[1]) / Number(f[3])) * 100 : null;
  if (!NUM_RE.test(t) || !/\d/.test(t)) return null;
  const n = toNumber(t);
  return finite(n) ? n : null;
}

/* ---------- dates ---------- */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const validDate = (y, m, d) => {
  if (y < 1990 || y > 2100) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
    ? `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
    : null;
};
/** One date cell -> { iso, format } or null. `dayFirst` decides 03/04/2025 (month first by default, as in US files). */
export function parseDateCell(raw, dayFirst = false) {
  const t = String(raw ?? "").trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(t);
  if (m) {
    const iso = validDate(+m[1], +m[2], +m[3]);
    return iso ? { iso, format: "yyyy-mm-dd" } : null;
  }
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(t);
  if (m) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    const iso = dayFirst ? validDate(y, +m[2], +m[1]) : validDate(y, +m[1], +m[2]);
    return iso ? { iso, format: dayFirst ? "dd/mm/yyyy" : "mm/dd/yyyy" } : null;
  }
  m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(t);
  if (m && MONTHS.includes(m[1].slice(0, 3).toLowerCase())) {
    const iso = validDate(+m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2]);
    return iso ? { iso, format: "Mon d, yyyy" } : null;
  }
  m = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/.exec(t);
  if (m && MONTHS.includes(m[2].slice(0, 3).toLowerCase())) {
    const iso = validDate(+m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1]);
    return iso ? { iso, format: "d Mon yyyy" } : null;
  }
  return null;
}
/** Read a whole column of dates. Slash dates are day-first only when a first number above 12 proves it. */
export function parseDateColumn(values) {
  const slash = values
    .map((v) => /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(String(v ?? "").trim()))
    .filter(Boolean);
  const dayFirst = slash.some((m) => +m[1] > 12) && !slash.some((m) => +m[2] > 12);
  const ambiguous =
    !slash.some((m) => +m[1] > 12 || +m[2] > 12) && slash.some((m) => +m[1] !== +m[2]);
  const parsed = values.map((v) => parseDateCell(v, dayFirst));
  return {
    dates: parsed.map((p) => p?.iso ?? null),
    formats: [...new Set(parsed.filter(Boolean).map((p) => p.format))],
    dayFirst,
    ambiguous,
  };
}
export const DAY_MS = 86400000;
export const dayNumber = (iso) => Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);

/* ---------- column profile ---------- */

const HINTS = {
  id: /(^|[^a-z])(student[\s_-]*(id|number|no|#)|stu[\s_-]*id|sid|osis|local[\s_-]*id|state[\s_-]*id|id)([^a-z]|$)/i,
  name: /name|student|learner|pupil/i,
  first: /first|given|preferred/i,
  last: /last|sur|family/i,
  date: /date|administered|taken|window|day|when/i,
  percent: /percent|pct|%|rate|attendance|accuracy|mastery/i,
  ordinal: /level|band|tier|rating|proficiency|category|lexile band/i,
};

const wordsOf = (v) =>
  String(v)
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean).length;

/** Profile one column of raw cell values. */
export function profileColumn(name, values) {
  const cells = values.map((v) => String(v ?? "").trim());
  const total = cells.length;
  const missing = { blank: 0, token: 0, tokens: {} };
  const present = [];
  for (const c of cells) {
    if (c === "") missing.blank++;
    else if (isMissingToken(c)) {
      missing.token++;
      const k = c.toLowerCase();
      missing.tokens[k] = (missing.tokens[k] || 0) + 1;
    } else present.push(c);
  }
  const n = present.length;
  const distinct = new Set(present);
  const numbers = present.map(cellNumber);
  const numericCount = numbers.filter((x) => x != null).length;
  const nums = numbers.filter((x) => x != null);
  const dateCol = parseDateColumn(present);
  const dateCount = dateCol.dates.filter(Boolean).length;
  const pctSigns = present.filter((c) => /%\s*$/.test(c) || FRACTION_RE.test(c)).length;
  const base = {
    name,
    total,
    present: n,
    missing: {
      ...missing,
      total: missing.blank + missing.token,
      share: total ? (missing.blank + missing.token) / total : 0,
    },
    distinct: distinct.size,
    uniqueShare: n ? distinct.size / n : 0,
    sample: [...distinct].slice(0, 4),
  };
  if (!n)
    return { ...base, type: "empty", confidence: 1, why: "Every cell is blank or marked missing." };

  const idHint = HINTS.id.test(name);
  const numericShare = numericCount / n;
  const dateShare = dateCount / n;
  const hint = (re) => re.test(name);
  let type = "text";
  let confidence = 0.5;
  let why = "";

  if (dateShare >= 0.8 && numericShare < 0.8) {
    type = "date";
    confidence = hint(HINTS.date) ? 0.95 : 0.8;
    why = `${dateCount} of ${n} values read as dates${dateCol.formats.length > 1 ? ` in ${dateCol.formats.length} formats (${dateCol.formats.join(", ")}); they were converted to one format` : ""}.`;
    return {
      ...base,
      type,
      confidence,
      why,
      dateFormats: dateCol.formats,
      dayFirst: dateCol.dayFirst,
      dateAmbiguous: dateCol.ambiguous,
      dateUnread: n - dateCount,
    };
  }
  if (numericShare >= 0.8) {
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const integers = nums.every(Number.isInteger);
    const range = { min, max };
    if (idHint && base.distinct >= 2 && base.uniqueShare >= 0.3) {
      return {
        ...base,
        type: "id",
        confidence: 0.9,
        why: "The header says ID and nearly every value is different.",
        range,
      };
    }
    if (pctSigns / n >= 0.5 || (hint(HINTS.percent) && min >= 0 && max <= 100)) {
      type = "percent";
      confidence = pctSigns / n >= 0.5 ? 0.92 : 0.8;
      why =
        pctSigns / n >= 0.5
          ? "Most values carry a % sign or are written as points out of a total."
          : `The header suggests a percent and the values run ${min} to ${max}.`;
    } else if (hint(HINTS.ordinal) && integers && distinct.size <= 8 && max <= 12) {
      type = "ordinal";
      confidence = 0.75;
      why = `Whole numbers ${min} to ${max} under a header about levels or bands. Levels are ordered but not equal steps, so only rank-based comparisons are used.`;
    } else {
      type = "scale";
      confidence = hint(HINTS.date) ? 0.55 : 0.8;
      why = `Numbers from ${min} to ${max}.`;
    }
    return {
      ...base,
      type,
      confidence,
      why,
      range,
      integers,
      outOfPercent: type === "percent" ? nums.filter((x) => x < 0 || x > 100).length : 0,
      unreadable: n - numericCount,
    };
  }
  const nameLike =
    present.filter((c) => /[A-Za-z]/.test(c) && !/\d/.test(c) && wordsOf(c) <= 4).length / n;
  if (idHint && base.distinct >= 2 && base.uniqueShare >= 0.3)
    return {
      ...base,
      type: "id",
      confidence: 0.85,
      why: "The header says ID and nearly every value is different.",
    };
  if (nameLike >= 0.8 && (hint(HINTS.name) || base.uniqueShare >= 0.6) && !hint(HINTS.date)) {
    const named = hint(HINTS.name);
    return {
      ...base,
      type: "name",
      confidence: named && base.uniqueShare >= 0.6 ? 0.92 : named ? 0.75 : 0.55,
      why: named
        ? "The header mentions a name and the values look like people's names."
        : "The values look like people's names.",
      nameParts: wordsOf(present[0]),
    };
  }
  if (distinct.size <= Math.max(12, Math.ceil(n * 0.2)) && distinct.size < n) {
    return {
      ...base,
      type: "category",
      confidence: 0.7,
      why: `${distinct.size} different labels repeated across rows.`,
    };
  }
  return {
    ...base,
    type: "text",
    confidence: 0.5,
    why: "Free text or too many different values to group.",
  };
}

const roleOfType = {
  id: "id",
  name: "name",
  date: "date",
  scale: "scale",
  percent: "percent",
  ordinal: "ordinal",
  category: "category",
};
export const confidenceWord = (c) => (c >= 0.85 ? "High" : c >= 0.65 ? "Medium" : "Low");

/**
 * Profile a table (array of row objects keyed by header) and suggest a role for every column.
 * Returns { rowCount, headers, columns[], roles{col->role}, why{col->sentence}, duplicateRows, repeats, notes[] }.
 */
export function profileTable(rows) {
  const headers = buildHeaders(rows);
  const columns = headers.map((hd) =>
    profileColumn(
      hd,
      rows.map((r) => r[hd]),
    ),
  );
  const roles = {};
  const why = {};
  const confidence = {};
  const pick = (type, hintRe) =>
    columns
      .filter((c) => c.type === type)
      .sort(
        (a, b) =>
          b.confidence +
          (hintRe?.test(b.name) ? 0.1 : 0) -
          (a.confidence + (hintRe?.test(a.name) ? 0.1 : 0)),
      )[0];
  // One student ID, one student name (or a first + last pair), one date: the strongest column of each kind.
  const idCol = pick("id", HINTS.id);
  const nameCol = pick("name", HINTS.name);
  const dateCol = pick("date", HINTS.date);
  const firstCol = columns.find(
    (c) =>
      c.type !== "empty" &&
      /^(student[\s_-]*)?(first|given)([\s_-]*name)?$/i.test(c.name) &&
      c.type !== "numeric",
  );
  const lastCol = columns.find(
    (c) => c.type !== "empty" && /^(student[\s_-]*)?(last|sur|family)([\s_-]*name)?$/i.test(c.name),
  );
  for (const c of columns) {
    let role = "ignore";
    if (c === idCol) role = "id";
    else if (c === nameCol && !(firstCol && lastCol)) role = "name";
    else if (c === dateCol) role = "date";
    else if (firstCol && lastCol && c === firstCol) role = "first";
    else if (firstCol && lastCol && c === lastCol) role = "last";
    else if (NUMERIC_ROLES.includes(c.type) && c.distinct > 1) role = roleOfType[c.type];
    else if (c.type === "category" && c.distinct > 1 && c.distinct <= 8) role = "category";
    roles[c.name] = role;
    why[c.name] = (NUMERIC_ROLES.includes(c.type) || c.type === "category") && c.distinct <= 1 ? "Every row has the same value, so it cannot be compared." : c.why;
    confidence[c.name] = role === "ignore" ? Math.min(c.confidence, 0.5) : c.confidence;
  }
  const seen = new Map();
  let duplicateRows = 0;
  for (const r of rows) {
    const k = JSON.stringify(headers.map((hd) => r[hd]));
    if (seen.has(k)) duplicateRows++;
    else seen.set(k, 1);
  }
  const idName =
    idCol && roles[idCol.name] === "id"
      ? idCol.name
      : nameCol && roles[nameCol.name] === "name"
        ? nameCol.name
        : null;
  let repeats = 0;
  if (idName) {
    const counts = new Map();
    for (const r of rows) {
      const k = nameKey(r[idName]);
      if (k) counts.set(k, (counts.get(k) || 0) + 1);
    }
    repeats = [...counts.values()].filter((x) => x > 1).length;
  }
  const notes = [];
  const hasWho = Object.values(roles).some((r) => ["id", "name", "first"].includes(r));
  if (!hasWho)
    notes.push(
      "No student ID or name column was found. Choose one below, or the rows cannot be linked to students.",
    );
  if (!Object.values(roles).some((r) => NUMERIC_ROLES.includes(r)))
    notes.push("No score column was found. Choose at least one score, percent or level column.");
  if (duplicateRows)
    notes.push(
      `${duplicateRows} row${duplicateRows === 1 ? " is" : "s are"} exact repeats of an earlier row.`,
    );
  if (repeats)
    notes.push(
      `${repeats} student${repeats === 1 ? " appears" : "s appear"} on more than one row${dateCol ? "; with dates, the latest dated score is used by default" : "; scores are averaged unless you pick another rule"}.`,
    );
  const dc = dateCol;
  if (dc?.dateAmbiguous)
    notes.push(
      "Some dates like 03/04/2025 could be day-first or month-first. They were read month first.",
    );
  if (dc?.dateUnread)
    notes.push(
      `${dc.dateUnread} date${dc.dateUnread === 1 ? "" : "s"} could not be read and stay without a date.`,
    );
  const dayFirst = Boolean(dc?.dayFirst);
  return {
    rowCount: rows.length,
    headers,
    columns,
    roles,
    why,
    confidence,
    duplicateRows,
    repeats,
    notes,
    dayFirst,
  };
}

/** Plain-words sentences describing a role map, e.g. "Student: column 'Name'.". Used in the suggestion panel. */
export function describeMapping(profile, roles = profile.roles) {
  const by = (role) => Object.keys(roles).filter((c) => roles[c] === role);
  const quote = (cols) => cols.map((c) => `"${c}"`).join(", ");
  const out = [];
  const id = by("id");
  const nm = by("name");
  const first = by("first");
  const last = by("last");
  if (id.length) out.push(`Student ID is ${quote(id)}.`);
  if (nm.length) out.push(`Student name is ${quote(nm)}.`);
  if (first.length && last.length) out.push(`Student name is ${quote(first)} plus ${quote(last)}.`);
  if (by("date").length) out.push(`Date is ${quote(by("date"))}.`);
  for (const role of NUMERIC_ROLES) {
    const cols = by(role);
    if (cols.length) out.push(`${ROLES[role].replace(/ \(.*\)/, "")}: ${quote(cols)}.`);
  }
  if (by("category").length) out.push(`Kept as labels: ${quote(by("category"))}.`);
  const skipped = by("ignore");
  if (skipped.length)
    out.push(
      `Left out: ${quote(skipped.slice(0, 6))}${skipped.length > 6 ? ` and ${skipped.length - 6} more` : ""}.`,
    );
  return out;
}

/** Keep one column per single role (id, name, date): when two are chosen the later change wins. */
export function setRole(roles, column, role) {
  const next = { ...roles };
  if (SINGLE_ROLES.includes(role))
    for (const k of Object.keys(next)) if (next[k] === role) next[k] = "ignore";
  next[column] = role;
  return next;
}

/** Display name for a row: the name column, or "Last, First" parts, or "". */
export function rowName(row, roles) {
  const col = (role) => Object.keys(roles).find((c) => roles[c] === role);
  const nm = col("name");
  if (nm) return String(row[nm] ?? "").trim();
  const f = col("first");
  const l = col("last");
  return f && l ? `${String(row[f] ?? "").trim()} ${String(row[l] ?? "").trim()}`.trim() : "";
}
export const rowId = (row, roles) => {
  const col = Object.keys(roles).find((c) => roles[c] === "id");
  return col ? String(row[col] ?? "").trim() : "";
};
