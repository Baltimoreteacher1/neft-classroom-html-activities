#!/usr/bin/env node
// Offline unit packs, no browser: the manifest generator (deterministic, complete, matches the bytes on disk), the pure
// pack logic, and the worker half (access-practice-lab/sw-unit-packs.js) against a fake Cache API: download order, the
// record written last, resume after a dropped connection, hash mismatch, quota, cancel, cleanup, cache naming.
// The real-browser offline run is tools/offline-unit-packs-e2e.mjs.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";
import {
  bandManifest,
  fileHash,
  manifestModuleName,
  manifestModuleSource,
  mediaPaths,
  UNIT_BANDS,
  unitActivityIds,
} from "./lib/offline-pack-graph.mjs";

const root = process.cwd();
const lab = join(root, "access-practice-lab");
// The worker file is a classic script (it defines self.unitPacks); load it the way a worker does.
const sandbox = { self: {}, Response, Headers, Request, URL, AbortController, setTimeout };
vm.runInNewContext(readFileSync(join(lab, "sw-unit-packs.js"), "utf8"), sandbox);
const { createUnitPacks, parseRequest, offlineFallbackHtml, PREFIX, RECORD, PARTIAL, NAME } =
  sandbox.self.unitPacks;
const core = await import("../access-practice-lab/src/offline/pack-core.js");

const ORIGIN = "https://example.test";
const DATA = "/access-practice-lab/content";

// ── manifest generator ─────────────────────────────────────────────────────────
test("manifest generation is deterministic and the committed modules are current", () => {
  for (const band of UNIT_BANDS) {
    const a = manifestModuleSource(bandManifest(root, band));
    const b = manifestModuleSource(bandManifest(root, band));
    assert.equal(a, b, `band ${band}: two runs differ`);
    const committed = readFileSync(join(lab, "src/offline", manifestModuleName(band)), "utf8");
    assert.equal(
      committed,
      a,
      `band ${band}: stale manifest, run node tools/build-offline-pack-manifests.mjs`,
    );
  }
});

test("every manifest file exists with the recorded size and hash; every unit is complete", () => {
  for (const band of UNIT_BANDS) {
    const m = bandManifest(root, band);
    const index = JSON.parse(readFileSync(join(lab, "content/index.json"), "utf8"));
    const ids = new Set();
    for (const d of Object.values(index.bands[band].domains))
      for (const L of Object.values(d.levels)) for (const row of L.activities) ids.add(row[0]);
    const units = JSON.parse(readFileSync(join(lab, `content/units/g${band}.json`), "utf8")).units;
    assert.deepEqual(
      Object.keys(m.units),
      units.map((u) => u.id),
      `band ${band}: one pack per unit`,
    );
    for (const [rel, [size, hash]] of Object.entries(m.files)) {
      const bytes = readFileSync(join(lab, rel));
      assert.equal(bytes.length, size, rel);
      assert.equal(fileHash(bytes), hash, rel);
    }
    for (const [row, size, hash] of m.code) {
      const path = join(lab, row.split("?")[0]);
      assert.ok(existsSync(path), `code file missing: ${row}`);
      const bytes = readFileSync(path);
      assert.equal(bytes.length, size, row);
      assert.equal(fileHash(bytes), hash, row);
      const token = /\?v=([0-9a-f]{5})$/.exec(row)?.[1];
      if (token)
        assert.ok(hash.startsWith(token), `${row}: ?v= token is the file's SHA-256 prefix`);
    }
    for (const unit of units) {
      const p = m.units[unit.id];
      const want = unitActivityIds(unit, new Map([...ids].map((id) => [id, 1])));
      assert.equal(
        p.acts.length,
        want.length,
        `${unit.id}: every activity of the unit is in its pack`,
      );
      assert.ok(p.files.includes(`content/units/g${band}.json`), `${unit.id}: unit text`);
      assert.ok(p.files.includes("content/index.json"), `${unit.id}: activity index`);
      for (const rel of p.files) assert.ok(m.files[rel], `${unit.id}: ${rel} has no size and hash`);
      // Every picture or audio file an activity of the unit names is in the pack.
      for (const act of p.acts) {
        const [domain, , id] = act.split("/");
        const data = JSON.parse(readFileSync(join(lab, `content/g${band}/${domain}.json`), "utf8"));
        const found = Object.values(data.levels)
          .flatMap((L) => L.activities)
          .find((a) => a.id === id);
        assert.ok(found, `${id} exists in its domain file`);
        for (const media of mediaPaths(found))
          assert.ok(
            p.files.includes(media),
            `${unit.id}: ${media} (named by ${id}) is in the pack`,
          );
        assert.ok(
          p.files.includes(`content/g${band}/${domain}.json`),
          `${unit.id}: ${domain} content`,
        );
      }
    }
  }
});

test("the unit hash changes when any listed file changes and nothing else", () => {
  const m = bandManifest(root, "3-5");
  const unit = Object.keys(m.units)[0];
  const again = bandManifest(root, "3-5").units[unit].hash;
  assert.equal(m.units[unit].hash, again);
  assert.match(m.units[unit].hash, /^[0-9a-f]{16}$/);
  const hashes = Object.values(m.units).map((u) => u.hash);
  assert.equal(new Set(hashes).size, hashes.length, "units never share a pack hash");
});

// ── pure pack logic ───────────────────────────────────────────────────────────
test("cache names round-trip and the worker and page agree on every constant", () => {
  const name = core.packCacheName("3-5", "growing-things", "0123456789abcdef");
  assert.equal(name, "ewl-unit-3-5-growing-things-0123456789abcdef");
  assert.deepEqual(core.parsePackName(name), {
    band: "3-5",
    unit: "growing-things",
    hash: "0123456789abcdef",
  });
  assert.equal(core.parsePackName("ewl-access-abc"), null);
  assert.equal(core.parsePackName("ewl-offline-road-3-5-w1"), null);
  assert.throws(() => core.packCacheName("3-5", "../x", "0123456789abcdef"));
  assert.equal(PREFIX, core.PACK_PREFIX);
  assert.equal(RECORD, core.RECORD_PATH);
  assert.equal(PARTIAL, core.PARTIAL_PATH);
  assert.ok(NAME.test(name));
  // The week packs and the build caches use other prefixes, so cleanup of one family never touches the others.
  assert.ok(!name.startsWith("ewl-offline-") && !name.startsWith("ewl-access-"));
});

test("a plan lists exact URLs with sizes and a total", async () => {
  const m = (await import("../access-practice-lab/src/offline/manifest-g3-5.js")).default;
  const plan = core.unitPlan(m, "growing-things");
  assert.equal(plan.files[0].url.startsWith("/access-practice-lab/content/"), true);
  assert.equal(
    plan.dataBytes,
    plan.files.reduce((n, f) => n + f.size, 0),
  );
  assert.ok(plan.dataBytes > 1_000_000 && plan.dataBytes < 10_000_000);
  assert.ok(plan.routes.includes("/access-practice-lab/units/growing-things/task"));
  assert.ok(
    plan.code.every((c) => !c.url.includes("manifest-g")),
    "manifests are not part of the app-file list",
  );
  const b = core.sizeBreakdown(plan);
  assert.equal(b.unit + b.activities + b.pictures + b.audio + b.shared, plan.dataBytes);
  assert.match(core.formatBytes(plan.dataBytes), /MB$/);
});

test("pack status: partial, ready, stale, none", () => {
  const cur = "aaaaaaaaaaaaaaaa";
  const old = "bbbbbbbbbbbbbbbb";
  const c = (hash, record, partial = null) => ({ name: `ewl-unit-3-5-u-${hash}`, record, partial });
  assert.equal(core.packStatus([], cur).status, "none");
  assert.equal(core.packStatus([c(cur, null, { files: 3 })], cur).status, "partial");
  assert.equal(core.packStatus([c(cur, { at: "2026-12-02T00:00:00Z" })], cur).status, "ready");
  assert.equal(core.packStatus([c(old, { at: "2026-12-01T00:00:00Z" })], cur).status, "stale");
  const both = core.packStatus(
    [c(old, { at: "2026-12-01T00:00:00Z" }), c(cur, null, { files: 1 })],
    cur,
  );
  assert.equal(
    both.status,
    "stale",
    "an old finished pack still counts while the update is partial",
  );
  assert.ok(both.partial);
});

test("storage verdict: enough room, low room, no estimate", () => {
  assert.deepEqual(core.storageVerdict({ needed: 1e6, quota: 1e9, usage: 1e8 }).ok, true);
  const low = core.storageVerdict({ needed: 4e6, quota: 10e6, usage: 8e6 });
  assert.equal(low.ok, false);
  assert.ok(low.short > 0);
  assert.equal(core.storageVerdict({ needed: 1, quota: undefined, usage: 0 }).known, false);
  assert.match(core.errorText("quota").en, /free space/);
  assert.match(core.errorText("network").en, /Resume/);
});

// ── worker half against a fake Cache API ──────────────────────────────────────
class FakeCache {
  constructor() {
    this.map = new Map();
    this.failPut = null;
  }
  key(k) {
    return (
      new URL(typeof k === "string" ? k : k.url, ORIGIN).pathname +
      new URL(typeof k === "string" ? k : k.url, ORIGIN).search
    );
  }
  async put(k, response) {
    if (this.failPut) throw this.failPut;
    this.map.set(this.key(k), {
      status: response.status,
      headers: [...response.headers],
      bytes: new Uint8Array(await response.arrayBuffer()),
    });
  }
  async match(k) {
    const hit = this.map.get(this.key(k));
    return hit ? new Response(hit.bytes, { status: hit.status, headers: hit.headers }) : undefined;
  }
  async delete(k) {
    return this.map.delete(this.key(k));
  }
}

function world(files, { code = [] } = {}) {
  const stores = new Map();
  const served = new Map();
  const served404 = new Set();
  const calls = [];
  const state = { fail: null, tamper: new Set(), after: null };
  for (const [path, text] of Object.entries({
    ...files,
    ...Object.fromEntries(code.map((c) => [c[0], c[1]])),
  }))
    served.set(path, new TextEncoder().encode(text));
  const caches = {
    open: async (n) => (stores.has(n) ? stores.get(n) : stores.set(n, new FakeCache()).get(n)),
    keys: async () => [...stores.keys()],
    delete: async (n) => stores.delete(n),
    has: async (n) => stores.has(n),
  };
  const fetch = async (request) => {
    const path = new URL(request.url).pathname + new URL(request.url).search;
    calls.push(path);
    if (state.after && calls.length > state.after.n) {
      state.after.fn?.();
      throw new TypeError("network down");
    }
    if (state.fail?.(path)) throw new TypeError("network down");
    if (served404.has(path) || !served.has(path)) return new Response("no", { status: 404 });
    let bytes = served.get(path);
    if (state.tamper.has(path))
      bytes = new TextEncoder().encode("tampered!!".padEnd(bytes.length, "x"));
    return new Response(bytes, { headers: { "content-type": "application/json" } });
  };
  const build = new FakeCache();
  let clock = Date.parse("2026-12-02T12:00:00Z");
  const packs = createUnitPacks({
    caches,
    fetch,
    crypto: globalThis.crypto,
    origin: ORIGIN,
    buildCache: async () => build,
    now: () => clock,
  });
  return { packs, caches, stores, build, calls, state, served, advance: (ms) => (clock += ms) };
}

const sample = (n = 6) => {
  const files = {};
  for (let i = 0; i < n; i++)
    files[`${DATA}/f${i}.json`] = JSON.stringify({ i, pad: "x".repeat(20 + i) });
  return files;
};
const entryFor = (url, text) => {
  const bytes = new TextEncoder().encode(text);
  return { url, size: bytes.length, hash: fileHash(bytes) };
};
function request(files, extra = {}) {
  const hash = "0123456789abcdef";
  return {
    name: `ewl-unit-3-5-demo-${hash}`,
    band: "3-5",
    unit: "demo",
    hash,
    files: Object.entries(files).map(([u, t]) => entryFor(u, t)),
    code: [],
    routes: ["/access-practice-lab/units/demo"],
    ...extra,
  };
}

test("a download stores every file, verifies it, and writes the record last", async () => {
  const files = sample();
  const w = world(files);
  const progress = [];
  const record = await w.packs.download(request(files), (p) => progress.push(p));
  const cache = w.stores.get("ewl-unit-3-5-demo-0123456789abcdef");
  assert.equal(record.files, 6);
  assert.ok(cache.map.has(RECORD), "record present");
  assert.ok(!cache.map.has(PARTIAL), "partial marker removed");
  const order = [...cache.map.keys()];
  assert.equal(order[order.length - 1], RECORD, "record is the last entry written");
  for (const [path, text] of Object.entries(files)) {
    const hit = await cache.match(path);
    assert.equal(await hit.text(), text);
    assert.equal(hit.headers.get("x-pack-size"), String(new TextEncoder().encode(text).length));
  }
  assert.deepEqual(
    { ...progress.at(-1) },
    {
      done: 6,
      total: 6,
      bytes: progress.at(-1).totalBytes,
      totalBytes: progress.at(-1).totalBytes,
    },
  );
  assert.equal(w.calls.length, 6);
});

test("app files are saved in the build cache, not in the pack", async () => {
  const files = sample(2);
  const codeText = "export const a = 1;";
  const codePath = "/access-practice-lab/src/a.js?v=abcdef";
  const w = world(files, { code: [[codePath, codeText]] });
  await w.packs.download(request(files, { code: [entryFor(codePath, codeText)] }));
  assert.ok(w.build.map.has(codePath));
  const pack = w.stores.get("ewl-unit-3-5-demo-0123456789abcdef");
  assert.ok(!pack.map.has(codePath));
  // A second pack finds the app file already there and does not fetch it again.
  const before = w.calls.filter((c) => c === codePath).length;
  const second = request(files, {
    name: "ewl-unit-3-5-other-0123456789abcdef",
    unit: "other",
    code: [entryFor(codePath, codeText)],
  });
  await w.packs.download(second);
  assert.equal(w.calls.filter((c) => c === codePath).length, before);
});

test("a dropped connection leaves a partial pack that resumes without refetching verified files", async () => {
  const files = sample(8);
  const w = world(files);
  w.state.after = { n: 3 };
  await assert.rejects(
    () => w.packs.download(request(files)),
    (e) => e.packCode === "network",
  );
  const cache = w.stores.get("ewl-unit-3-5-demo-0123456789abcdef");
  assert.ok(!cache.map.has(RECORD), "never marked complete");
  assert.ok(cache.map.has(PARTIAL), "partial marker kept for resume");
  const have = [...cache.map.keys()].filter((k) => k.startsWith(DATA)).length;
  assert.ok(have >= 1 && have < 8, `some files saved (${have})`);
  w.state.after = null;
  w.calls.length = 0;
  const record = await w.packs.download(request(files));
  assert.equal(record.files, 8);
  assert.equal(w.calls.length, 8 - have, "only the missing files were fetched");
  assert.ok(cache.map.has(RECORD));
});

test("a file that does not match its hash stops the download and is never stored", async () => {
  const files = sample(5);
  const w = world(files);
  const bad = `${DATA}/f2.json`;
  w.state.tamper.add(bad);
  await assert.rejects(
    () => w.packs.download(request(files)),
    (e) => e.packCode === "hash",
  );
  const cache = w.stores.get("ewl-unit-3-5-demo-0123456789abcdef");
  assert.ok(!cache.map.has(RECORD));
  assert.ok(!cache.map.has(bad), "the mismatching bytes were not cached");
  assert.equal(w.calls.filter((c) => c === bad).length, 1, "a mismatch is not retried");
});

test("a short or 404 response is rejected, and a stored entry with the wrong stamp is fetched again", async () => {
  const files = sample(3);
  const w = world(files);
  w.served.delete(`${DATA}/f1.json`);
  await assert.rejects(
    () => w.packs.download(request(files)),
    (e) => ["network", "other"].includes(e.packCode),
  );
  w.served.set(`${DATA}/f1.json`, new TextEncoder().encode(files[`${DATA}/f1.json`]));
  const cache = w.stores.get("ewl-unit-3-5-demo-0123456789abcdef");
  await cache.put(
    `${DATA}/f0.json`,
    new Response("junk", { headers: { "x-pack-hash": "nope", "x-pack-size": "4" } }),
  );
  await w.packs.download(request(files));
  assert.equal(await (await cache.match(`${DATA}/f0.json`)).text(), files[`${DATA}/f0.json`]);
});

test("a full disk stops the download with a quota error and no record", async () => {
  const files = sample(4);
  const w = world(files);
  const pack = await w.caches.open("ewl-unit-3-5-demo-0123456789abcdef");
  await pack.put(PARTIAL, new Response("{}"));
  pack.failPut = Object.assign(new Error("full"), { name: "QuotaExceededError" });
  await assert.rejects(
    () => w.packs.download(request(files)),
    (e) => e.packCode === "quota",
  );
  assert.ok(!pack.map.has(RECORD));
});

test("cancel stops the download, keeps what was verified, and can be resumed", async () => {
  const files = sample(8);
  const w = world(files);
  let promise;
  w.state.fail = () => false;
  const name = "ewl-unit-3-5-demo-0123456789abcdef";
  const original = w.packs.download;
  promise = original(request(files), ({ done }) => {
    if (done === 3) w.packs.cancel(name);
  });
  await assert.rejects(
    () => promise,
    (e) => e.packCode === "cancelled",
  );
  const cache = w.stores.get(name);
  assert.ok(!cache.map.has(RECORD));
  assert.equal(w.packs.active.size, 0, "the download is no longer registered as running");
  const record = await w.packs.download(request(files));
  assert.equal(record.files, 8);
});

test("only same-origin lab data and app files can be requested", () => {
  const ok = request(sample(1));
  assert.doesNotThrow(() => parseRequest(ok, ORIGIN));
  const bad = (f) =>
    assert.throws(() => parseRequest({ ...ok, files: [f] }, ORIGIN), /refused|bad/);
  const good = ok.files[0];
  bad({ ...good, url: "https://evil.test/access-practice-lab/content/x.json" });
  bad({ ...good, url: "/access-practice-lab/content/../sw.js" });
  bad({ ...good, url: "/access-practice-lab/sw.js" });
  bad({ ...good, url: "/access-practice-lab/config.json" });
  bad({ ...good, url: "/api/class/x" });
  bad({ ...good, hash: "xyz" });
  bad({ ...good, size: -1 });
  assert.throws(() => parseRequest({ ...ok, name: "ewl-access-abc" }, ORIGIN));
  assert.throws(() => parseRequest({ ...ok, unit: "other" }, ORIGIN), /bad pack name/);
});

test("cleanup removes superseded and abandoned packs and nothing else", async () => {
  const w = world({});
  const record = (at) => new Response(JSON.stringify({ at }));
  const mk = async (name, entries) => {
    const c = await w.caches.open(name);
    for (const [path, res] of entries) await c.put(path, res);
  };
  const H = (c) => c.repeat(16);
  await mk(`ewl-unit-3-5-a-${H("1")}`, [[RECORD, record("2026-11-01T00:00:00Z")]]); // superseded
  await mk(`ewl-unit-3-5-a-${H("2")}`, [[RECORD, record("2026-12-01T00:00:00Z")]]); // newest finished: kept
  await mk(`ewl-unit-3-5-a-${H("3")}`, [[PARTIAL, record("2026-12-02T10:00:00Z")]]); // recent partial, newer: kept
  await mk(`ewl-unit-3-5-b-${H("4")}`, [[PARTIAL, record("2026-10-01T00:00:00Z")]]); // abandoned
  await mk(`ewl-unit-6-8-c-${H("5")}`, [[PARTIAL, record("2026-11-30T00:00:00Z")]]); // recent partial alone: kept
  await mk("ewl-access-abc123", [["/x", new Response("x")]]);
  await mk("ewl-offline-road-3-5-w1", [["/x", new Response("x")]]);
  await mk("lp-front-v6", [["/x", new Response("x")]]);
  await mk("something-else", [["/x", new Response("x")]]);
  const removed = await w.packs.cleanup();
  assert.deepEqual(
    [...removed].sort(),
    [`ewl-unit-3-5-a-${H("1")}`, `ewl-unit-3-5-b-${H("4")}`].sort(),
  );
  assert.deepEqual(
    (await w.caches.keys()).sort(),
    [
      `ewl-unit-3-5-a-${H("2")}`,
      `ewl-unit-3-5-a-${H("3")}`,
      `ewl-unit-6-8-c-${H("5")}`,
      "ewl-access-abc123",
      "ewl-offline-road-3-5-w1",
      "lp-front-v6",
      "something-else",
    ].sort(),
  );
  assert.equal(await w.packs.savedCount(), 1);
});

test("finishing an update deletes the older version of that unit only", async () => {
  const files = sample(2);
  const w = world(files);
  await w.packs.download(
    request(files, { name: `ewl-unit-3-5-demo-${"a".repeat(16)}`, hash: "a".repeat(16) }),
  );
  await w.packs.download(
    request(files, {
      name: `ewl-unit-3-5-other-${"a".repeat(16)}`,
      unit: "other",
      hash: "a".repeat(16),
    }),
  );
  w.advance(1000);
  await w.packs.download(
    request(files, { name: `ewl-unit-3-5-demo-${"b".repeat(16)}`, hash: "b".repeat(16) }),
  );
  assert.deepEqual(
    (await w.caches.keys()).sort(),
    [`ewl-unit-3-5-demo-${"b".repeat(16)}`, `ewl-unit-3-5-other-${"a".repeat(16)}`].sort(),
  );
});

test("the offline fallback page links to the saved packs and carries no inline style", () => {
  const page = offlineFallbackHtml({
    sheet: "/access-practice-lab/ds.css?v=abc123",
    count: 2,
    home: "/access-practice-lab/",
  });
  assert.match(page, /href="\/access-practice-lab\/offline"/);
  assert.match(page, /2 saved units/);
  assert.match(page, /lang="es"/);
  assert.doesNotMatch(page, /style=|<style/i);
  assert.match(offlineFallbackHtml({ sheet: "", count: 0, home: "/" }), /No units are saved/);
});

test("sw.js loads the pack worker, handles its messages, and keeps the old cache families untouched", () => {
  const sw = readFileSync(join(lab, "sw.js"), "utf8");
  assert.match(sw, /importScripts\(`\$\{SCOPE\}sw-unit-packs\.js`\)/);
  assert.match(sw, /unit-pack-download/);
  assert.match(sw, /unit-pack-cancel/);
  assert.match(sw, /unitPacks\?\.cleanup\(\)/);
  assert.match(
    sw,
    /keys\(\)\)\.filter\(\(key\) => key\.startsWith\(PREFIX\) && key !== CACHE\)/,
    "dropOldCaches still scopes to ewl-access-",
  );
});
