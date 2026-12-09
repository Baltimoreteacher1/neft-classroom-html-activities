// The expedition-world Rive asset: pure state (shared/expedition-world-model.mjs), the Unit 1/10 freeze, and the
// agreement between the model, the contract and the RML. Rive never decides anything; these tests prove it only draws
// what the lab's own state says.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  SITE_COUNT,
  WORLD_THEMES,
  worldRiveEligible,
  worldViewModel,
} from "../curriculum/learning-labs/shared/expedition-world-model.mjs";
import { expeditionWorlds } from "../curriculum/learning-labs/shared/expedition-worlds.mjs";

const LABS = "curriculum/learning-labs";
const contract = JSON.parse(readFileSync("rive/expedition-world/contract.json", "utf8"));
const rml = readFileSync("rive/expedition-world/expedition-world.rml", "utf8");
const labs = readdirSync(LABS, { withFileTypes: true })
  .filter((d) => d.isDirectory() && expeditionWorlds[d.name])
  .map((d) => ({
    id: d.name,
    ...JSON.parse(readFileSync(`${LABS}/${d.name}/content.json`, "utf8")),
  }));

test("every world theme is one of the six, and all six exist", () => {
  const used = new Set(Object.values(expeditionWorlds).map((w) => w.theme));
  assert.deepEqual([...used].sort(), [...WORLD_THEMES].sort());
});

test("view model: restored sites, selection and theme come straight from the lab's state", () => {
  assert.deepEqual(worldViewModel("city", [], -1), {
    theme: "city",
    site0Restored: false,
    site1Restored: false,
    site2Restored: false,
    selected: -1,
  });
  assert.deepEqual(worldViewModel("ocean", [2, 0], 1), {
    theme: "ocean",
    site0Restored: true,
    site1Restored: false,
    site2Restored: true,
    selected: 1,
  });
  assert.equal(worldViewModel("mountain", [0, 1, 2], 2).site1Restored, true);
});

test("view model: bad input is ignored, never guessed", () => {
  assert.equal(worldViewModel("jungle", [0]), null);
  assert.deepEqual(worldViewModel("city", [7, -1, 1.5, "0", null, 1, 1], 9), {
    theme: "city",
    site0Restored: false,
    site1Restored: true,
    site2Restored: false,
    selected: -1,
  });
  assert.equal(worldViewModel("city", "nope", "x").selected, -1);
  assert.equal(SITE_COUNT, 3);
});

test("the scene's restored count always equals the SVG's repaired.length", () => {
  for (let mask = 0; mask < 8; mask++) {
    const repaired = [0, 1, 2].filter((i) => mask & (1 << i));
    const vm = worldViewModel("factory", repaired);
    assert.equal(
      [vm.site0Restored, vm.site1Restored, vm.site2Restored].filter(Boolean).length,
      repaired.length,
    );
  }
});

test("Units 1 and 10 never mount; Units 2-9 do; a lab without a unit does not", () => {
  const frozen = labs
    .filter((l) => l.unit === 1 || l.unit === 10)
    .map((l) => l.id)
    .sort();
  assert.deepEqual(frozen, [
    "invention-playground",
    "math-detectives",
    "my-math-next",
    "neighborhood-makers",
    "pattern-studio",
    "symmetry-safari",
  ]);
  for (const l of labs) assert.equal(worldRiveEligible(l), l.unit >= 2 && l.unit <= 9, l.id);
  assert.equal(labs.filter(worldRiveEligible).length, labs.length - 6);
  assert.equal(worldRiveEligible({ id: "challenge-mission" }), false);
  assert.equal(worldRiveEligible({ unit: "5" }), false);
  assert.equal(worldRiveEligible(null), false);
});

test("contract, model and RML agree on the view model", () => {
  const props = contract.viewModel.properties;
  assert.deepEqual(Object.keys(props).sort(), [
    "restored",
    "selected",
    "site0Restored",
    "site1Restored",
    "site2Restored",
    "theme",
  ]);
  assert.deepEqual(props.theme.values, WORLD_THEMES);
  const vm = worldViewModel("city", [0], 0);
  for (const key of Object.keys(vm)) assert.ok(props[key], `contract lists ${key}`);
  for (const key of Object.keys(props))
    assert.ok(
      new RegExp(`ViewModelProperty\\w+ [^>]*name="${key}"`).test(rml),
      `RML declares ${key}`,
    );
  const enumKeys = [...rml.matchAll(/<DataEnumValue [^>]*key="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(
    enumKeys,
    WORLD_THEMES,
    "RML enum order is the model's order (the state machine reads the index)",
  );
  assert.equal(contract.artboard, "World");
  assert.doesNotMatch(rml, /<Text\b/, "no text in the scene: every word is in the page");
});

test("the host keeps the SVG fallback and gates on the model", () => {
  const src = readFileSync(`${LABS}/shared/expedition.mjs`, "utf8");
  assert.match(
    src,
    /role="img" aria-label="Expedition landscape: \$\{repaired\.length\} of 3 locations restored"/,
  );
  assert.match(src, /role="status"/);
  assert.match(src, /mountRiveAsset\(host, 'expedition-world'/);
  assert.match(src, /worldRiveEligible\(lab\)/);
  assert.doesNotMatch(src, /setTimeout|setInterval|lives|streak/);
});
