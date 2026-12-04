// Teacher-tools backup (assets/tt-kit/backup.js): every tool keeps its work in this browser, and each site
// (thelanguagepage.com, eduwonderlab.com) has its own storage. This exports the tools' saved work to one file and
// restores it, so work moves between devices and sites. Secrets (teacher keys, tokens) are never exported.
export const BACKUP_FORMAT = "teacher-tools-backup";
const REGISTRY_KEY = "ttkit:v1:registry";
/** Storage key prefixes the shipped tools write. A tool calls registerKeys() for anything it adds later. */
const BUILT_IN_PREFIXES = [
  "ttkit:",
  "nt-parent-contact-log-v1",
  "nt-contact-roster-v1",
  "neft_pb_",
  "neft.unitPlanBuilder",
  "nt_lpg_",
  "nfe_",
];
const SECRET = /(^|[._:-])(teacher[._-]?key|token|secret|password|api[._-]?key)/i;

const store = () => globalThis.localStorage;

export function registeredPrefixes() {
  let extra = [];
  try {
    extra = JSON.parse(store().getItem(REGISTRY_KEY) || "[]");
  } catch {
    extra = [];
  }
  return [
    ...new Set([
      ...BUILT_IN_PREFIXES,
      ...extra.filter((p) => typeof p === "string" && p.length > 2),
    ]),
  ];
}

/** Tools call this once with the key or key prefix they save under, so backups include it. */
export function registerKeys(...prefixes) {
  try {
    const next = [...new Set([...registeredPrefixes(), ...prefixes])].filter(
      (p) => !BUILT_IN_PREFIXES.includes(p),
    );
    store().setItem(REGISTRY_KEY, JSON.stringify(next));
  } catch {
    /* blocked storage: backups simply omit the extra keys */
  }
}

export const isBackupKey = (key, prefixes = registeredPrefixes()) =>
  !SECRET.test(key) && key !== REGISTRY_KEY && prefixes.some((p) => key.startsWith(p));

export function collectBackup() {
  const prefixes = registeredPrefixes();
  const data = {};
  const s = store();
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (k && isBackupKey(k, prefixes)) data[k] = s.getItem(k);
  }
  return {
    format: BACKUP_FORMAT,
    version: 1,
    savedAt: new Date().toISOString(),
    origin: location.origin,
    data,
  };
}

/** Validates a parsed backup file; returns { ok, keys, error }. Does not write anything. */
export function inspectBackup(obj) {
  if (!obj || obj.format !== BACKUP_FORMAT || typeof obj.data !== "object" || !obj.data) {
    return { ok: false, keys: [], error: "This file is not a Teacher Tools backup." };
  }
  const keys = Object.keys(obj.data).filter(
    (k) => typeof obj.data[k] === "string" && isBackupKey(k),
  );
  return keys.length
    ? { ok: true, keys }
    : { ok: false, keys: [], error: "The backup has no tool data in it." };
}

/** Writes the backup into storage. mode "replace" overwrites keys that exist; "keep" skips them. */
export function restoreBackup(obj, mode = "replace") {
  const info = inspectBackup(obj);
  if (!info.ok) return { ...info, written: 0 };
  let written = 0;
  for (const k of info.keys) {
    if (mode === "keep" && store().getItem(k) !== null) continue;
    try {
      store().setItem(k, obj.data[k]);
      written++;
    } catch {
      return { ok: false, keys: info.keys, written, error: "Browser storage is full or blocked." };
    }
  }
  return { ok: true, keys: info.keys, written };
}

export function downloadBackup() {
  const file = collectBackup();
  const blob = new Blob([JSON.stringify(file)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `teacher-tools-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return Object.keys(file.data).length;
}
