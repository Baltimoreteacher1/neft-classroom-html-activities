// Misconception Radar data loaders: no gate logic, so the page generator can import them cheaply.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildRegistry } from "@eduwonderlab/engine/core/radar/radar.js";
import { REPO_ROOT } from "./curriculum-source.mjs";

const read = (p) => JSON.parse(readFileSync(join(REPO_ROOT, p), "utf8"));

/** Seeds of the mini-practice sets a page embeds: a family that finishes one set gets the next. */
export const PAGE_SEEDS = [11, 23, 37, 41];

export function loadRegistry() {
  return buildRegistry(
    read("data/misconception-radar/registry.json"),
    read("data/misconception-taxonomy.json").taxonomy,
  );
}

export function loadSidecar(lessonId) {
  const path = join(REPO_ROOT, "data", "misconception-radar", `${lessonId}.json`);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
}
