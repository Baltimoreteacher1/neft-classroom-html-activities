#!/usr/bin/env node
// Generates the authoritative Curriculum Rive Inventory (JSON + Markdown) from
// data/curriculum-launch-manifest.json, data/practice-studio/*.json,
// data/practice-studio-u4/*.json, and data/learning-labs.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const manifest = JSON.parse(
  readFileSync(join(ROOT, "data/curriculum-launch-manifest.json"), "utf8"),
);

const UNIT_PROFILES = {
  1: {
    riveAsset: null,
    rationale:
      "Math Mindset & Mathematical Practice routines (MPP.1-MPP.6); no manipulative Rive asset needed. Family Practice still uses family-guide.",
    misconceptions: "Treating math as speed or memorization rather than sense-making",
    benefit: "Guide-only support in Family Practice; avoids decorative animation",
    state: "family-guide: mood, stage, progress",
    fallback: "Existing semantic HTML lesson & SVG buddy",
  },
  2: {
    riveAsset: "stats-balance",
    rationale:
      "Dynamic distribution, mean-vs-median fulcrum under outlier shifts, spread, and decimal/division place-value grouping.",
    misconceptions:
      "Confusing mean and median; ignoring how an extreme value pulls the mean more than the median; misaligning decimal place value",
    benefit: "Shows mean fulcrum shifting toward an outlier while median stays anchored",
    state: "meanPos (0..1), medianPos (0..1), outlierPos (0..1), spread (0..1), status",
    fallback: "Interactive SVG dot plot / histogram / box plot + numeric readout",
  },
  3: {
    riveAsset: "ratio-percent",
    rationale:
      "Linked multiplicative scaling across tape diagrams, ratio tables, unit rates, and better-buy comparisons.",
    misconceptions:
      "Additive scaling (adding the same amount to both terms instead of multiplying); inverting unit rate",
    benefit: "Visually distinguishes proportional multiplicative scaling from additive distortion",
    state: "partA (0..1), partB (0..1), percent (0..1), mode (tape|rate_compare), status",
    fallback: "Interactive SVG tape diagram / ratio table + live equation readout",
  },
  4: {
    riveAsset: "ratio-percent",
    rationale: "Hundred-grid, percent bar, benchmark percents, discounts, and finding the whole.",
    misconceptions:
      "Treating a percent as a fixed absolute amount regardless of the whole; confusing percent off with percent paid",
    benefit: "Glides smoothly between equivalent part, whole, and percent-of-100 representations",
    state: "partA (0..1), partB (0..1), percent (0..1), mode (percent), status",
    fallback: "Interactive SVG hundred-grid / percent tape + live readout",
  },
  5: {
    riveAsset: "geometry-morph",
    rationale:
      "Area decomposition (parallelogram-to-rectangle morph, triangle half-area), polygon triangles, and prism/pyramid nets (complements Three.js 3D).",
    misconceptions:
      "Using slanted side length instead of perpendicular height; confusing area with perimeter or surface area with volume",
    benefit:
      "Demonstrates area conservation under decomposition and separates boundary from interior/volume",
    state:
      "baseScale (0..1), heightScale (0..1), morph (0..1), mode (parallelogram|triangle|prism_net), status",
    fallback: "Interactive SVG polygon/net model + Three.js 3D viewer where present",
  },
  6: {
    riveAsset: "algebra-tiles",
    rationale:
      "Fractions, exponents, GCF/LCM regrouping, algebraic expressions, combining like terms, and the distributive property.",
    misconceptions:
      "Distributing only to the variable term (3(x+4) -> 3x+4); combining unlike terms (2x+3 -> 5x); confusing base × exponent with base^exponent",
    benefit:
      "Shows identical groups reorganizing into expanded form and highlights unmatched constant tiles on partial distribution",
    state: "groups (1..6), xScale (0..1), unitScale (0..1), distributed (bool), status",
    fallback: "Interactive SVG area/tile/exponent diagram + symbolic readout",
  },
  7: {
    riveAsset: "number-coord",
    rationale:
      "Signed integers, opposites, absolute value, ordering, coordinate plotting, reflections, and axis-aligned distance.",
    misconceptions:
      "Reversing (x, y) coordinate order; confusing negative position with distance/magnitude; reflecting across the wrong axis",
    benefit:
      "Separates directed position from unsigned distance and previews reflection symmetry live",
    state: "posX (-1..1), posY (-1..1), magnitude (0..1), mode (number_line|coordinate), status",
    fallback: "Interactive SVG number line / coordinate plane + keyboard controls",
  },
  8: {
    riveAsset: "math-balance",
    rationale:
      "One-step equations (addition, subtraction, multiplication, division) and inequalities on a physics-driven balance scale.",
    misconceptions:
      "Operating on only one side of the equation; using the same operation instead of the inverse; reversing inequality boundary",
    benefit:
      "Beam tilt responds smoothly to real left-vs-right difference so students see why equal operations preserve balance",
    state: "tilt (-1..1), leftLoad (0..1), rightLoad (0..1), status, op",
    fallback: "Interactive SVG balance scale / inequality line + exact rational readout",
  },
  9: {
    riveAsset: "number-coord",
    rationale:
      "Two-variable independent/dependent relationships synchronized across input-output models, tables, graphs, and equations.",
    misconceptions:
      "Swapping independent and dependent variables; confusing starting value (intercept) with rate of change (slope)",
    benefit: "Animates input-to-output transformation alongside live table and coordinate graph",
    state: "posX (-1..1), posY (-1..1), magnitude (0..1), mode (io_machine), status",
    fallback: "Interactive SVG coordinate graph + semantic linked value table",
  },
  10: {
    riveAsset: null,
    rationale:
      "End-of-year Capstone / Invention / Mathematical Synthesis projects; no custom Rive manipulative needed. Family Practice uses family-guide where applicable.",
    misconceptions: "Applying isolated procedures without modeling the situation",
    benefit: "Preserves open-ended project focus without decorative animation",
    state: "none",
    fallback: "Existing capstone HTML workspace",
  },
};

function readBench(lessonId) {
  const p1 = join(ROOT, `data/practice-studio/${lessonId}.json`);
  const p2 = join(ROOT, `data/practice-studio-u4/${lessonId}.json`);
  if (existsSync(p1)) {
    const d = JSON.parse(readFileSync(p1, "utf8"));
    return d.bench || null;
  }
  if (existsSync(p2)) {
    const d = JSON.parse(readFileSync(p2, "utf8"));
    return d.bench || d || null;
  }
  return null;
}

const rows = [];
for (const lesson of manifest.lessons || []) {
  const unitNum = Number(lesson.unit);
  const profile = UNIT_PROFILES[unitNum] || UNIT_PROFILES[10];
  const bench = readBench(lesson.id);
  const model = bench?.model ? `${bench.model.kind}:${bench.model.mode}` : "none";
  const hasHomework = Boolean(
    lesson.resources?.homework && existsSync(join(ROOT, `lessons/${lesson.id}/homework.html`)),
  );
  const hasStudio =
    existsSync(join(ROOT, `math/practice-studio/${lesson.id}/index.html`)) ||
    (unitNum === 4 && existsSync(join(ROOT, `data/practice-studio-u4/${lesson.id}.json`)));
  rows.push({
    unit: unitNum,
    unitTitle: `Unit ${unitNum}`,
    lessonId: lesson.id,
    title: lesson.title,
    standard: lesson.standard || "",
    objective: lesson.objective || "",
    activityTypes: [
      hasHomework ? "Family Homework" : null,
      hasStudio ? "Practice & Challenge Studio" : null,
      bench?.lab ? `Learning Lab (${bench.lab})` : null,
    ].filter(Boolean),
    currentVisual: model !== "none" ? `SVG ${model}` : "HTML / static diagram",
    misconceptions: profile.misconceptions,
    riveAsset: profile.riveAsset,
    familyGuide: hasHomework ? "family-guide" : null,
    instructionalBenefit: profile.benefit,
    requiredState: profile.state,
    accessibilityFallback: profile.fallback,
    status: profile.riveAsset ? "integrated" : hasHomework ? "guide-only" : "not-needed",
  });
}

const summary = {
  generatedAt: new Date().toISOString().slice(0, 10),
  totalLessons: rows.length,
  mathRiveIntegrated: rows.filter((r) => r.riveAsset).length,
  familyGuideIntegrated: rows.filter((r) => r.familyGuide).length,
  intentionallyNoMathRive: rows.filter((r) => !r.riveAsset).length,
  assets: [
    "family-guide",
    "math-balance",
    "algebra-tiles",
    "ratio-percent",
    "number-coord",
    "geometry-morph",
    "stats-balance",
  ],
};

writeFileSync(
  join(ROOT, "data/rive-curriculum-inventory.json"),
  `${JSON.stringify({ summary, lessons: rows }, null, 2)}\n`,
);

const md = [
  "# EduWonderLab Curriculum — Rive Interactive Mathematics Inventory",
  "",
  `Generated from \`data/curriculum-launch-manifest.json\` and \`data/practice-studio*/\`.`,
  "",
  `- **Total curriculum lessons audited:** ${summary.totalLessons} (Units 1–10)`,
  `- **Lessons with interactive Rive Math Engine integration:** ${summary.mathRiveIntegrated} (Units 2–9)`,
  `- **Lessons with Rive Family Math Guide integration:** ${summary.familyGuideIntegrated}`,
  `- **Lessons intentionally kept without a Rive math manipulative:** ${summary.intentionallyNoMathRive} (Unit 1 Mathematical Practices & Unit 10 Capstone)`,
  `- **Reusable curriculum Rive assets:** ${summary.assets.map((a) => `\`${a}\``).join(", ")}`,
  "",
  "Every lesson below preserves its authoritative JS math model (`math.mjs` / `models/*.mjs`) and full HTML/SVG + keyboard accessibility fallback.",
  "",
  "| Lesson | Unit | Standard | Activity Types | Current Visual | Rive Asset | Family Guide | Key Misconception Addressed | Status |",
  "|---|---|---|---|---|---|---|---|---|",
  ...rows.map(
    (r) =>
      `| \`${r.lessonId}\` ${r.title.replace(/\|/g, "/")} | U${r.unit} | ${r.standard} | ${r.activityTypes.join(", ") || "Lesson"} | ${r.currentVisual} | ${r.riveAsset ? `\`${r.riveAsset}\`` : "— (not needed)"} | ${r.familyGuide ? "`family-guide`" : "—"} | ${r.misconceptions.split(";")[0]} | ${r.status} |`,
  ),
  "",
].join("\n");

writeFileSync(join(ROOT, "docs/rive/CURRICULUM_INVENTORY.md"), md);
console.log(
  `Wrote inventory: ${summary.totalLessons} lessons (${summary.mathRiveIntegrated} math Rive, ${summary.familyGuideIntegrated} family guide)`,
);
