// The prune step may only drop listed leftovers that nothing shipped names.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { planPrune } from "./prune-unused-dist.mjs";

const plan = (tree) =>
  planPrune(Object.keys(tree), (visit) => {
    for (const [rel, text] of Object.entries(tree)) visit(rel, text);
  });
const OLD = "assets/homework/homework-lab-8cbe5f77cd.bundle.js";
const NOW = "assets/homework/homework-lab-0123456789.bundle.js";

test("an old hashed bundle goes; the one a page links stays", () => {
  const { drop, used } = plan({
    [OLD]: "",
    [NOW]: "",
    "lessons/1-1/homework.html": `src="/${NOW}"`,
  });
  assert.deepEqual(drop, [OLD]);
  assert.deepEqual(used, [NOW]);
});

test("a file naming only itself is still unused", () => {
  assert.deepEqual(plan({ [OLD]: `/* ${OLD} */` }).drop, [OLD]);
});

test("an unlisted file is never dropped, even when nothing names it", () => {
  assert.deepEqual(
    plan({ "lessons/1-1/index.html": "", "math/word-problems/unit-2.json": "" }).drop,
    [],
  );
});

test("a link with an encoded space counts as a use", () => {
  const page = "math/unit-6/pemdas-alchemy/index 2.html";
  assert.deepEqual(plan({ [page]: "", "a.html": 'href="index%202.html"' }).drop, []);
});

test("the build runs the step last, after every step that writes links", () => {
  const { build } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url))).scripts;
  assert.ok(build.endsWith("&& node tools/prune-unused-dist.mjs"));
});
