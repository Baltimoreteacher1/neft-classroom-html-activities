// Offline unit packs: the page half. Reads pack state straight from the Cache API, asks the worker to download or
// stop (sw-unit-packs.js), deletes packs, asks the browser for durable storage and reports free space.
// Nothing here is sent anywhere: a pack is a copy of this site's own files kept on this device.
import {
  PACK_PREFIX,
  PARTIAL_PATH,
  RECORD_PATH,
  errorText,
  packStatus,
  parsePackName,
  storageVerdict,
  unitPlan,
} from "./pack-core.js";

const MANIFESTS = {
  "3-5": () => import("./manifest-g3-5.js"),
  "6-8": () => import("./manifest-g6-8.js"),
};
export const PACK_BANDS = Object.keys(MANIFESTS);

const hasCaches = () => typeof caches !== "undefined";

/** The band's manifest ({ band, code, files, units }) or null when the band has no units or cannot load (offline, first visit). */
export async function loadManifest(band) {
  try {
    return MANIFESTS[band] ? (await MANIFESTS[band]()).default : null;
  } catch {
    return null;
  }
}

export const canDownload = () =>
  typeof navigator !== "undefined" && Boolean(navigator.serviceWorker?.controller) && hasCaches();

async function readJson(cache, path) {
  try {
    const hit = await cache.match(path);
    return hit ? await hit.json() : null;
  } catch {
    return null;
  }
}

/** Every unit-pack cache on this device: [{ name, band, unit, hash, record, partial }]. */
export async function listPackCaches() {
  if (!hasCaches()) return [];
  const out = [];
  for (const name of await caches.keys()) {
    const id = parsePackName(name);
    if (!id) continue;
    const cache = await caches.open(name);
    const record = await readJson(cache, RECORD_PATH);
    out.push({ name, ...id, record, partial: record ? null : await readJson(cache, PARTIAL_PATH) });
  }
  return out;
}

/** { status: "none"|"partial"|"ready"|"stale", record, partial } for one unit. */
export async function unitState(band, unit, currentHash) {
  const mine = (await listPackCaches()).filter((c) => c.band === band && c.unit === unit);
  return packStatus(mine, currentHash);
}

/** How many of the plan's files this device holds already, to say what a resume or update still needs. */
export async function savedFileCount(plan) {
  if (!hasCaches() || !(await caches.has(plan.name))) return 0;
  const cache = await caches.open(plan.name);
  let n = 0;
  for (const f of plan.files) {
    const hit = await cache.match(f.url);
    if (hit?.headers.get("x-pack-hash") === f.hash) n += 1;
  }
  return n;
}

/** Bytes of app files the unit's pages need that this device does not hold yet (they are shared by every unit). */
export async function codeBytesMissing(plan) {
  if (!hasCaches()) return plan.codeBytes;
  let missing = 0;
  for (const f of plan.code) if (!(await caches.match(f.url))) missing += f.size;
  return missing;
}

/** Delete every saved or partial copy of one unit. Returns the number of caches removed. */
export async function deleteUnit(band, unit) {
  let n = 0;
  for (const c of await listPackCaches())
    if (c.band === band && c.unit === unit && (await caches.delete(c.name))) n += 1;
  return n;
}

/** Ask the browser to keep this site's saved data when space runs low. Resolves true/false/null (unsupported). */
export async function requestPersistence() {
  try {
    if (!navigator.storage?.persist) return null;
    if (await navigator.storage.persisted?.()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

/** { quota, usage } in bytes, or null when the browser gives no estimate. */
export async function storageEstimate() {
  try {
    const e = await navigator.storage?.estimate?.();
    return e && Number.isFinite(e.quota) ? { quota: e.quota, usage: e.usage || 0 } : null;
  } catch {
    return null;
  }
}

export async function checkRoom(neededBytes) {
  const e = await storageEstimate();
  return storageVerdict({ needed: neededBytes, quota: e?.quota, usage: e?.usage });
}

/**
 * Save a unit. `onProgress({done, total, bytes, totalBytes})`. `signal` stops it (what was verified is kept).
 * Resolves with the pack record; rejects with an Error whose `code` is quota | network | hash | cancelled |
 * no-worker | other, and whose `text` is { en, es }.
 */
export function downloadUnit(plan, { onProgress = () => {}, signal } = {}) {
  const worker = navigator.serviceWorker?.controller;
  const fail = (code, detail) =>
    Object.assign(new Error(code), { code, text: errorText(code, detail) });
  if (!worker || !hasCaches()) return Promise.reject(fail("no-worker"));
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const stop = () => worker.postMessage({ type: "unit-pack-cancel", name: plan.name });
    signal?.addEventListener("abort", stop, { once: true });
    channel.port1.onmessage = ({ data }) => {
      if (data?.type === "pack-progress") onProgress(data);
      else if (data?.type === "pack-done") resolve(data.record);
      else if (data?.type === "pack-error")
        reject(fail(data.code, data.code === "other" ? data.message : ""));
    };
    worker.postMessage(
      {
        type: "unit-pack-download",
        name: plan.name,
        band: plan.band,
        unit: plan.unit,
        hash: plan.hash,
        files: plan.files.map(({ url, size, hash }) => ({ url, size, hash })),
        code: plan.code.map(({ url, size, hash }) => ({ url, size, hash })),
        routes: plan.routes,
      },
      [channel.port2],
    );
  });
}

export { PACK_PREFIX, unitPlan };
