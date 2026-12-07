import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { modulePreloads, withPreloads } from "./preload-access-teacher.mjs";

test("preloads follow startup imports, not lazy ones, with the exact URL the browser requests", () => {
  const dist = mkdtempSync(join(tmpdir(), "teacher-preload-"));
  try {
    mkdirSync(join(dist, "access-teacher"), { recursive: true });
    mkdirSync(join(dist, "lib"));
    writeFileSync(
      join(dist, "access-teacher/main.js"),
      'import "../lib/a.js?v=1";\nexport * from "/lib/b.js";\nimport("../lib/lazy.js");\n',
    );
    for (const name of ["a", "b", "lazy", "inline", "panel"])
      writeFileSync(join(dist, "lib", `${name}.js`), "export const x = 1;\n");
    const html = `<head></head><script type="module" src="/access-teacher/main.js?v=2"></script>
<script type="module">import { x } from "/lib/inline.js"; import("/lib/panel.js");</script>`;
    const urls = modulePreloads(html, dist);
    assert.deepEqual(urls.sort(), [
      "/access-teacher/main.js?v=2",
      "/lib/a.js?v=1",
      "/lib/b.js",
      "/lib/inline.js",
      "/lib/panel.js",
    ]);
    const once = withPreloads(html, urls);
    assert.equal(withPreloads(once, urls), once, "running twice changes nothing");
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});
