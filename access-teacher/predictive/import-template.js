// Downloadable score-file template for the import wizard (CSV and XLSX), plus the plain-language
// instructions that travel with it. The columns are the ones fieldFor() in import.js already recognises, so a
// filled-in template maps with no manual step. Example rows are marked EXAMPLE and are skipped on import.
// The XLSX is built with the same stored-ZIP writer as the Document Studio (doc-xlsx.js): no library.
import { safeText, xmlEscape, zipStore } from "./doc-xlsx.js";
import { SCORE_KEYS } from "./rules.js";

/** A student cell that starts with this word is a template example, not a student. */
export const EXAMPLE_PREFIX = "EXAMPLE";
export const isExampleName = (s) => /^example\b/i.test(String(s ?? "").trim());

export const TEMPLATE_HEADER = Object.freeze([
  "student",
  "student_id",
  "grade",
  "assessment",
  "year",
  "date",
  ...SCORE_KEYS.flatMap((k) => [
    `${k.toLowerCase()}_level`,
    `${k.toLowerCase()}_scale`,
    `${k.toLowerCase()}_sem`,
  ]),
]);

export const TEMPLATE_INSTRUCTIONS = Object.freeze([
  "How to use this template: replace the example rows with your students. Use one row per student per test.",
  "Rows that start with # and rows whose student starts with EXAMPLE are skipped when you import.",
  "student: a name or alias. student_id is used only when a row has no name; the studio then labels that student by ID.",
  "assessment: ACCESS, KINDERGARTEN_ACCESS, MODEL_ONLINE, MODEL_PAPER or KINDERGARTEN_MODEL. year looks like 2025-26. date looks like 2026-02-10.",
  "_level columns: the proficiency level on the score report, from 1.0 to 6.0 (for example 3.4).",
  "_scale columns: the scale score on the report, a whole number.",
  "_sem columns: the standard error of measurement printed beside the score on your report. Leave it blank if the report does not show one. The studio never guesses a margin of error.",
  "Leave any score you do not have blank. Everything is read on this device and nothing is uploaded.",
]);

const exampleRow = (over) => {
  const row = Object.fromEntries(TEMPLATE_HEADER.map((c) => [c, ""]));
  return TEMPLATE_HEADER.map((c) => over[c] ?? row[c]);
};
export const TEMPLATE_EXAMPLES = Object.freeze([
  exampleRow({
    student: `${EXAMPLE_PREFIX} Student A (delete this row)`,
    student_id: "EX-0001",
    grade: "6",
    assessment: "ACCESS",
    year: "2025-26",
    date: "2026-02-10",
    listening_level: "3.4",
    listening_scale: "331",
    listening_sem: "12",
    speaking_level: "2.8",
    speaking_scale: "312",
    speaking_sem: "14",
    reading_level: "3.1",
    reading_scale: "325",
    reading_sem: "11",
    writing_level: "2.6",
    writing_scale: "309",
    writing_sem: "13",
    overall_level: "3.0",
    overall_scale: "322",
    overall_sem: "8",
  }),
  exampleRow({
    student: `${EXAMPLE_PREFIX} Student A (delete this row)`,
    student_id: "EX-0001",
    grade: "6",
    assessment: "MODEL_ONLINE",
    year: "2025-26",
    date: "2025-10-02",
    listening_level: "3.6",
    speaking_level: "3.0",
    reading_level: "3.3",
    writing_level: "2.9",
    overall_level: "3.2",
  }),
]);

const q = (v) => (/[",\n\r]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const csvLine = (cells) => cells.map(q).join(",");

/** CSV template: instruction lines (start with #), the header row, then marked example rows. */
export const templateCsv = () =>
  [
    ...TEMPLATE_INSTRUCTIONS.map((t) => csvLine([`# ${t}`])),
    csvLine(TEMPLATE_HEADER),
    ...TEMPLATE_EXAMPLES.map(csvLine),
  ].join("\n");
export const TEMPLATE = templateCsv();

/** The older two-row fictional sample behind "Try the wizard with a fictional sample file" (imports as-is). */
export const SAMPLE = [
  "student,grade,assessment,year,date,listening_level,listening_scale,speaking_level,speaking_scale,reading_level,reading_scale,writing_level,writing_scale,oral_level,literacy_level,comprehension_level,overall_level,overall_scale",
  "Sample student (fictional),6,ACCESS,2024-25,2025-02-10,3.4,331,2.8,312,3.1,325,2.6,309,3.1,2.9,3.2,3.0,322",
  "Sample student (fictional),6,MODEL_ONLINE,2025-26,2025-10-02,3.6,,3.0,,3.3,,2.9,,,,,3.2,",
].join("\n");

const colName = (i) => {
  let n = i + 1;
  let s = "";
  while (n > 0) {
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};
const NUMBER = /^[+-]?\d+(\.\d+)?$/;
// Style 0 plain, 1 bold, 2 wrapped text.
const cell = (v, r, c, style) => {
  const ref = `${colName(c)}${r + 1}`;
  const t = String(v ?? "");
  if (!t) return "";
  if (NUMBER.test(t)) return `<c r="${ref}" s="${style}"><v>${Number.parseFloat(t)}</v></c>`;
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(safeText(t))}</t></is></c>`;
};
function sheetXml({ rows, header = true, wrap = false, width = 16 }) {
  const body = rows
    .map(
      (row, r) =>
        `<row r="${r + 1}">${row.map((v, c) => cell(v, r, c, header && r === 0 ? 1 : wrap ? 2 : 0)).join("")}</row>`,
    )
    .join("");
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const widths = Array.from(
    { length: cols },
    (_, i) => `<col min="${i + 1}" max="${i + 1}" width="${wrap ? 110 : width}" customWidth="1"/>`,
  ).join("");
  const pane = header
    ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pane}<cols>${widths}</cols><sheetData>${body}</sheetData></worksheet>`;
}
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/**
 * Workbook bytes (.xlsx) from sheets [{ name, rows: string[][], header?, wrap? }]. Text is written as inline
 * strings and formula starters are neutralised (doc-xlsx.js safeText). The first sheet opens first.
 */
export function workbookXlsx(sheets, now = new Date()) {
  const ct = (i) =>
    `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
  const files = [
    {
      name: "[Content_Types].xml",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => ct(i)).join("")}</Types>`,
    },
    {
      name: "_rels/.rels",
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    },
    {
      name: "xl/workbook.xml",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xmlEscape(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    { name: "xl/styles.xml", data: STYLES },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) })),
  ];
  return zipStore(files, now);
}

/** XLSX template: a "Scores" sheet (header plus marked examples) and an "Instructions" sheet. */
export const templateXlsx = () =>
  workbookXlsx([
    { name: "Scores", rows: [[...TEMPLATE_HEADER], ...TEMPLATE_EXAMPLES.map((r) => [...r])] },
    {
      name: "Instructions",
      header: true,
      wrap: true,
      rows: [
        ["Instructions for the WIDA Data Studio score template"],
        ...TEMPLATE_INSTRUCTIONS.map((t) => [t]),
      ],
    },
  ]);

/** Plain CSV of a table (rows of strings), for fixtures. */
export const toCsv = (rows) => rows.map(csvLine).join("\n");
