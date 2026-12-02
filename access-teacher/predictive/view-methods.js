// Methods and sources: the plain-language reference behind every number in the Studio. It answers four
// teacher questions: where did this come from, what can it not tell me, why can I not compare these two
// scores, and how strong is the evidence behind a forecast. Content is deterministic and comes from the
// registries (source-registry.js, rules.js, cut-tables.js); nothing here is generated or estimated.
import { CUT_STATUS } from "./cut-tables.js";
import { h, table } from "./dom.js";
import { EXPLAINERS, explainButton } from "./explainers.js";
import { eligibilityTable, summaryFromValidation } from "./model-eligibility.js";
import { NEW_CUTS_YEAR, RULES_VERSION, SCALE_RESET_YEAR } from "./rules.js";
import { READ_DEPTH, SOURCE_REGISTRY, SOURCE_REGISTRY_VERSION } from "./source-registry.js";
import { heading } from "./view-common.js";

const MODES = [
  [
    "Descriptive analysis",
    "Needs one valid current result.",
    "Shows what the report says, as reported. No change, no forecast.",
  ],
  [
    "Comparable growth",
    "Needs two or more results on the same scale.",
    "Shows change with its margin of error. Never across the 2025-26 scale reset.",
  ],
  [
    "Exploratory scenario",
    "Needs a number you choose.",
    "A what-if you set up. It is labeled hypothetical and is not a forecast.",
  ],
  [
    "Validated forecast",
    "Needs a model that passed testing on students it had not seen.",
    "Shown only when the model beat simple benchmarks and its ranges were well calibrated. Otherwise the Studio shows nothing.",
  ],
];

const CLASS_DATA_METHODS = [
  ["Average and median", "Calculated from every score record in view. A student with more records counts more. Records with no student or no readable score are skipped, and the importer says how many."],
  ["Score bands", "Urgent is below the larger of 50 and the target minus 20. Reteach runs up to the target. On track runs from the target to 14 points above it. Extension is 15 points above the target or more. Each heatmap cell shows its band as a word."],
  ["Instructional groups", "Built from each student's average. Intensive is more than 15 points below the target, Guided Practice is within 15 points below it, Monitor is up to 14 points above it, and Extension is 15 or more above it. Groups are for planning and change with every assessment."],
  ["Trends and growth", "Class averages for each assessment window, in the order of the number in its name (Unit 2 before Unit 10). Growth is a student's latest assessment average minus their first."],
  ["Predictions", "A straight-line trend through the assessment averages. It is an early-warning signal and does not pass the held-out testing that the ACCESS forecasts must pass. It is never used to decide services or placement."],
  ["ACCESS levels", "Students join the ACCESS roster by name. Where a name matches, the latest ACCESS levels can be compared with class scores. A name that does not match simply has no ACCESS level."],
];

const CANNOT = [
  [
    "Average the domain levels to get an Overall level.",
    "WIDA builds Overall from weighted scale scores and then converts with cut scores. An average of levels is a different number.",
  ],
  [
    "Compare a 2025-26 or later scale score with an earlier one.",
    `ACCESS was revised and its scale reset in ${SCALE_RESET_YEAR}. ${SCALE_RESET_YEAR} is a new baseline.`,
  ],
  [
    "Treat a proficiency level as an equal-step growth score.",
    "Levels are grade-specific bands. A move from 2.0 to 3.0 is not the same amount of learning at every grade or in every domain.",
  ],
  [
    "Compare levels across the new cut scores.",
    `WIDA's new cut scores apply from ${NEW_CUTS_YEAR}. The same level number before and after does not describe the same performance.`,
  ],
  [
    "Turn MODEL into ACCESS domain scores.",
    "WIDA's concordance covers the Overall Composite only.",
  ],
  [
    "Use a prediction to decide services, placement or reclassification.",
    "These decisions follow state and district procedures and a team. A range is a planning aid.",
  ],
  [
    "Infer a disability or a specific skill gap from a language score.",
    "A score says how a student performed on one assessment. Classroom work shows what to teach next.",
  ],
];

/** Which forecasting models may run for this class's data right now, and why not when they may not. */
function eligibilitySection(ws) {
  const byEra = ws.validations?.Overall || {};
  const eras = Object.values(byEra).filter(Boolean);
  if (!eras.length) return h("p", { class: "pi-note" }, "Not enough comparable history to test any forecasting model, so none runs and no forecast is shown.");
  return h(
    "div",
    {},
    eras.map((v) =>
      h(
        "details",
        { class: "pi-more", open: eras.length === 1 },
        h("summary", {}, `Overall series, ${v.era === "post-2025-reset" ? "scale from 2025-26" : "scale before 2025-26"}: ${v.nTrain ?? 0} training and ${v.nTest ?? 0} test transitions`),
        table(
          "Model eligibility",
          ["Model", "Built", "May run", "Why or why not"],
          eligibilityTable(summaryFromValidation(v)).map((m) => [m.id, m.status === "implemented" ? "Yes" : "Assessed, not built", m.eligible ? "Yes" : "No", (m.reasons || []).join(" ") || "Met every documented requirement."]),
        ),
      ),
    ),
  );
}

export function renderMethods(ws) {
  const sourceRows = SOURCE_REGISTRY.map((s) => [
    h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.title),
    s.published,
    s.assessmentYears,
    READ_DEPTH[s.readDepth],
    h(
      "ul",
      { class: "pi-tight" },
      s.limitations.map((l) => h("li", {}, l)),
    ),
  ]);
  return h(
    "div",
    { class: "pi-stack", "data-view": "methods" },
    h("h2", {}, "Methods and sources"),
    h(
      "p",
      { class: "pi-lead" },
      "Every number in the Studio comes from a stated rule and a stated source. This page says which, how far each source was read, and what it cannot tell you.",
    ),
    h(
      "section",
      { class: "pi-card" },
      heading(3, "How the Studio chooses what to show"),
      h(
        "p",
        {},
        "You do not pick a statistical method. The Studio shows the strongest analysis the evidence supports and says why it stopped there.",
      ),
      table("The four analysis modes", ["Mode", "What it needs", "What you get"], MODES),
    ),
    h(
      "section",
      { class: "pi-card", "data-testid": "explainer-guide" },
      heading(3, "Plain-language guides to the statistics"),
      h("p", { class: "fine" }, "Each one opens a short picture and explanation. The same buttons appear next to the results they explain."),
      h("div", { class: "pi-ex-row" }, Object.entries(EXPLAINERS).map(([id, e]) => explainButton(id, { label: e.title }))),
    ),
    h(
      "section",
      { class: "pi-card" },
      heading(3, "What the Studio will not do"),
      table("Things the Studio refuses, and why", ["It will not", "Why"], CANNOT),
    ),
    h(
      "section",
      { class: "pi-card", "data-cd-methods": "" },
      heading(3, "Class data: how its numbers are made"),
      h("p", {}, "Class data is separate from ACCESS scores. It summarizes the classroom assessment scores you bring in, and it is a planning aid, not a forecast model."),
      table("How Class data works", ["Part", "How it is made"], CLASS_DATA_METHODS),
    ),
    h(
      "section",
      { class: "pi-card" },
      heading(3, "Two kinds of uncertainty"),
      h(
        "p",
        {},
        "A measurement-error band describes how precisely a score that already happened was measured. A prediction interval describes where a future score may land, which also includes the student's own learning and the model's limits. The Studio labels them differently and never swaps them.",
      ),
    ),
    h(
      "section",
      { class: "pi-card", "data-testid": "eligibility" },
      heading(3, "Forecast models and whether they may run"),
      h("p", { class: "fine" }, "A model runs only when it beat the simple benchmarks on students it had not seen, and its ranges held up. Otherwise the Studio abstains. A forecast is never used to decide services, placement or reclassification."),
      eligibilitySection(ws),
    ),
    h(
      "section",
      { class: "pi-card" },
      heading(3, "Proficiency-level tables"),
      table(
        "Scale-to-level tables on file",
        ["Level version", "Status"],
        Object.entries(CUT_STATUS).map(([k, v]) => [k, v.available ? "Loaded" : v.reason]),
      ),
    ),
    h(
      "section",
      { class: "pi-card" },
      heading(3, "Sources"),
      h(
        "p",
        { class: "fine" },
        `Source registry ${SOURCE_REGISTRY_VERSION} · scoring rules ${RULES_VERSION}. 'Read' says how much of each source a person actually read; where a source was not read in full, treat the rule it supports as provisional.`,
      ),
      table(
        "Sources and what they support",
        ["Source", "Published", "Applies to", "How much was read", "Limits"],
        sourceRows,
      ),
    ),
  );
}
