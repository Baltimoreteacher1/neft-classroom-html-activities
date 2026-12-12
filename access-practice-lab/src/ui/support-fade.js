// In-experience scaffold fading (Phase II). Supports sit inside the activity and step back as the student shows
// independence, and the student can bring them back at any time. Pure: the caller stores the object it returns.
//
// Levels: 2 = full supports (a worked model, sentence frames, first-language help), 1 = lighter (frames only),
// 0 = on your own (help still one tap away). Two help-free first tries in a row step down one level. Two misses in
// a row on the same task step back up one level, so a hard moment never leaves a student without support. A student
// who brings supports back keeps them until they show three help-free first tries, so fading never feels like a
// penalty for asking. Nothing here labels the student, scores them or leaves the device.

export const SUPPORT_LEVELS = Object.freeze([0, 1, 2]);
export const FADE_AFTER = 2;
export const FADE_AFTER_RESTORE = 3;

export const freshSupport = () => ({ level: 2, streak: 0, misses: 0, restored: false });

/** Read a stored support object defensively; anything malformed becomes full supports. */
export function readSupport(value) {
  const v = value && typeof value === "object" ? value : {};
  const level = SUPPORT_LEVELS.includes(v.level) ? v.level : 2;
  const count = (n) => (Number.isInteger(n) && n >= 0 && n < 100 ? n : 0);
  return { level, streak: count(v.streak), misses: count(v.misses), restored: v.restored === true };
}

/**
 * Record one attempt. outcome: { correct: boolean, firstTry: boolean, helpUsed: boolean }.
 * Returns a new support object and whether the level changed ("faded" | "restored" | null).
 */
export function recordAttempt(support, { correct, firstTry, helpUsed }) {
  const s = readSupport(support);
  if (!correct) {
    const misses = s.misses + 1;
    if (misses >= 2 && s.level < 2)
      return { support: { ...s, level: s.level + 1, streak: 0, misses: 0 }, change: "restored" };
    return { support: { ...s, streak: 0, misses }, change: null };
  }
  if (!firstTry || helpUsed) return { support: { ...s, streak: 0, misses: 0 }, change: null };
  const streak = s.streak + 1;
  const needed = s.restored ? FADE_AFTER_RESTORE : FADE_AFTER;
  if (streak >= needed && s.level > 0)
    return {
      support: { level: s.level - 1, streak: 0, misses: 0, restored: false },
      change: "faded",
    };
  return { support: { ...s, streak, misses: 0 }, change: null };
}

/** The student asked for supports back: full supports, and a longer streak before they fade again. */
export const restoreSupport = () => ({ level: 2, streak: 0, misses: 0, restored: true });

export const SUPPORT_LABELS = Object.freeze({
  2: ["Full supports", "Todos los apoyos"],
  1: ["Lighter supports", "Menos apoyos"],
  0: ["On your own", "Por tu cuenta"],
});
