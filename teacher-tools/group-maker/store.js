// Group & Seating Maker saved state (teacher-tools/group-maker/store.js). One key, kept in this browser only.
import { PRESETS } from "./seating.js";
import { STRATEGIES } from "./grouping.js";

export const KEY = "ttkit:v1:group-maker";
const MAX_SAVED = 30;

const str = (v, n = 80) => String(v ?? "").trim().slice(0, n);
const list = (v) => (Array.isArray(v) ? v : []);
const int = (v, lo, hi, d) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const pairs = (v) =>
  list(v)
    .filter((p) => Array.isArray(p) && typeof p[0] === "string" && typeof p[1] === "string")
    .map((p) => [p[0], p[1]]);
const groupsOf = (v) => list(v).map((g) => list(g).filter((x) => typeof x === "string"));

export function normalizeSaved(raw) {
  return {
    id: str(raw?.id, 40) || `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    name: str(raw?.name) || "Arrangement",
    savedAt: Number(raw?.savedAt) || 0,
    groups: groupsOf(raw?.groups),
    seats: list(raw?.seats).map((x) => (typeof x === "string" ? x : null)),
    preset: PRESETS.some((p) => p.id === raw?.preset) ? raw.preset : "rows",
    cols: int(raw?.cols, 2, 10, 5),
    names: Object.fromEntries(Object.entries(raw?.names && typeof raw.names === "object" ? raw.names : {}).map(([k, v]) => [str(k, 40), str(v)])),
  };
}

export function defaults() {
  return {
    v: 1,
    source: "class",
    manualText: "",
    manual: [],
    strategy: "mixed",
    size: 2,
    count: 0,
    seed: 1,
    keepApart: [],
    keepTogether: [],
    locks: {},
    groups: [],
    preset: "rows",
    cols: 5,
    seats: [],
    view: "groups",
    saved: [],
    showMeta: true,
    printMeta: false,
    helpSeen: false,
  };
}

export function normalizeState(raw) {
  const d = defaults();
  if (!raw || typeof raw !== "object") return d;
  const locks = {};
  for (const [id, g] of Object.entries(raw.locks && typeof raw.locks === "object" ? raw.locks : {})) {
    if (Number.isInteger(g) && g >= 0) locks[id] = g;
  }
  return {
    ...d,
    source: raw.source === "manual" ? "manual" : "class",
    manualText: String(raw.manualText ?? "").slice(0, 20000),
    manual: list(raw.manual)
      .filter((s) => s && typeof s.id === "string" && str(s.name))
      .map((s) => ({ id: str(s.id, 40), name: str(s.name), wida: int(s.wida, 0, 6, 0), lang: str(s.lang, 40), note: str(s.note, 160) })),
    strategy: STRATEGIES.some((s) => s.id === raw.strategy) ? raw.strategy : d.strategy,
    size: int(raw.size, 2, 8, 2),
    count: int(raw.count, 0, 40, 0),
    seed: int(raw.seed, 1, 2 ** 31, 1),
    keepApart: pairs(raw.keepApart),
    keepTogether: pairs(raw.keepTogether),
    locks,
    groups: groupsOf(raw.groups),
    preset: PRESETS.some((p) => p.id === raw.preset) ? raw.preset : d.preset,
    cols: int(raw.cols, 2, 10, 5),
    seats: list(raw.seats).map((x) => (typeof x === "string" ? x : null)),
    view: raw.view === "seats" ? "seats" : "groups",
    saved: list(raw.saved).map(normalizeSaved).slice(0, MAX_SAVED),
    showMeta: raw.showMeta !== false,
    printMeta: raw.printMeta === true,
    helpSeen: raw.helpSeen === true,
  };
}

/** Returns { state, ok }. ok is false when browser storage is blocked. */
export function loadState() {
  try {
    return { state: normalizeState(JSON.parse(localStorage.getItem(KEY) || "null")), ok: true };
  } catch {
    return { state: defaults(), ok: false };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const MAX_SAVED_ARRANGEMENTS = MAX_SAVED;
