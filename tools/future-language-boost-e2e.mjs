#!/usr/bin/env node
// Future Language: Sure-meter and Stretch it, driven in Chromium (390 phone, 1366 with reduced motion).
// A missing browser is a SKIP (exit 3 locally, 1 in CI), never a pass.
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".wasm": "application/wasm",
  ".riv": "application/octet-stream",
};

function serve() {
  const locate = (p) => {
    for (const f of [join(ROOT, p), join(ROOT, p, "index.html"), join(ROOT, "public", p)])
      if (existsSync(f) && statSync(f).isFile()) return f;
    if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
      return join(ROOT, "access-practice-lab/index.html");
    return null;
  };
  const server = http.createServer((req, res) => {
    const file = locate(decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, {
      "content-type": TYPES[extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    createReadStream(file).pipe(res);
  });
  return new Promise((r) =>
    server.listen(0, "127.0.0.1", () =>
      r({ server, base: `http://127.0.0.1:${server.address().port}` }),
    ),
  );
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
};

const { chromium } = await import("playwright").catch(() => ({}));
if (!chromium) {
  console.log("SKIP: playwright missing");
  process.exit(process.env.CI ? 1 : 3);
}
const { server, base } = await serve();
const browser = await chromium.launch();
const AxeBuilder = (await import("@axe-core/playwright")).default;
const DRAFT = "The plant grows tall.";
try {
  for (const [label, viewport, reduced] of [
    ["390 phone", { width: 390, height: 800 }, "no-preference"],
    ["1366 reduced motion", { width: 1366, height: 768 }, "reduce"],
  ]) {
    const ctx = await browser.newContext({ viewport, reducedMotion: reduced });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
    page.on(
      "console",
      (m) =>
        m.type() === "error" &&
        !/Failed to load resource|web-vitals/.test(m.text()) &&
        errors.push(m.text()),
    );
    await page.goto(
      `${base}/access-practice-lab/future-language/encounters/e35-library-helper?band=3-5&rive=off`,
    );
    await page.click('.fl-step-btn[data-fl-step="1"]');
    await page.waitForSelector("[data-fl-evaluate]");
    // Write mode so the plain textarea is the answer.
    const write = page.locator('[data-fl-mode="write"]');
    if (await write.count()) await write.click();
    await page.fill("[data-fl-draft]", DRAFT);
    check(
      `${label}: sure-meter shows three levels`,
      (await page.locator("[data-fl-sure]").count()) === 3,
    );
    await page.locator('[data-fl-sure="3"]').click();
    check(
      `${label}: sure choice is pressed`,
      (await page.locator('[data-fl-sure="3"]').getAttribute("aria-pressed")) === "true",
    );
    await page.click("[data-fl-evaluate]");
    await page.waitForSelector(".fl-feedback");
    check(
      `${label}: calibration message after test`,
      (await page.locator(".fl-calibration").count()) === 1,
    );
    check(
      `${label}: stretch chips offered`,
      (await page.locator("[data-fl-stretch]").count()) >= 2,
    );
    check(
      `${label}: sure-meter cleared for next try`,
      (await page.locator('[data-fl-sure][aria-pressed="true"]').count()) === 0,
    );
    check(`${label}: garden shows flowers`, (await page.locator(".fl-bloom").count()) >= 3);
    await page.click("[data-fl-more-try]");
    await page.click("[data-fl-curve-roll]");
    check(
      `${label}: curveball twist appears`,
      (await page.locator(".fl-curve-twist").count()) === 1,
    );
    await page.click('.fl-step-btn[data-fl-step="3"]');
    await page.locator("[data-fl-stretch]").first().click();
    const value = await page.inputValue("[data-fl-draft]");
    check(
      `${label}: chip appends the connector`,
      /^The plant grows tall (because|for example|so|also|and|but|first|then|finally) $/.test(
        value,
      ),
      JSON.stringify(value),
    );
    check(
      `${label}: cursor is in the answer`,
      await page.evaluate(() => document.activeElement?.matches("[data-fl-draft]")),
    );
    await page.fill(
      "[data-fl-draft]",
      `${value}it needs light, so it grows. For example, suddenly then it blooms and is tall.`,
    );
    await page.click("[data-fl-evaluate]");
    await page.waitForSelector(".fl-feedback");
    check(
      `${label}: curveball handled`,
      (await page.locator(".fl-curve-result.is-pass").count()) === 1,
    );
    const garden = JSON.parse(
      await page.evaluate(() => localStorage.getItem("accessPracticeLab:v1:flGarden") || "{}"),
    );
    check(
      `${label}: garden saved with a handled curveball`,
      garden.curveballs === 1,
      JSON.stringify(garden),
    );
    check(
      `${label}: no chips once a connector is used`,
      (await page.locator("[data-fl-stretch]").count()) === 0,
    );
    await page.click("[data-fl-garden-3d]");
    await page.waitForSelector("[data-fl-garden3d][data-ready]", { timeout: 20000 });
    const shotBytes = (await page.locator(".fl-garden3d-canvas").screenshot()).length;
    check(`${label}: 3D garden draws (not blank)`, shotBytes > 6000, String(shotBytes));
    await page.locator(".fl-garden3d-canvas").focus();
    await page.keyboard.press("ArrowRight");
    check(
      `${label}: 3D garden has a keyboard path`,
      (await page.locator(".fl-garden3d-canvas").getAttribute("aria-label")).includes("Arrow keys"),
    );
    if (reduced === "no-preference" && viewport.width > 800) {
      const card = page.locator(".fl-stage-card").first();
      const box = await card.boundingBox();
      await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.2);
      check(
        `${label}: stage tilts toward the pointer`,
        (await card.getAttribute("data-tilting")) !== null,
      );
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    check(`${label}: no horizontal overflow`, !overflow);
    await page.waitForTimeout(2500); // the character line reveals word by word; scan the settled page
    const r = await new AxeBuilder({ page })
      .include(".fl-mission-shell")
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    check(
      `${label}: axe serious/critical = 0`,
      bad.length === 0,
      bad
        .map(
          (v) =>
            v.id +
            ":" +
            v.nodes
              .slice(0, 3)
              .map((n) => n.target + " " + (n.any[0]?.message || ""))
              .join(" | "),
        )
        .join(" ; "),
    );
    check(`${label}: no console or page errors`, errors.length === 0, errors.join(" | "));
    await ctx.close();
  }
  // WebGL blocked: the flat garden stays and the 3D button says so plainly.
  const blocked = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  await blocked.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/i.test(type) ? null : real.call(this, type, ...rest);
    };
  });
  const bp = await blocked.newPage();
  await bp.goto(
    `${base}/access-practice-lab/future-language/encounters/e35-library-helper?band=3-5&rive=off`,
  );
  await bp.click('.fl-step-btn[data-fl-step="1"]');
  await bp.waitForSelector("[data-fl-evaluate]");
  if (await bp.locator('[data-fl-mode="write"]').count())
    await bp.locator('[data-fl-mode="write"]').click();
  await bp.fill("[data-fl-draft]", DRAFT);
  await bp.click("[data-fl-evaluate]");
  await bp.waitForSelector(".fl-feedback");
  await bp.click("[data-fl-more-try]");
  await bp.click("[data-fl-garden-3d]");
  await bp.waitForFunction(() =>
    /not available/.test(document.querySelector("[data-fl-garden3d]")?.textContent || ""),
  );
  check(
    "WebGL blocked: flat garden remains with a plain message",
    (await bp.locator(".fl-bloom").count()) >= 3,
  );
  await blocked.close();
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `${failed.length} FAILED` : `all ${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
