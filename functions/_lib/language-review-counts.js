// Read-only view of the review system for translations: review_state rows with dimension 'translation', grouped by
// language and state. It consumes the contract of migrations/0022_content_review.sql and writes nothing. The review code
// (functions/_lib/review/) is the only writer; this file cannot promote a string.
import { isMissingTable } from "./review/store.js";

const STATES = ["draft", "in_review", "reviewed", "needs_changes", "retired"];

/** { available, byLang: { <code>: { draft, in_review, reviewed, needs_changes, retired } } }. */
export async function translationReviewCounts(db) {
  try {
    const { results } = await db
      .prepare(
        "SELECT lang, state, COUNT(*) AS n FROM review_state WHERE dimension = 'translation' AND lang != '' GROUP BY lang, state",
      )
      .all();
    const byLang = {};
    for (const r of results) {
      byLang[r.lang] ||= Object.fromEntries(STATES.map((s) => [s, 0]));
      if (r.state in byLang[r.lang]) byLang[r.lang][r.state] = Number(r.n);
    }
    return { available: true, byLang };
  } catch (err) {
    if (isMissingTable(err)) return { available: false, byLang: {} };
    throw err;
  }
}
