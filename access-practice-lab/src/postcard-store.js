// Student-created postcards stay in this browser. Images are canvas-re-encoded before they reach IndexedDB.
const DB = "accessPracticeLab-postcards";
const STORE = "postcards";
const MAX_AGE = 30 * 864e5;
const MAX_ITEMS = 12;
const open = () => new Promise((resolve, reject) => {
  if (!globalThis.indexedDB) return reject(new Error("IndexedDB is unavailable."));
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
const tx = async (mode, run) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = run(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(result?.result); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
};
let pendingWrites = Promise.resolve();
const enqueueWrite = (fn) => {
  const run = pendingWrites.then(fn, fn);
  pendingWrites = run.then(() => undefined, () => undefined);
  return run;
};
export const flush = () => pendingWrites;
const purgeExpired = async (rows) => {
  const expired = rows.filter((r) => Date.now() - Date.parse(r.created) > MAX_AGE);
  for (const row of expired) await tx("readwrite", (s) => s.delete(row.id));
  return rows.filter((r) => !expired.includes(r));
};
const listRaw = async () => {
  try { return await purgeExpired((await tx("readonly", (s) => s.getAll())) || []); }
  catch { return []; }
};
const getRaw = async (id) => {
  try { return await tx("readonly", (s) => s.get(id)) || null; }
  catch { return null; }
};
export async function list() {
  await pendingWrites;
  return listRaw();
}
export function save({ blob, alt, place, keepForTeacher = false }) {
  return enqueueWrite(async () => {
    if (!(blob instanceof Blob) || blob.type !== "image/jpeg" || blob.size > 450_000) throw new Error("Postcard image is too large or not a JPEG.");
    const rows = (await listRaw()).sort((a, b) => a.created.localeCompare(b.created));
    for (const old of rows.slice(0, Math.max(0, rows.length - MAX_ITEMS + 1))) {
      try { await tx("readwrite", (s) => s.delete(old.id)); } catch { /* ignore */ }
    }
    const postcard = { id: crypto.randomUUID(), created: new Date().toISOString(), alt: String(alt || "").trim().slice(0, 300), place: String(place || "").trim().slice(0, 60), keepForTeacher: Boolean(keepForTeacher), blob };
    await tx("readwrite", (s) => s.put(postcard));
    return postcard.id;
  });
}
export async function get(id) {
  await pendingWrites;
  return getRaw(id);
}
export function remove(id) {
  return enqueueWrite(async () => {
    try { await tx("readwrite", (s) => s.delete(id)); return true; } catch { return false; }
  });
}
export function setTeacherShare(id, value) {
  return enqueueWrite(async () => {
    const row = await getRaw(id);
    if (!row) return false;
    row.keepForTeacher = Boolean(value);
    try { await tx("readwrite", (s) => s.put(row)); return true; } catch { return false; }
  });
}
const asDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});
export async function shared() {
  await pendingWrites;
  const rows = (await listRaw()).filter((r) => r.keepForTeacher).sort((a, b) => a.created.localeCompare(b.created)).slice(-6);
  return Promise.all(rows.map(async ({ id, created, alt, place, blob }) => ({ id, created, alt, place, image: await asDataUrl(blob) })));
}
export function clearAll() {
  return enqueueWrite(async () => {
    try { await tx("readwrite", (s) => s.clear()); return true; } catch { return false; }
  });
}
export function downloadUrl(blob) { return URL.createObjectURL(blob); }
