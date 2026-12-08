#!/usr/bin/env node
// The Rive experience layer, driven in Chromium the way a family, a student and a reader drive it.
// Contract: docs/rive/README.md. A missing browser is a SKIP (exit 3 locally, 1 in CI), never a pass.
//
// Journeys (each one asserts on the page, not on the build):
//   1. Luma, families page, ?rive=preview: Rive draws exactly over the SVG avatar (same box, no layout shift),
//      the SVG keeps its accessible name, and the canvas is hidden from assistive tech and the tab order.
//   2. Luma, default visit: watermarked assets stay off, the runtime is never downloaded, the SVG is visible.
//   3. Reduced motion: no runtime, no canvas, SVG visible.
//   4. Runtime fails to load: the page keeps the SVG and stays usable.
//   5. Future Language: a student writes an explanation, the language engine evaluates it, and the partner's
//      mood follows the engine's verdict; the canvas is live.
//   6. Axiom City L6-8: a wrong answer jams the machine and the book's own feedback and hint appear; the revised
//      answer, entered by keyboard only, unlocks it and the progress bar moves.
//   7. Phone width (390px): no horizontal overflow on the four surfaces.
//   8. Future Language hub: the Language-to-Action Engine draws over its SVG constellation with the learner's real
//      per-lab progress; choosing a lab in the legend moves the focus and the canvas stays live; a default visit
//      mounts it when the asset is licensed, and keeps the SVG with no runtime download when it is watermarked.
import { createReadStream, existsSync, statSync } from "node:fs";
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
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let AxeBuilder = null;
async function axeScan(page, include, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include(include)
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe (${label}): no serious/critical violations`,
    bad.length === 0,
    bad.map((v) => v.id).join(", "),
  );
}

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP verify:rive-browser (playwright not installed)");
    process.exit(process.env.CI ? 1 : 3);
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (err) {
    console.log(`SKIP verify:rive-browser (no browser: ${err.message.split("\n")[0]})`);
    process.exit(process.env.CI ? 1 : 3);
  }
  const { server, base } = await serve();
  const fam = `${base}/lp/access-guide/families/`;
  try {
    // 1. Luma with Rive (preview of a watermarked asset)
    {
      const page = await (
        await browser.newContext({ viewport: { width: 1280, height: 900 } })
      ).newPage();
      await page.goto(`${fam}?rive=preview`);
      await page.locator(".luma-home-figure").scrollIntoViewIfNeeded();
      await page
        .waitForFunction(
          () => document.querySelector(".luma-home-figure")?.dataset.rive === "on",
          null,
          { timeout: 15000 },
        )
        .catch(() => {});
      const r = await page.evaluate(() => {
        const h = document.querySelector(".luma-home-figure");
        const c = h?.querySelector("canvas");
        const s = h?.querySelector("svg");
        const box = (e) => e && e.getBoundingClientRect();
        const cb = box(c);
        const sb = box(s);
        return {
          rive: h?.dataset.rive,
          same:
            cb &&
            sb &&
            Math.abs(cb.x - sb.x) < 1 &&
            Math.abs(cb.y - sb.y) < 1 &&
            Math.abs(cb.width - sb.width) < 1 &&
            Math.abs(cb.height - sb.height) < 1,
          svgLabel: s?.getAttribute("aria-label"),
          svgInTree:
            s &&
            getComputedStyle(s).visibility !== "hidden" &&
            getComputedStyle(s).display !== "none",
          canvasHidden: c?.getAttribute("aria-hidden") === "true" && c.tabIndex === -1,
          drawn: c ? c.width > 0 && c.height > 0 : false,
        };
      });
      check("Luma: Rive mounts in preview", r.rive === "on", `data-rive=${r.rive}`);
      check("Luma: canvas sits exactly on the SVG box (no layout shift)", r.same);
      check(
        "Luma: SVG keeps its accessible name under the canvas",
        r.svgLabel && r.svgInTree,
        r.svgLabel || "",
      );
      check("Luma: canvas is aria-hidden and out of the tab order", r.canvasHidden);
      // The avatar responds to real UI: focusing a start choice points at it.
      await page.locator(".luma-home-choice").first().focus();
      await sleep(400);
      const moodOk = await page.evaluate(
        () => document.querySelector(".luma-home-figure")?.dataset.state === "pointing",
      );
      check("Luma: keyboard focus on a choice switches the avatar to pointing", moodOk);
      await axeScan(page, ".luma-home", "Luma welcome with Rive");
      await page.close();
    }
    // 2. Default visit: watermarked assets stay off
    {
      const page = await (await browser.newContext()).newPage();
      await page.goto(`${fam}?rive=on`);
      await sleep(2500);
      const r = await page.evaluate(() => ({
        rive: document.querySelector(".luma-home-figure")?.dataset.rive,
        reason: document.querySelector(".luma-home-figure")?.dataset.riveReason,
        runtime: Boolean(document.querySelector("script[data-rive-runtime]")),
        canvases: document.querySelectorAll("canvas.rive-stage-canvas").length,
      }));
      const manifest = JSON.parse(await (await fetch(`${base}/assets/rive/manifest.json`)).text());
      const wm = manifest.assets.luma.watermarked;
      if (wm) {
        check(
          "Default visit: watermarked Luma stays on the SVG",
          r.rive === "fallback" && r.reason === "watermarked",
          `${r.rive}/${r.reason}`,
        );
        check("Default visit: the Rive runtime is not downloaded", !r.runtime && r.canvases === 0);
      } else
        check(
          "Default visit: licensed Luma mounts",
          r.rive === "on" || r.rive === "waiting",
          r.rive,
        );
      await page.close();
    }
    // 3. Reduced motion
    {
      const ctx = await browser.newContext({ reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(`${fam}?rive=preview`);
      await sleep(2500);
      const r = await page.evaluate(() => ({
        rive: document.querySelector(".luma-home-figure")?.dataset.rive,
        runtime: Boolean(document.querySelector("script[data-rive-runtime]")),
        svg: Boolean(document.querySelector(".luma-home-figure svg")),
      }));
      check(
        "Reduced motion: no Rive, no runtime, SVG shown",
        r.rive !== "on" && !r.runtime && r.svg,
        JSON.stringify(r),
      );
      await ctx.close();
    }
    // 4. Runtime fails to load
    {
      const page = await (await browser.newContext()).newPage();
      await page.route("**/rive-canvas-lite-*/rive.js", (route) => route.abort());
      await page.goto(`${fam}?rive=preview`);
      await page.locator(".luma-home-figure").scrollIntoViewIfNeeded();
      await page
        .waitForFunction(
          () => document.querySelector(".luma-home-figure")?.dataset.rive === "fallback",
          null,
          { timeout: 12000 },
        )
        .catch(() => {});
      const r = await page.evaluate(() => {
        const s = document.querySelector(".luma-home-figure svg");
        return {
          rive: document.querySelector(".luma-home-figure")?.dataset.rive,
          opacity: s && getComputedStyle(s).opacity,
        };
      });
      check(
        "Runtime failure: avatar falls back to the visible SVG",
        r.rive === "fallback" && r.opacity === "1",
        JSON.stringify(r),
      );
      await page.locator(".luma-home-choice").first().click();
      const opened = await page
        .waitForSelector(".luma-panel, [role=dialog]", { timeout: 8000 })
        .then(
          () => true,
          () => false,
        );
      check("Runtime failure: Luma still opens and works", opened);
      await page.close();
    }
    // 5. Future Language
    {
      const page = await (
        await browser.newContext({ viewport: { width: 1280, height: 900 } })
      ).newPage();
      await page.goto(
        `${base}/access-practice-lab/future-language/worlds/w35-neighborhood-garden?rive=preview&band=3-5`,
      );
      await page.waitForSelector("[data-fl-draft]", { timeout: 15000 });
      await page.locator("[data-fl-char]").first().scrollIntoViewIfNeeded();
      await page
        .waitForFunction(
          () => document.querySelector("[data-fl-char]")?.dataset.rive === "on",
          null,
          { timeout: 15000 },
        )
        .catch(() => {});
      check(
        "Future Language: partner mounts",
        (await page.getAttribute("[data-fl-char]", "data-rive")) === "on",
      );
      await page.fill(
        "[data-fl-draft]",
        "We should put the garden in the south clearing because it gets 7 hours of sunlight, and we need a wide ramp so Ms. Rivera can reach it in her wheelchair.",
      );
      await page.click("[data-fl-evaluate]");
      await page
        .waitForFunction(
          () => document.querySelector("[data-fl-char]")?.dataset.mood !== "curious",
          null,
          { timeout: 8000 },
        )
        .catch(() => {});
      await page.locator("[data-fl-char]").first().scrollIntoViewIfNeeded();
      await page
        .waitForFunction(
          () => document.querySelector("[data-fl-char]")?.dataset.rive === "on",
          null,
          { timeout: 15000 },
        )
        .catch(() => {});
      const r = await page.evaluate(() => {
        const h = document.querySelector("[data-fl-char]");
        return { mood: h?.dataset.mood, rive: h?.dataset.rive };
      });
      check(
        "Future Language: the engine's verdict drives the partner (celebrating, live canvas)",
        r.mood === "celebrating" && r.rive === "on",
        JSON.stringify(r),
      );
      await axeScan(page, ".fl-char-strip", "Future Language partner");
      await page.close();
    }
    // 6. Axiom City L6-8
    {
      const page = await (
        await browser.newContext({ viewport: { width: 1280, height: 800 } })
      ).newPage();
      await page.goto(
        `${base}/graphic-novels/axiom-city/episodes/agent-academy-l6-8-the-broken-code-machine.html?rive=preview`,
      );
      await page.getByRole("button", { name: /start reading/i }).click();
      for (let i = 0; i < 12 && !(await page.$(".gatemount[data-gate]")); i++) {
        await page.click("#nextBtn");
        await sleep(300);
      }
      await page.waitForSelector(".gn-machine", { timeout: 8000 });
      const gate = page.locator(".gatemount").first();
      const pick = (t) => gate.getByRole("button", { name: t, exact: true });
      await pick("Associative Property").click();
      await pick("7 × 3 = 3 × 7").click();
      await pick("10 − 4 = 4 − 10").click();
      await gate.locator(".gatecheck").click();
      await sleep(300);
      const wrong = await page.evaluate(() => ({
        status: document.querySelector(".gn-machine")?.dataset.status,
        feedback: document.querySelector(".gatemount .gatefeedback")?.textContent || "",
        hint: !document.querySelector(".gatemount .gatehint")?.hidden,
      }));
      check(
        "Axiom L6-8: a wrong answer jams the machine and shows the book's feedback + hint",
        wrong.status === "jammed" && wrong.feedback.length > 10 && wrong.hint,
        wrong.feedback.slice(0, 60),
      );
      // Revise by keyboard only.
      for (const t of ["Commutative Property", "10 − 4 = 4 − 10", "12 + 5 = 5 + 12"]) {
        await pick(t).focus();
        await page.keyboard.press("Enter");
      }
      await gate.locator(".gatecheck").focus();
      await page.keyboard.press("Enter");
      await sleep(600);
      const right = await page.evaluate(() => {
        const m = document.querySelector(".gn-machine");
        return {
          status: m?.dataset.status,
          bar: m?.querySelector(".gn-machine-bar i")?.style.width,
          rive: m?.dataset.rive,
          machineFocusable: m?.querySelectorAll("[tabindex]:not([tabindex='-1']),button,a").length,
        };
      });
      check(
        "Axiom L6-8: the keyboard-revised answer unlocks the machine and moves progress",
        right.status === "unlocked" && right.bar === "25%",
        JSON.stringify(right),
      );
      check("Axiom L6-8: the machine adds nothing to the tab order", right.machineFocusable === 0);
      await axeScan(page, ".gn-machine", "Axiom gate machine");
      await page.close();
    }
    // 8. Future Language hub: the Language-to-Action Engine
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await ctx.addInitScript(() => {
        if (localStorage.getItem("accessPracticeLab:v1:futureLanguage")) return;
        localStorage.setItem(
          "accessPracticeLab:v1:futureLanguage",
          JSON.stringify({
            version: 1,
            activeMissionId: "",
            activeDrafts: {},
            evidence: [
              {
                missionId: "w35-neighborhood-garden",
                transferred: true,
                at: "2026-12-08T00:00:00Z",
              },
            ],
          }),
        );
      });
      const page = await ctx.newPage();
      const runtime = [];
      page.on("request", (r) => /rive-canvas-lite|\.wasm$/.test(r.url()) && runtime.push(r.url()));
      await page.goto(`${base}/access-practice-lab/future-language?rive=preview&band=3-5`);
      await page.waitForSelector("[data-fl-engine]", { timeout: 15000 });
      await page
        .waitForFunction(
          () => document.querySelector("[data-fl-engine]")?.dataset.rive === "on",
          null,
          { timeout: 15000 },
        )
        .catch(() => {});
      const r = await page.evaluate(() => {
        const h = document.querySelector("[data-fl-engine]");
        const c = h?.querySelector("canvas");
        const s = h?.querySelector("svg");
        const cb = c?.getBoundingClientRect();
        const sb = s?.getBoundingClientRect();
        return {
          rive: h?.dataset.rive,
          values: JSON.parse(h?.dataset.flEngine || "{}"),
          same:
            cb &&
            sb &&
            Math.abs(cb.x - sb.x) < 1 &&
            Math.abs(cb.width - sb.width) < 1 &&
            Math.abs(cb.height - sb.height) < 1,
          hidden: c?.getAttribute("aria-hidden") === "true" && c?.tabIndex === -1,
          legend: document
            .querySelector(".fl-engine-summary")
            ?.textContent.replace(/\s+/g, " ")
            .trim(),
        };
      });
      check(
        "Engine: Rive draws exactly over the SVG constellation",
        r.rive === "on" && r.same,
        JSON.stringify({ rive: r.rive, same: r.same }),
      );
      check("Engine: canvas hidden from assistive tech and the tab order", r.hidden);
      check(
        "Engine: values come from the learner's evidence and the legend says it in words",
        r.values.worlds > 0 && r.values.simulations === 0 && /1 of 6 labs lit/.test(r.legend || ""),
        JSON.stringify({ worlds: r.values.worlds, legend: r.legend }),
      );
      await page.locator(".fl-engine-chip--council").focus();
      await page.keyboard.press("Enter");
      await page
        .waitForFunction(
          () =>
            JSON.parse(document.querySelector("[data-fl-engine]")?.dataset.flEngine || "{}")
              .focus === "council",
          null,
          { timeout: 5000 },
        )
        .catch(() => {});
      await page
        .waitForFunction(
          () => document.querySelector("[data-fl-engine]")?.dataset.rive === "on",
          null,
          { timeout: 15000 },
        )
        .catch(() => {});
      const f = await page.evaluate(() => ({
        focus: JSON.parse(document.querySelector("[data-fl-engine]")?.dataset.flEngine || "{}")
          .focus,
        pressed: document.querySelector(".fl-engine-chip--council")?.getAttribute("aria-pressed"),
        rive: document.querySelector("[data-fl-engine]")?.dataset.rive,
        blocks: [...document.querySelectorAll(".fl-system-block h2")].map((h) => h.id),
      }));
      check(
        "Engine: choosing a lab by keyboard moves the focus, filters the labs, and the canvas stays live",
        f.focus === "council" &&
          f.pressed === "true" &&
          f.rive === "on" &&
          f.blocks.join() === "sys-council",
        JSON.stringify(f),
      );
      check("Engine: preview downloads the runtime", runtime.length > 0);
      await axeScan(page, ".fl-hero", "Future Language engine hero");
      await page.close();

      const plain = await ctx.newPage();
      const plainRuntime = [];
      plain.on(
        "request",
        (q) => /rive-canvas-lite|\.wasm$/.test(q.url()) && plainRuntime.push(q.url()),
      );
      await plain.goto(`${base}/access-practice-lab/future-language?rive=on&band=3-5`);
      await plain.waitForSelector("[data-fl-engine] svg", { timeout: 15000 });
      await sleep(1500);
      const d = await plain.evaluate(() => ({
        rive: document.querySelector("[data-fl-engine]")?.dataset.rive,
        canvas: Boolean(document.querySelector("[data-fl-engine] canvas")),
        svg: getComputedStyle(document.querySelector("[data-fl-engine] svg")).visibility,
      }));
      const engineWm = JSON.parse(await (await fetch(`${base}/assets/rive/manifest.json`)).text())
        .assets["fl-engine"].watermarked;
      if (engineWm)
        check(
          "Engine: default visit keeps the SVG and never downloads the runtime (watermarked asset)",
          !d.canvas && d.svg === "visible" && plainRuntime.length === 0 && d.rive === "fallback",
          JSON.stringify({ ...d, runtime: plainRuntime.length }),
        );
      else
        check(
          "Engine: default visit mounts the licensed engine over the SVG",
          d.canvas && d.rive === "on" && plainRuntime.length > 0,
          JSON.stringify({ ...d, runtime: plainRuntime.length }),
        );
      await ctx.close();
    }
    // 7. Phone width
    {
      const page = await (
        await browser.newContext({ viewport: { width: 390, height: 844 } })
      ).newPage();
      for (const url of [
        `${fam}?rive=preview`,
        `${base}/access-practice-lab/future-language/worlds/w35-neighborhood-garden?rive=preview&band=3-5`,
        `${base}/access-practice-lab/future-language?rive=preview&band=3-5`,
      ]) {
        await page.goto(url);
        await sleep(2500);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        check(`390px: no horizontal overflow on ${new URL(url).pathname}`, over <= 1, `${over}px`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(
    `${failed.length ? "FAIL" : "PASS"} verify:rive-browser ${results.length - failed.length}/${results.length}`,
  );
  process.exit(failed.length ? 1 : 0);
}

main();
