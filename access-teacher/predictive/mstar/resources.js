// Verified resource catalogue for the MSTAR lab.
//
// Every entry points at a page that exists in this repository, with the grade, subject and purpose it is used
// for here. A test (tools/mstar-lab.test.mjs) checks each path resolves to a file, so a renamed page breaks a
// test instead of a teacher's plan. `purposes` and `demandIds` are how the plan engine picks a resource; when no
// entry matches, the plan builds an original activity from the demand catalogue instead of linking nowhere.
export const RESOURCES_VERSION = "2026-12-12.1";

export const RESOURCES = Object.freeze([
  {
    id: "mstar-practice-unit-tests",
    title: "MSTAR-style unit practice tests",
    url: "/mstar-practice/",
    kind: "student practice",
    subjects: ["math"],
    grades: [6, 7, 8],
    purposes: ["formative", "independent transfer", "test format"],
    demandIds: ["math-quantitative-relationships", "math-multistep-reasoning", "math-modeling-context"],
    why: "Two auto-graded forms per unit in MSTAR format, with hand-scored constructed responses.",
    note: "Teacher review of the written items is part of the task; the auto-score covers the selected-response items only.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "access-practice-lab",
    title: "ACCESS Practice Lab",
    url: "/access-practice-lab/",
    kind: "student practice",
    subjects: ["math", "ela", "science", "social"],
    grades: [6, 7, 8, 9, 10, 11, 12],
    purposes: ["language practice", "scaffolded rehearsal", "independent transfer"],
    demandIds: ["ela-inference", "ela-text-structure", "sci-data", "math-quantitative-relationships"],
    why: "Domain practice for listening, speaking, reading and writing that keeps grade-level content.",
    note: "Practice is not an official test and does not predict a score.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "studio-planner",
    title: "WIDA Data Studio: Instructional planner",
    url: "/access-teacher/predictive/?tab=planner",
    kind: "teacher planning",
    subjects: ["math", "ela", "science", "social"],
    grades: [6, 7, 8, 9, 10, 11, 12],
    purposes: ["planning", "language objectives"],
    demandIds: ["math-justification", "ela-evidence", "sci-cer", "soc-argument"],
    why: "The studio's planner already turns a level profile into language objectives and supports.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "studio-groups",
    title: "WIDA Data Studio: Flexible groups",
    url: "/access-teacher/predictive/?tab=groups",
    kind: "teacher planning",
    subjects: ["math", "ela", "science", "social"],
    grades: [6, 7, 8, 9, 10, 11, 12],
    purposes: ["grouping"],
    demandIds: [],
    why: "Groups by domain profile; the MSTAR lab adds its own shared-demand grouping.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "studio-reports",
    title: "WIDA Data Studio: Reports",
    url: "/access-teacher/predictive/?tab=reports",
    kind: "teacher records",
    subjects: ["math", "ela", "science", "social"],
    grades: [6, 7, 8, 9, 10, 11, 12],
    purposes: ["report", "family communication"],
    demandIds: [],
    why: "Existing report templates for conferences and records.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "studio-evidence",
    title: "WIDA Data Studio: Classroom evidence",
    url: "/access-teacher/predictive/?tab=evidence",
    kind: "teacher records",
    subjects: ["math", "ela", "science", "social"],
    grades: [6, 7, 8, 9, 10, 11, 12],
    purposes: ["formative", "progress monitoring"],
    demandIds: [],
    why: "Where the studio keeps classroom evidence beside the scores.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "mcap-review",
    title: "MCAP review",
    url: "/mcap-review/",
    kind: "student practice",
    subjects: ["math", "ela", "science", "social"],
    grades: [6, 7, 8],
    purposes: ["content review", "test format"],
    demandIds: ["math-multistep-reasoning", "math-representation", "ela-inference"],
    why: "Released-style review tasks aligned to grade-level content.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "math-data-studio",
    title: "Statistics Data Studio (Grade 6 statistics)",
    url: "/math/statistics/data-studio/",
    kind: "student activity",
    subjects: ["math"],
    grades: [6],
    purposes: ["content", "representation", "data interpretation"],
    demandIds: ["math-representation", "math-quantitative-relationships"],
    why: "Interactive data work that gives students graphs to read and describe.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "teacher-classroom-kit",
    title: "Today's lesson kit",
    url: "/access-teacher/classroom/",
    kind: "teacher planning",
    subjects: ["math", "ela", "science", "social"],
    grades: [6, 7, 8, 9, 10, 11, 12],
    purposes: ["planning", "scaffolds", "word cards"],
    demandIds: [],
    why: "Builds frames, word cards and a student link for one lesson.",
    verifiedOn: "2026-12-12",
  },
  {
    id: "bcpss-studio",
    title: "BCPSS Teacher Studio (Wit & Wisdom, Reveal Math, SABES, IQWST)",
    url: "/bcpss-teachers/",
    kind: "teacher planning",
    subjects: ["math", "ela", "science", "social"],
    grades: [6, 7, 8],
    purposes: ["curriculum alignment", "planning"],
    demandIds: ["ela-text-structure", "sci-cause-effect", "soc-source"],
    why: "District curriculum bridges by grade and unit, so a plan can name today's lesson.",
    verifiedOn: "2026-12-12",
  },
]);

/** Resources that fit a subject, grade and (optionally) one demand. */
export function resourcesFor({ subject, grade, demandId = null, purpose = null, limit = 3 } = {}) {
  const g = Number(grade);
  return RESOURCES.filter((r) => {
    if (subject && !r.subjects.includes(subject)) return false;
    if (Number.isFinite(g) && r.grades.length && !r.grades.includes(g)) return false;
    if (purpose && !r.purposes.includes(purpose)) return false;
    if (demandId && !r.demandIds.includes(demandId)) return false;
    return true;
  }).slice(0, limit);
}

export const resourceProblems = (list = RESOURCES) => {
  const problems = [];
  const ids = new Set();
  for (const r of list) {
    if (ids.has(r.id)) problems.push(`duplicate resource id ${r.id}`);
    ids.add(r.id);
    for (const k of ["id", "title", "url", "kind", "purposes", "why", "verifiedOn"])
      if (!r[k] || (Array.isArray(r[k]) && !r[k].length)) problems.push(`${r.id || "(no id)"} is missing ${k}`);
    if (r.url && !r.url.startsWith("/")) problems.push(`${r.id} must use a site path, not an external URL`);
    if (r.url && !/^\/[A-Za-z0-9\-._~!$&'()*+,;=:@/%?=+#]*$/.test(r.url)) problems.push(`${r.id} has an invalid path`);
  }
  return problems;
};
