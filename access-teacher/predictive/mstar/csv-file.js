// Lets a teacher pick a CSV file instead of pasting. The file is read in this browser and never uploaded.
import { h } from "../dom.js";

const MAX_BYTES = 2_000_000;

export function csvFileInput(announce) {
  return h(
    "div",
    { class: "msx-field-wrap" },
    h("label", { class: "msx-field", for: "msxCsvFile" }, h("span", { class: "msx-field-label" }, "Choose a CSV file (read in this browser only)")),
    h("input", {
      id: "msxCsvFile",
      type: "file",
      accept: ".csv,text/csv,text/plain",
      class: "msx-input",
      on: {
        change: async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > MAX_BYTES) return announce("That file is over 2 MB. Split it and try again.");
          document.getElementById("msxCsv").value = await f.text();
          announce(`${f.name} loaded. Press Preview and validate.`);
        },
      },
    }),
  );
}
