#!/usr/bin/env node
/**
 * WIDA Data Studio "Act and assign" in a real browser (synthetic demo class, mocked /api/class): recommendations
 * render with a visible reason, accept / edit / dismiss survive a reload, a group shows Today's lesson kit, the assign
 * panel previews exactly what will be sent before sending, reports through a live region, and undo removes only what
 * was sent. Run: node tools/access-predict-act-e2e.mjs (a missing browser is a SKIP locally and a FAIL in CI).
 */
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-predict-act-e2e: SKIP, playwright is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};
const { server, base } = await serveAccess();
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`access-predict-act-e2e: SKIP, no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const problems = [];
const noise = /web-vitals|Failed to load resource|ERR_ABORTED|nt-usage|speechSynthesis|api\/bcpss/i;
page.on("pageerror", (e) => !noise.test(e.message) && problems.push(e.message));
page.on("console", (m) => m.type() === "error" && !noise.test(m.text()) && problems.push(m.text()));

let stored = [
  { id: "keep-1", title: "Keep", path: "/access-practice-lab/Reading/A/keep-1", due: null },
];
const posted = [];
await page.addInitScript(() => {
  localStorage.setItem(
    "accessPracticeLabClass:v1:teacher-classes",
    JSON.stringify([{ code: "ABC234", passcode: "PASSCODE", title: "Period 3" }]),
  );
});
await page.route("**/api/class/roster**", (r) =>
  r.fulfill({ json: { ok: true, settings: { assignments: stored }, students: [] } }),
);
await page.route("**/api/class/settings", (r) => {
  const body = JSON.parse(r.request().postData());
  posted.push(body);
  stored = body.settings.assignments;
  r.fulfill({ json: { ok: true } });
});
await page.route("**/api/bcpss/**", (r) => r.abort());

const url = (q = "") => `${base}/access-teacher/predictive/?tab=act&${q}`;
await page.goto(url("demo=1"));
await page.waitForSelector('[data-view="act"] [data-rec]');
const cards = await page.locator("[data-rec]").count();
ok(cards >= 4, `recommendations render (${cards})`);
ok(
  (await page.locator("[data-why]").first().innerText()).includes("Why this was suggested"),
  "each card shows its reason",
);
const links = await page
  .locator("[data-rec-link]")
  .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
ok(
  links.every((h) => h.startsWith("/")),
  "every recommendation link is app-relative",
);
// every link answers
const statuses = await Promise.all(
  links.map((h) => page.request.get(`${base}${h.split("?")[0]}`).then((r) => r.status())),
);
ok(
  statuses.every((s) => s === 200),
  `every link opens (${statuses.filter((s) => s !== 200).length} not 200)`,
);

// accept, edit, dismiss; persist across reload
const first = page.locator("[data-rec]").first();
const firstId = await first.getAttribute("id");
await first.locator("[data-rec-accept]").focus();
await page.keyboard.press("Enter");
ok(
  (await page.locator(`[id="${firstId}"]`).getAttribute("data-status")) === "accepted",
  "Accept by keyboard",
);
await page.locator(`[id="${firstId}"] [data-rec-edit]`).click();
await page.fill(`[id="act-text-${firstId.slice(4)}"]`, "Use this on Tuesday.");
await page.locator(`[id="${firstId}"] [data-rec-save]`).click();
const second = page.locator("[data-rec]").nth(1);
const secondId = await second.getAttribute("id");
await second.locator("[data-rec-dismiss]").click();
await page.reload();
await page.waitForSelector('[data-view="act"] [data-rec]');
ok(
  (await page.locator(`[id="${firstId}"]`).innerText()).includes("Use this on Tuesday."),
  "edited wording persists after reload",
);
ok(
  (await page.locator(`[id="${firstId}"]`).getAttribute("data-status")) === "accepted",
  "accepted persists",
);
ok(
  (await page.locator(`[id="${secondId}"]`).getAttribute("data-status")) === "dismissed",
  "dismissed persists",
);
await page.locator(`[id="${secondId}"] [data-rec-restore]`).click();
ok(
  (await page.locator(`[id="${secondId}"]`).getAttribute("data-status")) === "",
  "dismissed can be brought back",
);

// group scope shows the lesson kit
await page.locator('[data-subnav="group"]').click();
await page.waitForSelector("[data-lesson-kit]");
const kit = await page.locator("[data-lesson-kit]").innerText();
ok(
  /Say it with these frames/.test(kit) && /Exit check/.test(kit),
  "group scope shows Today's lesson kit",
);

// sample class: preview, then nothing is sent
await page.goto(url("demo=1"));
await page.waitForSelector("[data-rec]");
await page.locator('[data-rec="practice"]').first().locator("[data-rec-accept]").click();
await page.locator("[data-assign-review]").click();
ok(
  await page.locator("[data-assign-confirm]").isVisible(),
  "assignment is previewed before sending",
);
ok(
  /Every student/.test(await page.locator("[data-assign-confirm]").innerText()),
  "preview says who receives it",
);
await page.locator("[data-assign-send]").click();
ok(posted.length === 0, "sample class sends nothing");
ok(
  (await page.locator("[data-assign-status]").innerText()).includes("nothing was sent"),
  "sample class says so",
);

// real mode: seed the studio's stores with the synthetic class, connect the mocked class, send, undo
await page.evaluate(async () => {
  const { demoClass } = await import("/access-teacher/predictive/demo.js");
  const st = demoClass();
  localStorage.setItem(
    "accessTeacher:v1:roster",
    JSON.stringify(st.map((s) => ({ id: s.id, alias: s.name, section: s.section }))),
  );
  localStorage.setItem(
    "accessTeacher:v1:officialResults",
    JSON.stringify(Object.fromEntries(st.map((s) => [s.id, s.official]))),
  );
  localStorage.setItem("accessTeacher:v1:predictive:mode", JSON.stringify("real"));
  localStorage.setItem("accessTeacher:v1:predictive:real", JSON.stringify({ classCode: "ABC234" }));
});
await page.goto(url(""));
await page.waitForSelector('[data-rec="practice"]');
await page.locator('[data-rec="practice"]').first().locator("[data-rec-accept]").click();
await page.waitForSelector("[data-assign-review]:not([disabled])");
await page.fill("#actDue", "2099-01-15");
await page.locator("[data-assign-review]").click();
const text = await page.locator("[data-assign-confirm]").innerText();
ok(
  /Period 3 \(ABC234\)/.test(text) && /due 2099-01-15/.test(text),
  "preview names the class, the activities and the due date",
);
ok(posted.length === 0, "nothing is sent before confirming");
await page.locator("[data-assign-send]").click();
await page.waitForSelector("[data-assign-undo]");
ok(posted.length === 1 && posted[0].code === "ABC234", "one settings write went to the class");
const sent = posted[0].settings.assignments;
ok(sent.length > 1 && sent[0].id === "keep-1", "existing assignments are kept");
const added = sent.slice(1);
ok(
  added.every(
    (a) => Object.keys(a).sort().join() === "due,id,path,title" && a.due === "2099-01-15",
  ),
  "payload is id, title, path and due only",
);
ok(
  (await page.locator("[data-assign-status]").innerText()).startsWith("Sent to Period 3"),
  "result is announced",
);
await page.locator("[data-assign-undo]").click();
await page.waitForFunction(() =>
  document.querySelector("[data-assign-status]")?.textContent.startsWith("Removed"),
);
ok(
  posted.length === 2 && posted[1].settings.assignments.length === 1,
  "undo removes only what was sent",
);

await page.screenshot({ path: process.env.ACT_SHOT || "/tmp/act-e2e.png", fullPage: false });
ok(!problems.length, `no console or page errors${problems.length ? `: ${problems[0]}` : ""}`);
await browser.close();
server.close();
if (failures.length) {
  console.error(`\n${failures.length} failed`);
  process.exit(1);
}
console.log("\nall passed");
