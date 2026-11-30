import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { check, evaluate, parse } from "@eduwonderlab/engine/core/algebra/index.js";
import { toPoly } from "@eduwonderlab/engine/core/algebra/poly.js";
import { eq, parseNumber } from "@eduwonderlab/engine/core/algebra/rational.js";

const fail = (message) => ({ ok: false, message });

function runMathCheck(spec) {
  if (!spec || typeof spec !== "object") return fail("missing check specification");
  if (spec.kind === "equivalent" || spec.kind === "different") {
    const result = check(spec.left, spec.right);
    if (result.status === "unreadable" || result.status === "unknown")
      return fail(`${spec.kind}: expressions are ${result.status}`);
    if (spec.kind === "equivalent" && result.status !== "equivalent")
      return fail(`expected equivalent expressions, got ${result.status}`);
    if (spec.kind === "different" && result.status !== "different")
      return fail(`expected different expressions, got ${result.status}`);
    if (spec.kind === "different" && spec.at !== undefined) {
      const a = evaluate(spec.left, { [spec.variable || "x"]: spec.at });
      const b = evaluate(spec.right, { [spec.variable || "x"]: spec.at });
      if (!a || !b || eq(a, b))
        return fail("declared counterexample does not distinguish expressions");
    }
    return { ok: true };
  }
  if (spec.kind === "combine") {
    if (!Array.isArray(spec.terms) || spec.terms.length < 2 || typeof spec.result !== "string")
      return fail("combine requires at least two terms and a result");
    const sum = spec.terms.map((term) => `(${term})`).join(" + ");
    const result = check(sum, spec.result);
    return result.status === "equivalent"
      ? { ok: true }
      : fail(`combine result is ${result.status}`);
  }
  if (spec.kind === "value-at") {
    const actual = evaluate(spec.expression, spec.values || {});
    const expected = parseNumber(String(spec.expected));
    if (!actual || !expected)
      return fail("value-at contains an unreadable expression or expected value");
    if (!eq(actual, expected))
      return fail(`expected ${spec.expected}, got ${actual.n}/${actual.d}`);
    return { ok: true };
  }
  if (spec.kind === "like-terms") {
    try {
      const a = toPoly(parse(spec.left).ast);
      const b = toPoly(parse(spec.right).ast);
      const like = Boolean(
        a && b && a.size === 1 && b.size === 1 && a.keys().next().value === b.keys().next().value,
      );
      return like === spec.expected
        ? { ok: true }
        : fail(`like-terms classification was ${like}, expected ${spec.expected}`);
    } catch {
      return fail("like-terms check contains an unreadable term");
    }
  }
  return fail(`unknown math check kind: ${String(spec.kind)}`);
}

export function verifyCheckBlock(block) {
  const checks = Array.isArray(block) ? block : [block];
  if (!checks.length) return ["empty check block"];
  return checks.flatMap((spec, i) => {
    const result = runMathCheck(spec);
    return result.ok ? [] : [`check ${i + 1}: ${result.message}`];
  });
}

const plain = (s) =>
  String(s ?? "")
    .toLocaleLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const OTHER_STORY_WORLDS = [
  ["party", /\b(?:party|fiesta|guests?|invitados?|decorations|decoraciones)\b/i],
  ["school-store", /\b(?:school store|tienda escolar|pencils?|lápices|pens|plumas)\b/i],
  ["car-wash", /\b(?:car wash|autolavado|vacuum|aspirar|cars?)\b/i],
  ["fruit", /\b(?:fruit|fruta|bags? of fruit|bolsas? de fruta)\b/i],
  ["tickets", /\b(?:tickets?|boletos?)\b/i],
];

function textValues(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => textValues(item, out));
  else if (value && typeof value === "object")
    for (const [key, item] of Object.entries(value))
      if (key !== "storyWorld" && key !== "check") textValues(item, out);
  return out;
}

function wordList(text) {
  return String(text || "").match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu) || [];
}

function englishSyllables(word) {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return 1;
  if (clean.length <= 3) return 1;
  let count = (clean.match(/[aeiouy]+/g) || []).length;
  if (/[^aeiouy]e$/.test(clean)) count--;
  if (/le$/.test(clean) && clean.length > 2 && !/[aeiouy]le$/.test(clean)) count++;
  return Math.max(1, count);
}

function spanishSyllables(word) {
  const clean = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, "");
  if (!clean) return 1;
  const groups = clean.match(/[aeoáéó]+|[iuü]+|[aeoáéó][iuü]|[iuü][aeoáéó]/g) || [];
  return Math.max(1, groups.length);
}

/** A screening estimate for authored student copy; keep bilingual educator review in the loop. */
function readingIssue(text, lang) {
  const words = wordList(text);
  if (words.length < 12) return null;
  const sentences = Math.max(1, (String(text).match(/[.!?]+/g) || []).length);
  const syllables = words.reduce(
    (sum, word) => sum + (lang === "en" ? englishSyllables(word) : spanishSyllables(word)),
    0,
  );
  const perSentence = words.length / sentences;
  const perWord = syllables / words.length;
  if (lang === "en") {
    const grade = 0.39 * perSentence + 11.8 * perWord - 15.59;
    return grade <= 9.5
      ? null
      : `English Flesch–Kincaid estimate ${grade.toFixed(1)} exceeds Grade 6 guidance`;
  }
  // Fernández-Huerta is an ease score; higher values indicate easier Spanish.
  const ease = 206.84 - 0.6 * perWord * 100 - 1.02 * perSentence;
  return ease >= 50
    ? null
    : `Spanish Fernández–Huerta estimate ${ease.toFixed(1)} is below Grade 6 guidance`;
}

function studentTextPairs(notes, config) {
  const pairs = [];
  const add = (where, en, es) => {
    if (typeof en === "string" || typeof es === "string") pairs.push({ where, en, es });
  };
  add("learningTonight", notes?.learningTonight?.en, notes?.learningTonight?.es);
  add("bigIdea", notes?.bigIdea?.en, notes?.bigIdea?.es);
  (notes?.conceptSteps || []).forEach((item, i) => add(`conceptSteps[${i}]`, item.en, item.es));
  (notes?.tryTogether?.steps || []).forEach((item, i) =>
    add(`tryTogether.steps[${i}]`, item.en, item.es),
  );
  (notes?.basicPractice || []).forEach((item, i) => {
    add(`basicPractice[${i}].stem`, item.stem, item.stemEs);
    add(`basicPractice[${i}].explanation`, item.explanation, item.explanationEs);
  });
  add("powerUp", notes?.corner?.powerUp?.qEn, notes?.corner?.powerUp?.qEs);
  add("transfer", notes?.v3?.transfer?.stem?.en, notes?.v3?.transfer?.stem?.es);
  (notes?.v3?.spiral || []).forEach((item, i) => add(`spiral[${i}]`, item.q?.en, item.q?.es));
  (config?.practice?.optional || []).forEach((item, i) => {
    add(`practice.optional[${i}].stem`, item.stem, item.stemEs);
    add(`practice.optional[${i}].instructions`, item.instructions, item.instructionsEs);
  });
  (config?.warmup?.questions || []).forEach((item, i) => {
    add(`warmup.questions[${i}].stem`, item.stem, item.stemEs);
    add(`warmup.questions[${i}].explanation`, item.explanation, item.explanationEs);
  });
  add("familyCheck.stem", config?.familyCheck?.stem, config?.familyCheck?.stemEs);
  add(
    "familyCheck.explanation",
    config?.familyCheck?.explanation,
    config?.familyCheck?.explanationEs,
  );
  return pairs;
}

export function checkLessonGates({
  notes,
  html = "",
  config = {},
  lessonDir = process.cwd(),
  repoRoot = process.cwd(),
  registerFindings = () => [],
}) {
  const errors = [];
  const recordCheck = (path, item, requiredRoles = ["answer", "distractor"], choiceCount = 0) => {
    if (!item?.check) {
      errors.push(`${path}: missing CAS check block`);
      return;
    }
    for (const message of verifyCheckBlock(item.check)) errors.push(`${path}: ${message}`);
    const roles = new Set(
      (Array.isArray(item.check) ? item.check : [item.check]).map((spec) => spec?.role),
    );
    for (const role of requiredRoles)
      if (!roles.has(role)) errors.push(`${path}: check block is missing ${role} coverage`);
    if (choiceCount) {
      const specs = Array.isArray(item.check) ? item.check : [item.check];
      const indexed = specs.filter((spec) => Number.isInteger(spec?.choiceIndex));
      const indexes = indexed.map((spec) => spec.choiceIndex);
      for (let i = 0; i < choiceCount; i++)
        if (!indexes.includes(i)) errors.push(`${path}: choice ${i} has no CAS check`);
      if (new Set(indexes).size !== indexes.length)
        errors.push(`${path}: duplicate choice CAS check`);
      for (const spec of indexed) {
        const i = spec.choiceIndex;
        const expectedRole = Number.isInteger(item.correctIndex)
          ? i === item.correctIndex
            ? "answer"
            : "distractor"
          : Number.isInteger(item.correctIdx)
            ? i === item.correctIdx
              ? "answer"
              : "distractor"
            : typeof item.choices?.[i]?.correct === "boolean"
              ? item.choices[i].correct
                ? "answer"
                : "distractor"
              : item.items?.[i]?.category
                ? item.items[i].category === "equivalent"
                  ? "answer"
                  : "distractor"
                : item.pairs?.[i]
                  ? "answer"
                  : null;
        if (expectedRole && spec.role !== expectedRole)
          errors.push(`${path}: choice ${i} is tagged ${spec.role}, expected ${expectedRole}`);
      }
    }
  };

  (notes?.basicPractice || []).forEach((item, i) =>
    recordCheck(`basicPractice[${i}]`, item, ["answer", "distractor"], item.choices?.length || 0),
  );
  (notes?.corner?.powerUp ? [notes.corner.powerUp] : []).forEach((item, i) =>
    recordCheck(`powerUp[${i}]`, item, ["answer", "distractor"], item.choices?.length || 0),
  );
  recordCheck(
    "transfer",
    notes?.v3?.transfer,
    ["answer", "distractor"],
    notes?.v3?.transfer?.choices?.length || 0,
  );
  (notes?.v3?.spiral || []).forEach((item, i) =>
    recordCheck(`spiral[${i}]`, item, ["answer", "distractor"], item.options?.length || 0),
  );
  (notes?.conceptSteps || []).forEach((item, i) =>
    recordCheck(`conceptSteps[${i}]`, item, ["worked-step"]),
  );
  const configured = config?.practice?.optional || [];
  configured.forEach((item, i) => {
    const roles = item.type === "multiple-choice" ? ["answer", "distractor"] : ["answer"];
    recordCheck(
      `practice.optional[${i}]`,
      item,
      roles,
      item.choices?.length || item.items?.length || item.pairs?.length || 0,
    );
  });
  const warmups = config?.warmup?.questions || [];
  warmups.forEach((item, i) =>
    recordCheck(
      `warmup.questions[${i}]`,
      item,
      ["answer", "distractor"],
      item.choices?.length || 0,
    ),
  );
  if (config?.familyCheck)
    recordCheck(
      "familyCheck",
      config.familyCheck,
      ["answer", "distractor"],
      config.familyCheck.choices?.length || 0,
    );

  const worlds = new Set();
  const addWorld = (obj) => {
    if (obj?.storyWorld) worlds.add(obj.storyWorld);
  };
  addWorld(notes?.v3);
  (notes?.basicPractice || []).forEach(addWorld);
  addWorld(notes?.corner);
  addWorld(config?.practice);
  configured.forEach(addWorld);
  addWorld(config?.familyCheck);
  warmups.filter((item) => item?.storyWorld).forEach(addWorld);
  if (worlds.size > 1) errors.push(`mixed story worlds: ${[...worlds].sort().join(", ")}`);
  const expectedWorld = notes?.storyWorld || notes?.v3?.storyWorld || config?.practice?.storyWorld;
  const fullSourceText = [...textValues(notes), ...textValues(config)].join(" ");
  for (const [world, pattern] of OTHER_STORY_WORLDS)
    if (expectedWorld !== world && pattern.test(fullSourceText))
      errors.push(
        `mixed story text: found ${world} language in a ${expectedWorld || "untagged"} lesson`,
      );
  const worldSources = [
    ...(notes?.basicPractice || []).map((item, i) => [`basicPractice[${i}]`, item]),
    ["powerUp", notes?.corner?.powerUp],
    ["transfer", notes?.v3?.transfer],
    ...(notes?.v3?.spiral || []).map((item, i) => [`spiral[${i}]`, item]),
    ...(notes?.conceptSteps || []).map((item, i) => [`conceptSteps[${i}]`, item]),
    ...configured.map((item, i) => [`practice.optional[${i}]`, item]),
    ...(config?.familyCheck ? [["familyCheck", config.familyCheck]] : []),
    ...warmups
      .filter((item) => item?.storyWorld)
      .map((item, i) => [`warmup.questions[${i}]`, item]),
  ];
  for (const [path, item] of worldSources) {
    if (!item?.storyWorld) errors.push(`${path}: missing story-world tag`);
    else if (expectedWorld && item.storyWorld !== expectedWorld)
      errors.push(`${path}: story world ${item.storyWorld} differs from ${expectedWorld}`);
  }

  const prompts = [];
  const addPrompt = (where, text) => {
    if (text) prompts.push({ where, text: plain(text) });
  };
  for (const [i, item] of (notes?.basicPractice || []).entries())
    addPrompt(`basicPractice[${i}]`, item.stem);
  addPrompt("powerUp", notes?.corner?.powerUp?.qEn);
  addPrompt("transfer", notes?.v3?.transfer?.stem?.en);
  for (const [i, item] of (notes?.v3?.spiral || []).entries())
    addPrompt(`spiral[${i}]`, item.q?.en);
  configured.forEach((item, i) =>
    addPrompt(`practice.optional[${i}]`, item.stem || item.instructions || item.label),
  );
  warmups.forEach((item, i) => addPrompt(`warmup.questions[${i}]`, item.stem));
  addPrompt("familyCheck", config?.familyCheck?.stem);
  const promptTexts = new Map();
  for (const item of prompts) {
    const previous = promptTexts.get(item.text);
    if (previous) errors.push(`duplicate prompt: ${previous} and ${item.where}`);
    else promptTexts.set(item.text, item.where);
  }

  const bilingual = (en, es, where) => {
    if (typeof en !== "string" || !en.trim() || typeof es !== "string" || !es.trim())
      errors.push(`${where}: missing EN/ES parity`);
    else if (plain(en) === plain(es)) errors.push(`${where}: English and Spanish are identical`);
  };
  if (notes?.spanishReviewStatus !== "needs_review" && notes?.spanishReviewStatus !== "reviewed")
    errors.push("spanishReviewStatus must be needs_review or reviewed");
  for (const pair of studentTextPairs(notes, config)) bilingual(pair.en, pair.es, pair.where);
  (notes?.basicPractice || []).forEach((item, i) => {
    bilingual(item.stem, item.stemEs, `basicPractice[${i}].stem`);
    bilingual(item.explanation, item.explanationEs, `basicPractice[${i}].explanation`);
    if (!Array.isArray(item.choices) || item.choices.length !== item.choicesEs?.length)
      errors.push(`basicPractice[${i}]: choice EN/ES parity mismatch`);
  });
  for (const [path, pair] of [
    ["transfer", notes?.v3?.transfer?.stem],
    ["powerUp", { en: notes?.corner?.powerUp?.qEn, es: notes?.corner?.powerUp?.qEs }],
  ])
    bilingual(pair?.en, pair?.es, path);
  configured.forEach((item, i) => {
    if (item.stem || item.stemEs) bilingual(item.stem, item.stemEs, `practice.optional[${i}].stem`);
    if (item.instructions || item.instructionsEs)
      bilingual(item.instructions, item.instructionsEs, `practice.optional[${i}].instructions`);
    if (item.explanation || item.explanationEs)
      bilingual(item.explanation, item.explanationEs, `practice.optional[${i}].explanation`);
  });
  warmups.forEach((item, i) => {
    if (item.stem || item.stemEs) bilingual(item.stem, item.stemEs, `warmup.questions[${i}].stem`);
    if (item.explanation || item.explanationEs)
      bilingual(item.explanation, item.explanationEs, `warmup.questions[${i}].explanation`);
  });
  if (config?.familyCheck) {
    bilingual(config.familyCheck.stem, config.familyCheck.stemEs, "familyCheck.stem");
    bilingual(
      config.familyCheck.explanation,
      config.familyCheck.explanationEs,
      "familyCheck.explanation",
    );
  }

  for (const [i, item] of (notes?.basicPractice || []).entries())
    for (const result of registerFindings(`6-6.basicPractice[${i}].stemEs`, item.stemEs || ""))
      errors.push(`Spanish register: ${result}`);
  for (const result of registerFindings(
    "6-6.corner.powerUp.qEs",
    notes?.corner?.powerUp?.qEs || "",
  ))
    errors.push(`Spanish register: ${result}`);
  for (const [i, item] of (notes?.conceptSteps || []).entries())
    for (const result of registerFindings(`6-6.conceptSteps[${i}].es`, item.es || ""))
      errors.push(`Spanish register: ${result}`);
  for (const result of registerFindings(
    "6-6.basicPractice[transfer].es",
    notes?.v3?.transfer?.stem?.es || "",
  ))
    errors.push(`Spanish register: ${result}`);
  for (const [i, item] of (notes?.v3?.spiral || []).entries())
    for (const result of registerFindings(`6-6.basicPractice[spiral-${i}].es`, item.q?.es || ""))
      errors.push(`Spanish register: ${result}`);
  for (const [i, item] of warmups.entries())
    for (const result of registerFindings(
      `6-6.basicPractice[warmup-${i}].stemEs`,
      item.stemEs || "",
    ))
      errors.push(`Spanish register: ${result}`);
  for (const result of registerFindings(
    "6-6.basicPractice[familyCheck].stemEs",
    config?.familyCheck?.stemEs || "",
  ))
    errors.push(`Spanish register: ${result}`);

  for (const pair of studentTextPairs(notes, config)) {
    for (const lang of ["en", "es"]) {
      const text = pair[lang];
      if (typeof text !== "string") continue;
      const issue = readingIssue(text, lang);
      if (issue) errors.push(`${pair.where}.${lang}: reading level: ${issue}`);
    }
  }

  const links = [...html.matchAll(/\bhref=["']([^"']+)["']/gi)].map((m) => m[1]);
  if (!html) errors.push("generated homework HTML is missing");
  if (links.some((href) => /^javascript:/i.test(href))) errors.push("link check: script URL found");
  for (const href of links) {
    if (/^(?:https?:|mailto:|tel:|data:|#)/i.test(href)) continue;
    const target = decodeURIComponent(href.split(/[?#]/, 1)[0]).replace(/&amp;/g, "&");
    if (!target) continue;
    const absolute = target.startsWith("/")
      ? resolve(repoRoot, `.${target}`)
      : resolve(lessonDir, target);
    if (!existsSync(absolute) && !existsSync(resolve(absolute, "index.html")))
      errors.push(`link check: missing local target ${href}`);
  }
  if (/<img\b(?![^>]*\balt\s*=)[^>]*>/i.test(html))
    errors.push("alt-text check: image missing alt attribute");
  if (/<img\b[^>]*\balt\s*=\s*["']\s*["']/i.test(html))
    errors.push("alt-text check: empty alt attribute");
  return errors;
}
