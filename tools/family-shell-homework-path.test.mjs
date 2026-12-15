// family-shell.js must recognise a homework page at the clean URL production serves (/lessons/<id>/homework) as well
// as the file path (/lessons/<id>/homework.html). The .html-only check left the Family Math Guide (Rive) unbooted
// and the Studio link without ?lesson= for every real visitor until 2026-12-08.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const src = readFileSync(
  new URL("../curriculum/family-connections/shared/family-shell.js", import.meta.url),
  "utf8",
);
const decl = src.match(/const isHomework = (\/.+\/)\.test\(path\);/);

test("family-shell declares one homework predicate and uses it everywhere", () => {
  assert.ok(decl, "isHomework predicate missing");
  assert.ok(
    !src.includes('path.includes("/homework.html")'),
    "an .html-only homework check came back",
  );
  // Rive boots lazily (after the family acts, f2e99ddf39), so the import sits inside the isHomework block
  // rather than on the same line; what must hold is that the homework branch still loads the engine.
  // The Case File boots in its own isHomework block, so check every homework block, not only the first.
  const blocks = src
    .split("if (isHomework) {")
    .slice(1)
    .map((b) => b.slice(0, b.indexOf("\n}\n") + 2));
  assert.ok(blocks.length > 0, "no homework branch boots Rive");
  assert.ok(
    blocks.some((b) => /import\("\/assets\/rive\/rive-math-engine\.js"\)/.test(b)),
    "the homework branch no longer loads the Rive engine",
  );
});

test("the predicate matches both URL forms and nothing else", () => {
  const re = eval(decl[1]);
  for (const p of [
    "/lessons/6-6/homework",
    "/lessons/6-6/homework.html",
    "/lessons/6-1-part2/homework",
  ])
    assert.ok(re.test(p), p);
  for (const p of ["/lessons/6-6/homework-es", "/curriculum/family-connections/", "/lessons/6-6/"])
    assert.ok(!re.test(p), p);
});

test("negative control: the old .html-only check misses the clean URL", () => {
  assert.equal("/lessons/6-6/homework".includes("/homework.html"), false);
});
