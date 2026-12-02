import assert from "node:assert/strict";
import { test } from "node:test";
import { DISCLAIMER, disclaimerOk } from "../shared/access-lab2/disclaimer.js";
import {
  accessBridgeEnabled,
  BRIDGE_DISCLAIMER,
  buildAccessBridge,
} from "../shared/bcpss/access-bridge.mjs";
import registry from "../shared/flags/registry.js";

test("flag: bcpss_access_bridge ships dark (default false)", () => {
  assert.equal(registry.flags.find((f) => f.key === "bcpss_access_bridge")?.default, false);
});

test("BRIDGE_DISCLAIMER is the lab's own real disclaimer text, not a rewritten copy", () => {
  assert.equal(BRIDGE_DISCLAIMER, DISCLAIMER);
  assert.ok(disclaimerOk(BRIDGE_DISCLAIMER));
});

test("buildAccessBridge: groups real activities by the ACCESS task type their own domain prepares for", () => {
  const activities = [
    { title: "Listen Up", domain: "Listening" },
    { title: "Word Sort", domain: "Vocabulary" },
    { title: "Read Along", domain: "Reading" },
    { title: "Memory Match", domain: "Game" },
  ];
  const groups = buildAccessBridge(activities);
  const byType = Object.fromEntries(
    groups.map((g) => [g.taskType, g.activities.map((a) => a.title)]),
  );
  assert.deepEqual(byType["Listening practice"], ["Listen Up"]);
  assert.deepEqual(byType["Reading practice"].sort(), ["Read Along", "Word Sort"]);
  assert.ok(!("Game practice" in byType), "an unmapped domain must never be invented a task type");
});

test("buildAccessBridge negative control: no activities, no groups, never invents one", () => {
  assert.deepEqual(buildAccessBridge([]), []);
  assert.deepEqual(buildAccessBridge(undefined), []);
});

test("buildAccessBridge: 1-indexed activity numbers are real positions in the unit's own list", () => {
  const activities = [
    { title: "A", domain: "Game" },
    { title: "B", domain: "Reading" },
  ];
  const groups = buildAccessBridge(activities);
  assert.equal(groups[0].activities[0].index, 2);
});
