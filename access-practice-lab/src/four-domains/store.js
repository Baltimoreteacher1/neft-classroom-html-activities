// Four-Domain Quest progress: one record per band under the lab's Save/Resume prefix, so the progress code and the
// backup carry it. Like the Context Lab key, it has three parts after the prefix on purpose: allRecords() reads only
// <domain>:<level> keys, so this record never shows up as a fake skill room on the Passport.
//   accessPracticeLab:v1:fourDomains:v1:<3-5|6-8>  →  { quests: { <questId>: questState } }
// Nothing here leaves the device. Recordings are never stored (the recorder keeps them in the tab only).
import { PREFIX } from "../store.js";
import { safeJson, storage } from "../util.js";
import { cleanQuestState } from "./model.js";
import QUESTS_35 from "./quests-35.js";
import QUESTS_68 from "./quests-68.js";

export const QUEST_BANDS = Object.freeze(["3-5", "6-8"]);
export const questBand = (band) => (QUEST_BANDS.includes(band) ? band : null);
export const fdKey = (band) => `${PREFIX}:fourDomains:v1:${band === "6-8" ? "6-8" : "3-5"}`;
export const questsFor = (band) => (band === "6-8" ? QUESTS_68 : band === "3-5" ? QUESTS_35 : []);
export const findQuest = (band, id) => questsFor(band).find((q) => q.id === id) || null;

function load(band) {
  const raw = safeJson(storage.get(fdKey(band)), null);
  const quests =
    raw && typeof raw.quests === "object" && !Array.isArray(raw.quests) ? raw.quests : {};
  return { quests };
}
/** The saved state of one quest; `level` seeds the support tier of a quest that was never started. */
export const questState = (band, id, level = 2) => cleanQuestState(load(band).quests[id], level);
export function saveQuestState(band, id, state) {
  const rec = load(band);
  rec.quests[id] = { ...state, at: new Date().toISOString() };
  storage.set(fdKey(band), JSON.stringify(rec));
}
export function resetQuest(band, id) {
  const rec = load(band);
  delete rec.quests[id];
  storage.set(fdKey(band), JSON.stringify(rec));
}
