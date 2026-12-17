// Episode Maker on this device: drafts, the teacher's premiere shelf, the flag, and the one record the work leaves in the language ledger.
// Nothing here makes a request. Student writing is stored under its own keys, away from the city record, so a Passport code never carries it.
import { pilotCode } from "../engage/flags.js";
import { appendEntry, loadLedger, saveLedger } from "../lang/ledger.js";
import { safeJson, storage } from "../util.js";
import { MAKER_BANDS, feedbackOf, reopen } from "./bridge-file.js";
import { openBands } from "./load.js";
import { BAND_MAP } from "./model.js";

export const MAKER_FLAG = "memorable_episode_maker";
export const DRAFTS_KEY = "accessPracticeLab:v1:bcMaker";
export const SHELF_KEY = "accessPracticeLab:v1:bcPremiere";
export const MAX_DRAFTS = 12;
export const MAX_SHELF = 40;

/** On for this band here: the Path band is open and the Maker's own switch is on. Off, or k-1, or no registry: every address behaves as before. */
export async function makerOn(search, band) {
  if (!MAKER_BANDS.includes(band)) return false;
  try {
    if (!(await openBands(search)).includes(band)) return false;
    const { isEnabled } = await import("../../../shared/flags/index.js");
    return isEnabled(MAKER_FLAG, { env: "production", trustedIds: false, demo: pilotCode(search) || undefined });
  } catch {
    return false;
  }
}

const uid = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const readList = (key, field) => {
  const raw = safeJson(storage.get(key), null);
  return (Array.isArray(raw?.[field]) ? raw[field] : []).flatMap((x) => {
    const ep = x && typeof x === "object" ? reopen(x.ep) : null;
    return ep && typeof x.id === "string" ? [{ ...x, ep }] : [];
  });
};
/** { id, t, recorded, ep } newest first. A draft may be unfinished, so it is stored as the maker holds it and checked when it is saved to a file. */
export function loadDrafts() {
  const raw = safeJson(storage.get(DRAFTS_KEY), null);
  return (Array.isArray(raw?.drafts) ? raw.drafts : []).filter((d) => d && typeof d.id === "string" && d.ep && typeof d.ep === "object").slice(0, MAX_DRAFTS);
}
/** Returns false when the device could not keep it (full or blocked), so the page can say so. */
export function saveDraft(draft) {
  const list = [{ ...draft, t: new Date().toISOString() }, ...loadDrafts().filter((d) => d.id !== draft.id)].slice(0, MAX_DRAFTS);
  return storage.set(DRAFTS_KEY, JSON.stringify({ v: 1, drafts: list }));
}
export const dropDraft = (id) => storage.set(DRAFTS_KEY, JSON.stringify({ v: 1, drafts: loadDrafts().filter((d) => d.id !== id) }));
export const newDraft = (ep) => ({ id: uid(), t: new Date().toISOString(), recorded: false, ep });

/** The teacher's shelf of opened .bridge files: [{ id, t, ep }]. Every item is re-checked on the way out, so a hand-edited key cannot put anything on the projector. */
export const loadShelf = () => readList(SHELF_KEY, "items").slice(0, MAX_SHELF);
export function addToShelf(ep) {
  const list = loadShelf();
  if (list.length >= MAX_SHELF) return { ok: false, code: "full" };
  const item = { id: uid(), t: new Date().toISOString(), ep };
  return storage.set(SHELF_KEY, JSON.stringify({ v: 1, items: [...list, item] })) ? { ok: true, item } : { ok: false, code: "storage" };
}
export const dropFromShelf = (id) => storage.set(SHELF_KEY, JSON.stringify({ v: 1, items: loadShelf().filter((x) => x.id !== id) }));
export const clearShelf = () => storage.remove(SHELF_KEY);

/**
 * The ledger entry for a finished episode: counts only (words, sentences, linking, errors by pattern), never the text.
 * "On my own" is recorded as independent and a version made with help as supported. It does not touch the Path: no episode is marked done.
 */
export function recordMade(draft) {
  const ep = draft.ep;
  const fb = feedbackOf(ep);
  const ledger = loadLedger();
  appendEntry(ledger, {
    src: "mission", task: `maker:${ep.band}:${draft.id}`, band: BAND_MAP[ep.band].content.at(-1), domain: "Writing",
    use: ep.klu[0].toUpperCase() + ep.klu.slice(1), stage: fb.stage, kind: draft.recorded ? "revision" : "first",
    supports: ep.made === "alone" ? {} : { bank: true, frames: true }, m: fb.ledger,
  });
  saveLedger(ledger);
  return { ...draft, recorded: true };
}
