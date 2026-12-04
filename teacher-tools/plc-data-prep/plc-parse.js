// PLC Data Prep: turns pasted or uploaded CSV/TSV text into students, items and scores. Pure functions, no DOM.
// A table is read in three steps: parseDelimited (text -> rows), detectColumns (guess which column is which),
// buildStudents (rows + the teacher's column choices + the class roster -> students).

const NICE_MAX = [1, 5, 10, 12, 15, 20, 25, 30, 40, 50, 100];
const SUMMARY_ROW = /^(class\s+)?(average|avg|mean|median|total|count)\b/i;
const POINTS_ROW = /^(points?\s+possible|possible|max(imum)?(\s+points?)?|out\s+of)\b/i;
const NOT_SCORE_HEAD =
  /^(id|student\s*id|sis|period|class|section|date|grade|teacher|notes?|comment)/i;

export const toNum = (v) => {
  const s = String(v ?? "")
    .trim()
    .replace(/%$/, "");
  return /^-?\d+(\.\d+)?$/.test(s) ? Number.parseFloat(s) : null;
};

/** "Level 3", "3.4", "WIDA 2" -> 3, 3, 2. Anything else -> 0 (unknown). */
export const toWida = (v) => {
  const m = String(v ?? "").match(/\b([1-6])(?:\.\d+)?\b/);
  return m ? Number(m[1]) : 0;
};

/** Same key for "Ava Ramirez" and "Ramirez, Ava", so a gradebook export still matches the class list. */
export const nameKey = (name) =>
  (
    String(name ?? "")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || []
  )
    .sort()
    .join(" ");

function splitRows(src, delim) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === delim) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  rows.push(row);
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== ""));
}

/** Text -> rows of equal width. Picks tab, comma or semicolon from the first line. */
export function parseDelimited(text) {
  const src = String(text ?? "").replace(/^﻿/, "");
  const first = src.split(/\r?\n/).find((l) => l.trim()) || "";
  const count = (ch) => first.split(ch).length - 1;
  const delim = count("\t") ? "\t" : count(";") > count(",") ? ";" : ",";
  const rows = splitRows(src, delim);
  const width = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => r.concat(Array(width - r.length).fill("")));
}

const share = (rows, c, test) => {
  const cells = rows.map((r) => r[c]).filter((x) => x !== "");
  return cells.length ? cells.filter(test).length / cells.length : 0;
};
const isNumericCol = (rows, c) => share(rows, c, (x) => toNum(x) !== null) >= 0.6;

/** Splits "Q3 [Main idea]" into { label: "Q3", skill: "Main idea" }. */
export function splitItemHeader(header) {
  const m = String(header).match(/^(.+?)\s*[[(](.+)[\])]\s*$/);
  return m
    ? { label: m[1].trim(), skill: m[2].trim() }
    : { label: String(header).trim(), skill: "" };
}

/** Rows -> { headers, data, hasHeader, mapping }. mapping holds column indexes (-1 = none). */
export function detectColumns(rows) {
  if (!rows.length) return null;
  let table = rows;
  const rest = rows.slice(1);
  const numericRest = rows[0]
    .map((_, c) => (rest.length && isNumericCol(rest, c) ? c : -1))
    .filter((c) => c >= 0);
  const hasHeader =
    numericRest.some((c) => rows[0][c] !== "" && toNum(rows[0][c]) === null) ||
    /^(student|name)/i.test(rows[0][0]);
  if (
    !hasHeader &&
    table[0].length >= 3 &&
    !isNumericCol(table, 0) &&
    !isNumericCol(table, 1) &&
    isNumericCol(table, 2)
  ) {
    table = table.map((r) => [`${r[0]}, ${r[1]}`, ...r.slice(2)]); // "Chen, Liam, 14" with no header
  }
  const headers = hasHeader
    ? table[0]
    : table[0].map((_, i) => (i === 0 ? "Name" : i === 1 ? "Score" : `Column ${i + 1}`));
  const data = table.slice(hasHeader ? 1 : 0);
  const width = headers.length;
  const find = (re) => headers.findIndex((h) => re.test(h));
  const mapping = { name: -1, name2: -1, score: -1, wida: -1, lang: -1, items: [] };

  const first = find(/^(first|given)/i);
  const last = find(/^(last|sur|family)/i);
  if (first >= 0 && last >= 0) Object.assign(mapping, { name: first, name2: last });
  else mapping.name = find(/^(student|name|full)/i);
  if (mapping.name < 0)
    mapping.name = [...Array(width).keys()].find((c) => !isNumericCol(data, c)) ?? 0;

  const widaHead = find(/wida|\bell\b|el level|english.*(level|prof)|proficiency|access/i);
  if (widaHead >= 0 && share(data, widaHead, (x) => toWida(x) > 0) >= 0.5) mapping.wida = widaHead;
  mapping.lang = find(/lang/i);

  const taken = new Set([mapping.name, mapping.name2, mapping.wida, mapping.lang]);
  const candidates = [...Array(width).keys()].filter(
    (c) => !taken.has(c) && isNumericCol(data, c) && !NOT_SCORE_HEAD.test(headers[c]),
  );
  const total = candidates.find((c) =>
    /^(total|score|points|raw|final|overall|percent|%|result)/i.test(headers[c]),
  );
  const itemLike = candidates.filter(
    (c) => c !== total && /^(q|item|question|#)?\s*\.?\d+\b/i.test(headers[c]),
  );
  if (total !== undefined) {
    mapping.score = total;
    mapping.items = itemLike;
  } else if (itemLike.length) mapping.items = itemLike;
  else if (candidates.length >= 3) mapping.items = candidates;
  else if (candidates.length) mapping.score = candidates[0];
  return { headers, data, hasHeader, mapping };
}

const inferItemMax = (values) => {
  const top = Math.max(0, ...values);
  return Math.max(1, Math.ceil(top));
};

/** Smallest everyday test total that holds the best score, unless a header says "out of N". */
export function guessMax(scores, header = "") {
  const said = String(header).match(/(?:out of|\/|max\.?|of)\s*(\d+(?:\.\d+)?)/i);
  if (said) return Number(said[1]);
  const top = Math.max(0, ...scores);
  return NICE_MAX.find((n) => n >= top) || Math.ceil(top);
}

const normalizeRoster = (students) => new Map(students.map((s) => [nameKey(s.name), s]));

/**
 * Applies the teacher's column choices. Returns { students, items, max, matched, unmatched, skipped }.
 * Each student is { name, score, items, wida, lang, id }. wida and lang come from the table when it has
 * those columns, otherwise from the class roster (matched by name).
 */
export function buildStudents(parsed, mapping, roster = []) {
  const { headers, data } = parsed;
  const known = normalizeRoster(roster);
  const cols = mapping.items.map((c, i) => ({
    c,
    key: `i${i + 1}`,
    ...splitItemHeader(headers[c]),
  }));
  const itemMax = new Map();
  let totalMax = 0;
  const out = { students: [], matched: 0, unmatched: [], skipped: 0 };
  const rows = [];
  for (const r of data) {
    const name = [r[mapping.name], mapping.name2 >= 0 ? r[mapping.name2] : ""]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (!name) out.skipped++;
    else if (POINTS_ROW.test(name)) {
      for (const it of cols) if (toNum(r[it.c]) !== null) itemMax.set(it.key, toNum(r[it.c]));
      if (mapping.score >= 0) totalMax = toNum(r[mapping.score]) || 0;
    } else if (SUMMARY_ROW.test(name)) out.skipped++;
    else rows.push([name, r]);
  }
  const items = cols.map((it) => {
    const seen = rows.map(([, r]) => toNum(r[it.c])).filter((v) => v !== null);
    return {
      key: it.key,
      label: it.label,
      skill: it.skill,
      max: itemMax.get(it.key) || inferItemMax(seen),
    };
  });
  for (const [name, r] of rows) {
    const itemScores = {};
    for (const it of cols) {
      const v = toNum(r[it.c]);
      if (v !== null) itemScores[it.key] = v;
    }
    const sum = Object.values(itemScores);
    let score = mapping.score >= 0 ? toNum(r[mapping.score]) : null;
    if (mapping.score < 0 && sum.length) score = sum.reduce((a, b) => a + b, 0);
    const hit = known.get(nameKey(name));
    if (roster.length) hit ? out.matched++ : out.unmatched.push(name);
    const tableWida = mapping.wida >= 0 ? toWida(r[mapping.wida]) : 0;
    out.students.push({
      name,
      score,
      items: itemScores,
      wida: tableWida || hit?.wida || 0,
      lang: (mapping.lang >= 0 ? r[mapping.lang] : "") || hit?.lang || "",
      id: hit?.id || "",
    });
  }
  const scores = out.students.map((s) => s.score).filter((v) => v !== null);
  let max = 0;
  const itemTotal = items.reduce((a, it) => a + it.max, 0);
  const addsUp = items.length > 0 && out.students.every((s) => s.score === null || s.score === Object.values(s.items).reduce((x, y) => x + y, 0));
  if (totalMax) max = totalMax;
  else if (addsUp) max = itemTotal;
  else max = guessMax(scores, headers[mapping.score]);
  return { ...out, items: mapping.items.length ? items : [], max };
}
