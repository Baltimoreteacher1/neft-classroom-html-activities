#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, webkit } from "playwright";
import { startConnectStaging } from "./connect/staging.mjs";

const temp = mkdtempSync(join(tmpdir(), "tlp-connect-https-"));
const keyFile = join(temp, "tls-key.pem");
const certFile = join(temp, "tls-certificate.pem");
execFileSync(
  "openssl",
  [
    "req",
    "-x509",
    "-nodes",
    "-newkey",
    "rsa:2048",
    "-days",
    "1",
    "-subj",
    "/CN=localhost",
    "-keyout",
    keyFile,
    "-out",
    certFile,
  ],
  { stdio: "ignore" },
);
const tls = { key: readFileSync(keyFile), cert: readFileSync(certFile) };
rmSync(temp, { recursive: true, force: true });
const stage = await startConnectStaging({ tls });
const disabled = await startConnectStaging({ enabled: false, tls });
const axe = readFileSync(
  new URL("../../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);
const browsers = [];
const runtimeErrors = [];

async function open(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    bypassCSP: true, // Allows the test to inject axe. The source still serves the production CSP.
    serviceWorkers: "block",
    ignoreHTTPSErrors: true, // The test uses a disposable certificate on loopback to exercise Secure cookies.
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  return { context, page };
}

async function checkPage(page, label) {
  await page.addScriptTag({ content: axe });
  const result = await page.evaluate(async () => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    violations: (
      await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      })
    ).violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target }) => target) })),
  }));
  assert.equal(result.overflow, 0, label);
  assert.deepEqual(result.violations, [], label);
  console.log(`PASS ${label}: no page overflow or axe findings`);
}

const heading = (page, name) => page.getByRole("heading", { name, exact: true }).waitFor();
const press = (page, name) => page.getByRole("button", { name, exact: true }).click();
const cardCode = async (page, prefix) => {
  const card = page.locator(".connect-invitation");
  await card.locator("code").waitFor();
  const code = await card.locator("code").innerText();
  assert.ok(code.startsWith(prefix));
  await card.locator("svg").waitFor();
  await press(page, "Close card");
  return code;
};

try {
  const browser = await chromium.launch();
  browsers.push(browser);
  const { page: guest } = await open(browser, 390);
  await guest.goto(disabled.base + "/connect/");
  await guest.getByText("Classroom sign-in is currently unavailable.").waitFor();
  await guest.getByRole("link", { name: "Practice as a guest" }).focus();
  await guest.keyboard.press("Enter");
  await guest.waitForURL("**/practice/");
  assert.equal(await guest.getByRole("heading", { level: 1 }).count(), 1);
  console.log("PASS flag-off guest route with keyboard navigation");

  const { page: teacher } = await open(browser, 1280);
  await teacher.goto(stage.base + "/connect/");
  await checkPage(teacher, "public entry at 1280px");
  await teacher.locator('a[href$="role=teacher"]').click();
  await heading(teacher, "Teacher Connect");
  await teacher.getByLabel("Classroom name").fill("Period 1");
  await press(teacher, "Create classroom");
  await heading(teacher, "Period 1");
  await teacher.getByLabel("Learner nickname").fill("Comet");
  await press(teacher, "Add learner and make card");
  const studentCode = await cardCode(teacher, "S-");
  await teacher.getByLabel("Learner nickname").fill("Raven");
  await press(teacher, "Add learner and make card");
  await cardCode(teacher, "S-");
  await press(teacher, "Assign mission");
  await teacher.getByText("Community Garden Language Mission", { exact: true }).first().waitFor();
  async function invite(name) {
    const learner = teacher
      .locator(".connect-rows li")
      .filter({ has: teacher.getByText(name, { exact: true }) })
      .filter({ has: teacher.locator("details") })
      .first();
    await learner.locator("summary").click();
    await learner.getByLabel("Caregiver’s Google email").fill("synthetic-family@gmail.com");
    await learner.getByRole("button", { name: "Make family invitation" }).click();
    return await cardCode(teacher, "F-");
  }
  const familyCode = await invite("Comet");
  const otherFamilyCode = await invite("Raven");
  await checkPage(teacher, "teacher dashboard at 1280px");

  const { page: student, context: studentDevice } = await open(browser, 390);
  await student.goto(`${stage.base}/connect/#student=${studentCode}`);
  await student.getByRole("button", { name: "Open my learning" }).waitFor();
  assert.equal(new URL(student.url()).hash, "");
  await press(student, "Open my learning");
  await heading(student, "Student Connect");
  await heading(student, "Assigned practice");
  await checkPage(student, "student dashboard at 390px");
  const secondTab = await studentDevice.newPage();
  await secondTab.goto(stage.base + "/connect/");
  await heading(secondTab, "Student Connect");
  await press(student, "Sign out or switch learner");
  await heading(student, "Student access");
  await heading(secondTab, "Student access");
  const auth = await studentDevice.request.get(stage.base + "/api/connect/me");
  assert.equal((await auth.json()).role, null);
  await student.reload();
  await heading(student, "Student access");
  console.log("PASS student QR link, assignment and server/session sign-out across tabs");

  const { page: family } = await open(browser, 390);
  await family.goto(stage.base + "/connect/");
  await family.locator('a[href$="role=family"]').click();
  await heading(family, "Family Connect");
  await family.getByLabel("Access code").fill(familyCode);
  await press(family, "Accept family invitation");
  await heading(family, "Continue home practice");
  await family.getByText("Add another learner", { exact: true }).click();
  await family.getByLabel("Access code").fill(otherFamilyCode);
  await press(family, "Accept family invitation");
  const child = family.locator('select[name="learner"]');
  await child.locator("option", { hasText: "Raven" }).waitFor({ state: "attached" });
  await child.selectOption({ label: "Raven" });
  assert.equal(await child.locator("option:checked").textContent(), "Raven");
  await checkPage(family, "two-child family dashboard at 390px");
  assert.deepEqual(runtimeErrors, []);
  console.log("PASS teacher-to-student-and-family account and assignment workflow");

  if (process.argv.includes("--webkit")) {
    const safariEngine = await webkit.launch({ timeout: 10000 });
    browsers.push(safariEngine);
    const { page } = await open(safariEngine, 390);
    await page.goto(stage.base + "/connect/");
    await page.locator('a[href$="role=teacher"]').focus();
    await page.keyboard.press("Enter");
    await heading(page, "Teacher Connect");
    await checkPage(page, "WebKit teacher dashboard at 390px");
  }
} finally {
  await Promise.all(browsers.map((browser) => browser.close()));
  for (const { server } of [stage, disabled]) server.close();
}
