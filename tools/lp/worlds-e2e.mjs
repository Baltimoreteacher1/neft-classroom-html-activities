// Language Worlds in a real browser (headless Chromium with software WebGL). Run from the repository root:
//   node tools/lp/worlds-e2e.mjs
// Idea Architect on one writing set per Key Language Use: the blueprint follows the draft, the 3D view opens and draws,
// the tour reads the draft back in order, the keyboard turns the view without scrolling the page, the 3D view can be
// turned off and stays off, a device with no WebGL keeps the full blueprint, calm motion works, axe finds nothing
// serious, nothing overflows at 390 px, and no request carries the student's words.
import assert from "node:assert/strict";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { chromium } from "playwright";
import { startServer } from "./server.mjs";

const ROOT = new URL("../../", import.meta.url).pathname;
/** The Practice Lab from the source tree, with its SPA fallback (as tools/access-museum-living-e2e.mjs serves it). */
function labServer() {
  const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
  };
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(ROOT, p.endsWith("/") ? `${p}index.html` : p);
    if (!existsSync(file) || statSync(file).isDirectory()) {
      if (p.startsWith("/access-practice-lab/") && !/\.[a-z0-9]+$/i.test(p))
        file = join(ROOT, "access-practice-lab/index.html");
      else {
        res.writeHead(404);
        return res.end();
      }
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((r) =>
    srv.listen(0, () => r({ srv, origin: `http://localhost:${srv.address().port}` })),
  );
}

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const { base, server } = await startServer({ port: 0 });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});

const SETS = [
  {
    path: "/practice/grades-6-8/writing/pick-the-best-fundraiser/",
    layout: "bridge",
    draft:
      "I think our class should choose Plan B. Plan B earns $210 in profit. Some people say a car wash is hard work. " +
      "However, we can work in teams SYNTHETIC_ARCH. For these reasons, Plan B is the best choice.",
    built: ["claim", "pillars", "stones", "wind", "close"],
  },
  {
    path: "/practice/grades-6-8/writing/why-ice-melts-faster/",
    layout: "gears",
    draft:
      "Ice melts in the sun. Then it turns into water. The water warms up because the sun heats it SYNTHETIC_ARCH.",
    built: ["gears", "links", "lamp"],
  },
  {
    path: "/practice/grades-6-8/writing/rivers-and-early-cities/",
    layout: "tower",
    draft:
      "Rivers helped early cities grow. Farmers used river water for crops SYNTHETIC_ARCH. " +
      "For example, Egypt grew wheat by the Nile. Without these rivers, early cities could not have grown.",
    built: ["base", "floors", "balconies", "roof"],
  },
  {
    path: "/practice/grades-4-5/writing/journey-on-the-map/",
    layout: "trail",
    draft:
      "First, I left the station SYNTHETIC_ARCH. Next, I walked past the park. Finally, I found the museum and felt proud.",
    built: ["stones", "signs", "lanterns", "home"],
  },
];

async function open(width, opts = {}) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: opts.motion || "no-preference",
  });
  const errors = [];
  const requests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    // The local server has no anonymous-signals API; production does. Anything else is a real error.
    if (m.type() === "error" && !/status of 404/.test(m.text())) errors.push(m.text());
  });
  page.on("request", (r) => requests.push(r.url() + (r.postData() || "")));
  if (opts.noWebgl)
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return /webgl/.test(kind) ? null : get.call(this, kind, ...rest);
      };
    });
  return { page, errors, requests };
}

async function axeSerious(page, selector) {
  // Evaluated over the DevTools protocol, so the page's strict CSP stays on for everything the page itself runs.
  await page.evaluate(AXE);
  return page.evaluate(async (sel) => {
    const r = await window.axe.run(document.querySelector(sel), { resultTypes: ["violations"] });
    return r.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map((v) => `${v.id}: ${v.help}`);
  }, selector);
}

let passed = 0;
try {
  for (const set of SETS) {
    for (const [width, motion] of [
      [1440, "no-preference"],
      [390, "reduce"],
    ]) {
      const { page, errors, requests } = await open(width, { motion });
      await page.goto(base + set.path);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      const area = page.locator("[data-text]").first();
      await area.fill(set.draft);
      const panel = page.locator(".lw-arch").first();
      await panel.waitFor();
      assert.equal(await panel.getAttribute("data-layout"), set.layout, set.path);
      for (const id of set.built)
        await panel.locator(`.lw-part.is-built[data-part="${id}"]`).waitFor({ timeout: 5000 });
      // The blueprint names the student's own words.
      assert.match(await panel.locator(".lw-blueprint").innerText(), /“|\d/);
      await panel.scrollIntoViewIfNeeded();
      await page.waitForSelector(".lw-arch.has-3d canvas", { timeout: 25000 });
      await page.waitForTimeout(motion === "reduce" ? 300 : 1200);
      const shot = await panel.locator(".lw-viewport").screenshot();
      assert.ok(
        shot.length > 30000,
        `${set.path} @${width}: the 3D view looks blank (${shot.length} bytes)`,
      );
      // Tour: the draft read back in order, one part at a time.
      await panel.locator("[data-lw-tour]:visible").first().click();
      assert.match(await panel.locator("[data-lw-tourline]").innerText(), /Part 1 of \d+/);
      await panel.locator("[data-lw-next]").click();
      assert.match(await panel.locator("[data-lw-tourline]").innerText(), /Part 2 of \d+/);
      await panel.locator("[data-lw-endtour]").click();
      assert.equal(await panel.locator("[data-lw-tourbox]").isHidden(), true);
      // Keyboard: arrows turn the view and do not scroll the page.
      await panel.locator("canvas").focus();
      const y = await page.evaluate(() => scrollY);
      for (const k of ["ArrowLeft", "ArrowLeft", "ArrowUp", "+", "-", "Home"])
        await page.keyboard.press(k);
      assert.equal(await page.evaluate(() => scrollY), y, "arrow keys scrolled the page");
      // Accessibility, layout and privacy.
      assert.deepEqual(await axeSerious(page, ".lw-arch"), [], `${set.path} @${width}`);
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        "horizontal overflow",
      );
      assert.ok(
        !requests.some((r) => r.includes("SYNTHETIC_ARCH")),
        "a request carried the student's words",
      );
      assert.deepEqual(errors, [], `${set.path} @${width}`);
      await page.close();
      passed++;
    }
  }

  // Listening Room: who is talking, in 3D and in words, following the Listening Stage.
  for (const [width, motion] of [
    [1280, "no-preference"],
    [390, "reduce"],
  ]) {
    const { page, errors } = await open(width, { motion });
    await page.goto(`${base}/practice/grades-4-5/listening/town-project-choice/`);
    const room = page.locator(".lw-room").first();
    await room.waitFor({ timeout: 25000 });
    assert.equal(await room.getAttribute("data-prop"), "town");
    assert.equal(
      await room.locator("[data-room-replay]").count(),
      3,
      "one replay button per speaker",
    );
    await room.scrollIntoViewIfNeeded();
    await page.waitForSelector(".lw-room .lw-stage canvas", { timeout: 25000 });
    // Line 3 (Kenji): the room names the speaker and lists the line under him, without its words.
    await page.locator('.line-dot[data-line="2"]').click();
    await page.waitForFunction(() =>
      /Kenji/.test(document.querySelector(".lw-room [data-lw-now]")?.textContent || ""),
    );
    const rows = await room.locator(".lw-cast-row").allInnerTexts();
    assert.ok(
      rows.some((r) => /Kenji/.test(r) && /lines 3\b/.test(r)),
      rows.join(" | "),
    );
    await page.waitForTimeout(motion === "reduce" ? 300 : 1000);
    const shot = await room.locator(".lw-viewport").screenshot();
    // The phone viewport is a quarter of the area, so its PNG is smaller; both far exceed a blank frame.
    assert.ok(
      shot.length > (width < 600 ? 15000 : 30000),
      `the 3D room looks blank at ${width}px (${shot.length} bytes)`,
    );
    assert.deepEqual(await axeSerious(page, ".lw-room"), []);
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "horizontal overflow",
    );
    assert.deepEqual(errors, []);
    await page.close();
    passed++;
  }

  // Turning the 3D view off is remembered on this device; the blueprint stays.
  {
    const { page, errors } = await open(1280);
    await page.goto(base + SETS[0].path);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const panel = page.locator(".lw-arch").first();
    await panel.scrollIntoViewIfNeeded();
    await page.waitForSelector(".lw-arch.has-3d canvas", { timeout: 25000 });
    await panel.locator("[data-lw-hide]").click();
    assert.equal(await panel.locator("canvas").count(), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem("lp:worlds:3d")), "off");
    await page.reload();
    await page.locator(".lw-arch").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    assert.equal(
      await page.locator(".lw-arch canvas").count(),
      0,
      "3D opened although the student turned it off",
    );
    await page.locator(".lw-arch [data-lw-open]").first().click();
    await page.waitForSelector(".lw-arch.has-3d canvas", { timeout: 25000 });
    assert.deepEqual(errors, []);
    await page.close();
    passed++;
  }

  // No WebGL: no 3D button, a plain note, and the whole blueprint.
  {
    const { page, errors } = await open(1280, { noWebgl: true });
    await page.goto(base + SETS[0].path);
    await page.locator("[data-text]").first().fill(SETS[0].draft);
    const panel = page.locator(".lw-arch").first();
    await panel.scrollIntoViewIfNeeded();
    await panel.locator('.lw-part.is-built[data-part="close"]').waitFor();
    assert.equal(await panel.locator("[data-lw-open]").isHidden(), true);
    assert.match(await panel.locator("[data-lw-note]").innerText(), /cannot show the 3D view/);
    assert.equal(await panel.locator("canvas").count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    passed++;
  }
  // The Practice Lab's writing activities get the same panel under the draft box.
  {
    const { srv, origin } = await labServer();
    const { page, errors, requests } = await open(1280);
    page.removeAllListeners("console");
    page.on("console", (m) => {
      if (m.type() === "error" && !/404|web-vitals|favicon/.test(m.text())) errors.push(m.text());
    });
    errors.length = 0;
    page.removeAllListeners("pageerror");
    page.on("pageerror", (e) => {
      if (!/web-vitals/.test(e.message)) errors.push(e.message);
    });
    await page.goto(
      `${origin}/access-practice-lab/Writing/C/68p-w-c-argue-class-garden?grades=6-8`,
    );
    const area = page.locator("textarea[data-note]").first();
    await area.waitFor({ timeout: 30000 });
    await area.fill(SETS[0].draft);
    const panel = page.locator(".lw-arch").first();
    await panel.waitFor({ timeout: 15000 });
    assert.equal(await panel.getAttribute("data-layout"), "bridge");
    await panel.locator('.lw-part.is-built[data-part="claim"]').waitFor({ timeout: 5000 });
    assert.equal(await page.locator(".lw-arch").count(), 1, "one panel under the draft");
    await panel.scrollIntoViewIfNeeded();
    await page.waitForSelector(".lw-arch.has-3d canvas", { timeout: 25000 });
    assert.equal(await area.inputValue(), SETS[0].draft, "the draft is untouched");
    assert.ok(
      !requests.some((r) => r.includes("SYNTHETIC_ARCH")),
      "a request carried the student's words",
    );
    assert.deepEqual(errors, []);
    await page.close();
    srv.close();
    passed++;
  }
  console.log(
    `PASS worlds: ${passed} journeys (Idea Architect, 4 structures, desktop and 390 px calm, off switch, no WebGL, Practice Lab writing)`,
  );
} finally {
  await browser.close();
  server.close();
}
