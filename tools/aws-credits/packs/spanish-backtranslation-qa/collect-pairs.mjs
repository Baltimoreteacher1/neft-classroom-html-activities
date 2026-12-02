/**
 * Every EN/ES string pair the site ships, from public tracked JSON:
 *   sibling `{ en, es }` objects (family sidecars, glossary, ACCESS content, fluency items, ...)
 *   `foo` / `fooEs` siblings, string or string-array (lesson configs: stem/stemEs, choices/choicesEs, ...)
 *   English-keyed maps in Spanish files (es-strings.json, data/homework-*-spanish.json, family-game-pairs-es.json)
 *   the `spanish-review-queue.json` entries (lab strings and part-two feedback authored in JS)
 * Pairs are deduplicated by their text and keep every source. Short labels (under 3 English words) are
 * skipped: a back-translation of "Area" says nothing, and the glossary gate already owns single terms.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { trackedPublicFiles } from "../lib/privacy.mjs";

const SKIP_FILE =
  /^(docs|audit)\/|package(-lock)?\.json$|curriculum-download-manifest|learning-supports\/manifest|lesson-resource-catalog|test-reads|test-writes|\.test\.|fixtures?\//;
const MAP_FILE = /(spanish|-es|es-strings|_feedback-es|_objectives-es)\.json$/;
const MIN_EN_WORDS = 3;
const wordsOf = (s) => (String(s).match(/\p{L}[\p{L}\p{N}'’-]*/gu) || []).length;
const isProse = (en, es) => wordsOf(en) >= MIN_EN_WORDS && wordsOf(es) >= 2 && en.length >= 12;
const norm = (s) => String(s).normalize("NFKC").replace(/\s+/g, " ").trim();
export const pairHash = (en, es) =>
  createHash("sha1")
    .update(`${norm(en)}\u0000${norm(es)}`)
    .digest("hex")
    .slice(0, 12);

/** Who reads this line decides the register: adults are addressed as ustedes, students as tú. */
const ADULT =
  /watchFor|\.corner\.(mission|watchOut|question)|\.bridge\.|tryTogether|kitchenTable|confused|grownUp|grown-up|coach|familyNotes?\b|learningTonight|bigIdea|family-week|family-landing/i;
const STUDENT =
  /stuckTips|basicPractice|conceptSteps|powerUp|hint|stem|choices|explanation|feedback|question|prompt|practice/i;
export function audienceOfPath(file, path) {
  const p = `${file}${path}`;
  if (/stuckTips\.(say|dontSay)/.test(p)) return "student";
  if (ADULT.test(p)) return "adult";
  if (STUDENT.test(p)) return "student";
  return "any";
}

export function kindOf(file) {
  if (/^data\/family-homework-notes\//.test(file)) return "family-sidecar";
  if (/^lessons\/[^/]+\/config\.json$/.test(file)) return "lesson-config";
  if (/family/i.test(file)) return "family-data";
  return "data";
}
const lessonOf = (file) =>
  /^(?:lessons|data\/family-homework-notes)\/([^/]+?)(?:\/config)?(?:\.json)?$/.exec(
    file.replace(/\/config\.json$/, ""),
  )?.[1] || "";

export function collectPairs(root, { files } = {}) {
  const list =
    files ??
    trackedPublicFiles(root, "*.json")
      .filter((f) => !SKIP_FILE.test(f))
      .filter((f) => !/^(node_modules|dist|reports|output|canvas-packages|lumen-harbor)\//.test(f));
  const byHash = new Map();
  const stats = { files: list.length, raw: 0, kept: 0, tooShort: 0 };
  const add = (en, es, file, path, extra = {}) => {
    if (typeof en !== "string" || typeof es !== "string") return;
    stats.raw += 1;
    if (!isProse(en, es)) {
      stats.tooShort += 1;
      return;
    }
    const id = pairHash(en, es);
    const e = byHash.get(id);
    if (e) {
      if (e.sources.length < 6) e.sources.push({ file, path });
      return;
    }
    stats.kept += 1;
    byHash.set(id, {
      id,
      en: norm(en),
      es: norm(es),
      audience: extra.audience || audienceOfPath(file, path),
      kind: extra.kind || kindOf(file),
      lesson: lessonOf(file),
      sources: [{ file, path }],
    });
  };
  const walk = (node, file, path) => {
    if (Array.isArray(node)) return node.forEach((x, i) => walk(x, file, `${path}[${i}]`));
    if (!node || typeof node !== "object") return;
    if (typeof node.en === "string" && typeof node.es === "string")
      add(node.en, node.es, file, path);
    for (const [k, v] of Object.entries(node)) {
      const m = /^(.+)Es$/.exec(k);
      if (m && node[m[1]] !== undefined) {
        const base = node[m[1]];
        if (typeof base === "string" && typeof v === "string")
          add(base, v, file, `${path}.${m[1]}`);
        else if (Array.isArray(base) && Array.isArray(v) && base.length === v.length)
          base.forEach((b, i) => add(b, v[i], file, `${path}.${m[1]}[${i}]`));
      }
      walk(v, file, `${path}.${k}`);
    }
  };
  for (const f of list) {
    let data;
    try {
      data = JSON.parse(readFileSync(join(root, f), "utf8"));
    } catch {
      continue;
    }
    walk(data, f, "");
    if (MAP_FILE.test(f)) {
      const map = data?.strings && typeof data.strings === "object" ? data.strings : data;
      for (const [en, es] of Object.entries(map || {}))
        if (typeof es === "string" && /\s/.test(en)) add(en, es, f, `["${en.slice(0, 40)}"]`);
    }
    if (f === "data/spanish-review-queue.json")
      for (const e of data.entries || [])
        add(e.en, e.es, e.file, `.${e.key}`, { kind: "lab-strings", audience: "student" });
  }
  const pairs = [...byHash.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
  return { pairs, stats };
}
