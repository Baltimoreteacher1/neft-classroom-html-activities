#!/usr/bin/env node
/**
 * The student world map (flag world_map, src/world-map/) and the Road to ACCESS path, in a real browser at 390, 820 and
 * 1280 for grades 4-5 and 6-8: every place is reachable with Tab and comes into view, drag / arrow keys / zoom move the
 * map without opening a place, Map / List is remembered, calm motion stops the picture, low-data mode opens the list,
 * axe WCAG 2.2 AA is clean, nothing overflows, and with the flag off both pages are the ones from before.
 * A missing browser is a SKIP locally and a FAIL in CI. SHOTS=<dir> saves screenshots. ONLY=look skips the checks.
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-world-map-e2e: SKIP — playwright / @axe-core/playwright is not installed.");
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
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) && existsSync(join(REPO_ROOT, "public", p)))
    file = join(REPO_ROOT, "public", p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (/^\/access-practice-lab\//.test(p) && !/\.[a-z0-9]+$/i.test(p))
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    else return res.writeHead(404), res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`access-world-map-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const check = (ok, msg) => {
  if (!ok) failures.push(msg);
  console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
};
const SHOTS = process.env.SHOTS;
const LOOK = process.env.ONLY === "look";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const PREFIX = "accessPracticeLab:v1";
/** A little real-shaped progress, so the tags have something true to say. */
const SEED = {
  [`${PREFIX}:games`]: {
    v: 1,
    sessions: {},
    history: [
      { id: "a", game: "x", band: "3-5", at: "2026-12-01" },
      { id: "b", game: "x", band: "6-8", at: "2026-12-01" },
    ],
    awards: [],
  },
  [`${PREFIX}:puzzle-den`]: {
    solved: { one: { stars: 2 }, two: { stars: 3 }, three: { stars: 1 } },
  },
  [`${PREFIX}:newsroom`]: { stories: { a: { w5: {} } } },
};
async function open(
  band,
  width,
  path,
  { pilot = true, seed = true, prefs = {}, extra = {}, reduced = false } = {},
) {
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: reduced ? "reduce" : "no-preference",
    hasTouch: width < 900,
  });
  await ctx.addInitScript(
    ([items, prefs]) => {
      try {
        if (localStorage.getItem("wm-seeded")) return;
        localStorage.setItem("wm-seeded", "1");
        localStorage.setItem(
          "accessPracticeLab:v1:prefs",
          JSON.stringify({ langChosen: true, ...prefs }),
        );
        for (const [k, v] of Object.entries(items))
          localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      } catch {}
    },
    [{ ...(seed ? SEED : {}), ...extra }, prefs],
  );
  const page = await ctx.newPage();
  const errors = [];
  // the static server has no bundler, so the optional web-vitals import cannot resolve; not a page error
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
  await page.goto(
    `${base}/access-practice-lab/${path}${path.includes("?") ? "&" : "?"}grades=${band}${pilot ? "&pilot=pilot-map" : ""}`,
    { waitUntil: "load" },
  );
  await page.waitForSelector("main#app > *", { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errors };
}
const PICK = { "3-5": "4-5", "6-8": "6-8" };
const home = (band, width, o) => open(band, width, `students?pick=${PICK[band]}`, o);
const shot = (page, name, sel) =>
  SHOTS &&
  (sel ? page.locator(sel).first() : page).screenshot({
    path: join(SHOTS, `${name}.png`),
    ...(sel ? {} : { fullPage: true }),
  });
const axe = async (page, sel, where) => {
  const r = await new AxeBuilder({ page })
    .include(sel)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  check(
    !r.violations.length,
    `${where}: axe clean${r.violations
      .map(
        (v) =>
          ` — ${v.id}: ${v.nodes
            .slice(0, 3)
            .map((n) => n.target)
            .join(", ")}`,
      )
      .join("")}`,
  );
};

for (const band of ["3-5", "6-8"])
  for (const width of [390, 820, 1280]) {
    const where = `${band} ${width}px`;
    const { ctx, page, errors } = await home(band, width);
    await page.waitForSelector("[data-wm-view]", { timeout: 15000 });
    await page.waitForTimeout(300);
    await shot(page, `map-${band}-${width}`, "[data-world-map]");
    if (!LOOK) {
      const places = page.locator("[data-wm-view] [data-map-place]");
      check((await places.count()) === 16, `${where}: 16 places`);
      check(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${where}: no sideways scroll`,
      );
      const clash = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect();
        const tags = [...document.querySelectorAll(".wm-tag")].map((t) => [
          t.innerText.split("\n")[0],
          box(t),
        ]);
        const out = [];
        tags.forEach(([a, p], i) =>
          tags
            .slice(i + 1)
            .forEach(
              ([b, q]) =>
                p.left < q.right - 1 &&
                q.left < p.right - 1 &&
                p.top < q.bottom - 1 &&
                q.top < p.bottom - 1 &&
                out.push(`${a} / ${b}`),
            ),
        );
        return out;
      });
      check(!clash.length, `${where}: no two name tags touch ${clash.join("; ")}`);
      check(
        await page
          .locator(".wm-tag")
          .evaluateAll((els) =>
            els.every(
              (el) =>
                Number.parseFloat(getComputedStyle(el.querySelector("strong")).fontSize) >= 16,
            ),
          ),
        `${where}: names are 16px or more`,
      );
      check(
        (await page.locator('[data-map-place="puzzles"] .wm-tag').innerText()).includes("3 done"),
        `${where}: saved progress shows in words`,
      );
      check(
        (await page.locator('[data-map-place="city"] .wm-tag').innerText()).includes("New"),
        `${where}: a place not visited says New`,
      );
      check(
        (await page.locator("[data-wm-view] .wm-start").count()) === 1,
        `${where}: one Start here`,
      );
      check(
        (await page.locator(".stu-choices").count()) === 0 &&
          (await page.locator("[data-student-assigned]").count()) === 1,
        `${where}: the map replaces the cards and assigned work stays`,
      );
      // keyboard: every place takes focus and is inside the window when it does
      await page.locator("[data-wm-view]").focus();
      const lost = [];
      for (let i = 0; i < 16; i++) {
        await page.keyboard.press("Tab");
        await page.waitForTimeout(width > 600 ? 320 : 40);
        const r = await page.evaluate(() => {
          const a = document.activeElement;
          const v = document.querySelector("[data-wm-view]").getBoundingClientRect();
          const t = a.querySelector?.(".wm-tag")?.getBoundingClientRect();
          return t
            ? {
                id: a.dataset.mapPlace,
                ok:
                  t.left >= v.left - 1 &&
                  t.right <= v.right + 1 &&
                  t.top >= v.top - 1 &&
                  t.bottom <= v.bottom + 1,
              }
            : { id: a.className, ok: false };
        });
        if (!r.ok) lost.push(r.id);
      }
      check(
        !lost.length,
        `${where}: Tab reaches all 16 places and brings each into view ${lost.join(", ")}`,
      );
      // zoom, then pan with the arrow keys and by dragging
      const at = () => page.locator("[data-wm-stage]").evaluate((el) => el.style.transform);
      await page.locator('[data-wm-zoom="1"]').click();
      await page.waitForTimeout(350);
      const a = await at();
      await page.locator("[data-wm-view]").focus();
      const seen = new Set([a]);
      for (const k of ["ArrowRight", "ArrowLeft", "ArrowLeft", "ArrowUp", "ArrowDown"]) {
        await page.keyboard.press(k);
        seen.add(await at());
      }
      const b = await at();
      check(seen.size > 2, `${where}: arrow keys pan the map`);
      await page.locator("[data-wm-view]").evaluate((el) => el.scrollIntoView({ block: "center" }));
      const v = await page.locator("[data-wm-view]").boundingBox();
      const url = page.url();
      const [cx, cy] = [v.x + v.width / 2, Math.max(60, v.y) + 200];
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 70, cy + 60, { steps: 6 });
      await page.mouse.up();
      check((await at()) !== b && page.url() === url, `${where}: dragging pans and opens nothing`);
      if (band === "3-5") await shot(page, `map-${band}-${width}-zoomed`, "[data-world-map]");
      await page.locator('[data-wm-zoom="-1"]').click();
      const small = await page
        .locator("[data-world-map] a, [data-world-map] button")
        .evaluateAll((els) =>
          els
            .map((el) => [el.innerText || el.ariaLabel, el.getBoundingClientRect()])
            .filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5))
            .map(([n]) => n),
        );
      check(!small.length, `${where}: controls are 44px ${small.join(", ")}`);
      await axe(page, "[data-world-map]", `${where} map`);
      // the list, and the choice is remembered
      await page.locator('[data-wm-pick="list"]').click();
      await page.waitForSelector(".wm-list");
      check(
        (await page.locator(".wm-list [data-map-place]").count()) === 16,
        `${where}: the list has the same 16 places`,
      );
      await page.waitForTimeout(350);
      await axe(page, "[data-world-map]", `${where} list`);
      await shot(page, `list-${band}-${width}`, "[data-world-map]");
      await page.reload({ waitUntil: "load" });
      await page.waitForSelector(".wm-list", { timeout: 15000 });
      check(true, `${where}: the list choice survives a reload`);
      await page.locator('[data-wm-pick="map"]').click();
      await page.waitForSelector("[data-wm-view]");
    }
    check(!errors.length, `${where}: no page errors ${errors[0] || ""}`);
    await ctx.close();
  }

// ── Road to ACCESS ───────────────────────────────────────────────────────────────────────────────────────────────
const road = JSON.parse(
  readFileSync(join(REPO_ROOT, "access-practice-lab/content/road.json"), "utf8"),
);
/** Finishes the first `n` weeks of a band's plan on the device, the way the activity player saves them. */
const index = JSON.parse(
  readFileSync(join(REPO_ROOT, "access-practice-lab/content/index.json"), "utf8"),
);
function finishedWeeks(band, n) {
  const ids = new Set(road[band].weeks.slice(0, n).flatMap((w) => w.activities));
  const out = {};
  for (const [domain, d] of Object.entries(index.bands[band].domains))
    for (const [level, L] of Object.entries(d.levels)) {
      const complete = L.activities.map((row) => row[0]).filter((id) => ids.has(id));
      if (complete.length)
        out[`${PREFIX}:${band === "6-8" ? "" : `g${band}:`}${domain}:${level}`] = { complete };
    }
  return out;
}
for (const band of ["3-5", "6-8"])
  for (const width of [390, 820, 1280]) {
    const where = `road ${band} ${width}px`;
    const { ctx, page, errors } = await open(band, width, "road", {
      extra: finishedWeeks(band, 3),
    });
    await page.waitForSelector("[data-road-path]", { timeout: 15000 });
    await page.waitForTimeout(300);
    await shot(page, `road-${band}-${width}`, "[data-road-path]");
    if (band === "3-5") await shot(page, `road-page-${width}`);
    if (!LOOK) {
      check(
        (await page.locator(".rp-stop a").count()) === 12,
        `${where}: 12 weeks, every one a link`,
      );
      check(
        (await page.locator(".rp-stamp").count()) === 3,
        `${where}: finished weeks carry a stamp`,
      );
      check((await page.locator(".rp-stop.is-now").count()) === 1, `${where}: this week is marked`);
      check(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${where}: no sideways scroll`,
      );
      const clash = await page.evaluate(() => {
        const tags = [...document.querySelectorAll(".rp-stop a")].map((t) => [
          t.innerText.split("\n")[1],
          t.querySelector(".rp-card").getBoundingClientRect(),
          t.querySelector(".rp-medal").getBoundingClientRect(),
        ]);
        const v = document.querySelector("[data-road-path]").getBoundingClientRect();
        const hit = (p, q) =>
          p.left < q.right - 1 &&
          q.left < p.right - 1 &&
          p.top < q.bottom - 1 &&
          q.top < p.bottom - 1;
        return [
          ...tags.flatMap(([a, p], i) =>
            tags
              .filter((_, j) => j !== i)
              .filter(([, q, n]) => hit(p, q) || hit(p, n))
              .map(([b]) => `${a} / ${b}`),
          ),
          ...tags
            .filter(([, p]) => p.left < v.left || p.right > v.right || p.bottom > v.bottom)
            .map(([a]) => `${a} cut off`),
        ];
      });
      check(!clash.length, `${where}: no stop covers another ${clash.join("; ")}`);
      await axe(page, "[data-road-path]", where);
      await page.locator('[data-road-week="12"]').focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () =>
          /\/road\/12/.test(location.pathname) &&
          /Bring the skills together/.test(document.querySelector("#weekTitle")?.textContent || ""),
        null,
        { timeout: 10000 },
      );
      check(
        (await page.locator(".rd-acts li").count()) === 4 &&
          (await page.locator("[data-copy$='/road/12?grades=" + band + "']").count()) === 1,
        `${where}: a week ahead opens with its playlist and link`,
      );
    }
    check(!errors.length, `${where}: no page errors ${errors[0] || ""}`);
    await ctx.close();
  }

if (!LOOK) {
  // calm motion: nothing runs, and there is no pause button to explain
  {
    const { ctx, page } = await home("3-5", 1280, { reduced: true });
    await page.waitForSelector("[data-wm-view]");
    await page.waitForTimeout(400);
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.effect?.target?.closest?.("[data-world-map]") &&
              a.effect.getTiming().iterations === Infinity,
          ).length,
    );
    check(
      running === 0 && (await page.locator("[data-wm-still]").count()) === 0,
      `calm motion: the map stands still (${running} running)`,
    );
    await ctx.close();
  }
  {
    const { ctx, page } = await home("3-5", 1280);
    await page.waitForSelector(".wm-view.is-live");
    const running = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              (a) =>
                a.effect?.target?.closest?.(".wm-view") &&
                a.effect.getTiming().iterations === Infinity,
            ).length,
      );
    const before = await running();
    await page.locator("[data-wm-still]").click();
    check(
      before > 0 && (await running()) === 0,
      `the pause button stops the moving pictures (${before} to 0)`,
    );
    await page.locator('[data-wm-view] [data-map-place="city"]').click();
    await page.waitForURL(/\/city/);
    await page.goBack();
    await page.waitForSelector("[data-wm-view]");
    check(
      !(await page.locator('[data-map-place="city"] .wm-tag').innerText()).includes("New"),
      "a place opened from the map is no longer New",
    );
    await ctx.close();
  }
  // turning a device redraws the map in its other shape without blinking it away, and at 1280 every name is whole
  for (const band of ["3-5", "6-8"]) {
    const { ctx, page } = await home(band, 1280);
    await page.waitForSelector("[data-wm-view]");
    await page.waitForTimeout(400);
    const cut = await page.evaluate(() => {
      const v = document.querySelector("[data-wm-view]").getBoundingClientRect();
      return [...document.querySelectorAll(".wm-tag")]
        .filter(
          (t) =>
            t.getBoundingClientRect().right > v.right || t.getBoundingClientRect().left < v.left,
        )
        .map((t) => t.innerText.split("\n")[0]);
    });
    check(!cut.length, `${band} 1280px: no name is cut off at the edge ${cut.join(", ")}`);
    await page.evaluate(() => {
      window.fades = 0;
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...a) {
        if (this.matches("[data-wm-body]")) window.fades++;
        return animate.apply(this, a);
      };
    });
    await page.setViewportSize({ width: 600, height: 900 });
    await page.waitForSelector(".wm-view.is-tall");
    check(
      (await page.evaluate(() => window.fades)) === 0,
      `${band}: a new screen shape does not blink the map`,
    );
    await ctx.close();
  }
  // low data opens the list first; a saved choice wins
  {
    const { ctx, page } = await home("3-5", 820, { extra: { "lp:a11y": { v: 1, lowData: true } } });
    await page.waitForSelector("[data-world-map]", { timeout: 15000 });
    check(
      (await page.locator(".wm-list").count()) === 1 &&
        (await page.locator(".wm-list .wm-art").count()) === 0,
      "low-data mode opens the list, without drawings",
    );
    await ctx.close();
  }
  // flag off, K-3 and languages
  {
    const { ctx, page } = await home("3-5", 1280, { pilot: false });
    await page.waitForSelector(".stu-choices", { timeout: 15000 });
    check(
      (await page.locator("[data-world-map]").count()) === 0 &&
        (await page.locator(".stu-skill").count()) === 6,
      "flag off: the choice cards are unchanged",
    );
    await page.goto(`${base}/access-practice-lab/road?grades=3-5`);
    await page.waitForSelector(".rd-map", { timeout: 15000 });
    check(
      (await page.locator("[data-road-path]").count()) === 0 &&
        (await page.locator(".rd-stop").count()) === 12,
      "flag off: the road page is unchanged",
    );
    await ctx.close();
  }
  {
    const { ctx, page } = await open("K", 1280, "students?pick=K");
    await page.waitForSelector(".stu-choices", { timeout: 15000 });
    check((await page.locator("[data-world-map]").count()) === 0, "kindergarten keeps its own hub");
    await ctx.close();
  }
  for (const lang of ["es", "bi"])
    for (const width of [390, 1280]) {
      const { ctx, page } = await home("3-5", width, { prefs: { lang } });
      await page.waitForSelector("[data-wm-view]", { timeout: 15000 });
      await page.waitForTimeout(300);
      await shot(page, `map-${lang}-${width}`, "[data-world-map]");
      check(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${lang} ${width}px: no sideways scroll`,
      );
      await ctx.close();
    }
}
await browser.close();
server.close();
if (failures.length) {
  console.error(`\naccess-world-map-e2e: ${failures.length} failure(s)\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("\naccess-world-map-e2e: all checks passed");
