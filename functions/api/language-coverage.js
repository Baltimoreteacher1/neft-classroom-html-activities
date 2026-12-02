/* GET /api/language-coverage — per-language translation coverage for teachers. Counts only: string coverage from the build
 * (functions/_lib/language-coverage.js) next to the review states the review system holds for translations. Needs the
 * teacher key like the rest of /api/review. A language with no review record shows zero reviewed, never an assumed one. */
import { handler, json } from "../_lib/http.js";
import { LANGUAGE_COVERAGE } from "../_lib/language-coverage.js";
import { translationReviewCounts } from "../_lib/language-review-counts.js";
import { reviewRoute } from "../_lib/review/endpoint.js";

const NONE = { draft: 0, in_review: 0, reviewed: 0, needs_changes: 0, retired: 0 };

export const onRequest = handler(
  reviewRoute({
    methods: ["GET"],
    async handle({ env }) {
      const review = await translationReviewCounts(env.DB);
      return json(
        {
          ok: true,
          reviewAvailable: review.available,
          note: "Strings translated by the build are draft-unreviewed. Review counts are for content blocks recorded in the review system.",
          languages: LANGUAGE_COVERAGE.map((l) => ({
            ...l,
            review: review.byLang[l.code] ?? NONE,
          })),
        },
        200,
        { "Cache-Control": "no-store" },
      );
    },
  }),
);
