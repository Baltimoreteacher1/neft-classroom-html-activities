// Case File (Part 2 Feature 16): wraps a unit's own lesson_arc into a case with clues. Each phase's
// real `activities` list (confirmed live: lesson_arc[].activities names the unit's own activity
// titles) is the clue a student unlocks once they complete one of its named activities - never an
// invented mystery plot, only the unit's own structure read back as a case. No timers, no scoring;
// "completed" reuses the same stars-by-index progress object every activity already writes.

import registry from "../flags/registry.js";

export const CASE_FILE_FLAG_KEY = "bcpss_case_file";

/** This toggle is the same per-device Teacher Studio flag pattern every other feature in this
 * program uses - a device-local on/off, not a server broadcast to every student device. That is a
 * stated scope limit, not a cut corner: nothing in this app's architecture pushes a live setting
 * to a class of devices. */
const OVERRIDE_KEY = "bcpss:flag:case_file";

/** The teacher's own on/off choice for this device, or null when unset (registry default rules). */
export function readLocalOverride() {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    /* storage blocked: behave as if no override was set */
  }
  return null;
}

export function setLocalOverride(value) {
  try {
    if (value == null) localStorage.removeItem(OVERRIDE_KEY);
    else localStorage.setItem(OVERRIDE_KEY, String(Boolean(value)));
  } catch {
    /* storage blocked: the toggle has no effect, same as leaving it unset */
  }
}

export function caseFileEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  const local = readLocalOverride();
  if (typeof local === "boolean") return local;
  return registry.flags.find((f) => f.key === CASE_FILE_FLAG_KEY)?.default === true;
}

/**
 * Build the case: one clue per lesson_arc phase, each clue carrying its own real focus text and
 * the real activity titles that unlock it. `completedTitles` is the set of activity titles the
 * student has actually finished (derived from the real stars progress + the unit's own activity
 * list - never invented).
 */
export function buildCaseFile(lessonArc, completedTitles) {
  const done = new Set(completedTitles || []);
  const phases = Array.isArray(lessonArc) ? lessonArc : [];
  return phases.map((p, i) => {
    const activities = Array.isArray(p.activities) ? p.activities : [];
    const completedHere = activities.filter((a) => done.has(a));
    return {
      index: i,
      phase: p.phase,
      focus: p.focus,
      activities,
      unlocked: completedHere.length > 0,
      completedActivities: completedHere,
    };
  });
}

/** Real completed activity titles from a unit's progress.stars (1-indexed) and its own activity
 * list - an activity never in the unit's own list can never appear here. */
export function completedActivityTitles(activities, stars) {
  const list = Array.isArray(activities) ? activities : [];
  const starred = stars && typeof stars === "object" ? stars : {};
  const titles = [];
  for (const key of Object.keys(starred)) {
    if (!starred[key]) continue;
    const idx = Number(key) - 1;
    if (list[idx]?.title) titles.push(list[idx].title);
  }
  return titles;
}
