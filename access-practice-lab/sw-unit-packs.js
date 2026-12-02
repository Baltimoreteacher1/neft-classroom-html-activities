/* ACCESS Practice Lab: offline unit packs, the worker half. Loaded by sw.js with importScripts.
 *
 * A page sends {type: "unit-pack-download", name, band, unit, hash, files, code, routes} and a MessagePort.
 *   - files go into their own cache, `name` ("ewl-unit-<band>-<unit>-<hash>"). Each is fetched past the HTTP cache,
 *     checked against the manifest's byte size and SHA-256, and only then stored (with its hash on the entry).
 *   - code (the app files the unit's pages run) goes into the worker's build cache, checked the same way.
 *   - the record entry is written LAST. A cache without it is a partial pack: a later message with the same name
 *     skips every file that is already stored and verified (resume).
 *   - a network error is retried twice; a size or hash mismatch stops the download (the manifest and the server
 *     disagree); a full disk stops it with "quota"; a cancel stops it. Anything stopped keeps what was verified.
 * Everything the page can ask for is limited to same-origin lab data files and app files; nothing else is fetched.
 * Names, record paths and limits mirror src/offline/pack-core.js (tools/offline-unit-packs.test.mjs pins that).
 * Dual-mode: a classic script in the worker (defines self.createUnitPacks), a CommonJS module under test.
 */
(function (root) {
  const SCOPE = "/access-practice-lab/";
  const PREFIX = "ewl-unit-";
  const NAME = /^ewl-unit-(\d-\d)-([a-z0-9][a-z0-9-]{0,63})-([0-9a-f]{16})$/;
  const RECORD = `${SCOPE}__unit-pack.json`;
  const PARTIAL = `${SCOPE}__unit-pack-partial.json`;
  const PARTIAL_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
  const MAX_FILES = 600;
  const WORKERS = 4;
  const RETRIES = 2;
  const DATA_PATH = /^\/access-practice-lab\/(?:content|pictures|audio)\/[\w./-]+$/;
  const CODE_PATH =
    /^(?:\/access-practice-lab\/(?:src\/[\w./-]+\.js|js\/[\w-]+\.[0-9a-f]{12}\.js|[\w.-]+\.css)|\/shared\/[\w./-]+\.m?js|\/assets\/lib\/[\w.-]+\.js)$/;
  const HEX = /^[0-9a-f]{32}$/;

  const json = (value) =>
    new Response(JSON.stringify(value), { headers: { "content-type": "application/json" } });

  function failure(code, detail) {
    const error = new Error(detail || code);
    error.packCode = code;
    return error;
  }

  const isQuota = (error) =>
    error && (error.name === "QuotaExceededError" || /quota/i.test(String(error.message)));

  /** Validate one requested entry. Returns a clean { url, size, hash } or throws. */
  function entryOf(raw, allowed, origin) {
    let url;
    try {
      url = new URL(String(raw?.url), origin);
    } catch {
      throw failure("other", "bad url");
    }
    const path = url.pathname;
    if (
      url.origin !== origin ||
      url.search.replace(/^\?v=[0-9a-f]{6}$/, "") ||
      path.includes("..") ||
      !allowed.test(path) ||
      !Number.isInteger(raw.size) ||
      raw.size < 0 ||
      !HEX.test(String(raw.hash))
    )
      throw failure("other", `refused ${path}`);
    return { url: url.pathname + url.search, size: raw.size, hash: raw.hash };
  }

  /** Pure: validate a download request. */
  function parseRequest(data, origin) {
    const m = NAME.exec(String(data?.name));
    if (!m || m[1] !== data.band || m[2] !== data.unit || m[3] !== data.hash)
      throw failure("other", "bad pack name");
    const files = Array.isArray(data.files) ? data.files : [];
    const code = Array.isArray(data.code) ? data.code : [];
    if (!files.length || files.length + code.length > MAX_FILES)
      throw failure("other", "bad file list");
    return {
      name: data.name,
      band: m[1],
      unit: m[2],
      hash: m[3],
      files: files.map((f) => entryOf(f, DATA_PATH, origin)),
      code: code.map((f) => entryOf(f, CODE_PATH, origin)),
      routes: (Array.isArray(data.routes) ? data.routes : [])
        .map(String)
        .filter((r) => r.startsWith(SCOPE) && !r.includes("..") && r.length < 200)
        .slice(0, MAX_FILES),
    };
  }

  function createUnitPacks({ caches, fetch, crypto, origin, buildCache, now = () => Date.now() }) {
    const active = new Map();

    async function sha(bytes) {
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      let hex = "";
      for (const b of digest) hex += b.toString(16).padStart(2, "0");
      return hex.slice(0, 32);
    }

    /** Fetch past the HTTP cache and check size + hash. Network errors retry; a mismatch does not. */
    async function fetchVerified(entry, signal) {
      let last;
      for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
        if (signal.aborted) throw failure("cancelled");
        let response;
        try {
          response = await fetch(new Request(new URL(entry.url, origin).href, { cache: "reload", signal }));
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const bytes = await response.clone().arrayBuffer();
          if (bytes.byteLength !== entry.size || (await sha(bytes)) !== entry.hash)
            throw failure("hash", entry.url);
          return { response, size: bytes.byteLength };
        } catch (error) {
          if (signal.aborted) throw failure("cancelled");
          if (error.packCode) throw error;
          last = error;
          await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        }
      }
      throw failure("network", String(last?.message || last));
    }

    const stamp = (response, entry) => {
      const headers = new Headers(response.headers);
      headers.set("x-pack-hash", entry.hash);
      headers.set("x-pack-size", String(entry.size));
      return new Response(response.body, { status: 200, headers });
    };

    async function isStored(cache, entry) {
      const hit = await cache.match(entry.url);
      return Boolean(
        hit &&
        hit.headers.get("x-pack-hash") === entry.hash &&
        hit.headers.get("x-pack-size") === String(entry.size),
      );
    }

    /** Build-cache copies carry no stamp: an entry counts when its bytes hash right. */
    async function codeStored(cache, entry) {
      const hit = await cache.match(entry.url);
      if (!hit) return false;
      try {
        const bytes = await hit.arrayBuffer();
        return bytes.byteLength === entry.size && (await sha(bytes)) === entry.hash;
      } catch {
        return false;
      }
    }

    async function put(cache, entry, response) {
      try {
        await cache.put(entry.url, response);
      } catch (error) {
        throw failure(isQuota(error) ? "quota" : "other", String(error?.message || error));
      }
    }

    /**
     * Save one unit. Resolves with the record; rejects with an Error whose packCode is
     * "quota" | "network" | "hash" | "cancelled" | "other". `report({done, total, bytes, totalBytes})` as items land.
     */
    async function download(data, report = () => {}) {
      const req = parseRequest(data, origin);
      if (active.has(req.name)) throw failure("other", "already downloading");
      const controller = new AbortController();
      active.set(req.name, controller);
      try {
        const pack = await caches.open(req.name);
        const build = await buildCache();
        const total = req.files.length + req.code.length;
        const totalBytes = [...req.files, ...req.code].reduce((n, f) => n + f.size, 0);
        let done = 0;
        let bytes = 0;
        if (!(await pack.match(PARTIAL)))
          await put(
            pack,
            { url: PARTIAL },
            json({ at: new Date(now()).toISOString(), total, band: req.band, unit: req.unit }),
          );
        const tick = (size) => {
          done += 1;
          bytes += size;
          report({ done, total, bytes, totalBytes });
        };
        report({ done, total, bytes, totalBytes });
        const queue = [
          ...req.code.map((entry) => ({ entry, cache: build, code: true })),
          ...req.files.map((entry) => ({ entry, cache: pack, code: false })),
        ];
        let failed = null;
        const run = async () => {
          while (queue.length && !failed) {
            const job = queue.shift();
            try {
              const have = job.code
                ? await codeStored(job.cache, job.entry)
                : await isStored(job.cache, job.entry);
              if (!have) {
                const { response } = await fetchVerified(job.entry, controller.signal);
                await put(job.cache, job.entry, job.code ? response : stamp(response, job.entry));
              }
              tick(job.entry.size);
            } catch (error) {
              failed = failed || error;
              controller.abort();
            }
          }
        };
        await Promise.all(Array.from({ length: WORKERS }, run));
        if (failed) throw failed;
        // Everything is stored and verified. The record goes in last; only then is the pack "saved".
        const record = {
          schema: 1,
          band: req.band,
          unit: req.unit,
          hash: req.hash,
          files: req.files.length,
          bytes: req.files.reduce((n, f) => n + f.size, 0),
          codeBytes: req.code.reduce((n, f) => n + f.size, 0),
          routes: req.routes,
          at: new Date(now()).toISOString(),
        };
        await put(pack, { url: RECORD }, json(record));
        await pack.delete(PARTIAL);
        // A newer version of this unit replaces the older caches (only now that the new one is complete).
        for (const key of await caches.keys()) {
          const m = NAME.exec(key);
          if (m && m[1] === req.band && m[2] === req.unit && key !== req.name)
            await caches.delete(key);
        }
        return record;
      } finally {
        active.delete(req.name);
      }
    }

    function cancel(name) {
      const controller = active.get(String(name));
      if (controller) controller.abort();
      return Boolean(controller);
    }

    async function readJson(cache, path) {
      try {
        const hit = await cache.match(path);
        return hit ? await hit.json() : null;
      } catch {
        return null;
      }
    }

    /**
     * On activate: per unit, keep the newest finished pack and any newer, recent partial; delete the rest.
     * Touches only "ewl-unit-" caches. Returns the deleted names.
     */
    async function cleanup() {
      const groups = new Map();
      for (const key of await caches.keys()) {
        const m = NAME.exec(key);
        if (!m) continue;
        const cache = await caches.open(key);
        const record = await readJson(cache, RECORD);
        const partial = record ? null : await readJson(cache, PARTIAL);
        const id = `${m[1]}/${m[2]}`;
        if (!groups.has(id)) groups.set(id, []);
        groups.get(id).push({ key, record, partial });
      }
      const removed = [];
      for (const list of groups.values()) {
        const finished = list
          .filter((c) => c.record)
          .sort((a, b) => String(b.record.at).localeCompare(String(a.record.at)));
        const newest = finished[0]?.record.at || "";
        for (const c of list) {
          const keep = c.record
            ? c === finished[0]
            : c.partial &&
              now() - Date.parse(c.partial.at) < PARTIAL_MAX_AGE_MS &&
              String(c.partial.at) > newest;
          if (!keep) {
            await caches.delete(c.key);
            removed.push(c.key);
          }
        }
      }
      return removed;
    }

    /** How many units are saved on this device (for the offline fallback page). */
    async function savedCount() {
      let n = 0;
      for (const key of await caches.keys()) {
        if (!NAME.test(key)) continue;
        if (await readJson(await caches.open(key), RECORD)) n += 1;
      }
      return n;
    }

    return { download, cancel, cleanup, savedCount, active };
  }

  /** The page shown when a navigation outside the app shell fails with no network. Bilingual; no inline styles. */
  function offlineFallbackHtml({ sheet, count, home }) {
    const packs = `${SCOPE}offline`;
    const saved =
      count > 0
        ? `<p>You have ${count} saved ${count === 1 ? "unit" : "units"} on this device.</p><p lang="es">Tienes ${count} ${count === 1 ? "unidad guardada" : "unidades guardadas"} en este dispositivo.</p>`
        : `<p>No units are saved on this device yet. Save one while you are online.</p><p lang="es">Aún no hay unidades guardadas en este dispositivo. Guarda una cuando tengas internet.</p>`;
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>You are offline</title>${sheet ? `<link rel="stylesheet" href="${sheet}">` : ""}</head><body><main class="panel"><h1>You are offline</h1><p lang="es">Estás sin internet.</p><p>This page is not saved on this device.</p><p lang="es">Esta página no está guardada en este dispositivo.</p>${saved}<p><a class="btn btn-primary" href="${packs}">My offline packs / Mis paquetes sin internet</a></p><p><a class="btn" href="${home}">Lab home / Inicio del laboratorio</a></p></main></body></html>`;
  }

  const api = { createUnitPacks, parseRequest, offlineFallbackHtml, PREFIX, RECORD, PARTIAL, NAME };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.unitPacks = api;
})(typeof self !== "undefined" ? self : globalThis);
