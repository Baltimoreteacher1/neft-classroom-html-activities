// What a public label may say. Pure and browser safe. One rule decides every "reviewed" on the LP lab:
// a human record exists for THIS block, THIS target, and its reviewedHash equals the hash the page was built
// with. Anything else (no record, other content, a failed request, an unknown role or date) reads as pending.
import { REVIEWER_ROLES } from "../content-schema/v2.mjs";
export * from "./labels.mjs";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The claim for one target. `record` is the status endpoint's target entry (or undefined), `hash` the block's hash
 * from the registry this page was built with. Returns { reviewed, stale, role, date }.
 */
export function claimFor(record, hash) {
  if (!record || typeof hash !== "string") return { reviewed: false, stale: false, role: "", date: "" };
  const reviewed =
    record.state === "reviewed" &&
    record.reviewedHash === hash &&
    REVIEWER_ROLES.includes(record.role) &&
    ISO_DAY.test(record.date || "");
  return {
    reviewed,
    stale: !reviewed && (record.stale === true || (record.state === "reviewed" && record.reviewedHash !== hash)),
    role: reviewed ? record.role : "",
    date: reviewed ? record.date : "",
  };
}

/** Counts for a set of blocks on one target: how many a person has reviewed at the current text. */
export function tally(entries, blocks, { dimension = "translation", lang = "es" } = {}) {
  let total = 0;
  let reviewed = 0;
  for (const e of entries) {
    if (!e.targets.some((t) => t.dimension === dimension && (t.lang || "") === lang)) continue;
    total += 1;
    const rec = blocks?.[e.id]?.targets?.find((t) => t.dimension === dimension && (t.lang || "") === lang);
    if (claimFor(rec, e.hash).reviewed) reviewed += 1;
  }
  return { total, reviewed, pending: total - reviewed };
}
