// CI runs the suite in its own job, so `validate:ci` must drop the suite and nothing else.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { ciGates, gatePlan, schedule } from "./ci-validate.mjs";

test("CI's gate list is validate without the unit suite", () => {
  const { validate } = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  ).scripts;
  const all = validate.split("&&").map((command) => command.trim());
  assert.ok(
    all.includes("npm run test"),
    "validate no longer runs the suite; revisit the CI split",
  );
  assert.deepEqual(
    ciGates(validate),
    all.filter((command) => command !== "npm run test"),
  );
});

const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const gates = ciGates(scripts.validate);

test("every gate is scheduled exactly once", () => {
  const { lanes, last } = schedule(gates);
  assert.deepEqual([...lanes.flat(), ...last].sort(), [...gates].sort());
  assert.ok(lanes.every((lane) => lane.length > 0) && last.length > 0, "a named gate was renamed");
});

test("only plain calls to test files that npm test finds are skipped", () => {
  const covered = gates.flatMap((gate) => gatePlan(gate, scripts).covered);
  assert.ok(covered.length > 50, "nothing is skipped any more; the split no longer saves time");
  for (const command of covered) {
    for (const file of command.replace(/^node (--test )?/, "").split(" ")) {
      assert.match(file, /\.test\.(mjs|cjs|js)$/);
      assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${file} does not exist`);
    }
  }
});

test("no command is lost: a gate's plan holds every link of its script", () => {
  const leaves = (command) => {
    const name = /^npm run ([\w:.-]+)$/.exec(command)?.[1];
    return name && scripts[name]
      ? scripts[name].split("&&").flatMap((link) => leaves(link.trim()))
      : [command];
  };
  for (const gate of gates) {
    const { run, covered } = gatePlan(gate, scripts);
    assert.deepEqual([...run, ...covered].flatMap(leaves).sort(), leaves(gate).sort(), gate);
  }
});

test("a call that could differ from the unit suite's own run is kept", () => {
  const kept = [
    "FAST=1 node a.test.mjs",
    "node a.test.mjs --write",
    "node --test tools/a*.test.mjs",
    "node dist/a.test.mjs",
    "node ../a.test.mjs",
    "node tools/check.mjs",
  ];
  const plan = gatePlan("npm run gate", { gate: ["node b.test.mjs", ...kept].join(" && ") });
  assert.deepEqual(plan, { run: kept, covered: ["node b.test.mjs"] });
});

test("a script with hooks or shell syntax is run whole", () => {
  const hooked = { gate: "node a.test.mjs && npm run x", x: "node b.test.mjs", prex: "echo hi" };
  assert.deepEqual(gatePlan("npm run gate", hooked).run, ["npm run x"]);
  const shell = { gate: "node a.test.mjs || node b.test.mjs" };
  assert.deepEqual(gatePlan("npm run gate", shell).run, ["npm run gate"]);
});
