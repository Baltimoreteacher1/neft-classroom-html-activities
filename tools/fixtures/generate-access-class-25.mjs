#!/usr/bin/env node
// Writes tools/fixtures/access-class-25.csv and .xlsx: a SYNTHETIC 25-student class for testing the WIDA Data
// Studio import and profile code. Names are "Student 01".."Student 25", ids are "SYN-0001".., every number is
// generated from a fixed seed. Nothing here describes a real student, and the proficiency levels are NOT
// converted from scale scores with WIDA's cut tables (the studio has none): level and scale are generated
// side by side so the studio has both to read.
//
// Coverage on purpose: students 01-17 carry SEM on every score, 18-22 carry scale scores with no SEM, 23-25
// carry levels only; student 12 has no Speaking score. Three results per student: a fall and a winter MODEL
// Online (comparable growth) and the ACCESS result for 2025-26.
//
// Usage: node tools/fixtures/generate-access-class-25.mjs   (rewrites both files; output is deterministic)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  TEMPLATE_HEADER,
  toCsv,
  workbookXlsx,
} from "../../access-teacher/predictive/import-template.js";

const dir = dirname(fileURLToPath(import.meta.url));
let seed = 20261202;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const noise = (n) => (rnd() - 0.5) * 2 * n;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const r1 = (x) => (Math.round(x * 10) / 10).toFixed(1);

const DOMAINS = ["listening", "speaking", "reading", "writing"];
const COMPOSITES = ["oral", "literacy", "comprehension", "overall"];
const WEIGHTS = {
  oral: { listening: 0.5, speaking: 0.5 },
  literacy: { reading: 0.5, writing: 0.5 },
  comprehension: { listening: 0.3, reading: 0.7 },
  overall: { listening: 0.15, speaking: 0.15, reading: 0.35, writing: 0.35 },
};

function result(student, spec) {
  const row = Object.fromEntries(TEMPLATE_HEADER.map((c) => [c, ""]));
  Object.assign(row, {
    student: `Student ${String(student.n).padStart(2, "0")}`,
    student_id: `SYN-${String(student.n).padStart(4, "0")}`,
    grade: "6",
    assessment: spec.assessment,
    year: "2025-26",
    date: spec.date,
  });
  const lv = {};
  for (const d of DOMAINS) lv[d] = clamp(student.ability[d] + spec.lift + noise(0.25), 1, 6);
  for (const c of COMPOSITES)
    lv[c] = Object.entries(WEIGHTS[c]).reduce((s, [d, w]) => s + w * lv[d], 0);
  for (const k of [...DOMAINS, ...COMPOSITES]) {
    if (student.n === 12 && k === "speaking") continue;
    row[`${k}_level`] = r1(lv[k]);
    if (student.tier <= 2) {
      row[`${k}_scale`] = String(Math.round(spec.base + lv[k] * 35 + noise(4)));
      if (student.tier === 1) row[`${k}_sem`] = String(Math.round(spec.sem + noise(2)));
    }
  }
  return TEMPLATE_HEADER.map((c) => row[c]);
}

const rows = [];
for (let n = 1; n <= 25; n++) {
  const base = 1.6 + rnd() * 3;
  const student = {
    n,
    tier: n <= 17 ? 1 : n <= 22 ? 2 : 3,
    ability: Object.fromEntries(DOMAINS.map((d) => [d, clamp(base + noise(0.8), 1, 5.6)])),
  };
  rows.push(
    result(student, {
      assessment: "MODEL_ONLINE",
      date: "2025-10-06",
      lift: 0,
      base: 150,
      sem: 12,
    }),
    result(student, {
      assessment: "MODEL_ONLINE",
      date: "2026-01-20",
      lift: 0.35,
      base: 150,
      sem: 12,
    }),
    result(student, { assessment: "ACCESS", date: "2026-02-10", lift: 0.5, base: 190, sem: 10 }),
  );
}

writeFileSync(join(dir, "access-class-25.csv"), `${toCsv([[...TEMPLATE_HEADER], ...rows])}\n`);
writeFileSync(
  join(dir, "access-class-25.xlsx"),
  workbookXlsx(
    [
      { name: "Scores", rows: [[...TEMPLATE_HEADER], ...rows] },
      {
        name: "About this file",
        header: true,
        wrap: true,
        rows: [
          ["Synthetic test class for the WIDA Data Studio"],
          ["Every name, id and score in this workbook is invented. It describes no real student."],
        ],
      },
    ],
    new Date("2026-12-02T12:00:00Z"),
  ),
);
console.log(`wrote ${rows.length} rows for 25 synthetic students`);
