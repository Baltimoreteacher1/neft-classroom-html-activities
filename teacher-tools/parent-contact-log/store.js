// Browser-local storage for the Parent Contact Log. Keys and shapes are shared with the earlier version of this
// tool, so saved logs keep loading:
//   nt-parent-contact-log-v1  array of entries (see log-model.js)
//   nt-contact-roster-v1      array of pasted student names (the "pasted list")
//   nt-contact-prefs-v1       { teacher, source, lastMethod, lastReason }
// When the browser blocks storage the tool still works for the session; saved() reports false so the page can say so.
import { normalizeLog } from "./log-model.js";

export const LOG_KEY = "nt-parent-contact-log-v1";
export const ROSTER_KEY = "nt-contact-roster-v1";
export const PREFS_KEY = "nt-contact-prefs-v1";
export const DEFAULT_PREFS = {
  teacher: "",
  source: "",
  lastMethod: "Phone",
  lastReason: "Positive",
};

export function createStore(storage = globalThis.localStorage) {
  const memory = new Map();
  let blocked = false;
  const read = (key, fallback) => {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return memory.has(key) ? memory.get(key) : fallback;
    }
  };
  const write = (key, value) => {
    memory.set(key, value);
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      blocked = true;
      return false;
    }
  };
  return {
    get blocked() {
      return blocked;
    },
    loadLog: () => normalizeLog(read(LOG_KEY, [])),
    saveLog: (entries) => write(LOG_KEY, entries),
    loadRoster: () => {
      const v = read(ROSTER_KEY, []);
      return (Array.isArray(v) ? v : []).map((n) => String(n).trim()).filter(Boolean);
    },
    saveRoster: (names) => write(ROSTER_KEY, names),
    loadPrefs: () => ({ ...DEFAULT_PREFS, ...read(PREFS_KEY, {}) }),
    savePrefs: (prefs) => write(PREFS_KEY, prefs),
  };
}
