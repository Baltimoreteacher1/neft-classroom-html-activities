// Quick Sets and their games stay on this device. The key is outside accessPracticeLab:v1:* on purpose: that prefix is
// what a joined student's class copy and Passport code carry, and a set must never travel with them.
// "Start fresh" and class sign-out still clear it (src/reset.js clears every accessPracticeLab* key).
import { safeJson, storage } from "../util.js";
import { LIMITS, readSet, SET_BANDS, SET_LANGS } from "./set.js";

export const DRAFTS_KEY = "accessPracticeLabLocal:v1:quickDrafts";
export const SETS_KEY = "accessPracticeLabLocal:v1:quickSets";
export { PLAY_KEY } from "./names.js";
const MAX_DRAFTS = 40;
const MAX_OPENED = 12;

const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
export const newDraft = (patch = {}) => ({
  key: `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  title: "",
  band: "3-5",
  lang: "en",
  words: [],
  at: Date.now(),
  ...patch,
});
function cleanDraft(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.words) || typeof raw.key !== "string") return null;
  return {
    key: raw.key.slice(0, 30),
    title: str(raw.title, LIMITS.title),
    band: SET_BANDS.includes(raw.band) ? raw.band : "3-5",
    lang: SET_LANGS.includes(raw.lang) ? raw.lang : "en",
    at: Number(raw.at) || 0,
    words: raw.words.slice(0, 60).map((r) => ({ w: str(r?.w, 80), d: str(r?.d, 400), x: str(r?.x, 400), ok: r?.ok === true })),
  };
}
export function loadDrafts() {
  const list = safeJson(storage.get(DRAFTS_KEY), []);
  return (Array.isArray(list) ? list : []).map(cleanDraft).filter(Boolean).sort((a, b) => b.at - a.at);
}
const writeDrafts = (list) => storage.set(DRAFTS_KEY, JSON.stringify(list.slice(0, MAX_DRAFTS)));
/** False when the device is full: the caller tells the teacher to delete a set or download this one. */
export function saveDraft(draft) {
  const rest = loadDrafts().filter((d) => d.key !== draft.key);
  if (rest.length >= MAX_DRAFTS) return false;
  return writeDrafts([{ ...draft, at: Date.now() }, ...rest]);
}
export const deleteDraft = (key) => writeDrafts(loadDrafts().filter((d) => d.key !== key));

/** Sets a student opened on this device, newest first. Each one is read again through the strict reader. */
export function openedSets() {
  const list = safeJson(storage.get(SETS_KEY), []);
  return (Array.isArray(list) ? list : []).map(readSet).filter(Boolean);
}
export const openedSet = (id) => openedSets().find((s) => s.id === id) || null;
export function keepSet(set) {
  return storage.set(SETS_KEY, JSON.stringify([set, ...openedSets().filter((s) => s.id !== set.id)].slice(0, MAX_OPENED)));
}
