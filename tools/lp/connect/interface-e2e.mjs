// Keyboard, bilingual copy, responsive layout and automated accessibility on synthetic browser sessions.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { startConnectStaging } from "./staging.mjs";

const enabled = await startConnectStaging();
const disabled = await startConnectStaging({ enabled: false });
const browser = await chromium.launch();
const axeSource = await readFile(
  new URL("../../../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);
const errors = [];
const connectUrl = (site = enabled) => `${site.base}/connect/`;
const waitFor = (page, name) => page.getByRole("heading", { name, exact: true }).waitFor();

async function review(page, name) {
  await page.evaluate(() => document.fonts.ready);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
    0,
    `${name} has horizontal overflow`,
  );
  await page.addScriptTag({ content: axeSource });
  const issues = await page.evaluate(async () => {
    const results = await window.axe.run("main", {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return results.violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]);
  });
  assert.deepEqual(issues, [], `Axe violations on ${name}`);
  console.log(`PASS ${name}: zero overflow and zero axe violations in main`);
  if (process.env.CONNECT_SCREENSHOTS) {
    await page.screenshot({
      path: path.join(process.env.CONNECT_SCREENSHOTS, `${name}.png`),
      fullPage: true,
    });
  }
}

try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    bypassCSP: true,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(connectUrl(disabled));
  await page
    .getByText("Classroom sign-in is currently unavailable. Public practice is open.")
    .waitFor();
  await page.getByRole("link", { name: "Practice as a guest" }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Sign in with Google" }).count(), 0);
  assert.equal(await page.getByLabel("Access code").count(), 0);
  await review(page, "connect-disabled-mobile");

  const invalidCode = "S-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz";
  await page.goto(connectUrl() + "#student=" + invalidCode);
  await waitFor(page, "Student access");
  assert.equal(new URL(page.url()).hash, "");
  assert.equal(await page.getByLabel("Access code").inputValue(), invalidCode);
  assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes("S-zzzz")), false);
  const pressed = new Set();
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => [
      document.activeElement?.tagName,
      document.activeElement?.getAttribute("name"),
      document.activeElement?.textContent?.trim().slice(0, 60),
    ]);
    pressed.add(focused.join(":"));
    if (focused[2] === "Open my learning") break;
  }
  assert.ok(
    [...pressed].some((target) => target.startsWith("INPUT:code:")),
    "Student code input reached by Tab",
  );
  assert.ok(
    [...pressed].some((target) => target.endsWith(":Open my learning")),
    "Student submit reached by Tab",
  );
  await page.keyboard.press("Enter");
  await page
    .getByRole("alert")
    .getByText(/This code could not be used/)
    .waitFor();
  await review(page, "connect-entry-mobile");
  await page.locator("[data-lang-toggle]").click();
  await waitFor(page, "Acceso para estudiantes");
  assert.equal(await page.locator("html").getAttribute("lang"), "es");
  await page.getByRole("button", { name: "Abrir mi espacio" }).waitFor();
  await page
    .getByRole("alert")
    .getByText(/No se pudo usar este código/)
    .waitFor();
  await page.getByRole("link", { name: "Practicar como visitante" }).waitFor();
  await review(page, "connect-entry-spanish-mobile");
  console.log(
    "PASS student invite fragment removed, unaffected by storage, invalid code announced after keyboard submission",
  );

  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 980 },
    bypassCSP: true,
  });
  const teacher = await desktop.newPage();
  teacher.on("pageerror", (error) => errors.push(error.message));
  await teacher.goto(connectUrl());
  await teacher.locator('a[href$="role=teacher"]').click();
  await waitFor(teacher, "Teacher Connect");
  await teacher.getByLabel("Classroom name").fill("Synthetic Garden");
  await teacher.getByRole("button", { name: "Create classroom", exact: true }).click();
  await waitFor(teacher, "Synthetic Garden");
  await teacher.getByLabel("Learner nickname").fill("Acorn");
  await teacher.getByRole("button", { name: "Add learner and make card" }).click();
  await waitFor(teacher, "Personal student access card");
  assert.equal(await teacher.evaluate(() => document.activeElement?.id), "invitation-heading");
  await teacher.getByRole("img", { name: "QR code for the invitation link" }).waitFor();
  await review(teacher, "connect-teacher-desktop");
  await teacher.emulateMedia({ media: "print" });
  await teacher.evaluate(() => document.body.classList.add("connect-print"));
  assert.equal(
    await teacher.getByRole("heading", { name: "Personal student access card" }).isVisible(),
    true,
  );
  assert.equal(await teacher.getByRole("button", { name: "Print card" }).isVisible(), false);
  assert.equal(await teacher.getByRole("heading", { name: "Learners" }).isVisible(), false);
  if (process.env.CONNECT_SCREENSHOTS) {
    await teacher.screenshot({
      path: path.join(process.env.CONNECT_SCREENSHOTS, "connect-print-synthetic.png"),
    });
  }
  console.log(
    "PASS teacher classroom and card flows, QR alternative, focus management and print isolation",
  );

  await teacher.emulateMedia({ media: "screen" });
  await teacher.evaluate(() => document.body.classList.remove("connect-print"));
  const otherTab = await desktop.newPage();
  await otherTab.goto(connectUrl());
  await waitFor(otherTab, "Teacher Connect");
  const signout = "**/api/connect/auth/logout";
  await desktop.route(signout, (route) => route.abort());
  await teacher.getByRole("button", { name: "Sign out", exact: true }).click();
  await teacher.getByRole("button", { name: "Try signing out again" }).waitFor();
  await otherTab.getByRole("button", { name: "Try signing out again" }).waitFor();
  assert.equal(await otherTab.getByRole("heading", { name: "Synthetic Garden" }).count(), 0);
  await teacher.reload();
  await teacher.getByRole("button", { name: "Try signing out again" }).waitFor();
  assert.equal(await teacher.getByRole("heading", { name: "Synthetic Garden" }).count(), 0);
  await desktop.unroute(signout);
  await teacher.getByRole("button", { name: "Try signing out again" }).click();
  await waitFor(teacher, "Teacher sign in");
  await waitFor(otherTab, "Teacher sign in");
  assert.equal(
    await teacher.evaluate(() => localStorage.getItem("lp-connect-signout-pending")),
    null,
  );
  console.log(
    "PASS interrupted sign-out clears sibling tabs, suppresses private UI after reload, and recovers",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  for (const { server } of [enabled, disabled])
    await new Promise((resolve) => server.close(resolve));
}
