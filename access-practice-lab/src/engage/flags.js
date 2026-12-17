// The engagement flags (shared/flags/registry.js: engage_feedback … class_quests) as a lab page sees them.
//
// A flag is on when the registry turns it on for everyone, or when this device carries a pilot code that the flag lists
// under cohorts.demo. A teacher gets a pilot code from a link: ?pilot=pilot-all (every phase) or ?pilot=pilot-live (one
// phase); ?pilot=off forgets it. The check runs on the device, so a guest page makes no request. A pilot code is a
// preview switch, never a permission: the server checks who may open a room or save a set on its own.
import { storage } from "../util.js";

export const PILOT_KEY = "accessPracticeLab:v1:pilot";
export const ENGAGE_FLAGS = Object.freeze([
  "engage_feedback",
  "engage_interactions",
  "live_class",
  "presenter_toolkit",
  "world_map",
  "quick_builder",
  "class_quests",
]);
const CODE = /^pilot-[a-z]{2,20}$/;

/** Reads ?pilot= once and remembers it on this device. Returns the code in force ("" when none). */
export function pilotCode(search = globalThis.location?.search || "") {
  const asked = new URLSearchParams(search).get("pilot");
  if (asked === "off") {
    storage.remove(PILOT_KEY);
    return "";
  }
  if (asked && CODE.test(asked)) {
    storage.set(PILOT_KEY, asked);
    return asked;
  }
  const saved = storage.get(PILOT_KEY) || "";
  return CODE.test(saved) ? saved : "";
}

let cached = null; // { code, flags }

/** { engage_feedback: boolean, … }. The registry loads on first use, so it never weighs on the lab shell. */
export async function engageFlags(search) {
  const code = pilotCode(search);
  if (cached?.code === code) return cached.flags;
  let flags = Object.fromEntries(ENGAGE_FLAGS.map((key) => [key, false]));
  try {
    const { isEnabled } = await import("../../../shared/flags/index.js");
    const ctx = { env: "production", trustedIds: false, demo: code || undefined };
    flags = Object.fromEntries(ENGAGE_FLAGS.map((key) => [key, isEnabled(key, ctx)]));
  } catch {
    /* the registry could not load: every page keeps its current behavior */
    return flags;
  }
  cached = { code, flags };
  return flags;
}
