#!/usr/bin/env node
// Synthetic accounts only. The browser exercises the real activity, Connect routes and SQLite migrations.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium, webkit } from "playwright";
import { ACTIVITY } from "../../functions/_lib/connect/classroom.js";
import { startConnectStaging } from "./connect/staging.mjs";
import { ephemeralLoopbackTls } from "./connect/test-tls.mjs";
import garden from "./data/missions/grades-6-8/community-garden.json" with { type: "json" };

const { server, base } = await startConnectStaging({ tls: ephemeralLoopbackTls() });
const engine = process.argv.includes("--webkit") ? webkit : chromium;
const browser = await engine.launch(
  engine === chromium ? { args: ["--ignore-certificate-errors"] } : {},
);
const errors = [];
const contextOptions = { ignoreHTTPSErrors: true, serviceWorkers: "block" };

async function call(context, path, body) {
  const url = `${base}/api/connect/${path}`;
  const result =
    body === undefined
      ? await context.request.get(url)
      : await context.request.post(url, { headers: { Origin: base }, data: body });
  const data = await result.json();
  assert.equal(result.status(), 200, `${path}: ${JSON.stringify(data)}`);
  return data;
}

function watch(page) {
  page.on("pageerror", (error) => errors.push(error.message));
  return page;
}

async function status(page, value) {
  await page.locator(`.ms-connect[data-status="${value}"]`).waitFor();
}

async function studentDevice(teacher, classroomId, learner) {
  const context = await browser.newContext({
    ...contextOptions,
    viewport: { width: 390, height: 844 },
  });
  const credential = learner.code
    ? learner
    : await call(teacher, "student-device-invitations", { classroomId, learnerId: learner.id });
  await call(context, "auth/student", { code: credential.code });
  return context;
}

async function toRead(page) {
  for (const { id, choices } of garden.listen) {
    await page
      .locator(`[data-listen="${id}"][data-i="${choices.findIndex((c) => c.correct)}"]`)
      .click();
  }
  await page.locator("[data-next]:not([hidden])").click();
  const teammate = garden.teammates[Object.keys(garden.teammates)[0]];
  const question = teammate.questions.find((q) => q.quality === "strong");
  await page.locator(`[data-ask="${question.id}"]`).click();
  await page.locator("[data-next]:not([hidden])").click();
  return teammate;
}

try {
  const teacher = await browser.newContext(contextOptions);
  await teacher.request.get(`${base}/api/connect/auth/start?role=teacher`);
  const { classroom } = await call(teacher, "classrooms", {
    name: "Synthetic garden",
    gradeBand: "6-8",
  });
  const { learner, code } = await call(teacher, "learners", {
    classroomId: classroom.id,
    alias: "Comet",
  });
  const a = await studentDevice(teacher, classroom.id, { ...learner, code });
  const b = await studentDevice(teacher, classroom.id, learner);
  const family = await browser.newContext({
    ...contextOptions,
    viewport: { width: 1280, height: 900 },
  });
  await family.request.get(`${base}/api/connect/auth/start?role=family`);
  const invite = await call(teacher, "family-invitations", {
    classroomId: classroom.id,
    learnerId: learner.id,
    email: "synthetic-family@gmail.com",
  });
  await call(family, "family/redeem", { code: invite.code });
  const query = new URLSearchParams({ classroom: classroom.id });
  const scope = new URLSearchParams({ classroomId: classroom.id, activityId: ACTIVITY.id });
  const activityUrl = `${base}${ACTIVITY.href}?${query}`;
  const first = watch(await a.newPage());
  await first.goto(activityUrl);
  await status(first, "ready");

  // Drop the first response after it has committed on the server. The transport must retry the same mutation.
  let committed;
  await first.route("**/api/connect/progress", async (route) => {
    if (route.request().method() !== "POST" || committed) return route.continue();
    const response = await route.fetch();
    committed = (await response.json()).acknowledgedRevision;
    await route.abort("failed");
  });
  await first.locator("[data-mate]").first().click();
  await status(first, "saved");
  assert.equal(committed, 1);
  assert.equal((await call(a, `progress?${scope}`)).snapshot.revision, 1);
  await first.locator("[data-next]:not([hidden])").click();
  await status(first, "saved");
  const second = watch(await b.newPage());
  await second.goto(activityUrl);
  await status(second, "saved");
  assert.match(await second.locator("#ms-h").innerText(), /Listen/);
  await second.locator("[data-ms-instructional-audio] select").first().waitFor();

  // Work on Device A with the network disabled. The newer Device B state must not be overwritten.
  await a.setOffline(true);
  await first.locator("[data-listen]").first().click();
  await status(first, "offline");
  const teammate = await toRead(second);
  await status(second, "saved");
  await a.setOffline(false);
  await status(first, "conflict");
  await first.getByRole("button", { name: "Keep online version" }).press("Enter");
  await status(first, "saved");
  assert.ok((await first.locator("#ms-h").innerText()).includes(garden.steps[3].label.en));

  // Offline draft and exact location survive a same-tab reload once the saved session can be authenticated.
  const keyEvidence = Object.keys(teammate.evidence).filter(
    (id) => teammate.evidence[id][0] === "key",
  );
  for (const id of keyEvidence) await first.locator(`[data-ev="${id}"]`).click();
  await first.locator("[data-check-ev]").click();
  await first.locator("[data-next]:not([hidden])").click();
  await status(first, "saved");
  await a.setOffline(true);
  const draft = "I think this synthetic garden needs a clear entrance.";
  await first.locator("[data-talk]").fill(draft);
  await status(first, "offline");
  assert.equal(
    await first.evaluate((id) => localStorage.getItem(`lp:mission:${id}`), ACTIVITY.id),
    null,
  );
  const durable = first.waitForFunction(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("tlp-connect-work", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = reject;
    });
    try {
      return await new Promise((resolve) => {
        const request = db.transaction("drafts").objectStore("drafts").getAll();
        request.onsuccess = () => {
          const records = request.result;
          resolve(
            records.length > 0 &&
              records.every((row) => row.cipher instanceof ArrayBuffer && !row.state),
          );
        };
      });
    } finally {
      db.close();
    }
  });
  await durable;
  // Deny POSTs in this page during reconnect, so a reload has to pick up the queued record.
  let block = true;
  await first.route("**/api/connect/progress", (route) =>
    block && route.request().method() === "POST" ? route.abort("failed") : route.continue(),
  );
  await a.setOffline(false);
  await first.reload();
  await first.locator("[data-talk]").waitFor();
  assert.equal(await first.locator("[data-talk]").inputValue(), draft);
  block = false;
  await status(first, "saved");

  // An authorized caregiver on a different device sees the learner's actual work.
  const home = watch(await family.newPage());
  await home.goto(`${activityUrl}&learner=${learner.id}`);
  await status(home, "saved");
  assert.equal(await home.locator("[data-talk]").inputValue(), draft);
  await home.locator("[data-talk]").fill(`${draft} We can compare the signs.`);
  await status(home, "saved");
  await first.reload();
  await status(first, "saved");
  assert.equal(
    await first.locator("[data-talk]").inputValue(),
    `${draft} We can compare the signs.`,
  );
  const report = await call(teacher, `progress/report?classroomId=${classroom.id}`);
  assert.equal(report.activities[0].summary.milestone, "talk");
  assert.ok(!JSON.stringify(report).includes(draft));
  const axe = await new AxeBuilder({ page: first })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    axe.violations.filter(({ impact }) => ["serious", "critical"].includes(impact)),
    [],
  );
  const overflow = await first.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 1, `mobile overflows by ${overflow}px`);
  await mkdir("reports/connect-progress-e2e", { recursive: true });
  await first.locator(".ms-connect").scrollIntoViewIfNeeded();
  await first.screenshot({ path: `reports/connect-progress-e2e/${engine.name()}-mobile.png` });
  await home.locator(".ms-connect").scrollIntoViewIfNeeded();
  await home.screenshot({ path: `reports/connect-progress-e2e/${engine.name()}-desktop.png` });

  // Finish at home and observe completion at school.
  for (const check of await home.locator("[data-check]").all()) await check.check();
  await home.locator("[data-next]:not([hidden])").click();
  const decision = teammate.decisions.find((item) => item.verdict === "supported");
  await home.locator(`[data-decide="${decision.id}"]`).click();
  await home
    .locator("[data-draft]")
    .fill("I recommend opening the gate because the path is gravel.");
  await home.locator("[data-finish]:not([hidden])").click();
  await status(home, "saved");
  const completed = await call(teacher, `progress/report?classroomId=${classroom.id}`);
  assert.equal(completed.activities.length, 1);
  assert.equal(completed.activities[0].summary.completed, true);

  // Sign out on the shared browser. Private DOM clears immediately in another tab, and reload requires login.
  const sharedDevice = await a.newPage();
  await sharedDevice.goto(`${base}/connect/`);
  await call(a, "auth/logout", {});
  await sharedDevice.evaluate(() => {
    const channel = new BroadcastChannel("tlp-connect-session");
    channel.postMessage({ type: "signed-out" });
    channel.close();
  });
  await status(first, "access");
  assert.equal(await first.locator("[data-talk]").count(), 0);
  await first.reload();
  await status(first, "access");
  assert.equal(await first.locator("[data-talk]").count(), 0);
  // A new learner gets a clean classroom copy and may explicitly import their own guest practice.
  const replacement = await call(teacher, "learners", {
    classroomId: classroom.id,
    alias: "Orbit",
  });
  await first.getByRole("link", { name: "Practice as a guest" }).click();
  await first.locator("[data-mate]").first().click();
  await first.locator("[data-next]:not([hidden])").click();
  const guestSaved = await first.evaluate(
    (id) => localStorage.getItem(`lp:mission:${id}`),
    ACTIVITY.id,
  );
  assert.ok(guestSaved);
  await call(a, "auth/student", { code: replacement.code });
  await first.goto(activityUrl);
  await status(first, "ready");
  assert.equal(await first.locator("[data-talk]").count(), 0);
  first.once("dialog", (dialog) => dialog.accept());
  await first.getByRole("button", { name: "Copy practice saved on this device" }).click();
  await status(first, "saved");
  assert.equal((await call(a, `progress?${scope}`)).snapshot.state.step, 1);
  assert.equal(
    await first.evaluate((id) => localStorage.getItem(`lp:mission:${id}`), ACTIVITY.id),
    guestSaved,
  );
  if (engine === chromium) {
    // A disposable certificate needs the Chromium process flag for its worker script fetch.
    const workerDevice = await browser.newContext({
      ...contextOptions,
      serviceWorkers: "allow",
      storageState: await a.storageState(),
    });
    const workerPage = watch(await workerDevice.newPage());
    await workerPage.goto(activityUrl);
    await status(workerPage, "saved");
    await workerPage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await workerPage.reload();
    await status(workerPage, "saved");
    await workerPage.waitForFunction(async (path) => {
      const publicPage = await caches.match(location.origin + path);
      return Boolean(publicPage);
    }, ACTIVITY.href);
    assert.deepEqual(
      await workerPage.evaluate(async () => {
        const entries = [];
        for (const name of await caches.keys()) {
          const cache = await caches.open(name);
          entries.push(...(await cache.keys()).map((request) => new URL(request.url).pathname));
        }
        return entries.filter((path) => path.startsWith("/api/connect/"));
      }),
      [],
    );
    await workerDevice.setOffline(true);
    await workerPage.reload();
    await status(workerPage, "unavailable");
    assert.equal(await workerPage.locator("#ms-h").count(), 0);
    console.log(
      "PASS Chromium service worker: cached public route, no private API cache, offline reauthorization required",
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    `PASS ${engine.name()}: interrupted request retry, two devices, offline conflict and recovery, family resume and completion, teacher summary, mobile axe, shared-device sign-out, explicit guest import`,
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
