// WIDA Practice Tests storage: one record per grade cluster plus the device's test settings.
// No names, no recordings (they stay in the tab as object URLs), only answers, typed writing and ratings.
import { PREFIX } from "../store.js";

export const CLUSTERS = ["1", "2-3", "4-5", "6-8"];
const recKey = (cluster) => `${PREFIX}:wida:${cluster}`;
const SETTINGS_KEY = `${PREFIX}:wida:settings`;

function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    return v && typeof v === "object" ? v : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const emptyRecord = (cluster) => ({ cluster, version: 1, domains: {}, tierOverride: "" });

export function loadRecord(cluster) {
  const r = read(recKey(cluster), null);
  return r && r.cluster === cluster ? { ...emptyRecord(cluster), ...r, domains: r.domains || {} } : emptyRecord(cluster);
}
export const saveRecord = (rec) => write(recKey(rec.cluster), { ...rec, savedAt: new Date().toISOString() });
export function clearDomain(cluster, domain) {
  const rec = loadRecord(cluster);
  delete rec.domains[domain];
  saveRecord(rec);
  return rec;
}
export function clearRecord(cluster) {
  try {
    localStorage.removeItem(recKey(cluster));
  } catch {}
}

/**
 * Test settings. The embedded tools are always on the toolbar; these are the device's display choices and the
 * two ACCESS Online accommodations a practice can honor: RA (Repeat Item Audio, one repeat) and ES (Extended
 * Speaking Test Response Time).
 */
export const DEFAULT_SETTINGS = Object.freeze({
  contrast: "default",
  lineStyle: "bar", // bar | underline
  zoom: 1,
  rate: 0.9,
  repeatAudio: false, // RA
  extendedSpeaking: false, // ES
});
export const loadSettings = () => ({ ...DEFAULT_SETTINGS, ...read(SETTINGS_KEY, {}) });
export const saveSettings = (s) => write(SETTINGS_KEY, { ...loadSettings(), ...s });

/** The ACCESS grade cluster for a lab band ("3-5" is the lab's Grades 4–5 content band). */
export const ALL_CLUSTERS = ["K", ...CLUSTERS];
export function clusterForBand(band) {
  if (ALL_CLUSTERS.includes(band)) return band;
  if (band === "3-5") return "4-5";
  return "";
}
