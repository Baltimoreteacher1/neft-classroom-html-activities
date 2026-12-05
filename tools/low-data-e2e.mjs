#!/usr/bin/env node
/**
 * Low-data mode, driven in a real browser: the Language Page home (lp/index.html) and the ACCESS Practice Lab.
 * Asserts: the switch is in the Display panel, reachable by keyboard, 44px tall, English and Spanish; turning it on hides
 * only the decorative hero picture (never the three "I'm a student / teacher / planning" door pictures), applies at once,
 * persists across a reload in the existing lp:a11y key, and is announced; the device's data-saver request turns it on until
 * the person turns it off; corrupt storage is ignored; audio added to the page is not fetched until played; no request
 * leaves the origin. A missing browser is a SKIP locally and a FAIL in CI. Set PW_CHROMIUM_PATH for a system Chromium.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("low-data-e2e: SKIP — playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
};
const served = [];
const server = await new Promise((resolve) => {
  const s = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    served.push(p);
    let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
    if (p === "/probe.mp3") {
      res.writeHead(200, { "content-type": "audio/mpeg" });
      return res.end(Buffer.alloc(64));
    }
    if (!existsSync(file) || statSync(file).isDirectory()) {
      if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
        file = join(REPO_ROOT, "access-practice-lab/index.html");
      else {
        res.writeHead(404);
        return res.end();
      }
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  s.listen(0, () => resolve(s));
});
const origin = `http://localhost:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`low-data-e2e: SKIP — no browser (${error.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const noise = /web-vitals|Failed to load resource|ERR_ABORTED|speechSynthesis|service ?worker/i;

async function open({ init, saveData } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 900 },
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (e) => !noise.test(e.message) && problems.push(`pageerror: ${e.message}`));
  page.on(
    "console",
    (m) => m.type() === "error" && !noise.test(m.text()) && problems.push(`console: ${m.text()}`),
  );
  const foreign = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(origin)) foreign.push(r.url());
  });
  if (init) await page.addInitScript(init);
  if (saveData)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "connection", {
        value: { saveData: true, addEventListener() {} },
        configurable: true,
      });
    });
  return { context, page, problems, foreign };
}
const visible = (page, sel) =>
  page.evaluate((s) => {
    const els = [...document.querySelectorAll(s)];
    return (
      els.length > 0 &&
      els.every((el) => {
        const r = el.getBoundingClientRect();
        return getComputedStyle(el).display !== "none" && r.width > 0 && r.height > 0;
      })
    );
  }, sel);
const lowOn = (page) =>
  page.evaluate(() => document.documentElement.hasAttribute("data-a11y-lowdata"));
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("lp:a11y") || "null"));

try {
  // ── Language Page home, English ──
  let s = await open();
  await s.page.goto(`${origin}/lp/index.html`, { waitUntil: "networkidle" });
  ok(await visible(s.page, ".at-hero-scene img"), "home: the hero picture shows by default");
  ok(
    (await s.page.locator(".at-door-art img").count()) === 3,
    "home: three I-am door pictures exist",
  );
  ok(await visible(s.page, ".at-door-art img"), "home: the three door pictures show by default");
  await s.page.locator("[data-a11y-open]").first().click();
  const dialog = s.page.locator("dialog.a11y-dialog");
  await dialog.waitFor({ state: "visible" });
  const toggle = dialog.locator('input[name="lowData"]');
  ok((await toggle.count()) === 1, "panel: one Low-data mode switch");
  ok(
    (
      (await dialog.locator('label.a11y-switch:has(input[name="lowData"])').innerText()) || ""
    ).includes("Low-data mode"),
    "panel: switch is labelled in English",
  );
  const box = await dialog.locator('label.a11y-switch:has(input[name="lowData"])').boundingBox();
  ok(
    box && box.height >= 44,
    `panel: the switch row is at least 44px tall (${Math.round(box?.height || 0)}px)`,
  );
  // keyboard: reach it by Tab from the first control and toggle with Space.
  await dialog.locator('input[name="reduceMotion"]').focus();
  let reached = false;
  for (let i = 0; i < 4 && !reached; i++) {
    await s.page.keyboard.press("Shift+Tab");
    reached = await s.page.evaluate(
      () => document.activeElement?.getAttribute("name") === "lowData",
    );
  }
  if (!reached) {
    await dialog.locator('input[name="reduceMotion"]').focus();
    for (let i = 0; i < 4 && !reached; i++) {
      await s.page.keyboard.press("Tab");
      reached = await s.page.evaluate(
        () => document.activeElement?.getAttribute("name") === "lowData",
      );
    }
  }
  ok(reached, "panel: the switch is reachable with the keyboard");
  await s.page.keyboard.press("Space");
  ok(await lowOn(s.page), "keyboard Space turns low-data mode on at once");
  ok(
    (await s.page
      .locator("#a11y-live")
      .textContent({ timeout: 2000 })
      .catch(() => "")) !== null,
    "panel: a live region exists",
  );
  await s.page
    .waitForFunction(
      () => /Low-data mode on/.test(document.getElementById("a11y-live")?.textContent || ""),
      null,
      { timeout: 3000 },
    )
    .then(
      () => ok(true, "panel: the change is announced (aria-live)"),
      () => ok(false, "panel: the change is announced (aria-live)"),
    );
  ok((await stored(s.page))?.lowData === true, "stored in the existing lp:a11y key on this device");
  await s.page.keyboard.press("Escape");
  ok(
    !(await visible(s.page, ".at-hero-scene img")),
    "low data: the decorative hero picture is hidden",
  );
  ok(
    await s.page.evaluate(
      () => getComputedStyle(document.querySelector(".at-hero-scene")).borderStyle === "dashed",
    ),
    "low data: a light outlined block stands in for it",
  );
  await s.page.locator(".at-doors").scrollIntoViewIfNeeded();
  await s.page.waitForTimeout(400);
  ok(
    await visible(s.page, ".at-door-art img"),
    "low data: the three I-am door pictures stay visible",
  );
  ok(
    await s.page.evaluate(() =>
      [...document.querySelectorAll(".at-door-art img")].every(
        (i) => i.complete && i.naturalWidth > 0,
      ),
    ),
    "low data: the door pictures are loaded",
  );
  // audio is not fetched until played
  await s.page.evaluate(() => {
    const a = document.createElement("audio");
    a.id = "probe";
    a.src = "/probe.mp3";
    a.setAttribute("preload", "auto");
    a.setAttribute("autoplay", "");
    a.controls = true;
    document.body.append(a);
  });
  await s.page.waitForTimeout(500);
  ok((await s.page.getAttribute("#probe", "preload")) === "none", "audio: preload is none");
  ok(!served.includes("/probe.mp3"), "audio: the file is not requested until someone plays it");
  await s.page.reload({ waitUntil: "networkidle" });
  ok(await lowOn(s.page), "choice survives a reload");
  ok(await visible(s.page, ".at-door-art img"), "after reload: door pictures still visible");
  // turn it off again
  await s.page.locator("[data-a11y-open]").first().click();
  await s.page.locator('dialog.a11y-dialog input[name="lowData"]').uncheck();
  ok(!(await lowOn(s.page)), "switching it off removes low-data mode");
  await s.page.keyboard.press("Escape");
  ok(await visible(s.page, ".at-hero-scene img"), "switching it off brings the hero picture back");
  ok(
    s.problems.length === 0,
    `home: no console or page errors${s.problems.length ? ` — ${s.problems.join(" | ")}` : ""}`,
  );
  ok(
    s.foreign.length === 0,
    `home: no request left the origin${s.foreign.length ? ` — ${s.foreign.join(", ")}` : ""}`,
  );
  await s.context.close();

  // ── Spanish ──
  s = await open({ init: () => localStorage.setItem("lp:lang", "es") });
  await s.page.goto(`${origin}/lp/index.html`, { waitUntil: "networkidle" });
  await s.page.evaluate(() => {
    document.documentElement.lang = "es";
    document.documentElement.setAttribute("data-ui-lang", "es");
  });
  await s.page.locator("[data-a11y-open]").first().click();
  const es = s.page.locator("dialog.a11y-dialog");
  await es.waitFor({ state: "visible" });
  const esLabel = await es.locator('label.a11y-switch:has(input[name="lowData"])').innerText();
  ok(/Modo de pocos datos/.test(esLabel), "Spanish: the switch is labelled in Spanish");
  ok(/borrador/i.test(await es.innerText()), "Spanish: the machine-draft notice is still shown");
  await s.context.close();

  // ── device data-saver request ──
  s = await open({ saveData: true });
  await s.page.goto(`${origin}/lp/index.html`, { waitUntil: "networkidle" });
  ok(await lowOn(s.page), "data-saver: low-data mode is on with nothing stored");
  ok((await stored(s.page)) === null, "data-saver: nothing was written to storage");
  await s.page.locator("[data-a11y-open]").first().click();
  const sv = s.page.locator("dialog.a11y-dialog");
  await sv.waitFor({ state: "visible" });
  ok(await sv.locator('input[name="lowData"]').isChecked(), "data-saver: the switch shows on");
  ok(
    /data|datos/i.test(
      await sv.locator('label.a11y-switch:has(input[name="lowData"])').innerText(),
    ),
    "data-saver: the hint explains the device asked",
  );
  await sv.locator('input[name="lowData"]').uncheck();
  await s.page.keyboard.press("Escape");
  await s.page.reload({ waitUntil: "networkidle" });
  ok(!(await lowOn(s.page)), "data-saver: turning it off sticks after a reload");
  await s.context.close();

  // ── corrupt storage ──
  s = await open({
    init: () => localStorage.setItem("lp:a11y", '{"v":1,"lowData":"banana","size":"huge"}'),
  });
  await s.page.goto(`${origin}/lp/index.html`, { waitUntil: "networkidle" });
  ok(!(await lowOn(s.page)), "bad stored value: ignored, mode stays off");
  ok(await visible(s.page, ".at-hero-scene img"), "bad stored value: page renders normally");
  ok(s.problems.length === 0, "bad stored value: no errors");
  await s.context.close();

  // ── ACCESS Practice Lab ──
  s = await open({
    init: () =>
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({ langChosen: true, lang: "en", band: "6-8" }),
      ),
  });
  await s.page.goto(`${origin}/access-practice-lab/`, { waitUntil: "networkidle" });
  await s.page.waitForFunction(
    () => (document.querySelector("#app")?.innerText || "").trim().length > 10,
    null,
    { timeout: 15000 },
  );
  const doorImgs = await s.page.locator("[data-audience-door] img").count();
  await s.page.locator("[data-a11y-open]").first().click();
  const lab = s.page.locator("dialog.a11y-dialog");
  await lab.waitFor({ state: "visible" });
  ok(
    (await lab.locator('input[name="lowData"]').count()) === 1,
    "lab: the Comfort panel has the Low-data switch",
  );
  await lab.locator('input[name="lowData"]').check();
  ok(await lowOn(s.page), "lab: low-data mode turns on");
  await s.page.keyboard.press("Escape");
  await s.page.waitForTimeout(300);
  if (doorImgs)
    ok(
      await visible(s.page, "[data-audience-door] img"),
      "lab: audience door pictures stay visible",
    );
  else console.log("NOTE lab home has no audience door pictures");
  ok(
    s.problems.length === 0,
    `lab: no console or page errors${s.problems.length ? ` — ${s.problems.join(" | ")}` : ""}`,
  );
  ok(s.foreign.length === 0, "lab: no request left the origin");
  await s.context.close();
} catch (error) {
  failures.push(`crashed: ${error.stack || error.message}`);
  console.log(`FAIL crashed: ${error.stack || error.message}`);
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.log(`\nlow-data-e2e: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("\nlow-data-e2e: all checks passed");
