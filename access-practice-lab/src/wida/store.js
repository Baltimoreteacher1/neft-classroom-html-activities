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

export const emptyRecord = (cluster) => ({
  cluster,
  version: 1,
  domains: {},
  tierOverride: "",
  code: "", // local practice code, so a teacher can match a summary to a student without a name
});

export function loadRecord(cluster) {
  const r = read(recKey(cluster), null);
  return r && r.cluster === cluster
    ? { ...emptyRecord(cluster), ...r, domains: r.domains || {} }
    : emptyRecord(cluster);
}
export const saveRecord = (rec) =>
  write(recKey(rec.cluster), { ...rec, savedAt: new Date().toISOString() });

/** A short local practice code (LP-XXXXXX). No name and nothing derived from the student. */
export function ensureCode(rec) {
  if (rec.code) return rec.code;
  const bytes = new Uint8Array(3);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  rec.code = `LP-${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
  saveRecord(rec);
  return rec.code;
}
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
  volume: 1, // 0.2–1, the Options volume slider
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
