#!/usr/bin/env node
// The lab's offline worker (access-practice-lab/sw.js) and its caching contract: what is served from where, what is
// never touched, that offline navigation lands on the shell, and that the precache list matches the shell's own
// hashed URLs. The worker is a classic script, so it is loaded in a vm sandbox with a small fake of the Cache API.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";

const lab = new URL("../access-practice-lab/", import.meta.url);
const swSource = readFileSync(new URL("sw.js", lab), "utf8");
const ORIGIN = "https://eduwonderlab.com";

class FakeCache {
  constructor() {
    this.map = new Map();
  }
  async put(key, response) {
    this.map.set(typeof key === "string" ? new URL(key, ORIGIN).href : key.url, response);
  }
  async match(key) {
    const hit = this.map.get(typeof key === "string" ? new URL(key, ORIGIN).href : key.url);
    return hit?.clone();
  }
}
function load({ online = true, responses = {} } = {}) {
  const stores = new Map();
  const fetched = [];
  class ServiceWorkerRequest extends Request {
    constructor(input, init) {
      super(typeof input === "string" ? new URL(input, ORIGIN) : input, init);
    }
  }
  const sandbox = {
    URL,
    Request: ServiceWorkerRequest,
    Response,
    Headers,
    Promise,
    setTimeout,
    module: { exports: {} },
    self: { location: { origin: ORIGIN } },
    caches: {
      open: async (name) =>
        stores.has(name) ? stores.get(name) : stores.set(name, new FakeCache()).get(name),
      match: async (key) => {
        for (const cache of stores.values()) {
          const hit = await cache.match(key);
          if (hit) return hit;
        }
      },
      keys: async () => [...stores.keys()],
      delete: async (name) => stores.delete(name),
    },
    fetch: async (request) => {
      const url = typeof request === "string" ? request : request.url;
      fetched.push(url);
      if (!online) throw new TypeError("offline");
      const spec = responses[new URL(url).pathname] ?? { body: "ok" };
      return new Response(spec.body, { status: spec.status ?? 200, headers: spec.headers ?? {} });
    },
  };
  vm.runInNewContext(swSource, sandbox);
  return { sw: sandbox.module.exports, stores, fetched, sandbox };
}
const req = (path, init = {}) => new Request(new URL(path, ORIGIN), init);
const nav = (path) => {
  const r = req(path);
  Object.defineProperty(r, "mode", { value: "navigate" });
  return r;
};
const kind = (sw, request) => sw.route(request, new URL(request.url), ORIGIN);

test("routing: what the worker serves, and what it never touches", () => {
  const { sw } = load();
  const S = "/access-practice-lab";
  assert.equal(kind(sw, nav(`${S}/`)), "shell");
  assert.equal(kind(sw, nav(`${S}/Speaking/B/some-activity`)), "shell");
  assert.equal(kind(sw, nav(`${S}/printables/packet.html`)), "network");
  assert.equal(kind(sw, nav(`${S}/family-tour/?grades=3-5`)), "network");
  assert.equal(kind(sw, nav(`${S}/family-tour`)), "network");
  assert.equal(kind(sw, nav(`${S}/arcade/`)), "network");
  assert.equal(kind(sw, nav(`${S}/arcade`)), "network");
  assert.equal(kind(sw, nav(`${S}/videos/`)), "network");
  assert.equal(kind(sw, nav(`${S}/videos`)), "network");
  assert.equal(kind(sw, nav(`${S}/living-evidence/`)), "network");
  assert.equal(kind(sw, nav(`${S}/living-evidence`)), "network");
  assert.equal(kind(sw, nav(`${S}/living-evidence/index.html`)), "network");
  // WorldQuest is its own page: answered as the shell, its HTML would be saved over the lab's (2026-12-16).
  assert.equal(kind(sw, nav(`${S}/future-language/worldquest/`)), "network");
  assert.equal(kind(sw, nav(`${S}/future-language/worldquest/?mission=x`)), "network");
  assert.equal(kind(sw, nav(`${S}/future-language`)), "shell");
  assert.equal(kind(sw, nav("/lessons/1-1/")), "network");
  assert.equal(kind(sw, req(`${S}/src/main.js?v=abc123abc123`)), "immutable");
  assert.equal(kind(sw, req(`${S}/styles.css?v=abc123abc123`)), "immutable");
  assert.equal(kind(sw, req(`${S}/src/main.js`)), "fresh");
  // Bundled chunks (tools/bundle-access-js.mjs) are content-addressed by file name, with no ?v token.
  assert.equal(kind(sw, req(`${S}/js/boot.0123456789ab.js`)), "immutable");
  assert.equal(kind(sw, req(`${S}/js/common-activity.abcdef012345.js`)), "immutable");
  assert.equal(
    kind(sw, req(`${S}/js/boot.js`)),
    "fresh",
    "an un-hashed chunk name is not content-addressed",
  );
  assert.equal(
    kind(sw, req(`${S}/js/boot.0123456789a.js`)),
    "fresh",
    "a hash shorter than 12 hex is not accepted",
  );
  assert.equal(
    kind(sw, req(`${S}/js/manifest-g3-5.js`)),
    "fresh",
    "pack manifests are network-first, not immutable",
  );
  assert.equal(kind(sw, req(`${S}/js/bundle.json`)), "fresh");
  assert.equal(kind(sw, req(`${S}/content/index.json`)), "fresh");
  assert.equal(kind(sw, req(`${S}/pictures/x.svg`)), "fresh");
  assert.equal(kind(sw, req("/assets/mobile-access.css")), "fresh");
  // The shell's own <script src="/assets/nt-chrome.js"> (footer and Find pill): kept offline by the generator. The usage
  // beacon it loads next stays on the network, and so does anything the generator does not list.
  assert.equal(kind(sw, req("/assets/nt-chrome.js")), "fresh");
  assert.equal(kind(sw, req("/assets/nt-usage.js")), "network");
  assert.equal(kind(sw, req("/shared/activity-tools/level.js")), "fresh");
  assert.equal(kind(sw, req("/lp/assets/luma/entry.js")), "network");
  // Shared modules the lab imports from outside its folder are kept for offline use: without them an activity page
  // renders its error panel once the browser's 4-hour copy has lapsed (measured: Listening imports class-platform/client.js).
  for (const url of [
    "/shared/class-platform/client.js",
    "/shared/class-platform/book-merge.js",
    "/shared/class-platform/social.js",
    "/shared/qr/qr-code.mjs",
    "/family-app/home-link.js",
  ])
    assert.equal(kind(sw, req(url)), "fresh", url);
  assert.equal(
    kind(sw, req(`${S}/config.json?cb=1`)),
    "network",
    "the build stamp must never be served stale",
  );
  assert.equal(kind(sw, req(`${S}/sw.js`)), "network");
  assert.equal(kind(sw, req("/api/progress")), "network");
  assert.equal(kind(sw, req(`${S}/content/index.json`, { method: "POST" })), "network");
  assert.equal(
    kind(sw, req(`${S}/pictures/x.svg`, { headers: { range: "bytes=0-9" } })),
    "network",
  );
  assert.equal(kind(sw, req("https://example.com/access-practice-lab/src/main.js?v=1")), "network");
});

test("an HTML navigation is saved as the shell and served from it when the network is gone", async () => {
  const html = {
    body: "<!doctype html>shell",
    headers: { "content-type": "text/html; charset=utf-8" },
  };
  const first = load({ responses: { "/access-practice-lab/": html } });
  const online = await first.sw.shellResponse(nav("/access-practice-lab/"));
  assert.match(await online.text(), /shell/);
  await new Promise((r) => setImmediate(r));
  const offline = load({ online: false });
  for (const [name, cache] of first.stores)
    (await offline.caches?.open?.(name)) ?? offline.stores.set(name, cache);
  const reply = await offline.sw.shellResponse(nav("/access-practice-lab/Writing/A/some-id"));
  assert.match(await reply.text(), /shell/, "offline deep link falls back to the saved shell");
});

test("a first visit with no network fails honestly instead of inventing a page", async () => {
  const { sw } = load({ online: false });
  await assert.rejects(sw.shellResponse(nav("/access-practice-lab/")), /offline/);
});

test("versioned files are served from the saved copy without asking the network again", async () => {
  const { sw, fetched } = load({
    responses: { "/access-practice-lab/src/a.js": { body: "export {}" } },
  });
  const request = () => req("/access-practice-lab/src/a.js?v=0123456789ab");
  assert.equal(await (await sw.immutableResponse(request())).text(), "export {}");
  await new Promise((r) => setImmediate(r));
  const before = fetched.length;
  assert.equal(await (await sw.immutableResponse(request())).text(), "export {}");
  assert.equal(fetched.length, before, "second request must not reach the network");
});

test("fresh files prefer the network and fall back to the saved copy on failure or a server error", async () => {
  const url = "/access-practice-lab/content/index.json";
  const a = load({ responses: { [url]: { body: "v1" } } });
  assert.equal(await (await a.sw.freshResponse(req(url))).text(), "v1");
  await new Promise((r) => setImmediate(r));
  a.sandbox.fetch = async () => new Response("boom", { status: 503 });
  assert.equal(
    await (await a.sw.freshResponse(req(url))).text(),
    "v1",
    "a 503 must not replace a good copy",
  );
  a.sandbox.fetch = async () => {
    throw new TypeError("offline");
  };
  assert.equal(await (await a.sw.freshResponse(req(url))).text(), "v1");
});

test("old caches go, but the previous build stays for tabs opened before a deploy", async () => {
  const { sw, stores, sandbox } = load();
  for (const n of ["ewl-access-old1", "ewl-access-old2", "ewl-access-old3", "unrelated-cache"])
    await sandbox.caches.open(n);
  await sw.dropOldCaches();
  const names = [...stores.keys()];
  assert.ok(names.includes("unrelated-cache"), "caches that are not the lab's are never deleted");
  assert.ok(names.includes("ewl-access-old3"), "the newest previous build is kept");
  assert.ok(!names.includes("ewl-access-old1") && !names.includes("ewl-access-old2"));
});

const parseList = (text) => JSON.parse(text.replace(/,\s*\]/, "]"));

test("the critical cache contains only first-route assets and the background set completes offline coverage", () => {
  const index = readFileSync(new URL("index.html", lab), "utf8");
  const core = parseList(swSource.match(/const PRECACHE_CORE = (\[[\s\S]*?\]);/)[1]);
  const more = parseList(swSource.match(/const PRECACHE_MORE = (\[[\s\S]*?\]);/)[1]);
  const sheets = [
    ...index.matchAll(/href="(\/access-practice-lab\/[\w.-]+\.css\?v=[0-9a-f]{5})"/g),
  ].map((m) => m[1]);
  const map = JSON.parse(index.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  const shell = new JSDOM(index).window.document;
  const criticalSheets = [
    ...shell.querySelectorAll('link[rel="stylesheet"][data-lab-critical]'),
  ].map((link) => link.getAttribute("href"));
  // The shell announces its modules from one early inline script (S: the entry chain, H: the home view's own modules, by name through the import map,
  // tools/sync-access-shell.mjs); both lists are installed in the critical cache.
  const announced = index.match(/var S=(\[[^\]]*\]),H=(\[[^\]]*\])/);
  assert.ok(announced, "the shell has its early module announcement");
  const criticalModules = [
    ...[...JSON.parse(announced[1]), ...JSON.parse(announced[2])].map((name) =>
      name.startsWith("/") ? name : map[`/access-practice-lab/src/${name}`],
    ),
    ...[...shell.querySelectorAll('script[type="module"][src]')].map((node) =>
      node.getAttribute("src"),
    ),
  ];
  // speech.js is on the entry chain and imports the read-aloud clip player: without these the lab cannot boot offline.
  const requiredExternalModules = [
    "/shared/class-platform/contract.js",
    "/assets/tts/clip-player.js",
    "/assets/tts/clip-index.js",
    "/assets/tts/tts-key.js",
  ];
  assert.ok(
    requiredExternalModules.every((url) => core.includes(url)),
    "shared modules needed during startup remain available offline",
  );
  // A required external the shell already preloads (shared/ modules on the entry chain) is one cache entry, not two.
  assert.deepEqual(
    [...core].sort(),
    [
      ...criticalSheets,
      ...criticalModules,
      ...requiredExternalModules.filter((url) => !criticalModules.includes(url)),
    ].sort(),
  );
  assert.ok(
    core.length < sheets.length + Object.keys(map).length / 2,
    "critical install is materially smaller than the full lab",
  );
  assert.equal(
    core.some((url) => url.includes("/views/games.js")),
    false,
    "secondary views stay off the critical path",
  );
  for (const url of sheets.filter((item) => !criticalSheets.includes(item)))
    assert.ok(more.includes(url), `${url}: background stylesheet`);
  for (const url of Object.values(map).filter((item) => !criticalModules.includes(item)))
    assert.ok(more.includes(url), `${url}: background module`);
  assert.equal(
    core.some((url) => more.includes(url)),
    false,
    "critical and background assets do not overlap",
  );
  assert.ok(more.includes("/access-practice-lab/content/index.json"));
  assert.ok(more.some((u) => /\/pictures\/.+\.svg$/.test(u)));
  assert.match(swSource, /const BUILD_HASH = "[0-9a-f]{12}"/);
  assert.match(index, /<link rel="manifest" href="\/access-practice-lab\/manifest\.json"/);
});

test("install fetches only critical assets; the explicit idle warm-up fetches secondary routes", async () => {
  const { sw, fetched } = load({
    responses: {
      "/access-practice-lab/app-shell": {
        body: "<!doctype html>shell",
        headers: { "content-type": "text/html" },
      },
    },
  });
  await sw.precache();
  assert.equal(
    fetched.some((url) => url.includes("/views/games.js")),
    false,
  );
  const criticalCount = fetched.length;
  await sw.warmOffline();
  assert.ok(fetched.length > criticalCount);
  assert.ok(
    fetched.some((url) => url.includes("/views/games.js")),
    "secondary game route warms for later offline use",
  );
});

// The warm-up is ~1,800 files. It runs on a message the page sends on EVERY load, so what it does the second time is
// what a visitor pays on every page view.
const OUTSIDE_LIST = [
  ...swSource.match(/const OUTSIDE_MODULES = \[([\s\S]*?)\];/)[1].matchAll(/"(\/[^"]+)"/g),
].map((m) => m[1]);
const warmUrls = () => parseList(swSource.match(/const PRECACHE_MORE = (\[[\s\S]*?\]);/)[1]);
const labFetches = (fetched) =>
  fetched.filter((url) => !OUTSIDE_LIST.includes(new URL(url).pathname));

test("a second warm-up in the same build downloads no lab file again", async () => {
  const { sw, fetched } = load();
  await sw.warmOffline();
  const first = fetched.length;
  assert.equal(labFetches(fetched).length, warmUrls().length, "the first warm-up saves everything");
  await sw.warmOffline();
  assert.deepEqual(labFetches(fetched.slice(first)), []);
  assert.equal(
    fetched.length - first,
    OUTSIDE_LIST.length,
    "shared modules outside the build hash are still revalidated",
  );
});

test("overlapping warm-up messages share one download", async () => {
  const { sw, fetched } = load();
  await Promise.all([sw.warmOffline(), sw.warmOffline(), sw.warmOffline()]);
  assert.equal(labFetches(fetched).length, warmUrls().length);
});

test("a warm-up that missed a file retries only that file next time", async () => {
  const url = "/access-practice-lab/content/index.json";
  const responses = { [url]: { body: "no", status: 503 } };
  const { sw, fetched } = load({ responses });
  await sw.warmOffline();
  const first = fetched.length;
  delete responses[url];
  await sw.warmOffline();
  assert.deepEqual(
    labFetches(fetched.slice(first)).map((u) => new URL(u).pathname),
    [url],
  );
});

test("after a deploy, content-addressed files are copied from the previous build, not downloaded", async () => {
  const { sw, fetched, sandbox } = load();
  const addressed = warmUrls().filter((u) => /\.(js|css)\?v=/.test(u));
  assert.ok(addressed.length > 100, "the fixture has hashed files to copy");
  const previous = await sandbox.caches.open("ewl-access-previous");
  for (const url of addressed) await previous.put(url, new Response("same bytes"));
  await sw.warmOffline();
  assert.equal(fetched.filter((u) => /\.(js|css)\?v=/.test(u)).length, 0);
  assert.equal(labFetches(fetched).length, warmUrls().length - addressed.length);
});

test("the warm-up stays out of the page's way: few requests at once, revalidated not re-downloaded", async () => {
  const { sw, sandbox } = load();
  let active = 0;
  let peak = 0;
  const modes = new Set();
  sandbox.fetch = async (request) => {
    active += 1;
    peak = Math.max(peak, active);
    modes.add(request.cache);
    await new Promise((r) => setImmediate(r));
    active -= 1;
    return new Response("ok");
  };
  await sw.warmOffline();
  assert.ok(peak <= 3, `peak concurrency ${peak}`);
  assert.equal(modes.has("reload"), false, "the browser's own copy is never thrown away");
});

test("a device asking to save data gets no background download", async () => {
  const { sw, fetched, sandbox } = load();
  sandbox.self.navigator = { connection: { saveData: true } };
  await sw.warmOffline();
  assert.equal(fetched.length, 0);
});

test("the manifest is installable: scope, start URL, and real icon files", async () => {
  const { existsSync } = await import("node:fs");
  const m = JSON.parse(readFileSync(new URL("manifest.json", lab), "utf8"));
  assert.equal(m.scope, "/access-practice-lab/");
  assert.ok(m.start_url.startsWith(m.scope));
  assert.ok(
    m.icons.some((i) => i.sizes === "192x192") && m.icons.some((i) => i.sizes === "512x512"),
  );
  for (const icon of m.icons)
    assert.ok(existsSync(new URL(icon.src.replace("/access-practice-lab/", ""), lab)), icon.src);
});

test("the Pages Function serves student skill illustrations as files, not the app shell", async () => {
  const { onRequest } = await import("../functions/access-practice-lab/[[path]].js");
  const asked = [];
  const env = {
    ASSETS: {
      fetch: async (req) => {
        asked.push(new URL(req.url ?? req).pathname);
        return new Response("img", { headers: { "content-type": "image/avif" } });
      },
    },
  };
  const res = await onRequest({
    request: new Request(`${ORIGIN}/access-practice-lab/pictures/atlas/practice-skills.avif`),
    env,
  });
  assert.equal(res.headers.get("content-type"), "image/avif");
  assert.deepEqual(asked, ["/access-practice-lab/pictures/atlas/practice-skills.avif"]);
});

test("the Pages Function serves .webp images as files, not the app shell", async () => {
  const { onRequest } = await import("../functions/access-practice-lab/[[path]].js");
  const asked = [];
  const env = {
    ASSETS: {
      fetch: async (req) => {
        asked.push(new URL(req.url ?? req).pathname);
        return new Response("img", { headers: { "content-type": "image/webp" } });
      },
    },
  };
  const res = await onRequest({
    request: new Request(`${ORIGIN}/access-practice-lab/masterworks/hokusai-wave.webp`),
    env,
  });
  assert.equal(res.headers.get("content-type"), "image/webp");
  assert.deepEqual(asked, ["/access-practice-lab/masterworks/hokusai-wave.webp"]);
});

test("the Pages Function marks only hashed .js/.css whose bytes match the hash as immutable", async () => {
  const { onRequest } = await import("../functions/access-practice-lab/[[path]].js");
  const env = {
    ASSETS: {
      fetch: async () =>
        new Response("x", { headers: { "cache-control": "public, max-age=0, must-revalidate" } }),
    },
  };
  const call = async (path) =>
    (await onRequest({ request: new Request(`${ORIGIN}${path}`), env })).headers.get(
      "cache-control",
    );
  // "2d711642b726" is the first 12 hex of SHA-256("x"), the body every call here receives. The shell writes 5 hex
  // (tools/sync-access-shell.mjs); 6-, 7-, 8- and 12-hex URLs from older shells and offline caches still verify.
  assert.match(await call("/access-practice-lab/src/main.js?v=2d711"), /immutable/);
  assert.match(await call("/access-practice-lab/src/main.js?v=2d7116"), /immutable/);
  assert.match(await call("/access-practice-lab/src/main.js?v=2d71164"), /immutable/);
  assert.match(await call("/access-practice-lab/src/main.js?v=2d711642"), /immutable/);
  // Bundled chunks carry the hash in the file name; the same check decides immutable vs no-store.
  assert.match(await call("/access-practice-lab/js/boot.2d711642b726.js"), /immutable/);
  assert.equal(
    await call("/access-practice-lab/js/boot.0123456789ab.js"),
    "no-store",
    "a chunk whose bytes do not match its name must never be pinned for a year",
  );
  assert.equal(
    await call("/access-practice-lab/js/boot.js"),
    "public, max-age=0, must-revalidate",
    "an un-hashed chunk name keeps the Pages default",
  );
  assert.equal(await call("/access-practice-lab/src/main.js?v=012345"), "no-store");
  assert.equal(await call("/access-practice-lab/src/main.js?v=01234567"), "no-store");
  assert.notEqual(
    await call("/access-practice-lab/src/main.js?v=2d71"),
    "public, max-age=31536000, immutable",
    "a version shorter than 5 hex is not content-addressed",
  );
  assert.match(await call("/access-practice-lab/src/main.js?v=2d711642b726"), /immutable/);
  assert.match(await call("/access-practice-lab/styles.css?v=2d711642b726"), /max-age=31536000/);
  assert.equal(
    await call("/access-practice-lab/styles.css?v=0123456789ab"),
    "no-store",
    "bytes that do not match the hash (an old build mid-deploy) must never be pinned for a year",
  );
  assert.equal(
    await call("/access-practice-lab/src/main.js"),
    "public, max-age=0, must-revalidate",
  );
  assert.equal(
    await call("/access-practice-lab/content/index.json?v=1"),
    "public, max-age=0, must-revalidate",
  );
  assert.equal(
    await call("/access-practice-lab/Speaking/A/x"),
    "no-store",
    "the shell is never cached",
  );
  const missing = { ASSETS: { fetch: async () => new Response("no", { status: 404 }) } };
  const res = await onRequest({
    request: new Request(`${ORIGIN}/access-practice-lab/src/gone.js?v=1`),
    env: missing,
  });
  assert.notEqual(
    res.headers.get("cache-control"),
    "public, max-age=31536000, immutable",
    "a 404 is never cached for a year",
  );
});
