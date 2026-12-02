// Detectors for validate-lp-review.mjs. Pure: data in, findings out. Each is run against a seeded defect first.
import { REVIEWER_ROLES } from "../../shared/content-schema/v2.mjs";
import { claimFor } from "../../shared/lp-review/status.mjs";

export const MACHINE_DRAFTED = "machine-drafted-needs-review";

const POSITIVE = /\breviewed\s+by\b|\bnative[- ]reviewed\b|revisad[oa]s?\s+por/i;
const ABOUT_LANGUAGE =
  /spanish|espa[nñ]ol|translat|traduc|bilingual|biling[uü]e|native|nativ[oa]|hablante/i;
const NEGATED =
  /\b(?:not|no|never|yet|until|pending|unreviewed|needs?|must|without|before|hasn't|haven't|isn't|aren't|todav[ií]a|a[uú]n)\b|n't\b/i;

/** A line that says translated or Spanish content was reviewed, with nothing in it that denies or defers it. */
export const claimsReviewed = (line) =>
  POSITIVE.test(line) && ABOUT_LANGUAGE.test(line) && !NEGATED.test(line);

/** Surfaces whose label comes from data and is checked by dataStatusClaims instead of the text scan. */
export const DATA_DRIVEN_LABELS = Object.freeze({
  "access-practice-lab/src/scaffold/schema/v1.js":
    "The list of allowed status values, not a claim; dataStatusClaims holds the data.",
  "access-practice-lab/src/scaffold/review.js":
    "Shows a review label only for a pilot.json item whose status says so; dataStatusClaims holds the data.",
});

/** Surface text claiming a review. files: [{ file, text }]. The status module is the only place allowed to say it. */
export function scanSurfaceClaims(files) {
  const out = [];
  for (const { file, text } of files) {
    if (DATA_DRIVEN_LABELS[file]) continue;
    const lines = text.split("\n");
    lines.forEach((line, i) => {
      // A denial can sit on the line before ("... and has not\n// been reviewed by a human translator").
      if (claimsReviewed(line) && !NEGATED.test(lines[i - 1] || ""))
        out.push({ file, line: i + 1, text: line.trim().slice(0, 120) });
    });
  }
  return out;
}

const reviewedRecord = (snapshot, id, dimension, lang = "") =>
  snapshot.blocks?.[id]?.targets?.find((t) => t.dimension === dimension && (t.lang || "") === lang);

/**
 * A Learning Cycle lesson file that records reviewers or a reviewed Spanish status must be backed by a human
 * record for that lesson's current hash. lessons: [{ file, json }].
 */
export function lessonClaims(lessons, registry, snapshot) {
  const out = [];
  for (const { file, json } of lessons) {
    const review = json.review || {};
    const entry = registry.find((e) => e.id === `lp:cycle:${json.id}`);
    const reviewers = Array.isArray(review.reviewers) ? review.reviewers : [];
    const claimsSpanish = review.spanish !== undefined && review.spanish !== MACHINE_DRAFTED;
    if (!reviewers.length && !claimsSpanish) continue;
    const backed =
      entry &&
      claimFor(reviewedRecord(snapshot, entry.id, "translation", "es"), entry.hash).reviewed;
    if (!backed)
      out.push({
        file,
        why: `records ${reviewers.length ? "reviewers" : `Spanish status "${review.spanish}"`} with no human review of its current text in the snapshot`,
      });
  }
  return out;
}

/** The snapshot itself: known blocks, well-formed human records. */
export function snapshotProblems(snapshot, registry) {
  const out = [];
  const ids = new Map(registry.map((e) => [e.id, e]));
  for (const [id, block] of Object.entries(snapshot.blocks || {})) {
    if (!ids.has(id)) out.push(`${id}: not in the registry`);
    for (const t of block.targets || []) {
      if (t.state !== "reviewed") continue;
      if (
        !REVIEWER_ROLES.includes(t.role) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(t.date || "") ||
        !/^[0-9a-f]{64}$/.test(t.reviewedHash || "")
      )
        out.push(
          `${id} ${t.dimension}: a reviewed record needs a role, a date and the reviewed hash`,
        );
    }
  }
  return out;
}

/** Counts of every registry target against the snapshot: reviewed at the current text, stale (text changed), pending. */
export function tallyTargets(registry, snapshot) {
  const n = { targets: 0, reviewed: 0, stale: 0, pending: 0 };
  for (const e of registry)
    for (const t of e.targets) {
      n.targets += 1;
      const rec = reviewedRecord(snapshot, e.id, t.dimension, t.lang || "");
      const claim = claimFor(rec, e.hash);
      if (claim.reviewed) n.reviewed += 1;
      else if (claim.stale) n.stale += 1;
      else n.pending += 1;
    }
  return n;
}

/** Every surface named by a registry block exists and calls the mark helper. read(file) -> text or null. */
export function surfaceProblems(registry, read) {
  const out = [];
  const files = new Set(registry.flatMap((e) => e.surfaces));
  for (const file of files) {
    const text = read(file);
    if (text === null) out.push(`${file}: surface file is missing`);
    else if (!/\b(?:reviewMark|footerMark|reviewNoteHTML)\(/.test(text))
      out.push(`${file}: shows Spanish but does not call a review mark`);
  }
  return out;
}

/** Data-driven review labels: a status beyond draft needs a human record for that block. items: [{ blockId, status, where }]. */
export function dataStatusClaims(items, registry, snapshot) {
  const out = [];
  for (const { blockId, status, where } of items) {
    if (["draft", "legacy-unreviewed"].includes(status)) continue;
    const entry = registry.find((e) => e.id === blockId);
    const backed =
      entry &&
      claimFor(reviewedRecord(snapshot, entry.id, "translation", "es"), entry.hash).reviewed;
    if (!backed)
      out.push(
        `${where}: status "${status}" with no human review of the current text in the snapshot`,
      );
  }
  return out;
}
