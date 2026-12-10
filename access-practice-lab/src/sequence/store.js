import { storage, safeJson } from "../util.js";
import { cleanSequence, cleanLesson, lessonKey, lessonRecord, readyToFinish } from "./model.js";

export const SEQUENCE_KEY = "accessPracticeLab:v1:sequence";
export const loadSequence = () => cleanSequence(safeJson(storage.get(SEQUENCE_KEY), null));
export function updateLesson(band, unit, week, patch) {
  const state = loadSequence();
  const current = lessonRecord(state, band, unit, week);
  const next = cleanLesson({ ...current, ...patch, updatedAt: new Date().toISOString() });
  if (!readyToFinish(next)) next.completedAt = "";
  state.bands[band] ||= { lessons: {} };
  state.bands[band].lessons[lessonKey(unit, week)] = next;
  storage.set(SEQUENCE_KEY, JSON.stringify(state));
  return next;
}

export function savePlan(band, plan) {
  const state = loadSequence();
  state.bands[band] = { lessons: {}, ...(state.bands[band] || {}), plan };
  storage.set(SEQUENCE_KEY, JSON.stringify(cleanSequence(state)));
}
