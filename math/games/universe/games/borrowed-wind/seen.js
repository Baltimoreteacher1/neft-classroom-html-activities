// Borrowed Wind — what a student has already let go. The heap of chain shows how far off a
// number was, so an act that was let go once never comes back with the same numbers: not
// from a checkpoint, the Time Machine, a restart or a reload. Plain data, no DOM.
//
// Kept in save.objects: goes { level id: how often }, shown { "id/act": [keys] }.

import { keyOf } from "./acts.js";

const NONE = [];
export const shown = (save, id, i) => save.objects?.shown?.[`${id}/${i}`] || NONE;
export const goes = (save, id) => save.objects?.goes?.[id] || 0;

/** Call this at the moment of release, before anything can be seen. */
export function remember(save, id, i, act) {
  const o = (save.objects ||= {});
  o.goes = { ...o.goes, [id]: goes(save, id) + 1 };
  const list = shown(save, id, i);
  const key = keyOf(act);
  if (!list.includes(key)) o.shown = { ...o.shown, [`${id}/${i}`]: [...list, key].slice(-6) };
}
/** The renumber action an act needs before it is laid out, or null. */
export function renewal(save, id, w, extra = 0) {
  if (w.phase !== "set") return null;
  const list = shown(save, id, w.i);
  if (!list.includes(keyOf(w.acts[w.i]))) return null;
  return { type: "renumber", salt: extra + 1 + goes(save, id) * 31, avoid: [...list] };
}
