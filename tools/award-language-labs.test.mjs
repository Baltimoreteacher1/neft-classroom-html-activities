import assert from "node:assert/strict";
import test from "node:test";
import { defaultLabState, LANGUAGE_LABS } from "../shared/award/language-labs-engine.js";

test("Language Labs ships 6 offline simulations (3 K–5, 3 6–8) that auto-generate KLU-tagged prompts", () => {
  assert.equal(LANGUAGE_LABS.length, 6);
  assert.equal(LANGUAGE_LABS.filter((l) => l.gradeBand === "K-5").length, 3);
  assert.equal(LANGUAGE_LABS.filter((l) => l.gradeBand === "6-8").length, 3);

  for (const lab of LANGUAGE_LABS) {
    assert.ok(["Narrate", "Inform", "Explain", "Argue"].includes(lab.klu));
    const st = defaultLabState(lab);
    const d1 = lab.describeState(st);
    assert.ok(d1.promptEn && d1.promptEs && d1.frameEn);
    assert.match(lab.renderSvg(st), /<svg/);

    // Mutate first control and confirm prompt dynamically reflects the student's change
    const ctrl = lab.controls[0];
    const alt = { ...st, [ctrl.id]: ctrl.min === st[ctrl.id] ? ctrl.max : ctrl.min };
    const d2 = lab.describeState(alt);
    assert.notEqual(
      d1.promptEn,
      d2.promptEn,
      `prompt should update when ${lab.id}.${ctrl.id} changes`,
    );
  }
});
