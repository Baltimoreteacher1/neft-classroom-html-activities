// Tight CSV for the review log export: RFC 4180 quoting, LF-terminated rows, no BOM, no blank lines. The quoting and
// the formula-apostrophe guard live in shared/lp-review/csv-table.mjs, which the LP offline review sheet also uses.
import { parseTable, toCsv } from "../../../shared/lp-review/csv-table.mjs";

export const LOG_COLUMNS = Object.freeze([
  "seq",
  "id",
  "created_at",
  "block_id",
  "kind",
  "dimension",
  "lang",
  "from_state",
  "to_state",
  "reviewer_name",
  "reviewer_role",
  "reviewer_date",
  "actor",
  "content_hash",
  "comment",
  "bulk_id",
  "prior_digest",
  "digest",
]);
const TEXT_COLUMNS = new Set(["reviewer_name", "comment"]);

const isoOf = (ms) => new Date(Number(ms)).toISOString();

/** Rows as read from review_event (created_at in ms) -> CSV text with a header. */
export function logCsv(rows) {
  return toCsv(
    LOG_COLUMNS,
    rows.map((r) => ({ ...r, created_at: isoOf(r.created_at) })),
    TEXT_COLUMNS,
  );
}

/** Parse CSV text to an array of objects keyed by the header. Undoes the formula apostrophe. */
export const parseCsv = (text) => parseTable(text, TEXT_COLUMNS);
