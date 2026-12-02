// Offline unit packs: the pure half. Cache names, what a manifest says a unit needs, sizes, storage headroom and
// the state of a saved pack. No DOM, no storage, no network (pack-client.js and the worker do those).
//
// A pack is one cache per unit and manifest version: "ewl-unit-<band>-<unit>-<manifest hash>". A pack counts as
// saved only when its cache holds the record entry, which the worker writes after every file has been checked
// against its size and SHA-256. A cache with no record is a partial download that can be resumed.
import { BASE } from "../util.js";

export const PACK_PREFIX = "ewl-unit-";
/** The last entry a finished pack gets. Without it the pack is partial, whatever else is in the cache. */
export const RECORD_PATH = `${BASE}/__unit-pack.json`;
/** Written when a download starts, removed when it finishes: lets a later visit offer "resume". */
export const PARTIAL_PATH = `${BASE}/__unit-pack-partial.json`;
/** Kept this long when a download was never finished or resumed. */
export const PARTIAL_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
/** A pack needs this much more free space than its size (the browser stores a copy while it verifies). */
export const HEADROOM = 1.25;

const BAND = /^\d-\d$/;
const UNIT = /^[a-z0-9][a-z0-9-]{0,63}$/;
const HASH = /^[0-9a-f]{16}$/;

export function packCacheName(band, unit, hash) {
  if (!BAND.test(band) || !UNIT.test(unit) || !HASH.test(hash))
    throw new Error("bad pack identity");
  return `${PACK_PREFIX}${band}-${unit}-${hash}`;
}

/** { band, unit, hash } from a cache name, or null when it is not a unit pack. */
export function parsePackName(name) {
  const m = /^ewl-unit-(\d-\d)-([a-z0-9][a-z0-9-]{0,63})-([0-9a-f]{16})$/.exec(String(name));
  return m ? { band: m[1], unit: m[2], hash: m[3] } : null;
}

/** Page-absolute URL for a manifest path ("content/x.json") or a code row ("src/a.js?v=1", "../shared/b.js"). */
export function manifestUrl(path) {
  return path.startsWith("../") ? path.slice(2) : `${BASE}/${path}`;
}

/** Lab routes (path only) the unit's saved data covers: overview, lessons, project, certificate, packet, activities. */
export function unitRoutes(unitId, unit) {
  const base = `${BASE}/units/${unitId}`;
  return [
    base,
    ...unit.lessons.map((l) => `${base}/${l}`),
    `${base}/task`,
    `${base}/certificate`,
    `${base}/packet`,
    ...unit.acts.map((a) => `${BASE}/${a}`),
  ];
}

/**
 * What saving one unit takes. `files` go into the unit's own cache; `code` (the app files the unit's pages run) go
 * into the worker's build cache, shared by every unit.
 * @returns {{band: string, unit: string, hash: string, name: string, files: object[], code: object[],
 *   dataBytes: number, codeBytes: number, routes: string[]}}
 */
export function unitPlan(manifest, unitId) {
  const unit = manifest.units[unitId];
  if (!unit) throw new Error(`unknown unit ${unitId}`);
  const files = unit.files.map((path) => {
    const [size, hash] = manifest.files[path];
    return { url: manifestUrl(path), path, size, hash };
  });
  const code = manifest.code.map(([path, size, hash]) => ({
    url: manifestUrl(path),
    path,
    size,
    hash,
  }));
  return {
    band: manifest.band,
    unit: unitId,
    hash: unit.hash,
    name: packCacheName(manifest.band, unitId, unit.hash),
    files,
    code,
    dataBytes: files.reduce((n, f) => n + f.size, 0),
    codeBytes: code.reduce((n, f) => n + f.size, 0),
    routes: unitRoutes(unitId, unit),
  };
}

/** "3.6 MB" / "820 KB": sizes shown to people. */
export function formatBytes(n) {
  const b = Math.max(0, Number(n) || 0);
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(b / 1024))} KB`;
}

/** Byte totals by kind for the size breakdown: unit text and data, practice activities, pictures, audio. */
export function sizeBreakdown(plan) {
  const out = { unit: 0, activities: 0, pictures: 0, audio: 0, shared: 0 };
  for (const f of plan.files) {
    if (f.path.startsWith("pictures/")) out.pictures += f.size;
    else if (f.path.startsWith("audio/")) out.audio += f.size;
    else if (/^content\/g[\w-]+\//.test(f.path)) out.activities += f.size;
    else if (f.path.startsWith("content/units/")) out.unit += f.size;
    else out.shared += f.size;
  }
  return out;
}

/**
 * Is there room? `quota` and `usage` come from navigator.storage.estimate(); with no estimate the answer is
 * "unknown" and the download is allowed to try (it stops with a clear message if the browser refuses).
 */
export function storageVerdict({ needed, quota, usage }) {
  if (!Number.isFinite(quota) || quota <= 0)
    return { ok: true, known: false, free: null, short: 0 };
  const free = Math.max(0, quota - (Number(usage) || 0));
  const want = Math.ceil(needed * HEADROOM);
  return { ok: free >= want, known: true, free, short: Math.max(0, want - free) };
}

/**
 * The state of one unit from the caches' records.
 * @param {{name: string, record: object|null, partial: object|null}[]} caches this unit's pack caches
 * @param {string} currentHash the manifest's hash for the unit
 * @returns {{status: "none"|"partial"|"ready"|"stale", record: object|null, partial: object|null}}
 */
export function packStatus(caches, currentHash) {
  const done = caches
    .filter((c) => c.record)
    .sort((a, b) => String(b.record.at).localeCompare(String(a.record.at)));
  const current = caches.find((c) => c.name.endsWith(`-${currentHash}`));
  const partial = current && !current.record ? current.partial || { files: 0 } : null;
  if (current?.record) return { status: "ready", record: current.record, partial: null };
  if (done.length) return { status: "stale", record: done[0].record, partial };
  if (partial) return { status: "partial", record: null, partial };
  return { status: "none", record: null, partial: null };
}

/** English / Spanish text for a failed download. `code` is what the worker or the page reports. */
export function errorText(code, detail = "") {
  const text = {
    quota: [
      "There is not enough free space on this device. Delete a saved unit or free up space, then try again.",
      "No hay suficiente espacio libre en este dispositivo. Borra una unidad guardada o libera espacio y vuelve a intentarlo.",
    ],
    network: [
      "The connection dropped. What was saved is kept. Reconnect and press Resume.",
      "Se perdió la conexión. Lo guardado se conserva. Vuelve a conectarte y toca Reanudar.",
    ],
    hash: [
      "A file did not match what this unit expects, so the download stopped. Nothing was marked as saved. Try again in a few minutes.",
      "Un archivo no coincidió con lo que esta unidad espera, así que la descarga se detuvo. No se marcó nada como guardado. Inténtalo de nuevo en unos minutos.",
    ],
    "no-worker": [
      "Offline downloads are not ready in this browser yet. Reload this page while online, then try again.",
      "Las descargas sin internet aún no están listas en este navegador. Vuelve a cargar la página con internet y prueba otra vez.",
    ],
    cancelled: [
      "Download stopped. What was saved is kept, and you can resume.",
      "Descarga detenida. Lo guardado se conserva y puedes reanudar.",
    ],
    other: [
      "The download could not finish. Check the connection and try again.",
      "La descarga no pudo terminar. Revisa la conexión e inténtalo de nuevo.",
    ],
  };
  const [en, es] = text[code] || text.other;
  return { en: detail ? `${en} (${detail})` : en, es };
}
