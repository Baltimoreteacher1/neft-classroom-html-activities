// Excel: one part per visible sheet, as a table of plain text. A formula is never evaluated: the value Excel saved
// with it is read. Dates become YYYY-MM-DD.
import { clean, makePart, skipCounter, SourceError } from "./limits.js";
import { openPackage } from "./ooxml.js";
import { all, attr, kid, kids, textOf } from "./xml.js";

function column(ref) {
  let n = 0;
  for (const ch of ref.replace(/[^A-Z]/gi, "").toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
}

/** Which cell styles show a date. */
async function dateStyles(pkg, path) {
  const doc = path && (await pkg.xml(path));
  const custom = new Set(
    kids(kid(doc, "numFmts"), "numFmt")
      .filter((f) => /[dy]/i.test((f.attrs.formatCode || "").replace(/"[^"]*"|\[[^\]]*\]|\\./g, "")))
      .map((f) => Number(f.attrs.numFmtId)),
  );
  return kids(kid(doc, "cellXfs"), "xf").map((x) => {
    const id = Number(x.attrs.numFmtId);
    return (id >= 14 && id <= 17) || id === 22 || custom.has(id);
  });
}
function serialDate(v, date1904) {
  const days = Math.floor(Number(v)) + (date1904 ? 1462 : 0);
  if (!(days > 60 && days < 2958466)) return String(v);
  return new Date(Date.UTC(1899, 11, 30) + days * 86400000).toISOString().slice(0, 10);
}
// A number Excel saved can carry binary noise (3.4000000000000004): keep what the teacher typed.
const tidy = (v) => (/^-?\d+\.\d{10,}$/.test(v) ? String(Number(Number(v).toPrecision(12))) : v);
const richText = (si) =>
  kids(si)
    .map((k) => (k.name === "t" ? textOf(k) : k.name === "r" ? textOf(kid(k, "t")) : ""))
    .join("");

/** Rows of cells, limited in number; `cap` is shared across the sheets of one file. */
export function tableLimiter(budget, warn) {
  let cells = 0;
  return {
    row(row) {
      budget.tick();
      cells += row.length;
      if (cells > budget.lim.cells) throw new SourceError("too-many", "cells");
      return row.map((c) => {
        const s = clean(c);
        if (s.length > budget.lim.cellChars) warn("long-cells");
        return s.slice(0, budget.lim.cellChars);
      });
    },
    rows(n) {
      if (n > budget.lim.rows) throw new SourceError("too-many", "rows");
    },
  };
}

export async function readXlsx(u8, budget, warn) {
  const pkg = await openPackage(u8, "xlsx", budget);
  const book = await pkg.xml(pkg.main);
  const rels = await pkg.rels(pkg.main);
  const byType = (type) => [...rels.values()].find((r) => r.type === type)?.path;
  const strings = byType("sharedStrings");
  const shared = strings ? kids(await pkg.xml(strings), "si").map(richText) : [];
  const isDate = await dateStyles(pkg, byType("styles"));
  const date1904 = /^(1|true)$/.test(kid(book, "workbookPr")?.attrs.date1904 || "");
  const sheets = kids(kid(book, "sheets"), "sheet");
  if (sheets.length > budget.lim.sheets) throw new SourceError("too-many", "sheets");
  const limit = tableLimiter(budget, warn);
  const parts = [];
  for (const [i, s] of sheets.entries()) {
    budget.progress(i, sheets.length);
    if (/hidden/i.test(s.attrs.state || "")) {
      warn("hidden-sheets");
      continue;
    }
    const rel = rels.get(attr(s, ":id"));
    if (!rel?.path || rel.type !== "worksheet") continue;
    const doc = await pkg.xml(rel.path);
    const rows = [];
    const rowNumbers = [];
    let at = 0;
    for (const r of kids(kid(doc, "sheetData"), "row")) {
      at = Number(r.attrs.r) || at + 1;
      const row = [];
      for (const c of kids(r, "c")) {
        const col = c.attrs.r ? column(c.attrs.r) : row.length;
        if (!(col >= 0 && col < 16384)) throw new SourceError("corrupt", "cell name");
        const raw = textOf(kid(c, "v"));
        const type = c.attrs.t;
        let v = tidy(raw);
        if (type === "s") v = shared[Number(raw)] ?? "";
        else if (type === "inlineStr") v = richText(kid(c, "is"));
        else if (type === "b") v = raw === "1" ? "TRUE" : "FALSE";
        else if ((!type || type === "n") && raw && isDate[Number(c.attrs.s)])
          v = serialDate(raw, date1904);
        if (v !== "") row[col] = v; // an empty styled cell far to the right does not widen the table
      }
      if (!row.length) continue;
      rows.push(limit.row(Array.from(row, (x) => x ?? "")));
      rowNumbers.push(at);
      limit.rows(rows.length);
    }
    if (kid(doc, "mergeCells")) warn("merged-cells");
    const skip = skipCounter();
    const sheetRels = await pkg.rels(rel.path);
    for (const r of sheetRels.values()) {
      if (r.type === "oleObject") skip.add("embedded");
      if (r.type !== "drawing") continue;
      const d = await pkg.xml(r.path);
      skip.add("image", all(d, "pic").length);
      skip.add("chart", all(d, "graphicFrame").length);
    }
    const n = parts.length + 1;
    const name = clean(s.attrs.name);
    parts.push(
      makePart(
        n,
        { en: `Sheet ${n}`, es: `Hoja ${n}` },
        { title: name, tables: rows.length ? [rows] : [], rowNumbers, skipped: skip.list() },
      ),
    );
  }
  return parts;
}
