// Reads the instructional packs. Node only (build, validator, tests, review registry).
import fs from "node:fs";
import path from "node:path";
import { isPublished, packHash } from "./schema.mjs";

export const PACKS_DIR = "tools/lp/data/packs";
const PROGRESSIONS = "_progressions.json";
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

export const loadProgressions = (root) =>
  readJson(path.join(root, PACKS_DIR, PROGRESSIONS)).progressions;

/** [{file, pack}] for every pack file as written, approved or not. Files that start with "_" are not packs. */
export function readPackFiles(root) {
  const dir = path.join(root, PACKS_DIR);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .sort()
    .map((file) => ({ file, pack: readJson(path.join(dir, file)) }));
}

/** Map of every activity id a pack may point to -> {title, href}: Practice Lab activities and front-layer practice sets. */
export function loadRefs(root) {
  const refs = new Map();
  const lab = readJson(path.join(root, "access-practice-lab/content/index.json"));
  for (const [band, b] of Object.entries(lab.bands))
    for (const [domain, d] of Object.entries(b.domains)) {
      if (!["Listening", "Speaking", "Reading", "Writing"].includes(domain)) continue;
      for (const [level, l] of Object.entries(d.levels))
        for (const [id, title] of l.activities)
          refs.set(id, {
            title,
            href: `/access-practice-lab/${domain}/${level}/${id}?grades=${band}`,
          });
    }
  const practice = path.join(root, "tools/lp/data/practice");
  for (const cluster of fs.readdirSync(practice)) {
    const dir = path.join(practice, cluster);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const j = readJson(path.join(dir, f));
      for (const s of j.sets || [])
        refs.set(s.id, { title: s.title, href: `/practice/${j.cluster}/${j.domain}/${s.slug}/` });
    }
  }
  return refs;
}

/**
 * The packs a build may publish, in catalog order. Without `preview` this is ONLY packs a person approved
 * or the site owner released, on the exact text; with it, candidates come too and every page marks them as drafts.
 * Each pack gains `hash` (what a review belongs to) and `links` (its activity ids as {title, href}).
 */
export function loadPacks(root, { preview = false } = {}) {
  const order = loadProgressions(root).map((p) => p.id);
  const refs = loadRefs(root);
  return readPackFiles(root)
    .map(({ pack }) => pack)
    .filter((p) => preview || isPublished(p))
    .sort(
      (a, b) =>
        order.indexOf(a.progression.id) - order.indexOf(b.progression.id) ||
        a.progression.week - b.progression.week,
    )
    .map((p) => ({
      ...p,
      hash: packHash(p),
      links: Object.fromEntries(
        p.sessions.flatMap((s) => s.refs.filter((r) => refs.has(r)).map((r) => [r, refs.get(r)])),
      ),
    }));
}
