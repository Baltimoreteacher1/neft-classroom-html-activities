#!/usr/bin/env node
import { setLogSink } from "../functions/_lib/security/log.js";
import { onRequest } from "../functions/api/class/[[path]].js";
import { serveAccess } from "./lib/access-serve.mjs";
/**
 * Live captions, driven in Chromium with TWO browser contexts (a teacher and a student in the same class) against the
 * real caption server code (functions/api/class, on the in-memory D1 fake). The teacher starts a room and types, the
 * student reads it, picks a bigger text size, asks for a simpler line, turns on Spanish (an authored line gets Spanish,
 * an unknown line says "not available"), flags a line, and the teacher sees the flag; the teacher stops the room and the
 * student sees it end. Also: a faked on-device recognizer turns speech into captions, the family message composer
 * fills and enables Copy, axe is clean on all three pages, no horizontal scroll at 375px, no request leaves the site,
 * no console errors. A missing browser is a SKIP locally and a FAIL in CI.
 */
import { d1, freshDb } from "./privacy-d1-fake.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("live-captions-e2e: SKIP: playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
setLogSink(() => {});
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

// ---- the real server code on a fake D1 ----------------------------------------
const KEY = "e2e-teacher-key";
const env = { DB: d1(freshDb()), TEACHER_KEY: KEY };
let ip = 0;
async function api(path, { method = "GET", headers = {}, body } = {}) {
  const res = await onRequest({
    request: new Request(`http://127.0.0.1/api/class/${path}`, {
      method,
      headers: {
        "cf-connecting-ip": `10.9.${Math.floor(++ip / 250)}.${ip % 250}`,
        ...headers,
        ...(body ? { "content-type": "application/json" } : {}),
      },
      ...(body ? { body } : {}),
    }),
    env,
    params: { path: path.split("?")[0].split("/").filter(Boolean) },
  });
  return res;
}
const created = await (
  await api("create", {
    method: "POST",
    headers: { "x-teacher-key": KEY },
    body: JSON.stringify({ app: "language", title: "Period 2" }),
  })
).json();
const joined = await (
  await api("join", { method: "POST", body: JSON.stringify({ code: created.code, alias: "Mina" }) })
).json();
const CODE = created.code;
const LINK = {
  code: CODE,
  studentId: joined.studentId,
  studentKey: joined.studentKey,
  alias: "Mina",
  title: "Period 2",
  dirtyAt: 0,
  syncedAt: 0,
  remoteAt: 0,
};

const { server, base } = await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`live-captions-e2e: SKIP: no browser (${error.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const HARNESS = /web-vitals|Failed to load resource/;
const problems = [];
const foreign = [];
async function newPage(init, viewport = { width: 1100, height: 900 }) {
  const context = await browser.newContext({ viewport, permissions: [] });
  await context.addInitScript(init.script, init.arg);
  // The static server has no /api: send class calls to the real handler.
  await context.route("**/api/class/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const res = await api(url.pathname.replace("/api/class/", "") + url.search, {
      method: req.method(),
      headers: req.headers(),
      body: req.postData() || undefined,
    });
    await route.fulfill({
      status: res.status,
      contentType: "application/json",
      body: await res.text(),
    });
  });
  const page = await context.newPage();
  page.on(
    "console",
    (m) => m.type() === "error" && !HARNESS.test(m.text()) && problems.push(m.text()),
  );
  page.on("pageerror", (e) => !HARNESS.test(e.message) && problems.push(e.message));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.origin !== base && !u.protocol.startsWith("data") && !u.protocol.startsWith("blob"))
      foreign.push(r.url());
  });
  return page;
}

const teacherInit = {
  script: ({ code, passcode, fakeSpeech }) => {
    localStorage.setItem(
      "accessPracticeLabClass:v1:teacher-classes",
      JSON.stringify([{ code, passcode, title: "Period 2" }]),
    );
    if (fakeSpeech) {
      window.__rec = null;
      window.SpeechRecognition = class {
        static available = async () => "available";
        constructor() {
          this._l = false;
          window.__rec = this;
        }
        get processLocally() {
          return this._l;
        }
        set processLocally(v) {
          this._l = v === true;
        }
        start() {
          this.started = true;
        }
        stop() {}
      };
    }
  },
  arg: { code: CODE, passcode: created.teacherPasscode, fakeSpeech: true },
};
const studentInit = {
  script: ({ link }) =>
    localStorage.setItem("accessPracticeLabClass:v1:link", JSON.stringify(link)),
  arg: { link: LINK },
};

try {
  const teacher = await newPage(teacherInit);
  const student = await newPage(studentInit);
  await student.goto(`${base}/access-practice-lab/captions`, { waitUntil: "networkidle" });
  await student.locator("#capStatus").waitFor();
  ok(
    /No captions are running/.test(await student.locator("#capStatus").innerText()) ||
      /Looking for/.test(await student.locator("#capStatus").innerText()),
    "student sees that no room is running yet",
  );

  await teacher.goto(`${base}/access-practice-lab/captions/teacher`, { waitUntil: "networkidle" });
  await teacher.locator('[data-use="saved"]').click();
  await teacher.locator('[data-room="open"]').click();
  await teacher.locator('#capState[data-state="live"]').waitFor();
  ok(true, "teacher opens the room from a saved class");

  const type = async (text) => {
    await teacher.locator("#capLine").fill(text);
    await teacher.locator("#capLine").press("Enter");
    await teacher
      .locator("#capSent li", { hasText: text.slice(0, 20) })
      .first()
      .waitFor();
  };
  await type("Open your notebook to page ten.");
  await student
    .locator(".lp-caption__text", { hasText: "Open your notebook to page ten." })
    .waitFor({ timeout: 10000 });
  ok(true, "student sees the teacher's typed line");
  ok(
    /live/i.test(await student.locator("#capStatus").innerText()),
    "student sees the room is live",
  );

  // text size
  const sizeBefore = await student
    .locator(".lp-caption-strip")
    .evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
  await student.locator('[data-size="1"]').click();
  await student.locator('[data-size="1"]').click();
  const sizeAfter = await student
    .locator(".lp-caption-strip")
    .evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
  ok(
    sizeAfter > sizeBefore * 1.4,
    `text size control makes captions bigger (${sizeBefore}px to ${sizeAfter}px)`,
  );

  // simpler
  await type("The researchers demonstrated that the plants require sunlight.");
  await student
    .locator(".lp-caption__text", { hasText: "researchers demonstrated" })
    .waitFor({ timeout: 10000 });
  const hard = student.locator(".lp-caption__line", { hasText: "researchers demonstrated" });
  await hard.locator('[data-act="simpler"]').click();
  await hard.locator(".lp-caption__below", { hasText: "need sunlight" }).waitFor();
  ok(true, "'Say it again simpler' shows an authored-rule rewrite under the line");

  // home language: authored line and unknown line
  await type("Hello! Welcome back.");
  await student
    .locator(".lp-caption__text", { hasText: "Welcome back" })
    .waitFor({ timeout: 10000 });
  await student.locator('.lp-home-lang__btn[data-lang="es"]').click();
  const welcome = student.locator(".lp-caption__line", { hasText: "Welcome back" });
  ok(/Hola/.test(await welcome.innerText()), "an authored line shows its Spanish");
  ok(
    /Not available in this language yet/.test(await hard.innerText()),
    "an unknown line says it is not available in Spanish yet",
  );
  await student.locator('.lp-home-lang__btn[data-lang=""]').click();

  // flag a line, teacher sees it
  await student.locator('.lp-caption__line:has-text("Welcome back") [data-act="check"]').click();
  await teacher.locator("#capReplies li", { hasText: "Mina" }).waitFor({ timeout: 10000 });
  ok(
    /Welcome back/.test(await teacher.locator("#capReplies li").first().innerText()),
    "the teacher sees the student's check note with the line",
  );

  // pause
  await teacher.locator('[data-room="pause"]').click();
  await student.locator("#capStatus", { hasText: /paused/i }).waitFor({ timeout: 10000 });
  ok(true, "student sees the pause");
  await teacher.locator('[data-room="resume"]').click();

  // on-device speech (faked recognizer that accepts local mode)
  await teacher.locator('[data-speech="check"]').click();
  await teacher.locator('[data-speech="toggle"]').click();
  ok(
    await teacher.evaluate(
      () => window.__rec?.processLocally === true && window.__rec.started === true,
    ),
    "the recognizer was put in local mode before starting",
  );
  await teacher.evaluate(() => {
    const r = Object.assign([{ transcript: "turn and talk to your partner", confidence: 0.92 }], {
      isFinal: true,
    });
    window.__rec.onresult({ results: [r], resultIndex: 0 });
  });
  await student
    .locator(".lp-caption__text", { hasText: "turn and talk to your partner" })
    .waitFor({ timeout: 10000 });
  ok(true, "speech recognised on the device reaches the student as text");

  // axe, mobile width
  for (const [name, page] of [
    ["teacher", teacher],
    ["student", student],
  ]) {
    const axe = await new AxeBuilder({ page })
      .include(name === "teacher" ? ".cap-page" : ".cap-student")
      .analyze();
    ok(
      axe.violations.length === 0,
      `axe ${name}: ${axe.violations.map((v) => `${v.id} ${v.nodes[0]?.html.slice(0, 80)}`).join("; ") || "clean"}`,
    );
  }
  await student.setViewportSize({ width: 375, height: 800 });
  ok(
    await student.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    "student page has no horizontal scroll at 375px",
  );
  await teacher.setViewportSize({ width: 375, height: 800 });
  ok(
    await teacher.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    "teacher page has no horizontal scroll at 375px",
  );

  // stop: student sees it end, lines gone
  await teacher.locator('[data-room="end"]').click();
  await teacher.locator('#capState[data-state="ended"]').waitFor();
  await student.locator("#capStatus", { hasText: /ended/i }).waitFor({ timeout: 10000 });
  ok(
    (await student.locator(".lp-caption__line").count()) === 0,
    "student sees the captions end and the lines clear",
  );
  const rows = env.DB.prepare
    ? await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM class_platform_caption WHERE kind = 'caption'",
      ).first()
    : { n: -1 };
  ok(Number(rows.n) === 0, `server holds no caption rows after Stop and clear (${rows.n})`);

  // a student of another class (wrong key) gets a refusal, not captions
  const stranger = await newPage({
    script: studentInit.script,
    arg: { link: { ...LINK, studentKey: "ZZZZZZZZ" } },
  });
  await stranger.goto(`${base}/access-practice-lab/captions`, { waitUntil: "networkidle" });
  await stranger.locator("#capStatus", { hasText: /not accepted/i }).waitFor({ timeout: 10000 });
  ok(true, "a wrong student key is refused and no captions show");

  // family composer
  const fam = await newPage(teacherInit);
  await fam.goto(`${base}/access-practice-lab/captions/family-message`, {
    waitUntil: "networkidle",
  });
  ok(await fam.locator('[data-fm="copy"]').isDisabled(), "Copy is disabled while blanks are empty");
  for (const [k, v] of [
    ["student", "Mina"],
    ["date", "Friday"],
    ["date_es", "viernes"],
    ["minutes", "20"],
    ["teacher", "Mr. Neft"],
  ])
    await fam.locator(`[data-slot="${k}"]`).fill(v);
  ok(await fam.locator('[data-fm="copy"]').isEnabled(), "Copy enables when every blank is filled");
  ok(
    /Borrador en español/.test(await fam.locator(".fm-draft").innerText()),
    "the Spanish preview carries the draft label",
  );
  ok(
    /para el viernes/.test(await fam.locator('.fm-text[data-lang="es"]').innerText()),
    "the Spanish preview uses the Spanish day",
  );
  const famAxe = await new AxeBuilder({ page: fam }).include(".fm-page").analyze();
  ok(
    famAxe.violations.length === 0,
    `axe family composer: ${famAxe.violations.map((v) => v.id).join(", ") || "clean"}`,
  );

  // every page keeps the shell's "not an official WIDA test, score or placement" notice
  for (const [name, page] of [
    ["teacher", teacher],
    ["student", student],
    ["family composer", fam],
  ]) {
    const text = await page.evaluate(() => document.body.innerText);
    ok(
      /not an official WIDA test, score or placement/i.test(text),
      `${name} page carries the not-an-official-test notice`,
    );
  }

  // a real browser with no faked recognizer: loading the teacher page must not touch the speech service
  const plain = await newPage({ ...teacherInit, arg: { ...teacherInit.arg, fakeSpeech: false } });
  let crashed = false;
  plain.on("crash", () => {
    crashed = true;
  });
  await plain.goto(`${base}/access-practice-lab/captions/teacher`, { waitUntil: "networkidle" });
  await plain.locator('[data-use="saved"]').click();
  await plain.locator('[data-speech="check"], #capSpeechNote').first().waitFor();
  await plain.waitForTimeout(500);
  ok(
    !crashed,
    "the teacher page loads in a real browser without asking the speech service (some builds crash on that)",
  );
  ok(
    (await plain.locator('[data-speech="check"]').count()) === 1 ||
      /cannot|may send|no on-device/i.test(await plain.locator("#capSpeechNote").innerText()),
    "speech is offered only as an explicit check, or explained plainly",
  );

  ok(
    foreign.length === 0,
    `no request left the site${foreign.length ? `: ${foreign.slice(0, 3).join(", ")}` : ""}`,
  );
  ok(
    problems.length === 0,
    `no console or page errors${problems.length ? `: ${problems.slice(0, 3).join(" | ")}` : ""}`,
  );
} catch (error) {
  failures.push(String(error?.stack || error));
  console.log(`FAIL ${error?.message}`);
} finally {
  await browser.close();
  server.close();
}
console.log(
  failures.length
    ? `\nlive-captions-e2e: ${failures.length} failure(s)`
    : "\nlive-captions-e2e: all checks passed",
);
process.exit(failures.length ? 1 : 0);
