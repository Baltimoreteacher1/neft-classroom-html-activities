/**
 * Pack: caregiver-confusion-sim. For each family homework page (one sidecar per page, 166 of them)
 * a model plays a caregiver with no math background, twice: once reading the English text, once a
 * Spanish-reading caregiver reading only the Spanish. It lists jargon, assumed knowledge, unclear
 * steps and what would make the caregiver stop, quoting the words that lose them.
 *
 * Input is the page's own family-facing sidecar text (data/family-homework-notes/<page>.json):
 * authored curriculum text, no student data. The model never sees answer keys marked `correct`.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { assertPublic } from "../lib/privacy.mjs";

export const PACK = {
  name: "caregiver-confusion-sim",
  workload: "W10",
  model: "sonnet-4-6",
  summary:
    "166 family pages x 2 caregiver personas (EN, ES): jargon, assumed knowledge, unclear steps; prioritized fixes",
};

export const NOTES_DIR = "data/family-homework-notes";
export const PERSONAS = {
  en: {
    label: "English-reading caregiver",
    text: "You are a parent or guardian of a 6th grader. You read English well. You last did math in school years ago, finished at most basic algebra, never use fractions, ratios or equations at work, and you do not remember school vocabulary such as ratio, numerator or inverse. You are tired, it is evening, and you have about ten minutes. You want to help but you do not want to look uninformed in front of your child.",
  },
  es: {
    label: "Spanish-reading caregiver",
    text: "You are a parent or guardian of a 6th grader. You read Spanish; you read little English. You learned math in another country or long ago, with different methods and vocabulary (for example you may know different names for fractions, ratios or percent). You do not remember school vocabulary. You are tired, it is evening, and you have about ten minutes. You want to help but you do not want to look uninformed in front of your child. You read only the Spanish text you were given.",
  },
};

export const SYSTEM = (persona) => `${PERSONAS[persona].text}

You are testing a school's take-home math page. Read it as that person would, top to bottom. Be honest and specific, do not be generous, and do not judge the math itself. Every item must quote the exact words from the page that cause the problem. Reply with ONLY one JSON object:
{"readiness":1-5 (5 = I could help my child tonight with no outside help),"would_stop_at":"the quote where you would give up, or empty","jargon":[{"term":"quoted word or phrase","where":"label shown before the line","why":"<=15 words","plain_instead":"a plainer wording"}],"assumed_knowledge":[{"quote":"...","where":"...","missing":"what the page assumes I know"}],"unclear_steps":[{"quote":"...","where":"...","problem":"what is unclear","fix":"<=20 words"}],"missing":["something a caregiver needs that the page never says"],"top_fixes":["the 3 changes that would help most, most important first"]}
Use empty arrays when there are none.`;

const SKIP_KEYS = new Set([
  "_comment",
  "_note",
  "$comment",
  "correct",
  "icon",
  "stepNum",
  "calc",
  "seed",
]);

/** Family-facing lines in one language: [{ label, text }]. Pairs {en, es} contribute the chosen side. */
export function outline(node, lang, path = "") {
  const out = [];
  if (Array.isArray(node)) node.forEach((x, i) => out.push(...outline(x, lang, `${path}[${i}]`)));
  else if (node && typeof node === "object") {
    if (typeof node.en === "string" && typeof node.es === "string") {
      const t = String(node[lang]).trim();
      if (t) out.push({ label: path, text: t });
    } else {
      for (const [k, v] of Object.entries(node))
        if (!SKIP_KEYS.has(k)) out.push(...outline(v, lang, path ? `${path}.${k}` : k));
    }
  }
  return out;
}

const baseId = (page) => /^\d+-\d+/.exec(page)?.[0] ?? page;

export function loadPages(root) {
  const dir = join(root, NOTES_DIR);
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();
  assertPublic(files.map((f) => `${NOTES_DIR}/${f}`));
  let manifest = { lessons: [] };
  try {
    manifest = JSON.parse(readFileSync(join(root, "data/curriculum-launch-manifest.json"), "utf8"));
  } catch {
    /* titles are optional context */
  }
  const lessons = new Map(manifest.lessons.map((l) => [l.id, l]));
  return files.map((f) => {
    const page = f.replace(/\.json$/, "");
    const l = lessons.get(baseId(page));
    return {
      page,
      file: `${NOTES_DIR}/${f}`,
      title: l?.title || "",
      objective: l?.objective || "",
      note: JSON.parse(readFileSync(join(dir, f), "utf8")),
    };
  });
}

export function promptFor(pageInfo, lines) {
  const header = `Take-home page for 6th grade math${pageInfo.title ? `, lesson "${pageInfo.title}"` : ""} (page id ${pageInfo.page}). Each line starts with [label].`;
  return `${header}\n\n${lines.map((l) => `[${l.label}] ${l.text}`).join("\n")}`;
}

export async function buildRequests({ root, limit, log = () => {} }) {
  const pages = loadPages(root);
  const requests = [];
  for (const p of pages) {
    for (const persona of ["en", "es"]) {
      const lines = outline(p.note, persona);
      if (!lines.length) continue;
      requests.push({
        id: `${p.page}.${persona}`,
        system: SYSTEM(persona),
        user: promptFor(p, lines),
        maxTokens: 2500,
        expectedOutputTokens: 900,
        temperature: 0.3,
        meta: { page: p.page, file: p.file, persona, title: p.title, outline: lines },
      });
    }
  }
  log(`caregiver-confusion-sim: ${pages.length} pages, ${requests.length} persona runs`);
  return limit ? requests.slice(0, limit) : requests;
}
