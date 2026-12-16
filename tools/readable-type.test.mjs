// No on-screen text rule on thelanguagepage.com asks for less than 16px (data/product-decisions.json: lp-readable-type).
import assert from "node:assert/strict";
import test from "node:test";
import { fixCss, raiseSize, run } from "./readable-type.mjs";

test("small sizes are raised, and sizes that are already readable stay as written", () => {
  assert.equal(raiseSize("0.75rem"), "1rem");
  assert.equal(raiseSize("15px"), "1.0625rem");
  assert.equal(raiseSize("0.85em"), "max(1rem, 0.85em)");
  assert.equal(raiseSize("clamp(0.9rem, 2vw, 1.4rem)"), "clamp(1rem, 2vw, 1.4rem)");
  for (const fine of ["1rem", "18px", "1.2em", "clamp(1rem, 2vw, 2rem)", "inherit"])
    assert.equal(raiseSize(fine), fine);
});

test("paper and drawings keep their own sizes; a class that only contains the word text does not", () => {
  const sizes = (css) => fixCss(css).found.length;
  assert.equal(sizes("@media print{p{font-size:9pt;font-size:12px}}"), 0);
  assert.equal(sizes(".map svg text{font-size:9px}"), 0);
  assert.equal(sizes(".label{fill:#000;font-size:9px}"), 0);
  assert.equal(sizes(".tile-text{font-size:12px}"), 1);
});

test("every stylesheet, page and script on the site passes", () => {
  const left = run().map((r) => `${r.file}: ${r.found[0].selector} ${r.found[0].from}`);
  assert.deepEqual(left, [], "raise these with: node tools/readable-type.mjs --write");
});
