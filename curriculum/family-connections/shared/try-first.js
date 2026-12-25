/* =============================================================================
 * shared/try-first.js: which family lesson pages can open straight on a problem.
 * -----------------------------------------------------------------------------
 * The hub (family-hub.js) and the page generator (scripts/lib/homework-try-first.mjs) both read this rule, so the hub
 * never sends a family to a page that cannot do it. A page on the list answers ?start=problem; without it the page
 * opens as usual.
 *
 * Held: Units 1 and 10, and the Math at the table pilot lessons, which keep their own front door.
 * tools/family-try-first.test.mjs holds PILOT_LESSONS to the files in assets/family-table/lessons/.
 * ========================================================================== */
export const PILOT_LESSONS = ["3-3", "5-2", "6-review"];
export const opensOnProblem = (pageId) => /^[2-9]-/.test(pageId) && !PILOT_LESSONS.includes(pageId);
export const withProblemStart = (href) => `${href}${href.includes("?") ? "&" : "?"}start=problem`;
