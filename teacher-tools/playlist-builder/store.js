// Browser storage for the Playlist Builder. Every read and write is guarded: blocked storage never throws.
// All keys start with "neft_pb_", a built-in prefix of the kit backup, so they are already in "Back up & restore".
import { readLibrary } from "./playlist-core.js";

export const DRAFT_KEY = "neft_pb_builder";
export const LIBRARY_KEY = "neft_pb_library_v1";
export const THEME_KEY = "neft_pb_theme";
export const PROGRESS_PREFIX = "neft_pb_progress_";

export function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/** Returns true when the write stuck. */
export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const readSaved = () => readLibrary(readJson(LIBRARY_KEY, null));
export const writeSaved = (lib) => writeJson(LIBRARY_KEY, lib);

export function readTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "light";
  } catch {
    return "light";
  }
}

export function writeTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* theme just will not persist */
  }
}
