// ACCESS Bridge (Part 2 Feature 17): links a unit's own activities to the ACCESS-style practice
// task type they prepare for, in the ACCESS Practice Lab. Reuses the lab's own mandatory
// disclaimer verbatim (shared/access-lab2/disclaimer.js) - this feature invents no new wording
// about what the lab is or is not.

import registry from "../flags/registry.js";
import { DISCLAIMER } from "../access-lab2/disclaimer.js";

export const ACCESS_BRIDGE_FLAG_KEY = "bcpss_access_bridge";
export const BRIDGE_DISCLAIMER = DISCLAIMER;

const DOMAIN_TASK_TYPE = Object.freeze({
  Listening: "Listening practice",
  Speaking: "Speaking practice",
  Reading: "Reading practice",
  Writing: "Writing practice",
  Vocabulary: "Reading practice",
});

export function accessBridgeEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === ACCESS_BRIDGE_FLAG_KEY)?.default === true;
}

/**
 * Group a unit's own real activities by the ACCESS-style task type their domain prepares for.
 * An activity whose domain has no real mapping (e.g. "Game") is left out rather than guessed at.
 */
export function buildAccessBridge(activities) {
  const list = Array.isArray(activities) ? activities : [];
  const groups = new Map();
  list.forEach((activity, i) => {
    const taskType = DOMAIN_TASK_TYPE[activity?.domain];
    if (!taskType) return;
    if (!groups.has(taskType)) groups.set(taskType, { taskType, activities: [] });
    groups.get(taskType).activities.push({ index: i + 1, title: activity.title, domain: activity.domain });
  });
  return [...groups.values()];
}
