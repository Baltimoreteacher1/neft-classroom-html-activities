// Language Page immersive pass: Field Test Bench models (Future Language), the Evidence Desk and the "Your path"
// ending (Adventure Worlds). The models must stay honest in direction and match the mission clues they cite.
import assert from "node:assert/strict";
import test from "node:test";
import { deskState } from "../access-practice-lab/src/adventures/desk.js";
import { closingLine, pathSummary } from "../access-practice-lab/src/adventures/recap.js";
import {
  hasBench,
  heatOutcome,
  lunarBattery,
  lunarLit,
  lunarOutcome,
  lunarSunPercent,
  trialFor,
} from "../access-practice-lab/src/future-language/site-lab-model.js";

const I = { S: (en) => en, T: (en) => en };

test("lunar model: sunlight matches the mission clue and the physics direction", () => {
  assert.equal(lunarSunPercent("rim"), 86, "the 86% rim sunlight is the mission's own clue");
  assert.equal(lunarSunPercent("basin"), 0, "a permanently shadowed basin never sees the sun");
  assert.equal(
    lunarSunPercent("plain"),
    50,
    "a non-polar site has two weeks of light, two of dark",
  );
  assert.equal(lunarLit("plain", 3), true);
  assert.equal(lunarLit("plain", 20), false);
});

test("lunar model: only the rim with a 2 m shield meets every constraint", () => {
  assert.equal(lunarOutcome("rim", 2).ready, true);
  assert.equal(lunarOutcome("rim", 1).safety, "weak");
  assert.equal(lunarOutcome("rim", 0).safety, "fail");
  const basin = lunarOutcome("basin", 3);
  assert.equal(basin.power, "fail", "no sunlight: the battery runs flat");
  assert.equal(basin.water, "met", "ice is on site");
  assert.ok(basin.flatDay >= 0 && basin.flatDay < 5);
  const plain = lunarOutcome("plain", 2);
  assert.equal(plain.power, "fail");
  assert.equal(plain.water, "fail");
  assert.ok(
    lunarBattery("rim").every((c) => c > 0),
    "the rim battery survives its short dark spells",
  );
  assert.ok(
    lunarOutcome("rim", 3).digDays > lunarOutcome("rim", 2).digDays,
    "more shielding costs digging time",
  );
});

test("heat model: shade and light pavement cool the street, with a budget trade-off", () => {
  const base = heatOutcome(0, 0);
  const trees = heatOutcome(40, 0);
  assert.equal(base.streetF, 98);
  assert.ok(trees.cooling >= 7 && trees.cooling <= 9, "matches the 7-9°F canopy clue");
  assert.ok(heatOutcome(40, 60).cost > 100, "doing everything blows the budget");
  assert.ok(heatOutcome(30, 30).safe && heatOutcome(30, 30).budgetOk, "a balanced plan works");
  assert.deepEqual(Object.keys(trialFor("city", { canopy: 10, coolPave: 20 })).sort(), [
    "canopy",
    "coolPave",
    "cost",
    "ready",
    "streetF",
  ]);
  assert.equal(hasBench({ system: "worlds", sceneId: "lunar" }), true);
  assert.equal(hasBench({ system: "worlds", sceneId: "garden" }), false);
});

test("evidence desk: cards light only when the student's own words name the clue", () => {
  const scene = { check: { evidenceFrom: "clues", needConnectors: ["cause"] } };
  const clues = [
    {
      id: "high",
      text: { en: "High pools: 3 anemones in our frames, all closed up tight." },
      keys: ["high", "anemones", "closed"],
    },
  ];
  assert.deepEqual(deskState(scene, "", clues), {
    cited: [],
    connectors: [],
    claim: false,
    evidence: false,
    reasoning: false,
    words: 0,
  });
  const mid = deskState(scene, "More anemones live in the low pools.", clues);
  assert.equal(mid.claim, true);
  assert.equal(mid.evidence, false);
  const full = deskState(
    scene,
    "More live low because the high pools had anemones closed up tight.",
    clues,
  );
  assert.deepEqual(full.cited, ["high"]);
  assert.equal(full.reasoning, true);
});

test("your path: the ending retells this student's own decisions", () => {
  const mission = {
    bands: {
      "6-8": [
        { kind: "clues", clues: [{ id: "a" }, { id: "b" }, { id: "c" }] },
        { kind: "choice", options: [{ text: { en: "Option A" } }, { text: { en: "Option B" } }] },
        { kind: "respond" },
      ],
    },
  };
  const entry = {
    scene: 2,
    trail: [],
    answers: {
      0: { picked: ["a"], aside: ["b"], seen: ["a", "b"] },
      1: { ok: true, chosen: 1, wrong: [0] },
      2: { text: "Because the clue shows it." },
    },
  };
  const sum = pathSummary(mission, "6-8", entry);
  assert.equal(sum.kept, 1);
  assert.equal(sum.setAside, 1);
  assert.equal(sum.revisedChoices, 1);
  assert.equal(sum.words, 5);
  assert.match(closingLine(I, sum), /changed your thinking/);
  const explorer = pathSummary(mission, "6-8", {
    ...entry,
    answers: { 0: { picked: ["a"], seen: ["a", "b", "c"] } },
  });
  assert.match(closingLine(I, explorer), /looked at everything/);
});
