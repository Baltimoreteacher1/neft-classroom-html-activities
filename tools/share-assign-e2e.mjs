#!/usr/bin/env node
/**
 * "Copy student link" and "Assign to class", driven in a real browser: Find Resources results (ACCESS Practice Lab) and
 * the Teacher Hub's activity, week and test cards.
 * Asserts: students get Copy student link and never Assign; a teacher also gets Assign to class on lab activities only;
 * the copied link is a same-site link that opens the activity; teacher-only destinations are not offered as student
 * links; Assign queues the id in this browser and the Hub assignment builder shows it, with no request leaving the page
 * to any new endpoint; corrupt queue storage is ignored; Spanish labels; 44px targets; "Copied" is announced (aria-live).
 * A missing browser is a SKIP locally and a FAIL in CI. Set PW_CHROMIUM_PATH for a system Chromium.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("share-assign-e2e: SKIP — playwright is not installed.");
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
const posts = [];
const server = await new Promise((resolve) => {
  const s = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (req.method !== "GET" && req.method !== "HEAD") posts.push(`${req.method} ${p}`);
    if (p === "/api/flags") {
      res.writeHead(404);
      return res.end();
    }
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
  s.listen(0, () => resolve(s));
});
const origin = `http://localhost:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (error) {
  console.warn(`share-assign-e2e: SKIP — no browser (${error.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const noise =
  /web-vitals|Failed to load resource|ERR_ABORTED|speechSynthesis|service ?worker|api\/flags/i;
const QUEUE = "accessTeacher:v1:pendingAssign";

async function open({ teacher = false, lang = "en", queue } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 900 },
    serviceWorkers: "block",
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (e) => !noise.test(e.message) && problems.push(`pageerror: ${e.message}`));
  page.on(
    "console",
    (m) => m.type() === "error" && !noise.test(m.text()) && problems.push(`console: ${m.text()}`),
  );
  await page.addInitScript(
    ({ teacher, lang, queue, QUEUE }) => {
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({ langChosen: true, lang, band: "6-8" }),
      );
      if (teacher) localStorage.setItem("accessPracticeLab:v1:audience", "teacher");
      if (queue !== undefined && !sessionStorage.getItem("seeded")) {
        localStorage.setItem(QUEUE, queue);
        sessionStorage.setItem("seeded", "1");
      }
    },
    { teacher, lang, queue, QUEUE },
  );
  return { context, page, problems };
}
const search = async (page, q) => {
  await page.goto(`${origin}/access-practice-lab/search?q=${encodeURIComponent(q)}`, {
    waitUntil: "networkidle",
  });
  await page.waitForSelector(".fx-card", { timeout: 15000 });
};
const card = (page, title) =>
  page.locator(".fx-card", { has: page.locator("h3", { hasText: title }) }).first();
const waitLive = (page, re) =>
  page
    .waitForFunction(
      (s) => new RegExp(s).test(document.getElementById("labLive")?.textContent || ""),
      re.source,
      { timeout: 4000 },
    )
    .then(
      () => true,
      () => false,
    );
const clip = (page) => page.evaluate(() => navigator.clipboard.readText());
const queued = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "[]"), QUEUE);
const ACT = "Saving Water: Find the Main Idea";

try {
  // ── student: Copy student link, no Assign ──
  let s = await open();
  await search(s.page, ACT);
  let c = card(s.page, ACT);
  ok((await c.count()) === 1, "student: the activity result is found");
  ok((await c.locator("[data-fx-student]").count()) === 1, "student: card shows Copy student link");
  ok((await c.locator("[data-fx-assign]").count()) === 0, "student: no Assign to class button");
  const copyBtn = c.locator("[data-fx-student]");
  ok(
    /Copy student link/.test(await copyBtn.innerText()),
    "student: button text is Copy student link",
  );
  const box = await copyBtn.boundingBox();
  ok(
    box && box.height >= 44 && box.width >= 44,
    `student: copy button is a 44px target (${Math.round(box?.height || 0)}px)`,
  );
  await copyBtn.click();
  ok(
    await waitLive(s.page, /Student link copied/),
    "student: Copied is announced in the live region",
  );
  const link = await clip(s.page);
  ok(
    link.startsWith(`${origin}/access-practice-lab/Reading/`) && link.includes("read-main-idea"),
    `student: clipboard holds the same-site activity link (${link})`,
  );
  const opened = await s.context.newPage();
  const res = await opened.goto(link, { waitUntil: "domcontentloaded" });
  ok(res?.ok(), "student: the copied link opens");
  await opened.close();
  // teacher-only destination is not offered as a student link
  await search(s.page, "Teacher Hub");
  const teacherCards = await s.page.evaluate(() =>
    [...document.querySelectorAll(".fx-card")]
      .filter((x) => x.querySelector("h3 a")?.getAttribute("href")?.startsWith("/access-teacher"))
      .map((x) => !!x.querySelector("[data-fx-student]")),
  );
  ok(
    teacherCards.length > 0 && teacherCards.every((v) => v === false),
    `student: teacher-only destinations never get Copy student link (${teacherCards.length} checked)`,
  );
  ok(
    s.problems.length === 0,
    `student: no console errors${s.problems.length ? ` — ${s.problems.join(" | ")}` : ""}`,
  );
  await s.context.close();

  // ── teacher: Assign to class ──
  s = await open({ teacher: true });
  await search(s.page, ACT);
  c = card(s.page, ACT);
  const assign = c.locator("[data-fx-assign]");
  ok((await assign.count()) === 1, "teacher: activity card shows Assign to class");
  const abox = await assign.boundingBox();
  ok(
    abox && abox.height >= 44,
    `teacher: assign button is a 44px target (${Math.round(abox?.height || 0)}px)`,
  );
  ok(
    await c.locator("[data-fx-assign-link]").isHidden(),
    "teacher: the builder link is hidden until something is queued",
  );
  await assign.click();
  ok(await waitLive(s.page, /Added to the class assignment/), "teacher: queuing is announced");
  ok(
    (await queued(s.page)).includes("read-main-idea"),
    "teacher: the activity id is queued on this device",
  );
  ok(
    await c.locator("[data-fx-assign-link]").isVisible(),
    "teacher: Open assignment builder appears",
  );
  await assign.click();
  ok(
    await waitLive(s.page, /Already in the class assignment/),
    "teacher: queuing twice says it is already there",
  );
  ok(
    (await queued(s.page)).filter((x) => x === "read-main-idea").length === 1,
    "teacher: no duplicate in the queue",
  );
  await search(s.page, "Listening Studio");
  ok(
    (await card(s.page, "Listening Studio").locator("[data-fx-assign]").count()) === 0,
    "teacher: a page that is not a lab activity has no Assign button",
  );
  // the Hub builder shows the queue
  const hub = await s.context.newPage();
  await hub.goto(`${origin}/access-teacher/#accAssign`, { waitUntil: "networkidle" });
  await hub.waitForSelector("#accAssignBody [role=region]", { timeout: 15000 });
  ok(
    /read-main-idea/.test(await hub.locator("#accAssignBody").innerText()),
    "hub: the assignment builder lists the queued activity",
  );
  await hub.locator("#accAssignBody button", { hasText: "Copy Queued" }).click();
  await hub.waitForTimeout(200);
  const queuedLink = await hub.evaluate(() => navigator.clipboard.readText());
  ok(
    queuedLink.startsWith(`${origin}/access-practice-lab/play?ids=read-main-idea`),
    `hub: the existing assignment flow copies the playlist link (${queuedLink})`,
  );
  // Hub activity rows: copy + assign, builder updates live
  await hub.locator("#tab-resources").click();
  await hub.waitForSelector("tbody tr [data-assign-id]", { timeout: 15000 });
  const row = hub.locator("tbody tr", { has: hub.locator("[data-assign-id]") }).first();
  const rowId = await row.locator("[data-assign-id]").getAttribute("data-assign-id");
  ok(
    (await row.locator("[data-copy-student]").count()) === 1,
    "hub: activity row has Copy student link",
  );
  const hbox = await row.locator("[data-assign-id]").boundingBox();
  ok(
    hbox && hbox.height >= 44,
    `hub: row assign button is a 44px target (${Math.round(hbox?.height || 0)}px)`,
  );
  await row.locator("[data-copy-student]").click();
  await hub
    .waitForFunction(
      () => /Student link copied/.test(document.getElementById("labLive")?.textContent || ""),
      null,
      { timeout: 4000 },
    )
    .then(
      () => ok(true, "hub: Copied is announced (aria-live)"),
      () => ok(false, "hub: Copied is announced (aria-live)"),
    );
  {
    const l = await hub.evaluate(() => navigator.clipboard.readText());
    ok(
      l.startsWith(`${origin}/access-practice-lab/`) && !l.includes("access-teacher"),
      `hub: the row student link is same-site (${l})`,
    );
  }
  await row.locator("[data-assign-id]").click();
  await hub
    .waitForFunction(
      (id) => (document.querySelector("#accAssignBody")?.textContent || "").includes(id),
      rowId,
      { timeout: 4000 },
    )
    .then(
      () => ok(true, "hub: the builder shows the new queue entry without a reload"),
      () => ok(false, "hub: the builder shows the new queue entry without a reload"),
    );
  ok(
    (await hub.locator("[data-copy-student]").count()) > 3,
    "hub: week and test cards also say Copy student link",
  );
  ok(posts.length === 0, `no write request left the page (${posts.join(", ") || "none"})`);
  await s.context.close();

  // ── bad stored queue ──
  s = await open({
    teacher: true,
    queue: JSON.stringify(["Bad Id", "<img src=x onerror=alert(1)>", 7, null, "good-one"]),
  });
  const hub2 = await s.context.newPage();
  await hub2.goto(`${origin}/access-teacher/#accAssign`, { waitUntil: "networkidle" });
  await hub2.waitForSelector("#accAssignBody", { timeout: 15000 });
  await search(s.page, ACT);
  await card(s.page, ACT).locator("[data-fx-assign]").click();
  await waitLive(s.page, /Added to the class assignment/);
  const q = await queued(s.page);
  ok(
    q.includes("read-main-idea") && !q.some((x) => /[<> ]/.test(String(x))),
    `bad queue: junk entries are dropped when a valid one is added (${JSON.stringify(q)})`,
  );
  await s.context.close();
  s = await open({ teacher: true, queue: "{not json" });
  await search(s.page, ACT);
  await card(s.page, ACT).locator("[data-fx-assign]").click();
  ok(
    await waitLive(s.page, /Added to the class assignment/),
    "bad queue: unparseable storage does not break Assign",
  );
  ok(s.problems.length === 0, "bad queue: no console errors");
  await s.context.close();

  // ── Spanish ──
  s = await open({ teacher: true, lang: "es" });
  await search(s.page, ACT);
  const es = card(s.page, ACT);
  ok(
    /Copiar enlace para estudiantes/.test(await es.locator("[data-fx-student]").innerText()),
    "Spanish: Copy student link label",
  );
  ok(
    /Asignar a la clase/.test(await es.locator("[data-fx-assign]").innerText()),
    "Spanish: Assign to class label",
  );
  await es.locator("[data-fx-assign]").click();
  ok(
    await waitLive(s.page, /Agregada a la tarea de clase/),
    "Spanish: confirmation is announced in Spanish",
  );
  await s.context.close();
} catch (error) {
  failures.push(`crashed: ${error.stack || error.message}`);
  console.log(`FAIL crashed: ${error.stack || error.message}`);
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.log(`\nshare-assign-e2e: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("\nshare-assign-e2e: all checks passed");
