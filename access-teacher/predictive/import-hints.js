// Plain-language "how to fix" hints for the import wizard. validateDraft() and validateDrafts() keep their
// short messages; this maps each one to a teacher-friendly fix so the Validate step can say what happened,
// where (row number) and what to do. Pure: no DOM.

const HINTS = [
  [/^Student is missing/, "Type a name or alias in the Student column, or delete the row."],
  [
    /^Two students share the name/,
    "Add an initial or number to the names (for example Student 04 and Student 05) so each student has their own name.",
  ],
  [
    /^Unknown domain/,
    "Use Listening, Speaking, Reading, Writing, Oral, Literacy, Comprehension or Overall in the domain column.",
  ],
  [
    /^Assessment ".*" is not one of/,
    "Use one of the listed names, or choose the assessment in the previous step if the file has no assessment column.",
  ],
  [/future/, "Check the school year on the score report."],
  [/^School year/, "Write the school year like 2025-26."],
  [/cut scores/, "Check the school year and the cut-score version on the score report."],
  [
    /^Date ".*" must be/,
    "Write the date as year-month-day, like 2026-02-10. In Excel, format the column as Text first.",
  ],
  [/^Grade /, "Use K or a number from 1 to 12."],
  [
    /level ".*" must be/,
    "Copy the level from the score report: a number from 1.0 to 6.0, like 3.4.",
  ],
  [
    /scale score ".*" must be a whole number/,
    "Type the scale score as a whole number, with no letters or decimal point.",
  ],
  [
    /outside \d+-\d+ for this scale/,
    "Check the digits against the score report. A scale score is usually three digits.",
  ],
  [
    /measurement error ".*" must be/,
    "Type the SEM printed beside the score as a number above 0, or leave the cell empty.",
  ],
  [/^Enter at least one/, "Add a level or scale score for at least one domain, or delete the row."],
  [/^Same result as row/, "Delete the repeated row. Only the first one is imported."],
  [
    /^Row \d+ already has a different result/,
    "Fix the date, year or assessment on one of the two rows, or delete the one that is wrong.",
  ],
];

/** The fix for one message, or "". */
export const hintFor = (message) => HINTS.find(([re]) => re.test(message))?.[1] || "";

/**
 * Issues for one validated row, in the shape the wizard shows:
 * { level: "error" | "note", row, student, message, fix }.
 */
export function issuesFor({ line, student, errors = [], warnings = [] }) {
  const mk = (level) => (message) => ({
    level,
    row: line,
    student,
    message,
    fix: level === "error" ? hintFor(message) : "",
  });
  return [...errors.map(mk("error")), ...warnings.map(mk("note"))];
}

/** One line a screen reader can speak: "Row 7, Student 04: Listening level ... How to fix: ...". */
export const issueSentence = (i) =>
  `Row ${i.row}${i.student ? `, ${i.student}` : ""}: ${i.message}${i.fix ? ` How to fix: ${i.fix}` : ""}`;

/** The cell text for the table: message plus fix, no row prefix. */
export const issueText = (i) => `${i.message}${i.fix ? ` How to fix: ${i.fix}` : ""}`;
