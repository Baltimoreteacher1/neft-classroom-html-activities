// Look-Fors Card (Part 1 Feature 9): a second, separate teacher-only card next to the existing
// per-activity "Teacher tip" (activity.tip, author-level logistics text that is NOT empty for Box
// Detectives or most activities, per the Phase 1 audit — so this adds alongside rather than filling
// an empty tip). Built entirely from the unit's own `connections` row; nothing invented per unit.
// Never shown to students (same app.family gate as the existing Teacher tip).

/**
 * @param {object|null} connections one unit's `connections` row (common_language_misconception,
 *   teacher_redirect inside it, syntax_pattern, move_name)
 * @returns {{listenFor: string, lookFors: string[], redirect: string} | null} null when the unit
 *   has neither a misconception pattern nor a syntax pattern to build look-fors from.
 */
export function buildLookFors(connections) {
  const misconception = connections?.common_language_misconception || null;
  const syntaxPattern = connections?.syntax_pattern || "";
  const moveName = connections?.move_name || "";
  const listenFor = misconception?.misconception_pattern || "";
  const redirect = misconception?.teacher_redirect || "";

  const lookFors = [];
  if (syntaxPattern) lookFors.push(`Did the student produce the target structure: "${syntaxPattern}"?`);
  if (moveName) lookFors.push(`Did the student ${moveName.toLowerCase()}, not just state an answer?`);

  if (!listenFor && lookFors.length === 0) return null;
  return { listenFor, lookFors: lookFors.slice(0, 2), redirect };
}
