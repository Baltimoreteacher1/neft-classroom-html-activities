// WIDA Practice Tests attempt history: compact per-cluster snapshots on this device only.
// Zero PII, no audio blobs, no typed text — only proficiency estimates, composites, tier, and completed domains.
import { PREFIX } from "../store.js";
import { DOMAINS, composites, levelsFor, tierFor } from "./engine.js";

export const MAX_HISTORY = 10;

const historyKey = (cluster) => `${PREFIX}:wida:${cluster}:history`;
const round1 = (n) => Math.round(n * 10) / 10;

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function hasAnyActivity(rec, levels, domainsDone) {
  if (domainsDone.length > 0 || Object.keys(levels).length > 0) return true;
  const domains = rec?.domains || {};
  return DOMAINS.some((d) => {
    const entry = domains[d];
    if (!entry) return false;
    if (entry.done) return true;
    return ["answers", "ratings", "responses", "recorded"].some(
      (k) => entry[k] && Object.keys(entry[k]).length > 0,
    );
  });
}

function snapshotSignature(snap) {
  return JSON.stringify({
    cluster: snap.cluster,
    levels: snap.levels,
    composites: snap.composites,
    tier: snap.tier,
    domainsDone: snap.domainsDone,
  });
}

/**
 * Load archived attempt snapshots for a cluster (newest first).
 * Safe when `localStorage` is absent (e.g. Node tests).
 */
export function loadHistory(cluster, storage) {
  const store = resolveStorage(storage);
  if (!store || !cluster) return [];
  try {
    const raw = store.getItem(historyKey(cluster));
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Archive a compact snapshot of the current record for `cluster`.
 * Skips empty records, deduplicates identical consecutive snapshots, and trims to `MAX_HISTORY`.
 * Returns the saved (or existing deduplicated) snapshot, or `null` if nothing was archived.
 */
export function archiveAttempt(cluster, rec, form, storage) {
  const store = resolveStorage(storage);
  if (!cluster || !rec || !form) return null;

  const levels = levelsFor(form, rec);
  const comp = composites(levels);
  const tier = tierFor(levels, rec.tierOverride);
  const domainsDone = DOMAINS.filter((d) => Boolean(rec.domains?.[d]?.done || levels[d] != null));

  if (!hasAnyActivity(rec, levels, domainsDone)) return null;

  const existing = loadHistory(cluster, store);
  const now = new Date().toISOString();
  const snapshot = {
    id: `${cluster}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: now,
    cluster,
    levels,
    composites: comp,
    tier,
    domainsDone,
  };

  if (existing.length > 0 && snapshotSignature(existing[0]) === snapshotSignature(snapshot)) {
    return existing[0];
  }

  const next = [snapshot, ...existing].slice(0, MAX_HISTORY);
  if (store) {
    try {
      store.setItem(historyKey(cluster), JSON.stringify(next));
    } catch {
      return null;
    }
  }
  return snapshot;
}

/** Remove all archived history for a cluster. */
export function clearHistory(cluster, storage) {
  const store = resolveStorage(storage);
  if (!store || !cluster) return;
  try {
    store.removeItem(historyKey(cluster));
  } catch {}
}

/**
 * Compare the oldest archived attempt against `currentLevels` (or the newest archived attempt
 * when `currentLevels` is omitted) and return rounded growth deltas for each domain and `overall`.
 */
export function growthSummary(history = [], currentLevels = null) {
  const list = Array.isArray(history) ? history : [];
  const count = list.length;
  const hasCurrent =
    currentLevels &&
    typeof currentLevels === "object" &&
    Object.values(currentLevels).some((v) => typeof v === "number");

  if (count === 0 || (!hasCurrent && count < 2)) {
    return { count, deltas: {} };
  }

  const baseline = list.at(-1);
  const baseLevels = baseline?.levels || {};
  const baseOverall = baseline?.composites?.overall ?? composites(baseLevels).overall;

  const latestLevels = hasCurrent ? currentLevels : list[0]?.levels || {};
  const latestOverall = hasCurrent
    ? (currentLevels.overall ?? composites(latestLevels).overall)
    : (list[0]?.composites?.overall ?? composites(latestLevels).overall);

  const deltas = {};
  for (const domain of DOMAINS) {
    if (typeof baseLevels[domain] === "number" && typeof latestLevels[domain] === "number") {
      deltas[domain] = round1(latestLevels[domain] - baseLevels[domain]);
    }
  }
  if (typeof baseOverall === "number" && typeof latestOverall === "number") {
    deltas.overall = round1(latestOverall - baseOverall);
  }

  return { count, deltas };
}
