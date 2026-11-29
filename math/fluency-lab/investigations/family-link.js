// The family investigation link: it carries only validated choices (grade, skill, scenario, how to try it, language).
// Anything else on the address (profile numbers, names, scores, unknown words) is dropped, never read and never echoed.
import { investigationsFor } from "./registry.js";

export const FAMILY_PAGE = "/math/fluency-lab/family/investigate.html";
const MODES = ["together", "own"];
const LANGS = ["en", "es"];

/** The canonical relative link for an activity. */
export function familyLink({ grade, skill, scenario, mode, lang }) {
  const q = new URLSearchParams({ grade: String(grade), skill, scenario });
  if (MODES.includes(mode)) q.set("mode", mode);
  if (LANGS.includes(lang)) q.set("lang", lang);
  return `investigate.html?${q}`;
}

/**
 * @param {string} search a location.search string
 * @returns {{ ok: true, def: object, mode: string|null, lang: string|null } | { ok: false, grade: number|null, lang: string|null, empty: boolean }}
 *   A link is ok only when its grade, skill and scenario name a registered investigation exactly.
 */
export function parseFamilyLink(search) {
  const p = new URLSearchParams(search);
  const lang = LANGS.includes(p.get("lang")) ? p.get("lang") : null;
  const mode = MODES.includes(p.get("mode")) ? p.get("mode") : null;
  const rawGrade = p.get("grade");
  const grade = rawGrade !== null && /^[0-8]$/.test(rawGrade) ? Number(rawGrade) : null;
  const skill = p.get("skill") ?? "";
  const scenario = p.get("scenario");
  const empty = rawGrade === null && !skill && scenario === null;
  if (grade === null || !/^[a-z0-9-]{1,40}$/.test(skill)) return { ok: false, grade, lang, empty };
  const def = investigationsFor(grade, skill).find((d) => scenario === null || d.scenario === scenario);
  return def ? { ok: true, def, mode, lang } : { ok: false, grade, lang, empty: false };
}

