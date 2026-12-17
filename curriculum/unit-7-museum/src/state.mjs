// Progress: one small record on this device, mirrored into the site's Save/Resume engine so a resume code
// works here as it does on every other activity. The record holds progress and settings, never a name.
import { GALLERIES, LOWER, SAVE_KEY } from "./data/museum.mjs";
import { challengeLength, VAULT_LOCKS } from "./problems/index.mjs";
import { freshGallery, STAGES } from "./grading/mastery.mjs";

export const DEFAULT_SETTINGS = { sound: false, contrast: false, motion: "auto", view: "3d", big: false };
const token = () => Math.random().toString(36).slice(2, 10);

export const freshSave = () => ({ v: 1, id: token(), at: 0, started: false, turn: false, vault: 0, vaultOpen: false, curator: false, daily: {}, galleries: Object.fromEntries(GALLERIES.map((g) => [g.id, freshGallery()])), settings: { ...DEFAULT_SETTINGS } });

const int = (v, lo, hi, d = lo) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
const bit = (v) => (v ? 1 : 0);

/** Accept only what this version understands. Anything damaged falls back to a fresh value, field by field. */
export function sanitize(raw) {
  const out = freshSave();
  if (!raw || typeof raw !== "object" || raw.v !== 1) return out;
  if (/^[a-z0-9]{4,12}$/.test(raw.id ?? "")) out.id = raw.id;
  out.at = int(raw.at, 0, Number.MAX_SAFE_INTEGER);
  for (const k of ["started", "turn", "vaultOpen", "curator"]) out[k] = raw[k] === true;
  out.vault = int(raw.vault, 0, VAULT_LOCKS);
  for (const g of GALLERIES) {
    const r = raw.galleries?.[g.id];
    if (!r || typeof r !== "object") continue;
    const misses = {};
    for (const [code, n] of Object.entries(r.misses ?? {}).slice(0, 60)) if (/^[a-z0-9-]{2,24}$/.test(code)) misses[code] = int(n, 0, 999);
    out.galleries[g.id] = {
      stage: STAGES.includes(r.stage) ? r.stage : "worked", guided: int(r.guided, 0, 9), log: Array.isArray(r.log) ? r.log.slice(-8).map(bit) : [], n: int(r.n, 0, 99999), lit: r.lit === true,
      challenge: int(r.challenge, 0, challengeLength(g.id)), sealed: r.sealed === true, finds: [0, 1, 2].map((i) => bit(r.finds?.[i])), misses,
    };
  }
  const days = Object.entries(raw.daily ?? {}).filter(([d]) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().slice(-5);
  out.daily = Object.fromEntries(days.map(([d, n]) => [d, int(n, 0, 5)]));
  const st = raw.settings ?? {};
  out.settings = { sound: st.sound === true, contrast: st.contrast === true, big: st.big === true, motion: ["auto", "calm", "full"].includes(st.motion) ? st.motion : "auto", view: st.view === "guide" ? "guide" : "3d" };
  return out;
}

/** Which of two records to keep: the newer one of the same museum visit, or the one a student just resumed. */
export const chooseSave = (here, incoming) => (here.id === incoming.id && here.at >= incoming.at ? here : incoming);

export const lowerDone = (save) => LOWER.every((id) => save.galleries[id].lit);
export const litCount = (save) => GALLERIES.filter((g) => save.galleries[g.id].lit).length;
export const allLit = (save) => litCount(save) === GALLERIES.length;
export const findCount = (save) => GALLERIES.reduce((n, g) => n + save.galleries[g.id].finds.filter(Boolean).length, 0);

/** `open` is the teacher's override: a teacher view or a ?open=1 class link. */
export function isOpen(save, floor, open = false) {
  if (open || floor <= 0 && floor > -4) return true;
  if (floor > 0) return save.turn && lowerDone(save);
  return save.vaultOpen || (allLit(save) && save.galleries["7-9"].sealed);
}
export function museumProgress(save) {
  const parts = GALLERIES.length * 2 + 1;
  const done = GALLERIES.reduce((n, g) => n + bit(save.galleries[g.id].lit) + bit(save.galleries[g.id].sealed), bit(save.vaultOpen));
  return Math.round((100 * done) / parts);
}

export function createStore(onRestore) {
  let save = freshSave();
  let ok = true;
  try {
    save = sanitize(JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null"));
  } catch {
    /* unreadable storage: start fresh */
  }
  const write = () => {
    save.at = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
      ok = true;
    } catch {
      ok = false;
    }
    globalThis.NeftSaveResume?.save?.("museum");
  };
  const connect = (attempt = 1) => {
    const engine = globalThis.NeftSaveResume;
    if (!engine?.registerStateProvider) {
      if (attempt <= 12) setTimeout(connect, 120 * attempt, attempt + 1);
      return;
    }
    engine.registerStateProvider(() => structuredClone(save));
    engine.registerStateRestorer((data) => {
      if (!data) return;
      const incoming = sanitize(data);
      const kept = chooseSave(save, incoming);
      if (kept === save) return;
      save = kept;
      write();
      onRestore();
    });
  };
  connect();
  return {
    get: () => save,
    update(fn) {
      fn(save);
      write();
    },
    setGallery(id, record) {
      save.galleries[id] = record;
      write();
    },
    reset() {
      save = { ...freshSave(), settings: save.settings };
      write();
    },
    stored: () => ok,
  };
}
