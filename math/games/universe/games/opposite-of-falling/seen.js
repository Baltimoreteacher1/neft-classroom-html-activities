// The Opposite of Falling — what a student has already let go. Once an act has been in
// the air its answer may have been seen, so it never comes back with the same numbers:
// not from a checkpoint, the Time Machine, a restart or a reload. Plain data, no DOM.
//
// Kept in save.objects: goes { level id: how often "Let go" }, shown { "id/act": [keys] }.

import { fixedAct, keyOf } from "./levels.js";

const NONE = [];
/** The acts of level `id` let go lately, act by act. */
export const shown = (save, id, i) => save.objects?.shown?.[`${id}/${i}`] || NONE;
export const goes = (save, id) => save.objects?.goes?.[id] || 0;

/** Call this as the bar is let go, before anything can be seen. */
export function remember(save, id, i, act) {
  const o = (save.objects ||= {});
  o.goes = { ...o.goes, [id]: goes(save, id) + 1 };
  const list = shown(save, id, i);
  const key = keyOf(act);
  if (!list.includes(key)) o.shown = { ...o.shown, [`${id}/${i}`]: [...list, key].slice(-5) };
}

/**
 * The renumber action an act needs before it is laid out, or null.
 * @param {boolean} back the student came back to it (then a half-done act starts over too)
 */
export function renewal(save, id, w, back, extra = 0) {
  if (w.phase !== "set" || (w.swings && !back) || fixedAct(w.level, w.i)) return null;
  const list = shown(save, id, w.i);
  if (!list.includes(keyOf(w.acts[w.i]))) return null;
  return { type: "renumber", salt: extra + goes(save, id) * 31, avoid: [...list] };
}
