// Build-time checks for investigation definitions (run by investigations.test.mjs and `npm run validate:fluency-investigations`).
// Returns a list of human-readable problems; an empty list means every definition is registered correctly.
import { getSkill } from "../problem-bank.js";
import { topicsFor } from "../skill-path.js";
import { grade as gradeAnswer, eq, valueOf } from "./engine.js";
import { MODELS, replay } from "./models.js";
import { canonicalValue, correctOption, sceneOf, varsFor } from "./content.js";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isCopy = (v) => v && typeof v === "object" && typeof v.en === "string" && typeof v.es === "string";
const tokens = (s) => (s.match(/\{\w+\}/g) || []).sort().join(",");
/** Numbers written in a sentence, as a sorted list: English and Spanish must carry the same numbers. */
export const numbersIn = (s) =>
  (String(s).replace(/\{\w+\}/g, "").match(/\d+(?:[.,]\d+)?/g) || []).map((n) => n.replace(",", ".")).sort().join("|");

/** Every `{en, es}` leaf in a value, with a path for messages. */
export function copyLeaves(value, path = "") {
  if (isCopy(value)) return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => copyLeaves(v, `${path}[${i}]`));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => copyLeaves(v, path ? `${path}.${k}` : k));
  return [];
}

export function validateDefinition(def, errors = []) {
  const at = (m) => errors.push(`${def.id}: ${m}`);
  if (!ID.test(def.id ?? "")) at("id must be a stable lowercase-hyphen id");
  const skill = getSkill(def.grade, def.skill);
  if (!skill) at(`${def.grade}:${def.skill} is not a skill in the problem bank`);
  else if (!topicsFor(def.grade).some((t) => t.skills.some((s) => s.id === def.skill))) at("skill is not in its grade's skill path");
  const model = MODELS[def.model];
  if (!model) return at(`unknown model "${def.model}"`), errors;
  if (def.settings?.length !== 2) at("offer exactly two settings");
  if (new Set(def.settings.map((s) => s.id)).size !== def.settings.length) at("setting ids must be unique");

  // Locale parity: every {en, es} pair is complete, carries the same {slots} and the same numbers.
  for (const [path, c] of copyLeaves(def)) {
    if (!c.en.trim() || !c.es.trim()) at(`${path}: empty English or Spanish`);
    if (tokens(c.en) !== tokens(c.es)) at(`${path}: {slots} differ between English and Spanish`);
    if (numbersIn(c.en) !== numbersIn(c.es)) at(`${path}: numbers differ between English and Spanish (${numbersIn(c.en)} vs ${numbersIn(c.es)})`);
  }
  // Every {slot} in authored copy resolves from the scene's own numbers.
  for (const variant of ["class", "family"]) {
    const scene = sceneOf(def, { variant });
    let vars;
    try {
      vars = varsFor(def, scene, "en");
    } catch (e) {
      at(`${variant}: scene does not start (${e.message})`);
      continue;
    }
    const parts = variant === "class" ? [def.settings, def.explain, def.predict] : [def.family];
    for (const [path, c] of copyLeaves(parts)) for (const t of c.en.match(/\{(\w+)\}/g) || []) if (!(t.slice(1, -1) in vars)) at(`${variant} ${path}: unknown slot ${t}`);

    // The prediction's canonical value comes from the model; exactly one option may match it.
    const predict = variant === "class" ? def.predict : def.family?.predict;
    if (!predict) {
      at(`${variant}: missing prediction`);
      continue;
    }
    try {
      replay(model, scene.params, predict.after);
      canonicalValue(def, scene, predict);
    } catch (e) {
      at(`${variant} prediction script is not legal: ${e.message}`);
      continue;
    }
    const matches = predict.options.filter((o) => {
      const want = canonicalValue(def, scene, predict);
      const a = valueOf(o.value);
      const b = valueOf(want);
      return a && b ? eq(a, b) : o.value === want;
    });
    if (matches.length !== 1) at(`${variant} prediction: ${matches.length} options match the model (need exactly 1)`);
    if (!correctOption(def, scene, predict)) at(`${variant} prediction has no correct option`);
    if (new Set(predict.options.map((o) => o.id)).size !== predict.options.length) at(`${variant} prediction option ids repeat`);
    if (predict.options.length < 2 || predict.options.length > 4) at(`${variant} prediction needs 2 to 4 options`);
  }

  if ((def.explain?.options ?? []).filter((o) => o.correct).length !== 1 || (def.explain?.options.length ?? 0) < 3) at("explain needs 3+ options with exactly one correct");
  // Misconception rules are data: they may only name wrong values, never a value the app grades as right.
  for (const fixture of [def.transfer, def.family?.check]) {
    if (!fixture) {
      at("missing a transfer fixture");
      continue;
    }
    if (!["number", "fraction"].includes(fixture.kind) || !fixture.answers?.length) at(`${fixture.id}: a fixture needs kind and answers`);
    for (const a of fixture.answers ?? []) if (!gradeAnswer(a, fixture)) at(`${fixture.id}: its own answer "${a}" is not accepted by the app's answer check`);
    for (const m of fixture === def.transfer ? def.misconceptions ?? [] : fixture.misconceptions ?? [])
      for (const v of m.values) if (gradeAnswer(v, fixture)) at(`${fixture.id}: misconception "${m.id}" fires on a right answer (${v})`);
    if (fixture.picture && !MODELS[fixture.picture.model]) at(`${fixture.id}: picture uses an unknown model`);
  }
  const fam = def.family;
  for (const k of ["title", "scenario", "caregiver", "noMaterials", "offscreen"]) if (!isCopy(fam?.[k])) at(`family.${k} is missing`);
  if ((fam?.strategies?.length ?? 0) < 3) at("family needs 3+ strategies");
  if (!fam?.check?.hint || !fam?.check?.contrast) at("family check needs a hint and a worked contrast");
  if (!def.hint || !def.transfer?.contrast) at("a hint and a worked contrast are required");
  return errors;
}

/** All definitions at once: per-definition checks plus uniqueness and distinct-fixture checks across the registry. */
export function validateRegistry(defs) {
  const errors = [];
  const ids = new Set();
  const keys = new Set();
  for (const def of defs) {
    validateDefinition(def, errors);
    if (ids.has(def.id)) errors.push(`${def.id}: duplicate id`);
    ids.add(def.id);
    const k = `${def.grade}:${def.skill}:${def.scenario}`;
    if (keys.has(k)) errors.push(`${k}: duplicate grade/skill/scenario`);
    keys.add(k);
  }
  for (const def of defs) {
    const nums = (s) => numbersIn(s);
    const fixtures = {
      "classroom prediction": nums(def.predict.prompt.en),
      "classroom transfer": nums(def.transfer.prompt.en),
      "family prediction": nums(def.family.predict.prompt.en),
      "family check": nums(def.family.check.prompt.en),
    };
    const seen = new Map();
    for (const [name, n] of Object.entries(fixtures)) {
      if (seen.has(n)) errors.push(`${def.id}: ${name} repeats the numbers of the ${seen.get(n)}`);
      seen.set(n, name);
    }
    if (def.transfer.id === def.family.check.id) errors.push(`${def.id}: transfer and family check share an id`);
  }
  const all = defs.flatMap((d) => [d.transfer.id, d.family.check.id]);
  if (new Set(all).size !== all.length) errors.push("fixture ids must be unique across the registry");
  return errors;
}
