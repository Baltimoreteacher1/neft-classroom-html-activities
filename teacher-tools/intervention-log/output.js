// Intervention Log: files and print. CSV and Word downloads, and the one-page student summaries.
import { $ } from "./dom.js";
import { toCsv } from "./csv.js";
import { isoDate, sameName } from "./model.js";
import { studentSummaryHtml, wordDocument } from "./report.js";

const slug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "student";

function download(content, type, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function downloadCsv(records) {
  download(`﻿${toCsv(records)}`, "text/csv;charset=utf-8", `intervention-log-${isoDate()}.csv`);
}

/** Groups records by student, keeping the order students first appear in. */
function byStudent(records) {
  const groups = [];
  for (const r of records) {
    const g = groups.find((x) => sameName(x[0].student, r.student));
    if (g) g.push(r);
    else groups.push([r]);
  }
  return groups;
}

export function downloadWord(records) {
  const body = byStudent(records)
    .map((g) => studentSummaryHtml(g, { word: true }))
    .join("");
  const name =
    records.length && byStudent(records).length === 1 ? slug(records[0].student) : "all-students";
  download(
    wordDocument("Intervention summary", body),
    "application/msword",
    `intervention-summary-${name}-${isoDate()}.doc`,
  );
}

/** Prints one page per student. The summaries sit in #printArea, which only shows while printing. */
export function printSummaries(records) {
  $("printArea").innerHTML = byStudent(records)
    .map((g) => studentSummaryHtml(g))
    .join("");
  document.body.classList.add("printing");
  const done = () => {
    document.body.classList.remove("printing");
    $("printArea").innerHTML = "";
    removeEventListener("afterprint", done);
  };
  addEventListener("afterprint", done);
  setTimeout(done, 15000);
  print();
}
