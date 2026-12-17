// Loads the authored Intonation Mirror sets (content/intonation/sets.json) once per page load.
import { BASE } from "../util.js";

let pending = null;
let loaded = null;

export function loadSets() {
  if (loaded) return Promise.resolve(loaded);
  if (!pending)
    pending = fetch(`${BASE}/content/intonation/sets.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`intonation sets: HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        loaded = data;
        return data;
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
  return pending;
}

/** The sets once loaded, else null (for synchronous renderers). */
export const loadedSets = () => loaded;
