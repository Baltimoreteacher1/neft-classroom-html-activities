// Fabricated, fictional demo evidence (pure, no DOM). Used only in demo mode when the teacher asks for it.
import { addDays, asIso } from "./evidence.js";
import { rubricById } from "./evidence-rubrics.js";
import { mulberry32 } from "./evidence-stats.js";

// ---------- fabricated demo evidence ----------
const DEMO_NOTES = [
  "Used 'because' twice without a prompt.",
  "Needed the word bank for two key terms.",
  "Partner could retell the idea after rehearsal.",
  "Found the sentence that answers the question.",
  "Built on a partner's idea with a reason.",
  "Caught the dates and places, missed the order.",
  "Rewrote the second sentence after feedback.",
  "Started right away with no reminder.",
];
const DEMO_PLAN = [
  ["write-because-but-so", "Writing", 0],
  ["speak-oral-rehearsal", "Speaking", 1],
  ["read-text-evidence", "Reading", 2],
  ["listen-key-details", "Listening", 3],
  ["discuss-build-on-ideas", "Speaking", 4],
];
const hashStr = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/**
 * Fabricated, fictional evidence for demo mode only. Deterministic for the same students and date. Returns
 * { evidence, cycles } (cycles cover all given students). Notes never contain names.
 */
export function demoEvidence(students, today) {
  const t = asIso(today);
  const rand = mulberry32(hashStr(`${t}|${(students || []).map((s) => s.id).join(",")}`));
  const cyc = [
    {
      id: "demo-cycle-1",
      label: "Cycle 1: because, but, so",
      startDate: addDays(t, -56),
      reviewDate: addDays(t, -42),
      status: "reviewed",
    },
    {
      id: "demo-cycle-2",
      label: "Cycle 2: explain with evidence",
      startDate: addDays(t, -14),
      reviewDate: addDays(t, 1),
      status: "active",
    },
  ].map((c) => ({
    ...c,
    studentIds: (students || []).map((s) => s.id),
    focus: { domain: "Writing", klu: "Explain" },
  }));
  const cycleAt = (d) => cyc.find((c) => c.startDate <= d && d <= c.reviewDate)?.id || null;
  const clamp = (n) => Math.max(1, Math.min(4, Math.round(n)));
  const evidence = {};
  (students || []).forEach((s, i) => {
    const ability = 1.5 + rand() * 1.3;
    const growth = 0.03 + rand() * 0.05;
    const skipSpeaking = i % 5 === 3;
    const list = [];
    const push = (rid, domain, week, attemptIdx) => {
      const rb = rubricById(rid);
      const date = addDays(t, -Math.round(week * 7));
      const scores = {};
      rb.criteria.forEach((c) => {
        if (rand() > 0.9) return;
        scores[c.id] = clamp(ability + growth * (12 - week) + (rand() - 0.5) * 1.4);
      });
      if (!Object.keys(scores).length) scores[rb.criteria[0].id] = clamp(ability);
      const attempt = [null, "first", "revised", "independent"][attemptIdx % 4];
      list.push({
        id: `demo-ev-${s.id}-${list.length + 1}`,
        date,
        domain,
        kind: rb.kind,
        rubric: { id: rid, scores },
        note: rand() > 0.55 ? DEMO_NOTES[Math.floor(rand() * DEMO_NOTES.length)] : "",
        objectiveId: attempt ? "demo-obj-explain" : null,
        cycleId: cycleAt(date),
        attempt,
        supportLevel:
          attempt === "independent"
            ? "none"
            : attempt
              ? ["high", "some"][Math.floor(rand() * 2)]
              : null,
        sourceNote: "Sample evidence (fictional)",
      });
    };
    for (let w = 11; w >= 0.5; w -= 1) push("write-because-but-so", "Writing", w, Math.round(w));
    for (const [rid, domain, k] of DEMO_PLAN.slice(1)) {
      if (skipSpeaking && domain === "Speaking") continue;
      push(rid, domain, 1 + ((i + k * 2) % 9), 0);
    }
    evidence[s.id] = list;
  });
  return { evidence, cycles: Object.fromEntries(cyc.map((c) => [c.id, c])) };
}

/** State with fictional evidence added for students that have none (and the demo cycles if absent). */
export function applyDemoEvidence(state, students, today) {
  const demo = demoEvidence(students, today);
  const evidence = { ...(state?.evidence || {}) };
  let added = 0;
  for (const s of students || [])
    if (!(evidence[s.id] || []).length) {
      evidence[s.id] = demo.evidence[s.id];
      added++;
    }
  return {
    state: { ...state, evidence, cycles: { ...demo.cycles, ...(state?.cycles || {}) } },
    added,
  };
}
