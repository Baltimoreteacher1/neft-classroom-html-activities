// Retell Ladder (Part 2 Feature 11): after a listening item, the student retells in their own
// words with picture cues, then adds one more detail, then adds one reason. Pure, storage-free
// logic lives here; shared/bcpss/retell-ladder-view.js holds the DOM + MediaRecorder parts.
import registry from "../flags/registry.js";

export const RETELL_LADDER_FLAG_KEY = "bcpss_retell_ladder";
const STORAGE_KEY = "bcpss:retell-ladder:v1";

export function retellLadderEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === RETELL_LADDER_FLAG_KEY)?.default === true;
}

/** The three rungs, in the exact order the spec names them. Rung 0 ("retell") is always the
 * starting point; a device decides for itself how far a student goes by choosing to continue. */
export const RUNGS = Object.freeze(["retell", "add_detail", "add_reason"]);

/** Store the highest rung reached for one activity attempt, on-device only, keyed by unit+item
 * so a future Language Snapshot feature can read it back by the same key. Never sends anything
 * over the network - this module touches localStorage only. */
export function recordRung(unitId, itemId, rungIndex, store = globalThis.localStorage) {
  if (!unitId || !itemId) return null;
  const clamped = Math.max(0, Math.min(RUNGS.length - 1, Number(rungIndex) || 0));
  let all = {};
  try {
    all = JSON.parse(store?.getItem?.(STORAGE_KEY) || "{}") || {};
  } catch {
    all = {};
  }
  const key = `${unitId}:${itemId}`;
  const prevIndex = RUNGS.indexOf(all[key]?.rung);
  // The highest rung ever reached is what the Snapshot cares about - a later, shorter attempt
  // never erases an earlier, fuller one.
  const nextIndex = Math.max(prevIndex, clamped);
  const entry = { rung: RUNGS[nextIndex], reachedAt: Date.now() };
  all[key] = entry;
  try {
    store?.setItem?.(STORAGE_KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: the rung simply isn't remembered, same as never recording */
  }
  return entry;
}

export function rungFor(unitId, itemId, store = globalThis.localStorage) {
  try {
    const all = JSON.parse(store?.getItem?.(STORAGE_KEY) || "{}") || {};
    return all[`${unitId}:${itemId}`]?.rung || null;
  } catch {
    return null;
  }
}

/** All stored rungs for a unit - the shape a future Language Snapshot reads. Documented here so
 * that feature doesn't have to guess the storage key or shape. */
export function allRungsForUnit(unitId, store = globalThis.localStorage) {
  let all = {};
  try {
    all = JSON.parse(store?.getItem?.(STORAGE_KEY) || "{}") || {};
  } catch {
    all = {};
  }
  const prefix = `${unitId}:`;
  return Object.entries(all)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, value]) => ({ itemId: key.slice(prefix.length), ...value }));
}
