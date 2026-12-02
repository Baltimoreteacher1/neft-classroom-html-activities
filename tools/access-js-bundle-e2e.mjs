#!/usr/bin/env node
/**
 * The ACCESS Practice Lab JavaScript bundle in a real browser (Chromium via Playwright). Builds two dist-shaped fixtures
 * with tools/bundle-access-js.mjs (A, and B = A with one changed source module), serves them the way Pages does, and
 * checks what a visitor would meet:
 *   1. a first visit to an activity and to the home page runs from chunks (no source module is requested) and renders;
 *      ?lang=es still works on both;
 *   2. ?src=1 loads the unbundled source modules through the import map (the rollback) and is remembered for the tab;
 *      ?bundle=1 switches back;
 *   3. the worker installs, finishes warming, and a reload of an activity and of other routes works with the network off;
 *   4. worker update: with A installed, B is deployed; the next load runs B's entry with B's chunks only (no stale mix),
 *      and a tab still running A can load a chunk it had not fetched yet from A's saved copy;
 *   5. offline unit packs (tools/offline-unit-packs-e2e.mjs, run against the bundled fixture): download a unit, go offline,
 *      open every page of it.
 * A missing browser is a SKIP locally and a failure in CI.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { bundleAccessJs } from "./bundle-access-js.mjs";
import { makeFixtureDist, patchFile } from "./lib/access-js-fixture.mjs";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-js-bundle-e2e: SKIP: playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

const build = async (patch) => {
  const fixture = makeFixtureDist({ patch });
  const result = await bundleAccessJs({
    root: fixture.root,
    dist: fixture.dist,
    defaultMode: "bundle",
  });
  return { ...fixture, result, names: new Set(result.chunks.map((c) => c.name)) };
};
const A = await build();
const B = await build((dist) => {
  patchFile(
    dist,
    "access-practice-lab/src/main.js",
    'BUILD = "2026.11.29.1"',
    'BUILD = "2026.11.29.1-b"',
  );
  patchFile(
    dist,
    "access-practice-lab/src/views/room.js",
    "export",
    'globalThis.__lpFixtureB = "b";\nexport',
  );
});
ok(A.result.entry !== B.result.entry, "fixture B differs from A (different entry chunk)");

// One server whose served tree can be switched, like a deploy.
const state = { current: A };
const servers = new Map();
const { server, base } = await serveAccess({ root: A.dist });
const handlers = new Map();
for (const fx of [A, B]) {
  const s = await serveAccess({ root: fx.dist });
  servers.set(fx, s);
  handlers.set(fx, s.server.listeners("request")[0]);
}
server.removeAllListeners("request");
server.on("request", (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  if (path === "/access-practice-lab/app-shell") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    return res.end(readFileSync(join(state.current.dist, "access-practice-lab/app-shell")));
  }
  handlers.get(state.current)(req, res);
});

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const LAB = `${base}/access-practice-lab`;
const ACTIVITY = `${LAB}/Listening/A/g1-l-a-hear-cat`;

async function open(ctx, url) {
  const page = await ctx.newPage();
  const seen = [];
  const errors = [];
  page.on("request", (r) => seen.push(new URL(r.url()).pathname + new URL(r.url()).search));
  page.on("pageerror", (e) => !/web-vitals/.test(String(e)) && errors.push(String(e)));
  if (process.env.E2E_DEBUG) {
    page.on("requestfailed", (r) =>
      console.log("  requestfailed", r.url().slice(0, 140), r.failure()?.errorText),
    );
    page.on(
      "console",
      (m) => m.type() === "error" && console.log("  console.error", m.text().slice(0, 240)),
    );
  }
  await page.goto(url, { waitUntil: "domcontentloaded" });
  return { page, seen, errors };
}
const rendered = (page, timeout = 30_000) =>
  page.waitForFunction(
    () => {
      const main = document.querySelector("main#app");
      return (
        main &&
        !main.querySelector(".boot") &&
        main.querySelector("h1") &&
        main.innerText.length > 100
      );
    },
    null,
    { timeout },
  );
const chunkRequests = (seen) =>
  seen.filter((u) => /^\/access-practice-lab\/js\/[\w-]+\.[0-9a-f]{12}\.js$/.test(u));
const sourceRequests = (seen) =>
  seen.filter((u) => u.startsWith("/access-practice-lab/src/") && u.includes(".js"));

try {
  // 1. first visit ───────────────────────────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const act = await open(ctx, ACTIVITY);
    await rendered(act.page);
    ok(
      chunkRequests(act.seen).length >= 3,
      `activity runs from chunks (${chunkRequests(act.seen).length} requested)`,
    );
    ok(sourceRequests(act.seen).length === 0, "no source module is requested on a bundled visit");
    ok(
      act.errors.length === 0,
      `activity: no page errors${act.errors.length ? ` (${act.errors[0]})` : ""}`,
    );
    const mode = await act.page.evaluate(() => self.__lpMode);
    ok(mode === "bundle", `default mode is bundle (${mode})`);
    const home = await open(ctx, `${LAB}/`);
    await home.page.waitForFunction(
      () => document.querySelector("main#app")?.innerText.length > 150,
      null,
      { timeout: 30_000 },
    );
    ok(
      home.errors.length === 0 && sourceRequests(home.seen).length === 0,
      "home runs from chunks without errors",
    );
    for (const [label, url] of [
      ["Spanish home", `${LAB}/?lang=es`],
      ["Spanish activity", `${ACTIVITY}?lang=es`],
    ]) {
      const es = await open(ctx, url);
      await es.page.waitForFunction(
        () =>
          /[áéíóúñ¿¡]|Practica|Escuch|Empez/i.test(
            document.querySelector("main#app")?.innerText || "",
          ),
        null,
        { timeout: 30_000 },
      );
      ok(
        es.errors.length === 0 && sourceRequests(es.seen).length === 0,
        `${label} renders in Spanish from chunks`,
      );
    }
    await ctx.close();
  }

  // 2. rollback switch ───────────────────────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const src = await open(ctx, `${ACTIVITY}?src=1`);
    await rendered(src.page);
    ok(
      sourceRequests(src.seen).length > 20,
      `?src=1 loads the source modules (${sourceRequests(src.seen).length})`,
    );
    ok(chunkRequests(src.seen).length === 0, "?src=1 requests no bundle chunk");
    ok(src.errors.length === 0, "?src=1 renders without page errors");
    await src.page.goto(ACTIVITY, { waitUntil: "domcontentloaded" });
    ok(
      (await src.page.evaluate(() => self.__lpMode)) === "src",
      "the rollback is remembered for the tab",
    );
    await src.page.goto(`${ACTIVITY}?bundle=1`, { waitUntil: "domcontentloaded" });
    ok((await src.page.evaluate(() => self.__lpMode)) === "bundle", "?bundle=1 switches back");
    await ctx.close();
  }

  // 3. worker install, warm, offline ─────────────────────────────────────────
  const warmed = async (page, fx) => {
    // Chunks, stylesheets and the shell's code: everything but the content and pictures, which load on use and are large.
    const wanted = [
      ...readFileSync(join(fx.dist, "access-practice-lab/sw.js"), "utf8").matchAll(
        /^\s*"(\/access-practice-lab\/(?:js\/[^"]+|[\w.-]+\.css\?v=[0-9a-f]+))",?$/gm,
      ),
    ].map((m) => m[1]);
    // (waitForFunction does not await a promise-returning predicate, so poll with evaluate.)
    const have = (urls) =>
      page.evaluate(async (list) => {
        const present = new Set();
        for (const k of (await caches.keys()).filter((x) => x.startsWith("ewl-access-")))
          for (const r of await (await caches.open(k)).keys()) {
            const u = new URL(r.url);
            present.add(u.pathname + u.search);
          }
        return list.filter((u) => !present.has(u)).length;
      }, urls);
    const deadline = Date.now() + 240_000;
    let missing = await have(wanted);
    while (missing && Date.now() < deadline) {
      await page.waitForTimeout(1000);
      missing = await have(wanted);
    }
    if (missing)
      throw new Error(`the worker never finished warming (${missing} of ${wanted.length} missing)`);
    return wanted.length;
  };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  {
    const act = await open(ctx, `${ACTIVITY}?sw=1`);
    await rendered(act.page);
    await act.page
      .waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 30_000 })
      .catch(async () => {
        await act.page.reload({ waitUntil: "domcontentloaded" });
        await act.page.waitForFunction(() => navigator.serviceWorker?.controller, null, {
          timeout: 30_000,
        });
      });
    const count = await warmed(act.page, A);
    ok(count > 300, `the worker installed and warmed all ${count} chunks`);
    await ctx.setOffline(true);
    const failedOffline = [];
    act.page.on("requestfailed", (r) => failedOffline.push(r.url()));
    await act.page.reload({ waitUntil: "domcontentloaded" });
    if (process.env.E2E_DEBUG) {
      await act.page.waitForTimeout(2000);
      console.log(
        "  failedOffline",
        failedOffline.length,
        JSON.stringify(
          await act.page.evaluate(async (urls) => {
            const r = [];
            for (const u of urls.slice(0, 6))
              r.push([
                u.split("/").pop(),
                !!(await caches.match(u)),
                !!(await caches.match(new Request(u))),
              ]);
            const names = [];
            for (const k of await caches.keys())
              names.push([k, (await (await caches.open(k)).keys()).length]);
            return {
              r,
              names,
              ctrl: !!navigator.serviceWorker.controller,
              sw: (await navigator.serviceWorker.getRegistration())?.active?.scriptURL,
            };
          }, failedOffline),
        ),
      );
      await act.page.waitForTimeout(3000);
      console.log(
        "  debug",
        JSON.stringify(
          await act.page.evaluate(async () => {
            const u = "/access-practice-lab/library.css?v=990012";
            const out = { match: !!(await caches.match(u)), keys: [] };
            for (const k of await caches.keys()) {
              const c = await caches.open(k);
              out.keys.push([
                k,
                (await c.keys()).filter((r) => r.url.includes("library.css")).map((r) => r.url),
              ]);
            }
            out.fetch = await fetch(u).then(
              (r) => r.status,
              (e) => String(e),
            );
            out.links = [...document.querySelectorAll('link[href*="library.css"]')].map(
              (l) => l.href,
            );
            return out;
          }),
        ),
      );
    }
    await rendered(act.page);
    ok(act.errors.length === 0, "an activity reloads offline from the saved chunks");
    for (const [label, path] of [
      ["home", `${LAB}/?sw=1`],
      ["units", `${LAB}/units/growing-things?grades=3-5&sw=1`],
      ["tools", `${LAB}/tools?sw=1`],
    ]) {
      await act.page.goto(path, { waitUntil: "domcontentloaded" });
      await act.page.waitForFunction(
        () => document.querySelector("main#app")?.innerText.length > 100,
        null,
        { timeout: 30_000 },
      );
      ok(true, `${label} opens offline`);
    }
    await ctx.setOffline(false);
    await act.page.close();
  }

  // 4. worker update: A installed, B deployed ────────────────────────────────
  {
    const oldTab = await open(ctx, `${ACTIVITY}?sw=1`);
    await rendered(oldTab.page);
    const aKeys = await oldTab.page.evaluate(() => Object.keys(self.__lpc));
    state.current = B;
    const fresh = await open(ctx, `${ACTIVITY}?sw=1`);
    await rendered(fresh.page);
    // The new worker installs and activates in the background; wait for B's cache, then load again.
    const bCache = `ewl-access-${/const BUILD_HASH = "([0-9a-f]+)"/.exec(readFileSync(join(B.dist, "access-practice-lab/sw.js"), "utf8"))[1]}`;
    for (
      let i = 0;
      i < 120 &&
      !(await fresh.page.evaluate(async (n) => (await caches.keys()).includes(n), bCache));
      i++
    )
      await fresh.page.waitForTimeout(500);
    // Wait until B is the active worker (installed, nothing waiting).
    for (let i = 0; i < 120; i++) {
      const idle = await fresh.page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        return !reg.installing && !reg.waiting && reg.active?.state === "activated";
      });
      if (idle) break;
      await fresh.page.waitForTimeout(500);
    }
    // (The new worker warms its cache when the next page it controls asks it to, not on install.)
    const third = await open(ctx, `${ACTIVITY}?sw=1`);
    await rendered(third.page);
    const loaded = chunkRequests(third.seen).map((u) => u.split("/").pop());
    ok(
      loaded.some((n) => n === B.result.entry),
      `after the deploy the page runs B's entry (${B.result.entry})`,
    );
    const strays = loaded.filter((n) => !B.names.has(n));
    ok(strays.length === 0, `every chunk after the deploy belongs to B (${strays.length} stray)`);
    ok(!loaded.includes(A.result.entry), "A's entry is not loaded after the deploy");
    ok(third.errors.length === 0, "the updated page has no errors");
    // The app asks the controlling worker to warm after first paint; ask the newest active worker directly so the
    // check does not depend on which worker controlled this particular load.
    await third.page.evaluate(async () =>
      (await navigator.serviceWorker.getRegistration()).active.postMessage({
        type: "prepare-offline",
      }),
    );
    ok((await warmed(third.page, B)) > 300, "the new worker warms all of B's chunks when asked");
    const build = await third.page.evaluate(
      () => document.getElementById("labBuild")?.textContent || "",
    );
    ok(
      /-b/.test(build) || (await third.page.evaluate(() => globalThis.__lpFixtureB)) === "b",
      "B's code is running",
    );
    const cachesNow = await third.page.evaluate(async () =>
      (await caches.keys()).filter((k) => k.startsWith("ewl-access-")),
    );
    ok(
      cachesNow.length === 2,
      `the previous build's cache is kept for open tabs (${cachesNow.length} builds saved)`,
    );
    // The old tab still runs A's entry; a chunk it never fetched must come from A's saved copy, not a 404 on B.
    const result = await oldTab.page.evaluate(async (keys) => {
      const out = [];
      for (const key of keys.filter((k) => /^(?:units|tools|family|passport|games)$/.test(k))) {
        try {
          const mod = await import(self.__lpc[key]);
          out.push([key, typeof mod]);
        } catch (e) {
          out.push([key, `ERR ${e.message}`]);
        }
      }
      return out;
    }, aKeys);
    ok(
      result.length >= 3 && result.every(([, t]) => t === "object"),
      `a tab opened before the deploy still loads A's unfetched chunks (${JSON.stringify(result)})`,
    );
  }
  await ctx.close();

  // 5. offline unit packs against the bundled fixture ────────────────────────
  state.current = A;
  const packs = spawnSync(process.execPath, ["tools/offline-unit-packs-e2e.mjs"], {
    env: { ...process.env, ACCESS_E2E_DIST: A.dist },
    stdio: "inherit",
    cwd: process.cwd(),
  });
  ok(packs.status === 0, "offline unit packs: download, go offline, open every page (bundled)");
} catch (error) {
  failures.push(`unexpected: ${error.stack || error.message}`);
  console.log(`FAIL unexpected: ${error.message}`);
} finally {
  await browser.close();
  server.close();
  for (const s of servers.values()) s.server.close();
  for (const fx of [A, B]) rmSync(fx.root, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`access-js-bundle-e2e: ${failures.length} failure(s)\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.log("access-js-bundle-e2e: all checks passed");
