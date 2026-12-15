// Strategy Studio's one data layer. Everything a Strategy Studio page saves goes through this module.
//
//   lp:strategies                        Strategy Studio state (schemaVersion + migrations below)
//   accessTeacher:v1:roster              the Teacher Hub's student list (shared, not copied): {id, section, alias, band, ...}
//   accessTeacher:v1:officialResults     the Teacher Hub's typed official ACCESS results: {studentId: [{year, levels, overall}]}
//
// Students exist once, in the Hub roster; Strategy Studio keeps only its extra fields (grade, years, home language,
// teacher observations) in `profiles`, keyed by the roster id. Nothing here leaves the browser. Demo mode works on an
// in-memory synthetic class and never reads or writes the real keys.
import { bandForGrade, logEvent, parseLevel } from "./engine.js";

export const STATE_KEY = "lp:strategies";
export const ROSTER_KEY = "accessTeacher:v1:roster";
export const OFFICIAL_KEY = "accessTeacher:v1:officialResults";
export const SCHEMA_VERSION = 2;
/** Keys a full-site backup carries: the front layer, the Practice Lab and the Teacher Hub (this device only). */
export const BACKUP_PREFIXES = ["lp:", "accessPracticeLab:", "accessTeacher:"];
export const BACKUP_FORMAT = "thelanguagepage-backup";

export const emptyState = () => ({
  schemaVersion: SCHEMA_VERSION,
  prefs: { demo: false, onboarded: false, section: "", dismissed: [] },
  saved: [],
  planner: [],
  lessons: [],
  profiles: {},
  classes: [],
  groups: [],
  goals: [],
  modules: {},
  forms: {},
  events: [],
});

/**
 * Bring any saved state up to SCHEMA_VERSION. Each step is additive, so older saves keep every value.
 *   v0 (no schemaVersion): the first local shape; `savedActivities` and `plans` renamed to `saved` and `planner`.
 *   v1 -> v2: goals gain `evidence` arrays and planner entries gain ids.
 * A state from a NEWER version keeps its own fields and gets `readOnly: true`, so an old page never downgrades it;
 * missing defaults are filled in memory only (a read-only state is never written back).
 */
export function migrate(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return emptyState();
  if (raw.schemaVersion > SCHEMA_VERSION) return { ...withDefaults(raw), readOnly: true };
  let s = { ...raw };
  if (!s.schemaVersion) {
    s = {
      ...s,
      saved: s.saved || s.savedActivities || [],
      planner: s.planner || s.plans || [],
      schemaVersion: 1,
    };
    delete s.savedActivities;
    delete s.plans;
  }
  if (s.schemaVersion === 1) {
    s.goals = (s.goals || []).map((g) => ({
      ...g,
      evidence: Array.isArray(g.evidence) ? g.evidence : [],
    }));
    s.planner = (s.planner || []).map((p, i) => ({
      ...p,
      id: p.id || `p${Date.parse(p.date || 0) || 0}-${i}`,
    }));
    s.schemaVersion = 2;
  }
  return withDefaults(s);
}

/** Fill any missing or malformed top-level field with its empty default. */
function withDefaults(s) {
  const base = emptyState();
  const out = { ...base, ...s, prefs: { ...base.prefs, ...(s.prefs || {}) } };
  for (const k of ["saved", "planner", "lessons", "classes", "groups", "goals", "events"])
    if (!Array.isArray(out[k])) out[k] = [];
  for (const k of ["profiles", "modules", "forms"])
    if (!out[k] || typeof out[k] !== "object") out[k] = {};
  return out;
}

const json = (v, fallback) => {
  try {
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
};
const browserStorage = () => {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
};

/** A storage-backed store. `storage` is injectable (tests pass a Map-backed shim). */
export function createStore(storage = browserStorage(), demoSeed = null) {
  const memory = new Map(); // used when storage is blocked: the page still works for the visit
  const io = {
    get: (k) => {
      try {
        return storage ? storage.getItem(k) : (memory.get(k) ?? null);
      } catch {
        return memory.get(k) ?? null;
      }
    },
    set: (k, v) => {
      try {
        if (storage) storage.setItem(k, v);
        else memory.set(k, v);
        return true;
      } catch {
        memory.set(k, v);
        return false;
      }
    },
  };
  let state = migrate(json(io.get(STATE_KEY), null));
  let demo = null; // {roster, official, state} in memory when demo mode is on
  const listeners = new Set();
  const emit = () => {
    for (const fn of listeners) fn();
  };
  const startDemo = () => {
    if (!demo && demoSeed) {
      const d = demoSeed();
      demo = {
        roster: d.roster,
        official: d.official,
        state: migrate({ ...emptyState(), ...d.state, prefs: { ...state.prefs, demo: true } }),
      };
    }
  };
  if (state.prefs.demo) startDemo();
  const cur = () => (state.prefs.demo && demo ? demo.state : state);

  const api = {
    get state() {
      return cur();
    },
    get demo() {
      return Boolean(state.prefs.demo && demo);
    },
    get readOnly() {
      return Boolean(state.readOnly);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    /** Apply a change to the active state (real or demo) and save it. Returns false when storage refused it. */
    update(fn) {
      if (state.readOnly) return false;
      const next = fn(structuredClone(cur())) || cur();
      if (state.prefs.demo && demo) {
        demo.state = { ...next, prefs: { ...next.prefs, demo: true } };
        emit();
        return true;
      }
      state = next;
      const ok = io.set(STATE_KEY, JSON.stringify(state));
      emit();
      return ok;
    },
    setDemo(on) {
      state = { ...state, prefs: { ...state.prefs, demo: Boolean(on) } };
      if (on) startDemo();
      else demo = null;
      io.set(STATE_KEY, JSON.stringify(state));
      emit();
    },

    /* ----- students: the Hub roster + official results + Strategy Studio profiles ----- */
    roster() {
      if (api.demo) return demo.roster;
      const list = json(io.get(ROSTER_KEY), []);
      return Array.isArray(list)
        ? list
            .filter((s) => s && typeof s.alias === "string")
            .map((s) => ({
              ...s,
              section: s.section || "Unsorted",
              id: s.id || `${s.section || "Unsorted"}|${s.alias}|${s.band}`,
            }))
        : [];
    },
    official() {
      if (api.demo) return demo.official;
      const o = json(io.get(OFFICIAL_KEY), {});
      return o && typeof o === "object" && !Array.isArray(o) ? o : {};
    },
    /** Every student joined with its official results and profile. */
    students(section = "") {
      const off = api.official();
      const prof = cur().profiles;
      return api
        .roster()
        .filter((s) => !section || s.section === section)
        .map((s) => ({
          id: s.id,
          alias: s.alias,
          section: s.section,
          band: s.band,
          official: off[s.id] || [],
          profile: prof[s.id] || {},
        }));
    },
    sections() {
      return [...new Set([...cur().classes, ...api.roster().map((s) => s.section)])]
        .filter(Boolean)
        .sort();
    },
    /** Add or update students from validated rows ({alias, section, official, profile}). Shared stores are written once. */
    upsertStudents(rows, today = new Date().toISOString().slice(0, 10)) {
      const roster = api.roster();
      const official = { ...api.official() };
      const now = new Date().toISOString();
      const ids = [];
      for (const r of rows) {
        const band = bandForGrade(r.profile?.grade ?? 6);
        let s = roster.find(
          (x) => x.section === r.section && x.alias.toLowerCase() === r.alias.toLowerCase(),
        );
        if (!s) {
          s = {
            id: `${r.section}|${r.alias}|${band}`,
            section: r.section,
            alias: r.alias,
            band,
            created: now,
            addedAt: now,
            records: {},
            readingLog: [],
          };
          roster.push(s);
        }
        ids.push(s.id);
        if (r.official) {
          const list = (official[s.id] || []).filter((x) => x.year !== r.official.year);
          official[s.id] = [
            ...list,
            { year: r.official.year, levels: r.official.levels, overall: r.official.overall },
          ].sort((a, b) => a.year.localeCompare(b.year));
        }
      }
      if (api.demo) {
        demo.roster = roster;
        demo.official = official;
      } else {
        io.set(ROSTER_KEY, JSON.stringify(roster));
        io.set(OFFICIAL_KEY, JSON.stringify(official));
      }
      api.update((st) => {
        rows.forEach((r, i) => {
          st.profiles[ids[i]] = { ...(st.profiles[ids[i]] || {}), ...r.profile, updated: today };
        });
        for (const r of rows) if (!st.classes.includes(r.section)) st.classes.push(r.section);
        return st;
      });
      return ids;
    },
    /** A teacher-entered level for one domain (source "teacher"). Never touches official results. */
    setTeacherLevel(id, domain, raw, date) {
      const v = parseLevel(raw);
      return api.update((st) => {
        const p = (st.profiles[id] ||= {});
        p.teacherLevels ||= {};
        if (v === null) delete p.teacherLevels[domain];
        else p.teacherLevels[domain] = { value: v, date };
        return st;
      });
    },
    /** Practice estimates a teacher confirmed (source "estimate"): kept apart from official and teacher levels. */
    setEstimates(id, estimates, date) {
      return api.update((st) => {
        const p = (st.profiles[id] ||= {});
        p.estimates = Object.fromEntries(
          Object.entries(estimates).map(([d, v]) => [d, { value: v, date, from: "practice-lab" }]),
        );
        return st;
      });
    },
    removeStudents(ids) {
      const drop = new Set(ids);
      const roster = api.roster().filter((s) => !drop.has(s.id));
      const official = Object.fromEntries(
        Object.entries(api.official()).filter(([k]) => !drop.has(k)),
      );
      if (api.demo) Object.assign(demo, { roster, official });
      else {
        io.set(ROSTER_KEY, JSON.stringify(roster));
        io.set(OFFICIAL_KEY, JSON.stringify(official));
      }
      api.update((st) => {
        for (const id of drop) delete st.profiles[id];
        st.goals = st.goals.filter((g) => !drop.has(g.studentId));
        st.groups = st.groups.map((g) => ({
          ...g,
          groups: g.groups.map((x) => ({
            ...x,
            studentIds: x.studentIds.filter((s) => !drop.has(s)),
          })),
        }));
        return st;
      });
    },

    /* ----- small helpers every page uses ----- */
    isSaved: (slug) => cur().saved.includes(slug),
    toggleSaved(slug) {
      let on = false;
      api.update((st) => {
        on = !st.saved.includes(slug);
        st.saved = on ? [...st.saved, slug] : st.saved.filter((s) => s !== slug);
        if (on) st.events = logEvent(st.events, "save", slug);
        return st;
      });
      return on;
    },
    log(type, slug) {
      api.update((st) => {
        st.events = logEvent(st.events, type, slug);
        return st;
      });
    },

    /* ----- one-file backup of every local The Language Page store ----- */
    backup(now = new Date().toISOString()) {
      const site = {};
      if (storage)
        for (let i = 0; i < storage.length; i++) {
          const k = storage.key(i);
          if (k && k !== STATE_KEY && BACKUP_PREFIXES.some((p) => k.startsWith(p)))
            site[k] = storage.getItem(k);
        }
      return { format: BACKUP_FORMAT, version: 1, exported: now, strategies: state, site };
    },
    /** Check a backup before restoring: returns {ok, keys, error}. Only The Language Page keys are accepted. */
    inspectBackup(obj) {
      if (!obj || obj.format !== BACKUP_FORMAT || obj.version !== 1)
        return { ok: false, error: "format" };
      const keys = Object.keys(obj.site || {});
      if (
        keys.some(
          (k) => !BACKUP_PREFIXES.some((p) => k.startsWith(p)) || typeof obj.site[k] !== "string",
        )
      )
        return { ok: false, error: "keys" };
      const s = obj.strategies;
      if (!s || typeof s !== "object" || Array.isArray(s)) return { ok: false, error: "format" };
      if ((Number(s.schemaVersion) || 0) > SCHEMA_VERSION) return { ok: false, error: "newer" };
      if (keys.some((k) => json(obj.site[k], undefined) === undefined)) return { ok: false, error: "keys" };
      return { ok: true, keys, strategies: true };
    },
    restore(obj) {
      const check = api.inspectBackup(obj);
      if (!check.ok) return check;
      // All or nothing: inspectBackup has checked every part, so nothing is written from a bad file.
      for (const k of check.keys) io.set(k, obj.site[k]);
      state = migrate(obj.strategies);
      state.prefs.demo = false;
      demo = null;
      io.set(STATE_KEY, JSON.stringify(state));
      emit();
      return check;
    },
    /** Delete Strategy Studio data (and, when asked, the shared class roster and official results). */
    clearAll({ includeRoster = false } = {}) {
      state = emptyState();
      demo = null;
      try {
        storage?.removeItem(STATE_KEY);
        if (includeRoster) {
          storage?.removeItem(ROSTER_KEY);
          storage?.removeItem(OFFICIAL_KEY);
        }
      } catch {}
      memory.clear();
      emit();
    },
  };
  return api;
}
