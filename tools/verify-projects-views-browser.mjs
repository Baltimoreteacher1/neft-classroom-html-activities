/**
 * Browser check for the portfolio's Family and Teacher views (math/projects/portfolio/).
 * Synthetic data only. Covers: the student page is unchanged by default, the family record (text is
 * never markup, English/Spanish, print control), the teacher grid (upload, bad files, scoring,
 * comments, CSV, class file round trip, remove), persistence across a reload, axe A/AA, 390px, no
 * console errors.
 */
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { getProject } from "../curriculum/projects/studio/projects.mjs";
import { fresh } from "../curriculum/projects/studio/state.mjs";

const root = path.resolve(process.env.STUDIO_ROOT || ".");
const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root + path.sep)) throw Error("path");
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    } catch {
      file = path.resolve(root, "public", `.${pathname}`);
    }
    res.setHeader("Content-Type", MIME[path.extname(file)] || "application/octet-stream");
    res.end(await readFile(file));
  } catch {
    res.statusCode = 404;
    res.end("Not found");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });

const project = getProject("unit-3-a");
const XSS = '<img src=x onerror="window.__pwn=1"> =HYPERLINK("http://x")';
const save = (patch) => ({
  ...fresh(project),
  stage: 3,
  choice: project.choices[0],
  vision: "Make a fair smoothie",
  claim: XSS,
  checked: {},
  ...patch,
});
const file = (name, body) => ({
  name,
  mimeType: "application/json",
  buffer: Buffer.from(typeof body === "string" ? body : JSON.stringify(body)),
});

const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
});
await context.addInitScript((s) => {
  if (!localStorage.getItem("ewl-project-studio:v1:unit-3-a"))
    localStorage.setItem("ewl-project-studio:v1:unit-3-a", JSON.stringify(s));
}, save({}));
const page = await context.newPage();
const consoleErrors = [];
page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
page.on("pageerror", (e) => consoleErrors.push(String(e)));
const url = (q = "") => `${base}/math/projects/portfolio/${q}`;
const axe = async (label) => {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`),
    [],
    `${label}: axe`,
  );
};
const noOverflow = async (label) =>
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    `${label}: no horizontal scroll`,
  );

try {
  // The student page is the default and still shows the unit list.
  await page.goto(url());
  await page.locator("#unit-list").waitFor();
  assert.equal(await page.locator("#pf-views").isVisible(), true);
  assert.equal(await page.locator("#pf-view").isVisible(), false);
  assert.equal(
    await page.locator('#pf-views [data-view="student"]').getAttribute("aria-pressed"),
    "true",
  );

  // Family view
  await page.locator('#pf-views [data-view="family"]').click();
  await page.locator(".pf-fam").waitFor();
  assert.equal(await page.locator("#unit-list").isVisible(), false);
  assert.match(await page.locator(".pf-fam h2").innerText(), /Family record/);
  assert.equal(await page.locator(".pf-fam-card").count(), 1);
  assert.ok(
    (await page.locator(".pf-fam-card").innerText()).includes(
      '<img src=x onerror="window.__pwn=1">',
    ),
    "their words show as text",
  );
  assert.equal(
    await page.locator(".pf-fam img").count(),
    0,
    "no element was created from their words",
  );
  assert.equal(await page.evaluate(() => window.__pwn), undefined);
  assert.match(await page.locator(".pf-fam-card").innerText(), /math checks matched/);
  await page.locator(".pf-fam-help summary").click();
  assert.ok((await page.locator(".pf-fam-help li").count()) >= 4);
  assert.equal(
    await page.evaluate(() => new URL(location.href).searchParams.get("view")),
    "family",
  );
  await axe("family en");
  await page.locator('[data-fam="lang"]').click();
  assert.match(await page.locator(".pf-fam h2").innerText(), /Registro para la familia/);
  assert.match(await page.locator(".pf-draft").innerText(), /borrador/);
  assert.equal(await page.locator(".pf-fam").getAttribute("lang"), "es");
  await axe("family es");
  await page.setViewportSize({ width: 390, height: 844 });
  await noOverflow("family 390");
  await page.setViewportSize({ width: 1280, height: 900 });

  // Teacher view: a fresh browser context so the class starts empty, with no device work yet.
  const teacherPage = await (
    await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
  ).newPage();
  teacherPage.on("pageerror", (e) => consoleErrors.push(String(e)));
  await teacherPage.goto(url("?view=teacher"));
  await teacherPage.locator(".pf-teach").waitFor();
  assert.match(await teacherPage.locator(".pf-empty-note").innerText(), /No students yet/);
  await teacherPage.locator("#pf-t-label").fill("S1");
  await teacherPage
    .locator("#pf-t-files")
    .setInputFiles([
      file("unit-3-a-project-backup.json", save({})),
      file("junk.json", "not json"),
      file("wrong.json", { version: 1, projectId: "nope" }),
      file("empty.json", fresh(project)),
    ]);
  await teacherPage.locator('[data-t="add"] button[type=submit]').click();
  await teacherPage.locator(".pf-t-cell").first().waitFor();
  const msg = await teacherPage.locator("#pf-t-msg").innerText();
  assert.match(msg, /Added 1 project/);
  for (const bad of ["junk.json", "wrong.json", "empty.json"])
    assert.ok(msg.includes(bad), `${bad} is named in the message`);
  assert.equal(await teacherPage.locator("#pf-t-unit").inputValue(), "3");
  assert.equal(await teacherPage.evaluate(() => window.__pwn), undefined);

  await teacherPage.locator(".pf-t-cell").first().click();
  await teacherPage.locator(".pf-t-detail").waitFor();
  assert.ok(
    (await teacherPage.locator(".pf-t-detail").innerText()).includes(
      '<img src=x onerror="window.__pwn=1">',
    ),
  );
  assert.equal(await teacherPage.locator(".pf-t-detail img").count(), 0);
  assert.equal(await teacherPage.locator(".pf-t-rubric input[type=radio]").count(), 16);
  await teacherPage.locator('input[name="rub-0"][value="4"]').check();
  await teacherPage.locator('input[name="rub-2"][value="3"]').check();
  await teacherPage.locator("#pf-t-comment").fill("=SUM(1,1) Nice revision");
  await axe("teacher detail");
  await teacherPage.setViewportSize({ width: 390, height: 844 });
  await noOverflow("teacher 390");
  await teacherPage.setViewportSize({ width: 1280, height: 900 });

  // Scores and the class survive a reload.
  await teacherPage.reload();
  await teacherPage.locator(".pf-t-cell").first().click();
  assert.equal(await teacherPage.locator('input[name="rub-0"][value="4"]').isChecked(), true);
  assert.equal(await teacherPage.locator("#pf-t-comment").inputValue(), "=SUM(1,1) Nice revision");
  assert.match(await teacherPage.locator(".pf-t-cell").first().innerText(), /scored/);

  // CSV: one row, scores in, formulas defused.
  const [csv] = await Promise.all([
    teacherPage.waitForEvent("download"),
    teacherPage.locator('[data-t="csv"]').click(),
  ]);
  const text = await readFile(await csv.path(), "utf8");
  const lines = text.trim().split("\n");
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^Student,Unit,Project,Status,Checks matched,Calculations \(1-4\)/);
  assert.match(lines[1], /^S1,3,/);
  assert.ok(lines[1].includes("'=SUM(1,1) Nice revision"), "comment cannot run as a formula");

  // Class file round trip through a second browser.
  const [classFile] = await Promise.all([
    teacherPage.waitForEvent("download"),
    teacherPage.locator('[data-t="save-all"]').click(),
  ]);
  const classText = await readFile(await classFile.path(), "utf8");
  const other = await (
    await browser.newContext({ viewport: { width: 1280, height: 900 } })
  ).newPage();
  other.on("pageerror", (e) => consoleErrors.push(String(e)));
  await other.goto(url("?view=teacher"));
  await other.locator("#pf-t-restore").setInputFiles(file("class.json", classText));
  await other.locator(".pf-t-cell").first().waitFor();
  assert.match(await other.locator("#pf-t-msg").innerText(), /restored/);
  await other.locator("#pf-t-restore").setInputFiles(file("evil.json", { kind: "something-else" }));
  assert.match(await other.locator("#pf-t-msg").innerText(), /not a class file/);
  await other.locator(".pf-t-cell").first().waitFor();

  // Restoring over an existing class asks first; keeping the current class changes nothing.
  await other.locator("#pf-t-restore").setInputFiles(file("class.json", classText));
  await other.locator(".pf-t-confirm").waitFor();
  await other.locator('[data-t="cancel-restore"]').click();
  assert.equal(await other.locator(".pf-t-confirm").count(), 0);
  assert.match(await other.locator("#pf-t-live").innerText(), /Kept the current class/);
  await other.locator("#pf-t-restore").setInputFiles(file("class.json", classText));
  await other.locator('[data-t="confirm-restore"]').click();
  assert.match(await other.locator("#pf-t-live").innerText(), /restored/);

  // Leaving the Teacher view and coming back must not stack a second set of handlers.
  await teacherPage.locator('#pf-views [data-view="student"]').click();
  await teacherPage.locator('#pf-views [data-view="teacher"]').click();
  await teacherPage.locator("#pf-t-label").waitFor();
  await teacherPage.locator("#pf-t-label").fill("S2");
  await teacherPage
    .locator("#pf-t-files")
    .setInputFiles(file("unit-3-a-project-backup.json", save({})));
  await teacherPage.locator('[data-t="add"] button[type=submit]').click();
  await teacherPage.locator(".pf-t-table tbody tr:nth-child(2)").waitFor();
  assert.equal(
    await teacherPage.locator(".pf-t-table tbody tr").count(),
    2,
    "two students, not duplicated",
  );

  // Remove needs a second press, and a removed student's scores do not come back with a reused label.
  await teacherPage.locator('[data-t="remove"]').first().click();
  assert.equal(
    await teacherPage.locator(".pf-t-table tbody tr").count(),
    2,
    "one press does not remove",
  );
  await teacherPage.locator('[data-t="remove"]').first().click();
  await teacherPage.locator(".pf-t-table tbody tr:nth-child(2)").waitFor({ state: "detached" });
  await teacherPage.locator("#pf-t-label").fill("S1");
  await teacherPage
    .locator("#pf-t-files")
    .setInputFiles(file("unit-3-a-project-backup.json", save({})));
  await teacherPage.locator('[data-t="add"] button[type=submit]').click();
  await teacherPage.locator(".pf-t-cell").nth(1).waitFor();
  assert.doesNotMatch(
    await teacherPage.locator("tr", { hasText: "S1" }).innerText(),
    /scored/,
    "a reused label starts with no old score",
  );
  for (let n = 0; n < 2; n += 1) {
    await teacherPage.locator('[data-t="remove"]').first().click();
    await teacherPage.locator('[data-t="remove"]').first().click();
  }
  await teacherPage.locator(".pf-empty-note").waitFor();

  // A page with no saved Studio work shows the plain family empty state.
  const empty = await (
    await browser.newContext({ viewport: { width: 1280, height: 900 } })
  ).newPage();
  await empty.goto(url("?view=family"));
  await empty.locator(".pf-empty-note").waitFor();
  assert.match(await empty.locator(".pf-empty-note").innerText(), /No project work is saved/);

  // assets/nt-web-vitals.js only resolves its "web-vitals" import in a built dist/ (see vite.config.js);
  // serving the source tree, as this check does, always logs that one error. Everything else is fatal.
  const real = consoleErrors.filter((e) => !/specifier "web-vitals"/.test(e));
  assert.deepEqual(real, [], "no console or page errors");
  console.log(
    "PASS: student page unchanged; family record (EN/ES, text-only, print); teacher grid (upload, bad files, scoring, comments, CSV, class file, remove, reload); axe A/AA/2.2; 390px",
  );
} finally {
  await browser.close();
  server.close();
}
