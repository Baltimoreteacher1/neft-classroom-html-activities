// Small pieces of the import wizard that are not the wizard itself: template downloads, the worksheet
// picker, the "what to fix" panel and the header-detection notes. Kept out of view-data.js so that file
// stays focused on the step flow. Everything runs on this device; downloads are built in memory.
import { h } from "./dom.js";
import { issueSentence } from "./import-hints.js";
import { templateCsv, templateXlsx } from "./import-template.js";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Save bytes or text as a file without a network request. */
export function downloadFile(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = h("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** CSV and Excel template buttons. */
export const templateLinks = (ws) =>
  h(
    "span",
    { class: "pi-template-links" },
    h(
      "button",
      {
        type: "button",
        class: "linkish",
        "data-template": "csv",
        on: {
          click: () => (
            downloadFile("wida-score-template.csv", templateCsv(), "text/csv;charset=utf-8"),
            ws.announce("Downloaded the CSV template.")
          ),
        },
      },
      "Download the CSV template",
    ),
    " · ",
    h(
      "button",
      {
        type: "button",
        class: "linkish",
        "data-template": "xlsx",
        on: {
          click: () => (
            downloadFile("wida-score-template.xlsx", templateXlsx(), XLSX_TYPE),
            ws.announce("Downloaded the Excel template.")
          ),
        },
      },
      "Download the Excel template",
    ),
    h(
      "span",
      { class: "fine" },
      " Both include columns for the measurement error (SEM) and marked example rows.",
    ),
  );

/** Radio-style choice of worksheet when a workbook has more than one score table. */
export function sheetPicker(choices, onPick) {
  return h(
    "fieldset",
    { class: "pi-card", "data-sheet-picker": "" },
    h("legend", {}, "Which sheet has the scores?"),
    h(
      "p",
      { class: "fine" },
      "This workbook has more than one sheet that looks like a score table. Pick one. Nothing is read from the others.",
    ),
    choices.plausible.map((c) =>
      h(
        "button",
        {
          type: "button",
          class: "btn ghost",
          "data-sheet": c.name,
          on: { click: () => onPick(c) },
        },
        `${c.name} (${c.dataRows} ${c.dataRows === 1 ? "row" : "rows"})`,
      ),
    ),
  );
}

/** Short notes about what the reader did to the table before mapping. */
export function prepNotes(prep, sheetName = "") {
  const notes = [];
  if (sheetName) notes.push(`Using the sheet "${sheetName}".`);
  if (prep.guessed)
    notes.push(
      "No row looked like a header, so row 1 is used as the header. Check each column in the table below.",
    );
  else if (prep.headerRow > 1)
    notes.push(`The header row is row ${prep.headerRow}. The ${prep.headerRow - 1} row(s) above it were skipped.`);
  if (prep.examples) notes.push(`Skipped ${prep.examples} example row(s) from the template.`);
  return notes;
}

/**
 * What needs fixing, one sentence per problem with its row number and how to fix it. The list is a live
 * region so a screen reader hears it when the Validate step opens.
 */
export function problemsPanel(p) {
  const errors = p.rows.flatMap((r) => r.issues.filter((i) => i.level === "error"));
  const shown = errors.slice(0, 20);
  return h(
    "section",
    { class: "pi-found", "aria-labelledby": "piProbT", "data-import-problems": "" },
    h("h4", { id: "piProbT" }, errors.length ? "What to fix" : "Nothing to fix"),
    h(
      "div",
      { role: "status", "aria-live": "polite" },
      errors.length
        ? [
            h(
              "p",
              {},
              `${errors.length} problem${errors.length === 1 ? "" : "s"} in ${p.summary.error + p.summary.duplicate} row${p.summary.error + p.summary.duplicate === 1 ? "" : "s"}. Rows with problems are skipped until you fix them in the next step or in your file.`,
            ),
            h("ul", {}, shown.map((i) => h("li", { "data-problem-row": String(i.row) }, issueSentence(i)))),
            errors.length > shown.length ? h("p", { class: "fine" }, `And ${errors.length - shown.length} more. They are listed in the table below.`) : null,
          ]
        : h("p", {}, "Every row passed the checks. Nothing is saved until you confirm."),
    ),
  );
}
