// Everything a definition needs resolved into something a screen can show: the scene (params, nouns, units) for a
// variant, the template variables, and the canonical answers computed by replaying the model, never typed in twice.
import { MODELS, replay } from "./models.js";
import { bi, eq, say, valueOf } from "./engine.js";

const GENERIC = { one: bi("object", "objeto"), many: bi("objects", "objetos") };

/** The scene for the classroom flow (a chosen setting) or the family flow (its own scenario). */
export function sceneOf(def, { variant = "class", settingId } = {}) {
  if (variant === "family") {
    const fam = def.family;
    return { params: fam.params, nouns: fam.nouns ?? def.settings[0].nouns ?? GENERIC, units: fam.units ?? def.settings[0].units ?? null, setting: null };
  }
  const setting = def.settings.find((s) => s.id === settingId) ?? def.settings[0];
  return { params: def.params, nouns: setting.nouns ?? GENERIC, units: setting.units ?? null, setting };
}

/** What a model's view() receives. */
export const ctxFor = (scene, lang, predicting = false) => ({ lang, setting: scene.nouns, units: scene.units, params: scene.params, predicting });

const flat = (params) =>
  Object.fromEntries(
    Object.entries(params)
      .filter(([, v]) => typeof v === "number" || (Array.isArray(v) && v.length === 2))
      .map(([k, v]) => [k, Array.isArray(v) ? `${v[0]}/${v[1]}` : v]),
  );

/** `{token}` values for authored copy: the scene's own numbers (so a sentence cannot disagree with the model). */
export function varsFor(def, scene, lang) {
  const model = MODELS[def.model];
  const facts = model.view(model.init(scene.params), ctxFor(scene, lang)).facts;
  return { ...facts, ...flat(scene.params) };
}

/** Authored copy in the learner's language with the scene's numbers filled in. */
export const copy = (def, scene, lang, text) => say(text, lang, varsFor(def, scene, lang));

/** The model state after a legal script of moves from the scene's starting state. */
export const stateAfter = (def, scene, moves = []) => replay(MODELS[def.model], scene.params, moves);

/** The canonical value of a prediction: the named fact after the prediction's own script, from the model. */
export function canonicalValue(def, scene, predict) {
  const model = MODELS[def.model];
  const view = model.view(stateAfter(def, scene, predict.after), ctxFor(scene, "en"));
  return String(view.facts[predict.fact]);
}

const sameValue = (a, b) => {
  const x = valueOf(a);
  const y = valueOf(b);
  return x && y ? eq(x, y) : String(a) === String(b);
};

/** The one option whose value matches the model. Authored options carry no "correct" flag to drift from the model. */
export const correctOption = (def, scene, predict) => predict.options.find((o) => sameValue(o.value, canonicalValue(def, scene, predict)));

/** The prediction block for a variant. */
export const predictOf = (def, variant) => (variant === "family" ? def.family.predict : def.predict);
/** The fresh transfer fixture for a variant: the classroom's transfer item, or the family's own fresh check. */
export const fixtureOf = (def, variant) => (variant === "family" ? def.family.check : def.transfer);

/** A misconception rule that fires only on a wrong answer that equals one of its authored wrong values. */
export function misconceptionFor(def, fixture, raw, graded) {
  if (graded) return null;
  const got = valueOf(raw);
  if (!got) return null;
  return (fixture.misconceptions ?? (fixture === def.transfer ? def.misconceptions : []) ?? []).find((m) => m.values.some((v) => sameValue(v, raw))) ?? null;
}

/** A tiny deterministic shuffle so the correct explanation is not always in the same place. */
export function shuffled(list, seed) {
  const out = [...list];
  let h = [...String(seed)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  for (let i = out.length - 1; i > 0; i -= 1) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
