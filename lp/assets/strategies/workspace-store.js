// The Teacher Workspace's own on-device store: week plans, curriculum maps, drafts, favorites, collections and review
// notes. It is a separate key from Strategy Studio's `lp:strategies`, so that store's schema never changes, an older
// page keeps working, and removing this feature leaves every existing plan as it was. Nothing here leaves the browser.
// The `lp:` prefix means the existing one-file backup (data.js) already carries it.
import { cleanLesson } from "./lesson/schema.js";

export const WORKSPACE_KEY = "lp:workspace";
export const DEMO_WORKSPACE_KEY = "lp:workspace:demo"; // sessionStorage only: a sample class never touches real plans
export const WORKSPACE_VERSION = 1;
export const EXPORT_FORMAT = "thelanguagepage-workspace";
export const SUPPORTS = ["pictures", "frames", "independent"];
export const ITEM_KINDS = ["activity", "strategy", "pack", "draft", "lesson"];
const LISTS = ["lessons", "plans", "curricula", "drafts", "favorites", "recent", "collections", "reviews"];
const MAX_FILE = 4_000_000;

export const emptyWorkspace = () => ({
  schemaVersion: WORKSPACE_VERSION,
  lessons: [],
  plans: [],
  curricula: [],
  drafts: [],
  favorites: [],
  recent: [],
  collections: [],
  reviews: [],
  lastPlan: "",
});

const isObj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const str = (v, max) => String(v ?? "").slice(0, max);
const okId = (v) => typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/.test(v);

/** A plan with every field typed and bounded; null when it is not a plan. */
export function cleanPlan(p) {
  if (!isObj(p) || !okId(p.id)) return null;
  const seen = new Set();
  const items = (Array.isArray(p.items) ? p.items : [])
    .filter((i) => isObj(i) && okId(i.id) && okId(i.ref) && ITEM_KINDS.includes(i.kind))
    .filter((i) => !seen.has(i.id) && seen.add(i.id))
    .slice(0, 60)
    .map((i) => ({
      id: i.id,
      kind: i.kind,
      ref: i.ref,
      day: Number.isInteger(i.day) && i.day >= 0 && i.day <= 4 ? i.day : 0,
      support: SUPPORTS.includes(i.support) ? i.support : "frames",
      note: str(i.note, 400),
      done: i.done === true,
      ...(Number.isInteger(i.rev) ? { rev: i.rev } : {}),
      ...(okId(i.session) ? { session: i.session } : {}),
    }));
  return {
    id: p.id,
    title: str(p.title, 80),
    weekOf: /^\d{4}-\d{2}-\d{2}$/.test(p.weekOf || "") ? p.weekOf : "",
    items,
    note: str(p.note, 1000),
    updated: str(p.updated, 30),
    ...(isObj(p.from) && okId(p.from.curriculumId)
      ? {
          from: {
            curriculumId: p.from.curriculumId,
            lessonIds: (Array.isArray(p.from.lessonIds) ? p.from.lessonIds : []).filter(okId).slice(0, 40),
          },
        }
      : {}),
  };
}

/** A curriculum map whose units and lessons have the shape every page reads; broken rows are left out. */
function cleanCurriculum(c) {
  if (!isObj(c) || !okId(c.id)) return null;
  const rows = (v) => (Array.isArray(v) ? v.filter((x) => isObj(x) && okId(x.id)) : []);
  return {
    ...c,
    sources: Array.isArray(c.sources) ? c.sources.filter(isObj) : [],
    units: rows(c.units).map((u) => ({ ...u, lessons: rows(u.lessons).filter((l) => isObj(l.facts)) })),
  };
}
/** An imported lesson is always a draft: approval belongs to the person who checked it on that device. */
const unapproved = (l) => ({ ...l, teacher: { ...l.teacher, approvals: {}, approvedRev: 0 } });

/** Any saved value as a valid workspace. A newer version opens read-only and is never written back. */
export function migrateWorkspace(raw) {
  if (!isObj(raw)) return emptyWorkspace();
  const out = { ...emptyWorkspace(), ...raw };
  for (const k of LISTS) if (!Array.isArray(out[k])) out[k] = [];
  out.plans = out.plans.map(cleanPlan).filter(Boolean);
  out.lessons = out.lessons.map(cleanLesson).filter(Boolean);
  out.curricula = out.curricula.map(cleanCurriculum).filter(Boolean);
  for (const k of ["drafts", "collections", "reviews"])
    out[k] = out[k].filter((x) => isObj(x) && okId(x.id));
  for (const k of ["favorites", "recent"]) out[k] = [...new Set(out[k].filter(okId))];
  if (Number(raw.schemaVersion) > WORKSPACE_VERSION) return { ...out, readOnly: true };
  out.schemaVersion = WORKSPACE_VERSION;
  return out;
}

const parse = (v) => {
  try {
    return v == null ? null : JSON.parse(v);
  } catch {
    return undefined;
  }
};

/** Stable text for comparing two records whatever order their keys were written in. */
const canon = (v) =>
  Array.isArray(v)
    ? `[${v.map(canon).join()}]`
    : isObj(v)
      ? `{${Object.keys(v)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${canon(v[k])}`)
          .join()}}`
      : JSON.stringify(v) ?? "null";

/** `storage` is injectable: tests pass a Map shim, demo mode passes sessionStorage with the demo key. */
export function createWorkspace(storage, { key = WORKSPACE_KEY, seed = null } = {}) {
  let memory = null;
  const io = {
    get() {
      try {
        return storage ? storage.getItem(key) : memory;
      } catch {
        return memory;
      }
    },
    set(v) {
      memory = v;
      try {
        if (!storage) return false;
        storage.setItem(key, v);
        return true;
      } catch {
        return false;
      }
    },
  };
  const first = parse(io.get());
  // Unreadable text is kept aside, never silently overwritten: the page can offer it as a download.
  const damaged = first === undefined ? String(io.get()).slice(0, MAX_FILE) : "";
  if (damaged)
    try {
      storage.setItem(`${key}:damaged`, damaged);
    } catch {}
  let state = migrateWorkspace(first ?? (seed ? seed() : null));
  let undo = null;
  const listeners = new Set();
  const emit = () => {
    for (const fn of listeners) fn();
  };
  const commit = (next) => {
    state = migrateWorkspace(next);
    const saved = io.set(JSON.stringify(state));
    emit();
    return saved;
  };
  const api = {
    get state() {
      return state;
    },
    get readOnly() {
      return Boolean(state.readOnly);
    },
    get damaged() {
      return damaged;
    },
    get canUndo() {
      return Boolean(undo);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    /** Change a copy of the state and save it. False when the change could not be saved on this device. */
    update(fn) {
      if (state.readOnly) return false;
      const draft = structuredClone(state);
      return commit(fn(draft) || draft);
    },
    reload() {
      state = migrateWorkspace(parse(io.get()) ?? null);
      emit();
    },
    touchRecent(ref) {
      return api.update((s) => {
        s.recent = [ref, ...s.recent.filter((x) => x !== ref)].slice(0, 20);
      });
    },
    toggleFavorite(ref) {
      api.update((s) => {
        s.favorites = s.favorites.includes(ref)
          ? s.favorites.filter((x) => x !== ref)
          : [...s.favorites, ref];
      });
      return state.favorites.includes(ref);
    },
    exportFile(now = new Date().toISOString()) {
      const { readOnly, ...rest } = state;
      return { format: EXPORT_FORMAT, version: WORKSPACE_VERSION, exported: now, workspace: rest };
    },
    /**
     * What an import file would do, before anything is written. The same file always gives the same answer:
     * a record with the same id and content is skipped, the same id with other content is added beside the
     * teacher's own as `<id>.import`, and a new id is added.
     */
    previewImport(text) {
      if (String(text).length > MAX_FILE) return { ok: false, error: "size" };
      const obj = parse(String(text));
      if (!isObj(obj) || obj.format !== EXPORT_FORMAT || !isObj(obj.workspace))
        return { ok: false, error: "format" };
      if (Number(obj.version) > WORKSPACE_VERSION) return { ok: false, error: "newer" };
      const inc = migrateWorkspace(obj.workspace);
      const counts = { add: 0, same: 0, conflict: 0, dropped: 0 };
      const next = structuredClone(state);
      for (const k of ["lessons", "plans", "curricula", "drafts", "collections", "reviews"]) {
        counts.dropped += (Array.isArray(obj.workspace[k]) ? obj.workspace[k].length : 0) - inc[k].length;
        const mine = new Map(next[k].map((x) => [x.id, x]));
        for (const raw of inc[k]) {
          const own = mine.get(raw.id);
          const item = k === "lessons" && !(own && canon(own) === canon(raw)) ? cleanLesson(unapproved(raw)) : raw;
          if (own && canon(own) === canon(item)) {
            counts.same++;
            continue;
          }
          if (!own) {
            next[k].push(item);
            mine.set(item.id, item);
            counts.add++;
            continue;
          }
          const copy = { ...item, id: `${item.id.slice(0, 110)}.import` };
          const prior = mine.get(copy.id);
          if (prior && canon(prior) === canon(copy)) {
            counts.same++;
            continue;
          }
          if (prior) next[k] = next[k].filter((x) => x.id !== copy.id);
          next[k].push(copy);
          mine.set(copy.id, copy);
          counts.conflict++;
        }
      }
      next.favorites = [...new Set([...next.favorites, ...inc.favorites])];
      return { ok: true, counts, next };
    },
    applyImport(preview) {
      if (!preview?.ok || state.readOnly) return false;
      const before = structuredClone(state);
      const saved = commit(preview.next);
      undo = before;
      return saved;
    },
    undoImport() {
      if (!undo) return false;
      const back = undo;
      undo = null;
      return commit(back);
    },
    clear() {
      undo = null;
      state = emptyWorkspace();
      memory = null;
      try {
        storage?.removeItem(key);
      } catch {}
      emit();
    },
  };
  return api;
}
