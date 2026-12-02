/**
 * Pack: transfer-test-triage. First-pass dispositions for the BCPSS activity queue.
 *
 * Applies the activity transfer test from docs/language-page/bcpss-review-protocol-and-maintenance-2026-11-30.md
 * to each of the 2,335 queue rows (4,242 relationship edges): could this activity move unchanged to a
 * different lesson? One request per activity, with every linked lesson (up to 10) shown, so the model
 * judges each edge and the whole. The output is labelled ai_triage and is never a human review.
 */
import { activityJson, loadContexts, MAX_LESSONS_SHOWN, readQueue } from "./load-context.mjs";

export const PACK = {
  name: "transfer-test-triage",
  workload: "W8",
  model: "sonnet-4-6",
  summary:
    "Transfer test on 2,335 BCPSS activities / 4,242 edges; ai_triage dispositions in queue CSV format",
};

export const DISPOSITIONS = [
  "lesson_specific_supported",
  "transferable_supplemental",
  "misaligned",
  "inaccurate_or_broken",
  "needs_revision",
  "insufficient_evidence",
];
export const RATING_KEYS = [
  "content_accuracy",
  "curriculum_alignment",
  "lesson_specificity",
  "academic_rigor",
  "language_development",
  "proficiency_differentiation",
  "instructional_sequence",
  "classroom_usability",
];

export const SYSTEM = `You are doing a first-pass, machine triage of a classroom activity for a human reviewer. You apply the activity transfer test:
Could this activity be moved unchanged to a different lesson without changing its prompt, examples, answer logic, feedback, or success criteria? If yes, it is transferable supplemental practice. If not, name the exact lesson-dependent feature and quote it.
Rules:
- Link existence, shared vocabulary and shared topic do NOT establish lesson alignment.
- Use "lesson_specific_supported" only when you can quote a feature of the activity that depends on that lesson's own objective, example or sentence, and say how it matches.
- Every claim needs a quote copied EXACTLY (same words) from the activity or lesson text you were given. If you cannot quote evidence, use "insufficient_evidence".
- Check the answer logic and facts for errors. Do not invent facts about the lesson that are not shown.
Dispositions: lesson_specific_supported, transferable_supplemental, misaligned, inaccurate_or_broken, needs_revision, insufficient_evidence.
Ratings (each "supported", "concern" or "insufficient_evidence"): ${RATING_KEYS.join(", ")}.
Reply with ONLY this JSON:
{"movable_unchanged":true|false,"transfer_test":"transferable"|"lesson_dependent"|"inconclusive","disposition":"<one of the six>","ratings":{"<rating>":"..."},"evidence":[{"claim":"...","quote":"exact words"}],"lesson_specific_features":[{"lesson_id":"...","feature":"...","quote":"exact words"}],"per_lesson":[{"lesson_id":"...","fits":"yes"|"partly"|"no","reason":"<=25 words"}],"needed_correction":"<= 30 words or empty","confidence":1-5}`;

export function promptFor(row, ctx) {
  const u = ctx.unit;
  const lines = [
    `Unit: ${u.id} | Grade ${u.grade} ${u.subject} | ${u.curriculum_name || ""} | Unit ${u.unit_number}: ${u.unit_title}`,
    ctx.essentialQuestion ? `Essential question: ${ctx.essentialQuestion}` : "",
    `Queue row: activity ${row.activityNumber}, kind ${row.kind}, domain ${row.domain}; relationship basis from the builder: ${row.relationshipBasis}`,
    "",
    "ACTIVITY (full source data):",
    activityJson(ctx.activity),
    "",
    `LINKED LESSON COMPANIONS (${ctx.lessons.length} shown${ctx.omittedLessons ? `, ${ctx.omittedLessons} more omitted` : ""}; these are draft standards-based companions, not publisher lessons):`,
    ...ctx.lessons.map((l) => JSON.stringify(l)),
  ];
  return lines.filter((x) => x !== "").join("\n");
}

export async function buildRequests({ root, limit, log = () => {} }) {
  const { rows } = readQueue(root);
  const contexts = await loadContexts();
  const picked = limit ? rows.slice(0, limit) : rows;
  const requests = [];
  let edges = 0;
  for (const row of picked) {
    const key = `${row.unitId}#${row.activityNumber}`;
    const ctx = contexts.get(key);
    if (!ctx)
      throw new Error(
        `queue row ${key} has no matching activity in the BCPSS data (queue is stale; regenerate it)`,
      );
    edges += ctx.lessons.length;
    const user = promptFor(row, ctx);
    requests.push({
      id: key,
      system: SYSTEM,
      user,
      maxTokens: 900,
      expectedOutputTokens: 450,
      temperature: 0.2,
      meta: { row, lessonIds: ctx.lessons.map((l) => l.id), sourceText: user },
    });
  }
  log(
    `transfer-test-triage: ${requests.length} activities, ${edges} edges shown (cap ${MAX_LESSONS_SHOWN} lessons each)`,
  );
  return requests;
}
