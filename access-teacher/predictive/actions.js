// Teacher action center. A short, ranked list of next steps, each one tied to evidence the Studio actually
// holds and each one opening the student, evidence, plan or document that needs the teacher. Rules are
// deterministic and listed here; there is no scoring model and no generated text. An action is a suggestion
// about what to do next in the classroom or the file, never a judgment about a student.
import { glanceRow, needsAttention } from "./glance-model.js";
import { qualityReport } from "./quality.js";
import { recordsOf } from "./records.js";

export const ACTIONS_VERSION = "2026-12-01.1";

const DAY = 86_400_000;
const days = (from, to) => Math.round((to - from) / DAY);
const asTime = (iso) => new Date(`${iso}T12:00:00Z`).getTime();
const evidenceOf = (state, id) => (Array.isArray(state?.evidence?.[id]) ? state.evidence[id] : []);

const ACTION_KINDS = Object.freeze({
  "fix-data": { rank: 1, label: "Fix data" },
  "due-reminder": { rank: 2, label: "Due now" },
  "review-cycle": { rank: 3, label: "Review a cycle" },
  "new-attempt": { rank: 4, label: "Collect an independent attempt" },
  "compare-speaking": { rank: 5, label: "Compare classroom and ACCESS" },
  "collect-evidence": { rank: 6, label: "Collect evidence" },
  "look-at-profile": { rank: 7, label: "Look at the profile" },
});

/**
 * @param {{students: object[], state: object, today: Date}} ctx
 * @returns {{id:string, kind:string, label:string, studentId:string|null, text:string, why:string, tab:string, sub?:object}[]}
 */
export function actionsFor({ students, state = {}, today = new Date() }) {
  const out = [];
  const todayT = today.getTime();
  const add = (kind, a) =>
    out.push({
      kind,
      label: ACTION_KINDS[kind].label,
      studentId: null,
      ...a,
      id: `${kind}:${a.studentId || a.key || out.length}`,
    });

  // 1. Data the Studio cannot use until it is fixed (grade missing, duplicate years, implausible values).
  const quality = qualityReport(students, { today });
  const byStudent = new Map();
  // "jump", "stale" and "cross-reset" findings are explanations shown elsewhere, not errors to fix.
  const FIXABLE = new Set(["missing", "implausible", "duplicate"]);
  for (const f of quality.findings || [])
    if (FIXABLE.has(f.kind) && !byStudent.has(f.studentId)) byStudent.set(f.studentId, f);
  for (const f of byStudent.values())
    add("fix-data", {
      studentId: f.studentId,
      text: `Check ${f.student}'s imported results`,
      why: f.detail,
      tab: "data",
    });

  // 2. Reminders and cycles the teacher set.
  for (const r of state.reminders || []) {
    if (r.done || !r.dueDate || asTime(r.dueDate) > todayT) continue;
    const st = students.find((s) => s.id === r.studentId);
    add("due-reminder", {
      key: r.id,
      studentId: st?.id || null,
      text: r.text || (r.kind === "reassess" ? "Reassess after the cycle" : "Review progress"),
      why: `Due ${r.dueDate}${st ? ` for ${st.name}` : ""}.`,
      tab: r.groupId ? "groups" : "evidence",
      sub: { evidence: "reminders" },
    });
  }
  for (const c of Object.values(state.cycles || {})) {
    if (!c.reviewDate || c.status === "reviewed") continue;
    const left = days(todayT, asTime(c.reviewDate));
    if (left > 7) continue;
    add("review-cycle", {
      key: c.id,
      text:
        left < 0
          ? `Review the cycle "${c.label}" (${-left} days past its review date)`
          : `Prepare the review for "${c.label}" on ${c.reviewDate}`,
      why: `${(c.studentIds || []).length} student${(c.studentIds || []).length === 1 ? "" : "s"} · focus: ${c.focus?.domain || "not set"}.`,
      tab: "plans",
    });
  }

  for (const st of students) {
    const ev = evidenceOf(state, st.id).filter((e) => e.date);
    const recs = recordsOf(st).filter(
      (r) => r.assessmentType === "ACCESS" || r.assessmentType === "KINDERGARTEN_ACCESS",
    );
    const latest = recs.at(-1);
    // 3. A revised attempt exists but no later independent attempt: the feedback cycle is open.
    for (const e of ev.filter((x) => x.attempt === "revised")) {
      const later = ev.some(
        (x) =>
          x.attempt === "independent" &&
          x.date > e.date &&
          (x.objectiveId || null) === (e.objectiveId || null),
      );
      if (!later)
        add("new-attempt", {
          key: `${st.id}:${e.objectiveId || e.id}`,
          studentId: st.id,
          text: `Collect a new independent attempt from ${st.name}`,
          why: `${e.domain} work was revised on ${e.date}. The cycle is finished when the student tries again without support.`,
          tab: "evidence",
        });
    }
    // 4. Classroom speaking evidence alongside the latest ACCESS Speaking level.
    const speaking = ev.filter((e) => e.domain === "Speaking");
    const accessSpeaking = latest?.domains?.Speaking?.level;
    if (speaking.length && accessSpeaking != null)
      add("compare-speaking", {
        studentId: st.id,
        text: `Compare ${st.name}'s classroom speaking with ACCESS Speaking`,
        why: `${speaking.length} classroom observation${speaking.length === 1 ? "" : "s"} and an ACCESS Speaking level of ${accessSpeaking.toFixed(1)}. Classroom indicators and ACCESS are different measures; look for where they agree and differ.`,
        tab: "students",
      });
    // 5. No classroom evidence in the last 30 days for a student who has an ACCESS result.
    if (latest) {
      const lastDate = ev.map((e) => asTime(e.date)).sort((a, b) => b - a)[0];
      const gap = lastDate ? days(lastDate, todayT) : null;
      if (gap == null || gap > 30)
        add("collect-evidence", {
          studentId: st.id,
          text: `Collect a writing or speaking sample from ${st.name}`,
          why:
            gap == null
              ? "No classroom evidence is on file yet. Scores alone say little about what to teach next."
              : `The last classroom evidence was ${gap} days ago.`,
          tab: "evidence",
        });
    }
  }

  // 6. Students whose latest results deserve a closer look (the existing glance rules, unchanged).
  const rows = students.map((st) => glanceRow(st, today)).filter(Boolean);
  for (const row of needsAttention(rows, 5))
    add("look-at-profile", {
      studentId: row.st.id,
      text: `Look at ${row.st.name}'s profile`,
      why:
        row.reasons
          .filter((r) => r.w >= 1.5)
          .map((r) => r.text)
          .join(" ") || "Recent results changed.",
      tab: "students",
    });

  return out.sort((a, b) => ACTION_KINDS[a.kind].rank - ACTION_KINDS[b.kind].rank);
}

/** Honest statements about what the current data cannot support, for the Overview. */
export function limitationsFor({ students }) {
  const notes = [];
  const recs = students.flatMap((s) => recordsOf(s));
  if (!recs.length) return ["No scores are loaded yet."];
  const noGrade = students.filter((s) => recordsOf(s).some((r) => r.grade == null)).length;
  if (noGrade)
    notes.push(
      `${noGrade} student${noGrade === 1 ? " is" : "s are"} missing a tested grade on at least one result. WIDA levels are grade-specific, so levels are not compared for them.`,
    );
  const resetOnly = students.filter(
    (s) => recordsOf(s).filter((r) => r.assessmentType === "ACCESS").length === 1,
  ).length;
  if (resetOnly)
    notes.push(
      `${resetOnly} student${resetOnly === 1 ? " has" : "s have"} one ACCESS result. Growth needs a second result on the same scale.`,
    );
  notes.push(
    "Forecasts appear only when a model passes testing on held-out students. None is shown otherwise.",
  );
  return notes;
}
