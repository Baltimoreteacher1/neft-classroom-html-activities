// Local-first Event Log for all Award Lab item attempts.
// Every attempt records: itemId, skills, correct, scaffoldLevel (1-5), durationMs, attemptNumber, timestamp.
// Stored locally first; syncs to teacher account ONLY for rostered students (never uploads for anonymous learners).

export const EVENT_LOG_KEY = "accessPracticeLab:v1:award:events";
export const ROSTER_KEY = "accessPracticeLab:v1:award:roster";
const MAX_LOCAL_EVENTS = 5000;

function getStore(customStore) {
  return customStore || globalThis.localStorage || null;
}

export function readEvents(store = null) {
  const s = getStore(store);
  try {
    const raw = s?.getItem?.(EVENT_LOG_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeEvents(events, store = null) {
  const s = getStore(store);
  const trimmed = events.slice(-MAX_LOCAL_EVENTS);
  try {
    s?.setItem?.(EVENT_LOG_KEY, JSON.stringify(trimmed));
  } catch {}
  return trimmed;
}

export function getRosterState(store = null) {
  const s = getStore(store);
  try {
    const raw = s?.getItem?.(ROSTER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || !parsed.classCode || !parsed.studentId) return null;
    return {
      classCode: String(parsed.classCode).trim().toUpperCase(),
      studentId: String(parsed.studentId).trim(),
      pinOrPicture: parsed.pinOrPicture ? String(parsed.pinOrPicture) : "",
      syncOptIn: Boolean(parsed.syncOptIn),
    };
  } catch {
    return null;
  }
}

export function setRosterState(roster, store = null) {
  const s = getStore(store);
  if (!roster) {
    try {
      s?.removeItem?.(ROSTER_KEY);
    } catch {}
    return null;
  }
  // Hard Rule 4: never store student email
  const clean = {
    classCode: String(roster.classCode || "")
      .trim()
      .toUpperCase()
      .slice(0, 12),
    studentId: String(roster.studentId || "")
      .trim()
      .slice(0, 40),
    pinOrPicture: String(roster.pinOrPicture || "")
      .trim()
      .slice(0, 32),
    syncOptIn: Boolean(roster.syncOptIn),
  };
  try {
    s?.setItem?.(ROSTER_KEY, JSON.stringify(clean));
  } catch {}
  return clean;
}

/**
 * Record an item attempt in the local event log.
 * @param {object} input
 * @param {string} input.itemId
 * @param {string[]} input.skills
 * @param {boolean} input.correct
 * @param {number} [input.scaffoldLevel=3] 1 (none) to 5 (full Spanish + frame + glossary + slow audio)
 * @param {number} [input.durationMs=0]
 * @param {number} [input.attemptNumber] auto-incremented per itemId if omitted
 * @param {string} [input.source="practice"]
 * @param {number} [input.timestamp=Date.now()]
 * @param {object} [store]
 */
export function logAttempt(input, store = null) {
  const events = readEvents(store);
  const itemId = String(input?.itemId || "unknown");
  const skills = Array.isArray(input?.skills)
    ? input.skills.map(String).filter(Boolean)
    : input?.skill
      ? [String(input.skill)]
      : [];
  const priorForItem = events.filter((e) => e.itemId === itemId).length;
  const scaffoldLevel = Math.max(1, Math.min(5, Math.round(Number(input?.scaffoldLevel) || 3)));
  const roster = getRosterState(store);

  const event = {
    id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    itemId,
    skills,
    correct: Boolean(input?.correct),
    scaffoldLevel,
    durationMs: Math.max(0, Math.round(Number(input?.durationMs) || 0)),
    attemptNumber: Math.max(1, Math.round(Number(input?.attemptNumber) || priorForItem + 1)),
    timestamp: Number(input?.timestamp) || Date.now(),
    source: String(input?.source || "practice"),
    rostered: Boolean(roster),
    synced: false,
  };

  events.push(event);
  writeEvents(events, store);
  return event;
}

/**
 * Sync unsynced events to the teacher's class endpoint ONLY if the learner is rostered and opted in.
 * Returns { attempted, syncedCount, reason }.
 */
export async function syncRosteredEvents({
  store = null,
  fetchImpl = globalThis.fetch,
  endpoint = "/api/class/events",
} = {}) {
  const roster = getRosterState(store);
  if (!roster || !roster.syncOptIn) {
    return { attempted: false, syncedCount: 0, reason: "not-rostered" };
  }
  const events = readEvents(store);
  const pending = events.filter((e) => !e.synced);
  if (!pending.length) {
    return { attempted: false, syncedCount: 0, reason: "up-to-date" };
  }
  if (typeof fetchImpl !== "function") {
    return { attempted: false, syncedCount: 0, reason: "no-fetch" };
  }
  try {
    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        classCode: roster.classCode,
        studentId: roster.studentId,
        events: pending.map(
          ({
            id,
            itemId,
            skills,
            correct,
            scaffoldLevel,
            durationMs,
            attemptNumber,
            timestamp,
            source,
          }) => ({
            id,
            itemId,
            skills,
            correct,
            scaffoldLevel,
            durationMs,
            attemptNumber,
            timestamp,
            source,
          }),
        ),
      }),
    });
    if (!res?.ok)
      return { attempted: true, syncedCount: 0, reason: `http-${res?.status || "err"}` };
    const syncedIds = new Set(pending.map((e) => e.id));
    const updated = events.map((e) => (syncedIds.has(e.id) ? { ...e, synced: true } : e));
    writeEvents(updated, store);
    return { attempted: true, syncedCount: pending.length, reason: "ok" };
  } catch {
    return { attempted: true, syncedCount: 0, reason: "offline" };
  }
}

export function clearEvents(store = null) {
  const s = getStore(store);
  try {
    s?.removeItem?.(EVENT_LOG_KEY);
  } catch {}
}
