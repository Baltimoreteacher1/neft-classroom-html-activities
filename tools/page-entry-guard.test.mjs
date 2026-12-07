import assert from "node:assert/strict";
import test from "node:test";
import { importedPageEntries } from "../scripts/lib/page-entry-guard.mjs";

const chunk = (fileName, imports = [], facade = null) => ({
  type: "chunk",
  fileName,
  imports,
  isEntry: Boolean(facade),
  facadeModuleId: facade,
});
const bundle = (...chunks) => Object.fromEntries(chunks.map((c) => [c.fileName, c]));

test("a chunk that imports another page's entry is reported", () => {
  const found = importedPageEntries(
    bundle(chunk("tool.js", [], "/repo/tool/index.html"), chunk("lesson-part.js", ["tool.js"])),
  );
  assert.deepEqual(found, ["lesson-part.js imports tool.js"]);
});

test("shared chunks and module entries may be imported", () => {
  const clean = bundle(
    chunk("shared.js"),
    chunk("bridge.js", [], "/repo/engine/bridge.js"),
    chunk("lesson.js", ["shared.js", "bridge.js"], "/repo/lessons/1-1/index.html"),
  );
  assert.deepEqual(importedPageEntries(clean), []);
});
