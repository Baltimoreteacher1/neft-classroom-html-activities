import { readFileSync } from "node:fs";

/**
 * Shared topic detection and alignment scoring for family homework.
 */

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "to",
  "of",
  "in",
  "on",
  "for",
  "with",
  "is",
  "are",
  "can",
  "i",
  "we",
  "you",
  "it",
  "this",
  "that",
  "using",
  "use",
  "write",
  "find",
  "solve",
  "graph",
  "show",
  "explain",
  "work",
  "number",
  "numbers",
  "math",
]);

function conceptIntro(config) {
  return config.launch?.conceptIntro || config.explore?.conceptIntro || null;
}

function keyIdea(config) {
  const intro = conceptIntro(config);
  return intro?.keyIdea || intro?.intro || config.contentObjective || config.title || "";
}

/** The topics scripts/homework-visual-labs.mjs actually ships a lab for. A
 *  declared topic with no lab is no better than the fallback. */
const LAB_TOPICS = new Set([
  "exponents",
  "ratios",
  "equations",
  "inequalities",
  "properties",
  "expressions",
  "area",
  "volume",
  "surface-area",
  "statistics",
  "coordinate-plane",
  "number-line",
  "fractions",
  "patterns",
  "division",
  "decimals",
  "factors",
]);

/* The curriculum already DECLARES each standard's topic in
   data/ccss-standards.json, and those ids are the same vocabulary the labs use
   ("coordinate-plane", "number-line", …). Consulted only after every rule below
   has failed, so it changes nothing that already resolves — it just stops a
   lesson falling back to a generic lab when its own standard says what it is
   about. `validate:interactive-alignment` reads the same field for the same
   reason: the standard is read, never inferred from a title. */
let standardTopics = null;
function topicFromStandard(code) {
  if (!code) return null;
  if (!standardTopics) {
    standardTopics = new Map();
    try {
      const url = new URL("../data/ccss-standards.json", import.meta.url);
      const raw = JSON.parse(readFileSync(url, "utf8"));
      /* The registry nests the codes under `standards`; the top level is
         $schema/description/domains/standards. Reading the top level yielded
         one entry called "standards" and every lookup missed. */
      const table = raw && typeof raw === "object" && raw.standards ? raw.standards : raw;
      const entries = Array.isArray(table) ? table : Object.entries(table);
      for (const entry of entries) {
        const [id, value] = Array.isArray(entry) ? entry : [entry.code || entry.id, entry];
        if (id && value && typeof value.topic === "string") standardTopics.set(id, value.topic);
      }
    } catch {
      /* No standards file is not a reason to fail generation; the rules above
         still decide, and the result is the same fallback as before. */
    }
  }
  return standardTopics.get(code) || null;
}

/** Topic id used for visuals, anti-keywords, and alignment. */
export function detectVisualTopic(config) {
  const standard = String(config.standard || "");
  /* A Part 2's own title is "7.1 · Part II" — no mathematics in it at all — so
     every title-driven rule below fell through and the lesson got the generic
     fallback lab. Core 7-1 "Explore Integers and Their Opposites" resolves to
     number-line and 7-5 to coordinate-plane; all seven Unit 7 Part 2 pages
     resolved to `fallback` while those labs sat unused. What session two
     teaches is the sidecar's `sessionTitle` ("Reflecting Points Across the
     Axes"), which is present on all 77 Part 2 notes and on none of the 87 core
     ones — the same discriminator extractLessonKeywords already uses, applied
     to the other half of the problem. */
  const title = String(config.familyNotes?.sessionTitle || config.title || "").toLowerCase();
  const unit = Number(config.unit) || 0;

  /* A lesson whose mathematics no title or standard can name — 10-4 "Math is
     Ingenuity" is gear RATIOS under an MPP standard — may declare its topic in
     the family-note sidecar. Only a topic the labs actually draw counts. */
  const declaredTopic = String(config.familyNotes?.visualTopic || "").trim();
  if (declaredTopic && LAB_TOPICS.has(declaredTopic)) return declaredTopic;

  if (standard === "6.AT.5" || /exponent|power/i.test(title)) return "exponents";
  if (/inequal/i.test(title) || standard === "6.AT.9") return "inequalities";
  if (standard === "5.OA.B.3" || /pattern|sequence/i.test(title)) return "patterns";
  /* Percent is its own visual topic. It shares the rate strand with ratios,
     but families need a percent bar and out-of-100 language for 6.AT.4. */
  if (standard === "6.AT.4" || /percent/i.test(title)) return "percent";
  /* Unit 9 (6.AT.11, two-variable relationships) is equations — y = 2x + 4 in
     a table, on a graph, in words. The 6.AT catch-all further down read it as
     ratios, so 9-1's "Tables of Values" and 9-4's Part 2 drew a ratio table
     captioned "multiply BOTH columns by the same number", which is false for
     every relationship in the unit that has a constant term. */
  if (/equation/i.test(title) || standard === "6.AT.8" || standard === "6.AT.11")
    return "equations";
  // A graphing lesson (e.g. "Graph Ratio Tables") is about plotting on the plane,
  // so the coordinate-plane visual fits better than a ratio table — check before ratios.
  if (/graph/i.test(title) && /ratio|coordinate|plane|plot|ordered pair/i.test(title))
    return "coordinate-plane";
  // Properties of operations (commutative/associative/identity/distributive) is a
  // distinct concept from naming the parts of an expression, even though both can
  // carry standard 6.AT.7. Detect by title so the big-idea visual matches the lesson.
  if (/propert/i.test(title) || /distributive/i.test(title)) return "properties";
  // The standard decides before the algebra title-keywords get a vote. Those
  // keywords are a fallback for lessons whose standard is ambiguous, and read in
  // the other order the bare word "express" is not specific enough to be one:
  // 6-1 and 6-2 are titled "Division Expressions with Fractions and …", matched
  // /express/, and shipped their families an ALGEBRA homework — a Play-tab game
  // asking parents to evaluate 2x at x = 4 and name the coefficient of 5y, a
  // variable-substitution visual lab, and expression vocabulary — in two lessons
  // about dividing fractions. "Numerical expression" is this curriculum's own
  // phrase for exactly what 6.NOS.1 does, so the title can never separate the two.
  if (standard === "6.NOS.1") return "fractions";
  if (
    standard.startsWith("6.AT.6") ||
    standard === "6.AT.7" ||
    standard === "6.AT.7" ||
    /express|algebraic|variable|coefficient|like term|simplif|equivalent expression/i.test(title)
  )
    return "expressions";
  // "ratio" as a WHOLE word. As a prefix it also matches "Rational", and every
  // unit-7 lesson titled "… Rational Numbers …" (7-2, 7-3, 7-4, 7-5) was handed
  // a ratio-table homework — game, visual and guided-notes coaching — for
  // lessons about placing rational numbers on a number line and on the
  // coordinate plane. The 6.AT check above already claims every genuine ratio
  // and percent lesson by standard, so nothing depends on the loose prefix.
  if (standard.startsWith("6.AT") || /\bratios?\b|unit rate|\brate\b|percent/i.test(title))
    return "ratios";
  /* Volume and surface area are claimed BEFORE the unit-5 catch-all. Read the
     other way round, `unit === 5` swallowed the whole geometry unit: 5-5 and
     5-10 ("Volume of Rectangular Prisms", 6.GR.2) and 5-6 through 5-8 (surface
     area, 6.GR.4) all resolved to "area" — ten lessons whose family lab taught
     a different measurement than the lesson. 5-10 is the lesson this repo
     already caught shipping an open-top SURFACE-AREA readout in a volume
     lesson; the topic was wrong underneath it the whole time. 6.GR.1 is the
     genuine area standard and still claims the rest of the unit. */
  if (standard === "6.GR.2" || /volume/i.test(title)) return "volume";
  if (standard === "6.GR.4" || /surface|net\b|pyramid/i.test(title)) return "surface-area";
  if (unit === 5 || standard === "6.GR.1") return "area";
  if (
    standard.startsWith("6.DS") ||
    /box plot|dot plot|histogram|display data|data distribution/i.test(title)
  )
    return "statistics";
  if (/coordinate|quadrant|reflect|distance on/i.test(title)) return "coordinate-plane";
  if (/integer|absolute|rational number/i.test(title)) return "number-line";
  if (standard.startsWith("6.NOS.1") || /fraction|mixed number/i.test(title)) return "fractions";
  if (standard === "6.NOS.2" || (/divide multi/i.test(title) && !/decimal/i.test(title)))
    return "division";
  if (standard === "6.NOS.3" || /decimal/i.test(title)) return "decimals";
  if (standard === "6.NOS.4" || /prime|factor|lcm|gcf|multiple/i.test(title)) return "factors";
  const declared = topicFromStandard(standard);
  if (declared && LAB_TOPICS.has(declared)) return declared;
  return "fallback";
}

/**
 * Which decimal operation a "decimals" lesson is actually about.
 *
 * Standard 6.NOS.3 covers three of them — 2-11 adds and subtracts, 2-12
 * multiplies, 2-7 divides — and detectVisualTopic() collapses all three to the
 * single topic "decimals". That is fine for anything operation-neutral (a
 * hundred grid, a place-value link) but wrong the moment content states a RULE,
 * because the three rules are different and only one of them is "line up the
 * decimal points":
 *
 *   add / subtract → line the points up, then add or subtract as usual
 *   multiply       → ignore the points, multiply as whole numbers, then count
 *                    the decimal places in BOTH factors
 *   divide         → MOVE the point in the divisor until it is whole, and move
 *                    the dividend the same number of places
 *
 * Until this existed, 2-7 and 2-12 both taught the addition rule in their
 * homework big-idea card and their family game — 2-7 in a lesson whose entire
 * point is that you move the point rather than line it up.
 */
export function decimalOperation(config) {
  const title = String(config?.title || "").toLowerCase();
  if (/divid/.test(title)) return "divide";
  if (/multipl/.test(title)) return "multiply";
  return "addsub";
}

/**
 * Which mathematics a "ratios" lesson is actually about.
 *
 * `detectVisualTopic` collapses 68 lessons onto the single topic "ratios" —
 * every lesson in units 3 and 4. That is right for a lab drawing a ratio table,
 * and wrong the moment content STATES something, because the four strands under
 * that one topic teach four different moves:
 *
 *   equivalent  6.AT.1 / 6.AT.3 / 6.AT.3a — scale BOTH parts by the same factor
 *   unit-rate   6.AT.2                    — divide to get the per-one amount
 *   percent     6.AT.4                    — a rate out of 100
 *   convert     6.AT.3c                   — multiply by a conversion rate
 *
 * Until this existed, all 68 pages asked their families the same Skill Power-Up
 * question — a lemonade-and-seltzer EQUIVALENT-ratio question — and coached the
 * same equivalent-ratio misconception. 3-2 Section 3 is a worksheet on dividing
 * to find a unit rate and choosing the better buy; its power-up asked which
 * mixture tastes the same.
 */
export function ratioFocus(config) {
  const standard = String(config?.standard || "");
  const title = String(config?.familyNotes?.sessionTitle || config?.title || "").toLowerCase();
  const objective = String(config?.contentObjective || "").toLowerCase();
  const text = title + " " + objective;
  if (standard === "6.AT.4" || /percent/.test(text)) return "percent";
  if (standard === "6.AT.3c" || /convert|measurement unit/.test(text)) return "convert";
  if (standard === "6.AT.2" || /unit rate|unit price|better (buy|value|deal)/.test(text))
    return "unit-rate";
  return "equivalent";
}

/**
 * The one in-page manipulative that genuinely matches this lesson, or null.
 *
 * The family pages used to ship the same four-tool workbench everywhere. That
 * put fraction strips in statistics homework, coordinate grids in decimal
 * homework, and an addition-oriented place-value chart in decimal multiply /
 * divide lessons. A closed drawer is still part of the lesson's interface, so
 * unrelated tools are not harmless clutter: they suggest the wrong model to a
 * family that opened the drawer because the student was already stuck.
 *
 * Keep this deliberately narrow. Every page still has its lesson-specific
 * visual model and a blank scratchpad; the drawer appears only when one of its
 * purpose-built manipulatives teaches tonight's exact move.
 */
export function homeworkWorkbenchTool(config) {
  const topic = detectVisualTopic(config);
  if (topic === "fractions") return "fractions";
  if (topic === "coordinate-plane") return "coords";
  if (topic === "ratios" && ratioFocus(config) === "equivalent") return "tapes";
  if (topic === "decimals" && decimalOperation(config) === "addsub") return "decimals";
  return null;
}

const TOPIC_KEYWORDS = {
  exponents: ["exponent", "power", "base", "evaluate", "²", "³", "multiply", "repeated"],
  expressions: ["expression", "variable", "coefficient", "term", "evaluate", "algebraic"],
  equations: ["equation", "variable", "equal", "unknown", "represents", "write", "solve"],
  inequalities: [
    "inequality",
    "inequal",
    "graph",
    "number line",
    "solution set",
    "shade",
    "circle",
  ],
  ratios: ["ratio", "equivalent", "table", "compare", "batch", "rate"],
  area: [
    "area",
    "parallelogram",
    "triangle",
    "trapezoid",
    "polygon",
    "composite",
    "base",
    "height",
  ],
  volume: ["volume", "prism", "cubic", "length", "width", "height", "layer"],
  "surface-area": ["surface", "net", "face", "lateral", "pyramid", "prism"],
  statistics: [
    "mean",
    "median",
    "mode",
    "data",
    "statistical",
    "plot",
    "histogram",
    "box",
    "deviation",
  ],
  "coordinate-plane": [
    "coordinate",
    "quadrant",
    "ordered pair",
    "plane",
    "axis",
    "reflect",
    "distance",
  ],
  "number-line": ["integer", "absolute", "compare", "order", "rational", "number line", "negative"],
  fractions: ["fraction", "divide", "mixed", "reciprocal", "numerator", "denominator"],
  division: ["dividend", "divisor", "quotient", "remainder", "divide", "algorithm", "bring down"],
  decimals: ["decimal", "divide", "multiply", "add", "subtract", "place value"],
  factors: ["prime", "factor", "composite", "multiple", "lcm", "gcf", "factorization"],
};

const ANTI_KEYWORDS = {
  exponents: ["ratio", "percent", "area", "volume", "mean", "median"],
  expressions: ["ratio", "percent", "area", "volume", "inequality"],
  equations: ["exponent", "power", "²", "³", "ratio table", "percent", "area", "volume", "mean"],
  inequalities: ["exponent", "power", "ratio table", "percent", "area", "volume"],
  ratios: ["exponent", "equation", "inequality", "area", "volume", "mean"],
  area: ["exponent", "ratio", "equation", "volume", "mean"],
  volume: ["exponent", "ratio", "equation", "area", "mean"],
  "surface-area": ["exponent", "ratio", "equation", "mean"],
  statistics: ["exponent", "equation", "area", "volume", "ratio table"],
  "coordinate-plane": ["exponent", "area", "volume", "prime factor"],
  "number-line": ["exponent", "area", "volume", "ratio table"],
  fractions: ["exponent", "area", "volume", "mean", "equation"],
  division: ["decimal", "exponent", "ratio", "fraction divide", "area", "volume", "coordinate"],
  decimals: ["exponent", "area", "volume", "ratio", "fraction divide"],
  factors: ["exponent", "area", "volume", "equation", "ratio"],
};

export function extractLessonKeywords(config) {
  const topic = detectVisualTopic(config);
  const words = new Set(TOPIC_KEYWORDS[topic] || []);

  for (const v of config.vocabulary || []) {
    for (const part of [v.term, v.termEs, v.definition]) {
      tokenize(part).forEach((t) => words.add(t));
    }
  }

  tokenize(keyIdea(config)).forEach((t) => words.add(t));
  tokenize(config.contentObjective).forEach((t) => words.add(t));
  tokenize(config.title).forEach((t) => words.add(t));

  /* A Part 2 config describes the OTHER session. Its `title` is "6.8 · Part II"
     — no mathematics in it at all — and its objective and vocabulary are
     inherited from day one, so ranking a Part 2's problems on them ranks them
     against the wrong lesson: 6-8-part2 teaches expanding and factoring and was
     scored on commutative/associative properties. What session two actually
     teaches is authored in the family-note sidecar, and `sessionTitle` is
     present on all 77 Part 2 notes and on none of the 87 core ones, so reading
     it here changes nothing for a core lesson. */
  const session = config.familyNotes || {};
  if (session.sessionTitle) {
    for (const part of [session.sessionTitle, session.learningTonight?.en, session.bigIdea?.en]) {
      tokenize(part).forEach((t) => words.add(t));
    }
  }

  return {
    topic,
    keywords: [...words].filter((w) => w.length > 2),
    antiKeywords: ANTI_KEYWORDS[topic] || [],
  };
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9²³]+/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP_WORDS.has(w));
}

export function extractProblemText(problem) {
  if (!problem || typeof problem !== "object") return "";
  const chunks = [
    problem.stem,
    problem.label,
    problem.instructions,
    problem.prompt,
    problem.title,
    problem.equation,
    problem.inequality,
  ];

  if (Array.isArray(problem.choices)) chunks.push(...problem.choices);
  if (Array.isArray(problem.categories)) {
    for (const c of problem.categories) {
      chunks.push(c.label, c.id);
      if (Array.isArray(c.items)) chunks.push(...c.items);
    }
  }
  if (Array.isArray(problem.items)) {
    for (const it of problem.items) {
      chunks.push(typeof it === "string" ? it : it.text);
    }
  }
  if (Array.isArray(problem.pairs)) {
    for (const p of problem.pairs) {
      chunks.push(p.term, p.match);
    }
  }
  if (Array.isArray(problem.rows)) {
    for (const row of problem.rows) {
      if (typeof row === "object") chunks.push(...Object.values(row));
    }
  }
  if (Array.isArray(problem.workedExample)) {
    for (const step of problem.workedExample) chunks.push(step.label, step.work);
  }

  return chunks.filter(Boolean).join(" ");
}

export function scoreTextAlignment(text, { keywords, antiKeywords }) {
  const lower = String(text || "").toLowerCase();
  let score = 0;
  for (const kw of keywords) {
    if (lower.includes(kw.toLowerCase())) score += 2;
  }
  for (const bad of antiKeywords) {
    if (lower.includes(bad.toLowerCase())) score -= 6;
  }
  return score;
}

export function scoreProblemAlignment(problem, lessonMeta) {
  const text = extractProblemText(problem);
  return scoreTextAlignment(text, lessonMeta) + (Number(problem?.homeworkWeight) || 0);
}

export function isPrintableProblem(it) {
  if (!it || typeof it !== "object") return false;
  // Family homework is straight practice — no "find the error" / error-analysis
  // problems. Families want to DO the math, easiest → hardest, not critique a
  // fictional student's mistake.
  return ["multiple-choice", "fill-table", "matching-game", "drag-sort", "open-response"].includes(
    it.type,
  );
}

export function selectAlignedQuickCheckProblems(practice = {}, config = {}) {
  const lessonMeta = extractLessonKeywords(config);
  const onLevel = Array.isArray(practice.onLevel) ? practice.onLevel : [];
  const approaching = Array.isArray(practice.approaching) ? practice.approaching : [];
  const optional = Array.isArray(practice.optional) ? practice.optional : [];
  const extending = Array.isArray(practice.extending) ? practice.extending : [];

  const pool = [...approaching, ...onLevel, ...optional, ...extending].filter(isPrintableProblem);
  const preferredTypes = ["multiple-choice", "drag-sort", "matching-game", "fill-table"];

  const ranked = pool
    .map((p, idx) => ({
      p,
      idx,
      typeBoost: preferredTypes.includes(p.type) ? 3 : 0,
      tierBoost: idx < approaching.length ? 1 : idx < approaching.length + onLevel.length ? 2 : 0,
      align: scoreProblemAlignment(p, lessonMeta),
    }))
    .sort((a, b) => b.align + b.typeBoost + b.tierBoost - (a.align + a.typeBoost + a.tierBoost));

  const TARGET = 6;
  const positive = ranked.filter((r) => r.align >= 0);
  const picked = (positive.length ? positive : ranked).slice(0, TARGET).map((r) => r.p);

  if (picked.length < TARGET) {
    for (const p of pool) {
      if (picked.length >= TARGET) break;
      if (!picked.includes(p)) picked.push(p);
    }
  }

  return picked.slice(0, TARGET);
}

// Extra practice beyond the core Quick Check set, for the "More practice" accordion.
// Returns the rest of the printable pool (best-aligned first), excluding anything
// already shown in `exclude`, capped so the page stays manageable.
export function selectMorePracticeProblems(practice = {}, config = {}, exclude = []) {
  const MAX_MORE = 8;
  const lessonMeta = extractLessonKeywords(config);
  const onLevel = Array.isArray(practice.onLevel) ? practice.onLevel : [];
  const approaching = Array.isArray(practice.approaching) ? practice.approaching : [];
  const optional = Array.isArray(practice.optional) ? practice.optional : [];
  const extending = Array.isArray(practice.extending) ? practice.extending : [];

  const pool = [...approaching, ...onLevel, ...optional, ...extending].filter(isPrintableProblem);
  const remaining = pool.filter((p) => !exclude.includes(p));

  return remaining
    .map((p) => ({ p, align: scoreProblemAlignment(p, lessonMeta) }))
    .sort((a, b) => b.align - a.align)
    .slice(0, MAX_MORE)
    .map((r) => r.p);
}

// Split the core Quick Check set into two clearly-sectioned tiers so families
// practice the concept on EASY problems first, then move to a slightly harder
// challenge set. Difficulty comes straight from the lesson's practice tiers:
//   approaching (easiest, scaffolded) → onLevel → extending (hardest).
// Within each tier we order by topic alignment so the most on-point problems
// surface first. Returns { warmup, challenge } with no overlap.
export function selectTieredQuickCheckProblems(practice = {}, config = {}) {
  const WARMUP_TARGET = 3;
  const CHALLENGE_TARGET = 3;
  const lessonMeta = extractLessonKeywords(config);

  const tier = (key) =>
    (Array.isArray(practice[key]) ? practice[key] : []).filter(isPrintableProblem);
  const approaching = tier("approaching");
  const onLevel = tier("onLevel");
  const optional = tier("optional");
  const extending = tier("extending");

  // Family pages for selected lessons can opt into the teacher-authored order:
  // start with scaffolded approaching problems, then move to on-level problems.
  // Topic-alignment sorting is useful for broad practice pools, but it can put
  // an on-topic stretch question ahead of a prerequisite when families need a
  // predictable step-by-step ramp.
  if (config.familyNotes?.practiceSequence === "approaching-to-on-level") {
    const warmup = approaching.slice(0, WARMUP_TARGET);
    const challenge = onLevel
      .filter((problem) => !warmup.includes(problem))
      .slice(0, CHALLENGE_TARGET);
    return { warmup, challenge };
  }

  // Best-aligned first within a pool, de-duplicated.
  const byAlign = (arr) => {
    const seen = new Set();
    return arr
      .filter((p) => (seen.has(p) ? false : (seen.add(p), true)))
      .map((p) => ({ p, align: scoreProblemAlignment(p, lessonMeta) }))
      .sort((a, b) => b.align - a.align)
      .map((r) => r.p);
  };

  // Easy pool leans on scaffolded "approaching" problems, then on-level basics.
  const easyPool = byAlign([...approaching, ...onLevel, ...optional]);
  // Hard pool leans on "extending" stretch problems, then remaining on-level.
  const hardPool = byAlign([...extending, ...onLevel, ...optional]);

  const warmup = [];
  for (const p of easyPool) {
    if (warmup.length >= WARMUP_TARGET) break;
    warmup.push(p);
  }

  const challenge = [];
  for (const p of hardPool) {
    if (challenge.length >= CHALLENGE_TARGET) break;
    if (!warmup.includes(p)) challenge.push(p);
  }

  // Sparse-tier fallbacks: keep both sections populated when one tier is thin,
  // pulling the hardest leftovers into challenge and easiest leftovers into warmup.
  if (challenge.length < CHALLENGE_TARGET) {
    for (const p of [...easyPool].reverse()) {
      if (challenge.length >= CHALLENGE_TARGET) break;
      if (!warmup.includes(p) && !challenge.includes(p)) challenge.push(p);
    }
  }
  if (warmup.length < WARMUP_TARGET) {
    for (const p of easyPool) {
      if (warmup.length >= WARMUP_TARGET) break;
      if (!warmup.includes(p) && !challenge.includes(p)) warmup.push(p);
    }
  }

  return { warmup, challenge };
}

export function detectVisualMismatch(config, html) {
  const topic = detectVisualTopic(config);
  const checks = {
    exponents: /exponent|Base = \d · Exponent/i.test(html),
    equations: /equation|n \+ \d+ =|variable|equal sign/i.test(html),
    inequalities: /inequal|number line|solution set|shade|open circle/i.test(html),
    expressions: /expression|variable|coefficient|term/i.test(html),
    ratios: /ratio|Ratio Table|equivalent ratio/i.test(html),
    area: /area|parallelogram|triangle|trapezoid|base × height/i.test(html),
    volume: /volume|V = L × W × H|cubic/i.test(html),
    "surface-area": /surface|net|face/i.test(html),
    statistics: /mean|median|data|histogram|box plot/i.test(html),
    "coordinate-plane": /coordinate|quadrant|ordered pair|x-axis/i.test(html),
    "number-line": /integer|absolute value|number line|rational/i.test(html),
    fractions: /fraction|÷|divide|mixed number/i.test(html),
    decimals: /decimal|place value|\.\d+/i.test(html),
    factors: /prime|factor|GCF|LCM|composite/i.test(html),
    fallback: true,
  };

  const introOk = topic === "fallback" || checks[topic];
  const anti = ANTI_KEYWORDS[topic] || [];
  // Ignore inlined <script> bundles (e.g. the shared vocabulary glossary, which quotes
  // "In 2³, the exponent is 3" on every lesson) so wrongTopic inspects the rendered page.
  const visibleHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ");
  let wrongTopic = false;
  if (topic === "equations" || topic === "inequalities") {
    wrongTopic = /Base = \d · Exponent|introduction-to-exponents|2³|Multiply 2 three times/i.test(
      visibleHtml,
    );
  } else if (topic !== "exponents") {
    wrongTopic = /Base = \d · Exponent = \d · Multiply/i.test(visibleHtml);
  }
  for (const bad of anti) {
    if (bad.length > 4 && new RegExp(bad, "i").test(html.slice(0, 8000))) {
      // only flag strong cross-topic signals in visual/header region
    }
  }

  return { topic, introOk, wrongTopic };
}

/* Words a lesson is actually NAMED for — the ones that tell it apart from its
   neighbours, not the vocabulary the whole unit shares. Built from the title and
   the vocabulary terms with the generic mathematical scaffolding removed. */
const GENERIC_SIGNATURE = new Set([
  /* A bridge lesson is titled for its ROLE, not its mathematics — "6.1–6.2 ·
     Extra Practice" reduces to exactly these two words. Left in, they are a
     signature a correct note can never satisfy, and `6-1-6-2-practice` was
     reported as belonging to `6-2-part2` while its note names Lessons 6.1 and
     6.2 and Keep-Change-Flip, which is precisely its own objective. Out, the
     title yields no signature and the detector's existing opt-out for
     topic-free titles takes over. */
  "extra",
  "practice",
  "review",
  "determine",
  "describe",
  "understand",
  "represent",
  "explore",
  "apply",
  "identify",
  "relate",
  "compare",
  "analyze",
  "generate",
  "solve",
  "problem",
  "problems",
  "solving",
  "using",
  "with",
  "their",
  "from",
  "into",
  "within",
  "between",
  "them",
  "then",
  "area",
  "data",
  "number",
  "numbers",
  "value",
  "values",
  "expression",
  "expressions",
  "equation",
  "equations",
  "measure",
  "measures",
  "measurement",
  "measurements",
  "unit",
  "units",
  "system",
  "systems",
  "point",
  "points",
  "line",
  "lines",
  "find",
  "write",
  "evaluate",
  "graph",
  "model",
  "models",
  "same",
  "given",
  "part",
  "whole",
  "percent",
  "percents",
  "percentage",
  "percentages",
  "ratio",
  "ratios",
  "fraction",
  "fractions",
  "digit",
  "algorithm",
  "concepts",
  "relationships",
  "variables",
]);

export function lessonSignatureTerms(config) {
  /* TITLE ONLY, deliberately. Vocabulary is shared across a unit — the trapezoid
     note and the triangle lesson both say "height" and "base" — so including
     vocabulary terms let the shipped defect pass. The title is what distinguishes
     one lesson from its neighbours. Compared with a trailing "s" trimmed so
     "Triangles" matches a note that says "triangle". */
  return [...new Set(tokenize(config.title).map(stemWord))].filter(
    (w) => w.length > 4 && !GENERIC_SIGNATURE.has(w),
  );
}

function stemWord(word) {
  return String(word || "")
    .replace(/(ies)$/, "y")
    .replace(/s$/, "");
}

/* A note is "misfiled" when it names another lesson's distinctive topic and never
   names its own. That relative test is what catches the defect that shipped —
   5-2's note (Area of Triangles) opened with "the area of a trapezoid" — while
   staying quiet about thematic titles like "Math is Beauty", where an absolute
   "must name its own title" rule produced 19 false alarms.

   `lessons` is [{ id, config }] with config.familyNotes already merged. */
/** The lesson a variant belongs to: `6-8-part2` and `6-8-flagship` are both `6-8`. */
function baseLessonOf(id) {
  return String(id || "").replace(/-(?:part2|flagship|group[12]|catchup)$/, "");
}

export function findNoteOwnershipConflicts(lessons) {
  const metas = lessons.map(({ id, config }) => ({
    id,
    config,
    meta: extractLessonKeywords(config),
    signature: lessonSignatureTerms(config),
  }));

  const conflicts = [];
  for (const { id, config, signature } of metas) {
    const note = config.familyNotes;
    if (!note) continue;
    const text = [note.learningTonight?.en, note.bigIdea?.en].filter(Boolean).join(" ").trim();
    if (!text) continue;

    /* Condition 1: the note never names the topic its own title is built on.
       Thematic titles ("Math is Beauty") yield no signature, so they opt out. */
    if (!signature.length) continue;
    if (signature.some((t) => text.toLowerCase().includes(t))) continue;

    /* Condition 2: some OTHER lesson matches the note materially better. Both
       conditions are required because either alone is noisy — sibling lessons
       legitimately share vocabulary (3-6 and 3-10 are both unit conversion),
       and plenty of good notes phrase a title's topic in student words. */
    /* A lesson's own Part 2 is not a rival owner — it is the same lesson, day
       two, and it scores well against day one's note for exactly that reason.
       The gap of 10 below was calibrated on a corpus of core lessons alone;
       once the 76 Part 2 pages joined the sweep, 1-4, 3-5 and 6-15 were each
       reported as belonging to their OWN twin. Rivals are compared by base id
       so the detector keeps asking the question it exists for: is this note
       pasted onto a DIFFERENT lesson? */
    const ownBase = baseLessonOf(id);
    const scored = metas
      .filter((l) => l.id === id || baseLessonOf(l.id) !== ownBase)
      .map((l) => ({ id: l.id, score: scoreTextAlignment(text, l.meta) }))
      .sort((a, b) => b.score - a.score);
    const own = scored.find((s) => s.id === id).score;
    const best = scored[0];
    if (best.id === id || best.score - own < NOTE_OWNERSHIP_GAP) continue;

    conflicts.push({
      id,
      suspectedOwner: best.id,
      ownScore: own,
      bestScore: best.score,
      text: text.slice(0, 90),
    });
  }
  return conflicts;
}

/* Separation measured on the real curriculum: with every note on its correct
   lesson the largest honest gap is 6, while 5-3's trapezoid note pasted onto 5-2
   (the defect that shipped) scores 14 ahead. 10 sits between them. */
export const NOTE_OWNERSHIP_GAP = 10;

export function scoreHomeworkAlignment(config, html) {
  const lessonMeta = extractLessonKeywords(config);
  const { topic, wrongTopic } = detectVisualMismatch(config, html);

  const keyEn = keyIdea(config).toLowerCase();
  const headerSlice = html.slice(0, 12000).toLowerCase();

  let score = 100;
  const issues = [];

  if (wrongTopic) {
    score -= 50;
    issues.push(`Visual explainer shows wrong topic (expected ${topic})`);
  }

  const keywordHits = lessonMeta.keywords.filter((kw) =>
    headerSlice.includes(kw.toLowerCase()),
  ).length;
  if (keywordHits < 2) {
    score -= 15;
    issues.push("Few lesson keywords in intro section");
  }

  /* Stems are bilingual: `<p class="problem-stem"><span class="lang-en">EN</span>
     <span class="lang-es">ES</span></p>`. Capture the whole element and strip
     tags, then keep only the English half — the alignment keywords are English,
     so scoring the Spanish text too would report false misalignment. A stem with
     no Spanish authored has no spans at all and still reads correctly here. */
  const problemStems = [...html.matchAll(/class="problem-stem"[^>]*>([\s\S]*?)<\/p>/g)]
    .map((m) => {
      const en = m[1].match(/<span class="lang-en">([\s\S]*?)<\/span>/);
      return (en ? en[1] : m[1]).replace(/<[^>]*>/g, "").trim();
    })
    .filter(Boolean);
  if (!problemStems.length) {
    score -= 30;
    issues.push("No quick-check problem stems found");
  } else {
    for (const stem of problemStems) {
      const ps = scoreTextAlignment(stem, lessonMeta);
      if (ps < 0) {
        score -= 25;
        issues.push(`Problem stem misaligned: ${stem.slice(0, 60)}…`);
      }
    }
  }

  if (!keyEn || !headerSlice.includes(keyEn.slice(0, 20))) {
    score -= 10;
  }

  /* The curated family note is the FIRST thing a parent reads, and until
     2026-08-11 nothing scored it. Every note in data/family-homework-notes/ was
     still keyed to the pre-renumber lesson ids, so lesson 5-2 ("Determine the
     Area of Triangles") shipped a note teaching trapezoids — and this audit
     reported 84/84 aligned the whole time, because it only ever read the
     generated problems and visuals. Scoring the note against the lesson's own
     keywords is what makes that class of drift fail loudly. */
  const note = config.familyNotes;
  if (note) {
    const noteText = [note.learningTonight?.en, note.bigIdea?.en].filter(Boolean).join(" ").trim();
    if (!noteText) {
      score -= 20;
      issues.push("Family note has no English learning summary");
    } else {
      if (scoreTextAlignment(noteText, lessonMeta) < 0) {
        score -= 50;
        issues.push(`Family note teaches a different topic: ${noteText.slice(0, 70)}…`);
      }
    }
  }

  return { score, issues, topic, critical: wrongTopic || score < 50 };
}
