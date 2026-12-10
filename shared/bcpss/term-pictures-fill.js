// Fill missing vocabulary pictures from the shared picture map (shared/bcpss/term-pictures.json, the same map the
// word popup uses). Authored icons always win; a word with no entry stays text-only. Never blocks longer than
// `timeout` ms: on a slow or failed fetch the page renders without the extra pictures.
import { termSlug } from "../../bcpss-teachers/bcpss-term-match.js";

const PICS_URL = new URL("./term-pictures.json", import.meta.url);
let pending = null;

function loadPictures() {
  pending ||= fetch(PICS_URL)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  return pending;
}

/** Pure: copy pictures from `pics` onto vocab entries that have none. Returns how many were filled. */
export function applyPictures(vocab, pics) {
  let filled = 0;
  for (const v of Array.isArray(vocab) ? vocab : []) {
    if (!v || v.icon || !v.term) continue;
    const pic = pics?.[termSlug(v.term)];
    if (pic?.emoji) {
      v.icon = pic.emoji;
      if (pic.alt && !v.iconAlt) v.iconAlt = pic.alt;
      filled++;
    }
  }
  return filled;
}

/** Fetch the picture map (once) and fill `vocab` in place. Resolves to the number filled (0 on timeout). */
export async function fillVocabPictures(vocab, { timeout = 1500 } = {}) {
  const pics = await Promise.race([
    loadPictures(),
    new Promise((r) => setTimeout(() => r(null), timeout)),
  ]);
  return pics ? applyPictures(vocab, pics) : 0;
}
