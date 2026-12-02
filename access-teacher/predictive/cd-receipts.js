// Completion codes -> Class data rows. No DOM, no network. A teacher pastes the codes students got at the end of a shared
// set (shared/assign-receipt); this reads them, checks each one, drops repeats and maps what is left into the columns
// every Class data view already reads: student, score, standard, assessment, class. Nothing about a student leaves the
// page, and a code holds no name. A code is a typo-checked receipt, not a tamper-proof record.
import { RESULT, RESULT_LABEL, parseReceipt } from "../../shared/assign-receipt/code.js";
import { looksLikeSetLink, parseSetLink, setCodeOf } from "../../shared/assign-receipt/set.js";
import { nameKey } from "./cd-core.js";

/** A band is a planning value for charting, not a percent score. Getting started 45, Almost there 68, Strong 88. */
export const BAND_SCORE = Object.freeze({
  [RESULT.GETTING_STARTED]: 45,
  [RESULT.ALMOST_THERE]: 68,
  [RESULT.STRONG]: 88,
});
export const DEFAULT_COLUMNS = Object.freeze({
  student: "Student Name",
  score: "Score (%)",
  standard: "Standard",
  assessment: "Assessment",
  className: "Class/Period",
});
// Extra columns written on every receipt row. "Receipt", "Set" and "Tag" are how a later paste recognizes its own rows.
export const RECEIPT_COLUMNS = Object.freeze({
  receipt: "Receipt",
  set: "Set",
  tag: "Tag",
  band: "Result band",
  done: "Finished",
});
export const COMPLETION_COLUMNS = Object.freeze({
  finished: "Activities finished",
  assigned: "Activities assigned",
  pct: "Completion (%)",
});

const finishedCount = (results) => results.filter((r) => r > 0).length;

/**
 * Read pasted text: one completion code per line, plus optional set-link lines that name a set's activities.
 * @param {string} text
 * @param {{ registry?: Map<string, any>|null, sets?: Map<number, { ids: string[], label: string }> }} [ctx]
 * @returns {{ receipts: object[], bad: { line: number, text: string, reason: string, message: string }[], sets: Map<number, any>, duplicates: number, replaced: number }}
 */
export function parseReceiptText(text, { registry = null, sets = new Map() } = {}) {
  const known = new Map(sets);
  const bad = [];
  const found = [];
  String(text ?? "")
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith("#")) return;
      const at = i + 1;
      if (looksLikeSetLink(line)) {
        const set = parseSetLink(line, registry);
        if (set.ok) known.set(set.setId, { ids: set.ids, label: set.label });
        else
          bad.push({ line: at, text: line.slice(0, 80), reason: "set-link", message: set.message });
        return;
      }
      const r = parseReceipt(line);
      if (r.ok) found.push({ ...r, line: at });
      else bad.push({ line: at, text: line.slice(0, 40), reason: r.reason, message: r.message });
    });
  // A code for a set we know must have one value per activity in that set.
  const receipts = [];
  for (const r of found) {
    const set = known.get(r.setId);
    if (set && set.ids.length !== r.results.length) {
      bad.push({
        line: r.line,
        text: r.code,
        reason: "set-mismatch",
        message: `This code has ${r.results.length} activities but the set it names has ${set.ids.length}.`,
      });
      continue;
    }
    receipts.push(r);
  }
  const { kept, duplicates, replaced } = dedupe(receipts);
  return { receipts: kept, bad, sets: known, duplicates, replaced };
}

/** Same code twice, or the same set and tag twice: keep the more complete one (the later line when equal). */
function dedupe(receipts) {
  const best = new Map();
  let duplicates = 0;
  let replaced = 0;
  for (const r of receipts) {
    const key = r.tag ? `${r.setId}|${r.tag}` : r.code;
    const old = best.get(key);
    if (!old) best.set(key, r);
    else if (old.code === r.code) duplicates++;
    else {
      replaced++;
      if (finishedCount(r.results) >= finishedCount(old.results)) best.set(key, r);
    }
  }
  return { kept: [...best.values()], duplicates, replaced };
}

export const studentOf = (r) =>
  r.tag ? `Tag ${r.tag}` : `Code ${r.code.replace(/-/g, "").slice(-4)}`;

/** Column names in use: the current mapping where one exists, our defaults where it does not. */
export function columnNames(fields = {}) {
  return Object.fromEntries(Object.entries(DEFAULT_COLUMNS).map(([k, d]) => [k, fields[k] || d]));
}

/** The Class data rows for one receipt: one per activity, so the code can be recovered from its rows. */
export function rowsFor(r, { set, registry, className = "", cols }) {
  const assessment = set?.label || `Set ${setCodeOf(r.setId)}`;
  return r.results.map((res, i) => {
    const info = set && registry?.get(set.ids[i]);
    return {
      [cols.student]: studentOf(r),
      [cols.className]: className || "Class",
      [cols.assessment]: assessment,
      [cols.standard]: info ? info.skill || info.title : `Activity ${i + 1}`,
      [cols.score]: BAND_SCORE[res] ?? "",
      [RECEIPT_COLUMNS.band]: RESULT_LABEL[res].en,
      [RECEIPT_COLUMNS.done]: res > 0 ? "Yes" : "No",
      [RECEIPT_COLUMNS.set]: setCodeOf(r.setId),
      [RECEIPT_COLUMNS.tag]: r.tag,
      [RECEIPT_COLUMNS.receipt]: r.code,
    };
  });
}

const isReceiptRow = (row) =>
  typeof row?.[RECEIPT_COLUMNS.receipt] === "string" && row[RECEIPT_COLUMNS.receipt] !== "";

/** Receipt rows already in Class data, grouped by code, with how many activities each finished. */
function existingGroups(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!isReceiptRow(row)) continue;
    const code = row[RECEIPT_COLUMNS.receipt];
    const g = groups.get(code) || {
      code,
      rows: [],
      finished: 0,
      set: row[RECEIPT_COLUMNS.set],
      tag: row[RECEIPT_COLUMNS.tag] || "",
    };
    g.rows.push(row);
    if (row[RECEIPT_COLUMNS.done] === "Yes") g.finished++;
    groups.set(code, g);
  }
  return groups;
}

/**
 * Add parsed receipts to the current Class data. Rows that are not from codes are untouched. A code already there is not
 * added twice; a new code for the same set and tag replaces the old one when it finished at least as many activities.
 * @returns {{ rows: object[], extraRows: object[], added: number, replaced: number, unscored: number, unknownSets: string[], students: number }}
 */
export function mergeReceipts(
  { rows = [], extraRows = [], fields = {} },
  parsed,
  { registry = null, className = "" } = {},
) {
  const cols = columnNames(fields);
  const groups = existingGroups(rows);
  let added = 0;
  let replaced = parsed.replaced;
  const unknown = new Set();
  const dropped = new Set();
  const fresh = [];
  for (const r of parsed.receipts) {
    if (groups.has(r.code)) continue;
    const key = r.tag ? `${setCodeOf(r.setId)}|${r.tag}` : null;
    const old =
      key &&
      [...groups.values()].find(
        (g) => g.tag === r.tag && g.set === setCodeOf(r.setId) && !dropped.has(g.code),
      );
    if (old) {
      if (finishedCount(r.results) < old.finished) continue;
      dropped.add(old.code);
      replaced++;
    }
    const set = parsed.sets.get(r.setId);
    if (!set) unknown.add(setCodeOf(r.setId));
    fresh.push(...rowsFor(r, { set, registry, className, cols }));
    added++;
  }
  const kept = rows.filter(
    (row) => !(isReceiptRow(row) && dropped.has(row[RECEIPT_COLUMNS.receipt])),
  );
  const all = [...kept, ...fresh];
  return {
    rows: all,
    extraRows: completionRows(all, extraRows, cols),
    added,
    replaced,
    unscored: fresh.filter((row) => row[RECEIPT_COLUMNS.done] === "Yes" && row[cols.score] === "")
      .length,
    unknownSets: [...unknown],
    students: new Set(all.filter(isReceiptRow).map((row) => row[cols.student])).size,
  };
}

/** Supplemental rows (one per student): how many activities each finished. Other columns the teacher attached survive. */
export function completionRows(rows, extraRows, cols = DEFAULT_COLUMNS) {
  const per = new Map();
  for (const row of rows) {
    if (!isReceiptRow(row)) continue;
    const name = row[cols.student];
    const t = per.get(name) || { finished: 0, assigned: 0 };
    t.assigned++;
    if (row[RECEIPT_COLUMNS.done] === "Yes") t.finished++;
    per.set(name, t);
  }
  const head =
    (extraRows[0] && Object.keys(extraRows[0]).find((k) => nameKey(k) === "student name")) ||
    "Student Name";
  const mine = new Set(Object.values(COMPLETION_COLUMNS));
  const out = extraRows.map((r) => ({ ...r }));
  for (const [name, t] of per) {
    const patch = {
      [COMPLETION_COLUMNS.finished]: t.finished,
      [COMPLETION_COLUMNS.assigned]: t.assigned,
      [COMPLETION_COLUMNS.pct]: Math.round((t.finished / t.assigned) * 100),
    };
    const at = out.findIndex((r) => nameKey(r[head]) === nameKey(name));
    if (at >= 0) Object.assign(out[at], patch);
    else out.push({ [head]: name, ...patch });
  }
  // A student whose receipt rows are gone loses our columns, not the teacher's own.
  return out.map((r) =>
    per.has(r[head]) || ![...mine].some((k) => k in r)
      ? r
      : Object.fromEntries(Object.entries(r).filter(([k]) => !mine.has(k))),
  );
}
