// Intervention Log: browser-local storage with an undo stack.
// The array lives under KEY ("nt-mtss-log-v1", unchanged). It is read forward through normalizeAll, so records
// saved by earlier versions load as they were. Nothing is ever sent to a server.
import { KEY, normalizeAll } from "./model.js";

const UNDO_LIMIT = 20;
const undoStack = [];
let records = [];
let blocked = false;

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return normalizeAll(raw ? JSON.parse(raw) : []);
  } catch {
    blocked = true;
    return [];
  }
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
    blocked = false;
    return true;
  } catch {
    blocked = true;
    return false;
  }
}

export function init() {
  records = load();
  return records;
}

export const all = () => records;
export const find = (id) => records.find((r) => r.id === id);
export const storageBlocked = () => blocked;
export const canUndo = () => undoStack.length > 0;
export const undoLabel = () => undoStack[undoStack.length - 1]?.label || "";

/** Replaces the list, remembering the old one so undo() can bring it back. Returns false if it could not save. */
export function commit(next, label) {
  undoStack.push({ label, json: JSON.stringify(records) });
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  records = next;
  return persist();
}

/** Brings back the list before the last change. Returns that change's label, or "" when there is nothing to undo. */
export function undo() {
  const last = undoStack.pop();
  if (!last) return "";
  records = normalizeAll(JSON.parse(last.json));
  persist();
  return last.label;
}

/** Another tab changed the log: pick it up. */
export function reloadFromStorage() {
  records = load();
  return records;
}
