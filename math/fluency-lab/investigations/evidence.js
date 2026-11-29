// The investigation record. It is its own small device-only store, per learner, and it never touches the tutor's
// evidence, mastery, awards or assignment results: an optional investigation cannot raise or lower any of them.
// An attempt has a stable id that survives a refresh, so a reload can never count the same attempt twice.
import { profileKey } from "../family/fm2/profile-key.js";
import { activeProfile } from "../shell/store.js";

const KEY = "ewl-investigations-v1";
const MAX_ATTEMPTS = 80;
const STATUS = new Set(["started", "finished", "skipped"]);

const key = () => profileKey(KEY, activeProfile().active);
const empty = () => ({ v: 1, attempts: {}, prefs: { settings: {}, topics: {} } });

const bool = (v) => (typeof v === "boolean" ? v : null);
const int = (v) => (Number.isInteger(v) && v >= 0 && v < 100 ? v : 0);
const id = (v) => (typeof v === "string" && /^[\w.-]{1,64}$/.test(v) ? v : null);

/** Keep only the fields this module writes, with the types it expects (a hand-edited or old record cannot widen it). */
export function cleanAttempt(raw) {
  if (!raw || typeof raw !== "object" || !id(raw.id) || !id(raw.def) || !/^\d:[\w-]{1,40}$/.test(String(raw.key))) return null;
  const out = { id: raw.id, def: raw.def, key: raw.key, setting: id(raw.setting), status: STATUS.has(raw.status) ? raw.status : "started", at: Number.isFinite(raw.at) ? raw.at : 0 };
  if (raw.predict && typeof raw.predict === "object") out.predict = { pick: id(raw.predict.pick), correct: bool(raw.predict.correct) };
  if (raw.reason && typeof raw.reason === "object") out.reason = { first: id(raw.reason.first), final: id(raw.reason.final), correct: bool(raw.reason.correct), revised: Boolean(raw.reason.revised) };
  if (raw.transfer && typeof raw.transfer === "object")
    out.transfer = { answered: Boolean(raw.transfer.answered), correct: Boolean(raw.transfer.correct), hints: int(raw.transfer.hints), tries: int(raw.transfer.tries), contrast: Boolean(raw.transfer.contrast), independent: Boolean(raw.transfer.independent) };
  return out;
}

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(key()) || "null");
    if (!raw || raw.v !== 1 || typeof raw.attempts !== "object") return empty();
    const attempts = {};
    for (const [k, v] of Object.entries(raw.attempts)) {
      const clean = cleanAttempt(v);
      if (clean && clean.id === k) attempts[k] = clean;
    }
    const count = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k, n]) => /^[\w:-]{1,60}$/.test(k) && Number.isInteger(n) && n >= 0 && n < 1000));
    return { v: 1, attempts, prefs: { settings: count(raw.prefs?.settings), topics: count(raw.prefs?.topics) } };
  } catch {
    return empty();
  }
}
function write(data) {
  const ids = Object.keys(data.attempts);
  if (ids.length > MAX_ATTEMPTS) for (const old of ids.sort((a, b) => data.attempts[a].at - data.attempts[b].at).slice(0, ids.length - MAX_ATTEMPTS)) delete data.attempts[old];
  try {
    localStorage.setItem(key(), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export const loadEvidence = read;

/** Open (or find) an attempt. Idempotent: the same id never creates a second record. */
export function openAttempt({ attemptId, def, key: skillKey, setting }) {
  const data = read();
  if (!data.attempts[attemptId]) data.attempts[attemptId] = { id: attemptId, def, key: skillKey, setting, status: "started", at: Date.now() };
  return write(data) ? data.attempts[attemptId] : null;
}

/** Merge measured fields into an attempt. Only known fields survive cleaning; an unknown attempt id is ignored. */
export function updateAttempt(attemptId, patch) {
  const data = read();
  const current = data.attempts[attemptId];
  if (!current) return null;
  data.attempts[attemptId] = cleanAttempt({ ...current, ...patch, id: current.id, def: current.def, key: current.key, at: Date.now() }) ?? current;
  return write(data) ? data.attempts[attemptId] : null;
}

export const attemptsFor = (skillKey) =>
  Object.values(read().attempts)
    .filter((a) => a.key === skillKey)
    .sort((a, b) => b.at - a.at);

/** A preference (a topic returned to, a "What if the setting changes?" chip). Counts only; never correctness. */
export function notePreference(kind, name) {
  const data = read();
  const bucket = kind === "setting" ? data.prefs.settings : data.prefs.topics;
  bucket[name] = Math.min(999, (bucket[name] ?? 0) + 1);
  write(data);
}
export const preferences = () => read().prefs;
