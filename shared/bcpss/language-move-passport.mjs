// Language Move Passport (Part 1 Feature 10): the unit's own cross_subject_transfers become a
// student-facing passport of stamps. Pure logic here; the device-local store (one passport across
// units and grades, student-owned, never transmitted) is wired by the caller via storeGet/storeSet
// from language-studio/studio-core.js, the same wrapper every other saved-state feature uses.

/** @returns {Array} the unit's transfer cards, or [] when it has none (not every unit does). */
export function transfersFor(detail) {
  const t = detail?.cross_subject_transfers;
  return Array.isArray(t) ? t : [];
}

/** A stable id for one stamp: this unit's own move, landing in one other subject's unit. */
export function stampId(unitId, transfer) {
  return `${unitId}>${transfer?.unit_id || ""}>${transfer?.move_name || ""}`;
}

const emptyPassport = () => ({ stamps: {} });

/** Pure: add a stamp if it is not already collected. Never removes or overwrites an existing one. */
export function recordStamp(passport, id, meta = {}) {
  const current = passport && typeof passport === "object" ? passport : emptyPassport();
  const stamps = current.stamps && typeof current.stamps === "object" ? current.stamps : {};
  if (stamps[id]) return current;
  return { stamps: { ...stamps, [id]: { t: new Date().toISOString(), ...meta } } };
}

export const hasStamp = (passport, id) => Boolean(passport?.stamps?.[id]);
export const stampCount = (passport) => Object.keys(passport?.stamps || {}).length;
