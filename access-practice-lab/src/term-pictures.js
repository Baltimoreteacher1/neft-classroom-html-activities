// One picture (emoji + alt text) per vocabulary word, from content/term-pictures.json (tools/build-lab-term-pictures.mjs).
// Every word popup in the lab reads it. Importing this module starts the fetch; `termPicture` is synchronous and returns
// null until the map has loaded, so a popup opened in the first moments gets its picture from `ensureTermPictures`.
import { BASE } from "./util.js";

let map = null;
let loading = null;

export const termSlug = (t) =>
  String(t || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function ensureTermPictures() {
  loading ||= fetch(`${BASE}/content/term-pictures.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((m) => (map = m))
    .catch(() => {
      loading = null;
      return {};
    });
  return loading;
}

/** { emoji, alt } for a word, or null. */
export const termPicture = (word) => map?.[termSlug(word)] || null;

ensureTermPictures();
