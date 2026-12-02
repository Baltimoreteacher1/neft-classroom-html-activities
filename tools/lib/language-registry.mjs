// Load and validate data/languages/registry.json. Pure functions; the generator, the gate and the tests all call these.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RTL_SCRIPTS } from "../../lp/assets/lang.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
export const REGISTRY_PATH = "data/languages/registry.json";
export const STATUSES = ["live", "draft", "planned"];
export const SURFACES = ["lp-ui", "directions", "feedback", "glossary", "fluency-lab"];
const PLURALS = ["zero", "one", "two", "few", "many", "other"];
const REVIEW_DIMENSION = "translation"; // review_state.dimension (migrations/0022_content_review.sql)
const REVIEW_ROLES = ["language", "admin"]; // review_event.reviewer_role values a translation review may carry
const FIELDS = new Set([
  "code",
  "endonym",
  "englishName",
  "direction",
  "script",
  "fontStack",
  "fontFallback",
  "plural",
  "status",
  "evidence",
  "review",
  "surfaces",
]);

export function loadRegistry(root = ROOT, file = REGISTRY_PATH) {
  return JSON.parse(readFileSync(join(root, file), "utf8"));
}

const text = (v) => typeof v === "string" && v.trim().length > 0;

function syntaxOk(code) {
  if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(code)) return false;
  try {
    Intl.getCanonicalLocales(code);
    return true;
  } catch {
    return false;
  }
}

/** Returns a list of error strings; an empty list means the registry is valid. */
export function validateRegistry(reg) {
  const errs = [];
  const src = reg?.source;
  if (!src || src.code !== "en") errs.push('source.code must be "en"');
  else if (src.direction !== "ltr" || !text(src.endonym))
    errs.push("source needs endonym and direction ltr");
  if (!Array.isArray(reg?.languages)) return [...errs, "languages must be an array"];
  const seen = new Set();
  for (const l of reg.languages) {
    const id = l?.code ?? "(no code)";
    const bad = (m) => errs.push(`${id}: ${m}`);
    for (const k of Object.keys(l ?? {})) if (!FIELDS.has(k)) bad(`unknown field "${k}"`);
    if (!text(l?.code) || !syntaxOk(l.code)) {
      bad("code must be a BCP-47 tag (lowercase primary subtag)");
      continue;
    }
    if (l.code === "en") bad("English is the source language, not a registry entry");
    if (seen.has(l.code.toLowerCase())) bad("duplicate code");
    seen.add(l.code.toLowerCase());
    if (!text(l.endonym)) bad("endonym required");
    if (!text(l.englishName)) bad("englishName required");
    if (!["ltr", "rtl"].includes(l.direction)) bad("direction must be ltr or rtl");
    if (!/^[A-Z][a-z]{3}$/.test(l.script ?? ""))
      bad("script must be an ISO 15924 code such as Latn");
    else if (l.direction === "rtl" && !RTL_SCRIPTS.includes(l.script))
      bad(`rtl direction with left-to-right script ${l.script}`);
    else if (l.direction === "ltr" && RTL_SCRIPTS.includes(l.script))
      bad(`ltr direction with right-to-left script ${l.script}`);
    if (!Array.isArray(l.fontStack) || !l.fontStack.length || !l.fontStack.every(text))
      bad("fontStack must list at least one family");
    if (!text(l.fontFallback)) bad("fontFallback note required");
    const cats = l.plural?.categories;
    if (!Array.isArray(cats) || !cats.includes("other") || !cats.every((c) => PLURALS.includes(c)))
      bad("plural.categories must be CLDR categories including other");
    if (!text(l.plural?.note)) bad("plural.note required");
    if (!STATUSES.includes(l.status)) bad(`status must be one of ${STATUSES.join(", ")}`);
    const r = l.review;
    if (r?.dimension !== REVIEW_DIMENSION) bad(`review.dimension must be "${REVIEW_DIMENSION}"`);
    if (!REVIEW_ROLES.includes(r?.reviewerRole))
      bad(`review.reviewerRole must be one of ${REVIEW_ROLES.join(", ")}`);
    if (!Number.isInteger(r?.minReviewers) || r.minReviewers < 1)
      bad("review.minReviewers must be a whole number of at least 1");
    if (!text(r?.who)) bad("review.who required");
    if (!Array.isArray(l.surfaces) || !l.surfaces.every((s) => SURFACES.includes(s)))
      bad(`surfaces must come from ${SURFACES.join(", ")}`);
    if (l.status === "live") {
      if (!text(l.evidence)) bad("a live language needs evidence of home-language demand");
      if (!l.surfaces?.includes("lp-ui")) bad("a live language must cover the lp-ui surface");
    }
    if (l.status !== "live" && l.evidence && /reviewed by/i.test(l.evidence))
      bad("evidence must not claim review");
  }
  return errs;
}

export const liveLanguages = (reg) => reg.languages.filter((l) => l.status === "live");

/**
 * The shape embedded in each page (#lp-languages) and read by the browser: live languages only, only what the picker and
 * the interface need. Draft and planned languages never appear here, so they cannot be reached by default.
 */
export const pickerEntries = (live) =>
  live.map(({ code, endonym, englishName, direction, fontStack, surfaces }) => ({
    code,
    endonym,
    englishName,
    direction,
    fontStack,
    surfaces,
  }));
