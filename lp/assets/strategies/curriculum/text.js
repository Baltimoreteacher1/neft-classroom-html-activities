// CSV, tab-separated and plain text.
import { clean, cleanLines, makePart, SourceError } from "./limits.js";
import { tableLimiter } from "./xlsx.js";

/** Bytes as text: UTF-8, UTF-16 with a byte-order mark, or the older Windows encoding Excel still writes. */
export function decodeText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  if (bytes.subarray(0, 8192).includes(0)) throw new SourceError("signature", "not text");
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** Split delimited text into rows. Quoted cells may hold the separator, quotes and line breaks. */
export function parseDelimited(text, sep) {
  const rows = [];
  const lines = [];
  let row = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let startLine = 1;
  const s = cleanLines(text);
  const endRow = () => {
    row.push(cell);
    if (row.some((x) => x.trim())) {
      rows.push(row);
      lines.push(startLine);
    }
    row = [];
    cell = "";
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\n") line++;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (s[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && !cell.trim()) {
      quoted = true;
      cell = "";
    } else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      endRow();
      startLine = line;
    } else cell += c;
  }
  endRow();
  return { rows, lines };
}

/** The separator a file uses: the one found most often outside quotes in the first lines. */
export function separatorOf(text) {
  const head = text.slice(0, 5000).replace(/"[^"]*"/g, "");
  const count = (c) => head.split(c).length - 1;
  return ["\t", ";", ","].reduce((best, c) => (count(c) > count(best) ? c : best), ",");
}

export function tablePart(text, sep, budget, warn) {
  const { rows, lines } = parseDelimited(text, sep);
  const limit = tableLimiter(budget, warn);
  limit.rows(rows.length);
  return makePart(
    1,
    { en: "Table", es: "Tabla" },
    { tables: rows.length ? [rows.map((r) => limit.row(r))] : [], rowNumbers: lines },
  );
}

const NAMED = /^(unit|lesson|week|module|chapter|part|slide|unidad|lecci[oó]n|semana|m[oó]dulo|cap[ií]tulo|parte|diapositiva)\s+\d+\b/i;
/** A line that reads as a heading: "# Title", "Lesson 3: ...", or a short line in capitals. */
function heading(line) {
  const md = /^#{1,6}\s+(.+)$/.exec(line);
  if (md) return clean(md[1]);
  if (line.length > 120) return "";
  if (NAMED.test(line)) return line;
  return line.length >= 4 && /[A-ZÀ-Ý]{3}/.test(line) && line === line.toUpperCase() && !/[.?!]$/.test(line)
    ? line
    : "";
}

/** Plain text as parts: split at headings, or at blank lines when there are none. A pasted table becomes a table. */
export function textParts(raw, budget, warn) {
  const text = cleanLines(raw);
  const filled = text.split("\n").filter((l) => l.trim());
  if (filled.length > 1 && filled.filter((l) => l.includes("\t")).length >= filled.length * 0.8)
    return [tablePart(text, "\t", budget, warn)];
  const parts = [];
  const add = (title, lines) =>
    parts.push(
      makePart(
        parts.length + 1,
        { en: `Section ${parts.length + 1}`, es: `Sección ${parts.length + 1}` },
        { title, text: lines },
      ),
    );
  if (!filled.some((l) => heading(clean(l)))) {
    for (const block of text.split(/\n\s*\n/)) {
      const lines = block.split("\n").map(clean).filter(Boolean);
      if (lines.length) add("", lines);
    }
  } else {
    let title = "";
    let lines = [];
    const flush = () => (title || lines.length) && add(title, lines);
    for (const l of filled.map(clean).filter(Boolean)) {
      const h = heading(l);
      if (h) {
        flush();
        title = h;
        lines = [];
      } else lines.push(l);
    }
    flush();
  }
  if (parts.length > budget.lim.rows) throw new SourceError("too-many", "sections");
  return parts;
}
