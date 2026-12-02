// Flexible groups, the ACCESS-roster language supports and the timed agenda for the Class data Planning Studio (no DOM).
// Ported from the original Data Studio "Planning Studio"; wording and thresholds are kept. Language supports are
// worded as what to pre-plan for the TASK and are counted per level range, never attached to a child by name.
import { buildGroups, clamp, finite, mean, nameKey, toNumber } from "./cd-core.js";

export const ACCESS_OVERALL = "ACCESS overall level";

// ---------- groups ----------
const group = (name, kind, students, focus, teacherMove, task, check, support) => ({
  name,
  kind,
  students,
  avg: mean(students.map((s) => s.avg)),
  focus,
  teacherMove,
  task,
  check,
  support,
});

function mixedGroups(summaries, focus) {
  const buckets = [[], [], [], []];
  [...summaries].sort((a, b) => b.avg - a.avg).forEach((s, i) => buckets[i % 4].push(s));
  return buckets
    .filter((g) => g.length)
    .map((g, i) =>
      group(
        `Mixed Team ${i + 1}`,
        "blue",
        g,
        `Collaborative practice on ${focus}`,
        "Assign roles: Reader, Strategy Captain, Evidence Checker, Reporter. Require every student to explain one step.",
        "Complete one shared problem, then create one similar problem with a worked solution.",
        "Each student writes one sentence explaining the strategy.",
        "Use vocabulary cards and sentence frames so language demand does not block the math.",
      ),
    );
}

function peerGroups(base, focus) {
  const lows = [...base.urgent, ...base.strategic];
  const highs = [...base.extension, ...base.monitor].sort((a, b) => b.avg - a.avg);
  return lows.map((s, i) =>
    group(
      `Peer Support Pair ${i + 1}`,
      "teal",
      [s, highs[i % Math.max(1, highs.length)]].filter(Boolean),
      focus,
      "Give the stronger student a coaching script: ask questions, do not tell answers.",
      "Partner A explains the first step; Partner B checks evidence and asks one why question.",
      "Both students complete the final check independently.",
      "Post talk moves: ‘I noticed…’, ‘Can you explain…?’, ‘The first step is… because…’",
    ),
  );
}

function tieredGroups(purpose, base, summaries, focus, target) {
  const ext = `Extend ${focus}`;
  if (purpose === "extension")
    return [
      group(
        "Precision Reteach",
        "red",
        [...base.urgent, ...base.strategic],
        focus,
        "Model the misconception, then have students repair an incorrect solution.",
        "Guided practice with immediate feedback and one explain-your-thinking item.",
        "One targeted exit-ticket item on the priority standard.",
        "Provide visuals, word bank, and a first-step sentence frame.",
      ),
      group(
        "Grade-Level Application",
        "blue",
        base.monitor,
        focus,
        "Give grade-level practice with a required explanation, not just an answer.",
        "Solve independently, compare methods, and revise explanations.",
        "Collect one written explanation for accuracy and vocabulary.",
        "Offer optional sentence kernels for explanations.",
      ),
      group(
        "Extension Studio",
        "green",
        base.extension,
        ext,
        "Use challenge, error analysis, or student-created examples.",
        "Create a harder version of the problem and an answer key.",
        "Students defend why their problem matches the standard.",
        "Push academic vocabulary and precision.",
      ),
    ];
  if (purpose === "intervention") {
    const low = [...summaries].sort((a, b) => a.avg - b.avg);
    return [
      group(
        "Intervention First",
        "red",
        low.filter((s) => s.avg < target || s.growth < 0),
        focus,
        "Start with prerequisite language and one modeled example; do not begin with independent practice.",
        "Teacher table: I do → We do → You do one item with feedback.",
        "Ask students to identify the first step and explain why.",
        "Use visual model, vocabulary preview, reduced language load, and frequent checks.",
      ),
      group(
        "Watch List",
        "gold",
        low.filter((s) => s.avg >= target && s.avg < target + 10),
        focus,
        "Use guided practice and targeted feedback before students work alone.",
        "Two scaffolded problems with a partner check.",
        "One individual check before release.",
        "Keep sentence frames available but fade them as students gain confidence.",
      ),
      group(
        "Independent / Extension",
        "green",
        low.filter((s) => s.avg >= target + 10),
        focus,
        "Keep students on grade-level work with an extension option.",
        "Independent practice plus error analysis.",
        "One written explanation or peer teach-back.",
        "Require precise math vocabulary.",
      ),
    ];
  }
  if (purpose === "testprep")
    return [
      group(
        "Must-Fix Standard",
        "red",
        base.urgent,
        focus,
        "Short reteach on the highest-risk tested skill.",
        "One released-style problem with annotation and answer-choice elimination.",
        "Students explain why two wrong answers are wrong.",
        "Preteach vocabulary and underline command words.",
      ),
      group(
        "Almost There",
        "gold",
        base.strategic,
        focus,
        "Focus on accuracy, units, and avoiding common traps.",
        "Two mixed-review problems with immediate feedback.",
        "Error analysis: find and fix one mistake.",
        "Use a checklist for steps and labels.",
      ),
      group(
        "On Track Review",
        "blue",
        base.monitor,
        focus,
        "Maintain fluency and written reasoning.",
        "Timed-but-calm practice set with explanation item.",
        "Students score their confidence and revise one answer.",
        "Offer optional vocabulary support.",
      ),
      group(
        "Challenge Review",
        "green",
        base.extension,
        `Advanced application of ${focus}`,
        "Use multi-step or constructed-response problems.",
        "Create a test-prep hint card for classmates.",
        "Peer review for precision.",
        "Require formal academic vocabulary.",
      ),
    ];
  return [
    group(
      "Intensive Reteach",
      "red",
      base.urgent,
      focus,
      "Use direct modeling with visuals, vocabulary, and immediate teacher feedback.",
      "One worked example, one guided problem, one independent check.",
      "Ask: ‘What is the first step, and how do you know?’",
      "Add a visual model, vocabulary bank, sentence frame, and chunked steps.",
    ),
    group(
      "Guided Practice",
      "gold",
      base.strategic,
      focus,
      "Use scaffolded practice and catch misconceptions before independent work.",
      "Two guided items with partner talk and teacher feedback.",
      "Students complete one similar item independently.",
      "Use sentence starters and a worked-example reference.",
    ),
    group(
      "Monitor / Grade-Level",
      "blue",
      base.monitor,
      focus,
      "Keep students on grade-level tasks while checking precision.",
      "Independent practice with a required written explanation.",
      "Collect one explanation and one computation check.",
      "Offer vocabulary supports as optional tools.",
    ),
    group(
      "Extension",
      "green",
      base.extension,
      ext,
      "Push reasoning, error analysis, and student-created examples.",
      "Create a challenge problem, solve it, and explain the strategy.",
      "Students defend why their answer is reasonable.",
      "Require precise academic language and multiple representations.",
    ),
  ];
}

// ---------- language supports (from the ACCESS roster, worded for the task, never for the child) ----------
export const LANGUAGE_BANDS = [
  {
    id: "levels-1-2",
    max: 3,
    label: "ACCESS levels 1.0 to 2.9",
    line: "Pre-plan a labeled diagram or picture, a word bank (with home-language words where you have them), and a sentence frame for the first step. Let students point, draw or rehearse with a partner before they explain.",
  },
  {
    id: "levels-3-4",
    max: 5,
    label: "ACCESS levels 3.0 to 4.9",
    line: "Give sentence frames for explaining the strategy, keep the key math words visible, and let students say their explanation to a partner before they write it.",
  },
  {
    id: "levels-5-6",
    max: Number.POSITIVE_INFINITY,
    label: "ACCESS levels 5.0 and up",
    line: "Ask for precise math vocabulary and complete sentences in the written explanation; keep the word bank available on request.",
  },
];

export function accessLevel(student, byName) {
  const name = student.student || student.name || student;
  const v = toNumber(byName?.get(nameKey(name))?.[ACCESS_OVERALL]);
  return finite(v) ? v : null;
}

/** One entry per language band present among the students: how many, and the task support to pre-plan. */
export function languageBands(students, byName) {
  if (!byName) return [];
  const counts = new Map();
  for (const s of students) {
    const lv = accessLevel(s, byName);
    if (lv === null) continue;
    const band = LANGUAGE_BANDS.find((b) => lv < b.max);
    counts.set(band.id, (counts.get(band.id) || 0) + 1);
  }
  return LANGUAGE_BANDS.filter((b) => counts.has(b.id)).map((b) => ({
    id: b.id,
    label: b.label,
    line: b.line,
    count: counts.get(b.id),
  }));
}

export function buildPlanningGroups(
  summaries,
  priorities,
  target,
  purpose = "reteach",
  language = null,
) {
  const focus = priorities[0]?.standard || "the priority skill";
  const base = buildGroups(summaries, target);
  const groups =
    purpose === "mixed"
      ? mixedGroups(summaries, focus)
      : purpose === "peer"
        ? peerGroups(base, focus)
        : tieredGroups(purpose, base, summaries, focus, target).filter((g) => g.students.length);
  return groups.map((g) => ({ ...g, language: languageBands(g.students, language) }));
}

export function buildAgenda(priorities, groups, minutes = 45) {
  const focus = priorities[0]?.standard || "priority skill";
  const m = clamp(minutes, 15, 120);
  const intro = Math.max(4, Math.round(m * 0.12));
  const model = Math.max(7, Math.round(m * 0.22));
  const groupsTime = Math.max(12, Math.round(m * 0.38));
  const share = Math.max(4, Math.round(m * 0.12));
  const exit = Math.max(5, m - intro - model - groupsTime - share);
  return [
    [
      `${intro} min`,
      "Launch + goal",
      `Name the focus: ${focus}. Students preview vocabulary and explain what the task is asking.`,
    ],
    [
      `${model} min`,
      "Model the high-leverage move",
      "Teacher models one example and pauses for students to identify the first step, representation, or formula.",
    ],
    [
      `${groupsTime} min`,
      "Flexible group work",
      `${groups.length} group(s) work on differentiated tasks while the teacher starts with the highest-need group.`,
    ],
    [
      `${share} min`,
      "Compare strategies",
      "Students share one strategy, misconception fix, or sentence using academic vocabulary.",
    ],
    [
      `${exit} min`,
      "Exit evidence",
      "Students complete a short check that can be uploaded back into the Class data page.",
    ],
  ];
}

