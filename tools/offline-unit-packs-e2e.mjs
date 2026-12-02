#!/usr/bin/env node
/**
 * Offline unit packs in a real browser (Chromium via Playwright). Serves the source tree the way Pages serves dist/
 * (tools/lib/access-serve.mjs), registers the lab worker (?sw=1: the lab skips it in a driven browser otherwise), then:
 *   1. shows the size, downloads a unit, checks the pack cache against the manifest, and wipes every other copy of the
 *      unit's data from the worker's build cache so the pack is the only source;
 *   2. goes offline (`context.setOffline(true)`) and opens EVERY page of the unit (overview, family and plan tabs,
 *      five lessons, project, certificate, packet, every activity) plus "My offline packs": each must render, and every
 *      same-origin request it makes must be in the manifest or be one of the shell files the app shell itself links;
 *   3. a dropped connection mid-download (partial, nothing marked saved, resume fetches only what is missing);
 *   4. a file whose bytes do not match the manifest (download refused, bad file not cached);
 *   5. low free space (clear message, no download started);
 *   6. an out-of-date saved copy (stale badge, one-click update, old copy removed);
 *   7. delete.
 * A missing browser is a SKIP locally and a failure in CI.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("offline-unit-packs-e2e: SKIP: playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}

const root = process.cwd();
// ACCESS_E2E_DIST=<dist-shaped tree> runs the same flow against a bundled lab (tools/access-js-bundle-e2e.mjs): the
// worker, shell and manifests then come from that tree and the unit pages run from chunks, not source modules.
const DIST = process.env.ACCESS_E2E_DIST || "";
const lab = join(DIST || root, "access-practice-lab");
const BAND = "3-5";
const UNIT = "growing-things";
const manifest = (
  await import(
    DIST
      ? `${join(lab, "js", `manifest-g${BAND}.js`)}`
      : `../access-practice-lab/src/offline/manifest-g${BAND}.js`
  )
).default;
const unit = manifest.units[UNIT];
const dataUrls = new Set(unit.files.map((f) => `/access-practice-lab/${f}`));
const codeUrls = new Set(
  manifest.code.map(([p]) => (p.startsWith("../") ? p.slice(2) : `/access-practice-lab/${p}`)),
);
const shell = readFileSync(join(lab, "app-shell"), "utf8");
const shellUrls = new Set(
  [...shell.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => u.startsWith("/")),
);
// Shared chrome the page loads on its own and the worker saves by pattern (sw.js OUTSIDE), not by manifest.
const CHROME = [
  /^\/assets\/fonts\//,
  /^\/assets\/mobile-access\.css/,
  /^\/assets\/nt-/,
  /^\/shared\/save-resume\//,
  /^\/access-practice-lab\/native-app\//,
  /^\/family-app\/home-link\.js/,
  /^\/cdn-cgi\//,
  /^\/favicon/,
  /^\/access-practice-lab\/(?:config\.json|sw\.js|sw-unit-packs\.js)/,
];
const inShell = (u) => shellUrls.has(u) || CHROME.some((re) => re.test(u));

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

// ── server with fault injection ───────────────────────────────────────────────
const { server, base } = await serveAccess({ root: DIST || undefined });
const normal = server.listeners("request")[0];
const fault = { drop: null, tamper: new Set(), seen: [] };
server.removeAllListeners("request");
server.on("request", (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  fault.seen.push(path);
  if (fault.drop?.(path)) return req.socket.destroy();
  if (path === "/access-practice-lab/app-shell") {
    // Pages serves this extensionless file as HTML (functions/access-practice-lab/[[path]].js); the plain server would not.
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    return res.end(readFileSync(join(lab, "app-shell")));
  }
  if (fault.tamper.has(path)) {
    const bytes = readFileSync(join(root, path.slice(1)));
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    return res.end(Buffer.alloc(bytes.length, "x"));
  }
  normal(req, res);
});

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
// The worker also warms its whole build cache after first paint. Drop that message so the pack is the only thing
// that could have saved the unit's data (the install-time and on-use caching still happens).
await ctx.addInitScript(() => {
  const post = ServiceWorker.prototype.postMessage;
  ServiceWorker.prototype.postMessage = function (message, ...rest) {
    if (message?.type === "prepare-offline") return undefined;
    return post.call(this, message, ...rest);
  };
});
const errors = [];
// "web-vitals" is a Vite build-time import: the source-tree server cannot resolve it (and nothing here needs it).
page.on("pageerror", (e) => !/web-vitals/.test(String(e)) && errors.push(String(e)));
const LAB = `${base}/access-practice-lab`;
const UNIT_URL = `${LAB}/units/${UNIT}?grades=${BAND}&sw=1`;
const PACKS_URL = `${LAB}/offline?grades=${BAND}`;
const row = (p = page) => p.locator(`[data-op-pack][data-unit="${UNIT}"]`);
const status = () => row().getAttribute("data-op-status");
const cacheNames = () =>
  page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith("ewl-unit-")));
const waitStatus = (s, timeout = 90_000) =>
  page.waitForFunction(
    ([unit, want]) =>
      document
        .querySelector(`[data-op-pack][data-unit="${unit}"]`)
        ?.getAttribute("data-op-status") === want,
    [UNIT, s],
    { timeout },
  );

async function boot() {
  await page.goto(UNIT_URL, { waitUntil: "domcontentloaded" });
  await page
    .waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 30_000 })
    .catch(async () => {
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => navigator.serviceWorker?.controller, null, {
        timeout: 30_000,
      });
    });
  await row().waitFor({ timeout: 20_000 });
  await page.waitForFunction(
    (u) =>
      document
        .querySelector(
          `[data-op-pack][data-unit="${u}"] button, [data-op-pack][data-unit="${u}"] .fine`,
        )
        ?.textContent?.trim().length > 0,
    UNIT,
  );
  // The row shows "Checking this device…" until the worker has answered; wait for the real status.
  await page.waitForFunction(
    (u) =>
      document.querySelector(`[data-op-pack][data-unit="${u}"]`)?.getAttribute("data-op-status"),
    UNIT,
    { timeout: 30_000 },
  );
}

try {
  // 1. size shown, download, pack contents ───────────────────────────────────
  await boot();
  await page.waitForSelector("[data-op-pack] [data-op-start]");
  const before = await row().innerText();
  ok(
    /Download size: \d+(\.\d)? MB/.test(before),
    `size is shown before the download ("${before.split("\n")[0]}")`,
  );
  const startBtn = row().locator("[data-op-start]");
  ok(
    await startBtn.isEnabled(),
    "the Download for offline button is enabled once the worker controls the page",
  );
  const box = await startBtn.boundingBox();
  ok(box.height >= 44, `the button is at least 44px tall (${Math.round(box.height)}px)`);
  await startBtn.focus();
  await page.keyboard.press("Enter");
  await row().locator("[data-op-cancel]").waitFor({ timeout: 10_000 });
  ok(true, "keyboard Enter starts the download and a Cancel button appears");
  ok((await row().locator("progress").count()) === 1, "a progress bar is shown while downloading");
  ok(
    (await row().locator('[role="status"][aria-live="polite"]').count()) === 1,
    "progress is announced through a polite live region",
  );
  await waitStatus("ready", 120_000);
  const names = await cacheNames();
  ok(
    names.length === 1 && names[0] === `ewl-unit-${BAND}-${UNIT}-${unit.hash}`,
    `one pack cache named from the manifest hash (${names})`,
  );
  const stored = await page.evaluate(async (name) => {
    const cache = await caches.open(name);
    const keys = (await cache.keys()).map((r) => new URL(r.url).pathname);
    const record = await (await cache.match("/access-practice-lab/__unit-pack.json")).json();
    let bytes = 0;
    for (const k of keys)
      if (!k.includes("__unit-pack"))
        bytes += (await (await cache.match(k)).arrayBuffer()).byteLength;
    return { keys, record, bytes };
  }, names[0]);
  const data = stored.keys.filter((k) => !k.includes("__unit-pack"));
  ok(
    data.length === unit.files.length && data.every((k) => dataUrls.has(k)),
    `the pack holds exactly the ${unit.files.length} manifest files`,
  );
  ok(
    stored.bytes === stored.record.bytes &&
      stored.bytes === unit.files.reduce((n, f) => n + manifest.files[f][0], 0),
    `byte total matches the manifest (${stored.bytes})`,
  );
  ok(/Saved on this device/.test(await row().innerText()), "the row says the unit is saved");
  ok(
    /Saved for offline|Guardada/.test((await row().locator("[data-op-live]").innerText()) || ""),
    "completion is spoken in the live region",
  );
  const measured = { dataBytes: stored.bytes, files: data.length };

  // 2. offline: every page of the unit ───────────────────────────────────────
  // Remove every other copy of the unit's data from the worker's build cache: the pack has to be enough by itself.
  const wiped = await page.evaluate(async () => {
    let n = 0;
    for (const name of await caches.keys()) {
      if (!name.startsWith("ewl-access-")) continue;
      const cache = await caches.open(name);
      for (const r of await cache.keys())
        if (/\/access-practice-lab\/(?:content|pictures)\//.test(r.url) && (await cache.delete(r)))
          n += 1;
    }
    return n;
  });
  ok(wiped > 0, `removed ${wiped} data entries from the build cache so only the pack can answer`);
  await ctx.setOffline(true);
  const seen = new Map();
  const onResponse = (r) => {
    const u = new URL(r.url());
    if (u.origin === new URL(base).origin) seen.set(u.pathname + u.search, r.status());
  };
  const onFail = (r) => {
    const u = new URL(r.url());
    if (u.origin === new URL(base).origin) seen.set(u.pathname + u.search, 0);
  };
  page.on("response", onResponse);
  page.on("requestfailed", onFail);
  const routes = [
    ...unit.lessons.map((l) => `units/${UNIT}/${l}`),
    `units/${UNIT}/task`,
    `units/${UNIT}/certificate`,
    `units/${UNIT}/packet`,
    `units/${UNIT}?tab=family`,
    `units/${UNIT}?tab=plan`,
    `units/${UNIT}`,
    ...unit.acts,
    "offline",
  ];
  let rendered = 0;
  for (const route of routes) {
    const sep = route.includes("?") ? "&" : "?";
    await page.goto(`${LAB}/${route}${sep}grades=${BAND}`, { waitUntil: "domcontentloaded" });
    const good = await page
      .waitForFunction(
        () =>
          document.querySelector("#labRoot h1, main h1")?.textContent?.trim() &&
          !document.querySelector(".error-panel") &&
          document.querySelector("[aria-busy=true]") === null,
        null,
        { timeout: 15_000 },
      )
      .then(
        () => true,
        () => false,
      );
    if (good) rendered += 1;
    else console.log(`  offline page did not render: ${route}`);
  }
  ok(
    rendered === routes.length,
    `all ${routes.length} pages of the unit (and My offline packs) render with no network`,
  );
  const outside = [...seen].filter(([u, s]) => {
    const path = u.split("?")[0];
    if (
      /^\/access-practice-lab\/(?:units|offline|Listening|Reading|Speaking|Writing)\b/.test(path) &&
      !/\.[a-z0-9]+$/.test(path)
    )
      return false; // page navigations
    if (dataUrls.has(path) || codeUrls.has(path) || codeUrls.has(u) || inShell(path) || inShell(u))
      return false;
    return s >= 200 && s < 400;
  });
  ok(
    outside.length === 0,
    `every request that succeeded offline is a manifest file or a shell file (${outside.map(([u]) => u).join(", ") || "none outside"})`,
  );
  const missing = [...seen].filter(
    ([u, s]) => (s === 0 || s >= 400) && (dataUrls.has(u.split("?")[0]) || codeUrls.has(u)),
  );
  ok(
    missing.length === 0,
    `no manifest file failed to load offline (${missing.map(([u]) => u).join(", ") || "none"})`,
  );
  const asked = new Set([...seen.keys()].map((u) => u.split("?")[0]));
  ok(
    [...dataUrls].filter((u) => /\/content\/g3-5\//.test(u)).every((u) => asked.has(u)),
    "the pages read every activity content file of the pack (the manifest is not padded)",
  );
  page.off("response", onResponse);
  page.off("requestfailed", onFail);

  // not-packed lab page offline: fallback page with a link to the packs
  const fallback = await page
    .goto(`${LAB}/printables/none-here.html`, { waitUntil: "domcontentloaded" })
    .catch(() => null);
  const fb = await page.locator('a[href="/access-practice-lab/offline"]').count();
  ok(
    fb > 0 && /not saved on this device/.test(await page.locator("body").innerText()),
    `a non-packed lab page offline shows the fallback with a link to My offline packs (HTTP ${fallback?.status()})`,
  );
  await ctx.setOffline(false);

  // 7. delete (from the packs page) ──────────────────────────────────────────
  await page.goto(PACKS_URL, { waitUntil: "domcontentloaded" });
  await row().waitFor({ timeout: 20_000 });
  await waitStatus("ready", 20_000);
  const saved = page.locator("[data-op-saved] [data-op-pack]");
  ok(
    (await saved.count()) === 1 && (await saved.first().getAttribute("data-unit")) === UNIT,
    "My offline packs lists the saved unit under Saved on this device",
  );
  ok(
    /MB/.test(await saved.first().innerText()) && /Updated/.test(await saved.first().innerText()),
    "the listing shows its size and when it was updated",
  );
  ok(
    /Space on this device/.test(await page.locator("[data-op-storage]").innerText()),
    "the page shows the storage estimate section",
  );
  await saved.first().locator("[data-op-delete]").click();
  await waitStatus("none", 10_000);
  ok((await cacheNames()).length === 0, "delete removes the pack cache");
  ok(
    (await page.locator("[data-op-saved] [data-op-pack]").count()) === 0,
    "the unit moved out of the saved list",
  );

  // 3. dropped connection, then resume ───────────────────────────────────────
  await boot();
  let served = 0;
  fault.drop = (path) => path.startsWith("/access-practice-lab/content/g3-5/") && (served += 1) > 1;
  fault.seen.length = 0;
  await row().locator("[data-op-start]").click();
  await waitStatus("partial", 90_000);
  const partialText = await row().innerText();
  ok(
    /connection dropped|Resume/i.test(partialText),
    "a dropped connection says so and offers Resume",
  );
  ok(
    await page.evaluate(
      async (n) => !(await (await caches.open(n)).match("/access-practice-lab/__unit-pack.json")),
      `ewl-unit-${BAND}-${UNIT}-${unit.hash}`,
    ),
    "a half pack has no record, so it is never marked saved",
  );
  ok(
    /Nothing is marked as saved|not finished/i.test(await row().innerText()),
    "the page says the download is not finished",
  );
  fault.drop = null;
  fault.seen.length = 0;
  await row().locator("[data-op-start]").click();
  await waitStatus("ready", 120_000);
  const refetched = fault.seen.filter((p) => dataUrls.has(p));
  ok(
    refetched.length < unit.files.length,
    `resume fetched ${refetched.length} of ${unit.files.length} files, not all of them`,
  );

  // 6. stale: an older saved copy, then one-click update ─────────────────────
  await page.evaluate(
    async ([name, old]) => {
      const from = await caches.open(name);
      const to = await caches.open(old);
      for (const r of await from.keys()) await to.put(r, await from.match(r));
      await caches.delete(name);
    },
    [`ewl-unit-${BAND}-${UNIT}-${unit.hash}`, `ewl-unit-${BAND}-${UNIT}-${"0".repeat(16)}`],
  );
  await boot();
  ok(
    (await status()) === "stale" && /has changed since/.test(await row().innerText()),
    "a saved copy of an older manifest shows the stale notice",
  );
  ok(
    (await row().locator("[data-op-start]").innerText()).includes("Update"),
    "the stale row offers one Update button",
  );
  await row().locator("[data-op-start]").click();
  await waitStatus("ready", 120_000);
  const afterUpdate = await cacheNames();
  ok(
    afterUpdate.length === 1 && afterUpdate[0].endsWith(unit.hash),
    "the update leaves one pack, the current version, and removes the old one",
  );
  await row().locator("[data-op-delete]").click();
  await waitStatus("none", 10_000);

  // 4. hash mismatch ────────────────────────────────────────────────────────
  const bad = "/access-practice-lab/content/g3-5/Writing.json";
  fault.tamper.add(bad);
  await row().locator("[data-op-start]").click();
  await page.waitForFunction(
    (u) =>
      /did not match/.test(
        document.querySelector(`[data-op-pack][data-unit="${u}"]`)?.innerText || "",
      ),
    UNIT,
    { timeout: 90_000 },
  );
  ok(true, "a file that does not match the manifest stops the download with a plain message");
  const mismatch = await page.evaluate(async (n) => {
    const c = await caches.open(n);
    return {
      record: Boolean(await c.match("/access-practice-lab/__unit-pack.json")),
      bad: Boolean(await c.match("/access-practice-lab/content/g3-5/Writing.json")),
    };
  }, `ewl-unit-${BAND}-${UNIT}-${unit.hash}`);
  ok(
    !mismatch.record && !mismatch.bad,
    "nothing is marked saved and the mismatching file is not cached",
  );
  fault.tamper.clear();
  await row().locator("[data-op-delete], [data-op-start]").first().waitFor();
  await page.evaluate(async () => {
    for (const k of await caches.keys()) if (k.startsWith("ewl-unit-")) await caches.delete(k);
  });

  // 5. low free space ──────────────────────────────────────────────────────
  await page.addInitScript(() => {
    const real = navigator.storage.estimate.bind(navigator.storage);
    navigator.storage.estimate = async () => ({
      ...(await real()),
      quota: 5_000_000,
      usage: 4_500_000,
    });
  });
  await boot();
  fault.seen.length = 0;
  await row().locator("[data-op-start]").click();
  await page.waitForFunction(
    (u) =>
      /not enough free space/.test(
        document.querySelector(`[data-op-pack][data-unit="${u}"]`)?.innerText || "",
      ),
    UNIT,
    { timeout: 15_000 },
  );
  ok(
    !fault.seen.some((p) => /\/content\/g3-5\/|\/pictures\/35-/.test(p)),
    "low storage is caught before any file is fetched, with a clear message",
  );

  // 8. accessibility and layout at phone and desktop width (axe WCAG 2.x A/AA; serious and critical fail) ────────────
  await page.evaluate(async () => {
    for (const k of await caches.keys()) if (k.startsWith("ewl-unit-")) await caches.delete(k);
  });
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  for (const [w, h] of [
    [390, 844],
    [1280, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    for (const url of [UNIT_URL, PACKS_URL]) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await row().first().waitFor({ timeout: 20_000 });
      await page.waitForFunction(
        () => document.querySelector("[data-op-pack] button, [data-op-pack] progress"),
        null,
        { timeout: 20_000 },
      );
      const axe = await new AxeBuilder({ page })
        .include("[data-op-pack], [data-op-storage]")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      const bad = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
      ok(
        bad.length === 0,
        `axe: no serious or critical issues in the offline controls at ${w}px on ${new URL(url).pathname} (${bad.map((v) => v.id).join(",")})`,
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      ok(overflow <= 0, `no sideways scroll at ${w}px on ${new URL(url).pathname}`);
      const small = await page.evaluate(
        () =>
          [...document.querySelectorAll("[data-op-pack] button")].filter(
            (b) => b.getBoundingClientRect().height < 44,
          ).length,
      );
      ok(
        small === 0,
        `every offline button is at least 44px tall at ${w}px on ${new URL(url).pathname}`,
      );
    }
  }

  ok(errors.length === 0, `no uncaught page errors (${errors.slice(0, 2).join(" | ")})`);
  console.log(`MEASURED ${UNIT}: ${measured.files} files, ${measured.dataBytes} bytes in the pack`);
} catch (error) {
  failures.push(`crashed: ${error.stack || error}`);
  console.log(`FAIL crashed: ${error.stack || error}`);
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.log(`\n${failures.length} failure(s)`);
  process.exit(1);
}
console.log("\noffline-unit-packs-e2e: all checks passed");
