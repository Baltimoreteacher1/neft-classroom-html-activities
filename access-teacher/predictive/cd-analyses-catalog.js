// The static text of the class-data analyses: the catalog (picker titles and one-line blurbs), the plain-language
// "Explain" help for each, and the recommended set. Re-exported by cd-analyses.js, which holds the calculations.

export const ANALYSES = [
  {
    id: "descriptive",
    title: "Descriptive Snapshot",
    blurb: "Mean, median, range, proficiency rate, and quick class health check.",
  },
  {
    id: "distribution",
    title: "Distribution + Spread",
    blurb: "Histogram, spread bands, and whether scores are clustered or widely varied.",
  },
  {
    id: "standardPriority",
    title: "Priority Standards",
    blurb: "Ranks standards by reteach need and percent below target.",
  },
  {
    id: "growth",
    title: "Growth Trajectory",
    blurb: "Shows first-to-latest progress by class and student.",
  },
  {
    id: "prediction",
    title: "Prediction Analysis",
    blurb: "Projects next likely class and student performance from trend data.",
  },
  {
    id: "correlation",
    title: "Correlation Studio",
    blurb: "Connects scores to another numeric measure, such as attendance.",
  },
  {
    id: "subgroup",
    title: "Subgroup Comparison",
    blurb: "Compares outcomes by class, category, or supplemental group.",
  },
  {
    id: "outliers",
    title: "Outlier Scan",
    blurb: "Finds unusually high or low patterns worth checking.",
  },
  {
    id: "consistency",
    title: "Consistency Check",
    blurb: "Finds students with uneven performance across skills.",
  },
  {
    id: "intervention",
    title: "Group Builder",
    blurb: "Creates practical reteach, guided, monitor, and extension groups.",
  },
  {
    id: "equity",
    title: "Access Gap Check",
    blurb: "Highlights possible access/support gaps between groups.",
  },
  {
    id: "reliability",
    title: "Signal Strength",
    blurb: "Checks whether the data is strong enough to trust for decisions.",
  },
];

export const HELP = {
  descriptive: {
    title: "Descriptive Snapshot",
    body: "This gives the quick health check: average, median, spread, lowest scores, highest scores, and percent meeting the target. It answers, “How is the class doing overall, and how uneven is performance?”",
  },
  distribution: {
    title: "Distribution and Spread",
    body: "This shows where scores cluster. A tight cluster means students are performing similarly. A wide spread means the class likely needs differentiated small-group support.",
  },
  standardPriority: {
    title: "Standard Priority Finder",
    body: "This ranks standards by need using average score and the percent of students below the selected proficiency target. It helps you choose what to reteach first.",
  },
  growth: {
    title: "Growth Trajectory",
    body: "This compares earlier and later assessments. Positive growth suggests instruction or practice is working. Flat or negative growth suggests the skill may need a different reteach approach.",
  },
  prediction: {
    title: "Prediction Analysis",
    body: "This uses a simple trend line from available assessment data to estimate the next likely score. It is not a final judgment about students; it is an early-warning tool for planning.",
  },
  correlation: {
    title: "Correlation Studio",
    body: "Correlation checks whether two number-based measures move together. A value near +1 means they rise together, near -1 means one rises as the other falls, and near 0 means there is little linear relationship.",
  },
  subgroup: {
    title: "Subgroup Comparison",
    body: "This compares average scores across a selected category, such as class period, language level, attendance band, or intervention group. Use it to notice patterns, not to label students.",
  },
  outliers: {
    title: "Outlier Scan",
    body: "This flags students whose scores are unusually far above or below the group pattern. It can reveal students who may need urgent support or enrichment.",
  },
  consistency: {
    title: "Consistency Check",
    body: "This finds students whose performance changes a lot across standards or assessments. Inconsistent scores may mean the student knows some skills but is missing specific prerequisite pieces.",
  },
  intervention: {
    title: "Instructional Group Builder",
    body: "This sorts students into practical teacher groups based on current performance and growth patterns. The groups are a planning suggestion, not a permanent label.",
  },
  equity: {
    title: "Access and Equity Check",
    body: "This looks for gaps between groups so teachers can ask whether access, supports, language demands, attendance, or task format may be affecting performance.",
  },
  reliability: {
    title: "Signal Strength Check",
    body: "This checks whether the data set is strong enough to support confident decisions. Small samples, missing standards, or one-time scores should be treated cautiously.",
  },
};

export const RECOMMENDED = [
  "descriptive",
  "distribution",
  "standardPriority",
  "growth",
  "prediction",
  "intervention",
  "reliability",
];
