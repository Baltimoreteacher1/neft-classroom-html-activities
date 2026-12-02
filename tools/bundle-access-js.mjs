#!/usr/bin/env node
// Post-build: bundle the ACCESS Practice Lab JavaScript in dist only. Source modules stay as they are and stay in dist
// (they are the rollback: ?src=1 loads them through an import map, exactly as the shell did before this step).
//
//   dist/access-practice-lab/js/<name>.<sha256-12>.js   minified, code-split chunks named by their final bytes
//   dist/access-practice-lab/js/manifest-g*.js           offline unit pack manifests whose code rows name chunks
//   dist/access-practice-lab/js/bundle.json              chunk list (name, bytes, static imports) for tests and reports
//   dist/access-practice-lab/src-importmap.json          the per-module import map, loaded only for ?src=1
//
// The shell gets a small inline switch (?src=1 / ?bundle=1) and the module entry loads the bundle or the source entry.
// data/language-page-js-bundle.json `defaultMode` says which one a visit with no switch gets. ACCESS_JS_BUNDLE=off
// skips this step entirely (the build flag: the shell is then exactly the source shell).
//
// Usage: node tools/bundle-access-js.mjs [--check] [--default=bundle|src]   (run from the repo root, after bundle-access-styles.mjs)
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkBundle } from "./lib/access-js-check.mjs";
import {
  buildChunks,
  finalizeChunks,
  labRelative,
  staticClosure,
} from "./lib/access-js-chunks.mjs";
import {
  BASE,
  JS_DIR,
  rewriteManifests,
  rewriteShell,
  rewriteWorker,
  urlOf,
} from "./lib/access-js-shell.mjs";
import { UNIT_BANDS } from "./lib/offline-pack-graph.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG = join(ROOT, "data/language-page-js-bundle.json");

export async function bundleAccessJs({
  root = ROOT,
  dist: distDir = join(root, "dist"),
  defaultMode,
} = {}) {
  // Module ids are real paths (macOS temp dirs are symlinks), so work from the real path throughout.
  const dist = realpathSync(distDir);
  const labDir = join(dist, "access-practice-lab");
  const mode = defaultMode ?? JSON.parse(readFileSync(CONFIG, "utf8")).defaultMode;
  const shellPath = join(labDir, "index.html");
  const html = readFileSync(shellPath, "utf8");
  if (html.includes("lab-js-bundle:begin")) return { skipped: "already bundled" };

  const { output, graph } = await buildChunks({ dist, labDir });
  const { files, entry, table } = finalizeChunks(output);
  const closure = (name) => staticClosure(files, name);

  // Chunks the shell announces and the worker installs: the entry's static closure, plus the home route's.
  const chunkOfModule = new Map();
  for (const f of files.values()) for (const id of f.modules) chunkOfModule.set(id, f.name);
  const home = chunkOfModule.get(join(labDir, "src/views/home.js"));
  const critical = [...closure(entry)];
  const homeOnly = home ? [...closure(home)].filter((n) => !critical.includes(n)) : [];
  const activity = chunkOfModule.get(join(labDir, "src/views/activity.js"));
  const activityOnly = activity ? [...closure(activity)].filter((n) => !critical.includes(n)) : [];
  const chunkUrls = [...files.keys()].map(urlOf);

  mkdirSync(join(labDir, "js"), { recursive: true });
  for (const f of files.values()) writeFileSync(join(labDir, "js", f.name), f.code);

  // Shell: index.html and app-shell stay byte-identical.
  const mapJson = JSON.stringify({
    imports: JSON.parse(/<script type="importmap">\s*([\s\S]*?)\s*<\/script>/.exec(html)[1])
      .imports,
  });
  const mapHash = createHash("sha256").update(mapJson).digest("hex").slice(0, 12);
  const shell = rewriteShell(html, {
    defaultMode: mode,
    entryUrl: urlOf(entry),
    preloadUrls: critical.map(urlOf),
    activityPreloadUrls: activityOnly.map(urlOf),
    mapHash,
  });
  writeFileSync(shellPath, shell.html);
  writeFileSync(join(labDir, "app-shell"), shell.html);
  if (!shell.hasInlineMap) writeFileSync(join(labDir, "src-importmap.json"), mapJson);

  // Offline unit packs name chunks, whichever mode is the default: a saved unit must open offline in both.
  const moduleChunk = new Map(
    [...chunkOfModule].filter(([id]) => id.startsWith(labDir) || id.startsWith(dist)),
  );
  const manifests = await rewriteManifests({
    labDir,
    bands: UNIT_BANDS,
    files,
    moduleChunk,
    staticClosure: closure,
  });
  for (const [name, source] of Object.entries(manifests))
    writeFileSync(join(labDir, "js", name), source);

  // Worker precache lists (bundle default only: the source default keeps its source-module lists unchanged).
  const swPath = join(labDir, "sw.js");
  const bundledPaths = new Set([...graph.keys()].map((id) => `/${labRelative(id, dist)}`));
  for (const band of UNIT_BANDS) bundledPaths.add(`${BASE}/src/offline/manifest-g${band}.js`);
  const worker = rewriteWorker(readFileSync(swPath, "utf8"), {
    bundledPaths: mode === "bundle" ? bundledPaths : new Set(),
    core: mode === "bundle" ? [...critical, ...homeOnly].map(urlOf) : [],
    more:
      mode === "bundle"
        ? [
            ...chunkUrls.filter((u) => ![...critical, ...homeOnly].map(urlOf).includes(u)),
            ...Object.keys(manifests).map((n) => `${JS_DIR}/${n}`),
          ]
        : [],
    buildSeed: shell.html + entry,
  });
  writeFileSync(swPath, worker.sw);

  const summary = {
    mode,
    entry,
    critical,
    homeOnly,
    table: Object.keys(table).length,
    chunks: [...files.values()]
      .map(({ name, bytes, gzip, static: deps }) => ({ name, bytes, gzip, static: deps }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
  writeFileSync(join(labDir, "js/bundle.json"), JSON.stringify(summary));
  return { ...summary, files, graph, moduleChunk: chunkOfModule };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.includes("--check")) {
      const problems = checkBundle(join(ROOT, "dist"));
      if (problems.length) {
        console.error(
          `bundle-access-js --check: ${problems.length} problem(s)\n  ${problems.join("\n  ")}`,
        );
        process.exit(1);
      }
      console.log("bundle-access-js --check: dist bundle is consistent");
    } else if (process.env.ACCESS_JS_BUNDLE === "off") {
      console.log("bundle-access-js: ACCESS_JS_BUNDLE=off, shipping the source shell unchanged");
    } else {
      const flag = process.argv.find((a) => a.startsWith("--default="));
      const r = await bundleAccessJs({ defaultMode: flag?.slice(10) });
      if (r.skipped) console.log(`bundle-access-js: ${r.skipped}`);
      else {
        const problems = checkBundle(join(ROOT, "dist"));
        if (problems.length)
          throw new Error(`bundle failed its own check:\n  ${problems.join("\n  ")}`);
        const gz = r.chunks.reduce((n, c) => n + c.gzip, 0);
        console.log(
          `bundle-access-js: ${r.chunks.length} chunks (${(gz / 1024).toFixed(0)} KB gzip each-file), default ${r.mode}, entry ${r.entry}, critical ${r.critical.length} chunks`,
        );
      }
    }
  } catch (error) {
    console.error(`bundle-access-js: ${error.stack || error.message}`);
    process.exit(1);
  }
}
