// Domain Lab progress: one record per band under the lab's Save/Resume prefix, so the progress code and the
// backup carry it. The key has three parts after the prefix on purpose: allRecords() reads only
// <domain>:<level> keys, so this record never shows up as a fake skill room on the Passport.
// Nothing here leaves the device. Recordings are never stored (the recorder keeps them in the tab only).
import { PREFIX } from "../store.js";
import { safeJson, storage } from "../util.js";
import { cleanTaskState } from "./model.js";
import TASKS_35 from "./tasks-35.js";
import TASKS_68 from "./tasks-68.js";

export const dlKey = (band) => `${PREFIX}:domainLab:v1:${band === "6-8" ? "6-8" : "3-5"}`;
export const labBand = (band) => (band === "6-8" ? "6-8" : "3-5");
export const tasksFor = (band) => (labBand(band) === "6-8" ? TASKS_68 : TASKS_35);
export const findTask = (band, id) => tasksFor(band).find((t) => t.id === id) || null;

export function loadDl(band) {
  const raw = safeJson(storage.get(dlKey(band)), null);
  const tasks = raw && typeof raw.tasks === "object" && !Array.isArray(raw.tasks) ? raw.tasks : {};
  return { tasks };
}
export const taskState = (band, id) => cleanTaskState(loadDl(band).tasks[id]);
export function saveTaskState(band, id, state) {
  const rec = loadDl(band);
  rec.tasks[id] = { ...state, at: new Date().toISOString() };
  storage.set(dlKey(band), JSON.stringify(rec));
}
export function resetTask(band, id) {
  const rec = loadDl(band);
  delete rec.tasks[id];
  storage.set(dlKey(band), JSON.stringify(rec));
}
