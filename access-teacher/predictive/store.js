// Storage for the Predictive Intelligence workspace. Real mode READS the Teacher Hub's existing stores (the
// roster and the typed official results) and writes official results back to that same store only through a
// confirmed CSV import. The workspace's own settings (targets, finding decisions, learning plans, forecast
// snapshots) live in a separate key per mode, so synthetic demonstration state can never mix with real data.

export const KEYS = Object.freeze({
  roster: "accessTeacher:v1:roster", // owned by /access-teacher/evidence.js
  official: "accessTeacher:v1:officialResults", // owned by /access-teacher/evidence.js
  imports: "accessTeacher:v1:predictive:imports",
  interim: "accessTeacher:v1:predictive:interim", // MODEL results, several per year, owned by this studio
  audit: "accessTeacher:v1:predictive:audit",
  mode: "accessTeacher:v1:predictive:mode",
  real: "accessTeacher:v1:predictive:real",
  demo: "accessTeacher:v1:predictive:demo",
  classData: "accessTeacher:v1:predictive:classdata:real",
  classDataDemo: "accessTeacher:v1:predictive:classdata:demo",
  sources: "accessTeacher:v1:predictive:sources", // the Data sources library: { real: [...], demo: [...] | null }
});

export const SESSION_ONLY_KEY = "accessTeacher:v1:predictive:sessiononly";
/** Keys the backup and the delete-everything control cover: the Studio's own stores plus the hub's two score stores. */
export const BACKUP_KEYS = Object.freeze([
  KEYS.roster,
  KEYS.official,
  KEYS.imports,
  KEYS.interim,
  KEYS.audit,
  KEYS.real,
  KEYS.demo,
  KEYS.classData,
  KEYS.classDataDemo,
  KEYS.sources,
  // The MSTAR Predictions & Planning Lab keeps its academic evidence, plans and observations in the same
  // browser store, so the backup and the delete-everything control cover them too.
  "accessTeacher:v1:mstar:academic:real",
  "accessTeacher:v1:mstar:academic:demo",
  "accessTeacher:v1:mstar:plans:real",
  "accessTeacher:v1:mstar:plans:demo",
  "accessTeacher:v1:mstar:observations:real",
  "accessTeacher:v1:mstar:observations:demo",
]);

const local = () => {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
};
const session = () => {
  try {
    return globalThis.sessionStorage || null;
  } catch {
    return null;
  }
};

/** Session-only workspace: changes are written to this tab's session storage and vanish when it closes. */
export function isSessionOnly() {
  try {
    return local()?.getItem(SESSION_ONLY_KEY) === "1";
  } catch {
    return false;
  }
}
export function setSessionOnly(on) {
  try {
    if (on) local()?.setItem(SESSION_ONLY_KEY, "1");
    else local()?.removeItem(SESSION_ONLY_KEY);
    if (!on) for (const k of BACKUP_KEYS) session()?.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

/** Reads prefer this session's copy (copy-on-write), then the device's saved copy. */
export function read(key, fallback) {
  try {
    const raw = (isSessionOnly() && session()?.getItem(key)) || local()?.getItem(key);
    return JSON.parse(raw || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function write(key, value) {
  try {
    (isSessionOnly() ? session() : local())?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Remove every Studio and score store from this device and this session. Returns the number of keys cleared. */
export function clearAllLocalData() {
  let n = 0;
  for (const k of BACKUP_KEYS) {
    try {
      if (local()?.getItem(k) != null) n++;
      local()?.removeItem(k);
      session()?.removeItem(k);
    } catch {
      /* storage blocked: nothing to clear there */
    }
  }
  return n;
}

/** A backup of everything the Studio shows, as one object. It contains student data: handle it as such. */
export const makeBackup = () => ({
  kind: "wida-data-studio-backup",
  schema: 1,
  exportedAt: new Date().toISOString(),
  keys: Object.fromEntries(BACKUP_KEYS.map((k) => [k, read(k, null)]).filter(([, v]) => v != null)),
});

/** Check a parsed backup before anything is written. Returns a list of problems; empty means safe to restore. */
export function backupProblems(b) {
  if (!b || typeof b !== "object" || b.kind !== "wida-data-studio-backup") return ["This is not a Data Studio backup file."];
  if (b.schema !== 1) return [`Backup format ${b.schema} is not supported by this version.`];
  if (!b.keys || typeof b.keys !== "object") return ["The backup has no data."];
  const bad = Object.keys(b.keys).filter((k) => !BACKUP_KEYS.includes(k));
  if (bad.length) return [`The backup contains ${bad.length} unknown item(s), so it was not restored.`];
  if (JSON.stringify(b).length > 8_000_000) return ["The backup is larger than this browser can safely store."];
  return [];
}
export function restoreBackup(b) {
  const problems = backupProblems(b);
  if (problems.length) return { ok: false, problems };
  for (const [k, v] of Object.entries(b.keys)) if (!write(k, v)) return { ok: false, problems: ["This browser could not save the backup (storage may be full)."] };
  return { ok: true, restored: Object.keys(b.keys).length };
}

/** Same id rule the Teacher Hub uses for older roster rows without one. */
export const rosterId = (s) => s.id || `${s.section || "Unsorted"}|${s.alias}|${s.band}`;

/** Prefix for official results imported for a student who is not on the roster. */
export const IMPORT_PREFIX = "import|";

/**
 * Workspace students from the hub's roster and official-results map. Students with official results but no
 * roster row (imported history) are included and named from their import id.
 */
export function studentsFromStores(roster = [], official = {}, interim = {}) {
  const out = [];
  const seen = new Set();
  for (const s of Array.isArray(roster) ? roster : []) {
    if (!s || !s.alias) continue;
    const id = rosterId(s);
    seen.add(id);
    out.push({
      id,
      name: String(s.alias),
      section: s.section || "Unsorted",
      official: Array.isArray(official[id]) ? official[id] : [],
      interim: Array.isArray(interim[id]) ? interim[id] : [],
      entries: Array.isArray(s.ledger?.entries) ? s.ledger.entries : [],
      records: s.records || {},
      onRoster: true,
    });
  }
  const extra = new Set(
    [...Object.keys(official || {}), ...Object.keys(interim || {})].filter((id) => !seen.has(id)),
  );
  for (const id of extra) {
    const list = Array.isArray(official?.[id]) ? official[id] : [];
    const more = Array.isArray(interim?.[id]) ? interim[id] : [];
    if (!list.length && !more.length) continue;
    out.push({
      id,
      name: id.startsWith(IMPORT_PREFIX) ? id.slice(IMPORT_PREFIX.length) : id,
      section: "Imported history",
      official: list,
      interim: more,
      entries: [],
      records: {},
      onRoster: false,
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export const loadRealStudents = () =>
  studentsFromStores(read(KEYS.roster, []), read(KEYS.official, {}), read(KEYS.interim, {}));

/** Both score stores, for the record writers in records.js. */
export const loadStores = () => ({ official: read(KEYS.official, {}), interim: read(KEYS.interim, {}) });
export const saveStores = (stores) =>
  write(KEYS.official, stores.official) && write(KEYS.interim, stores.interim);

/**
 * Local audit log of imports, edits, deletions and exports: what happened, when and how many records, never
 * score values or names. Capped at 500 events.
 */
export function audit(action, detail = {}) {
  const log = read(KEYS.audit, []);
  log.push({ at: new Date().toISOString(), action, ...detail });
  write(KEYS.audit, log.slice(-500));
}

const EMPTY_STATE = () => ({
  targets: {},
  findings: {},
  plans: {},
  snapshots: {},
  scenarios: null,
  goals: {},
  groups: {},
  notes: {},
});

/** Workspace state for a mode ("real" | "demo"); never shared between the two. */
export function loadState(mode) {
  return { ...EMPTY_STATE(), ...read(mode === "demo" ? KEYS.demo : KEYS.real, {}) };
}
export const saveState = (mode, state) => write(mode === "demo" ? KEYS.demo : KEYS.real, state);
