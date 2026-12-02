// Seeds the SAMPLE class (never a real class) with the data every section needs to show something real:
// planning targets, fictional classroom evidence, instructional cycles, reminders and one saved cycle plan.
// Deterministic for the same students and date. Called only in demo mode, and only until the teacher saves a
// change, so the sample always opens populated and a real class is never touched.
import { applyDemoEvidence } from "./evidence-demo.js";
import { addDays, asIso } from "./evidence.js";
import { buildPlan } from "./plan-builder.js";

export const DEMO_TARGETS = Object.freeze({ Listening: 4, Speaking: 4, Reading: 4.5, Writing: 4, Overall: 4.5 });

/** Returns a new state; the given one is not changed. */
export function seedDemoState(state, students, today) {
  if (state?.demoSeeded) return state;
  const t = asIso(today);
  const withEvidence = applyDemoEvidence(state || {}, students, today).state;
  const first = students[0]?.id;
  const next = {
    ...withEvidence,
    demoSeeded: true,
    targets: Object.keys(withEvidence.targets || {}).length ? withEvidence.targets : { ...DEMO_TARGETS },
    reminders: withEvidence.reminders?.length
      ? withEvidence.reminders
      : [
          { id: "demo-rm-1", studentId: first || null, dueDate: addDays(t, -2), kind: "reassess", text: "Reassess because/but/so writing after the cycle", done: false },
          { id: "demo-rm-2", studentId: null, dueDate: addDays(t, 7), kind: "review", text: "Four-week progress check for the writing group", done: false },
        ],
  };
  if (!Object.keys(next.plans2 || {}).length && students.length >= 3) {
    try {
      const plan = buildPlan({
        type: "two-week-cycle",
        students: students.slice(0, 4),
        focus: { domain: "Writing", klu: "Explain" },
        evidence: next.evidence,
        today,
        id: "demo-plan-1",
      });
      next.plans2 = { [plan.id]: { ...plan, status: "draft" } };
    } catch {
      /* the sample still works without a saved plan */
    }
  }
  return next;
}
