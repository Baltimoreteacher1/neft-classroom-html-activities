// MSTAR & Maryland State Assessment anatomy: exact claim weights, content clusters, evidence standards,
// holistic rubrics and embedded tools policy read directly from official MSDE blueprints (see sources.js).
//
// Invariants:
//   1. Every percentage, point total, standard code and tool rule comes from a primary MSDE PDF in sources.js.
//   2. Where MSDE has not published an MSTAR blueprint yet (Science 5 & 8, Social Studies 8, High School MSTAR
//      Integrated Math), `formFor` returns `known: false` with empty chart arrays and states why.
//   3. No cut score, scale score or student probability is implied anywhere in this module.
import { applicableAssessments, prevYear, SUBJECTS } from "./registry.js";

export const BLUEPRINT_VERSION = "2026-12-12.2";

/** Grades and courses with read primary-source blueprints available in the Blueprint Inspector. */
export const BLUEPRINT_SPEC_OPTIONS = Object.freeze({
  math: Object.freeze([
    { key: "math-3", grade: 3, label: "Grade 3" },
    { key: "math-4", grade: 4, label: "Grade 4" },
    { key: "math-5", grade: 5, label: "Grade 5" },
    { key: "math-6", grade: 6, label: "Grade 6" },
    { key: "math-7", grade: 7, label: "Grade 7" },
    { key: "math-8", grade: 8, label: "Grade 8" },
    { key: "math-alg1", grade: 9, course: "algebra-1", label: "Algebra I (MCAP)" },
    { key: "math-geom", grade: 10, course: "geometry", label: "Geometry (MCAP)" },
    { key: "math-alg2", grade: 11, course: "algebra-2", label: "Algebra II (MCAP)" },
  ]),
  ela: Object.freeze([
    { key: "ela-3", grade: 3, label: "Grade 3" },
    { key: "ela-4", grade: 4, label: "Grade 4" },
    { key: "ela-5", grade: 5, label: "Grade 5" },
    { key: "ela-6", grade: 6, label: "Grade 6" },
    { key: "ela-7", grade: 7, label: "Grade 7" },
    { key: "ela-8", grade: 8, label: "Grade 8" },
    { key: "ela-10", grade: 10, label: "Grade 10" },
  ]),
});

/** Facts that hold for every MSTAR form, from the MSDE transition notice (media/27354). */
export const MSTAR_FORM_FACTS = Object.freeze([
  {
    id: "adaptive",
    label: "Test design",
    value: "Multi-stage adaptive",
    detail: "Routes between stages based on stage performance, rather than adapting item by item.",
  },
  {
    id: "length",
    label: "Test length",
    value: "About 25% shorter",
    detail: "Streamlined from legacy MCAP (120 min Math across three 40-min blocks; 210 min ELA/L).",
  },
  {
    id: "results",
    label: "District delivery",
    value: "By June 30",
    detail: "District score files arrive by June 30 after the spring sitting, paired with a family portal.",
  },
  {
    id: "levels",
    label: "Performance levels",
    value: "Set post-administration",
    detail: "Cut scores follow the inaugural spring 2027 standard setting; this lab never invents levels or probabilities.",
  },
]);

const MATH_CLAIMS_35 = Object.freeze([
  { id: "content", label: "Content", share: 56, points: 18, blurb: "Grade-level domains: Number & Operations (NOS), Algebraic Thinking (AT), Geometric Reasoning (GR), Data & Statistics (DS)." },
  { id: "reasoning", label: "Reasoning", share: 22, points: 7, blurb: "Explain, critique and justify mathematical claims; includes one 3-point constructed response." },
  { id: "modeling", label: "Modeling", share: 22, points: 7, blurb: "Formulate, represent and interpret real-world models; includes one 3-point constructed response." },
]);

const MATH_CLAIMS_68 = Object.freeze([
  { id: "content", label: "Content", share: 52, points: 18, blurb: "Grade-level domains (NOS, AT, GR, DS) assessed with 1-point machine-scored items." },
  { id: "reasoning", label: "Reasoning", share: 24, points: 8, blurb: "Explain, critique errors and justify claims; includes one 3-point and one 4-point constructed response (7 of 8 pts)." },
  { id: "modeling", label: "Modeling", share: 24, points: 8, blurb: "Assumptions, variables and context interpretation; includes one 3-point and one 4-point constructed response (7 of 8 pts)." },
]);

const ELA_CLAIMS = Object.freeze([
  { id: "reading", label: "Reading", share: 83, points: 34, blurb: "Reading Informational (RI) and Reading Literature (RL): key ideas, craft/structure + L.4-L.5 vocabulary, integration." },
  { id: "writing", label: "Writing", share: 17, points: 7, blurb: "Written Expression (0-4 pts) + Written Conventions (0-3 pts) scored holistically from text-based prompts." },
]);

const MATH_FORMATS_35 = Object.freeze([
  { id: "mc", label: "Multiple choice & multiple select", range: "60-75% of items", note: "1-point machine-scored items selecting one or several answers." },
  { id: "tei", label: "Technology-enhanced (TEI)", range: "20-35% of items", note: "1-point interactive graphing, drag-and-drop, equation or table items." },
  { id: "cr3", label: "3-point constructed response", range: "2 items (6 pts · 19% of score)", note: "One in Reasoning and one in Modeling, with the embedded Drawing Box below the response box." },
]);

const MATH_FORMATS_68 = Object.freeze([
  { id: "mc", label: "Multiple choice & multiple select", range: "50-65% of items", note: "1-point machine-scored items selecting one or several answers." },
  { id: "tei", label: "Technology-enhanced (TEI)", range: "20-35% of items", note: "1-point interactive coordinate plane, number line, drag or equation items." },
  { id: "cr3", label: "3-point constructed response", range: "2 items (6 pts)", note: "One in Reasoning and one in Modeling; includes the embedded Drawing Box." },
  { id: "cr4", label: "4-point constructed response", range: "2 items (8 pts)", note: "One in Reasoning and one in Modeling; 4 CR items carry 14 of 34 total points (41%)." },
]);

const ELA_FORMATS = Object.freeze([
  { id: "mcss", label: "Multiple choice, single select", range: "75-90% of items", note: "1-point passage comprehension and vocabulary-in-context items." },
  { id: "tei", label: "Multiple select, composite & TEI", range: "10-25% of items", note: "Two-part evidence items, multi-select and technology-enhanced tasks." },
  { id: "writing", label: "Extended written response", range: "7 points (17% of form)", note: "4 points Written Expression + 3 points Written Conventions." },
]);

/** Reasoning (g.R.1-4) and Modeling (g.M.1-6) standards printed across MSTAR Grades 3-8 blueprints. */
export function reasoningModelingStandards(grade = 6) {
  const g = Number.isFinite(Number(grade)) && Number(grade) >= 3 && Number(grade) <= 8 ? Number(grade) : 6;
  return {
    reasoning: [
      { code: `${g}.R.1`, label: "Explain with representations", detail: "Use visual, symbolic, or contextual representations to explain mathematical ideas." },
      { code: `${g}.R.2`, label: "Critique errors & repair", detail: "Identify and critique errors in reasoning, misapplied procedures, or invalid assumptions, and provide a valid alternative." },
      { code: `${g}.R.3`, label: "Coherent chains & counterexamples", detail: "Construct coherent chains of reasoning connecting properties, examples, or counterexamples to support or refute claims." },
      { code: `${g}.R.4`, label: "Generalize patterns & justify", detail: "Identify and extend patterns or regularities to form general rules and justify their validity." },
    ],
    modeling: [
      { code: `${g}.M.1`, label: "Formulate context question", detail: "Formulate a question about a particular context that can be answered using mathematics." },
      { code: `${g}.M.2`, label: "Identify needed info & assumptions", detail: "Determine the information needed and what assumptions must be made to answer a question about a context." },
      { code: `${g}.M.3`, label: "Define variables & constraints", detail: "Represent a context mathematically by selecting concepts, tools, and representations to define variables and constraints." },
      { code: `${g}.M.4`, label: "Compute & predict with model", detail: "Use a mathematical model to perform computations, make predictions, or answer the question posed." },
      { code: `${g}.M.5`, label: "Interpret results in context", detail: "Interpret the results or conclusions of a mathematical model in terms of the original context." },
      { code: `${g}.M.6`, label: "Critique & revise model", detail: "Critique the validity of a model and revise assumptions, representations, or approaches based on new information." },
    ],
  };
}

const KNOWN = {
  "math-3": {
    subject: "math",
    grade: 3,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-math-g3",
    claims: MATH_CLAIMS_35,
    points: 32,
    crPoints: 6,
    items: "34-36",
    minutes: 120,
    sessions: "3 blocks × 40 min",
    formats: MATH_FORMATS_35,
    subclaims: [],
    clusters: [
      { id: "nos", code: "3.NOS.A-F", label: "Number & Operation Sense", range: "28-34%", lo: 28, hi: 34, detail: "Place value, multiplication/division within 100, properties of operations, fractions as numbers." },
      { id: "at", code: "3.AT.A", label: "Algebraic Thinking", range: "9-13%", lo: 9, hi: 13, detail: "Four-operation word problems and arithmetic patterns." },
      { id: "gr", code: "3.GR.A-C", label: "Geometric Reasoning & Measurement", range: "3-9%", lo: 3, hi: 9, detail: "Time, liquid volume, mass, shape attributes, area and perimeter." },
      { id: "ds", code: "3.DS.A", label: "Reasoning & Data Statistics", range: "3-9%", lo: 3, hi: 9, detail: "Represent and interpret scaled picture and bar graphs and line plots." },
    ],
    notes: [
      "Number & Operation Sense carries up to a third of the Grade 3 test (28-34%).",
      "Reasoning (3.R.1-4) and Modeling (3.M.1-6) each contain one 3-point constructed response (6 of 32 points).",
    ],
  },
  "math-4": {
    subject: "math",
    grade: 4,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-math-g4",
    claims: MATH_CLAIMS_35,
    points: 32,
    crPoints: 6,
    items: "34-36",
    minutes: 120,
    sessions: "3 blocks × 40 min",
    formats: MATH_FORMATS_35,
    subclaims: [],
    clusters: [
      { id: "nos", code: "4.NOS.A-F", label: "Number & Operation Sense", range: "28-32%", lo: 28, hi: 32, detail: "Multi-digit place value and arithmetic, factors/multiples, fraction equivalence/operations, decimal notation." },
      { id: "at", code: "4.AT.A", label: "Algebraic Thinking", range: "9-16%", lo: 9, hi: 16, detail: "Multiplicative comparison and multi-step problems with whole numbers." },
      { id: "gr", code: "4.GR.A-C", label: "Geometric Reasoning & Measurement", range: "6-10%", lo: 6, hi: 10, detail: "Unit conversions, area/perimeter, angle measurement, line and angle classification." },
      { id: "ds", code: "4.DS.A", label: "Reasoning & Data Statistics", range: "3-9%", lo: 3, hi: 9, detail: "Represent and interpret fractional data on line plots." },
    ],
    notes: [
      "Content carries 18 of 32 points (56%); Reasoning and Modeling carry 7 points each (22% each).",
      "Reasoning (4.R.1-4) and Modeling (4.M.1-6) each include one 3-point constructed response.",
    ],
  },
  "math-5": {
    subject: "math",
    grade: 5,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-math-g5",
    claims: MATH_CLAIMS_35,
    points: 32,
    crPoints: 6,
    items: "34-36",
    minutes: 120,
    sessions: "3 blocks × 40 min",
    formats: MATH_FORMATS_35,
    subclaims: [],
    clusters: [
      { id: "nos", code: "5.NOS.A-D", label: "Number & Operation Sense", range: "31-38%", lo: 31, hi: 38, detail: "Place value to thousandths, decimal operations, adding/subtracting and multiplying/dividing fractions." },
      { id: "at", code: "5.AT.A-B", label: "Algebraic Thinking", range: "9-13%", lo: 9, hi: 13, detail: "Write and interpret numerical expressions; analyze numerical patterns and relationships." },
      { id: "gr", code: "5.GR.A-D", label: "Geometric Reasoning & Measurement", range: "6-10%", lo: 6, hi: 10, detail: "Measurement conversions, 2D figure hierarchy, volume as multiplication, Quadrant I coordinate graphing." },
      { id: "ds", code: "5.DS.A", label: "Reasoning & Data Statistics", range: "3-9%", lo: 3, hi: 9, detail: "Represent and interpret fractional measurement data." },
    ],
    notes: [
      "Fraction and decimal operations in 5.NOS.A-D carry 31-38% of the entire Grade 5 MSTAR form.",
      "Reasoning (5.R.1-4) and Modeling (5.M.1-6) each include one 3-point constructed response.",
    ],
  },
  "math-6": {
    subject: "math",
    grade: 6,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-math-g6",
    claims: MATH_CLAIMS_68,
    points: 34,
    crPoints: 14,
    items: "29-30",
    minutes: 120,
    sessions: "3 blocks × 40 min",
    formats: MATH_FORMATS_68,
    subclaims: [],
    clusters: [
      { id: "at", code: "6.AT.A-D", label: "Algebraic Thinking", range: "24-29%", lo: 24, hi: 29, detail: "Ratio concepts & reasoning (6.AT.A), algebraic expressions (6.AT.B), one-variable equations/inequalities (6.AT.C), dependent/independent variables (6.AT.D)." },
      { id: "nos", code: "6.NOS.A-C", label: "Number & Operation Sense", range: "8-15%", lo: 8, hi: 15, detail: "Dividing fractions by fractions (6.NOS.A), multi-digit fluency & GCF/LCM (6.NOS.B), rational numbers & absolute value (6.NOS.C)." },
      { id: "ds", code: "6.DS.A-B", label: "Reasoning & Data Statistics", range: "6-12%", lo: 6, hi: 12, detail: "Represent/interpret data (6.DS.A) and summarize distributions by center and variability (6.DS.B)." },
      { id: "gr", code: "6.GR.A", label: "Geometric Reasoning & Measurement", range: "3-9%", lo: 3, hi: 9, detail: "Contextual area, surface area with nets, and prism volume (6.GR.A)." },
    ],
    notes: [
      "Algebraic Thinking (6.AT.A-D: ratios, expressions, equations, variables) is the largest content cluster at 24-29%.",
      "Four constructed-response items (two 3-pt, two 4-pt across 6.R.1-4 and 6.M.1-6) carry 14 of the 34 total points (41.2%).",
      "All Grade 6 sections are calculator-active (Desmos Five-Function) and provide the CR Drawing Box.",
    ],
  },
  "math-7": {
    subject: "math",
    grade: 7,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-math-g7",
    claims: MATH_CLAIMS_68,
    points: 34,
    crPoints: 14,
    items: "29-30",
    minutes: 120,
    sessions: "3 blocks × 40 min",
    formats: MATH_FORMATS_68,
    subclaims: [],
    clusters: [
      { id: "at", code: "7.AT.A-C", label: "Algebraic Thinking", range: "23-30%", lo: 23, hi: 30, detail: "Proportional relationships (7.AT.A), rewriting equivalent expressions by structure (7.AT.B), modeling with equations & inequalities (7.AT.C)." },
      { id: "ds", code: "7.DS.A-C", label: "Reasoning & Data Statistics", range: "9-12%", lo: 9, hi: 12, detail: "Represent data (7.DS.A), compare populations & draw inferences (7.DS.B), probability models & chance events (7.DS.C)." },
      { id: "gr", code: "7.GR.A-B", label: "Geometric Reasoning & Measurement", range: "6-12%", lo: 6, hi: 12, detail: "Scale drawings & geometric figures (7.GR.A); circle, angle, area, surface area & volume formulas in context (7.GR.B)." },
      { id: "nos", code: "7.NOS.A", label: "Number & Operation Sense", range: "3-9%", lo: 3, hi: 9, detail: "Use structure and representations to reason and compute with all rational numbers (7.NOS.A)." },
    ],
    notes: [
      "Proportional relationships, equivalent expressions and linear equations/inequalities (7.AT.A-C) carry 23-30% of the form.",
      "Four constructed-response items across 7.R.1-4 and 7.M.1-6 carry 14 of 34 points (41.2%).",
      "All Grade 7 sections are calculator-active (Desmos Five-Function) and provide the CR Drawing Box.",
    ],
  },
  "math-8": {
    subject: "math",
    grade: 8,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-math-g8",
    claims: MATH_CLAIMS_68,
    points: 34,
    crPoints: 14,
    items: "29-30",
    minutes: 120,
    sessions: "3 blocks × 40 min",
    formats: MATH_FORMATS_68,
    subclaims: [],
    clusters: [
      { id: "at", code: "8.AT.A-D", label: "Algebraic Thinking", range: "30-36%", lo: 30, hi: 36, detail: "Proportional & linear equations (8.AT.A), linear equations/inequalities/systems (8.AT.B), function reasoning (8.AT.C) & function modeling (8.AT.D)." },
      { id: "ds", code: "8.DS.A-C", label: "Reasoning & Data Statistics", range: "6-12%", lo: 6, hi: 12, detail: "Statistical inquiry (8.DS.A), bivariate data comparisons & linear associations (8.DS.B), probability models (8.DS.C)." },
      { id: "gr", code: "8.GR.A-B", label: "Geometric Reasoning & Measurement", range: "6-9%", lo: 6, hi: 9, detail: "Transformations, congruence/similarity conjectures (8.GR.A) and Pythagorean theorem reasoning (8.GR.B)." },
      { id: "nos", code: "8.NOS.A-B", label: "Number & Operation Sense", range: "3-9%", lo: 3, hi: 9, detail: "Irrational numbers (8.NOS.A) and integer exponents / scientific notation (8.NOS.B)." },
    ],
    notes: [
      "Algebraic Thinking (linear equations, systems and functions, 8.AT.A-D) dominates at 30-36% of the Grade 8 MSTAR form.",
      "Four constructed-response items across 8.R.1-4 and 8.M.1-6 carry 14 of 34 points (41.2%).",
      "All Grade 8 sections are calculator-active with the Desmos Scientific Calculator plus physical geometry tools.",
    ],
  },
  "math-alg1": {
    subject: "math",
    grade: 9,
    course: "algebra-1",
    family: "MCAP",
    version: "2022-09-01",
    source: "msde-mcap-math-hs",
    claims: [
      { id: "content", label: "Content", share: 50, points: 24, blurb: "24 machine-scored 1-pt items across Number & Quantity (1), Algebra (12), Functions (9) and Statistics (2)." },
      { id: "reasoning", label: "Reasoning", share: 25, points: 12, blurb: "A1.R.1-A1.R.11: four 1-point items plus two 4-point constructed responses (8 CR pts)." },
      { id: "modeling", label: "Modeling", share: 25, points: 12, blurb: "A1.M.1-A1.M.8: four 1-point items plus two 4-point constructed responses (8 CR pts)." },
    ],
    points: 48,
    crPoints: 16,
    items: "36",
    minutes: null,
    sessions: "Section 1 non-calc · Sections 2-4 graphing calc",
    formats: [
      { id: "mc-tei", label: "1-point machine-scored items", range: "32 of 36 items (32 pts)", note: "24 Content + 4 Reasoning + 4 Modeling machine-scored items." },
      { id: "cr4", label: "4-point constructed response", range: "4 items (16 pts · 33% of score)", note: "Two in Reasoning (A1.R.1-11) and two in Modeling (A1.M.1-8)." },
    ],
    subclaims: [],
    clusters: [
      { id: "alg", code: "A.SSE / A.APR / A.CED / A.REI", label: "Algebra (12 of 24 Content items)", range: "25% of pts", lo: 24, hi: 26, detail: "Structure in expressions, polynomials, creating and solving equations, inequalities and systems." },
      { id: "fn", code: "F.IF / F.BF / F.LE", label: "Functions (9 of 24 Content items)", range: "19% of pts", lo: 18, hi: 20, detail: "Interpreting and building functions; comparing linear, quadratic and exponential models." },
      { id: "stat", code: "S.ID.B-C", label: "Statistics (2 of 24 Content items)", range: "4% of pts", lo: 3, hi: 5, detail: "Two-variable data distributions and linear model interpretation." },
      { id: "num", code: "N.RN.B / N.Q.A", label: "Number & Quantity (1 Content item)", range: "2% of pts", lo: 1, hi: 3, detail: "Rational/irrational properties and quantitative unit reasoning." },
    ],
    notes: [
      "MCAP Algebra I remains active until MSDE publishes a start year for MSTAR Integrated Mathematics.",
      "Half of all points (24 of 48) sit in Reasoning (A1.R.1-11) and Modeling (A1.M.1-8), including four 4-point CRs.",
    ],
  },
  "math-geom": {
    subject: "math",
    grade: 10,
    course: "geometry",
    family: "MCAP",
    version: "2022-09-01",
    source: "msde-mcap-math-hs",
    claims: [
      { id: "content", label: "Content", share: 49, points: 23, blurb: "23 machine-scored 1-pt items across Congruence (7), Similarity & Trig (8), Circles (3), Coordinate Geometry (3), Volume (1), Modeling (1)." },
      { id: "reasoning", label: "Reasoning", share: 25.5, points: 12, blurb: "G.R.1-G.R.8: four 1-point items plus two 4-point constructed responses." },
      { id: "modeling", label: "Modeling", share: 25.5, points: 12, blurb: "G.M.1-G.M.7: four 1-point items plus two 4-point constructed responses." },
    ],
    points: 47,
    crPoints: 16,
    items: "35",
    minutes: null,
    sessions: "Section 1 non-calc · Sections 2-4 graphing calc",
    formats: [
      { id: "mc-tei", label: "1-point machine-scored items", range: "31 of 35 items (31 pts)", note: "23 Content + 4 Reasoning + 4 Modeling machine-scored items." },
      { id: "cr4", label: "4-point constructed response", range: "4 items (16 pts · 34% of score)", note: "Two geometric proof/reasoning CRs and two contextual modeling CRs." },
    ],
    subclaims: [],
    clusters: [
      { id: "srt", code: "G.SRT.A-C", label: "Similarity, Right Triangles & Trig (8 items)", range: "17% of pts", lo: 16, hi: 18, detail: "Similarity transformations, theorems and right-triangle trigonometric ratios." },
      { id: "co", code: "G.CO.A-D", label: "Congruence (7 items)", range: "15% of pts", lo: 14, hi: 16, detail: "Transformations, rigid-motion congruence, geometric theorems and constructions." },
      { id: "c-pe", code: "G.C / G.PE", label: "Circles (3) & Coordinate Equations (3)", range: "13% of pts", lo: 12, hi: 14, detail: "Circle theorems, arc/sector area, and coordinate proofs." },
      { id: "gmd", code: "G.GMD / G.MG", label: "Measurement, Dimension & Modeling (2)", range: "4% of pts", lo: 3, hi: 5, detail: "2D/3D cross-sections, volume formulas and geometric modeling." },
    ],
    notes: [
      "MCAP Geometry remains active during the high-school transition to MSTAR Integrated Mathematics.",
      "16 of 47 points (34%) come from four 4-point constructed responses in G.R.1-8 and G.M.1-7.",
    ],
  },
  "math-alg2": {
    subject: "math",
    grade: 11,
    course: "algebra-2",
    family: "MCAP",
    version: "2022-09-01",
    source: "msde-mcap-math-hs",
    claims: [
      { id: "content", label: "Content", share: 49, points: 23, blurb: "23 machine-scored 1-pt items across Functions & Trig (11), Algebra (8), Number & Complex Systems (3) and Statistics (1)." },
      { id: "reasoning", label: "Reasoning", share: 25.5, points: 12, blurb: "A2.R.1-A2.R.11: four 1-point items plus two 4-point constructed responses." },
      { id: "modeling", label: "Modeling", share: 25.5, points: 12, blurb: "A2.M.1-A2.M.8: four 1-point items plus two 4-point constructed responses." },
    ],
    points: 47,
    crPoints: 16,
    items: "35",
    minutes: null,
    sessions: "Section 1 non-calc · Sections 2-4 graphing calc",
    formats: [
      { id: "mc-tei", label: "1-point machine-scored items", range: "31 of 35 items (31 pts)", note: "23 Content + 4 Reasoning + 4 Modeling machine-scored items." },
      { id: "cr4", label: "4-point constructed response", range: "4 items (16 pts · 34% of score)", note: "Two in Reasoning (A2.R.1-11) and two in Modeling (A2.M.1-8)." },
    ],
    subclaims: [],
    clusters: [
      { id: "fn", code: "F.IF / F.BF / F.LE / F.TF", label: "Functions & Trigonometry (11 items)", range: "23% of pts", lo: 22, hi: 24, detail: "Polynomial, rational, exponential, logarithmic and periodic trigonometric function modeling." },
      { id: "alg", code: "A.SSE / A.APR / A.CED / A.REI", label: "Algebra (8 items)", range: "17% of pts", lo: 16, hi: 18, detail: "Polynomial zeros/factors, rational expressions and equation systems." },
      { id: "num", code: "N.RN / N.Q / N.CN", label: "Real & Complex Numbers (3 items)", range: "6% of pts", lo: 5, hi: 7, detail: "Rational exponents and complex number operations." },
      { id: "stat", code: "S.ID.B", label: "Statistics (1 item)", range: "2% of pts", lo: 1, hi: 3, detail: "Two-variable quantitative data modeling." },
    ],
    notes: [
      "MCAP Algebra II remains active while MSTAR Integrated Mathematics has no published start year.",
    ],
  },
  "ela-3": {
    subject: "ela",
    grade: 3,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-ela-g3",
    claims: ELA_CLAIMS,
    points: 41,
    crPoints: 7,
    items: "35-51",
    minutes: 210,
    sessions: "210 min full form",
    writingStandards: "W.1, W.2, W.3",
    formats: ELA_FORMATS,
    clusters: [],
    subclaims: [
      { id: "ri-key", text: "Informational", code: "RI.1-RI.3", label: "Key ideas and details", range: "14-22%", lo: 14, hi: 22 },
      { id: "ri-craft", text: "Informational", code: "RI.4-RI.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "9-15%", lo: 9, hi: 15 },
      { id: "ri-int", text: "Informational", code: "RI.7-RI.9", label: "Integration of knowledge and ideas", range: "2-5%", lo: 2, hi: 5 },
      { id: "rl-key", text: "Literary", code: "RL.1-RL.3", label: "Key ideas and details", range: "14-22%", lo: 14, hi: 22 },
      { id: "rl-craft", text: "Literary", code: "RL.4-RL.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "9-15%", lo: 9, hi: 15 },
      { id: "rl-int", text: "Literary", code: "RL.7, RL.9", label: "Integration of knowledge and ideas", range: "2-5%", lo: 2, hi: 5 },
      { id: "rf", text: "Foundational", code: "RF.3", label: "Phonics and word recognition", range: "13-15%", lo: 13, hi: 15 },
    ],
    notes: [
      "Grade 3 is the only MSTAR ELA blueprint with a Reading Foundational Skills sub-claim (RF.3, 13-15%).",
      "Writing is 7 of 41 points (4 Expression + 3 Conventions) across W.1, W.2 and W.3.",
    ],
  },
  "ela-4": {
    subject: "ela",
    grade: 4,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-ela-g4-5",
    claims: ELA_CLAIMS,
    points: 41,
    crPoints: 7,
    items: "34-48",
    minutes: 210,
    sessions: "210 min full form",
    writingStandards: "W.1, W.2, W.3",
    formats: ELA_FORMATS,
    clusters: [],
    subclaims: [
      { id: "ri-key", text: "Informational", code: "RI.1-RI.3", label: "Key ideas and details", range: "17-24%", lo: 17, hi: 24 },
      { id: "ri-craft", text: "Informational", code: "RI.4-RI.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "12-20%", lo: 12, hi: 20 },
      { id: "ri-int", text: "Informational", code: "RI.7-RI.9", label: "Integration of knowledge and ideas", range: "2-8%", lo: 2, hi: 8 },
      { id: "rl-key", text: "Literary", code: "RL.1-RL.3", label: "Key ideas and details", range: "17-24%", lo: 17, hi: 24 },
      { id: "rl-craft", text: "Literary", code: "RL.4-RL.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "12-20%", lo: 12, hi: 20 },
      { id: "rl-int", text: "Literary", code: "RL.7, RL.9", label: "Integration of knowledge and ideas", range: "2-8%", lo: 2, hi: 8 },
    ],
    notes: [
      "Grades 4 and 5 weight Informational and Literary reading equally across all three sub-claims.",
      "Writing is 7 of 41 points (4 Expression + 3 Conventions) across W.1, W.2 and W.3.",
    ],
  },
  "ela-5": {
    subject: "ela",
    grade: 5,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-ela-g4-5",
    claims: ELA_CLAIMS,
    points: 41,
    crPoints: 7,
    items: "34-48",
    minutes: 210,
    sessions: "210 min full form",
    writingStandards: "W.1, W.2, W.3",
    formats: ELA_FORMATS,
    clusters: [],
    subclaims: [
      { id: "ri-key", text: "Informational", code: "RI.1-RI.3", label: "Key ideas and details", range: "17-24%", lo: 17, hi: 24 },
      { id: "ri-craft", text: "Informational", code: "RI.4-RI.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "12-20%", lo: 12, hi: 20 },
      { id: "ri-int", text: "Informational", code: "RI.7-RI.9", label: "Integration of knowledge and ideas", range: "2-8%", lo: 2, hi: 8 },
      { id: "rl-key", text: "Literary", code: "RL.1-RL.3", label: "Key ideas and details", range: "17-24%", lo: 17, hi: 24 },
      { id: "rl-craft", text: "Literary", code: "RL.4-RL.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "12-20%", lo: 12, hi: 20 },
      { id: "rl-int", text: "Literary", code: "RL.7, RL.9", label: "Integration of knowledge and ideas", range: "2-8%", lo: 2, hi: 8 },
    ],
    notes: [
      "Grades 4 and 5 weight Informational and Literary reading equally across all three sub-claims.",
      "Writing is 7 of 41 points (4 Expression + 3 Conventions) across W.1, W.2 and W.3.",
    ],
  },
  "ela-6": {
    subject: "ela",
    grade: 6,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-ela-g6-7",
    claims: ELA_CLAIMS,
    points: 41,
    crPoints: 7,
    items: "33-47",
    minutes: 210,
    sessions: "210 min full form",
    writingStandards: "W.1, W.2, W.3",
    formats: ELA_FORMATS,
    clusters: [],
    subclaims: [
      { id: "ri-key-ideas", text: "Informational", code: "RI.1-RI.3", label: "Key ideas and details", range: "22-27%", lo: 22, hi: 27 },
      { id: "ri-craft", text: "Informational", code: "RI.4-RI.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "12-17%", lo: 12, hi: 17 },
      { id: "ri-integration", text: "Informational", code: "RI.7-RI.9", label: "Integration of knowledge and ideas", range: "4-8%", lo: 4, hi: 8 },
      { id: "rl-key-ideas", text: "Literary", code: "RL.1-RL.3", label: "Key ideas and details", range: "17-24%", lo: 17, hi: 24 },
      { id: "rl-craft", text: "Literary", code: "RL.4-RL.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "9-15%", lo: 9, hi: 15 },
      { id: "rl-integration", text: "Literary", code: "RL.7, RL.9", label: "Integration of knowledge and ideas", range: "2-5%", lo: 2, hi: 5 },
    ],
    notes: [
      "Informational text shifts higher in Grades 6-7 (38-52% combined RI vs 28-44% combined RL).",
      "The Writing claim is worth 7 of 41 points (4 Written Expression + 3 Written Conventions) across W.1, W.2 and W.3.",
      "At least 75% of standards within each reporting category are assessed annually.",
    ],
  },
  "ela-7": {
    subject: "ela",
    grade: 7,
    family: "MSTAR",
    version: "2026-09-09",
    source: "msde-mstar-ela-g6-7",
    claims: ELA_CLAIMS,
    points: 41,
    crPoints: 7,
    items: "33-47",
    minutes: 210,
    sessions: "210 min full form",
    writingStandards: "W.1, W.2, W.3",
    formats: ELA_FORMATS,
    clusters: [],
    subclaims: [
      { id: "ri-key-ideas", text: "Informational", code: "RI.1-RI.3", label: "Key ideas and details", range: "22-27%", lo: 22, hi: 27 },
      { id: "ri-craft", text: "Informational", code: "RI.4-RI.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "12-17%", lo: 12, hi: 17 },
      { id: "ri-integration", text: "Informational", code: "RI.7-RI.9", label: "Integration of knowledge and ideas", range: "4-8%", lo: 4, hi: 8 },
      { id: "rl-key-ideas", text: "Literary", code: "RL.1-RL.3", label: "Key ideas and details", range: "17-24%", lo: 17, hi: 24 },
      { id: "rl-craft", text: "Literary", code: "RL.4-RL.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "9-15%", lo: 9, hi: 15 },
      { id: "rl-integration", text: "Literary", code: "RL.7, RL.9", label: "Integration of knowledge and ideas", range: "2-5%", lo: 2, hi: 5 },
    ],
    notes: [
      "Informational text carries 38-52% of the Grades 6-7 form; L.4 and L.5 vocabulary are embedded inside RI and RL Craft & Structure.",
      "The Writing claim is worth 7 of 41 points (4 Written Expression + 3 Written Conventions) across W.1, W.2 and W.3.",
    ],
  },
  "ela-8": {
    subject: "ela",
    grade: 8,
    family: "MSTAR",
    version: "2026-10-23",
    source: "msde-mstar-ela-8-10",
    claims: ELA_CLAIMS,
    points: 41,
    crPoints: 7,
    items: "34-46",
    minutes: 210,
    sessions: "210 min full form",
    writingStandards: "W.1, W.2",
    formats: ELA_FORMATS,
    clusters: [],
    subclaims: [
      { id: "ri-key-ideas", text: "Informational", code: "RI.1-RI.3", label: "Key ideas and details", range: "24-30%", lo: 24, hi: 30 },
      { id: "ri-craft", text: "Informational", code: "RI.4-RI.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "14-20%", lo: 14, hi: 20 },
      { id: "ri-integration", text: "Informational", code: "RI.7-RI.9", label: "Integration of knowledge and ideas", range: "4-8%", lo: 4, hi: 8 },
      { id: "rl-key-ideas", text: "Literary", code: "RL.1-RL.3", label: "Key ideas and details", range: "14-22%*", lo: 14, hi: 22 },
      { id: "rl-craft", text: "Literary", code: "RL.4-RL.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "9-15%", lo: 9, hi: 15 },
      { id: "rl-integration", text: "Literary", code: "RL.7, RL.9", label: "Integration of knowledge and ideas", range: "2-5%", lo: 2, hi: 5 },
    ],
    notes: [
      "Grades 8 & 10 assess ONLY Argument (W.1) and Informative/Explanatory (W.2) in the 7-point Writing claim; Narrative (W.3) is no longer assessed.",
      "Reading Informational rises to 42-58% of the test form.",
      "*Provenance note: MSDE PDF media/27389 prints RL.1-RL.3 as '24% - 22%'; shown as 14-22% so the Reading claim balances to 83%.",
    ],
  },
  "ela-10": {
    subject: "ela",
    grade: 10,
    family: "MSTAR",
    version: "2026-10-23",
    source: "msde-mstar-ela-8-10",
    claims: ELA_CLAIMS,
    points: 41,
    crPoints: 7,
    items: "34-46",
    minutes: 210,
    sessions: "210 min full form (from 2027-28)",
    writingStandards: "W.1, W.2",
    formats: ELA_FORMATS,
    clusters: [],
    subclaims: [
      { id: "ri-key-ideas", text: "Informational", code: "RI.1-RI.3", label: "Key ideas and details", range: "24-30%", lo: 24, hi: 30 },
      { id: "ri-craft", text: "Informational", code: "RI.4-RI.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "14-20%", lo: 14, hi: 20 },
      { id: "ri-integration", text: "Informational", code: "RI.7-RI.9", label: "Integration of knowledge and ideas", range: "4-8%", lo: 4, hi: 8 },
      { id: "rl-key-ideas", text: "Literary", code: "RL.1-RL.3", label: "Key ideas and details", range: "14-22%*", lo: 14, hi: 22 },
      { id: "rl-craft", text: "Literary", code: "RL.4-RL.6, L.4-L.5", label: "Craft, structure and vocabulary", range: "9-15%", lo: 9, hi: 15 },
      { id: "rl-integration", text: "Literary", code: "RL.7, RL.9", label: "Integration of knowledge and ideas", range: "2-5%", lo: 2, hi: 5 },
    ],
    notes: [
      "Grade 10 sits MCAP ELA in 2026-27 (Reading 44 pts, Writing 22 pts) and moves to this MSTAR blueprint in 2027-28.",
      "Writing assesses W.1 (Argument) and W.2 (Informative/Explanatory) only; Narrative W.3 is not assessed.",
      "*Provenance note: MSDE PDF media/27389 prints RL.1-RL.3 as '24% - 22%'; shown as 14-22% so the Reading claim balances to 83%.",
    ],
  },
};

const COURSE_KEY = {
  "algebra-1": "math-alg1",
  geometry: "math-geom",
  "algebra-2": "math-alg2",
};

const UNKNOWN_REASONS = {
  math: "No Maryland state mathematics blueprint applies to this grade without a selected high-school course (Grades 3-8 MSTAR and MCAP Algebra I, Geometry and Algebra II blueprints are loaded).",
  ela: "Maryland tests ELA/L in grades 3-8 and grade 10 (all seven MSTAR blueprints are loaded). Grades K-2, 9, 11 and 12 have no state ELA blueprint.",
  science: "Science joins MSTAR in 2027-28 (grades 5, 8 and high-school Life Science). MSDE has not yet published MSTAR science blueprint percentages, so no chart is fabricated.",
  social: "Social Studies joins MSTAR in 2027-28 (grade 8 and American Government). MSDE has published the Evidence-Based Argument Set (EBAS) and Content CR rubrics (shown below), but not MSTAR percentage weights.",
};

/**
 * The form for one subject and grade (or high-school course): exact MSDE numbers, or why nothing is charted.
 * `family` says which test the numbers belong to, because MCAP and MSTAR are never mixed.
 */
export function formFor({ subject, grade, course = null } = {}) {
  const courseLookup = subject === "math" && course && COURSE_KEY[course] ? COURSE_KEY[course] : null;
  const key = courseLookup || `${subject}-${Number(grade)}`;
  const known = KNOWN[key];
  if (known) return { known: true, key, ...known };
  return {
    known: false,
    family: subject ? "MSTAR" : "unknown",
    key,
    subject,
    grade: grade == null ? null : Number(grade),
    claims: [],
    subclaims: [],
    clusters: [],
    formats: [],
    notes: [],
    reason: UNKNOWN_REASONS[subject] || UNKNOWN_REASONS.math,
  };
}

/** Embedded tools & calculator policy from MSDE Mathematics Assessment Tools Policy v3 (2026-2028, media/27348). */
export function toolsPolicyFor({ subject, grade, course = null } = {}) {
  if (subject !== "math") return null;
  const g = Number(grade);
  if (course && ["algebra-1", "geometry", "algebra-2"].includes(course)) {
    return {
      source: "msde-math-tools-v3",
      calculator: "TI-84 CE or Desmos Graphing Calculator",
      sections: "Section 1 non-calculator · Sections 2, 3 and 4 calculator-active",
      drawingBox: "Embedded Drawing Box below every constructed-response text box.",
      tools: [
        "1/8-inch and centimeter embedded rulers + embedded protractor",
        "Graph paper allowable on all sections",
        course === "geometry" ? "Physical geometry tools allowed: tracing paper, reflection tools, straight edge, compass" : null,
      ].filter(Boolean),
      esolLeverage:
        "Teach multilingual learners to sketch graphs, tables or geometric diagrams in the embedded Drawing Box first, then anchor concise reasoning sentences to labels in their drawing.",
    };
  }
  if (g >= 3 && g <= 5) {
    return {
      source: "msde-math-tools-v3",
      calculator: "Desmos Basic Four-Function / Five-Function Calculator (with √ and %)",
      sections: "Sections 1 & 2* non-calculator · Sections 2* & 3 calculator-active (*Section 2 split)",
      drawingBox: "Embedded Drawing Box below every constructed-response text box.",
      tools: [
        g === 3 ? "Embedded 1/4-inch ruler (no metric ruler or protractor in Grade 3)" : "Embedded 1/8-inch & centimeter rulers + embedded protractor",
        "Graph paper allowable on all sections",
      ],
      esolLeverage:
        "Because Reasoning and Modeling rubrics credit visual representations alongside vocabulary, teach students to draw equal-groups bars, area models or number lines in the Drawing Box.",
    };
  }
  if (g >= 6 && g <= 8) {
    return {
      source: "msde-math-tools-v3",
      calculator: g === 8 ? "Desmos Scientific Calculator" : "Desmos Basic Four-Function / Five-Function Calculator (with √ and %)",
      sections: "ALL sections calculator-active (no non-calculator section in Grades 6-8)",
      drawingBox: "Embedded Drawing Box below every constructed-response text box.",
      tools: [
        "Embedded 1/8-inch & centimeter rulers + embedded protractor",
        "Graph paper allowable on all sections",
        g === 8 ? "Grade 8 physical geometry tools allowed: tracing paper, reflection tools, straight edge, compass" : null,
      ].filter(Boolean),
      esolLeverage:
        "All Grade 6-8 sections allow the embedded calculator, and every CR provides a Drawing Box. Multilingual learners can earn 3-pt and 4-pt rubric credit by pairing a labelled diagram/table with short mathematical claims.",
    };
  }
  return null;
}

/** Holistic scoring rubric summary from official MSDE rubric PDFs (media/27341, 27342, 27390, 26754, 26755). */
export function rubricFor({ subject, grade, course = null } = {}) {
  const g = Number(grade);
  if (subject === "math") {
    const has4pt = g >= 6 || Boolean(course);
    return {
      source: "msde-math-rubrics",
      title: has4pt ? "MSDE Holistic Reasoning & Modeling Rubrics (3-point and 4-point CRs)" : "MSDE Holistic Reasoning & Modeling Rubrics (3-point CRs)",
      totalNote: has4pt
        ? course
          ? "Four 4-point CRs (2 Reasoning + 2 Modeling) = 16 points."
          : "Two 3-point CRs + two 4-point CRs (1 each in Reasoning and Modeling) = 14 of 34 points (41.2% of test)."
        : "Two 3-point CRs (1 Reasoning + 1 Modeling) = 6 of 32 points (18.8% of test).",
      traits: [
        {
          name: has4pt ? "Full credit (3/3 or 4/4 pts)" : "Full credit (3/3 pts)",
          points: has4pt ? "3-4 pts" : "3 pts",
          rule: "Complete, logical reasoning or full modeling cycle communicated with precise representations, symbols, drawings, or mathematical vocabulary. Minor flaws that do not detract from understanding still earn top score.",
        },
        {
          name: "Partial chain (2 pts)",
          points: "2 pts",
          rule: "Partially correct reasoning or partial modeling path (identifies some needed information or attempts model refinement with minor flaws).",
        },
        {
          name: "Correct answer without work (1 pt cap)",
          points: "1 pt",
          rule: "A correct numerical answer with missing or limited work/reasoning is capped at 1 point on both Reasoning and Modeling rubrics.",
        },
      ],
      esolTakeaway:
        "MSDE scores holistically on what is included rather than grammar errors, and explicitly accepts drawings, symbols and representations. Never leave a CR as a bare number (capped at 1 pt): pair a labelled visual with 'because / so' reasoning.",
    };
  }
  if (subject === "ela") {
    const noNarrative = g === 8 || g === 10;
    return {
      source: "msde-ela-holistic-rubrics",
      title: `MSDE Holistic Writing Rubric (${noNarrative ? "W.1 Argument & W.2 Informative" : "W.1 Argument, W.2 Informative & W.3 Narrative"})`,
      totalNote: "7 points total on MSTAR (17% of the 41-point form), scored across two traits:",
      traits: [
        {
          name: "Written Expression",
          points: "0-4 pts",
          rule: "Full comprehension of explicit and inferential passage ideas, clear claim/topic development, text-based evidence, coherent organization and task-appropriate style.",
        },
        {
          name: "Written Conventions",
          points: "0-3 pts",
          rule: "Command of standard English at grade-appropriate complexity. Score 3 allows minor errors that do not impede meaning; Score 2 allows occasional errors where meaning is still understood.",
        },
      ],
      esolTakeaway:
        "Expression carries 4 of the 7 writing points, and Conventions Score 2-3 tolerates minor English mechanics errors when meaning is clear. Prioritize passage comprehension, quotation integration and transition structure before surface editing.",
    };
  }
  if (subject === "social" && (g === 8 || course === "government" || g >= 9)) {
    const isGov = course === "government" || g >= 9;
    return {
      source: "msde-ss-rubrics",
      title: isGov ? "Maryland American Government EBAS & Content Rubrics" : "Maryland Grade 8 Social Studies EBAS & Content Rubrics",
      totalNote: isGov
        ? "5-point Evidence-Based Argument Set (EBAS) rubric + 4-point Content Constructed Response rubric."
        : "2-point Sourcing EBAS rubric + 4-point Compelling Question EBAS rubric + 4-point US History Content CR rubric.",
      traits: isGov
        ? [
            { name: "EBAS Multi-Source Argument", points: "0-5 pts", rule: "Comprehensive claim addressing the compelling question with full synthesis across multiple sources and explicit claim-evidence connection." },
            { name: "Content Constructed Response", points: "0-4 pts", rule: "Answers both prompt bullets with detailed government knowledge and stimulus evidence." },
          ]
        : [
            { name: "EBAS Sourcing & Corroboration", points: "0-2 pts", rule: "Accurately sources, contextualizes or corroborates sources and explains thinking with source evidence." },
            { name: "EBAS Compelling Question Claim", points: "0-4 pts", rule: "Develops a claim, integrates evidence from appropriate sources and connects evidence to the claim with reasoning." },
            { name: "US History Content CR", points: "0-4 pts", rule: "Addresses both bullets with details and applies stimulus evidence." },
          ],
      esolTakeaway:
        "On EBAS items, referencing a source without connecting it to the claim caps the response at 1 point. Teach explicit sourcing + reasoning connectors ('Source A is reliable/limited because…; this supports the claim that…').",
    };
  }
  return null;
}

/** Structural contrast between legacy MCAP and MSTAR, using only published MSDE facts. */
export function mstarShiftFor({ subject, grade } = {}) {
  const g = Number(grade);
  if (subject === "math") {
    return [
      { label: "Delivery & length", before: "Legacy MCAP fixed/sectioned form", after: "MSTAR multi-stage adaptive · 120 min (~25% shorter)" },
      {
        label: "Constructed-response weight",
        before: "Separate Content, Reasoning & Modeling subclaims",
        after: g >= 6 && g <= 8 ? "34 pts total: 18 Content + 8 Reasoning + 8 Modeling (14 pts = 41% in 4 CRs)" : "32 pts total: 18 Content + 7 Reasoning + 7 Modeling (6 pts = 19% in 2 CRs)",
      },
      {
        label: "Calculator & tools (G6-8)",
        before: "Mixed non-calculator and calculator units",
        after: g >= 6 && g <= 8 ? "All sections calculator-active + embedded CR Drawing Box" : "Split calculator sections + embedded CR Drawing Box",
      },
    ];
  }
  if (subject === "ela") {
    return [
      { label: "Claim point balance", before: "Legacy MCAP (G4-8 & 10): Reading 44 pts (67%) · Writing 22 pts (33%)", after: "MSTAR: Reading 34 pts (83%) · Writing 7 pts (17%) = 41 pts in 210 min" },
      {
        label: "Assessed writing genres",
        before: "Paired-passage literary & informational performance tasks (W.1-W.3)",
        after: g === 8 || g === 10 ? "W.1 Argument & W.2 Informative only (Narrative W.3 removed in G8 & 10)" : "W.1 Argument, W.2 Informative & W.3 Narrative (4 Expression + 3 Conventions)",
      },
      { label: "Vocabulary placement", before: "Reported within Reading/Language tasks", after: "L.4 & L.5 vocabulary embedded inside RI and RL Craft & Structure sub-claims" },
    ];
  }
  return [
    { label: "Transition timing", before: "MCAP administered through 2026-27", after: "Moves to MSTAR in 2027-28 (Phase 2)" },
    { label: "Adaptive delivery", before: "Legacy MCAP delivery", after: "Multi-stage adaptive design, ~25% shorter, results to districts by June 30" },
  ];
}

/** Does the claim list add up to a whole test and to its points? Used by the tests and by the panel footnote. */
export function claimsBalance(claims) {
  const share = claims.reduce((s, c) => s + c.share, 0);
  const points = claims.reduce((s, c) => s + c.points, 0);
  return { share, points, whole: share === 100 };
}

/**
 * The phase-in strip: one row per school year around the transition, with the test that applied to this subject
 * and grade in that year. Derived from the registry, so the picture follows the rule and nothing else.
 */
export function timelineFor({ subject, grade, schoolYear, span = 4, courses = [] }) {
  if (!schoolYear) return { rows: [], note: "Choose a school year to see which test applies." };
  const years = [];
  let y = schoolYear;
  for (let i = 0; i < 2; i += 1) y = prevYear(y);
  for (let i = 0; i < span; i += 1) {
    years.push(y);
    if (i < span - 1) {
      const start = Number(String(y).slice(0, 4)) + 1;
      y = `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
    }
  }
  const rows = years.map((year) => {
    const rows_ = applicableAssessments({ grade: grade ?? 7, schoolYear: year, subjects: [subject], courses });
    const row = rows_[0] || null;
    const entry = row?.entry || null;
    return {
      year,
      current: year === schoolYear,
      family: entry?.family || "none",
      short: entry?.short || (row?.status === "none" ? "No state test" : "Not scheduled"),
      status: row?.status || "none",
      note: row?.note || "",
      pending: Boolean(entry?.pending),
    };
  });
  return {
    rows,
    note: `${SUBJECTS[subject]?.label || "This subject"}: the strip shows the state assessment that applies by school year. A year with no test still gets instructional readiness.`,
  };
}

/** The WIDA cluster a grade sits in. Wording from the 2020 Edition structure, no new claim. */
export function widaCluster(grade) {
  const g = Number(grade);
  if (!Number.isFinite(g)) return "grade cluster not recorded";
  if (g <= 1) return "WIDA grades K-1";
  if (g <= 3) return "WIDA grades 2-3";
  if (g <= 5) return "WIDA grades 4-5";
  if (g <= 8) return "WIDA grades 6-8";
  if (g <= 12) return "WIDA grades 9-12";
  return "grade cluster not recorded";
}

/** A one-line identity for the assessment card: family, grade and school year, no score. */
export function assessmentLine({ entry, schoolYear, grade }) {
  if (!entry) return { family: "none", text: `No Maryland state test at grade ${grade ?? "—"} in ${schoolYear}.` };
  const when = entry.pending
    ? "announced, no start year published"
    : entry.phasesOut
      ? "phasing out, no final year published"
      : entry.years?.from && entry.years.to
        ? `administered ${entry.years.from} to ${entry.years.to}`
        : entry.years?.from
          ? `administered from ${entry.years.from}`
          : entry.years?.to
            ? `administered through ${entry.years.to}`
            : "schedule not published";
  return { family: entry.family, text: `${entry.label} — ${when}.` };
}
