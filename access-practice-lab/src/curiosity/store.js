// Curiosity Practice Loop — local-only state store (schema v1).
// Keeps optional interest/topic preferences strictly separate from readiness/mastery evidence.
// Handles corrupt or blocked storage cleanly with an in-memory recoverable session.
import { PREFIX } from "../store.js";
import { safeJson, storage } from "../util.js";

export const CURIOSITY_KEY = `${PREFIX}:curiosity`;
export const CURIOSITY_SCHEMA_VERSION = 1;

let memoryFallback = null;
let storageDegraded = false;

const uid = () => `cur-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const nowISO = () => new Date().toISOString();
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

export function emptyCuriosityState() {
  return {
    v: CURIOSITY_SCHEMA_VERSION,
    preferences: {
      interestTopic: "",
      curiosityChip: "",
      dismissed: [],
      updatedAt: null,
    },
    engagement: {
      clicks: {},
      starts: {},
    },
    sessions: {},
    completed: [], // [{ completionId, missionId, skillId, revised, supported, transferOk, completedAt }] — NO free text or PII
  };
}

export function cleanCuriosityState(raw) {
  const base = emptyCuriosityState();
  if (!isObj(raw)) return base;
  if (isObj(raw.preferences)) {
    base.preferences.interestTopic = typeof raw.preferences.interestTopic === "string" ? raw.preferences.interestTopic : "";
    base.preferences.curiosityChip = typeof raw.preferences.curiosityChip === "string" ? raw.preferences.curiosityChip : "";
    base.preferences.gradeTab = typeof raw.preferences.gradeTab === "string" ? raw.preferences.gradeTab : "";
    base.preferences.supportChoice = typeof raw.preferences.supportChoice === "string" ? raw.preferences.supportChoice : "";
    base.preferences.dismissed = Array.isArray(raw.preferences.dismissed)
      ? raw.preferences.dismissed.filter((x) => typeof x === "string").slice(-20)
      : [];
    base.preferences.updatedAt = typeof raw.preferences.updatedAt === "string" ? raw.preferences.updatedAt : null;
  }
  if (isObj(raw.engagement)) {
    base.engagement.clicks = isObj(raw.engagement.clicks) ? { ...raw.engagement.clicks } : {};
    base.engagement.starts = isObj(raw.engagement.starts) ? { ...raw.engagement.starts } : {};
  }
  if (isObj(raw.sessions)) {
    for (const [id, s] of Object.entries(raw.sessions)) {
      if (isObj(s)) base.sessions[id] = s;
    }
  }
  if (Array.isArray(raw.completed)) {
    base.completed = raw.completed
      .filter((c) => isObj(c) && typeof c.completionId === "string" && typeof c.missionId === "string")
      .slice(-60);
  }
  return base;
}

export function isStorageDegraded() {
  return storageDegraded;
}

export function loadCuriosityState(read = (k) => storage.get(k)) {
  try {
    const rawStr = read(CURIOSITY_KEY);
    if (rawStr == null) {
      return memoryFallback ? cleanCuriosityState(memoryFallback) : emptyCuriosityState();
    }
    const parsed = safeJson(rawStr, null);
    if (!isObj(parsed)) {
      // Corrupt JSON: recover cleanly without throwing
      return emptyCuriosityState();
    }
    return cleanCuriosityState(parsed);
  } catch {
    storageDegraded = true;
    return memoryFallback ? cleanCuriosityState(memoryFallback) : emptyCuriosityState();
  }
}

export function saveCuriosityState(state, write = (k, v) => storage.set(k, v)) {
  const clean = cleanCuriosityState(state);
  memoryFallback = clean;
  try {
    const ok = write(CURIOSITY_KEY, JSON.stringify(clean));
    if (ok === false) {
      storageDegraded = true;
      return false;
    }
    storageDegraded = false;
    return true;
  } catch {
    storageDegraded = true;
    return false;
  }
}

export function freshSession(missionId, supportChoice = "own") {
  const supported = supportChoice !== "own" && supportChoice !== "independent";
  return {
    attemptId: uid(),
    missionId,
    step: "source",
    supportChoice,
    supported,
    supports: {
      frames: supported,
      bank: supported,
      hint: false,
      l1: false,
      transcript: false,
      coach: false,
    },
    inspectedClues: [],
    decide: { choice: "", tries: 0, ok: false, coachLevel: 0, skipped: false },
    build: { slots: {}, selectedItem: "", tries: 0, ok: false, coachLevel: 0, skipped: false },
    explain: {
      text: "",
      checks: [],
      feedbackShown: false,
      audioRecorded: false,
      micStatus: "idle", // idle | recording | recorded | denied | unsupported | declined
      firstSubmitted: false,
      firstText: "",
    },
    revise: {
      text: "",
      revised: false,
      skipped: false,
    },
    transfer: { choice: "", tries: 0, ok: false, coachLevel: 0, skipped: false },
    reviewDone: [],
    completionRecorded: false,
    completedAt: null,
    updatedAt: nowISO(),
  };
}

export function ensureSession(state, missionId, supportChoice = "own") {
  if (!state.sessions[missionId]) {
    state.sessions[missionId] = freshSession(missionId, supportChoice);
    state.engagement.starts[missionId] = (state.engagement.starts[missionId] || 0) + 1;
  }
  return state.sessions[missionId];
}

export function resetMissionSession(state, missionId, supportChoice = "own") {
  state.sessions[missionId] = freshSession(missionId, supportChoice);
  state.engagement.starts[missionId] = (state.engagement.starts[missionId] || 0) + 1;
  return state.sessions[missionId];
}

export function setInterestPreference(state, topicId, chip = "") {
  state.preferences.interestTopic = String(topicId || "");
  if (chip !== undefined) state.preferences.curiosityChip = String(chip || "");
  state.preferences.updatedAt = nowISO();
  if (topicId) {
    state.engagement.clicks[topicId] = (state.engagement.clicks[topicId] || 0) + 1;
  }
  return state;
}

export function dismissRecommendation(state, missionId) {
  if (!missionId) return state;
  if (!state.preferences.dismissed.includes(missionId)) {
    state.preferences.dismissed.push(missionId);
  }
  state.preferences.updatedAt = nowISO();
  return state;
}

/**
 * Record a mission completion once per attemptId. Reloading or double-clicking Finish
 * returns { recorded: false } and never duplicates completion or inflates evidence.
 */
export function recordCompletionOnce(state, mission, session) {
  if (!session || session.completionRecorded) {
    return { recorded: false, record: null };
  }
  if (state.completed.some((c) => c.completionId === session.attemptId)) {
    session.completionRecorded = true;
    return { recorded: false, record: null };
  }
  const at = nowISO();
  const record = {
    completionId: session.attemptId,
    missionId: mission.id,
    skillId: mission.skillId,
    revised: Boolean(session.revise?.revised),
    supported: Boolean(session.supported),
    transferOk: Boolean(session.transfer?.ok),
    completedAt: at,
  };
  session.completionRecorded = true;
  session.completedAt = at;
  session.updatedAt = at;
  state.completed.push(record);
  return { recorded: true, record };
}

export function resetAllCuriosityState() {
  memoryFallback = null;
  storageDegraded = false;
  try {
    storage.remove(CURIOSITY_KEY);
  } catch {
    // ignore
  }
}
