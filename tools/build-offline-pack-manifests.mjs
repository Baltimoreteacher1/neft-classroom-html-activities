#!/usr/bin/env node
// Writes the offline unit-pack manifests: access-practice-lab/src/offline/manifest-g<band>.js (one module per band,
// every unit in it). Runs in `npm run build` before sync-access-shell.mjs, so a deployed build never carries a manifest
// older than its content. `--check` exits 1 when a committed manifest differs from a fresh one. `--dist` also compares
// every listed file against dist/access-practice-lab (run after a build) so a build step that rewrites bytes is caught.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  bandManifest,
  fileHash,
  manifestModuleName,
  manifestModuleSource,
  UNIT_BANDS,
} from "./lib/offline-pack-graph.mjs";

const root = process.cwd();
const outDir = join(root, "access-practice-lab/src/offline");
const check = process.argv.includes("--check");
const dist = process.argv.includes("--dist");
let bad = 0;

for (const band of UNIT_BANDS) {
  const manifest = bandManifest(root, band);
  const source = manifestModuleSource(manifest);
  const file = join(outDir, manifestModuleName(band));
  const current = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (check) {
    if (current !== source) {
      console.error(
        `offline-pack manifest for ${band} is stale: run node tools/build-offline-pack-manifests.mjs`,
      );
      bad += 1;
    }
  } else if (current !== source) {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(file, source);
    console.log(
      `offline-pack manifest ${band}: written (${Object.keys(manifest.units).length} units).`,
    );
  } else console.log(`offline-pack manifest ${band}: already current.`);

  if (dist) {
    for (const [rel, [size, hash]] of Object.entries(manifest.files)) {
      const path = join(root, "dist/access-practice-lab", rel);
      const bytes = existsSync(path) ? readFileSync(path) : null;
      if (!bytes || bytes.length !== size || fileHash(bytes) !== hash) {
        console.error(`dist differs from the manifest: ${rel}`);
        bad += 1;
      }
    }
  }
}
process.exit(bad ? 1 : 0);
