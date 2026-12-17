// Bridge City data and switches. Packs: content/city/packs (tools/city/pack.mjs). Flags: shared/flags/registry.js.
import { pilotCode } from "../engage/flags.js";
import { BASE } from "../util.js";
import { BAND_MAP, PATH_BANDS, epNumber, seasonOf } from "./model.js";

const cache = new Map();
function get(file) {
  if (!cache.has(file)) {
    const p = fetch(`${BASE}/content/city/${file}`, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
      return r.json();
    });
    cache.set(file, p);
    p.catch(() => cache.delete(file));
  }
  return cache.get(file);
}
export const loadCalendar = () => get("calendar.json");
/** { band: { "s1-01": [title en, title es, domain, klu, item, activity] } } */
export const loadPathIndex = () => get("packs/index.json");
export const loadSigns = (band) => get(`signs/${band}.json`).catch(() => ({ signs: [] }));
export const loadSeason = (band, season) => get(`packs/${band}-s${season}.json`).then((p) => p.episodes);
export async function loadEpisode(band, id) {
  const n = epNumber(id);
  return n ? (await loadSeason(band, seasonOf(n))).find((e) => e.id === id) || null : null;
}

let flags = null; // { code, on }
/** The bands whose Path is open here: for everyone, or through a pilot link on this device. */
export async function openBands(search) {
  const code = pilotCode(search);
  if (flags?.code === code) return flags.on;
  try {
    const { isEnabled } = await import("../../../shared/flags/index.js");
    const ctx = { env: "production", trustedIds: false, demo: code || undefined };
    const on = isEnabled("season_path", ctx) ? PATH_BANDS.filter((b) => isEnabled(BAND_MAP[b].flag, ctx)) : [];
    flags = { code, on };
    return on;
  } catch {
    return []; // the registry could not load: every page keeps the behavior it had before Bridge City
  }
}
/** A Path link that keeps the grade, so a shared link opens the same band. */
export const pathHref = (band, rest = "", content = BAND_MAP[band].content.at(-1)) => `${BASE}/path/${band}${rest ? `/${rest}` : ""}?grades=${content}`;
