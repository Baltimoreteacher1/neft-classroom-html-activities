import { existsSync, readFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
export const curiosityManifest = read("../../data/practice-studio/curiosity.json");

const graph = read("../../data/practice-studio/skill-graph.json");
const graphById = new Map(graph.lessons.map((lesson) => [lesson.id, lesson]));
const modelKeys = {
  "unit-rate": ["rateA", "rateB", "reverseA", "reverseB"],
  discount: ["saveA", "saveB", "finalA", "finalB"],
  "tile-groups": [],
};

function check(condition, detail) {
  if (!condition) throw new Error(`Curiosity content: ${detail}`);
}

function bilingual(value, detail) {
  check(
    ["en", "es"].every((lang) => typeof value?.[lang] === "string" && value[lang].trim()),
    detail,
  );
}

function integer(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function validateOperands(model, operands, id) {
  if (model === "tile-groups") {
    check(
      operands?.length === 3 &&
        integer(operands[0], 2, 6) &&
        integer(operands[1], 1, 12) &&
        /^[a-z]$/.test(operands[2]),
      `${id} needs bounded equal groups and a variable`,
    );
  } else {
    check(
      operands?.length === 2 &&
        operands.every(
          (pair) => pair?.length === 2 && integer(pair[0], 1, 100) && integer(pair[1], 1, 100),
        ),
      `${id} needs two positive pairs`,
    );
  }
}

function validateQuestion(question, record, id) {
  bilingual(question?.label, `${id} question needs both languages`);
  const isTag = (tag) => typeof tag === "string" && Object.hasOwn(record.misconceptions, tag);
  if (question.kind === "choice") {
    check(
      question.choices?.length >= 2 && integer(question.expected, 0, question.choices.length - 1),
      `${id} invalid choice answer`,
    );
    question.choices.forEach((choice, index) => {
      bilingual(choice?.label, `${id} choice needs both languages`);
      check(
        (index !== question.expected || !choice.misconception) &&
          (choice.misconception == null || isTag(choice.misconception)),
        `${id} invalid choice misconception`,
      );
    });
    for (const lang of ["en", "es"]) {
      check(
        new Set(question.choices.map((choice) => choice.label[lang])).size ===
          question.choices.length,
        `${id} duplicate choice`,
      );
    }
    return;
  }
  const keys = modelKeys[record.model];
  check(
    question.kind === "number" && keys.includes(question.value),
    `${id} numeric answer is missing from the evaluator`,
  );
  check(
    (question.mistakeFrom == null && question.misconception == null) ||
      (keys.includes(question.mistakeFrom) &&
        question.mistakeFrom !== question.value &&
        isTag(question.misconception)),
    `${id} invalid numeric misconception`,
  );
}

export function validateCuriosityManifest(manifest = curiosityManifest) {
  check(
    manifest?.schemaVersion === 1 && manifest.lessons && Array.isArray(manifest.relationships),
    "invalid manifest",
  );
  for (const [id, record] of Object.entries(manifest.lessons)) {
    const lesson = graphById.get(id);
    check(
      lesson &&
        id === record.id &&
        lesson.standards.includes(record.standard) &&
        lesson.representations.includes(record.representation) &&
        Object.hasOwn(modelKeys, record.model),
      `${id} has an unknown lesson, standard, representation or model`,
    );
    check(/^[a-z]+(?:-[a-z]+)*$/.test(record.world), `${id} needs a world ID`);
    for (const key of [
      "title",
      "context",
      "household",
      "intro",
      "prediction",
      "explain",
      "caregiver",
      "offscreen",
    ]) {
      bilingual(record[key], `${id} ${key} needs both languages`);
    }
    const param = record.param;
    check(
      param &&
        integer(param.min, record.model === "tile-groups" ? 0 : 1, 100) &&
        integer(param.max, param.min + 1, 100) &&
        integer(param.initial, param.min, param.max),
      `${id} invalid parameter bounds`,
    );
    bilingual(param.label, `${id} parameter needs both languages`);
    check(
      record.misconceptions && Object.keys(record.misconceptions).length,
      `${id} needs reviewed misconceptions`,
    );
    for (const [tag, feedback] of Object.entries(record.misconceptions)) {
      bilingual(feedback?.notice, `${id} ${tag} needs a bilingual noticing question`);
      bilingual(feedback?.hint, `${id} ${tag} needs a bilingual hint`);
    }
    for (const [tag, outcome] of Object.entries(record.practiceTags ?? {})) {
      check(
        lesson.misconceptionIds.includes(tag) && Object.hasOwn(record.misconceptions, outcome),
        `${id} unknown practice tag ${tag}`,
      );
    }
    if (record.entryChecks !== undefined) {
      check(
        Array.isArray(record.entryChecks) && record.entryChecks.length === 2,
        `${id} entry needs two closed checks`,
      );
      for (const item of record.entryChecks) {
        check(
          item?.k === "mc" &&
            Array.isArray(item.c) &&
            Array.isArray(item.cEs) &&
            item.c.length >= 2 &&
            item.c.length === item.cEs.length &&
            integer(item.a, 0, item.c.length - 1) &&
            Array.isArray(item.tag) &&
            item.tag.length === item.c.length,
          `${id} invalid closed entry check`,
        );
        bilingual({ en: item.q, es: item.qEs }, `${id} entry needs a bilingual question`);
        bilingual({ en: item.x, es: item.xEs }, `${id} entry needs a bilingual explanation`);
        for (const choices of [item.c, item.cEs])
          check(
            choices.every((choice) => typeof choice === "string" && choice.trim()) &&
              new Set(choices).size === choices.length,
            `${id} invalid entry choices`,
          );
        check(
          item.tag[item.a] == null &&
            item.tag.every((tag) => tag == null || Object.hasOwn(record.practiceTags, tag)),
          `${id} entry names an unreviewed incorrect response`,
        );
      }
    }
    if (record.practiceWrongChoices !== undefined) {
      const source = read(`../../data/practice-studio/${id}.json`);
      const authored = new Map();
      function collect(node) {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node.c) && Array.isArray(node.tag))
          node.c.forEach((option, index) => {
            const tag = node.tag[index];
            if (tag && option !== node.c[node.a]) {
              if (!authored.has(tag)) authored.set(tag, new Set());
              authored.get(tag).add(option);
            }
          });
        for (const value of Object.values(node)) collect(value);
      }
      collect(source);
      for (const [tag, choices] of Object.entries(record.practiceWrongChoices)) {
        check(
          Object.hasOwn(record.practiceTags, tag) &&
            Array.isArray(choices) &&
            choices.length &&
            new Set(choices).size === choices.length &&
            choices.every((choice) => authored.get(tag)?.has(choice)),
          `${id} has an unknown authored wrong choice for ${tag}`,
        );
      }
    }
    validateOperands(record.model, record.operands, id);
    validateQuestion(record.predict, record, id);
    for (const key of ["transfer", "recovery"]) {
      const item = record[key];
      bilingual(item?.prompt, `${id} ${key} needs both languages`);
      validateOperands(record.model, item.operands, id);
      check(item.questions?.length, `${id} ${key} needs questions`);
      for (const question of item.questions) validateQuestion(question, record, id);
    }
    const scenarios = [record, record.transfer, record.recovery].map((item) =>
      JSON.stringify(item.operands),
    );
    check(
      new Set(scenarios).size === scenarios.length,
      `${id} model, transfer and recovery must differ`,
    );
  }

  const seen = new Set();
  const parents = new Map();
  for (const edge of manifest.relationships) {
    const { from, to, type, url } = edge;
    const target = graphById.get(to);
    const key = `${type}:${from}:${to}`;
    check(
      graphById.has(from) && target && from !== to && ["prerequisite", "related"].includes(type),
      `unknown relationship ${key}`,
    );
    check(!seen.has(key), `duplicate relationship ${key}`);
    check(
      url === target.source.standard &&
        existsSync(new URL(`../..${url}index.html`, import.meta.url)),
      `missing resource for ${key}`,
    );
    bilingual(edge.label, `${key} needs a bilingual resource label`);
    bilingual(edge.rationale, `${key} needs a bilingual rationale`);
    seen.add(key);
    if (type === "prerequisite") parents.set(from, [...(parents.get(from) ?? []), to]);
  }
  const active = new Set();
  const checked = new Set();
  function visit(id) {
    if (checked.has(id)) return;
    check(!active.has(id), `prerequisite cycle at ${id}`);
    active.add(id);
    for (const parent of parents.get(id) ?? []) visit(parent);
    active.delete(id);
    checked.add(id);
  }
  for (const id of parents.keys()) visit(id);
  return manifest;
}

export function curiosityForLesson(id, manifest = curiosityManifest) {
  if (!Object.hasOwn(manifest.lessons, id)) return null;
  const edges = manifest.relationships
    .filter((edge) => edge.from === id)
    .sort((a, b) => a.to.localeCompare(b.to, "en", { numeric: true }));
  return {
    ...manifest.lessons[id],
    review: edges.find((edge) => edge.type === "prerequisite") ?? null,
    related: edges.find((edge) => edge.type === "related") ?? null,
  };
}
