#!/usr/bin/env node
// validate:rive-alignment — a Rive math companion must show THE LESSON'S mathematics, and say only that lesson's words.
//
// Written after 15 of 72 lesson benches shipped a companion about other mathematics: long division (2-6, 2-7) and
// decimals (2-11, 2-12) drew the mean/median balance and told students "an outlier pulls the mean"; fractions, factors
// and exponents (6-1..6-13) drew algebra tiles and said "distribute to every term". Every Rive gate passed, because each
// asked whether an asset is well-formed, never whether it belongs. Same rule as validate:interactive-alignment.
//
// For every lesson bench (data/practice-studio*/<id>.json) and every Learning Lab in Units 2-9:
//   TOPIC     the asset assets/rive/rive-map.mjs returns lists the lesson's standard topic (data/ccss-standards.json)
//             in rive/<asset>/contract.json `topics`, or the standard itself in `standards`. Null (no asset) passes.
//   PROMPTS   every (asset, kind:mode) the engine can return has an English and Spanish prompt set: exploring, miss,
//             solved, family; Spanish is not a copy; the miss names a tag that exists in data/misconception-taxonomy.json.
//   FOREIGN   no prompt uses another topic's words (mean/median only in stats-balance; distribute/like terms only in
//             algebra-tiles).
//   ANSWER    no prompt prints a number other than 1 or 100 (a prompt is shared by every item; a number in it is either
//             another problem's or this one's answer).
//   ONE MAP   assets/rive/rive-math-engine.js takes the mapping and the words from rive-map.mjs and keeps no copy.
// Self-tests replay the shipped defect (2-6 -> stats-balance) and a purely-null mapping before the sweep; a sweep below
// its floor (data/sweep-floors.json) fails.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  modelKey,
  RIVE_MAP,
  RIVE_PROMPTS,
  riveAssetForModel,
  TOPIC_WORDS,
} from "../assets/rive/rive-map.mjs";
import { assertSweptEnough } from "./lib/sweep-guard.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const standards = read("data/ccss-standards.json").standards;
const taxonomy = read("data/misconception-taxonomy.json").taxonomy;
const contracts = Object.fromEntries(
  readdirSync(join(ROOT, "rive"))
    .filter((d) => existsSync(join(ROOT, "rive", d, "contract.json")))
    .map((d) => [d, read(`rive/${d}/contract.json`)]),
);

function lessonOf(id) {
  const p = join(ROOT, `lessons/${id}/config.json`);
  if (!existsSync(p)) return null;
  const c = JSON.parse(readFileSync(p, "utf8"));
  const standard = Array.isArray(c.standard) ? c.standard[0] : c.standard;
  return { id, standard, topic: standards[standard]?.topic || null };
}

/** Problems for one lesson's model, given a mapping function and the prompt table. Pure, so the self-tests reuse it. */
export function lessonProblems(where, lesson, model, { assetFor, prompts, contractsById }) {
  const out = [];
  const asset = assetFor(model);
  if (!asset) return out;
  const c = contractsById[asset];
  if (!c)
    return [`${where}: ${modelKey(model)} -> ${asset}, which has no rive/${asset}/contract.json`];
  if (!lesson?.topic)
    return [`${where}: lesson ${lesson?.id} has no standard topic to judge ${asset} against`];
  const ok =
    (c.topics || []).includes(lesson.topic) || (c.standards || []).includes(lesson.standard);
  if (!ok)
    out.push(
      `TOPIC ${where}: ${modelKey(model)} -> ${asset} draws ${JSON.stringify(c.topics || [])}, but ${lesson.id} teaches ${lesson.topic} (${lesson.standard})`,
    );
  const byAsset = prompts[asset] || {};
  if (!byAsset[modelKey(model)] && !byAsset[model.kind])
    out.push(
      `PROMPTS ${where}: ${asset} has no prompt set for ${modelKey(model)} (no default text is allowed)`,
    );
  return out;
}

const STATUSES = ["exploring", "miss", "solved"];
/** Problems in one prompt set. */
export function promptProblems(asset, key, p, { taxonomyTags, topicWords }) {
  const out = [];
  if (!p) return [`PROMPTS ${asset} ${key}: empty prompt set`];
  if (!p.wida) out.push(`PROMPTS ${asset} ${key}: no WIDA language use`);
  if (p.esReview !== "needs_review")
    out.push(
      `PROMPTS ${asset} ${key}: Spanish must be tagged esReview: "needs_review" until a native speaker reviews it`,
    );
  if (!taxonomyTags.has(p.miss))
    out.push(
      `PROMPTS ${asset} ${key}: miss tag "${p.miss}" is not in data/misconception-taxonomy.json`,
    );
  for (const s of STATUSES) {
    const en = p.en?.[s];
    const es = p.es?.[s];
    if (!en || !es) out.push(`PROMPTS ${asset} ${key}: ${s} needs English and Spanish`);
    else if (en.trim() === es.trim())
      out.push(`PROMPTS ${asset} ${key}: ${s} Spanish is a copy of the English`);
    for (const text of [en, es].filter(Boolean)) {
      for (const [topic, { re, assets }] of Object.entries(topicWords))
        if (!assets.includes(asset) && re.test(text))
          out.push(
            `FOREIGN ${asset} ${key}: "${text.match(re)[0]}" is ${topic} talk (${assets.join(", ")} only): ${text.slice(0, 80)}`,
          );
      const nums = (text.match(/\d+(?:[.,]\d+)?/g) || []).filter((n) => n !== "1" && n !== "100");
      if (nums.length)
        out.push(`ANSWER ${asset} ${key}: prints ${nums.join(", ")}: ${text.slice(0, 80)}`);
    }
  }
  if (
    !Array.isArray(p.en?.family) ||
    !Array.isArray(p.es?.family) ||
    p.en.family.length !== p.es.family.length
  )
    out.push(`PROMPTS ${asset} ${key}: family questions need English and Spanish of equal length`);
  return out;
}

// ---- self-tests: the gate must catch what shipped ----------------------------------------------------------------
function selfTest() {
  const ctx = { prompts: RIVE_PROMPTS, contractsById: contracts };
  const l26 = { id: "2-6", standard: "6.NOS.2", topic: "decimals" };
  const div = { kind: "division", mode: "shipments" };
  const shipped = lessonProblems("self", l26, div, { ...ctx, assetFor: () => "stats-balance" });
  if (!shipped.some((p) => p.startsWith("TOPIC")))
    throw new Error("self-test: the shipped 2-6 -> stats-balance mapping was not caught");
  if (!shipped.some((p) => p.startsWith("PROMPTS")))
    throw new Error("self-test: a mapping with no prompt set for its kind was not caught");
  if (lessonProblems("self", l26, div, { ...ctx, assetFor: () => null }).length)
    throw new Error("self-test: a lesson with no asset (null) must pass");
  const l61 = { id: "6-1", standard: "6.NOS.1", topic: "fractions" };
  if (
    !lessonProblems(
      "self",
      l61,
      { kind: "fraction", mode: "servings" },
      { ...ctx, assetFor: () => "algebra-tiles" },
    ).length
  )
    throw new Error("self-test: the shipped 6-1 -> algebra-tiles mapping was not caught");
  const tags = new Set(Object.keys(taxonomy));
  const good = RIVE_PROMPTS["algebra-tiles"]["expression:distribute"];
  const opts = { taxonomyTags: tags, topicWords: TOPIC_WORDS };
  if (promptProblems("algebra-tiles", "x", good, opts).length)
    throw new Error("self-test: a clean prompt set failed");
  const leak = {
    ...good,
    en: { ...good.en, miss: "Watch the extreme value: an outlier pulls the mean strongly." },
  };
  if (!promptProblems("algebra-tiles", "x", leak, opts).some((p) => p.startsWith("FOREIGN")))
    throw new Error("self-test: mean/median words in an algebra prompt were not caught");
  const copy = { ...good, es: { ...good.es, miss: good.en.miss } };
  if (!promptProblems("algebra-tiles", "x", copy, opts).some((p) => /copy/.test(p)))
    throw new Error("self-test: Spanish copied from English was not caught");
  const answer = { ...good, en: { ...good.en, miss: "The answer is 42." } };
  if (!promptProblems("algebra-tiles", "x", answer, opts).some((p) => p.startsWith("ANSWER")))
    throw new Error("self-test: a prompt printing a number was not caught");
  const tag = { ...good, miss: "no-such-tag" };
  if (!promptProblems("algebra-tiles", "x", tag, opts).some((p) => /taxonomy/.test(p)))
    throw new Error("self-test: an unknown misconception tag was not caught");
  return 8;
}

// ---- the sweep ---------------------------------------------------------------------------------------------------
const problems = [];
const tests = selfTest();
const ctx = { assetFor: riveAssetForModel, prompts: RIVE_PROMPTS, contractsById: contracts };
const seen = new Map(); // "asset|kind:mode" the engine can return for a real lesson
let benches = 0;
let mapped = 0;
const nulls = [];

for (const dir of ["data/practice-studio", "data/practice-studio-u4"]) {
  for (const f of readdirSync(join(ROOT, dir)).filter((n) => /^\d+-\d+\.json$/.test(n))) {
    const id = f.replace(".json", "");
    const bench = read(`${dir}/${f}`).bench;
    if (!bench?.model) continue;
    benches++;
    const lesson = lessonOf(id);
    const asset = riveAssetForModel(bench.model);
    if (asset) {
      mapped++;
      seen.set(`${asset}|${modelKey(bench.model)}`, true);
    } else nulls.push(id);
    problems.push(...lessonProblems(`bench ${id}`, lesson, bench.model, ctx));
  }
}
let labLessons = 0;
for (const lab of read("data/learning-labs.json").labs) {
  if (lab.unit < 2 || lab.unit > 9) continue; // Units 1 and 10 are an open question for Joel (docs/rive/LEDGER.md)
  const model = { kind: lab.model, mode: lab.mode };
  const asset = riveAssetForModel(model);
  if (asset) seen.set(`${asset}|${modelKey(model)}`, true);
  for (const id of lab.lessons) {
    labLessons++;
    problems.push(...lessonProblems(`lab ${lab.id} (${id})`, lessonOf(id), model, ctx));
  }
}
// every value the map can return has words of its own
for (const [key, asset] of Object.entries(RIVE_MAP)) {
  if (!asset) continue;
  const [kind, mode] = key.split(":");
  const byAsset = RIVE_PROMPTS[asset] || {};
  if (!byAsset[key] && !byAsset[kind])
    problems.push(`PROMPTS map ${key} -> ${asset}: no prompt set`);
  if (mode === undefined && !contracts[asset]) problems.push(`map ${key} -> ${asset}: no contract`);
}
const tags = new Set(Object.keys(taxonomy));
for (const [asset, sets] of Object.entries(RIVE_PROMPTS))
  for (const [key, p] of Object.entries(sets))
    problems.push(
      ...promptProblems(asset, key, p, { taxonomyTags: tags, topicWords: TOPIC_WORDS }),
    );

// one mapping: the engine imports it and carries no table of its own
const engine = readFileSync(join(ROOT, "assets/rive/rive-math-engine.js"), "utf8");
if (!/from\s+["']\.\/rive-map\.mjs["']/.test(engine))
  problems.push("ONE MAP assets/rive/rive-math-engine.js does not import ./rive-map.mjs");
if (/MODEL_TO_RIVE\s*=|ESOL_PROMPTS\s*=|riveAssetForUnit/.test(engine))
  problems.push(
    "ONE MAP assets/rive/rive-math-engine.js still carries its own mapping or unit-wide prompt table",
  );

assertSweptEnough(
  "validate:rive-alignment",
  benches,
  "lesson benches under data/practice-studio*/",
);

console.log(
  `rive alignment: ${tests} self-tests, ${benches} benches (${mapped} with a companion, ${nulls.length} with none: ${nulls.join(" ")}), ${labLessons} lab lessons, ${seen.size} asset/model pairs`,
);
if (problems.length) {
  console.error(`FAIL validate:rive-alignment (${problems.length})\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log("PASS validate:rive-alignment");
