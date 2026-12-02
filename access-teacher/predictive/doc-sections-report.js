// Sections for the Reports family of the Document Studio (doc-templates-reports.js): data source and date, growth with
// an honest margin-of-error status, class distribution and growth counts, the teacher's notes field, the limits of the
// data, and the family-facing source and growth text in English and Spanish. Pure builders returning AST blocks.
// Every number comes from the same record and comparison code the rest of the Studio uses (records.js, interpret.js).
import {
  CALL,
  FIELD,
  isNum,
  latestOf,
  longDate,
  officialRecs,
  P,
  recLabel,
  TBL,
  UL,
  verifiedView,
} from "./doc-ast.js";
import { OFFICIAL_CUT_TABLES } from "./cut-tables.js";
import { FAMILY_TEST_NAME, REPORT_FAMILY } from "./doc-strings-report.js";
import { domainLabel, FAMILY, TERMS } from "./doc-strings.js";
import { classSummary, comparableSteps, quartiles } from "./interpret.js";
import { ASSESSMENTS, DOMAINS, LEVEL_WORDS, SCALE_WORDS } from "./rules.js";

const f1 = (x) => (isNum(x) ? x.toFixed(1) : "—");
const sign = (x) => `${x > 0 ? "+" : ""}${x.toFixed(1)}`;
const NO_RESULT =
  "No verified official ACCESS results are on file for this student. Add or verify a result before using this sheet.";

const HOW_ENTERED = {
  manual: "typed in on this device",
  csv: "imported from a file",
  xlsx: "imported from a file",
  pdf: "imported from a file",
  paste: "imported from a file",
  tsv: "imported from a file",
};
const howEntered = (r) => HOW_ENTERED[r.sourceType] || "entered on this device";
const groupLabel = (g) =>
  `${ASSESSMENTS[g.type].short} ${g.year}, ${g.grade == null ? "grade not recorded" : `grade ${g.grade}`}`;

/** Why a change could not be tested against the margin of error, or null when it was tested. */
function untestedReason(step, row) {
  if (!step.scalesComparable) return "scale scores are not comparable across these results";
  if (!isNum(row.from.scale) || !isNum(row.to.scale)) return "scale scores are missing";
  if (!isNum(row.from.sem) || !isNum(row.to.sem)) return "no margin of error (SEM) was supplied";
  return null;
}
const testedWords = (step, row) => {
  if (row.beyondError === true) return "Yes: larger than the margin of error";
  if (row.beyondError === false) return "No: within the margin of error";
  return `Not tested: ${untestedReason(step, row) || "scale change unavailable"}`;
};

const familyTest = (rec, lang) =>
  FAMILY_TEST_NAME[lang][rec.assessmentType] || ASSESSMENTS[rec.assessmentType].short;

function studentSource(ctx) {
  const recs = officialRecs(ctx.student);
  if (!recs.length) return [P(NO_RESULT)];
  const latest = recs.at(-1);
  const hidden = ctx.student.official.length + ctx.student.interim.length - recs.length;
  return [
    TBL(
      "Results used in this sheet",
      ["School year", "Date given", "Assessment", "Tested grade", "Scale and levels", "Entered"],
      recs.map((r) => [
        r.academicYear,
        r.administrationDate || "not recorded",
        ASSESSMENTS[r.assessmentType].short,
        String(r.grade ?? "not recorded"),
        `${SCALE_WORDS[r.scaleVersion]}; ${LEVEL_WORDS[r.levelVersion]}`,
        howEntered(r),
      ]),
    ),
    P(`${latest.administrationDate || "date not recorded"} (${recLabel(latest)})`, {
      label: "Most recent result",
    }),
    P(
      "These results were entered or imported on this device and marked verified by the person who entered them. This studio does not check them against a WIDA score report.",
      { note: true },
    ),
    hidden > 0
      ? P(
          `${hidden} other result${hidden === 1 ? "" : "s"} on file ${hidden === 1 ? "is" : "are"} left out because ${hidden === 1 ? "it is" : "they are"} unverified or interim (MODEL).`,
          { note: true },
        )
      : null,
  ].filter(Boolean);
}

function groupSource(ctx) {
  const views = ctx.students.map(verifiedView);
  const sum = classSummary(views);
  const have = sum.total - sum.missing;
  if (!have) return [P("No verified official ACCESS results are on file for these students.")];
  const latest = ctx.students.map(latestOf).filter(Boolean);
  const dates = latest.map((r) => r.administrationDate).filter(Boolean);
  const range = dates.length
    ? [dates.reduce((a, b) => (a < b ? a : b)), dates.reduce((a, b) => (a > b ? a : b))]
    : null;
  return [
    TBL(
      "Results used in this sheet",
      ["Measure", "Value"],
      [
        ["Students on this sheet", String(sum.total)],
        ["Students with a verified official result", String(have)],
        ["Students with no verified result (left out of every table)", String(sum.missing)],
        [
          "Dates the latest results were given",
          range
            ? range[0] === range[1]
              ? range[0]
              : `${range[0]} to ${range[1]}`
            : "not recorded",
        ],
        ["Assessments and tested grades", sum.groups.map(groupLabel).join("; ")],
      ],
    ),
    P(
      "These results were entered or imported on this device and marked verified by the person who entered them. This studio does not check them against a WIDA score report. Unverified and interim (MODEL) results are not used.",
      { note: true },
    ),
  ];
}

const growthRows = (step) =>
  step.rows
    .filter((r) => r.levelChange != null || r.scaleChange != null)
    .map((r) => [
      r.key,
      f1(r.from.level),
      f1(r.to.level),
      r.levelChange == null ? "—" : sign(r.levelChange),
      testedWords(step, r),
    ]);

function levelsOverallStep(student) {
  return comparableSteps(verifiedView(student))
    .filter((s) => s.levelsComparable)
    .at(-1);
}

export const REPORT_SECTIONS = {
  reportSource: {
    title: "Data source and date",
    build: (ctx) => (ctx.student ? studentSource(ctx) : groupSource(ctx)),
  },
  reportGrowth: {
    title: "Growth between comparable results",
    build(ctx) {
      const steps = comparableSteps(verifiedView(ctx.student));
      if (!steps.length)
        return [
          P(
            officialRecs(ctx.student).length < 2
              ? "Growth cannot be computed: fewer than two verified official results are on file."
              : "Growth cannot be computed: no two verified results are of the same assessment family.",
          ),
        ];
      const out = steps.flatMap((s) => {
        const cap = `${recLabel(s.from)} to ${recLabel(s.to)}`;
        if (!s.levelsComparable && !s.scalesComparable)
          return [P(`${cap}: not compared. ${s.why}`)];
        const rows = growthRows(s);
        return [
          s.levelsComparable ? null : P(`${cap}: levels are not compared. ${s.why}`),
          rows.length
            ? TBL(
                s.levelsComparable ? cap : `${cap}, scale scores only`,
                ["Score", "Before", "After", "Observed change", "More than the margin of error?"],
                s.levelsComparable
                  ? rows
                  : s.rows
                      .filter((r) => r.scaleChange != null)
                      .map((r) => [
                        r.key,
                        String(r.from.scale),
                        String(r.to.scale),
                        `${r.scaleChange > 0 ? "+" : ""}${r.scaleChange}`,
                        testedWords(s, r),
                      ]),
              )
            : null,
        ].filter(Boolean);
      });
      return [
        ...out,
        P(
          "The margin of error (SEM, the standard error of measurement) is how much a score can move by chance. It comes from the score report. This studio tests a change only when scale scores and margins of error were supplied for both results, and it says so when they were not.",
          { note: true },
        ),
      ];
    },
  },
  classDistribution: {
    title: "Students by Overall level",
    build(ctx) {
      const sum = classSummary(ctx.students.map(verifiedView));
      if (!sum.groups.length) return [P("No verified results are on file for these students.")];
      const rows = sum.groups.map((g) => {
        const bins = [0, 0, 0, 0, 0, 0];
        let none = 0;
        for (const { record } of g.records) {
          const lv = record.composites.Overall.level;
          if (isNum(lv)) bins[Math.min(6, Math.max(1, Math.floor(lv))) - 1]++;
          else none++;
        }
        return [groupLabel(g), ...bins.map(String), String(none)];
      });
      return [
        TBL(
          "Number of students at each Overall level",
          ["Assessment and tested grade", "1", "2", "3", "4", "5", "6", "No Overall"],
          rows,
        ),
        P(
          "A student at 3.8 counts under Level 3. Levels are grade-specific, so each row is one tested grade and cut-score version. Counts are not combined across rows.",
          { note: true },
        ),
      ];
    },
  },
  classGrowth: {
    title: "Growth between comparable results",
    build(ctx) {
      const by = new Map();
      let noPair = 0;
      let withResult = 0;
      for (const s of ctx.students) {
        if (!officialRecs(s).length) continue;
        withResult++;
        const step = levelsOverallStep(s);
        const overall = step?.rows.find((r) => r.key === "Overall");
        if (!overall || overall.levelChange == null) {
          noPair++;
          continue;
        }
        const key = `${ASSESSMENTS[step.to.assessmentType].short} ${step.from.academicYear} to ${step.to.academicYear}, grade ${step.to.grade ?? "not recorded"}`;
        if (!by.has(key)) by.set(key, []);
        by.get(key).push(overall);
      }
      if (!by.size)
        return [
          P(
            `Class growth cannot be computed. No student has two verified results of the same assessment, tested grade, scale and cut-score version (${withResult} student${withResult === 1 ? "" : "s"} with a verified result).`,
          ),
        ];
      const rows = [...by.entries()].map(([label, list]) => {
        const tested = list.filter((r) => r.beyondError != null);
        const med = quartiles(list.map((r) => r.levelChange))?.median;
        return [
          label,
          String(list.length),
          String(list.filter((r) => r.levelChange > 0).length),
          String(list.filter((r) => r.levelChange === 0).length),
          String(list.filter((r) => r.levelChange < 0).length),
          isNum(med) ? sign(med) : "—",
          `${tested.filter((r) => r.beyondError).length} of ${tested.length}`,
        ];
      });
      return [
        TBL(
          "Observed change in Overall level",
          [
            "Comparison",
            "Students",
            "Higher",
            "Same",
            "Lower",
            "Median change",
            "Beyond margin of error",
          ],
          rows,
        ),
        P(
          `${noPair} of ${withResult} student${withResult === 1 ? "" : "s"} with a verified result ${noPair === 1 ? "has" : "have"} no earlier result that can be compared (a first result, or a different test, grade or scale). "Beyond margin of error" counts only students whose results carry scale scores and margins of error; the rest are not tested, not "within" it.`,
          { note: true },
        ),
        P(
          "Observed differences between two results are not a trend, and levels are not equal steps.",
          { note: true },
        ),
      ];
    },
  },
  reportNotes: {
    title: "Teacher's notes",
    build: () => [
      FIELD(
        "notes",
        "Teacher's notes",
        "",
        "Type here before you export. The notes stay on this device and appear only in the file you export.",
      ),
    ],
  },
  reportLimits: {
    title: "What this sheet can and cannot tell you",
    build() {
      const items = [
        "This sheet informs a team. It does not decide placement, services or reclassification, and it makes no legal or compliance determination. Those decisions follow your school, district and state process.",
        "Results come from scores a teacher entered or imported on this device and marked verified. A score is one measure on one day. Levels are grade-specific and are not averaged.",
        "Growth appears only between results on the same assessment, scale and cut-score version (and the same tested grade for levels). A change counts as larger than chance only when the score report's margin of error (SEM) was supplied; otherwise the sheet says it was not tested.",
        "Classroom evidence is kept separate from ACCESS scores.",
      ];
      if (!Object.keys(OFFICIAL_CUT_TABLES).length)
        items.splice(
          3,
          0,
          "This studio never turns a scale score into a proficiency level. That needs WIDA's cut-score tables, and none are loaded. Levels are shown as the score report printed them.",
        );
      return [UL(items)];
    },
  },
  familySource: {
    title: { en: "Where these numbers come from", es: "De dónde vienen estos números" },
    build(ctx) {
      const R = REPORT_FAMILY[ctx.lang];
      const rec = latestOf(ctx.student);
      if (!rec) return [P(R.sourceNone)];
      const date = rec.administrationDate ? longDate(rec.administrationDate, ctx.lang) : R.dateNone;
      return [P(R.sourceIntro), P(R.sourceLine(familyTest(rec, ctx.lang), rec.academicYear, date))];
    },
  },
  familyGrowth: {
    title: { en: "How your child has grown", es: "Cómo ha avanzado su hijo o hija" },
    build(ctx) {
      const R = REPORT_FAMILY[ctx.lang];
      const step = comparableSteps(verifiedView(ctx.student)).at(-1);
      if (!step) return [P(R.growthNone)];
      const from = `${step.from.academicYear}`;
      const to = `${step.to.academicYear}`;
      if (!step.levelsComparable)
        return [P(R.growthNotComparable(from, to)), P(R.growthCaution, { note: true })];
      const rows = step.rows.filter((r) => isNum(r.from.level) && isNum(r.to.level));
      if (!rows.length) return [P(R.growthNone)];
      const overall = step.rows.find((r) => r.key === "Overall");
      const chance =
        overall?.beyondError === true
          ? R.growthBeyond
          : overall?.beyondError === false
            ? R.growthWithin
            : null;
      return [
        P(R.growthIntro(from, to)),
        TBL(
          R.growthCaption,
          [
            FAMILY[ctx.lang].colSkill,
            R.colBefore,
            R.colNow,
            R.colChange,
          ],
          rows.map((r) => [
            r.key === "Overall" ? TERMS.Overall[ctx.lang] : domainLabel(r.key, ctx.lang),
            f1(r.from.level),
            f1(r.to.level),
            sign(r.levelChange ?? Math.round((r.to.level - r.from.level) * 10) / 10),
          ]),
        ),
        chance ? P(chance) : null,
        P(R.growthCaution, { note: true }),
      ].filter(Boolean);
    },
  },
  committeeCallout: {
    title: "How to use this sheet",
    build: () => [
      CALL(
        "Bring this sheet to the meeting as one input. It shows verified results and classroom evidence. It does not say what the team should decide, and it is not an official form.",
        "warn",
      ),
    ],
  },
};
