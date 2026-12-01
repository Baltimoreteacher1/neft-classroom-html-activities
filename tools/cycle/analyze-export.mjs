#!/usr/bin/env node
// Descriptive summary of evidence files (the "Save my evidence file" export) for an authorised evaluation.
//   node tools/cycle/analyze-export.mjs folder/ > summary.csv
// One row per learner code and lesson, one column per evidence dimension, plus counts. It reports what was observed.
// It computes no gain scores, averages or significance tests: the tasks differ, so a change between them is not a
// measured gain (efficacy-protocol.md, "Analysis plan"). Learner text in a file is never read.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { summarize } from "../../access-practice-lab/src/cycle/evidence.js";
import { EVIDENCE_DIMENSIONS, LESSON_IDS } from "../../access-practice-lab/src/cycle/model.js";
import { parseEvidence } from "../../access-practice-lab/src/cycle/store.js";

const cell = (v) => {
  const s = String(v ?? "");
  // A leading =, +, - or @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function summaryCsv(files) {
  const header = [
    "alias",
    "lesson",
    "events",
    "attempts",
    "revisions",
    "help_requests",
    "independent_days",
    ...EVIDENCE_DIMENSIONS.map((d) => d.id),
  ];
  const rows = [];
  const problems = [];
  for (const { name, text } of files) {
    try {
      const parsed = parseEvidence(text, [...LESSON_IDS]);
      const s = summarize(parsed.events);
      const count = (kind) => parsed.events.filter((e) => e.kind === kind).length;
      rows.push([
        parsed.alias || "NO-CODE",
        parsed.lesson,
        parsed.events.length,
        count("attempt"),
        count("revision"),
        s.helpRequests,
        s.delayed.independentDays,
        ...s.dimensions.map((d) => d.status),
      ]);
    } catch (error) {
      problems.push(`${name}: ${error.message}`);
    }
  }
  return {
    csv: [header, ...rows].map((r) => r.map(cell).join(",")).join("\n"),
    problems,
    rows: rows.length,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir || !statSync(dir).isDirectory()) {
    console.error("usage: node tools/cycle/analyze-export.mjs <folder of evidence .json files>");
    process.exit(2);
  }
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((name) => ({ name, text: readFileSync(join(dir, name), "utf8") }));
  const result = summaryCsv(files);
  console.log(result.csv);
  for (const p of result.problems) console.error(p);
  console.error(`${result.rows} file(s) summarised, ${result.problems.length} skipped.`);
}
