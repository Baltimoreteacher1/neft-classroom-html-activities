#!/usr/bin/env node
// Picture to Sentence (/early/picture-writing) in a real browser, source tree served locally. Keyboard only (Tab to a
// control, Enter or Space to use it): one Kindergarten, one Grade 1 and one Grades 2-3 task from the hub to the writing
// book, with the microphone denied and no speech recognition (the typing path must carry the whole task), then the
// print page under print media. At 390px and 1280px: no console errors, no sideways scroll, 44px targets, no running
// animation under reduced motion, axe WCAG 2.2 AA serious/critical = 0.
//   node tools/access-early-writing-e2e.mjs        (BASE=<url> to point elsewhere; a missing browser is a SKIP)
import { chromium } from "playwright";
import { serveAccess } from "./lib/access-serve.mjs";

const AxeBuilder = (await import("@axe-core/playwright")).default;
let server = null;
let BASE = process.env.BASE;
if (!BASE) {
  const served = await serveAccess({ port: Number(process.env.PORT || 5463) });
  server = served.server;
  BASE = served.base;
}
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
  });
} catch (error) {
  console.warn(`access-early-writing-e2e: SKIP — no browser (${error.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 3);
}

const failures = [];
const passes = [];
const fail = (m) => failures.push(m);
const ok = (cond, m) => (cond ? passes.push(m) : fail(m));
const LAB = `${BASE}/access-practice-lab`;

async function newPage(width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => {
    // The microphone is denied and the browser has no speech recognition: the typed path must carry the task.
    if (navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = () =>
        Promise.reject(new DOMException("denied", "NotAllowedError"));
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
    window.__printed = 0;
    window.print = () => {
      window.__printed += 1;
    };
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/web-vitals|favicon|Failed to load resource/.test(m.text()) &&
      errors.push(m.text()),
  );
  return { context, page, errors };
}

/** Tab until `selector` has focus (keyboard only), then press `key`. */
async function tabTo(page, selector, key = "Enter", max = 250) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate((s) => document.activeElement?.matches?.(s), selector)) {
      if (key) await page.keyboard.press(key);
      await page.waitForTimeout(60);
      return true;
    }
    await page.keyboard.press("Tab");
  }
  fail(`keyboard could not reach ${selector}`);
  return false;
}
const typeInto = async (page, selector, text) => {
  await tabTo(page, selector, "");
  await page.keyboard.press("ControlOrMeta+ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.type(text);
};

async function audit(page, label, width) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  ok(overflow <= 1, `${width} ${label}: no sideways scroll (${overflow}px)`);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll(".early-pw button, .early-pw a.btn, .early-pw .pw-task-link")]
      .filter((b) => b.offsetParent)
      .map((b) => [
        b.textContent.trim().slice(0, 30) || b.getAttribute("aria-label"),
        Math.round(b.getBoundingClientRect().height),
        Math.round(b.getBoundingClientRect().width),
      ])
      .filter(([, h, w]) => h < 44 || w < 44),
  );
  ok(
    !small.length,
    `${width} ${label}: 44px targets ${small.length ? JSON.stringify(small.slice(0, 4)) : ""}`,
  );
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  ok(running === 0, `${width} ${label}: no running animation under reduced motion (${running})`);
  const axe = await new AxeBuilder({ page })
    .include("#app")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  ok(
    !bad.length,
    `${width} ${label}: axe serious/critical ${bad.map((v) => `${v.id}(${v.nodes.length})`).join(", ")}`,
  );
}

async function open(page, path) {
  await page.goto(`${LAB}${path}`, { waitUntil: "load" });
  await page.waitForSelector("#app h1", { timeout: 20000 });
  await page.waitForTimeout(150);
}
const stageTitle = (page) => page.textContent("#pwStageTitle").then((t) => t.trim());
const feedback = (page) =>
  page.textContent(".pw-feedback-region").then((t) => t.replace(/\s+/g, " ").trim());

for (const width of [390, 1280]) {
  const { context, page, errors } = await newPage(width);

  // ── Ways in from the Writing Studio: the K-2 gate panel and the quick-write chooser link here; 3-5 is unchanged ──
  if (width === 1280) {
    await open(page, "/write?grades=1");
    ok(
      /made for grades 3/.test(await page.textContent("#app h1")),
      "/write for grade 1 still answers with the gate panel",
    );
    ok(
      Boolean(await page.$('#app a[href*="/early/picture-writing?grades=1"]')),
      "gate panel links to Picture to Sentence",
    );
    await open(page, "/write?tab=quick&grades=K");
    ok(
      Boolean(await page.$('#app a[href*="/early/picture-writing?grades=K"]')),
      "K quick-write chooser links to Picture to Sentence",
    );
    await open(page, "/write?grades=3-5");
    ok(
      !(await page.$('#app a[href*="/early/picture-writing"]')) &&
        !/made for grades 3/.test(await page.textContent("#app h1")),
      "/write for grades 3-5 unchanged",
    );
  }

  // ── Kindergarten: from the early hub, keyboard only ────────────────────────────────────────────
  await open(page, "/early?grades=K");
  await tabTo(page, 'a[href*="/early/picture-writing"]');
  await page.waitForSelector(".pw-task-card");
  ok((await page.$$(".pw-task-card")).length === 8, `${width} K: eight pictures`);
  await audit(page, "K chooser", width);
  await tabTo(page, 'a[href*="task=k-market"]');
  await page.waitForSelector("#pwStageTitle");
  ok(/Say it/.test(await stageTitle(page)), `${width} K: opens on Say it`);
  // Microphone denied: the record button says so in the page, and typing carries on.
  if (await page.$("[data-pw-record]")) {
    await tabTo(page, "[data-pw-record]");
    await page.waitForSelector(".pw-note", { timeout: 5000 }).catch(() => {});
    ok(
      /microphone does not work here/i.test(
        (await page.textContent(".pw-note").catch(() => "")) || "",
      ),
      `${width} K: mic denied explained`,
    );
  }
  ok(
    /cannot turn speech into words/i.test(await page.textContent(".pw-say")),
    `${width} K: no-recognition note shown`,
  );
  await typeInto(page, "#pwIdea", "I see red apples");
  await tabTo(page, "[data-pw-said]");
  await audit(page, "K say", width);
  await tabTo(page, '[data-pw-go="1"]');
  ok(/Build it/.test(await stageTitle(page)), `${width} K: Build it`);
  await tabTo(page, '[data-pw-tile="who:0"]');
  await tabTo(page, '[data-pw-tile="do:0"]');
  await tabTo(page, '[data-pw-tile="what:0"]');
  await tabTo(page, '[data-pw-end="."]');
  const strip = (
    await page.$$eval(".pw-strip-item span", (s) => s.map((x) => x.textContent).join(" "))
  ).trim();
  ok(strip === "I see red apples .", `${width} K: tiles built by keyboard (${strip})`);
  await tabTo(page, "[data-pw-check]");
  ok(
    /You did every part of this step/.test(await feedback(page)),
    `${width} K: built sentence checked`,
  );
  await audit(page, "K build", width);
  await tabTo(page, '[data-pw-go="1"]');
  await tabTo(page, '[data-pw-label="red"]');
  await tabTo(page, '[data-pw-go="1"]');
  ok(/Write it/.test(await stageTitle(page)), `${width} K: Write it`);
  await typeInto(page, "#pwText", "i se red apls");
  await tabTo(page, "[data-pw-check]");
  const kf = await feedback(page);
  ok(
    /capital letter/.test(kf) && !/spell/i.test(kf.replace(/does not check spelling/i, "")),
    `${width} K: one kind next step, no spelling (${kf.slice(0, 90)})`,
  );
  ok(/apls/.test(kf), `${width} K: invented spelling counted as a picture word`);
  await tabTo(page, "[data-pw-finish]");
  ok(
    /in your writing book/i.test(await page.textContent(".pw-done")),
    `${width} K: saved to the book`,
  );
  await audit(page, "K write", width);

  // Print: the page holds the picture and the student's own words; under print media only that page shows.
  await tabTo(page, "[data-pw-print]");
  await page.waitForTimeout(100);
  ok((await page.evaluate(() => window.__printed)) >= 1, `${width} print requested`);
  await page.evaluate(() => document.documentElement.classList.add("early-printing"));
  await page.emulateMedia({ media: "print" });
  const paper = await page.evaluate(() => {
    const p = document.querySelector(".pw-paper");
    const cs = getComputedStyle(p);
    const h1 = document.querySelector("#pwTitle");
    return {
      display: cs.display,
      vis: cs.visibility,
      text: p.textContent,
      svg: Boolean(p.querySelector("svg[role=img]")),
      lines: p.querySelectorAll(".early-paper-line").length,
      h1: getComputedStyle(h1).visibility,
    };
  });
  ok(
    paper.display === "block" && paper.vis === "visible" && paper.h1 === "hidden",
    `${width} print: only the writing page shows`,
  );
  ok(
    /i se red apls/.test(paper.text) && paper.svg && paper.lines >= 3,
    `${width} print: picture, the student's words, lines`,
  );
  if (width === 1280) {
    const pdf = await page.pdf({ format: "Letter" });
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(pages === 1, `print preview is one Letter page (${pages})`);
  }
  await page.emulateMedia({ media: "screen" });
  await page.evaluate(() => document.documentElement.classList.remove("early-printing"));

  // ── Grade 1 ────────────────────────────────────────────────────────────────────────────────────
  await open(page, "/early/picture-writing?grades=1&task=g1-ice-melt&level=1");
  await tabTo(page, '[data-pw-stage="1"]');
  ok(/One sentence/.test(await stageTitle(page)), `${width} G1: One sentence`);
  await tabTo(page, "[data-pw-use-frame]");
  await page.keyboard.type("sun.");
  await tabTo(page, "[data-pw-check]");
  ok(/You did every part/.test(await feedback(page)), `${width} G1: frame filled meets the checks`);
  await tabTo(page, '[data-pw-go="1"]');
  await typeInto(page, "#pwText", "The ise melts.");
  await tabTo(page, "[data-pw-check]");
  const g1f = await feedback(page);
  ok(
    /where, when or why/.test(g1f),
    `${width} G1: expand asks one more question (${g1f.slice(0, 120)})`,
  );
  await tabTo(page, "[data-pw-hint]");
  ok((await page.$$(".pw-hints li")).length === 1, `${width} G1: hint ladder opens one rung`);
  await tabTo(page, "[data-pw-model]");
  ok(Boolean(await page.$(".pw-model")), `${width} G1: model after a try`);
  await audit(page, "G1 expand", width);
  await tabTo(page, '[data-pw-go="1"]');
  await typeInto(page, "#pwText", "First the ice is cold. Then it melts in the sun.");
  await tabTo(page, "[data-pw-check]");
  ok(/You did every part/.test(await feedback(page)), `${width} G1: two connected sentences`);
  await tabTo(page, "[data-pw-finish]");

  // ── Grades 2-3 ─────────────────────────────────────────────────────────────────────────────────
  await open(page, "/early/picture-writing?grades=2-3&task=g2-kite");
  await tabTo(page, '[data-pw-stage="3"]');
  ok(/Short paragraph/.test(await stageTitle(page)), `${width} G2: Short paragraph`);
  await typeInto(page, "#pwText", "It is windy. First the wind blows. Next the tree bends.");
  await tabTo(page, "[data-pw-check]");
  ok(/one more sentence/i.test(await feedback(page)), `${width} G2: asks for one more sentence`);
  await page.keyboard.press("Shift+Tab");
  await typeInto(page, "#pwText", " Last the kite flies high. That is why I like wind.");
  await tabTo(page, "[data-pw-check]");
  const g2f = await feedback(page);
  ok(
    /You did every part/.test(g2f),
    `${width} G2: paragraph with topic and closing (${g2f.slice(0, 120)} | ${await page.inputValue("#pwText")})`,
  );
  await tabTo(page, '[data-pw-add-word="1"]');
  await tabTo(page, "[data-pw-finish]");
  await audit(page, "G2 paragraph", width);

  // ── The book, after a reload ───────────────────────────────────────────────────────────────────
  await open(page, "/early/picture-writing?grades=2-3&view=book");
  ok((await page.$$(".pw-piece")).length === 3, `${width} book keeps three pieces across a reload`);
  await audit(page, "book", width);
  ok(!errors.length, `${width}: no console errors ${errors.slice(0, 3).join(" | ")}`);
  await context.close();
}

await browser.close();
server?.close();
for (const p of passes) console.log(`  ok  ${p}`);
for (const f of failures) console.log(`  FAIL ${f}`);
console.log(
  `access-early-writing-e2e: ${failures.length ? "FAIL" : "PASS"} · ${passes.length} checks${failures.length ? ` · ${failures.length} failed` : ""}`,
);
process.exit(failures.length ? 1 : 0);
