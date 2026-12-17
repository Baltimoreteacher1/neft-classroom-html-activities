// What this device already knows about each place on the map. Read only: every record belongs to the page that writes it
// (tools/access-world-map.test.mjs pins each key to its owner). A place with nothing saved gets null, never a zero.
import { CORE_DOMAINS, LEVEL_KEYS, safeJson, storage } from "../util.js";
import { isActivityComplete, loadRecord } from "../store.js";

const P = "accessPracticeLab:v1";
export const KEYS = Object.freeze({
  games: `${P}:games`,
  puzzles: `${P}:puzzle-den`,
  city: `${P}:city`,
  museum: `${P}:museum:`,
  "art-museum": `${P}:art-museum:`,
  newsroom: `${P}:newsroom`,
  exhibition: `${P}:exhibition`,
  worlds: `${P}:world-missions`,
  quest: `${P}:quest`,
  "adventure-worlds": `${P}:adventures`,
  tests: `${P}:wida:`,
});

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v : []);
const done = (n) => (n > 0 ? { kind: "done", n } : null);

const READ = {
  games: (d, band) => done(list(d.history).filter((h) => h?.band === band).length),
  puzzles: (d) => done(Object.values(obj(d.solved)).filter((s) => s?.stars >= 1).length),
  city: (d) => done(Object.values(obj(d.prog)).filter((r) => (Number(r?.indep) || 0) + (Number(r?.supp) || 0) > 0).length),
  museum: (d) => done(Object.values(d).reduce((sum, room) => sum + list(room?.completed).length, 0)),
  "art-museum": (d) => done(Object.values(obj(d.tasks)).filter((t) => t?.spoke || t?.wrote).length),
  newsroom: (d) => {
    const n = Object.keys(obj(d.stories)).length;
    return n ? { kind: "started", n } : null;
  },
  exhibition: (d, band) => (Object.values(obj(obj(obj(d.bands)[band]).tasks)).some((t) => Object.keys(obj(t)).length) ? { kind: "started", n: 0 } : null),
  worlds: (d, band) => done(Object.keys(d).filter((k) => k.startsWith(`${band}:`) && d[k]).length),
  quest: (d) => done(Object.values(obj(d.prog)).filter((r) => list(r?.runs).length).length),
  "adventure-worlds": (d, band) => done(Object.values(d).reduce((sum, world) => sum + Object.values(obj(obj(world)[band])).filter((m) => m?.done).length, 0)),
  tests: (d) => done(Object.values(obj(d.domains)).filter((x) => x?.finishedAt).length),
};

/** { placeId: { kind: "done" | "started" | "weeks", n } | null } for one band. `cluster` is the practice-test cluster. */
export function placeProgress(band, { cluster = "", weeks = 0, read = (k) => storage.get(k) } = {}) {
  const out = {};
  for (const d of CORE_DOMAINS)
    out[d.toLowerCase()] = done(
      LEVEL_KEYS.reduce((sum, level) => {
        const r = loadRecord(band, d, level);
        return sum + new Set(r.complete.filter((id) => isActivityComplete(r, id))).size;
      }, 0),
    );
  for (const [id, fn] of Object.entries(READ)) {
    const key = KEYS[id].endsWith(":") ? KEYS[id] + (id === "tests" ? cluster : band) : KEYS[id];
    try {
      out[id] = fn(obj(safeJson(read(key), null)), band);
    } catch {
      out[id] = null;
    }
  }
  out.road = weeks > 0 ? { kind: "weeks", n: weeks } : null;
  return out;
}

/** The words on a name tag, as [en, es], or null when the device has no record. */
export function progressWords(p) {
  if (!p) return null;
  if (p.kind === "started") return p.n ? [`${p.n} started`, `Empezaste ${p.n}`] : ["Started", "Ya empezaste"];
  if (p.kind === "weeks") return p.n === 1 ? ["1 week done", "Terminaste 1 semana"] : [`${p.n} weeks done`, `Terminaste ${p.n} semanas`];
  return [`${p.n} done`, `Terminaste ${p.n}`];
}

// ── places opened from the map, and the Map / List choice: this device only ──────────────────────────────────────
export const VISITED_KEY = `${P}:map-visited`;
export const VIEW_KEY = `${P}:map-view`;
export const visitedPlaces = () => new Set(list(safeJson(storage.get(VISITED_KEY), [])).filter((id) => typeof id === "string"));
export function markVisited(id) {
  const seen = visitedPlaces();
  if (!id || seen.has(id)) return;
  storage.set(VISITED_KEY, JSON.stringify([...seen, id].slice(-40)));
}
/** "map" or "list". Low-data mode opens the list unless the learner has chosen. */
export function savedView(lowData = globalThis.document?.documentElement?.hasAttribute("data-a11y-lowdata")) {
  const v = storage.get(VIEW_KEY);
  return v === "map" || v === "list" ? v : lowData ? "list" : "map";
}
export const saveView = (v) => storage.set(VIEW_KEY, v === "list" ? "list" : "map");
