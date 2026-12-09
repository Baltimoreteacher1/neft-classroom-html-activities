#!/usr/bin/env node
// Student Hub "From your teacher": the progress medallion (rive/progress/) over assigned work, in Chromium.
//   node tools/verify-rive-hub-progress-browser.mjs
// Seeds the lab's REAL saved state (class link, saved assignment list, activity records) and checks the host's words and
// numbers, the in-session stamp, ?rive=off, reduced motion, 390px, axe, console, and that nothing leaves the origin.
// A missing browser is a SKIP (exit 3 locally, 1 in CI), never a pass.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const LAB = "/access-practice-lab";
const HUB = `${LAB}/students?grades=3-5`;
const HOST = "[data-assigned-progress]";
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
const CODE = "ABC234";
const LIST = [
  ["g35-r-b-lemonade", "The Lemonade Stand", "2099-02-01"],
  ["g35-r-b-city-rain", "City Rain", "2020-01-01"], // long past: must change nothing the student sees
  ["g35-r-b-garden", "The Garden", null],
  ["g35-r-b-bridge", "The Bridge", null],
].map(([id, title, due]) => ({ id, title, due, path: `${LAB}/Reading/B/${id}?grades=3-5` }));

function serve() {
  const locate = (p) => {
    for (const f of [
      join(ROOT, p),
      join(ROOT, p, "index.html"),
      join(ROOT, `${p}.html`),
      ...(p.startsWith("/assets/fonts/") ? [join(ROOT, "public", p)] : []),
    ])
      if (existsSync(f) && statSync(f).isFile()) return f;
    return p.startsWith(`${LAB}/`) && !/\.[a-z0-9]+$/i.test(p)
      ? join(ROOT, `${LAB}/index.html`)
      : null;
  };
  const server = http.createServer((req, res) => {
    const file = locate(decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file) return res.writeHead(404).end();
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

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed += 1;
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
};
const published = () => {
  try {
    const a = JSON.parse(readFileSync(join(ROOT, "assets/rive/manifest.json"), "utf8")).assets
      ?.progress;
    return Boolean(a) && !a.watermarked;
  } catch {
    return false;
  }
};

async function main() {
  let chromium;
  let AxeBuilder;
  try {
    ({ chromium } = await import("playwright"));
    AxeBuilder = (await import("@axe-core/playwright")).default;
  } catch {
    console.log("SKIP verify-rive-hub-progress (playwright or axe not installed)");
    process.exit(process.env.CI ? 1 : 3);
  }
  const browser = await chromium.launch({ channel: "chrome" });
  const { server, base } = await serve();
  const isPublished = published();
  const origin = new URL(base).origin;
  const problems = { console: [], offOrigin: [], notFound: [] };

  /** A fresh page whose class link, saved list and finished activities are seeded; assignments served same-origin. */
  async function open({
    done = [],
    list = LIST,
    joined = true,
    query = "",
    reduced = false,
    width = 1280,
  } = {}) {
    const ctx = await browser.newContext({
      viewport: { width, height: 900 },
      ...(reduced ? { reducedMotion: "reduce" } : {}),
    });
    const page = await ctx.newPage();
    page.on(
      "console",
      (m) =>
        ["error", "warning"].includes(m.type()) &&
        problems.console.push(`${m.type()}: ${m.text()}`),
    );
    page.on("response", (r) => r.status() === 404 && problems.notFound.push(r.url()));
    // assets/nt-web-vitals.js imports the bare specifier "web-vitals", which only the production bundle resolves; this
    // static server cannot, so that one known error is not the hub's.
    page.on(
      "pageerror",
      (e) => !/"web-vitals"/.test(e.message) && problems.console.push(`pageerror: ${e.message}`),
    );
    page.on(
      "request",
      (r) =>
        !r.url().startsWith(origin) &&
        !/^(data|blob):/.test(r.url()) &&
        problems.offOrigin.push(r.url()),
    );
    const state = { list };
    await page.route("**/api/**", (route) => {
      const u = route.request().url();
      const body = /\/info\?/.test(u)
        ? { ok: true, assignments: state.list }
        : { ok: false, error: "offline" };
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    });
    await page.goto(`${base}${LAB}/`);
    await page.evaluate(
      async ([done, list, joined, code]) => {
        const store = await import("/access-practice-lab/src/store.js");
        if (joined) {
          localStorage.setItem(
            "accessPracticeLabClass:v1:link",
            JSON.stringify({
              code,
              studentId: "s0123456789",
              studentKey: "KEY23456",
              alias: "Reader 7",
              title: "Room 12",
            }),
          );
          localStorage.setItem(
            "accessPracticeLabClass:v1:assignments",
            JSON.stringify({ code, list }),
          );
        }
        localStorage.setItem(
          store.progressKey("3-5", "Reading", "B"),
          JSON.stringify({ complete: done, results: {} }),
        );
      },
      [done, list, joined, CODE],
    );
    await page.goto(`${base}${HUB}${query}`);
    return { ctx, page, state };
  }

  const settled = (page) =>
    page
      .waitForFunction(
        (sel) => ["on", "fallback"].includes(document.querySelector(sel)?.dataset.rive),
        HOST,
        { timeout: 10000 },
      )
      .catch(() => {});
  const host = (page) =>
    page.evaluate((sel) => {
      const h = document.querySelector(sel);
      if (!h) return null;
      const svg = h.querySelector("svg");
      return {
        label: h.getAttribute("aria-label"),
        role: h.getAttribute("role"),
        progress: Number(h.dataset.progress),
        level: Number(h.dataset.level),
        stamp: h.dataset.stamp || "",
        rive: h.dataset.rive || "",
        reason: h.dataset.riveReason || "",
        canvas: Boolean(h.querySelector("canvas")),
        svgVisible: Boolean(
          svg && getComputedStyle(svg).opacity !== "0" && svg.getBoundingClientRect().width > 0,
        ),
        focusable: h.querySelectorAll(
          "a,button,input,select,textarea,[tabindex]:not([tabindex='-1'])",
        ).length,
        caption: h
          .closest("figure")
          ?.querySelector("figcaption")
          ?.textContent.trim()
          .replace(/\s+/g, " "),
        panelText: document.querySelector(".stu-teacher")?.textContent.replace(/\s+/g, " "),
        cards: document.querySelectorAll("[data-student-assigned-item]").length,
        key: h.dataset.assignedProgress,
      };
    }, HOST);
  const axe = async (page, label) => {
    const r = await new AxeBuilder({ page })
      .include(".stu-teacher")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    check(
      `axe (${label}): no serious/critical violations`,
      bad.length === 0,
      bad.map((v) => v.id).join(", "),
    );
  };

  try {
    // 1. 0 of N, k of N, all done.
    for (const [name, done, want] of [
      [
        "0 of 4",
        [],
        { progress: 0, level: 0, text: "From your teacher: 0 of 4 done", caption: "0 of 4 done" },
      ],
      [
        "2 of 4",
        [LIST[0].id, LIST[2].id],
        { progress: 0.5, level: 2, text: "From your teacher: 2 of 4 done", caption: "2 of 4 done" },
      ],
      [
        "4 of 4",
        LIST.map((a) => a.id),
        { progress: 1, level: 3, text: "From your teacher: 4 of 4 done", caption: "4 of 4 done" },
      ],
    ]) {
      const { ctx, page } = await open({ done });
      await page.waitForSelector(HOST, { timeout: 15000 });
      await page.locator(HOST).evaluate((el) => el.scrollIntoView());
      await settled(page);
      const h = await host(page);
      check(
        `${name}: host numbers, words and caption follow the saved work`,
        h?.role === "img" &&
          h.progress === want.progress &&
          h.level === want.level &&
          h.label === want.text &&
          h.caption === want.caption,
        JSON.stringify(h),
      );
      check(
        `${name}: no due date, overdue or score text in the panel`,
        !/overdue|late|streak|score|rank|%/i.test(h.panelText.replace(/Due [A-Z][a-z]+ \d+/g, "")),
        h.panelText,
      );
      check(
        `${name}: first look of a session never stamps; no focusable control inside`,
        h.stamp === "" && h.focusable === 0,
      );
      if (isPublished)
        check(`${name}: Rive mounts over the SVG`, h.rive === "on" && h.canvas, JSON.stringify(h));
      else
        check(
          `${name}: SVG stays (asset not published or watermarked)`,
          h.rive === "fallback" && h.svgVisible && !h.canvas,
          JSON.stringify(h),
        );
      if (name === "2 of 4") await axe(page, "hub, 2 of 4");
      await ctx.close();
    }

    // 2. A finished assignment while the hub is open elsewhere in the app stamps once, and only then.
    {
      const { ctx, page } = await open({ done: [LIST[0].id] });
      await page.waitForSelector(HOST, { timeout: 15000 });
      await settled(page);
      await page.evaluate(async () => {
        const store = await import("/access-practice-lab/src/store.js");
        localStorage.setItem(
          store.progressKey("3-5", "Reading", "B"),
          JSON.stringify({ complete: ["g35-r-b-lemonade", "g35-r-b-garden"], results: {} }),
        );
      });
      await page.evaluate(() => {
        window.__mark = 1;
      });
      await page
        .getByRole("link", { name: /My class|See \d+ more/ })
        .first()
        .click();
      await page.waitForFunction(() => !document.querySelector("[data-assigned-progress]"), null, {
        timeout: 8000,
      });
      await page.goBack();
      await page.waitForSelector(HOST, { timeout: 15000 });
      await settled(page);
      const two = await host(page);
      check(
        "stamp: a newly finished assignment (1 -> 2) stamps in the same session",
        two?.stamp === "earned" && two.progress === 0.5,
        JSON.stringify(two),
      );
      await page
        .getByRole("link", { name: /My class|See \d+ more/ })
        .first()
        .click();
      await page.waitForFunction(() => !document.querySelector("[data-assigned-progress]"), null, {
        timeout: 8000,
      });
      await page.goBack();
      await page.waitForSelector(HOST, { timeout: 15000 });
      await settled(page);
      const again = await host(page);
      check(
        "stamp: coming back with nothing new does not stamp again",
        again?.stamp === "" && again.progress === 0.5,
        JSON.stringify(again),
      );
      await ctx.close();
    }

    // 3. Nothing assigned / not joined: nothing new is rendered.
    for (const [name, opts] of [
      ["joined, nothing assigned", { list: [] }],
      ["not joined", { joined: false }],
    ]) {
      const { ctx, page } = await open(opts);
      await page.waitForSelector(".stu-teacher", { timeout: 15000 });
      await page.waitForTimeout(800);
      check(
        `${name}: no medallion, no canvas`,
        (await page.locator(`${HOST}, .stu-progress, .stu-teacher canvas`).count()) === 0,
      );
      await ctx.close();
    }

    // 4. ?rive=off and reduced motion: same words, same numbers, SVG only.
    const base2 = await (async () => {
      const { ctx, page } = await open({ done: [LIST[0].id, LIST[2].id] });
      await page.waitForSelector(HOST, { timeout: 15000 });
      await settled(page);
      const h = await host(page);
      await ctx.close();
      return h;
    })();
    for (const [name, opts] of [
      ["?rive=off", { query: "&rive=off" }],
      ["reduced motion", { reduced: true }],
    ]) {
      const { ctx, page } = await open({ done: [LIST[0].id, LIST[2].id], ...opts });
      await page.waitForSelector(HOST, { timeout: 15000 });
      await settled(page);
      await page.waitForTimeout(300);
      const h = await host(page);
      check(
        `${name}: SVG and words identical to the default view, no canvas`,
        h?.rive === "fallback" &&
          h.reason === "not-allowed" &&
          !h.canvas &&
          h.svgVisible &&
          h.label === base2.label &&
          h.caption === base2.caption &&
          h.progress === base2.progress &&
          h.panelText === base2.panelText,
        JSON.stringify(h),
      );
      await ctx.close();
    }

    // 5. 390px and Spanish.
    {
      const { ctx, page } = await open({ done: [LIST[0].id], width: 390 });
      await page.waitForSelector(HOST, { timeout: 15000 });
      await settled(page);
      const r = await page.evaluate((sel) => {
        const f = document.querySelector(sel)?.closest("figure")?.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          inside: Boolean(f && f.left >= 0 && f.right <= document.documentElement.clientWidth),
        };
      }, HOST);
      check(
        "390px: no horizontal overflow, medallion inside the viewport",
        r.overflow <= 1 && r.inside,
        JSON.stringify(r),
      );
      await axe(page, "hub, 390px");
      await page.evaluate(() => {
        const k = "accessPracticeLab:v1:prefs";
        localStorage.setItem(
          k,
          JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || "{}"), lang: "es" }),
        );
      });
      await page.reload();
      await page.waitForSelector(HOST, { timeout: 15000 });
      check(
        "Spanish: the host says it in Spanish",
        (await host(page))?.label === "De tu maestro o maestra: 1 de 4 hechas",
        (await host(page))?.label,
      );
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  check(
    "console and page errors: none",
    problems.console.length === 0,
    `${problems.console.slice(0, 2).join(" | ")} 404s: ${[...new Set(problems.notFound)].slice(0, 4).join(" ")}`,
  );
  check(
    "no request leaves the origin",
    problems.offOrigin.length === 0,
    problems.offOrigin.slice(0, 3).join(" "),
  );
  console.log(failed ? `\n${failed} FAILED` : "\nall ok");
  process.exit(failed ? 1 : 0);
}
main();
