// Versioned source registry for the MSTAR lab. Every rule, blueprint percentage and threshold in the lab
// points at an entry here, so a reader can see where a claim came from, when it was checked, what it may be
// used for and where it stops. Two kinds of entry:
//   "read"   – a person opened the document for this build and recorded what it says;
//   "cited"  – a standard reference the lab relies on but did not re-open for this build.
// Nothing here is a validation study. The registry says so, in the limitations field.
export const SOURCES_VERSION = "2026-12-12.1";

export const SOURCE_REGISTRY = Object.freeze([
  {
    id: "msde-mstar-transition",
    title: "Maryland System of Testing Academic Readiness (MSTAR) Transition",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/media/27354",
    publishedOn: "2026-09-04",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "MSTAR phase-in schedule by school year and subject",
      "MSTAR design changes: shorter test, expanded item bank, multi-stage adaptive delivery, accessibility updates",
      "Reporting timing (results to districts by June 30) and the family portal",
    ],
    limitations:
      "A one-page overview. It gives no scale scores, cut scores, performance-level names, technical manual or validation study.",
    reuse: "Link and quote for schedule and design facts; no data reuse.",
  },
  {
    id: "msde-state-assessments",
    title: "Maryland Statewide Assessments",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/academics/testing-state-assessments",
    publishedOn: null,
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Which subjects are tested at which grade spans",
      "Science once per grade span, social studies in grade 8 and American Government in high school",
      "Statement that MSTAR replaces current state tests from 2026-27",
    ],
    limitations: "A navigation page. It does not state cut scores or technical properties.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-math-assessment",
    title: "Mathematics State Assessment (blueprints and evidence statements)",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/academics/subjects/mathematics/mathematics-state-assessment",
    publishedOn: null,
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Mathematics is tested in grades 3-8 and in Algebra I, Geometry and Algebra II",
      "MSTAR mathematics blueprints for grades 3-8 are published",
    ],
    limitations: "Blueprint PDFs are per grade; the lab has read Grade 6 and Grade 7 only.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-ela-assessment",
    title: "English Language Arts & Literacy State Assessment (blueprints and rubrics)",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/academics/subjects/reading-language-arts/english-language-arts-literacy-state-assessment",
    publishedOn: null,
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "ELA is tested in grades 3-8 and in grade 10",
      "MSTAR ELA/L blueprints for grades 3, 4-5, 6-7 and 8 & 10 are published; holistic rubrics cover grades 3-8 and 10",
    ],
    limitations: "The lab has read the Grades 6-7 blueprint only; rubrics were not opened.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-math-g6",
    title: "MSTAR Mathematics Assessment Blueprint, Grade 6",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27336",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reporting categories: Content 52%, Reasoning 24%, Modeling 24%",
      "Content clusters: NOS 8-15%, AT 24-29%, GR 3-9%, DS 6-12%",
      "29-30 items, 34 points, 120 minutes; one 3-point and one 4-point constructed response in Reasoning and in Modeling",
    ],
    limitations:
      "Structure only. No released items, no item-level difficulty information and no scoring rubric values are included.",
    reuse: "Link and quote; percentages are facts about the test form, not about a student.",
  },
  {
    id: "msde-mstar-math-g7",
    title: "MSTAR Mathematics Assessment Blueprint, Grade 7",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27339",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reporting categories: Content 52%, Reasoning 24%, Modeling 24%",
      "Content clusters: NOS 3-9%, AT 23-30%, GR 6-12%, DS 9-12%",
      "29-30 items, 34 points, 120 minutes",
    ],
    limitations: "Structure only; no released items or difficulty information.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-ela-g6-7",
    title: "MSTAR English Language Arts and Literacy Assessment Blueprint, Grades 6 & 7",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27388",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reading claim 83% of the form; Writing claim 17%",
      "Reading Informational and Reading Literature sub-claims with percentage bands",
      "33-47 items, 41 points, 210 minutes; 75-90% multiple choice single select",
    ],
    limitations: "Structure only; no passage difficulty information or rubric scores.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-ela-8-10",
    title: "MSTAR ELA Assessment Blueprint, Grades 8 & 10",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27389",
    publishedOn: "2026-10-23",
    readOn: null,
    status: "cited",
    appliesTo: ["Reading claim (Informational and Literature) and Writing claim (Written Expression and Conventions) reporting categories"],
    limitations: "Not opened for this build; the lab does not quote its percentages.",
    reuse: "Link only.",
  },
  {
    id: "msde-mcap-scores-2026",
    title: "State MCAP Scores Reach Five-Year High in English Language Arts and Mathematics",
    publisher: "Maryland State Department of Education",
    url: "https://news.maryland.gov/msde/2025-26-mcap-scores",
    publishedOn: "2026-07-28",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "2025-26 was the fifth and final full MCAP administration",
      "MSTAR starts with grades 3-8 in 2026-27, first administration spring 2027",
    ],
    limitations: "A press release with state-level proficiency rates. It is not a statistical model and gives no cut scores.",
    reuse: "Link and quote.",
  },
  {
    id: "wida-eld-framework-2020",
    title: "WIDA English Language Development Standards Framework, 2020 Edition",
    publisher: "WIDA Consortium, University of Wisconsin-Madison",
    url: "https://wida.wisc.edu/teach/standards/eld",
    publishedOn: "2020-01-01",
    readOn: null,
    status: "cited",
    appliesTo: [
      "Standards statements 1-5 (social and instructional language; language arts; mathematics; science; social studies)",
      "Key Language Uses: Narrate, Inform, Explain, Argue",
      "Communication modes: interpretive, expressive, interactive",
      "Language Expectations and Proficiency Level Descriptors by grade cluster",
    ],
    limitations:
      "The lab uses the framework's public structure (standards statements, Key Language Uses, modes). It has not mapped every Language Expectation, and it does not reproduce WIDA's copyrighted descriptors.",
    reuse: "Structure and terminology only, with attribution. No WIDA text is copied.",
  },
  {
    id: "wida-access-reset",
    title: "What to know about WIDA assessments in the 2025-2026 school year",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/news/what-know-wida-assessments-2025-2026-school-year",
    publishedOn: "2025-08-01",
    readOn: "2026-11-30",
    status: "read",
    appliesTo: ["The 2025-26 ACCESS revision, scale reset and new standard setting"],
    limitations: "WIDA had not published the 2026 cut scores or scale lookup tables when last checked (2026-12-01).",
    reuse: "Link and quote.",
  },
  {
    id: "wida-access-scores",
    title: "ACCESS for ELLs scores and reports; Interpretive Guide for Score Reports",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/assess/access/scores-reports",
    publishedOn: null,
    readOn: "2026-11-30",
    status: "read",
    appliesTo: [
      "Domain and composite score reporting",
      "Standard error of measurement on score reports",
      "Guidance that scores are estimates with a confidence band",
    ],
    limitations: "The interpretive guide covers score meaning, not the prediction of other tests.",
    reuse: "Link and quote.",
  },
  {
    id: "validity-standards-2014",
    title: "Standards for Educational and Psychological Testing",
    publisher: "American Educational Research Association, American Psychological Association, National Council on Measurement in Education",
    url: "https://www.aera.net/publications/books/standards-for-educational-psychological-testing-2014-edition",
    publishedOn: "2014-01-01",
    readOn: null,
    status: "cited",
    appliesTo: [
      "Validity evidence must be gathered for each intended use",
      "Fairness review, including differential prediction for subgroups",
      "Reporting measurement error with scores",
    ],
    limitations: "A professional standard, not a study of Maryland assessments. The lab applies its principles; it does not claim compliance certification.",
    reuse: "Principle-level reference with citation.",
  },
  {
    id: "no-official-endorsement",
    title: "Endorsement statement",
    publisher: "This project",
    url: null,
    internal: true,
    publishedOn: null,
    readOn: "2026-12-12",
    status: "read",
    appliesTo: ["Use of Maryland and WIDA materials"],
    limitations:
      "This lab is an independent teacher tool. It is not produced, reviewed or endorsed by MSDE or WIDA, and it does not reproduce secure test content.",
    reuse: "Required disclaimer in every export.",
  },
]);

export const sourceById = (id) => SOURCE_REGISTRY.find((s) => s.id === id) || null;

/** Issues in the registry itself; the Methods view shows these rather than hiding them. */
export function registryProblems(list = SOURCE_REGISTRY) {
  const problems = [];
  const ids = new Set();
  for (const s of list) {
    if (ids.has(s.id)) problems.push(`Duplicate source id: ${s.id}`);
    ids.add(s.id);
    for (const k of ["id", "title", "publisher", "status", "appliesTo", "limitations", "reuse"])
      if (!s[k]) problems.push(`${s.id || "(no id)"} is missing ${k}`);
    if (!["read", "cited"].includes(s.status)) problems.push(`${s.id} has an unknown status`);
    if (s.status === "read" && !s.readOn) problems.push(`${s.id} is marked read but has no read date`);
    // A published source must carry its URL. An internal statement (the endorsement note) has none by design.
    if (s.status === "read" && !s.url && !s.internal) problems.push(`${s.id} is marked read but has no URL`);
    if (s.status === "read" && !s.internal && !/^https:\/\//.test(String(s.url))) problems.push(`${s.id} needs an https URL`);
  }
  return problems;
}

/** Sources a specific claim in the lab depends on. */
export const sourcesFor = (ids = []) => ids.map(sourceById).filter(Boolean);
