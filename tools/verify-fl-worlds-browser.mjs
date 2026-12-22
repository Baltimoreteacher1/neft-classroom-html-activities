#!/usr/bin/env node
// Future Language world simulations, driven in Chromium the way a student drives them.
// A missing browser is a SKIP (exit 3 locally, 1 in CI), never a pass.
//
// Journeys (keyboard only: focus + type + Enter/Space):
//   1. Grades 3-5 Sky Train Transit Hub (route): the world shows no route before writing; a weak draft leaves the
//      traveler stopped and the partner clarifying; the revised directions walk the route, resolve the world and
//      open the transfer task.
//   2. Grades 6-8 Market Council (evidence): claim chosen by keyboard; a draft without a rebuttal reveals the
//      competing evidence and waits; the revised argument answers it and tips the balance.
//   3. Grades 6-8 Assembly Robot (choice): the wrong cause is tried and fails with the world's counter-evidence;
//      the right cause is chosen and the repair works.
//   4. Grades 3-5 Global Message Center (sequence): steps out of order jam the process; reordered, it completes.
//   5. Reduced motion: the same resolved world, with no motion elements and no running animations.
//   6. Phone width (390px): no horizontal overflow; options are at least 44px tall.
//   axe (WCAG 2.2 A/AA, serious/critical = 0) on each mission; no console errors.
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
    bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join(" | "),
  );
}

/** Type into the draft and press Test with the keyboard only. */
async function submit(page, text) {
  // One step is on the screen at a time: the answer box is on Write (or on Make it stronger after a test).
  if (!(await page.locator("#flResponseBox").isVisible())) {
    await page.focus('.fl-step-btn[data-fl-step="1"]');
    await page.keyboard.press("Enter");
    await page.waitForSelector("#flResponseBox", { state: "visible", timeout: 5000 });
  }
  // Word Tiles is the default way in; a free explanation starts from "Write my own way" (keyboard, like the rest).
  if (
    !(await page.locator("[data-fl-draft]").isVisible()) &&
    (await page.locator('[data-fl-mode="write"]').count())
  ) {
    await page.focus('[data-fl-mode="write"]');
    await page.keyboard.press("Enter");
    await page.waitForSelector("[data-fl-draft]", { state: "visible", timeout: 5000 });
  }
  await page.focus("[data-fl-draft]");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await page.keyboard.type(text, { delay: 0 });
  await page.focus("[data-fl-evaluate]");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".fl-feedback", { timeout: 8000 });
  await page.waitForTimeout(process.env.FL_SHOTS ? 4500 : 0);
  await snap(page, page.url().split("/").pop().split("?")[0]);
}

async function choose(page, id) {
  if (!(await page.locator(".fl-stage-row").isVisible()))
    await page.click('.fl-step-btn[data-fl-step="0"]');
  await page.focus(`[data-fl-ws-choice="${id}"]`);
  await page.keyboard.press("Space");
  await page.waitForSelector(`[data-fl-ws-choice="${id}"][aria-pressed="true"]`, { timeout: 5000 });
}

// FL_SHOTS=<dir> saves the world after each step for a visual review.
let shot = 0;
async function snap(page, name) {
  if (!process.env.FL_SHOTS) return;
  await page.locator(".fl-ws").screenshot({
    path: join(process.env.FL_SHOTS, `${String(++shot).padStart(2, "0")}-${name}.png`),
  });
}

const state = (page) =>
  page.evaluate(() => {
    const ws = document.querySelector(".fl-ws");
    return {
      outcome: ws?.dataset.outcome,
      status: document.querySelector(".fl-live-list li")?.textContent.replace(/\s+/g, " ").trim(),
      mood: document.querySelector("[data-fl-char]")?.dataset.mood,
      bubble: document.querySelector(".fl-live-say p")?.textContent.trim(),
      fbStatus: [...(document.querySelector(".fl-feedback")?.classList || [])].find((c) =>
        c.startsWith("fl-fb--"),
      ),
      transfer: Boolean(document.querySelector("[data-fl-transfer-input]")),
      motion: document.querySelectorAll(".fl-ws-svg animateMotion, .fl-ws-svg .fl-ws-draw").length,
      log:
        [...document.querySelectorAll(".fl-live-list li")]
          .slice(1)
          .map((l) => l.textContent)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim() || "",
      competing: document.querySelectorAll(".fl-ws-card.is-competing").length,
      answered: document.querySelectorAll(".fl-ws-card.is-answered").length,
      mine: document.querySelectorAll(".fl-ws-card.is-mine").length,
    };
  });

async function openMission(browser, base, path, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
  // web-vitals is resolved by the Vite build, not the source tree (CLAUDE.md: build-time, ignored on source serves);
  // a failed load is reported once, by URL, from the response.
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/web-vitals|Failed to load resource/.test(m.text()) &&
      errors.push(m.text()),
  );
  // /api/* are Pages Functions, absent from a static source serve.
  page.on(
    "response",
    (r) =>
      r.status() >= 400 &&
      !new URL(r.url()).pathname.startsWith("/api/") &&
      errors.push(`${r.status()} ${new URL(r.url()).pathname}`),
  );
  await page.goto(`${base}/access-practice-lab/future-language/${path}`);
  // Look shows the painted scene; the working model takes its place on the next step.
  await page.waitForSelector(".fl-scene img", { timeout: 20000 });
  if (!(await page.locator(".fl-ws").first().isVisible()))
    await page.locator(".fl-nextstep .fl-primary-btn:visible").first().click();
  await page.waitForSelector(".fl-ws [data-fl-ws], .fl-ws", { timeout: 15000 });
  return { page, errors, ctx };
}

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP verify-fl-worlds-browser (playwright not installed)");
    process.exit(process.env.CI ? 1 : 3);
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (err) {
    console.log(`SKIP verify-fl-worlds-browser (no browser: ${err.message.split("\n")[0]})`);
    process.exit(process.env.CI ? 1 : 3);
  }
  const { server, base } = await serve();
  try {
    // 1. Grades 3-5 route
    {
      const { page, errors, ctx } = await openMission(
        browser,
        base,
        "worlds/fw35-transit-hub?band=3-5",
      );
      const s0 = await state(page);
      check(
        "3-5 transit: world idle and motionless before writing",
        s0.outcome === "idle" && s0.motion === 0,
        JSON.stringify(s0),
      );
      await submit(page, "Go to the train.");
      const s1 = await state(page);
      check(
        "3-5 transit: weak directions stop the traveler and the partner asks for the missing step",
        s1.outcome === "blocked" &&
          s1.mood === "clarifying" &&
          /no path straight/.test(s1.bubble) &&
          s1.fbStatus === "fl-fb--needs-content-repair",
        JSON.stringify(s1),
      );
      check(
        "3-5 transit: the blocked world reports only what happened, not the arrival",
        !/made it/.test(s1.log) && /no path straight/.test(s1.log),
        s1.log,
      );
      check(
        "3-5 transit: the miss does not print the route",
        !/ticket booth|fountain|elevator/i.test(s1.bubble),
        s1.bubble,
      );
      await submit(
        page,
        "First, go straight to the ticket booth. Next, turn left at the fountain. Then take the elevator up. Finally, walk to the Sky Train platform.",
      );
      const s2 = await state(page);
      check(
        "3-5 transit: revised directions walk the route and resolve the world",
        s2.outcome === "success" &&
          /Arrived/.test(s2.status) &&
          s2.mood === "celebrating" &&
          s2.transfer,
        JSON.stringify(s2),
      );
      check(
        "3-5 transit: the traveler moves along the student's route (motion on the fresh result)",
        s2.motion >= 2,
        String(s2.motion),
      );
      await axeScan(page, ".fl-mission-shell", "3-5 transit hub");
      check("3-5 transit: no console errors", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }
    // 2. Grades 6-8 evidence
    {
      const { page, errors, ctx } = await openMission(
        browser,
        base,
        "council/fc68-market?band=6-8",
      );
      const s0 = await state(page);
      check(
        "6-8 market: no evidence sorted onto sides before writing",
        s0.competing === 0 && s0.mine === 0,
        JSON.stringify(s0),
      );
      await choose(page, "repair");
      await submit(
        page,
        "The council should give the stall to the repair café because it fixed 340 items and 62% of residents would bring broken items.",
      );
      const s1 = await state(page);
      check(
        "6-8 market: competing evidence appears and the world waits for a rebuttal",
        s1.outcome === "partial" &&
          s1.competing === 2 &&
          s1.mine === 2 &&
          /Competing evidence|answer/i.test(s1.bubble),
        JSON.stringify(s1),
      );
      await submit(
        page,
        "The council should give the stall to the repair café because it fixed 340 items and kept 1.2 tons out of the landfill. According to the survey, 62% of residents would bring broken items. Although the food truck would pay $400 in rent, the café gives the whole community a lasting benefit.",
      );
      const s2 = await state(page);
      check(
        "6-8 market: the rebuttal answers the competing card and tips the balance",
        s2.outcome === "success" && s2.answered === 1 && s2.transfer,
        JSON.stringify(s2),
      );
      await axeScan(page, ".fl-mission-shell", "6-8 market");
      check("6-8 market: no console errors", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }
    // 3. Grades 6-8 choice
    {
      const { page, errors, ctx } = await openMission(
        browser,
        base,
        "simulations/fs68-robot-lab?band=6-8",
      );
      await choose(page, "software");
      await submit(
        page,
        "Consequently, the evidence clearly shows that the software has a bug, which causes the shutdown every ten minutes.",
      );
      const s1 = await state(page);
      check(
        "6-8 robot: the wrong cause is tried and the world shows it failing",
        s1.outcome === "blocked" &&
          /reinstalled its software/.test(s1.log) &&
          s1.mood === "clarifying",
        JSON.stringify(s1),
      );
      await choose(page, "fan");
      await submit(
        page,
        "ARC-7 shuts down because the cooling fan has stalled. The log shows the fan at 0 RPM while the temperature rises from 40 to 78 degrees. As a result, heat builds up and cannot escape, which causes the safety cutoff.",
      );
      const s2 = await state(page);
      check(
        "6-8 robot: the right cause is repaired and the world resolves",
        s2.outcome === "success" && /fan spins again/.test(s2.log) && s2.transfer,
        JSON.stringify(s2),
      );
      await axeScan(page, ".fl-mission-shell", "6-8 robot lab");
      check("6-8 robot: no console errors", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }
    // 4. Grades 3-5 sequence
    {
      const { page, errors, ctx } = await openMission(
        browser,
        base,
        "simulations/fs35-comms-center?band=3-5",
      );
      await submit(
        page,
        "First, the signal goes up to a satellite. Then Amara speaks into the microphone. Next her voice becomes a digital signal.",
      );
      const s1 = await state(page);
      const jam = await page.locator(".fl-ws-run li.is-jam").count();
      check(
        "3-5 messages: steps out of order jam the process in the student's order",
        s1.outcome === "blocked" && jam === 1 && /got stuck/.test(s1.status),
        JSON.stringify(s1),
      );
      await submit(
        page,
        "First, Amara speaks into the microphone. Next, her voice becomes a digital signal. Then the signal goes up to a satellite. Finally, Tobi's speaker plays her voice.",
      );
      const s2 = await state(page);
      check(
        "3-5 messages: reordered, the process completes",
        s2.outcome === "success" && /in order/.test(s2.status),
        JSON.stringify(s2),
      );
      await axeScan(page, ".fl-mission-shell", "3-5 message center");
      check("3-5 messages: no console errors", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }
    // 5. Reduced motion
    {
      const { page, ctx } = await openMission(browser, base, "worlds/fw35-transit-hub?band=3-5", {
        reducedMotion: "reduce",
      });
      await submit(
        page,
        "First, go straight to the ticket booth. Next, turn left at the fountain. Then take the elevator up. Finally, walk to the Sky Train platform.",
      );
      const s = await state(page);
      const running = await page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) => a.playState === "running" && a.effect?.target?.closest?.(".fl-ws"))
            .length,
      );
      check(
        "reduced motion: same resolved world, no motion elements, no running animations",
        s.outcome === "success" && s.motion === 0 && running === 0,
        `${JSON.stringify(s)} running=${running}`,
      );
      await ctx.close();
    }
    // 6. 390px
    for (const path of ["council/fc35-market?band=3-5", "worlds/fw68-transit-hub?band=6-8"]) {
      const { page, ctx } = await openMission(browser, base, path, {
        viewport: { width: 390, height: 844 },
      });
      const r = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        small: [
          ...document.querySelectorAll(".fl-ws-option, .fl-hotspot-btn, .fl-ws-details > summary"),
        ].filter((b) => b.getBoundingClientRect().height < 44).length,
      }));
      check(
        `390px ${path}: no horizontal overflow, targets >= 44px`,
        r.overflow <= 0 && r.small === 0,
        JSON.stringify(r),
      );
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(
    `\nverify-fl-worlds-browser: ${results.length - failed.length}/${results.length} passed`,
  );
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
