// The asset graph of one ACCESS Practice Lab thematic unit, computed from the source tree (no hand-written URL list).
// Used by tools/build-offline-pack-manifests.mjs (writes the manifests) and tools/offline-unit-packs.test.mjs.
//
// What a unit page needs, and where each part comes from:
//   - code: the static + literal-dynamic import closure of the Units view, the activity view and the entry module's
//     static chain (sync-access-shell.mjs `staticChain`), plus the route stylesheets those modules request and the
//     shared modules they import from /shared and /assets. Module URLs carry the same `?v=<6 hex of sha256>` token
//     sync-access-shell.mjs puts in the import map, so the worker saves the exact URL the page requests.
//   - data: content/units/g<band>.json, content/index.json, every content/*.json the closure reads (found by `load*()`
//     calls resolved through src/content.js, plus literal /content/...json paths), the band's domain files for the
//     unit's activities, and every picture or audio file an activity or the unit names.
//   - routes: the lab pages that read only that data (unit overview, lessons, project, certificate, packet, and
//     each activity). The offline fallback uses them to tell a saved page from an unsaved one.
// Hashes are the first 32 hex characters of SHA-256 over the file's bytes.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

export const BASE = "/access-practice-lab";
export const UNIT_BANDS = ["3-5", "6-8"];
const ENTRY_VIEWS = [
  "src/views/units.js",
  "src/views/activity.js",
  // main.js loads this after first paint with a literal dynamic import outside its route table (it reads
  // content/scaffold/release.json on every page). tools/offline-unit-packs.test.mjs fails when a page fetches
  // something the manifest lacks, so a new boot-time import shows up there.
  "src/scaffold/baseline.js",
  "src/offline/pack-client.js",
  "src/views/offline-packs.js", // "My offline packs" must open with no network too
];
const SHARED_ROOT = ["/shared/", "/assets/"];
const MEDIA_RE = /^(?:pictures|audio)\/[\w./-]+\.(?:svg|png|jpe?g|webp|gif|mp3|m4a|ogg|wav)$/i;
const IMPORT_RE =
  /(?:^|[\n;{}])\s*(?:import|export)\s+(?:[^'"()]*?\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;
const STATIC_IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s+(?:[^'"()]*?\s+from\s+)?["']([^"']+)["']/g;

export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const fileHash = (bytes) => digest(bytes).slice(0, 32);
/** Same token as tools/sync-access-shell.mjs `version`: a cache-busting prefix of the file's SHA-256. */
const moduleToken = (bytes) => digest(bytes).slice(0, 6);

const read = (root, rel) => readFileSync(join(root, rel));
const readText = (root, rel) => read(root, rel).toString("utf8");

/**
 * Module closure from `entries` (lab-relative "src/..." paths). Shared modules the lab imports from outside its folder
 * (/shared, /assets) are followed too and come back as "../shared/x.js" (relative to the lab folder). Sorted.
 */
export function moduleClosure(root, entries, { dynamic = true } = {}) {
  const lab = join(root, "access-practice-lab");
  const modules = new Set();
  const queue = [...entries];
  while (queue.length) {
    const rel = queue.pop();
    // The generated manifests are this tool's output, never its input.
    if (modules.has(rel) || /^src\/offline\/manifest-/.test(rel) || !existsSync(join(lab, rel)))
      continue;
    modules.add(rel);
    const source = readFileSync(join(lab, rel), "utf8");
    for (const m of source.matchAll(dynamic ? IMPORT_RE : STATIC_IMPORT_RE)) {
      const spec = m[1] ?? m[2];
      if (!spec) continue;
      const target = spec.startsWith(".")
        ? posix.join(dirname(rel), spec)
        : SHARED_ROOT.some((p) => spec.startsWith(p))
          ? `..${spec}`
          : null;
      if (!target) continue;
      if (target.startsWith("../") && !SHARED_ROOT.some((p) => target.slice(2).startsWith(p)))
        continue;
      queue.push(target);
    }
  }
  return { modules: [...modules].sort() };
}

/** { loadIndex: "index.json", ... } from the one-line `export const loadX = () => getJson("file")` declarations. */
export function contentLoaders(root) {
  const source = readText(root, "access-practice-lab/src/content.js");
  const map = {};
  for (const m of source.matchAll(
    /export const (load\w+)\s*=\s*\(\)\s*=>\s*getJson\(\s*["']([^"'$]+)["']/g,
  ))
    map[m[1]] = m[2];
  return map;
}

const entryClosure = (root) => {
  // The shell's own static chain is already on every device; the unit pages add the two views and what they import.
  const views = moduleClosure(root, ENTRY_VIEWS);
  const core = moduleClosure(root, ["src/main.js"], { dynamic: false });
  return { modules: [...new Set([...views.modules, ...core.modules])].sort() };
};

/** Lab-relative content files (no band domain files) that the unit pages read. */
export function sharedContentFiles(root, modules) {
  const loaders = contentLoaders(root);
  const found = new Set(["index.json"]);
  for (const rel of modules) {
    const source = readText(root, join("access-practice-lab", rel));
    for (const [name, file] of Object.entries(loaders))
      if (new RegExp(`\\b${name}\\s*\\(`).test(source) && !/^(?:units|g[\w-]+)\//.test(file))
        found.add(`content/${file}`);
    for (const m of source.matchAll(/\/content\/((?:[\w-]+\/)*[\w-]+\.json)(?![\w$])/g))
      found.add(`content/${m[1]}`);
  }
  // Only fixed files: a path with a variable part (missions/<id>, tests/<id>, prep/<slug>) is not part of a unit.
  found.delete("content/index.json");
  return [
    "content/index.json",
    ...[...found].filter((f) => existsSync(join(root, "access-practice-lab", f))).sort(),
  ];
}

/** Every lab-relative picture or audio path inside a value (any depth). */
export function mediaPaths(value, out = new Set()) {
  if (typeof value === "string") {
    if (MEDIA_RE.test(value) && !value.includes("..")) out.add(value);
  } else if (Array.isArray(value)) for (const v of value) mediaPaths(v, out);
  else if (value && typeof value === "object")
    for (const v of Object.values(value)) mediaPaths(v, out);
  return out;
}

/** Pictures the app shell and the Units views name in their own source: `${ART}/name.svg`, `${BASE}/pictures/x.svg`. */
function viewArt(root, modules) {
  const art = new Set();
  // util.js ICONS: the sprite every page draws its icons from.
  const sprite = readText(root, "access-practice-lab/src/util.js").match(
    /ICONS\s*=\s*`\$\{BASE\}\/(pictures\/[\w.-]+)`/,
  );
  if (sprite) art.add(sprite[1]);
  for (const rel of modules.filter((m) => /(?:^|\/)units[\w-]*\.js$/.test(m)))
    for (const m of readText(root, join("access-practice-lab", rel)).matchAll(
      /\$\{ART\}\/([\w.-]+\.svg)/g,
    ))
      art.add(`pictures/ds/${m[1]}`);
  return [...art].sort();
}

/** Activity ids in a unit: every string in it that is an activity id of the band index. */
export function unitActivityIds(unit, locator) {
  const ids = new Set();
  const walk = (v) => {
    if (typeof v === "string") {
      if (locator.has(v)) ids.add(v);
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(unit);
  return [...ids].sort();
}

function bandLocator(index, band) {
  const map = new Map();
  for (const [domain, d] of Object.entries(index.bands?.[band]?.domains || {}))
    for (const [level, L] of Object.entries(d.levels || {}))
      for (const row of L.activities || []) map.set(row[0], { domain, level });
  return map;
}

const entry = (root, rel, url = rel) => {
  const bytes = read(root, join("access-practice-lab", rel));
  return [url, bytes.length, fileHash(bytes)];
};

/** The app files the unit pages run (shared by every unit): [urlRelativeToLab, size, hash] rows. */
export function appCode(root) {
  const { modules } = entryClosure(root);
  const rows = modules.map((rel) => {
    const bytes = read(root, join("access-practice-lab", rel));
    // Lab modules carry the import map's content token; shared modules outside the lab are requested as they are.
    return [
      rel.startsWith("../") ? rel : `${rel}?v=${moduleToken(bytes)}`,
      bytes.length,
      fileHash(bytes),
    ];
  });
  const sheets = new Set();
  for (const rel of modules)
    for (const m of readText(root, join("access-practice-lab", rel)).matchAll(
      /ensureStylesheet\(\s*["']([A-Za-z0-9._-]+\.css)["']\s*\)/g,
    ))
      sheets.add(m[1]);
  for (const css of [...sheets].sort()) rows.push(entry(root, css));
  return rows;
}

/** One band's manifest: { schema, band, code, files, units }. Deterministic: sorted keys, no timestamps. */
export function bandManifest(root, band) {
  const unitsFile = `content/units/g${band}.json`;
  const index = JSON.parse(readText(root, "access-practice-lab/content/index.json"));
  const locator = bandLocator(index, band);
  const { units } = JSON.parse(readText(root, `access-practice-lab/${unitsFile}`));
  const { modules } = entryClosure(root);
  const shared = [unitsFile, ...sharedContentFiles(root, modules)];
  const art = viewArt(root, modules);
  const files = {};
  const addFile = (rel) => {
    if (!files[rel]) {
      const [, size, hash] = entry(root, rel);
      files[rel] = [size, hash];
    }
  };
  const out = {};
  for (const unit of units) {
    const ids = unitActivityIds(unit, locator);
    const domainFiles = [
      ...new Set(ids.map((id) => `content/g${band}/${locator.get(id).domain}.json`)),
    ].sort();
    const media = new Set(art);
    for (const m of mediaPaths(unit)) media.add(m);
    for (const domainFile of domainFiles) {
      const levels = JSON.parse(readText(root, `access-practice-lab/${domainFile}`)).levels || {};
      const wanted = new Set(ids);
      for (const L of Object.values(levels))
        for (const a of L.activities || []) if (wanted.has(a.id)) mediaPaths(a, media);
    }
    const list = [...new Set([...shared, ...domainFiles, ...[...media].sort()])].filter((rel) =>
      existsSync(join(root, "access-practice-lab", rel)),
    );
    for (const rel of list) addFile(rel);
    const acts = ids.map((id) => `${locator.get(id).domain}/${locator.get(id).level}/${id}`);
    const lessons = unit.lessons.map((l) => String(l.id));
    out[unit.id] = {
      n: unit.n,
      title: unit.title,
      lessons,
      acts,
      files: list,
      hash: digest(JSON.stringify([list.map((rel) => [rel, ...files[rel]]), acts, lessons])).slice(
        0,
        16,
      ),
    };
  }
  return { schema: 1, band, code: appCode(root), files, units: out };
}

export const manifestModuleName = (band) => `manifest-g${band}.js`;

/** The generated module's source text (stable formatting: one line per file and unit). */
export function manifestModuleSource(manifest) {
  const line = (k, v) => `${JSON.stringify(k)}:${JSON.stringify(v)}`;
  const files = Object.keys(manifest.files)
    .sort()
    .map((k) => `  ${line(k, manifest.files[k])}`)
    .join(",\n");
  const units = Object.keys(manifest.units)
    .map((k) => `  ${line(k, manifest.units[k])}`)
    .join(",\n");
  const code = manifest.code.map((row) => `  ${JSON.stringify(row)}`).join(",\n");
  return `// GENERATED by tools/build-offline-pack-manifests.mjs from the source tree. Do not edit; re-run the tool.
// Offline unit packs for band ${manifest.band}: exact URLs, byte sizes and content hashes (src/offline/pack-core.js).
export default {
"schema":${manifest.schema},
"band":${JSON.stringify(manifest.band)},
"code":[
${code}
],
"files":{
${files}
},
"units":{
${units}
}
};
`;
}
