// Versioned registry of the sources the Data Studio's rules and calculations depend on. An entry records what
// WIDA or another publisher actually said, the date on the page, which assessment years it covers, how much of
// it a person read, and which studio calculations rely on it. A registry entry is evidence for a rule; it is not
// the rule. Nothing here calculates a score. `readDepth` is deliberately blunt about what was and was not read.

export const SOURCE_REGISTRY_VERSION = "2026-12-01.1";

/** How far a person (or the lead engineer working with a fetch tool) actually read the source. */
export const READ_DEPTH = Object.freeze({
  full: "Read in full, values copied from the document.",
  page: "Page text read; linked documents not opened.",
  summary: "Only a search summary seen; the page itself has not been read in full.",
  unread: "Listed so it can be checked; not read.",
});

export const SOURCE_REGISTRY = Object.freeze([
  {
    id: "wida-concordance-2026",
    title: "Using WIDA MODEL scores to predict performance on WIDA ACCESS (2026 concordance table)",
    publisher: "WIDA, University of Wisconsin–Madison",
    url: "https://wida.wisc.edu/resources/wida-model-and-access-ells-concordance-table",
    documentUrl:
      "https://wida.wisc.edu/sites/default/files/resource/MODEL-ACCESS-Concordance-Table.pdf",
    published: "2026-11",
    publishedNote: "The resource page reads 'Released November 2026'. The PDF is © 2026.",
    assessmentYears: "Applied by the studio to MODEL Online results from 2025-26 onward",
    applies:
      "MODEL Online Overall Composite scale score → ACCESS Overall Composite proficiency-level range, grades 1–12, anchors PL 1.5 to PL 5.0.",
    limitations: [
      "Overall Composite only; no domain-level table exists, so none is estimated.",
      "Assumes MODEL and ACCESS are taken on the same day; reliability falls as the gap grows.",
      "The flyer cites its supporting report as 'in preparation (2027)', so the study sample, outcome definition and error are not documented.",
      "The flyer does not say which ACCESS cut scores the predicted levels use.",
    ],
    readDepth: "full",
    verifiedOn: "2026-12-01",
    dependsOn: ["concordance.js:MODEL_ACCESS_TABLE_2026", "outlook.js", "view-forecasts.js"],
  },
  {
    id: "wida-tr-2019-4",
    title: "WIDA MODEL to ACCESS concordance (TR-2019-4)",
    publisher: "WIDA / Wisconsin Center for Education Research",
    url: "https://wida.wisc.edu/resources/wida-model-and-access-ells-concordance-table",
    published: "2019-04",
    assessmentYears:
      "MODEL Online results before 2025-26 (ACCESS on the 2016 scale and cut scores)",
    applies:
      "MODEL Online Overall Composite scale score → predicted ACCESS Overall PL range, anchors PL 2.0, 3.0, 4.0, 4.5.",
    limitations: [
      "WIDA's current PDF at the same address now shows the 2026 table; the 2019 values were copied before that and are kept for earlier results only.",
      "No reliable prediction below PL 2.0 or above PL 4.5.",
    ],
    readDepth: "full",
    verifiedOn: "2026-11-17",
    dependsOn: ["concordance.js:MODEL_ACCESS_TABLE"],
  },
  {
    id: "wida-standard-setting-2026",
    title: "Learn About ACCESS Standard Setting 2026",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/standardsetting",
    published: "page undated; standard setting held 2026-07-28 to 2026-07-31 (Boston)",
    assessmentYears:
      "New proficiency-level cut scores implemented in spring 2027 (2026-27 administration)",
    applies:
      "States that 2025-26 scale scores may be treated as a new baseline for growth and cannot be compared directly with earlier scale scores; new cut scores apply from the 2026-27 administration.",
    limitations: [
      "Cut score VALUES are not published on the page (checked 2026-12-01); WIDA still describes finalizing the cut tables.",
      "No scale-to-level lookup table is published there, so the studio does not convert scale scores to levels.",
    ],
    readDepth: "page",
    verifiedOn: "2026-12-01",
    dependsOn: ["rules.js:levelVersionOf", "rules.js:scaleVersionOf", "cut-tables.js"],
  },
  {
    id: "wida-assessments-2026-27",
    title: "What to know: WIDA assessments in the 2026-2027 school year",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/news/what-know-wida-assessments-2026-2027-school-year",
    published: "2026-08-07",
    assessmentYears: "2026-27",
    applies:
      "ACCESS and Alternate ACCESS score reports get a visual refresh in 2027, including a second page with grade-cluster Proficiency Level Descriptors based on the 2020 Edition. MODEL received enhancements in July 2026.",
    limitations: [
      "Does not state cut score timing, growth rules, lookup tables or composite weights.",
    ],
    readDepth: "page",
    verifiedOn: "2026-12-01",
    dependsOn: ["view-toolkit.js (testing year)"],
  },
  {
    id: "wida-access-2026-27-guide",
    title: "Everything you've ever wanted to know: WIDA ACCESS 2026-2027",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/news/everything-youve-ever-wanted-know-wida-access-2026-2027",
    published: "2026-11-06",
    assessmentYears: "2026-27",
    applies:
      "General reference: guidelines, training, test preparation, family flyers; says the 2026 standard setting analysis wrapped up in October 2026.",
    limitations: [
      "Does not state cut score timing, scale baseline, lookup tables or composite weights.",
    ],
    readDepth: "page",
    verifiedOn: "2026-12-01",
    dependsOn: [],
  },
  {
    id: "wida-language-charts",
    title: "WIDA Language Charts (PDF)",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/resources/wida-language-charts-pdf",
    published: "2026-08",
    publishedNote: "The page reads 'Released August 2026'.",
    assessmentYears: "Use with ACCESS scores beginning 2026-27",
    applies:
      "Connects ACCESS scores to the ELD Standards Framework and makes the Proficiency Level Descriptors clearer and more actionable; suggested for sharing language development, documenting progress, and pairing scores with student work.",
    limitations: [
      "The PDF itself was not opened; the studio paraphrases and links to it and reproduces none of its text.",
      "The page does not say the charts replace the Proficiency Level Descriptors.",
    ],
    readDepth: "page",
    verifiedOn: "2026-12-01",
    dependsOn: ["instruction.js (alignment links)"],
  },
  {
    id: "wida-concordance-use-2025",
    title: "How to use WIDA MODEL and the concordance table for instructional planning",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/news/how-use-wida-model-and-concordance-table-instructional-planning",
    published: "2025-09-15",
    publishedNote:
      "The page notes an update on 2025-11-24 and links to a newer version; the 2026-11-24 date in the site's news list conflicts with that, so the date is unresolved.",
    assessmentYears: "Stated as valid for the 2025-26 testing window",
    applies:
      "Explains the overall-composite relationship, the same-day assumption, and that MODEL can be used up to twice a year.",
    limitations: ["Says a study of MODEL Online and revised ACCESS may update the table."],
    readDepth: "page",
    verifiedOn: "2026-12-01",
    dependsOn: ["view-forecasts.js (concordance caveats)"],
  },
  {
    id: "wida-reset-2025-26",
    title: "What to know: WIDA assessments in the 2025-2026 school year",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/news/what-know-wida-assessments-2025-2026-school-year",
    published: "2025",
    assessmentYears: "2025-26",
    applies:
      "Revised ACCESS and a new scale from 2025-26: scale scores are a new baseline and do not compare with earlier years.",
    limitations: [
      "Studio summary of this page predates the 2026-12-01 re-check; re-read before quoting.",
    ],
    readDepth: "summary",
    verifiedOn: "2026-11-30",
    dependsOn: ["rules.js:SCALE_RESET_YEAR"],
  },
  {
    id: "wida-interpretive-guide",
    title: "WIDA ACCESS Interpretive Guide for Score Reports",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/resources/wida-access-interpretive-guide-score-reports",
    published: "2025-26 edition (per search result)",
    assessmentYears: "2025-26",
    applies:
      "How to read ACCESS reports: scale scores, proficiency levels, confidence bands, composites.",
    limitations: [
      "Studio composite weights were NOT read from this guide's table (see rules.js COMPOSITE_RULES.verifiedBy).",
    ],
    readDepth: "unread",
    verifiedOn: "2026-12-01",
    dependsOn: ["rules.js:COMPOSITE_RULES"],
  },
  {
    id: "wida-scoring-article",
    title: "Everything you've ever wanted to know: scoring ACCESS for ELLs",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/news/everything-youve-ever-wanted-know-scoring-access-ells",
    published: "not recorded",
    assessmentYears: "2016 scale (composite weights)",
    applies: "Oral 50/50 and Comprehension weighted toward Reading.",
    limitations: ["Exact Overall weights come from a Wisconsin DPI table, not WIDA's guide."],
    readDepth: "summary",
    verifiedOn: "2026-11-30",
    dependsOn: ["rules.js:COMPOSITE_RULES"],
  },
  {
    id: "msde-exit-criterion",
    title: "Maryland: English Language Proficiency Assessment (exit criterion)",
    publisher: "Maryland State Department of Education",
    url: "https://marylandpublicschools.org/programs/Pages/Multilingual-Learners/English-Language-Proficiency-Assessment.aspx",
    published: "not recorded",
    assessmentYears: "Overall 4.5 criterion recorded from 2018-19",
    applies: "State exit criterion compared with a reported Overall level in view-exit.js.",
    limitations: [
      "Web search summary only; MSDE guidance for the 2026-27 cut scores has not been verified.",
      "District steps are not in this registry.",
    ],
    readDepth: "summary",
    verifiedOn: "2026-11-05",
    dependsOn: ["access-practice-lab/src/predict/policy.js", "view-exit.js"],
  },
  {
    id: "eld-standards-2020",
    title: "WIDA English Language Development Standards Framework, 2020 Edition",
    publisher: "WIDA",
    url: "https://wida.wisc.edu/teach/standards/eld",
    published: "2020",
    assessmentYears: "Framework for instruction, not an assessment",
    applies:
      "Grade clusters, language domains, Key Language Uses (Narrate, Inform, Explain, Argue).",
    limitations: [
      "Language Expectation text is protected; the studio refers to it by cluster, domain and Key Language Use and links to it.",
    ],
    readDepth: "unread",
    verifiedOn: "2026-12-01",
    dependsOn: ["instruction.js", "plan-builder.js"],
  },
  {
    id: "ferpa-student-privacy",
    title: "U.S. Department of Education Student Privacy Policy Office",
    publisher: "U.S. Department of Education",
    url: "https://studentprivacy.ed.gov/",
    published: "not recorded",
    assessmentYears: "Not assessment-specific",
    applies:
      "Background on FERPA. The studio's design (local-first, nothing uploaded) is a technical safeguard, not a compliance determination.",
    limitations: [
      "Not read in this review. District and state requirements, including BCPSS and MSDE, still need a person's review.",
    ],
    readDepth: "unread",
    verifiedOn: "2026-12-01",
    dependsOn: ["docs/wida-data-privacy.md"],
  },
]);

export const sourceById = (id) => SOURCE_REGISTRY.find((s) => s.id === id) || null;

/** Plain-language list of what a source does NOT settle, for a methodology panel. */
export const limitationsOf = (id) => sourceById(id)?.limitations ?? [];

/** Problems with the registry itself (missing fields, bad dates, unknown read depth). Empty when sound. */
export function registryProblems(registry = SOURCE_REGISTRY) {
  const problems = [];
  const seen = new Set();
  const required = [
    "id",
    "title",
    "publisher",
    "url",
    "published",
    "assessmentYears",
    "applies",
    "limitations",
    "readDepth",
    "verifiedOn",
    "dependsOn",
  ];
  for (const s of registry) {
    for (const k of required)
      if (s[k] === undefined || s[k] === "") problems.push(`${s.id || "?"}: missing ${k}`);
    if (seen.has(s.id)) problems.push(`${s.id}: duplicate id`);
    seen.add(s.id);
    if (!/^https:\/\//.test(s.url || "")) problems.push(`${s.id}: url must be https`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.verifiedOn || ""))
      problems.push(`${s.id}: verifiedOn must be YYYY-MM-DD`);
    if (!READ_DEPTH[s.readDepth]) problems.push(`${s.id}: unknown readDepth ${s.readDepth}`);
    if (!Array.isArray(s.limitations) || !s.limitations.length)
      problems.push(`${s.id}: needs at least one limitation`);
  }
  return problems;
}
