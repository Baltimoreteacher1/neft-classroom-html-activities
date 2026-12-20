import assert from "node:assert/strict";
import test from "node:test";
import { detectVisualMismatch } from "../scripts/homework-alignment.mjs";

const eqConfig = { title: "Write Equations", standard: "6.EE.7", unit: 8 };

test("detectVisualMismatch ignores exponent glossary examples inside script tags", () => {
  const html =
    '<main><p>Solve the equation n + 3 = 8.</p></main><script>const g = {"example":"In 2³, the exponent is 3"};</script>';
  const res = detectVisualMismatch(eqConfig, html);
  assert.equal(res.topic, "equations");
  assert.equal(res.wrongTopic, false);
});

test("detectVisualMismatch still flags a rendered exponent visual on an equations page", () => {
  const html = "<main><div>Base = 2 · Exponent = 3 · Multiply 2 three times</div></main>";
  const res = detectVisualMismatch(eqConfig, html);
  assert.equal(res.topic, "equations");
  assert.equal(res.wrongTopic, true);
});
