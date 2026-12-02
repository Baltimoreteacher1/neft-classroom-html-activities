// Tight CSV for review exports: RFC 4180 quoting, LF rows, no BOM. A guarded column whose value a spreadsheet
// would run as a formula gets a leading apostrophe on export; parseTable undoes it, so export -> parse returns
// exactly the stored values. Browser safe.
const NEEDS_GUARD = /^'*[=+\-@\t\r]/;
const WAS_GUARDED = /^'+[=+\-@\t\r]/;

function cell(value, guarded) {
  let s = value === null || value === undefined ? "" : String(value);
  if (guarded && NEEDS_GUARD.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** rows (objects) -> CSV text with a header. `guarded` is the set of free-text columns. */
export function toCsv(columns, rows, guarded = new Set()) {
  const lines = [columns.join(",")];
  for (const r of rows) lines.push(columns.map((c) => cell(r[c], guarded.has(c))).join(","));
  return `${lines.join("\n")}\n`;
}

/** CSV text -> array of objects keyed by the header. Accepts CRLF; undoes the formula apostrophe. */
export function parseTable(text, guarded = new Set()) {
  const records = [];
  let row = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      records.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    records.push(row);
  }
  const [header = [], ...body] = records.filter((r) => !(r.length === 1 && r[0] === ""));
  return body.map((r) =>
    Object.fromEntries(
      header.map((h, i) => [h, guarded.has(h) && WAS_GUARDED.test(r[i] ?? "") ? r[i].slice(1) : (r[i] ?? "")]),
    ),
  );
}
