#!/usr/bin/env node
// Future Language Lab 10x upgrade, driven in Chromium: every lab stage, every world-sim engine, the hub and the
// Passport atlas, at 390 (phone), 1366 (Chromebook) and 1440 (desktop). A missing browser is a SKIP (exit 3 locally,
// 1 in CI), never a pass.
//
// For each page: no console errors, no uncaught page errors, no failed requests (except /api/*), no horizontal
// overflow, the live-card text twin present on missions, axe WCAG 2.2 A/AA serious/critical = 0 (at 1366 and 390).
// Journeys: a draft is written and tested by keyboard on one mission of each of the six labs and each of the five
// world-sim engines; the feedback renders and the meters show the engine's scores. Calm mode, checked twice (the OS
// setting via prefers-reduced-motion, and the site's Comfort setting via <html data-a11y-motion="reduce">): after a
// test, zero running infinite animations inside the lab, no flying tokens or particles, and sound shown as off.
// Rive off (?rive=off): every stage still draws its SVG. Keyboard: a world clue pin opens its field note, a word tile
// fills a blank, the sound toggle flips with Space.
//   FL_SHOTS=<dir>  also writes a screenshot of every page and state for a human look.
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

let shot = 0;
async function snap(page, name) {
  if (!process.env.FL_SHOTS) return;
  mkdirSync(process.env.FL_SHOTS, { recursive: true });
  await page.screenshot({
    path: join(process.env.FL_SHOTS, `${String(++shot).padStart(3, "0")}-${name}.png`),
    fullPage: true,
  });
}

let AxeBuilder = null;
async function axeScan(page, include, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include(include)
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe ${label}`,
    bad.length === 0,
    bad
      .map(
        (v) =>
          `${v.id}: ${v.nodes
            .slice(0, 2)
            .map((n) => n.target)
            .join(", ")}`,
      )
      .join(" | "),
  );
}

// One mission per lab (grades 3-5 unless noted) and one per world-sim engine.
const LABS = [
  ["worlds", "w35-urban-heat", "3-5"],
  ["simulations", "s35-playground-shade", "3-5"],
  ["encounters", "e35-library-policy", "3-5"],
  ["voice", "v35-science-podcast", "3-5"],
  ["director", "d35-time-capsule", "3-5"],
  ["council", "c35-school-garden", "3-5"],
  ["worlds", "wk-sunny-garden", "K"],
  ["simulations", "s68-ecosystem", "6-8"],
];
const ENGINES = [
  ["worlds", "fw35-transit-hub", "3-5", "route"],
  ["simulations", "fs35-comms-center", "3-5", "sequence"],
  ["simulations", "fs35-robot-lab", "3-5", "choice"],
  ["council", "fc35-market", "3-5", "evidence"],
  ["worlds", "fw35-space-station", "3-5", "steps"],
];

/** A draft that uses each concept's first keywords and each language feature's model cue: enough to move the world. */
function composedDraft(m) {
  const ideas = (m.rubric?.contentConcepts || [])
    .map((c) => (c.keywords || []).slice(0, 2).join(" "))
    .join(", and ");
  const cues = (m.rubric?.languageFeatures || []).map((f) => f.modelCue?.en || "").join(" ");
  return `First, we should ${ideas} because it helps everyone. ${cues}`.slice(0, 600);
}

async function resolveMissions() {
  const { ALL_MISSIONS, missionById } = await import(
    join(ROOT, "access-practice-lab/src/future-language/catalog.js")
  );
  // Listen-loop and step missions draw their own page (future-language-loop-e2e, -seq-e2e); this run covers the stage ones.
  const FL = join(ROOT, "access-practice-lab/src/future-language");
  const { isLoopMission } = await import(join(FL, "loop-council.js"));
  const { isSeqMission } = await import(join(FL, "loop-seq.js"));
  const onStage = (x) => Boolean(x) && !isLoopMission(x) && !isSeqMission(x);
  const pick = ([sys, id, band, kind]) => {
    const named = missionById(id);
    const m =
      (onStage(named) ? named : null) ||
      ALL_MISSIONS.find(
        (x) =>
          onStage(x) &&
          x.system === sys &&
          x.gradeBand === band &&
          Boolean(x.interaction) === Boolean(kind) &&
          (!kind || x.interaction.type === kind),
      );
    return m ? { sys: m.system, id: m.id, band: m.gradeBand, kind, mission: m } : null;
  };
  return { labs: LABS.map(pick).filter(Boolean), engines: ENGINES.map(pick).filter(Boolean) };
}

async function newPage(browser, width, { reduced = false, comfort = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: width < 500 ? 844 : 900 },
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  // The site's Comfort setting is stored by lp/assets/a11y-profile.js, which sets <html data-a11y-motion="reduce">.
  if (comfort)
    await ctx.addInitScript(() =>
      localStorage.setItem("lp:a11y", JSON.stringify({ v: 1, reduceMotion: true })),
    );
  const page = await ctx.newPage();
  const errors = [];
  // web-vitals is resolved by the Vite build, not the source tree (CLAUDE.md: build-time, ignored on source serves).
  page.on(
    "pageerror",
    (e) => !/web-vitals/.test(e.message) && errors.push(`pageerror: ${e.message}`),
  );
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/web-vitals|Failed to load resource/.test(m.text()) &&
      errors.push(`console: ${m.text()}`),
  );
  page.on(
    "requestfailed",
    (r) =>
      !new URL(r.url()).pathname.startsWith("/api/") &&
      errors.push(`requestfailed ${new URL(r.url()).pathname}`),
  );
  page.on(
    "response",
    (r) =>
      r.status() >= 400 &&
      !new URL(r.url()).pathname.startsWith("/api/") &&
      errors.push(`${r.status()} ${new URL(r.url()).pathname}`),
  );
  return { ctx, page, errors };
}

async function noOverflow(page, label) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  check(`${label}: no horizontal overflow`, over <= 1, `${over}px`);
}

async function testDraft(page, text) {
  // One step is on the screen at a time: the answer box is on Write (or on Make it stronger after a test).
  if (!(await page.locator("#flResponseBox").isVisible())) {
    await page.focus('.fl-step-btn[data-fl-step="1"]');
    await page.keyboard.press("Enter");
    await page.waitForSelector("#flResponseBox", { state: "visible", timeout: 5000 });
  }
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
  await page.keyboard.insertText(text);
  await page.focus("[data-fl-evaluate]");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".fl-feedback", { timeout: 8000 });
}

async function openMission(page, base, m, extra = "") {
  await page.goto(
    `${base}/access-practice-lab/future-language/${m.sys}/${m.id}?band=${encodeURIComponent(m.band)}${extra}`,
  );
  // Look shows the painted scene; the working model takes its place on the next step.
  await page.waitForSelector(".fl-mission-shell .fl-scene-img", { timeout: 20000 });
  if (!(await page.locator(".fl-mission-shell .fl-stage-card").first().isVisible()))
    await page.locator(".fl-nextstep .fl-primary-btn:visible").first().click();
  await page.waitForSelector(".fl-mission-shell .fl-stage-card, .fl-mission-shell .fl-ws", {
    timeout: 20000,
  });
}

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP verify-fl-award-browser (playwright not installed)");
    process.exit(process.env.CI ? 1 : 3);
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (e) {
    console.log(`SKIP verify-fl-award-browser (no browser: ${e.message.split("\n")[0]})`);
    process.exit(process.env.CI ? 1 : 3);
  }
  const { server, base } = await serve();
  const { labs, engines } = await resolveMissions();
  check(
    "missions found for all 6 labs and 5 engines",
    new Set(labs.map((l) => l.sys)).size === 6 && engines.length === 5,
    `${labs.length} labs, ${engines.length} engines`,
  );
  try {
    // FL_WIDTHS=390 runs one width, so the three can run side by side.
    for (const width of (process.env.FL_WIDTHS || "390,1366,1440").split(",").map(Number)) {
      const axe = width !== 1440;
      // Hub and Passport atlas.
      {
        const { ctx, page, errors } = await newPage(browser, width);
        await page.goto(`${base}/access-practice-lab/future-language?band=3-5`);
        await page.waitForSelector(".fl-door", { timeout: 20000 });
        await snap(page, `${width}-hub`);
        await noOverflow(page, `${width} hub`);
        if (axe) await axeScan(page, ".fl-page", `${width} hub`);
        await page.goto(`${base}/access-practice-lab/future-language?band=3-5&tab=passport`);
        await page.waitForSelector(".fl-passport", { timeout: 20000 });
        check(
          `${width} passport: atlas drawn`,
          (await page.locator(".fl-atlas, [data-fl-atlas]").count()) > 0,
        );
        await snap(page, `${width}-passport`);
        await noOverflow(page, `${width} passport`);
        if (axe) await axeScan(page, ".fl-page", `${width} passport`);
        check(
          `${width} hub + passport: no errors`,
          errors.length === 0,
          errors.slice(0, 4).join(" | "),
        );
        await ctx.close();
      }
      // Six labs (plus K and 6-8 samples) and five world-sim engines.
      for (const m of [...labs, ...engines]) {
        const label = `${width} ${m.kind || m.sys} ${m.id}`;
        const { ctx, page, errors } = await newPage(browser, width);
        await openMission(page, base, m);
        await snap(page, `${width}-${m.id}-start`);
        check(
          `${label}: text twin present`,
          (await page.locator(".fl-live").count()) > 0 ||
            (await page.locator("[aria-live]").count()) > 0,
        );
        const choice = page.locator("[data-fl-ws-choice]").first();
        if (await choice.count()) {
          await choice.focus();
          await page.keyboard.press("Space");
        }
        await testDraft(page, composedDraft(m.mission));
        await page.waitForTimeout(2600); // let the 1.2 s evaluation sequence and its celebration settle before measuring
        const meters = await page.locator(".fl-fb-meters .fl-meter-val").allTextContents();
        check(
          `${label}: feedback and meters`,
          meters.length === 2 && meters.every((t) => /^\d+%$/.test(t.trim())),
          meters.join(","),
        );
        await snap(page, `${width}-${m.id}-tested`);
        await noOverflow(page, label);
        if (axe) await axeScan(page, ".fl-mission-shell", label);
        const stray = await page.evaluate(
          () => document.querySelectorAll(".fl-fx-layer > *, [data-fl-fx-host] > *").length,
        );
        check(`${label}: no effect left behind`, stray === 0, `${stray}`);
        check(`${label}: no errors`, errors.length === 0, errors.slice(0, 4).join(" | "));
        await ctx.close();
      }
    }

    // Keyboard journeys at Chromebook width.
    {
      const { ctx, page, errors } = await newPage(browser, 1366);
      const w = labs.find((l) => l.sys === "worlds");
      await openMission(page, base, w);
      const pin = page.locator(".fl-pin, [data-fl-clue]").first();
      const clueId = await pin.getAttribute("data-fl-clue");
      await pin.focus();
      await page.keyboard.press("Enter");
      await page.waitForSelector(
        `[data-fl-clue="${clueId}"][aria-pressed="true"], [data-fl-clue="${clueId}"].is-seen`,
        { timeout: 5000 },
      );
      check(
        "keyboard: clue pin opens its field note",
        (await page.locator(".fl-field-note, .fl-clue-callout").count()) > 0,
      );
      const focused = await page.evaluate(() => document.activeElement?.dataset?.flClue || "");
      check("keyboard: focus stays on the pin after it opens", focused === clueId, focused);
      const sfxBtn = page.locator("[data-fl-sfx]").first();
      // The sound switch lives in "Level and tools", which is closed until the student opens it.
      if (!(await sfxBtn.isVisible())) await page.click("[data-fl-tools]");
      const before = await sfxBtn.getAttribute("aria-pressed");
      await sfxBtn.focus();
      await page.keyboard.press("Space");
      check("keyboard: sound toggle flips", (await sfxBtn.getAttribute("aria-pressed")) !== before);
      const box = await sfxBtn.boundingBox();
      check(
        "sound toggle is at least 44x44",
        box && box.width >= 44 && box.height >= 44,
        JSON.stringify(box),
      );
      const tilesMission = labs.find((l) => l.sys === "council") || labs[0];
      await openMission(page, base, tilesMission);
      await page.click('.fl-step-btn[data-fl-step="1"]');
      const tile = page.locator("[data-fl-tile]").first();
      if (await tile.count()) {
        await tile.focus();
        await page.keyboard.press("Enter");
        const filled = await page.locator("[data-fl-forge-blank].is-filled").count();
        check("keyboard: a word tile fills a blank", filled > 0, `${filled}`);
      } else check("keyboard: word tiles shown on a tile mission", false, tilesMission.id);
      check("keyboard journeys: no errors", errors.length === 0, errors.slice(0, 4).join(" | "));
      await ctx.close();
    }

    // Calm mode: the OS setting and the site's Comfort setting.
    for (const mode of [{ reduced: true }, { comfort: true }]) {
      const name = mode.reduced ? "prefers-reduced-motion" : "Comfort data-a11y-motion";
      for (const m of [...labs.slice(0, 6), engines[0]]) {
        const { ctx, page, errors } = await newPage(browser, 1366, mode);
        await openMission(page, base, m);
        if (mode.comfort)
          check(
            `${name} ${m.id}: Comfort setting applied`,
            (await page.evaluate(() => document.documentElement.dataset.a11yMotion)) === "reduce",
          );
        const choice = page.locator("[data-fl-ws-choice]").first();
        if (await choice.count()) {
          await choice.focus();
          await page.keyboard.press("Space");
        }
        await testDraft(page, composedDraft(m.mission));
        await page.waitForTimeout(300);
        const running = await page.evaluate(() =>
          document
            .getAnimations()
            .filter(
              (a) =>
                a.playState === "running" &&
                a.effect?.getTiming?.().iterations === Number.POSITIVE_INFINITY &&
                a.effect?.target?.closest?.(".fl-page"),
            )
            .map((a) => a.effect.target.getAttribute?.("class") || a.effect.target.tagName),
        );
        check(
          `${name} ${m.id}: no looping animation`,
          running.length === 0,
          running.slice(0, 4).join(", "),
        );
        const flying = await page.evaluate(
          () =>
            document.querySelectorAll(".fl-fx-layer > *, [data-fl-fx-host] > *, .fl-fx-token")
              .length,
        );
        check(`${name} ${m.id}: no flying tokens or particles`, flying === 0, `${flying}`);
        const sound = await page.locator("[data-fl-sfx]").first().getAttribute("aria-pressed");
        check(`${name} ${m.id}: sound shown as off`, sound === "false", sound);
        check(
          `${name} ${m.id}: stage still drawn`,
          (await page.locator(".fl-mission-shell svg").count()) > 0,
        );
        check(`${name} ${m.id}: no errors`, errors.length === 0, errors.slice(0, 4).join(" | "));
        await snap(page, `calm-${mode.reduced ? "os" : "comfort"}-${m.id}`);
        await ctx.close();
      }
    }

    // Rive off: every stage keeps its SVG fallback.
    {
      const { ctx, page, errors } = await newPage(browser, 1366);
      for (const m of labs.slice(0, 6)) {
        await openMission(page, base, m, "&rive=off");
        check(
          `rive=off ${m.id}: stage picture drawn`,
          (await page
            .locator(
              ".fl-mission-shell .fl-stage-card :is(svg, .fl-scene-img), .fl-mission-shell .fl-ws svg",
            )
            .count()) > 0,
        );
        check(
          `rive=off ${m.id}: no canvas mounted`,
          (await page.locator(".fl-mission-shell canvas.rive-stage-canvas").count()) === 0,
        );
      }
      check("rive=off: no errors", errors.length === 0, errors.slice(0, 4).join(" | "));
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(
    `\nverify-fl-award-browser: ${results.length - failed.length}/${results.length} passed`,
  );
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
