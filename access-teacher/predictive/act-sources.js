// Authored content the Act step draws on, loaded once from the site's own static files and API (nothing here is
// written or invented by the Studio): talk-table prompts, the sentence-building pack, Teaching-Writing-Revolution
// set lists per band, and the BCPSS unit list and unit detail (ELA/math/science/social studies units and their
// authored sentence ladder). The recommender (act-recommend.js) reads a plain bundle, so tests pass one in directly.
import { STRATEGY_LIST } from "../../access-practice-lab/src/twr/registry.js";

const LAB = "/access-practice-lab/content";

/** A bundle with nothing loaded; every recommender rule copes with a missing part and says so. */
export const emptyBundle = () => ({
  talk: null,
  sentencePack: null,
  twr: {},
  units: {},
  details: {},
});

let bundle = emptyBundle();
let pending = null;
export const getActSources = () => bundle;
/** For tests and the Document Studio: provide the bundle directly. */
export const setActSources = (b) => {
  bundle = { ...emptyBundle(), ...b };
};

const defaultFetchJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.json();
};

const safe = async (fetchJson, url) => {
  try {
    return await fetchJson(url);
  } catch {
    return null;
  }
};

/** Load the band-independent files once. `onReady` runs after they arrive so a view can draw again. */
export function preloadActSources(onReady, fetchJson = defaultFetchJson) {
  pending ||= Promise.all([
    safe(fetchJson, `${LAB}/talk-table.json`),
    safe(fetchJson, `${LAB}/packs/sentence-building.json`),
  ]).then(([talk, sentencePack]) => {
    bundle = { ...bundle, talk, sentencePack };
    onReady?.();
  });
  return pending;
}

/** Load the TWR set lists for one content band ("K", "1", "2-3", "3-5", "6-8"). */
export async function ensureTwrBand(band, fetchJson = defaultFetchJson) {
  const todo = STRATEGY_LIST.filter(
    (s) => s.bands.includes(band) && !bundle.twr[`${band}/${s.slug}`],
  );
  const got = await Promise.all(
    todo.map((s) => safe(fetchJson, `${LAB}/twr/${band}/${s.slug}.json`)),
  );
  todo.forEach((s, i) => {
    if (got[i]) bundle.twr[`${band}/${s.slug}`] = got[i];
  });
}

/** BCPSS units for a grade and content area from the existing read-only API: [{ id, unit_number, unit_title, ... }]. */
export async function loadUnits(grade, subject, fetchJson = defaultFetchJson) {
  const key = `${grade}|${subject}`;
  if (!bundle.units[key]) {
    const res = await safe(
      fetchJson,
      `/api/bcpss/units?grade=${encodeURIComponent(grade)}&subject=${encodeURIComponent(subject)}`,
    );
    bundle.units[key] = Array.isArray(res?.units) ? res.units : [];
  }
  return bundle.units[key];
}

/** One unit's detail (includes its authored ESOL Power Pack) from `/api/bcpss/units/<id>`; null when unavailable. */
export async function loadUnitDetail(unitId, fetchJson = defaultFetchJson) {
  if (!/^g(?:k|[1-8])-(?:ela|math|sci|ss)-u\d{1,2}$/.test(unitId || "")) return null;
  if (!(unitId in bundle.details))
    bundle.details[unitId] = await safe(fetchJson, `/api/bcpss/units/${unitId}`);
  return bundle.details[unitId];
}
