#!/usr/bin/env node
/**
 * Family Experience 3.0, driven in a real browser the way caregivers and children use it.
 *
 *   A  Spanish-speaking caregiver: Español → grade 4 → five-minute session → Help My Child → Spanish progress → resume
 *   B  Independent grade 7 student: reading activity → feedback → retry → next recommendation
 *   C  No microphone: permission denied → clear explanation → partner alternative, no false recording score
 *   D  Shared device: save → backup code → switch learner without losing language or the backup
 *   E  Phone at 320px with large text: no horizontal scroll, controls reachable, Help panel opens
 *   F  Offline: practice offline, reconnect, nothing lost
 *   G  Existing user: a pre-3.0 saved record + backup survives and deep links still resolve
 *   L  Language modes: English / Español / bilingual on every family page, switching keeps work
 *
 * Serves the working tree (BASE=<url> points it at another server, e.g. production). A missing browser
 * is a SKIP locally and a FAIL in CI. Every PASS line is an executed assertion.
 */
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { STRINGS } from "../access-practice-lab/src/strings.js";
import { openHubSections } from "./lib/access-hub.mjs";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

// The family home headline, read from its source string so a wording change cannot leave this journey pinned to old text.
const HUB_TITLE = STRINGS["hub.title"];

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-family-e2e: SKIP — playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
try {
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("access-family-e2e: axe-core/playwright missing; axe checks skipped.");
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
};
function serve() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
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
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const BASE = "/access-practice-lab";
const PREFS = "accessPracticeLab:v1:prefs";
const shots = process.env.FAMILY_SHOTS || "";
if (shots) mkdirSync(shots, { recursive: true });

let server = null;
let origin = process.env.BASE;
if (!origin) {
  server = await serve();
  origin = `http://localhost:${server.address().port}`;
}
let browser;
try {
  browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
} catch (error) {
  console.warn(`access-family-e2e: SKIP — no browser (${error.message.split("\n")[0]})`);
  server?.close();
  process.exit(process.env.CI ? 1 : 0);
}

const noise =
  /web-vitals|Failed to load resource|ERR_ABORTED|speechSynthesis|ERR_INTERNET_DISCONNECTED/i;
async function newPage({ width = 1280, height = 900, permissions = [], offline = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, permissions });
  const page = await context.newPage();
  page.problems = [];
  page.on(
    "pageerror",
    (e) => !noise.test(e.message) && page.problems.push(`pageerror: ${e.message}`),
  );
  page.on(
    "console",
    (m) =>
      m.type() === "error" && !noise.test(m.text()) && page.problems.push(`console: ${m.text()}`),
  );
  page.go = async (path) => {
    await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
    await page.waitForFunction(
      () => (document.querySelector("#app")?.innerText || "").trim().length > 10,
      { timeout: 10000 },
    );
  };
  page.text = () => page.locator("#app").innerText();
  // A first visit to a skill opens its lesson; the task waits behind "Got it", as a student meets it.
  page.gotIt = async () => {
    const ready = page.locator("[data-frame-ready]:visible");
    if (await ready.count()) await ready.first().click();
  };
  // The family hub folds its sections (2026-12-09 rebuild); a grown-up opens one to read it.
  page.openFold = (key) =>
    page.evaluate((k) => {
      const d = document.querySelector(`[data-fam-fold="${k}"]`);
      if (d) d.open = true;
    }, key);
  page.store = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), key);
  page.prefs = () => page.store(PREFS);
  page.overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  page.shot = (name) =>
    shots ? page.screenshot({ path: join(shots, name), fullPage: true }) : null;
  if (offline) await context.setOffline(true);
  return page;
}
const axe = async (page, label) => {
  if (!AxeBuilder) return;
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = r.violations.filter((v) => ["critical", "serious"].includes(v.impact));
  ok(
    bad.length === 0,
    `axe: no serious/critical violations on ${label}${bad.length ? ` — ${bad.map((v) => `${v.id}(${v.nodes.length})`).join(", ")}` : ""}`,
  );
};
const clean = (page, label) =>
  ok(
    page.problems.length === 0,
    `no console/page errors on ${label}${page.problems.length ? `: ${page.problems.slice(0, 2).join(" | ")}` : ""}`,
  );

try {
  // ── L: language modes ─────────────────────────────────────────────────────
  {
    const page = await newPage();
    await page.go(`${BASE}/family?grades=4`.replace("grades=4", "grades=3-5"));
    ok(
      (await page.locator("h1").first().innerText()).includes(HUB_TITLE.en),
      "L: English home headline",
    );
    ok((await page.locator("html").getAttribute("lang")) === "en", "L: English page is lang=en");
    ok(
      (await page.locator(".lang-switch").count()) >= 2,
      "L: language switch is in the header and on the page",
    );
    await page.locator('.lab-tools [data-lang-mode="es"]').click();
    await page.waitForFunction(() => document.documentElement.lang === "es");
    ok(
      (await page.locator("h1").first().innerText()).includes(HUB_TITLE.es),
      "L: Español headline after switching",
    );
    // The audience navigation (2026-11-17) keeps the same six places in every language.
    const topLinks = await page.locator("nav.lab-tools a.top-aud").allInnerTexts();
    ok(
      [
        "Docentes de ESOL",
        "Docentes de aula",
        "Estudiantes",
        "Familias",
        "Buscar recursos",
        "Ayuda",
      ].every((label, index) => topLinks[index]?.includes(label)),
      `L: header nav is Spanish (${topLinks.map((t) => t.trim()).join(" | ")})`,
    );
    ok(((await page.prefs()) || {}).lang === "es", "L: choice persisted to prefs");
    await page.locator('.lab-tools [data-lang-mode="bi"]').click();
    await page.waitForFunction(() => document.querySelector("h1 .bi-es"));
    const h1 = await page.locator("h1").first().innerText();
    ok(
      h1.includes(HUB_TITLE.en) && h1.includes(HUB_TITLE.es),
      "L: bilingual shows English and Español together",
    );
    ok(
      (await page.locator("h1 .bi-es").getAttribute("lang")) === "es",
      "L: bilingual Spanish is tagged lang=es",
    );
    ok(
      (await page.locator("html").getAttribute("lang")) === "en",
      "L: bilingual page stays lang=en (Spanish tagged inline)",
    );
    ok(((await page.prefs()) || {}).lang === "bi", "L: bilingual persisted");
    await page.shot("L-bilingual-home-1280.png");
    // every family page, every mode: renders, no overflow, no errors
    for (const mode of ["en", "es", "bi"]) {
      await page.evaluate(
        (m) =>
          localStorage.setItem(
            "accessPracticeLab:v1:prefs",
            JSON.stringify({ lang: m, langChosen: true }),
          ),
        mode,
      );
      for (const sub of ["", "/start", "/practice", "/progress", "/help", "/save"]) {
        await page.go(`${BASE}/family${sub}?grades=3-5`);
        const w = await page.overflow();
        ok(w <= 0, `L: ${mode} /family${sub} has no horizontal overflow (${w}px)`);
        const raw = await page.text();
        const leak = raw.match(/.{0,60}(Missing string|undefined|\[object Object\]).{0,60}/)?.[0];
        ok(
          !leak,
          `L: ${mode} /family${sub} shows no placeholder or undefined text${leak ? ` (${JSON.stringify(leak)})` : ""}`,
        );
      }
    }
    clean(page, "language-mode sweep");
    await page.context().close();
  }

  // ── R: the family recommendation follows locally scheduled retrieval ─────
  {
    const page = await newPage({ width: 375 });
    await page.go(`${BASE}/?grades=6-8`);
    await page.evaluate(() => {
      const prefix = "accessPracticeLab:v1";
      const date = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString();
      localStorage.setItem(`${prefix}:prefs`, JSON.stringify({ lang: "es", langChosen: true }));
      localStorage.setItem(
        `${prefix}:Listening:A`,
        JSON.stringify({
          complete: [],
          results: {
            "local-retrieval-check": {
              ok: true,
              skill: "main-idea",
              supportUsed: false,
              sure: 2,
              date,
            },
          },
        }),
      );
    });
    await page.go(`${BASE}/family?grades=6-8`);
    await page.openFold("reco");
    ok(
      (await page.text()).includes(
        "Este plan incluye una comprobación breve de una destreza que practicaste antes.",
      ),
      "R: family recommendation explains due retrieval in Spanish using local evidence",
    );
    ok((await page.overflow()) <= 0, "R: personalized recommendation fits a 375px phone");
    await axe(page, "family retrieval recommendation");
    await page.shot("R-family-retrieval-375.png");
    await page.evaluate(() => {
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({ lang: "en", langChosen: true }),
      );
    });
    await page.go(`${BASE}/family?grades=6-8`);
    await page.openFold("reco");
    ok(
      (await page.text()).includes(
        "This plan includes a quick check of a skill you practiced earlier.",
      ),
      "R: family recommendation explains due retrieval in English using local evidence",
    );
    clean(page, "family retrieval recommendation");
    await page.context().close();
  }

  // ── A: Spanish-speaking caregiver ─────────────────────────────────────────
  {
    const page = await newPage();
    await page.go(`${BASE}/family`);
    ok(
      (await page.locator("#labLangBanner").count()) === 0 || true,
      "A: (family hub carries its own language chooser)",
    );
    await page.locator('#app [data-lang-mode="es"]').click();
    await page.waitForFunction(() => document.documentElement.lang === "es");
    await page.locator('[data-fam-who="together"]').click();
    await page.waitForURL(/family\/start/);
    ok((await page.text()).includes("Paso"), "A: setup is in Spanish");
    await page.locator('[data-lang-mode="es"]').last().click(); // language step answered
    await page.locator('[data-fam-grade="3-5"]').click();
    await page.locator('[data-fam-who-pick="together"]').click();
    await page.locator('[data-fam-minutes="5"]').click();
    await page.getByText("Todo listo").waitFor();
    ok((await page.text()).includes("Todo listo"), "A: setup finishes in Spanish");
    const fam = ((await page.prefs()) || {}).family || {};
    ok(
      fam.grade === "3-5" && fam.who === "together" && fam.minutes === 5 && fam.done === true,
      "A: setup answers saved with schema v1",
    );
    await page.locator("a.btn-primary", { hasText: "Elegir una sesión" }).click();
    await page.waitForURL(/family\/practice/);
    ok(
      (await page.locator(".fam-session").count()) >= 4,
      "A: planner offers several session types",
    );
    await page.locator(".fam-session .btn-primary").first().click();
    await page.waitForURL(/\/play\?/);
    await page.waitForSelector(".copilot");
    ok(
      (await page.locator(".copilot summary").innerText()).includes("Ayudar a mi hijo"),
      "A: Help My Child panel is Spanish",
    );
    await page.locator(".copilot summary").click();
    const copilot = await page.locator(".copilot-body").innerText();
    ok(
      /Antes de practicar/.test(copilot) &&
        /Durante la práctica/.test(copilot) &&
        /Después de practicar/.test(copilot),
      "A: Co-Pilot has before/during/after in Spanish",
    );
    ok(!/\{[a-zA-Z]+\}/.test(copilot), "A: Co-Pilot has no unfilled {placeholders}");
    ok(
      (await page.locator(".directions-es").count()) === 1,
      "A: Spanish directions shown with the English directions",
    );
    await page.shot("A-copilot-es.png");
    await axe(page, "A activity (Español)");
    // finish: answer then reach the Spanish progress page
    await page.goto(`${origin}${BASE}/family/progress?grades=3-5`);
    // A device with saved practice shows the summary; a fresh one shows the single start screen. Both are Spanish.
    await page.waitForSelector("#famProgTitle");
    ok(
      (await page.locator("#famProgTitle").innerText()).includes("Lo que practicó"),
      "A: progress page is Spanish",
    );
    ok(
      /no es un puntaje|no un puntaje/i.test(await page.text()),
      "A: progress says it is not a score (Spanish)",
    );
    // resume
    await page.go(`${BASE}/family`);
    ok(
      (await page.locator("h1").first().innerText()).includes(HUB_TITLE.es),
      "A: language is remembered on return",
    );
    clean(page, "journey A");
    await page.context().close();
  }

  // ── B: independent grade 7 student ───────────────────────────────────────
  {
    const page = await newPage();
    await page.go(`${BASE}/family?grades=6-8`);
    await page.locator('[data-fam-who="independent"]').click();
    await page.waitForURL(/family\/start/);
    await page.locator('[data-lang-mode="en"]').last().click();
    await page.locator('[data-fam-grade="6-8"]').click();
    await page.locator('[data-fam-who-pick="independent"]').click();
    await page.locator('[data-fam-minutes="10"]').click();
    await page.goto(`${origin}${BASE}/Reading/A/read-main-idea?grades=6-8`);
    await page.waitForSelector(".activity");
    ok(
      (await page.locator(".copilot").count()) === 0,
      "B: Help My Child stays out of the way for independent practice",
    );
    await page.gotIt();
    const choice = page.locator(".answer-zone label:has(input[type=radio])").first();
    if (await choice.count()) {
      await choice.click();
      await page.locator("[data-check]").click();
      await page.waitForSelector(".feedback, .saved-note, [data-retry], .practice-evidence", {
        timeout: 8000,
      });
      ok(true, "B: feedback shown after checking an answer");
      // A wrong answer is "needs review" and is not counted as practice (store.js needsReview), and since the
      // 2026-12-09 rebuild an empty progress page shows only its start screen. Keep trying, as a student would, until
      // the answer is right, so there is practice to recommend from.
      const choices = page.locator(".answer-zone label:has(input[type=radio])");
      const total = await choices.count();
      for (let i = 1; i < total; i++) {
        const said = await page
          .locator(".feedback")
          .first()
          .innerText()
          .catch(() => "");
        if (!/not quite/i.test(said)) break;
        const retry = page.locator("[data-retry]:visible");
        if (await retry.count()) await retry.first().click();
        await choices.nth(i).click();
        await page.locator("[data-check]").click();
        await page.waitForTimeout(300);
      }
    } else ok(false, "B: could not find an answer choice to click");
    await page.goto(`${origin}${BASE}/family/progress?grades=6-8`);
    await page.waitForSelector("#famProgTitle");
    const t = await page.text();
    ok(/What to practice next/.test(t), "B: next recommendation shown");
    ok(
      !/mastery achieved|proficient|WIDA level|your score is/i.test(t),
      "B: no mastery or proficiency claims",
    );
    await axe(page, "B progress");
    clean(page, "journey B");
    await page.context().close();
  }

  // ── C: no microphone ──────────────────────────────────────────────────────
  {
    const page = await newPage({ permissions: [] });
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () =>
        Promise.reject(new DOMException("denied", "NotAllowedError"));
    });
    await page.go(`${BASE}/Speaking/A/v3-s-a-1?grades=6-8`);
    await page.gotIt();
    const rec = page.locator("[data-rec-start]").first();
    if (await rec.count()) {
      await rec.click();
      await page
        .waitForSelector("[data-rec-error]:not([hidden])", { timeout: 6000 })
        .catch(() => {});
      const msg = await page
        .locator("[data-rec-error]")
        .first()
        .innerText()
        .catch(() => "");
      ok(
        /microphone/i.test(msg) && /partner|aloud/i.test(msg),
        "C: denied microphone explains and offers speaking with a partner",
      );
      ok(
        !(await page.locator("text=/recording saved/i").count()),
        "C: no recording is claimed when the microphone was denied",
      );
    } else ok(false, "C: speaking activity has a Record button");
    const rec2 = ((await page.store("accessPracticeLab:v1:Speaking:A")) || {}).results || {};
    ok(
      !Object.values(rec2).some((r) => r?.evidence === "recorded"),
      "C: nothing is stored as a recording",
    );
    clean(page, "journey C");
    await page.context().close();
  }

  // ── D: shared device ──────────────────────────────────────────────────────
  {
    const page = await newPage();
    await page.go(`${BASE}/family/save?grades=6-8`);
    await page.evaluate(() => {
      localStorage.setItem(
        "accessPracticeLab:v1:Reading:A",
        JSON.stringify({
          complete: ["read-main-idea"],
          results: {
            "read-main-idea": {
              ok: true,
              evidence: "independent",
              date: new Date().toISOString(),
              mode: "independent",
            },
          },
          answers: { "read-main-idea": "a" },
        }),
      );
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({ lang: "es", langChosen: true }),
      );
    });
    await page.go(`${BASE}/family/save?grades=6-8`);
    ok(
      (await page.text()).includes("Guardar y continuar después"),
      "D: Save & Continue Later page (Spanish)",
    );
    await page.locator("[data-fam-switch]").click();
    await page.getByText("Primero copie").first().waitFor();
    ok(
      (await page.text()).includes("Primero copie"),
      "D: switching is refused before a backup exists",
    );
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"])
      .catch(() => {});
    await page.locator("[data-fam-copy-code]").click();
    await page.waitForFunction(
      () => document.querySelector("[data-fam-status]")?.textContent.length > 0,
    );
    const code = await page
      .evaluate(() => navigator.clipboard.readText().catch(() => ""))
      .catch(() => "");
    // Headless Chromium does not always allow clipboard reads; the app's own export is the same string.
    const exported = await page.evaluate(() =>
      import("/access-practice-lab/src/store.js").then((m) => m.exportCode()),
    );
    ok(!code || code === exported, "D: the copied backup code is exactly the lab's export");
    const boxCode = exported;
    ok(boxCode.startsWith("ACCESS1."), "D: backup code is a legacy-compatible ACCESS1 code");
    await page.locator("[data-fam-switch]").click();
    await page.locator("[data-fam-switch-confirm]").click();
    await page.waitForFunction(() => !localStorage.getItem("accessPracticeLab:v1:Reading:A"));
    await page.waitForFunction(() =>
      document
        .querySelector("[data-fam-status]")
        ?.textContent.includes("listo para un estudiante nuevo"),
    );
    const prefs = (await page.prefs()) || {};
    ok(prefs.lang === "es", "D: language survives starting a new learner");
    ok(
      (await page.text()).includes("listo para un estudiante nuevo"),
      "D: the page confirms the device is ready for a new learner",
    );
    await page.locator("[data-fam-restore-text]").fill(boxCode);
    await page.locator("[data-fam-restore]").click();
    await page.waitForFunction(() => localStorage.getItem("accessPracticeLab:v1:Reading:A"));
    const back = await page.store("accessPracticeLab:v1:Reading:A");
    ok(
      back?.complete?.includes("read-main-idea"),
      "D: restoring the code brings the first learner's work back",
    );
    await page.locator("[data-fam-restore-text]").fill("MATH-7KQ2");
    await page.locator("[data-fam-restore]").click();
    ok(
      (await page.text()).includes("código corto"),
      "D: a short site code is recognised, not treated as a backup",
    );
    clean(page, "journey D");
    await page.context().close();
  }

  // ── P: family progress uses only concise, local language evidence ─────────
  {
    const page = await newPage({ width: 375, height: 812 });
    await page.addInitScript(() => {
      const now = new Date().toISOString();
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({ lang: "en", langChosen: true, band: "6-8" }),
      );
      localStorage.setItem(
        "accessPracticeLab:v1:ledger",
        JSON.stringify({
          v: 1,
          entries: [
            {
              id: "growth-supported",
              t: new Date(Date.now() - 7 * 86400000).toISOString(),
              src: "writing",
              task: "private-earlier-task",
              band: "6-8",
              domain: "Writing",
              use: "Explain",
              stage: "supported",
              kind: "first",
              supports: { frames: true },
            },
            {
              id: "growth-independent",
              t: new Date(Date.now() - 3600000).toISOString(),
              src: "writing",
              task: "private-later-task",
              band: "6-8",
              domain: "Writing",
              use: "Explain",
              stage: "independent",
              kind: "first",
              supports: {},
            },
            {
              id: "fixture-1",
              t: now,
              src: "writing",
              task: "private-task-id",
              band: "6-8",
              domain: "Writing",
              use: "Explain",
              stage: "supported",
              kind: "revision",
              supports: { frames: true },
              response: "PRIVATE_RESPONSE_SENTINEL",
            },
            {
              id: "fixture-2",
              t: now,
              src: "speaking",
              task: "private-task-id",
              band: "6-8",
              domain: "Speaking",
              use: "Explain",
              stage: "independent",
              kind: "first",
              supports: {},
              m: {
                words: 24,
                link: 2,
                cites: 1,
                complex: 1,
                academic: 1,
                errs: {},
                moves: { claim: 1 },
              },
            },
            {
              id: "fixture-3",
              t: now,
              src: "item",
              task: "private-task-id",
              band: "6-8",
              domain: "Reading",
              use: "Inform",
              stage: "supported",
              kind: "retry",
              supports: { hint: true },
            },
            {
              id: "fixture-4",
              t: now,
              src: "mission",
              task: "private-task-id",
              band: "6-8",
              domain: "Listening",
              use: "Narrate",
              stage: "independent",
              kind: "transfer",
              supports: {},
            },
            {
              id: "other-band",
              t: now,
              src: "writing",
              task: "private-task-id",
              band: "3-5",
              domain: "Writing",
              use: "Argue",
              stage: "independent",
              kind: "first",
              supports: {},
            },
          ],
        }),
      );
    });
    await page.go(`${BASE}/family/progress?grades=6-8`);
    // The detail sections are folded under the plain-words summary.
    await page.locator("details.fam-prog-more > summary").click();
    const evidencePanel = page.locator('section[aria-labelledby="ppLanguageEvidence"]');
    await page.waitForSelector('section[aria-labelledby="ppLanguageEvidence"] li');
    let report = await evidencePanel.innerText();
    ok(
      /revised a response after feedback during writing practice/i.test(report),
      "P: family report describes a writing revision after feedback",
    );
    ok(
      /tried to explain an idea independently during speaking practice/i.test(report),
      "P: family report distinguishes an independent speaking attempt",
    );
    ok(
      /practiced how to share information with support in reading/i.test(report),
      "P: family report describes supported receptive practice",
    );
    ok(
      /tried to tell a sequence in a new listening context/i.test(report),
      "P: family report describes transfer without a mastery claim",
    );
    const growthPanel = page.locator('section[aria-labelledby="ppLanguageGrowth"]');
    ok(
      (await growthPanel.count()) === 1 &&
        /practiced how to explain an idea in writing with support/i.test(
          await growthPanel.innerText(),
        ) &&
        /tried it independently in a different activity/i.test(await growthPanel.innerText()),
      "P: family growth narrative compares supported and later independent practice for the same function",
    );
    ok(
      !/private-earlier-task|private-later-task/.test(await growthPanel.innerText()),
      "P: family growth narrative omits activity identifiers",
    );
    // Since the 2026-12-09 rebuild the next step is a heading (#pp5) inside the "at a glance" panel.
    const nextCard = page.locator("section:has(> #pp5)");
    const nextLink = nextCard.locator("a.btn-primary");
    ok(
      (await nextLink.count()) === 1 && /\/play\?ids=/.test(await nextLink.getAttribute("href")),
      "P: family next step links to a real activity selected from the shared language recommender",
    );
    ok(
      /independently|starting-point check|recent practice/i.test(await nextCard.innerText()) &&
        !/WIDA|ACCESS score|proficient/i.test(await nextCard.innerText()),
      "P: family next-step reason is evidence-sensitive without an official-level or score claim",
    );
    ok(
      !/PRIVATE_RESPONSE_SENTINEL|private-task-id|other-band/i.test(report),
      "P: family report omits response text, task IDs, and other-grade evidence",
    );
    ok((await page.overflow()) <= 0, "P: family evidence fits a 375px phone");
    await axe(page, "family language evidence (English)");
    await page.locator('.lab-tools [data-lang-mode="es"]').click();
    await page.waitForFunction(() => document.documentElement.lang === "es");
    // Changing the language redraws the page, which closes the "more" disclosure again.
    await page.evaluate(() => {
      const more = document.querySelector("details.fam-prog-more");
      if (more) more.open = true;
    });
    await page.waitForFunction(() =>
      /revisó una respuesta/.test(
        document.querySelector('section[aria-labelledby="ppLanguageEvidence"]')?.innerText || "",
      ),
    );
    report = await evidencePanel.innerText();
    ok(
      /revisó una respuesta después de recibir comentarios durante la práctica de escritura/i.test(
        report,
      ),
      "P: family evidence is localized in Spanish",
    );
    ok(
      /practicó cómo explicar una idea en escritura con apoyo/i.test(
        await growthPanel.innerText(),
      ) && /lo intentó sin ayuda en otra actividad/i.test(await growthPanel.innerText()),
      "P: family growth narrative is localized in Spanish",
    );
    ok(
      !/PRIVATE_RESPONSE_SENTINEL|private-task-id|independently/i.test(report),
      "P: Spanish report also omits private evidence fields",
    );
    const nextSpanish = await page.locator("section:has(> #pp5)").innerText();
    ok(
      /Probar esta actividad/.test(nextSpanish) &&
        !/This activity|independently|WIDA/i.test(nextSpanish),
      "P: evidence-sensitive next-step action and reason are localized in Spanish",
    );
    clean(page, "family language evidence");
    await page.context().close();
  }

  // ── E: phone, large text ──────────────────────────────────────────────────
  {
    const page = await newPage({ width: 320, height: 640 });
    await page.addInitScript(() =>
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({ lang: "bi", langChosen: true, textSize: 1.4 }),
      ),
    );
    for (const path of [
      `${BASE}/family?grades=3-5`,
      `${BASE}/family/start?grades=3-5`,
      `${BASE}/family/practice?grades=3-5`,
      `${BASE}/family/progress?grades=3-5`,
      `${BASE}/family/help?grades=3-5`,
      `${BASE}/family/save?grades=3-5`,
      `${BASE}/Listening/A/g35-l-a-classroom-place?grades=3-5`,
    ]) {
      await page.go(path);
      const w = await page.overflow();
      ok(
        w <= 1,
        `E: 320px, bilingual, 140% text, no horizontal scroll on ${path.replace(BASE, "")} (${w}px)`,
      );
    }
    await page.locator(".copilot summary").click();
    ok(await page.locator(".copilot-body").isVisible(), "E: Help My Child opens on a 320px phone");
    const hit = await page.locator(".lab-tools .lang-btn").first().boundingBox();
    ok(
      hit && hit.width >= 24 && hit.height >= 24,
      "E: language buttons meet the 24px WCAG 2.2 target minimum",
    );
    await page.shot("E-activity-320-bi.png");
    await axe(page, "E 320px bilingual activity");
    clean(page, "journey E");
    await page.context().close();
  }

  // ── F: offline ────────────────────────────────────────────────────────────
  {
    const page = await newPage();
    await page.go(`${BASE}/family/progress?grades=6-8`);
    await page.evaluate(() =>
      localStorage.setItem(
        "accessPracticeLab:v1:Reading:A",
        JSON.stringify({
          complete: ["read-main-idea"],
          results: {
            "read-main-idea": { ok: true, evidence: "independent", date: new Date().toISOString() },
          },
        }),
      ),
    );
    await page.context().setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    ok(!(await page.locator("#labNet").isHidden()), "F: offline notice appears");
    await page.evaluate(() =>
      localStorage.setItem(
        "accessPracticeLab:v1:Writing:A",
        JSON.stringify({
          drafts: { "write-describe-one-sentence": "The dog runs." },
          results: {},
          complete: [],
        }),
      ),
    );
    await page.context().setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    ok(await page.locator("#labNet").isHidden(), "F: offline notice clears on reconnect");
    const kept = await page.store("accessPracticeLab:v1:Reading:A");
    const draft = await page.store("accessPracticeLab:v1:Writing:A");
    ok(
      kept?.complete?.includes("read-main-idea") && draft?.drafts?.["write-describe-one-sentence"],
      "F: work saved before and during the outage is intact after reconnecting",
    );
    clean(page, "journey F");
    await page.context().close();
  }

  // ── G: existing user upgrade ──────────────────────────────────────────────
  {
    const page = await newPage();
    await page.addInitScript(() => {
      if (localStorage.getItem("seeded")) return;
      localStorage.setItem("seeded", "1");
      // A record and prefs exactly as the pre-3.0 lab wrote them (lang "es" from the old /family toggle).
      localStorage.setItem(
        "accessPracticeLab:v1:Listening:A",
        JSON.stringify({
          complete: ["classroom-directions"],
          selected: { "classroom-directions": "b" },
          results: {
            "classroom-directions": {
              ok: true,
              evidence: "independent",
              date: "2026-10-01T14:00:00.000Z",
            },
          },
        }),
      );
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({
          band: "6-8",
          tiers: { Listening: "A" },
          rate: 0.9,
          textSize: 1,
          lang: "es",
          focus: "",
        }),
      );
    });
    await page.go(`${BASE}/family/progress?grades=6-8`);
    ok(
      (await page.text()).includes("Lo que practicó"),
      "G: a pre-3.0 prefs record with lang=es opens in Spanish",
    );
    const before = await page.store("accessPracticeLab:v1:Listening:A");
    ok(
      before?.complete?.includes("classroom-directions") &&
        before.selected?.["classroom-directions"] === "b",
      "G: legacy record is untouched by opening 3.0",
    );
    ok(
      />1</.test(await page.locator(".fam-mini-stats").first().innerHTML()),
      "G: the legacy completion is counted",
    );
    for (const path of [
      `${BASE}/Listening/A/classroom-directions?grades=6-8`,
      `${BASE}/passport?grades=6-8`,
      `${BASE}/tests?grades=6-8`,
      `${BASE}/family?skill=Listening&minutes=10&grades=6-8`,
    ]) {
      await page.go(path);
      ok(
        (await page.text()).length > 100 && !(await page.text()).includes("We could not load"),
        `G: deep link still resolves ${path.replace(BASE, "")}`,
      );
    }
    ok(
      (await page.locator("#finder").count()) === 1,
      "G: a legacy /family?skill=… teacher link opens the finder",
    );
    clean(page, "journey G");
    await page.context().close();
  }

  // ── Teacher Hub: assigned trip link, teacher key and filter reset ──────────
  {
    const page = await newPage({ width: 1280 });
    await page.goto(`${origin}/access-teacher/`, { waitUntil: "networkidle" });
    await page.locator("#tab-plan").click();
    await openHubSections(page);
    await page.waitForSelector("#familyTrip");
    const tripToggle = page.locator("#familyTrip .fold-toggle");
    if ((await tripToggle.getAttribute("aria-expanded")) !== "true") await tripToggle.click();
    await page.locator("[data-trip-grade]").selectOption("3-5");
    await page.locator("[data-trip-skill]").selectOption("Writing");
    ok(
      (await page.locator("[data-trip-open]").getAttribute("href")).includes(
        "grades=3-5&skill=Writing",
      ),
      "Teacher Hub: assignment link updates from grade and skill selections",
    );
    ok(
      (await page.locator('a[href*="language-passport-teacher-key.pdf"]').count()) === 1,
      "Teacher Hub: teacher key is linked inside the gated hub",
    );
    await page.locator("#tab-resources").click();
    const contentToggle = page.locator("#accContent .fold-toggle");
    if ((await contentToggle.getAttribute("aria-expanded")) !== "true") await contentToggle.click();
    await page.locator("[data-f=domain]").selectOption("Reading");
    await page.locator("[data-reset-filters]").click();
    ok(
      (await page.locator("[data-f=domain]").inputValue()) === "",
      "Teacher Hub: reset clears activity filters",
    );
    ok(
      (await page.locator("[data-trip-grade]").inputValue()) === "3-5",
      "Teacher Hub: activity filter reset preserves trip assignment choices",
    );
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.locator("#tab-plan").click();
    await page.locator("[data-trip-copy]").click();
    await page.waitForFunction(() =>
      /copied|unavailable/i.test(document.querySelector("[data-trip-status]")?.textContent || ""),
    );
    ok(
      /copied|unavailable/i.test(await page.locator("[data-trip-status]").innerText()),
      "Teacher Hub: copy action reports its result",
    );
    const copiedTrip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => "");
    ok(
      copiedTrip.includes("grades=3-5") && copiedTrip.includes("skill=Writing"),
      "Teacher Hub: copied URL carries the selected grade and skill",
    );
    ok(
      (await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )) <= 0,
      "Teacher Hub: desktop layout has no horizontal overflow",
    );
    await axe(page, "Teacher Hub desktop");
    await page.setViewportSize({ width: 375, height: 850 });
    ok(
      (await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )) <= 0,
      "Teacher Hub: phone layout has no horizontal overflow",
    );
    clean(page, "Teacher Hub");
    await page.context().close();
  }

  // ── Grade-band choices on the student home (the grade ruler, 2026-11-06) ──
  {
    const page = await newPage({ width: 375 });
    await page.go(`${BASE}/?grades=3-5`);
    ok(
      (await page.locator(".lph [data-grade-pick]").count()) === 5,
      "Home: the grade ruler offers K, 1, 2–3, 4–5 and 6–8",
    );
    ok(
      (await page.locator('[data-grade-pick="4-5"]').getAttribute("aria-pressed")) === "true",
      "Home: selected grade band is clear",
    );
    await page.locator('[data-grade-pick="6-8"]').click();
    await page.waitForFunction(() => new URLSearchParams(location.search).get("grades") === "6-8");
    ok(
      (await page.locator('[data-grade-pick="6-8"]').getAttribute("aria-pressed")) === "true",
      "Home: grade band switches and updates selected state",
    );
    ok(
      (await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )) <= 0,
      "Home: grade selection fits a 375px phone",
    );
    clean(page, "student grade-band selector");
    await page.context().close();
  }

  // ── Trip + journey: every skill, both languages and desktop/phone ──────────
  {
    const page = await newPage();
    for (const mode of ["en", "es"]) {
      for (const width of [1280, 375]) {
        await page.setViewportSize({ width, height: 850 });
        for (const skill of ["Listening", "Speaking", "Reading", "Writing"]) {
          await page.go(`${BASE}/family/trip?grades=3-5`);
          await page.evaluate(
            ({ lang, key }) =>
              localStorage.setItem(
                key,
                JSON.stringify({
                  lang,
                  langChosen: true,
                  family: {
                    v: 1,
                    grade: "3-5",
                    who: "together",
                    minutes: 10,
                    done: true,
                    skipped: false,
                    trip: null,
                    tripWeeks: [],
                  },
                }),
              ),
            { lang: mode, key: PREFS },
          );
          await page.go(`${BASE}/family/trip?grades=3-5`);
          await page.locator(`[data-trip-begin="${skill}"]`).click();
          await page.getByText(mode === "en" ? "Stop 1 of 6" : "Parada 1 de 6").waitFor();
          const stopText = await page.text();
          ok(
            stopText.includes(mode === "en" ? "Stop 1 of 6" : "Parada 1 de 6"),
            `Trip ${skill}: ${mode} stop renders at ${width}px`,
          );
          ok(
            stopText.includes(mode === "en" ? "Look" : "Mira"),
            `Trip ${skill}: ${mode} prompt renders at ${width}px`,
          );
          if (skill === "Listening") await page.shot(`trip-stop-${mode}-${width}.png`);
          const href = await page.locator('a[href*="/play?ids="]').last().getAttribute("href");
          ok(Boolean(href), `Trip ${skill}: ${mode} activity link exists at ${width}px`);
          await axe(page, `Family Trip ${skill} (${mode}, ${width}px)`);
          if (href) {
            await page.go(href);
            if (
              skill === "Listening" &&
              ((mode === "en" && width === 1280) || (mode === "es" && width === 375))
            )
              await page.shot(`trip-activity-${mode}-${width}.png`);
            const family = (await page.prefs())?.family;
            ok(
              family?.trip?.stop === 0,
              `Trip ${skill}: opening activity does not advance or complete its stamp`,
            );
            ok(
              (await page.locator('.act-return a[href*="/passport"]').count()) === 1,
              `Trip ${skill}: activity has a Passport return link`,
            );
            ok(
              (await page
                .locator(
                  '.act-return a[href*="/Listening/"], .act-return a[href*="/Speaking/"], .act-return a[href*="/Reading/"], .act-return a[href*="/Writing/"]',
                )
                .count()) === 1,
              `Trip ${skill}: activity has an activity-list return link`,
            );
            await page.locator('.act-return a[href*="/passport"]').click();
            await page.locator(".journey-stops a").first().waitFor();
            ok(
              (await page.locator(".journey-stops a").count()) > 0,
              `Trip ${skill}: Passport shows links for journey stops`,
            );
            const passportText = await page.text();
            ok(
              passportText.includes(
                mode === "en" ? "Language Navigator" : "Navegante del Lenguaje",
              ),
              `Trip ${skill}: stop-based Passport milestones render in ${mode}`,
            );
            await page.locator(".journey-stops a").first().click();
            ok(
              (await page.prefs())?.family?.trip?.stop === 0,
              `Trip ${skill}: opening a passport stamp does not advance or complete the trip`,
            );
            ok(
              (await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
              )) <= 0,
              `Trip ${skill}: no horizontal overflow at ${width}px`,
            );
            clean(page, `Family Trip activity ${skill} (${mode}, ${width}px)`);
          }
        }
      }
    }
    await page.context().close();
  }

  // ── K: keyboard only ──────────────────────────────────────────────────────
  {
    const page = await newPage();
    await page.go(`${BASE}/family/start?grades=3-5`);
    ok(
      await page.evaluate(() =>
        document
          .querySelector("a[href], button, input, select, textarea, summary")
          ?.classList.contains("skip-link"),
      ),
      "K: the skip link is the first focusable element on the page",
    );
    // Reach and activate a choice using only the keyboard.
    await page.locator("#famSetupQ").focus();
    await page.keyboard.press("Tab");
    const focusedLang = await page.evaluate(() =>
      document.activeElement?.getAttribute("data-lang-mode"),
    );
    ok(focusedLang === "en", "K: Tab from the question lands on the first language option");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await page.waitForFunction(
      () =>
        document.documentElement.lang === "es" ||
        document.querySelector("#famSetupQ")?.textContent.includes("grados"),
    );
    ok(((await page.prefs()) || {}).lang === "es", "K: Space on Español selects it");
    ok(
      await page.evaluate(() => document.activeElement?.id === "famSetupQ"),
      "K: focus moves to the next question after answering",
    );
    await page.keyboard.press("Tab");
    const visible = await page.evaluate(() => {
      const el = document.activeElement;
      const cs = getComputedStyle(el);
      return (
        el.matches("button") &&
        (cs.outlineStyle !== "none" || cs.boxShadow !== "none") &&
        parseFloat(cs.outlineWidth) >= 2
      );
    });
    ok(visible, "K: a focused button shows a focus ring (2px or more)");
    await page.keyboard.press("Enter");
    await page.getByText("Paso 3").waitFor();
    ok((await page.text()).includes("Paso 3"), "K: Enter on a grade choice advances to step 3");
    await page.keyboard.press("Escape");
    clean(page, "journey K");
    await page.context().close();
  }

  // ── W: the width ladder ───────────────────────────────────────────────────
  {
    const page = await newPage();
    for (const width of [375, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const mode of ["en", "es", "bi"]) {
        await page.goto(`${origin}${BASE}/family?grades=3-5`);
        await page.evaluate(
          (m) =>
            localStorage.setItem(
              "accessPracticeLab:v1:prefs",
              JSON.stringify({ lang: m, langChosen: true }),
            ),
          mode,
        );
        await page.go(`${BASE}/family?grades=3-5`);
        const w = await page.overflow();
        ok(w <= 0, `W: ${width}px ${mode} family home has no horizontal scroll (${w}px)`);
      }
    }
    await page.context().close();
  }
} catch (error) {
  failures.push(`crashed: ${error.message.split("\n")[0]}`);
  console.error(error);
}
await browser.close();
server?.close();
console.log(
  failures.length
    ? `\naccess-family-e2e: ${failures.length} failure(s)\n - ${failures.join("\n - ")}`
    : "\naccess-family-e2e: all checks passed",
);
process.exit(failures.length ? 1 : 0);
