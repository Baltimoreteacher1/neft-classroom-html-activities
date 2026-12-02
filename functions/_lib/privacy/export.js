// "Export my class data": a read-only copy of what delete would remove, as plain data.
//
// It reads through the same plan as delete (tables.js scopeClauses), so the two cannot disagree about which
// rows belong to a class. Differences from delete, on purpose:
//   - passcode and key hashes, and the salt, are never exported (they are credentials, not class data);
//   - binary columns (recordings, pictures) are left out and reported by size, so the file stays readable;
//   - each table is capped, and a capped table says so.
import { scopeClauses } from "./tables.js";

export const MAX_ROWS_PER_TABLE = 5000;
const SECRET_COLUMNS = new Set(["salt", "teacher_hash", "key_hash"]);

const quote = (name) => `"${String(name).replace(/"/g, '""')}"`;

/**
 * @param scope { type: "class", code, namespace? }
 * @returns { tables: { [table]: { rowCount, truncated, omittedColumns, rows } } }
 */
export async function exportScope(db, scope) {
  const clauses = scopeClauses(scope);
  const { results: master } = await db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all();
  const present = new Set((master ?? []).map((r) => r.name));
  const tables = {};
  for (const { table, optional, where, binds } of clauses) {
    if (optional && !present.has(table)) {
      tables[table] = { rowCount: 0, truncated: false, omittedColumns: [], rows: [] };
      continue;
    }
    const { results: info } = await db.prepare(`PRAGMA table_info(${table})`).all();
    const omitted = [];
    const select = [];
    for (const column of info) {
      if (SECRET_COLUMNS.has(column.name)) omitted.push(column.name);
      else if (/BLOB/i.test(column.type || "")) {
        omitted.push(column.name);
        select.push(`length(${quote(column.name)}) AS ${quote(`${column.name}_bytes`)}`);
      } else select.push(quote(column.name));
    }
    const { results } = await db
      .prepare(
        `SELECT ${select.join(", ")} FROM ${table} WHERE ${where} LIMIT ${MAX_ROWS_PER_TABLE + 1}`,
      )
      .bind(...binds)
      .all();
    const rows = results ?? [];
    tables[table] = {
      rowCount: Math.min(rows.length, MAX_ROWS_PER_TABLE),
      truncated: rows.length > MAX_ROWS_PER_TABLE,
      omittedColumns: omitted,
      rows: rows.slice(0, MAX_ROWS_PER_TABLE),
    };
  }
  return { tables };
}
