// Maryland state assessment registry for the MSTAR Predictions & Planning Lab.
//
// One entry per grade/course assessment, with the school years it is administered in. The registry answers the
// only question the lab may never guess: WHICH state assessment applies to this student, this subject and this
// school year. It also states what is known about each assessment's scoring (performance levels, cut scores,
// blueprint) and where that knowledge stops.
//
// Provenance (read 2026-12-12; URLs in sources.js):
//  - MSDE, "Maryland System of Testing Academic Readiness (MSTAR) Transition", September 2026: MSTAR begins in
//    2026-27 with grades 3-8 ELA/L and mathematics. Science 5 & 8, Social Studies 8, Grade 10 ELA/L, Life
//    Science and American Government move in 2027-28. Algebra I/II and Geometry are "sunsetting courses and
//    tests, replaced with MSTAR Integrated Math Assessments", with no end date published.
//  - MSDE, "State MCAP Scores Reach Five-Year High…", 2026-07-28: 2025-26 was the fifth and final full MCAP
//    administration; MSTAR starts with grades 3-8 in 2026-27, first administration spring 2027.
//  - MSDE MSTAR blueprints, September/October 2026: Grades 3-8 Mathematics and Grades 3, 4-5, 6-7, 8 & 10 ELA/L.
//  - MSDE MCAP High-Level Blueprints: Algebra I, Geometry, Algebra II, and ELA Grade 10 (for 2026-27).
//
// Nothing here predicts a score. No MSTAR cut scores, scale, or performance-level names are published, so the
// registry marks them unknown and the lab refuses to convert a score into a level or a probability.
export const REGISTRY_VERSION = "2026-12-12.2";

export const SUBJECTS = Object.freeze({
  math: { label: "Mathematics", short: "Math", widaStandard: "WIDA ELD Standard 3: Language for Mathematics" },
  ela: { label: "English Language Arts", short: "ELA", widaStandard: "WIDA ELD Standard 2: Language for Language Arts" },
  science: { label: "Science", short: "Science", widaStandard: "WIDA ELD Standard 4: Language for Science" },
  social: { label: "Social Studies", short: "Social Studies", widaStandard: "WIDA ELD Standard 5: Language for Social Studies" },
});

/** "2026-27" -> 2026. A school year string is the school year the fall semester starts. */
export const yearStart = (year) => Number(String(year).slice(0, 4));
/** The school year a date falls in: July 1 to June 30. */
export function schoolYearOf(date = new Date()) {
  const y = date.getFullYear();
  return date.getMonth() >= 6 ? `${y}-${String((y + 1) % 100).padStart(2, "0")}` : `${y - 1}-${String(y % 100).padStart(2, "0")}`;
}
export const nextYear = (year) => {
  const y = yearStart(year) + 1;
  return `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
};
export const prevYear = (year) => {
  const y = yearStart(year) - 1;
  return `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
};

/** The phase-in schedule, exactly as MSDE published it (one place; every entry below points here). */
export const MSTAR_PHASES = Object.freeze([
  { from: "2026-27", scope: ["Grades 3-8 ELA/L", "Grades 3-8 Mathematics"], note: "First MSTAR administration, spring 2027." },
  { from: "2027-28", scope: ["Grade 10 ELA/L", "Science grades 5 and 8", "Life Science", "Social Studies grade 8", "American Government"], note: "Second phase." },
  { from: null, scope: ["MSTAR Integrated Mathematics (Algebra I and II)"], note: "Anticipated; MSDE has not published a start year or an end date for the MCAP Algebra I, Geometry and Algebra II tests." },
]);

const NO_MSTAR_LEVELS = {
  known: false,
  reason:
    "MSDE sets MSTAR performance levels at a standard setting that follows the first administration. No MSTAR cut scores, level names or scale range are published, so the lab never converts an MSTAR score into a level or a probability.",
};

const MCAP_LEVELS = {
  known: true,
  names: ["Does Not Meet Expectations", "Partially Meets Expectations", "Meets Expectations", "Exceeds Expectations"],
  cutTableLoaded: false,
  reason:
    "MCAP reports four performance levels. The lab does not hold MCAP cut tables, so it reads the level and scale score you enter and never recomputes them.",
};

const MSTAR_MATH_BLUEPRINTS = {
  3: {
    version: "2026-09-09",
    source: "msde-mstar-math-g3",
    content: 56,
    reasoning: 22,
    modeling: 22,
    points: 32,
    items: "34-36",
    minutes: 120,
    notes: [
      "Content 18 points (3.NOS 28-34%, 3.AT 9-13%, 3.GR 3-9%, 3.DS 3-9%), Reasoning 7 points, Modeling 7 points.",
      "Reasoning and Modeling each contain one 3-point constructed response.",
    ],
  },
  4: {
    version: "2026-09-09",
    source: "msde-mstar-math-g4",
    content: 56,
    reasoning: 22,
    modeling: 22,
    points: 32,
    items: "34-36",
    minutes: 120,
    notes: [
      "Content 18 points (4.NOS 28-32%, 4.AT 9-16%, 4.GR 6-10%, 4.DS 3-9%), Reasoning 7 points, Modeling 7 points.",
      "Reasoning and Modeling each contain one 3-point constructed response.",
    ],
  },
  5: {
    version: "2026-09-09",
    source: "msde-mstar-math-g5",
    content: 56,
    reasoning: 22,
    modeling: 22,
    points: 32,
    items: "34-36",
    minutes: 120,
    notes: [
      "Content 18 points (5.NOS 31-38%, 5.AT 9-13%, 5.GR 6-10%, 5.DS 3-9%), Reasoning 7 points, Modeling 7 points.",
      "Reasoning and Modeling each contain one 3-point constructed response.",
    ],
  },
  6: {
    version: "2026-09-09",
    source: "msde-mstar-math-g6",
    content: 52,
    reasoning: 24,
    modeling: 24,
    points: 34,
    items: "29-30",
    minutes: 120,
    notes: [
      "Content 18 points (6.NOS 8-15%, 6.AT 24-29%, 6.GR 3-9%, 6.DS 6-12%), Reasoning 8 points, Modeling 8 points.",
      "Reasoning and Modeling each hold one 3-point and one 4-point constructed response (14 of 34 points).",
    ],
  },
  7: {
    version: "2026-09-09",
    source: "msde-mstar-math-g7",
    content: 52,
    reasoning: 24,
    modeling: 24,
    points: 34,
    items: "29-30",
    minutes: 120,
    notes: [
      "Content 18 points (7.NOS 3-9%, 7.AT 23-30%, 7.GR 6-12%, 7.DS 9-12%), Reasoning 8 points, Modeling 8 points.",
      "Reasoning and Modeling each hold one 3-point and one 4-point constructed response (14 of 34 points).",
    ],
  },
  8: {
    version: "2026-09-09",
    source: "msde-mstar-math-g8",
    content: 52,
    reasoning: 24,
    modeling: 24,
    points: 34,
    items: "29-30",
    minutes: 120,
    notes: [
      "Content 18 points (8.NOS 3-9%, 8.AT 30-36%, 8.GR 6-9%, 8.DS 6-12%), Reasoning 8 points, Modeling 8 points.",
      "Reasoning and Modeling each hold one 3-point and one 4-point constructed response (14 of 34 points).",
    ],
  },
};

const MSTAR_ELA_BLUEPRINTS = {
  3: {
    version: "2026-09-09",
    source: "msde-mstar-ela-g3",
    reading: 83,
    writing: 17,
    points: 41,
    items: "35-51",
    minutes: 210,
    notes: ["Reading 34 points (RI, RL and RF.3 13-15%); Writing 7 points across W.1, W.2, W.3."],
  },
  4: {
    version: "2026-09-09",
    source: "msde-mstar-ela-g4-5",
    reading: 83,
    writing: 17,
    points: 41,
    items: "34-48",
    minutes: 210,
    notes: ["Reading 34 points (RI and RL balanced); Writing 7 points across W.1, W.2, W.3."],
  },
  5: {
    version: "2026-09-09",
    source: "msde-mstar-ela-g4-5",
    reading: 83,
    writing: 17,
    points: 41,
    items: "34-48",
    minutes: 210,
    notes: ["Reading 34 points (RI and RL balanced); Writing 7 points across W.1, W.2, W.3."],
  },
  6: {
    version: "2026-09-09",
    source: "msde-mstar-ela-g6-7",
    reading: 83,
    writing: 17,
    points: 41,
    items: "33-47",
    minutes: 210,
    notes: ["Reading 34 points (RI 22-27%, 12-17%, 4-8%; RL 17-24%, 9-15%, 2-5%); Writing 7 points across W.1, W.2, W.3."],
  },
  7: {
    version: "2026-09-09",
    source: "msde-mstar-ela-g6-7",
    reading: 83,
    writing: 17,
    points: 41,
    items: "33-47",
    minutes: 210,
    notes: ["Reading 34 points (RI 22-27%, 12-17%, 4-8%; RL 17-24%, 9-15%, 2-5%); Writing 7 points across W.1, W.2, W.3."],
  },
  8: {
    version: "2026-10-23",
    source: "msde-mstar-ela-8-10",
    reading: 83,
    writing: 17,
    points: 41,
    items: "34-46",
    minutes: 210,
    notes: ["Reading 34 points; Writing 7 points across W.1 and W.2 only (Narrative W.3 is not assessed)."],
  },
  10: {
    version: "2026-10-23",
    source: "msde-mstar-ela-8-10",
    reading: 83,
    writing: 17,
    points: 41,
    items: "34-46",
    minutes: 210,
    notes: ["Reading 34 points; Writing 7 points across W.1 and W.2 only (Narrative W.3 is not assessed)."],
  },
};

const MCAP_HS_MATH_BLUEPRINTS = {
  "algebra-1": {
    version: "2022-09-01",
    source: "msde-mcap-math-hs",
    content: 50,
    reasoning: 25,
    modeling: 25,
    points: 48,
    items: "36",
    minutes: null,
    notes: ["24 Content 1-pt items (N 1, A 12, F 9, S 2), 6 Reasoning items (12 pts), 6 Modeling items (12 pts)."],
  },
  geometry: {
    version: "2022-09-01",
    source: "msde-mcap-math-hs",
    content: 49,
    reasoning: 25.5,
    modeling: 25.5,
    points: 47,
    items: "35",
    minutes: null,
    notes: ["23 Content 1-pt items (G.CO 7, G.SRT 8, G.C 3, G.PE 3, G.GMD 1, G.MG 1), 12 Reasoning pts, 12 Modeling pts."],
  },
  "algebra-2": {
    version: "2022-09-01",
    source: "msde-mcap-math-hs",
    content: 49,
    reasoning: 25.5,
    modeling: 25.5,
    points: 47,
    items: "35",
    minutes: null,
    notes: ["23 Content 1-pt items (N 3, A 8, F 11, S 1), 12 Reasoning pts, 12 Modeling pts."],
  },
};

/**
 * One entry per assessment. `years` holds the school years the assessment is administered in:
 * { from, to } where `to: null` means "still scheduled". `pending: true` means MSDE announced the assessment
 * but published no start year.
 */
export const ASSESSMENT_REGISTRY = Object.freeze([
  // ---- Grades 3-8 mathematics: MCAP through 2025-26, MSTAR from 2026-27 --------------------------------
  ...[3, 4, 5, 6, 7, 8].map((g) => ({
    id: `mcap-math-${g}`,
    family: "MCAP",
    subject: "math",
    grade: g,
    label: `MCAP Mathematics, Grade ${g}`,
    short: `MCAP Math ${g}`,
    years: { from: null, to: "2025-26" },
    levels: MCAP_LEVELS,
    blueprint: null,
    demandGrade: g,
    sources: ["msde-math-assessment"],
  })),
  ...[3, 4, 5, 6, 7, 8].map((g) => ({
    id: `mstar-math-${g}`,
    family: "MSTAR",
    subject: "math",
    grade: g,
    label: `MSTAR Mathematics, Grade ${g}`,
    short: `MSTAR Math ${g}`,
    years: { from: "2026-27", to: null },
    levels: NO_MSTAR_LEVELS,
    blueprint: MSTAR_MATH_BLUEPRINTS[g],
    demandGrade: g,
    sources: ["msde-mstar-transition", MSTAR_MATH_BLUEPRINTS[g].source],
  })),

  // ---- Grades 3-8 ELA/L --------------------------------------------------------------------------------
  ...[3, 4, 5, 6, 7, 8].map((g) => ({
    id: `mcap-ela-${g}`,
    family: "MCAP",
    subject: "ela",
    grade: g,
    label: `MCAP English Language Arts, Grade ${g}`,
    short: `MCAP ELA ${g}`,
    years: { from: null, to: "2025-26" },
    levels: MCAP_LEVELS,
    blueprint: null,
    demandGrade: g,
    sources: ["msde-ela-assessment"],
  })),
  ...[3, 4, 5, 6, 7, 8].map((g) => ({
    id: `mstar-ela-${g}`,
    family: "MSTAR",
    subject: "ela",
    grade: g,
    label: `MSTAR English Language Arts/Literacy, Grade ${g}`,
    short: `MSTAR ELA ${g}`,
    years: { from: "2026-27", to: null },
    levels: NO_MSTAR_LEVELS,
    blueprint: MSTAR_ELA_BLUEPRINTS[g],
    demandGrade: g,
    sources: ["msde-mstar-transition", MSTAR_ELA_BLUEPRINTS[g].source],
  })),

  // ---- Science (grades 5 and 8): MCAP through 2026-27, MSTAR from 2027-28 ------------------------------
  ...[5, 8].map((g) => ({
    id: `mcap-science-${g}`,
    family: "MCAP",
    subject: "science",
    grade: g,
    label: `MCAP Science, Grade ${g}`,
    short: `MCAP Science ${g}`,
    years: { from: null, to: "2026-27" },
    levels: MCAP_LEVELS,
    blueprint: null,
    demandGrade: g,
    sources: ["msde-state-assessments", "msde-mstar-transition"],
  })),
  ...[5, 8].map((g) => ({
    id: `mstar-science-${g}`,
    family: "MSTAR",
    subject: "science",
    grade: g,
    label: `MSTAR Science, Grade ${g}`,
    short: `MSTAR Science ${g}`,
    years: { from: "2027-28", to: null },
    levels: NO_MSTAR_LEVELS,
    blueprint: null,
    demandGrade: g,
    sources: ["msde-mstar-transition"],
  })),

  // ---- Social studies (grade 8): MCAP through 2026-27 ---------------------------------------------------
  {
    id: "mcap-social-8",
    family: "MCAP",
    subject: "social",
    grade: 8,
    label: "MCAP Social Studies, Grade 8",
    short: "MCAP Social Studies 8",
    years: { from: null, to: "2026-27" },
    levels: MCAP_LEVELS,
    blueprint: null,
    demandGrade: 8,
    sources: ["msde-state-assessments", "msde-mstar-transition", "msde-ss-rubrics"],
  },
  {
    id: "mstar-social-8",
    family: "MSTAR",
    subject: "social",
    grade: 8,
    label: "MSTAR Social Studies, Grade 8",
    short: "MSTAR Social Studies 8",
    years: { from: "2027-28", to: null },
    levels: NO_MSTAR_LEVELS,
    blueprint: null,
    demandGrade: 8,
    sources: ["msde-mstar-transition"],
  },

  // ---- High school ------------------------------------------------------------------------------------
  {
    id: "mcap-ela-10",
    family: "MCAP",
    subject: "ela",
    grade: 10,
    label: "MCAP English Language Arts, Grade 10",
    short: "MCAP ELA 10",
    years: { from: null, to: "2026-27" },
    levels: MCAP_LEVELS,
    blueprint: {
      version: "2024-02-01",
      source: "msde-mcap-ela-overview",
      reading: 67,
      writing: 33,
      points: 66,
      items: "4 sections",
      minutes: null,
      notes: ["Legacy MCAP Grade 10 ELA (2026-27): Reading 44 points, Writing 22 points across 4 sections."],
    },
    demandGrade: 10,
    sources: ["msde-ela-assessment", "msde-mstar-transition", "msde-mcap-ela-overview"],
  },
  {
    id: "mstar-ela-10",
    family: "MSTAR",
    subject: "ela",
    grade: 10,
    label: "MSTAR English Language Arts/Literacy, Grade 10",
    short: "MSTAR ELA 10",
    years: { from: "2027-28", to: null },
    levels: NO_MSTAR_LEVELS,
    blueprint: MSTAR_ELA_BLUEPRINTS[10],
    demandGrade: 10,
    sources: ["msde-mstar-transition", "msde-mstar-ela-8-10"],
  },
  {
    id: "mcap-life-science",
    family: "MCAP",
    subject: "science",
    grade: "HS",
    course: "life-science",
    label: "MCAP Life Science (high school)",
    short: "MCAP Life Science",
    years: { from: null, to: "2026-27" },
    levels: MCAP_LEVELS,
    blueprint: null,
    demandGrade: 9,
    sources: ["msde-state-assessments", "msde-mstar-transition"],
  },
  {
    id: "mstar-life-science",
    family: "MSTAR",
    subject: "science",
    grade: "HS",
    course: "life-science",
    label: "MSTAR Life Science (high school)",
    short: "MSTAR Life Science",
    years: { from: "2027-28", to: null },
    levels: NO_MSTAR_LEVELS,
    blueprint: null,
    demandGrade: 9,
    sources: ["msde-mstar-transition"],
  },
  {
    id: "mcap-government",
    family: "MCAP",
    subject: "social",
    grade: "HS",
    course: "government",
    label: "MCAP American Government (high school)",
    short: "MCAP Government",
    years: { from: null, to: "2026-27" },
    levels: MCAP_LEVELS,
    blueprint: null,
    demandGrade: 9,
    sources: ["msde-state-assessments", "msde-mstar-transition", "msde-ss-rubrics"],
  },
  {
    id: "mstar-government",
    family: "MSTAR",
    subject: "social",
    grade: "HS",
    course: "government",
    label: "MSTAR American Government (high school)",
    short: "MSTAR Government",
    years: { from: "2027-28", to: null },
    levels: NO_MSTAR_LEVELS,
    blueprint: null,
    demandGrade: 9,
    sources: ["msde-mstar-transition"],
  },
  // MCAP course tests that are being phased out with no published end year.
  ...["algebra-1", "geometry", "algebra-2"].map((course) => ({
    id: `mcap-${course}`,
    family: "MCAP",
    subject: "math",
    grade: "HS",
    course,
    label: `MCAP ${course === "algebra-1" ? "Algebra I" : course === "geometry" ? "Geometry" : "Algebra II"} (high school)`,
    short: `MCAP ${course === "algebra-1" ? "Algebra I" : course === "geometry" ? "Geometry" : "Algebra II"}`,
    years: { from: null, to: null },
    phasesOut: true,
    levels: MCAP_LEVELS,
    blueprint: MCAP_HS_MATH_BLUEPRINTS[course],
    demandGrade: 9,
    sources: ["msde-math-assessment", "msde-mstar-transition", "msde-mcap-math-hs"],
  })),
  {
    id: "mstar-integrated-math",
    family: "MSTAR",
    subject: "math",
    grade: "HS",
    course: "integrated-math",
    label: "MSTAR Integrated Mathematics (high school)",
    short: "MSTAR Integrated Math",
    years: { from: null, to: null },
    pending: true,
    levels: NO_MSTAR_LEVELS,
    blueprint: null,
    demandGrade: 9,
    sources: ["msde-mstar-transition"],
  },
]);

export const byId = (id) => ASSESSMENT_REGISTRY.find((a) => a.id === id) || null;

/** High-school course tests a teacher can pick from. Courses decide which test applies in grades 9-12. */
export const HS_COURSE_OPTIONS = Object.freeze([
  { id: "algebra-1", label: "Algebra I", subject: "math" },
  { id: "geometry", label: "Geometry", subject: "math" },
  { id: "algebra-2", label: "Algebra II", subject: "math" },
  { id: "integrated-math", label: "MSTAR Integrated Mathematics", subject: "math" },
  { id: "life-science", label: "Life Science", subject: "science" },
  { id: "government", label: "American Government", subject: "social" },
]);

export const isHighSchool = (grade) => grade != null && Number(grade) >= 9;

/** Is the assessment administered in this school year? Pending and phasing-out tests also answer "unknown". */
export function runsIn(entry, schoolYear) {
  if (!entry || !schoolYear) return false;
  const y = yearStart(schoolYear);
  if (entry.pending) return false;
  if (entry.years.from && y < yearStart(entry.years.from)) return false;
  if (entry.years.to && y > yearStart(entry.years.to)) return false;
  return true;
}

const gradeMatches = (entry, grade) =>
  entry.grade === "HS" ? String(grade) === "HS" || Number(grade) >= 9 : String(entry.grade) === String(grade);

/**
 * Which state assessments apply to this student, for this school year.
 * `grade` is K to 12, or "HS" with a `courses` list. Returns entries in schedule order, each with the reason it
 * applies (or why none does). A subject with no applicable test still returns a `none` row: the lab then gives
 * instructional readiness for that subject instead of a prediction.
 */
export function applicableAssessments({ grade, schoolYear, courses = [], subjects = ["math", "ela", "science", "social"] }) {
  const out = [];
  for (const subject of subjects) {
    const family = ASSESSMENT_REGISTRY.filter((a) => a.subject === subject && gradeMatches(a, grade));
    const inYear = family.filter((a) => runsIn(a, schoolYear));
    const withCourse = inYear.filter((a) => !a.course || courses.includes(a.course));
    const chosen = withCourse.at(-1) || null;
    const pending = family.find((a) => a.pending && (!a.course || courses.includes(a.course))) || null;
    const phasing = family.filter((a) => a.phasesOut && (!a.course || courses.includes(a.course)));
    if (chosen)
      out.push({
        subject,
        status: "scheduled",
        entry: chosen,
        note: `${chosen.label} is administered in ${schoolYear}.`,
      });
    else if (pending)
      out.push({
        subject,
        status: "announced",
        entry: pending,
        note: `${pending.label} is announced with no published start year; no prediction is possible.`,
      });
    else if (phasing.length)
      out.push({
        subject,
        status: "phasing-out",
        entry: phasing[0],
        note: `${phasing[0].label} is being phased out; MSDE has not published its final administration year.`,
      });
    else
      out.push({
        subject,
        status: "none",
        entry: null,
        note:
          family.length && !inYear.length
            ? `No ${SUBJECTS[subject].short} state test applies in ${schoolYear} at this grade.`
            : `Maryland does not test ${SUBJECTS[subject].short} at this grade in ${schoolYear}.`,
      });
  }
  return out;
}

/** The first MSTAR year for a subject and grade, or null. Used to explain the transition in plain words. */
export function firstMstarYear(subject, grade) {
  const entries = ASSESSMENT_REGISTRY.filter(
    (a) => a.family === "MSTAR" && a.subject === subject && gradeMatches(a, grade) && !a.pending,
  );
  return entries.length ? entries[0].years.from : null;
}

/** Plain-language statement of how a subject's test changes over the years the lab covers. */
export function transitionNote(subject, grade, schoolYear) {
  const mstar = firstMstarYear(subject, grade);
  if (!mstar) return "No MSTAR test is scheduled for this subject and grade.";
  const y = yearStart(schoolYear);
  const m = yearStart(mstar);
  if (y < m) return `${SUBJECTS[subject].short} is on MCAP in ${schoolYear}; MSTAR starts in ${mstar}.`;
  if (y === m) return `${SUBJECTS[subject].short} moves to MSTAR in ${schoolYear}. MCAP and MSTAR scores are not comparable.`;
  return `${SUBJECTS[subject].short} is on MSTAR in ${schoolYear}.`;
}

/** Everything the lab knows it does NOT have for a scheduled assessment. */
export function scoringGaps(entry) {
  if (!entry) return [];
  const gaps = [];
  if (!entry.levels?.known)
    gaps.push({ what: "Performance levels and cut scores", why: entry.levels.reason });
  if (entry.family === "MSTAR")
    gaps.push({
      what: "Scale scores",
      why: "MSTAR is a multi-stage adaptive test. MSDE has published blueprints and holistic rubrics, but no score scale or lookup table for the lab to read.",
    });
  if (!entry.blueprint)
    gaps.push({
      what: "Blueprint percentages",
      why: "MSDE has not yet published an MSTAR blueprint PDF for this assessment (or this lab holds only the published rubrics).",
    });
  if (entry.pending)
    gaps.push({ what: "Schedule", why: "MSDE has not published a start year for this assessment." });
  if (entry.phasesOut)
    gaps.push({ what: "Final administration year", why: "MSDE has not published when this test ends." });
  return gaps;
}
