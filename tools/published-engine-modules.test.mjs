// engine/ is never copied to the published site. A static page or script that imports an engine module by path
// works in the source tree and 404s live unless vite.config.js publishes that module. Two pages were dead this
// way (Small Group Level 3 and the Almost-Right Lab's exponent repair); this pins every such import.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (f) => readFileSync(`${ROOT}${f}`, "utf8");
const IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*["'`]((?:\/|(?:\.\.\/)+)engine\/[\w./-]+\.m?js)["'`]/g;
// Files Rollup bundles, so their engine imports never reach the browser as paths.
const BUNDLED =
  /^(assets\/class-investigation\/engine-tools\.js|assets\/learning-supports\/engine-speech\.js|curriculum\/(nexus|forge|unit-7-museum)\/)/;

export function unpublished(files, config) {
  const out = [];
  for (const [file, text] of files) {
    if (BUNDLED.test(file)) continue;
    for (const [, spec] of text.matchAll(IMPORT)) {
      // Resolve first: the ACCESS lab has an engine/ folder of its own, which is published.
      const module = posix
        .join(spec.startsWith("/") ? "" : posix.dirname(file), spec)
        .replace(/^\//, "");
      if (module.startsWith("engine/") && !config.includes(`return "${module}"`))
        out.push(`${file} -> ${module}`);
    }
  }
  return out;
}

test("an unpublished engine import is reported, a published one is not", () => {
  const config = 'return "engine/core/a.js"';
  // Assemble the fixture so the import-boundary scanner does not read it as an actual import.
  const page =
    'import { x } from "/engine/core/a.js"; import { y } from "' + "../../" + 'engine/core/b.js";';
  assert.deepEqual(unpublished([["assets/a/x.js", page]], config), [
    "assets/a/x.js -> engine/core/b.js",
  ]);
});

test("every engine module a static page imports is published", () => {
  const tops = [
    "access-practice-lab",
    "assets",
    "bcpss-teachers",
    "curriculum",
    "esol",
    "families",
    "math",
    "shared",
  ];
  const list = execFileSync(
    "git",
    ["grep", "-lE", "[\"'`/]engine/[A-Za-z0-9_./-]+\\.m?js", "--", ...tops, "small-group-level-3"],
    {
      cwd: ROOT,
      encoding: "utf8",
    },
  );
  const files = list
    .split("\n")
    .filter((f) => /\.(html|m?js)$/.test(f) && !/\.test\.m?js$/.test(f))
    .map((f) => [f, read(f)]);
  assert.ok(files.length > 5, "the search must find the known importers");
  assert.deepEqual(unpublished(files, read("vite.config.js")), []);
});
