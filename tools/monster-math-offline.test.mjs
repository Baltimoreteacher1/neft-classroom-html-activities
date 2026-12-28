// Monster Math must open again with no network after one visit, and must not call anyone else's server.
// The host answers ./index.html with a 308, and a browser refuses to serve a redirected response to a
// page load, so the worker may never rely on that entry.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const DIR = new URL("../curriculum/monster-math-academy/", import.meta.url);
const ORIGIN = "https://eduwonderlab.com";
const BASE = `${ORIGIN}/curriculum/monster-math-academy/`;
const read = (path) => readFileSync(new URL(path, DIR), "utf8");
const page = read("index.html");
const built = [...page.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
assert.ok(built.length >= 2, "index.html should load a built script and stylesheet");

let online = true;
const store = new Map();
const key = (input) => new URL(typeof input === "string" ? input : input.url, BASE).href;
function respond(url) {
  const redirected = url.endsWith(".html");
  const body = url === BASE || url.endsWith("/index.html") ? page : url;
  const response = { ok: true, type: "basic", redirected, headers: {}, clone: () => response };
  response.text = response.blob = async () => body;
  return response;
}
const fetch = async (input) => {
  if (!online) throw new TypeError("offline");
  return respond(key(input));
};
const cache = {
  add: async (url) => store.set(key(url), await fetch(url)),
  addAll: async (urls) => Promise.all(urls.map((url) => cache.add(url))),
  put: async (request, response) => store.set(key(request), response),
  match: async (request) => store.get(key(request)),
};
const caches = {
  open: async () => cache,
  match: (request) => cache.match(request),
  keys: async () => [],
  delete: async () => true,
};
const handlers = {};
const self = {
  addEventListener: (name, handler) => (handlers[name] = handler),
  skipWaiting: async () => {},
  clients: { claim: async () => {} },
  location: new URL(BASE),
};
vm.runInNewContext(read("sw.js"), { self, caches, fetch, URL, Response, console });

let waiting;
handlers.install({ waitUntil: (promise) => (waiting = promise) });
await waiting;
online = false;

const offline = (path, mode) => {
  let answer;
  handlers.fetch({
    request: { method: "GET", mode, url: new URL(path, BASE).href },
    respondWith: (promise) => (answer = promise),
  });
  return answer;
};
const shell = await offline("./", "navigate");
assert.ok(shell && !shell.redirected, "offline reload is answered with a redirected page");
assert.equal(await shell.text(), page, "offline reload is not the game page");
for (const asset of built) {
  const hit = await offline(asset, "no-cors").catch(() => null);
  assert.ok(hit, `${asset} is missing offline after one visit`);
}

assert.equal(
  (await cache.match("./offline.html")).redirected,
  false,
  "the offline page is stored redirected",
);

const styles = built.filter((asset) => asset.endsWith(".css"));
for (const sheet of styles)
  assert.doesNotMatch(
    read(sheet),
    /fonts\.(googleapis|gstatic)\.com/,
    "the game calls Google Fonts",
  );

console.log("monster-math-offline: reopens offline after one visit, with no third-party fonts.");
