// CI runs the suite in its own job, so `validate:ci` must drop the suite and nothing else.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ciGates } from "./ci-validate.mjs";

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
