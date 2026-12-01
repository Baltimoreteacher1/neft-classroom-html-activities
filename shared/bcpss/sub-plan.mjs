// Sub Plan Mode (Part 2 Feature 3): a self-running, one-page substitute plan built from the unit's
// own real lesson_arc (the same phase/minute/activity data the Teacher Studio already computes),
// not invented timing. No language expertise is assumed of the substitute: every line is a literal
// script ("Say this:") rather than a teaching judgment call.
import registry from "../flags/registry.js";

export const SUB_PLAN_FLAG_KEY = "bcpss_sub_plan_mode";

export function subPlanEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === SUB_PLAN_FLAG_KEY)?.default === true;
}

/**
 * Build the sub plan's data from a unit detail object. Pure — no DOM, no fetch.
 * Derives minute-by-minute steps from `connections[0].lesson_arc` (real computed phases:
 * Launch/Build words/Talk it out/Read and write, each with real activity titles) rather than
 * inventing a schedule. Returns null when the unit has no lesson_arc or studio content yet.
 */
export function buildSubPlan(detail) {
  const arc = detail?.connections?.[0]?.lesson_arc;
  const studio = detail?.studio;
  if (!Array.isArray(arc) || !arc.length || !studio) return null;

  const frame = (studio.frames?.l3_4 || studio.frames?.l1_2 || [])[0] || "";
  const et = studio.exit_ticket || {};
  const vocab = (studio.vocab || []).slice(0, 3);

  const steps = arc.map((phase) => ({
    phase: phase.phase,
    minutes: phase.minutes,
    say: subPlanScript(phase, studio),
    activities: phase.activities || [],
  }));

  const answerKey = {
    prompt: et.prompt || studio.essential_question || "",
    model: studio.misconception?.redirect
      ? null
      : studio.mentor?.text || studio.exit_ticket?.model || "",
    rubric: et.rubric || null,
  };

  return {
    unit: detail.unit,
    question: studio.essential_question || "",
    frame,
    vocab,
    steps,
    totalMinutes: steps.reduce((n, s) => n + (Number(s.minutes) || 0), 0),
    answerKey,
    earlyFinish: `If a student finishes early, have them write one more sentence using the frame ${
      frame ? `"${frame}"` : "from today's lesson"
    } about a different example, or quiz a partner on today's words.`,
  };
}

/** A literal script line for each lesson_arc phase — no teaching judgment required. */
function subPlanScript(phase, studio) {
  const names = (phase.activities || []).slice(0, 2).join(" and ");
  if (phase.phase === "Launch")
    return `Say: "Today we are answering this question." Read the question aloud twice.${
      names ? ` Then start: ${names}.` : ""
    }`;
  if (phase.phase === "Build words")
    return `Show each word card. Say the word, have students repeat it once.${names ? ` Activity: ${names}.` : ""}`;
  if (phase.phase === "Talk it out")
    return `Put students in pairs. Say: "Take turns. Use the sentence on the card."${names ? ` Activity: ${names}.` : ""}`;
  return `Say: "Write your answer using the frame." Collect papers when done.${names ? ` Activity: ${names}.` : ""}`;
}
