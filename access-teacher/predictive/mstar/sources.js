// Versioned source registry for the MSTAR lab. Every rule, blueprint percentage, rubric structure, tool policy and
// threshold in the lab points at an entry here, so a reader can see where a claim came from, when it was checked,
// what it may be used for and where it stops. Two kinds of entry:
//   "read"   – a person opened the document for this build and recorded what it says;
//   "cited"  – a standard reference the lab relies on but did not re-open for this build.
// Nothing here is a validation study. The registry says so, in the limitations field.
export const SOURCES_VERSION = "2026-12-12.2";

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
      "MSTAR design changes: about 25% shorter test, expanded item bank, multi-stage adaptive delivery, accessibility updates",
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
      "Science once per grade span (grades 5, 8 and high school Life Science), social studies in grade 8 and American Government",
      "Statement that MSTAR replaces current state tests beginning in 2026-27",
    ],
    limitations: "A navigation page. It does not state cut scores or technical properties.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-math-assessment",
    title: "Mathematics State Assessment (blueprints, rubrics and tools policy)",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/academics/subjects/mathematics/mathematics-state-assessment",
    publishedOn: null,
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Mathematics is tested in grades 3-8 (MSTAR from 2026-27) and in Algebra I, Geometry and Algebra II",
      "Index of MSTAR Grade 3-8 blueprints, MCAP high-school blueprints, holistic rubrics and tools policy",
    ],
    limitations: "Navigation and document index; technical scaling properties are not published here.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-math-g3",
    title: "MSTAR Mathematics Assessment Blueprint, Grade 3",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27333",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reporting categories: Content 56% (18 pts), Reasoning 22% (7 pts), Modeling 22% (7 pts)",
      "Content clusters: 3.NOS.A-F 28-34%, 3.AT.A 9-13%, 3.GR.A-C 3-9%, 3.DS.A 3-9%; Reasoning 3.R.1-4; Modeling 3.M.1-6",
      "34-36 items, 32 points, 120 minutes; one 3-point constructed response each in Reasoning and Modeling",
    ],
    limitations: "Structure only; no released items, cut scores or difficulty parameters.",
    reuse: "Link and quote; percentages describe the test form, never a student.",
  },
  {
    id: "msde-mstar-math-g4",
    title: "MSTAR Mathematics Assessment Blueprint, Grade 4",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27334",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reporting categories: Content 56% (18 pts), Reasoning 22% (7 pts), Modeling 22% (7 pts)",
      "Content clusters: 4.NOS.A-F 28-32%, 4.AT.A 9-16%, 4.GR.A-C 6-10%, 4.DS.A 3-9%; Reasoning 4.R.1-4; Modeling 4.M.1-6",
      "34-36 items, 32 points, 120 minutes; one 3-point constructed response each in Reasoning and Modeling",
    ],
    limitations: "Structure only; no released items, cut scores or difficulty parameters.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-math-g5",
    title: "MSTAR Mathematics Assessment Blueprint, Grade 5",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27335",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reporting categories: Content 56% (18 pts), Reasoning 22% (7 pts), Modeling 22% (7 pts)",
      "Content clusters: 5.NOS.A-D 31-38%, 5.AT.A-B 9-13%, 5.GR.A-D 6-10%, 5.DS.A 3-9%; Reasoning 5.R.1-4; Modeling 5.M.1-6",
      "34-36 items, 32 points, 120 minutes; one 3-point constructed response each in Reasoning and Modeling",
    ],
    limitations: "Structure only; no released items, cut scores or difficulty parameters.",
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
      "Reporting categories: Content 52% (18 pts), Reasoning 24% (8 pts), Modeling 24% (8 pts)",
      "Content clusters: 6.NOS.A-C 8-15%, 6.AT.A-D 24-29%, 6.GR.A 3-9%, 6.DS.A-B 6-12%; Reasoning 6.R.1-4; Modeling 6.M.1-6",
      "29-30 items, 34 points, 120 minutes; one 3-point and one 4-point constructed response in Reasoning and in Modeling",
    ],
    limitations:
      "Structure only. No released items, no item-level difficulty information and no cut-score values are included.",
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
      "Reporting categories: Content 52% (18 pts), Reasoning 24% (8 pts), Modeling 24% (8 pts)",
      "Content clusters: 7.NOS.A 3-9%, 7.AT.A-C 23-30%, 7.GR.A-B 6-12%, 7.DS.A-C 9-12%; Reasoning 7.R.1-4; Modeling 7.M.1-6",
      "29-30 items, 34 points, 120 minutes; one 3-point and one 4-point constructed response in Reasoning and in Modeling",
    ],
    limitations: "Structure only; no released items or difficulty information.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-math-g8",
    title: "MSTAR Mathematics Assessment Blueprint, Grade 8",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27340",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reporting categories: Content 52% (18 pts), Reasoning 24% (8 pts), Modeling 24% (8 pts)",
      "Content clusters: 8.NOS.A-B 3-9%, 8.AT.A-D 30-36%, 8.GR.A-B 6-9%, 8.DS.A-C 6-12%; Reasoning 8.R.1-4; Modeling 8.M.1-6",
      "29-30 items, 34 points, 120 minutes; one 3-point and one 4-point constructed response in Reasoning and in Modeling",
    ],
    limitations: "Structure only; no released items or difficulty information.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mcap-math-hs",
    title: "MCAP High-Level Blueprints: Algebra I, Geometry and Algebra II",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/media/27338",
    publishedOn: "2022-09-01",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Algebra I (media/27338): 24 Content 1-pt items + 6 Reasoning items (12 pts) + 6 Modeling items (12 pts) = 36 items, 48 points",
      "Geometry (media/27229) and Algebra II (media/27337): 23 Content 1-pt items + 12 Reasoning pts + 12 Modeling pts = 35 items, 47 points",
      "High-school course blueprints still active while MSTAR Integrated Mathematics has no published start year",
    ],
    limitations: "Applies only to the sunsetting MCAP course assessments, not to future MSTAR Integrated Mathematics.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-math-rubrics",
    title: "Holistic Mathematics Rubrics for Reasoning and Modeling Constructed Response Items",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/media/27342",
    publishedOn: "2023-09-01",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "3-point and 4-point Reasoning rubrics (media/27342) and Modeling rubrics (media/27341)",
      "Holistic scoring based on what is included rather than missing; explicitly credits representations, symbols, drawings or mathematical vocabulary",
    ],
    limitations: "Generic holistic rubrics; item-specific scoring anchors are not public.",
    reuse: "Link and summarize score-point criteria.",
  },
  {
    id: "msde-math-tools-v3",
    title: "Mathematics Assessment Tools Policy v3 (2026-2028)",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/media/27348",
    publishedOn: "2026-09-01",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Calculator policy: Grades 6-8 all sections calculator-active (Desmos Five-Function G3-7, Desmos Scientific G8, Graphing/TI-84 HS sections 2-4)",
      "Embedded Drawing Box below every constructed-response entry box so students can draw diagrams to explain answers",
      "Ruler, protractor, graph paper and Grade 8/Geometry physical tools policy; accommodations 4d and 4e",
    ],
    limitations: "Tool availability policy only; classroom scaffolds still differ from formal IEP/504 accommodations.",
    reuse: "Link and summarize.",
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
      "MSTAR ELA/L blueprints for grades 3, 4-5, 6-7 and 8 & 10 plus holistic rubrics for grades 3-8 and 10",
    ],
    limitations: "Navigation and document index; no scale lookup tables.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-ela-g3",
    title: "MSTAR English Language Arts and Literacy Assessment Blueprint, Grade 3",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27386",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reading claim 83% (34 pts: RI, RL and RF.3 Foundational Skills 13-15%); Writing claim 17% (7 pts, W.1-W.3)",
      "35-51 items, 41 points, 210 minutes; 75-90% multiple choice single select",
    ],
    limitations: "Structure only; no passage Lexile bands or cut scores.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-ela-g4-5",
    title: "MSTAR English Language Arts and Literacy Assessment Blueprint, Grades 4 & 5",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27387",
    publishedOn: "2026-09-09",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reading claim 83% (34 pts: RI and RL balanced at 17-24%, 12-20%, 2-8%); Writing claim 17% (7 pts, W.1-W.3)",
      "34-48 items, 41 points, 210 minutes; 75-90% multiple choice single select",
    ],
    limitations: "Structure only; no passage difficulty parameters or cut scores.",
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
      "Reading claim 83% (34 pts); Writing claim 17% (7 pts, W.1, W.2, W.3)",
      "Reading Informational (22-27%, 12-17%, 4-8%) and Reading Literature (17-24%, 9-15%, 2-5%) with L.4-L.5 vocabulary",
      "33-47 items, 41 points, 210 minutes; 75-90% multiple choice single select",
    ],
    limitations: "Structure only; no passage difficulty information or cut scores.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-mstar-ela-8-10",
    title: "MSTAR English Language Arts and Literacy Assessment Blueprint, Grades 8 & 10",
    publisher: "Maryland State Department of Education, Division of Assessment and Accountability",
    url: "https://msde.maryland.gov/media/27389",
    publishedOn: "2026-10-23",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Reading claim 83% (34 pts: RI 24-30%, 14-20%, 4-8%; RL Key Ideas printed 24%-22% [14-22%], Craft 9-15%, Integration 2-5%)",
      "Writing claim 17% (7 pts, W.1-W.2 Argument and Informative/Explanatory only; Narrative W.3 is not assessed)",
      "34-46 items, 41 points, 210 minutes; Grade 8 begins MSTAR in 2026-27, Grade 10 in 2027-28",
    ],
    limitations: "Structure only. MSDE PDF table prints RL Key Ideas as '24% - 22%'; noted transparently without silent alteration.",
    reuse: "Link and quote.",
  },
  {
    id: "msde-ela-holistic-rubrics",
    title: "MSTAR Holistic Writing Rubrics for Grades 3-8 and 10",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/media/27390",
    publishedOn: "2026-09-01",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "7-point writing score split into Written Expression (0-4 points) and Written Conventions (0-3 points)",
      "Separate descriptors for Informative & Opinion/Argumentative Writing vs Narrative Writing",
    ],
    limitations: "Rubric traits only; anchor papers and cut thresholds are not included.",
    reuse: "Link and summarize score-point criteria.",
  },
  {
    id: "msde-mcap-ela-overview",
    title: "MCAP ELA/L Grades 4-8 and 10 High-Level Blueprint",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/media/27383",
    publishedOn: "2024-02-01",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Legacy MCAP ELA structure (4 sections; Reading 44 pts, Writing 22 pts; Grade 10 remains on MCAP in 2026-27 before MSTAR in 2027-28)",
    ],
    limitations: "Legacy MCAP blueprint; never mixed with MSTAR point shares.",
    reuse: "Link and quote for Grade 10 2026-27 and MCAP-to-MSTAR structural contrast.",
  },
  {
    id: "msde-ss-rubrics",
    title: "Maryland Social Studies 8 and American Government Constructed Response & EBAS Rubrics",
    publisher: "Maryland State Department of Education",
    url: "https://msde.maryland.gov/media/26754",
    publishedOn: "2023-09-01",
    readOn: "2026-12-12",
    status: "read",
    appliesTo: [
      "Social Studies Grade 8 (media/26754): 2-point Sourcing/Corroboration EBAS rubric, 4-point Compelling Question EBAS rubric, 4-point Content CR rubric",
      "American Government (media/26755): 5-point Multi-Source Synthesis EBAS rubric and 4-point Content CR rubric",
    ],
    limitations: "Current MCAP Social Studies rubrics; MSTAR Social Studies (2027-28) blueprints are not yet published.",
    reuse: "Link and summarize rubric dimensions.",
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
    publisher:
      "American Educational Research Association, American Psychological Association, National Council on Measurement in Education",
    url: "https://www.aera.net/publications/books/standards-for-educational-psychological-testing-2014-edition",
    publishedOn: "2014-01-01",
    readOn: null,
    status: "cited",
    appliesTo: [
      "Validity evidence must be gathered for each intended use",
      "Fairness review, including differential prediction for subgroups",
      "Reporting measurement error with scores",
    ],
    limitations:
      "A professional standard, not a study of Maryland assessments. The lab applies its principles; it does not claim compliance certification.",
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
    if (s.status === "read" && !s.internal && !/^https:\/\//.test(String(s.url)))
      problems.push(`${s.id} needs an https URL`);
  }
  return problems;
}

/** Sources a specific claim in the lab depends on. */
export const sourcesFor = (ids = []) => ids.map(sourceById).filter(Boolean);
