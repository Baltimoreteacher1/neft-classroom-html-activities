// Language registry: which home languages the lab knows and what each one supports. Adding a language is a data
// change in content/languages.json (then `node tools/generate-level-data.mjs`); no code names a language.
// The registry can never claim a review. Review state lives in the review pipeline (shared/lp-review/status.mjs);
// machine-assisted text stays "draft-unreviewed" here.
import { LANGUAGES } from "./languages.generated.js";

export const FEATURES = Object.freeze(["ui", "family", "captions", "bridge"]);
export const REGISTRY_REVIEW_STATUSES = Object.freeze(["none", "draft-unreviewed"]);
const CODE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
const str = (v) => typeof v === "string" && v.trim().length > 0;

/** Problems with one registry entry, as strings. Empty array means valid. */
export function validateLanguage(entry) {
  const at = entry && typeof entry === "object" ? entry.code : "?";
  const errs = [];
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return ["entry must be an object"];
  if (!CODE.test(String(entry.code ?? ""))) errs.push(`${at}: code must be a BCP 47 language code like "es"`);
  if (!str(entry.name)) errs.push(`${at}: name required`);
  if (!str(entry.nativeName)) errs.push(`${at}: nativeName required`);
  if (!["ltr", "rtl"].includes(entry.dir)) errs.push(`${at}: dir must be "ltr" or "rtl"`);
  if (!REGISTRY_REVIEW_STATUSES.includes(entry.reviewStatus))
    errs.push(`${at}: reviewStatus must be one of ${REGISTRY_REVIEW_STATUSES.join(", ")} (only the review pipeline can record a review)`);
  const f = entry.features;
  if (!f || typeof f !== "object") errs.push(`${at}: features required`);
  else {
    for (const k of FEATURES) if (typeof f[k] !== "boolean") errs.push(`${at}: features.${k} must be true or false`);
    for (const k of Object.keys(f)) if (!FEATURES.includes(k)) errs.push(`${at}: unknown feature "${k}"`);
    if (entry.reviewStatus === "none" && FEATURES.some((k) => f[k]))
      errs.push(`${at}: a feature cannot be on for a language with no text (reviewStatus "none")`);
  }
  return errs;
}

/** A registry over any list of entries. Throws on an invalid entry or a duplicate code. */
export function createLanguageRegistry(list) {
  if (!Array.isArray(list)) throw new TypeError("language list must be an array");
  const seen = new Set();
  const errors = [];
  for (const entry of list) {
    errors.push(...validateLanguage(entry));
    if (entry?.code && seen.has(entry.code)) errors.push(`${entry.code}: duplicate code`);
    seen.add(entry?.code);
  }
  if (errors.length) throw new Error(`invalid language registry: ${errors.join("; ")}`);
  const all = Object.freeze(list.map((e) => Object.freeze({ ...e, features: Object.freeze({ ...e.features }) })));
  const byCode = new Map(all.map((e) => [e.code, e]));
  const get = (code) => byCode.get(code) ?? null;
  const withFeature = (feature) => {
    if (!FEATURES.includes(feature)) throw new RangeError(`unknown feature "${feature}"`);
    return all.filter((e) => e.features[feature]);
  };
  return Object.freeze({
    all,
    get,
    withFeature,
    codes: () => all.map((e) => e.code),
    supports: (code, feature) => Boolean(get(code)?.features[feature]),
  });
}

export const registry = createLanguageRegistry(LANGUAGES);
/** Every language the lab names, whether or not it has any feature on. */
export const languages = () => registry.all;
export const getLanguage = (code) => registry.get(code);
/** Languages with one feature on, e.g. languagesWith("bridge") for the home-language toggle. */
export const languagesWith = (feature) => registry.withFeature(feature);
export const supports = (code, feature) => registry.supports(code, feature);
