// Tonight Mode: the pure rules of the one-card-at-a-time flow on the family homework page.
//
// No DOM, no storage, no network: the same code runs in the page (inlined into the hashed runtime by
// scripts/lib/homework-tonight.mjs), in the gate and in the tests. The page owns WHICH problems a time choice
// selects (setHomeworkRoute in the core bundle, from the lesson's authored problems); this file never selects,
// writes or scores a problem. It only decides what the flow shows around them.

export const FLAG = "family_tonight_flow";
export const DEVICE_KEY = "ewl-tonight";
export const RING_RADIUS = 20;
export const TIME_CHOICES = ["3", "5", "10"];

/** Length of the ring's circle in SVG user units. */
export const ringCircumference = () => 2 * Math.PI * RING_RADIUS;

/** stroke-dashoffset that shows `done` of `total` steps (0 = empty ring, total = full ring). */
export function ringOffset(done, total) {
  const n = Math.max(1, Math.floor(total) || 1);
  const d = Math.min(n, Math.max(0, Math.floor(done) || 0));
  return Number((ringCircumference() * (1 - d / n)).toFixed(3));
}

/** Index of the first card a family has not finished, -1 when every card is finished. */
export function firstOpenIndex(finished) {
  return finished.findIndex((f) => !f);
}

/**
 * What "keep going" asks for after the chosen time is used up: the next longer time, then every core problem,
 * then nothing. `canShowAll` is whether the page still has core problems set aside.
 */
export function nextStep(minutes, canShowAll) {
  if (minutes === "3") return "5";
  if (minutes === "5") return "10";
  return canShowAll ? "all" : null;
}

/** `?tonight=on` / `?tonight=off` from a query string, else null. */
export function tonightParam(search) {
  const m = /[?&]tonight=(on|off)(?:&|#|$)/.exec(String(search ?? ""));
  return m ? m[1] : null;
}

/**
 * Whether the flow runs on this device. A device's own choice (the query string, remembered) beats the flag in
 * both directions; the flag decides only when the device has not chosen.
 */
export function flowEnabled({ param, stored, flag }) {
  const choice = param || stored;
  if (choice === "on") return true;
  if (choice === "off") return false;
  return flag === true;
}

/** Fill `{name}` placeholders. Unknown names stay visible so a typo fails a test instead of printing blank. */
export function fill(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (all, k) =>
    Object.prototype.hasOwnProperty.call(vars ?? {}, k) ? String(vars[k]) : all,
  );
}

/** The language a phrase peeks into: the other one. */
export const otherLang = (lang) => (lang === "es" ? "en" : "es");

/**
 * The language to show a peek for, given the page's mode. Side by side already shows both, so there is
 * nothing to peek at.
 */
export function peekTarget(mode) {
  if (mode === "en") return "es";
  if (mode === "es") return "en";
  return null;
}
