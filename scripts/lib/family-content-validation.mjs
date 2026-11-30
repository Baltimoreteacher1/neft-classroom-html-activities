import { check } from "@eduwonderlab/engine/core/algebra/index.js";

/** Exact equivalence with the canonical algebra engine; an unreadable or undecidable pair throws so it is never guessed. */
function compareExpressions(left, right) {
  const result = check(left, right);
  if (result.status === "unreadable" || result.status === "unknown")
    throw new Error(result.message);
  return { equivalent: result.status === "equivalent" };
}

const FORBIDDEN_ES_REGISTER =
  /\b(?:usted(?:es)?|vos(?:otros|otras)?|tenéis|mirá|probá|escribí|decime)\b/i;
const FAMILY_IMPERATIVE_AS_STUDENT =
  /\b(?:comparen|prueben|escriban|elijan|calculen|busquen|observen|combinen|revisen|pregunten)\b/i;
const STUDENT_IMPERATIVE_AS_FAMILY =
  /\b(?:compara|prueba|escribe|elige|calcula|busca|observa|combina|revisa|pregunta)\b/i;
const USTED_IMPERATIVE =
  /\b(?:compare|pruebe|escriba|elija|calcule|busque|observe|combine|revise|pregunte)\b/i;

function add(issues, code, path, message) {
  issues.push({ code, path, message });
}

function collectLanguagePairs(value, path = "", found = []) {
  if (!value || typeof value !== "object") return found;
  if (Array.isArray(value)) {
    value.forEach((child, index) => collectLanguagePairs(child, `${path}[${index}]`, found));
    return found;
  }
  if (Object.hasOwn(value, "en") || Object.hasOwn(value, "es")) found.push({ value, path });
  for (const [key, child] of Object.entries(value)) {
    if (key !== "en" && key !== "es")
      collectLanguagePairs(child, path ? `${path}.${key}` : key, found);
  }
  return found;
}

function normalizedPrompt(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("es")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function checkExpression(left, right, code, path, issues) {
  try {
    if (!compareExpressions(left, right).equivalent) {
      add(issues, code, path, `Expected equivalent expressions: ${left} and ${right}.`);
    }
  } catch (error) {
    add(issues, code, path, `Could not verify expressions: ${error.message}`);
  }
}

function checkSpanishRegister(text, audience, path, issues) {
  if (FORBIDDEN_ES_REGISTER.test(text)) {
    add(
      issues,
      "ES_REGISTER_FORBIDDEN",
      path,
      "Use neutral Latin American Spanish without usted, voseo, or vosotros.",
    );
  }
  if (audience === "student" && FAMILY_IMPERATIVE_AS_STUDENT.test(text)) {
    add(
      issues,
      "ES_REGISTER_STUDENT",
      path,
      "Student-facing Spanish uses tú forms, not ustedes commands.",
    );
  }
  if (audience === "family" && STUDENT_IMPERATIVE_AS_FAMILY.test(text)) {
    add(
      issues,
      "ES_REGISTER_FAMILY",
      path,
      "Family-facing Spanish uses ustedes forms, not tú commands.",
    );
  }
  if (audience === "family" && USTED_IMPERATIVE.test(text)) {
    add(
      issues,
      "ES_REGISTER_FAMILY",
      path,
      "Family-facing Spanish uses ustedes, not usted commands.",
    );
  }
}

function collectWorldReferences(source) {
  const refs = [];
  if (source.workedExample)
    refs.push({ id: source.workedExample.storyWorldId, path: "workedExample.storyWorldId" });
  for (const [i, problem] of (source.problems || []).entries()) {
    refs.push({ id: problem.storyWorldId, path: `problems[${i}].storyWorldId` });
  }
  for (const [i, prompt] of (source.familyPrompts || []).entries()) {
    refs.push({ id: prompt.storyWorldId, path: `familyPrompts[${i}].storyWorldId` });
  }
  return refs;
}

export function validateFamilyContentSource(source, { expectedStandard = "6.AT.7" } = {}) {
  const issues = [];
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    return [{ code: "SOURCE_SHAPE", path: "$", message: "Source must be a JSON object." }];
  }
  if (source.schemaVersion !== 1)
    add(issues, "SCHEMA_VERSION", "schemaVersion", "Expected schemaVersion 1.");
  if (source.lessonId !== "6-6" || source.standard !== expectedStandard) {
    add(
      issues,
      "LESSON_STANDARD",
      "lessonId",
      "This pilot source is locked to lesson 6-6 and standard 6.AT.7.",
    );
  }
  if (!source.storyWorld?.id)
    add(issues, "STORY_WORLD_MISSING", "storyWorld.id", "Provide one named story world.");

  for (const { value, path } of collectLanguagePairs(source)) {
    if (!["student", "family", "neutral"].includes(value.audience)) {
      add(
        issues,
        "REGISTER_TAG",
        path,
        "Every bilingual text object needs a student, family, or neutral audience tag.",
      );
    }
    if (value.esStatus !== "needs_review") {
      add(
        issues,
        "ES_REVIEW_STATUS",
        `${path}.esStatus`,
        'New Spanish source text must be tagged "needs_review" until reviewed.',
      );
    }
    for (const language of ["en", "es"]) {
      if (typeof value[language] !== "string" || !value[language].trim()) {
        add(
          issues,
          "LANGUAGE_PARITY",
          `${path}.${language}`,
          `Missing non-empty ${language.toUpperCase()} text.`,
        );
      }
    }
    if (typeof value.es === "string" && value.es.trim()) {
      checkSpanishRegister(value.es, value.audience, `${path}.es`, issues);
    }
  }

  for (const ref of collectWorldReferences(source)) {
    if (!source.storyWorld?.id || ref.id !== source.storyWorld.id) {
      add(
        issues,
        "STORY_WORLD_MIXED",
        ref.path,
        `Expected story world "${source.storyWorld?.id || "(missing)"}".`,
      );
    }
  }

  const promptEntries = [];
  if (source.bigIdea) promptEntries.push({ text: source.bigIdea, path: "bigIdea" });
  if (source.workedExample?.prompt)
    promptEntries.push({ text: source.workedExample.prompt, path: "workedExample.prompt" });
  for (const [i, prompt] of (source.problems || []).entries())
    promptEntries.push({ text: prompt.prompt, path: `problems[${i}].prompt` });
  for (const [i, prompt] of (source.familyPrompts || []).entries())
    promptEntries.push({ text: prompt.text, path: `familyPrompts[${i}].text` });
  for (const language of ["en", "es"]) {
    const seen = new Map();
    for (const item of promptEntries) {
      const key = normalizedPrompt(item.text?.[language]);
      if (!key) continue;
      if (seen.has(key)) {
        add(
          issues,
          "DUPLICATE_PROMPT",
          item.path,
          `Duplicates ${seen.get(key)} in ${language.toUpperCase()}.`,
        );
      } else seen.set(key, item.path);
    }
  }

  const steps = source.workedExample?.steps;
  if (!Array.isArray(steps) || steps.length < 2) {
    add(issues, "WORKED_STEPS", "workedExample.steps", "Provide at least two worked expressions.");
  } else {
    for (let i = 1; i < steps.length; i++) {
      checkExpression(
        steps[i - 1].expression,
        steps[i].expression,
        "WORKED_STEP_MATH",
        `workedExample.steps[${i}].expression`,
        issues,
      );
    }
    checkExpression(
      steps[0].expression,
      source.workedExample.answerExpression,
      "WORKED_ANSWER_MATH",
      "workedExample.answerExpression",
      issues,
    );
    checkExpression(
      steps.at(-1).expression,
      source.workedExample.answerExpression,
      "WORKED_ANSWER_MATH",
      "workedExample.answerExpression",
      issues,
    );
  }

  if (!Array.isArray(source.problems) || source.problems.length === 0) {
    add(issues, "PROBLEMS_MISSING", "problems", "Provide at least one typed practice problem.");
  } else {
    for (const [problemIndex, problem] of source.problems.entries()) {
      const base = `problems[${problemIndex}]`;
      const correct = (problem.choices || []).filter((choice) => choice.correct === true);
      if (correct.length !== 1)
        add(
          issues,
          "ANSWER_CARDINALITY",
          `${base}.choices`,
          "Exactly one choice must be marked correct.",
        );
      for (const [choiceIndex, choice] of (problem.choices || []).entries()) {
        const path = `${base}.choices[${choiceIndex}]`;
        const equivalent = (() => {
          try {
            return compareExpressions(choice.expression, problem.targetExpression).equivalent;
          } catch (error) {
            add(
              issues,
              "ANSWER_MATH",
              `${path}.expression`,
              `Could not verify choice: ${error.message}`,
            );
            return null;
          }
        })();
        if (equivalent !== null && equivalent !== (choice.correct === true)) {
          add(
            issues,
            choice.correct ? "ANSWER_MATH" : "DISTRACTOR_MATH",
            `${path}.expression`,
            "Choice marking does not match exact polynomial equivalence.",
          );
        }
        if (!choice.correct && (!choice.misconception || !String(choice.misconception).trim())) {
          add(
            issues,
            "DISTRACTOR_TAG",
            `${path}.misconception`,
            "Every incorrect choice needs a misconception tag.",
          );
        }
      }
    }
  }

  return issues;
}
