// Progress medallion model (rive/progress/contract.json). Pure: no DOM, no storage writes.
//
// The Journey Map and the Passport already compute what is finished from the lab's own saved records
// (journey/state.js for the Learning Journey, store.js records for the Passport). This module only turns those
// counts into the three numbers the medallion draws and the sentence the host reads out:
//   progress  0..1   finished / total
//   level     0..3   0 nothing finished, 1 started, 2 halfway or more, 3 everything finished
//   stamp     fired by the host when the milestone count grew (stampEarned)
// It is finished practice, never a score, a proficiency level or an ACCESS result.
import { MISSION_IDS, STEP_IDS } from "./journey/curriculum.js";
import { bandState, missionProgress, missionStatus } from "./journey/state.js";

/** Spanish strings below are drafts (no native-speaker review yet). */
export const SPANISH_STATUS = "needs_review";

const whole = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);

/** Progress tier for a 0..1 fraction. Anything that is not a positive number reads as 0. */
export function progressLevel(progress) {
  if (typeof progress !== "number" || !(progress > 0)) return 0;
  if (progress >= 1) return 3;
  return progress >= 0.5 ? 2 : 1;
}

/** Clean counts -> { done, total, milestones, milestonesOf, progress, level }. Never throws, never exceeds 1. */
export function progressView({ done, total, milestones, milestonesOf } = {}) {
  const t = whole(total);
  const d = Math.min(whole(done), t);
  const of = whole(milestonesOf);
  const m = of ? Math.min(whole(milestones), of) : whole(milestones);
  const progress = t ? d / t : 0;
  return {
    done: d,
    total: t,
    milestones: m,
    milestonesOf: of,
    progress,
    level: progressLevel(progress),
  };
}

/** The Learning Journey for one band: steps done of all steps; milestones = missions complete. */
export function journeyProgress(state, band) {
  const missions = bandState(state, band).missions; // sanitised: a malformed record reads as an empty band
  let done = 0;
  let complete = 0;
  for (const id of MISSION_IDS) {
    if (!missions[id]) continue;
    done += missionProgress(state, band, id).done;
    const status = missionStatus(state, band, id);
    if (status === "completed-with-support" || status === "independently-demonstrated")
      complete += 1;
  }
  return progressView({
    done,
    total: MISSION_IDS.length * STEP_IDS.length,
    milestones: complete,
    milestonesOf: MISSION_IDS.length,
  });
}

/** The Passport: activities finished of all activities in the band; every finished activity is a stamp. */
export function passportProgress(stats) {
  const rows = Array.isArray(stats) ? stats : [];
  let done = 0;
  let total = 0;
  for (const s of rows) {
    if (!s || typeof s !== "object") continue;
    const t = whole(s.total);
    total += t;
    done += Math.min(whole(s.done), t);
  }
  return progressView({ done, total, milestones: done });
}

/** True only when a previous value was seen this session and the milestone count has grown since. */
export function stampEarned(previous, next) {
  return Number.isInteger(previous) && previous >= 0 && whole(next) > previous;
}

/**
 * The progress in words for the host's aria-label. `S` is the lab's plain-string i18n (i18n.js S): English,
 * Spanish, or "English / Español" in bilingual mode.
 */
export function progressSentence(S, kind, v) {
  if (kind === "journey")
    return S(
      `Journey progress: ${v.done} of ${v.total} steps finished, ${v.milestones} of ${v.milestonesOf} missions complete.`,
      `Progreso del viaje: ${v.done} de ${v.total} pasos terminados, ${v.milestones} de ${v.milestonesOf} misiones completas.`, // ES-REVIEW
    );
  return S(
    `Passport stamps: ${v.done} of ${v.total} activities finished.`,
    `Sellos del pasaporte: ${v.done} de ${v.total} actividades terminadas.`, // ES-REVIEW
  );
}

/** The short visible caption under the medallion. */
export function progressCaption(S, kind, v) {
  return kind === "journey"
    ? S(`${v.done} of ${v.total} steps`, `${v.done} de ${v.total} pasos`) // ES-REVIEW
    : S(`${v.done} of ${v.total} stamps`, `${v.done} de ${v.total} sellos`); // ES-REVIEW
}
