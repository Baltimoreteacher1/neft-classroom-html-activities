// A bulk vocabulary edit once cut the prefix off several control ids, so
// NetFold 3D crashed on load and RatioLab crashed when a slider moved.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

for (const page of ["netfold-3d", "ratiolab"]) {
  test(`${page}: every control the script writes to exists exactly once`, () => {
    const html = readFileSync(new URL(`../${page}/index.html`, import.meta.url), "utf8");
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    const used = [...html.matchAll(/getElementById\(["']([^"']+)["']\)\s*\./g)].map(
      (match) => match[1],
    );
    assert.ok(used.length > 5, "expected the page script to use element ids");
    const missing = [...new Set(used)].filter((id) => !ids.includes(id));
    const repeated = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
    assert.deepEqual({ missing, repeated }, { missing: [], repeated: [] });
  });
}
