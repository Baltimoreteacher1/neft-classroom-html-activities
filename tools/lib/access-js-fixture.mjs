// A small dist-shaped tree for tools/access-js-bundle.test.mjs and tools/access-js-bundle-e2e.mjs: the lab and the
// folders its modules import from (shared/, assets/lib, assets/rive, engine/components, math/fluency-lab), copied with the same
// filter vite.config.js uses, minus the lab's heavy media (a test server falls back to the repo for those).
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeCopyFilter } from "../../scripts/lib/copy-filter.mjs";
import { bandManifest, manifestModuleSource, UNIT_BANDS } from "./offline-pack-graph.mjs";

export const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const COPY = [
  "access-practice-lab",
  "shared",
  "assets/lib",
  "assets/rive",
  "assets/tts",
  "engine/components",
  "math/fluency-lab",
  "curriculum/learning-labs/shared",
];
const MEDIA =
  /^access-practice-lab[\\/](?:pictures|audio|videos|vendor|native-app|paper-passport)([\\/]|$)/;

/**
 * @param {{ patch?: (dist: string) => void }} [options] patch edits the copied sources before anything is bundled
 * @returns {{ root: string, dist: string }}
 */
export function makeFixtureDist({ patch } = {}) {
  const root = mkdtempSync(join(tmpdir(), "access-js-"));
  const dist = join(root, "dist");
  const filter = makeCopyFilter(REPO);
  for (const dir of COPY) {
    mkdirSync(join(dist, dirname(dir)), { recursive: true });
    cpSync(join(REPO, dir), join(dist, dir), {
      recursive: true,
      filter: (src) => {
        const rel = src.slice(REPO.length + 1);
        return filter(src) && !MEDIA.test(rel);
      },
    });
  }
  // `npm run build` regenerates the pack manifests before copying the lab (tools/build-offline-pack-manifests.mjs); the
  // committed ones can lag the content, so do the same here. Data hashes come from the repo (the fixture has no media).
  for (const band of UNIT_BANDS)
    writeFileSync(
      join(dist, "access-practice-lab/src/offline", `manifest-g${band}.js`),
      manifestModuleSource(bandManifest(REPO, band)),
    );
  patch?.(dist);
  return { root, dist };
}

/** Replace `from` with `to` in a dist file; throws when `from` is absent so a patch cannot silently do nothing. */
export function patchFile(dist, relative, from, to) {
  const file = join(dist, relative);
  const text = readFileSync(file, "utf8");
  if (!text.includes(from)) throw new Error(`${relative} does not contain ${JSON.stringify(from)}`);
  writeFileSync(file, text.replace(from, to));
}
