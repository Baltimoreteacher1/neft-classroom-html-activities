import assert from "node:assert/strict";
import test from "node:test";

import {
  getStudioNavigation,
  studioHref,
} from "../access-practice-lab/src/platform/shellIntegration.js";

test("studio quick navigation orders every activity and returns to the hub at both ends", () => {
  const bridge = getStudioNavigation("bridge");
  assert.deepEqual(
    [bridge.previous.path, bridge.current.path, bridge.next.path, bridge.index, bridge.total],
    ["", "bridge", "architect", 1, 5],
  );

  const architect = getStudioNavigation("architect");
  assert.deepEqual([architect.previous.path, architect.next.path], ["bridge", "simulator"]);

  const familyBridge = getStudioNavigation("family-bridge");
  assert.deepEqual([familyBridge.previous.path, familyBridge.next.path], ["radar", ""]);
  assert.equal(getStudioNavigation("unknown"), null);
});

test("studio links keep the selected grade band in the URL", () => {
  assert.equal(studioHref("architect", "2-3"), "/access-practice-lab/architect?grades=2-3");
  assert.equal(studioHref("", "6-8"), "/access-practice-lab/?grades=6-8");
  assert.equal(studioHref("bridge", ""), "/access-practice-lab/bridge");
});
