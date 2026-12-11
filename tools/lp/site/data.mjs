// Loads every content file for the front layer. Shape is validated by tools/lp/check.mjs (G-07), not here.
import fs from "node:fs";
import path from "node:path";
import { importedStrings } from "../../lib/language-catalog.mjs";
import { liveLanguages, loadRegistry } from "../../lib/language-registry.mjs";
import { pathfinderStrings } from "./pathfinder.mjs";
import { CLUSTERS, DOMAINS } from "./util.mjs";
import { loadTermPictures } from "./words.mjs";

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

export const AREAS = [
  { slug: "math", label: "Math", eld: "ELD-MA", icon: "chart" },
  { slug: "science", label: "Science", eld: "ELD-SC", icon: "beaker" },
  { slug: "ela", label: "English Language Arts", eld: "ELD-LA", icon: "book" },
  { slug: "social-studies", label: "Social Studies", eld: "ELD-SS", icon: "globe" },
];

/**
 * Fill interface strings for one language from its imported file (data/translations/<code>/ui.json). A string that already
 * carries text in i18n.json (Spanish) is never overwritten. Returns the number of strings added.
 */
export function mergeImportedUi(strings, code, imported) {
  let added = 0;
  for (const [id, v] of imported) {
    const key = id.replace(/^ui:/, "");
    if (strings[key] && !strings[key][code]) {
      strings[key][code] = v.text;
      added++;
    }
  }
  return added;
}

export function loadData(root) {
  const base = path.join(root, "tools/lp/data");
  const i18n = readJson(path.join(base, "i18n.json"));
  Object.assign(i18n.strings, pathfinderStrings()); // the homepage flow charts keep their words in pathfinder.mjs
  const languages = liveLanguages(loadRegistry(root));
  for (const l of languages)
    mergeImportedUi(i18n.strings, l.code, importedStrings(root, l.code, "ui"));
  const practice = [];
  for (const c of CLUSTERS)
    for (const d of DOMAINS) {
      const file = path.join(base, "practice", c.slug, `${d.slug}.json`);
      if (!fs.existsSync(file)) continue;
      const doc = readJson(file);
      for (const set of doc.sets || [])
        practice.push({ ...set, cluster: c.slug, domain: d.slug, file: path.relative(root, file) });
    }
  const units = [];
  for (const a of AREAS) {
    const dir = path.join(base, "content", a.slug);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs
      .readdirSync(dir)
      .filter((n) => n.endsWith(".json"))
      .sort()) {
      const u = readJson(path.join(dir, f));
      units.push({ ...u, file: path.relative(root, path.join(dir, f)) });
    }
  }
  units.sort(
    (a, b) => a.area.localeCompare(b.area) || a.grade - b.grade || a.title.localeCompare(b.title),
  );
  const tools = readJson(path.join(base, "tools.json"));
  const banks = readJson(path.join(base, "phrase-banks.json"));
  const updates = readJson(path.join(base, "updates.json"));
  const familyResources = readJson(path.join(base, "family-resources.json"));
  const conferenceKit = readJson(path.join(base, "conference-kit.json"));
  const familyToolkits = readJson(path.join(base, "family-toolkits.json"));
  const aiSupport = readJson(path.join(base, "ai-support.json"));
  const searchAliases = readJson(path.join(base, "search-aliases.json"));
  return {
    searchAliases,
    i18n,
    languages,
    practice,
    units,
    tools,
    banks,
    updates,
    familyResources,
    conferenceKit,
    familyToolkits,
    aiSupport,
    pictures: loadTermPictures(root),
  };
}
