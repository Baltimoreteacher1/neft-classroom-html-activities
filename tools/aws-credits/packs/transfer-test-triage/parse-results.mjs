/**
 * Pack: transfer-test-triage. Writes the model's first-pass triage in the SAME columns as the queue.
 *
 * Output (outDir):
 *   bcpss-activity-ai-triage-<date>.csv   one row per queue row, identical header and column order;
 *                                         reviewer = "ai_triage", rubric columns "ai_triage_*", disposition
 *                                         from the protocol's six values, evidence quoted in evidenceOrNotes
 *   ai-triage-edges.csv                   one row per activity-lesson edge: fits yes/partly/no with a reason
 *   summary.json
 * Nothing here is, or says it is, human verified. A row whose quotes cannot be found in the source text
 * is downgraded to insufficient_evidence.
 */

import { writeCsv, writeOut } from "../lib/io.mjs";
import { extractJson } from "../lib/json-reply.mjs";
import { assessReply } from "./verify-evidence.mjs";

export const LABEL = "ai_triage";
const rate = (v) => `${LABEL}_${v}`;

function notesFor(a, modelKey, date) {
  const parts = [`[${LABEL}, not human verified; ${modelKey}, ${date}]`];
  if (a.verifiedFeatures.length)
    parts.push(
      `Lesson-specific: ${a.verifiedFeatures.map((f) => `${f.lessonId}: ${f.feature} ("${f.quote}")`).join(" | ")}`,
    );
  if (a.verifiedEvidence.length)
    parts.push(
      `Evidence: ${a.verifiedEvidence.map((e) => `${e.claim} ("${e.quote}")`).join(" | ")}`,
    );
  if (a.perLesson.length)
    parts.push(`Per lesson: ${a.perLesson.map((p) => `${p.lessonId} ${p.fits}`).join(", ")}`);
  if (a.correction) parts.push(`Correction: ${a.correction}`);
  if (a.notes) parts.push(`Triage note: ${a.notes}`);
  return parts.join(" ").slice(0, 1800);
}

export async function parseResults({ results, requests, outDir, runInfo, options = {} }) {
  const date = options.date || new Date().toISOString().slice(0, 10);
  const byId = new Map(results.map((r) => [r.id, r]));
  const modelKey = runInfo?.model || "unknown-model";
  const columns = Object.keys(requests[0].meta.row);
  const rows = [];
  const edges = [];
  const counts = {};
  let downgraded = 0;
  let invalid = 0;
  for (const req of requests) {
    const res = byId.get(req.id) || {};
    const a = assessReply(
      res.text ? extractJson(res.text) : null,
      req.meta.sourceText,
      req.meta.lessonIds,
    );
    if (!a.valid) invalid += 1;
    if (a.downgraded) downgraded += 1;
    counts[a.disposition] = (counts[a.disposition] || 0) + 1;
    const row = { ...req.meta.row };
    row.transferTest = rate(a.transferTest);
    for (const k of Object.keys(a.ratings))
      row[k.replace(/_(\w)/g, (_, c) => c.toUpperCase())] = rate(a.ratings[k]);
    row.disposition = a.disposition;
    row.reviewer = LABEL;
    row.reviewDate = date;
    row.evidenceOrNotes = a.valid
      ? notesFor(a, modelKey, date)
      : `[${LABEL}, not human verified] no usable model reply (${res.error || "empty"})`;
    rows.push(row);
    for (const p of a.perLesson)
      edges.push({
        unitId: req.meta.row.unitId,
        activityNumber: req.meta.row.activityNumber,
        activityTitle: req.meta.row.activityTitle,
        lessonId: p.lessonId,
        fits: p.fits,
        reason: p.reason,
        label: LABEL,
      });
  }
  const files = [
    writeCsv(outDir, `bcpss-activity-ai-triage-${date}.csv`, columns, rows),
    writeCsv(
      outDir,
      "ai-triage-edges.csv",
      ["unitId", "activityNumber", "activityTitle", "lessonId", "fits", "reason", "label"],
      edges,
    ),
  ];
  const summary = {
    activities: rows.length,
    edges: edges.length,
    byDisposition: counts,
    downgradedForMissingQuotes: downgraded,
    noUsableReply: invalid,
  };
  files.push(writeOut(outDir, "summary.json", `${JSON.stringify(summary, null, 2)}\n`));
  return { ...summary, files };
}
