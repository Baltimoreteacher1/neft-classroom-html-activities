#!/usr/bin/env node
// Context Lab (/access-practice-lab/domain-lab) driven the way a learner drives it, in Chromium:
// hub per band, a listening scene (listen first, wrong answer -> hint, right answer -> outcome, reload resumes),
// a listening order task by keyboard, a reading graphic (wrong -> marked, fix -> right), a speaking conversation
// (fading frames, aloud + self-check, finish), a writing task (live checklist, weak -> partly, strong -> right),
// reduced motion, 390px, the room entry link, and axe (serious/critical = 0).
// Speech synthesis is stubbed so the test does not depend on installed voices. A missing browser is a SKIP.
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
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
let AxeBuilder = null;
async function axe(page, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const r = await new AxeBuilder({ page })
    .include("#app")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe (${label}): no serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join("; "),
  );
}

const SPEECH_STUB = () => {
  // Instant, silent speech: every utterance starts and ends right away.
  const synth = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => [],
    speak(u) {
      setTimeout(() => {
        u.onstart?.({});
        u.dispatchEvent?.(new Event("start"));
        setTimeout(() => {
          u.onend?.({});
          u.dispatchEvent?.(new Event("end"));
        }, 30);
      }, 10);
    },
    cancel() {},
    pause() {},
    resume() {},
    addEventListener() {},
    removeEventListener() {},
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
};

async function main() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.log("SKIP verify-access-domain-lab-browser (playwright not installed)");
    process.exit(process.env.CI ? 1 : 3);
  }
  let browser;
  try {
    browser = await chromium.launch(
      process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
    );
  } catch (err) {
    console.log(
      `SKIP verify-access-domain-lab-browser (no browser: ${err.message.split("\n")[0]})`,
    );
    process.exit(process.env.CI ? 1 : 3);
  }
  const { server, base } = await serve();
  const L = `${base}/access-practice-lab`;
  const errors = [];
  const newPage = async (opts = {}) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
    await context.addInitScript(SPEECH_STUB);
    const page = await context.newPage();
    // web-vitals is a build-time (Vite) dependency; the source tree served here cannot resolve it (repo-wide, not this page).
    page.on("pageerror", (e) => /web-vitals/.test(e.message) || errors.push(e.message));
    return page;
  };
  const press = async (page, sel) => {
    await page.locator(sel).first().focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(150);
  };
  const noOverflow = (page) =>
    page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    );

  try {
    const page = await newPage();
    // Hub, Grades 3-5
    await page.goto(`${L}/domain-lab?grades=3-5`, { waitUntil: "networkidle" });
    await page.waitForSelector(".dl-domain");
    check("hub 3-5: four domain sections", (await page.locator(".dl-domain").count()) === 4);
    check(
      "hub 3-5: four 2.5D domain emblems have SVG fallbacks",
      (await page.locator("[data-ds3-emblem] .ds3-fallback-svg").count()) === 4,
    );
    const cards35 = await page.locator(".dl-card").count();
    check("hub 3-5: 19 activities", cards35 === 19, String(cards35));
    check(
      "hub 3-5: links are Grades 3-5 tasks",
      (await page.locator('.dl-card[href*="g35-"]').count()) === cards35,
    );
    await axe(page, "hub 3-5");

    // Listening scene: listen first, wrong -> hint, right -> outcome
    await page.goto(`${L}/domain-lab/Listening/g35-scene-assembly?grades=3-5`, {
      waitUntil: "networkidle",
    });
    await page.waitForSelector(".dl-scene");
    await page.waitForSelector('[data-ds3-workbench="Listening"] .ds3-fallback-svg');
    await press(page, '[data-ds3-workbench="Listening"] [data-ds3-node="1"]');
    check(
      "studio: milestone controls work by keyboard",
      (await page.locator('[data-ds3-node="1"]').getAttribute("aria-pressed")) === "true",
    );
    check(
      "studio: selected milestone updates its text readout",
      /signal words/i.test(await page.locator("[data-ds3-callout-text]").innerText()),
    );
    await press(page, '[data-ds3-workbench="Listening"] [data-ds3-mode="calm"]');
    check(
      "studio: calm 2D mode keeps a visible SVG fallback",
      await page.locator("[data-ds3-rive-host] .ds3-fallback-svg").isVisible(),
    );
    await press(page, '[data-ds3-workbench="Listening"] [data-ds3-mode="3d"]');
    await page.waitForTimeout(400);
    check(
      "studio: 3D switch renders or safely falls back",
      (await page.locator("[data-ds3-three-wrap]").isVisible()) ||
        ((await page.locator('[data-ds3-mode="calm"]').getAttribute("aria-pressed")) === "true" &&
          (await page.locator("[data-ds3-rive-host] .ds3-fallback-svg").isVisible())),
    );
    check(
      "listening: answers locked before listening",
      await page.locator('[data-dl-pick="library"]').isDisabled(),
    );
    check(
      "listening: no outcome before the answer",
      (await page.locator(".dl-scene .is-hit").count()) === 0,
    );
    await press(page, "[data-listen]");
    await page.waitForSelector('[data-dl-pick="library"]:not([disabled])', { timeout: 5000 });
    check("listening: answers open after one play", true);
    await press(page, '[data-dl-pick="gym"]');
    await press(page, "[data-dl-check]");
    check(
      "listening: wrong answer -> not yet",
      (await page.locator('[data-fb-status="notyet"]').count()) === 1,
    );
    check(
      "listening: miss does not reveal the outcome",
      (await page.locator(".dl-scene .is-hit").count()) === 0,
    );
    await press(page, "[data-ak-hint-next]");
    check(
      "listening: hint rung opens by keyboard",
      (await page.locator(".ak-hint:not([hidden])").count()) === 1,
    );
    await press(page, '[data-dl-pick="library"]');
    await press(page, "[data-dl-check]");
    check(
      "listening: right answer -> right",
      (await page.locator('[data-fb-status="right"]').count()) === 1,
    );
    check(
      "listening: outcome appears after the answer",
      (await page.locator(".dl-scene .is-hit").count()) === 1,
    );
    check(
      "listening: outcome in HTML text",
      (await page.locator(".dl-scene-text").innerText()).includes("gym floor is wet"),
    );
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector(".dl-scene");
    check(
      "listening: reload resumes the solved state",
      (await page.locator('[data-fb-status="right"]').count()) === 1,
    );
    await axe(page, "listening scene");

    // Listening order task, keyboard only: move each target step to its place
    await page.goto(`${L}/domain-lab/Listening/g35-scene-lunch-steps?grades=3-5`, {
      waitUntil: "networkidle",
    });
    await page.waitForSelector(".dl-order");
    await press(page, "[data-listen]");
    const target = ["cubby", "chair", "sink", "door"];
    for (let i = 0; i < target.length; i++) {
      for (let guard = 0; guard < 6; guard++) {
        const ids = await page.$$eval("[data-dl-move$=':-1']", (bs) =>
          bs.map((b) => b.dataset.dlMove.split(":")[0]),
        );
        const pos = ids.indexOf(target[i]);
        if (pos <= i) break;
        await press(page, `[data-dl-move="${target[i]}:-1"]`);
      }
    }
    await press(page, "[data-dl-check]");
    check(
      "listening order: solved by keyboard",
      (await page.locator('[data-fb-status="right"]').count()) === 1,
    );
    check(
      "listening order: numbered outcome badges",
      (await page.locator(".dl-scene .dl-pop").count()) === 4,
    );

    // Reading: text first, wrong -> marked, fix -> right
    await page.goto(`${L}/domain-lab/Reading/g35-read-butterfly?grades=3-5`, {
      waitUntil: "networkidle",
    });
    await page.waitForSelector(".dl-passage");
    check(
      "reading: graphic hidden until the text is read",
      (await page.locator(".dl-diagram").count()) === 0,
    );
    await press(page, "[data-dl-read]");
    for (const [id, v] of [
      ["s1", "caterpillar"],
      ["s2", "caterpillar"],
      ["s3", "chrysalis"],
      ["s4", "butterfly"],
    ]) {
      await page.selectOption(`[data-dl-slot="${id}"]`, v);
      await page.waitForTimeout(120);
    }
    check(
      "reading: graphic shows the learner's own picks",
      (await page.locator(".dl-diagram").innerHTML()).includes("caterpillar"),
    );
    await press(page, "[data-dl-check]");
    check(
      "reading: wrong slot marked, feedback partly",
      (await page.locator('[data-fb-status="partly"]').count()) === 1 &&
        (await page.locator(".dl-slot.is-no").count()) === 1,
    );
    await page.selectOption('[data-dl-slot="s1"]', "egg");
    await page.waitForTimeout(120);
    await press(page, "[data-dl-check]");
    check(
      "reading: fixed -> right",
      (await page.locator('[data-fb-status="right"]').count()) === 1,
    );
    await axe(page, "reading graphic");

    // Speaking: frames fade across turns; aloud + self-check -> next turn; finish
    await page.goto(`${L}/domain-lab/Speaking/g35-talk-lunchbox?grades=3-5`, {
      waitUntil: "networkidle",
    });
    await page.waitForSelector("[data-dl-partner]");
    check(
      "speaking: partner portrait (SVG fallback) present",
      (await page.locator("[data-dl-partner] [data-fl-char] svg").count()) === 1,
    );
    check(
      "speaking: turn 1 frames shown openly",
      (await page.locator("div.dl-rehearse .dl-frames").count()) === 1,
    );
    check(
      "speaking: next turn locked before a response",
      await page.locator("[data-dl-next-turn]").isDisabled(),
    );
    await press(page, "[data-dl-partner-say]");
    const supports = [];
    for (let n = 0; n < 4; n++) {
      supports.push(
        await page.evaluate(() =>
          document.querySelector("details.dl-rehearse")
            ? "folded"
            : document.querySelector(".dl-rehearse .dl-frames")
              ? "frames"
              : document.querySelector(".dl-rehearse .dl-words")
                ? "words"
                : "none",
        ),
      );
      await press(page, "[data-dl-aloud]");
      await page.locator('[data-dl-selfcheck="answer"]').focus();
      await page.keyboard.press("Space");
      await page.waitForTimeout(150);
      if (n === 0)
        check(
          "speaking: self-check feedback names what to add",
          (await page.locator('[data-fb-status="partly"]').innerText()).includes("reason"),
        );
      await press(page, "[data-dl-next-turn]");
    }
    check(
      "speaking: supports fade frames -> folded -> words -> none",
      supports.join(",") === "frames,folded,words,none",
      supports.join(","),
    );
    check(
      "speaking: conversation finished",
      (await page.locator('[data-fb-status="right"]').count()) === 1,
    );
    await axe(page, "speaking finished");

    // Writing: live checklist, weak -> partly, strong -> right
    await page.goto(`${L}/domain-lab/Writing/g35-write-bbs?grades=3-5`, {
      waitUntil: "networkidle",
    });
    await page.waitForSelector("[data-dl-checklist]");
    await page.fill('[data-dl-text="because"]', "it is fun");
    check(
      "writing: checklist updates while typing",
      (await page.locator(".dl-checklist .is-ok").count()) >= 1,
    );
    await press(page, "[data-dl-check]");
    check(
      "writing: incomplete -> partly + hint ladder",
      (await page.locator('[data-fb-status="partly"]').count()) === 1 &&
        (await page.locator("[data-ak-hint-next]").count()) === 1,
    );
    await page.fill('[data-dl-text="because"]', "kids need time to move their bodies");
    await page.fill('[data-dl-text="but"]', "it can be too cold in winter");
    await page.fill('[data-dl-text="so"]', "some schools have indoor recess");
    await press(page, "[data-dl-check]");
    check(
      "writing: complete -> right",
      (await page.locator('[data-fb-status="right"]').count()) === 1,
    );
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("[data-dl-checklist]");
    check(
      "writing: draft resumes after reload",
      (await page.inputValue('[data-dl-text="so"]')) === "some schools have indoor recess",
    );
    await axe(page, "writing");

    // Room entry
    await page.goto(`${L}/Listening/A?grades=3-5`, { waitUntil: "networkidle" });
    await page.waitForSelector(".room-hero");
    const roomInfo = await page.evaluate(() =>
      [
        document.body.dataset.labView,
        document.querySelectorAll(".context-lab-entry").length,
        document.querySelectorAll(".context-lab-entry a")[0]?.getAttribute("href"),
      ].join(" | "),
    );
    check(
      "room: Context Lab entry link",
      (await page.locator('.context-lab-entry a[href*="/domain-lab/Listening"]').count()) === 1,
      roomInfo,
    );

    // Grades 6-8
    await page.goto(`${L}/domain-lab?grades=6-8`, { waitUntil: "networkidle" });
    await page.waitForSelector(".dl-domain");
    check(
      "hub 6-8: Grades 6-8 tasks",
      (await page.locator('.dl-card[href*="g68-"]').count()) === 19,
    );
    await page.goto(`${L}/domain-lab/Reading/g68-read-plastic?grades=6-8`, {
      waitUntil: "networkidle",
    });
    await press(page, "[data-dl-read]");
    check("6-8 structure explorer renders", (await page.locator(".dl-diagram").count()) === 1);
    await page.context().close();

    // Reduced motion + 390px
    const small = await newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    for (const path of [
      "domain-lab?grades=3-5",
      "domain-lab/Reading/g35-read-maple?grades=3-5",
      "domain-lab/Writing/g35-write-spo?grades=3-5",
      "domain-lab/Speaking/g35-talk-plants?grades=3-5",
      "domain-lab/Listening/g35-scene-ice?grades=3-5",
    ]) {
      await small.goto(`${L}/${path}`, { waitUntil: "networkidle" });
      await small.waitForSelector(".dl-hero, .dl-task");
      if (path.includes("maple")) await press(small, "[data-dl-read]");
      check(`390px: no horizontal scroll (${path.split("?")[0]})`, await noOverflow(small));
    }
    await small.goto(`${L}/domain-lab/Reading/g35-read-maple?grades=3-5`, {
      waitUntil: "networkidle",
    });
    await small.waitForSelector(".dl-order");
    for (const [id, steps] of [
      ["tap", 4],
      ["drip", 3],
      ["boil", 2],
      ["filter", 1],
    ]) {
      for (let k = 0; k < steps; k++) {
        const ids = await small.$$eval("[data-dl-move$=':-1']", (bs) =>
          bs.map((b) => b.dataset.dlMove.split(":")[0]),
        );
        const want = ["tap", "drip", "boil", "filter", "bottle"].indexOf(id);
        if (ids.indexOf(id) <= want) break;
        await press(small, `[data-dl-move="${id}:-1"]`);
      }
    }
    await press(small, "[data-dl-check]");
    check(
      "reduced motion: sequence solved at 390px",
      (await small.locator('[data-fb-status="right"]').count()) === 1,
    );
    const anim = await small.evaluate(() =>
      [...document.querySelectorAll(".dl-flow")].map((el) => getComputedStyle(el).animationName),
    );
    check(
      "reduced motion: solved graphic does not move",
      anim.length > 0 && anim.every((a) => a === "none"),
      anim.join(","),
    );
    const targets = await small.evaluate(
      () =>
        [...document.querySelectorAll(".dl-task button:not([disabled])")]
          .filter((b) => b.offsetParent)
          .map((b) => b.getBoundingClientRect())
          .filter((r) => r.height < 43.5 || r.width < 43.5).length,
    );
    check("390px: task buttons are at least 44px", targets === 0, String(targets));
    await axe(small, "390px reduced motion");
    await small.context().close();

    check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(
    `\nverify-access-domain-lab-browser: ${results.length - failed}/${results.length} passed`,
  );
  process.exit(failed ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
