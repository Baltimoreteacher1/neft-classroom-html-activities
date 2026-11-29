import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateTalkTurn,
  TALK_SCENES,
  validateTalkScene,
} from "../shared/award/talk-worlds-engine.js";

test("Talk Worlds ships 10 valid offline scenes (5 K–5, 5 6–8)", () => {
  assert.equal(TALK_SCENES.length, 10);
  assert.equal(TALK_SCENES.filter((s) => s.gradeBand === "K-5").length, 5);
  assert.equal(TALK_SCENES.filter((s) => s.gradeBand === "6-8").length, 5);
  for (const scene of TALK_SCENES) {
    const v = validateTalkScene(scene);
    assert.equal(v.ok, true, `Scene ${scene.id} invalid: ${v.errors.join(", ")}`);
    assert.equal(scene.offlineReady, true);
  }
  // Invalid scene rejected by validator
  assert.equal(validateTalkScene({ id: "bad" }).ok, false);
});

test("Talk Worlds branches cleanly on short, detailed, and repair responses", () => {
  const lab = TALK_SCENES.find((s) => s.id === "science-lab-partner");
  const shortRes = evaluateTalkTurn(lab, "It melted.");
  assert.equal(shortRes.branch, "short");
  assert.match(shortRes.replyEn, /Tell me more/i);

  const detailedRes = evaluateTalkTurn(
    lab,
    "The ice melted faster near the lamp because thermal heat energy increased the temperature.",
  );
  assert.equal(detailedRes.branch, "detailed");
  assert.equal(detailedRes.success, true);
  assert.equal(detailedRes.hasLinkingWord, true);

  const repairRes = evaluateTalkTurn(lab, "Can you say that again?");
  assert.equal(repairRes.branch, "repair");
  assert.equal(repairRes.usedRepairStrategy, true);
});
