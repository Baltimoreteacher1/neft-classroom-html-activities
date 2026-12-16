#!/usr/bin/env node
// Review ledger: one row per BCPSS language lesson. The left columns are facts read from the lesson and automated
// signals; the review columns start as "pending" and only a person fills them in. Running this again keeps every human
// entry, and marks a row whose lesson changed after it was reviewed.
//   node tools/generate-bcpss-lesson-review-ledger.mjs [--check]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BCPSS_UNITS } from "../data/bcpss-curriculum-seed.mjs";
import { loadLessons } from "../functions/_lib/bcpss/lessons.js";
import { missingFeedback } from "../shared/bcpss/choice-feedback.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CSV = path.join(ROOT, "docs/language-page/bcpss-lesson-review-ledger.csv");
const MD = path.join(ROOT, "docs/language-page/bcpss-lesson-review-ledger.md");
const check = process.argv.includes("--check");

export const REVIEW_COLUMNS = [
  "contentAccuracy",
  "alignment",
  "languageDemand",
  "accessibility",
  "teacherUsability",
  "transferResult",
  "reviewer",
  "reviewDate",
  "notes",
];
const PENDING = { reviewer: "", reviewDate: "", notes: "" };

const cell = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
export const toCsv = (rows) => {
  const columns = Object.keys(rows[0]);
  return `${[columns, ...rows.map((r) => columns.map((c) => r[c]))].map((r) => r.map(cell).join(",")).join("\n")}\n`;
};
export function parseCsv(text) {
  const rows = [[]];
  for (const m of text.matchAll(/"((?:[^"]|"")*)"(,|\n)/g)) {
    rows.at(-1).push(m[1].replaceAll('""', '"'));
    if (m[2] === "\n") rows.push([]);
  }
  const [head, ...body] = rows.filter((r) => r.length);
  return (body || []).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

/** Keep what a person wrote. A lesson edited after its review says so instead of looking reviewed. */
export function mergeReview(row, old) {
  const fresh = Object.fromEntries(REVIEW_COLUMNS.map((c) => [c, PENDING[c] ?? "pending"]));
  if (!old?.reviewer) return { ...row, reviewState: "pending", ...fresh };
  return {
    ...row,
    // Once the content differs from what was reviewed, the reviewed version's fingerprint stays until a new review.
    contentHash: old.contentHash,
    reviewState: old.contentHash === row.contentHash ? "reviewed" : "changed_since_review",
    ...Object.fromEntries(REVIEW_COLUMNS.map((c) => [c, old[c] ?? fresh[c]])),
  };
}

// Swap test signal: the task with its quoted words and numbers masked. The same masked task in many units means the
// wording does not depend on this unit. It is a reason to look, not a finding about quality.
const mask = (s) =>
  String(s)
    .replace(/“[^”]*”/g, "“…”")
    .replace(/\d+/g, "#")
    .toLowerCase();

async function build() {
  const rows = [];
  const unitsByTask = new Map();
  for (const unit of BCPSS_UNITS) {
    for (const l of (await loadLessons(unit.id)).lessons) {
      const at = (name) => l.arc.find((s) => s.step === name).activity;
      const p = at("produce").payload;
      const task = p.prompt || p.slots?.map((s) => s.frame).join(" ") || at("produce").mission;
      const key = mask(task);
      (unitsByTask.get(key) || unitsByTask.set(key, new Set()).get(key)).add(unit.id);
      const acts = [...l.arc.map((s) => s.activity), l.exit_check, l.extension].filter(Boolean);
      const choices = [...new Set(acts)]
        .flatMap((a) => [a.payload.items, a.payload.questions, a.payload.locks])
        .filter(Array.isArray)
        .flat()
        .filter((x) => Array.isArray(x?.options) && Number.isInteger(x.answer));
      const thinking = Boolean(p.decide);
      const { language_demand_score, ...content } = l;
      rows.push({
        key,
        lessonId: l.id,
        grade: unit.grade,
        subject: unit.subject,
        unitTitle: unit.unit_title,
        lessonTitle: l.title,
        source: l.source,
        task,
        expectedResponse: p.model || "",
        languageDemandScore: language_demand_score,
        decisionEvidenceRevision: thinking ? "yes" : "no",
        newTransferTask: thinking ? "yes" : "no",
        wrongChoicesWithoutFeedback: choices.reduce((n, it) => n + missingFeedback(it), 0),
        contentHash: createHash("sha256")
          .update(JSON.stringify(content))
          .digest("hex")
          .slice(0, 12),
      });
    }
  }
  return rows.map(({ key, contentHash, ...r }) => ({
    ...r,
    sameTaskInOtherUnits: unitsByTask.get(key).size - 1,
    contentHash,
  }));
}

function summary(rows) {
  const n = (f) => rows.filter(f).length;
  const by = (k) =>
    [...new Set(rows.map((r) => r[k]))].map((v) => {
      const mine = rows.filter((r) => r[k] === v);
      return `| ${v} | ${mine.length} | ${mine.filter((r) => r.source === "authored").length} | ${mine.filter((r) => r.decisionEvidenceRevision === "yes").length} | ${mine.filter((r) => r.sameTaskInOtherUnits >= 3).length} |`;
    });
  return `# BCPSS lesson review ledger

Generated by \`node tools/generate-bcpss-lesson-review-ledger.mjs\`. The rows are in \`bcpss-lesson-review-ledger.csv\`.

| What | Lessons |
|---|---:|
| All language lessons | ${rows.length} |
| Written for the lesson | ${n((r) => r.source === "authored")} |
| Generated drafts | ${n((r) => r.source !== "authored")} |
| With a decision, evidence, revision and a new transfer task | ${n((r) => r.decisionEvidenceRevision === "yes")} |
| Speaking or writing task worded the same in 3 or more other units | ${n((r) => r.sameTaskInOtherUnits >= 3)} |
| Reviewed by a person | ${n((r) => r.reviewState === "reviewed")} |
| Changed after a review | ${n((r) => r.reviewState === "changed_since_review")} |
| Wrong answer choices with no written feedback | ${rows.reduce((t, r) => t + r.wrongChoicesWithoutFeedback, 0)} |

| Subject | Lessons | Written | Full thinking path | Same task in 3+ other units |
|---|---:|---:|---:|---:|
${by("subject").join("\n")}

## How to review a row

1. Open the lesson and do the task as a student at one support level.
2. Swap test: put another unit's title on it. If the task still works, it needs a closer tie to this lesson.
3. Fill in the review columns, your name and the date. Use \`pass\`, \`fix\` or \`not_applicable\`, with a short note for every \`fix\`.
4. Run the generator again. It keeps your entries. If the lesson changes later, the row becomes \`changed_since_review\`.

The generator never marks a lesson reviewed, and the "same task" count is a reason to look, not a quality score.
Reviewing a row here does not change the badge on the site; that still comes from the review tool.
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const read = (f) => {
    try {
      return readFileSync(f, "utf8");
    } catch {
      return "";
    }
  };
  const old = new Map(parseCsv(read(CSV)).map((r) => [r.lessonId, r]));
  const rows = (await build()).map((r) => mergeReview(r, old.get(r.lessonId)));
  const files = [
    [CSV, toCsv(rows)],
    [MD, summary(rows)],
  ];
  const stale = files.filter(([f, body]) => read(f) !== body);
  if (!check) for (const [f, body] of files) writeFileSync(f, body);
  console.log(
    `${check ? (stale.length ? "STALE" : "current") : "wrote"}: ${rows.length} lessons, ${rows.filter((r) => r.reviewState === "reviewed").length} reviewed`,
  );
  process.exit(check && stale.length ? 1 : 0);
}
