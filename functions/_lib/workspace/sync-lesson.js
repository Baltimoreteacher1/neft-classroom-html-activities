// The lesson outline a teacher may keep on the server: the shape of a lesson, never its words. Steps are scene kinds
// and where each came from; the ratio model is its look and base pair; vocabulary is single words or short phrases;
// supports are the same three levels as plans; sources are pointers to things this site serves. Notes, class lists,
// answers, titles, scene text and anything that reads like a person has no field, and a request carrying any unlisted
// key is refused whole. Vocabulary is screened with the same identifier check the curriculum import uses.

import { scanIdentifiers } from "../../../lp/assets/strategies/curriculum/identifiers.js";
import { looksLikeFullName } from "../../../lp/assets/strategies/engine.js";
import { KINDS, ORIGINS, safeHref } from "../../../lp/assets/strategies/lesson/schema.js";
import { onlyKeys } from "./core.js";
import { VOCAB_ALLOWLIST } from "./vocab-allowlist.generated.js";

export const MAX_LESSONS = 120;
export const MAX_STEPS = 12;
export const MAX_WORDS = 24;
export const MAX_SOURCES = 12;
/** Bytes of the stored outline. Shape limits already keep it small; this is the backstop. */
export const MAX_LESSON_BYTES = 4096;

const SUPPORTS = ["pictures", "frames", "independent"];
const LOOKS = ["drink", "paint", "counts"];
const SOURCE_KINDS = ["activity", "strategy", "pack", "page"];
const isId = (v) => typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9:._-]{0,79}$/.test(v);
const isRef = (v) => typeof v === "string" && /^[a-z0-9][a-z0-9:._-]{0,79}$/.test(v);
const isInt = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
const allOk = (list, max, fn) => {
  if (!Array.isArray(list) || list.length > max) return null;
  const out = list.map(fn);
  return out.every((x) => x !== null) ? out : null;
};

/**
 * A vocabulary entry must be a term from the site's curated glossary (data/family-glossary.json, English or Spanish),
 * stored lower-cased. A shape check alone let through names typed in lower case and short notes; a closed list does
 * not. The identifier checks stay as a second line in case the glossary ever gains something person-shaped.
 */
export function cleanWord(v) {
  if (typeof v !== "string") return null;
  const w = v.normalize("NFC").trim().toLowerCase();
  if (!VOCAB_ALLOWLIST.has(w)) return null;
  if (!/^\p{L}[\p{L}' -]{0,39}$/u.test(w) || /\s{2,}/.test(w)) return null;
  if (looksLikeFullName(w)) return null;
  if (scanIdentifiers({ parts: [{ n: 1, text: [w] }] }).length) return null;
  return w;
}

function cleanStep(step) {
  if (!onlyKeys(step, ["kind", "origin", "support", "order"])) return null;
  const { kind, origin, support, order } = step;
  if (!KINDS.includes(kind) || !ORIGINS.includes(origin) || !SUPPORTS.includes(support))
    return null;
  return isInt(order, 0, MAX_STEPS - 1) ? { kind, origin, support, order } : null;
}
function cleanRatio(ratio) {
  if (ratio === null) return null;
  if (!onlyKeys(ratio, ["look", "base"]) || !LOOKS.includes(ratio.look)) return undefined;
  const b = ratio.base;
  if (!Array.isArray(b) || b.length !== 2 || !b.every((n) => isInt(n, 1, 1000))) return undefined;
  return { look: ratio.look, base: [b[0], b[1]] };
}
function cleanSource(source) {
  if (!onlyKeys(source, ["kind", "ref"]) || !SOURCE_KINDS.includes(source.kind)) return null;
  // A page is a plain path on this site: no query, fragment or escapes, which could carry a name.
  const ok =
    source.kind === "page"
      ? safeHref(source.ref) === source.ref && /^\/[a-z0-9/_.-]{0,120}$/.test(source.ref)
      : isRef(source.ref);
  return ok ? { kind: source.kind, ref: source.ref } : null;
}

/** The outline with its keys in a fixed order, or null when anything in it is not on the list or too large. */
export function cleanLessonOutline(lesson) {
  if (!onlyKeys(lesson, ["id", "steps", "ratio", "vocabulary", "sources"]) || !isId(lesson.id))
    return null;
  const steps = allOk(lesson.steps, MAX_STEPS, cleanStep);
  const ratio = cleanRatio(lesson.ratio ?? null);
  const vocabulary = allOk(lesson.vocabulary ?? [], MAX_WORDS, cleanWord);
  const sources = allOk(lesson.sources ?? [], MAX_SOURCES, cleanSource);
  if (!steps || ratio === undefined || !vocabulary || !sources) return null;
  const out = { id: lesson.id, steps, ratio, vocabulary, sources };
  return new TextEncoder().encode(JSON.stringify(out)).length <= MAX_LESSON_BYTES ? out : null;
}
