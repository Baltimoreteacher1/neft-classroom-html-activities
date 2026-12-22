// What this device remembers about one lesson's table: which parts are finished and the number measured at home.
// It stays in the browser. Nothing in this file sends anything.
export const BEATS = Object.freeze(["play", "prove", "solve", "send"]);
const keyFor = (lesson) => `ewl_family_table_${lesson}`;

export function readState(lesson) {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(keyFor(lesson)) || "null");
  } catch {
    /* blocked or unreadable storage: start fresh */
  }
  const done = {};
  for (const b of BEATS) if (saved?.done?.[b] === 1) done[b] = 1;
  const values = saved?.values && typeof saved.values === "object" ? saved.values : null;
  return { v: 1, done, values };
}
export function writeState(lesson, state) {
  try {
    localStorage.setItem(keyFor(lesson), JSON.stringify(state));
  } catch {
    /* still works for this visit */
  }
}
export const nextBeat = (state) => BEATS.find((b) => !state.done[b]) ?? "play";
