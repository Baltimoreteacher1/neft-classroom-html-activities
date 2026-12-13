// Vocabulary ecosystem · local store.
//
// One record per device, under the lab's existing storage prefix, so a student
// opens the same wordbook from any activity without another account or code.
// The payload is:
//   { v: 1, entries: [...], sets: [...], lastOpenAt }
// Nothing here uses the network. Cloud sync is deliberately absent; a future
// approved sync can read/write this shape without changing the views.
import { safeJson, storage } from "../util.js";
import {
  deleteEntry as dropEntry,
  entryFromItem,
  normalizeEntry,
  reviewEntry,
  upsertEntry,
} from "./model.js";

export const KEY = "accessPracticeLab:v1:living-dictionary";
export const CHANGE_EVENT = "lp:vocab-changed";
export const SYNC_ENABLED = false; // no approved student-data sync exists; keep it off.

function blank() {
  return { v: 1, entries: [], sets: [], lastOpenAt: 0 };
}

export function readState() {
  const raw = safeJson(storage.get(KEY), null);
  if (!raw || typeof raw !== "object") return blank();
  const entries = (Array.isArray(raw.entries) ? raw.entries : []).map(normalizeEntry).filter(Boolean);
  const sets = (Array.isArray(raw.sets) ? raw.sets : []).filter((s) => s && s.id && Array.isArray(s.wordIds));
  return { ...blank(), ...raw, v: 1, entries, sets };
}

function write(state) {
  storage.set(KEY, JSON.stringify(state));
  try {
    globalThis.dispatchEvent?.(new CustomEvent(CHANGE_EVENT, { detail: { count: state.entries.length } }));
  } catch {}
  return state;
}

export function listEntries() {
  return readState().entries;
}

export function entryCount() {
  return readState().entries.length;
}

/** Save a bank word. Re-saving keeps the student's note and translation. */
export function saveWord(item, { source = "Vocabulary popup", gradeBand = "" } = {}) {
  const state = readState();
  const entry = entryFromItem(item, { source, gradeBand });
  return write({ ...state, entries: upsertEntry(state.entries, entry) }).entries;
}

export function saveManual(fields) {
  const state = readState();
  const entry = {
    ...fields,
    id: `ld-own-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
  return write({ ...state, entries: upsertEntry(state.entries, normalizeEntry(entry)) }).entries;
}

export function updateEntry(patch) {
  const state = readState();
  const kept = state.entries.find((entry) => entry.id === patch.id);
  if (!kept) return state.entries;
  const next = normalizeEntry({ ...kept, ...patch, updatedAtMs: Date.now() });
  return write({ ...state, entries: upsertEntry(state.entries, next) }).entries;
}

export function deleteEntry(id) {
  const state = readState();
  return write({ ...state, entries: dropEntry(state.entries, id) }).entries;
}

export function review(id, known, now = Date.now()) {
  const state = readState();
  const kept = state.entries.find((entry) => entry.id === id);
  if (!kept) return state.entries;
  const next = reviewEntry(kept, known, now);
  return write({
    ...state,
    entries: state.entries.map((entry) => (entry.id === id ? next : entry)),
  }).entries;
}

export function mergeImported(entries) {
  const state = readState();
  let merged = state.entries;
  for (const entry of entries) merged = upsertEntry(merged, { ...entry, id: entry.id });
  return write({ ...state, entries: merged }).entries;
}

export function touchOpen() {
  const state = readState();
  if (Date.now() - (state.lastOpenAt || 0) < 60000) return;
  write({ ...state, lastOpenAt: Date.now() });
}

export function listSets() {
  return readState().sets;
}

export function saveSet(set) {
  const state = readState();
  const next = {
    id: set.id || `vs-${Date.now().toString(36)}`,
    title: String(set.title || "").slice(0, 80),
    hub: set.hub === "esol" ? "esol" : "classroom",
    gradeBand: set.gradeBand || "4-5",
    subject: set.subject || "ELA",
    widaFocus: set.widaFocus || "Explain",
    wordIds: (Array.isArray(set.wordIds) ? set.wordIds : []).slice(0, 24),
    customNotes: String(set.customNotes || "").slice(0, 600),
    classCode: String(set.classCode || "").slice(0, 20),
    createdAtMs: set.createdAtMs || Date.now(),
    updatedAtMs: Date.now(),
  };
  const at = state.sets.findIndex((row) => row.id === next.id);
  const sets = at >= 0 ? state.sets.map((row) => (row.id === next.id ? next : row)) : [next, ...state.sets];
  write({ ...state, sets: sets.slice(0, 60) });
  return next;
}

export function deleteSet(id) {
  const state = readState();
  return write({ ...state, sets: state.sets.filter((row) => row.id !== id) }).sets;
}


